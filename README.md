# Survivor Ledger (Stage 1 engine + Stage 2 screens)

Plain HTML, CSS, and JavaScript. No framework, no build step. `index.html` is the game. `engine-test.html` is the old developer test page. The engine (`js/`) never touches the page; the screens (`js/ui/`) call it.

## Run it

Browsers block loading JSON from a double-clicked file, so use a small local server:

```
python -m http.server 8000
```

Then open `http://localhost:8000/` to play. Fonts (Kalam, Inter) load from Google Fonts, so they need internet; offline you get serif/sans fallbacks. Open `http://localhost:8000/engine-test.html` for the developer page. That page lets you start a book, End Day, radio a contact, visit a location, and answer events. The save lives in local storage under `survivorLedger.save`.

A short intro shows once on the first visit (remembered under `survivorLedger.introSeen`, separate from the save). The "?" button in the header opens "How the book works", a plain rules sheet, and its "Inside cover" link replays the intro.

## Run the tests

```
node tests/simulate.mjs 300
```

Plays 300 bot games for each of four bots (idle, random, smart, feeder) and checks the rules: food and supply ranges, the story schedule, save and reload every day, no unfilled `{placeholders}` in any journal line or ending, and that every game reaches an ending. It also runs about 30 targeted scenarios (every event 7 ending, replacements, confrontations, the stranger flow) and checks the food table. It exits with an error if anything fails.

## Layout

| File | Job |
|---|---|
| `data/game_data.json` | Static content: config, supplies, skills, factions, locations, characters, endings |
| `data/events.json` | The 8 events, the confrontation template, journal lines |
| `js/rng.js` | Seeded random numbers. The generator state is saved, so a reload cannot re-roll |
| `js/state.js` | New Game setup, the story schedule, save and load |
| `js/derived.js` | Calculated values: shown trust, faction standing, hostile list, honest Dam standing |
| `js/effects.js` | The effect operations events use, and ending screens |
| `js/events.js` | Firing events, listing choices, resolving a choice |
| `js/actions.js` | Radio check-in, visit, trade, give help |
| `js/dayChange.js` | The End Day pass (see `DAY_CHANGE_LOGIC.md`) |
| `js/engine.js` | One import for everything the screens will need |
| `index.html`, `css/style.css` | The game page and notebook styling |
| `js/ui/app.js` | State, hash routing, click handling, save after every action |
| `js/ui/views.js` | Functions that return the HTML for each screen and pop-up |

The engine never touches the page. The screens call the functions exported from `js/engine.js` and draw the result.

## GitHub Pages

Everything uses relative paths, so the site works under `/repo-name/`.
