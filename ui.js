import { S } from './state.js';
const waLink = (text) => 'https://wa.me/?text=' + encodeURIComponent(text);

/* ---------- Hulpjes ---------- */
const CFG = window.TOT_CONFIG || {};
const $ = (s) => document.querySelector(s);
const main = $('#main');
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const now = () => Date.now();
const ms = (t) => (t ? new Date(t).getTime() : 0);
const plural = (n, one, more) => n + ' ' + (n === 1 ? one : more);
const appLink = (hash) => location.origin + location.pathname + '#' + hash;
function toast(msg, t = 3200) {
  const d = document.createElement('div');
  d.textContent = msg;
  $('#toast').append(d);
  setTimeout(() => d.remove(), t);
}
function ls(k, v) {
  try {
    if (v === undefined) return localStorage.getItem(k);
    localStorage.setItem(k, v);
  } catch (e) {
    return null;
  }
}
function failMsg(e) {
  const m = String((e && (e.message || e.error_description || e)) || '');
  if (/aanvraag in behandeling/.test(m)) return 'Er ligt al een aanvraag. Die moet eerst worden bevestigd.';
  if (/verouderd|al opgeruimd/.test(m)) return 'Dit voorwerp is al gewijzigd. Controleer het nieuwe besluit.';
  if (/fetch|network|Failed/i.test(m))
    return 'Geen verbinding. Controleer je internet en probeer het opnieuw.';

  if (/quota|exceeded|too large|Payload/i.test(m)) return 'De opslag is vol of de foto is te groot.';
  if (/geen toegang|permission|row-level|denied/i.test(m)) return 'Dat mag je in deze groep niet doen.';
  return 'Er ging iets mis. Probeer het nog eens.';
}

/* ---------- Status ---------- */
const me = () => S.members.get(S.uid);
const myRole = () => (!me() || !S.group ? null : S.group.reviewer_id === S.uid ? 'reviewer' : 'uploader');
const nameOf = (uid) => (S.members.get(uid) || {}).name || 'Iemand';
const sorted = () => [...S.items.values()].sort((a, b) => a.createdAt - b.createdAt);

/* ---------- Pushmeldingen ---------- */
export {
  waLink,
  CFG,
  $,
  main,
  esc,
  UUID,
  now,
  ms,
  plural,
  appLink,
  toast,
  ls,
  failMsg,
  me,
  myRole,
  nameOf,
  sorted,
};
