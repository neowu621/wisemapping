// Renames the product shown to users from "WiseMapping" to the given name at image build time.
// The license-required "Powered by WiseMapping" credit, the copyright line and the WXML file
// format name are kept. Usage: node rebrand.cjs <frontend-root> <name>
const fs = require('fs');
const path = require('path');

const [root, name] = process.argv.slice(2);
const keep = /Powered by WiseMapping|WiseMapping LLC|WiseMapping \(WXML\)/g;

const rename = (text) => {
  const kept = [];
  const masked = text.replace(keep, (m) => `\u0000${kept.push(m) - 1}\u0000`);
  return masked.replace(/WiseMapping/g, name).replace(/\u0000(\d+)\u0000/g, (_, i) => kept[i]);
};

const files = [];
for (const pkg of ['webapp', 'editor']) {
  for (const dir of ['lang', 'src/compiled-lang']) {
    const full = path.join(root, 'packages', pkg, dir);
    if (!fs.existsSync(full)) continue;
    for (const f of fs.readdirSync(full)) if (f.endsWith('.json')) files.push(path.join(full, f));
  }
}
files.push(path.join(root, 'packages/webapp/index.html'), path.join(root, 'packages/webapp/public/manifest.json'));

let total = 0;
for (const file of files) {
  const before = fs.readFileSync(file, 'utf8');
  const after = rename(before);
  if (after !== before) {
    fs.writeFileSync(file, after);
    total += 1;
  }
}
console.log(`rebrand: renamed WiseMapping to ${name} in ${total} files`);
if (total < 5) {
  console.error('rebrand: too few files changed, the frontend layout probably changed');
  process.exit(1);
}
