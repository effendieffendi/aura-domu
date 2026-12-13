// #87: osobne dodatnie czujniki mocy (pobór/oddawanie, ładowanie/rozładowanie) i kilka central alarmowych (np. Jablotron)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const pw = (id, state, extra = {}) => ({id, name:id, state:String(state), attrs:{device_class:'power', unit_of_measurement:'W'}, ...extra});
const pct = (id, state, extra = {}) => ({id, name:id, state:String(state), attrs:{device_class:'battery', unit_of_measurement:'%'}, ...extra});
function energyCard(entities, config = {}, sources = null) {
  const c = cardWith(makeHass({entities}), config);
  c.energyPrefs = sources ? {energy_sources:sources, device_consumption:[]} : null;
  c._hass.callWS = async () => ({change:null});
  c.invalidate();
  return c;
}

test('energy_page: grid import/export and battery charge/discharge as separate positive sensors', () => {
  const c = energyCard([pw('sensor.imp', 0), pw('sensor.exp', 1200), pw('sensor.pv', 4000), pw('sensor.chg', 800), pw('sensor.dis', 0), pct('sensor.soc', 70)],
    {energy_page:{grid_import_power:'sensor.imp', grid_export_power:'sensor.exp', solar_power:'sensor.pv', battery_charge_power:'sensor.chg', battery_discharge_power:'sensor.dis', battery_soc:'sensor.soc'}});
  const n = c.energyNow();
  assert.equal(n.grid, -1200);
  assert.equal(n.battery, -800);
  assert.equal(n.home, 2000);
  assert.equal(n.soc, 70);
});

test('separate sensors: a missing reading gives no value instead of a wrong one', () => {
  const c = energyCard([pw('sensor.imp', 300), {id:'sensor.exp', state:'unavailable', attrs:{device_class:'power', unit_of_measurement:'W'}}],
    {energy_page:{grid_import_power:'sensor.imp', grid_export_power:'sensor.exp'}});
  assert.equal(c.energyNow().grid, null);
});

test('separate sensors: import alone works like a normal grid sensor, export alone counts negative', () => {
  assert.equal(energyCard([pw('sensor.imp', 300)], {energy_page:{grid_import_power:'sensor.imp'}}).energyNow().grid, 300);
  assert.equal(energyCard([pw('sensor.exp', 300)], {energy_page:{grid_export_power:'sensor.exp'}}).energyNow().grid, -300);
});

test('separate sensors replace the HA Energy dashboard reading; grid_power still wins and nothing changes without them', () => {
  const sources = [{type:'grid', stat_energy_from:'s.gi', stat_rate:'sensor.ha_grid', cost_adjustment_day:0}];
  const ents = [pw('sensor.ha_grid', 50), pw('sensor.imp', 700), pw('sensor.exp', 0), pw('sensor.mine', 99)];
  assert.equal(energyCard(ents, {}, sources).energyNow().grid, 50);
  const c = energyCard(ents, {energy_page:{grid_import_power:'sensor.imp', grid_export_power:'sensor.exp'}}, sources);
  assert.equal(c.energyNow().grid, 700);
  assert.equal(c.energySources().grid[0].import[0], 's.gi');
  assert.equal(energyCard(ents, {energy_page:{grid_import_power:'sensor.imp', grid_export_power:'sensor.exp', grid_power:'sensor.mine'}}, sources).energyNow().grid, 99);
});

test('separate sensors from Settings (account prefs) are kept by the prefs cleaner', () => {
  const c = energyCard([pw('sensor.imp', 100), pw('sensor.exp', 400)]);
  c.setPrefs(p=>{ p.energy.grid_import_power = ['sensor.imp']; p.energy.grid_export_power = ['sensor.exp']; });
  c.invalidate();
  assert.equal(c.energyNow().grid, -300);
});

test('detection: an inverter with separate import/export and charge/discharge sensors is found by itself', () => {
  const c = energyCard([
    pw('sensor.growatt_import_power', 0, {device:'inv'}), pw('sensor.growatt_export_power', 900, {device:'inv'}),
    pw('sensor.growatt_pv_power', 3000, {device:'inv'}), pw('sensor.growatt_battery_1_charging_w', 500, {device:'inv'}),
    pw('sensor.growatt_battery_1_discharging_w', 0, {device:'inv'}), pct('sensor.growatt_soc', 55, {device:'inv'})]);
  const n = c.energyNow();
  assert.deepEqual([n.grid, n.solar, n.battery, n.home, n.soc], [-900, 3000, -500, 1600, 55]);
});

test('Settings: separate sensor rows stay hidden until used or opened', () => {
  const c = energyCard([pw('sensor.grid_power', 100)], {energy_page:{grid_power:'sensor.grid_power'}});
  const html = {};
  c.setHTML = (k, v) => { html[k] = v; };
  c.renderSettings([], c.getModel().rows);
  assert.match(html['#settings-body'], /data-act="energy-split"/);
  assert.doesNotMatch(html['#settings-body'], /data-key="grid_import_power"/);
  c.energySplit = true;
  c.renderSettings([], c.getModel().rows);
  assert.match(html['#settings-body'], /data-key="grid_import_power"/);
  assert.match(html['#settings-body'], /data-key="battery_charge_power"/);
  const used = energyCard([pw('sensor.imp', 1), pw('sensor.exp', 0)], {energy_page:{grid_import_power:'sensor.imp', grid_export_power:'sensor.exp'}});
  used.setHTML = (k, v) => { html[k] = v; };
  used.renderSettings([], used.getModel().rows);
  assert.match(html['#settings-body'], /data-key="grid_export_power"/);
  assert.doesNotMatch(html['#settings-body'], /data-act="energy-split"/);
});

// --- kilka central alarmowych ---
const alarmSetup = (states, cfg) => {
  const c = cardWith(makeHass({entities:[
    {id:'alarm_control_panel.house', name:'House', state:states[0]},
    {id:'alarm_control_panel.garage', name:'Garage', state:states[1]},
    {id:'alarm_control_panel.perimeter', name:'Perimeter', state:states[2]},
    {id:'binary_sensor.hall_motion', name:'Hall motion', state:'off', attrs:{device_class:'motion'}}]}),
    cfg === undefined ? {security_page:{alarm:['alarm_control_panel.house', {entity:'alarm_control_panel.garage', name:'Garáž'}, 'alarm_control_panel.perimeter'], motion:['binary_sensor.hall_motion']}} : cfg);
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {};
  c.secHero = () => 'large';
  return {c, html};
};
const homeTile = c => { const h = c.overview(c.getModel().rows, c.getModel().rooms); return h.slice(h.indexOf('data-card="security"')).split('</article>')[0]; };

test('several alarm panels: one chip per section with its name, combined state as the big text', () => {
  const {c, html} = alarmSetup(['armed_away', 'disarmed', 'armed_night']);
  c.renderSecurity();
  const body = html['#security-body'];
  assert.match(body, /sec-big">Uzbrojone 2\/3/);
  assert.match(body, /House: Poza domem/);
  assert.match(body, /Garáž: Rozbrojony/);
  assert.match(body, /Perimeter: Noc/);
  assert.match(homeTile(c), /class="value">Uzbrojone 2\/3/);
});

test('several alarm panels: one triggered section raises the alarm and is named', () => {
  const {c, html} = alarmSetup(['armed_away', 'triggered', 'armed_away']);
  c.renderSecurity();
  assert.match(html['#security-body'], /sec-big">Alarm!/);
  assert.match(html['#security-body'], /Alarm! Garáž/);
  assert.match(html['#security-body'], /state-chip hot">.*Garáž: Alarm!/s);
  assert.match(homeTile(c), /class="value">Alarm!/);
});

test('several alarm panels: all in the same state show that state, unavailable one counts as missing', () => {
  const {c, html} = alarmSetup(['disarmed', 'disarmed', 'disarmed']);
  c.renderSecurity();
  assert.match(html['#security-body'], /sec-big">Rozbrojony/);
  const b = alarmSetup(['armed_home', 'armed_home', 'unavailable']);
  b.c.renderSecurity();
  assert.match(b.html['#security-body'], /sec-big">Niepełne dane/);
  assert.doesNotMatch(b.html['#security-body'], /Perimeter: /);
});

test('a single alarm entity works as before (no per-section chips)', () => {
  const {c, html} = alarmSetup(['armed_away', 'disarmed', 'disarmed'], {security_page:{alarm:'alarm_control_panel.house', motion:['binary_sensor.hall_motion']}});
  c.renderSecurity();
  assert.match(html['#security-body'], /sec-big">Poza domem/);
  assert.doesNotMatch(html['#security-body'], /House: /);
  assert.equal(c.securityConfig().alarm, 'alarm_control_panel.house');
});

test('without YAML all alarm panels are found; a panel hidden in Aura is left out', () => {
  const {c} = alarmSetup(['armed_away', 'disarmed', 'armed_night'], {});
  assert.equal([...c.securityConfig().alarms.map(i=>i.entity)].sort().join(), 'alarm_control_panel.garage,alarm_control_panel.house,alarm_control_panel.perimeter');
  const h = alarmSetup(['armed_away', 'disarmed', 'armed_night']);
  h.c.setPrefs(p=>{ p.entities['alarm_control_panel.garage'] = {hidden:true}; });
  h.c.invalidate();
  assert.equal(h.c.securityConfig().alarms.map(i=>i.entity).join(), 'alarm_control_panel.house,alarm_control_panel.perimeter');
});
