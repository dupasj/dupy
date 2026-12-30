import type { FormatColumn } from './builder.js';

export type ColumnMetadata = {
  readonly name: string;
  /** `uuid` is the format of a primary key until another one is chosen. */
  readonly format: FormatColumn | 'uuid';
  /** The allowed values of an `enum` column. */
  readonly values?: readonly string[];
  readonly nullable: boolean;
  readonly primary: boolean;
  readonly unique: boolean;
  /** Names of the indexes this column belongs to. */
  readonly index: readonly string[];
};
