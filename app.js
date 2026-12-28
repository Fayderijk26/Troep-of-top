import { createQueue, idbStore } from './queue.js';
import { isUnseen, watchSeen, unwatchSeen, correctFresh } from './seen.js';
import { keepFieldsVisible } from './keyboard.js';
import { groups } from './groups.js?v=rol1';
import { results } from './results.js?v=houd1';
import { uploading } from './uploading.js?v=live1';
import { notifications } from './notifications.js?v=live1';
import { I, ART } from './art.js?v=roze1';
import { S, resetGroup, rowToItem, updateItem, changeItem, swipeDirection, labels, queue } from './state.js';
import {
  view,
  bar,
  byStatus,
  counts,
  search,
  statusPanel,
  tools,
  bindTools,
  keepSearchFocus,
  nothingFound,
  startRetry,
  retryQueue,
} from './overzicht.js?v=houd1';
import { clearPhotos, photoAttr, viewer, observePhotos, okPath } from './photos.js';
import { account, disablePush } from './account.js?v=code1';
import { dragToClose } from './sheet.js?v=vel1';
import { home, demo, loadCovers } from './home.js?v=code1';

import {
  waLink,
  CFG,
  $,
  main,
  esc,
  UUID,
  now,
  plural,
  appLink,
  toast,
  ls,
  failMsg,
  me,
  myRole,
  nameOf,
  sorted,
} from './ui.js';
S.name = ls('tot-name') || '';
observePhotos();
keepFieldsVisible(main);

/* ---------- Opstarten ---------- */
async function boot() {
  if (location.hash === '#demo') return demo(render);
  if (!CFG.url || !CFG.key || !window.supabase) {
    main.innerHTML = `<div class="empty">${ART.empty}<h3>Nog niet ingesteld</h3><p class="muted">De koppeling met de database ontbreekt nog. Vul config.js in.</p></div>`;
    return;
  }
  S.sb = window.supabase.createClient(CFG.url, CFG.key, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tot-auth' },
  });
  let {
    data: { session },
  } = await S.sb.auth.getSession();
  if (!session) {
    const r = await S.sb.auth.signInAnonymously();
    if (r.error) {
      main.innerHTML = `<div class="empty">${ART.empty}<h3>Kan niet starten</h3><p class="muted">${esc(failMsg(r.error))}</p><button class="btn ghost" onclick="location.reload()">Opnieuw</button></div>`;
      return;
    }
    session = r.data.session;
  }
  S.uid = session.user.id;
  S.token = session.access_token;
  S.email = session.user.email;
  S.sb.auth.onAuthStateChange((_e, s) => {
    if (!s) return;
    if (s.user.id !== S.uid) {
      location.reload();
      return;
    }
    S.token = s.access_token;
    S.email = s.user.email;
  });
  registerSW();
  addEventListener('hashchange', route);
  addEventListener('online', () => uploads.wake());
  uploads.run();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushVerdicts(true);
    else {
      uploads.wake();
      if (S.demo) return;
      if (S.gid) reloadGroup();
      else loadMine();
    }
  });
  route();
}
let mineId = 0;
async function loadMine() {
  const id = ++mineId;
  const [mine, stats] = await Promise.all([
    S.sb
      .from('members')
      .select('group_id,name,joined_at,seen_v,groups(name,archived,reviewer_id,created_by,pending_reviewer)')
      .eq('user_id', S.uid)
      .order('joined_at', { ascending: false }),
    S.sb.rpc('group_progress'),
  ]);
  if (id !== mineId) return;
  if (mine.error || stats.error) {
    if (!S.gid && !S.invite) {
      main.innerHTML =
        '<p>Groepen laden mislukt. Controleer je verbinding en de V2-database.</p><button class="btn kraft" id="retry">Opnieuw</button><button class="btn ghost" id="demo">Demo</button>';
      $('#retry').onclick = loadMine;
      $('#demo').onclick = () => go('demo');
    }
    return;
  }
  cleanupPhotos().catch(() => toast('Foto’s opruimen wordt later opnieuw geprobeerd.'));
  const counts = new Map(stats.data.map((r) => [r.gid, r]));
  await correctFresh(mine.data, counts).catch(() => {});
  if (id !== mineId) return;
  S.stats = counts;
  S.mine = mine.data.filter((r) => r.groups);
  S.mineLoaded = true;
  if (!S.name) S.name = S.mine[0]?.name || '';
  if (!S.gid && !S.invite) render();
}

let cleaning = false;
async function cleanupPhotos() {
  if (cleaning) return;
  cleaning = true;
  try {
    const { data } = await S.sb.from('photo_cleanup').select('group_id');
    for (const job of data || []) {
      const { error } = await S.sb.functions.invoke('notify', {
        body: { group_id: job.group_id, kind: 'cleanup' },
      });
      if (error) throw error;
    }
  } finally {
    cleaning = false;
  }
}

/* ---------- Routes ---------- */
function route() {
  const h = location.hash.slice(1);
  closeSheet();
  if (h === 'demo') {
    S.invite = null;
    closeGroup();
    return demo(render);
  }
  let m;
  if ((m = /^j-([a-z0-9]{6,20})$/.exec(h))) {
    closeGroup();
    return openInvite(m[1]);
  }
  S.invite = null;
  m = /^g-([0-9a-f-]{36})$/.exec(h);
  const gid = m && UUID.test(m[1]) ? m[1] : null;
  if (gid !== S.gid) closeGroup();
  if (!gid) {
    removeNav();
    setHeader('Troep of Top');
    main.innerHTML = '<div class="spin"></div>';
    loadMine();
  } else if (!S.gid) openGroup(gid);
  else render();
}
function go(hash) {
  if (location.hash.slice(1) !== hash) location.hash = hash;
  else route();
}

/* ---------- Uitnodiging ---------- */
async function openInvite(code) {
  S.invite = { code, info: null };
  setHeader('Troep of Top');
  main.innerHTML = '<div class="spin"></div>';
  const { data, error } = await S.sb.rpc('peek_invite', { p_code: code });
  if (S.invite?.code !== code) return;
  if (error || !data) {
    S.invite.info = false;
    return renderInvite();
  }
  if (data.member && !data.as_reviewer) {
    go('g-' + data.group_id);
    return;
  }
  S.invite.info = data;
  renderInvite();
}
function renderInvite() {
  removeNav();
  const inv = S.invite.info;
  if (!inv) {
    main.innerHTML = `<div class="empty">${ART.empty}<h3>Uitnodiging niet gevonden</h3><p class="muted">Deze link klopt niet (meer). Vraag om een nieuwe.</p><button class="btn ghost" id="mHome">Naar mijn groepen</button></div>`;
    $('#mHome').onclick = () => go('');
    return;
  }
  setHeader(inv.name, 'Uitnodiging');
  const asRev = inv.as_reviewer;
  main.innerHTML = `<section class="hero">${ART.box}<h2 class="title" style="margin:0">Doe mee met ${esc(inv.name)}</h2>
  <p>${asRev ? 'Je vraagt de beslisrol aan. De beheerder bevestigt eerst. Tot die tijd kun je als helper meedoen.' : inv.reviewer_name ? esc(inv.reviewer_name) + " beslist in deze groep. Jij maakt foto's en ziet wat weg mag." : "Jij maakt foto's van spullen en ziet straks wat weg mag."}</p></section>
  <div id="jForm">
    <label class="f" for="jName" style="margin-top:0">Hoe heet je?</label><input class="t" id="jName" maxlength="30" autocomplete="given-name" value="${esc(S.name)}" placeholder="Bijvoorbeeld Papa">
    <button type="button" class="btn kraft wide" style="margin-top:20px" id="jGo">Meedoen</button>
  </div>`;
  onEnter('#jForm', '#jGo');
  $('#jGo').onclick = async () => {
    const name = $('#jName').value.trim();
    if (!name) {
      toast('Vul eerst je naam in');
      $('#jName').focus();
      return;
    }
    $('#jGo').disabled = true;
    const { data, error } = await S.sb.rpc('join_group', { p_code: S.invite.code, p_name: name });
    if (error) {
      toast(failMsg(error));
      $('#jGo').disabled = false;
      return;
    }
    S.name = name;
    ls('tot-name', name);
    toast(data.pending ? 'Aanvraag verstuurd naar de beheerder.' : 'Welkom in ' + inv.name + '!');
    await loadMine();
    go('g-' + data.group_id);
  };
}

/* ---------- Groep openen ---------- */
function closeGroup() {
  if (S.chan) {
    S.sb.removeChannel(S.chan);
    S.chan = null;
  }
  flushVerdicts(true);
  unwatchSeen();
  clearPhotos();
  document.querySelector('.viewer')?.close();
  resetGroup();
  flying = false;
}

async function openGroup(gid) {
  S.gid = gid;
  const epoch = S.epoch;
  render();
  S.chan = S.sb
    .channel('g-' + gid)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'items', filter: 'group_id=eq.' + gid },
      (p) => {
        if (epoch !== S.epoch) return;
        if (p.eventType === 'DELETE') S.items.delete(p.old.id);
        else {
          const it = rowToItem(p.new);
          const old = S.items.get(it.id);
          updateItem(it);
          liveNotify(p.eventType, old, it);
        }
        render(true);
      }
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'members', filter: 'group_id=eq.' + gid },
      () => epoch === S.epoch && loadMembers()
    )
    .on(
      'postgres_changes',
      { event: 'UPDATE', schema: 'public', table: 'groups', filter: 'id=eq.' + gid },
      (p) => {
        if (epoch !== S.epoch) return;
        S.codes = null;
        S.group = { ...S.group, ...p.new };
        if (sheetKind === 'group' && document.querySelector('#gs')) openGroupSheet();
        render(true);
      }
    )

    .subscribe();
  await reloadGroup();
}
function groupError(error) {
  if (S.itemsLoaded) return toast(failMsg(error));
  main.innerHTML =
    '<p>' +
    esc(failMsg(error)) +
    '</p><button id="retryGroup" class="btn kraft">Opnieuw</button> <button class="btn ghost" id="backHome">Terug</button>';
  $('#retryGroup').onclick = reloadGroup;
  $('#backHome').onclick = () => go('');
}
async function reloadGroup() {
  const gid = S.gid;
  if (!gid || S.demo) return;
  const epoch = S.epoch,
    seq = ++S.loadId;
  const stale = () => epoch !== S.epoch || seq !== S.loadId;
  const { data: g, error } = await S.sb.from('groups').select('*').eq('id', gid).maybeSingle();
  if (stale()) return;
  if (error) return groupError(error);
  if (!g) {
    closeSheet();
    clearPhotos();
    S.items.clear();
    S.groupMissing = true;
    return render();
  }
  S.group = g;
  await loadMembers();
  if (stale() || !me()) return;
  const before = new Map(S.items),
    all = [];
  for (let from = 0; ; from += 1000) {
    const { data, error: e2 } = await S.sb
      .from('items')
      .select('*')
      .eq('group_id', gid)
      .order('created_at')
      .order('id')
      .range(from, from + 999);
    if (stale()) return;
    if (e2) return groupError(e2);
    all.push(...data);
    if (data.length < 1000) break;
  }
  if (stale()) return;
  const ids = new Set(all.map((r) => r.id));
  for (const [id, old] of before) if (!ids.has(id) && S.items.get(id) === old) S.items.delete(id);
  for (const row of all) if (!before.has(row.id) || S.items.has(row.id)) updateItem(rowToItem(row));

  S.itemsLoaded = true;
  render(true);
  if (S.inviteAfterCreate === gid) {
    S.inviteAfterCreate = null;
    openGroupSheet();
  }
}
async function loadMembers() {
  const epoch = S.epoch;

  const { data, error } = await S.sb.from('members').select('*').eq('group_id', S.gid);
  if (error && epoch === S.epoch) return groupError(error);
  if (epoch === S.epoch && data) {
    S.members = new Map(data.map((m) => [m.user_id, m]));
    S.membersLoaded = true;
    if (!me()) {
      closeSheet();
      clearPhotos();
      S.items.clear();
    }
    render();
  }
}

/* ---------- Meldingen in de app ---------- */
function liveNotify(type, old, it) {
  const role = myRole();
  if (role === 'reviewer' && type === 'INSERT' && it.by !== S.uid)
    toast('Nieuw om te beoordelen, van ' + nameOf(it.by));
  if (
    role === 'uploader' &&
    type === 'UPDATE' &&
    it.verdict &&
    it.verdictBy !== S.uid &&
    (!old || old.verdict !== it.verdict || old.comment !== it.comment)
  )
    toast(labels[it.verdict] + (it.place ? ' · ' + it.place : ''));
}

/* ---------- Groepinfo ---------- */
const {
  registerSW,
  pushState,
  enablePush,
  pushBanner,
  bindBanner,
  notify,
  queueVerdict,
  flushVerdicts,
  cancelVerdict,
} = notifications({ render });

/* ---------- Render ---------- */
function removeNav() {
  const nav = document.querySelector('nav.tabs');
  if (nav) nav.remove();
}
// Nieuwe gegevens tekenen het scherm opnieuw. Wie zit te typen, houdt cursor en toetsenbord.
function render(dataChanged) {
  const field = document.activeElement,
    typing = field?.id && field.matches('textarea, input.t') && main.contains(field);
  draw(dataChanged);
  if (!typing || field.isConnected) return;
  const next = document.getElementById(field.id);
  if (!next || !main.contains(next)) return;
  next.focus({ preventScroll: true });
  next.setSelectionRange(field.selectionStart, field.selectionEnd);
}
function draw(dataChanged) {
  if (S.invite) return;
  if (document.querySelector('.scrim')) {
    refreshSheet();
    if (!dataChanged) return;
  }
  if (!S.gid) return renderHome();
  if (S.groupMissing) return renderMissing();
  if (!S.group || !S.membersLoaded) {
    removeNav();
    main.innerHTML = '<div class="spin"></div>';
    return;
  }
  if (!me()) return renderMissing();
  const role = myRole();
  const tabs = S.demo
    ? ['swipe', 'grid']
    : S.group.archived
      ? ['grid', 'results', 'done']
      : role === 'reviewer'
        ? ['swipe', 'grid', 'add', 'results', 'done']
        : ['grid', 'add', 'results', 'done'];
  if (!tabs.includes(S.tab))
    S.tab = S.group.archived ? 'results' : role === 'reviewer' ? 'swipe' : S.items.size ? 'results' : 'add';
  if (S.tab !== 'results' && !view().working) view().picks = null;
  setHeader(
    S.group.name,
    S.group.archived ? 'Archief' : role === 'reviewer' ? 'Jij beslist' : 'Jij helpt mee',
    true
  );
  ({ swipe: renderSwipe, grid: renderGrid, add: renderAdd, results: renderResults, done: renderDone })[
    S.tab
  ]();
  if (!S.demo && S.group.created_by === S.uid && S.group.pending_reviewer) {
    main.insertAdjacentHTML(
      'afterbegin',
      '<button class="btn kraft wide" id="pending">Beslisrol aangevraagd · Bekijken</button>'
    );
    $('#pending').onclick = openGroupSheet;
  }

  renderTabs(tabs);
  if (S.tab === 'results' && S.itemsLoaded) watchSeen(main, () => renderTabs(tabs));
  else unwatchSeen();
}
function setHeader(title, sub, inGroup) {
  const h = $('header.top');
  h.innerHTML =
    (inGroup ? `<button class="iconbtn" id="hBack" aria-label="Terug naar groepen">${I.back}</button>` : '') +
    `<div class="headtitle"><h1>${title === 'Troep of Top' && !inGroup ? 'Troep <i>of</i> Top' : esc(title)}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div>` +
    (inGroup
      ? `<button class="iconbtn" id="hGroup" aria-label="Groep, uitnodigen en meldingen">${I.people}</button>`
      : '');
  if (inGroup) {
    $('#hBack').onclick = () => {
      if (S.demo) {
        history.replaceState(null, '', location.pathname + location.search);
        location.reload();
      } else go('');
    };
    if (S.demo) {
      $('#hGroup').textContent = 'Stop';
      $('#hGroup').onclick = $('#hBack').onclick;
    } else $('#hGroup').onclick = openGroupSheet;
  }
  document.title = (title === 'Troep of Top' ? '' : title + ' · ') + 'Troep of Top';
}

function renderHome() {
  setHeader('Troep of Top');
  removeNav();
  if (!S.mineLoaded) return;
  main.innerHTML = home(esc);
  loadCovers(main);
  $('.mygroups .title')?.insertAdjacentHTML('afterend', '<div id="upq"></div>');
  paintQueue();
  $('#demo').onclick = () => go('demo');
  $('#account').onclick = () => account(openSheet, toast);

  main.querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => go('g-' + b.dataset.g)));
  $('#newG').onclick = renderCreate;
}

function onEnter(box, btn) {
  $(box).addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT') {
      e.preventDefault();
      $(btn).click();
    }
  });
}

function renderCreate() {
  const st = { role: 'uploader' };
  main.innerHTML = `<button class="btn ghost" id="cBack">${I.back} Terug</button>
  <h2 class="title" style="margin-top:24px">Nieuwe groep</h2>
  <p class="muted" style="margin:0">Eén groep per ruimte, bijvoorbeeld "Werkplaats" of "Zolder". Per groep beslist één persoon.</p>
  <div id="cForm">
    <label class="f" for="gName">Naam van de groep</label><input class="t" id="gName" maxlength="40" placeholder="De loods">
    <label class="f" for="myName">Jouw naam</label><input class="t" id="myName" maxlength="30" autocomplete="given-name" value="${esc(S.name)}" placeholder="Fay">
    <label class="f">Wat doe jij in deze groep?</label>
    <div class="seg" role="group" aria-label="Jouw rol">
      <button type="button" data-role="uploader" aria-pressed="true"><b>Ik maak foto's</b><span class="small muted">En zie wat weg mag</span></button>
      <button type="button" data-role="reviewer" aria-pressed="false"><b>Ik beslis</b><span class="small muted">Swipen: houden of weg</span></button>
    </div>
    <button type="button" class="btn kraft wide" style="margin-top:20px" id="cGo">Groep maken</button>
  </div>`;
  main.querySelectorAll('[data-role]').forEach(
    (b) =>
      (b.onclick = () => {
        st.role = b.dataset.role;
        main.querySelectorAll('[data-role]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      })
  );
  $('#cBack').onclick = renderHome;
  onEnter('#cForm', '#cGo');
  $('#cGo').onclick = async () => {
    const name = $('#gName').value.trim(),
      my = $('#myName').value.trim();
    if (!name || !my) {
      toast('Vul de naam van de groep en je eigen naam in');
      (name ? $('#myName') : $('#gName')).focus();
      return;
    }
    $('#cGo').disabled = true;
    const { data, error } = await S.sb.rpc('create_group', {
      p_name: name,
      p_my_name: my,
      p_reviewer: st.role === 'reviewer',
    });
    if (error) {
      toast(failMsg(error));
      $('#cGo').disabled = false;
      return;
    }
    S.name = my;
    ls('tot-name', my);
    await loadMine();
    S.inviteAfterCreate = data;
    go('g-' + data);
  };
}

function renderMissing() {
  removeNav();
  setHeader('Troep of Top');
  main.innerHTML = `<div class="empty">${ART.empty}<h3>Groep niet gevonden</h3><p class="muted">Je zit (nog) niet in deze groep, of hij bestaat niet meer. Vraag om een nieuwe uitnodiging.</p><button class="btn ghost" id="mHome">Naar mijn groepen</button></div>`;
  $('#mHome').onclick = () => go('');
}

/* Tabbalk */
function renderTabs(tabs) {
  const meta = {
    swipe: [I.cards, 'Swipen', () => sorted().filter((i) => !i.verdict).length],
    grid: [I.grid, 'Overzicht', () => 0],
    add: [I.camera, 'Foto', () => queued(S.gid)],
    results: [I.list, 'Uitslag', () => unseenVerdicts().length],
    done: [I.done, 'Opgeruimd', () => 0],
  };
  let nav = document.querySelector('nav.tabs');
  if (!nav) {
    nav = document.createElement('nav');
    nav.className = 'tabs';
    nav.setAttribute('aria-label', 'Onderdelen');
    document.body.append(nav);
  }
  nav.innerHTML =
    '<div class="in">' +
    tabs
      .map((t) => {
        const [ic, lb, cnt] = meta[t];
        const n = cnt();
        return `<button data-tab="${t}" ${S.tab === t ? 'aria-current="page"' : ''}>${ic}${lb}${n ? `<span class="badge">${n > 99 ? '99+' : n}</span>` : ''}</button>`;
      })
      .join('') +
    '</div>';
  nav.querySelectorAll('[data-tab]').forEach(
    (b) =>
      (b.onclick = () => {
        S.tab = b.dataset.tab;
        S.showComment = false;
        scrollTo(0, 0);
        render();
      })
  );
  if (!S.demo && navigator.setAppBadge) {
    const n = myRole() === 'reviewer' ? meta.swipe[2]() : unseenVerdicts().length;
    (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  }
}

/* Gezien-markeringen */
function unseenVerdicts() {
  return sorted().filter(isUnseen);
}

/* ---------- Beoordelaar: swipen ---------- */
const photosOf = (it) => (S.demo ? it.photos : it.photos.filter(okPath));
function cardHTML(it, under) {
  const ph = photosOf(it),
    n = ph.length,
    idx = under ? 0 : Math.min(S.photoIdx, Math.max(0, n - 1));
  const src = ph[idx] || it.thumb;
  return `<div class="card${under ? ' under' : ''}" ${under ? 'aria-hidden="true"' : `id="topCard" tabindex="0" aria-label="Foto van ${esc(nameOf(it.by))}. Pijl rechts is houden, pijl links is weg."`}>

    <div class="ph"><img ${photoAttr(src)} alt="Voorwerp">
    ${n > 1 ? `<div class="dots">${ph.map((_, i) => `<i class="${i === idx ? 'on' : ''}"></i>`).join('')}</div>` : ''}</div>
    ${under ? '' : `<div class="sticker k">Top!</div><div class="sticker d">Troep</div>`}
    ${it.place ? '<div class="cap">' + esc(it.place) + '</div>' : ''}
  </div>`;
}
function renderSwipe() {
  const all = sorted(),
    total = all.length,
    later = all.filter((i) => i.verdict === 'later' && !i.gone),
    info = all.filter((i) => i.verdict === 'info');
  const retry = retryQueue(all),
    open = retry.length ? retry : queue(all, false),
    n = counts(all);
  if (!S.itemsLoaded) {
    main.innerHTML = '<div class="spin"></div>';
    return;
  }
  if (!open.length) {
    flushVerdicts();
    const others = [...S.members.keys()].some((id) => id !== S.uid);
    main.innerHTML =
      pushBanner() +
      `<div class="empty">${total ? ART.done : ART.empty}
    <h3>${!total ? 'Nog niks te swipen' : later.length || info.length ? 'Ronde klaar' : 'Alles beslist!'}</h3>
    <p>${total ? all.filter((i) => i.verdict === 'keep').length + ' houden · ' + all.filter((i) => i.verdict === 'toss').length + ' weg · ' + later.length + ' twijfel · ' + info.length + ' vragen' : "Nieuwe foto's verschijnen hier vanzelf."}</p>
    ${later.length ? '<div class="stack"><button class="btn kraft" id="laterSwipe">Swipe twijfelgevallen opnieuw (' + later.length + ')</button><button class="btn ghost" id="laterList">Bekijk twijfelgevallen (' + later.length + ')</button></div>' : ''}
    ${total && others && !S.demo && !later.length && !info.length && pushState() !== 'on' ? `<a class="btn wa" href="${esc(waLink('Ik ben klaar. Bekijk de uitslag: ' + appLink('g-' + S.gid)))}">Laat weten dat je klaar bent</a>` : ''}

    ${S.undo.length ? `<div style="margin-top:12px"><button class="btn ghost" id="undo2">${I.undo} Laatste ongedaan maken</button></div>` : ''}</div>`;
    bindBanner();
    if ($('#laterSwipe')) $('#laterSwipe').onclick = swipeLater;
    if ($('#laterList'))
      $('#laterList').onclick = () => {
        S.tab = 'grid';
        S.filter = 'later';
        render();
      };
    if (S.undo.length) $('#undo2').onclick = undoLast;
    return;
  }
  const cur = open[0];
  if (S.curId !== cur.id) {
    S.curId = cur.id;
    S.photoIdx = 0;
    S.pendingComment = retry.length ? cur.comment || '' : '';
    S.showComment = false;
  }
  const round = view().retry;
  main.innerHTML =
    `<div class="counter"><h2 class="title">Nog ${open.length} te gaan</h2>${
      round
        ? `<div class="round-head">${bar(round.total - open.length, round.total, 'Twijfelronde: ' + (round.total - open.length) + ' van ' + round.total)}<button class="text-action" id="retryStop">Stoppen</button></div>`
        : bar(n.judged, n.total, n.judged + ' van ' + n.total + ' beoordeeld')
    }</div>
  <div class="deck">${open[1] ? cardHTML(open[1], true) : ''}${cardHTML(cur)}</div>
  <div class="meta">Van ${esc(nameOf(cur.by))} · ${photosOf(cur).length > 1 ? photosOf(cur).length + " foto's · " : ''}Tik om te vergroten</div>
  ${cur.question ? '<p class="question">' + esc(cur.question) + '</p>' : ''}
  ${details({ ...cur, question: '' })}
  ${round && cur.comment ? '<p class="detail">Je opmerking: ' + esc(cur.comment) + '</p>' : ''}
  <div class="actions">

    <button class="round x" id="bToss">${I.x}Weg</button>
    <button class="round maybe" id="bLater">${I.q}Twijfel</button>
    <button class="round v" id="bKeep">${I.check}Houden</button>
  </div>
  <div class="tools">
    <button class="round s" id="bUndo" aria-label="Ongedaan maken" ${S.undo.length ? '' : 'disabled'}>${I.undo}</button>
    ${S.demo ? '<span class="small">' + later.length + ' twijfel · ' + info.length + ' vragen</span>' : '<button class="text-action" id="ask">Meer informatie vragen</button>'}
    <button class="round s" id="bCom" aria-label="Opmerking toevoegen" aria-expanded="${S.showComment}">${I.cloudO}</button>
  </div>


  ${S.showComment ? `<div class="commentbox"><label class="f" for="cText" style="margin-top:0">${cur.question ? 'Antwoord op de vraag' : 'Opmerking'} (gaat mee met je swipe)</label><textarea class="t" id="cText" maxlength="500" placeholder="${cur.question ? 'Bijv. Ja, die hoort erbij' : 'Bijv. Kabel bewaren, rest mag weg'}">${esc(S.pendingComment)}</textarea></div>` : ''}` +
    (pushBanner() ? '<div style="margin-top:24px">' + pushBanner() + '</div>' : '');
  bindBanner();
  if (round && $('#retryStop'))
    $('#retryStop').onclick = () => {
      view().retry = null;
      S.curId = null;
      render();
    };
  $('#bLater').onclick = () => setVerdict(cur, 'later', S.pendingComment.trim(), true);
  if ($('#ask')) $('#ask').onclick = () => ask(cur);
  $('#bToss').onclick = () => fly(-1);
  $('#bKeep').onclick = () => fly(1);
  $('#bUndo').onclick = undoLast;
  $('#bCom').onclick = () => {
    S.showComment = !S.showComment;
    render();
    if (S.showComment) $('#cText')?.focus();
  };
  const ct = $('#cText');
  if (ct)
    ct.oninput = () => {
      S.pendingComment = ct.value;
      $('#bCom').classList.toggle('on', !!ct.value);
    };
  bindDrag($('#topCard'), cur);
}
function swipeLater() {
  startRetry(sorted());
  S.curId = null;
  S.tab = 'swipe';
  scrollTo(0, 0);
  render();
}
function bindDrag(card, it) {
  let d = null;
  const k = card.querySelector('.sticker.k'),
    x = card.querySelector('.sticker.d');
  card.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || flying || S.saving) return;
    d = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now(), dx: 0, dy: 0 };
    card.setPointerCapture(e.pointerId);
    card.style.transition = 'none';
  };
  card.onpointermove = (e) => {
    if (!d || d.id !== e.pointerId) return;
    d.dx = e.clientX - d.x;
    d.dy = e.clientY - d.y;
    card.style.transform = `translate(${d.dx}px,${d.dy * 0.25}px) rotate(${d.dx / 16}deg)`;
    const p = Math.min(1, Math.abs(d.dx) / 110);
    k.style.opacity = d.dx > 0 ? p : 0;
    x.style.opacity = d.dx < 0 ? p : 0;
  };
  const cancel = () => {
    d = null;
    card.style.transition = 'transform .25s';
    card.style.transform = '';
    k.style.opacity = x.style.opacity = 0;
  };
  const end = (e) => {
    if (!d || d.id !== e.pointerId) return;
    const { dx, dy, t } = d;
    d = null;
    const dir = swipeDirection(dx, dy, card.clientWidth);
    if (dir) return fly(dir);
    card.style.transition = 'transform .25s';
    card.style.transform = '';
    k.style.opacity = 0;
    x.style.opacity = 0;
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && now() - t < 400) {
      viewer(photosOf(it));
    }
  };
  card.onpointerup = end;
  card.onpointercancel = cancel;
  card.onlostpointercapture = () => {
    if (d) cancel();
  };
  card.onkeydown = (e) => {
    if (e.key === 'ArrowRight') fly(1);
    else if (e.key === 'ArrowLeft') fly(-1);
    else if (e.key === 'Enter') viewer(photosOf(it));
  };
}
let flying = false;
function fly(dir) {
  if (flying || S.saving || document.querySelector('.scrim,dialog[open]')) return;
  const card = $('#topCard'),
    it = S.items.get(S.curId);
  if (!card || !it) return;
  if (!card.querySelector('img')?.naturalWidth) {
    render();
    return toast('Wacht tot de foto is geladen.');
  }
  flying = true;
  const comment = S.pendingComment.trim(),
    epoch = S.epoch;
  card.style.transition = 'transform .22s ease-in';
  card.style.transform = 'translateX(' + dir * (innerWidth + 200) + 'px)';
  setTimeout(() => {
    if (epoch !== S.epoch) return;
    flying = false;
    if (S.tab !== 'swipe' || S.curId !== it.id || S.items.get(it.id)?.revision !== it.revision)
      return render();
    setVerdict(it, dir > 0 ? 'keep' : 'toss', comment, true);
  }, 220);
}
async function mutate(item, action, text, photo) {
  const epoch = S.epoch;
  try {
    return await changeItem(item, action, text, photo);
  } catch (err) {
    if (epoch === S.epoch) {
      toast(failMsg(err));
      render();
      if (!S.demo) await reloadGroup();
    }
    return null;
  }
}
async function setVerdict(it, verdict, comment, fromSwipe) {
  if (flying || S.saving) return false;
  const round = fromSwipe && it.verdict === 'later' ? view().retry : null,
    // Blijft het twijfel met dezelfde opmerking, dan is er niets nieuws om op te slaan of te melden.
    same = !!round && verdict === 'later' && comment === (it.comment || '');
  const saved = same ? it : await mutate(it, verdict, comment);
  if (!saved) return false;
  if (fromSwipe && (!it.verdict || round) && verdict !== 'info')
    S.undo.push({ id: it.id, revision: saved.revision, back: round && { round, same, comment: it.comment || '' } });
  round?.ids.delete(it.id);
  if (!S.demo && !same) {
    if (verdict === 'info') notify('info', 1);
    else if (round) verdict !== 'later' && queueVerdict();
    else if (it.verdict) notify('changed', 1);
    else if (verdict !== 'later') queueVerdict();
  }
  if (S.curId === it.id) {
    S.pendingComment = '';
    S.showComment = false;
  }
  render();
  return true;
}
async function undoLast() {
  if (S.saving || flying) return;
  const u = S.undo.at(-1);
  if (!u) return;
  const it = S.items.get(u.id);
  if (!it || it.gone || it.revision !== u.revision) {
    S.undo.pop();
    render();
    return toast('Al opgeruimd of gewijzigd. Controleer het overzicht.');
  }
  // Uit de twijfelronde: terug naar twijfel met de oude opmerking, niet naar onbeoordeeld.
  const saved = u.back?.same ? it : await mutate(it, u.back ? 'later' : 'undo', u.back?.comment);
  if (!saved) return;
  S.undo.pop();
  S.curId = null;
  if (u.back) {
    // Het voorwerp staat weer zoals vóór de ronde: een eerdere stap blijft terug te draaien.
    for (const old of S.undo) if (old.id === u.id) old.revision = saved.revision;
    u.back.round.ids.add(u.id);
    view().retry = u.back.round;
  }
  if (it.verdict !== 'later') {
    cancelVerdict();
    if (!S.demo) notify('changed', 1);
  }
  render();
  toast('Ongedaan gemaakt');
}
function details(it) {
  return [
    it.question && 'Vraag: ' + it.question,
    it.request && 'Meer informatie: ' + it.request,
    it.answer && 'Antwoord: ' + it.answer,
  ]
    .filter(Boolean)
    .map((t) => '<p class="detail">' + esc(t) + '</p>')
    .join('');
}
function ask(it) {
  const s = openSheet(
    '<h2 class="sect">Meer informatie vragen</h2><textarea class="t" maxlength="500" placeholder="Kun je de achterkant laten zien?" aria-label="Vraag"></textarea><button class="btn kraft wide">Vraag versturen</button>',
    'ask'
  );
  s.querySelector('textarea').focus();
  s.querySelector('button').onclick = async () => {
    const text = s.querySelector('textarea').value.trim();
    if (!text) return toast('Vul een vraag in.');
    if (await setVerdict(it, 'info', text, false)) {
      closeSheet();
      render();
      toast('Vraag verstuurd');
    }
  };
}

/* ---------- Beoordelaar: overzicht ---------- */
function renderGrid() {
  if (!S.itemsLoaded) {
    main.innerHTML = '<div class="spin"></div>';
    return;
  }
  const all = sorted(),
    refocus = keepSearchFocus();
  // Wat al weg is staat achteraan: daar hoef je niets meer mee.
  const ordered = [...all.filter((i) => !i.gone), ...all.filter((i) => i.gone)];
  const thumb = (i) => {
    const state = (labels[i.verdict] || 'Nog beoordelen') + (i.gone ? ', opgeruimd' : '');
    const mark = i.gone
      ? ['gone', i.verdict === 'keep' ? I.check : I.bin]
      : { keep: ['k', I.check], toss: ['d', I.x], info: ['wait', '!'], later: ['wait', '…'] }[i.verdict];
    return `<button class="th${i.gone ? ' away' : ''}" data-i="${esc(i.id)}" aria-label="${state} ${esc(i.place)}">
    <img ${photoAttr(i.thumb)} alt="">
    ${mark ? `<span class="mk ${mark[0]}">${mark[1]}</span>` : ''}
    ${i.comment ? `<span class="cm">${I.cloud}</span>` : ''}${i.question ? '<span class="qm">?</span>' : ''}</button>`;
  };
  const stand = () => statusPanel(search(all), S.filter);
  const lijst = () => {
    const list = byStatus(search(ordered), S.filter),
      again =
        S.filter === 'later' && myRole() === 'reviewer' && !S.group.archived && all.some((i) => i.verdict === 'later');
    return (
      (again ? '<button class="btn kraft wide" id="laterSwipe">Swipe twijfelgevallen opnieuw</button>' : '') +
      (list.length ? `<div class="grid">${list.map(thumb).join('')}</div>` : nothingFound())
    );
  };
  const bind = () => {
    main.querySelectorAll('[data-f]').forEach(
      (b) =>
        (b.onclick = () => {
          S.filter = S.filter === b.dataset.f ? 'all' : b.dataset.f;
          render();
        })
    );
    main.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => openItemSheet(b.dataset.i)));
    if ($('#laterSwipe')) $('#laterSwipe').onclick = swipeLater;
  };
  main.innerHTML = all.length
    ? `<h2 class="title">Overzicht</h2><div id="stand">${stand()}</div>${tools(all)}<div id="lijst">${lijst()}</div>`
    : `<div class="empty">${ART.empty}<h3>Nog geen spullen</h3><p class="muted">Zodra er foto’s zijn, zie je hier hoe ver jullie zijn.</p></div>`;
  bind();
  bindTools({
    render,
    update: () => {
      $('#stand').innerHTML = stand();
      $('#lijst').innerHTML = lijst();
      bind();
    },
  });
  refocus();
}

const { renderAdd, loadImg, drawScaled, toBlob, upload, uploads, queued, paintQueue } = uploading({
  render,
  pushBanner,
  bindBanner,
  pushState,
  notify,
  createQueue,
  disk: globalThis.indexedDB ? idbStore(indexedDB) : null,
});

const { renderResults, renderDone } = results({
  render,
  pushBanner,
  bindBanner,
  mutate,
  openItemSheet,
  details,
  reloadGroup,
});

/* ---------- Vellen ---------- */
let sheetKind = null;
function openSheet(html, kind) {
  closeSheet();
  sheetKind = kind;
  const s = document.createElement('div');
  s.className = 'scrim';
  s.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  s.onclick = (e) => {
    if (e.target === s) closeSheet();
  };
  dragToClose(s, closeSheet);
  document.body.append(s);
  return s;
}
function closeSheet() {
  document.querySelector('.scrim')?.remove();
  sheetKind = null;
}
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSheet();
});
function refreshSheet() {
  if (sheetKind === 'group' && S.codes) fillGroupSheet();
}

function openItemSheet(id) {
  const it = S.items.get(id);
  if (!it) return;
  const paths = photosOf(it),
    editable = !it.gone && !S.group.archived;
  const review = editable && myRole() === 'reviewer',
    answer = editable && !review && it.verdict === 'info';
  const s = openSheet(
    `<div class="gal">${paths.map((path, i) => `<button data-zoom="${i}"><img ${photoAttr(path)} alt="Vergroot foto ${i + 1}"></button>`).join('')}</div>
    <p class="small muted">Van ${esc(nameOf(it.by))} · ${paths.length} foto('s) · Tik om te vergroten</p>
    <b>${esc(it.place)}</b>${details(it)}
    ${it.gone ? `<p>${labels[it.verdict]} · Al opgeruimd</p>` : ''}
    ${
      review
        ? `<div class="seg">${['toss', 'keep', 'later'].map((v) => `<button data-v="${v}" aria-pressed="${v === it.verdict}">${labels[v]}</button>`).join('')}
    ${S.demo ? '' : '<button id="sAsk">Meer informatie vragen</button>'}</div>
    <label class="f" for="sCom">Opmerking</label><textarea class="t" id="sCom" maxlength="500">${esc(it.comment)}</textarea>
    <button class="btn kraft wide" id="sSave">Opslaan</button>`
        : `<p>${esc(it.comment)}</p>`
    }
    ${
      answer
        ? `<label class="f" for="reply">Antwoord of voeg een foto toe</label>
    <textarea id="reply" class="t" maxlength="500"></textarea><input type="file" id="extra" accept="image/*">
    <button class="btn kraft wide" id="replyGo">Terug naar de beoordelaar</button>`
        : ''
    }
    ${editable && it.by === S.uid && !it.verdict && !S.demo ? '<button class="btn ghost" id="sDel">Verwijderen</button>' : ''}
    <button class="btn ghost" id="sCancel">Sluiten</button>`,
    'item'
  );
  const q = (sel) => s.querySelector(sel);
  s.querySelectorAll('[data-zoom]').forEach((b) => (b.onclick = () => viewer(paths, +b.dataset.zoom)));
  q('#sCancel').onclick = closeSheet;
  if (q('#sAsk')) q('#sAsk').onclick = () => ask(it);
  let verdict = it.verdict;
  s.querySelectorAll('[data-v]').forEach(
    (b) =>
      (b.onclick = () => {
        verdict = b.dataset.v;
        s.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b));
      })
  );
  if (review)
    q('#sSave').onclick = async () => {
      if (!verdict || verdict === 'info') return toast('Kies een besluit.');
      const comment = q('#sCom').value.trim();
      if (verdict === it.verdict && comment === it.comment) return closeSheet();
      if (await setVerdict(it, verdict, comment, false)) {
        if (s.isConnected) closeSheet();
        render();
        toast('Opgeslagen');
      }
    };
  if (answer)
    q('#replyGo').onclick = async () => {
      const epoch = S.epoch,
        text = q('#reply').value.trim(),
        file = q('#extra').files[0];
      if (!text && !file) return toast('Voeg tekst of een foto toe.');
      q('#replyGo').disabled = true;
      let path = null,
        saved = false;
      try {
        if (file) {
          const img = await loadImg(file);
          const blob = await toBlob(drawScaled(img, 1280), 0.78);
          img.close?.();
          if (epoch !== S.epoch || !s.isConnected) return;
          path = S.gid + '/' + crypto.randomUUID() + '.jpg';
          await upload(path, blob);
        }
        if (epoch !== S.epoch || !s.isConnected) return;
        saved = !!(await mutate(it, 'answer', text, path));
        if (saved) {
          closeSheet();
          render();
          notify('answer', 1);
          toast('Antwoord verstuurd');
        }
      } catch (err) {
        toast(failMsg(err));
      } finally {
        q('#replyGo').disabled = false;
        if (path && !saved) await S.sb.storage.from('photos').remove([path]);
      }
    };
  if (q('#sDel'))
    q('#sDel').onclick = async () => {
      if (!confirm('Dit voorwerp en de foto’s verwijderen?')) return;
      if (await mutate(it, 'delete')) {
        closeSheet();
        render();
        const { error } = await S.sb.storage.from('photos').remove([...paths, it.thumb]);
        toast(error ? 'Voorwerp verwijderd. Foto’s opruimen mislukt.' : 'Verwijderd');
      }
    };
}

const { openGroupSheet, fillGroupSheet } = groups({
  openSheet,
  closeSheet,
  pushState,
  enablePush,
  disablePush,
  loadMembers,
  reloadGroup,
  go,
});

boot();
