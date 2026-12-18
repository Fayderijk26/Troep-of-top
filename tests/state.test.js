import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S, resetGroup, changeItem, queue, swipeDirection, updateItem } from '../state.js';
import { demo, home } from '../home.js';

const item = { id: 'a', revision: 4, verdict: 'toss' };
beforeEach(() => {
  resetGroup();
  S.group = { name: 'Zolder' };
  S.gid = 'one';
  S.items.set('a', item);
  S.sb = null;
});
test('afgebroken veeg, korte veeg en scroll beslissen nooit', () => {
  assert.equal(swipeDirection(-210, 10, 320, true), 0);
  assert.equal(swipeDirection(-40, 0, 320), 0);
  assert.equal(swipeDirection(-120, 190, 320), 0);
  assert.equal(swipeDirection(-160, 10, 320), -1);
  assert.equal(swipeDirection(160, 10, 320), 1);
});
test('uiting van twijfel en informatievragen verdwijnen uit normale wachtrij', () => {
  const items = [{}, item, { gone: true }, { verdict: 'info' }, { verdict: 'later' }];
  assert.deepEqual(queue(items, false), [{}]);
  assert.deepEqual(queue(items, true), [{}, items[4]]);
});
test('mislukte undo laat besluit staan en geeft schrijfslot vrij', async () => {
  S.sb = { rpc: () => ({ single: async () => ({ error: new Error('offline') }) }) };
  await assert.rejects(changeItem(item, 'undo'), /offline/);
  assert.equal(S.items.get('a'), item);
  assert.equal(S.saving, false);
});
test('alleen bevestigde wijzigingen worden zichtbaar, tweede klik wordt genegeerd', async () => {
  let finish;
  S.sb = {
    rpc: (rpc, p) => {
      assert.equal(rpc, 'item_action');
      assert.equal(p.p_revision, 4);
      return { single: () => new Promise((resolve) => (finish = resolve)) };
    },
  };
  const operation = changeItem(item, 'keep');
  assert.equal(await changeItem(item, 'later'), null);
  assert.equal(S.items.get('a').verdict, 'toss');
  finish({ data: { ...item, revision: 5, verdict: 'keep' } });
  await operation;
  updateItem(item);
  assert.equal(S.items.get('a').verdict, 'keep');
});
test('laat antwoord van A raakt ook bij terugkeer naar A geen nieuwe sessie', async () => {
  let finish;
  S.sb = { rpc: () => ({ single: () => new Promise((resolve) => (finish = resolve)) }) };
  S.addQ = 'Geheim';
  S.adding = [{}];
  S.place = 'Doos 3';
  const operation = changeItem(item, 'gone');
  resetGroup();
  S.gid = 'one';
  S.saving = true;
  finish({ data: item });
  assert.equal(await operation, null);
  assert.equal(S.items.size, 0);
  assert.equal(S.saving, true);
  assert.equal(S.addQ, '');
  assert.equal(S.place, '');
  assert.equal(S.adding.length, 0);
});
test('opgeruimd of gearchiveerd blokkeert nieuwe beslissing', async () => {
  assert.equal(await changeItem({ ...item, gone: true }, 'keep'), null);
  S.group.archived = true;
  assert.equal(await changeItem(item, 'undo'), null);
});
test('demo zonder database, inclusief twijfel en undo', async () => {
  resetGroup();
  demo(() => {});
  assert.equal(S.items.size, 5);
  const a = await changeItem(S.items.get('demo0'), 'later');
  assert.equal(queue([...S.items.values()], false).length, 4);
  await changeItem(a, 'undo');
  assert.equal(queue([...S.items.values()], false).length, 5);
});
test('compacte homepage toont actuele voortgang en archief', () => {
  S.mine = [{ group_id: 'one', groups: { name: 'Zolder', archived: true } }];
  S.stats = new Map([['one', { finished: 2, total: 5, actions: 1, keep_n: 1, toss_n: 1, gone_n: 0 }]]);
  const html = home(String);
  assert.match(html, /2 van 5 beslist/);
  assert.match(html, /Archief/);
});
