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

const D3 = [50, 54, 57];  // 레파♯라
const Bb3 = [50, 53, 58]; // 레파시♭ (시♭레파의 자리바꿈)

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

/** 마디마다 왼손 화음을 놓는다. 한 마디에 화음이 여럿이면 마디를 고르게 나눈다. null 은 쉼. */
const bars = (perBar, plan) => plan.flatMap((bar, i) => {
  if (!bar) return [];
  const parts = Array.isArray(bar[0]) ? bar : [bar];
  const length = perBar / parts.length;
  return parts.flatMap((notes, k) => chord(i * perBar + k * length, length, notes));
});

// ── 핫 크로스 번 (Hot Cross Buns · 영국 전래) ─────────────────────────────
const bunsLine = [
  [64, Q], [62, Q], [60, H],
  [64, Q], [62, Q], [60, H],
  [60, E], [60, E], [60, E], [60, E], [62, E], [62, E], [62, E], [62, E],
  [64, Q], [62, Q], [60, H],
];
const bunsRight = line(0, [...bunsLine, ...bunsLine]);
const bunsLeft = bars(4, [C3, C3, [C3, G3], C3, C3, C3, [C3, G3], C3]);

// ── 성자의 행진 (When the Saints Go Marching In · 미국 전래) ───────────────
const saintsRight = line(0, [
  [null, Q], [60, Q], [64, Q], [65, Q], [67, W],
  [null, Q], [60, Q], [64, Q], [65, Q], [67, W],
  [null, Q], [60, Q], [64, Q], [65, Q], [67, H], [64, H],
  [60, H], [64, H], [62, W],
  [null, Q], [64, Q], [64, Q], [62, Q], [60, 3], [60, Q],
  [64, H], [67, Q], [67, Q], [67, Q], [65, 3],
  [null, H], [64, Q], [65, Q], [67, H], [64, H],
  [60, H], [62, H], [60, W],
]);
const saintsLeft = bars(4, [
  null, C3, C3, C3, C3, C3, C3, G3,
  C3, C3, C3, F3, F3, C3, [C3, G3], C3,
]);

// ── 맥도날드 아저씨네 농장 (Old MacDonald · 미국 전래) ─────────────────────
const farmLine = [[67, Q], [67, Q], [67, Q], [62, Q], [64, Q], [64, Q], [62, H], [71, Q], [71, Q], [69, Q], [69, Q]];
const farmRight = line(0, [
  ...farmLine, [67, 3], [62, E], [62, E],
  [67, Q], [67, Q], [67, Q], [62, E], [62, E],
  [67, Q], [67, Q], [67, H],
  [67, E], [67, E], [67, Q], [67, E], [67, E], [67, Q],
  [67, E], [67, E], [67, E], [67, E], [67, Q], [67, Q],
  ...farmLine, [67, W],
]);
const farmLeft = bars(4, [
  G3, [C3, G3], [G3, D3], G3,
  G3, G3, G3, G3,
  G3, [C3, G3], [G3, D3], G3,
]);

// ── 석별의 정 (Auld Lang Syne · 스코틀랜드 민요) ──────────────────────────
const syneRight = line(0, [
  [null, 3], [60, Q],
  [65, DQ], [65, E], [65, Q], [69, Q],
  [67, DQ], [65, E], [67, Q], [69, Q],
  [65, DQ], [65, E], [69, Q], [72, Q],
  [74, 3], [74, Q],
  [72, DQ], [69, E], [69, Q], [65, Q],
  [67, DQ], [65, E], [67, Q], [69, Q],
  [65, DQ], [62, E], [62, Q], [60, Q],
  [65, 3], [74, Q],
  [72, DQ], [69, E], [69, Q], [65, Q],
  [67, DQ], [65, E], [67, Q], [74, Q],
  [72, DQ], [69, E], [69, Q], [72, Q],
  [74, 3], [74, Q],
  [72, DQ], [69, E], [69, Q], [65, Q],
  [67, DQ], [65, E], [67, Q], [69, Q],
  [65, DQ], [62, E], [62, Q], [60, Q],
  [65, W],
]);
const synePart = [F3, C3, F3, Bb3, F3, C3, [Bb3, C3], F3];
const syneLeft = bars(4, [null, ...synePart, ...synePart]);

// ── 브람스의 자장가 ────────────────────────────────────────────────────────
const lullabyRight = line(0, [
  [null, H], [64, E], [64, E],
  [67, DQ], [64, E], [64, Q],
  [67, H], [64, E], [67, E],
  [72, Q], [71, DQ], [69, E],
  [69, Q], [67, Q], [62, E], [64, E],
  [65, Q], [62, Q], [62, E], [64, E],
  [65, H], [62, E], [65, E],
  [71, E], [69, E], [67, Q], [71, Q],
  [72, H], [60, E], [60, E],
  [72, H], [69, E], [65, E],
  [67, H], [64, E], [60, E],
  [65, Q], [67, Q], [69, Q],
  [67, H], [60, E], [60, E],
  [72, H], [69, E], [65, E],
  [67, H], [64, E], [60, E],
  [65, Q], [64, Q], [62, Q],
  [60, 3],
]);
const lullabyLeft = bars(3, [
  null, C3, C3, C3, C3, G3, G3, G3, C3,
  F3, C3, F3, C3, F3, C3, G3, C3,
]);

// ── 캐논 (파헬벨) ──────────────────────────────────────────────────────────
// 라장조 원곡을 다장조로 옮긴 첫 주제. 두 번째에는 3도 아래 성부를 함께 친다.
const canonTop = [76, 74, 72, 71, 69, 67, 69, 71];
const canonLow = [72, 71, 69, 67, 65, 64, 65, 67];
const canonBass = [48, 55, 57, 52, 53, 48, 53, 55];
const canonRight = [
  ...canonTop.map((midi, i) => [i * 2, H, midi]),
  ...canonTop.flatMap((midi, i) => chord(16 + i * 2, H, [canonLow[i], midi])),
  ...chord(32, W, [64, 67, 72]),
];
const canonLeft = [
  ...[0, 16].flatMap((start) => canonBass.map((midi, i) => [start + i * 2, H, midi])),
  [32, W, 48],
];

// ── 고요한 밤 거룩한 밤 (F. X. 그루버, 1818) ───────────────────────────────
const nightRight = line(0, [
  [67, DQ], [69, E], [67, Q], [64, 3],
  [67, DQ], [69, E], [67, Q], [64, 3],
  [74, H], [74, Q], [71, 3],
  [72, H], [72, Q], [67, 3],
  [69, H], [69, Q], [72, DQ], [71, E], [69, Q],
  [67, DQ], [69, E], [67, Q], [64, 3],
  [69, H], [69, Q], [72, DQ], [71, E], [69, Q],
  [67, DQ], [69, E], [67, Q], [64, 3],
  [74, H], [74, Q], [77, DQ], [74, E], [71, Q],
  [72, 3], [76, 3],
  [72, Q], [67, Q], [64, Q], [67, DQ], [65, E], [62, Q],
  [60, 3], [60, 3],
]);
const nightLeft = bars(3, [
  C3, C3, C3, C3, G3, G3, C3, C3,
  F3, F3, C3, C3, F3, F3, C3, C3,
  G3, G3, C3, C3, C3, G3, C3, C3,
]);

// ── 미뉴에트 사장조 (C. 페촐트) ────────────────────────────────────────────
// 바흐의 곡으로 알려져 있지만 페촐트의 곡이다. 앞의 열여섯 마디.
const minuetOpening = [
  [74, Q], [67, E], [69, E], [71, E], [72, E],
  [74, Q], [67, Q], [67, Q],
  [76, Q], [72, E], [74, E], [76, E], [78, E],
  [79, Q], [67, Q], [67, Q],
  [72, Q], [74, E], [72, E], [71, E], [69, E],
  [71, Q], [72, E], [71, E], [69, E], [67, E],
];
const minuetRight = line(0, [
  ...minuetOpening, [66, Q], [67, E], [69, E], [71, E], [67, E], [69, 3],
  ...minuetOpening, [69, Q], [71, E], [69, E], [67, E], [66, E], [67, 3],
]);
const minuetLeft = line(0, [
  [55, H], [57, Q], [59, 3], [60, 3], [59, 3], [57, 3], [55, 3],
  [62, Q], [59, Q], [55, Q], [62, 3],
  [59, H], [57, Q], [55, Q], [59, Q], [55, Q], [60, 3],
  [59, Q], [60, E], [59, E], [57, E], [55, E],
  [57, H], [54, Q], [55, H], [59, Q],
  [60, Q], [62, Q], [50, Q], [55, 3],
]);

// ── 노를 저어라 (Row, Row, Row Your Boat · 미국 전래) ─────────────────────
// 6/8박자를 읽기 쉽게 3/4로 나눠 적었다.
const boatRight = line(0, [
  [60, 3], [60, 3], [60, H], [62, Q], [64, 3],
  [64, H], [62, Q], [64, H], [65, Q], [67, 6],
  [72, Q], [72, Q], [72, Q], [67, Q], [67, Q], [67, Q],
  [64, Q], [64, Q], [64, Q], [60, Q], [60, Q], [60, Q],
  [67, H], [65, Q], [64, H], [62, Q], [60, 6],
]);
const boatLeft = bars(3, [C3, C3, C3, C3, C3, C3, C3, C3, C3, C3, C3, C3, G3, G3, C3, C3]);

// ── 클레멘타인 (미국 민요) ─────────────────────────────────────────────────
const clemVerse = (ending) => [
  [65, Q], [60, Q], [69, E], [69, E],
  [69, Q], [65, Q], [65, E], [69, E],
  [72, Q], [72, Q], [70, E], [69, E],
  [67, H], [67, E], [69, E],
  [70, Q], [70, Q], [69, E], [67, E],
  [69, Q], [65, Q], [65, E], [69, E],
  [67, Q], [60, Q], [64, E], [67, E],
  ...ending,
];
const clemRight = line(0, [
  [null, H], [65, E], [65, E],
  ...clemVerse([[65, H], [65, E], [65, E]]),
  ...clemVerse([[65, 3]]),
]);
const clemPart = [F3, F3, F3, C3, C3, F3, C3, F3];
const clemLeft = bars(3, [null, ...clemPart, ...clemPart]);

// ── 프레르 자크 (Frère Jacques · 프랑스 민요) ──────────────────────────────
const twice = (phrase) => [...phrase, ...phrase];
const jacquesRight = line(0, [
  ...twice([[65, Q], [67, Q], [69, Q], [65, Q]]),
  ...twice([[69, Q], [70, Q], [72, H]]),
  ...twice([[72, E], [74, E], [72, E], [70, E], [69, Q], [65, Q]]),
  ...twice([[65, Q], [60, Q], [65, H]]),
]);
const jacquesLeft = bars(4, [F3, F3, F3, F3, F3, F3, F3, F3]);

// ── 오 수재너 (S. 포스터, 1848) ────────────────────────────────────────────
const susannaStart = [
  [64, Q], [67, Q], [67, DQ], [69, E],
  [67, Q], [64, Q], [60, DQ], [62, E],
];
const susannaRight = line(0, [
  [null, 3], [60, E], [62, E],
  ...susannaStart, [64, Q], [64, Q], [62, Q], [60, Q], [62, 3], [60, E], [62, E],
  ...susannaStart, [64, Q], [64, Q], [62, Q], [62, Q], [60, W],
  [65, H], [65, H], [69, Q], [69, H], [69, Q],
  [67, Q], [67, Q], [64, Q], [60, Q], [62, 3], [60, E], [62, E],
  ...susannaStart, [64, Q], [64, Q], [62, Q], [62, Q], [60, W],
]);
const susannaLeft = bars(4, [
  null, C3, C3, C3, G3, C3, C3, [C3, G3], C3,
  F3, F3, C3, G3, C3, C3, [C3, G3], C3,
]);

// ── 꿈속의 고향 (드보르자크, 신세계 교향곡 2악장) ─────────────────────────
const homeTheme = [
  [64, DQ], [67, E], [67, H], [64, DQ], [62, E], [60, H],
  [62, DQ], [64, E], [67, DQ], [64, E], [62, W],
  [64, DQ], [67, E], [67, H], [64, DQ], [62, E], [60, H],
  [62, DQ], [64, E], [62, DQ], [60, E], [60, W],
];
const homeMiddle = [
  [69, DQ], [72, E], [72, H], [71, DQ], [67, E], [69, H],
  [69, DQ], [72, E], [71, DQ], [67, E], [69, W],
];
const Am3 = [48, 52, 57];  // 도미라 (라도미의 자리바꿈)
const homeRight = line(0, [...homeTheme, ...homeMiddle, ...homeTheme]);
const homePart = [C3, C3, G3, G3, C3, C3, G3, C3];
const homeLeft = bars(4, [...homePart, F3, [G3, Am3], [F3, G3], Am3, ...homePart]);

// ── 소나무야 (O Tannenbaum · 독일 민요) ────────────────────────────────────
const S = 0.25;   // 16분음표
const DE = 0.75;  // 점8분음표
const pineStart = [
  [65, DE], [65, S], [65, DQ], [67, E],
  [69, DE], [69, S], [69, DQ], [69, E],
  [67, E], [69, E], [70, Q], [64, Q],
];
const pineRight = line(0, [
  [null, 2.5], [60, E],
  ...pineStart, [67, Q], [65, Q], [null, E], [72, E],
  [72, E], [69, E], [74, DQ], [72, E],
  [72, E], [70, E], [70, DQ], [70, E],
  [70, E], [67, E], [72, DQ], [70, E],
  [70, E], [69, E], [69, Q], [null, E], [60, E],
  ...pineStart, [67, Q], [65, H],
]);
const pineLeft = bars(3, [null, F3, F3, C3, F3, F3, C3, C3, F3, F3, F3, C3, F3]);

// ── 그린슬리브스 (잉글랜드 민요) ───────────────────────────────────────────
const E3 = [52, 56, 59];   // 미솔♯시
const greenMid = [
  [74, H], [71, Q], [67, DQ], [69, E], [71, Q],
];
const greenHalf = [[72, H], [69, Q], [69, DQ], [68, E], [69, Q], [71, H], [68, Q]];
const greenClose = [[72, DQ], [71, E], [69, Q], [68, DQ], [66, E], [68, Q]];
const greenOpen = [[72, H], [74, Q], [76, DQ], [77, E], [76, Q]];
const greenHigh = [[79, 3], [79, DQ], [78, E], [76, Q]];
const greenRight = line(0, [
  [null, H], [69, Q],
  ...greenOpen, ...greenMid, ...greenHalf, [64, H], [69, Q],
  ...greenOpen, ...greenMid, ...greenClose, [69, 3], [69, 3],
  ...greenHigh, ...greenMid, ...greenHalf, [64, 3],
  ...greenHigh, ...greenMid, ...greenClose, [69, 3], [69, 3],
]);
const greenLeft = bars(3, [
  null,
  Am3, Am3, G3, G3, Am3, F3, E3, E3,
  Am3, Am3, G3, G3, Am3, E3, Am3, Am3,
  C3, C3, G3, G3, Am3, F3, E3, E3,
  C3, C3, G3, G3, Am3, E3, Am3, Am3,
]);

// ── 백조의 호수 (차이콥스키) ───────────────────────────────────────────────
// 나단조 원곡을 검은건반이 없는 가단조로 옮긴 정경의 주제.
const swanPhrase = [
  [76, H], [69, E], [71, E], [72, E], [74, E],
  [76, DQ], [72, E], [76, DQ], [72, E],
  [76, DQ], [69, E], [72, E], [69, E], [65, E], [72, E],
];
const swanRight = line(0, [
  ...swanPhrase, [69, 2.5], [74, E], [72, E], [71, E],
  ...swanPhrase, [69, W],
]);
const swanLeft = bars(4, [Am3, Am3, [Am3, F3], Am3, Am3, Am3, [Am3, F3], Am3]);

// ── 로디 아주머니 (Go Tell Aunt Rhody · 미국 민요) ─────────────────────────
const rhodyVerse = [
  [64, Q], [64, E], [62, E], [60, Q], [60, Q],
  [62, Q], [62, Q], [65, E], [64, E], [62, E], [60, E],
  [67, Q], [67, E], [65, E], [64, Q], [64, Q],
  [62, E], [60, E], [62, E], [64, E], [60, H],
];
const rhodyRight = line(0, twice(rhodyVerse));
const rhodyPart = [C3, G3, C3, [G3, C3]];
const rhodyLeft = bars(4, twice(rhodyPart));

// ── 젓가락 행진곡 (E. 앨런, 1877) ──────────────────────────────────────────
// 원래 두 검지로 치는 곡이라 왼손도 화음이 아니라 한 음씩 친다.
const times = (count, midi) => Array.from({ length: count }, () => [midi, Q]);
const chopRight = line(0, [
  ...times(6, 67), ...times(6, 67), ...times(6, 71), ...times(4, 72), [71, Q], [69, Q],
  ...times(6, 67), ...times(6, 67), ...times(6, 71), ...times(3, 72), [72, 3],
]);
const chopLeft = line(0, [
  ...times(6, 65), ...times(6, 64), ...times(6, 62), ...times(4, 60), [62, Q], [64, Q],
  ...times(6, 65), ...times(6, 64), ...times(6, 62), ...times(3, 60), [60, 3],
]);

// ── 생일 축하합니다 (힐 자매) ──────────────────────────────────────────────
const birthdayVerse = (ending) => [
  [62, Q], [60, Q], [65, Q], [64, H], [60, DE], [60, S],
  [62, Q], [60, Q], [67, Q], [65, H], [60, DE], [60, S],
  [72, Q], [69, Q], [65, Q], [64, Q], [62, Q], [70, DE], [70, S],
  [69, Q], [65, Q], [67, Q], ...ending,
];
const birthdayRight = line(0, [
  [null, H], [60, DE], [60, S],
  ...birthdayVerse([[65, H], [60, DE], [60, S]]),
  ...birthdayVerse([[65, 3]]),
]);
const birthdayPart = [F3, C3, C3, F3, F3, Bb3, [F3, F3, C3], F3];
const birthdayLeft = bars(3, [null, ...birthdayPart, ...birthdayPart]);

// ── 어메이징 그레이스 (New Britain · 미국 찬송가) ──────────────────────────
const graceRight = line(0, [
  [null, H], [60, Q],
  [65, H], [69, E], [65, E], [69, H], [67, Q],
  [65, H], [62, Q], [60, H], [60, Q],
  [65, H], [69, E], [65, E], [69, H], [67, Q],
  [72, 5], [69, Q],
  [72, H], [69, E], [65, E], [69, H], [67, Q],
  [65, H], [62, Q], [60, H], [60, Q],
  [65, H], [69, E], [65, E], [69, H], [67, Q],
  [65, 6],
]);
const graceLeft = bars(3, [
  null, F3, F3, Bb3, F3, F3, F3, C3, C3, F3, F3, Bb3, F3, F3, C3, F3, F3,
]);

// ── 스와니 강 (S. 포스터, 1851) ────────────────────────────────────────────
const swaneeStart = [
  [64, H], [62, E], [60, E], [64, E], [62, E],
  [60, Q], [72, Q], [69, E], [72, DQ],
];
const swaneeEnd = [[67, Q], [64, E], [60, E], [62, Q], [62, Q], [60, W]];
const swaneeRight = line(0, [
  ...swaneeStart, [67, H], [64, Q], [60, Q], [62, W],
  ...swaneeStart, ...swaneeEnd,
  [71, DQ], [72, E], [74, Q], [67, Q],
  [67, DQ], [69, E], [67, Q], [72, Q],
  [72, Q], [69, Q], [65, Q], [69, Q], [67, W],
  ...swaneeStart, ...swaneeEnd,
]);
const swaneeLeft = bars(4, [
  C3, [C3, F3], C3, G3, C3, [C3, F3], [C3, G3], C3,
  G3, C3, F3, C3, C3, [C3, F3], [C3, G3], C3,
]);

// ── 기쁘다 구주 오셨네 (메이슨 편곡) ───────────────────────────────────────
const joyRight = line(0, [
  [72, Q], [71, DE], [69, S], [67, DQ], [65, E], [64, Q], [62, Q], [60, DQ], [67, E],
  [69, DQ], [69, E], [71, DQ], [71, E], [72, DQ], [72, E],
  [72, E], [71, E], [69, E], [67, E], [67, DE], [65, S], [64, E], [72, E],
  [72, E], [71, E], [69, E], [67, E], [67, DE], [65, S], [64, E], [64, E],
  [64, E], [64, E], [64, E], [64, S], [65, S], [67, DQ], [65, S], [64, S],
  [62, E], [62, E], [62, E], [62, S], [64, S], [65, DQ], [64, S], [62, S],
  [60, E], [72, Q], [69, E], [67, DE], [65, S], [64, E], [65, E],
  [64, Q], [62, Q], [60, H],
]);
const joyLeft = bars(2, [
  C3, C3, [C3, G3], C3, F3, G3, C3, C3, C3, C3, C3, C3, C3, G3, G3, C3, C3, [C3, G3], C3,
]);

// ── 천국과 지옥 (캉캉 · 오펜바흐) ──────────────────────────────────────────
const canRun = [[62, E], [65, E], [64, E], [62, E]];
const canStart = [
  [60, H], ...canRun, [67, Q], [67, Q],
  [67, E], [69, E], [64, E], [65, E], [62, Q], [62, Q], ...canRun,
];
const canVerse = [
  ...canStart, [60, E], [72, E], [71, E], [69, E], [67, E], [65, E], [64, E], [62, E],
  ...canStart, [60, E], [67, E], [62, E], [64, E], [60, Q], [60, Q],
];
const canRight = line(0, twice(canVerse));
const canLeft = bars(2, twice([
  C3, G3, C3, C3, G3, G3, C3, G3, C3, G3, C3, C3, G3, G3, [C3, G3], C3,
]));

// ── 산왕의 궁전에서 (그리그) ───────────────────────────────────────────────
// 나단조 원곡을 가단조로 옮긴 주제. 원곡은 길게 이어지므로 끝은 짧게 맺었다.
const run = (...notes) => notes.map((midi) => [midi, E]);
const hallTheme = [
  ...run(69, 71, 72, 74, 76, 72), [76, Q],
  ...run(75, 71), [75, Q], ...run(74, 70), [74, Q],
  ...run(69, 71, 72, 74, 76, 72, 76, 81),
  ...run(79, 76, 72, 76), [79, H],
];
const hallHigh = [...run(64, 66, 68, 69, 71, 68), [71, Q]];
const hallAnswer = [
  ...hallHigh, ...run(72, 68), [72, Q], ...run(71, 68), [71, Q],
  ...hallHigh, ...run(72, 68), [72, Q], [71, H],
];
const hallRight = line(0, [
  ...hallTheme, ...hallTheme, ...hallAnswer, ...hallTheme, [69, Q], [69, Q], [69, H],
]);
const A5 = [52, 57];       // 미라 — 원곡처럼 3음을 뺀 받침
const hallPart = [[A5, A5], [A5, A5], [A5, A5], [C3, C3]];
const hallLeft = bars(4, [
  ...hallPart, ...hallPart, [E3, E3], [E3, E3], [E3, E3], [E3, E3], ...hallPart, [A5, A5],
]);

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
    id: 'buns',
    title: '핫 크로스 번',
    composer: '영국 전래',
    level: '가장 쉬움',
    bpm: 88,
    timeSignature: { numerator: 4, denominator: 4 },
    right: bunsRight,
    left: bunsLeft,
    note: '미·레·도 세 음뿐입니다. 셋째 마디에서 같은 음을 짧게 네 번씩 칩니다.',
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
    id: 'rhody',
    title: '로디 아주머니',
    composer: '미국 민요',
    level: '쉬움',
    bpm: 92,
    timeSignature: { numerator: 4, denominator: 4 },
    right: rhodyRight,
    left: rhodyLeft,
    note: '도~솔 다섯 음 자리 그대로입니다. 네 마디를 두 번 칩니다.',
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
    id: 'saints',
    title: '성자의 행진',
    composer: '미국 전래',
    level: '쉬움',
    bpm: 120,
    timeSignature: { numerator: 4, denominator: 4 },
    right: saintsRight,
    left: saintsLeft,
    note: '도~솔 다섯 음 자리 그대로입니다. 첫 박을 쉬고 둘째 박부터 들어갑니다.',
  },
  {
    id: 'boat',
    title: '노를 저어라',
    composer: '미국 전래',
    level: '쉬움',
    bpm: 144,
    timeSignature: { numerator: 3, denominator: 4 },
    right: boatRight,
    left: boatLeft,
    note: '셋씩 세며 칩니다. 높은 도에서 낮은 도까지 세 번씩 내려오는 곳이 재미있습니다.',
  },
  {
    id: 'chopsticks',
    title: '젓가락 행진곡',
    composer: 'E. 앨런 (1877)',
    level: '쉬움',
    bpm: 150,
    timeSignature: { numerator: 3, denominator: 4 },
    right: chopRight,
    left: chopLeft,
    note: '두 손 모두 한 음씩만 칩니다. 원래는 양손 검지로 치는 곡입니다.',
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
    id: 'farm',
    title: '맥도날드 아저씨네 농장',
    composer: '미국 전래',
    level: '보통',
    bpm: 112,
    timeSignature: { numerator: 4, denominator: 4 },
    right: farmRight,
    left: farmLeft,
    note: '엄지를 레에 두고 칩니다. 왼손에 검은건반(파♯)이 한 번씩 나옵니다.',
  },
  {
    id: 'syne',
    title: '석별의 정 (올드 랭 사인)',
    composer: '스코틀랜드 민요',
    level: '보통',
    bpm: 92,
    timeSignature: { numerator: 4, denominator: 4 },
    right: syneRight,
    left: syneLeft,
    note: '점4분음표와 8분음표가 짝을 이루는 리듬이 계속됩니다. 왼손에 시♭이 나옵니다.',
  },
  {
    id: 'lullaby',
    title: '브람스의 자장가',
    composer: '브람스',
    level: '보통',
    bpm: 84,
    timeSignature: { numerator: 3, denominator: 4 },
    right: lullabyRight,
    left: lullabyLeft,
    note: '3/4박자입니다. 낮은 도에서 높은 도로 한 옥타브를 뛰는 곳이 두 번 나옵니다.',
  },
  {
    id: 'clementine',
    title: '클레멘타인',
    composer: '미국 민요',
    level: '보통',
    bpm: 100,
    timeSignature: { numerator: 3, denominator: 4 },
    right: clemRight,
    left: clemLeft,
    note: '셋째 박의 짧은 두 음으로 시작합니다. 오른손에 시♭이 나옵니다.',
  },
  {
    id: 'jacques',
    title: '프레르 자크',
    composer: '프랑스 민요',
    level: '보통',
    bpm: 104,
    timeSignature: { numerator: 4, denominator: 4 },
    right: jacquesRight,
    left: jacquesLeft,
    note: '모든 마디를 두 번씩 칩니다. 왼손은 화음 하나만 반복합니다.',
  },
  {
    id: 'susanna',
    title: '오 수재너',
    composer: 'S. 포스터 (1848)',
    level: '보통',
    bpm: 116,
    timeSignature: { numerator: 4, denominator: 4 },
    right: susannaRight,
    left: susannaLeft,
    note: '짧은 두 음 "도 레"로 시작하는 경쾌한 곡입니다. 점4분음표 리듬이 자주 나옵니다.',
  },
  {
    id: 'home',
    title: '꿈속의 고향',
    composer: '드보르자크',
    level: '보통',
    bpm: 66,
    timeSignature: { numerator: 4, denominator: 4 },
    right: homeRight,
    left: homeLeft,
    note: '신세계 교향곡의 느린 가락입니다. 점4분음표와 8분음표를 부드럽게 이어 치세요.',
  },
  {
    id: 'pine',
    title: '소나무야',
    composer: '독일 민요',
    level: '보통',
    bpm: 80,
    timeSignature: { numerator: 3, denominator: 4 },
    right: pineRight,
    left: pineLeft,
    note: '점8분음표와 16분음표가 짝을 이루는 리듬을 익히기 좋습니다.',
  },
  {
    id: 'birthday',
    title: '생일 축하합니다',
    composer: '힐 자매',
    level: '보통',
    bpm: 100,
    timeSignature: { numerator: 3, denominator: 4 },
    right: birthdayRight,
    left: birthdayLeft,
    note: '셋째 박의 "생일" 두 음으로 시작합니다. 두 번 이어 칩니다.',
  },
  {
    id: 'grace',
    title: '어메이징 그레이스',
    composer: '미국 찬송가',
    level: '보통',
    bpm: 80,
    timeSignature: { numerator: 3, denominator: 4 },
    right: graceRight,
    left: graceLeft,
    note: '느린 3박자입니다. 길게 누르는 음을 끝까지 눌러 주세요.',
  },
  {
    id: 'swanee',
    title: '스와니 강',
    composer: 'S. 포스터 (1851)',
    level: '보통',
    bpm: 88,
    timeSignature: { numerator: 4, denominator: 4 },
    right: swaneeRight,
    left: swaneeLeft,
    note: '둘째 마디에서 도에서 높은 도로 한 옥타브를 뛰어오릅니다.',
  },
  {
    id: 'joy',
    title: '기쁘다 구주 오셨네',
    composer: 'L. 메이슨 편곡',
    level: '보통',
    bpm: 76,
    timeSignature: { numerator: 2, denominator: 4 },
    right: joyRight,
    left: joyLeft,
    note: '높은 도에서 한 음씩 내려오는 음계로 시작합니다.',
  },
  {
    id: 'canon',
    title: '캐논',
    composer: '파헬벨',
    level: '조금 어려움',
    bpm: 66,
    timeSignature: { numerator: 4, denominator: 4 },
    right: canonRight,
    left: canonLeft,
    note: '2분음표만으로 된 첫 주제를 다장조로 옮겼습니다. 두 번째에는 오른손이 두 음을 함께 칩니다.',
  },
  {
    id: 'night',
    title: '고요한 밤 거룩한 밤',
    composer: 'F. X. 그루버 (1818)',
    level: '조금 어려움',
    bpm: 84,
    timeSignature: { numerator: 3, denominator: 4 },
    right: nightRight,
    left: nightLeft,
    note: '음역이 넓어 오른손 자리를 여러 번 옮깁니다. 천천히 이어지게 쳐 보세요.',
  },
  {
    id: 'minuet',
    title: '미뉴에트 사장조',
    composer: 'C. 페촐트',
    level: '조금 어려움',
    bpm: 100,
    timeSignature: { numerator: 3, denominator: 4 },
    right: minuetRight,
    left: minuetLeft,
    note: '앞의 열여섯 마디입니다. 두 손이 서로 다른 가락을 칩니다.',
  },
  {
    id: 'cancan',
    title: '천국과 지옥 (캉캉)',
    composer: '오펜바흐',
    level: '조금 어려움',
    bpm: 116,
    timeSignature: { numerator: 2, denominator: 4 },
    right: canRight,
    left: canLeft,
    note: '빠른 8분음표가 이어집니다. 속도를 50%로 낮춰 시작해 보세요.',
  },
  {
    id: 'swan',
    title: '백조의 호수',
    composer: '차이콥스키',
    level: '조금 어려움',
    bpm: 84,
    timeSignature: { numerator: 4, denominator: 4 },
    right: swanRight,
    left: swanLeft,
    note: '가장 유명한 주제를 가단조로 옮겼습니다. 흰건반만으로 칠 수 있습니다.',
  },
  {
    id: 'green',
    title: '그린슬리브스',
    composer: '잉글랜드 민요',
    level: '조금 어려움',
    bpm: 100,
    timeSignature: { numerator: 3, denominator: 4 },
    right: greenRight,
    left: greenLeft,
    note: '음역이 넓고 검은건반(솔♯·파♯)이 섞여 나옵니다.',
  },
  {
    id: 'hall',
    title: '산왕의 궁전에서',
    composer: '그리그',
    level: '조금 어려움',
    bpm: 104,
    timeSignature: { numerator: 4, denominator: 4 },
    right: hallRight,
    left: hallLeft,
    note: '주제를 가단조로 옮기고 끝을 짧게 맺은 편곡입니다. 느리게 시작해 점점 빠르게 쳐 보세요.',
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
    note: '첫 여덟 마디입니다. 검은건반(레♯·솔♯)이 여러 번 나오고, 두 손이 번갈아 이어 칩니다.',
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
