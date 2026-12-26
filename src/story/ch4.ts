// Chapter 4 - THE PRICE OF SURVIVAL. A hot day hidden in the Calder hangar, then Ironhaven, Night 2.
// Everybody here has a price and a reason. At the end one cup of water is still full.
import { chapter, scene, title, stage, cut, say, you, think, narr, message, choose, opt, explore, spot, talk, task, when, fx, act, exit, sfx, music, mood, wait, flash, goto, chapterEnd, ration, rel, res, set, inc, evid, item, hp, morale, souls, status, promise, journal, objective, done, has, is, not, all, any, knows, bg, trusts, count, resIs, promised, here, relIs, die, hpIs } from '../engine/dsl';
import type { Cond, Step } from '../engine/types';
import { rest } from './rest';

const noPromise = (id: string): Cond => not(any(promised(id), promised(id, 'kept'), promised(id, 'broken')));
const grabbed = (what: string): Cond => any(has(`t.c4_sneak.${what}`), has(`t.c4_sneak_door.${what}`));
const knowsDeal: Cond = any(knows('adrian_messages'), knows('ronan_ledger'), has('c4_heard'));

const sneakWin: Step[] = [
  think('A steel ring, as wide as a plate. Push, a quarter turn, locked. This is the coupling.'),
  fx(set('c4_coupling'), res('fuel', 1)),
  when(grabbed('tool_bench'), [think('And a cutting torch. Small, heavy, half full. It goes under my coat.'), fx(item('cutting_torch'))]),
  when(grabbed('ledger'), [
    music('none'), sfx('paper'),
    think('Ronan\'s ledger. The last page is new. "Payment received. Hold Flight 702."'),
    think('"3A must not be harmed. 19A is wanted alive."'),
    think('19A. That is Tessa.'),
    fx(evid('ronan_ledger'), journal('Somebody paid Ronan to stop us. They want Walter safe and Tessa alive. Why Tessa?')),
  ]),
  when(grabbed('medical_crate'), [
    think('The medicine box has a name on it, in thick pen. "INES. DO NOT TOUCH."'),
    choose({ id: 'c4_ines_box', prompt: 'Two full packs. You are already holding them.', options: [
      opt('keep', 'Keep them. You have sick people too.', { cost: 'Ines is the woman with the burned arms.', fx: [res('medicine', 2), set('c4_took_ines'), morale(-3)], steps: [think('I turn the box around, so that I cannot read the name.')] }),
      opt('back', 'Put them back.', { cost: 'Nobody will ever know you did it.', fx: [rel('sofia', { respect: 3 })], steps: [think('I put them back exactly where they were. My own shelf is almost empty.')] }),
    ] }),
  ]),
];

const sneakLose: Step[] = [
  sfx('alarm_base'), music('confrontation'), fx(status('guard', 'nearby'), status('ronan', 'nearby')),
  act('guard', { mark: 'loading_door', pose: 'point', emotion: 'angry' }), act('ronan', { mark: 'center', emotion: 'cold' }),
  cut(
    { shot: { view: 'from_above', move: 'crane_down' }, dur: 2.2, sfx: 'gun_cock', flash: 'red' },
    { shot: { on: 'ronan', size: 'medium', move: 'push' }, dur: 4.6, sub: { who: 'ronan', text: 'I gave you fire and soup. Which of you had this idea?', emotion: 'cold' } },
  ),
  choose({ id: 'c4_caught', prompt: 'The guard lifts his rifle. Ronan waits for one name.', seconds: 12, onTimeout: 'silent', options: [
    opt('me', '"It was me."', { cost: 'He will make an example of you.', fx: [hp(-14), rel('marcus', { trust: 8, loyalty: 8 }), rel('claire', { trust: 6 }), rel('ethan', { trust: 8, loyalty: 8 })], steps: [
      sfx('punch'), flash('black', 0.4), think('I do not see the rifle turn around. I only feel the floor.'), say('ronan', 'Now we are even. Get up.', { emotion: 'tired' })] }),
    opt('adrian', '"Call Mr Vale. He can explain this."', { cost: 'You will owe him.', fx: [inc('adrian_power', 2), rel('adrian', { trust: 6, respect: -4 })], steps: [
      think('He needs less than one minute. He says "a misunderstanding". Ronan lets us walk.'), think('Adrian does not mention it afterwards. He just smiles at me, once.')] }),
    opt('grab', 'Take the rifle from him.', { cost: 'There are more rifles behind him.', steps: [sfx('punch'), think('I get both hands on it. For one second I think that it will work.'), say('ronan', 'Do not shoot! DO NOT ...', { emotion: 'shock' }), die('shot', 'You took one rifle. There were three more.')] }),
    opt('silent', 'Say nothing.', { cost: 'Then somebody else will say it for you.', fx: [morale(-4)], steps: [
      when(is('d.c4_ware', 'marcus'), [
        say('marcus', 'Mine. I have been to prison. This is what I do.', { emotion: 'cold', shot: { on: 'marcus', size: 'close' } }), sfx('punch'), sfx('body_fall'),
        act('marcus', { pose: 'hurt', emotion: 'pain' }), think('It was not his idea. He looks at me while they hit him, and he shakes his head: do not.'),
        fx(set('marcus_blamed'), set('marcus_past'), set('c4_hurt', 'marcus'), rel('marcus', { resentment: 6, respect: -6 })),
      ], [
        say('ethan', 'Me. It is always me, right? Ask anybody.', { emotion: 'afraid', shot: { on: 'ethan', size: 'close' } }), sfx('punch'), sfx('body_fall'),
        act('ethan', { pose: 'hurt', emotion: 'pain' }), think('He is twenty-one years old. He makes no sound at all.'),
        fx(set('c4_hurt', 'ethan'), rel('ethan', { resentment: 12, trust: -12 }), rel('claire', { resentment: 18, trust: -14 })),
        when(promised('claire_ethan'), [fx(promise('claire_ethan', 'broken')), think('I promised Claire. I said the words.')]),
      ]),
    ] }),
  ] }),
  say('ronan', 'No coupling. Fill it with buckets, or do not fill it.', { emotion: 'cold' }),
  when(is('ronan_state', 'ally'), [fx(set('ronan_state', 'neutral')), say('ronan', 'I liked you. That is the stupid part.', { emotion: 'sad' })], [fx(set('ronan_state', 'enemy'))]),
];

const oneOClock: Step[] = [
  say('ronan', 'It is one o\'clock. Open the door.', { emotion: 'cold', shot: { on: 'ronan', size: 'medium', move: 'push' } }),
  say('daniel', 'No.', { emotion: 'angry' }), sfx('gun_cock'),
  say('ronan', 'Your Mr Vale gave me his word. I look at the faces, you get the fuel.', { emotion: 'cold' }),
  say('daniel', 'He did what?', { emotion: 'shock' }),
  say('adrian', 'I kept us alive. I would do it again.', { emotion: 'cold' }),
];

export const ch4 = chapter({
  n: 4, title: 'THE PRICE OF SURVIVAL', place: 'Ironhaven Industrial Airport', time: '21:30', start: 'c4_hunters',
  blurb: 'A man with fuel, a man with a secret deal, and a passenger who will not be in her seat.',
  scenes: [
    // ================================================================ 0
    scene('c4_hunters', 'Who drives in the sun', [
      title(4, 'THE PRICE OF SURVIVAL', 'Hidden in the Calder hangar', 'Day 2, 13:20'),
      stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'none', view: 'window', cast: {
        daniel: { mark: 'aisle_front', pose: 'crouch', emotion: 'worried' }, adrian: { mark: 'seat_7c', emotion: 'worried' }, elena: { mark: 'aisle_mid', emotion: 'afraid' }, mother: { mark: 'seat_14a', emotion: 'afraid' }, girl: { mark: 'seat_14b', emotion: 'afraid' }, walter: { mark: 'seat_3a', emotion: 'worried' }, maya: { mark: 'seat_14d', emotion: 'suspicious' }, tessa: { mark: 'seat_19a', emotion: 'afraid' } } }),
      cut(
        { shot: { view: 'window', move: 'push' }, dur: 3.2, sfx: 'sun_hum' },
        { shot: { view: 'wide_back', move: 'static' }, dur: 3, sfx: 'truck' },
        { shot: { on: 'daniel', size: 'close', move: 'handheld' }, dur: 2.8, music: 'dread', sub: { who: 'daniel', text: 'Nobody moves. Nobody breathes.', emotion: 'afraid' } },
      ),
      think('It is the middle of the day. Outside, the light kills in a minute. And somebody is driving a car into our hangar.'),
      sfx('door_heavy'), sfx('footsteps', 0.5),
      say('guard', 'This is it. The number is right.', { emotion: 'cold', shot: { view: 'aisle_low', move: 'push' } }),
      say('guard2', 'Black glass, black coats, and I still feel it on my neck. Can we do this quickly?', { emotion: 'worried' }),
      say('guard', 'He wants two of them alive. The rest do not matter.', { emotion: 'cold', shot: { view: 'overhead', move: 'push' } }),
      think('Thirty-eight of us hear it. Everybody looks at everybody. Which two?'),
      sfx('phone_buzz'),
      think('Then, in the front rows, a phone buzzes. Once. Adrian puts his hand flat on his coat. His face does not move at all.'),
      say('guard2', 'Did you hear that?', { emotion: 'suspicious' }),
      think('Nell\'s tin cup has started to roll. It rolls slowly, along the metal floor, toward me.'),
      task({ kind: 'steady', id: 'c4_cup', title: 'Not one sound', brief: 'Catch the cup and hold it still. The metal floor carries every noise to the men outside.', level: 3, seconds: 20 }, [
        think('I hold it against my chest. My heart is louder than the cup.'),
        say('guard', 'Metal. It moves when it gets hot. Everything here is dying, even the plane.', { emotion: 'tired' }),
      ], [
        sfx('metal_bang'), wait(1),
        when(any(has('trapped_alive'), is('calder_deal', 'fair'), is('calder_deal', 'gave')), [
          say('crowd', 'Hey! Do not open that! They all died of something. We are burning it tonight!', { emotion: 'afraid' }),
          think('A voice from the workshop door. Somebody from Calder is lying for us, with the sun one step in front of their shoes.'),
        ], [
          sfx('gun_cock'), think('A hand pulls at the door from outside. Marcus holds the handle with both arms. His whole body shakes. The hand gives up.'),
        ]),
        fx(morale(-5), hp(-4)),
      ]),
      say('guard', 'It does not matter. Tonight they need fuel. There is only one place with fuel.', { emotion: 'cold' }),
      say('guard2', 'Then why are we here? We can wait at the place.', { emotion: 'tired' }),
      sfx('truck'), wait(1.2),
      say('daniel', 'Ironhaven. They mean Ironhaven.', { emotion: 'cold', whisper: true }),
      say('elena', 'Then we do not go there.', { emotion: 'afraid', whisper: true }),
      say('halloran', 'I have fuel for one hour, Elena. In one hour there is one place.', { emotion: 'tired', shot: { view: 'wide_front', move: 'push' } }),
      think('So tonight we will fly into the trap. The trap has the fuel.'),
      fx(objective('c4_two', 'Find out which two passengers they want alive'), journal('Men with black windows came to our plane at noon. They want two of us alive. They will wait at Ironhaven.')),
      goto('c4_day'),
    ]),

    // ================================================================ 1
    scene('c4_day', 'The white line', [
      stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'none', view: 'window', cast: {
        maya: { mark: 'seat_14d', emotion: 'tired' }, daniel: { mark: 'aisle_front', pose: 'sit', emotion: 'tired' }, claire: { mark: 'seat_14a', emotion: 'sad' }, ethan: { mark: 'seat_14b', pose: 'sleep' }, sofia: { mark: 'galley', emotion: 'tired' },
        marcus: { mark: 'aisle_back', pose: 'crouch', emotion: 'neutral' }, tessa: { mark: 'seat_19a', emotion: 'afraid' }, adrian: { mark: 'seat_7c', emotion: 'neutral' }, elena: { mark: 'aisle_mid', emotion: 'tired' } } }),
      cut(
        { shot: { view: 'overhead', move: 'static' }, dur: 2.8, sfx: 'metal_creak' },
        { shot: { on: 'elena', size: 'close', move: 'handheld' }, dur: 3.8, sub: { who: 'elena', text: 'Five more hours of daylight. Drink slowly.', emotion: 'tired' } },
        { shot: { view: 'wide_back', move: 'pull' }, dur: 3 },
      ),
      think('The metal roof ticks in the heat. Under one shade there is a white line, thin as a hair. Nobody sits near it.'),
      when(all(is('trapped_fate', 'refused'), not(has('trapped_alive'))), [think('Daniel has written a name on the back of his hand. "Sam". He writes it again when the sweat takes it away.')]),
      when(has('daniel_burned'), [think('Daniel opens a bottle with his teeth. His right hand is a white ball of bandages.')]),
      when(has('trapped_alive'), [think('On the seat next to me there is one red shoelace. Sam left it there. "For luck", the note says.')]),
      fx(hp(8)),
      when(here('amara'), [act('amara', { mark: 'rear_galley', pose: 'sit', emotion: 'tired' })]),
      explore({ id: 'c4_rest', objective: 'Too hot to sleep. There is time for four conversations before dark.', from: 'your_seat', actions: 4, leave: 'Close your eyes', talks: [
        talk('maya', [
          when(count('hid_evidence', '>=', 2), [
            say('maya', 'You keep things in your pockets. I can hear the paper when you walk.', { emotion: 'cold' }),
            think('She puts her recorder away before I sit down.'),
            choose({ id: 'c4_maya_pockets', prompt: 'She waits.', options: [
              opt('show', 'Show her everything you have.', { fx: [inc('shared_evidence'), inc('hid_evidence', -1), rel('maya', { trust: 14, loyalty: 6 }), set('c4_maya_open')], steps: [say('maya', 'Okay. Okay. Then you get to hear mine.', { emotion: 'relieved' })] }),
              opt('no', '"Everybody has secrets on this plane."', { fx: [rel('maya', { trust: -8, respect: 2 })], steps: [say('maya', 'Yes. And I write down who.', { emotion: 'cold' })] }),
            ] }),
          ], [fx(set('c4_maya_open'))]),
          when(has('c4_maya_open'), [
            when(knows('maya_recording'), [
              say('maya', 'You know the voice. You do not know the end. One ear each.', { emotion: 'suspicious' }),
              think('"I sent this to four offices," says the tired doctor. "The fourth one sent a car. I can see it from my window."'),
            ], [
              say('maya', 'One ear each. Do not make a face, people are watching.', { emotion: 'suspicious' }),
              think('A tired doctor speaks. "Her skin turned white. Then she stopped breathing. It was a normal sunny morning."'),
              say('maya', 'Look at the date.', { emotion: 'cold' }), you('That is five weeks before Vesper.', { emotion: 'shock' }), fx(evid('maya_recording')),
            ]),
            say('maya', 'I had it for five weeks. I was checking it. I wanted to be careful.', { emotion: 'sad' }),
            say('maya', 'How many people is careful?', { emotion: 'desperate', shot: { on: 'maya', size: 'extreme', move: 'push' } }),
            choose({ id: 'c4_maya_promise', prompt: 'She does not cry. She winds the cable around her finger.', options: [
              opt('promise', '"It will not be buried again. I promise."', { tag: 'promise', cost: 'One day this truth may cost somebody their life.', fx: [promise('maya_truth'), rel('maya', { trust: 14, loyalty: 12 })], steps: [when(is('d.c2_tell', 'maya'), [say('maya', 'You know where it is if I die. The life jacket. Do not be shy.', { emotion: 'warm' })], [say('maya', 'If I die, look in my life jacket. Nobody ever opens the life jacket.', { emotion: 'warm' })])] }),
              opt('panic', '"If people hear this now, they will panic."', { fx: [rel('maya', { trust: -6, respect: 4 })], steps: [say('maya', 'That is exactly what my editor said. He was very careful too.', { emotion: 'cold' })] }),
              opt('copy', '"Make a copy. Two people, two hiding places."', { need: trusts('maya', 55), lockedText: 'She would not trust you with a copy.', fx: [rel('maya', { trust: 8, respect: 8 }), inc('shared_evidence')], steps: [say('maya', 'You think like a thief. I mean that nicely.', { emotion: 'warm' })] }),
            ] }),
          ]),
        ]),
        talk('daniel', [
          when(promised('daniel_noone', 'broken'), [
            say('daniel', 'I am not sleeping. I am not talking either.', { emotion: 'cold' }),
            you('I made the choice you did not want to make.', { emotion: 'sad' }),
            say('daniel', 'I know. That is why I cannot shout at you. Go away.', { emotion: 'tired' }),
          ], [
            say('daniel', 'I was twenty-three. A car went into a river. Twelve of us stood on the bridge.', { emotion: 'sad' }),
            say('daniel', 'Everybody waited for somebody who knew what to do. I waited too.', { emotion: 'cold' }),
            choose({ id: 'c4_daniel', prompt: 'He rubs his thumb over an old scar.', options: [
              opt('who', '"Who was in the car?"', { fx: [rel('daniel', { trust: 9 })], steps: [say('daniel', 'A girl. The window was open. She was looking at us, one after another.', { emotion: 'sad', shot: { on: 'daniel', size: 'close' } }), say('daniel', 'I never waited again. I know it makes me hard to live with.', { emotion: 'tired' })] }),
              opt('wait', '"Sometimes waiting is right."', { fx: [rel('daniel', { respect: 7, trust: -2 })], steps: [say('daniel', 'Maybe. I have never been able to stand still long enough to find out.', { emotion: 'tired' })] }),
              opt('list', '"You cannot save everybody, Daniel."', { fx: [rel('daniel', { trust: -4, respect: 3 })], steps: [say('daniel', 'People always say that to me. It is always before, and never after.', { emotion: 'cold' })] }),
            ] }),
          ]),
        ]),
        talk('claire', [
          say('claire', 'Everybody asks about our mother. Nobody ever asks where our father was.', { emotion: 'tired' }),
          you('Where was he?'),
          say('claire', 'I told Ethan that he left us. It is not true. He was a drunk, and I sent him away.', { emotion: 'sad', whisper: true }),
          say('claire', 'Ethan thinks he was not worth staying for. Every stupid thing he does starts there.', { emotion: 'desperate' }),
          choose({ id: 'c4_claire', prompt: 'Ethan sleeps with his mouth open, one hand on her sleeve.', options: [
            opt('tell', '"Tell him before somebody else does."', { fx: [rel('claire', { respect: 7 })], steps: [say('claire', 'And if he hates me, here, where he cannot even leave the room?', { emotion: 'afraid' })] }),
            opt('keep', '"Leave it. He needs you more than he needs that."', { fx: [rel('claire', { trust: 7 })], steps: [say('claire', 'That is what I say every year.', { emotion: 'tired' })] }),
            opt('promise', '"If something happens to you, I will look after him."', { if: noPromise('claire_ethan'), tag: 'promise', cost: 'Ethan does not make this easy.', fx: [promise('claire_ethan'), rel('claire', { trust: 14, loyalty: 12 })], steps: [say('claire', 'Do not be nice to him. He will not believe it. Just be there.', { emotion: 'warm' })] }),
          ] }),
        ]),
        talk('sofia', [
          say('sofia', 'Three boxes. Pain. Infection. And this one is empty.', { emotion: 'tired' }),
          you('Then why is it on the shelf?', { emotion: 'suspicious' }),
          say('sofia', 'So that people see a full shelf.', { emotion: 'cold' }),
          when(bg('nurse'), [think('We did the same on my ward, in the bad winter. I do not say it. She knows.'), fx(rel('sofia', { trust: 6 }))]),
          choose({ id: 'c4_box', prompt: 'She is waiting to hear if you will talk about it.', options: [
            opt('keep', '"Leave the empty box there."', { cost: 'Somebody will count on it one day.', fx: [inc('hid_evidence'), rel('sofia', { trust: 8 }), morale(2)], steps: [say('sofia', 'Good. Now two of us are lying. That is easier.', { emotion: 'tired' })] }),
            opt('tell', '"They should know. All of them."', { fx: [inc('shared_evidence'), rel('sofia', { respect: 6, trust: -3 }), morale(-5)], steps: [say('sofia', 'Then you tell the woman in row 11. She thanks me for that box every morning.', { emotion: 'cold' })] }),
          ] }),
          you('At Calder you said you had seen it before. That skin.', { emotion: 'suspicious' }),
          say('sofia', 'I said ask me when I have slept. I have not slept.', { emotion: 'cold', shot: { on: 'sofia', size: 'close' } }),
        ]),
        talk('marcus', [
          think('He is repairing a seat nobody sits in. It takes him three tries to hold the screw.'),
          when(is('accused_wrong', 'marcus'), [say('marcus', 'You called me a thief in front of everybody. You were close. Wrong crime.', { emotion: 'cold' })], [say('marcus', 'You should know who is fixing your plane.', { emotion: 'sad' })]),
          say('marcus', 'I signed a paper. It said a building was safe. My boss needed it that day.', { emotion: 'cold' }),
          say('marcus', 'It fell on a Tuesday. Luis Prado. Jan Kovacs. I did four years for it.', { emotion: 'sad', shot: { on: 'marcus', size: 'close', move: 'push' } }),
          choose({ id: 'c4_marcus', prompt: 'He puts the screw in his pocket and waits.', options: [
            opt('knew', '"Did you know it was not safe?"', { fx: [rel('marcus', { respect: 8 })], steps: [say('marcus', 'I knew that I had not looked. It is the same thing. It took me four years to say that.', { emotion: 'sad' })] }),
            opt('fixed', '"You fixed this plane. That is what I know."', { fx: [rel('marcus', { trust: 10, loyalty: 8 })], steps: [say('marcus', 'I checked every screw twice. I always do, now.', { emotion: 'warm' })] }),
            opt('others', '"Who else knows?"', { fx: [rel('marcus', { trust: 3 }), rel('adrian', { trust: -4 })], steps: [say('marcus', 'Vale. I do not know how. He mentioned it yesterday. Very kindly.', { emotion: 'suspicious' }), think('Kindly. The way you show a man that you have a knife.')] }),
          ] }),
        ], { fx: [set('marcus_past')] }),
        talk('tessa', [
          think('Tessa sits in the row nobody wants. She looks left. She looks right. Then she puts one finger into the white line.'),
          sfx('sun_hum'), wait(1),
          think('One second. Two. Three. She pulls it back. The finger is pink. It should be white. It should be dead.'),
          say('tessa', 'You did not see that.', { emotion: 'afraid', shot: { on: 'tessa', size: 'extreme' } }),
          choose({ id: 'c4_tessa', prompt: 'She is holding her own finger like something she stole.', options: [
            opt('how', '"How long can you do that?"', { need: any(promised('tessa_secret'), has('knows_ethan_secret')), lockedText: 'She does not know if she can trust you with this.', fx: [evid('tessa_chart'), set('c4_tessa_told')], steps: [
              say('tessa', 'Nine minutes. Once. I was hanging up washing. Then there were doctors, and then a car outside my house every day.', { emotion: 'tired' }),
              say('tessa', 'It hurts, you know. It is not a superpower. It is just a very slow no.', { emotion: 'sad' })] }),
            opt('promise', '"I saw nothing."', { if: noPromise('tessa_secret'), tag: 'promise', cost: 'Sofia would want to know this. So would everybody.', fx: [promise('tessa_secret'), set('c4_tessa_told')], steps: [say('tessa', 'You are a bad liar. Thank you.', { emotion: 'relieved' })] }),
            opt('sofia', '"Sofia has to see this."', { cost: 'She came to this row so that nobody would see.', fx: [set('c4_tessa_sofia'), rel('sofia', { trust: 5 })], steps: [
              say('tessa', 'No. I have been a "this" before. Never again.', { emotion: 'angry' }), when(promised('tessa_secret'), [fx(promise('tessa_secret', 'broken')), say('tessa', 'You promised me. It was two days. You could not do two days.', { emotion: 'sad' })])] }),
          ] }),
        ]),
        talk('amara', [
          say('amara', 'I sleep for nine seconds. Then I wake up. My head is very exact.', { emotion: 'tired' }),
          when(all(has('amara_secret'), promised('amara_pell')), [
            say('amara', 'Daniel looks at me like I am a door. Should I tell them? Here? Now?', { emotion: 'afraid' }),
            choose({ id: 'c4_amara', prompt: 'It is her secret, but she is asking you.', options: [
              opt('now', '"Yes. I will sit next to you."', { fx: [promise('amara_pell', 'kept'), rel('amara', { trust: 10, loyalty: 10 }), rel('daniel', { respect: 4 })], steps: [
                think('She stands in the aisle and says it. All of it. Nine seconds. It takes less than one minute.'), think('A woman in row 12 moves her bag, so that Amara can sit down.')] }),
              opt('wait', '"Not yet. They are too tired to be fair."', { fx: [rel('amara', { trust: 4 })], steps: [say('amara', 'Yes. That is what I tell myself too.', { emotion: 'sad' })] }),
              opt('you', '"I will do it." Stand up and tell them for her.', { cost: 'She asked for your opinion. Not for your voice.', fx: [promise('amara_pell', 'broken'), inc('shared_evidence'), rel('amara', { trust: -14, resentment: 14 }), rel('daniel', { trust: 5 })], steps: [
                think('I say it well. Clearly, and quite kindly. Nobody shouts.'), say('amara', 'Those were my nine seconds. You did not even ask how I wanted to begin.', { emotion: 'cold' })] }),
            ] }),
          ], [say('amara', 'At Ironhaven, look for Ronan. He was a good man on the telephone. I do not know what he is now.', { emotion: 'worried' }), fx(set('c4_ronan_tip'))]),
        ], { if: here('amara') }),
      ] }),
      // Adrian's private offer
      act('adrian', { mark: 'your_seat', pose: 'sit', emotion: 'warm' }), music('mystery'),
      say('adrian', 'You are awake. Good. I want to say something once, and quietly.', { emotion: 'warm', shot: { on: 'adrian', size: 'medium', move: 'push' } }),
      say('adrian', 'Some people out there are still organised. They answer the phone. I have spoken with them.', { emotion: 'neutral' }),
      you('There is no signal.', { emotion: 'suspicious' }),
      say('adrian', 'Not for everybody.', { emotion: 'cold', shot: { on: 'adrian', size: 'extreme' } }),
      say('adrian', 'Tonight, at Ironhaven, let me speak first. When they ask who agrees with me, you nod.', { emotion: 'neutral' }),
      when(is('d.c3_first', 'work'), [say('adrian', 'At Calder you chose the many over the one. I need somebody who can do that.', { emotion: 'warm' })]),
      choose({ id: 'c4_offer', prompt: 'He speaks as if he were asking for the salt.', options: [
        opt('price', '"And what do I get?"', { cost: 'You will be part of something he has not explained.', fx: [inc('adrian_power'), inc('selfish'), rel('adrian', { trust: 12, loyalty: 6 })], steps: [say('adrian', 'One day there will be fewer seats than people. You will have a seat.', { emotion: 'cold' })] }),
        opt('open', '"Say it again. Louder. For everybody."', { fx: [rel('adrian', { resentment: 8, respect: 7 })], steps: [say('adrian', 'If everybody hears it, it is not worth anything any more.', { emotion: 'cold' })] }),
        opt('paid', '"What did you pay for your seat on this plane?"', { if: any(knows('altered_board'), knows('calder_log'), knows('pell_story')), tag: 'evidence', cost: 'He will know that you know something.', fx: [set('c4_paid'), rel('adrian', { fear: 10, resentment: 5 })], steps: [think('He smiles. The smile is half a second late.'), say('adrian', 'More than it was worth. Until yesterday.', { emotion: 'cold' })] }),
        opt('tell', 'Say you will think about it. Then tell Daniel.', { cost: 'Adrian can see you from his seat.', fx: [set('c4_told_daniel'), rel('daniel', { trust: 10 }), rel('adrian', { trust: -8, resentment: 8 })], steps: [say('daniel', 'He asked you to nod? He asked Marcus the same thing an hour ago.', { emotion: 'suspicious' })] }),
      ] }),
      goto('c4_takeoff'),
    ]),

    // ================================================================ 2
    scene('c4_takeoff', 'Night 2', [
      stage('flightdeck', { mood: 'night', ambience: 'flightdeck', music: 'none', view: 'windscreen', cast: { halloran: { mark: 'left_seat', emotion: 'tired' }, priya: { mark: 'right_seat', emotion: 'neutral' }, noah: { mark: 'doorway', emotion: 'worried' } } }),
      when(has('trapped_alive'), [
        say('radio', 'Calder to Flight 702. This is Sam. You are ... free to go? I do not know what pilots say.', { emotion: 'worried' }),
        say('halloran', 'That was perfect, Calder. Keep the light on for us.', { emotion: 'warm' }),
      ], [
        say('noah', 'Should we say something to Calder? Like goodbye? Nobody is answering. They could be busy.', { emotion: 'worried' }),
        say('priya', 'They are busy, Noah.', { emotion: 'sad' }),
      ]),
      stage('apron', { mood: 'night', ambience: 'tarmac_wind', view: 'takeoff' }),
      cut(
        { shot: { view: 'runway', move: 'static' }, dur: 2.4, sfx: 'engine_start' },
        { shot: { view: 'takeoff', move: 'pan_left' }, dur: 3.4, sfx: 'engine_takeoff', music: 'tension' },
      ),
      when(is('calder_deal', 'took'), [cut({ shot: { view: 'wide', move: 'pull' }, dur: 3.4, sfx: 'power_down' }), think('Behind us the lights of Calder go out, one window after another.')]),
      when(resIs('fuel', '<', 2), [
        stage('flightdeck', { mood: 'alert', ambience: 'flightdeck', music: 'dread', view: 'panel', cast: { halloran: { mark: 'left_seat', emotion: 'cold' }, priya: { mark: 'right_seat', emotion: 'afraid' } } }),
        cut(
          { shot: { view: 'panel', move: 'handheld' }, dur: 2.2, sfx: 'alarm_low' },
          { shot: { on: 'priya', size: 'close', move: 'shake' }, dur: 4.6, sub: { who: 'priya', text: 'The needle is not moving. It is lying down.', emotion: 'afraid' } },
          { shot: { on: 'halloran', size: 'extreme' }, dur: 4.2, sfx: 'power_down', sub: { who: 'halloran', text: 'I can see their fire. Glide. Do not breathe.', emotion: 'cold' } },
        ),
        fx(res('fuel', -2), hp(-10), morale(-9), souls(-1), set('c4_fumes')),
      ], [fx(res('fuel', -2))]),
      when(count('crew_tired', '>=', 2), [
        stage('flightdeck', { mood: 'night', ambience: 'flightdeck', music: 'none', shot: { on: 'halloran', size: 'close' }, cast: { halloran: { mark: 'left_seat', pose: 'sleep' }, priya: { mark: 'right_seat', emotion: 'afraid' } } }),
        say('priya', 'Captain? Rhys? Rhys, wake up, that is the ground!', { emotion: 'shock' }), fx(hp(-6), morale(-4)),
        think('Two hungry pilots, two nights without sleep. We land on one wheel, then on the other.'),
      ]),
      stage('cabin', { mood: 'night', ambience: 'cabin', music: 'unease', view: 'wide_back', cast: { claire: { mark: 'seat_14a', emotion: 'worried' }, ethan: { mark: 'seat_14b', emotion: 'suspicious' }, daniel: { mark: 'aisle_front', emotion: 'cold' }, elena: { mark: 'galley', emotion: 'worried' }, passenger1: { mark: 'aisle_mid', emotion: 'afraid' }, girl: { mark: 'your_seat', emotion: 'tired' } } }),
      say('passenger1', 'In the hangar I was asleep in the back. They say somebody was outside. Was it help?', { emotion: 'worried', to: 'you', shot: { on: 'passenger1', size: 'medium', move: 'push' } }),
      say('daniel', 'Tell him, or do not. But decide it now. In twenty minutes they will all look at a man with a rifle.', { emotion: 'cold', whisper: true, to: 'you' }),
      choose({ id: 'c4_warn', prompt: 'Half of the plane was asleep. They do not know that we are flying into a trap.', options: [
        opt('tell', 'Tell them all. "Somebody is waiting for us there."', { cost: 'Frightened people look for somebody to give away.', fx: [inc('shared_evidence'), morale(-5), rel('elena', { trust: 5 }), rel('claire', { trust: 5 }), rel('adrian', { resentment: 5 })], steps: [
          sfx('crowd_murmur'), say('passenger1', 'Two of us? Then let them have the two! Who is it?', { emotion: 'desperate' }), think('Nobody says "me". But in row 19 a belt clicks shut.')] }),
        opt('hide', '"It was nothing. Go back to sleep."', { tag: 'lie', cost: 'They will find out at the gate, and they will know that you knew.', fx: [inc('hid_evidence'), rel('daniel', { respect: 3 }), rel('claire', { trust: -4 })], steps: [
          say('passenger1', 'Oh, good. Thank you. I will tell my wife.', { emotion: 'relieved' }), think('He tells her. She smiles at me across the aisle. I smile back.')] }),
      ] }),
      goto('c4_gate'),
    ]),

    // ================================================================ 3
    scene('c4_gate', 'Ironhaven', [
      stage('iron_yard', { mood: 'night', ambience: 'depot_night', music: 'none', view: 'gate', label: 'IRONHAVEN', cast: {
        ronan: { mark: 'gate', emotion: 'cold' }, dace: { mark: 'pump', emotion: 'worried' }, guard: { mark: 'catwalk', pose: 'point', emotion: 'cold' }, daniel: { mark: 'center', emotion: 'suspicious' }, adrian: { mark: 'truck', emotion: 'neutral' }, sofia: { mark: 'office_steps', emotion: 'worried' }, marcus: { mark: 'fence', emotion: 'suspicious' }, claire: { mark: 'tank', emotion: 'worried' } } }),
      cut(
        { shot: { view: 'tanks', move: 'pan_right' }, dur: 2.8, sfx: 'wind_gust' },
        { shot: { view: 'gate', move: 'static' }, dur: 2, sfx: 'switch', flash: 'white', music: 'tension' },
        { shot: { view: 'catwalk', move: 'push' }, dur: 2.2, sfx: 'gun_cock' },
        { shot: { on: 'ronan', size: 'medium', move: 'push' }, dur: 3.6, sub: { who: 'ronan', text: 'That is far enough. Hands. Slowly.', emotion: 'cold' } },
      ),
      when(has('c4_fumes'), [say('ronan', 'You came in with no engines. So you are very brave, or very empty.', { emotion: 'suspicious' })]),
      say('daniel', 'We need fuel. We have children on board.', { emotion: 'cold', pose: 'hands_up' }),
      say('ronan', 'Everybody has children on board.', { emotion: 'tired' }),
      when(is('calder_deal', 'took'), [say('ronan', 'Calder went dark tonight. I heard it on the radio. Somebody took the fuel out of their lamp.', { emotion: 'cold' }), say('ronan', 'Somebody with a plane.', { emotion: 'angry' })]),
      when(any(is('calder_deal', 'fair'), is('calder_deal', 'gave')), [say('ronan', 'Calder says you left them their light. That is the only reason my gun is pointing at the ground.', { emotion: 'suspicious' }), fx(set('c4_ronan_warm'))]),
      when(has('c4_ronan_tip'), [think('A good man on the telephone, Amara said. I try to hear that man behind this one.')]),
      say('ronan', 'Who speaks for you?', { emotion: 'cold' }),
      choose({ id: 'c4_speaker', prompt: 'Forty people behind you. One question.', options: [
        opt('daniel', '"Daniel does."', { cost: 'Ronan hates uniforms. Daniel still wears his, on the inside.', fx: [rel('daniel', { trust: 7, loyalty: 5 })], steps: [say('ronan', 'You stand like police.', { emotion: 'suspicious' }), say('daniel', 'Ambulance.', { emotion: 'cold' }), say('ronan', 'Then you are late.', { emotion: 'sad' })] }),
        opt('adrian', '"Adrian does."', { fx: [inc('adrian_power'), rel('adrian', { trust: 8 }), rel('daniel', { resentment: 6 }), set('c4_name')], steps: [say('ronan', 'Mr Vale.', { emotion: 'neutral' }), say('adrian', 'We have not met.', { emotion: 'cold' }), think('Nobody told Ronan his last name.')] }),
        opt('you', '"I do."', { fx: [inc('led_group'), rel('daniel', { respect: 5 }), rel('adrian', { respect: 5 })], steps: [say('ronan', 'You look terrible. Good. Rested people lie better.', { emotion: 'tired' })] }),
      ] }),
      say('ronan', 'Yesterday nine planes came. I filled them all. I did not ask for anything.', { emotion: 'tired' }),
      say('ronan', 'The last one left with my hose still locked in its wing. It pulled the valve off the tank.', { emotion: 'cold', shot: { on: 'ronan', size: 'close', move: 'push' } }),
      say('ronan', 'Two of my people were standing there. So now I ask first.', { emotion: 'cold' }),
      say('sofia', 'Are they alive?', { emotion: 'worried' }), say('ronan', 'One of them.', { emotion: 'sad' }),
      say('ronan', 'We were forty here. Now we are fourteen. I want medicine. I want tools.', { emotion: 'tired' }),
      say('ronan', 'And at one o\'clock I walk through your plane and look at every face.', { emotion: 'cold' }),
      say('daniel', 'Why every face?', { emotion: 'suspicious' }), say('ronan', 'Because I said so.', { emotion: 'cold', shot: { on: 'ronan', size: 'extreme' } }),
      think('He is a bad liar. He looked at his shoes first.'),
      when(is('d.c4_warn', 'hide'), [say('claire', 'You knew they would be waiting. You told that man it was nothing.', { emotion: 'cold', whisper: true, to: 'you' }), fx(rel('claire', { trust: -3 }))]),
      fx(objective('c4_fuel', 'Get enough fuel to leave Ironhaven before sunrise')),
      goto('c4_yard'),
    ]),

    // ================================================================ 4
    scene('c4_yard', 'Fourteen people', [
      stage('iron_yard', { mood: 'night', ambience: 'depot_night', music: 'unease', view: 'barrel', cast: {
        ronan: { mark: 'barrel', emotion: 'tired' }, dace: { mark: 'pump', pose: 'crouch', emotion: 'worried' }, guard: { mark: 'catwalk', emotion: 'suspicious' }, adrian: { mark: 'office_steps', emotion: 'neutral' }, sofia: { mark: 'center', emotion: 'worried' }, marcus: { mark: 'fence', emotion: 'suspicious' } } }),
      say('ronan', 'Warm yourselves. Do not touch anything. My people are tired, and tired people shoot badly.', { emotion: 'cold' }),
      explore({ id: 'c4_yard_walk', objective: 'Look around while Ronan thinks. Four things, before the guard notices.', from: 'center', actions: 4, leave: 'Go to Ronan', spots: [
        spot('barrel', 'The people at the fire', [
          think('Thirteen people around one barrel. One woman holds her arms away from her body. Wet cloth, from the hands to the shoulders.'),
          say('sofia', 'She turned the burning valve off with her hands. Her name is Ines.', { emotion: 'worried', whisper: true }),
          choose({ id: 'c4_ines', prompt: 'Ines looks at Sofia\'s bag. She does not ask.', options: [
            opt('give', 'Give her medicine. Ask for nothing.', { need: resIs('medicine', '>=', 1), lockedText: 'You have no medicine.', cost: '1 medicine, and nothing to bargain with later.', fx: [res('medicine', -1), set('c4_helped_ines'), rel('sofia', { trust: 10, loyalty: 6 }), rel('claire', { trust: 4 })], steps: [think('She sleeps before Sofia has finished. An old man puts a bowl of soup in my hands.'), fx(res('food', 1))] }),
            opt('wait', '"Tell Ronan we can help her. For fuel."', { cost: 'She hears you say it.', fx: [set('c4_ines_offer'), rel('adrian', { respect: 6 }), rel('sofia', { trust: -4 })], steps: [say('sofia', 'You are right. I hate how fast you were.', { emotion: 'cold' })] }),
          ] }),
        ]),
        spot('notice_board', 'The list on the wall', [
          think('Forty names. Twenty-six have a line through them. The last two lines are thick, as if the pen did not want to stop.'),
          think('Under it, one printed page: "HOLD 702 UNTIL CHECKED. PAYMENT AFTER. V."'),
          when(is('d.c3_reply', 'nobody'), [think('And in pen: "Calder says they are all dead. Check anyway."')]),
          think('So this is how they wait. They do not even come themselves. They rent somebody hungry.'),
        ], { fx: [journal('Someone signs as "V." and pays people to hold our plane.')] }),
        spot('office_window', 'A voice behind the office window', [
          act('adrian', { mark: 'office_steps', pose: 'radio' }),
          say('adrian', 'He is healthy. Row three, as agreed.', { emotion: 'neutral', whisper: true }),
          say('radio', 'And the others?', { emotion: 'cold' }),
          say('adrian', 'The others do not know that they are the others.', { emotion: 'cold', whisper: true, shot: { view: 'wide', move: 'push' } }),
          think('A chair moves. I walk on, and I look at the sky like a tourist.'),
        ], { fx: [set('c4_heard')] }),
        spot('fence_gap', 'A van behind the fence', [
          think('A black van with black windows. I know the sound this engine makes. It was in our hangar today.'),
          think('There is a half circle on the door, very small.'),
          think('Inside, three seats have belts. The fourth one has straps.'),
          when(knows('jonah_tag'), [think('The same half circle as on the stranger\'s bag.')]),
        ], { fx: [set('c4_van')] }),
        spot('truck_cab', 'The gate truck', [
          think('Two batteries and some water. And a road map. Every town in the east has a cross.'),
          think('One cross is so deep that the paper is torn. Next to it, a phone number and "Mum".'),
        ], { fx: [res('battery', 1), res('water', 2)] }),
        spot('crate', 'A box of cans', [
          think('Twelve cans of peaches. A note: "For Sunday. All of us, or nobody. R."'),
          choose({ id: 'c4_peaches', prompt: 'The guard is lighting a cigarette.', options: [
            opt('take', 'Take six.', { cost: 'Fourteen people are waiting for Sunday.', fx: [res('food', 3), set('c4_stole_food'), inc('selfish')], steps: [think('They are heavy, and they make a small noise with every step.')] }),
            opt('leave', 'Leave them.', { fx: [morale(1), hp(1)], steps: [think('I did not know that anybody still had a Sunday.')] }),
          ] }),
        ]),
      ], talks: [
        talk('dace', [
          say('dace', 'Do not look at me. Look at the pump. Say something about the pump.', { emotion: 'afraid', whisper: true }),
          you('Nice pump.', { emotion: 'neutral' }),
          say('dace', 'Our hose does not lock onto your wing. The part that fits is in the warehouse, row B.', { emotion: 'worried', whisper: true }),
          say('dace', 'He will not tell you. If you have it, you can leave. He was paid so that you cannot.', { emotion: 'worried', whisper: true }),
          say('dace', 'I have a motorbike behind the fence. It needs a battery. I want to be gone by morning.', { emotion: 'desperate' }),
          choose({ id: 'c4_dace', prompt: 'He is twenty-four, and he has not washed the smoke out of his hair.', options: [
            opt('battery', 'Give him a battery.', { need: resIs('battery', '>=', 1), lockedText: 'You have no battery.', cost: '1 battery. And Ronan loses the only man who can fix his pumps.', fx: [res('battery', -1), set('dace_ally')], steps: [say('dace', 'The side door. I am going to forget to lock it.', { emotion: 'relieved', whisper: true })] }),
            opt('come', '"Come with us instead."', { cost: 'He will say no. And he will know how much you wanted him.', fx: [morale(1)], steps: [say('dace', 'I pulled two people away from a plane yesterday. No. No planes.', { emotion: 'sad' })] }),
            opt('sell', 'Tell Ronan that his mechanic is leaving.', { cost: 'Ronan will thank you. Dace will not.', fx: [set('c4_sold_dace'), inc('selfish')], steps: [think('Ronan listens. He nods. He walks to the fence and takes a key out of the motorbike.'), say('dace', 'I was nice to you.', { emotion: 'shock' })] }),
          ] }),
        ]),
      ] }),
      goto('c4_table'),
    ]),

    // ================================================================ 5
    scene('c4_table', 'What do I get', [
      stage('iron_yard', { mood: 'night', ambience: 'depot_night', music: 'tension', view: 'barrel', cast: {
        ronan: { mark: 'barrel', emotion: 'cold' }, daniel: { mark: 'center', emotion: 'suspicious' }, adrian: { mark: 'truck', emotion: 'neutral' }, sofia: { mark: 'office_steps', emotion: 'worried' }, marcus: { mark: 'pump', emotion: 'neutral' }, guard: { mark: 'catwalk', emotion: 'cold' } } }),
      when(has('c4_helped_ines'), [say('ronan', 'Ines says one of you gave her medicine and asked for nothing.', { emotion: 'suspicious' }), say('ronan', 'I have been looking for the trick for one hour.', { emotion: 'tired' })]),
      when(has('c4_ines_offer'), [say('ronan', 'You looked at her arms, and you thought about fuel. I am not angry. I did the same with you.', { emotion: 'cold', to: 'you' })]),
      when(has('c4_told_daniel'), [say('daniel', 'I know what Adrian asked you to do tonight. I am watching his head. If it nods, I stand up.', { emotion: 'cold', whisper: true, to: 'you' })]),
      when(has('c4_stole_food'), [say('ronan', 'There were twelve cans in that box. I can count to twelve.', { emotion: 'cold', to: 'you' })]),
      when(has('c4_sold_dace'), [say('ronan', 'You told me about the boy. That was useful. I do not like you for it.', { emotion: 'cold', to: 'you' })]),
      say('ronan', 'So. What do I get?', { emotion: 'cold' }),
      say('sofia', 'If we give him our medicine, the next sick person on that plane dies of something stupid.', { emotion: 'worried', whisper: true }),
      say('marcus', 'His pump is dying. I can hear it. Maybe I can fix it. Maybe I kill it.', { emotion: 'neutral' }),
      say('adrian', 'Give me five minutes alone with him. You will have your fuel.', { emotion: 'warm' }),
      say('daniel', 'Alone. Of course.', { emotion: 'suspicious' }),
      choose({ id: 'c4_approach', major: true, prompt: 'How do you pay Ronan?',
        stakes: ['Without fuel you do not leave.', 'If the sun finds you here, there is no hangar.', 'He has rifles. He also has Ines, and thirteen others.'], options: [
          opt('truth', 'Open every box. Show him how little you have.', { cost: 'He will know exactly how weak you are.', fx: [rel('daniel', { resentment: 4 }), rel('claire', { trust: 5 }), rel('elena', { trust: 5 }), inc('shared_evidence')], steps: [
            think('He looks into Sofia\'s third box, the empty one. He looks for a long time.'),
            say('ronan', 'People always tell me the box is full.', { emotion: 'sad' }),
            when(any(has('c4_helped_ines'), has('c4_ronan_warm')), [fx(set('ronan_state', 'ally'), res('fuel', 1)), say('ronan', 'One hour of fuel. Because of Ines, and because of Calder. Not because of you.', { emotion: 'tired' })], [
              fx(set('ronan_state', 'neutral')), say('ronan', 'I believe you. It does not fill my tank.', { emotion: 'cold' })])] }),
          opt('medicine', 'Give him medicine for Ines and the others.', { need: resIs('medicine', '>=', 2), lockedText: 'You do not have two packs of medicine.', cost: '2 medicine.', fx: [res('medicine', -2), res('fuel', 1), set('ronan_state', 'ally'), rel('sofia', { resentment: 5 })], steps: [
            say('ronan', 'She will keep her hands. Do you know what that is here? That is a miracle.', { emotion: 'relieved' }), say('sofia', 'Two packs. I will remember tonight when I need them.', { emotion: 'cold', whisper: true })] }),
          opt('repair', 'Help Marcus fix the pump.', { cost: 'If you break it, nobody here has fuel again.', fx: [rel('marcus', { trust: 6 })], steps: [
            task({ kind: 'wires', id: 'c4_pump', title: 'Ronan\'s last pump', brief: 'Connect the burned wires in the right order. Fourteen people are watching your hands.', level: 3 }, [
              sfx('pump'), fx(res('fuel', 1), set('ronan_state', 'ally'), rel('marcus', { trust: 5, respect: 6 })),
              say('ronan', 'Listen to that. I forgot that it could sound like that.', { emotion: 'warm' }),
            ], [
              sfx('sparks'), sfx('power_down'), fx(hp(-7), set('ronan_state', 'neutral')),
              say('marcus', 'That was me. My hand. I told them the wrong wire.', { emotion: 'sad' }), think('It was not his hand. It was mine. He says it before I can open my mouth.'), fx(set('marcus_blamed')),
              say('ronan', 'So now I have fourteen people and no pump.', { emotion: 'cold' }),
            ]),
          ] }),
          opt('adrian', 'Let Adrian talk to him alone.', { cost: 'You will not hear what he promises.', fx: [inc('adrian_power', 2), res('fuel', 1), set('ronan_state', 'neutral'), rel('adrian', { trust: 10 }), rel('daniel', { trust: -8 })], steps: [
            wait(1.2), think('Four minutes. They shake hands. Ronan wipes his hand on his coat afterwards.'), say('adrian', 'You see? No blood. No drama.', { emotion: 'warm' }), think('Ronan does not look at any of us.')] }),
          opt('threat', '"We are forty. You are fourteen."', { cost: 'Somebody will believe you.', fx: [res('fuel', 1), set('ronan_state', 'enemy'), inc('led_group'), rel('claire', { fear: 12 }), rel('daniel', { respect: 3 }), rel('elena', { fear: 8 })], steps: [
            say('ronan', 'There it is. I was waiting for the real one of you.', { emotion: 'cold' }), think('He gives us one hour of fuel. He does it with his left hand. The right one stays on the rifle.')] }),
        ] }),
      say('ronan', 'That was for the fuel. The faces, I still want. One o\'clock.', { emotion: 'cold' }),
      goto('c4_coat'),
    ]),

    // ================================================================ 6
    scene('c4_coat', 'The buzzing coat', [
      stage('cabin', { mood: 'night', ambience: 'cabin_quiet', music: 'none', view: 'wide_front', cast: {
        maya: { mark: 'aisle_mid', emotion: 'suspicious' }, walter: { mark: 'seat_3a', pose: 'sleep' }, elena: { mark: 'galley', emotion: 'tired' }, tessa: { mark: 'seat_19a', emotion: 'worried' } } }),
      think('The plane is almost empty. Adrian\'s coat lies over his seat.'),
      sfx('phone_buzz'), wait(0.8),
      think('The coat is buzzing. No phone has had a signal since Vesper.'),
      choose({ id: 'c4_coat_pick', prompt: 'It buzzes again.', options: [
        opt('alone', 'Read it alone.', { cost: 'Then you are the only one who knows.', fx: [set('c4_read'), inc('hid_evidence')], steps: [think('I stand with my back to the cabin.')] }),
        opt('maya', 'Read it with Maya.', { cost: 'Maya does not keep secrets. She keeps recordings.', fx: [set('c4_read'), inc('shared_evidence'), rel('maya', { trust: 10, loyalty: 6 })], steps: [say('maya', 'I love rich people. They never lock anything.', { emotion: 'suspicious' })] }),
        opt('leave', 'Leave it. It is not yours.', { cost: 'You will never know who still has a signal.', fx: [rel('adrian', { respect: 5 }), set('c4_left_coat')], steps: [think('It buzzes four more times. Then it stops, like something that has given up on me.')] }),
      ] }),
      when(has('c4_read'), [
        sfx('beep_ok'), message('G. VOSS', 'Is 3A on board and healthy?'), message('ADRIAN VALE', 'Yes. He suspects nothing.'), message('G. VOSS', 'Ronan opens the plane at one. Your place is confirmed, Adrian.'),
        fx(evid('adrian_messages'), journal('Adrian writes to a man called G. Voss. He is selling us, or one of us.')), music('dread'),
        think('3A. Walter sleeps with his glasses in his hand. Somebody has put a blanket over his knees.'),
        task({ kind: 'deduce', id: 'c4_deduce', title: 'What did Adrian do?', brief: 'Choose only the facts that prove it.', level: 2, claim: 'Adrian used somebody on this plane to pay for his own place.', clues: [
          { text: 'Voss asks: "Is 3A on board and healthy?"', proof: true },
          { text: 'Voss writes: "Your place is confirmed, Adrian."', proof: true },
          { text: 'He told somebody: "Row three, as agreed."', proof: true, needs: has('c4_heard') },
          { text: 'Ronan knew his last name before we said it.', proof: true, needs: has('c4_name') },
          { text: 'A voice asked Calder if "the old man" was alive.', proof: true, needs: knows('pell_story') },
          { text: 'He wears an expensive coat.' },
          { text: 'He argues with Daniel every day.' },
          { text: 'He did not sleep last night.' },
        ] }, [think('He did not pay with money. He paid with an old man.'), fx(rel('adrian', { fear: 6 }))], [think('It smells wrong. But I cannot say exactly what he sold, or to whom.')]),
        act('adrian', { mark: 'aisle_front', emotion: 'cold' }), music('none'),
        say('adrian', 'You have read it. Good. That saves time.', { emotion: 'cold', shot: { on: 'adrian', size: 'medium', move: 'push' } }),
        when(has('c4_paid'), [say('adrian', 'This afternoon you asked what I paid for my seat. Now you know. I wish you had been less clever.', { emotion: 'tired' })]),
        say('adrian', 'I bought a seat. The price was that an old man arrives alive. Which part of that hurts him?', { emotion: 'neutral' }),
        you('What do they want from him?', { emotion: 'suspicious' }),
        say('adrian', 'I asked once. They stopped being polite. So I stopped asking.', { emotion: 'worried', shot: { on: 'adrian', size: 'close' } }),
        say('adrian', 'You can shout it now, and we get rifles. Or you wait, and we get fuel.', { emotion: 'cold' }),
        choose({ id: 'c4_adrian_talk', prompt: 'He holds out his hand for the phone.', options: [
          opt('one', '"I decide at one o\'clock. Not you."', { fx: [rel('adrian', { respect: 9, fear: 6 })], steps: [say('adrian', 'You are better at this than Daniel.', { emotion: 'cold' })] }),
          opt('list', '"Put my name on your list."', { cost: 'You would have a place. You would also have a price.', fx: [inc('selfish'), inc('adrian_power'), rel('adrian', { trust: 10, loyalty: 6 })], steps: [say('adrian', 'It is already there. I wrote it yesterday.', { emotion: 'warm', shot: { on: 'adrian', size: 'extreme' } })] }),
          opt('walter', '"Wake him up. Tell him yourself."', { fx: [rel('adrian', { resentment: 5, respect: 3 }), set('c4_adrian_shame')], steps: [think('Adrian looks at Walter for a long time.'), say('adrian', 'He wished me good morning today. He asked about my daughters.', { emotion: 'sad' })] }),
        ] }),
      ], [
        act('adrian', { mark: 'aisle_front', emotion: 'suspicious' }), say('adrian', 'Were you looking for something?', { emotion: 'suspicious' }), you('Your coat was making a noise.', { emotion: 'neutral' }),
        say('adrian', 'And you did not look. How unusual.', { emotion: 'warm' }), think('He is right. It is unusual. I hope it is not stupid.'),
      ]),
      goto('c4_soup'),
    ]),

    // ================================================================ 6b (quiet)
    scene('c4_soup', 'For Sunday', [
      stage('iron_yard', { mood: 'night', ambience: 'depot_night', music: 'sorrow', view: 'barrel', cast: { ronan: { mark: 'barrel', pose: 'sit', emotion: 'tired' }, girl: { mark: 'center', emotion: 'neutral' }, mother: { mark: 'office_steps', emotion: 'worried' }, dace: { mark: 'pump', emotion: 'tired' } } }),
      think('Ronan\'s people have made soup. It is mostly water. They give the first bowl to Nell.'),
      say('girl', 'Why do you have a gun if you are nice?', { emotion: 'neutral', to: 'ronan', shot: { two: ['ronan', 'girl'], move: 'push' } }),
      say('ronan', 'Because I was nice yesterday.', { emotion: 'tired', to: 'girl' }),
      say('ronan', 'I have one like that. Bigger. Edda is nineteen. She was in the city in the north when it started.', { emotion: 'sad', to: 'you' }),
      you('Is she alive?'),
      say('ronan', 'A man says so, on the radio. She is on his list, he says. Every plane I stop for him, her name goes up one line.', { emotion: 'cold', shot: { on: 'ronan', size: 'close', move: 'push' } }),
      you('Do you believe him?'),
      say('ronan', 'No. But every night, from ten o\'clock until I fall asleep, I believe him a little.', { emotion: 'sad' }),
      choose({ id: 'c4_edda', prompt: 'He gives you half of his bread. His hand is on the rifle again before you can say thank you.', options: [
        opt('look', '"If I meet an Edda, I will tell her where you are."', { cost: 'One more person to look for, in a world full of them.', fx: [set('edda', 'asked'), hp(3), objective('edda', 'Look for Edda, Ronan\'s daughter, in the north')], steps: [
          say('ronan', 'She bites her nails. She will say she does not. Tell her it is Sunday every day here until she comes.', { emotion: 'desperate' })] }),
        opt('truth', '"People on that list are not saved. They are used."', { need: any(knows('calder_log'), knows('pell_story'), knows('jonah_tag'), knows('adrian_messages')), lockedText: 'You feel it. You cannot prove it.', tag: 'evidence', cost: 'You take away the only thing that lets him sleep.', fx: [set('c4_ronan_warm'), rel('sofia', { respect: 3 })], steps: [
          think('He does not shout. He looks at the fire until the fire is lower.'), say('ronan', 'I know. I know it. Please do not say it to the others.', { emotion: 'pain' })] }),
        opt('eat', 'Say nothing. Eat the bread.', { fx: [hp(5)], steps: [think('It is good bread. That is the worst part of the evening so far.')] }),
      ] }),
      goto('c4_ware_plan'),
    ]),

    // ================================================================ 7
    scene('c4_ware_plan', 'Row B', [
      stage('iron_yard', { mood: 'night', ambience: 'depot_night', music: 'unease', view: 'tanks', cast: { marcus: { mark: 'fence', pose: 'crouch', emotion: 'suspicious' }, ethan: { mark: 'truck', emotion: 'neutral' }, ronan: { mark: 'barrel', emotion: 'tired' }, guard: { mark: 'catwalk', emotion: 'tired' } } }),
      say('marcus', 'See the red lights? That warehouse has a coupling that fits our wing.', { emotion: 'suspicious', whisper: true }),
      say('marcus', 'With it, we fill the tank in twenty minutes. Without it, we climb on the wing with buckets.', { emotion: 'worried', whisper: true }),
      when(any(has('ethan_tied'), is('ethan_case', 'searched')), [say('ethan', 'You need a thief now? Two days ago you had such a strong opinion about thieves.', { emotion: 'angry' })], [say('ethan', 'I am small, I am quiet, and nobody expects anything from me. Use it.', { emotion: 'neutral' })]),
      choose({ id: 'c4_ware', major: true, prompt: 'The guard walks away from the red door every three minutes.',
        stakes: ['The coupling means more fuel, tonight.', 'Ronan has already been robbed by people with a plane.', 'If you are caught, somebody will pay for it.'], options: [
          opt('ask', 'Go to Ronan and ask him for it.', { need: any(is('ronan_state', 'ally'), resIs('parts', '>=', 1)), lockedText: 'He does not trust you, and you have no parts to trade.', cost: 'You show him what you need most.', fx: [set('c4_coupling'), res('fuel', 1), rel('daniel', { respect: 5 })], steps: [
            when(is('ronan_state', 'ally'), [say('ronan', 'You could have stolen it. The door is bad. I was watching if you would.', { emotion: 'warm' })], [fx(res('parts', -1)), say('ronan', 'One part for one part. Finally somebody who understands trade.', { emotion: 'tired' })]),
            say('ronan', 'Unlock it before you leave. Do you hear me? Before. You. Leave.', { emotion: 'desperate' })], goto: 'c4_split' }),
          opt('marcus', 'Go in with Marcus.', { cost: 'He knows the part. He has the most to lose.', fx: [rel('marcus', { trust: 6 })], steps: [say('marcus', 'If it goes bad, you do not know me. Understood?', { emotion: 'cold' })] }),
          opt('ethan', 'Go in with Ethan.', { cost: 'He is faster. Claire does not know.', fx: [rel('ethan', { trust: 9, respect: 6 })], steps: [say('ethan', 'Do not tell her. Not even if it goes well.', { emotion: 'worried' })] }),
          opt('leave', 'No. We do not rob these people.', { cost: 'Buckets. Less fuel, and tired arms.', fx: [rel('claire', { trust: 6 }), rel('elena', { trust: 5 }), rel('marcus', { resentment: 4 }), morale(2), set('c4_no_theft')], steps: [say('marcus', 'That is a nice thing to say, on the ground.', { emotion: 'cold' })], goto: 'c4_split' }),
        ] }),
      stage('iron_warehouse', { mood: 'dark', ambience: 'warehouse', music: 'tension', view: 'from_above', cast: {} }),
      when(is('d.c4_ware', 'marcus'), [act('marcus', { mark: 'entry', pose: 'crouch', emotion: 'worried' })], [act('ethan', { mark: 'entry', pose: 'crouch', emotion: 'worried' })]),
      think('Red light. Tall racks. Boots, somewhere, slow.'),
      when(has('dace_ally'), [
        think('The side door is open. Dace forgot to lock it.'),
        task({ kind: 'sneak', id: 'c4_sneak_door', title: 'The warehouse', brief: 'Stay out of the torch light. Bring back the fuel coupling. Take anything else only if you dare.', level: 2, from: 'entry', to: 'fuel_coupling', grab: ['ledger', 'medical_crate', 'tool_bench'] }, [sfx('metal_creak')], [mood('alarm')]),
      ], [
        task({ kind: 'sneak', id: 'c4_sneak', title: 'The warehouse', brief: 'Stay out of the torch light. Bring back the fuel coupling. Take anything else only if you dare.', level: 3, from: 'entry', to: 'fuel_coupling', grab: ['ledger', 'medical_crate', 'tool_bench'] }, [sfx('metal_creak')], [mood('alarm')]),
      ]),
      when(any(has('t.c4_sneak'), has('t.c4_sneak_door')), sneakWin, sneakLose),
      goto('c4_split'),
    ]),

    // ================================================================ 8
    scene('c4_split', 'Two groups', [
      stage('apron', { mood: 'rain', ambience: 'tarmac_wind', music: 'none', view: 'stairs', cast: {
        daniel: { mark: 'stairs_foot', emotion: 'angry' }, adrian: { mark: 'fuel_truck', emotion: 'cold' }, elena: { mark: 'stairs_top', emotion: 'afraid' }, claire: { mark: 'wing', emotion: 'worried' }, passenger1: { mark: 'engine', emotion: 'afraid' }, sofia: { mark: 'terminal_glass', emotion: 'tired' } } }),
      cut(
        { shot: { view: 'wide', move: 'crane_down' }, dur: 3, sfx: 'thunder' },
        { shot: { on: 'daniel', size: 'wide' }, dur: 2 },
        { shot: { on: 'adrian', size: 'wide' }, dur: 2 },
      ),
      think('Half of them stand with Daniel, at the stairs. Half stand with Adrian, at the truck. Nobody planned it.'),
      when(is('c4_hurt', 'ethan'), [say('claire', 'He told me it was his idea. He always tells me that. Was it?', { emotion: 'angry', to: 'you' }), think('She already knows. She only wants to see if I say it.')]),
      when(is('c4_hurt', 'marcus'), [say('sofia', 'Marcus has two broken ribs. He says he fell. He fell on a rifle, I think.', { emotion: 'cold', to: 'you' }), when(resIs('medicine', '>=', 1), [fx(res('medicine', -1))])]),
      when(is('d.c4_warn', 'tell'), [say('passenger1', 'They want two people. We are thirty-eight. Is nobody else doing the sum?', { emotion: 'desperate' })]),
      say('daniel', 'Nobody walks through this plane. We take what we have, and we go. Now.', { emotion: 'angry' }),
      say('adrian', 'Go where? He has led us for two days. Look around. Count who is still here.', { emotion: 'cold' }),
      when(has('daniel_burned'), [say('adrian', 'Look at his hand. That is what his plans cost.', { emotion: 'cold' })]),
      when(all(is('trapped_fate', 'refused')), [say('adrian', 'At Calder he wanted to run into the sun. {name} had to stop him. Next time, who will?', { emotion: 'cold' })]),
      when(all(has('trapped_alive'), not(has('daniel_burned'))), [say('daniel', 'We got Sam out.', { emotion: 'cold' }), say('adrian', 'And twenty people stayed behind and wave at us. Lovely.', { emotion: 'cold' })]),
      say('passenger1', 'So who decides? Him? You? Who?', { emotion: 'desperate' }),
      say('claire', 'One of them gives orders. The other one makes offers. I am tired of both.', { emotion: 'tired' }),
      say('elena', 'On my plane I count people. I do not divide them. Please.', { emotion: 'desperate' }),
      when(has('c4_adrian_shame'), [think('Adrian looks up at the window of row three. Walter waves at him. Adrian looks at the ground.')]),
      music('confrontation'),
      cut(
        { shot: { two: ['daniel', 'adrian'], move: 'push' }, dur: 2.6, sfx: 'footsteps_run', acts: [act('daniel', { mark: 'open', run: true, emotion: 'angry', look: 'adrian' }), act('adrian', { mark: 'fuel_truck', emotion: 'cold', look: 'daniel' })] },
        { shot: { on: 'daniel', size: 'close', move: 'shake' }, dur: 4, sub: { who: 'daniel', text: 'Who are you talking to at night?', emotion: 'angry' } },
        { shot: { on: 'adrian', size: 'extreme', move: 'push' }, dur: 4.6, sub: { who: 'adrian', text: 'Hit me, Daniel. Then they will all know what you are.', emotion: 'cold' } },
        { shot: { view: 'stairs', move: 'static' }, dur: 2.4, sfx: 'thunder', music: 'none' },
      ),
      choose({ id: 'c4_faction', major: true, prompt: 'Daniel has Adrian by the coat. Everybody is waiting for you to move.',
        stakes: ['Daniel keeps people together. He does not ask them first.', 'Adrian gets results. He does not say what they cost.', 'Some people will leave tonight, whatever you do.'], options: [
          opt('daniel', 'Stand with Daniel. One voice, until we are safe.', { cost: 'Whoever disagrees will stay behind.', fx: [set('faction', 'daniel'), rel('daniel', { trust: 12, loyalty: 14 }), rel('adrian', { resentment: 14, trust: -8 }), rel('claire', { fear: 5 }), souls(-6)], steps: [
            say('daniel', 'Bags on board. No talking. Move.', { emotion: 'cold' }), think('People obey him. A woman obeys him and cries.')] }),
          opt('adrian', 'Stand with Adrian. He gets us fuel.', { cost: 'Daniel will hear it as a betrayal.', fx: [set('faction', 'adrian'), inc('adrian_power', 2), rel('adrian', { trust: 14, loyalty: 10 }), rel('daniel', { trust: -14, resentment: 16 }), souls(-5)], steps: [
            say('adrian', 'Thank you. You can let go of my coat now, Daniel.', { emotion: 'warm' }), think('Daniel lets go. He looks at me and not at Adrian.')] }),
          opt('neither', 'Walk between them. "Nobody leads alone."', { cost: 'Neither of them will protect you now.', fx: [set('faction', 'neither'), inc('led_group'), rel('elena', { trust: 12, loyalty: 8 }), rel('claire', { trust: 10, loyalty: 6 }), rel('daniel', { resentment: 4, respect: 4 }), rel('adrian', { resentment: 4, respect: 4 }), souls(-7)], steps: [
            say('daniel', 'You think that is a plan?', { emotion: 'angry' }), say('elena', 'It is the first thing tonight that did not scare me.', { emotion: 'relieved' })] }),
        ] }),
      narr('A few people pick up their bags and walk to Ronan\'s fire. He gives them soup. He does not ask their names.'),
      goto('c4_one'),
    ]),

    // ================================================================ 9
    scene('c4_one', 'One o\'clock', [
      stage('apron', { mood: 'rain', ambience: 'tarmac_wind', music: 'tension', view: 'stairs', cast: {
        ronan: { mark: 'open', emotion: 'cold' }, guard: { mark: 'fuel_truck', pose: 'point', emotion: 'cold' }, daniel: { mark: 'stairs_foot', emotion: 'angry' }, adrian: { mark: 'nose', emotion: 'cold' }, elena: { mark: 'stairs_top', emotion: 'afraid' }, tessa: { mark: 'wing', emotion: 'afraid' }, maya: { mark: 'engine', emotion: 'suspicious' } } }),
      ...oneOClock,
      say('maya', 'Look at him, {name}. He is not even sorry. He is waiting to see what you do.', { emotion: 'cold', whisper: true }),
      when(knows('ronan_ledger'), [think('3A must not be harmed. 19A is wanted alive. And Tessa is standing right there, in the rain.')]),
      when(not(knowsDeal), [think('I do not know what Adrian sold. I only know that he sold something.')]),
      when(has('c4_left_coat'), [think('His coat buzzed five times tonight. I was polite. I left it alone.')]),
      choose({ id: 'c4_deal', major: true, prompt: 'Rain on the wing. Rifles. Everybody looks at you.',
        stakes: ['Ronan has the last fuel. Sunrise is in five hours.', 'Someone on this plane is worth money to somebody.', 'What you say here cannot be taken back.'], options: [
          opt('secret', 'Say nothing about the deal. Let Ronan look.', { cost: 'Later, people will ask when you knew.', fx: [set('adrian_deal', 'secret'), set('tessa_reason', 'sold'), inc('adrian_power', 2), inc('hid_evidence'), res('fuel', 1), rel('adrian', { trust: 12, loyalty: 8 }), rel('daniel', { trust: -10, resentment: 8 })], steps: [
            say('ronan', 'Ten minutes. Then you never see me again.', { emotion: 'tired' }), think('He walks down the aisle with a torch and two men. He is polite. In row 19 he stops for a moment.')] }),
          opt('expose', 'Tell everyone what Adrian did.', { need: knowsDeal, lockedText: 'You have no proof. It is your word against his.', tag: 'evidence', cost: 'Ronan loses his payment. The payment is his daughter\'s name on a list.', fx: [set('adrian_deal', 'exposed'), set('tessa_reason', 'fled'), inc('shared_evidence'), rel('maya', { trust: 12, loyalty: 8 }), rel('daniel', { trust: 10, respect: 8 }), rel('adrian', { trust: -20, resentment: 26, loyalty: -10 })], steps: [
            when(count('adrian_power', '>=', 2), [fx(inc('adrian_power', -2))], [fx(set('adrian_power', 0))]),
            music('none'),
            when(knows('ronan_ledger'), [you('"3A must not be harmed. 19A is wanted alive." He was paid for this.', { emotion: 'cold' })], [you('He sold a man on this plane to buy his own seat. His friend is called Voss.', { emotion: 'cold' })]),
            sfx('crowd_gasp'), say('adrian', 'You have no idea what you have just done to us.', { emotion: 'cold', shot: { on: 'adrian', size: 'extreme', move: 'push' } }),
            say('ronan', 'I was told he was a criminal. I was told they only wanted to talk. And now they will cross out Edda.', { emotion: 'shock' }),
            when(is('d.c4_faction', 'adrian'), [say('elena', 'You stood next to him one hour ago. In front of all of us.', { emotion: 'cold', to: 'you' })]), think('Everybody is staring at Adrian. Only Tessa is looking at the road.'),
            when(all(knows('ronan_ledger'), promised('tessa_secret')), [fx(promise('tessa_secret', 'broken')), think('I said her seat number out loud. I promised her, and I said it out loud.')])] }),
          opt('lever', '"You both need me to be quiet. So let us talk about the price."', { need: any(knows('adrian_messages'), knows('ronan_ledger')), lockedText: 'You would need something written, in his own words.', tag: 'evidence', cost: 'From now on you are part of the deal.', fx: [set('adrian_deal', 'leveraged'), set('tessa_reason', 'sold'), res('fuel', 2), res('food', 2), inc('led_group'), inc('hid_evidence'), rel('adrian', { fear: 14, respect: 12 }), rel('maya', { trust: -6 })], steps: [
            say('ronan', 'You are worse than him. He at least wears a tie.', { emotion: 'cold' }), say('adrian', 'Give them the fuel, Ronan. All of it.', { emotion: 'cold' }), think('More fuel than we asked for. Ronan signs something. Nobody reads it to me, and I do not ask.')] }),
          opt('pretend', '"Of course, Ronan. Come in." And warn Elena with your eyes.', { tag: 'lie', cost: 'If he notices, somebody gets shot.', fx: [set('adrian_deal', 'pretend'), set('tessa_reason', 'fled'), res('fuel', 1), rel('elena', { trust: 8, respect: 6 }), rel('daniel', { respect: 5 })], goto: 'c4_inspect' }),
          opt('abandon', '"Everybody inside. We leave now, with what we have."', { cost: 'No more fuel from Ironhaven. And rifles behind you.', fx: [set('tessa_reason', 'fled'), set('ronan_state', 'enemy'), rel('daniel', { trust: 10, loyalty: 6 }), rel('adrian', { resentment: 10 }), inc('led_group')], steps: [
            when(knowsDeal, [fx(set('adrian_deal', 'secret'), inc('hid_evidence'))], [fx(set('adrian_deal', 'unaware'))]),
            cut(
              { shot: { view: 'stairs', move: 'handheld' }, dur: 2.4, sfx: 'footsteps_run' },
              { shot: { on: 'ronan', size: 'close', move: 'static' }, dur: 4, sub: { who: 'ronan', text: 'Do not make me do this. Please.', emotion: 'desperate' } },
              { shot: { view: 'wide', move: 'shake' }, dur: 2, sfx: 'gunshot', shake: 0.5 },
              { shot: { view: 'engine', move: 'handheld' }, dur: 2.2, sfx: 'engine_start' },
            ),
            think('He shoots into the air. All three times.')], goto: 'c4_empty' }),
        ] }),
      goto('c4_hose'),
    ]),

    // ================================================================ 9b
    scene('c4_inspect', 'Every face', [
      stage('cabin', { mood: 'alert', ambience: 'cabin_quiet', music: 'dread', view: 'wide_back', cast: {
        ronan: { mark: 'aisle_front', emotion: 'cold' }, guard: { mark: 'deck_door', emotion: 'cold' }, elena: { mark: 'galley', emotion: 'afraid' }, walter: { mark: 'seat_3a', emotion: 'worried' }, tessa: { mark: 'seat_19a', emotion: 'afraid' }, claire: { mark: 'seat_14a', emotion: 'worried' } } }),
      say('elena', 'He is coming up the stairs. I can hide one person in the crew toilet. One.', { emotion: 'desperate', whisper: true }),
      when(knows('ronan_ledger'), [think('3A, or 19A.')], [think('One. But which one? Who would they pay for?')]),
      choose({ id: 'c4_hide', prompt: 'His boots are on the stairs.', seconds: 12, onTimeout: 'none', options: [
        opt('walter', 'Hide Walter.', { fx: [set('c4_hid', 'walter')], steps: [act('walter', { out: true }), think('He goes without a question. He turns the lock from the inside, quickly, as if he knew how it works.')] }),
        opt('tessa', 'Hide Tessa.', { fx: [set('c4_hid', 'tessa')], steps: [act('tessa', { out: true }), think('She makes no joke. That frightens me more than the boots.')] }),
        opt('none', 'Hide nobody.', { cost: 'An empty seat can also talk.', fx: [set('c4_hid', 'nobody')], steps: [think('I stand still and try to look like a person with nothing to hide.')] }),
      ] }),
      act('ronan', { mark: 'aisle_mid', emotion: 'suspicious' }), sfx('footsteps'),
      cut(
        { shot: { on: 'ronan', size: 'medium', move: 'handheld' }, dur: 2.6, sfx: 'footsteps' },
        { shot: { on: 'claire', size: 'close' }, dur: 2, sfx: 'heartbeat' },
        { shot: { on: 'ronan', size: 'close', move: 'push' }, dur: 3.6, sfx: 'paper', sub: { who: 'ronan', text: 'I am looking for two people.', emotion: 'cold' } },
      ),
      when(is('c4_hid', 'walter'), [say('ronan', 'Row three is empty. The seat is warm.', { emotion: 'suspicious' }), say('elena', 'He is sick. Do you want what he has?', { emotion: 'cold' }), think('Her voice does not shake. Her knee does.'),
        say('ronan', 'No. And 19A? ... Never mind. I see her.', { emotion: 'tired' })]),
      when(is('c4_hid', 'tessa'), [say('ronan', '19A. Where is she?', { emotion: 'suspicious' }), say('claire', 'She stayed at Calder. She was afraid of planes.', { emotion: 'cold' }), think('A primary school teacher. She lies like a professional.')]),
      when(is('c4_hid', 'nobody'), [say('ronan', 'Good evening, sir. Row three. And you, miss. 19A. Thank you.', { emotion: 'tired' }), think('He writes two small lines in his book. That is all.')]),
      say('ronan', 'If I say I found nobody, they move Edda down a line. Did you think about that?', { emotion: 'sad', to: 'you' }),
      say('ronan', 'Get your fuel. Go before the others come.', { emotion: 'desperate', shot: { on: 'ronan', size: 'extreme' } }),
      think('Which others?'),
      goto('c4_hose'),
    ]),

    // ================================================================ 10
    scene('c4_hose', 'The handle', [
      stage('apron', { mood: 'rain', ambience: 'tarmac_wind', music: 'unease', view: 'engine', cast: { ronan: { mark: 'fuel_truck', emotion: 'tired' }, daniel: { mark: 'stairs_foot', emotion: 'suspicious' }, marcus: { mark: 'nose', emotion: 'tired' } } }),
      when(has('c4_coupling'), [say('marcus', 'It locks. Hear that? That is the best sound in the world.', { emotion: 'relieved' })], [say('marcus', 'Without the coupling somebody has to hold the hose in the wing. By hand. In the rain.', { emotion: 'tired' })]),
      when(has('c4_no_theft'), [say('ronan', 'I left the red door open tonight. I sat in the dark and waited for you people. Nobody came.', { emotion: 'suspicious', to: 'you' }), say('ronan', 'Here. This was for the next plane. The next plane can steal its own.', { emotion: 'tired' }), fx(res('fuel', 1), morale(3))]),
      when(has('c4_took_ines'), [think('Behind the fire Ines is asking for her box. Nobody can find it. I look at my shoes.'), fx(morale(-2))]),
      say('ronan', 'The hose has a safety handle. You hold it, fuel runs. You let go, it stops.', { emotion: 'cold' }),
      task({ kind: 'hold', id: 'c4_hose_hold', title: 'The safety handle', brief: 'Your hands are wet and cold. As long as you hold the handle, the fuel runs.', level: 3 }, [
        fx(res('fuel', 1)), sfx('liquid'), think('I cannot open my fingers any more. Marcus has to do it for me, one by one.'),
      ], [sfx('valve'), think('My hands open by themselves. The fuel stops. Nobody blames me out loud.')]),
      say('ronan', 'Unlock it. Look at it. Now look at it again.', { emotion: 'desperate', shot: { on: 'ronan', size: 'close' } }),
      you('It is unlocked. I checked twice.', { emotion: 'warm' }),
      think('He nods. He looks at the wing for a long time, like a man at a grave.'),
      when(has('dace_ally'), [sfx('truck', 0.4), think('Behind the fence a motorbike starts. Ronan does not turn his head.'), say('ronan', 'Good. Go, boy.', { emotion: 'sad', whisper: true }), fx(status('dace', 'left', 'Left Ironhaven on a motorbike'))]),
      when(has('c4_van'), [think('The black van is not behind the fence any more.')]),
      when(is('edda', 'asked'), [say('ronan', 'Nails. She bites her nails. You will not forget?', { emotion: 'desperate', to: 'you' }), you('I will not forget.')]),
      goto('c4_empty'),
    ]),

    // ================================================================ 11
    scene('c4_empty', 'One full cup', [
      fx(done('c4_fuel')),
      stage('cabin', { mood: 'night', ambience: 'cabin', music: 'none', view: 'wide_front', cast: {
        elena: { mark: 'galley', emotion: 'tired' }, daniel: { mark: 'seat_7c', emotion: 'tired' }, claire: { mark: 'seat_14a', emotion: 'tired' }, walter: { mark: 'seat_3a', emotion: 'worried' }, maya: { mark: 'seat_14d', emotion: 'tired' } } }),
      say('elena', 'The doors are closed. We are moving. I think that means we lived.', { emotion: 'relieved' }),
      ...rest(
        [think('Somebody has put a clean bandage on my arm. I did not feel it. I must have slept standing up.')],
        [narr('Nell walks down the aisle on the seats. "The floor is lava," she says. After a while two grown men lift their feet.')],
      ),
      say('elena', 'I looked behind the last trolley. There was one more box. I would like to say that I planned it.', { emotion: 'warm' }), fx(res('food', 1), res('water', 1)),
      ration('c4_ration', 4, 4, 'Two nights of fear, and very little on the trolley. Who gets a full plate tonight?'),
      when(has('c4_ration.short_crew'), [fx(inc('crew_tired')), think('Priya gives her cup back to Elena without looking at it. "Later," she says.')]),
      when(is('c4_ration.worst', 'young'), [say('claire', 'They have stopped asking me when we eat. Do you know what that means, for a child?', { emotion: 'angry', to: 'you' })]),
      when(is('c4_ration.worst', 'you'), [think('I give my cup away. Claire sees it. She says nothing, but she moves over and makes room for me.'), fx(rel('claire', { trust: 5 }))]),
      say('elena', '{name}? Come here. Please do not say anything loud.', { emotion: 'afraid', whisper: true }),
      say('elena', 'At Calder I had one cup too many. Tonight nobody drank from this one.', { emotion: 'afraid', shot: { on: 'elena', size: 'close', move: 'push' } }),
      fx(status('tessa', 'missing', 'Disappeared at Ironhaven'), souls(-1)), music('dread'),
      explore({ id: 'c4_row19', objective: 'Look at row 19.', from: 'aisle_mid', leave: 'Go to the front', spots: [
        spot('bag_19a', 'Tessa\'s things', [
          think('Her coat. Her shoes, side by side. A book with one corner folded down, at page nineteen.'),
          think('And a hospital band, cut with scissors. "Exposure: 9 min. Do not discharge."'),
          when(promised('tessa_secret'), [think('I promised to keep her secret. I never promised to keep her. I should have.')]),
        ], { must: true, fx: [evid('tessa_chart')] }),
        spot('rear_door', 'The rear door', [
          when(is('tessa_reason', 'sold'), [
            think('Rain water on the floor. Two pairs of big boots. And between them, two thin lines, from heels.'), think('She did not walk out of here.'),
          ], [think('Rain water on the floor. One pair of small feet, no shoes. They go one way.'), think('She opened this door herself. Very quietly, so that she would not wake anybody.')]),
        ], { must: true }),
        spot('window_shade', 'Her window', [
          think('The shade is open the width of one finger. There is writing in the dust on the frame.'),
          when(is('tessa_reason', 'sold'), [think('"Black v". She did not finish the word.')], [think('"Sorry. I am bad at goodbyes and worse at doctors."')]),
        ]),
      ] }),
      when(is('tessa_reason', 'sold'), [fx(journal('Tessa is gone. Somebody took her from her seat while we were busy with fuel.'))], [fx(journal('Tessa is gone. She heard that somebody wanted her, and she ran.'))]),
      when(has('c4_tessa_told'), [think('She told me what the light does to her. I was the only one who could have watched her seat.')]),
      when(has('c4_tessa_sofia'), [think('"I have been a this before," she said. "Never again." And I called the doctor anyway.')]),
      think('Two people, alive. The old man in 3A. The woman in 19A. Now I know which two.'),
      fx(done('c4_two')),
      act('daniel', { mark: 'aisle_front', emotion: 'desperate' }),
      say('daniel', 'Stop the plane. We are going back.', { emotion: 'desperate' }),
      say('pa', 'This is Priya. If we stop now, we burn fuel we do not have. Tell me fast.', { emotion: 'cold' }),
      choose({ id: 'c4_go_back', major: true, prompt: 'The plane is rolling. Her cup is still full.',
        stakes: ['Ten minutes on the ground costs fuel.', 'Nobody saw her leave. She could be anywhere in the dark.', 'More than thirty people are already in their seats.'], options: [
          opt('stop', 'Stop. Ten minutes. We look for her.', { cost: '1 fuel, and Ronan\'s guns are close.', need: resIs('fuel', '>=', 1), lockedText: 'There is no fuel for ten more minutes.', fx: [res('fuel', -1), rel('daniel', { trust: 12, loyalty: 8 }), rel('adrian', { resentment: 5 }), morale(4)], steps: [
            sfx('door_heavy'), sfx('rain_burst'), think('We shout her name into the rain until our voices break.'),
            when(is('tessa_reason', 'sold'), [think('Far away on the road there are two red lights. They get smaller. They do not stop.')], [think('Nothing. Only the rain, and Ronan\'s people, who are shouting her name too.')]),
            say('daniel', 'Ten minutes. You said ten. We ... we have to go.', { emotion: 'sad' })] }),
          opt('go', 'Do not stop. We cannot lose thirty for one.', { cost: 'You will leave her behind and know it.', fx: [rel('daniel', { trust: -10, resentment: 14 }), rel('adrian', { respect: 6 }), morale(-6)], steps: [
            say('daniel', 'Her name is Tessa. Say it. If you leave her, you say her name.', { emotion: 'angry', shot: { on: 'daniel', size: 'extreme' } }), you('Tessa.', { emotion: 'sad' }),
            when(promised('daniel_noone'), [fx(promise('daniel_noone', 'broken')), think('"Nobody else gets left behind." I said yes to that. One night ago.')])] }),
        ] }),
      when(relIs('adrian', 'resentment', '>=', 30), [think('Adrian sits alone now. He is typing.')]),
      stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'none', view: 'aisle_low', cast: { elena: { mark: 'aisle_mid', emotion: 'sad' } } }),
      cut(
        { shot: { view: 'aisle_low', move: 'push' }, dur: 4 },
        { shot: { on: 'elena', size: 'close', move: 'static' }, dur: 3.6, sfx: 'seatbelt_ding', sub: { who: 'elena', text: 'Cabin crew, seats for takeoff.', emotion: 'sad' } },
        { shot: { view: 'wide_back', move: 'pull' }, dur: 3.4, sfx: 'engine_takeoff' },
      ),
      stage('sky', { mood: 'night', ambience: 'sky_wind', music: 'none', view: 'far' }),
      when(is('tessa_reason', 'sold'), [
        cut({ shot: { view: 'far', move: 'pull' }, dur: 4.4, sfx: 'radio_click', sub: { who: 'radio', text: 'We have the girl from nineteen.' } }, { shot: { view: 'top', move: 'static' }, dur: 4.4, sfx: 'static_burst', sub: { who: 'radio', text: 'Good. Now let the old man come to us.' } }),
      ], [
        cut({ shot: { view: 'far', move: 'pull' }, dur: 4.4, sfx: 'radio_click', sub: { who: 'radio', text: 'Nineteen was not in her seat.' } }, { shot: { view: 'top', move: 'static' }, dur: 4.6, sfx: 'static_burst', sub: { who: 'radio', text: 'Find her. And let the old man come to us.' } }),
      ]),
      chapterEnd(),
    ]),
  ],
});
