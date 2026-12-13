// #34: opcjonalne potwierdzenie przed przełączeniem (drugie stuknięcie w ciągu 5 s)
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const setup = (config = {}) => {
  const c = cardWith(makeHass({entities:[{id:'light.hall',state:'off'},{id:'switch.heater',state:'on'}]}),config);
  const calls = [], toasts = [];
  c.call = async (...a) => { calls.push(a[2]); };
  c.toast = t => toasts.push(t);
  c.queue = () => {};
  return {c, calls, toasts};
};

test('without the option a tap switches at once', async () => {
  const {c, calls} = setup();
  await c.toggle('light.hall');
  assert.deepEqual(calls, ['turn_on']);
});

test('confirm_toggles: true needs a second tap', async () => {
  const {c, calls, toasts} = setup({confirm_toggles:true});
  await c.toggle('light.hall');
  assert.deepEqual(calls, []);
  assert.equal(toasts.length, 1);
  await c.toggle('light.hall');
  assert.deepEqual(calls, ['turn_on']);
  clearTimeout(c.lockArmTimer);
});

test('a list asks only for listed entities; a tap on another device resets', async () => {
  const {c, calls} = setup({confirm_toggles:['switch.heater']});
  await c.toggle('light.hall');
  assert.deepEqual(calls, ['turn_on']);
  await c.toggle('switch.heater');
  assert.deepEqual(calls, ['turn_on']);
  await c.toggle('switch.heater');
  assert.deepEqual(calls, ['turn_on','turn_off']);
  clearTimeout(c.lockArmTimer);
});

test('per-device setting from the card works and is kept in prefs', async () => {
  const {c, calls} = setup();
  c.prefs = () => ({entities:{'light.hall':{confirm:true}}});
  await c.toggle('light.hall');
  assert.deepEqual(calls, []);
  await c.toggle('light.hall');
  assert.deepEqual(calls, ['turn_on']);
  clearTimeout(c.lockArmTimer);
});
