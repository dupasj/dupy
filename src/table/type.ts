import type { ColumnBuilder, IndexColumn } from '../column/type/builder.js';
import type { ColumnMetadata } from '../column/type/metadata.js';

export interface TableConstructor {
  string(col: string): ColumnBuilder<'nullable' | IndexColumn>;
  number(col: string): ColumnBuilder<'nullable' | IndexColumn>;
  timestamp(col: string): ColumnBuilder<'nullable' | IndexColumn>;
  /** A boolean can be neither unique nor primary (too predictable). */
  boolean(col: string): ColumnBuilder<'nullable'>;
  /** A uuid primary key, whose format can still be changed. */
  primary(col?: string): ColumnBuilder<'string' | 'number' | 'timestamp'>;
}

export interface TableMetadata {
  /** Name of the primary key column. */
  readonly fk: string | null;
  readonly columns: readonly ColumnMetadata[];
  column(col: string): ColumnMetadata | null;
  primary(): (ColumnMetadata & { readonly primary: true }) | null;
}
