# Data Model (Draft 0.1)

Survivor Network: the JSON that drives the game. Built from `MVP_Planning.md`. The event effect values are approved. The other draft numbers listed below them (trade values, visit finds, odds) were part of the same list and are approved with it.

## Files

| File | Holds | Changes during a game? |
|---|---|---|
| `game_data.json` | Config, supplies, skills, factions, locations, characters, endings | No |
| `events.json` | 8 story events, 1 template event (confrontation), journal lines | No |
| `new_game_state.example.json` | The save file a New Game creates | Yes, saved to local storage after every action |

Rule: static content never gets copied into the save. The save stores ids and numbers only.

## Save file (state)

| Field | Meaning |
|---|---|
| `day`, `actionsLeft` | Current day, actions left today (starts 3) |
| `supplies` | Six counts, never below 0 |
| `flags` | Free-form story switches such as `bridgeOpen`, `damWatching` |
| `schedule` | Days rolled at New Game for events 3, 4, 7, plus `firedEvents` |
| `story` | Villain id, agent ids, which betrayals the player has seen |
| `contacts.<id>` | `known`, `status`, `baseTrust`, `food`, `faction` (visible), `location`, `lastSeenDay`, `tips` (right/wrong), `notes` |
| `journal` | List of `{day, text}`, newest last |
| `pendingEvents` | Events queued by End Day that the player has not played yet (see `DAY_CHANGE_LOGIC.md`) |
| `cooldowns` | Contact id to the day a confrontation can happen again |
| `ending` | null until the game stops |

Not stored, always computed:
- **Shown trust** = base trust + faction standing modifier, clamped 1 to 5.
- **Faction standing** = rounded average base trust of Active members (4.5 and up rounds to 5). 5 = +1, 2 to 4 = 0, 1 = -1.
- **Honest Dam standing** (Exposed check) = same average, using only characters whose `trueFaction` is `dam`.
- **Hostile** = Active or Unknown contact with shown trust 1.
- **Standing text**, the "Looks thin" food labels, and Score ("1 for 1") from `tips`.

Two factions per character: `faction` is what the player sees, `trueFaction` is hidden truth. The `reveal` effect copies `trueFaction` into `faction`. This is how Maya, Static, and Bishop change sides on screen.

## Character facts the model enforces

- 8 characters, 2 skills each, each of the 8 skills held by exactly two people.
- Every populated location gets at least one character. Shelter stays empty. Bishop is always at the Dam.
- Starting ledger: one random character per populated location. Bishop is the Dam's pick.

## Events

Each event has `trigger`, `actors`, `scene`, `choices` (always 3), and per-choice `outcomes` with `effects` and a `journal` key.

| # | Event | Trigger | Choices |
|---|---|---|---|
| 1 | The Bridge Is Safe | Random, days 2 to 8 | Believe, Verify (Go look / Radio / Press), Ignore |
| 2 | Medicine for the Sick | Random, days 3 to 12 | Give, Refuse, Offer a trade |
| 3 | Supplies Go Missing | Scheduled (Static, or replacement) | Confront, Follow quietly, Let it go |
| 4 | The Dam Gets a Visitor | Scheduled (Maya, or replacement) | Confront, Warn the Settlement, Pretend not to know |
| 5 | A Stranger at the Door | Random, days 2 to 14 | Let in, Turn away, Question first |
| 6 | Gone Quiet | When a contact goes Missing | Search, Wait, Write them off |
| 7 | Bishop's Secret | Scheduled, 2+ days after both betrayals | Confront, Flee, Warn |
| 8 | An Offer from the Raiders | Random, days 5 to 14 | Accept, Decline, Report to the Dam |
| T | Confrontation (template, not one of the 8) | On Visit, hostile contact present | Flee, Negotiate, Fight |

Effect operations are listed at the top of `events.json` (`trust`, `trustGroup`, `supply`, `food`, `scoreTip`, `setFlag`, `reveal`, `visit`, `addToLedger`, `removeContact`, `memorial`, `cooldown`, `endGame`, and a few more). The game engine only needs to implement those.

Two journal lines are written by the engine, not by a choice: `e6_open` (when someone goes Missing) and `e7_reveal` (before the Bishop outcome).

## Event effect values (APPROVED by JC)

Event effects (planning doc said "each action has a limited effect" but gave no numbers):

| Event | Choice | Effect |
|---|---|---|
| 1 | Press Dave | Dave base trust -1, no other result |
| 1 | Bridge turns out open | Overpass visits cost 0 Fuel for the rest of the game |
| 2 | Give | -1 Medicine, requester +2 trust, favor owed (flag) |
| 2 | Refuse | Requester -1 trust |
| 2 | Trade | 60%: -1 Medicine, +2 of a random basic supply. 40%: refused |
| 3 | On firing | Lose 1 supply (Scrap 3, Batteries 2, Medicine 1, Fuel 1 weights), agent -1 trust |
| 3 | Confront / Follow | Confront: agent -1 trust. Follow (1 action): 55% clue, 45% lost |
| 4 | Warn | If honest Dam standing is 4+: Dam members +1 trust and a watch flag. Otherwise nothing |
| 5 | Question | Stranger checks out 70%. If not, -1 trust. Reveals skills either way |
| 6 | Search (1 action) | 60% clue, 40% nothing. Missing stays missing |
| 8 | Accept | +1 Fuel, +2 Scrap, Rhea +1 trust, honest Dam -1 trust |
| 8 | Report | Honest Dam +1 trust, Rhea -2 trust |

Other draft numbers:
- Supply trade values (Water 1, Food 1, Medicine 3, Fuel 2, Batteries 2, Scrap 1).
- Visit finds: each location has a chance to yield 1 to 2 of one supply.
- Danger multipliers: Low 0.75, Medium 1.0, High 1.5. Confrontation chance on a Visit: 60%, with a 3-day cooldown per contact.
- Random event odds per day, and the stranger name list.
- Fallback villain (Cade) if no Active contact can be promoted.
- Radio check-in: +1 base trust, once per contact per day.
- Unknown contacts become Active after first radio, trade, or help.

## Decided: only one honest Dam member (option 4)

**DECIDED by JC:** keep Ortiz as the only honest Dam member. Exposed is a hard, fragile win. The options considered were:

Only **Ortiz** is truly Dam. Maya and Bishop are Raiders in secret. The Exposed ending needs honest Dam standing of 5, which means Ortiz's base trust must be 5. If Ortiz is Missing or Dead (starvation counts), Exposed is impossible, and the player can only reach Escape or lose.

Options:
1. **Make Lin Dam.** Lin keeps Scout and Farmer. Traders shrink to Old Tom alone.
2. **Make Old Tom Dam.** Same problem for Traders, but Old Tom's Farmer and Mechanic fit a settlement.
3. **Add a ninth character** (honest Dam, new skills break the "each skill held by exactly two" rule unless two skills are shared).
4. **Keep one honest Dam member on purpose.** Exposed becomes a hard, fragile win. Maybe that is the point.

Option 4 makes the win cost something: you have to keep Ortiz fed and trusted.

## Validation done

JSON parses. Every event has 3 choices. All journal keys resolve. All ending ids resolve. Skill counts, faction ids, location ids, and supply starts match `MVP_Planning.md`.
