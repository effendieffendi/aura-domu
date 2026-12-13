// 0.19.6: listy zakupów z HA (todo.*): kafelek „Zakupy” na Domu, okno z dopisywaniem, odhaczaniem i czyszczeniem
import test from 'node:test';
import assert from 'node:assert/strict';
import {cardWith} from './harness.mjs';
import {makeHass} from './fixtures.mjs';

const flush = () => new Promise(r => setTimeout(r, 0));
function setup(lists = [['todo.shopping_list','Shopping list','2']]) {
  const h = makeHass({language:'en', entities:lists.map(([id,name,state]) => ({id, name, state, attrs:{supported_features:15}}))});
  const data = {'todo.shopping_list':[{uid:'a',summary:'Milk',status:'needs_action'},{uid:'b',summary:'Bread',status:'needs_action'},{uid:'c',summary:'Eggs',status:'completed'}],
    'todo.mealie':[{uid:'m',summary:'Basil',status:'needs_action'}]};
  const calls = [];
  h.callWS = async msg => msg.type === 'todo/item/list' ? {items:data[msg.entity_id] || []} : [];
  h.callService = async (domain, service, d) => { calls.push([domain, service, d]); };
  const c = cardWith(h, {});
  const html = {};
  c.setHTML = (sel, v) => { html[sel] = v; };
  c.queue = () => {}; c.toast = () => {};
  const $ = c.$.bind(c);
  c.$ = sel => sel === '.aura-dialog' ? {open:false, showModal(){}, close(){}} : $(sel);
  return {c, html, calls};
}

test('Home tile shows the number of open items and the first ones', async () => {
  const {c} = setup();
  c.todoHomeCard(); await flush();
  const card = c.todoHomeCard();
  assert.match(card, /data-card="shopping"/);
  assert.match(card, /2 items/);
  assert.match(card, /Milk, Bread/);
});

test('the window adds, ticks and clears items through HA todo services', async () => {
  const {c, html, calls} = setup();
  c.openTodo(); await flush();
  const dlg = html['.aura-dialog'];
  assert.match(dlg, /class="ed-input todo-new"/);
  assert.match(dlg, /data-act="todo-tick" data-val="a" data-done="false"/);
  assert.match(dlg, /Bought.*Eggs/s);
  await c.todoDo('update_item', {item:'a', status:'completed'});
  await c.todoDo('add_item', {item:'Coffee'});
  await c.todoDo('remove_completed_items', {});
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
    ['todo','update_item',{entity_id:'todo.shopping_list', item:'a', status:'completed'}],
    ['todo','add_item',{entity_id:'todo.shopping_list', item:'Coffee'}],
    ['todo','remove_completed_items',{entity_id:'todo.shopping_list'}]]);
});

test('several lists: switch buttons in the window; lists chosen in Settings win', async () => {
  const {c, html} = setup([['todo.shopping_list','Shopping list','2'],['todo.mealie','Mealie shopping list','1']]);
  assert.deepEqual([...c.todoLists()], ['todo.mealie','todo.shopping_list'].sort());
  c.openTodo(); await flush();
  assert.match(html['.aura-dialog'], /data-act="todo-list" data-val="todo.mealie"/);
  c.prefs = () => ({entities:{}, rooms:{}, cameras:{}, energy:{}, ui:{todo_lists:['todo.mealie']}});
  assert.deepEqual([...c.todoLists()], ['todo.mealie']);
  assert.doesNotMatch(c.todoHomeCard(), /2 items/);
});

test('no todo lists: no tile', () => {
  const {c} = setup([]);
  assert.equal(c.todoHomeCard(), '');
});

test('#28: greeting from a HA sensor (YAML or Settings), back to automatic when unavailable', () => {
  const h = makeHass({language:'en', entities:[{id:'sensor.aura_greeting', name:'Greeting', state:'Good morning, Eugenia and Jens'}]});
  h.user = {name:'Wandtablet'};
  const c = cardWith(h, {greeting_entity:'sensor.aura_greeting'});
  assert.equal(c.greeting(), 'Good morning, Eugenia and Jens');
  h.states['sensor.aura_greeting'].state = 'unavailable'; c.model = null;
  assert.match(c.greeting(), /Wandtablet$/);
  const d = cardWith(makeHass({language:'en', entities:[{id:'sensor.aura_greeting', name:'Greeting', state:'Hi all'}]}), {});
  d.prefs = () => ({entities:{}, rooms:{}, cameras:{}, energy:{}, ui:{greeting_entity:'sensor.aura_greeting'}});
  assert.equal(d.greeting(), 'Hi all');
  assert.ok(d.pickOptions('ui','greeting_entity').options.some(([v])=>v === 'sensor.aura_greeting'));
});

test('without a choice in Settings, shopping lists come first and to-do lists stay out', () => {
  const {c} = setup([['todo.shopping_list','Shopping list','2'],['todo.to_do_list','To-do list','3'],['todo.lista_zakupow','Lista zakupów','1']]);
  assert.deepEqual([...c.todoLists()].sort(), ['todo.lista_zakupow','todo.shopping_list']);
  const {c: d} = setup([['todo.chores','Chores','3']]);
  assert.deepEqual([...d.todoLists()], ['todo.chores']);
});
