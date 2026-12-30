export type SyncOrAsync<T> = T | Promise<T>;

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

export interface TableConstructor {
  string(col: string): ColumnBuilder<'nullable' | IndexColumn>;
  number(col: string): ColumnBuilder<'nullable' | IndexColumn>;
  timestamp(col: string): ColumnBuilder<'nullable' | IndexColumn>;
  /** A boolean can be neither unique nor primary (too predictable). */
  boolean(col: string): ColumnBuilder<'nullable'>;
  /** A uuid primary key, whose format can still be changed. */
  primary(col?: string): ColumnBuilder<'string' | 'number' | 'timestamp'>;
}

/** A column of a created table. It is frozen. */
export type ColumnMetadata = {
  readonly name: string;
  /** `uuid` is the format of a primary key until another one is chosen. */
  readonly format: FormatColumn | 'uuid';
  readonly nullable: boolean;
  readonly primary: boolean;
  readonly unique: boolean;
  /** Names of the indexes this column belongs to. */
  readonly index: readonly string[];
};

export interface TableDefinition {
  /** Name of the primary key column. */
  readonly fk: string | null;
  readonly columns: readonly ColumnMetadata[];
  column(col: string): ColumnMetadata | null;
  primary(): (ColumnMetadata & { readonly primary: true }) | null;
}

export interface Project {
  table(
    name: string,
    define: (table: TableConstructor) => SyncOrAsync<void>,
  ): Promise<TableDefinition>;
}
