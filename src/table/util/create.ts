import type { ColumnDraft, ColumnMetadata } from '../../column/type/metadata.js';
import { createColumn } from '../../column/util/create.js';
import type { TableConstructor } from '../type.js';
import { createTableMetadata } from './metadata.js';

export function createTableBuilder() {
  const columns: ColumnDraft[] = [];
  const metadata = createTableMetadata(columns);

  function add(name: string, format: ColumnMetadata['format'], primary = false) {
    const draft: ColumnDraft = { name, format, nullable: false, primary, unique: false, index: [] };
    const builder = createColumn(draft, metadata);
    columns.push(draft);
    return builder;
  }

  const table: TableConstructor = {
    string: (col) => add(col, 'string'),
    number: (col) => add(col, 'number'),
    timestamp: (col) => add(col, 'timestamp'),
    boolean: (col) => add(col, 'boolean'),
    primary: (col = 'uuid') => add(col, 'uuid', true),
  };

  return { table, metadata };
}
