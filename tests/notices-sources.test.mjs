import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const ago = min => new Date(Date.now() - min * 6e4).toISOString();
const home = () => {
  const hass = makeHass({
    areas:[{id:'flur', name:'Flur'}],
    entities:[
      {id:'sensor.my_notices', name:'My notices', state:'2', attrs:{notices:[
        'Gate open',
        {title:'Storm warning', message:'Gusts up to **90 km/h** until 18:00', severity:'severe', icon:'mdi:weather-lightning'},
      ]}},
      {id:'sensor.gate_text', name:'Gate', state:'Gate open for 12 min'},
      {id:'sensor.quiet', name:'Quiet', state:'none'},
      {id:'sensor.json_state', name:'JSON state', state:'["Bins out tonight", {"name":"Water leak", "level":"warning"}]'},
      {id:'sensor.dwd', name:'DWD', state:'1', attrs:{active:[{headline:'Frost', description:'Down to -5 °C', level:3}], items:['ignored']}},
      {id:'sensor.empty', name:'Empty', state:'0', attrs:{notices:[]}},
      {id:'sensor.zahl', name:'Zahl', state:'3'},
      {id:'binary_sensor.rauch', name:'Rauchmelder', state:'on', attrs:{device_class:'smoke'}},
      {id:'input_boolean.post', name:'Post', state:'on'},
      {id:'sensor.hinweise_startseite', name:'Hinweise Startseite', state:''},
      {id:'sensor.hinweise_liste', name:'Hinweise Liste', state:'3', attrs:{notices:[
        {text:'Unwetterwarnung: Sturmböen bis 85 km/h', icon:'mdi:weather-windy', severity:'warning'},
        {text:'Tor offen', icon:'mdi:gate-open', severity:'warning'},
        {text:'Wäsche fertig', icon:'mdi:washing-machine'},
      ]}},
    ],
  });
  hass.states['sensor.gate_text'].last_changed = ago(12);
  return hass;
};
const card = (config = {}) => {
  const c = cardWith(home(), config);
  c.queue = () => {};
  return c;
};
const own = c => c.noticeList(c.getModel().rows).filter(n=>n.kind === 'own');

test('własne źródła: skrót `notices: [sensor.x]`, lista w atrybucie (teksty i obiekty), ważność i ikona', () => {
  const c = card({notices:['sensor.my_notices']});
  // pozostałe źródła zostają domyślnie włączone
  assert.equal(c.noticeOn('ha'), true);
  const list = own(c);
  assert.deepEqual(plain(list.map(n=>[n.title,n.text,n.sev])), [
    ['Storm warning','Gusts up to 90 km/h until 18:00','alert'],
    ['Gate open','',''],
  ]);
  assert.equal(list[0].glyph, 'mdi:weather-lightning');
  assert.equal(list[1].glyph, 'spark');
  const html = c.noticesHTML(list);
  assert.match(html, /data-sev="alert"><span class="notice-ico"><ha-icon icon="mdi:weather-lightning"><\/ha-icon>/);
  assert.match(html, /data-act="notice-off" data-val="own:sensor\.my_notices:[a-z0-9]+"/);
  // ostrzeżenie (alert) stoi przed długo otwartymi oknami i komunikatami HA
  assert.equal(c.noticeList(c.getModel().rows)[0].title, 'Storm warning');
});

test('własne źródła: stan tekstowy, stan „nic”, lista JSON w stanie, wskazany atrybut, pusta lista', () => {
  let c = card({notices:{entities:['sensor.gate_text','sensor.quiet','sensor.empty']}});
  assert.deepEqual(plain(own(c).map(n=>[n.title,n.text])), [['Gate open for 12 min','Gate']]);
  c = card({notices:{entities:[{entity:'sensor.json_state', icon:'bin'}]}});
  assert.deepEqual(plain(own(c).map(n=>[n.title,n.sev,n.glyph])), [['Water leak','warn','bin'],['Bins out tonight','','bin']]);
  c = card({notices:{entities:[{entity:'sensor.dwd', attribute:'active', severity:'warning'}]}});
  assert.deepEqual(plain(own(c).map(n=>[n.title,n.text,n.sev,n.glyph])), [['Frost','Down to -5 °C','warn','bell']]);
  // bez wskazanego atrybutu: typowy atrybut z listą (items)
  c = card({notices:'sensor.dwd'});
  assert.deepEqual(plain(own(c).map(n=>n.title)), ['ignored']);
});

test('własne źródła: × ukrywa jeden wpis listy, wraca dopiero po zmianie treści', () => {
  const c = card({notices:['sensor.my_notices']});
  const gate = own(c).find(n=>n.title === 'Gate open');
  c.dismissNotice(gate.key);
  assert.deepEqual(plain(own(c).map(n=>n.title)), ['Storm warning']);
  // inna kolejność w liście albo nowy wpis nie przywraca ukrytego
  const s = c._hass.states['sensor.my_notices'];
  c._hass.states['sensor.my_notices'] = {...s, last_changed:ago(0), attributes:{notices:['Window kitchen open', ...s.attributes.notices]}};
  c.invalidate();
  assert.deepEqual(plain(own(c).map(n=>n.title).sort()), ['Storm warning','Window kitchen open']);
  c._hass.states['sensor.my_notices'] = {...s, attributes:{notices:['Gate open again']}};
  c.invalidate();
  assert.deepEqual(plain(own(c).map(n=>n.title)), ['Gate open again']);
});

test('własne źródła w Ustawieniach: czujnik z listą także przy stanie liczbowym', () => {
  const c = card();
  const opts = c.pickOptions('ui','notice_entities').options.map(([id])=>id);
  assert.ok(opts.includes('sensor.my_notices'));
  assert.ok(opts.includes('sensor.gate_text'));
  assert.ok(!opts.includes('sensor.zahl'));
  c.setPrefs(q=>{ q.ui.notice_entities = ['sensor.my_notices']; });
  assert.equal(own(c).length, 2);
});

test('własne źródła: czujnik szablonu z tekstem w stanie (pusty = brak) i lista {text, icon, severity}', () => {
  const c = card({notices:['sensor.hinweise_startseite']});
  assert.deepEqual(plain(own(c)), []);
  c._hass.states['sensor.hinweise_startseite'] = {...c._hass.states['sensor.hinweise_startseite'], state:'Tor offen', last_changed:ago(3)};
  c.invalidate();
  assert.deepEqual(plain(own(c).map(n=>[n.title,n.text])), [['Tor offen','Hinweise Startseite']]);
  // długi tekst w stanie: nazwa czujnika jako tytuł, tekst w opisie
  const long = 'Amtliche Warnung vor Sturmböen: Es treten Sturmböen mit Geschwindigkeiten um 70 km/h auf.';
  c._hass.states['sensor.hinweise_startseite'] = {...c._hass.states['sensor.hinweise_startseite'], state:long};
  c.invalidate();
  assert.deepEqual(plain(own(c).map(n=>[n.title,n.text])), [['Hinweise Startseite',long]]);
  for (const cfg of [['sensor.hinweise_liste'], {entities:[{entity:'sensor.hinweise_liste'}]}]) {
    const d = card({notices:cfg});
    assert.deepEqual(plain(own(d).map(n=>[n.title,n.sev,n.glyph])), [
      ['Unwetterwarnung: Sturmböen bis 85 km/h','warn','mdi:weather-windy'],
      ['Tor offen','warn','mdi:gate-open'],
      ['Wäsche fertig','','mdi:washing-machine'],
    ]);
  }
});

test('kolejność: alarm, ostrzeżenie, informacja bez ustawiania; klasa czujnika binarnego daje ważność', () => {
  const c = card({notices:{entities:['input_boolean.post','sensor.json_state','binary_sensor.rauch','sensor.my_notices']}});
  const list = c.noticeList(c.getModel().rows);
  assert.deepEqual(plain(list.map(n=>n.sev || '')), ['alert','alert','warn','','','']);
  assert.deepEqual(plain(list.slice(0,2).map(n=>n.title).sort()), ['Rauchmelder','Storm warning']);
  assert.deepEqual(plain(list.slice(0,2).map(n=>n.sev)), ['alert','alert']);
  assert.equal(list[2].sev, 'warn');
});

test('wybór własnych komunikatów: duża instalacja nie ucina pomocników, okno ma wyszukiwarkę', () => {
  const entities = [{id:'input_boolean.wohnzimmer_test', name:'Wohnzimmer Test', state:'off'}];
  for (let i = 0; i < 400; i++) entities.push({id:`switch.echo_${i}`, name:`Echo ${i} Bitte nicht stören`, state:'off'});
  const c = cardWith(makeHass({entities}), {});
  const opts = c.pickOptions('ui','notice_entities').options;
  assert.ok(opts.some(([id])=>id === 'input_boolean.wohnzimmer_test'));
});

test('ważność: drzwi i garaż otwarte za długo są ważne (czerwone), okna to ostrzeżenie', () => {
  const hass = makeHass({entities:[
    {id:'binary_sensor.haustur', name:'Haustür', state:'on', attrs:{device_class:'door'}},
    {id:'binary_sensor.garage', name:'Garage', state:'on', attrs:{device_class:'garage_door'}},
    {id:'binary_sensor.kippfenster', name:'Fenster Bad', state:'on', attrs:{device_class:'window'}},
  ]});
  for (const id of Object.keys(hass.states)) hass.states[id].last_changed = ago(30);
  const c = cardWith(hass, {});
  c.queue = () => {};
  const list = c.noticeList(c.getModel().rows).filter(n=>n.kind === 'open');
  assert.deepEqual(plain(list.map(n=>[n.key,n.sev])), [['open-door','alert'],['open','warn']]);
  assert.match(list[0].title, /Haustür.*Garage|Garage.*Haustür/);
  assert.match(list[1].title, /Fenster Bad/);
  assert.match(c.noticesHTML(list), /data-kind="open" data-sev="alert"/);
});

test('ważność w Ustawieniach: przycisk Info → Ostrzeżenie → Ważne wygrywa z automatem', () => {
  const c = card();
  c.setPrefs(q=>{ q.ui.notice_entities = ['input_boolean.post','binary_sensor.rauch']; });
  const level = id => own(c).find(n=>n.key.startsWith(`own:${id}`))?.sev || '';
  assert.equal(level('input_boolean.post'), '');
  assert.equal(level('binary_sensor.rauch'), 'alert');
  c.setPrefs(q=>{ q.ui.notice_sev = {'input_boolean.post':'alert','binary_sensor.rauch':'info'}; });
  assert.equal(level('input_boolean.post'), 'alert');
  assert.equal(level('binary_sensor.rauch'), '');
  assert.deepEqual(plain(c.uiPrefs().notice_sev), {'input_boolean.post':'alert','binary_sensor.rauch':'info'});
  c.setPrefs(q=>{ q.ui.notice_sev = {'input_boolean.post':'mega'}; });
  assert.equal(c.uiPrefs().notice_sev, undefined);
});
