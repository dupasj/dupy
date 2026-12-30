import { assertValidTable } from '../table/util/assert/table.js';
import { createTableBuilder } from '../table/util/create.js';
import { createTableMetadata } from '../table/util/metadata.js';
import { assertIdentifier } from '../util/assert/identifier.js';
import type { Project } from './type.js';

export function createProject(): Project {
  return {
    async table(name, define) {
      assertIdentifier('Table', name);
      const { table, metadata } = createTableBuilder();
      await define(table);

      // Frozen copies, so that a builder kept around cannot change the result.
      const definition = createTableMetadata(
        Object.freeze(
          metadata.columns.map((column) =>
            Object.freeze({ ...column, index: Object.freeze([...column.index]) }),
          ),
        ),
      );
      assertValidTable(name, definition);
      return definition;
    },
  };
}
