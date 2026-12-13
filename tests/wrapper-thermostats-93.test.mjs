// #93: Versatile Thermostat / Better Thermostat i ich głowice: w pokoju i na Ogrzewaniu tylko termostat-nakładka
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const heat = {hvac_modes:['off','heat'],current_temperature:20,temperature:21};
const model = (entities, prefs = {}) => {
  const hass = makeHass({areas:[{id:'bed',name:'Bedroom'},{id:'kid',name:'Kids'}],entities});
  const c = cardWith(hass,{});
  const base = c.prefs.bind(c);
  c.prefs = () => { const p = base(); return {...p,entities:{...p.entities,...prefs}}; };
  c.prefsCache = null;
  return c;
};
const climateIn = (c, area) => (c.getModel().roomsCfg.find(r=>r.id === area)?.climate || []).map(x=>x.entity);

test('VT lists its TRVs in underlying_entities: only the VT stays in the room', () => {
  const c = model([
    {id:'climate.vt_bedroom',area:'bed',state:'heat',platform:'versatile_thermostat',attrs:{...heat,underlying_entities:['climate.trv_bed_1','climate.trv_bed_2'],preset_modes:['none','eco','comfort','boost','frost']}},
    {id:'climate.trv_bed_1',area:'bed',state:'heat',platform:'zha',attrs:heat},
    {id:'climate.trv_bed_2',area:'bed',state:'heat',platform:'zha',attrs:heat},
  ]);
  assert.deepEqual([...climateIn(c,'bed')], ['climate.vt_bedroom']);
  assert.equal(c.row('climate.trv_bed_1').hidden, true);
});

test('newer VT: underlying_entities inside the vtherm_over_climate section', () => {
  const c = model([
    {id:'climate.vt_kids',area:'kid',state:'heat',platform:'versatile_thermostat',attrs:{...heat,vtherm_over_climate:{underlying_entities:['climate.trv_kids']}}},
    {id:'climate.trv_kids',area:'kid',state:'heat',platform:'mqtt',attrs:heat},
  ]);
  assert.deepEqual([...climateIn(c,'kid')], ['climate.vt_kids']);
});

test('Better Thermostat without a list: heating TRVs in the same area are hidden, AC and other rooms stay', () => {
  const c = model([
    {id:'climate.bt_bedroom',area:'bed',state:'heat',platform:'better_thermostat',attrs:heat},
    {id:'climate.trv_bed',area:'bed',state:'heat',platform:'zha',attrs:heat},
    {id:'climate.ac_bed',area:'bed',state:'cool',platform:'daikin',attrs:{hvac_modes:['off','cool','heat','dry'],current_temperature:22}},
    {id:'climate.trv_kids',area:'kid',state:'heat',platform:'zha',attrs:heat},
  ]);
  assert.deepEqual([...climateIn(c,'bed')].sort(), ['climate.ac_bed','climate.bt_bedroom']);
  assert.deepEqual([...climateIn(c,'kid')], ['climate.trv_kids']);
});

test('no wrapper: two thermostats in one room both stay (behaviour unchanged)', () => {
  const c = model([
    {id:'climate.trv_a',area:'bed',state:'heat',platform:'zha',attrs:heat},
    {id:'climate.trv_b',area:'bed',state:'heat',platform:'zha',attrs:heat},
  ]);
  assert.deepEqual([...climateIn(c,'bed')].sort(), ['climate.trv_a','climate.trv_b']);
});

test('user can show a hidden TRV again (hidden: false wins)', () => {
  const c = model([
    {id:'climate.vt_bedroom',area:'bed',state:'heat',platform:'versatile_thermostat',attrs:{...heat,underlying_entities:['climate.trv_bed_1']}},
    {id:'climate.trv_bed_1',area:'bed',state:'heat',platform:'zha',attrs:heat},
  ], {'climate.trv_bed_1':{hidden:false}});
  assert.deepEqual([...climateIn(c,'bed')].sort(), ['climate.trv_bed_1','climate.vt_bedroom']);
});

test('Heating tab rooms use the VT, not the TRV', () => {
  const c = model([
    {id:'climate.vt_bedroom',area:'bed',state:'heat',platform:'versatile_thermostat',attrs:{...heat,underlying_entities:['climate.trv_bed_1']}},
    {id:'climate.trv_bed_1',area:'bed',state:'heat',platform:'zha',attrs:heat},
    {id:'climate.vt_kids',area:'kid',state:'heat',platform:'versatile_thermostat',attrs:{...heat,underlying_entities:['climate.trv_kids']}},
    {id:'climate.trv_kids',area:'kid',state:'heat',platform:'zha',attrs:heat},
  ]);
  const ids = JSON.stringify(c.getModel().heating || c.heatCfg());
  assert.doesNotMatch(ids, /trv_/);
  assert.match(ids, /vt_bedroom/);
});
