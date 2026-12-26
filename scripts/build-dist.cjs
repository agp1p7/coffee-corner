// scripts/build-dist.cjs
// Production readiness build verification: syntax check (CJS + ESM), asset & SW
// consistency verification, and gzipped transfer budget report.
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const cp = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');

function runNode(args, label) {
  const res = cp.spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit' });
  if (res.status !== 0) {
    console.error(`FAIL: ${label}`);
    process.exit(res.status || 1);
  }
}

function fmtKB(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function measureFile(rel) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) return null;
  const buf = fs.readFileSync(full);
  const gz = zlib.gzipSync(buf, { level: 9 });
  return { rel, raw: buf.length, gz: gz.length };
}

console.log('=== Coffee Corner Production Build & Budget Verification ===\n');

// 1. Syntax-check every top-level JS file (standard + ESM)
const jsFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.js')).sort();
for (const file of jsFiles) {
  if (file === 'coffee-cloud-sync.js') {
    // ESM syntax check
    const code = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const esmRes = cp.spawnSync(process.execPath, ['--input-type=module', '--check'], {
      cwd: ROOT,
      input: code,
      stdio: ['pipe', 'inherit', 'inherit']
    });
    if (esmRes.status !== 0) {
      console.error(`FAIL: ESM syntax check failed for ${file}`);
      process.exit(esmRes.status || 1);
    }
  } else {
    runNode(['--check', file], `Syntax check (${file})`);
  }
}
console.log(`OK: Syntax check passed for all ${jsFiles.length} JS files (including ESM).\n`);

// 2. Run asset & SW precache version consistency check
runNode([path.join('scripts', 'verify-assets.cjs')], 'Asset & SW precache verification');
console.log('');

// 3. Measure initial HTML/CSS/JS vs lazy-loaded JS vs image assets
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const initialAssets = new Set(['index.html']);
const assetRe = /['"](\.\/[A-Za-z0-9_.\-\/]+\.(?:js|css))(?:\?[^'"]*)?['"]/g;
let m;
while ((m = assetRe.exec(html)) !== null) {
  initialAssets.add(m[1].replace(/^\.\//, ''));
}

const lazyMod = require(path.join(ROOT, 'coffee-lazy-loader.js'));
const lazyFiles = new Set(
  Object.values(lazyMod.MANIFEST)
    .map((entry) => entry.src.split('?')[0].replace(/^\.\//, ''))
    .filter((f) => !initialAssets.has(f))
);

let initRaw = 0;
let initGz = 0;
const initList = [];
for (const f of [...initialAssets].sort()) {
  const stat = measureFile(f);
  if (stat) {
    initRaw += stat.raw;
    initGz += stat.gz;
    initList.push(stat);
  }
}

let lazyRaw = 0;
let lazyGz = 0;
for (const f of [...lazyFiles].sort()) {
  const stat = measureFile(f);
  if (stat) {
    lazyRaw += stat.raw;
    lazyGz += stat.gz;
  }
}

const dataStat = measureFile('champions-data.json');
const emptyStates = ['beans.webp', 'journal.webp', 'report.webp']
  .map((f) => measureFile(path.join('assets', 'empty-states', f)))
  .filter(Boolean);
const ogStat = measureFile(path.join('assets', 'og-cover.png'));

console.log('--- Bundle & Asset Size Budget ---');
console.log(`Initial shell (${initList.length} HTML/CSS/JS files): ${fmtKB(initRaw)} raw | ${fmtKB(initGz)} gzip`);
console.log(`Lazy on-demand JS (${lazyFiles.size} files): ${fmtKB(lazyRaw)} raw | ${fmtKB(lazyGz)} gzip`);
if (dataStat) {
  console.log(`Champions data JSON (lazy): ${fmtKB(dataStat.raw)} raw | ${fmtKB(dataStat.gz)} gzip`);
}
if (emptyStates.length) {
  const esRaw = emptyStates.reduce((a, b) => a + b.raw, 0);
  console.log(`Empty-state WebP illustrations (${emptyStates.length} files): ${fmtKB(esRaw)} total`);
}
if (ogStat) {
  console.log(`OG cover image (assets/og-cover.png): ${fmtKB(ogStat.raw)}`);
}

const MAX_INIT_GZ_KB = 400;
if (initGz / 1024 > MAX_INIT_GZ_KB) {
  console.error(`\nFAIL: Initial shell gzip (${fmtKB(initGz)}) exceeds ${MAX_INIT_GZ_KB} KB budget!`);
  process.exit(1);
}

console.log(`\nPASS: Build verification green (initial shell gzip ${fmtKB(initGz)} <= ${MAX_INIT_GZ_KB} KB budget).`);
