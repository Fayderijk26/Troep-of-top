import { S } from './state.js';
import { I } from './art.js?v=roze1';
import { $, esc, nameOf, plural } from './ui.js';

/* ---------- Weergave per groep: zoeken, filters en selectie ---------- */
// Hoort bij één geopende groep. Een andere groep begint zonder filters.
export function view() {
  if (S.view?.epoch !== S.epoch)
    S.view = {
      epoch: S.epoch,
      q: '',
      by: '',
      place: '',
      comment: false,
      status: 'all',
      picks: null,
      working: '',
      retry: null,
    };
  return S.view;
}

const plain = (s) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
const NO_PLACE = '-';
const placeKey = (i) => plain(i.place).replace(/\s+/g, ' ') || NO_PLACE;

export const filtered = (v = view()) => !!(v.q.trim() || v.by || v.place || v.comment);
export function search(items, v = view()) {
  const words = plain(v.q).split(/\s+/).filter(Boolean);
  return items.filter((i) => {
    if (v.by && i.by !== v.by) return false;
    if (v.place && placeKey(i) !== v.place) return false;
    if (v.comment && !i.comment) return false;
    if (!words.length) return true;
    const text = plain([i.place, i.comment, i.question, i.request, i.answer].join(' '));
    return words.every((w) => text.includes(w));
  });
}

/* ---------- Aantallen ---------- */
export function counts(items) {
  const n = { total: items.length, open: 0, keep: 0, toss: 0, later: 0, info: 0, gone: 0, keepGone: 0 };
  for (const i of items) {
    n[i.verdict || 'open']++;
    if (i.gone) n.gone++;
    if (i.gone && i.verdict === 'keep') n.keepGone++;
  }
  n.judged = n.total - n.open;
  return n;
}
// 'Mag weg' en 'Houden' tellen ook wat al is opgeruimd, zodat de aantallen optellen tot het totaal.
export const byStatus = (items, status) =>
  status === 'all'
    ? items
    : items.filter((i) => (status === 'gone' ? i.gone : (i.verdict || 'open') === status));

export const bar = (value, total, text) =>
  `<div class="judged"><progress max="${total || 1}" value="${value}" aria-label="${esc(text)}"></progress><span>${esc(text)}</span></div>`;

export function statusPanel(items, status) {
  const n = counts(items),
    tossGone = n.gone - n.keepGone;
  const tiles = [
    ['open', 'Nog beoordelen', ''],
    ['keep', 'Houden', n.keepGone ? n.keepGone + ' opgeruimd' : ''],
    ['toss', 'Mag weg', n.toss > tossGone ? 'nog ' + (n.toss - tossGone) + ' op te ruimen' : ''],
    ['later', 'Twijfel', ''],
    ['info', 'Actie nodig', ''],
    ['gone', 'Opgeruimd', n.keepGone ? tossGone + ' weg, ' + n.keepGone + ' houden' : n.toss ? 'van ' + n.toss : ''],
  ];
  return `${bar(n.judged, n.total, n.judged + ' van ' + n.total + ' beoordeeld')}
  <div class="tiles" role="group" aria-label="Filter op status">
    <button class="tile all" data-f="all" aria-pressed="${status === 'all'}"><b>${n.total}</b><span>${filtered() ? 'Gevonden' : 'Totaal gefotografeerd'}</span></button>
    ${tiles.map(([k, label, sub]) => `<button class="tile ${k}" data-f="${k}" aria-pressed="${status === k}"><b>${n[k]}</b><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</button>`).join('')}
  </div>`;
}

/* ---------- Zoekbalk en keuzelijsten ---------- */
export function tools(items) {
  const v = view(),
    people = new Map(),
    places = new Map();
  for (const i of items) {
    people.set(i.by, nameOf(i.by));
    const key = placeKey(i);
    if (!places.has(key)) places.set(key, key === NO_PLACE ? 'Zonder locatie' : i.place.trim());
  }
  const sort = (map) =>
    [...map].sort(
      (a, b) => (a[0] === NO_PLACE) - (b[0] === NO_PLACE) || a[1].localeCompare(b[1], 'nl', { numeric: true })
    );
  // Bestaat een gekozen locatie of persoon niet meer, dan vervalt dat filter.
  if (v.by && !people.has(v.by)) v.by = '';
  if (v.place && !places.has(v.place)) v.place = '';
  const select = (id, label, all, map, value) =>
    `<label class="pick${value ? ' on' : ''}"><select id="${id}" aria-label="${label}"><option value="">${all}</option>${sort(map)
      .map(
        ([key, name]) =>
          `<option value="${esc(key)}" ${key === value ? 'selected' : ''}>${esc(name)}</option>`
      )
      .join('')}</select></label>`;
  const hasPlace = places.size > 1 || (places.size && !places.has(NO_PLACE));
  return `<div class="find" role="search">
    <input class="t" id="zoek" type="search" enterkeyhint="search" autocomplete="off" maxlength="60" aria-label="Zoek op locatie of opmerking" placeholder="Zoek op locatie of opmerking" value="${esc(v.q)}">
    <div class="picks">
      ${hasPlace ? select('fPlace', 'Locatie', 'Alle locaties', places, v.place) : ''}
      ${people.size > 1 ? select('fBy', 'Persoon', 'Iedereen', people, v.by) : ''}
      ${items.some((i) => i.comment) ? `<button class="pick${v.comment ? ' on' : ''}" id="fCom" aria-pressed="${v.comment}">${I.cloudO} Met opmerking</button>` : ''}
      <button class="pick clear" id="fClear" ${filtered(v) ? '' : 'hidden'}>${I.x} Wis filters</button>
    </div></div>`;
}
// `update` ververst alleen de resultaten, zodat het toetsenbord tijdens het typen open blijft.
export function bindTools({ render, update }) {
  const v = view(),
    input = $('#zoek');
  if (!input) return;
  input.oninput = () => {
    v.q = input.value;
    const clear = $('#fClear');
    if (clear) clear.hidden = !filtered(v);
    update();
  };
  input.onkeydown = (e) => {
    if (e.key === 'Enter') input.blur();
  };
  const choose = (id, key) => {
    const el = $(id);
    if (el)
      el.onchange = () => {
        v[key] = el.value;
        render();
      };
  };
  choose('#fPlace', 'place');
  choose('#fBy', 'by');
  if ($('#fCom'))
    $('#fCom').onclick = () => {
      v.comment = !v.comment;
      render();
    };
  if ($('#fClear'))
    $('#fClear').onclick = () => {
      clearFilters();
      render();
    };
}
export function clearFilters() {
  Object.assign(view(), { q: '', by: '', place: '', comment: false });
}
// Een live wijziging tekent het scherm opnieuw. Laat de cursor in het zoekveld staan.
export function keepSearchFocus() {
  const old = document.activeElement;
  if (old?.id !== 'zoek') return () => {};
  const at = old.selectionStart;
  return () => {
    const input = $('#zoek');
    if (!input) return;
    input.focus({ preventScroll: true });
    input.setSelectionRange(at, at);
  };
}
export const nothingFound = () =>
  `<p class="muted none">${filtered() ? 'Niks gevonden met deze zoekopdracht of filters.' : 'Niks in deze lijst.'}</p>`;

/* ---------- Twijfelronde ---------- */
export function startRetry(items) {
  const ids = items.filter((i) => i.verdict === 'later' && !i.gone).map((i) => i.id);
  view().retry = ids.length ? { ids: new Set(ids), total: ids.length } : null;
}
// De spullen die nog in de twijfelronde zitten. Een leeggelopen ronde sluit vanzelf.
export function retryQueue(items) {
  const v = view();
  if (!v.retry) return [];
  const list = items.filter((i) => v.retry.ids.has(i.id) && i.verdict === 'later' && !i.gone);
  if (!list.length) v.retry = null;
  return list;
}

/* ---------- Meerdere tegelijk opruimen ---------- */
// Eén voor één via item_action: de database controleert per voorwerp versie en rechten.
export async function clearOut(items, change, progress) {
  const epoch = S.epoch;
  let done = 0,
    failed = 0,
    error = null;
  for (const item of items) {
    progress(done + failed + 1);
    try {
      const saved = await change(item, 'gone');
      if (epoch !== S.epoch) return null;
      if (saved) done++;
      else failed++;
    } catch (err) {
      if (epoch !== S.epoch) return null;
      failed++;
      error = err;
      // Eén gewijzigd voorwerp houdt de rest niet tegen, een weggevallen verbinding wel.
      if (!/verouderd|al opgeruimd/.test(String(err?.message || err))) break;
    }
  }
  return { done, failed: items.length - done, error };
}
export const things = (n) => plural(n, 'ding', 'dingen');
