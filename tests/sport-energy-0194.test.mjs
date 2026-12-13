// 0.19.4: drużyny dodawane z Aury kreatorem Team Tracker (HA config flow), duża liczba na kafelku Energia z wybranego czujnika
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const flush = () => new Promise(r => setTimeout(r, 0));
function setup({admin = true} = {}) {
  const h = makeHass({language:'en', entities:[
    {id:'sensor.house_power', name:'House power', state:'850', attrs:{device_class:'power', unit_of_measurement:'W'}},
    {id:'sensor.grid_power', name:'Grid power', state:'-120', attrs:{device_class:'power', unit_of_measurement:'W'}}]});
  h.user = {name:'Anna', is_admin:admin};
  const calls = [];
  const steps = {
    start: {type:'form', flow_id:'f1', step_id:'user', data_schema:[{name:'sport_key', type:'select', required:true, options:[['soccer','Soccer'],['basketball','Basketball']]}]},
    soccer: {type:'form', flow_id:'f1', step_id:'league', data_schema:[{name:'league_id', type:'select', required:true, options:[['EPL','English Premier League'],['POL1','Ekstraklasa']]}]},
    POL1: {type:'form', flow_id:'f1', step_id:'search', data_schema:[{name:'search_team', type:'string', default:''}], description_placeholders:{league_name:'Ekstraklasa'}},
    legia: {type:'form', flow_id:'f1', step_id:'select_team', data_schema:[{name:'team_id', type:'select', required:true, options:[['3011','Legia Warsaw (LEG - 3011)']]}]},
    '3011': {type:'create_entry', title:'Legia Warsaw'},
  };
  h.callApi = async (method, path, body) => {
    calls.push([method, path, body]);
    if (method === 'POST' && path === 'config/config_entries/flow') return steps.start;
    if (method === 'POST') return steps[Object.values(body)[0]];
    return {};
  };
  h.callWS = async msg => { calls.push(['WS', msg.type, msg.domain]); return [{entry_id:'e1', domain:'teamtracker', title:'Arsenal'}]; };
  const c = cardWith(h, {});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {}; c.toast = m => { c.lastToast = m; };
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? {open:false, showModal(){}, close(){ c.closed = true; }} : sel === '.tt-form' ? {querySelectorAll:() => [{name:'search_team', value:'legia'}]} : $(sel);
  return {c, html, calls};
}

test('Add team runs the Team Tracker wizard step by step and lists followed teams', async () => {
  const {c, html, calls} = setup();
  const tile = c.sportTile(); await flush();
  assert.match(c.sportTile(), /Followed teams.*Arsenal.*data-act="tt-add"/s);
  assert.ok(tile.includes('data-act="tt-add"'));
  await c.ttStart();
  assert.match(html['.aura-dialog'], /data-act="tt-pick" data-name="sport_key" data-val="soccer"/);
  await c.ttSubmit({sport_key:'soccer'});
  assert.match(html['.aura-dialog'], /Ekstraklasa/);
  await c.ttSubmit({league_id:'POL1'});
  assert.match(html['.aura-dialog'], /<input class="ed-input" name="search_team"/);
  assert.match(html['.aura-dialog'], /data-act="tt-next"/);
  await c.ttSubmit({search_team:'legia'});
  assert.match(html['.aura-dialog'], /Legia Warsaw \(LEG - 3011\)/);
  await c.ttSubmit({team_id:'3011'});
  assert.equal(c.lastToast, 'Added: Legia Warsaw');
  assert.equal(c.closed, true);
  assert.deepEqual(calls.filter(x=>x[0] === 'POST').map(x=>x[1]), ['config/config_entries/flow','config/config_entries/flow/f1','config/config_entries/flow/f1','config/config_entries/flow/f1','config/config_entries/flow/f1']);
});

test('closing the window cancels the wizard in HA; removing a team needs a second tap', async () => {
  const {c, calls} = setup();
  await c.ttStart();
  c.ttAbort();
  assert.deepEqual(calls.at(-1).slice(0,2), ['DELETE','config/config_entries/flow/f1']);
  await c.ttDelete('e1');
  assert.ok(!calls.some(x=>x[0] === 'DELETE' && x[1].includes('entry')));
  await c.ttDelete('e1');
  assert.ok(calls.some(x=>x[0] === 'DELETE' && x[1] === 'config/config_entries/entry/e1'));
});

test('without admin rights there is no Add team button, only a hint', () => {
  const {c} = setup({admin:false});
  const tile = c.sportTile();
  assert.doesNotMatch(tile, /tt-add/);
  assert.match(tile, /Home Assistant administrator/);
});

test('Energy tile big number follows the sensor chosen in Settings', () => {
  const {c} = setup();
  const auto = c.powerRow(c.getModel().rows).id, other = auto === 'sensor.grid_power' ? 'sensor.house_power' : 'sensor.grid_power';
  c.prefs = () => ({entities:{}, rooms:{}, cameras:{}, energy:{}, ui:{energy_tile:other}});
  assert.equal(c.powerRow(c.getModel().rows).id, other);
  const p = c.pickOptions('ui','energy_tile');
  assert.ok(p.options.some(([v])=>v === 'sensor.grid_power'));
});

test('Football: a table or fixtures from another league are not shown for the favourite team', () => {
  const h = makeHass({language:'en', entities:[
    {id:'sensor.liga_barcelona', name:'Barcelona', state:'PRE', attrs:{sport:'soccer', league:'LIGA', league_name:'Spanish LALIGA', league_path:'esp.1', team_name:'Barcelona', team_abbr:'BAR'}},
    {id:'sensor.soccer_live_eng_1_standings', name:'EPL table', state:'ok', attrs:{league_name:'English Premier League', standings:[{rank:1, team_name:'Arsenal', points:40}]}},
    {id:'sensor.epl_fixtures', name:'EPL fixtures', state:'ok', attrs:{fixtures:[{date:'2099-01-01T15:00:00Z', home:'Arsenal', away:'Chelsea'}]}}]});
  const c = cardWith(h, {});
  c.footballTeam = () => c.row('sensor.liga_barcelona');
  assert.equal(c.footballTableRow(), undefined);
  assert.deepEqual(c.footballFixtures(c.row('sensor.liga_barcelona')), []);
  h.states['sensor.soccer_live_esp_1_standings'] = {entity_id:'sensor.soccer_live_esp_1_standings', state:'ok', attributes:{league_name:'Spanish LALIGA', standings:[{rank:1, team_name:'Barcelona', points:42}]}};
  c.invalidate?.(); c.model = null;
  assert.equal(c.footballTableRow()?.id, 'sensor.soccer_live_esp_1_standings');
});
