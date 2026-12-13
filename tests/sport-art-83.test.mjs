// #83: inne sporty niż piłka nożna nie pokazują symboli piłki nożnej (bramka, piłka) na Domu i w Sporcie
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const tt = (id, sport, extra = {}) => ({id, state:'IN', platform:'teamtracker', attrs:{sport, league:'X', team_abbr:'AAA', team_name:'Alpha', opponent_abbr:'BBB', opponent_name:'Beta', team_score:'7', opponent_score:'3', date:new Date().toISOString(), ...extra}});
const setup = (row) => {
  const c = cardWith(makeHass({entities:[row]}),{});
  c.tabVisible = () => true;
  return c;
};
const pathOf = (html, cls) => (html.match(new RegExp(`class="${cls}"[^>]*d="([^"]*)"`)) || [])[1];

test('American football: Home card shows the scoreboard drawing and the oval ball icon', () => {
  const c = setup(tt('sensor.team_tracker_rvh','football'));
  const html = c.footballHomeCard();
  assert.match(pathOf(html,'drawing'), /^M44 10h60a3 3/);
  assert.doesNotMatch(html, /M66 78V24h74v54/);
  assert.match(html, /M4 20C4 11 11 4 20 4/);
  assert.equal(c.sportProfile('football').glyph, 'oval');
});

test('soccer keeps the goal drawing and the football icon', () => {
  const c = setup(tt('sensor.team_tracker_ncl','soccer'));
  const html = c.footballHomeCard();
  assert.doesNotMatch(html, /M4 20C4 11 11 4 20 4/);
  assert.match(html, /M66 78V24h74v54/);
  assert.equal(c.sportProfile('soccer').glyph, 'ball');
});

test('other sports and unknown sports use a neutral icon, not the soccer ball', () => {
  const c = setup(tt('sensor.team_tracker_x','basketball'));
  for (const k of ['basketball','hockey','baseball','tennis','some-new-sport']) assert.equal(c.sportProfile(k).glyph, 'trophy', k);
  assert.match(c.footballHomeCard(), /M44 10h60a3 3/);
});
