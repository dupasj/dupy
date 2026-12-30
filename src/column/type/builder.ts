export type FormatColumn = 'string' | 'number' | 'boolean' | 'timestamp';
export type IndexColumn = 'primary' | 'unique';
export type Modifier = 'nullable' | IndexColumn | Exclude<FormatColumn, 'boolean'>;

interface Modifiers<K extends Modifier> {
  /** Columns are NOT NULL unless this is called. */
  nullable(): ColumnBuilder<Exclude<K, 'nullable' | 'primary'>>;
  primary(): ColumnBuilder<Exclude<K, 'nullable' | IndexColumn>>;
  unique(): ColumnBuilder<Exclude<K, IndexColumn>>;
  /** Columns given the same index name share one composite index. */
  index(index: string): ColumnBuilder<K>;
  string(): ColumnBuilder<Exclude<K, FormatColumn>>;
  number(): ColumnBuilder<Exclude<K, FormatColumn>>;
  timestamp(): ColumnBuilder<Exclude<K, FormatColumn>>;
}

/** A column being declared, exposing only the modifiers still allowed on it. */
export type ColumnBuilder<K extends Modifier = Modifier> = Pick<Modifiers<K>, K | 'index'>;
