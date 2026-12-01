// Applies Wmind's frontend changes to the upstream wisemapping-frontend checkout.
// Usage: node apply.cjs <frontend-root> <patches-dir>
const fs = require('fs');
const path = require('path');

const [root, dir] = process.argv.slice(2);
const edit = (file, pairs) => {
  const full = path.join(root, file);
  let text = fs.readFileSync(full, 'utf8');
  for (const [from, to] of pairs) {
    if (!text.includes(from)) {
      console.error(`apply: text not found in ${file}: ${from}`);
      process.exit(1);
    }
    text = text.split(from).join(to);
  }
  fs.writeFileSync(full, text);
};

// Markdown import (.md / .markdown) through the OPML importer.
const importDir = 'packages/mindplot/src/components/import';
fs.copyFileSync(path.join(dir, 'MarkdownImporter.ts'), path.join(root, importDir, 'MarkdownImporter.ts'));
edit(`${importDir}/TextImporterFactory.ts`, [
  ["import OPMLImporter from './OPMLImporter';", "import OPMLImporter from './OPMLImporter';\nimport MarkdownImporter from './MarkdownImporter';"],
  ["      case 'opml':\n        return new OPMLImporter(mapAsString);", "      case 'opml':\n        return new OPMLImporter(mapAsString);\n      case 'md':\n      case 'markdown':\n        return new MarkdownImporter(mapAsString);"],
]);
const dialog = 'packages/webapp/src/components/maps-page/action-dispatcher/import-dialog/index.tsx';
edit(dialog, [
  ["['wxml', 'mm', 'mmx', 'xmind', 'mmap', 'opml']", "['wxml', 'mm', 'mmx', 'xmind', 'mmap', 'opml', 'md', 'markdown']"],
  ['accept=".wxml,.mm,.mmx,.xmind,.mmap,.opml"', 'accept=".wxml,.mm,.mmx,.xmind,.mmap,.opml,.md,.markdown"'],
]);

// Mention Markdown wherever the supported formats are listed, in every language.
const formats = [
  ['MindManager, and OPML', 'MindManager, OPML, and Markdown'],
  ['MindManager 和 OPML', 'MindManager、OPML 和 Markdown'],
  ['MindManager 與 OPML', 'MindManager、OPML 與 Markdown'],
  ['MindManager 和OPML', 'MindManager、OPML 和 Markdown'],
];
const langFiles = [];
for (const d of ['packages/webapp/lang', 'packages/webapp/src/compiled-lang']) {
  for (const f of fs.readdirSync(path.join(root, d))) if (f.endsWith('.json')) langFiles.push(path.join(root, d, f));
}
langFiles.push(path.join(root, dialog));
for (const f of langFiles) {
  let text = fs.readFileSync(f, 'utf8');
  for (const [from, to] of formats) text = text.split(from).join(to);
  fs.writeFileSync(f, text);
}
console.log('apply: Markdown import added');
