import { ArrowRight, Sun, Moon, Shield, Zap, Layers, Image, CheckCheck } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const FEATURES = [
  {
    code: "01 // REAL-TIME SYNC",
    icon: Zap,
    title: "Socket.IO Journal Loop",
    desc: "Optimistic 0ms composition synced instantaneously over WebSockets and backed by MongoDB Atlas.",
  },
  {
    code: "02 // CHANNEL GROUPS",
    icon: Layers,
    title: "Verified Directories",
    desc: "Structured private notes and multi-member channels with admin permissions and live online counts.",
  },
  {
    code: "03 // DOCUMENT TICKETS",
    icon: Image,
    title: "Cloudinary Paper Archive",
    desc: "Share images with 1px paper mats and downloadable PDF/document tickets up to 5 MB.",
  },
  {
    code: "04 // HANKO TELEMETRY",
    icon: Shield,
    title: "Stamps & Presence",
    desc: "Matcha live availability dots, writing indicators, margin-note replies, and vermilion read receipts.",
  },
];

export default function LandingPage({ onLaunchApp, onOpenAuth, onGetStarted }) {
  const { isLight, toggleTheme } = useTheme();

  return (
    <div className="min-h-[100dvh] washi-grid text-[var(--ink)] flex flex-col transition-colors duration-200">
      <header className="h-[52px] w-full bg-[var(--surface)] border-b border-[var(--border)] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-20">
        <div className="flex items-center gap-2">
          <span className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink)]">
            LUMIO
          </span>
          <span className="w-2 h-2 rounded-[1px] bg-[var(--seal)]" />
        </div>

        <nav className="hidden md:flex items-center gap-6 font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
          <a href="#features" className="hover:text-[var(--ink)] transition-colors">
            Notebook
          </a>
          <a href="#features" className="hover:text-[var(--ink)] transition-colors">
            Transcript
          </a>
          <a href="#features" className="hover:text-[var(--ink)] transition-colors">
            Security
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isLight ? "Switch to Sumi-Ink Dark theme" : "Switch to Washi Cream Light theme"}
            className="p-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenAuth}
            className="text-xs font-mono uppercase tracking-wider px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)] text-[var(--ink)] transition-colors cursor-pointer"
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={onLaunchApp}
            className="px-3.5 py-1.5 rounded-md bg-[var(--seal)] hover:opacity-90 text-[var(--seal-ink)] font-mono text-xs font-semibold uppercase tracking-wider transition-opacity cursor-pointer"
          >
            Open Desk
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-16 space-y-12">
        {/* Notebook Cover Hero */}
        <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10 lg:p-12">
          <div className="max-w-3xl">
            <span className="hanko-seal bg-[var(--seal-tint)] inline-block px-2.5 py-1 rounded-sm text-[10px] font-semibold mb-5">
              MIDORI / HOBONICHI SYSTEM • REAL-TIME MESSAGING
            </span>

            <h1 className="font-display text-4xl sm:text-6xl font-medium tracking-tight leading-[1.08] text-[var(--ink)]">
              Quiet paper focus for fast online conversation.
            </h1>

            <p className="mt-5 text-base sm:text-lg text-[var(--ink-muted)] max-w-2xl leading-relaxed">
              Ruled 5mm graph transcripts, tactile index divider tabs, instant Socket.IO rooms, and structured document tickets—crafted in Washi Cream and Sumi-Ink Charcoal.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onGetStarted || onOpenAuth}
                className="px-5 py-2.5 rounded-md bg-[var(--seal)] hover:opacity-90 text-[var(--seal-ink)] font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 transition-opacity cursor-pointer"
              >
                Create Account <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onLaunchApp}
                className="px-5 py-2.5 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)] text-[var(--ink)] font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer"
              >
                Launch Notebook
              </button>
            </div>
          </div>

          {/* Ruled Notebook Spread Preview */}
          <div className="mt-10 pt-8 border-t border-[var(--divider)] grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] divide-y divide-[var(--divider)] overflow-hidden">
              <div className="px-3.5 py-2.5 font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] bg-[var(--surface)]">
                INDEX // OVERVIEW
              </div>
              <div className="px-3.5 py-3 border-l-[3px] border-l-[var(--seal)] bg-[var(--surface)]">
                <p className="text-xs font-semibold text-[var(--ink)]">Direct Notebook</p>
                <p className="font-mono text-[10px] text-[var(--matcha)] mt-0.5">
                  ONLINE • SOCKET SYNC
                </p>
              </div>
              <div className="px-3.5 py-3">
                <p className="text-xs font-semibold text-[var(--ink)]">Channel Groups</p>
                <p className="font-mono text-[10px] text-[var(--ink-muted)] mt-0.5">
                  ADMIN &amp; MEMBER CONTROLS
                </p>
              </div>
            </div>

            <div className="lg:col-span-2 rounded-lg border border-[var(--border)] washi-grid p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-sm border border-[var(--border)] bg-[var(--surface)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  RULED TRANSCRIPT • LIVE
                </span>
                <span className="hanko-seal bg-[var(--seal-tint)] px-2 py-0.5 rounded-sm text-[9px]">
                  ACTIVE
                </span>
              </div>

              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3.5 text-xs text-[var(--ink)]">
                Zero speech bubbles—messages unfold top-to-bottom like dated margin entries with full unclipped document tickets.
              </div>

              <div className="border border-[var(--divider)] border-l-[3px] border-l-[var(--seal)] bg-[var(--elevated)] rounded-r-lg rounded-l-sm p-3.5 text-xs text-[var(--ink)]">
                <div className="flex items-center justify-between mb-1">
                  <span className="hanko-seal bg-[var(--seal-tint)] px-1.5 py-0.5 rounded-sm text-[9px] font-semibold">
                    YOU
                  </span>
                  <CheckCheck className="w-3.5 h-3.5 text-[var(--seal)]" />
                </div>
                Instant local optimistic sending persisted cleanly to MongoDB Atlas before room broadcast.
              </div>
            </div>
          </div>
        </section>

        {/* 4-Card Bento Stationery Grid */}
        <section id="features" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.code}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--seal)] font-semibold">
                    {feat.code}
                  </span>
                  <div className="w-8 h-8 rounded-md border border-[var(--border)] bg-[var(--elevated)] text-[var(--slate-accent)] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h2 className="font-display text-xl font-medium text-[var(--ink)]">
                    {feat.title}
                  </h2>
                  <p className="text-xs text-[var(--ink-muted)] mt-2 leading-relaxed">
                    {feat.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </section>
      </main>
    </div>
  );
}
