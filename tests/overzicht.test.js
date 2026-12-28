import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S, resetGroup } from '../state.js';
globalThis.window = {};
globalThis.document = { querySelector: () => null, activeElement: null };
const { view, search, counts, byStatus, statusPanel, tools, startRetry, retryQueue, clearOut } = await import(
  '../overzicht.js'
);

const items = [
  { id: 'a', by: 'fay', place: 'Stelling 3', comment: '' },
  { id: 'b', by: 'fay', place: 'stelling 3 ', comment: 'Kabel bewaren', verdict: 'keep' },
  { id: 'c', by: 'sam', place: 'Café', comment: '', verdict: 'toss' },
  { id: 'd', by: 'sam', place: '', comment: 'Mag naar de stort', verdict: 'toss', gone: true },
  { id: 'e', by: 'sam', place: 'Doos 10', comment: '', verdict: 'later' },
  { id: 'f', by: 'sam', place: 'Doos 2', comment: '', verdict: 'info', request: 'Werkt hij nog?' },
];
const ids = (list) => list.map((i) => i.id).join('');
beforeEach(() => {
  resetGroup();
  S.members = new Map([
    ['fay', { name: 'Fay' }],
    ['sam', { name: 'Sam <b>' }],
  ]);
});
test('zoekt op locatie, opmerking en vraag, zonder hoofdletters en accenten', () => {
  const find = (q) => ids(search(items, { ...view(), q }));
  assert.equal(find('STELLING'), 'ab');
  assert.equal(find('cafe'), 'c');
  assert.equal(find('stelling kabel'), 'b');
  assert.equal(find('werkt'), 'f');
  assert.equal(find('  '), 'abcdef');
  assert.equal(find('bank'), '');
});
test('filtert op persoon en locatie samen, ook zonder locatie', () => {
  Object.assign(view(), { place: 'stelling 3' });
  assert.equal(ids(search(items)), 'ab');
  Object.assign(view(), { by: 'sam' });
  assert.equal(ids(search(items)), '');
  Object.assign(view(), { place: '-' });
  assert.equal(ids(search(items)), 'd');
});
test('aantallen tellen op tot het totaal en opgeruimd hoort bij mag weg', () => {
  const n = counts(items);
  assert.equal(n.open + n.keep + n.toss + n.later + n.info, n.total);
  assert.deepEqual([n.toss, n.gone, n.judged], [2, 1, 5]);
  assert.equal(ids(byStatus(items, 'toss')), 'cd');
  assert.equal(ids(byStatus(items, 'gone')), 'd');
  assert.match(statusPanel(items, 'all'), /5 van 6 beoordeeld/);
});
test('opgeruimd bij houden telt apart en laat mag weg ongemoeid', () => {
  const list = [...items, { id: 'g', by: 'fay', place: 'Kast 1', comment: 'Kast 1', verdict: 'keep', gone: true }];
  const n = counts(list);
  assert.deepEqual([n.keep, n.toss, n.gone, n.keepGone], [2, 2, 2, 1]);
  assert.equal(ids(byStatus(list, 'keep')), 'bg');
  const html = statusPanel(list, 'all');
  assert.match(html, /nog 1 op te ruimen/);
  assert.match(html, /1 weg, 1 houden/);
  assert.match(html, /<small>1 opgeruimd/);
});
test('keuzelijst voegt gelijke locaties samen, sorteert op nummer en is veilig', () => {
  const html = tools(items);
  assert.equal(html.match(/Stelling 3/g).length, 1);
  assert.ok(html.indexOf('Doos 2') < html.indexOf('Doos 10'));
  assert.ok(html.indexOf('Stelling 3') < html.indexOf('Zonder locatie'));
  assert.match(html, /Sam &lt;b&gt;/);
});
test('een andere groep begint zonder filters', () => {
  view().q = 'doos';
  resetGroup();
  assert.equal(view().q, '');
});
test('twijfelronde bevat alleen de twijfelgevallen van het begin en sluit vanzelf', () => {
  startRetry(items);
  assert.equal(ids(retryQueue([...items, { id: 'z', verdict: 'later' }])), 'e');
  view().retry.ids.delete('e');
  assert.equal(retryQueue(items).length, 0);
  assert.equal(view().retry, null);
});
test('afvinken gaat door na een gewijzigd voorwerp en stopt zonder verbinding', async () => {
  const seen = [];
  const run = (fail) =>
    clearOut(
      items.slice(0, 3),
      async (i) => {
        seen.push(i.id);
        if (i.id === 'b') throw Error(fail);
        return i;
      },
      () => {}
    );
  let r = await run('verouderd');
  assert.deepEqual([r.done, r.failed, seen.join('')], [2, 1, 'abc']);
  seen.length = 0;
  r = await run('Failed to fetch');
  assert.deepEqual([r.done, r.failed, seen.join('')], [1, 2, 'ab']);
});
test('van groep wisselen stopt het afvinken', async () => {
  const r = await clearOut(items, async () => (resetGroup(), null), () => {});
  assert.equal(r, null);
});
