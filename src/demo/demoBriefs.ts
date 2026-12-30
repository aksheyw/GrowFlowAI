import { DEMO_NOTE_IDS, DEMO_PEOPLE, shiftDays } from './demoData';
import type { DemoRow } from './demoStore';

/**
 * Saved AI results for demo mode. The demo never calls a model: it plays back
 * the results below for the sample notes. The app says so on screen.
 */
export type DemoBrief = {
  tldr: string;
  decisions: string[];
  actionItems: string[];
  emailFormat: string;
  chatFormat: string;
  documentFormat: string;
};

type BriefSource = { title: string; tldr: string; decisions: string[]; actionItems: string[] };

function bullets(items: string[]): string {
  return items.map((item) => `- ${item}`).join('\n');
}

function buildBrief({ title, tldr, decisions, actionItems }: BriefSource): DemoBrief {
  return {
    tldr,
    decisions,
    actionItems,
    emailFormat: `**Subject:** ${title}: summary and next steps\n\nHi all,\n\n${tldr}\n\n**Decisions**\n${bullets(decisions)}\n\n**Risks and actions**\n${bullets(actionItems)}\n\nThanks,\nSam`,
    chatFormat: `${title}\nBLUF: ${tldr}\nDecisions:\n${bullets(decisions)}\nActions:\n${bullets(actionItems)}`,
    documentFormat: `## ${title}\n\n**Summary**\n${tldr}\n\n**Key decisions**\n${bullets(decisions)}\n\n**Risks and actions**\n${bullets(actionItems)}`,
  };
}

const ROADMAP_BRIEF = buildBrief({
  title: 'Q1 roadmap review',
  tldr: 'Onboarding is the top Q1 bet, the search rewrite moves to Q2, and pricing variant B ships this sprint.',
  decisions: [
    'The onboarding revamp is the top priority for Q1.',
    'The search rewrite moves to Q2.',
    'Pricing page variant B ships this sprint.',
  ],
  actionItems: [
    'Risk: onboarding analytics events do not fire on Android, so the funnel numbers cannot be trusted yet.',
    'Sam: finish the pricing page launch checklist. Marketing is waiting.',
    'Priya: share the onboarding funnel numbers this week.',
    'Sam: write a one-page summary before the next staff meeting.',
  ],
});

const NORTHWIND_BRIEF = buildBrief({
  title: 'Northwind onboarding call',
  tldr: 'Northwind is happy and renews in March, but single sign-on is a hard requirement before they roll out.',
  decisions: [
    'Single sign-on must be ready before Northwind rolls out.',
    'Northwind gets an admin training session the week after next.',
  ],
  actionItems: [
    'Risk: their bulk import failed on a 4,000-row CSV file. The cause is not known yet.',
    'Sam: confirm the single sign-on timeline with engineering.',
    'Jordan: check the logs for the failed import.',
    'Priya: schedule the admin training session.',
  ],
});

const SYNC_BRIEF = buildBrief({
  title: 'Weekly team sync',
  tldr: 'The sprint demo is in three days, the settings page design review is done, and release duty needs a swap for next week.',
  decisions: ['The demo script must be ready the day before the sprint demo.'],
  actionItems: [
    'Risk: nobody owns the room booking for the offsite planning.',
    'Sam: prepare the sprint demo script.',
    'Jordan: swap the release duty for next week.',
    'Priya: finish the two changes from the settings page design review.',
  ],
});

const HIRING_BRIEF = buildBrief({
  title: 'Hiring sync',
  tldr: 'Three backend candidates move to onsite interviews, and the PM role still has no scorecard with interviews about to start.',
  decisions: ['Three backend candidates move to the onsite stage.'],
  actionItems: [
    'Risk: the PM role has no scorecard and interviews start soon.',
    'Risk: the designer offer has been stuck with the recruiter for days.',
    'Jordan: send the take-home test to the two new backend candidates.',
    'Sam: draft the PM scorecard this week.',
  ],
});

/** The messy note a visitor can process in the demo. */
export const DEMO_SAMPLE_NOTE = `hiring sync, quick notes

- Backend role: 3 candidates through to onsite. Jordan to send the take-home to the two new ones tomorrow
- we still dont have a scorecard for the PM role!! Sam to draft one this week, urgent, interviews start soon
- Priya will chase the recruiter about the designer offer, it has been stuck for days
- someone should update the careers page, the old perks list is wrong. low priority`;

function normalise(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function isDemoSampleNote(text: string): boolean {
  return normalise(text) === normalise(DEMO_SAMPLE_NOTE);
}

/** The tasks the demo creates from the sample note. */
export function buildSampleTasks(now: Date, noteId: string, userId: string): Record<string, unknown>[] {
  const base = { note_id: noteId, user_id: userId, status: 'Not Started', google_event_id: null };
  return [
    { ...base, description: 'Send the take-home test to the two new backend candidates', assignee_id: DEMO_PEOPLE.jordan, priority: 'Medium', deadline: shiftDays(now, 1) },
    { ...base, description: 'Draft the scorecard for the PM role', assignee_id: DEMO_PEOPLE.sam, priority: 'High', deadline: shiftDays(now, 4) },
    { ...base, description: 'Chase the recruiter about the designer offer', assignee_id: DEMO_PEOPLE.priya, priority: 'Medium', deadline: null },
    { ...base, description: 'Update the perks list on the careers page', assignee_id: null, priority: 'Low', deadline: null },
  ];
}

const BRIEF_BY_NOTE_ID: Record<string, DemoBrief> = {
  [DEMO_NOTE_IDS.roadmap]: ROADMAP_BRIEF,
  [DEMO_NOTE_IDS.northwind]: NORTHWIND_BRIEF,
  [DEMO_NOTE_IDS.sync]: SYNC_BRIEF,
};

/** The saved brief for a demo note, or null when the note is not one of the samples. */
export function demoBriefForNote(note: DemoRow): DemoBrief | null {
  const seeded = BRIEF_BY_NOTE_ID[note.id];
  if (seeded) return seeded;
  return typeof note.content === 'string' && isDemoSampleNote(note.content) ? HIRING_BRIEF : null;
}

/** The note that already has a brief when the demo opens. */
export const DEMO_NOTE_WITH_BRIEF = DEMO_NOTE_IDS.roadmap;
