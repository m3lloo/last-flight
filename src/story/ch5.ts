// Chapter 5 - PEOPLE WE LEAVE BEHIND. Night 3 and the day after, Port Saint Oran.
import { chapter, scene, title, stage, cut, say, you, think, narr, choose, opt, explore, spot, talk, task, ration, when, fx, goto, chapterEnd, sfx, music, mood, shake, act, exit, wait, rel, set, inc, evid, item, loseItem, hp, exposure, morale, souls, status, promise, journal, objective, done, res, has, is, count, trusts, resIs, here, knows, holds, promised, moraleIs, not, all, any, die, hpIs } from '../engine/dsl';
import type { Cond, Effect, Step } from '../engine/types';
import type { CharId, Emotion } from './catalog';
import { rest } from './rest';

// ------------------------------------------------------------------ helpers
/** Put somebody on the stage only if they are still with us. */
const place = (who: CharId, mark: string, o: { pose?: Extract<Step, { t: 'act' }>['pose']; emotion?: Emotion } = {}): Step => when(here(who), [act(who, { mark, ...o })]);
const lost = (who: string): Cond => is('oran_lost', who);

type Risk = 'marcus' | 'walter' | 'ethan' | 'elena' | 'claire';
const died = (who: Risk, note: string, ...more: Effect[]): Step => fx(status(who, 'dead', note), set('oran_lost', who), souls(-1), morale(-12), ...more);

/** The ten seconds in which one person can still be saved. The same four tools, a different human being. */
function lastSeconds(who: Risk, o: { prompt: string; reachIf: Cond; reached: Step[]; tooLate: Step[]; gone: Step[]; thanks: Step[] }): Step[] {
  return [
    choose({
      id: `c5_save_${who}`, prompt: o.prompt, seconds: 12, onTimeout: 'close',
      options: [
        opt('reach', 'Run into the light and pull.', {
          cost: 'You will burn. It may not be enough.',
          fx: [hp(-22), exposure(20)],
          steps: [sfx('sun_burn'), when(hpIs('<=', 12), [think('I am too slow. I was too slow before I started.'), die('sun', 'You had no strength left, and you ran into the light. Nobody could reach you.')]), when(o.reachIf, [...o.reached, fx(set('oran_lost', 'none')), ...o.thanks], [...o.tooLate, ...o.gone])],
        }),
        opt('foil', 'Throw the foil blankets over them.', {
          need: holds('foil_blanket'), lockedText: 'Foil blankets would throw the light back for a few seconds.', cost: 'You will not have them next time.',
          fx: [loseItem('foil_blanket')],
          steps: [sfx('zip_bag'), think('The foil opens in the air. The sun hits it and jumps back to the ceiling.'), fx(set('oran_lost', 'none')), ...o.thanks],
        }),
        opt('tessa', 'Let Tessa go. She is already running.', {
          if: all(has('c5_tessa_friend'), here('tessa')), tag: 'trust', cost: 'She lived through the light once. Once.',
          fx: [set('tessa_weak'), set('oran_lost', 'none')],
          steps: [
            act('tessa', { mark: 'table_b', run: true, emotion: 'afraid' }), sfx('footsteps_run'),
            say('tessa', 'Nine minutes! I did nine minutes!', { emotion: 'desperate', shot: { on: 'tessa', size: 'medium', move: 'handheld' } }),
            sfx('sun_hum'), think('She goes in with her eyes shut. I count. One. Two. Three. Four.'),
            ...o.thanks,
            say('tessa', 'Ow. Ow. Okay. Nobody touch my arms.', { emotion: 'pain', pose: 'kneel', shot: { on: 'tessa', size: 'close' } }),
            think('Everybody stares at her. Adrian is looking at his watch. He was counting too.'),
            when(promised('tessa_secret'), [fx(promise('tessa_secret', 'kept')), think('I kept her secret. She just told everyone herself.')]),
          ],
        }),
        opt('close', 'Close the door. Twelve people are behind it.', {
          cost: 'You know what this means.',
          steps: [sfx('door_heavy'), think('The door moves. Daniel is pushing it. Or I am. I will never be sure.'), ...o.gone],
        }),
      ],
    }),
  ];
}

// ------------------------------------------------------------------ the five people
const MARCUS: Step[] = [
  act('marcus', { mark: 'table_a', pose: 'carry', emotion: 'pain' }),
  cut(
    { shot: { on: 'marcus', size: 'medium', move: 'handheld' }, dur: 3.6, sfx: 'metal_creak', shake: 0.3, sub: { who: 'marcus', text: 'Is that the last one down?', emotion: 'pain' } },
    { shot: { view: 'cellar', move: 'handheld' }, dur: 4, sub: { who: 'daniel', text: 'All of them! Marcus, now! Come on!', emotion: 'desperate' } },
    { shot: { on: 'marcus', size: 'close', move: 'push' }, dur: 4.4, sfx: 'rubble', sub: { who: 'marcus', text: 'If I step out, it falls on the stairs.', emotion: 'tired' } },
  ),
  ...lastSeconds('marcus', {
    prompt: 'Marcus is under the beam. The sun is one step from his boots.',
    reachIf: any(has('c5_wedges'), has('t.c5_door')),
    reached: [when(has('c5_wedges'), [think('The wedges he cut on the plane are in my pocket. I kick them in, one, two.'), say('marcus', 'Wider at the back. Good. Good!', { emotion: 'shock' })], [think('I put my shoulder next to his. For one second it is lighter. One second is enough.')])],
    tooLate: [think('I get one hand on his jacket. He pushes me so hard that I fly.')],
    thanks: [
      act('marcus', { mark: 'cellar_door', pose: 'slump', emotion: 'shock' }), sfx('collapse'), shake(0.9),
      say('marcus', 'You should have closed it. I would have closed it.', { emotion: 'shock', shot: { on: 'marcus', size: 'close' } }),
      say('marcus', 'Thank you.', { emotion: 'sad' }), fx(rel('marcus', { trust: 25, loyalty: 25 })),
    ],
    gone: [
      cut(
        { shot: { on: 'marcus', size: 'close', move: 'static' }, dur: 3.4, music: 'none', sub: { who: 'marcus', text: 'All down. That is good work.', emotion: 'relieved' } },
        { shot: { on: 'marcus', size: 'wide', move: 'shake' }, dur: 3.4, sfx: 'collapse', shake: 1, flash: 'white', acts: [act('marcus', { pose: 'die', emotion: 'pain' })] },
        { shot: { view: 'fireplace', move: 'static' }, dur: 4, sfx: 'sun_hum' },
      ),
      died('marcus', 'Held the beam at Saint Oran until the last person was down.'), exit('marcus'),
      think('It did not fall on the stairs. He chose where it fell.'),
    ],
  }),
];

const WALTER: Step[] = [
  act('lila', { mark: 'piano', pose: 'cower', emotion: 'afraid' }), act('walter', { mark: 'piano', pose: 'kneel', emotion: 'warm' }),
  cut(
    { shot: { on: 'lila', size: 'close', move: 'static' }, dur: 3, sfx: 'crying' },
    { shot: { two: ['walter', 'lila'], move: 'push' }, dur: 5.2, sub: { who: 'walter', text: 'Come under my coat. We will count the piano notes. One.', emotion: 'warm' } },
    { shot: { view: 'wide', move: 'pan_left' }, dur: 4, sfx: 'piano_note', acts: [act('walter', { mark: 'table_b', pose: 'walk' }), act('lila', { mark: 'table_b' })] },
    { shot: { on: 'walter', size: 'medium', move: 'handheld' }, dur: 4.4, sfx: 'metal_creak', shake: 0.4, sub: { who: 'walter', text: 'Eight. Nine. Now jump, my dear. Jump!', emotion: 'desperate' } },
  ),
  act('lila', { mark: 'cellar_door', pose: 'cower' }),
  think('Lila lands in Daniel\'s arms. Walter is four steps behind her. He is seventy-one.'),
  ...lastSeconds('walter', {
    prompt: 'The child is safe. Walter is still in the room, and the roof is going.',
    reachIf: has('t.c5_door'),
    reached: [think('He weighs nothing. I almost throw him down the steps.')],
    tooLate: [think('I have his sleeve. The door slams against my back, and I lose the sleeve.')],
    thanks: [
      act('walter', { mark: 'cellar_door', pose: 'slump', emotion: 'shock' }), sfx('collapse'), shake(0.8),
      say('walter', 'My hat. I seem to have... Never mind. Never mind the hat.', { emotion: 'shock', shot: { on: 'walter', size: 'close' } }),
      say('walter', 'You could have been killed. For an old man.', { emotion: 'sad' }),
    ],
    gone: [
      cut(
        { shot: { on: 'walter', size: 'medium', move: 'static' }, dur: 3.2, music: 'none', sfx: 'sun_hum', sub: { who: 'walter', text: 'Oh. It is warm.', emotion: 'relieved' } },
        { shot: { on: 'walter', size: 'close', move: 'push' }, dur: 4, sub: { who: 'walter', text: 'Tell her I was on my way.', emotion: 'warm' } },
        { shot: { on: 'walter', size: 'wide', move: 'static' }, dur: 4.2, sfx: 'collapse', flash: 'white', shake: 0.8, acts: [act('walter', { pose: 'die', emotion: 'relieved' })] },
      ),
      died('walter', 'Carried Lila out of the light at Saint Oran.'), exit('walter'),
      think('He sat down first. Like a man waiting for a bus.'),
    ],
  }),
];

const ETHAN: Step[] = [
  act('ethan', { mark: 'cellar_door', pose: 'pound', emotion: 'afraid' }),
  cut(
    { shot: { view: 'cellar', move: 'handheld' }, dur: 3, sfx: 'metal_bang', shake: 0.3 },
    { shot: { on: 'ethan', size: 'medium', move: 'handheld' }, dur: 4.6, sub: { who: 'ethan', text: 'The lock is broken. It only shuts from this side.', emotion: 'afraid' } },
    { shot: { on: 'claire', size: 'close', move: 'push' }, dur: 3.6, sub: { who: 'claire', text: 'Ethan? Why is he outside? Ethan!', emotion: 'desperate' } },
    { shot: { on: 'ethan', size: 'close', move: 'push' }, dur: 5, sfx: 'metal_creak', sub: { who: 'ethan', text: 'Tell her I was brave. Do not tell her I was scared.', emotion: 'afraid' } },
  ),
  ...lastSeconds('ethan', {
    prompt: 'Ethan has the iron bar in his hands. The light is behind him.',
    reachIf: any(has('t.c5_door'), all(promised('claire_ethan'), any(is('ethan_case', 'defended'), is('ethan_case', 'explained')))),
    reached: [say('you', 'Ethan. Jump. I have you.', { shot: { on: 'ethan', size: 'close' } }), think('He looks at me. He decides to believe me. He jumps.')],
    tooLate: [say('ethan', 'No. You will both die. Get back!', { emotion: 'angry' }), think('He puts his foot on my chest and kicks me down the steps.')],
    thanks: [
      act('ethan', { mark: 'cellar_door', pose: 'slump', emotion: 'shock' }), sfx('collapse'), shake(0.8),
      say('claire', 'You idiot. You stupid, stupid boy. Come here.', { emotion: 'relieved', shot: { two: ['claire', 'ethan'] } }),
      say('ethan', 'I dropped the bar. We are holding this door with our hands until dark.', { emotion: 'shock' }), fx(rel('ethan', { trust: 25, loyalty: 25 }), rel('claire', { trust: 15 })),
    ],
    gone: [
      cut(
        { shot: { on: 'ethan', size: 'close', move: 'static' }, dur: 2.6, music: 'none', sub: { who: 'ethan', text: 'It is okay.', emotion: 'relieved' } },
        { shot: { view: 'cellar', move: 'static' }, dur: 2.6, sfx: 'door_slam', flash: 'white', shake: 0.6 },
        { shot: { on: 'claire', size: 'close', move: 'handheld' }, dur: 4, sfx: 'glass_pound', sub: { who: 'claire', text: 'Open it. Open it! OPEN IT!', emotion: 'desperate' } },
        { shot: { view: 'cellar', move: 'push' }, dur: 4, sfx: 'sun_hum' },
      ),
      died('ethan', 'Closed the cellar door from the outside at Saint Oran.', rel('claire', { trust: -15, resentment: 20 })), exit('ethan'),
      when(promised('claire_ethan'), [fx(promise('claire_ethan', 'broken'))]),
      think('There is a white line of light under the door. It stays there for four hours.'),
    ],
  }),
];

const ELENA: Step[] = [
  act('elena', { mark: 'cellar_door', pose: 'point', emotion: 'neutral' }),
  cut(
    { shot: { on: 'elena', size: 'medium', move: 'handheld' }, dur: 4.4, sfx: 'footsteps_run', sub: { who: 'elena', text: 'Leave everything. This way. Mind your head, please.', emotion: 'neutral' } },
    { shot: { view: 'cellar', move: 'pan_right' }, dur: 3, sfx: 'crowd_murmur' },
    { shot: { on: 'elena', size: 'close', move: 'push' }, dur: 3.4, sub: { who: 'elena', text: 'Ten. Eleven. Twelve. That is everyone.', emotion: 'relieved' } },
  ),
  you('It is not everyone. You are up there.', { shot: { on: 'elena', size: 'extreme' } }),
  say('elena', 'The crew leaves last. It is in the book.', { emotion: 'afraid' }),
  ...lastSeconds('elena', {
    prompt: 'Elena has her hand on the door. She is going to shut it from the outside.',
    reachIf: any(has('t.c5_door'), is('panic_choice', 'elena')),
    reached: [when(is('panic_choice', 'elena'), [you('At Vesper I stayed at the gate with you. Come down.'), think('That does it. Her hand comes loose from the door.')], [think('I take her wrist and fall backwards. We go down the steps together.')])],
    tooLate: [say('elena', 'Sir. Madam. Sit down!', { emotion: 'angry' }), think('It is her work voice. My body obeys it before I can think.')],
    thanks: [
      act('elena', { mark: 'cellar_door', pose: 'slump', emotion: 'shock' }), sfx('collapse'), shake(0.8),
      say('elena', 'Thirteen. That is thirteen people. We only have twelve places.', { emotion: 'shock', shot: { on: 'elena', size: 'close' } }),
      say('daniel', 'Then we stand closer.', { emotion: 'warm' }), fx(rel('elena', { trust: 25, loyalty: 25 })),
    ],
    gone: [
      cut(
        { shot: { on: 'elena', size: 'extreme', move: 'static' }, dur: 4, music: 'none', sub: { who: 'elena', text: 'Cabin is... The cabin is secure.', emotion: 'sad' } },
        { shot: { view: 'cellar', move: 'static' }, dur: 2.6, sfx: 'door_heavy', flash: 'white' },
        { shot: { view: 'cellar', move: 'push' }, dur: 4, sfx: 'seatbelt_ding' },
      ),
      died('elena', 'Counted everyone into the cellar at Saint Oran except herself.'), exit('elena'),
      think('She counted twelve. Not one of us said thirteen.'),
    ],
  }),
];

const CLAIRE: Step[] = [
  act('claire', { mark: 'front_desk', pose: 'crouch', emotion: 'afraid' }), act('ethan', { mark: 'front_desk', pose: 'cower', emotion: 'afraid' }),
  cut(
    { shot: { two: ['claire', 'ethan'], move: 'handheld' }, dur: 4.4, sfx: 'metal_creak', shake: 0.4, sub: { who: 'ethan', text: 'There is space for one under here.', emotion: 'afraid' } },
    { shot: { on: 'claire', size: 'close', move: 'push' }, dur: 4.4, sub: { who: 'claire', text: 'Eyes on me. Not on the light. Good boy.', emotion: 'warm' } },
    { shot: { on: 'ethan', size: 'close', move: 'handheld' }, dur: 3, sub: { who: 'ethan', text: 'Claire. Claire, no. Move!', emotion: 'desperate' } },
  ),
  ...lastSeconds('claire', {
    prompt: 'Claire is lying over her brother. The light has crossed the carpet.',
    reachIf: any(has('t.c5_door'), all(promised('claire_ethan'), trusts('claire', 60))),
    reached: [say('claire', 'Take him! Take him first!', { emotion: 'desperate' }), think('I take them both. I do not know how. I have two sleeves and I pull.')],
    tooLate: [say('claire', 'You take him. That was the deal. Take him!', { emotion: 'desperate' }), think('I have one hand on Ethan. There is no second hand.')],
    thanks: [
      act('claire', { mark: 'cellar_door', pose: 'slump', emotion: 'pain' }), act('ethan', { mark: 'cellar_door', pose: 'kneel', emotion: 'shock' }), sfx('collapse'), shake(0.8),
      say('ethan', 'Your back. Claire, your back is all white.', { emotion: 'shock', shot: { two: ['ethan', 'claire'] } }),
      say('claire', 'Is he hurt? Somebody look at him. Is he hurt?', { emotion: 'pain' }), fx(rel('claire', { trust: 25, loyalty: 25 }), rel('ethan', { trust: 15 })),
    ],
    gone: [
      cut(
        { shot: { on: 'claire', size: 'extreme', move: 'static' }, dur: 4, music: 'none', sub: { who: 'claire', text: 'I have you. I have you. I have...', emotion: 'warm' } },
        { shot: { two: ['claire', 'ethan'], move: 'static' }, dur: 3.6, sfx: 'collapse', flash: 'white', shake: 0.8, acts: [act('claire', { pose: 'die', emotion: 'pain' })] },
        { shot: { on: 'ethan', size: 'close', move: 'static' }, dur: 4.4, sfx: 'sun_hum', sub: { who: 'ethan', text: 'Claire? You are heavy. Claire?', emotion: 'afraid' } },
      ),
      died('claire', 'Covered her brother with her own body at Saint Oran.', rel('ethan', { trust: -10, resentment: 15 })), exit('claire'),
      think('We do not move her until dark. He does not ask us to.'),
    ],
  }),
];

// ------------------------------------------------------------------ the evening after
const AFTER_MARCUS: Step[] = [
  act('noah', { mark: 'table_a', pose: 'kneel', emotion: 'sad' }), act('sofia', { mark: 'table_b', pose: 'slump', emotion: 'tired' }),
  say('noah', 'He wrote on the wood. Look. In pencil.', { emotion: 'sad', shot: { on: 'noah', size: 'close' } }),
  say('noah', '"Holds until two o\'clock. Get them out before that."', { emotion: 'sad' }),
  say('sofia', 'It held until two twenty.', { emotion: 'tired' }),
  say('sofia', 'He asked me for tape this morning. I told him to buy his own.', { emotion: 'sad', shot: { on: 'sofia', size: 'close', move: 'push' } }),
  say('daniel', 'There was this in his pocket. Two names. Kovacs and Prado.', { emotion: 'sad', pose: 'reach' }),
  when(has('marcus_past'), [think('The two men from the building he signed. He carried them every day.')], [say('victor', 'Two men died in a building he signed. He was in prison for it.', { emotion: 'neutral' })]),
  choose({ id: 'c5_grief_marcus', prompt: 'Daniel holds out the paper. He does not know what to do with it.', options: [
    opt('keep', 'Keep it. Somebody should carry it.', { fx: [rel('noah', { trust: 5 })], steps: [you('Kovacs. Prado. Hale.'), say('noah', 'Three names. Okay.', { emotion: 'sad' })] }),
    opt('bury', 'Put it back in his pocket. He paid enough.', { fx: [rel('daniel', { trust: 5 })], steps: [say('daniel', 'Yes. Yes, he did.', { emotion: 'tired' })] }),
  ] }),
  say('noah', 'Who checks the next roof?', { emotion: 'afraid' }), think('Nobody has an answer. We all look up.'),
];

const AFTER_WALTER: Step[] = [
  sfx('phone_ring'), act('lila', { mark: 'piano', pose: 'sit', emotion: 'sad' }),
  think('Six o\'clock. A telephone is ringing inside a grey coat.'),
  say('maya', 'It is not a call. It is an alarm. It says, "Call Iris."', { emotion: 'sad', shot: { on: 'maya', size: 'close', move: 'push' } }),
  say('daniel', 'Every evening at six. Even in the air.', { emotion: 'tired' }), sfx('phone_ring'),
  choose({ id: 'c5_grief_walter', prompt: 'It keeps ringing. Everyone is waiting for somebody else to stop it.', options: [
    opt('call', 'Take the phone. Make the call for him.', { fx: [promise('walter_call'), item('walter_letter')], steps: [
      think('No service. I talk anyway. "He was on his way to you. He saved a child."'),
      say('maya', 'There is a letter in here too. Folded four times. "For my daughter."', { emotion: 'sad' }), think('It goes in my jacket. I did not ask to carry it. I carry it.')] }),
    opt('ring', 'Let it ring until it stops.', { fx: [morale(2), item('walter_letter')], steps: [
      think('It rings for a full minute. Then the room is much too quiet.'), say('maya', 'He left a letter. You should have it. He liked you.', { emotion: 'sad' })] }),
  ] }),
  sfx('piano_note'), say('lila', 'He said his girl always stopped here.', { emotion: 'sad', shot: { on: 'lila', size: 'close' } }),
  say('lila', 'I counted nine. Nine is when I jumped.', { emotion: 'sad' }),
  when(has('c5_maya_knows'), [say('maya', 'I was going to ask him about Luz today. I let him sleep.', { emotion: 'sad' })]),
];

const AFTER_ETHAN: Step[] = [
  act('claire', { mark: 'cellar_door', pose: 'sit', emotion: 'cold' }),
  think('Claire has not moved from the cellar door. She is holding Daniel\'s watch.'),
  say('claire', 'Seventeen hours. He was twenty-two for seventeen hours.', { emotion: 'cold', shot: { on: 'claire', size: 'close', move: 'push' } }),
  when(has('ethan_tied'), [
    say('claire', 'You tied his hands, Daniel. The first night. You put him on the floor.', { emotion: 'angry', shot: { two: ['claire', 'daniel'] } }),
    say('daniel', 'Yes.', { emotion: 'sad' }), say('claire', 'And he held your door.', { emotion: 'angry' }),
  ], [say('daniel', 'He held that bar for all of us.', { emotion: 'sad' }), say('claire', 'He held it because somebody left him outside.', { emotion: 'angry' })]),
  when(is('shelter_choice', 'builders'), [say('claire', 'You said the useful people. You said it with him standing there.', { emotion: 'cold', shot: { on: 'claire', size: 'extreme' } })]),
  when(promised('claire_ethan', 'broken'), [say('claire', 'And you promised me. You said the words.', { emotion: 'cold' })]),
  choose({ id: 'c5_grief_ethan', prompt: 'She asks one question. "Did he say anything?"', options: [
    opt('brave', '"He was brave. He was not scared."', { tag: 'promise', cost: 'He asked you to say it. It is half a lie.', fx: [rel('claire', { trust: 4 })], steps: [say('claire', 'He told you to say that.', { emotion: 'sad' }), say('claire', 'Say it again anyway.', { emotion: 'sad' })] }),
    opt('truth', '"He was scared. He did it anyway."', { fx: [rel('claire', { trust: 8, respect: 6 })], steps: [say('claire', 'Yes. That is him. That is what he was like.', { emotion: 'sad' })] }),
    opt('best', '"He said last night was his best birthday."', { fx: [rel('claire', { trust: 10 }), morale(2)], steps: [say('claire', 'It was a bread roll.', { emotion: 'sad', shot: { on: 'claire', size: 'extreme' } }), think('Then she makes a sound I have never heard from a person.')] }),
  ] }),
  say('noah', 'People ask if he was my brother. Same name. I always said no.', { emotion: 'sad' }),
  say('noah', 'Today I said yes.', { emotion: 'sad' }),
];

const AFTER_CLAIRE: Step[] = [
  act('ethan', { mark: 'fireplace', pose: 'sit', emotion: 'cold' }),
  think('Ethan has her school bag. He is reading from a sheet of paper.'),
  say('ethan', 'Aaron. Beth. Two Daniels. Farida.', { emotion: 'cold', shot: { on: 'ethan', size: 'close', move: 'push' } }),
  say('ethan', 'It is her class. She did the list every morning. Even in the hangar.', { emotion: 'sad' }),
  say('ethan', 'She taught me to tie my shoes. She was a kid. She was my age now.', { emotion: 'sad' }),
  choose({ id: 'c5_grief_claire', prompt: 'He is not crying. He is waiting for someone to say the wrong thing.', options: [
    opt('sit', 'Sit down. Say nothing. Hold the other end of the list.', { fx: [rel('ethan', { trust: 10 })], steps: [say('ethan', 'Gita. Hugo. Little Sam. He bites.', { emotion: 'sad' }), think('We read all twenty-six. Then we read them again.')] }),
    opt('sorry', '"She stayed because of what I decided."', { cost: 'It is true. He may never forgive it.', fx: [rel('ethan', { respect: 10, resentment: 6 })], steps: [say('ethan', 'I know. I was there.', { emotion: 'angry' }), say('ethan', 'Thanks for not making me say it.', { emotion: 'sad' })] }),
    opt('live', '"She wanted you to live. So eat."', { fx: [rel('ethan', { trust: 3 })], steps: [say('ethan', 'That is exactly what she would say. Do not do that.', { emotion: 'angry' }), think('But he eats.')] }),
  ] }),
  say('ethan', 'The last thing I said to her was "move".', { emotion: 'sad', shot: { on: 'ethan', size: 'extreme' } }),
];

const AFTER_ELENA: Step[] = [
  act('priya', { mark: 'table_a', emotion: 'sad' }), act('daniel', { mark: 'stairs', pose: 'stand', emotion: 'tired' }),
  say('daniel', 'Twenty-six. Twenty-seven. That is wrong. I will do it again.', { emotion: 'tired', shot: { on: 'daniel', size: 'medium' } }),
  say('priya', 'Daniel. That is the fourth time.', { emotion: 'sad' }),
  say('daniel', 'She did it in ten seconds. She did it with her eyes.', { emotion: 'sad' }),
  say('priya', 'This was in her jacket. Every passenger. She wrote something about each of us.', { emotion: 'sad', pose: 'reach', shot: { on: 'priya', size: 'close' } }),
  say('priya', '"{name}. Does not sleep. Says {they} {are} fine. Give extra blanket."', { emotion: 'sad' }),
  think('I had two blankets every night. I thought it was luck.'),
  when(is('shelter_choice', 'vote'), [say('maya', 'We voted. We said every name in this room except hers.', { emotion: 'cold' })]),
  choose({ id: 'c5_grief_elena', prompt: 'Priya holds out the notebook. Somebody has to count now.', options: [
    opt('take', 'Take it. "I will count."', { fx: [inc('led_group'), rel('daniel', { respect: 5 })], steps: [think('I get to the end and I stop. Then I say "thirteen", much too late.')] }),
    opt('read', 'Read her notes out loud, all of them.', { fx: [morale(6), rel('maya', { trust: 4 })], steps: [you('"Row eleven. They fight about the window. They share one pillow."'), think('People laugh. People cry. It takes half an hour. Nobody leaves the room.')] }),
  ] }),
];

const AFTER_NONE: Step[] = [
  act('marcus', { mark: 'table_a', pose: 'stand', emotion: 'tired' }),
  say('marcus', 'Say the number again.', { emotion: 'tired', shot: { on: 'marcus', size: 'medium' } }),
  when(all(has('c5_moved'), not(has('c5_ruth_lost'))), [
    say('elena', 'Everyone, Marcus. I counted three times. We have everyone.', { emotion: 'relieved' }),
    act('marcus', { mark: 'table_a', pose: 'slump', emotion: 'sad' }), say('marcus', 'Kovacs. Prado.', { emotion: 'sad', shot: { on: 'marcus', size: 'close', move: 'push' } }),
    when(has('marcus_past'), [think('The two men from the building he signed. He says it to them, not to us.')], [say('maya', 'Who are they?', { whisper: true }), say('marcus', 'Two men. A building I signed. A long time ago.', { emotion: 'sad' })]),
    say('marcus', 'I checked it this time. I checked it twice.', { emotion: 'sad' }),
    think('He cries with his hands open, like a man who has put something down.'), fx(morale(6)),
  ], [
    when(not(has('c5_moved')), [
      say('elena', 'Everyone except Joan and Peter.', { emotion: 'sad' }),
      say('elena', 'Row eleven. She liked the window. He said he hated it. He gave it to her every time.', { emotion: 'sad', shot: { on: 'elena', size: 'close', move: 'push' } }),
      say('ethan', 'I did not know their names. Three nights. I sat behind them.', { emotion: 'sad' }),
      say('marcus', 'I saw the dust. I thought, tomorrow.', { emotion: 'sad' }),
    ]),
    when(has('c5_ruth_lost'), [
      say('elena', 'And Ruth. Row nine. She always said "sorry" when I brought her water.', { emotion: 'sad' }),
      think('She said "please" to a door. I was behind the door.'),
    ]),
    choose({ id: 'c5_grief_none', prompt: 'There is a white tablecloth on the floor. Nobody walks near it.', options: [
      opt('names', 'Ask Elena for every name in the plane. Learn them.', { fx: [rel('elena', { trust: 8 })], steps: [say('elena', 'Row one. Mr. Abara. He is afraid of heights.', { emotion: 'warm' }), think('I learn twenty-eight names before I stand up.')] }),
      opt('marcus', 'Sit with Marcus.', { fx: [rel('marcus', { trust: 8 })], steps: [you('You held it for everyone else.'), say('marcus', 'It is never everyone else you see at night.', { emotion: 'tired' })] }),
    ] }),
  ]),
];

// ------------------------------------------------------------------ one person tells the truth
function confess(who: 'daniel' | 'maya' | 'sofia' | 'victor' | 'adrian', lines: Step[], fxs: Effect[], keep: Step[], tell: Step[]): Step[] {
  return [
    act(who, { mark: 'bench', pose: 'sit', emotion: 'tired' }), ...lines, fx(set('confession', who), ...fxs),
    choose({ id: `c5_secret_${who}`, prompt: 'The sea is loud. Only you have heard this.', options: [
      opt('keep', '"Then only I know it."', { cost: 'If the others learn that you knew, it becomes your secret too.', fx: [rel(who, { trust: 10, loyalty: 10 }), inc('hid_evidence')], steps: keep }),
      opt('tell', '"They need to hear it. From you."', { cost: 'It may break what is left of the group.', fx: [rel(who, { trust: -4, respect: 10 }), inc('shared_evidence')], steps: tell }),
    ] }),
  ];
}
const C_DANIEL = confess('daniel', [
  say('daniel', 'I knew.', { emotion: 'tired', shot: { on: 'daniel', size: 'medium' } }),
  say('daniel', 'My sister Lena works at Vesper. One hour before the flight she sent me a message.', { emotion: 'sad' }),
  say('daniel', '"Don\'t get on that plane."', { emotion: 'cold', shot: { on: 'daniel', size: 'close', move: 'push' } }),
  when(knows('warning_texts'), [think('The same words. The same hour. I still have them on my phone.')], [think('Those words. I have seen those words.')]),
  when(has('saw_lena'), [you('The woman at the glass. Hitting it with both hands.'), say('daniel', 'You saw her too.', { emotion: 'shock' })], [say('daniel', 'She was behind the glass at the gate. She was hitting it with both hands.', { emotion: 'sad' })]),
  say('daniel', 'She said somebody sick was on board, and being watched. I thought, that is my job.', { emotion: 'sad' }),
  say('daniel', 'I looked at my sister. And I got on.', { emotion: 'sad', shot: { on: 'daniel', size: 'extreme' } }),
], [set('daniel_message')], [say('daniel', 'You are the only one I could tell. I do not know why.', { emotion: 'tired' })], [say('daniel', 'I know. I will do it. Let me sit here one more minute.', { emotion: 'tired' })]);

const C_MAYA = confess('maya', [
  say('maya', 'You always show me what you find. So. My turn.', { emotion: 'tired', shot: { on: 'maya', size: 'medium' } }),
  say('maya', 'I have a recording. A doctor talks about a man who died in the sun.', { emotion: 'neutral' }),
  say('maya', 'She recorded it five weeks before it happened to everybody.', { emotion: 'sad', shot: { on: 'maya', size: 'close', move: 'push' } }),
  you('Five weeks. And you published nothing?'),
  say('maya', 'I wanted a second source. I wanted to be sure. I was being professional.', { emotion: 'cold' }),
  say('maya', 'My sister was in that city. I could have told her to run.', { emotion: 'sad', shot: { on: 'maya', size: 'extreme' } }),
], [evid('maya_recording')], [say('maya', 'Do not be kind about it. Just know it.', { emotion: 'sad' })], [say('maya', 'I hate that. You are right. I hate it.', { emotion: 'angry' })]);

const C_SOFIA = confess('sofia', [
  say('sofia', 'I have seen it before. The white skin. Before all this.', { emotion: 'cold', shot: { on: 'sofia', size: 'medium' } }),
  say('sofia', 'A farmer. A nurse. A girl who was hanging up washing. I wrote a report.', { emotion: 'tired' }),
  say('sofia', 'It came back with three words on it. "Do not publish."', { emotion: 'cold', shot: { on: 'sofia', size: 'close', move: 'push' } }),
  you('What did you do?'),
  say('sofia', 'I quit. Quietly. I found a hospital where nobody asked me to think.', { emotion: 'sad' }),
  say('sofia', 'If I had been loud, people would have had months. Months.', { emotion: 'sad', shot: { on: 'sofia', size: 'extreme' } }),
], [], [say('sofia', 'I am not asking you to forgive it. It is only a fact.', { emotion: 'tired' })], [say('sofia', 'Yes. Loud, this time. Give me an hour.', { emotion: 'cold' })]);

const C_VICTOR = confess('victor', [
  say('victor', 'Vesper. Calder. Ironhaven. This coast. Next will be Blackridge.', { emotion: 'neutral', shot: { on: 'victor', size: 'medium' } }),
  you('How do you know what is next?'),
  say('victor', 'Nine years ago I drew that line. On paper. It was my job.', { emotion: 'tired', shot: { on: 'victor', size: 'close', move: 'push' } }),
  say('victor', 'Small planes. Forty people. Places to hide by day.', { emotion: 'neutral' }),
  you('Forty people. Not us.'),
  say('victor', 'No. Not you.', { emotion: 'sad', shot: { on: 'victor', size: 'extreme' } }),
], [], [say('victor', 'You are careful. That is good. Stay careful with me also.', { emotion: 'tired' })], [say('victor', 'They will want more than I can say. But I will say that much.', { emotion: 'neutral' })]);

const C_ADRIAN = confess('adrian', [
  say('adrian', 'You kept quiet for me. I pay my debts. So here is something true.', { emotion: 'neutral', shot: { on: 'adrian', size: 'medium' } }),
  say('adrian', 'I did not buy a ticket. I bought a place. A safe one.', { emotion: 'tired' }),
  say('adrian', 'The price was a passenger. The man in seat 3A, delivered alive.', { emotion: 'cold', shot: { on: 'adrian', size: 'close', move: 'push' } }),
  when(lost('walter'), [say('adrian', 'And now he is under a tablecloth. So I have paid, and I own nothing.', { emotion: 'sad' })], [say('adrian', 'I do not know why. A retired teacher! I bring him tea. I feel like a farmer.', { emotion: 'sad' })]),
  say('adrian', 'My father died in a hospital corridor. No bed. I decided I would always have a bed.', { emotion: 'sad', shot: { on: 'adrian', size: 'extreme' } }),
], [evid('adrian_messages')], [say('adrian', 'Good. Then we both have something to lose.', { emotion: 'warm' }), fx(inc('adrian_power'))], [say('adrian', 'They will put me off this plane. You know that. Very well. Give me tonight.', { emotion: 'afraid' })]);

// ------------------------------------------------------------------ the chapter
export const ch5 = chapter({
  n: 5, title: 'PEOPLE WE LEAVE BEHIND', place: 'Port Saint Oran', time: 'Night 3, 20:10', start: 'c5_quiet',
  blurb: 'A quiet flight, an old hotel by the sea, and a roof that cannot hold everyone.',
  scenes: [
    // ================================================================ 1
    scene('c5_quiet', 'Nothing to report', [
      title(5, 'PEOPLE WE LEAVE BEHIND', 'Port Saint Oran', 'Night 3, 20:10'),
      when(resIs('fuel', '>=', 2), [fx(res('fuel', -2))], [fx(res('fuel', -2), set('c5_fumes'))]),
      stage('sky', { mood: 'night', ambience: 'sky_wind', music: 'none', view: 'far' }),
      cut(
        { shot: { view: 'far', move: 'static' }, dur: 4, sfx: 'wind_gust' },
        { shot: { view: 'wing', move: 'pan_right' }, dur: 4 },
        { shot: { view: 'chase', move: 'pull' }, dur: 5, sub: { who: 'halloran', text: 'No alarms. No voices. Somebody write that down.', emotion: 'tired' } },
      ),
      stage('cabin', { mood: 'night', ambience: 'cabin_quiet', music: 'warmth', view: 'wide_back', cast: {
        elena: { mark: 'galley', pose: 'phone', emotion: 'tired' }, daniel: { mark: 'aisle_front', pose: 'lean', emotion: 'tired' }, walter: { mark: 'seat_3a', emotion: 'warm' },
        adrian: 'seat_3c', maya: { mark: 'seat_7c', emotion: 'tired' }, victor: 'seat_7d', claire: { mark: 'seat_14c', emotion: 'tired' }, ethan: { mark: 'seat_14d', pose: 'sleep' },
        sofia: { mark: 'seat_19c', pose: 'sleep' }, marcus: { mark: 'rear_galley', pose: 'crouch' }, noah: { mark: 'aisle_back', pose: 'radio' } } }),
      place('amara', 'seat_22c', { pose: 'sleep' }),
      say('elena', 'Ladies and gentlemen, this is Elena. Tonight I have nothing to tell you.', { emotion: 'tired', shot: { on: 'elena', size: 'medium', move: 'push' } }),
      say('elena', 'I just wanted to say that once.', { emotion: 'warm' }),
      think('One person laughs. Then the whole plane, for no reason at all.'),
      ...rest(
        [think('I sleep for four hours. When I wake up, somebody\'s coat is over me, and my head is almost clear.')],
        [think('It goes on for a long time, that laugh. When it stops, people look a little surprised at themselves.')],
      ),
      when(is('faction', 'adrian'), [say('maya', 'Daniel has not looked at you since Ironhaven. He is very careful about it.', { emotion: 'suspicious' })],
        [when(is('faction', 'daniel'), [say('maya', 'Look at the seats. Adrian\'s people moved to the back. They stop talking when you pass.', { emotion: 'suspicious' })],
          [say('maya', 'Look at the seats. Daniel\'s people in front, Adrian\'s behind. And you, in the middle.', { emotion: 'suspicious' })])]),
      think('Seat 19A is empty. Someone has folded Tessa\'s blanket.'),
      explore({
        id: 'c5_cabin', objective: 'Four quiet hours. You cannot sit with everyone.', from: 'your_seat', leave: 'Close your eyes until midnight', actions: 4,
        spots: [
          spot('bag_19a', 'Tessa\'s bag', [
            when(is('tessa_reason', 'sold'), [think('Her warm coat is still here. Her shoes too. Nobody leaves without shoes.')], [think('Her coat is gone. Her shoes are gone. She had time to pack.')]),
            when(not(knows('tessa_chart')), [think('And under the lining, a hospital band. "Sun exposure, nine minutes. Keep under watch."'), fx(evid('tessa_chart'))], [think('I put the hospital band back where she hid it.')]),
          ]),
        ],
        talks: [
          talk('daniel', [
            say('daniel', 'There was a bus in a river. Eleven years ago. My second month on the job.', { emotion: 'tired', shot: { on: 'daniel', size: 'medium' } }),
            say('daniel', 'Two boys. One was screaming. One was quiet. I had time for one.', { emotion: 'tired' }),
            say('daniel', 'I took the one who was screaming.', { emotion: 'sad', shot: { on: 'daniel', size: 'close', move: 'push' } }),
            say('daniel', 'The quiet one was called Sam. He was quiet because he was dying.', { emotion: 'sad' }),
            when(any(is('trapped_fate', 'refused'), is('trapped_fate', 'waited')), [say('daniel', 'At Calder you told me to wait. Maybe you were right. I still hear the knocking.', { emotion: 'cold' })],
              [when(has('daniel_burned'), [say('daniel', 'My hands hurt. I would do it again tomorrow. That is the problem.', { emotion: 'pain' })])]),
            choose({ id: 'c5_daniel_sam', prompt: 'He has not told many people this.', options: [
              opt('hands', '"You had two hands and one minute."', { fx: [rel('daniel', { trust: 7 })], steps: [say('daniel', 'That is what they wrote in the report.', { emotion: 'tired' })] }),
              opt('us', '"You go first every time. One day we will pay for Sam."', { fx: [rel('daniel', { respect: 9, resentment: 3 })], steps: [say('daniel', 'Nobody has said that to me before.', { emotion: 'shock' }), say('daniel', 'You are not wrong.', { emotion: 'sad' })] }),
            ] }),
          ]),
          talk('maya', [
            say('maya', 'My sister Luz sends me a photo of her breakfast. Every morning, for six years.', { emotion: 'warm', shot: { on: 'maya', size: 'medium' } }),
            say('maya', 'Always burned toast. It is a joke. I do not remember the joke any more.', { emotion: 'sad' }),
            say('maya', 'The last one came nine days ago.', { emotion: 'sad', shot: { on: 'maya', size: 'close' } }),
            when(not(knows('maya_photo')), [
              say('maya', 'This is the only one with her face. A field station, two years ago. I do not know the man.', { pose: 'reach' }),
              think('I do. He is younger, but it is Walter. He is four rows in front of us.'), fx(evid('maya_photo')),
              choose({ id: 'c5_photo', prompt: 'Maya is watching your face.', options: [
                opt('tell', '"That man is Walter."', { fx: [inc('shared_evidence'), set('c5_maya_knows'), rel('maya', { trust: 10 })], steps: [say('maya', 'Do not turn your head.', { emotion: 'shock', whisper: true, shot: { on: 'maya', size: 'extreme' } }), say('maya', 'Let him sleep. Tomorrow he will tell me about my sister.', { emotion: 'cold' })] }),
                opt('hide', '"I don\'t know him either."', { tag: 'lie', cost: 'She asks questions for a living.', fx: [inc('hid_evidence'), rel('maya', { trust: -5 })], steps: [say('maya', 'You looked at him for a long time.', { emotion: 'suspicious' })] }),
              ] }),
            ], [say('maya', 'I look at her photo every night. If she is alive, she is angry with me. I hope she is angry.', { emotion: 'sad' })]),
          ]),
          talk('claire', [
            say('claire', 'I was twenty-one when Mum died. He was ten.', { emotion: 'tired', shot: { on: 'claire', size: 'medium' } }),
            say('claire', 'I learned to cook from the back of a rice packet.', { emotion: 'warm' }),
            say('claire', 'I am so tired. And I am afraid of the day he stops needing me.', { emotion: 'sad', shot: { on: 'claire', size: 'close', move: 'push' } }),
            when(not(any(promised('claire_ethan'), promised('claire_ethan', 'broken'), promised('claire_ethan', 'kept'))), [
              say('claire', 'If there is a moment when I cannot reach him. Will you?', { emotion: 'worried', to: 'you' }),
              choose({ id: 'c5_claire_ask', prompt: 'She means it as a small question. It is not small.', options: [
                opt('yes', '"I will. I promise."', { tag: 'promise', fx: [promise('claire_ethan'), rel('claire', { trust: 12 })], steps: [say('claire', 'Okay. Then I might sleep.', { emotion: 'relieved' })] }),
                opt('no', '"I can\'t promise that. Nobody can."', { fx: [rel('claire', { respect: 10, trust: 2 })], steps: [say('claire', 'No. But thank you for not lying.', { emotion: 'sad' })] }),
              ] }),
            ], [say('claire', 'You promised me you would look after him. I still count on it. Every hour.', { emotion: 'worried', to: 'you' })]),
          ]),
          talk('adrian', [
            say('adrian', 'A question. You have food for five people.', { emotion: 'neutral', shot: { on: 'adrian', size: 'medium' } }),
            say('adrian', 'Outside are five strangers. Beside you are four people you know. Who eats?', { emotion: 'neutral' }),
            choose({ id: 'c5_five', prompt: 'He is not smiling. He wants to know.', options: [
              opt('strangers', '"The five. Five is more than four."', { fx: [rel('adrian', { respect: 5 })], steps: [say('adrian', 'You would say that to your four friends. While they watched. I will remember it.', { emotion: 'suspicious' })] }),
              opt('known', '"The four. I know their names."', { fx: [rel('adrian', { trust: 8 })], steps: [say('adrian', 'Good. Then we are the same, you and I. It took one sentence.', { emotion: 'warm' })] }),
              opt('paid', '"You bought your seat. You don\'t get to ask."', { if: knows('adrian_messages'), tag: 'evidence', fx: [rel('adrian', { resentment: 6, respect: 6 })], steps: [say('adrian', 'I paid so that somebody would choose me. One day you will want that too.', { emotion: 'cold' })] }),
            ] }),
          ]),
          talk('marcus', [
            say('marcus', 'Wedges. From an old crate. Never sleep in an old building without wedges.', { emotion: 'neutral', shot: { on: 'marcus', size: 'medium' } }),
            say('marcus', 'Two of them, face to face. Hit them together and they can lift a house.', { emotion: 'neutral' }),
            when(has('marcus_past'), [say('marcus', 'You know what I signed. So you know why I check.', { emotion: 'sad' })], [say('marcus', 'Why do I check? Because one time I did not.', { emotion: 'sad' })]),
            think('I cut four with him. He gives me two and tells me to keep them in my pocket.'),
          ], { fx: [set('c5_wedges'), rel('marcus', { trust: 12, respect: 5 })] }),
          talk('victor', [
            say('victor', 'Soon a radio will tell us that somewhere is safe.', { emotion: 'neutral', shot: { on: 'victor', size: 'medium' } }),
            say('victor', 'When it does, ask who pays for the lights.', { emotion: 'cold' }),
            choose({ id: 'c5_victor_warn', prompt: 'It sounds like a warning. It also sounds like a man who trusts nobody.', options: [
              opt('ask', '"What do you know, Victor?"', { fx: [rel('victor', { trust: 9 })], steps: [say('victor', 'That lights are expensive. And that you listen. Few people do.', { emotion: 'neutral' })] }),
              opt('stop', '"Please. These people need hope, not riddles."', { fx: [set('victor_ignored'), rel('victor', { trust: -8 }), rel('elena', { trust: 3 })], steps: [say('victor', 'As you like.', { emotion: 'cold' })] }),
            ] }),
          ]),
          talk('walter', [
            say('walter', 'My telephone says "no service". It has been very firm about it.', { emotion: 'warm', shot: { on: 'walter', size: 'medium' } }),
            say('walter', 'I call my daughter every evening at six. She does not answer. I call anyway.', { emotion: 'sad' }),
            when(has('ethan_tied'), [say('walter', 'That boy they tied up. He brought me water with his hands still red. Remember that about him.', { emotion: 'warm' })],
              [say('walter', 'When you are old, you want to be shouted at by the right person.', { emotion: 'warm' })]),
          ]),
        ],
      }),
      sfx('switch'), music('warmth'),
      act('claire', { mark: 'aisle_mid', pose: 'carry', emotion: 'warm' }),
      cut(
        { shot: { view: 'overhead', move: 'static' }, dur: 2.6, sfx: 'seatbelt_ding' },
        { shot: { on: 'claire', size: 'medium', move: 'push' }, dur: 4.4, sub: { who: 'claire', text: 'It is one minute after midnight. You are old.', emotion: 'warm' } },
        { shot: { on: 'ethan', size: 'close', move: 'static' }, dur: 4.6, acts: [act('ethan', { pose: 'sit', emotion: 'shock' })], sub: { who: 'ethan', text: 'Is that a bread roll with a match in it?', emotion: 'suspicious' } },
        { shot: { view: 'wide_front', move: 'crane_up' }, dur: 4.6, sfx: 'crowd_murmur', sub: { who: 'crowd', text: 'Happy birthday to you... Happy birthday to you...', emotion: 'warm' } },
      ),
      think('Thirty people sing in a whisper. In row eleven, Peter sings louder. Joan tells him to stop.'),
      when(has('ethan_tied'),
        [say('ethan', 'Last year I got socks. This year I got cable ties.', { emotion: 'cold', shot: { on: 'ethan', size: 'medium' } }), act('daniel', { mark: 'aisle_mid', pose: 'reach' }),
          say('daniel', 'Here.', { emotion: 'worried' }), say('ethan', 'Your watch? Is this a "sorry"?', { emotion: 'suspicious' }), say('daniel', 'It is a watch.', { emotion: 'tired' })],
        [say('ethan', 'Last year I got socks.', { emotion: 'warm' }), act('daniel', { mark: 'aisle_mid', pose: 'reach' }),
          say('daniel', 'Here. It works under water.', { emotion: 'warm' }), say('ethan', 'You are giving me your watch? Are we dying?', { emotion: 'suspicious' }), say('daniel', 'It is a watch, Ethan.', { emotion: 'tired' })]),
      say('noah', 'I am a Bennett too. Do I get bread?', { emotion: 'warm' }), say('ethan', 'No relation.', { emotion: 'warm' }),
      choose({ id: 'c5_gift', prompt: 'You have almost nothing to give him.', options: [
        opt('food', 'Give him your food for tomorrow.', { cost: 'You will feel it tomorrow.', fx: [hp(-6), rel('ethan', { trust: 9 }), rel('claire', { trust: 4 })], steps: [say('ethan', 'You are serious? No. Half. We split it.', { emotion: 'warm' })] }),
        opt('wrong', '"I was wrong about you."', { if: any(is('ethan_case', 'searched'), is('ethan_case', 'daniel'), is('ethan_case', 'quiet')), fx: [rel('ethan', { trust: 14, resentment: -10 })], steps: [say('ethan', 'Say it again. Slower.', { emotion: 'suspicious' }), say('ethan', 'Okay. That is better than socks.', { emotion: 'warm' })] }),
        opt('sing', 'Sing louder than Peter.', { fx: [morale(5), rel('ethan', { trust: 4 })], steps: [say('ethan', 'Please stop. Please. I am begging you.', { emotion: 'warm' })] }),
      ] }),
      say('ethan', 'Best one so far. Do not tell her I said that.', { emotion: 'warm', whisper: true, to: 'you', shot: { on: 'ethan', size: 'close', move: 'push' } }),
      goto('c5_quay'),
    ]),

    // ================================================================ 2
    scene('c5_quay', 'Three rules', [
      stage('flightdeck', { mood: 'night', ambience: 'flightdeck', music: 'unease', view: 'windscreen', cast: { halloran: { mark: 'left_seat', emotion: 'tired' }, priya: { mark: 'right_seat', emotion: 'worried' } } }),
      when(has('c5_fumes'), [
        mood('alert'), sfx('alarm_cockpit'), say('priya', 'Both tanks are empty. We are a very big glider now.', { emotion: 'afraid' }), say('halloran', 'Then glide. Everyone, heads down!', { emotion: 'cold' }),
        sfx('engine_fail'), shake(0.9), fx(hp(-12), morale(-8), inc('crew_tired')), think('No engines. Only wind. I hear someone praying, and it is me.'),
      ], [
        say('priya', 'Short runway. Then grass. Then the sea.', { emotion: 'worried' }), say('halloran', 'Let us not visit the sea.', { emotion: 'neutral' }),
      ]),
      stage('apron', { mood: 'fog', ambience: 'tarmac_wind', view: 'landing' }),
      cut(
        { shot: { view: 'landing', move: 'handheld' }, dur: 3.4, sfx: 'touchdown', shake: 0.5 },
        { shot: { view: 'wide', move: 'pan_left' }, dur: 3.6, sfx: 'wind_gust' },
      ),
      stage('oran_quay', { mood: 'fog', ambience: 'sea_night', music: 'mystery', view: 'wide', cast: {
        miriam: { mark: 'steps', pose: 'point', emotion: 'cold' }, daniel: { mark: 'quay_edge', emotion: 'worried' }, maya: 'nets', elena: { mark: 'bench', pose: 'stand' }, adrian: 'boat', sofia: 'quay_edge', noah: 'nets' } }),
      fx(objective('c5_shelter', 'Find shelter in Port Saint Oran before sunrise')),
      think('A fishing town. Forty houses. Not one light.'),
      sfx('whistle'),
      say('miriam', 'Stop there. Hands where my lamp can see them.', { emotion: 'cold', shot: { on: 'miriam', size: 'medium', angle: 'low' } }),
      say('daniel', 'We need a roof before sunrise. We have hurt people.', { emotion: 'worried', pose: 'hands_up' }),
      say('miriam', 'I have a roof. I also have rules. You hear them before you smell the soup.', { emotion: 'cold' }),
      say('miriam', 'One. Your bags go on my table. Two. You tell me everything that is wrong with your body.', { emotion: 'neutral' }),
      say('miriam', 'Three. When I say "down", you go down. You do not ask why.', { emotion: 'neutral' }),
      say('sofia', 'I am a doctor. Why do you need to know about their bodies?', { emotion: 'suspicious' }),
      say('miriam', 'On the second day, a man came. He forgot to tell me that he walked in his sleep.', { emotion: 'tired', shot: { on: 'miriam', size: 'close', move: 'push' } }),
      say('miriam', 'At noon he got up and opened a door. I lost three.', { emotion: 'sad' }), sfx('wave'),
      say('adrian', 'If our medicine goes on her table, it is her medicine.', { emotion: 'suspicious', whisper: true }),
      say('elena', 'I would ask the same thing in my cabin.', { emotion: 'worried', whisper: true }),
      choose({
        id: 'c5_rules', prompt: 'Miriam holds the lamp up to your face. She has all night. You do not.', major: true,
        stakes: ['Sunrise is in five hours.', 'Your food, your medicine and the radio would be in her hands.', 'She only protects people who follow her rules.'],
        options: [
          opt('accept', 'Put everything on her table. Answer everything.', {
            cost: 'You lose control of your supplies.',
            fx: [set('oran_rules', 'accepted'), res('medicine', -1), res('food', -1), rel('elena', { trust: 5 }), rel('sofia', { respect: 4 }), rel('adrian', { respect: -5 })],
            steps: [say('noah', 'Even the radio? Okay. Okay, even the radio.', { emotion: 'worried' }), say('miriam', 'And you? What is wrong with you?', { emotion: 'neutral', to: 'you' }), you('I don\'t sleep.'), say('miriam', 'That is not an illness any more. Come in.', { emotion: 'warm' })],
          }),
          opt('lie', 'Agree. But hide the medicine and the radio first.', {
            tag: 'lie', cost: 'If she finds them, all of us are liars.',
            fx: [set('oran_rules', 'lied'), rel('adrian', { respect: 5 }), rel('elena', { trust: -4 })],
            steps: [say('maya', 'It is in my camera bag. Do not look at my camera bag.', { emotion: 'worried', whisper: true }), say('miriam', 'Is this everything?', { emotion: 'suspicious' }), you('Everything.'), say('miriam', 'Good. Then we have no problem.', { emotion: 'neutral', shot: { on: 'miriam', size: 'extreme' } })],
          }),
          opt('refuse', 'Keep your things. Ask only for a floor to sleep on.', {
            cost: 'If something goes wrong, she counts her own people first.',
            fx: [set('oran_rules', 'refused'), rel('adrian', { trust: 4 }), rel('sofia', { trust: -3 })],
            steps: [say('miriam', 'Then you sleep by the door. It is cold there, and the wall is thin.', { emotion: 'cold' }), say('miriam', 'If something happens, I count my people first. You heard me say it.', { emotion: 'cold', to: 'you' })],
          }),
        ],
      }),
      goto('c5_hotel'),
    ]),

    // ================================================================ 3
    scene('c5_hotel', 'Nineteen A', [
      fx(status('tessa', 'nearby', 'Found alive at Port Saint Oran.'), done('c5_shelter')),
      stage('oran_hotel', { mood: 'lamplight', ambience: 'hotel_fire', music: 'none', view: 'wide', cast: {
        miriam: 'front_desk', daniel: { mark: 'door', emotion: 'tired' }, maya: 'window', adrian: { mark: 'corner', emotion: 'neutral' }, sofia: 'table_b', ethan: { mark: 'table_a', emotion: 'tired' }, claire: { mark: 'fireplace', emotion: 'tired' } } }),
      cut(
        { shot: { view: 'drawings', move: 'pan_right' }, dur: 4, sfx: 'door_heavy' },
        { shot: { view: 'fireplace', move: 'push' }, dur: 4, sub: { who: 'miriam', text: 'Shoes off. The children are asleep.', emotion: 'neutral' } },
        { shot: { view: 'stairs', move: 'static' }, dur: 3, sfx: 'glass_break', acts: [act('tessa', { mark: 'stairs', pose: 'carry', emotion: 'shock' })] },
        { shot: { on: 'ethan', size: 'close', move: 'push' }, dur: 2.4, sub: { who: 'ethan', text: 'Tessa?', emotion: 'shock' } },
        { shot: { on: 'tessa', size: 'close', move: 'static' }, dur: 4, music: 'unease', sub: { who: 'tessa', text: 'Hi. You all look terrible.', emotion: 'afraid' } },
      ),
      when(is('tessa_reason', 'sold'), [
        say('tessa', 'Two men put me in a truck. It smelled of fish. They had my name on a paper.', { emotion: 'cold', shot: { on: 'tessa', size: 'medium' } }),
        say('tessa', 'We were late. The driver got out at sunrise to open the gate. He did not get back in.', { emotion: 'sad' }),
        when(has('dace_ally'), [say('tessa', 'That boy Dace put a bottle of water in with me. He would not look at my face.', { emotion: 'sad' })]),
        say('tessa', 'So. Who wants to tell me how they had my name?', { emotion: 'angry' }),
        when(is('adrian_deal', 'exposed'), [say('daniel', 'It was Adrian. We all know it was Adrian.', { emotion: 'angry' }), say('tessa', 'You all know. And he is standing by the fire.', { emotion: 'cold', shot: { two: ['tessa', 'adrian'] } })],
          [when(is('adrian_deal', 'unaware'), [say('adrian', 'Miss Quill, there was confusion at the gate.', { emotion: 'neutral' }), say('tessa', 'They had a photograph. That is not confusion.', { emotion: 'angry' })],
            [think('Adrian does not look at me. He is very careful not to look at me.'), say('tessa', 'You are doing something strange with your face, {name}.', { emotion: 'suspicious', to: 'you', shot: { on: 'tessa', size: 'close' } })])]),
      ], [
        say('tessa', 'I told them that you left me there.', { emotion: 'afraid', shot: { on: 'tessa', size: 'medium' } }),
        say('daniel', 'We waited. Twenty minutes, with the engines running. We shouted your name.', { emotion: 'angry' }),
        say('tessa', 'I heard you. I was in the ditch, forty metres away.', { emotion: 'sad' }),
        say('tessa', 'Somebody was asking about seat 19A. So I got into a fish truck. I ran. Okay? I ran.', { emotion: 'afraid' }),
      ]),
      when(promised('tessa_secret'), [say('tessa', 'Did you tell them? About the hospital?', { emotion: 'worried', whisper: true, to: 'you' }), you('No.', { whisper: true }), say('tessa', 'Miriam made me say it. She did not even blink.', { emotion: 'relieved', whisper: true })]),
      choose({
        id: 'c5_tessa_say', prompt: 'She is asking the whole room. She is looking at you.', major: true,
        stakes: ['Forty people are listening.', 'She will decide tonight if she ever sits with us again.'],
        options: [
          opt('truth', '"I knew about Adrian\'s deal. I said nothing."', {
            if: all(is('tessa_reason', 'sold'), any(is('adrian_deal', 'secret'), is('adrian_deal', 'pretend'), is('adrian_deal', 'leveraged'))), tag: 'trust', cost: 'Everyone in this room will hear it.',
            fx: [set('c5_tessa_friend'), rel('daniel', { trust: -8, respect: 6 }), rel('maya', { trust: 6 }), rel('adrian', { trust: -12, resentment: 10 }), inc('shared_evidence')],
            steps: [say('daniel', 'You knew.', { emotion: 'shock', shot: { on: 'daniel', size: 'close' } }), say('tessa', 'Thank you. I hate it. But thank you.', { emotion: 'sad' }), say('adrian', 'One person, for fuel for thirty. Tell me your price, and we can compare.', { emotion: 'cold' })],
          }),
          opt('sorry', '"We should have looked longer. I am sorry."', {
            cost: 'If you know more than that, she will hear what is missing.',
            steps: [when(all(is('tessa_reason', 'sold'), any(is('adrian_deal', 'secret'), is('adrian_deal', 'pretend'), is('adrian_deal', 'leveraged'))),
              [say('tessa', 'That is a nice thing to say.', { emotion: 'cold' }), think('She looks at Adrian when she says it. She knows there is more. So do I.')],
              [say('tessa', 'Okay. That is... Okay. Nobody else has said it.', { emotion: 'sad' }), fx(set('c5_tessa_friend'))]), fx(rel('daniel', { trust: 3 }))],
          }),
          opt('point', '"Ask Adrian what he sold you for."', {
            if: all(is('tessa_reason', 'sold'), any(knows('adrian_messages'), is('adrian_deal', 'exposed'))), tag: 'evidence', cost: 'He will not forget who said it.',
            fx: [set('c5_tessa_friend'), inc('adrian_power', -1), rel('adrian', { resentment: 16, trust: -14 }), rel('daniel', { trust: 5 })],
            steps: [say('adrian', 'Four hours of fuel. You flew here on it. All of you.', { emotion: 'cold', shot: { on: 'adrian', size: 'close', move: 'push' } }), think('Nobody hits him. People just move their chairs away.')],
          }),
          opt('cold', '"We had thirty other people. We had to go."', {
            cost: 'It is true. It is also what everyone says.', fx: [rel('adrian', { respect: 6 }), rel('ethan', { trust: -6 })],
            steps: [say('tessa', 'Right. Thirty is more than one. I can count.', { emotion: 'cold' }), say('ethan', 'She was in seat 19A. She had a name.', { emotion: 'angry' })],
          }),
        ],
      }),
      act('tessa', { mark: 'table_a', pose: 'kneel', emotion: 'tired' }), think('She picks up the broken plates. Ethan goes to help her. He does not ask.'),
      goto('c5_supper'),
    ]),

    // ================================================================ 4
    scene('c5_supper', 'One pot of soup', [
      stage('oran_hotel', { mood: 'lamplight', ambience: 'hotel_fire', music: 'warmth', view: 'table', cast: {
        miriam: { mark: 'fireplace', pose: 'stand', emotion: 'tired' }, lila: { mark: 'table_a', pose: 'write', emotion: 'neutral' }, tessa: { mark: 'stairs', pose: 'sit', emotion: 'tired' }, walter: { mark: 'piano', pose: 'sit', emotion: 'warm' }, marcus: { mark: 'table_b', pose: 'lean', emotion: 'suspicious' },
        maya: 'window', claire: 'corner', sofia: 'corner', noah: 'front_desk', halloran: { mark: 'door', pose: 'lean', emotion: 'tired' } } }),
      say('miriam', 'You divide yours. I divide mine. Then nobody can hate only me.', { emotion: 'tired' }),
      say('miriam', 'There is rain in the barrels. Fill every bottle that you have. Rain is the only thing here that nobody counts.', { emotion: 'tired' }), fx(res('water', 3), res('food', 3)),
      ration('c5_ration', 4, 4, 'One pot of fish soup, some of your tins, and too many bowls. You hold the spoon.'),
      when(has('c5_ration.short_crew'), [fx(inc('crew_tired')), say('halloran', 'I have flown on less. Not well.', { emotion: 'tired' })]),
      when(is('c5_ration.worst', 'young'), [say('claire', 'The little ones said they were not hungry. They are seven. They are always hungry.', { emotion: 'cold' }), fx(rel('claire', { trust: -6 }))]),
      when(is('c5_ration.worst', 'hurt'), [say('sofia', 'You gave the hurt ones half a bowl. I need their blood to stay inside them. Think next time.', { emotion: 'angry' }), fx(rel('sofia', { trust: -6 }))]),
      explore({
        id: 'c5_lobby', objective: 'The hotel is warm and full of strangers. Look around before you sleep.', from: 'door', leave: 'Stop and sit down', actions: 4,
        spots: [
          spot('guest_book', 'The guest book', [
            think('Eleven months ago. Nine rooms for three weeks, paid in cash. Reason for the visit: "Light."'),
            think('Eight of them signed. The last one drew a black half circle.'), fx(set('c5_saw_book')),
          ]),
          spot('beam', 'The big ceiling beam', [
            think('White dust on the floor under it. The dust was swept this morning. I can see the broom marks.'),
            think('It is back.'),
          ]),
          spot('medicine_cabinet', 'The medicine cabinet', [
            think('One box of antibiotics behind the glass. Beside it, a clean square in the old dust.'),
            think('A second box stood there. Not long ago.'), fx(set('c5_saw_cabinet')),
          ]),
          spot('coat_rack', 'Eleven coats on the wall', [
            think('Miriam has pinned a name on every coat. These are the people who did not come back.'),
            think('There is a good battery in one pocket. I take it. I say sorry to the coat.'), fx(res('battery', 1)),
          ]),
        ],
        talks: [
          talk('lila', [
            say('lila', 'This is your plane. This is you. This is the man who got out at the back.', { emotion: 'warm', shot: { on: 'lila', size: 'medium', angle: 'high' } }),
            you('Nobody got out at the back.'),
            say('lila', 'He did. He ran to the lighthouse. I waved. He put his finger on his mouth.', { emotion: 'neutral' }), sfx('cough'),
            say('lila', 'I am not supposed to cough near guests.', { emotion: 'worried' }), fx(evid('lila_drawing'), set('c5_saw_drawing')),
          ]),
          talk('walter', [
            sfx('piano_note'), say('walter', 'My daughter practised this one. Every day, for a whole winter.', { emotion: 'warm', shot: { on: 'walter', size: 'medium' } }),
            say('walter', 'She always stopped at the same place. Here.', { emotion: 'sad' }), sfx('piano_note'),
            think('His hands stop above the keys. The song hangs there without an end.'),
            say('walter', 'I never heard the rest. I was always leaving for work.', { emotion: 'sad' }), fx(set('heard_song'), morale(3)),
          ], { label: 'Listen to Walter at the piano' }),
          talk('miriam', [
            you('Your granddaughter is coughing.'), say('miriam', 'She has a cold.', { emotion: 'neutral', shot: { on: 'miriam', size: 'medium' } }),
            you('It sounds deeper than a cold.'), say('miriam', 'She has a cold.', { emotion: 'cold', shot: { on: 'miriam', size: 'extreme' } }),
            think('She answers too fast. Then she looks at the medicine cabinet.'), fx(set('c5_cold')),
          ]),
        ],
      }),
      say('marcus', 'That beam is talking. I need somebody to hold the lamp.', { emotion: 'worried', shot: { on: 'marcus', size: 'medium' } }),
      say('walter', 'There is a telephone box on the quay. An old one, with a wire. I would like some company.', { emotion: 'worried' }),
      say('noah', 'And there is somebody awake in the lighthouse. The light just blinked.', { emotion: 'suspicious' }),
      choose({
        id: 'c5_night', prompt: 'One hour of dark is left. Three people need you. You can go with one.', major: true,
        stakes: ['Marcus does not trust the roof over forty sleeping people.', 'Walter wants to say something to his daughter.', 'Somebody came here on our plane, and hid.'],
        options: [
          opt('roof', 'Hold the lamp for Marcus.', { cost: 'Walter will make his call alone.', goto: 'c5_roof' }),
          opt('phone', 'Walk with Walter to the telephone.', { cost: 'If the roof is bad, you will not have seen it.', goto: 'c5_phone' }),
          opt('light', 'Go to the lighthouse with Maya.', { need: has('c5_saw_drawing'), lockedText: 'A child in this room could tell you why this matters.', goto: 'c5_lighthouse' }),
        ],
      }),
    ]),

    // ================================================================ 5a
    scene('c5_roof', 'Like bread', [
      stage('oran_hotel', { mood: 'lamplight', ambience: 'hotel_fire', music: 'unease', view: 'wide', cast: { marcus: { mark: 'table_a', pose: 'reach', emotion: 'worried' }, miriam: { mark: 'stairs', emotion: 'cold' } } }),
      say('marcus', 'See where it goes into the wall? Salt water got in. Put your thumb there.', { emotion: 'worried', shot: { on: 'marcus', size: 'medium', angle: 'low' } }),
      think('My thumb goes into the wood. It is like bread.'),
      say('marcus', 'It holds because nobody has told it to fall.', { emotion: 'cold', shot: { on: 'marcus', size: 'close' } }),
      say('miriam', 'Leave my ceiling alone. It has been there for ninety years.', { emotion: 'cold' }), say('marcus', 'Yes, ma\'am. That is what worries me.', { emotion: 'neutral' }),
      when(not(has('marcus_past')), [say('marcus', 'I signed a paper once. It said a building was safe. I had not looked. Two men died.', { emotion: 'sad' }), fx(set('marcus_past'))], [say('marcus', 'Kovacs and Prado. I say their names when I look at a beam. It keeps me honest.', { emotion: 'sad' })]),
      say('marcus', 'A post. A flat board under it, so the floor does not break. Then two wedges. Hold it straight.', { emotion: 'neutral' }),
      task({ kind: 'steady', id: 'c5_post', title: 'The post', brief: 'Hold the post perfectly still while Marcus taps in the wedges. Quietly.', level: 2, seconds: 20 },
        [say('marcus', 'There. That buys us an hour, one day. It does not sound like much. It is.', { emotion: 'relieved' }), fx(set('c5_post_ready'), rel('marcus', { trust: 10, respect: 6 }))],
        [sfx('metal_creak'), say('marcus', 'Stop. Stop. It moved. If I hit it again, I will wake it up.', { emotion: 'afraid' }), fx(rel('marcus', { trust: 5 }))]),
      say('marcus', 'Joan and Peter are asleep right under it. And six others.', { emotion: 'worried' }),
      choose({ id: 'c5_move', prompt: 'It may fall today. It may stand for ten more years.', options: [
        opt('wake', 'Wake them. Move every bed to the far wall.', { cost: 'Everyone is exhausted. Miriam will be furious.', fx: [set('c5_moved'), morale(-5), rel('marcus', { trust: 6 })], steps: [say('miriam', 'You frighten children for a little dust.', { emotion: 'angry' }), think('It takes until dawn. Peter carries both pillows. Nobody thanks us.')] }),
        opt('sleep', 'Let them sleep. Marcus and I will watch it in turns.', { cost: 'If it goes, it goes in one second.', fx: [morale(3)], steps: [say('marcus', 'I take the first watch. I will not close my eyes.', { emotion: 'tired' }), think('He does not. I do.')] }),
      ] }),
      goto('c5_beam'),
    ]),

    // ================================================================ 5b
    scene('c5_phone', 'After the tone', [
      stage('oran_quay', { mood: 'night', ambience: 'sea_night', music: 'none', view: 'bench', cast: { walter: { mark: 'bench', pose: 'sit', emotion: 'worried' } } }),
      say('walter', 'It still has a dial. I have not used one of these since she was small.', { emotion: 'warm', shot: { on: 'walter', size: 'medium' } }),
      say('walter', 'I can hear the sea in the line. Would you try? My hands are not good tonight.', { emotion: 'worried' }),
      task({ kind: 'radio', id: 'c5_line', title: 'A line under the sea', brief: 'The old line is full of noise. Find the one clean sound.', level: 2, seconds: 30, message: 'This is Iris. Leave a message. Dad, if it is you: not at dinner time.' },
        [
          act('walter', { mark: 'steps', pose: 'phone', emotion: 'sad' }), sfx('beep_ok'),
          say('walter', 'Iris. It is your father. I am by the sea. You would like it here.', { emotion: 'sad', shot: { on: 'walter', size: 'close', move: 'push' } }),
          say('walter', 'You were right to be angry. I said other people would choose who goes inside.', { emotion: 'sad' }),
          say('walter', 'I said it was only my job to make the door. That was a coward\'s sentence.', { emotion: 'sad', shot: { on: 'walter', size: 'extreme' } }),
          say('walter', 'I am coming to say it to your face. Eat something. Goodbye.', { emotion: 'warm' }), sfx('phone_ring', 0.3),
          you('What door, Walter?'), say('walter', 'An old quarrel. About a house.', { emotion: 'worried' }),
          think('He has never told me a lie. He just stops talking a little too early.'),
        ],
        [sfx('static_burst'), say('walter', 'Iris? It is your father. I am...', { emotion: 'desperate', pose: 'phone' }), sfx('tape_stop'), say('walter', 'Well. She will know the voice.', { emotion: 'sad' })]),
      say('walter', 'If I do not arrive. Would you tell her that I was on my way?', { emotion: 'worried', to: 'you' }),
      choose({ id: 'c5_walter_ask', prompt: 'He takes a letter from his coat. It is folded four times.', options: [
        opt('yes', 'Take the letter. "I promise."', { tag: 'promise', fx: [promise('walter_call'), item('walter_letter')], steps: [say('walter', 'It is only paper. But thank you for making it heavy.', { emotion: 'warm' })] }),
        opt('self', '"You will tell her yourself."', { steps: [say('walter', 'That is kind. It is also not a yes.', { emotion: 'sad' }), think('He puts the letter back in his coat, very slowly.')] }),
      ] }),
      goto('c5_beam'),
    ]),

    // ================================================================ 5c
    scene('c5_lighthouse', 'Seat 22C', [
      fx(status('jonah', 'nearby', 'Hid in our hold since Vesper. Found in the lighthouse.'), set('jonah_found')),
      stage('oran_quay', { mood: 'night', ambience: 'sea_night', music: 'mystery', view: 'lighthouse', cast: { maya: { mark: 'steps', emotion: 'suspicious' } } }),
      cut(
        { shot: { view: 'lighthouse', move: 'crane_up' }, dur: 4, sfx: 'wave' },
        { shot: { on: 'maya', size: 'close', move: 'static' }, dur: 4, sub: { who: 'maya', text: 'We know you are in there. A child drew you.', emotion: 'cold' } },
        { shot: { view: 'lighthouse', move: 'push' }, dur: 3, sfx: 'door_open', acts: [act('jonah', { mark: 'lighthouse', pose: 'hands_up', emotion: 'afraid' })] },
        { shot: { on: 'jonah', size: 'close', move: 'handheld' }, dur: 3.4, sub: { who: 'jonah', text: 'Please. Please do not shout.', emotion: 'afraid' } },
      ),
      when(is('jonah_bag', 'carried'), [say('jonah', 'You. You carried my bag at the airport. You did not even ask.', { emotion: 'shock' })],
        [when(is('jonah_bag', 'reported'), [say('jonah', 'You. You pointed at me. They broke two of my fingers in that office.', { emotion: 'angry' })],
          [when(is('jonah_bag', 'asked'), [say('jonah', 'You. You asked me what was in the bag. Nobody ever asks.', { emotion: 'shock' })], [say('jonah', 'You. You would not touch my bag. That was smart.', { emotion: 'tired' })])])]),
      when(has('jonah_calder'), [say('jonah', 'And at Calder I helped you in the dark. So please, listen for one minute.', { emotion: 'desperate' })]),
      when(has('seat22c'), [say('maya', 'Seat 22C. Somebody tore your row out of the list.', { emotion: 'suspicious' }), say('jonah', 'I tore it. It is the only honest thing I did that day.', { emotion: 'sad' })]),
      say('jonah', 'I was a courier. They gave me seat numbers, not names. "Make sure that these people fly."', { emotion: 'tired', shot: { on: 'jonah', size: 'medium' } }),
      say('jonah', '3A. 19A. Nine others. They said that nobody would be hurt.', { emotion: 'sad' }),
      you('Who said it?'),
      say('jonah', 'A very polite man. He used my name in every sentence.', { emotion: 'afraid', shot: { on: 'jonah', size: 'close', move: 'push' } }),
      say('jonah', 'Take this. It opens their doors. I do not want to be a person who has it.', { emotion: 'tired', pose: 'reach' }), fx(item('jonah_badge')),
      choose({ id: 'c5_jonah', prompt: 'If you bring him back, he must sit beside the people he watched.', options: [
        opt('bring', '"Come with us. Sit where everyone can see you."', { fx: [status('jonah', 'aboard'), souls(1), inc('shared_evidence'), rel('maya', { trust: 7 }), rel('daniel', { trust: -3 })], steps: [say('jonah', 'They will hate me.', { emotion: 'afraid' }), say('maya', 'Yes. Bring your shoes.', { emotion: 'neutral' })] }),
        opt('leave', '"Stay. I will say the lighthouse was empty."', { tag: 'lie', cost: 'Maya hears you decide to lie.', fx: [inc('hid_evidence'), rel('maya', { trust: -9 })], steps: [say('jonah', 'Thank you. If you meet the polite man, he will smile. Then he will count you.', { emotion: 'sad' }), say('maya', 'I will not lie for you. I will just not be asked.', { emotion: 'cold' }), exit('jonah'), fx(status('jonah', 'left', 'Stayed in the lighthouse at Saint Oran.'))] }),
      ] }),
      say('maya', 'There are drums of lamp oil in there. Priya says our engines can drink it.', { emotion: 'neutral' }),
      choose({ id: 'c5_lamp', prompt: 'Miriam has two boats at sea. They come home to this light.', options: [
        opt('take', 'Take the oil. We cannot stay on the ground.', { cost: 'The lighthouse goes dark tonight.', fx: [res('fuel', 1), set('c5_lamp_dark'), rel('maya', { trust: -3 })], steps: [sfx('power_down'), think('The big light turns once more over the water. Then it stops.')] }),
        opt('leave', 'Leave the light burning.', { cost: 'You leave fuel behind.', fx: [morale(4), rel('maya', { trust: 4 })], steps: [say('maya', 'Good. I did not want to film that.', { emotion: 'tired' })] }),
      ] }),
      goto('c5_beam'),
    ]),

    // ================================================================ 6
    scene('c5_beam', 'Twelve dry places', [
      stage('oran_hotel', { mood: 'storm', ambience: 'storm_indoors', music: 'none', view: 'wide', cast: {
        marcus: { mark: 'table_a', pose: 'sit', emotion: 'tired' }, daniel: { mark: 'door', pose: 'sleep' }, claire: { mark: 'corner', pose: 'sleep' }, ethan: { mark: 'corner', pose: 'sleep' }, walter: { mark: 'piano', pose: 'sleep' },
        elena: { mark: 'table_b', pose: 'sleep' }, sofia: { mark: 'table_b', pose: 'sleep' }, adrian: { mark: 'front_desk', pose: 'sleep' }, maya: { mark: 'window', pose: 'sleep' }, miriam: { mark: 'fireplace', pose: 'sit', emotion: 'tired' }, lila: { mark: 'fireplace', pose: 'sleep' }, tessa: { mark: 'stairs', pose: 'sleep' } } }),
      think('Sunrise. Miriam closes the last board. Forty people lie down in their clothes.'),
      say('lila', 'In this house we say good night in the morning. Everybody has to say it.', { emotion: 'warm', shot: { view: 'fireplace' } }),
      say('walter', 'Good night, Lila.', { emotion: 'warm' }),
      say('ethan', 'Good night, worst hotel in the world.', { emotion: 'tired' }),
      say('claire', 'Good night, Ethan. Shoes next to the bed.', { emotion: 'tired' }),
      say('elena', 'Good night, everyone. We will be landing in nine hours.', { emotion: 'warm' }),
      say('marcus', 'Good night, roof.', { emotion: 'suspicious' }),
      say('lila', 'You did not say it.', { emotion: 'worried', to: 'you' }), you('Good night.'), fx(hp(10)),
      sfx('wind_gust'), narr('14:05. The middle of the day. Outside, a storm is pulling at the roof.'),
      cut(
        { shot: { view: 'wide', move: 'static' }, dur: 4, sfx: 'wind_gust' },
        { shot: { view: 'table', move: 'push' }, dur: 3.4, sfx: 'metal_creak' },
        { shot: { on: 'marcus', size: 'extreme', move: 'static' }, dur: 2.6, sfx: 'rubble', acts: [act('marcus', { emotion: 'shock' })] },
        { shot: { on: 'marcus', size: 'medium', move: 'handheld' }, dur: 3, shake: 0.4, sub: { who: 'marcus', text: 'Up. Everybody up. UP!', emotion: 'desperate' }, acts: [act('marcus', { pose: 'point' })] },
        { shot: { view: 'wide', move: 'shake' }, dur: 3.4, sfx: 'collapse', shake: 1, flash: 'white', mood: 'collapse' },
        { shot: { view: 'wide', move: 'static' }, dur: 4.4, sfx: 'sun_hum' },
        { shot: { view: 'cellar', move: 'handheld' }, dur: 3, sfx: 'crowd_scream', music: 'tension' },
      ),
      when(has('c5_moved'), [think('A square of sun, as big as a car, where eight people slept yesterday. We moved the beds. We moved the beds.')],
        [fx(souls(-2), morale(-6)), think('A square of sun, as big as a car. Joan and Peter slept there. There is no sound from it at all.')]),
      act('daniel', { mark: 'cellar_door', pose: 'stand', emotion: 'worried' }), act('claire', { mark: 'corner', pose: 'crouch', emotion: 'afraid' }), act('ethan', { mark: 'corner', pose: 'crouch', emotion: 'afraid' }), act('walter', { mark: 'piano', pose: 'stand', emotion: 'worried' }),
      act('elena', { mark: 'stairs', pose: 'stand', emotion: 'afraid' }), act('sofia', { mark: 'table_b', pose: 'kneel', emotion: 'worried' }), act('adrian', { mark: 'front_desk', pose: 'stand', emotion: 'afraid' }), act('maya', { mark: 'stairs', pose: 'stand', emotion: 'afraid' }), act('miriam', { mark: 'cellar_door', pose: 'point', emotion: 'desperate' }), act('lila', { mark: 'cellar_door', pose: 'cower', emotion: 'afraid' }), act('tessa', { mark: 'stairs', pose: 'crouch', emotion: 'afraid' }),
      choose({ id: 'c5_first', prompt: 'Sofia is on the wrong side of the light. She is holding a man who cannot walk.', seconds: 10, onTimeout: 'stay', options: [
        opt('table', 'Push a table across the light. They can crawl under it.', { cost: 'Your hands will be in the sun.', fx: [hp(-8), exposure(8), rel('sofia', { trust: 9, loyalty: 6 })], steps: [sfx('sun_burn'), think('It feels like nothing. Then it feels like my hands belong to somebody else.'), say('sofia', 'Show me your hands. Later. Show me later!', { emotion: 'worried', pose: 'crouch' })] }),
        opt('cross', 'Run through the light to her.', { cost: 'It is six metres wide. Your coat is thin.', steps: [think('One metre. Two. At three I cannot feel my face. At four I do not know which way I was running.'), say('sofia', 'Go back! GO BACK!', { emotion: 'desperate' }), die('sun', 'Six metres of light was too much. Sofia had to watch.')] }),
        opt('stay', '"Stay there! Do not move!"', { fx: [rel('sofia', { trust: -3 }), morale(-3)], steps: [say('sofia', 'It IS moving! The light is moving!', { emotion: 'angry' }), think('She drags him across alone. When she lands beside me, the back of her neck is white.')] }),
      ] }),
      act('marcus', { mark: 'table_a', pose: 'carry', emotion: 'pain' }),
      say('marcus', 'The other half is coming too! I can hold it. Not for long.', { emotion: 'pain', shot: { on: 'marcus', size: 'medium', angle: 'low', move: 'handheld' } }),
      say('miriam', 'The cellar! But the tide is in. Half of it is under water.', { emotion: 'desperate' }),
      say('daniel', 'How many can stand in there?', { emotion: 'worried' }),
      when(is('oran_rules', 'refused'), [say('miriam', 'Twelve. And my people first. I told you that on the quay.', { emotion: 'cold' }), fx(res('medicine', -1), morale(-5)), think('Two of ours are pushed back up the steps. One of them falls into the light with both hands.')], [say('miriam', 'Twelve. Twelve dry places.', { emotion: 'desperate' })]),
      say('elena', 'There are twenty of us up here.', { emotion: 'afraid' }),
      say('marcus', 'The sun moves. That square will cross this room by four o\'clock.', { emotion: 'pain' }),
      say('sofia', 'The hurt go first. They cannot run away from a square of light.', { emotion: 'angry', shot: { on: 'sofia', size: 'medium', move: 'handheld' } }),
      say('claire', 'There are children in this room!', { emotion: 'desperate', shot: { on: 'claire', size: 'medium', move: 'handheld' } }),
      when(is('d.c5_five', 'strangers'), [say('adrian', 'Last night you fed the five strangers. So look at your friends, and do it.', { emotion: 'cold', shot: { on: 'adrian', size: 'close' } })],
        [when(is('d.c5_five', 'known'), [say('adrian', '"The four. I know their names." You said it last night. Say it now.', { emotion: 'cold', shot: { on: 'adrian', size: 'close' } })],
          [say('adrian', 'No pilots, no plane. No builder, no roof. Somebody has to say it.', { emotion: 'cold', shot: { on: 'adrian', size: 'close' } })])]),
      say('maya', 'You cannot decide this alone. Ask them!', { emotion: 'angry' }),
      say('marcus', 'Or give me ten minutes and that oak table.', { emotion: 'pain', to: 'you', shot: { on: 'marcus', size: 'close', move: 'push' } }),
      choose({
        id: 'c5_shelter_who', prompt: 'Twenty people. Twelve places. They have all stopped shouting. They are looking at you.', major: true,
        stakes: ['Eight people must hide up here from a moving square of sun.', 'Dark is three hours away.', 'Whoever you leave out will hear you say it.'],
        options: [
          opt('hurt', 'The hurt go down first.', {
            cost: 'Carrying them is slow. Marcus must hold the beam until the last one.',
            fx: [set('shelter_choice', 'hurt'), set('c5_risk', 'marcus'), rel('sofia', { trust: 9 }), rel('daniel', { trust: 7 }), rel('adrian', { trust: -7 })],
            steps: [say('sofia', 'You, take his legs. Slowly. Slowly!', { emotion: 'worried' }), say('marcus', 'Take your time.', { emotion: 'pain' }), think('He is joking. His arms are shaking.')], goto: 'c5_light',
          }),
          opt('young', 'The children, and one adult to hold them.', {
            cost: 'The old ones stay up here. Walter is seventy-one.',
            fx: [set('shelter_choice', 'young'), set('c5_risk', 'walter'), rel('claire', { trust: 12 }), rel('ethan', { trust: 4 }), rel('sofia', { trust: -5 })],
            steps: [say('claire', 'Hold hands. Look at the back in front of you. We are going to be so quiet.', { emotion: 'warm' }), say('walter', 'Quite right. I would have said the same.', { emotion: 'warm' }), say('sofia', 'I have a man with a broken leg. Tell him it is quite right.', { emotion: 'angry' })], goto: 'c5_light',
          }),
          opt('builders', 'The pilots, Noah, Marcus. People who can keep us alive.', {
            cost: 'Ethan can repair nothing. Claire will hear you say it.',
            fx: [set('shelter_choice', 'builders'), set('c5_risk', 'ethan'), rel('adrian', { trust: 9 }), rel('marcus', { respect: 5 }), rel('claire', { trust: -14, resentment: 14 }), rel('ethan', { resentment: 8 })],
            steps: [say('claire', 'Say his name. Say "Ethan", and then say "no".', { emotion: 'angry', shot: { on: 'claire', size: 'close', move: 'push' } }), say('ethan', 'It is fine. Claire, go with the kids. I will move the tables.', { emotion: 'afraid' }), say('claire', 'It is not fine!', { emotion: 'desperate' })], goto: 'c5_light',
          }),
          opt('vote', 'Hands up. Everyone votes. One minute.', {
            cost: 'People vote for faces, not for needs.',
            fx: [set('shelter_choice', 'vote'), rel('maya', { trust: 8 }), rel('daniel', { trust: -4 })],
            steps: [
              when(any(is('faction', 'adrian'), count('adrian_power', '>=', 3)), [
                say('maya', 'Pilots. Yes. Marcus. Yes. Noah. Yes. Ethan?', { emotion: 'worried' }), think('Adrian\'s people keep their hands down. Row after row, they look at the floor.'), say('ethan', 'Wow. Okay.', { emotion: 'shock' }), fx(set('c5_risk', 'ethan')),
              ], [
                say('maya', 'The children. Yes. The hurt. Yes. Walter. Yes. Ethan. Yes.', { emotion: 'worried' }), think('Hands go up and down. Every name in the room. No. Not every name.'), think('Nobody said Elena. She is already at the door, helping them down.'), fx(set('c5_risk', 'elena')),
              ]),
            ], goto: 'c5_light',
          }),
          opt('trusted', '"I choose. Listen for your name."', {
            cost: 'They will always remember if you did not say it.',
            fx: [set('shelter_choice', 'trusted'), inc('led_group'), rel('daniel', { respect: 6, fear: 6 }), rel('maya', { trust: -7, fear: 8 }), rel('claire', { fear: 8 }), rel('ethan', { fear: 6 })],
            steps: [think('I say eleven names. It takes less than a minute. My voice does not shake. That scares me.'), goto('c5_names')],
          }),
          opt('all', '"Nobody stays in the sun. Marcus, tell me what to do."', {
            need: all(trusts('marcus', 50), any(has('c5_wedges'), has('c5_post_ready'), holds('crowbar'), holds('cutting_torch'), resIs('parts', '>=', 1))),
            lockedText: 'Marcus would need tools or wedges, and a reason to trust you.', tag: 'trust', cost: 'If it fails, you and Marcus are under it.',
            fx: [set('shelter_choice', 'all'), rel('marcus', { trust: 10 }), rel('claire', { trust: 5 }), rel('adrian', { respect: 4 })], goto: 'c5_shore_up',
          }),
        ],
      }),
    ]),

    // ================================================================ 6b
    scene('c5_names', 'The last name', [
      say('daniel', 'That is eleven. One more.', { emotion: 'cold', shot: { on: 'daniel', size: 'medium' } }),
      choose({
        id: 'c5_last_place', prompt: 'One place. Claire, Ethan and Walter are still standing in front of you.', major: true,
        stakes: ['Claire will not leave Ethan.', 'Walter will not ask.', 'You have not said your own name either.'],
        options: [
          opt('ethan', '"Ethan."', { cost: 'Claire and an old man stay up here, in the light.', fx: [set('c5_risk', 'walter'), rel('claire', { trust: 10 })], steps: [say('claire', 'Thank you. Thank you. Go. GO, Ethan!', { emotion: 'relieved' }), say('walter', 'Quite right. I would have been cross with you.', { emotion: 'warm' })], goto: 'c5_light' }),
          opt('walter', '"Walter."', { cost: 'He is seventy-one. Ethan is not even twenty-five.', fx: [set('c5_risk', 'claire'), rel('claire', { resentment: 12 }), rel('ethan', { resentment: 8 })], steps: [say('walter', 'No. No, that is the wrong way round.', { emotion: 'shock' }), think('Daniel lifts him and carries him down. Claire pulls Ethan behind the iron desk.')], goto: 'c5_light' }),
          opt('claire', '"Claire."', { cost: 'You are asking her to leave the boy she raised.', fx: [set('c5_risk', 'claire'), rel('claire', { resentment: 8 }), rel('ethan', { trust: 5 })], steps: [say('claire', 'Then it is his place. I give it to him.', { emotion: 'cold' }), say('ethan', 'I am not going down there without you!', { emotion: 'angry' }), think('They fight about it until somebody else takes the place.')], goto: 'c5_light' }),
          opt('me', '"Me."', { cost: 'You will be safe. You will also have said it.', fx: [set('c5_risk', 'elena'), inc('selfish'), morale(-6), rel('daniel', { trust: -12, respect: -10 }), rel('maya', { trust: -10 }), rel('claire', { resentment: 14 })], steps: [think('Nobody shouts. I wish somebody would shout.'), say('elena', 'Of course. This way, please. Mind your head.', { emotion: 'cold', shot: { on: 'elena', size: 'close' } })], goto: 'c5_light' }),
        ],
      }),
    ]),

    // ================================================================ 6c
    scene('c5_shore_up', 'The oak table', [
      stage('oran_hotel', { mood: 'collapse', ambience: 'storm_indoors', music: 'chase', view: 'wide', cast: {
        marcus: { mark: 'table_a', pose: 'carry', emotion: 'pain' }, daniel: { mark: 'table_b', pose: 'carry', emotion: 'desperate' }, ethan: { mark: 'table_b', pose: 'carry', emotion: 'desperate' }, claire: { mark: 'cellar_door', emotion: 'afraid' }, elena: { mark: 'cellar_door', emotion: 'afraid' }, sofia: 'stairs', tessa: 'stairs', walter: 'cellar_door', adrian: 'front_desk', maya: 'stairs', lila: { mark: 'cellar_door', pose: 'cower' }, miriam: 'cellar_door' } }),
      say('marcus', 'Stand the table on its end. That is the post. Put a door flat under it.', { emotion: 'pain', shot: { on: 'marcus', size: 'medium', move: 'handheld' } }),
      say('ethan', 'What door?', { emotion: 'afraid' }), say('miriam', 'Mine. Break it.', { emotion: 'desperate' }), sfx('metal_bang'),
      say('marcus', 'I hit the wedges. You hold it straight. If I shout, let go and run.', { emotion: 'pain', to: 'you' }),
      when(has('c5_post_ready'), [
        think('The little post from last night is still standing. It is bent like a bow. It gave us the first minute.'),
        task({ kind: 'hold', id: 'c5_shore_easy', title: 'Hold the post', brief: 'Two posts are better than one. Keep yours straight until the wedges bite.', level: 2, seconds: 18 }, [fx(set('c5_shored'))], [fx(set('c5_risk', 'marcus'))]),
      ], [
        task({ kind: 'hold', id: 'c5_shore', title: 'Hold the post', brief: 'Tons of wet roof are pushing down. Keep the post straight until the wedges bite.', level: 4, seconds: 22 }, [fx(set('c5_shored'))], [fx(set('c5_risk', 'marcus'))]),
      ]),
      when(has('c5_shored'), [
        cut(
          { shot: { on: 'marcus', size: 'medium', move: 'handheld' }, dur: 2.6, sfx: 'metal_bang', shake: 0.5 },
          { shot: { on: 'marcus', size: 'close', move: 'static' }, dur: 2.6, sfx: 'metal_creak', music: 'none' },
          { shot: { on: 'marcus', size: 'close', move: 'push' }, dur: 4, sub: { who: 'marcus', text: 'Let go. It is okay. Let go.', emotion: 'shock' } },
          { shot: { view: 'wide', move: 'crane_up' }, dur: 4.6, sfx: 'wind_gust', music: 'hope' },
        ),
        think('Half the room is sun. Half is shadow. The wood groans. It holds.'),
        say('marcus', 'Everybody on the dark side. Sit down. Nobody sneezes.', { emotion: 'tired' }),
        fx(set('oran_lost', 'none'), morale(12), rel('marcus', { trust: 15, loyalty: 20 }), rel('daniel', { respect: 10 }), rel('claire', { trust: 8 }), rel('maya', { respect: 8 }), hp(-6)),
        goto('c5_after'),
      ], [
        sfx('collapse'), shake(0.8), fx(hp(-10), exposure(5)), think('The post slides. I hear it before I feel it.'),
        say('marcus', 'Get out from under it! GO! I have it!', { emotion: 'desperate' }),
        goto('c5_light'),
      ]),
    ]),

    // ================================================================ 7
    scene('c5_light', 'The square of sun', [
      stage('oran_hotel', { mood: 'collapse', ambience: 'storm_indoors', music: 'chase', view: 'cellar', cast: {
        daniel: { mark: 'cellar_door', pose: 'reach', emotion: 'desperate' }, marcus: { mark: 'table_a', pose: 'carry', emotion: 'pain' }, claire: { mark: 'cellar_door', emotion: 'afraid' }, ethan: { mark: 'table_b', emotion: 'afraid' }, walter: { mark: 'piano', emotion: 'worried' },
        elena: { mark: 'cellar_door', pose: 'point', emotion: 'worried' }, tessa: { mark: 'stairs', pose: 'crouch', emotion: 'afraid' }, lila: { mark: 'cellar_door', pose: 'cower', emotion: 'afraid' }, adrian: { mark: 'front_desk', pose: 'crouch', emotion: 'afraid' } } }),
      when(not(is('shelter_choice', 'all')), [
        say('daniel', 'The hinge is gone! Hold this door up, or it falls on them!', { emotion: 'desperate', shot: { on: 'daniel', size: 'medium', move: 'handheld' } }),
        task({ kind: 'hold', id: 'c5_door', title: 'The cellar door', brief: 'Oak and iron, and no hinge. Hold it open while they go down, one by one.', level: 3, seconds: 20 },
          [say('daniel', 'Ten. Eleven. Twelve! I have it, let go!', { emotion: 'relieved' })],
          [sfx('metal_bang'), shake(0.6), fx(hp(-8)), say('daniel', 'It is stuck! Half open! Leave it, leave it!', { emotion: 'afraid' })]),
      ]),
      sfx('metal_creak'), mood('collapse'),
      when(is('c5_risk', 'marcus'), MARCUS), when(is('c5_risk', 'walter'), WALTER), when(is('c5_risk', 'ethan'), ETHAN), when(is('c5_risk', 'elena'), ELENA), when(is('c5_risk', 'claire'), CLAIRE),
      goto('c5_knocking'),
    ]),

    // ================================================================ 7b
    scene('c5_knocking', 'Three hours until dark', [
      stage('oran_hotel', { mood: 'collapse', ambience: 'storm_indoors', music: 'dread', view: 'cellar', cast: {
        daniel: { mark: 'cellar_door', pose: 'lean', emotion: 'afraid' }, miriam: { mark: 'cellar_door', pose: 'sit', emotion: 'tired' }, lila: { mark: 'cellar_door', pose: 'cower', emotion: 'afraid' }, maya: { mark: 'cellar_door', pose: 'crouch', emotion: 'afraid' } } }),
      place('amara', 'cellar_door', { pose: 'crouch', emotion: 'afraid' }),
      narr('15:10. The cellar. It is black, and the sea water is up to our knees.'),
      sfx('glass_pound'), wait(1),
      say('passenger2', 'Please. It is on the carpet now. It is one metre from my feet.', { emotion: 'desperate', shot: { view: 'cellar', move: 'push' } }),
      say('daniel', 'I want to open it. But the light will come down the stairs. The children are on the stairs.', { emotion: 'desperate', whisper: true }),
      when(here('amara'), [say('amara', 'Open it. I know what happens to you if you do not.', { emotion: 'desperate' })], [say('maya', 'Somebody answer her. Please. Somebody say something.', { emotion: 'afraid', whisper: true })]),
      say('miriam', 'If she lies flat, she can crawl to the iron desk. If she can stay calm.', { emotion: 'worried', whisper: true }),
      choose({
        id: 'c5_knock', prompt: 'She knocks again. Softer. She is trying to be polite.', seconds: 15, onTimeout: 'silent',
        options: [
          opt('open', 'Open the door for one second. Pull her in.', { cost: 'You will stand between the light and the children.', fx: [hp(-10), exposure(9), rel('daniel', { trust: 7 }), rel('amara', { trust: 9 })], steps: [sfx('door_open'), sfx('sun_burn'), when(hpIs('<=', 10), [die('sun', 'You stood between the light and the children. Your body had nothing left to give.')]), think('White. Only white. Then a wet sleeve in my hand, and the dark again.'), say('passenger2', 'Ruth. My name is Ruth. I am so sorry. I am so sorry.', { emotion: 'shock' })] }),
          opt('talk', 'Talk to her. Make her crawl away from you.', { cost: 'If she is too tired to believe you, she is alone out there.', fx: [rel('daniel', { respect: 6 })], steps: [
            you('What is your name?'), say('passenger2', 'Ruth.', { emotion: 'afraid' }), you('Ruth. Put your face on the floor. Now go left. Slowly. Tell me what you see.'),
            when(moraleIs('>=', 35), [say('passenger2', 'A desk. Shoes. Somebody has my hand. Somebody has my hand!', { emotion: 'relieved' }), fx(morale(6))],
              [say('passenger2', 'I am so tired. Can you just open it?', { emotion: 'sad' }), think('She does not crawl. She sits down on the other side of the door and waits for me.'), fx(souls(-1), morale(-8), set('c5_ruth_lost'))]) ] }),
          opt('silent', 'Say nothing.', { cost: 'She will know that you heard her.', fx: [souls(-1), morale(-9), set('c5_ruth_lost'), rel('maya', { trust: -8 }), rel('amara', { trust: -6 })], steps: [wait(2), think('She knocks four more times. Then she says, "Okay." Just that. "Okay."')] }),
        ],
      }),
      goto('c5_after'),
    ]),

    // ================================================================ 8
    scene('c5_after', 'Nobody talks about anything else', [
      stage('oran_hotel', { mood: 'lamplight', ambience: 'sea_night', music: 'none', view: 'wide', cast: { daniel: { mark: 'table_b', pose: 'slump', emotion: 'tired' }, maya: { mark: 'window', pose: 'sit', emotion: 'sad' }, noah: { mark: 'corner', pose: 'sit', emotion: 'sad' }, sofia: { mark: 'stairs', pose: 'sit', emotion: 'tired' }, victor: { mark: 'door', emotion: 'sad' }, lila: { mark: 'fireplace', pose: 'sit', emotion: 'sad' } } }),
      place('claire', 'corner', { pose: 'sit', emotion: 'sad' }), place('ethan', 'fireplace', { pose: 'sit', emotion: 'sad' }), place('elena', 'table_a', { emotion: 'sad' }), place('marcus', 'table_a', { emotion: 'tired' }), place('walter', 'piano', { pose: 'sit', emotion: 'sad' }),
      narr('18:00. The sun is down. For a long time, nobody moves.'),
      music('sorrow'),
      when(lost('marcus'), AFTER_MARCUS), when(lost('walter'), AFTER_WALTER), when(lost('ethan'), AFTER_ETHAN), when(lost('claire'), AFTER_CLAIRE), when(lost('elena'), AFTER_ELENA), when(lost('none'), AFTER_NONE),
      when(all(not(lost('none')), promised('daniel_noone')), [
        fx(promise('daniel_noone', 'broken')), say('daniel', 'You promised me. Nobody else left behind.', { emotion: 'cold', to: 'you', shot: { on: 'daniel', size: 'close', move: 'push' } }), you('I know what I promised.'), say('daniel', 'I am not angry. I am just not going to ask you again.', { emotion: 'tired' }), fx(rel('daniel', { trust: -8 })),
      ]),
      when(all(not(lost('none')), here('amara')), [
        act('amara', { mark: 'door', pose: 'sit', emotion: 'tired' }),
        when(has('amara_secret'), [say('amara', 'You know about my door. Now you have one too.', { emotion: 'sad', to: 'you', shot: { on: 'amara', size: 'medium' } })],
          [say('amara', 'The first night, I locked a door. Six people were behind me. Owen Pell was in front of it.', { emotion: 'sad', to: 'you', shot: { on: 'amara', size: 'medium' } }), fx(set('amara_secret'))]),
        say('amara', 'People will tell you that you had no choice. That is a kind lie. You had one.', { emotion: 'tired' }),
        when(is('pell_fate', 'rescued'), [say('amara', 'We got Owen out. He still will not stand near a door with me.', { emotion: 'sad' })], [say('amara', 'I still know which hand he knocked with.', { emotion: 'sad', shot: { on: 'amara', size: 'close', move: 'push' } })]),
        when(promised('amara_pell'), [say('amara', 'I am going to tell them about Owen. Tonight. You kept it long enough.', { emotion: 'tired' }), fx(promise('amara_pell', 'kept'), rel('amara', { trust: 10 }))]),
      ]),
      when(lost('none'), [], [
        say('lila', 'In the evening we say good morning. Good morning, everybody.', { emotion: 'worried', shot: { on: 'lila', size: 'close' } }),
        think('We answer, one after the other. Lila counts on her fingers. She stops one finger too early.'),
      ]),
      wait(1),
      goto('c5_accuse'),
    ]),

    // ================================================================ 9
    scene('c5_accuse', 'The room wants a name', [
      stage('oran_hotel', { mood: 'lamplight', ambience: 'hotel_fire', music: 'tension', view: 'wide', cast: {
        miriam: { mark: 'front_desk', emotion: 'cold' }, adrian: { mark: 'corner', emotion: 'suspicious' }, daniel: { mark: 'door', emotion: 'tired' }, sofia: { mark: 'stairs', emotion: 'worried' }, maya: 'window', passenger1: { mark: 'table_b', emotion: 'angry' }, tessa: { mark: 'table_a', emotion: 'worried' } } }),
      place('ethan', 'fireplace', { emotion: 'cold' }), place('marcus', 'cellar_door', { emotion: 'tired' }), place('claire', 'fireplace', { emotion: 'worried' }),
      say('sofia', 'I have burned people. I need the antibiotics from your cabinet.', { emotion: 'tired' }),
      say('miriam', 'There was a second box. It is gone.', { emotion: 'cold', shot: { on: 'miriam', size: 'medium', move: 'push' } }), sfx('crowd_murmur'),
      when(is('oran_rules', 'lied'), [say('miriam', 'And I found this in a camera bag. Medicine. "Everything", you told me.', { emotion: 'angry', to: 'you' }), fx(res('medicine', -1), morale(-3))]),
      when(here('ethan'), [say('adrian', 'Young Mr. Bennett took medicine on our second night. That is not gossip. It is a fact.', { emotion: 'neutral' })]),
      when(all(here('ethan'), has('knows_ethan_secret')), [think('He did. He took it for Tessa. Nobody asked him why, except me.')]),
      when(here('marcus'), [say('passenger1', 'The builder was up all night. And somebody said he was in prison!', { emotion: 'angry' })]),
      when(here('tessa'), [say('passenger1', 'And her. She was here before us. She knows every door.', { emotion: 'angry' }), say('tessa', 'I wash the dishes. That is my crime.', { emotion: 'afraid' })]),
      say('miriam', 'It is all in my book. Read it, if you think you are clever.', { emotion: 'angry', pose: 'reach' }),
      task({
        kind: 'scan', id: 'c5_book', title: 'Miriam\'s medicine book', brief: 'Every box is written down. Two of these lines cannot be true. Find them.', level: 2, seconds: 60,
        lines: [
          { text: 'Day 1, noon. IN: 2 boxes antibiotics, 1 burn cream.' },
          { text: 'Day 1, night. OUT: burn cream, for Anton, kitchen fire.' },
          { text: 'Day 2, morning. The doctor left on the last boat. No doctor now.' },
          { text: 'Day 2, night. Three coats on the wall. Nothing out.' },
          { text: 'Day 3, morning. OUT: 1 box antibiotics. Ordered by the doctor.', wrong: true },
          { text: 'Day 3, noon. Counted: 1 box antibiotics left.' },
          { text: 'Day 3, night. A plane landed. New people in the house.' },
          { text: 'Day 3, noon. The second box was stolen by the new people.', wrong: true },
        ],
      }, [think('The doctor left before he gave the order. And at noon on Day 3, we were not here yet.'), think('Only one person writes in this book.'), fx(set('c5_truth'))],
      [think('The lines swim. They all look true. Maybe that is what a good lie looks like.')]),
      when(all(not(has('c5_truth')), has('c5_saw_cabinet'), has('c5_cold')), [think('But I remember the clean square in the dust. And how fast she said "a cold".'), fx(set('c5_truth'))]),
      choose({
        id: 'c5_name', prompt: 'Everyone is tired, and somebody is dead or almost was. The room wants a name.', major: true,
        stakes: ['The person you name may not be safe here tonight.', 'If you name nobody, the room will choose.', 'Miriam\'s people follow her because she never breaks a rule.'],
        options: [
          opt('ethan', '"Ethan. He has done it before."', { if: here('ethan'), cost: 'You have no proof for tonight.', fx: [set('oran_accused', 'ethan'), rel('ethan', { trust: -22, resentment: 20 }), rel('claire', { trust: -16, resentment: 14 }), rel('adrian', { trust: 4 })],
            steps: [say('ethan', 'Again? Really? Again?', { emotion: 'shock', shot: { on: 'ethan', size: 'close', move: 'push' } }), when(is('d.c5_gift', 'wrong'), [say('ethan', '"I was wrong about you." That was yesterday.', { emotion: 'cold' })])] }),
          opt('marcus', '"Marcus was awake all night. Ask him."', { if: here('marcus'), cost: 'You have no proof for tonight.', fx: [set('oran_accused', 'marcus'), set('marcus_blamed'), rel('marcus', { trust: -20, resentment: 16 }), rel('noah', { trust: -4 })],
            steps: [say('marcus', 'I was awake because of your roof.', { emotion: 'cold', shot: { on: 'marcus', size: 'close', move: 'push' } }), say('marcus', 'Look in my bag. Go on. People always do.', { emotion: 'tired' })] }),
          opt('tessa', '"Tessa knew where it was."', { if: here('tessa'), cost: 'You have no proof for tonight.', fx: [set('oran_accused', 'tessa'), set('c5_tessa_friend', false)],
            steps: [say('tessa', 'Wow. First you lose me, then you find me, then this.', { emotion: 'cold', shot: { on: 'tessa', size: 'close', move: 'push' } })] }),
          opt('miriam', '"Miriam. You wrote these lines yourself."', { need: has('c5_truth'), lockedText: 'You have seen nothing that points to her.', tag: 'evidence', cost: 'Her people will hear it. This house stands on her word.', fx: [set('oran_accused', 'miriam'), rel('maya', { respect: 6 }), rel('sofia', { trust: 5 })],
            steps: [say('miriam', 'Yes.', { emotion: 'shock', shot: { on: 'miriam', size: 'extreme' } }), think('Forty people look at her. It is the first time I see her look old.')] }),
          opt('none', '"Nobody. We are not doing this tonight."', { cost: 'If a thief is here, you just protected them.', fx: [set('oran_accused', 'none'), inc('led_group'), rel('ethan', { trust: 5 }), rel('marcus', { trust: 5 }), rel('adrian', { respect: -4 })],
            steps: [say('passenger1', 'So we just let them steal?', { emotion: 'angry' }), say('daniel', 'Sit down. Please. Nobody has the strength for this.', { emotion: 'tired' }), when(has('c5_truth'), [think('I close the book and give it back to Miriam. I leave my finger on the wrong line. She sees it.')])] }),
        ],
      }),
      act('lila', { mark: 'stairs', pose: 'stand', emotion: 'worried' }), sfx('cough'), music('none'),
      say('lila', 'Grandma? Is it because of my medicine?', { emotion: 'worried', shot: { on: 'lila', size: 'close', move: 'push' } }),
      when(is('oran_accused', 'ethan'), [say('ethan', 'Go on. Look at me now.', { emotion: 'cold', to: 'you' })]),
      when(is('oran_accused', 'marcus'), [think('Marcus picks up his bag from the floor. He does not look at me at all.')]),
      say('miriam', 'Three days ago. I made the rule, and I broke it. At night, like a thief.', { emotion: 'sad', shot: { on: 'miriam', size: 'close' } }),
      say('miriam', 'A rule is easy, when it is somebody else\'s child.', { emotion: 'sad' }),
      goto('c5_debt'),
    ]),

    // ================================================================ 10
    scene('c5_debt', 'Nine more days', [
      stage('oran_hotel', { mood: 'lamplight', ambience: 'hotel_fire', music: 'sorrow', view: 'fireplace', cast: { miriam: { mark: 'fireplace', pose: 'sit', emotion: 'sad' }, sofia: { mark: 'stairs', emotion: 'tired' }, lila: { mark: 'table_a', pose: 'sit', emotion: 'tired' } } }),
      say('sofia', 'It is in her lungs. She needs nine more days of pills. There are two days in the box.', { emotion: 'tired', shot: { on: 'sofia', size: 'medium' } }),
      say('sofia', 'And I have burned people on that plane. I cannot count it so that both live. I tried.', { emotion: 'sad' }),
      choose({
        id: 'c5_lila_pills', prompt: 'Miriam does not ask. She has lost the right to ask, and she knows it.', major: true,
        stakes: ['Lila is eight. Without pills she gets worse.', 'Your own hurt people need the same pills.', 'You leave tonight.'],
        options: [
          opt('give', 'Leave your medicine with Lila.', { need: resIs('medicine', '>=', 1), lockedText: 'You have no medicine left to give.', cost: 'If one of us gets sick, there may be nothing.', fx: [res('medicine', -2), item('lila_star'), rel('sofia', { trust: 5 }), rel('daniel', { trust: 6 }), rel('adrian', { respect: -5 })],
            steps: [say('lila', 'I made you a star. So you have one light that is safe.', { emotion: 'warm', shot: { on: 'lila', size: 'close' } })] }),
          opt('promise', '"I will send more. I promise."', { tag: 'promise', cost: 'You do not know if you can.', fx: [promise('miriam_medicine'), item('lila_star')],
            steps: [say('miriam', 'People say that from boats and planes. I always wave.', { emotion: 'tired' }), say('lila', 'This is for you. It is a star. It is safe to look at.', { emotion: 'warm' })] }),
          opt('take', 'Take the last box. Our burned people need it now.', { cost: 'You heard her cough.', fx: [res('medicine', 2), inc('selfish'), rel('adrian', { respect: 6 }), rel('sofia', { trust: -4 }), rel('daniel', { trust: -8 }), rel('maya', { trust: -6 })],
            steps: [say('miriam', 'I would have done the same to you.', { emotion: 'cold', shot: { on: 'miriam', size: 'extreme' } }), think('She means it. It does not help.')] }),
        ],
      }),
      say('miriam', 'Men came here last year. They measured the light on my beach, every day.', { emotion: 'tired' }),
      when(has('c5_saw_book'), [you('Nine rooms. Three weeks. One of them drew a half circle.'), say('miriam', 'You did read my book.', { emotion: 'tired' })]),
      say('miriam', 'They forgot a box. I was afraid of it. I am too old to be afraid of a box.', { emotion: 'cold', pose: 'reach' }), sfx('keys'),
      when(is('oran_accused', 'miriam'), [say('miriam', 'You told the truth about me in front of my people. So take this, and do the same to them.', { emotion: 'cold' })]),
      when(has('c5_lamp_dark'), [say('miriam', 'My lighthouse is dark. Somebody took the oil. I hope the reason was good.', { emotion: 'cold', shot: { on: 'miriam', size: 'close' } }), think('I could tell her. The boats are still out there. I say nothing.')]),
      goto('c5_bench'),
    ]),

    // ================================================================ 11
    scene('c5_bench', 'What they never said', [
      stage('oran_quay', { mood: 'night', ambience: 'sea_night', music: 'sorrow', view: 'bench', cast: {} }),
      think('Priya says one hour. Sofia wraps my hands and sends me out for air. Somebody follows me.'), fx(hp(12)),
      when(all(trusts('victor', 62), not(has('victor_ignored'))), C_VICTOR,
        [when(all(any(is('adrian_deal', 'secret'), is('adrian_deal', 'pretend')), count('adrian_power', '>=', 1), not(is('d.c5_tessa_say', 'truth'))), C_ADRIAN,
          [when(all(knows('tessa_chart'), trusts('sofia', 58)), C_SOFIA,
            [when(all(count('shared_evidence', '>=', 2), trusts('maya', 55)), C_MAYA, C_DANIEL)])])]),
      goto('c5_tape'),
    ]),

    // ================================================================ 12
    scene('c5_tape', 'Ready to receive', [
      stage('apron', { mood: 'night', ambience: 'tarmac_wind', music: 'unease', view: 'stairs', cast: { daniel: { mark: 'stairs_foot', emotion: 'tired' }, miriam: { mark: 'open', emotion: 'tired' }, tessa: { mark: 'wing', emotion: 'worried' } } }),
      say('daniel', 'Seven people are staying. The hotel needs hands. I could not tell them they were wrong.', { emotion: 'tired' }), fx(souls(-7)),
      when(has('c5_tessa_friend'), [
        say('tessa', 'Is my seat still free?', { emotion: 'worried', to: 'you', shot: { on: 'tessa', size: 'medium', move: 'push' } }), you('Nobody would sit in it.'), say('tessa', 'Good. I left half an orange there.', { emotion: 'warm' }),
        fx(set('tessa_back'), status('tessa', 'aboard'), souls(1)),
      ], [
        say('tessa', 'I am staying. Here I know what they want from me. Dishes.', { emotion: 'cold', to: 'you', shot: { on: 'tessa', size: 'medium' } }), say('tessa', 'If anyone asks about 19A, you never found me.', { emotion: 'afraid' }),
        fx(set('tessa_back', false), status('tessa', 'left', 'Stayed at Port Saint Oran.')), when(promised('tessa_secret'), [fx(promise('tessa_secret', 'kept'))]),
      ]),
      say('miriam', 'You came with a lie or a truth, I do not care now. You ate at my table. Come back alive.', { emotion: 'tired', shot: { on: 'miriam', size: 'medium' } }),
      when(promised('miriam_medicine'), [you('The medicine will come.'), say('miriam', 'I will put the kettle on, then. Every night.', { emotion: 'sad' })]),
      stage('sky', { mood: 'night', ambience: 'sky_wind', music: 'none', view: 'below' }),
      cut({ shot: { view: 'below', move: 'pan_left' }, dur: 4, sfx: 'engine_takeoff' }, { shot: { view: 'wing', move: 'static' }, dur: 3.4 }),
      stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'mystery', view: 'aisle_low', cast: { noah: { mark: 'aisle_mid', pose: 'kneel', emotion: 'worried' }, maya: { mark: 'seat_7c', emotion: 'suspicious' }, victor: { mark: 'seat_7d', emotion: 'cold' }, daniel: { mark: 'aisle_front', emotion: 'tired' }, adrian: 'seat_3c', sofia: 'seat_19c' } }),
      place('walter', 'seat_3a', { emotion: 'tired' }), place('tessa', 'seat_19a', { pose: 'sleep' }), place('jonah', 'seat_22c', { emotion: 'afraid' }), place('claire', 'seat_14c', { emotion: 'tired' }), place('ethan', 'seat_14d', { emotion: 'tired' }), place('elena', 'galley', { emotion: 'tired' }), place('marcus', 'aisle_back', { pose: 'lean', emotion: 'tired' }),
      when(here('jonah'), [say('noah', 'So seat 22C was not empty. I walked past you, what, forty times?', { emotion: 'shock' }), say('jonah', 'Forty-three.', { emotion: 'afraid' })]),
      when(lost('elena'), [think('Nobody tells us to close our seat belts. We all close them.')]),
      when(lost('ethan'), [think('Seat 14D is empty. Claire has put a bread roll on it.')]),
      when(lost('claire'), [think('Ethan sits in Claire\'s seat. He has not said one sarcastic thing all night.')]),
      when(lost('marcus'), [think('When the plane creaks, everybody looks up at the ceiling.')]),
      when(lost('walter'), [think('Seat 3A is empty. His hat is on it. Nobody has moved the hat.')]),
      say('noah', 'It is a tape. An actual tape. Okay. Do not breathe on it.', { emotion: 'worried' }),
      cut(
        { shot: { on: 'noah', size: 'close', move: 'push' }, dur: 3, sfx: 'tape_start' },
        { shot: { view: 'aisle_low', move: 'push' }, dur: 6, sub: { who: 'radio', text: 'This is Haven Point. We are ready to receive. Two hundred beds. Doors tested.', emotion: 'neutral' } },
        { shot: { on: 'maya', size: 'close', move: 'static' }, dur: 6, sub: { who: 'radio', text: 'Light readings are still normal. Bring only the people on your list.', emotion: 'neutral' } },
        { shot: { on: 'victor', size: 'extreme', move: 'push' }, dur: 5, sfx: 'tape_stop', sub: { who: 'radio', text: 'Do not explain anything to the others.', emotion: 'neutral' } },
      ),
      fx(evid('haven_recording')),
      say('noah', 'There is a date on the tape.', { emotion: 'afraid', shot: { on: 'noah', size: 'medium' } }),
      say('noah', 'Eleven months before the first person died.', { emotion: 'shock', shot: { on: 'noah', size: 'close', move: 'push' } }),
      say('maya', '"Still normal." They were waiting for it to stop being normal.', { emotion: 'cold' }),
      choose({
        id: 'c5_tape_who', prompt: 'Twenty people are asleep. For the first time in days, some of them have hope.', major: true,
        stakes: ['Haven Point is the only name of safety these people have.', 'If they learn later that you knew, they will ask why.'],
        options: [
          opt('all', 'Turn on the lights. Play it for everyone.', { cost: 'Some of them will stop hoping tonight.', fx: [inc('shared_evidence', 2), morale(-7), rel('maya', { trust: 10 }), rel('daniel', { trust: 4 }), rel('adrian', { trust: -4 }), promise('maya_truth')], steps: [think('We play it four times. After the fourth, nobody asks to hear it again.'), say('maya', 'Do not let anyone bury this. Promise me.', { emotion: 'desperate' }), you('I promise.')] }),
          opt('few', 'Let them sleep. Only the five of us know.', { cost: 'It becomes a secret, and you are its owner.', fx: [inc('hid_evidence', 2), morale(3), rel('maya', { trust: -7 }), rel('victor', { trust: 5 }), rel('adrian', { respect: 5 })], steps: [say('maya', 'One night. Then I ask you why it was two.', { emotion: 'cold' })] }),
        ],
      }),
      when(here('walter'), [think('Walter has not turned his head. But the tea in his cup is shaking.')], [think('Adrian looks at the empty seat 3A for a long time.')]),
      say('victor', 'Turn it off.', { emotion: 'cold', shot: { on: 'victor', size: 'close', move: 'push' } }), you('You know that voice.'),
      say('victor', 'I said, turn it off.', { emotion: 'afraid', shot: { on: 'victor', size: 'extreme' } }),
      fx(journal('We lost people at Port Saint Oran. We also found a tape. Haven Point was ready eleven months before the sun began to kill.')),
      chapterEnd(),
    ]),
  ],
});
