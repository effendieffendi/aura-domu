// Settings: on/off pairs show the positive choice first, hints keep a gap to the buttons below
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const settingsHTML = c => { const html = {}; c.setHTML = (id, v) => { html[id] = v; }; c.queue = () => {}; c.renderSettings([], []); return Object.values(html).join('\n'); };
const hass = () => makeHass({entities:[{id:'person.ania', name:'Ania', state:'home'}, {id:'weather.home', name:'Dom', state:'cloudy', attrs:{temperature:7}}]});
const order = (html, act) => [...html.matchAll(new RegExp(`data-act="${act}"[^>]*data-(?:mode|val|key)="([^"]+)"`, 'g'))].map(m => m[1]);

test('on/off pairs in Settings start with the positive choice', () => {
  const html = settingsHTML(cardWith(hass(), {}));
  for (const act of ['room-menu', 'kiosk-mode']) {
    const o = order(html, act);
    if (o.length) assert.deepEqual(o, ['on', 'off'], act);
  }
  // ui-flag pairs: positive label before negative one
  const pairs = [['Widoczny', 'Ukryty'], ['Włączone', 'Wyłączone'], ['Widoczne', 'Ukryte']];
  const flags = [...html.matchAll(/<div class="modes">((?:<button class="preset" data-act="ui-flag"[^]*?<\/button>)+)<\/div>/g)].map(m => [...m[1].matchAll(/>([^<>]+)<\/button>/g)].map(x => x[1].trim()));
  assert.ok(flags.length >= 1, 'ui-flag pairs rendered');
  for (const f of flags) for (const [pos, neg] of pairs) if (f.includes(pos) && f.includes(neg)) assert.ok(f.indexOf(pos) < f.indexOf(neg), f.join(' / '));
});

test('Settings hints wrap long words and keep a gap to the button below', async () => {
  const {readFile} = await import('node:fs/promises');
  const src = await readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const rule = src.match(/#settings \.tile \.note-line\{([^}]*)\}/)?.[1] || '';
  assert.match(rule, /margin-bottom:[1-9]px/);
  assert.match(rule, /overflow-wrap:anywhere/);
  assert.match(rule, /min-width:0/);
});

test('Settings headings are bold, hints stay small and plain', async () => {
  const {readFile} = await import('node:fs/promises');
  const src = await readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const rule = src.match(/#settings \.ui-pref>p:first-child,#settings \.tile \.card-body>p:not\(\[class\]\),#settings \.tile \.note-line\.set-label\{([^}]*)\}/)?.[1] || '';
  assert.match(rule, /font-weight:600/);
  const html = settingsHTML(cardWith(hass(), {}));
  for (const l of ['Język', 'Zegar', 'Menu', 'Animacje']) assert.match(html, new RegExp(`<p class="note-line set-label">${l}</p>`), l);
  assert.doesNotMatch(html, /<p class="note-line set-label">Te ustawienia/);
});

test('Settings buttons share one size and keep a gap between rows', async () => {
  const {readFile} = await import('node:fs/promises');
  const src = await readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const mini = src.match(/\n\.mini\{([^}]*)\}/)?.[1] || '', preset = src.match(/#settings \.tile \.preset\{([^}]*)\}/)?.[1] || '';
  for (const k of ['min-height', 'padding', 'border-radius', 'font-size']) assert.equal(preset.match(new RegExp(`${k}:([^;]+)`))?.[1], mini.match(new RegExp(`${k}:([^;]+)`))?.[1], k);
  assert.match(src, /#settings \.tile :is\(\.mini,\.preset,\.modes,\.device-actions,input,select\)\+:is\(\.modes,\.device-actions\)\{margin-top:10px\}/);
  assert.match(src, /@media \(pointer:coarse\)\{#settings \.tile :is\(\.preset,\.mini,\.pick\)\{min-height:40px\}/);
});

test('Settings lists keep a gap to the next button or heading', async () => {
  const {readFile} = await import('node:fs/promises');
  const src = await readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /#settings \.tile \.card-list\+\*\{margin-top:1[0-9]px\}/);
});

test('Settings row titles share one font size and weight', async () => {
  const {readFile} = await import('node:fs/promises');
  const src = await readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const get = sel => { const m = src.match(new RegExp(`\\n${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\{([^}]*)\\}`)); return m ? Object.fromEntries(m[1].split(';').map(x => x.split(':'))) : {}; };
  const f1 = get('.f1-row b'), en = get('.energy-key b');
  assert.equal(en['font-size'], f1['font-size']);
  assert.equal(en['font-weight'], f1['font-weight']);
});

test('the ⇅ hint shows only when a sensor row has the ⇅ button', () => {
  const hint = /Gdy czujnik liczy odwrotnie/;
  const none = settingsHTML(cardWith(hass(), {}));
  assert.doesNotMatch(none, hint);
  const c = cardWith(makeHass({entities:[{id:'sensor.grid', name:'Grid', state:'500', attrs:{device_class:'power', unit_of_measurement:'W'}}]}), {});
  c.setPrefs(q => { q.energy.grid_power = ['sensor.grid']; });
  const html = settingsHTML(c);
  assert.match(html, /data-act="energy-flip"/);
  assert.match(html, hint);
});

test('Settings dropdown and long buttons keep the shared button height', async () => {
  const {readFile} = await import('node:fs/promises');
  const src = await readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  const pick = src.match(/#settings \.tile \.pick\{([^}]*)\}/)?.[1] || '';
  assert.match(pick, /min-height:34px/);
  assert.match(pick, /font-size:12px/);
  assert.match(src, /#settings \.tile \.mini:not\(:has\(svg,span,small\)\)\{[^}]*white-space:nowrap[^}]*text-overflow:ellipsis/);
  assert.match(src, /\.pick span\{[^}]*white-space:nowrap/);
});
