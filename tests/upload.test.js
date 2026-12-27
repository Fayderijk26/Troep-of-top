import test from 'node:test';
import assert from 'node:assert/strict';
import { S, resetGroup } from '../state.js';
globalThis.window = {};
globalThis.document = { querySelector: () => null };
const { uploading } = await import('../uploading.js');
const { submitAdd } = uploading({ render: () => {}, notify: () => assert.fail('wrong group') });
test('wisselen tijdens upload ruimt losse bestanden op', async () => {
  resetGroup();
  S.gid = 'A';
  S.group = {};
  S.adding = [{}];
  let finish, removed;
  S.sb = {
    storage: {
      from: () => ({
        upload: () => new Promise((resolve) => (finish = resolve)),
        remove: async (paths) => {
          removed = paths;
        },
      }),
    },
  };
  const pending = submitAdd();
  resetGroup();
  S.gid = 'B';
  finish({});
  await pending;
  assert.ok(removed[0].startsWith('A/'));
  assert.equal(S.items.size, 0);
});
test('wisselen tijdens database-insert toont het resultaat niet bij B', async () => {
  resetGroup();
  S.gid = 'A';
  S.group = {};
  S.adding = [{}];
  S.addQ = 'A?';
  let finish, ready;
  const started = new Promise((resolve) => (ready = resolve));
  S.sb = {
    storage: { from: () => ({ upload: async () => ({}) }) },
    from: () => ({
      insert: (data) => ({
        select: () => ({
          single: () =>
            new Promise((resolve) => {
              finish = () => resolve({ data });
              ready();
            }),
        }),
      }),
    }),
  };
  const pending = submitAdd();
  await started;
  resetGroup();
  S.gid = 'B';
  S.addQ = 'B?';
  finish();
  await pending;
  assert.equal(S.items.size, 0);
  assert.equal(S.addQ, 'B?');
});
test('na toevoegen begint de volgende foto met een lege locatie en vraag', async () => {
  resetGroup();
  S.gid = 'A';
  S.group = {};
  S.adding = [{}];
  S.place = 'Stelling 3';
  S.addQ = 'Nog nodig?';
  let row;
  S.sb = {
    storage: { from: () => ({ upload: async () => ({}) }) },
    from: () => ({
      insert: (data) => ({ select: () => ({ single: async () => ((row = data), { data }) }) }),
    }),
  };
  globalThis.document = {
    querySelector: (q) => (q === '#toast' ? { append() {} } : null),
    createElement: () => ({ remove() {} }),
  };
  await submitAdd();
  assert.equal(row.place, 'Stelling 3');
  assert.equal(S.place, '');
  assert.equal(S.addQ, '');
});
