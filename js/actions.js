// The player's paid actions: radio check-in, visit, trade, give help.
// Each one checks the rules, spends the action and supplies, applies its effect, and writes a journal line.
import { chance, pick } from './rng.js';
import { addJournal, fill, chooseLine } from './text.js';
import { PRESENT, nameOf, supplyName, locationName, hostileIds } from './derived.js';
import { changeSupply, changeTrust, changeFood, visitEffects } from './effects.js';
import { fireEvent, dangerMultiplier } from './events.js';

const REACHABLE = ['active', 'injured', 'unknown'];

function startAction(state) {
  if (state.ending) throw new Error('The game is over.');
  if (state.pendingEvents.length) throw new Error('Deal with the waiting event first.');
  if (state.actionsLeft < 1) throw new Error('No actions left today.');
}

function reachable(state, id) {
  const c = state.contacts[id];
  if (!c || !c.known || !REACHABLE.includes(c.status)) throw new Error('Cannot reach that contact.');
  return c;
}

const touch = (state, c) => {
  c.lastSeenDay = state.day;
  if (c.status === 'unknown') c.status = 'active'; // first real contact
};

// Gifts and trades may not take water or food below the floor, so the player cannot lose by giving everything away.
function checkKeep(state, data, give) {
  for (const [s, n] of Object.entries(give)) {
    if (state.supplies[s] < n) throw new Error('Not enough ' + supplyName(data, s));
    const floor = data.config.keepAtLeast[s] ?? 0;
    if (state.supplies[s] - n < floor) throw new Error('Keep at least ' + floor + ' ' + supplyName(data, s));
  }
}

export function radioCheckIn(state, data, id) {
  startAction(state);
  const c = reachable(state, id);
  if (state.usedToday.radio.includes(id)) throw new Error('Already radioed them today.');
  if (state.supplies.batteries < 1) throw new Error('No Batteries.');
  state.actionsLeft -= 1;
  changeSupply(state, 'batteries', -1);
  changeTrust(state, data, id, 1);
  touch(state, c);
  state.usedToday.radio.push(id);
  addJournal(state, fill(chooseLine(state, data.ev.dayLines.radio), { day: state.day, name: nameOf(state, data, id) }));
  return {};
}

export function visit(state, data, locationId) {
  startAction(state);
  const loc = data.locations.find((l) => l.id === locationId);
  if (!loc || !loc.residents) throw new Error('Nothing to visit there.');
  if (state.usedToday.visit.includes(locationId)) throw new Error('Already went there today.');
  const fuelCost = state.flags.bridgeOpen && locationId === 'overpass' ? 0 : 1;
  if (state.supplies.fuel < fuelCost) throw new Error('No Fuel.');

  state.actionsLeft -= 1;
  changeSupply(state, 'fuel', -fuelCost);
  state.usedToday.visit.push(locationId);
  const { introduced } = visitEffects(state, data, locationId);

  let found = null;
  const y = loc.visitYield;
  if (y && chance(state, y.chance)) {
    changeSupply(state, y.supply, y.amount);
    found = { supply: y.supply, amount: y.amount };
  }

  const dl = data.ev.dayLines;
  let text = fill(chooseLine(state, dl.visit), { day: state.day, location: loc.name });
  if (found) text += ' ' + fill(dl.visitFound, { amount: found.amount, supply: supplyName(data, found.supply) });
  if (introduced) text += ' ' + fill(dl.visitMet, { name: nameOf(state, data, introduced) });
  addJournal(state, text);

  // A hostile contact at this location may confront the player.
  let confrontation = null;
  const here = hostileIds(state, data).filter((id) => state.contacts[id].location === locationId && (state.cooldowns[id] ?? 0) <= state.day);
  if (here.length) {
    const p = Math.min(1, data.config.confrontation.chanceOnVisit * dangerMultiplier(data, locationId));
    if (chance(state, p)) confrontation = fireEvent(state, data, 't_confrontation', { hostile: pick(state, here) });
  }
  return { introduced, found, confrontation };
}

const valueOf = (data, bundle) => Object.entries(bundle).reduce((s, [id, n]) => s + n * data.supplies.find((x) => x.id === id).value, 0);
const units = (bundle) => Object.values(bundle).reduce((s, n) => s + n, 0);
const bundleText = (data, b) => Object.entries(b).map(([k, n]) => `${n} ${supplyName(data, k)}`).join(' and ');

// give / get are bundles such as { scrap: 2 } and { food: 1 }.
export function trade(state, data, id, give, get) {
  startAction(state);
  const c = reachable(state, id);
  if (state.usedToday.trade.includes(id)) throw new Error('Already traded with them today.');
  if (!units(give) || !units(get)) throw new Error('A trade needs both sides.');
  if (units(get) > data.config.trade.maxPerTrade) throw new Error('Too much in one trade.');
  const gv = valueOf(data, give);
  const tv = valueOf(data, get);
  if (gv < tv) throw new Error('They will not take that.');
  checkKeep(state, data, give);

  state.actionsLeft -= 1;
  for (const [s, n] of Object.entries(give)) {
    changeSupply(state, s, -n);
    if (s === 'food') changeFood(state, data, id, n);
  }
  for (const [s, n] of Object.entries(get)) changeSupply(state, s, n);
  if (gv > tv) changeTrust(state, data, id, 1); // a generous trade earns a little trust
  touch(state, c);
  state.usedToday.trade.push(id);
  addJournal(state, fill(data.ev.dayLines.trade, { day: state.day, name: nameOf(state, data, id), gave: bundleText(data, give), got: bundleText(data, get) }));
  return {};
}

export function giveHelp(state, data, id, supplyId, amount) {
  startAction(state);
  const c = reachable(state, id);
  if (state.usedToday.help.includes(id)) throw new Error('Already helped them today.');
  if (!Number.isInteger(amount) || amount < 1) throw new Error('Give at least 1.');
  checkKeep(state, data, { [supplyId]: amount });

  state.actionsLeft -= 1;
  changeSupply(state, supplyId, -amount);
  if (supplyId === 'food') changeFood(state, data, id, amount);
  changeTrust(state, data, id, 1);
  touch(state, c);
  state.usedToday.help.push(id);
  addJournal(state, fill(data.ev.dayLines.help, { day: state.day, name: nameOf(state, data, id), amount, supply: supplyName(data, supplyId) }));
  return {};
}

export { PRESENT, locationName };
