// kosze z kilku kalendarzy: np. gmina z osobnym kalendarzem dla każdego koloru kosza
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
const events = {
  'calendar.green_bin':[{summary:'Bin collection', start:{date:'2099-06-06'}}],
  'calendar.blue_bin':[{summary:'Bin collection', start:{date:'2099-06-06'}},{summary:'Bin collection', start:{date:'2099-06-20'}}],
  'calendar.black_bin':[{summary:'Black bin', start:{date:'2099-06-13'}}],
};
const setup = (calendars) => {
  const hass = makeHass({entities:[
    {id:'calendar.green_bin', name:'Green bin', state:'off'}, {id:'calendar.blue_bin', name:'Blue bin', state:'off'},
    {id:'calendar.black_bin', name:'Black bin', state:'off'}, {id:'calendar.family', name:'Family', state:'off'},
  ]});
  const calls = [];
  hass.callApi = async (method, path) => { const id = path.split('?')[0].replace('calendars/',''); calls.push(id); if (!events[id]) throw new Error('x'); return events[id]; };
  const c = cardWith(hass, {bins:{calendar:calendars}});
  c.queue = () => {}; c.toast = () => {};
  c.dayKey = () => '2099-06-05';
  c.dayDiff = k => (Date.parse(k) - Date.parse('2099-06-05')) / 864e5;
  return {c, calls};
};

test('several bin calendars are read together; generic entries take the calendar name', async () => {
  const {c, calls} = setup(['calendar.green_bin','calendar.blue_bin','calendar.black_bin']);
  assert.deepEqual(plain(c.binSource().calendars), ['calendar.green_bin','calendar.blue_bin','calendar.black_bin']);
  assert.equal(c.binSource().calendar, 'calendar.green_bin');
  await c.loadBinCalendar();
  assert.deepEqual(calls.sort(), ['calendar.black_bin','calendar.blue_bin','calendar.green_bin']);
  const list = c.binCollections();
  assert.deepEqual(list.map(d=>d.k), ['2099-06-06','2099-06-13','2099-06-20']);
  assert.equal(list[0].bins.length, 2, 'two bins on the same day stay separate');
  assert.ok(c.calIds().every(x=>!x.entity.endsWith('_bin')), 'bin calendars are not repeated in the Calendar tab');
  assert.deepEqual(plain(c.calIds().map(x=>x.entity)), ['calendar.family']);
});

test('one calendar as before: string config still works, summary is kept', async () => {
  const {c, calls} = setup('calendar.blue_bin');
  assert.deepEqual(plain(c.binSource().calendars), ['calendar.blue_bin']);
  await c.loadBinCalendar();
  assert.deepEqual(calls, ['calendar.blue_bin']);
  const list = c.binCollections();
  assert.equal(list.length, 2);
  assert.equal(list[0].bins[0].adj, 'Bin collection');
});

test('one calendar that fails does not hide the others', async () => {
  const {c} = setup(['calendar.green_bin','calendar.family']);
  await c.loadBinCalendar();
  assert.equal(c.binCollections().length, 1);
});
