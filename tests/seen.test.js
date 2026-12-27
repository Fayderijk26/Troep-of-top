import test from 'node:test';
import assert from 'node:assert/strict';
import { S, resetGroup } from '../state.js';
const saved = new Map();
globalThis.window = {};
globalThis.document = { querySelector: () => null };
globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) };
const { isUnseen, markSeen, seenUntil } = await import('../seen.js');
const { overlap } = await import('../keyboard.js');

const at = (n) => `2026-12-27T10:00:0${n}.123456+00:00`;
const item = (id, n, more) => ({
  id,
  verdict: 'toss',
  verdictBy: 'papa',
  verdict_at: at(n),
  verdictAt: Date.parse(at(n)),
  ...more,
});
test('alleen bekeken uitslagen zijn gezien; het tijdstip wacht op de oudste ongeziene', () => {
  resetGroup();
  S.uid = 'ik';
  S.gid = 'A';
  S.members.set('ik', { seen_v: at(0) });
  for (const i of [item('a', 1), item('b', 2), item('c', 3), item('eigen', 4, { verdictBy: 'ik' })])
    S.items.set(i.id, i);
  assert.equal(isUnseen(S.items.get('eigen')), false);
  assert.equal(markSeen('b'), true);
  assert.equal(isUnseen(S.items.get('b')), false);
  assert.equal(isUnseen(S.items.get('a')), true);
  assert.equal(seenUntil(), null);
  markSeen('a');
  // Volledige precisie: afgerond op milliseconden blijft de server het als nieuw tellen.
  assert.equal(seenUntil(), at(2));
  assert.equal(isUnseen(S.items.get('c')), true);
  S.items.set('b', item('b', 5));
  assert.equal(isUnseen(S.items.get('b')), true, 'een gewijzigd besluit is weer nieuw');
  resetGroup();
});
test('tekstveld schuift precies boven de tabbalk, maar nooit uit beeld', () => {
  assert.equal(overlap({ top: 400, bottom: 488 }, 503), 0);
  assert.equal(overlap({ top: 450, bottom: 538 }, 503), 47);
  assert.equal(overlap({ top: 60, bottom: 700 }, 300), 48);
});
