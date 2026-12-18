#!/usr/bin/env node
import { readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';

const dist = join(process.cwd(), 'dist');
const publicData = join(process.cwd(), 'public', 'data');

function walk(dir, pred = () => true) {
  const out = [];
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...walk(p, pred));
    else if (pred(p)) out.push(p);
  }
  return out;
}

function gzipSize(path) {
  return gzipSync(readFileSync(path)).length;
}

function sum(files) {
  let raw = 0;
  let gz = 0;
  for (const f of files) {
    raw += statSync(f).size;
    gz += gzipSize(f);
  }
  return { raw, gz, count: files.length };
}

function fmt(n) {
  if (n > 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  if (n > 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${n} B`;
}

const assets = walk(join(dist, 'assets'));
const appJs = assets.filter((f) => f.endsWith('.js') && !/three|vendor/.test(f));
const threeJs = assets.filter((f) => /three/i.test(f) && f.endsWith('.js'));
const vendorJs = assets.filter((f) => /vendor/i.test(f) && f.endsWith('.js'));
const css = assets.filter((f) => f.endsWith('.css'));
const geo = walk(publicData, (p) => p.endsWith('.json'));

const report = {
  generatedAt: new Date().toISOString(),
  appBundle: sum([...appJs, ...css]),
  threeVendor: sum([...threeJs, ...vendorJs]),
  geoData: sum(geo),
};

const lines = [
  '# Bundle size report',
  '',
  `| Category | Files | Raw | Gzip |`,
  `| --- | ---: | ---: | ---: |`,
  `| App (JS/CSS excl. Three/vendor) | ${report.appBundle.count} | ${fmt(report.appBundle.raw)} | ${fmt(report.appBundle.gz)} |`,
  `| Three.js + vendor | ${report.threeVendor.count} | ${fmt(report.threeVendor.raw)} | ${fmt(report.threeVendor.gz)} |`,
  `| Geographical data (public/data) | ${report.geoData.count} | ${fmt(report.geoData.raw)} | ${fmt(report.geoData.gz)} |`,
  '',
];

console.log(lines.join('\n'));
writeFileSync(join(process.cwd(), 'docs', 'BUNDLE_SIZE.json'), JSON.stringify(report, null, 2));
