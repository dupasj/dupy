import type { Column, IndexColumn } from './type/builder.js';
import type { ColumnMetadata } from './type/metadata.js';
import { assertEnumValues } from './util/assert/enum-values.js';
import { createColumn } from './util/create.js';

function column<T>(format: ColumnMetadata['format'], primary = false) {
  return createColumn<T>({ format, nullable: false, primary, unique: false, index: [] });
}

export const string = (): Column<string, 'nullable' | IndexColumn> => column('string');
export const number = (): Column<number, 'nullable' | IndexColumn> => column('number');
export const timestamp = (): Column<Date, 'nullable' | IndexColumn> => column('timestamp');
/** A boolean can be neither unique nor primary (too predictable). */
export const boolean = (): Column<boolean, 'nullable'> => column('boolean');
const enumeration = <const V extends readonly [string, ...string[]]>(
  values: V,
): Column<V[number], 'nullable'> => {
  assertEnumValues(values);
  return createColumn<V[number]>({
    format: 'enum',
    values,
    nullable: false,
    primary: false,
    unique: false,
    index: [],
  });
};
// `enum` is a reserved word, so it can only be the exported name.
/** A string among `values`. Like a boolean, `.unique()` and `.primary()` are not offered. */
export { enumeration as enum };

/** A uuid primary key, whose format can still be changed. */
export const primary = (): Column<string, 'string' | 'number' | 'timestamp' | 'enum'> =>
  column('uuid', true);
