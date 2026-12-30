import type { DemoRow, DemoTables } from './demoStore';

/**
 * Sample data for demo mode. Every person, company and meeting here is made up.
 * Dates are set relative to the moment the demo opens, so it never looks stale.
 */
export const DEMO_USER_ID = 'demo-user-sam';
const PRIYA_ID = 'demo-user-priya';
const JORDAN_ID = 'demo-user-jordan';

export const DEMO_USER = { id: DEMO_USER_ID, email: 'sam@growflow.example' };

export const DEMO_NOTE_IDS = {
  roadmap: 'demo-note-roadmap',
  northwind: 'demo-note-northwind',
  sync: 'demo-note-sync',
} as const;

const MINUTE_MS = 60 * 1000;

/** A moment `days` away from `now`, at midday so the date is the same in every time zone. */
export function shiftDays(now: Date, days: number): string {
  const shifted = new Date(now);
  shifted.setDate(shifted.getDate() + days);
  shifted.setHours(12, 0, 0, 0);
  return shifted.toISOString();
}

function plusMinutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * MINUTE_MS).toISOString();
}

function profile(id: string, fullName: string, email: string, createdAt: string): DemoRow {
  return {
    id,
    email,
    full_name: fullName,
    avatar_url: null,
    allowed_ingest_emails: [],
    auto_calendar_sync: false,
    created_at: createdAt,
    updated_at: createdAt,
  };
}

const ROADMAP_NOTE = `Q1 roadmap review. Sam, Priya, Jordan. Ran 40 minutes.

- Onboarding revamp is the top bet for Q1. Drop-off on step 3 is still the worst part of the funnel. Priya to share the funnel numbers this week.
- Search rewrite moves to Q2. Nobody argued. Jordan will tell the search team.
- Pricing page test: we agreed to ship variant B this sprint. Sam owns the launch checklist. Urgent, marketing is waiting.
- Need a one-page summary for leadership before the next staff meeting. Sam.
- Jordan flagged that the onboarding analytics events are not firing on Android. Needs a fix before we can trust any numbers.`;

const NORTHWIND_NOTE = `Call with Northwind (their ops lead and two admins). Typed during the call, sorry for typos.

they want SSO before rollout. hard requirement from their IT. Sam to confirm the timeline with eng
bulk import failed for them on a 4k row csv. Jordan to look at the logs
they asked for a training session for admins, the week after next. Priya to schedule
renewal is in March. they sounded happy overall. send a recap email today`;

const SYNC_NOTE = `Weekly sync, short one.

Sam: sprint demo is in three days. Need the demo script ready the day before.
Priya: design review for the new settings page is done, two small changes left.
Jordan: on call next week, so swap the release duty with someone.
Also: book a room for the offsite planning. Nobody owns it yet.`;

type NoteSeed = { id: string; title: string; content: string; daysAgo: number };

const NOTE_SEEDS: NoteSeed[] = [
  { id: DEMO_NOTE_IDS.roadmap, title: 'Q1 roadmap review', content: ROADMAP_NOTE, daysAgo: 6 },
  { id: DEMO_NOTE_IDS.northwind, title: 'Northwind onboarding call', content: NORTHWIND_NOTE, daysAgo: 2 },
  { id: DEMO_NOTE_IDS.sync, title: 'Weekly team sync', content: SYNC_NOTE, daysAgo: 1 },
];

type TaskSeed = {
  id: string;
  noteId: string;
  description: string;
  assigneeId: string | null;
  status: 'Not Started' | 'In Progress' | 'Done';
  priority: 'Low' | 'Medium' | 'High';
  /** Days from now. Null means no deadline. */
  dueInDays: number | null;
};

const TASK_SEEDS: TaskSeed[] = [
  { id: 'demo-task-funnel', noteId: DEMO_NOTE_IDS.roadmap, description: 'Share the onboarding funnel numbers', assigneeId: PRIYA_ID, status: 'In Progress', priority: 'Medium', dueInDays: 2 },
  { id: 'demo-task-search', noteId: DEMO_NOTE_IDS.roadmap, description: 'Tell the search team the rewrite moves to Q2', assigneeId: JORDAN_ID, status: 'Done', priority: 'Low', dueInDays: null },
  { id: 'demo-task-pricing', noteId: DEMO_NOTE_IDS.roadmap, description: 'Finish the pricing page launch checklist', assigneeId: DEMO_USER_ID, status: 'In Progress', priority: 'High', dueInDays: 1 },
  { id: 'demo-task-summary', noteId: DEMO_NOTE_IDS.roadmap, description: 'Write a one-page roadmap summary for leadership', assigneeId: DEMO_USER_ID, status: 'Not Started', priority: 'Medium', dueInDays: 3 },
  { id: 'demo-task-android', noteId: DEMO_NOTE_IDS.roadmap, description: 'Fix the onboarding analytics events on Android', assigneeId: JORDAN_ID, status: 'Not Started', priority: 'High', dueInDays: -1 },
  { id: 'demo-task-sso', noteId: DEMO_NOTE_IDS.northwind, description: 'Confirm the SSO timeline with engineering', assigneeId: DEMO_USER_ID, status: 'Not Started', priority: 'High', dueInDays: 2 },
  { id: 'demo-task-import', noteId: DEMO_NOTE_IDS.northwind, description: 'Check the logs for the failed 4,000-row CSV import', assigneeId: JORDAN_ID, status: 'In Progress', priority: 'Medium', dueInDays: 1 },
  { id: 'demo-task-training', noteId: DEMO_NOTE_IDS.northwind, description: 'Schedule an admin training session for Northwind', assigneeId: PRIYA_ID, status: 'Not Started', priority: 'Low', dueInDays: 9 },
  { id: 'demo-task-recap', noteId: DEMO_NOTE_IDS.northwind, description: 'Send the recap email to Northwind', assigneeId: DEMO_USER_ID, status: 'Done', priority: 'Medium', dueInDays: null },
  { id: 'demo-task-script', noteId: DEMO_NOTE_IDS.sync, description: 'Prepare the sprint demo script', assigneeId: DEMO_USER_ID, status: 'Not Started', priority: 'Medium', dueInDays: 2 },
  { id: 'demo-task-settings', noteId: DEMO_NOTE_IDS.sync, description: 'Finish the two changes from the settings page design review', assigneeId: PRIYA_ID, status: 'Done', priority: 'Low', dueInDays: null },
  { id: 'demo-task-release', noteId: DEMO_NOTE_IDS.sync, description: 'Swap the release duty for next week', assigneeId: JORDAN_ID, status: 'Not Started', priority: 'Medium', dueInDays: 5 },
  { id: 'demo-task-room', noteId: DEMO_NOTE_IDS.sync, description: 'Book a room for the offsite planning', assigneeId: null, status: 'Not Started', priority: 'Low', dueInDays: null },
];

type NotificationSeed = {
  id: string;
  type: 'assigned' | 'updated' | 'completed';
  taskId: string;
  message: string;
  read: boolean;
  hoursAgo: number;
};

const NOTIFICATION_SEEDS: NotificationSeed[] = [
  { id: 'demo-notification-1', type: 'updated', taskId: 'demo-task-import', message: 'Task status updated to In Progress: Check the logs for the failed 4,000-row CSV import', read: false, hoursAgo: 3 },
  { id: 'demo-notification-2', type: 'completed', taskId: 'demo-task-settings', message: 'Task completed: Finish the two changes from the settings page design review', read: false, hoursAgo: 20 },
  { id: 'demo-notification-3', type: 'assigned', taskId: 'demo-task-sso', message: 'You have been assigned a new task: Confirm the SSO timeline with engineering', read: true, hoursAgo: 47 },
  { id: 'demo-notification-4', type: 'completed', taskId: 'demo-task-recap', message: 'Task completed: Send the recap email to Northwind', read: true, hoursAgo: 44 },
];

function noteCreatedAt(now: Date, seed: NoteSeed): string {
  return shiftDays(now, -seed.daysAgo);
}

function buildNotes(now: Date): DemoRow[] {
  return NOTE_SEEDS.map((seed) => {
    const createdAt = noteCreatedAt(now, seed);
    return {
      id: seed.id,
      user_id: DEMO_USER_ID,
      content: seed.content,
      processed: true,
      meeting_title: seed.title,
      meeting_date: createdAt,
      meeting_participants: null,
      meeting_location: null,
      meeting_summary: null,
      leadership_brief: null,
      created_at: createdAt,
      updated_at: createdAt,
    };
  });
}

/** The seeded tasks for one note, as rows. Also used to re-create them if a visitor deletes them. */
export function buildDemoTasksForNote(now: Date, noteId: string): DemoRow[] {
  const seed = NOTE_SEEDS.find((note) => note.id === noteId);
  if (!seed) return [];
  const noteTime = noteCreatedAt(now, seed);
  return TASK_SEEDS.filter((task) => task.noteId === noteId).map((task, index) => {
    const createdAt = plusMinutes(noteTime, index + 1);
    return {
      id: task.id,
      note_id: task.noteId,
      user_id: DEMO_USER_ID,
      assignee_id: task.assigneeId,
      description: task.description,
      status: task.status,
      priority: task.priority,
      deadline: task.dueInDays === null ? null : shiftDays(now, task.dueInDays),
      google_event_id: null,
      created_at: createdAt,
      updated_at: createdAt,
    };
  });
}

function buildNotifications(now: Date): DemoRow[] {
  return NOTIFICATION_SEEDS.map((seed) => {
    const createdAt = new Date(now.getTime() - seed.hoursAgo * 60 * MINUTE_MS).toISOString();
    return {
      id: seed.id,
      recipient_id: DEMO_USER_ID,
      actor_id: DEMO_USER_ID,
      type: seed.type,
      task_id: seed.taskId,
      message: seed.message,
      read: seed.read,
      created_at: createdAt,
      updated_at: createdAt,
    };
  });
}

export function buildDemoSeed(now: Date): DemoTables {
  const joined = shiftDays(now, -60);
  return {
    profiles: [
      profile(DEMO_USER_ID, 'Sam Carter', DEMO_USER.email, joined),
      profile(PRIYA_ID, 'Priya Nair', 'priya@growflow.example', joined),
      profile(JORDAN_ID, 'Jordan Lee', 'jordan@growflow.example', joined),
    ],
    notes: buildNotes(now),
    tasks: NOTE_SEEDS.flatMap((note) => buildDemoTasksForNote(now, note.id)),
    notifications: buildNotifications(now),
  };
}

export const DEMO_PEOPLE = { sam: DEMO_USER_ID, priya: PRIYA_ID, jordan: JORDAN_ID } as const;
