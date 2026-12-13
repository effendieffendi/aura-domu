import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const weather = {id:'weather.home',state:'sunny',attrs:{temperature:12}};
const card = (entities, config = {}, {language = 'en', lat = 52.52, lon = 13.41} = {}) => {
  const hass = makeHass({entities:[weather,...entities]});
  hass.config = {...hass.config, latitude:lat, longitude:lon};
  const c = cardWith(hass,{language,...config});
  c.renderWeather = () => {};
  return c;
};
const text = html => html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');

test('without pollen data the Weather tab shows no pollen block and makes no request', () => {
  let calls = 0;
  const c = card([{id:'sensor.outside_temperature',state:'4',attrs:{unit_of_measurement:'°C',device_class:'temperature'}},{id:'sensor.pm10',state:'20',attrs:{friendly_name:'Pył PM10'},platform:'gios'}]);
  c._fetch = async () => { calls++; return {ok:false}; };
  assert.equal(c.pollenBlock(),'');
  assert.equal(calls,0);
});

test('DWD Pollenflug: 0–3 scale, tomorrow from attributes, only types that fly today', () => {
  const dwd = (name,state,tomorrow) => ({id:`sensor.pollenflug_${name}_124`,state,attrs:{friendly_name:`Pollenflug ${name} 124`,state_tomorrow:tomorrow,icon:'mdi:flower-pollen'},platform:'dwd_pollenflug'});
  const c = card([dwd('birke','2.5',3),dwd('graeser','0',0),dwd('hasel','0.5',1),dwd('erle','1',1)]);
  const t = text(c.pollenBlock());
  assert.match(t,/Pollen/);
  assert.match(t,/Today High/);
  assert.match(t,/Most: Birch · DWD/);
  assert.match(t,/Birch High · tomorrow: high/);
  assert.match(t,/Alder Low · tomorrow: low/);
  assert.match(t,/Hazel Very low · tomorrow: low/);
  assert.doesNotMatch(t,/Grass/);
  // the strongest type comes first
  assert.ok(t.indexOf('Birch') < t.indexOf('Alder') && t.indexOf('Alder') < t.indexOf('Hazel'));
});

test('German texts', () => {
  const c = card([{id:'sensor.pollenflug_birke_124',state:'3',attrs:{friendly_name:'Pollenflug Birke 124'},platform:'dwd_pollenflug'}],{},{language:'de'});
  const t = text(c.pollenBlock());
  assert.match(t,/Pollenflug/);
  assert.match(t,/Heute Hoch/);
  assert.match(t,/Am stärksten: Birke/);
});

test('AccuWeather pollen uses the level attribute and ignores its other sensors', () => {
  const c = card([
    {id:'sensor.home_grass_pollen_today',state:'0',attrs:{level:'low',unit_of_measurement:'p/m³'},platform:'accuweather',tkey:'grass_pollen'},
    {id:'sensor.home_tree_pollen_today',state:'25',attrs:{level:'moderate',unit_of_measurement:'p/m³'},platform:'accuweather',tkey:'tree_pollen'},
    {id:'sensor.home_mold_pollen_today',state:'300',attrs:{level:'high',unit_of_measurement:'p/m³'},platform:'accuweather',tkey:'mold_pollen'},
    {id:'sensor.home_uv_index_today',state:'2',attrs:{level:'low'},platform:'accuweather',tkey:'uv_index_forecast'},
  ]);
  const t = text(c.pollenBlock());
  assert.match(t,/Trees Medium/);
  assert.match(t,/Mould spores High/);
  assert.match(t,/AccuWeather/);
  assert.doesNotMatch(t,/Grass|UV/);
});

test('Tomorrow.io pollen index states', () => {
  const c = card([
    {id:'sensor.tomorrow_io_home_tree_pollen_index',state:'very_high',attrs:{friendly_name:'Tomorrow.io Home Tree pollen index'},platform:'tomorrowio',tkey:'pollen_index'},
    {id:'sensor.tomorrow_io_home_weed_pollen_index',state:'none',platform:'tomorrowio',tkey:'weed_pollen_index'},
    {id:'sensor.tomorrow_io_home_grass_pollen_index',state:'low',platform:'tomorrowio',tkey:'grass_pollen_index'},
  ]);
  const t = text(c.pollenBlock());
  assert.match(t,/Today Very high/);
  assert.match(t,/Trees Very high/);
  assert.match(t,/Grass Low/);
  assert.doesNotMatch(t,/Weeds/);
});

test('Google Pollen (pollenlevels): overall risk, categories, tomorrow; summary sensors are skipped', () => {
  const c = card([
    {id:'sensor.pollen_types_home_grass',state:'3',attrs:{category:'Moderate',tomorrow_category:'High'},platform:'pollenlevels'},
    {id:'sensor.pollen_types_home_tree',state:'1',attrs:{category:'Very Low'},platform:'pollenlevels'},
    {id:'sensor.pollen_info_home_overall_pollen_risk_today',state:'4',platform:'pollenlevels',tkey:'overall_pollen_risk_today'},
    {id:'sensor.pollen_info_home_top_pollen_types_today',state:'Grass',platform:'pollenlevels',tkey:'top_pollen_types_today'},
    {id:'sensor.pollen_info_home_plants_in_season_today',state:'5',platform:'pollenlevels',tkey:'plants_in_season_today'},
    {id:'sensor.pollen_info_home_date',state:'2026-05-01',attrs:{device_class:'date'},platform:'pollenlevels',tkey:'date'},
  ]);
  const t = text(c.pollenBlock());
  assert.match(t,/Today High/);
  assert.match(t,/Grass Medium · tomorrow: high/);
  assert.match(t,/Trees Very low/);
  assert.doesNotMatch(t,/2026|>5</);
  assert.equal(c.pollenRows().length,3);
});

test('hidden, disabled, diagnostic and unavailable sensors are ignored; pollen: false turns it off', () => {
  const base = [
    {id:'sensor.pollenflug_birke_124',state:'2',platform:'dwd_pollenflug'},
    {id:'sensor.pollenflug_roggen_124',state:'3',platform:'dwd_pollenflug',hidden:true},
    {id:'sensor.pollenflug_esche_124',state:'3',platform:'dwd_pollenflug',category:'diagnostic'},
    {id:'sensor.pollenflug_erle_124',state:'unavailable',platform:'dwd_pollenflug'},
  ];
  const t = text(card(base).pollenBlock());
  assert.match(t,/Birch Medium/);
  assert.doesNotMatch(t,/Rye|Ash|Alder/);
  assert.equal(card(base,{pollen:false}).pollenBlock(),'');
});

test('own entities from YAML win over detection, with own names', () => {
  const c = card([
    {id:'sensor.pollenflug_birke_124',state:'3',platform:'dwd_pollenflug'},
    {id:'sensor.my_pollen',state:'high',attrs:{friendly_name:'Garden pollen'},platform:'template'},
  ],{pollen:{entities:[{entity:'sensor.my_pollen',name:'Garten'}]}});
  const t = text(c.pollenBlock());
  assert.match(t,/Garten High/);
  assert.doesNotMatch(t,/Birch/);
});

const hourly = (vals) => ({ok:true,json:async()=>({hourly:Object.fromEntries(Object.entries(vals).map(([k,v])=>[`${k}_pollen`,v]))})});
const days = (today,tomorrow) => [...Array(24).fill(today),...Array(24).fill(tomorrow)];
const settle = () => new Promise(r=>setTimeout(r,5));

test('Open-Meteo: off by default, on via Settings, rounded home location, cached', async () => {
  const urls = [];
  const fake = async url => { urls.push(url); return hourly({alder:days(0,0),birch:days(120,30),olive:days(null,null),grass:days(6,25),mugwort:days(0,0),ragweed:days(0,0)}); };
  const off = card([]);
  off._fetch = fake;
  assert.equal(off.pollenBlock(),'');
  assert.equal(urls.length,0);

  const c = card([],{},{lat:52.520008,lon:13.404954});
  c._fetch = fake;
  let rendered = 0;
  c.ui = {page:'weather'};
  c.renderWeather = () => { rendered++; };
  c.setPrefs(q=>{ q.ui.pollen_web = true; });
  assert.equal(c.pollenBlock(),'');
  await settle();
  assert.equal(urls.length,1);
  assert.match(urls[0],/^https:\/\/air-quality-api\.open-meteo\.com\/v1\/air-quality\?latitude=52\.52&longitude=13\.40&hourly=alder_pollen,birch_pollen,olive_pollen,grass_pollen,mugwort_pollen,ragweed_pollen&forecast_days=2&timezone=auto$/);
  assert.equal(rendered,1);
  const t = text(c.pollenBlock());
  assert.match(t,/Today High/);
  assert.match(t,/Birch High · tomorrow: medium/);
  assert.match(t,/Grass Medium · tomorrow: high/);
  assert.match(t,/Open-Meteo · CAMS/);
  assert.doesNotMatch(t,/Alder|Olive|Mugwort/);
  c.pollenBlock();
  await settle();
  assert.equal(urls.length,1,'one request per hour');
});

test('Open-Meteo: integration data wins, outside Europe nothing is sent, empty season shows a note', async () => {
  const urls = [];
  const fake = async url => { urls.push(url); return hourly({alder:days(null,null),birch:days(null,null),olive:days(null,null),grass:days(null,null),mugwort:days(null,null),ragweed:days(null,null)}); };
  const ha = card([{id:'sensor.pollenflug_birke_124',state:'1',platform:'dwd_pollenflug'}],{pollen:{web:true}});
  ha._fetch = fake;
  assert.match(text(ha.pollenBlock()),/DWD/);
  const ny = card([],{pollen:{web:true}},{lat:40.7,lon:-74});
  ny._fetch = fake;
  assert.equal(ny.pollenBlock(),'');
  assert.equal(urls.length,0);
  const winter = card([],{pollen:{web:true}},{language:'de'});
  winter._fetch = fake;
  winter.pollenBlock();
  await settle();
  const html = winter.pollenBlock();
  assert.match(text(html),/Keine Pollendaten\. Open-Meteo liefert sie nur für Europa/);
  // the note sits inside the tile, the tile spans the whole row
  assert.match(html,/class="air pollen solo"/);
  assert.match(html,/<article[^>]*>(?:(?!<\/article>).)*Keine Pollendaten/s);
  // the switch in Settings can turn the YAML default off again
  winter.setPrefs(q=>{ q.ui.pollen_web = false; });
  assert.equal(winter.pollenBlock(),'');
});

test('a failed request is retried later, not on every render', async () => {
  let calls = 0;
  const c = card([],{pollen:{web:true}});
  c._fetch = async () => { calls++; throw new Error('offline'); };
  c.pollenBlock(); await settle();
  assert.equal(c.pollenBlock(),'');
  await settle();
  assert.equal(calls,1);
});

test('the Settings switch is shown and the flag is stored', () => {
  const c = card([]);
  assert.equal(c.pollenWebOn(),false);
  c.setPrefs(q=>{ q.ui.pollen_web = true; });
  assert.equal(c.pollenWebOn(),true);
  assert.equal(card([],{pollen:false}).pollenWebOn(),false);
});

test('the Weather tab renders the block after air quality and Settings shows the switch (off)', () => {
  const hass = makeHass({entities:[weather,{id:'sensor.pollenflug_birke_124',state:'2',platform:'dwd_pollenflug'}]});
  const c = cardWith(hass,{language:'de'});
  const html = {};
  c.$ = () => ({});
  c.setHTML = (k,v) => { html[k] = v; };
  c.renderPageScene = () => {};
  c.renderWeather();
  assert.match(html['#weather-body'],/Pollenflug/);
  c.renderSettings([],[]);
  const s = Object.values(html).join('');
  assert.match(s,/Pollenflug aus dem Internet/);
  assert.match(s,/data-key="pollen_web" data-val="false" aria-pressed="true"/);
});

test('no pollen today: the hint is inside the tile, not next to it', () => {
  const dwd = (name,state) => ({id:`sensor.pollenflug_${name}_124`,state,attrs:{friendly_name:`Pollenflug ${name} 124`},platform:'dwd_pollenflug'});
  const c = card([dwd('birke','0'),dwd('graeser','0')],{},{language:'de'});
  const html = c.pollenBlock();
  assert.match(html,/class="air pollen solo"/);
  assert.match(html,/<article[^>]*>(?:(?!<\/article>).)*Keine(?:(?!<\/article>).)*Heute kein Pollenflug(?:(?!<\/article>).)*<\/article><\/div>/s);
  assert.doesNotMatch(html,/note-line/);
  // with types in the air the rows stay next to the tile and there is no hint
  const busy = card([dwd('birke','2'),dwd('graeser','0')],{},{language:'de'}).pollenBlock();
  assert.doesNotMatch(busy,/solo|pollen-hint/);
  assert.match(busy,/air-rows/);
});
