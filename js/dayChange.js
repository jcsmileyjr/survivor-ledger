// End Day: the day-change pass, in the order set out in DAY_CHANGE_LOGIC.md.
import { chance, shuffle } from './rng.js';
import { addJournal, fill, chooseLine } from './text.js';
import { nameOf, supplyName, isSlowDecay } from './derived.js';
import { setEnding, addMemorial } from './effects.js';
import { fireEvent, eligibleRandomEvents, dangerMultiplier, findEvent } from './events.js';

// A contact lost to starvation or Missing. Every `lostToTrigger` losses schedule an arrival for the next day, then the count restarts.
function countLoss(state, data) {
  const rule = data.config.arrivals;
  const a = state.arrivals;
  a.lost += 1;
  if (a.lost >= rule.lostToTrigger) {
    a.lost = 0;
    a.dueDay = state.day + rule.delayDays;
  }
}

const activeCount = (state) => Object.values(state.contacts).filter((c) => c.known && ['active', 'injured'].includes(c.status)).length;

export function endDay(state, data) {
  if (state.ending) throw new Error('The game is over.');
  if (state.pendingEvents.length) throw new Error('Deal with the waiting events first.');
  const summary = { day: 0, supplyUsed: {}, died: [], hungry: [], missing: [], queued: [] };
  state.arrivals ??= { lost: 0, dueDay: null }; // saves from before arrivals existed have no counter

  // Step 1: advance the clock and clear the per-day limits.
  state.day += 1;
  summary.day = state.day;
  state.actionsLeft = data.config.actionsPerDay;
  state.usedToday = { radio: [], visit: [], trade: [], help: [] };

  // Step 2: the player's own supplies. Water or food at 0 ends the game before anything else happens.
  for (const s of data.supplies.filter((x) => x.dailyUse > 0)) {
    state.supplies[s.id] = Math.max(0, state.supplies[s.id] - s.dailyUse);
    summary.supplyUsed[s.id] = s.dailyUse;
  }
  const out = data.supplies.find((s) => s.gameOverAtZero && state.supplies[s.id] === 0);
  if (out) {
    setEnding(state, data, 'starvation', { supply: supplyName(data, out.id).toLowerCase() });
    state.lastDaySummary = summary;
    return summary;
  }
  const dl = data.ev.dayLines;
  addJournal(state, fill(chooseLine(state, dl.open), { day: state.day }) + ' ' + fill(dl.supplyLine, { water: state.supplies.water, food: state.supplies.food }));

  // Step 3: contact food. Most lose 1 every 2 days, Farmers and Cooks every 4. The villain does not eat.
  const cf = data.config.contactFood;
  for (const id of Object.keys(state.contacts)) {
    const c = state.contacts[id];
    if (!c.known || c.food === null || c.status === 'dead' || c.status === 'missing') continue;
    const every = isSlowDecay(state, data, id) ? cf.slowDecayEveryDays : cf.decayEveryDays;
    if (state.day % every !== 0) continue;
    c.food -= 1;
    const name = nameOf(state, data, id);
    if (c.food <= cf.deadAt) {
      c.status = 'dead';
      addMemorial(state, id, 'starvation');
      addJournal(state, fill(dl.death, { day: state.day, name }));
      summary.died.push(id);
      countLoss(state, data);
    } else if (c.food === cf.warnAt) {
      addJournal(state, fill(dl.hungry, { day: state.day, name }));
      summary.hungry.push(id);
    }
  }

  // Step 4: three days without contact turns Active or Injured into Missing. Each one queues Event 6.
  for (const id of Object.keys(state.contacts)) {
    const c = state.contacts[id];
    if (!c.known || !['active', 'injured'].includes(c.status)) continue;
    if (state.day - c.lastSeenDay >= data.config.missingAfterDays) {
      c.status = 'missing';
      summary.missing.push(id);
      fireEvent(state, data, 'e6_gone_quiet', { missing: id });
      countLoss(state, data);
    }
  }

  // Step 4b: a scheduled arrival lands the day after the losses. It reuses Event 5, and only fires while the book is thin.
  let arrivalQueued = false;
  if (state.arrivals.dueDay !== null && state.day >= state.arrivals.dueDay) {
    state.arrivals.dueDay = null;
    if (activeCount(state) <= data.config.arrivals.maxActive) arrivalQueued = !!fireEvent(state, data, 'e5_stranger');
  }

  // Step 5 (derived values) needs no work: shown trust, standing and the hostile list are calculated when asked for.

  // Step 6: scheduled story events. At most one lands on a day.
  const fired = state.schedule.firedEvents;
  let scheduledQueued = false;
  for (const ev of data.ev.events.filter((e) => e.trigger.kind === 'scheduled')) {
    if (scheduledQueued || fired.includes(ev.id)) continue;
    const due = state.schedule[ev.trigger.scheduleKey];
    if (state.day < due) continue;
    const isReveal = ev.id === 'e7_bishops_secret';
    if (isReveal && !(fired.includes('e3_supplies_missing') && fired.includes('e4_visitor'))) continue;
    const item = fireEvent(state, data, ev.id);
    fired.push(ev.id); // even if skipped for lack of a substitute, it never fires twice
    if (item) scheduledQueued = true;
  }

  // Step 7: at most one random event, and none on a day with a scheduled story event or an arrival.
  if (!scheduledQueued && !arrivalQueued) {
    for (const ev of shuffle(state, eligibleRandomEvents(state, data))) {
      const p = Math.min(1, ev.trigger.chancePerDay * dangerMultiplier(data, ev.defaultLocation));
      if (!chance(state, p)) continue;
      if (fireEvent(state, data, ev.id)) {
        state.eventFires[ev.id] = (state.eventFires[ev.id] || 0) + 1;
        break;
      }
    }
  }

  // Step 8: the queue is already in the right order (Missing notices, scheduled event, random event).
  summary.queued = state.pendingEvents.map((p) => p.eventId);
  state.lastDaySummary = summary;
  return summary;
}

export { findEvent };
