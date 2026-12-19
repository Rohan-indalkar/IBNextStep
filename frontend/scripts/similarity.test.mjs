import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareSolutions } from '../src/pages/trainer/similarity.js';

const code =
  'class Solution { public static int sum(int[] data) { int total=0; for(int i=0;i<data.length;i++){ if(data[i]>0){ total += data[i]; } } return total; } }';
const a = { questionId: 'q', studentId: 'a', language: 'JAVA', createdAt: '2026-01-01', code };
const b = { ...a, studentId: 'b', code: code.replaceAll('total', 'count') + ' // sum' };
test('renamed code is flagged for human review', () => {
  assert.equal(compareSolutions([a, b])[0].percent, 100);
});
test('skip different questions, languages, drafts, short answers and earlier attempts', () => {
  for (const change of [
    { questionId: 'other' },
    { language: 'C' },
    { runOnly: true },
    { code: 'return 1;' },
    { studentId: 'a' },
  ])
    assert.equal(compareSolutions([a, { ...b, ...change }]).length, 0);
  assert.equal(
    compareSolutions([a, b, { ...b, createdAt: '2026-02-01', code: 'return 0;' }]).length,
    0,
  );
});
