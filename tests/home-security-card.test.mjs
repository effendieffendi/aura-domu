import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const home = (hass, config = {}) => {
  const card = cardWith(hass,{language:'en',overview:['security'],...config});
  return card.overview(card.getModel().rows,[]);
};
const motion = (id, area, state = 'off') => ({id, name:'Motion', state, area, attrs:{device_class:'motion'}});
const areas = [{id:'hall', name:'Hall'}, {id:'kitchen', name:'Kitchen'}, {id:'bath', name:'Bath'}];

test('Home: motion sensors alone do not bring up the Security card, even when some are unavailable', () => {
  const hass = makeHass({areas, entities:[motion('binary_sensor.m1','hall','unavailable'),motion('binary_sensor.m2','kitchen','unknown'),motion('binary_sensor.m3','bath')]});
  const html = home(hass);
  assert.doesNotMatch(html,/data-group="security"|Incomplete data|No reading/);
  // without areas (no auto config) the same
  assert.doesNotMatch(home(makeHass({entities:[motion('binary_sensor.m1',null,'unavailable')]})),/data-group="security"|Incomplete data/);
});

test('Home: a door or window sensor keeps the card, an unavailable motion sensor is not "Incomplete data"', () => {
  const hass = makeHass({areas, entities:[
    {id:'binary_sensor.front', name:'Front door', state:'off', area:'hall', attrs:{device_class:'door'}},
    motion('binary_sensor.m1','hall','unavailable'), motion('binary_sensor.m2','kitchen','unavailable'),
  ]});
  const html = home(hass);
  assert.match(html,/data-group="security"/);
  assert.doesNotMatch(html,/Incomplete data|No reading/);
});

test('Home: same names in the missing list are told apart by room, not repeated', () => {
  const hass = makeHass({areas, entities:[
    {id:'binary_sensor.w1', name:'Window', state:'unavailable', area:'hall', attrs:{device_class:'window'}},
    {id:'binary_sensor.w2', name:'Window', state:'unavailable', area:'kitchen', attrs:{device_class:'window'}},
  ]});
  const html = home(hass);
  assert.match(html,/Incomplete data/);
  assert.doesNotMatch(html,/Window, Window/);
  const card = cardWith(hass,{language:'en'}), rows = ['binary_sensor.w1','binary_sensor.w2'].map(id=>card.row(id));
  assert.equal(card.distinctNames(rows).length, 2);
  assert.notEqual(card.distinctNames(rows)[0], card.distinctNames(rows)[1]);
});

test('Home: alarm panel, lock or camera alone still show the card; smoke alarm always does', () => {
  assert.match(home(makeHass({entities:[{id:'alarm_control_panel.house', state:'disarmed'}]})),/data-group="security"/);
  assert.match(home(makeHass({areas, entities:[{id:'lock.front', state:'locked', area:'hall'}]})),/data-group="security"/);
  assert.match(home(makeHass({entities:[{id:'binary_sensor.smoke', state:'on', attrs:{device_class:'smoke'}}]})),/data-group="security"/);
});
