// #63: po odbiorze (od ustawionej godziny) najbliższy jest następny termin, a nie dzisiejszy
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const events = [{summary:'Bio', start:{date:'2099-06-05'}},{summary:'Papier', start:{date:'2099-06-12'}}];
const setup = (bins = {}, ui = {}, minute = 14 * 60) => {
  const hass = makeHass({entities:[{id:'calendar.bins', name:'Bins', state:'off'}]});
  hass.callApi = async () => events;
  const c = cardWith(hass, {bins:{calendar:'calendar.bins',...bins}});
  c.queue = () => {}; c.toast = () => {};
  c.dayKey = () => '2099-06-05';
  c.dayDiff = k => (Date.parse(k) - Date.parse('2099-06-05')) / 864e5;
  c.minuteOfDay = () => minute;
  c.uiPrefs = () => ui;
  return c;
};

test('default: today stays the next collection all day (unchanged behaviour)', async () => {
  const c = setup();
  await c.loadBinCalendar();
  assert.equal(c.binTodayUntil(), null);
  assert.deepEqual(c.binCollections().map(x=>x.k), ['2099-06-05','2099-06-12']);
});

test('YAML today_until: after that time the next date comes first', async () => {
  const c = setup({today_until:'12:00'}, {}, 12 * 60);
  await c.loadBinCalendar();
  assert.deepEqual(c.binCollections().map(x=>x.k), ['2099-06-12']);
  assert.equal(c.binCollections()[0].n, 7);
});

test('before the time today is still shown', async () => {
  const c = setup({today_until:'12:00'}, {}, 11 * 60 + 59);
  await c.loadBinCalendar();
  assert.equal(c.binCollections()[0].k, '2099-06-05');
});

test('Settings choice wins over YAML, "all" turns it off', async () => {
  const a = setup({today_until:'12:00'}, {bins_today_until:'all'});
  await a.loadBinCalendar();
  assert.equal(a.binCollections()[0].k, '2099-06-05');
  const b = setup({}, {bins_today_until:'09:00'}, 9 * 60 + 30);
  await b.loadBinCalendar();
  assert.equal(b.binTodayUntil(), 540);
  assert.equal(b.binCollections()[0].k, '2099-06-12');
});

test('invalid values are ignored', async () => {
  const c = setup({today_until:'noon'}, {bins_today_until:'25:00'});
  await c.loadBinCalendar();
  assert.equal(c.binTodayUntil(), null);
});

test('minuteOfDay uses the Home Assistant time zone', () => {
  const hass = makeHass({entities:[]});
  hass.config = {...(hass.config || {}), time_zone:'Europe/Berlin'};
  const c = cardWith(hass, {});
  // 2099-06-05 10:30 UTC = 12:30 in Berlin (summer time)
  assert.equal(c.minuteOfDay(Date.UTC(2099,5,5,10,30)), 12 * 60 + 30);
});
