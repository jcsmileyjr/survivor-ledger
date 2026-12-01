# CLAUDE.md: Survivor Ledger (Apocalypse Survivor Network)

A small teaching project for JC Smiley's students: a contact manager for the end of the world. The player is an unnamed former cop whom contacts call "Officer". Every field answers one question: **can I trust this person with my life?** The app is "The Ledger", a case notebook.

## How to work with JC
- JC approves decisions in batches. **Propose first, wait for approval, then build.** Draft text (journal lines, endings, screens) is shown for approval before it goes into code.
- Record every decision in `docs/MVP_Planning.md` (Decisions Log and Next Steps).
- Do not delete docs or files without asking.
- Keep replies short and plain. Students will read this code, so favor readable code over clever code.

## Tech rules (DECIDED)
- Plain HTML, CSS and JavaScript. `index.html` is the entry point. **No framework, no build step.**
- ES modules, no dependencies. Hosting is GitHub Pages, so use **relative paths** only.
- The save lives in local storage under the key `survivorLedger.save`.
- Browsers block `fetch` of JSON from `file://`. Test with a server: `python -m http.server 8000`, then open `http://localhost:8000/`.
- Light "paper" theme only. No motion in the MVP.

## Run and test
- Play: `python -m http.server 8000` then open `http://localhost:8000/`.
- Developer page for the engine: `http://localhost:8000/engine-test.html`.
- Tests: `node tests/simulate.mjs 300`. It plays bot games and about 30 scenarios and must print `ALL CHECKS PASSED`. **Run it after every change to `js/` or `data/`.**
- Balance experiments: `node tests/runway.mjs`.
- For UI checks, headless Chrome through Python Playwright worked (`executable_path='/usr/bin/google-chrome'`, args `--no-sandbox`, viewport 390x844). Also check 320px wide for horizontal overflow.

## Layout
| Path | Job |
|---|---|
| `data/game_data.json` | Static content: config, supplies, skills, factions, locations, characters, endings |
| `data/events.json` | The 8 events, the confrontation template, journal lines |
| `js/engine.js` | The one import screens use. The engine is DOM-free |
| `js/state.js`, `rng.js`, `derived.js`, `effects.js`, `events.js`, `actions.js`, `dayChange.js`, `data.js`, `text.js` | Engine parts. See `docs/ENGINE_README.md` |
| `js/ui/app.js` | State ownership, hash routing (`#/ledger`, `#/contact/<id>`, `#/places`, `#/memorial`), click handling through `data-act`, save after every action |
| `js/ui/views.js` | Functions that return HTML for each screen and pop-up |
| `css/style.css` | Notebook styling |
| `tests/` | `simulate.mjs`, `runway.mjs` |
| `docs/` | Planning and design docs (see below) |

Rules for the code: screens never change state directly. They call engine functions, then `commit()` saves and re-renders. Rule errors from the engine show as toasts.

## Docs (read before changing behavior)
- `docs/MVP_Planning.md`: the master plan and the Decisions Log. **Source of truth for design.**
- `docs/DATA_MODEL.md`, `docs/DAY_CHANGE_LOGIC.md`: data shapes and the End Day steps.
- `docs/ENGINE_README.md`: engine overview.
- `docs/game_data.json`, `docs/events.json`: copies of the data. **`data/` in the code folder is the source of truth.**

## Core rules in brief
- 3 actions a day. Radio check-in costs 1 Battery. Visit costs 1 Fuel (free at the Overpass once `bridgeOpen`). Trade and Give help use stock. Reading, notes and browsing are free. End Day ends the day and unused actions are lost. Actions and End Day are blocked while an event is pending.
- Supplies at start: Water 12, Food 12, Medicine 3, Fuel 4, Batteries 4, Scrap 6. Water and Food drop 1 a day. **Either at 0 is the Starvation ending.**
- Trust runs 1 to 5. **Only these raise it:** radio check-in (+1), give help (+1), generous trade (+1), each once per contact per day. **A visit does not raise trust.** Shown trust = base trust + faction modifier (Allied +1, Neutral 0, Hostile -1), clamped to 1 to 5.
- Faction standing = rounded average base trust of Active members (5 Allied, 2 to 4 Neutral, 1 Hostile).
- Contact food: random start 3 to 5, max 5. Normal contacts lose 1 every 2 days. Farmer or Cook contacts lose 1 every 4 days. The villain is exempt. At 0 the contact dies. Giving Food adds 1.
- Missing = 3 days without contact, permanent in the MVP. A visit counts as contact for everyone at that location.
- Story: events 3 and 4 (betrayals) on days 4 to 10 in random order, never the same day. Event 7 (Bishop's secret) comes at least 2 days after both. Five endings: Starvation, Bishop's Victory, Exposed, Escape (needs 5 Fuel), Cornered.
- Exposed uses only honest Dam members. Ortiz is the only one, so Exposed fails if Ortiz is Missing or Dead.

## Voice and style (the App Personality Guide)
First person, short, clipped, dry, observant. A tired former cop writing a daily report nobody will read.
- Keep score and count supplies. Cop vocabulary about one entry in four ("Noted.", "Checks out.").
- **Never** joke when someone dies, lecture the player, break the fourth wall, or use game words (quest, level up, XP, points) or UI words (app, tap, button, turn). No "should have".
- Other characters call the player "Officer". The survivor never names themselves. Journal lines stay first person and do not use "Officer".
- Visual: case notebook. Kalam (handwriting) plus Inter (labels and buttons). Palette paper `#F1E9D6`, manila `#E4CF9E`, ink `#22273A`, pencil `#4D4D4D`, ruled `#9FB4C7`, red pen `#B3261E` (red text `#9E1F18`), highlighter `#F2D95C`, stamp green `#2F5A3F`. Text contrast at least 4.5:1. Body text on clean paper, grunge in margins only. Touch targets at least 44px. Color is never the only signal.
- Ending button label is "Open a new book". The Memorial stays plain, with no stamps or decoration.

## Current task: intro pop-up and rules page
JC approved building both. **Status: text drafted, awaiting JC's approval of the wording. Do not build until he approves.**

**1. Intro (story, 3 short pages, shown once on a new book).** Under 60 words a page. In the survivor's voice. Ends with a "Start the book" button. Replayable later from an "Inside cover" link in Help. Never shown again automatically after the first book. Skippable.

Draft text:
- Page 1: "PROPERTY OF: Officer (ret.)" then "Day 1. Opened a new book. Old habit. Write it down or it didn't happen."
- Page 2: "The badge doesn't mean much now. People still call me Officer. Some say it like a joke. Some say it like a plea. Nobody's keeping records anymore. I am. Names. Skills. Who owes what. Who lied."
- Page 3: "One question runs the whole book. Can I trust this person with my life? Most of what I write down will check out. Not all of it. I'll find out which." Button: **Start the book**.

**2. Rules page (Option B, plain reference).** A clean "form taped inside the notebook", with ruled lines and boxed sections, labeled "How the book works". Plain wording is allowed here because it is a reference, but keep it short and still avoid game words. Reachable any time from the header or Help (add a new rules sheet opened from a header button). Draft sections:
- **Each day:** 3 actions. Radio check-in (1 Battery). Visit (1 Fuel). Trade. Give help. Reading and notes are free. End Day when finished. Unused actions are lost.
- **Trust, 1 to 5:** 1 hostile, 5 ally. It rises one step at a time through radio check-ins, help and generous trades, once per contact per day. Visiting does not raise it. Their faction can add or subtract 1 from the number shown.
- **Supplies:** Water and Food drop 1 a day. Either at 0 ends the book. Medicine, Fuel, Batteries and Scrap are spent on actions and trades.
- **Contacts:** They eat too. A contact with no Food dies. Giving Food feeds them. A hungry contact shows a warning.
- **Missing:** 3 days without contact and a name is marked Missing for good. A visit counts as contact for everyone at that place.
- **Visits:** They can introduce new people and turn up supplies. Hostile contacts may be waiting.
- **When something happens:** It has to be answered before the day moves on.

Do not explain the story (Bishop, event timing, endings). Discovering those is the game. Teach faction and contact concepts in the moment, for example a one-line note on a card, not on this page.

## After this task
Stage 3: play-test on a real phone, polish, deploy to GitHub Pages (relative paths, repo name in the URL). Stretch items live in the Stretch List in `docs/MVP_Planning.md`. They are not in the MVP.
