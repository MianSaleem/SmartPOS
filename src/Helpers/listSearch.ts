// Shared helpers for searching listing pages.
//
// Stores call these only when a search query is present: the unfiltered code
// paths (cursor/Mango pagination) stay untouched. A query fetches every row
// matching the store's normal selector, filters it here, then slices the
// requested page so `total_rows` always reflects the filtered count.

export function normalizeSearchQuery(query?: string | null): string {
  return (query || '').trim().toLowerCase();
}

// Collects the primitive values found at a dot path (`customer.name`,
// `taxes.name`, `subcategories.code`). Arrays are flattened at any level;
// objects at the leaf are ignored so e.g. `password` can never match.
function collectValues(value: any, parts: string[], out: string[]): void {
  if (value === null || value === undefined) return;
  if (Array.isArray(value)) {
    value.forEach(v => collectValues(v, parts, out));
    return;
  }
  if (parts.length === 0) {
    if (['string', 'number', 'boolean'].includes(typeof value)) out.push(String(value));
    return;
  }
  if (typeof value === 'object') {
    collectValues(value[parts[0]], parts.slice(1), out);
  }
}

export function matchesSearch(row: any, query: string, fields: string[]): boolean {
  const q = normalizeSearchQuery(query);
  if (!q) return true;
  return fields.some(field => {
    const values: string[] = [];
    collectValues(row, field.split('.'), values);
    return values.some(v => v.toLowerCase().includes(q));
  });
}

export function filterBySearch<T>(rows: T[], query: string, fields: string[]): T[] {
  if (!normalizeSearchQuery(query)) return rows;
  return rows.filter(row => matchesSearch(row, query, fields));
}

export function paginateRows<T>(rows: T[], page: number, limit: number) {
  const skip = Math.max(0, Math.floor(page * limit) - limit);
  return {
    rows: rows.slice(skip, skip + limit),
    total_rows: rows.length,
    offset: skip,
  };
}
