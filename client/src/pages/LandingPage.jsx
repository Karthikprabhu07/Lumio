import { useTheme } from "../context/ThemeContext";

const LEDGER_SPECS = [
  {
    code: "01 / REAL-TIME SYNC",
    title: "Socket.IO Event Loop",
    desc: "Optimistic 0ms sending backed by persistent MongoDB delivery and room broadcasts.",
  },
  {
    code: "02 / GROUP DIRECTORY",
    title: "Role-Verified Rooms",
    desc: "Direct threads and member-verified channels with admin controls and live counts.",
  },
  {
    code: "03 / FILE LEDGER",
    title: "Validated Media & PDFs",
    desc: "Images and documents checked by MIME type and size, served cleanly via Cloudinary.",
  },
  {
    code: "04 / SIGNAL RECEIPTS",
    title: "Presence & Read Marks",
    desc: "Live lit/dim availability, caret typing indicators, delivery checks, and read confirmation.",
  },
];

const SYSTEM_INDEX = [
  { key: "TRANSPORT", value: "WEBSOCKET + POLLING" },
  { key: "PERSISTENCE", value: "MONGODB ATLAS" },
  { key: "ATTACHMENTS", value: "CLOUDINARY (5 MB MAX)" },
  { key: "SECURITY", value: "JWT + BCRYPT" },
];

export default function LandingPage({ onLaunchApp, onOpenAuth, onGetStarted }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <div className="min-h-[100dvh] bg-[var(--paper)] text-[var(--ink)] flex flex-col">
      {/* Masthead */}
      <header className="h-12 w-full bg-[var(--sheet)] border-b border-[var(--rule-strong)] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-20">
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-serif-ledger text-[22px] leading-none font-medium tracking-[-0.02em]">
            LUMIO
          </span>
          <svg viewBox="0 0 10 10" className="w-2.5 h-2.5" aria-hidden="true">
            <circle cx="5" cy="5" r="3.75" fill="var(--signal)" />
          </svg>
        </div>

        <span className="hidden md:inline font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
          INDEX · MANUSCRIPT · NOTES
        </span>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to Paper light theme" : "Switch to Darkroom dark theme"}
            className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink)] cursor-pointer"
          >
            {isDark ? "DARKROOM" : "PAPER"}
          </button>
          <button
            type="button"
            onClick={onOpenAuth}
            className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
          >
            SIGN IN
          </button>
          <button
            type="button"
            onClick={onLaunchApp}
            className="px-3 py-1.5 rounded-[2px] bg-[var(--signal)] text-[var(--signal-ink)] font-mono text-[11px] font-medium uppercase tracking-[0.08em] cursor-pointer"
          >
            OPEN LEDGER
          </button>
        </div>
      </header>

      {/* Main Ruled Broadsheet */}
      <main className="flex-1 flex flex-col">
        <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-[var(--rule)] bg-[var(--sheet)]">
          <div className="lg:col-span-8 p-6 sm:p-10 lg:p-14 lg:border-r border-[var(--rule)]">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--signal)] font-medium">
              TYPESET REAL-TIME MESSAGING
            </p>
            <h1 className="mt-4 font-serif-ledger text-4xl sm:text-6xl font-normal tracking-[-0.025em] leading-[1.03] text-[var(--ink)] max-w-2xl">
              Correspondence, set cleanly on paper and wire.
            </h1>
            <p className="mt-6 font-serif-ledger text-lg sm:text-xl leading-relaxed text-[var(--ink-2)] max-w-2xl">
              Private threads, structured group directories, live receipts, and validated document sharing—without visual clutter.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onGetStarted || onOpenAuth}
                className="px-5 py-2.5 rounded-[2px] bg-[var(--signal)] text-[var(--signal-ink)] font-mono text-[11px] font-medium uppercase tracking-[0.08em] cursor-pointer"
              >
                CREATE ACCOUNT →
              </button>
              <button
                type="button"
                onClick={onLaunchApp}
                className="px-5 py-2.5 rounded-[2px] border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)] font-mono text-[11px] uppercase tracking-[0.08em] transition-colors cursor-pointer"
              >
                OPEN WORKSPACE
              </button>
            </div>
          </div>

          <aside className="lg:col-span-4 p-6 sm:p-10 bg-[var(--paper)] flex flex-col justify-between gap-6 border-t lg:border-t-0 border-[var(--rule)]">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] pb-3 border-b border-[var(--rule)]">
                SYSTEM INDEX
              </p>
              <dl className="divide-y divide-[var(--rule)]">
                {SYSTEM_INDEX.map((item) => (
                  <div
                    key={item.key}
                    className="py-3 flex items-baseline justify-between gap-3"
                  >
                    <dt className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                      {item.key}
                    </dt>
                    <dd className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink)] text-right">
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <p className="font-serif-ledger italic text-sm text-[var(--ink-2)] border-t border-[var(--rule)] pt-4">
              Paper by default; Darkroom at a keystroke.
            </p>
          </aside>
        </section>

        {/* 4-Column Ruled Specification Table */}
        <section
          id="features"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--rule)] border-b border-[var(--rule)] bg-[var(--paper)] flex-1"
        >
          {LEDGER_SPECS.map((spec) => (
            <div key={spec.code} className="p-6 sm:p-8 flex flex-col justify-between gap-6">
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--signal)] font-medium">
                {spec.code}
              </span>
              <div>
                <h2 className="font-serif-ledger text-[22px] leading-snug text-[var(--ink)]">
                  {spec.title}
                </h2>
                <p className="mt-2 font-serif-ledger text-[15px] leading-relaxed text-[var(--ink-2)]">
                  {spec.desc}
                </p>
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
