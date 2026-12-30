export function assertEnumValues(values: readonly string[]) {
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error('Enum needs at least one value');
  }
  for (const value of values) {
    if (typeof value !== 'string') throw new Error(`Enum value ${String(value)} must be a string`);
  }
}
