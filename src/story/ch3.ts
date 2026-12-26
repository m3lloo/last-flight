// Chapter 3 - THE FIRST LANDING. Calder International, Night 1 from 23:50 to sunrise.
// The night has more work than time. The sun comes up while somebody is still behind the glass.
import { chapter, scene, title, stage, cut, say, you, think, narr, message, choose, opt, explore, spot, talk, task, when, fx, act, exit, sfx, music, mood, wait, flash, goto, chapterEnd, ration, rel, res, set, inc, evid, item, loseItem, hp, exposure, morale, souls, status, promise, journal, objective, done, has, is, not, all, any, knows, holds, bg, trusts, count, resIs, promised, moraleIs, relIs, shot, shake, die, hpIs } from '../engine/dsl';
import type { Step } from '../engine/types';

// ---- pieces that are used on more than one path

/** Amara tells what she did. Only shots that work in every set. */
const confession: Step[] = [
  music('none'),
  cut(
    { shot: { on: 'amara', size: 'close', move: 'push' }, dur: 5.4, sfx: 'metal_bang', sub: { who: 'amara', text: 'He came back at sunrise. The light was one step behind him.', emotion: 'sad' } },
    { shot: { on: 'amara', size: 'medium', move: 'pull' }, dur: 4.4, sfx: 'metal_bang', sub: { who: 'amara', text: 'Six people were lying on the floor behind me.', emotion: 'desperate' } },
    { shot: { on: 'amara', size: 'extreme', move: 'static' }, dur: 4.4, sfx: 'metal_bang', sub: { who: 'amara', text: 'He hit the door for nine seconds. I counted.', emotion: 'cold' } },
    { shot: { view: 'wide', move: 'pull' }, dur: 2.8 },
  ),
  fx(set('amara_secret')),
];

const pellStory: Step[] = [
  say('pell', 'Tonight my radio woke up. A man was calling the tower. Very polite.', { emotion: 'suspicious' }),
  say('pell', 'He said: "Keep 702 on the ground until we know the old man is alive."', { emotion: 'cold', shot: { on: 'pell', size: 'close', move: 'push' } }),
  say('daniel', 'What old man?', { emotion: 'shock' }),
  say('pell', 'You tell me. He is on your plane.', { emotion: 'tired' }),
  when(knows('elena_order'), [think('Elena was told to watch seat 3A. Walter sits in 3A.')]),
  fx(evid('pell_story'), journal('Somebody wants our plane to stay here. It is about an old man.')),
];

const samDies: Step[] = [
  mood('sunrise'), music('none'),
  cut(
    { shot: { view: 'glass_roof', move: 'static' }, dur: 2.6, sfx: 'sun_hum' },
    { shot: { on: 'trapped', size: 'medium', move: 'static' }, dur: 1.6, sfx: 'sun_burn', flash: 'white', acts: [act('trapped', { pose: 'hands_up', emotion: 'shock' })] },
    { shot: { on: 'trapped', size: 'wide', move: 'static' }, dur: 3.4, sfx: 'body_fall', acts: [act('trapped', { pose: 'die', emotion: 'pain' })] },
    { shot: { view: 'concourse', move: 'pull' }, dur: 2.6 },
    { shot: { view: 'low_cases', move: 'static' }, dur: 3.4 },
  ),
  fx(status('trapped', 'dead'), set('trapped_alive', false), morale(-8)), exit('trapped'),
];

const runWin: Step[] = [
  fx(set('trapped_alive'), rel('daniel', { trust: 10, respect: 12 }), rel('sofia', { respect: 6 }), rel('claire', { respect: 8 }), morale(8)),
  mood('sunrise'), music('sunrise'),
  cut(
    { shot: { on: 'trapped', size: 'close', move: 'handheld' }, dur: 3.2, sfx: 'metal_creak', sub: { who: 'trapped', text: 'You came. You really came.', emotion: 'relieved' } },
    { shot: { view: 'concourse', move: 'pull' }, dur: 2.4, sfx: 'footsteps_run', flash: 'white', acts: [act('trapped', { mark: 'shutter', run: true })] },
    { shot: { on: 'amara', size: 'close', move: 'shake' }, dur: 2.8, sfx: 'door_slam', sub: { who: 'amara', text: 'In! In! Both of you!', emotion: 'desperate' } },
    { shot: { on: 'trapped', size: 'medium', move: 'static' }, dur: 2.6, sfx: 'breath_fast' },
  ),
  when(has('t.c3_run.medical_station'), [think('There is a box of medicine in my coat. I do not remember taking it.'), fx(res('medicine', 1))]),
  when(has('t.c3_run_dark.medical_station'), [think('There is a box of medicine in my coat. I do not remember taking it.'), fx(res('medicine', 1))]),
];
const runLose: Step[] = [
  when(hpIs('<=', 20), [think('My knees stop working. The glass is very bright, and very quiet.'), die('sun', 'You were too badly hurt for that run. The light on the glass bridge finished it.')]),
  fx(hp(-14), exposure(12), set('daniel_burned'), rel('daniel', { trust: 6, resentment: 6 })),
  cut(
    { shot: { view: 'glass_roof', move: 'shake' }, dur: 2, sfx: 'sun_hum', flash: 'white' },
    { shot: { on: 'trapped', size: 'extreme', move: 'static' }, dur: 3.4, sub: { who: 'trapped', text: 'It is all right. Let go.', emotion: 'afraid' } },
    { shot: { on: 'daniel', size: 'close', move: 'shake' }, dur: 3, sfx: 'sun_burn', acts: [act('daniel', { mark: 'concourse_start', pose: 'reach', emotion: 'pain' })], sub: { who: 'daniel', text: 'I have you! Move!', emotion: 'pain' } },
  ),
  think('Daniel pulls me back by my coat. His hands are in the light the whole time.'),
  ...samDies,
];

const upThere = 'The pilots say there is nothing west of here for hours.';

export const ch3 = chapter({
  n: 3, title: 'THE FIRST LANDING', place: 'Calder International Airport', time: '23:50', start: 'c3_landing',
  blurb: 'An empty airport, one night of work, and a voice behind the glass when the sun comes up.',
  scenes: [
    // ================================================================ 1
    scene('c3_landing', 'Emergency landing', [
      title(3, 'THE FIRST LANDING', 'Calder International Airport', 'Night 1, 23:50'),
      stage('apron', { mood: 'night', ambience: 'tarmac_wind', music: 'none', view: 'runway' }),
      cut(
        { shot: { view: 'runway', move: 'static' }, dur: 2.6 },
        { shot: { view: 'landing', move: 'handheld' }, dur: 2.4, sfx: 'wind_gust', music: 'tension' },
      ),
      stage('flightdeck', { mood: 'alert', ambience: 'flightdeck', view: 'pilots', cast: { halloran: { mark: 'left_seat', emotion: 'suspicious' }, priya: { mark: 'right_seat', emotion: 'afraid' } } }),
      cut(
        { shot: { on: 'halloran', size: 'close', move: 'push' }, dur: 4.3, sfx: 'alarm_low', sub: { who: 'halloran', text: 'Somebody turned on a runway and did not say hello.', emotion: 'suspicious' } },
        { shot: { on: 'priya', size: 'medium', move: 'handheld' }, dur: 2.8, sub: { who: 'priya', text: 'Do we turn around?', emotion: 'afraid' } },
        { shot: { on: 'halloran', size: 'extreme', move: 'push' }, dur: 3, sub: { who: 'halloran', text: 'With one engine? Hold on.', emotion: 'cold' } },
      ),
      when(resIs('fuel', '<', 3), [
        cut(
          { shot: { view: 'panel', move: 'shake' }, dur: 2.2, sfx: 'power_down', shake: 0.6 },
          { shot: { on: 'priya', size: 'extreme', move: 'shake' }, dur: 3.6, sub: { who: 'priya', text: 'The right one too. We are dry.', emotion: 'shock' } },
          { shot: { on: 'halloran', size: 'close', move: 'static' }, dur: 3.3, music: 'none', sub: { who: 'halloran', text: 'Then we fall slowly. Hold on.', emotion: 'cold' } },
        ),
        fx(res('fuel', -3), hp(-12), morale(-8), souls(-1), set('c3_fumes')),
      ], [fx(res('fuel', -3))]),
      stage('cabin', { mood: 'alert', ambience: 'cabin', view: 'aisle_low', cast: {
        elena: { mark: 'aisle_front', pose: 'crouch', emotion: 'afraid' }, sofia: { mark: 'seat_7c', emotion: 'worried' }, daniel: { mark: 'seat_7d', emotion: 'cold' },
        mother: { mark: 'seat_14a', emotion: 'afraid' }, girl: { mark: 'seat_14b', emotion: 'afraid' }, walter: { mark: 'seat_3a', emotion: 'worried' }, maya: { mark: 'seat_14d', emotion: 'afraid' } } }),
      say('walter', 'My wife used to hold my hand for this part. May I?', { emotion: 'warm', to: 'you' }),
      think('His hand is dry and calm. Mine is not.'),
      sfx('touchdown'), shake(0.8),
      narr('The wheels hit. Once. Twice. Then the plane is rolling, and nobody is dead.'),
      say('crowd', 'We are down! We are down!', { emotion: 'relieved', shot: { view: 'wide_back', move: 'push' } }),
      say('girl', 'Mummy, look! So many lights!', { emotion: 'warm', shot: { on: 'girl', size: 'close' } }),
      think('Everybody claps. Nell has opened her belt to see better.'),
      sfx('alarm_low'), music('chase'),
      say('halloran', 'No brakes! We have no brakes! Stay down!', { emotion: 'afraid', shot: { view: 'wide_front', move: 'shake' } }),
      sfx('metal_bang'), shake(1),
      say('mother', 'Nell! Sit! Somebody catch her!', { emotion: 'desperate' }),
      say('sofia', 'The medical locker is open! We are losing the bottles!', { emotion: 'shock' }),
      choose({ id: 'c3_brace', prompt: 'The end of the runway is coming. You have one move.', seconds: 12, onTimeout: 'stay', options: [
        opt('girl', 'Open my belt. Hold Nell down with my own body.', { cost: 'Nothing will hold you. The bottles will break.', fx: [hp(-10), res('medicine', -1), set('c3_girl_safe'), rel('daniel', { respect: 6 }), rel('claire', { trust: 4 })], steps: [
          say('you', 'I have her. Close your eyes. Count with me.', { emotion: 'afraid' }), say('girl', 'One. Two. Three.', { emotion: 'afraid' })] }),
        opt('medicine', 'Catch the medicine.', { cost: 'Nell has only her mother\'s arms.', fx: [hp(-5), res('medicine', 1), set('c3_caught_bottles'), rel('sofia', { respect: 6 })], steps: [think('Glass rolls under the seats. I catch almost all of it.')] }),
        opt('door', 'Get up. Open the front door before we stop.', { cost: 'The plane is still moving very fast.', steps: [think('I pull the big handle. The door flies away like paper. The wind has hands.'), sfx('wind_gust'), say('elena', 'NO! Not yet! NOT YET!', { emotion: 'desperate' }), die('hit', 'You opened the door while the plane was still moving. The wind took you out.')] }),
        opt('stay', 'Stay in your belt.', { cost: 'You will be safe. They will not.', fx: [res('medicine', -1), inc('selfish')], steps: [think('My hands hold the seat. They will not let go.')] }),
      ] }),
      stage('apron', { mood: 'night', ambience: 'tarmac_wind', view: 'landing' }),
      cut(
        { shot: { view: 'engine', move: 'shake' }, dur: 2, sfx: 'metal_creak', shake: 0.9 },
        { shot: { view: 'nose_low', move: 'shake' }, dur: 2.2, sfx: 'collapse', shake: 1, flash: 'black' },
        { shot: { view: 'wide', move: 'pull' }, dur: 3.4, sfx: 'wind_gust', music: 'none' },
      ),
      stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'none', view: 'wide_front', cast: {
        elena: { mark: 'aisle_front', emotion: 'relieved' }, sofia: { mark: 'aisle_mid', pose: 'kneel', emotion: 'worried' }, daniel: { mark: 'seat_7d', emotion: 'suspicious' }, halloran: { mark: 'deck_door', emotion: 'tired' },
        mother: { mark: 'seat_14a', emotion: 'desperate' }, girl: { mark: 'seat_14b', emotion: 'afraid' }, walter: 'seat_3a', maya: { mark: 'seat_14d', emotion: 'suspicious' }, passenger1: { mark: 'seat_19c', emotion: 'afraid' } } }),
      say('halloran', 'Two metres. That is how far the wall is from my window.', { emotion: 'tired', shot: { on: 'halloran', size: 'medium', move: 'push' } }),
      narr('Nobody claps this time.'),
      say('elena', 'Ladies and gentlemen, welcome to... Please stay seated until...', { emotion: 'afraid', shot: { on: 'elena', size: 'close' } }),
      say('passenger1', 'Until what?', { emotion: 'afraid' }),
      shot({ view: 'window', move: 'push' }), sfx('wind_gust'),
      say('maya', 'No trucks. No stairs. No people. And every light is on.', { emotion: 'suspicious' }),
      when(has('c3_girl_safe'), [say('girl', 'I got to fourteen.', { emotion: 'relieved' })], [
        say('sofia', 'Her arm is broken. Give me something straight.', { emotion: 'cold' }),
        when(has('c3_caught_bottles'), [say('mother', 'You had two free hands. You used them for bottles.', { emotion: 'angry', to: 'you' })], [say('mother', 'You were right there. You looked at her.', { emotion: 'angry', to: 'you' })]),
        say('girl', 'It only hurts when it moves.', { emotion: 'pain' }),
      ]),
      when(has('c3_fumes'), [say('sofia', 'The man in 27B is not asleep. Cover him.', { emotion: 'tired', whisper: true })]),
      when(has('c2_ration.short_crew'), [say('halloran', 'My hands are still shaking. Two sips of water since Vesper. You felt it on that runway.', { emotion: 'tired', to: 'you' }), fx(hp(-5))]),
      when(has('warned_passengers'), [say('passenger1', 'You told us not to get on this plane. I laughed at you.', { emotion: 'sad', to: 'you' })]),
      say('halloran', 'Somebody switched that runway on for us. One second before I needed it. I want to know who.', { emotion: 'suspicious' }),
      say('halloran', 'I called them all night. Nobody said a word. So he can see us, and he does not want to talk.', { emotion: 'cold' }),
      say('daniel', 'Listen to me. Six of us go in. Everyone else stays here, shades down.', { emotion: 'cold', pose: 'stand' }),
      say('adrian', 'Who made that decision?', { emotion: 'neutral' }),
      say('daniel', 'I just did.', { emotion: 'cold' }),
      goto('c3_hall'),
    ]),

    // ================================================================ 2
    scene('c3_hall', 'The empty hall', [
      stage('calder', { mood: 'night', ambience: 'abandoned_hall', music: 'none', view: 'low_cases', label: 'CALDER INTERNATIONAL', cast: {
        daniel: { mark: 'doors', emotion: 'suspicious' }, maya: { mark: 'desk', emotion: 'suspicious' }, marcus: { mark: 'escalator', emotion: 'worried' }, sofia: { mark: 'center', emotion: 'worried' }, adrian: { mark: 'bench', pose: 'stand', emotion: 'cold' } } }),
      cut(
        { shot: { view: 'low_cases', move: 'push' }, dur: 3.4, sfx: 'phone_ring' },
        { shot: { view: 'escalator', move: 'static' }, dur: 2.6, sfx: 'metal_creak' },
        { shot: { view: 'glass_roof', move: 'pan_left' }, dur: 2.8, music: 'unease' },
        { shot: { view: 'board', move: 'push' }, dur: 4.2, sfx: 'flap', sub: { who: 'maya', text: 'Look at the board. We are on it.', emotion: 'suspicious' } },
        { shot: { on: 'maya', size: 'close', move: 'push' }, dur: 4.8, sub: { who: 'maya', text: '"Flight 702. On time." We were never coming here.', emotion: 'afraid' } },
      ),
      say('sofia', 'Suitcases, but no blood. No fight. They left everything and they did not run far.', { emotion: 'worried' }),
      say('marcus', 'That side is all glass. Walls, roof, everything. I would hate to be here at breakfast.', { emotion: 'suspicious' }),
      say('adrian', 'And if the owners come home?', { emotion: 'cold' }),
      say('daniel', 'Then we say sorry. Ten minutes. Take what we need. Do not shout.', { emotion: 'cold' }),
      explore({ id: 'c3_hall_search', objective: 'Search the hall. There is time for three things.', from: 'doors', actions: 3, leave: 'Go back to Daniel', spots: [
        spot('phone', 'The ringing suitcase', [
          sfx('phone_ring'),
          think('A phone rings inside a closed suitcase. The screen says SAM.'),
          say('phone', 'Dad? Finally! I am still in here. I heard people. Are they good people?', { emotion: 'desperate' }),
          choose({ id: 'c3_phone', prompt: 'Sam thinks you are somebody else.', options: [
            opt('truth', '"I am not your father. This phone was in a suitcase."', { fx: [set('c3_sam_truth')], steps: [say('phone', 'Then where is he? Where is my ...', { emotion: 'afraid' })] }),
            opt('lie', '"Stay in the dark. He is coming."', { tag: 'lie', fx: [set('c3_sam_lie')], steps: [say('phone', 'Tell him to hurry. Tell him ...', { emotion: 'relieved' })] }),
            opt('where', '"Quick. Where are you?"', { steps: [say('phone', 'I ran in the dark. There is a door, and behind it ...', { emotion: 'afraid' })] }),
          ] }),
          sfx('power_down'),
          think('The battery dies. This airport has four buildings.'),
        ], { fx: [set('c3_sam_call')] }),
        spot('body_sheet', 'Someone under a sheet', [
          think('A man of about sixty. One hand is outside the sheet. It is white like paper.'),
          think('Grey hair. A red bag. In his arms, three foil blankets. He was walking toward the glass, not away from it.'),
        ], { fx: [item('foil_blanket'), set('c3_father_seen')] }),
        spot('map_wall', 'The staff map', [
          say('marcus', 'Service corridors. Under the whole building. Even under the glass part.', { emotion: 'neutral' }),
          think('I draw the way on my arm.'),
        ], { fx: [set('c3_map')] }),
        spot('info_desk', 'Six bottles on the desk', [
          think('A note: "Take one. Leave the rest. A. Okafor."'),
          say('adrian', 'There are sixty of us, and whoever wrote that is not here.', { emotion: 'cold' }),
          say('maya', 'Whoever wrote that is alive.', { emotion: 'suspicious' }),
          choose({ id: 'c3_water', prompt: 'Six bottles of water.', options: [
            opt('one', 'Take one. Leave five.', { fx: [res('water', 1)], steps: [say('adrian', 'I hope they thank you for it.', { emotion: 'cold' })] }),
            opt('all', 'Take all six.', { cost: 'Somebody is counting on them.', fx: [res('water', 4), set('c3_took_water')], steps: [say('maya', 'Take the note too, then.', { emotion: 'cold' })] }),
          ] }),
        ]),
        spot('medical_station', 'The medical room', [
          say('sofia', 'All empty. Somebody took everything and dropped one box.', { emotion: 'tired' }),
        ], { fx: [res('medicine', 1)] }),
        spot('security_office', 'The security office', [
          when(holds('staff_card'), [
            think('The Vesper card opens it. The guard\'s book is on the table. The pen still lies on the last line. It is from tonight.'),
            think('"21:31. A man called. Very polite. We must not touch the runway switch. It will turn on by itself."'),
          ], [think('The door is locked. Marcus breaks the fire box next to it with his elbow.')]),
          when(holds('crowbar'), [say('marcus', 'Batteries. We already have a crowbar. A person needs only one honest friend.', { emotion: 'warm' }), fx(res('battery', 2))], [
            say('marcus', 'A crowbar. The most honest tool there is. It does only one thing, and it does it in front of you.', { emotion: 'warm' }), fx(item('crowbar'))]),
        ]),
        spot('vending', 'The snack machine', [
          sfx('glass_break'),
          think('The noise runs through the whole hall. Then, far away, something answers.'),
          sfx('metal_bang', 0.4), think('Three knocks. Then nothing.'),
        ], { fx: [res('food', 2), set('c3_knock')] }),
      ] }),
      music('none'), sfx('door_heavy'),
      act('amara', { mark: 'service_door', pose: 'point', emotion: 'afraid', look: 'you' }), fx(status('amara', 'nearby')),
      say('amara', 'Stop! Get away from the glass side.', { emotion: 'afraid', shot: { on: 'amara', size: 'wide', move: 'push' } }),
      say('daniel', 'We are from the plane. It is night. The glass is safe.', { emotion: 'cold', pose: 'hands_up' }),
      say('amara', 'That is what we said, until we forgot the time. How many are you?', { emotion: 'tired', pose: 'stand' }),
      say('daniel', 'Sixty.', { emotion: 'neutral' }),
      say('amara', 'I have food for seven.', { emotion: 'desperate' }),
      when(has('c3_took_water'), [say('amara', 'And that is my water in your arms.', { emotion: 'cold', to: 'you' }), fx(rel('amara', { trust: -12, resentment: 8 }))]),
      when(is('d.c3_water', 'one'), [say('amara', 'You left five bottles. Most people do not.', { emotion: 'warm', to: 'you' }), fx(rel('amara', { trust: 12, respect: 6 }))]),
      say('maya', 'When did this happen? Our airport was full six hours ago.', { emotion: 'suspicious' }),
      say('amara', 'Yesterday, at breakfast. The sun came through that roof. People just sat down.', { emotion: 'sad' }),
      say('maya', 'Yesterday? It was not on the news.', { emotion: 'shock' }),
      say('amara', 'I called the news myself. Three times.', { emotion: 'cold', shot: { on: 'amara', size: 'close', move: 'push' } }),
      say('maya', 'What did they say?', { emotion: 'suspicious' }),
      say('amara', 'The third time, a man already knew my name. He told me to go home.', { emotion: 'afraid' }),
      say('sofia', 'Vesper had a normal day yesterday. Same sun. Why here first?', { emotion: 'suspicious' }),
      say('amara', 'I do not have answers. I have three rules. No glass. No noise. Be inside by five.', { emotion: 'cold' }),
      say('amara', 'Bring your people in through the workshop. Not that way. Never that way.', { emotion: 'worried', pose: 'point' }),
      think('She points at a long bridge made of glass. She does not look at it.'),
      fx(journal('Calder died a whole day before the world was told. Somebody kept it quiet.')),
      goto('c3_ops'),
    ]),

    // ================================================================ 3
    scene('c3_ops', 'Eight coats', [
      stage('calder_ops', { mood: 'lamplight', ambience: 'generator_room', music: 'unease', view: 'wide', cast: {
        amara: { mark: 'table', emotion: 'tired' }, daniel: { mark: 'door', emotion: 'suspicious' }, priya: { mark: 'console', emotion: 'worried' }, marcus: { mark: 'shelves', emotion: 'neutral' }, adrian: { mark: 'glass', emotion: 'cold' }, sofia: { mark: 'bunk', emotion: 'tired' } } }),
      think('A workshop with no windows. Bunk beds, blankets, one lamp. Somebody has written the days on the wall. There are two.'),
      say('priya', 'There is water in our fuel. It froze and closed the filter.', { emotion: 'worried' }),
      say('marcus', 'Water gets into fuel by accident.', { emotion: 'neutral' }),
      say('priya', 'A little, yes. This was a bucket.', { emotion: 'suspicious' }),
      say('priya', 'I need a new filter, clean fuel, and hands that do not shake.', { emotion: 'cold' }),
      say('amara', 'There is fuel in the ground. But my generator drinks the same fuel.', { emotion: 'worried' }),
      say('amara', 'That is my light, my heat and my water pump. Think before you ask.', { emotion: 'cold' }),
      say('daniel', 'Eight coats on the wall. I count seven people.', { emotion: 'suspicious', shot: { view: 'table', move: 'push' } }),
      say('amara', 'Owen Pell. He went out on the first night. He did not come back.', { emotion: 'cold', shot: { on: 'amara', size: 'extreme' } }),
      think('She looks at the steel door when she says it. The bolt is on our side. It is bent.'),
      say('daniel', 'Did anybody look for him?', { emotion: 'worried' }),
      say('amara', 'We have six torches and one night at a time.', { emotion: 'tired' }),
      say('daniel', 'Then he may be alive in this building. I am going to look.', { emotion: 'worried', pose: 'walk' }),
      say('adrian', 'One man, perhaps. Sixty people, certainly. I would spend the night on the second number.', { emotion: 'cold' }),
      when(is('panic_choice', 'daniel'), [say('daniel', 'At Vesper you got on your knees for a stranger called Rosa. Do it once more.', { emotion: 'warm', to: 'you' })]),
      when(is('panic_choice', 'supplies'), [say('daniel', 'At Vesper I called for hands, and you filled your bag. So I am asking again. Once.', { emotion: 'cold', to: 'you' })]),
      fx(objective('c3_ready', 'Get the plane ready before sunrise, 06:12')),
      choose({ id: 'c3_first', major: true, prompt: 'It is 00:40. What do you do first?',
        stakes: ['The sun rises at 06:12.', 'Looking for Pell takes two hours. Work you skip tonight stays undone.', 'Nobody knows if he is alive.'], options: [
          opt('search', 'Go with Daniel and look for Pell.', { cost: 'Two hours of work are lost.', fx: [rel('daniel', { trust: 8, loyalty: 5 }), rel('adrian', { respect: -5 })], steps: [
            say('adrian', 'Then tell the pilots why they will be short tonight.', { emotion: 'cold' })], goto: 'c3_pell' }),
          opt('ask', '"Amara. Why is the bolt bent?"', { cost: 'Her people are awake. They will all hear the answer.', fx: [set('c3_exposed'), rel('amara', { fear: 12, resentment: 8, respect: 5 }), rel('maya', { respect: 6 })], steps: [
            say('amara', 'Do not ask me that here.', { emotion: 'afraid', whisper: true }), ...confession,
            say('daniel', 'Nine seconds. And after that?', { emotion: 'shock' }), say('amara', 'After that I did not open it to look.', { emotion: 'sad' }),
            narr('In the bunks, nobody is pretending to sleep any more.')], goto: 'c3_pell' }),
          opt('work', 'Work first. Sixty people need that plane.', { cost: 'If he is alive, he keeps waiting.', fx: [rel('daniel', { trust: -8, resentment: 8 }), rel('adrian', { respect: 8 })], steps: [
            say('daniel', 'If he dies in there, remember what time it was.', { emotion: 'angry' }),
            say('amara', 'That is the right choice.', { emotion: 'relieved' }), think('She said it too fast.')], goto: 'c3_night' }),
        ] }),
    ]),

    // ================================================================ 4
    scene('c3_pell', 'The man behind the door', [
      stage('calder', { mood: 'night', ambience: 'abandoned_hall', music: 'dread', view: 'wide', cast: { daniel: { mark: 'shutter', emotion: 'worried' }, amara: { mark: 'service_door', emotion: 'afraid' }, sofia: { mark: 'escalator', emotion: 'cold' } } }),
      say('amara', 'I know this hall at six in the morning. Coffee machines. Wheels on the floor. Somebody always lost, always happy.', { emotion: 'sad' }),
      say('daniel', 'How long did he work here?', { emotion: 'neutral' }),
      say('amara', 'Twenty years. He taught me where all the keys are.', { emotion: 'sad', shot: { on: 'amara', size: 'close' } }),
      fx(objective('c3_owen', 'Find Owen Pell before sunrise')),
      say('daniel', 'Owen! Owen Pell!', { emotion: 'worried' }),
      sfx('metal_bang', 0.5), wait(0.8),
      when(has('c3_knock'), [think('Three knocks. I heard them an hour ago, when I broke the glass. I told myself it was an echo.')]),
      say('daniel', 'There. Behind this one.', { emotion: 'shock' }),
      when(any(holds('crowbar'), holds('staff_card')), [
        when(holds('crowbar'), [sfx('metal_creak'), think('The crowbar opens it in one push.')], [sfx('lock_click'), think('The Vesper card opens it. It was the same company after all.')]),
      ], [
        task({ kind: 'lock', id: 'c3_corridor_lock', title: 'The service door', brief: 'Open the old lock. Somebody is breathing on the other side.', level: 2 },
          [sfx('lock_click'), think('It turns.')],
          [sfx('door_slam'), think('The lock breaks. We use our shoulders instead.'), fx(hp(-4))]),
      ]),
      stage('calder', { mood: 'night', ambience: 'tunnel', music: 'none', shot: { on: 'pell', size: 'medium', angle: 'low' }, cast: { pell: { mark: 'service_door', pose: 'lie', emotion: 'pain' }, daniel: { mark: 'shutter', emotion: 'shock' }, sofia: { mark: 'center', pose: 'kneel', emotion: 'cold' }, amara: { mark: 'desk', emotion: 'afraid' } } }),
      say('pell', 'Water. Please. Slowly.', { emotion: 'pain' }),
      think('A steel cabinet lies across his leg. His lips are white. There are marks on the wall, one for each hour.'),
      when(has('c3_exposed'), [
        say('pell', 'You looked at me. Then you turned the bolt.', { emotion: 'cold', to: 'amara', shot: { over: 'amara', on: 'pell' } }),
        say('amara', 'I told them. All of them. Tonight.', { emotion: 'sad' }),
        say('pell', 'Good. Then I do not have to.', { emotion: 'tired' }),
      ], [
        say('pell', 'Is she with you?', { emotion: 'suspicious' }),
        say('pell', 'You looked at me. Then you turned the bolt.', { emotion: 'cold', to: 'amara', shot: { over: 'amara', on: 'pell' } }),
        say('daniel', 'What is he talking about?', { emotion: 'suspicious' }),
        ...confession,
      ]),
      say('sofia', 'How long has this been on your leg?', { emotion: 'worried' }),
      say('pell', 'Since sunrise.', { emotion: 'pain' }),
      say('sofia', 'Then nobody lifts it. Not yet.', { emotion: 'cold', pose: 'reach' }),
      say('daniel', 'He has been here nineteen hours!', { emotion: 'angry' }),
      say('sofia', 'Bad blood is waiting in that leg. If we lift, it runs to his heart. Hearts stop from that.', { emotion: 'cold' }),
      choose({ id: 'c3_crush', major: true, prompt: 'Pell holds your sleeve. He heard every word.',
        stakes: ['Medicine first would protect his heart.', 'Your sixty people will need that medicine too.', 'If you leave him, he waits for Calder\'s people. If they come.'], options: [
          opt('medicine', 'Use the medicine. Then lift.', { need: resIs('medicine', '>=', 1), lockedText: 'You have no medicine left.', cost: '1 medicine.', fx: [res('medicine', -1), set('pell_fate', 'rescued'), rel('sofia', { trust: 6 }), rel('daniel', { trust: 6 })], steps: [
            sfx('metal_creak'), say('sofia', 'Heart is steady. Now he is lucky.', { emotion: 'relieved' }), ...pellStory] }),
          opt('nurse', 'Tie the leg tight first. Let the blood back slowly.', { if: bg('nurse'), tag: 'background', cost: 'It is slow. It may cost him the leg.', fx: [set('pell_fate', 'rescued'), rel('sofia', { respect: 12, trust: 6 }), rel('daniel', { respect: 8 })], steps: [
            say('sofia', 'Good. Slower. Yes, like that.', { emotion: 'warm' }), say('pell', 'I can live without the leg. I tried living without water.', { emotion: 'tired' }), ...pellStory] }),
          opt('lift', 'Lift it now. Keep the medicine.', { cost: 'His heart may stop.', fx: [set('pell_fate', 'rescued'), rel('sofia', { resentment: 6 })], steps: [
            sfx('metal_creak'), sfx('flatline'),
            say('sofia', 'It stopped. You wanted this, so you push. Now!', { emotion: 'angry' }),
            task({ kind: 'pulse', id: 'c3_pell_heart', title: 'Keep the beat', brief: 'Press on his chest in a steady rhythm. Do not stop.', level: 3 },
              [sfx('gasp'), say('pell', 'Who hit me?', { emotion: 'pain' }), say('sofia', 'You were lucky. Both of you.', { emotion: 'cold' }), ...pellStory],
              [sfx('monitor_beep'), say('sofia', 'He is back. He will not wake up tonight.', { emotion: 'tired' }), think('He was trying to tell us something about a radio.'), fx(morale(-4))]),
          ] }),
          opt('leave', 'Give him water and a light. Leave him here.', { cost: 'He knows what a closed door means.', fx: [set('pell_fate', 'left'), res('water', -1), rel('daniel', { trust: -14, resentment: 14 }), rel('sofia', { respect: 3 }), rel('adrian', { respect: 4 })], steps: [
            say('pell', 'Fine. You are honest about it. Then listen first.', { emotion: 'tired' }), ...pellStory,
            say('daniel', 'No. No, we are not doing this.', { emotion: 'angry' }), think('Sofia has to pull him away by the arm.')] }),
        ] }),
      when(not(has('c3_exposed')), [
        when(is('pell_fate', 'left'), [say('pell', 'Tell her people what she did. Somebody should know.', { emotion: 'cold' })], [
          when(knows('pell_story'), [say('pell', 'Six people sleep behind her door. They should know what she does when it gets hard.', { emotion: 'cold' })]),
        ]),
        say('amara', 'He is right. But if they stop listening to me tonight, nobody runs that generator.', { emotion: 'desperate', pose: 'reach' }),
        say('amara', 'Let me tell them myself. When I am ready. Please.', { emotion: 'afraid', to: 'you' }),
        choose({ id: 'c3_amara_truth', major: true, prompt: 'What happens to Amara\'s secret?',
          stakes: ['Six people follow her because they trust her.', 'She saved their lives with that bolt.', 'Pell will wake up in the same room as all of them.'], options: [
            opt('promise', 'Promise her. She tells them when she is ready.', { tag: 'promise', cost: 'You will be lying to them with her.', fx: [promise('amara_pell'), rel('amara', { trust: 16, loyalty: 14 }), rel('daniel', { resentment: 5 })], steps: [
              say('daniel', 'I will keep quiet. I will not say it is right.', { emotion: 'cold' })] }),
            opt('beside', '"Tell them tonight. I will stand next to you."', { need: not(has('c3_took_water')), lockedText: 'She remembers the water you took. She will not follow you into that room.', cost: 'Some of them will stop following her.', fx: [set('c3_exposed'), rel('amara', { trust: 10, respect: 14, fear: 5 }), rel('daniel', { respect: 8 })], steps: [
              say('amara', 'If I start crying, do not touch me. Just stay.', { emotion: 'afraid' })] }),
            opt('trade', '"I say nothing. And you give us the fuel."', { cost: 'She will do it. She will never forgive it.', fx: [set('c3_blackmail'), rel('amara', { fear: 22, resentment: 24, trust: -20 }), rel('daniel', { trust: -8 }), rel('adrian', { respect: 8 }), inc('selfish')], steps: [
              say('amara', 'You did not even wait until we were outside.', { emotion: 'cold' })] }),
            opt('tell', 'Tell her people now. They have a right to know.', { cost: 'You take her place away from her.', fx: [set('c3_exposed'), rel('amara', { trust: -10, resentment: 16 }), rel('maya', { trust: 5 })], steps: [
              say('amara', 'Then say it exactly. Nine seconds. Do not make it shorter.', { emotion: 'cold' })] }),
          ] }),
      ]),
      fx(set('c3_late'), done('c3_owen')),
      goto('c3_night'),
    ]),

    // ================================================================ 5
    scene('c3_night', 'More work than night', [
      stage('calder_ops', { mood: 'lamplight', ambience: 'generator_room', music: 'unease', view: 'wide', cast: {
        amara: { mark: 'table', emotion: 'tired' }, noah: { mark: 'glass', emotion: 'worried' }, marcus: { mark: 'shelves', emotion: 'neutral' }, victor: { mark: 'cage', pose: 'arms_crossed', emotion: 'suspicious' }, priya: { mark: 'generator', emotion: 'tired' }, ethan: { mark: 'bunk', emotion: 'tired' } } }),
      when(not(has('c3_late')), [
        sfx('metal_bang', 0.3), wait(0.6),
        say('amara', 'It is the pipes. They knock when they get cold.', { emotion: 'afraid', shot: { on: 'amara', size: 'close' } }),
        think('Three knocks. A pause. Three knocks. Pipes do not count.'),
        choose({ id: 'c3_two_hours', prompt: 'You kept two hours for yourself. How do you spend them?', options: [
          opt('knock', 'Follow the knocking.', { cost: 'The two hours are gone.', fx: [rel('daniel', { trust: 5 })], goto: 'c3_pell' }),
          opt('engine', 'Help Priya with the engine.', { cost: 'You will not hear the pipes out there.', fx: [set('c3_filter'), rel('elena', { respect: 3 })], steps: [say('priya', 'Hold this. Do not drop it. Good. One engine, almost new.', { emotion: 'relieved' })] }),
          opt('fuel', 'Clean and pump the fuel with Amara.', { cost: 'The generator is loud. It covers everything.', fx: [set('c3_fuel_ok'), rel('amara', { trust: 6 })], steps: [say('amara', 'You have not asked me about the knocking.', { emotion: 'worried' }), say('amara', 'Thank you.', { emotion: 'sad' })] }),
          opt('guard', 'Let the pilots sleep. Sit at their door.', { cost: 'You will sit still and listen to it stop.', fx: [hp(8), inc('crew_tired', -1), morale(-2)], steps: [think('Around two in the morning the knocking stops.')] }),
        ] }),
        when(not(is('pell_fate', 'rescued')), [fx(set('pell_fate', 'unknown'))]),
      ]),
      when(has('c3_exposed'), [say('amara', 'Two of them will not take water from my hand now. Do your work. I am fine.', { emotion: 'sad' })]),
      say('noah', 'Is anyone else thinking about how they know our flight number? No? Just me. Okay.', { emotion: 'worried' }),
      say('priya', 'It is almost three. Pick what matters. We will not finish it all.', { emotion: 'tired' }),
      explore({ id: 'c3_work', objective: 'Sunrise is coming. You have time for four things.', from: 'table', actions: 4, leave: 'Stop working', spots: [
        spot('shelf_parts', 'The filter on the top shelf', [
          say('marcus', 'There. But the rack is loose. One climbs, one holds.', { emotion: 'worried' }),
          say('ethan', 'I am the lightest.', { emotion: 'neutral' }),
          when(has('ethan_tied'), [think('There are red lines on his wrists from the belt we tied him with.')]),
          choose({ id: 'c3_climb', prompt: 'Who climbs?', options: [
            opt('you', 'You climb.', { cost: 'The rack is not safe.', fx: [hp(-7), set('c3_filter'), rel('marcus', { trust: 6 })], steps: [sfx('metal_bang'), think('The last shelf breaks. I land on my back with the filter in my arms.')] }),
            opt('ethan', 'Let Ethan climb.', { cost: 'If he falls, you will explain it to Claire.', fx: [set('c3_filter'), rel('ethan', { trust: 9, respect: 5 }), rel('claire', { resentment: 6 })], steps: [say('ethan', 'Got it. First time anybody here asked me for something.', { emotion: 'warm' }), when(promised('claire_ethan'), [think('Claire saw him up there. I promised her I would look after him.')])] }),
            opt('marcus', 'Cut the rack down. Slow, safe, loud.', { cost: 'The food boxes on it will fall too.', fx: [set('c3_filter'), res('food', -1), rel('amara', { resentment: 5 }), rel('marcus', { respect: 4 })], steps: [sfx('collapse'), say('amara', 'That was tomorrow\'s breakfast.', { emotion: 'angry' })] }),
          ] }),
        ], { if: not(has('c3_filter')) }),
        spot('fuel_valve', 'The fuel valve', [
          task({ kind: 'valve', id: 'c3_valve', title: 'Clean fuel', brief: 'Water sits at the bottom of the tank. Keep the pressure low and steady, and only clean fuel comes up.', level: 2 },
            [say('priya', 'Clear as glass. That is flying fuel.', { emotion: 'relieved' }), fx(set('c3_fuel_ok'))],
            [sfx('liquid'), say('priya', 'Stop. You pulled up the water. We lost part of the tank.', { emotion: 'worried' })]),
        ], { if: not(has('c3_fuel_ok')) }),
        spot('generator', 'The coughing generator', [
          sfx('generator_cough'),
          task({ kind: 'wires', id: 'c3_wires', title: 'Calder\'s last light', brief: 'The wires are old and burned. Connect each one before the lights go.', level: 2 },
            [sfx('power_up'), say('amara', 'It has not sounded like that since Owen ... for days.', { emotion: 'warm' }), fx(res('battery', 2), rel('amara', { trust: 8, respect: 6 }), set('c3_helped'))],
            [sfx('sparks'), think('It bites my hand. The light holds, but it is weaker than before.'), fx(hp(-4), res('battery', 1))]),
        ]),
        spot('cage_lock', 'The locked cage', [
          say('victor', 'Bandages. Antibiotics. Nobody mentioned this cage to you.', { emotion: 'cold' }),
          think('Amara has seven people. We have sixty.'),
          task({ kind: 'lock', id: 'c3_cage', title: 'Not your cage', brief: 'Open it quietly. Amara is ten steps away.', level: 3 },
            [fx(res('medicine', 2), set('c3_stole')), think('I take two boxes and close it again. She will count them tomorrow.')],
            [sfx('metal_bang'), say('amara', 'You could have asked me.', { emotion: 'cold' }), fx(res('medicine', 1), set('c3_stole'), rel('amara', { trust: -14, resentment: 12 })), think('She puts one box in my hands anyway. That is worse.')]),
        ]),
        spot('shelf_food', 'The food shelf', [
          say('amara', 'Give me something I need, and I open this shelf.', { emotion: 'tired' }),
          choose({ id: 'c3_trade', prompt: 'What do you offer?', options: [
            opt('battery', 'Batteries for food.', { need: resIs('battery', '>=', 1), lockedText: 'You have no batteries.', cost: '1 battery for 3 food.', fx: [res('battery', -1), res('food', 3), rel('amara', { trust: 5 })], steps: [say('amara', 'Fair. I forgot what that feels like.', { emotion: 'warm' })] }),
            opt('doctor', 'Sofia looks at your sick people.', { cost: '1 medicine for 3 food and 2 water.', need: resIs('medicine', '>=', 1), lockedText: 'Sofia cannot help them with empty hands.', fx: [res('medicine', -1), res('food', 3), res('water', 2), rel('amara', { trust: 10 }), rel('sofia', { trust: 5 })], steps: [say('amara', 'He slept. For the first time since it happened, he slept.', { emotion: 'relieved' })] }),
            opt('beg', '"I have nothing. We are hungry."', { fx: [res('food', 1), rel('amara', { respect: -2 })], steps: [say('amara', 'So are we. Here. Do not tell the others how little it is.', { emotion: 'sad' })] }),
          ] }),
        ]),
        spot('locker', 'Locker 8, O. Pell', [
          think('Work gloves. A lunch box. Two batteries. And a birthday card, signed by seven people.'),
          think('"For Amara. 27 today. You run this place better than the boss. Owen."'),
          choose({ id: 'c3_card', prompt: 'Nobody gave it to her.', options: [
            opt('give', 'Give her the card.', { fx: [set('c3_card'), rel('amara', { trust: 8, loyalty: 5 })], steps: [
              say('amara', 'He hid it from me all week. He is a terrible liar.', { emotion: 'warm' }), think('She reads it once. Then she turns it over, so that she cannot see his name.')] }),
            opt('back', 'Put it back and close the door.', { fx: [set('c3_card_hidden'), hp(2)], steps: [think('Some things are not mine to deliver. Not tonight.')] }),
          ] }),
        ], { fx: [res('battery', 2)] }),
        spot('photo_wall', 'The photo wall', [
          think('Summer picnic. Football team. Then a photo from March: four visitors in grey coats, and no names under it.'),
          think('One of them wears something on his chest. It looks like a small light meter.'),
          when(knows('news_clip'), [think('I have seen that before. The man behind the reporter, on Maya\'s recording.')]),
          say('marcus', 'They were not looking at the camera. They were looking at the door.', { emotion: 'suspicious' }),
        ], { fx: [set('c3_march'), rel('maya', { trust: 4 }), rel('marcus', { trust: 3 })] }),
        spot('radio_mast', 'Noah and the radio mast', [
          when(is('accused_wrong', 'noah'), [say('noah', 'You called me a thief in front of sixty people. So. Hold the cable. Please. Thank you.', { emotion: 'cold' })], [say('noah', 'If I use this mast as an antenna, I can hear... everything. Well. Not everything. A lot.', { emotion: 'worried' })]),
          think('Static. Then, for one second, two men laughing. Then static.'),
          say('noah', 'Somebody out there is not afraid. Why is somebody not afraid?', { emotion: 'suspicious' }),
        ], { fx: [item('handheld_radio'), rel('noah', { trust: 7 })] }),
      ], talks: [
        talk('victor', [
          say('victor', 'There is chalk on this door. Numbers. Somebody measured it in March.', { emotion: 'suspicious' }),
          you('Measured it for what?', { emotion: 'suspicious' }),
          say('victor', 'How long it takes to close.', { emotion: 'cold', shot: { on: 'victor', size: 'close' } }),
          you('How do you know that?', { emotion: 'suspicious' }),
          say('victor', 'I can read chalk.', { emotion: 'cold' }),
          think('He walks away. March was nine months ago.'),
        ], { fx: [set('c3_march'), rel('victor', { trust: 4 })] }),
      ] }),
      sfx('generator_cough'), mood('dead'), music('none'), wait(1),
      think('The generator stops. The lamp dies. For three seconds I can hear the whole airport.'),
      sfx('footsteps', 0.35), wait(1.2),
      think('Footsteps. Above us. Slow, and not afraid.'),
      say('ethan', 'Is that one of yours?', { emotion: 'afraid', whisper: true, to: 'amara' }),
      say('amara', 'Everyone I have is in this room.', { emotion: 'afraid', whisper: true }),
      sfx('power_up'), mood('lamplight'),
      say('priya', 'Rats.', { emotion: 'worried' }),
      say('marcus', 'Rats do not wear boots.', { emotion: 'cold', shot: { on: 'marcus', size: 'close' } }),
      goto('c3_control'),
    ]),

    // ================================================================ 6
    scene('c3_control', 'The warm printer', [
      stage('calder_ops', { mood: 'lamplight', ambience: 'generator_room', music: 'mystery', view: 'control_room', cast: { noah: { mark: 'glass', emotion: 'afraid' }, amara: { mark: 'door', emotion: 'worried' }, maya: { mark: 'table', emotion: 'suspicious' } } }),
      say('noah', 'The printer in the control room is warm. I touched it. It should be cold, right?', { emotion: 'afraid' }),
      say('amara', 'That room stays closed.', { emotion: 'cold' }),
      say('maya', 'Why?', { emotion: 'suspicious' }),
      say('amara', 'Because paper comes out, and nobody is sending it.', { emotion: 'afraid' }),
      when(has('c3_march'), [you('Four men in grey coats came here in March. They measured your doors.'), say('amara', 'They said it was for the insurance. They brought cake.', { emotion: 'shock' })]),
      choose({ id: 'c3_tower', prompt: 'It is 04:10. The control room is ten steps away.', options: [
        opt('ask', '"Then let us read it together."', { need: any(promised('amara_pell'), trusts('amara', 50), has('c3_helped')), lockedText: 'Amara has no reason to trust you.', fx: [rel('amara', { trust: 6 }), rel('maya', { trust: 5 })], steps: [sfx('keys'), say('amara', 'I did not want to read it alone. That is the truth.', { emotion: 'relieved' })] }),
        opt('force', 'Take the key from the wall.', { cost: 'She will see that her "no" means nothing.', fx: [rel('amara', { trust: -9, fear: 8 }), rel('maya', { respect: 5 }), inc('led_group')], steps: [sfx('keys'), say('amara', 'Of course. Why ask.', { emotion: 'cold' })] }),
        opt('sleep', 'Leave it. Sleep one hour.', { cost: 'You will not know what it said.', fx: [hp(12), rel('maya', { trust: -5 })], steps: [say('maya', 'You can sleep next to a warm printer? I envy you.', { emotion: 'cold' })], goto: 'c3_quiet' }),
      ] }),
      act('noah', { mark: 'console', emotion: 'worried' }), act('maya', { mark: 'glass', emotion: 'suspicious' }), sfx('door_open'), wait(0.8), sfx('paper'),
      think('One screen is alive. A cup of coffee stands next to it, two days old.'),
      say('noah', 'It is the tower log. It writes by itself when an order comes in.', { emotion: 'worried' }),
      say('maya', 'When did our engine fail?', { emotion: 'suspicious' }), say('noah', '23:34. I wrote it down. I write everything down.', { emotion: 'neutral' }),
      task({ kind: 'scan', id: 'c3_log', title: 'The tower log', level: 2, brief: 'Our engine failed at 23:34. Mark every line that knew about us too early.', lines: [
        { text: '18:05  Airport closed. Runway lights OFF.' },
        { text: '19:40  No planes. No answer on any channel.' },
        { text: '21:31  Order from outside: light the runway when 702 comes.', wrong: true },
        { text: '21:32  Flight 702 will land at Calder tonight.', wrong: true },
        { text: '21:33  Do not inform the crew. Keep them on the ground.', wrong: true },
        { text: '22:15  Generator low. Water pump OFF.' },
        { text: '23:36  Flight 702 calls for help. Left engine.' },
        { text: '23:50  Flight 702 on the ground.' },
      ] }, [
        music('none'), sfx('reveal'),
        say('maya', 'Two hours. They knew two hours before the engine did.', { emotion: 'shock', shot: { on: 'maya', size: 'extreme', move: 'push' } }),
        say('noah', 'You cannot know that an engine will fail. Unless you ... Oh. Oh no.', { emotion: 'afraid' }),
        fx(evid('calder_log'), rel('maya', { trust: 5 }), journal('Calder was waiting for us before we were in trouble.')),
        choose({ id: 'c3_log_keep', prompt: 'Maya holds out her hand for the paper.', options: [
          opt('give', 'Give it to Maya.', { fx: [inc('shared_evidence'), rel('maya', { trust: 9, loyalty: 5 })], steps: [say('maya', 'Good. Two people are harder to rob than one.', { emotion: 'warm' })] }),
          opt('pocket', 'Fold it into your pocket.', { cost: 'She will notice.', fx: [inc('hid_evidence'), rel('maya', { trust: -8 })], steps: [say('maya', 'Sure. Pockets are safe.', { emotion: 'cold' })] }),
        ] }),
      ], [
        sfx('beep_error'), say('noah', 'It is pulling the paper back! It is erasing it!', { emotion: 'shock' }),
        when(bg('it'), [
          think('Old printers keep the last page in memory. I pull the plug out of the wall.'), sfx('power_down'),
          say('noah', 'You saved it. How did you know that? Never mind. Teach me later.', { emotion: 'relieved' }), fx(evid('calder_log'), rel('noah', { respect: 10 })),
        ], [think('I saw "702". I saw a time that was too early. Then the page is white.'), fx(set('c3_saw_log'), morale(-3))]),
      ]),
      // The machine asks a question
      sfx('keyboard'), music('dread'),
      say('noah', 'It is printing. Now. Somebody is writing to us right now.', { emotion: 'shock', pose: 'crouch' }),
      message('CALDER TOWER PRINTER', 'FLIGHT 702. HOW MANY ARE ALIVE?'),
      say('maya', 'They do not ask if we are safe.', { emotion: 'cold', whisper: true }),
      choose({ id: 'c3_reply', major: true, prompt: 'The machine waits. There is a keyboard.',
        stakes: ['If they can help us, silence is stupid.', 'If they hunt us, the truth is worse.', 'They already know where we are.'], options: [
          opt('truth', 'Write: "SIXTY. WE NEED HELP."', { cost: 'Whoever it is, they will know you are awake.', fx: [rel('noah', { trust: 5 }), rel('maya', { trust: -4 })], steps: [
            sfx('keyboard'), wait(1), message('CALDER TOWER PRINTER', 'STAY THERE.'), say('noah', 'That is ... That is good. Right? Why does nobody say it is good?', { emotion: 'afraid' })] }),
          opt('nobody', 'Write: "NOBODY."', { tag: 'lie', cost: 'If they are a rescue, they will not come.', fx: [rel('maya', { respect: 6 }), rel('noah', { fear: 5 })], steps: [
            sfx('keyboard'), wait(1), message('CALDER TOWER PRINTER', 'THEN WHO IS WRITING?'), say('maya', 'Turn it off. Turn it off!', { emotion: 'afraid' }), sfx('power_down')] }),
          opt('who', 'Write: "WHO ARE YOU?"', { cost: 'You show them that you read the log.', fx: [rel('maya', { trust: 5 }), rel('noah', { respect: 4 })], steps: [
            sfx('keyboard'), wait(1), message('CALDER TOWER PRINTER', 'A FRIEND. IS THE PASSENGER IN 3A WITH YOU?'), think('Seat 3A is Walter. Quiet, kind Walter.')] }),
          opt('silent', 'Do not touch it.', { cost: 'Silence is also an answer.', fx: [rel('noah', { trust: 2 })], steps: [
            wait(1.2), message('CALDER TOWER PRINTER', 'WE CAN SEE THE LIGHT IN THE ROOM.'), say('noah', 'Lamp. Lamp! Lamp!', { emotion: 'afraid', whisper: true }), sfx('switch')] }),
        ] }),
      goto('c3_quiet'),
    ]),

    // ================================================================ 7
    scene('c3_quiet', 'One cup too many', [
      stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'warmth', view: 'wide_back', cast: {
        elena: { mark: 'galley', emotion: 'tired' }, daniel: { mark: 'seat_7c', emotion: 'tired' }, walter: { mark: 'seat_3a', emotion: 'sad' }, claire: { mark: 'seat_14c', emotion: 'tired' }, tessa: { mark: 'seat_19a', emotion: 'tired' }, mother: { mark: 'seat_14a', pose: 'sleep' }, girl: { mark: 'seat_14b', emotion: 'tired' }, adrian: { mark: 'aisle_front', pose: 'phone', emotion: 'cold' } } }),
      when(is('accused_wrong', 'elena'), [say('elena', 'You told them I stole from my own locker. So count these yourself.', { emotion: 'cold' })], [say('elena', 'Help me count. I think I am going crazy.', { emotion: 'tired' })]),
      say('elena', 'After we landed I gave out water. One cup for each person.', { emotion: 'worried' }),
      say('elena', 'I counted the cups three times. There is one more cup than people.', { emotion: 'afraid', shot: { on: 'elena', size: 'close', move: 'push' } }),
      fx(evid('manifest_page')),
      say('elena', 'And my passenger list goes from row 21 to row 23.', { emotion: 'suspicious' }),
      explore({ id: 'c3_cabin', objective: 'One quiet hour before the light. You can sit with four of them.', from: 'aisle_mid', actions: 4, leave: 'Sit down', spots: [
        spot('seat_22c', 'Row 22', [
          think('22C. Nobody ever talks about this seat. The belt is still open.'),
          when(has('stayed_behind'), [think('When I climbed in through the cargo door, there was a blanket on the floor down there. It was warm.')]),
          when(all(is('jonah_bag', 'refused'), not(is('d.c2_floor', 'feed')), not(is('d.c2_floor', 'ask'))), [
            sfx('whisper'), think('Somebody breathes behind me. I turn around.'), sfx('door_close'),
            think('The rear door is moving. On the floor there is a small half circle, drawn in pen.'),
          ], [
            fx(status('jonah', 'nearby')), act('jonah', { mark: 'aisle_back', pose: 'crouch', emotion: 'suspicious', look: 'you' }), music('mystery'),
            say('jonah', 'You are in my seat. Do not turn around.', { emotion: 'cold', whisper: true, shot: { view: 'aisle_low', move: 'push' } }),
            when(is('jonah_bag', 'reported'), [
              say('jonah', 'You gave me to security. They broke two of my fingers in that room.', { emotion: 'cold', whisper: true, shot: { on: 'jonah', size: 'close' } }),
              choose({ id: 'c3_jonah', prompt: 'His hand is wrapped in a torn shirt.', options: [
                opt('help', 'Give him bandages and say you are sorry.', { cost: '1 medicine.', need: any(holds('first_aid'), resIs('medicine', '>=', 1)), lockedText: 'You have nothing to give him.', fx: [res('medicine', -1), set('jonah_calder')], steps: [
                  say('jonah', 'Sorry does not fix fingers. But nobody else said it.', { emotion: 'tired', whisper: true })] }),
                opt('call', 'Shout for Daniel.', { fx: [rel('daniel', { trust: 3 })], steps: [act('jonah', { mark: 'rear_galley', run: true }), say('jonah', 'Twice. You did it twice.', { emotion: 'angry' }), sfx('door_slam')] }),
                opt('quiet', 'Say nothing.', { fx: [inc('hid_evidence')], steps: [say('jonah', 'No. I did not think so.', { emotion: 'cold', whisper: true })] }),
              ] }),
            ], [
              when(is('jonah_bag', 'refused'), [say('jonah', 'You said no to me at the airport. That was clever. Then you got down on the floor for me. That was not.', { emotion: 'tired', whisper: true, shot: { on: 'jonah', size: 'close' } })], [when(is('jonah_bag', 'carried'), [say('jonah', 'You carried my bag and never looked inside. I watched you not look.', { emotion: 'warm', whisper: true, shot: { on: 'jonah', size: 'close' } })],
                [say('jonah', 'You asked what was in my bag. It is a thing that measures light.', { emotion: 'tired', whisper: true, shot: { on: 'jonah', size: 'close' } })])]),
              fx(set('jonah_calder')),
            ]),
            when(is('d.c2_floor', 'feed'), [say('jonah', 'You put bread through a floor for me. Nobody has given me anything for a week that was not an order.', { emotion: 'sad', whisper: true }), fx(set('jonah_calder'))]),
            when(is('d.c2_floor', 'open'), [say('jonah', 'You opened my floor last night. I had to leave my blanket. It is cold in the wall.', { emotion: 'cold', whisper: true })]),
            when(is('d.c2_floor', 'ask'), [say('jonah', 'You talked to me through a floor. So I will tell you one true thing.', { emotion: 'tired', whisper: true }), fx(set('jonah_calder'))]),
            when(has('jonah_calder'), [
              say('jonah', 'If morning goes wrong: the big shutter by the glass has a red wheel. Twelve turns.', { emotion: 'worried', whisper: true }),
              you('How do you know this airport?', { whisper: true, emotion: 'suspicious' }),
              say('jonah', 'I was here in March. With people who are not here now.', { emotion: 'sad', whisper: true }),
              say('jonah', 'You heard me on the roof tonight. I was looking at the east. I do that every night. I like to know how long I have.', { emotion: 'tired', whisper: true }),
            ]),
            exit('jonah'), fx(status('jonah', 'missing')), music('warmth'),
            think('When I look again, there is only the dark.'),
          ]),
        ], { fx: [set('seat22c')] }),
      ], talks: [
        talk('daniel', [
          say('daniel', 'Sit. Do not talk for a minute.', { emotion: 'tired' }),
          think('He counts something on his fingers. He stops at one, and starts again.'),
          when(has('told_daniel_warning'), [say('daniel', 'You showed me what is on your phone. So I owe you one true thing.', { emotion: 'tired' })]),
          say('daniel', 'I left somebody at Vesper. I told myself I had a good reason.', { emotion: 'sad' }),
          when(has('saw_lena'), [you('The woman at the glass. You were looking at her too.', { emotion: 'suspicious' }), say('daniel', 'Drop it.', { emotion: 'cold', shot: { on: 'daniel', size: 'extreme' } })]),
          say('daniel', 'Listen to me. If somebody shouts for help, we go. Nobody else gets left behind. Promise me.', { emotion: 'desperate', to: 'you' }),
          choose({ id: 'c3_daniel_promise', prompt: 'He is not asking like a leader. He is just asking.', options: [
            opt('yes', '"I promise."', { tag: 'promise', cost: 'Sooner or later, somebody will shout.', fx: [promise('daniel_noone'), rel('daniel', { trust: 12, loyalty: 10 })], steps: [say('daniel', 'Good. Then I can close my eyes for ten minutes.', { emotion: 'relieved' })] }),
            opt('no', '"I will not promise that. Not in this world."', { fx: [rel('daniel', { trust: -5, respect: 6 })], steps: [say('daniel', 'At least you do not lie to tired people.', { emotion: 'tired' })] }),
            opt('back', '"Only if you stop going alone."', { fx: [rel('daniel', { trust: 5, respect: 5 })], steps: [say('daniel', 'You sound like my sister.', { emotion: 'warm' }), think('He stops smiling as soon as he hears himself.')] }),
          ] }),
        ], { must: true, label: 'Sit with Daniel' }),
        talk('walter', [
          say('walter', 'It goes to the machine again. I say good evening, and I tell her about the weather.', { emotion: 'sad' }),
          say('walter', 'That steel door in the workshop. The bolt is bent. Somebody was on the wrong side of it.', { emotion: 'worried' }),
          say('walter', 'I would not blame the hand that closed it. I would blame the man who drew it.', { emotion: 'sad' }),
          say('walter', 'One bolt, on one side. He never asked who would stand on the other.', { emotion: 'sad', shot: { on: 'walter', size: 'close', move: 'push' } }),
          think('He looks at his own hands for a long time.'),
          when(not(any(promised('walter_call'), promised('walter_call', 'broken'), promised('walter_call', 'kept'))), [
            choose({ id: 'c3_walter', prompt: 'He holds out the phone. The battery is almost empty.', options: [
              opt('promise', '"I will get your message to her."', { tag: 'promise', fx: [promise('walter_call')], steps: [say('walter', 'Please do not promise it to be polite.', { emotion: 'warm' })] }),
              opt('charge', 'Give him a battery.', { need: resIs('battery', '>=', 1), lockedText: 'You have no battery.', cost: '1 battery.', fx: [res('battery', -1), morale(3)], steps: [say('walter', 'Then tomorrow I can tell her about the weather again.', { emotion: 'warm' })] }),
              opt('stop', '"Maybe stop calling."', { fx: [morale(-2)], steps: [say('walter', 'Yes. I have thought that too. Every evening, just before I call.', { emotion: 'sad' })] }),
            ] }),
          ]),
        ]),
        talk('claire', [
          when(is('ethan_case', 'defended'), [say('claire', 'You stood up for him on the plane. He would never tell you, so I am telling you.', { emotion: 'warm' }), fx(rel('claire', { trust: 6, loyalty: 6 }), res('food', 1)), think('She puts half of her bread in my hand.')], [
            when(has('ethan_tied'), [say('claire', 'He is twenty-one, and he slept with his hands tied. You watched.', { emotion: 'cold' })], [say('claire', 'He is not a thief. He is a boy who does not know how to ask.', { emotion: 'tired' })]),
            say('claire', 'I am not angry. I am just going to sit somewhere else.', { emotion: 'sad' }), think('She moves her bag to another row.'),
          ]),
          say('claire', 'I had twenty-four children in my class. I know where each of them was sitting yesterday.', { emotion: 'sad' }),
          say('claire', 'By the window. I put all the small desks by the window, because of the light.', { emotion: 'desperate', shot: { on: 'claire', size: 'close', move: 'push' } }),
          when(bg('teacher'), [you('Mine too.', { emotion: 'sad' }), think('She takes my hand. We do not say anything else.'), fx(rel('claire', { trust: 8, loyalty: 6 }))]),
        ]),
        talk('girl', [
          when(has('c3_girl_safe'), [say('girl', 'My belt works now. I closed it nine times to be sure.', { emotion: 'warm' })], [
            say('girl', 'You have to write your name on my arm. Everybody has to.', { emotion: 'tired' }), think('The splint is a piece of a food tray. I write my name very small.')]),
          say('girl', 'Who takes care of all the suitcases?', { emotion: 'worried' }),
          you('They are waiting for their people.', { emotion: 'sad' }),
          say('girl', 'That is what I thought.', { emotion: 'sad' }),
        ], { fx: [morale(3)] }),
        talk('adrian', [
          think('He is typing on his phone. He stops when he sees me.'),
          say('adrian', 'There is no signal, of course. Old habit.', { emotion: 'neutral' }),
          think('No signal. But the phone is warm in his hand, and the screen was full of words.'),
          say('adrian', 'You did well tonight, {name}. People notice who decides things. I notice.', { emotion: 'warm' }),
          when(is('d.c3_first', 'work'), [say('adrian', 'You chose sixty over one. That is not cruelty. That is counting.', { emotion: 'cold' })], [say('adrian', 'You gave two hours to one stranger. I hope we will not need them back.', { emotion: 'cold' })]),
        ], { fx: [set('c3_adrian_phone')] }),
        talk('tessa', [
          when(has('tessa_weak'), [say('tessa', 'I am fine. I am a wet towel with opinions.', { emotion: 'tired' })], [say('tessa', 'Do you feel it? No? Then I am just hungry. Great.', { emotion: 'worried' })]),
          say('tessa', 'It is coming. The sun. My arms get hot before it does.', { emotion: 'afraid', whisper: true }),
          think('It is still black outside. I look at my watch. 05:20.'),
          say('tessa', 'Do not make that face. You look like my doctor.', { emotion: 'warm' }),
          when(promised('tessa_secret'), [say('tessa', 'You did not tell anyone. I checked. I asked people stupid questions all evening.', { emotion: 'relieved' })], [
            you('What doctor?', { emotion: 'suspicious' }), say('tessa', 'A very boring one. Good night.', { emotion: 'cold' })]),
        ], { fx: [morale(2)] }),
      ] }),
      say('elena', 'There is a little food and water for tonight. I cannot decide it. My hand shakes when I try.', { emotion: 'tired' }),
      ration('c3_ration', 4, 4, 'Calder\'s water is not ours, and ours is almost gone. Who eats before morning?'),
      when(has('c3_ration.short_crew'), [fx(inc('crew_tired')), say('elena', 'The pilots said they are not hungry. They are lying.', { emotion: 'worried' })]),
      when(is('c3_ration.worst', 'young'), [say('mother', 'She asked me if she did something wrong.', { emotion: 'angry', to: 'you' })]),
      when(is('c3_ration.worst', 'hurt'), [say('elena', 'The man in row 20 stopped asking. I liked it better when he asked.', { emotion: 'sad' })]),
      goto('c3_sunrise'),
    ]),

    // ================================================================ 8
    scene('c3_sunrise', 'The glass bridge', [
      stage('calder', { mood: 'predawn', ambience: 'abandoned_hall', music: 'none', view: 'concourse', cast: {
        trapped: { mark: 'trapped_spot', pose: 'pound', emotion: 'desperate' }, daniel: { mark: 'center', emotion: 'shock' }, amara: { mark: 'shutter', emotion: 'afraid' }, sofia: { mark: 'doors', emotion: 'worried' }, marcus: { mark: 'desk', emotion: 'worried' }, claire: { mark: 'escalator', emotion: 'afraid' } } }),
      cut(
        { shot: { view: 'wide', move: 'static' }, dur: 2.4, sfx: 'glass_pound' },
        { shot: { view: 'concourse', move: 'push' }, dur: 3.6, sfx: 'glass_pound', sub: { who: 'trapped', text: 'Hey! I can see you! Please!', emotion: 'desperate' } },
        { shot: { view: 'glass_roof', move: 'static' }, dur: 2.6, sfx: 'sun_hum', music: 'dread' },
        { shot: { on: 'trapped', size: 'medium', move: 'handheld' }, dur: 4, sub: { who: 'trapped', text: 'The gate fell! My foot is under it!', emotion: 'pain' } },
        { shot: { on: 'daniel', size: 'close', move: 'handheld' }, dur: 2.2, sfx: 'footsteps_run', acts: [act('daniel', { mark: 'concourse_start', run: true, emotion: 'desperate' })] },
        { shot: { on: 'amara', size: 'close', move: 'push' }, dur: 3.4, sub: { who: 'amara', text: 'Stop! Look at the roof!', emotion: 'desperate' } },
      ),
      when(has('c3_sam_call'), [think('I know that voice. The phone in the suitcase. Sam.')]),
      say('trapped', 'I am Sam. I heard you last night. I was afraid to shout.', { emotion: 'desperate' }),
      fx(objective('c3_sam', 'Get Sam out from under the glass, or decide not to')),
      say('amara', 'Sunrise is 06:12. It is 05:57.', { emotion: 'cold' }),
      say('daniel', 'Fifteen minutes. I need ten.', { emotion: 'desperate' }),
      say('sofia', 'Ten if the gate lifts. If it does not, I lose two people and not one.', { emotion: 'cold' }),
      when(is('accused_wrong', 'marcus'), [say('marcus', 'Last night I was a thief. This morning you need my hands. Fine.', { emotion: 'cold' })]),
      when(has('c3_map'), [say('marcus', 'There is a corridor under that floor. We saw it on the map. Nine minutes.', { emotion: 'worried' })], [
        when(holds('crowbar'), [say('marcus', 'Under the floor there is always a way. I have the crowbar. Ten minutes, maybe.', { emotion: 'worried' })], [say('marcus', 'There must be a way under the floor. But I have to find it first, in the dark.', { emotion: 'worried' })])]),
      say('amara', 'Or wait. At 06:20 the tower stands in front of the sun. Its shadow crosses that floor. Four minutes.', { emotion: 'worried' }),
      say('amara', 'Until then, only this old shutter. If it holds.', { emotion: 'afraid' }),
      say('trapped', 'Why are you talking? Why is nobody coming?', { emotion: 'afraid', shot: { on: 'trapped', size: 'close', move: 'push' } }),
      when(has('c3_father_seen'), [say('trapped', 'My father went to get blankets. Is he with you?', { emotion: 'desperate' }), think('Grey hair. A red bag. Three foil blankets. He was walking toward the glass. He was walking to Sam.')]),
      choose({ id: 'c3_rescue', major: true, prompt: 'Everybody looks at you.',
        stakes: ['Under that glass, sunlight kills in about a minute.', 'There, lift the gate, and back: ten minutes. Maybe more.', 'Whoever goes in may not come out.'], options: [
          opt('you', 'Go in yourself.', { cost: 'You could die in there.', fx: [set('trapped_fate', 'you'), rel('daniel', { respect: 8 })], steps: [
            say('daniel', 'If you slow down, I am coming in after you.', { emotion: 'worried' }),
            when(has('jonah_calder'), [sfx('metal_creak'), think('The red wheel. Twelve turns. A long strip of the floor goes dark.')]),
            when(holds('foil_blanket'), [think('I pull the foil blankets over my head. Three layers between me and the sky.')]),
            music('chase'),
            when(any(has('jonah_calder'), holds('foil_blanket')), [
              task({ kind: 'sunrun', id: 'c3_run_dark', title: 'The glass bridge', brief: 'Stay in the shade. Light on your skin is damage. Reach Sam before the sun does.', level: 2, from: 'concourse_start', to: 'trapped_spot', grab: ['medical_station'] }, runWin, runLose),
            ], [
              task({ kind: 'sunrun', id: 'c3_run', title: 'The glass bridge', brief: 'Stay in the shade. Light on your skin is damage. Reach Sam before the sun does.', level: 4, from: 'concourse_start', to: 'trapped_spot', grab: ['medical_station'] }, runWin, runLose),
            ]),
          ] }),
          opt('daniel', 'Let Daniel go. He is faster and trained.', { cost: 'He will not come back without Sam. Even if he should.', fx: [set('trapped_fate', 'daniel'), set('trapped_alive'), rel('daniel', { loyalty: 6 })], steps: [
            music('chase'),
            cut(
              { shot: { on: 'daniel', size: 'medium', move: 'handheld' }, dur: 2.2, sfx: 'footsteps_run', acts: [act('daniel', { mark: 'trapped_spot', run: true, emotion: 'cold' })] },
              { shot: { view: 'glass_roof', move: 'push' }, dur: 2.2, sfx: 'sun_hum', mood: 'sunrise' },
              { shot: { two: ['daniel', 'trapped'], move: 'handheld' }, dur: 3.6, sfx: 'metal_creak', sub: { who: 'daniel', text: 'Look at me. Not up. At me.', emotion: 'warm' } },
              { shot: { view: 'concourse', move: 'pull' }, dur: 2.6, sfx: 'footsteps_run', flash: 'white', acts: [act('daniel', { mark: 'shutter', run: true }), act('trapped', { mark: 'service_door', run: true })] },
              { shot: { on: 'amara', size: 'close' }, dur: 1.8, sfx: 'door_slam' },
            ),
            when(any(has('jonah_calder'), holds('foil_blanket')), [
              when(has('jonah_calder'), [think('I turned the red wheel twelve times. The dark strip on the floor was just wide enough.')], [think('He gave Sam two blankets and kept one. Of course he did.')]),
              fx(loseItem('foil_blanket'), rel('daniel', { trust: 8, respect: 6 }), morale(8)),
              say('daniel', 'Everyone is out. Everyone. Say it back to me.', { emotion: 'relieved' }),
            ], [
              fx(set('daniel_burned'), rel('daniel', { trust: 4, resentment: 4 }), morale(2)),
              say('daniel', 'Is Sam breathing? Is Sam breathing?', { emotion: 'pain', pose: 'kneel' }),
              say('sofia', 'Sam is fine. Show me your hands. Daniel. Show me.', { emotion: 'worried' }),
              think('He keeps them behind his back like a child.'),
            ]),
          ] }),
          opt('marcus', 'Send Marcus under the floor.', { cost: 'Safer for him. Slower for Sam. The sun will not wait.', fx: [set('trapped_fate', 'marcus'), rel('marcus', { trust: 7, respect: 5 })], steps: [
            act('marcus', { mark: 'service_door', run: true }), music('tension'),
            say('daniel', 'Talk to Sam. Keep that head down. Keep talking.', { emotion: 'desperate' }),
            when(any(has('c3_map'), holds('crowbar')), [
              fx(set('trapped_alive')), exit('marcus'),
              cut(
                { shot: { view: 'glass_roof', move: 'static' }, dur: 2.8, sfx: 'sun_hum', mood: 'sunrise' },
                { shot: { on: 'trapped', size: 'extreme', move: 'shake' }, dur: 3, sfx: 'heartbeat', sub: { who: 'trapped', text: 'It is getting warm.', emotion: 'afraid' } },
                { shot: { view: 'concourse', move: 'handheld' }, dur: 2.4, sfx: 'metal_bang', flash: 'white', acts: [act('trapped', { out: true })] },
                { shot: { view: 'low_cases', move: 'static' }, dur: 3.2, music: 'none' },
              ),
              say('daniel', 'The floor opened. Did you see? The floor just opened.', { emotion: 'relieved' }),
              act('marcus', { mark: 'service_door', emotion: 'tired' }), act('trapped', { mark: 'bench', pose: 'sit', emotion: 'shock' }),
              say('marcus', 'One foot broken, one floor broken. I can fix the floor.', { emotion: 'tired' }),
              fx(rel('marcus', { respect: 8 }), morale(7)),
            ], [
              say('trapped', 'I can hear him! He is right under me!', { emotion: 'relieved' }), ...samDies,
              say('marcus', 'Three metres. I was three metres away. I could hear the shoes.', { emotion: 'sad' }),
              fx(rel('marcus', { resentment: 4 })),
            ]),
          ] }),
          opt('wait', 'Close the shutter and wait for the shadow.', { cost: 'Sam lies under that roof for eight minutes of sun.', fx: [set('trapped_fate', 'waited'), rel('sofia', { respect: 5 })], steps: [
            when(holds('foil_blanket'), [think('I slide the foil blankets across the floor. Sam catches them.'), fx(loseItem('foil_blanket'), set('c3_foil_given'))]),
            say('trapped', 'Do not close it! Please do not close it!', { emotion: 'shock' }),
            say('amara', 'I have closed a door before. Help me hold this one.', { emotion: 'desperate', pose: 'reach' }), mood('sunrise'), music('sunrise'),
            when(any(has('jonah_calder'), has('c3_foil_given')), [
              task({ kind: 'hold', id: 'c3_shutter_sure', title: 'Hold the shutter', brief: 'The wheel wants to turn back. Hold it until the tower shadow comes.', level: 2 }, [fx(set('c3_shadow'))], [fx(set('c3_shadow', false))]),
            ], [
              task({ kind: 'hold', id: 'c3_shutter', title: 'Hold the shutter', brief: 'The wheel wants to turn back. Hold it until the tower shadow comes.', level: 4 }, [fx(set('c3_shadow'))], [fx(set('c3_shadow', false))]),
            ]),
            when(has('c3_shadow'), [
              fx(set('trapped_alive'), rel('daniel', { respect: 6 }), rel('amara', { trust: 10, respect: 8 }), morale(6)),
              cut(
                { shot: { view: 'concourse', move: 'push' }, dur: 3.4, sfx: 'wind_gust', music: 'none', mood: 'predawn' },
                { shot: { on: 'amara', size: 'close' }, dur: 2.6, sub: { who: 'amara', text: 'Shadow. Go! Go!', emotion: 'desperate' } },
                { shot: { on: 'trapped', size: 'close', move: 'handheld' }, dur: 2.8, sfx: 'metal_creak', acts: [act('trapped', { mark: 'shutter', pose: 'hurt', run: true })] },
              ),
              say('trapped', 'I counted. I thought you were not coming back.', { emotion: 'tired' }),
            ], [say('amara', 'It is slipping! I cannot ...', { emotion: 'shock' }), sfx('metal_bang'), ...samDies, say('amara', 'Two doors. Two people.', { emotion: 'cold', shot: { on: 'amara', size: 'extreme' } }), fx(rel('amara', { fear: 8 }))]),
          ] }),
          opt('refuse', 'Nobody goes in.', { cost: 'Sam will die, and everyone here will know who said it.', fx: [set('trapped_fate', 'refused'), rel('daniel', { trust: -18, resentment: 20 }), rel('adrian', { respect: 8 }), rel('sofia', { respect: 6 }), rel('claire', { fear: 8 })], steps: [
            say('daniel', 'Move out of my way.', { emotion: 'angry', shot: { on: 'daniel', size: 'close', move: 'push' } }),
            say('sofia', 'Daniel. We are sixty people and we have one of you.', { emotion: 'desperate' }),
            when(promised('daniel_noone'), [say('daniel', 'One hour ago. You promised me one hour ago.', { emotion: 'shock', to: 'you' }), fx(promise('daniel_noone', 'broken'))]),
            choose({ id: 'c3_last_words', prompt: 'Sam has understood. Sam is looking at you.', options: [
              opt('stay', 'Stay at the door and talk until the end.', { cost: 'You will hear all of it.', fx: [morale(-4), rel('claire', { respect: 6, fear: -6 }), rel('daniel', { resentment: -6 })], steps: [
                you('Tell me about your father.', { emotion: 'sad' }), say('trapped', 'He snores. He says he does not. He ...', { emotion: 'sad', shot: { on: 'trapped', size: 'close' } })] }),
              opt('close', 'Turn the shutter down, so nobody has to see.', { cost: 'Sam will be alone in there.', fx: [rel('amara', { resentment: 6 }), morale(3)], steps: [
                sfx('door_heavy'), say('trapped', 'No. No, do not ... please leave it open.', { emotion: 'afraid' }), say('amara', 'That sound. I know that sound.', { emotion: 'shock' })] }),
            ] }),
            ...samDies,
          ] }),
        ] }),
      fx(done('c3_sam')),
      goto('c3_after'),
    ]),

    // ================================================================ 9
    scene('c3_after', 'Who stays', [
      stage('calder_ops', { mood: 'lamplight', ambience: 'generator_room', music: 'sorrow', view: 'wide', cast: {
        daniel: { mark: 'door', emotion: 'tired' }, sofia: { mark: 'generator', emotion: 'tired' }, amara: { mark: 'table', emotion: 'tired' }, halloran: { mark: 'console', emotion: 'tired' }, adrian: { mark: 'glass', emotion: 'cold' }, maya: { mark: 'shelves', emotion: 'suspicious' }, passenger1: { mark: 'cage', emotion: 'afraid' }, claire: { mark: 'bunk', emotion: 'tired' } } }),
      when(has('trapped_alive'), [
        act('claire', { mark: 'shelves' }), act('trapped', { mark: 'bunk', pose: 'sit', emotion: 'sad' }), fx(status('trapped', 'nearby')),
        when(has('c3_sam_lie'), [say('trapped', 'You are the voice from the phone. You said he was coming.', { emotion: 'suspicious', to: 'you' })]),
        when(has('c3_sam_truth'), [say('trapped', 'You are the voice from the phone. You had his phone. You did not say why.', { emotion: 'suspicious', to: 'you' })]),
        say('trapped', 'My father has grey hair and a red bag. Did anybody see him?', { emotion: 'worried' }),
        choose({ id: 'c3_father', prompt: 'Nobody else answers.', options: [
          opt('unseen', '"No. I did not see him. I am sorry."', { if: not(has('c3_father_seen')), fx: [rel('claire', { trust: 2 })], steps: [say('trapped', 'Then I will wait here. Somebody has to open the door when he knocks.', { emotion: 'cold' })] }),
          opt('truth', '"He died near the glass. He was coming to you."', { if: has('c3_father_seen'), fx: [rel('claire', { respect: 5 })], steps: [say('trapped', 'He was coming back?', { emotion: 'sad' }), say('trapped', 'Then I am staying here with him. Somebody should answer the radio anyway.', { emotion: 'cold' })] }),
          opt('later', '"Rest first. We will talk later."', { fx: [morale(1)], steps: [say('trapped', 'That means yes. People only say "later" when it means yes.', { emotion: 'sad' }), say('trapped', 'I am staying here. If a plane calls, I will answer.', { emotion: 'cold' })] }),
        ] }),
      ], [
        narr('For a long time the only sound is the generator.'),
        when(is('trapped_fate', 'refused'), [say('claire', 'I am not saying you were wrong. I just cannot look at you today.', { emotion: 'sad', to: 'you' })], [say('claire', 'You tried. I want to say it out loud, because nobody else will.', { emotion: 'sad', to: 'you' })]),
      ]),
      when(has('daniel_burned'), [
        say('sofia', 'His hand. With medicine he keeps all of it. Without it, he keeps most of it.', { emotion: 'cold' }),
        say('daniel', 'Save it for somebody who needs it.', { emotion: 'pain' }),
        choose({ id: 'c3_burn', prompt: 'Daniel will not look at the hand.', options: [
          opt('use', 'Use the medicine. That is an order.', { need: resIs('medicine', '>=', 1), lockedText: 'There is no medicine left.', cost: '1 medicine.', fx: [res('medicine', -1), rel('daniel', { trust: 8, loyalty: 8 }), rel('sofia', { trust: 5 }), inc('led_group')], steps: [say('daniel', 'My sister gives orders like that.', { emotion: 'tired' })] }),
          opt('gel', 'Use your own first aid kit.', { if: holds('first_aid'), cost: 'You lose the kit.', fx: [loseItem('first_aid'), rel('daniel', { trust: 10 })], steps: [say('sofia', 'Burn gel. This will do. This will hurt, but it will do.', { emotion: 'relieved' })] }),
          opt('save', 'Do what he says. Keep it.', { cost: 'He has two hands today.', fx: [rel('daniel', { respect: 4, resentment: 5 }), rel('sofia', { trust: -4 }), morale(-3)], steps: [say('sofia', 'He always says that. It is never a medical opinion.', { emotion: 'angry' })] }),
        ] }),
      ]),
      say('sofia', 'I looked at the skin on the ones who died here. I have seen it before.', { emotion: 'worried', whisper: true, to: 'you' }),
      you('Yesterday?', { emotion: 'suspicious' }),
      say('sofia', 'No. Years ago. On paper. Ask me when I have slept.', { emotion: 'cold' }),
      music('unease'),
      say('halloran', 'When it is dark again, we fly west. I will not order anyone onto that plane.', { emotion: 'tired' }),
      say('passenger1', 'Here we have a roof and a door. What do you have? One good engine?', { emotion: 'afraid' }),
      say('amara', 'I have food for seven. I can make it food for thirty, for one week. Not for sixty.', { emotion: 'tired' }),
      say('maya', 'So half of us must go, and nobody wants to say which half.', { emotion: 'cold' }),
      when(all(is('trapped_fate', 'refused'), not(has('trapped_alive'))), [say('passenger1', 'And if I get stuck somewhere, will you close the shutter on me too?', { emotion: 'angry', to: 'you' })]),
      when(has('trapped_alive'), [say('passenger1', 'You went into the light for a stranger. That is why I am asking you.', { emotion: 'sad', to: 'you' })]),
      say('adrian', 'They will do whatever you say, {name}. So say something useful.', { emotion: 'cold', whisper: true }),
      choose({ id: 'c3_speak', major: true, prompt: 'Sixty tired people. Stay at Calder, or fly on? They want to hear it from you.',
        stakes: ['Calder has walls. It does not have food for everybody.', upThere, 'Some of them will die of this decision. You do not know which ones.'], options: [
          opt('truth', '"Our landing was planned. Somebody wants this plane."', { need: any(knows('calder_log'), knows('pell_story')), lockedText: 'You have no proof that the landing was planned.', tag: 'evidence', cost: 'Afraid people will not get on it.', fx: [inc('shared_evidence'), rel('maya', { trust: 10, respect: 8 }), rel('adrian', { resentment: 8 }), souls(-25), morale(-6)], steps: [
            say('passenger1', 'Then I am not getting back on. Not for anybody.', { emotion: 'shock' }), say('maya', 'You just made it harder for us. Thank you.', { emotion: 'warm' })] }),
          opt('west', '"The plane is ready. West is safer. Come with us."', { cost: 'More people, more mouths, and you leave out what you do not know.', fx: [souls(-18), rel('elena', { trust: 5 }), morale(6)], steps: [
            say('passenger1', 'You are sure?', { emotion: 'worried' }), you('I am sure.', { emotion: 'cold' }),
            when(any(knows('calder_log'), knows('pell_story'), has('c3_saw_log')), [say('maya', 'You left something out.', { emotion: 'cold', whisper: true }), fx(inc('hid_evidence'), rel('maya', { trust: -9 }))])] }),
          opt('free', '"I do not know. Nobody does. Choose for yourselves."', { cost: 'Families will split in front of you.', fx: [souls(-22), rel('marcus', { respect: 7 }), rel('claire', { respect: 5 }), rel('daniel', { resentment: 4 })], steps: [
            say('passenger1', 'That is the first thing I believe today.', { emotion: 'tired' }), think('A husband and wife divide one bag. They do not fight about it.')] }),
          opt('useful', '"The strong ones fly. The sick are safer here."', { cost: 'You decide who is strong.', fx: [souls(-27), res('food', 2), inc('led_group'), rel('adrian', { respect: 10 }), rel('claire', { fear: 10, resentment: 10 }), rel('sofia', { resentment: 8 })], steps: [
            say('claire', 'You are pointing at people. Do you see your hand? You are pointing.', { emotion: 'shock' })] }),
        ] }),
      when(is('c2_ration.worst', 'young'), [say('claire', 'The children come with us. And this time they eat first. I am not asking.', { emotion: 'cold' })]),
      goto('c3_price'),
    ]),

    // ================================================================ 10
    scene('c3_price', 'The same fuel', [
      stage('calder_ops', { mood: 'lamplight', ambience: 'generator_room', music: 'tension', view: 'generator', cast: { amara: { mark: 'generator', emotion: 'worried' }, halloran: { mark: 'table', emotion: 'tired' }, adrian: { mark: 'glass', emotion: 'cold' }, claire: { mark: 'bunk', emotion: 'worried' }, priya: { mark: 'console', emotion: 'tired' } } }),
      when(is('pell_fate', 'rescued'), [
        when(all(is('d.c3_crush', 'lift'), is('t.c3_pell_heart', false)), [act('pell', { mark: 'cage', pose: 'sleep' })], [act('pell', { mark: 'cage', pose: 'sit', emotion: 'tired' })]),
      ]),
      when(has('c3_stole'), [say('amara', 'Somebody opened my cage last night. I am not asking who. I am looking at who.', { emotion: 'cold' }), fx(rel('amara', { trust: -6 }))]),
      say('halloran', 'We have to talk about fuel, and nobody is going to like it.', { emotion: 'tired' }),
      say('halloran', 'One tank. If I take all of it, we reach the next place, and maybe the one after.', { emotion: 'tired' }),
      say('amara', 'And the generator stops. No light, no pump, no heat. For your people too. They are staying here with mine.', { emotion: 'angry' }),
      say('adrian', 'People in a building can walk. People in the air cannot.', { emotion: 'cold' }),
      when(is('pell_fate', 'rescued'), [when(not(all(is('d.c3_crush', 'lift'), is('t.c3_pell_heart', false))), [say('pell', 'I spent a day without light. Ask me what it is worth.', { emotion: 'tired' })])]),
      choose({ id: 'c3_fuel', major: true, prompt: 'The plane and the generator drink the same fuel. How much do you take?',
        stakes: ['About twenty of your own passengers are staying.', upThere, 'What you do not take, you will miss later.'], options: [
          opt('took', 'All of it.', { cost: 'They will have light for two days.', fx: [set('calder_deal', 'took'), rel('amara', { resentment: 20, trust: -15 }), rel('adrian', { respect: 8 }), rel('claire', { trust: -6 }), morale(-6)], steps: [
            when(has('c3_fuel_ok'), [fx(res('fuel', 3))], [fx(res('fuel', 2))]), sfx('generator_cough'), say('claire', 'Two days. Did you say it to their faces, or only to the pilot?', { emotion: 'cold' })] }),
          opt('fair', 'Half.', { cost: 'Both sides will be short.', fx: [set('calder_deal', 'fair'), rel('amara', { trust: 6, respect: 8 })], steps: [
            when(has('c3_fuel_ok'), [fx(res('fuel', 2))], [fx(res('fuel', 1))]), say('halloran', 'Half a tank. Then we land wherever we find lights, and we say please.', { emotion: 'worried' })] }),
          opt('gave', 'Only what they can spare.', { cost: 'One strong wind, and you do not arrive.', fx: [set('calder_deal', 'gave'), res('food', 2), res('water', 1), rel('amara', { trust: 16, loyalty: 12 }), rel('adrian', { resentment: 8 }), rel('claire', { trust: 6 }), morale(5)], steps: [
            when(has('c3_fuel_ok'), [fx(res('fuel', 1))]), say('priya', 'I can fly a kind plane. I cannot fly an empty one.', { emotion: 'worried' }), say('amara', 'Then take food. Do not argue. Take it.', { emotion: 'warm' })] }),
        ] }),
      when(has('c3_filter'), [say('priya', 'The new filter fits. Both engines are ours again.', { emotion: 'relieved' })], [say('priya', 'I cleaned the old filter with my shirt. It will work. It will also drink more.', { emotion: 'worried' }), fx(res('fuel', -1))]),
      // Amara: come or stay
      when(any(has('c3_blackmail'), is('calder_deal', 'took')), [
        say('amara', 'You will ask me to come with you now. You need somebody who knows airports.', { emotion: 'cold' }),
        say('amara', 'No. Somebody has to sit in the dark with them.', { emotion: 'cold', shot: { on: 'amara', size: 'close' } }),
        fx(status('amara', 'left', 'Stayed at Calder')),
        when(promised('amara_pell'), [fx(promise('amara_pell', 'kept'))]), exit('amara'),
      ], [
        when(not(has('amara_secret')), [
          say('amara', 'Before you say anything kind to me. Owen Pell did not get lost. I locked him out.', { emotion: 'sad' }),
          say('amara', 'Nine seconds. Then he stopped knocking. Nobody else knows.', { emotion: 'cold' }),
          think('Last night, in the pipes. Three knocks. A pause. Three knocks.'),
          fx(set('amara_secret')),
          choose({ id: 'c3_amara_late', prompt: 'She has never said it out loud before.', options: [
            opt('promise', '"I will not tell anyone. You will, when you are ready."', { tag: 'promise', fx: [promise('amara_pell'), rel('amara', { trust: 12, loyalty: 10 })], steps: [say('amara', 'You did not say it was fine. Thank you for that.', { emotion: 'tired' })] }),
            opt('knock', '"We heard knocking last night. You said it was the pipes."', { fx: [rel('amara', { resentment: 6, fear: 8, respect: 4 }), morale(-3)], steps: [say('amara', 'I know what I said.', { emotion: 'shock' })] }),
          ] }),
        ]),
        when(has('c3_exposed'), [say('amara', 'They put my coat outside the door. Nicely folded.', { emotion: 'sad' })], [say('amara', 'I know every airport from here to the sea. And I know these people.', { emotion: 'tired' })]),
        when(has('c3_card'), [when(is('pell_fate', 'rescued'), [say('amara', 'Owen saw me holding his card. He said, "I wanted to give it with cake." We both looked at the wall.', { emotion: 'sad' })], [say('amara', 'I read his card again. "You run this place better than the boss." He signed it the day before.', { emotion: 'sad' })])]),
        when(has('c3_card_hidden'), [think('Seven people signed a card for her. It is still in locker 8. I do not tell her.')]),
        choose({ id: 'c3_join', prompt: 'You could use her. So could they.', options: [
          opt('come', '"Come with us."', { cost: 'Calder loses the only person who knows how it works.', fx: [status('amara', 'aboard'), souls(1), rel('amara', { trust: 8, loyalty: 6 })], steps: [
            say('amara', 'I leave the keys on the table. If I hold them, I will not go.', { emotion: 'sad' }), sfx('keys'), when(not(is('pell_fate', 'rescued')), [fx(morale(-3))])] }),
          opt('stay', '"They need you more than we do."', { cost: 'You fly on without a guide.', fx: [res('food', 2), res('battery', 1), rel('amara', { respect: 8 })], steps: [
            say('amara', 'Next time you land somewhere, knock three times. Somebody might open.', { emotion: 'warm' }), exit('amara'), fx(status('amara', 'left', 'Stayed at Calder')), when(promised('amara_pell'), [fx(promise('amara_pell', 'kept'))])] }),
        ] }),
      ]),
      music('sorrow'),
      narr('More than twenty people carry their bags to the bunks. A man I never spoke to shakes my hand. He says "good luck", and we both hear what he does not say.'),
      say('claire', 'Two children are staying. I asked their mothers to say their names to me. So that I have them.', { emotion: 'sad' }),
      fx(done('c3_ready')),
      when(has('trapped_alive'), [fx(status('trapped', 'left', 'Stayed at Calder'))]),
      when(is('pell_fate', 'rescued'), [fx(status('pell', 'left', 'Stayed at Calder'))]),
      goto('c3_haven'),
    ]),

    // ================================================================ 11
    scene('c3_haven', 'Not supposed to know', [
      stage('cabin', { mood: 'dark', ambience: 'cabin_quiet', music: 'none', view: 'wide_back', cast: { noah: { mark: 'seat_14c', pose: 'radio', emotion: 'afraid' }, maya: { mark: 'seat_14d', pose: 'sleep' }, victor: { mark: 'seat_7d', pose: 'sit', emotion: 'cold' }, walter: { mark: 'seat_3a', pose: 'sleep' }, elena: { mark: 'aisle_front', emotion: 'tired' } } }),
      say('elena', 'Every shade closed. Tape on the edges. Nobody opens anything until tonight.', { emotion: 'tired' }),
      think('The plane stands in the hangar like an animal in a box. Outside, it is a beautiful morning. You can hear it. Birds, and then no birds.'),
      when(moraleIs('<=', 35), [think('Nobody says good night. Nobody has said it since Vesper.')]),
      when(relIs('daniel', 'resentment', '>=', 30), [think('The seat next to me is empty. Daniel chose the floor.')], [think('I wake up under a jacket that is not mine. It smells of smoke and hand soap. Daniel.')]),
      fx(hp(10)),
      say('noah', 'Are you awake? Do not talk. Just ... listen to this.', { emotion: 'afraid', whisper: true }),
      task({ kind: 'radio', id: 'c3_radio', title: 'Noah\'s radio', brief: 'Two people are talking under the static. Find them before they stop.', level: 2, message: 'The passengers are not supposed to know about Haven Point.' }, [
        when(is('d.c3_reply', 'nobody'), [say('radio', 'Calder says everybody is dead. Calder was very quick to say it.', { emotion: 'cold' })]),
        when(is('d.c3_reply', 'truth'), [say('radio', 'Sixty alive. They told us themselves. They said please.', { emotion: 'cold' })]),
        when(is('d.c3_reply', 'who'), [say('radio', 'Somebody there asked who we are. That one reads things. Find out his name, or hers.', { emotion: 'cold' })]),
        say('radio', '... still on the ground at Calder. And the old man?', { emotion: 'cold' }),
        say('radio', 'Alive. Keep it that way.', { emotion: 'cold' }),
      ], [say('radio', '... at Calder ... until dark ...', { emotion: 'cold' })]),
      cut(
        { shot: { on: 'noah', size: 'extreme', move: 'push' }, dur: 5, sfx: 'radio_click', sub: { who: 'radio', text: 'The passengers are not supposed to know about Haven Point.' } },
        { shot: { on: 'maya', size: 'close' }, dur: 3, acts: [act('maya', { pose: 'sit', emotion: 'suspicious' })], sub: { who: 'maya', text: 'What is Haven Point?', emotion: 'suspicious' } },
        { shot: { view: 'wide_front', move: 'pull' }, dur: 2.6, sfx: 'static_burst' },
        { shot: { on: 'victor', size: 'close', move: 'static' }, dur: 2.4, acts: [act('victor', { emotion: 'worried' })] },
        { shot: { on: 'walter', size: 'extreme', move: 'push' }, dur: 4, sfx: 'stinger_soft', acts: [act('walter', { pose: 'sit', emotion: 'afraid' })] },
      ),
      think('Walter is not asleep. He was never asleep.'),
      when(has('c3_adrian_phone'), [think('And three rows in front of me, a small light goes out under a coat. Adrian has finished typing.')]),
      fx(journal('"The passengers are not supposed to know about Haven Point." Two people on this plane were not surprised.')),
      flash('black', 0.8),
      chapterEnd(),
    ]),
  ],
});
