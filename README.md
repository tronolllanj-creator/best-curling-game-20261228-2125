# best-curling-game-20261228-2125

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/tronolllanj-creator/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/tronolllanj-creator/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

# FROSTBITE ALLEY

A fully offline, top-down curling sim with four ends, six stones per team, and true sheet physics: aim, power, and curl shape the shot; sweeping trims curl mid-run so you can sneak a stone into the 12 ring.
You fight a tactical AI rival that tracks the hammer and plays guards, hideouts, and takeouts — or flip on 2P mode for pass-and-play on one keyboard.
Every end scores by the standard closest-to-the-pin rule, the hammer follows the winner, and match play concludes exactly when the score can no longer change.

## How to play
- **Mouse** — aim the broom line; the dotted trajectory previews curl, drag sideways to add hook.
- **Mouse wheel / W & S** — set power (a meter pulses on the deliver zone).
- **Q / E** — switch curl left / right; the meter flashes the hook strength you will throw.
- **Space** — deliver the stone while swinging, then **hold Space** to sweep (friction drops, curl is cut, the trajectory updates live).
- **T** — toggle 2 Player instead of the AI.
- **D** — cycle AI difficulty (Easy, Sharp, Sharpie).
- **P** — pause / resume.
- **R** — restart the match instantly.
- **M** — mute / unmute sheet sounds.

## Scoring
After all twelve stones of an end are settled, count from the pin outward: the team with the closest living stone scores one point for every stone of theirs nearer than the single opponent stone closest to the peg. An end with no team in the house scores zero, and the non-scoring side keeps or takes the hammer for the next end. The first player to lead by more points than remain in play wins; dead-heat four-end matches are settled like real curling — a fifth end is not played, the winner is simply the side with more total points after four.

## Run locally
Any static file server will do — `python -m http.server`, `npx serve`, a Vercel/Netlify drop, or just double-clicking — then open **`game/index.html`** in a modern desktop Chromium, Firefox, or Safari. No build step, no network calls, no assets.

## Structure
- `game/src/main.ts` — boot, load listeners, tick loop, switch between attract / aiming / running / sweeping / settled phases.
- `game/src/physics.ts` — fixed-step sheet: stone inertia, friction, curl (Magnus offset), elastic collisions, hog-line and boundary rules.
- `game/src/stone.ts` — Stone class: position, heading, grip color, ring tier, drawing helpers for the handle and granite shell.
- `game/src/house.ts` — sheets, rings, tee, button, and hot-zone hit tests plus the "inside the four-foot" predicate.
- `game/src/aim.ts` — mouse / wheel / curl input, power meter, and the analytic dotted trajectory preview that the player reads before committing a shot.
- `game/src/sweeper.ts` — hold-to-sweep state machine, friction modifier, curl trim, and the broom-scratch trail the player can see and judge.
- `game/src/end.ts` — stone-settlement, closest-stone scoring, hammer transfer, and end / match transition messages.
- `game/src/ai.ts` — rival brain: house occupancy analysis, hammer-aware targets, guard and burn lines, and a difficulty knob that scales aim error and shot range.
- `game/src/audio.ts` — tiny WebAudio synth for swing ticks, contact clanks, sweep whoosh, and end-scall sounds; fully muteable.
- `game/src/hud.ts` — scoreboard, end label, hammer indicator, messages, and the overlay used for pause and restart.
- `game/src/renderer.ts` — canvas: glossy ice, pebble grain, stone shadows, sweep arcs, and crisp 60 fps composites.
- `game/src/keyboard.ts` — single-key event map; the only place T / D / P / R / M are read.
- `game/src/twoPlayer.ts` — shared-keyboard turn swap and whose-turn colour theming for 2P mode.
- `game/src/types.ts` — public enums and interfaces shared by every module.

## Screenshots
Full-resolution shots of live play live in **`screenshots/`** — a mid-deliver aiming POV, a sweeping moment with the curl trail, and a clean house after a finished end — plus a leaderboard frame from an AI match on Sharp difficulty.

---
<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
