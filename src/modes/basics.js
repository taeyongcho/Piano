// 첫걸음 — 전자피아노가 없어도 컴퓨터 자판만으로 기초를 순서대로 익히는 모드.
//
// 설계 의도
//  1) 자판 기준 옥타브를 3으로 고정한다. 그러면 아랫줄(Z~M)이 왼손, 윗줄(Q~O)이
//     오른손이 되어 실제 피아노와 손 위치가 같다. 화면 건반도 자판이 닿는
//     C3–D5 만 보여 주어 "화면 건반 = 내 자판" 이 되게 한다.
//  2) 모든 레슨에 운지 번호를 붙인다. 나중에 실제 피아노로 옮겨 갈 때
//     그대로 쓸 수 있는 손가락 습관을 처음부터 들이는 것이 목적이다.
//  3) 조성은 다장조(흰건반)만. 검은건반은 이 모드에서 다루지 않는다.

import { h, panel, button, flashArea } from '../ui.js';
import { renderStaff } from '../staff.js';
import { noteLabel, wrongNoteMessage } from '../theory.js';
import { typingKeyHints } from '../keymap.js';
import { SequenceRunner } from '../sequence.js';

/** 이 모드에서 쓰는 자판 기준 옥타브. 아랫줄 = C3(왼손), 윗줄 = C4(오른손). */
export const TYPING_OCTAVE = 3;

/** 왼손/오른손을 가르는 기준. 가운데 도부터 오른손. */
const SPLIT = 60;

/** 자판이 닿는 범위. 화면 건반을 여기에 맞춘다. */
export const RANGE = [48, 74];

const FINGER_NAMES = { 1: '엄지', 2: '검지', 3: '중지', 4: '약지', 5: '새끼' };

const C4 = 60, D4 = 62, E4 = 64, F4 = 65, G4 = 67, A4 = 69, B4 = 71, C5 = 72, D5 = 74;
const C3 = 48, D3 = 50, E3 = 52, F3 = 53, G3 = 55;

/**
 * 레슨마다 꼭 필요한 만큼만 건반을 보여 준다. 13단계 전체(C3–D5)를 늘 띄우면
 * 폰에서는 흰건반이 20px 남짓이라 손가락으로 누르기 어렵다. 쓰지 않는 자리를
 * 빼면 같은 화면에서 건반이 두 배 가까이 넓어진다.
 * 양 끝은 도(C)에 맞추고, 너무 좁아 보이지 않게 최소 한 옥타브는 남긴다.
 */
export function lessonRange(steps) {
  const notes = steps.flatMap((s) => s.notes);
  const low = Math.min(...notes);
  const high = Math.max(...notes);
  let lowC = low - (((low % 12) + 12) % 12);
  let highC = high % 12 === 0 ? high : high + (12 - (high % 12));
  if (highC - lowC < 12) highC = lowC + 12;
  // 자판이 닿는 범위 밖으로는 넓히지 않는다. 그래야 글자 안내와 어긋나지 않는다.
  lowC = Math.max(RANGE[0], lowC);
  highC = Math.min(RANGE[1], highC);
  if (highC - lowC < 12) lowC = Math.max(RANGE[0], highC - 12);
  return [lowC, highC];
}

/** [음, 운지] 목록을 한 음씩 짚는 스텝으로. */
const line = (pairs) => pairs.map(([midi, finger]) => ({ notes: [midi], fingers: [finger] }));

/** [[음, 운지], ...] 를 한 번에 누르는 한 스텝으로. 낮은음부터 적는다. */
const together = (pairs) => ({ notes: pairs.map((p) => p[0]), fingers: pairs.map((p) => p[1]) });

export const LESSONS = [
  {
    id: 'find-c',
    title: '가운데 도 찾기',
    goal: '오른손 엄지로 가운데 도를 네 번',
    about: '검은건반이 두 개씩 붙은 묶음을 찾으세요. 그 왼쪽 흰건반이 "도" 입니다. 건반 한가운데 쪽 도가 가운데 도(C4) 입니다.',
    keyTip: '자판은 윗줄 Q.',
    pianoTip: '도가 여럿이라면 왼쪽 끝부터 세어 보세요. 61건반은 세 번째, 88건반은 네 번째 도가 가운데 도입니다.',
    steps: line([[C4, 1], [C4, 1], [C4, 1], [C4, 1]]),
  },
  {
    id: 'do-re-mi',
    title: '도 레 미',
    goal: '엄지·검지·중지로 세 음 오르내리기',
    about: '손가락을 하나씩 옮기지 말고, 세 손가락을 건반 위에 올려 둔 채로 번호대로만 누르세요.',
    keyTip: '자판 Q W E 가 나란히 있는 것과 같습니다.',
    steps: line([[C4, 1], [D4, 2], [E4, 3], [E4, 3], [D4, 2], [C4, 1]]),
  },
  {
    id: 'five-right',
    title: '도 레 미 파 솔 (오른손)',
    goal: '다섯 손가락을 제자리에 놓기',
    about: '오른손 다섯 손가락을 도–레–미–파–솔에 한 번에 올려 둡니다. 이 자리를 "도 자리" 라고 부르며, 앞으로 거의 모든 레슨이 여기서 시작합니다.',
    steps: line([[C4, 1], [D4, 2], [E4, 3], [F4, 4], [G4, 5]]),
  },
  {
    id: 'up-down',
    title: '올라갔다 내려오기',
    goal: '손을 움직이지 않고 1-2-3-4-5-4-3-2-1',
    about: '손목과 팔은 가만히, 손가락만 움직입니다. 메트로놈을 느리게(60 BPM 정도) 켜고 한 박에 한 음씩 쳐 보세요.',
    steps: line([[C4, 1], [D4, 2], [E4, 3], [F4, 4], [G4, 5], [F4, 4], [E4, 3], [D4, 2], [C4, 1]]),
  },
  {
    id: 'skip',
    title: '건너뛰기 — 도 미 솔',
    goal: '1·3·5번 손가락만 쓰기',
    about: '한 칸씩이 아니라 한 칸 건너 짚습니다. 쓰지 않는 2·4번 손가락은 건반에 올린 채 힘을 빼 두세요. 이 모양이 그대로 "도미솔 화음" 이 됩니다.',
    steps: line([[C4, 1], [E4, 3], [G4, 5], [G4, 5], [E4, 3], [C4, 1]]),
  },
  {
    id: 'plane-a',
    title: '비행기 ① — 미레도레 미미미',
    goal: '첫 곡의 앞 두 마디',
    about: '"떴다 떴다 비행기" 의 앞부분입니다. 도 자리에서 손을 전혀 옮기지 않고 칠 수 있습니다.',
    steps: line([[E4, 3], [D4, 2], [C4, 1], [D4, 2], [E4, 3], [E4, 3], [E4, 3]]),
  },
  {
    id: 'plane-b',
    title: '비행기 ② — 레레레 미솔솔',
    goal: '뒤 두 마디',
    about: '마지막 두 음은 5번 손가락(솔)으로 뜁니다. 3번에서 5번으로 건너갈 때 손목이 따라 흔들리지 않게 하세요.',
    steps: line([[D4, 2], [D4, 2], [D4, 2], [E4, 3], [G4, 5], [G4, 5]]),
  },
  {
    id: 'plane-all',
    title: '비행기 — 한 줄 전체',
    goal: '①과 ②를 이어서',
    about: '처음으로 끝까지 치는 곡입니다. 틀려도 멈추지 말고, 느려도 좋으니 한 번에 끝까지 가 보세요.',
    steps: line([
      [E4, 3], [D4, 2], [C4, 1], [D4, 2], [E4, 3], [E4, 3], [E4, 3],
      [D4, 2], [D4, 2], [D4, 2], [E4, 3], [G4, 5], [G4, 5],
    ]),
  },
  {
    id: 'five-left',
    title: '도 레 미 파 솔 (왼손)',
    goal: '왼손은 번호가 거꾸로',
    about: '왼손은 새끼손가락(5번)이 도, 엄지(1번)가 솔입니다. 번호가 오른손과 반대인 것이 처음엔 가장 헷갈립니다.',
    keyTip: '자판은 아랫줄 Z X C V B.',
    steps: line([[C3, 5], [D3, 4], [E3, 3], [F3, 2], [G3, 1], [F3, 2], [E3, 3], [D3, 4], [C3, 5]]),
  },
  {
    id: 'plane-left',
    title: '왼손으로 비행기',
    goal: '같은 곡을 왼손으로',
    about: '선율은 같고 손가락 번호만 뒤집힙니다. 오른손으로 익힌 곡을 왼손으로 옮기면 양손 연주가 훨씬 쉬워집니다.',
    steps: line([
      [E3, 3], [D3, 4], [C3, 5], [D3, 4], [E3, 3], [E3, 3], [E3, 3],
      [D3, 4], [D3, 4], [D3, 4], [E3, 3], [G3, 1], [G3, 1],
    ]),
  },
  {
    id: 'hands-together',
    title: '양손 함께 — 도 레 미 파 솔',
    goal: '두 손을 같은 리듬으로',
    about: '두 손이 한 옥타브 떨어져 같은 음을 칩니다. 두 손이 정확히 같이 닿는 느낌에 집중하세요.',
    keyTip: '아랫줄과 윗줄을 동시에 누르면 됩니다 (예: Z + Q).',
    steps: [
      together([[C3, 5], [C4, 1]]),
      together([[D3, 4], [D4, 2]]),
      together([[E3, 3], [E4, 3]]),
      together([[F3, 2], [F4, 4]]),
      together([[G3, 1], [G4, 5]]),
      together([[F3, 2], [F4, 4]]),
      together([[E3, 3], [E4, 3]]),
      together([[D3, 4], [D4, 2]]),
      together([[C3, 5], [C4, 1]]),
    ],
  },
  {
    id: 'triads',
    title: '화음 — 도미솔 · 파라도 · 솔시레',
    goal: '세 음을 한 번에',
    about: '모두 1·3·5번 손가락 모양 그대로, 손만 통째로 옮깁니다. 이 세 화음(I·IV·V)만으로도 동요 반주가 됩니다.',
    steps: [
      together([[C4, 1], [E4, 3], [G4, 5]]),
      together([[F4, 1], [A4, 3], [C5, 5]]),
      together([[G4, 1], [B4, 3], [D5, 5]]),
      together([[C4, 1], [E4, 3], [G4, 5]]),
    ],
  },
  {
    id: 'triads-hands',
    title: '왼손 베이스 + 오른손 화음',
    goal: '반주 모양 완성',
    about: '왼손은 화음의 뿌리음 하나만 낮게 받칩니다. 네 음을 정확히 같이 누르는 것이 이 레슨의 전부입니다.',
    keyTip: '자판으로는 네 키를 동시에 눌러야 해서 자판 종류에 따라 안 먹을 수 있습니다. 그건 자판 한계이지 연주가 틀린 게 아닙니다.',
    steps: [
      together([[C3, 5], [C4, 1], [E4, 3], [G4, 5]]),
      together([[F3, 2], [F4, 1], [A4, 3], [C5, 5]]),
      together([[G3, 1], [G4, 1], [B4, 3], [D5, 5]]),
      together([[C3, 5], [C4, 1], [E4, 3], [G4, 5]]),
    ],
  },
];

const DONE_KEY = 'piano.basics.done.v1';
const loadDone = () => {
  try { return new Set(JSON.parse(localStorage.getItem(DONE_KEY) || '[]')); }
  catch { return new Set(); }
};
const saveDone = (done) => {
  try { localStorage.setItem(DONE_KEY, JSON.stringify([...done])); } catch { /* 무시 */ }
};

export default {
  id: 'basics',
  title: '첫걸음',
  icon: '🌱',
  hint: (ctx) => (ctx.typingOnly()
    ? '전자피아노가 없어도 됩니다. 아랫줄(Z X C V B)이 왼손, 윗줄(Q W E R T)이 오른손이고, 지금 눌러야 할 건반이 아래 건반에서 초록색으로 켜집니다.'
    : ctx.input.inputs.length
      ? '아래 건반에서 초록색으로 켜진 자리를 피아노에서 치면 다음으로 넘어갑니다.'
      : '전자피아노가 없어도 됩니다. 아래 건반에서 초록색으로 켜진 자리를 손가락으로 누르면 다음으로 넘어갑니다.'),

  mount(root, ctx) {
    const done = loadDone();
    // 아직 못 끝낸 첫 레슨에서 시작한다.
    let index = Math.max(0, LESSONS.findIndex((l) => !done.has(l.id)));
    if (index === -1 || index >= LESSONS.length) index = 0;

    const prevOctave = ctx.input.keyboardOctave;
    ctx.input.setKeyboardOctave(TYPING_OCTAVE);
    ctx.setKeyboardRange(RANGE[0], RANGE[1]);

    const hints = typingKeyHints(TYPING_OCTAVE);
    const timers = [];
    const clearTimers = () => { timers.forEach(clearTimeout); timers.length = 0; };

    const listEl = h('div', { class: 'lesson-list' });
    const titleEl = h('h2', { class: 'panel-title' }, '');
    const goalEl = h('p', { class: 'lesson-goal' }, '');
    const aboutEl = h('p', { class: 'lesson-about' }, '');
    const tipBox = h('details', { class: 'lesson-tip' },
      h('summary', {}, '어떻게 치나요?'), aboutEl);
    if (!ctx.touchPrimary) tipBox.open = true;
    const noteEl = h('div', { class: 'huge' }, '—');
    const subEl = h('div', { class: 'sub' }, '');
    const progressBar = h('div', { class: 'progress-fill' });
    const staffEl = h('div', { class: 'staff-wrap big' });
    const flash = flashArea();
    const resultEl = h('div', { class: 'result' });
    const nextBtn = button('다음 레슨 →', () => go(index + 1));

    const runner = new SequenceRunner({
      onStep: showStep,
      onError: ({ midi, expected }) => {
        ctx.keyboard.flash(expected, 500);
        ctx.keyboard.press(midi, 'wrong');
        subEl.textContent = wrongNoteMessage(midi, expected, nameOf, describe(expected));
        subEl.classList.add('is-error');
      },
      onDone: finish,
    });

    const style = () => (ctx.settings.labelStyle === 'off' ? 'solfege' : ctx.settings.labelStyle);
    const nameOf = (midi) => noteLabel(midi, { style: style() });
    const handOf = (midi) => (midi < SPLIT ? '왼손' : '오른손');

    /** 큰 글씨. 양손이면 왼손 / 오른손을 나눠 보여 준다. */
    function describe(notes = []) {
      if (!notes.length) return '—';
      const left = notes.filter((m) => m < SPLIT).map(nameOf);
      const right = notes.filter((m) => m >= SPLIT).map(nameOf);
      return [left.join(' '), right.join(' ')].filter(Boolean).join('  |  ');
    }

    /** "오른손 3번(중지) · 자판 E" 같은 안내 문구. 양손이면 손별로 나눠 적는다. */
    function instruction(step) {
      const parts = new Map();
      step.notes.forEach((midi, i) => {
        const hand = handOf(midi);
        if (!parts.has(hand)) parts.set(hand, []);
        parts.get(hand).push({ finger: step.fingers[i], key: hints.get(midi) });
      });
      const hands = [...parts].map(([hand, items]) => {
        const nums = items.map((it) => `${it.finger}번`).join('·');
        const only = items.length === 1 ? `(${FINGER_NAMES[items[0].finger]})` : '';
        return `${hand} ${nums}${only}`;
      });
      // 자판 글자를 안 보여 주는 중이면(폰이거나 직접 끈 경우) 자판 얘기를 꺼내지 않는다.
      // 그럴 땐 아래 건반에서 초록색으로 켜진 자리를 누르면 된다.
      if (!ctx.typingOnly()) return hands.join(' · ');
      const keys = step.notes.map((m) => hints.get(m)).filter(Boolean).join(' + ');
      return keys ? `${hands.join(' · ')} · 자판 ${keys}` : hands.join(' · ');
    }

    function showStep(step) {
      progressBar.style.width = `${runner.progress * 100}%`;
      if (!step) return;
      noteEl.textContent = describe(step.notes);
      subEl.textContent = instruction(step);
      subEl.classList.remove('is-error');
      ctx.keyboard.setTargets(step.notes);
      drawStaff();
    }

    function drawStaff() {
      const lesson = LESSONS[index];
      renderStaff(staffEl, {
        clef: lesson.steps.some((s) => s.notes.some((m) => m < SPLIT))
          && lesson.steps.some((s) => s.notes.some((m) => m >= SPLIT)) ? 'grand' : 'auto',
        sig: 0,
        split: SPLIT,
        groups: lesson.steps.map((s, i) => ({
          notes: s.notes,
          fingers: s.fingers,
          state: runner.finished ? 'ok' : i === runner.index ? 'pending' : i < runner.index ? 'ok' : 'dim',
        })),
      });
    }

    function finish(summary) {
      ctx.keyboard.setTargets([]);
      progressBar.style.width = '100%';
      noteEl.textContent = '잘했어요!';
      subEl.classList.remove('is-error');
      const lesson = LESSONS[index];
      subEl.textContent = summary.errors === 0
        ? '한 번도 틀리지 않았습니다.'
        : `틀린 횟수 ${summary.errors}회 — 한 번 더 하면 더 좋아집니다.`;
      done.add(lesson.id);
      saveDone(done);
      ctx.stats.record({ correct: summary.hits, attempts: summary.hits + summary.errors });
      renderList();
      drawStaff();
      const last = index === LESSONS.length - 1;
      resultEl.replaceChildren(h('div', { class: 'row gap' },
        last
          ? h('span', { class: 'hint-inline' }, '기초 레슨을 모두 끝냈습니다. 이제 "곡 연습" 에서 쉬운 곡부터 쳐 보세요.')
          : nextBtn,
      ));
      flash.show(last ? '전체 완주!' : '레슨 완료!', 'ok', 2000);
    }

    function renderAbout() {
      const { about, keyTip, pianoTip } = LESSONS[index];
      const tip = ctx.typingOnly() ? keyTip : ctx.input.inputs.length ? pianoTip : '';
      aboutEl.textContent = tip ? `${about} ${tip}` : about;
    }

    // 피아노를 꽂거나 자판 글자를 끄면 안내 문구도 바로 따라 바뀐다.
    for (const event of ['devices', 'keyhints']) {
      ctx.on(event, () => { renderAbout(); if (runner.current) subEl.textContent = instruction(runner.current); });
    }

    function go(next) {
      if (next < 0 || next >= LESSONS.length) return;
      index = next;
      const lesson = LESSONS[index];
      clearTimers();
      titleEl.textContent = `${index + 1}. ${lesson.title}`;
      goalEl.textContent = lesson.goal;
      renderAbout();
      const [low, high] = lessonRange(lesson.steps);
      ctx.setKeyboardRange(low, high);
      resultEl.replaceChildren();
      runner.load(lesson.steps.map((s) => ({ ...s })));
      renderList();
      drawStaff();
    }

    function renderList() {
      listEl.replaceChildren(...LESSONS.map((lesson, i) => h('button', {
        class: `lesson-chip${i === index ? ' is-active' : ''}${done.has(lesson.id) ? ' is-done' : ''}`,
        type: 'button',
        onClick: () => go(i),
      }, h('span', { class: 'lesson-num' }, done.has(lesson.id) ? '✓' : String(i + 1)), lesson.title)));
    }

    function playAll() {
      clearTimers();
      const steps = LESSONS[index].steps;
      steps.forEach((step, i) => {
        timers.push(setTimeout(() => ctx.synth.playNotes(step.notes, { duration: 0.42 }), i * 520));
      });
    }

    ctx.on('noteon', ({ midi, time }) => { if (!runner.finished) runner.noteOn(midi, time); });
    ctx.on('noteoff', ({ midi }) => runner.noteOff(midi));

    // 연습 화면을 먼저, 레슨 목록을 아래에. 목록이 위에 있으면 큰 글씨와 악보가
    // 아래 건반 바에 가려 스크롤해야 보인다.
    root.append(
      h('section', { class: 'panel lesson-panel' },
        titleEl,
        goalEl,
        tipBox,
        h('div', { class: 'readout' }, noteEl, subEl, resultEl),
        h('div', { class: 'progress' }, progressBar),
        staffEl,
        flash,
        h('div', { class: 'row gap' },
          button('처음부터', () => go(index), { variant: 'primary' }),
          button('들려주기', playAll),
          button('← 이전', () => go(index - 1)),
          button('다음 →', () => go(index + 1)),
        ),
      ),
      panel('레슨 고르기', listEl),
    );

    go(index);

    return () => {
      clearTimers();
      ctx.keyboard.setTargets([]);
      ctx.resetKeyboardRange();
      ctx.input.setKeyboardOctave(prevOctave);
    };
  },
};
