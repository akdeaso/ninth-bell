# The Ninth Bell

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/akdeaso/ninth-bell/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/akdeaso/ninth-bell/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

An original roguelike deckbuilder for the browser, made for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

**Every card you play tolls again next turn.** Cards you play enter the echo
queue and ring again, free, at the start of your next turn at half strength.
Amplify cards toll at full strength, Crescendo cards toll stronger than you
played them, and Mute cards never toll at all. Climb 15 floors of the foundry
tower — branching map, battles, elites, rest sites, a merchant, strange
events, relics and potions — while enemies telegraph their intents and the
Silencer tries to wipe your echoes clean. At the top waits The Silent Ninth,
the bell that has not rung in a hundred years.

![Combat: hand, energy, enemy intents, the tolling echo queue and the road map](screenshots/1-cover.jpg)

| The branching road up | Elite reward: relic and card choice | The Silent Ninth |
| --- | --- | --- |
| ![Map of 15 floors of rooms ending at the boss](screenshots/2-map.jpg) | ![Choose one of three cards after an elite](screenshots/3-reward.jpg) | ![Boss fight with three echoes tolling](screenshots/4-boss.jpg) |

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no assets to load.

- **Click a card**, then click its target enemy (untargeted cards play at once)
- **Keys 1–9** play cards from hand · **E** or Space ends the turn
- **D** views your deck · **M** mutes the bells · **Esc** cancels targeting

## How it is built

Plain ES modules under `game/src/`, one job each: `cards.js` (27 cards, relics,
potions, card text), `enemies.js` (10 enemies, intent cycles, SVG portraits),
`map.js` (the branching 15-floor road), `combat.js` (the tolling echo engine:
play, toll, enemy intents, statuses), `events.js` (unknown-room stories),
`render.js` (every screen), `audio.js` (synthesized bell tones, no audio
files), `shots.js` (deterministic screenshot states) and `main.js` (run state
and input). `main.ts` hands `game/` and `screenshots/` in with a dossier built
by `vendor/makefun-game.ts`.

MIT licensed. All names, art, sounds and mechanics are original to this entry.
