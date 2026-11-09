// 컴퓨터 자판을 건반처럼 쓰기 위한 배치.
//
// 두 줄을 한 옥타브씩 나눠 쓴다. 아랫줄이 낮고 윗줄이 높으므로, 기준 옥타브를
// 3으로 두면 "아랫줄 = 왼손, 윗줄 = 오른손" 이 되어 실제 피아노와 손 위치가 같다.
//
//   아랫줄   Z X C V B N M        흰건반 (도 레 미 파 솔 라 시)
//              S D   G H J        검은건반
//   윗줄     Q W E R T Y U        한 옥타브 위 흰건반
//              2 3   5 6 7        한 옥타브 위 검은건반

// 인덱스가 기준 도(C)로부터의 반음 수가 되도록 늘어놓는다.
const LOWER = [
  'KeyZ', 'KeyS', 'KeyX', 'KeyD', 'KeyC', 'KeyV', 'KeyG',
  'KeyB', 'KeyH', 'KeyN', 'KeyJ', 'KeyM', 'Comma', 'KeyL', 'Period',
];
const UPPER = [
  'KeyQ', 'Digit2', 'KeyW', 'Digit3', 'KeyE', 'KeyR', 'Digit5',
  'KeyT', 'Digit6', 'KeyY', 'Digit7', 'KeyU', 'KeyI', 'Digit9', 'KeyO',
];
const UPPER_OFFSET = 12;

/** 자판 코드 → 기준 도로부터의 반음 수. 윗줄 앞부분은 아랫줄 끝과 같은 음을 가리킨다. */
export const KEY_MAP = (() => {
  const map = {};
  UPPER.forEach((code, i) => { map[code] = i + UPPER_OFFSET; });
  LOWER.forEach((code, i) => { map[code] = i; });
  return map;
})();

const GLYPHS = { Comma: ',', Period: '.' };

/** 'KeyZ' → 'Z', 'Digit2' → '2' — 건반에 적어 줄 글자. */
export const keyGlyph = (code) => GLYPHS[code] ?? code.replace(/^(?:Key|Digit)/, '');

/**
 * 지금 기준 옥타브에서 "이 음은 이 자판" 을 알려 주는 표.
 * 겹치는 음은 한 글자만 고른다(한 옥타브까지는 아랫줄, 그 위는 윗줄).
 * @returns {Map<number, string>} MIDI 번호 → 자판 글자
 */
export function typingKeyHints(octave) {
  const base = (octave + 1) * 12;
  const hints = new Map();
  for (let offset = 0; offset < UPPER_OFFSET + UPPER.length; offset++) {
    const midi = base + offset;
    if (midi < 0 || midi > 127) continue;
    const code = offset < UPPER_OFFSET ? LOWER[offset] : UPPER[offset - UPPER_OFFSET];
    hints.set(midi, keyGlyph(code));
  }
  return hints;
}

/** 아랫줄·윗줄이 각각 어느 옥타브인지. 안내 문구에 쓴다. */
export const rowOctaves = (octave) => ({ lower: octave, upper: octave + 1 });

/** 두 줄이 한 번에 닿는 반음 수. 기준 도부터 윗줄 끝까지. */
export const TYPING_SPAN = UPPER_OFFSET + UPPER.length - 1;

const MIN_OCTAVE = 0;
const MAX_OCTAVE = 7;

/**
 * 이 음들을 자판으로 치려면 기준 옥타브를 몇으로 둬야 하는지 고른다.
 *
 * 자판은 27반음(두 줄)밖에 닿지 않으므로 음역이 넓은 곡은 전부 담을 수 없다.
 * 그래서 꼭 쳐야 할 음(보통 지금 연습하는 손)을 먼저 맞추고, 남는 자리로
 * 나머지 손을 최대한 담는다. 같은 점수면 낮은 쪽을 골라 왼손이 아랫줄에 오게 한다.
 *
 * @param {number[]} mustCover 반드시 닿아야 할 MIDI 음들
 * @param {number[]} alsoCover 닿으면 좋은 음들
 * @returns {number|null} 기준 옥타브. 맞출 음이 없으면 null.
 */
export function bestTypingOctave(mustCover = [], alsoCover = []) {
  if (!mustCover.length && !alsoCover.length) return null;
  const covered = (notes, base) => notes.reduce(
    (n, midi) => n + (midi >= base && midi <= base + TYPING_SPAN ? 1 : 0), 0);

  let best = null;
  let bestScore = -1;
  for (let octave = MIN_OCTAVE; octave <= MAX_OCTAVE; octave++) {
    const base = (octave + 1) * 12;
    // 꼭 쳐야 할 음 하나가 나머지 손 전부보다 우선하도록 자릿수를 벌려 둔다.
    const score = covered(mustCover, base) * 10000 + covered(alsoCover, base);
    if (score > bestScore) {
      bestScore = score;
      best = octave;
    }
  }
  return bestScore > 0 ? best : null;
}
