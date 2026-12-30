import type { Knex } from 'knex';
import type { ColumnBuilder, ColumnMetadata, TableConstructor } from './types.js';

type Draft = { -readonly [K in keyof ColumnMetadata]: ColumnMetadata[K] } & { index: string[] };

// Postgres silently truncates identifiers past 63 characters.
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]{0,62}$/;

export function assertIdentifier(kind: 'Table' | 'Column' | 'Index', name: string) {
  if (typeof name !== 'string' || !IDENTIFIER.test(name)) {
    throw new Error(
      `${kind} name ${JSON.stringify(name)} must be 1 to 63 letters, digits or "_", not starting with a digit`,
    );
  }
}

// Some databases ignore case, and knex lowercases the constraint names it builds.
const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function createTableConstructor() {
  const drafts: Draft[] = [];
  let sealed = false;

  function assertOpen() {
    if (sealed) throw new Error('The table is already defined');
  }

  function assertNoPrimary() {
    const existing = drafts.find((draft) => draft.primary);
    if (existing) throw new Error(`Primary key already exists on column "${existing.name}"`);
  }

  // The types narrow each returned value, but a column kept in a variable still
  // has its wider type, so the same rules are checked here.
  function add(name: string, format: ColumnMetadata['format'], primary = false) {
    assertOpen();
    assertIdentifier('Column', name);
    if (drafts.some((draft) => sameName(draft.name, name))) {
      throw new Error(`Column "${name}" already exists`);
    }
    if (primary) assertNoPrimary();

    const draft: Draft = { name, format, nullable: false, primary, unique: false, index: [] };
    drafts.push(draft);

    function check(allowed: boolean, action: string) {
      assertOpen();
      if (!allowed) throw new Error(`Column "${name}" cannot be ${action}`);
    }

    const keyable = () => draft.format !== 'boolean' && !draft.primary && !draft.unique;
    const as = (next: 'string' | 'number' | 'timestamp') => () => {
      check(draft.format === 'uuid', `changed to ${next}`);
      draft.format = next;
      return builder;
    };

    const builder: ColumnBuilder = {
      nullable() {
        check(!draft.nullable && !draft.primary, 'made nullable');
        draft.nullable = true;
        return builder;
      },
      primary() {
        check(keyable() && !draft.nullable, 'made primary');
        assertNoPrimary();
        draft.primary = true;
        return builder;
      },
      unique() {
        check(keyable(), 'made unique');
        draft.unique = true;
        return builder;
      },
      index(index) {
        assertIdentifier('Index', index);
        check(!draft.index.includes(index), `added to index "${index}" twice`);
        const clash = drafts
          .flatMap((other) => other.index)
          .find((other) => other !== index && sameName(other, index));
        if (clash) throw new Error(`Index "${index}" differs from "${clash}" only in case`);
        draft.index.push(index);
        return builder;
      },
      string: as('string'),
      number: as('number'),
      timestamp: as('timestamp'),
    };
    return builder;
  }

  const table: TableConstructor = {
    string: (col) => add(col, 'string'),
    number: (col) => add(col, 'number'),
    timestamp: (col) => add(col, 'timestamp'),
    boolean: (col) => add(col, 'boolean'),
    primary: (col = 'uuid') => add(col, 'uuid', true),
  };

  /** Ends the declaration and returns frozen copies of the columns. */
  function seal(): readonly ColumnMetadata[] {
    sealed = true;
    return Object.freeze(
      drafts.map((draft) => Object.freeze({ ...draft, index: Object.freeze([...draft.index]) })),
    );
  }

  return { table, seal };
}

export function buildColumn(builder: Knex.CreateTableBuilder, metadata: ColumnMetadata) {
  const { name, format, nullable, primary, unique } = metadata;

  const column =
    format === 'number'
      ? // A floating point value makes a poor key.
        primary ? builder.integer(name) : builder.double(name)
      : builder[format](name);

  if (nullable) column.nullable();
  else column.notNullable();
  if (primary) column.primary();
  if (unique) column.unique();
}

function groupIndexes(columns: readonly ColumnMetadata[]) {
  const indexes = new Map<string, string[]>();
  for (const { name, index } of columns) {
    for (const indexName of index) {
      indexes.set(indexName, [...(indexes.get(indexName) ?? []), name]);
    }
  }
  return indexes;
}

/** Checks that need the whole table, since a modifier can follow another column. */
export function assertValidTable(table: string, columns: readonly ColumnMetadata[]) {
  if (columns.length === 0) throw new Error(`Table "${table}" has no column`);

  for (const { name, primary, unique } of columns) {
    const constraint = primary ? `${table}_pkey` : unique ? `${table}_${name}_unique` : null;
    if (constraint && constraint.length > 63) {
      throw new Error(`Constraint name "${constraint}" is longer than 63 characters`);
    }
  }

  const covered = new Map<string, string>();
  for (const [indexName, names] of groupIndexes(columns)) {
    const [first] = names;
    const column = columns.find((other) => other.name === first);
    if (names.length === 1 && (column?.primary || column?.unique)) {
      throw new Error(`Index "${indexName}" is redundant: "${first}" is already indexed`);
    }

    const key = names.join(',');
    const twin = covered.get(key);
    if (twin) throw new Error(`Index "${indexName}" is redundant with index "${twin}"`);
    covered.set(key, indexName);
  }
}

export function buildIndexes(
  builder: Knex.CreateTableBuilder,
  columns: readonly ColumnMetadata[],
) {
  for (const [indexName, names] of groupIndexes(columns)) builder.index(names, indexName);
}
