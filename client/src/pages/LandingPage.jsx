import { ArrowRight, Sun, Moon, Shield, Zap, Layers, Image, CheckCheck } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const FEATURES = [
  {
    code: "01 / INSTANT SYNC",
    icon: Zap,
    title: "Socket.IO Event Loop",
    desc: "0ms optimistic client sending backed by persistent MongoDB delivery across open tabs.",
  },
  {
    code: "02 / GROUP CHANNELS",
    icon: Layers,
    title: "Role-Verified Rooms",
    desc: "Manage private workspaces and group rooms with verified membership and admin controls.",
  },
  {
    code: "03 / ASSET DOSSIER",
    icon: Image,
    title: "Validated Media & PDFs",
    desc: "Share images and documents up to 5 MB via Cloudinary with lightbox inspection and downloads.",
  },
  {
    code: "04 / LIVE TELEMETRY",
    icon: Shield,
    title: "Presence & Read Receipts",
    desc: "Real-time online dots, typing indicators, quoted replies, edits, and read tick confirmation.",
  },
];

export default function LandingPage({ onLaunchApp, onOpenAuth, onGetStarted }) {
  const { isLight, toggleTheme } = useTheme();

  return (
    <div className="min-h-[100dvh] bg-[var(--bg-canvas)] bg-bento-ambient text-[var(--text-primary)] flex flex-col transition-colors duration-200">
      <div className="p-3 sm:p-4 max-w-7xl w-full mx-auto">
        <header className="h-14 glass-panel glass-border-top px-4 sm:px-5 flex items-center justify-between gap-3 sticky top-3 z-20">
          <div className="flex items-center gap-2.5">
            <span className="w-3 h-3 rounded-full border-2 border-[var(--accent-gold)] shadow-[0_0_10px_var(--accent-gold)]" />
            <span className="font-display text-2xl tracking-tight">LUMIO</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[var(--text-secondary)]">
            <a href="#features" className="hover:text-[var(--accent-gold)] transition">
              Architecture
            </a>
            <a href="#features" className="hover:text-[var(--accent-gold)] transition">
              Flow Stage
            </a>
            <a href="#features" className="hover:text-[var(--accent-gold)] transition">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isLight ? "Switch to Spatial Obsidian Dark" : "Switch to Alabaster Warm Light"}
              className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition cursor-pointer"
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
              className="px-4 py-2 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[var(--accent-on-gold)] text-xs font-semibold transition cursor-pointer"
            >
              Launch App
            </button>
          </div>
        </header>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-16">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--accent-gold-tint)] border border-[var(--border-gold-soft)] mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-gold)]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent-gold)] font-semibold">
              Spatial Obsidian &amp; Champagne Gold
            </span>
          </div>

          <h1 className="font-display text-5xl sm:text-7xl font-normal tracking-tight leading-[1.03] text-[var(--text-primary)]">
            Real-time messaging, sculpted in obsidian and gold.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[var(--text-secondary)] max-w-xl leading-relaxed">
            Chronological flow streams, instant Socket.IO rooms, verified contact dossiers, and validated Cloudinary attachments on a calm spatial bento stage.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGetStarted || onOpenAuth}
              className="px-6 py-3 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[var(--accent-on-gold)] text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer shadow-[0_0_24px_var(--accent-gold-glow)]"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onLaunchApp}
              className="px-6 py-3 rounded-xl glass-panel hover:border-[var(--border-gold-soft)] text-[var(--text-primary)] text-sm font-medium transition cursor-pointer"
            >
              Open Workspace
            </button>
          </div>
        </div>

        {/* Spatial Architecture Preview Bento Frame */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="glass-panel glass-border-top p-5 space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent-gold)]">
              ACTIVE FLOWS
            </p>
            <div className="p-3 rounded-xl border glass-active-glow flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">Direct Workspace</p>
                <p className="font-mono text-[10px] text-[var(--accent-gold)] mt-0.5">
                  ONLINE • REAL-TIME SYNC
                </p>
              </div>
              <span className="w-2 h-2 rounded-full bg-[var(--status-online)] animate-pulse" />
            </div>
            <div className="p-3 rounded-xl border border-[var(--border-specular)] bg-[var(--bg-elevated)]/45">
              <p className="text-xs font-semibold text-[var(--text-primary)]">Group Channels</p>
              <p className="font-mono text-[10px] text-[var(--text-secondary)] mt-0.5">
                ADMIN &amp; MEMBER CONTROLS
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 glass-panel glass-border-top p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                CHRONOLOGICAL FLOW STREAM
              </span>
              <span className="px-2.5 py-0.5 rounded-full border border-[var(--border-gold-soft)] bg-[var(--accent-gold-tint)] font-mono text-[10px] text-[var(--accent-gold)]">
                SOCKET READY
              </span>
            </div>

            <div className="rounded-xl border border-[var(--border-specular)] bg-[var(--bg-elevated)]/55 p-3.5 text-xs text-[var(--text-primary)]">
              Refined left-aligned flow stream removes cramped bubbles so dense technical messages and PDF attachments remain effortless to scan.
            </div>

            <div className="border-l-[3px] border-l-[var(--accent-gold)] pl-4 pr-4 py-3 bg-[var(--accent-gold-tint)] border border-[var(--border-gold-soft)]/45 rounded-r-xl rounded-l-sm text-xs text-[var(--text-primary)]">
              <div className="flex items-center gap-2 mb-1">
                <span className="px-1.5 py-0.5 rounded bg-[var(--accent-gold-badge)] text-[var(--accent-gold)] font-mono text-[9px] font-semibold">
                  YOU
                </span>
                <CheckCheck className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              </div>
              0ms optimistic composition reconciled in-place via MongoDB-persisted Socket.IO delivery.
            </div>
          </div>
        </div>

        {/* 4-Card Bento Feature Grid */}
        <section id="features" className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.code}
                className="glass-panel glass-border-top p-6 flex flex-col justify-between gap-5 hover:border-[var(--border-gold-soft)] transition"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--accent-gold)] font-semibold">
                    {feat.code}
                  </span>
                  <div className="w-8 h-8 rounded-xl bg-[var(--accent-gold-tint)] border border-[var(--border-gold-soft)] text-[var(--accent-gold)] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h3 className="font-display text-2xl text-[var(--text-primary)]">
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
