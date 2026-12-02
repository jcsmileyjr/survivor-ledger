# MVP Planning: Apocalypse Survivor Network

A contact manager for the end of the world. Contacts are survivors, and every field answers one question: **can I trust this person with my life?**

**Time model:** In-world day counter. The user has **3 actions per day** and presses "End Day" to advance. Day change triggers supply use, decay, and events.

**Legend:** **DECIDED** = confirmed by JC (this includes the items first drafted as proposals and since approved). *(MVP)* = first build. *(Stretch)* = later.

---

## Decisions Log

| Area | Decision |
|---|---|
| Build order | Mockups for Event, End Day, Memorial and Locations skipped. The UI is built directly in HTML/CSS. |
| Events | 8 events for MVP. Every event offers a choice. |
| Skills | Two skills per character. Skills are present or absent (no levels). |
| Status | 3 days without contact turns Active into Missing. Dead stays dead. Hostile contacts can return. |
| Supplies | Player consumes supplies daily. Fixed quantities. |
| Locations | Map is a simple list. Locations affect events. |
| Characters | Names fixed. Bishop has a secret. Static betrays. Maya betrays. |
| Factions | Contacts can change factions mid-game. Faction standing affects trust. |
| UI | Mobile-friendly first. |
| Actions | 3 actions per day. |
| Arrivals | Decided after a game where everyone went missing. Every 2 contacts lost (Missing or starved, both count) brings a stranger the next day, then the count restarts. Arrivals only fire while 3 or fewer contacts are Active. It reuses Event 5 unchanged, and Event 5's own random roll stays separate. No random event on an arrival day. A total cap per game is on the Stretch List. |
| Stranger names and homes | Stranger name list extended from 6 to 15. A stranger still knocks at the Shelter but now lives at a random populated location (the Shelter has no residents, so a stranger there could never be visited). |
| Intro | JC approved the 3-page intro text exactly as drafted in CLAUDE.md. Shown once on the first visit, with Next, Skip and "Start the book". Page 3 has a quiet "How the book works" link. Replayable from "Inside cover" on the rules page. Never covers an ending or a waiting event. |
| Intro memory | `survivorLedger.introSeen` is its own local storage key, outside the game save, so "Open a new book" never brings the intro back. |
| Rules page | JC approved Option B: a plain reference form, "How the book works", with boxed sections. No story, Bishop, event timing or endings. Numbers are read from the loaded data (actions per day, Missing days, daily Water and Food use). |
| Rules button | A "?" button (44px, label "How the book works") sits in the header on every screen. Opening it costs no action and changes no game state. Escape closes it. |
| Survival | Water or food reaching zero is **Game Over**. |
| Missing (MVP) | Missing contacts cannot return. |
| Betrayals | Static's and Maya's betrayals are triggered by events. |
| Bishop's secret | Bishop is the Raider faction leader. He must remove the player, who is a problem for his plans of domination. |
| Data | Stored in browser local storage. |
| Allegiance | Maya and Static are working for Bishop. |
| Story event timing | Random each playthrough (see Story Event Scheduling). Possible to build. |
| Bishop's ending | A Game Over ending. |
| Theme | Light "paper" theme only. |
| Player's title | Other characters call the player "Officer". The survivor stays unnamed in their first-person journal. |
| Fonts | Handwriting is primary. Small labels and buttons use a plain sans. The typewriter font is dropped. |
| Starvation | Has its own Game Over screen. |
| Endings | Four in the MVP: Starvation, Bishop's Victory, Exposed (win, trust), Escape (supplies). Event 7's Confront / Warn / Flee choices map to them. |
| Game length | No set length. The game runs until an ending triggers. |
| Replacement rule | If a scheduled story character is Dead or Missing, another character takes their place. |
| Adding contacts | Through Visits and Arrival events only. |
| Deleting contacts | Not allowed. |
| Action limits | Each action has a limited effect in the MVP. Limits may change in future versions. |
| Game Over text | Drafted for both Game Over screens (see Endings). |
| Trust scale | Trust runs from **1 to 5**. 1 = Hostile, 5 = max relations. |
| Exposed threshold | Trust of 5 with the Dam (max relations) is enough to expose Bishop. |
| Escape threshold | 5 Fuel is enough to escape. |
| Failed requirement | If event 7's choice fails its requirement, the result is Bishop's Victory. |
| Bishop missing or dead | If Bishop is Dead or Missing by event 7, a new random villain appears in a random location and takes his place. |
| Starting ledger | One person from each location, chosen at random. Bishop always starts in the ledger, at The Dam. |
| Ending text | Exposed and Escape screens need drafts (see Endings). |
| Trust and standing | Both. Each contact has trust and each faction has standing, on the same 1 to 5 scale. Exposed needs Dam standing of 5. |
| Faction modifier | Kept as approved (Allied +1, Neutral 0, Hostile -1). |
| New villain | An existing contact is promoted to villain. |
| Contact food | Each character except the villain has a food amount. It decays until starvation and rises when the player trades. Starvation is how contacts die. |
| Hostility | Hostile confrontations are in the MVP. Outcast is a stretch goal. |
| Starting locations | Each character's starting location is randomized at New Game. |
| Fuel | Fuel starts at 4 and Escape needs 5. The tension is intended. |
| Food numbers | **Revised:** food runs 0 to 5. Starting food is a random 3 to 5 per contact. Normal contacts drop 1 every 2 days. Contacts with the Farmer or Cook skill drop 1 every 4 days. +1 per Food given. At 0 the contact is Dead. The villain is exempt. (Replaces the earlier start 4, every 2 days.) |
| Confrontation answers | Approved: Flee = 1 Fuel, Negotiate = 2 Scrap or 1 Medicine, Fight = an ally at that location (trust 4 or more). |
| Confrontation count | A confrontation is a template event outside the 8 story events. |
| Faction standing | Standing is the **average trust of its members**. Mapping approved: 5 = Allied, 2 to 4 = Neutral, 1 = Hostile. |
| Promoted villain | A random Active contact other than Maya and Static. |
| Bishop's exit | Bishop can only leave by going Missing (the villain is exempt from starvation). |
| Start-location rules | Approved: Shelter starts empty, and every other location gets at least one character. |
| Base vs shown trust | Approved: standing uses **base trust**. Shown trust (base plus faction modifier) is what the player sees and what checks use. |
| Standing math | Approved: round the average to the nearest whole number (4.5 or more counts as 5), and count only Active members. |
| Exposed check | Approved as **Option B**: the Exposed check uses only honest Dam members. Bishop, and Maya and Static after they betray, are left out. (Confirm if you meant Option A, which counts everyone.) |
| No eligible villain | Approved: if no Active contact can be promoted, a brand-new Raider leader arrives through an Arrival event. |
| Substitute details | Approved: a random Active contact not tied to a story event takes the place of a Dead or Missing story character. A substitute for Maya or Static becomes one of Bishop's agents. |
| Story scheduling | Approved: betrayals fire in random order within days 4 to 10, event 7 fires at least 2 days after both, and events 3 and 4 never share a day. |
| Event effects | Approved: the proposed effect values for events 2 to 8 (trust changes, supply costs, odds, Accept and Report effects, stranger generation) as listed in `data-model/DATA_MODEL.md`. |
| Day-change rules | Approved: the seven new rules in `data-model/DAY_CHANGE_LOGIC.md` (unmet and Missing contacts keep their food, one random event per day and none on scheduled-event days, location danger scales random event chance, queue order, `pendingEvents` saved, starvation wins, food decays on even days). |
| Engine rules as built | Approved: the NEW rules listed under "As built" in `data-model/DAY_CHANGE_LOGIC.md` (keep at least 1 Water and 1 Food, visit introductions and yields, trade rules, trust from radio and help, event 7 timing, blocked actions while an event waits). |
| Supply runway | Decided: option G. Water and Food start at **12** (was 10). Visits find supplies **70%** of the time (was 40 to 50%), and Water or Food finds give **+3** (was +2). Simulated: a sensible bot reaches Bishop's reveal 94% of games, a careless bot 80%. |
| Medicine storylines | Decided: all four Medicine ideas go on the stretch list (see Stretch List). None is in the MVP. |
| Tech stack | Decided: plain HTML, CSS, and JavaScript with `index.html` as the entry point. No framework and no build step. Hosted on GitHub Pages. |
| Honest Dam members | Decided: **option 4.** Ortiz stays the only honest Dam member. Exposed is a hard, fragile win that depends on keeping Ortiz fed and trusted. If Ortiz is Missing or Dead, Exposed is impossible. |
| Approved drafts | The 8-event list, starting supplies and daily use, and faction trust modifiers are approved as written (with the adjustments noted below). |

---

## 1. Events

Events make the world feel alive. 8 events for the MVP, and every event gives the player a choice.

**Event rules (DECIDED)**
- Exactly 8 MVP events
- Every event has at least 2 choices
- Location affects which events can fire (see Locations)

**Triggers**
- Day rollover (random chance, filtered by location)
- Trust crossing a threshold
- A contact unvisited for 3 days (Missing)
- A supply running low (a warning event; water or food at zero is Game Over)
- **Scripted story events** for the two betrayals (Static, Maya) and Bishop's reveal. These fire as events, not from a trust number or a simple day count.

**Event fields (draft)**
`id`, `title`, `type`, `trigger`, `location`, `text`, `choices[]`, `effects[]`

**MVP event list (APPROVED).** The locations shown are defaults. Because characters start in random locations (see Characters), each event plays wherever its character is.

| # | Event | Type | Involves | Choices (draft) |
|---|---|---|---|---|
| 1 | The Bridge Is Safe | Rumor | Dave, Highway Overpass | Believe it / Verify it (costs an action) / Ignore it |
| 2 | Medicine for the Sick | Request | Maya, The Dam | Give medicine / Refuse / Offer a trade |
| 3 | Supplies Go Missing | Betrayal | Static, Radio Tower | Confront / Follow quietly / Let it go |
| 4 | The Dam Gets a Visitor | Betrayal | Maya, The Dam | Confront her / Warn the Settlement / Pretend not to know |
| 5 | A Stranger at the Door | Arrival | New survivor, Your Shelter | Let them in / Turn them away / Question them first |
| 6 | Gone Quiet | Loss | Any Missing contact | Search for the last known spot (finds a clue, they do not return) / Wait another day / Write them off (moves them to the Memorial) |
| 7 | Bishop's Secret | Reveal | Bishop, The Dam | Confront him / Flee the Dam / Warn the Settlement |
| 8 | An Offer from the Raiders | Faction shift | Rhea, Old Pharmacy | Accept / Decline / Report to the Dam |

### Event 1 detail: The Bridge Is Safe (APPROVED)

Dave says the highway bridge is safe to cross. "Verify it" costs 1 of the player's 3 actions and always reveals whether the rumor is true. The player chooses **how** to verify, using actions that already exist.

| Method | Uses | Cost | Reliability | Risk / story value |
|---|---|---|---|---|
| **Go look yourself** | Visit the Overpass | 1 Fuel | Certain | High-danger location, so a bad event or a hostile contact can appear. Introduces Lin. |
| **Radio a second source** | Radio check-in with Lin (or Static if Lin is not in the ledger) | 1 Battery | Good, depends on who is asked | Lin tells the truth. **Static may lie**, which gives a clue about his betrayal before event 3. Hidden if neither contact is in the ledger. |
| **Press Dave** | Talk to Dave | Nothing | Weak | Dave gives a detail that sounds right but proves nothing. Pushing him costs 1 base trust. |

**Results**
- **True:** The route is open. A small reward applies (exact effect to be defined in the data model).
- **False:** The bridge is out or watched. Dave was wrong, not lying, so his trust is unchanged unless the player pressed him.
- **Can't tell:** Pressing Dave alone can leave only a hunch, so another method may be needed.
- **Believing without verifying** is still allowed. If the rumor is false, the player finds out the hard way (a wasted trip or a danger event).

**Journal lines (REWRITTEN to match the App Personality Guide)**
- Look yourself, true: "Day {day}. Crossed the bridge on foot. Held fine. Dave: 1 for 1."
- Look yourself, false: "Day {day}. The bridge is gone. Burned a Fuel finding out. Dave: 0 for 1."
- Radio Lin, true: "Day {day}. Radioed Lin. Bridge is fine. Checks out."
- Radio Lin, false: "Day {day}. Radioed Lin. Bridge is out. Dave: 0 for 1."
- Radio, Lin and Static disagree: "Day {day}. Lin says out. Static says fine. Two statements. One doesn't check out."
- Radio, only Static available: "Day {day}. Static says the bridge is {fine or out}. One witness. That's a rumor, not a statement."
- Press Dave: "Day {day}. Dave swears he saw it. He swore it too fast. Noted."
- Press Dave, can't tell: "Day {day}. Asked Dave how he knows. Plenty of details. No proof. Details are cheap."
- Believed it, true: "Day {day}. Took Dave's word. Bridge held. Lucky. Not a method."
- Believed it, false: "Day {day}. Took Dave's word. Bridge is gone. Cost: an afternoon and a Fuel. Dave: 0 for 1."
- Ignored it: "Day {day}. Ignored Dave's tip. Bridge status: unknown. Ignorance is cheap too."

### Journal lines for events 2 to 8 (DRAFT, written to the App Personality Guide)

Each line is written as the survivor's journal entry after the choice. `{...}` values come from the game state. Names like `{agent}` cover Maya, Static, and any substitute (see the replacement rule).

**Event 2: Medicine for the Sick** (`{requester}`, default Maya)
- Give medicine: "Day {day}. Gave {requester} 1 Medicine. {requester} owes me one. Written down. Medicine: {n}."
- Refuse: "Day {day}. Told {requester} no. Medicine: {n}, untouched. Doesn't feel like winning."
- Offer a trade, accepted: "Day {day}. Traded {requester} 1 Medicine for {supply}. Fair, by my count. Theirs may differ."
- Offer a trade, refused: "Day {day}. Offered {requester} a trade. Got a look instead. Medicine: {n}."

**Event 3: Supplies Go Missing** (`{agent}`, default Static; `{supply_lost}` is what vanished)
- Confront: "Day {day}. Asked {agent} about the missing {supply_lost}. Denied it before I finished the question. Noted the speed."
- Follow quietly, clue found: "Day {day}. Tailed {agent} after dark. Saw something handed over at the fence. No face. Noted the hour."
- Follow quietly, lost them: "Day {day}. Tailed {agent}. Lost them at the tower. I used to be better at this. I used to have a car."
- Let it go: "Day {day}. {supply_lost} is gone. Let it go. Wrote it down anyway. Everything goes in the book."

**Event 4: The Dam Gets a Visitor** (`{agent}`, default Maya)
- Confront: "Day {day}. Asked {agent} about the visitor. Called it a trade. Wouldn't say for what. A reason. Not an answer."
- Warn the Settlement, believed: "Day {day}. Told the Dam about {agent} and the visitor. They listened. Posted a watch. Small win."
- Warn the Settlement, not believed: "Day {day}. Told the Dam about {agent} and the visitor. They thanked me politely. People thank you like that right before they do nothing."
- Pretend not to know: "Day {day}. Said nothing. Watched {agent} instead. Logged the coat, the hour, and which way the visitor went. Came through the gate like a delivery. No package. That's what bothered me."

**Event 5: A Stranger at the Door** (`{stranger}`)
- Let them in: "Day {day}. Let {stranger} in. Added to the book. Skills: {skill_1}, {skill_2}. One more name to keep alive."
- Turn them away: "Day {day}. Turned {stranger} away. Door stayed shut. Name unknown. Not sure it was right. Sure it was safe."
- Question first, checks out: "Day {day}. Questioned {stranger}. Story checks out. Mostly. Nobody's checks out all the way."
- Question first, doesn't check out: "Day {day}. Questioned {stranger}. Story had a hole where the dates should be. Noted."

**Event 6: Gone Quiet** (`{name}` is the Missing contact)
- Opening line: "Day {day}. No word from {name} in three days. Marked missing."
- Search the last known spot, clue: "Day {day}. Went to {location}. Found {clue}. No sign of {name}."
- Search the last known spot, nothing: "Day {day}. Searched {location}. Nothing. A clean nothing. I don't trust those."
- Wait another day: "Day {day}. Waited. Nothing. {name} is still missing."
- Write them off (plain, no jokes): "Day {day}. Wrote off {name}. Moved to the back of the book. Last seen at {location}, Day {last_seen_day}."
- Example `{clue}` values: "a dropped glove", "a fire still warm", "a door left open".

**Event 7: Bishop's Secret** (`{villain}` is Bishop, or the promoted replacement)
- Reveal (always shown first): "Day {day}. {villain} isn't Dam. {villain} is the Raiders. {agent_1}, {agent_2}, the missing supplies. All of it traces back. Everything lines up. Wish it didn't."
- Confront: "Day {day}. Told {villain} what I know. No denial. {villain} asked if I'd eaten."
- Warn the Settlement, enough trust: "Day {day}. Asked the Dam to hear me out. Brought the tally. {agent_1}, {agent_2}, the missing supplies. Dates in order."
- Warn the Settlement, not enough trust: "Day {day}. Asked the Dam to hear me out. They listened. Then they looked at {villain}. Wrong face to look at."
- Flee, 5 Fuel: "Day {day}. Counted the Fuel. Five. Enough to leave. Decided before I could argue myself out of it."
- Flee, not enough Fuel: "Day {day}. Counted the Fuel. Not enough. {villain} was at the gate. {villain} had counted it first."

**Event 8: An Offer from the Raiders** (`{recruiter}`, default Rhea)
- Accept: "Day {day}. Said yes to {recruiter}. The pitch sounded like a credit union. Same smile, worse benefits. Costs to be logged later."
- Decline: "Day {day}. Told {recruiter} no. Took it well. People who take it well worry me."
- Report to the Dam: "Day {day}. Told the Dam about {recruiter}'s offer. Dam: grateful. {recruiter}: not. Logged both."

**Note:** Events 2 to 8 do not yet have defined effects (trust changes, supply costs, success chances, and what Accept does to faction standing). Settle those when drafting the data model.

### Event text for events 1 to 8 (DRAFT, uses the title "Officer")

This is the story text on the Event Pop-up. The narration is the survivor's first-person voice. Characters' spoken lines call the player "Officer", each in their own way (see Title and Forms of Address). Lines written for a default character (Maya, Static, Rhea, and so on) use the neutral address when a substitute plays the role. Button labels are the choices from the event list.

**Event 1: The Bridge Is Safe** (Dave, Highway Overpass)
> Day {day}. Dave found me at the Overpass. He had the look of a man with news and no receipts.
> **Dave:** "Officer! Bridge is fine. Walked it myself."
> Dave has been right before. Once. I wrote it down.
>
> Buttons: **Believe it** / **Verify it** / **Ignore it**
> If Verify: **Go look** / **Radio someone** / **Press Dave**
> If Press Dave, he says: "Officer, come on. Would I lie to you?" Everybody lies to somebody with a badge. Old habit. Mine and theirs.

**Event 2: Medicine for the Sick** ({requester}, default Maya, The Dam)
> Day {day}. {requester} was waiting at the gate. Hands clasped. People only do that when the answer matters.
> **Maya:** "Officer. I wouldn't ask if there were another way. Three people are sick. We're out."
> Medicine: {n}. The math isn't hard. The rest of it is.
>
> Buttons: **Give medicine** / **Refuse** / **Offer a trade**

**Event 3: Supplies Go Missing** ({agent}, default Static, Radio Tower)
> Day {day}. {supply_lost} is gone from my stock. Not misplaced. Gone. I count things. It's the one thing I'm still good at.
> {agent} was at my door before I'd told anyone. Early. Unprompted.
> **Static:** "Officer." Flat, like reading a label. "Wasn't me. I was on the radio all night. Ask the radio."
> The radio doesn't testify.
>
> Buttons: **Confront** / **Follow quietly** / **Let it go**

**Event 4: The Dam Gets a Visitor** ({agent}, default Maya, The Dam)
> Day {day}. A stranger came through the Dam gate in a clean jacket. Nobody has a clean jacket. {agent} met them at the gate like it was on the schedule.
> **Maya:** "Officer, you're up early. Just a trade. Nothing that needs your attention."
> Nobody tells a cop it's nothing unless it's something.
>
> Buttons: **Confront** / **Warn the Settlement** / **Pretend not to know**

**Event 5: A Stranger at the Door** ({stranger}, Your Shelter)
> Day {day}. A knock at the Shelter door. Nobody knocks anymore. People who knock want something.
> **{stranger}:** "Hey. You the one they call Officer? Heard you keep a book."
> Word travels. Apparently so does the book.
>
> Buttons: **Let them in** / **Turn them away** / **Question them first**
> If Question: **{stranger}:** "I'm just looking for somewhere to stay. Is that a crime?" Depends on the week.

**Event 6: Gone Quiet** ({name}, a Missing contact). No dialogue.
> Day {day}. {name} hasn't checked in. Three days. I've opened files on less.
> Last seen at {location}, Day {last_seen_day}.
>
> Buttons: **Search the last known spot** / **Wait another day** / **Write them off**

**Event 7: Bishop's Secret** ({villain}, Bishop by default, The Dam)
> Day {day}. Found the last piece. {agent_1}, {agent_2}, the missing supplies. All routes lead to the kitchen.
> **Bishop:** "Officer. You look tired. Sit. I'll make you something."
> He's smiling. I've seen that smile across a table before. Usually from the other side.
> **Bishop:** "You were always going to work it out. I'd hoped it would take longer. It's no trouble, Officer. Truly."
>
> Buttons: **Confront him** / **Flee the Dam** / **Warn the Settlement**
> (If the villain is a replacement, the same lines use their name and the neutral-polite address.)

**Event 8: An Offer from the Raiders** ({recruiter}, default Rhea, Old Pharmacy)
> Day {day}. {recruiter} was waiting at the Pharmacy, leaning on the doorframe like a landlord.
> **Rhea:** "Officer." The smirk does the rest of the work. "Heard you're good at finding things. We could use that. We pay better than the Dam."
> Better than the Dam. Low bar. Still a bar.
>
> Buttons: **Accept** / **Decline** / **Report to the Dam**

**Notes on this draft**
- Dave, Maya, Bishop, and Rhea each use "Officer" in the way set out in Title and Forms of Address. Static's version is flat on purpose, since he never gives a real name and shouldn't sound warm. Treat that as a new variant to confirm.
- In event 5 the stranger learns the title by reputation ("the one they call Officer"), so strangers don't call the player "Officer" without a reason.
- Event 6 has no dialogue, since the contact is gone. The tone stays plain.
- None of the spoken lines or narration uses a gendered pronoun for a role a substitute might play.


---

## 2. Skills

**Rules (DECIDED)**
- Two skills per character
- Skills are present or absent (no levels)
- Used for search ("Who can fix a generator?")

**MVP list (8 skills)**
- Medic
- Mechanic
- Farmer
- Scavenger
- Radio Operator
- Fighter
- Cook
- Scout

Each skill is held by exactly two starter characters, so every search returns a real choice.

**Stretch:** Engineer, Negotiator, Teacher, Hunter

---

## 3. Status

**Rules (DECIDED)**
- 3 days without contact turns **Active** into **Missing**
- **Missing is permanent for the MVP.** A Missing contact cannot return. (Return from Missing is a Stretch feature.)
- **Dead** is permanent and moves the contact to the Memorial. In the MVP, the cause is **starvation** (see Characters)
- **Hostile** contacts can return (to Neutral, Active, or an ally) through events or rising trust

**MVP statuses**
- Active: reachable and healthy
- Injured: needs help
- Missing: no contact for 3 days (permanent in the MVP)
- Hostile: now an enemy, but can return
- Dead: permanent, goes to the Memorial
- Unknown: just met, unverified

**Trust level (separate from status)**
- **Scale of 1 to 5 (DECIDED):** 1 = Hostile, 2 = Wary, 3 = Neutral, 4 = Friend, 5 = Ally (max relations)
- A contact at trust 1 is hostile toward you
- Goes up from fair trades and shared intel
- Goes down from lies, theft, and silence
- **Faction standing adjusts trust** (see Factions)

---

## 4. Supplies

**Rules (DECIDED)**
- The player consumes supplies daily
- Quantities are fixed (set numbers, not random)
- **Water or food reaching zero is Game Over**

**MVP list (6)**
- Water
- Food
- Medicine
- Fuel
- Batteries
- Scrap

**Starting stock and daily use (APPROVED, Water and Food raised to 12 by the runway decision)**

| Supply | Start | Daily use |
|---|---|---|
| Water | 12 | -1 |
| Food | 12 | -1 |
| Medicine | 3 | 0 (used on events) |
| Fuel | 4 | 0 (used on actions like travel) |
| Batteries | 4 | 0 (used on radio check-ins) |
| Scrap | 6 | 0 (trade currency) |

**Stretch:** Ammo, Tools, Seeds, Clothing

---

## 5. Locations

**Rules (DECIDED)**
- Locations are shown as a simple list (no visual map)
- Locations affect events

**MVP list (6)**

| Location | Danger | Event influence (draft) |
|---|---|---|
| Your Shelter | Low | Arrivals, home base events |
| The Dam | Low | Settlement events (Maya, Bishop) |
| Old Pharmacy | Medium | Medicine requests, Raider offers |
| Radio Tower | Medium | Rumors, signals, Static's betrayal |
| Farmstead | Low | Trade and food events |
| Highway Overpass | High | Rumors, raids, Missing contacts |

**Location fields (draft)**
`id`, `name`, `description`, `danger`, `faction control`, `event tags[]`

Higher danger raises the chance of negative events at that location.

**Stretch:** Flooded Subway, School, Quarry

---

## 6. Characters

Fictional only. Names are fixed.

**Character fields (draft)**
`id`, `name`, `skills[2]`, `status`, `trust`, `location`, `faction`, `supplies held`, `needs`, `secret or twist`, `lastSeenDay`, `notes`

**Starter roster (8 characters)**

| Name | Skills | Default location* | Faction | Hook / Twist |
|---|---|---|---|---|
| Maya | Medic, Cook | The Dam | Dam Settlement | **Betrays.** Seems the most trustworthy until she isn't |
| Dave | Scavenger, Radio Operator | Highway Overpass | Independent | Shares rumors, not always true |
| Ortiz | Mechanic, Fighter | Farmstead | Dam Settlement | Owes you a favor |
| "Static" | Radio Operator, Scavenger | Radio Tower | Independent | **Betrays.** Never gives a real name |
| Rhea | Fighter, Scout | Old Pharmacy | Raiders | Friendly now, offers to recruit you |
| Old Tom | Farmer, Mechanic | Farmstead | Traders | Trades fairly, holds grudges |
| Lin | Scout, Farmer | Highway Overpass | Traders | Knows every route |
| Bishop | Cook, Medic | The Dam | Dam Settlement (cover) / Raiders (true) | **Secret:** he is the Raider faction leader, hiding inside the Dam. The player is a problem for his plans of domination, so he must remove them |

**Betrayals (DECIDED: event-triggered)**
- **Maya** betrays through event 4 (The Dam Gets a Visitor)
- **Static** betrays through event 3 (Supplies Go Missing)
- **Bishop** is revealed through event 7 (Bishop's Secret)
- **Maya and Static both work for Bishop** (DECIDED). Their betrayals are steps in his plan to remove the player, so the reveal in event 7 should reward a player who noticed the pattern.

**Starting ledger (DECIDED)**
- The ledger starts with **one person from each location**, chosen at random
- **Bishop always starts in the ledger, at The Dam**
- Everyone else appears through Visits and Arrival events
- **\*Starting locations are randomized at New Game (DECIDED).** The locations in the roster table are defaults only. Bishop always starts at The Dam. The ledger then takes one person from each location that has residents.
- Constraints (APPROVED): Your Shelter starts empty, and every other location gets at least one character, so each location has someone to put in the starting ledger. The remaining characters are spread at random.

**If Bishop is Dead or Missing by event 7 (DECIDED)**
- **An existing contact is promoted to villain (DECIDED)** and takes his place, in whatever location that contact is in
- Bishop cannot starve (the villain is exempt from food, see below), so in the MVP the only way he leaves is by going **Missing**. A player who ignores him for 3 days removes him from the Dam and triggers the replacement.
- Details (APPROVED): the promoted contact is a random Active contact (not Maya or Static), becomes Raider leader, keeps their name and skills, and Maya and Static work for them instead. Event 7 plays at the new villain's location.
- **Fallback (APPROVED):** If no Active contact can be promoted, a brand-new Raider leader arrives through an Arrival event.

**Contact food (DECIDED)**
- Every character **except the villain** has a food amount
- Food **decays over time** until the character starves and dies
- Food **increases when the player trades** with them (or gives help)
- Starvation is the MVP's cause of death, and it feeds the Memorial
- The villain does not decay. This applies to Bishop, and to anyone promoted to villain from then on.

**Contact food numbers (APPROVED)**
- Food runs from 0 to 5 and starts at a random 3 to 5 per contact (REVISED)
- Food drops by 1 every 2 days, or every 4 days for contacts with the Farmer or Cook skill (REVISED)
- At 0, the character is Dead
- Giving 1 Food (through Trade or Give help) adds 1 to their food
- A contact at food 1 shows a warning on their card (for example, "Looks hungry")

---

## 7. Factions

**Rules (DECIDED)**
- Contacts can change factions mid-game
- Faction standing affects trust

**MVP factions (4)**
- **Dam Settlement:** organized, cautious, shares medicine
- **Traders:** neutral, deals in all supplies
- **Raiders:** hostile, take what they want
- **Independents:** loners, unpredictable

**Faction rules (APPROVED)**
- Each faction has a standing with the player: Allied, Neutral, or Hostile
- Standing modifies trust: Allied +1, Neutral 0, Hostile -1 (applied to each member's trust). **Kept as is (DECIDED).**
- Standing uses the same 1 to 5 scale as trust (DECIDED)
- **Standing is the average trust of its members (DECIDED).** Round to the nearest whole number (4.5 or more counts as 5) and count only Active members (APPROVED).
- Mapping (APPROVED): 5 = Allied, 2 to 4 = Neutral, 1 = Hostile. A modified trust value is clamped to the 1 to 5 range.
- **Base trust vs shown trust (DECIDED):** Each contact has a **base trust** that only the player's actions and events change. **Shown trust** is base trust plus the faction modifier (clamped to 1 to 5). Standing is the average of **base trust**, so the modifier can never feed back into the average. Confrontations, requirements, and the trust meter use shown trust.
- Helping one faction can lower standing with another
- Contacts who change factions (for example Rhea, or Maya after betraying) take on the new faction's modifier immediately

---

## 8. UI

**Rules (DECIDED)**
- **Mobile friendly first.** Design for a phone screen, then scale up to tablet and desktop.

Look and feel: worn paper, handwritten fonts, stains, and crossed-out names.

**MVP screens (designed at phone width)**
1. **Home / Ledger:** scrolling contact list with filter chips (skill, status, faction, location)
2. **Contact Card:** full details, trust meter, notes, action buttons
3. **Edit Notes:** single-column form for notes on a contact. New contacts are not added by a manual form. They arrive through Visits and Arrival events (see Actions). Contacts cannot be deleted.
4. **Event Pop-up:** full-screen story text with choice buttons
5. **End Day Summary:** what changed overnight
6. **Memorial:** archive of dead contacts
7. **Locations:** simple list *(MVP, since locations affect events)*

**Stretch screens:** Supply Ledger (supplies show in a header strip for the MVP), Faction Overview

**Key components**
- Sticky header: day counter, actions remaining, water and food
- Trust meter
- Status badge
- Horizontal filter chips
- Large, thumb-reachable "End Day" button
- Bottom navigation (Ledger, Locations, Memorial)

**Theme (DECIDED):** Light "paper" theme only. No dark mode.

**Visual notes**
- Cards fade as `lastSeenDay` grows stale
- Dead contacts are crossed out and moved to the Memorial
- Handwritten-style font for notes, clean font for data
- Touch targets at least 44px

---

## Actions

The player has **3 actions per day** (DECIDED). The action list below follows the approved design. The exact numbers on trust and costs are drafts.

**Actions that cost 1 of 3 daily actions**

| Action | What it does | Cost / effect |
|---|---|---|
| Radio check-in | Contact someone remotely and reset their "last seen" day | Uses 1 battery. Small trust gain |
| Visit a location | Travel somewhere, see who's there, and reset last seen for everyone there. **Can introduce a new contact.** | Uses 1 fuel. Can trigger a location event |
| Trade | Swap supplies with a contact | Trust shifts based on how fair the trade is |
| Give help | Give supplies or medicine to a contact | Trust gain, and it uses your stock |
| Verify a rumor | Check whether a rumor is true (event 1 offers this) | Reveals true or false |
| Search for a missing contact | Look at their last known spot (event 6) | Finds a clue. The contact does not return in the MVP |

**Free actions (cost nothing)**
- Browse the ledger and open a contact card
- Search and filter by skill, status, faction, or location
- Read and edit **notes** on a contact (promises, debts, suspicions)
- View the locations list, the supplies strip, and the Memorial
- **End Day** (any unused actions are lost)

**Event choices**
- Choosing an option in an event is free, but the option can carry its own cost (for example, "Verify it" in event 1 costs an action)
- Events fire on day change, so they do not use up an action

**Rules (DECIDED)**
- **Contacts are added through a Visit and through Arrival events.** There is no manual "add contact" form.
- **Contacts cannot be deleted.** Only Dead and Missing contacts leave the active ledger (to the Memorial).
- **Each action has a limited effect in the MVP** (for example, one check-in per contact per day). These limits may change in future versions.

**Not allowed**
- Editing trust directly (trust only changes through actions and events)
- Reviving Dead or Missing contacts

---

## Story Event Scheduling (DECIDED: random per playthrough)

Random timing is possible. At the start of each New Game, the app rolls a **story schedule** and saves it to local storage with the rest of the game state.

**How it works**
1. At New Game, pick a fire day for each story event (3, 4, and 7) within a window.
2. Save the schedule in the game state, so reloading the page does not re-roll it.
3. At each End Day, check whether today matches a scheduled day. If it does, fire the event.

**Constraints (APPROVED)**
- Events 3 and 4 (the betrayals) fire in random order, each within a window such as days 4 to 10
- Event 7 (Bishop's reveal) always fires **after both betrayals**, at least 2 days later
- Events 3 and 4 never land on the same day
- **Replacement rule (DECIDED):** If a scheduled story character is Dead or Missing when their event is due, choose another character to take their place. The event keeps its day and plays with the substitute.
  - Details (APPROVED): pick a random Active contact who is not already tied to a story event, and use their name in the event text. A substitute for Maya or Static becomes one of Bishop's agents.

**Teaching note:** This is a good lesson in random numbers, saved state, and constraints on randomness.

---

## Hostility and Losing Through Hostility

Other contacts can become hostile, and the player can lose through it. A contact at trust 1 is hostile toward you. **Hostile confrontations are in the MVP. Outcast is a stretch goal (DECIDED).** The details below are proposals unless marked.

**1. Hostile confrontation (MVP)**
- A hostile contact (trust 1) at a location you Visit can trigger a **Confrontation** event
- The choices are Fight, Flee, or Negotiate. The outcome depends on your supplies and allies (for example, Fuel to flee, or an allied contact at that location who steps in)
- If you have nothing to answer with, the result is a Game Over ("Cornered")
- To keep it fair, a hostile contact only confronts you when you Visit their location, never at your Shelter
- Requirements for each choice (APPROVED):
  - **Flee:** costs 1 Fuel
  - **Negotiate:** costs 2 Scrap or 1 Medicine
  - **Fight:** needs an ally at that location (a contact with trust 4 or more)
  - Without any of these, the result is Game Over ("Cornered")
- A confrontation is a template event that fires from game state, like Arrivals. It does not count toward the 8 story events (DECIDED).

**2. Faction turns on you ("Outcast") (STRETCH GOAL)**
- If **every known member** of a faction is hostile toward you, the faction closes ranks
- Applied to the **Dam Settlement and the Traders only**. The Raiders start hostile and the Independents are too scattered, so this rule would trigger too easily there
- Count only Active contacts with a known faction, and require at least 2 members, so a single known member cannot end the game
- Result: Game Over ("Outcast") at the End Day check

**Things to watch**
- Contacts can change factions mid-game, so the member list shifts. Bishop counts as Dam while under cover, and as Raiders once revealed
- Both rules add Game Over paths. A new player can lose without understanding why, so the game needs a warning (for example, "The Dam is turning against you" when only one friendly member remains)
- Scope (DECIDED): hostile confrontations are in the MVP and Outcast is a stretch goal. Confrontations need a new event type and choice logic, so they are the larger build.

---

## Endings

**Game length (DECIDED):** No set length. The game runs until an ending triggers.

**MVP endings (DECIDED): five**
| Ending | Type | Trigger |
|---|---|---|
| Starvation | Game Over | Water or food reaches 0 (can happen on any day) |
| Bishop's Victory | Game Over | Choose to confront Bishop in event 7, **or** choose Warn or Flee without meeting the requirement |
| Exposed | Win | Warn the Settlement in event 7 with **Dam trust of 5** |
| Escape | Ending (not a win or loss) | Flee in event 7 with **5 Fuel** |
| Cornered | Game Over | A hostile confrontation where the player has no answer (see Hostility) |

**Rules**
- Event 7's three choices map to the endings: Confront / Warn the Settlement / Flee
- **Exposed depends on trust (DECIDED).** A trust of 5 with the Dam counts as enough. The check uses only the **honest Dam members** (Option B, APPROVED): Bishop, and Maya and Static after they betray, are left out of the average. This rewards a player who saw through the plot.
- **Escape depends on supplies (DECIDED).** 5 Fuel counts as enough. Fuel starts at 4 and each Visit costs 1, so the player has to trade or find more to reach 5.
- **Failing a requirement (DECIDED):** The result is Bishop's Victory.
- Because the game has no set length and event 7 is always scheduled after both betrayals, every game ends, either by event 7 or earlier by starvation.

**Ending screen text (REWRITTEN to match the App Personality Guide)**

*Starvation*
> **DAY {day}.**
> The {water or food} ran out. That's the whole report.
> {contacts_alive} people in this book were still out there. Someone else will have to check on them.
> End of entry.
> [ Open a new book ]

*Bishop's Victory*
> **DAY {day}.**
> {betrayer_1}. Then {betrayer_2}. Then Bishop.
> A pattern, if you count. I counted. A day late.
> Whoever finds this: the names are in order. Start there.
> [ Open a new book ]

*Exposed (win)*
> **DAY {day}.**
> Told the Dam everything. Dates, names, the missing supplies.
> {villain} had an explanation. Then another. Then nothing left.
> Case closed. Mostly. There's still the water situation.
> [ Open a new book ]

*Escape*
> **DAY {day}.**
> Left before dawn. Burned the fuel I'd been guarding.
> Behind me: {villain}'s people, and a book of names I couldn't keep.
> Ahead: road. Possibly more road.
> Wrote the route down. Someone might follow.
> [ Open a new book ]

*Cornered*
> **DAY {day}.**
> {hostile_contact} was waiting at {location}. Of course they were.
> No Fuel. Nothing to trade. Nobody at my side.
> I've stood where they're standing. It looked different from there.
> [ Open a new book ]

**Button label:** The old "New Game" label is replaced with **"Open a new book"** so the ending screens never use a game word (guide rule 8).

Notes for the build: the `{...}` values are filled from the game state. The text uses the names of whoever actually betrayed (including any substitutes), and `{villain}` is whoever holds the villain role (Bishop or his replacement).

---

## Tech Stack (DECIDED)

- **Plain HTML, CSS, and JavaScript.** `index.html` is the entry point. No framework, no build step.
- **Hosting: GitHub Pages** (static files only). Local storage holds the save, so no backend is needed.
- **Code split into ES modules** (for example `state.js`, `dayChange.js`, `events.js`, `ui.js`) so students can read each part on its own.
- **Local testing needs a tiny server.** Browsers block loading JSON from a file opened by double-click. Use `python -m http.server` or the VS Code Live Server extension.
- **GitHub Pages notes:** use relative paths (the site lives under a repo name, like `/repo-name/`), and the save key stays `survivorLedger.save`.
- Fonts (Kalam and Inter) load from Google Fonts. Self-hosting them is a later option.

---

## Data Storage (DECIDED)
All game state lives in **browser local storage** (no backend). Students learn JSON serialization, saving and loading state, and a reset button (labeled in the survivor's voice, for example "Open a new book"). Plan to save after every action and at End Day.

---

## App Personality Guide (DRAFT)

**The voice in one line:** A tired former cop writing a daily report nobody will read. First person, short, clipped, dry, and watching everything.

**Decided so far**
| Question | Answer |
|---|---|
| Narrator | The player's own survivor, writing in first person |
| Background | A law enforcement officer before the collapse |
| Player's title | **"Officer"** is what other characters call the player. The survivor stays unnamed in their own first-person journal. |
| Tone | Darkly funny |
| Commentary | Often. The survivor notices the player's habits, like it's watching |
| Sentence style | Short and clipped. Fragments are fine |
| Humor | Deadpan understatement, dry observations about people, absurd old-world comparisons |
| Running habits | Keeping score and counting supplies |
| The voice never | Jokes when someone dies, lectures the player, breaks the fourth wall, or uses game words |

**Core traits**
- **Observant.** A cop's habit of noticing what doesn't add up. This also sets up the Bishop plot, since the survivor catches inconsistencies (Lin's story vs. Static's).
- **Dry.** Calm about bad things. The joke is in the understatement.
- **Weary.** Tired, not defeated. Short entries, no speeches.
- **Fair.** Keeps a tally of who was right, who owes what, and who lied.

**Voice rules**
1. Routine entries run 1 to 3 short sentences. Big days (a death, an ending) can run a little longer but stay plain.
2. Keep score. Entries often tally something ("Dave: 1 right, 2 wrong." "Ortiz owes me a Battery.").
3. Count supplies. Many entries end with a supply line, sometimes with a dry remark ("Water: 3. Plenty, if I stop drinking it.").
4. Comment on habits as an observation, never an instruction. Write "I noticed", never "you should".
5. Use cop vocabulary sparingly, about one entry in four: "Noted.", "Checks out.", "Doesn't check out.", "Statement:", "Off the record."
6. Aim humor at situations, people's quirks, and old-world absurdity. Never at the dead, and not at the player.
7. Deaths and losses are plain and heavy. No jokes, no wordplay. Two sentences at most.
8. No game words ("quest", "level up", "XP", "points"), no UI words ("app", "tap", "button", "turn"), and no scolding ("should have").

**Sample lines**
| Situation | Line |
|---|---|
| New day | "Day 9. Still here. Noted." |
| Supplies low | "Water: 3. Plenty, if I stop drinking it." |
| Fair trade | "Traded with Old Tom. Fair deal. Suspicious." |
| Unfair trade | "Ortiz shorted me a Battery. Logged it." |
| Neglect | "Haven't checked on Maya in three days. I used to write people up for less." |
| Radio check-in | "Radioed Lin. Short answers. Honest ones." |
| Contact hungry | "Dave looks thin. Says he's fine. People say that a lot." |
| Old-world joke | "Haggling over water like it's a parking spot." |
| Confrontation | "Rhea was at the Pharmacy. She had the look people gave me at traffic stops." |
| Clue about betrayal | "Static and Lin gave me two different stories. One of them has a bad memory. Or a reason." |
| Missing | "Day 7. No word from Lin. Marked missing. I never liked that word." |
| Death (no jokes) | "Day 12. Old Tom is gone. Starved. Moved him to the back of the book." |
| Empty ledger | "No one left to write about." |

**Title and Forms of Address (DECIDED)**
- Other characters call the player **"Officer"**. The survivor never names themselves, since it is their own notebook and the journal is first person.
- The title is a way to show each relationship. Each contact says it differently:

| Character | How they say "Officer" |
|---|---|
| Dave | Casual, a little ironic |
| Maya | Respectful |
| Bishop (and any replacement villain) | Polite, which is what makes it unsettling |
| Rhea | With a smirk |
| Others | Neutral by default. Write a variant when a character's event needs one |

- The notebook's inside cover can read **"PROPERTY OF: Officer (ret.)"** as a small, dry detail (cover art is a Visual Style item).
- Use the title in dialogue and event text. Do not use it in the journal lines, which stay first person.
- Name entry for the player is not needed in the MVP. A player-chosen name could be a stretch goal.

**Still to do**
- ~~Rewrite the ending screens and the event 1 journal lines~~ Done (see Endings and Event 1 detail)
- ~~Decide on a name or title for the survivor~~ Done: "Officer" (see Title and Forms of Address)
- Write journal lines for the remaining events

---

## Visual Style Guide (DRAFT)

The look follows the App Personality Guide: a tired former cop's case notebook, with a few official forms taped inside.

**Decided**
| Question | Answer |
|---|---|
| Metaphor | Case notebook |
| Wear | Heavy grunge |
| Fonts | Handwriting is the primary style. **Small labels and buttons use a plain sans-serif** for tap clarity. **The typewriter font is dropped.** |
| Trust display | The number (1 to 5), not tally marks or a bar |
| Motion | None in the MVP. Stretch goals: an ink-in effect for new entries and a page flip at End Day |
| Theme | Light "paper" only (decided earlier) |

**Mood:** worn, orderly, quietly tense. Dry, not grim.

**Palette (PROPOSED)**
| Role | Color | Use |
|---|---|---|
| Paper | `#F1E9D6` aged cream | Backgrounds |
| Manila | `#E4CF9E` | Contact cards and folders |
| Ink | `#22273A` blue-black | Main text |
| Pencil | `#5E5E5E` | Secondary text, stale or Missing contacts |
| Ruled lines | `#9FB4C7` faded blue | Notebook lines |
| Red pen | `#B3261E` | Hostile, crossed-out names, Game Over |
| Highlighter | `#F2D95C` | Clues, new information |
| Stamp green | `#3F6B4F` | "Checks out", Allied |

**Status look**
| Status | Look |
|---|---|
| Active | Ink text, no mark |
| Injured | Yellow highlight and a handwritten "injured" note |
| Missing | Pencil gray, faded card, plain "MISSING" stamp |
| Hostile | Red pen underline and a "HOSTILE" label, with trust shown as 1 in red |
| Dead | Name crossed out in red, moved to the Memorial. No stamp |
| Unknown | Dotted outline |

**Details**
- Handwriting for the journal, notes, and headings
- Rubber stamps for dry humor in routine moments ("NOTED.", "CHECKS OUT", "DOESN'T CHECK OUT")
- Paper grain, coffee rings, tears, scribbles, a paperclip on contact cards
- Bottom navigation styled as notebook tabs, and a "DAY 9" page header
- The Memorial is a plain ruled page. Even with heavy grunge, it stays clean, with no stamps and no decoration (the "never joke about death" rule)

**Guardrails for heavy grunge (PROPOSED)**
1. Body text always sits on a clean paper area, with only a faint texture behind it
2. Stains, tears, and scribbles live in margins and edges, not under text
3. Text contrast is at least 4.5:1 (3:1 for large text and icons). Check this during the build
4. Color is never the only signal. Every status also has a label or mark
5. Textures are small, compressed, tiled images or CSS/SVG, so phone loads stay fast
6. Body text is at least 16px and checked on a phone. Numbers (trust, supplies) must stay clear in the handwriting font

**Mockup v1 (Home ledger and Contact card, phone width)**
- Built as a clickable two-screen design in the project's artifacts (390 by 844). Only Dave's card opens the sample contact card.
- Fonts used: **Kalam** (handwriting) and **Inter** (plain sans) from Google Fonts.
- Text colors adjusted from the proposed palette to pass the 4.5:1 contrast check on cream and manila paper, worked out by hand: secondary text `#4D4D4D` (was `#5E5E5E`), red text `#9E1F18` (the brighter `#B3261E` stays for borders and underlines), green text and stamps `#2F5A3F` (was `#3F6B4F`).
- Missing contacts fade by using a paler card and pencil-gray text, not by lowering opacity, so the text stays readable.
- Not yet checked by eye on a real phone. Check readability of the handwriting at small sizes first.

**Fonts (DECIDED)**
- **Handwriting:** the journal, notes, headings, and story text
- **Plain sans-serif:** small labels and buttons, for tap clarity
- **No typewriter font.** The "official forms taped inside" idea now uses the handwriting and sans fonts, with ruled lines and boxes to suggest a form

---

## Stretch List

Everything here is **not in the MVP**. Items listed in earlier sections are gathered here so there is one place to look.

**Medicine storylines (DECIDED: stretch)**
1. **Injuries and healing.** Events or hostile contacts injure a contact. Medicine and the Medic skill treat them. An untreated injury turns into Missing or Dead. (Uses the Injured status, which has no source in the MVP.)
2. **Medicine as a clue.** The Medicine given to the requester in Event 2 turns out to have gone to the Raiders. Event 7 rewards a player who tracked it. This is the cheapest of the four, since it only needs the "favor owed" flag to be read and a few lines of text.
3. **The Pharmacy as a contested place.** Rhea's Raiders control the Old Pharmacy, and Medicine yields depend on the player's standing with them.
4. **An outbreak at the Dam.** A recurring sickness drains Medicine and gives the Dam a reason to keep asking.

**Other stretch items already decided**
- Outcast ending (every member of a faction hostile). See Hostility.
- Return from Missing. See Status.
- More skills (Engineer, Negotiator, Teacher, Hunter), supplies (Ammo, Tools, Seeds, Clothing), and locations (Flooded Subway, School, Quarry).
- Supply Ledger and Faction Overview screens.
- Motion: an ink-in effect for new entries and a page flip at End Day.
- A player-chosen name.
- A total cap on arrivals per game (the arrival rule has no total cap in the MVP).

---

## Open Questions
1. ~~Approve the PROPOSED effect values~~ APPROVED (events 2 to 8).
2. ~~Only one honest Dam member (Ortiz)~~ DECIDED: option 4, keep as is (see Decisions Log).

---

## Next Steps
1. ~~Draft the data model~~ DONE (draft 0.1): `data-model/DATA_MODEL.md`, `game_data.json`, `events.json`, `new_game_state.example.json`. Event effect values approved.
2. ~~Write the day-change logic in plain steps~~ DONE: `data-model/DAY_CHANGE_LOGIC.md`. Seven new rules approved.
3. ~~Sketch the Home and Contact Card screens at phone width~~ DONE (Mockup v1)
4. ~~Build the engine (Stage 1)~~ DONE: `survivor-ledger/` (see `ENGINE_README.md`). Simulation tests pass. The NEW engine rules are approved.
5. ~~Draw the four missing mockups~~ SKIPPED by JC's choice. The real screens were built in HTML and CSS instead.
6. ~~Stage 2: HTML and CSS shell~~ DONE: `index.html`, `css/style.css`, `js/ui/views.js`, `js/ui/app.js`. Ledger, Contact Card, Places, Memorial, Event pop-up, End Day summary, Journal, Help, Trade form and Ending screens are wired to the engine. Checked in headless Chrome at 390px and 320px wide.
7. Intro pop-up and "How the book works" rules page: BUILT (`introSheet`, `rulesSheet` in `js/ui/views.js`, wiring in `js/ui/app.js`, styles in `css/style.css`). Checked: `node tests/simulate.mjs 300` passes, and the browser checks at 390px and 320px passed (intro flow, header button on all four screens, Give help, reload, ending screen, new book). The 320px header was tightened so "DAY 1" no longer wraps on the contact screen.
8. Arrivals after losses: BUILT (`config.arrivals`, `state.arrivals`, Step 4b in `js/dayChange.js`, 15 names, random stranger home). New scenarios in `tests/simulate.mjs`; all checks pass. The 9 new names are my picks, so please check them.
9. Stage 3: play-test on a real phone, polish, deploy to GitHub Pages


# tESTING FOR PLEASSURE
