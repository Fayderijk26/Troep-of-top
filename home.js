import { S } from './state.js';
import { I, ART } from './art.js';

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
  function groupCard({ group_id: id, groups: g }) {
    const t = S.stats.get(id),
      rev = g.reviewer_id === S.uid;
    return `<button class="gitem" data-g="${esc(id)}">${rev ? I.cards : I.camera}<div style="flex:1">
      <span class="gname">${esc(g.name)}</span>
      <span class="small">${rev ? 'Jij beslist' : 'Jij helpt mee'} · ${t ? t.finished + ' van ' + t.total + ' beslist' : ''}</span>
      ${
        t
          ? `<progress max="${t.total || 1}" value="${t.finished}"></progress>
      <span class="small muted">${t.total - t.finished} open · ${t.keep_n} houden · ${t.toss_n} weg · ${t.gone_n} opgeruimd</span>
      ${t.actions ? '<b>' + t.actions + ' vragen</b>' : ''} ${t.fresh ? '<b>' + t.fresh + ' nieuw</b>' : ''}`
          : ''
      }
      ${g.created_by === S.uid && g.pending_reviewer ? '<b>Beslisrol aangevraagd</b>' : ''}
    </div></button>`;
  }
  const archived = S.mine.filter((m) => m.groups.archived);
  return (
    (S.mine.length
      ? '<h2 class="sect">Jouw groepen</h2><div class="glist">' +
        S.mine
          .filter((m) => !m.groups.archived)
          .map(groupCard)
          .join('') +
        '</div>'
      : `<section class="hero">${ART.box}<h2>Samen opruimen, ook als je niet samen bent.</h2><p>Maak foto's en laat iemand anders beslissen wat blijft. Swipe naar rechts om te houden en naar links voor weg.</p><p class="small muted">Uitgenodigd? Open de link van je groep.</p></section>`) +
    `<div class="stack"><button class="btn kraft" id="newG">${I.plus} Nieuwe groep</button>
    <button class="btn ghost" id="demo">Probeer met 5 spullen</button>
    <button class="btn ghost" id="account">${S.email ? 'Mijn toegang' : 'E-mailadres koppelen of inloggen'}</button>
    ${archived.length ? '<details><summary>Archief (' + archived.length + ')</summary><div class="glist">' + archived.map(groupCard).join('') + '</div></details>' : ''}</div>`
  );
}
