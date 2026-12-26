import { chapter, scene, title, stage, cut, say, you, think, choose, opt, explore, spot, talk, task, when, fx, rel, res, set, inc, evid, has, is, bg, regret, traveling, trusts, status, promise, promised, not, any, all, goto, sfx, act, chapterEnd, message, alert, music, ambience, mood, wait, flash, shake, shot, hp, morale, souls, journal, objective, done, ration, die, hpIs } from '../engine/dsl';
import type { Step } from '../engine/types';

// CHAPTER 2 - THE FIRST NIGHT
// The question under every scene: how many people are on this plane? Elena counts 61. The list has 62. Row 22 is gone.

/** The seats people keep all night. 22C is empty, and stays empty. */
const CABIN = {
  walter: { mark: 'seat_3a', emotion: 'sad' },
  adrian: { mark: 'seat_3c', emotion: 'cold' },
  victor: { mark: 'seat_7c', emotion: 'cold' },
  sofia: { mark: 'seat_7d', emotion: 'tired' },
  ethan: { mark: 'seat_14a', emotion: 'worried' },
  claire: { mark: 'seat_14b', emotion: 'worried' },
  noah: { mark: 'seat_14c', emotion: 'worried' },
  marcus: { mark: 'seat_14d', emotion: 'tired' },
  tessa: { mark: 'seat_19a', emotion: 'tired' },
  maya: { mark: 'seat_19c', emotion: 'suspicious' },
  daniel: { mark: 'aisle_back', emotion: 'tired' },
  elena: { mark: 'aisle_front', emotion: 'worried' },
} as const;

/** Sofia gives the drug to Paul and saves Tessa with ice alone. It works, or it half works. */
const coldCure: Step[] = [
  act('sofia', { mark: 'aisle_back', pose: 'kneel' }),
  task({ kind: 'steady', id: 'c2_ice', title: 'Cold, but not too cold', brief: 'Hold the ice against her neck. If her heart slows too much, lift it. If it races, press.', level: 3, seconds: 24 }, [
    think('Twenty minutes. Nobody spoke. Then both of them were breathing, one after the other, like two clocks.'),
    say('tessa', 'I am a frozen dinner. Wonderful.', { emotion: 'tired', whisper: true, shot: { on: 'tessa', size: 'close', move: 'push' } }),
    fx(morale(3)),
  ], [
    think('Her heart stopped for nine seconds. Sofia hit her chest and swore in French until it started again.'),
    say('tessa', 'I cannot feel my hands. Is that part of it?', { emotion: 'afraid', whisper: true, shot: { on: 'tessa', size: 'close', move: 'push' } }),
    fx(set('tessa_weak')),
  ]),
  when(is('d.c2_dose_for', 'truth'), [
    when(promised('tessa_secret'), [
      fx(promise('tessa_secret', 'broken')),
      say('tessa', 'You saved my life. And you broke your word. I do not know what to do with that.', { emotion: 'sad', to: 'you' }),
    ], [say('tessa', 'I am alive, and everybody knows. One out of two.', { emotion: 'tired', to: 'you' })]),
  ], [think('In row 9, Paul asked for his other shoe. His wife laughed until she had to sit down.')]),
  say('adrian', 'Nine minutes in the sun, and alive. How interesting.', { emotion: 'warm', shot: { on: 'adrian', size: 'extreme', move: 'push' } }),
  think('He was not looking at her like a man looks at a sick woman. He was looking at her like a price.'),
  fx(set('adrian_knows_tessa')),
];

export const ch2 = chapter({
  n: 2, title: 'THE FIRST NIGHT', place: 'Flight 702', time: '19:15', start: 'c2_silence',
  blurb: 'Thirty thousand feet. Someone is stealing medicine. Someone on the radio is counting you.',
  scenes: [
    // ------------------------------------------------------------------------------------------------ 1
    scene('c2_silence', 'Thirty thousand feet', [
      stage('sky', { mood: 'night', ambience: 'sky_wind', music: 'none', view: 'far' }),
      title(2, 'THE FIRST NIGHT', 'Flight 702, thirty thousand feet', 'Night 1, 19:15'),
      cut(
        { shot: { view: 'far', move: 'pull' }, dur: 4 },
        { shot: { view: 'wing', move: 'pan_left' }, dur: 3.5 },
      ),
      stage('cabin', { mood: 'night', ambience: 'cabin_quiet', music: 'none', view: 'aisle_low', cast: { ...CABIN, walter: { mark: 'seat_3a', pose: 'phone', emotion: 'warm' } } }),
      cut(
        { shot: { view: 'aisle_low', move: 'push' }, dur: 4 },
        { shot: { on: 'walter', size: 'close', move: 'push' }, dur: 4.2, sub: { who: 'walter', text: 'Hello, my girl. It is only me again.', emotion: 'warm' } },
        { shot: { view: 'window', move: 'static' }, dur: 2.4 },
      ),
      say('halloran', 'This is the captain. The sun is down. You can breathe out now.', { shot: { view: 'wide_back', move: 'pull' } }),
      say('halloran', 'We are flying west. The morning is behind us, and it is faster than we are.'),
      say('halloran', 'So we will land before it catches us. Somewhere with a roof. Try to sleep.'),
      think('Nobody slept.'),
      act('elena', { mark: 'aisle_mid', pose: 'walk', emotion: 'worried' }),
      say('elena', 'Fifty-nine. Sixty. Sixty-one, with the crew.', { emotion: 'worried', shot: { on: 'elena', size: 'medium', move: 'handheld' } }),
      when(is('d.c1_hold', 'run'), [think('Her right hand was wrapped in a wet napkin. She was hiding it behind her back.')]),
      when(is('d.c1_roof', 'girl'), [think('Two seats in row 12 were empty. I had decided that, with a sign on wheels. Nobody else on this plane knew it.')]),
      when(is('d.c1_roof', 'five'), [think('Claire had a wet cloth on the back of her neck. Every time she moved, Ethan looked at me.')]),
      when(is('d.c1_roof', 'talk'), [when(has('t.c1_lava'), [think('In row 11, Nell waved at me. She was teaching her mother how to jump over lava.')], [think('In row 11, Nell waved at me with the bandaged hand. Her mother pushed it down.')])]),
      you('What does the list say?'),
      say('elena', 'I have not looked at the list. I think I am afraid of it.', { emotion: 'afraid' }),
      think('"Count the people. The number they give you is wrong." I had not forgotten.'),
      stage('cabin', {
        mood: 'night', ambience: 'cabin_quiet', music: 'mystery', view: 'your_seat',
        cast: {
          walter: { mark: 'seat_3a', pose: 'phone', emotion: 'sad' }, adrian: { mark: 'seat_7d', emotion: 'cold' }, victor: { mark: 'seat_7c', emotion: 'cold' }, claire: { mark: 'seat_14b', emotion: 'worried' }, noah: { mark: 'seat_14c', emotion: 'worried' },
          tessa: { mark: 'seat_19a', emotion: 'tired' }, maya: { mark: 'seat_19c', emotion: 'suspicious' }, daniel: { mark: 'aisle_back', pose: 'lean', emotion: 'tired' }, marcus: { mark: 'rear_galley', emotion: 'tired' }, elena: { mark: 'galley', emotion: 'tired' },
        },
      }),
      explore({
        id: 'c2_quiet', objective: 'The cabin is dark and quiet. It will not stay quiet. Use the time.', from: 'your_seat', actions: 5, leave: 'Go back to my seat',
        talks: [
          talk('walter', [
            say('walter', 'I tell her about the weather. Every evening. Today I told her it was sunny.', { emotion: 'sad', shot: { on: 'walter', size: 'medium', move: 'push' } }),
            you('What happened between you two?'),
            say('walter', 'I built something for her future. She moved in, and locked the door behind her.', { emotion: 'sad' }),
            you('What did you teach?'),
            say('walter', 'Physics. And a few wrong lessons.', { emotion: 'tired' }),
          ]),
          talk('claire', [
            say('claire', 'Our mother died when he was ten. I was twenty-one. I signed the papers with a borrowed pen.', { emotion: 'sad' }),
            say('claire', 'He thinks I gave up my life for him. I think he gave me one.', { emotion: 'warm', shot: { on: 'claire', size: 'close' } }),
            you('Where is he now?'),
            say('claire', 'In the toilet. For twenty minutes. I am trying not to be his mother about it.', { emotion: 'worried' }),
            when(bg('teacher'), [you('You count the minutes. I do that too, on school trips.'), say('claire', 'You never stop counting them, do you?', { emotion: 'warm' }), fx(rel('claire', { trust: 4 }))]),
            fx(rel('claire', { trust: 4 })),
          ]),
          talk('tessa', [
            say('tessa', 'Want a peanut? I was saving them for the end of the world. It came early.', { emotion: 'warm' }),
            think('Six paper cups stood in front of her. All empty.'),
            say('tessa', 'The boy keeps bringing me water. I think I have been adopted.', { emotion: 'warm' }),
            say('tessa', 'Is it cold in here?', { emotion: 'worried', shot: { on: 'tessa', size: 'close', move: 'push' } }),
            you('No.'),
            say('tessa', 'Good. Just me, then.', { emotion: 'afraid' }),
          ]),
          talk('victor', [
            say('adrian', 'You looked at the old man twice.', { emotion: 'suspicious', to: 'victor', whisper: true, shot: { two: ['adrian', 'victor'], move: 'push' } }),
            say('victor', 'I look at everyone.', { emotion: 'cold', to: 'adrian' }),
            say('adrian', 'Not like that.', { emotion: 'cold', whisper: true }),
            think('They stopped when my shadow touched the seat.'),
            say('victor', 'Sit on the aisle tonight. You hear more from there.', { emotion: 'cold', to: 'you' }),
            fx(rel('victor', { respect: 4 })),
          ], { label: 'Listen to Adrian and Victor' }),
          talk('maya', [
            when(any(is('panic_choice', 'maya'), bg('journalist'), trusts('maya', 56)), [
              say('maya', 'One earphone. Ten seconds. Then you forget you heard it.', { emotion: 'worried', whisper: true }),
              think('A man\'s voice, a doctor. "Skin white. No breath. She was only hanging up the washing."'),
              say('maya', 'Now listen to the date.', { emotion: 'suspicious', shot: { on: 'maya', size: 'extreme' } }),
              think('Five weeks ago. Five weeks before the first news.'),
              fx(evid('maya_recording'), rel('maya', { trust: 6 })),
            ], [
              say('maya', 'Holiday sounds. Waves. Very boring.', { emotion: 'cold', shot: { on: 'maya', size: 'extreme' } }),
              think('She had stopped the recording very fast. I had heard a man say the word "skin".'),
              fx(rel('maya', { respect: 2 })),
            ]),
          ]),
          talk('daniel', [
            say('daniel', 'You should sleep.', { emotion: 'tired' }),
            you('So should you.'),
            choose({
              id: 'c2_daniel', prompt: 'He is standing guard over people who did not ask him to.', options: [
                opt('texts', 'Tell him about the messages on my phone.', {
                  fx: [set('told_daniel_warning'), rel('daniel', { trust: 8 })], steps: [
                    say('daniel', 'Did it say anything else? About a sick passenger?', { emotion: 'worried' }),
                    you('No. Why?'),
                    say('daniel', 'No reason.', { emotion: 'cold', shot: { on: 'daniel', size: 'extreme', move: 'push' } }),
                  ],
                }),
                opt('lena', 'Ask him about the woman at the glass.', {
                  if: any(has('saw_lena'), is('d.c1_glass', 'call')), fx: [rel('daniel', { trust: -3, respect: 4 })], steps: [
                    say('daniel', 'People panic. They hit things.', { emotion: 'cold' }),
                    you('She was crying.'),
                    think('He took out his phone, looked at it, and put it away. There was no signal to look for.'),
                  ],
                }),
                opt('quiet', 'Stand next to him. Say nothing.', { fx: [rel('daniel', { trust: 5, loyalty: 3 })], steps: [think('We listened to the engines. After a long time, he said, "Thank you." I do not think he meant to say it out loud.')] }),
              ],
            }),
          ]),
          talk('noah', [
            say('noah', 'Can you hear that? No. Sorry. I have the headphones.', { emotion: 'worried' }),
            say('noah', 'One man, on four channels. He tells planes where to go. He always ends the same way.', { emotion: 'suspicious' }),
            you('How?'),
            say('noah', '"Thank you for your patience." Who says that on a day like this?', { emotion: 'afraid', shot: { on: 'noah', size: 'close', move: 'push' } }),
            fx(rel('noah', { trust: 4 })),
          ]),
          talk('marcus', [
            think('He was washing blood out of a towel.'),
            say('marcus', 'It is my own. From the door.', { emotion: 'cold' }),
            you('I did not ask.'),
            say('marcus', 'You looked. People always look first and ask later.', { emotion: 'tired', shot: { on: 'marcus', size: 'close' } }),
            fx(rel('marcus', { trust: 2 }), set('c2_k_marcus')),
          ]),
        ],
        spots: [
          spot('seat_22c', 'An empty seat, row 22', [
            think('The belt was closed. Over nobody.'),
            think('I put my hand on the cushion. It was warm.'),
            when(any(is('jonah_bag', 'carried'), is('jonah_bag', 'asked')), [think('Row 22. The man with the bag. I had seen his ticket.')]),
            fx(set('c2_warm')),
          ]),
          spot('galley_drawer', 'A crew drawer', [think('Two dead torches. I took the batteries that were still alive.'), fx(res('battery', 1))]),
          spot('overhead_bin', 'A box with a blue ribbon', [
            think('"For Grandma." Biscuits, shaped like little planes. Somebody small had painted the windows on.'),
            think('I closed it again. I remembered where it was.'),
            fx(set('c2_biscuits')),
          ], { if: not(is('d.c1_box', 'leave')) }),
          spot('crew_phone', 'The crew phone', [
            think('I picked it up and heard the pilots. They did not know the line was open.'),
            say('priya', 'And if Calder does not answer?', { whisper: true, shot: { view: 'galley' } }),
            say('halloran', 'Then we do not tell them yet.', { whisper: true, shot: { view: 'galley', move: 'push' } }),
            fx(set('c2_heard_pilots')),
          ]),
        ],
      }),
      goto('c2_alert'),
    ]),

    // ------------------------------------------------------------------------------------------------ 2
    scene('c2_alert', 'One bar', [
      stage('cabin', { mood: 'night', ambience: 'cabin_quiet', music: 'none', view: 'wide_front', cast: { ...CABIN, mother: 'aisle_mid', girl: 'your_seat', elena: { mark: 'galley', emotion: 'worried' } } }),
      sfx('seatbelt_ding'),
      say('halloran', 'Ladies and gentlemen. The ground has given us a new instruction. We are changing our route.', { shot: { view: 'wide_front' } }),
      say('crowd', 'Changing it to where?', { emotion: 'worried', shot: { view: 'wide_back', move: 'handheld' } }),
      say('halloran', 'When I know, you will know.', { shot: { view: 'wide_front', move: 'push' } }),
      cut(
        { shot: { view: 'your_seat', move: 'static' }, dur: 2, sfx: 'phone_buzz', music: 'none' },
        { shot: { view: 'aisle_low', move: 'push' }, dur: 2, sfx: 'phone_buzz' },
        { shot: { on: 'claire', size: 'close' }, dur: 2, sfx: 'phone_buzz', acts: [act('claire', { pose: 'phone', emotion: 'shock' })] },
        { shot: { view: 'wide_back', move: 'pull' }, dur: 3, sfx: 'phone_buzz' },
      ),
      alert('GLOBAL EMERGENCY. DAYLIGHT KILLS. STAY INSIDE. COVER ALL WINDOWS. DO NOT GO OUT TO HELP OTHERS.'),
      ambience('none'),
      wait(1.6),
      say('crowd', 'Do not go out to help?', { emotion: 'shock', shot: { view: 'wide_front', move: 'static' } }),
      think('A man laughed. He laughed for too long.'),
      say('girl', 'Is the sun broken?', { emotion: 'worried', shot: { on: 'girl', size: 'close', move: 'push' } }),
      think('Her mother opened her mouth. Nothing came out.'),
      choose({
        id: 'c2_girl', prompt: 'She is seven. She is looking at you.', options: [
          opt('yes', 'A little. So we stay in the dark for now.', { fx: [morale(3)], steps: [say('girl', 'Like hide and seek?', { emotion: 'worried' }), you('Exactly like that.'), say('girl', 'I am very good at that.', { emotion: 'warm' })] }),
          opt('claire', 'Look at Claire.', { fx: [rel('claire', { trust: 5 })], steps: [say('claire', 'No, sweetheart. The sun is the same. We have to learn a new rule, that is all.', { emotion: 'warm' }), say('claire', 'What do we do with a new rule? We say it out loud. Three times.', { emotion: 'worried' })] }),
          opt('walter', 'Look at Walter.', {
            steps: [
              say('walter', 'No, little one. It is exactly the same as it was yesterday.', { emotion: 'warm', shot: { on: 'walter', size: 'medium' } }),
              think('She smiled. He waited until she looked away.'),
              say('walter', 'That is what frightens me.', { emotion: 'afraid', whisper: true, to: 'you', shot: { on: 'walter', size: 'extreme' } }),
            ],
          }),
        ],
      }),
      ambience('cabin_quiet'),
      when(any(is('d.c1_ruth', 'truth'), is('d.c1_ruth', 'lie')), [sfx('phone_buzz'), think('A phone buzzed in my pocket. Not mine. His.')]),
      when(is('d.c1_ruth', 'lie'), [
        message('Ruth', 'It is dark now. We are in the cellar. I left the back door open for you, Tom.'),
        think('Nine steps. I still knew the number.'),
      ]),
      when(is('d.c1_ruth', 'truth'), [
        message('Ruth', 'I told the children a stranger was kind to us. We are staying inside.'),
        message('Ruth', 'Was he alone?'),
        think('I typed, "No." I had been there. It was almost true.'),
      ]),
      when(is('d.c1_ruth', 'leave'), [think('I thought about a phone on the floor of a dark hall. I wondered if it was still lighting up.')]),
      when(traveling('meeting'), [message('Kit', 'They locked us in the arrivals hall. It is dark. I still have your sign.')]),
      music('tension'),
      act('noah', { mark: 'aisle_mid', pose: 'reach', emotion: 'desperate' }),
      say('noah', 'Wait. Wait! I have a line out! One phone, through my antenna. It will not last!', { emotion: 'desperate', shot: { on: 'noah', size: 'medium', move: 'handheld' } }),
      think('He pushed it into my hand, because I was the closest. One bar.'),
      say('claire', 'Give it to Walter. He has called her all day.', { emotion: 'desperate' }),
      say('daniel', 'No. Send our flight number. If someone can help us, they have to know we exist.', { emotion: 'worried' }),
      think('Walter did not ask. He only looked at the phone.'),
      choose({
        id: 'c2_line', major: true, prompt: 'One bar. One message. The whole plane is watching your hand.',
        stakes: ['The signal may last ten seconds.', 'Everyone on this plane has somebody.', 'It may be the last message any of you ever sends.'],
        options: [
          opt('walter', 'Give it to Walter.', {
            cost: 'Nobody outside will know where you are.',
            fx: [rel('claire', { trust: 7 }), rel('daniel', { trust: -4 }), morale(2), journal('We had one message. I gave it to Walter. It cut off before he finished.')],
            steps: [
              act('walter', { mark: 'aisle_front', pose: 'phone', emotion: 'desperate' }),
              say('walter', 'It is Papa. You were right to close the door. I only want to say...', { emotion: 'desperate', shot: { on: 'walter', size: 'close', move: 'push' } }),
              sfx('beep_error'), wait(1.2),
              say('walter', 'It stopped. It always stops there.', { emotion: 'sad' }),
            ],
          }),
          opt('sos', 'Send: "Flight 702. 61 alive. We need a place to land."', {
            cost: 'You do not know who will read it.',
            fx: [set('c2_sos'), rel('daniel', { trust: 7, respect: 5 }), rel('noah', { trust: 4 }), rel('claire', { trust: -3 }), journal('We had one message. I told the world we were alive. Someone read it in one second.')],
            steps: [
              sfx('beep_ok'),
              think('Delivered.'),
              think('One second later: Read.'),
              say('noah', 'Read? I sent it to everyone. Who reads that fast?', { emotion: 'afraid', shot: { on: 'noah', size: 'close', move: 'push' } }),
            ],
          }),
          opt('self', 'Send my own message.', {
            cost: 'They will all know that you did.',
            fx: [inc('selfish'), hp(5), rel('daniel', { trust: -4 }), rel('claire', { trust: -3 }), journal('We had one message. I sent my own.')],
            steps: [
              when(regret('goodbye'), [think('I wrote: "Goodbye, Mum. I should have said it this morning." Delivered.')]),
              when(regret('apology'), [think('I wrote: "Jo, you were right, and I am sorry." Delivered.')]),
              when(regret('work'), [think('I wrote: "Rob, it is all in the second drawer. Finish it for us." Delivered.')]),
              say('noah', 'It is gone. The line is gone.', { emotion: 'sad' }),
              say('walter', 'Did yours arrive?', { emotion: 'worried', to: 'you' }),
              you('Yes.'),
              say('walter', 'Good. I am glad that one did.', { emotion: 'warm', shot: { on: 'walter', size: 'close' } }),
            ],
          }),
        ],
      }),
      music('none'),
      act('walter', { mark: 'aisle_mid', pose: 'stand', emotion: 'tired' }), act('noah', { mark: 'seat_14c' }),
      think('Later, when the others were pretending to sleep, he came to my seat.'),
      say('walter', 'May I ask you something foolish?', { emotion: 'worried', to: 'you', shot: { on: 'walter', size: 'medium', move: 'push' } }),
      say('walter', 'If you reach her and I do not, tell her I am sorry about the door. She will understand.', { emotion: 'sad' }),
      choose({
        id: 'c2_walter', prompt: 'He is holding the back of your seat to stay on his feet.', options: [
          opt('promise', 'I promise. I will tell her.', { tag: 'promise', fx: [promise('walter_call')], steps: [say('walter', 'Thank you. You are a good person. I have been wrong about that before. Not today.', { emotion: 'relieved' })] }),
          opt('door', 'What door?', { fx: [rel('victor', { respect: 2 })], steps: [say('walter', 'A very heavy one. Forgive me. I am tired.', { emotion: 'cold', shot: { on: 'walter', size: 'extreme' } }), think('He said it like a real door. With a real weight. Across the aisle, Victor stopped reading.')] }),
          opt('self', 'Tell her yourself. You will be there.', { steps: [say('walter', 'That is what she would say. The same voice, even.', { emotion: 'warm' })] }),
        ],
      }),
      goto('c2_tessa'),
    ]),

    // ------------------------------------------------------------------------------------------------ 3
    scene('c2_tessa', 'Seat 19A', [
      stage('cabin', { mood: 'night', ambience: 'cabin_quiet', music: 'none', view: 'aisle_low', cast: { ...CABIN, elena: { mark: 'galley', emotion: 'tired' } } }),
      cut(
        { shot: { view: 'aisle_low', move: 'static' }, dur: 2.6, sfx: 'metal_creak' },
        { shot: { on: 'tessa', size: 'close', move: 'push' }, dur: 2.6, sfx: 'cough', acts: [act('tessa', { pose: 'hurt', emotion: 'pain' })] },
        { shot: { on: 'maya', size: 'medium', move: 'handheld' }, dur: 3.4, sub: { who: 'maya', text: 'Hey. Hey! She is not breathing!', emotion: 'shock' } },
        { shot: { on: 'tessa', angle: 'high', size: 'medium' }, dur: 2.4, sfx: 'body_fall', acts: [act('tessa', { mark: 'aisle_back', pose: 'lie', emotion: 'pain' })] },
        { shot: { view: 'wide_front', move: 'handheld' }, dur: 2.4, sfx: 'crowd_gasp', music: 'tension', acts: [act('daniel', { mark: 'aisle_mid', emotion: 'worried' })] },
      ),
      act('sofia', { mark: 'aisle_back', pose: 'kneel', run: true, emotion: 'worried' }),
      say('sofia', 'Move. I am a doctor. Move!', { emotion: 'angry', shot: { on: 'sofia', size: 'medium', move: 'handheld' } }),
      say('sofia', 'Her heart is running and going nowhere. I need hands. You!', { emotion: 'worried', to: 'you' }),
      choose({
        id: 'c2_help', prompt: 'Tessa\'s lips are turning white.', seconds: 12, onTimeout: 'chest',
        options: [
          opt('chest', 'Push on her chest.', {
            steps: [
              task({ kind: 'pulse', id: 'c2_cpr', title: 'Keep her heart going', brief: 'Sofia counts. You push. Do not go faster because you are afraid.', level: 3, seconds: 24 }, [
                sfx('gasp'), say('sofia', 'Stop. She has it. Good. You listen. Most people do not listen.', { emotion: 'relieved' }), fx(rel('sofia', { trust: 9, respect: 8 })),
              ], [
                say('sofia', 'Too fast. Let me. Let me!', { emotion: 'angry' }), sfx('gasp'), say('sofia', 'There. She is back. Sit down before you fall down.', { emotion: 'tired' }), fx(rel('sofia', { trust: 5 }), hp(-3)),
              ]),
            ],
          }),
          opt('needle', 'Hold her arm still for the needle.', {
            steps: [
              task({ kind: 'steady', id: 'c2_needle', title: 'Hold her still', brief: 'The plane is shaking. Sofia has one chance to find the vein.', level: 3, seconds: 20 }, [
                sfx('gasp'), say('sofia', 'I am in. You can breathe now. Both of you.', { emotion: 'relieved' }), fx(rel('sofia', { trust: 9, respect: 8 })),
              ], [
                say('sofia', 'I missed. Again. Hold her. Hold her!', { emotion: 'angry' }), sfx('gasp'), say('sofia', 'There. That will be a big bruise. She will be alive to complain about it.', { emotion: 'tired' }), fx(rel('sofia', { trust: 5 })),
              ]),
            ],
          }),
          opt('crowd', 'Keep the others back so she can work.', {
            cost: 'Sofia will have to do it alone.',
            fx: [set('c2_k_ethan'), inc('led_group')],
            steps: [
              act('ethan', { mark: 'aisle_mid', pose: 'stand', emotion: 'desperate' }), act('daniel', { mark: 'seat_19c', pose: 'stand' }),
              you('Sit down! Everyone sit down! Give her air!'),
              say('ethan', 'Is she dying? She said she had hours. I mean... is she dying?', { emotion: 'desperate', shot: { on: 'ethan', size: 'close', move: 'push' } }),
              think('He had one hand in his pocket. He was holding something very carefully.'),
              sfx('gasp'),
              say('sofia', 'I have her. No thanks to anyone. I have her.', { emotion: 'tired' }),
              fx(rel('sofia', { trust: 2 }), rel('elena', { trust: 4 })),
            ],
          }),
        ],
      }),
      say('sofia', 'She needs adrenaline. The medical locker. Now.', { emotion: 'worried' }),
      say('elena', 'The key is gone. It is always on the hook. It is always on the hook!', { emotion: 'afraid', shot: { on: 'elena', size: 'medium', move: 'handheld' } }),
      sfx('keys'), sfx('lock_click'),
      think('She ran for the captain\'s key and opened the locker in front of all of us.'),
      say('elena', 'It is empty. Three boxes. There were three boxes.', { emotion: 'shock' }),
      fx(res('medicine', -1)),
      act('daniel', { mark: 'aisle_mid', pose: 'stand', emotion: 'angry' }),
      say('sofia', 'Daniel. This is not a normal medical emergency.', { emotion: 'afraid', whisper: true, to: 'daniel', shot: { two: ['sofia', 'daniel'] } }),
      say('daniel', 'Meaning what?', { emotion: 'worried', whisper: true, to: 'sofia' }),
      say('sofia', 'Meaning I have seen it before.', { emotion: 'cold', whisper: true, shot: { on: 'sofia', size: 'extreme' } }),
      act('tessa', { mark: 'seat_19a', pose: 'slump', emotion: 'tired' }), act('sofia', { mark: 'galley', pose: 'stand' }), act('daniel', { mark: 'aisle_front' }), act('maya', { mark: 'rear_galley' }),
      music('mystery'),
      think('They left me to watch her. One of her gloves had come off.'),
      think('A hospital band. And above it, a straight line across her arm. Brown on one side. White as paper on the other.'),
      say('tessa', 'Do not tell them. Please.', { emotion: 'desperate', whisper: true, to: 'you', shot: { on: 'tessa', size: 'close', move: 'push' } }),
      say('tessa', 'Last time people knew, they put me in a room with no handle on the inside.', { emotion: 'afraid', whisper: true }),
      choose({
        id: 'c2_band', major: true, prompt: 'She is holding your wrist with all the strength she has.',
        stakes: ['Sofia is trying to save her without knowing this.', 'Tessa thinks the truth is more dangerous than dying.', 'You may not be able to protect her from both.'],
        options: [
          opt('promise', 'I will not tell anyone. I promise.', {
            tag: 'promise', cost: 'Her doctor will be working blind.',
            fx: [promise('tessa_secret'), journal('Tessa asked me to hide what was on her arm. I gave her my word.')],
            steps: [
              say('tessa', 'Say it again. Like you mean it.', { emotion: 'suspicious' }),
              you('I promise.'),
              say('tessa', 'Okay. You mean it. That is so much worse.', { emotion: 'warm' }),
            ],
          }),
          opt('why', 'First tell me what it means.', {
            cost: 'Once you know, you cannot un-know it.',
            fx: [evid('tessa_chart'), journal('Tessa stood in the sun for nine minutes and lived. Someone has been following her since.')],
            steps: [
              say('tessa', 'I was outside when it was still a secret. Nine minutes. I was supposed to die.', { emotion: 'cold' }),
              say('tessa', 'Some people were very interested that I did not. They still are.', { emotion: 'afraid', shot: { on: 'tessa', size: 'extreme' } }),
              you('I cannot promise you anything, Tessa.'),
              say('tessa', 'No. But you told me that to my face. It is a nice change.', { emotion: 'tired' }),
            ],
          }),
          opt('sofia', 'Sofia has to know. She cannot help you blind.', {
            cost: 'You decide it for her, while she is too weak to stop you.',
            fx: [set('c2_sofia_knows'), rel('sofia', { trust: 9, respect: 5 }), journal('I told Sofia about the band on Tessa\'s wrist. Tessa asked me not to.')],
            steps: [
              say('tessa', 'Then why did you ask? People always ask, after they decide.', { emotion: 'sad' }),
              act('sofia', { mark: 'aisle_back', pose: 'kneel', emotion: 'shock' }),
              say('sofia', 'Nine minutes? In the sun? Nobody lives nine minutes.', { emotion: 'shock' }),
              say('tessa', 'I know. I am very rude.', { emotion: 'tired' }),
              fx(evid('tessa_chart')),
            ],
          }),
        ],
      }),
      goto('c2_locker'),
    ]),

    // ------------------------------------------------------------------------------------------------ 4
    scene('c2_locker', 'The locked cupboard', [
      stage('cabin', {
        mood: 'night', ambience: 'cabin', music: 'mystery', view: 'galley',
        cast: { ...CABIN, daniel: { mark: 'aisle_front', emotion: 'angry' }, elena: { mark: 'galley', emotion: 'worried' }, marcus: { mark: 'rear_galley', emotion: 'cold' }, sofia: { mark: 'aisle_back', pose: 'crouch', emotion: 'worried' }, tessa: { mark: 'seat_19a', pose: 'sleep', emotion: 'pain' } },
      }),
      say('daniel', 'Somebody took medicine from this plane while a woman was dying. I want a name.', { emotion: 'angry', shot: { on: 'daniel', size: 'medium', move: 'push' } }),
      say('elena', 'Nobody can leave. That is the only good thing about a plane.', { emotion: 'worried' }),
      say('ethan', 'So what, we are all prisoners now?', { emotion: 'angry' }),
      say('daniel', 'We are all in the same box. Somebody in it let her die to save himself.', { emotion: 'angry', to: 'ethan' }),
      think('Ethan opened his mouth and closed it again. I noticed. I did not yet know what I had noticed.'),
      say('daniel', 'They will talk to you. They do not talk to me. You have ten minutes. After that, we do it my way.', { emotion: 'cold', to: 'you' }),
      fx(objective('c2_thief', 'Find out who opened the medical locker')),
      explore({
        id: 'c2_search', objective: 'You have ten minutes. You cannot check everything. Find out who opened the locker.', from: 'galley', actions: 5, leave: 'Go back to Daniel',
        spots: [
          spot('med_locker', 'The medical locker', [
            think('No scratches on the lock. Somebody used a key, and closed it again after.'),
            think('A piece of blue cloth was caught in the hinge. Crew blue. I looked at every sleeve on the crew. None was torn.'),
            fx(set('c2_k_lock'), evid('torn_uniform')),
          ]),
          spot('floor_blood', 'Marks on the floor', [
            think('Four drops of blood. They did not go toward the seats. They went to the back wall of the plane, and stopped.'),
            when(is('jonah_bag', 'reported'), [think('I thought of a man hitting a wall. Twice.')]),
            fx(set('c2_k_blood')),
          ]),
          spot('manifest_clip', 'The passenger list', [
            think('Row 20. Row 21. Row 23.'),
            think('Somebody had torn a piece out, by hand. The paper was still soft at the edge.'),
            when(has('c2_warm'), [think('Row 22. The seat that was warm.')]),
            fx(evid('manifest_page'), set('seat22c')),
          ]),
          spot('bag_19a', 'Tessa\'s bag', [
            think('I waited until she was asleep. I did not like myself very much.'),
            think('At the bottom was Elena\'s key. It was wrapped in a page of homework. Statistics, second year.'),
            fx(set('c2_k_key')),
          ]),
          spot('jumpseat', 'The crew seat', [
            think('Two hooks. One for the key, one for Elena\'s blue jacket. Both hooks were empty.'),
            say('elena', 'My jacket? I thought I was wearing it.', { emotion: 'worried' }),
            fx(set('c2_k_hook')),
          ]),
        ],
        talks: [
          talk('marcus', [
            say('marcus', 'Go ahead. Ask me about the blood.', { emotion: 'cold' }),
            you('Whose blood is it?'),
            say('marcus', 'Mine is on the towel. I do not know whose is on the floor.', { emotion: 'cold', shot: { on: 'marcus', size: 'close' } }),
            you('Daniel says you have tools.'),
            say('marcus', 'I build houses. Daniel had his mind made up before he asked my name.', { emotion: 'angry' }),
            think('He answered everything. He never once looked surprised to be asked.'),
            fx(set('c2_k_marcus')),
          ]),
          talk('noah', [
            say('noah', 'I saw somebody at the locker. It was Bennett.', { emotion: 'worried', whisper: true }),
            you('You are Bennett.'),
            say('noah', 'The other one! Not me. Not her. Him. This is why I always say no relation!', { emotion: 'desperate' }),
            fx(set('c2_k_noah'), rel('noah', { trust: 3 })),
          ]),
          talk('elena', [
            you('Who stood near the hook tonight?'),
            say('elena', 'Me. Marcus, for a towel. And Ethan. He asked me for water three times.', { emotion: 'worried' }),
            say('elena', 'The third time, his cup was still full.', { emotion: 'suspicious', shot: { on: 'elena', size: 'close', move: 'push' } }),
            fx(set('c2_k_elena')),
          ]),
          talk('ethan', [
            say('ethan', 'What? I am sitting. Is sitting a crime now?', { emotion: 'angry' }),
            you('Where were you for twenty minutes?'),
            say('ethan', 'In the toilet. Do you want details?', { emotion: 'angry' }),
            say('claire', 'Ethan.', { emotion: 'worried', to: 'ethan' }),
            think('His leg would not stop moving. His eyes went to the back of the plane, and came home again.'),
            fx(set('c2_k_ethan')),
          ]),
        ],
      }),
      stage('cabin', {
        mood: 'night', ambience: 'cabin', music: 'confrontation', view: 'wide_front',
        cast: { ...CABIN, daniel: { mark: 'aisle_front', pose: 'arms_crossed', emotion: 'angry' }, elena: { mark: 'galley', emotion: 'worried' }, marcus: { mark: 'aisle_mid', emotion: 'cold' }, sofia: { mark: 'aisle_back', emotion: 'worried' }, tessa: { mark: 'seat_19a', pose: 'sleep', emotion: 'pain' } },
      }),
      say('daniel', 'Time. I have a man with tools and blood on his hand. Tell me why I am wrong.', { emotion: 'cold', to: 'you', shot: { two: ['daniel', 'marcus'] } }),
      task({
        kind: 'deduce', id: 'c2_proof', title: 'How was it opened?', brief: 'Daniel thinks somebody broke in. Choose the facts that show how it really happened.', level: 2,
        claim: 'The thief used the key. Nobody broke in.',
        clues: [
          { text: 'The key is not on its hook.', proof: true },
          { text: 'The lock still worked when Elena opened it.', proof: true },
          { text: 'There are no scratches on the lock.', proof: true, needs: has('c2_k_lock') },
          { text: 'Elena\'s key was hidden in a bag in row 19.', proof: true, needs: has('c2_k_key') },
          { text: 'Marcus carries tools.' },
          { text: 'There is blood on the floor, and it goes to the back wall.', needs: has('c2_k_blood') },
          { text: 'Marcus cut his own hand on the gate door.', needs: has('c2_k_marcus') },
          { text: 'Elena\'s blue jacket is missing too.', needs: has('c2_k_hook') },
          { text: 'Blue cloth was caught in the hinge.', needs: has('c2_k_lock') },
          { text: 'A page is torn out of the passenger list.', needs: has('seat22c') },
        ],
      }, [
        say('daniel', 'So it was someone who stood next to that hook. Not a man with a crowbar.', { emotion: 'worried' }),
        think('Marcus breathed out. I had not noticed he was holding it.'),
        fx(rel('daniel', { respect: 5 }), rel('marcus', { trust: 5 })),
      ], [
        say('daniel', 'That proves nothing. I see tools, blood, and a man who will not look at me.', { emotion: 'angry' }),
        fx(rel('marcus', { trust: -2 })),
      ]),
      choose({
        id: 'c2_accuse', major: true, prompt: 'Daniel wants a name. Everyone in the cabin is listening.',
        stakes: ['The person you name will be tied up for the night.', 'If you are wrong, they will never forget who said it.', 'If you say nothing, Daniel will do it his way.'],
        options: [
          opt('marcus', 'Marcus. He has tools, and he will not explain himself.', {
            cost: 'You have no proof. You have the way he looks.',
            fx: [set('accused_wrong', 'marcus'), rel('marcus', { trust: -15, resentment: 18 }), morale(-4)],
            steps: [
              say('marcus', 'Say it louder. The people in the back did not hear how sure you are.', { emotion: 'cold', to: 'you' }),
              act('marcus', { pose: 'hands_up' }),
              think('He turned around and put his wrists together behind his back. Nobody had told him to. He knew how.'),
              act('ethan', { mark: 'aisle_mid', pose: 'stand', emotion: 'desperate' }), act('marcus', { mark: 'seat_14d', pose: 'stand' }),
              say('ethan', 'Stop. Stop it! He did not do anything. It was me.', { emotion: 'desperate', shot: { on: 'ethan', size: 'close', move: 'push' } }),
              fx(journal('I named Marcus in front of everyone. I was wrong. Ethan confessed to save him.')),
            ],
          }),
          opt('noah', 'Noah. He has been inside the wires all night.', {
            cost: 'He is already afraid of everybody. This makes it true.',
            fx: [set('accused_wrong', 'noah'), rel('noah', { trust: -14, resentment: 10, fear: 10 }), morale(-4)],
            steps: [
              say('noah', 'Me? No! I took a fuse! One fuse, for the radio! I was going to say it!', { emotion: 'afraid' }),
              say('daniel', 'Empty your pockets.', { emotion: 'cold', to: 'noah' }),
              say('noah', 'Okay. Okay. Please do not shout.', { emotion: 'afraid', pose: 'hands_up', shot: { on: 'noah', size: 'close' } }),
              act('ethan', { mark: 'aisle_mid', pose: 'stand', emotion: 'angry' }), act('marcus', { mark: 'seat_14d', pose: 'stand' }),
              say('ethan', 'Leave him alone! He says sorry to furniture. It was me. I took it.', { emotion: 'angry' }),
              fx(journal('I named Noah in front of everyone. I was wrong. Ethan confessed to save him.')),
            ],
          }),
          opt('elena', 'Elena. It was her key.', {
            cost: 'Sixty people do what she says. After this, they may stop.',
            fx: [set('accused_wrong', 'elena'), rel('elena', { trust: -15, resentment: 12 }), morale(-5)],
            steps: [
              say('elena', 'I counted you tonight. You were number forty. I was glad you were here.', { emotion: 'sad', to: 'you', shot: { on: 'elena', size: 'close', move: 'push' } }),
              think('She took off her name badge and put it on the counter, very gently.'),
              act('ethan', { mark: 'aisle_mid', pose: 'stand', emotion: 'desperate' }), act('marcus', { mark: 'seat_14d', pose: 'stand' }),
              say('ethan', 'No. No, not her. She gave me water. It was me.', { emotion: 'desperate' }),
              fx(journal('I named Elena in front of everyone. I was wrong. Ethan confessed to save her.')),
            ],
          }),
          opt('ethan', 'Ethan. He was the last one near that key.', {
            need: any(has('c2_k_key'), has('c2_k_noah'), has('c2_k_elena'), has('c2_k_ethan')), lockedText: 'Nothing you found points to him.', tag: 'evidence', cost: 'His sister will hear it in front of everyone.',
            fx: [set('accused_wrong', 'none'), rel('daniel', { respect: 7 }), rel('claire', { trust: -4 }), rel('ethan', { trust: -4, respect: 5 })],
            steps: [
              when(has('c2_k_key'), [you('The key was wrapped in your homework, Ethan.')], [you('Three cups of water, Ethan. You were never thirsty.')]),
              say('claire', 'No. Tell them no.', { emotion: 'desperate', to: 'ethan' }),
              act('ethan', { mark: 'aisle_mid', pose: 'stand', emotion: 'sad' }), act('marcus', { mark: 'seat_14d', pose: 'stand' }),
              wait(1),
              say('ethan', 'You could have asked me first. Just you. Quietly.', { emotion: 'sad', to: 'you', shot: { on: 'ethan', size: 'close', move: 'push' } }),
              fx(journal('I found out that Ethan opened the locker. I said it in front of his sister.')),
            ],
          }),
          opt('none', 'I am not sure. I will not guess with someone\'s life.', {
            cost: 'Then Daniel searches everyone. The old, the sick, the children.',
            fx: [set('accused_wrong', 'none'), rel('maya', { trust: 4, respect: 5 }), rel('marcus', { trust: 5 }), rel('daniel', { trust: -4 }), morale(-3)],
            steps: [
              say('daniel', 'Then we open every bag. Everyone, stand up. Hands on the seat in front of you.', { emotion: 'cold' }),
              sfx('crowd_murmur'),
              think('An old woman started to cry. She did not understand what she had done.'),
              act('ethan', { mark: 'aisle_mid', pose: 'stand', emotion: 'desperate' }), act('marcus', { mark: 'seat_14d', pose: 'stand' }),
              say('ethan', 'Stop. Do not do this to them. It is in my bag. It was me.', { emotion: 'desperate' }),
              fx(journal('I would not guess a name. Daniel started to search everyone. Ethan confessed to stop it.')),
            ],
          }),
        ],
      }),
      fx(done('c2_thief')),
      goto('c2_ethan'),
    ]),

    // ------------------------------------------------------------------------------------------------ 5
    scene('c2_ethan', 'Two boxes', [
      stage('cabin', {
        mood: 'night', ambience: 'cabin', music: 'confrontation', view: 'galley',
        cast: {
          ethan: { mark: 'galley', emotion: 'afraid' }, daniel: { mark: 'deck_door', pose: 'arms_crossed', emotion: 'angry' }, claire: { mark: 'aisle_front', emotion: 'desperate' }, sofia: { mark: 'aisle_mid', emotion: 'tired' },
          marcus: { mark: 'seat_7d', emotion: 'cold' }, victor: 'seat_7c', walter: 'seat_3a', adrian: 'seat_3c', tessa: { mark: 'seat_19a', pose: 'slump', emotion: 'afraid' }, maya: 'seat_19c', noah: 'seat_14c',
        },
      }),
      think('We took him behind the curtain. He put two small boxes on the counter, carefully, like eggs.'),
      say('sofia', 'There were three.', { emotion: 'cold' }),
      say('ethan', 'I used one.', { emotion: 'afraid', shot: { on: 'ethan', size: 'medium', move: 'push' } }),
      say('daniel', 'On who?', { emotion: 'angry', to: 'ethan' }),
      think('He looked down the aisle. Not at a person. At the closed window in row 19.'),
      say('ethan', 'I am not going to tell you.', { emotion: 'desperate' }),
      say('claire', 'Ethan, please. Tell them.', { emotion: 'desperate', to: 'ethan' }),
      say('ethan', 'I gave my word, Claire. You are the one who says that matters.', { emotion: 'sad', to: 'claire' }),
      sfx('glass_break', 0.3),
      say('sofia', 'One of these is broken. So I have one dose. One. For the whole plane.', { emotion: 'shock' }),
      say('daniel', 'Then he sits with his hands tied until we land. I have sixty people to think about.', { emotion: 'cold', shot: { two: ['daniel', 'claire'] } }),
      choose({
        id: 'c2_case', major: true, prompt: 'Claire and Daniel are both looking at you.',
        stakes: ['A woman nearly died while the medicine was in his pocket.', 'He will not say who it was for.', 'The whole plane will treat him the way you treat him now.'],
        options: [
          opt('defended', 'He stays free. I will answer for him.', {
            cost: 'If he does it again, it is your fault too.',
            fx: [set('ethan_case', 'defended'), rel('claire', { trust: 11, loyalty: 8 }), rel('ethan', { trust: 9, loyalty: 8 }), rel('daniel', { trust: -6, resentment: 5 })],
            steps: [
              say('daniel', 'Then he is yours. Every hour of him.', { emotion: 'cold', to: 'you' }),
              say('ethan', 'I did not ask you to do that.', { emotion: 'suspicious' }),
              say('claire', 'Nobody ever did that for him. Not one time. Remember it, Ethan.', { emotion: 'warm' }),
              fx(journal('Ethan stole medicine and would not say why. I said I would answer for him.')),
            ],
          }),
          opt('daniel', 'Daniel is right. Tie his hands.', {
            cost: 'He is twenty-one. His sister is standing next to him.',
            fx: [set('ethan_case', 'daniel'), set('ethan_tied'), rel('daniel', { trust: 9, respect: 5 }), rel('claire', { trust: -13, resentment: 12 }), rel('ethan', { trust: -12, resentment: 14 }), morale(-2)],
            steps: [
              say('claire', 'I held those hands when he was ten. If you want them tied, you will watch.', { emotion: 'cold', to: 'you', shot: { on: 'claire', size: 'close', move: 'push' } }),
              act('ethan', { pose: 'hurt', emotion: 'sad' }),
              think('I watched. Daniel used a seat belt. He was gentle about it. That made it worse.'),
              say('ethan', 'It is fine, Claire. Do not cry in front of them.', { emotion: 'sad' }),
              fx(journal('I told Daniel to tie Ethan\'s hands. Claire made me watch.')),
            ],
          }),
          opt('explained', 'It was for Tessa. If he will not say it, I will.', {
            cost: 'Her secret belongs to everyone after this.',
            fx: [set('ethan_case', 'explained'), set('knows_ethan_secret'), set('c2_sofia_knows'), inc('shared_evidence'), evid('tessa_chart'), rel('ethan', { trust: -5, respect: 5 }), rel('claire', { trust: 6 }), rel('sofia', { trust: 5 })],
            steps: [
              you('Look at her arm. He was keeping her alive.'),
              sfx('crowd_murmur'),
              think('The curtain was open. Row 18 stood up and found other seats. Nobody had told them to.'),
              when(promised('tessa_secret'), [
                fx(promise('tessa_secret', 'broken')),
                say('tessa', 'You said it twice. Like you meant it.', { emotion: 'cold', to: 'you', shot: { on: 'tessa', size: 'close', move: 'push' } }),
              ], [say('tessa', 'Come on, then. Look. Everybody look. It is free.', { emotion: 'sad', shot: { on: 'tessa', size: 'close', move: 'push' } })]),
              say('sofia', 'Nine minutes in the sun? Nobody lives nine minutes.', { emotion: 'shock' }),
              say('ethan', 'I would have sat there tied up all night. That was the whole point.', { emotion: 'angry', to: 'you' }),
              fx(journal('I told the whole plane that the medicine was for Tessa. Ethan went free. The seats around her emptied.')),
            ],
          }),
          opt('quiet', 'The cabin heard shouting, nothing else. We say we found them under a seat.', {
            tag: 'lie', cost: 'Everyone behind this curtain will have to keep lying.',
            fx: [set('ethan_case', 'quiet'), set('knows_ethan_secret'), inc('hid_evidence'), rel('ethan', { trust: 9, loyalty: 5 }), rel('claire', { trust: 7 }), rel('daniel', { trust: -5, respect: -3 })],
            steps: [
              say('daniel', 'You want me to lie to them.', { emotion: 'angry' }),
              you('I want them to sleep.'),
              say('ethan', 'It was for Tessa. She has had it before. She knew the dose. She made me swear.', { emotion: 'desperate', whisper: true, to: 'you' }),
              when(is('accused_wrong', 'marcus'), [
                say('marcus', 'And me? They all saw you point at me. What did you find under my seat?', { emotion: 'cold', to: 'you', shot: { on: 'marcus', size: 'close' } }),
                fx(rel('marcus', { resentment: 6 })),
              ]),
              fx(journal('We told the plane the medicine was found under a seat. Five of us know it is a lie.')),
            ],
          }),
          opt('searched', 'Open his bag. All of it. On the floor.', {
            cost: 'He will never forget it. Neither will she.',
            fx: [set('ethan_case', 'searched'), set('knows_ethan_secret'), res('water', 2), rel('daniel', { trust: 5 }), rel('ethan', { trust: -13, resentment: 12 }), rel('claire', { trust: -9, resentment: 6 })],
            steps: [
              sfx('zip_bag'),
              think('Six bottles of water. A photo of a woman with Claire\'s eyes. A note that was not in his handwriting.'),
              think('"If I go white, use half. Do not call the doctor. T."'),
              say('claire', 'That is our mother. You put our mother on the floor.', { emotion: 'cold', to: 'you', shot: { on: 'claire', size: 'extreme' } }),
              fx(journal('I emptied Ethan\'s bag on the floor. There was a note from Tessa in it, and a photo of his mother.')),
            ],
          }),
        ],
      }),
      fx(res('medicine', 1)),
      music('none'),
      sfx('crowd_gasp'),
      goto('c2_dose'),
    ]),

    // ------------------------------------------------------------------------------------------------ 6
    scene('c2_dose', 'One dose', [
      stage('cabin', {
        mood: 'night', ambience: 'cabin', music: 'tension', view: 'wide_back',
        cast: { ...CABIN, passenger2: { mark: 'aisle_mid', pose: 'kneel', emotion: 'desperate' }, sofia: { mark: 'aisle_front', emotion: 'worried' }, tessa: { mark: 'seat_19a', pose: 'slump', emotion: 'pain' }, ethan: { mark: 'seat_14a', emotion: 'desperate' }, elena: { mark: 'galley', emotion: 'afraid' } },
      }),
      cut(
        { shot: { on: 'passenger2', size: 'medium', move: 'handheld' }, dur: 4, sub: { who: 'passenger2', text: 'He is cold! Paul is cold! Somebody help me!', emotion: 'desperate' } },
        { shot: { view: 'overhead', move: 'push' }, dur: 2.2, sfx: 'breath_fast', acts: [act('sofia', { mark: 'aisle_mid', pose: 'kneel', emotion: 'shock', run: true })] },
        { shot: { on: 'maya', size: 'medium', move: 'handheld' }, dur: 3.4, sub: { who: 'maya', text: 'Doctor! Tessa is going again! Doctor!', emotion: 'desperate' } },
        { shot: { on: 'sofia', size: 'extreme' }, dur: 2.4, sfx: 'heartbeat', music: 'none' },
      ),
      say('sofia', 'The same cold. The same white skin. Both of them.', { emotion: 'shock', shot: { on: 'sofia', size: 'close' } }),
      say('sofia', 'In a hospital, three of us would decide this together. Here, there is me.', { emotion: 'afraid', to: 'you' }),
      say('sofia', 'She is younger. Her heart is stronger. She has the better chance.', { emotion: 'cold' }),
      when(any(is('d.c1_hold', 'hold'), is('d.c1_hold', 'run')), [
        say('passenger2', 'You kept that door open for us. Please. One more time. Please.', { emotion: 'desperate', to: 'you', shot: { on: 'passenger2', size: 'close', move: 'push' } }),
      ], [
        when(is('d.c1_hold', 'shut'),
          [say('passenger2', 'You let a door close on him today. Do not do it twice.', { emotion: 'desperate', to: 'you', shot: { on: 'passenger2', size: 'close', move: 'push' } })],
          [say('passenger2', 'He drove a bus for thirty years. He never left one person at a stop. Please.', { emotion: 'desperate', to: 'you', shot: { on: 'passenger2', size: 'close', move: 'push' } })]),
      ]),
      say('ethan', 'Nobody is going to beg for Tessa! She has nobody! So I am begging!', { emotion: 'desperate' }),
      think('Paul had one shoe on. His wife was holding the other one.'),
      say('passenger2', 'I am Nora. He is Paul. I want you to know our names before you choose.', { emotion: 'desperate', to: 'you' }),
      when(has('c2_sofia_knows'),
        [say('sofia', 'If she lived nine minutes in the sun, her body may know the way back. Cold. Dark. Water. Maybe.', { emotion: 'worried' })],
        [say('sofia', 'And Tessa is hiding something from me. I cannot treat a secret.', { emotion: 'angry', shot: { on: 'sofia', size: 'close' } })]),
      choose({
        id: 'c2_dose_for', major: true, prompt: 'One dose. Two people. Sofia is holding the needle and looking at you.',
        stakes: ['There is no more until you land.', 'Sofia says Tessa has the better chance.', 'Paul\'s wife will hear your answer. So will Tessa.'],
        options: [
          opt('tessa', 'Give it to Tessa.', {
            cost: 'Paul has minutes.',
            fx: [set('c2_paul_dead'), res('medicine', -1), morale(-7), rel('ethan', { trust: 10, loyalty: 6 }), rel('sofia', { respect: 5 }), rel('daniel', { trust: -2 })],
            steps: [
              music('sorrow'),
              think('Sofia did not look up. She walked past row 9 and put the needle in Tessa\'s arm.'),
              say('passenger2', 'He was only in the light for four seconds.', { emotion: 'shock', shot: { on: 'passenger2', size: 'close' } }),
              wait(1.5),
              think('She put the shoe back on his foot. She tied it with two knots, so it would not come off.'),
              fx(souls(-1), journal('There was one dose. I said Tessa. Paul died in row 9, with both his shoes on.')),
            ],
          }),
          opt('paul', 'Give it to Paul.', {
            cost: 'Tessa will have to fight with nothing.',
            fx: [set('tessa_weak'), res('medicine', -1), morale(2), rel('ethan', { trust: -9, resentment: 9 }), rel('claire', { trust: 2 }), rel('sofia', { respect: -2 })],
            steps: [
              think('His chest went up. His wife put her head down on it and listened, like it was the sea.'),
              act('sofia', { mark: 'aisle_back', pose: 'kneel' }), act('daniel', { mark: 'aisle_mid', pose: 'stand' }),
              think('Then Sofia and Daniel worked on Tessa for a quarter of an hour. With nothing. With their hands.'),
              say('tessa', 'Did I miss dinner?', { emotion: 'pain', whisper: true, shot: { on: 'tessa', size: 'close', move: 'push' } }),
              think('She was alive. The white never went out of her lips.'),
              say('ethan', 'I saw your face. You did not even look at her.', { emotion: 'angry', to: 'you' }),
              fx(journal('There was one dose. I said Paul. Tessa lived, but part of her did not come back.')),
            ],
          }),
          opt('truth', 'Tell Sofia what is on Tessa\'s wrist.', {
            if: not(has('c2_sofia_knows')), cost: 'She begged you not to. The whole cabin will hear why. And it uses our drinking water.',
            fx: [set('c2_sofia_knows'), evid('tessa_chart'), res('medicine', -1), res('water', -2), rel('sofia', { trust: 9, respect: 6 }), rel('ethan', { trust: -2 }), inc('shared_evidence')],
            steps: [
              say('sofia', 'Nine minutes in the sun? Then this drug would kill her! Cold. Dark. Water. Give the dose to him!', { emotion: 'shock', shot: { on: 'sofia', size: 'close', move: 'handheld' } }),
              fx(journal('I told Sofia the secret on Tessa\'s wrist. Now both of them have a chance. Adrian heard it too.')),
            ],
          }),
          opt('cold', 'The dose for Paul. Cold and dark for Tessa.', {
            if: has('c2_sofia_knows'), cost: 'Sofia said maybe. It uses our drinking water, and everyone will hear why it might work.', tag: 'evidence',
            fx: [res('medicine', -1), res('water', -2), rel('sofia', { trust: 7, respect: 6 }), rel('ethan', { trust: 4 })],
            steps: [
              you('She lived nine minutes in the light. Maybe she knows the way back.'),
              fx(journal('One dose, two people. We gave the drug to Paul and ice to Tessa. Adrian heard why.')),
            ],
          }),
        ],
      }),
      when(any(is('d.c2_dose_for', 'truth'), is('d.c2_dose_for', 'cold')), coldCure),
      goto('c2_night'),
    ]),

    // ------------------------------------------------------------------------------------------------ 7
    scene('c2_night', 'What is left', [
      stage('cabin', {
        mood: 'dark', ambience: 'cabin_quiet', music: 'warmth', view: 'wide_back', via: 'fade',
        cast: { ...CABIN, claire: { mark: 'aisle_mid', emotion: 'tired' }, elena: { mark: 'galley', pose: 'write', emotion: 'tired' }, passenger2: { mark: 'your_seat', emotion: 'tired' }, mother: { mark: 'aisle_front', emotion: 'tired' }, girl: { mark: 'aisle_back', emotion: 'tired' }, daniel: { mark: 'rear_galley', emotion: 'tired' } },
      }),
      when(has('c2_paul_dead'), [
        music('sorrow'),
        say('elena', 'Sixty.', { emotion: 'sad', shot: { on: 'elena', size: 'close', move: 'push' } }),
        think('She wrote it down. Then she held the pen for a while.'),
      ], [
        say('elena', 'Sixty-one. Still sixty-one. I was ready to write another number.', { emotion: 'relieved', shot: { on: 'elena', size: 'close', move: 'push' } }),
      ]),
      say('elena', 'We loaded food for a two-hour flight. This is all of it.', { emotion: 'worried', to: 'you' }),
      think('One drawer. Crackers, small bottles, nine trays of cold rice. Behind her, sixty people were pretending not to look.'),
      when(is('d.c1_box', 'get'), [say('mother', 'You burned your hand for this box. So I am asking you, and not them. What do we do with it?', { emotion: 'tired', to: 'you' })]),
      when(any(has('c2_biscuits'), is('d.c1_box', 'get')), [
        choose({
          id: 'c2_box', prompt: 'You remember the box with the blue ribbon.', options: [
            opt('tell', 'Tell Elena about the biscuits.', {
              fx: [res('food', 2)], steps: [
                say('girl', 'Those are for Grandma.', { emotion: 'sad', shot: { on: 'girl', size: 'close' } }),
                say('mother', 'Grandma would... Grandma likes it when you share.', { emotion: 'sad', to: 'girl' }),
                say('girl', 'One plane for everybody. The captain gets two.', { emotion: 'warm' }),
                fx(morale(4)),
              ],
            }),
            opt('silent', 'Leave it closed. It is for Grandma.', { fx: [morale(2)], steps: [think('Some things should still be for Grandma. I told myself that, and I was hungry.')] }),
          ],
        }),
      ]),
      say('elena', 'You look them in the eye. So you hand it out. I cannot do it again tonight.', { emotion: 'tired', to: 'you' }),
      ration('c2_ration', 3, 4, 'A few packs of food and water for the whole plane. It is not enough for everyone, and they can all see that.'),
      when(has('c2_ration.short_crew'), [
        fx(inc('crew_tired')),
        say('elena', 'Nothing for the pilots. All right. I will tell them it was close.', { emotion: 'worried' }),
      ]),
      when(is('c2_ration.worst', 'young'), [
        say('girl', 'It is okay. I am not hungry.', { emotion: 'sad', shot: { on: 'girl', size: 'close' } }),
        think('She was looking at my hands when she said it.'),
      ]),
      when(is('c2_ration.worst', 'hurt'), [say('sofia', 'You gave the least to the ones who cannot get up and complain. I noticed.', { emotion: 'cold', to: 'you' })]),
      when(is('c2_ration.worst', 'rest'), [say('crowd', 'Some people ate. I just want to say that. Some people ate.', { emotion: 'angry', shot: { view: 'wide_front' } })]),
      when(is('c2_ration.worst', 'you'), [say('claire', 'You skipped yourself. My mother did that. Eat this. Do not argue.', { emotion: 'warm', to: 'you' }), fx(rel('claire', { trust: 4 }), hp(4))]),
      say('claire', 'Can I sit here for a minute?', { emotion: 'tired', to: 'you', shot: { on: 'claire', size: 'medium', move: 'push' } }),
      when(has('ethan_tied'), [say('claire', 'I should hate you. I do, a little. But you watched when I asked you to. So I am asking you, and not them.', { emotion: 'sad' })]),
      say('claire', 'If something happens to me, he will do something stupid to be brave. Will you look after him?', { emotion: 'worried', shot: { on: 'claire', size: 'close' } }),
      choose({
        id: 'c2_claire', prompt: 'Ethan is asleep with his mouth open. He looks about ten.', options: [
          opt('promise', 'Yes. I promise.', { tag: 'promise', fx: [promise('claire_ethan'), rel('claire', { trust: 9, loyalty: 6 })], steps: [say('claire', 'Do not tell him I asked. He would jump off the plane.', { emotion: 'warm' })] }),
          opt('try', 'I will try. I will not swear it.', { fx: [rel('claire', { trust: 3, respect: 7 })], steps: [say('claire', 'That is honest. I wish it helped more.', { emotion: 'sad' })] }),
          opt('trust', 'He does not need a guard. He needs you to believe him.', {
            fx: [rel('claire', { trust: -2, respect: 5 }), rel('ethan', { trust: 6 })], steps: [
              say('claire', 'That is easy to say when he is not yours.', { emotion: 'cold' }),
              think('Ethan\'s eyes were closed. He was not asleep. He was smiling.'),
            ],
          }),
        ],
      }),
      goto('c2_song'),
    ]),

    // ------------------------------------------------------------------------------------------------ 7b
    scene('c2_song', 'A bad singer', [
      stage('cabin', {
        mood: 'dark', ambience: 'cabin_quiet', music: 'none', view: 'wide_back',
        cast: { ...CABIN, girl: { mark: 'your_seat', pose: 'cower', emotion: 'sad' }, mother: { mark: 'rear_galley', pose: 'slump', emotion: 'tired' }, daniel: { mark: 'aisle_back', pose: 'sit', emotion: 'tired' }, elena: { mark: 'galley', pose: 'lean', emotion: 'tired' } },
      }),
      sfx('crying', 0.4),
      think('Around ten o\'clock Nell started to cry. Not loud. That was the problem. She was trying not to wake anybody.'),
      when(has('c2_paul_dead'),
        [say('girl', 'Why does the man in row nine have a blanket on his face?', { emotion: 'worried', whisper: true, shot: { on: 'girl', size: 'close', move: 'push' } }), think('Nobody in the cabin was asleep. Nobody answered her.')],
        [say('girl', 'If I close my eyes, will somebody watch the window?', { emotion: 'worried', whisper: true, shot: { on: 'girl', size: 'close', move: 'push' } }), think('Nobody in the cabin was asleep. Nobody knew what to say.')]),
      act('walter', { mark: 'aisle_mid', pose: 'kneel', emotion: 'warm' }),
      say('walter', 'May I? I know one song. I know it badly.', { emotion: 'warm', to: 'girl', shot: { on: 'walter', size: 'medium', move: 'push' } }),
      cut(
        { shot: { view: 'aisle_low', move: 'push' }, dur: 5.2, music: 'warmth', sub: { who: 'walter', text: '"Rain on the roof, rain on the floor, somebody is still walking home."', emotion: 'warm' } },
        { shot: { on: 'marcus', size: 'close' }, dur: 2.4 },
        { shot: { two: ['claire', 'ethan'], size: 'close', move: 'push' }, dur: 2.6 },
        { shot: { on: 'girl', size: 'close' }, dur: 4.6, sub: { who: 'walter', text: '"Leave the light on. Leave the door. Somebody is still walking home."', emotion: 'sad' } },
        { shot: { on: 'victor', size: 'extreme', move: 'push' }, dur: 2.8, acts: [act('victor', { emotion: 'sad' })] },
      ),
      say('girl', 'Did you make that?', { emotion: 'tired' }),
      say('walter', 'For my daughter, when she was as small as you. Then I grew old and clever, and I made a door that closes.', { emotion: 'sad' }),
      say('girl', 'That is silly.', { emotion: 'tired' }),
      say('walter', 'It is the silliest thing I ever did.', { emotion: 'sad', shot: { on: 'walter', size: 'extreme' } }),
      think('She was asleep before he stood up. For ten minutes nobody on that plane was afraid.'),
      fx(morale(4)),
      goto('c2_under'),
    ]),

    // ------------------------------------------------------------------------------------------------ 7c
    scene('c2_under', 'Under the floor', [
      stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'none', view: 'aisle_low', cast: { ...CABIN, marcus: { mark: 'rear_galley', pose: 'crouch', emotion: 'suspicious' }, daniel: { mark: 'aisle_front', pose: 'sit', emotion: 'tired' }, elena: { mark: 'galley', pose: 'sleep' } } }),
      think('Because it was so quiet, I heard it. Below my shoes. A cough. Then nothing, as if somebody had bitten his sleeve.'),
      sfx('cough', 0.25), wait(1),
      say('marcus', 'You heard it too. Good. I thought it was only me.', { emotion: 'suspicious', whisper: true, shot: { on: 'marcus', size: 'medium', move: 'push' } }),
      say('marcus', 'There is a small air grille in this floor. Under it is the cargo hold. There are no dogs on the list. I asked.', { emotion: 'worried', whisper: true }),
      when(has('stayed_behind'), [think('A hand took my wrist in the dark down there. It pulled me away from the door that was closing.')]),
      when(any(has('c2_k_blood'), is('jonah_bag', 'reported')), [think('Blood that goes to the back wall and stops. A wall does not bleed.')]),
      fx(objective('c2_hold', 'Somebody is under the floor. Decide what to do about him')),
      choose({
        id: 'c2_floor', major: true, prompt: 'Somebody is breathing under the grille. He has stopped moving. He knows you are there.',
        stakes: ['He is not on any list. He may be the reason somebody is counting.', 'He is cold, hurt and afraid. Frightened people do things.', 'Marcus will do what you do.'],
        options: [
          opt('feed', 'Push bread and water through the gap. Tell nobody.', {
            cost: 'It comes out of everybody\'s share. And Elena is counting.',
            fx: [res('food', -1), res('water', -1), inc('hid_evidence'), rel('marcus', { trust: 5 })],
            steps: [
              think('Fingers came up and took the bread very carefully, the way you take something from a stranger\'s dog.'),
              fx(status('jonah', 'nearby')), say('jonah', 'Do not count me out loud. Please. They are listening for the number.', { emotion: 'afraid', whisper: true, shot: { view: 'aisle_low', move: 'push' } }), fx(status('jonah', 'missing')),
              say('marcus', 'I heard nothing. I was never here.', { emotion: 'neutral', whisper: true }),
              fx(journal('There is a man under the floor of the plane. Marcus and I fed him. We told nobody.')),
            ],
          }),
          opt('open', 'Wake Daniel. We open the floor now.', {
            cost: 'If he is afraid, he may fight. If he is innocent, you have ended his hiding place.',
            fx: [rel('daniel', { trust: 6, respect: 3 }), rel('marcus', { trust: -2 })],
            steps: [
              act('daniel', { mark: 'rear_galley', run: true, emotion: 'angry' }), sfx('metal_bang'), sfx('footsteps_run', 0.4),
              say('daniel', 'A blanket. A pen. Blood on the wall. It is still warm here.', { emotion: 'suspicious', shot: { on: 'daniel', size: 'medium', move: 'handheld' } }),
              think('Behind the suitcases a small door was moving. He knew this plane better than we did.'),
              say('daniel', 'So we have a passenger who runs from help. Nobody sleeps alone tonight.', { emotion: 'cold' }),
              fx(morale(-3), res('battery', 1), journal('We opened the floor. The man was gone. He left a blanket, a pen and blood.')),
            ],
          }),
          opt('ask', 'Lie down on the floor and talk to him.', {
            cost: 'He will know your voice, and that you know.',
            fx: [rel('marcus', { respect: 3 })],
            steps: [
              you('How many of you are down there?', { whisper: true }),
              fx(status('jonah', 'nearby')), say('jonah', 'One. Your list has a name too many. That is me. I took the page.', { emotion: 'tired', whisper: true, shot: { view: 'aisle_low', move: 'push' } }),
              you('Why?', { whisper: true }),
              say('jonah', 'Because somebody will ask you for a number tonight. If it is too low, they think I am dead. I need to be dead.', { emotion: 'afraid', whisper: true }), fx(status('jonah', 'missing')),
              fx(set('seat22c'), set('c2_jonah_asked'), journal('The man under the floor tore the page out himself. He wants somebody to think he is dead.')),
            ],
          }),
        ],
      }),
      fx(done('c2_hold')),
      goto('c2_radio'),
    ]),

    // ------------------------------------------------------------------------------------------------ 8
    scene('c2_radio', 'The man who counts', [
      stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'unease', view: 'wide_back', cast: { ...CABIN, noah: { mark: 'rear_galley', pose: 'crouch', emotion: 'afraid' }, maya: { mark: 'aisle_back', pose: 'crouch', emotion: 'suspicious' }, daniel: { mark: 'aisle_mid', pose: 'lean', emotion: 'tired' }, girl: 'your_seat' } }),
      say('noah', 'Come here. Quickly. No, quietly. Quickly and quietly.', { emotion: 'afraid', whisper: true, shot: { on: 'noah', size: 'medium', move: 'push' } }),
      say('noah', 'Somebody is calling. Not the airport. Not the pilots\' channel. He is calling us.', { emotion: 'afraid', whisper: true }),
      when(has('c2_sos'), [say('noah', 'It started four minutes after your message. Four minutes.', { emotion: 'suspicious' })]),
      task({ kind: 'radio', id: 'c2_signal', title: 'The voice', brief: 'The signal keeps moving. Turn slowly. Hold it when the voice gets clear.', level: 3, seconds: 35, message: 'Flight 702. Confirm passenger count. Repeat. Confirm passenger count.' }, [
        fx(evid('count_transmission'), rel('noah', { trust: 7, respect: 5 })),
        say('noah', 'There is another person in the room with him. Behind him. Listen!', { emotion: 'shock', whisper: true }),
        say('radio', '...ask them if the old man is alive...', { whisper: true, shot: { view: 'wide_back', move: 'push' } }),
        say('maya', 'Which old man?', { emotion: 'suspicious', shot: { on: 'maya', size: 'extreme' } }),
        when(any(has('t.c1_list'), is('d.c1_officer', 'proof')), [think('Names were added to our flight after check-in closed. One of them was an old man.')]),
        fx(set('c2_oldman')),
      ], [
        sfx('static_burst'),
        say('noah', 'I lost him. He said "count". Count what?', { emotion: 'desperate' }),
        say('maya', 'Us.', { emotion: 'cold', shot: { on: 'maya', size: 'extreme' } }),
        fx(rel('noah', { trust: 3 })),
      ]),
      say('noah', 'Who counts passengers when the plane is already in the air?', { emotion: 'afraid' }),
      say('maya', 'Somebody who has lost one.', { emotion: 'suspicious', shot: { on: 'maya', size: 'close', move: 'push' } }),
      when(has('seat22c'), [you('Row 22 is torn out of the list.')], [say('maya', 'Elena\'s list goes from row 21 to row 23. I asked her about it. Her face went white.', { emotion: 'suspicious' })]),
      when(is('d.c1_lena', 'reason'), [you('Somebody told me there are two lists for this flight.'), say('maya', 'Two lists. One for us. One about us.', { emotion: 'cold' })]),
      when(has('c2_warm'), [you('There is an empty seat in row 22. It was warm.'), think('None of us turned around to look at it.'), fx(set('seat22c'))]),
      choose({
        id: 'c2_tell', major: true, prompt: 'A stranger on the radio is counting you. Who should know?',
        stakes: ['They are hungry, afraid, and locked in together.', 'Someone on this plane may already know who he is.', 'A secret gets heavier every hour you carry it.'],
        options: [
          opt('cabin', 'Everyone. They are the ones being counted.', {
            cost: 'There is nowhere for the fear to go.',
            fx: [inc('shared_evidence'), morale(-7), rel('maya', { trust: 7, respect: 5 }), rel('daniel', { trust: -5 }), rel('noah', { trust: 3 })],
            steps: [
              act('maya', { mark: 'aisle_back', pose: 'stand' }), mood('night'),
              sfx('crowd_murmur'),
              say('crowd', 'Counting us for what? Turn the plane around!', { emotion: 'angry', shot: { view: 'wide_front', move: 'handheld' } }),
              say('girl', 'Did he count me too?', { emotion: 'worried', shot: { on: 'girl', size: 'close' } }),
              think('Everyone was shouting. Then I saw who was not. Walter. Victor. Adrian. None of them looked surprised.'),
              fx(journal('I told everyone about the voice on the radio. Three people were not surprised: Walter, Victor, Adrian.')),
            ],
          }),
          opt('daniel', 'Only Daniel. And I will show him my messages.', {
            cost: 'He may decide for everyone.',
            fx: [set('told_daniel_warning'), rel('daniel', { trust: 9, loyalty: 6 }), rel('maya', { trust: -5 })],
            steps: [
              say('daniel', 'Show me the exact words.', { emotion: 'worried', to: 'you' }),
              think('He read them once. He read them like a man who knows the handwriting.'),
              say('daniel', 'Do not tell the others tonight. They need one night.', { emotion: 'tired', shot: { on: 'daniel', size: 'extreme' } }),
              you('And you? What do you need?'),
              say('daniel', 'Go to sleep, {name}.', { emotion: 'sad' }),
              fx(journal('I showed Daniel the warning. He looked like he had read it before.')),
            ],
          }),
          opt('maya', 'Nobody. Maya records it, and we wait.', {
            cost: 'If they find out you knew, they will not care why.',
            fx: [inc('hid_evidence'), set('told_daniel_warning'), rel('maya', { trust: 9, loyalty: 6 }), rel('noah', { trust: 2 })],
            steps: [
              say('maya', 'Then give me everything. The texts on your phone too. Yes, I saw you reading them.', { emotion: 'suspicious' }),
              think('I gave them to her. She read them three times.'),
              when(has('t.c1_film'), [say('maya', 'Texts, a voice, and your film of the men who did not run. That is not a story any more. That is a case.', { emotion: 'suspicious' })]),
              say('maya', 'If I die, the recorder is in my life jacket. Nobody ever opens the life jacket.', { emotion: 'cold', whisper: true, shot: { on: 'maya', size: 'close', move: 'push' } }),
              fx(journal('Maya has a copy of everything. It is hidden in her life jacket.')),
            ],
          }),
        ],
      }),
      act('elena', { mark: 'aisle_mid', emotion: 'worried' }),
      say('elena', 'The captain wants the number. Come with me. I do not want to say it alone.', { emotion: 'worried', to: 'you' }),
      goto('c2_deck'),
    ]),

    // ------------------------------------------------------------------------------------------------ 9
    scene('c2_deck', 'The number', [
      stage('flightdeck', { mood: 'night', ambience: 'flightdeck', music: 'dread', view: 'wide', cast: { halloran: { mark: 'left_seat', emotion: 'tired' }, priya: { mark: 'right_seat', emotion: 'suspicious' }, elena: { mark: 'doorway', emotion: 'worried' } } }),
      say('priya', 'See this pencil line? That is the morning. This cross is us.', { emotion: 'tired', to: 'you', shot: { view: 'panel', move: 'push' } }),
      think('The line was close to the cross. Behind it she had drawn four older lines. The morning had moved. So had we. It moved faster.'),
      say('halloran', 'We fly at eight hundred kilometres an hour. The morning does twice that, and it does not need fuel.', { emotion: 'cold' }),
      say('priya', 'So we do not win. We only choose where we are standing when it catches us.', { emotion: 'worried' }),
      sfx('radio_click'),
      say('radio', 'Flight 702. Please confirm your passenger count.', { shot: { view: 'panel', move: 'push' } }),
      say('halloran', 'That is the fifth time. He never raises his voice.', { emotion: 'cold' }),
      say('priya', 'And Calder does not answer at all.', { emotion: 'worried' }),
      when(has('c2_heard_pilots'), [you('You knew that an hour ago.'), say('priya', 'Yes. Would you like to tell the cabin, or shall I?', { emotion: 'tired', to: 'you' })]),
      when(has('c2_oldman'), [you('There is a second man behind him. He asked if the old man is alive.'), say('halloran', 'Old man. I am fifty-five. I hope he means somebody else.', { emotion: 'tired' })]),
      say('elena', 'I counted twice. The list has one more name than I have people.', { emotion: 'afraid', shot: { on: 'elena', size: 'close' } }),
      say('halloran', 'For everything in this seat, I have a page in a book. I have no page for this. What would you tell him?', { emotion: 'tired', to: 'you', shot: { on: 'halloran', size: 'medium', move: 'push' } }),
      choose({
        id: 'c2_count', prompt: 'The radio is open. The man is waiting.', options: [
          opt('true', 'The true number.', {
            steps: [
              say('radio', 'Thank you, Captain. One less. That is what we expected.', { shot: { view: 'panel', move: 'push' } }),
              say('priya', 'Expected?', { emotion: 'shock' }),
              when(has('c2_jonah_asked'), [think('One less. So now the man under the floor was dead. He had asked for exactly that.')]),
            ],
          }),
          opt('list', 'The number on the list.', {
            tag: 'lie', steps: [
              wait(2),
              say('radio', 'That is not possible, Captain. But thank you for your patience.', { shot: { view: 'panel', move: 'push' } }),
              say('elena', 'How does he know that? How can he know that?', { emotion: 'afraid', whisper: true }),
              when(has('c2_jonah_asked'), [think('I had just told a stranger that the man under the floor was alive. I understood it one second too late.')]),
            ],
          }),
          opt('silent', 'Nothing. Let him wait.', {
            steps: [
              wait(2),
              say('radio', 'I understand. You are frightened. So am I. Silence is also an answer, Captain. Thank you.', { shot: { view: 'panel', move: 'push' } }),
              say('halloran', 'I do not like polite men.', { emotion: 'cold' }),
            ],
          }),
        ],
      }),
      say('radio', 'Do not go on to your destination. Your passenger list has changed.', { shot: { view: 'panel', move: 'push' } }),
      fx(evid('count_transmission')),
      say('priya', 'Changed? We are in the air. Who got off?', { emotion: 'afraid', shot: { on: 'priya', size: 'close', move: 'push' } }),
      music('none'),
      wait(1.4),
      goto('c2_engine'),
    ]),

    // ------------------------------------------------------------------------------------------------ 10
    scene('c2_engine', 'Heads down', [
      stage('flightdeck', { mood: 'night', ambience: 'flightdeck', music: 'none', view: 'windscreen', cast: { halloran: { mark: 'left_seat', emotion: 'neutral' }, priya: { mark: 'right_seat', emotion: 'worried' }, elena: { mark: 'doorway', emotion: 'worried' } } }),
      cut(
        { shot: { view: 'windscreen', move: 'static' }, dur: 2.4 },
        { shot: { view: 'panel', move: 'shake' }, dur: 1.8, sfx: 'engine_fail', shake: 1, flash: 'white' },
        { shot: { on: 'priya', size: 'close', move: 'handheld' }, dur: 3.4, sfx: 'alarm_cockpit', mood: 'alert', shake: 0.6, sub: { who: 'priya', text: 'Left engine! Fire light! Left engine!', emotion: 'afraid' } },
        { shot: { on: 'halloran', size: 'close', move: 'handheld' }, dur: 4.4, shake: 0.4, sub: { who: 'halloran', text: 'Shut it down. Tell me when it stops burning.', emotion: 'cold' } },
      ),
      stage('sky', { mood: 'night', ambience: 'sky_wind', music: 'chase', view: 'wing' }),
      cut(
        { shot: { view: 'wing', move: 'shake' }, dur: 2.6, sfx: 'fire_whoosh', shake: 0.6, flash: 'red' },
        { shot: { view: 'chase', move: 'handheld' }, dur: 2.6, sfx: 'metal_creak', shake: 0.4 },
      ),
      stage('flightdeck', { mood: 'alert', ambience: 'flightdeck', music: 'chase', view: 'pilots', cast: { halloran: { mark: 'left_seat', emotion: 'worried' }, priya: { mark: 'right_seat', emotion: 'afraid' } } }),
      say('halloran', 'You. Sit there. See that needle? Keep it in the green.', { emotion: 'cold', to: 'you', shot: { on: 'halloran', size: 'medium', move: 'handheld' } }),
      say('priya', 'If it drops, the other engine dies too.', { emotion: 'afraid' }),
      when(has('crew_tired'), [think('Priya\'s hands were shaking. She had not eaten. I had decided that.')]),
      task({ kind: 'valve', id: 'c2_fuel', title: 'Fuel to the right engine', brief: 'One engine is keeping everyone in the air. Hold the pressure in the green.', level: 3, seconds: 24 }, [
        say('priya', 'Right engine is holding. You can let go. You can let go now.', { emotion: 'relieved', to: 'you' }),
        fx(morale(2)),
      ], [
        sfx('alarm_low'),
        say('priya', 'We are losing fuel! I have it. Move. I have it!', { emotion: 'desperate' }),
        fx(res('fuel', -1), hp(-3)),
      ]),
      say('priya', 'One engine cannot hold this height. We are going down, slowly. Calder is nine minutes away.', { emotion: 'worried' }),
      say('priya', 'There is no light on the ground. Nobody answers. I would be landing on a guess.', { emotion: 'afraid', shot: { on: 'priya', size: 'close' } }),
      say('halloran', 'Then make it a good guess.', { emotion: 'cold', shot: { on: 'halloran', size: 'close', move: 'push' } }),
      say('halloran', 'Go back and belt in. If you know a prayer, say it to the other engine.', { emotion: 'tired', to: 'you' }),
      stage('cabin', {
        mood: 'alert', ambience: 'cabin', music: 'chase', view: 'wide_front',
        cast: { ...CABIN, mother: { mark: 'aisle_front', emotion: 'desperate' }, girl: { mark: 'your_seat', emotion: 'afraid' }, elena: { mark: 'galley', emotion: 'afraid' }, tessa: { mark: 'seat_19a', pose: 'slump', emotion: 'pain' }, daniel: { mark: 'aisle_back', pose: 'reach', emotion: 'worried' } },
      }),
      shake(0.6),
      say('elena', 'Heads down! Stay down! Heads down! Stay down!', { emotion: 'afraid', shot: { on: 'elena', size: 'medium', move: 'shake' } }),
      choose({
        id: 'c2_brace', prompt: 'The floor is falling. You can reach one row before the lights go out.', seconds: 11, onTimeout: 'seat',
        options: [
          opt('girl', 'The little girl. Her belt is open.', {
            cost: 'You will not have time to close your own.',
            fx: [hp(-7), morale(3), rel('claire', { trust: 3, respect: 3 })],
            steps: [think('I closed her belt and put my body over her. The ceiling hit my back.'), say('girl', 'You are hiding me?', { emotion: 'afraid', whisper: true }), you('I am hiding you.')],
          }),
          opt('tessa', 'Tessa. She cannot hold herself up.', {
            cost: 'You will not have time to close your own belt.',
            fx: [hp(-6), rel('ethan', { trust: 4 }), rel('sofia', { trust: 4 })],
            steps: [think('I held her head against my shoulder. She weighed nothing.'), say('tessa', 'You again. We have to stop meeting on the floor.', { emotion: 'pain', whisper: true })],
          }),
          opt('ethan', 'Ethan. His hands are still tied.', {
            if: has('ethan_tied'), cost: 'You will not have time to close your own belt.',
            fx: [hp(-6), set('c2_untied'), rel('ethan', { trust: 9, resentment: -8 }), rel('claire', { trust: 9, resentment: -7 })],
            steps: [say('ethan', 'Now? You untie me now?', { emotion: 'shock' }), you('Now.'), think('The belt came off his wrists. He used his first free hand to hold on to me.')],
          }),
          opt('stand', 'Nobody. Run to the front and help the pilots.', {
            cost: 'You will be standing up when the plane falls.',
            steps: [think('I take three steps. Then the floor is not there. For one second I am flying inside the plane.'), sfx('crowd_scream'), think('I see the ceiling come down to me, slowly, with all its small lights.'), die('hit', 'Nobody can stand when a plane falls. The ceiling broke your neck.')],
          }),
          opt('seat', 'My own seat.', {
            cost: 'You will be safe. You will hear all of it.',
            fx: [inc('selfish')],
            steps: [think('I closed my belt and put my head down. Around me, people were calling names. I did not hear mine.')],
          }),
        ],
      }),
      when(all(has('ethan_tied'), not(has('c2_untied'))), [
        shot({ two: ['claire', 'ethan'], move: 'handheld' }),
        think('Claire had opened her belt. She was biting through the strap on her brother\'s hands.'),
        fx(rel('claire', { resentment: 7 })),
      ]),
      stage('flightdeck', { mood: 'alert', ambience: 'flightdeck', music: 'none', view: 'windscreen', cast: { halloran: { mark: 'left_seat', emotion: 'worried' }, priya: { mark: 'right_seat', emotion: 'afraid' } } }),
      cut(
        { shot: { view: 'windscreen', move: 'shake' }, dur: 4.4, sfx: 'wind_gust', shake: 0.5, sub: { who: 'priya', text: 'I have no runway. I have black. Only black.', emotion: 'afraid' } },
        { shot: { on: 'halloran', size: 'extreme' }, dur: 2.6, sfx: 'switch', sub: { who: 'halloran', text: 'Four hundred feet. Three hundred.', emotion: 'cold' } },
        { shot: { view: 'windscreen', move: 'static' }, dur: 2.6, sfx: 'heartbeat', shake: 0.3 },
      ),
      stage('sky', { mood: 'night', ambience: 'sky_wind', music: 'none', view: 'front' }),
      cut({ shot: { view: 'front', move: 'handheld' }, dur: 2.4, sfx: 'wind_gust', shake: 0.6 }),
      stage('apron', { mood: 'night', ambience: 'tarmac_wind', music: 'none', view: 'runway' }),
      cut(
        { shot: { view: 'runway', move: 'static' }, dur: 1.8 },
        { shot: { view: 'runway', move: 'push' }, dur: 3.4, sfx: 'power_up', flash: 'white' },
      ),
      stage('flightdeck', { mood: 'alert', ambience: 'flightdeck', music: 'none', view: 'windscreen', cast: { halloran: { mark: 'left_seat', emotion: 'suspicious' }, priya: { mark: 'right_seat', emotion: 'shock' } } }),
      cut(
        { shot: { on: 'priya', size: 'close', move: 'push' }, dur: 4.4, sub: { who: 'priya', text: 'Runway lights. All of them. They just came on.', emotion: 'shock' } },
        { shot: { on: 'halloran', size: 'close' }, dur: 2.8, sub: { who: 'halloran', text: 'Did they answer you?', emotion: 'suspicious' } },
        { shot: { on: 'priya', size: 'extreme', move: 'push' }, dur: 3.2, sub: { who: 'priya', text: 'No. Nobody said a word.', emotion: 'afraid' } },
      ),
      flash('black', 3), ambience('none'),
      think('In the dark cabin, someone was counting people out loud. It took me a moment to understand that it was me.'),
      when(has('seat22c'), [fx(objective('seat22', 'Find out who sat in seat 22C'))]),
      sfx('stinger_hard'),
      chapterEnd(),
    ]),
  ],
});
