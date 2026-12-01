// Views: functions that turn the game state into HTML strings. No state changes happen here.
import * as E from '../engine.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const SUPPLY_LABEL = { water: 'WATER', food: 'FOOD', medicine: 'MEDS', fuel: 'FUEL', batteries: 'BATT', scrap: 'SCRAP' };
const STATUS_LABEL = { active: 'ACTIVE', injured: 'INJURED', unknown: 'UNKNOWN', missing: 'MISSING', hostile: 'HOSTILE' };
const STATUS_RANK = { hostile: 0, active: 1, injured: 1, unknown: 2, missing: 3 };
const TORN = 'M0 0H430V4L412 9L398 3L381 8L366 2L349 7L335 3L317 9L302 4L286 8L270 2L253 7L239 3L221 9L206 4L190 8L174 2L157 7L143 3L125 9L110 4L94 8L78 3L60 8L44 4L26 9L12 3L0 6Z';

// ---------- small helpers ----------

export function statusOf(state, data, id) {
  const c = state.contacts[id];
  if (['active', 'unknown'].includes(c.status) && E.shownTrust(state, data, id) === 1) return 'hostile';
  return c.status;
}

// Skills are known for everyone in the ledger, except strangers who have not told you yet.
function skillsText(state, data, id) {
  const c = state.contacts[id];
  if (c.generated && !c.skillsRevealed) return 'Skills: not yet told';
  return E.info(state, data, id).skills.map((s) => data.skills.find((k) => k.id === s).name).join(' · ');
}

const factionName = (data, id) => data.factions.find((f) => f.id === id).name;
const ago = (state, day) => (state.day - day <= 0 ? 'today.' : state.day - day === 1 ? '1 day ago.' : `${state.day - day} days ago.`);
const knownIds = (state) => Object.keys(state.contacts).filter((id) => state.contacts[id].known && ['active', 'injured', 'unknown', 'missing'].includes(state.contacts[id].status));

// ---------- header and navigation ----------

export function header(state, data, { back = null } = {}) {
  const dots = Array.from({ length: data.config.actionsPerDay }, (_, i) => `<i class="${i < state.actionsLeft ? '' : 'used'}"></i>`).join('');
  const supplies = data.supplies
    .map((s) => `<div class="${['water', 'food'].includes(s.id) && state.supplies[s.id] <= 3 ? 'low' : ''}"><b>${state.supplies[s.id]}</b><span>${SUPPLY_LABEL[s.id]}</span></div>`)
    .join('');
  const left = back
    ? `<a class="back" href="${back.href}"><svg width="10" height="16" viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2L2 8l6 6" fill="none" stroke="#22273A" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>${esc(back.label)}</a>`
    : '';
  return `<header class="hdr">
    <div class="hdr__top">${left}<div class="hdr__day">DAY ${state.day}</div>
      <div class="hdr__right"><span class="label">Actions</span><div class="dots" role="img" aria-label="Actions left today: ${state.actionsLeft} of ${data.config.actionsPerDay}">${dots}</div>
        <button class="rulesbtn" type="button" data-act="open-rules" aria-label="How the book works">?</button></div></div>
    <div class="supplies" role="group" aria-label="Supplies">${supplies}</div>
    <svg class="torn" viewBox="0 0 430 10" preserveAspectRatio="none" aria-hidden="true"><path d="${TORN}" fill="#F1E9D6" stroke="#22273A" stroke-opacity="0.25"/></svg>
  </header>`;
}

export function nav(route) {
  const cur = route.name === 'contact' ? 'ledger' : route.name;
  const tab = (name, label) => `<a href="#/${name}" ${cur === name ? 'aria-current="page"' : ''}>${label}</a>`;
  return `<nav class="nav" aria-label="Sections">${tab('ledger', 'Ledger')}${tab('places', 'Places')}${tab('memorial', 'Memorial')}</nav>`;
}

// ---------- ledger ----------

const FILTERS = {
  skill: (d) => d.skills.map((s) => ({ v: s.id, l: s.name })),
  status: () => ['active', 'unknown', 'missing', 'hostile'].map((s) => ({ v: s, l: s[0].toUpperCase() + s.slice(1) })),
  faction: (d) => d.factions.map((f) => ({ v: f.id, l: f.name })),
  location: (d) => d.locations.filter((l) => l.residents).map((l) => ({ v: l.id, l: l.name })),
};

function matches(state, data, id, filter) {
  if (!filter.kind) return true;
  const c = state.contacts[id];
  if (filter.kind === 'skill') return E.info(state, data, id).skills.includes(filter.value) && !(c.generated && !c.skillsRevealed);
  if (filter.kind === 'status') return statusOf(state, data, id) === filter.value;
  if (filter.kind === 'faction') return c.faction === filter.value;
  return c.location === filter.value;
}

function card(state, data, id) {
  const c = state.contacts[id];
  const st = statusOf(state, data, id);
  const note = c.notes.split('\n')[0].slice(0, 70);
  const trust = E.shownTrust(state, data, id);
  return `<a class="card card--${st}" href="#/contact/${esc(id)}">
    <div class="card__name">${esc(E.nameOf(state, data, id))}</div>
    <div class="card__row"><span class="status">${STATUS_LABEL[st]}</span><span class="card__sub" style="margin:0">${esc(skillsText(state, data, id))}</span></div>
    <div class="card__sub">${esc(factionName(data, c.faction))} · ${esc(E.locationName(data, c.location))}</div>
    ${note ? `<div class="card__note">${esc(note)}</div>` : ''}
    <div class="card__trust"><b>${trust}</b><span class="label">Trust</span></div>
    ${c.status === 'missing' ? '<span class="stamp">MISSING</span>' : ''}
  </a>`;
}

export function ledger(state, data, ui) {
  const f = ui.filter;
  const ids = knownIds(state)
    .filter((id) => matches(state, data, id, f))
    .sort((a, b) => STATUS_RANK[statusOf(state, data, a)] - STATUS_RANK[statusOf(state, data, b)]);
  const last = state.journal[state.journal.length - 1];
  const chip = (kind, label) => `<button class="chip" type="button" data-act="filter-kind" data-kind="${kind ?? ''}" aria-pressed="${(f.kind ?? '') === (kind ?? '')}">${label}</button>`;
  const sub = f.kind
    ? `<div class="chips chips--sub" role="group" aria-label="Filter by ${f.kind}">${FILTERS[f.kind](data)
        .map((o) => `<button class="chip" type="button" data-act="filter-value" data-value="${esc(o.v)}" aria-pressed="${f.value === o.v}">${esc(o.l)}</button>`)
        .join('')}</div>`
    : '';
  const blocked = state.pendingEvents.length > 0 || !!state.ending;
  return `<main class="screen" id="screen">
      <button class="tape" type="button" data-act="open-journal" aria-label="Open the whole journal">${esc(last.text)}<small>TAP FOR THE WHOLE JOURNAL</small></button>
      <div class="chips" role="group" aria-label="Filter the ledger">${chip(null, 'All')}${chip('skill', 'Skill')}${chip('status', 'Status')}${chip('faction', 'Faction')}${chip('location', 'Location')}</div>
      ${sub}
      <div class="cards">${ids.length ? ids.map((id) => card(state, data, id)).join('') : '<p class="hint">Nobody matches. The book is not at fault.</p>'}</div>
      <button class="linkbtn" type="button" data-act="new-book">Open a new book</button>
    </main>
    <div class="dock"><button class="endday" type="button" data-act="end-day" ${blocked ? 'disabled' : ''}>END DAY</button>
    ${state.actionsLeft > 0 ? `<div class="hint" style="text-align:center;margin-top:4px">${state.actionsLeft} unused action${state.actionsLeft === 1 ? '' : 's'} will be lost.</div>` : ''}</div>`;
}

// ---------- contact card ----------

function foodText(c, max) {
  // The villain never loses food. His card shows him as always well fed, a clue a careful player can notice.
  const food = c.food === null ? max : c.food;
  return { n: food, line: food <= 1 ? 'Looks hungry.' : food === 2 ? 'Looks thin.' : 'Eats fine.' };
}

export function contact(state, data, id) {
  const c = state.contacts[id];
  const st = statusOf(state, data, id);
  const info = E.info(state, data, id);
  const shown = E.shownTrust(state, data, id);
  const mod = shown - c.baseTrust;
  const fd = foodText(c, data.config.contactFood.max);
  const right = c.tips.right;
  const total = right + c.tips.wrong;
  const reachable = ['active', 'injured', 'unknown'].includes(c.status);
  const can = reachable && state.actionsLeft > 0 && !state.pendingEvents.length && !state.ending;
  const loc = data.locations.find((l) => l.id === c.location);
  const free = state.flags.bridgeOpen && c.location === 'overpass';
  const visitOk = can && loc.residents;
  const stamp = total === 0 ? '' : c.tips.wrong === 0 ? '<span class="stamp stamp--green">CHECKS OUT</span>' : right < c.tips.wrong ? '<span class="stamp stamp--red">DOESN\'T CHECK OUT</span>' : '';
  const skills = skillsText(state, data, id);
  const pills = c.generated && !c.skillsRevealed ? '' : info.skills.map((s) => `<span class="pill">${esc(data.skills.find((k) => k.id === s).name)}</span>`).join('');
  return `<main class="screen" id="screen">
    <section class="sheetcard">
      <div class="sheetcard__top">
        <div style="min-width:0"><h1>${esc(info.name)}</h1>
          <div style="margin-top:4px"><span class="status ${st === 'hostile' ? 'status--hostile' : ''}">${STATUS_LABEL[st]}</span></div>
          <div class="hint" style="margin-top:6px">${esc(factionName(data, c.faction))} · ${esc(loc.name)}</div>
          <div class="pills">${pills || `<span class="hint">${esc(skills)}</span>`}</div></div>
        <div class="trustcircle ${st === 'hostile' ? 'hostile' : ''}"><div class="num">${shown}</div><span class="label">Trust</span><span class="word">${esc(data.config.trust.labels[shown])}</span></div>
      </div>
      <div class="hint" style="margin-top:10px">Shown trust ${shown} = base ${c.baseTrust}, faction ${mod >= 0 ? '+' : ''}${mod}</div>
    </section>
    <div class="stats">
      <div class="stat"><span class="label">Food</span><b>${fd.n} of ${data.config.contactFood.max}</b><span class="hand">${fd.line}</span></div>
      <div class="stat"><span class="label">Last seen</span><b>${c.lastSeenDay === null ? '—' : 'Day ' + c.lastSeenDay}</b><span class="hand">${c.lastSeenDay === null ? 'Not yet.' : ago(state, c.lastSeenDay)}</span></div>
      <div class="stat"><span class="label">Score</span><b>${total ? `${right} for ${total}` : 'None'}</b><span>${stamp}</span></div>
    </div>
    <section>
      <label class="label" for="notes" style="display:block;margin-bottom:4px">Your notes</label>
      <textarea class="notes" id="notes" data-contact="${esc(id)}" maxlength="300" rows="4" placeholder="Promises, debts, suspicions.">${esc(c.notes)}</textarea>
    </section>
    <section>
      <div class="hint" style="margin-bottom:8px">${reachable ? 'Each costs 1 of your actions today.' : 'No way to reach them now.'}</div>
      <div class="actions">
        <button class="act" type="button" data-act="radio" data-id="${esc(id)}" ${can ? '' : 'disabled'}><b>Radio check-in</b><span>Uses 1 Battery</span></button>
        <button class="act" type="button" data-act="visit" data-loc="${esc(c.location)}" ${visitOk ? '' : 'disabled'}><b>Visit ${esc(loc.name)}</b><span>${free ? 'Free: the bridge is open' : 'Uses 1 Fuel'}</span></button>
        <button class="act" type="button" data-act="open-trade" data-id="${esc(id)}" ${can ? '' : 'disabled'}><b>Trade</b><span>Swap supplies</span></button>
        <button class="act" type="button" data-act="open-help" data-id="${esc(id)}" ${can ? '' : 'disabled'}><b>Give help</b><span>Uses your stock</span></button>
      </div>
    </section>
  </main>`;
}

// ---------- places and memorial ----------

export function places(state, data) {
  const can = state.actionsLeft > 0 && !state.pendingEvents.length && !state.ending;
  const body = data.locations
    .map((l) => {
      const here = Object.keys(state.contacts).filter((id) => state.contacts[id].known && state.contacts[id].location === l.id && ['active', 'injured', 'unknown', 'missing'].includes(state.contacts[id].status));
      const free = state.flags.bridgeOpen && l.id === 'overpass';
      // usedToday is cleared at End Day, so this only ever shows today's trips
      const visited = state.usedToday.visit.includes(l.id);
      return `<section class="place">
        <div class="row"><h2>${esc(l.name)}</h2><span class="danger ${l.danger === 'high' ? 'danger--high' : ''}">${l.danger.toUpperCase()} DANGER</span></div>
        ${visited ? '<div class="hint"><b>Visited today.</b></div>' : ''}
        <div class="hint">${l.residents ? (here.length ? 'In the book: ' + here.map((id) => esc(E.nameOf(state, data, id))).join(', ') : 'Nobody in the book here yet.') : 'Home. Nobody lives here but you.'}</div>
        ${l.residents ? `<div class="row"><span class="hint">${free ? 'Free: the bridge is open' : 'Uses 1 Fuel'} and 1 action</span><button class="btn" type="button" data-act="visit" data-loc="${l.id}" ${can ? '' : 'disabled'}>Visit</button></div>` : ''}
      </section>`;
    })
    .join('');
  return `<main class="screen" id="screen"><h1 class="hand" style="margin:0;font-size:34px">Places</h1>${body}</main>`;
}

export function memorial(state, data) {
  const rows = state.memorial
    .map((m) => {
      const name = esc(E.nameOf(state, data, m.id));
      const c = state.contacts[m.id];
      const where = esc(E.locationName(data, c.location));
      const text = m.cause === 'starvation' ? `${name}. Starved. Day ${m.day}.` : `${name}. Missing. Last seen at ${where}, Day ${c.lastSeenDay}. Written off Day ${m.day}.`;
      return `<li>${text}</li>`;
    })
    .join('');
  return `<main class="screen memorial" id="screen"><h1>Memorial</h1>${rows ? `<ul>${rows}</ul>` : '<p class="hand" style="font-size:20px">Nothing written here yet.</p>'}</main>`;
}

// ---------- sheets ----------

const sheet = (inner, { full = false, label }) =>
  `<div class="overlay"><section class="sheet ${full ? 'sheet--full' : ''}" role="dialog" aria-modal="true" aria-label="${esc(label)}" tabindex="-1">${inner}</section></div>`;

function costLine(data, ch) {
  if (!ch.ok) return ch.reason || '';
  const parts = [];
  if (ch.cost?.actions) parts.push(`${ch.cost.actions} action`);
  for (const [k, n] of Object.entries(ch.cost?.supplies || {})) {
    const name = data.supplies.find((s) => s.id === k).name;
    parts.push(`${n} ${n === 1 && name === 'Batteries' ? 'Battery' : name}`);
  }
  return parts.length ? 'Uses ' + parts.join(', ') : 'Free';
}

// Shown after a choice. It does not depend on the event still waiting, since the chosen event is already gone.
export function resultSheet(result) {
  return sheet(`<h2>${esc(result.title)}</h2>
    <div class="outcome">${result.lines.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    <button class="btn btn--solid" type="button" data-act="continue">Continue</button>`, { label: result.title });
}

export function eventSheet(state, data, ui) {
  const item = state.pendingEvents[0];
  const ev = E.findEvent(data, item.eventId);
  const scene = E.renderScene(state, data, item)
    .map((l) => (l.type === 'narration' ? `<p>${esc(l.text)}</p>` : `<p class="speech"><span class="who">${esc(l.speaker)}</span>${l.tag ? `<span class="tag">(${esc(l.tag)}) </span>` : ''}&ldquo;${esc(l.text)}&rdquo;</p>`))
    .join('');
  const choices = E.listChoices(state, data, item);
  const picked = ui.pick ? choices.find((c) => c.id === ui.pick) : null;
  let buttons;
  if (picked?.subChoices) {
    buttons = `<div class="hint">How do you want to do it?</div>` + picked.subChoices.map((s) => `<button class="choice" type="button" data-act="choose" data-choice="${picked.id}" data-sub="${s.id}" ${s.ok ? '' : 'disabled'}><b>${esc(s.label)}</b><span>${esc(costLine(data, s))}</span></button>`).join('') +
      `<button class="linkbtn" type="button" data-act="unpick">Back</button>`;
  } else {
    buttons = choices.map((c) => `<button class="choice" type="button" ${c.subChoices ? `data-act="pick" data-choice="${c.id}"` : `data-act="choose" data-choice="${c.id}"`} ${c.ok ? '' : 'disabled'}><b>${esc(c.label)}</b><span>${esc(c.subChoices ? (c.ok ? 'Choose how' : 'No way to do it right now') : costLine(data, c))}</span></button>`).join('');
  }
  return sheet(`<h2>${esc(ev.title)}</h2><div class="scene">${scene}</div><div class="choices">${buttons}</div>`, { label: ev.title });
}

export function summarySheet(state, data, s) {
  const names = (ids) => ids.map((id) => esc(E.nameOf(state, data, id)));
  const used = Object.entries(s.supplyUsed).map(([k, n]) => `${data.supplies.find((x) => x.id === k).name} -${n}`).join(', ');
  const lines = [
    `<li>Used: ${esc(used)}.</li>`,
    ...names(s.died).map((n) => `<li>${n} is dead. Starved.</li>`),
    ...names(s.missing).map((n) => `<li>${n} has not checked in. Marked missing.</li>`),
    ...names(s.hungry).map((n) => `<li>${n} looks thin.</li>`),
    s.queued.length ? `<li>${s.queued.length} thing${s.queued.length === 1 ? '' : 's'} waiting for you.</li>` : '<li>Nothing else. Quiet. I don\'t trust it.</li>',
  ].join('');
  return sheet(`<p class="day">DAY ${s.day}</p><div class="summary"><ul>${lines}</ul></div><button class="btn btn--solid" type="button" data-act="continue-summary">Continue</button>`, { label: `Day ${s.day} summary` });
}

export function endingSheet(state, data) {
  const e = E.renderEnding(state, data);
  const [head, ...rest] = e.lines;
  return sheet(`<div class="ending-lines"><p class="endlabel">${esc(e.name.toUpperCase())}</p><p class="day" style="font-family:var(--hand)">${esc(head)}</p>${rest.map((l) => `<p>${esc(l)}</p>`).join('')}</div>
    <button class="btn btn--solid" type="button" data-act="start-over">${esc(e.button)}</button>`, { full: true, label: e.name });
}

export function journalSheet(state) {
  const rows = state.journal.slice().reverse().map((j) => `<li>${esc(j.text)}</li>`).join('');
  return sheet(`<h2>Journal</h2><ul class="journal-list">${rows}</ul><button class="btn" type="button" data-act="close-sheet">Close</button>`, { label: 'Journal' });
}

// ---------- intro and rules ----------

// The three story pages, in the survivor's voice. Each page is under 60 words.
const INTRO_PAGES = [
  { cover: 'PROPERTY OF: Officer (ret.)', lines: ['Day 1. Opened a new book. Old habit. Write it down or it didn\'t happen.'] },
  { lines: ['The badge doesn\'t mean much now. People still call me Officer. Some say it like a joke. Some say it like a plea.', 'Nobody\'s keeping records anymore. I am. Names. Skills. Who owes what. Who lied.'] },
  { lines: ['One question runs the whole book. Can I trust this person with my life?', 'Most of what I write down will check out. Not all of it. I\'ll find out which.'] },
];

// page is 1, 2 or 3. The page number is written out ("1 of 3"), so it never relies on color.
export function introSheet(page) {
  const p = INTRO_PAGES[page - 1];
  const last = page === INTRO_PAGES.length;
  const buttons = last
    ? `<button class="btn btn--solid" type="button" data-act="intro-start">Start the book</button>
       <button class="linkbtn" type="button" data-act="intro-rules">How the book works</button>`
    : `<button class="btn btn--solid" type="button" data-act="intro-next">Next</button>
       <button class="linkbtn" type="button" data-act="intro-skip">Skip</button>`;
  return sheet(`<div class="intro">
      ${p.cover ? `<p class="intro__cover">${esc(p.cover)}</p>` : ''}
      <div class="intro__text">${p.lines.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
      <p class="intro__page">${page} of ${INTRO_PAGES.length}</p>
      <div class="intro__buttons">${buttons}</div>
    </div>`, { full: true, label: 'Inside cover' });
}

// A plain reference form. Numbers come from the loaded data so they cannot drift from the engine.
// The costs of 1 Battery and 1 Fuel are fixed in actions.js (not in the data), so they are written out here.
export function rulesSheet(data) {
  const n = data.config.actionsPerDay;
  const missing = data.config.missingAfterDays;
  const daily = data.supplies.find((s) => s.id === 'water').dailyUse;
  const box = (title, text) => `<section class="rules__box"><h3>${title}</h3><p>${text}</p></section>`;
  return sheet(`<div class="rules">
      <h2>How the book works</h2>
      ${box('Each day', `${n} actions. Radio check-in (1 Battery). Visit (1 Fuel). Trade. Give help. Reading and notes are free. End Day when finished. Unused actions are lost.`)}
      ${box('Trust, 1 to 5', `1 hostile, 5 ally. It rises one step at a time through radio check-ins, help and generous trades, once per contact per day. Visiting does not raise it. Their faction can add or subtract 1 from the number shown.`)}
      ${box('Supplies', `Water and Food drop ${daily} a day. Either at 0 ends the book. Medicine, Fuel, Batteries and Scrap are spent on actions and trades.`)}
      ${box('Contacts', `They eat too. A contact with no Food dies. Giving Food feeds them. A hungry contact shows a warning.`)}
      ${box('Missing', `${missing} days without contact and a name is marked Missing for good. A visit counts as contact for everyone at that place.`)}
      ${box('Visits', `They can introduce new people and turn up supplies. Hostile contacts may be waiting.`)}
      ${box('When something happens', `It has to be answered before the day moves on.`)}
    </div>
    <button class="linkbtn" type="button" data-act="open-intro">Inside cover</button>
    <button class="btn" type="button" data-act="close-sheet">Close</button>`, { label: 'How the book works' });
}

const supplyOptions =(data, state, sel) => data.supplies.map((s) => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)} (you have ${state.supplies[s.id]})</option>`).join('');

export function helpSheet(state, data, id) {
  return sheet(`<h2>Give help to ${esc(E.nameOf(state, data, id))}</h2>
    <form class="form" data-form="help" data-id="${esc(id)}"><label>Give<span class="pair"><select name="supply">${supplyOptions(data, state, 'food')}</select><input name="amount" type="number" min="1" max="5" value="1" inputmode="numeric"></span></label>
    <div class="hint">Costs 1 action. Raises their trust by 1. Food also feeds them.</div>
    <button class="btn btn--solid" type="submit">Give</button></form>
    <button class="linkbtn" type="button" data-act="close-sheet">Cancel</button>`, { label: 'Give help' });
}

export function tradeSheet(state, data, id) {
  return sheet(`<h2>Trade with ${esc(E.nameOf(state, data, id))}</h2>
    <form class="form" data-form="trade" data-id="${esc(id)}">
      <label>You give<span class="pair"><select name="give">${supplyOptions(data, state, 'scrap')}</select><input name="giveN" type="number" min="1" max="9" value="2" inputmode="numeric"></span></label>
      <label>You get<span class="pair"><select name="get">${supplyOptions(data, state, 'fuel')}</select><input name="getN" type="number" min="1" max="${data.config.trade.maxPerTrade}" value="1" inputmode="numeric"></span></label>
      <div class="verdict" id="verdict" aria-live="polite"></div>
      <div class="hint">Costs 1 action. They accept when what you give is worth at least what you get. Up to ${data.config.trade.maxPerTrade} items back.</div>
      <button class="btn btn--solid" type="submit">Trade</button></form>
    <button class="linkbtn" type="button" data-act="close-sheet">Cancel</button>`, { label: 'Trade' });
}
