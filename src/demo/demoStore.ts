/**
 * In-memory tables for demo mode. Nothing here reaches a server.
 * Every write builds new arrays and new rows. A page reload resets it.
 */
export type DemoRow = Record<string, unknown> & { id: string };
export type DemoTables = Record<string, DemoRow[]>;
export type DemoChangeType = 'INSERT' | 'UPDATE' | 'DELETE';

export type DemoChange = {
  table: string;
  eventType: DemoChangeType;
  new: DemoRow | null;
  old: DemoRow | null;
};

export type DemoListener = (change: DemoChange) => void;
export type DemoPredicate = (row: DemoRow) => boolean;

export type DemoStore = {
  rows: (table: string) => DemoRow[];
  insert: (table: string, values: Record<string, unknown>[]) => DemoRow[];
  update: (table: string, matches: DemoPredicate, patch: Record<string, unknown>) => DemoRow[];
  remove: (table: string, matches: DemoPredicate) => DemoRow[];
  subscribe: (listener: DemoListener) => () => void;
};

export type DemoStoreOptions = {
  now?: () => Date;
  newId?: () => string;
};

function defaultNewId(): string {
  return globalThis.crypto.randomUUID();
}

export function createDemoStore(seed: DemoTables, options: DemoStoreOptions = {}): DemoStore {
  const now = options.now ?? (() => new Date());
  const newId = options.newId ?? defaultNewId;

  let tables: DemoTables = { ...seed };
  let listeners: DemoListener[] = [];

  const rows = (table: string): DemoRow[] => tables[table] ?? [];

  let pending: DemoChange[] = [];
  let delivering = false;

  // A listener may write to the store (the notification trigger does).
  // Changes queue up so listeners always see them in the order they happened.
  const emit = (changes: DemoChange[]): void => {
    pending = [...pending, ...changes];
    if (delivering) return;
    delivering = true;
    try {
      while (pending.length > 0) {
        const [change, ...rest] = pending;
        pending = rest;
        listeners.forEach((listener) => listener(change));
      }
    } finally {
      delivering = false;
    }
  };

  const insert = (table: string, values: Record<string, unknown>[]): DemoRow[] => {
    const stamp = now().toISOString();
    const inserted = values.map((value): DemoRow => ({
      created_at: stamp,
      updated_at: stamp,
      ...value,
      id: typeof value.id === 'string' ? value.id : newId(),
    }));
    tables = { ...tables, [table]: [...rows(table), ...inserted] };
    emit(inserted.map((row) => ({ table, eventType: 'INSERT', new: row, old: null })));
    return inserted;
  };

  const update = (
    table: string,
    matches: DemoPredicate,
    patch: Record<string, unknown>,
  ): DemoRow[] => {
    const pairs = rows(table).map((row) => ({
      old: row,
      next: matches(row) ? ({ ...row, ...patch, id: row.id } as DemoRow) : row,
    }));
    const changed = pairs.filter((pair) => pair.next !== pair.old);
    tables = { ...tables, [table]: pairs.map((pair) => pair.next) };
    emit(changed.map((pair) => ({ table, eventType: 'UPDATE', new: pair.next, old: pair.old })));
    return changed.map((pair) => pair.next);
  };

  const remove = (table: string, matches: DemoPredicate): DemoRow[] => {
    const removed = rows(table).filter(matches);
    tables = { ...tables, [table]: rows(table).filter((row) => !matches(row)) };
    emit(removed.map((row) => ({ table, eventType: 'DELETE', new: null, old: row })));
    return removed;
  };

  const subscribe = (listener: DemoListener): (() => void) => {
    listeners = [...listeners, listener];
    return () => {
      listeners = listeners.filter((entry) => entry !== listener);
    };
  };

  return { rows, insert, update, remove, subscribe };
}
