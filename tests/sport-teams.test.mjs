// Zakładka Sport dla wielu sportów: wpis na sport (SPORT_PROFILES), kilka drużyn naraz, informacje na żywo,
// forma i bilans dla każdego sportu, źródła i sporty z YAML (`sport.sources`, `sport.profiles`), sporty do ukrycia w Ustawieniach.
import test from 'node:test';
import assert from 'node:assert/strict';
import {loadCard} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const soon = h => new Date(Date.now() + h * 36e5).toISOString();
const soccer = (state = 'PRE', extra = {}) => ({id:'sensor.team_tracker_ncl', name:'Northfield', state, attrs:{sport:'soccer', league:'EPL', league_name:'Premier League', team_abbr:'NCL', team_name:'Northfield',
  team_homeaway:'home', opponent_abbr:'HBR', opponent_name:'Harbour City', date:soon(48), ...extra}});
const nfl = (state = 'PRE', extra = {}) => ({id:'sensor.team_tracker_kc', name:'Kansas City', platform:'teamtracker', state, attrs:{sport:'football', league:'NFL', league_name:'National Football League',
  team_abbr:'KC', team_name:'Kansas City', team_id:'12', team_homeaway:'home', opponent_abbr:'BUF', opponent_name:'Buffalo', opponent_id:'2', team_record:'10-3', date:soon(5), ...extra}});
function card(entities, config = {}) {
  const k = loadCard(), c = new k.AuraDomu();
  c._hass = makeHass({entities}); c.config = config; c.applyLang();
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {};
  return {c, html, storage:k.storage};
}

test('NFL z Team Tracker: zakładka „Sport”, chip sportu i bilans, bez podpowiedzi o tabeli piłkarskiej', () => {
  const {c, html} = card([soccer(), nfl()]);
  assert.equal(c.tabLabel('football'), 'Sport');
  c.setFootballPref('team', 'sensor.team_tracker_kc');
  c.renderFootball();
  assert.match(html['#football-pills'], /Futbol amerykański/);
  assert.match(html['#football-pills'], /Bilans 10-3/);
  assert.doesNotMatch(html['#football-body'], /Soccer Live/);
});

test('czujnik w stylu Team Tracker bez atrybutu sport (np. ha-nfl) rozpoznany po platformie', () => {
  const {c} = card([{id:'sensor.nfl_kc', name:'KC', platform:'nfl', state:'PRE', attrs:{team_abbr:'KC', opponent_abbr:'BUF', date:soon(3)}}]);
  assert.equal(c.tabAvailable('football'), true);
  assert.equal(c.sportKey(c.footballTeams()[0]), 'football');
  assert.equal(c.fbSoccer(c.footballTeams()[0]), false);
});

test('kilka drużyn: pasek z meczem na żywo na początku; kafelek na Domu pokazuje mecz na żywo', () => {
  const {c, html} = card([soccer('PRE'), nfl('IN', {team_score:'21', opponent_score:'17', clock:'4:12 - 3rd'})]);
  c.renderFootball();
  const strip = html['#football-body'].match(/<div class="modes fb-teams">.*?<\/div>/s)[0];
  assert.ok(strip.indexOf('KC') < strip.indexOf('NCL'));
  assert.match(strip, /<i class="fb-dot"><\/i>KC<small>21:17<\/small>/);
  assert.match(c.footballHomeCard(), /21 – 17/);
  assert.match(c.footballHomeCard(), />Sport</);
  // jedna drużyna: bez paska
  const one = card([soccer()]);
  one.c.renderFootball();
  assert.doesNotMatch(one.html['#football-body'], /fb-teams/);
});

test('na żywo: NFL pokazuje akcję i drużynę przy piłce; MLB auty, balle – strajki i bazy; bez spoilerów nic', () => {
  const {c, html, storage} = card([nfl('IN', {team_score:'7', opponent_score:'3', down_distance_text:'2nd & 7 at BUF 35', possession:'2', last_play:'Pass complete', team_win_probability:0.63})]);
  c.renderFootball();
  const body = html['#football-body'];
  assert.match(body, /Akcja<\/small><span>2nd &amp; 7 at BUF 35/);
  assert.match(body, /Przy piłce<\/small><span>BUF/);
  assert.match(body, /Szansa na wygraną: KC<\/small><span>63 %/);
  storage.set('aura-domu:football', JSON.stringify({spoil:true}));
  c.renderFootball();
  assert.doesNotMatch(html['#football-body'], /fb-facts/);
  const mlb = card([{id:'sensor.team_tracker_nyy', name:'NYY', platform:'teamtracker', state:'IN', attrs:{sport:'baseball', team_abbr:'NYY', opponent_abbr:'BOS', team_score:'2', opponent_score:'1',
    outs:2, balls:3, strikes:1, on_first:true, on_second:false, on_third:true}}]);
  mlb.c.renderFootball();
  assert.match(mlb.html['#football-body'], /Auty<\/small><span>2</);
  assert.match(mlb.html['#football-body'], /Balle – strajki<\/small><span>3 – 1</);
  assert.match(mlb.html['#football-body'], /Bazy<\/small><span>1 · 3</);
});

test('forma z historii HA także dla NFL', async () => {
  const {c, html} = card([nfl('PRE')]);
  const at = d => new Date(Date.now() - d * 864e5).toISOString();
  c._hass.callWS = async () => ({'sensor.team_tracker_kc':[{s:'POST', a:{...nfl().attrs, date:at(7), team_score:'24', opponent_score:'20'}}, {s:'POST', a:{...nfl().attrs, date:at(14), team_score:'10', opponent_score:'27'}}]});
  await c.loadFootballHistory('sensor.team_tracker_kc');
  c.renderFootball();
  assert.match(html['#football-body'], /<div class="fb-form"><div class="w">.*<div class="l">/s);
});

test('Ustawienia: sporty do ukrycia na tym urządzeniu, nazwy przycisków dla kilku sportów', () => {
  const {c} = card([soccer(), nfl()]);
  let tile = c.sportTile();
  assert.match(tile, /data-act="sport-kind" data-val="soccer" aria-pressed="true"/);
  assert.match(tile, /data-act="sport-kind" data-val="football" aria-pressed="true"/);
  assert.match(tile, /Sport drużynowy/);
  assert.match(tile, /Wyniki meczów/);
  c.setFootballPref('off', ['football']);
  assert.equal(c.footballTeams().map(r=>r.id).join(), 'sensor.team_tracker_ncl');
  tile = c.sportTile();
  assert.match(tile, /data-val="football" aria-pressed="false"/);
  // tylko piłka nożna: jak dotąd
  const only = card([soccer()]).c.sportTile();
  assert.doesNotMatch(only, /sport-kind/);
  assert.match(only, /Wyniki piłkarskie/);
  assert.match(only, /data-mode="football"[^>]*>.*Piłka nożna/);
});

test('YAML sport.sources: inna integracja z własnymi polami i stanami', () => {
  const {c, html} = card([{id:'sensor.hockey_game', name:'Eisbären', state:'running', attrs:{home:'Eisbären Berlin', guest:'Adler Mannheim', home_goals:3, guest_goals:2, start:soon(-1)}}],
    {sport:{sources:[{entity:'sensor.hockey_game', sport:'hockey', attributes:{team_name:'home', opponent_name:'guest', team_score:'home_goals', opponent_score:'guest_goals', date:'start'}, states:{IN:'running', POST:['final','ended']}}]}});
  const t = c.footballTeams();
  assert.equal(t.length, 1);
  assert.equal(t[0].state, 'IN');
  c.renderFootball();
  assert.match(html['#football-body'], /fb-big">3 – 2</);
  assert.match(html['#football-body'], /Eisbären Berlin/);
});

test('YAML sport.profiles: nowy sport z własną nazwą i informacjami na żywo, bez zmiany kodu', () => {
  const {c, html} = card([{id:'sensor.handball', name:'HB', platform:'teamtracker', state:'IN', attrs:{sport:'handball', team_abbr:'THW', opponent_abbr:'SGF', team_score:'20', opponent_score:'18', team_suspensions:2, opponent_suspensions:1}}],
    {sport:{profiles:{handball:{name:'Handball', live:[{attribute:'suspensions', label:'Zeitstrafen', format:'pair'}]}}}});
  c.renderFootball();
  assert.match(html['#football-body'], /Zeitstrafen<\/small><span>2 – 1</);
  assert.equal(c.sportProfile('handball').name, 'Handball');
  assert.equal(c.sportProfile('darts').name, 'Darts');
});
