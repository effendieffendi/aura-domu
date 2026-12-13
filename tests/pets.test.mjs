import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';

const st = (entity_id, state, attributes = {}, last_changed = new Date(Date.now() - 60e3).toISOString()) => ({entity_id, state, attributes, last_changed});
// Haushalt mit Person, GPS-Tracker am Halsband (Tractive) und Katzenklappe (Sure Petcare)
const home = () => {
  const states = {
    'person.anna': st('person.anna','home',{friendly_name:'Anna'}),
    'device_tracker.minka_tracker': st('device_tracker.minka_tracker','not_home',{friendly_name:'Minka Tracker',source_type:'gps',latitude:52.52,longitude:13.40,gps_accuracy:8}),
    'sensor.minka_tracker_battery_level': st('sensor.minka_tracker_battery_level','12',{device_class:'battery',unit_of_measurement:'%'}),
    'binary_sensor.felix': st('binary_sensor.felix','on',{friendly_name:'Felix',device_class:'presence'}),
    'binary_sensor.katzenklappe_connectivity': st('binary_sensor.katzenklappe_connectivity','on',{friendly_name:'Katzenklappe',device_class:'connectivity'}),
    'device_tracker.pixel_8': st('device_tracker.pixel_8','home',{friendly_name:'Pixel 8',source_type:'gps',latitude:52.5,longitude:13.4}),
  };
  const entities = {
    'device_tracker.minka_tracker':{entity_id:'device_tracker.minka_tracker',device_id:'trk1',platform:'tractive'},
    'sensor.minka_tracker_battery_level':{entity_id:'sensor.minka_tracker_battery_level',device_id:'trk1',platform:'tractive'},
    'binary_sensor.felix':{entity_id:'binary_sensor.felix',device_id:'pet2',platform:'surepetcare'},
    'binary_sensor.katzenklappe_connectivity':{entity_id:'binary_sensor.katzenklappe_connectivity',device_id:'flap',platform:'surepetcare'},
    'device_tracker.pixel_8':{entity_id:'device_tracker.pixel_8',device_id:'ph',platform:'mobile_app'},
  };
  return {language:'de', states, entities, devices:{}, areas:{}, config:{time_zone:'Europe/Berlin'}, user:{name:'Anna'}};
};
const render = (c) => { const html = {}; c.setHTML = (id, v) => { html[id] = v; }; c.renderPersons(); return html; };
const withUi = (c, ui) => { c.prefs = () => ({entities:{}, rooms:{}, cameras:{}, energy:{}, ui}); return c; };

test('Haustiere: Tier-Tracker und Katzenklappe werden erkannt, Handy und Klappen-Verbindung nicht', () => {
  const c = cardWith(home());
  assert.deepEqual([...c.petCards().map(p=>p.row.id)], ['binary_sensor.felix','device_tracker.minka_tracker']);
  const minka = c.petCards()[1];
  assert.equal(minka.name, 'Minka');
  assert.equal(minka.battery, 'sensor.minka_tracker_battery_level');
});

test('Haustiere: Karte zeigt Ort mit Uhrzeit, Tracker-Akku und Kartenlink; Klappe zeigt drinnen/draußen', () => {
  const body = render(cardWith(home()))['#persons-body'];
  // Personen zuerst, darunter der Abschnitt Haustiere
  assert.ok(body.indexOf('person.anna') < body.indexOf('Haustiere'));
  assert.match(body, /<h2>.*Haustiere<\/h2>/);
  assert.match(body, /Abwesend seit \d\d:\d\d<\/span>.*Minka<\/span>/s);
  assert.match(body, /Tracker-Akku · 12 %/);
  assert.match(body, /data-warn="true"[^>]*>.*Tracker-Akku · 12 %<\/b><small>Bald laden oder Batterie wechseln<\/small>/s);
  assert.match(body, /data-id="device_tracker\.minka_tracker"[^>]*>.*Auf der Karte zeigen<\/b><small>Abwesend/s);
  assert.match(body, /Zuhause seit \d\d:\d\d<\/span>.*Felix<\/span>/s);
  // Katzenklappe: kein GPS, also kein Kartenlink und kein Akku
  const felix = body.slice(body.indexOf('Felix'), body.indexOf('Minka'));
  assert.doesNotMatch(felix, /Karte|Akku/);
  const h = home(); h.states['binary_sensor.felix'].state = 'off';
  assert.match(render(cardWith(h))['#persons-body'], /Draußen seit \d\d:\d\d<\/span>/);
});

test('Haustiere: ohne Tier-Geräte kein Abschnitt, das Original bleibt gleich', () => {
  const h = home();
  for (const id of ['device_tracker.minka_tracker','sensor.minka_tracker_battery_level','binary_sensor.felix','binary_sensor.katzenklappe_connectivity']) { delete h.states[id]; delete h.entities[id]; }
  const c = cardWith(h);
  assert.equal(c.petCards().length, 0);
  assert.doesNotMatch(render(c)['#persons-body'], /Haustiere|pet-card/);
  // nur Tiere, keine Person: Reiter trotzdem da
  const only = home(); delete only.states['person.anna'];
  const c2 = cardWith(only);
  assert.equal(c2.tabAvailable('persons'), true);
  assert.match(render(c2)['#persons-body'], /Haustiere/);
  assert.doesNotMatch(render(c2)['#persons-body'], /Keine Personen/);
});

test('Haustiere: pets: false und „Ausgeblendet“ in den Einstellungen schalten ab', () => {
  assert.equal(cardWith(home(), {pets:false}).petCards().length, 0);
  assert.equal(withUi(cardWith(home()), {pets_hidden:true}).petCards().length, 0);
  assert.equal(withUi(cardWith(home()), {pets_hidden:false}).petCards().length, 2);
});

test('Haustiere: Auswahl in den Einstellungen geht vor, auch ein beliebiger Tracker oder eine Person', () => {
  const h = home();
  h.states['person.bello'] = st('person.bello','not_home',{friendly_name:'Bello',device_trackers:['device_tracker.pixel_8'],latitude:52.4,longitude:13.3});
  const c = withUi(cardWith(h), {pets:['person.bello','device_tracker.pixel_8']});
  assert.deepEqual([...c.petCards().map(p=>p.row.id)], ['person.bello','device_tracker.pixel_8']);
  // eine als Tier gewählte Person zählt nicht als Bewohner
  assert.deepEqual([...c.peopleRows().map(r=>r.id)], ['person.anna']);
  assert.deepEqual([...c.personCards().map(p=>p.row.id)], ['person.anna']);
  const body = render(c)['#persons-body'];
  assert.match(body, /Bello/);
  assert.match(body, /data-id="device_tracker\.pixel_8"[^>]*>.*Auf der Karte zeigen/s);
});

test('Haustiere: Tracker-Akku warnt schon ab 20 %, darüber kein Hinweis', () => {
  const at = pct => { const h = home(); h.states['sensor.minka_tracker_battery_level'].state = String(pct); return render(cardWith(h))['#persons-body']; };
  assert.match(at(20), /data-warn="true"[^>]*>.*Tracker-Akku · 20 %.*Bald laden/s);
  assert.doesNotMatch(at(21), /Bald laden/);
  assert.match(at(21), /Tracker-Akku · 21 %/);
  assert.match(at(80), /data-level="ok"/);
});

test('Haustiere: YAML mit Name, Bild und Akku', () => {
  const c = cardWith(home(), {pets:[{entity:'device_tracker.minka_tracker', name:'Mieze', picture:'/local/minka.jpg', battery:false}]});
  const [p] = c.petCards();
  assert.equal(c.petCards().length, 1);
  assert.equal(p.name, 'Mieze');
  const body = render(c)['#persons-body'];
  assert.match(body, /<img src="\/local\/minka\.jpg"/);
  assert.doesNotMatch(body, /Akku/);
});

test('Haustiere: Einstellungen bieten Tracker, Personen und Anwesenheit zur Auswahl, Vorlieben werden geprüft', () => {
  const c = cardWith(home());
  const pick = c.pickOptions('ui','pets');
  const ids = pick.options.map(([v])=>v);
  assert.ok(ids.includes('device_tracker.minka_tracker'));
  assert.ok(ids.includes('binary_sensor.felix'));
  assert.ok(ids.includes('person.anna'));
  assert.ok(!ids.includes('binary_sensor.katzenklappe_connectivity'));
  assert.ok(!ids.includes('sensor.minka_tracker_battery_level'));
});
