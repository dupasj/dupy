import type { ColumnMetadata } from '../../column/type/metadata.js';
import { isPrimary } from '../../column/util/is-primary.js';
import type { TableMetadata } from '../type.js';

/** Describes `columns`, including the ones added to the array later. */
export function createTableMetadata(columns: readonly ColumnMetadata[]): TableMetadata {
  const primary = () => columns.find(isPrimary) ?? null;

  return Object.freeze({
    get fk() {
      return primary()?.name ?? null;
    },
    columns,
    column: (col: string) => columns.find((column) => column.name === col) ?? null,
    primary,
  });
}
