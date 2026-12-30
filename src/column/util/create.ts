import type { TableMetadata } from '../../table/type.js';
import { assertNoPrimary } from '../../table/util/assert/no-primary.js';
import { assertIdentifier } from '../../util/assert/identifier.js';
import type { ColumnBuilder } from '../type/builder.js';
import type { ColumnDraft } from '../type/metadata.js';
import { isKeyable } from './is-keyable.js';
import { isNameMatching } from './name-matching.js';

/** Returns the builder of a column about to be added to `table`. */
export function createColumn(metadata: ColumnDraft, table: TableMetadata): ColumnBuilder {
  const { name } = metadata;

  assertIdentifier('Column', name);
  if (table.columns.some((column) => isNameMatching(column.name, name))) {
    throw new Error(`Column "${name}" already exists`);
  }
  if (metadata.primary) assertNoPrimary(table);

  // The types narrow each returned value, but a column kept in a variable still
  // has its wider type, so the same rules are checked here.
  function check(allowed: boolean, action: string) {
    if (!allowed) throw new Error(`Column "${name}" cannot be ${action}`);
  }

  const as = (format: 'string' | 'number' | 'timestamp') => () => {
    check(metadata.format === 'uuid', `changed to ${format}`);
    metadata.format = format;
    return builder;
  };

  const builder: ColumnBuilder = {
    nullable() {
      check(!metadata.nullable && !metadata.primary, 'made nullable');
      metadata.nullable = true;
      return builder;
    },
    primary() {
      check(isKeyable(metadata) && !metadata.nullable, 'made primary');
      assertNoPrimary(table);
      metadata.primary = true;
      return builder;
    },
    unique() {
      check(isKeyable(metadata), 'made unique');
      metadata.unique = true;
      return builder;
    },
    index(index) {
      assertIdentifier('Index', index);
      check(!metadata.index.includes(index), `added to index "${index}" twice`);
      const clash = table.columns
        .flatMap((column) => column.index)
        .find((other) => other !== index && isNameMatching(other, index));
      if (clash) throw new Error(`Index "${index}" differs from "${clash}" only in case`);
      metadata.index.push(index);
      return builder;
    },
    string: as('string'),
    number: as('number'),
    timestamp: as('timestamp'),
  };
  return builder;
}
