// Kolumny na ekranie Dom: wybór na tym urządzeniu (Auto / 3 / 4 / 5) i opcjonalnie `home_columns` w YAML
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

function make(config = {}, stored = {}) {
  const k = loadCard();
  for (const [key, v] of Object.entries(stored)) k.storage.set(`aura-domu:${key}`, v);
  const c = new k.AuraDomu();
  c.config = config; c._hass = makeHass({}); c.queue = () => {}; c.toast = () => {}; c.render = () => {};
  return {...k, c};
}
const tap = (c, act, mode) => {
  const btn = {dataset:{act, mode}, closest:() => null};
  c.click({target:{closest:sel => sel === 'button' ? btn : null}, preventDefault(){}, stopPropagation(){}});
};

test('Kolumny na Domu: domyślnie auto, home_columns z YAML, wybór urządzenia wygrywa, złe wartości pomijane', () => {
  assert.equal(make().c.homeCols(), 'auto');
  assert.equal(make({home_columns:5}).c.homeCols(), '5');
  assert.equal(make({home_columns:'3'}).c.homeCols(), '3');
  for (const bad of [2, 6, '9', true, false, null, {}]) assert.equal(make({home_columns:bad}).c.homeCols(), 'auto', String(bad));
  assert.equal(make({home_columns:5}, {'home-cols':'3'}).c.homeCols(), '3');
  assert.equal(make({home_columns:5}, {'home-cols':'auto'}).c.homeCols(), 'auto');
  assert.equal(make({home_columns:5}, {'home-cols':'9'}).c.homeCols(), '5');
});

test('Kolumny na Domu: przyciski w Ustawieniach zapisują wybór, applyScreen ustawia atrybut, reset czyści', () => {
  const {c, storage} = make({home_columns:4});
  const attrs = new Map();
  c.root = {
    dataset:{},
    style:{setProperty(){}, removeProperty(){}},
    querySelector: () => null,
    toggleAttribute(){},
    removeAttribute(name) { attrs.delete(name); if (name === 'data-home-cols') delete this.dataset.homeCols; },
  };
  c.observeTop = () => {};

  c.applyScreen();
  assert.equal(c.root.dataset.homeCols, '4');

  tap(c, 'home-cols', '5');
  assert.equal(storage.get('aura-domu:home-cols'), '5');
  c.applyScreen();
  assert.equal(c.root.dataset.homeCols, '5');

  tap(c, 'home-cols', 'auto');
  assert.equal(storage.get('aura-domu:home-cols'), 'auto');
  c.applyScreen();
  assert.equal(c.root.dataset.homeCols, undefined);

  tap(c, 'home-cols', '5');
  c.root = null;
  c.resetScreen();
  assert.equal(storage.has('aura-domu:home-cols'), false);
  assert.equal(c.homeCols(), '4');
  clearTimeout(c.idleTimer);
});

test('Kolumny na Domu: reguły CSS dotyczą tylko ekranu Dom (#home) powyżej 950 px', async () => {
  const src = await readFile(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
  assert.match(src, /@media\(min-width:951px\)\{[^}]*\.aura\[data-home-cols='3'\] #home :is\(\.overview,\.rooms\)\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/);
  assert.match(src, /\.aura\[data-home-cols='5'\] #home :is\(\.overview,\.rooms\)\{grid-template-columns:repeat\(5,minmax\(0,1fr\)\)\}/);
  assert.match(src, /\.aura\[data-home-cols='5'\] \.overview \.dial\{/);
});
