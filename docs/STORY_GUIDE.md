# How to write a chapter

A chapter is `src/story/chN.ts`, exporting `chN` made with `chapter({...})`. Import helpers from `../engine/dsl`.
Types in `src/engine/types.ts` are the full reference. Copy this shape:

```ts
import { chapter, scene, title, stage, cut, say, you, think, narr, choose, opt, explore, spot, talk, task, when, fx, rel, set, evid, has, here, goto, sfx, act, chapterEnd } from '../engine/dsl';

export const ch3 = chapter({
  n: 3, title: 'THE FIRST LANDING', place: 'Calder International Airport', time: '23:50', start: 'c3_landing',
  blurb: 'One line for the chapter list.',
  scenes: [
    scene('c3_landing', 'Emergency landing', [
      title(3, 'THE FIRST LANDING', 'Calder International Airport', 'Night 1, 23:50'),
      cut(
        { shot: { view: 'chase', move: 'handheld' }, dur: 4, sfx: 'engine_fail', shake: 0.6 },
        { shot: { on: 'priya', size: 'close', move: 'push' }, dur: 3, sub: { who: 'priya', text: 'Left engine is gone.', emotion: 'afraid' } },
      ),
      stage('calder', { mood: 'night', ambience: 'abandoned_hall', music: 'dread', view: 'wide',
        cast: { daniel: 'center', maya: { mark: 'desk', pose: 'crouch', emotion: 'suspicious' } } }),
      say('daniel', 'Stay close. Nobody walks alone.', { emotion: 'worried', shot: { on: 'daniel', size: 'medium', move: 'push' } }),
      choose({ id: 'c3_split', prompt: 'Forty people are looking at you.', options: [
        opt('stay', 'Keep everyone together.', { fx: [rel('daniel', { trust: 6 })], steps: [ say('daniel', 'Good.') ] }),
        opt('split', 'Split up. We are faster that way.', { cost: 'Someone may get lost.', fx: [set('c3_split_up')], steps: [ say('daniel', 'You own this one, then.') ] }),
      ]}),
      goto('c3_survivors'),
    ]),
  ],
});
```

## Steps
- **Staging.** `stage(set, {mood, cast, ambience, music, view})` changes place (the renderer fades by itself). Call it before anyone speaks in a new place, and list everyone who is present. `act(who, {mark, pose, emotion, look, run})` moves or re-poses someone (they really walk). `exit(who)` removes them. A `cut` shot may use any `view` or character of the CURRENT stage, so put a `stage` before a `cut`.
- **Camera.** Without a `shot`, every line is framed automatically on the speaker, with variety. Set `shot` only when it matters: `{on:'maya', size:'extreme'}` for a lie, `{two:['daniel','adrian']}` for a stand-off, `{over:'victor', on:'elena'}`, `{view:'glass', move:'push'}`.
- **Cutscene.** `cut(...)` is letterboxed and plays alone. Direct it like a film: 4 to 9 shots, 2 to 5 seconds each, cut on action, sound first and picture second, `acts` to move people during a shot, `sub` for lines, `sfx`, `shake`, `flash`, `mood`, `music`. A shot with a `sub` needs at least 1.2 s + 0.33 s per word. Music stopping is stronger than music starting.
- **Emotion and body.** Give `emotion` on almost every line and `pose` when the body changes. Faces are animated, so choose the emotion that is under the words, not the one the words say.
- **`explore`.** First-person walking. `spots` are at the set's named spots, `talks` are characters standing on the stage. `actions: 4` with 7 things to do makes the player choose what to miss: use this often. Mark story-critical ones `must: true`. Give every spot something: supplies, evidence, a person's past, a tool that opens an option three chapters later. No "nothing here".
- **`task`.** Mini-games with a real win and a real lose branch; both continue the story. Never require winning.
  2D anywhere: `wires` (repair), `radio` (tune a signal, `message`), `hold` (hold a door or a bleeding wound), `lock` (pick), `pulse` (CPR rhythm), `valve` (keep pressure in the zone), `steady` (still hands: stitching, cutting), `scan` (find the wrong lines in a document, `lines`), `deduce` (choose the clues that prove a `claim`, `clues`).
  3D: `sunrun` only in `calder` and `meridian_ext`, `sneak` only in `iron_warehouse` and `ridge_tunnel`. Give `from` (mark) and `to` (mark or spot), optional `grab` (spots); a grabbed spot sets flag `t.<taskId>.<spot>`. The matching `stage` must be active.
  A task result is stored as flag `t.<taskId>`.
- **`choose`.** Options can have `if` (hidden unless true), `need` + `lockedText` (visible but closed, so players see what they missed), `cost`, `tag`. The chosen option is stored as flag `d.<choiceId>`. At least one option must always be open.
- **`ration`.** The player divides too little food and water between groups.
- **Words.** `{name}` is the player. `{they} {them} {their} {are} {have}` follow their pronouns (`{They}` for a capital).
- `narr` is rare. `think` is the player's inner voice, short and honest. `message` is a phone text, `alert` an emergency alert.
- End every scene with `goto`, or a choice in which every option has `goto`, or `chapterEnd()`. The last scene of ch1 to ch7 ends with `chapterEnd()`. Only ch8 (and one branch of ch7) uses `ending(id)`.
- The next chapter starts at its `start` scene by itself.

## Rules that the checker enforces
- Scene ids start with `cN_`. Choice, explore, task ids start with `cN_` and are unique in the whole game.
- Flags used in one chapter start with `cN_`. Anything read by a later chapter must be in `FLAGS` in the lexicon. Do not edit catalog or lexicon; if you need something new, say so in your final report.
- People who are dead, missing, captured or gone cannot speak or be on stage.
- Run `npx tsx tools/check-story.ts N` for your chapter: it checks references and plays your chapter 400 times with random starts. Fix every error, and look at the words-per-playthrough and minutes it prints.

## Size of a chapter
- 7 to 10 scenes. One playthrough is about **2,300 to 3,000 words** on screen, so write 5,000 to 7,500 words in all. That is roughly 20 to 25 minutes to play.
- 5 to 7 `major` decisions, 8 to 14 smaller ones, 2 to 4 `explore` sections, 3 to 5 `task`s of different kinds, 4 to 6 `cut` sequences, 1 or 2 quiet scenes where nothing is on fire.
- At least 4 moments that change because of earlier chapters.
