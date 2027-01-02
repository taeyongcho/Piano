import test from 'node:test';
import assert from 'node:assert/strict';
import { barAt, worstPassage } from '../src/trouble.js';

test('시각을 마디 번호로 바꾼다 — 마디 첫 박은 그 마디에 속한다', () => {
  const bar = 4 * (60 / 88);
  for (let i = 0; i < 50; i++) assert.equal(barAt(i * bar, bar), i);
  assert.equal(barAt(bar * 2.99, bar), 2);
  assert.equal(barAt(0, bar), 0);
});

test('가장 많이 틀린 마디와 이어진 이웃을 묶는다', () => {
  assert.equal(worstPassage(new Map()), null);
  assert.deepEqual(worstPassage(new Map([[3, 2]])), { first: 3, last: 3, count: 2 });
  assert.deepEqual(worstPassage(new Map([[0, 1], [4, 3], [5, 1], [7, 2]])), { first: 4, last: 5, count: 4 });
});

test('한 번에 네 마디를 넘기지 않는다', () => {
  const all = new Map(Array.from({ length: 12 }, (_, i) => [i, i === 6 ? 5 : 1]));
  const { first, last } = worstPassage(all);
  assert.equal(last - first + 1, 4);
  assert.ok(first <= 6 && last >= 6);
});
