# Day-Change Logic (Draft 0.1)

What happens, in order, when the player presses **End Day**. Written in plain steps so it can be coded one step per function. Numbers come from `game_data.json`. Rules marked **NEW** are ones I had to add to make the order work. They need your approval.

## Ground rules

- The whole day change runs as one pass. Nothing is shown until it finishes.
- The game saves to local storage **once, at the end of the pass**, and again after every player action.
- Events found during the pass are not played during it. They go into a queue (`pendingEvents` in the save) and play afterward, one at a time. Closing the page mid-queue loses nothing. **NEW:** `pendingEvents` is a new field in the save file.
- If an ending triggers at any step, stop the pass right there and go to the ending screen.
- All probabilities use one random number generator, seeded at New Game and saved, so a reload cannot re-roll anything.

## The steps

**Step 0. Guard**
- If `ending` is already set, do nothing.

**Step 1. Advance the clock**
- `day` goes up by 1.
- `actionsLeft` resets to 3. Unused actions from yesterday are lost.
- Clear the per-day limits (one radio check-in per contact, one visit per location, one trade or help per contact).

**Step 2. Player supplies**
- Water -1. Food -1. Neither goes below 0.
- If water is 0 **or** food is 0, **end the game: Starvation.** The ending text names whichever ran out (water first if both did).
- Starvation wins over everything else on the same day, including scheduled story events.

**Step 3. Contact food**
Only on **even days** (food drops 1 every 2 days).
- For each contact who is known, not the villain, and not Dead or Missing: food -1.
- A contact at food 1 gets the "Looks hungry" flag on their card.
- A contact whose food reaches 0 becomes **Dead** (cause: starvation). Write a plain journal line (no jokes) and move them to the Memorial.
- The villain is skipped. A contact promoted to villain later has their food set to empty on promotion.
- **NEW:** Contacts you have not met yet (`known: false`) do not lose food. Their food stays frozen until they join the ledger.
- **NEW:** Missing contacts do not lose food. They are already out of the game.

**Step 4. Missing check**
- For each known contact with status Active or Injured: if `day - lastSeenDay >= 3`, set status **Missing**.
- This includes the villain. Bishop can only leave the game this way.
- Each contact who goes Missing adds an **Event 6 (Gone Quiet)** to the queue, with that contact as the subject.
- Contacts with status Unknown (met, never contacted) are not checked.

**Step 4b. Arrivals (NEW)**
- Every contact lost to starvation (Step 3) or Missing (Step 4) adds 1 to `arrivals.lost`. At 2, the count resets to 0 and the arrival is due the next day (`arrivals.dueDay`).
- On the due day, if 3 or fewer known contacts are Active or Injured, queue **Event 5 (A Stranger at the Door)**. Otherwise the arrival is skipped and the due day clears.
- Event 5 is reused as it is. Its own random roll (Step 7) is separate and still fires at most once.
- A day with an arrival has no random event (see Step 7).
- Config: `config.arrivals` (`lostToTrigger`, `delayDays`, `maxActive`). Saves without `arrivals` get a fresh counter on the next End Day.

**Step 5. Recompute derived values**
Nothing is stored. Recalculate, in this order:
1. Faction standing for each faction: the average **base trust** of its Active members, rounded to the nearest whole number (4.5 counts as 5).
2. Standing to modifier: 5 = +1, 2 to 4 = 0, 1 = -1.
3. Shown trust for each contact: base trust plus modifier, clamped 1 to 5.
4. The hostile list: Active or Unknown contacts whose shown trust is 1.
5. The honest Dam standing (used only by the Exposed check): Active contacts whose `trueFaction` is `dam`.

This step runs before events so the event rules see today's Dead and Missing contacts.

**Step 6. Scheduled story events**
- If `day` matches `event3Day`, `event4Day`, or `event7Day`, add that event to the queue.
- The schedule rules keep them apart, so at most one scheduled event lands on a day.
- Pick the actors using the **replacement rule**:
  - **Event 3 and 4:** the default agent (Static, Maya). If they are Dead or Missing, a random Active contact not tied to a story event steps in and becomes one of Bishop's agents.
  - **Event 7:** the villain is Bishop. If Bishop is Dead or Missing, promote a random Active contact other than Maya and Static to Raider leader and set their food to empty. The event plays at that contact's location. If nobody can be promoted, create a brand-new Raider leader and queue an Arrival event for them first.
  - Event 7's two agents are the characters whose betrayals fired (including substitutes).
- Mark the event as fired in `firedEvents`, so it can never fire twice.
- Apply the event's `onFire` effects now (for example, event 3 removes one supply). The player's choices play later.

**Step 7. Random events**
- **NEW:** At most **one** random event per day, and **none** on a day when a scheduled story event or an arrival (Step 4b) is queued. This keeps the End Day screen from becoming a stack of pop-ups.
- Make a list of random events that are eligible today: inside their day window, not yet at `maxFires`, and with their actors available (a required contact who is Dead, Missing, or hostile means the event is skipped).
- Shuffle the list. For each event in turn, roll its `chancePerDay`. The first one that succeeds is queued. Stop.
- **NEW:** The chance is multiplied by the danger of the event's location: Low x0.75, Medium x1.0, High x1.5. (Events at the Highway Overpass fire more often.)
- Event 5 (a stranger at the door) is a random event with the Shelter as its location. The stranger knocks at the Shelter but is given a random populated location as their home, so they can be visited.

**Step 8. Order the queue**
Show in this order:
1. Event 6 notices (people who went Missing)
2. The scheduled story event
3. The random event

**Step 9. Write the journal**
- Add today's opening entry, in the survivor's voice, with a supply line.
- Entries for deaths and Missing contacts come first and stay plain.
- Event journal lines are written later, when the player makes a choice.

**Step 10. Save, then show**
- Save the full state.
- Show the **End Day Summary** screen: supplies used, anyone who died or went Missing, anyone hungry, and how many events are waiting.
- Then play the queue, one pop-up at a time.

## What happens after a pop-up choice

Each choice runs in this order:
1. Check the choice's `requires`. Disabled choices cannot be picked.
2. Pay the cost (actions, supplies). A "Verify" choice that costs an action needs `actionsLeft >= 1`.
3. Pick the outcome: first the `when` match, otherwise a weighted roll.
4. Apply the effects, in the order listed.
5. Write the journal line.
6. If an effect is `endGame`, stop and show the ending.
7. Recompute derived values (Step 5), then save.

A confrontation can also fire during the day, right after a **Visit** (see `t_confrontation`). It is not part of the End Day pass.

## During the day (for reference)

Each paid action runs: check cost, spend the action and supplies, apply the effect, update `lastSeenDay`, write the journal line, recompute derived values, save. Free actions only save.

## Edge cases

| Case | What happens |
|---|---|
| Water and food both reach 0 | One Starvation ending. Text names water. |
| Starvation on the day event 7 is scheduled | Starvation wins. Event 7 never plays. |
| A scheduled agent starved the same day | Step 3 runs before Step 6, so the replacement rule sees them as Dead. |
| Two contacts go Missing on one day | Two Event 6 pop-ups, one after the other. |
| The only honest Dam member (Ortiz) is Dead or Missing | Honest Dam standing is empty. Exposed is impossible. Decided: this is intended. |
| The villain goes Missing before event 7 | Event 6 plays for him as for anyone. Event 7 then plays with the promoted villain. |
| Page closed with events still queued | The queue is saved. It resumes on reload. |
| Player ignores everyone for 3 days | Everyone known goes Missing together. Many Event 6 pop-ups. See balance note. |

## Balance note: contact food is harsh

With food 4 and a drop of 1 every 2 days, a contact nobody feeds dies on **Day 8** (4 to 3 on day 2, 2 on day 4, 1 on day 6, 0 on day 8). Betrayals are scheduled for days 4 to 10, so unfed story characters can die before their events. The replacement rule covers it, but the story would run mostly on substitutes.

The player starts with 10 Food and uses 1 a day. Feeding five contacts takes about 2.5 Food a day more. That cannot last.

This matches what you approved (food 0 to 5, start 4, -1 every 2 days) and the tension may be the point. But I would playtest it before locking it in. The numbers live in `game_data.json` under `config.contactFood`, so changing them later is a one-line edit. Likely knobs if it feels too brutal: decay every 3 days, or start food 5.

## Approve or edit (NEW rules)

1. Unmet contacts and Missing contacts do not lose food.
2. At most one random event per day, none on scheduled-event days.
3. Random event chance is multiplied by the event location's danger (0.75 / 1.0 / 1.5).
4. Queue order: Missing notices, then scheduled story event, then random event.
5. `pendingEvents` added to the save file.
6. Starvation wins over anything else on the same day.
7. Food decay uses the day number (even days), not a per-contact timer.
