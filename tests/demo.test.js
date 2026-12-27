import test from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../state.js';

// Exercise the real entry point without a browser, external libraries or a live project.
const elements = new Map();
function element() {
  return {
    style: {},
    classList: { toggle() {} },
    querySelector: selector,
    querySelectorAll: () => [],
    setAttribute() {},
    setPointerCapture() {},
    clientWidth: 320,
    naturalWidth: 320,
    append() {},
    remove() {},
  };
}
function selector(key) {
  if (['.scrim', '.scrim,dialog[open]', 'dialog[open]'].includes(key)) return null;
  if (!elements.has(key)) elements.set(key, element());
  return elements.get(key);
}
Object.assign(globalThis, {
  window: {},
  location: { hash: '#demo' },
  innerWidth: 375,
  matchMedia: () => ({ matches: false }),
  document: { querySelector: selector, body: element(), createElement: element },
  IntersectionObserver: class {},
  MutationObserver: class {
    observe() {}
  },
  addEventListener() {},
  scrollTo() {},
});
test('start demo, annuleer veeg, twijfel, herstel en rond af', async () => {
  await import('../app.js');
  const main = selector('#main'),
    card = selector('#topCard');
  assert.match(main.innerHTML, /Nog 5 te gaan/);
  const event = { pointerId: 1, isPrimary: true, button: 0, clientX: 240, clientY: 100 };
  card.onpointerdown(event);
  card.onpointermove({ ...event, clientX: 20 });
  card.onpointercancel(event);
  await new Promise((resolve) => setTimeout(resolve, 260));
  assert.equal(S.undo.length, 0);
  await selector('#bLater').onclick();
  assert.match(main.innerHTML, /Nog 4 te gaan/);
  await selector('#bUndo').onclick();
  assert.match(main.innerHTML, /Nog 5 te gaan/);
  selector('#bKeep').onclick();
  await new Promise((resolve) => setTimeout(resolve, 260));
  assert.equal(S.items.get('demo0').verdict, 'keep');
  for (let i = 0; i < 4; i++) await selector('#bLater').onclick();
  assert.match(main.innerHTML, /Bekijk twijfelgevallen \(4\)/);
  selector('#laterList').onclick();
  assert.match(main.innerHTML, /data-i="demo1"/);
  assert.doesNotMatch(main.innerHTML, /data-i="demo0"/);
});
test('twijfelronde biedt alleen twijfel aan en is terug te draaien', async () => {
  const main = selector('#main');
  selector('#laterSwipe').onclick();
  assert.match(main.innerHTML, /Nog 4 te gaan/);
  assert.match(main.innerHTML, /Twijfelronde: 0 van 4/);
  await selector('#bLater').onclick();
  assert.match(main.innerHTML, /Nog 3 te gaan/);
  assert.equal(S.items.get('demo1').revision, 1);
  selector('#bKeep').onclick();
  await new Promise((resolve) => setTimeout(resolve, 260));
  assert.equal(S.items.get('demo2').verdict, 'keep');
  await selector('#bUndo').onclick();
  assert.equal(S.items.get('demo2').verdict, 'later');
  await selector('#bUndo').onclick();
  assert.match(main.innerHTML, /Nog 4 te gaan/);
  for (let i = 0; i < 4; i++) await selector('#bLater').onclick();
  assert.match(main.innerHTML, /Ronde klaar/);
});
