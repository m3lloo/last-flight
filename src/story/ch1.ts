import { chapter, scene, title, stage, cut, say, you, think, choose, opt, explore, spot, talk, task, when, fx, rel, res, set, inc, evid, item, has, is, holds, bg, regret, traveling, values, not, goto, sfx, act, exit, chapterEnd, message, alert, music, ambience, wait, flash, shot, hp, exposure, morale, souls, status, journal, objective, done, loseItem, die, hpIs } from '../engine/dsl';

// CHAPTER 1 - BEFORE THE SUN
// The light on the floor is the clock of this chapter: eleven tiles, ten, six, four, two.

/** Everyone in the gate lounge before anything breaks. */
const LOUNGE = {
  walter: { mark: 'seat_a', pose: 'phone', emotion: 'worried' },
  daniel: { mark: 'aisle', emotion: 'worried' },
  claire: { mark: 'seat_b', emotion: 'worried' },
  ethan: { mark: 'seat_c', pose: 'stand', emotion: 'angry' },
  maya: { mark: 'tv', pose: 'phone', emotion: 'suspicious' },
  noah: { mark: 'charger', pose: 'crouch', emotion: 'worried' },
  marcus: { mark: 'shop', emotion: 'neutral' },
  victor: { mark: 'pillar', pose: 'arms_crossed', emotion: 'cold' },
  elena: { mark: 'gate_desk', emotion: 'worried' },
  adrian: { mark: 'gate_door', emotion: 'warm' },
  sofia: { mark: 'center', pose: 'arms_crossed', emotion: 'neutral' },
  tessa: { mark: 'window', emotion: 'tired' },
  caller: { mark: 'entrance', pose: 'phone', emotion: 'worried' },
} as const;

/** Everyone in the cabin when the doors are shut. Seat 22C stays empty on purpose. */
const CABIN = {
  walter: { mark: 'seat_3a', emotion: 'worried' },
  adrian: { mark: 'seat_3c', emotion: 'cold' },
  victor: { mark: 'seat_7c', emotion: 'cold' },
  sofia: { mark: 'seat_7d', emotion: 'tired' },
  ethan: { mark: 'seat_14a', emotion: 'afraid' },
  claire: { mark: 'seat_14b', emotion: 'worried' },
  noah: { mark: 'seat_14c', emotion: 'afraid' },
  marcus: { mark: 'seat_14d', emotion: 'tired' },
  tessa: { mark: 'seat_19a', emotion: 'tired' },
  maya: { mark: 'seat_19c', emotion: 'suspicious' },
  daniel: { mark: 'aisle_back', emotion: 'worried' },
  elena: { mark: 'aisle_front', emotion: 'afraid' },
} as const;

export const ch1 = chapter({
  n: 1, title: 'BEFORE THE SUN', place: 'Vesper International Airport', time: '17:42', start: 'c1_open',
  blurb: 'Gate 14. One plane is still leaving. Someone does not want you on it.',
  scenes: [
    // ------------------------------------------------------------------------------------------------ 1
    scene('c1_open', 'Gate 14', [
      stage('terminal', {
        mood: 'dusk', ambience: 'terminal', music: 'none', view: 'ceiling', via: 'fade',
        cast: {
          caller: { mark: 'aisle', pose: 'phone', emotion: 'worried' }, mother: 'seat_b', girl: 'seat_c', walter: { mark: 'seat_a', pose: 'phone' },
          maya: { mark: 'tv', pose: 'phone', emotion: 'suspicious' }, elena: 'gate_desk', victor: { mark: 'pillar', pose: 'arms_crossed' }, noah: { mark: 'charger', pose: 'crouch' },
        },
      }),
      flash('black', 3),
      cut(
        { shot: { view: 'ceiling', via: 'fade' }, dur: 6, flash: 'black', sfx: 'chime', sub: { who: 'pa', text: 'Good evening. Boarding for Flight 702 will begin shortly at Gate 14.' } },
        { shot: { view: 'hands', move: 'push' }, dur: 4, sfx: 'paper' },
        { shot: { view: 'windows', move: 'pan_left' }, dur: 3.5 },
        { shot: { on: 'caller', size: 'medium', move: 'handheld' }, dur: 5.6, sfx: 'footsteps', acts: [act('caller', { mark: 'entrance', pose: 'phone', emotion: 'worried' })], sub: { who: 'caller', text: 'Ruth, listen. Shut the curtains. I am coming home to get you.', emotion: 'worried' } },
      ),
      think('My ticket said 21:10. It was not even six o\'clock. I thought they had made a mistake.'),
      say('girl', 'Will Grandma have the blue cake?', { emotion: 'warm', to: 'mother', shot: { two: ['mother', 'girl'], move: 'push' } }),
      say('mother', 'She has been baking since Tuesday. You will be sick of blue.', { emotion: 'warm', to: 'girl' }),
      think('People were bored. People were eating. I want to remember that part. It was the last hour of being bored.'),
      cut(
        { shot: { view: 'tv_close', move: 'push' }, dur: 5.4, sfx: 'tv_glitch', sub: { who: 'reporter', text: 'We have reports of sudden deaths. Four cities. All of them outdoors.', emotion: 'worried' } },
        { shot: { view: 'tv_close', move: 'static' }, dur: 5.6, sub: { who: 'reporter', text: 'Police are telling everyone to stay inside. They will not say why.', emotion: 'afraid' } },
        { shot: { view: 'wide', move: 'pull' }, dur: 3, sfx: 'tv_glitch' },
      ),
      alert('EMERGENCY ALERT. AVOID DIRECT SUNLIGHT. MOVE AWAY FROM WINDOWS.'),
      ambience('none'),
      wait(1.4),
      say('girl', 'Mummy, why are they saying that?', { emotion: 'worried', shot: { on: 'girl', size: 'close', move: 'push' } }),
      say('mother', 'It is nothing, sweetheart. People say things.', { emotion: 'afraid', shot: { on: 'mother', size: 'extreme' } }),
      ambience('terminal'),
      shot({ view: 'hands', move: 'push' }),
      when(regret('goodbye'), [message('Mum', 'You left without saying goodbye again. It is okay. Are you watching the news?')]),
      when(regret('apology'), [message('Jo', 'I saw your call. I am still angry with you. But tell me you are inside.')]),
      when(regret('work'), [message('Rob from work', 'You left before we finished. Forget that now. Are you near a window?')]),
      when(traveling('meeting'),
        [message('Kit', 'I am at arrivals already. Yes, hours early. I made a sign with your name.')],
        [think('Nobody was waiting for me on the other side. That day it felt like luck.')]),
      message('Unknown number', 'Are you still at the airport?'),
      choose({
        id: 'c1_reply', prompt: 'You do not know this number.', options: [
          opt('yes', 'Yes. Why?', { fx: [set('lena_reply', 'yes')], steps: [message('Unknown number', 'Are you alone? Do not say it out loud. Just type.')] }),
          opt('boarding', 'I am boarding soon.', { fx: [set('lena_reply', 'boarding')], steps: [message('Unknown number', 'No. Please, no.')] }),
          opt('what', 'Who is this? What is happening?', {
            fx: [set('lena_reply', 'what')], steps: [
              message('Unknown number', 'No time. Look at the floor. How far is the sun from your feet?'),
              think('Eleven tiles. I counted. I had not noticed it before.'),
            ],
          }),
          opt('ignored', 'Put the phone away.', { fx: [set('lena_reply', 'ignored')], steps: [wait(1), message('Unknown number', 'I can see you. You just put the phone away.')] }),
        ],
      }),
      music('none'),
      message('Unknown number', 'Don\'t get on that plane.'),
      fx(evid('warning_texts')),
      sfx('stinger_hard'),
      title(1, 'BEFORE THE SUN', 'Vesper International Airport', 'Day 1, 17:42'),
      goto('c1_gate'),
    ]),

    // ------------------------------------------------------------------------------------------------ 2
    scene('c1_gate', 'The people at Gate 14', [
      stage('terminal', { mood: 'dusk', ambience: 'terminal', music: 'unease', view: 'gate', cast: { ...LOUNGE, daniel: { mark: 'center', emotion: 'worried' }, sofia: { mark: 'aisle', pose: 'arms_crossed' } } }),
      say('pa', 'Passengers for Flight 702, please proceed to Gate 14 immediately.', { shot: { view: 'gate', move: 'push' } }),
      say('walter', 'Excuse me. Could you look at this? I press the green one, and it only rings.', { emotion: 'worried', to: 'you', shot: { on: 'walter', size: 'medium', move: 'push' } }),
      choose({
        id: 'c1_walter', prompt: 'An old man is holding out his phone.', options: [
          opt('help', 'Show me.', {
            steps: [
              think('Thirty-one calls that day. All to one name. "My girl."'),
              you('The phone is fine. She is not answering.'),
              say('walter', 'No. She is busy. She was always busy. I taught her that.', { emotion: 'sad' }),
            ],
          }),
          opt('ask', 'Who are you calling?', {
            steps: [say('walter', 'My daughter. She knows everything in the world, except how to answer a phone.', { emotion: 'warm' }), think('He smiled. His thumb pressed the green button again.')],
          }),
          opt('busy', 'Sorry. I have my own problem right now.', { steps: [say('walter', 'Of course. Forgive me. Everyone has one today.', { emotion: 'sad' }), think('He turned away and pressed the green button again. And again.')] }),
        ],
      }),
      act('daniel', { mark: 'aisle', emotion: 'worried', look: 'walter' }),
      act('sofia', { mark: 'center', pose: 'arms_crossed' }),
      say('daniel', 'Sir, move back from there, please.', { emotion: 'worried', to: 'walter' }),
      say('walter', 'Am I in your way, young man?', { emotion: 'neutral', to: 'daniel' }),
      say('daniel', 'Not in mine.', { emotion: 'cold', shot: { on: 'daniel', size: 'close' } }),
      think('He was looking at the floor. The line of sunlight was ten tiles away now. It was moving.'),
      sfx('phone_buzz'),
      act('daniel', { pose: 'phone', emotion: 'shock' }),
      think('Daniel read a message on his phone, and his face closed. I had made that same face five minutes ago.'),
      act('daniel', { pose: 'stand', emotion: 'cold' }),
      fx(objective('c1_people', 'Find out who you are flying with')),
      explore({
        id: 'c1_meet', objective: 'Boarding starts in a few minutes. Find out who you are flying with.', from: 'seat_a', actions: 6, leave: 'Go to the gate',
        talks: [
          talk('daniel', [
            say('daniel', 'Four children. Two people who cannot run. One door.', { emotion: 'worried', shot: { on: 'daniel', size: 'medium' } }),
            you('You are counting them.'),
            say('daniel', 'Somebody should.', { emotion: 'tired' }),
            choose({
              id: 'c1_daniel', prompt: 'Daniel keeps his eyes on the crowd.', options: [
                opt('job', 'Is this your job?', { fx: [rel('daniel', { trust: 4 })], steps: [say('daniel', 'It was. Fifteen years in an ambulance. I got tired of arriving late.', { emotion: 'sad' })] }),
                opt('phone', 'What did that message say?', { fx: [rel('daniel', { trust: -2, respect: 4 })], steps: [say('daniel', 'Family. Nothing you need.', { emotion: 'cold', shot: { on: 'daniel', size: 'extreme' } })] }),
                opt('nurse', 'I work with patients. Tell me what you need.', { if: bg('nurse'), tag: 'background', fx: [rel('daniel', { trust: 7, respect: 4 })], steps: [say('daniel', 'Then stay where I can find you.', { emotion: 'relieved' })] }),
              ],
            }),
          ]),
          talk('maya', [
            say('maya', 'Shh. Eight more seconds. Okay. Got it.', { emotion: 'neutral' }),
            say('maya', 'Look behind the reporter. The man in the grey coat. What is that on his chest?', { emotion: 'suspicious', shot: { over: 'maya', on: 'maya', size: 'close' } }),
            you('A badge?'),
            say('maya', 'A light meter. It measures sunlight. So how did he know what to measure?', { emotion: 'suspicious', shot: { view: 'tv_close', move: 'push' } }),
            fx(evid('news_clip'), rel('maya', { trust: 4, respect: 2 })),
            when(bg('journalist'),
              [you('Keep the original. In one hour they will show a nicer version.'), say('maya', 'You have done this before. Good. Sit near me.', { emotion: 'warm' }), fx(rel('maya', { trust: 5 }))],
              [you('Do you work for the news?'), say('maya', 'I work for rent.', { emotion: 'neutral' })]),
          ]),
          talk('adrian', [
            say('adrian', 'I am not angry. I am asking what it costs to leave now.', { emotion: 'neutral', to: 'elena', shot: { two: ['adrian', 'elena'] } }),
            say('elena', 'Sir, you cannot buy the plane.', { emotion: 'worried', to: 'adrian' }),
            say('adrian', 'Everything in an airport is for sale. That is what an airport is.', { emotion: 'warm' }),
            when(bg('office'), [think('I have worked for men like him. They always ask the real question last.')]),
            say('adrian', 'Tell me. The old gentleman you sat with. Is he family?', { emotion: 'warm', to: 'you', shot: { on: 'adrian', size: 'extreme', move: 'push' } }),
            choose({
              id: 'c1_adrian', prompt: 'He asks it like it means nothing.', options: [
                opt('lie', 'Yes. He is with me.', { tag: 'lie', fx: [rel('adrian', { respect: 5, trust: -2 })], steps: [say('adrian', 'How good of you. Then we will all sit close together.', { emotion: 'cold' })] }),
                opt('no', 'No. We just met.', { fx: [rel('adrian', { trust: 4 })], steps: [say('adrian', 'A man his age, alone. Someone should stay near him.', { emotion: 'warm' })] }),
                opt('why', 'Why do you ask?', { fx: [rel('adrian', { respect: 4, resentment: 3 })], steps: [say('adrian', 'I ask about everyone. It saves time later.', { emotion: 'cold' })] }),
              ],
            }),
          ]),
          talk('elena', [
            say('elena', 'Good evening, and welcome to... I am sorry. I said that to you already.', { emotion: 'worried' }),
            choose({
              id: 'c1_elena', prompt: 'She is smiling. Her hands are not.', options: [
                opt('ok', 'Are you all right?', { fx: [rel('elena', { trust: 7 })], steps: [say('elena', 'Twelve years at this desk. You are the first one to ask.', { emotion: 'sad' })] }),
                opt('early', 'Why is 702 leaving early?', { fx: [rel('elena', { trust: 3 })], steps: [say('elena', 'Someone called and said go. I asked who he was. He thanked me and hung up.', { emotion: 'afraid' })] }),
                opt('scared', 'Should we be scared?', { fx: [rel('elena', { respect: 4 })], steps: [say('elena', 'Watch my face. If I stop smiling, yes.', { emotion: 'worried', shot: { on: 'elena', size: 'extreme' } })] }),
              ],
            }),
          ]),
          talk('noah', [
            say('noah', 'Do not sit there! Sorry. You can sit there. That wire is my antenna.', { emotion: 'worried' }),
            when(bg('it', 'student'), [you('Is that an aircraft radio?'), say('noah', 'Yes! Nobody ever knows what... yes. Hi. I am Noah.', { emotion: 'relieved' }), fx(rel('noah', { trust: 6 }))]),
            say('noah', 'They told forty planes to stop. They told one plane to go. Ours. That is good!', { emotion: 'relieved' }),
            wait(1),
            say('noah', 'No. That is not good, is it?', { emotion: 'afraid', shot: { on: 'noah', size: 'close', move: 'push' } }),
            you('Who told them?'),
            say('noah', 'A man. Very polite. He never says his name. On the radio, everybody says their name.', { emotion: 'suspicious' }),
            fx(rel('noah', { trust: 4 })),
          ]),
          talk('claire', [
            say('ethan', 'We are leaving. I am not going to die next to a sandwich shop.', { emotion: 'angry', to: 'claire', shot: { two: ['claire', 'ethan'] } }),
            say('claire', 'Sit down, please.', { emotion: 'warm', to: 'ethan' }),
            say('ethan', 'I am twenty-one. You cannot tell me to sit.', { emotion: 'angry' }),
            say('claire', 'Then I am asking.', { emotion: 'worried' }),
            say('ethan', 'You. Would you stay here?', { emotion: 'desperate', to: 'you' }),
            choose({
              id: 'c1_siblings', prompt: 'Ethan already has his car keys in his hand.', options: [
                opt('claire', 'Listen to her. Wait until we know more.', { fx: [rel('claire', { trust: 6 }), rel('ethan', { trust: -3, resentment: 3 })], steps: [say('ethan', 'Great. Now there are two of them.', { emotion: 'angry' })] }),
                opt('ethan', 'If you want to go, go now.', { fx: [rel('ethan', { trust: 6 }), rel('claire', { trust: -5 })], steps: [say('ethan', 'Thank you. The car is two minutes away.', { emotion: 'relieved' }), say('claire', 'He is all I have. Please think before you help him.', { emotion: 'cold', to: 'you' })] }),
                opt('teacher', 'How long have you been a teacher, Claire?', { if: bg('teacher'), tag: 'background', fx: [rel('claire', { trust: 8 }), rel('ethan', { trust: 3 })], steps: [say('claire', 'Is it that easy to see?', { emotion: 'warm' }), you('You ask like it is a question. It is not a question.'), say('ethan', 'Finally. Somebody said it.', { emotion: 'warm' })] }),
              ],
            }),
          ], { label: 'Talk to the arguing pair' }),
          talk('sofia', [
            say('sofia', 'No blood. No cough. Nobody holds their chest. They just stop.', { emotion: 'neutral', shot: { on: 'sofia', size: 'medium', move: 'push' } }),
            when(bg('nurse'),
              [you('Breath first. Then the heart.'), say('sofia', 'Yes. Breath first. You have sat with dying people.', { emotion: 'suspicious' }), fx(rel('sofia', { trust: 6, respect: 4 }))],
              [you('Are you a doctor?'), say('sofia', 'Emergency room. Night shift. I came here to sleep.', { emotion: 'tired' }), you('So what is it?'), say('sofia', 'I do not know. I hate that sentence.', { emotion: 'cold' })]),
            say('sofia', 'See the woman by the window? Gloves. Long sleeves. It is thirty degrees.', { emotion: 'suspicious', shot: { on: 'tessa', size: 'medium', move: 'push' } }),
            say('sofia', 'And she is the only one not moving back from the light.', { emotion: 'suspicious' }),
            fx(rel('sofia', { trust: 3 })),
          ]),
          talk('marcus', [
            think('He was putting coins on the counter. There was nobody behind it.'),
            you('Nobody is there.'),
            say('marcus', 'I am here.', { emotion: 'neutral', shot: { on: 'marcus', size: 'close' } }),
            when(bg('mechanic'),
              [you('That glass roof has the wrong bolts.'), say('marcus', 'Wrong everything. You know the work.', { emotion: 'warm' }), fx(rel('marcus', { trust: 7 }))],
              [say('marcus', 'See the glass up there? Cheap. One good hit, and it all comes down.', { emotion: 'worried', shot: { view: 'ceiling', move: 'push' } })]),
            say('marcus', 'Here. Water first. Always water first.', { emotion: 'neutral', pose: 'reach' }),
            fx(res('water', 1), rel('marcus', { trust: 4 })),
          ]),
          talk('victor', [
            say('victor', 'You have looked at your phone nine times.', { emotion: 'cold', shot: { on: 'victor', size: 'medium' } }),
            you('You counted?'),
            say('victor', 'At five there were six guards at this gate. Now there are two.', { emotion: 'cold' }),
            you('Where did they go?'),
            say('victor', 'Up. To the control room.', { emotion: 'neutral' }),
            choose({
              id: 'c1_victor', prompt: 'He holds out his hand for your phone.', options: [
                opt('show', 'Show him the message.', {
                  fx: [rel('victor', { trust: 7 })], steps: [
                    say('victor', 'It says "that plane". Not "the plane". Whoever wrote this can see it.', { emotion: 'suspicious', shot: { on: 'victor', size: 'close', move: 'push' } }),
                    say('victor', 'They are in this building.', { emotion: 'cold' }),
                  ],
                }),
                opt('hide', 'It is nothing.', { tag: 'lie', fx: [rel('victor', { trust: -2, respect: 2 })], steps: [say('victor', 'Then stop looking at it.', { emotion: 'cold' })] }),
              ],
            }),
          ]),
        ],
        spots: [
          spot('departure_board', 'The departure board', [
            sfx('flap'),
            think('Every line turned at the same time. CANCELLED. CANCELLED. CANCELLED.'),
            sfx('flap'),
            think('Flight 702, 21:10, turned last. The letters fell into place. BOARDING.'),
            fx(evid('altered_board')),
          ]),
          spot('window', 'The plane outside', [
            think('Our plane stood in the shadow of the building. The shadow ended a few steps before the cargo door.'),
            think('A fuel truck was parked with its engine on. The driver\'s head was on the wheel. I hoped he was asleep.'),
            fx(set('c1_saw_truck')),
          ]),
          spot('first_aid', 'First aid box on the wall', [
            think('Bandages. Burn gel. Three silver blankets, folded small. The sign said: for everyone.'),
            think('I put it in my bag. I looked around first.'),
            fx(item('first_aid'), item('foil_blanket')),
          ]),
          spot('suitcase', 'An open suitcase', [
            think('One shoe. A torch. A photo frame with no photo. Someone took the picture and left the rest.'),
            fx(item('torch')),
          ]),
          spot('vending', 'The snack machine', [
            think('I put in all my coins. Behind me, a woman was counting hers. She did not have enough.'),
            choose({
              id: 'c1_coins', prompt: 'Six chocolate bars. She has seen them.', options: [
                opt('share', 'Give her half.', { fx: [res('food', 1), morale(3)], steps: [think('She put them in her pocket, not her mouth. She had children somewhere.')] }),
                opt('keep', 'Keep them all. This day is not over.', { fx: [res('food', 2), inc('selfish')], steps: [think('She did not ask. She just looked. I still remember how she looked.')] }),
              ],
            }),
          ]),
        ],
      }),
      fx(done('c1_people')),
      goto('c1_stranger'),
    ]),

    // ------------------------------------------------------------------------------------------------ 3
    scene('c1_stranger', 'A man with a bag', [
      stage('terminal', {
        mood: 'dusk', ambience: 'terminal', music: 'mystery', view: 'gate',
        cast: { ...LOUNGE, sofia: 'seat_b', claire: 'seat_c', ethan: { mark: 'window', emotion: 'angry' }, tessa: 'seat_a', walter: 'gate_desk', elena: { mark: 'gate_door', emotion: 'worried' }, adrian: 'charger', noah: 'tv', maya: 'shop', daniel: 'aisle', caller: 'entrance' },
      }),
      say('pa', 'All departures are cancelled. Flight 702 is now boarding.', { shot: { view: 'wide', move: 'pull' } }),
      think('Both sentences in the same calm voice.'),
      act('jonah', { mark: 'center', pose: 'hurt', emotion: 'afraid', look: 'you' }),
      say('jonah', 'You are on 702. Please. Carry this bag for me. Only to the gate.', { emotion: 'desperate', to: 'you', shot: { on: 'jonah', size: 'medium', move: 'handheld' } }),
      think('One of his hands was wrapped in a shirt. The other hand would not let go of the bag.'),
      say('jonah', 'There are two men in grey coats behind you. Do not turn around.', { emotion: 'afraid', whisper: true, shot: { on: 'jonah', size: 'close', move: 'push' } }),
      choose({
        id: 'c1_bag', major: true, prompt: 'A frightened stranger wants you to carry his bag.',
        stakes: ['Someone in this building is hunting him.', 'He will not say what is in the bag.', 'He has seen your face, and he will remember it.'],
        options: [
          opt('carried', 'Take the bag. Walk like it is mine.', {
            cost: 'If they stop you, it is your bag.',
            fx: [set('jonah_bag', 'carried'), evid('jonah_tag'), journal('I carried a bag for a man I did not know. Something inside it was counting the light.')],
            steps: [
              think('It weighed almost nothing. Near the window, something inside began to click. Slowly. Then fast.'),
              say('jonah', 'Away from the glass. It counts the light.', { emotion: 'afraid', whisper: true }),
              think('We passed the grey coats. One of them held the door for me. He said, "Have a good flight."'),
              say('jonah', 'You never met me. I say that to be kind.', { emotion: 'relieved' }),
              think('A tag had come off in my hand. N-7, and a black half circle. His ticket said row 22.'),
            ],
          }),
          opt('asked', 'Open it first. Then we talk.', {
            cost: 'He may not have the time.',
            fx: [set('jonah_bag', 'asked'), evid('jonah_tag'), journal('The stranger showed me a machine that says how long you can live in the light.')],
            steps: [
              think('He opened it as wide as my hand. A small box with a glass eye. A needle, shaking. A tag: N-7.'),
              say('jonah', 'It tells you how long you would have.', { emotion: 'afraid', whisper: true }),
              you('How long would I have? By that window?'),
              say('jonah', 'Forty seconds.', { emotion: 'cold', shot: { on: 'jonah', size: 'extreme' } }),
              think('Then he saw something behind me and was gone. His ticket had said row 22.'),
            ],
          }),
          opt('refused', 'No. I am sorry. No.', {
            cost: 'He is alone with whatever this is.',
            fx: [set('jonah_bag', 'refused')],
            steps: [
              say('jonah', 'Good. That is the right answer.', { emotion: 'tired' }),
              say('jonah', 'I hope it is still the right answer tomorrow.', { emotion: 'sad' }),
              think('He walked away close to the wall, like a man who knows where the cameras are.'),
            ],
          }),
          opt('reported', 'Call the security officer over.', {
            cost: 'You do not know who is lying.',
            fx: [set('jonah_bag', 'reported'), journal('I reported the man with the bag. The grey coats came for him, not the police.')],
            steps: [
              act('officer', { mark: 'seat_b', pose: 'walk', emotion: 'suspicious' }),
              you('Officer! This man. This bag.'),
              say('jonah', 'You do not know what you just did.', { emotion: 'shock', shot: { on: 'jonah', size: 'extreme' } }),
              sfx('punch'),
              think('The grey coats reached him before the officer did. They called him by his name. Jonah.'),
              think('Behind the staff door I heard him hit the wall. Twice.'),
            ],
          }),
        ],
      }),
      exit('jonah'),
      music('none'),
      message('Unknown number', 'I\'M SERIOUS. STAY THERE.'),
      wait(0.8),
      goto('c1_panic'),
    ]),

    // ------------------------------------------------------------------------------------------------ 4
    scene('c1_panic', 'Nine steps', [
      stage('terminal', {
        mood: 'dusk', ambience: 'terminal', music: 'none', view: 'entrance',
        cast: {
          caller: { mark: 'aisle', pose: 'phone', emotion: 'worried' }, officer: { mark: 'pillar', emotion: 'worried' }, daniel: { mark: 'seat_a', pose: 'stand', emotion: 'worried' }, claire: { mark: 'seat_b', pose: 'stand', emotion: 'worried' },
          ethan: { mark: 'center', emotion: 'worried' }, maya: { mark: 'tv', pose: 'phone' }, elena: { mark: 'gate_desk', emotion: 'worried' }, marcus: 'shop',
        },
      }),
      cut(
        { shot: { view: 'windows', move: 'static' }, dur: 2 },
        { shot: { view: 'ceiling', move: 'shake' }, dur: 2.6, sfx: 'explosion_far', shake: 0.6 },
        { shot: { on: 'officer', size: 'close', move: 'handheld' }, dur: 3, sfx: 'crowd_gasp', sub: { who: 'officer', text: 'EVERYONE AWAY FROM THE WINDOWS!', emotion: 'afraid' } },
        { shot: { view: 'wide', move: 'handheld' }, dur: 2.8, sfx: 'crowd_scream', acts: [act('caller', { mark: 'entrance', pose: 'phone', emotion: 'desperate', run: true })] },
        { shot: { on: 'caller', size: 'medium', angle: 'back', move: 'handheld' }, dur: 4.8, sfx: 'door_open', sub: { who: 'caller', text: 'Ruth? I am at the door. I can see the car.', emotion: 'relieved' } },
        { shot: { view: 'entrance', move: 'static' }, dur: 4, sfx: 'sun_hum', music: 'none', flash: 'white', acts: [act('caller', { mark: 'entrance', pose: 'hands_up', emotion: 'shock' })] },
        { shot: { on: 'caller', size: 'wide', angle: 'back' }, dur: 3.6, sfx: 'sun_burn', acts: [act('caller', { mark: 'entrance', pose: 'die', emotion: 'pain' })] },
        { shot: { on: 'claire', size: 'extreme' }, dur: 2.2, sfx: 'gasp', acts: [act('claire', { emotion: 'shock' })] },
        { shot: { view: 'wide', move: 'crane_up' }, dur: 3.4, sfx: 'crowd_scream', mood: 'panic', music: 'chase', shake: 0.4 },
      ),
      ambience('terminal_panic'),
      fx(objective('c1_gate', 'Stay alive in the hall until the gate opens')),
      act('ethan', { mark: 'entrance', run: true, emotion: 'desperate' }),
      think('Nine steps. He took nine steps in the sun. Then everyone ran at once.'),
      choose({
        id: 'c1_help', prompt: 'Everyone is running. You can only reach one of them.', seconds: 15, onTimeout: 'bennetts',
        options: [
          opt('daniel', 'Daniel. He is pulling a woman out of the light.', {
            fx: [set('panic_choice', 'daniel')], steps: [
              act('daniel', { mark: 'aisle', pose: 'kneel', emotion: 'worried' }),
              say('daniel', 'Good. Kneel. You push, I breathe for her. What is your name?', { emotion: 'worried', shot: { on: 'daniel', size: 'close', move: 'handheld' } }),
              you('{name}.'),
              say('daniel', 'Listen to me, {name}. Whatever happens behind you, do not stop.', { emotion: 'worried' }),
              when(holds('first_aid'), [say('daniel', 'You have the kit. Smart. Give it here.', { emotion: 'relieved' }), fx(rel('daniel', { respect: 4 }))]),
              task({ kind: 'pulse', id: 'c1_cpr', title: 'Keep her heart going', brief: 'Push in a steady rhythm. The light is moving across the floor toward you.', level: 2, seconds: 22 }, [
                sfx('gasp'),
                say('daniel', 'There. There she is. Feel that?', { emotion: 'relieved' }),
                think('A cleaner. Her badge said ROSA. She was holding my sleeve so hard it hurt.'),
                say('daniel', 'You did not stop. Most people stop.', { emotion: 'warm', shot: { on: 'daniel', size: 'close' } }),
                fx(rel('daniel', { trust: 11, respect: 9, loyalty: 6 }), morale(4), set('c1_rosa_lives'), journal('Daniel and I brought a cleaner back. Her name is Rosa.')),
              ], [
                sfx('flatline'),
                say('daniel', '{name}. Stop. You can stop now.', { emotion: 'sad' }),
                think('She was a cleaner. Her badge said ROSA. I had not looked at it until then.'),
                say('daniel', 'You did it right. Sometimes right is not enough.', { emotion: 'tired', shot: { on: 'daniel', size: 'close' } }),
                fx(rel('daniel', { trust: 8, respect: 5 }), morale(-4), journal('A cleaner died under my hands. Her name was Rosa.')),
              ]),
            ],
          }),
          opt('maya', 'Maya. She is filming the men in grey coats.', {
            fx: [set('panic_choice', 'maya')], steps: [
              act('maya', { mark: 'pillar', pose: 'phone', emotion: 'suspicious' }), exit('officer'),
              say('maya', 'Hold this. I will ask the questions. You keep the picture still.', { emotion: 'worried', shot: { on: 'maya', size: 'close', move: 'handheld' } }),
              task({ kind: 'steady', id: 'c1_film', title: 'Keep the camera still', brief: 'People are pushing past you. Keep the grey coats in the picture.', level: 2, seconds: 18 }, [
                think('Everyone was running from the windows. The grey coats walked. One of them looked at his watch.'),
                say('maya', 'Same coat. Same light meter as the man on TV. And he was in another country.', { emotion: 'shock' }),
                fx(evid('news_clip'), rel('maya', { trust: 11, respect: 8 })),
                say('maya', 'You have steady hands. That is worth more than courage.', { emotion: 'warm' }),
              ], [
                say('maya', 'You filmed the ceiling. A lot of ceiling.', { emotion: 'tired' }),
                say('maya', 'It is fine. I remember faces. One of them wrote something down when he saw you.', { emotion: 'suspicious' }),
                fx(rel('maya', { trust: 6 })),
              ]),
            ],
          }),
          opt('elena', 'Elena. The desk phone is ringing, and she is afraid of it.', {
            fx: [set('panic_choice', 'elena')], steps: [
              act('elena', { pose: 'phone', emotion: 'afraid' }),
              say('elena', 'Gate 14. Yes. Who is this, please?', { emotion: 'afraid', shot: { on: 'elena', size: 'close', move: 'push' } }),
              think('I could hear him. A calm man. He waited for the screaming to stop before he spoke.'),
              say('elena', 'He says, keep seat 3A away from the pilots. Then he said thank you. Who is he?', { emotion: 'shock' }),
              fx(evid('elena_order')),
              you('Show me the list.'),
              task({
                kind: 'scan', id: 'c1_list', title: 'The passenger list', brief: 'Check-in closed at 16:30. Find the names that were added later.', level: 2, seconds: 30,
                lines: [
                  { text: '3A   FINCH, Walter        added 17:31', wrong: true },
                  { text: '7C   SLOANE, Victor       added 17:33', wrong: true },
                  { text: '11A  HOLT, Mina and child  checked in 15:02' },
                  { text: '14A  BENNETT, Ethan       checked in 15:40' },
                  { text: '14B  BENNETT, Claire      checked in 15:40' },
                  { text: '19A  QUILL, Tessa         added 17:34', wrong: true },
                  { text: '19C  REYES, Maya          checked in 16:11' },
                ],
              }, [
                say('elena', 'Finch. Sloane. Quill. Nobody at this desk added them.', { emotion: 'suspicious' }),
                say('elena', '3A is the old man. The one with the phone. Why would anyone be afraid of him?', { emotion: 'worried' }),
                fx(rel('elena', { trust: 11, respect: 8 })),
              ], [
                say('elena', 'Leave it. There is no time. 3A is... that is the old man with the phone.', { emotion: 'worried' }),
                say('elena', 'You stayed with me. I will not forget that.', { emotion: 'warm' }),
                fx(rel('elena', { trust: 8 })),
              ]),
            ],
          }),
          opt('bennetts', 'Claire. Her brother ran toward the doors.', {
            fx: [set('panic_choice', 'bennetts')], steps: [
              say('claire', 'Hey! Look at me! My brother is at the doors! Help me!', { emotion: 'desperate', to: 'you', shot: { on: 'claire', size: 'close', move: 'handheld' } }),
              when(is('d.c1_siblings', 'ethan'), [say('claire', 'You told him to go! You told him!', { emotion: 'angry' })]),
              act('claire', { mark: 'center', run: true }), sfx('footsteps_run'),
              act('ethan', { pose: 'reach', emotion: 'pain' }),
              say('ethan', 'The shutter is coming down! There are people under it!', { emotion: 'desperate', shot: { on: 'ethan', size: 'medium', move: 'handheld' } }),
              task({ kind: 'hold', id: 'c1_shutter', title: 'Hold the shutter', brief: 'People are crawling under the steel. Hold it up until the last one is inside.', level: 2, seconds: 16 }, [
                think('Four people came through on their stomachs. The last one was a pilot without a hat.'),
                say('ethan', 'Do not tell my sister I was scared.', { emotion: 'relieved' }),
                say('claire', 'Your sister is standing here.', { emotion: 'warm' }),
                fx(rel('claire', { trust: 11, loyalty: 6 }), rel('ethan', { trust: 9, respect: 6 }), morale(4)),
              ], [
                sfx('metal_bang'),
                say('ethan', 'There was one more. I saw his hand. I saw his hand!', { emotion: 'shock' }),
                say('claire', 'Look at me. You saved three. Look at me, not at the door.', { emotion: 'worried', to: 'ethan' }),
                fx(rel('claire', { trust: 8 }), rel('ethan', { trust: 6 }), hp(-5), morale(-4)),
              ]),
            ],
          }),
          opt('supplies', 'The shop. In one hour there will be nothing left.', {
            cost: 'You will hear them calling.',
            fx: [set('panic_choice', 'supplies')], steps: [
              act('marcus', { mark: 'shop', pose: 'crouch', emotion: 'worried' }),
              say('marcus', 'Water first. Then sugar. Leave the chips.', { emotion: 'neutral', shot: { on: 'marcus', size: 'medium', move: 'handheld' } }),
              say('daniel', 'I need hands here! Somebody!', { emotion: 'desperate', shot: { on: 'daniel', size: 'wide' } }),
              say('marcus', 'If we both go to him, nobody drinks tomorrow. You choose.', { emotion: 'worried' }),
              think('I stayed on my knees and kept filling the bag.'),
              task({ kind: 'lock', id: 'c1_store', title: 'The storeroom lock', brief: 'The good supplies are behind a cheap lock. Feel for the pins.', level: 1, seconds: 30 }, [
                sfx('lock_click'),
                say('marcus', 'Look at that. And a crowbar. Most honest tool ever made.', { emotion: 'warm' }),
                fx(res('food', 2), res('water', 3), res('medicine', 1), item('crowbar'), rel('marcus', { trust: 9, respect: 5 })),
              ], [
                say('marcus', 'Leave it. We take what we can see.', { emotion: 'neutral' }),
                fx(res('food', 1), res('water', 2), rel('marcus', { trust: 6 })),
              ]),
              think('When I stood up, Daniel was looking at me through the shop window. He had stopped calling.'),
              fx(rel('daniel', { trust: -7, resentment: 8 })),
            ],
          }),
        ],
      }),
      goto('c1_dark'),
    ]),

    // ------------------------------------------------------------------------------------------------ 5
    scene('c1_dark', 'Tom\'s phone', [
      stage('terminal', {
        mood: 'blackout', ambience: 'none', music: 'sorrow', view: 'wide', via: 'fade',
        cast: {
          daniel: { mark: 'aisle', pose: 'kneel', emotion: 'tired' }, noah: { mark: 'tv', pose: 'stand', emotion: 'afraid' }, tessa: { mark: 'seat_c', emotion: 'tired' }, claire: { mark: 'seat_a', emotion: 'tired' }, ethan: { mark: 'seat_b', emotion: 'afraid' },
          sofia: { mark: 'center', pose: 'kneel' }, elena: { mark: 'gate_desk', emotion: 'worried' }, walter: { mark: 'charger', pose: 'stand', emotion: 'sad' },
          mother: { mark: 'shop', pose: 'kneel', emotion: 'worried' }, girl: { mark: 'pillar', emotion: 'sad' },
        },
      }),
      sfx('power_down'),
      think('The shutters came down. The power went. In the dark, two hundred people tried to cry quietly.'),
      when(not(has('c1_rosa_lives')), [
        when(is('panic_choice', 'daniel'),
          [say('daniel', 'Rosa. Her name was Rosa.', { emotion: 'tired', shot: { on: 'daniel', size: 'medium', move: 'push' } })],
          [shot({ on: 'daniel', size: 'wide', move: 'push' }), think('Daniel knelt beside a woman for a long time. Then he covered her face with his jacket.')]),
      ]),
      say('sofia', 'Everybody listen, once. If the light touches you, do not scream. Do not breathe in. Move.', { emotion: 'cold', shot: { on: 'sofia', size: 'medium', move: 'push' } }),
      say('sofia', 'Three seconds, it hurts. Ten, you fall. After that, do not call for me.', { emotion: 'tired' }),
      say('ethan', 'You learned all that in one hour?', { emotion: 'suspicious', to: 'sofia' }),
      say('sofia', 'I learn fast.', { emotion: 'cold', shot: { on: 'sofia', size: 'extreme' } }),
      think('She did not look at him when she said it.'),
      think('The sun still came in above the shutters. Six tiles.'),
      sfx('phone_ring'),
      fx(objective('c1_tom', 'Answer the phone that is ringing in the dark')),
      explore({
        id: 'c1_last', objective: 'A phone is ringing somewhere on the floor. The gate opens in a few minutes.', from: 'center', actions: 3, leave: 'Go back to the gate',
        spots: [
          spot('suitcase', 'The ringing phone', [
            think('It was near the doors, on its back, still lit. It was his.'),
            message('Ruth', 'Tom? Are you at the car?'),
            message('Ruth', 'We are under the stairs. When you knock, do I open the door?'),
            choose({
              id: 'c1_ruth', major: true, prompt: 'Tom is nine steps outside. Ruth is still typing.',
              stakes: ['There is one more hour of daylight.', 'If she knows he is dead, she may run to him.', 'If she thinks he is alive, she will wait for him.'],
              options: [
                opt('truth', 'Write: "This is not Tom. He went into the sun. I am so sorry."', {
                  cost: 'She will learn it from a stranger.',
                  fx: [journal('I told a woman called Ruth that her husband was dead. I never saw her face.')],
                  steps: [wait(2), message('Ruth', 'No.'), message('Ruth', 'Who are you?'), think('I did not know how to answer that. I put his phone in my pocket.')],
                }),
                opt('lie', 'Write as Tom: "Stay inside. Do not open the door. I love you."', {
                  tag: 'lie', cost: 'She will wait for a man who is not coming.',
                  fx: [journal('I wrote to Ruth as if I were her husband. I told her to stay inside.')],
                  steps: [wait(1.5), message('Ruth', 'You never say that. Now I am scared. Okay. We will wait for you.'), think('I put his phone in my pocket. It felt heavier than mine.')],
                }),
                opt('leave', 'Turn the phone face down.', {
                  cost: 'Someone else will decide. Or nobody will.',
                  fx: [journal('I left Tom\'s phone ringing on the floor.')],
                  steps: [think('I turned it over. I could still see the light around the edges, every time she wrote.')],
                }),
              ],
            }),
            fx(done('c1_tom')),
            when(values('truth'), [think('I always said the truth matters most. It is easy to say when it is not your thumb.')]),
          ], { must: true }),
          spot('staff_door', 'The staff door', [
            think('Locked, with a card reader. Through the small glass I could see stairs going down.'),
            think('A sign on the wall: CARGO SIDE. There was no window on the stairs. I remembered that.'),
            fx(set('c1_saw_stairs')),
          ]),
          spot('bag', 'A box with a blue ribbon, in the light', [
            say('girl', 'That is Grandma\'s. I dropped it when everybody ran.', { emotion: 'sad', to: 'you', shot: { on: 'girl', size: 'close', move: 'push' } }),
            think('It lay one arm\'s length inside the light. Her mother was looking at my face, not at the box.'),
            choose({
              id: 'c1_box', prompt: 'It is a box of biscuits. It is also the last normal thing she has.', options: [
                opt('get', 'Reach in and take it.', { cost: 'Two seconds in the light.', fx: [exposure(4), hp(-4), morale(5)], steps: [sfx('sun_burn'), think('Two seconds. The skin on my fingers went white, and then red.'), say('mother', 'You did not have to do that. Thank you. Hide your hand. She will ask.', { emotion: 'warm', whisper: true, to: 'you' })] }),
                opt('leave', '"I am sorry. Not for a box."', { fx: [morale(-2)], steps: [say('mother', 'It is all right. We will bake new ones.', { emotion: 'sad', to: 'girl' }), think('She said it the way people talk about next summer.')] }),
              ],
            }),
          ]),
          spot('first_aid', 'First aid box on the wall', [
            think('Bandages. Burn gel. Three silver blankets. Nobody had thought of it. I took it all.'),
            fx(item('first_aid'), item('foil_blanket')),
          ], { if: not(holds('first_aid')) }),
          spot('shop_shelf', 'The broken shop', [
            think('Most of it was gone. There was water under the bottom shelf, where people do not look.'),
            fx(res('water', 1), res('food', 1)),
          ], { if: not(is('panic_choice', 'supplies')) }),
        ],
        talks: [
          talk('daniel', [
            when(has('c1_rosa_lives'), [
              say('daniel', 'Rosa is breathing. The officer is taking her downstairs.', { emotion: 'relieved' }),
              say('daniel', 'I do not usually get to say that sentence.', { emotion: 'tired' }),
              fx(rel('daniel', { trust: 4 })),
            ], [
              when(is('panic_choice', 'daniel'),
                [say('daniel', 'Drink something. Your hands will shake for an hour. That is normal.', { emotion: 'tired' }), fx(rel('daniel', { trust: 4 }))],
                [
                  say('daniel', 'I called for help.', { emotion: 'angry', shot: { on: 'daniel', size: 'close' } }),
                  you('I know. I heard you.'),
                  say('daniel', 'Her name was Rosa. Say it.', { emotion: 'cold' }),
                  you('Rosa.'),
                  say('daniel', 'Good. Now two of us know it.', { emotion: 'sad' }),
                  fx(rel('daniel', { trust: 4, respect: 3 })),
                ]),
            ]),
          ]),
          talk('noah', [
            say('noah', 'Look at the map on that TV. All the places with no signal. See what they are?', { emotion: 'afraid', shot: { view: 'tv_close', move: 'push' } }),
            you('Big cities?'),
            say('noah', 'It is not where. It is when. They are all the places where it is day.', { emotion: 'shock' }),
            you('So at night we are safe.'),
            say('noah', 'I think so. I am guessing! Please do not tell people I said safe.', { emotion: 'afraid' }),
            fx(rel('noah', { trust: 5 }), set('c1_knows_night')),
          ]),
          talk('tessa', [
            say('tessa', 'Is the light still coming?', { emotion: 'afraid', shot: { on: 'tessa', size: 'medium' } }),
            you('Slowly.'),
            say('tessa', 'It is not slow. Trust me.', { emotion: 'cold' }),
            you('Have you been in it?'),
            say('tessa', 'I have been in everything. I am very unlucky and very pretty.', { emotion: 'warm' }),
            think('She pulled her sleeve down over her wrist. I do not think she knew she did it.'),
          ]),
        ],
      }),
      goto('c1_horn'),
    ]),

    // ------------------------------------------------------------------------------------------------ 5b
    scene('c1_horn', 'The bus', [
      stage('terminal', {
        mood: 'blackout', ambience: 'none', music: 'none', view: 'entrance',
        cast: {
          officer: { mark: 'entrance', emotion: 'worried' }, daniel: { mark: 'aisle', emotion: 'worried' }, claire: { mark: 'window', emotion: 'afraid' }, marcus: { mark: 'center', emotion: 'worried' },
          victor: { mark: 'pillar', pose: 'arms_crossed', emotion: 'cold' }, noah: { mark: 'tv', emotion: 'afraid' },
        },
      }),
      sfx('truck'),
      say('officer', 'Quiet! Everybody, quiet!', { emotion: 'worried' }),
      think('Outside, a horn. Long. Then again. Long.'),
      say('claire', 'It is the airport bus. There are people in it. They are alive. They can see me.', { emotion: 'shock', shot: { on: 'claire', size: 'close', move: 'push' } }),
      say('officer', 'Eight metres from this door. All of it in the sun.', { emotion: 'afraid' }),
      say('daniel', 'Then open the shutter. They run, and we pull them in.', { emotion: 'desperate', shot: { two: ['daniel', 'officer'] } }),
      say('marcus', 'The motor is dead. There is a chain. It goes up by hand, and it may not come down again.', { emotion: 'worried' }),
      say('officer', 'I have two hundred people in here. There are maybe twenty out there.', { emotion: 'desperate' }),
      say('daniel', 'Go to the window and tell them that number.', { emotion: 'angry' }),
      say('victor', 'Twenty will not cross eight metres. Ten will. And the light comes in with them.', { emotion: 'cold', shot: { on: 'victor', size: 'medium' } }),
      think('I was standing next to the chain. That was the only reason they all looked at me.'),
      choose({
        id: 'c1_chain', major: true, prompt: 'The horn does not stop. The chain is in your hand.',
        stakes: ['About twenty people on the bus. Two hundred in this hall.', 'If the shutter gets stuck, the light comes in and stays.', 'Everyone in this hall will know what you did.'],
        options: [
          opt('open', 'Pull the chain. Let them run.', {
            cost: 'Some will not reach the door. And the door may not close.',
            fx: [exposure(6), hp(-5), morale(2), inc('led_group')],
            steps: [
              act('daniel', { mark: 'entrance', pose: 'reach', emotion: 'desperate', run: true }), act('marcus', { mark: 'entrance', pose: 'reach' }), sfx('metal_creak'),
              think('It went up as high as my chest. The bus doors opened. They held hands. I did not expect that.'),
              sfx('footsteps_run'), flash('white', 0.8),
              think('Twelve of them reached us. Daniel caught the last one by the collar.'),
              say('marcus', 'It is stuck. It is not coming down.', { emotion: 'afraid' }),
              think('The light lay down on our floor, and this time it stayed. Four tiles. Then three.'),
              say('officer', 'Twelve. All right. Twelve. Now help me move two hundred.', { emotion: 'tired' }),
              fx(rel('daniel', { trust: 9, respect: 7 }), rel('claire', { trust: 6 }), rel('victor', { respect: -4 }), rel('marcus', { trust: 3 }), journal('I pulled the chain. Twelve people came off the bus alive. The shutter never closed again.')),
            ],
          }),
          opt('closed', 'Let go of the chain.', {
            cost: 'They can see your face from the bus.',
            fx: [morale(-6)],
            steps: [
              think('I let go. It made a small sound against the wall.'),
              sfx('truck'),
              think('The horn went on for six minutes. I know, because nobody in the hall spoke.'),
              wait(1.5),
              think('Then it stopped.'),
              say('daniel', 'You all heard that. Remember how long it was.', { emotion: 'cold', to: 'you', shot: { on: 'daniel', size: 'extreme' } }),
              say('officer', 'I would have done the same. That does not help you, I know.', { emotion: 'sad', to: 'you' }),
              fx(rel('daniel', { trust: -7, resentment: 9 }), rel('victor', { respect: 7 }), rel('claire', { trust: -3 }), journal('There was a bus in the sun with about twenty people. I let go of the chain. The horn lasted six minutes.')),
            ],
          }),
          opt('sign', 'Write them a sign: WAIT FOR NIGHT. COVER THE GLASS.', {
            need: has('c1_knows_night'), lockedText: 'You do not know when it will be safe for them.', tag: 'evidence',
            cost: 'One more hour in a closed bus, in the sun.',
            fx: [morale(1), inc('led_group')],
            steps: [
              say('noah', 'What if I am wrong about the night?', { emotion: 'afraid' }),
              you('Then we are all wrong. Hold the torch.'),
              think('A man on the bus read it twice. He took off his coat and hung it in the window.'),
              think('One coat. Then six. Then I could not see them any more. The horn stopped.'),
              say('claire', 'Did we save them?', { emotion: 'worried' }),
              say('victor', 'Ask again after dark.', { emotion: 'cold' }),
              fx(rel('noah', { trust: 8, respect: 4 }), rel('claire', { trust: 4 }), rel('victor', { respect: 5 }), rel('daniel', { trust: 2 }), journal('I told a bus full of people to wait for the night. I will never know if it was enough.')),
            ],
          }),
        ],
      }),
      goto('c1_roof'),
    ]),

    // ------------------------------------------------------------------------------------------------ 5c
    scene('c1_roof', 'Cheap glass', [
      stage('terminal', {
        mood: 'blackout', ambience: 'none', music: 'none', view: 'ceiling',
        cast: {
          marcus: { mark: 'center', emotion: 'worried' }, mother: { mark: 'aisle', emotion: 'afraid' }, girl: { mark: 'window', pose: 'cower', emotion: 'afraid' }, claire: { mark: 'seat_b', pose: 'stand', emotion: 'worried' },
          ethan: { mark: 'seat_c', pose: 'stand', emotion: 'worried' }, sofia: { mark: 'gate_desk', emotion: 'tired' }, officer: { mark: 'pillar', emotion: 'worried' },
        },
      }),
      sfx('metal_creak'),
      say('marcus', 'Nobody move. Listen to the roof.', { emotion: 'worried', whisper: true, shot: { on: 'marcus', size: 'close', move: 'push' } }),
      cut(
        { shot: { view: 'ceiling', move: 'push' }, dur: 2.8, sfx: 'ice_crack' },
        { shot: { view: 'ceiling', move: 'shake' }, dur: 2.2, sfx: 'glass_break', shake: 0.9, flash: 'white', mood: 'panic' },
        { shot: { view: 'wide', move: 'crane_down' }, dur: 3.2, sfx: 'crowd_scream', music: 'chase', acts: [act('mother', { emotion: 'desperate', pose: 'reach' })] },
        { shot: { on: 'girl', size: 'close', move: 'handheld' }, dur: 3.6, sfx: 'sun_hum', sub: { who: 'girl', text: 'Mummy? The sun is all around me.', emotion: 'afraid' } },
        { shot: { on: 'mother', size: 'extreme', move: 'handheld' }, dur: 3.8, sub: { who: 'mother', text: 'Nell! Do not move your feet! Not one step!', emotion: 'desperate' } },
      ),
      think('A piece of the roof as big as a car was gone. The light stood in the middle of the hall like a wall.'),
      think('Nell was behind it, in the shadow of four seats. Behind the snack machine, there were five more people.'),
      say('officer', 'Both shadows are getting smaller. Look at the floor. A minute, not more.', { emotion: 'afraid' }),
      say('marcus', 'That tall sign has wheels. Push it, and it makes a shadow. But there is only one sign.', { emotion: 'worried', pose: 'point' }),
      choose({
        id: 'c1_roof', major: true, prompt: 'One sign. One shadow. One child on the left, five people on the right.',
        stakes: ['You have time to push the sign once.', 'Whoever does not get it must cross the light.', 'Her mother is standing next to you.'],
        options: [
          opt('girl', 'Push it to Nell.', {
            cost: 'Five people will see it roll away from them.',
            fx: [rel('claire', { trust: 6 }), rel('marcus', { respect: 3 }), morale(-3)],
            steps: [
              think('The shadow reached her shoes. She walked to us inside it, very straight, like a child in a school play.'),
              sfx('footsteps_run'), sfx('sun_burn'),
              think('Then the five understood that nobody was coming. They ran. Three of them arrived.'),
              say('mother', 'Thank you. I saw what it cost. I will never tell her.', { emotion: 'desperate', to: 'you' }),
              fx(journal('The roof broke. I pushed the only shadow to a girl called Nell. Five people ran without it. Three lived.')),
            ],
          }),
          opt('five', 'Push it to the five people.', {
            cost: 'She is seven, and she will be alone with the light.',
            fx: [rel('claire', { trust: -6, resentment: 5 }), rel('ethan', { trust: -3, resentment: 4 }), rel('victor', { respect: 5 }), morale(1)],
            steps: [
              think('Five people walked out in a line, with their fingertips on the back of the sign.'),
              act('claire', { mark: 'window', run: true, emotion: 'desperate' }), sfx('sun_burn'),
              think('Claire did not wait to see it. She pulled her coat over her head and ran the other way.'),
              say('claire', 'I have her. I have her. Ethan, look at my neck. Is it bad?', { emotion: 'pain', shot: { on: 'claire', size: 'close', move: 'handheld' } }),
              say('ethan', 'It is fine. It is fine. It is not fine.', { emotion: 'shock' }),
              fx(journal('The roof broke. I pushed the only shadow to five people. Claire burned her neck to get the girl I had not chosen.')),
            ],
          }),
          opt('talk', 'The sign goes to the five. I will talk Nell across.', {
            cost: 'Four small shadows between you. If she steps at the wrong second, it was your word.',
            fx: [rel('marcus', { trust: 3, respect: 4 })],
            steps: [
              you('Nell. Look at me, not at the floor. When I say now, you jump to the next chair. Only then.'),
              say('girl', 'Like the floor is hot lava?', { emotion: 'afraid' }),
              task({ kind: 'pulse', id: 'c1_lava', title: 'Shadow to shadow', brief: 'Smoke crosses the hole in the roof, and the light fades again and again. Say "now" each time it fades.', level: 2, seconds: 18 }, [
                act('girl', { mark: 'aisle', run: true, emotion: 'relieved' }),
                say('girl', 'I did not touch the lava! Mummy, I did not touch it!', { emotion: 'relieved', shot: { on: 'girl', size: 'close' } }),
                think('Her mother held her so hard that she complained. All six of them were on our side.'),
                fx(morale(6), rel('claire', { trust: 8, respect: 6 }), journal('The roof broke. I talked a girl called Nell through four shadows. Everybody lived.')),
              ], [
                sfx('sun_burn'), act('girl', { mark: 'aisle', run: true, emotion: 'pain' }),
                think('I said "now" one second too early. The light touched her hand. I went in and took her the last two steps.'),
                say('mother', 'You said now. She trusted you, and you said now.', { emotion: 'angry', to: 'you', shot: { on: 'mother', size: 'close' } }),
                say('girl', 'It is okay. I was slow.', { emotion: 'pain' }),
                fx(hp(-6), exposure(5), morale(-4), rel('claire', { trust: 2 }), journal('The roof broke. I told a girl called Nell when to jump. I was one second wrong. Her hand is burned.')),
              ]),
            ],
          }),
        ],
      }),
      say('officer', 'That was one window. There are two hundred more up there.', { emotion: 'afraid', shot: { view: 'ceiling', move: 'pan_left' } }),
      goto('c1_warning'),
    ]),

    // ------------------------------------------------------------------------------------------------ 6
    scene('c1_warning', 'The officer', [
      stage('terminal', {
        mood: 'blackout', ambience: 'terminal', music: 'dread', view: 'gate',
        cast: { officer: { mark: 'pillar', pose: 'lean', emotion: 'tired' }, elena: { mark: 'gate_door', emotion: 'worried' }, adrian: { mark: 'gate_desk', emotion: 'cold' }, maya: { mark: 'center', emotion: 'suspicious' }, victor: { mark: 'aisle', pose: 'arms_crossed', emotion: 'cold' }, passenger2: { mark: 'seat_b', emotion: 'afraid' } },
      }),
      think('They pushed two hundred people into the dark end of the hall, next to Gate 14. Someone pulled me out of the line.'),
      say('officer', 'You. Are you on 702?', { emotion: 'suspicious', to: 'you', whisper: true, shot: { on: 'officer', size: 'medium', move: 'push' } }),
      say('officer', 'Do not get on it.', { emotion: 'worried', whisper: true }),
      you('You are the second person to tell me that.'),
      say('officer', 'At five, men in grey coats took over our control room. No badges. They stopped forty planes.', { emotion: 'tired' }),
      say('officer', 'Yours, they filled with fuel.', { emotion: 'cold' }),
      say('officer', 'When somebody locks every door except one, ask who that door is for.', { emotion: 'afraid', shot: { on: 'officer', size: 'close', move: 'push' } }),
      when(is('jonah_bag', 'reported'), [say('officer', 'That man you gave me? I had him for one minute. Then they took him from me.', { emotion: 'angry' })]),
      choose({
        id: 'c1_officer', major: true, prompt: 'He risked his job to say this. What do you do with it?',
        stakes: ['Nobody else will hear it unless you speak.', 'Frightened people push. This hall has one gate.', 'He could be right. He could be a tired man in the dark.'],
        options: [
          opt('believed', 'I believe you. What should I do?', {
            cost: 'He gives away his only key. And you still have to choose.',
            fx: [set('officer_warning', 'believed'), item('staff_card')],
            steps: [
              say('officer', 'There are rooms under this floor. No windows. I am taking people down until dark.', { emotion: 'relieved' }),
              say('officer', 'Take my card. The staff door. If it goes bad, use it.', { emotion: 'worried', pose: 'reach' }),
              think('He gave me his only key. He did not ask for my name.'),
            ],
          }),
          opt('proof', 'Show me proof.', {
            cost: 'He has no time for this. Neither have you.', fx: [set('officer_warning', 'proof'), evid('altered_board')],
            steps: [
              say('officer', 'Fair. Here. My log. Your flight was 21:10. At 17:52 somebody made it go now.', { emotion: 'tired', pose: 'reach' }),
              say('officer', 'And they added names. After check-in was closed. I counted, and then they took the page.', { emotion: 'suspicious' }),
              you('What names?'),
              say('officer', 'I only remember one. Because he was old, and he said thank you to me.', { emotion: 'sad', shot: { on: 'officer', size: 'close' } }),
              fx(journal('Names were added to our flight after check-in closed. One of them was an old man.')),
            ],
          }),
          opt('told', 'Everyone should hear this. Say it out loud.', {
            cost: 'Some of them will run. You will not know where.',
            fx: [set('officer_warning', 'told'), set('warned_passengers'), inc('shared_evidence'), inc('led_group'), morale(-6)],
            steps: [
              act('officer', { emotion: 'shock' }),
              you('Listen! They stopped every plane except ours! Nobody will say why!'),
              sfx('crowd_murmur'),
              say('crowd', 'So we stay here? In this?', { emotion: 'afraid', shot: { view: 'wide', move: 'handheld' } }),
              say('adrian', 'Thank you. This line was calm. Now it is not.', { emotion: 'cold', to: 'you' }),
              say('maya', 'You told them the truth. Nobody claps for that. I know.', { emotion: 'warm' }),
              think('Nine people took their bags and walked back into the dark hall. Because of me.'),
              fx(rel('maya', { trust: 6, respect: 5 }), rel('adrian', { trust: -5, resentment: 6 }), rel('elena', { trust: -5 }), rel('victor', { respect: -3 })),
            ],
          }),
          opt('ignored', 'The ground is burning too. Let me go.', {
            cost: 'You will think of his face every time a door closes.',
            fx: [set('officer_warning', 'ignored'), morale(2)],
            steps: [
              say('officer', 'Maybe. I hope you are right. I hope I am a stupid man.', { emotion: 'sad' }),
              think('He let go of my arm. He had been holding it, and I had not noticed.'),
            ],
          }),
        ],
      }),
      goto('c1_decide'),
    ]),

    // ------------------------------------------------------------------------------------------------ 7
    scene('c1_decide', 'Two tiles', [
      stage('terminal', {
        mood: 'panic', ambience: 'terminal_panic', music: 'tension', view: 'gate',
        cast: {
          elena: { mark: 'gate_door', emotion: 'afraid' }, daniel: { mark: 'gate_desk', emotion: 'worried' }, maya: { mark: 'aisle', emotion: 'suspicious' }, walter: { mark: 'center', emotion: 'worried' }, officer: { mark: 'pillar', pose: 'point', emotion: 'worried' },
          claire: { mark: 'seat_b', pose: 'stand', emotion: 'worried' }, ethan: { mark: 'seat_c', pose: 'stand', emotion: 'afraid' },
        },
      }),
      sfx('chime'),
      say('pa', 'Final call for Flight 702. Final call.', { shot: { view: 'gate', move: 'push' } }),
      think('The light was two tiles from the gate.'),
      say('officer', 'Anyone who wants the dark rooms, come now! We stay alive until night!', { emotion: 'desperate' }),
      say('daniel', 'Listen to me. That glass will not hold for another hour. Get on the plane.', { emotion: 'worried', to: 'you', shot: { on: 'daniel', size: 'medium' } }),
      say('maya', 'Everything about that plane is wrong. That is why I am getting on it.', { emotion: 'suspicious' }),
      say('claire', 'Ethan. The plane, or the dark rooms? I want to know what you think.', { emotion: 'worried', to: 'ethan', shot: { two: ['claire', 'ethan'] } }),
      say('ethan', 'Now you ask me? Today? The plane. No. Yes. The plane.', { emotion: 'afraid' }),
      say('walter', 'The last open door is almost never a good one. But my girl is on the other side of it.', { emotion: 'sad', shot: { on: 'walter', size: 'close', move: 'push' } }),
      fx(done('c1_gate'), objective('c1_choice', 'Decide: the last plane, or the dark rooms under the hall')),
      music('none'),
      message('Unknown number', 'I can still see you. Turn around. Please.'),
      choose({
        id: 'c1_lena', prompt: 'You have time for one answer.', options: [
          opt('who', 'Who are you?', { steps: [message('Unknown number', 'Somebody who sits in front of the wrong screen.')] }),
          opt('reason', 'Give me one reason.', { steps: [message('Unknown number', 'There are two lists for your flight. Nobody has shown you the real one.')] }),
          opt('come', 'Then come with me.', { steps: [wait(1.5), message('Unknown number', 'I cannot. There is one more person I have to stop. He is not answering me.'), sfx('phone_buzz'), think('Somewhere close to me, another phone buzzed. And again. Nobody picked it up.')] }),
        ],
      }),
      say('elena', 'I have to close it. {name}. Are you boarding?', { emotion: 'afraid', to: 'you', shot: { on: 'elena', size: 'close', move: 'push' } }),
      choose({
        id: 'c1_board', major: true, prompt: 'Board Flight 702, or stay on the ground?',
        stakes: ['Two people warned you. Neither of them could tell you what will happen.', 'The dark rooms are full, and nobody knows for how long.', 'There is no other plane.'],
        options: [
          opt('board', 'Yes. I am boarding.', { cost: 'You leave the only people who tried to warn you.', fx: [done('c1_choice'), journal('I was told not to board. I boarded.')], goto: 'c1_door' }),
          opt('stay', 'No. I am staying.', { cost: 'You watch the last way out close.', fx: [set('stayed_behind'), done('c1_choice'), objective('c1_run', 'Get back to the plane before it leaves'), journal('I was told not to board. I stayed.')], goto: 'c1_stay' }),
        ],
      }),
    ]),

    // ------------------------------------------------------------------------------------------------ 8a
    scene('c1_door', 'The last ones through', [
      stage('terminal', {
        mood: 'panic', ambience: 'terminal_panic', music: 'chase', view: 'gate', crowd: 'gone',
        cast: { elena: { mark: 'gate_door', pose: 'reach', emotion: 'afraid' }, marcus: { mark: 'gate_desk', emotion: 'worried' }, passenger2: { mark: 'entrance', pose: 'carry', emotion: 'desperate' } },
      }),
      cut(
        { shot: { on: 'elena', size: 'medium', move: 'handheld' }, dur: 3.6, sub: { who: 'elena', text: 'That is everyone. Close the door.', emotion: 'afraid' } },
        { shot: { view: 'entrance', move: 'push' }, dur: 2.4, sfx: 'footsteps_run' },
        { shot: { on: 'passenger2', size: 'medium', move: 'handheld' }, dur: 4.2, acts: [act('passenger2', { mark: 'aisle', pose: 'carry', emotion: 'desperate', run: true })], sub: { who: 'passenger2', text: 'Wait! My husband! He cannot run! Wait!', emotion: 'desperate' } },
        { shot: { view: 'gate', move: 'shake' }, dur: 2.6, sfx: 'sun_hum', shake: 0.3 },
      ),
      think('She was dragging a big man by the arm. The light was between them and the door.'),
      choose({
        id: 'c1_hold', prompt: 'Sixty people are behind you in the tunnel. The light is at the door.', seconds: 10, onTimeout: 'shut',
        options: [
          opt('hold', 'Hold the door open with my body.', {
            cost: 'The light will touch you.',
            fx: [hp(-8), exposure(10)],
            steps: [
              sfx('sun_burn'),
              think('It felt like a hand on my back. Then it felt like nothing. The nothing was worse.'),
              act('passenger2', { mark: 'gate_desk', run: true }), act('marcus', { mark: 'gate_door', pose: 'reach' }),
              say('passenger2', 'Paul, walk! Walk! You held it. Oh God, you held it.', { emotion: 'relieved' }),
              say('marcus', 'Stand still. Your coat is smoking.', { emotion: 'worried', to: 'you' }),
              fx(rel('marcus', { trust: 7, respect: 7 }), rel('elena', { trust: 5, respect: 5 }), morale(3), journal('I held the gate open for a woman and her husband, Paul. The light touched my back.')),
            ],
          }),
          opt('run', 'Run out and take his other arm.', {
            cost: 'You will be in the light. So will Elena, holding the door.',
            fx: [hp(-12), exposure(14)],
            steps: [
              sfx('sun_burn'),
              when(hpIs('<=', 45), [think('My legs were already weak. He is heavy. The door is four steps away, and I have three left.'), die('sun', 'You were already hurt when you ran back into the light. Paul and his wife fell beside you.')]),
              think('He was heavy. He kept saying sorry. Four steps in the light, and I could smell my own coat.'),
              act('passenger2', { mark: 'gate_desk', run: true }),
              say('passenger2', 'You came out. Nobody came out. You came out.', { emotion: 'shock' }),
              say('elena', 'My hand. It is fine. It is fine. Go, go, go.', { emotion: 'pain', pose: 'hurt' }),
              fx(rel('elena', { trust: 6, respect: 8 }), rel('marcus', { trust: 7, respect: 8 }), inc('led_group'), journal('I went back into the light for a man called Paul. Elena burned her hand holding the door.')),
            ],
          }),
          opt('shut', 'Let the door close.', {
            cost: 'They are six steps away.',
            fx: [set('c1_shut')],
            steps: [
              sfx('door_slam'),
              think('The door closed. Then I heard her hands on it.'),
              act('marcus', { mark: 'gate_door', pose: 'reach', emotion: 'angry', run: true }), sfx('metal_bang'),
              say('marcus', 'No. Not while I am standing here.', { emotion: 'angry', shot: { on: 'marcus', size: 'close', move: 'handheld' } }),
              act('passenger2', { mark: 'gate_desk', run: true }),
              say('passenger2', 'We were right there. You looked at me.', { emotion: 'cold', to: 'you', shot: { on: 'passenger2', size: 'extreme' } }),
              fx(rel('marcus', { trust: -9, resentment: 8 }), rel('elena', { trust: -2 }), journal('The gate closed on a woman and her husband. Marcus opened it again with his hands. I did not.')),
            ],
          }),
        ],
      }),
      think('Marcus pulled them over the step and cut his hand open on the door frame. He did not say a word about it.'),
      sfx('door_heavy'),
      stage('cabin', { mood: 'evening', ambience: 'cabin', music: 'unease', view: 'galley', cast: { walter: { mark: 'aisle_front', emotion: 'tired' }, adrian: { mark: 'galley', emotion: 'warm' }, elena: { mark: 'deck_door', emotion: 'worried' } } }),
      say('adrian', 'Mr. Finch, let me help you. We are neighbours. I am in 3C.', { emotion: 'warm', to: 'walter', shot: { two: ['adrian', 'walter'] } }),
      say('walter', 'That is kind. Have we met?', { emotion: 'worried', to: 'adrian' }),
      say('adrian', 'Not yet.', { emotion: 'cold', shot: { on: 'adrian', size: 'extreme' } }),
      think('Nobody had told him the old man\'s name.'),
      choose({
        id: 'c1_escort', prompt: 'Adrian already has his hand under Walter\'s arm.', options: [
          opt('me', 'I will take him, Adrian.', { fx: [rel('adrian', { resentment: 5, respect: 4 })], steps: [say('walter', 'Two people fighting over me. My girl will never believe it.', { emotion: 'warm' }), think('His hand was cold. He held mine a little longer than he needed to.')] }),
          opt('ask', 'How do you know his name?', { fx: [rel('adrian', { trust: -4, respect: 5 })], steps: [say('adrian', 'I read it on his ticket. You should read more. It is a useful habit.', { emotion: 'cold' }), think('Walter\'s ticket was in his inside pocket. I had seen him put it there.')] }),
          opt('leave', 'Let them go. Find my seat.', { fx: [rel('adrian', { trust: 4 })], steps: [think('They walked away together, slowly, like a son and his father. It almost looked right.')] }),
        ],
      }),
      goto('c1_cabin'),
    ]),

    // ------------------------------------------------------------------------------------------------ 8b
    scene('c1_stay', 'The one who stayed', [
      stage('terminal', {
        mood: 'panic', ambience: 'terminal_panic', music: 'dread', view: 'gate', crowd: 'gone',
        cast: { elena: { mark: 'gate_door', emotion: 'sad' }, officer: { mark: 'center', pose: 'point', emotion: 'worried' } },
      }),
      say('elena', 'Then I hope you are right. I really do.', { emotion: 'sad', to: 'you' }),
      exit('elena'), sfx('door_heavy'),
      message('Unknown number', 'Thank you. Stay away from the glass. I am coming down to you.'),
      say('officer', 'This way. Under the floor. Hold on to the person in front of you.', { emotion: 'worried' }),
      when(has('c1_saw_truck'),
        [think('Then I heard an engine outside. The fuel truck. The driver who was not asleep.')],
        [think('Then I heard an engine outside. Close. Getting louder.')]),
      cut(
        { shot: { view: 'windows', move: 'push' }, dur: 3, sfx: 'truck', music: 'none' },
        { shot: { on: 'officer', size: 'close', move: 'handheld' }, dur: 2.6, sub: { who: 'officer', text: 'Down! Get down!', emotion: 'afraid' } },
        { shot: { view: 'windows', move: 'shake' }, dur: 2.2, sfx: 'explosion_near', shake: 1, flash: 'white' },
        { shot: { view: 'ceiling', move: 'crane_down' }, dur: 3, sfx: 'glass_break', shake: 0.7, acts: [act('officer', { mark: 'center', pose: 'hurt', emotion: 'pain' })] },
        { shot: { view: 'wide', move: 'pull' }, dur: 3.6, sfx: 'sun_hum', flash: 'white' },
      ),
      think('The dead man\'s foot was still on the pedal. The truck came through the glass, and the sun came in behind it.'),
      say('officer', 'My leg. It is under the steel. How far is the light?', { emotion: 'pain', shot: { on: 'officer', size: 'close', move: 'push' } }),
      you('Five tiles. Four.'),
      say('officer', 'I have the keys to the dark rooms. Ninety people are waiting at that door.', { emotion: 'desperate' }),
      message('Unknown number', 'I was wrong. Nowhere is safe. STAFF DOOR. CARGO SIDE. RUN.'),
      choose({
        id: 'c1_pinned', major: true, prompt: 'The plane is still outside. The officer cannot move.',
        stakes: ['The light takes one tile every few seconds.', 'If he dies, the keys stay with him, in the sun.', 'The cargo door is still open. It will not be open for long.'],
        options: [
          opt('pull', 'Pull him out, however long it takes.', {
            cost: 'You will both be in the light.',
            fx: [hp(-14), exposure(16), item('staff_card'), set('c1_loader')],
            steps: [
              sfx('sun_burn'),
              think('I pulled. He screamed. The light came over my shoes, and I pulled.'),
              say('officer', 'Out. I am out. Take my card. I will radio the loader. He will hold the cargo door.', { emotion: 'relieved' }),
              say('officer', 'I told you to stay. I am sorry.', { emotion: 'sad' }),
              fx(morale(3), journal('I pulled the officer out of the light. He had keys for ninety people.')),
            ],
          }),
          opt('foil', 'Cover him with the silver blankets, then pull.', {
            need: holds('foil_blanket'), lockedText: 'You did not take anything that reflects light.', tag: 'evidence',
            cost: 'You keep nothing for later.',
            fx: [exposure(5), hp(-3), loseItem('foil_blanket'), item('staff_card'), set('c1_loader')],
            steps: [
              think('The light hit the silver and went somewhere else. Under it, he was laughing or crying.'),
              say('officer', 'Out. I am out. Where did you... never mind. Take my card. Run.', { emotion: 'relieved' }),
              fx(morale(3), journal('Three silver blankets saved an officer and the ninety people who were waiting for him.')),
            ],
          }),
          opt('keys', 'Take the keys to the ninety people. Leave him.', {
            cost: 'He will hear you go.',
            fx: [item('staff_card'), exposure(4)],
            steps: [
              say('officer', 'Yes. Good. That is right. Go. Give them to the woman with the red scarf.', { emotion: 'pain', pose: 'reach' }),
              think('I gave her the keys. She asked where he was. Then she stopped asking.'),
              think('The light does not make a sound when it arrives. I listened anyway.'),
              fx(morale(-5), journal('I took the keys from the officer and left him in the light. Ninety people got their door open.')),
            ],
          }),
        ],
      }),
      goto('c1_apron'),
    ]),

    scene('c1_apron', 'Cargo side', [
      stage('apron', { mood: 'bright', ambience: 'tarmac_wind', music: 'chase', view: 'wide' }),
      cut(
        { shot: { view: 'wide', move: 'pan_right' }, dur: 3.2, sfx: 'door_slam' },
        { shot: { view: 'nose_low', move: 'handheld' }, dur: 2.8, sfx: 'engine_start', shake: 0.2 },
        { shot: { view: 'engine', move: 'push' }, dur: 2.6, sfx: 'breath_fast' },
      ),
      when(has('c1_saw_stairs'),
        [think('The stairs without a window. I had looked at them once, an hour before. I did not lose one second.')],
        [think('I opened two wrong doors before I found the stairs. The second one was full of light.'), fx(hp(-3), exposure(2))]),
      think('The building threw a long shadow over the ground. It ended four steps before the cargo door.'),
      choose({
        id: 'c1_shadow', prompt: 'Four steps of open sunlight. The engines are starting.', seconds: 9, onTimeout: 'cart',
        options: [
          opt('run', 'Run. Do not think. Run.', { cost: 'Four steps in the light.', fx: [exposure(8), hp(-6)], steps: [sfx('sun_burn'), think('One. Two. Three. My eyes went white. Four.')] }),
          opt('wait', 'Wait here. Let the shadow grow.', { cost: 'The sun is moving. You do not know which way.', steps: [think('I stand very still. The edge of the shadow moves. It moves toward my shoes, not away from them.'), sfx('engine_takeoff'), think('Behind me the wall is hot. There is no more shadow, and the door is closed.'), die('sun', 'The shadow got smaller, not bigger. The plane left without you.')] }),
          opt('cart', 'Push a luggage cart and hide behind it.', { cost: 'Slower. The door is closing.', fx: [set('c1_slow')], steps: [sfx('metal_creak'), think('I pushed with my head down. The light went over me. The suitcases on top began to smell.')] }),
        ],
      }),
      when(has('c1_loader'), [say('radio', 'Loader, this is security. Keep that door open. One more coming.', { shot: { view: 'engine' } })]),
      when(has('c1_slow'), [think('The cart had saved my skin and cost me five seconds. The door was already as low as my hips.')]),
      task({ kind: 'valve', id: 'c1_cargo', title: 'The cargo door', brief: 'The door is coming down. Work the hand pump and keep the pressure in the green.', level: 2, seconds: 20 }, [
        sfx('door_heavy'),
        think('It stopped. A gap as high as my knee. I went in on my stomach.'),
      ], [
        sfx('metal_bang'),
        think('It came down on my shoulder. I heard something in me move. I pushed until I was inside.'),
        fx(hp(-9)),
      ]),
      flash('black', 2), music('none'), ambience('cabin_quiet'),
      think('Dark. Cold. The smell of dogs and suitcases. I could not find the wall.'),
      sfx('footsteps', 0.4),
      think('Then a hand took my wrist and pulled me away from the closing door.'),
      wait(1.2),
      think('When my eyes worked again, I was alone.'),
      fx(journal('Someone pulled me into the cargo hold of Flight 702. When I looked, nobody was there.')),
      goto('c1_cabin'),
    ]),

    // ------------------------------------------------------------------------------------------------ 9
    scene('c1_cabin', 'Every shade', [
      fx(
        status('daniel', 'aboard'), status('maya', 'aboard'), status('adrian', 'aboard'), status('elena', 'aboard'), status('noah', 'aboard'), status('sofia', 'aboard'), status('marcus', 'aboard'),
        status('claire', 'aboard'), status('ethan', 'aboard'), status('victor', 'aboard'), status('walter', 'aboard'), status('tessa', 'aboard'), status('halloran', 'aboard'), status('priya', 'aboard'), status('jonah', 'missing'),
        souls(61),
      ),
      stage('cabin', { mood: 'evening', ambience: 'cabin', music: 'tension', view: 'wide_front', cast: CABIN }),
      when(has('stayed_behind'), [
        sfx('metal_bang'),
        say('elena', 'You said no. I watched you say no.', { emotion: 'shock', to: 'you', shot: { on: 'elena', size: 'close' } }),
        you('The building changed my mind.'),
        fx(done('c1_run')),
        when(has('c1_loader'), [say('elena', 'The loader told me someone was coming. I did not dare to hope it was you.', { emotion: 'relieved' })]),
        say('elena', 'Your seat is still empty. I could not give it away. I do not know why.', { emotion: 'warm' }),
        fx(rel('elena', { trust: 5 })),
      ], [
        say('elena', 'Sit. Belt. Please do not ask me anything yet.', { emotion: 'afraid', to: 'you' }),
        when(has('c1_shut'),
          [think('The woman from the gate sat in row 9 with her husband. She did not look at me. She made sure I saw it.')],
          [think('In row 9, the woman from the gate was putting a shoe back on her husband\'s foot. She looked up and nodded.')]),
      ]),
      say('halloran', 'This is your captain. We have covered our front window with maps. We will leave through a hole the size of a book.', { shot: { view: 'wide_front', move: 'push' } }),
      say('halloran', 'Close every shade. When we turn, the sun will be on your side of the plane.', { shot: { view: 'overhead' } }),
      act('elena', { mark: 'aisle_mid', run: true }),
      cut(
        { shot: { on: 'elena', size: 'medium', move: 'handheld' }, dur: 4.2, sub: { who: 'elena', text: 'Shades down! All of them! Not one finger of light!', emotion: 'afraid' } },
        { shot: { view: 'window', move: 'static' }, dur: 1.6, sfx: 'door_slam' },
        { shot: { view: 'aisle_low', move: 'push' }, dur: 1.8, sfx: 'door_slam', shake: 0.2 },
        { shot: { view: 'wide_back', move: 'static' }, dur: 2.2, sfx: 'door_slam' },
        { shot: { on: 'maya', size: 'close' }, dur: 3.2, sfx: 'glass_pound', music: 'none', sub: { who: 'maya', text: 'Wait. Who is that?', emotion: 'shock' } },
      ),
      stage('apron', { mood: 'bright', ambience: 'cabin', music: 'none', view: 'from_window', cast: { lena: { mark: 'terminal_glass', pose: 'pound', emotion: 'desperate' } } }),
      cut(
        { shot: { view: 'from_window', move: 'push' }, dur: 3, sfx: 'glass_pound' },
        { shot: { view: 'glass', move: 'handheld' }, dur: 2.8, sfx: 'glass_pound' },
        { shot: { on: 'lena', size: 'close', move: 'push' }, dur: 3.4, sfx: 'sun_hum' },
      ),
      think('A woman behind the terminal glass was hitting it with both hands. She was shouting at our plane.'),
      choose({
        id: 'c1_glass', prompt: 'The plane is turning. The light is one row away from your window.', seconds: 9, onTimeout: 'shut',
        options: [
          opt('watch', 'Keep the shade open. Read her lips.', {
            cost: 'The light will reach you first.',
            fx: [exposure(8), hp(-6), set('saw_lena'), journal('A woman hit the terminal glass and shouted at our plane. It was one word: "Daniel."')],
            steps: [
              shot({ on: 'lena', size: 'extreme', move: 'push' }), sfx('glass_pound'),
              think('One word. Again and again. Her mouth opened wide, and then almost closed.'),
              think('"Daniel."'),
              sfx('sun_burn'), flash('white', 0.8),
              think('Then the light found my hand, and I pulled the shade down.'),
            ],
          }),
          opt('call', 'Shout for Daniel. He is closest.', {
            cost: 'You will have to look away from her.',
            fx: [set('c1_daniel_saw'), rel('daniel', { trust: -2 })],
            steps: [
              you('Daniel! There is a woman out there!'),
              think('He leaned over me and looked. One second. Two. Then he pulled the shade down himself.'),
              think('His hand stayed flat on the shade, as if he was keeping something out. Or holding on to it.'),
            ],
          }),
          opt('shut', 'Close the shade.', {
            fx: [set('c1_shade_shut')],
            steps: [sfx('door_slam'), think('The shade came down. I could still hear her. Then the engines were louder than she was.')],
          }),
        ],
      }),
      stage('cabin', { mood: 'evening', ambience: 'cabin', music: 'tension', view: 'aisle_low', cast: { ...CABIN, elena: { mark: 'aisle_front', emotion: 'afraid' }, daniel: { mark: 'aisle_back', pose: 'lean', emotion: 'sad' } } }),
      say('claire', 'Ours is broken! It will not stay down!', { emotion: 'desperate', shot: { two: ['claire', 'ethan'], move: 'handheld' } }),
      act('marcus', { mark: 'aisle_mid', pose: 'reach', run: true }),
      task({ kind: 'hold', id: 'c1_shade', title: 'The broken shade', brief: 'The plane is turning into the sun. Hold the shade in row 14 shut until it has passed.', level: 2, seconds: 15 }, [
        think('I felt the heat move across my hands, from left to right. Then it was gone.'),
        say('ethan', 'You are standing on my foot. It is okay. Stay there. Stay there as long as you want.', { emotion: 'relieved' }),
        fx(rel('claire', { trust: 5 }), rel('ethan', { trust: 5 })),
      ], [
        sfx('sun_burn'), flash('white', 0.7),
        think('It slipped. One line of light, as thin as a string, went across my arm.'),
        say('claire', 'Your arm. Oh no. Your arm. Hold still.', { emotion: 'shock' }),
        fx(hp(-7), exposure(6), rel('claire', { trust: 6 }), rel('ethan', { trust: 3 })),
      ]),
      say('maya', 'Something is wrong.', { emotion: 'suspicious', shot: { on: 'maya', size: 'medium', move: 'push' } }),
      say('daniel', 'Something has been wrong for hours.', { emotion: 'tired', shot: { on: 'daniel', size: 'medium' } }),
      when(has('saw_lena'), [
        you('The woman at the glass. She was saying your name.'),
        say('daniel', 'There are a lot of Daniels.', { emotion: 'cold', shot: { on: 'daniel', size: 'extreme', move: 'push' } }),
      ]),
      when(has('c1_shade_shut'), [say('maya', 'You closed it. I saw her too. Nobody hits a window like that for a stranger.', { emotion: 'suspicious', to: 'you' })]),
      when(has('c1_daniel_saw'), [
        you('Do you know her?'),
        say('daniel', 'No.', { emotion: 'cold', shot: { on: 'daniel', size: 'extreme', move: 'push' } }),
      ]),
      goto('c1_names'),
    ]),

    // ------------------------------------------------------------------------------------------------ 9b
    scene('c1_names', 'Waiting for a cloud', [
      stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'none', view: 'wide_back', cast: { ...CABIN, elena: { mark: 'aisle_front', pose: 'lean', emotion: 'tired' }, daniel: { mark: 'aisle_back', pose: 'lean', emotion: 'sad' } } }),
      say('halloran', 'This is the captain. We are first in line. There is no second. We are waiting for a cloud.', { shot: { view: 'wide_back', move: 'pull' } }),
      think('So we sat in the dark, with the engines running, and waited for a cloud.'),
      say('claire', 'When my class is afraid, we say our names. Only names. I will start. Claire Bennett.', { emotion: 'worried', shot: { on: 'claire', size: 'medium', move: 'push' } }),
      say('ethan', 'Ethan. The brother. I am so sorry about this, everyone.', { emotion: 'warm' }),
      say('noah', 'Noah Bennett. No relation. To them. We checked.', { emotion: 'worried' }),
      say('marcus', 'Marcus Hale. I build houses.', { emotion: 'neutral' }),
      say('tessa', 'Tessa, 19A. I paid extra for this view.', { emotion: 'warm', shot: { on: 'tessa', size: 'close' } }),
      think('She was looking at a closed shade. Somebody laughed. It was the best sound of the day.'),
      say('sofia', 'Sofia. I am a doctor. Please do not all get sick at once.', { emotion: 'tired' }),
      say('victor', 'Sloane.', { emotion: 'cold' }),
      say('claire', 'And your first name?', { emotion: 'warm', to: 'victor' }),
      say('victor', 'Victor.', { emotion: 'tired' }),
      say('adrian', 'Adrian Vale. I am sure we will all be wonderful friends.', { emotion: 'cold' }),
      choose({
        id: 'c1_name', prompt: 'It is dark. It is your turn.', options: [
          opt('name', 'Just my name.', { steps: [you('{name}.'), say('maya', 'Good. Short. Easy to spell. I am Maya, and I am writing this down.', { emotion: 'warm' })] }),
          opt('regret', 'My name, and the thing I left unfinished.', {
            fx: [rel('claire', { trust: 5 }), rel('ethan', { trust: 3 }), morale(3)], steps: [
              when(regret('goodbye'), [you('{name}. I did not say goodbye to my mother. I never do. I thought it was funny.')]),
              when(regret('apology'), [you('{name}. I owe someone called Jo an apology. I was going to do it in person.')]),
              when(regret('work'), [you('{name}. I left my friend Rob alone with something we should have finished together.')]),
              say('claire', 'Thank you. That is not easy in the dark.', { emotion: 'warm' }),
              say('maya', 'Maya. I am writing this down. Somebody should.', { emotion: 'sad' }),
            ],
          }),
          opt('warning', 'My name, and that someone told me not to board.', {
            cost: 'They cannot leave now. They can only be afraid.',
            fx: [set('warned_passengers'), inc('shared_evidence'), morale(-5), rel('maya', { trust: 5 }), rel('adrian', { resentment: 4 })], steps: [
              you('{name}. Somebody texted me. They said, do not get on that plane.'),
              think('In the dark, I heard Daniel lift his head.'),
              say('adrian', 'And yet, here you are.', { emotion: 'cold' }),
              say('maya', 'Maya. I am writing this down. All of it.', { emotion: 'suspicious' }),
            ],
          }),
        ],
      }),
      say('walter', 'Walter. Walter... Finch.', { emotion: 'neutral', shot: { on: 'walter', size: 'extreme', move: 'push' } }),
      think('He stopped before his last name, like a man reading it from a card.'),
      say('daniel', 'Daniel.', { emotion: 'sad', shot: { on: 'daniel', size: 'close' } }),
      say('claire', 'Is that everyone? Is there somebody in the back?', { emotion: 'worried' }),
      sfx('metal_creak', 0.5),
      think('Behind me, a seat moved. Nobody said a name.'),
      say('halloran', 'There is our cloud. Hold on to something.', { shot: { view: 'wide_front', move: 'push' } }),
      goto('c1_takeoff'),
    ]),

    // ------------------------------------------------------------------------------------------------ 10
    scene('c1_takeoff', 'Take-off', [
      stage('flightdeck', { mood: 'dawn', ambience: 'flightdeck', music: 'none', view: 'pilots', cast: { halloran: { mark: 'left_seat', emotion: 'neutral' }, priya: { mark: 'right_seat', emotion: 'afraid' } } }),
      cut(
        { shot: { view: 'windscreen', move: 'push' }, dur: 4.6, sfx: 'paper', sub: { who: 'priya', text: 'I can see forty metres. Through a hole in a map.', emotion: 'afraid' } },
        { shot: { on: 'halloran', size: 'close' }, dur: 4, sub: { who: 'halloran', text: 'Then give me forty metres. Many times.', emotion: 'cold' } },
        { shot: { view: 'panel', move: 'push' }, dur: 2.4, sfx: 'engine_takeoff', music: 'chase', shake: 0.3 },
      ),
      stage('apron', { mood: 'bright', ambience: 'tarmac_wind', view: 'runway' }),
      cut(
        { shot: { view: 'runway', move: 'handheld' }, dur: 2.6, sfx: 'engine_takeoff', shake: 0.4 },
        { shot: { view: 'engine', move: 'shake' }, dur: 2 },
        { shot: { view: 'takeoff', move: 'pan_right' }, dur: 4 },
      ),
      stage('cabin', { mood: 'dark', ambience: 'cabin', view: 'aisle_low', cast: { ...CABIN, daniel: { mark: 'aisle_back', pose: 'phone', emotion: 'sad' }, walter: { mark: 'seat_3a', pose: 'phone', emotion: 'sad' }, elena: { mark: 'galley', pose: 'cower', emotion: 'afraid' } } }),
      cut(
        { shot: { view: 'aisle_low', move: 'shake' }, dur: 2.4, sfx: 'metal_creak', shake: 0.6 },
        { shot: { two: ['claire', 'ethan'], size: 'close' }, dur: 2.4 },
        { shot: { on: 'walter', size: 'close', move: 'push' }, dur: 4, sub: { who: 'walter', text: 'It is me again. I am on my way.', emotion: 'warm' } },
        { shot: { on: 'daniel', size: 'extreme' }, dur: 2.6 },
        { shot: { on: 'elena', size: 'close' }, dur: 2.4, music: 'none', sfx: 'crying' },
      ),
      stage('sky', { mood: 'sunset', ambience: 'sky_wind', music: 'intro', view: 'below' }),
      cut(
        { shot: { view: 'nose', move: 'push' }, dur: 3 },
        { shot: { view: 'wing', move: 'pan_left' }, dur: 3.2 },
        { shot: { view: 'below', move: 'pull' }, dur: 4.5, sfx: 'sun_hum' },
      ),
      stage('cabin', { mood: 'evening', ambience: 'cabin_quiet', music: 'none', view: 'your_seat', cast: { ...CABIN, daniel: { mark: 'aisle_back', pose: 'slump', emotion: 'sad' }, elena: 'galley' } }),
      act('maya', { pose: 'reach', emotion: 'shock' }),
      say('maya', 'Come here. Look down. One second, not more.', { emotion: 'shock', whisper: true, shot: { on: 'maya', size: 'close', move: 'push' } }),
      shot({ view: 'window', move: 'push' }), sfx('sun_hum'),
      think('She lifted the shade as high as one finger. Under the clouds, the whole city was shining. No fire. Just white.'),
      say('maya', 'The sun is behind us. So what is that?', { emotion: 'afraid', whisper: true }),
      think('Nobody answered her. Maybe nobody heard.'),
      message('Unknown number', 'You got on. Okay. Then do one thing for me.'),
      message('Unknown number', 'Count the people. The number they give you is wro'),
      wait(1.2),
      think('No signal.'),
      fx(objective('count', 'Count the people on Flight 702')),
      sfx('stinger_soft'),
      chapterEnd(),
    ]),
  ],
});
