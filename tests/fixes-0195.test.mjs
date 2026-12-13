// 0.19.5: #25 wycofane PV, #26 zwinięte schowane odtwarzacze (media.test), #15 bez pochylania przy wyłączonych animacjach,
// „-0 kWh”, nazwy ogólne („Energia”, „Ruch”), własne nazwy zakładek
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('#25: an old PV source without power and without its meter is left out of the PV sum', () => {
  const pw = (id, w) => ({id, name:id, state:String(w), attrs:{device_class:'power', unit_of_measurement:'W'}});
  const h = makeHass({language:'en', entities:[pw('sensor.s1_power', 700), pw('sensor.s2_power', 455), {id:'sensor.s1_kwh', state:'1'}, {id:'sensor.s2_kwh', state:'1'}]});
  const c = cardWith(h, {});
  c.energySources = () => ({grid:[], battery:[], home:null, solar:[{stat:'sensor.old_inverter', power:null}, {stat:'sensor.s1_kwh', power:{rate:'sensor.s1_power'}}, {stat:'sensor.s2_kwh', power:{rate:'sensor.s2_power'}}]});
  assert.equal(c.energyNow().solar, 1155);
  // a PV source whose meter still exists but has no power sensor keeps the old rule: incomplete
  c.energySources = () => ({grid:[], battery:[], home:null, solar:[{stat:'sensor.s1_kwh', power:null}, {stat:'sensor.s2_kwh', power:{rate:'sensor.s2_power'}}]});
  assert.equal(c.energyNow().solar, null);
});

test('zero is shown without a minus sign', () => {
  const {run} = loadCard();
  assert.equal(run('format(-0.001,"kWh")').replace(/\s/g,' '), '0 kWh');
  assert.equal(run('fmtW(-0.4)').replace(/\s/g,' '), '0 W');
  assert.match(run('format(-0.4,"kWh")'), /^-0[.,]4/);
});

test('generic entity names like "Energy" or "Motion" fall back to the full HA name', () => {
  const h = makeHass({language:'en', entities:[{id:'sensor.plug_kitchen_energy', name:'Kitchen plug Energy', state:'1.2', attrs:{device_class:'energy', unit_of_measurement:'kWh'}}]});
  h.entities['sensor.plug_kitchen_energy'].original_name = 'Energy';
  const c = cardWith(h, {});
  assert.equal(c.labelFor(c.row('sensor.plug_kitchen_energy')), 'Kitchen plug Energy');
  const {run} = loadCard();
  assert.equal(run('GENERIC_NAME.test("ruch")'), true);
  assert.equal(run('GENERIC_NAME.test("ruch ogrod")'), false);
});

test('animations off: no tile tilt under the mouse (#15)', () => {
  const {run} = loadCard();
  assert.match(run('AURA_CSS'), /\.aura\[data-anim-off\] \.tile:hover\{transform:none\}/);
});

test('own tab name from Settings replaces the label in the menu and the page title', () => {
  const c = cardWith(makeHass({language:'en'}), {});
  assert.equal(c.tabLabel('climate'), 'Home comfort');
  let prefs = {entities:{}, rooms:{}, cameras:{}, energy:{}, ui:{}};
  c.prefs = () => prefs;
  c.setPrefs = fn => { const q = structuredClone(prefs); fn(q); prefs = q; };
  c.$ = sel => sel === '.tab-name' ? {value:'Warmth'} : sel === '.aura-dialog' ? {close(){}} : null;
  c.toast = () => {};
  c.editing = {type:'tabname', key:'climate'};
  c.editorAction('ed-tabname');
  assert.equal(JSON.stringify(prefs.ui.tab_names), '{"climate":"Warmth"}');
  assert.equal(c.tabLabel('climate'), 'Warmth');
  c.$ = sel => sel === '.tab-name' ? {value:''} : sel === '.aura-dialog' ? {close(){}} : null;
  c.editorAction('ed-tabname');
  assert.equal(prefs.ui.tab_names, undefined);
});

test('appliance Start and Stop need a second tap', () => {
  const h = makeHass({language:'en', entities:[{id:'button.dishwasher_start', name:'Start', state:'unknown'}]});
  const c = cardWith(h, {});
  const calls = [];
  c.call = (...a) => { calls.push(a); return Promise.resolve(); };
  c._hass.callService = (...a) => { calls.push(a); return Promise.resolve(); };
  c.queue = () => {};
  const btn = {dataset:{act:'press', id:'button.dishwasher_start', confirm:'1'}, closest(){ return null; }};
  const ev = {target:{closest:sel => sel === 'button' ? btn : null}, preventDefault(){}, stopPropagation(){}};
  c.click(ev);
  assert.equal(calls.length, 0);
  assert.equal(c.lockArm, 'confirm:button.dishwasher_start');
  assert.equal(c.confirmLabel('button.dishwasher_start','Start'), 'Tap again');
  c.click(ev);
  assert.equal(calls.length, 1);
  assert.equal(c.lockArm, null);
});

test('0.19.8: Team Tracker sports with clear names (soccer first) and other sports shown without table; tab becomes "Sport"', () => {
  const h = makeHass({language:'en', entities:[{id:'sensor.nfl_bills', name:'Bills', state:'PRE', attrs:{sport:'football', league:'NFL', team_name:'Bills', team_abbr:'BUF', opponent_name:'Jets', opponent_abbr:'NYJ', date:'2099-01-01T18:00:00Z'}, platform:'teamtracker'}]});
  const c = cardWith(h, {});
  const fields = c.ttFields({data_schema:[{name:'sport_key', type:'select', options:[['football','Football'],['soccer-us','Soccer (U.S.)'],['soccer-intl','Soccer (International)']]}]});
  assert.deepEqual(fields[0].options.map(([v,l])=>`${v}=${l}`), ['soccer-intl=Football (soccer) – worldwide','soccer-us=Football (soccer) – USA (MLS)','football=American football (NFL, NCAA)']);
  assert.equal(c.footballTeams().length, 1);
  assert.equal(c.fbSoccer(c.row('sensor.nfl_bills')), false);
  assert.equal(c.tabLabel('football'), 'Sport');
});
