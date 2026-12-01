import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hashPassword, verifyPassword } from './password.ts';

test('the stored hash does not contain the plain password', async () => {
  const hash = await hashPassword('correct horse battery');
  assert.equal(hash.includes('correct horse battery'), false);
});

test('the correct password verifies against its hash', async () => {
  const hash = await hashPassword('correct horse battery');
  assert.equal(await verifyPassword('correct horse battery', hash), true);
});

test('a wrong password does not verify', async () => {
  const hash = await hashPassword('correct horse battery');
  assert.equal(await verifyPassword('wrong password', hash), false);
});

test('hashing the same password twice gives different hashes', async () => {
  const first = await hashPassword('correct horse battery');
  const second = await hashPassword('correct horse battery');
  assert.notEqual(first, second);
});

test('a malformed stored hash never verifies', async () => {
  assert.equal(await verifyPassword('anything', 'not-a-real-hash'), false);
  assert.equal(await verifyPassword('anything', ''), false);
});
