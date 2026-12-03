import test from 'node:test';
import assert from 'node:assert/strict';

import { LESSONS, TYPING_OCTAVE, RANGE, lessonRange } from '../src/modes/basics.js';
import { typingKeyHints } from '../src/keymap.js';
import { isBlackKey } from '../src/theory.js';
import { SequenceRunner } from '../src/sequence.js';

const SPLIT = 60;
const hints = typingKeyHints(TYPING_OCTAVE);
const eachStep = (fn) => LESSONS.forEach((lesson) => lesson.steps.forEach((step, i) => fn(step, lesson, i)));

test('레슨 목록의 뼈대', () => {
  assert.ok(LESSONS.length >= 10);
  assert.equal(new Set(LESSONS.map((l) => l.id)).size, LESSONS.length);
  for (const lesson of LESSONS) {
    assert.ok(lesson.steps.length > 0, `${lesson.id}: 스텝이 없음`);
    for (const key of ['title', 'goal', 'about']) {
      assert.ok(lesson[key]?.length, `${lesson.id}: ${key} 가 비었음`);
    }
  }
});

test('스텝마다 음 수와 운지 수가 맞고, 운지는 1~5번', () => {
  eachStep((step, lesson, i) => {
    assert.equal(step.notes.length, step.fingers.length, `${lesson.id}[${i}]`);
    for (const finger of step.fingers) {
      assert.ok(Number.isInteger(finger) && finger >= 1 && finger <= 5, `${lesson.id}[${i}]: 운지 ${finger}`);
    }
  });
});

test('화음의 음은 낮은음부터 적는다 (운지 번호가 같은 순서로 그려지므로)', () => {
  eachStep((step, lesson, i) => {
    const sorted = [...step.notes].sort((a, b) => a - b);
    assert.deepEqual(step.notes, sorted, `${lesson.id}[${i}]`);
  });
});

test('검은건반은 쓰지 않는다 (다장조 흰건반만)', () => {
  eachStep((step, lesson, i) => {
    for (const midi of step.notes) {
      assert.ok(!isBlackKey(midi), `${lesson.id}[${i}]: ${midi} 는 검은건반`);
    }
  });
});

test('모든 음이 자판으로 닿고 화면 건반 안에 있다', () => {
  eachStep((step, lesson, i) => {
    for (const midi of step.notes) {
      assert.ok(midi >= RANGE[0] && midi <= RANGE[1], `${lesson.id}[${i}]: ${midi} 가 건반 범위 밖`);
      assert.ok(hints.has(midi), `${lesson.id}[${i}]: ${midi} 를 누를 자판이 없음`);
    }
  });
});

test('한 손 안에서 운지 방향이 맞다 — 오른손은 올라가며 번호가 커지고, 왼손은 작아진다', () => {
  eachStep((step, lesson, i) => {
    const hand = (want) => step.notes
      .map((midi, k) => ({ midi, finger: step.fingers[k] }))
      .filter(({ midi }) => (want === 'right' ? midi >= SPLIT : midi < SPLIT));

    const right = hand('right');
    for (let k = 1; k < right.length; k++) {
      assert.ok(right[k].finger > right[k - 1].finger, `${lesson.id}[${i}]: 오른손 운지 ${right.map((r) => r.finger)}`);
    }
    const left = hand('left');
    for (let k = 1; k < left.length; k++) {
      assert.ok(left[k].finger < left[k - 1].finger, `${lesson.id}[${i}]: 왼손 운지 ${left.map((l) => l.finger)}`);
    }
  });
});

// 손을 옮기지 않는 레슨(한 손의 음역이 5손가락 자리 안, 즉 7반음 이내)에서는
// 같은 음을 늘 같은 손가락으로 쳐야 한다. 화음 레슨처럼 손이 통째로 옮겨 가면
// 같은 음의 번호가 달라지는 것이 정상이므로 제외한다.
test('손 위치가 고정된 레슨은 같은 음을 늘 같은 손가락으로', () => {
  for (const lesson of LESSONS) {
    for (const want of ['left', 'right']) {
      const picked = lesson.steps.flatMap((step, i) => step.notes
        .map((midi, k) => ({ midi, finger: step.fingers[k], i }))
        .filter(({ midi }) => (want === 'right' ? midi >= SPLIT : midi < SPLIT)));
      if (!picked.length) continue;
      const span = Math.max(...picked.map((p) => p.midi)) - Math.min(...picked.map((p) => p.midi));
      if (span > 7) continue; // 손을 통째로 옮기는 레슨
      const seen = new Map();
      for (const { midi, finger, i } of picked) {
        if (seen.has(midi)) {
          assert.equal(finger, seen.get(midi), `${lesson.id}[${i}]: ${midi} 의 운지가 레슨 안에서 바뀜`);
        } else {
          seen.set(midi, finger);
        }
      }
    }
  }
});

test('적힌 대로 치면 레슨이 틀림 없이 끝난다', () => {
  for (const lesson of LESSONS) {
    const runner = new SequenceRunner();
    runner.load(lesson.steps.map((s) => ({ ...s })));
    let clock = 0;
    for (const step of lesson.steps) {
      // 화음은 모두 누른 순간에 넘어가고, 다음 스텝 전에 손을 뗀다.
      for (const midi of step.notes) runner.noteOn(midi, (clock += 100));
      for (const midi of step.notes) runner.noteOff(midi);
    }
    assert.ok(runner.finished, `${lesson.id}: 끝나지 않음`);
    assert.equal(runner.errors, 0, `${lesson.id}: 틀린 횟수 ${runner.errors}`);
    assert.equal(runner.hits, lesson.steps.length);
  }
});

test('틀린 음을 누르면 오류로 잡고 그 자리에 머문다', () => {
  const runner = new SequenceRunner();
  runner.load(LESSONS[0].steps.map((s) => ({ ...s })));
  const wrong = LESSONS[0].steps[0].notes[0] + 1;
  assert.equal(runner.noteOn(wrong, 10), 'wrong');
  assert.equal(runner.index, 0);
  assert.equal(runner.errors, 1);
});

test('첫 레슨은 한 손 한 음부터 시작한다', () => {
  const first = LESSONS[0];
  assert.ok(first.steps.every((s) => s.notes.length === 1), '첫 레슨에 화음이 있음');
  assert.equal(new Set(first.steps.flatMap((s) => s.notes)).size, 1, '첫 레슨은 한 음만');
});

test('양손 레슨은 뒤쪽에 온다', () => {
  const isBoth = (lesson) => lesson.steps.some((s) =>
    s.notes.some((m) => m < SPLIT) && s.notes.some((m) => m >= SPLIT));
  const firstBoth = LESSONS.findIndex(isBoth);
  assert.ok(firstBoth > LESSONS.length / 2, `양손 레슨이 ${firstBoth + 1}번째로 너무 이름`);
});

test('레슨마다 보여 주는 건반이 꼭 필요한 만큼이다', () => {
  for (const lesson of LESSONS) {
    const [low, high] = lessonRange(lesson.steps);
    const notes = lesson.steps.flatMap((s) => s.notes);
    for (const midi of notes) {
      assert.ok(midi >= low && midi <= high, `${lesson.id}: ${midi} 가 보이는 건반(${low}–${high}) 밖`);
    }
    assert.ok(high - low >= 12, `${lesson.id}: 한 옥타브보다 좁음 (${low}–${high})`);
    assert.ok(low >= RANGE[0] && high <= RANGE[1], `${lesson.id}: 자판이 닿는 범위를 벗어남 (${low}–${high})`);
    assert.equal(low % 12, 0, `${lesson.id}: 왼쪽 끝이 도가 아님 (${low})`);
    // 쓰지 않는 자리를 너무 많이 남기지 않는다 — 폰에서 건반이 좁아지는 원인.
    assert.ok(high - low <= 26, `${lesson.id}: 너무 넓음 (${high - low}반음)`);
  }
});

test('한 손 레슨은 한 옥타브만 보여 준다', () => {
  const oneHand = LESSONS.filter((l) => !l.steps.some((s) =>
    s.notes.some((m) => m < SPLIT) && s.notes.some((m) => m >= SPLIT)));
  for (const lesson of oneHand) {
    const [low, high] = lessonRange(lesson.steps);
    assert.ok(high - low <= 14, `${lesson.id}: ${high - low}반음 — 한 손인데 너무 넓다`);
  }
});
