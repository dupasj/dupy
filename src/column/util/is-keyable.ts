import type { ColumnMetadata } from '../type/metadata.js';

/** Whether the column can still become a primary key or be made unique. */
export const isKeyable = ({ format, primary, unique }: Omit<ColumnMetadata, 'name'>) =>
  format !== 'boolean' && !primary && !unique;
