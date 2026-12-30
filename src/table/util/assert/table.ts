import type { TableMetadata } from '../../type.js';

/** Checks that need the whole table, since a modifier can follow another column. */
export function assertValidTable(table: string, definition: TableMetadata) {
  const { columns } = definition;
  if (columns.length === 0) throw new Error(`Table "${table}" has no column`);

  const indexes = new Map<string, string[]>();
  for (const { name, primary, unique, index } of columns) {
    const constraint = primary ? `${table}_pkey` : unique ? `${table}_${name}_unique` : null;
    if (constraint && constraint.length > 63) {
      throw new Error(`Constraint name "${constraint}" is longer than 63 characters`);
    }
    for (const indexName of index) {
      indexes.set(indexName, [...(indexes.get(indexName) ?? []), name]);
    }
  }

  const covered = new Map<string, string>();
  for (const [indexName, names] of indexes) {
    const column = definition.column(names[0]!);
    if (names.length === 1 && (column?.primary || column?.unique)) {
      throw new Error(`Index "${indexName}" is redundant: "${column.name}" is already indexed`);
    }

    const key = names.join(',');
    const twin = covered.get(key);
    if (twin) throw new Error(`Index "${indexName}" is redundant with index "${twin}"`);
    covered.set(key, indexName);
  }
}
