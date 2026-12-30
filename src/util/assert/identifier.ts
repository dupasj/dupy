// Postgres silently truncates identifiers past 63 characters.
const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]{0,62}$/;

export function assertIdentifier(kind: 'Table' | 'Column' | 'Index', name: string) {
  if (typeof name !== 'string' || !IDENTIFIER.test(name)) {
    throw new Error(
      `${kind} name ${JSON.stringify(name)} must be 1 to 63 letters, digits or "_", not starting with a digit`,
    );
  }
}
