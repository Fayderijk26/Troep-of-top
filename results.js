import { S, labels, changeItem } from './state.js';
import { ART } from './art.js?v=roze1';
import {
  view,
  byStatus,
  search,
  tools,
  bindTools,
  keepSearchFocus,
  nothingFound,
  clearOut,
  things,
} from './overzicht.js?v=houd1';
import { $, main, esc, plural, toast, failMsg, nameOf, sorted } from './ui.js';
import { isUnseen } from './seen.js';
import { photoAttr } from './photos.js';

export function results({ render, pushBanner, bindBanner, mutate, openItemSheet, details, reloadGroup }) {
  /* ---------- Uploader: uitslag en opgeruimd ---------- */
  function itemRow(i, withGone) {
    const unseen = isUnseen(i);
    const v =
      '<span class="pill ' +
      (i.verdict === 'keep' ? 'k' : i.verdict === 'toss' ? 'd' : 'o') +
      '">' +
      (labels[i.verdict] || 'Wacht op besluit') +
      '</span>';
    return `<div class="it"><button class="pic" data-i="${esc(i.id)}" aria-label="Bekijk foto's"><img ${photoAttr(i.thumb)} alt=""></button>

  <div><div class="v">${v}${i.changedAt && unseen ? '<span class="pill ch">Gewijzigd</span>' : unseen ? '<span class="pill ch">Nieuw</span>' : ''}</div>
  <b>${esc(i.place)}</b>${details(i)}
  ${i.verdict === 'info' && !S.group.archived ? '<button class="btn kraft" data-i="' + esc(i.id) + '">Vraag bekijken</button>' : ''}
  ${i.comment ? `<div class="c"><b>${esc(nameOf(i.verdictBy))} ${i.question ? 'antwoordt' : 'zegt'}:</b>${esc(i.comment)}</div>` : ''}
  <div class="small muted" style="margin-top:4px">Van ${i.by === S.uid ? 'jou' : esc(nameOf(i.by))}</div>
  ${view().picks && i.verdict === 'toss' && !i.gone ? `<label class="gone"><input type="checkbox" data-pick="${esc(i.id)}" ${view().picks.has(i.id) ? 'checked' : ''} ${view().working ? 'disabled' : ''}> Selecteren</label>` : withGone && !S.group.archived && (i.verdict === 'toss' || i.verdict === 'keep' || i.gone) ? `<label class="gone"><input type="checkbox" data-gone="${esc(i.id)}" ${i.gone ? 'checked' : ''}> ${i.verdict === 'keep' ? 'Opgeruimd' : i.gone ? 'Is weg' : 'Is weg, afvinken'}</label>` : ''}</div></div>`;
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
    const v = view(),
      refocus = keepSearchFocus(),
      sections = [
        ['info', 'Actie nodig'],
        ['toss', 'Mag weg'],
        ['keep', 'Houden'],
        ['later', 'Twijfel'],
        ['open', 'Nog open'],
      ];
    if (S.group.archived || !byStatus(all, 'toss').length) v.picks = v.working ? v.picks : null;
    const lijst = () => {
      const found = search(all),
        shown = sections
          .map(([key, title]) => ({
            key,
            title,
            list: byStatus(found, key).sort((a, b) => b.verdictAt - a.verdictAt),
          }))
          .filter((s) => (v.picks ? s.key === 'toss' : s.list.length || s.key === v.status));
      const chips = [['all', 'Alles', found.length], ...shown.map((s) => [s.key, s.title, s.list.length])];
      const visible = shown.filter((s) => s.list.length && (v.picks || v.status === 'all' || s.key === v.status));
      return `${v.picks ? '' : `<div class="filters" role="group" aria-label="Filter op uitslag">${chips.map(([k, l, n]) => `<button data-f="${k}" aria-pressed="${v.status === k}">${l} <b>${n}</b></button>`).join('')}</div>`}
  ${visible.map((s) => `<div class="sect" id="s-${s.key}">${v.picks ? 'Wat is er weg?' : s.title}${s.key === 'toss' && !v.picks && s.list.length > 1 && !S.group.archived ? '<button class="text-action" id="pickOn">Meerdere afvinken</button>' : ''}</div><div class="ilist">${s.list.map((i) => itemRow(i, true)).join('')}</div>`).join('') || nothingFound()}
  ${v.picks ? pickBar(byStatus(found, 'toss')) : ''}`;
    };
    const bind = () => {
      main.querySelectorAll('[data-f]').forEach(
        (b) =>
          (b.onclick = () => {
            v.status = v.status === b.dataset.f ? 'all' : b.dataset.f;
            render();
          })
      );
      bindRows();
      bindPicks(all);
    };
    main.innerHTML =
      `<h2 class="title">Uitslag</h2>${v.picks ? '' : pushBanner()}` +
      (all.length
        ? `${tools(all)}<div id="lijst">${lijst()}</div>`
        : '<p class="muted">Geen openstaande spullen. Bekijk Opgeruimd of voeg een foto toe.</p>');

    bindBanner();
    bind();
    bindTools({
      render,
      update: () => {
        $('#lijst').innerHTML = lijst();
        bind();
      },
    });
    refocus();
  }

  /* ---------- Meerdere tegelijk afvinken ---------- */
  function pickBar(list) {
    const v = view(),
      n = v.picks.size,
      every = list.length > 0 && list.every((i) => v.picks.has(i.id));
    return `<div class="pickbar">${
      v.working
        ? `<p role="status">${esc(v.working)}</p>`
        : `<div class="row"><button class="text-action" id="pickAll" ${list.length ? '' : 'disabled'}>${every ? 'Niets selecteren' : 'Alles selecteren (' + list.length + ')'}</button><button class="text-action" id="pickOff">Annuleren</button></div>
      <button class="btn kraft wide" id="pickGo" ${n ? '' : 'disabled'}>${n ? things(n) + ' opgeruimd' : 'Kies wat er weg is'}</button>`
    }</div>`;
  }
  // Alleen de balk verversen: de foto's en je plek in de lijst blijven staan.
  function refreshBar(all) {
    const bar = $('.pickbar');
    if (!bar) return;
    bar.outerHTML = pickBar(byStatus(search(all), 'toss'));
    bindPicks(all);
  }
  function bindPicks(all) {
    const v = view();
    if ($('#pickOn'))
      $('#pickOn').onclick = () => {
        v.picks = new Set();
        render();
        scrollTo(0, 0);
      };
    if (!v.picks) return;
    // Alleen wat nog in Mag weg staat kan worden afgevinkt.
    const allowed = new Map(byStatus(all, 'toss').map((i) => [i.id, i]));
    if (!v.working) for (const id of v.picks) if (!allowed.has(id)) v.picks.delete(id);
    main.querySelectorAll('[data-pick]').forEach(
      (c) =>
        (c.onchange = () => {
          if (c.checked) v.picks.add(c.dataset.pick);
          else v.picks.delete(c.dataset.pick);
          refreshBar(all);
        })
    );
    if ($('#pickOff'))
      $('#pickOff').onclick = () => {
        v.picks = null;
        render();
      };
    if ($('#pickAll'))
      $('#pickAll').onclick = () => {
        const list = search([...allowed.values()]),
          every = list.every((i) => v.picks.has(i.id));
        for (const i of list) every ? v.picks.delete(i.id) : v.picks.add(i.id);
        main.querySelectorAll('[data-pick]').forEach((c) => (c.checked = v.picks.has(c.dataset.pick)));
        refreshBar(all);
      };
    if ($('#pickGo')) $('#pickGo').onclick = finishPicks;
  }
  async function finishPicks() {
    const v = view();
    if (!v.picks?.size || v.working || S.saving) return;
    const items = [...v.picks].map((id) => S.items.get(id)).filter(Boolean);
    const result = await clearOut(items, changeItem, (n) => {
      v.working = `Bezig met ${n} van ${items.length}…`;
      if (n === 1) render();
      else if ($('.pickbar p')) $('.pickbar p').textContent = v.working;
    });
    v.working = '';
    if (!result) return;
    const { done, failed, error } = result;
    // Wat niet lukte blijft geselecteerd om opnieuw te proberen.
    v.picks = failed ? new Set(items.map((i) => i.id).filter((id) => !S.items.get(id)?.gone)) : null;
    render();
    if (done) toast(things(done) + ' naar Opgeruimd verplaatst');
    if (failed) {
      toast(things(failed) + ' niet gelukt. ' + (error ? failMsg(error) : 'Probeer het nog eens.'), 5000);
      await reloadGroup();
    }
  }
  function renderDone() {
    const gone = sorted()
      .filter((i) => i.gone)
      .sort((a, b) => b.goneAt - a.goneAt);
    const refocus = keepSearchFocus();
    const lijst = () => {
      const found = search(gone);
      return found.length
        ? `<div class="ilist">${found.map((i) => itemRow(i, true)).join('')}</div>`
        : nothingFound();
    };
    main.innerHTML = gone.length
      ? `<div class="sect">${plural(gone.length, 'ding', 'dingen')} opgeruimd</div>${tools(gone)}<div id="lijst">${lijst()}</div><p class="note">Per ongeluk afgevinkt? Haal het vinkje weg, dan staat het weer bij Uitslag.</p>`
      : `<div class="empty">${ART.empty}<h3>Nog niks opgeruimd</h3><p class="muted">Vink bij Uitslag af wat de deur uit is of op zijn plek ligt.</p></div>`;
    bindRows();
    bindTools({
      render,
      update: () => {
        $('#lijst').innerHTML = lijst();
        bindRows();
      },
    });
    refocus();
  }
  return { renderResults, renderDone };
}
