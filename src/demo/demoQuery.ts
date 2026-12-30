import type { DemoRow, DemoStore } from './demoStore';

/**
 * A small stand-in for the Supabase query builder, for demo mode.
 * It covers the calls this app makes: select, insert, update, delete,
 * eq, neq, order, limit, single and maybeSingle, plus related rows
 * written as `alias:foreign_key(...)` in a select.
 * Each method returns a new builder. Nothing runs until it is awaited.
 */
export type DemoError = { message: string; code?: string };
export type DemoResult = { data: unknown; error: DemoError | null };

type Filter = { column: string; value: unknown; negate: boolean };
type Action = 'select' | 'insert' | 'update' | 'delete';
type Cardinality = 'many' | 'one' | 'maybeOne';

type QueryState = {
  table: string;
  action: Action;
  columns: string;
  values: Record<string, unknown>[];
  patch: Record<string, unknown>;
  filters: Filter[];
  orderBy: { column: string; ascending: boolean } | null;
  rowLimit: number | null;
  returnRows: boolean;
  cardinality: Cardinality;
};

export type DemoQuery = PromiseLike<DemoResult> & {
  select: (columns?: string) => DemoQuery;
  insert: (values: Record<string, unknown> | Record<string, unknown>[]) => DemoQuery;
  update: (patch: Record<string, unknown>) => DemoQuery;
  delete: () => DemoQuery;
  eq: (column: string, value: unknown) => DemoQuery;
  neq: (column: string, value: unknown) => DemoQuery;
  order: (column: string, options?: { ascending?: boolean }) => DemoQuery;
  limit: (count: number) => DemoQuery;
  single: () => DemoQuery;
  maybeSingle: () => DemoQuery;
};

/** Which table each foreign key points at, for related rows in a select. */
const TABLE_BY_FOREIGN_KEY: Record<string, string> = {
  assignee_id: 'profiles',
  user_id: 'profiles',
  actor_id: 'profiles',
  note_id: 'notes',
};

const EMBED_PATTERN = /(\w+)\s*:\s*(\w+)\s*\(/g;

function parseEmbeds(columns: string): { alias: string; foreignKey: string }[] {
  return [...columns.matchAll(EMBED_PATTERN)].map((match) => ({
    alias: match[1],
    foreignKey: match[2],
  }));
}

function withEmbeds(store: DemoStore, columns: string, rows: DemoRow[]): DemoRow[] {
  const embeds = parseEmbeds(columns).filter((embed) => TABLE_BY_FOREIGN_KEY[embed.foreignKey]);
  if (embeds.length === 0) return rows;
  return rows.map((row) =>
    embeds.reduce<DemoRow>((result, embed) => {
      const related = store
        .rows(TABLE_BY_FOREIGN_KEY[embed.foreignKey])
        .find((candidate) => candidate.id === row[embed.foreignKey]);
      return { ...result, [embed.alias]: related ?? null };
    }, row),
  );
}

function compareValues(left: unknown, right: unknown): number {
  if (left === right) return 0;
  if (left === null || left === undefined) return 1;
  if (right === null || right === undefined) return -1;
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return String(left).localeCompare(String(right));
}

function matcher(filters: Filter[]): (row: DemoRow) => boolean {
  return (row) => filters.every((filter) => (row[filter.column] === filter.value) !== filter.negate);
}

function shape(rows: DemoRow[], cardinality: Cardinality): DemoResult {
  if (cardinality === 'many') return { data: rows, error: null };
  if (rows.length > 0) return { data: rows[0], error: null };
  if (cardinality === 'maybeOne') return { data: null, error: null };
  return { data: null, error: { message: 'No rows found', code: 'PGRST116' } };
}

function selectRows(store: DemoStore, state: QueryState): DemoRow[] {
  const matched = store.rows(state.table).filter(matcher(state.filters));
  const { orderBy } = state;
  const sorted = orderBy
    ? [...matched].sort((left, right) => {
        const result = compareValues(left[orderBy.column], right[orderBy.column]);
        return orderBy.ascending ? result : -result;
      })
    : matched;
  return state.rowLimit === null ? sorted : sorted.slice(0, state.rowLimit);
}

function execute(store: DemoStore, state: QueryState): DemoResult {
  const finish = (rows: DemoRow[]): DemoResult =>
    state.returnRows
      ? shape(withEmbeds(store, state.columns, rows), state.cardinality)
      : { data: null, error: null };

  switch (state.action) {
    case 'select':
      return shape(withEmbeds(store, state.columns, selectRows(store, state)), state.cardinality);
    case 'insert':
      return finish(store.insert(state.table, state.values));
    case 'update':
      return finish(store.update(state.table, matcher(state.filters), state.patch));
    case 'delete':
      return finish(store.remove(state.table, matcher(state.filters)));
  }
}

function build(store: DemoStore, state: QueryState): DemoQuery {
  const next = (change: Partial<QueryState>): DemoQuery => build(store, { ...state, ...change });
  const filter = (column: string, value: unknown, negate: boolean): DemoQuery =>
    next({ filters: [...state.filters, { column, value, negate }] });

  return {
    select: (columns = '*') =>
      state.action === 'select' ? next({ columns }) : next({ columns, returnRows: true }),
    insert: (values) => next({ action: 'insert', values: Array.isArray(values) ? values : [values] }),
    update: (patch) => next({ action: 'update', patch }),
    delete: () => next({ action: 'delete' }),
    eq: (column, value) => filter(column, value, false),
    neq: (column, value) => filter(column, value, true),
    order: (column, options) => next({ orderBy: { column, ascending: options?.ascending ?? true } }),
    limit: (count) => next({ rowLimit: count }),
    single: () => next({ cardinality: 'one' }),
    maybeSingle: () => next({ cardinality: 'maybeOne' }),
    then: (onFulfilled, onRejected) =>
      new Promise<DemoResult>((resolve) => resolve(execute(store, state))).then(onFulfilled, onRejected),
  };
}

export function createDemoQuery(store: DemoStore, table: string): DemoQuery {
  return build(store, {
    table,
    action: 'select',
    columns: '*',
    values: [],
    patch: {},
    filters: [],
    orderBy: null,
    rowLimit: null,
    returnRows: false,
    cardinality: 'many',
  });
}
