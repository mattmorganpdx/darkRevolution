import { expect, it } from 'vitest';

const files = import.meta.glob<string>('./**/*.ts', { query: '?raw', import: 'default', eager: true });
const PURE = /^\.\/((sim|data|bots)\/|journey\.ts$)/;
const isTest = (path: string) => path.endsWith('.test.ts');

/** The code without its comments and strings, but with where it imports from. */
const codeOf = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$|\s\/\/ .*$/gm, '');
const withoutStrings = (code: string) => code.replace(/'[^'\n]*'|"[^"\n]*"/g, "''");
const importsOf = (code: string) => [...code.matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)].map((m) => m[1]);

function resolve(from: string, to: string): string {
  const parts = from.split('/').slice(0, -1);
  for (const part of to.split('/')) part === '..' ? parts.pop() : part !== '.' && parts.push(part);
  const base = `./${parts.filter((p) => p !== '.').join('/')}`;
  return [`${base}.ts`, `${base}/index.ts`, base].find((path) => path in files) ?? base;
}

/** What is wrong with a file that is to be pure. */
function faults(path: string): string[] {
  const code = codeOf(files[path]);
  const found: string[] = [];
  for (const to of importsOf(code)) {
    const target = to.startsWith('.') ? resolve(path, to) : to;
    if (!PURE.test(target) && !/^\.\/core\//.test(target)) found.push(`imports ${target}`);
  }
  const used = withoutStrings(code).match(/\b(window|document|globalThis|navigator|localStorage|performance|Date|setTimeout|setInterval|requestAnimationFrame|crypto|Math\.random)\b/g);
  return [...found, ...new Set(used ?? [])];
}

/** The pure folders, and whatever in `core` they lean on. */
function reached(): string[] {
  const seen = new Set(Object.keys(files).filter((path) => PURE.test(path) && !isTest(path)));
  for (const path of seen) for (const to of importsOf(codeOf(files[path]))) if (to.startsWith('.')) seen.add(resolve(path, to));
  return [...seen];
}

it('finds the files, and the faults it is for', () => {
  expect(reached()).toContain('./sim/step.ts');
  expect(reached()).toContain('./core/rng.ts');
  files['./sim/bad.ts'] = "import { x } from '../render/view';\nconst t = Date.now() + Math.random(); // window\n";
  expect(faults('./sim/bad.ts')).toEqual(['imports ./render/view.ts', 'Date', 'Math.random']);
  delete files['./sim/bad.ts'];
});

it('keeps sim, data and bots free of the page, the clock and luck that is not seeded', () => {
  const wrong = Object.fromEntries(reached().map((path) => [path, faults(path)]).filter(([, list]) => list.length));
  expect(wrong).toEqual({});
});
