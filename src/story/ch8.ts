// Chapter 8: The Meridian, and the twelve endings. The endings themselves are in ch8-ends.ts, the shared helpers in ch8-kit.ts.
//
// The trap: the eastern doors stand open. The inner door has survived three sunrises and will not survive a fourth.
// The door rails are frozen, and will be warm eleven minutes before the sun. Someone has to turn the wheel outside.
// The small hatch has air for two more openings: one to let a person out, one to let that person back in.
//
// How the endings are reached (the journey first, the last choice second):
//   empty_haven      Haven Point was empty, and the player keeps the group there.
//   broken_promise   two or more promises broken, and the player answers it badly. Or the player uses Kessler's secret key.
//   no_way_home      Iris does not open, and the player cannot change her mind (no fuel, no hope).
//   last_survivor    the player asks for a place for one. Or refuses the wheel, and nobody is loyal enough to go instead.
//   new_order        Gabriel followed the plane, and the player shares his list.
//   betrayed         the traitor of Haven Point was never found, and the player gives them the hatch.
//   impostor         Walter turns his own wheel.
//   sacrifice        a loyal person (or the player) stays outside.
//   final_broadcast  the player closes the doors, then gives up the way back to hold the radio switch.
//   truth / together the player turns the wheel and comes back alive, with or without sending the records.
//   beyond           the Halcyon log, enough evidence and fuel: close the doors from outside and do not go in.
import { chapter, scene, title, stage, cut, say, you, think, narr, choose, opt, explore, spot, talk, task, when, fx, rel, set, inc, evid, loseItem, res, hp, exposure, morale, souls, status, objective, done, has, is, here, holds, knows, count, resIs, trusts, relIs, moraleIs, bg, regret, promised, brokenPromises, evidenceCount, statusIs, not, all, any, goto, sfx, music, mood, flash, act, exit, hpIs, die } from '../engine/dsl';
import type { MainId } from './catalog';
import type { Cond, OptionDef, Step } from '../engine/types';
import { bring, bringFree, by, CAN_GO_WEST, EMPTY, FOLLOWED, forgiven, hidden, line, oneOf, pilot, placed, SENT, BROADCAST, WOULD_GO } from './ch8-kit';
import { endings } from './ch8-ends';
import { rest } from './rest';

const soulsIs = (op: '>=' | '<=', n: number): Cond => ({ c: 'num', path: 'souls', op, n });
const STEPPED = has('c8_stepped');

const NAMES_AT_HATCH: { who: MainId; text: string; cost: string }[] = [
  { who: 'daniel', text: 'Daniel.', cost: 'He will run out for you, even if it is too late.' },
  { who: 'maya', text: 'Maya.', cost: 'She has counted every time you hid something.' },
  { who: 'elena', text: 'Elena.', cost: 'She has opened doors for a living. Never one like this.' },
  { who: 'sofia', text: 'Sofia.', cost: 'If the numbers say close it, she will close it.' },
  { who: 'marcus', text: 'Marcus.', cost: 'He blames himself for every roof. He would blame himself for you.' },
  { who: 'ethan', text: 'Ethan.', cost: 'He is very young, and his hands shake.' },
  { who: 'victor', text: 'Victor.', cost: 'He believes in closed doors.' },
  { who: 'adrian', text: 'Adrian.', cost: 'He will be alone with the only lock in the world.' },
  { who: 'noah', text: 'Noah.', cost: 'He is brave by accident. This has to be on purpose.' },
];
const keeperOption = (k: (typeof NAMES_AT_HATCH)[number]): OptionDef => opt(k.who, k.text, { if: k.who === 'noah' ? undefined : here(k.who), cost: k.cost, fx: [set('c8_keeper', k.who)] });
/** Runs steps for whoever stands at the hatch. */
const keeperSays = (f: (who: MainId) => Step[]): Step[] => NAMES_AT_HATCH.map((k) => when(all(is('c8_keeper', k.who), here(k.who)), f(k.who)));

export const ch8 = chapter({
  n: 8, title: 'THE FINAL LIGHT', place: 'The Meridian', time: 'Night 6', start: 'c8_choice',
  blurb: 'Two steel doors that face the sunrise. Somebody has to stand outside them.',
  scenes: [
    // ============================================================ 1. WHO GETS ON
    scene('c8_choice', 'Who gets on', [
      title(8, 'THE FINAL LIGHT', 'The Meridian', 'Night 6'),
      when(EMPTY, [stage('haven_atrium', { mood: 'empty', ambience: 'bunker', music: 'unease', view: 'lift', cast: { noah: { mark: 'lift', emotion: 'worried' } } })],
        [stage('haven_atrium', { mood: 'warm', ambience: 'bunker', music: 'unease', view: 'lift', cast: { noah: { mark: 'lift', emotion: 'worried' }, kessler: { mark: 'council_head', emotion: 'tired' } } })]),
      bring('priya', 'center', { emotion: 'tired' }), when(not(here('priya')), [bring('halloran', 'center', { emotion: 'tired' })]),
      bring('daniel', 'gate', { emotion: 'worried' }), bring('sofia', 'clinic_door', { emotion: 'tired' }), bring('elena', 'balcony', { emotion: 'worried' }), bring('claire', 'garden', { emotion: 'worried' }),
      cut(
        { shot: { view: 'wide', move: 'crane_down' }, dur: 4, sfx: 'metal_creak' },
        { shot: { view: 'lift', move: 'push' }, dur: 3, sfx: 'door_heavy' },
        line({ on: 'noah', size: 'close', move: 'push' }, 'noah', 'Ten hours north. One place to land. She has been saying the same sentence for two days.', 'worried'),
      ),
      when(resIs('fuel', '>=', 4), [pilot('We have fuel to get there, and to leave again. I have not said that sentence all week.', 'relieved')], [
        when(resIs('fuel', '>=', 2), [pilot('We have fuel to get there. Not to come back. I want everyone to hear that before they sit down.', 'tired')],
          [pilot('We do not have enough. We have almost enough. Up there, those are very different words.', 'afraid')]),
      ]),
      when(any(is('d.c7_places', 'weak'), is('d.c7_places', 'skill'), is('d.c7_places', 'lots')), [say('kessler', 'The people you gave me are asleep. I did not wake them to say goodbye. It was a decision. You know how that is.', { emotion: 'tired' }), when(soulsIs('>=', 12), [fx(souls(-3))])]),
      // The people who cannot walk
      think('Two of our people cannot walk. Mr. Abara from row one, who is afraid of heights. And Nora, from row nine.'),
      by('sofia', 'Ten hours in the cold will kill one of them. I cannot tell you which one. But one.', 'cold', { shot: { on: 'sofia', size: 'close', move: 'push' } }),
      when(EMPTY, [oneOf([['daniel', 'And if they stay here? Alone, in an empty hill, with Gabriel on his way?', 'angry'], ['noah', 'But if they stay, they are alone in here. And Gabriel knows this address.', 'worried']])],
        [oneOf([['daniel', 'And if they stay? This place has ten days of air. We would leave them in a nice clean grave.', 'angry'], ['noah', 'But this place has ten days of air left. So what are we leaving them in, exactly?', 'worried']])]),
      choose({
        id: 'c8_load', major: true, prompt: 'Two people on two stretchers. They can hear you. They are pretending that they cannot.',
        stakes: ['The flight will probably kill one of them.', 'This hill will kill both of them, but slowly, and in a bed.', 'The heater and the stretchers cost medicine and time.'],
        options: [
          opt('take', 'Carry them on board. Nobody gets left in a hill.', { cost: 'One of them may not see the morning.', fx: [res('medicine', -1), rel('daniel', { trust: 8, loyalty: 8 }), rel('sofia', { trust: -6 })], steps: [
            by('daniel', 'Good. You take the feet. Mr. Abara, look at me. Not at the stairs. At me.', 'relieved'),
            by('sofia', 'Then I sit between them. With one hand on each. All night.', 'tired'),
          ] }),
          opt('leave', 'They stay, with our medicine and somebody to sit with them.', { cost: 'Daniel will count them every time he counts us.', fx: [res('medicine', -1), souls(-3), rel('sofia', { trust: 6 }), rel('daniel', { trust: -8, resentment: 6 })], steps: [
            by('daniel', 'You can call it staying. I know what it is called.', 'cold'),
            narr('Mr. Abara shakes my hand. "I am only afraid of heights," he says. "Under a hill, I am very brave."'),
          ] }),
          opt('ask', 'Kneel down, and ask them. Take as long as it takes.', { cost: 'We will take off late. The sun will not.', fx: [set('c8_late'), souls(-2), rel('elena', { trust: 6 }), rel('daniel', { trust: 4 }), rel('sofia', { respect: 6 }), morale(4)], steps: [
            narr('Mr. Abara asks for ten minutes to think. He uses all ten. "I would like to see it," he says. "The last place."'),
            narr('Nora shakes her head. "I am tired of being carried," she says. A woman I never spoke to sits down beside her and takes off her coat.'),
            pilot('Forty minutes. I am not angry. I am only telling the sun\'s side of it.', 'worried'),
          ] }),
        ],
      }),
      // Claire and the cup of tea
      when(all(here('claire'), here('ethan')), [
        act('claire', { mark: 'garden', emotion: 'desperate' }),
        say('claire', 'I put one of Sofia\'s pills in his tea. He will sleep for six hours.', { emotion: 'desperate', whisper: true, shot: { on: 'claire', size: 'close', move: 'push' } }),
        say('claire', 'When he wakes up, you will be gone, and he will be alive. Help me carry him to a bed. Please.', { emotion: 'desperate', whisper: true }),
        think('Ethan is sitting against the wall with the cup in his hand. He told me that he was good at carrying people.'),
        choose({
          id: 'c8_tea', major: true, prompt: 'He has not finished the cup. Half of it is still there.',
          stakes: ['If he sleeps, he lives. He never asked for that.', 'If he wakes, he comes with us. So does she.', 'Whatever you do, one of them will know.'],
          options: [
            opt('sleep', 'Help her carry him. Say nothing.', { cost: 'We lose them both. He will never forgive it.', steps: [
              narr('He is heavier than he looks. He says something in his sleep. It sounds like "I have got it. I have got it."'),
              say('claire', 'I will be sitting there when he shouts at me. That is the plan. That is the whole plan.', { emotion: 'sad' }),
              exit('claire'), fx(status('claire', 'left'), status('ethan', 'left'), souls(-2), rel('claire', { trust: 15, loyalty: 10 })),
            ] }),
            opt('wake', 'Knock the cup out of his hand.', { cost: 'Whatever happens to him tonight, you woke him up for it.', fx: [rel('ethan', { trust: 14, loyalty: 16 }), rel('claire', { trust: -10, resentment: 14 }), set('c8_woke')], steps: [
              sfx('glass_break'), act('ethan', { mark: 'residence', emotion: 'shock' }),
              say('ethan', 'What was in that? Claire? What was in it?', { emotion: 'shock' }),
              say('claire', 'A life. A long, boring one. I was going to let you hate me for it.', { emotion: 'pain' }),
              say('ethan', 'You could have asked me.', { emotion: 'sad' }), say('claire', 'You would have said no.', { emotion: 'sad' }), say('ethan', 'Yeah. That is what asking is.', { emotion: 'angry' }),
            ] }),
            opt('her', '"You tell him. I will hold the plane for you."', { cost: 'More time that we do not have.', fx: [set('c8_late'), rel('claire', { trust: 6, loyalty: 8 }), rel('ethan', { trust: 6, loyalty: 10 })], steps: [
              narr('I watch them through the glass. He shouts. She does not. Then he puts his arms around her, badly, like a person lifting a box.'),
              act('ethan', { mark: 'residence', emotion: 'tired' }), say('ethan', 'We are both coming. She is not allowed to make tea any more.', { emotion: 'warm' }),
            ] }),
          ],
        }),
      ]),
      when(brokenPromises(2), [goto('c8_refuse')], [goto('c8_board')]),
    ]),

    // ============================================================ 1B. THE WORDS YOU SAID
    scene('c8_refuse', 'The words you said', [
      music('confrontation'),
      think('I pick up my bag. Nobody else picks up theirs.'),
      act('noah', { mark: 'lift', emotion: 'sad' }),
      say('noah', 'So, um. People talked. While you were outside. I said I would be the one to say it. I do not know why I said that.', { emotion: 'sad' }),
      when(all(promised('daniel_noone', 'broken'), here('daniel')), [say('daniel', '"Nobody else gets left behind." I asked you for one sentence, {name}. You gave it to me. Then you spent it.', { emotion: 'tired', shot: { on: 'daniel', size: 'close', move: 'push' } })]),
      when(all(promised('claire_ethan', 'broken'), here('claire')), [say('claire', 'I asked you to look after one person. One. I did not even ask you to like him.', { emotion: 'pain' })]),
      when(all(promised('tessa_secret', 'broken'), here('tessa')), [bring('tessa', 'council_right', { emotion: 'tired' }), say('tessa', 'You promised me twice. I made you say it again, remember? Like you meant it.', { emotion: 'sad' })]),
      when(promised('lang_out', 'broken'), [think('"People say that," Lang told me. "You are the first one who looked at the lock while saying it."')]),
      when(promised('miriam_medicine', 'broken'), [think('Miriam said, "People say that from boats and planes. I always wave."')]),
      when(all(promised('walter_call', 'broken'), here('walter')), [bring('walter', 'council_left', { emotion: 'sad', pose: 'sit' }), say('walter', 'I did ask you not to promise it to be polite.', { emotion: 'sad' })]),
      oneOf([['elena', 'We are not angry. We only want to know. When you say, "I will get you there", is that also one of those?', 'worried'], ['noah', 'So when you say "I will get you there"... is that also one of those?', 'worried']]),
      choose({
        id: 'c8_answer', major: true, prompt: 'They would follow almost anyone tonight. They are not sure that they would follow you.',
        stakes: ['You said the words. They remember exactly which ones.', 'If they do not get on, you do not have a plane. You have a bag.', 'There is a way to keep them together that does not include you.'],
        options: [
          opt('truth', '"I broke them. I will not promise you anything tonight."', { cost: 'You will have no words left to hide behind.', steps: [
            think('I say all of them out loud. To whom, and where, and what I did instead. It takes a long time.'),
            when(any(count('haven_support', '>=', 2), moraleIs('>=', 45), not(brokenPromises(3))), [
              say('noah', 'That is the worst speech I ever heard.', { emotion: 'sad' }), oneOf([['daniel', 'Yes. Get on the plane, everybody.', 'tired'], ['noah', 'I am getting on the plane.', 'tired']]), fx(morale(4), rel('daniel', { trust: 6 }), rel('maya', { trust: 8 })), goto('c8_board'),
            ], [say('noah', 'Thank you for not lying. I mean it. But it is... it is too many, {name}. It is just too many.', { emotion: 'sad' }), goto('c8_end_promise')]),
          ] }),
          opt('promise', '"This time is different. I promise."', { tag: 'lie', cost: 'It is the same word as last time.', steps: [
            think('I hear it while I say it. The whole room hears it.'),
            oneOf([['claire', 'Do not. Please do not use that word on us again.', 'cold'], ['daniel', 'There it is. The word.', 'cold'], ['noah', 'Oh, {name}. No. Not that word.', 'sad']]), goto('c8_end_promise'),
          ] }),
          opt('hand', '"Then do not follow me. Follow somebody better."', { cost: 'You can never again ask one of them to do anything.', fx: [set('c8_stepped'), morale(6), rel('daniel', { respect: 8 }), rel('elena', { trust: 6 })], steps: [
            oneOf([['daniel', 'I do not want it.', 'tired'], ['elena', 'I do not want to be in charge. I only want everyone in a seat.', 'worried'], ['noah', 'Me? No. No, no. Not me. Oh God. Okay.', 'afraid']]),
            when(count('led_group', '>=', 5), [narr('Somebody laughs, not in a bad way. "You?" they say. "You could not stop leading if we locked you in a cupboard."')]),
            you('That is why.'),
            think('I am the last one to walk to the lift. Nobody waits for me. Nobody stops me either.'), goto('c8_board'),
          ] }),
        ],
      }),
    ]),

    // ============================================================ 1C. THE LAST WARM ROOM
    scene('c8_board', 'The last warm room', [
      when(any(EMPTY, is('d.c7_bed', 'take')), [
        when(is('d.c7_bed', 'take'), [think('The doctor\'s key is in my left pocket. Behind one of these doors there is a bed. I know the number. I have walked past it four times.')]),
        when(EMPTY, [oneOf([['claire', 'Look at it, {name}. Lamps. Beds. Nobody shooting. Say one word, and I will unpack.', 'desperate'], ['noah', 'If anybody wants to say "let us just stay"... now would be the time. I would not argue. I want to be honest about that.', 'worried']])]),
        choose({
          id: 'c8_stay', major: true, prompt: 'After this, there is no warm room behind you.',
          stakes: ['She is still calling. Every nine seconds.', 'If you leave, you may be flying them to their graves.'],
          options: [
            opt('go', 'Walk to the plane.', { cost: 'You are betting everybody on a voice.', fx: [morale(3), inc('led_group')], steps: [sfx('switch'), think('I turn off the lamp on my way out. It is a stupid habit. I am glad I still have it.')] }),
            opt('stay', '"We stay. Turn her off, Noah."', { if: EMPTY, cost: 'She will go on calling. You will not hear it.', goto: 'c8_end_haven' }),
            opt('key', 'Let them walk ahead. Use the key.', { if: is('d.c7_bed', 'take'), tag: 'lie', cost: 'They will look for you for ten minutes. They do not have ten minutes.', fx: [inc('selfish'), set('c8_key')], goto: 'c8_end_promise' }),
          ],
        }),
      ], [say('kessler', 'If you find her, tell her that Judith is still counting. She will know what it means.', { emotion: 'sad' })]),
      when(is('officer_warning', 'ignored'), [think('On the first evening an officer told me not to get on this plane. I laughed at him. I think about his face now, on every stair.')]),
      when(is('officer_warning', 'told'), [think('On the first evening an officer told me not to get on this plane. I told everybody. They got on with me anyway. I still do not know if that was good.')]),
      when(is('officer_warning', 'believed'), [think('On the first evening an officer told me not to get on this plane. I believed him. I have got on it seven times since then.')]),
      goto('c8_flight'),
    ]),

    // ============================================================ 2. THE FLIGHT
    scene('c8_flight', 'In the unlikely event', [
      when(resIs('fuel', '<', 2), [fx(set('c8_dry'))]),
      fx(res('fuel', -2)),
      stage('sky', { mood: 'night', ambience: 'sky_wind', music: 'hope', view: 'wing' }),
      cut(
        { shot: { view: 'chase', move: 'handheld' }, dur: 3.5, sfx: 'engine_takeoff' },
        { shot: { view: 'below', move: 'pan_left' }, dur: 3.5, sfx: 'wind_gust' },
        { shot: { view: 'far', move: 'push' }, dur: 4 },
      ),
      stage('cabin', { mood: 'night', ambience: 'cabin_quiet', music: 'warmth', view: 'wide_front', cast: { noah: { mark: 'deck_door', emotion: 'tired' } } }),
      bring('daniel', 'aisle_back', { emotion: 'tired' }), bring('maya', 'seat_7c', { pose: 'sit', emotion: 'tired' }), bring('walter', 'seat_3a', { pose: 'sit', emotion: 'warm' }), bring('adrian', 'seat_3c', { pose: 'sit' }), bring('claire', 'seat_14a', { pose: 'sit', emotion: 'tired' }), bring('ethan', 'seat_14b', { pose: 'sit', emotion: 'tired' }), bring('tessa', 'seat_19a', { pose: 'sit', emotion: 'warm' }), bring('marcus', 'seat_14d', { pose: 'sit', emotion: 'tired' }), bring('jonah', 'seat_22c', { pose: 'sit', emotion: 'worried' }),
      when(here('elena'), [
        act('elena', { mark: 'aisle_front', emotion: 'warm' }),
        say('elena', 'Ladies and gentlemen, welcome on board Flight 702. In the unlikely event of an emergency...', { emotion: 'warm', shot: { view: 'wide_front', move: 'push' } }),
        narr('Someone laughs. Then everyone. She waits. She does the arms anyway. The doors, the lights on the floor, the whistle.'),
        say('elena', 'And if somebody next to you needs help, please help them first. That is not in the book. I have changed the book.', { emotion: 'warm' }),
      ], [
        act('noah', { mark: 'aisle_front', emotion: 'sad' }),
        say('noah', 'Elena always did this part. So. There are doors. There, and there. There is a whistle. It is... it is a really small whistle.', { emotion: 'sad' }),
        narr('He does the arms wrong. We all watch him to the end. Nobody has ever listened to it so carefully.'),
      ]),
      ...rest(
        [think('For three hours I sleep like a stone. When I wake up, my hands belong to me again.')],
        [narr('After that people talk quietly. Somebody says what they will eat first, if there is ever a shop. It takes the whole plane an hour to agree.')],
      ),
      when(is('d.c8_load', 'take'), [
        narr('03:10. Sofia\'s row. One blanket is moving up and down. The other one has stopped.'),
        oneOf([['sofia', 'Mr. Abara. He asked me if we were still high up. I said no. I said we had landed.', 'sad'], ['noah', 'Mr. Abara. He asked if we were still high up. I said no. I said we had landed.', 'sad']]),
        fx(souls(-1), morale(-5)),
        by('daniel', 'He did not die in a hill. He died with a hand on him. I am going to believe that this matters.', 'tired'),
      ]),
      when(FOLLOWED, [
        stage('flightdeck', { mood: 'night', ambience: 'flightdeck', music: 'dread', view: 'panel', cast: { noah: { mark: 'jump_seat', emotion: 'afraid' } } }),
        sfx('radio_click'),
        say('gabriel', 'Good evening, {name}. Your left wing light is broken. You should tell your pilot.', { emotion: 'neutral' }),
        say('noah', 'He can see our light. {name}. He can SEE our light.', { emotion: 'afraid', whisper: true }),
        say('gabriel', 'I am not chasing you. I am only going the same way. Fly carefully, please.', { emotion: 'neutral' }),
      ], [stage('flightdeck', { mood: 'night', ambience: 'flightdeck', music: 'tension', view: 'windscreen', cast: { noah: { mark: 'jump_seat', emotion: 'worried' } } })]),
      bring('halloran', 'left_seat', { pose: 'sit', emotion: 'tired' }), bring('priya', 'right_seat', { pose: 'sit', emotion: 'worried' }),
      when(has('c8_dry'), [
        cut({ shot: { view: 'panel', move: 'push' }, dur: 3, sfx: 'alarm_cockpit' }, { shot: { view: 'windscreen', move: 'shake' }, dur: 3, sfx: 'engine_fail', shake: 0.5, music: 'none' }, line({ view: 'pilots', move: 'push' }, 'system', 'FUEL. FUEL. FUEL.', 'neutral')),
        pilot('That is both of them. We are a very heavy paper plane now. Hold the other yoke. Pull when I say pull.', 'afraid'),
      ], [
        mood('storm'), sfx('thunder'),
        when(all(here('halloran'), here('priya')), [
          say('halloran', 'Ice storm. We go over it. It costs fuel, and nobody gets hurt.', { emotion: 'tired' }),
          say('priya', 'Fuel is people, Rhys. We go through it. Twelve bad minutes, and we keep a way home.', { emotion: 'worried' }),
        ], [pilot('Ice storm. Over it costs fuel. Through it costs... I do not know what. I never know until after.', 'worried')]),
        choose({ id: 'c8_storm', prompt: 'A white wall, from the ground to the stars.', options: [
          opt('over', 'Over it.', { cost: 'It burns fuel that we do not get back.', fx: [res('fuel', -1), rel('elena', { trust: 3 })], steps: [narr('We climb until the stars look close enough to scratch the glass. The needle goes down while we look at them.')] }),
          opt('through', 'Through it.', { cost: 'Somebody has to hold the second yoke. You.', fx: [set('c8_through')], steps: [pilot('Then hold on to that. If it pulls left, you pull right. Do not be polite with it.', 'afraid')] }),
        ] }),
      ]),
      when(any(has('c8_dry'), has('c8_through')), [
        task({ kind: 'hold', id: 'c8_yoke', title: 'The second yoke', brief: 'The wind wants this wing. Hold the plane straight until the ground is under you.', level: 3, seconds: 18 }, [
          sfx('touchdown'), pilot('Snow. Flat, beautiful, boring snow. You can let go. You can let go now.', 'relieved'), fx(morale(4)),
        ], [
          sfx('touchdown'), flash('white', 0.4), fx(hp(-10), morale(-4), res('parts', -1)), narr('The yoke hits my ribs. We come down on one wheel, then on the wing, then on nothing, for a very long second.'),
        ]),
      ]),
      goto('c8_ice'),
    ]),

    // ============================================================ 3. THE DOORS
    scene('c8_ice', 'Folding chairs', [
      stage('meridian_ext', { mood: 'night', ambience: 'arctic_wind', music: 'none', view: 'wide', cast: { noah: { mark: 'aircraft', emotion: 'worried' } } }),
      cut(
        { shot: { view: 'horizon', move: 'pan_right' }, dur: 4, sfx: 'wind_gust' },
        { shot: { view: 'aircraft', move: 'push' }, dur: 3, sfx: 'door_open' },
        { shot: { view: 'mast', move: 'crane_up' }, dur: 3.5, sfx: 'metal_creak', music: 'mystery' },
        { shot: { view: 'doors', move: 'push' }, dur: 5, sfx: 'reveal' },
        line({ on: 'noah', size: 'close', move: 'push' }, 'noah', 'They are open. "Do not let them open the doors." They are already open.', 'shock'),
      ),
      bring('daniel', 'center', { emotion: 'worried' }), bring('walter', 'doors', { emotion: 'sad' }), bring('sofia', 'camp', { emotion: 'shock' }), bring('maya', 'mast', { emotion: 'shock' }),
      narr('05:20. Between the doors there is a hall as big as a church. There are people in it. They are sitting down.'),
      think('They brought folding chairs. They brought blankets, and cups. All the chairs face the east.'),
      by('sofia', 'Four days. They do not look afraid. Look at them. They look like people at a concert.', 'sad', { whisper: true }),
      by('daniel', 'Two hundred. I stopped counting at two hundred.', 'tired'),
      by('walter', 'I drew this hall for a thousand people to walk in. I never drew chairs.', 'pain', { whisper: true }),
      fx(evid('east_doors'), objective('c8_doors', 'Find a way into The Meridian before sunrise')),
      when(is('door_plan', 'none'), [fx(set('door_plan', 'wheel'))]),
      explore({
        id: 'c8_look', objective: 'Sunrise is at 07:40. The cold lets you do three things before your hands stop working.', from: 'aircraft', leave: 'Go to the doors', actions: 3,
        spots: [
          spot('frozen_camp', 'A small camp in the snow', [
            think('Three tents. A family came here before us. They were too late for the doors, or too early.'),
            think('Two full drums of aircraft fuel, under a sheet. On top there is a note. "For whoever still has somewhere to go."'),
          ], { fx: [res('fuel', 2), set('c8_drums')] }),
          spot('body_sheet', 'Two people beside the wheel', [
            think('A man and a woman, tied together with a rope. They tried to turn it. The rope was so that neither of them could run.'),
            think('I take his gloves. They are lined with silver. I say sorry to him. He would have said, "Use them."'),
          ], { fx: [set('c8_gloves')] }),
          spot('manual_wheel', 'The wheel', [
            think('It is taller than me. Painted on the wall behind it: "MIND THE STEP." And two small letters: A. W.'),
            when(holds('crowbar'), [think('The first turn is frozen solid. I put the crowbar through the wheel and lean. It moves one finger. Now it knows that it can.'), fx(set('c8_loose'))], [think('It is frozen solid. I kick it until the ice falls off. It moves one finger.'), fx(set('c8_loose'), hp(-5))]),
          ]),
          spot('mast_box', 'The radio mast', [
            think('A steel box, open, full of snow. The big switch is frozen in the middle. With this switch broken, the whole station can only whisper.'),
            task({ kind: 'wires', id: 'c8_mast', title: 'The voice of the station', brief: 'Four burned wires and one bad switch. Join them, and this mast can shout to half the world.', level: 3, seconds: 50 }, [
              fx(set('c8_relay'), rel('noah', { trust: 6 })), sfx('power_up'), say('noah', 'It is humming! {name}, it is humming! From here we could wake up everybody who has a radio.', { emotion: 'shock' }),
            ], [fx(hp(-4)), sfx('sparks'), think('A blue flash. The switch falls back to the middle. It works only while somebody holds it down by hand.')]),
          ]),
          spot('side_hatch', 'A small round hatch', [
            think('A second way in, just big enough for one person. There is no handle on this side. Only a window, as big as my face.'),
            think('A dial says "AIR: 3". Someone scratched a line under it. Three openings. Then never again.'),
          ], { fx: [set('c8_hatch_seen')] }),
          spot('beacon', 'An orange lamp', [
            think('It has been blinking for four days. "Come here. Come here." I take one of its batteries. It goes on blinking, more slowly.'),
          ], { fx: [res('battery', 1), set('c8_beacon')] }),
        ],
        talks: [talk('walter', [
          say('walter', 'They came to my office with the measurements. I said, "Face the doors to the east, so that people see the morning."', { emotion: 'sad' }),
          say('walter', 'It is the only sentimental thing I ever put in a drawing.', { emotion: 'pain' }),
          say('walter', 'The motor has a code. I remember it. It is her birthday. If the ice allows it, it does half the work.', { emotion: 'tired' }), fx(set('c8_code'), set('door_plan', 'code')),
        ], { if: here('walter') })],
        onSpent: [narr('05:55. I cannot feel my hands any more. That is all the looking we can do.')],
      }),
      goto('c8_voice'),
    ]),

    // ============================================================ 4. THE VOICE
    scene('c8_voice', 'Is there a child with you?', [
      stage('meridian_ext', { mood: 'night', ambience: 'arctic_wind', music: 'none', view: 'doors', cast: { noah: { mark: 'panel', emotion: 'worried', pose: 'radio' } } }),
      bring('walter', 'doors', { emotion: 'afraid' }), bring('daniel', 'center', { emotion: 'worried' }), bring('maya', 'camp', { emotion: 'suspicious' }), bring('elena', 'mast', { emotion: 'worried' }),
      narr('At the end of the hall there is a second door. It is smaller. The paint on it has burned away in long lines, like rain.'),
      cut(
        line({ view: 'doors', move: 'push' }, 'iris', 'If anyone is still alive, do not let them open the eastern...', 'desperate', { sfx: 'static_burst' }),
        { shot: { on: 'noah', size: 'close' }, dur: 2.4, sfx: 'radio_click' },
        line({ view: 'doors', move: 'static' }, 'iris', 'Stop walking. That is close enough.', 'cold', { music: 'tension' }),
      ),
      say('noah', 'That is not the tape. That is her. She is alive. Hi! Hello! We are Flight 702!', { emotion: 'shock' }),
      say('iris', 'I have thirty-one people in here. Nine of them are children. You are standing in all the others.', { emotion: 'tired' }),
      say('iris', 'They also said, "Trust us, it is safe." I am sorry. Go back to your plane.', { emotion: 'cold' }),
      think('Sunrise is in one hour and forty minutes. The plane is getting cold. I have one voice, and one chance to use it.'),
      choose({
        id: 'c8_talk', major: true, prompt: 'A woman who watched two hundred people die is deciding if she will listen to you.',
        stakes: ['She does not need you. She thinks.', 'She has heard every kind of promise.', 'If she turns off the speaker, you are outside when the sun comes.'],
        options: [
          opt('walter', 'Step back. Give the microphone to Walter.', { if: here('walter'), tag: 'trust', cost: 'She may hate this voice more than any other.', fx: [set('c8_in'), set('c8_met'), set('c8_letter')], steps: [
            act('walter', { mark: 'panel', emotion: 'afraid' }), act('noah', { mark: 'doors' }),
            say('walter', 'Good evening, Iris. It is only me again.', { emotion: 'afraid', shot: { on: 'walter', size: 'extreme', move: 'push' } }),
            narr('For a long time there is only the wind.'),
            say('iris', 'You called every day. I listened to every one. I did not know what to say, so I listened again.', { emotion: 'sad' }),
            say('walter', 'You asked me, "Papa, where are the others?" I have brought some of them. It is not many. I am sorry that it is not many.', { emotion: 'pain' }),
            say('iris', 'Papa. Are you wearing a hat? It is thirty below.', { emotion: 'pain' }),
          ] }),
          opt('letter', 'Read her Walter\'s letter.', { if: all(holds('walter_letter'), not(here('walter'))), tag: 'promise', cost: 'You will have to tell her why he is not reading it himself.', fx: [set('c8_in'), set('c8_letter'), loseItem('walter_letter')], steps: [
            sfx('paper'), you('"My dear girl. You were right about the list. You were right to close the door on me."'),
            you('"I hope that I am standing beside the person who reads this. If I am not, be kind to them. They carried me."'),
            when(has('heard_song'), [you('He told me that you always stopped at the same place, on the piano. He wanted to hear the rest.')]),
            say('iris', 'Where is he?', { emotion: 'afraid' }),
            when(statusIs('walter', 'dead'), [you('At Saint Oran. He got a child out of the sun. She counted the notes with him.')], [you('He could not come further. He was on his way to you the whole time.')]),
            say('iris', 'He was always late. I was going to say that to him. I had it ready for four years.', { emotion: 'pain' }),
          ] }),
          opt('badge', 'Hold Jonah\'s badge to the hatch, and walk in.', { if: holds('jonah_badge'), tag: 'evidence', cost: 'The last people who carried this badge brought the list.', fx: [set('c8_in'), set('c8_forced'), rel('elena', { trust: -4 })], steps: [
            sfx('beep_ok'), say('iris', 'Who gave you that? Who are you? Stay where you are!', { emotion: 'afraid' }),
            think('The hatch opens with a long breath. "AIR: 2." I have just used something that was not mine.'),
          ] }),
          opt('names', 'Do not ask for anything. Say our names. All of them.', { cost: 'It may only make it easier for her to say no.', steps: [
            think('I say them slowly. Who they are. What they left. Who is not here any more, and what we called them.'),
            when(any(count('haven_support', '>=', 2), moraleIs('>=', 45), knows('iris_message'), here('elena')), [
              say('iris', 'Stop. Please stop. Is there a child with you?', { emotion: 'sad' }), you('There was. There were a lot of them. They are alive, in the places where we left them.'),
              say('iris', 'You left them alive. Nobody has said that sentence to me for a very long time.', { emotion: 'sad' }), fx(set('c8_in')),
            ], [say('iris', 'You say the names well. The man before you said them well too. He brought the chairs.', { emotion: 'cold' })]),
          ] }),
          opt('lie', '"Kessler sent us. Haven Point says you must open."', { tag: 'lie', cost: 'She knows Kessler. You met her one time, or never.', fx: [inc('hid_evidence')], steps: [
            say('iris', 'Then tell me what grows in Judith\'s garden.', { emotion: 'suspicious' }),
            when(any(has('x.c7_walk.s0:garden'), all(EMPTY, has('d.c7_buses'))), [
              you('Tomatoes. They have numbers. Number twelve has a name. A child wrote it.'), say('iris', 'Boris. Yes. That one was mine. I sent her the seeds.', { emotion: 'shock' }), fx(set('c8_in')),
            ], [you('Potatoes.'), say('iris', 'Good night.', { emotion: 'cold' })]),
          ] }),
          opt('one', '"Then take one person. Take me."', { cost: 'The others are standing right behind you.', fx: [inc('selfish'), rel('daniel', { trust: -30, resentment: 20 }), rel('claire', { trust: -20 })], steps: [
            oneOf([['daniel', 'What did you just say?', 'shock'], ['noah', 'Sorry, what? What did you just say?', 'shock']]),
            say('iris', 'One. Yes. The hatch can do one. At least you are honest about it.', { emotion: 'cold' }), goto('c8_end_last'),
          ] }),
        ],
      }),
      when(has('c8_in'), [goto('c8_core')], [goto('c8_outside')]),
    ]),

    // ============================================================ 4B. NOBODY OPENS
    scene('c8_outside', 'For people who said no', [
      stage('meridian_ext', { mood: 'night', ambience: 'arctic_wind', music: 'dread', view: 'doors', cast: { noah: { mark: 'panel', emotion: 'afraid' } } }),
      bring('daniel', 'doors', { emotion: 'desperate' }), bring('sofia', 'camp', { emotion: 'tired' }), when(here('priya'), [act('priya', { mark: 'aircraft', emotion: 'afraid' })], [bring('halloran', 'aircraft', { emotion: 'afraid' })]),
      sfx('radio_click'), narr('The speaker is dead. 06:10. The sky in the east is not black any more. It is dark blue.'),
      say('noah', 'She did not say it, but look at that inner door. It is burned nearly through. One more morning, and the sun walks straight in.', { emotion: 'afraid' }),
      think('Thirty-one people. Nine children. They are going to die at 07:40 as well. I do not think she has told them.'),
      choose({
        id: 'c8_cold', major: true, prompt: 'She said no. Her doors are still open, and the sun is still coming.',
        stakes: ['The wheel is frozen. It has killed two people already.', 'In the plane we would have some heat, for as long as the fuel lasts.', 'She will not thank you. She may not even know.'],
        options: [
          opt('wheel', 'Close her doors for her. All of us. Now.', { cost: 'We spend our last strength on people who sent us away.', fx: [morale(4), inc('led_group')], steps: [
            by('daniel', 'For people who said no to us. Yes. All right. Yes.', 'tired'),
            task({ kind: 'hold', id: 'c8_frozen', title: 'The frozen wheel', brief: 'It will not turn. Hold it anyway. She has a camera.', level: 4, seconds: 20 }, [fx(set('c8_in'), hp(-6))], [
              fx(hp(-12)), when(any(resIs('fuel', '>=', 1), moraleIs('>=', 35)), [fx(set('c8_in'))]),
            ]),
            when(has('c8_in'), [
              sfx('radio_click'), say('iris', 'What are you doing? The rails are frozen. You are only breaking your hands.', { emotion: 'shock' }),
              say('noah', 'She is watching. Do not stop. I do not think you should stop.', { emotion: 'desperate' }),
              say('iris', 'I said no to you. Why are you... Stop it. Please. Stop. Come to the hatch.', { emotion: 'pain' }), goto('c8_core'),
            ], [
              narr('It does not move. We hang on it, all of us, like washing. When I look up at the camera, it is pointing at the floor.'), goto('c8_end_stranded'),
            ]),
          ] }),
          opt('plane', 'Back to the plane. Burn everything we have for heat.', { cost: 'This plane will never fly again.', fx: [morale(-6)], goto: 'c8_end_stranded' }),
        ],
      }),
    ]),

    // ============================================================ 5. INSIDE
    scene('c8_core', 'Two hundred and twelve beds', [
      fx(status('iris', 'nearby'), done('c8_doors')),
      stage('meridian_core', { mood: 'dark', ambience: 'meridian_hall', music: 'mystery', view: 'dome', cast: { iris: { mark: 'inner_door', emotion: 'tired' }, noah: { mark: 'hall', emotion: 'shock' } } }),
      cut(
        { shot: { view: 'dome', move: 'crane_down' }, dur: 4.5, sfx: 'door_heavy' },
        { shot: { view: 'beds', move: 'pan_left' }, dur: 4 },
        { shot: { on: 'iris', size: 'medium', move: 'push' }, dur: 3 },
        line({ on: 'iris', size: 'close' }, 'iris', 'Two at a time through the hatch. That is all the air it had left for guests.', 'tired'),
      ),
      when(has('c8_met'), [
        act('walter', { mark: 'center', emotion: 'afraid' }),
        narr('Walter takes off his hat. She looks at his hands first, as if she is checking that he brought the right ones.'),
        say('iris', 'You got old.', { emotion: 'sad' }), say('walter', 'Yes. I was hoping you would say it more slowly.', { emotion: 'warm' }),
        when(is('d.c5_walter_ask', 'self'), [say('walter', 'At Saint Oran you gave me my letter back. "You will tell her yourself." I was sure that you were only being kind.', { emotion: 'warm', to: 'you' })]),
        narr('She fixes his collar. Neither of them says anything about it.'),
      ]),
      when(has('c8_forced'), [say('iris', 'You broke in with their badge. If you had come yesterday, I would have shot you. I am too tired today.', { emotion: 'cold' })]),
      say('iris', 'I am going to say this fast. That inner door stopped three sunrises. It will not stop the fourth. This morning the light comes in here.', { emotion: 'cold' }),
      say('iris', 'So the big doors must be closed before 07:40. I can melt the ice on the rails, but not before 07:29. Then somebody turns the wheel. Outside. Eleven minutes.', { emotion: 'tired' }),
      say('noah', '07:29 plus eleven is... oh. Oh, that is exactly...', { emotion: 'afraid' }),
      say('iris', 'Yes. Two people went out yesterday to try. They are still there. And the hatch has air for two more openings. One to go out. One to come back.', { emotion: 'pain' }),
      when(has('c8_drums'), [], [think('One to go out. One to come back. For one person.')]),
      explore({
        id: 'c8_search', objective: 'She lets you look around while she starts the heaters. There is an hour. There is thirty years of paper.', from: 'hall', leave: 'Go back to Iris', actions: 4,
        spots: [
          spot('capacity_console', 'The air', [think('"SAFE FOR 40." Four of the six fans have stopped. Thirty-one people are breathing in here already.'), think('And we are standing outside the door, breathing too.')], { must: true }),
          spot('iris_recorder', 'A small recorder beside the inner door', [
            sfx('tape_start'), say('radio', 'It is the third day, and the birds came back! We saw birds! Everybody outside, bring a chair!'),
            narr('Then her voice, shouting numbers. "The meter is wrong! It is wrong, please, it is..." Then laughing. Then a sound like a tablecloth.'), sfx('tape_stop'),
            think('She closed this door with her own hands. She heard them knock.'),
          ], { fx: [set('c8_tape')] }),
          spot('beds', 'The beds', [think('Two hundred and twelve. Every one has a name on paper tape. On one pillow there is a pair of glasses, folded, waiting.'), think('I read as many names as I can. I do not know why it feels like work.')], { fx: [morale(-3), set('c8_beds')] }),
          spot('log_wall', 'The station log', [
            think('Nine years of light, one line for each day. All of them are the same. Then one day they are not.'),
            think('Under it, in Iris\'s writing: "I looked for nine months for somebody who did this. There is nobody. It just happened."'),
          ]),
          spot('west_map', 'A map of the west', [
            when(knows('west_log'), [think('A thin pencil line leaves this place and goes west. "Halcyon". The line does not stop there. It goes on, to the edge of the paper, with a small question mark.')], [
              when(evidenceCount(14), [think('A station called Halcyon. Pinned under it, a page. "Day 4. We stood in the sun for eleven minutes. Nobody died." Then a pencil line, going further west.'), fx(evid('west_log'))],
                [think('A thin pencil line leaves this place and goes west. Someone has rubbed out the name at the end of it. "Hal", and then nothing.')]),
            ]),
          ]),
          spot('garden', 'The dead garden', [think('They let it die first, to save the water. One pot is still green. A child has put her own cup next to it.'), think('I take the food tins under the bench. Iris watches me, and says nothing.')], { fx: [res('food', 2), morale(2)] }),
          spot('broadcast_desk', 'The broadcast desk', [
            say('noah', 'This is the big one. If the mast is right, every radio that still has a battery will hear this desk.', { emotion: 'shock' }),
            say('noah', 'But the doors and the radio use the same power. So first the doors. And then we can talk.', { emotion: 'worried' }),
          ]),
        ],
        talks: [talk('iris', [
          you('How did you know that they were wrong?'),
          say('iris', 'I did not know. I was afraid, and they were happy. That was the only difference. On another day I would have been wrong.', { emotion: 'sad' }),
          when(has('c8_tape'), [say('iris', 'You played the recorder. I saw you. I play it too. I always think that this time I will shout sooner.', { emotion: 'pain' })]),
          say('iris', 'I drew lots yesterday, for the wheel. I took my own name out of the cup first. You can write that down somewhere.', { emotion: 'pain' }),
        ], { label: 'Ask Iris about the third day' })],
        onSpent: [narr('06:35. The floor has started to tremble. Deep under us, the heaters are waking up.')],
      }),
      goto('c8_air'),
    ]),

    // ============================================================ 6. THE AIR
    scene('c8_air', 'Safe for forty', [
      stage('meridian_core', { mood: 'dark', ambience: 'meridian_hall', music: 'tension', view: 'inner_door', cast: { iris: { mark: 'inner_door', emotion: 'worried' }, noah: { mark: 'console', emotion: 'worried' } } }),
      say('iris', 'I am about to do something stupid. I am going to open the inner door for your people, while it is still dark.', { emotion: 'tired' }),
      say('iris', 'It is burned. If I open it, it will never close tight again. After that we all depend on the big doors. My children too.', { emotion: 'afraid', shot: { on: 'iris', size: 'close', move: 'push' } }),
      sfx('giant_door'), narr('She counts to three. She needs to do it twice. Then she pulls the handle.'),
      bring('daniel', 'hall', { emotion: 'tired' }), bring('sofia', 'beds', { emotion: 'tired' }), bring('claire', 'center', { emotion: 'relieved' }), bring('maya', 'window_slit', { emotion: 'suspicious' }), bring('marcus', 'garden', { emotion: 'worried' }),
      narr('They come in with snow on their eyelashes. Nine children are looking at us from the stairs. One of them waves.'),
      say('system', 'AIR WARNING. PEOPLE: MORE THAN FORTY. SAFE TIME: FALLING.'),
      when(here('marcus'), [
        act('marcus', { mark: 'console', emotion: 'neutral' }), act('noah', { mark: 'broadcast_desk' }),
        say('marcus', 'Four dead fans. Not dead. Asleep. Read me the colours, and do not touch the red one until I say.', { emotion: 'neutral' }),
        task({ kind: 'wires', id: 'c8_fan', title: 'Four sleeping fans', brief: 'Marcus holds the light. You have the smaller hands. Wake the fans.', level: 2, seconds: 50 }, [fx(set('c8_airfixed'), morale(5), rel('marcus', { trust: 6, loyalty: 8 })), sfx('power_up'), say('marcus', 'Hear that? That is eighty people breathing. Nobody will ever thank you for it. That is how you know it is a good job.', { emotion: 'warm' })],
          [fx(hp(-4)), sfx('power_down'), say('marcus', 'Two of them. We got two. It is not enough. I am sorry. I should have looked at it first.', { emotion: 'pain' })]),
      ], [
        say('noah', 'Marcus would know what to do with this. I have been saying that a lot in my head. Okay. Which wire?', { emotion: 'sad' }),
        task({ kind: 'wires', id: 'c8_fan_alone', title: 'Four sleeping fans', brief: 'There is nobody here who knows this machine. Wake the fans before the air gets heavy.', level: 4, seconds: 50 }, [fx(set('c8_airfixed'), morale(5)), sfx('power_up'), say('noah', 'They are turning. They are all turning! He would have checked the bolts now. I am checking the bolts.', { emotion: 'relieved' })],
          [fx(hp(-6)), sfx('power_down'), say('noah', 'It is getting worse. I think I made it worse.', { emotion: 'afraid' })]),
      ]),
      when(has('c8_airfixed'), [say('system', 'AIR: SAFE FOR 80.'), say('iris', 'I had stopped listening to that machine. I thought the quiet was normal.', { emotion: 'relieved' })], [
        say('iris', 'So. Air for forty, for years. Or air for all of us, until the summer. I need somebody else to say it. I said the last one.', { emotion: 'tired' }),
        oneOf([['sofia', 'Thin air kills the small ones first. That is not cruelty. That is how lungs work.', 'cold'], ['iris', 'Thin air kills the small ones first. I should tell you that before you are kind.', 'cold']]),
        oneOf([['claire', 'You are asking which of us should stop breathing. Listen to what you are asking.', 'angry'], ['noah', 'But then you are choosing who sits outside. We did that already. We did it so many times.', 'desperate']]),
        choose({
          id: 'c8_breath', major: true, prompt: 'Nobody is dying yet. That is what makes it difficult.',
          stakes: ['Forty people can live here for years.', 'All of us can live here for five months. Maybe less.', 'Nine children are listening on the stairs.'],
          options: [
            opt('all', 'Everybody breathes. We find an answer before summer, or we do not.', { cost: 'If there is no answer, the children go first.', fx: [set('c8_summer'), morale(6), rel('claire', { trust: 8 }), rel('daniel', { trust: 6 }), rel('sofia', { trust: -8 })], steps: [say('iris', 'Five months. I had one hour, this morning. I suppose that is an improvement.', { emotion: 'tired' })] }),
            opt('forty', 'Forty. The rest live in the plane, in the snow, and come in to eat.', { cost: 'Some of our people will freeze so that others can sleep.', fx: [souls(-3), morale(-8), rel('sofia', { trust: 6 }), rel('claire', { trust: -10 }), rel('daniel', { trust: -8 }), set('c8_forty_kept')], steps: [narr('Nobody argues. Four people stand up by themselves. A window cleaner. Two sisters. A man who once laughed at me for being afraid of a plane.')] }),
            opt('mine', '"Take my name off the count. I will not be using it."', { cost: 'Then there is only one place left for you to be at 07:29.', fx: [set('c8_uncounted'), morale(3), rel('daniel', { trust: 6, resentment: 4 }), rel('noah', { trust: 6 })], steps: [say('noah', 'What does that mean? {name}. What does that mean?', { emotion: 'afraid' }), think('It means one less. It is the only number here that belongs to me.')] }),
          ],
        }),
      ]),
      goto('c8_records'),
    ]),

    // ============================================================ 7. WHAT THEY KNEW
    scene('c8_records', 'What they knew', [
      stage('meridian_core', { mood: 'alive', ambience: 'meridian_hall', music: 'mystery', view: 'desk', cast: { iris: { mark: 'console', emotion: 'tired' }, noah: { mark: 'broadcast_desk', emotion: 'worried', pose: 'sit' } } }),
      bring('maya', 'center', { emotion: 'suspicious' }), bring('victor', 'window_slit', { emotion: 'cold' }), bring('sofia', 'beds', { emotion: 'tired' }), bring('adrian', 'hall', { emotion: 'neutral' }), bring('walter', 'garden', { emotion: 'sad' }),
      narr('06:45. Everything we carried lies on one table. The tapes, the lists, the pink note. Iris adds one more folder.'),
      task({
        kind: 'deduce', id: 'c8_proof', title: 'The truth about Nightfall', level: 3,
        brief: 'You will only get one chance to say this. Choose what proves it, and leave out what only makes you angry.',
        claim: 'Nightfall did not cause the light. It knew that the light was coming, and it hid that to save a chosen few.',
        clues: [
          { text: 'The station log. Iris looked for nine months for somebody who did it. There was nobody.', proof: true },
          { text: 'Gabriel Voss is always polite.' },
          { text: 'Our flight. Eleven names were moved onto it in one hour. The rest of us were cover.', proof: true },
          { text: 'Someone turned on the runway at Calder and did not say hello.' },
          { text: 'Fourteen X-rays. Nine months of deaths. "Do not publish."', proof: true, needs: knows('exposure_reports') },
          { text: 'The Haven Point tape. Beds were ready eleven months before the first death.', proof: true, needs: knows('haven_recording') },
          { text: 'Maya\'s doctor, five weeks before the news. "The fourth office sent a car."', proof: true, needs: knows('maya_recording') },
          { text: 'Forty-one aircraft asked Blackridge for help. Six got an answer.', proof: true, needs: knows('blackridge_records') },
          { text: 'The founder used a false name.' },
        ],
      }, [fx(set('c8_proven'), morale(3)), say('noah', 'That is it. That is the whole thing. Nobody made it happen. They only decided who would be told.', { emotion: 'sad' })],
        [say('noah', 'It is true, I think. But if I heard this on a radio, I would say it was somebody angry with a microphone.', { emotion: 'worried' })]),
      say('iris', 'They were not monsters. They asked, "If everybody knows, who will keep the lamps and the water running?" Nobody had an answer. So they stopped asking.', { emotion: 'tired' }),
      oneOf([['maya', 'I waited five weeks because I wanted to be careful. Do you want to know how many people "careful" is? Send it. Tonight.', 'angry'], ['noah', 'Somebody has to say it. Maya would have said it by now. She would have said it before she took her coat off.', 'desperate']]),
      oneOf([['victor', 'Send it, and a thousand people walk to this door. It has air for eighty, on a good day. You will hear them knock.', 'cold'], ['iris', 'If you send it, people will come. All of them. I have listened to knocking at that door once. I cannot do it again.', 'afraid']]),
      choose({
        id: 'c8_evidence', major: true, prompt: 'The mast can send it once the doors are shut. Everyone in this room lost somebody because of what is on this table.',
        stakes: ['People out there are still going to bed in rooms with windows.', 'If they learn where you are, they will come.', 'Somebody hid this before you. They also had a good reason.'],
        options: [
          opt('broadcast', 'Send everything. Names, dates, and where we are.', { cost: 'Whoever comes, you will have to look at them.', fx: [inc('shared_evidence'), rel('maya', { trust: 14, loyalty: 12 }), rel('victor', { trust: -8 })], steps: [
            when(has('c8_relay'), [say('noah', 'The mast is fixed. When the doors are closed, the power comes back, and it goes by itself.', { emotion: 'relieved' })],
              [say('noah', 'There is a problem. The switch on the mast is broken. Somebody has to hold it down, out there, for four minutes.', { emotion: 'worried' }), say('noah', 'After the doors. So... in the light.', { emotion: 'afraid' })]),
          ] }),
          opt('secret', 'Keep it here. Nobody comes, and the children sleep.', { cost: 'You become the next person who decided not to tell.', fx: [inc('hid_evidence'), rel('maya', { trust: -20, resentment: 16 }), rel('victor', { trust: 8 }), rel('claire', { trust: 4 })], steps: [by('maya', 'Then stamp it. Go on. "Do not publish." There must be a stamp here somewhere.', 'cold'), think('There is a stamp. It is in the second drawer. I wish I had not looked.')] }),
          opt('give', 'It is Iris\'s house. She decides, when we are safe.', { cost: 'You will never know if you gave it away, or got rid of it.', fx: [rel('maya', { trust: -8 }), rel('elena', { trust: 4 })], steps: [say('iris', 'You are the first person who gave me something and did not tell me what to do with it. I am not sure that is kind.', { emotion: 'tired' })] }),
          opt('destroy', 'Burn the lists. Nobody should be able to sort people like that again.', { cost: 'It is also the only proof that they existed.', fx: [rel('maya', { trust: -26, resentment: 20 })], steps: [sfx('fire_whoosh'), narr('KEEP goes first. Then WATCH. USE burns the longest.'), by('walter', 'I wrote that first page quickly. It is strange. It burns quite slowly.', 'pain'), by('maya', 'You have just done their last job for them.', 'angry')] }),
          opt('leverage', '"Any plane that calls, you answer. Or I send it tonight."', { cost: 'You are threatening the woman who let you in.', fx: [rel('daniel', { trust: 8 }), rel('maya', { trust: 5 }), inc('led_group')], steps: [say('iris', 'Six out of forty-one. I read that page. You think I am going to be another Blackridge.', { emotion: 'angry' }), you('I think you are very tired, and the door is very heavy.'), say('iris', 'Every plane that calls. Fine. Then you will sit here at night and listen for them.', { emotion: 'cold' })] }),
        ],
      }),
      when(FOLLOWED, [goto('c8_gabriel')], [goto('c8_wait')]),
    ]),

    // ============================================================ 8. GABRIEL
    scene('c8_gabriel', 'Good morning', [
      fx(status('gabriel', 'nearby')),
      stage('meridian_ext', { mood: 'firstlight', ambience: 'arctic_wind', music: 'none', view: 'horizon', cast: { gabriel: { mark: 'center', emotion: 'neutral' }, guard: { mark: 'aircraft', emotion: 'afraid' }, guard2: { mark: 'ridge', emotion: 'tired' } } }),
      bring('victor', 'panel', { emotion: 'cold' }), bring('daniel', 'doors', { emotion: 'angry' }), bring('lang', 'camp', { emotion: 'afraid' }),
      cut(
        { shot: { view: 'horizon', move: 'push' }, dur: 4, sfx: 'wind_gust' },
        { shot: { view: 'aircraft', move: 'static' }, dur: 3, sfx: 'footsteps' },
        line({ on: 'gabriel', size: 'medium', move: 'push' }, 'gabriel', 'Good morning, {name}. You found it. I looked for nine months, and you found it in six days.', 'warm', { music: 'confrontation' }),
      ),
      narr('07:02. He is standing in the snow in a clean shirt and a borrowed coat. He has two men with him. His hands are empty, and he shows me that they are empty.'),
      say('gabriel', 'I listened to her talk to you. You need somebody for the wheel. I have two. Look at them, {name}. They said yes.', { emotion: 'neutral' }),
      say('guard', 'He said my mother gets a bed. A real one. So. Yes.', { emotion: 'afraid' }),
      say('gabriel', 'Nobody you love has to stand out there. That is what I came to give you. I only ask for one thing.', { emotion: 'warm', shot: { on: 'gabriel', size: 'close', move: 'push' } }),
      say('gabriel', 'A list on that door. You and I write it together. You know people. I know numbers. We would be good at it.', { emotion: 'neutral' }),
      by('daniel', 'He is buying you with somebody else\'s son. Look at the boy. Look at him.', 'angry'),
      by('victor', 'He will close those doors at 07:40. He is the only man here who will certainly close them. I hate that this is true.', 'cold'),
      when(is('gabriel_deal', 'exception'), [say('gabriel', 'You owe me one honest answer. So, honestly. If he goes to the wheel, and your friend lives, will you be sorry?', { emotion: 'cold' })]),
      choose({
        id: 'c8_gab', major: true, prompt: 'He has never lied to you. He has never once raised his voice.',
        stakes: ['His men will turn the wheel. Your people will not have to.', 'After that, there is a list. There will always be a list.', 'If you say no, it is 07:10, and you have nobody.'],
        options: [
          opt('list', '"Write my name next to yours."', { cost: 'All your people live. Somebody else will be at the fence.', fx: [inc('gabriel_favor', 2)], goto: 'c8_end_order' }),
          opt('guards', 'Do not talk to him. Tell his men where the bus goes.', { need: any(knows('lang_testimony'), knows('blackridge_records')), lockedText: 'You have no proof of what he did at Blackridge.', tag: 'evidence', cost: 'You will take a son\'s hope away, to win.', fx: [set('c8_gab_alone'), morale(5)], steps: [
            you('What colour was your mother\'s bracelet?'), say('guard', 'White. She has a white one. She is on the second site.', { emotion: 'worried' }),
            you('There is no second site. There is a quarry. It is four kilometres from your kitchen.'),
            say('guard', 'Sir?', { emotion: 'desperate' }), narr('Gabriel opens his mouth. It is the first time I see him look for a word.'),
            say('gabriel', 'I gave them blankets.', { emotion: 'sad', shot: { on: 'gabriel', size: 'extreme', move: 'push' } }),
            sfx('footsteps'), exit('guard'), exit('guard2'), narr('They walk back to their plane. They do not run. He listens to the engines start, and he does not turn around.'),
          ] }),
          opt('lever', '"Forty-one aircraft. Your name is on every page. It goes out in an hour."', { if: any(BROADCAST, is('d.c8_evidence', 'leverage')), cost: 'He has nothing to lose after that. Men like that are not safe.', fx: [hp(-8)], steps: [
            say('gabriel', 'Then people will know what it cost. Good. I was tired of being the only one.', { emotion: 'tired' }),
            say('gabriel', 'But you will need a list by spring, {name}. You will write it at night, and you will think of me. I am sorry. I mean that.', { emotion: 'sad' }),
            narr('One of his men fires into the ground beside my foot, because he does not know what else to do. The ice cuts my face. They go.'), exit('guard'), exit('guard2'), exit('gabriel'), fx(status('gabriel', 'left')),
          ] }),
          opt('rush', 'Take hold of him before he can finish.', { cost: 'His hands are empty. The hands of his men are not.', steps: [sfx('footsteps_run'), think('I reach his collar. It is clean and warm. He does not even step back.'), say('gabriel', 'Oh, {name}. No.', { emotion: 'sad' }), die('shot', 'His men did what they were paid to do. Gabriel closed your eyes himself.')] }),
          opt('no', '"No list. Go home, Gabriel."', { cost: 'He has guns, and he will not leave with nothing.', fx: [res('fuel', -3), hp(-10), rel('daniel', { trust: 8 })], steps: [
            say('gabriel', 'I understand. I really do. Then I must be sure that you cannot leave and tell the others.', { emotion: 'sad' }), sfx('gunshot'), flash('white', 0.3),
            narr('Three shots into our wing. The last of the fuel runs out on the snow and freezes there, very blue. A piece of metal opens my arm.'),
            say('gabriel', 'You have thirty minutes and a wheel. I hope you are right about people. I would so like to be wrong.', { emotion: 'tired' }), exit('guard'), exit('guard2'), exit('gabriel'), fx(status('gabriel', 'left')),
          ] }),
        ],
      }),
      when(has('c8_gab_alone'), [
        say('gabriel', 'Eleven hundred people, {name}. I opened the gate for all of them. I counted the dead myself. You would have done the same as me, the next day.', { emotion: 'pain' }),
        by('lang', 'I read your list aloud, and you put me in a hole. I have thought about this moment a lot. I thought I would enjoy it.', 'sad'),
        choose({ id: 'c8_gab_door', prompt: 'He is alone in the snow. The sun comes in thirty minutes. He does not ask.', options: [
          opt('in', 'Hold the door open for him.', { cost: 'Someone inside lost a mother to him. She will see him eat.', fx: [set('c8_gab_in'), rel('sofia', { trust: 4 }), rel('daniel', { trust: -4 }), rel('claire', { trust: -4 })], steps: [say('gabriel', 'I have no bracelet.', { emotion: 'shock' }), you('No.'), say('gabriel', 'What do I do in there?', { emotion: 'afraid' }), you('You could wash the plates.')] }),
          opt('out', 'Close it.', { cost: 'It is exactly what he would do.', fx: [inc('led_group'), morale(-4), rel('claire', { respect: 4 })], steps: [say('gabriel', 'Yes. That is what I would do.', { emotion: 'tired' }), narr('He sits down on one of the folding chairs. He turns it to the east. He puts his hands on his knees, like a man in a waiting room.'), exit('gabriel'), fx(status('gabriel', 'dead'))] }),
        ] }),
      ]),
      goto('c8_wait'),
    ]),

    // ============================================================ 9. TWENTY MINUTES (quiet)
    scene('c8_wait', 'Twenty minutes', [
      stage('meridian_core', { mood: 'alive', ambience: 'meridian_hall', music: 'sorrow', view: 'beds', cast: { noah: { mark: 'broadcast_desk', emotion: 'afraid', pose: 'sit' } } }),
      bring('daniel', 'hall', { emotion: 'tired' }), bring('maya', 'window_slit', { emotion: 'tired' }), bring('marcus', 'inner_door', { emotion: 'tired' }), bring('sofia', 'beds', { emotion: 'tired' }), bring('walter', 'garden', { emotion: 'warm' }), bring('adrian', 'center', { emotion: 'worried' }), bring('elena', 'console', { emotion: 'warm' }),
      bringFree('ethan', [['garden', 'walter'], ['inner_door', 'marcus'], ['window_slit', 'maya'], ['console', 'elena']], { emotion: 'worried' }), bringFree('victor', [['center', 'adrian'], ['hall', 'daniel'], ['beds', 'sofia']], { emotion: 'cold' }),
      narr('07:10. The rails are warm. There is nothing left to do but wait, and everyone is very polite.'),
      explore({
        id: 'c8_last_talks', objective: 'There is time to sit with two people. You know what you are really asking them.', from: 'center', leave: 'Stand up', actions: 2,
        talks: [
          talk('daniel', [
            say('daniel', 'I have been late my whole life. The boy in the river. My sister. I am good at arriving after.', { emotion: 'tired' }),
            when(is('d.c7_lena', 'later'), [choose({ id: 'c8_lena', prompt: 'The pink note is still in your pocket. "L. Cross. Find her. Stop her."', options: [
              opt('give', 'Give it to him now.', { cost: 'He will know how long you had it.', fx: [rel('daniel', { trust: 4, loyalty: 10, resentment: 6 }), inc('shared_evidence')], steps: [say('daniel', 'Two days. You had this for two days.', { emotion: 'angry' }), say('daniel', 'She was trying to stop me from getting on. And I got on, and I met all of you. I do not know what to do with that.', { emotion: 'pain' })] }),
              opt('keep', 'Leave it in your pocket.', { fx: [inc('hid_evidence')], steps: [say('daniel', 'You look like you want to say something.', { emotion: 'tired' }), you('It is nothing.'), say('daniel', 'You always say that with the same face.', { emotion: 'tired' })] }),
            ] })], [say('daniel', 'Lena would like you. She also thinks that she can stop things with her hands.', { emotion: 'warm' })]),
            when(is('trapped_fate', 'you'), [say('daniel', 'At Calder you ran in while I was still thinking. Do not do that again today. Leave one for me.', { emotion: 'worried' })]),
          ], { if: here('daniel'), fx: [set('c8_sat_daniel'), rel('daniel', { trust: 6, loyalty: 14 })] }),
          talk('maya', [
            when(hidden('maya'), [say('maya', 'Can I ask you something? If somebody did a bad thing for a good person. How long would you be angry?', { emotion: 'sad' }), think('She does not look at me when she asks. Maya always looks.')], [
              say('maya', 'Luz would have hated this place. No windows. She used to photograph her toast next to the window.', { emotion: 'sad' }),
              when(count('hid_evidence', '>=', 3), [say('maya', 'I have a page about you. "Hides things. Then does something brave, so that you forget." I have not decided about the last line.', { emotion: 'suspicious' })], [say('maya', 'I have a page about you. It is a good page. Do not make me change it in the next half hour.', { emotion: 'warm' })]),
            ]),
          ], { if: here('maya'), fx: [set('c8_sat_maya'), rel('maya', { trust: 6, loyalty: 12 })] }),
          talk('marcus', [
            say('marcus', 'I looked at that wheel. Good steel. It will hold. It is the person who will not.', { emotion: 'tired' }),
            say('marcus', 'Two men died because I signed a paper and went home for dinner. I have never told you what we ate. It was fish.', { emotion: 'pain' }),
            say('marcus', 'So if you ask me, I will not make a speech. I will just put on my gloves.', { emotion: 'tired' }),
          ], { if: here('marcus'), fx: [set('c8_sat_marcus'), rel('marcus', { trust: 6, loyalty: 14 })] }),
          talk('sofia', [
            say('sofia', 'Fifty seconds. After that the skin goes white, and after that you are talking to a body. I will count for whoever goes out.', { emotion: 'cold' }),
            say('sofia', 'If I stand at that hatch and I get to fifty, I close it. I want you to know that before you choose me for something.', { emotion: 'pain' }),
            you('And if it is me?'), say('sofia', 'Then I will count more slowly. Do not tell anybody I said that.', { emotion: 'sad' }),
          ], { if: here('sofia'), fx: [set('c8_sat_sofia'), rel('sofia', { trust: 6, loyalty: 12 })] }),
          talk('walter', [
            say('walter', 'I drew the wheel on the outside so that nobody could ever shut out the last person. I was so proud of it.', { emotion: 'sad' }),
            say('walter', 'And then I went home and slept. I never asked who the last person was.', { emotion: 'pain' }),
            say('walter', 'I have been thinking that it might be a very short question.', { emotion: 'warm', shot: { on: 'walter', size: 'close', move: 'push' } }),
          ], { if: here('walter'), fx: [set('c8_sat_walter')] }),
          talk('adrian', [
            when(forgiven('adrian'), [say('adrian', 'You told me to go and sleep. I have looked at it from every side. I cannot find what you wanted for it.', { emotion: 'tired' }), say('adrian', 'So I would like to pay it back before I find out. It would be more comfortable.', { emotion: 'worried' })], [
              say('adrian', 'A last offer. Two openings in that hatch. You, me, and a very quiet conversation. We could be under the lower floor by 07:30, with a door of our own.', { emotion: 'cold', whisper: true }),
              say('adrian', 'You will say no. I only want you to remember that somebody asked if YOU wanted to live. Has anyone else asked you?', { emotion: 'tired' }),
              think('Nobody has. That is the clever part.'),
            ]),
          ], { if: here('adrian'), fx: [set('c8_sat_adrian'), rel('adrian', { trust: 4, loyalty: 6 })] }),
          talk('elena', [
            say('elena', 'I counted the children. Nine. Then I counted them again, and I noticed that I had learned their names. It is not in the book, but it works better.', { emotion: 'warm' }),
            when(is('accused_wrong', 'elena'), [say('elena', 'In the hill, you said that it was me. In front of everybody. I still made your bed. I want you to know that I thought about it first.', { emotion: 'sad' }), you('I am sorry, Elena.'), say('elena', 'I know. You are in row fourteen. I look after row fourteen.', { emotion: 'tired' })],
              [say('elena', 'The crew leaves last. I say it to every class I teach. I never tell them how long "last" can be.', { emotion: 'tired' })]),
          ], { if: here('elena'), fx: [set('c8_sat_elena'), rel('elena', { trust: 6, loyalty: 12, resentment: -10 })] }),
          talk('ethan', [
            say('ethan', 'There is a kid here who bites. Claire says there is one in every class. He did not bite me.', { emotion: 'warm' }),
            when(has('c8_woke'), [say('ethan', 'I keep thinking about that cup. She wanted me to wake up safe. You wanted me to wake up. I have not decided which of you I am angry with.', { emotion: 'tired' })]),
            when(has('ethan_tied'), [say('ethan', 'You tied my hands in front of the whole plane. I dream about it. Then I wake up, and you are still here. I do not know what to do with that.', { emotion: 'sad' }), you('Neither do I. I was wrong.')], [
              when(hidden('ethan'), [say('ethan', 'If somebody was scared, and did a thing. And then it was too late to say it. Would you want to know?', { emotion: 'afraid' }), think('He looks at the floor. I say that yes, I would. He nods. He does not say anything else.')],
                [say('ethan', 'Everybody keeps telling me to stay behind them. You are the only one who ever gave me something to carry.', { emotion: 'warm' })]),
            ]),
          ], { if: placed('ethan', ['walter', 'marcus', 'maya', 'elena']), fx: [set('c8_sat_ethan'), rel('ethan', { trust: 6, loyalty: 14, resentment: -10 })] }),
          talk('victor', [
            say('victor', 'I had a pension. Did I tell you? Nine more months. I was going to buy a boat, and be rude to people on the water.', { emotion: 'tired' }),
            when(hidden('victor'), [say('victor', 'Do not trust a man because he is calm. That is free. I will not say it twice.', { emotion: 'cold' }), think('I thought that he was talking about Gabriel.')],
              [say('victor', 'I have been in the room every time somebody closed a door. I was never the one on the wrong side of it. I should like to know what that is like.', { emotion: 'sad' })]),
          ], { if: placed('victor', ['adrian', 'daniel', 'sofia']), fx: [set('c8_sat_victor'), rel('victor', { trust: 6, loyalty: 12 })] }),
          talk('noah', [
            say('noah', 'I was going to be on a different flight. This one was cheaper. Eleven whole euros. I think about that a lot.', { emotion: 'tired' }),
            say('noah', 'I am not going to say anything good now. I just did not want you to stand there by yourself.', { emotion: 'warm' }),
          ], { fx: [set('c8_sat_noah'), rel('noah', { trust: 8, loyalty: 12 })] }),
        ],
      }),
      goto('c8_wheel'),
    ]),

    // ============================================================ 10. THE WHEEL
    scene('c8_wheel', 'Who goes out', [
      stage('meridian_core', { mood: 'firstlight', ambience: 'meridian_hall', music: 'dread', view: 'inner_door', cast: { iris: { mark: 'inner_door', emotion: 'afraid' }, noah: { mark: 'hall', emotion: 'afraid' } } }),
      bring('daniel', 'center', { emotion: 'desperate' }), bring('marcus', 'garden', { emotion: 'tired' }), bring('sofia', 'beds', { emotion: 'cold' }), bring('walter', 'window_slit', { emotion: 'tired' }), bring('victor', 'console', { emotion: 'cold' }), bring('tessa', 'broadcast_desk', { emotion: 'afraid' }),
      cut(
        { shot: { view: 'inner_door', move: 'push' }, dur: 3.5, sfx: 'metal_creak' },
        line({ on: 'iris', size: 'close', move: 'push' }, 'iris', '07:26. The rails are ready. It has to be now.', 'afraid', { sfx: 'timer_tick' }),
        { shot: { view: 'dome', move: 'static' }, dur: 2.5, sfx: 'heartbeat', music: 'none' },
      ),
      narr('Nobody speaks. Forty people have suddenly found something interesting on the floor.'),
      when(WOULD_GO.daniel!, [say('daniel', 'Me. It is me. I am the fastest one here, and I am tired of being the one who counts.', { emotion: 'desperate' })]),
      when(WOULD_GO.marcus!, [say('marcus', 'Sit down, Daniel. They need somebody who runs toward things. A wheel needs somebody who stands still.', { emotion: 'tired' })]),
      when(here('walter'), [
        say('walter', 'Excuse me. I think there has been a small mistake. That is my wheel.', { emotion: 'warm' }),
        when(has('c8_met'), [say('iris', 'No. No, Papa. You have been here for one hour. One hour!', { emotion: 'desperate' })], [say('iris', 'Who is that? I know that voice. Papa? Papa, step away from the door.', { emotion: 'shock' })]),
      ]),
      when(here('tessa'), [when(all(has('adrian_knows_tessa'), here('adrian'), not(forgiven('adrian'))), [exit('victor'), bring('adrian', 'console', { emotion: 'cold' }), say('adrian', 'She lived nine minutes in it. I have known that since the first night. Am I really the only person here who is thinking it?', { emotion: 'cold' })], [narr('A man I do not know says it, very quietly. "She lived nine minutes. Why are we even talking? Send her."')]), say('tessa', 'I was wondering how long it would take.', { emotion: 'afraid' })]),
      when(has('c8_uncounted'), [say('noah', 'You took your name off the count. I know what you are doing. Please do not do it.', { emotion: 'desperate' })]),
      when(STEPPED, [think('I told them to follow somebody better. I cannot ask any of them for this. I gave that away.')]),
      choose({
        id: 'c8_who', major: true, prompt: 'Eleven minutes at the wheel. Then the sun. Everybody here has a reason, and everybody here has somebody.',
        stakes: ['The hatch can open one more time. Maybe the person comes back.', 'Two people tried yesterday. Nobody came back.', 'If no one goes, everyone in this room dies at 07:40.'],
        options: [
          opt('me', 'Take the gloves. "I will."', { cost: 'If you fall, you fall in the light.', fx: [morale(4), rel('daniel', { respect: 10 }), rel('sofia', { respect: 8 })], goto: 'c8_keeper' }),
          opt('walter', 'Give Walter the gloves.', { if: here('walter'), cost: 'She got her father back one hour ago.', goto: 'c8_end_impostor' }),
          opt('daniel', '"Daniel. Go."', { if: here('daniel'), need: all(WOULD_GO.daniel!, not(STEPPED)), lockedText: 'He will not go because you ask him to.', cost: 'He was never late. You are about to prove it.', fx: [set('c8_hero', 'daniel')], goto: 'c8_end_hero' }),
          opt('marcus', '"Marcus. You said to ask you first."', { if: here('marcus'), need: all(WOULD_GO.marcus!, not(STEPPED)), lockedText: 'He will not go because you ask him to.', cost: 'He thinks he owes two lives. He does not owe you this one.', fx: [set('c8_hero', 'marcus')], goto: 'c8_end_hero' }),
          opt('victor', '"Victor. You drew the line to this place."', { if: here('victor'), need: all(WOULD_GO.victor!, not(STEPPED)), lockedText: 'He never told you enough to make this fair.', cost: 'You are using what he told you in trust.', fx: [set('c8_hero', 'victor')], goto: 'c8_end_hero' }),
          opt('tessa', '"Tessa. You may be the only one who can live through it."', { if: here('tessa'), need: not(STEPPED), lockedText: 'You gave away the right to ask.', cost: 'She asked you to say no to this.', fx: [set('c8_hero', 'tessa')], goto: 'c8_end_hero' }),
          opt('no', 'Say nothing. Look at the floor, like everybody else.', { cost: 'Somebody will move. Or nobody will.', fx: [inc('selfish'), morale(-10)], steps: [
            think('I wait for somebody braver. I hear my own watch.'),
            when(WOULD_GO.daniel!, [fx(set('c8_hero', 'daniel'), set('c8_silent')), goto('c8_end_hero')], [when(WOULD_GO.marcus!, [fx(set('c8_hero', 'marcus'), set('c8_silent')), goto('c8_end_hero')], [when(WOULD_GO.elena!, [fx(set('c8_hero', 'elena'), set('c8_silent')), goto('c8_end_hero')], [goto('c8_end_last')])])]),
          ] }),
          opt('west', '"Why does the last person need a way in? We have a plane."', { if: CAN_GO_WEST, tag: 'evidence', cost: 'No beds. No walls. A line on a map that may be a lie.', goto: 'c8_end_beyond' }),
        ],
      }),
    ]),

    // ============================================================ 11. WHO HOLDS THE HATCH
    scene('c8_keeper', 'The second lock', [
      music('tension'),
      say('iris', 'Then listen. The hatch opens only from the inside. Somebody stands there with a hand on the lever, and waits for you.', { emotion: 'worried' }),
      say('iris', 'If they open too late, you die. If they open too long, they die with you. I cannot do it. I have to run the motor.', { emotion: 'pain' }),
      when(has('c8_hatch_seen'), [think('I have seen that hatch from the other side. There is no handle there. There is only a window, as big as a face.')]),
      think('So this is the real question. Not who goes out. Who do I believe will be there?'),
      when(all(not(has('betrayal_stopped')), any(hidden('adrian'), hidden('victor'), hidden('maya'), hidden('ethan'))), [think('One of these people read eight numbers to Gabriel Voss in the dark. I never found out who. I look at their hands. All of them are steady.')]),
      choose({
        id: 'c8_hatch', major: true, prompt: 'You can only put your life into one pair of hands.',
        stakes: ['They will be alone with the lever.', 'They will have to decide how long to wait.', 'Think about what you did to them. They will be thinking about it too.'],
        options: NAMES_AT_HATCH.map(keeperOption),
      }),
      ...keeperSays((w) => ({
        daniel: [say('daniel', 'Listen to me. You knock, I open. I do not care what the sky looks like.', { emotion: 'worried' as const })],
        maya: [say('maya', 'Me. You are sure. Okay. Go away before I say something nice.', { emotion: 'tired' as const })],
        elena: [say('elena', 'Doors to manual. I will be right here. I am always right here.', { emotion: 'warm' as const })],
        sofia: [say('sofia', 'Fifty seconds. I told you how I count. Be fast, please. Please be fast.', { emotion: 'pain' as const })],
        marcus: [say('marcus', 'I will put a wedge in it. I will put my foot in it. Whatever fits.', { emotion: 'tired' as const })],
        ethan: [say('ethan', 'You are giving this to me? Me?', { emotion: 'shock' as const }), you('You are good at carrying people.')],
        victor: [say('victor', 'I have closed many doors. I will try to remember how the other thing works.', { emotion: 'cold' as const })],
        adrian: [say('adrian', 'You are trusting me with the only thing in the world that cannot be bought. How interesting.', { emotion: 'neutral' as const })],
        noah: [say('noah', 'Okay. Okay. Knock three times. Or once. Or just, you know. Be there.', { emotion: 'afraid' as const })],
      } as Partial<Record<MainId, Step[]>>)[w] ?? []),
      when(regret('goodbye'), [think('I turn around at the hatch. "Goodbye, everyone," I say. Out loud. I never used to do that.')], [when(regret('apology'), [think('I turn around at the hatch. "I am sorry," I say, to all of them, for all of it. It takes two seconds. It always did.')], [think('I turn around at the hatch. Nobody is calling me back to finish something. This is the thing I am finishing.')])]),
      goto('c8_out'),
    ]),

    // ============================================================ 12. ELEVEN MINUTES
    scene('c8_out', 'Eleven minutes', [
      stage('meridian_ext', { mood: 'firstlight', ambience: 'arctic_wind', music: 'finale', view: 'horizon', cast: {} }),
      when(any(has('c8_code'), is('door_plan', 'code')), [fx(inc('c8_ready'))]), when(has('c8_gloves'), [fx(inc('c8_ready'))]), when(has('c8_loose'), [fx(inc('c8_ready'))]), when(holds('cutting_torch'), [fx(inc('c8_ready'))]), when(bg('mechanic'), [fx(inc('c8_ready'))]), when(has('c8_late'), [fx(inc('c8_ready', -1))]),
      cut(
        { shot: { view: 'horizon', move: 'push' }, dur: 3.5, sfx: 'wind_gust' },
        { shot: { view: 'doors', move: 'pan_left' }, dur: 3.5, sfx: 'giant_door', shake: 0.3 },
        line({ view: 'doors', move: 'push' }, 'iris', 'Motor is running. Turn. Do not stop. Do not look behind you.', 'afraid'),
      ),
      when(has('c8_gloves'), [think('The dead man\'s gloves. The steel does not bite through them. Thank you, whoever you were.')]),
      when(any(has('c8_code'), is('door_plan', 'code')), [think('Her birthday, six numbers. Deep in the rock, something large and old wakes up and starts to help me.')]),
      when(holds('cutting_torch'), [think('Four minutes of flame, from a warehouse in Ironhaven. I use all of it on the last ice in the rail.'), fx(loseItem('cutting_torch'))]),
      when(count('c8_ready', '>=', 2), [
        task({ kind: 'hold', id: 'c8_turn', title: 'The wheel', brief: 'You prepared for this. The wheel is moving. Do not let go until the doors touch.', level: 2, seconds: 20 }, [think('The doors touch. I feel it in my teeth before I hear it.')], [fx(hp(-8), set('c8_slow'))]),
      ], [
        task({ kind: 'hold', id: 'c8_turn_hard', title: 'The wheel', brief: 'It is stiff, and it is heavy, and it burns with cold. Do not let go until the doors touch.', level: 4, seconds: 22 }, [think('The doors touch. I feel it in my teeth before I hear it.')], [fx(hp(-14), set('c8_slow'))]),
      ]),
      cut(
        { shot: { view: 'doors', move: 'static' }, dur: 3, sfx: 'giant_door', shake: 0.5 },
        { shot: { view: 'doors', move: 'pull' }, dur: 3.5, sfx: 'door_slam', shake: 0.8, music: 'none' },
        line({ view: 'horizon', move: 'push' }, 'iris', 'They are closed. They are closed! Now run. RUN!', 'desperate', { mood: 'sunrise', sfx: 'sun_hum', music: 'sunrise' }),
      ),
      when(has('c8_slow'), [narr('07:41. I was one minute too slow. The snow in front of me has a shadow on it. The shadow is mine.')], [narr('07:40. The snow in the east turns pink, and then gold. It is the most beautiful thing I have ever been afraid of.')]),
      // The switch on the mast
      when(all(BROADCAST, not(has('c8_relay'))), [
        sfx('radio_click'), say('noah', 'The power is back. The records are ready. But the switch, {name}. Nobody is holding the switch.', { emotion: 'pain' }),
        say('noah', 'You do not have to. I want to say that. You really do not have to. Just come home.', { emotion: 'desperate' }),
        choose({
          id: 'c8_mast_or_door', major: true, prompt: 'The hatch is on your left. The mast is on your right. You can reach one of them.',
          stakes: ['Four minutes on the switch. Then everybody will know.', 'Four minutes in this light. Then there is no way back.', 'Somewhere a family is opening their curtains, because nobody told them.'],
          options: [
            opt('mast', 'Run to the mast. Hold the switch.', { cost: 'You will not come back inside.', goto: 'c8_end_broadcast' }),
            opt('hatch', 'Run to the hatch. Live.', { cost: 'The records stay in the dark. You will hear about it from yourself.', fx: [rel('maya', { trust: -4 })], steps: [say('noah', 'Good. Good. Thank you. Come on. Come on!', { emotion: 'desperate' })] }),
          ],
        }),
      ]),
      when(any(holds('foil_blanket'), all(has('c8_gloves'), not(has('c8_slow')))), [
        when(holds('foil_blanket'), [think('The last silver blanket. I took it at Vesper, for everyone. I pull it over my head.')]),
        task({ kind: 'sunrun', id: 'c8_run_easy', title: 'The way back', brief: 'The light comes in stripes between the rocks. Cross while it is dark. The hatch is at the far end of the wall.', level: 2, seconds: 60, from: 'doors', to: 'side_hatch' }, [goto('c8_knock')], [fx(set('c8_burned')), goto('c8_knock')]),
      ], [
        task({ kind: 'sunrun', id: 'c8_run', title: 'The way back', brief: 'The light comes in stripes between the rocks. Cross while it is dark. The hatch is at the far end of the wall.', level: 4, seconds: 50, from: 'doors', to: 'side_hatch' }, [goto('c8_knock')], [fx(set('c8_burned')), goto('c8_knock')]),
      ]),
    ]),

    // ============================================================ 13. THE KNOCK
    scene('c8_knock', 'Knock', [
      stage('meridian_ext', { mood: 'sunrise', ambience: 'arctic_wind', music: 'none', view: 'horizon', cast: {} }),
      sfx('glass_pound'),
      when(has('c8_burned'), [narr('I fall the last three metres. My eyes are white. I find the hatch with my hands, and I hit it.'), fx(hp(-8), exposure(15))], [narr('I hit the hatch with both hands. Once. Twice. There is a face behind the small window.')]),
      when(any(all(is('c8_keeper', 'adrian'), hidden('adrian')), all(is('c8_keeper', 'victor'), hidden('victor')), all(is('c8_keeper', 'maya'), hidden('maya')), all(is('c8_keeper', 'ethan'), hidden('ethan'))), [goto('c8_end_betrayed')]),
      when(has('c8_burned'), [
        // Too long in the light. Now it depends on who is behind the glass.
        when(is('c8_keeper', 'daniel'), [fx(set('c8_hero', 'daniel'), set('c8_ran_out')), goto('c8_end_hero')]),
        ...keeperSays((w) => w === 'daniel' ? [] : [
          when(any(all(w === 'sofia' ? has('c8_sat_sofia') : any(has(`c8_sat_${w}`), relIs(w, 'loyalty', '>=', 55), trusts(w, 70))), forgiven(w)), [
            fx(set('c8_waited')), narr('The light is on the glass. Anyone would have closed it by now. The lever moves.'), goto('c8_inside'),
          ], [
            when(all(relIs(w, 'resentment', '<', 25), relIs(w, 'trust', '>=', 45), not(hpIs('<=', 20))), [fx(set('c8_waited'), hp(-6)), narr('One second. Two. I can see them thinking. Then the lever moves.'), goto('c8_inside')], [
              narr('The face looks at the light behind me. Then at the forty people behind them. Then at me.'), narr('They put one hand flat on the glass, over mine. And they do not open it. They are right. I would like to say that somewhere. They are right.'),
              fx(set('c8_hero', 'you')), goto('c8_end_outside'),
            ]),
          ]),
        ]),
      ]),
      narr('The lever moves. Someone pulls me in by the collar, and the light closes behind me like a mouth.'),
      goto('c8_inside'),
    ]),

    scene('c8_inside', 'Everyone', [
      stage('meridian_core', { mood: 'alive', ambience: 'meridian_hall', music: 'hope', view: 'inner_door', cast: { iris: { mark: 'console', emotion: 'relieved' }, noah: { mark: 'broadcast_desk', emotion: 'desperate' } } }),
      ...keeperSays((w) => w === 'noah' ? [] : [act(w, { mark: 'inner_door', emotion: 'relieved', pose: 'kneel' })]),
      ...keeperSays((w) => [when(has('c8_waited'), [say(w, 'Do not talk. Do not talk. I have you. My hands are fine. I do not need two of them.', { emotion: 'pain' })], [say(w, 'You knocked. I heard you. I opened. That is all. That is all it was.', { emotion: 'relieved' })])]),
      narr('Behind two steel doors, as high as a church, the sun comes up. We hear the metal get warm. It ticks, like an engine after a long drive.'),
      say('noah', '07:44. It is day. It is day, and we are... {name}? We are all still here.', { emotion: 'shock' }),
      when(SENT, [goto('c8_end_truth')], [goto('c8_end_together')]),
    ]),

    ...endings(),
  ],
});
