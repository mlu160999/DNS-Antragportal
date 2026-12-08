import { parse } from 'acorn';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

// Feste Reihenfolge: Jede Datei steht nach ihren Abhängigkeiten. Kein allgemeiner Bundler.
const modules = ['config.js', 'model.js', 'storage.js', 'view.js', 'dns.js', 'app.js'];

/** Entfernt nur geprüfte Import-/Export-Syntax; Funktionskörper bleiben unverändert. */
function classicSource(source, available, name) {
  const tree = parse(source, { ecmaVersion: 2022, sourceType: 'module' });
  const exported = new Set();
  let result = source;
  for (const node of [...tree.body].reverse()) {
    if (node.type === 'ImportDeclaration') {
      const dependency = available.get(node.source.value.split('?')[0]);
      if (!dependency) throw new Error('Falsche Modulreihenfolge: ' + node.source.value);
      for (const item of node.specifiers) {
        if (item.type !== 'ImportSpecifier' || item.imported.name !== item.local.name
          || !dependency.has(item.imported.name)) throw new Error('Import nicht unterstützt: ' + name);
      }
      result = result.slice(0, node.start) + result.slice(node.start, node.end).replace(/[^\r\n]/g, ' ') + result.slice(node.end);
    } else if (node.type.startsWith('Export')) {
      const declaration = node.declaration;
      if (node.type !== 'ExportNamedDeclaration' || !declaration) throw new Error('Nur direkte benannte Exporte.');
      const ids = declaration.type === 'VariableDeclaration'
        ? declaration.declarations.map(item => item.id) : [declaration.id];
      for (const id of ids) {
        if (id?.type !== 'Identifier') throw new Error('Nicht unterstützte Exportform.');
        exported.add(id.name);
      }
      result = result.slice(0, node.start) + result.slice(node.start, declaration.start).replace(/[^\r\n]/g, ' ') + result.slice(declaration.start);
    }
  }
  available.set('./' + name, exported);
  return result;
}

/** Verbindet die sechs bekannten Module zu einem lesbaren Script für den Doppelklick. */
export function createBundle(readSource = name => readFileSync(new URL('./js/' + name, import.meta.url), 'utf8')) {
  const available = new Map();
  const parts = [];
  for (const name of modules) parts.push('// Quelle: js/' + name + '\n' + classicSource(readSource(name), available, name));
  const code = '// Generiert mit npm run build. Nur die Quellen in js/ bearbeiten.\n"use strict";\n{\n' + parts.join('\n') + '\n}\n';
  new Script(code); // Syntaxprüfung vor dem Schreiben, auch auf doppelte Deklarationen.
  return code;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const code = createBundle();
  mkdirSync(new URL('./dist/', import.meta.url), { recursive: true });
  writeFileSync(new URL('./dist/app.bundle.js', import.meta.url), code, 'utf8');
  console.log('Bundle aus sechs Modulen erzeugt. Browserdaten bleiben unverändert.');
}
