// Dodatki forka effendieffendi: cena w zł, skrypty jako sceny, strefy alarmu, kosze z sensorów
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('cena prądu w zł zostaje w złotówkach, progi w tej samej jednostce', () => {
  const hass = makeHass({entities: [{id:'sensor.cena', state:'1.0991', attrs:{unit_of_measurement:'zł/kWh'}}]});
  const c = cardWith(hass, {price_entity:'sensor.cena', price_cheap:0.7, price_expensive:1.1});
  const rate = c.energyRate(c.row('sensor.cena'));
  assert.equal(rate.level, 1.0991);
  assert.equal(rate.pence, null);
  assert.match(rate.text, /PLN\/kWh$/);
  // funty dalej w pensach, bez poziomu w zł
  const gb = makeHass({entities: [{id:'sensor.rate', state:'0.25', attrs:{unit_of_measurement:'GBP/kWh'}}]});
  const g = cardWith(gb, {});
  assert.equal(g.energyRate(g.row('sensor.rate')).pence, 25);
  assert.equal(g.energyRate(g.row('sensor.rate')).level ?? null, null);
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

test('lokalna stacja (local_weather) jako kafel na zakładce Pogoda', () => {
  const hass = makeHass({entities: [
    {id:'weather.dom', state:'cloudy', attrs:{temperature:1, temperature_unit:'°C', humidity:80}},
    {id:'sensor.nam_t', state:'-0.44', attrs:{unit_of_measurement:'°C', device_class:'temperature'}},
    {id:'sensor.nam_h', state:'90.17', attrs:{unit_of_measurement:'%', device_class:'humidity'}},
    {id:'sensor.nam_lx', state:'unavailable', attrs:{unit_of_measurement:'lx'}},
    {id:'sensor.nam_pm', state:'3.7', attrs:{unit_of_measurement:'µg/m³'}},
  ]});
  const c = cardWith(hass, {weather_entity:'weather.dom', local_weather:{name:'Nettigo', temperature:'sensor.nam_t', humidity:'sensor.nam_h', illuminance:'sensor.nam_lx', entities:[{entity:'sensor.nam_pm', name:'PM2,5'}]}});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.subscribeForecast = () => {};
  const intro = {textContent:''}; c.$ = () => intro;
  c.renderWeather();
  const body = Object.values(html).join('');
  assert.match(body, /Nettigo/);
  assert.match(body, /-0,4/);
  assert.match(body, /Wilgotność/);
  assert.match(body, /Brak odczytu/);
  assert.match(body, /PM2,5/);
  // bez local_weather kafla nie ma
  const d = cardWith(hass, {weather_entity:'weather.dom'});
  const h2 = {}; d.setHTML = (sel, v) => { h2[sel] = v; }; d.subscribeForecast = () => {}; d.$ = () => intro;
  d.renderWeather();
  assert.doesNotMatch(Object.values(h2).join(''), /wx:local|Stacja lokalna/);
});

test('nav: row – górne menu w osobnym wierszu, wybór w Ustawieniach', () => {
  const c = cardWith(makeHass({entities: []}), {nav:'row'});
  assert.equal(c.navMode(), 'top');
  assert.equal(c.navStyle(), 'row');
  const d = cardWith(makeHass({entities: []}), {nav:'side'});
  assert.equal(d.navStyle(), 'side');
});

test('zakładka Plan 3D (neonplan) – widoczna tylko z konfiguracją', () => {
  const hass = makeHass({entities: []});
  const c = cardWith(hass, {neonplan: {plan:'p1'}});
  assert.equal(c.tabAvailable('plan3d'), true);
  const d = cardWith(hass, {});
  assert.equal(d.tabAvailable('plan3d'), false);
  const e = cardWith(hass, {neonplan: true, hidden_tabs: ['plan3d']});
  assert.equal(e.tabVisible('plan3d'), false);
});

test('Plan 3D bierze styl z panelu NeonPlan (localStorage), YAML wygrywa', () => {
  const {AuraDomu, storage, run} = loadCard();
  run("customElements.define('neonplan3d-card', class {})");
  run("globalThis.innerHeight = 900");
  let got = null;
  const fake = {setConfig(c){ got = c; }, parentNode:null};
  const go = cfg => { const c = new AuraDomu(); c._hass = makeHass({}); c.config = cfg; c.$ = () => ({getBoundingClientRect:()=>({top:100}), replaceChildren(){}}); c.npCard = fake; c.npKey = ''; c.renderPlan3d(); return got; };
  storage.set('neonplan3d.theme','day'); storage.set('neonplan3d.accent','#ff8a00');
  assert.equal(go({neonplan:true}).theme, 'day');
  assert.equal(got.accent, '#ff8a00');
  assert.equal(go({neonplan:{theme:'house'}}).theme, 'house');
  storage.delete('neonplan3d.theme');
  assert.equal(go({neonplan:true}).theme, 'house');
});

test('zakładka Rośliny: czujniki, zakresy, problemy na górze', () => {
  const hass = makeHass({entities: [
    {id:'plant.bananowiec', state:'problem', attrs:{friendly_name:'Bananowiec', species:'Musa', moisture_status:'Low'}},
    {id:'sensor.bananowiec_soil_moisture', state:'12', attrs:{unit_of_measurement:'%'}},
    {id:'number.bananowiec_min_soil_moisture', state:'20'}, {id:'number.bananowiec_max_soil_moisture', state:'60'},
    {id:'sensor.bananowiec_temperature', state:'21.5', attrs:{unit_of_measurement:'°C'}},
    {id:'plant.fikus', state:'ok', attrs:{friendly_name:'Fikus'}},
    {id:'sensor.fikus_air_humidity', state:'45', attrs:{unit_of_measurement:'%'}},
  ]});
  const c = cardWith(hass, {});
  assert.equal(c.tabAvailable('plants'), true);
  assert.equal(c.plantSensor('plant.bananowiec','moisture'), 'sensor.bananowiec_soil_moisture');
  assert.equal(c.plantLimit('plant.bananowiec','moisture','min'), 20);
  let html = ''; c.$ = () => ({set innerHTML(v){ html = v; }, get innerHTML(){ return html; }});
  c.renderPlants();
  assert.ok(html.indexOf('Bananowiec') < html.indexOf('Fikus'));
  assert.match(html, /Wilgotność gleby za nisko/);
  assert.match(html, /pl-bar/);
  assert.equal(cardWith(hass, {plants:false}).tabAvailable('plants'), false);
  assert.equal(cardWith(makeHass({entities: []}), {}).tabAvailable('plants'), false);
});
