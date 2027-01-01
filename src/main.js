// 앱 셸 — 상단 바, 메트로놈, 모드 전환, 그리고 화면 아래 고정된 건반.

import { h, field, select, button, toggle } from './ui.js';
import { Synth } from './audio.js';
import { MidiInput } from './midi.js';
import { PianoKeyboard } from './keyboard.js';
import { Metronome, TapTempo } from './metronome.js';
import { Stats } from './stats.js';
import { typingKeyHints } from './keymap.js';

import basics from './modes/basics.js';
import freeplay from './modes/freeplay.js';
import song from './modes/song.js';
import sightread from './modes/sightread.js';
import scales from './modes/scales.js';
import chords from './modes/chords.js';
import fingers from './modes/fingers.js';
import ear from './modes/ear.js';
import record from './modes/record.js';

const MODES = [basics, freeplay, song, sightread, scales, chords, fingers, ear, record];

// 손가락으로 쓰는 기기인지. 폰·태블릿에서는 컴퓨터 자판이 없으므로
// 자판 글자를 기본으로 숨기고, 안내도 "화면 건반을 누르라"는 쪽으로 바꾼다.
export const touchPrimary = typeof window !== 'undefined'
  && window.matchMedia?.('(hover: none) and (pointer: coarse)').matches === true;

const SETTINGS_KEY = 'piano.settings.v1';
const defaults = {
  labelStyle: 'off',
  keyHints: true,
  echoPiano: false,
  keySig: 0,
  volume: 0.5,
  soundOn: true,
  low: 48,
  high: 84,
  bpm: 80,
  beatsPerBar: 4,
};

const settings = (() => {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch { /* 무시 */ }
  const merged = { ...defaults, ...saved };
  // 저장된 선택이 없을 때만 기기에 맞춘다. 직접 켜 둔 사람의 설정은 건드리지 않는다.
  if (saved.keyHints === undefined) merged.keyHints = !touchPrimary;
  return merged;
})();
const saveSettings = () => {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* 무시 */ }
};

const synth = new Synth();
const input = new MidiInput();
const metronome = new Metronome(synth);
const stats = new Stats();
const tapTempo = new TapTempo();

synth.enabled = settings.soundOn;
synth.volume = settings.volume;
metronome.bpm = settings.bpm;
metronome.beatsPerBar = settings.beatsPerBar;

// ── 화면 뼈대 ───────────────────────────────────────────────────────────────
const app = document.getElementById('app');
// 터치 전용 기기에서는 자판 관련 조작이 의미가 없으므로 CSS 로 접는다.
document.body.classList.toggle('is-touch', touchPrimary);
const statusEl = h('span', { class: 'status status-idle' }, 'MIDI 연결 안 됨');
const deviceSelectWrap = h('span', { class: 'device-wrap' });
const connectBtn = button('전자피아노 연결', connect, { variant: 'primary btn-connect' });
const beatDot = h('span', { class: 'beat-dot' });
const bpmLabel = h('span', { class: 'bpm-label' }, String(settings.bpm));
const modeHint = h('p', { class: 'mode-hint' });
const modeRoot = h('div', { class: 'mode-root' });
const keyboardEl = h('div', { class: 'keyboard' });
const octaveLabel = h('span', { class: 'pill' }, '');

const nav = h('nav', { class: 'tabs' }, ...MODES.map((mode) =>
  h('button', {
    class: 'tab', type: 'button', dataset: { mode: mode.id },
    onClick: () => { location.hash = mode.id; },
  }, h('span', { class: 'tab-icon' }, mode.icon), h('span', {}, mode.title)),
));

const topBar = h('header', { class: 'topbar' },
  h('div', { class: 'brand' }, h('span', { class: 'brand-icon' }, '🎹'), h('span', {}, '피아노 연습실')),
  h('div', { class: 'topbar-group' }, connectBtn, statusEl, deviceSelectWrap),
  h('div', { class: 'topbar-group' },
    field('음이름', select([
      { value: 'off', label: '숨기기' },
      { value: 'en', label: 'C D E' },
      { value: 'solfege', label: '도 레 미' },
      { value: 'ko', label: '다 라 마' },
    ], settings.labelStyle, (v) => {
      settings.labelStyle = v;
      saveSettings();
      keyboard.setLabelStyle(v);
      remount();
    })),
    field('소리', h('div', { class: 'row' },
      (() => {
        const b = button(settings.soundOn ? '🔊' : '🔇', () => {
          settings.soundOn = !settings.soundOn;
          synth.enabled = settings.soundOn;
          if (!settings.soundOn) synth.allOff();
          b.textContent = settings.soundOn ? '🔊' : '🔇';
          saveSettings();
        });
        return b;
      })(),
      h('input', {
        type: 'range', class: 'slider', min: 0, max: 1, step: 0.01, value: settings.volume,
        onInput: (e) => { settings.volume = Number(e.target.value); synth.setVolume(settings.volume); saveSettings(); },
      }),
    )),
  ),
);

const metroBar = h('div', { class: 'metro-bar' },
  beatDot,
  h('span', { class: 'metro-title' }, '메트로놈'),
  h('input', {
    type: 'range', class: 'slider wide', min: 30, max: 220, step: 1, value: settings.bpm,
    onInput: (e) => setBpm(Number(e.target.value)),
  }),
  bpmLabel,
  h('span', { class: 'unit' }, 'BPM'),
  field('박자', select([0, 2, 3, 4, 6].map((n) => ({ value: n, label: n === 0 ? '강박 없음' : `${n}/4` })), settings.beatsPerBar, (v) => {
    settings.beatsPerBar = Number(v);
    metronome.beatsPerBar = Number(v);
    saveSettings();
  })),
  button('시작 / 정지', () => {
    metronome.toggle();
    metroToggle.classList.toggle('is-on', metronome.running);
  }),
  button('탭 템포', () => {
    const bpm = tapTempo.tap();
    if (bpm) setBpm(bpm);
  }),
);
const metroToggle = metroBar;

const keyboardBar = h('div', { class: 'keyboard-bar' },
  h('div', { class: 'keyboard-controls' },
    field('건반 범위', h('div', { class: 'row gap-sm' },
      select([
        { value: '48,84', label: '3옥타브 (C3–C6)' },
        { value: '36,84', label: '4옥타브 (C2–C6)' },
        { value: '36,96', label: '5옥타브 (C2–C7)' },
        { value: '21,108', label: '88건반 전체' },
      ], `${settings.low},${settings.high}`, (v) => {
        const [low, high] = v.split(',').map(Number);
        settings.low = low; settings.high = high;
        saveSettings();
        keyboard.setRange(low, high);
      }),
    )),
    octaveLabel,
    h('span', { class: 'piano-only', title: '피아노에서 이미 소리가 나므로 보통은 끄고 씁니다. 소리가 안 나는 MIDI 건반이면 켜세요.' },
      toggle('친 음을 앱 소리로도 내기', settings.echoPiano, (on) => { settings.echoPiano = on; saveSettings(); })),
    toggle('자판 글자 표시', settings.keyHints, (on) => {
      settings.keyHints = on;
      saveSettings();
      applyKeyHints();
      input.emit('keyhints', on);
    }),
    h('span', { class: 'hint-inline' }, '건반에 적힌 글자를 컴퓨터 자판으로 치세요. -/+ 로 옥타브 이동.'),
    button('모든 소리 끄기', () => { input.panic(); synth.stopPlayback(); synth.allOff(); keyboard.releaseAll(); }),
  ),
  keyboardEl,
);

app.append(
  topBar,
  metroBar,
  h('main', { class: 'main' }, nav, modeHint, modeRoot),
  keyboardBar,
);

// ── 건반과 입력 연결 ────────────────────────────────────────────────────────
const keyboard = new PianoKeyboard(keyboardEl, {
  low: settings.low,
  high: settings.high,
  onNoteOn: (midi) => { synth.ensure(); input.noteOn(midi, 90, 'ui'); },
  onNoteOff: (midi) => input.noteOff(midi, 'ui'),
});
keyboard.setLabelStyle(settings.labelStyle);

/** 건반에 자판 글자를 찍거나 지운다. 기준 옥타브가 바뀌면 다시 계산해야 한다. */
function applyKeyHints() {
  keyboard.setKeyHints(typingOnly() ? typingKeyHints(input.keyboardOctave) : null);
}

/** 컴퓨터 자판으로 치는 중인지. 진짜 피아노가 연결되면 자판 글자와 안내는 방해만 된다. */
function typingOnly() { return settings.keyHints && !input.inputs.length; }

function renderOctave(octave = input.keyboardOctave) {
  octaveLabel.textContent = `자판 아랫줄 C${octave} · 윗줄 C${octave + 1}`;
  applyKeyHints();
}

// 진짜 피아노는 제 소리가 나므로 앱이 같은 음을 또 내면 겹쳐 들린다. 반주와 들려주기는 그대로 앱이 낸다.
const silent = (source) => source === 'midi' && !settings.echoPiano;

input.on('noteon', ({ midi, velocity, source }) => {
  stats.activity();
  keepAwake();
  if (!silent(source)) synth.noteOn(midi, velocity);
  keyboard.press(midi);
});
input.on('noteoff', ({ midi, source }) => {
  if (!silent(source)) synth.noteOff(midi);
  keyboard.release(midi);
});
input.on('pedal', (down) => synth.setPedal(down && settings.echoPiano));
window.addEventListener('pointerdown', () => stats.activity());
input.on('octave', renderOctave);
input.on('status', renderStatus);
input.on('devices', renderDevices);
input.attachComputerKeyboard();

// 피아노만 치면 마우스도 자판도 안 건드리므로, 그냥 두면 연습 중에 화면이 꺼진다.
let wakeLock = null;
let awakeTimer = 0;
async function keepAwake() {
  clearTimeout(awakeTimer);
  awakeTimer = setTimeout(() => { wakeLock?.release?.(); wakeLock = null; }, 5 * 60 * 1000);
  if (wakeLock && !wakeLock.released) return;
  wakeLock = { released: false }; // 답을 기다리는 동안 겹쳐 부르지 않게
  try { wakeLock = (await navigator.wakeLock?.request('screen')) ?? wakeLock; } catch { /* 지원하지 않으면 그냥 둔다 */ }
}

metronome.onBeat = ({ accent }) => {
  beatDot.classList.remove('is-beat', 'is-accent');
  // 클래스를 다시 붙이려면 리플로우를 한 번 강제해야 애니메이션이 재생된다.
  void beatDot.offsetWidth;
  beatDot.classList.add('is-beat');
  if (accent) beatDot.classList.add('is-accent');
};

function setBpm(bpm) {
  metronome.setBpm(bpm);
  settings.bpm = metronome.bpm;
  bpmLabel.textContent = String(metronome.bpm);
  const slider = metroBar.querySelector('.slider');
  if (slider) slider.value = metronome.bpm;
  saveSettings();
}

async function connect() {
  synth.ensure();
  connectBtn.disabled = true;
  connectBtn.textContent = '연결 중…';
  await input.connect();
  connectBtn.disabled = false;
  connectBtn.textContent = input.status === 'ok' ? '장치 다시 찾기' : '전자피아노 연결';
}

function renderStatus(status) {
  const connected = input.inputs.length > 0;
  const text = {
    ok: connected ? '피아노 연결됨' : '연결된 피아노 없음',
    denied: 'MIDI 권한이 거부됨',
    error: 'MIDI를 열 수 없음',
    unsupported: '이 브라우저는 Web MIDI 미지원',
    idle: 'MIDI 연결 안 됨',
  }[status];
  statusEl.textContent = text;
  statusEl.className = `status status-${status === 'ok' && !connected ? 'idle' : status}`;
  // 아이폰처럼 아예 지원하지 않는 곳에서는 눌러도 소용없는 단추를 치운다.
  connectBtn.style.display = status === 'unsupported' ? 'none' : '';
  if (status === 'unsupported') {
    statusEl.title = 'Chrome, Edge, Opera 에서 열면 전자피아노를 인식합니다. 그 외 브라우저에서는 컴퓨터 자판으로 연습할 수 있어요.';
  }
}

function renderDevices(inputs) {
  renderStatus(input.status);
  document.body.classList.toggle('has-piano', inputs.length > 0);
  applyKeyHints();
  modeHint.textContent = hintOf(currentMode);
  if (!inputs.length) {
    deviceSelectWrap.replaceChildren(h('span', {
      class: 'hint-inline',
      title: '안 잡히면 충전 전용이 아닌 데이터용 케이블인지, 피아노 전원이 켜져 있는지 확인하세요.',
    }, 'USB로 연결하면 자동으로 잡힙니다.'));
    return;
  }
  deviceSelectWrap.replaceChildren(select(
    [{ value: 'all', label: `모든 장치 (${inputs.length})` }, ...inputs.map((i) => ({ value: i.id, label: i.name }))],
    input.activeId,
    (v) => input.select(v),
  ));
}

// ── 모드 전환 ───────────────────────────────────────────────────────────────
let currentMode = null;
let cleanups = [];
let typingOctaveBefore = null;

const ctx = {
  input, synth, keyboard, metronome, stats, settings, saveSettings, touchPrimary,
  /** 모드가 등록한 입력 핸들러는 모드가 바뀔 때 자동으로 해제된다. */
  on(type, fn) { cleanups.push(input.on(type, fn)); },
  setKeyboardRange(low, high) { keyboard.setRange(low, high); },
  resetKeyboardRange() { keyboard.setRange(settings.low, settings.high); },
  typingOnly,
  /** 이 모드에서만 자판 기준 옥타브를 바꾼다. 모드를 떠나면 되돌아간다. */
  useTypingOctave(octave) {
    typingOctaveBefore ??= input.keyboardOctave;
    input.setKeyboardOctave(octave);
  },
  /** 모드 안에서 쓰는 setTimeout. 모드를 떠나면 취소되어 다음 화면을 건드리지 않는다. */
  after(ms, fn) {
    const id = setTimeout(fn, ms);
    cleanups.push(() => clearTimeout(id));
  },
};

const hintOf = (mode) => (typeof mode.hint === 'function' ? mode.hint(ctx) : mode.hint);

function mountMode(id) {
  cleanups.forEach((fn) => fn());
  cleanups = [];
  if (typingOctaveBefore !== null) input.setKeyboardOctave(typingOctaveBefore);
  typingOctaveBefore = null;
  synth.stopPlayback();
  keyboard.setTargets([]);
  keyboard.releaseAll();
  input.panic();

  const mode = MODES.find((m) => m.id === id) ?? MODES[0];
  currentMode = mode;
  stats.setMode(mode.id);
  modeRoot.replaceChildren();
  modeHint.textContent = hintOf(mode);
  nav.querySelectorAll('.tab').forEach((tab) => tab.classList.toggle('is-active', tab.dataset.mode === mode.id));
  // 폰에서는 탭이 옆으로 넘쳐, 고른 탭이 화면 밖에 있을 수 있다.
  const active = nav.querySelector('.is-active');
  nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2 - nav.offsetLeft;

  const cleanup = mode.mount(modeRoot, ctx);
  if (typeof cleanup === 'function') cleanups.push(cleanup);
  document.title = `${mode.title} · 피아노 연습실`;
}

const remount = () => mountMode(currentMode?.id ?? MODES[0].id);

window.addEventListener('hashchange', () => mountMode(location.hash.slice(1)));
mountMode(location.hash.slice(1) || MODES[0].id);
renderStatus(input.supported ? 'idle' : 'unsupported');
renderOctave();

// 첫 사용자 동작에서 오디오를 깨우고, 가능하면 MIDI도 자동으로 붙인다.
// pointerdown 이 아니라 click 에서 처리한다. 연결을 시작하면 상단 바 글자가 바뀌면서
// 좁은 화면에서는 줄바꿈이 달라져 그 아래가 밀리는데, pointerdown 에서 하면 그 사이에
// 눌린 자리의 요소가 바뀌어 첫 클릭이 통째로 무시된다.
const wake = () => {
  synth.ensure();
  if (input.supported && input.status === 'idle') connect();
  window.removeEventListener('click', wake);
  window.removeEventListener('keydown', wake);
};
window.addEventListener('click', wake);
window.addEventListener('keydown', wake);

// 스페이스바로 메트로놈을 켜고 끈다.
window.addEventListener('keydown', (e) => {
  if (e.code !== 'Space') return;
  const tag = e.target?.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON') return;
  e.preventDefault();
  metronome.toggle();
});
