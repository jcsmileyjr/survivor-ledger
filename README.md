# Survivor Ledger

A contact manager for the end of the world. You are a former cop that everyone still calls "Officer", keeping a case notebook of the people you meet. Every entry answers one question: can I trust this person with my life?

<img src="docs/images/ledger.png" alt="The Ledger screen on Day 2: supplies across the top, a sticky-note journal line, and contact cards for Maya, Dave and Ortiz with their trust numbers." width="320">

A teaching project. Plain HTML, CSS, and JavaScript. No framework, no build step. `index.html` is the game. `engine-test.html` is the old developer test page. The engine (`js/`) never touches the page; the screens (`js/ui/`) call it.

## Run it

Browsers block loading JSON from a double-clicked file, so use a small local server:

```
python -m http.server 8000
```

No Python? With Node installed, this works too:

```
npx http-server -p 8000
```

Then open `http://localhost:8000/` to play. Fonts (Kalam, Inter) load from Google Fonts, so they need internet; offline you get serif/sans fallbacks. Open `http://localhost:8000/engine-test.html` for the developer page. That page lets you start a book, End Day, radio a contact, visit a location, and answer events. The save lives in local storage under `survivorLedger.save`.

A short intro shows once on the first visit (remembered under `survivorLedger.introSeen`, separate from the save). The "?" button in the header opens "How the book works", a plain rules sheet, and its "Inside cover" link replays the intro.

## Run the tests

Needs Node.

```
node tests/simulate.mjs 300
```

Plays 300 bot games for each of four bots (idle, random, smart, feeder) and checks the rules: food and supply ranges, the story schedule, save and reload every day, no unfilled `{placeholders}` in any journal line or ending, and that every game reaches an ending. It also runs targeted scenarios (every event 7 ending, replacements, confrontations, the stranger flow, arrivals after losses) and checks the food table. It exits with an error if anything fails.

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
| `tests/simulate.mjs` | Bot games and targeted scenarios. Must print `ALL CHECKS PASSED` |
| `tests/runway.mjs` | Balance experiments (how long supplies last) |
| `docs/` | Planning and design docs. `MVP_Planning.md` holds the Decisions Log and is the source of truth for design |

The engine never touches the page. The screens call the functions exported from `js/engine.js` and draw the result.

## GitHub Pages

Everything uses relative paths, so the site works under `/repo-name/`.
