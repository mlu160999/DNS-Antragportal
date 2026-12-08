import { fileURLToPath } from 'node:url';
import { parse } from 'acorn';
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Besucht alle Syntaxknoten, auch verschachtelte und anonyme Funktionen. */
export function visit(node, action) {
  if (!node || typeof node !== 'object') return;
  if (typeof node.type === 'string') action(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach(child => visit(child, action));
    else if (value && typeof value === 'object') visit(value, action);
  }
}

/** Zählt echte Deklarationen und physische Funktionszeilen, nicht Texttreffer. */
export function inspectJavaScript(source, file, sourceType = 'module') {
  const tree = parse(source, { ecmaVersion: 2022, sourceType, locations: true });
  const functions = [];
  const violations = [];
  let forbiddenDeclarations = 0;
  visit(tree, node => {
    if (node.type === 'VariableDeclaration' && !['const', 'let'].includes(node.kind)) {
      forbiddenDeclarations += 1;
      violations.push(file + ':' + node.loc.start.line + ' G4.2: ' + node.kind);
    }
    if (['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(node.type)) {
      const lines = node.loc.end.line - node.loc.start.line + 1;
      const entry = { file, name: node.id?.name || '(anonymous)', line: node.loc.start.line, lines };
      functions.push(entry);
      if (lines > 40) violations.push(file + ':' + entry.line + ' G4.4: ' + lines + ' lines');
    }
  });
  return { file, forbiddenDeclarations, functions, violations };
}

/** Sucht Eventattribute im HTML; das Browserregressionstest prüft zusätzlich den DOM. */
export function inspectHtml(source, file) {
  const inlineHandlers = [...source.matchAll(/\bon[a-z]+\s*=/gi)].length;
  return { file, inlineHandlers, violations: inlineHandlers ? [file + ' G4.2: inline handlers'] : [] };
}

/** Liefert eigene aktive Dateien; historische Backups und Fremdpakete sind ausgeschlossen. */
export function ownFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (['node_modules', 'backups', '.git'].includes(entry.name)) continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...ownFiles(path));
    else if (/\.(m?js|html)$/.test(entry.name) && !entry.name.endsWith('.report.html')) files.push(path);
  }
  return files.sort();
}

/** Prüft Anwendung, Bundle, Buildwerkzeuge und JavaScript-Tests gemeinsam. */
export function projectReport(root) {
  const files = ownFiles(root).map(path => {
    const file = relative(root, path).replaceAll('\\', '/');
    const source = readFileSync(path, 'utf8');
    if (file.endsWith('.html')) return inspectHtml(source, file);
    const mode = ['boot.js', 'dist/app.bundle.js'].includes(file) ? 'script' : 'module';
    return inspectJavaScript(source, file, mode);
  });
  const functions = files.flatMap(file => file.functions || []);
  return { scope: 'Own active JS/HTML, including bundle, tools and JS tests; excluding backups/node_modules/reports',
    files, maxFunctionLines: Math.max(0, ...functions.map(entry => entry.lines)),
    forbiddenDeclarations: files.reduce((sum, file) => sum + (file.forbiddenDeclarations || 0), 0),
    inlineHandlers: files.reduce((sum, file) => sum + (file.inlineHandlers || 0), 0),
    violations: files.flatMap(file => file.violations) };
}

// Direkter Aufruf schreibt den Prüfnachweis; beim Import wird nichts ausgeführt.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = new URL('../', import.meta.url);
  const report = projectReport(fileURLToPath(root));
  mkdirSync(new URL('docs/nachweise/', root), { recursive: true });
  writeFileSync(new URL('docs/nachweise/g4-quality.json', root), JSON.stringify(report, null, 2), 'utf8');
  console.log(JSON.stringify({ maxFunctionLines: report.maxFunctionLines,
    forbiddenDeclarations: report.forbiddenDeclarations, inlineHandlers: report.inlineHandlers, violations: report.violations }));
  if (report.violations.length) process.exitCode = 1;
}
