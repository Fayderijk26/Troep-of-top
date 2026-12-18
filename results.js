import { S, labels } from './state.js';
import { ART } from './art.js?v=roze1';
import { $, main, esc, ms, plural, toast, me, nameOf, sorted } from './ui.js';
import { photoAttr } from './photos.js';

export function results({ render, pushBanner, bindBanner, mutate, openItemSheet, details }) {
  /* ---------- Uploader: uitslag en opgeruimd ---------- */
  function itemRow(i, withGone) {
    const unseen = i.verdictAt > ms((me() || {}).seen_v) && i.verdictBy !== S.uid;
    const v =
      '<span class="pill ' +
      (i.verdict === 'keep' ? 'k' : i.verdict === 'toss' ? 'd' : 'o') +
      '">' +
      (labels[i.verdict] || 'Wacht op besluit') +
      '</span>';
    return `<div class="it"><button class="pic" data-i="${esc(i.id)}" aria-label="Bekijk foto's"><img ${photoAttr(i.thumb)} alt=""></button>

  <div><div class="v">${v}${i.changedAt && unseen ? '<span class="pill ch">Gewijzigd</span>' : unseen && i.verdict ? '<span class="pill ch">Nieuw</span>' : ''}</div>
  <b>${esc(i.place)}</b>${details(i)}
  ${i.verdict === 'info' && !S.group.archived ? '<button class="btn kraft" data-i="' + esc(i.id) + '">Vraag bekijken</button>' : ''}
  ${i.comment ? `<div class="c"><b>${esc(nameOf(i.verdictBy))} ${i.question ? 'antwoordt' : 'zegt'}:</b>${esc(i.comment)}</div>` : ''}
  <div class="small muted" style="margin-top:4px">Van ${i.by === S.uid ? 'jou' : esc(nameOf(i.by))}</div>
  ${withGone && !S.group.archived && (i.verdict === 'toss' || i.gone) ? `<label class="gone"><input type="checkbox" data-gone="${esc(i.id)}" ${i.gone ? 'checked' : ''}> ${i.gone ? 'Is weg' : 'Is weg, afvinken'}</label>` : ''}</div></div>`;
  }
  function bindRows() {
    main.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => openItemSheet(b.dataset.i)));
    main.querySelectorAll('[data-gone]').forEach(
      (c) =>
        (c.onchange = async () => {
          const id = c.dataset.gone,
            it = S.items.get(id);
          if (!it) return;
          const on = c.checked;
          c.checked = !on;
          if (await mutate(it, on ? 'gone' : 'restore')) {
            render();
            toast(on ? 'Naar Opgeruimd verplaatst' : 'Terug bij Uitslag');
          }
        })
    );
  }
  function renderResults() {
    const all = sorted()
      .filter((i) => !i.gone)
      .reverse();
    if (!S.itemsLoaded) {
      main.innerHTML = '<div class="spin"></div>';
      return;
    }
    const sections = [
      ['info', 'Actie nodig'],
      ['toss', 'Mag weg'],
      ['keep', 'Houden'],
      ['later', 'Twijfel'],
      [null, 'Nog open'],
    ]
      .map(([key, title]) => ({
        key,
        title,
        list: all.filter((i) => i.verdict === key).sort((a, b) => b.verdictAt - a.verdictAt),
      }))
      .filter((s) => s.list.length);
    main.innerHTML =
      '<h2 class="title">Uitslag</h2>' + pushBanner() +
      (all.length
        ? `<div class="filters">${sections.map((s) => `<button data-j="s-${s.key}">${s.title} ${s.list.length}</button>`).join('')}</div>
  ${sections.map((s) => `<div class="sect" id="s-${s.key}">${s.title}</div><div class="ilist">${s.list.map((i) => itemRow(i, true)).join('')}</div>`).join('')}`
        : '<p class="muted">Geen openstaande spullen. Bekijk Opgeruimd of voeg een foto toe.</p>');

    bindBanner();
    main
      .querySelectorAll('[data-j]')
      .forEach(
        (b) =>
          (b.onclick = () => document.getElementById(b.dataset.j)?.scrollIntoView({ behavior: 'smooth' }))
      );
    bindRows();
  }
  function renderDone() {
    const gone = sorted()
      .filter((i) => i.gone)
      .sort((a, b) => b.goneAt - a.goneAt);
    main.innerHTML = gone.length
      ? `<div class="sect">${plural(gone.length, 'ding', 'dingen')} opgeruimd</div><div class="ilist">${gone.map((i) => itemRow(i, true)).join('')}</div><p class="note">Per ongeluk afgevinkt? Haal het vinkje weg, dan staat het weer bij Uitslag.</p>`
      : `<div class="empty">${ART.empty}<h3>Nog niks opgeruimd</h3><p class="muted">Vink bij Uitslag "is weg" aan zodra iets echt de deur uit is.</p></div>`;
    bindRows();
  }
  return { renderResults, renderDone };
}
