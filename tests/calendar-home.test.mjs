// karta „Kalendarz” na Domu: najbliższe wydarzenia, domyślnie wyłączona, bez wydarzeń się nie pokazuje
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const flush = () => new Promise(r => setTimeout(r, 0));
const iso = ms => new Date(ms).toISOString();
const dayIso = ms => new Date(ms).toISOString().slice(0, 10);
function setup(events = {}, cals = [['calendar.family','Family'],['calendar.work','Work']]) {
  const h = makeHass({language:'en', entities:cals.map(([id,name]) => ({id, name, state:'off', attrs:{}}))});
  h.config = {...(h.config || {}), time_zone:'UTC'};
  h.callApi = async (_m, url) => events[url.split('?')[0].replace('calendars/','')] || [];
  const c = cardWith(h, {});
  c.queue = () => {};
  return c;
}
const soon = Date.now() + 2 * 3600e3, tomorrow = Date.now() + 26 * 3600e3;
const ev = (summary, t, len = 3600e3) => ({summary, start:{dateTime:iso(t)}, end:{dateTime:iso(t + len)}});
const allDay = (summary, t) => ({summary, start:{date:dayIso(t)}, end:{date:dayIso(t + 864e5)}});

test('the Calendar card is off by default and can be switched on and moved like the other cards', () => {
  const c = setup();
  const cal = c.homeCards().find(x => x.key === 'calendar');
  assert.equal(cal.on, false);
  c.editCards('card-toggle', 'calendar');
  assert.equal(c.homeCards().find(x => x.key === 'calendar').on, true);
  const before = c.homeCards().findIndex(x => x.key === 'calendar');
  c.editCards('card-up', 'calendar');
  assert.equal(c.homeCards().findIndex(x => x.key === 'calendar'), before - 1);
});

test('the card lists the next events from all chosen calendars with time, all day and colour', async () => {
  const c = setup({'calendar.family':[ev('Dentist', soon), allDay('School trip', tomorrow)], 'calendar.work':[ev('Team call', tomorrow)]});
  c.calendarHomeCard(); await flush();
  const html = c.calendarHomeCard();
  assert.match(html, /data-card="calendar"/);
  assert.match(html, /Dentist/);
  assert.match(html, /(Today|Tomorrow) · \d/);
  assert.match(html, /Family/);
  assert.match(html, /School trip/);
  assert.match(html, /Team call/);
  assert.match(html, /class="cal-dot" style="--c:#/);
  assert.ok(html.indexOf('Dentist') < html.indexOf('School trip'));
});

test('no events or no calendars: the card stays hidden', async () => {
  const c = setup({});
  c.calendarHomeCard(); await flush();
  assert.equal(c.calendarHomeCard(), '');
  const none = setup({}, []);
  assert.equal(none.calendarHomeCard(), '');
});

