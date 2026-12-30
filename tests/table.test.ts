import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dupy, type Column, type TableMetadata } from '../src/index.js';
import type { Equal, Expect } from './type-assertions.js';

const account = dupy.table('account', {
  uuid: dupy.primary(),
  created_at: dupy.timestamp(),
  updated_at: dupy.timestamp(),
});

const users = dupy.table('users', {
  id: dupy.primary().number(),
  email: dupy.string().unique(),
  active: dupy.boolean().nullable(),
  first: dupy.string().index('full_name'),
  last: dupy.string().index('full_name').index('by_last'),
});

export type InfersAccount = Expect<
  Equal<dupy.infer<typeof account>, { uuid: string; created_at: Date; updated_at: Date }>
>;
export type InfersModifiers = Expect<
  Equal<
    dupy.infer<typeof users>,
    { id: number; email: string; active: boolean | null; first: string; last: string }
  >
>;

const members = dupy.table('members', {
  role: dupy.enum(['admin', 'guest']),
  status: dupy.enum(['on', 'off']).nullable().index('by_status'),
});

export type InfersEnum = Expect<
  Equal<dupy.infer<typeof members>, { role: 'admin' | 'guest'; status: 'on' | 'off' | null }>
>;

const roles = dupy.table('roles', { id: dupy.primary().enum(['admin', 'guest']) });

export type InfersPrimaryEnum = Expect<
  Equal<dupy.infer<typeof roles>, { id: 'admin' | 'guest' }>
>;

const withOptional = (flag: boolean) =>
  dupy.table('a', { id: dupy.primary(), ...(flag && { note: dupy.string() }) });

export type InfersOptional = Expect<
  Equal<dupy.infer<ReturnType<typeof withOptional>>, { id: string; note?: string }>
>;

describe('a declared table', () => {
  it('skips a column left undefined', () => {
    const definition = dupy.table('a', { id: dupy.primary(), note: undefined as never });
    assert.deepEqual(definition.columns.map((c) => c.name), ['id']);
  });

  it('keeps its name', () => {
    assert.equal(account.name, 'account');
  });

  it('lists the columns in declaration order', () => {
    assert.deepEqual(account.columns.map((c) => c.name), ['uuid', 'created_at', 'updated_at']);
  });

  it('returns the primary key', () => {
    assert.equal(users.fk, 'id');
    assert.equal(users.primary(), users.column('id'));
    assert.equal(users.column('id')?.format, 'number');
  });

  it('has a null primary key when none is declared', () => {
    const definition = dupy.table('a', { x: dupy.string() });
    assert.equal(definition.fk, null);
    assert.equal(definition.primary(), null);
  });

  it('records the modifiers', () => {
    assert.equal(users.column('email')?.unique, true);
    assert.equal(users.column('email')?.nullable, false);
    assert.equal(users.column('active')?.nullable, true);
    assert.deepEqual(users.column('last')?.index, ['full_name', 'by_last']);
  });

  it('records the values of an enum', () => {
    assert.equal(members.column('role')?.format, 'enum');
    assert.deepEqual(members.column('role')?.values, ['admin', 'guest']);
    assert.deepEqual(members.column('status')?.values, ['on', 'off']);
    assert.ok(Object.isFrozen(members.column('status')?.values));
  });

  it('is not changed by a later change to the enum values', () => {
    const values: [string, ...string[]] = ['a'];
    const column = dupy.enum(values);
    values.push('b');
    assert.deepEqual(column.metadata.values, ['a']);
  });

  it('takes an enum as the primary key format', () => {
    assert.equal(roles.primary()?.format, 'enum');
    assert.deepEqual(roles.primary()?.values, ['admin', 'guest']);
  });

  it('lists a repeated enum value once, in first-seen order', () => {
    assert.deepEqual(dupy.enum(['b', 'a', 'b']).metadata.values, ['b', 'a']);
    assert.deepEqual(dupy.primary().enum(['a', 'a']).metadata.values, ['a']);
  });

  it('returns null for an unknown column', () => {
    assert.equal(users.column('missing'), null);
  });

  it('is frozen', () => {
    assert.ok(Object.isFrozen(users));
    assert.ok(Object.isFrozen(users.columns));
    assert.ok(Object.isFrozen(users.column('last')));
    assert.ok(Object.isFrozen(users.column('last')?.index));
  });

  it('does not change a column shared between tables', () => {
    const base = dupy.string();
    const definition = dupy.table('a', { x: base, y: base.unique() });
    assert.equal(definition.column('x')?.unique, false);
    assert.equal(definition.column('y')?.unique, true);
  });
});

// The casts reach rules that the types already forbid.
const wide = (column: unknown) => column as Column;

const rejections: [title: string, define: () => unknown, message: RegExp][] = [
  ['a bad table name', () => dupy.table('my table', { a: dupy.primary() }), /Table name/],
  ['a table without columns', () => dupy.table('a', {}), /has no column/],
  ['an empty column name', () => dupy.table('a', { '': dupy.string() }), /Column name "" must be/],
  ['a column name with a dot', () => dupy.table('a', { 'a.b': dupy.string() }), /Column name "a.b" must be/],
  ['a column name that is too long', () => dupy.table('a', { ['a'.repeat(64)]: dupy.string() }), /Column name .* must be/],
  ['column names differing only in case', () => dupy.table('a', { email: dupy.string(), Email: dupy.string() }), /"Email" already exists/],
  ['two primary keys', () => dupy.table('a', { x: dupy.primary(), y: dupy.string().primary() }), /already exists on column "x"/],
  ['a nullable primary key', () => wide(dupy.string().nullable()).primary(), /cannot be made primary/],
  ['making a primary key nullable', () => wide(dupy.primary()).nullable(), /cannot be made nullable/],
  ['making a primary key unique', () => wide(dupy.primary()).unique(), /cannot be made unique/],
  ['a unique boolean', () => wide(dupy.boolean()).unique(), /cannot be made unique/],
  ['a second primary key format', () => wide(dupy.primary().string()).number(), /changed to number/],
  ['an enum without values', () => dupy.enum([] as never), /at least one value/],
  ['an enum value that is not a string', () => dupy.enum([1] as never), /must be a string/],
  ['a unique enum', () => wide(dupy.enum(['a'])).unique(), /cannot be made unique/],
  ['a primary enum', () => wide(dupy.enum(['a'])).primary(), /cannot be made primary/],
  ['a second primary key format after an enum', () => wide(dupy.primary().enum(['a'])).string(), /changed to string/],
  ['changing the format of a plain column to an enum', () => wide(dupy.string()).enum(['a']), /changed to enum/],
  ['a primary enum key without values', () => dupy.primary().enum([] as never), /at least one value/],
  ['an empty index name', () => dupy.string().index(''), /Index name "" must be/],
  ['the same index twice', () => dupy.string().index('i').index('i'), /index "i" twice/],
  ['index names differing only in case', () => dupy.table('a', { a: dupy.string().index('i'), b: dupy.string().index('I') }), /only in case/],
  ['two indexes on the same columns', () => dupy.table('a', { a: dupy.string().index('i').index('j') }), /redundant with index "i"/],
  ['an index on a unique column', () => dupy.table('a', { a: dupy.string().index('i').unique() }), /already indexed/],
  ['an index on the primary key', () => dupy.table('a', { a: dupy.primary().index('i') }), /already indexed/],
  ['a constraint name that is too long', () => dupy.table('a', { ['a'.repeat(60)]: dupy.string().unique() }), /longer than 63/],
];

describe('invalid declarations', () => {
  for (const [title, define, message] of rejections) {
    it(`reject ${title}`, () => assert.throws(define, message));
  }
});

// Never called: these are checked by `npm run typecheck` only.
export function typeRules() {
  // @ts-expect-error a column takes one format
  dupy.string().number;
  // @ts-expect-error a boolean cannot be unique
  dupy.boolean().unique;
  // @ts-expect-error a boolean cannot be primary
  dupy.boolean().primary;
  // @ts-expect-error a primary key cannot be a boolean
  dupy.primary().boolean;
  // @ts-expect-error nullable applies once
  dupy.string().nullable().nullable;
  // @ts-expect-error a nullable column cannot be primary
  dupy.string().nullable().primary;
  // @ts-expect-error a primary key cannot be nullable
  dupy.string().primary().nullable;
  // @ts-expect-error one constraint per column
  dupy.string().unique().primary;
  // @ts-expect-error a primary key takes one new format
  dupy.primary().index('x').number().string;
  // @ts-expect-error an enum cannot be unique
  dupy.enum(['a']).unique;
  // @ts-expect-error an enum cannot be primary
  dupy.enum(['a']).primary;
  // @ts-expect-error an enum needs at least one value
  dupy.enum([]);
  // @ts-expect-error a primary key takes one new format
  dupy.primary().enum(['a']).string;
  // @ts-expect-error only a primary key changes format
  dupy.string().enum;
  dupy.string().unique().nullable();
  dupy.boolean().index('x').nullable().index('y');
}

export function metadataRules(definition: TableMetadata) {
  // @ts-expect-error metadata is read-only
  definition.columns[0]!.unique = true;
}
