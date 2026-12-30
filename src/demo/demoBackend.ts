import { buildDemoSeed, buildDemoTasksForNote, DEMO_USER_ID } from './demoData';
import {
  buildSampleTasks,
  DEMO_NOTE_WITH_BRIEF,
  demoBriefForNote,
  isDemoSampleNote,
} from './demoBriefs';
import { DEMO_SAMPLE_ONLY_MESSAGE } from './demoMode';
import type { DemoFunction } from './demoClient';
import type { DemoChange, DemoRow, DemoStore, DemoTables } from './demoStore';

/**
 * The server side of demo mode: what the database triggers, the task
 * extraction function and the summary webhook do in the real app.
 * Here they play back saved results after a short wait.
 */
export const DEMO_EXTRACTION_DELAY_MS = 2600;
export const DEMO_SUMMARY_DELAY_MS = 3200;

export type DemoBackendOptions = {
  now?: () => Date;
  wait?: (milliseconds: number) => Promise<void>;
};

function defaultWait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** The seed tables, with the saved brief already on one note. */
export function buildDemoTables(now: Date): DemoTables {
  const seed = buildDemoSeed(now);
  return {
    ...seed,
    notes: seed.notes.map((note) =>
      note.id === DEMO_NOTE_WITH_BRIEF ? { ...note, leadership_brief: demoBriefForNote(note) } : note,
    ),
  };
}

function findNote(store: DemoStore, noteId: unknown): DemoRow | undefined {
  return store.rows('notes').find((note) => note.id === noteId);
}

function tasksToCreate(now: Date, note: DemoRow): Record<string, unknown>[] | null {
  const seeded = buildDemoTasksForNote(now, note.id);
  if (seeded.length > 0) return seeded;
  if (typeof note.content === 'string' && isDemoSampleNote(note.content)) {
    return buildSampleTasks(now, note.id, DEMO_USER_ID);
  }
  return null;
}

export function createDemoFunctions(
  store: DemoStore,
  options: DemoBackendOptions = {},
): Record<string, DemoFunction> {
  const now = options.now ?? (() => new Date());
  const wait = options.wait ?? defaultWait;

  const processNotes: DemoFunction = async (body) => {
    await wait(DEMO_EXTRACTION_DELAY_MS);
    const note = findNote(store, body.note_id);
    const tasks = note ? tasksToCreate(now(), note) : null;
    if (!note || !tasks) {
      return { data: null, error: { message: DEMO_SAMPLE_ONLY_MESSAGE } };
    }
    const alreadyHasTasks = store.rows('tasks').some((task) => task.note_id === note.id);
    const created = alreadyHasTasks ? [] : store.insert('tasks', tasks);
    store.update('notes', (row) => row.id === note.id, { processed: true });
    return { data: { success: true, created: created.length, tasks: created }, error: null };
  };

  return { 'process-ai-notes': processNotes };
}

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function readJsonBody(init: RequestInit): Record<string, unknown> {
  try {
    return typeof init.body === 'string' ? JSON.parse(init.body) : {};
  } catch {
    return {};
  }
}

/** Stands in for the n8n webhooks. Only the summary webhook does anything in the demo. */
export async function demoN8nFetch(
  store: DemoStore,
  path: string,
  init: RequestInit = {},
  options: DemoBackendOptions = {},
): Promise<Response> {
  const wait = options.wait ?? defaultWait;
  if (path !== 'generate-summary') {
    return jsonResponse({ status: 'error', message: 'This is not available in the demo.' }, 503);
  }

  const body = readJsonBody(init);
  const note = findNote(store, body.noteId ?? body.note_id);
  const brief = note ? demoBriefForNote(note) : null;
  await wait(DEMO_SUMMARY_DELAY_MS);
  if (!note || !brief) {
    return jsonResponse({ status: 'error', message: 'No saved summary for this note.' }, 404);
  }
  store.update('notes', (row) => row.id === note.id, { leadership_brief: brief });
  return jsonResponse({ status: 'success', data: brief }, 200);
}

function notification(type: string, task: DemoRow, message: string): Record<string, unknown> {
  return {
    recipient_id: DEMO_USER_ID,
    actor_id: DEMO_USER_ID,
    type,
    task_id: task.id,
    message,
    read: false,
  };
}

function notificationFor(change: DemoChange): Record<string, unknown> | null {
  const task = change.new;
  if (change.table !== 'tasks' || !task) return null;
  const description = typeof task.description === 'string' ? task.description : 'Task';

  if (change.eventType === 'INSERT' && task.assignee_id === DEMO_USER_ID) {
    return notification('assigned', task, `You have been assigned a new task: ${description}`);
  }
  if (change.eventType === 'UPDATE' && change.old?.status !== task.status) {
    return task.status === 'Done'
      ? notification('completed', task, `Task completed: ${description}`)
      : notification('updated', task, `Task status updated to ${String(task.status)}: ${description}`);
  }
  return null;
}

/** Mirrors the database triggers that write a notification when a task changes. */
export function installDemoTriggers(store: DemoStore): () => void {
  return store.subscribe((change) => {
    const row = notificationFor(change);
    if (row) store.insert('notifications', [row]);
  });
}
