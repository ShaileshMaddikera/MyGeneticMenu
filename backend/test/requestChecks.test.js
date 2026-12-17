const test = require('node:test');
const assert = require('node:assert/strict');
const { LIMITS, checkAnalysisResult, checkMealItems, checkImage, buildTraitSummary } = require('../lib/requestChecks');

const traits = { Lactose: [{ meaning: 'Likely lactose intolerant ' }], Caffeine: [{ meaning: 'Slow metabolizer' }, { meaning: 'x' }] };

test('accepts a normal analysis result', () => {
  assert.deepEqual(checkAnalysisResult(traits), { ok: true });
});

test('rejects shapes that used to crash with a TypeError', () => {
  for (const bad of [undefined, null, [], {}, 'x', { Lactose: 'not a list' }, { Lactose: [null] }, { Lactose: [{ meaning: 5 }] }]) {
    assert.equal(checkAnalysisResult(bad).ok, false, JSON.stringify(bad));
  }
});

test('caps analysis size', () => {
  const many = Object.fromEntries(Array.from({ length: LIMITS.maxNutrients + 1 }, (_, i) => [`n${i}`, []]));
  assert.equal(checkAnalysisResult(many).ok, false);
  assert.equal(checkAnalysisResult({ a: [{ meaning: 'x'.repeat(LIMITS.maxMeaningLength + 1) }] }).ok, false);
});

test('meal items need names and a sane count', () => {
  assert.deepEqual(checkMealItems([{ name: 'Oats' }]), { ok: true });
  for (const bad of [undefined, [], [{}], [{ name: '  ' }], [{ name: 'x'.repeat(101) }], 'Oats']) {
    assert.equal(checkMealItems(bad).ok, false, JSON.stringify(bad));
  }
  assert.equal(checkMealItems(Array.from({ length: LIMITS.maxMealItems + 1 }, () => ({ name: 'a' }))).ok, false);
});

test('images must be a supported type and size', () => {
  assert.deepEqual(checkImage('abc', 'image/JPEG'), { ok: true });
  assert.equal(checkImage('', 'image/png').ok, false);
  assert.equal(checkImage('abc', 'application/pdf').ok, false);
  assert.equal(checkImage('a'.repeat(LIMITS.maxImageBase64Length + 1), 'image/png').ok, false);
});

test('trait summary is stable whatever order the keys arrive in', () => {
  const reordered = { Caffeine: traits.Caffeine, Lactose: traits.Lactose };
  assert.equal(buildTraitSummary(traits), buildTraitSummary(reordered));
  assert.equal(buildTraitSummary(traits), '- Caffeine: Slow metabolizer, x\n- Lactose: Likely lactose intolerant');
});
