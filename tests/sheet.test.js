import test from 'node:test';
import assert from 'node:assert/strict';
import { shouldClose } from '../sheet.js';

test('ver slepen of een snelle veeg sluit het vel, een klein tikje niet', () => {
  assert.equal(shouldClose(150, 0), true);
  assert.equal(shouldClose(50, 1), true);
  assert.equal(shouldClose(50, 0.1), false);
  assert.equal(shouldClose(10, 2), false);
});
