import { ArrowRight, CheckCheck, Sun, Moon, Shield, Zap, Layers, Image } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const FEATURES = [
  {
    code: "01 / INSTANT SYNC",
    icon: Zap,
    title: "Socket.IO Event Loop",
    desc: "Sub-50ms private and group message delivery persisted directly to MongoDB Atlas.",
  },
  {
    code: "02 / GROUP SPACES",
    icon: Layers,
    title: "Role-Based Rooms",
    desc: "Create team channels with verified room membership, admin controls, and member management.",
  },
  {
    code: "03 / CLOUDINARY MEDIA",
    icon: Image,
    title: "Validated File Sharing",
    desc: "Share images and PDFs with lightbox previews, type checks, and 5 MB CDN delivery.",
  },
  {
    code: "04 / LIVE RECEIPTS",
    icon: Shield,
    title: "Presence & Typing",
    desc: "Real-time emerald presence rings, typing waves, delivery ticks, and read confirmations.",
  },
];

export default function LandingPage({ onLaunchApp, onOpenAuth, onGetStarted }) {
  const { isLight, toggleTheme } = useTheme();

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col bg-ambient-teal transition-colors duration-200">
      <header className="h-16 border-b border-[var(--border-subtle)] backdrop-blur-xl bg-[var(--bg-panel-translucent)] sticky top-0 z-20">
        <div className="h-full px-6 max-w-7xl w-full mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="font-display text-sm font-bold tracking-[0.22em]">LUMIO</span>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-teal)] opacity-60" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent-teal)]" />
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-xs font-medium text-[var(--text-secondary)]">
            <a href="#features" className="hover:text-[var(--text-primary)] transition">
              Architecture
            </a>
            <a href="#features" className="hover:text-[var(--text-primary)] transition">
              Features
            </a>
            <a href="#features" className="hover:text-[var(--text-primary)] transition">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isLight ? "Switch to Obsidian Dark" : "Switch to Warm Alabaster Light"}
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
            >
              {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenAuth}
              className="text-xs font-medium px-3 py-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onLaunchApp}
              className="px-4 py-2 rounded-xl bg-[var(--accent-teal)] hover:bg-[var(--accent-teal-hover)] text-[var(--accent-on-teal)] text-xs font-semibold transition cursor-pointer shadow-xs"
            >
              Launch App
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-14 lg:py-20">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-teal-soft)] border border-[var(--accent-teal)]/25 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-teal)]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent-teal)] font-semibold">
              Spatial Obsidian & Alabaster • Real-Time Messaging
            </span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.06] text-[var(--text-primary)]">
            Built for fast, focused conversations.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[var(--text-secondary)] max-w-xl leading-relaxed">
            Instant private threads, structured group workspaces, and validated media sharing—engineered on React, Express, Socket.IO, and MongoDB Atlas.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGetStarted || onOpenAuth}
              className="px-6 py-3 rounded-xl bg-[var(--accent-teal)] hover:bg-[var(--accent-teal-hover)] text-[var(--accent-on-teal)] text-sm font-semibold inline-flex items-center gap-2 transition hover:scale-[1.01] cursor-pointer shadow-md"
            >
              Get Started Free <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onLaunchApp}
              className="px-6 py-3 rounded-xl spatial-panel hover:border-[var(--border-strong)] text-[var(--text-primary)] text-sm font-medium transition cursor-pointer"
            >
              View Live UI
            </button>
          </div>
        </div>

        {/* Floating App Showcase Mockup */}
        <div className="mt-14 spatial-panel rounded-2xl overflow-hidden">
          <div className="h-11 px-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-elevated)]/70">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-strong)]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-strong)]" />
              <span className="w-2.5 h-2.5 rounded-full bg-[var(--border-strong)]" />
              <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                LUMIO WORKSPACE PREVIEW
              </span>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#22C55E]/12 font-mono text-[10px] text-[var(--status-online)]">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-online)] animate-pulse" />
              SOCKET CONNECTED
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)] p-6 gap-6 md:gap-0 bg-dot-grid">
            <div className="md:pr-6 space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                Active Threads
              </p>
              <div className="relative p-3 rounded-xl bg-[var(--accent-teal-soft)] border border-[var(--accent-teal)]/30">
                <span className="absolute left-1 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[var(--accent-teal)]" />
                <div className="pl-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">Aria Chen</p>
                  <span className="font-mono text-[10px] text-[var(--text-secondary)]">14:22</span>
                </div>
                <p className="pl-2 text-[11px] text-[var(--accent-teal)] font-mono mt-0.5">
                  typing...
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <p className="text-xs font-semibold text-[var(--text-primary)]">Design Systems</p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  8 members • 5 online
                </p>
              </div>
            </div>

            <div className="md:col-span-2 md:pl-6 flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div
                  style={{
                    backgroundColor: "var(--bubble-in-bg)",
                    color: "var(--bubble-in-text)",
                  }}
                  className="max-w-md p-3.5 rounded-2xl rounded-bl-md border border-[var(--border-subtle)] text-xs leading-relaxed"
                >
                  Spatial Obsidian & Alabaster feels effortless—floating panels, frosted headers, and zero visual clutter.
                </div>
                <div
                  style={{
                    background: "var(--bubble-out-bg)",
                    color: "var(--bubble-out-text)",
                  }}
                  className="max-w-md ml-auto p-3.5 rounded-2xl rounded-br-md text-xs leading-relaxed shadow-sm"
                >
                  <p>Instant Socket.IO delivery synced directly to MongoDB Atlas.</p>
                  <div className="mt-1.5 flex items-center justify-end gap-1 font-mono text-[10px] opacity-80">
                    <span>14:22</span>
                    <CheckCheck className="w-3.5 h-3.5 text-[#5EEAD4]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Card Bento Feature Grid */}
        <section id="features" className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.code}
                className="spatial-panel rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-[var(--border-strong)] transition"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-teal)] font-semibold">
                    {feat.code}
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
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
