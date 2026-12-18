import { S, rowToItem, updateItem } from './state.js';
import { I } from './art.js';
import { waLink, $, main, esc, plural, appLink, toast, ls, failMsg, nameOf } from './ui.js';

export function uploading({ render, pushBanner, bindBanner, pushState, notify }) {
  /* ---------- Uploader: toevoegen ---------- */
  function renderAdd() {
    const busy = S.busy,
      n = S.adding.length,
      rev = S.group.reviewer_id;
    main.innerHTML =
      pushBanner() +
      `<h2 class="title">Spullen toevoegen</h2>
  <p class="muted" style="margin:0 0 16px">Maak een foto, of kies er in één keer een heleboel uit je galerij.</p>
  <div class="drop">
    <label>${I.camera}Foto maken<input type="file" id="fCam" accept="image/*" capture="environment" ${busy ? 'disabled' : ''}></label>
    <label class="alt">${I.images}Uit galerij<input type="file" id="fGal" accept="image/*" multiple ${busy ? 'disabled' : ''}></label>
  </div>
  ${
    n
      ? `<div class="prev">${S.adding.map((p, i) => `<div><img src="${p.preview}" alt="Foto ${i + 1}">${busy ? '' : `<button data-rm="${i}" aria-label="Foto ${i + 1} weghalen">${I.x}</button>`}</div>`).join('')}</div>
  ${
    n > 1
      ? `<label class="f">Deze ${n} foto's zijn…</label><div class="seg" role="group">
    <button type="button" data-m="one" aria-pressed="${S.addMode === 'one'}"><b>Eén ding</b><span class="small muted">Alle foto's van hetzelfde ding</span></button>
    <button type="button" data-m="each" aria-pressed="${S.addMode === 'each'}"><b>${n} losse dingen</b><span class="small muted">Elke foto apart beslissen</span></button></div>`
      : ''
  }
  <label class="f" for="place">Waar ligt dit? (optioneel)</label>
  <input class="t" id="place" maxlength="100" placeholder="Stelling 3, blauwe krat" value="${esc(S.place)}">
  ${n === 1 || S.addMode === 'one' ? `<label class="f" for="aQ">Vraag erbij? (mag leeg)</label><input class="t" id="aQ" maxlength="200" placeholder="Hoort dit bij de compressor?" value="${esc(S.addQ)}">` : ''}

  <button class="btn top wide" style="margin-top:16px" id="aGo" ${busy ? 'disabled' : ''}>${busy ? 'Bezig met uploaden…' : S.addMode === 'each' && n > 1 ? n + ' dingen toevoegen' : 'Toevoegen'}</button>
  ${busy ? `<div class="progress"><i id="prog"></i></div><p class="small muted" id="progT"></p>` : ''}`
      : ''
  }
  ${
    !n && S.justAdded && rev && rev !== S.uid && pushState() !== 'on'
      ? `<div class="nudge"><p><b>${plural(S.justAdded, 'ding', 'dingen')} toegevoegd.</b> Wil je ${esc(nameOf(rev))} ook een seintje sturen?</p>
  <a class="btn wa" href="${esc(waLink('Er staan ' + plural(S.justAdded, 'nieuw ding', 'nieuwe dingen') + ' voor je klaar in "' + S.group.name + '". Swipen maar: ' + appLink('g-' + S.gid)))}" target="_blank" rel="noopener" id="nudgeA">${I.chat} Seintje via WhatsApp</a></div>`
      : ''
  }
  <p class="note">Foto's worden verkleind voordat ze worden opgeslagen, dus uploaden gaat snel, ook met veel tegelijk.</p>`;
    bindBanner();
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
        ls('place-' + S.gid, S.place);
      };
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
        const preview = tc.toDataURL('image/jpeg', 0.7);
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
      place = S.place.trim(),
      reviewer = S.group.reviewer_id;
    S.busy = true;
    render();
    const gid = S.gid,
      batch = S.adding.slice(),
      q = S.addQ.trim();
    const groups = S.addMode === 'each' && batch.length > 1 ? batch.map((p) => [p]) : [batch];
    let done = 0,
      ok = 0;
    const prog = () => {
      const p = $('#prog'),
        t = $('#progT');
      if (p) p.style.width = (done / batch.length) * 100 + '%';
      if (t) t.textContent = done + ' van ' + batch.length + " foto's geüpload";
    };
    prog();
    for (const g of groups) {
      if (epoch !== S.epoch) return;
      const id = crypto.randomUUID(),
        paths = [],
        files = [];
      try {
        const put = async (path, blob) => {
          if (epoch !== S.epoch) throw Error('gewisseld');
          files.push(path);
          return upload(path, blob);
        };

        for (let k = 0; k < g.length; k++) {
          paths.push(await put(`${gid}/${id}-${k}.jpg`, g[k].blob));
          done++;
          prog();
        }
        const thumb = await put(`${gid}/${id}-t.jpg`, g[0].thumb);
        if (epoch !== S.epoch) throw Error('gewisseld');
        const { data, error } = await S.sb
          .from('items')
          .insert({ id, group_id: gid, photos: paths, thumb, place, question: groups.length === 1 ? q : '' })
          .select()
          .single();
        if (error) throw error;
        if (epoch !== S.epoch) return;
        updateItem(rowToItem(data));

        ok++;
        const i = S.adding.indexOf(g[0]);
        if (i > -1) S.adding.splice(i, g.length);
      } catch (e) {
        if (files.length) await S.sb.storage.from('photos').remove(files);
        if (epoch !== S.epoch) return;
        toast(failMsg(e));
        break;
      }
    }
    S.busy = false;
    if (!S.adding.length) {
      S.addQ = '';
      S.addMode = 'one';
    }
    if (ok) {
      S.justAdded += ok;
      const rev = reviewer;
      toast(
        plural(ok, 'ding', 'dingen') +
          ' toegevoegd. ' +
          (rev
            ? nameOf(rev) + ' kan ze nu swipen.'
            : 'Er beslist nog niemand: nodig iemand uit via het poppetjes-icoon.'),
        4500
      );
      if (rev && rev !== S.uid) notify('new_items', ok);
    }
    render();
  }
  return { renderAdd, loadImg, drawScaled, toBlob, upload, submitAdd };
}
