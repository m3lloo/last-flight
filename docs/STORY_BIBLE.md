# LAST FLIGHT - story bible

Read this whole file before writing. `GAME_DESIGN.md` has the full design; where the two differ, this file wins.
Names, sets, marks and sounds come from `src/story/catalog.ts`. Evidence, items, promises, flags and endings come from `src/story/lexicon.ts`.

## The hidden truth (never told all at once)
- **The Daybreak Event.** Direct sunlight began to kill people. Nobody knows why, and the game never explains it. First deaths happened nine months before the public knew.
- **Project Nightfall.** A secret preservation program. It did NOT cause the Event and does not understand it. It prepared shelters (Haven Point, The Meridian) for selected people and records, and hid the early deaths because its leaders feared panic.
- **Dr. Aldous Wren** started Nightfall. When it became a list of who deserves to live, he walked away and disappeared. He is **Walter Finch**, 71, seat 3A, the kind old man everybody likes. He knows the Meridian doors because he designed them. He is on Flight 702 to reach his daughter **Dr. Iris Wren**, who runs The Meridian. The daughter who never answers his voicemails is Iris. He is ashamed, not evil. He lies by leaving things out, never by joking about it. Leave small honest clues.
- **Flight 702** was used to move eleven chosen people without them knowing. The other passengers were cover, to make the flight look normal. The player is cover: ordinary booking, no connection.
- **Who is on the list:** Walter (KEEP), Tessa (WATCH: she survived nine minutes of sun), Sofia (USE: researched exposure cases), Victor (KEEP), Noah (USE: radio), Marcus (USE: builder), Adrian (paid for his place).
- **Lena Cross**, Daniel's sister, worked the Vesper operations desk. She saw the manifest change and texted everyone she could, including Daniel and the player: "Don't get on that plane." She is the woman pounding on the glass. Daniel read her message and boarded anyway because it said a sick woman on board was being watched, and he wanted to help. He left his sister behind.
- **Jonah Pike**, courier for Nightfall, is the stranger with the bag. The bag holds a light meter and a half-circle badge. He sat in 22C, tore his own row from the manifest, and hid in the hold. The "empty seat nobody remembers" is his. He wants out.
- **Adrian** bought a place from **Gabriel Voss** and promised to deliver "the passenger in 3A". He does not know why 3A matters.
- **Gabriel Voss** runs Blackridge and the aircraft calls. He selects people. He truly believes choosing some is better than losing all. Calm, polite, never shouts.
- **Victor** helped plan the sites years ago. He recognises 3A as Wren and says nothing until trusted.
- **Sofia** once worked on exposure cases, saw reports buried, and quit.
- **Maya** has a recording from five weeks before the Event, and a photo of her sister beside a younger Walter. Her sister Luz is missing.
- **The Meridian.** On the third dawn the people inside believed the sun was safe again and opened the eastern doors. Everyone in the outer hall died. Iris sealed the inner door and recorded the looping message. The eastern doors face the sunrise, take eleven minutes to close, and need someone at the manual wheel OUTSIDE.
- **Station Halcyon** (secret). A western station logged eleven minutes of harmless sun. Real, or a lie? Never answered.

## World rules (never break these)
1. Direct sunlight kills in seconds to minutes. Skin burns white, breath stops. Not gory: light, silence, falling.
2. Night is safe for now. Artificial light is safe. Windows, holes and broken roofs are deadly by day.
3. The plane always runs west, away from the sunrise. By day it hides in hangars or under covers with every shade shut.
4. Nobody has full information. People contradict each other honestly.

## Timeline
| Ch | When | Place |
|---|---|---|
| 1 | Day 1, 17:40 | Vesper International, late low sun, takeoff 19:00 |
| 2 | Night 1, 19:15 | Flight 702 |
| 3 | Night 1, 23:50 to sunrise | Calder International. The day is spent hidden in the Calder hangar |
| 4 | Night 2, 21:30 | Ironhaven Industrial Airport |
| 5 | Night 3 and the following day | Port Saint Oran (the shelter crisis is by DAY: the roof opens and sunlight comes in) |
| 6 | Night 4 | Blackridge Military Airfield |
| 7 | Night 5 | Haven Point |
| 8 | Night 6 to sunrise | The Meridian |

## The people (voice in one line)
- **Daniel** 42: short orders. Says "Listen to me." Hates waiting. Soft only when tired.
- **Maya** 29: dry, quick, asks the question nobody wants. Uses jokes as a wall.
- **Adrian** 51: smooth, complete sentences, never raises his voice. Everything is an offer.
- **Elena** 34: warm and formal at once. Crew phrases crack when she is afraid.
- **Noah** 26: talks too fast, corrects himself, brave by accident. No relation to the other Bennetts (small running joke).
- **Sofia** 38: blunt, exact, no comfort words unless she means them.
- **Marcus** 45: plain, slow, practical. Four years in prison: he signed off a building that fell, and two men died.
- **Claire** 32: gentle teacher voice, steel under it. Raised Ethan since their mother died.
- **Ethan** 21: sarcastic, quick to feel attacked, kinder than he lets anyone see.
- **Victor** 58: few words. Answers a question with a fact, then stops.
- **Amara** 27: capable, tired, honest. Locked a door on Owen Pell the first night to save six others.
- **Gabriel** 46: polite, patient, uses your name too often.
- **Walter** 71: kind, precise, old-fashioned. Calls his daughter every evening. No answer.
- **Tessa** 31: funny when scared. Hides a hospital band.
- **Halloran** 55, captain, dry and steady. **Priya** 33, first officer, sharp, the better pilot in bad weather.
- **Ronan** 49: tired man holding a depot with fourteen people. Not a cartoon villain. **Dace** 24 fixes his pumps and wants to leave.
- **Miriam** 63: a grandmother with rules. **Lila** 8, her granddaughter, sick.
- **Lang** 52: prisoner, once worked under Victor. **Kessler** 57: runs Haven Point, exhausted, exact.

## Economy (all writers follow this)
- Fuel starts at 6. Flight legs are paid in the first scene of the chapter that lands: ch3 -3, ch4 -2, ch5 -2, ch6 -2, ch7 -2, ch8 -2.
  If fuel is too low when a leg is paid, write a short frightening "flying on fumes" variant (hard landing: hp loss, morale loss, maybe souls), never an instant game over.
- Fuel that can be gained, at a price: Calder 0-3, Ironhaven 0-4, Saint Oran 0-1, Blackridge 0-3, Haven Point 0-2.
- Parts, medicine, food, water, battery: small numbers, 0-3 per find. Spending medicine must hurt.
- `souls` = people on board, shown on every chapter card. Chapter 1 ends with exactly 61 (use `souls(61)` once, it starts at 0). Rough targets when each chapter ends: ch2 60, ch3 about 38 (many choose to stay at Calder), ch4 about 31, ch5 about 22, ch6 about 13, ch7 whatever is left.
- Every chapter from 2 to 7 has one `ration` step. Its id is `c2_ration`, `c3_ration` ... Check `is('c4_ration.worst','young')` or `has('c4_ration.short_crew')` later and make it matter: if the crew was shorted, also `inc('crew_tired')`.

## Status rules
- `status(who,'aboard')` = travels with the group. `'nearby'` = with the group but not on the plane yet. When someone leaves, dies, is captured or goes missing, set it. Never let a person who is not here speak or stand on a set. Guard optional people with `when(here('ethan'), [...])`.
- Chapter 1 sets `aboard` for daniel, maya, adrian, elena, noah, sofia, marcus, claire, ethan, victor, walter, tessa, halloran, priya (and jonah as `'missing'`, because nobody knows he is there). Amara joins in ch3 only if she agrees to come.
- **Always alive until chapter 8:** none of the cast is protected, but these limits keep later chapters working:
  - Ch3 may leave Daniel burned, or kill the trapped survivor. No main character dies in ch3.
  - Ch4: Tessa disappears at the end (status 'missing'). One main character may be badly hurt. Nobody of the 12 dies.
  - Ch5: the first deaths. Exactly one of marcus, ethan, claire, walter, elena may be lost at Saint Oran, depending on choices and earlier flags (record in `oran_lost`). A careful, prepared player can lose nobody. Daniel, Maya, Noah, Victor, Sofia, Adrian survive ch5.
  - Ch6: not everyone gets out. One to three people may be 'captured', 'dead' or 'left'. Noah and at least one pilot always get out.
  - Ch7 may lose the betrayer and those who choose to stay (status 'left').
- Children never die on screen or off. Lila, the girl and the "young" group can be in danger, frightened or sick, and they live.

## Making decisions hurt
- Two good things in conflict, or two bad ones. Never good versus stupid. If a playtester would pick the same option every time, rewrite it.
- Say honestly what the player can know (`cost`, `stakes`). Hide what they cannot know. Never punish without a clue that was visible.
- The kind option must sometimes cost a life. The cold option must sometimes save one. Someone we like must argue for each side, and be partly right.
- Big moral decisions: `major: true`, no `seconds`, with `stakes`. Emergencies: `seconds: 8..15` and an `onTimeout` that is a real outcome (you froze).
- Consequences come back later, at least one chapter away. Characters remember specific things: quote what the player did.
- Never tell the player a relationship changed. Show it: a short answer, a moved seat, a look.

## Language
- Simple, spoken English. A player who learned English as a second language must understand every line the first time.
- Short sentences. Most lines under 16 words, never above 30. One idea per line. No rare words, no clever metaphors in a row.
- Tension comes from what people want and will not say, not from adjectives. No speeches. People interrupt, avoid, repeat.
- No clichés ("we have company", "it's quiet, too quiet"), no explaining feelings by name, no narrator telling the player what to feel.
- No swearing stronger than "damn" and "hell". No gore. No sexual content.
