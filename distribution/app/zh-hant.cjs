// Converts the frontend's Simplified Chinese ("zh") translations to Traditional Chinese (Taiwan)
// at image build time, so browsers set to zh-TW / zh-HK see a Traditional UI.
// zh-CN.json is converted too, so accounts saved with the zh-CN locale also get Traditional text.
// Usage: node zh-hant.cjs <frontend-root>
const fs = require('fs');
const path = require('path');
const OpenCC = require('opencc-js');

const convert = OpenCC.Converter({ from: 'cn', to: 'twp' });
const root = process.argv[2];

const walk = (dir, out) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if ((entry.name === 'zh.json' || entry.name === 'zh-CN.json') && /(^|\/)(lang|compiled-lang)$/.test(path.dirname(full))) out.push(full);
  }
  return out;
};

// Only string values are converted; keys and ICU argument names are ASCII and stay intact.
const convertValues = (node) => {
  if (typeof node === 'string') return convert(node);
  if (Array.isArray(node)) return node.map(convertValues);
  if (node && typeof node === 'object') {
    return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, convertValues(v)]));
  }
  return node;
};

const files = walk(path.join(root, 'packages'), []);
for (const file of files) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(file, JSON.stringify(convertValues(data), null, 2));
  console.log(`zh-hant: converted ${path.relative(root, file)}`);
}
// The editor core's own messages (default topic text, keyboard hints, errors).
const coreZh = path.join(root, 'packages/mindplot/src/components/lang/zh.ts');
if (fs.existsSync(coreZh)) {
  fs.writeFileSync(coreZh, convert(fs.readFileSync(coreZh, 'utf8')));
  console.log('zh-hant: converted packages/mindplot/src/components/lang/zh.ts');
}
if (files.length === 0) {
  console.error('zh-hant: no zh.json files found');
  process.exit(1);
}
