import { exitDemo, isDemoMode } from './demoMode';

const CHIP_CLASSES =
  'rounded-full border border-amber-200 bg-amber-50 text-amber-800 font-medium ' +
  'dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200';

const EXIT_CLASSES =
  'font-semibold text-[#3D6821] hover:text-[#1A2F16] dark:text-[#9BD17A] dark:hover:text-white ' +
  'underline-offset-2 hover:underline transition-colors';

/** Tells the visitor they are looking at sample data, and gives them the way out. */
export default function DemoBadge({ compact = false }: { compact?: boolean }) {
  if (!isDemoMode()) return null;

  if (compact) {
    return (
      <>
        <span className={`absolute left-4 px-2.5 py-1 text-[11px] ${CHIP_CLASSES}`}>Demo</span>
        <button
          type="button"
          onClick={exitDemo}
          className={`absolute right-2 min-h-[44px] px-2 text-[13px] ${EXIT_CLASSES}`}
        >
          Exit demo
        </button>
      </>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <span className={`px-3 py-1 text-xs ${CHIP_CLASSES}`}>Demo. Sample data, nothing is saved.</span>
      <button type="button" onClick={exitDemo} className={`text-sm ${EXIT_CLASSES}`}>
        Exit demo
      </button>
    </div>
  );
}
