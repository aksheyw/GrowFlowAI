import { createDemoClient } from './demoClient';
import type { DemoClient } from './demoClient';
import { buildDemoTables, createDemoFunctions, installDemoTriggers } from './demoBackend';
import { DEMO_USER } from './demoData';
import { exitDemo } from './demoMode';
import { createDemoStore } from './demoStore';
import type { DemoStore } from './demoStore';

export type DemoRuntime = { store: DemoStore; client: DemoClient };

let runtime: DemoRuntime | null = null;

/** The one demo store and client for this page load. Built on first use. */
export function getDemoRuntime(): DemoRuntime {
  if (runtime) return runtime;

  const store = createDemoStore(buildDemoTables(new Date()));
  installDemoTriggers(store);
  const client = createDemoClient({
    store,
    user: DEMO_USER,
    functions: createDemoFunctions(store),
    onSignOut: exitDemo,
  });

  runtime = { store, client };
  return runtime;
}
