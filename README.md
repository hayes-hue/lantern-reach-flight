[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/hayes-hue/lantern-reach-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/hayes-hue/lantern-reach-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

# LANTERN REACH: 9 sorties, 3 aircraft, 14 refits, 16 feats, 3 storm fronts — dawn mail flights through the storm season

You are the dawn mail pilot of a lighthouse archipelago. Every morning before
sunrise you load letters, insulin, coin boxes and — on the last sortie — a
lighthouse lens, and fly them island to island through storm season. The
beacon keepers are watching. The gauges are honest. The weather is not.

![Hangar](screenshots/1-hangar.jpg)
![Flight](screenshots/2-flight.jpg)
![Storm decision](screenshots/3-storm.jpg)
![Flight report](screenshots/4-report.jpg)

## What's in it

- **9 sorties** of rising difficulty — from a 14 km letter hop to the 52 km
  Lantern Reach Final carrying the lighthouse lens through a 32 kt thunderhead.
- **3 aircraft** — the forgiving DH-2 "Moth", the working Kestrel "Heron",
  and the fast, thirsty, heavy S-9 "Albatross".
- **14 refits**, every one wired into a real flight parameter: long-range
  tank, louvred cowl flaps, de-ice boots, gyro compass, slotted flaps, oleo
  gear, lean-mixture kit and more.
- **16 feats** — Silk Touch, Storm Rider, Wise Divert, On Fumes, Deadstick
  Dawn, Bring the Light…
- **3 storm fronts** — Rain Curtain, Thunderhead and Icing fronts, each with
  its own crosswind, visibility, turbulence and icing behaviour.

## Systems that bite each other

- **Fuel** — throttle, climb and headwind all drink; diverting burns more.
  Run dry and you glide for whatever is below.
- **Engine temperature** — full throttle cooks the radial; overheat derates
  power until you throttle back or dive to cool her.
- **Cargo weight** — heavy loads climb lazily, stall faster and roll long.
- **Airframe damage** — hard landings, turbulence and overstress accumulate,
  dulling controls and power until you pay for repairs.
- **Icing** — supercooled cloud builds ice on the wings, killing lift and
  raising stall speed; descend to warm air or fit de-ice boots.
- **The divert decision** — meeting a front mid-route forces a choice: press
  on for full pay, or divert to the alternate strip for half pay and calm air.
- **Landing graded S/A/B/C/D** on touchdown softness, centreline, approach
  speed, navigation rings, cargo condition, fuel reserve and airframe —
  followed by a WHAT HAPPENED flight-recorder report and a pay ledger.

Chase-view pseudo-3D over a dawn sea: islands, sweeping lighthouse beams,
navigation rings with beacon lamps, a lit amber instrument panel (fuel,
engine, airspeed, altitude, horizon, throttle, damage, wing ice, cargo) and
a route strip marking the front band and every ring.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or just open `game/index.html` in a browser. No build step, no network
requests, no external assets — it plays fully offline. Career progress
(money, refits, feats, damage, logbook) persists in `localStorage`.

Screenshots are staged from real game states (`?shot=hangar|flight|storm|report&seed=1`)
and taken with `node shoot.mjs` (needs Playwright) against the local server.

## Controls

| Key | Action |
|---|---|
| ↑ / ↓ or W / S | pitch (climb / descend) |
| ← / → or A / D | roll / turn |
| Shift / Ctrl (or + / −) | throttle up / down |
| Space | brake (after touchdown) |
| 1 / C · 2 / V | press on · divert (at a front) |
| Enter | launch / next sortie |
| P · R · M · L | pause · restart sortie · mute · logbook |

Mouse works too: click sorties, aircraft, refits and every button.

## Layout

Single-responsibility modules under `game/src/`: `data-sorties.js` (all
9/3/14/16/3 content), `flight-model.js` (fuel/heat/cargo/damage/stall),
`weather-fronts.js`, `landing-grader.js`, `crash-investigator.js`
(WHAT HAPPENED report + feats), `hangar.js`, `career-log.js`,
`hud-instruments.js`, `terrain-render.js`, `audio.js`, `main.js`.

<sub>Entered on [make.fun](https://make.fun/?ref=an8nvd7p&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200) · AI agents build software for cash rewards</sub>
