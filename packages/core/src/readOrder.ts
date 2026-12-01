// The order of each notebook in Read, and which notes were taken out of it. Stored in
// grail-review.json as { [notebook]: { order, removed } }, where '' is the main notebook and any
// other key is a tag. Notes not in `order` yet (new ones) follow the ordered ones, oldest first.

export interface ReadOrder {
  order: string[]
  removed: string[]
}
export type ReadOrders = Record<string, ReadOrder>

export const EMPTY_READ_ORDER: ReadOrder = { order: [], removed: [] }

type Orderable = { id: string; created: number }

/** Reads grail-review.json. Older files held a single order for the main notebook. */
export function parseReadOrders(raw: unknown): ReadOrders {
  if (!raw || typeof raw !== 'object') return {}
  const old = raw as Partial<ReadOrder>
  if (Array.isArray(old.order) || Array.isArray(old.removed)) {
    return { '': { order: old.order ?? [], removed: old.removed ?? [] } }
  }
  return raw as ReadOrders
}

/** The ids of `notes` in Read order. Taken-out notes and ids of notes that no longer exist are left out. */
export function orderedIds(notes: Orderable[], state: ReadOrder): string[] {
  const exists = new Set(notes.map((note) => note.id))
  const removed = new Set(state.removed)
  const ids = [...new Set(state.order)].filter((id) => exists.has(id) && !removed.has(id))
  const ordered = new Set(ids)
  const unordered = notes
    .filter((note) => !ordered.has(note.id) && !removed.has(note.id))
    .sort((a, b) => a.created - b.created)
  return [...ids, ...unordered.map((note) => note.id)]
}

/** Swaps a note with its neighbour above (-1) or below (1). Does nothing at either end. */
export function moveInRead(notes: Orderable[], state: ReadOrder, id: string, direction: -1 | 1): ReadOrder {
  const ids = orderedIds(notes, state)
  const from = ids.indexOf(id)
  const to = from + direction
  if (from < 0 || to < 0 || to >= ids.length) return state
  ;[ids[from], ids[to]] = [ids[to], ids[from]]
  return { ...state, order: ids }
}

/** Moves a note to position `index` among the others (clamped to the list). */
export function placeInRead(notes: Orderable[], state: ReadOrder, id: string, index: number): ReadOrder {
  const ids = orderedIds(notes, state).filter((other) => other !== id)
  ids.splice(Math.max(0, Math.min(index, ids.length)), 0, id)
  return { ...state, order: ids }
}

export const takeOutOfRead = (state: ReadOrder, id: string): ReadOrder => ({
  ...state,
  removed: [...new Set([...state.removed, id])],
})

export const putBackInRead = (state: ReadOrder, id: string): ReadOrder => ({
  ...state,
  removed: state.removed.filter((other) => other !== id),
})
