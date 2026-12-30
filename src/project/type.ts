import type { TableConstructor, TableMetadata } from '../table/type.js';
import type { SyncOrAsync } from '../util/type/sync-or-async.js';

export interface Project {
  table(
    name: string,
    define: (table: TableConstructor) => SyncOrAsync<void>,
  ): Promise<TableMetadata>;
}
