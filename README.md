# Helios Drift

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/fynix39/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/fynix39/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A space exploration game built for the [make.fun "Make the best space exploration game" competition](https://make.fun/c/best-space-exploration-game-20261204-1200).

## The game

You are the survey crew of the **Helios Drift** expedition, mapping sector
7-Gamma — a stretch of space nobody has charted. Fly your ship between
twelve named worlds and eight deep-space sites, scan what you find, and
bring the chart home.

- **10 survey contracts** — from "First Light" to "The Full Chart", each
  asking you to scan two sites and each paying out in credits.
- **3 ships with real trade-offs** — the fast, fragile Kestrel scout; the
  slow, tanky Mule hauler; the far-seeing Argus science hull.
- **Systems as gameplay** — fuel is a route decision, hull is a gamble
  around radiation clouds and asteroid fields, and helium-3 plus recovered
  artefacts are the economy that buys refits.
- **Refits** — four upgrade tracks (ion drive, hull plating, deep scanner,
  fuel tanks), three levels each, bought at stations with survey credits.
- **A crew with a story** — Captain Mara Voss, the ship AI ORACLE,
  Engineer Ilya Sorren and Dr. Anouk Reyes write every discovery into the
  ship's log. The log is the record of what was found.

## Play

Open `game/index.html` in a desktop browser — no build step, no network,
no install. Keyboard and mouse:

| Key | Action |
| --- | --- |
| W / ↑ | Thrust |
| A / D or ← / → | Turn |
| S / ↓ | Brake |
| Space | Scan a site in range |
| Click | Set a course to a site or waypoint |
| M | Sector map |
| F / R / H | Refuel / repair / sell helium-3 (docked) |
| B | Refit bay (docked) |
| P | Pause |

Dock at Helios Gate or Waystation K-7 to refuel, repair, sell helium-3 and
buy refits. Finish all ten contracts to complete the sector survey.

## Layout

- `game/` — the game itself: `index.html` plus one module per job under
  `src/` (sector generation, ships, contracts, crew log, rendering, the
  simulation, audio, bootstrap). Pure Canvas 2D, no libraries, no assets.
- `screenshots/` — four renders of the game's own code, taken in a browser.
- `main.ts` — the hand-in program (Node 22, standard library only): copies
  `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Run the hand-in locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Serve the game while developing with any static server, for example
`python3 -m http.server` from `game/`, then open `http://localhost:8000`.

## License

MIT — see [LICENSE](LICENSE).
