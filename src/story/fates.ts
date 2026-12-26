// The last page: what became of everyone the player met, and how the player led. Plain facts, one line each.
import type { GameState } from '../engine/types';
import { NAMES, type CharId, type MainId } from './catalog';

export type FateState = 'Alive' | 'Dead' | 'Missing' | 'Captured' | 'Left behind' | 'Stayed';
type Fate = { who: CharId; name: string; state: FateState; line: string };
type Out = [FateState, string] | null;

const flag = (s: GameState, k: string, v?: string): boolean => (v === undefined ? !!s.flags[k] : s.flags[k] === v);
const num = (s: GameState, k: string): number => (typeof s.flags[k] === 'number' ? (s.flags[k] as number) : 0);
const with_ = (s: GameState, w: CharId): boolean => ['aboard', 'nearby'].includes(s.chars[w].status);
/** The hidden one, if the player never found out. */
const traitor = (s: GameState, w: MainId): boolean => flag(s, 'betrayer', w) && !flag(s, 'betrayal_stopped');
const playerDied = (s: GameState): boolean => s.ending === 'final_broadcast' || flag(s, 'c8_hero', 'you');

// ------------------------------------------------------------ people who were still with the group at the end
/** How they live on at The Meridian. */
const HOME: Partial<Record<CharId, (s: GameState) => string>> = {
  daniel: (s) => (flag(s, 'daniel_burned') ? 'Lives at The Meridian. Cannot close his left hand. Still the first one up when somebody shouts.' : 'Lives at The Meridian. Sleeps next to the door. Nobody has asked him to.'),
  maya: (s) => (traitor(s, 'maya') ? 'Writes the station news. One page is missing from her notebook. She has not told anybody why.' : num(s, 'hid_evidence') >= 3 ? 'Writes the station news. Still has a page about you. Has not finished the last line.' : 'Writes the station news. Her sister\'s photo of burned toast hangs above the desk.'),
  adrian: (s) => (traitor(s, 'adrian') ? 'Lives at The Meridian. Is very helpful. Always knows how many beds are free.' : 'Lives at The Meridian. Owns one coat. Counts it sometimes, for old times.'),
  elena: (s) => (flag(s, 'accused_wrong', 'elena') ? 'Says goodnight to every bed. Yours too. She never mentions the day you called her a thief.' : 'Says goodnight to every bed, by seat number.'),
  noah: () => 'Reads the names on the radio every evening. Has stopped correcting himself.',
  sofia: (s) => (flag(s, 'shelter_choice', 'hurt') ? 'Runs the clinic. The sign on the door says, "The hurt first."' : 'Runs the clinic. Finished her angry letter, and read it aloud at dinner.'),
  marcus: (s) => (flag(s, 'c8_airfixed') ? 'Repaired the air. Signed the work sheet with his full name. It took him one hour.' : flag(s, 'marcus_blamed') ? 'Took the blame for something on this trip that was not his. Never brought it up again.' : 'Checks the walls every night. Says he is only stretching his legs.'),
  claire: (s) => (with_(s, 'ethan') ? 'Teaches nine children in a hall without windows. Keeps her hands in her pockets when Ethan lifts something heavy.' : 'Teaches nine children. Still puts half of her bread to one side.'),
  ethan: (s) => (traitor(s, 'ethan') ? 'Does the hardest work, and asks for more of it. Nobody understands why.' : flag(s, 'ethan_tied') ? 'Lives at The Meridian. Still rubs his wrists when people argue.' : 'Lives at The Meridian. Carries things. He was right, he is good at it.'),
  victor: (s) => (traitor(s, 'victor') ? 'Checks the doors twice every night. Does not sleep between the two times.' : flag(s, 'victor_ignored') ? 'Warned you three times. Is polite enough not to count them aloud.' : 'Checks the doors at ten every night. Bought a boat, on paper. Is rude to it.'),
  amara: () => 'Came along from Calder. Still turns every lamp off behind her.',
  walter: (s) => (flag(s, 'walter_known', 'exposed') ? 'Lives where everyone knows his real name. Some people leave the table when he sits down. He says that they are right.' : 'Lives two beds from his daughter. She has not forgiven him. She makes his tea.'),
  tessa: (s) => (s.promises.tessa_secret === 'broken' ? 'Lives at The Meridian. People still move their chairs a little when she sits down.' : 'Shares her chocolate. Has learned to say no without a reason.'),
  jonah: () => 'Finally has a seat with his name on it. It is 22C.',
  halloran: () => 'Goes out to the plane once a week, and talks to it.',
  priya: () => 'Teaches two of the older children to fly, on a chair, with a broom.',
  lang: () => 'Cooks soup for forty people. Does not allow anyone to read aloud while they eat.',
};
/** The plane in the snow, on the last evening that anybody wrote down. */
const COLD: Partial<Record<CharId, string>> = {
  daniel: 'Kept walking up and down the aisle, so that nobody would fall asleep.', maya: 'Wrote until the ink froze. Then she used a nail.', adrian: 'Gave away his coat on the second night. Told no one.', elena: 'Said goodnight to every row.', noah: 'Still at the radio. "If anyone is still alive, we are here."',
  sofia: 'Counted everybody\'s pulse, every hour, and said that they were all fine.', marcus: 'Closed every hole in the hull. There was always one more.', claire: 'Taught a lesson about penguins.', ethan: 'Went out for snow to melt, eleven times.', victor: 'Offered to sit nearest to the door.', walter: 'Looked at the hall through the window until it was too dark to see it.',
  tessa: 'Told jokes. They were bad, and it helped.', jonah: 'Slept in seat 22C.', halloran: 'Did not leave the cockpit.', priya: 'Wrote down the fuel to the last litre. It said zero.', lang: 'Sang something from her kitchen.', amara: 'Switched off the last lamp, to save it.',
};
const HAVEN: Partial<Record<CharId, string>> = {
  daniel: 'Walks round the empty hill every night. Says he is only checking.', maya: 'Listens to a voice that says the same sentence, every nine seconds.', adrian: 'Chose the best room. Moved out of it after a week. It was too quiet.', elena: 'Makes one hundred and fifty beds every morning.', noah: 'Is not allowed to turn the radio on. Turns it on.', sofia: 'Has a clinic with every machine she ever wanted, and almost nobody in it.',
  marcus: 'Keeps the pumps alive.', claire: 'Has a garden now. Talks to number twelve.', ethan: 'Asks, about once a week, if we should have gone.', victor: 'Sits facing the entrance.', walter: 'Calls his daughter every evening at six. She does not know that he is near.', tessa: 'Sleeps with the light on.', jonah: 'Knows every corridor. Always did.', halloran: 'Keeps the plane ready.', priya: 'Plans a route north every Sunday, and puts it away.', lang: 'Cooks for a hall made for hundreds.', amara: 'Feels at home here. It worries her.',
};

/** The folding chairs at Halcyon, one minute before the sun. */
const WEST: Partial<Record<CharId, string>> = {
  daniel: 'Went west with you. Put his chair in front of everyone else\'s.', maya: 'Went west with you. Had her recorder running.', adrian: 'Went west with you. Stood next to the open door the whole time. Did not go through it.', elena: 'Went west with you. Counted the chairs. There was one for each of you.', sofia: 'Went west with you. Looked at her watch, not at the sky.',
  marcus: 'Went west with you. Checked your chair before you sat down.', claire: 'Went west with you. Let Ethan choose where they sat.', ethan: 'Went west with you. Carried all the chairs outside.', victor: 'Went west with you. Said, "At last, a room without a door."', tessa: 'Went west with you. Said that it felt the same as the last time. Nobody knew if that was good.', jonah: 'Went west with you. Had always wanted a window seat.', amara: 'Went west with you. Left her lamp on.', lang: 'Went west with you. Made the soup better.',
};

function mainFate(s: GameState, w: CharId): Out {
  const e = s.ending;
  if (e === 'no_way_home') return ['Missing', COLD[w] ?? 'Was still on the plane.'];
  if (e === 'empty_haven') return ['Stayed', HAVEN[w] ?? 'Stayed under the hill.'];
  if (e === 'broken_promise') return ['Missing', w === 'noah' ? 'Flew north without you. Called every evening. He never said the word "promise".' : 'Flew north without you. Noah says that they are fine. He says it too quickly.'];
  if (e === 'last_survivor') return flag(s, 'd.c8_talk', 'one') ? ['Missing', w === 'noah' ? 'Lifted one hand at the glass. You did not wave back.' : 'Walked back to the plane. In the evening the door was open, and the seats were empty.'] : ['Dead', 'Looked at the floor, like everybody else. Was in the hall when the light came in.'];
  if (e === 'beyond' && !(flag(s, 'c8_west_alone') && !['noah', 'halloran', 'priya'].includes(w)) && !['walter'].includes(w)) return ['Missing', w === 'noah' ? 'Sat on a folding chair next to you. Did not go inside.' : w === 'halloran' || w === 'priya' ? 'Landed the plane at Halcyon with nothing left in the tanks.' : WEST[w] ?? 'Went west with you. Was given a chair that faced the east.'];
  if (e === 'betrayed' && traitor(s, w as MainId)) return ['Alive', flag(s, 'd.c8_answer_noah', 'speak') ? 'Closed the hatch on you. Was not in the hall that night. Nobody says where they are.' : 'Closed the hatch on you. Told everyone that you never came. Holds the lever now.'];
  if (e === 'new_order' && w === 'maya') return ['Alive', 'Gave you back every paper. Has not asked you one question since.'];
  if (e === 'new_order' && w === 'daniel') return ['Alive', 'Works at the doors. Leaves the room when you come in.'];
  if ((e === 'sacrifice' || e === 'final_broadcast' || e === 'betrayed') && w === 'noah') return ['Alive', playerDied(s) || e === 'betrayed' ? 'Reads the names on the radio every evening. Always starts with yours.' : HOME.noah!(s)];
  if (e === 'sacrifice' && playerDied(s) && s.flags.c8_keeper === w) return ['Alive', 'Held the lever, and did not open it. Sleeps badly. Was right.'];
  return ['Alive', HOME[w]?.(s) ?? 'Lives at The Meridian.'];
}

const NOTE: Partial<Record<CharId, (s: GameState) => string | null>> = {
  daniel: (s) => (s.chars.daniel.status === 'left' ? 'Drove a bus of people with white bracelets out of Blackridge, so that you could run.' : s.chars.daniel.status === 'dead' && flag(s, 'c8_ran_out') ? 'Did not wait at the hatch. Ran out, pushed you in, and closed it from outside.' : null),
  elena: (s) => (s.chars.elena.status === 'left' ? 'Stayed on the Blackridge bus. An old man had fallen asleep on her shoulder.' : null),
  walter: (s) => (s.ending === 'impostor' ? 'Aldous Wren. Closed the doors that he had drawn. Got as far as the eighth note.' : null),
  tessa: (s) => (s.chars.tessa.status === 'dead' && s.ending === 'sacrifice' ? 'Eleven minutes and forty seconds. She had asked you to say no.' : s.chars.tessa.status === 'missing' ? (flag(s, 'tessa_reason', 'sold') ? 'Was handed over at Ironhaven, for fuel. Nobody told her.' : 'Ran away at Ironhaven, because she was afraid of us. Never seen again.') : s.chars.tessa.status === 'left' ? 'Stayed at Saint Oran. Hangs washing outside, at night.' : null),
  noah: (s) => (s.chars.noah.status === 'dead' ? 'Went out to the wheel alone, at 07:34. He was the only one who moved.' : null),
  marcus: (s) => (s.chars.marcus.status === 'dead' && s.ending === 'sacrifice' ? 'Turned the wheel. Put a wedge under it, and checked it twice.' : null),
  victor: (s) => (s.chars.victor.status === 'dead' && s.ending === 'sacrifice' ? 'Turned the wheel. Wrote four words in the ice. "I was in the room."' : null),
  ethan: (s) => (s.chars.ethan.status === 'left' ? (flag(s, 'd.c8_tea', 'sleep') ? 'Woke up six hours after the plane had left. Shouted until the evening.' : 'Stayed at Haven Point.') : null),
  claire: (s) => (s.chars.claire.status === 'left' ? (flag(s, 'd.c8_tea', 'sleep') ? 'Sat next to his bed until he woke up. That was the whole plan.' : 'Stayed at Haven Point.') : null),
  sofia: (s) => (s.chars.sofia.status === 'left' ? 'Stayed at Blackridge, as part of a deal. You made the deal.' : null),
};

export function fates(s: GameState): Fate[] {
  const out: Fate[] = [];
  const add = (who: CharId, r: Out): void => { if (r) out.push({ who, name: who === 'trapped' ? 'Sam' : NAMES[who].name, state: r[0], line: r[1].charAt(0).toUpperCase() + r[1].slice(1) + (/[.!?]$/.test(r[1]) ? '' : '.') }); };
  const usual: Partial<Record<string, FateState>> = { dead: 'Dead', missing: 'Missing', captured: 'Captured', left: 'Left behind', separated: 'Missing' };
  const people: CharId[] = ['daniel', 'maya', 'elena', 'noah', 'sofia', 'marcus', 'claire', 'ethan', 'walter', 'victor', 'adrian', 'tessa', 'jonah', 'halloran', 'priya', 'amara', 'lang'];
  for (const w of people) {
    const c = s.chars[w];
    if (c.status === 'unmet') continue;
    if (w === 'amara' && c.status === 'left') { add(w, ['Stayed', flag(s, 'amara_secret') ? (s.promises.amara_pell === 'broken' ? 'Stayed at Calder. You told them about the lock before she could.' : 'Stayed at Calder. Told them herself, about the nine seconds. They let her keep the keys.') : 'Stayed at Calder, with the lights off.']); continue; }
    if (w === 'jonah' && c.status !== 'aboard' && c.status !== 'dead') { add(w, c.status === 'left' ? ['Stayed', 'Keeps the lighthouse at Saint Oran. Lights it now.'] : ['Missing', 'Seat 22C. Walked past you forty-three times. You never found him.']); continue; }
    if (w === 'tessa' && c.status === 'left') { add(w, ['Stayed', NOTE.tessa!(s)!]); continue; }
    if (w === 'lang' && c.status !== 'aboard') { add(w, c.status === 'dead' ? ['Dead', c.note ?? 'Shot in his cell at Blackridge.'] : ['Captured', 'Is still behind the door at Blackridge.']); continue; }
    if (with_(s, w)) add(w, mainFate(s, w));
    else add(w, [usual[c.status] ?? 'Missing', NOTE[w]?.(s) ?? c.note ?? (c.status === 'left' ? 'Stayed at Haven Point. Waved until the doors closed.' : 'Nobody knows.')]);
  }

  // ------------------------------------------------------------ people who were met on the way
  const met = (id: string): boolean => s.decisions.some((d) => d.scene.startsWith(id)), answered = flag(s, 'c8_sent');
  if (s.chars.pell.status !== 'unmet' || flag(s, 'pell_fate')) add('pell', flag(s, 'pell_fate', 'rescued') ? ['Alive', 'You went back for him. He sleeps with his back against a door that he can open.'] : ['Dead', 'Knocked for nine seconds. Then he waited for somebody to come.']);
  if (flag(s, 'trapped_fate')) add('trapped', flag(s, 'trapped_alive') ? ['Alive', answered ? 'Was the first voice that answered.' : 'Has the radio at Calder now. Calls every pilot "Captain".'] : ['Dead', flag(s, 'trapped_fate', 'waited') ? 'You waited for the shade to move. It moved too late.' : 'Shouted for help at Calder.']);
  if (met('c4')) add('ronan', flag(s, 'ronan_state', 'enemy') ? ['Alive', 'Took everything he could carry from Ironhaven. Does not answer the radio.'] : ['Alive', flag(s, 'edda', 'found') ? 'His daughter Edda walked in on a Sunday.' : flag(s, 'edda', 'lost') ? 'Still waits for his daughter. You saw her, and you left her there.' : flag(s, 'edda', 'asked') ? 'Still waits for his daughter, on Sundays. You said that you would look.' : 'Has thirteen people and a warehouse full of peaches.']);
  if (s.chars.dace.status !== 'unmet') add('dace', ['Missing', flag(s, 'dace_ally') ? 'Helped you, and rode away from Ironhaven the same night.' : 'Left Ironhaven on a motorbike.']);
  if (met('c5')) {
    add('miriam', ['Alive', flag(s, 'd.c5_lila_pills', 'take') ? 'You took her last box of medicine. She told Lila that it had got lost.' : s.promises.miriam_medicine === 'kept' ? 'Has medicine for the winter. She says she never believed you, and that she waved anyway.' : 'Had nine days of pills. That was a while ago. She still waves at planes.']);
    add('lila', ['Alive', s.items.includes('lila_star') ? 'Made you a paper star. Has made forty more since. Hangs them where the windows were.' : 'Is learning the whistle.']);
  }
  if (met('c6')) add('gabriel', gabriel(s));
  if (met('c7')) add('kessler', flag(s, 'haven_empty') ? ['Alive', answered ? 'Got three buses through. One hundred and fifty-four people. She counted them on the radio.' : 'Left Haven Point with three buses. You never heard if they arrived.'] : ['Alive', 'Still counts filters. ' + (flag(s, 'd.c7_bed', 'take') ? 'Knows whose key you had.' : 'Has stopped asking who is useful.')]);
  if (s.ending !== 'empty_haven' && (met('c8_voice') || s.chars.iris.status !== 'unmet')) add('iris', s.chars.iris.status === 'dead' ? ['Dead', 'Asked for four days that somebody would keep her doors shut.'] : ['Alive', s.ending === 'impostor' ? 'Found her father, and lost him, in the same morning. Sings the end of the song now.' : s.ending === 'beyond' ? 'Keeps a lamp in the west window. Has not heard from you yet.' : s.flags['x.c8_search.t0:iris'] ? 'Took her name out of the cup once. Goes out to the wheel first now, every time.' : 'Opened a door again. It took her four days.']);
  else if (s.evidence.includes('iris_message') && s.ending === 'empty_haven') add('iris', ['Missing', 'Said the same sentence every nine seconds. On the third morning she stopped.']);
  add('lena', answered && ['truth', 'final_broadcast', 'sacrifice'].includes(s.ending ?? '') ? ['Alive', s.chars.daniel.status === 'dead' ? 'Keeps ninety people alive under Vesper. Was told that her brother read the message.' : 'Keeps ninety people alive under Vesper. She was the woman at the glass.'] : ['Missing', flag(s, 'daniel_message') || flag(s, 'warned_passengers') ? 'The woman at the glass. Daniel\'s sister. She tried to stop the plane.' : 'The woman at the glass. You never learned what she was shouting.']);
  return out;
}

function gabriel(s: GameState): Out {
  if (s.ending === 'new_order') return ['Alive', 'Sits across from you every evening. Turns the paper around so that you can read it.'];
  if (s.chars.gabriel.status === 'dead') return ['Dead', 'You closed the door. He sat down on a folding chair, and said that he would have done the same.'];
  if (flag(s, 'c8_gab_in')) return s.ending === 'last_survivor' ? ['Dead', 'Was washing the plates.'] : ['Alive', 'Washes the plates at The Meridian. Nobody has given him a list of anything.'];
  if (s.ending === 'betrayed') return ['Alive', 'Received a call. Wrote down one more name under "KEEP".'];
  return ['Alive', 'Still has his fence, his blankets, and his list. Keeps a light on for you.'];
}

// ------------------------------------------------------------ how the player led
export function verdicts(s: GameState): string[] {
  const out: string[] = [], hid = num(s, 'hid_evidence'), shared = num(s, 'shared_evidence'), selfish = num(s, 'selfish'), led = num(s, 'led_group');
  const kept = Object.values(s.promises).filter((p) => p === 'kept').length, broken = Object.values(s.promises).filter((p) => p === 'broken').length;
  const lost = (Object.keys(HOME) as CharId[]).filter((w) => s.chars[w].status === 'dead');
  const names = lost.map((w) => NAMES[w].short), list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];

  out.push(led >= 5 && selfish <= 2 ? 'You took command, and you took the bad jobs with it.' : led >= 5 ? 'You liked to decide. You did not always ask who would pay for it.' : selfish >= 4 ? 'When it was you or them, it was mostly you.' : selfish === 0 ? 'You never once put yourself first. A few people were worried about that.' : 'You led when nobody else wanted to. That happened more often than you expected.');
  out.push(hid >= 3 && hid > shared ? 'You hid what you knew, and you said that it was to protect them. Nightfall said the same.' : shared >= 4 ? 'You told people the truth, even when it was the worst moment for it.' : hid > 0 && shared > 0 ? 'You told the truth when it was easy to carry. The rest you carried alone.' : 'You did not say much about what you had found. Some of them noticed.');
  if (kept || broken) out.push(!broken ? `You made ${kept === 1 ? 'one promise' : `${kept} promises`}, and you kept ${kept === 1 ? 'it' : 'all of them'}.` : !kept ? `You broke ${broken === 1 ? 'the only promise that was left' : 'every promise that you made'}.` : `You kept ${kept} of your promises, and broke ${broken}. ${broken === 1 ? 'That is the one they remember.' : 'Those are the ones they remember.'}`);
  out.push(lost.length ? `You did not bring back ${list}.` : 'Nobody from your first evening died. Some of them are only very far away.');
  if (flag(s, 'ethan_tied')) out.push('On the first night you let them tie up a boy who had not hurt anyone.');
  const worst = [7, 6, 5, 4, 3, 2].map((n) => s.flags[`c${n}_ration.worst`]).filter((g): g is string => typeof g === 'string' && g !== 'none');
  if (worst.length) { const n = (g: string) => worst.filter((x) => x === g).length, top = [...new Set(worst)].sort((a, b) => n(b) - n(a))[0]; const t: Record<string, string> = { you: 'When there was not enough food, the hungriest person was you.', hurt: 'When there was not enough food, the hurt got the least. You always had a reason.', young: 'When there was not enough food, the young ones got the least. They did not complain. You saw it.', crew: 'When there was not enough food, the pilots went hungry. Then you asked them to fly.', rest: 'When there was not enough food, it was the people without a name for you who went hungry.' }; if (t[top]) out.push(t[top]); }
  if (s.flags.accused_wrong && s.flags.accused_wrong !== 'none') { const w = s.flags.accused_wrong as CharId; if (NAMES[w]) out.push(`You called ${NAMES[w].short} a thief. ${NAMES[w].short} was not a thief.`); }
  if (flag(s, 'betrayer') && !flag(s, 'betrayer', 'none') && !flag(s, 'betrayer', 'gabriel') && !flag(s, 'betrayal_stopped')) out.push(s.ending === 'betrayed' ? 'You never asked who had talked to Gabriel. You found out at the hatch.' : 'Somebody gave Gabriel your eight numbers. You never found out who.');
  if (s.player.regret === 'goodbye' && flag(s, 'c8_keeper')) out.push('You used to leave without saying goodbye. This time you said it.');
  return out;
}
