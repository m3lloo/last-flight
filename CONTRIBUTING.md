# Contributing to LAST FLIGHT

Thank you for helping. Bug reports, fixes, ideas and better words are all welcome.

> The files in `docs/` and `src/story/` contain **spoilers**. Play the game first.

## Report a bug

Open an issue with the bug form. The chapter, what you saw, your browser and your graphics quality help the most. A screenshot helps too.

## Set up

You need [Node.js](https://nodejs.org/) 22.12 or newer.

```bash
npm ci
npm run dev
```

Then open http://localhost:5299.

## Make a change

1. Make a branch from `main`.
2. Keep the change small and about one thing.
3. Match the style of the code around it.
4. Run `npm test` and `npm run build`.
5. Add a line under **Unreleased** in `CHANGELOG.md` if players will notice the change.
6. Open a pull request.

## Checks

`npm test` runs on every pull request: types, story and all 12 endings. GitHub also builds the game and starts it once.

These checks need Microsoft Edge and a graphics card, so please run the ones that fit your change yourself. Start `npm run dev` first.

| Command | What it checks |
| --- | --- |
| `npm run check:crowd` | Nobody is stuck, inside another person, or a copy of somebody else |
| `npm run check:cull` | Frustum culling saves work and never hides something visible |
| `npm run check:props` | Things in hands do not go through hands, heads or bodies |
| `npm run check:mouse` | The mouse belongs to the game while walking and comes back in menus |
| `node tools/alive.mjs low` | People move in every walking part |
| `node tools/flicker.mjs low 40` | No blank pictures |
| `node tools/sweep.mjs 1,2 low 3` | Opens every scene of these chapters and looks for problems |
| `node tools/play.mjs --chapter=1 --seconds=45` | A bot plays a chapter |

Run `npm run build` first for these two, which test the finished file: `node tools/user.mjs` and `node tools/saves.mjs`.

## Guides

- [Story guide](docs/STORY_GUIDE.md): how scenes and choices are written. The game uses short, simple English.
- [Story bible](docs/STORY_BIBLE.md): the truth of this world.
- [Sets guide](docs/SETS_GUIDE.md): how places are built, and the limits for slow computers.

## Pictures, sounds and fonts

Only add work that you made or that has a free licence such as CC0, MIT or OFL. Write its source and licence in `THIRD_PARTY_NOTICES.md`.

## Licence

By contributing you agree that your work is released under the [MIT License](LICENSE).
