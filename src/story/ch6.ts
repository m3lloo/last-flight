// Chapter 6 - THE FALSE PROMISE. Night 4, Blackridge Military Airfield.
import { chapter, scene, title, stage, cut, say, you, think, narr, choose, opt, explore, spot, talk, task, ration, when, fx, goto, chapterEnd, sfx, music, mood, shake, act, exit, wait, rel, set, inc, evid, item, loseItem, hp, morale, souls, status, promise, journal, objective, done, res, has, is, count, trusts, resIs, hpIs, here, knows, holds, promised, bg, not, all, any, die } from '../engine/dsl';
import type { Cond, Step } from '../engine/types';
import type { CharId, Emotion } from './catalog';
import { rest } from './rest';

// ------------------------------------------------------------------ helpers
const place = (who: CharId, mark: string, o: { pose?: Extract<Step, { t: 'act' }>['pose']; emotion?: Emotion } = {}): Step => when(here(who), [act(who, { mark, ...o })]);
const lost = (who: string): Cond => is('oran_lost', who);
/** Elena wears a white bracelet, unless the player bought her a blue one. */
const elenaOnBus: Cond = all(here('elena'), not(is('c6_safe', 'elena')));

/** What the bus takes away when the player ran somewhere else. Daniel always goes. He cannot always win. */
const BUS_WITHOUT_YOU: Step[] = [
  when(has('took_place'), [
    say('daniel', 'I am already on their bus. You put me there. So I will use it.', { emotion: 'cold', to: 'you' }),
    fx(set('c6_bus_lost', 'daniel'), status('daniel', 'left', 'Drove the Blackridge bus away so the others could run.'), souls(-1), rel('daniel', { trust: -10 })),
  ], [
    say('daniel', 'Then I go to the bus. Listen to me. Do not wait for me.', { emotion: 'worried', to: 'you' }),
    when(elenaOnBus, [fx(set('c6_bus_lost', 'elena'), status('elena', 'left', 'Stayed on the Blackridge bus with the white bracelets.'), souls(-1))], [fx(set('c6_bus_lost', 'others'))]),
  ]),
  fx(souls(-4)),
];

export const ch6 = chapter({
  n: 6, title: 'THE FALSE PROMISE', place: 'Blackridge Military Airfield', time: 'Night 4, 22:15', start: 'c6_message',
  blurb: 'A voice on the radio says we are saved. A polite man has a list.',
  scenes: [
    // ================================================================ 1
    scene('c6_message', 'The man with the tie', [
      title(6, 'THE FALSE PROMISE', 'Blackridge Military Airfield', 'Night 4, 22:15'),
      when(resIs('fuel', '>=', 2), [fx(res('fuel', -2))], [fx(res('fuel', -2), set('c6_fumes'))]),
      stage('flightdeck', { mood: 'night', ambience: 'flightdeck', music: 'unease', view: 'wide', cast: { halloran: { mark: 'left_seat', emotion: 'tired' }, priya: { mark: 'right_seat', emotion: 'tired' }, noah: { mark: 'jump_seat', pose: 'radio', emotion: 'worried' }, maya: { mark: 'doorway', emotion: 'suspicious' } } }),
      say('noah', 'There is a voice. No, wait. There WAS a voice. Do not move. Nobody move.', { emotion: 'worried', shot: { on: 'noah', size: 'medium', move: 'push' } }),
      task({ kind: 'radio', id: 'c6_tune', title: 'A voice in the dark', brief: 'Somebody is speaking on the emergency channel. Hold the signal still.', level: 3, seconds: 35, message: 'All remaining civilian aircraft should proceed to Blackridge. Evacuation operations are active. Repeat: evacuation operations are active.' },
        [say('noah', 'It repeats every ninety seconds. Listen to the end. He coughs. The same cough, every time.', { emotion: 'suspicious' }), say('maya', 'So it is a recording.', { emotion: 'cold' })],
        [say('radio', '...to Blackridge. Evacuation operations... active. Repeat... active...'), say('noah', 'That is a real base. That is a real person. I think. I think so.', { emotion: 'relieved' })]),
      when(is('confession', 'victor'), [think('Blackridge. Victor said it on the bench, before any radio did.')], [when(not(has('victor_ignored')), [think('Victor told me what to do when this happens. "Ask who pays for the lights."')])]),
      when(has('c6_fumes'), [say('priya', 'It does not matter what it is. The tanks are empty. We land there, or we fall there.', { emotion: 'afraid' })],
        [say('priya', 'We have fuel for one landing. Not for a landing and a second idea.', { emotion: 'worried' })]),
      when(has('crew_tired'), [say('halloran', 'I closed my eyes over the coast. Priya hit me. I would like that on the record.', { emotion: 'tired' })]),
      stage('cabin', { mood: 'evening', ambience: 'cabin', music: 'hope', view: 'wide_back', cast: { passenger1: { mark: 'aisle_mid', pose: 'reach', emotion: 'warm' }, daniel: { mark: 'aisle_front', emotion: 'tired' }, maya: 'seat_7c', victor: { mark: 'seat_7d', emotion: 'cold' }, adrian: 'seat_3c', sofia: { mark: 'seat_19c', emotion: 'tired' }, noah: 'aisle_back' } }),
      place('elena', 'galley', { emotion: 'worried' }), place('walter', 'seat_3a', { emotion: 'tired' }), place('claire', 'seat_14c', { emotion: 'warm' }), place('ethan', 'seat_14d', { emotion: 'tired' }), place('tessa', 'seat_19a', { emotion: 'worried' }), place('marcus', 'rear_galley'), place('jonah', 'seat_22c', { emotion: 'afraid' }), place('amara', 'seat_14b', { emotion: 'tired' }),
      think('They heard it through the door. The news goes down the aisle faster than I can walk.'),
      say('passenger1', 'My brother is a soldier. He could be there. He could really be there.', { emotion: 'warm', shot: { on: 'passenger1', size: 'medium' } }),
      think('He takes a tie out of his bag. He puts it on. His hands are shaking.'),
      say('passenger1', 'I want to look like somebody.', { emotion: 'worried', shot: { on: 'passenger1', size: 'close', move: 'push' } }),
      when(lost('ethan'), [say('claire', 'A hospital. A real one. If it had been one day earlier.', { emotion: 'sad' })], [when(here('claire'), [say('claire', 'Beds. Ethan, they might have real beds.', { emotion: 'warm' })], [say('ethan', 'Claire would have cleaned my face for this.', { emotion: 'sad' })])]),
      when(here('jonah'), [say('jonah', 'I am not getting off here. Please. Put me back in the hold.', { emotion: 'afraid', whisper: true, to: 'you' })]),
      say('daniel', 'I want it to be true. I want it so much that I do not trust myself.', { emotion: 'tired', to: 'you' }),
      choose({
        id: 'c6_tell', prompt: 'Twenty people stop talking and look at you. You heard the message. They want to know what it means.', major: true,
        stakes: ['Some of these people have nothing left except this.', 'If it is a trap, they will need to run.'],
        options: [
          opt('hope', '"It is a real base. Help is there."', { cost: 'If you are wrong, they will not run when you shout.', fx: [morale(12), set('c6_hopeful'), rel('maya', { trust: -5 }), rel('elena', { trust: 3 })], steps: [sfx('crowd_murmur'), think('Someone starts to cry. Someone else laughs. The man with the tie shakes my hand twice.')] }),
          opt('doubt', '"It may be a recording. Be ready for anything."', { cost: 'You take away the last good thing they have.', fx: [morale(-8), rel('maya', { trust: 6 }), rel('victor', { trust: 5 }), set('c6_warned')], steps: [say('passenger1', 'Why would you say that? Why would you say that to us?', { emotion: 'angry' }), think('He does not take the tie off.')] }),
          opt('plan', '"We walk in together. We stay close to the plane."', { cost: 'They will hear that you are afraid.', fx: [morale(-2), inc('led_group'), rel('daniel', { trust: 5 }), set('c6_warned')], steps: [say('daniel', 'You heard {them}. Nobody goes to the toilet alone.', { emotion: 'neutral' })] }),
        ],
      }),
      goto('c6_hide'),
    ]),

    // ================================================================ 2
    scene('c6_hide', 'Ten minutes', [
      say('maya', 'Ten minutes. If they search us, what do we not want them to find?', { emotion: 'worried', shot: { on: 'maya', size: 'medium' } }),
      choose({
        id: 'c6_hidden', prompt: 'There is time to hide one thing well.', options: [
          opt('seat', 'Change the seat list. Walter never sat in 3A.', { if: here('walter'), need: any(knows('ronan_ledger'), knows('pell_story'), knows('elena_order'), knows('adrian_messages'), has('jonah_found')), lockedText: 'You do not know who they are looking for.', tag: 'evidence', cost: 'He becomes an old man with no value to them.', fx: [set('c6_walter_hidden')],
            steps: [say('walter', 'You are hiding me. That is very kind. May I ask what you know?', { emotion: 'worried' }), you('Only that everyone asks about your seat.'), say('walter', 'Ah.', { emotion: 'afraid', shot: { on: 'walter', size: 'extreme' } })] }),
          opt('tessa', 'Cover Tessa\'s arms. She was never in the sun.', { if: here('tessa'), cost: 'Sofia will have to lie for her.', fx: [set('c6_tessa_hidden'), rel('sofia', { respect: 4 })],
            steps: [say('tessa', 'If they ask, I fell asleep on a radiator. Twice.', { emotion: 'afraid' }), say('sofia', 'I will say it. I am a bad liar. I will say it fast.', { emotion: 'worried' })] }),
          opt('radio', 'Noah\'s little radio, inside a first aid box.', { cost: 'If they open the box, he pays for it.', fx: [item('handheld_radio'), rel('noah', { trust: 7 }), set('c6_radio')],
            steps: [say('noah', 'Okay. Okay. If I sweat, I always sweat. That is normal for me.', { emotion: 'afraid' })] }),
          opt('nothing', 'Nothing. If we look honest, we may be treated that way.', { fx: [rel('daniel', { trust: 3 }), rel('victor', { respect: -5 }), inc('gabriel_favor')], steps: [say('victor', 'That is not how lists work.', { emotion: 'cold' })] }),
        ],
      }),
      when(has('c6_fumes'), [
        stage('flightdeck', { mood: 'alert', ambience: 'flightdeck', music: 'tension', view: 'windscreen', cast: { halloran: { mark: 'left_seat', emotion: 'cold' }, priya: { mark: 'right_seat', emotion: 'afraid' } } }),
        sfx('engine_fail'), say('priya', 'Left engine is gone. Right engine is thinking about it.', { emotion: 'afraid' }), sfx('alarm_cockpit'), shake(0.9), say('halloran', 'I can see the lights. Hold on to something you like.', { emotion: 'cold' }),
        fx(hp(-12), morale(-8), inc('crew_tired')),
      ]),
      stage('ridge_field', { mood: 'floodlit', ambience: 'airfield', music: 'unease', view: 'wide', cast: { gabriel: { mark: 'checkpoint', emotion: 'warm' }, guard: { mark: 'floodlight', emotion: 'cold' }, guard2: { mark: 'fence', emotion: 'cold' }, daniel: { mark: 'jeep', emotion: 'worried' }, maya: 'jeep', adrian: 'queue_a', sofia: 'queue_a', victor: { mark: 'queue_b', emotion: 'cold' }, passenger1: { mark: 'queue_a', emotion: 'warm' } } }),
      place('walter', 'queue_b', { emotion: 'worried' }), place('elena', 'queue_a', { emotion: 'worried' }),
      cut(
        { shot: { view: 'wide', move: 'crane_down' }, dur: 4, sfx: 'touchdown' },
        { shot: { view: 'tower', move: 'static' }, dur: 2.6, sfx: 'switch', flash: 'white' },
        { shot: { view: 'queue', move: 'pan_right' }, dur: 4.4, sfx: 'crowd_murmur' },
        { shot: { on: 'gabriel', size: 'medium', move: 'push' }, dur: 4.6, music: 'none', sub: { who: 'gabriel', text: 'Welcome. You are safe now. You must be {name}.', emotion: 'warm' } },
      ),
      say('gabriel', 'Gabriel Voss. I run the list here, {name}. And the kitchen.', { emotion: 'warm' }),
      when(has('jonah_found'), [think('Jonah said it at the lighthouse. "A very polite man. He used my name in every sentence."')], [when(knows('pell_story'), [think('Pell heard a man on the telephone at Calder. Slow. Polite. I think I hear him now.')])]),
      say('gabriel', 'Two small things. Phones and radios go in this box. Then everyone answers a few questions.', { emotion: 'neutral' }),
      when(has('c6_radio'), [think('A guard shakes the first aid box. Noah starts to sweat. The guard gives it back.')]),
      say('gabriel', 'Mr. Vale. You look tired.', { emotion: 'neutral' }), say('adrian', 'Good evening, Gabriel.', { emotion: 'cold', shot: { two: ['adrian', 'gabriel'] } }), think('Nobody has introduced them.'),
      goto('c6_seat'),
    ]),

    // ================================================================ 3
    scene('c6_seat', 'Which of you is 3A?', [
      say('gabriel', 'One more thing, {name}. Which of you sat in 3A?', { emotion: 'warm', shot: { on: 'gabriel', size: 'close', move: 'push' } }),
      when(here('walter'), [
        choose({
          id: 'c6_3a', prompt: 'He asks it like a waiter. Walter is standing two steps behind you.', options: [
            opt('point', '"Walter did. He needs a chair and something warm."', { fx: [inc('gabriel_favor')], steps: [say('gabriel', 'Mr. Finch. Please. I have a warm room, and real tea.', { emotion: 'warm' }), say('walter', 'You should not trouble yourself for me.', { emotion: 'afraid' }), think('Two guards walk him inside. One of them carries his hat like glass.')] }),
            opt('empty', '"Nobody. The seat was empty."', { tag: 'lie', cost: 'He is looking at a list while he asks.', steps: [
              when(has('c6_walter_hidden'), [say('gabriel', 'So it was. How strange. Then this gentleman is just... a gentleman.', { emotion: 'suspicious' }), think('He writes one short word. Walter gets a white paper bracelet.')],
                [say('gabriel', 'It was not empty at Vesper, {name}. Let us not begin like this.', { emotion: 'cold' }), say('walter', 'I believe you mean me. It is all right.', { emotion: 'sad' }), fx(inc('gabriel_favor', -1), rel('adrian', { respect: -2 }))]) ] }),
            opt('why', '"Why do you want to know?"', { fx: [rel('maya', { respect: 5 })], steps: [say('gabriel', 'Because somebody loves him, {name}. And she asked me to look after him.', { emotion: 'neutral', shot: { on: 'gabriel', size: 'extreme' } }), say('walter', 'She?', { emotion: 'shock' }), think('Walter follows him inside. He would have followed that word anywhere.')] }),
          ],
        }),
      ], [
        say('daniel', 'He is dead. Yesterday, at Saint Oran.', { emotion: 'tired' }), music('none'),
        think('The pen stops. It is the first time his face does something by itself.'),
        say('gabriel', 'Dead. How?', { emotion: 'shock', shot: { on: 'gabriel', size: 'extreme' } }), you('He carried a child out of the sun.'),
        say('gabriel', 'Yes. Yes, he would.', { emotion: 'sad' }), think('He said it like somebody who knew him. He was asking about a seat number.'),
      ]),
      fx(objective('c6_truth', 'Find out what Blackridge really is')),
      explore({
        id: 'c6_yard', objective: 'The queue moves slowly. You can look around before your turn.', from: 'queue_a', leave: 'Go to the desk', actions: 3,
        spots: [
          spot('fence', 'The people at the fence', [
            think('Hundreds of people outside the wire. They are quiet. That is what scares me.'),
            say('passenger2', 'Are they still taking people? They told us tomorrow. They told us that yesterday.', { emotion: 'desperate' }),
            think('She pushes a wedding ring through the wire. "For a blanket." I give her my gloves. I do not take the ring.'), fx(rel('daniel', { trust: 3 })),
          ]),
          spot('noticeboard', 'The notice board', [think('"BUS TO THE SECOND SITE. Every half hour. One small bag."'), think('I read it three times. It does not say where the second site is.'), fx(set('c6_clue_board'))]),
          spot('bus', 'The parked bus', [think('The engine is still hot. It has just come back.'), think('The seats are empty. The small bags are not. Thirty bags, and nobody came to get them.'), fx(set('c6_clue_bags'))]),
          spot('jeep', 'The map in the jeep', [think('The next town is seventy kilometres away. Somebody has drawn a circle on a stone quarry. Four kilometres.'), fx(set('c6_clue_map'), res('battery', 1))]),
          spot('tower_ladder', 'The young guard on the ladder', [
            say('guard', 'You should not stand here. But, sorry. Do you have a cigarette?', { emotion: 'tired', shot: { on: 'guard', size: 'medium' } }), you('No. What is your name?'),
            say('guard', 'Milo. I made bread before this. I have a blue bracelet. My mother has a white one.', { emotion: 'worried' }), say('guard', 'They say the second site is nice.', { emotion: 'sad', shot: { on: 'guard', size: 'close' } }), fx(set('c6_milo')),
          ]),
        ],
        talks: [
          talk('passenger1', [
            say('passenger1', 'How is the tie?', { emotion: 'worried' }), you('It is straight.'),
            say('passenger1', 'They ask what you can do. I sell carpets. I should have said something else. What else could I say?', { emotion: 'afraid' }),
          ], { label: 'Talk to the man with the tie' }),
        ],
      }),
      goto('c6_desk'),
    ]),

    // ================================================================ 4
    scene('c6_desk', 'Blue and white', [
      stage('ridge_hall', { mood: 'clean', ambience: 'sterile_hall', music: 'unease', view: 'wide', cast: { gabriel: { mark: 'office', emotion: 'neutral' }, guard2: { mark: 'desk', pose: 'write', emotion: 'cold' }, noah: { mark: 'line', emotion: 'worried' }, sofia: { mark: 'medbay', emotion: 'suspicious' }, daniel: { mark: 'line', emotion: 'worried' }, maya: { mark: 'curtain', emotion: 'suspicious' } } }),
      place('elena', 'line', { emotion: 'worried' }), place('claire', 'line', { emotion: 'worried' }), place('ethan', 'line', { emotion: 'suspicious' }), place('marcus', 'exit', { emotion: 'suspicious' }),
      think('A white room. A desk. A pen on a string. Every person takes about one minute.'),
      say('guard2', 'Name. Work. Next.', { emotion: 'cold', shot: { view: 'desk' } }),
      say('noah', 'Bennett. Radios. Networks. Um, also...', { emotion: 'worried' }), say('guard2', 'Blue. Next.', { emotion: 'cold' }),
      when(here('elena'), [say('elena', 'I can empty an aircraft in ninety seconds. Two hundred people.', { emotion: 'worried' }), say('guard2', 'There is no aircraft here. White. Next.', { emotion: 'cold' })]),
      when(here('claire'), [say('claire', 'I teach small children to read.', { emotion: 'worried' }), say('guard2', 'White. Next.', { emotion: 'cold' })]),
      when(here('ethan'), [say('ethan', 'History student. Let me guess.', { emotion: 'suspicious' }), say('guard2', 'White.', { emotion: 'cold' })]),
      when(here('marcus'), [say('marcus', 'I build things.', { emotion: 'neutral' }), say('guard2', 'Blue.', { emotion: 'cold' }), say('marcus', 'You did not ask what fell down.', { emotion: 'suspicious' })]),
      think('Blue stays. White takes the bus to the second site. Nobody has said that one is better.'),
      act('noah', { mark: 'screen' }), act('gabriel', { mark: 'desk', emotion: 'warm' }), exit('guard2'),
      say('gabriel', 'I do yours myself, {name}. Sit. What can you do?', { emotion: 'warm', shot: { on: 'gabriel', size: 'medium' } }),
      choose({ id: 'c6_worth', prompt: 'It is a normal question. It has never felt like this before.', options: [
        opt('trade', '"I have a trade. I can work with my hands."', { if: bg('nurse', 'it', 'mechanic'), tag: 'background', fx: [inc('gabriel_favor')], steps: [say('gabriel', 'I know, {name}. I was hoping you would say it.', { emotion: 'warm' })] }),
        opt('words', '"I explain things to people. Someone will have to."', { if: bg('teacher', 'journalist', 'student'), tag: 'background', fx: [rel('maya', { respect: 3 })], steps: [say('gabriel', 'One day, yes. First they have to be alive to listen.', { emotion: 'neutral' })] }),
        opt('keep', '"I keep people alive."', { fx: [rel('daniel', { respect: 3 })], steps: [say('gabriel', 'Sixty-one people left Vesper with you. How many are in my hall, {name}?', { emotion: 'neutral', shot: { on: 'gabriel', size: 'close' } }), think('He is not being cruel. He wrote it down before I sat.')] }),
        opt('nothing', '"Nothing that fits in your box."', { fx: [inc('gabriel_favor', -1), rel('ethan', { trust: 3 })], steps: [say('gabriel', 'Honest. That is rare at this desk.', { emotion: 'warm' })] }),
      ] }),
      goto('c6_offer'),
    ]),

    // ================================================================ 5
    scene('c6_offer', 'Somebody has to choose', [
      say('gabriel', 'Mr. Vale told me about the hotel. The cellar.', { emotion: 'neutral', shot: { on: 'gabriel', size: 'medium', move: 'push' } }),
      when(is('shelter_choice', 'hurt'), [when(lost('marcus'), [say('gabriel', 'You put the hurt first. It was kind. It cost you your builder.', { emotion: 'sad' })], [say('gabriel', 'You put the hurt first. It was kind. It was also luck.', { emotion: 'neutral' })])]),
      when(is('shelter_choice', 'young'), [say('gabriel', 'Children first. Everybody says that. You did it, with an old man watching.', { emotion: 'neutral' })]),
      when(is('shelter_choice', 'builders'), [say('gabriel', 'You put the useful people first. You said it aloud. We will understand each other, {name}.', { emotion: 'warm' })]),
      when(is('shelter_choice', 'vote'), [say('gabriel', 'You let them vote. Then nobody has to feel it alone. Did that work?', { emotion: 'neutral' })]),
      when(is('shelter_choice', 'trusted'), [say('gabriel', 'You read out names. So you know exactly how this chair feels.', { emotion: 'warm' })]),
      when(is('shelter_choice', 'all'), [when(lost('none'), [say('gabriel', 'You saved everyone with a table. I cannot build on luck, {name}.', { emotion: 'neutral' })], [say('gabriel', 'You tried to save everyone. I tried that too. Once.', { emotion: 'sad' })])]),
      say('gabriel', 'On the first night, I opened my gate to everybody. Eleven hundred people. Water for three hundred.', { emotion: 'tired' }),
      say('gabriel', 'They broke the tank, fighting for it. In the morning I counted forty-one dead.', { emotion: 'sad', shot: { on: 'gabriel', size: 'close', move: 'push' } }),
      say('gabriel', 'And nobody had chosen it. I cannot forgive that part. So now somebody chooses.', { emotion: 'cold' }),
      choose({
        id: 'c6_deal', prompt: 'He turns the list around, so that you can read it. He waits for your answer.', major: true,
        stakes: ['Blue means food, a bed and a doctor.', 'White means the bus.', 'He is polite. There are also eleven guards.'],
        options: [
          opt('accept', '"I understand. Tell me what you need from us."', { cost: 'Everyone in the hall sees you shake his hand.', fx: [set('gabriel_deal', 'accepted'), inc('gabriel_favor', 2), rel('adrian', { trust: 7 }), rel('claire', { trust: -8 }), rel('ethan', { trust: -10 }), rel('daniel', { trust: -5 })],
            steps: [say('gabriel', 'Thank you. You have no idea how rare it is to hear that without shouting.', { emotion: 'relieved' }), when(here('ethan'), [say('ethan', 'Did you just shake his hand?', { emotion: 'shock' })])] }),
          opt('faces', '"Then tell them what white means. To their faces."', { cost: 'They will know. Some of them may break.', fx: [set('gabriel_deal', 'challenged'), rel('maya', { trust: 7 }), rel('elena', { trust: 6 }), morale(-5), set('c6_warned')],
            steps: [
              when(knows('ronan_ledger'), [you('Like you told Ironhaven to hold us?'), say('gabriel', 'I paid Ironhaven to feed you while they did it.', { emotion: 'cold' })]),
              say('gabriel', 'You are right. I have been a coward about that.', { emotion: 'sad' }), act('gabriel', { mark: 'line' }),
              say('gabriel', 'White means that I have no bed for you. I am sorry. I will drive you somewhere else.', { emotion: 'sad' }), think('He really says it. It is so much worse than if he had lied.')] }),
          opt('nod', 'Nod. Keep your eyes open. Find what he is not saying.', { tag: 'lie', cost: 'He is good at faces.', fx: [set('gabriel_deal', 'secret'), rel('victor', { respect: 6, trust: 4 }), item('keycard')],
            steps: [say('gabriel', 'You are a careful person, {name}. I like careful.', { emotion: 'suspicious' }), think('When he stands up, I take the card from the rack beside his chair.')] }),
          opt('except', '"One exception. One white bracelet becomes blue."', { cost: 'He will want something for it, later. And you must say one name.', fx: [set('gabriel_deal', 'exception'), inc('gabriel_favor'), set('gabriel_follows')],
            steps: [say('gabriel', 'One. And one day I ask you a question, {name}, and you tell me the truth.', { emotion: 'neutral' }),
              choose({ id: 'c6_exception', prompt: 'They are all standing in the line. They are pretending not to listen.', options: [
                opt('elena', '"Elena."', { if: here('elena'), fx: [set('c6_safe', 'elena'), rel('elena', { trust: 18, loyalty: 12 }), rel('claire', { resentment: 6 })], steps: [say('elena', 'I did not ask you for that.', { emotion: 'shock' }), think('She looks at the others in the line. She looks sick.')] }),
                opt('ethan', '"Ethan."', { if: here('ethan'), fx: [set('c6_safe', 'ethan'), rel('claire', { trust: 14 }), rel('ethan', { trust: 6 })], steps: [say('ethan', 'Great. Blue. Does it come with a sister?', { emotion: 'angry' })] }),
                opt('claire', '"Claire."', { if: here('claire'), fx: [set('c6_safe', 'claire'), rel('claire', { trust: 6 }), rel('ethan', { trust: 12 })], steps: [say('claire', 'Give it to a mother. Give it to someone with a baby.', { emotion: 'sad' }), say('gabriel', 'It has your name on it now, Miss Bennett.', { emotion: 'neutral' })] }),
                opt('tie', '"The man with the tie."', { fx: [set('c6_safe', 'tie'), morale(5), rel('daniel', { respect: 6 })], steps: [say('gabriel', 'He sells carpets.', { emotion: 'suspicious' }), you('I know.')] }),
              ] })] }),
          opt('sit', 'Stand up. Tell the whole hall to sit down and not move.', { cost: 'Eleven guards. You counted them too.', fx: [set('gabriel_deal', 'resisted'), inc('gabriel_favor', -2), hp(-14), rel('ethan', { trust: 9, respect: 9 }), rel('daniel', { trust: 5 }), rel('adrian', { trust: -7 }), set('c6_warned')],
            steps: [think('For eleven minutes, eighty people sit on a white floor. It is the best eleven minutes in days.'), sfx('punch'), think('Then a guard comes from behind. I do not see him. I only see the floor.'), say('gabriel', 'Was that necessary? Bring {them} some ice. I am sorry, {name}.', { emotion: 'cold' })] }),
        ],
      }),
      goto('c6_place'),
    ]),

    // ================================================================ 6
    scene('c6_place', 'The last blue one', [
      act('gabriel', { mark: 'desk', emotion: 'neutral' }), act('daniel', { mark: 'line', emotion: 'tired' }), music('dread'),
      say('gabriel', 'There is one blue bracelet left for your plane. You are not on my list, {name}. No connection. An ordinary ticket.', { emotion: 'neutral', shot: { on: 'gabriel', size: 'medium' } }),
      say('gabriel', 'So the desk gave the last one to Mr. Cross.', { emotion: 'neutral' }),
      when(has('daniel_burned'), [say('gabriel', 'But his hands are burned. He cannot hold a needle or a rope.', { emotion: 'cold' })], [say('gabriel', 'But he does not follow orders. He told my guards that himself.', { emotion: 'cold' })]),
      say('gabriel', 'I would rather have you. I am allowed to be wrong once a night. Shall I be wrong?', { emotion: 'warm', to: 'you', shot: { on: 'gabriel', size: 'close', move: 'push' } }),
      think('Daniel is ten steps away. He is tying somebody\'s shoe. He has not heard any of this.'),
      choose({
        id: 'c6_band', prompt: 'A strip of blue paper. It weighs nothing.', major: true,
        stakes: ['One person stays. One person goes on the bus.', 'Nobody will know what was said at this desk. Except you.'],
        options: [
          opt('take', 'Hold out your wrist.', { cost: 'Daniel gets the white one. He will see your arm.', fx: [set('took_place'), inc('selfish'), inc('gabriel_favor'), rel('daniel', { trust: -22, resentment: 18, loyalty: -15 }), rel('maya', { trust: -8 })],
            steps: [sfx('paper'), act('daniel', { mark: 'curtain', emotion: 'neutral' }), say('daniel', 'Mine is white. Is yours...', { emotion: 'neutral' }), wait(1), say('daniel', 'Oh.', { emotion: 'shock', shot: { on: 'daniel', size: 'extreme' } }), say('daniel', 'Okay. Good. One of us should.', { emotion: 'sad' })] }),
          opt('refuse', '"It is Daniel\'s. Give me the white one."', { cost: 'No food. No bed. And the bus is real.', fx: [hp(-6), rel('daniel', { trust: 16, loyalty: 20 }), inc('gabriel_favor', -1)],
            steps: [say('gabriel', 'That is a good thing to do, {name}. It is not a clever thing.', { emotion: 'sad' }), when(has('d.c5_daniel_sam'), [think('Daniel told me about two boys in a river. I do not want to be the reason for a third.')], [think('The white paper is already soft. Someone has worn it before.')])] }),
          opt('tie', '"Give it to the man with the tie."', { cost: 'Then you and Daniel both go on the bus.', fx: [hp(-6), morale(6), set('c6_tie_blue'), rel('daniel', { trust: 5, respect: 8 }), rel('adrian', { respect: -6 })],
            steps: [think('The man holds up his blue wrist and looks at it. He cannot speak. He fixes his tie.'), say('daniel', 'That was my place, was it not?', { emotion: 'tired' }), you('Yes.'), say('daniel', 'Good. I would have hit him if he gave it to me.', { emotion: 'warm' })] }),
        ],
      }),
      goto('c6_hours'),
    ]),

    // ================================================================ 7
    scene('c6_hours', 'What the walls say', [
      stage('ridge_hall', { mood: 'dim', ambience: 'sterile_hall', music: 'mystery', view: 'wide', cast: { sofia: { mark: 'medbay', pose: 'write', emotion: 'tired' }, adrian: { mark: 'office', emotion: 'cold' }, maya: { mark: 'curtain', emotion: 'suspicious' }, noah: { mark: 'screen', emotion: 'worried' }, victor: { mark: 'exit', emotion: 'cold' } } }),
      place('tessa', 'medbay', { pose: 'sit', emotion: 'afraid' }),
      narr('23:40. The kitchen opens. Soup, bread, hot tea. For blue bracelets.'),
      ...rest(
        [think('A nurse cleans the cuts on my face. She does it well, and she does not ask my name. "Blue or white?" she says.')],
        [narr('The people with white bracelets sit down together. Someone passes round a photo of a dog. Everybody has to say something nice about the dog.')],
      ),
      think('Noah finds a tap behind the kitchen. Elena takes six bread rolls out of a life jacket. She has been hiding them there since Saint Oran.'), fx(res('water', 2), res('food', 4)),
      ration('c6_ration', 4, 4, 'The guards feed the blue bracelets. Everyone else must live on what you carried in.'),
      when(has('c6_ration.short_crew'), [fx(inc('crew_tired')), think('Priya and Halloran sit in the plane with the lights off. They tell me they already ate. They did not.')]),
      when(is('c6_ration.worst', 'young'), [think('A girl asks me why her bracelet is not hungry. I do not understand. Then I do.'), fx(morale(-3))]),
      when(all(here('tessa'), not(has('c6_tessa_hidden'))), [say('tessa', 'They took four bottles of blood. They wrote "nine minutes" on every one.', { emotion: 'pain', shot: { on: 'tessa', size: 'medium' } }), fx(set('tessa_weak'))]),
      explore({
        id: 'c6_search', objective: 'The hall is half asleep. Look for the truth. You will not have time for all of it.', from: 'line', leave: 'Stop before somebody notices', actions: 5,
        spots: [
          spot('vent', 'A voice in the wall', [
            sfx('whisper'), say('lang', 'You. By the wall. Did you come with the plane?', { emotion: 'desperate', whisper: true, shot: { view: 'wide', move: 'push' } }),
            say('lang', 'Is Sloane with you? Tall man. Never finishes a sentence.', { emotion: 'desperate', whisper: true }),
            say('lang', 'I am under your feet. There is a hatch behind the medical bay. Please hurry. Slowly.', { emotion: 'afraid', whisper: true }), fx(objective('c6_lang_obj', 'Find the voice under the floor')),
          ], { must: true }),
          spot('computer', 'The radio computer', [
            think('Forty-one aircraft asked this base for help. Six got an answer.'), think('"Flight 218. We have ninety people and ten minutes of fuel. Please." The next box is empty.'), fx(evid('blackridge_records')),
          ]),
          spot('assessment_file', 'Your own file', [think('One line. "No connection." And under it, today, in blue ink: "Good under pressure. Lonely."')]),
          spot('bin', 'The rubbish bin', [think('White paper bracelets. Forty. Maybe fifty. All of them cut off with scissors.'), think('Nobody takes off a bracelet at the second site. They take it off here.'), fx(set('c6_clue_bin'))]),
          spot('keycard_rack', 'The card rack', [think('Level 2. It is still warm. I have about one hour before somebody misses it.'), fx(item('keycard'))], { if: not(holds('keycard')) }),
          spot('medicine_shelf', 'The medicine shelf', [
            think('More pills than I have seen in four days. I fill one pocket. Then the other one.'), fx(res('medicine', 2)),
            when(promised('miriam_medicine'), [
              say('noah', 'A fish truck goes to the coast in ten minutes. The driver knows a Miriam. He says she has a whistle.', { emotion: 'worried' }),
              choose({ id: 'c6_send', prompt: 'You made a promise beside a fireplace. Now it has a price.', options: [
                opt('send', 'Send the pills to Lila.', { tag: 'promise', cost: 'We will need them too. Maybe tonight.', fx: [res('medicine', -2), promise('miriam_medicine', 'kept'), rel('noah', { trust: 6 }), morale(4)], steps: [think('The driver puts them inside his hat. "She will ask who sent it," he says. I tell him: the plane.')] }),
                opt('keep', 'Keep them. We have hurt people here.', { cost: 'She puts the kettle on every night.', fx: [promise('miriam_medicine', 'broken'), rel('noah', { trust: -6 })], steps: [say('noah', 'Okay. I will tell him no. Okay.', { emotion: 'sad' })] }),
              ] }),
            ]),
          ]),
          spot('office_safe', 'The small safe', [
            task({ kind: 'lock', id: 'c6_safe_lock', title: 'Gabriel\'s safe', brief: 'It is old and it clicks loudly. Open it before he comes back from the kitchen.', level: 3, seconds: 35 },
              [think('No money. A key with a red label: FUEL. And a photo of a woman and two boys. It is dated last month.'), fx(set('c6_fuel_key'))],
              [sfx('beep_error'), think('It locks itself with a loud beep. In the kitchen, somebody stops talking.'), fx(set('c6_noise'))]),
          ]),
          spot('wall_map', 'The wall map', [think('Five pins. One is Haven Point.'), think('The last pin is far in the north, in the snow. No name. Someone has drawn a small door beside it.')]),
        ],
        talks: [
          talk('sofia', [
            say('sofia', 'Twelve empty beds. And a man bleeding on the other side of the fence. I asked. They said "not today".', { emotion: 'angry', shot: { on: 'sofia', size: 'medium' } }),
            say('sofia', 'But I have light here. Clean needles. I could save fifty people a week.', { emotion: 'tired' }), you('Are you staying?'),
            say('sofia', 'Ask me when I am less tired. No. Do not ask me.', { emotion: 'sad', shot: { on: 'sofia', size: 'close' } }), fx(rel('sofia', { trust: 9 }), set('c6_sofia_asked')),
          ]),
          talk('adrian', [
            say('gabriel', 'You promised me the man in 3A, Mr. Vale.', { emotion: 'cold', whisper: true, shot: { view: 'office', move: 'push' } }),
            when(here('walter'), [say('adrian', 'And here he is. Alive. I want my place now.', { emotion: 'worried', whisper: true })], [say('adrian', 'He died saving a child. You may complain to the child.', { emotion: 'angry', whisper: true })]),
            say('gabriel', 'Not yet. First, tell me about {name}. What would {they} never do?', { emotion: 'neutral', whisper: true }),
            think('Adrian is quiet for a long time. Then he sees me through the glass.'), fx(evid('adrian_messages')),
          ], { label: 'Listen to Adrian behind the glass' }),
        ],
      }),
      say('maya', 'I timed the bus. It leaves full. It comes back empty. Nineteen minutes.', { emotion: 'worried', whisper: true, shot: { on: 'maya', size: 'close', move: 'push' } }),
      task({
        kind: 'deduce', id: 'c6_bus_truth', title: 'Where does the bus go?', brief: 'Choose only the facts that prove it.', level: 2, claim: 'The second site does not exist.',
        clues: [
          { text: 'The bus is back after nineteen minutes.', proof: true },
          { text: 'The guards are very polite.' },
          { text: 'The next town is seventy kilometres away.', proof: true, needs: has('c6_clue_map') },
          { text: 'The bags come back on the bus. The people do not.', proof: true, needs: has('c6_clue_bags') },
          { text: 'The white bracelets are in the rubbish here.', proof: true, needs: has('c6_clue_bin') },
          { text: 'The notice board does not say where the site is.', needs: has('c6_clue_board') },
          { text: 'Only blue bracelets get soup.' },
        ],
      }, [say('maya', 'Nineteen minutes, there and back. That is not a shelter. That is a stop beside the road.', { emotion: 'cold' })],
      [say('maya', 'I do not know. Maybe it is just close. I want it to be just close.', { emotion: 'worried' })]),
      goto('c6_cell'),
    ]),

    // ================================================================ 8
    scene('c6_cell', 'The man who read the list aloud', [
      stage('ridge_tunnel', { mood: 'dim', ambience: 'tunnel', music: 'dread', view: 'wide', cast: { lang: { mark: 'cell', pose: 'sit', emotion: 'tired' } } }),
      think('Hot pipes on the left. A narrow path on the right. Somewhere, boots.'),
      task({ kind: 'sneak', id: 'c6_sneak', title: 'Under Blackridge', brief: 'Reach the cell. Stay out of the torches. Take what you can on the way.', level: 2, from: 'hatch', to: 'cell_door', grab: ['locker', 'fuse_box', 'server_rack'] },
        [think('The boots go past. I breathe again.')],
        [sfx('punch'), think('A torch in my eyes. A stick in my ribs. "Wrong way to the toilet," he says, and lets me go. He will remember me.'), fx(hp(-10), set('c6_noise'))]),
      when(has('t.c6_sneak.locker'), [fx(res('battery', 1), res('food', 2)), think('Somebody\'s lunch was in the locker. It is mine now.')]),
      when(has('t.c6_sneak.fuse_box'), [fx(set('c6_fuse')), think('I loosen the big fuse and leave it in place. One pull, and the floodlights go out.')]),
      when(has('t.c6_sneak.server_rack'), [fx(evid('blackridge_records')), think('I take the paper from the radio machine. Forty-one calls for help. Six answers.')]),
      say('lang', 'Do not touch the lock yet. Talk first. Then decide if I am worth it.', { emotion: 'tired', shot: { on: 'lang', size: 'medium' } }),
      say('lang', 'Teodor Lang. I worked under Victor Sloane for six years. I made the lists tidy.', { emotion: 'neutral' }),
      say('lang', 'Voss does not run a rescue. He has names. He collects them. The rest is... manners.', { emotion: 'cold', shot: { on: 'lang', size: 'close', move: 'push' } }),
      you('Where does the bus go?'),
      say('lang', 'A quarry. There is an old tunnel in it. Some of them get inside before sunrise. He gives them blankets.', { emotion: 'sad' }),
      say('lang', 'He really does give them blankets. That is what I cannot explain to anyone.', { emotion: 'sad' }), fx(evid('lang_testimony')),
      you('And why are you in here?'), say('lang', 'I read the list aloud. In the canteen. During soup.', { emotion: 'warm' }), fx(done('c6_lang_obj')),
      choose({
        id: 'c6_lang', prompt: 'He puts his hand flat on the door. He does not beg. He is trying very hard not to beg.', major: true,
        stakes: ['The guards look into this cell every half hour.', 'If he is gone, the whole base will wake up.', 'If he stays, he will not see another list.'],
        options: [
          opt('now', 'Open the cell now.', { need: any(holds('keycard'), holds('jonah_badge'), holds('crowbar'), holds('cutting_torch')), lockedText: 'You have nothing that opens this door.', cost: 'In thirty minutes, everyone will know.', fx: [set('c6_lang_free'), set('lang_fate', 'freed'), status('lang', 'aboard'), souls(1), rel('maya', { trust: 5 }), rel('victor', { trust: 4 })],
            steps: [when(any(holds('keycard'), holds('jonah_badge')), [sfx('beep_ok'), think('A green light. That is all. A man\'s life, and it makes a small green light.')], [sfx('metal_bang'), think('It is not quiet. It is not quiet at all.'), fx(set('c6_noise'))]), say('lang', 'I had a speech. I have forgotten the speech.', { emotion: 'shock' })] }),
          opt('promise', '"Not now. I will come back for you. I promise."', { tag: 'promise', cost: 'You have made promises before.', fx: [promise('lang_out')], steps: [say('lang', 'People say that. You are the first one who looked at the lock while saying it.', { emotion: 'tired' })] }),
          opt('doubt', '"Every man in a cell has a good story."', { cost: 'He may be telling the truth.', fx: [set('lang_fate', 'left'), set('c6_lang_no')], steps: [say('lang', 'Yes. That is why he uses cells.', { emotion: 'cold' }), say('lang', 'Then only do one thing. Ask Sloane who Wren is.', { emotion: 'tired' })] }),
        ],
      }),
      goto('c6_victor'),
    ]),

    // ================================================================ 9
    scene('c6_victor', 'I had a pension', [
      stage('ridge_tunnel', { mood: 'dim', ambience: 'tunnel', music: 'none', view: 'ladder', cast: { victor: { mark: 'exit_ladder', emotion: 'cold' } } }),
      when(has('c6_lang_free'), [act('lang', { mark: 'pipes', emotion: 'tired' }), say('victor', 'Teodor.', { emotion: 'shock' }), say('lang', 'Six years, Victor. You still owe me a lunch.', { emotion: 'cold' })]),
      say('victor', 'You talked to him.', { emotion: 'cold', shot: { on: 'victor', size: 'medium', move: 'push' } }),
      when(any(trusts('victor', 50), is('confession', 'victor')), [
        say('victor', 'Sit. I will say this once.', { emotion: 'tired', pose: 'sit' }),
        say('victor', 'I helped to choose the places. Calder. This base. Haven Point. They told me it was for a war. A flood. A bad year.', { emotion: 'tired' }),
        say('victor', 'Two hundred beds. I asked, "How do we choose?" The room went quiet.', { emotion: 'sad', shot: { on: 'victor', size: 'close', move: 'push' } }),
        say('victor', 'The man who started it stood up. He said, "Then I have built the wrong thing." And he walked out.', { emotion: 'sad' }),
        say('victor', 'His name was Aldous Wren.', { emotion: 'neutral' }), you('And you?'),
        say('victor', 'I stayed. I had a pension.', { emotion: 'cold', shot: { on: 'victor', size: 'extreme' } }), fx(set('victor_truth'), evid('victor_confession')),
        choose({ id: 'c6_victor_ask', prompt: 'It is the most words he has said in four days.', options: [
          opt('where', '"Where is Wren now?"', { fx: [rel('victor', { respect: 5 })], steps: [say('victor', 'I could not say.', { emotion: 'suspicious' }), think('Not "I do not know". He said "I could not say".')] }),
          opt('late', '"You should have told us on the first night."', { fx: [rel('victor', { trust: -3, respect: 6 })], steps: [when(has('ethan_tied'), [say('victor', 'On the first night you tied up a boy for a box of pills. What would you have done with me?', { emotion: 'cold' })], [say('victor', 'Yes. I counted the reasons not to. There were many. None was good.', { emotion: 'sad' })])] }),
          opt('believe', '"I believe you."', { fx: [rel('victor', { trust: 12, loyalty: 12 })], steps: [say('victor', 'Do not do it because I am sad. Do it because the number works.', { emotion: 'tired' })] }),
        ] }),
        think('He writes six digits on his wrist, and then on mine. "Haven Point," he says. "The door will ask."'), fx(item('haven_code')),
      ], [
        when(has('victor_ignored'), [say('victor', 'You told me that people need hope, not riddles. So go and have your hope.', { emotion: 'cold' })], [say('victor', 'I worked with him. Long ago. That is a fact, and I will stop there.', { emotion: 'cold' })]),
        you('Lang says you made the lists.'), say('victor', 'Lang says many things. He is often right.', { emotion: 'tired' }),
        say('victor', 'If you ever trust me, ask me again. It has to be before Haven Point.', { emotion: 'neutral' }), fx(rel('victor', { respect: 2 })),
      ]),
      sfx('alarm_base'), mood('lockdown'), music('tension'),
      goto('c6_lockdown'),
    ]),

    // ================================================================ 10
    scene('c6_lockdown', 'Four minutes', [
      stage('ridge_hall', { mood: 'lockdown', ambience: 'sterile_hall', music: 'chase', view: 'screen', cast: { daniel: { mark: 'exit', emotion: 'worried' }, maya: { mark: 'line', emotion: 'afraid' }, noah: { mark: 'screen', emotion: 'afraid' }, sofia: { mark: 'medbay', emotion: 'worried' }, victor: { mark: 'exit', emotion: 'cold' } } }),
      cut(
        { shot: { view: 'wide', move: 'shake' }, dur: 2.6, sfx: 'alarm_base', flash: 'red' },
        { shot: { view: 'screen', move: 'push' }, dur: 7, sub: { who: 'pa', text: 'Good evening. Our gates will close for a short time. Please stay with your own colour.', emotion: 'neutral' } },
        { shot: { on: 'daniel', size: 'medium', move: 'handheld' }, dur: 4, sfx: 'door_heavy', sub: { who: 'daniel', text: 'He is locking the hall. Every door.', emotion: 'worried' } },
      ),
      when(has('c6_noise'), [think('Boots, on the stairs above us. They are awake. They have been awake since I made that noise.')]),
      say('noah', 'The last bus is being filled right now. Priya says four minutes, then she cannot take off.', { emotion: 'desperate' }),
      when(elenaOnBus, [say('noah', 'Elena is on that bus. She got on so the others would not be afraid.', { emotion: 'afraid' })]),
      when(all(here('claire'), here('ethan')), [say('maya', 'Claire and Ethan are in the bus line. Both of them.', { emotion: 'afraid' })]),
      say('sofia', 'I have a woman open on this table. I cannot leave for two minutes. Go. Go!', { emotion: 'angry' }),
      choose({
        id: 'c6_escape', prompt: 'Four minutes. You can reach one place. Then you must run.', major: true,
        stakes: ['The bus takes the white bracelets to the quarry.', 'The cell, the records room and the office are in three different directions.', 'Not everyone will be on the plane.'],
        options: [
          opt('people', 'Run to the bus. Shout the truth.', { cost: 'Every guard on the field will hear you.', fx: [set('c6_way', 'people'), set('gabriel_alerted'), rel('daniel', { trust: 10 }), rel('elena', { trust: 8 }), rel('claire', { trust: 8 })], goto: 'c6_bus' }),
          opt('lang', 'Go down. Get Lang out.', { if: not(any(has('c6_lang_free'), has('c6_lang_no'))), cost: 'Nobody will tell the people on the bus.', fx: [set('c6_way', 'lang'), set('lang_fate', 'freed'), souls(1)], goto: 'c6_quiet_way' }),
          opt('records', 'Take the proof. The whole world must hear this.', { cost: 'Paper instead of people. Maya will say it out loud.', fx: [set('c6_way', 'records'), evid('blackridge_records'), rel('maya', { trust: 8 }), rel('daniel', { trust: -7 })], goto: 'c6_quiet_way' }),
          opt('bargain', 'Walk up to Gabriel. Offer him something.', { cost: 'He only trades for things that hurt.', fx: [set('c6_way', 'bargain'), inc('gabriel_favor')], goto: 'c6_bargain' }),
          opt('now', 'Take everyone you can see. Go to the plane now.', { cost: 'You leave the ones you cannot see.', fx: [set('c6_way', 'now'), inc('led_group')], goto: 'c6_quiet_way' }),
        ],
      }),
    ]),

    // ================================================================ 11a
    scene('c6_bus', 'White bracelets', [
      stage('ridge_field', { mood: 'lockdown', ambience: 'airfield', music: 'chase', view: 'bus', cast: { daniel: { mark: 'bus', pose: 'pound', emotion: 'desperate' }, passenger1: { mark: 'queue_a', emotion: 'worried' }, guard2: { mark: 'checkpoint', emotion: 'cold' } } }),
      place('elena', 'bus', { emotion: 'worried' }), place('claire', 'queue_a', { emotion: 'worried' }), place('ethan', 'queue_a', { emotion: 'suspicious' }), place('walter', 'queue_b', { emotion: 'worried' }),
      say('you', 'Get off! There is no second site! It is a hole in the ground!', { shot: { view: 'bus', move: 'handheld' } }),
      when(has('c6_warned'), [
        when(here('elena'), [say('elena', 'You heard {them}. Leave everything. This way. Mind the step!', { emotion: 'desperate' })], [say('daniel', 'You heard {them}! Off! Leave the bags!', { emotion: 'desperate' })]),
        think('They were ready. They come off that bus like water.'), fx(souls(-2)),
      ], [
        when(has('c6_hopeful'), [say('passenger1', 'You said help was here! You said it was real!', { emotion: 'angry', to: 'you' }), think('He is right. I said it. Four of them stay in their seats.'), fx(souls(-5))],
          [think('They look at me. They look at the warm bus. Three of them stay in their seats.'), fx(souls(-4))]),
      ]),
      when(any(has('c6_tie_blue'), is('c6_safe', 'tie')), [say('passenger1', 'I have a bed here. You gave me a bed. I am sorry. I am staying.', { emotion: 'sad' }), think('He takes off his tie and gives it to me. I do not know why. I keep it.')], [when(not(has('c6_hopeful')), [think('The man with the tie runs beside me. He has lost a shoe. He has not lost the tie.')])]),
      sfx('gunshot'), say('guard2', 'Stop! Stay with your colour!', { emotion: 'angry' }),
      when(not(any(has('c6_lang_free'), has('c6_lang_no'))), [
        sfx('radio_click'), say('radio', 'Lower level. The cell is empty now. Problem closed.'), think('Two shots, a long way under my feet. I thought it was the engine.'),
        fx(set('lang_fate', 'dead'), status('lang', 'dead', 'Shot in his cell at Blackridge.')), when(promised('lang_out'), [fx(promise('lang_out', 'broken')), think('He was the first one who believed me while I said it.')]),
      ]),
      goto('c6_gate'),
    ]),

    // ================================================================ 11b
    scene('c6_quiet_way', 'Do not run', [
      when(is('c6_way', 'lang'), [
        stage('ridge_tunnel', { mood: 'lockdown', ambience: 'tunnel', music: 'chase', view: 'cell', cast: { lang: { mark: 'cell', pose: 'stand', emotion: 'afraid' }, daniel: { mark: 'junction', emotion: 'worried' } } }),
        fx(status('lang', 'aboard')), BUS_WITHOUT_YOU[0], BUS_WITHOUT_YOU[1], exit('daniel'),
        when(any(holds('keycard'), holds('jonah_badge')), [sfx('beep_ok')], [sfx('metal_bang'), think('No card. I use the fire axe. My hands bleed. The door does not care who I am.'), fx(hp(-8))]),
        say('lang', 'You came back. Nobody comes back.', { emotion: 'shock', shot: { on: 'lang', size: 'close', move: 'push' } }), when(promised('lang_out'), [fx(promise('lang_out', 'kept'))]),
        say('lang', 'I know where they keep the fuel valve. Run now, cry later.', { emotion: 'desperate' }), fx(set('c6_lang_helps')),
      ]),
      when(is('c6_way', 'records'), [
        stage('ridge_hall', { mood: 'lockdown', ambience: 'sterile_hall', music: 'chase', view: 'desk', cast: { maya: { mark: 'desk', pose: 'reach', emotion: 'desperate' }, daniel: { mark: 'exit', emotion: 'angry' } } }),
        say('daniel', 'Paper? You are going back for PAPER?', { emotion: 'angry' }), BUS_WITHOUT_YOU[0], BUS_WITHOUT_YOU[1], exit('daniel'),
        say('maya', 'Every plane that called. Every name he sent to the quarry. With dates. He kept it all.', { emotion: 'shock' }),
        say('maya', 'We just left people for this. So it had better matter. You and I will make it matter.', { emotion: 'desperate', shot: { on: 'maya', size: 'close', move: 'push' } }),
        when(not(promised('maya_truth')), [fx(promise('maya_truth'))]),
      ]),
      when(is('c6_way', 'now'), [
        stage('ridge_hall', { mood: 'lockdown', ambience: 'sterile_hall', music: 'chase', view: 'medbay', cast: { sofia: { mark: 'medbay', pose: 'write', emotion: 'desperate' }, daniel: { mark: 'exit', emotion: 'worried' }, noah: { mark: 'line', emotion: 'afraid' }, victor: { mark: 'exit', emotion: 'cold' } } }),
        BUS_WITHOUT_YOU[0], BUS_WITHOUT_YOU[1], exit('daniel'),
        you('Sofia. Now. We are leaving now!'),
        when(any(has('c6_sofia_asked'), trusts('sofia', 60)), [say('sofia', 'Thirty seconds. Noah, hold this. Press. Harder!', { emotion: 'cold' }), think('She closes the wound, kisses the woman on the head, and runs.')], [
          say('sofia', 'If I take my hand away, she dies. So I am not taking my hand away.', { emotion: 'cold', shot: { on: 'sofia', size: 'close', move: 'push' } }), you('Sofia!'),
          say('sofia', 'Go. I finally found something I will not walk away from.', { emotion: 'sad' }), sfx('door_slam'), fx(status('sofia', 'captured', 'Would not leave a patient at Blackridge.'), souls(-1), set('c6_sofia_lost'), morale(-6)), exit('sofia'),
        ]),
      ]),
      when(all(not(is('c6_way', 'lang')), not(any(has('c6_lang_free'), has('c6_lang_no')))), [fx(set('lang_fate', 'left')), when(promised('lang_out'), [fx(promise('lang_out', 'broken')), think('Under the floor, somebody is knocking on a pipe. Slowly. He is still waiting for me.')])]),
      goto('c6_young'),
    ]),

    // ================================================================ 11c
    scene('c6_bargain', 'Things that hurt', [
      stage('ridge_hall', { mood: 'lockdown', ambience: 'sterile_hall', music: 'confrontation', view: 'office', cast: { gabriel: { mark: 'office', emotion: 'tired' }, daniel: { mark: 'exit', emotion: 'angry' }, sofia: { mark: 'medbay', emotion: 'tired' } } }),
      BUS_WITHOUT_YOU[0], BUS_WITHOUT_YOU[1], exit('daniel'),
      say('gabriel', 'You came up here. Everyone else ran. Sit down, {name}.', { emotion: 'warm', shot: { on: 'gabriel', size: 'medium', move: 'push' } }),
      say('gabriel', 'I can open one gate, for ten minutes. I can even give you fuel. What do I get?', { emotion: 'neutral' }),
      choose({
        id: 'c6_price', prompt: 'He has already poured you a glass of water.', major: true,
        stakes: ['He has four hundred people here, and no doctor.', 'He also wants to know who is on your plane, and where it is going.', 'He keeps his word. That is the worst thing about him.'],
        options: [
          opt('doctor', '"You need a doctor. Ask Sofia to stay."', { cost: 'She will say yes. That is why it is cruel.', fx: [status('sofia', 'left', 'Stayed at Blackridge as part of a deal.'), souls(-1), set('c6_sofia_lost'), res('fuel', 1), inc('gabriel_favor'), rel('daniel', { trust: -10 }), rel('maya', { trust: -8 })],
            steps: [say('gabriel', 'She said yes before I finished the question.', { emotion: 'sad' }), think('I see her through the glass. She is washing her hands. She does not look up. I think she knows I am here.')] }),
          opt('tell', 'Tell him who is with you, and where you are going.', { cost: 'He will be waiting, wherever you land.', fx: [set('gabriel_follows'), inc('gabriel_favor', 2), res('fuel', 1), inc('selfish'), rel('victor', { trust: -10 })],
            steps: [think('I tell him about 3A. I tell him about 19A. I hear my own voice, and it is very calm.'), when(promised('tessa_secret'), [fx(promise('tessa_secret', 'broken')), think('I promised Tessa. It takes four seconds to break it.')]), say('gabriel', 'Thank you. You just saved everyone on that plane, {name}. Remember it like that.', { emotion: 'warm' })] }),
        ],
      }),
      when(not(any(has('c6_lang_free'), has('c6_lang_no'))), [fx(set('lang_fate', 'left')), when(promised('lang_out'), [fx(promise('lang_out', 'broken')), you('There is a man in your cell.'), say('gabriel', 'You had one thing to sell, {name}. You sold it.', { emotion: 'cold' })])]),
      goto('c6_gate'),
    ]),

    // ================================================================ 12
    scene('c6_young', 'Milo', [
      stage('ridge_field', { mood: 'lockdown', ambience: 'airfield', music: 'tension', view: 'checkpoint', cast: { guard: { mark: 'checkpoint', pose: 'point', emotion: 'afraid' }, maya: { mark: 'jeep', pose: 'crouch', emotion: 'afraid' }, noah: { mark: 'jeep', pose: 'crouch', emotion: 'afraid' } } }),
      place('claire', 'fence', { emotion: 'afraid' }), place('ethan', 'fence', { emotion: 'afraid' }), place('tessa', 'jeep', { pose: 'crouch', emotion: 'afraid' }),
      think('One guard between us and the plane. He is a boy. The gun is too big for him.'),
      say('guard', 'Stop. Please stop. I have to shoot if you do not stop.', { emotion: 'afraid', shot: { on: 'guard', size: 'medium', move: 'handheld' } }),
      choose({
        id: 'c6_gun', prompt: 'His finger is on the wrong part of the gun. He is looking for a reason.', seconds: 14, onTimeout: 'walk',
        options: [
          opt('milo', '"Milo. Your mother has a white one."', { if: has('c6_milo'), tag: 'trust', fx: [morale(5), set('c6_milo_ran')], steps: [say('guard', 'Is it true? About the quarry?', { emotion: 'shock' }), you('Go and get her. Go now.'), think('He puts the gun on the ground, very carefully, like bread. Then he runs.')] }),
          opt('fuse', 'Give Noah the sign. Lights out.', { if: has('c6_fuse'), tag: 'trust', fx: [rel('noah', { trust: 6 })], steps: [sfx('power_down'), think('The whole field goes black. We walk past him in the dark. I can hear him breathing.')] }),
          opt('walk', 'Keep walking. Hands open. Do not run.', { cost: 'He may do it.', steps: [
            when(any(count('gabriel_favor', '>=', 2), has('took_place')), [think('He sees my blue bracelet, or my face. He has seen me talk to Voss. The gun goes down.'), say('guard', 'Sorry. Sorry, sir. Ma\'am. I did not know.', { emotion: 'relieved' })],
              [when(hpIs('<=', 15), [die('shot', 'The boy did not want to shoot. You were already too weak to live through it.')]), sfx('gunshot'), shake(0.4), think('It goes into my side like a hot stone. He starts to cry before I do.'), fx(hp(-18), set('gabriel_alerted'))]) ] }),
          opt('turn', 'Turn around and run.', { cost: 'He is afraid. Fast things make him more afraid.', steps: [sfx('footsteps_run'), say('guard', 'Stop! Please! STOP!', { emotion: 'desperate' }), think('I hear him crying. Then I do not hear anything.'), die('shot', 'You ran from a frightened boy with a gun. He shot, and then he screamed for a doctor.')] }),
          opt('rush', 'Run at him.', { cost: 'The gun may go off. Everyone will hear it.', fx: [set('gabriel_alerted'), hp(-8)], steps: [sfx('gunshot'), shake(0.4), think('The shot goes into the sky. I hit him. He weighs nothing. He says "sorry" while I hit him.')] }),
        ],
      }),
      goto('c6_gate'),
    ]),

    // ================================================================ 13
    scene('c6_gate', 'The wrong side', [
      stage('ridge_field', { mood: 'lockdown', ambience: 'airfield', music: 'chase', view: 'wide', cast: { victor: { mark: 'hangar_door', emotion: 'cold' }, priya: { mark: 'jeep', pose: 'point', emotion: 'desperate' }, noah: { mark: 'jeep', pose: 'carry', emotion: 'afraid' } } }),
      when(here('walter'), [
        act('walter', { mark: 'hangar_door', emotion: 'afraid' }), think('Victor walks across the field with Walter on his arm. Two guards step aside for him.'),
        say('victor', 'I used the voice. It still works.', { emotion: 'neutral' }),
      ]),
      say('priya', 'The hose is still in! I need one more minute of fuel!', { emotion: 'desperate', shot: { on: 'priya', size: 'medium', move: 'handheld' } }),
      task({ kind: 'valve', id: 'c6_fuel', title: 'One more minute', brief: 'Keep the pressure in the green. Too much, and the hose breaks.', level: 3, seconds: 25 },
        [fx(res('fuel', 2)), say('priya', 'That is enough! Pull it! PULL IT!', { emotion: 'relieved' })],
        [sfx('liquid'), fx(res('fuel', 1)), say('priya', 'It is all over the ground! Leave it! Nobody shoot anything!', { emotion: 'afraid' })]),
      when(any(has('c6_fuel_key'), has('c6_lang_helps')), [fx(res('fuel', 1)), think('The second valve opens too. It is worth more than money.')]),
      when(has('gabriel_alerted'), [
        when(any(here('ethan'), here('marcus')), [
          when(here('ethan'), [act('ethan', { mark: 'fence', pose: 'run', emotion: 'desperate' })], [act('marcus', { mark: 'fence', pose: 'run', emotion: 'desperate' })]),
          cut(
            { shot: { view: 'tower', move: 'pan_left' }, dur: 2.4, sfx: 'whistle' },
            { shot: { view: 'wide', move: 'handheld' }, dur: 2.8, sfx: 'metal_bang', shake: 0.5 },
          ),
          when(here('ethan'), [think('The gate comes down. Ethan went back for an old woman who fell. She is on our side. He is not.'), say('ethan', 'Oh, come ON.', { emotion: 'afraid', shot: { on: 'ethan', size: 'close', move: 'push' } })],
            [think('The gate comes down. Marcus held it so the others could get under. Now it is closed, and he is behind it.'), say('marcus', 'Well. It is a good gate.', { emotion: 'tired', shot: { on: 'marcus', size: 'close', move: 'push' } })]),
          choose({
            id: 'c6_wrong_side', prompt: 'He is on the wrong side of the gate. The guards have seen him.', seconds: 12, onTimeout: 'go',
            options: [
              opt('back', 'Climb it. Pull him over.', { cost: 'You are hurt, and it is high.', steps: [
                when(hpIs('>=', 30), [sfx('metal_bang'), think('The wire opens my arm. I have his collar. We fall on the right side.'), fx(hp(-14)), when(here('ethan'), [fx(rel('ethan', { trust: 20, loyalty: 20 }), rel('claire', { trust: 12 })), say('ethan', 'You are insane. Thank you. You are insane.', { emotion: 'shock' })], [fx(rel('marcus', { trust: 20, loyalty: 20 })), say('marcus', 'You hold a wire like you hold a post. Badly. Thank you.', { emotion: 'shock' })])],
                  [think('I get halfway. My arms stop. They just stop. I hang there like washing.'), fx(hp(-6), set('c6_gate_lost'))]) ] }),
              opt('trade', 'Hold up the keycard. "Him, for this."', { need: holds('keycard'), lockedText: 'You have nothing that they want.', fx: [loseItem('keycard')], steps: [say('guard2', 'That is... Where did you... Give it! Go! Take him and go!', { emotion: 'angry' }), think('A guard who loses a keycard gets a white bracelet. I saw it on his face.')] }),
              opt('go', 'Give Priya the sign. Close the doors.', { cost: 'He can see you do it.', fx: [set('c6_gate_lost'), inc('selfish')], steps: [think('I lift my hand. The engine gets louder. He sees my hand. He nods, as if I had asked him something.')] }),
            ],
          }),
          when(has('c6_gate_lost'), [
            when(here('ethan'), [
              say('ethan', 'Tell Claire I am with friends!', { emotion: 'afraid', shot: { on: 'ethan', size: 'medium', move: 'pull' } }),
              fx(status('ethan', 'captured', 'Caught at the Blackridge gate.'), souls(-1), morale(-8), set('c6_gate_who', 'ethan'), rel('claire', { trust: -18, resentment: 20 })), exit('ethan'), when(promised('claire_ethan'), [fx(promise('claire_ethan', 'broken'))]),
            ], [
              say('marcus', 'Tell Noah to check the bolts!', { emotion: 'worried', shot: { on: 'marcus', size: 'medium', move: 'pull' } }),
              fx(status('marcus', 'captured', 'Caught at the Blackridge gate.'), souls(-1), morale(-8), set('c6_gate_who', 'marcus')), exit('marcus'),
            ]),
          ]),
        ]),
      ]),
      act('guard2', { mark: 'checkpoint', pose: 'point', emotion: 'angry' }), act('runaway', { mark: 'queue_b', pose: 'carry', emotion: 'desperate' }),
      cut(
        { shot: { on: 'runaway', size: 'wide', move: 'handheld' }, dur: 2.4, sfx: 'footsteps_run', acts: [act('runaway', { mark: 'jeep', pose: 'run', emotion: 'desperate', run: true })] },
        { shot: { on: 'guard2', size: 'medium', move: 'shake' }, dur: 1.6, sfx: 'gunshot', shake: 0.5, flash: 'white' },
        { shot: { on: 'runaway', size: 'wide', move: 'handheld' }, dur: 3.8, sfx: 'body_fall', music: 'none', acts: [act('runaway', { pose: 'die', emotion: 'pain' })] },
      ),
      think('A man falls ten steps from the plane. There is a white bracelet on his arm. Three of us do not reach the stairs.'),
      fx(souls(-3)),
      stage('apron', { mood: 'night', ambience: 'tarmac_wind', music: 'chase', view: 'takeoff', cast: { gabriel: { mark: 'open', emotion: 'tired' } } }),
      cut(
        { shot: { view: 'takeoff', move: 'handheld' }, dur: 3.4, sfx: 'engine_takeoff', shake: 0.5 },
        { shot: { on: 'gabriel', size: 'medium', move: 'static' }, dur: 3.6, music: 'none' },
        { shot: { on: 'gabriel', size: 'close', move: 'push' }, dur: 4, sfx: 'radio_click' },
        { shot: { view: 'from_window', move: 'pull' }, dur: 4, sfx: 'wind_gust' },
      ),
      think('He is standing on the runway in his clean shirt. He is not running. He lifts one hand and waves.'),
      goto('c6_empty_seats'),
    ]),

    // ================================================================ 14
    scene('c6_empty_seats', 'Thirteen', [
      stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'none', view: 'wide_front', cast: { noah: { mark: 'aisle_back', pose: 'radio', emotion: 'afraid' }, maya: { mark: 'seat_7c', emotion: 'tired' }, victor: { mark: 'seat_7d', emotion: 'cold' }, adrian: { mark: 'seat_3c', emotion: 'tired' } } }),
      place('daniel', 'aisle_front', { pose: 'slump', emotion: 'tired' }), place('elena', 'galley', { emotion: 'sad' }), place('sofia', 'seat_19c', { emotion: 'tired' }), place('claire', 'seat_14c', { emotion: 'sad' }), place('ethan', 'seat_14d', { emotion: 'tired' }), place('marcus', 'rear_galley', { pose: 'slump', emotion: 'tired' }), place('walter', 'seat_3a', { emotion: 'worried' }), place('tessa', 'seat_19a', { emotion: 'tired' }), place('lang', 'aisle_mid', { pose: 'sit', emotion: 'tired' }), place('amara', 'seat_14b', { emotion: 'tired' }), place('jonah', 'seat_22c', { emotion: 'afraid' }),
      sfx('radio_click'),
      when(has('gabriel_alerted'), [say('gabriel', 'That was very loud, {name}. I will call ahead. They should know who is coming.', { emotion: 'cold', shot: { view: 'overhead' } })],
        [when(has('gabriel_follows'), [say('gabriel', 'You still owe me an answer, {name}. I will come and collect it.', { emotion: 'warm', shot: { view: 'overhead' } })], [say('gabriel', 'You are tired, {name}. I understand. I keep a light on.', { emotion: 'warm', shot: { view: 'overhead' } })])]),
      sfx('static_burst'), music('sorrow'),
      when(is('c6_bus_lost', 'daniel'), [
        think('The bus went the wrong way. I saw it. It broke the fence and drove north, away from the quarry. Daniel was driving.'),
        say('maya', 'He filled it with everyone who could not run. He did not even look at the plane.', { emotion: 'sad' }),
        say('maya', 'Your bracelet is still on.', { emotion: 'cold', to: 'you', shot: { on: 'maya', size: 'close', move: 'push' } }), think('I pull at it. Paper is stronger than it looks.'),
        when(promised('daniel_noone'), [fx(promise('daniel_noone', 'broken')), think('He made me promise it. Nobody else left behind. I left him.')]),
      ]),
      when(is('c6_bus_lost', 'elena'), [
        say('daniel', 'I got to the door of the bus. She had an old man asleep on her shoulder.', { emotion: 'sad', shot: { on: 'daniel', size: 'medium' } }),
        say('daniel', 'She said, "I cannot tell them to get off and then get off first." Then it drove.', { emotion: 'sad' }),
        think('The trolley moves by itself when we turn. Everybody looks up. Nobody comes.'),
        when(promised('daniel_noone'), [fx(promise('daniel_noone', 'broken')), say('daniel', 'You promised me. Nobody else. I am not going to shout. I am too tired.', { emotion: 'cold', to: 'you' })]),
      ]),
      when(is('c6_bus_lost', 'others'), [say('daniel', 'The bus was moving. I ran beside it. A woman gave me her address through the window.', { emotion: 'sad' }), say('daniel', 'What do I do with an address?', { emotion: 'tired', shot: { on: 'daniel', size: 'close', move: 'push' } })]),
      when(has('c6_sofia_lost'), [think('Sofia\'s bag is under seat 19C. She packed it with labels. One label says "for {name}, when {they} finally {are} honest about the pain".')]),
      when(is('c6_gate_who', 'ethan'), [when(here('claire'), [say('claire', 'He said "with friends"? He said that?', { emotion: 'sad', shot: { on: 'claire', size: 'close' } }), say('claire', 'He does not have friends. He has me.', { emotion: 'sad' })], [think('There are no Bennetts from row fourteen any more. Only two empty seats.')])]),
      when(is('c6_gate_who', 'marcus'), [say('noah', 'I am checking the bolts. He said to check the bolts. I do not know which ones.', { emotion: 'sad' })]),
      when(all(is('c6_way', 'people'), not(has('c6_gate_lost'))), [say('daniel', 'You ran to the bus. With all those guns. I want you to know that I saw it.', { emotion: 'warm', to: 'you' }), fx(rel('daniel', { loyalty: 12 }))]),
      when(has('c6_lang_free'), [when(promised('lang_out'), [fx(promise('lang_out', 'kept'))]), say('lang', 'Does this plane have windows? May I sit near one? Even a closed one.', { emotion: 'tired' })]),
      when(has('c6_milo_ran'), [think('Somewhere behind us, a boy who bakes bread is looking for his mother. I decide that he finds her.')]),
      goto('c6_file'),
    ]),

    // ================================================================ 15
    scene('c6_file', 'KEEP. WATCH. USE.', [
      say('noah', 'I took our phones back. The whole box. And this was under them.', { emotion: 'worried', shot: { on: 'noah', size: 'medium', move: 'push' } }),
      cut(
        { shot: { on: 'noah', size: 'close', move: 'static' }, dur: 2.6, sfx: 'paper' },
        { shot: { on: 'maya', size: 'close', move: 'push' }, dur: 5, music: 'mystery', sub: { who: 'maya', text: '"Project Nightfall. Haven Point." It is a list of names.', emotion: 'suspicious' } },
        { shot: { on: 'maya', size: 'extreme', move: 'static' }, dur: 3.4, sfx: 'reveal', sub: { who: 'maya', text: 'It is a list of us.', emotion: 'shock' } },
      ),
      fx(evid('nightfall_file'), done('c6_truth')),
      say('maya', '"Noah Bennett, radio. USE."', { emotion: 'cold' }), say('noah', 'Use me for what?', { emotion: 'afraid' }),
      when(here('sofia'), [say('maya', '"Dr. Laurent, exposure cases. USE."', { emotion: 'cold' }), say('sofia', 'I quit that work. I quit.', { emotion: 'shock' })], [say('maya', '"Dr. Laurent. USE." Well. They are using her.', { emotion: 'sad' })]),
      when(lost('marcus'), [say('maya', '"Marcus Hale, builder. USE." Somebody should cross him out.', { emotion: 'sad' })], [when(here('marcus'), [say('maya', '"Marcus Hale, builder. USE."', { emotion: 'cold' }), say('marcus', 'They know I built a thing that fell. And they still want me. That is worse.', { emotion: 'suspicious' })])]),
      when(here('tessa'), [say('maya', '"Tessa Quill. WATCH."', { emotion: 'cold' }), say('tessa', 'Not even "keep". Just "watch". Like a pot of milk.', { emotion: 'afraid' })], [say('maya', '"Tessa Quill. WATCH." So she did not imagine it.', { emotion: 'sad' })]),
      say('maya', '"Adrian Vale." No word. Only a number, with a lot of zeros.', { emotion: 'suspicious' }), say('adrian', 'I told you that I paid.', { emotion: 'cold' }),
      say('maya', '"Victor Sloane. KEEP."', { emotion: 'cold', shot: { two: ['maya', 'victor'] } }),
      when(has('victor_truth'), [think('Victor does not look surprised. He looks like a man who hears his own prison number.')], [think('Everyone turns to Victor. He closes his eyes and waits for us to stop.')]),
      say('noah', 'What about Claire? What about Daniel? What about {name}?', { emotion: 'worried' }), say('maya', 'Not here. No word. We were not even worth a word.', { emotion: 'cold' }),
      choose({
        id: 'c6_list_who', prompt: 'Six people in this cabin are on the list. The others are sleeping beside them.', major: true,
        stakes: ['The chosen ones have beds waiting. The others do not.', 'We land at Haven Point tomorrow night.', 'Last time people heard who was "useful", they stopped looking at each other.'],
        options: [
          opt('read', 'Wake everyone. Read every name.', { cost: 'From tonight there are two kinds of people on this plane.', fx: [inc('shared_evidence', 2), rel('maya', { trust: 9 }), rel('daniel', { trust: 5 }), rel('adrian', { trust: -6 }), rel('victor', { trust: -5 }), morale(-9)], steps: [think('Nobody shouts. A woman moves her blanket to another row. Then a man does. By midnight there is a line in the plane.')] }),
          opt('named', 'Tell only the people who are on it.', { cost: 'They will know that they are safe, and that others are not.', fx: [inc('hid_evidence'), rel('noah', { trust: 6 }), rel('sofia', { trust: 6 }), rel('victor', { respect: 5 }), rel('maya', { trust: -4 })], steps: [say('noah', 'So I get a bed. Because of a radio. And I just... know that? For a whole day?', { emotion: 'sad' })] }),
          opt('hide', 'Put it inside your jacket. Say nothing.', { cost: 'Maya has read it too.', fx: [inc('hid_evidence', 2), rel('maya', { trust: -12, resentment: 8 }), rel('adrian', { respect: 7 }), morale(3)], steps: [say('maya', 'That is what he would do. Put it in a jacket. Be polite about it.', { emotion: 'cold', shot: { on: 'maya', size: 'extreme' } })] }),
        ],
      }),
      say('maya', 'Wait. There is one more. The first name on the list.', { emotion: 'suspicious' }), music('none'),
      say('maya', '"Walter Finch. KEEP."', { emotion: 'suspicious', shot: { on: 'maya', size: 'close', move: 'push' } }),
      say('maya', 'And somebody wrote under it, by hand. "He must be alive when we reach the door."', { emotion: 'shock' }),
      when(here('walter'), [
        when(has('heard_song'), [think('Four rows in front of us, an old man is humming. He stops at the same place. He always stops at the same place.')], [think('Four rows in front of us, an old man is awake. He has been awake the whole time.')]),
        say('walter', 'Is there any tea left?', { emotion: 'afraid', shot: { on: 'walter', size: 'close', move: 'push' } }),
      ], [
        think('We all look at the empty seat. The hat is still on it. Nobody has touched it since Saint Oran.'),
        say('victor', 'Then God help whoever is behind that door.', { emotion: 'afraid', shot: { on: 'victor', size: 'extreme' } }),
      ]),
      fx(journal('Blackridge was not a rescue. It was a list. I have the list now, and some of us are on it.')),
      chapterEnd(),
    ]),
  ],
});
