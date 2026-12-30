import { createDemoQuery } from './demoQuery';
import type { DemoError, DemoQuery } from './demoQuery';
import type { DemoChange, DemoStore } from './demoStore';
import { DEMO_ACCOUNT_MESSAGE } from './demoMode';

/**
 * A stand-in for the Supabase client, for demo mode. It has the same
 * shape as the parts of the real client this app uses: tables, sign-in
 * state, live updates and server functions. It never touches the network.
 */
export type DemoUser = { id: string; email: string };
export type DemoFunctionResult = { data: unknown; error: DemoError | null };
export type DemoFunction = (body: Record<string, unknown>) => Promise<DemoFunctionResult>;

export type DemoClientOptions = {
  store: DemoStore;
  user: DemoUser;
  functions: Record<string, DemoFunction>;
  onSignOut: () => void;
};

type ChangeFilter = { event?: string; table?: string; filter?: string };
type ChangePayload = {
  eventType: string;
  schema: string;
  table: string;
  new: Record<string, unknown>;
  old: Record<string, unknown>;
};
type ChangeHandler = { filter: ChangeFilter; callback: (payload: ChangePayload) => void };

export type DemoChannel = {
  on: (type: string, filter: ChangeFilter, callback: (payload: ChangePayload) => void) => DemoChannel;
  subscribe: () => DemoChannel;
  unsubscribe: () => Promise<'ok'>;
};

/** Reads a realtime filter such as `recipient_id=eq.abc`. Other forms match everything. */
function matchesRowFilter(filter: string | undefined, change: DemoChange): boolean {
  if (!filter) return true;
  const [column, condition] = filter.split('=');
  if (!column || !condition?.startsWith('eq.')) return true;
  const row = change.new ?? change.old;
  return String(row?.[column]) === condition.slice('eq.'.length);
}

function matchesChange(filter: ChangeFilter, change: DemoChange): boolean {
  const eventMatches = !filter.event || filter.event === '*' || filter.event === change.eventType;
  const tableMatches = !filter.table || filter.table === change.table;
  return eventMatches && tableMatches && matchesRowFilter(filter.filter, change);
}

type ChannelRegistry = {
  open: (name: string) => DemoChannel;
};

/**
 * One live-update channel. Handlers added after it is subscribed are ignored,
 * so a screen that subscribes twice still gets each change once.
 * `release` reports whether the caller was the last user of the channel.
 */
function createChannel(store: DemoStore, release: (channel: DemoChannel) => boolean): DemoChannel {
  let handlers: ChangeHandler[] = [];
  let stop: (() => void) | null = null;

  const deliver = (change: DemoChange): void => {
    const payload: ChangePayload = {
      eventType: change.eventType,
      schema: 'public',
      table: change.table,
      new: change.new ?? {},
      old: change.old ?? {},
    };
    handlers
      .filter((handler) => matchesChange(handler.filter, change))
      // Live updates arrive after the write returns, as they do from a server.
      .forEach((handler) => setTimeout(() => handler.callback(payload), 0));
  };

  const channel: DemoChannel = {
    on: (_type, filter, callback) => {
      if (!stop) handlers = [...handlers, { filter, callback }];
      return channel;
    },
    subscribe: () => {
      stop = stop ?? store.subscribe(deliver);
      return channel;
    },
    unsubscribe: async () => {
      if (release(channel)) {
        stop?.();
        stop = null;
      }
      return 'ok';
    },
  };
  return channel;
}

/**
 * Channels are shared by name, as in the real client: asking for a name that
 * is already open returns the same channel. A shared channel closes when its
 * last user lets go of it.
 */
function createChannelRegistry(store: DemoStore): ChannelRegistry {
  let openChannels: Record<string, { channel: DemoChannel; users: number }> = {};

  const releaseFor = (name: string) => (channel: DemoChannel): boolean => {
    const entry = openChannels[name];
    if (!entry || entry.channel !== channel) return false;
    if (entry.users > 1) {
      openChannels = { ...openChannels, [name]: { channel, users: entry.users - 1 } };
      return false;
    }
    openChannels = Object.fromEntries(Object.entries(openChannels).filter(([key]) => key !== name));
    return true;
  };

  const open = (name: string): DemoChannel => {
    const existing = openChannels[name];
    const channel = existing?.channel ?? createChannel(store, releaseFor(name));
    openChannels = { ...openChannels, [name]: { channel, users: (existing?.users ?? 0) + 1 } };
    return channel;
  };

  return { open };
}

export function createDemoClient({ store, user, functions, onSignOut }: DemoClientOptions) {
  const session = { access_token: 'demo', token_type: 'bearer', user };
  const channels = createChannelRegistry(store);
  const refused = async () => ({
    data: { user: null, session: null },
    error: new Error(DEMO_ACCOUNT_MESSAGE),
  });

  return {
    from: (table: string): DemoQuery => createDemoQuery(store, table),
    channel: (name: string): DemoChannel => channels.open(name),
    removeChannel: (channel: DemoChannel) => channel.unsubscribe(),
    functions: {
      invoke: async (name: string, options: { body?: Record<string, unknown> } = {}) => {
        const handler = functions[name];
        if (!handler) {
          return { data: null, error: { message: `"${name}" is not available in the demo.` } };
        }
        return handler(options.body ?? {});
      },
    },
    auth: {
      getSession: async () => ({ data: { session }, error: null }),
      getUser: async () => ({ data: { user }, error: null }),
      onAuthStateChange: (callback: (event: string, current: typeof session | null) => void) => {
        const timer = setTimeout(() => callback('SIGNED_IN', session), 0);
        return { data: { subscription: { unsubscribe: () => clearTimeout(timer) } } };
      },
      signOut: async () => {
        onSignOut();
        return { error: null };
      },
      signInWithPassword: refused,
      signUp: refused,
      updateUser: refused,
      resetPasswordForEmail: async () => ({ data: null, error: new Error(DEMO_ACCOUNT_MESSAGE) }),
    },
  };
}

export type DemoClient = ReturnType<typeof createDemoClient>;
