// Shared by the two halves of chapter 8: small helpers, and the questions the finale asks about the journey.
import { act, all, any, count, evidenceCount, exit, fx, has, here, is, knows, narr, not, promise, promised, relIs, resIs, say, souls, status, statusIs, trusts, when } from '../engine/dsl';
import type { Cond, CutShot, Shot, Step } from '../engine/types';
import type { CharId, Emotion, MainId, SpeakerId } from './catalog';

type ActOpts = Omit<Parameters<typeof act>[1], 'mark'>;
type SayOpts = NonNullable<Parameters<typeof say>[2]>;
export const bring = (who: CharId, mark: string, o: ActOpts = {}): Step => when(here(who), [act(who, { mark, ...o })]);
export const by = (who: CharId, text: string, emotion: Emotion = 'neutral', o: SayOpts = {}): Step => when(here(who), [say(who, text, { emotion, ...o })]);
/** Puts someone on the first mark whose usual owner is not here. Two people never share one mark. */
export const bringFree = (who: CharId, places: [mark: string, owner: CharId][], o: ActOpts = {}): Step => when(here(who), [places.reduceRight<Step[]>((other, [mark, owner]) => [when(not(here(owner)), [act(who, { mark, ...o })], other)], [])[0]]);
/** True when bringFree found a place. */
export const placed = (who: CharId, owners: CharId[]): Cond => all(here(who), any(...owners.map((w) => not(here(w)))));
export const pilot = (text: string, emotion: Emotion = 'tired', o: SayOpts = {}): Step => when(here('priya'), [say('priya', text, { emotion, ...o })], [by('halloran', text, emotion, o)]);
/** The first of these people who is here says the line. The last one needs no check. */
export const oneOf = (list: [CharId, string, Emotion][]): Step => { const [[who, text, emotion], ...rest] = list; return rest.length ? when(here(who), [say(who, text, { emotion })], [oneOf(rest)]) : say(who, text, { emotion }); };
export const line = (shot: Shot, who: SpeakerId, text: string, emotion: Emotion, more: Partial<CutShot> = {}): CutShot =>
  ({ shot, sub: { who, text, emotion }, ...more, dur: Math.max(more.dur ?? 0, Math.ceil((1.3 + 0.34 * text.split(/\s+/).length) * 10) / 10) });
/** An epilogue line, only when it is true. */
export const last = (c: Cond, text: string, otherwise?: string): Step => when(c, [narr(text)], otherwise ? [narr(otherwise)] : undefined);
/** Someone stays behind, alive. */
export const stays = (who: CharId, more: Step[] = []): Step => when(here(who), [...more, exit(who), fx(status(who, 'left'), souls(-1))]);

export const EMPTY = has('haven_empty');
export const FOLLOWED = has('gabriel_follows');
const TRAITORS = ['adrian', 'victor', 'maya', 'ethan'] as const;
/** This person gave Gabriel the numbers, is still here, and nobody knows. */
export const hidden = (w: MainId): Cond => all(not(has('betrayal_stopped')), is('betrayer', w), here(w));
export const HIDDEN_TRAITOR = any(...TRAITORS.map(hidden));
export const FORGAVE = is('d.c7_sentence', 'forgive');
export const forgiven = (w: MainId): Cond => all(FORGAVE, is('betrayer', w), here(w));
export const CAN_GO_WEST = all(knows('west_log'), knows('iris_message'), evidenceCount(12), resIs('fuel', '>=', 2));
/** Someone who would go outside for the others when the player asks. */
export const WOULD_GO: Partial<Record<CharId, Cond>> = {
  daniel: all(here('daniel'), any(relIs('daniel', 'loyalty', '>=', 45), trusts('daniel', 55))),
  marcus: all(here('marcus'), any(relIs('marcus', 'loyalty', '>=', 45), trusts('marcus', 55))),
  elena: all(here('elena'), any(relIs('elena', 'loyalty', '>=', 50), trusts('elena', 65))),
  victor: all(here('victor'), any(has('victor_truth'), relIs('victor', 'loyalty', '>=', 55)), not(hidden('victor'))),
};
export const BROADCAST = is('d.c8_evidence', 'broadcast');
/** The records can go out without anybody at the mast. */
export const SENT = all(BROADCAST, has('c8_relay'));

/** Which promises were kept, decided once the ending is known. */
export const settle = (): Step[] => [
  when(promised('claire_ethan'), [when(any(here('ethan'), all(statusIs('ethan', 'left'), statusIs('claire', 'left'))), [fx(promise('claire_ethan', 'kept'))], [fx(promise('claire_ethan', 'broken'))])]),
  when(promised('tessa_secret'), [fx(promise('tessa_secret', 'kept'))]),
  when(promised('amara_pell'), [fx(promise('amara_pell', 'kept'))]),
  when(promised('daniel_noone'), [fx(promise('daniel_noone', 'kept'))]),
  when(promised('maya_truth'), [when(any(has('c8_sent'), is('d.c8_evidence', 'leverage')), [fx(promise('maya_truth', 'kept'))], [fx(promise('maya_truth', 'broken'))])]),
  when(promised('miriam_medicine'), [when(has('c8_sent'), [fx(promise('miriam_medicine', 'kept'))], [fx(promise('miriam_medicine', 'broken'))])]),
  when(promised('lang_out'), [when(any(here('lang'), is('lang_fate', 'freed')), [fx(promise('lang_out', 'kept'))], [fx(promise('lang_out', 'broken'))])]),
  when(promised('walter_call'), [when(has('c8_letter'), [fx(promise('walter_call', 'kept'))], [fx(promise('walter_call', 'broken'))])]),
];

// ------------------------------------------------------------------ what became of people (used by several endings)
export const livesFamily = (): Step[] => [
  when(all(here('claire'), here('ethan')), [
    last(has('ethan_tied'), 'Ethan still rubs his wrists when people argue. Last week he fixed the lamp over my bed. He did not say why.', 'Ethan carries the heavy things now. Claire watches him, and keeps her hands in her pockets, and does not help.'),
  ], [
    when(all(statusIs('claire', 'left'), statusIs('ethan', 'left')), [last(EMPTY, 'Claire and Ethan are still under the hill. On the radio she says the tomatoes are too big, and that they talk to them.', 'Claire opened a school at Haven Point. Ethan teaches the little ones to carry things. He says it is a real subject.')]),
    when(all(here('claire'), not(here('ethan'))), [narr('Claire still puts half her bread to one side. Nobody says anything. One evening Noah sat down there and ate it with her.')]),
    when(all(here('ethan'), not(here('claire'))), [narr('Ethan reads her class list out loud every morning. The children here have started to answer.')]),
  ]),
];
export const livesFriends = (): Step[] => [
  last(all(here('marcus'), has('c8_airfixed')), 'Marcus repaired the air. Iris asked him to sign the work sheet. He looked at it for an hour first. Then he signed his full name.'),
  last(all(here('marcus'), not(has('c8_airfixed'))), 'Marcus walks around the hall every night and puts his hand flat on the walls. He says he is only stretching his legs.'),
  last(all(here('sofia'), is('shelter_choice', 'hurt')), 'Sofia runs the clinic. There is a sign on the door: "The hurt first." She says that she learned it at Saint Oran.'),
  last(all(here('sofia'), not(is('shelter_choice', 'hurt'))), 'Sofia finally finished her angry letter. She read it aloud at dinner. It took twenty minutes, and people clapped.'),
  last(here('elena'), 'Elena says goodnight to every bed, one by one, by seat number. Nobody has told her to stop.'),
];
export const livesDoubt = (): Step[] => [
  last(HIDDEN_TRAITOR, 'I never found out who read our eight numbers to Gabriel. One of them is always a little too kind to me at breakfast.'),
  last(forgiven('adrian'), 'Adrian washes the plates. Nobody asked him to. Once he said, "I am still looking for the price," and I said there was none.'),
  last(forgiven('maya'), 'Maya and I do not talk about the second microphone. But she shows me every page before she shows anyone else.'),
  last(forgiven('victor'), 'Victor checks the doors at ten every night, and then he checks them again. The second time he nods at me.'),
  last(forgiven('ethan'), 'I gave Ethan the only room with a lock. He leaves the door open.'),
];
