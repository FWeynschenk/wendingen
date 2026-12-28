# Wendingen

A rhythm game for a phone held sideways. You stand on a platform inside a tower with doors on every side. Enemies step out of its doors on the beat: turn to face them with one thumb, strike with the other, and climb.

*Wendingen* ("turnings") was the magazine of the Amsterdam School, the brick expressionists of the 1910s and 20s. The first four climbs are cut in that style and teach nearly everyone at an easy pace. After that the speed steps up, and every tower brings another outspoken style of architecture and its own print technique:

| Tower | Style | Print | Music | Brings |
| --- | --- | --- | --- | --- |
| The Ship | Amsterdam School | Woodcut | Street organ | Mason, twins, iron owl |
| The Shipping House | Amsterdam School | Woodcut | Harmonium sea march | Bellringer |
| The Dawn | Amsterdam School | Woodcut | Street organ in major | Doors on all eight sides, skipper |
| The Beehive | Amsterdam School | Woodcut | Swarming organ pipes | All of them together |
| The Black Madonna | Czech Cubism | Reed pen | Cimbalom | Speed |
| The Drowned Cloister | Manueline | Copper engraving | Fado guitar | Ring wall |
| The Glass Chain | Alpine crystal | Oil pastel | Glass and synths | More speed |
| The Serpent Roof | Hungarian Secession | Embroidery | A csárdás that speeds up | Everything |

## Play

It is made for https://flwe.nl/wendingen/. Every push to `main` publishes it (`.github/workflows/publish.yml`), without `tools/`, `README.md` and `package.json`.

To run it yourself: `npm start`, then open http://localhost:3014. No build step.

- **Phone:** drag with the left thumb to turn, tap with the right to strike. The dial comes to wherever your thumb lands. The page lies on its side by itself when rotation is locked.
- **Keyboard:** arrows or WASD to turn (two together for a diagonal), space to strike, Esc to pause.
- **Mouse:** point to turn, click to strike.

Difficulty is one slope over all eight towers (`slope` in `src/songs.js`): more enemies, less time to turn, a faster beat and narrower timing, each tower starting a little below the end of the last. The one real jump is where the style first changes. Every fall on a storey gives an extra heart, up to three. Hard mode skips the slope. Any miss ends the streak, also a strike that hits nothing.

## How it works

- `src/songs.js`: the eight tunes as scale degrees, and how a climb is laid out in storeys.
- `src/chart.js`: decides who comes from which door. Same seed, same climb.
- `src/run.js`: the rules and the timing windows, without a screen. Also a bot.
- `src/audio.js`: draws every instrument into buffers before a song starts, then only plays them back.
- `src/gfx.js`, `src/stage.js`: the renderer. One instanced draw for the walls and one batch for the rest.
- `src/main.js`: clock, input and screens.

Everything on screen is printed ahead of time, which is what keeps it fast. The printing press is in `tools/print` (three.js, only used there):

```
node tools/plates.cjs plates        # walls, floors, and every figure from 16 sides
python3 tools/pack.py plates       # packs them into assets/
```

`npm test` checks that every chart is fair, that a perfect player always reaches the top, and that the instruments are in tune. `tools/shots.cjs`, `ui.cjs`, `touch.cjs` and `listen.cjs` need Playwright.
