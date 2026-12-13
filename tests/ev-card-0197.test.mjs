// 0.19.7 (#30): pełna karta auta na zakładce Energia: stany, zamki, opony, uśpione auto, wykrywanie
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const e = (id, state, attrs = {}) => ({id, name:id, state:String(state), attrs});
function car(over = {}, cfgOver = {}) {
  const base = {
    'sensor.car_battery_level': e('sensor.car_battery_level', 73, {device_class:'battery', unit_of_measurement:'%'}),
    'sensor.car_charging_state': e('sensor.car_charging_state', 'charging'),
    'sensor.car_charger_power': e('sensor.car_charger_power', 7.4, {device_class:'power', unit_of_measurement:'kW'}),
    'sensor.car_range': e('sensor.car_range', 312, {device_class:'distance', unit_of_measurement:'km'}),
    'sensor.car_time_to_full': e('sensor.car_time_to_full', 1.5, {unit_of_measurement:'h'}),
    'sensor.car_charge_limit': e('sensor.car_charge_limit', 80, {unit_of_measurement:'%'}),
    'sensor.car_shift_state': e('sensor.car_shift_state', 'p'),
    'sensor.car_speed': e('sensor.car_speed', 0, {unit_of_measurement:'km/h'}),
    'binary_sensor.car_locked': e('binary_sensor.car_locked', 'off', {device_class:'lock'}),
    'sensor.car_tpms_fl': e('sensor.car_tpms_fl', 2.9, {unit_of_measurement:'bar'}),
    'sensor.car_tpms_fr': e('sensor.car_tpms_fr', 42, {unit_of_measurement:'psi'}),
    'sensor.car_tpms_rl': e('sensor.car_tpms_rl', 280, {unit_of_measurement:'kPa'}),
    'sensor.car_tpms_rr': e('sensor.car_tpms_rr', 'unavailable', {unit_of_measurement:'bar'}),
    'sensor.car_state': e('sensor.car_state', 'online'),
    'device_tracker.car': e('device_tracker.car', 'home'),
    ...over};
  const h = makeHass({language:'en', entities:Object.values(base)});
  const cfg = {energy_page:{ev:[{name:'Car', subtitle:'Model Y', soc:'sensor.car_battery_level', power:'sensor.car_charger_power', range:'sensor.car_range', charging:'sensor.car_charging_state',
    time_to_full:'sensor.car_time_to_full', charge_limit:'sensor.car_charge_limit', shift_state:'sensor.car_shift_state', speed:'sensor.car_speed', locked:'binary_sensor.car_locked',
    state:'sensor.car_state', location:'device_tracker.car', tyres:{fl:'sensor.car_tpms_fl', fr:'sensor.car_tpms_fr', rl:'sensor.car_tpms_rl', rr:'sensor.car_tpms_rr'}, ...cfgOver}]}};
  const c = cardWith(h, cfg);
  return {c, h, html:() => c.evCards()};
}

test('charging: status with power, full in, limit marker, tyres converted to bar, locked from a lock binary sensor', () => {
  const out = car().html();
  assert.match(out, /class="tile wide-tile ev-card" data-mode="charging"/);
  assert.match(out, /Charging · 7\.4 kW/);
  assert.match(out, /Full in<\/span><b>1 h 30 min/);
  assert.match(out, /class="ev-limit" style="left:80%"/);
  assert.match(out, /Locks<\/span><b>Locked/);
  assert.match(out, /Tyres<\/span><b>2\.9 · 2\.9 \/ 2\.8 · — bar/);
  assert.match(out, /data-s="charging" data-plug="true"/);
});

test('driving needs gear and speed; reverse turns the animation; parked keeps the last gear', () => {
  assert.match(car({'sensor.car_charging_state':e('sensor.car_charging_state','disconnected'),'sensor.car_shift_state':e('sensor.car_shift_state','d'),'sensor.car_speed':e('sensor.car_speed',42,{unit_of_measurement:'km/h'})}).html(), /Driving · 42 km\/h.*data-s="driving".*data-dir="fwd" style="--cycle:1\.00s"/s);
  assert.match(car({'sensor.car_charging_state':e('sensor.car_charging_state','disconnected'),'sensor.car_shift_state':e('sensor.car_shift_state','r'),'sensor.car_speed':e('sensor.car_speed',5,{unit_of_measurement:'km/h'})}).html(), /Reversing · 5 km\/h.*data-dir="rev"/s);
  const parked = car({'sensor.car_charging_state':e('sensor.car_charging_state','disconnected'),'sensor.car_shift_state':e('sensor.car_shift_state','d'),'sensor.car_speed':e('sensor.car_speed',0)}).html();
  assert.match(parked, /data-mode="parked"/);
  assert.match(parked, /Parked · Home/);
});

test('asleep car: unavailable rows are hidden, status says asleep, an unlocked car away is shown in red', () => {
  const out = car({'sensor.car_charging_state':e('sensor.car_charging_state','disconnected'),'sensor.car_state':e('sensor.car_state','asleep'),'device_tracker.car':e('device_tracker.car','not_home'),
    'binary_sensor.car_locked':e('binary_sensor.car_locked','on',{device_class:'lock'}),'sensor.car_time_to_full':e('sensor.car_time_to_full','unavailable'),'sensor.car_charge_limit':e('sensor.car_charge_limit','unavailable')}).html();
  assert.match(out, /Parked · asleep/);
  assert.doesNotMatch(out, /Charge limit|Full in|unavailable/);
  assert.match(out, /Locks<\/span><b class="bad">Unlocked/);
});

test('only battery configured: small flow tile stays, no full card', () => {
  const h = makeHass({language:'en', entities:[e('sensor.car_battery_level', 50, {device_class:'battery', unit_of_measurement:'%'})]});
  const c = cardWith(h, {energy_page:{ev:[{name:'Car', soc:'sensor.car_battery_level'}]}});
  assert.equal(c.evCards(), '');
  const c2 = cardWith(h, {energy_page:{ev:[{name:'Car', soc:'sensor.car_battery_level', card:true}]}});
  assert.match(c2.evCards(), /50%/);
});
