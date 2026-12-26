// scripts/verify-assets.cjs
// 自動檢查 index.html、動態載入器與 sw.js PRECACHE_URLS 的檔名與 ?v= 版本是否完全一致且實體檔案皆存在
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const champJs = fs.readFileSync(path.join(ROOT, 'coffee-champion-recipes.js'), 'utf8');
const schoolJs = fs.readFileSync(path.join(ROOT, 'coffee-brew-school.js'), 'utf8');
const lazyJs = fs.existsSync(path.join(ROOT, 'coffee-lazy-loader.js'))
  ? fs.readFileSync(path.join(ROOT, 'coffee-lazy-loader.js'), 'utf8')
  : '';
const visualJs = fs.readFileSync(path.join(ROOT, 'coffee-visual-ui.js'), 'utf8');
const reportJs = fs.existsSync(path.join(ROOT, 'coffee-monthly-report.js'))
  ? fs.readFileSync(path.join(ROOT, 'coffee-monthly-report.js'), 'utf8')
  : '';

function extractLocalAssets(text) {
  const found = new Set();
  const re = /['"](\.\/[A-Za-z0-9_.\-\/]+\.(?:js|css|json|webmanifest|png|svg|webp)(?:\?v=[A-Za-z0-9_.\-]+)?)['"]/g;
  let m;
  while ((m = re.exec(text)) !== null) {
    found.add(m[1]);
  }
  return found;
}

const htmlAssets = extractLocalAssets(html);
const champAssets = extractLocalAssets(champJs);
const schoolAssets = extractLocalAssets(schoolJs);
const lazyAssets = extractLocalAssets(lazyJs);
const visualAssets = extractLocalAssets(visualJs);
const reportAssets = extractLocalAssets(reportJs);
const requiredAssets = new Set([
  ...htmlAssets,
  ...champAssets,
  ...schoolAssets,
  ...lazyAssets,
  ...visualAssets,
  ...reportAssets
]);

const swMatch = sw.match(/const PRECACHE_URLS\s*=\s*\[([\s\S]*?)\];/);
if (!swMatch) {
  console.error('ERROR: Could not parse PRECACHE_URLS in sw.js');
  process.exit(1);
}
const swAssets = extractLocalAssets(swMatch[1]);

const errors = [];

// 1. Every asset referenced in index.html / dynamic loader must be in sw.js with identical ?v=
for (const asset of requiredAssets) {
  if (!swAssets.has(asset)) {
    const base = asset.split('?')[0];
    const swSameBase = [...swAssets].find(a => a.split('?')[0] === base);
    if (swSameBase) {
      errors.push(`Version mismatch for ${base}: referenced "${asset}" vs sw.js "${swSameBase}"`);
    } else {
      errors.push(`Missing from sw.js PRECACHE_URLS: "${asset}"`);
    }
  }
}

// 2. Every asset listed in sw.js PRECACHE_URLS must exist on disk
for (const asset of swAssets) {
  const relPath = asset.split('?')[0].replace(/^\.\//, '');
  if (!fs.existsSync(path.join(ROOT, relPath))) {
    errors.push(`File in sw.js does not exist on disk: "${relPath}"`);
  }
}

// 3. No duplicate base filenames in sw.js
const seenBase = new Map();
for (const asset of swAssets) {
  const base = asset.split('?')[0];
  if (seenBase.has(base)) {
    errors.push(`Duplicate entry in sw.js for ${base}: "${seenBase.get(base)}" and "${asset}"`);
  }
  seenBase.set(base, asset);
}

if (errors.length) {
  console.error('Asset version verification FAILED:');
  errors.forEach(e => console.error('  - ' + e));
  process.exit(1);
}

console.log(`OK: Verified ${requiredAssets.size} referenced assets and ${swAssets.size} sw.js precache entries (0 mismatches).`);
