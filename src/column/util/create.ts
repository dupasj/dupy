import { assertIdentifier } from '../../util/assert/identifier.js';
import type { Column, ColumnDefinition } from '../type/builder.js';
import { assertEnumValues } from './assert/enum-values.js';
import { isKeyable } from './is-keyable.js';

type Metadata = ColumnDefinition['metadata'];

/** Every modifier returns a new column, so a column can be shared safely. */
export function createColumn<T>(metadata: Metadata): Column<T> {
  // The types narrow each returned value, but a column can be widened or cast,
  // so the same rules are checked here.
  function check(allowed: boolean, action: string) {
    if (!allowed) throw new Error(`Column cannot be ${action}`);
  }

  const next = <U = T>(changes: Partial<Metadata>) =>
    createColumn<U>({ ...metadata, ...changes });

  function reformat<U>(format: Metadata['format'], changes?: Partial<Metadata>) {
    check(metadata.format === 'uuid', `changed to ${format}`);
    return next<U>({ ...changes, format });
  }
  const as = <U>(format: 'string' | 'number' | 'timestamp') => () => reformat<U>(format);

  const { values, index } = metadata;

  return Object.freeze<Column<T>>({
    metadata: Object.freeze({
      ...metadata,
      index: Object.freeze([...index]),
      ...(values && { values: Object.freeze([...new Set(values)]) }),
    }),
    nullable() {
      check(!metadata.nullable && !metadata.primary, 'made nullable');
      return next<T | null>({ nullable: true });
    },
    primary() {
      check(isKeyable(metadata) && !metadata.nullable, 'made primary');
      return next({ primary: true });
    },
    unique() {
      check(isKeyable(metadata), 'made unique');
      return next({ unique: true });
    },
    index(index) {
      assertIdentifier('Index', index);
      check(!metadata.index.includes(index), `added to index "${index}" twice`);
      return next({ index: [...metadata.index, index] });
    },
    string: as<string>('string'),
    number: as<number>('number'),
    timestamp: as<Date>('timestamp'),
    enum<const V extends readonly [string, ...string[]]>(values: V) {
      assertEnumValues(values);
      return reformat<V[number]>('enum', { values });
    },
  });
}
