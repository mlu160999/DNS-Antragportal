import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createBundle } from '../build.js';

function fromSources(sources) {
  return createBundle(name => sources[name] || '');
}

test('shipped bundle exactly matches the six current modules', () => {
  assert.equal(readFileSync(new URL('../dist/app.bundle.js', import.meta.url), 'utf8'), createBundle());
});

test('build preserves function lines, live values and private block scope', () => {
  const sources = {
    'config.js': 'export let value = 1;',
    'model.js': 'import { value } from "./config.js";\nexport function next() {\n  return value + 1;\n}',
    'app.js': 'import { next } from "./model.js";\ncapture(next());'
  };
  const code = fromSources(sources);
  const result = [];
  runInNewContext(code + '\ncapture(typeof value, typeof next);', {capture: (...values) => result.push(values)});
  assert.deepEqual(result, [[2], ['undefined', 'undefined']]);
  assert.ok(code.includes('let value = 1;'));
  assert.ok(code.includes('function next() {\n  return value + 1;\n}'));
});

test('build leaves string contents unchanged', () => {
  const code = fromSources({'app.js': 'const message = "export const import";\ncapture(message);'});
  const result = [];
  runInNewContext(code, {capture: value => result.push(value)});
  assert.deepEqual(result, ['export const import']);
});

const invalidCases = [
  ['dependency order', {'config.js': 'import { x } from "./model.js";', 'model.js': 'export const x = 1;'}, /Modulreihenfolge/],
  ['duplicate declarations', {'config.js': 'const same = 1;', 'app.js': 'const same = 2;'}, /already been declared/],
  ['missing export', {'model.js': 'import { missing } from "./config.js";'}, /Import nicht unterstützt/],
  ['alias import', {'config.js': 'export const x = 1;', 'model.js': 'import { x as y } from "./config.js";'}, /Import nicht unterstützt/],
  ['default export', {'config.js': 'export default 1;'}, /benannte Exporte/]
];
for (const [label, sources, error] of invalidCases) {
  test('build rejects ' + label, () => assert.throws(() => fromSources(sources), error));
}
