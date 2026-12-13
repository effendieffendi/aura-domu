import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const HC = ['inactive','ready','delayedstart','run','pause','actionrequired','finished','error','aborting'];
const plain = v => JSON.parse(JSON.stringify(v));
const ago = min => new Date(Date.now() - min * 6e4).toISOString();
const home = () => {
  const hass = makeHass({
    areas:[{id:'kuche', name:'Küche'}, {id:'bad', name:'Bad'}],
    devices:[{id:'dw', area:'kuche', name:'Geschirrspüler', manufacturer:'Siemens', model:'SN63EX14CE'}],
    entities:[
      {id:'sensor.geschirrspuler_betriebszustand', device:'dw', platform:'home_connect', tkey:'operation_state', state:'finished', attrs:{device_class:'enum', options:HC}},
      {id:'binary_sensor.kuchenfenster', name:'Küchenfenster', area:'kuche', state:'on', attrs:{device_class:'window'}},
      {id:'binary_sensor.badfenster', name:'Badfenster', area:'bad', state:'on', attrs:{device_class:'window'}},
      {id:'binary_sensor.haustur', name:'Haustür', area:'bad', state:'off', attrs:{device_class:'door'}},
      {id:'input_boolean.post', name:'Post im Briefkasten', state:'on'},
      {id:'sensor.zahl', name:'Zahl', state:'3'},
    ],
  });
  hass.states['sensor.geschirrspuler_betriebszustand'].last_changed = ago(20);
  hass.states['binary_sensor.kuchenfenster'].last_changed = ago(25);
  hass.states['binary_sensor.badfenster'].last_changed = ago(2);
  hass.states['input_boolean.post'].last_changed = ago(90);
  return hass;
};
const card = (config = {}) => {
  const c = cardWith(home(), config);
  c.queue = () => {};
  return c;
};
const rows = c => c.getModel().rows;

test('komunikaty: długo otwarte okno, koniec zmywania, bez krótko otwartych okien', () => {
  const c = card();
  const list = c.noticeList(rows(c));
  assert.deepEqual(plain(list.map(n=>n.kind)), ['open','done']);
  assert.match(list[0].title, /Küchenfenster/);
  assert.doesNotMatch(list[0].title, /Badfenster/);
  assert.match(list[0].text, /25 min/);
  assert.equal(list[0].go, 'security');
  assert.equal(list[1].title, 'Zmywanie zakończone');
  assert.match(list[1].text, /Küche/);
  const html = c.noticesHTML(list);
  assert.match(html, /data-kind="open"[\s\S]*data-go="security"/);
  assert.match(html, /data-kind="open"[\s\S]*data-act="notice-off" data-val="open:[^"]+"/);
  assert.match(html, /data-act="notice-off" data-val="done:sensor\.geschirrspuler_betriebszustand@\d+"/);
});

test('komunikaty: domyślny próg otwarcia to 5 min i × ukrywa otwarte okno do kolejnej zmiany', () => {
  const c = card();
  assert.equal(c.noticeMinutes(), 5);
  c._hass.states['binary_sensor.badfenster'] = {...c._hass.states['binary_sensor.badfenster'], last_changed:ago(6)};
  c.invalidate();
  const list = c.noticeList(rows(c));
  const open = list.find(n=>n.kind === 'open');
  assert.match(open.title, /Badfenster/);
  assert.ok(typeof open.dismiss === 'string' && open.dismiss.startsWith('open:'));
  assert.match(c.noticesHTML(list), new RegExp(`data-act="notice-off" data-val="${open.dismiss}"`));
  c.dismissNotice(open.dismiss);
  assert.equal(c.noticeList(rows(c)).some(n=>n.kind === 'open'), false);
  // nowe otwarcie (zmiana czasu otwarcia) przywraca komunikat
  c._hass.states['binary_sensor.badfenster'] = {...c._hass.states['binary_sensor.badfenster'], last_changed:ago(5)};
  c.invalidate();
  assert.equal(c.noticeList(rows(c)).some(n=>n.kind === 'open'), true);
});

test('komunikaty: próg otwarcia z YAML, wyłączanie źródeł w Ustawieniach i w YAML', () => {
  let c = card({notices:{open_minutes:1}});
  assert.match(c.noticeList(rows(c))[0].title, /Küchenfenster.*Badfenster|Badfenster.*Küchenfenster/);
  c = card({notices:false});
  assert.deepEqual(plain(c.noticeList(rows(c))), []);
  c = card();
  c.setPrefs(q=>{ q.ui.notice_open = false; q.ui.notice_done = false; });
  assert.deepEqual(plain(c.noticeList(rows(c))), []);
  // Ustawienia wygrywają z YAML
  c = card({notices:false});
  c.setPrefs(q=>{ q.ui.notice_done = true; });
  assert.deepEqual(plain(c.noticeList(rows(c)).map(n=>n.kind)), ['done']);
});

test('komunikaty: ukrycie końca programu trwa do następnej zmiany stanu', () => {
  const c = card();
  const done = c.noticeList(rows(c)).find(n=>n.kind === 'done');
  c.dismissNotice(done.key);
  assert.equal(c.noticeList(rows(c)).some(n=>n.kind === 'done'), false);
  c._hass.states['sensor.geschirrspuler_betriebszustand'] = {...c._hass.states['sensor.geschirrspuler_betriebszustand'], last_changed:ago(1)};
  assert.equal(c.noticeList(rows(c)).some(n=>n.kind === 'done'), true);
});

test('komunikaty: własne czujniki z Ustawień i z YAML (tekst), tylko gdy włączone', () => {
  const c = card({notices:{open:false, done:false, entities:[{entity:'input_boolean.post', text:'Post ist da'}]}});
  let list = c.noticeList(rows(c));
  assert.deepEqual(plain(list.map(n=>[n.kind,n.title])), [['own','Post ist da']]);
  assert.match(list[0].text, /1 godz/);
  c._hass.states['input_boolean.post'] = {...c._hass.states['input_boolean.post'], state:'off'};
  c.invalidate();
  assert.deepEqual(plain(c.noticeList(rows(c))), []);
  const d = card({notices:{open:false, done:false}});
  d.setPrefs(q=>{ q.ui.notice_entities = ['input_boolean.post']; });
  list = d.noticeList(rows(d));
  assert.equal(list[0].title, 'Post im Briefkasten');
  // wybór w Ustawieniach: włączniki i pomocnicy, bez czujników liczbowych
  const opts = d.pickOptions('ui','notice_entities');
  assert.ok(opts.multi);
  assert.ok(opts.options.some(([id])=>id === 'input_boolean.post'));
  assert.ok(!opts.options.some(([id])=>id === 'sensor.zahl'));
});

test('komunikaty HA: subskrypcja WebSocket, markdown jako tekst, × usuwa komunikat w HA', async () => {
  const c = card({notices:{open:false, done:false}});
  let listener, sent;
  const calls = [];
  c._hass.connection = {subscribeMessage:(cb,msg)=>{ listener = cb; sent = msg; return Promise.resolve(()=>{}); }};
  c._hass.callService = async (...a) => { calls.push(a); };
  c.subscribeNotices();
  assert.deepEqual(plain(sent), {type:'persistent_notification/subscribe'});
  listener({type:'current', notifications:{login:{notification_id:'login', title:'Login attempt failed', message:'Login attempt or request with invalid authentication from **192.168.1.5**. See [the log](/config/logs).', created_at:ago(3)}}});
  let list = c.noticeList(rows(c));
  assert.equal(list.length, 1);
  assert.equal(list[0].kind, 'ha');
  assert.equal(list[0].title, 'Login attempt failed');
  assert.equal(list[0].text, 'Login attempt or request with invalid authentication from 192.168.1.5. See the log.');
  assert.match(c.noticesHTML(list), /data-val="ha:login"/);
  c.dismissNotice('ha:login');
  await new Promise(r=>setTimeout(r,0));
  assert.deepEqual(plain(calls), [['persistent_notification','dismiss',{notification_id:'login'}]]);
  assert.equal(c.noticeList(rows(c)).length, 0);
  listener({type:'added', notifications:{n2:{notification_id:'n2', message:'New devices discovered', created_at:ago(1)}}});
  assert.equal(c.noticeList(rows(c))[0].title, 'Komunikat Home Assistanta');
  listener({type:'removed', notifications:{n2:{notification_id:'n2'}}});
  assert.equal(c.noticeList(rows(c)).length, 0);
  // ta sama sesja: bez ponownej subskrypcji
  listener = null;
  c.subscribeNotices();
  assert.equal(listener, null);
});

test('komunikaty: zapisane ustawienia przechodzą czyszczenie, kafelek w Ustawieniach', () => {
  const c = card();
  c.setPrefs(q=>{ q.ui.notice_entities = ['input_boolean.post','zly wpis']; q.ui.notice_seen = ['done:x@1']; q.ui.notice_ha = false; });
  const ui = c.uiPrefs();
  assert.equal(ui.notice_entities, undefined);
  assert.deepEqual(plain([...ui.notice_seen]), ['done:x@1']);
  assert.equal(ui.notice_ha, false);
  assert.equal(c.noticeOn('ha'), false);
});
