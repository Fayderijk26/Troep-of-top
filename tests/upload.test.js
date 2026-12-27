import test from 'node:test';
import assert from 'node:assert/strict';
import { S, resetGroup } from '../state.js';
globalThis.window = {};
globalThis.document = {
  querySelector: (q) => (q === '#toast' ? { append() {} } : null),
  createElement: () => ({ remove() {} }),
};
const { uploading } = await import('../uploading.js');
const { createQueue, memoryStore, isRefused } = await import('../queue.js');

const photo = () => ({ blob: new Blob(['groot']), thumb: new Blob(['klein']) });
const until = async (ok) => {
  for (let i = 0; i < 200 && !ok(); i++) await new Promise((r) => setTimeout(r, 5));
  assert.ok(ok(), 'gebeurde niet op tijd');
};
// Nagebootste server: onthoudt bestanden en rijen en kan per aanroep weigeren.
function server({ onUpload = () => null, onInsert = () => null } = {}) {
  const files = [],
    rows = [];
  return {
    files,
    rows,
    storage: {
      from: () => ({
        upload: async (path) => {
          const error = onUpload(path, files);
          if (!error) files.push(path);
          return { error };
        },
        remove: async () => ({}),
      }),
    },
    from: () => ({
      insert: (row) => ({
        select: () => ({
          single: async () => {
            const error = await onInsert(row, rows);
            if (!error) rows.push(row);
            return { data: error ? null : row, error };
          },
        }),
      }),
      select: () => ({
        eq: (_, id) => ({ maybeSingle: async () => ({ data: rows.find((r) => r.id === id) || null }) }),
      }),
    }),
  };
}
const queueWith = (sb, disk, sent = []) =>
  createQueue({
    client: () => sb,
    explain: (e) => e.message,
    disk,
    wait: 10,
    onChange() {},
    onItem() {},
    onSent: (gid, count) => sent.push([gid, count]),
  });
const job = (id, count = 1, gid = 'A') => ({
  job: { id, gid, place: '', question: '', count, thumb: new ArrayBuffer(1), at: 1, failed: '' },
  buffers: Array.from({ length: count }, () => new ArrayBuffer(2)),
});
const offline = () => new TypeError('Failed to fetch');

test('wisselen van groep: de upload gaat door voor A en raakt B niet', async () => {
  resetGroup();
  const notes = [];
  const { submitAdd } = uploading({
    render() {},
    createQueue,
    disk: memoryStore(),
    notify: (kind, count, _, gid) => notes.push([kind, count, gid]),
  });
  S.gid = 'A';
  S.group = {};
  S.adding = [photo()];
  S.addQ = 'A?';
  const sb = (S.sb = server());
  const pending = submitAdd();
  resetGroup();
  S.gid = 'B';
  S.addQ = 'B?';
  await pending;
  await until(() => notes.length);
  assert.equal(sb.rows[0].group_id, 'A');
  assert.equal(sb.rows[0].question, 'A?');
  assert.ok(sb.files.every((path) => path.startsWith('A/')));
  assert.deepEqual(notes, [['new_items', 1, 'A']]);
  assert.equal(S.items.size, 0);
  assert.equal(S.addQ, 'B?');
});
test('na toevoegen begint de volgende foto met een lege locatie en vraag', async () => {
  resetGroup();
  const { submitAdd } = uploading({ render() {}, createQueue, disk: memoryStore(), notify() {} });
  S.gid = 'A';
  S.group = {};
  S.adding = [photo()];
  S.place = 'Stelling 3';
  S.addQ = 'Nog nodig?';
  const sb = (S.sb = server());
  await submitAdd();
  assert.equal(S.place, '');
  assert.equal(S.addQ, '');
  assert.equal(S.adding.length, 0);
  await until(() => sb.rows.length);
  assert.equal(sb.rows[0].place, 'Stelling 3');
});
test('na een herstart gaat de wachtrij verder zonder foto’s dubbel te sturen', async () => {
  const disk = memoryStore();
  const broken = server({ onUpload: (_, files) => (files.length >= 1 ? offline() : null) });
  const first = queueWith(broken, disk);
  await first.add([job('een', 2), job('twee')]);
  await until(() => first.status().waiting);
  assert.deepEqual(broken.files, ['A/een-0.jpg']);
  broken.storage.from = () => ({ upload: async () => ({ error: offline() }) });

  const online = server(),
    sent = [];
  await queueWith(online, disk, sent).run();
  assert.deepEqual(online.files, ['A/een-1.jpg', 'A/een-t.jpg', 'A/twee-0.jpg', 'A/twee-t.jpg']);
  assert.deepEqual(online.rows.map((r) => r.id), ['een', 'twee']);
  assert.deepEqual(online.rows[0].photos, ['A/een-0.jpg', 'A/een-1.jpg']);
  assert.deepEqual(sent, [['A', 2]]);
  assert.equal((await disk.all()).length, 0);
});
test('verloren antwoord geeft geen dubbel voorwerp', async () => {
  let lost = true;
  const sb = server({
    onInsert: (row, rows) => {
      if (rows.some((r) => r.id === row.id)) return { code: '23505', message: 'duplicate key' };
      if (!lost) return null;
      lost = false;
      rows.push(row);
      return offline();
    },
    onUpload: (path, files) => (files.includes(path) ? { status: 400, message: 'The resource already exists' } : null),
  });
  const queue = queueWith(sb, memoryStore());
  await queue.add([job('een')]);
  await until(() => !queue.status().open.length);
  assert.equal(sb.rows.length, 1);
  assert.equal(queue.status().failed.length, 0);
});
test('een geweigerde upload blokkeert de rest niet en blijft bewaard', async () => {
  let refuse = true;
  const sb = server({
    onUpload: (path) =>
      refuse && path.startsWith('dicht/')
        ? { status: 400, message: 'new row violates row-level security policy' }
        : null,
  });
  const queue = queueWith(sb, memoryStore());
  await queue.add([job('een', 1, 'dicht'), job('twee')]);
  await until(() => sb.rows.length === 1 && queue.status().failed.length === 1);
  assert.equal(sb.rows[0].id, 'twee');
  refuse = false;
  await queue.retry();
  await until(() => sb.rows.length === 2);
  assert.equal(queue.status().failed.length, 0);
});
test('werkt de opslag niet, dan wordt er toch geüpload', async () => {
  const fail = async () => {
    throw new Error('geen ruimte');
  };
  const sb = server();
  const queue = queueWith(sb, { all: fail, add: fail });
  assert.equal(await queue.add([job('een')]), false);
  await until(() => sb.rows.length === 1);
});
test('alleen een duidelijke weigering is definitief', () => {
  assert.equal(isRefused(offline()), false);
  assert.equal(isRefused({ code: '', message: 'TypeError: Load failed' }), false);
  assert.equal(isRefused({ status: 503, message: 'x' }), false);
  assert.equal(isRefused({ status: 400, message: 'jwt expired' }), false);
  assert.equal(isRefused({ code: 'PGRST301', message: 'JWT expired' }), false);
  assert.equal(isRefused({ code: '42501', message: 'new row violates row-level security policy' }), true);
  assert.equal(isRefused({ status: 413, message: 'The object exceeded the maximum allowed size' }), true);
});
