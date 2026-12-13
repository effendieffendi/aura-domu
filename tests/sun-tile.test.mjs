// Weather tab, Sun tile: the next event once as the big time, the other one once below, each with its day
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const card = cardWith(makeHass(),{language:'en'});
const row = (k,v) => `<div><span>${k}</span><b>${v}</b></div>`;
const at = (days,h,m) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(h,m,0,0); return d.toISOString(); };
const count = (html,word) => html.split(word).length - 1;

test('after sunset: sunrise is the big time, both marked tomorrow, each shown once', () => {
  const sun = {state:'below_horizon',attrs:{next_rising:at(1,8,25),next_setting:at(1,16,21)}};
  const html = card.sunTile(sun,true,row);
  assert.match(html,/class="big-value">[^<]*8:25/);
  assert.equal(count(html,'Sunrise'),1);
  assert.equal(count(html,'Sunset'),1);
  assert.equal(count(html,'tomorrow'),2);
});

test('by day: sunset today is the big time, next sunrise tomorrow below', () => {
  const sun = {state:'above_horizon',attrs:{next_rising:at(1,8,25),next_setting:at(0,16,22)}};
  const html = card.sunTile(sun,false,row);
  assert.match(html,/class="big-value">[^<]*4:22|class="big-value">[^<]*16:22/);
  assert.match(html,/Sunset today/);
  assert.match(html,/Sunrise<\/span><b>tomorrow /);
});

test('without sun.sun the tile shows a dash and no rows', () => {
  const html = card.sunTile(null,false,row);
  assert.match(html,/class="big-value">—</);
  assert.doesNotMatch(html,/device-rows/);
});
