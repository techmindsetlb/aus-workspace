/* AUS Workspace — Three-way merge of a board (base = last synced version,
   local = this device, server = the newer version someone else saved).
   Changes made on different cards, lists or settings are all kept. Only when
   both sides changed the SAME card differently does the server version win,
   with the local version kept as a separate card right next to it.
   Pure functions, no DOM: tested in tests/merge.test.js.
   Classic script: shares one global scope with the other js/*.js files. */

function mergeClone(x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); }
function mergeSame(a, b) { return JSON.stringify(a ?? null) === JSON.stringify(b ?? null); }

// Card id -> { card, listId, prevId, order } (prevId: the card before it in its
// list; order: the ids of that list's cards).
function mergeIndexCards(board) {
  const map = new Map();
  for (const list of board?.lists || []) {
    const order = (list.cards || []).map(c => c.id);
    let prevId = null;
    for (const card of list.cards || []) {
      map.set(card.id, { card, listId: list.id, prevId, order });
      prevId = card.id;
    }
  }
  return map;
}

// The nearest card before `id` in its list that is also in `common`: inserting or
// deleting other cards around a card does not count as moving it.
function mergePrevAmong(entry, id, common) {
  for (let i = entry.order.indexOf(id) - 1; i >= 0; i--) if (common.has(entry.order[i])) return entry.order[i];
  return null;
}

function mergeListMeta(list) { const { cards, ...meta } = list; return meta; }

// Arrays of items with ids (custom fields, archive entries keyed by card id).
function mergeArrayById(base = [], local = [], server = [], keyOf = x => x?.id) {
  const b = new Map(base.map(x => [keyOf(x), x]));
  const l = new Map(local.map(x => [keyOf(x), x]));
  const result = server.map(x => mergeClone(x));
  const at = id => result.findIndex(x => keyOf(x) === id);
  for (const [id, lx] of l) {
    const bx = b.get(id), i = at(id);
    if (!bx && i === -1) result.push(mergeClone(lx));                         // added locally
    else if (bx && !mergeSame(lx, bx) && i !== -1 && mergeSame(result[i], bx)) result[i] = mergeClone(lx); // edited locally only
  }
  for (const [id, bx] of b) {
    const i = at(id);
    if (!l.has(id) && i !== -1 && mergeSame(result[i], bx)) result.splice(i, 1); // removed locally, untouched on server
  }
  return result;
}

/**
 * @returns {{ board: object, conflicts: number }} the merged board and how many
 *   cards were edited on both sides (each kept as a "your version" card).
 */
function mergeBoards(base, local, server) {
  const merged = mergeClone(server);
  let conflicts = 0;

  // Board-level settings: a local change wins only if the server left that setting alone.
  for (const key of new Set([...Object.keys(base || {}), ...Object.keys(local || {})])) {
    if (['id', 'owner', 'lists', 'archive', 'fields'].includes(key)) continue;
    if (!mergeSame(local[key], base[key]) && mergeSame(server[key], base[key])) {
      if (local[key] === undefined) delete merged[key]; else merged[key] = mergeClone(local[key]);
    }
  }
  for (const key of ['fields', 'archive']) {
    if (base?.[key] || local?.[key] || server?.[key]) {
      merged[key] = mergeArrayById(base?.[key], local?.[key], server?.[key], key === 'archive' ? x => x?.card?.id : x => x?.id);
    }
  }

  // Lists (title and other list settings; cards are merged separately below).
  const baseLists = new Map((base.lists || []).map(l => [l.id, l]));
  const localLists = new Map((local.lists || []).map(l => [l.id, l]));
  let lists = (server.lists || []).map(l => ({ ...mergeClone(mergeListMeta(l)), cards: [] }));
  const listAt = id => lists.findIndex(l => l.id === id);
  (local.lists || []).forEach((l, i) => {
    const b = baseLists.get(l.id), at = listAt(l.id);
    if (!b && at === -1) {                                   // list added locally: keep its position
      const prev = i > 0 ? listAt(local.lists[i - 1].id) : -1;
      lists.splice(prev + 1, 0, { ...mergeClone(mergeListMeta(l)), cards: [] });
    } else if (b && at !== -1 && !mergeSame(mergeListMeta(l), mergeListMeta(b))
               && mergeSame(mergeListMeta(server.lists.find(s => s.id === l.id)), mergeListMeta(b))) {
      lists[at] = { ...mergeClone(mergeListMeta(l)), cards: [] };   // renamed locally only
    }
  });
  for (const [id, b] of baseLists) {                         // list deleted locally, untouched on server
    const s = (server.lists || []).find(x => x.id === id);
    if (!localLists.has(id) && s && mergeSame(mergeListMeta(s), mergeListMeta(b))) lists = lists.filter(l => l.id !== id);
  }

  // Cards: decide each card's content and position independently.
  const B = mergeIndexCards(base), L = mergeIndexCards(local), S = mergeIndexCards(server);
  const common = new Set([...B.keys()].filter(id => L.has(id)));
  const placed = [];   // { card, listId, prevId, fromLocal, afterId }
  for (const id of new Set([...B.keys(), ...L.keys(), ...S.keys()])) {
    const b = B.get(id), l = L.get(id), s = S.get(id);
    const localEdited = !mergeSame(l?.card, b?.card);
    const serverEdited = !mergeSame(s?.card, b?.card);
    const localMoved = !!l && !!b && (l.listId !== b.listId
      || mergePrevAmong(l, id, common) !== mergePrevAmong(b, id, common));

    if (!l && !s) continue;                                  // gone on both sides
    if (b && !l) { if (serverEdited) placed.push({ ...s, fromLocal: false }); continue; } // removed here; kept only if edited there
    if (b && !s) { if (localEdited) placed.push({ ...l, fromLocal: true }); continue; }   // removed there; kept only if edited here
    if (!s) { placed.push({ ...l, fromLocal: true }); continue; }                          // new on this device
    if (!l) { placed.push({ ...s, fromLocal: false }); continue; }                         // new on the server

    const card = localEdited && !serverEdited ? l.card : s.card;
    const where = localMoved ? l : s;
    placed.push({ card, listId: where.listId, prevId: where.prevId, fromLocal: localMoved });
    if (localEdited && serverEdited && !mergeSame(l.card, s.card)) {
      conflicts++;
      const mine = mergeClone(l.card);
      mine.id = uid();
      mine.title = String(mine.title || 'Card').slice(0, 480) + ' (your version)';
      placed.push({ card: mine, listId: where.listId, afterId: id, fromLocal: true });
    }
  }

  // Server-placed cards keep the server's order; locally placed ones go after their
  // local predecessor; "your version" copies go right after the original.
  const fallbackListId = () => {
    if (!lists.length) lists.push({ id: uid(), title: 'Recovered', cards: [] });
    return lists[0].id;
  };
  const listOf = id => lists.find(l => l.id === id) || lists.find(l => l.id === fallbackListId());
  for (const list of server.lists || []) {
    for (const c of list.cards || []) {
      const p = placed.find(x => x.card.id === c.id && !x.fromLocal && !x.afterId);
      if (p) listOf(p.listId).cards.push(mergeClone(p.card));
    }
  }
  const localOrder = [...L.keys()];
  const pending = placed.filter(p => (p.fromLocal || !S.has(p.card.id)) && !p.afterId)
    .sort((a, b) => localOrder.indexOf(a.card.id) - localOrder.indexOf(b.card.id));
  for (const p of pending) {
    const list = listOf(p.listId);
    if (list.cards.some(c => c.id === p.card.id)) continue;
    const after = p.prevId ? list.cards.findIndex(c => c.id === p.prevId) : -1;
    list.cards.splice(after + 1, 0, mergeClone(p.card));
  }
  for (const p of placed.filter(x => x.afterId)) {
    const list = lists.find(l => l.cards.some(c => c.id === p.afterId)) || listOf(p.listId);
    const at = list.cards.findIndex(c => c.id === p.afterId);
    list.cards.splice(at + 1, 0, mergeClone(p.card));
  }

  merged.lists = lists;
  return { board: merged, conflicts };
}
