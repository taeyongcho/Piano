import test from 'node:test';
import assert from 'node:assert/strict';

import { KEY_MAP, keyGlyph, typingKeyHints, rowOctaves } from '../src/keymap.js';

test('자판 배치는 아랫줄 한 옥타브, 윗줄 그 위 한 옥타브', () => {
  // 아랫줄 흰건반: 도 레 미 파 솔 라 시
  assert.deepEqual(
    ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'].map((c) => KEY_MAP[c]),
    [0, 2, 4, 5, 7, 9, 11],
  );
  // 아랫줄 검은건반
  assert.deepEqual(
    ['KeyS', 'KeyD', 'KeyG', 'KeyH', 'KeyJ'].map((c) => KEY_MAP[c]),
    [1, 3, 6, 8, 10],
  );
  // 윗줄은 정확히 한 옥타브(12반음) 위
  assert.deepEqual(
    ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU'].map((c) => KEY_MAP[c]),
    [12, 14, 16, 17, 19, 21, 23],
  );
  assert.deepEqual(
    ['Digit2', 'Digit3', 'Digit5', 'Digit6', 'Digit7'].map((c) => KEY_MAP[c]),
    [13, 15, 18, 20, 22],
  );
  assert.equal(KEY_MAP.KeyO, 26);
});

test('아랫줄 끝은 윗줄 앞부분과 같은 음을 가리킨다', () => {
  assert.equal(KEY_MAP.Comma, KEY_MAP.KeyQ);
  assert.equal(KEY_MAP.KeyL, KEY_MAP.Digit2);
  assert.equal(KEY_MAP.Period, KEY_MAP.KeyW);
});

test('건반에 적을 글자', () => {
  assert.equal(keyGlyph('KeyZ'), 'Z');
  assert.equal(keyGlyph('Digit2'), '2');
  assert.equal(keyGlyph('Comma'), ',');
  assert.equal(keyGlyph('Period'), '.');
});

test('기준 옥타브 4 — 가운데 도는 Z', () => {
  const hints = typingKeyHints(4);
  assert.equal(hints.get(60), 'Z');  // C4
  assert.equal(hints.get(61), 'S');  // C#4
  assert.equal(hints.get(72), 'Q');  // C5 — 겹치는 음은 윗줄 글자로 안내한다
  assert.equal(hints.get(86), 'O');  // 윗줄 끝
  assert.equal(hints.get(87), undefined);
});

test('기준 옥타브 3 — 아랫줄이 왼손(C3), 윗줄이 오른손(C4)', () => {
  const hints = typingKeyHints(3);
  assert.equal(hints.get(48), 'Z');  // C3
  assert.equal(hints.get(55), 'B');  // G3
  assert.equal(hints.get(60), 'Q');  // C4 가운데 도
  assert.equal(hints.get(67), 'T');  // G4
  assert.equal(hints.get(74), 'O');  // D5 — 자판이 닿는 가장 높은 음
  assert.equal(hints.get(75), undefined);
  assert.deepEqual(rowOctaves(3), { lower: 3, upper: 4 });
});

test('MIDI 범위를 벗어나는 음은 빼고 만든다', () => {
  for (const octave of [0, 7]) {
    for (const midi of typingKeyHints(octave).keys()) {
      assert.ok(midi >= 0 && midi <= 127, `범위 밖: ${midi}`);
    }
  }
});
