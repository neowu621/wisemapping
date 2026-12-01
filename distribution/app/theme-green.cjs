// Re-colours the WiseMapping frontend from the stock orange to a light-green / teal theme
// at image build time. Usage: node theme-green.cjs <frontend-root>
const fs = require('fs');
const path = require('path');

const root = process.argv[2];

// Orange palette -> teal palette (case-insensitive).
const colors = [
  ['#ffa800', '#2a9d8a'], // primary main
  ['#ffb74d', '#5bbfae'], // primary light
  ['#ffcc80', '#bfe5dc'],
  ['#ffcb66', '#9fd6ca'], // input borders
  ['#cc8500', '#1f7a6c'], // dark-mode primary
  ['#cc8400', '#1f7a6c'],
  ['#e57500', '#1f7a6c'],
  ['#b37300', '#2a6f66'],
  ['#996400', '#12343b'],
  ['rgba(255, 168, 0,', 'rgba(42, 157, 138,'],
  ['rgb(241, 163, 39)', 'rgb(42, 157, 138)'],
];

// Page backgrounds of the webapp theme: pale mint in light mode, deep teal in dark mode.
const themeFile = 'packages/webapp/src/theme/index.ts';
const themeEdits = [
  ["default: isLight ? '#fafafa' : '#2a2a2a'", "default: isLight ? '#f1f7f4' : '#12343b'"],
  ["paper: isLight ? '#ffffff' : '#1e1e1e'", "paper: isLight ? '#ffffff' : '#0f2c32'"],
  ["primary: isLight ? '#333333' : '#ffffff'", "primary: isLight ? '#12343b' : '#ffffff'"],
];

// User-pickable colours (topic/label palettes) and third-party brand marks keep their colours.
const skip = [/label-colors\.ts$/, /color-picker\/colors\.json$/, /google-icon/, /\/test\//];

const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const walk = (dir, out) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|css|scss|svg|json)$/.test(entry.name)) out.push(full);
  }
  return out;
};

let total = 0;
for (const pkg of ['packages/webapp/src', 'packages/editor/src']) {
  for (const file of walk(path.join(root, pkg), [])) {
    if (skip.some((re) => re.test(file))) continue;
    let text = fs.readFileSync(file, 'utf8');
    let count = 0;
    for (const [from, to] of colors) {
      text = text.replace(new RegExp(escape(from), 'gi'), () => {
        count++;
        return to;
      });
    }
    if (count > 0) {
      fs.writeFileSync(file, text);
      total += count;
    }
  }
}

const themePath = path.join(root, themeFile);
let theme = fs.readFileSync(themePath, 'utf8');
for (const [from, to] of themeEdits) {
  if (!theme.includes(from)) {
    console.error(`theme-green: expected text not found in ${themeFile}: ${from}`);
    process.exit(1);
  }
  theme = theme.replace(from, to);
}
fs.writeFileSync(themePath, theme);

console.log(`theme-green: replaced ${total} colour values`);
if (total < 10) {
  console.error('theme-green: too few replacements, the frontend layout probably changed');
  process.exit(1);
}
