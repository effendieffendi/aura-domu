// Heating tab: optional on/off button on the boiler tile when heating_page.boiler is a switch / input_boolean.
// Off by default (tile stays read-only), turned on in Settings (HA account) or YAML heating_page.boiler_control: true.
// Always two taps: the first one arms, the second one switches.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const trv = (id, attrs = {}) => ({id, name:id, state:'heat', attrs:{current_temperature:20, temperature:21, hvac_action:'idle', hvac_modes:['off','heat'], ...attrs}});
const relay = (state = 'off', id = 'switch.boiler') => ({id, name:'Boiler relay', state, attrs:{}});
const card = (heating = {}, boiler = relay()) => cardWith(makeHass({entities:[trv('climate.main'), trv('climate.a'), boiler]}),
  {heating_page:{source:'climate.main', boiler:boiler.id, rooms:[{name:'Living', climate:'climate.a'}], ...heating}});
function body(c) {
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; }; c.$ = () => ({textContent:'', hidden:false, querySelector:() => null, style:{setProperty(){}}, dataset:{}}); c.queue = () => {};
  c.renderHeating();
  return html['#heating-body'];
}
const tap = (c, dataset) => c.click({target:{closest:() => ({dataset, setAttribute() {}})}});
const calls = c => { const out = []; c.call = async (...a) => { out.push(a); }; c.toast = () => {}; return out; };

test('default: boiler tile stays read-only, settings offer the switch (off)', () => {
  const c = card();
  assert.doesNotMatch(body(c), /data-act="boiler-power"/);
  assert.match(c.heatTilesTile(), /data-act="boiler-ctl" aria-pressed="false"/);
});

test('YAML boiler_control: true shows the button, two taps switch the relay', async () => {
  const c = card({boiler_control:true}), out = calls(c);
  assert.match(body(c), /data-act="boiler-power" data-id="switch.boiler" aria-pressed="false"[^>]*>.*Włącz kocioł/);
  tap(c, {act:'boiler-power', id:'switch.boiler'});
  await new Promise(r => setTimeout(r, 0));
  assert.equal(out.length, 0);
  assert.match(body(c), /Stuknij ponownie, aby przełączyć/);
  tap(c, {act:'boiler-power', id:'switch.boiler'});
  await new Promise(r => setTimeout(r, 0));
  assert.equal(JSON.stringify(out[0].slice(0, 4)), JSON.stringify(['switch.boiler', 'switch', 'turn_on', {entity_id:'switch.boiler'}]));
  clearTimeout(c.lockArmTimer);
});

test('settings toggle turns it on, and off again even with YAML true', () => {
  const c = card();
  tap(c, {act:'boiler-ctl'});
  assert.equal(c.uiPrefs().boiler_control, true);
  assert.match(body(c), /data-act="boiler-power"/);
  tap(c, {act:'boiler-ctl'});
  assert.equal(c.uiPrefs().boiler_control, undefined);
  const y = card({boiler_control:true});
  tap(y, {act:'boiler-ctl'});
  assert.equal(y.uiPrefs().boiler_control, false);
  assert.doesNotMatch(body(y), /data-act="boiler-power"/);
});

test('only switch / input_boolean, not sensors or read-only devices', () => {
  const s = card({boiler_control:true}, {id:'binary_sensor.boiler', name:'Boiler', state:'on', attrs:{}});
  assert.doesNotMatch(body(s), /data-act="boiler-power"/);
  assert.doesNotMatch(s.heatTilesTile(), /boiler-ctl/);
  const b = card({boiler_control:true}, relay('on', 'input_boolean.boiler'));
  assert.match(body(b), /Wyłącz kocioł/);
  b.setPrefs(p => { p.entities['input_boolean.boiler'] = {readonly:true}; });
  assert.doesNotMatch(body(b), /data-act="boiler-power"/);
});

test('flat without boiler: no setting row', () => {
  const c = card({system:'rooms', boiler_control:true});
  assert.doesNotMatch(c.heatTilesTile(), /boiler-ctl/);
});
