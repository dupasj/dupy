import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import knex, { type Knex } from 'knex';
import { createProject, type ColumnBuilder, type ColumnMetadata, type TableConstructor, type TableDefinition } from '../src/index.js';
import type { Equal, Expect } from './type-assertions.js';

// Builds each table without running it, so no database or driver is needed.
function setup() {
  const db = knex({ client: 'pg' });
  const created: string[] = [];
  const createTable = (name: string, build: (table: Knex.CreateTableBuilder) => void) => {
    db.schema.createTable(name, build).toSQL();
    created.push(name);
    return Promise.resolve();
  };
  const trx = { schema: { createTable } };
  const transaction = (run: (client: typeof trx) => Promise<void>) => run(trx);
  const project = createProject({ transaction } as unknown as Knex);
  return { project, created };
}

describe('a declared table', () => {
  const { project } = setup();
  let definition: TableDefinition;

  before(async () => {
    definition = await project.table('users', (t) => {
      t.primary();
      t.string('email').unique();
      t.boolean('active').nullable();
      t.number('score');
      t.timestamp('created_at');
    });
  });

  it('returns the primary key name as fk', () => {
    assert.equal(definition.fk, 'uuid');
  });

  it('returns the primary key column from primary()', () => {
    assert.equal(definition.primary(), definition.column('uuid'));
  });

  it('lists the columns in declaration order', () => {
    assert.deepEqual(
      definition.columns.map((c) => c.name),
      ['uuid', 'email', 'active', 'score', 'created_at'],
    );
  });

  it('returns null for an unknown column', () => {
    assert.equal(definition.column('missing'), null);
  });

  it('marks a unique column', () => {
    assert.equal(definition.column('email')?.unique, true);
  });

  it('leaves a column not nullable by default', () => {
    assert.equal(definition.column('email')?.nullable, false);
  });

  it('marks a nullable column', () => {
    assert.equal(definition.column('active')?.nullable, true);
  });

  it('freezes the column metadata', () => {
    assert.ok(Object.isFrozen(definition.column('score')));
  });

  it('freezes the column list', () => {
    assert.ok(Object.isFrozen(definition.columns));
  });
});

describe('a builder kept after the table is defined', () => {
  const { project } = setup();
  let table: TableConstructor;
  let column: ColumnBuilder<'nullable'>;

  before(async () => {
    await project.table('a', (t) => {
      table = t;
      column = t.string('x');
    });
  });

  it('cannot add a column', () => {
    assert.throws(() => table.string('y'), /already defined/);
  });

  it('cannot modify a column', () => {
    assert.throws(() => column.nullable(), /already defined/);
  });
});

describe('a builder kept after the definition failed', () => {
  const { project } = setup();
  let table: TableConstructor;

  before(async () => {
    await project
      .table('a', (t) => {
        table = t;
        throw new Error('boom');
      })
      .catch(() => {});
  });

  it('cannot add a column', () => {
    assert.throws(() => table.string('y'), /already defined/);
  });
});

describe('primary keys', () => {
  it('can be named and reformatted, in an async callback', async () => {
    const { project } = setup();
    const definition = await project.table('a', async (t) => void t.primary('id').number());
    assert.equal(definition.fk, 'id');
  });

  it('can be set on an existing column', async () => {
    const { project } = setup();
    const definition = await project.table('a', (t) => void t.string('slug').primary());
    assert.equal(definition.fk, 'slug');
  });

  describe('when the table has none', () => {
    const { project } = setup();
    let definition: TableDefinition;

    before(async () => {
      definition = await project.table('a', (t) => void t.string('x'));
    });

    it('has a null fk', () => {
      assert.equal(definition.fk, null);
    });

    it('returns null from primary()', () => {
      assert.equal(definition.primary(), null);
    });
  });
});

describe('indexes', () => {
  const { project } = setup();
  let definition: TableDefinition;

  before(async () => {
    definition = await project.table('a', (t) => {
      t.string('first').index('full_name');
      t.string('last').index('full_name').index('by_last');
      t.boolean('active').index('by_active');
    });
  });

  it('records every index of a column', () => {
    assert.deepEqual(definition.column('last')?.index, ['full_name', 'by_last']);
  });
});

type Rejection = [title: string, define: (t: TableConstructor) => void, message: RegExp];

const rejections: Rejection[] = [
  ['a duplicate column', (t) => { t.string('x'); t.number('x'); }, /Column "x" already exists/],
  ['a column reusing the primary key name', (t) => { t.primary(); t.string('uuid'); }, /Column "uuid" already exists/],
  ['a second primary()', (t) => { t.primary(); t.primary('id'); }, /Primary key already exists on column "uuid"/],
  ['.primary() after primary()', (t) => { t.primary(); t.string('x').primary(); }, /Primary key already exists on column "uuid"/],
  ['primary() after .primary()', (t) => { t.string('x').primary(); t.primary(); }, /Primary key already exists on column "x"/],
  ['a nullable primary key', (t) => { const c = t.string('a'); c.nullable(); c.primary(); }, /cannot be made primary/],
  ['making a primary key nullable', (t) => { const c = t.string('a'); c.primary(); c.nullable(); }, /cannot be made nullable/],
  ['making a primary key unique', (t) => { const c = t.string('a'); c.primary(); c.unique(); }, /cannot be made unique/],
  ['making a unique column primary', (t) => { const c = t.string('a'); c.unique(); c.primary(); }, /cannot be made primary/],
  ['a repeated modifier', (t) => { const c = t.string('a'); c.nullable(); c.nullable(); }, /cannot be made nullable/],
  ['a second primary key format', (t) => { const c = t.primary(); c.string(); c.number(); }, /cannot be changed to number/],
  ['the same index twice', (t) => { const c = t.string('a'); c.index('i'); c.index('i'); }, /cannot be added to index "i" twice/],
  ['a table without columns', () => {}, /has no column/],
  ['an empty column name', (t) => { t.string(''); }, /Column name "" must be/],
  ['a column name with a dot', (t) => { t.string('a.b'); }, /Column name "a.b" must be/],
  ['a column name that is too long', (t) => { t.string('a'.repeat(64)); }, /Column name .* must be/],
  ['an empty index name', (t) => { t.string('a').index(''); }, /Index name "" must be/],
  ['column names differing only in case', (t) => { t.string('email'); t.string('Email'); }, /Column "Email" already exists/],
  ['index names differing only in case', (t) => { t.string('a').index('i'); t.string('b').index('I'); }, /only in case/],
  ['two indexes on the same columns', (t) => { t.string('a').index('i').index('j'); }, /redundant with index "i"/],
  ['an index on a unique column', (t) => { t.string('a').index('i').unique(); }, /already indexed/],
  ['an index on the primary key', (t) => { t.primary().index('i'); }, /already indexed/],
  ['a constraint name that is too long', (t) => { t.string('a'.repeat(60)).unique(); }, /longer than 63/],
  // The types already forbid this one, hence the cast.
  ['a unique boolean', (t) => { const c = t.boolean('a') as unknown as ColumnBuilder; c.unique(); }, /cannot be made unique/],
];

describe('invalid declarations', () => {
  it('include a bad table name', async () => {
    const { project } = setup();
    await assert.rejects(project.table('my table', (t) => void t.primary()), /Table name/);
  });

  for (const [title, define, message] of rejections) {
    describe(title, () => {
      const { project, created } = setup();

      it('is rejected', async () => {
        await assert.rejects(project.table('a', define), message);
      });

      it('creates no table', () => {
        assert.deepEqual(created, []);
      });
    });
  }
});

// Never called: these are checked by `npm run typecheck` only.
export function typeRules(t: TableConstructor) {
  // @ts-expect-error a column takes one format
  t.string('a').number;
  // @ts-expect-error a boolean cannot be unique
  t.boolean('b').unique;
  // @ts-expect-error a boolean cannot be primary
  t.boolean('c').primary;
  // @ts-expect-error a primary key cannot be a boolean
  t.primary().boolean;
  // @ts-expect-error nullable applies once
  t.string('d').nullable().nullable;
  // @ts-expect-error a nullable column cannot be primary
  t.string('e').nullable().primary;
  // @ts-expect-error a primary key cannot be nullable
  t.string('f').primary().nullable;
  // @ts-expect-error one index per column
  t.string('g').unique().primary;
  t.string('h').unique().nullable();
  // @ts-expect-error a declared column cannot start another one
  t.string('i').boolean;
  // @ts-expect-error a primary key takes one new format
  t.primary().index('x').number().string;
  t.boolean('j').index('x').nullable().index('y');
}

export type TableReturnsDefinition = Expect<
  Equal<Awaited<ReturnType<ReturnType<typeof createProject>['table']>>, TableDefinition>
>;

export function metadataRules(definition: TableDefinition) {
  // @ts-expect-error metadata is read-only
  definition.columns[0]!.unique = true;
  // @ts-expect-error metadata has no modifiers
  definition.column('a')?.nullable();
}

export type PrimaryColumnIsPrimary = Expect<
  Equal<NonNullable<ReturnType<TableDefinition['primary']>>['primary'], true>
>;
