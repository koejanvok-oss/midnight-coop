# Midnight Coop — a turkey stealth escape

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/koejanvok-oss/midnight-coop/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/koejanvok-oss/midnight-coop/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

Entry for the [turkey-run-game-01 bounty on make.fun](https://make.fun/bounty/turkey-run-game-01):
make the best turkey escape game.

## The game

Thanksgiving is coming, and one turkey is not going quietly. **Midnight
Coop** is a top-down night-stealth game: sneak across a dark farmyard,
stay out of the farmer's lantern cone, dodge the glowing oven and the
carving knife on the chopping block, collect 3 golden corn cobs, then slip
through the forest gate to freedom.

- **Stealth, not speed** — the farmer patrols the yard with a lantern.
  Being seen raises the ALERT meter; a full meter means caught and a
  feather lost. Hay bales block his line of sight.
- **Gobble to distract** — click anywhere (or press SPACE) and the farmer
  walks over to investigate the sound, giving you a window to slip past.
- **Hazards** — the oven's heat and the carving knife each cost a feather.
  Three feathers, then it's Thanksgiving dinner.
- **Escalation** — every corn you collect makes the farmer patrol faster
  and spot you sooner. Collect all 3 and the forest gate swings open.
- **Complete game** — title screen, HUD (corn, alert meter, feathers,
  timer, score), caught and escaped end screens, restart, and
  synthesised sound effects (no audio files, no network).

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Sneak (move the turkey) |
| Mouse click / SPACE | Gobble — distract the farmer to that spot |
| ENTER | Start |
| R / click | Play again after an ending |

## Play it

Serve `game/` with any static server and open `index.html` in desktop
Chrome (no network request, everything is local):

```sh
node serve.ts   # http://localhost:8080
```

Screenshot scenes are deterministic: open `index.html?shot=start`,
`?shot=play`, `?shot=alert`, or `?shot=escape`.

## Layout

- `game/` — the playable game (static files, offline)
  - `index.html`, `style.css`
  - `src/config.js` — tuning constants and the night palette
  - `src/world.js` — farmyard layout and geometry
  - `src/farmer.js` — patrol, chase, lantern vision
  - `src/render.js` — all canvas drawing
  - `src/input.js` — keyboard and mouse
  - `src/audio.js` — synthesised sound effects
  - `src/shots.js` — deterministic screenshot scenes
  - `src/main.js` — game loop and rules
- `screenshots/` — real renders of the game's own code
- `main.ts` — the hand-in program (Node 22): copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's library, unchanged

## License

MIT — see [LICENSE](LICENSE).
