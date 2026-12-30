import type { ColumnMetadata } from './metadata.js';

export type FormatColumn = 'string' | 'number' | 'boolean' | 'timestamp' | 'enum';
export type IndexColumn = 'primary' | 'unique';
export type Modifier = 'nullable' | IndexColumn | Exclude<FormatColumn, 'boolean'>;

/** Never exists at runtime: carries the value type of a column or a table. */
export declare const output: unique symbol;

/** What a table needs from a column, whichever modifiers it still allows. */
export interface ColumnDefinition<T = unknown> {
  readonly metadata: Omit<ColumnMetadata, 'name'>;
  readonly [output]?: () => T;
}

interface Modifiers<T, K extends Modifier> {
  /** Columns are NOT NULL unless this is called. */
  nullable(): Column<T | null, Exclude<K, 'nullable' | 'primary'>>;
  primary(): Column<T, Exclude<K, 'nullable' | IndexColumn>>;
  unique(): Column<T, Exclude<K, IndexColumn>>;
  /** Columns given the same index name share one composite index. */
  index(index: string): Column<T, K>;
  string(): Column<string, Exclude<K, FormatColumn>>;
  number(): Column<number, Exclude<K, FormatColumn>>;
  timestamp(): Column<Date, Exclude<K, FormatColumn>>;
  enum<const V extends readonly [string, ...string[]]>(
    values: V,
  ): Column<V[number], Exclude<K, FormatColumn>>;
}

/** An immutable column, exposing only the modifiers still allowed on it. */
export type Column<T = unknown, K extends Modifier = Modifier> = ColumnDefinition<T> &
  Pick<Modifiers<T, K>, K | 'index'>;
