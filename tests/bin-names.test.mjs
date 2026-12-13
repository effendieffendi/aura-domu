import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const card = () => {
  const {AuraDomu} = loadCard();
  const c = new AuraDomu();
  c._hass = makeHass();
  c.config = {bins:{schedule:[{name:'x', dates:['2099-06-06']}]}};
  c.applyLang();
  return c;
};

const kinds = {
  'odpady zmieszane':['General waste','Restmüll','Restabfall','Hausmüll','Restavfall','Restaffald','Husholdningsavfall','Restafval','Ordures ménagères','Indifferenziato','Směsný odpad','Zmesový odpad'],
  'odpady spożywcze':['Food waste','Biotonne','Biomüll','Speisereste','Matavfall','Madaffald','Våtorganisk avfall','GFT','Groente-, fruit- en tuinafval','Umido organico'],
  'odpady ogrodowe':['Garden waste','Grünschnitt','Gartenabfälle','Hageavfall','Trädgårdsavfall','Haveaffald','Tuinafval','Déchets verts'],
  'metale i tworzywa':['Metals and plastics','Gelber Sack','Gelbe Tonne','Leichtverpackungen','Plastemballasje','Plast','Plastik','Kunststoff','PMD','Emballages'],
  'szkło':['Glass','Altglas','Glas','Glass/Metallemballasje','Glas og metal','Sklo','Vetro'],
  'papier':['Paper','Papier','Altpapier','Papir/Papp','Papir og pap','Papper','Karton','PPK','Carta e cartone'],
  'recykling':['Recycling','Recyclage','Raccolta riciclabile']
};

test('waste types are recognised in many languages, not only English and Polish', () => {
  const c = card();
  for (const [kind, names] of Object.entries(kinds)) for (const name of names) {
    const k = c.binKind(name), ref = c.binKind(names[0]);
    assert.ok(ref.type, `${names[0]} has a type`);
    assert.equal(k.type, ref.type, `${name} -> ${kind}`);
    assert.equal(k.col, ref.col, `${name} colour`);
    assert.notEqual(k.col, '#8a8a8a', `${name} keeps a colour`);
    assert.equal(k.name, name, `${name} keeps its own name`);
  }
});

test('unknown waste types stay grey and keep their name', () => {
  const c = card();
  for (const name of ['Something else','Abholung']) {
    const k = c.binKind(name);
    assert.equal(k.col, '#8a8a8a', name);
    assert.equal(k.type, '', name);
    assert.equal(k.name, name);
  }
});

test('colour names still win over waste type names', () => {
  const c = card();
  assert.equal(c.binKind('Black bin').key, 'czarny');
  assert.equal(c.binKind('Green waste').key, 'zielony');
});

// #43: exactly the waste types returned by Min Renovasjon (Norway), plus common spellings of the combined glass and metal bin
test('issue #43: Min Renovasjon waste types get the expected kind', () => {
  const c = card();
  const expect = {
    'Restavfall':'General waste',
    'Matavfall':'Food waste',
    'Papir/Papp':'Paper',
    'Plastemballasje':'Metals and plastics',
    'Glass/Metallemballasje':'Glass',
    'Glass- og metallemballasje':'Glass',
    'Glass og metall':'Glass'
  };
  for (const [name, ref] of Object.entries(expect)) {
    const k = c.binKind(name), r = c.binKind(ref);
    assert.ok(r.type, `${ref} has a type`);
    assert.equal(k.type, r.type, `${name} -> ${ref}`);
    assert.equal(k.col, r.col, `${name} colour`);
  }
  // glass must not fall into metals and plastics
  assert.notEqual(c.binKind('Glass/Metallemballasje').type, c.binKind('Metals and plastics').type);
});
