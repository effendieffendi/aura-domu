// #23 i uwaga z grupy HA UK: chip słabych baterii na ekranie głównym można stuknąć (lista), wyciszyć pojedyncze baterie
// albo ukryć cały chip; Ochrona nadal pokazuje wszystkie słabe baterie i daje dostęp do tego samego okna
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const pct = (id, state) => ({id, name:id, state:String(state), attrs:{device_class:'battery', unit_of_measurement:'%'}});
const plain = v => JSON.parse(JSON.stringify(v));

function setup() {
  const c = cardWith(makeHass({entities:[pct('sensor.trv_battery', 8), pct('sensor.leak_battery', 12), pct('sensor.ok_battery', 90)]}), {});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {};
  // okno dialogowe bez prawdziwego DOM: renderEditor potrzebuje tylko, żeby istniało
  const $ = c.$.bind(c); c.$ = sel => sel === '.aura-dialog' ? {} : $(sel);
  const chip = () => { c.overview(c.getModel().rows, c.getModel().rooms); return plain(c.snapshot.chips.find(([g]) => g === 'bolt') || null); };
  return {c, html, chip};
}

test('chip baterii jest przyciskiem, który otwiera listę słabych baterii', () => {
  const {c, html, chip} = setup();
  assert.deepEqual(chip(), ['bolt', '2 słabe baterie', 'battery-list']);
  c.editing = {type:'batteries'};
  c.renderEditor();
  assert.match(html['.aura-dialog'], /Słabe baterie/);
  assert.match(html['.aura-dialog'], /sensor\.trv_battery.*8%/s);
  assert.match(html['.aura-dialog'], /data-act="ed-batmute" data-val="sensor\.leak_battery" aria-pressed="false"/);
  assert.doesNotMatch(html['.aura-dialog'], /sensor\.ok_battery/);
});

test('wyciszona bateria nie liczy się do chipa; po wyciszeniu wszystkich chip znika', () => {
  const {c, chip} = setup();
  c.editing = {type:'batteries'};
  c.editorAction('ed-batmute', 'sensor.trv_battery');
  assert.equal(c.prefs().entities['sensor.trv_battery'].batmute, true);
  assert.deepEqual(chip(), ['bolt', '1 słaba bateria', 'battery-list']);
  c.editorAction('ed-batmute', 'sensor.leak_battery');
  assert.equal(chip(), null);
  // lista w oknie i lista w Ochronie dalej pokazują wyciszone baterie
  assert.equal(c.lowBatteries(c.getModel().rows).length, 2);
  c.editorAction('ed-batmute', 'sensor.trv_battery');
  assert.equal(c.prefs().entities['sensor.trv_battery'], undefined);
});

test('chip można ukryć całkiem i przywrócić; stan domu też nie wspomina wtedy o bateriach', () => {
  const {c, chip, html} = setup();
  c.editing = {type:'batteries'};
  c.editorAction('ed-batchip');
  assert.equal(c.uiPrefs().battery_chip, 'off');
  assert.equal(chip(), null);
  assert.doesNotMatch(c.snapshot.brief, /bateri/);
  c.renderEditor();
  assert.match(html['.aura-dialog'], /data-act="ed-batchip" data-val="" aria-pressed="false"/);
  c.editorAction('ed-batchip');
  assert.equal(c.uiPrefs().battery_chip, undefined);
  assert.ok(chip());
});

test('Ochrona: przycisk „Ekran główny” przy bateriach otwiera to samo okno', () => {
  const {c, html} = setup();
  c.config = {security_page:{batteries:['sensor.trv_battery','sensor.ok_battery']}}; c.invalidate();
  c.renderSecurity();
  assert.match(Object.values(html).join(''), /data-act="battery-list"[^>]*>Ekran główny/);
});

test('baterie: tryb „Zawsze” pokazuje chip bez słabych, „Pokaż wszystkie” sortuje od najniższej, próg działa bez YAML i komunikat na Domu', () => {
  const c = cardWith(makeHass({entities:[
    pct('sensor.trv_battery', 28),
    pct('sensor.ok_battery', 85),
    pct('sensor.low_sensor', 14),
    pct('sensor.magazyn_soc', 5),
  ]}), {energy_page:{battery_soc:'sensor.magazyn_soc'}});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {};
  const $ = c.$.bind(c); c.$ = sel => sel === '.aura-dialog' ? {} : $(sel);

  // magazyn energii domu nie wpada do baterii urządzeń
  assert.deepEqual(plain(c.allBatteries(c.getModel().rows).map(r=>r.id)), ['sensor.low_sensor','sensor.trv_battery','sensor.ok_battery']);

  // domyślnie komunikat baterii wyłączony; po włączeniu i regulacji progu (np. 15%) ostrzega na pasku Komunikaty
  assert.equal(c.noticeOn('battery'), false);
  c.setPrefs(q=>{ q.ui.notice_battery = true; q.ui.battery_low = 15; });
  assert.equal(c.batteryLow(), 15);
  let notes = c.noticeList(c.getModel().rows);
  assert.equal(notes.filter(n=>n.kind === 'battery').length, 1);
  assert.match(c.noticesHTML(notes), /data-kind="battery"[\s\S]*data-act="battery-list"[\s\S]*data-act="notice-off"/);
  c.dismissNotice(notes.find(n=>n.kind === 'battery').key);
  assert.equal(c.noticeList(c.getModel().rows).some(n=>n.kind === 'battery'), false);

  // tryb stałego chipa „Zawsze (wszystkie)” pokazuje najniższy % nawet bez słabych baterii (po podniesieniu progu na 10%)
  c.editing = {type:'batteries'};
  c.editorAction('ed-batlow', '10');
  c.editorAction('ed-batchip', 'all');
  assert.equal(c.batteryLow(), 10);
  c.overview(c.getModel().rows, c.getModel().rooms);
  assert.deepEqual(plain(c.snapshot.chips.find(([g]) => g === 'battery')), ['battery', 'Baterie · 14%', 'battery-list']);

  // „Pokaż wszystkie” w oknie baterii wyświetla pełną posortowaną listę
  c.renderEditor();
  const lowIdx = html['.aura-dialog'].indexOf('sensor.low_sensor');
  const trvIdx = html['.aura-dialog'].indexOf('sensor.trv_battery');
  const okIdx = html['.aura-dialog'].indexOf('sensor.ok_battery');
  assert.ok(lowIdx > 0 && trvIdx > lowIdx && okIdx > trvIdx);
});
