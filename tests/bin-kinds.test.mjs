// own names, colours and icons per waste type (Settings and YAML bins.kinds), more known types
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const plain = v => JSON.parse(JSON.stringify(v));
// the waste types from the forum request, as Waste Collection Schedule names them
const SUMMARIES = ['Restmüll','Restmüll-50%','Gelber Sack','Papier','Bio','Sperrmüll','Weihnachtsbaum'];
const setup = (bins = {}) => {
  const hass = makeHass({entities:[{id:'calendar.abfall', name:'Abfall', state:'off', platform:'waste_collection_schedule'}]});
  hass.callApi = async () => SUMMARIES.map((summary,i)=>({summary, start:{date:`2099-06-${String(6 + i).padStart(2,'0')}`}}));
  const c = cardWith(hass, {bins});
  c.queue = () => {}; c.toast = () => {};
  c.dayKey = () => '2099-06-05';
  c.dayDiff = k => (Date.parse(k) - Date.parse('2099-06-05')) / 864e5;
  return c;
};

test('without settings: names from the calendar, sensible colours and icons', () => {
  const c = setup();
  const k = n => c.binKind(n);
  assert.equal(k('Restmüll').col, '#26272b');
  assert.equal(k('Restmüll-50%').col, '#26272b');
  assert.equal(k('Restmüll-50%').name, 'Restmüll-50%', 'own name stays');
  assert.equal(k('Gelber Sack').col, '#e0b21b');
  assert.equal(k('Gelber Sack').icon, 'bag');
  assert.equal(k('Gelbe Tonne').icon, 'bin');
  assert.equal(k('Papier').col, '#2f6fd0');
  assert.equal(k('Sperrmüll').icon, 'sofa');
  assert.equal(k('Weihnachtsbaum').icon, 'tree');
  assert.notEqual(k('Weihnachtsbaum').col, '#8a8a8a');
  assert.equal(k('Elektroschrott').icon, 'plug');
  assert.equal(k('Schadstoffmobil').icon, 'warn');
  assert.ok(k('Weihnachtsbaum').type && k('Sperrmüll').type);
  for (const n of ['Christmas tree collection','Bulky waste','Choinki','Gabaryty','Encombrants','Grofvuil','Juletræer']) assert.notEqual(k(n).col, '#8a8a8a', n);
});

test('colour words in other languages give the colour; old rules are unchanged', () => {
  const c = setup();
  assert.equal(c.binKind('Blaue Tonne').col, '#2f6fd0');
  assert.equal(c.binKind('Braune Tonne').col, '#8b5a2b');
  assert.equal(c.binKind('Schwarze Tonne').col, '#26272b');
  assert.equal(c.binKind('Something else').col, '#8a8a8a');
  assert.equal(c.binKind('Something else').icon, 'bin');
  assert.equal(c.binKind('Black bin').key, 'czarny');
  assert.equal(c.binKind('Green waste').key, 'zielony');
  assert.equal(c.binKind('Biotonne').type, c.binKind('Food waste').type);
});

test('YAML list: match, name, colour name or hex, built-in or mdi icon', () => {
  const c = setup({kinds:[
    {match:'Bio', color:'brown'},
    {match:'Restmüll-50%', name:'Restmüll klein', color:'#111111', icon:'bin'},
    {match:['Weihnachtsbaum','Tannenbaum'], icon:'mdi:pine-tree'},
    {match:'Sperr', color:'nonsense', icon:'nonsense'},
  ]});
  assert.equal(c.binKind('Bio').col, '#8b5a2b');
  assert.equal(c.binKind('Bio').name, 'Bio');
  const half = c.binKind('Restmüll-50%');
  assert.equal(half.name, 'Restmüll klein');
  assert.equal(half.col, '#111111');
  assert.equal(c.binKind('Restmüll').name, 'Restmüll', 'exact match first, not the shorter word');
  assert.equal(c.binKind('Weihnachtsbaum').icon, 'mdi:pine-tree');
  assert.match(c.binDots([c.binKind('Weihnachtsbaum')]), /<ha-icon icon="mdi:pine-tree">/);
  const sp = c.binKind('Sperrmüll');
  assert.equal(sp.icon, 'sofa', 'invalid values keep the default');
  assert.equal(sp.col, '#7a5c44');
});

test('YAML map form works too', () => {
  const c = setup({kinds:{'Gelber Sack':{name:'Gelbe Säcke', color:'yellow'}, papier:{color:'green'}}});
  assert.equal(c.binKind('Gelber Sack').name, 'Gelbe Säcke');
  assert.equal(c.binKind('Papier').col, '#2f8a45');
});

test('Settings win over YAML and are saved per waste type', async () => {
  const c = setup({kinds:[{match:'Bio', color:'brown', name:'Biotonne'}]});
  await c.loadBinCalendar();
  const list = c.binKindsList();
  assert.deepEqual(plain(list.map(b=>b.src)), SUMMARIES);
  c.setBinKind('bio','color','olive');
  c.setBinKind('weihnachtsbaum','name','Christbaum');
  c.setBinKind('weihnachtsbaum','icon','leaf');
  assert.deepEqual(plain(c.uiPrefs().bin_kinds), {bio:{color:'olive'}, weihnachtsbaum:{name:'Christbaum', icon:'leaf'}});
  assert.equal(c.binKind('Bio').col, '#6d7d2a');
  assert.equal(c.binKind('Bio').name, 'Biotonne', 'name from YAML stays when Settings only change the colour');
  const tree = c.binKind('Weihnachtsbaum');
  assert.equal(tree.name, 'Christbaum');
  assert.equal(tree.key, 'weihnachtsbaum', 'the key stays, so dates still group together');
  c.setBinKind('weihnachtsbaum','name','');
  c.setBinKind('weihnachtsbaum','icon','');
  assert.deepEqual(plain(c.uiPrefs().bin_kinds), {bio:{color:'olive'}});
});

test('stored settings are cleaned', () => {
  const c = setup();
  c.setPrefs(q=>{ q.ui.bin_kinds = {ok:{color:'blue', icon:'mdi:trash-can', name:'  OK  '}, bad:{color:'javascript:x', icon:'<x>'}, junk:'x'}; });
  assert.deepEqual(plain(c.uiPrefs().bin_kinds), {ok:{color:'blue', icon:'mdi:trash-can', name:'OK'}});
  c.setPrefs(q=>{ q.ui.bin_kinds = 'nope'; });
  assert.equal(c.uiPrefs().bin_kinds, undefined);
});

test('Settings rows, pickers and reset', async () => {
  const c = setup();
  await c.loadBinCalendar();
  const line = (title,note,body) => `<h3>${title}</h3>${body}`;
  let html = c.binKindsPref(line);
  assert.equal((html.match(/class="bin-kind-edit"/g) || []).length, 1, "compact: one editor row");
  assert.equal((html.match(/data-act="bin-kind-sel"/g) || []).length, SUMMARIES.length, 'one dot per type');
  assert.match(html, /placeholder="Restmüll"/, 'first type is chosen');
  assert.doesNotMatch(html, /bin-kind-reset/, 'no reset button without own settings');
  c.binKindSel = 'sperrmüll';
  html = c.binKindsPref(line);
  assert.match(html, /placeholder="Sperrmüll"/);
  assert.match(html, /data-id="bincol:sperrmüll"/);
  assert.match(html, /data-val="sperrmüll" aria-pressed="true"/);
  c.binKindSel = 'bio';
  const col = c.pickOptions('ui','bincol:bio');
  assert.ok(col.options.some(([v])=>v === 'brown'));
  assert.equal(col.value, '');
  const ico = c.pickOptions('ui','binicon:bio');
  assert.ok(ico.options.some(([v])=>v === 'tree'));
  c.picking = {kind:'ui', id:'bincol:bio'};
  c.closePicker = () => { c.picking = null; };
  c.choosePicked('brown');
  assert.equal(c.binKind('Bio').col, '#8b5a2b');
  html = c.binKindsPref(line);
  assert.match(html, /data-act="bin-kind-reset" data-val="bio"/);
  assert.equal(c.pickOptions('ui','bincol:bio').value, 'brown');
  assert.equal(c.pickOptions('ui','bincol:nope'), null);
});

test('drawings: non-bin icons appear on the bin, mdi icons in the dots', () => {
  const c = setup();
  const svg = c.binKind('Weihnachtsbaum');
  assert.match(c.binDots([svg]), /<svg/);
  assert.equal(c.binKind('Restmüll').icon, 'bin');
});

test('types can be added in Settings by a word, before the calendar has them', async () => {
  const c = setup();
  await c.loadBinCalendar();
  const before = c.binKindsList().length;
  // same as tapping "+ Add type"
  c.setPrefs(q=>{ q.ui.bin_kinds = {...(q.ui.bin_kinds || {}), glas:{word:true}}; });
  c.setBinKind('glas','color','teal');
  c.setBinKind('glas','icon','bottle');
  const list = c.binKindsList();
  assert.equal(list.length, before + 1, 'shown as a chip although the calendar has no glass dates');
  const g = list.find(b=>b.pkey === 'glas');
  assert.ok(g.added);
  assert.equal(g.col, '#2a8a86');
  // later the calendar says "Altglas-Container": the word rule applies and the chip is edited through the word
  const k = c.binKind('Altglas-Container');
  assert.equal(k.col, '#2a8a86');
  assert.equal(k.icon, 'bottle');
  assert.equal(k.pkey, 'glas');
  // a word rule colours every matching type, e.g. Bio for "Biotonne"
  c.setPrefs(q=>{ q.ui.bin_kinds = {...q.ui.bin_kinds, bio:{word:true, color:'brown'}}; });
  assert.equal(c.binKind('Biotonne').col, '#8b5a2b');
  const html = c.binKindsPref((t,n,b)=>b);
  assert.match(html, /data-act="bin-kind-add"/);
  assert.match(html, />Glas</);
  c.binKindSel = 'glas';
  assert.match(c.binKindsPref((t,n,b)=>b), /Stichwort: glas|Słowo kluczowe: glas|Keyword: glas/);
  assert.deepEqual(JSON.parse(JSON.stringify(c.uiPrefs().bin_kinds.glas)), {color:'teal', icon:'bottle', word:true});
});

test('the Settings block shows the add field even before any type is known', () => {
  const c = setup();
  c.binCollections = () => [];
  c.binKindsList = () => [];
  const html = c.binKindsPref((t,n,b)=>b);
  assert.match(html, /bin-kind-add/);
  assert.doesNotMatch(html, /bin-kind-edit/);
});
