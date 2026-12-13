// #84: while a cover moves it reports its position many times a second; every report redrew the tile and replaced
// its buttons, so pointerdown and pointerup landed on two different buttons and Stop / the other direction got lost
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const box = name => {
  const kids = new Set();
  return {name, writes:0, html:'', kids,
    set innerHTML(v) { this.writes++; this.html = v; kids.forEach(k=>{ k.connected = false; }); kids.clear(); },
    get innerHTML() { return this.html; },
    contains: el => kids.has(el), querySelectorAll: () => []};
};
const button = parent => { const b = {connected:true, get isConnected() { return this.connected; }, closest: () => b}; parent.kids.add(b); return b; };
const setup = () => {
  const card = cardWith(makeHass({}));
  const tiles = box('#covers-body'), other = box('#connection');
  card.signatures = {};
  card.shadowRoot = {activeElement:null};
  card.$ = sel => sel === '#covers-body' ? tiles : other;
  let queued = 0; card.queue = () => { queued++; };
  return {card, tiles, other, queued: () => queued};
};

test('#84: a pressed button stays the same element while new states arrive, the rest still updates', () => {
  const {card, tiles, other} = setup();
  card.setHTML('#covers-body','<b>60%</b>');
  const stop = button(tiles);
  card.pressStart({isPrimary:true, pointerId:1, target:stop});
  for (let pos = 59; pos > 50; pos--) card.setHTML('#covers-body',`<b>${pos}%</b>`);
  assert.equal(tiles.writes, 1, 'the tile under the finger is not redrawn');
  assert.equal(stop.isConnected, true);
  card.setHTML('#connection','online');
  assert.equal(other.writes, 1, 'other parts of the page still update');
});

test('#84: after release the held back state is drawn (after the click, not before)', async () => {
  const {card, tiles, queued} = setup();
  card.setHTML('#covers-body','<b>60%</b>');
  card.pressStart({isPrimary:true, pointerId:7, target:button(tiles)});
  card.setHTML('#covers-body','<b>55%</b>');
  card.pressEnd({pointerId:3});
  assert.ok(card.pressed, 'another finger lifting does not end the press');
  card.pressEnd({pointerId:7});
  assert.equal(card.pressed, null);
  assert.equal(queued(), 0, 'not synchronously: the click event comes right after pointerup');
  await new Promise(r=>setTimeout(r,5));
  assert.equal(queued(), 1);
  card.setHTML('#covers-body','<b>55%</b>');
  assert.equal(tiles.html, '<b>55%</b>');
});

test('#84: presses outside buttons, secondary pointers and very long presses do not hold anything back', () => {
  const {card, tiles} = setup();
  card.setHTML('#covers-body','<b>60%</b>');
  card.pressStart({isPrimary:true, pointerId:1, target:{closest:()=>null}});
  card.setHTML('#covers-body','<b>59%</b>');
  assert.equal(tiles.writes, 2);
  card.pressStart({isPrimary:false, pointerId:2, target:button(tiles)});
  card.setHTML('#covers-body','<b>58%</b>');
  assert.equal(tiles.writes, 3);
  card.pressStart({isPrimary:true, pointerId:1, target:button(tiles)});
  card.pressed.at -= 11000;
  card.setHTML('#covers-body','<b>57%</b>');
  assert.equal(tiles.writes, 4, 'after 10 s the press no longer blocks updates');
});
