/**
 * Demo mode lets a visitor use the app with sample data and no account.
 * The flag lives in sessionStorage, so it ends when the tab closes.
 * The data client is chosen once at page load, so entering and leaving
 * the demo both do a full page load.
 */
const DEMO_FLAG_KEY = 'growflow-demo';
const DEMO_WELCOMED_KEY = 'growflow-demo-welcomed';

export const DEMO_ENTRY_PATH = '/demo';
export const DEMO_HOME_PATH = '/dashboard';
export const DEMO_EXIT_PATH = '/login';

export const DEMO_SAMPLE_ONLY_MESSAGE =
  'The demo processes the sample note only. Create an account to process your own notes.';
export const DEMO_MEDIA_MESSAGE =
  'Voice and photo input are off in the demo. Try the sample note.';
export const DEMO_ACCOUNT_MESSAGE = 'Exit the demo to use your own account.';

export const DEMO_CALENDAR_TOAST = {
  type: 'info',
  title: 'Demo mode',
  message: 'Calendar sync is off in the demo.',
} as const;

function sessionStore(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    // Storage can be blocked (private mode, embedded frames). No demo then.
    return null;
  }
}

export function isDemoMode(): boolean {
  return sessionStore()?.getItem(DEMO_FLAG_KEY) === '1';
}

export function enterDemo(): void {
  const store = sessionStore();
  if (!store) return;
  store.setItem(DEMO_FLAG_KEY, '1');
  store.removeItem(DEMO_WELCOMED_KEY);
  window.location.assign(DEMO_HOME_PATH);
}

export function exitDemo(): void {
  const store = sessionStore();
  store?.removeItem(DEMO_FLAG_KEY);
  store?.removeItem(DEMO_WELCOMED_KEY);
  window.location.assign(DEMO_EXIT_PATH);
}

/** True the first time it is called in a demo session, false after that. */
export function claimDemoWelcome(): boolean {
  const store = sessionStore();
  if (!store || !isDemoMode() || store.getItem(DEMO_WELCOMED_KEY) === '1') return false;
  store.setItem(DEMO_WELCOMED_KEY, '1');
  return true;
}
