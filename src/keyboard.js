// 화면 건반. SVG로 그리고 상태(누름/목표/오답)를 CSS 클래스로 표시한다.

import { isBlackKey, noteLabel } from './theory.js';

const WHITE_W = 26;
const WHITE_H = 132;
const BLACK_W = 16;
const BLACK_H = 84;
const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * 건반 한 벌의 좌표를 계산한다. 화면 건반과 떨어지는 노트가 같은 좌표계를 써야
 * 노트가 건반 바로 위로 떨어지므로, 이 함수를 둘이 공유한다.
 * @returns {{low:number, high:number, width:number, height:number,
 *            keys:Map<number,{x:number,width:number,black:boolean}>}}
 */
export function computeKeyLayout(lowInput, highInput) {
  // 시작·끝이 흰건반이 되도록 살짝 넓힌다.
  let low = lowInput;
  let high = highInput;
  while (isBlackKey(low) && low > 0) low--;
  while (isBlackKey(high) && high < 127) high++;

  const whites = [];
  for (let m = low; m <= high; m++) if (!isBlackKey(m)) whites.push(m);
  const whiteIndex = new Map(whites.map((m, i) => [m, i]));

  const keys = new Map();
  for (let m = low; m <= high; m++) {
    if (isBlackKey(m)) {
      // 바로 아래 흰건반의 오른쪽 경계에 걸치도록 놓는다.
      let below = m - 1;
      while (isBlackKey(below)) below--;
      keys.set(m, { x: (whiteIndex.get(below) + 1) * WHITE_W - BLACK_W / 2, width: BLACK_W, black: true });
    } else {
      keys.set(m, { x: whiteIndex.get(m) * WHITE_W, width: WHITE_W - 1.5, black: false });
    }
  }

  return { low, high, width: whites.length * WHITE_W, height: WHITE_H, keys };
}

export class PianoKeyboard {
  constructor(el, { low = 36, high = 96, onNoteOn, onNoteOff } = {}) {
    this.el = el;
    this.low = low;
    this.high = high;
    this.onNoteOn = onNoteOn;
    this.onNoteOff = onNoteOff;
    this.labelStyle = 'off'; // off | en | solfege | ko
    this.keyHints = null;    // MIDI → 자판 글자
    this.keys = new Map();
    this.targets = new Set();
    this.pointers = new Map(); // 손가락(pointerId) → 누르고 있는 MIDI 번호
    this.render();
    this.attachPointer();
  }

  setRange(low, high) {
    this.low = low;
    this.high = high;
    this.render();
  }

  setLabelStyle(style) {
    this.labelStyle = style;
    this.render();
  }

  /**
   * 건반마다 "이 음은 이 자판" 글자를 적는다. 전자피아노 없이 연습할 때
   * 어느 키를 눌러야 하는지 보이게 하는 것이 목적이다.
   * @param {Map<number,string>|null} hints MIDI 번호 → 글자. null 이면 지운다.
   */
  setKeyHints(hints) {
    this.keyHints = hints && hints.size ? hints : null;
    this.render();
  }

  /** 지금 그려진 건반의 좌표계. 떨어지는 노트가 이 값을 그대로 쓴다. */
  getLayout() { return this.layout; }

  render() {
    const layout = computeKeyLayout(this.low, this.high);
    this.layout = layout;
    const { low, high, width } = layout;

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${width} ${WHITE_H}`);
    svg.setAttribute('class', 'keyboard-svg');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    this.keys.clear();
    const whiteLayer = document.createElementNS(SVG_NS, 'g');
    const blackLayer = document.createElementNS(SVG_NS, 'g');

    for (let m = low; m <= high; m++) {
      const { x, width: keyWidth, black } = layout.keys.get(m);
      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', x);
      rect.setAttribute('y', 0);
      rect.setAttribute('width', keyWidth);
      rect.setAttribute('height', black ? BLACK_H : WHITE_H);
      rect.setAttribute('rx', black ? 2.5 : 3.5);
      rect.setAttribute('class', black ? 'key key-black' : 'key key-white');
      rect.dataset.midi = String(m);
      (black ? blackLayer : whiteLayer).appendChild(rect);
      this.keys.set(m, rect);

      if (!black && this.labelStyle !== 'off') {
        {
          const text = document.createElementNS(SVG_NS, 'text');
          text.setAttribute('x', x + keyWidth / 2);
          text.setAttribute('y', WHITE_H - 10);
          text.setAttribute('class', 'key-label');
          text.textContent = noteLabel(m, { style: this.labelStyle, withOctave: m % 12 === 0 });
          whiteLayer.appendChild(text);
        }
      }

      const hint = this.keyHints?.get(m);
      if (hint) {
        // 음이름 위쪽에 적어 둘이 겹치지 않게 한다. 검은건반은 좁으니 더 작게.
        const text = document.createElementNS(SVG_NS, 'text');
        text.setAttribute('x', x + keyWidth / 2);
        text.setAttribute('y', black ? BLACK_H - 9 : WHITE_H - 25);
        text.setAttribute('class', black ? 'key-hint key-hint-black' : 'key-hint');
        text.textContent = hint;
        (black ? blackLayer : whiteLayer).appendChild(text);
      }
    }

    svg.appendChild(whiteLayer);
    svg.appendChild(blackLayer);
    this.el.replaceChildren(svg);
    this.svg = svg;
    this.applyTargets();
  }

  attachPointer() {
    const noteAt = (event) => {
      const el = document.elementFromPoint(event.clientX, event.clientY);
      const midi = el?.dataset?.midi;
      return midi === undefined ? null : Number(midi);
    };
    // 손가락마다 따로 기억한다. 하나만 기억하면 두 번째 손가락이 첫 번째를 덮어써서
    // 화음을 친 뒤 손을 떼도 건반 하나가 눌린 채 남는다.
    const lift = (pointerId) => {
      const midi = this.pointers.get(pointerId);
      if (midi === undefined) return;
      this.pointers.delete(pointerId);
      // 같은 건반을 다른 손가락이 아직 누르고 있으면 소리를 끊지 않는다.
      if (![...this.pointers.values()].includes(midi)) this.onNoteOff?.(midi);
    };
    this.el.addEventListener('pointerdown', (e) => {
      const midi = noteAt(e);
      if (midi === null) return;
      e.preventDefault();
      this.el.setPointerCapture?.(e.pointerId);
      this.pointers.set(e.pointerId, midi);
      this.onNoteOn?.(midi);
    });
    this.el.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const midi = noteAt(e);
      if (midi === null || midi === this.pointers.get(e.pointerId)) return;
      lift(e.pointerId);
      this.pointers.set(e.pointerId, midi);
      this.onNoteOn?.(midi);
    });
    const end = (e) => lift(e.pointerId);
    this.el.addEventListener('pointerup', end);
    this.el.addEventListener('pointercancel', end);
    this.el.addEventListener('pointerleave', end);
  }

  press(midi, variant = '') {
    const key = this.keys.get(midi);
    if (!key) return;
    key.classList.add('is-down');
    key.classList.toggle('is-wrong', variant === 'wrong');
    key.classList.toggle('is-right', variant === 'right');
  }

  release(midi) {
    const key = this.keys.get(midi);
    if (!key) return;
    key.classList.remove('is-down', 'is-wrong', 'is-right');
  }

  releaseAll() {
    this.keys.forEach((key) => key.classList.remove('is-down', 'is-wrong', 'is-right'));
  }

  /** 지금 눌러야 할 음들을 강조한다. */
  setTargets(midis = []) {
    this.targets = new Set(midis);
    this.applyTargets();
  }

  applyTargets() {
    this.keys.forEach((key, midi) => key.classList.toggle('is-target', this.targets.has(midi)));
  }

  /** 짧게 반짝이는 힌트(정답 미리보기 등). */
  flash(midis, ms = 600) {
    midis.forEach((m) => this.keys.get(m)?.classList.add('is-hint'));
    setTimeout(() => midis.forEach((m) => this.keys.get(m)?.classList.remove('is-hint')), ms);
  }
}
