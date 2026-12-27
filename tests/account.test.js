import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { S } from '../state.js';
import { mailError, useCode } from '../account.js';

let calls;
beforeEach(() => {
  calls = [];
  globalThis.localStorage = { getItem: () => null };
  S.uid = 'anoniem';
  S.sb = {
    functions: {
      invoke: async (name, { body }) => {
        calls.push([name, body]);
        return { data: { token_hash: 'hash' } };
      },
    },
    auth: {
      verifyOtp: async (p) => {
        calls.push(['verifyOtp', p]);
        return {};
      },
    },
  };
});
test('koppelcode mag met spaties en kleine letters en logt in met het token', async () => {
  await useCode(' abcd efgh ');
  assert.deepEqual(calls, [
    ['koppelcode', { action: 'use', code: 'ABCDEFGH' }],
    ['verifyOtp', { token_hash: 'hash', type: 'magiclink' }],
  ]);
});
test('te korte code gaat niet naar de server', async () => {
  await assert.rejects(useCode('abc'), /8 tekens/);
  assert.equal(calls.length, 0);
});
test('verlopen code geeft uitleg en wisselt niet van account', async () => {
  S.sb.functions.invoke = async () => ({ error: { context: { status: 404 } } });
  await assert.rejects(useCode('ABCDEFGH'), /verlopen/);
  assert.equal(calls.length, 0);
});
test('mailfouten zeggen wat er aan de hand is', () => {
  assert.match(mailError({ code: 'email_exists', status: 422 }), /al gekoppeld/);
  assert.match(mailError({ code: 'over_email_send_rate_limit', status: 429 }), /uur/);
});
