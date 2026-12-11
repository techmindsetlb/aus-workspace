// Unit tests for the three-way board merge (js/merge.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadFrontend } from './helpers/frontend.js';

const app = loadFrontend();
const merge = (base, local, server) => JSON.parse(app.run(
  `JSON.stringify(mergeBoards(${JSON.stringify(base)}, ${JSON.stringify(local)}, ${JSON.stringify(server)}))`));

const card = (id, title, extra = {}) => ({ id, title, ...extra });
const base = () => ({
  id: 'b1', title: 'Team', bg: 'default', owner: 'alice',
  lists: [
    { id: 'todo', title: 'To Do', cards: [card('c1', 'One'), card('c2', 'Two'), card('c3', 'Three')] },
    { id: 'done', title: 'Done', cards: [] },
  ],
});
const titles = board => board.lists.map(l => `${l.title}: ${l.cards.map(c => c.title).join(', ')}`);

test('edits to different cards are both kept', () => {
  const local = base(); local.lists[0].cards[0].title = 'One (local)';
  const server = base(); server.lists[0].cards[2].title = 'Three (server)';
  const { board, conflicts } = merge(base(), local, server);
  assert.equal(conflicts, 0);
  assert.deepEqual(titles(board), ['To Do: One (local), Two, Three (server)', 'Done: ']);
});

test('a card moved here and edited there gets both changes', () => {
  const local = base(); local.lists[1].cards.push(local.lists[0].cards.splice(1, 1)[0]); // move Two to Done
  const server = base(); server.lists[0].cards[1].desc = 'notes from server';
  const { board, conflicts } = merge(base(), local, server);
  assert.equal(conflicts, 0);
  assert.deepEqual(titles(board), ['To Do: One, Three', 'Done: Two']);
  assert.equal(board.lists[1].cards[0].desc, 'notes from server');
});

test('the same card edited on both sides: server wins, local kept next to it', () => {
  const local = base(); local.lists[0].cards[1].title = 'Two (local)';
  const server = base(); server.lists[0].cards[1].title = 'Two (server)';
  const { board, conflicts } = merge(base(), local, server);
  assert.equal(conflicts, 1);
  assert.deepEqual(titles(board), ['To Do: One, Two (server), Two (local) (your version), Three', 'Done: ']);
  assert.notEqual(board.lists[0].cards[2].id, 'c2', 'the copy has its own id');
});

test('cards and lists added on both sides are all kept', () => {
  const local = base(); local.lists[0].cards.push(card('n1', 'Local new'));
  local.lists.splice(1, 0, { id: 'doing', title: 'Doing', cards: [card('n2', 'In new list')] });
  const server = base(); server.lists[1].cards.push(card('n3', 'Server new'));
  const { board } = merge(base(), local, server);
  assert.deepEqual(titles(board), ['To Do: One, Two, Three, Local new', 'Doing: In new list', 'Done: Server new']);
});

test('deleting a card here does not undo an edit made to it there', () => {
  const local = base(); local.lists[0].cards.splice(0, 1);
  const server = base(); server.lists[0].cards[0].title = 'One (edited)';
  assert.deepEqual(titles(merge(base(), local, server).board)[0], 'To Do: One (edited), Two, Three');
  const plain = base(); // unedited on the server: the deletion applies
  assert.deepEqual(titles(merge(base(), local, plain).board)[0], 'To Do: Two, Three');
});

test('archiving here and editing another card there both apply', () => {
  const local = base(); const [c] = local.lists[0].cards.splice(0, 1);
  local.archive = [{ card: c, fromList: 'To Do', at: 1 }];
  const server = base(); server.lists[0].cards[2].title = 'Three (server)';
  const { board } = merge(base(), local, server);
  assert.deepEqual(titles(board)[0], 'To Do: Two, Three (server)');
  assert.deepEqual(board.archive.map(a => a.card.id), ['c1']);
});

test('board settings: a local change wins unless the server changed the same setting', () => {
  const local = base(); local.bg = 'ocean'; local.title = 'Local title';
  const server = base(); server.title = 'Server title';
  const { board } = merge(base(), local, server);
  assert.equal(board.bg, 'ocean');
  assert.equal(board.title, 'Server title');
});

test('a list renamed here and reordered there', () => {
  const local = base(); local.lists[1].title = 'Finished';
  const server = base(); server.lists[0].cards.reverse();
  assert.deepEqual(titles(merge(base(), local, server).board), ['To Do: Three, Two, One', 'Finished: ']);
});
