import type { TableMetadata } from '../../type.js';

export function assertNoPrimary(definition: TableMetadata) {
  const existing = definition.primary();
  if (existing) throw new Error(`Primary key already exists on column "${existing.name}"`);
}
