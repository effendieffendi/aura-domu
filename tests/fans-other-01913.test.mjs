// Graham: wentylator jako przełącznik nie trafia do „Światła”; kategoria „Inne” nie chowa urządzenia z pokoju
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const render = (prefs) => {
  const hass = makeHass({areas:[{id:'den',name:'Den'}],entities:[
    {id:'light.lamp',state:'off',area:'den'},{id:'switch.maxi_fan',state:'off',area:'den'},{id:'switch.kettle',state:'off',area:'den'}]});
  const c = cardWith(hass,{});
  const base = c.prefs.bind(c);
  c.prefs = () => { const p = base(); return {...p,entities:{...p.entities,...prefs}}; };
  c.prefsCache = null;
  const html = {};
  c.setHTML = (k,v) => { html[k] = v; };
  c.ui.area = 'den'; c.navigate = () => {};
  c.renderRoom(c.getModel().rooms);
  return html['#room-body'] || '';
};

test('fan switch goes to Fans, Other stays visible in the room', () => {
  const body = render({'switch.maxi_fan':{kind:'fan'},'switch.kettle':{kind:'other'}});
  const lights = body.split('Wentylatory')[0];
  assert.match(body, /Wentylatory/);
  assert.doesNotMatch(lights, /maxi_fan/);
  assert.match(body.split('Wentylatory')[1], /maxi_fan/);
  assert.match(body, /Inne[\s\S]*switch\.kettle/);
});
