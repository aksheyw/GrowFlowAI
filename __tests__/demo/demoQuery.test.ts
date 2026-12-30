import { describe, it, expect } from 'vitest';
import { createDemoQuery } from '../../src/demo/demoQuery';
import { createDemoStore } from '../../src/demo/demoStore';
import type { DemoTables } from '../../src/demo/demoStore';

const FIXED_NOW = new Date('2027-01-10T09:00:00.000Z');

function seed(): DemoTables {
    return {
        profiles: [
            { id: 'u1', full_name: 'Sam Carter', email: 'sam@growflow.example' },
            { id: 'u2', full_name: 'Priya Nair', email: 'priya@growflow.example' },
        ],
        notes: [{ id: 'n1', user_id: 'u1', content: 'note one', created_at: '2027-01-01T00:00:00.000Z' }],
        tasks: [
            { id: 't1', note_id: 'n1', user_id: 'u1', assignee_id: 'u2', status: 'Done', created_at: '2027-01-02T00:00:00.000Z' },
            { id: 't2', note_id: 'n1', user_id: 'u1', assignee_id: null, status: 'Not Started', created_at: '2027-01-03T00:00:00.000Z' },
            { id: 't3', note_id: null, user_id: 'u1', assignee_id: 'u1', status: 'Not Started', created_at: '2027-01-01T00:00:00.000Z' },
        ],
    };
}

function setup() {
    let counter = 0;
    const store = createDemoStore(seed(), { now: () => FIXED_NOW, newId: () => `new-${++counter}` });
    return { store, from: (table: string) => createDemoQuery(store, table) };
}

describe('demo query builder', () => {
    it('returns every row of a table, and an empty list for an unknown table', async () => {
        const { from } = setup();
        expect((await from('tasks').select('*')).data).toHaveLength(3);
        expect(await from('task_details').select('*')).toEqual({ data: [], error: null });
    });

    it('filters with eq and neq', async () => {
        const { from } = setup();
        const { data } = await from('tasks').select('*').eq('note_id', 'n1').neq('id', 't1');
        expect((data as { id: string }[]).map((row) => row.id)).toEqual(['t2']);
    });

    it('orders both ways and applies a limit', async () => {
        const { from } = setup();
        const newestFirst = await from('tasks').select('*').order('created_at', { ascending: false }).limit(2);
        expect((newestFirst.data as { id: string }[]).map((row) => row.id)).toEqual(['t2', 't1']);
        const oldestFirst = await from('tasks').select('*').order('created_at');
        expect((oldestFirst.data as { id: string }[]).map((row) => row.id)).toEqual(['t3', 't1', 't2']);
    });

    it('attaches related rows named in the select, and null when there is none', async () => {
        const { from } = setup();
        const { data } = await from('tasks')
            .select('*, assignee:assignee_id(id, full_name), note:note_id(id, content)')
            .order('created_at');
        const rows = data as { id: string; assignee: { full_name: string } | null; note: { id: string } | null }[];
        expect(rows[1].assignee?.full_name).toBe('Priya Nair');
        expect(rows[1].note?.id).toBe('n1');
        expect(rows[2].assignee).toBeNull();
        expect(rows[0].note).toBeNull();
    });

    it('single returns an error for no match, maybeSingle returns null', async () => {
        const { from } = setup();
        const single = await from('notes').select('*').eq('id', 'missing').single();
        expect(single.data).toBeNull();
        expect(single.error?.message).toBe('No rows found');
        expect(await from('notes').select('*').eq('id', 'missing').maybeSingle()).toEqual({ data: null, error: null });
        expect(((await from('notes').select('*').eq('id', 'n1').single()).data as { id: string }).id).toBe('n1');
    });

    it('inserts a row with an id and timestamps, and returns it when asked', async () => {
        const { from, store } = setup();
        const { data, error } = await from('notes').insert({ user_id: 'u1', content: 'new', processed: false }).select().single();
        expect(error).toBeNull();
        expect(data).toMatchObject({ id: 'new-1', content: 'new', created_at: FIXED_NOW.toISOString() });
        expect(store.rows('notes')).toHaveLength(2);
        expect((await from('notes').insert([{ content: 'quiet' }])).data).toBeNull();
    });

    it('updates only the matching rows and leaves the old row objects untouched', async () => {
        const { from, store } = setup();
        const before = store.rows('tasks');
        await from('tasks').update({ status: 'In Progress' }).eq('id', 't2');
        expect(store.rows('tasks').find((row) => row.id === 't2')?.status).toBe('In Progress');
        expect(store.rows('tasks').find((row) => row.id === 't1')?.status).toBe('Done');
        expect(before.find((row) => row.id === 't2')?.status).toBe('Not Started');
    });

    it('deletes the matching rows', async () => {
        const { from, store } = setup();
        await from('tasks').delete().eq('note_id', 'n1');
        expect(store.rows('tasks').map((row) => row.id)).toEqual(['t3']);
    });

    it('does nothing until it is awaited', async () => {
        const { from, store } = setup();
        const pending = from('tasks').delete().eq('id', 't1');
        expect(store.rows('tasks')).toHaveLength(3);
        await pending;
        expect(store.rows('tasks')).toHaveLength(2);
    });
});

describe('demo store changes', () => {
    it('tells listeners about inserts, updates and deletes, and stops after unsubscribe', () => {
        const { store } = setup();
        const seen: string[] = [];
        const stop = store.subscribe((change) => seen.push(`${change.eventType}:${change.table}`));
        store.insert('notes', [{ content: 'x' }]);
        store.update('tasks', (row) => row.id === 't1', { status: 'In Progress' });
        store.remove('tasks', (row) => row.id === 't3');
        stop();
        store.insert('notes', [{ content: 'y' }]);
        expect(seen).toEqual(['INSERT:notes', 'UPDATE:tasks', 'DELETE:tasks']);
    });
});
