import { useEffect } from 'react';
import { useToast } from '../contexts/ToastContext';
import { claimDemoWelcome } from './demoMode';

const WELCOME_DURATION_MS = 9000;

/** Shows one message when a demo session starts, so nobody mistakes it for live data. */
export default function DemoWelcome() {
  const { showToast } = useToast();

  useEffect(() => {
    if (!claimDemoWelcome()) return;
    showToast({
      type: 'info',
      title: 'You are in the demo',
      message: 'This is sample data. Nothing is saved, and the AI results are saved examples.',
      duration: WELCOME_DURATION_MS,
    });
  }, [showToast]);

  return null;
}
