import { S } from './state.js';
import { I, ART } from './art.js?v=roze1';

export function demo(render) {
  S.demo = true;
  S.gid = 'demo';
  S.group = { name: 'Zolder · Demo', reviewer_id: S.uid };
  S.members.set(S.uid, { name: 'Jij' });
  S.members.set('helper', { name: 'Sam' });
  ['Bureaulamp', 'Radio', 'Thermosfles', 'Camera', 'Klok'].forEach((name, n) => {
    const id = 'demo' + n;
    S.items.set(id, {
      id,
      by: 'helper',
      photos: [id],
      thumb: id,
      question: '',
      place: name + ' · Doos ' + (n + 1),
      revision: 0,
      createdAt: n,
    });
  });
  S.itemsLoaded = S.membersLoaded = true;
  S.tab = 'swipe';
  render();
}

export function home(esc) {
  const account = `<button id="account" class="iconbtn" aria-label="${S.email ? 'Mijn toegang' : 'E-mailadres koppelen of inloggen'}" title="Mijn toegang">${I.user}</button>`;
  const actions = `<div class="start-actions">
    <button class="btn kraft wide" id="newG">${I.plus} Nieuwe groep</button>
    <button id="demo" class="text-action">Probeer met 5 spullen ${I.arrow}</button>
  </div>`;
  if (!S.mine.length)
    return `<section class="welcome">
    <div class="intro">
      <h1 aria-label="Troep of Top"><svg viewBox="0 0 360 224" aria-hidden="true">
        <text x="0" y="91" textLength="328" lengthAdjust="spacingAndGlyphs">Troep</text>
        <text x="4" y="188" textLength="112" lengthAdjust="spacingAndGlyphs" font-style="italic" font-weight="500">of</text>
        <text x="126" y="188" textLength="229" lengthAdjust="spacingAndGlyphs">Top</text>
      </svg></h1>
      <p>Twijfel je of iets weg mag?<br>Maak een foto en laat de ander beslissen.</p>
    </div>
    <div class="still">${ART.box}</div>
    ${actions}
    <button id="account" class="access">${I.user} ${S.email ? 'Mijn toegang' : 'E-mailadres koppelen of inloggen'}</button>
  </section>`;
  function groupCard({ group_id: id, groups: g }) {
    const t = S.stats.get(id),
      rev = g.reviewer_id === S.uid;
    return `<button class="gitem" data-g="${esc(id)}">
      <span class="cover">${ART.box}</span>
      <span class="summary"><span class="gname">${esc(g.name)}</span>
      <span>${rev ? 'Jij beslist' : 'Jij helpt mee'}</span>
      ${
        t
          ? `<progress max="${t.total || 1}" value="${t.finished}"></progress>
        <span class="counts" title="${t.total - t.finished} open · ${t.keep_n} houden · ${t.toss_n} weg · ${t.gone_n} opgeruimd">${t.finished} van ${t.total} beslist</span>
        ${t.actions ? '<b>' + t.actions + (t.actions === 1 ? ' vraag' : ' vragen') + '</b>' : ''}
        ${t.fresh ? '<b>' + t.fresh + ' nieuw</b>' : ''}`
          : ''
      }
      ${g.created_by === S.uid && g.pending_reviewer ? '<b>Beslisrol aangevraagd</b>' : ''}</span>
      <span class="chevron">${I.back}</span></button>`;
  }
  const archived = S.mine.filter((m) => m.groups.archived);
  return `<section class="mygroups"><div class="mast"><h1>Troep <i>of</i> Top</h1>${account}</div>
    <h2 class="title">Mijn groepen</h2>
    <div class="glist">${S.mine
      .filter((m) => !m.groups.archived)
      .map(groupCard)
      .join('')}</div>
    ${archived.length ? `<details><summary>Archief (${archived.length})</summary><div class="glist">${archived.map(groupCard).join('')}</div></details>` : ''}
    ${actions}</section>`;
}

// Only fetch one private thumbnail per visible group. Never share object URLs between screens.
export function loadCovers(root) {
  const cards = [...root.querySelectorAll('[data-g]')];
  if (!cards.length) return;
  const urls = [];
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const card = entry.target;
      observer.unobserve(card);
      const gid = card.dataset.g;
      S.sb
        .from('items')
        .select('thumb')
        .eq('group_id', gid)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
        .then(async ({ data }) => {
          if (!card.isConnected || !data?.thumb?.startsWith(gid + '/')) return;
          const file = await S.sb.storage.from('photos').download(data.thumb);
          if (file.error || !file.data || !card.isConnected) return;
          const url = URL.createObjectURL(file.data);
          urls.push(url);
          const image = card.querySelector('img');
          image.alt = '';
          image.src = url;
          image.className = 'cover-photo';
        })
        .catch(() => {
          /* keep the crate when offline */
        });
    }
  });
  cards.forEach((card) => observer.observe(card));
  const cleanup = new MutationObserver(() => {
    if (cards[0].isConnected) return;
    cleanup.disconnect();
    observer.disconnect();
    urls.forEach((url) => URL.revokeObjectURL(url));
  });
  cleanup.observe(root, { childList: true });
}
