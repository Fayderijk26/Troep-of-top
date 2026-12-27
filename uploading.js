import { S, rowToItem, updateItem } from './state.js';
import { I } from './art.js?v=roze1';
import { waLink, $, main, esc, plural, appLink, toast, failMsg, nameOf } from './ui.js';

export function uploading({ render, pushBanner, bindBanner, pushState, notify, createQueue, disk }) {
  /* ---------- Uploader: toevoegen ---------- */
  // Locatie en vraag horen bij deze foto's: een volgende foto begint leeg.
  function clearDraft() {
    S.place = '';
    S.addQ = '';
    S.addMode = 'one';
  }
  // Het veld begint leeg. Je laatste locaties staan eronder om aan te tikken.
  function recentPlaces() {
    const places = new Map();
    for (const i of [...S.items.values()].sort((a, b) => b.createdAt - a.createdAt)) {
      const key = i.place?.trim().toLowerCase();
      if (i.by === S.uid && key && !places.has(key)) places.set(key, i.place.trim());
      if (places.size === 3) break;
    }
    return [...places.values()];
  }
  function renderAdd() {
    const busy = S.busy,
      n = S.adding.length,
      rev = S.group.reviewer_id,
      recent = n ? recentPlaces() : [];
    main.innerHTML = `<h2 class="title upload-title">Foto toevoegen</h2>
  ${n ? '' : '<p class="muted">Maak een foto of kies meerdere foto’s tegelijk.</p>'}
  ${n ? `<div class="prev">${S.adding.map((p, i) => `<div><img src="${p.preview}" alt="Foto ${i + 1}">${busy ? '' : `<button data-rm="${i}" aria-label="Foto ${i + 1} weghalen">${I.x}</button>`}</div>`).join('')}</div>` : ''}
  <div class="drop">
    <label>${I.camera}Camera<input type="file" id="fCam" accept="image/*" capture="environment" ${busy ? 'disabled' : ''}></label>
    <label class="alt">${I.images}Galerij<input type="file" id="fGal" accept="image/*" multiple ${busy ? 'disabled' : ''}></label>
  </div>
  ${
    n
      ? `
  ${
    n > 1
      ? `<label class="f">Deze ${n} foto's zijn…</label><div class="seg" role="group">
    <button type="button" data-m="one" aria-pressed="${S.addMode === 'one'}"><b>Eén ding</b><span class="small muted">Alle foto's van hetzelfde ding</span></button>
    <button type="button" data-m="each" aria-pressed="${S.addMode === 'each'}"><b>${n} losse dingen</b><span class="small muted">Elke foto apart beslissen</span></button></div>`
      : ''
  }
  <div class="field"><label class="f" for="place">Locatie</label>
  <input class="t" id="place" maxlength="100" placeholder="Bijv. Stelling 3" value="${esc(S.place)}"></div>
  ${recent.length ? `<div class="recent" id="recent" role="group" aria-label="Laatst gebruikte locaties" ${S.place || busy ? 'hidden' : ''}><span>Laatst gebruikt</span>${recent.map((p) => `<button type="button" data-place="${esc(p)}">${esc(p)}</button>`).join('')}</div>` : ''}
  ${n === 1 || S.addMode === 'one' ? `<div class="field"><label class="f" for="aQ">Vraag</label><input class="t" id="aQ" maxlength="200" placeholder="Gebruiken we deze nog?" value="${esc(S.addQ)}"></div>` : ''}

  <button class="btn top wide" style="margin-top:16px" id="aGo" ${busy ? 'disabled' : ''}>${busy ? 'Even bewaren…' : S.addMode === 'each' && n > 1 ? n + ' dingen toevoegen' : 'Toevoegen'}</button>
  `
      : ''
  }
  <div id="upq"></div>
  ${
    !n && S.justAdded && rev && rev !== S.uid && pushState() !== 'on'
      ? `<div class="nudge"><p><b>${plural(S.justAdded, 'ding', 'dingen')} toegevoegd.</b> Wil je ${esc(nameOf(rev))} ook een seintje sturen?</p>
  <a class="btn wa" href="${esc(waLink('Er staan ' + plural(S.justAdded, 'nieuw ding', 'nieuwe dingen') + ' voor je klaar in "' + S.group.name + '". Swipen maar: ' + appLink('g-' + S.gid)))}" target="_blank" rel="noopener" id="nudgeA">${I.chat} Seintje via WhatsApp</a></div>`
      : ''
  }
  <p class="note">${n ? 'Locatie en vraag zijn optioneel.' : 'Je kunt meerdere foto’s van één voorwerp toevoegen.'}</p>${pushBanner()}`;
    bindBanner();
    paintQueue();
    ['#fCam', '#fGal'].forEach(
      (s) =>
        ($(s).onchange = (e) => {
          S.justAdded = 0;
          pick(e.target.files);
          e.target.value = '';
        })
    );
    const na = $('#nudgeA');
    if (na)
      na.onclick = () => {
        S.justAdded = 0;
        setTimeout(render, 500);
      };
    main.querySelectorAll('[data-rm]').forEach(
      (b) =>
        (b.onclick = () => {
          S.adding.splice(+b.dataset.rm, 1);
          if (!S.adding.length) clearDraft();
          render();
        })
    );
    main.querySelectorAll('[data-m]').forEach(
      (b) =>
        (b.onclick = () => {
          S.addMode = b.dataset.m;
          render();
        })
    );
    if ($('#place'))
      $('#place').oninput = (e) => {
        S.place = e.target.value;
        if ($('#recent')) $('#recent').hidden = !!S.place;
      };
    main.querySelectorAll('[data-place]').forEach(
      (b) =>
        (b.onclick = () => {
          S.place = b.dataset.place;
          render();
        })
    );
    const q = $('#aQ');
    if (q) q.oninput = () => (S.addQ = q.value);

    const g = $('#aGo');
    if (g) g.onclick = submitAdd;
  }
  async function loadImg(file) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch (e) {
      const url = URL.createObjectURL(file);
      try {
        const img = new Image();
        img.src = url;
        await img.decode();
        return img;
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    }
  }
  function drawScaled(src, max, square) {
    const w = src.width,
      h = src.height;
    let sx = 0,
      sy = 0,
      sw = w,
      sh = h;
    if (square) {
      const m = Math.min(w, h);
      sx = (w - m) / 2;
      sy = (h - m) / 2;
      sw = sh = m;
    }
    const s = Math.min(1, max / Math.max(sw, sh));
    const c = document.createElement('canvas');
    c.width = Math.round(sw * s);
    c.height = Math.round(sh * s);
    c.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c;
  }
  const toBlob = (c, q) => new Promise((r) => c.toBlob(r, 'image/jpeg', q));
  async function pick(files) {
    const epoch = S.epoch;
    const list = [...files].filter(
      (f) => f.type.startsWith('image/') || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name)
    );
    if (!list.length) return;
    S.preparing++;
    if (list.length > 1 && !S.adding.length) S.addMode = 'each';

    toast(list.length > 1 ? list.length + " foto's klaarzetten…" : 'Foto klaarzetten…', 1500);
    for (const f of list) {
      try {
        const img = await loadImg(f);
        const blob = await toBlob(drawScaled(img, 1280), 0.78);
        const tc = drawScaled(img, 200, true);
        const thumb = await toBlob(tc, 0.7);
        const preview = drawScaled(img, 760).toDataURL('image/jpeg', 0.8);
        if (img.close) img.close();
        if (epoch !== S.epoch) return;
        if (blob && thumb) S.adding.push({ blob, thumb, preview });
      } catch (e) {
        toast('Een foto kon niet worden gelezen: ' + f.name);
      }
    }
    if (epoch !== S.epoch) return;
    S.preparing--;
    render();
  }
  async function upload(path, blob) {
    const go = () =>
      S.sb.storage
        .from('photos')
        .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '0', upsert: false });
    let r = await go();
    if (r.error) {
      await new Promise((x) => setTimeout(x, 800 + Math.random() * 800));
      r = await go();
    }
    if (r.error) throw r.error;
    return path;
  }
  async function submitAdd() {
    if (S.preparing) return toast("Wacht even tot alle foto's klaar zijn.");
    if (!S.adding.length || S.busy) return;
    const epoch = S.epoch,
      gid = S.gid,
      place = S.place.trim(),
      batch = S.adding.slice(),
      split = S.addMode === 'each' && batch.length > 1,
      question = split ? '' : S.addQ.trim(),
      at = Date.now();
    S.busy = true;
    render();
    try {
      const list = await Promise.all(
        (split ? batch.map((p) => [p]) : [batch]).map(async (photos, n) => ({
          job: {
            id: crypto.randomUUID(),
            gid,
            place,
            question,
            count: photos.length,
            thumb: await photos[0].thumb.arrayBuffer(),
            at: at + n,
            failed: '',
          },
          buffers: await Promise.all(photos.map((p) => p.blob.arrayBuffer())),
        }))
      );
      const kept = await uploads.add(list);
      // Vraag de browser om de wachtrij niet weg te gooien als de telefoon vol raakt.
      navigator.storage?.persist?.().catch(() => {});
      if (!kept) toast('Bewaren op dit apparaat lukt niet. Houd de app open tot alles is geüpload.', 6000);
      if (epoch !== S.epoch) return;
      S.adding = S.adding.filter((p) => !batch.includes(p));
      if (!S.adding.length) clearDraft();
    } catch (e) {
      toast(failMsg(e));
    }
    if (epoch !== S.epoch) return;
    S.busy = false;
    render();
  }

  /* ---------- Wachtrij ---------- */
  const uploads = createQueue({
    client: () => S.sb,
    explain: failMsg,
    disk,
    onChange: () => {
      paintQueue();
      paintBadge();
    },
    onItem: (row) => {
      if (row.group_id === S.gid) updateItem(rowToItem(row));
    },
    onSent: (gid, count) => {
      notify('new_items', count, false, gid);
      const added = plural(count, 'ding', 'dingen') + ' toegevoegd';
      if (gid !== S.gid || !S.group) return toast(added + '.');
      const rev = S.group.reviewer_id;
      S.justAdded += count;
      toast(
        added +
          (rev
            ? rev === S.uid
              ? '. Je kunt ze nu swipen.'
              : '. ' + nameOf(rev) + ' kan ze nu swipen.'
            : '. Er beslist nog niemand: nodig iemand uit via het poppetjes-icoon.'),
        4500
      );
      render();
    },
  });
  const queued = (gid) => {
    const { open, failed } = uploads.status(gid);
    return open.length + failed.length;
  };
  function paintBadge() {
    const tab = $('nav.tabs [data-tab="add"]');
    if (!tab || !S.gid) return;
    const n = queued(S.gid);
    tab.querySelector('.badge')?.remove();
    if (n) tab.insertAdjacentHTML('beforeend', `<span class="badge">${n > 99 ? '99+' : n}</span>`);
  }
  // Toont in de groep alleen de eigen wachtrij en op de startpagina alles.
  function paintQueue() {
    const box = $('#upq');
    if (!box) return;
    const gid = S.gid,
      { open, failed, waiting, done } = uploads.status(gid);
    box.innerHTML =
      (open.length
        ? `<div class="upq"><b>Nog ${plural(open.length, 'ding', 'dingen')} te uploaden</b>
    <div class="progress"><i style="width:${Math.round(done * 100)}%"></i></div>
    <p class="small muted">${waiting ? 'De verbinding hapert. We proberen het vanzelf opnieuw.' : 'Bezig met uploaden…'} Sluit je de app, dan gaat het verder zodra je hem weer opent.</p>
    ${waiting ? '<button class="btn ghost" id="upNow">Nu proberen</button>' : ''}</div>`
        : '') +
      (failed.length
        ? `<div class="upq"><b>${plural(failed.length, 'ding is', 'dingen zijn')} niet toegevoegd</b>
    <p class="small muted">${esc(failed[0].failed)}</p>
    <div class="row"><button class="btn ghost" id="upRetry">Opnieuw proberen</button><button class="btn ghost" id="upDrop">Weggooien</button></div></div>`
        : '');
    if ($('#upNow')) $('#upNow').onclick = () => uploads.wake();
    if (!failed.length) return;
    $('#upRetry').onclick = () => uploads.retry(gid);
    $('#upDrop').onclick = () => {
      if (confirm(`${plural(failed.length, 'ding', 'dingen')} met de foto's weggooien?`)) uploads.discard(gid);
    };
  }
  return { renderAdd, loadImg, drawScaled, toBlob, upload, submitAdd, uploads, queued, paintQueue };
}
