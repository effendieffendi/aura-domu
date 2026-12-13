// Lampa na gniazdku: propozycja „Pokazać jako światło?” po nazwie (wiele języków), nigdy automatycznie;
// „Tak” = kategoria „Światło” (moc gniazdka zostaje), „Nie” = zapamiętane, bez ponownego pytania.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith, loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const plug = (id, name, device) => ({id:`switch.${id}`, name, device, state:'on', attrs:{device_class:'outlet'}});
const home = () => makeHass({
  areas:[{id:'wohn', name:'Wohnzimmer'}],
  devices:[{id:'d1', area:'wohn', model:'Smart plug'}, {id:'d2', area:'wohn', model:'Smart plug'}, {id:'d3', area:'wohn', model:'Smart plug'}, {id:'d4', area:'wohn', model:'Smart plug'}],
  entities:[
    plug('stehlampe', 'Stehlampe Steckdose', 'd1'),
    {id:'sensor.stehlampe_power', name:'Stehlampe Leistung', device:'d1', state:'41.2', attrs:{device_class:'power', unit_of_measurement:'W'}},
    plug('kaffeemaschine', 'Kaffeemaschine', 'd2'),
    plug('heizlufter_licht', 'Heizlüfter', 'd3'),
    plug('plug_led', 'Plug LED', 'd4'),
  ],
});
const room = (c, id) => { c.getModel(); return c.allRooms.find(r => r.id === id); };
const ids = list => plain((list || []).map(i => i.entity)).sort();

test('rozpoznaje lampy po nazwie w wielu językach, ale nie wentylatory, grzejniki, ekspres ani diodę LED', () => {
  const {run} = loadCard();
  const yes = ['Stehlampe', 'Deckenlicht Flur', 'Lichterkette Balkon', 'LED Streifen TV', 'Hintergrundbeleuchtung', 'Strahler Garten',
    'Floor lamp', 'Fairy lights', 'Lampa stojąca', 'Światło sufit', 'Lampe de chevet', 'Luce cucina', 'Lámpara', 'Luz sala', 'Vloerlamp',
    'Loftlys', 'Taklampa', 'Světlo obývák', 'Lustră', 'Торшер', 'Φωτιστικό', 'Spot Küche', 'Plug Stehlampe'];
  const no = ['Kaffeemaschine', 'Ventilator', 'Heizlüfter Licht', 'Wasserkocher', 'Plug LED', 'Steckdose', 'Spotify Box', 'LED indicator',
    'Child lock', 'Aquarium Pumpe', 'TV', 'Heizstrahler', 'Spiegel'];
  for (const name of yes) assert.equal(run(`looksLikeLamp({domain:'switch', id:'switch.x', name:${JSON.stringify(name)}, attrs:{}})`), true, name);
  for (const name of no) assert.equal(run(`looksLikeLamp({domain:'switch', id:'switch.x', name:${JSON.stringify(name)}, attrs:{}})`), false, name);
  assert.equal(run(`looksLikeLamp({domain:'light', id:'light.x', name:'Stehlampe', attrs:{}})`), false, 'tylko przełączniki');
});

test('domyślnie nic się nie zmienia: gniazdko zostaje w Gniazdkach i jest tylko propozycja', () => {
  const c = cardWith(home(), {});
  assert.deepEqual(ids(room(c, 'wohn').sockets), ['switch.heizlufter_licht', 'switch.kaffeemaschine', 'switch.stehlampe']);
  assert.equal(room(c, 'wohn').lights, undefined);
  assert.deepEqual(plain(c.lampAskIds(room(c, 'wohn').sockets)), ['switch.stehlampe']);
  const html = c.lampAsk(room(c, 'wohn').sockets);
  assert.match(html, /data-act="lamp-yes" data-id="switch.stehlampe"/);
  assert.match(html, /data-act="lamp-no" data-id="switch.stehlampe"/);
  c.editMode = true;
  assert.equal(c.lampAsk(room(c, 'wohn').sockets), '', 'w trybie Dostosuj bez propozycji');
});

test('„Tak”: kategoria Światło, kafelek w Światłach z mocą gniazdka, liczy się jako światło', () => {
  const c = cardWith(home(), {});
  c.editEntity('switch.stehlampe', o => { o.kind = 'light'; });
  c.invalidate();
  const r = room(c, 'wohn');
  assert.deepEqual(ids(r.lights), ['switch.stehlampe']);
  assert.ok(!ids(r.sockets).includes('switch.stehlampe'));
  assert.match(c.lampTile({entity:'switch.stehlampe'}), /41 W/);
  assert.ok(c.isLight(c.row('switch.stehlampe')));
  assert.deepEqual(plain(c.lampAskIds(r.sockets)), []);
});

test('„Nie”: zapamiętane, gniazdko zostaje, bez ponownego pytania; zapis przechodzi czyszczenie ustawień', () => {
  const c = cardWith(home(), {});
  c.editEntity('switch.stehlampe', o => { o.nolamp = true; });
  c.invalidate();
  assert.equal(c.prefs().entities['switch.stehlampe'].nolamp, true);
  assert.ok(ids(room(c, 'wohn').sockets).includes('switch.stehlampe'));
  assert.deepEqual(plain(c.lampAskIds(room(c, 'wohn').sockets)), []);
});

test('własne rooms z YAML: gniazdko z kategorią Światło przechodzi do świateł', () => {
  const c = cardWith(home(), {rooms:[{id:'wohn', name:'Wohnzimmer', sockets:['switch.stehlampe', 'switch.kaffeemaschine']}]});
  c.editEntity('switch.stehlampe', o => { o.kind = 'light'; });
  c.invalidate();
  const r = room(c, 'wohn');
  assert.deepEqual(ids(r.lights), ['switch.stehlampe']);
  assert.deepEqual(ids(r.sockets), ['switch.kaffeemaschine']);
});
