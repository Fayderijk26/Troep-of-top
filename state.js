export const S = {
  mine: [],
  mineLoaded: false,
  name: '',
  uid: null,
  sb: null,
  token: null,
  invite: null,
  epoch: 0,
  chan: null,
  items: new Map(),
  members: new Map(),
  undo: [],
};

export function resetGroup() {
  Object.assign(S, {
    epoch: S.epoch + 1,
    membersLoaded: false,
    gid: null,
    group: null,
    members: new Map(),
    items: new Map(),
    itemsLoaded: false,
    groupMissing: false,
    tab: null,
    filter: 'all',
    undo: [],
    photoIdx: 0,
    pendingComment: '',
    showComment: false,
    curId: null,
    adding: [],
    addMode: 'one',
    addQ: '',
    busy: false,
    justAdded: 0,
    codes: null,
    place: '',
    saving: false,
    preparing: 0,
    demo: false,
    loadId: 0,
  });
}
resetGroup();

export const rowToItem = (r) => ({
  ...r,
  photos: r.photos || [],
  createdAt: Date.parse(r.created_at) || 0,
  verdictAt: Date.parse(r.verdict_at) || 0,
  verdictBy: r.verdict_by,
  changedAt: Date.parse(r.changed_at) || 0,
  goneAt: Date.parse(r.gone_at) || 0,
});

export function updateItem(item) {
  if ((S.items.get(item.id)?.revision ?? -1) <= item.revision) S.items.set(item.id, item);
}

export async function changeItem(item, action, text = '', photo = null) {
  if (S.saving || S.group.archived || (item.gone && action !== 'restore')) return null;
  const epoch = S.epoch;
  S.saving = true;
  try {
    let result;
    if (S.demo) {
      result = {
        ...item,
        revision: item.revision + 1,
        verdict: action === 'undo' ? null : action,
        comment: text,
      };
    } else {
      const { data, error } = await S.sb
        .rpc('item_action', {
          p_item: item.id,
          p_revision: item.revision,
          p_action: action,
          p_text: text,
          p_photo: photo,
        })
        .single();
      if (error) throw error;
      result = rowToItem(data);
    }
    if (epoch !== S.epoch) return null;
    if (action === 'delete') S.items.delete(item.id);
    else updateItem(result);
    return result;
  } finally {
    if (epoch === S.epoch) S.saving = false;
  }
}

export function swipeDirection(dx, dy, width, cancelled = false) {
  if (cancelled || Math.abs(dx) <= width * 0.28 || Math.abs(dx) <= Math.abs(dy)) return 0;
  return Math.sign(dx);
}

export const labels = { keep: 'Houden', toss: 'Mag weg', later: 'Twijfel', info: 'Actie nodig' };
export const queue = (items, retry) =>
  items.filter((i) => !i.gone && (!i.verdict || (retry && i.verdict === 'later')));
