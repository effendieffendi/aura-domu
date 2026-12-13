import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';

const label = (html, group) => html.match(new RegExp(`data-card="${group}"><span class="label">(?:<svg[\\s\\S]*?</svg>)?([^<]*)</span>`))?.[1];
const thermostat = {id:'climate.living_room', domain:'climate', state:'heat', attrs:{current_temperature:21, temperature:22}};

test('Home climate card is named like the tab it opens, also with an own tab name', () => {
  const card = cardWith({language:'en'}, {overview:['climate']});
  card.mainClimate = () => thermostat;
  assert.equal(label(card.overview([thermostat], []), 'climate'), card.tabLabel('climate'));
  assert.notEqual(card.tabLabel('climate'), 'Climate');

  const own = cardWith({language:'en'}, {overview:['climate']});
  own.mainClimate = () => thermostat;
  own.uiPrefs = () => ({tab_names:{climate:'Comfy'}});
  assert.equal(label(own.overview([thermostat], []), 'climate'), 'Comfy');

  // Climate tab hidden, Heating shown: the card opens Heating and carries its name
  const heat = cardWith({language:'en'}, {overview:['climate']});
  heat.mainClimate = () => thermostat;
  heat.tabVisible = key => key === 'heating';
  assert.equal(heat.cardTab('climate'), 'heating');
  assert.equal(label(heat.overview([thermostat], []), 'climate'), heat.tabLabel('heating'));
});

test('Home card names stay the same where tab and card already matched', () => {
  for (const lang of ['pl', 'en', 'de']) {
    const card = cardWith({language:lang}, {});
    for (const g of ['energy', 'security', 'covers', 'bins', 'calendar']) assert.equal(card.cardLabel(g), card.tabLabel(g), `${lang} ${g}`);
  }
  const pl = cardWith({language:'pl'}, {});
  assert.equal(pl.cardLabel('lights'), 'Światła');
  assert.equal(pl.cardLabel('climate'), 'Domowy komfort');
});

test('numbers without a unit use the local decimal separator, digits unchanged', () => {
  const row = state => ({id:'sensor.heat_pump_cop', domain:'sensor', state, attrs:{}});
  const pl = cardWith({language:'pl'}, {}), de = cardWith({language:'de'}, {}), en = cardWith({language:'en'}, {});
  assert.equal(pl.stateText(row('4.45')), '4,45');
  assert.equal(de.stateText(row('4.45')), '4,45');
  assert.equal(de.stateText(row('-0.5')), '-0,5');
  assert.equal(en.stateText(row('4.45')), '4.45');
  // integers, versions, IPs and words stay as they are
  assert.equal(de.stateText(row('12')), '12');
  assert.equal(de.stateText(row('1.2.3')), '1.2.3');
  assert.equal(de.stateText(row('192.168.1.5')), '192.168.1.5');
  // with a unit the existing formatting stays
  assert.equal(de.stateText({...row('4.45'), attrs:{unit_of_measurement:'kW'}}), '4,5 kW');
});

test('Energy tab drops a trailing "Energy" word from device names in every language', () => {
  const card = cardWith({language:'pl'}, {});
  const name = n => card.energyName({id:'sensor.x', domain:'sensor', state:'1', attrs:{}, name:n});
  assert.equal(name('Pralka Energia'), 'Pralka');
  assert.equal(name('Zmywarka energia'), 'Zmywarka');
  assert.equal(name('Washer Energy'), 'Washer');
  assert.equal(name('Waschmaschine Energie'), 'Waschmaschine');
  assert.equal(name('Tvättmaskin energi'), 'Tvättmaskin');
  assert.equal(name('Lave-linge Énergie'), 'Lave-linge');
  assert.equal(name('Πλυντήριο Ενέργεια'), 'Πλυντήριο');
  assert.equal(name('Стиральная машина Энергия'), 'Стиральная машина');
  assert.equal(name('Dryer - energy'), 'Dryer');
  // unchanged: no suffix, the word inside a name, a name that is only the word, own names
  assert.equal(name('Pralka'), 'Pralka');
  assert.equal(name('Energy meter'), 'Energy meter');
  assert.equal(name('Bioenergia'), 'Bioenergia');
  assert.equal(name('Energia'), 'Energia');
  assert.equal(card.energyName({id:'sensor.x', domain:'sensor', state:'1', attrs:{}, name:'Pralka Energia', alias:'Pralka Energia'}), 'Pralka Energia');
});

test('Energy tab device tiles use the shortened name, HA Energy display names stay', () => {
  const card = cardWith({language:'en'}, {});
  const rows = {'sensor.washer_energy':{id:'sensor.washer_energy', domain:'sensor', state:'1.2', attrs:{unit_of_measurement:'kWh'}, name:'Washer Energy'},
    'sensor.dish_energy':{id:'sensor.dish_energy', domain:'sensor', state:'0.4', attrs:{unit_of_measurement:'kWh'}, name:'Dishwasher Energy'}};
  card.row = id => rows[id];
  card.energyPrefs = {energy_sources:[], device_consumption:[{stat_consumption:'sensor.washer_energy'}, {stat_consumption:'sensor.dish_energy', name:'Dishwasher Energy'}]};
  const html = card.energyDeviceTiles({'sensor.washer_energy':1.2, 'sensor.dish_energy':0.4});
  assert.match(html, /entity-name">Washer</);
  assert.match(html, /entity-name">Dishwasher Energy</);
});
