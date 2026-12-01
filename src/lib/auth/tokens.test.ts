import assert from 'node:assert/strict';
import { test } from 'node:test';
import { passwordFingerprint, signToken, verifyToken } from './tokens.ts';

const SECRET = 'unit-test-secret-that-is-long-enough-123456';
const NOW = new Date('2026-12-01T10:00:00.000Z');

test('a signed token verifies and returns its payload', () => {
  const token = signToken({ typ: 'session', sub: 'user-1' }, SECRET, 60, NOW);
  const payload = verifyToken(token, SECRET, NOW);

  assert.equal(payload?.typ, 'session');
  assert.equal(payload?.sub, 'user-1');
});

test('a token signed with another secret is rejected', () => {
  const token = signToken({ typ: 'session', sub: 'user-1' }, SECRET, 60, NOW);
  assert.equal(verifyToken(token, 'another-secret-that-is-long-enough-654321', NOW), null);
});

test('a token whose payload was changed is rejected', () => {
  const token = signToken({ typ: 'session', sub: 'user-1' }, SECRET, 60, NOW);
  const [, signature] = token.split('.');
  const forgedPayload = Buffer.from(
    JSON.stringify({ typ: 'session', sub: 'user-2', exp: 9999999999 }),
  ).toString('base64url');

  assert.equal(verifyToken(`${forgedPayload}.${signature}`, SECRET, NOW), null);
});

test('a token is rejected once it has expired', () => {
  const token = signToken({ typ: 'reset', sub: 'user-1' }, SECRET, 60, NOW);
  const later = new Date(NOW.getTime() + 61 * 1000);

  assert.equal(verifyToken(token, SECRET, later), null);
});

test('a token is still accepted just before it expires', () => {
  const token = signToken({ typ: 'reset', sub: 'user-1' }, SECRET, 60, NOW);
  const later = new Date(NOW.getTime() + 59 * 1000);

  assert.equal(verifyToken(token, SECRET, later)?.sub, 'user-1');
});

test('malformed tokens are rejected', () => {
  assert.equal(verifyToken('', SECRET, NOW), null);
  assert.equal(verifyToken('only-one-part', SECRET, NOW), null);
  assert.equal(verifyToken('a.b.c', SECRET, NOW), null);
  assert.equal(verifyToken('!!!.???', SECRET, NOW), null);
});

test('the password fingerprint changes when the password hash changes', () => {
  const before = passwordFingerprint('hash-one', SECRET);
  const after = passwordFingerprint('hash-two', SECRET);

  assert.notEqual(before, after);
  assert.equal(before, passwordFingerprint('hash-one', SECRET));
});

test('the password fingerprint does not reveal the password hash', () => {
  assert.equal(passwordFingerprint('hash-one', SECRET).includes('hash-one'), false);
});
