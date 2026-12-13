// Baterie bez procentów: binary_sensor z device_class battery (np. termostaty tado) — on = słaba, off = w porządku.
// Liczą się na Domu (chip, okno, komunikat) i w Ochronie; urządzenie z baterią w % nie jest liczone drugi raz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const pct = (id, state, extra = {}) => ({id, name:id, state:String(state), attrs:{device_class:'battery', unit_of_measurement:'%'}, ...extra});
const bin = (id, state, extra = {}) => ({id, name:id, state, attrs:{device_class:'battery'}, ...extra});
const plain = v => JSON.parse(JSON.stringify(v));

function setup(entities, devices = [], areas = []) {
  const c = cardWith(makeHass({areas, devices, entities}), {});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {};
  const $ = c.$.bind(c); c.$ = sel => sel === '.aura-dialog' ? {} : $(sel);
  const chip = g => { c.overview(c.getModel().rows, c.getModel().rooms); return plain(c.snapshot.chips.find(([x]) => x === g) || null); };
  return {c, html, chip};
}

test('binarna bateria „on” liczy się jako słaba, „off” jako w porządku; słabe najpierw, w porządku na końcu', () => {
  const {c, chip} = setup([bin('binary_sensor.tado_bad_batterie', 'on'), bin('binary_sensor.tado_kueche_batterie', 'off'), pct('sensor.dimmer_battery', 13), pct('sensor.door_battery', 80)]);
  const rows = c.getModel().rows;
  assert.deepEqual(plain(c.allBatteries(rows).map(r=>r.id)), ['binary_sensor.tado_bad_batterie','sensor.dimmer_battery','sensor.door_battery','binary_sensor.tado_kueche_batterie']);
  assert.deepEqual(plain(c.lowBatteries(rows).map(r=>r.id)), ['binary_sensor.tado_bad_batterie','sensor.dimmer_battery']);
  assert.deepEqual(chip('bolt'), ['bolt', '2 słabe baterie', 'battery-list']);
  assert.match(c.snapshot.brief, /binary_sensor\.tado_bad_batterie/);
  assert.equal(c.stateText(c.row('binary_sensor.tado_bad_batterie')), 'Niska');
  assert.equal(c.stateText(c.row('binary_sensor.tado_kueche_batterie')), 'OK');
});

test('okno baterii pokazuje „Niska” / „OK” zamiast procentów, wyciszenie działa jak dla procentów', () => {
  const {c, html, chip} = setup([bin('binary_sensor.tado_bad_batterie', 'on'), bin('binary_sensor.tado_kueche_batterie', 'off'), pct('sensor.door_battery', 80)]);
  c.editing = {type:'batteries'};
  c.renderEditor();
  assert.match(html['.aura-dialog'], /binary_sensor\.tado_bad_batterie<\/b><small>Niska/);
  assert.match(html['.aura-dialog'], /data-act="ed-batmute" data-val="binary_sensor\.tado_bad_batterie"/);
  assert.doesNotMatch(html['.aura-dialog'], /NaN/);
  c.batDlgAll = true; c.renderEditor();
  assert.match(html['.aura-dialog'], /binary_sensor\.tado_kueche_batterie<\/b><small>OK/);
  c.editorAction('ed-batmute', 'binary_sensor.tado_bad_batterie');
  assert.equal(chip('bolt'), null);
  // tryb „Zawsze (wszystkie)”: najsłabsza bez procentów nie daje „NaN%”
  c.setPrefs(q=>{ q.ui.battery_chip = 'all'; });
  assert.deepEqual(chip('battery'), ['battery', 'Baterie · Niska', 'battery-list']);
});

test('komunikat baterii: same binarne dają ostrzeżenie „Niska”, z procentami zostaje najniższy %', () => {
  const {c} = setup([bin('binary_sensor.tado_bad_batterie', 'on'), pct('sensor.door_battery', 80)]);
  c.setPrefs(q=>{ q.ui.notice_battery = true; });
  let n = c.noticeList(c.getModel().rows).find(x=>x.kind === 'battery');
  assert.equal(n.title, '1 słaba bateria · Niska');
  assert.equal(n.sev, 'warn');
  const d = setup([bin('binary_sensor.tado_bad_batterie', 'on'), pct('sensor.door_battery', 7)]).c;
  d.setPrefs(q=>{ q.ui.notice_battery = true; });
  n = d.noticeList(d.getModel().rows).find(x=>x.kind === 'battery');
  assert.equal(n.title, '2 słabe baterie · 7%');
  assert.equal(n.sev, 'alert');
});

test('urządzenie z baterią w % i dodatkowym „battery low” (Zigbee2MQTT) liczy się raz; bez odczytu i ukryte pomijane', () => {
  const {c} = setup([pct('sensor.motion_battery', 90, {device:'d1'}), bin('binary_sensor.motion_battery_low', 'on', {device:'d1'}),
    bin('binary_sensor.tado_x', 'unavailable', {device:'d2'}), bin('binary_sensor.tado_y', 'on', {device:'d3', hidden:true})],
    [{id:'d1'}, {id:'d2'}, {id:'d3'}]);
  assert.deepEqual(plain(c.allBatteries(c.getModel().rows).map(r=>r.id)), ['sensor.motion_battery']);
});

test('Ochrona: binarna bateria czujnika okna trafia do „Baterie czujników” (bez dubla przy baterii w %)', () => {
  const {c, html} = setup([
    {id:'binary_sensor.okno', name:'Okno', state:'off', attrs:{device_class:'window'}, device:'w1', area:'bed'}, bin('binary_sensor.okno_battery', 'on', {device:'w1', area:'bed'}),
    {id:'binary_sensor.drzwi', name:'Drzwi', state:'off', attrs:{device_class:'door'}, device:'w2', area:'bed'}, pct('sensor.drzwi_battery', 50, {device:'w2', area:'bed'}), bin('binary_sensor.drzwi_battery_low', 'off', {device:'w2', area:'bed'}),
  ], [{id:'w1', area:'bed'}, {id:'w2', area:'bed'}], [{id:'bed', name:'Sypialnia'}]);
  c.getModel();
  assert.deepEqual(plain(c.auto.security_page.batteries.map(b=>b.entity)), ['sensor.drzwi_battery','binary_sensor.okno_battery']);
  c.renderSecurity();
  const all = Object.values(html).join('');
  assert.match(all, /data-warn="true"[^>]*><button class="entity-main" data-act="details" data-id="binary_sensor\.okno_battery"/);
  assert.match(all, /Niska/);
  assert.match(all, /Pokaż wszystkie \(2\)/);
});

test('bez baterii binarnych wszystko jak dotąd', () => {
  const {c, chip} = setup([pct('sensor.a', 8), pct('sensor.b', 50)]);
  assert.deepEqual(plain(c.allBatteries(c.getModel().rows).map(r=>r.id)), ['sensor.a','sensor.b']);
  assert.deepEqual(chip('bolt'), ['bolt', '1 słaba bateria', 'battery-list']);
});
