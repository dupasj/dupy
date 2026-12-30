export function assertEnumValues(values: readonly string[]) {
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error('Enum needs at least one value');
  }
  for (const [i, value] of values.entries()) {
    if (typeof value !== 'string') throw new Error(`Enum value ${String(value)} must be a string`);
    if (values.indexOf(value) !== i) {
      throw new Error(`Enum value ${JSON.stringify(value)} is listed twice`);
    }
  }
}
