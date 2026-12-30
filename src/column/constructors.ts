import type { Column, IndexColumn } from './type/builder.js';
import type { ColumnMetadata } from './type/metadata.js';
import { createColumn } from './util/create.js';

function column<T>(format: ColumnMetadata['format'], primary = false) {
  return createColumn<T>({ format, nullable: false, primary, unique: false, index: [] });
}

export const string = (): Column<string, 'nullable' | IndexColumn> => column('string');
export const number = (): Column<number, 'nullable' | IndexColumn> => column('number');
export const timestamp = (): Column<Date, 'nullable' | IndexColumn> => column('timestamp');
/** A boolean can be neither unique nor primary (too predictable). */
export const boolean = (): Column<boolean, 'nullable'> => column('boolean');
/** A uuid primary key, whose format can still be changed. */
export const primary = (): Column<string, 'string' | 'number' | 'timestamp'> =>
  column('uuid', true);
