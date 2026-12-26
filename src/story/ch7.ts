// Chapter 7: Haven Point. Two versions of the same place: people live there, or they left an hour too soon.
import { chapter, scene, title, stage, cut, say, you, think, narr, choose, opt, explore, spot, talk, task, when, fx, rel, set, inc, evid, item, res, hp, morale, souls, status, promise, journal, objective, done, has, is, here, holds, knows, count, resIs, trusts, relIs, moraleIs, regret, traveling, promised, evidenceCount, not, all, any, goto, sfx, music, mood, shake, flash, act, exit, ration, ending, chapterEnd, statusIs, die, hpIs } from '../engine/dsl';
import type { CharId, Emotion, MainId, SpeakerId } from './catalog';
import { rest } from './rest';
import type { Cond, CutShot, Shot, Step } from '../engine/types';

type ActOpts = Omit<Parameters<typeof act>[1], 'mark'>;
type SayOpts = NonNullable<Parameters<typeof say>[2]>;
/** Puts an optional person on the stage. */
const bring = (who: CharId, mark: string, o: ActOpts = {}): Step => when(here(who), [act(who, { mark, ...o })]);
/** A line from an optional person. */
const by = (who: CharId, text: string, emotion: Emotion = 'neutral', o: SayOpts = {}): Step => when(here(who), [say(who, text, { emotion, ...o })]);
/** Whichever pilot is still with us. */
const pilot = (text: string, emotion: Emotion = 'tired', o: SayOpts = {}): Step => when(here('priya'), [say('priya', text, { emotion, ...o })], [by('halloran', text, emotion, o)]);
/** A cutscene shot with a line. The length follows the number of words. */
const line = (shot: Shot, who: SpeakerId, text: string, emotion: Emotion, more: Partial<CutShot> = {}): CutShot =>
  ({ shot, sub: { who, text, emotion }, ...more, dur: Math.max(more.dur ?? 0, Math.ceil((1.3 + 0.34 * text.split(/\s+/).length) * 10) / 10) });
const EMPTY = has('haven_empty');
const caught = (who: string): Cond => is('betrayer', who);

// ------------------------------------------------------------------ the people who speak for you, or against you
const speakFor = (who: MainId, mark: string, text: string, emotion: Emotion, extra: Step[] = []): Step[] =>
  [act(who, { mark, emotion }), say(who, text, { emotion }), ...extra, fx(inc('haven_support'), rel(who, { loyalty: 4 }))];
const speakAgainst = (who: MainId, mark: string, text: string, emotion: Emotion, extra: Step[] = []): Step[] =>
  [act(who, { mark, emotion }), say(who, text, { emotion }), ...extra, fx(rel(who, { resentment: 3 }))];

const witnesses = (): Step[] => [
  // Daniel: the glass hall at Calder
  when(here('daniel'), [
    when(is('trapped_fate', 'you'), speakFor('daniel', 'center', 'Someone was trapped behind glass at Calder. The sun was coming up. {name} ran in. I was still thinking about it.', 'warm'), [
      when(is('trapped_fate', 'refused'), speakAgainst('daniel', 'center', 'Someone called for help at Calder. {name} said no. Maybe that was right. I still hear the voice.', 'tired'), [
        when(has('daniel_burned'), speakAgainst('daniel', 'center', 'Look at my hand. {name} sent me into the sun. I would go again. But it was a very quick decision.', 'pain'), [
          when(is('pell_fate', 'left'), speakAgainst('daniel', 'center', 'A man called Pell was missing at Calder. We left without looking properly. That was our choice. All of ours.', 'sad')),
        ]),
      ]),
    ]),
  ]),
  // Claire or Ethan: the first night
  when(here('claire'), [
    when(is('ethan_case', 'defended'), speakFor('claire', 'garden', 'On the first night, everyone wanted my brother tied to a seat. {name} stood in front of him. I do not forget that.', 'warm'), [
      when(has('ethan_tied'), speakAgainst('claire', 'garden', 'They tied my brother\'s hands with a seat belt. {name} let them do it. He was trying to help a sick woman.', 'angry')),
    ]),
  ], [
    when(all(here('ethan'), is('ethan_case', 'defended')), speakFor('ethan', 'residence', '{name} stood up for me once. Before I had earned it. So, yes. I am on that side.', 'warm')),
  ]),
  // Marcus: blame
  when(here('marcus'), [
    when(any(has('marcus_blamed'), is('accused_wrong', 'marcus')), speakAgainst('marcus', 'clinic_door', 'I carried a blame that was not mine. {name} watched me carry it.', 'cold'), [
      when(has('marcus_past'), speakFor('marcus', 'clinic_door', 'Two men died in a building I signed for. {name} knows. {They} never used it against me. Not once.', 'tired')),
    ]),
  ]),
  // Sofia: the safe room at Saint Oran
  when(here('sofia'), [
    when(is('shelter_choice', 'hurt'), speakFor('sofia', 'council_left', 'At Saint Oran there was one safe room. {name} gave it to the hurt. That is how a doctor chooses.', 'neutral')),
    when(is('shelter_choice', 'trusted'), speakAgainst('sofia', 'council_left', 'At Saint Oran there was one safe room. {name} filled it with friends. I was one of them. I have not slept well since.', 'cold')),
    when(is('shelter_choice', 'all'), speakFor('sofia', 'council_left', 'At Saint Oran {name} tried to save every single person. It was a bad plan. It is the only one I respect.', 'neutral')),
    when(is('shelter_choice', 'builders'), speakAgainst('sofia', 'council_left', 'At Saint Oran {name} saved the useful people first. We heard that word at Blackridge too. Useful.', 'cold')),
  ]),
  // Maya: papers
  when(here('maya'), [
    when(count('hid_evidence', '>=', 2), speakAgainst('maya', 'balcony', '{name} hides things. I started counting. Then I stopped, because it was making me sad.', 'cold'), [
      when(count('shared_evidence', '>=', 2), speakFor('maya', 'balcony', 'Every paper {name} found, we all read. Even the ones that hurt. You have no idea how rare that is.', 'warm')),
    ]),
  ]),
  // Amara: Calder
  when(here('amara'), [
    when(is('pell_fate', 'rescued'), speakFor('amara', 'gate', 'I locked a door on a man at Calder. {name} went back and found him. I could not even walk to that door.', 'sad'), [
      when(is('calder_deal', 'took'), speakAgainst('amara', 'gate', 'My people at Calder had very little. {name} took it anyway. I came along so I would not have to watch.', 'cold')),
      when(is('calder_deal', 'gave'), speakFor('amara', 'gate', '{name} left food with my people at Calder. {They} did not have extra. {They} left it anyway.', 'warm')),
    ]),
  ]),
  // Elena: a wrong accusation
  when(all(here('elena'), is('accused_wrong', 'elena')), speakAgainst('elena', 'lift', '{name} called me a thief in front of my passengers. I still brought {them} water. That is my job.', 'cold')),
  when(all(here('elena'), not(is('accused_wrong', 'elena')), count('crew_tired', '>=', 2)), speakAgainst('elena', 'lift', 'Our pilots have flown on half meals. Ask {name} who divided the food.', 'worried')),
  // Adrian always finds something nice to say
  when(all(here('adrian'), count('adrian_power', '>=', 2)), [
    act('adrian', { mark: 'council_right', emotion: 'neutral' }),
    say('adrian', '{name} is useful. I do not say that about many people.', { emotion: 'cold', shot: { on: 'adrian', size: 'close', move: 'push' } }),
  ]),
];

// ------------------------------------------------------------------ what each possible traitor says when caught
const caughtScene = (who: MainId, lines: Step[]): Step => when(caught(who), [
  act(who, { mark: 'antenna_console', pose: 'stand', emotion: 'shock' }),
  cut(
    { shot: { view: 'console', move: 'push' }, dur: 3, sfx: 'static_burst', music: 'betrayal' },
    line({ on: who, size: 'medium', angle: 'back', move: 'push' }, 'radio', 'We have the first four numbers. Read the rest, please.', 'neutral'),
    { shot: { on: who, size: 'close', angle: 'front' }, dur: 2.4, sfx: 'switch' },
  ),
  ...lines,
]);

export const ch7 = chapter({
  n: 7, title: 'THE LAST REFUGE', place: 'Haven Point', time: 'Night 5', start: 'c7_arrival',
  blurb: 'A safe place under a hill. Somebody told them you were coming.',
  scenes: [
    // ============================================================ 1. ARRIVAL
    scene('c7_arrival', 'The dark hill', [
      title(7, 'THE LAST REFUGE', 'Haven Point', 'Night 5'),
      fx(set('door_plan', 'none')),
      when(all(has('gabriel_alerted'), not(all(has('victor_truth'), holds('haven_code')))), [fx(set('haven_empty'))]),
      stage('sky', { mood: 'night', ambience: 'sky_wind', music: 'unease', view: 'far' }),
      when(resIs('fuel', '>=', 2), [
        fx(res('fuel', -2)),
        cut(
          { shot: { view: 'far', move: 'pan_right' }, dur: 4, sfx: 'wind_gust' },
          line({ view: 'front', move: 'push' }, 'noah', 'Haven Point should be right under us. I can see... no. I see nothing.', 'worried'),
          { shot: { view: 'below', move: 'crane_down' }, dur: 3.5, sfx: 'radio_click' },
          line({ view: 'nose', move: 'push' }, 'noah', 'No lights. No voice. They are hiding, or they are gone.', 'afraid'),
          { shot: { view: 'chase', move: 'handheld' }, dur: 3, sfx: 'touchdown', shake: 0.4 },
        ),
      ], [
        fx(res('fuel', -2), hp(-14), morale(-10), res('parts', -1), set('c7_dry')),
        cut(
          { shot: { view: 'wing', move: 'handheld' }, dur: 3, sfx: 'engine_fail', shake: 0.5 },
          line({ view: 'chase', move: 'shake' }, 'noah', 'The left one stopped. Now the right one stopped.', 'afraid', { sfx: 'alarm_cockpit', music: 'none' }),
          { shot: { view: 'far', move: 'static' }, dur: 3.5, sfx: 'wind_gust' },
          line({ view: 'front', move: 'push' }, 'system', 'TERRAIN. PULL UP. TERRAIN.', 'neutral', { sfx: 'alarm_cockpit' }),
          { shot: { view: 'below', move: 'crane_down' }, dur: 2.5, sfx: 'touchdown', shake: 1, flash: 'black' },
        ),
      ]),
      stage('apron', { mood: 'fog', label: 'HAVEN POINT', ambience: 'tarmac_wind', music: 'unease', view: 'nose_low', cast: { noah: { mark: 'open', emotion: 'worried' } } }),
      bring('daniel', 'stairs_foot'), bring('walter', 'stairs_top', { emotion: 'worried' }), bring('maya', 'nose', { emotion: 'suspicious' }), bring('victor', 'wing', { emotion: 'cold' }), bring('sofia', 'fuel_truck'),
      when(has('c7_dry'), [
        think('We came down with no engines. That is only falling, with a good pilot.'),
        by('sofia', 'You are bleeding. Hold this. Press hard, do not look at it.', 'neutral'),
      ], [pilot('That was the last easy landing I have in me.', 'tired')]),
      when(here('walter'), [fx(set('c7_step')), say('walter', 'Mind the step. It is ice.', { emotion: 'warm', shot: { on: 'walter', size: 'medium' } })]),
      say('noah', 'There. In the side of the hill. That is not a rock. That is a door.', { emotion: 'shock', pose: 'point' }),
      when(EMPTY, [
        by('victor', 'It is open. That door is never open.', 'afraid'),
        say('pa', 'Welcome to Haven Point. You are safe now. Please wait for the lift.'),
        say('noah', 'Hello? Hi. We are Flight 702. We... hello?', { emotion: 'relieved' }),
        say('pa', 'Welcome to Haven Point. You are safe now.'),
        say('noah', 'Oh. It is a tape.', { emotion: 'afraid' }),
        choose({ id: 'c7_first', prompt: 'The lift is at the bottom of the hill, with its light on. Somebody has to go down first.', options: [
          opt('me', 'I go down first, alone.', { cost: 'If it is a trap, it closes on you.', fx: [rel('daniel', { respect: 6 }), rel('noah', { trust: 5 }), inc('led_group')], steps: [think('The lift buttons are worn smooth. A lot of people pushed "up" in a hurry.')] }),
          opt('together', 'Everybody together. Nobody waits in the dark.', { cost: 'If it is a trap, it closes on all of us.', fx: [morale(4), rel('claire', { trust: 4 })], steps: [say('noah', 'Great. Good. One big target.', { emotion: 'worried' })] }),
          opt('call', 'Shout down the shaft and wait for an answer.', { cost: 'We lose time.', steps: [sfx('whisper'), think('My own voice came back. It sounded braver than me.')] }),
        ] }),
        goto('c7_empty'),
      ], [
        say('kessler', 'Aircraft on my runway. Stop where you are. How many are you?', { emotion: 'cold' }),
        think('Everyone asks us that. Nobody ever asks who.'),
        choose({ id: 'c7_count', prompt: 'A woman\'s voice waits behind the steel door.', options: [
          opt('true', 'Tell her the true number.', { fx: [rel('daniel', { trust: 3 })], steps: [say('kessler', 'Thank you. The last group lied by nine.', { emotion: 'tired' })] }),
          opt('names', 'Do not give a number. Read her the names.', { cost: 'She will know exactly who we have.', fx: [inc('haven_support'), rel('elena', { trust: 5 })], steps: [say('kessler', 'Stop. That is enough. You are making it difficult to say no.', { emotion: 'sad' })] }),
          opt('lie', 'Say two fewer. Keep two people hidden on the plane.', { tag: 'lie', cost: 'If she counts, we begin with a lie.', fx: [set('c7_lied')], steps: [by('daniel', 'And if this goes wrong, those two can do what?', 'worried'), you('They can start an engine.')] }),
        ] }),
        when(knows('haven_recording'), [think('I know this voice. It is on the tape. "Haven Point is ready to receive." She said it eleven months before the first death.')]),
        sfx('door_heavy'),
        goto('c7_live'),
      ]),
    ]),

    // ============================================================ 2A. ALIVE
    scene('c7_live', 'Air for one hundred and sixty', [
      stage('haven_atrium', { mood: 'warm', ambience: 'bunker', music: 'warmth', view: 'lift', cast: { kessler: { mark: 'center', emotion: 'tired', pose: 'arms_crossed' }, noah: { mark: 'lift', emotion: 'shock' } } }),
      bring('claire', 'garden', { emotion: 'relieved' }), bring('daniel', 'gate'), bring('sofia', 'clinic_door'), bring('maya', 'balcony', { emotion: 'suspicious' }), bring('marcus', 'residence'),
      cut(
        { shot: { view: 'lift', move: 'push' }, dur: 3, sfx: 'door_heavy' },
        { shot: { view: 'wide', move: 'crane_up' }, dur: 5, sfx: 'crowd_murmur' },
        { shot: { view: 'garden', move: 'push' }, dur: 3.5 },
        line({ on: 'kessler', size: 'medium', move: 'push' }, 'kessler', 'I am Director Kessler. You all smell of fuel. Come in anyway.', 'tired'),
        { shot: { view: 'balcony', move: 'pan_left' }, dur: 3, sfx: 'door_heavy' },
      ),
      think('Green leaves. Warm bread. A radio playing a song. I had forgotten songs.'),
      say('kessler', 'Before you thank me, learn one number. One hundred and sixty.', { emotion: 'cold' }),
      say('kessler', 'That is how many people this air can carry. Not the food. Not the beds. The air. I have one hundred and fifty-four.', { emotion: 'tired' }),
      think('Six.'),
      by('daniel', 'We are more than six.', 'angry'),
      say('kessler', 'I know. Counting is most of my job. Tonight we eat, and then we talk about it. I am sorry it is in that order.', { emotion: 'sad' }),
      when(has('c7_lied'), [say('kessler', 'Also, there are two warm bodies on your plane. I have a camera. Bring them down before they freeze.', { emotion: 'cold' }), fx(rel('daniel', { trust: -3 }))]),
      fx(objective('c7_live', 'Find out what Haven Point is not telling us')),
      explore({
        id: 'c7_walk', objective: 'You have a few minutes before the food. People stop talking when you come close.', from: 'lift', leave: 'Go to the table', actions: 3,
        spots: [
          spot('garden', 'The tomato plants', [think('Every tomato has a paper label with a number. Number 12 also has a name, in a child\'s writing: "Boris".')], { fx: [morale(6)] }),
          spot('memorial', 'The wall of names', [think('Fourteen names. The dates are strange. The first one died nine months before the news.'), think('They did not learn about this when we did. They had nine months.')]),
          spot('clinic_door', 'The clinic', [think('Clean beds. A full cupboard. No doctor.'), think('A note on the door: "Dr. Hahn went up to look at the sky. Tuesday."')], { fx: [res('medicine', 1)] }),
          spot('intercom', 'The intercom log', [think('Last night, 23:14. Incoming call from Blackridge. Four minutes.'), think('Someone wrote beside it: "He asked about 702. He asked who leads them."')]),
          spot('supply_hatch', 'The air filters', [think('The shelf is made for two hundred filters. I count eleven.'), think('One filter, one day. She did not mention this.')], { fx: [set('c7_filters')] }),
          spot('child_toy', 'A wooden aeroplane', [think('Somebody drew windows on it. All the shades are closed. That is how children draw planes now.')], { fx: [morale(-2)] }),
        ],
        talks: [talk('kessler', [
          you('Who built this place?'),
          say('kessler', 'People who hoped it would never be used. And one man who left before it was finished.', { emotion: 'suspicious' }),
          say('kessler', 'He is the reason the doors are good. Nobody here says his name.', { emotion: 'cold' }),
        ], { label: 'Ask Kessler who built it' })],
      }),
      when(has('c7_filters'), [
        say('kessler', 'You looked at my filters.', { emotion: 'cold', shot: { on: 'kessler', size: 'close' } }),
        choose({ id: 'c7_eleven', prompt: 'Eleven filters. Eleven days. The people around her do not know.', options: [
          opt('quiet', 'Say it so only she can hear: "Eleven days?"', { fx: [inc('haven_support')], steps: [say('kessler', 'Eleven. Thank you for saying it quietly.', { emotion: 'tired' })] }),
          opt('loud', 'Say it in front of everyone.', { cost: 'It is true. It will also start a panic.', fx: [morale(-6), rel('maya', { trust: 8 }), inc('shared_evidence')], steps: [sfx('crowd_gasp'), say('kessler', 'I was going to tell them after the children slept.', { emotion: 'angry' }), by('maya', 'No, you were not.', 'cold')] }),
        ] }),
      ]),
      fx(done('c7_live')),
      goto('c7_table'),
    ]),

    // ============================================================ 2B. EMPTY
    scene('c7_empty', 'The beds are cold', [
      stage('haven_atrium', { mood: 'empty', ambience: 'bunker', music: 'none', view: 'lift', cast: { noah: { mark: 'lift', emotion: 'afraid' } } }),
      cut(
        { shot: { view: 'lift', move: 'static' }, dur: 3.5, sfx: 'door_heavy' },
        line({ view: 'wide', move: 'crane_up' }, 'pa', 'Welcome to Haven Point. You are safe now.', 'neutral', { dur: 5 }),
        { shot: { view: 'council', move: 'push' }, dur: 4, sfx: 'metal_creak' },
        { shot: { view: 'garden', move: 'pan_left' }, dur: 3.5, music: 'mystery' },
        line({ on: 'noah', size: 'close', move: 'push' }, 'noah', 'The soup is on the table. Who leaves soup?', 'afraid'),
      ),
      bring('daniel', 'center', { emotion: 'worried' }), bring('claire', 'residence', { emotion: 'worried' }), bring('sofia', 'clinic_door'), bring('maya', 'balcony', { emotion: 'suspicious' }), bring('victor', 'gate', { emotion: 'cold' }), bring('walter', 'garden', { emotion: 'sad' }),
      by('daniel', 'Lights on. Doors open. Nobody. Stay where I can see you.', 'worried'),
      by('claire', 'I wanted this to be the place. I had already decided it was the place.', 'sad'),
      fx(objective('c7_empty', 'Find out why everyone left Haven Point')),
      explore({
        id: 'c7_search', objective: 'One hundred and fifty beds, and nobody. The tape keeps saying welcome. Find out why they left.', from: 'lift', leave: 'Call everyone back to the table', actions: 4,
        spots: [
          spot('council_table', 'The last page on the table', [
            think('"Voss says Flight 702 is coming. He says a thousand people will follow them to our door."'),
            think('"Vote to leave. Yes: 88. No: 66. We all go together. Buses at midnight."'),
            think('They ran away from us.'),
          ], { must: true, fx: [morale(-6)] }),
          spot('residence_door', 'A bedroom', [think('Cold sheets, folded well. A note on the pillow: "To whoever sleeps here. The left tap is the hot one."')], { fx: [res('food', 1), morale(4)] }),
          spot('clinic_door', 'The clinic', [think('They took the bandages and left the strong medicine. Somebody packed with shaking hands.')], { fx: [res('medicine', 2)] }),
          spot('supply_hatch', 'The air filters', [think('Eleven filters left. For one hundred and fifty-four people, that is eleven days.'), think('For us it is almost half a year. That is a terrible thought. I am still thinking it.')], { fx: [res('water', 2), set('c7_filters')] }),
          spot('intercom', 'A blinking message', [
            sfx('tape_start'),
            say('kessler', 'This is Judith Kessler. If you are 702, listen. I do not hate you. I was told you would bring a crowd.', { emotion: 'tired' }),
            say('kessler', 'I have forty children here. I could not wait to find out. The key for the fuel pump is under the lamp. That is my apology.', { emotion: 'sad' }),
            sfx('tape_stop'),
          ], { fx: [res('fuel', 1)] }),
          spot('memorial', 'The wall of names', [think('Fourteen names. The first one died nine months before the news. These people had nine months to prepare. We had a boarding call.')]),
          spot('lift_panel', 'The lift panel', [think('Last trip up: nineteen hours ago. We missed them by one day. I take the spare fuses.')], { fx: [res('parts', 1)] }),
          spot('child_toy', 'A wooden aeroplane', [think('Somebody drew windows on it. All the shades are closed. A child forgot it here, and cried about it later, on a dark bus.')]),
        ],
      }),
      when(here('victor'), [say('victor', 'Gabriel made one phone call. One hundred and fifty-four people walked out into the dark.', { emotion: 'cold' })], [say('noah', 'He called them. One call, and they left everything.', { emotion: 'afraid' })]),
      think('He did not even have to come here.'),
      fx(done('c7_empty'), journal('Haven Point was empty. Gabriel Voss told them we were dangerous, and they believed him.')),
      goto('c7_table'),
    ]),

    // ============================================================ 3. THE TABLE (quiet)
    scene('c7_table', 'One table', [
      // Who has a reason? The strongest reason wins. Every one of them was visible before tonight.
      when(is('gabriel_deal', 'accepted'), [fx(set('betrayer', 'gabriel'))], [
        when(all(here('adrian'), count('adrian_power', '>=', 3)), [fx(set('betrayer', 'adrian'))], [
          when(all(here('maya'), count('hid_evidence', '>=', 3)), [fx(set('betrayer', 'maya'))], [
            when(all(here('victor'), has('victor_ignored'), not(has('victor_truth'))), [fx(set('betrayer', 'victor'))], [
              when(all(here('ethan'), any(has('ethan_tied'), is('ethan_case', 'searched')), not(trusts('ethan', 60))), [fx(set('betrayer', 'ethan'))], [
                when(all(here('adrian'), any(is('adrian_deal', 'secret'), is('adrian_deal', 'pretend')), count('adrian_power', '>=', 1)), [fx(set('betrayer', 'adrian'))], [
                  when(all(here('maya'), count('hid_evidence', '>=', 2), not(trusts('maya', 45))), [fx(set('betrayer', 'maya'))], [
                    when(all(count('gabriel_favor', '>=', 3), is('gabriel_deal', 'secret')), [fx(set('betrayer', 'gabriel'))], [fx(set('betrayer', 'none'))]),
                  ]),
                ]),
              ]),
            ]),
          ]),
        ]),
      ]),
      fx(set('betrayal_stopped', false)),
      when(EMPTY, [
        stage('haven_atrium', { mood: 'empty', ambience: 'bunker', music: 'sorrow', view: 'council', cast: { noah: { mark: 'council_left', emotion: 'tired' } } }),
        think('They took the food and left the spoons. But the taps still work. And behind the flour there are four tins that somebody was too tired to carry.'), fx(res('water', 2), res('food', 4)),
      ], [
        stage('haven_atrium', { mood: 'warm', ambience: 'bunker', music: 'warmth', view: 'council', cast: { noah: { mark: 'council_left', emotion: 'tired' }, kessler: { mark: 'council_head', emotion: 'tired' } } }),
        say('kessler', 'My people voted to give you one bowl of soup each. I am proud of them. The rest must come from your own bags.', { emotion: 'tired' }), fx(res('water', 2), res('food', 4)),
      ]),
      bring('walter', 'council_right', { emotion: 'tired', pose: 'sit' }), bring('elena', 'center', { emotion: 'tired' }), bring('claire', 'garden'), bring('ethan', 'residence', { pose: 'lean', emotion: 'suspicious' }), bring('sofia', 'clinic_door'), bring('adrian', 'balcony', { emotion: 'cold' }), bring('victor', 'gate', { emotion: 'suspicious' }), bring('maya', 'lift', { pose: 'lean', emotion: 'tired' }),
      when(is('c6_ration.worst', 'hurt'), [by('sofia', 'Last night the hurt ate last. I am not angry. I am writing it down.', 'cold')]),
      when(any(is('c5_ration.worst', 'crew'), is('c6_ration.worst', 'crew')), [pilot('If I may choose, I would like the pilots to eat today. I say this as a pilot.', 'tired')]),
      ...rest(
        [think('It is warm in here. My hands stop shaking, one finger at a time. I had forgotten that they were shaking.')],
        [narr('Noah puts out one more cup than we need. He looks at it. Then he leaves it there, and we all start to talk about the people who are not here. It helps.')],
      ),
      ration('c7_ration', 4, 5, 'One table, and all of us around it. Four packs of food, five of water. It is not enough, and everybody can see that it is not enough.'),
      when(has('c7_ration.short_crew'), [fx(inc('crew_tired')), pilot('Tea, then. I can fly on tea.', 'cold')]),
      when(has('c7_ration.short_young'), [when(here('claire'), [say('claire', 'Ethan, take mine. I ate before.', { emotion: 'warm' }), when(here('ethan'), [say('ethan', 'You did not eat before. You never ate before.', { emotion: 'angry' })])])]),
      when(is('c7_ration.worst', 'you'), [when(here('elena'), [say('elena', 'I saw what you gave yourself. Take half of mine. That is an instruction from the cabin crew.', { emotion: 'warm' }), fx(hp(4), rel('elena', { loyalty: 4 }))])]),
      // A question at the table
      when(here('walter'), [say('walter', 'May I ask something foolish? If the telephones worked for one minute, who would you call?', { emotion: 'sad', to: 'you' })],
        [when(here('elena'), [say('elena', 'If the phones worked for one minute. Just one. Who would you call?', { emotion: 'tired', to: 'you' })],
          [say('noah', 'Okay, stupid question. If the phones worked for one minute, who would you call?', { emotion: 'tired', to: 'you' })])]),
      choose({ id: 'c7_minute', prompt: 'One minute. One call.', options: [
        opt('goodbye', 'Someone I never said goodbye to.', { if: regret('goodbye'), fx: [morale(4), rel('elena', { trust: 4 })], steps: [think('I would not say anything clever. I would say, "I am at the airport. I love you. I am late."')] }),
        opt('sorry', 'Someone who is still waiting for me to say sorry.', { if: regret('apology'), fx: [morale(4), rel('elena', { trust: 4 })], steps: [think('One minute is enough for sorry. It was always enough. I just never used it.')] }),
        opt('work', 'My office. And then I would be ashamed.', { if: regret('work'), fx: [morale(3), rel('elena', { trust: 3 })], steps: [think('All those years I answered every call from work in ten seconds.')] }),
        opt('nobody', 'Nobody. I would wait and see if anyone calls me.', { fx: [morale(2), rel('noah', { trust: 4 })], steps: [say('noah', 'That is the saddest thing I ever heard. I would call you. I have your number and everything.', { emotion: 'warm' })] }),
        opt('turn', 'You first.', { fx: [morale(3)], steps: [
          when(here('walter'), [say('walter', 'My daughter. I call her every evening. I think she sees my name, and lets it ring.', { emotion: 'sad' }), think('He said "sees". Not "saw". He thinks she is alive.')],
            [say('noah', 'My mum. She would talk for the whole minute and I would not get one word in. It would be perfect.', { emotion: 'sad' })]),
        ] }),
      ] }),
      // The clue at the table
      when(caught('adrian'), [think('Adrian has not touched his food. He keeps looking at the radio room door, like a man waiting for a taxi.')]),
      when(caught('victor'), [think('Victor stands up before the end. His cup is still full. He looks at me first, for a long time.')]),
      when(caught('maya'), [think('Maya has her recorder on the table. The red light is off. I have never seen that light off.')]),
      when(caught('ethan'), [think('Ethan puts half his bread in his pocket. When I look at him, he looks at the floor.')]),
      when(caught('gabriel'), [think('The pass Gabriel gave me is in my pocket. It feels warm. It should not feel warm.')]),
      when(caught('none'), [think('Nobody leaves the table early tonight. I notice it, because it has never happened before.')]),
      when(EMPTY, [goto('c7_vote')], [goto('c7_council')]),
    ]),

    // ============================================================ 4A. THE COUNCIL
    scene('c7_council', 'The council', [
      stage('haven_atrium', { mood: 'warm', ambience: 'bunker', music: 'confrontation', view: 'council', cast: { kessler: { mark: 'council_head', emotion: 'cold' } } }),
      say('kessler', 'Six places. So I ask what I always ask. Not, "are they good people?" I ask, "what do they do when it is hard?"', { emotion: 'cold' }),
      say('kessler', 'You seem to be the one they look at, {name}. So I will ask them about you. You will not speak. That is the rule.', { emotion: 'tired', shot: { on: 'kessler', size: 'close', move: 'push' } }),
      ...witnesses(),
      when(not(here('victor')), [], [think('Victor did not come. His chair is the only empty one. Kessler is looking at it too.')]),
      when(has('took_place'), [
        say('kessler', 'Blackridge sent me a note. It says you took a place there. It had another person\'s name on it. Is that true?', { emotion: 'cold', shot: { on: 'kessler', size: 'extreme' } }),
        choose({ id: 'c7_admit', prompt: 'The rule says you cannot speak. She is breaking her own rule for this.', options: [
          opt('yes', '"Yes. I took it. I was afraid."', { cost: 'Everyone hears it.', fx: [inc('haven_support'), rel('daniel', { trust: 4, resentment: 3 }), rel('sofia', { respect: 6 })], steps: [say('kessler', 'Good. Cowards I can use. Liars I cannot.', { emotion: 'tired' })] }),
          opt('no', '"No. Gabriel Voss is lying to you."', { tag: 'lie', cost: 'Somebody here knows the truth.', fx: [inc('hid_evidence'), rel('maya', { trust: -8 }), morale(-4)], steps: [by('maya', 'He lies a lot. That time he did not.', 'cold'), say('kessler', 'I see.', { emotion: 'cold' })] }),
        ] }),
      ]),
      when(count('haven_support', '>=', 3), [
        say('kessler', 'They argue about you the way a family argues. I have seen a lot of groups. That is rare.', { emotion: 'warm' }),
      ], [when(count('haven_support', '>=', 1), [say('kessler', 'Some of them would follow you. Some of them are only on the same plane.', { emotion: 'neutral' })], [
        say('kessler', 'Nobody here spoke for you. I do not say this to be cruel. I think you should know it.', { emotion: 'sad' }), fx(morale(-6)),
      ])]),
      choose({
        id: 'c7_places', major: true, prompt: 'Haven Point can keep six of you. Kessler wants your answer, not your opinion.',
        stakes: ['Six people stop running tonight.', 'The rest fly on, with less.', 'Whoever you do not name will hear that you did not name them.'],
        options: [
          opt('weak', 'Give the six places to the sick, the hurt and the youngest.', { cost: 'We may never see them again.', fx: [rel('claire', { trust: 8 }), rel('sofia', { trust: 6 }), rel('marcus', { trust: -3 }), morale(3)], steps: [by('claire', 'He is twenty-one. He will say he does not need it. Please do not listen to him.', 'desperate'), by('adrian', 'So the strong ones go out and die. That is one way to run a world.', 'cold')] }),
          opt('skill', 'Give them to people who can repair this place, and pay us for them.', { cost: 'The weak will hear it.', fx: [res('parts', 2), res('medicine', 1), rel('marcus', { trust: 6 }), rel('claire', { trust: -8, resentment: 8 }), rel('adrian', { respect: 6 })], steps: [say('kessler', 'That is the answer Gabriel Voss would give.', { emotion: 'suspicious' }), think('She did not say it was wrong.')] }),
          opt('fuel', 'Keep your six places. Give us fuel.', { cost: 'Nobody becomes safe tonight, because of you.', fx: [res('fuel', 2), rel('claire', { trust: -6, resentment: 6 }), rel('daniel', { trust: 5 }), inc('led_group')], steps: [say('kessler', 'You are betting all of them on the next place.', { emotion: 'worried' }), you('This place has a number. I am tired of numbers.')] }),
          opt('lots', 'Write every name on paper. Mine too. Draw six.', { cost: 'Luck does not care who has a fever.', fx: [morale(5), rel('elena', { trust: 5 }), rel('sofia', { trust: -4 }), rel('adrian', { respect: -6 })], steps: [by('sofia', 'I spent ten years making sure it was not luck.', 'angry'), say('kessler', 'Then nobody can hate anybody. That is worth something.', { emotion: 'tired' })] }),
          opt('demand', '"All of us, for as long as we need. Or none of us."', { need: count('haven_support', '>=', 3), lockedText: 'Not enough people spoke for you.', tag: 'trust', cost: 'She has to believe you.', fx: [res('fuel', 1), morale(10), rel('claire', { trust: 6 }), rel('daniel', { trust: 6, loyalty: 6 })], steps: [say('kessler', 'You understand that my people will breathe a little less.', { emotion: 'angry' }), say('kessler', 'One day. All of you. I will tell them it was my idea.', { emotion: 'tired' })] }),
        ],
      }),
      say('kessler', 'One thing more. The research section is closed to guests. Behind that door there is only paper. Paper cannot help you.', { emotion: 'cold', shot: { on: 'kessler', size: 'close' } }),
      by('maya', 'And now I want to read it more than I want to sleep.', 'suspicious'),
      goto('c7_bed'),
    ]),

    // ============================================================ 4C. THE SEVENTH PLACE (alive)
    scene('c7_bed', 'The seventh place', [
      stage('haven_atrium', { mood: 'warm', ambience: 'bunker', music: 'none', view: 'garden', cast: { kessler: { mark: 'garden', emotion: 'tired' } } }),
      think('She is waiting for me beside the tomatoes. She is alone. She looks smaller when she is alone.'),
      say('kessler', 'I lied to the council. There are seven places. One belonged to our doctor. He went outside on a Tuesday, and he is not coming back.', { emotion: 'tired' }),
      sfx('keys'),
      say('kessler', 'This is his key. It is for you. Only you, and only if nobody knows.', { emotion: 'worried', pose: 'reach', shot: { on: 'kessler', size: 'close', move: 'push' } }),
      you('Why me?'),
      say('kessler', 'Because I have watched people for thirty years. You are very tired, {name}. You will die for these people, and they will let you.', { emotion: 'sad' }),
      think('The key is small. It is warm from her hand. Behind one of these doors there is a bed, and it could be mine for the rest of my life.'),
      choose({
        id: 'c7_bed', major: true, prompt: 'One bed. One key. Nobody will ever know that she offered it.',
        stakes: ['With the key, you can stop whenever you want.', 'If they find it, they will wonder about everything else you said.', 'Somebody upstairs needs it more than you do.'],
        options: [
          opt('take', 'Take the key. Say nothing.', { tag: 'lie', cost: 'You will know. Every time you say "we".', fx: [inc('selfish'), inc('hid_evidence'), hp(10)], steps: [think('It weighs nothing at all. I feel it with every step.')] }),
          opt('refuse', '"No. And tell your people the true number."', { cost: 'She will not offer it again.', fx: [inc('haven_support'), morale(3)], steps: [say('kessler', 'You make it very hard to stay a bad person.', { emotion: 'warm' }), say('kessler', 'I put a box of medicine by your plane. That one is not a secret.', { emotion: 'tired' }), fx(res('medicine', 1))] }),
          opt('sofia', '"You have no doctor. Give the key to Sofia."', { if: here('sofia'), cost: 'If she says yes, we fly on without a doctor.', fx: [rel('sofia', { trust: 6, respect: 8 })], steps: [say('kessler', 'You would give away your only doctor to a stranger?', { emotion: 'shock' }), you('There are a hundred and fifty-four of you. She will count them too.'), say('kessler', 'I will ask her tomorrow. Not tonight. Let her sleep.', { emotion: 'tired' })] }),
          opt('ethan', '"Give it to Ethan Bennett. Tell him it was luck."', { if: all(here('ethan'), here('claire')), cost: 'Claire will not leave him. Ethan will guess.', fx: [rel('claire', { trust: 8, loyalty: 8 })], steps: [say('kessler', 'And if he asks me who paid for it?', { emotion: 'suspicious' }), you('Then you lie. You are good at it.')] }),
        ],
      }),
      goto('c7_archive'),
    ]),

    // ============================================================ 4B. KESSLER'S CHAIR
    scene('c7_vote', 'The empty chair', [
      stage('haven_atrium', { mood: 'empty', ambience: 'bunker', music: 'confrontation', view: 'council', cast: { noah: { mark: 'council_head', emotion: 'worried' } } }),
      say('noah', 'We have beds. We have air. We have, like, forty tomatoes. Can I say it? Why do we not just stay?', { emotion: 'desperate' }),
      pilot('I have not slept in a bed for five days. I am not the right person to ask.', 'tired'),
      say('noah', 'So who decides? Because it is always {name}. Is that... are we all okay with that?', { emotion: 'worried' }),
      think('Nobody says yes. Nobody says no. Then they start to talk, and they forget that I am here.'),
      ...witnesses(),
      when(count('haven_support', '>=', 2), [say('noah', 'Okay. So. I think that is a yes.', { emotion: 'relieved' }), fx(inc('led_group'))], [say('noah', 'So that is... not a yes. But nobody else is putting a hand up either.', { emotion: 'worried' }), fx(morale(-4))]),
      choose({
        id: 'c7_stay', major: true, prompt: 'A real place, empty and warm. Or one more flight to a place nobody has described to you.',
        stakes: ['Here: beds, light, and air for almost half a year.', 'Gabriel knows this address.', 'If the plane stands here for long, it will never fly again.'],
        options: [
          opt('stay', 'We stay. We close the lift, and we stop running.', { cost: 'Whatever is out there will happen without us.', fx: [morale(8), rel('claire', { trust: 8 }), rel('daniel', { trust: -6 }), set('c7_wants_stay')], steps: [
            by('claire', 'Thank you. I do not care if it is wrong. Thank you.', 'relieved'),
            by('daniel', 'A tape said "welcome", and we said yes.', 'cold'),
          ] }),
          opt('day', 'We hide here for one day, and we read everything they left.', { cost: 'One more day for Gabriel to find us.', fx: [res('food', 1), rel('maya', { trust: 6 }), inc('led_group')], steps: [by('maya', 'There is one locked door in this whole place. Everything else is open. Guess where I am going.', 'suspicious')] }),
          opt('ready', 'We pump all the fuel we can by hand, tonight, and stay ready to run.', { cost: 'It is hard work. Nobody will rest.', fx: [res('fuel', 1), hp(-4), inc('crew_tired'), rel('marcus', { trust: 5 })], steps: [by('marcus', 'By hand. Right. Give me the long handle and somebody who does not complain.', 'tired')] }),
        ],
      }),
      when(has('c7_wants_stay'), [
        say('noah', 'Um. Before we close the lift. Their antenna is picking something up. It repeats. It is numbers, I think. From far away.', { emotion: 'worried' }),
        say('noah', 'I can listen. Or I can turn it off. If we are staying, maybe... maybe it is better not to know.', { emotion: 'sad', shot: { on: 'noah', size: 'close', move: 'push' } }),
        choose({ id: 'c7_switch', prompt: 'His hand is on the switch. He wants you to say it.', options: [
          opt('off', '"Turn it off, Noah."', { cost: 'We stay here. For good.', goto: 'c7_end_empty' }),
          opt('listen', '"Leave it on. Show me."', { fx: [rel('noah', { trust: 6 })], steps: [say('noah', 'Oh, thank God. I would have turned it back on when you were asleep.', { emotion: 'relieved' }), say('noah', 'It comes from the archive. The one door here that is locked.', { emotion: 'worried' })] }),
        ] }),
      ]),
      goto('c7_buses'),
    ]),

    // ============================================================ 4D. THE BUSES (empty)
    scene('c7_buses', 'Bus number two', [
      stage('haven_atrium', { mood: 'empty', ambience: 'bunker', music: 'none', view: 'wide', cast: { noah: { mark: 'lift', emotion: 'shock' } } }),
      sfx('phone_ring'), narr('01:20. The intercom on the wall is ringing. It is the only sound in the building.'),
      say('kessler', 'Haven Point, this is Kessler. Is anyone there? Anyone. Even you people from the plane.', { emotion: 'desperate' }),
      say('kessler', 'Bus two is dead. We are on the Orlen road, on the bridge. I have forty children, and four hours until light.', { emotion: 'afraid' }),
      bring('daniel', 'center', { emotion: 'desperate' }), bring('marcus', 'gate', { emotion: 'worried' }), bring('adrian', 'balcony', { emotion: 'cold' }), bring('elena', 'residence', { emotion: 'worried' }),
      by('daniel', 'There is a truck in the hangar. An hour to get there. An hour back. We can do it.', 'desperate'),
      by('adrian', 'They ran away because of one phone call. If we answer, Voss hears us too. He is surely listening to that bus.', 'cold'),
      say('noah', 'He is right about that part. I hate that he is right. If I pick up, everyone on this channel knows we are here.', { emotion: 'worried' }),
      choose({
        id: 'c7_buses', major: true, prompt: 'They ran from you. Now you are the only people who can hear them.',
        stakes: ['Forty children on a bridge. Four hours until sunrise.', 'The truck burns the same fuel as the plane\'s heater and pump.', 'An answer tells Gabriel exactly where you are.'],
        options: [
          opt('drive', 'Take the truck, the tools and our spare parts. Go and get that bus moving.', { cost: 'Fuel, parts, and half the night outside.', fx: [res('fuel', -1), res('parts', -1), hp(-6), morale(10), rel('daniel', { trust: 8, loyalty: 8 }), rel('elena', { trust: 5 }), inc('led_group')], steps: [
            cut(
              { shot: { view: 'lift', move: 'handheld' }, dur: 2.5, sfx: 'footsteps_run' },
              { shot: { view: 'wide', move: 'pull' }, dur: 3.5, sfx: 'truck', music: 'tension' },
              line({ view: 'wide', move: 'push' }, 'kessler', 'You came. He told me that you would be a mob. You brought a spare fan belt.', 'shock'),
            ),
            think('Forty faces at the bus windows. One of them holds up a paper sign. It says THANK YOU, with the K the wrong way round.'),
            say('kessler', 'We cannot come back. The others are already past the river. But I know now what he is. I will tell them.', { emotion: 'angry' }),
          ] }),
          opt('tunnel', 'Answer. Send them to the road tunnel on Kessler\'s map.', { cost: 'The map is old. The tunnel may be closed.', fx: [rel('noah', { trust: 5 }), morale(2)], steps: [
            you('Two kilometres north of the bridge there is a tunnel. Walk. Carry the small ones. Go now.'),
            say('kessler', 'Is it open?', { emotion: 'afraid' }), you('I do not know.'),
            say('kessler', 'Thank you for not lying. Children, up. Up, up. Hold the hand in front of you.', { emotion: 'desperate' }),
            think('We listen to the footsteps until the radio is too far away.'),
          ] }),
          opt('walk', 'Go to them on foot, alone. Save the fuel.', { cost: 'It is minus twenty outside. The bridge is far.', steps: [think('The first hour hurts. In the second hour it stops hurting, and I am glad. I should not be glad.'), sfx('wind_gust'), think('I sit down for one minute. The snow is warm. I can hear the children singing.'), die('cold', 'You went into the ice alone. They found you sitting up, looking at the bridge.')] }),
          opt('silent', 'Let it ring.', { cost: 'You are safe. You will remember this sound.', fx: [inc('selfish'), morale(-10), rel('daniel', { trust: -10, resentment: 10 }), rel('elena', { trust: -8 }), rel('adrian', { respect: 5 })], steps: [
            sfx('phone_ring'), think('It rings for eleven minutes. Then it stops. Nobody in the room looks at anybody.'),
            by('daniel', 'I want you to know that I counted the rings.', 'cold'),
          ] }),
        ],
      }),
      goto('c7_archive'),
    ]),

    // ============================================================ 5. THE ARCHIVE
    scene('c7_archive', 'Only paper', [
      stage('haven_atrium', { mood: 'empty', ambience: 'bunker', music: 'mystery', view: 'balcony', cast: { noah: { mark: 'gate', emotion: 'worried' } } }),
      bring('maya', 'balcony', { emotion: 'suspicious' }),
      narr('02:10. The research section.'),
      say('noah', 'Steel door. Card reader. No window. Sure. Only paper.', { emotion: 'worried', whisper: true }),
      choose({ id: 'c7_door', prompt: 'A steel door with a black half circle painted on it.', options: [
        opt('badge', 'Hold Jonah\'s badge to the reader.', { if: holds('jonah_badge'), tag: 'evidence', fx: [set('c7_deep')], steps: [sfx('beep_ok'), think('The light turns green at once. Jonah could have opened this place all along. He never told us.')] }),
        opt('code', 'Use the code from Victor\'s wrist.', { if: holds('haven_code'), tag: 'trust', fx: [set('c7_deep')], steps: [sfx('beep_ok'), think('Six numbers. My hand remembers them better than I do.')] }),
        opt('card', 'Try the Blackridge card.', { if: holds('keycard'), tag: 'evidence', steps: [sfx('beep_ok'), think('It works. And somewhere in Blackridge, a screen now shows that it worked.')] }),
        opt('pick', 'Open the lock by hand.', { cost: 'Slow, and not quiet.', steps: [
          task({ kind: 'lock', id: 'c7_lock', title: 'The half-circle door', brief: 'Five pins. Feel each one move, and stop before it falls back.', level: 3, seconds: 45 }, [
            sfx('lock_click'), say('noah', 'You are worryingly good at that.', { emotion: 'relieved', whisper: true }),
          ], [
            sfx('sparks'), fx(hp(-6)), think('The lock bites. My hand goes numb to the elbow. The door opens a little, as if it feels sorry for me.'),
          ]),
        ] }),
      ] }),
      when(EMPTY, [stage('haven_archive', { mood: 'empty', ambience: 'archive_hum', music: 'mystery', view: 'wide', cast: { noah: { mark: 'antenna_console', emotion: 'shock' } } })],
        [stage('haven_archive', { mood: 'dim', ambience: 'archive_hum', music: 'mystery', view: 'wide', cast: { noah: { mark: 'antenna_console', emotion: 'shock' } } })]),
      bring('maya', 'racks', { emotion: 'shock' }),
      by('maya', 'Oh. Oh, they kept everything. Bad people always keep everything.', 'shock'),
      say('noah', 'This antenna is huge. Give me time. Something is repeating in here.', { emotion: 'worried' }),
      fx(objective('c7_files', 'Search the archive before anyone wakes up')),
      explore({
        id: 'c7_files', objective: 'Thirty years of paper, and maybe twenty minutes. You cannot read all of it. Choose.', from: 'door', leave: 'That is enough. Look at the manifest', actions: 4,
        spots: [
          spot('manifest_drawer', 'A drawer marked 702', [think('A folder with our flight number on it. The dust on it is thinner than the rest.')], { must: true }),
          spot('lightbox', 'X-rays on the light wall', [
            think('Fourteen people. A farmer. A window cleaner. A boy on a beach, who lived. All of them months before the news.'),
            think('Every page has the same red stamp. "Do not publish."'),
          ], { fx: [evid('exposure_reports')] }),
          spot('tape_reel', 'A tape with last year\'s date', [
            sfx('tape_start'),
            when(knows('haven_recording'), [
              say('radio', 'We cannot stop it. We do not know what it is. We can only decide who is indoors.'),
              think('Not one of them says "we did this". They say "we do not understand this". I believe that more, and it scares me more.'),
            ], [
              say('radio', 'Haven Point is ready to receive.'),
              think('The label is dated eleven months before the first death. The beds were ready. Nobody told us there would be a night.'),
              fx(evid('haven_recording')),
            ]),
            sfx('tape_stop'),
          ], { fx: [set('c7_tape')] }),
          spot('terminal', 'Drawings of a giant door', [
            think('A second shelter, far north. "The Meridian." Two steel doors, as high as a church. They face east. They face the sunrise.'),
            think('Eleven minutes to close. The wheel is on the outside. In the corner someone wrote by hand: "Mind the step."'),
          ], { fx: [evid('east_doors'), set('door_plan', 'wheel'), set('c7_drawings')] }),
          spot('photo_file', 'A photograph of the founders', [
            think('Nine people in front of a hole in a hill. One face is scratched out with a key. He is holding a rolled-up drawing.'),
            when(knows('maya_photo'), [think('The coat. The way he stands. I have seen this man in Maya\'s photograph, beside her sister.')]),
          ]),
          spot('recorder', 'A small recorder in an envelope', [
            sfx('tape_start'),
            say('radio', 'You asked me for a door, and I made you a door. Now you ask me for a list. I am going home.'),
            sfx('tape_stop'),
            think('An old man\'s voice. Tired and polite. The envelope says: "A. Wren, last meeting." I know this voice from somewhere.'),
          ], { fx: [set('c7_voice')] }),
          spot('shredder', 'Paper strips beside the shredder', [
            think('I put four strips together. "702 must look like a normal flight. Leave fifty ordinary people on it."'),
            think('Fifty ordinary people. Someone typed that, and then went to lunch.'),
          ], { fx: [morale(-4)] }),
          spot('vault', 'A small safe with a half circle', [
            think('Inside there is only one sheet. A station I have never heard of, far to the west. Halcyon.'),
            think('"Day 4. We stood in the sun for eleven minutes. Nobody died." After that, nothing. No day 5.'),
            think('Somebody locked this in a safe. You do not lock up a lie. Or maybe you do.'),
          ], { if: any(has('c7_deep'), all(holds('keycard'), evidenceCount(10)), evidenceCount(14)), fx: [evid('west_log')] }),
        ],
        onSpent: [say('noah', 'Footsteps. Above us. Take the folder, we have to be quick.', { emotion: 'afraid', whisper: true })],
      }),
      goto('c7_manifest'),
    ]),

    // ============================================================ 6. THE MANIFEST
    scene('c7_manifest', 'No connection', [
      say('noah', 'Flight 702. The passenger list, from before. This is the first one. The real one.', { emotion: 'shock', shot: { on: 'noah', size: 'close', move: 'push' } }),
      task({
        kind: 'scan', id: 'c7_scan', title: 'The first passenger list', level: 3, seconds: 80,
        brief: 'Eleven people were moved onto our flight in one hour, on the day we flew. Find the lines that were typed in that hour.',
        lines: [
          { text: 'CROSS, D.     booked 9 days before the flight     fare 214' },
          { text: 'FINCH, W.  3A     moved from flight 118, day of flight, 16:04     fare 0', wrong: true },
          { text: 'BENNETT, C.     booked 41 days before the flight     fare 186' },
          { text: 'QUILL, T.  19A     moved from flight 460, day of flight, 16:21     fare 0', wrong: true },
          { text: 'ORTEGA, L.     moved from flight 240, two days before     fare 198' },
          { text: 'LAURENT, S.     moved from flight 118, day of flight, 16:24     fare 0', wrong: true },
          { text: 'HOLT, J.     bought at the desk, day of flight, 11:50     fare 410' },
          { text: 'SLOANE, V.     moved from flight 73, day of flight, 16:26     fare 0', wrong: true },
          { text: 'MARQUEZ, E.     cabin crew, changed shift, day of flight, 09:15' },
          { text: 'HALE, M.     moved from flight 73, day of flight, 16:40     fare 0', wrong: true },
        ],
      }, [
        fx(evid('original_manifest')),
        think('Eleven names in one hour. Beside each one, a single word. KEEP. WATCH. USE.'),
        when(knows('nightfall_file'), [think('The same three words as in the file from Blackridge. The same typewriter. It was never a rescue. It was a delivery.')]),
        when(here('sofia'), [say('noah', '"Laurent, S. Use." They mean Sofia. They wrote "use" next to a person.', { emotion: 'angry' })], [say('noah', '"Use." They wrote "use" next to a person.', { emotion: 'angry' })]),
      ], [
        think('The lines swim in front of my eyes. Some were added late. Four, or eight, or eleven. I cannot be sure which.'),
        say('noah', 'It does not matter. Some of us were picked, and some were not. Look at the last page.', { emotion: 'worried' }),
      ]),
      // The player's own record
      music('none'),
      think('Then I find my own name.'),
      cut(
        { shot: { view: 'table', move: 'push' }, dur: 3.5, sfx: 'paper' },
        { shot: { view: 'lightbox', move: 'static' }, dur: 2.5, sfx: 'heartbeat' },
        line({ on: 'noah', size: 'close' }, 'noah', '{name}? What does it say?', 'worried', { music: 'sorrow' }),
      ),
      say('system', '{name}. Ordinary ticket. No connection. Leave aboard. Helps the flight look normal.'),
      fx(evid('boarding_record')),
      when(traveling('meeting'), [think('Someone was waiting for me at the other end, with my name on their phone. To these people I was a curtain.')], [think('I had a window seat and a paperback. To these people I was a curtain.')]),
      when(is('lena_reply', 'boarding'), [think('She wrote to me. "Do not get on that plane." And I wrote back, "I am boarding now."')]),
      choose({ id: 'c7_record', major: true, prompt: 'You were never chosen. You were there so that nobody would look twice.', stakes: ['They follow you. They think there is a reason that it is you.', 'There is no reason. There never was.'], options: [
        opt('show', 'Put it on the table. "I was the cover. Read it."', { cost: 'Some of them followed you because they thought that you were chosen.', fx: [inc('shared_evidence'), rel('maya', { trust: 8 }), rel('noah', { trust: 6 }), morale(2)], steps: [
          when(here('maya'), [say('maya', 'So nobody sent you. Everything you did for us, you just did.', { emotion: 'warm' })], [say('noah', 'So nobody sent you. Everything you did, you just did. That is kind of better.', { emotion: 'warm' })]),
        ] }),
        opt('hide', 'Fold it and put it in my pocket.', { cost: 'It is one more thing that you know and they do not.', fx: [inc('hid_evidence'), rel('noah', { trust: -5 }), rel('maya', { trust: -6 })], steps: [say('noah', 'It was that bad?', { emotion: 'worried' }), you('It was nothing.'), think('That is exactly what it said.')] }),
        opt('others', 'Look for the other forty-nine. They were cover too.', { cost: 'It takes time we do not have.', fx: [inc('led_group'), inc('shared_evidence'), morale(5)], steps: [think('I copy them onto my arm until the pen dies. A window cleaner. Two nuns. A man going home for a birthday.'), say('noah', 'Row 31. I sat next to him. I never asked his name. It was Peter.', { emotion: 'sad' })] }),
      ] }),
      // The woman at the glass
      think('Something pink is stuck to the back of my page. A note from Vesper airport, written on the day we flew.'),
      say('system', 'Operations desk. L. Cross saw the change to 702. She is sending warnings to passengers. Find her. Stop her.'),
      when(has('saw_lena'), [think('The woman at the glass. Her hands. Her mouth, making the same words again and again. "Get off."')], [think('Cross. The messages on my phone. The woman who was hitting the glass while we rolled away.')]),
      when(here('daniel'), [
        act('daniel', { mark: 'table', emotion: 'tired' }),
        say('daniel', 'What have you got there?', { emotion: 'tired' }),
        when(has('daniel_message'), [think('I know about his message. I do not think he knows about this.')], [think('Cross. Daniel Cross. He has never told us that he has a sister.')]),
        choose({ id: 'c7_lena', prompt: 'The page says "Stop her." He is holding out his hand.', options: [
          opt('give', 'Give it to him.', { cost: 'He cannot do anything about it from here.', fx: [inc('shared_evidence'), rel('daniel', { trust: 10, loyalty: 8 }), morale(-2)], steps: [
            say('daniel', 'Lena. She sent me the same message. I read it, and I got on anyway. I thought, she worries too much.', { emotion: 'pain', shot: { on: 'daniel', size: 'extreme', move: 'push' } }),
            say('daniel', 'She was on the other side of the glass, {name}. I did not look back. I did not even look back.', { emotion: 'pain' }),
          ] }),
          opt('later', 'Say it is nothing. He has to stay strong tonight.', { tag: 'lie', cost: 'If he learns it later, he will know that you knew.', fx: [inc('hid_evidence')], steps: [say('daniel', 'You are a bad liar. But I am too tired to ask twice.', { emotion: 'tired' })] }),
        ] }),
      ]),
      // Who is 3A?
      think('One line is different from all the others. Seat 3A. There is no price, no phone number, and no birthday.'),
      task({
        kind: 'deduce', id: 'c7_deduce', title: 'The passenger in 3A', level: 3,
        brief: 'Lay out what you know. Choose only the things that prove who he is.',
        claim: 'The passenger in seat 3A is Dr. Aldous Wren, the man who started Nightfall.',
        clues: [
          { text: 'The manifest says beside 3A: "Keep alive. He must not know that we found him."', proof: true },
          { text: 'He calls his daughter every evening. The founder\'s file has one relative: a daughter, Iris, at The Meridian.', proof: true },
          { text: 'He is seventy-one and very polite.' },
          { text: 'He shared his food on the second night.' },
          { text: 'The door drawings say "Mind the step." He says it on every staircase.', proof: true, needs: all(has('c7_step'), has('c7_drawings')) },
          { text: 'The voice on the recorder in the envelope. I have heard that voice say good evening.', proof: true, needs: has('c7_voice') },
          { text: 'He is in Maya\'s photograph, younger, at a field station.', proof: true, needs: knows('maya_photo') },
          { text: 'An order told Elena to keep the man in 3A away from the pilots.', proof: true, needs: knows('elena_order') },
          { text: 'Victor said the founder walked away, and that his name was Wren.', proof: true, needs: knows('victor_confession') },
          { text: 'He was the last to board, and he had no suitcase.' },
        ],
      }, [
        fx(evid('walter_identity'), set('c7_solved'), journal('The kind old man in 3A is Dr. Aldous Wren. He started Project Nightfall.')),
        when(here('walter'), [think('Walter. Who holds the door for everyone. Who drew the door.')], [think('Walter. He held the door for everyone. He had drawn the door.')]),
      ], [
        think('It almost fits together. Someone important sat in 3A. Someone they were afraid to lose. And I ate soup next to him.'),
      ]),
      fx(done('c7_files')),
      goto('c7_whisper'),
    ]),

    // ============================================================ 7. THE WHISPER
    scene('c7_whisper', 'Four numbers', [
      when(caught('none'), [
        say('noah', 'Wait. Someone used this antenna tonight. Twenty minutes ago. A call from Blackridge.', { emotion: 'afraid' }),
        say('noah', 'It was Gabriel. He wanted to know where we go next. Somebody picked up. Listen.', { emotion: 'worried' }),
        sfx('tape_start'),
        say('radio', 'I can offer you a bed. A real one. You only have to read me four numbers.'),
        say('radio', '...No. And do not call again.'),
        sfx('tape_stop'),
        think('The second voice is whispering. I cannot tell who it was.'),
        when(here('elena'), [think('In the morning Elena brings me coffee, and she does not say a word about it. But I look at her a little too long, and she smiles.')], [think('I look at all of them at breakfast. Nobody says a word about it. Somebody had an offer, and stayed.')]),
        fx(set('betrayal_stopped'), morale(10)),
        goto('c7_day'),
      ]),
      say('noah', 'Wait. Wait, wait. This antenna was used tonight. Not by me.', { emotion: 'afraid' }),
      say('noah', 'It is sending again right now. From the second microphone, next door. Somebody is talking to Blackridge.', { emotion: 'afraid', whisper: true }),
      sfx('static_burst'),
      when(caught('gabriel'), [
        say('noah', 'That is weird. There is no voice. Just a beep. Every ten seconds, since the minute we walked in here.', { emotion: 'worried' }),
      ], [
        say('noah', 'It is a whisper. I cannot tell who. Listen to the words, not the voice.', { emotion: 'worried' }),
        when(caught('adrian'), [say('radio', '...as we agreed. One seat. I keep my side, and you keep yours.', { whisper: true })]),
        when(caught('victor'), [say('radio', '...it is not for them. It is for the people behind the door. {name} will open it. You will not.', { whisper: true })]),
        when(caught('maya'), [say('radio', '...no. First you tell me where she is. Then you get your numbers.', { whisper: true })]),
        when(caught('ethan'), [say('radio', '...somewhere quiet, with a door that locks. That is all. I do not care about the rest of it.', { whisper: true })]),
      ]),
      say('noah', 'They have given four of the eight numbers. If Gabriel gets all of them, he knows where that signal comes from. Where we are going.', { emotion: 'desperate' }),
      think('I have time to reach one person. If I am wrong, I have just called a friend a traitor.'),
      choose({
        id: 'c7_watch', major: true, prompt: 'One of your people is talking to Gabriel Voss. Whose room do you run to?',
        stakes: ['You can reach only one of them in time.', 'If you are wrong, they will know what you thought of them.', 'The voice wanted something. Who wants that?'],
        options: [
          opt('adrian', 'Adrian.', { if: here('adrian'), steps: [when(caught('adrian'), [fx(set('betrayal_stopped'))], [act('adrian', { mark: 'door', emotion: 'cold' }), say('adrian', 'You ran all this way to accuse me. Of course. Everyone will believe it, too. That is the clever part.', { emotion: 'cold' }), fx(rel('adrian', { trust: -12, resentment: 10 }))])] }),
          opt('victor', 'Victor.', { if: here('victor'), steps: [when(caught('victor'), [fx(set('betrayal_stopped'))], [act('victor', { mark: 'door', emotion: 'tired' }), say('victor', 'Wrong door. Now you have lost a minute, and you have lost me.', { emotion: 'cold' }), fx(rel('victor', { trust: -14, resentment: 8 }))])] }),
          opt('maya', 'Maya.', { if: here('maya'), steps: [when(caught('maya'), [fx(set('betrayal_stopped'))], [act('maya', { mark: 'door', emotion: 'shock' }), say('maya', 'Me. You thought it was me. Okay. Good to know. Really, thank you.', { emotion: 'angry' }), fx(rel('maya', { trust: -16, resentment: 10 }))])] }),
          opt('ethan', 'Ethan.', { if: here('ethan'), steps: [when(caught('ethan'), [fx(set('betrayal_stopped'))], [act('ethan', { mark: 'door', emotion: 'angry' }), say('ethan', 'I was asleep. It is always me, right? Something is missing, wake up Ethan.', { emotion: 'angry' }), fx(rel('ethan', { trust: -16, resentment: 12 }), rel('claire', { trust: -6 }))])] }),
          opt('pockets', 'Nobody. I empty my own pockets.', { cost: 'If it is a person, you let them finish.', steps: [when(caught('gabriel'), [fx(set('betrayal_stopped'))], [think('Keys. A pen. A folded page. Nothing of mine is talking to anybody.'), fx(morale(-3))])] }),
          opt('trust', 'Nobody. I will not hunt my own people in the dark.', { cost: 'Whoever it is, they will finish.', fx: [rel('elena', { trust: 4 }), rel('daniel', { trust: -4 })], steps: [say('noah', 'That is really nice. That is a really nice way to lose.', { emotion: 'afraid' })] }),
        ],
      }),
      when(has('betrayal_stopped'), [goto('c7_caught')], [goto('c7_sold')]),
    ]),

    // ============================================================ 8A. CAUGHT
    scene('c7_caught', 'The second microphone', [
      when(EMPTY, [stage('haven_archive', { mood: 'empty', ambience: 'archive_hum', music: 'tension', view: 'console', cast: { noah: { mark: 'door', emotion: 'afraid' } } })],
        [stage('haven_archive', { mood: 'dim', ambience: 'archive_hum', music: 'tension', view: 'console', cast: { noah: { mark: 'door', emotion: 'afraid' } } })]),
      caughtScene('adrian', [
        say('adrian', 'You walk very quietly. I respect that.', { emotion: 'cold' }),
        you('Put the microphone down, Adrian.'),
        say('adrian', 'I sold everything I owned for one seat, {name}. I have not arrived yet.', { emotion: 'angry' }),
        when(is('adrian_deal', 'secret'), [say('adrian', 'You kept my secret at Ironhaven. I thought you understood. I honestly thought we were the same.', { emotion: 'sad' })]),
        when(knows('adrian_messages'), [you('"Deliver the passenger in 3A." Did you ever ask why they want him?'), say('adrian', 'No. I noticed that I did not ask. That is the part I do not like.', { emotion: 'tired' })]),
      ]),
      caughtScene('victor', [
        say('victor', 'I warned you twice. You were busy.', { emotion: 'cold' }),
        you('You gave him all of us.'),
        say('victor', 'I gave him numbers. There are people behind those doors. You will open the doors, because you are kind. Kind people open doors.', { emotion: 'tired' }),
        say('victor', 'Voss will keep them shut. He is a hard man. But when I speak, he listens.', { emotion: 'cold' }),
      ]),
      caughtScene('maya', [
        say('maya', 'Do not. Do not look at me like that.', { emotion: 'desperate' }),
        you('You hate him more than any of us.'),
        say('maya', 'He knows where Luz is. My sister. He said her name on the radio like he was reading a menu.', { emotion: 'sad' }),
        say('maya', 'You found papers about people like her. You hid them. I gave you so many chances to tell me. I counted those too.', { emotion: 'angry' }),
      ]),
      caughtScene('ethan', [
        when(has('ethan_tied'), [say('ethan', 'Go on. Tie my hands. You know how.', { emotion: 'angry' })], [say('ethan', 'Go on. Search my bag. You know how.', { emotion: 'angry' })]),
        you('Why him, Ethan? Why Gabriel?'),
        when(here('claire'), [say('ethan', 'He said there is a quiet room. With a lock. For Claire. She has not slept since our mum died, did you know that? Of course not.', { emotion: 'desperate' })], [say('ethan', 'He said there is a quiet room, with a lock. He asked me how I was. You know how long it is since anybody asked?', { emotion: 'desperate' })]),
        say('ethan', 'He was nice to me. That is all. It is really stupid. He was just nice.', { emotion: 'sad' }),
      ]),
      when(caught('gabriel'), [
        cut(
          { shot: { view: 'table', move: 'push' }, dur: 3, sfx: 'beep_ok', music: 'betrayal' },
          line({ on: 'noah', size: 'close', move: 'push' }, 'noah', 'It is your pass. The pass he gave you. It has been calling him for a day.', 'afraid'),
          { shot: { view: 'console', move: 'static' }, dur: 2.5, sfx: 'heartbeat' },
        ),
        think('He never lied about it. He said, "Keep this with you, {name}. Then I can always find you." I thought it was kindness.'),
        choose({ id: 'c7_pass', major: true, stakes: ['He is hours behind you, and he is patient.', 'He is the only one who knows what his list is really for.'], prompt: 'A thin white card. A green light, blinking. He thinks you belong to him.', options: [
          opt('break', 'Break it in half.', { cost: 'You will never know how close he was.', fx: [set('gabriel_follows', false), rel('noah', { trust: 5 })], steps: [sfx('metal_bang'), say('noah', 'Four numbers out of eight. He knows the direction. Not the place.', { emotion: 'relieved' })] }),
          opt('send', 'Tie it to something, and send it the wrong way.', { cost: 'It uses a battery. It may not fool him.', fx: [res('battery', -1), set('gabriel_follows', false), rel('noah', { respect: 6 })], steps: [say('noah', 'There is a weather balloon in the cupboard. Do not look at me like that. I check cupboards.', { emotion: 'warm' })] }),
          opt('keep', 'Leave it on. Let him come. I want to look at him.', { cost: 'He will bring people with guns.', fx: [set('gabriel_follows'), inc('gabriel_favor'), rel('noah', { trust: -8 })], steps: [say('noah', 'You want him to follow us? Is that a plan, or are you still his?', { emotion: 'afraid' })] }),
        ] }),
        goto('c7_day'),
      ]),
      sfx('footsteps_run'),
      when(all(here('daniel'), not(caught('daniel'))), [act('daniel', { mark: 'table', emotion: 'angry', run: true }), say('daniel', 'I heard it. All of it. This is your decision, but make it now.', { emotion: 'angry' })]),
      choose({
        id: 'c7_sentence', major: true, prompt: 'Four numbers were sent. Four were not. The person who sent them is waiting for you to speak.',
        stakes: ['Leave them here, and you lose a pair of hands.', 'Take them along, and you sit in a small plane with them.', 'Everybody will learn how you treat someone who was afraid.'],
        options: [
          opt('leave', 'You do not get back on the plane.', { cost: 'They stay at Haven Point. For good.', fx: [morale(-3), rel('daniel', { respect: 5 }), souls(-1)], steps: [
            when(caught('adrian'), [say('adrian', 'Then I have arrived. It is smaller than I imagined.', { emotion: 'tired' }), exit('adrian'), fx(status('adrian', 'left'))]),
            when(caught('victor'), [say('victor', 'Correct decision. Keep the doors shut. Please.', { emotion: 'tired' }), exit('victor'), fx(status('victor', 'left'))]),
            when(caught('maya'), [say('maya', 'Take the recorder. Someone should finish it. Not me, apparently.', { emotion: 'sad' }), exit('maya'), fx(status('maya', 'left'))]),
            when(caught('ethan'), [
              say('ethan', 'Yeah. I figured.', { emotion: 'cold' }), exit('ethan'), fx(status('ethan', 'left')),
              when(here('claire'), [
                act('claire', { mark: 'racks', emotion: 'shock' }), say('claire', 'Then you leave two of us. I said I would not lose him. You heard me say it.', { emotion: 'cold' }),
                fx(status('claire', 'left'), souls(-1)), exit('claire'),
              ]),
              when(promised('claire_ethan'), [fx(promise('claire_ethan', 'broken'))]),
            ]),
          ] }),
          opt('watch', 'You come with us. Somebody watches you, day and night.', { cost: 'Nobody will sleep near them.', fx: [morale(-2), rel('daniel', { trust: 3 })], steps: [
            when(caught('adrian'), [say('adrian', 'How civilised. I will take the window seat.', { emotion: 'cold' })]),
            when(caught('victor'), [say('victor', 'Fine. I sleep little.', { emotion: 'cold' })]),
            when(caught('maya'), [say('maya', 'So now I am the story. Great.', { emotion: 'cold' })]),
            when(caught('ethan'), [say('ethan', 'So the same as before. Fine.', { emotion: 'cold' })]),
          ] }),
          opt('forgive', 'You were afraid. So am I. Go and sleep.', { cost: 'Some people will think you are a fool.', fx: [rel('daniel', { trust: -4 }), rel('elena', { trust: 6 }), morale(2)], steps: [
            when(caught('adrian'), [say('adrian', 'I do not know what you want for that.', { emotion: 'suspicious' }), you('Nothing.'), say('adrian', 'That is much worse.', { emotion: 'tired' }), fx(rel('adrian', { trust: 20, loyalty: 30 }))]),
            when(caught('victor'), [say('victor', 'Hm.', { emotion: 'shock' }), think('He puts the microphone down with two hands, like something that could break.'), fx(rel('victor', { trust: 20, loyalty: 30 }))]),
            when(caught('maya'), [say('maya', 'You do not get to be nice now. I was all ready to be angry.', { emotion: 'sad' }), fx(rel('maya', { trust: 20, loyalty: 30 }))]),
            when(caught('ethan'), [say('ethan', 'That is it? You are not going to... okay. Okay.', { emotion: 'shock' }), fx(rel('ethan', { trust: 25, loyalty: 30 }), rel('claire', { trust: 10 }))]),
          ] }),
        ],
      }),
      goto('c7_day'),
    ]),

    // ============================================================ 8B. SOLD
    scene('c7_sold', 'Eight numbers', [
      when(EMPTY, [stage('haven_archive', { mood: 'alert', ambience: 'archive_hum', music: 'tension', view: 'console', cast: { noah: { mark: 'antenna_console', emotion: 'afraid' } } })],
        [stage('haven_archive', { mood: 'alert', ambience: 'archive_hum', music: 'tension', view: 'console', cast: { noah: { mark: 'antenna_console', emotion: 'afraid' } } })]),
      say('radio', 'Six. Three. Thank you. That is all eight.'),
      cut(
        { shot: { on: 'noah', size: 'extreme' }, dur: 2, sfx: 'radio_click', music: 'betrayal' },
        line({ view: 'console', move: 'push' }, 'radio', 'Now open the fuel valve, please. I would like them to stay a little longer.', 'neutral'),
        { shot: { view: 'racks', move: 'shake' }, dur: 2.5, sfx: 'alarm_base', flash: 'red', shake: 0.4 },
        line({ on: 'noah', size: 'close', move: 'handheld' }, 'noah', 'The fuel. They are emptying the plane!', 'afraid'),
      ),
      stage('haven_atrium', { mood: 'alert', ambience: 'bunker', music: 'chase', view: 'lift', cast: { noah: { mark: 'gate', emotion: 'afraid', pose: 'run' } } }),
      bring('daniel', 'lift', { emotion: 'desperate', run: true }), bring('marcus', 'center', { emotion: 'desperate', run: true }),
      when(EMPTY, [], [act('kessler', { mark: 'council_head', emotion: 'shock' }), say('kessler', 'The hangar doors are closing by themselves. This is not me. This is not my hand!', { emotion: 'afraid' })]),
      by('daniel', 'The pressure door is coming down! Somebody get under it!', 'desperate'),
      task({ kind: 'hold', id: 'c7_pressure', title: 'The pressure door', brief: 'If the door closes, nobody can reach the fuel valve. Hold it up until someone gets through.', level: 4, seconds: 20 }, [
        fx(res('fuel', -1), hp(-4)), sfx('valve'),
        think('My arms are shaking. Someone slides under. The valve screams, and stops. We lost a little. Not all of it.'),
      ], [
        fx(res('fuel', -2), hp(-10)), sfx('door_slam'),
        think('The door wins. When we finally reach the valve, the floor is wet, and it smells like the end of the journey.'),
      ]),
      mood('alert'), music('dread'),
      fx(set('gabriel_follows'), morale(-10)),
      say('noah', 'He has all eight. He knows where we are going. He will be right behind us.', { emotion: 'afraid' }),
      by('daniel', 'Who? Who was it?', 'angry', { shot: { on: 'daniel', size: 'close', move: 'orbit' } }),
      think('I look at every face. All of them are shocked. One of them is good at it.'),
      when(has('t.c7_lock'), [think('And I was busy, picking a lock and feeling clever.')]),
      fx(journal('One of us gave Gabriel Voss our destination. I do not know who.')),
      goto('c7_day'),
    ]),

    // ============================================================ 9A. THE DAY UNDER THE HILL (quiet)
    scene('c7_day', 'Forty metres of hill', [
      when(EMPTY, [stage('haven_atrium', { mood: 'empty', ambience: 'bunker', music: 'sorrow', view: 'garden', cast: { noah: { mark: 'balcony', emotion: 'tired', pose: 'sleep' } } })],
        [stage('haven_atrium', { mood: 'warm', ambience: 'bunker', music: 'sorrow', view: 'garden', cast: { noah: { mark: 'balcony', emotion: 'tired', pose: 'sleep' } } })]),
      narr('11:40 in the morning. Above us there is a hill. Above the hill there is the sun.'),
      when(has('betrayal_stopped'), [think('People sit close together today. They speak softly, as if the light could hear them.')], [think('Everyone has chosen a wall to sit against. Nobody has their back to anybody.')]),
      bring('elena', 'council_left', { emotion: 'tired' }), bring('marcus', 'gate', { emotion: 'tired' }), bring('sofia', 'clinic_door', { emotion: 'tired' }), bring('claire', 'garden', { emotion: 'sad' }), bring('ethan', 'residence', { pose: 'lean', emotion: 'tired' }), bring('amara', 'lift', { pose: 'lean', emotion: 'tired' }), bring('tessa', 'council_right', { emotion: 'tired' }),
      when(here('priya'), [act('priya', { mark: 'center', emotion: 'tired', pose: 'crouch' })], [bring('halloran', 'center', { emotion: 'tired', pose: 'crouch' })]),
      explore({
        id: 'c7_rest', objective: 'Nothing is on fire. Tonight we may all fly into something. Sit with someone.', from: 'center', leave: 'Close your eyes for an hour', actions: 3,
        spots: [spot('child_toy', 'An empty corner', [think('I sit down where nobody needs me. I sleep for forty minutes. I dream about a normal queue at a normal airport.')], { fx: [hp(8)] })],
        talks: [
          talk('elena', [
            say('elena', 'I ironed my uniform this morning. I do not know who it is for.', { emotion: 'tired' }),
            say('elena', 'For eleven years I said, "In the unlikely event of an emergency." It is a clever sentence. It makes you feel that it will not happen.', { emotion: 'sad' }),
            you('Do you still want to say it?'),
            say('elena', 'Tonight, yes. With the arms and everything. People should hear one normal thing.', { emotion: 'warm' }),
          ], { if: here('elena'), fx: [rel('elena', { trust: 6, loyalty: 10 })] }),
          talk('marcus', [
            say('marcus', 'Good ceiling, this. The man who poured it did not try to save money.', { emotion: 'neutral' }),
            when(has('marcus_past'), [say('marcus', 'At my building there was a crack. They told me it was only the paint. I wanted to go home, so I signed.', { emotion: 'pain' })], [say('marcus', 'I signed for a building once. I should have looked at it for one more hour.', { emotion: 'pain' })]),
            say('marcus', 'If something has to be held up tonight, ask me first. I do not sign things any more. I stand under them.', { emotion: 'tired' }),
          ], { if: here('marcus'), fx: [rel('marcus', { trust: 6, loyalty: 12 }), set('marcus_past')] }),
          talk('sofia', [
            say('sofia', 'Breathe in. Hold. Out. You are not well, but you are working. That is enough for today.', { emotion: 'neutral' }),
            say('sofia', 'When I left my job I wrote a very angry letter. I never sent it. I think about that letter more than I think about my marriage.', { emotion: 'sad' }),
            say('sofia', 'So if you find a thing that people should read, do not be polite about it. I was polite. Fourteen people were already dead.', { emotion: 'cold' }),
          ], { if: here('sofia'), fx: [rel('sofia', { trust: 6, loyalty: 8 })] }),
          talk('claire', [
            when(here('ethan'), [
              say('claire', 'He told me to stop saving my food for him. He said, "I am not your homework, Claire."', { emotion: 'sad' }),
              say('claire', 'He is right. But I have done this since he was nine. I do not know what I am when I am not doing it.', { emotion: 'tired' }),
            ], [
              say('claire', 'I still put half my bread to the side. Every time. Then I remember, and I do not know what to do with it.', { emotion: 'sad' }),
              say('claire', 'Do not say anything kind, please. I will fall over.', { emotion: 'pain' }),
            ]),
          ], { if: here('claire'), fx: [rel('claire', { trust: 6, loyalty: 8 })] }),
          talk('ethan', [
            say('ethan', 'Can I tell you a thing, and you do not make a face?', { emotion: 'suspicious' }),
            say('ethan', 'I was going to quit university. I had the email ready. Then the sun quit first.', { emotion: 'tired' }),
            say('ethan', 'I never knew what I was good at. This week I carried people. I was good at that. That is a horrible way to find out.', { emotion: 'sad' }),
          ], { if: here('ethan'), fx: [rel('ethan', { trust: 8, loyalty: 10 })] }),
          talk('amara', [
            say('amara', 'I still have the key. The door at Calder. I could throw it away. I hold it until it is warm, and I put it back.', { emotion: 'sad' }),
            when(promised('amara_pell'), [say('amara', 'I told them about Pell this morning. All of it. You waited until I could do it myself. Thank you for that.', { emotion: 'relieved' }), fx(promise('amara_pell', 'kept'), rel('amara', { loyalty: 10 }))], [
              say('amara', 'Six people were alive because I turned it. I say that to myself. It does not help. It is only true.', { emotion: 'tired' }),
            ]),
          ], { if: here('amara'), fx: [rel('amara', { trust: 6, loyalty: 8 })] }),
          talk('tessa', [
            say('tessa', 'Hello. Do you want half a chocolate? I have been eating it with my eyes since Thursday.', { emotion: 'warm' }),
            say('tessa', 'Nine minutes in the sun, and I am still here. So everyone looks at me like I am an answer. I was hanging up washing. That is all I did.', { emotion: 'tired' }),
            say('tessa', 'If somebody says tonight, "Send Tessa, she can take it"... please say no. I do not think it works twice.', { emotion: 'afraid' }),
          ], { if: here('tessa'), fx: [morale(3), evid('tessa_chart')] }),
          talk('priya', [
            say('priya', 'If I say that the engines have nine good hours left, will you go to sleep?', { emotion: 'tired' }),
            you('Is it true?'),
            say('priya', 'It is a number. You looked like you needed a number.', { emotion: 'warm' }),
          ], { if: here('priya'), fx: [hp(4), morale(2)] }),
        ],
      }),
      narr('17:55. Somewhere above the hill, it is getting dark again.'),
      goto('c7_wren'),
    ]),

    // ============================================================ 9B. WALTER
    scene('c7_wren', 'The man who drew the door', [
      when(EMPTY, [stage('haven_archive', { mood: 'empty', ambience: 'archive_hum', music: 'none', view: 'lightbox', cast: {} })], [stage('haven_archive', { mood: 'dim', ambience: 'archive_hum', music: 'none', view: 'lightbox', cast: {} })]),
      when(here('walter'), [
        act('walter', { mark: 'lightbox', emotion: 'sad' }),
        think('Someone is in the archive before me. He is standing at the light wall, with one finger on the drawing of a door.'),
        when(has('c7_solved'), [
          say('walter', 'You have read it, then. I can tell by how you stand.', { emotion: 'sad' }),
          you('Good evening, Dr. Wren.'),
          say('walter', 'Oh. Nobody has said that name kindly for four years.', { emotion: 'shock', shot: { on: 'walter', size: 'extreme', move: 'push' } }),
        ], [
          say('walter', 'It is a good drawing. The hinge was the difficult part.', { emotion: 'tired' }),
          think('He is not reading it. He is remembering it.'),
          you('Walter. How do you know that?'),
          say('walter', 'Walter is my middle name. Finch was my wife\'s. I did not steal them, you understand. I only hid inside them.', { emotion: 'sad', shot: { on: 'walter', size: 'close', move: 'push' } }),
          say('walter', 'My name is Aldous Wren. I think you were looking for me in that drawer last night.', { emotion: 'sad' }),
          fx(evid('walter_identity')),
        ]),
        music('sorrow'),
        say('walter', 'They came to me and said, something is wrong with the light. Save what you can. So I made a door.', { emotion: 'tired' }),
        say('walter', 'Then they asked me for a list. I wrote the first page myself. I wrote it quickly. That is the part I cannot forgive.', { emotion: 'pain' }),
        say('walter', 'My daughter read it. She said, "Papa, where are the others?" I said there were not enough beds. She never called me Papa again.', { emotion: 'sad' }),
        when(here('tessa'), [say('walter', 'And that funny girl in 19A. My people followed her for a year. She offered me half her chocolate.', { emotion: 'pain' })]),
        when(holds('walter_letter'), [say('walter', 'You still have my letter. Keep it. I am braver on paper.', { emotion: 'warm' })], [
          say('walter', 'Take this. It is for her. In case you arrive and I do not.', { emotion: 'warm' }), fx(item('walter_letter')),
        ]),
        choose({
          id: 'c7_walter', major: true, prompt: 'He started the list that put you on that plane as decoration. He also holds the door for everyone.',
          stakes: ['Upstairs, people trust Walter Finch.', 'Some of them lost everyone because of Aldous Wren.', 'He is the only one alive who understands the Meridian doors.'],
          options: [
            opt('expose', 'Come upstairs. You are going to tell them. Now.', { cost: 'Some of them may not want him on the plane.', fx: [set('walter_known', 'exposed'), inc('shared_evidence'), rel('maya', { trust: 10 }), rel('daniel', { trust: 4 })], steps: [
              say('walter', 'Yes. Yes, of course. May I do up my collar first?', { emotion: 'afraid' }),
              narr('He tells them standing up. It takes four minutes. Nobody shouts. That is worse.'),
              when(here('sofia'), [act('sofia', { mark: 'table', emotion: 'angry' }), say('sofia', 'I wrote reports about burned people. I thought nobody read them. You read them. You read them all.', { emotion: 'angry' })]),
              when(here('claire'), [act('claire', { mark: 'racks', emotion: 'cold' }), say('claire', 'He sang to a crying child on the first night. I do not know what to do with that.', { emotion: 'sad' })]),
              fx(morale(-4)),
            ] }),
            opt('protect', 'Nobody needs to know. Go to sleep, Walter.', { cost: 'If they find out, they will ask what else you hid.', fx: [set('walter_known', 'protected'), inc('hid_evidence')], steps: [
              say('walter', 'That is kind. I do not think I have earned kind.', { emotion: 'sad' }),
              you('No. You have not.'),
            ] }),
            opt('deal', 'I keep your secret. You give me everything you know about the doors.', { cost: 'Then you are using him, exactly as they did.', fx: [set('walter_known', 'deal'), inc('hid_evidence'), set('door_plan', 'code'), evid('east_doors')], steps: [
              say('walter', 'Ah. Business. I had forgotten what that sounded like.', { emotion: 'cold' }),
              say('walter', 'The motor has a founder\'s code. It does half the work, if the ice allows it. The other half is always a human being. I insisted on that.', { emotion: 'tired' }),
            ] }),
            opt('private', 'I will not say it for you. Tell your daughter first. Then tell them.', { cost: 'You are trusting a man who hides things.', fx: [set('walter_known', 'private'), promise('walter_call')], steps: [
              say('walter', 'And if she does not want to hear it?', { emotion: 'afraid' }),
              you('Then she can say that to your face.'),
              say('walter', 'You would have been a very good teacher. Or a very bad one.', { emotion: 'warm' }),
            ] }),
          ],
        }),
        when(knows('east_doors'), [
          you('Why is the wheel on the outside?'),
          say('walter', 'So that nobody inside could ever shut out the last person. The one outside decides when it closes. I thought that was beautiful.', { emotion: 'sad' }),
          say('walter', 'I never asked where that person goes afterwards.', { emotion: 'pain', shot: { on: 'walter', size: 'extreme' } }),
        ]),
      ], [
        // Walter did not come this far
        act('noah', { mark: 'lightbox', emotion: 'sad' }),
        say('noah', 'Seat 3A. Aldous Wren. He started all of this. And he held my coat in the storm.', { emotion: 'sad' }),
        fx(evid('walter_identity')),
        when(holds('walter_letter'), [think('His letter is still in my pocket. "For my daughter." Now I know which daughter. Dr. Iris Wren. The Meridian.')], [
          say('noah', 'There is an envelope in his file. He sent it years ago, and they never delivered it. "For my daughter Iris."', { emotion: 'sad' }), fx(item('walter_letter')),
        ]),
        when(statusIs('walter', 'dead'), [think('He died as Walter Finch, a retired teacher. Everyone cried for a retired teacher.')], [think('We lost him as Walter Finch, a retired teacher. That is who they miss.')]),
        choose({ id: 'c7_walter_gone', prompt: 'He is not here to explain it. You are the only one who can.', options: [
          opt('tell', 'Tell the others who he was.', { fx: [set('walter_known', 'exposed'), inc('shared_evidence'), rel('maya', { trust: 8 }), morale(-5)], steps: [say('noah', 'Can I still miss him? Is that allowed?', { emotion: 'sad' }), you('I think so.')] }),
          opt('keep', 'Let them keep Walter Finch.', { fx: [set('walter_known', 'protected'), inc('hid_evidence')], steps: [say('noah', 'Okay. I never saw this page. I am a terrible liar, though. You should know that.', { emotion: 'worried' })] }),
        ] }),
        fx(evid('east_doors')),
        say('noah', 'His drawing says the wheel is outside. Who puts the handle on the outside?', { emotion: 'worried' }),
      ]),
      when(all(is('door_plan', 'none'), knows('east_doors')), [fx(set('door_plan', 'wheel'))]),
      goto('c7_signal'),
    ]),

    // ============================================================ 10. THE SIGNAL
    scene('c7_signal', 'The voice in the north', [
      when(EMPTY, [stage('haven_archive', { mood: 'empty', ambience: 'archive_hum', music: 'mystery', view: 'console', cast: { noah: { mark: 'antenna_console', emotion: 'worried', pose: 'radio' } } })],
        [stage('haven_archive', { mood: 'dim', ambience: 'archive_hum', music: 'mystery', view: 'console', cast: { noah: { mark: 'antenna_console', emotion: 'worried', pose: 'radio' } } })]),
      bring('walter', 'lightbox', { emotion: 'tired' }), bring('daniel', 'door', { emotion: 'worried' }), bring('maya', 'racks', { emotion: 'suspicious' }), bring('sofia', 'table'),
      say('noah', 'Okay. So. The numbers are a place. Under the numbers there is a person. She is very quiet. Help me hold her.', { emotion: 'worried' }),
      task({ kind: 'radio', id: 'c7_tune', title: 'The voice under the numbers', brief: 'The signal comes and goes like breathing. Move slowly, and stay on it.', level: 3, seconds: 60, message: 'If anyone is still alive, do not let them open the eastern doors.' }, [
        fx(morale(4)), say('noah', 'Got her. Got her. Do not breathe.', { emotion: 'shock', whisper: true }),
        when(any(evidenceCount(12), has('c7_tape')), [when(not(knows('west_log')), [
          say('noah', 'There is something else under her. Really far west. It is old. "Halcyon." It says... that cannot be right.', { emotion: 'shock' }),
          say('radio', 'Day 4. We stood in the sun for eleven minutes. Nobody died.'),
          say('noah', 'It is gone. Did we both hear that?', { emotion: 'afraid' }),
          fx(evid('west_log')),
        ])]),
      ], [
        fx(res('battery', -1)), say('noah', 'She keeps slipping away. I will put our last good battery on it. There. There!', { emotion: 'desperate' }),
      ]),
      cut(
        { shot: { view: 'console', move: 'push' }, dur: 3, sfx: 'static_burst', music: 'none' },
        { shot: { on: 'noah', size: 'extreme' }, dur: 2.2 },
        line({ view: 'wide', move: 'push' }, 'iris', 'If anyone is still alive, do not let them open the eastern doors.', 'desperate'),
        { shot: { view: 'lightbox', move: 'push' }, dur: 3.2, sfx: 'static_burst', music: 'dread' },
        line({ view: 'console', move: 'static' }, 'iris', 'If anyone is still alive, do not let them open the eastern doors.', 'desperate'),
      ),
      fx(evid('iris_message')),
      when(here('walter'), [
        act('walter', { emotion: 'shock', pose: 'reach' }),
        say('walter', 'That is my daughter.', { emotion: 'shock', shot: { on: 'walter', size: 'extreme', move: 'push' } }),
        when(is('walter_known', 'exposed'), [by('maya', 'Then she can tell us what you did next.', 'cold')], [when(any(is('walter_known', 'protected'), is('walter_known', 'deal')), [by('maya', 'Your daughter. The one who never picks up. She runs a secret shelter. Walter?', 'suspicious'), say('walter', 'She was always very good with doors.', { emotion: 'afraid' }), think('He looks at me. I look at the floor.')])]),
      ], [say('noah', 'Iris Wren. That is his daughter. He called her every night, and she was busy doing this.', { emotion: 'sad' })]),
      by('sofia', '"Do not let them open the doors." Who is "them"?', 'suspicious'),
      by('daniel', 'We are "them".', 'worried', { shot: { on: 'daniel', size: 'close', move: 'push' } }),
      when(EMPTY, [
        say('noah', 'Haven Point is dead in half a year, even for us. She is on a loop, so maybe she is dead already. But that place has power.', { emotion: 'worried' }),
      ], [
        act('kessler', { mark: 'vault', emotion: 'tired' }),
        say('kessler', 'You broke into my archive. I was going to be angry. Then I heard her.', { emotion: 'tired' }),
        say('kessler', 'I have eleven days of air. The Meridian was built with air for years. If it is still alive, I must know. If it is not, I must also know.', { emotion: 'desperate' }),
        when(is('d.c7_places', 'fuel'), [say('kessler', 'You asked me for fuel and not for beds. I thought it was cold. Now I think you knew.', { emotion: 'warm' })]),
        when(promised('miriam_medicine'), [choose({ id: 'c7_medicine', prompt: 'You still owe Miriam medicine for Saint Oran. Kessler has a truck that goes south tonight.', options: [
          opt('send', 'Give Kessler medicine for Saint Oran.', { need: resIs('medicine', '>=', 1), lockedText: 'We have no medicine left to give.', tag: 'promise', cost: 'We fly north with less.', fx: [res('medicine', -1), promise('miriam_medicine', 'kept'), rel('sofia', { trust: 5 })], steps: [say('kessler', 'For a child I will never meet. Yes. I can do that.', { emotion: 'warm' })] }),
          opt('keep', 'Not now. We need it more.', { fx: [promise('miriam_medicine', 'broken')], steps: [think('Lila is eight. I say the number to myself, and then I put the box back in my bag.')] }),
        ] })]),
      ]),
      cut(
        { shot: { view: 'racks', move: 'pan_left' }, dur: 3.5, sfx: 'metal_creak' },
        line({ on: 'noah', size: 'medium', move: 'pull' }, 'noah', 'So the safest place we ever found is a waiting room.', 'tired'),
        { shot: { view: 'wide', move: 'crane_up' }, dur: 4, sfx: 'static_burst' },
        line({ view: 'console', move: 'push' }, 'iris', 'If anyone is still alive.', 'desperate', { dur: 4, flash: 'black' }),
      ),
      fx(journal('A voice in the north says: do not let them open the eastern doors. Tonight we fly toward her.'), objective('meridian', 'Reach The Meridian before sunrise')),
      chapterEnd(),
    ]),

    // ============================================================ THE EMPTY HAVEN (chapter 7)
    scene('c7_end_empty', 'The Empty Haven', emptyHaven('noah')),
  ],
});

/** Shared by chapters 7 and 8: the group stays in the empty shelter for good. */
export function emptyHaven(host: 'noah'): Step[] {
  const inside = (who: CharId, text: string): Step => when(here(who), [narr(text)]);
  return [
    stage('haven_atrium', { mood: 'empty', ambience: 'bunker', music: 'none', view: 'lift', cast: { [host]: { mark: 'lift', emotion: 'sad' } } }),
    sfx('switch'),
    cut(
      { shot: { on: host, size: 'close', move: 'push' }, dur: 3, sfx: 'power_down' },
      { shot: { view: 'lift', move: 'static' }, dur: 4, sfx: 'door_heavy' },
      line({ view: 'wide', move: 'crane_up' }, 'pa', 'Welcome to Haven Point. You are safe now.', 'neutral', { music: 'sorrow', dur: 5 }),
      { shot: { view: 'council', move: 'pan_right' }, dur: 4 },
      { shot: { view: 'garden', move: 'push' }, dur: 4, sfx: 'lock_click' },
      { shot: { view: 'balcony', move: 'pull' }, dur: 4.5 },
    ),
    say('noah', 'It is off. I have never turned off a voice before. I mean, a real one.', { emotion: 'sad' }),
    you('It was only numbers.'),
    say('noah', 'Yeah. Sure.', { emotion: 'sad' }),
    narr('Day 1. We each chose a bed. They were still made. They were all cold.'),
    inside('claire', 'Day 9. Claire laughed at something. The whole room stopped to listen to it.'),
    inside('marcus', 'Day 15. Marcus welded the lift shut from the inside. He checked it three times. Then he sat down beside it for an hour.'),
    inside('walter', 'Every evening Walter stood by the lift and called his daughter. He knew exactly where she was. He never told us. I never asked.'),
    inside('maya', 'Maya wrote everything down for the first month. Then she asked me who was going to read it.'),
    when(has('jonah_found'), [narr('Lila had drawn us one extra person beside the plane. I kept looking for one here.')]),
    narr('One hundred and fifty-four people left these beds because someone told them to be afraid of us. We never learned if they arrived.'),
    inside('daniel', 'Day 31. Daniel put on his coat and stood under the closed lift. He said, "Someone is still calling, and we know it." Then he took the coat off.'),
    narr('Day 40. I went to the archive alone and turned the radio on. I wanted to say that we were sorry.'),
    narr('There was no voice. There were no numbers. There was nothing at all.'),
    cut(
      { shot: { view: 'council', move: 'pull' }, dur: 4, sfx: 'static_burst', music: 'none' },
      line({ view: 'lift', move: 'static' }, 'pa', 'Welcome to Haven Point.', 'neutral', { dur: 4 }),
      { shot: { view: 'wide', move: 'crane_up' }, dur: 5, sfx: 'power_down', flash: 'black' },
    ),
    think('The lights are still on. We are warm. We are alive. We have stopped asking who the lights are for.'),
    fx(journal('We stayed at Haven Point and turned off the radio.')),
    when(promised('daniel_noone'), [fx(promise('daniel_noone', 'broken'))]), when(promised('walter_call'), [fx(promise('walter_call', 'broken'))]), when(promised('maya_truth'), [fx(promise('maya_truth', 'broken'))]), when(promised('miriam_medicine'), [fx(promise('miriam_medicine', 'broken'))]),
    ending('empty_haven'),
  ];
}
void relIs; void moraleIs; void flash; void shake;
