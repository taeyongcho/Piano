// 한 파일짜리 HTML 만들기.
//
// 왜 필요한가: 브라우저는 file:// 에서 ES 모듈 import 를 막는다(CORS). 그래서
// index.html 을 탐색기에서 더블클릭하면 빈 화면이 나오고, 서버를 띄워야만 쓸 수
// 있다. 모듈을 하나로 합쳐 두면 그 제약이 사라져서, 파일 하나만 있으면
// 어디서든 — 설치도 서버도 없이 — 바로 연습할 수 있다.
//
// 번들러를 따로 받아 쓰지 않는 이유는 이 저장소가 의존성이 없다는 점을
// 지키기 위해서다. 이 소스가 쓰는 import/export 는 아래 몇 가지뿐이라
// 그만 다루면 충분하다. 벗어나는 문법이 나오면 조용히 넘기지 않고 멈춘다.
//
//   import { a, b } from './x.js'
//   import name from './x.js'
//   export const|let|var|function|class NAME
//   export default <식>
//
// 쓰기: node build.mjs [내보낼 파일]   (기본값 piano.html)

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const ENTRY = 'src/main.js';

const read = (id) => readFileSync(resolve(ROOT, id), 'utf8');

/** './x.js' 를 불러오는 쪽 기준으로 풀어 저장소 기준 경로로 바꾼다. */
const resolveId = (from, spec) =>
  relative(ROOT, resolve(dirname(resolve(ROOT, from)), spec)).split('\\').join('/');

const IMPORT_NAMED = /^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?\s*$/;
const IMPORT_DEFAULT = /^import\s+([A-Za-z_$][\w$]*)\s+from\s*['"]([^'"]+)['"];?\s*$/;
const ANY_IMPORT = /^\s*import\b/;
const EXPORT_DECL = /^export\s+(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/;

/** 모듈 한 개를 레지스트리에 넣을 수 있는 모양으로 바꾼다. */
function transform(id) {
  const names = [];
  let hasDefault = false;
  const deps = [];

  const out = read(id).split('\n').map((line, i) => {
    const where = `${id}:${i + 1}`;

    const named = line.match(IMPORT_NAMED);
    if (named) {
      const spec = resolveId(id, named[2]);
      deps.push(spec);
      if (named[1].includes(' as ')) throw new Error(`${where}: 별칭 import 는 아직 못 다룹니다`);
      return `const {${named[1]}} = __req(${JSON.stringify(spec)});`;
    }

    const def = line.match(IMPORT_DEFAULT);
    if (def) {
      const spec = resolveId(id, def[2]);
      deps.push(spec);
      return `const ${def[1]} = __req(${JSON.stringify(spec)}).default;`;
    }

    if (ANY_IMPORT.test(line)) throw new Error(`${where}: 다룰 수 없는 import — ${line.trim()}`);

    const decl = line.match(EXPORT_DECL);
    if (decl) {
      names.push(decl[1]);
      return line.replace(/^export\s+/, '');
    }
    if (/^export\s+default\b/.test(line)) {
      hasDefault = true;
      return line.replace(/^export\s+default\s*/, 'const __default = ');
    }
    if (/^export\b/.test(line)) throw new Error(`${where}: 다룰 수 없는 export — ${line.trim()}`);
    return line;
  }).join('\n');

  const bindings = [...names.map((n) => `${n}: ${n}`), ...(hasDefault ? ['default: __default'] : [])];
  return { code: `${out}\n__exports(__x, {${bindings.join(', ')}});\n`, deps };
}

/** 진입점에서 닿는 모듈을 모두 모은다. */
function collect(entry) {
  const modules = new Map();
  const pending = [entry];
  while (pending.length) {
    const id = pending.pop();
    if (modules.has(id)) continue;
    const mod = transform(id);
    modules.set(id, mod);
    pending.push(...mod.deps);
  }
  return modules;
}

// 게으른 레지스트리라 모듈 순서는 상관없다. 다만 ESM 과 달리 끌어올림(hoisting)과
// 살아 있는 바인딩이 없으므로, 모듈끼리 고리를 이루면 틀어진다. 그래서 막아 둔다.
function assertNoCycle(modules) {
  const state = new Map();
  const walk = (id, trail) => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'going') throw new Error(`모듈이 고리를 이룹니다: ${[...trail, id].join(' → ')}`);
    state.set(id, 'going');
    for (const dep of modules.get(id).deps) walk(dep, [...trail, id]);
    state.set(id, 'done');
  };
  for (const id of modules.keys()) walk(id, []);
}

export function build(outFile = 'piano.html') {
  const modules = collect(ENTRY);
  assertNoCycle(modules);

  const registry = [...modules].map(([id, mod]) =>
    `${JSON.stringify(id)}: function (__x, __req) {\n${mod.code}}`).join(',\n');

  const script = `(function () {
'use strict';
// 모듈을 한 파일에 담기 위한 최소한의 레지스트리. 한 번만 실행되고 결과를 기억한다.
var __defs = {
${registry}
};
var __cache = {};
function __exports(target, values) { for (var k in values) target[k] = values[k]; }
function __req(id) {
  if (__cache[id]) return __cache[id];
  var x = (__cache[id] = {});
  __defs[id](x, __req);
  return x;
}
__req(${JSON.stringify(ENTRY)});
})();`;

  const css = read('styles.css');
  const html = read('index.html')
    .replace(/[ \t]*<link rel="stylesheet" href="\.\/styles\.css" \/>\n?/,
      `  <style>\n${css}\n  </style>\n`)
    .replace(/[ \t]*<script type="module" src="\.\/src\/main\.js"><\/script>\n?/,
      `  <script>\n${script}\n  </script>\n`)
    .replace('<body>', `<!--
  한 파일로 합친 판입니다. 이 파일만 있으면 설치도 서버도 없이 열 수 있습니다.
  고칠 때는 이 파일이 아니라 저장소의 src/ 를 고치고 \`npm run build\` 로 다시 만드세요.
-->
<body>`);

  // 바깥 파일을 가리키는 태그가 남아 있으면 끼워 넣기에 실패한 것이다.
  // (번들 안에는 모듈 이름으로 'src/main.js' 가 들어가므로 본문 전체를 봐선 안 된다.)
  for (const leftover of [/<link[^>]+styles\.css/, /<script[^>]+src=/]) {
    if (leftover.test(html)) {
      throw new Error(`바깥 파일을 아직 가리킵니다 (${leftover}) — index.html 이 바뀌었는지 보세요`);
    }
  }

  writeFileSync(resolve(ROOT, outFile), html);
  return { outFile, modules: modules.size, bytes: Buffer.byteLength(html) };
}

// 직접 실행했을 때만 파일을 쓴다. 테스트에서는 build() 만 가져다 쓴다.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = build(process.argv[2]);
  console.log(`${result.outFile} — 모듈 ${result.modules}개, ${(result.bytes / 1024).toFixed(0)}KB`);
}
