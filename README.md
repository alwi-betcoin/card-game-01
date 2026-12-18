# MOONFALL DUEL

![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/alwi-betcoin/card-game-01/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/alwi-betcoin/card-game-01/reward.svg)

Entry for the make.fun bounty [Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).

A day/night card duel against the Moon Keeper. Every one of the twelve
original cards carries two strengths — a ☀ Day value and a ☾ Night value —
and the moon dial in the middle of the table turns each round
(Day → Dusk → Night → Dawn), flipping which value is live. A Moon Wolf is a
3 by day and a 7 by night, so the game is timing, not just size: hold the
wolf for nightfall, spend the Dawn Knight before the dark blunts it.

- 3 lanes, 20 HP each, energy that grows 3 → 6, 24-card decks
- Affinities told by shape and colour: Sun ▲ gold, Moon ● indigo, Eclipse ◆ teal
- Abilities: Bloom (heal), Spark (hero damage), Echo (draw), Guard (less bleed)
- The Moon Keeper looks one phase ahead and narrates its plan in the battle log
- Title, table, win and loss screens; mouse + keyboard (1-7, A/S/D, Space, R, M)
- Static files only, no network, no dependencies; sounds generated in code

Play: serve `game/` with any static server and open `index.html`.
Hand in: `MAKEFUN_OUTPUT_DIR=out node main.ts` writes `game/`,
`screenshots/` and `dossier.json`.

MIT licensed. Original idea, names, art direction and code.
