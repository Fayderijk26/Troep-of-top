// Troep of Top — samen opruimen, één swipe per ding.
{
/* ---------- Iconen ---------- */
const I = {
  check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  undo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/></svg>',
  cloud:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 5.5A2.5 2.5 0 016.5 3h11A2.5 2.5 0 0120 5.5v8a2.5 2.5 0 01-2.5 2.5H11l-4.6 3.8c-.5.4-1.4.1-1.4-.6V16h0A2.5 2.5 0 014 13.5z"/></svg>',
  cloudO:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 016.5 3h11A2.5 2.5 0 0120 5.5v8a2.5 2.5 0 01-2.5 2.5H11l-5 4v-4h0A2.5 2.5 0 014 13.5z"/></svg>',
  cards:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="6" y="3" width="13" height="17" rx="2.5" transform="rotate(8 12 12)"/><rect x="4" y="4" width="12" height="16" rx="2.5"/></svg>',
  grid:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg>',
  plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  camera:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  images:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/></svg>',
  list:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/></svg>',
  bin:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',
  back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  people:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><circle cx="17" cy="9" r="2.8"/><path d="M17 14.5c2.4 0 4.1 1.5 4.6 4"/></svg>',
  q:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M9.5 9.5a2.5 2.5 0 114 2c-1 .6-1.5 1.2-1.5 2.3M12 17h.01"/></svg>',
  chat:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M4 19l1.4-4A8 8 0 1112 20a8 8 0 01-3.6-.9z"/></svg>',
  share:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7"/></svg>'
};
const K = '#1d1915';
const ART = {
  box: `<svg viewBox="0 0 340 214" role="img" aria-label="Een open verhuisdoos vol spullen, met een rode en een groene sticker">
  <ellipse cx="180" cy="200" rx="135" ry="10" fill="rgba(60,40,20,.14)"/>
  <path d="M88 96 L64 54 L172 56 L184 96Z" fill="#b5864f" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M184 96 L206 52 L290 62 L266 96Z" fill="#b5864f" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <rect x="140" y="50" width="42" height="56" rx="3" transform="rotate(-14 160 78)" fill="#3a6ea5" stroke="${K}" stroke-width="3"/>
  <path d="M150 58 L170 54" stroke="#fff" stroke-width="3" stroke-linecap="round" transform="rotate(-14 160 78)"/>
  <path d="M118 96 L134 44 L170 30" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M160 18 L198 30 L184 56 Z" fill="#e5462b" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="230" cy="80" r="24" fill="#3b3631" stroke="${K}" stroke-width="3"/>
  <circle cx="230" cy="80" r="15" fill="none" stroke="#8d8478" stroke-width="3"/><circle cx="230" cy="80" r="6" fill="#8d8478"/>
  <path d="M252 88 C270 96 268 112 280 116" fill="none" stroke="#3b3631" stroke-width="4" stroke-linecap="round"/>
  <path d="M78 96 H266 V192 H78Z" fill="#c99b66" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M266 96 L298 82 V176 L266 192Z" fill="#9c7040" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <rect x="206" y="96" width="24" height="96" fill="rgba(236,222,178,.92)"/>
  <text x="92" y="156" font-family="Permanent Marker, cursive" font-size="27" fill="${K}" transform="rotate(-4 140 150)">ZOLDER</text>
  <g transform="rotate(-14 48 66)"><circle cx="48" cy="66" r="36" fill="#e5462b"/><circle cx="48" cy="66" r="30" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="2" stroke-dasharray="4 4"/><text x="48" y="74" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="20" fill="#fff">Troep</text></g>
  <g transform="rotate(12 306 40)"><circle cx="306" cy="40" r="31" fill="#1e9b57"/><circle cx="306" cy="40" r="25" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="2" stroke-dasharray="4 4"/><text x="306" y="48" text-anchor="middle" font-family="Permanent Marker, cursive" font-size="22" fill="#fff">Top!</text></g>
  </svg>`,
  empty: `<svg class="art" viewBox="0 0 240 170" aria-hidden="true">
  <ellipse cx="120" cy="158" rx="96" ry="8" fill="rgba(60,40,20,.14)"/>
  <path d="M44 70 L22 36 L112 40 L122 70Z" fill="#b5864f" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M122 70 L140 34 L212 44 L192 70Z" fill="#b5864f" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M40 70 H192 V152 H40Z" fill="#c99b66" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M192 70 L218 60 V140 L192 152Z" fill="#9c7040" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M72 20 l6 8 M96 12 v10 M120 18 l-6 8" stroke="${K}" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  done: `<svg class="art" viewBox="0 0 240 170" aria-hidden="true">
  <ellipse cx="116" cy="158" rx="96" ry="8" fill="rgba(60,40,20,.14)"/>
  <path d="M36 62 L64 48 H210 L182 62Z" fill="#b5864f" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M36 62 H182 V152 H36Z" fill="#c99b66" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M182 62 L210 48 V136 L182 152Z" fill="#9c7040" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M98 62 H122 V152 H98Z M110 55 L124 48 H148 L122 62Z" fill="rgba(236,222,178,.92)"/>
  <g transform="rotate(10 188 50)"><circle cx="188" cy="50" r="30" fill="#1e9b57"/><path d="M174 50 l10 10 l18 -20" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g>
  </svg>`
};
const waLink = text => 'https://wa.me/?text=' + encodeURIComponent(text);


/* ---------- Hulpjes ---------- */
const CFG = window.TOT_CONFIG || {};
const $ = s => document.querySelector(s);
const main = $('#main');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const okPath = p => typeof p === 'string' && /^[0-9a-f-]{36}\/[0-9a-z-]{8,60}\.jpg$/.test(p);
const photoUrl = p => okPath(p) ? CFG.url.replace(/\/$/, '') + '/storage/v1/object/public/photos/' + p : '';
const now = () => Date.now();
const ms = t => t ? new Date(t).getTime() : 0;
const plural = (n, one, more) => n + ' ' + (n === 1 ? one : more);
const appLink = hash => location.origin + location.pathname + '#' + hash;
function toast(msg, t = 3200) { const d = document.createElement('div'); d.textContent = msg; $('#toast').append(d); setTimeout(() => d.remove(), t); }
function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
function failMsg(e) {
  const m = String(e && (e.message || e.error_description || e) || '');
  if (/fetch|network|Failed/i.test(m)) return 'Geen verbinding. Controleer je internet en probeer het opnieuw.';
  if (/quota|exceeded|too large|Payload/i.test(m)) return 'De opslag is vol of de foto is te groot.';
  if (/geen toegang|permission|row-level|denied/i.test(m)) return 'Dat mag je in deze groep niet doen.';
  return 'Er ging iets mis. Probeer het nog eens.';
}

/* ---------- Status ---------- */
const S = {
  sb: null, uid: null, token: null, name: ls('tot-name') || '',
  mine: [], mineLoaded: false,
  gid: null, group: null, members: new Map(), items: new Map(), itemsLoaded: false, groupMissing: false,
  tab: null, filter: 'all', undo: [], photoIdx: 0, pendingComment: '', showComment: false, curId: null,
  chan: null, adding: [], addMode: 'one', addQ: '', busy: false, justAdded: 0, invite: null, codes: null
};

/* ---------- Opstarten ---------- */
async function boot() {
  if (!CFG.url || !CFG.key || !window.supabase) {
    main.innerHTML = `<div class="empty">${ART.empty}<h3>Nog niet ingesteld</h3><p class="muted">De koppeling met de database ontbreekt nog. Vul config.js in.</p></div>`;
    return;
  }
  S.sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tot-auth' } });
  let { data: { session } } = await S.sb.auth.getSession();
  if (!session) {
    const r = await S.sb.auth.signInAnonymously();
    if (r.error) { main.innerHTML = `<div class="empty">${ART.empty}<h3>Kan niet starten</h3><p class="muted">${esc(failMsg(r.error))}</p><button class="btn ghost" onclick="location.reload()">Opnieuw</button></div>`; return; }
    session = r.data.session;
  }
  S.uid = session.user.id; S.token = session.access_token;
  S.sb.auth.onAuthStateChange((_e, s) => { if (s) S.token = s.access_token; });
  registerSW();
  addEventListener('hashchange', route);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushVerdicts(true);
    else if (S.gid) reloadGroup();
    else loadMine();
  });
  await loadMine();
  route();
}

async function loadMine() {
  const { data, error } = await S.sb.from('members').select('group_id,name,joined_at,groups(name,reviewer_id,created_by)').eq('user_id', S.uid).order('joined_at', { ascending: false });
  if (!error) { S.mine = (data || []).filter(r => r.groups); S.mineLoaded = true; if (!S.name && S.mine[0]) S.name = S.mine[0].name; }
  if (!S.gid && !S.invite) render();
}

/* ---------- Routes ---------- */
function route() {
  const h = location.hash.slice(1);
  let m;
  if ((m = /^j-([a-z0-9]{6,20})$/.exec(h))) { closeGroup(); return openInvite(m[1]); }
  S.invite = null;
  m = /^g-([0-9a-f-]{36})$/.exec(h);
  const gid = m && UUID.test(m[1]) ? m[1] : null;
  if (gid !== S.gid) { closeGroup(); if (gid) openGroup(gid); else render(); }
  else render();
}
function go(hash) { if (location.hash.slice(1) !== hash) location.hash = hash; else route(); }

/* ---------- Uitnodiging ---------- */
async function openInvite(code) {
  S.invite = { code, info: null };
  setHeader('Troep of Top');
  main.innerHTML = '<div class="spin"></div>';
  const { data, error } = await S.sb.rpc('peek_invite', { p_code: code });
  if (error || !data) { S.invite.info = false; return renderInvite(); }
  if (data.member && !data.as_reviewer) { go('g-' + data.group_id); return; }
  S.invite.info = data; renderInvite();
}
function renderInvite() {
  removeNav();
  const inv = S.invite.info;
  if (!inv) { main.innerHTML = `<div class="empty">${ART.empty}<h3>Uitnodiging niet gevonden</h3><p class="muted">Deze link klopt niet (meer). Vraag om een nieuwe.</p><button class="btn ghost" id="mHome">Naar mijn groepen</button></div>`; $('#mHome').onclick = () => go(''); return; }
  setHeader(inv.name, 'Uitnodiging');
  const asRev = inv.as_reviewer;
  main.innerHTML = `<section class="hero">${ART.box}<h2 class="title" style="margin:0">Doe mee met ${esc(inv.name)}</h2>
  <p>${asRev ? 'Jij beslist: per ding swipe je of het blijft of weg mag. De anderen maken de foto\'s.' : inv.reviewer_name ? esc(inv.reviewer_name) + ' beslist in deze groep. Jij maakt foto\'s en ziet wat weg mag.' : 'Jij maakt foto\'s van spullen en ziet straks wat weg mag.'}</p></section>
  <div id="jForm">
    <label class="f" for="jName" style="margin-top:0">Hoe heet je?</label><input class="t" id="jName" maxlength="30" autocomplete="given-name" value="${esc(S.name)}" placeholder="Bijvoorbeeld Papa">
    <button type="button" class="btn kraft wide" style="margin-top:20px" id="jGo">Meedoen</button>
  </div>`;
  onEnter('#jForm', '#jGo');
  $('#jGo').onclick = async () => {
    const name = $('#jName').value.trim();
    if (!name) { toast('Vul eerst je naam in'); $('#jName').focus(); return; }
    $('#jGo').disabled = true;
    const { data, error } = await S.sb.rpc('join_group', { p_code: S.invite.code, p_name: name });
    if (error) { toast(failMsg(error)); $('#jGo').disabled = false; return; }
    S.name = name; ls('tot-name', name);
    toast('Welkom in ' + inv.name + '!');
    await loadMine();
    go('g-' + data.group_id);
  };
}

/* ---------- Groep openen ---------- */
function closeGroup() {
  if (S.chan) { S.sb.removeChannel(S.chan); S.chan = null; }
  flushVerdicts(true);
  Object.assign(S, { membersLoaded: false, gid: null, group: null, members: new Map(), items: new Map(), itemsLoaded: false, groupMissing: false, tab: null, filter: 'all', undo: [], photoIdx: 0, pendingComment: '', showComment: false, curId: null, adding: [], justAdded: 0, codes: null });
}
const rowToItem = r => ({ id: r.id, by: r.by, photos: r.photos || [], thumb: r.thumb, question: r.question || '', createdAt: ms(r.created_at), verdict: r.verdict, comment: r.comment || '', verdictAt: ms(r.verdict_at), verdictBy: r.verdict_by, changedAt: ms(r.changed_at), gone: !!r.gone, goneAt: ms(r.gone_at) });

async function openGroup(gid) {
  S.gid = gid;
  render();
  S.chan = S.sb.channel('g-' + gid)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'items', filter: 'group_id=eq.' + gid }, p => {
      if (p.eventType === 'DELETE') S.items.delete(p.old.id);
      else { const it = rowToItem(p.new); const old = S.items.get(it.id); S.items.set(it.id, it); liveNotify(p.eventType, old, it); }
      render(true);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'members', filter: 'group_id=eq.' + gid }, () => loadMembers())
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'groups', filter: 'id=eq.' + gid }, p => { S.group = { ...S.group, ...p.new }; render(); })
    .subscribe();
  await reloadGroup();
}
async function reloadGroup() {
  const gid = S.gid; if (!gid) return;
  const { data: g, error } = await S.sb.from('groups').select('*').eq('id', gid).maybeSingle();
  if (gid !== S.gid) return;
  if (error) { toast(failMsg(error)); return; }
  if (!g) { S.groupMissing = true; return render(); }
  S.group = g;
  await loadMembers();
  const all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error: e2 } = await S.sb.from('items').select('*').eq('group_id', gid).order('created_at').range(from, from + 999);
    if (e2) { toast(failMsg(e2)); break; }
    all.push(...data);
    if (data.length < 1000) break;
  }
  if (gid !== S.gid) return;
  S.items = new Map(all.map(r => [r.id, rowToItem(r)]));
  S.itemsLoaded = true;
  render(true);
}
async function loadMembers() {
  const { data } = await S.sb.from('members').select('*').eq('group_id', S.gid);
  if (data) { S.members = new Map(data.map(m => [m.user_id, m])); S.membersLoaded = true; render(); }
}

/* ---------- Meldingen in de app ---------- */
function liveNotify(type, old, it) {
  const role = myRole();
  if (role === 'reviewer' && type === 'INSERT' && it.by !== S.uid) toast('Nieuw om te beoordelen, van ' + nameOf(it.by));
  if (role === 'uploader' && type === 'UPDATE' && it.verdict && it.verdictBy !== S.uid && (!old || old.verdict !== it.verdict || old.comment !== it.comment))
    toast((old && old.verdict ? 'Besluit gewijzigd: ' : 'Besluit: ') + (it.verdict === 'keep' ? 'houden' : 'mag weg') + (it.question ? ' (' + it.question.slice(0, 40) + ')' : ''));
}

/* ---------- Groepinfo ---------- */
const me = () => S.members.get(S.uid);
const myRole = () => !me() || !S.group ? null : S.group.reviewer_id === S.uid ? 'reviewer' : 'uploader';
const nameOf = uid => (S.members.get(uid) || {}).name || 'Iemand';
const sorted = () => [...S.items.values()].sort((a, b) => a.createdAt - b.createdAt);

/* ---------- Pushmeldingen ---------- */
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const pushSupported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function registerSW() { if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); }
function pushState() {
  if (!pushSupported) return isIOS && !standalone ? 'ios-install' : 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission === 'granted' && ls('tot-push') === S.uid) return 'on';
  return 'off';
}
function b64(s) { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); }
async function enablePush() {
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast('Meldingen staan uit. Je kunt ze later aanzetten in de instellingen van je browser.'); render(); return; }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(CFG.vapid) });
    const j = sub.toJSON();
    const { error } = await S.sb.from('push_subs').upsert({ endpoint: j.endpoint, user_id: S.uid, sub: j });
    if (error) throw error;
    ls('tot-push', S.uid);
    toast('Meldingen staan aan');
  } catch (e) { toast('Meldingen aanzetten lukte niet op dit apparaat.'); }
  render();
}
function pushBanner() {
  const st = pushState();
  const who = myRole() === 'reviewer' ? 'als er nieuwe spullen zijn' : 'als er beslist is';
  if (st === 'off') return `<div class="banner">${I.chat}<p>Krijg een melding ${who}.</p><button class="btn kraft" id="pushOn">Aanzetten</button></div>`;
  if (st === 'ios-install' && !ls('tot-ios-hide')) return `<div class="banner">${I.share}<p>Meldingen op je iPhone? Tik op Deel ${'&rarr;'} "Zet op beginscherm" en open de app vanaf daar.</p><button class="btn ghost" id="iosHide" aria-label="Verbergen">${I.x}</button></div>`;
  return '';
}
function bindBanner() {
  const b = $('#pushOn'); if (b) b.onclick = enablePush;
  const h = $('#iosHide'); if (h) h.onclick = () => { ls('tot-ios-hide', '1'); render(); };
}
async function notify(kind, count, keepalive) {
  if (!S.gid) return;
  try {
    await fetch(CFG.url.replace(/\/$/, '') + '/functions/v1/notify', {
      method: 'POST', keepalive: !!keepalive,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + S.token, apikey: CFG.key },
      body: JSON.stringify({ group_id: S.gid, kind, count })
    });
  } catch (e) { /* een melding die niet aankomt is geen ramp */ }
}
// De beoordelaar swipet vaak tientallen dingen achter elkaar: één melding per sessie, niet per swipe.
let pendingV = 0, vTimer = null;
function queueVerdict() { pendingV++; clearTimeout(vTimer); vTimer = setTimeout(() => flushVerdicts(), 180000); }
function flushVerdicts(keepalive) { clearTimeout(vTimer); if (pendingV && S.gid) { notify('verdicts', pendingV, keepalive); } pendingV = 0; }

/* ---------- Render ---------- */
function removeNav() { const nav = document.querySelector('nav.tabs'); if (nav) nav.remove(); }
function render(dataChanged) {
  if (S.invite) return;
  if (document.querySelector('.scrim')) { refreshSheet(); if (!dataChanged) return; }
  if (!S.gid) return renderHome();
  if (S.groupMissing) return renderMissing();
  if (!S.group || !S.membersLoaded) { removeNav(); main.innerHTML = '<div class="spin"></div>'; return; }
  if (!me()) return renderMissing();
  const role = myRole();
  const tabs = role === 'reviewer' ? ['swipe', 'grid'] : ['add', 'results', 'done'];
  if (!tabs.includes(S.tab)) S.tab = tabs[role === 'uploader' && S.items.size ? 1 : 0];
  setHeader(S.group.name, role === 'reviewer' ? 'Jij beslist' : 'Jij maakt foto\'s', true);
  ({ swipe: renderSwipe, grid: renderGrid, add: renderAdd, results: renderResults, done: renderDone })[S.tab]();
  renderTabs(tabs);
  markSeen();
}
function setHeader(title, sub, inGroup) {
  const h = $('header.top');
  h.innerHTML = (inGroup ? `<button class="iconbtn" id="hBack" aria-label="Terug naar groepen">${I.back}</button>` : '') +
    `<div style="flex:1"><h1>${esc(title)}</h1><div class="sub">${esc(sub || 'Samen opruimen, één swipe per ding')}</div></div>` +
    (inGroup ? `<button class="iconbtn" id="hGroup" aria-label="Groep, uitnodigen en meldingen">${I.people}</button>` : '');
  if (inGroup) { $('#hBack').onclick = () => go(''); $('#hGroup').onclick = openGroupSheet; }
  document.title = (title === 'Troep of Top' ? '' : title + ' · ') + 'Troep of Top';
}

function renderHome() {
  setHeader('Troep of Top');
  removeNav();
  if (!S.mineLoaded) { main.innerHTML = '<div class="spin"></div>'; return; }
  const groups = S.mine;
  main.innerHTML = `
  <section class="hero">${ART.box}
    <p>Maak foto's van je spullen. Eén iemand beslist per ding: swipe naar rechts is <b>houden</b>, naar links is <b>weg</b>. Daarna weet je precies wat de container in mag.</p>
  </section>
  ${groups.length ? `<div class="sect">Jouw groepen</div><div class="glist">${groups.map(g => { const rev = g.groups.reviewer_id === S.uid; return `
    <button class="gitem" data-g="${esc(g.group_id)}">${rev ? I.cards : I.camera}<div><span class="gname">${esc(g.groups.name)}</span><span class="muted small">${rev ? 'Jij beslist' : 'Jij maakt foto\'s'}</span></div></button>`; }).join('')}</div>`
    : `<p class="muted">Je zit nog niet in een groep. Begin er zelf een, of open de uitnodiging die je via WhatsApp kreeg.</p>`}
  <button class="btn kraft wide" id="newG">${I.plus} Nieuwe groep</button>
  ${S.name ? `<p class="note">Anderen zien jou als ${esc(S.name)}.</p>` : ''}`;
  main.querySelectorAll('[data-g]').forEach(b => b.onclick = () => go('g-' + b.dataset.g));
  $('#newG').onclick = renderCreate;
}

function onEnter(box, btn) { $(box).addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $(btn).click(); } }); }

function renderCreate() {
  const st = { role: 'uploader' };
  main.innerHTML = `<button class="btn ghost" id="cBack">${I.back} Terug</button>
  <h2 class="title" style="margin-top:24px">Nieuwe groep</h2>
  <p class="muted" style="margin:0">Eén groep per ruimte, bijvoorbeeld "Werkplaats" of "Zolder". Per groep beslist één persoon.</p>
  <div id="cForm">
    <label class="f" for="gName">Naam van de groep</label><input class="t" id="gName" maxlength="40" placeholder="Werkplaats">
    <label class="f" for="myName">Jouw naam</label><input class="t" id="myName" maxlength="30" autocomplete="given-name" value="${esc(S.name)}" placeholder="Fay">
    <label class="f">Wat doe jij in deze groep?</label>
    <div class="seg" role="group" aria-label="Jouw rol">
      <button type="button" data-role="uploader" aria-pressed="true"><b>Ik maak foto's</b><span class="small muted">En zie wat weg mag</span></button>
      <button type="button" data-role="reviewer" aria-pressed="false"><b>Ik beslis</b><span class="small muted">Swipen: houden of weg</span></button>
    </div>
    <button type="button" class="btn kraft wide" style="margin-top:20px" id="cGo">Groep maken</button>
  </div>`;
  main.querySelectorAll('[data-role]').forEach(b => b.onclick = () => { st.role = b.dataset.role; main.querySelectorAll('[data-role]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#cBack').onclick = renderHome;
  onEnter('#cForm', '#cGo');
  $('#cGo').onclick = async () => {
    const name = $('#gName').value.trim(), my = $('#myName').value.trim();
    if (!name || !my) { toast('Vul de naam van de groep en je eigen naam in'); (name ? $('#myName') : $('#gName')).focus(); return; }
    $('#cGo').disabled = true;
    const { data, error } = await S.sb.rpc('create_group', { p_name: name, p_my_name: my, p_reviewer: st.role === 'reviewer' });
    if (error) { toast(failMsg(error)); $('#cGo').disabled = false; return; }
    S.name = my; ls('tot-name', my);
    await loadMine();
    go('g-' + data);
    setTimeout(openGroupSheet, 800);
  };
}

function renderMissing() {
  removeNav(); setHeader('Troep of Top');
  main.innerHTML = `<div class="empty">${ART.empty}<h3>Groep niet gevonden</h3><p class="muted">Je zit (nog) niet in deze groep, of hij bestaat niet meer. Vraag om een nieuwe uitnodiging.</p><button class="btn ghost" id="mHome">Naar mijn groepen</button></div>`;
  $('#mHome').onclick = () => go('');
}

/* Tabbalk */
function renderTabs(tabs) {
  const meta = {
    swipe: [I.cards, 'Swipen', () => sorted().filter(i => !i.verdict).length],
    grid: [I.grid, 'Overzicht', () => 0],
    add: [I.camera, 'Toevoegen', () => 0],
    results: [I.list, 'Uitslag', () => unseenVerdicts().length],
    done: [I.check, 'Opgeruimd', () => 0]
  };
  let nav = document.querySelector('nav.tabs');
  if (!nav) { nav = document.createElement('nav'); nav.className = 'tabs'; nav.setAttribute('aria-label', 'Onderdelen'); document.body.append(nav); }
  nav.innerHTML = '<div class="in">' + tabs.map(t => { const [ic, lb, cnt] = meta[t]; const n = cnt(); return `<button data-tab="${t}" ${S.tab === t ? 'aria-current="page"' : ''}>${ic}${lb}${n ? `<span class="badge">${n > 99 ? '99+' : n}</span>` : ''}</button>`; }).join('') + '</div>';
  nav.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; S.showComment = false; scrollTo(0, 0); render(); });
  if (navigator.setAppBadge) { const n = myRole() === 'reviewer' ? meta.swipe[2]() : unseenVerdicts().length; (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {}); }
}

/* Gezien-markeringen */
function unseenVerdicts() { const seen = ms((me() || {}).seen_v); return sorted().filter(i => i.verdict && !i.gone && i.verdictAt > seen && i.verdictBy !== S.uid); }
let seenTimer = null;
function markSeen() {
  const col = myRole() === 'uploader' && S.tab === 'results' ? 'seen_v' : null;
  if (!col || !S.itemsLoaded) return;
  const latest = Math.max(0, ...sorted().map(i => i.verdictAt));
  if (latest <= ms(me()[col])) return;
  clearTimeout(seenTimer);
  seenTimer = setTimeout(async () => {
    const iso = new Date(latest).toISOString();
    const { error } = await S.sb.from('members').update({ [col]: iso }).eq('group_id', S.gid).eq('user_id', S.uid);
    if (!error && me()) { me()[col] = iso; renderTabs(['add', 'results', 'done']); }
  }, 2500);
}

/* ---------- Beoordelaar: swipen ---------- */
const photosOf = it => it.photos.filter(okPath);
function cardHTML(it, under) {
  const ph = photosOf(it), n = ph.length, idx = under ? 0 : Math.min(S.photoIdx, Math.max(0, n - 1));
  const src = n ? photoUrl(ph[idx]) : photoUrl(it.thumb), th = photoUrl(it.thumb);
  return `<div class="card${under ? ' under' : ''}" ${under ? 'aria-hidden="true"' : `id="topCard" tabindex="0" aria-label="Foto van ${esc(nameOf(it.by))}. Pijl rechts is houden, pijl links is weg."`}>
    <span class="tape l"></span><span class="tape r"></span>
    <div class="ph">${src ? `<img src="${esc(src)}" alt="" style="background:url('${esc(th)}') center/cover">` : ''}
    ${n > 1 ? `<div class="dots">${ph.map((_, i) => `<i class="${i === idx ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div>
    ${under ? '' : `<div class="sticker k">Top!</div><div class="sticker d">Troep</div>`}
    <div class="cap">${it.question ? `<div class="qq">${esc(it.question)}</div>` : ''}<div class="who">Van ${esc(nameOf(it.by))}${n > 1 ? ' · ' + n + " foto's, tik om te bladeren" : ''}</div></div>
  </div>`;
}
function renderSwipe() {
  const open = sorted().filter(i => !i.verdict), total = S.items.size;
  if (!S.itemsLoaded) { main.innerHTML = '<div class="spin"></div>'; return; }
  if (!open.length) {
    flushVerdicts();
    const others = [...S.members.keys()].some(id => id !== S.uid);
    main.innerHTML = pushBanner() + `<div class="empty">${total ? ART.done : ART.empty}<h3>${total ? 'Alles beslist!' : 'Nog niks te swipen'}</h3>
    <p class="muted">${total ? 'Nieuwe foto\'s verschijnen hier vanzelf.' : 'Zodra iemand foto\'s toevoegt, verschijnen ze hier.'}</p>
    ${total && others && pushState() !== 'on' ? `<a class="btn wa" href="${esc(waLink('Ik heb alles in "' + S.group.name + '" beoordeeld. Kijk bij Uitslag wat weg mag: ' + appLink('g-' + S.gid)))}" target="_blank" rel="noopener">${I.chat} Laat weten dat je klaar bent</a>` : ''}
    ${S.undo.length ? `<div style="margin-top:12px"><button class="btn ghost" id="undo2">${I.undo} Laatste ongedaan maken</button></div>` : ''}</div>`;
    bindBanner();
    if (S.undo.length) $('#undo2').onclick = undoLast;
    return;
  }
  const cur = open[0];
  if (S.curId !== cur.id) { S.curId = cur.id; S.photoIdx = 0; S.pendingComment = ''; S.showComment = !!cur.question; }
  main.innerHTML = `<div class="counter"><b>Nog ${open.length} te gaan</b><span class="muted small">${total - open.length} van ${total} gedaan</span></div>
  <div class="deck">${open[1] ? cardHTML(open[1], true) : ''}${cardHTML(cur)}</div>
  <div class="actions">
    <button class="round s" id="bUndo" aria-label="Laatste ongedaan maken" ${S.undo.length ? '' : 'disabled style="opacity:.35"'}>${I.undo}</button>
    <button class="round x" id="bToss" aria-label="Weg (troep)">${I.x}</button>
    <button class="round v" id="bKeep" aria-label="Houden (top)">${I.check}</button>
    <button class="round s${S.showComment || S.pendingComment ? ' on' : ''}" id="bCom" aria-label="Opmerking toevoegen" aria-expanded="${S.showComment}">${S.pendingComment ? I.cloud : I.cloudO}</button>
  </div>
  ${S.showComment ? `<div class="commentbox"><label class="f" for="cText" style="margin-top:0">${cur.question ? 'Antwoord op de vraag' : 'Opmerking'} (gaat mee met je swipe)</label><textarea class="t" id="cText" maxlength="500" placeholder="${cur.question ? 'Bijv. Ja, die hoort erbij' : 'Bijv. Kabel bewaren, rest mag weg'}">${esc(S.pendingComment)}</textarea></div>` : ''}` + (pushBanner() ? '<div style="margin-top:24px">' + pushBanner() + '</div>' : '');
  bindBanner();
  $('#bToss').onclick = () => fly(-1);
  $('#bKeep').onclick = () => fly(1);
  $('#bUndo').onclick = undoLast;
  $('#bCom').onclick = () => { S.showComment = !S.showComment; render(); if (S.showComment) $('#cText')?.focus(); };
  const ct = $('#cText'); if (ct) ct.oninput = () => { S.pendingComment = ct.value; $('#bCom').classList.toggle('on', !!ct.value); };
  bindDrag($('#topCard'), cur);
}
function bindDrag(card, it) {
  let d = null;
  const k = card.querySelector('.sticker.k'), x = card.querySelector('.sticker.d');
  card.onpointerdown = e => { d = { x: e.clientX, y: e.clientY, t: now(), dx: 0, dy: 0 }; card.setPointerCapture(e.pointerId); card.style.transition = 'none'; };
  card.onpointermove = e => {
    if (!d) return;
    d.dx = e.clientX - d.x; d.dy = e.clientY - d.y;
    card.style.transform = `translate(${d.dx}px,${d.dy * .25}px) rotate(${d.dx / 16}deg)`;
    const p = Math.min(1, Math.abs(d.dx) / 110);
    k.style.opacity = d.dx > 0 ? p : 0; x.style.opacity = d.dx < 0 ? p : 0;
  };
  const end = e => {
    if (!d) return;
    const { dx, dy, t } = d; d = null;
    if (Math.abs(dx) > card.clientWidth * .28) return fly(dx > 0 ? 1 : -1);
    card.style.transition = 'transform .25s'; card.style.transform = ''; k.style.opacity = 0; x.style.opacity = 0;
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && now() - t < 400) {
      const n = photosOf(it).length; if (n < 2) return;
      const r = card.getBoundingClientRect();
      S.photoIdx = (S.photoIdx + (e.clientX - r.left < r.width / 3 ? n - 1 : 1)) % n;
      render();
    }
  };
  card.onpointerup = end; card.onpointercancel = end; card.onlostpointercapture = end;
  card.onkeydown = e => { if (e.key === 'ArrowRight') fly(1); else if (e.key === 'ArrowLeft') fly(-1); };
}
let flying = false;
function fly(dir) {
  if (flying) return;
  const card = $('#topCard'), it = S.items.get(S.curId); if (!card || !it) return;
  flying = true;
  const st = card.querySelector(dir > 0 ? '.sticker.k' : '.sticker.d'); if (st) st.style.opacity = 1;
  card.style.transition = 'transform .3s ease-in';
  card.style.transform = `translate(${dir * (innerWidth + 200)}px,-30px) rotate(${dir * 30}deg)`;
  const comment = S.pendingComment.trim();
  setTimeout(async () => { flying = false; await setVerdict(it, dir > 0 ? 'keep' : 'toss', comment, true); }, 280);
}
async function setVerdict(it, verdict, comment, fromSwipe) {
  const t = now();
  const changed = it.verdict && (it.verdict !== verdict || it.comment !== (comment || ''));
  const patch = { verdict, comment: comment || '', verdictAt: t, verdictBy: S.uid, changedAt: changed ? t : it.changedAt };
  if (fromSwipe) S.undo.push({ id: it.id, prev: { verdict: it.verdict, comment: it.comment, verdictAt: it.verdictAt, verdictBy: it.verdictBy, changedAt: it.changedAt } });
  S.items.set(it.id, { ...it, ...patch });
  S.pendingComment = ''; S.showComment = false;
  render();
  const { error } = await S.sb.rpc('set_verdict', { p_item: it.id, p_verdict: verdict, p_comment: comment || '' });
  if (error) { S.items.set(it.id, it); if (fromSwipe) S.undo.pop(); render(); toast(failMsg(error)); return; }
  if (changed) notify('changed', 1); else queueVerdict();
}
async function undoLast() {
  const u = S.undo.pop(); if (!u) return;
  const it = S.items.get(u.id); if (!it) return render();
  S.items.set(u.id, { ...it, ...u.prev }); S.curId = null; render();
  const { error } = await S.sb.rpc('set_verdict', { p_item: u.id, p_verdict: u.prev.verdict || null, p_comment: u.prev.comment || '' });
  if (error) toast(failMsg(error)); else { toast('Ongedaan gemaakt'); if (pendingV) pendingV--; }
}

/* ---------- Beoordelaar: overzicht ---------- */
function renderGrid() {
  const all = sorted().filter(i => !i.gone);
  const F = [['all', 'Alles', () => true], ['keep', 'Houden', i => i.verdict === 'keep'], ['toss', 'Weg', i => i.verdict === 'toss'], ['comment', 'Met opmerking', i => !!i.comment], ['open', 'Nog open', i => !i.verdict]];
  const f = F.find(x => x[0] === S.filter) || F[0];
  const list = all.filter(f[2]), goneN = S.items.size - all.length;
  main.innerHTML = `<div class="filters" role="group" aria-label="Filter">${F.map(([k, l, fn]) => `<button data-f="${k}" aria-pressed="${S.filter === k}">${l} ${all.filter(fn).length}</button>`).join('')}</div>
  ${list.length ? `<div class="grid">${list.map(i => `<button class="th${i.verdict ? '' : ' open'}" data-i="${esc(i.id)}" aria-label="${i.verdict === 'keep' ? 'Houden' : i.verdict === 'toss' ? 'Weg' : 'Nog niet beslist'}${i.comment ? ', met opmerking' : ''}">
    <img src="${esc(photoUrl(i.thumb))}" alt="" loading="lazy">
    ${i.verdict ? `<span class="mk ${i.verdict === 'keep' ? 'k' : 'd'}">${i.verdict === 'keep' ? I.check : I.x}</span>` : ''}
    ${i.comment ? `<span class="cm">${I.cloud}</span>` : ''}${i.question ? '<span class="qm">?</span>' : ''}</button>`).join('')}</div>`
    : `<p class="muted" style="text-align:center;padding:32px 0">Niks in deze lijst.</p>`}
  ${goneN ? `<p class="note">${plural(goneN, 'ding is', 'dingen zijn')} al opgeruimd en staan hier niet meer tussen.</p>` : ''}`;
  main.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.filter = b.dataset.f; render(); });
  main.querySelectorAll('[data-i]').forEach(b => b.onclick = () => openItemSheet(b.dataset.i));
}

/* ---------- Uploader: toevoegen ---------- */
function renderAdd() {
  const busy = S.busy, n = S.adding.length, rev = S.group.reviewer_id;
  main.innerHTML = pushBanner() + `<h2 class="title">Spullen toevoegen</h2>
  <p class="muted" style="margin:0 0 16px">Maak een foto, of kies er in één keer een heleboel uit je galerij.</p>
  <div class="drop">
    <label>${I.camera}Foto maken<input type="file" id="fCam" accept="image/*" capture="environment" ${busy ? 'disabled' : ''}></label>
    <label class="alt">${I.images}Uit galerij<input type="file" id="fGal" accept="image/*" multiple ${busy ? 'disabled' : ''}></label>
  </div>
  ${n ? `<div class="prev">${S.adding.map((p, i) => `<div><img src="${p.preview}" alt="Foto ${i + 1}">${busy ? '' : `<button data-rm="${i}" aria-label="Foto ${i + 1} weghalen">${I.x}</button>`}</div>`).join('')}</div>
  ${n > 1 ? `<label class="f">Deze ${n} foto's zijn…</label><div class="seg" role="group">
    <button type="button" data-m="one" aria-pressed="${S.addMode === 'one'}"><b>Eén ding</b><span class="small muted">Alle foto's van hetzelfde ding</span></button>
    <button type="button" data-m="each" aria-pressed="${S.addMode === 'each'}"><b>${n} losse dingen</b><span class="small muted">Elke foto apart beslissen</span></button></div>` : ''}
  ${n === 1 || S.addMode === 'one' ? `<label class="f" for="aQ">Vraag erbij? (mag leeg)</label><input class="t" id="aQ" maxlength="200" placeholder="Hoort dit bij de compressor?" value="${esc(S.addQ)}">` : ''}
  <button class="btn top wide" style="margin-top:16px" id="aGo" ${busy ? 'disabled' : ''}>${busy ? 'Bezig met uploaden…' : (S.addMode === 'each' && n > 1 ? n + ' dingen toevoegen' : 'Toevoegen')}</button>
  ${busy ? `<div class="progress"><i id="prog"></i></div><p class="small muted" id="progT"></p>` : ''}` : ''}
  ${!n && S.justAdded && rev && rev !== S.uid && pushState() !== 'on' ? `<div class="nudge"><p><b>${plural(S.justAdded, 'ding', 'dingen')} toegevoegd.</b> Wil je ${esc(nameOf(rev))} ook een seintje sturen?</p>
  <a class="btn wa" href="${esc(waLink('Er staan ' + plural(S.justAdded, 'nieuw ding', 'nieuwe dingen') + ' voor je klaar in "' + S.group.name + '". Swipen maar: ' + appLink('g-' + S.gid)))}" target="_blank" rel="noopener" id="nudgeA">${I.chat} Seintje via WhatsApp</a></div>` : ''}
  <p class="note">Foto's worden verkleind voordat ze worden opgeslagen, dus uploaden gaat snel, ook met veel tegelijk.</p>`;
  bindBanner();
  ['#fCam', '#fGal'].forEach(s => $(s).onchange = e => { S.justAdded = 0; pick(e.target.files); e.target.value = ''; });
  const na = $('#nudgeA'); if (na) na.onclick = () => { S.justAdded = 0; setTimeout(render, 500); };
  main.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { S.adding.splice(+b.dataset.rm, 1); render(); });
  main.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { S.addMode = b.dataset.m; render(); });
  const q = $('#aQ'); if (q) q.oninput = () => S.addQ = q.value;
  const g = $('#aGo'); if (g) g.onclick = submitAdd;
}
async function loadImg(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) { const url = URL.createObjectURL(file); try { const img = new Image(); img.src = url; await img.decode(); return img; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); } }
}
function drawScaled(src, max, square) {
  const w = src.width, h = src.height;
  let sx = 0, sy = 0, sw = w, sh = h;
  if (square) { const m = Math.min(w, h); sx = (w - m) / 2; sy = (h - m) / 2; sw = sh = m; }
  const s = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement('canvas'); c.width = Math.round(sw * s); c.height = Math.round(sh * s);
  c.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return c;
}
const toBlob = (c, q) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
async function pick(files) {
  const list = [...files].filter(f => f.type.startsWith('image/') || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
  if (!list.length) return;
  if (list.length > 1 && !S.adding.length) S.addMode = 'each';
  toast(list.length > 1 ? list.length + " foto's klaarzetten…" : 'Foto klaarzetten…', 1500);
  for (const f of list) {
    try {
      const img = await loadImg(f);
      const blob = await toBlob(drawScaled(img, 1280), .78);
      const tc = drawScaled(img, 200, true);
      const thumb = await toBlob(tc, .7);
      const preview = tc.toDataURL('image/jpeg', .7);
      if (img.close) img.close();
      if (blob && thumb) S.adding.push({ blob, thumb, preview });
    } catch (e) { toast('Een foto kon niet worden gelezen: ' + f.name); }
  }
  render();
}
async function upload(path, blob) {
  const go = () => S.sb.storage.from('photos').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false });
  let r = await go();
  if (r.error) { await new Promise(x => setTimeout(x, 800 + Math.random() * 800)); r = await go(); }
  if (r.error) throw r.error;
  return path;
}
async function submitAdd() {
  if (!S.adding.length || S.busy) return;
  S.busy = true; render();
  const gid = S.gid, batch = S.adding.slice(), q = S.addQ.trim();
  const groups = S.addMode === 'each' && batch.length > 1 ? batch.map(p => [p]) : [batch];
  let done = 0, ok = 0;
  const prog = () => { const p = $('#prog'), t = $('#progT'); if (p) p.style.width = (done / batch.length * 100) + '%'; if (t) t.textContent = done + ' van ' + batch.length + " foto's geüpload"; };
  prog();
  for (const g of groups) {
    try {
      const id = crypto.randomUUID(), paths = [];
      for (let k = 0; k < g.length; k++) { paths.push(await upload(`${gid}/${id}-${k}.jpg`, g[k].blob)); done++; prog(); }
      const thumb = await upload(`${gid}/${id}-t.jpg`, g[0].thumb);
      const { data, error } = await S.sb.from('items').insert({ id, group_id: gid, photos: paths, thumb, question: groups.length === 1 ? q : '' }).select().single();
      if (error) throw error;
      S.items.set(data.id, rowToItem(data));
      ok++;
      const i = S.adding.indexOf(g[0]); if (i > -1) S.adding.splice(i, g.length);
    } catch (e) { toast(failMsg(e)); break; }
  }
  S.busy = false;
  if (!S.adding.length) { S.addQ = ''; S.addMode = 'one'; }
  if (ok) {
    S.justAdded += ok;
    const rev = S.group.reviewer_id;
    toast(plural(ok, 'ding', 'dingen') + ' toegevoegd. ' + (rev ? nameOf(rev) + ' kan ze nu swipen.' : 'Er beslist nog niemand: nodig iemand uit via het poppetjes-icoon.'), 4500);
    if (rev && rev !== S.uid) notify('new_items', ok);
  }
  render();
}

/* ---------- Uploader: uitslag en opgeruimd ---------- */
function itemRow(i, withGone) {
  const unseen = i.verdictAt > ms((me() || {}).seen_v) && i.verdictBy !== S.uid;
  const v = i.verdict === 'keep' ? '<span class="pill k">' + I.check.replace('<svg', '<svg width="14" height="14"') + ' Houden</span>'
    : i.verdict === 'toss' ? '<span class="pill d">' + I.x.replace('<svg', '<svg width="14" height="14"') + ' Mag weg</span>' : '<span class="pill o">Wacht op besluit</span>';
  return `<div class="it"><button class="pic" data-i="${esc(i.id)}" aria-label="Bekijk foto's"><img src="${esc(photoUrl(i.thumb))}" alt="" loading="lazy"></button>
  <div><div class="v">${v}${i.changedAt && unseen ? '<span class="pill ch">Gewijzigd</span>' : unseen && i.verdict ? '<span class="pill ch">Nieuw</span>' : ''}</div>
  ${i.question ? `<div class="q">Vraag: ${esc(i.question)}</div>` : ''}
  ${i.comment ? `<div class="c"><b>${esc(nameOf(i.verdictBy))} ${i.question ? 'antwoordt' : 'zegt'}:</b>${esc(i.comment)}</div>` : ''}
  <div class="small muted" style="margin-top:4px">Van ${i.by === S.uid ? 'jou' : esc(nameOf(i.by))}</div>
  ${withGone && (i.verdict === 'toss' || i.gone) ? `<label class="gone"><input type="checkbox" data-gone="${esc(i.id)}" ${i.gone ? 'checked' : ''}> ${i.gone ? 'Is weg' : 'Is weg, afvinken'}</label>` : ''}</div></div>`;
}
function bindRows() {
  main.querySelectorAll('[data-i]').forEach(b => b.onclick = () => openItemSheet(b.dataset.i));
  main.querySelectorAll('[data-gone]').forEach(c => c.onchange = async () => {
    const id = c.dataset.gone, it = S.items.get(id); if (!it) return;
    const on = c.checked;
    S.items.set(id, { ...it, gone: on, goneAt: on ? now() : 0 }); render();
    if (on) toast('Naar Opgeruimd verplaatst');
    const { error } = await S.sb.from('items').update({ gone: on, gone_at: on ? new Date().toISOString() : null, gone_by: on ? S.uid : null }).eq('id', id);
    if (error) { S.items.set(id, it); render(); toast(failMsg(error)); }
  });
}
function renderResults() {
  const all = sorted().filter(i => !i.gone).reverse();
  const toss = all.filter(i => i.verdict === 'toss'), keep = all.filter(i => i.verdict === 'keep'), open = all.filter(i => !i.verdict);
  if (!S.itemsLoaded) { main.innerHTML = '<div class="spin"></div>'; return; }
  if (!all.length) { main.innerHTML = pushBanner() + `<div class="empty">${ART.empty}<h3>Nog geen uitslag</h3><p class="muted">Voeg spullen toe. Zodra er beslist is, zie je hier wat weg mag.</p></div>`; bindBanner(); return; }
  const byV = a => a.sort((x, y) => y.verdictAt - x.verdictAt);
  main.innerHTML = pushBanner() + `<div class="filters" role="group" aria-label="Spring naar"><button data-j="s-toss">Mag weg ${toss.length}</button><button data-j="s-keep">Houden ${keep.length}</button><button data-j="s-open">Nog open ${open.length}</button></div>
  ${toss.length ? `<div class="sect" id="s-toss">Mag weg <span class="badge">${toss.length}</span></div><div class="ilist">${byV(toss).map(i => itemRow(i, true)).join('')}</div>` : ''}
  ${keep.length ? `<div class="sect" id="s-keep">Houden <span class="badge" style="background:var(--top)">${keep.length}</span></div><div class="ilist">${byV(keep).map(i => itemRow(i, true)).join('')}</div>` : ''}
  ${open.length ? `<div class="sect" id="s-open">Wacht op besluit <span class="badge" style="background:var(--soft)">${open.length}</span></div><div class="ilist">${open.map(i => itemRow(i, false)).join('')}</div>` : ''}`;
  bindBanner();
  main.querySelectorAll('[data-j]').forEach(b => b.onclick = () => document.getElementById(b.dataset.j)?.scrollIntoView({ behavior: 'smooth' }));
  bindRows();
}
function renderDone() {
  const gone = sorted().filter(i => i.gone).sort((a, b) => b.goneAt - a.goneAt);
  main.innerHTML = gone.length ? `<div class="sect">${plural(gone.length, 'ding', 'dingen')} opgeruimd</div><div class="ilist">${gone.map(i => itemRow(i, true)).join('')}</div><p class="note">Per ongeluk afgevinkt? Haal het vinkje weg, dan staat het weer bij Uitslag.</p>`
    : `<div class="empty">${ART.empty}<h3>Nog niks opgeruimd</h3><p class="muted">Vink bij Uitslag "is weg" aan zodra iets echt de deur uit is.</p></div>`;
  bindRows();
}

/* ---------- Vellen ---------- */
let sheetKind = null;
function openSheet(html, kind) {
  closeSheet(); sheetKind = kind;
  const s = document.createElement('div'); s.className = 'scrim';
  s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  s.onclick = e => { if (e.target === s) closeSheet(); };
  document.body.append(s);
  return s;
}
function closeSheet() { document.querySelector('.scrim')?.remove(); sheetKind = null; }
addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
function refreshSheet() { if (sheetKind === 'group') fillGroupSheet(); }

function openItemSheet(id) {
  const it = S.items.get(id); if (!it) return;
  const rev = myRole() === 'reviewer', ph = photosOf(it), st = { verdict: it.verdict };
  const urls = (ph.length ? ph : [it.thumb]).map(photoUrl).filter(Boolean);
  const s = openSheet(`
    <div class="gal" tabindex="0" aria-label="Foto's">${urls.map(u => `<img src="${esc(u)}" alt="">`).join('')}</div>
    ${ph.length > 1 ? `<p class="small muted" style="margin:8px 0 0">${ph.length} foto's, veeg opzij</p>` : ''}
    <p class="small muted" style="margin:12px 0 0">Van ${it.by === S.uid ? 'jou' : esc(nameOf(it.by))}</p>
    ${it.question ? `<div class="it" style="display:block;margin-top:8px"><b>Vraag:</b> ${esc(it.question)}</div>` : ''}
    ${rev ? `<div class="choice"><button class="d" data-v="toss" aria-pressed="${st.verdict === 'toss'}">${I.x} Weg</button><button class="k" data-v="keep" aria-pressed="${st.verdict === 'keep'}">${I.check} Houden</button></div>
      <label class="f" for="sCom">${it.question ? 'Antwoord op de vraag' : 'Opmerking'}</label><textarea class="t" id="sCom" maxlength="500" placeholder="Mag leeg">${esc(it.comment)}</textarea>
      <div class="row" style="margin-top:16px"><button class="btn ghost" id="sCancel">Annuleren</button><button class="btn kraft" style="flex:1" id="sSave">Opslaan</button></div>
      ${it.verdict ? '<p class="note">Als je je besluit of opmerking wijzigt, krijgen de anderen dat te zien als "Gewijzigd".</p>' : ''}`
    : `<div style="margin-top:12px">${itemRow(it, false).replace(/<button class="pic"[\s\S]*?<\/button>/, '')}</div>
      <div class="row" style="margin-top:16px"><button class="btn ghost" id="sCancel">Sluiten</button>${it.by === S.uid && !it.verdict ? `<button class="btn ghost" id="sDel" style="color:var(--troep)">${I.bin} Verwijderen</button>` : ''}</div>`}
  `, 'item');
  s.querySelector('#sCancel').onclick = closeSheet;
  s.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { st.verdict = b.dataset.v; s.querySelectorAll('[data-v]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  const save = s.querySelector('#sSave');
  if (save) save.onclick = async () => {
    const com = s.querySelector('#sCom').value.trim();
    if (!st.verdict) { toast('Kies eerst houden of weg'); return; }
    closeSheet();
    if (st.verdict === it.verdict && com === it.comment) return;
    await setVerdict(it, st.verdict, com, false);
    toast('Opgeslagen');
  };
  const del = s.querySelector('#sDel');
  if (del) {
    let armed = false;
    del.onclick = async () => {
      if (!armed) { armed = true; del.innerHTML = I.bin + ' Echt verwijderen?'; return; }
      closeSheet();
      const { error } = await S.sb.from('items').delete().eq('id', id);
      if (error) return toast(failMsg(error));
      S.items.delete(id); render(); toast('Verwijderd');
      S.sb.storage.from('photos').remove([...ph, it.thumb].filter(okPath)).catch(() => {});
    };
  }
}

async function openGroupSheet() {
  openSheet('<div id="gs"><div class="spin" style="margin:24px auto"></div></div>', 'group');
  if (!S.codes) { const { data } = await S.sb.rpc('invite_codes', { p_group: S.gid }); S.codes = data || {}; }
  fillGroupSheet();
}
function fillGroupSheet() {
  const box = $('#gs'); if (!box || !S.group || !S.codes) return;
  const isCreator = S.group.created_by === S.uid;
  const uLink = S.codes.invite ? appLink('j-' + S.codes.invite) : '', rLink = S.codes.reviewer ? appLink('j-' + S.codes.reviewer) : '';
  const msgU = `Help je mee opruimen? Maak foto's van spullen in "${S.group.name}" via Troep of Top: ${uLink}`;
  const msgR = `Wil jij beslissen wat er weg mag in "${S.group.name}"? Gewoon swipen in Troep of Top: ${rLink}`;
  const mem = [...S.members.values()].sort((a, b) => ms(a.joined_at) - ms(b.joined_at));
  const ps = pushState();
  box.innerHTML = `<h3>${esc(S.group.name)}</h3>
  <div class="members">${mem.map(m => `<div><span>${esc(m.name)}${m.user_id === S.uid ? ' (jij)' : ''}</span><span class="pill ${S.group.reviewer_id === m.user_id ? 'ch' : 'o'}">${S.group.reviewer_id === m.user_id ? 'Beslist' : 'Maakt foto\'s'}</span></div>`).join('')}</div>
  <div class="sect">Uitnodigen</div>
  ${rLink ? `<div class="invite"><b>${S.group.reviewer_id ? 'Link voor wie beslist' : 'Wie beslist er?'}</b><p>Voor de persoon die swipet, bijvoorbeeld je vader of je baas.${S.group.reviewer_id ? ' Wie deze link opent, neemt het beslissen over.' : ''}</p>
    <div class="row"><a class="btn wa" style="flex:1" href="${esc(waLink(msgR))}" target="_blank" rel="noopener">${I.chat} Via WhatsApp</a><button class="btn ghost" data-copy="r">Kopieer</button></div></div>` : ''}
  ${uLink ? `<div class="invite"><b>Wie helpt foto's maken?</b><p>Voor iedereen die spullen toevoegt.</p>
    <div class="row"><a class="btn wa" style="flex:1" href="${esc(waLink(msgU))}" target="_blank" rel="noopener">${I.chat} Via WhatsApp</a><button class="btn ghost" data-copy="u">Kopieer</button></div></div>` : ''}
  <div class="sect">Meldingen</div>
  <p class="small" style="margin:0 0 12px">${ps === 'on' ? 'Meldingen staan aan op dit apparaat.' : ps === 'denied' ? 'Meldingen zijn geblokkeerd. Zet ze aan in de instellingen van je browser.' : ps === 'ios-install' ? 'Op een iPhone: tik op Deel en kies "Zet op beginscherm". Open de app vanaf daar en zet hier meldingen aan.' : ps === 'unsupported' ? 'Deze browser kan geen meldingen ontvangen.' : 'Krijg een melding op je telefoon als er iets nieuws is.'}</p>
  ${ps === 'off' ? `<button class="btn kraft wide" id="gPush">Meldingen aanzetten</button>` : ''}
  ${isCreator && mem.length > 1 ? `<div class="sect">Wie beslist?</div><div class="stack">${mem.map(m => `<button class="btn ghost" data-rev="${esc(m.user_id)}" ${S.group.reviewer_id === m.user_id ? 'disabled' : ''}>${esc(m.name)} laten beslissen</button>`).join('')}</div>` : ''}
  <div class="row" style="margin-top:24px"><button class="btn ghost wide" id="gClose">Sluiten</button></div>`;
  $('#gClose').onclick = closeSheet;
  const gp = $('#gPush'); if (gp) gp.onclick = enablePush;
  box.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy === 'r' ? msgR : msgU); toast('Uitnodiging gekopieerd'); } catch (e) { toast('Kopiëren lukt hier niet. Gebruik de WhatsApp-knop.'); } });
  box.querySelectorAll('[data-rev]').forEach(b => b.onclick = async () => {
    const id = b.dataset.rev;
    const { error } = await S.sb.from('groups').update({ reviewer_id: id }).eq('id', S.gid);
    if (error) return toast(failMsg(error));
    S.group.reviewer_id = id; toast(nameOf(id) + ' beslist nu'); render(); fillGroupSheet();
  });
}

boot();
}
