import type { Knex } from 'knex';
import {
  assertIdentifier,
  assertValidTable,
  buildColumn,
  buildIndexes,
  createTableConstructor,
} from './table.js';
import type { ColumnMetadata, Project } from './types.js';

const isPrimary = (column: ColumnMetadata): column is ColumnMetadata & { primary: true } =>
  column.primary;

export function createProject(knex: Knex): Project {
  return {
    async table(name, define) {
      assertIdentifier('Table', name);
      const { table, seal } = createTableConstructor();
      let columns: readonly ColumnMetadata[];
      try {
        await define(table);
      } finally {
        columns = seal();
      }
      assertValidTable(name, columns);
      const primary = columns.find(isPrimary) ?? null;

      // The table, its constraints and its indexes are separate statements:
      // a transaction keeps a failure from leaving half of a table behind.
      await knex.transaction(async (trx) => {
        await trx.schema.createTable(name, (builder) => {
          for (const column of columns) buildColumn(builder, column);
          buildIndexes(builder, columns);
        });
      });

      return Object.freeze({
        fk: primary?.name ?? null,
        columns,
        column: (col: string) => columns.find((column) => column.name === col) ?? null,
        primary: () => primary,
      });
    },
  };
}
