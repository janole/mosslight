<h1 align="center">Mosslight</h1>

<p align="center">
  <img src="docs/media/hero.avif" width="100%" alt="The red-cloaked traveler crosses the forest by the old aqueduct in a passing shower">
</p>
<!-- Gameplay video: once the MP4 with sound is uploaded as a GitHub attachment, add under the hero:
<p align="center"><a href="ATTACHMENT-URL">▶ Watch gameplay with sound</a></p> -->

<p align="center">
  <a href="https://github.com/janole/mosslight/actions/workflows/pages.yml"><img src="https://github.com/janole/mosslight/actions/workflows/pages.yml/badge.svg" alt="Pages"></a>
  <a href="https://github.com/janole/mosslight/actions/workflows/ci.yml"><img src="https://github.com/janole/mosslight/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-FSL--1.1--ALv2-blue" alt="License: FSL-1.1-ALv2"></a>
</p>

<p align="center"><b>A pixel-art platformer about a red-cloaked traveler catching moths at nightfall.</b></p>

<h3 align="center"><a href="https://janole.github.io/mosslight/">▶ Play in your browser</a></h3>

<p align="center">Desktop browser with a keyboard. Stages alone:
<a href="https://janole.github.io/mosslight/?stage=crossing">Long Crossing</a> ·
<a href="https://janole.github.io/mosslight/?stage=grove">Grove</a> ·
<a href="https://janole.github.io/mosslight/?stage=fallen">Fallen Wood</a> ·
<a href="https://janole.github.io/mosslight/?stage=mountains">High Pass</a> ·
<a href="https://janole.github.io/mosslight/?stage=city">Walled Town</a><br>
Or build <code>dist/index.html</code> and open it offline.</p>

## About

Run, jump and climb through a chapter of hand-placed stages: over a wooden bridge at sunset, across
an aqueduct on hanging ropes, up a ruined tower, while the sun sets, night falls and showers pass.
Swing your net at the moths along the way, and carry a glowworm in a jar to lure the shy rare ones
down. Everything you see and hear, from the art and the pixel font to the music-box waltz, is drawn
or synthesized in code, and the whole game ships as one self-contained HTML file.

## Controls

| Key | Action |
| --- | --- |
| ← → / A D | Move |
| Space | Jump (hold for higher; hold while falling to glide) |
| ↑ / W | Climb handholds, ladders, drainpipes and ropes |
| Shift | Dash |
| X | Swing the net |
| J | Moth journal (← → turn pages, Escape closes) |
| M | Mute |

<details>
<summary>More on moving and the net</summary>

- **Forgiving jumps:** a press just after running off a ledge still jumps, and one just before
  landing jumps on landing.
- **Ropes:** on a rope, Space leaps off in the direction you hold; letting go of ↑ drops you.
- **The net** has three strokes: a forehand on the ground, a serve over the head in the air, and a
  low sweep that scoops up a glowworm on the ground ahead. It can't swing on a rope or while
  climbing.
- **Play pauses** while the journal is open. Mute is kept across reloads where the browser allows.
- The controls bar under the view dims each of move, jump and net once you've used it, then fades
  away. Press a movement key to take over from the demonstration loop.

</details>

## Features

- Five stages in four scenes: forest, deep forest, snowy mountains and a medieval walled town
- A 200-second day from evening sun through night to dawn, and showers that turn to snow up high
- Five moth kinds to catch, two of them rare, a glowworm jar and a journal with a page per species
- A soundtrack that follows the scene, the hour and the weather: a music-box waltz in the wild, a
  folk tune on flute and lute in town
- Crisp whole-pixel art at 480 × 270, scenery painted from code with no image files
- One file, no network: plays offline

<p align="center">
  <img src="docs/media/meadow.png" width="32%" alt="The Grove's meadow at dusk">
  <img src="docs/media/hut.png" width="32%" alt="The hut by the High Pass in falling snow">
  <img src="docs/media/market.png" width="32%" alt="The Walled Town's market street at dusk">
</p>

## Run it locally

```sh
corepack enable
pnpm install
pnpm run dev     # dev server with reload on save
pnpm run build   # writes the single-file dist/index.html
```

Setup, scripts, checks and the pull request flow are in [CONTRIBUTING.md](CONTRIBUTING.md).

## Docs

- [docs/STAGES.md](docs/STAGES.md): the stages, scenes, hours and weather, moths and glowworms, and
  what restarts when
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): the module map, frame loop and invariants

## How it was made

Mosslight is written by AI coding agents in [BotBandit](https://botbandit.dev), a software factory.
I write the plans: what a stage, a moth or a tune should do and look like, split into small work
items. Each item goes to an agent session in its own git worktree, which builds it, runs the checks,
opens a pull request and usually merges it too. I play the result, judge the look and feel, and
answer the questions the agents leave for me when a decision is mine to make.

The checks are the safety net that makes this work: strict TypeScript, lint, and headless browser
runs that play every stage, catch moths, and make sure the scenery tiles paint the same pixels as
whole pictures (see [CONTRIBUTING.md](CONTRIBUTING.md)).

## License

Mosslight is licensed under the [Functional Source License, Version 1.1, ALv2 Future
License](LICENSE) (FSL-1.1-ALv2). Each release becomes available under Apache 2.0 two years after it
is published.
