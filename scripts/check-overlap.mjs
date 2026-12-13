// Checks the demo for overlapping content: a button, chip, text or tile drawing must not sit on top of something else.
// Opens every tab in several screen sizes and languages, also with longer names and 40 % longer texts.
//
//   npm i --no-save playwright-core        (once; uses the installed Chrome or Chromium)
//   node scripts/check-overlap.mjs                         all languages, all tabs, all sizes
//   node scripts/check-overlap.mjs --lang de,fr --quick    some languages, 4 sizes
//   node scripts/check-overlap.mjs --chrome "C:\Program Files\Google\Chrome\Application\chrome.exe"
//
// Exit code 1 when something overlaps; the list is printed and screenshots are written to docs/overlap (not committed).
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {inject, languages} from './i18n.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const arg = name => { const i = process.argv.indexOf(`--${name}`); return i > 0 ? process.argv[i + 1] : null; };
const flag = name => process.argv.includes(`--${name}`);
let chromium;
try { ({chromium} = await import('playwright-core')); } catch { try { ({chromium} = await import('playwright')); } catch { console.error('Needs playwright-core: npm i --no-save playwright-core'); process.exit(2); } }

const chrome = arg('chrome') || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find(p => fs.existsSync(p));
const langs = (arg('lang') || ['pl', 'en', ...Object.keys(languages()), 'long'].join(',')).split(',');
const tabs = (arg('tabs') ?? ',pokoje,pokoje/salon,pokoje/kuchnia,pokoje/sypialnia,klimat,ogrzewanie,rolety,multimedia,pogoda,kalendarz,energia,ochrona,osoby,kosze,f1,pilka,wlasna-1,ustawienia').split(',');
const sizes = (arg('sizes') || (flag('quick') ? '360x780,768x1024,1280x720,1920x1080' : '360x780,390x844,600x960,768x1024,1024x768,1280x720,1280x800,1366x768,1440x900,1920x1080'))
  .split(',').map(s => s.split('x').map(Number));
const themes = (arg('themes') || 'dark').split(',');
const outDir = path.join(root, 'docs', 'overlap');

// "long": German with every text 40 % longer (pseudo-translation), to catch layouts that only just fit
const stretched = (() => {
  const de = languages().de; if (!de) return null;
  const grow = s => { const plain = s.replace(/<[^>]*>|\{\w+\}/g, '').trim(); const add = Math.ceil(plain.length * .4); return add ? `${s} ${plain.repeat(3).slice(0, add)}` : s; };
  const strings = Object.fromEntries(Object.entries(de.strings || {}).map(([k, v]) => [k, typeof v === 'string' ? grow(v) : v]));
  const file = path.join(os.tmpdir(), `aura-domu-long-${process.pid}.js`);
  fs.writeFileSync(file, inject(fs.readFileSync(path.join(root, 'src', 'aura-domu.js'), 'utf8'), {...languages(), de: {...de, strings}}));
  return file;
})();

// small static server for the repo (demo + dist), plus the stretched build
const types = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.svg': 'image/svg+xml', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp'};
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  let file = url === '/long.js' ? stretched : path.join(root, path.normalize(url).replace(/^([/\\])+/, ''));
  if (file && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!file || !file.startsWith(url === '/long.js' ? os.tmpdir() : root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {'content-type': types[path.extname(file)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/demo/`;

// runs in the page: every pair of visible things that overlap (buttons, chips, text, tile drawings)
function findOverlaps() {
  const out = [], host = window.auraDemo.el, root = host.shadowRoot;
  const visible = el => { for (let e = el; e && e !== host; e = e.parentElement || e.getRootNode().host) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < .05) return false; } return true; };
  const ctl = 'button,.mini,a[href],input,select,[role=button],summary';
  const union = rs => rs.reduce((a, c) => ({l: Math.min(a.l, c.l), t: Math.min(a.t, c.t), r: Math.max(a.r, c.r), b: Math.max(a.b, c.b)}));
  const cut = (a, c) => ({l: Math.max(a.l, c.l), t: Math.max(a.t, c.t), r: Math.min(a.r, c.r), b: Math.min(a.b, c.b)});
  const ok = q => q.r - q.l > 1 && q.b - q.t > 1;
  const box = r => ({l: r.left, t: r.top, r: r.right, b: r.bottom});
  const items = [];
  for (const e of root.querySelectorAll('*')) {
    if (e.closest('svg') && e.tagName.toLowerCase() !== 'svg') continue;
    // deliberate layers: invisible tap area over a room tile, floating room bar, closed menus
    if (e.matches('.room-hit') || e.closest('.room-strip')) continue;
    const d = e.closest('details'); if (d && !d.open && !e.closest('summary')) continue;
    const hasText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const kind = e.matches(ctl) ? 'button' : e.matches('.tile-art') ? 'drawing' : hasText ? 'text' : null;
    if (!kind || kind === 'button' && e.parentElement?.closest(ctl) || kind === 'text' && e.closest(ctl)) continue;
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || !visible(e)) continue;
    let clip = box(r);
    for (let a = e.parentElement; a; a = a.parentElement) { const s = getComputedStyle(a); if (/(hidden|auto|scroll|clip)/.test(s.overflow + s.overflowX + s.overflowY)) clip = cut(clip, box(a.getBoundingClientRect())); }
    if (!ok(clip)) continue;
    let parts = [clip];
    if (kind === 'text') {
      parts = [];
      for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const rg = document.createRange(); rg.selectNodeContents(n); for (const c of rg.getClientRects()) { const q = cut(clip, box(c)); if (ok(q)) parts.push(q); } }
    }
    if (kind === 'drawing') { const rs = [...e.querySelectorAll('path,line,rect,circle,ellipse,polyline,polygon')].map(c => box(c.getBoundingClientRect())).filter(ok); if (rs.length) parts = [cut(clip, union(rs))]; }
    if (parts.length) items.push({e, kind, parts});
  }
  const name = e => `${e.tagName.toLowerCase()}${(e.getAttribute('class') || '').trim() ? '.' + e.getAttribute('class').trim().split(/\s+/).join('.') : ''} "${(e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const A = items[i], B = items[j];
    if (A.kind === 'drawing' && B.kind === 'drawing' || A.e.contains(B.e) || B.e.contains(A.e)) continue;
    let best = 0;
    for (const a of A.parts) for (const c of B.parts) { const w = Math.min(a.r, c.r) - Math.max(a.l, c.l), h = Math.min(a.b, c.b) - Math.max(a.t, c.t); if (w > 3 && h > 3) best = Math.max(best, w * h); }
    if (best) out.push(`${A.kind} ${name(A.e)} ↔ ${B.kind} ${name(B.e)}`);
  }
  return out;
}

// longer device and room names (on top of the language), like a real home with "Wohnzimmer Obergeschoss"
function longNames() {
  const el = window.auraDemo.el, h = el._hass;
  const walk = o => Array.isArray(o) ? o.map(walk) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'name' && typeof v === 'string' ? `${v} Obergeschoss` : walk(v)])) : o;
  el.setConfig(walk(el.config));
  const states = {};
  for (const [id, s] of Object.entries(h.states)) states[id] = s.attributes.friendly_name ? {...s, attributes: {...s.attributes, friendly_name: `${s.attributes.friendly_name} mit langem Namen`}} : s;
  el.hass = {...h, states};
}

const browser = await chromium.launch({executablePath: chrome});
const found = new Map();
let checked = 0;
for (const lang of langs) for (const theme of themes) for (const [w, h] of sizes) for (const names of [false, true]) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}});
  const page = await ctx.newPage();
  for (const tab of tabs) {
    const q = lang === 'long' ? `lang=de&src=/long.js` : `lang=${lang}`;
    await page.goto(`${base}?${q}&theme=${theme}${tab.startsWith('wlasna') ? '&own_tab' : ''}${tab ? `#${tab}` : ''}`);
    await page.waitForFunction(() => window.auraDemo?.el?.shadowRoot?.querySelector('.tile'), null, {timeout: 15000}).catch(() => {});
    await page.waitForTimeout(900);
    if (names) { await page.evaluate(longNames); await page.waitForTimeout(700); }
    // let the card finish its render and the layout pass after it (fitting the drawings runs in the next frame)
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 150)))));
    const hits = await page.evaluate(findOverlaps);
    checked++;
    if (!hits.length) continue;
    const where = `${lang} ${theme} ${w}x${h} #${tab || 'home'}${names ? ' long names' : ''}`;
    for (const hit of hits) { if (!found.has(hit)) found.set(hit, []); found.get(hit).push(where); }
    fs.mkdirSync(outDir, {recursive: true});
    await page.screenshot({path: path.join(outDir, `${where.replace(/[^\w-]+/g, '_')}.png`)});
  }
  await ctx.close();
}
await browser.close();
server.close();
if (stretched) fs.rmSync(stretched, {force: true});
for (const [hit, where] of found) console.log(`${hit}\n    ${where.slice(0, 6).join(' | ')}${where.length > 6 ? ` | +${where.length - 6}` : ''}`);
console.log(`${checked} views checked, ${found.size} overlaps`);
process.exit(found.size ? 1 : 0);
