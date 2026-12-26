# Changelog

All important changes to this project are written here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.0.0] - 2026-12-26

The first public version.

### Added

- The complete story: 8 chapters, 12 endings, branching choices and a cast of 37 people.
- Cinematic intro, cutscenes, walking parts, tasks, danger runs and timed emergencies.
- Main menu, character creation, chapter select, endings list, journal, dialogue log and settings.
- Saves in the browser with localStorage. No account and no server.
- Sound and music made by code with Web Audio.
- Low, Medium, High and automatic graphics quality.
- Realistic heads and skin based on the MakeHuman project, with faces that move and speak.
- Background people who each have their own face, hair, height and clothes.
- People who walk around each other, wait when there is no room, and run in a panic.
- Frustum culling: places are cut into blocks, and blocks outside the view are not drawn.
- Automatic checks for the story, endings, crowds, culling, hands and props, blinking, mouse and saves.
- GitHub Actions that check every change and publish the game to GitHub Pages.

### Fixed

- One black frame each time the picture changed its sharpness.
- The mouse pointer staying visible while walking.
- Cameras moving into walls and ceilings.
