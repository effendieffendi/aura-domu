// #67: sekcje Ochrony przewijają się pod nagłówek; chip „N bez odczytu” jest przyciskiem i prowadzi do czujników
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {cardWith} from './harness.mjs';
const source = fs.readFileSync(new URL('../src/aura-domu.js', import.meta.url), 'utf8');
import {makeHass} from './fixtures.mjs';

test('security sections keep a scroll margin under the header', () => {
  assert.ok(source.includes('#security [data-sec]{scroll-margin-block-start:calc(var(--header-height,0px) + 80px)}'));
});

test('the "without a reading" chip is a jump button and remembers the sensors', () => {
  const c = cardWith(makeHass({language:'en', entities:[
    {id:'binary_sensor.hall_motion', name:'Hall motion', state:'off', attrs:{device_class:'motion'}},
    {id:'binary_sensor.ding', name:'Ding', state:'unavailable', attrs:{device_class:'occupancy'}}]}),
    {security_page:{motion:['binary_sensor.hall_motion','binary_sensor.ding']}});
  const html = {};
  c.setHTML = (k,v) => { html[k] = v; };
  c.secHero = () => 'large';
  c.$ = () => ({});
  c.renderSecurity();
  const all = Object.values(html).join('');
  assert.ok(all.includes('data-act="sec-jump" data-val="offline"'), 'chip is a jump button');
  assert.match(all, /1 without a reading<\/button>/);
  assert.deepEqual(JSON.parse(JSON.stringify(c.secOffline)), ['binary_sensor.ding']);
});
