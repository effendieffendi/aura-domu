import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const zones = [
  {id:'zone.home', name:'Home', state:'0', attrs:{latitude:52.5, longitude:13.4, radius:150}},
  {id:'zone.home_nearby', name:'Home nearby', state:'0', attrs:{latitude:52.5003, longitude:13.4002, radius:40}},
  {id:'zone.work', name:'Work', state:'0', attrs:{latitude:52.52, longitude:13.45, radius:200}},
];
const person = (id, state, attrs = {}) => ({id, name:id.split('.')[1], state, attrs});

test('Presence: a person in a smaller zone inside Home counts as home (in_zones)', () => {
  const hass = makeHass({entities:[...zones,
    person('person.anna','Home nearby',{in_zones:['zone.home_nearby','zone.home']}),
    person('person.ben','Work',{in_zones:['zone.work']}),
    person('person.cleo','home',{in_zones:['zone.home']}),
  ]});
  const card = cardWith(hass,{language:'en'});
  const at = id => card.atHome(card.row(id));
  assert.equal(at('person.anna'), true);
  assert.equal(at('person.ben'), false);
  assert.equal(at('person.cleo'), true);
  assert.match(card.personTile(card.row('person.anna')),/data-on="true"/);
  const html = {}; card.setHTML = (k,v) => { html[k] = v; }; card.renderPageScene = (...a) => { html.scene = a; };
  card.renderPersons();
  assert.equal(html.scene[2], 'At home 2/3');
});

test('Presence: without in_zones (older HA) a zone lying inside the Home radius counts as home', () => {
  const hass = makeHass({entities:[...zones, person('person.anna','Home nearby'), person('person.ben','Work'), person('person.dan','not_home'), person('person.eve','unavailable')]});
  const card = cardWith(hass,{language:'en'});
  const at = id => card.atHome(card.row(id));
  assert.deepEqual(['person.anna','person.ben','person.dan','person.eve'].map(at), [true,false,false,false]);
});

test('Presence: in_zones wins over geometry, a zone only touching Home is away', () => {
  const hass = makeHass({entities:[...zones,
    {id:'zone.street', name:'Street', state:'0', attrs:{latitude:52.5012, longitude:13.4, radius:100}},
    person('person.anna','Street'), person('person.ben','Home nearby',{in_zones:['zone.home_nearby']}),
  ]});
  const card = cardWith(hass,{language:'en'});
  assert.equal(card.atHome(card.row('person.anna')), false);
  assert.equal(card.atHome(card.row('person.ben')), false);
});
