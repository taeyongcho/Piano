// 곡 연습 — MIDI 파일이나 기본 곡을 떨어지는 노트로 따라 친다.
// 왼손/오른손을 나눠 연습할 수 있고, 운지 번호를 함께 보여준다.

import { h, panel, field, select, button, toggle, flashArea } from '../ui.js';
import { parseMidiFile } from '../midifile.js';
import { assignHands, groupIntoEvents, findSplitPoint } from '../hands.js';
import { annotateFingering } from '../fingering.js';
import { BUILT_IN_SONGS, buildSong } from '../songs.js';
import { FallingNotes } from '../falling.js';
import { computeKeyLayout } from '../keyboard.js';
import { noteLabel, wrongNoteMessage } from '../theory.js';
import { barAt, worstPassage } from '../trouble.js';
import { bestTypingOctave, typingKeyHints } from '../keymap.js';

const HIT_WINDOW = 0.4;   // 따라치기에서 정답으로 쳐주는 시간 폭(초)

const EARLY_WINDOW = 0.3; // 기다림에서 박자보다 이만큼(초) 일찍 친 음까지 받아 준다

const DONE_KEY = 'piano.songs.done.v1';
const LAST_KEY = 'piano.songs.last.v1';
const recall = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const remember = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 무시 */ } };

const formatTime = (seconds) => {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export default {
  id: 'song',
  title: '곡 연습',
  icon: '🎬',
  hint: 'MIDI 파일을 끌어다 놓거나 기본 곡을 골라, 떨어지는 노트를 따라 쳐보세요.',

  mount(root, ctx) {
    // 곡에 맞춰 자판 옥타브를 옮기므로, 모드를 떠날 때 되돌리려고 기억해 둔다.
    const typingOctaveBefore = ctx.input.keyboardOctave;
    const state = {
      raw: null,
      notes: [],
      events: [],
      time: 0,
      playing: false,
      speed: 1,
      practiceMode: 'wait',   // listen | wait | play
      hand: 'both',           // both | right | left
      showFingering: true,
      loopA: null,
      loopB: null,
      handStrategy: 'auto',
      splitPoint: 60,
      leftTracks: null,
      handLabel: '',
    };

    const runtime = {
      raf: 0,
      lastFrame: 0,
      playIndex: 0,
      waitIndex: 0,
      waiting: null,
      countIn: 0,            // 따라치기를 시작하기 전에 세는 남은 시간(초)
      fromStart: false,      // 처음부터 친 것인지 — 완주 표시는 그때만 한다
      satisfied: new Set(),
      sounding: new Map(),   // note → true (신시사이저가 내고 있는 음)
      score: { hits: 0, misses: 0, wrong: 0, timingSum: 0 },
      trouble: new Map(),    // 마디 → 틀리거나 놓친 횟수
    };

    // ── 화면 ────────────────────────────────────────────────────────────────
    const canvas = h('canvas', { class: 'falling-canvas' });
    const dropHint = h('div', { class: 'falling-hint' }, 'MIDI 파일을 이곳에 끌어다 놓으세요');
    const laneMessage = h('div', { class: 'lane-message' });
    const resultEl = h('div', { class: 'song-result' });
    const dropZone = h('div', { class: 'falling-wrap' }, canvas, dropHint, laneMessage, resultEl);
    let laneTimer = 0;
    /** 노트 길 위에 띄우는 안내. 피아노를 치는 동안 눈이 가는 곳이 여기라서다. */
    function showInLane(text, kind, ms = 1400) {
      clearTimeout(laneTimer);
      laneMessage.textContent = text;
      laneMessage.className = `lane-message is-visible ${kind}`;
      if (ms) laneTimer = setTimeout(() => laneMessage.classList.remove('is-visible'), ms);
    }
    const titleEl = h('div', { class: 'song-title' }, '곡을 고르세요');
    const metaEl = h('div', { class: 'sub' }, '');
    const timeEl = h('span', { class: 'song-time' }, '0:00 / 0:00');
    const progressFill = h('div', { class: 'progress-fill' });
    const loopBand = h('div', { class: 'loop-band' });
    const progress = h('div', { class: 'progress song-progress' }, loopBand, progressFill);
    const playBtn = button('▶ 재생', togglePlay, { variant: 'primary' });
    const endLoopBtn = button('구간 반복 끝내기', () => setLoop(null, null), { hidden: true });
    const flash = flashArea();
    const scoreEl = h('div', { class: 'stats-row' });
    const handInfo = h('span', { class: 'hint-inline' }, '');
    const autoInfo = h('span', {}, '');
    const legend = h('div', { class: 'hand-legend' },
      h('span', { class: 'swatch swatch-left' }), '왼손',
      h('span', { class: 'swatch swatch-right' }), '오른손',
      autoInfo);
    const speedLabel = h('span', { class: 'pill' }, '100%');
    const fileInput = h('input', { type: 'file', accept: '.mid,.midi,audio/midi', class: 'hidden-input', onChange: onFilePicked });

    const falling = new FallingNotes(canvas);
    falling.alignTo(ctx.keyboard.el);   // 노트가 실제 건반 바로 위로 떨어지도록

    // ── 곡 불러오기 ─────────────────────────────────────────────────────────
    function loadParsed(parsed) {
      state.raw = parsed;
      state.leftTracks = null;
      state.handStrategy = 'auto';
      stop();
      state.time = 0;
      setLoop(null, null);
      applyHands();
      titleEl.textContent = parsed.name || '이름 없는 곡';
      const parts = [];
      if (parsed.level) parts.push(parsed.level);
      if (parsed.composer) parts.push(parsed.composer);
      parts.push(formatTime(parsed.duration));
      parts.push(`${parsed.notes.length}음`);
      parts.push(`♩=${parsed.bpm}`);
      metaEl.textContent = parts.join(' · ') + (parsed.note ? ` — ${parsed.note}` : '');
      renderTrackControls();
      dropHint.style.display = 'none';
      flash.show(`${parsed.name || '곡'} 준비 완료`, 'ok');
    }

    function applyHands() {
      if (!state.raw) return;
      const options = state.leftTracks
        ? { leftTracks: state.leftTracks }
        : state.handStrategy === 'pitch'
          ? { strategy: 'pitch', splitPoint: state.splitPoint }
          : { strategy: 'auto' };
      const result = assignHands(state.raw, options);
      state.notes = result.notes;
      state.handLabel = result.label;
      if (result.strategy === 'pitch') state.splitPoint = result.splitPoint;

      // 손별로 운지를 계산한다. 왼손과 오른손은 서로 다른 흐름이므로 따로 본다.
      for (const hand of ['right', 'left']) {
        const handNotes = state.notes.filter((n) => n.hand === hand);
        if (handNotes.length) annotateFingering(groupIntoEvents(handNotes), hand);
      }

      handInfo.textContent = `${state.handLabel} · 오른손 ${state.notes.filter((n) => n.hand === 'right').length}음 / 왼손 ${state.notes.filter((n) => n.hand === 'left').length}음`;

      const low = Math.min(...state.notes.map((n) => n.midi));
      const high = Math.max(...state.notes.map((n) => n.midi));
      ctx.setKeyboardRange(Math.max(21, low - 2), Math.min(108, high + 2));
      falling.setLayout(computeKeyLayout(Math.max(21, low - 2), Math.min(108, high + 2)));
      falling.setNotes(state.notes);
      falling.setOptions({
        beatSeconds: 60 / (state.raw.bpm || 120),
        beatsPerBar: state.raw.timeSignature?.numerator ?? 4,
        showFingering: state.showFingering,
      });
      rebuildPractice();
    }

    const practicedNotes = () => (state.hand === 'both'
      ? state.notes
      : state.notes.filter((n) => n.hand === state.hand));

    function rebuildPractice() {
      const practiced = practicedNotes();
      alignTypingKeys(practiced);
      collectEvents(practiced);
    }

    /**
     * 직접 칠 음을 모은다. 자판이 안 닿는 음은 앱이 대신 친다 — 안 그러면
     * 기다림 모드가 칠 수 없는 음을 영영 기다리며 멈춰 버린다.
     */
    function collectEvents(practiced = practicedNotes()) {
      const reachable = ctx.typingOnly() ? typingKeyHints(ctx.input.keyboardOctave) : null;
      for (const note of state.notes) note.auto = false;
      for (const note of practiced) note.auto = reachable !== null && !reachable.has(note.midi);
      const autoCount = practiced.filter((n) => n.auto).length;
      autoInfo.textContent = autoCount ? ` · 흐린 음 ${autoCount}개는 자판이 안 닿아 앱이 대신 칩니다` : '';
      state.events = groupIntoEvents(practiced.filter((n) => !n.auto));
      resetRuntime();
    }

    /**
     * 자판 기준 옥타브를 지금 쳐야 할 음에 맞춘다.
     * 이걸 안 하면 곡 음역에 맞춰 건반이 잘렸을 때 정작 눌러야 할 건반에
     * 자판 글자가 안 붙어, 전자피아노 없이 연습할 수가 없다.
     * 양손일 때는 오른손(멜로디)을 먼저 맞추고 남는 자리로 왼손을 담는다.
     */
    function alignTypingKeys(practiced) {
      if (!practiced.length) return;
      const pitches = (hand) => practiced.filter((n) => n.hand === hand).map((n) => n.midi);
      const right = pitches('right');
      const left = pitches('left');
      const octave = state.hand === 'left'
        ? bestTypingOctave(left.length ? left : practiced.map((n) => n.midi))
        : bestTypingOctave(right.length ? right : practiced.map((n) => n.midi), left);
      if (octave !== null) ctx.input.setKeyboardOctave(octave);
    }

    // 옥타브를 직접 옮기거나, 피아노를 꽂거나, 자판 글자를 끄면 칠 수 있는 음이 달라진다.
    for (const event of ['octave', 'devices', 'keyhints']) {
      ctx.on(event, () => { if (state.raw) collectEvents(); });
    }

    function resetRuntime() {
      hideResult();
      ctx.keyboard.setTargets([]);
      runtime.trouble.clear();
      runtime.playIndex = 0;
      runtime.waitIndex = 0;
      runtime.waiting = null;
      runtime.satisfied.clear();
      releaseAllSounding();
      for (const note of state.notes) { note.judged = false; note.hit = false; }
      runtime.score = { hits: 0, misses: 0, wrong: 0, timingSum: 0 };
      // 현재 시각보다 앞선 음표는 이미 지나간 것으로 표시한다.
      while (runtime.playIndex < state.notes.length && state.notes[runtime.playIndex].start < state.time) runtime.playIndex++;
      while (runtime.waitIndex < state.events.length && state.events[runtime.waitIndex].start < state.time - 0.001) runtime.waitIndex++;
      updateScore();
    }

    async function onFilePicked(event) {
      const file = event.target.files?.[0];
      if (file) await loadFile(file);
      event.target.value = '';
    }

    async function loadFile(file) {
      try {
        const parsed = parseMidiFile(await file.arrayBuffer());
        if (!parsed.notes.length) throw new Error('이 파일에는 음표가 없습니다.');
        parsed.name = parsed.name || file.name.replace(/\.midi?$/i, '');
        loadParsed(parsed);
        songPicker.value = '';
      } catch (err) {
        flash.show(`불러오지 못했습니다: ${err.message}`, 'err', 4000);
      }
    }

    // ── 재생 ────────────────────────────────────────────────────────────────
    function togglePlay() {
      if (!state.raw) { flash.show('먼저 곡을 고르세요', 'warn'); return; }
      // 끝까지 간 뒤 다시 누르면 처음부터. 안 그러면 곧바로 또 끝나면서 기록만 한 번 더 쌓인다.
      if (!state.playing && state.time >= state.raw.duration) seek(state.loopA ?? 0);
      hideResult();
      state.playing = !state.playing;
      if (state.playing) {
        ctx.synth.ensure();
        bringLaneIntoView();
        if (state.time < 0.01) runtime.fromStart = true;
        if (state.practiceMode === 'play') runtime.countIn = beatSeconds() * beatsPerBar();
      } else {
        cancelCountIn();
      }
      if (!state.playing) releaseAllSounding();
      playBtn.textContent = state.playing ? '⏸ 멈춤' : '▶ 재생';
    }

    /** 노트 길의 아래 끝(칠 순간을 알리는 선)이 건반 바에 가리지 않게 맞춘다. */
    function bringLaneIntoView() {
      const lane = dropZone.getBoundingClientRect();
      const gap = lane.bottom - ctx.keyboard.el.parentElement.getBoundingClientRect().top;
      if (gap > 0 || lane.top < 0) window.scrollBy({ top: gap, behavior: 'smooth' });
    }

    const beatSeconds = () => 60 / (state.raw?.bpm || 120);
    const beatsPerBar = () => state.raw?.timeSignature?.numerator || 4;

    function cancelCountIn() {
      if (!runtime.countIn) return;
      runtime.countIn = 0;
      laneMessage.classList.remove('is-visible');
    }

    /** 한 마디를 세어 준다. 마우스에서 손을 떼고 건반에 올릴 시간이 없으면 첫 음을 늘 놓친다. */
    function countDown(step) {
      const beat = beatSeconds();
      const shown = laneMessage.classList.contains('is-count') ? Number(laneMessage.textContent) : 0;
      const left = Math.ceil(runtime.countIn / beat - 1e-6);
      if (left !== shown) {
        showInLane(String(left), 'is-count', 0);
        ctx.synth.click(ctx.synth.ensure().currentTime, left === beatsPerBar());
      }
      runtime.countIn = Math.max(0, runtime.countIn - step);
      if (!runtime.countIn) laneMessage.className = 'lane-message';
    }

    function stop() {
      cancelCountIn();
      state.playing = false;
      playBtn.textContent = '▶ 재생';
      releaseAllSounding();
    }

    function seek(time) {
      runtime.fromStart = time <= 0;
      state.time = Math.max(0, Math.min(time, (state.raw?.duration ?? 0)));
      resetRuntime();
    }

    function releaseAllSounding() {
      for (const note of runtime.sounding.keys()) ctx.synth.noteOff(note.midi, true);
      runtime.sounding.clear();
    }

    /** 이 음표를 앱이 대신 쳐줘야 하는가? */
    function isAccompaniment(note) {
      if (state.practiceMode === 'listen' || note.auto) return true;
      return state.hand !== 'both' && note.hand !== state.hand;
    }

    function advance(dt) {
      const step = dt * state.speed;
      if (runtime.countIn > 0) { countDown(step); return; }
      const next = state.time + step;

      // 기다림 모드: 쳐야 할 차례에서 시간을 붙잡는다.
      if (state.practiceMode === 'wait') {
        const event = state.events[runtime.waitIndex];
        // 구간 반복 중이면 구간 밖의 음은 기다리지 않고 처음으로 돌아간다.
        const beyondLoop = event && state.loopB !== null && event.start >= state.loopB - 0.001;
        if (event && !beyondLoop && next >= event.start) {
          state.time = event.start;
          if (!runtime.waiting) {
            runtime.waiting = event;   // 일찍 쳐 둔 음은 satisfied 에 남아 있다
            playHeadNotesUpTo(event.start);
          }
          return;
        }
      }

      state.time = next;
      playHeadNotesUpTo(state.time);

      if (state.practiceMode === 'play') judgeMissed();

      if (state.loopB !== null && state.time >= state.loopB) {
        repeatLoop();
        return;
      }
      if (state.time > (state.raw?.duration ?? 0) + 0.8) finish();
    }

    /** 재생 머리가 지나간 반주 음을 소리 내고, 끝난 음은 끈다. */
    function playHeadNotesUpTo(time) {
      while (runtime.playIndex < state.notes.length && state.notes[runtime.playIndex].start <= time) {
        const note = state.notes[runtime.playIndex++];
        if (!isAccompaniment(note)) continue;
        ctx.synth.noteOn(note.midi, note.velocity ?? 80);
        runtime.sounding.set(note, true);
      }
      for (const note of [...runtime.sounding.keys()]) {
        if (note.end <= time) {
          ctx.synth.noteOff(note.midi, true);
          runtime.sounding.delete(note);
        }
      }
    }

    function judgeMissed() {
      for (const event of state.events) {
        if (event.start + HIT_WINDOW >= state.time) break;
        for (const note of event.notes) {
          if (note.judged) continue;
          note.judged = true;
          runtime.score.misses++;
          markTrouble(note.start);
        }
      }
      updateScore();
    }

    function finish() {
      stop();
      recordScore();
      state.time = state.raw?.duration ?? 0;
      const played = runtime.score.hits > runtime.score.misses;   // 켜 놓기만 한 것은 치지 않은 것으로 본다
      if (runtime.fromStart && played && state.practiceMode !== 'listen' && state.raw?.id) {
        const done = new Set(recall(DONE_KEY, []));
        done.add(state.raw.id);
        remember(DONE_KEY, [...done]);
        labelSongs();
      }
      showResult();
    }

    /** 맞게 친 비율의 분모. 기다림에서는 놓치는 음이 없으므로 틀린 음으로 따진다. */
    const attempts = () => runtime.score.hits + (state.practiceMode === 'wait' ? runtime.score.wrong : runtime.score.misses);
    const accuracy = () => (attempts() ? Math.round((runtime.score.hits / attempts()) * 100) : null);
    const recordScore = () => ctx.stats.record({ correct: runtime.score.hits, attempts: attempts() });

    // ── 막힌 곳과 구간 반복 ─────────────────────────────────────────────────
    const barSeconds = () => beatSeconds() * beatsPerBar() * (4 / (state.raw?.timeSignature?.denominator || 4));

    function markTrouble(time) {
      const bar = barAt(time, barSeconds());
      runtime.trouble.set(bar, (runtime.trouble.get(bar) ?? 0) + 1);
    }

    function setLoop(a, b) {
      state.loopA = a;
      state.loopB = b;
      endLoopBtn.hidden = b === null;
      updateLoopBand();
    }

    /** 구간 끝에 닿았다. 이번에 어땠는지 알려 주고 처음으로 돌아간다. */
    function repeatLoop() {
      const { hits, misses, wrong } = runtime.score;
      const slips = state.practiceMode === 'wait' ? wrong : misses;
      if (state.practiceMode !== 'listen') recordScore();
      seek(state.loopA ?? 0);
      if (state.practiceMode === 'play') runtime.countIn = barSeconds();
      if (state.practiceMode === 'listen' || !hits) return;
      if (slips) showInLane(`${state.practiceMode === 'wait' ? '틀린' : '놓친'} 음 ${slips}개 — 한 번 더`, 'is-note');
      else showInLane('틀리지 않았어요! 한 번 더 치거나 구간 반복을 끝내세요', 'is-good', 2600);
    }

    const hideResult = () => resultEl.classList.remove('is-visible');

    /** 곡이 끝나면 결과와 다음에 할 일을 노트 길 위에 띄운다. */
    function showResult() {
      const { hits, misses, wrong } = runtime.score;
      const actions = [button('↺ 다시', togglePlay)];
      let title = '다 들었어요';
      let detail = '이제 직접 쳐 볼까요?';

      if (state.practiceMode === 'listen') {
        actions.push(button('직접 쳐 보기 →', () => { setMode('wait'); seek(0); togglePlay(); }, { variant: 'primary' }));
      } else {
        const slips = state.practiceMode === 'wait' ? wrong : misses;
        title = !hits ? '곡이 끝났어요' : slips ? '끝까지 쳤어요!' : '하나도 안 틀렸어요!';
        detail = `맞게 친 음 ${hits} · ${state.practiceMode === 'wait' ? `틀린 음 ${wrong}` : `놓친 음 ${misses} · 틀린 음 ${wrong}`}`;
        if (accuracy() !== null) detail += ` · 정확도 ${accuracy()}%`;
        // 거의 다 놓쳤으면 한 구간만 고를 까닭이 없다. 빠르기가 바뀌는 MIDI 파일은 마디 위치가 안 맞는다.
        const passage = hits > misses && (state.raw.tempos?.length ?? 1) <= 1 ? worstPassage(runtime.trouble) : null;
        if (passage) {
          const label = passage.first === passage.last ? `${passage.first + 1}` : `${passage.first + 1}~${passage.last + 1}`;
          actions.push(button(`막힌 곳만 반복 (${label}번째 마디)`, () => {
            setLoop(passage.first * barSeconds(), Math.min(state.raw.duration, (passage.last + 1) * barSeconds()));
            seek(state.loopA);
            togglePlay();
          }, { variant: slips > hits * 0.1 ? 'primary' : '' }));
        }
        const primary = slips > hits * 0.1 ? '' : 'primary';
        const nextSong = BUILT_IN_SONGS[BUILT_IN_SONGS.findIndex((s) => s.id === state.raw.id) + 1];
        if (state.hand === 'right') actions.push(button('왼손도 쳐 보기 →', () => setHand('left'), { variant: primary }));
        else if (state.hand === 'left') actions.push(button('양손으로 쳐 보기 →', () => setHand('both'), { variant: primary }));
        else if (state.raw.id && nextSong) actions.push(button(`다음 곡: ${nextSong.title} →`, () => pickSong(nextSong.id), { variant: primary }));
      }
      resultEl.replaceChildren(
        h('div', { class: 'song-result-title' }, title),
        h('div', { class: 'song-result-detail' }, detail),
        h('div', { class: 'row gap wrap' }, ...actions),
      );
      resultEl.classList.add('is-visible');
    }

    /** 연습할 손을 바꾸고 처음부터 시작할 채비를 한다. */
    function setHand(hand) {
      state.hand = hand;
      handPicker.value = hand;
      stop();
      if (state.time >= (state.raw?.duration ?? 0)) state.time = 0;
      rebuildPractice();
    }

    function setMode(mode) {
      state.practiceMode = mode;
      modePicker.value = mode;
      stop();
      if (state.time >= (state.raw?.duration ?? 0)) state.time = 0;
      resetRuntime();
    }

    // ── 입력 판정 ───────────────────────────────────────────────────────────
    ctx.on('noteon', ({ midi }) => {
      if (!state.raw) return;

      if (state.practiceMode === 'wait') {
        if (!state.playing) return;
        // 박자에 맞춰 치면 절반은 조금 이르다. 그걸 못 들은 척하면 제대로 친 사람이 멈춰 서게 된다.
        const event = runtime.waiting ?? state.events[runtime.waitIndex];
        if (!event) return;
        const inLoop = state.loopB === null || event.start < state.loopB - 0.001;
        const early = !runtime.waiting;
        if (early && !(inLoop && event.start - state.time <= EARLY_WINDOW * state.speed)) return;
        const required = new Set(event.notes.map((n) => n.midi));
        if (required.has(midi)) {
          runtime.satisfied.add(midi);
          if ([...required].every((m) => runtime.satisfied.has(m))) {
            for (const note of event.notes) { note.judged = true; note.hit = true; }
            runtime.score.hits += event.notes.length;
            runtime.waiting = null;
            runtime.waitIndex++;
            runtime.satisfied.clear();
            ctx.keyboard.setTargets([]);
            updateScore();
          }
        } else if (!early) {
          runtime.score.wrong++;
          markTrouble(event.start);
          updateScore();
          const left = [...required].filter((m) => !runtime.satisfied.has(m)).sort((a, b) => a - b);
          ctx.keyboard.press(midi, 'wrong');
          showInLane(wrongNoteMessage(midi, left, nameOf, left.map(nameOf).join(' ')), 'is-err');
        }
        return;
      }

      if (state.practiceMode === 'play') {
        // 지금 시각에서 가장 가까운, 아직 판정되지 않은 같은 음을 찾는다.
        const now = state.time - runtime.countIn;
        let best = null;
        for (const event of state.events) {
          if (event.start > now + HIT_WINDOW) break;
          if (event.start < now - HIT_WINDOW) continue;
          for (const note of event.notes) {
            if (note.midi !== midi || note.judged) continue;
            const delta = Math.abs(note.start - now);
            if (!best || delta < best.delta) best = { note, delta };
          }
        }
        if (best) {
          best.note.judged = true;
          best.note.hit = true;
          runtime.score.hits++;
          runtime.score.timingSum += best.delta;
        } else if (!runtime.countIn) {
          runtime.score.wrong++;
        }
        updateScore();
      }
    });

    // 음이름을 숨겨 뒀어도 틀렸을 때는 이름을 알려 줘야 찾을 수 있다.
    const nameOf = (midi) => noteLabel(midi, { style: ctx.settings.labelStyle === 'off' ? 'solfege' : ctx.settings.labelStyle });

    function updateScore() {
      const { hits, misses, wrong, timingSum } = runtime.score;
      const waits = state.practiceMode === 'wait';   // 기다려 주므로 놓친 음도 어긋남도 없다
      scoreEl.replaceChildren(
        h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, String(hits)), h('div', { class: 'stat-label' }, '맞게 친 음')),
        waits ? '' : h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, String(misses)), h('div', { class: 'stat-label' }, '놓친 음')),
        h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, String(wrong)), h('div', { class: 'stat-label' }, '틀린 음')),
        h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, accuracy() === null ? '—' : `${accuracy()}%`), h('div', { class: 'stat-label' }, '정확도')),
        waits ? '' : h('div', { class: 'stat' }, h('div', { class: 'stat-value' }, hits ? `${Math.round((timingSum / hits) * 1000)}ms` : '—'), h('div', { class: 'stat-label' }, '평균 어긋남')),
      );
    }

    // ── 매 프레임 ───────────────────────────────────────────────────────────
    function frame(now) {
      const dt = runtime.lastFrame ? Math.min(0.06, (now - runtime.lastFrame) / 1000) : 0;
      runtime.lastFrame = now;
      if (state.playing) advance(dt);

      const waitingNotes = runtime.waiting ? new Set(runtime.waiting.notes) : null;
      if (runtime.waiting) {
        const remaining = runtime.waiting.notes.filter((n) => !runtime.satisfied.has(n.midi)).map((n) => n.midi);
        ctx.keyboard.setTargets(remaining);
      }

      falling.draw(state.time - runtime.countIn, {
        sounding: new Set(runtime.sounding.keys()),
        waiting: waitingNotes,
        dimOtherHand: state.hand !== 'both',
        practiceHand: state.hand,
      });

      const duration = state.raw?.duration ?? 0;
      progressFill.style.width = duration ? `${Math.min(100, (state.time / duration) * 100)}%` : '0%';
      timeEl.textContent = `${formatTime(state.time)} / ${formatTime(duration)}`;

      runtime.raf = requestAnimationFrame(frame);
    }

    // ── 조작 ────────────────────────────────────────────────────────────────
    progress.addEventListener('pointerdown', (event) => {
      if (!state.raw) return;
      const rect = progress.getBoundingClientRect();
      seek(((event.clientX - rect.left) / rect.width) * state.raw.duration);
    });

    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('is-dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('is-dragover'));
    dropZone.addEventListener('drop', async (e) => {
      e.preventDefault();
      dropZone.classList.remove('is-dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) await loadFile(file);
    });

    function updateLoopBand() {
      const duration = state.raw?.duration ?? 0;
      if (!duration || state.loopA === null || state.loopB === null) {
        loopBand.style.display = 'none';
        return;
      }
      loopBand.style.display = '';
      loopBand.style.left = `${(state.loopA / duration) * 100}%`;
      loopBand.style.width = `${((state.loopB - state.loopA) / duration) * 100}%`;
    }

    const trackControls = h('div', { class: 'row gap wrap' });
    function renderTrackControls() {
      const tracks = state.raw?.tracks ?? [];
      if (tracks.length < 2) { trackControls.replaceChildren(); return; }
      trackControls.replaceChildren(
        h('span', { class: 'field-label' }, '트랙별 손 지정'),
        ...tracks.map((track) => {
          const isLeft = state.leftTracks
            ? state.leftTracks.includes(track.index)
            : state.notes.some((n) => n.track === track.index && n.hand === 'left');
          return button(
            `${track.name || `트랙 ${track.index + 1}`}: ${isLeft ? '왼손' : '오른손'}`,
            () => {
              const current = new Set(state.leftTracks ?? state.raw.tracks
                .filter((t) => state.notes.some((n) => n.track === t.index && n.hand === 'left'))
                .map((t) => t.index));
              if (current.has(track.index)) current.delete(track.index);
              else current.add(track.index);
              state.leftTracks = [...current];
              applyHands();
              renderTrackControls();
            },
          );
        }),
        button('자동으로 되돌리기', () => { state.leftTracks = null; state.handStrategy = 'auto'; applyHands(); renderTrackControls(); }),
      );
    }

    const splitRow = h('div', { class: 'row gap' });
    function renderSplitRow() {
      splitRow.replaceChildren(
        field('손 나누기', select([
          { value: 'auto', label: '자동 (트랙/채널 우선)' },
          { value: 'pitch', label: '음높이 경계로 나누기' },
        ], state.handStrategy, (v) => {
          state.handStrategy = v;
          state.leftTracks = null;
          applyHands();
          renderSplitRow();
          renderTrackControls();
        })),
        state.handStrategy === 'pitch'
          ? h('label', { class: 'field' },
            h('span', { class: 'field-label' }, `경계 ${noteLabel(state.splitPoint, { style: 'en', withOctave: true })}`),
            h('input', {
              type: 'range', class: 'slider', min: 36, max: 84, step: 1, value: state.splitPoint,
              onInput: (e) => { state.splitPoint = Number(e.target.value); applyHands(); renderSplitRow(); },
            }))
          : null,
        handInfo,
      );
    }

    // 지난번에 치던 곡으로 시작한다. 처음이면 가장 쉬운 곡.
    const firstSong = BUILT_IN_SONGS.find((s) => s.id === recall(LAST_KEY, '')) ?? BUILT_IN_SONGS[0];
    const songPicker = select([{ value: '', label: '기본 곡 고르기…' }], '', pickSong);
    // 곡이 많으므로 난이도별로 묶어 보여 준다.
    for (const level of new Set(BUILT_IN_SONGS.map((s) => s.level))) {
      songPicker.append(h('optgroup', { label: level },
        BUILT_IN_SONGS.filter((s) => s.level === level).map((s) => h('option', { value: s.id }, s.title))));
    }

    function pickSong(id) {
      const def = BUILT_IN_SONGS.find((s) => s.id === id);
      if (!def) return;
      songPicker.value = id;
      remember(LAST_KEY, id);
      loadParsed(buildSong(def));
    }

    const modePicker = select([
      { value: 'wait', label: '기다림' },
      { value: 'play', label: '따라치기' },
      { value: 'listen', label: '듣기' },
    ], state.practiceMode, setMode);
    modePicker.setAttribute('aria-label', '연습 방식');
    const handPicker = select([
      { value: 'both', label: '양손' },
      { value: 'right', label: '오른손만' },
      { value: 'left', label: '왼손만' },
    ], state.hand, setHand);
    handPicker.setAttribute('aria-label', '연습할 손');

    /** 끝까지 쳐 본 곡에는 ✓ 를 붙인다. */
    function labelSongs() {
      const done = new Set(recall(DONE_KEY, []));
      for (const option of songPicker.options) {
        const song = BUILT_IN_SONGS.find((s) => s.id === option.value);
        if (song) option.textContent = `${done.has(song.id) ? '✓ ' : ''}${song.title}`;
      }
    }
    labelSongs();

    root.append(
      panel(null,
        h('div', { class: 'row gap wrap song-head' },
          h('div', {}, titleEl, metaEl),
          h('div', { class: 'row gap' },
            songPicker,
            button('MIDI 파일 열기', () => fileInput.click()),
          ),
        ),
        // 조작부를 노트 길 위에 둔다. 아래에 두면 화면이 낮을 때 재생 버튼이
        // 아래 건반 바에 가려 스크롤해야만 보인다.
        h('div', { class: 'row gap transport' },
          playBtn,
          button('⏮ 처음으로', () => seek(state.loopA ?? 0)),
          endLoopBtn,
          timeEl,
          modePicker,
          handPicker,
          h('label', { class: 'field' },
            h('span', { class: 'field-label' }, '속도'),
            h('input', {
              type: 'range', class: 'slider', min: 25, max: 150, step: 5, value: 100,
              onInput: (e) => { state.speed = Number(e.target.value) / 100; speedLabel.textContent = `${e.target.value}%`; },
            }),
            speedLabel),
          legend,
        ),
        progress,
        dropZone,
        flash,
        fileInput,
      ),
      panel('연습 방법',
        h('p', { class: 'note' }, '기다림은 맞는 음을 칠 때까지 기다려 주고, 따라치기는 멈추지 않고 채점하고, 듣기는 연주를 들려줍니다. 한 손만 고르면 나머지 손은 앱이 쳐 줍니다.'),
        h('p', { class: 'note' }, '처음 치는 곡은 듣기 → 오른손만 → 왼손만 → 양손 순서로 익히면 쉽습니다.'),
        h('div', { class: 'row gap wrap' },
          toggle('운지 번호 보기', state.showFingering, (v) => {
            state.showFingering = v;
            falling.setOptions({ showFingering: v });
          }),
          button('구간 시작 A', () => { setLoop(state.time, state.loopB !== null && state.loopB > state.time ? state.loopB : null); flash.show(`A = ${formatTime(state.time)}`, 'ok', 900); }),
          button('구간 끝 B', () => { if (state.time <= 0) return; setLoop(state.loopA !== null && state.loopA < state.time ? state.loopA : 0, state.time); flash.show(`B = ${formatTime(state.time)}`, 'ok', 900); }),
          button('구간 해제', () => setLoop(null, null)),
        ),
        splitRow,
        trackControls,
        h('p', { class: 'note' }, '운지 번호(1 엄지 ~ 5 새끼)는 손가락이 편하게 벌어지는 정도를 계산해 자동으로 붙인 추천입니다. 악보에 편집자가 적어 둔 운지와는 다를 수 있습니다.'),
      ),
      panel('점수', scoreEl),
    );

    renderSplitRow();
    updateScore();
    updateLoopBand();
    pickSong(firstSong.id);   // 들어오자마자 재생만 누르면 되게
    runtime.raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(runtime.raf);
      releaseAllSounding();
      ctx.keyboard.setTargets([]);
      ctx.resetKeyboardRange();
      ctx.input.setKeyboardOctave(typingOctaveBefore);
    };
  },
};
