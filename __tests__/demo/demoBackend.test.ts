import { describe, it, expect, vi } from 'vitest';
import {
    buildDemoTables,
    createDemoFunctions,
    demoN8nFetch,
    installDemoTriggers,
} from '../../src/demo/demoBackend';
import { DEMO_SAMPLE_NOTE, isDemoSampleNote } from '../../src/demo/demoBriefs';
import { createDemoClient } from '../../src/demo/demoClient';
import { DEMO_NOTE_IDS, DEMO_USER, DEMO_USER_ID } from '../../src/demo/demoData';
import { DEMO_SAMPLE_ONLY_MESSAGE, isDemoMode } from '../../src/demo/demoMode';
import { createDemoStore } from '../../src/demo/demoStore';

const NOW = new Date('2027-01-10T09:00:00.000Z');
const noWait = async () => {};

function setup() {
    const store = createDemoStore(buildDemoTables(NOW), { now: () => NOW });
    installDemoTriggers(store);
    const onSignOut = vi.fn();
    const client = createDemoClient({
        store,
        user: DEMO_USER,
        functions: createDemoFunctions(store, { now: () => NOW, wait: noWait }),
        onSignOut,
    });
    return { store, client, onSignOut };
}

describe('demo sample data', () => {
    it('gives every task a note and a known assignee, with no dangling ids', () => {
        const tables = buildDemoTables(NOW);
        const noteIds = tables.notes.map((note) => note.id);
        const profileIds = tables.profiles.map((profile) => profile.id);
        expect(tables.tasks.length).toBeGreaterThan(8);
        tables.tasks.forEach((task) => {
            expect(noteIds).toContain(task.note_id);
            if (task.assignee_id !== null) expect(profileIds).toContain(task.assignee_id);
        });
    });

    it('sets deadlines relative to the day the demo opens', () => {
        const laterTables = buildDemoTables(new Date('2028-06-01T09:00:00.000Z'));
        const pricing = laterTables.tasks.find((task) => task.id === 'demo-task-pricing');
        expect(String(pricing?.deadline).startsWith('2028-06-0')).toBe(true);
    });

    it('starts with a saved brief on exactly one note', () => {
        const withBrief = buildDemoTables(NOW).notes.filter((note) => note.leadership_brief);
        expect(withBrief.map((note) => note.id)).toEqual([DEMO_NOTE_IDS.roadmap]);
    });

    it('uses only the reserved example domain for email addresses', () => {
        buildDemoTables(NOW).profiles.forEach((profile) => {
            expect(String(profile.email).endsWith('@growflow.example')).toBe(true);
        });
    });
});

describe('demo mode flag', () => {
    it('is off where there is no browser session storage', () => {
        expect(isDemoMode()).toBe(false);
    });
});

describe('demo note processing', () => {
    it('recognises the sample note whatever the spacing', () => {
        expect(isDemoSampleNote(`  ${DEMO_SAMPLE_NOTE.replace(/\n/g, '\n  ')}  `)).toBe(true);
        expect(isDemoSampleNote('buy milk')).toBe(false);
    });

    it('creates the saved tasks for the sample note and marks it processed', async () => {
        const { client, store } = setup();
        const { data: note } = await client.from('notes')
            .insert({ user_id: DEMO_USER_ID, content: DEMO_SAMPLE_NOTE, processed: false })
            .select()
            .single();
        const noteId = (note as { id: string }).id;

        const { data, error } = await client.functions.invoke('process-ai-notes', { body: { note_id: noteId } });

        expect(error).toBeNull();
        expect((data as { created: number }).created).toBe(4);
        expect(store.rows('tasks').filter((task) => task.note_id === noteId)).toHaveLength(4);
        expect(store.rows('notes').find((row) => row.id === noteId)?.processed).toBe(true);
    });

    it('refuses a note that is not a sample, and creates nothing', async () => {
        const { client, store } = setup();
        const taskCount = store.rows('tasks').length;
        const { data: note } = await client.from('notes').insert({ content: 'buy milk' }).select().single();

        const result = await client.functions.invoke('process-ai-notes', { body: { note_id: (note as { id: string }).id } });

        expect(result.data).toBeNull();
        expect(result.error?.message).toBe(DEMO_SAMPLE_ONLY_MESSAGE);
        expect(store.rows('tasks')).toHaveLength(taskCount);
    });

    it('does not duplicate tasks when a seeded note is processed again', async () => {
        const { client, store } = setup();
        const before = store.rows('tasks').length;
        const { data } = await client.functions.invoke('process-ai-notes', { body: { note_id: DEMO_NOTE_IDS.sync } });
        expect((data as { created: number }).created).toBe(0);
        expect(store.rows('tasks')).toHaveLength(before);
    });

    it('reports an unknown function as an error, without throwing', async () => {
        const { client } = setup();
        const result = await client.functions.invoke('send-money', { body: {} });
        expect(result.data).toBeNull();
        expect(result.error?.message).toContain('not available in the demo');
    });
});

describe('demo webhooks', () => {
    it('saves the brief on the note and returns it', async () => {
        const { store } = setup();
        const response = await demoN8nFetch(
            store,
            'generate-summary',
            { method: 'POST', body: JSON.stringify({ note_id: DEMO_NOTE_IDS.northwind }) },
            { wait: noWait },
        );
        const body = await response.json();
        expect(response.ok).toBe(true);
        expect(body.status).toBe('success');
        expect(body.data.decisions.length).toBeGreaterThan(0);
        expect(store.rows('notes').find((note) => note.id === DEMO_NOTE_IDS.northwind)?.leadership_brief).toEqual(body.data);
    });

    it('accepts the noteId spelling as well', async () => {
        const { store } = setup();
        const response = await demoN8nFetch(store, 'generate-summary', { body: JSON.stringify({ noteId: DEMO_NOTE_IDS.sync }) }, { wait: noWait });
        expect(response.status).toBe(200);
    });

    it('answers 404 for an unknown note and 503 for every other webhook', async () => {
        const { store } = setup();
        expect((await demoN8nFetch(store, 'generate-summary', { body: '{"note_id":"nope"}' }, { wait: noWait })).status).toBe(404);
        expect((await demoN8nFetch(store, 'generate-summary', { body: 'not json' }, { wait: noWait })).status).toBe(404);
        expect((await demoN8nFetch(store, 'growflow-transcribe', {}, { wait: noWait })).status).toBe(503);
        expect((await demoN8nFetch(store, 'manual-calendar-sync', {}, { wait: noWait })).status).toBe(503);
    });

    it('never calls the network', async () => {
        const { store, client } = setup();
        const fetchSpy = vi.spyOn(globalThis, 'fetch');
        await demoN8nFetch(store, 'generate-summary', { body: JSON.stringify({ note_id: DEMO_NOTE_IDS.sync }) }, { wait: noWait });
        await client.from('tasks').select('*');
        await client.functions.invoke('process-ai-notes', { body: { note_id: DEMO_NOTE_IDS.sync } });
        expect(fetchSpy).not.toHaveBeenCalled();
        fetchSpy.mockRestore();
    });
});

describe('demo notifications', () => {
    it('writes a notification when a task is completed or its status changes', async () => {
        const { client, store } = setup();
        const before = store.rows('notifications').length;
        await client.from('tasks').update({ status: 'Done' }).eq('id', 'demo-task-script');
        await client.from('tasks').update({ status: 'In Progress' }).eq('id', 'demo-task-sso');
        await client.from('tasks').update({ priority: 'Low' }).eq('id', 'demo-task-sso');
        const added = store.rows('notifications').slice(before);
        expect(added.map((row) => row.type)).toEqual(['completed', 'updated']);
        expect(added[0].message).toBe('Task completed: Prepare the sprint demo script');
    });
});

describe('demo sign-in state and live updates', () => {
    it('is always signed in as the demo user, and refuses real sign-in', async () => {
        const { client, onSignOut } = setup();
        expect((await client.auth.getSession()).data.session.user.id).toBe(DEMO_USER_ID);
        expect((await client.auth.signInWithPassword()).error?.message).toContain('Exit the demo');
        await client.auth.signOut();
        expect(onSignOut).toHaveBeenCalledTimes(1);
    });

    it('delivers matching changes to a channel, after the write returns, until it is removed', async () => {
        vi.useFakeTimers();
        const { client } = setup();
        const seen: string[] = [];
        const channel = client.channel('test')
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'tasks' }, (payload) => seen.push(`task:${payload.new.id}`))
            .on('postgres_changes', { event: '*', table: 'notifications', filter: `recipient_id=eq.${DEMO_USER_ID}` }, (payload) => seen.push(`notification:${payload.eventType}`))
            .on('postgres_changes', { event: '*', table: 'notifications', filter: 'recipient_id=eq.someone-else' }, () => seen.push('wrong recipient'))
            .subscribe();

        await client.from('tasks').update({ status: 'Done' }).eq('id', 'demo-task-script');
        expect(seen).toEqual([]);
        vi.runAllTimers();
        expect(seen).toEqual(['task:demo-task-script', 'notification:INSERT']);

        await client.removeChannel(channel);
        await client.from('tasks').update({ status: 'Not Started' }).eq('id', 'demo-task-script');
        vi.runAllTimers();
        expect(seen).toHaveLength(2);
        vi.useRealTimers();
    });

    it('delivers a change once when one screen subscribes to the same channel name twice', async () => {
        vi.useFakeTimers();
        const { client } = setup();
        const seen: string[] = [];
        const subscribe = () => client.channel('notifications')
            .on('postgres_changes', { event: 'INSERT', table: 'notifications' }, () => seen.push('insert'))
            .subscribe();
        const first = subscribe();
        const second = subscribe();
        expect(second).toBe(first);

        await client.from('tasks').update({ status: 'Done' }).eq('id', 'demo-task-script');
        vi.runAllTimers();
        expect(seen).toEqual(['insert']);

        // One user lets go. The other still gets changes.
        await client.removeChannel(second);
        await client.from('tasks').update({ status: 'Done' }).eq('id', 'demo-task-sso');
        vi.runAllTimers();
        expect(seen).toEqual(['insert', 'insert']);

        await client.removeChannel(first);
        await client.from('tasks').update({ status: 'Done' }).eq('id', 'demo-task-pricing');
        vi.runAllTimers();
        expect(seen).toHaveLength(2);
        vi.useRealTimers();
    });
});
