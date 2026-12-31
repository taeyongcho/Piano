// 기본 제공 연습곡. 모두 저작권이 소멸했거나 전래되는 선율이다.
// 박(beat) 단위로 적어 두고 템포에 맞춰 초 단위로 펼친다.
//
// 표기: [시작 박, 길이(박), 음높이] — 음높이는 MIDI 번호. 60 = 가운데 도(C4)

// 왼손 화음은 모두 C3–B3 안에 둔다. 컴퓨터 자판 아랫줄이 딱 그 한 옥타브라서,
// 더 낮게 잡으면 전자피아노 없이는 칠 수 없는 곡이 된다. 손을 거의 안 옮겨도 되는 덤도 있다.
const C3 = [48, 52, 55];  // 도미솔
const F3 = [48, 53, 57];  // 도파라 (파라도의 자리바꿈)
const G3 = [50, 55, 59];  // 레솔시 (솔시레의 자리바꿈)

/** 한 손 화음을 [시작, 길이, 음] 목록으로 펼친다. */
const chord = (beat, length, notes) => notes.map((midi) => [beat, length, midi]);

/** 멜로디를 [음, 길이] 연속으로 적고 시작 박을 자동으로 채운다. */
function line(startBeat, pairs) {
  let beat = startBeat;
  const out = [];
  for (const [midi, length] of pairs) {
    if (midi !== null) out.push([beat, length, midi]);
    beat += length;
  }
  return out;
}

const Q = 1;      // 4분음표
const H = 2;      // 2분음표
const W = 4;      // 온음표
const DQ = 1.5;   // 점4분음표
const E = 0.5;    // 8분음표

// ── 반짝반짝 작은 별 ────────────────────────────────────────────────────────
const twinkleRight = line(0, [
  [60, Q], [60, Q], [67, Q], [67, Q],
  [69, Q], [69, Q], [67, H],
  [65, Q], [65, Q], [64, Q], [64, Q],
  [62, Q], [62, Q], [60, H],
  [67, Q], [67, Q], [65, Q], [65, Q],
  [64, Q], [64, Q], [62, H],
  [67, Q], [67, Q], [65, Q], [65, Q],
  [64, Q], [64, Q], [62, H],
  [60, Q], [60, Q], [67, Q], [67, Q],
  [69, Q], [69, Q], [67, H],
  [65, Q], [65, Q], [64, Q], [64, Q],
  [62, Q], [62, Q], [60, H],
]);
const twinkleLeftPlan = [
  [C3, C3], [F3, C3], [F3, C3], [G3, C3],
  [C3, F3], [C3, G3], [C3, F3], [C3, G3],
  [C3, C3], [F3, C3], [F3, C3], [G3, C3],
];
const twinkleLeft = twinkleLeftPlan.flatMap((bar, i) =>
  bar.flatMap((notes, half) => chord(i * 4 + half * 2, H, notes)));

// ── 환희의 송가 (베토벤) ────────────────────────────────────────────────────
const odeRight = line(0, [
  [64, Q], [64, Q], [65, Q], [67, Q],
  [67, Q], [65, Q], [64, Q], [62, Q],
  [60, Q], [60, Q], [62, Q], [64, Q],
  [64, DQ], [62, E], [62, H],
  [64, Q], [64, Q], [65, Q], [67, Q],
  [67, Q], [65, Q], [64, Q], [62, Q],
  [60, Q], [60, Q], [62, Q], [64, Q],
  [62, DQ], [60, E], [60, H],
]);
const odeLeftPlan = [
  [C3, C3], [C3, G3], [C3, G3], [G3, G3],
  [C3, C3], [C3, G3], [C3, G3], [G3, C3],
];
const odeLeft = odeLeftPlan.flatMap((bar, i) =>
  bar.flatMap((notes, half) => chord(i * 4 + half * 2, H, notes)));

// ── 비행기 (전래 선율) ──────────────────────────────────────────────────────
const planeRight = line(0, [
  [64, Q], [62, Q], [60, Q], [62, Q],
  [64, Q], [64, Q], [64, H],
  [62, Q], [62, Q], [62, H],
  [64, Q], [67, Q], [67, H],
  [64, Q], [62, Q], [60, Q], [62, Q],
  [64, Q], [64, Q], [64, Q], [64, Q],
  [62, Q], [62, Q], [64, Q], [62, Q],
  [60, W],
]);
const planeLeftPlan = [C3, C3, G3, C3, C3, C3, G3, C3];
const planeLeft = planeLeftPlan.flatMap((notes, i) => chord(i * 4, W, notes));

// ── 달빛에 (Au clair de la lune · 프랑스 민요) ─────────────────────────────
// 세 음(도 레 미)만으로 한 곡이 되는, 가장 먼저 쳐 보기 좋은 선율.
const moonRight = line(0, [
  [60, Q], [60, Q], [60, Q], [62, Q],
  [64, H], [62, H],
  [60, Q], [64, Q], [62, Q], [62, Q],
  [60, W],
  [60, Q], [60, Q], [60, Q], [62, Q],
  [64, H], [62, H],
  [60, Q], [64, Q], [62, Q], [62, Q],
  [60, W],
]);
const moonLeftPlan = [[C3, C3], [C3, G3], [C3, G3], [C3, C3],
                      [C3, C3], [C3, G3], [C3, G3], [C3, C3]];
const moonLeft = moonLeftPlan.flatMap((bar, i) =>
  bar.flatMap((notes, half) => chord(i * 4 + half * 2, H, notes)));

// ── 나비야 (Hänschen klein · 독일 민요) ────────────────────────────────────
const butterflyRight = line(0, [
  [67, Q], [64, Q], [64, H],
  [65, Q], [62, Q], [62, H],
  [60, Q], [62, Q], [64, Q], [65, Q],
  [67, Q], [67, Q], [67, H],
  [67, Q], [64, Q], [64, H],
  [65, Q], [62, Q], [62, H],
  [60, Q], [64, Q], [67, Q], [67, Q],
  [64, W],
]);
const butterflyLeftPlan = [C3, G3, C3, G3, C3, G3, C3, C3];
const butterflyLeft = butterflyLeftPlan.flatMap((notes, i) => chord(i * 4, W, notes));

// ── 런던 다리 (London Bridge · 영국 전래) ──────────────────────────────────
const bridgeRight = line(0, [
  [67, Q], [69, Q], [67, Q], [65, Q],
  [64, Q], [65, Q], [67, H],
  [62, Q], [64, Q], [65, H],
  [64, Q], [65, Q], [67, H],
  [67, Q], [69, Q], [67, Q], [65, Q],
  [64, Q], [65, Q], [67, H],
  [62, H], [67, H],
  [64, H], [60, H],
]);
const bridgeLeftPlan = [C3, C3, G3, C3, C3, C3, G3, C3];
const bridgeLeft = bridgeLeftPlan.flatMap((notes, i) => chord(i * 4, W, notes));

// ── 징글벨 (Jingle Bells · J. Pierpont, 1857) ──────────────────────────────
const jingleRight = line(0, [
  [64, Q], [64, Q], [64, H],
  [64, Q], [64, Q], [64, H],
  [64, Q], [67, Q], [60, DQ], [62, E],
  [64, W],
  [65, Q], [65, Q], [65, DQ], [65, E],
  [65, Q], [64, Q], [64, Q], [64, E], [64, E],
  [64, Q], [62, Q], [62, Q], [64, Q],
  [62, H], [67, H],
]);
const jingleLeftPlan = [C3, C3, C3, C3, F3, F3, C3, G3];
const jingleLeft = jingleLeftPlan.flatMap((notes, i) => chord(i * 4, W, notes));

// ── 엘리제를 위하여 (베토벤) ───────────────────────────────────────────────
// 첫 여덟 마디. 원곡은 3/8박자 16분음표인데, 읽기 쉽게 길이를 두 배로 늘려 3/4로 적었다.
// 첫 마디는 두 박을 쉬고 "미 레♯" 만 나오는 여린내기다.
const eliseRight = line(0, [
  [null, 2], [76, E], [75, E],
  [76, E], [75, E], [76, E], [71, E], [74, E], [72, E],
  [69, Q], [null, E], [60, E], [64, E], [69, E],
  [71, Q], [null, E], [64, E], [68, E], [71, E],
  [72, Q], [null, E], [64, E], [76, E], [75, E],
  [76, E], [75, E], [76, E], [71, E], [74, E], [72, E],
  [69, Q], [null, E], [60, E], [64, E], [69, E],
  [71, Q], [null, E], [64, E], [72, E], [71, E],
  [69, 3],
]);
const Am = [45, 52, 57];   // 라 미 라
const E7 = [40, 52, 56];   // 미 미 솔♯
// 왼손은 오른손이 쉬는 자리를 펼친화음으로 메운다.
const eliseLeft = [[2, Am], [3, E7], [4, Am], [6, Am], [7, E7], [8, Am]].flatMap(([bar, notes]) =>
  line(bar * 3, notes.map((midi, i) => [midi, i === 2 && bar === 8 ? 2 : E])));

export const BUILT_IN_SONGS = [
  {
    id: 'moonlight',
    title: '달빛에',
    composer: '프랑스 민요',
    level: '가장 쉬움',
    bpm: 88,
    timeSignature: { numerator: 4, denominator: 4 },
    right: moonRight,
    left: moonLeft,
    note: '도·레·미 세 음뿐입니다. 오른손을 도 자리에 올려 두고 손을 전혀 옮기지 않습니다.',
  },
  {
    id: 'butterfly',
    title: '나비야',
    composer: '독일 민요',
    level: '쉬움',
    bpm: 100,
    timeSignature: { numerator: 4, denominator: 4 },
    right: butterflyRight,
    left: butterflyLeft,
    note: '도~솔 다섯 음 자리 그대로. 왼손은 한 마디에 한 번만 짚습니다.',
  },
  {
    id: 'twinkle',
    title: '반짝반짝 작은 별',
    composer: '전래 (프랑스 민요)',
    level: '쉬움',
    bpm: 96,
    timeSignature: { numerator: 4, denominator: 4 },
    right: twinkleRight,
    left: twinkleLeft,
    note: '오른손 멜로디 · 왼손 2분음표 화음. 가장 먼저 해보기 좋습니다.',
  },
  {
    id: 'plane',
    title: '비행기',
    composer: '전래',
    level: '쉬움',
    bpm: 100,
    timeSignature: { numerator: 4, denominator: 4 },
    right: planeRight,
    left: planeLeft,
    note: '왼손이 온음표라 가장 단순합니다.',
  },
  {
    id: 'bridge',
    title: '런던 다리',
    composer: '영국 전래',
    level: '쉬움',
    bpm: 104,
    timeSignature: { numerator: 4, denominator: 4 },
    right: bridgeRight,
    left: bridgeLeft,
    note: '도~라 여섯 음. 5번 손가락 위로 한 음 더 뻗는 연습이 됩니다.',
  },
  {
    id: 'ode',
    title: '환희의 송가',
    composer: '베토벤',
    level: '보통',
    bpm: 108,
    timeSignature: { numerator: 4, denominator: 4 },
    right: odeRight,
    left: odeLeft,
    note: '점4분음표 리듬이 한 번 나옵니다.',
  },
  {
    id: 'jingle',
    title: '징글벨',
    composer: 'J. Pierpont (1857)',
    level: '보통',
    bpm: 120,
    timeSignature: { numerator: 4, denominator: 4 },
    right: jingleRight,
    left: jingleLeft,
    note: '같은 음을 여러 번 치는 곡입니다. 점4분음표와 8분음표가 섞여 있습니다.',
  },
  {
    id: 'elise',
    title: '엘리제를 위하여',
    composer: '베토벤',
    level: '조금 어려움',
    bpm: 72,
    timeSignature: { numerator: 3, denominator: 4 },
    right: eliseRight,
    left: eliseLeft,
    note: '첫 여덟 마디입니다. 검은건반(레♯·솔♯)이 처음 나오고, 두 손이 번갈아 이어 칩니다.',
  },
];

/** 기본 제공 곡을 parseMidiFile 과 같은 모양으로 펼친다. */
export function buildSong(def) {
  const secondsPerBeat = 60 / def.bpm;
  const make = (entries, hand, track) => entries.map(([beat, length, midi]) => ({
    midi,
    velocity: hand === 'right' ? 92 : 74,
    track,
    channel: track,
    hand,
    start: beat * secondsPerBeat,
    end: (beat + length) * secondsPerBeat,
    duration: length * secondsPerBeat,
  }));

  const notes = [...make(def.right, 'right', 0), ...make(def.left, 'left', 1)]
    .sort((a, b) => a.start - b.start || a.midi - b.midi);

  return {
    name: def.title,
    composer: def.composer,
    builtIn: true,
    id: def.id,
    format: 1,
    ticksPerBeat: 480,
    bpm: def.bpm,
    notes,
    tracks: [
      { index: 0, name: '오른손', noteCount: def.right.length, channels: [0], averagePitch: 70 },
      { index: 1, name: '왼손', noteCount: def.left.length, channels: [1], averagePitch: 50 },
    ],
    tempos: [{ tick: 0, time: 0, usPerBeat: Math.round(6e7 / def.bpm), bpm: def.bpm }],
    duration: notes.reduce((max, n) => Math.max(max, n.end), 0),
    timeSignature: def.timeSignature,
    level: def.level,
    keySignature: 0,
    note: def.note,
  };
}
