// Some databases ignore case in names.
export const isNameMatching = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
