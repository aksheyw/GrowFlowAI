import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import { isDemoMode } from '../demo/demoMode';
import { getDemoRuntime } from '../demo/demoRuntime';

function createRealClient(): SupabaseClient {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables');
  }

  return createClient(supabaseUrl, supabaseAnonKey);
}

// In demo mode the app talks to an in-memory stand-in with sample data.
// It covers only the calls this app makes, so it is cast to the client type.
export const supabase: SupabaseClient = isDemoMode()
  ? (getDemoRuntime().client as unknown as SupabaseClient)
  : createRealClient();

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  allowed_ingest_emails?: string[] | null;
  created_at: string;
  updated_at: string;
  auto_calendar_sync?: boolean;
  theme_preference?: 'light' | 'dark' | 'system';
};

export type Note = {
  id: string;
  user_id: string;
  content: string;
  processed: boolean;
  meeting_title: string | null;
  meeting_date: string | null;
  meeting_participants: string[] | null;
  meeting_location: string | null;
  meeting_summary: string | null;
  leadership_brief: {
    tldr: string;
    decisions: string[];
    actionItems: string[];
    emailFormat: string;
    chatFormat: string;
    documentFormat: string;
  } | null;
  created_at: string;
  updated_at: string;
};

export type Task = {
  id: string;
  note_id: string | null;
  user_id: string;
  assignee_id: string | null;
  description: string;
  status: 'Not Started' | 'In Progress' | 'Done';
  priority: 'Low' | 'Medium' | 'High';
  deadline: string | null;
  created_at: string;
  updated_at: string;
  assignee?: Profile;
  note?: Note;
  google_event_id?: string | null;
};

export type Notification = {
  id: string;
  recipient_id: string;
  actor_id: string;
  type: 'assigned' | 'updated' | 'completed';
  task_id: string | null;
  message: string;
  read: boolean;
  created_at: string;
  updated_at: string;
  actor?: Profile;
};

export type TaskDetail = {
  id: string;
  task_id: string;
  content: string;
  order_index: number;
  created_at: string;
  updated_at: string;
};
