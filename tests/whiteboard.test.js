// Whiteboard API: access follows the board, changes merge element by element,
// incremental polling, presence, and strict element validation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorkerEnv, createUser } from './helpers/worker-env.js';
import { validWhiteboardElement } from '../server/api.js';

const rect = (x, extra = {}) => ({ type: 'rect', x, y: 10, w: 100, h: 50, color: '#25c19b', width: 2, z: 1, ...extra });

async function setup() {
  const w = await createWorkerEnv();
  const t = { alice: await createUser(w, 'alice'), bob: await createUser(w, 'bob'), eve: await createUser(w, 'eve'), vic: await createUser(w, 'vic') };
  const board = { id: 'board_1', title: 'Team', lists: [] };
  await w.api('PUT', '/api/board?boardId=board_1', t.alice, { data: board, updatedAt: 1 });
  await w.api('POST', '/api/share', t.alice, { boardId: 'board_1', username: 'bob', role: 'editor' });
  await w.api('POST', '/api/share', t.alice, { boardId: 'board_1', username: 'vic', role: 'viewer' });
  const get = (who, since = 0) => w.api('GET', `/api/whiteboard?boardId=board_1&since=${since}`, t[who]);
  const post = (who, changes) => w.api('POST', '/api/whiteboard', t[who], { boardId: 'board_1', changes });
  return { w, t, get, post };
}

test('owner and editors draw; viewers read; outsiders get nothing', async () => {
  const { get, post } = await setup();
  assert.equal((await post('alice', [{ id: 'e1', data: rect(0) }])).status, 200);
  assert.equal((await post('bob', [{ id: 'e2', data: rect(200) }])).status, 200);
  assert.equal((await post('vic', [{ id: 'e3', data: rect(400) }])).status, 403);
  assert.equal((await post('eve', [{ id: 'e4', data: rect(600) }])).status, 403);
  assert.equal((await get('eve')).status, 403);
  const seen = await get('vic');
  assert.equal(seen.status, 200);
  assert.deepEqual(seen.body.elements.map(e => e.id).sort(), ['e1', 'e2']);
  assert.equal(seen.body.role, 'viewer');
});

test('two people editing different elements never overwrite each other; polling returns only changes', async () => {
  const { get, post } = await setup();
  await post('alice', [{ id: 'a', data: rect(0) }, { id: 'b', data: rect(200) }]);
  const first = await get('bob');
  const rev = first.body.rev;
  await post('alice', [{ id: 'a', data: rect(5) }]);
  await post('bob', [{ id: 'b', data: rect(205) }, { id: 'a2', deleted: true }]);
  const changes = await get('bob', rev);
  assert.deepEqual(changes.body.elements.map(e => e.id).sort(), ['a', 'a2', 'b']);
  const all = await get('alice');
  assert.deepEqual(all.body.elements.map(e => [e.id, e.data.x]).sort(), [['a', 5], ['b', 205]]);

  await post('bob', [{ id: 'a', deleted: true }]);
  const afterDelete = await get('alice', changes.body.rev);
  assert.deepEqual(afterDelete.body.elements.map(e => [e.id, e.deleted]), [['a', true]]);
  assert.deepEqual((await get('alice')).body.elements.map(e => e.id), ['b']);
});

test('presence lists the other people who have the whiteboard open', async () => {
  const { get } = await setup();
  await get('alice');
  await get('bob');
  assert.deepEqual((await get('alice')).body.viewers, ['bob']);
});

test('elements are validated strictly', async () => {
  const { post } = await setup();
  assert.equal(validWhiteboardElement(rect(0)), true);
  assert.equal(validWhiteboardElement({ type: 'pen', x: 0, y: 0, color: '#000000', points: [[0, 0], [1, 1]] }), true);
  assert.equal(validWhiteboardElement({ type: 'note', x: 0, y: 0, w: 160, h: 120, color: '#000000', fill: '#ffd166', text: 'Hi', fontSize: 16 }), true);
  for (const bad of [
    rect(0, { type: 'script' }),
    rect(0, { color: 'red' }),
    rect(0, { onclick: 'x' }),
    rect(0, { x: 'NaN' }),
    rect(0, { width: 500 }),
    { type: 'pen', x: 0, y: 0, color: '#000000' },
    { type: 'text', x: 0, y: 0, color: '#000000', text: 'x'.repeat(6000) },
    { type: 'pen', x: 0, y: 0, color: '#000000', points: [[0, 0, 0]] },
  ]) assert.equal(validWhiteboardElement(bad), false, JSON.stringify(bad).slice(0, 80));
  assert.equal((await post('alice', [{ id: 'bad id!', data: rect(0) }])).status, 400);
  assert.equal((await post('alice', [{ id: 'x', data: rect(0, { color: 'javascript:1' }) }])).status, 400);
  assert.equal((await post('alice', new Array(301).fill({ id: 'x', deleted: true }))).status, 400);
});

test('deleting a board removes its whiteboard', async () => {
  const { w, t, post } = await setup();
  await post('alice', [{ id: 'e1', data: rect(0) }]);
  assert.equal((await w.api('DELETE', '/api/board?boardId=board_1', t.alice)).status, 200);
  assert.equal(w.sqlite.prepare('SELECT COUNT(*) AS n FROM whiteboard_elements').get().n, 0);
});
