const REMOVED_APP_SECTIONS = new Set(["news", "reports", "notifications"]);

export function isAppSection(key: string): boolean {
  return !REMOVED_APP_SECTIONS.has(key);
}

export function canReorderSection(key: string): boolean {
  return isAppSection(key);
}

type Orderable = { id: string; key: string; sort_order: number };

/** App list order shown to users and Admin: removed and floating sections excluded. */
export function orderedSections<T extends Orderable>(rows: T[]): T[] {
  return rows
    .map((row, index) => ({ row, index }))
    .filter(({ row }) => canReorderSection(row.key))
    .sort((a, b) => a.row.sort_order - b.row.sort_order || a.index - b.index)
    .map(({ row }) => row);
}

/**
 * Moves one heading up (-1) or down (+1) among the headings Admin can see,
 * returning only the rows whose sort_order must change.
 */
export function moveSection(rows: Orderable[], id: string, dir: -1 | 1): { id: string; sort_order: number }[] {
  const list = orderedSections(rows);
  const i = list.findIndex((r) => r.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return [];
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next
    .map((row, index) => ({ id: row.id, sort_order: (index + 1) * 10, old: row.sort_order }))
    .filter((row) => row.sort_order !== row.old)
    .map(({ id: rowId, sort_order }) => ({ id: rowId, sort_order }));
}
