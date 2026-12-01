// The app: owns the state, listens for clicks, calls the engine, and redraws.
import * as E from '../engine.js';
import * as V from './views.js';

const root = document.getElementById('app');
let data;
let state;
const ui = { filter: { kind: null, value: null }, sheet: null, sheetId: null, summary: null, result: null, pick: null, toast: null, intro: null };
let toastTimer = null;

// ---------- intro memory ----------
// Kept under its own key, outside the game save, so "Open a new book" never brings the intro back.
const INTRO_KEY = 'survivorLedger.introSeen';

function introSeen() {
  try { return localStorage.getItem(INTRO_KEY) === '1'; } catch { return false; }
}

function markIntroSeen() {
  try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* storage blocked: the intro may show again, nothing breaks */ }
}

function closeIntro() {
  ui.intro = null;
  markIntroSeen();
}

// ---------- saving ----------

function save() {
  try { E.saveGame(state, localStorage); } catch { /* private mode or full storage: the game still plays, it just will not persist */ }
}

function startNewGame() {
  state = E.newGame(data);
  Object.assign(ui, { filter: { kind: null, value: null }, sheet: null, sheetId: null, summary: null, result: null, pick: null });
  location.hash = '#/ledger';
  commit();
}

// ---------- routing ----------

function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  if (parts[0] === 'contact' && state.contacts[parts[1]]?.known && state.contacts[parts[1]].status !== 'dead') return { name: 'contact', id: parts[1] };
  if (parts[0] === 'places') return { name: 'places' };
  if (parts[0] === 'memorial') return { name: 'memorial' };
  return { name: 'ledger' };
}

// ---------- drawing ----------

function render() {
  const r = route();
  const keepScroll = document.getElementById('screen')?.scrollTop ?? 0;
  let body;
  if (r.name === 'contact') body = V.header(state, data, { back: { href: '#/ledger', label: 'Ledger' } }) + V.contact(state, data, r.id);
  else if (r.name === 'places') body = V.header(state, data) + V.places(state, data);
  else if (r.name === 'memorial') body = V.header(state, data) + V.memorial(state, data);
  else body = V.header(state, data) + V.ledger(state, data, ui);

  let overlay = '';
  if (state.ending) overlay = V.endingSheet(state, data);
  else if (ui.result) overlay = V.resultSheet(ui.result);
  else if (ui.summary) overlay = V.summarySheet(state, data, ui.summary);
  else if (state.pendingEvents.length) overlay = V.eventSheet(state, data, ui);
  else if (ui.intro) overlay = V.introSheet(ui.intro);
  else if (ui.sheet === 'rules') overlay = V.rulesSheet(data);
  else if (ui.sheet === 'journal') overlay = V.journalSheet(state);
  else if (ui.sheet === 'help') overlay = V.helpSheet(state, data, ui.sheetId);
  else if (ui.sheet === 'trade') overlay = V.tradeSheet(state, data, ui.sheetId);

  const toast = ui.toast ? `<div class="toast ${ui.toast.error ? 'toast--error' : ''}" role="status">${V.esc(ui.toast.text)}</div>` : '';
  root.innerHTML = body + V.nav(r) + overlay + toast;
  const screen = document.getElementById('screen');
  if (screen) screen.scrollTop = keepScroll;
  root.querySelector('.overlay .sheet')?.focus({ preventScroll: true });
  if (document.getElementById('verdict')) updateVerdict();
}

function commit() {
  save();
  render();
}

function toast(text, error = false) {
  clearTimeout(toastTimer);
  ui.toast = { text, error };
  render();
  toastTimer = setTimeout(() => { ui.toast = null; render(); }, error ? 3500 : 5500);
}

// Runs an engine call. Rule refusals (not enough Fuel, already did that today) show as a message.
function attempt(fn, { showJournal = true } = {}) {
  const before = state.journal.length;
  try {
    fn();
  } catch (e) {
    toast(e.message, true);
    return false;
  }
  save();
  ui.toast = null;
  if (showJournal && state.journal.length > before && !state.pendingEvents.length && !state.ending) toast(state.journal[state.journal.length - 1].text);
  else render();
  return true;
}

// ---------- trade form ----------

function updateVerdict() {
  const form = document.querySelector('form[data-form="trade"]');
  if (!form) return;
  const v = (n) => data.supplies.find((s) => s.id === n).value;
  const give = v(form.give.value) * Number(form.giveN.value || 0);
  const get = v(form.get.value) * Number(form.getN.value || 0);
  const el = document.getElementById('verdict');
  el.textContent = give >= get ? (give > get ? 'Generous. They will like that.' : 'Fair, by my count.') : 'Not enough. They will not take it.';
}

// ---------- events ----------

root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  const id = el.dataset.id;

  if (act === 'filter-kind') { ui.filter = { kind: el.dataset.kind || null, value: null }; return render(); }
  if (act === 'filter-value') { ui.filter.value = ui.filter.value === el.dataset.value ? null : el.dataset.value; if (!ui.filter.value) ui.filter = { kind: ui.filter.kind, value: null }; return render(); }
  if (act === 'open-journal') { ui.sheet = 'journal'; return render(); }
  if (act === 'close-sheet') { ui.sheet = null; return render(); }
  if (act === 'open-trade') { ui.sheet = 'trade'; ui.sheetId = id; return render(); }
  if (act === 'open-help') { ui.sheet = 'help'; ui.sheetId = id; return render(); }
  if (act === 'open-rules') { ui.sheet = 'rules'; return render(); }
  if (act === 'open-intro') { ui.sheet = null; ui.intro = 1; return render(); }
  if (act === 'intro-next') { ui.intro += 1; return render(); }
  if (act === 'intro-skip' || act === 'intro-start') { closeIntro(); return render(); }
  if (act === 'intro-rules') { closeIntro(); ui.sheet = 'rules'; return render(); }
  if (act === 'new-book') { if (confirm('Close this book and open a new one? The current one is lost.')) startNewGame(); return; }
  if (act === 'start-over') return startNewGame();

  if (act === 'end-day') {
    if (state.actionsLeft > 0 && !confirm(`You have ${state.actionsLeft} action${state.actionsLeft === 1 ? '' : 's'} left. They will be lost. End the day?`)) return;
    try { ui.summary = E.endDay(state, data); } catch (err) { return toast(err.message, true); }
    return commit();
  }
  if (act === 'continue-summary') { ui.summary = null; return render(); }

  if (act === 'radio') return attempt(() => E.radioCheckIn(state, data, id));
  if (act === 'visit') { ui.sheet = null; return attempt(() => E.visit(state, data, el.dataset.loc)); }

  // event pop-up
  if (act === 'pick') { ui.pick = el.dataset.choice; return render(); }
  if (act === 'unpick') { ui.pick = null; return render(); }
  if (act === 'continue') { ui.result = null; ui.pick = null; return render(); }
  if (act === 'choose') {
    const item = state.pendingEvents[0];
    const before = state.journal.length;
    try { E.chooseOption(state, data, item.uid, el.dataset.choice, el.dataset.sub || null); } catch (err) { return toast(err.message, true); }
    ui.result = { title: E.findEvent(data, item.eventId).title, lines: state.journal.slice(before).map((j) => j.text) };
    ui.pick = null;
    return commit();
  }
});

root.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  const id = form.dataset.id;
  if (form.dataset.form === 'help') {
    if (attempt(() => E.giveHelp(state, data, id, form.supply.value, Number(form.amount.value)))) ui.sheet = null;
  } else if (form.dataset.form === 'trade') {
    if (attempt(() => E.trade(state, data, id, { [form.give.value]: Number(form.giveN.value) }, { [form.get.value]: Number(form.getN.value) }))) ui.sheet = null;
  }
  render();
});

root.addEventListener('input', (e) => {
  if (e.target.id === 'notes') {
    state.contacts[e.target.dataset.contact].notes = e.target.value; // notes are free: no action, no re-draw
    save();
  }
  if (e.target.closest('form[data-form="trade"]')) updateVerdict();
});
root.addEventListener('change', (e) => { if (e.target.closest('form[data-form="trade"]')) updateVerdict(); });

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && ui.sheet && !ui.intro &&!state.pendingEvents.length && !state.ending && !ui.summary) { ui.sheet = null; render(); }
});
window.addEventListener('hashchange', () => { ui.sheet = null; render(); });

// ---------- start ----------

try {
  data = await E.loadData('./data/');
  state = E.loadGame(localStorage) ?? E.newGame(data);
  save();
  // First visit only. A saved game with an ending or a waiting event is never covered by it.
  if (!introSeen() && !state.ending && !state.pendingEvents.length) ui.intro = 1;
  render();
} catch (err) {
  root.innerHTML = `<p class="fatal">The book will not open. ${V.esc(err.message)}<br><br>If you opened this file by double-clicking it, run a small local server instead (for example <code>python -m http.server</code>) and open the address it prints.</p>`;
}
