// #44: Home weather chip showed raw states like "snowy-rainy".
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

test('weather state text uses the weather condition names for all conditions', () => {
  for (const cond of ['snowy-rainy','hail','lightning','lightning-rainy','windy-variant','exceptional']) {
    const c = cardWith(makeHass({language:'en', entities:[{id:'weather.home', name:'Home', state:cond, attrs:{temperature:2}}]}), {});
    const withTemp = c.stateText(c.row('weather.home'));
    assert.doesNotMatch(withTemp, new RegExp(cond), withTemp);
    assert.match(withTemp, /^2/);
    const c2 = cardWith(makeHass({language:'en', entities:[{id:'weather.home', name:'Home', state:cond, attrs:{}}]}), {});
    assert.doesNotMatch(c2.stateText(c2.row('weather.home')), new RegExp(cond));
  }
});
