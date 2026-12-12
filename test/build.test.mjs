import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readdirSync } from 'node:fs';

import { build } from '../build.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

/** 임시 자리에 새로 빌드해서 돌려준다. 저장소의 piano.html 은 건드리지 않는다. */
function freshBuild() {
  const dir = mkdtempSync(join(tmpdir(), 'piano-build-'));
  const out = join(dir, 'out.html');
  try {
    build(out);
    return readFileSync(out, 'utf8');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const scriptOf = (html) => {
  const m = html.match(/<script>\n([\s\S]*?)\n  <\/script>/);
  assert.ok(m, '끼워 넣은 스크립트를 찾지 못했습니다');
  return m[1];
};

test('한 파일로 합친 결과에 바깥 파일 참조가 남지 않는다', () => {
  const html = freshBuild();
  assert.ok(!/<link[^>]+styles\.css/.test(html), 'styles.css 를 아직 링크하고 있음');
  assert.ok(!/<script[^>]+src=/.test(html), '바깥 스크립트를 아직 가리키고 있음');
  assert.equal(html.match(/<script>/g)?.length, 1, '스크립트는 하나여야 한다');
  assert.ok(html.includes('.key-hint'), 'CSS 가 안 들어감');
});

test('합친 스크립트가 문법적으로 올바르다', () => {
  // 실행하지 않고 컴파일만 해 본다. 브라우저 전용 API 는 여기서 부르지 않는다.
  assert.doesNotThrow(() => new vm.Script(scriptOf(freshBuild())));
});

test('src 의 모든 모듈이 들어간다', () => {
  const script = scriptOf(freshBuild());
  const files = [
    ...readdirSync(join(ROOT, 'src')).filter((f) => f.endsWith('.js')).map((f) => `src/${f}`),
    ...readdirSync(join(ROOT, 'src/modes')).filter((f) => f.endsWith('.js')).map((f) => `src/modes/${f}`),
  ];
  for (const id of files) {
    assert.ok(script.includes(JSON.stringify(id)), `${id} 가 번들에 없음`);
  }
});

test('빌드는 같은 입력에 같은 결과를 낸다', () => {
  assert.equal(freshBuild(), freshBuild());
});

test('저장소의 piano.html 이 소스와 맞는다', () => {
  // 서버 없이 쓰는 사람은 이 파일만 받아 가므로, 낡으면 옛 판을 쓰게 된다.
  const committed = readFileSync(join(ROOT, 'piano.html'), 'utf8');
  assert.equal(committed, freshBuild(), "piano.html 이 낡았습니다 — 'npm run build' 후 커밋하세요");
});
