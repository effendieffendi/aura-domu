// Temperature sensors in a different unit than Home Assistant (e.g. °F sensor on a metric HA): the card converts the
// reading to HA's unit before showing it next to the target temperature, which HA already gives in its own unit.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const near = (a, b) => assert.ok(a != null && Math.abs(a - b) < 0.01, `${a} != ${b}`);
const sensor = (id, state, unit, area) => ({id, name:id, state:String(state), attrs:{device_class:'temperature', unit_of_measurement:unit, state_class:'measurement'}, area});
const hassWith = (entities, units = '°C', areas = [{id:'living', name:'Living room'}]) => {
  const h = makeHass({areas, entities});
  h.config.unit_system = {temperature:units};
  return h;
};
const climate = (id, current, target, area) => ({id, name:id, state:'heat', attrs:{hvac_modes:['off','heat'], current_temperature:current, temperature:target, hvac_action:'idle'}, area});

test('°F sensor on a metric HA: 69.8 °F is shown as 21 °C (issue example)', () => {
  const c = cardWith(hassWith([sensor('sensor.smart_hubswitch_living_room_temperature', 69.8, '°F')]),
    {rooms:[{id:'living', name:'Living room', temperature:'sensor.smart_hubswitch_living_room_temperature', climate:[{entity:'climate.smart_hubswitch_living_room'}]}]});
  c.getModel();
  near(c.reading('sensor.smart_hubswitch_living_room_temperature'), 21);
  const room = c.getModel().rooms.find(r => r.id === 'living');
  near(c.roomTemp(room), 21);
  const tile = c.climateRoomTile(room);
  assert.match(tile, /21 °C/);
  assert.doesNotMatch(tile, /69/);
});

test('°F sensor picked automatically from an HA area is converted too', () => {
  const c = cardWith(hassWith([sensor('sensor.living_room_temperature', 69.8, '°F', 'living')]));
  const room = c.getModel().rooms.find(r => r.id === 'living');
  assert.ok(room, 'room from area');
  near(c.roomTemp(room), 21);
});

test('imperial HA: °C sensor is converted to °F, °F sensor stays as it is', () => {
  const c = cardWith(hassWith([sensor('sensor.c', 21, '°C'), sensor('sensor.f', 70.5, '°F')], '°F'));
  c.getModel();
  near(c.reading('sensor.c'), 69.8);
  assert.equal(c.reading('sensor.f'), 70.5);
});

test('same unit: value unchanged (no rounding, no conversion)', () => {
  const c = cardWith(hassWith([sensor('sensor.a', 21.37, '°C'), {id:'sensor.hum', state:'48.5', attrs:{device_class:'humidity', unit_of_measurement:'%'}}]));
  c.getModel();
  assert.equal(c.reading('sensor.a'), 21.37);
  assert.equal(c.reading('sensor.hum'), 48.5);
});

test('kelvin temperature sensor is converted; a colour temperature in K (not a temperature sensor) is left alone', () => {
  const c = cardWith(hassWith([sensor('sensor.k', 294.15, 'K'), {id:'sensor.lamp_colour', state:'2700', attrs:{unit_of_measurement:'K'}}]));
  c.getModel();
  near(c.reading('sensor.k'), 21);
  assert.equal(c.reading('sensor.lamp_colour'), 2700);
});

test('climate entities are not converted (HA already reports them in its own unit)', () => {
  const c = cardWith(hassWith([climate('climate.x', 21.5, 21, 'living')]));
  c.getModel();
  assert.equal(c.reading('climate.x'), 21.5);
});

test('imperial HA: a room sensor in °F is still accepted as a room thermometer (no °C-only range check)', () => {
  const c = cardWith(hassWith([{...sensor('sensor.room_t', 70, '°F', 'living'), noRegistry:false}], '°F'));
  const row = c.getModel().rows.find(r => r.id === 'sensor.room_t');
  assert.equal(c.isRoomTemp(row), true);
});

test('house average mixes °F and °C sensors correctly', () => {
  const c = cardWith(hassWith([sensor('sensor.t1', 69.8, '°F'), sensor('sensor.t2', 19, '°C')]),
    {rooms:[{id:'a', name:'A', temperature:'sensor.t1'}, {id:'b', name:'B', temperature:'sensor.t2'}]});
  c.setPrefs(p => { p.rooms['@climate'] = {mode:'all'}; });
  c.invalidate();
  near(c.houseTemp().value, 20);
});

test('outdoor sensor in °F replaces the °C forecast temperature in the weather unit; weather in °F is converted for heating', () => {
  const c = cardWith(hassWith([
    {id:'weather.home', state:'cloudy', attrs:{temperature:7, temperature_unit:'°C'}},
    sensor('sensor.outside', 41, '°F'),
  ]));
  c.setPrefs(p => { p.ui.outdoor_temp = 'sensor.outside'; });
  c.invalidate();
  const w = c.getModel().rows.find(r => r.id === 'weather.home');
  near(w.attrs.temperature, 5);
  assert.equal(w.attrs.temperature_unit, '°C');
  near(c.weatherTemp({attrs:{temperature:50, temperature_unit:'°F'}}), 10);
  assert.equal(c.weatherTemp({attrs:{temperature:7}}), 7);
});

test('room temperature source: the room thermostat can be chosen in "Customise" and its current temperature is used', () => {
  const c = cardWith(hassWith([sensor('sensor.living_room_temperature', 69.8, '°F', 'living'), climate('climate.living', 21.5, 21, 'living')]));
  c.getModel();
  const html = {};
  c.$ = () => ({close() {}});
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.editing = {type:'room', room:'living', kind:'temperature'};
  c.renderEditor();
  assert.match(html['.aura-dialog'], /data-act="ed-pick" data-val="climate\.living"/);
  c.setPrefs(p => { p.rooms.living = {temperature:'climate.living'}; });
  c.invalidate();
  const room = c.getModel().rooms.find(r => r.id === 'living');
  assert.equal(c.roomTemp(room), 21.5);
});
