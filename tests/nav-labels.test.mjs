import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';

test('górny pasek: napis w masce wraca po przewinięciu, bez zmiany układu', () => {
  const {AuraDomu,run} = loadCard();
  run(`globalThis.IntersectionObserver = class {
    constructor(callback, options) { Object.assign(this,{callback,options}); }
    observe(target) { this.target = target; }
    disconnect() { this.closed = true; }
  }`);
  const card = new AuraDomu(), attrs = new Map();
  const label = {parentElement:{toggleAttribute:(key,value)=>attrs.set(key,value)}};
  const nav = {querySelectorAll:()=>[label]};
  card.$ = () => nav;
  card.observeNavLabels();
  const observer = card.navLabels;
  assert.equal(observer.options.root,nav);
  assert.equal(observer.options.rootMargin,'0px -10px');
  assert.equal(observer.options.threshold,1);
  const clipped = (ratio,width=45) => {
    observer.callback([{target:observer.target,rootBounds:{width:785},
      boundingClientRect:{width},intersectionRatio:ratio}]);
    return attrs.get('data-clipped');
  };
  assert.equal(clipped(.78),true);
  assert.equal(clipped(1),false);
  assert.equal(clipped(.8,900),false);
  card.observeNavLabels();
  assert.equal(observer.closed,true);
});
