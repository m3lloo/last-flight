// The twelve endings. Each one is a short film of its own: what happens, what it cost, and one last picture.
import {
  act, all, any, choose, count, cut, ending, evid, exit, fx, goto, has, here, holds, hp, inc, is, item, journal, knows, morale, music, narr, not, opt, promise, promised, rel, say, scene, set, sfx, souls, stage, status, statusIs, survivors, think, traveling, when, you,
} from '../engine/dsl';
import type { SceneDef, Step } from '../engine/types';
import type { CharId } from './catalog';
import { emptyHaven } from './ch7';
import { BROADCAST, bring, by, EMPTY, HIDDEN_TRAITOR, hidden, last, line, livesDoubt, livesFamily, livesFriends, oneOf, pilot, SENT, settle } from './ch8-kit';

/** The records go out by themselves, in every ending where the mast was repaired and the doors were closed. */
const signal = (): Step => when(SENT, [fx(set('c8_sent')), narr('At eight o\'clock Noah pressed one button, and the mast began to talk. It said the same thing, all day, to anybody who had a radio.')]);
/** The voices that answer. Everyone here was met on the way. */
const answers = (): Step[] => [
  when(has('trapped_alive'), [say('radio', 'This is Sam, at Calder. I do not know what pilots say. We hear you. We hear you.')], [say('radio', 'Calder here. We thought we were the only ones left. Say it again, please. Slowly.')]),
  when(all(not(is('ronan_state', 'enemy')), statusIs('ronan', 'unmet', 'nearby', 'separated')), [say('radio', 'Ironhaven. Thirteen of us, and a lot of peaches. If you can hear a girl called Edda, tell her it is Sunday.')]),
  when(is('d.c5_lila_pills', 'take'), [say('miriam', 'This is Saint Oran. You took our last box. Lila is still coughing, and she is still here. Send some, if you are sorry.', { emotion: 'cold' })],
    [say('miriam', 'This is Saint Oran. I have the kettle on. Lila wants to know if your star still works.', { emotion: 'warm' })]),
  when(EMPTY, [say('kessler', 'Judith Kessler. Three buses, one hundred and fifty-four people. All of them. I am still counting, Iris.', { emotion: 'relieved' })], [say('kessler', 'Haven Point. Iris, it is Judith. I am still counting. We can take eleven. No. We can take whoever comes.', { emotion: 'relieved' })]),
  when(statusIs('daniel', 'left'), [say('radio', 'This is Daniel Cross. I have a bus, and thirty-eight people who were told to wait. Which way is north?')]),
  when(statusIs('elena', 'left'), [say('radio', 'Good evening. My name is Elena. I have an old man asleep on my shoulder, and I would like to report that everyone is in their seat.')]),
];

const HEROES = ['daniel', 'marcus', 'victor', 'tessa', 'elena'] as const;
type Hero = (typeof HEROES)[number];
const hero = (f: (w: Hero) => Step[]): Step[] => HEROES.map((w) => when(is('c8_hero', w), f(w)));
const GOODBYE: Record<Hero, Step[]> = {
  daniel: [
    say('daniel', 'Good. Do not make that face. I have been waiting for this since I was twenty-three.', { emotion: 'relieved' }),
    when(has('c8_sat_daniel'), [say('daniel', 'You left one for me. I asked you to. Thank you for listening.', { emotion: 'warm' })]),
    say('daniel', 'If she is alive. Lena. Tell her that I read the message. Tell her that she was right, and that I am glad I got on.', { emotion: 'pain' }),
    when(any(is('c5_ration.worst', 'crew'), has('daniel_burned')), [narr('He cannot close the glove over his burned hand. I do it for him. He lets me.')], [narr('He counts us one last time. He does it with his eyes, like Elena does. He nods, as if the number was right.')]),
  ],
  marcus: [
    say('marcus', 'Right.', { emotion: 'tired' }),
    say('marcus', 'There is a crack over the second row of beds. It is only paint. I looked at it for one hour. It really is only paint.', { emotion: 'warm' }),
    narr('He puts on his gloves, one finger at a time. He puts his pencil on the table, and a folded paper with two names. He does not take them with him.'),
  ],
  victor: [
    say('victor', 'Yes.', { emotion: 'cold' }),
    say('victor', 'In that room, when Wren walked out, there was a second chair near the door. Mine. I have thought about that chair for nine years.', { emotion: 'sad' }),
    narr('He gives me his watch, his keys, and his pension card. He looks at the card for a moment. It is the first time that I see him laugh.'),
  ],
  tessa: [
    say('tessa', 'I asked you for one thing. In the hill. I gave you half my chocolate, and I asked you for one thing.', { emotion: 'sad' }),
    you('I know.'),
    when(has('tessa_back'), [say('tessa', 'At Saint Oran I had a warm room, and I got back on your plane. I want you to remember that I did that by myself.', { emotion: 'sad' })]),
    say('tessa', 'Nine minutes. I can do nine minutes. I just have to do them next to something very heavy.', { emotion: 'afraid' }),
    say('tessa', 'When you tell this story, make me funnier. And do not say that I was happy to go.', { emotion: 'warm' }),
  ],
  elena: [
    narr('Elena stands up. She puts on her jacket, and she closes all the buttons.'),
    say('elena', 'The crew leaves last. It is in the book. I am sorry that everybody had to sit here and wait for me to remember it.', { emotion: 'warm' }),
    say('elena', '{name}. There is a list in my locker, who needs an extra blanket. You are on it.', { emotion: 'warm' }),
  ],
};
const AFTER: Record<Hero, Step[]> = {
  daniel: [narr('When it was dark, we found him beside the wheel. He was sitting up. He was facing the door, not the sun.'), narr('In his pocket there was a paper with our names. Beside every name he had made a small tick. Beside his own there was nothing.')],
  marcus: [narr('When it was dark, we went out. He had put a wedge under the wheel, so that it could never turn back. He had checked it twice. There were two marks.'), narr('I wrote three names on the new wall. Kovacs. Prado. Hale. I looked at the wall for one hour before I signed for it.')],
  victor: [narr('When it was dark, we went out. He had laid his coat over the two people from yesterday. All the doors were closed. It was the only thing he ever said he could do.'), narr('On the frame, in the ice, there were four words, written with a key. "I was in the room."')],
  tessa: [
    narr('When it was dark, we opened the hatch, and she was sitting against it. She had knocked. None of us had heard it over the motor.'),
    narr('Eleven minutes and forty seconds. Sofia\'s watch had been running the whole time. Nobody had wanted to say it.'),
    narr('She had one square of chocolate in her hand. She had saved it. I do not know for whom.'),
  ],
  elena: [narr('When it was dark, we found her by the wheel. Her jacket was still buttoned. She had taken off her shoes, because the crew always takes off their shoes on the slide.'), narr('That night nobody said goodnight to the beds. Then a child did it. Row by row. She knew all the numbers.')],
};

export const endings = (): SceneDef[] => [
  // ============================================================ 8. THE EMPTY HAVEN
  scene('c8_end_haven', 'The Empty Haven', emptyHaven('noah')),

  // ============================================================ 10. THE BROKEN PROMISE
  scene('c8_end_promise', 'The Broken Promise', [
    when(has('c8_key'), [
      stage('haven_atrium', { mood: 'empty', ambience: 'bunker', music: 'none', view: 'garden', cast: { kessler: { mark: 'residence', emotion: 'sad' } } }),
      narr('The bed is narrow. The doctor\'s slippers are still under it. I lie down with my shoes on, and I listen.'),
      cut(
        { shot: { view: 'garden', move: 'static' }, dur: 3, sfx: 'footsteps_run' },
        line({ view: 'lift', move: 'handheld' }, 'crowd', '{name}? {name}! Has anybody seen {name}?', 'worried'),
        { shot: { view: 'balcony', move: 'pull' }, dur: 3.5, music: 'sorrow' },
        line({ view: 'lift', move: 'static' }, 'crowd', 'Maybe {they} went ahead. {They} would not just... Maybe {they} went ahead.', 'sad'),
      ),
      narr('They look for eleven minutes. They only had ten.'), think('Nobody says the true thing. They are being kind to me, in front of a door, while I lie behind it.'), sfx('door_heavy'),
    ], [
      stage('haven_atrium', { mood: 'empty', ambience: 'bunker', music: 'none', view: 'lift', cast: { noah: { mark: 'lift', emotion: 'sad' } } }),
      bring('daniel', 'gate', { emotion: 'tired' }), bring('claire', 'garden', { emotion: 'sad' }), bring('elena', 'balcony', { emotion: 'sad' }),
      narr('Nobody shouts. They pick up their bags. One after another they walk past me to the lift. Everybody says "excuse me".'),
      by('elena', 'There is a blanket on your chair. I did not want you to be cold.', 'sad'),
      by('daniel', 'You are not a bad person, {name}. I just cannot use your words any more. They do not hold anything.', 'tired'),
      say('noah', 'I will call you on the radio. Every evening. I am not saying "I promise". I am just going to do it.', { emotion: 'sad' }),
      exit('noah'), exit('daniel'), exit('claire'), exit('elena'), sfx('door_heavy'),
    ]),
    stage('apron', { mood: 'fog', label: 'HAVEN POINT', ambience: 'tarmac_wind', music: 'sorrow', view: 'takeoff', cast: {} }),
    cut(
      { shot: { view: 'stairs', move: 'static' }, dur: 3.5, sfx: 'door_close' },
      { shot: { view: 'nose_low', move: 'push' }, dur: 3.5, sfx: 'engine_start' },
      { shot: { view: 'from_window', move: 'pull' }, dur: 4 },
      { shot: { view: 'takeoff', move: 'static' }, dur: 5, sfx: 'engine_takeoff' },
      { shot: { view: 'runway', move: 'crane_up' }, dur: 4, sfx: 'wind_gust', music: 'none' },
    ),
    narr('I count them in the windows, out of habit. I get the number right. It does not help.'),
    when(has('c8_key'), [narr('For nine evenings the radio in the hall says, "{name}, if you are there, pick up." It is Noah. On the tenth evening he only says, "Okay."')], [
      narr('Noah calls every evening, as he said. On the first night he tells me that they are close. On the second night he tells me about the doors.'),
      narr('He says that somebody had to go outside, and that it took eleven minutes. He does not tell me who. I ask three times. "It does not matter," he says. "You were not here."'),
    ]),
    last(EMPTY, 'There are one hundred and fifty beds in this hill. I sleep in a different one every night, so that they stay warm. That is what I tell myself.', 'I grow tomatoes now. I water number twelve. People here are friendly to me. When I say, "I will be there," they smile, and they ask somebody else as well.'),
    when(traveling('meeting'), [narr('Somewhere a person is still holding a sign with my name on it. I said that I would come. I used that word for them too.')]),
    ...breakAll(),
    stage('haven_atrium', { mood: 'empty', ambience: 'bunker', music: 'none', view: 'council', cast: {} }),
    cut({ shot: { view: 'lift', move: 'push' }, dur: 4, sfx: 'metal_creak' }, { shot: { view: 'council', move: 'pull' }, dur: 5, sfx: 'static_burst' }),
    think('The chair at the head of the table is empty. I have tried it once. From there, you can see every door, and nobody comes through any of them.'),
    fx(journal('They left without me. I had used up all the words that could have stopped them.')),
    ending('broken_promise'),
  ]),

  // ============================================================ 4. NO WAY HOME
  scene('c8_end_stranded', 'No Way Home', [
    stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'none', view: 'wide_back', cast: { noah: { mark: 'aisle_front', emotion: 'tired' } } }),
    bring('daniel', 'aisle_mid', { emotion: 'tired' }), bring('elena', 'galley', { emotion: 'warm' }), bring('claire', 'seat_14a', { pose: 'sit', emotion: 'tired' }), bring('ethan', 'seat_14b', { pose: 'sit', emotion: 'tired' }), bring('sofia', 'seat_7c', { pose: 'sit', emotion: 'tired' }), bring('walter', 'seat_3a', { pose: 'sit', emotion: 'sad' }), bring('marcus', 'seat_14d', { pose: 'sit', emotion: 'tired' }),
    narr('07:30. We hang everything we own over the windows. Coats. Maps. The flag from the camp. Then we sit in the middle, close together, and the engines keep us warm.'),
    pilot('That sound is the left one. It has about four minutes. I am sorry. I would like to say something better than that.', 'tired'),
    cut(
      { shot: { view: 'window', move: 'push' }, dur: 4, sfx: 'engine_fail' },
      { shot: { view: 'aisle_low', move: 'push' }, dur: 4, sfx: 'metal_creak' },
      line({ on: 'noah', size: 'close' }, 'noah', 'That was the left one.', 'afraid'),
      { shot: { view: 'overhead', move: 'static' }, dur: 4, sfx: 'power_down' },
      line({ on: 'noah', size: 'extreme', move: 'push' }, 'noah', 'And that was the right one.', 'sad', { music: 'sorrow' }),
    ),
    narr('You do not notice how loud an engine is until it stops. I can hear everyone breathing. I can hear the snow.'),
    when(here('elena'), [say('elena', 'Ladies and gentlemen. We have arrived. Please stay in your seats until... Please stay in your seats.', { emotion: 'warm' })], [say('noah', 'We have arrived, I guess. Elena would say it now. "Please stay in your seats."', { emotion: 'sad' })]),
    narr('07:40. A line of light comes in under the broken shade, as thin as a hair. We all move our feet.'),
    sfx('sun_hum'),
    narr('Then there is a sound across the snow. The sun has found the small door behind the big ones. It takes less than a minute. Then the voice on the radio stops.'),
    fx(status('iris', 'dead'), morale(-20)),
    think('"If anyone is still alive." She said it for four days. Now nobody is saying it.'),
    oneOf([['walter', 'She was always very good with doors. She was so good with doors.', 'pain'], ['daniel', 'We were eighty metres away. All of us. We were eighty metres away.', 'pain'], ['noah', 'We were eighty metres away. We could see her camera.', 'pain']]),
    narr('We are alive that evening. And the next one. We go into the hall at night and take the blankets from the chairs. We say sorry each time.'),
    last(has('c8_drums'), 'We burned the two drums from the camp on the third night. "For whoever still has somewhere to go," the note said. We did not.', 'On the third day we found two drums of fuel in the camp, under a sheet. They had been there the whole time. Nobody had looked.'),
    last(has('c8_beacon'), 'The orange lamp stopped blinking on the second night. I had taken one of its batteries. I have not told the others.'),
    narr('Every night Noah sits at the radio and says the same sentence. He has started to sound like her.'),
    ...breakAll(),
    stage('meridian_ext', { mood: 'night', ambience: 'arctic_wind', music: 'none', view: 'aircraft', cast: {} }),
    cut(
      { shot: { view: 'aircraft', move: 'push' }, dur: 4.5, sfx: 'wind_gust' },
      line({ view: 'aircraft', move: 'static' }, 'radio', 'This is Flight 702. If anyone is still alive, we are here. We are still here.', 'tired', { sfx: 'static_burst' }),
      { shot: { view: 'wide', move: 'crane_up' }, dur: 6, sfx: 'wind_gust', flash: 'black' },
    ),
    fx(journal('The engines stopped, one at a time. We are eighty metres from the doors.')),
    ending('no_way_home'),
  ]),

  // ============================================================ 1. THE LAST SURVIVOR
  scene('c8_end_last', 'The Last Survivor', [
    when(is('d.c8_talk', 'one'), [
      stage('meridian_core', { mood: 'dark', ambience: 'meridian_hall', music: 'none', view: 'inner_door', cast: { iris: { mark: 'inner_door', emotion: 'tired' } } }),
      sfx('door_heavy'), narr('The hatch closes behind me. Through the small window I can see them. Nobody is hitting the glass. Noah lifts one hand, and then he does not know what to do with it.'),
      say('iris', 'So. What did you tell them, so that they stayed so quiet?', { emotion: 'cold' }), you('Nothing.'),
      say('iris', 'Then listen. You are one of mine now. The inner door breaks this morning. Somebody has to close the big ones, from outside.', { emotion: 'afraid' }), say('iris', 'How many did you say were out there? Good strong people?', { emotion: 'desperate' }),
      think('The hatch says "AIR: 1". They are walking back to the plane. I shout. It is very good glass.'),
    ], [
      stage('meridian_core', { mood: 'firstlight', ambience: 'meridian_hall', music: 'none', view: 'inner_door', cast: { iris: { mark: 'inner_door', emotion: 'desperate' } } }),
      narr('07:31. 07:33. It becomes a kind of game. The first person to lift their head will have to go.'),
      narr('At 07:34 the hatch opens. Nobody saw who opened it. Then we see that Noah\'s chair is empty. His headphones are still swinging.'),
      say('iris', 'He cannot turn it alone. Not in six minutes. Who goes with him? Who goes WITH him?', { emotion: 'desperate' }),
      think('I know where the stairs are. I looked for them an hour ago. I told myself that it was only a habit.'),
      fx(status('noah', 'dead', 'went out alone to the wheel'), souls(-1)),
    ]),
    ...fall(),
    stage('meridian_core', { mood: 'dark', ambience: 'meridian_hall', music: 'none', view: 'beds', cast: {} }),
    narr('I was on the stairs, with a steel hatch above my head. I had closed it myself. It was very quick, and it was very quiet, and I counted to a thousand.'),
    narr('It is evening now. The lamps still work. There are two hundred and twelve beds. I have tried four of them.'),
    last(any(has('d.c2_ration'), count('selfish', '>=', 3)), 'I had a chocolate bar in my pocket, from the machine at Gate 14. I kept it for six days, and told nobody. I eat it now. It tastes like the airport.', 'I find Elena\'s way of counting in my head. You do it with your eyes, and it takes ten seconds. It takes less than that.'),
    ...breakAll(),
    cut(
      { shot: { view: 'beds', move: 'pan_left' }, dur: 4.5, sfx: 'metal_creak' },
      { shot: { view: 'desk', move: 'push' }, dur: 4, sfx: 'static_burst' },
      line({ view: 'desk', move: 'push' }, 'radio', 'Hello? Hello, Meridian? We saw your light. We have a small plane, and not much fuel.', 'worried'),
      line({ view: 'desk', move: 'static' }, 'radio', 'Is somebody there? Are you the only one left?', 'worried', { music: 'sorrow' }),
      { shot: { view: 'dome', move: 'crane_up' }, dur: 5 },
    ),
    think('The red button is under my hand. All I have to do is say yes.'),
    narr('The voice asks again. And again. Then it says, "Okay," the way people say it to an empty room.'),
    fx(morale(-20), journal('I am the only one left. Somebody asked me. I did not answer.')),
    cut({ shot: { view: 'desk', move: 'pull' }, dur: 4, sfx: 'static_burst' }, { shot: { view: 'wide', move: 'pull' }, dur: 5, sfx: 'power_down', flash: 'black' }),
    ending('last_survivor'),
  ]),

  // ============================================================ 9. THE NEW ORDER
  scene('c8_end_order', 'The New Order', [
    say('gabriel', 'Thank you, {name}. You have no idea how lonely it is to be right.', { emotion: 'warm' }),
    bring('daniel', 'side_hatch', { emotion: 'angry' }), bring('victor', 'mast', { emotion: 'cold' }), act('guard', { mark: 'doors', emotion: 'afraid' }), act('guard2', { mark: 'panel', emotion: 'tired' }),
    by('daniel', 'I am going to remember what your face looked like. Just now. When you said it.', 'cold'),
    cut(
      { shot: { on: 'guard', size: 'close', move: 'push' }, dur: 3, sfx: 'breath_fast', music: 'dread' },
      line({ on: 'guard', size: 'medium' }, 'guard', 'You will tell her about the bed, sir? You will tell her that it was me?', 'afraid'),
      line({ on: 'gabriel', size: 'close' }, 'gabriel', 'I will tell her myself.', 'warm'),
      { shot: { view: 'doors', move: 'static' }, dur: 4, sfx: 'giant_door', shake: 0.5 },
      { shot: { view: 'horizon', move: 'push' }, dur: 4, sfx: 'sun_hum', mood: 'sunrise', music: 'none' },
    ),
    narr('The doors closed at 07:40. Exactly. He really is very good at this. Nobody opened the hatch for the two men. He had not told me that part. I had not asked.'),
    stage('meridian_core', { mood: 'alive', ambience: 'meridian_hall', music: 'unease', view: 'wide', cast: { gabriel: { mark: 'console', emotion: 'neutral' }, iris: { mark: 'inner_door', emotion: 'cold' }, noah: { mark: 'broadcast_desk', emotion: 'tired', pose: 'sit' } } }),
    bring('claire', 'beds', { emotion: 'cold' }), bring('maya', 'window_slit', { emotion: 'cold' }), bring('sofia', 'center', { emotion: 'tired' }),
    narr('Day 30. Nobody is hungry. The air is clean. The children have lessons. When I come into a room, people stand up. I have asked them not to.'),
    last(here('maya'), 'Maya gave me back every paper I ever showed her, in a neat pile. On the top she had put a stamp. "Do not publish."', 'Noah answers when I speak to him. "Yes." "No." "Of course." He used to correct himself all the time. He does not make mistakes any more.'),
    by('sofia', 'You asked how the clinic is. The clinic is very good. Please do not come here for your headaches. Come when you are really sick.', 'cold'),
    say('gabriel', 'Good evening, {name}. Two aircraft tonight. Sixty people. We have room for nine. I made some notes, but I always like to hear you first.', { emotion: 'warm', shot: { on: 'gabriel', size: 'close', move: 'push' } }),
    choose({ id: 'c8_first_list', prompt: 'Sixty names. The pen is good and heavy. He has already turned the paper around for you.', options: [
      opt('read', 'Read all sixty names first.', { fx: [morale(-3)], steps: [narr('It takes me until midnight. He waits. He makes tea. At the end I still have to mark nine.')] }),
      opt('mark', 'Mark the nine. You know how, by now.', { fx: [inc('gabriel_favor'), morale(-5)], steps: [narr('It takes four minutes. A nurse. A pilot. A man who repairs pumps. He looks at my marks and at his own. They are the same.')] }),
      opt('zero', 'Write your own name in the ninth place, and cross it out.', { fx: [morale(-2)], steps: [say('gabriel', 'We all do that in the first month. Then you see that it would help nobody.', { emotion: 'sad' }), narr('He says it kindly. He gives me a clean page.')] }),
    ] }),
    think('Number forty-four sells carpets. He has written beside it, "I will learn anything." I look at that line for a long time.'),
    fx(evid('nightfall_file')), ...settleOrder(),
    cut(
      { shot: { view: 'inner_door', move: 'push' }, dur: 4, sfx: 'glass_pound' },
      line({ on: 'gabriel', size: 'medium', angle: 'back' }, 'gabriel', 'You do not have to listen to that. I will stay with it. Go to bed.', 'warm'),
      { shot: { view: 'desk', move: 'push' }, dur: 4, music: 'sorrow' },
      { shot: { view: 'dome', move: 'crane_up' }, dur: 5, sfx: 'glass_pound', flash: 'black' },
    ),
    fx(journal('Everyone I brought here is alive. I write the list with Gabriel every evening.')),
    ending('new_order'),
  ]),

  // ============================================================ 7. THE IMPOSTOR
  scene('c8_end_impostor', 'The Impostor', [
    music('none'),
    when(is('walter_known', 'exposed'), [say('walter', 'You all know who I am. You have been very polite about it. I would like to be useful now, instead of forgiven.', { emotion: 'warm' })], [
      say('walter', 'There is a thing I have not told you. My name is not Finch. I am Aldous Wren. I made this place. I also made the first list.', { emotion: 'afraid' }),
      narr('It is very quiet. Somebody says, "He gave me his blanket." Somebody else says, "He gave my brother a number."'),
      oneOf([['sofia', 'You read my reports. You read every one of them, and you sat beside me for six days and asked about my health.', 'angry'], ['maya', 'Six days. I had your face in my bag for six days, beside my sister.', 'angry'], ['noah', 'You held my coat. In the storm. That was... that was really you?', 'shock']]),
      say('walter', 'Yes. I am afraid that both of them are me.', { emotion: 'pain' }),
    ]),
    when(has('c8_sat_walter'), [say('walter', 'I told you that it was a short question, {name}. "Who is the last person?" It is. You see?', { emotion: 'warm' })]),
    by('daniel', 'You do not get to pay for it with one walk, old man. It is not enough.', 'angry'),
    say('walter', 'No. It is not nearly enough. But it is the right number of minutes.', { emotion: 'warm' }),
    say('iris', 'Papa, please. I was so angry with you. I am not finished being angry. You cannot go in the middle of it!', { emotion: 'desperate', shot: { on: 'iris', size: 'extreme', move: 'push' } }),
    say('walter', 'You closed that door with two hundred people behind it. By yourself. I read about it in your voice every night. No child of mine should do it twice.', { emotion: 'pain', to: 'iris' }),
    narr('He does up his collar. He gives me his telephone. "It is almost empty," he says. "But she is here now. I do not need it."'),
    sfx('door_heavy'), exit('walter'),
    fx(status('walter', 'dead', 'closed his own doors'), souls(-1), set('c8_letter')),
    stage('meridian_ext', { mood: 'firstlight', ambience: 'arctic_wind', music: 'finale', view: 'doors', cast: {} }),
    cut(
      { shot: { view: 'horizon', move: 'push' }, dur: 3.5, sfx: 'wind_gust' },
      line({ view: 'doors', move: 'push' }, 'phone', 'Mind the step, Aldous.', 'warm', { sfx: 'radio_click' }),
      { shot: { view: 'doors', move: 'static' }, dur: 4, sfx: 'giant_door', shake: 0.4 },
      line({ view: 'horizon', move: 'pan_left' }, 'phone', 'Iris? It is only me. I can see the morning. I did face them the right way, you know.', 'warm'),
      line({ view: 'doors', move: 'push' }, 'iris', 'I am here, Papa. I picked up. I am here.', 'pain', { sfx: 'giant_door' }),
    ),
    stage('meridian_core', { mood: 'firstlight', ambience: 'meridian_hall', music: 'none', view: 'inner_door', cast: { iris: { mark: 'inner_door', emotion: 'pain', pose: 'kneel' }, noah: { mark: 'hall', emotion: 'sad' } } }),
    sfx('piano_note'), narr('Over the speaker, under the noise of the wheel, he is humming. It is the piece she practised one whole winter. He gets to the place where she always stopped.'), narr('He stops too.'),
    last(has('heard_song'), 'I know that place. I heard his hands stop above the keys at Saint Oran. He never knew how it ended.'),
    say('iris', 'It goes down, Papa. It goes down, and then home. Listen.', { emotion: 'pain', whisper: true, shot: { on: 'iris', size: 'extreme', move: 'push' } }),
    narr('She sings the rest. It is only nine notes. The doors close on the eighth.'),
    cut({ shot: { view: 'inner_door', move: 'static' }, dur: 3.5, sfx: 'door_slam', shake: 0.6 }, { shot: { view: 'dome', move: 'crane_up' }, dur: 4.5, music: 'sorrow' }),
    signal(),
    narr('We argued for a long time about the stone. Finch or Wren. A kind old man, or the man who wrote the first page.'),
    choose({ id: 'c8_stone', major: true, prompt: 'Iris cannot do it. She gives you the chisel. There is room for one name.', stakes: ['The people he hurt will read it.', 'So will the people he saved.'], options: [
      opt('wren', 'ALDOUS WREN.', { cost: 'Nobody will put flowers here.', fx: [set('walter_known', 'exposed'), inc('shared_evidence')], steps: [narr('People stop in front of it with their hands in their pockets. They do not know what to feel. I think that he would say that this is correct.')] }),
      opt('finch', 'WALTER FINCH.', { cost: 'It is the name he hid in.', steps: [narr('The children leave biscuits there. They tell each other about the old man who held doors open. All of it is true. It is just not all of it.')] }),
      opt('both', 'No name. Only: "He was on his way."', { cost: 'Someone will always ask who.', fx: [morale(3)], steps: [narr('Iris reads it with her finger. "He was always late," she says. She comes back every evening at six.')] }),
    ] }),
    ...livesFamily(), ...livesDoubt(), ...settle(),
    stage('meridian_core', { mood: 'alive', ambience: 'meridian_hall', music: 'sorrow', view: 'desk', cast: { iris: { mark: 'broadcast_desk', emotion: 'tired', pose: 'sit' } } }),
    cut(
      { shot: { view: 'desk', move: 'push' }, dur: 4, sfx: 'phone_buzz' },
      { shot: { on: 'iris', size: 'medium', move: 'push' }, dur: 3.5 },
      line({ on: 'iris', size: 'close' }, 'phone', 'Good evening, my girl. It is only me again. Today I will tell you about the weather.', 'warm'),
      { shot: { view: 'dome', move: 'crane_up' }, dur: 5, music: 'none', flash: 'black' },
    ),
    fx(journal('Aldous Wren closed the doors that he had drawn. We knew him as Walter.')),
    ending('impostor'),
  ]),

  // ============================================================ 6. THE SACRIFICE
  scene('c8_end_hero', 'The Sacrifice', [
    music('none'),
    when(has('c8_silent'), [think('I look at the floor. I count the lines between the stones. Then somebody walks past me.')]),
    when(has('c8_ran_out'), [
      stage('meridian_ext', { mood: 'sunrise', ambience: 'arctic_wind', music: 'finale', view: 'horizon', cast: { daniel: { mark: 'side_hatch', emotion: 'desperate', pose: 'run' } } }),
      say('daniel', 'I have you! I have you, {name}, do not look at it, look at me!', { emotion: 'desperate' }),
      narr('He did not open the hatch and wait. He came out. Of course he came out. He puts his coat over my head, and he pushes me through the hole with both hands.'),
      say('daniel', 'Close it. There is no air for a third time. Listen to me. CLOSE IT.', { emotion: 'pain', shot: { on: 'daniel', size: 'extreme', move: 'push' } }),
      narr('He pulls it shut himself, from the outside. There is no handle there. He uses his fingers.'),
      cut({ shot: { on: 'daniel', size: 'close' }, dur: 3, sfx: 'sun_burn', flash: 'white' }, { shot: { view: 'horizon', move: 'static' }, dur: 4, music: 'none' }),
      exit('daniel'),
    ], [
      // Iris runs the motor, so she leaves the door to the one who goes out.
      exit('iris'), ...hero((w) => [bring(w, 'inner_door', { emotion: 'tired' }), ...GOODBYE[w]]),
      sfx('door_heavy'),
      stage('meridian_ext', { mood: 'firstlight', ambience: 'arctic_wind', music: 'finale', view: 'doors', cast: {} }),
      ...hero((w) => [act(w, { mark: 'doors', emotion: 'pain', pose: 'reach' }), cut(
        { shot: { view: 'horizon', move: 'push' }, dur: 3.5, sfx: 'wind_gust' },
        { shot: { on: w, size: 'medium', angle: 'back', move: 'push' }, dur: 3.5, sfx: 'giant_door', shake: 0.3 },
        { shot: { on: w, size: 'close', move: 'handheld' }, dur: 3, sfx: 'breath_fast' },
        { shot: { view: 'doors', move: 'static' }, dur: 4, sfx: 'giant_door', shake: 0.5 },
        { shot: { on: w, size: 'extreme', move: 'push' }, dur: 3, mood: 'sunrise', sfx: 'sun_hum', music: 'none' },
        { shot: { view: 'doors', move: 'pull' }, dur: 3.5, sfx: 'door_slam', shake: 0.8, flash: 'white' },
      ), exit(w)]),
    ]),
    ...hero((w) => [fx(status(w, 'dead', 'stayed outside at the Meridian doors'), souls(-1))]),
    stage('meridian_core', { mood: 'firstlight', ambience: 'meridian_hall', music: 'none', view: 'inner_door', cast: { iris: { mark: 'console', emotion: 'pain' }, noah: { mark: 'hall', emotion: 'pain' } } }),
    when(has('c8_ran_out'), [narr('I lie on the floor inside, under his coat. It smells of smoke and hand soap.')], [narr('Then it is quiet. We stand at the inner door, and we listen for somebody to knock. Forty people, and nobody breathes.')]),
    say('noah', 'Maybe the hatch is stuck. It could be stuck. Should somebody... Should we...', { emotion: 'desperate' }),
    narr('Nobody answers him. It gets warm on the other side of the steel. After an hour he sits down.'),
    when(has('c8_silent'), [narr('They never asked me why I did not move. They only stopped looking at me when somebody said, "Who can help me with this?"'), fx(morale(-8))]),
    music('sorrow'),
    ...hero((w) => AFTER[w].map((s, i) => (i === 0 && w === 'daniel' ? when(has('c8_ran_out'), [narr('When it was dark, we opened the hatch. He was sitting against it. He was facing the door, not the sun.')], [s]) : s))),
    signal(),
    when(all(is('c8_hero', 'daniel'), SENT), [say('lena', 'Vesper calling. My name is Lena Cross. Is there a Daniel with you? He is tall. He never answers his phone.', { emotion: 'worried' }), narr('I hold the microphone for a long time. Then I tell her that he read the message. I tell her that he was not late.')]),
    ...livesFamily(), ...livesFriends(), ...livesDoubt(),
    when(all(promised('daniel_noone'), any(has('c8_silent'), is('c8_hero', 'tessa'))), [fx(promise('daniel_noone', 'broken'))]), ...settle(),
    stage('meridian_ext', { mood: 'night', ambience: 'arctic_wind', music: 'sorrow', view: 'doors', cast: {} }),
    narr('Once a week we open the big doors, at midnight, for one hour. We carry out one folding chair. We set it beside the wheel, facing the stars. Nobody sits on it.'),
    cut({ shot: { view: 'doors', move: 'pull' }, dur: 4.5, sfx: 'wind_gust' }, { shot: { view: 'horizon', move: 'pan_left' }, dur: 4 }, { shot: { view: 'wide', move: 'crane_up' }, dur: 6, music: 'none', flash: 'black' }),
    fx(journal('One of us held the wheel. The rest of us are alive.')),
    ending('sacrifice'),
  ]),

  // The player is the one who does not come back
  scene('c8_end_outside', 'The Sacrifice', [
    think('I take my hand off the glass, so that they do not have to look at it.'),
    cut(
      { shot: { view: 'horizon', move: 'push' }, dur: 4, sfx: 'sun_hum', music: 'finale' },
      { shot: { view: 'doors', move: 'pan_right' }, dur: 4, sfx: 'metal_creak' },
      { shot: { view: 'camp', move: 'push' }, dur: 4, music: 'none' },
    ),
    narr('There is one folding chair that fell over in the wind. I set it on its feet. It faces the east. They all do.'),
    when(any(holds('lila_star')), [think('I have a paper star in my pocket. A child gave it to me. "So you have one light that is safe." I hold it up. It is a good shape against the sky.')], [think('The doors are shut. I did that. Whatever else they write about me, I did that.')]),
    when(count('selfish', '>=', 3), [think('I kept so much for myself on the way here. It is strange. I cannot remember what most of it was.')]),
    think('It is warm. After six nights, it is so warm.'),
    cut({ shot: { view: 'horizon', move: 'push' }, dur: 5, flash: 'white', sfx: 'sun_burn' }),
    stage('meridian_core', { mood: 'alive', ambience: 'meridian_hall', music: 'sorrow', view: 'desk', cast: { noah: { mark: 'broadcast_desk', emotion: 'sad', pose: 'sit' }, iris: { mark: 'console', emotion: 'sad' } } }),
    ...(['maya', 'elena', 'sofia', 'marcus', 'ethan', 'victor', 'adrian'] as const).map((w) => when(all(is('c8_keeper', w), here(w)), [act(w, { mark: 'inner_door', emotion: 'pain', pose: 'slump' })])),
    say('noah', 'Okay. This is Noah Bennett, at The Meridian. I am going to read some names. It is something that {name} used to do.', { emotion: 'sad' }),
    say('noah', 'I will start with {them}. {They} had an ordinary ticket. "No connection." That is what they wrote down about {them}. No connection.', { emotion: 'pain', shot: { on: 'noah', size: 'close', move: 'push' } }),
    ...(['maya', 'elena', 'sofia', 'marcus', 'ethan', 'victor', 'adrian'] as const).map((w) => when(all(is('c8_keeper', w), here(w)), [say(w, 'I could have opened it. I counted. I was right. I want somebody to tell me that I was wrong.', { emotion: 'pain' })])),
    signal(), fx(souls(-1)), ...settle(),
    narr('The person at the hatch never told anybody how long they had waited. But that night, somebody carried a blanket outside, and stayed there until almost morning.'),
    cut({ shot: { view: 'desk', move: 'pull' }, dur: 4 }, { shot: { view: 'beds', move: 'pan_left' }, dur: 4.5 }, { shot: { view: 'dome', move: 'crane_up' }, dur: 5, music: 'none', flash: 'black' }),
    fx(journal('The doors are closed.')),
    ending('sacrifice'),
  ]),

  // ============================================================ 3. THE BETRAYED
  scene('c8_end_betrayed', 'The Betrayed', [
    narr('I know the face behind the glass. I chose it. The lever is right beside their hand.'),
    sfx('lock_click'),
    think('That is not the sound of a lock opening.'),
    music('betrayal'),
    when(hidden('adrian'), [say('phone', 'I am sorry, {name}. Two openings. He will call me in one hour, and he will want to know who is in charge here. I have to be able to say, "I am."', { emotion: 'cold' }), say('phone', 'It was eight numbers for one bed. You kept so many secrets for me. I thought that you had guessed.', { emotion: 'tired' })]),
    when(hidden('victor'), [say('phone', 'I warned you about lights, and about who pays. You did not want riddles. So here it is without one.', { emotion: 'cold' }), say('phone', 'The light is on the frame. If I open, it comes in. Forty people. I closed a door like this once, on paper. It was much easier.', { emotion: 'pain' })]),
    when(hidden('maya'), [say('phone', 'He has her. He has Luz. He said, "No witnesses, and she gets a window." I gave him the numbers. And you still picked me. Why did you pick me?', { emotion: 'pain' }), say('phone', 'You hid so many papers, {name}. If you had shown me one. If you had just one time shown me one.', { emotion: 'desperate' })]),
    when(hidden('ethan'), [say('phone', 'I can\'t. I can\'t, it is on the glass, it is on my HANDS. He said nobody would get hurt. I gave him the numbers, and he said nobody would...', { emotion: 'desperate' }), say('phone', 'You tied... you never trusted me with anything. Why would you trust me with THIS?', { emotion: 'pain' })]),
    narr('The face goes away from the window.'),
    cut({ shot: { view: 'doors', move: 'static' }, dur: 3, sfx: 'glass_pound' }, { shot: { view: 'horizon', move: 'push' }, dur: 3.5, sfx: 'sun_hum', flash: 'white', music: 'chase' }, { shot: { view: 'camp', move: 'handheld' }, dur: 3, sfx: 'footsteps_run', shake: 0.3 }),
    think('The camp. Three tents. Under the tents, there was a hole in the ice, where a family kept their food.'),
    narr('I pull the snow in after me with both hands. It is as small as a cupboard. It is as dark as anything I ever loved.'),
    fx(hp(-12)), sfx('heartbeat'),
    narr('I lie there for nine hours. I listen to the ice. I say the names of everybody who is inside. I leave one out. Then I say that one too.'),
    stage('meridian_ext', { mood: 'night', ambience: 'arctic_wind', music: 'none', view: 'camp', cast: {} }),
    narr('When it is dark, I walk to the hatch and I knock. Through the glass I can see lamps. Someone has put a coat over the window.'),
    signal(),
    when(SENT, [narr('But the mast is still talking. I fixed that with my own hands. All night I sit under it and listen to the truth go out, in Noah\'s voice.')], [narr('Later I hear Noah on the mast speaker. He is saying my name. "We waited for {them} at the hatch," he says. "{They} never came." That is what they told him.')]),
    say('radio', '...lost {name} this morning. {They} closed the doors for us. {They} never came back to the hatch. I am told that it was quick.'),
    think('Somebody told him. Somebody stood in front of him and said it, with a good sad face.'),
    choose({ id: 'c8_answer_noah', major: true, prompt: 'There is a radio in the frozen tent. It has a little battery left. Noah would hear you.', stakes: ['If you speak, forty people learn who is sleeping next to them.', 'That person holds the lever now. For all of them.'], options: [
      opt('speak', '"Noah. It is me. I knocked."', { cost: 'What happens in there tonight will be because of you.', fx: [inc('shared_evidence')], steps: [
        sfx('radio_click'), narr('There is no answer for a long time. Then I hear a chair fall over. Then many feet. Then the microphone goes dead.'),
        narr('The hatch does not open. There is no air left in it. At midnight they open the big doors for me, one hand wide.'), narr('The one who shut me out is not among the faces. Nobody will tell me where they are.'),
      ] }),
      opt('silent', 'Turn it off. They are safe. Let them sleep.', { cost: 'You will be dead to everyone you love.', steps: [
        narr('I take the drums and the small sledge. The nearest town is nine nights away. I walk when it is dark, and I bury myself when it is not.'),
        narr('For two nights I can still hear him on the radio. He reads the names every evening. He always starts with mine.'),
      ] }),
    ] }),
    ...settle(),
    cut({ shot: { view: 'doors', move: 'pull' }, dur: 4.5, sfx: 'wind_gust', music: 'sorrow' }, { shot: { view: 'mast', move: 'crane_up' }, dur: 4.5, sfx: 'static_burst' }, { shot: { view: 'wide', move: 'pull' }, dur: 5.5, music: 'none', sfx: 'lock_click', flash: 'black' }),
    fx(journal('I gave my life to one pair of hands. I should have asked whose voice it was, that night at Haven Point.')),
    ending('betrayed'),
  ]),

  // ============================================================ 11. THE FINAL BROADCAST
  scene('c8_end_broadcast', 'The Final Broadcast', [
    stage('meridian_ext', { mood: 'sunrise', ambience: 'arctic_wind', music: 'none', view: 'mast', cast: {} }),
    fx(set('c8_sent'), evid('exposure_reports')),
    cut(
      { shot: { view: 'mast', move: 'handheld' }, dur: 3, sfx: 'footsteps_run', shake: 0.3 },
      { shot: { view: 'mast', move: 'push' }, dur: 3, sfx: 'switch' },
      line({ view: 'mast', move: 'crane_up' }, 'noah', 'It is going out. {name}, it is going out! Everything! Do not let go!', 'desperate', { music: 'finale', sfx: 'power_up' }),
    ),
    narr('I sit down behind the steel box. It gives a piece of shade as big as a suitcase. My arm does not fit in it. That is the arm that holds the switch.'),
    when(holds('foil_blanket'), [narr('I put the last foil blanket over my arm. At Vesper the sign beside it said, "For everyone."')]),
    say('noah', 'You can talk, if you want. The line is open. Everybody can hear you.', { emotion: 'pain' }),
    choose({ id: 'c8_words', major: true, prompt: 'You have a few minutes, and the whole dark half of the world.', stakes: ['The records are going out by themselves.', 'This part is only you.'], options: [
      opt('night', '"Stay inside when it is light. Go out at night. Find each other."', { cost: 'It is not poetry. It will save some of them.', fx: [morale(4)], steps: [you('Cover the windows. Not with curtains. With wood. If you have room for one more person, put your lamp on the roof tonight. That is all. That is how it works.')] }),
      opt('truth', '"They knew. They decided not to tell you. I am telling you."', { cost: 'Some of them will go and look for somebody to hang.', fx: [inc('shared_evidence')], steps: [you('Nobody made the light. But some people saw it coming, and they made a list. You were not on it. I was not on it either. It is good to meet you.')] }),
      opt('names', 'Say the names of the people from Flight 702.', { cost: 'It takes all the time that you have.', fx: [morale(4)], steps: [you('Sixty-one people got on a plane. I want to tell you about them. There was a man with a tie. There was a girl called Nell, who got to fourteen.')] }),
    ] }),
    narr('Two minutes. My sleeve is smoking. I cannot feel the hand, so I look at it, to be sure that it is still holding on.'),
    narr('And then somebody answers.'),
    music('hope'), ...answers(),
    when(any(here('daniel'), knows('warning_texts')), [
      say('lena', 'Vesper. This is Lena Cross. I am under the terminal with ninety people. I sent you a message once. You did not listen to me.', { emotion: 'warm' }),
      you('No. I am sorry. You were right.'), say('lena', 'No. I was not. Look at what you did with it.', { emotion: 'pain' }),
    ]),
    say('noah', 'There are more. {name}, there are hundreds. They are all... I cannot answer them all. They are ALL talking.', { emotion: 'pain' }),
    think('Four minutes. I could let go now. I hold on for a little longer, because it is so good to hear them.'),
    ...settle(), fx(souls(-1)),
    cut(
      { shot: { view: 'mast', move: 'crane_up' }, dur: 4.5, sfx: 'radio_voice' },
      { shot: { view: 'horizon', move: 'push' }, dur: 5, sfx: 'sun_hum', flash: 'white', music: 'none' },
    ),
    stage('sky', { mood: 'night', ambience: 'sky_wind', music: 'finale', view: 'far' }),
    narr('That night a pilot, nine hundred kilometres to the south, looked down and saw a lamp on a roof. Then another one. Then a whole street of them.'),
    cut(
      { shot: { view: 'below', move: 'push' }, dur: 5 },
      line({ view: 'far', move: 'pan_right' }, 'radio', 'We have a lamp. We have room for two.', 'warm'),
      line({ view: 'top', move: 'push' }, 'radio', 'We have a cellar, and a doctor, and a very bad guitar.', 'warm'),
      line({ view: 'far', move: 'push' }, 'noah', 'This is The Meridian. If you can hear this, you are not alone.', 'warm', { dur: 6 }),
      { shot: { view: 'top', move: 'crane_up' }, dur: 5, flash: 'black', music: 'none' },
    ),
    fx(journal('I held the switch. They answered.')),
    ending('final_broadcast'),
  ]),

  // ============================================================ 5. THE TRUTH
  scene('c8_end_truth', 'The Truth', [
    fx(set('c8_sent'), rel('maya', { trust: 10 })),
    say('noah', 'It is ready. It is one button. It is green, which feels wrong. Do you want to...', { emotion: 'worried' }),
    when(here('maya'), [act('maya', { mark: 'center', emotion: 'afraid' }), you('Maya.'), say('maya', 'Me? No. I...', { emotion: 'shock' }), narr('She looks at the button. Five weeks, and then six days. She puts her finger on it as if it could be hot.'), say('maya', 'Good morning. My name is Maya Reyes. I should have told you this five weeks ago.', { emotion: 'pain', shot: { on: 'maya', size: 'close', move: 'push' } })],
      [narr('I press it. My voice sounds like somebody I would not trust. "Good morning," I say. "My name is {name}. There is a thing that they decided not to tell you."')]),
    cut(
      { shot: { view: 'desk', move: 'push' }, dur: 3.5, sfx: 'power_up', music: 'finale' },
      line({ view: 'dome', move: 'crane_up' }, 'radio', 'Fourteen deaths, in nine months. Every page says, "Do not publish." We are going to publish.', 'neutral'),
    ),
    stage('sky', { mood: 'night', ambience: 'sky_wind', music: 'finale', view: 'far' }),
    cut({ shot: { view: 'far', move: 'pan_right' }, dur: 4.5, sfx: 'static_burst' }, { shot: { view: 'below', move: 'push' }, dur: 4.5, sfx: 'radio_voice' }, { shot: { view: 'top', move: 'crane_up' }, dur: 4 }),
    stage('meridian_core', { mood: 'alive', ambience: 'meridian_hall', music: 'hope', view: 'desk', cast: { noah: { mark: 'broadcast_desk', emotion: 'shock', pose: 'sit' }, iris: { mark: 'console', emotion: 'relieved' } } }),
    bring('maya', 'center', { emotion: 'tired' }), bring('daniel', 'hall', { emotion: 'worried' }),
    ...answers(),
    when(here('daniel'), [
      say('lena', 'Vesper. My name is Lena Cross. I have ninety people under the terminal. Is there a Daniel with you? He is tall. He never answers his phone.', { emotion: 'worried' }),
      act('noah', { mark: 'window_slit', emotion: 'shock' }), act('daniel', { mark: 'broadcast_desk', emotion: 'shock', run: true }), narr('He takes the microphone. He opens his mouth. He has given orders in burning buildings, and he cannot find one word.'),
      say('daniel', 'I read it, Lena. I read your message.', { emotion: 'pain', shot: { on: 'daniel', size: 'extreme', move: 'push' } }), say('lena', 'I know you did, idiot. I watched you put the phone away.', { emotion: 'warm' }),
    ]),
    music('unease'),
    narr('And then the other calls came. That is the part I have to tell you too.'),
    last(has('c8_proven'), 'In one city they believed it at once. They walked to the house of a minister, at night, and they broke every window. In the morning there were eleven people behind those windows.', 'Half of them did not believe it. "Angry people with a microphone," they said. They opened their curtains to prove it.'),
    narr('Somebody read the list out loud in a shelter in the south. A man who was marked KEEP had been a baker there. They put him outside. He had never heard of the list.'),
    last(all(has('gabriel_follows'), not(statusIs('gabriel', 'dead'))), 'At Blackridge the soldiers cut off their own bracelets, and opened the fence. Nobody knows where the people went. But they went.', 'At Blackridge somebody opened the fence from the inside. He made bread before all this, they say.'),
    say('noah', 'Did we do that? {name}? The baker. Was that us?', { emotion: 'pain' }),
    choose({ id: 'c8_go_on', prompt: 'The green button is still lit. More records are waiting. So are more names.', options: [
      opt('on', '"Yes. That was us. Read the next page."', { fx: [inc('shared_evidence'), morale(-2)], steps: [narr('He reads the next page. His voice does not shake any more. I do not know if that is good.')] }),
      opt('care', '"Yes. From now on, no names. Only what they did."', { fx: [morale(3)], steps: [by('maya', 'That is a kind of hiding too. You know that. But all right. I can live with that one.', 'tired'), narr('I hold the pen that crosses out the names. It is heavier than I expected.')] }),
    ] }),
    music('hope'),
    narr('Day 12. The first plane landed at night. Thirty people. The next day, two more. We stood at the doors with lamps, and we asked who they were. Not how many.'),
    last(promised('miriam_medicine'), 'One of the planes went back to the coast with nine days of pills, and then nine more. The pilot says that the kettle was already on.'),
    ...livesFamily(), ...livesFriends(), ...livesDoubt(), ...settle(),
    stage('meridian_ext', { mood: 'night', ambience: 'arctic_wind', music: 'finale', view: 'mast', cast: {} }),
    cut(
      { shot: { view: 'doors', move: 'pull' }, dur: 4.5, sfx: 'giant_door' },
      { shot: { view: 'horizon', move: 'pan_left' }, dur: 4.5 },
      line({ view: 'mast', move: 'crane_up' }, 'noah', 'This is The Meridian. Tonight we have four new voices. I will read you their names.', 'warm'),
      { shot: { view: 'wide', move: 'crane_up' }, dur: 6, sfx: 'radio_voice', flash: 'black' },
    ),
    fx(journal('We told everyone. It saved people, and it killed people, and I would press the button again.')),
    ending('truth'),
  ]),

  // ============================================================ 2. TOGETHER
  scene('c8_end_together', 'Together', [
    when(is('d.c8_evidence', 'broadcast'), [narr('The records lie on the desk. The switch on the mast is up. I could have held it. I know exactly how far it was. Noah never says one word about it.')]),
    narr('We sleep. All of us, at the same time, in beds. Nobody keeps watch. I wake up because it is so quiet, and then I understand that quiet is allowed.'),
    stage('meridian_core', { mood: 'alive', ambience: 'meridian_hall', music: 'hope', view: 'beds', cast: { iris: { mark: 'center', emotion: 'relieved' }, noah: { mark: 'broadcast_desk', emotion: 'warm' } } }),
    bring('elena', 'beds', { emotion: 'warm' }), bring('daniel', 'inner_door', { emotion: 'tired', pose: 'sleep' }), bring('claire', 'garden', { emotion: 'warm' }), bring('walter', 'window_slit', { emotion: 'warm' }), bring('maya', 'console', { emotion: 'tired' }),
    cut({ shot: { view: 'beds', move: 'pan_left' }, dur: 4.5 }, { shot: { view: 'desk', move: 'push' }, dur: 4 }, { shot: { on: 'noah', size: 'medium', move: 'push' }, dur: 3 }),
    narr('Iris had two hundred and twelve paper names on the beds. In the evening we write them all on the wall, one by one. It takes until midnight.'), when(has('c8_beds'), [narr('I know some of them already. I read them in the first hour, when I did not know why.')]),
    when(here('elena'), [say('elena', 'I am ready to count. How many are we?', { emotion: 'warm' }), narr('She lifts her hand. She looks along the row. Then she puts the hand down again.'), say('elena', 'No. You know what? Everybody, please say your name.', { emotion: 'warm' })],
      [say('noah', 'Elena would count us now. How many are we?', { emotion: 'sad' }), narr('Nobody says a number. Then a child on the stairs says her name. Then the person beside her does.')]),
    narr('It goes around the hall in the half dark, like it did on the first evening, while we were waiting for a cloud. This time nobody stops before their last name.'),
    when(here('walter'), [
      when(has('c8_met'), [
        sfx('piano_note'), narr('Walter hums while he folds blankets. He gets to a certain place, and he stops. On the other side of the hall, without looking up, Iris hums the end.'),
        narr('He has to sit down for a while. When I ask him if he is all right, he says, "Quite all right. It goes down. I never knew that it goes down."'),
      ], [say('walter', 'She is not talking to me yet. She put a cup of tea beside my bed. It was too strong. She remembers how I like it.', { emotion: 'warm' }), fx(set('c8_letter'))]),
    ]),
    last(has('c8_gab_in'), 'Gabriel washes the plates. On the fourth night a woman sat down across from him and told him about her mother, for two hours. He did not say one word. He did not leave.'),
    last(is('d.c8_evidence', 'leverage'), 'Every night one of us sits at the radio, and answers. Last week it was a family in a fishing boat. Iris went out with the lamp herself.'),
    last(is('d.c8_evidence', 'secret'), 'The folder is in the second drawer. I check it sometimes. One day somebody will have taken it, and the drawer will be empty. I think that I will be glad.'),
    last(is('d.c8_evidence', 'destroy'), 'People ask how it all began. I say that I do not know. There is a black mark on the floor where the lists burned. The children think it was a cooking accident.'),
    last(is('d.c8_evidence', 'give'), 'In the spring Iris came to me with the folder. "I have read it four times," she said. "I am ready to be hated. Help me turn on the microphone."'),
    last(has('c8_summer'), 'The air is thin. We walk slowly, and we laugh sitting down. Four months. Noah is working on it. Nobody has asked who should go outside.'),
    last(has('c8_forty_kept'), 'The people from the plane come in to eat at six. Every week somebody trades beds with them. It started without me. I was ashamed, and then I took my turn.'),
    ...livesFamily(), ...livesFriends(), ...livesDoubt(), ...settle(),
    when(survivors('<=', 4), [narr('There are not many of us left at the long table. We set a cup for each of the others. Six cups. Seven. Nobody has ever moved one of them to make space.')]),
    stage('meridian_ext', { mood: 'night', ambience: 'arctic_wind', music: 'finale', view: 'doors', cast: {} }),
    narr('Night 30. We open the big doors for one hour. We carry out the folding chairs. All of them. We turn them around, to the west, where it is dark, and we sit down.'),
    cut(
      { shot: { view: 'doors', move: 'pull' }, dur: 5, sfx: 'giant_door' },
      line({ view: 'horizon', move: 'pan_left' }, 'noah', 'I had never looked at them before. Stars. I always had headphones on.', 'warm'),
      { shot: { view: 'mast', move: 'crane_up' }, dur: 5 },
      { shot: { view: 'wide', move: 'crane_up' }, dur: 6, flash: 'black', music: 'none' },
    ),
    fx(journal('We are here. Ask me who, and I will tell you all of them.')),
    ending('together'),
  ]),

  // ============================================================ 12. BEYOND THE LIGHT
  scene('c8_end_beyond', 'Beyond the Light', [
    music('mystery'),
    say('iris', 'What did you say?', { emotion: 'shock' }),
    you('The wheel is outside. The hatch is a trap. Everybody asks how that person gets back in. Why does that person have to come back in?'),
    when(here('walter'), [say('walter', 'I never asked where they go afterwards.', { emotion: 'shock' }), you('West, Walter. They go west.')], [think('Walter\'s own words were in the drawing. "The one outside decides." He never asked where that person goes afterwards. They go west.')]),
    say('noah', 'Halcyon. "We stood in the sun for eleven minutes. Nobody died." But that could be a lie. That could be a madman with a typewriter!', { emotion: 'afraid' }),
    you('Yes.'),
    pilot('We have fuel for one leg. The night is still over there. If we stay ahead of the light, we land in the dark. If there is a place to land.', 'worried'),
    choose({
      id: 'c8_west', major: true, prompt: 'Behind you there are beds, and walls, and years. In front of you there is one line on a map.',
      stakes: ['If Halcyon is real, everything we know about the sun is wrong.', 'If it is a lie, you will all die in daylight, over an empty sea.', 'Iris and her children are safe either way.'],
      options: [
        opt('ask', '"Nobody is coming because I said so. Who wants to know?"', { cost: 'Some of them will stay. You may never see them again.', fx: [morale(6), set('c8_asked_west')], steps: [narr('For a moment there is no hand. Then Noah\'s goes up. He looks at it as if it belongs to somebody else.')] }),
        opt('alone', '"Only the pilot and me. Everyone else has a bed now."', { cost: 'They will have to watch you leave.', fx: [set('c8_west_alone'), rel('daniel', { resentment: 5 })], steps: [say('noah', 'And who works the radio? You? You hold it upside down. I am coming. Do not argue, I will start to think about it.', { emotion: 'desperate' })] }),
      ],
    }),
    say('iris', 'If it is true, tell me. If it is not true... then do not tell me for a while.', { emotion: 'sad' }),
    when(here('walter'), [say('walter', 'I shall stay here, I think. I have only just arrived. But I would like to help with the wheel. I know where the step is.', { emotion: 'warm' })]),
    fx(set('c8_letter')),
    stage('meridian_ext', { mood: 'firstlight', ambience: 'arctic_wind', music: 'finale', view: 'doors', cast: { noah: { mark: 'panel', emotion: 'desperate' } } }),
    bring('daniel', 'doors', { emotion: 'desperate' }), when(not(here('daniel')), [bring('maya', 'doors', { emotion: 'desperate' })]), when(here('priya'), [act('priya', { mark: 'aircraft', emotion: 'worried' })], [bring('halloran', 'aircraft', { emotion: 'worried' })]),
    narr('07:29. There are six of us on the wheel. There was always room for six. Nobody had ever tried it with more than two.'),
    cut(
      { shot: { view: 'doors', move: 'push' }, dur: 4, sfx: 'giant_door', shake: 0.4 },
      line({ on: 'noah', size: 'close', move: 'handheld' }, 'noah', 'It is moving! It is moving so fast! Oh, it hates us!', 'relieved'),
      { shot: { view: 'doors', move: 'pull' }, dur: 3.5, sfx: 'door_slam', shake: 0.7 },
      line({ view: 'horizon', move: 'push' }, 'iris', '07:36. You have four minutes. Go. Go and find out.', 'relieved'),
      { shot: { view: 'aircraft', move: 'handheld' }, dur: 3, sfx: 'footsteps_run' },
    ),
    stage('sky', { mood: 'dawn', ambience: 'sky_wind', music: 'finale', view: 'chase' }),
    cut(
      { shot: { view: 'chase', move: 'handheld' }, dur: 4, sfx: 'engine_takeoff', shake: 0.3 },
      { shot: { view: 'wing', move: 'push' }, dur: 4, sfx: 'sun_hum' },
      { shot: { view: 'front', move: 'push' }, dur: 4, mood: 'night' },
      { shot: { view: 'far', move: 'pan_right' }, dur: 4.5 },
    ),
    stage('flightdeck', { mood: 'night', ambience: 'flightdeck', music: 'mystery', view: 'windscreen', cast: { noah: { mark: 'jump_seat', emotion: 'afraid', pose: 'sit' } } }),
    bring('priya', 'left_seat', { pose: 'sit', emotion: 'tired' }), when(not(here('priya')), [bring('halloran', 'left_seat', { pose: 'sit', emotion: 'tired' })]),
    signal(),
    when(has('c8_west_alone'), [narr('There are one hundred and eighty empty seats behind us. Elena\'s blankets are still folded on them. Somebody has put a note on mine. "Come back and tell us."')], [when(has('c8_asked_west'), [narr('I walk through the cabin and count hands. Every hand that went up is here. Nobody told them to come. I have never carried anything so heavy.')])]),
    narr('Seven hours over black water. Nobody sleeps. The needle goes down, the way needles do.'),
    say('noah', 'There is a signal. It is really weak. It is not a voice. It is... I think it is a piano?', { emotion: 'shock' }),
    pilot('Lights. Down there. Those are not runway lights. Those are... are those people? Holding lamps?', 'shock'),
    ...settle(),
    cut(
      { shot: { view: 'windscreen', move: 'push' }, dur: 4, sfx: 'static_burst', music: 'none' },
      line({ view: 'panel', move: 'push' }, 'radio', 'Aircraft from the east, this is Halcyon. We see you. How many are you?', 'neutral'),
      { shot: { on: 'noah', size: 'extreme', move: 'push' }, dur: 2.5, sfx: 'heartbeat' },
      line({ view: 'panel', move: 'static' }, 'radio', 'No. Forgive me. That is an old question. Who are you?', 'warm', { music: 'hope' }),
    ),
    narr('We land in the dark. We say our names. They give us soup. And then, at the end of the night, they take us outside, and they give us chairs.'),
    think('Folding chairs. All of them face the east.'),
    say('noah', '{name}. {name}, this is how it happened to them. This is exactly how it happened to them.', { emotion: 'afraid', whisper: true }),
    say('radio', 'Day 61. Sunrise in one minute. You may go inside. Nobody will think less of you.'),
    think('The door behind us is open. It is three steps. The sky is turning pink. An old woman next to me takes my hand. Hers is brown, from the sun.'),
    stage('sky', { mood: 'dawn', ambience: 'sky_wind', music: 'none', view: 'far' }),
    cut({ shot: { view: 'far', move: 'push' }, dur: 6, sfx: 'heartbeat' }, { shot: { view: 'front', move: 'push' }, dur: 5, sfx: 'sun_hum', flash: 'white' }),
    think('I do not close my eyes.'),
    fx(journal('We closed the doors, and we did not go in. We went west.')),
    ending('beyond'),
  ]),
];

function breakAll(): Step[] { return (['walter_call', 'maya_truth', 'miriam_medicine', 'daniel_noone', 'lang_out'] as const).map((p) => when(promised(p), [fx(promise(p, 'broken'))])); }
function settleOrder(): Step[] { return [when(promised('daniel_noone'), [fx(promise('daniel_noone', 'broken'))]), when(promised('maya_truth'), [fx(promise('maya_truth', 'broken'))]), when(promised('miriam_medicine'), [fx(promise('miriam_medicine', 'broken'))]), ...settle()]; }
/** The doors stay open, and the fourth morning comes in. */
function fall(): Step[] {
  return [
    stage('meridian_ext', { mood: 'sunrise', ambience: 'arctic_wind', music: 'sunrise', view: 'horizon', cast: {} }),
    cut(
      { shot: { view: 'horizon', move: 'push' }, dur: 4, sfx: 'sun_hum' },
      { shot: { view: 'doors', move: 'static' }, dur: 3.5, sfx: 'metal_creak' },
      line({ view: 'doors', move: 'push' }, 'iris', 'It is on the inner door. Everybody get back. Get the children to the stairs. Get them to the...', 'desperate', { sfx: 'alarm_base' }),
      { shot: { view: 'doors', move: 'shake' }, dur: 3, sfx: 'giant_door', shake: 0.8, flash: 'white', music: 'none' },
    ),
    fx(status('iris', 'dead')),
  ];
}
