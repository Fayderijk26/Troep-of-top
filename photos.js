import { S } from './state.js';
export const okPath = (p) =>
  typeof p === 'string' && /^[0-9a-f-]{36}\/[0-9a-z-]{8,60}\.jpg$/.test(p) && p.startsWith(S.gid + '/');
const cache = new Map();
export function clearPhotos() {
  observer.disconnect();
  for (const entry of cache.values()) if (entry.url) URL.revokeObjectURL(entry.url);
  cache.clear();
}
async function loadPhoto(img) {
  const path = img.dataset.photo;
  if (!okPath(path)) return;
  let entry = cache.get(path);
  if (!entry) {
    entry = {};
    cache.set(path, entry);
    entry.promise = S.sb.storage
      .from('photos')
      .download(path)
      .then(({ data, error }) => {
        if (error) throw error;
        if (cache.get(path) === entry) entry.url = URL.createObjectURL(data);
        return entry.url;
      });
  }
  try {
    const url = await entry.promise;
    if (url && img.isConnected && img.dataset.photo === path) img.src = url;
  } catch {
    if (cache.get(path) === entry) cache.delete(path);
    img.alt = 'Foto niet geladen. Tik om opnieuw te proberen.';
    img.onclick = () => loadPhoto(img);
  }
}
const observer = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries)
      if (isIntersecting) {
        observer.unobserve(target);
        loadPhoto(target);
      }
  },
  { rootMargin: '250px' }
);
export function observePhotos() {
  const watch = (root) => {
    if (root.nodeType !== 1) return;
    if (root.matches('img[data-photo]')) observer.observe(root);
    root.querySelectorAll('img[data-photo]').forEach((i) => observer.observe(i));
  };
  new MutationObserver((list) => {
    for (const change of list) {
      change.addedNodes.forEach(watch);
      for (const node of change.removedNodes)
        if (node.nodeType === 1) {
          observer.unobserve(node);
          node.querySelectorAll('img[data-photo]').forEach((i) => observer.unobserve(i));
        }
    }
  }).observe(document.body, { childList: true, subtree: true });
}

export function photoAttr(path) {
  if (S.demo && /^demo[0-4]$/.test(path)) return 'src="demo.svg#' + path + '"';
  return okPath(path) ? 'data-photo="' + path + '"' : '';
}

export function viewer(paths, start = 0) {
  if (!paths.length) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'viewer';
  dialog.innerHTML =
    '<header><button>Sluiten</button><button>−</button><button>+</button></header><div class="zoom"></div><footer><button>Vorige</button><span></span><button>Volgende</button></footer>';
  const [close, minus, plus, prev, next] = dialog.querySelectorAll('button'),
    box = dialog.querySelector('.zoom');
  let i = start,
    scale = 1,
    initial = 0,
    x = null;
  function zoom(value) {
    scale = Math.max(1, Math.min(5, value));
    box.firstElementChild.style.width = box.firstElementChild.style.height = scale * 100 + '%';
  }
  function show(n) {
    i = (n + paths.length) % paths.length;
    box.innerHTML = '<img ' + photoAttr(paths[i]) + ' alt="Voorwerp ' + (i + 1) + '">';
    zoom(1);
    dialog.querySelector('span').textContent = i + 1 + ' / ' + paths.length;
    prev.disabled = next.disabled = paths.length === 1;
  }
  const distance = (e) =>
    Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  box.ontouchstart = (e) => {
    x = e.touches.length === 1 && scale === 1 ? e.touches[0].clientX : null;
    if (e.touches.length === 2) initial = distance(e) / scale;
  };
  box.addEventListener(
    'touchmove',
    (e) => {
      if (e.touches.length === 2 && initial) {
        e.preventDefault();
        zoom(distance(e) / initial);
      }
    },
    { passive: false }
  );
  box.ontouchend = (e) => {
    if (x !== null && Math.abs(e.changedTouches[0].clientX - x) > 60)
      show(i + Math.sign(x - e.changedTouches[0].clientX));
    x = null;
  };
  minus.onclick = () => zoom(scale - 0.5);
  plus.onclick = () => zoom(scale + 0.5);
  prev.onclick = () => show(i - 1);
  next.onclick = () => show(i + 1);
  close.onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  show(i);
  dialog.showModal();
}
