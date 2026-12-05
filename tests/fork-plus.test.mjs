// Dodatki forka effendieffendi: cena w zł, skrypty jako sceny, strefy alarmu, kosze z sensorów
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('cena prądu w zł zostaje w złotówkach, progi w tej samej jednostce', () => {
  const hass = makeHass({entities: [{id:'sensor.cena', state:'1.0991', attrs:{unit_of_measurement:'zł/kWh'}}]});
  const c = cardWith(hass, {price_entity:'sensor.cena', price_cheap:0.7, price_expensive:1.1});
  const row = c.row('sensor.cena');
  assert.equal(c.localPrice(row), 'zł/kWh');
  assert.equal(c.priceValue(row), 1.0991);
  assert.match(c.priceText(row), /^1,10 zł\/kWh$/);
  // funty dalej w pensach
  const gb = makeHass({entities: [{id:'sensor.rate', state:'0.25', attrs:{unit_of_measurement:'GBP/kWh'}}]});
  const g = cardWith(gb, {});
  assert.equal(g.priceValue(g.row('sensor.rate')), 25);
});

test('skrypt w scenach uruchamia script.turn_on, automatyzacja trigger, scena scene.turn_on', async () => {
  const calls = [];
  const hass = makeHass({entities: [
    {id:'script.tv', state:'off', attrs:{last_triggered:null}},
    {id:'automation.noc', state:'on'},
    {id:'scene.stol', state:'2026-11-30T10:00:00Z'},
  ]});
  hass.callService = async (d, s, data) => { calls.push(`${d}.${s}:${data.entity_id}`); };
  const c = cardWith(hass, {scenes:['script.tv','automation.noc','scene.stol']});
  c.queue = () => {};
  for (const id of ['script.tv','automation.noc','scene.stol']) await c.activateScene(id);
  assert.deepEqual(calls, ['script.turn_on:script.tv','automation.trigger:automation.noc','scene.turn_on:scene.stol']);
  assert.match(c.presets(c.getModel().rows), /data-id="script\.tv"/);
});

test('strefy alarmu: przyciski według supported_features, rozbrojenie na dwa stuknięcia, kod przez okno HA', () => {
  const hass = makeHass({entities: [
    {id:'alarm_control_panel.dom', state:'disarmed', attrs:{supported_features:3}},
    {id:'alarm_control_panel.noc', state:'armed_away', attrs:{supported_features:7}},
    {id:'alarm_control_panel.kod', state:'disarmed', attrs:{supported_features:3, code_format:'number'}},
  ]});
  const c = cardWith(hass, {security_page:{alarms:['alarm_control_panel.dom','alarm_control_panel.noc','alarm_control_panel.kod']}});
  const tile = id => c.alarmTile({item:{entity:id}, row:c.row(id)});
  const dom = tile('alarm_control_panel.dom');
  assert.match(dom, /data-cmd="arm_home"/);
  assert.match(dom, /data-cmd="arm_away"/);
  assert.doesNotMatch(dom, /arm_night/);
  const noc = tile('alarm_control_panel.noc');
  assert.match(noc, /data-cmd="disarm"/);
  assert.doesNotMatch(noc, /data-cmd="arm_/);
  const kod = tile('alarm_control_panel.kod');
  assert.doesNotMatch(kod, /data-act="alarm"/);
  assert.match(kod, /data-act="details"/);
  assert.equal(c.securityRows(c.getModel().rows).filter(r=>r.domain === 'alarm_control_panel').length, 3);
});

test('kosze z sensorów z datą: kolor i rodzaj z konfiguracji', () => {
  const hass = makeHass({entities: [
    {id:'sensor.zmieszane', state:'2099-06-06', name:'Odpady zmieszane'},
    {id:'sensor.metale', state:'2099-06-07'},
    {id:'sensor.bio', state:'unavailable'},
  ]});
  const c = cardWith(hass, {bins:{entities:[
    {entity:'sensor.zmieszane', color:'czarny', type:'odpady zmieszane'},
    {entity:'sensor.metale', color:'żółty', type:'metale i tworzywa'},
    {entity:'sensor.bio', color:'brązowy'},
  ]}});
  c.dayKey = () => '2099-06-05';
  c.queue = () => {};
  const list = c.binCollections();
  assert.deepEqual(list.map(d=>[d.k,d.n]), [['2099-06-06',1],['2099-06-07',2]]);
  assert.equal(list[0].bins[0].type, 'odpady zmieszane');
  assert.equal(list[1].bins[0].col, '#e0b21b');
});
