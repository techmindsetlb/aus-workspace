// End-to-end sync tests: real frontend code on simulated devices, talking to
// the real worker backed by an in-memory SQLite database.
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFrontend } from './helpers/frontend.js';
import { createWorkerEnv, createUser, WORKER_URL } from './helpers/worker-env.js';

const tick = () => new Promise(r => setTimeout(r, 5)); // keep Date.now() strictly increasing between steps

/** A browser on which `username` is logged in. Pass `storage` to reuse a device's localStorage. */
function device(w, username, token, storage) {
  // d.onFetch lets a test act "during" a request, e.g. keep editing while a push is in flight.
  const d = loadFrontend({ fetch: (url, init) => { d.onFetch?.(url, init); return w.fetch(url, init); }, storage });
  d.storage.set('aus-auth', JSON.stringify({ token, username }));
  const settingsKey = `aus-settings:${username.toLowerCase()}`;
  if (!d.storage.has(settingsKey)) {
    d.storage.set(settingsKey, JSON.stringify({ theme: 'midnight', syncEnabled: true }));
  }
  d.run('loadAuth(); reloadAccountWorkspace(); syncSettings(); SYNC.state = "synced"; true');
  d.get = expr => JSON.parse(d.run(`JSON.stringify(${expr})`) ?? 'null');
  d.push = () => d.run('syncPush()');
  d.pull = () => d.run('syncPull()');
  d.boardTitles = () => d.get('state.boards.map(b => b.title)').sort();
  d.board = title => d.get(`state.boards.find(b => b.title === ${JSON.stringify(title)})`);
  /** Create a board with one list and one card, as the UI would, and save it. */
  d.createBoard = title => d.run(`(() => {
    const board = { id: uid(), title: ${JSON.stringify(title)}, icon: '📋', color: 'mint', bg: 'default', fields: [], owner: AUTH.username,
      lists: [{ id: uid(), title: 'To Do', cards: [{ id: uid(), title: 'First card' }] }] };
    state.boards.push(board); save(); return board.id;
  })()`);
  /** Rename the first card of a board (an ordinary local edit) and save. */
  d.editCard = (boardId, title) => d.run(`(() => {
    state.boards.find(b => b.id === ${JSON.stringify(boardId)}).lists[0].cards[0].title = ${JSON.stringify(title)}; save();
  })()`);
  d.deleteBoard = boardId => d.run(`state.boards = state.boards.filter(b => b.id !== ${JSON.stringify(boardId)}); save();`);
  d.dirty = () => d.get('boardMeta().dirtyBoards || {}');
  return d;
}

async function setup(...names) {
  const w = await createWorkerEnv();
  const tokens = {};
  for (const name of names) tokens[name] = await createUser(w, name);
  const serverBoard = id => {
    const row = w.sqlite.prepare('SELECT data, updated_at FROM boards WHERE board_id = ?').get(id);
    return row ? { ...JSON.parse(row.data), updatedAt: row.updated_at } : null;
  };
  return { w, tokens, serverBoard };
}

test('a board created on one device reaches the owner\'s other device', async () => {
  const { w, tokens, serverBoard } = await setup('alice');
  const laptop = device(w, 'alice', tokens.alice);
  const phone = device(w, 'alice', tokens.alice);
  const id = laptop.createBoard('Roadmap');
  await laptop.push();
  assert.equal(serverBoard(id).title, 'Roadmap');
  assert.deepEqual(laptop.dirty(), {});
  await phone.pull();
  assert.deepEqual(phone.boardTitles(), ['Roadmap']);
});

test('edits on a shared board flow both ways', async () => {
  const { w, tokens, serverBoard } = await setup('alice', 'bob');
  const alice = device(w, 'alice', tokens.alice);
  const bob = device(w, 'bob', tokens.bob);
  const id = alice.createBoard('Team');
  await alice.push();
  assert.equal((await w.api('POST', '/api/share', tokens.alice, { boardId: id, username: 'bob', role: 'editor' })).status, 200);

  await bob.pull();
  assert.deepEqual(bob.boardTitles(), ['Team']);
  assert.equal(bob.get(`boardRoles[${JSON.stringify(id)}]`), 'editor');

  await tick(); bob.editCard(id, 'Edited by Bob'); await bob.push();
  assert.equal(serverBoard(id).lists[0].cards[0].title, 'Edited by Bob');
  await alice.pull();
  assert.equal(alice.board('Team').lists[0].cards[0].title, 'Edited by Bob');
});

test('two people editing different cards of the same board at once: both edits kept, no copies', async () => {
  const { w, tokens, serverBoard } = await setup('alice', 'bob');
  const alice = device(w, 'alice', tokens.alice);
  const bob = device(w, 'bob', tokens.bob);
  const id = alice.createBoard('Team');
  alice.run(`(() => { const b = state.boards[0]; b.lists[0].cards.push({ id: uid(), title: 'Second card' }); save(); })()`);
  await alice.push();
  await w.api('POST', '/api/share', tokens.alice, { boardId: id, username: 'bob', role: 'editor' });
  await bob.pull();

  await tick(); bob.run(`(() => { state.boards[0].lists[0].cards[1].title = 'Second card, edited by Bob'; save(); })()`);
  await tick(); alice.editCard(id, 'First card, edited by Alice'); await alice.push();
  await bob.push(); // stale base: rejected, merged, pushed again

  const titles = board => board.lists[0].cards.map(c => c.title);
  assert.deepEqual(titles(serverBoard(id)), ['First card, edited by Alice', 'Second card, edited by Bob']);
  assert.equal(bob.get('state.boards').length, 1, 'no conflict copy');
  await alice.pull();
  assert.deepEqual(titles(alice.board('Team')), ['First card, edited by Alice', 'Second card, edited by Bob']);
  assert.deepEqual(bob.dirty(), {});
});

test('the same card edited by two people at once: server version shown, the other kept beside it', async () => {
  const { w, tokens, serverBoard } = await setup('alice', 'bob');
  const alice = device(w, 'alice', tokens.alice);
  const bob = device(w, 'bob', tokens.bob);
  const id = alice.createBoard('Team');
  await alice.push();
  await w.api('POST', '/api/share', tokens.alice, { boardId: id, username: 'bob', role: 'editor' });
  await bob.pull();

  // Bob edits first but pushes last, so his push is based on a stale revision.
  await tick(); bob.editCard(id, 'Bob version');
  await tick(); alice.editCard(id, 'Alice version'); await alice.push();
  await bob.push();

  const titles = board => board.lists[0].cards.map(c => c.title);
  assert.deepEqual(titles(serverBoard(id)), ['Alice version', 'Bob version (your version)']);
  assert.deepEqual(titles(bob.board('Team')), ['Alice version', 'Bob version (your version)']);
  assert.equal(bob.get('state.boards').length, 1, 'no whole-board copy');

  // Further syncs must settle: nothing duplicated again, nothing left dirty.
  await bob.push(); await bob.pull(); await bob.push();
  assert.deepEqual(titles(serverBoard(id)), ['Alice version', 'Bob version (your version)']);
  assert.deepEqual(bob.dirty(), {});
});

test('an edit made while a push is in flight is not lost', async () => {
  const { w, tokens, serverBoard } = await setup('alice');
  const laptop = device(w, 'alice', tokens.alice);
  const first = laptop.createBoard('First');
  const second = laptop.createBoard('Second');
  await laptop.push();

  // While the first board's push is in flight, edit both that board and another one.
  await tick(); laptop.editCard(first, 'first edit');
  let edited = false;
  laptop.onFetch = () => {
    if (edited) return;
    edited = true;
    laptop.editCard(first, 'first board, edited again mid-push');
    laptop.editCard(second, 'second board, edited mid-push');
  };
  await laptop.push();
  laptop.onFetch = null;
  await laptop.push(); // whatever is still queued goes out now
  assert.equal(serverBoard(first).lists[0].cards[0].title, 'first board, edited again mid-push');
  assert.equal(serverBoard(second).lists[0].cards[0].title, 'second board, edited mid-push');
  assert.deepEqual(laptop.dirty(), {});
});

test('offline edits survive a pull when someone else changed the same board', async () => {
  const { w, tokens, serverBoard } = await setup('alice', 'bob');
  const alice = device(w, 'alice', tokens.alice);
  const bob = device(w, 'bob', tokens.bob);
  const id = alice.createBoard('Team');
  await alice.push();
  await w.api('POST', '/api/share', tokens.alice, { boardId: id, username: 'bob' });
  await bob.pull();

  // Bob edits while offline (no push), Alice edits and syncs; later Bob's periodic pull runs.
  await tick(); bob.editCard(id, 'Bob offline edit');
  await tick(); alice.editCard(id, 'Alice edit'); await alice.push();
  await bob.pull();

  assert.deepEqual(bob.board('Team').lists[0].cards.map(c => c.title), ['Alice edit', 'Bob offline edit (your version)']);
  assert.deepEqual(serverBoard(id).lists[0].cards.map(c => c.title), ['Alice edit', 'Bob offline edit (your version)']);
});

test('a collaborator cannot resurrect a board the owner deleted', async () => {
  const { w, tokens, serverBoard } = await setup('alice', 'bob');
  const alice = device(w, 'alice', tokens.alice);
  const bob = device(w, 'bob', tokens.bob);
  const id = alice.createBoard('Team');
  await alice.push();
  await w.api('POST', '/api/share', tokens.alice, { boardId: id, username: 'bob' });
  await bob.pull();

  await tick(); alice.deleteBoard(id); await alice.push();
  await tick(); bob.editCard(id, 'Bob edit after deletion'); await bob.push();
  assert.equal(serverBoard(id), null, 'not recreated (and not re-owned by Bob)');
  await bob.pull();
  assert.ok(!bob.get('state.boards').some(b => b.id === id));
});

test('a board deleted on one device disappears from the owner\'s other device', async () => {
  const { w, tokens, serverBoard } = await setup('alice');
  const laptop = device(w, 'alice', tokens.alice);
  const phone = device(w, 'alice', tokens.alice);
  const id = laptop.createBoard('Old project');
  await laptop.push();
  await phone.pull();
  assert.deepEqual(phone.boardTitles(), ['Old project']);

  await tick(); laptop.deleteBoard(id); await laptop.push();
  assert.equal(serverBoard(id), null);
  await phone.pull();
  assert.deepEqual(phone.boardTitles(), []);
  await phone.push(); // and the phone does not resurrect it
  assert.equal(serverBoard(id), null);
});

test('an offline edit to a board deleted elsewhere does not resurrect it', async () => {
  const { w, tokens, serverBoard } = await setup('alice');
  const laptop = device(w, 'alice', tokens.alice);
  const phone = device(w, 'alice', tokens.alice);
  const id = laptop.createBoard('Old project');
  await laptop.push();
  await phone.pull();

  await tick(); laptop.deleteBoard(id); await laptop.push();
  await tick(); phone.editCard(id, 'edited while the board was being deleted');
  await phone.push();
  assert.equal(serverBoard(id), null, 'deleted board stays deleted on the server');
  await phone.pull();
  assert.ok(!phone.boardTitles().includes('Old project'), 'the deleted board is gone from the phone');
  assert.ok(phone.get('state.boards').some(b => b.lists?.[0]?.cards?.[0]?.title === 'edited while the board was being deleted'),
    'the phone\'s unsynced edit is kept as a copy rather than lost');
});

test('unsharing removes the board from the other user\'s device', async () => {
  const { w, tokens } = await setup('alice', 'bob');
  const alice = device(w, 'alice', tokens.alice);
  const bob = device(w, 'bob', tokens.bob);
  const id = alice.createBoard('Team');
  await alice.push();
  await w.api('POST', '/api/share', tokens.alice, { boardId: id, username: 'bob' });
  await bob.pull();
  assert.deepEqual(bob.boardTitles(), ['Team']);

  await w.api('DELETE', `/api/share?boardId=${id}&username=bob`, tokens.alice);
  await bob.pull();
  assert.deepEqual(bob.boardTitles(), []);
});

test('a viewer\'s local edits are never pushed', async () => {
  const { w, tokens, serverBoard } = await setup('alice', 'bob');
  const alice = device(w, 'alice', tokens.alice);
  const bob = device(w, 'bob', tokens.bob);
  const id = alice.createBoard('Read only');
  await alice.push();
  await w.api('POST', '/api/share', tokens.alice, { boardId: id, username: 'bob', role: 'viewer' });
  await bob.pull();
  assert.equal(bob.get(`boardRoles[${JSON.stringify(id)}]`), 'viewer');

  await tick(); bob.editCard(id, 'viewer tampering'); await bob.push();
  assert.equal(serverBoard(id).lists[0].cards[0].title, 'First card');
});

test('switching accounts on one browser never mixes their boards', async () => {
  const { w, tokens } = await setup('alice', 'bob');
  const storage = new Map();
  const asAlice = device(w, 'alice', tokens.alice, storage);
  asAlice.createBoard('Alice private');
  await asAlice.push();

  // Log out (as the UI does), then Bob logs in on the same browser.
  asAlice.run('clearAuth(); syncSettings();');
  const asBob = device(w, 'bob', tokens.bob, storage);
  assert.deepEqual(asBob.boardTitles(), []);
  await asBob.pull();
  assert.deepEqual(asBob.boardTitles(), []);
  asBob.createBoard('Bob private');
  await asBob.push();

  // Back to Alice: only her board.
  const aliceAgain = device(w, 'alice', tokens.alice, storage);
  await aliceAgain.pull();
  assert.deepEqual(aliceAgain.boardTitles(), ['Alice private']);
});

test('session tokens are stored hashed and still authenticate', async () => {
  const { w, tokens } = await setup('alice');
  const stored = w.sqlite.prepare('SELECT token FROM sessions').all().map(r => r.token);
  assert.equal(stored.length, 1);
  assert.notEqual(stored[0], tokens.alice);
  assert.match(stored[0], /^sha256:[0-9a-f]{64}$/);
  assert.equal((await w.api('GET', '/api/me', tokens.alice)).body.username, 'alice');
  assert.equal((await w.api('GET', '/api/me', stored[0])).status, 401, 'the stored hash is not itself a credential');
});
