// Cena prądu w Ustawieniach: waluta z HA (hass.config.currency) i zwyczajowa jednostka kraju od razu wybrane,
// bez przycisku „Automatycznie”; ręczna zmiana waluty i jednostki
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const card = (currency, country) => {
  const hass = makeHass({entities:[]});
  if (currency !== undefined) hass.config = {...hass.config, currency};
  if (country) hass.config = {...hass.config, country};
  const c = cardWith(hass, {}); c.queue = () => {}; c.toast = () => {};
  return c;
};
const chips = html => [...html.matchAll(/data-act="(rate-[a-z]+)" data-key="([^"]*)" data-val="([^"]*)" aria-pressed="(true|false)">([^<]*)</g)]
  .map(([, act, key, val, on, label]) => ({act, key, val, on:on === 'true', label}));
const rate = (c, v, u) => c.energyRate({state:String(v), attrs:{unit_of_measurement:u}})?.text ?? null;

const tap = c => { for (const k of ['render','navigate']) c[k] = () => {};
  return dataset => c.click({target:{closest:sel => sel === 'button' ? {dataset, closest:()=>null} : null}, preventDefault(){}, stopPropagation(){}}); };
const units = c => chips(c.rateOptionsHTML()).filter(x => x.act === 'rate-unit');
const currencies = c => chips(c.rateOptionsHTML()).filter(x => x.act === 'rate-currency');

test('EUR z HA: wybrane od razu EUR, w Niemczech ct/kWh; bez „Automatycznie”, bez PLN/GBP jednostek', () => {
  const c = card('EUR', 'DE');
  assert.equal(c.rateCurrency(), 'EUR');
  assert.deepEqual(currencies(c).map(x => [x.val, x.on]), [['EUR', true], ['PLN', false], ['GBP', false]]);
  assert.deepEqual(units(c).map(x => [x.label, x.on]), [['EUR/kWh', false], ['ct/kWh', true]]);
  const html = c.rateOptionsHTML();
  assert.doesNotMatch(html, /Automatycznie|PLN\/kWh|GBP\/kWh|gr\/kWh|p\/kWh/);
  assert.equal(rate(c, '0.3125', 'EUR/kWh'), '31,25 ct/kWh', 'zwyczajowa jednostka w DE');
  assert.equal(rate(card('EUR', 'AT'), '0.3125', 'EUR/kWh'), '31,25 ct/kWh', 'też w Austrii');
});

test('EUR poza DE/AT: wybrane EUR/kWh, cena jak dotąd w jednostce z HA', () => {
  const c = card('EUR', 'NL');
  assert.deepEqual(units(c).map(x => [x.label, x.on]), [['EUR/kWh', true], ['ct/kWh', false]]);
  assert.equal(rate(c, '0.3125', 'EUR/kWh'), '0,3125 EUR/kWh');
  assert.equal(rate(c, '120', 'EUR/MWh'), '120 EUR/MWh', 'bez wyboru bez zmian (jak dotąd)');
});

test('PLN i GBP z HA: zwyczajowe jednostki wybrane od razu (PLN/kWh, p/kWh)', () => {
  assert.deepEqual(units(card('PLN', 'PL')).map(x => [x.label, x.on]), [['PLN/kWh', true], ['gr/kWh', false]]);
  assert.deepEqual(units(card('GBP', 'GB')).map(x => [x.label, x.on]), [['GBP/kWh', false], ['p/kWh', true]]);
  assert.equal(rate(card('PLN', 'PL'), '95', 'gr/kWh'), '0,95 PLN/kWh');
  assert.equal(rate(card('GBP', 'GB'), '0.25', 'GBP/kWh'), '25 p/kWh');
});

test('ręczna zmiana: stuknięcie waluty i jednostki, stuknięcie waluty z HA wraca do niej', () => {
  const c = card('EUR', 'DE'), press = tap(c);
  press({act:'rate-currency', val:'GBP'});
  assert.equal(c.prefs().energy.rate_currency, 'GBP');
  assert.deepEqual(currencies(c).filter(x => x.on).map(x => x.val), ['GBP']);
  assert.ok(units(c).some(x => x.label === 'GBP/kWh'));
  press({act:'rate-currency', val:'XYZ'});
  assert.equal(c.prefs().energy.rate_currency, 'GBP', 'nieznana waluta nie nadpisuje');
  press({act:'rate-currency', val:'EUR'});
  assert.equal('rate_currency' in c.prefs().energy, false, 'waluta z HA = brak ręcznej zmiany');
  press({act:'rate-unit', key:'rate_eur', val:'major'});
  assert.equal(c.prefs().energy.rate_eur, 'major');
  assert.deepEqual(units(c).map(x => [x.label, x.on]), [['EUR/kWh', true], ['ct/kWh', false]]);
  assert.equal(rate(c, '31.25', 'ct/kWh'), '0,3125 EUR/kWh');
});

test('inna waluta w HA (CHF): widoczna i wybrana, bez przycisków jednostek, cena z czujnika', () => {
  const c = card('CHF', 'CH');
  assert.equal(c.rateCurrency(), 'CHF');
  assert.deepEqual(currencies(c).map(x => [x.val, x.on]), [['CHF', true], ['PLN', false], ['GBP', false], ['EUR', false]]);
  assert.equal(units(c).length, 0);
  assert.doesNotMatch(c.rateOptionsHTML(), /Jednostka/);
  assert.equal(rate(c, '0.31', 'CHF/kWh'), '0,31 CHF/kWh');
  assert.equal(card('chf').rateCurrency(), 'CHF', 'mała litera z HA');
  assert.equal(card(undefined).rateCurrency(), 'EUR', 'HA bez waluty: EUR (domyślna w HA)');
  assert.equal(card('<x>').rateCurrency(), 'EUR', 'śmieci w konfiguracji HA nie trafiają do HTML');
});

test('zapisane wcześniej ustawienia zostają: wiersz GBP przy EUR i stare „Automatycznie” u PLN', () => {
  const c = card('EUR', 'DE');
  c.setPrefs(p => { p.energy.rate_gbp = 'major'; });
  assert.ok(units(c).some(x => x.key === 'rate_gbp' && x.val === 'major' && x.on));
  assert.equal(rate(c, '0.25', 'GBP/kWh'), '0,25 GBP/kWh');
  const pl = card('PLN', 'PL');
  pl.setPrefs(p => { p.energy.rate_pln = 'auto'; });
  assert.deepEqual(units(pl).map(x => [x.val, x.on]), [['major', false], ['minor', false], ['auto', true]]);
  assert.equal(rate(pl, '95', 'gr/kWh'), '95 gr/kWh', 'stare „Automatycznie” działa jak dotąd');
});

test('EUR: przeliczanie EUR/kWh, €/kWh, ct/kWh i EUR/MWh według wyboru', () => {
  const c = card('EUR', 'DE');
  c.setPrefs(p => { p.energy.rate_eur = 'minor'; });
  for (const [v, u] of [['0.3125', 'EUR/kWh'], ['0.3125', '€/kWh'], ['31.25', 'ct/kWh'], ['31.25', 'Cent/kWh'], ['312.5', 'EUR/MWh'], ['312.5', '€/MWh']]) assert.equal(rate(c, v, u), '31,25 ct/kWh', u);
  c.setPrefs(p => { p.energy.rate_eur = 'major'; });
  for (const [v, u] of [['0.3125', 'eur/kwh'], ['31.25', 'ct/kWh'], ['312.5', 'EUR/MWh']]) assert.equal(rate(c, v, u), '0,3125 EUR/kWh', u);
  assert.equal(rate(c, '0.95', 'PLN/kWh'), '0,95 PLN/kWh', 'inne waluty bez zmian');
  assert.equal(c.energyRate({state:'31', attrs:{unit_of_measurement:'ct/kWh'}}).pence, null, 'progi tanio/drogo tylko dla pensów jak dotąd');
});

test('wartości spoza listy (np. „constructor”) nie są walutą', () => {
  const c = card('EUR');
  c.setPrefs(p => { p.energy.rate_currency = 'constructor'; });
  assert.equal(c.rateCurrency(), 'EUR');
  assert.doesNotThrow(() => c.rateOptionsHTML());
});
