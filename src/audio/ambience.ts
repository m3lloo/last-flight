// Places. Each one is a bed of slow, never quite repeating layers, plus things that happen in it now and then.
import type { AmbienceId } from '../story/catalog';
import { NOW, PART, type Bank } from './bank';
import { db } from './dsp';
import { gain, glide, pick, play, rand, type Voice } from './play';
import { DEFS } from './render';
import type { LOOPS } from './loops';
import type { RoomId } from './rooms';

type Loop = keyof typeof LOOPS;
interface Bed { id: Loop; /** dB */ v: number; lp?: number; hp?: number; rate?: number; /** How far the level wanders by itself, 0..1. */ sway?: number }
interface Event { id: string; /** Seconds between two of them. */ gap: readonly [number, number]; /** dB */ v: number; lp?: number; hp?: number; rate?: readonly [number, number]; /** Width of the area it comes from. */ w?: number }
interface Place { room: RoomId; /** How much echo effects and events get. */ wet: number; beds: readonly Bed[]; events: readonly Event[]; /** Effects that often follow in this place. */ soon: readonly string[] }
const bed = (id: Loop, v: number, o: Omit<Bed, 'id' | 'v'> = {}): Bed => ({ id, v, ...o });
const ev = (id: string, a: number, b: number, v: number, o: Omit<Event, 'id' | 'v' | 'gap'> = {}): Event => ({ id, gap: [a, b], v, ...o });

export const PLACES: Record<AmbienceId, Place> = {
  none: { room: 'hall', wet: 0.12, beds: [], events: [], soon: ['collapse', 'metal_creak', 'sun_hum', 'sun_burn', 'metal_bang', 'footsteps_run', 'phone_ring', 'punch', 'door_slam'] },
  terminal: { room: 'hall', wet: 0.24, beds: [bed('l_crowd', -5, { sway: 0.35 }), bed('l_vent', -14), bed('l_low', -13), bed('l_hum', -25, { hp: 90 })],
    events: [ev('a_pa', 18, 44, -4, { lp: 3000, w: 0.4 }), ev('a_trolley', 9, 26, -1), ev('cough', 16, 50, -19, { lp: 2200, w: 0.9 }), ev('footsteps', 11, 30, -14, { lp: 2600, w: 0.8, rate: [0.92, 1.1] }), ev('a_jet', 40, 95, -8, { lp: 700 }), ev('phone_buzz', 45, 110, -20, { lp: 1800, w: 0.9 }), ev('keys', 25, 70, -20, { lp: 3000, w: 0.8 })],
    soon: ['tv_glitch', 'flap', 'crowd_scream', 'chime', 'crowd_gasp', 'phone_buzz', 'explosion_far', 'sun_hum', 'punch', 'door_open', 'body_fall', 'gasp', 'crowd_murmur', 'stinger_hard'] },
  terminal_panic: { room: 'hall', wet: 0.28, beds: [bed('l_panic', -2, { sway: 0.3 }), bed('l_low', -8, { sway: 0.4 }), bed('l_vent', -17)],
    events: [ev('crowd_scream', 9, 22, -13, { lp: 2100, w: 0.6 }), ev('alarm_base', 14, 24, -17, { lp: 1300, w: 0.5 }), ev('footsteps_run', 4, 11, -10, { lp: 3000, w: 0.9, rate: [0.9, 1.12] }), ev('glass_break', 16, 44, -17, { lp: 3200, w: 0.8 }), ev('metal_bang', 9, 26, -13, { lp: 1600, w: 0.8 }), ev('a_pa', 26, 50, -5, { lp: 2400, w: 0.4 }), ev('crying', 14, 34, -14, { lp: 2400, w: 0.8 })],
    soon: ['sun_burn', 'metal_bang', 'sun_hum', 'door_heavy', 'gasp', 'flatline', 'truck', 'door_slam', 'explosion_near', 'lock_click'] },
  cabin: { room: 'cabin', wet: 0.12, beds: [bed('l_engine', 0, { sway: 0.12 }), bed('l_vent', -13), bed('l_crowd', -20, { lp: 1500, sway: 0.5 })],
    events: [ev('a_rattle', 6, 19, -1), ev('cough', 26, 70, -15, { lp: 2800, w: 0.8 }), ev('a_wood', 10, 28, -5, { rate: [1.2, 1.7] }), ev('whisper', 24, 60, -15, { lp: 3200, w: 0.8 }), ev('metal_creak', 35, 90, -19, { lp: 900, w: 0.5 }), ev('zip_bag', 45, 120, -17, { lp: 3000, w: 0.7 }), ev('paper', 30, 80, -13, { lp: 3500, w: 0.7 })],
    soon: ['door_slam', 'glass_pound', 'seatbelt_ding', 'crowd_murmur', 'metal_bang', 'sun_burn', 'phone_buzz', 'sun_hum', 'breath_fast', 'crowd_gasp', 'gasp'] },
  cabin_quiet: { room: 'cabin', wet: 0.12, beds: [bed('l_engine', -3, { lp: 900, sway: 0.15 }), bed('l_vent', -17), bed('l_low', -18, { sway: 0.4 })],
    events: [ev('a_rattle', 12, 34, -3), ev('a_wood', 14, 40, -7, { rate: [1.2, 1.7] }), ev('cough', 50, 130, -19, { lp: 1900, w: 0.8 }), ev('whisper', 34, 90, -19, { lp: 2600, w: 0.9 }), ev('crying', 60, 150, -21, { lp: 1600, w: 0.7 }), ev('metal_creak', 45, 120, -21, { lp: 700, w: 0.5 })],
    soon: ['phone_buzz', 'gasp', 'footsteps', 'metal_creak', 'sun_hum', 'seatbelt_ding', 'static_burst', 'crowd_murmur', 'stinger_soft', 'radio_click', 'beep_ok', 'paper', 'cough', 'reveal'] },
  flightdeck: { room: 'cockpit', wet: 0.1, beds: [bed('l_avionics', -4), bed('l_engine', -5, { lp: 700, sway: 0.12 }), bed('l_wind', -11, { hp: 300, rate: 1.3, sway: 0.3 })],
    events: [ev('a_radio', 14, 38, -3, { w: 0.5 }), ev('switch', 13, 40, -12, { w: 0.6 }), ev('radio_click', 22, 60, -14, { w: 0.4 }), ev('a_tick', 9, 26, -2), ev('a_rattle', 14, 40, -4), ev('monitor_beep', 40, 100, -16, { w: 0.4, rate: [0.7, 0.72] })],
    soon: ['alarm_cockpit', 'engine_fail', 'alarm_low', 'power_down', 'radio_click', 'switch', 'static_burst', 'engine_takeoff', 'wind_gust', 'turbulence'] },
  sky_wind: { room: 'open', wet: 0.08, beds: [bed('l_wind', -1, { sway: 0.4 }), bed('l_engine', -9, { lp: 480, sway: 0.25 }), bed('l_whistle', -21, { sway: 0.7 })],
    events: [ev('wind_gust', 9, 26, -8, { w: 0.6, rate: [0.8, 1.1] }), ev('thunder', 60, 150, -22, { lp: 320, w: 0.7 })],
    soon: ['wind_gust', 'static_burst', 'radio_click', 'stinger_hard', 'sun_hum', 'engine_fail', 'touchdown', 'alarm_cockpit', 'engine_takeoff', 'turbulence'] },
  tarmac_wind: { room: 'open', wet: 0.16, beds: [bed('l_wind', -2, { sway: 0.4 }), bed('l_low', -12), bed('l_fans', -20, { lp: 1100, sway: 0.4 })],
    events: [ev('wind_gust', 8, 22, -7, { w: 0.7, rate: [0.85, 1.15] }), ev('a_pipe', 7, 24, -5, { lp: 3400, rate: [1.5, 2.1] }), ev('metal_creak', 22, 60, -13, { lp: 1600, w: 0.8 }), ev('a_rattle', 12, 34, -1), ev('a_radio', 30, 80, -8, { w: 0.8 })],
    soon: ['engine_start', 'engine_takeoff', 'wind_gust', 'door_heavy', 'touchdown', 'metal_creak', 'thunder', 'footsteps_run', 'sun_burn', 'gunshot', 'truck'] },
  abandoned_hall: { room: 'hangar', wet: 0.34, beds: [bed('l_ghost', -15, { sway: 0.8 }), bed('l_air', -7), bed('l_low', -9, { sway: 0.5 }), bed('l_lamp', -26, { lp: 4000 })],
    events: [ev('a_ping', 12, 34, -3), ev('a_drip', 5, 17, -4), ev('metal_creak', 20, 55, -14, { lp: 1500, w: 0.8 }), ev('paper', 14, 44, -10, { w: 0.9, lp: 3500 }), ev('a_lamp', 11, 32, -5), ev('door_close', 38, 100, -17, { lp: 700, w: 0.8 }), ev('rubble', 40, 110, -17, { lp: 2400, w: 0.8 })],
    soon: ['metal_creak', 'metal_bang', 'sun_hum', 'footsteps_run', 'phone_ring', 'door_heavy', 'lock_click', 'door_slam', 'glass_pound', 'flap', 'stinger_soft'] },
  generator_room: { room: 'bunker', wet: 0.26, beds: [bed('l_gen', -2, { sway: 0.1 }), bed('l_plant', -8, { sway: 0.2 }), bed('l_hum', -14)],
    events: [ev('a_pipe', 6, 18, -3), ev('valve', 18, 46, -15, { lp: 3000, w: 0.7 }), ev('a_tick', 5, 15, 2), ev('sparks', 34, 90, -19, { w: 0.8 }), ev('generator_cough', 60, 150, -17, { lp: 900, w: 0.4 }), ev('a_drip', 8, 24, -3)],
    soon: ['keyboard', 'metal_bang', 'keys', 'generator_cough', 'power_down', 'power_up', 'liquid', 'sparks', 'pump', 'valve', 'reveal'] },
  depot_night: { room: 'open', wet: 0.22, beds: [bed('l_wind', -9, { lp: 900, sway: 0.5 }), bed('l_gen', -19, { lp: 420, sway: 0.3 }), bed('l_lamp', -23), bed('l_low', -11)],
    events: [ev('dog', 24, 70, -17, { lp: 1500, w: 0.9 }), ev('metal_bang', 22, 60, -18, { lp: 1100, w: 0.8 }), ev('a_pipe', 9, 28, -5), ev('a_radio', 22, 60, -6, { w: 0.8 }), ev('a_drip', 9, 28, -4), ev('wind_gust', 18, 50, -12, { lp: 1500 }), ev('footsteps', 30, 80, -17, { lp: 1700, w: 0.8, rate: [0.86, 0.96] })],
    soon: ['gun_cock', 'pump', 'sparks', 'wind_gust', 'switch', 'power_down', 'liquid', 'metal_bang', 'gunshot', 'dog', 'truck'] },
  warehouse: { room: 'hangar', wet: 0.32, beds: [bed('l_air', -6), bed('l_low', -9, { sway: 0.4 }), bed('l_lamp', -21), bed('l_rain', -25, { lp: 1400, sway: 0.4 })],
    events: [ev('a_ping', 11, 30, -2), ev('metal_creak', 16, 45, -13, { lp: 1700, w: 0.8 }), ev('a_drip', 6, 18, -3), ev('a_lamp', 9, 26, -4), ev('rubble', 36, 90, -17, { lp: 2200, w: 0.8 }), ev('a_pipe', 14, 40, -6)],
    soon: ['metal_bang', 'metal_creak', 'door_heavy', 'footsteps_run', 'gun_cock', 'punch', 'collapse', 'liquid', 'keys'] },
  hotel_fire: { room: 'study', wet: 0.18, beds: [bed('l_fire', -2, { sway: 0.15 }), bed('l_sea', -15, { lp: 600 }), bed('l_wind', -16, { lp: 520, sway: 0.6 }), bed('l_air', -18)],
    events: [ev('a_wood', 6, 19, 0), ev('wind_gust', 20, 52, -15, { lp: 720 }), ev('a_tick', 7, 20, 0), ev('cough', 34, 90, -16, { lp: 2300, w: 0.8 }), ev('whisper', 28, 80, -17, { lp: 2400, w: 0.8 }), ev('fire_whoosh', 40, 100, -21, { lp: 1200, w: 0.2 }), ev('a_buoy', 40, 100, -14, { lp: 800 })],
    soon: ['cough', 'piano_note', 'door_heavy', 'glass_break', 'metal_creak', 'crowd_murmur', 'keys', 'stinger_soft'] },
  storm_indoors: { room: 'hall', wet: 0.26, beds: [bed('l_rain', -3, { lp: 3600, sway: 0.3 }), bed('l_wind', -4, { sway: 0.5 }), bed('l_whistle', -13, { sway: 0.8 }), bed('l_low', -12)],
    events: [ev('thunder', 12, 32, -9, { lp: 800, w: 0.7, rate: [0.8, 1.05] }), ev('wind_gust', 7, 19, -5, { w: 0.8 }), ev('metal_creak', 10, 28, -9, { lp: 2400, w: 0.8 }), ev('a_drip', 3, 9, -1), ev('a_rattle', 5, 16, 3), ev('door_slam', 34, 90, -19, { lp: 900, w: 0.8 })],
    soon: ['wind_gust', 'metal_creak', 'metal_bang', 'collapse', 'sun_burn', 'rubble', 'sun_hum', 'crowd_scream', 'glass_pound', 'thunder'] },
  sea_night: { room: 'open', wet: 0.12, beds: [bed('l_sea', -1), bed('l_lap', -13, { sway: 0.4 }), bed('l_wind', -12, { sway: 0.5 })],
    events: [ev('a_buoy', 14, 40, -4), ev('wave', 14, 34, -10, { lp: 2600, w: 0.6 }), ev('a_wood', 8, 24, 0), ev('gull', 60, 150, -18, { lp: 1800, w: 0.8 }), ev('a_pipe', 16, 46, -7, { lp: 2600, rate: [1.6, 2.2] })],
    soon: ['wave', 'whistle', 'phone_ring', 'static_burst', 'tape_stop', 'door_open', 'power_down', 'wind_gust'] },
  airfield: { room: 'open', wet: 0.2, beds: [bed('l_wind', -6, { sway: 0.5 }), bed('l_hum', -15, { hp: 90, sway: 0.2 }), bed('l_fans', -21, { lp: 800 })],
    events: [ev('a_radio', 16, 44, -4, { w: 0.8 }), ev('a_pipe', 8, 24, -6, { lp: 3000, rate: [1.5, 2] }), ev('footsteps', 18, 50, -14, { lp: 2000, w: 0.9, rate: [0.86, 0.95] }), ev('dog', 40, 100, -19, { lp: 1200, w: 0.9 }), ev('truck', 45, 110, -22, { lp: 480, w: 0.8 }), ev('wind_gust', 16, 44, -11, { lp: 2000 })],
    soon: ['gunshot', 'metal_bang', 'touchdown', 'switch', 'crowd_murmur', 'radio_click', 'liquid', 'whistle', 'alarm_base', 'truck', 'gun_cock'] },
  sterile_hall: { room: 'ward', wet: 0.3, beds: [bed('l_vent', -7), bed('l_hum', -14, { hp: 90 }), bed('l_lamp', -24)],
    events: [ev('monitor_beep', 9, 26, -11, { lp: 2400, w: 0.8 }), ev('door_close', 24, 64, -15, { lp: 1000, w: 0.9 }), ev('footsteps', 18, 50, -14, { lp: 2400, w: 0.8, rate: [0.95, 1.1] }), ev('a_ping', 20, 56, -5), ev('keyboard', 26, 70, -9, { lp: 2600, w: 0.7 }), ev('a_lamp', 14, 40, -5)],
    soon: ['door_heavy', 'door_slam', 'beep_error', 'punch', 'paper', 'whisper', 'alarm_base', 'reveal', 'stinger_soft', 'lock_click'] },
  tunnel: { room: 'tunnel', wet: 0.42, beds: [bed('l_low', -6, { sway: 0.5 }), bed('l_air', -10, { lp: 500 }), bed('l_plant', -18, { lp: 300, sway: 0.4 })],
    events: [ev('a_drip', 2.5, 8, 0), ev('a_ping', 14, 38, -1), ev('metal_bang', 26, 70, -19, { lp: 900, w: 0.6 }), ev('a_pipe', 13, 38, -4, { lp: 1800 }), ev('rubble', 26, 70, -15, { lp: 1900, w: 0.7 }), ev('metal_creak', 28, 75, -15, { lp: 1000, w: 0.7 })],
    soon: ['metal_creak', 'metal_bang', 'flatline', 'gasp', 'monitor_beep', 'punch', 'alarm_base', 'rubble', 'collapse', 'heartbeat'] },
  bunker: { room: 'bunker', wet: 0.24, beds: [bed('l_vent', -9), bed('l_plant', -8, { sway: 0.2 }), bed('l_hum', -17), bed('l_lamp', -26)],
    events: [ev('a_pipe', 11, 32, -5), ev('a_lamp', 10, 30, -4), ev('door_heavy', 45, 110, -20, { lp: 480, w: 0.7 }), ev('cough', 30, 80, -17, { lp: 1900, w: 0.8 }), ev('a_radio', 26, 70, -7, { w: 0.7 }), ev('a_tick', 7, 20, -1), ev('footsteps', 24, 64, -17, { lp: 1500, w: 0.8, rate: [0.88, 1] })],
    soon: ['door_heavy', 'beep_ok', 'phone_ring', 'lock_click', 'power_down', 'crowd_murmur', 'tape_start', 'sparks', 'valve', 'door_slam', 'keys', 'reveal'] },
  archive_hum: { room: 'study', wet: 0.2, beds: [bed('l_fans', -5), bed('l_hum', -12), bed('l_plant', -16, { lp: 400 })],
    events: [ev('a_tick', 4, 13, 1), ev('keyboard', 28, 80, -8, { lp: 2800, w: 0.7 }), ev('a_lamp', 14, 40, -5), ev('paper', 22, 64, -11, { lp: 3500, w: 0.8 }), ev('a_ping', 28, 76, -7), ev('tape_stop', 40, 110, -13, { lp: 2400, w: 0.7 })],
    soon: ['static_burst', 'tape_start', 'tape_stop', 'heartbeat', 'paper', 'beep_ok', 'radio_click', 'alarm_base', 'reveal', 'evidence'] },
  arctic_wind: { room: 'open', wet: 0.1, beds: [bed('l_wind', 0, { sway: 0.5, rate: 0.86 }), bed('l_whistle', -9, { sway: 0.8 }), bed('l_low', -11, { sway: 0.4 })],
    events: [ev('wind_gust', 5, 15, -4, { w: 0.8, rate: [0.8, 1.2] }), ev('ice_crack', 24, 66, -19, { lp: 1700, w: 0.8 }), ev('metal_creak', 26, 70, -16, { lp: 1200, w: 0.8 }), ev('a_pipe', 12, 36, -7, { lp: 3000, rate: [1.5, 2.2] })],
    soon: ['wind_gust', 'engine_fail', 'touchdown', 'ice_crack', 'footsteps_run', 'giant_door', 'sun_hum', 'breath_fast', 'door_heavy'] },
  meridian_hall: { room: 'vault', wet: 0.4, beds: [bed('l_ghost', -11, { sway: 0.7 }), bed('l_low', -8, { sway: 0.4 }), bed('l_air', -13), bed('l_sun', -27, { sway: 0.8 })],
    events: [ev('a_ping', 9, 26, -1), ev('a_drip', 5, 16, -3), ev('ice_crack', 30, 84, -20, { lp: 1500, w: 0.8 }), ev('metal_creak', 24, 66, -15, { lp: 1100, w: 0.8 }), ev('a_lamp', 16, 44, -6), ev('whisper', 40, 110, -20, { lp: 1800, w: 0.9 })],
    soon: ['giant_door', 'sun_hum', 'sun_burn', 'alarm_base', 'power_up', 'power_down', 'ice_crack', 'reveal', 'stinger_hard', 'heartbeat', 'door_heavy'] },
  menu: { room: 'hall', wet: 0.2, beds: [bed('l_engine', -11, { lp: 420, sway: 0.4 }), bed('l_wind', -9, { lp: 1100, sway: 0.6 })],
    events: [ev('wind_gust', 16, 44, -14, { lp: 1300, w: 0.6 }), ev('a_radio', 28, 80, -11, { lp: 1800, w: 0.7 }), ev('thunder', 60, 160, -25, { lp: 300, w: 0.7 })],
    soon: ['ui_open', 'flap', 'decision', 'objective', 'evidence', 'success', 'fail'] },
};

interface Live { id: AmbienceId; out: GainNode; beds: { g: GainNode; v: Voice[]; base: number; sway: number; next: number }[]; events: { e: Event; next: number }[]; last: string; on: boolean }

export class Ambience {
  private live: Live | null = null;
  /** dry goes straight to the speakers, send feeds the echo of the place. */
  constructor(private ctx: BaseAudioContext, private bank: Bank, private dry: AudioNode, private send: AudioNode) {}
  get id(): AmbienceId { return this.live?.id ?? 'none'; }
  /** The sounds a place needs. */
  static parts = (id: AmbienceId): string[] => PLACES[id].beds.map((b) => b.id);

  set(id: AmbienceId, fade: number): void {
    if (id === this.id) return; const { ctx, bank } = this, old = this.live; this.live = null;
    if (old) { old.on = false; glide(ctx, old.out.gain, 0, fade); const t = ctx.currentTime + fade; let last: Voice | null = null; for (const b of old.beds) for (const v of b.v) { v.stop(t, 0.05); last = v; } const free = () => { for (const b of old.beds) b.g.disconnect(); old.out.disconnect(); }; if (last) last.src.addEventListener('ended', free, { once: true }); else free(); }
    if (id === 'none') return;
    const p = PLACES[id], now = ctx.currentTime, out = gain(ctx, 0, this.dry), l: Live = { id, out, beds: [], events: p.events.map((e) => ({ e, next: now + fade * 0.6 + e.gap[1] * rand(0.12, 0.9) })), last: '', on: true };
    this.live = l; glide(ctx, out.gain, 1, fade);
    for (const b of p.beds) void bank.want(b.id, 0, PART).then((buf) => {
      if (!buf || !l.on) return; const base = db(b.v), g = gain(ctx, 0, out), v: Voice[] = [];
      // A mono layer plays twice from different points, one per ear: wide, and never the same twice.
      if (buf.numberOfChannels === 1) { const o = rand(0, buf.duration); for (const s of [-1, 1]) v.push(play(ctx, buf, [g], { loop: true, vol: 0.72, pan: s * 0.85, rate: b.rate, lp: b.lp, hp: b.hp, offset: (o + (s > 0 ? buf.duration * rand(0.35, 0.65) : 0)) % buf.duration })); }
      else v.push(play(ctx, buf, [g], { loop: true, rate: b.rate, lp: b.lp, hp: b.hp, offset: rand(0, buf.duration) }));
      glide(ctx, g.gain, base * (1 - (b.sway ?? 0) * 0.4), 0.5); l.beds.push({ g, v, base, sway: b.sway ?? 0, next: ctx.currentTime + 0.6 });
    });
  }

  /** Called a few times a second: moves the layers and lets things happen. */
  tick(): void {
    const l = this.live; if (!l) return; const { ctx, bank } = this, now = ctx.currentTime;
    for (const b of l.beds) if (b.sway && now >= b.next) { const d = rand(3, 8); glide(ctx, b.g.gain, b.base * (1 - b.sway * rand(0, 1)), d); b.next = now + d; }
    for (const s of l.events) if (now >= s.next) {
      const { e } = s, d = DEFS[e.id]; s.next = now + rand(...e.gap);
      // Two things at the very same moment sound like a machine, so one of them waits.
      if (l.last === e.id && Math.random() < 0.5) continue; l.last = e.id; for (const o of l.events) if (o !== s && o.next < now + 1.2) o.next = now + rand(1.2, 4);
      const w = e.w ?? 0.9, far = rand(0, 1), pan = pick([-1, 1]) * w * rand(0.25, 1), rate = rand(...(e.rate ?? [1 - (d.vary ?? 0.05), 1 + (d.vary ?? 0.05)]));
      void bank.want(e.id, Math.floor(Math.random() * (d.takes ?? 1)), NOW).then((buf) => { if (buf && l.on) play(ctx, buf, [l.out, this.send], { vol: db(e.v - far * 6), rate, pan, lp: e.lp && e.lp * (1.15 - far * 0.4), hp: e.hp }); });
    }
  }
}
