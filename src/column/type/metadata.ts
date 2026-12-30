import type { FormatColumn } from './builder.js';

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

/** A column that is still being declared. */
export type ColumnDraft = {
  -readonly [K in Exclude<keyof ColumnMetadata, 'index'>]: ColumnMetadata[K];
} & { index: string[] };
