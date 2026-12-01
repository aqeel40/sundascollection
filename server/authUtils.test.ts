import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSessionToken,
  generatePkcePair,
  hashPassword,
  isValidEmail,
  parseCookieHeader,
  verifyPassword,
  verifySessionToken,
} from './authUtils';

test('hashPassword and verifyPassword use unique salts and verify safely', () => {
  const hash1 = hashPassword('Style2026!');
  const hash2 = hashPassword('Style2026!');
  assert.notEqual(hash1, hash2);
  assert.equal(verifyPassword('Style2026!', hash1), true);
  assert.equal(verifyPassword('WrongPass!', hash1), false);
});

test('createSessionToken and verifySessionToken roundtrip and reject tampering', () => {
  const secret = 'test-signing-secret-32-bytes-minimum';
  const token = createSessionToken({ userId: 'usr_1', email: 'sophia@akcodes.style' }, secret, 3600);
  const decoded = verifySessionToken(token, secret);
  assert.equal(decoded?.userId, 'usr_1');
  assert.equal(decoded?.email, 'sophia@akcodes.style');

  const tampered = token.slice(0, -3) + 'xxx';
  assert.equal(verifySessionToken(tampered, secret), null);
});

test('generatePkcePair produces valid S256 challenge and verifier', () => {
  const { codeVerifier, codeChallenge } = generatePkcePair();
  assert.ok(codeVerifier.length >= 43);
  assert.ok(codeChallenge.length >= 43);
  assert.notEqual(codeVerifier, codeChallenge);
});

test('isValidEmail and parseCookieHeader behave deterministically', () => {
  assert.equal(isValidEmail('sophia@akcodes.style'), true);
  assert.equal(isValidEmail('invalid-email'), false);
  const cookies = parseCookieHeader('ak_session=abc123; theme=ivory');
  assert.equal(cookies.ak_session, 'abc123');
  assert.equal(cookies.theme, 'ivory');
});
