<div align="center">

# LAST FLIGHT

**Every decision has a price.**

A cinematic survival thriller you play in the browser.
61 people, one plane, and a sun that kills.

[![Deploy](../../actions/workflows/deploy.yml/badge.svg)](../../actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-e8b04a.svg)](LICENSE)

**[Play the newest version](../../deployments/github-pages)** · [Download](../../releases) · [What is new](CHANGELOG.md)

![The main menu, with the plane above the clouds at night](docs/screenshots/menu.jpg)

</div>

## The story

You are waiting for an ordinary flight. Then the news says that people are dying in the street, and nobody knows why. Gate 14 is still open.

The plane can only fly at night. It needs fuel, food and a safe place before every morning. You are not the pilot and not a hero. You are a passenger, and people start to ask you what to do.

## Screenshots

| | |
| --- | --- |
| ![An airport hall at sunset, full of travellers](docs/screenshots/terminal.jpg) | ![An old man with a phone, and three possible answers](docs/screenshots/choice.jpg) |
| ![The plane on the ground in the last sun](docs/screenshots/apron.jpg) | ![Inside the plane at night](docs/screenshots/cabin.jpg) |
| ![People around a fire at night](docs/screenshots/yard.jpg) | ![A man speaking in a dark room](docs/screenshots/dialogue.jpg) |

## What is in the game

- **8 chapters and 12 endings.** People remember what you did, and not everybody can be saved.
- **Cutscenes, walking, tasks and danger runs**, with hard choices between them.
- **A living world.** Background people have their own faces, walk around each other, and run when they are afraid.
- **Simple English text.** There are no recorded voices.
- **Runs on many computers.** Choose Low, Medium or High, or let the game decide.
- **Comfort settings.** Turn off countdowns, camera shake and flashing light, or make tasks easier.
- **Private.** Saves stay in your browser. There are no accounts and no tracking.

> The game has flashing light, sudden loud sounds, and a story about death and fear.

## Controls

| Key | What it does |
| --- | --- |
| `W` `A` `S` `D` | Walk |
| Mouse | Look around |
| `Shift` | Run |
| `C` | Stay low, in the parts where you hide |
| `E` | Use, or talk |
| `Q` | List of places and people |
| Hold `X` | Move on |
| `Space` | Continue. Hold it to skip a film |
| `1` to `9` | Choose an answer |
| `J` / `L` | Journal / dialogue log |
| `Esc` | Menu, or back |

## Run it yourself

You need [Node.js](https://nodejs.org/) 22.12 or newer.

```bash
npm ci
npm run dev      # play at http://localhost:5299
npm test         # check types, story and all endings
npm run build    # make the finished game: dist/index.html
```

The finished game is one file. Open `dist/index.html` with a double-click; it needs no server and no internet.

## Put it on GitHub Pages

1. Push the project to the `main` branch of a GitHub repository.
2. Open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Open **Actions > Deploy** and press **Run workflow**. After that, every push to `main` is checked and published by itself.

To make a release with a zip for offline play, push a version tag, for example `git tag v1.0.0` and `git push origin v1.0.0`.

## How it is built

React, Three.js, TypeScript and Vite. Places, sounds and music are made by code while you play.

| Folder | What is inside |
| --- | --- |
| `src/story` | The 8 chapters (spoilers) |
| `src/engine` | Rules, choices, endings and saves |
| `src/three` | Places, people, camera, crowds and culling |
| `src/tasks` | The tasks |
| `src/audio` | Sounds and music |
| `src/ui` | Menus, dialogue and settings |
| `tools` | Checks, test bots and the tool that makes the heads |
| `docs` | Guides, and the full design (spoilers) |

## Help

Read [CONTRIBUTING.md](CONTRIBUTING.md) to report a bug or make a change, and please follow the [code of conduct](CODE_OF_CONDUCT.md).

## Licence

The code and story are released under the [MIT License](LICENSE). Heads and skin come from the free [MakeHuman](https://github.com/makehumancommunity/makehuman) project (CC0). Fonts and libraries are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
