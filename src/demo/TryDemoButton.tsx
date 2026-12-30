import { enterDemo } from './demoMode';

/** The way into the demo from the sign-in and sign-up pages. */
export default function TryDemoButton() {
  return (
    <div className="mt-6">
      <div className="flex items-center gap-3 text-[12px] text-[#8A9785]">
        <span className="h-px flex-1 bg-[#E3E9E0]" />
        or
        <span className="h-px flex-1 bg-[#E3E9E0]" />
      </div>
      <button
        type="button"
        onClick={enterDemo}
        className="
          mt-4 w-full h-[52px] rounded-xl
          border border-[#CFE0C4] bg-[#F2F5F1]
          text-[#3D6821] font-semibold text-[16px] tracking-wide
          hover:bg-[#E8F3E0] hover:border-[#B5D0A4]
          transition-colors duration-200
        "
      >
        Try the demo
      </button>
      <p className="mt-2 text-center text-[13px] text-[#5A6B54]">No account needed. It uses sample data.</p>
    </div>
  );
}
