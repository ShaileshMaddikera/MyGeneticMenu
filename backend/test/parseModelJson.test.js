const { test } = require('node:test');
const assert = require('node:assert/strict');
const { parseModelJson } = require('../lib/parseModelJson');

test('parses plain JSON', () => {
  assert.deepEqual(parseModelJson('{"foodName":"Apple","calories":95}'), { foodName: 'Apple', calories: 95 });
});

test('strips ```json fences', () => {
  assert.deepEqual(parseModelJson('```json\n{"a":1}\n```'), { a: 1 });
});

test('ignores a sentence around the object', () => {
  assert.deepEqual(parseModelJson('Here you go: {"a":{"b":2}} Enjoy!'), { a: { b: 2 } });
});

test('throws when there is no object', () => {
  assert.throws(() => parseModelJson('I could not identify the food.'), SyntaxError);
  assert.throws(() => parseModelJson('[1,2]'), SyntaxError);
  assert.throws(() => parseModelJson(undefined), TypeError);
});
