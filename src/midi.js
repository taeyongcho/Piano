// Web MIDI 입력 + 컴퓨터 자판 대체 입력.
// 전자피아노가 없어도 자판으로 모든 연습 모드를 그대로 써볼 수 있게 한다.

import { KEY_MAP } from './keymap.js';

/** 글자를 입력하는 칸인지. 슬라이더·체크박스는 글자를 받지 않으므로 해당하지 않는다. */
const isTextField = (el) => el?.tagName === 'TEXTAREA'
  || (el?.tagName === 'INPUT' && !['range', 'checkbox', 'file', 'button'].includes(el.type));

export class Emitter {
  constructor() { this.handlers = new Map(); }
  on(type, fn) {
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type).add(fn);
    return () => this.off(type, fn);
  }
  off(type, fn) { this.handlers.get(type)?.delete(fn); }
  emit(type, payload) { this.handlers.get(type)?.forEach((fn) => fn(payload)); }
}

export class MidiInput extends Emitter {
  constructor() {
    super();
    this.access = null;
    this.inputs = [];
    this.selectedId = localStorage.getItem('piano.midiInput') || 'all';
    this.status = 'idle'; // idle | ok | denied | error | unsupported
    this.held = new Set();
    this.keyboardOctave = 4; // 자판 입력의 기준 옥타브
    this.pressedKeys = new Set();
  }

  get supported() { return typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator; }

  async connect() {
    if (!this.supported) {
      this.status = 'unsupported';
      this.emit('status', this.status);
      return false;
    }
    try {
      this.access = await navigator.requestMIDIAccess({ sysex: false });
      this.status = 'ok';
      this.access.onstatechange = () => this.refreshInputs();
      this.refreshInputs();
      this.emit('status', this.status);
      return true;
    } catch (err) {
      // 권한을 거부한 것과 컴퓨터 쪽 문제로 못 여는 것은 해결 방법이 다르므로 나눠 알린다.
      this.status = ['NotAllowedError', 'SecurityError'].includes(err?.name) ? 'denied' : 'error';
      this.error = err?.message || String(err);
      this.emit('status', this.status);
      return false;
    }
  }

  refreshInputs() {
    if (!this.access) return;
    const before = this.inputs;
    this.inputs = [...this.access.inputs.values()];
    // 누르고 있던 채로 케이블이 빠지면 '뗐다'는 신호가 영영 안 온다.
    if (before.some((old) => !this.inputs.some((now) => now.id === old.id))) this.panic();
    this.inputs.forEach((input) => { input.onmidimessage = (e) => this.handleMessage(input, e); });
    this.emit('devices', this.inputs);
  }

  /** 실제로 듣는 장치. 예전에 고른 장치가 지금 없으면 모두 듣는다 — 새 피아노를 꽂았는데 조용하면 안 되므로. */
  get activeId() { return this.inputs.some((i) => i.id === this.selectedId) ? this.selectedId : 'all'; }

  select(id) {
    this.selectedId = id;
    localStorage.setItem('piano.midiInput', id);
    this.emit('devices', this.inputs);
  }

  handleMessage(input, event) {
    if (this.activeId !== 'all' && input.id !== this.activeId) return;
    const [status, d1, d2] = event.data;
    const type = status & 0xf0;
    if (type === 0x90 && d2 > 0) this.noteOn(d1, d2, 'midi');
    else if (type === 0x80 || (type === 0x90 && d2 === 0)) this.noteOff(d1, 'midi');
    else if (type === 0xb0 && d1 === 64) this.emit('pedal', d2 >= 64);
    else if (type === 0xb0 && d1 === 123) this.panic();
  }

  noteOn(midi, velocity = 100, source = 'ui') {
    if (this.held.has(midi)) this.noteOff(midi, source);
    this.held.add(midi);
    this.emit('noteon', { midi, velocity, source, time: performance.now() });
  }

  noteOff(midi, source = 'ui') {
    if (!this.held.delete(midi)) return;
    this.emit('noteoff', { midi, source, time: performance.now() });
  }

  panic() {
    [...this.held].forEach((m) => this.noteOff(m, 'panic'));
  }

  /** 컴퓨터 자판을 건반처럼 쓰는 대체 입력을 켠다. */
  attachComputerKeyboard(target = window) {
    const down = (e) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (isTextField(e.target)) return;
      if (e.code === 'Minus' || e.code === 'BracketLeft') { this.shiftOctave(-1); e.preventDefault(); return; }
      if (e.code === 'Equal' || e.code === 'BracketRight') { this.shiftOctave(1); e.preventDefault(); return; }
      const offset = KEY_MAP[e.code];
      if (offset === undefined) return;
      e.preventDefault();
      // 목록을 고른 뒤에는 초점이 거기 남는다. 그대로 두면 글자가 목록 검색에 쓰이므로 건반으로 돌려준다.
      if (e.target?.tagName === 'SELECT') e.target.blur();
      const midi = (this.keyboardOctave + 1) * 12 + offset;
      if (this.pressedKeys.has(e.code)) return;
      this.pressedKeys.add(e.code);
      this.noteOn(midi, 90, 'keyboard');
    };
    const up = (e) => {
      const offset = KEY_MAP[e.code];
      if (offset === undefined || !this.pressedKeys.delete(e.code)) return;
      this.noteOff((this.keyboardOctave + 1) * 12 + offset, 'keyboard');
    };
    target.addEventListener('keydown', down);
    target.addEventListener('keyup', up);
    window.addEventListener('blur', () => { this.pressedKeys.clear(); this.panic(); });
    return () => { target.removeEventListener('keydown', down); target.removeEventListener('keyup', up); };
  }

  shiftOctave(delta) {
    this.setKeyboardOctave(this.keyboardOctave + delta);
  }

  /** 자판 입력의 기준 옥타브를 직접 정한다. 아랫줄이 이 옥타브, 윗줄이 그 위. */
  setKeyboardOctave(octave) {
    const next = Math.max(0, Math.min(7, octave));
    if (next === this.keyboardOctave) return;
    this.keyboardOctave = next;
    this.panic();
    this.emit('octave', this.keyboardOctave);
  }
}
