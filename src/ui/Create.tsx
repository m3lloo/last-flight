// New passenger: three short check-in questions pages, and a boarding pass that fills in as you answer.
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Background, Player } from '../engine/types';
import { Key, Seg } from './bits';
import { cx, game, isTyping, onControl, sfx, useCalm, useKeys, useListNav, useUI } from './ui';

type Form = Omit<Player, 'hp' | 'exposure'>;
/** Skin and sleeve for `look` 0..5. The 3D hands use the same order. */
export const LOOKS = [
  { skin: '#e8c3a4', sleeve: '#3c4a5c', t: 'Light skin, blue jacket' }, { skin: '#c99770', sleeve: '#5a4a3a', t: 'Tan skin, brown coat' }, { skin: '#8d5a3b', sleeve: '#4a4f55', t: 'Brown skin, grey jumper' },
  { skin: '#5b3826', sleeve: '#6b2f2c', t: 'Dark skin, red jacket' }, { skin: '#f0d3bd', sleeve: '#2f4038', t: 'Pale skin, green coat' }, { skin: '#a9744f', sleeve: '#22262c', t: 'Olive skin, black jacket' },
];
export const JOBS: { v: Background; t: string; d: string }[] = [
  { v: 'office', t: 'Office worker', d: 'You can tell when a company is hiding something.' },
  { v: 'nurse', t: 'Nurse assistant', d: 'You notice early when someone is sick.' },
  { v: 'it', t: 'IT technician', d: 'You understand radios and computers.' },
  { v: 'mechanic', t: 'Mechanic', d: 'You can help repair engines and machines.' },
  { v: 'teacher', t: 'Teacher', d: 'Claire and the younger people trust you sooner.' },
  { v: 'journalist', t: 'Journalist', d: 'You know when a story does not fit together.' },
  { v: 'student', t: 'Student', d: 'Ethan and Noah talk to you like a friend.' },
  { v: 'traveler', t: 'Ordinary passenger', d: 'No special skill. People judge you less.' },
];
const PRONOUNS = [{ v: 'she', t: 'She / her' }, { v: 'he', t: 'He / him' }, { v: 'they', t: 'They / them' }] as const;
const TRAVEL = [{ v: 'alone', t: 'Travelling alone' }, { v: 'meeting', t: 'Meeting someone' }] as const;
const REGRET = [{ v: 'goodbye', t: 'A goodbye I never said' }, { v: 'apology', t: 'An apology I still owe' }, { v: 'work', t: 'Work I never finished' }] as const;
const VALUE = [{ v: 'protect', t: 'Keeping others safe' }, { v: 'truth', t: 'Finding the truth' }, { v: 'survive', t: 'Staying alive' }] as const;
const STEPS = ['Who are you?', 'What do you do?', 'Why are you flying?'];

function Hand({ look }: { look: number }) {
  const l = LOOKS[look];
  return <svg viewBox="0 0 48 60" aria-hidden><path d="M12 60V41h24v19z" fill={l.sleeve} /><path d="M11 38h26v6H11z" fill={l.sleeve} /><path d="M14 38V22l-5-6a2.6 2.6 0 0 1 4-3.4l5 5V6.600a2.500 2.500 0 0 1 5 0V4.500a2.500 2.500 0 0 1 5 0v2.600a2.400 2.400 0 0 1 4.700 0v5a2.300 2.300 0 0 1 4.300 0V29q0 5-4 9z" fill={l.skin} /><path d="M18 17v7M23 8v14M28 8v14M32.700 12v10" stroke="#0b0e12" strokeOpacity=".28" fill="none" /></svg>;
}

/** Bars drawn from the passenger's own answers, so every pass is a little different. */
function Bars({ seed }: { seed: string }) {
  const d = useMemo(() => { let h = 7, x = 0, p = ''; for (let i = 0; x < 236; i++) { h = (h * 31 + seed.charCodeAt(i % seed.length) + i) % 9973; const w = 1 + (h % 4), g = 1 + (h % 3); p += `M${x} 0h${w}v40h-${w}z`; x += w + g; } return p; }, [seed]);
  return <svg className="bars" viewBox="0 0 240 40" preserveAspectRatio="none" aria-hidden><path d={d} /></svg>;
}

function Pass({ f, printed }: { f: Form; printed: boolean }) {
  const t = <T extends string>(l: readonly { v: T; t: string }[], v: T) => l.find((x) => x.v === v)!.t;
  return (
    <div className={cx('pass', printed && 'done')} aria-label="Your boarding pass">
      <header><strong>Boarding pass</strong><span>Vesper International</span></header>
      <dl>
        <div className="w"><dt>Passenger</dt><dd className="big">{f.name.trim() || 'Name'}</dd></div>
        <div><dt>Flight</dt><dd className="big">702</dd></div><div><dt>Gate</dt><dd className="big">14</dd></div><div><dt>Departs</dt><dd className="big">21:10</dd></div>
        <div className="w"><dt>Occupation</dt><dd>{t(JOBS, f.background)}</dd></div>
        <div className="w"><dt>Travel</dt><dd>{t(TRAVEL, f.traveling)}</dd></div>
        <div className="w"><dt>Left unfinished</dt><dd>{t(REGRET, f.regret)}</dd></div>
        <div className="w"><dt>What matters most</dt><dd>{t(VALUE, f.value)}</dd></div>
      </dl>
      <footer><Bars seed={`${f.name}${f.background}${f.look}${f.regret}${f.value}`} /><span>Seat given at the gate</span></footer>
    </div>
  );
}

export function Create() {
  const ref = useRef<HTMLElement>(null), calm = useCalm(), open = useUI((u) => !!u.overlay);
  const [f, setF] = useState<Form>({ name: 'Alex', pronouns: 'they', look: 0, background: 'traveler', traveling: 'alone', regret: 'goodbye', value: 'protect' });
  const [step, setStep] = useState(0), [mode, setMode] = useState<'form' | 'printing' | 'ready'>('form');
  const put = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  useListNav(ref, { on: !open });
  const print = () => { if (mode !== 'form') return; if (!f.name.trim()) put('name', 'Alex'); setMode('printing'); sfx('paper', 0.7); };
  useEffect(() => {
    if (mode !== 'printing') return;
    if (calm) { setMode('ready'); return; }
    const ticks = [0, 250, 500, 750, 1000, 1250].map((t) => setTimeout(() => sfx('ui_type', 0.35), t)), end = setTimeout(() => { setMode('ready'); sfx('beep_ok', 0.4); }, 1700);
    return () => { ticks.forEach(clearTimeout); clearTimeout(end); };
  }, [mode, calm]);
  const board = () => game.newGame({ ...f, name: f.name.trim() || 'Alex' });
  const next = () => (step < 2 ? (setStep(step + 1), sfx('ui_select', 0.4)) : print());
  const back = () => (mode === 'ready' ? setMode('form') : step ? setStep(step - 1) : void game.toMenu());
  useKeys((e) => {
    if (open || mode === 'printing') return;
    if (e.key === 'Escape') { e.preventDefault(); sfx('ui_back', 0.4); back(); }
    else if (e.key === 'Enter' && !e.repeat && (isTyping(e) || !onControl(e))) { e.preventDefault(); if (mode === 'ready') board(); else next(); }
  });
  useEffect(() => { ref.current?.querySelector<HTMLElement>('.desk [data-first]')?.focus({ preventScroll: true }); }, [step, mode]);
  return (
    <main className={cx('create', mode)} ref={ref} inert={open}>
      <section className="desk">
        {mode === 'ready' ? <>
          <h1>Your pass is ready.</h1>
          <p className="lead">You are an ordinary passenger with an ordinary ticket. It is 17:40, and the sun is still up.</p>
          <div className="row"><button className="btn main" data-first onClick={board}>Go to Gate 14</button><button className="btn" onClick={() => setMode('form')}>Change something</button></div>
        </> : <>
          <ol className="steps" aria-label="Check-in">{STEPS.map((s, i) => <li key={s}><button aria-current={i === step ? 'step' : undefined} onClick={() => setStep(i)}><b>{i + 1}</b>{s}</button></li>)}</ol>
          <h1>{STEPS[step]}</h1>
          <div className="page" key={step}>
            {step === 0 && <>
              <label className="field"><span>First name</span><input type="text" data-first value={f.name} maxLength={14} autoComplete="off" spellCheck={false} onChange={(e) => put('name', e.target.value.replace(/[^\p{L}\p{M}' .-]/gu, ''))} onFocus={(e) => e.target.select()} /></label>
              <div className="field"><span>People call me</span><Seg label="Pronouns" value={f.pronouns} options={PRONOUNS} onPick={(v) => put('pronouns', v)} /></div>
              <div className="field"><span>My hands and sleeves</span><div className="looks" role="radiogroup" aria-label="Hands and sleeves">{LOOKS.map((l, i) => <button key={l.t} role="radio" aria-checked={f.look === i} aria-label={l.t} onClick={() => { put('look', i); sfx('ui_select', 0.35); }}><Hand look={i} /></button>)}</div></div>
            </>}
            {step === 1 && <div className="jobs" role="radiogroup" aria-label="Occupation">{JOBS.map((j) => <button key={j.v} role="radio" aria-checked={f.background === j.v} data-first={f.background === j.v || undefined} onClick={() => { put('background', j.v); sfx('ui_select', 0.35); }}><b>{j.t}</b><small>{j.d}</small></button>)}</div>}
            {step === 2 && <>
              <div className="field"><span>Today I am</span><Seg label="Travel" value={f.traveling} options={TRAVEL} onPick={(v) => put('traveling', v)} /></div>
              <div className="field"><span>One thing I left unfinished</span><Seg label="Unfinished" value={f.regret} options={REGRET} onPick={(v) => put('regret', v)} /></div>
              <div className="field"><span>What matters most to me</span><Seg label="What matters most" value={f.value} options={VALUE} onPick={(v) => put('value', v)} /></div>
            </>}
          </div>
          <div className="row"><button className="btn main" onClick={next}>{step < 2 ? 'Next' : 'Print boarding pass'}<Key>Enter</Key></button><button className="btn" onClick={back}>{step ? 'Back' : 'Main menu'}</button>{step < 2 && <button className="btn quiet" onClick={print}>Print now, keep the rest as it is</button>}</div>
        </>}
      </section>
      <aside className="printer"><div className="mouth" aria-hidden /><div className="paper"><Pass f={f} printed={mode !== 'form'} /></div></aside>
    </main>
  );
}
