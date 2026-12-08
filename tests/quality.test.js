import { readdirSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { inspectJavaScript, inspectHtml, projectReport } from './quality.js';

const root = fileURLToPath(new URL('../', import.meta.url));

test('G4.2/G4.4 apply to all active own files, including the shipped bundle', () => {
  const report = projectReport(root);
  assert.deepEqual(report.violations, []);
});

test('quality checker rejects declarations but ignores their spelling in strings/comments', () => {
  assert.equal(inspectJavaScript('var wrong = 1;', 'fixture').forbiddenDeclarations, 1);
  assert.equal(inspectJavaScript('const text = "var"; // var', 'fixture').forbiddenDeclarations, 0);
  assert.equal(inspectHtml('<button onclick="save()">Save</button>', 'fixture').inlineHandlers, 1);
});

test('quality checker includes arrow functions and counts braces and blank lines', () => {
  const short = '() => {\n' + '\n'.repeat(38) + '}';
  const long = '() => {\n' + '\n'.repeat(39) + '}';
  assert.equal(inspectJavaScript(short, 'fixture').functions[0].lines, 40);
  assert.equal(inspectJavaScript(short, 'fixture').violations.length, 0);
  assert.equal(inspectJavaScript(long, 'fixture').functions[0].lines, 41);
  assert.equal(inspectJavaScript(long, 'fixture').violations.length, 1);
});


// Gewünschte übersichtliche Struktur: sechs klar getrennte Anwendungsmodule.
test('application uses exactly six responsibility-based modules', () => {
  const actual = readdirSync(new URL('../js/', import.meta.url)).filter(name => name.endsWith('.js')).sort();
  assert.deepEqual(actual, ['app.js', 'config.js', 'dns.js', 'model.js', 'storage.js', 'view.js']);
});
