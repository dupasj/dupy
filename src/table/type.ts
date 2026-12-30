import type { ColumnDefinition, output } from '../column/type/builder.js';
import type { ColumnMetadata } from '../column/type/metadata.js';

/** The columns of a table, by name. */
export type Shape = Readonly<Record<string, ColumnDefinition>>;

/** The values of one row of a table declared with `S`. */
export type Row<S extends Shape> = {
  [N in keyof S]: NonNullable<S[N]> extends ColumnDefinition<infer T> ? T : never;
};

export interface TableMetadata {
  /** Name of the primary key column. */
  readonly fk: string | null;
  readonly columns: readonly ColumnMetadata[];
  column(col: string): ColumnMetadata | null;
  primary(): (ColumnMetadata & { readonly primary: true }) | null;
}

export interface Table<S extends Shape = Shape> extends TableMetadata {
  readonly name: string;
  readonly [output]?: () => Row<S>;
}

/** The row type of a table: `dupy.infer<typeof account>`. */
export type Infer<D extends Table> = D extends { readonly [output]?: () => infer R } ? R : never;
