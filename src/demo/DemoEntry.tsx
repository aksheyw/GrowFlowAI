import { useEffect } from 'react';
import { enterDemo } from './demoMode';

/** The page behind /demo. It switches demo mode on and reloads into the dashboard. */
export default function DemoEntry() {
  useEffect(() => {
    enterDemo();
  }, []);

  return (
    <div className="min-h-screen bg-white flex items-center justify-center">
      <p className="text-[15px] text-[#5A6B54]">Opening the demo...</p>
    </div>
  );
}
