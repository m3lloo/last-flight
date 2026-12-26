# How to build a set

One file per set: `src/three/sets/<setId>.ts`, `export default defineSet({ id, surface, moods, build(b) {...} })`.
API reference with comments: `src/three/kit.ts` (class `SetBuilder`, `Mood`, `Look`). Working example: `src/three/sets/_example.ts`. How it is shown: `src/three/set.ts`.
Your set must provide **every mark, view, spot and mood** listed for it in `SETS` in `src/story/catalog.ts`. Story writers are using those names right now.

## How it works
- Everything built with `b.box`, `b.cyl`, `b.paint` ... is merged into one mesh. 200 or 2,000 objects cost the same number of draw calls. **So detail is nearly free: use it.** Vertices are the budget.
- `b.light()` lamps are calculated once when the set loads. Use as many as the real place has (20 to 60 is fine). Four channels (`main`, `accent`, `alarm`, `sun`) can be dimmed, tinted and made to flicker per mood. Put things that change together in one channel. Glowing surfaces (`glow`, `ch`) follow their channel.
- `b.key()` is the one real light with moving shadows. Aim it where the marks are.
- Things that move: `b.mover(fn, pivot)` + `b.each`. Things that differ per mood: channels first, then `b.onMood`.
- Metres, y up. Floor at y = 0 everywhere a person walks (no walkable stairs or slopes). Angles in radians. Yaw 0 faces +z.
- People are 1.6 to 1.9 m. Seats 0.43 to 0.48 m high, doors 2.1 m, tables 0.74 m, counters 1.05 m, ceilings 2.6 m (small) to 12 m (halls).

## Look
- Realistic, cinematic, lived-in. Palette of the game: deep charcoal, cold blue nights, muted grey airports, warm amber where humans are safe, red only for alarms, pale white for deadly daylight.
- Think like a cinematographer: pools of light with real darkness between them, a warm light against a cold one, a bright background behind dark figures, something close to the lens. Ambient low. Never evenly lit. Faces at the marks must still be readable (check with `marks=1`).
- Tell the story with objects: what people dropped, tried to repair, wrote on the wall, stacked against a door. Every set needs a silhouette you would recognise and at least 5 small discoveries.
- Break up big flat surfaces: skirting, panels, pipes, cables, vents, seams, stains, posters, signs. Use `grain` on every large surface, `bevel` 0.01 to 0.04 on furniture near the camera. No plain untextured walls, no floating or intersecting objects, no z-fighting (keep flat things 1 to 2 cm apart, use `paint` for flat details).
- Signs use invented names only (no real brands, airlines or airports).
- `far` must cover what you show. Outdoor sets need a horizon: distant buildings, hills or lights in fog.

## Gameplay
- Marks: at least 0.9 m apart, on free floor, inside the walkable area or on a seat, facing something sensible (usually each other or the centre). Never inside objects. Leave about 1.5 m of free space in front of each mark for the camera.
- Views: composed establishing shots with foreground, subject and depth. Use the names' meaning. fov 30 to 60. Camera not inside anything.
- Spots: `pos` on the real object, `stand` on free walkable floor within 2 m, so a player can reach it. Every spot must look like what it is called.
- Walk area: rectangles joined together, with no unreachable pockets. Doorways at least 1.2 m wide. Colliders come from `solid` boxes; small clutter should be `solid: false`. Check with `top=1`.
- `sunrun` sets need 6 to 10 `sunZone`s that make a real route puzzle between the marks used (period 4 to 8 s, light on for 35 to 60 percent, always a possible safe path), with a `b.shaft` in channel `sun` where the light falls. `sneak` sets need 3 to 5 `patrol` routes on free floor, with cover (boxes higher than 1.4 m) to hide behind.
- `b.label` may hold a place name from the story (for example on the terminal building of `apron`). Use it in signs when present.

## Budgets (check `window.info` with q=low, medium, high)
- Static vertices: low under 45k, medium under 90k, high under 160k. Build time under 900 ms on high. Draw calls under 45 without people, 16.7 ms frames at 1280x720 on high.
- `b.screen` at most 4 per set, `fps` at most 8, small `px`.
- Use `b.q` to drop tiny things on low.

## Look at your work
`node tools/shoot.mjs "dev.html?set=terminal&mood=dusk&view=wide" shots/<your folder>/a.png "dev.html?..." shots/.../b.png --do="window.info"` renders several pages with one command (much faster than separate runs), then open the images with the Read tool.
Other options: `marks=1` (people on all marks, labels), `top=1` (plan), `eye=x,y,z&at=x,y,z&fov=40` (free camera), `q=low|medium|high`, `t=12` (frozen time), `label=Text`. `info.missing` must be empty.
The dev server runs on port 5299. Do not start or stop it.
