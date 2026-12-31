import test from 'node:test';
import assert from 'node:assert/strict';

import { BUILT_IN_SONGS, buildSong } from '../src/songs.js';
import { bestTypingOctave, TYPING_SPAN, typingKeyHints } from '../src/keymap.js';

const LEVELS = ['가장 쉬움', '쉬움', '보통', '조금 어려움'];

test('기본 제공 곡의 뼈대', () => {
  assert.ok(BUILT_IN_SONGS.length >= 16, `곡이 ${BUILT_IN_SONGS.length}개뿐`);
  assert.equal(new Set(BUILT_IN_SONGS.map((s) => s.id)).size, BUILT_IN_SONGS.length);
  for (const song of BUILT_IN_SONGS) {
    for (const key of ['title', 'composer', 'note', 'level']) {
      assert.ok(song[key]?.length, `${song.id}: ${key} 가 비었음`);
    }
    assert.ok(LEVELS.includes(song.level), `${song.id}: 모르는 난이도 ${song.level}`);
    assert.ok(song.right.length > 0 && song.left.length > 0, `${song.id}: 한 손이 비었음`);
    assert.ok(song.bpm >= 40 && song.bpm <= 200, `${song.id}: bpm ${song.bpm}`);
  }
});

test('쉬운 곡이 앞에 온다', () => {
  const order = BUILT_IN_SONGS.map((s) => LEVELS.indexOf(s.level));
  for (let i = 1; i < order.length; i++) {
    assert.ok(order[i] >= order[i - 1],
      `${BUILT_IN_SONGS[i].id}(${BUILT_IN_SONGS[i].level}) 가 ${BUILT_IN_SONGS[i - 1].id}(${BUILT_IN_SONGS[i - 1].level}) 뒤에 있음`);
  }
});

test('마디가 딱 떨어진다 — 박자표 길이의 배수로 끝난다', () => {
  for (const song of BUILT_IN_SONGS) {
    const perBar = song.timeSignature.numerator;
    for (const [hand, entries] of [['right', song.right], ['left', song.left]]) {
      const end = Math.max(...entries.map(([beat, length]) => beat + length));
      const bars = end / perBar;
      assert.ok(Math.abs(bars - Math.round(bars)) < 1e-9,
        `${song.id}/${hand}: ${end}박 = ${bars}마디 (한 마디 ${perBar}박)`);
    }
    // 두 손의 길이가 크게 어긋나면 한쪽만 먼저 끝나 이상해 보인다.
    const endOf = (e) => Math.max(...e.map(([beat, length]) => beat + length));
    assert.ok(Math.abs(endOf(song.right) - endOf(song.left)) <= perBar,
      `${song.id}: 양손 길이가 다름 (오른손 ${endOf(song.right)}박 / 왼손 ${endOf(song.left)}박)`);
  }
});

test('음과 길이가 말이 된다', () => {
  for (const song of BUILT_IN_SONGS) {
    for (const [beat, length, midi] of [...song.right, ...song.left]) {
      assert.ok(beat >= 0, `${song.id}: 시작 박 ${beat}`);
      assert.ok(length > 0, `${song.id}: 길이 ${length}`);
      assert.ok(midi >= 21 && midi <= 108, `${song.id}: 88건반 밖의 음 ${midi}`);
    }
  }
});

test('buildSong 은 파서와 같은 모양으로 펼친다', () => {
  for (const song of BUILT_IN_SONGS) {
    const built = buildSong(song);
    assert.equal(built.name, song.title);
    assert.equal(built.level, song.level);
    assert.equal(built.notes.length, song.right.length + song.left.length);
    assert.equal(built.tracks.length, 2);
    for (let i = 1; i < built.notes.length; i++) {
      assert.ok(built.notes[i].start >= built.notes[i - 1].start, `${song.id}: 시간순 정렬이 아님`);
    }
    for (const note of built.notes) {
      assert.ok(note.end > note.start, `${song.id}: 길이가 0 이하인 음`);
      assert.ok(note.hand === 'right' || note.hand === 'left');
    }
    assert.ok(built.duration > 0);
  }
});

test('오른손 멜로디는 자판 한 벌 안에 들어온다 — 전자피아노 없이도 칠 수 있어야 한다', () => {
  for (const song of BUILT_IN_SONGS) {
    const right = song.right.map(([, , midi]) => midi);
    const span = Math.max(...right) - Math.min(...right);
    assert.ok(span <= TYPING_SPAN, `${song.id}: 오른손 음역 ${span}반음 > 자판 ${TYPING_SPAN}반음`);

    // 실제로 고른 옥타브에서 모든 오른손 음에 자판 글자가 붙는지 확인한다.
    const octave = bestTypingOctave(right, song.left.map(([, , midi]) => midi));
    const hints = typingKeyHints(octave);
    for (const midi of new Set(right)) {
      assert.ok(hints.has(midi), `${song.id}: ${midi} 를 누를 자판이 없음 (기준 옥타브 ${octave})`);
    }
  }
});

test('쉬움·보통 곡은 두 손 모두 자판으로 끝까지 칠 수 있다', () => {
  // 왼손 화음이 자판보다 낮으면 기다림 모드가 칠 수 없는 음을 기다리며 멈춘다.
  for (const song of BUILT_IN_SONGS.filter((s) => s.level !== '조금 어려움')) {
    const pitches = (entries) => entries.map(([, , midi]) => midi);
    const hints = typingKeyHints(bestTypingOctave(pitches(song.right), pitches(song.left)));
    for (const midi of new Set([...pitches(song.right), ...pitches(song.left)])) {
      assert.ok(hints.has(midi), `${song.id}: ${midi} 를 누를 자판이 없음`);
    }
  }
});

test('두 손이 같은 순간에 같은 건반을 누르지 않는다', () => {
  for (const song of BUILT_IN_SONGS) {
    for (const [rb, rl, rm] of song.right) {
      const clash = song.left.find(([lb, ll, lm]) => lm === rm && lb < rb + rl && rb < lb + ll);
      assert.ok(!clash, `${song.id}: ${rb}박에서 ${rm} 이 겹침`);
    }
  }
});

test('엘리제를 위하여 — 첫 마디는 여린내기이고 왼손은 라(A)에 맞춰 들어온다', () => {
  const elise = BUILT_IN_SONGS.find((s) => s.id === 'elise');
  assert.deepEqual(elise.right.slice(0, 9).map(([, , m]) => m), [76, 75, 76, 75, 76, 71, 74, 72, 69]);
  const firstA = elise.right.find(([, , m]) => m === 69);
  assert.equal(firstA[0], elise.left[0][0], '오른손 라와 왼손 화음이 어긋남');
});
