import { isNameMatching } from '../../column/util/name-matching.js';
import { assertIdentifier } from '../../util/assert/identifier.js';
import type { Shape, Table } from '../type.js';
import { assertValidTable } from './assert/table.js';
import { createTableMetadata } from './metadata.js';

export function table<S extends Shape>(name: string, shape: S): Table<S> {
  assertIdentifier('Table', name);

  const columns = Object.freeze(
    // An optional column of the shape may be present and set to `undefined`.
    Object.entries(shape).flatMap(([column, definition]) => {
      if (definition === undefined) return [];
      assertIdentifier('Column', column);
      return [Object.freeze({ name: column, ...definition.metadata })];
    }),
  );
  for (const [i, { name: column }] of columns.entries()) {
    if (columns.slice(0, i).some((other) => isNameMatching(other.name, column))) {
      throw new Error(`Column "${column}" already exists`);
    }
  }

  const definition: Table<S> = Object.freeze({ name, ...createTableMetadata(columns) });
  assertValidTable(definition);
  return definition;
}
