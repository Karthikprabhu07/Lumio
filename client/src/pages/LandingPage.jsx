import { ArrowRight, Sun, Moon, Shield, Zap, Layers, Image, CheckCheck, Download } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { isNative } from "../utils/platform";

const ANDROID_APK_URL = "https://github.com/Karthikprabhu07/Lumio/releases/latest/download/lumio.apk";

const FEATURES = [
  {
    code: "01 / REAL-TIME",
    icon: Zap,
    title: "Instant Delivery",
    desc: "0ms optimistic sending backed by persistent MongoDB delivery across connected devices.",
  },
  {
    code: "02 / GROUPS",
    icon: Layers,
    title: "Role-Verified Rooms",
    desc: "Manage private chats and multi-member groups with verified permissions and admin controls.",
  },
  {
    code: "03 / MEDIA & FILES",
    icon: Image,
    title: "Validated Attachments",
    desc: "Share images and documents up to 5 MB via Cloudinary with lightbox inspection and downloads.",
  },
  {
    code: "04 / PRESENCE",
    icon: Shield,
    title: "Live Status & Receipts",
    desc: "Real-time online presence, typing indicators, quoted replies, edits, and read ticks.",
  },
];

export default function LandingPage({ onLaunchApp, onOpenAuth, onGetStarted }) {
  const { isLight, toggleTheme } = useTheme();

  return (
    <div className="min-h-[100dvh] bg-[var(--canvas)] bg-quartz-beams text-[var(--text-primary)] flex flex-col pb-[env(safe-area-inset-bottom)] transition-colors duration-200">
      <div className="p-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-4 max-w-7xl w-full mx-auto">
        <header className="h-14 quartz-panel quartz-chamfer rounded-xl px-4 sm:px-5 flex items-center justify-between gap-3 sticky top-3 z-20">
          <div className="flex items-center gap-2.5">
            <img
              src="/lumio-icon.png"
              alt="Lumio"
              className="w-8 h-8 rounded-xl object-cover border border-[var(--bevel-top)] shrink-0"
            />
            <span className="text-lg font-semibold tracking-tight">LUMIO</span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-[var(--text-secondary)]">
            <a href="#features" className="hover:text-[var(--text-primary)] transition">
              Architecture
            </a>
            <a href="#features" className="hover:text-[var(--text-primary)] transition">
              Messaging
            </a>
            <a href="#features" className="hover:text-[var(--text-primary)] transition">
              Security
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
              className="p-2 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
            >
              {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onOpenAuth}
              className="text-xs font-medium px-3 py-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] transition cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={onLaunchApp}
              className="px-4 py-2 rounded-lg quartz-chamfer bg-[var(--action-bg)] hover:bg-[var(--action-hover)] text-[var(--action-ink)] text-xs font-semibold transition cursor-pointer"
            >
              Open Workspace
            </button>
          </div>
        </header>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-16">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-online)]" />
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)] font-medium">
              REAL-TIME WORKSPACE MESSAGING
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight leading-[1.06] text-[var(--text-primary)]">
            Architectural clarity for real-time messaging.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-[var(--text-secondary)] max-w-xl leading-relaxed">
            Direct chats, verified group rooms, optimistic Socket.IO sync, and validated Cloudinary media inside a calm black quartz interface.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onGetStarted || onOpenAuth}
              className="px-6 py-3 rounded-lg quartz-chamfer bg-[var(--action-bg)] hover:bg-[var(--action-hover)] text-[var(--action-ink)] text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onLaunchApp}
              className="px-6 py-3 rounded-lg quartz-panel hover:bg-[var(--hover-surface)] text-[var(--text-primary)] text-sm font-medium transition cursor-pointer"
            >
              Launch Workspace
            </button>
            {!isNative && (
              <a
                href={ANDROID_APK_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] text-[var(--text-primary)] text-sm font-medium inline-flex items-center gap-2 transition cursor-pointer"
              >
                <Download className="w-4 h-4 text-[var(--text-secondary)]" />
                <span>Download Android APK</span>
              </a>
            )}
          </div>
        </div>

        {/* Faceted Architectural Preview */}
        <div className="mt-14 grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="quartz-panel rounded-xl p-5 space-y-3">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
              CHATS
            </p>
            <div className="p-3 rounded-lg quartz-facet bg-[var(--hover-surface)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">Direct Chat</p>
                <p className="font-mono text-[10px] text-[var(--status-online)] mt-0.5">
                  ONLINE • SYNCED
                </p>
              </div>
              <span className="w-2 h-2 rounded-full bg-[var(--status-online)]" />
            </div>
            <div className="p-3 rounded-lg bg-[var(--elevated)] border border-[var(--bevel-bottom)]">
              <p className="text-xs font-semibold text-[var(--text-primary)]">Group Rooms</p>
              <p className="font-mono text-[10px] text-[var(--text-secondary)] mt-0.5">
                ADMIN &amp; MEMBER ROLES
              </p>
            </div>
          </div>

          <div className="lg:col-span-2 quartz-panel quartz-chamfer rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                MESSAGE STREAM
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--elevated)] border border-[var(--bevel-top)] font-mono text-[10px] text-[var(--text-primary)]">
                LIVE SOCKET
              </span>
            </div>

            <div className="max-w-lg rounded-xl bg-[var(--msg-in-bg)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] p-3.5 text-xs text-[var(--text-primary)]">
              Crisp smoked quartz cards keep technical conversations, quoted replies, and file attachments scannable at speed.
            </div>

            <div className="flex justify-end">
              <div className="max-w-lg rounded-xl quartz-facet bg-[var(--msg-out-bg)] border-t border-l border-[var(--msg-out-bevel)] border-r border-b border-[var(--bevel-bottom)] p-3.5 text-xs text-[var(--text-primary)]">
                <p>
                  0ms optimistic composition reconciled in-place via MongoDB-persisted Socket.IO delivery.
                </p>
                <div className="mt-1.5 flex items-center justify-end gap-1.5">
                  <span className="font-mono text-[10px] text-[var(--text-secondary)]">LIVE</span>
                  <CheckCheck className="w-3.5 h-3.5 text-[var(--status-online)]" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Grid */}
        <section id="features" className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.code}
                className="quartz-panel rounded-xl p-5 flex flex-col justify-between gap-5 hover:bg-[var(--hover-surface)] transition"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] font-medium">
                    {feat.code}
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] text-[var(--text-primary)] flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                    {feat.title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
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
