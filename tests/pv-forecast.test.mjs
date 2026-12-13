import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const kwh = (id, state, platform, tkey, unit = 'kWh') => ({id, state, platform, tkey, attrs:{unit_of_measurement:unit, device_class:unit.endsWith('W') ? 'power' : 'energy'}});
const energyHTML = card => {
  const set = new Map();
  card.setHTML = (selector, html) => set.set(selector, html);
  card.$ = () => ({});
  card.renderEnergy(card.getModel().rows);
  return [...set.values()].join('');
};
const tile = html => html.match(/<article class="tile pv-forecast">.*?<\/article>/s)?.[0] || '';

test('Forecast.Solar: two roof planes are added up, tile shows today, rest of the day and tomorrow', () => {
  const hass = makeHass({language:'en', entities:[
    kwh('sensor.energy_production_today','8.2','forecast_solar','energy_production_today'),
    kwh('sensor.energy_production_today_2','4.1','forecast_solar','energy_production_today'),
    kwh('sensor.energy_production_today_remaining','3','forecast_solar','energy_production_today_remaining'),
    kwh('sensor.energy_production_today_remaining_2','1.5','forecast_solar','energy_production_today_remaining'),
    kwh('sensor.energy_production_tomorrow','10','forecast_solar','energy_production_tomorrow'),
    kwh('sensor.energy_production_tomorrow_2','6000','forecast_solar','energy_production_tomorrow','Wh'),
    kwh('sensor.power_production_now','1200','forecast_solar','power_production_now','W'),
    kwh('sensor.power_production_now_2','800','forecast_solar','power_production_now','W'),
  ]});
  const card = cardWith(hass, {});
  const f = card.pvForecast();
  assert.equal(f.source, 'forecast_solar');
  assert.equal(f.ids.today.length, 2);
  assert.equal(card.tabAvailable('energy'), true);
  const html = tile(energyHTML(card));
  assert.match(html, /Solar forecast today/);
  assert.match(html, /12\.3 kWh/);
  assert.match(html, /Rest of today<\/span><b>4\.5 kWh/);
  assert.match(html, /Tomorrow<\/span><b>16 kWh/);
  assert.match(html, /Power now \(forecast\)<\/span><b>2 kW/);
  assert.doesNotMatch(html, /pv-bar/);
});

test('Solcast: found by translation key or entity id, day after tomorrow, no summing of duplicates', () => {
  const hass = makeHass({language:'de', entities:[
    kwh('sensor.solcast_pv_forecast_forecast_today','21.4','solcast_solar','total_kwh_forecast_today'),
    kwh('sensor.solcast_pv_forecast_forecast_remaining_today','9.6','solcast_solar',null),
    kwh('sensor.solcast_pv_forecast_forecast_tomorrow','18','solcast_solar','total_kwh_forecast_tomorrow'),
    kwh('sensor.solcast_pv_forecast_forecast_day_3','7.25','solcast_solar',null),
    kwh('sensor.solcast_pv_forecast_forecast_next_hour','2400','solcast_solar','forecast_next_hour','Wh'),
  ]});
  const card = cardWith(hass, {});
  const f = card.pvForecast();
  assert.equal(f.source, 'solcast_solar');
  assert.deepEqual([...f.ids.day_3], ['sensor.solcast_pv_forecast_forecast_day_3']);
  const html = tile(energyHTML(card));
  assert.match(html, /PV-Prognose heute/);
  assert.match(html, /Rest des Tages/);
  assert.match(html, /Übermorgen<\/span><b>7,3 kWh/);
  assert.match(html, /Nächste Stunde<\/span><b>2,4 kWh/);
});

test('Open-Meteo Solar Forecast is detected; foreign sensors with the same name are not', () => {
  const om = makeHass({language:'en', entities:[
    kwh('sensor.energy_production_today','5','open_meteo_solar_forecast','energy_production_today'),
    kwh('sensor.energy_production_d2','6','open_meteo_solar_forecast','energy_production_d2'),
  ]});
  const f = cardWith(om, {}).pvForecast();
  assert.equal(f.source, 'open_meteo_solar_forecast');
  assert.deepEqual([...f.ids.day_3], ['sensor.energy_production_d2']);
  const other = makeHass({language:'en', entities:[kwh('sensor.energy_production_today','5','template',null), kwh('sensor.pv_today','5','sma',null)]});
  const card = cardWith(other, {});
  assert.equal(card.pvForecast(), null);
  assert.equal(tile(energyHTML(card)), '');
  assert.equal(card.pvForecastSettings(), '');
});

test('YAML energy_page.forecast picks own sensors, false hides the tile, Settings switch hides it per user', () => {
  const hass = makeHass({language:'en', entities:[
    kwh('sensor.my_pv_today','9','template',null),
    kwh('sensor.my_pv_tomorrow','11','template',null),
    kwh('sensor.energy_production_today','5','forecast_solar','energy_production_today'),
  ]});
  const card = cardWith(hass, {energy_page:{forecast:{today:'sensor.my_pv_today', tomorrow:'sensor.my_pv_tomorrow', next_hour:'sensor.missing'}}});
  const f = card.pvForecast();
  assert.equal(f.source, 'yaml');
  assert.deepEqual([...f.ids.today], ['sensor.my_pv_today']);
  assert.equal(f.ids.next_hour, undefined);
  assert.match(tile(energyHTML(card)), /9 kWh.*Tomorrow<\/span><b>11 kWh/s);
  assert.match(card.pvForecastSettings(), /Sensors from energy_page\.forecast/);

  const off = cardWith(hass, {energy_page:{forecast:false}});
  assert.equal(off.pvForecast(), null);
  assert.equal(off.pvForecastSettings(), '');

  const user = cardWith(hass, {});
  assert.match(user.pvForecastSettings(), /From the Forecast\.Solar integration.*aria-pressed="true"/s);
  user.setPrefs(p => { p.energy.forecast = false; });
  assert.equal(user.pvForecast(), null);
  assert.equal(tile(energyHTML(user)), '');
  assert.match(user.pvForecastSettings(), /aria-pressed="false"/);
});

test('actual production from the HA Energy panel fills a bar and "so far"; missing readings show a dash', () => {
  const hass = makeHass({language:'en', entities:[
    kwh('sensor.energy_production_today','10','forecast_solar','energy_production_today'),
    {id:'sensor.energy_production_tomorrow', state:'unavailable', platform:'forecast_solar', tkey:'energy_production_tomorrow', attrs:{unit_of_measurement:'kWh'}},
  ]});
  const card = cardWith(hass, {});
  card.energySources = () => ({grid:[], solar:[{stat:'sensor.pv_total', power:{rate:'sensor.pv_power'}}], battery:[], home:null});
  card.energyToday = () => ({solar:4});
  card.energyNow = () => ({solar:2500});
  const html = card.pvForecastTile();
  assert.match(html, /class="pv-bar"[^>]*aria-label="40% of today’s forecast"><i style="width:40\.0%"/);
  assert.match(html, /From the panels so far<\/span><b>4 kWh/);
  assert.match(html, /Power now<\/span><b>2\.5 kW/);
  assert.match(html, /Tomorrow<\/span><b>—/);
});
