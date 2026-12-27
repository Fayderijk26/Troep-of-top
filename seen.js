// Een uitslag telt pas als gezien wanneer de rij echt in beeld is geweest.
// members.seen_v is één tijdstip. Rijen die daarboven al bekeken zijn, onthoudt dit apparaat per voorwerp.
import { S } from './state.js';
import { ls, ms, me } from './ui.js';

const LOOK = 1000;
const keyOf = (gid) => 'tot-seen-' + S.uid + '-' + gid;
let loaded = null,
  marks = {};

function read(gid) {
  try {
    return JSON.parse(ls(keyOf(gid)) || '{}') || {};
  } catch {
    return {};
  }
}
function current() {
  const key = keyOf(S.gid);
  if (loaded !== key) {
    marks = read(S.gid);
    loaded = key;
  }
  return marks;
}

const fresh = (i) =>
  !!i.verdict && !i.gone && i.verdictBy !== S.uid && i.verdictAt > ms(me()?.seen_v);
export const isUnseen = (i) => fresh(i) && current()[i.id] !== i.verdictAt;

// Het tijdstip mag alleen opschuiven tot de eerste uitslag die nog niet bekeken is.
export function seenUntil() {
  let until = null;
  for (const i of [...S.items.values()].filter(fresh).sort((a, b) => a.verdictAt - b.verdictAt)) {
    if (current()[i.id] !== i.verdictAt) break;
    until = i.verdict_at;
  }
  return until;
}

let syncTimer = null;
function sync() {
  clearTimeout(syncTimer);
  if (!seenUntil()) return;
  const epoch = S.epoch;
  syncTimer = setTimeout(async () => {
    if (epoch !== S.epoch || !me()) return;
    const until = seenUntil();
    if (!until) return;
    const { error } = await S.sb
      .from('members')
      .update({ seen_v: until })
      .eq('group_id', S.gid)
      .eq('user_id', S.uid)
      .lt('seen_v', until);
    if (error || epoch !== S.epoch || !me()) return;
    if (ms(until) > ms(me().seen_v)) me().seen_v = until;
    for (const [id, at] of Object.entries(current())) if (at <= ms(until)) delete marks[id];
    ls(keyOf(S.gid), JSON.stringify(marks));
  }, 800);
}

export function markSeen(id) {
  const item = S.items.get(id);
  if (!item || !isUnseen(item)) return false;
  current()[id] = item.verdictAt;
  ls(keyOf(S.gid), JSON.stringify(marks));
  sync();
  return true;
}

let observer = null,
  added = null;
const visible = new Map();
export function unwatchSeen() {
  observer?.disconnect();
  added?.disconnect();
  observer = added = null;
  for (const v of visible.values()) clearTimeout(v.timer);
}
export function watchSeen(root, onSeen) {
  unwatchSeen();
  sync();
  const rows = new Map();
  const covered = () =>
    document.visibilityState !== 'visible' || !!document.querySelector('.scrim,dialog[open]');
  const look = (id, v) => {
    v.timer = setTimeout(
      () => {
        if (visible.get(id) !== v) return;
        if (covered()) {
          v.since = Date.now();
          return look(id, v);
        }
        visible.delete(id);
        if (markSeen(id)) onSeen();
      },
      Math.max(0, LOOK - (Date.now() - v.since))
    );
  };
  const nav = document.querySelector('nav.tabs')?.offsetHeight || 0;
  observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const id = rows.get(e.target),
          shown =
            e.isIntersecting &&
            (e.intersectionRatio >= 0.6 || e.intersectionRect.height >= (e.rootBounds?.height || innerHeight) / 2);
        const v = visible.get(id);
        if (v) clearTimeout(v.timer);
        if (!shown) visible.delete(id);
        else {
          const next = v || { since: Date.now() };
          visible.set(id, next);
          look(id, next);
        }
      }
    },
    // De tabbalk ligt over de onderkant: wat daarachter zit, is niet gezien.
    { rootMargin: `0px 0px -${nav}px 0px`, threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] }
  );
  const collect = () => {
    for (const row of rows.keys()) if (!row.isConnected) rows.delete(row);
    for (const row of root.querySelectorAll('.it')) {
      const id = row.querySelector('[data-i]')?.dataset.i,
        item = S.items.get(id);
      if (rows.has(row) || !item || !isUnseen(item)) continue;
      rows.set(row, id);
      observer.observe(row);
    }
    // Bij opnieuw tekenen loopt de kijktijd door voor rijen die in beeld blijven.
    const here = new Set(rows.values());
    for (const [id, v] of visible)
      if (!here.has(id)) {
        clearTimeout(v.timer);
        visible.delete(id);
      }
  };
  collect();
  // Zoeken en filteren verversen alleen de lijst, zonder het hele scherm opnieuw te tekenen.
  added = new MutationObserver(collect);
  added.observe(root, { childList: true, subtree: true });
}

// De server telt vanaf seen_v. Trek op de startpagina af wat op dit apparaat al bekeken is.
export async function correctFresh(mine, stats) {
  await Promise.all(
    mine.map(async ({ group_id: gid, seen_v }) => {
      const t = stats.get(gid),
        seen = read(gid);
      if (!t?.fresh || !Object.keys(seen).length) return;
      const { data } = await S.sb
        .from('items')
        .select('id,verdict_at')
        .eq('group_id', gid)
        .eq('gone', false)
        .neq('verdict_by', S.uid)
        .gt('verdict_at', seen_v);
      if (data) t.fresh = data.filter((r) => seen[r.id] !== ms(r.verdict_at)).length;
    })
  );
}
