# Starlight Survey — Chart the Kestrel Reach

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Iruwae/best-space-exploration-game-20261204-1200-entry-r2/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Iruwae/best-space-exploration-game-20261204-1200-entry-r2/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete space exploration game for the [make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200). Pilot the survey vessel **Wayfinder** through the unmapped **Kestrel Reach** and chart all six of its worlds before your fuel — or your mission clock — runs out.

## The expedition

Six named worlds, inner to outer: **Pyrrhos** (a scorched rock), **Kargath** (a rust desert world), **Ondarion** (a banded gas giant with a ring and two moons), **Oceara** (a blue ocean world), **Nivalis** (an ice world), and **Veyl** (a far dark world with an anomaly).

The loop is fly, scan, decide, survey, log:

- **Fly** — thrust and drift across the star chart. Every burn costs fuel; far worlds cost more to reach than near ones.
- **Scan** — send out a scan ring (Space). It reveals hidden sites: a buried fuel cache, a derelict ark with a route chart, a storm that never ends.
- **Survey** — approach a world and press E. Surveying pays survey data; outer worlds pay more than inner ones.
- **Log** — every find lands in the discovery log, the expedition's memory.
- **Win** — survey all six worlds and resolve the anomaly at Veyl. **Lose** — run dry between worlds, or let the mission clock expire.

## How to play

Serve the game and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

- **W / ↑** thrust, **A D / ← →** steer, **Space** scan, **E** survey, **click a world** to set course.
- The top bar shows fuel, survey data and the mission clock. The left panel lists every destination with its fuel cost. The right panel is the discovery log. The corner minimap shows the whole system — `?` marks worlds still uncharted.

## How it is built

Plain canvas 2D with a DOM heads-up display — no engine, no network loads, all art drawn in code. Each planet's surface is baked once at load from a seeded-noise routine, then drawn as a shaded disk with atmosphere glow and a terminator shadow. The ship is one consistent silhouette: long hull, swept wings, bright engine flare, tilted when it turns, with a short drift trail.

Source is split into files with one clear job each, under `game/src/`:

| File | Job |
| --- | --- |
| `config.js` | every tuning number and colour |
| `random.js` | seeded random numbers |
| `world.js` | the system, planets, sites, expedition state |
| `flight.js` | thrust, drift, fuel |
| `scan.js` | the scan ring and site reveals |
| `log.js` | the discovery log |
| `planets.js` | bakes each world's surface texture once |
| `render.js` | draws the chart, ship, planets, effects |
| `input.js` | keyboard and mouse |
| `audio.js` | small synthesised sounds via WebAudio |
| `main.js` | wires the loop together |
| `shots.js` | stages the four screenshot states |

`main.ts` at the repository root hands the game in: it copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier` from `vendor/makefun-game.ts`.

## Screenshots

Four real renders of the game, staged through `?shot=`:

1. `1-cover.jpg` — mid-expedition between Kargath and Ondarion
2. `2-scan.jpg` — a scan answering beside Oceara
3. `3-discovery.jpg` — the anomaly resolved at Veyl
4. `4-decision.jpg` — fuel low, two routes, one affordable

## License

MIT — see [LICENSE](LICENSE).
