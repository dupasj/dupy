import { isPrimary } from '../../column/util/is-primary.js';
import type { ColumnMetadata } from '../../column/type/metadata.js';
import type { TableMetadata } from '../type.js';

export function createTableMetadata(columns: readonly ColumnMetadata[]): TableMetadata {
  const primary = columns.find(isPrimary) ?? null;

  return {
    fk: primary?.name ?? null,
    columns,
    column: (col) => columns.find((column) => column.name === col) ?? null,
    primary: () => primary,
  };
}
