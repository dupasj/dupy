import type { ColumnMetadata } from '../type/metadata.js';

export const isPrimary = (
  column: ColumnMetadata,
): column is ColumnMetadata & { readonly primary: true } => column.primary;
