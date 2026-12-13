// #94 p. 6: dodane kafelki czujników dostają symbol z device_class; własny symbol z okna urządzenia ma pierwszeństwo
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const glyphOf = (c, id) => c.ownEntityTile(id).match(/<span class="entity-icon"><svg[^>]*><path d="([^"]*)"/)[1];
const setup = (prefs = {}) => {
  const hass = makeHass({areas:[{id:'liv',name:'Living'}],entities:[
    {id:'sensor.living_temp',state:'21.4',area:'liv',attrs:{device_class:'temperature',unit_of_measurement:'°C'}},
    {id:'sensor.living_hum',state:'48',area:'liv',attrs:{device_class:'humidity',unit_of_measurement:'%'}},
    {id:'sensor.living_power',state:'120',area:'liv',attrs:{device_class:'power',unit_of_measurement:'W'}},
    {id:'binary_sensor.front_door',state:'off',area:'liv',attrs:{device_class:'door'}},
    {id:'sensor.counter',state:'7',area:'liv'},
  ]});
  const c = cardWith(hass,{});
  const base = c.prefs.bind(c);
  c.prefs = () => { const p = base(); return {...p,entities:{...p.entities,...prefs}}; };
  c.prefsCache = null;
  return c;
};

test('added sensor tiles use an icon that matches the device_class', () => {
  const c = setup(), ref = cardWith(makeHass({}),{});
  const svg = k => ref.entityTile({id:'x.y',domain:'x',state:'1',attrs:{},name:'n'},{glyph:k}).match(/<path d="([^"]*)"/)[1];
  assert.equal(glyphOf(c,'sensor.living_temp'), svg('thermo'));
  assert.equal(glyphOf(c,'sensor.living_hum'), svg('water'));
  assert.equal(glyphOf(c,'sensor.living_power'), svg('bolt'));
  assert.equal(glyphOf(c,'binary_sensor.front_door'), svg('door'));
  assert.equal(glyphOf(c,'sensor.counter'), svg('sensor'));
});

test('icon picked in the device dialog still wins', () => {
  const c = setup({'sensor.living_temp':{icon:'star'}}), ref = cardWith(makeHass({}),{});
  const star = ref.entityTile({id:'x.y',domain:'x',state:'1',attrs:{},name:'n'},{glyph:'star'}).match(/<path d="([^"]*)"/)[1];
  assert.equal(glyphOf(c,'sensor.living_temp'), star);
});
