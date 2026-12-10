const { test } = require('node:test');
const assert = require('node:assert/strict');
const { getModelName, getAllowedOrigins, DEFAULT_MODEL, DEFAULT_ORIGINS } = require('../lib/config');

test('model defaults when unset or blank', () => {
  assert.equal(getModelName({}), DEFAULT_MODEL);
  assert.equal(getModelName({ GEMINI_MODEL: '   ' }), DEFAULT_MODEL);
});

test('model can be overridden', () => {
  assert.equal(getModelName({ GEMINI_MODEL: ' gemini-flash-lite-latest ' }), 'gemini-flash-lite-latest');
});

test('CORS defaults to the React dev server only', () => {
  assert.deepEqual(getAllowedOrigins({}), DEFAULT_ORIGINS);
});

test('CORS origins are split, trimmed and lose trailing slashes', () => {
  assert.deepEqual(
    getAllowedOrigins({ CORS_ORIGINS: 'http://localhost:3000/, https://app.example.com ,' }),
    ['http://localhost:3000', 'https://app.example.com'],
  );
});
