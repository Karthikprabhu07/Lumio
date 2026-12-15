import { ArrowRight, CheckCheck } from "lucide-react";

const FEATURES = [
  {
    code: "01 / INSTANT SYNC",
    title: "Socket.IO Event Loop",
    desc: "Sub-50ms private and group message delivery backed by persistent MongoDB storage.",
  },
  {
    code: "02 / GROUP SPACES",
    title: "Role-Based Rooms",
    desc: "Create team spaces with verified room membership, admin controls, and member management.",
  },
  {
    code: "03 / CLOUDINARY MEDIA",
    title: "Validated File Sharing",
    desc: "Share images and documents with inline previews, size limits, and CDN delivery.",
  },
  {
    code: "04 / LIVE RECEIPTS",
    title: "Presence & Typing",
    desc: "Real-time online status, typing signals, delivery ticks, and message read receipts.",
  },
];

export default function LandingPage({ onLaunchApp, onOpenAuth, onGetStarted }) {
  return (
    <div className="min-h-[100dvh] bg-[#0F0F0E] text-[#F4F1EA] flex flex-col">
      <header className="h-16 border-b border-[#282825] px-6 max-w-7xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-sm font-semibold tracking-[0.22em]">LUMIO</span>
          <span className="w-2 h-2 rounded-full bg-[#FF5722]" />
        </div>

        <nav className="hidden md:flex items-center gap-8 text-xs text-[#8E8D86]">
          <a href="#features" className="hover:text-[#F4F1EA] transition">Architecture</a>
          <a href="#features" className="hover:text-[#F4F1EA] transition">Features</a>
          <a href="#features" className="hover:text-[#F4F1EA] transition">Security</a>
        </nav>

        <div className="flex items-center gap-4">
          <button
            onClick={onOpenAuth}
            className="text-xs font-medium text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
          >
            Sign In
          </button>
          <button
            onClick={onLaunchApp}
            className="px-4 py-2 rounded-lg bg-[#F4F1EA] hover:bg-white text-[#111110] text-xs font-semibold transition cursor-pointer"
          >
            Launch App
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-16 lg:py-24">
        <div className="max-w-3xl">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#FF5722] mb-5">
            REAL-TIME WEBSOCKET MESSAGING • V1.0
          </p>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.08] text-[#F4F1EA]">
            Built for fast, focused conversations.
          </h1>
          <p className="mt-6 text-base sm:text-lg text-[#8E8D86] max-w-xl leading-relaxed">
            Instant private chats, structured group workspaces, and verified media sharing—engineered on React, Express, Socket.IO, and MongoDB without visual noise.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <button
              onClick={onGetStarted || onOpenAuth}
              className="px-6 py-3 rounded-xl bg-[#F4F1EA] hover:bg-white text-[#111110] text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
            >
              Get Started Free <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onLaunchApp}
              className="px-6 py-3 rounded-xl bg-[#161614] border border-[#282825] hover:border-[#F4F1EA]/50 text-[#F4F1EA] text-sm font-medium transition cursor-pointer"
            >
              View Live UI
            </button>
          </div>
        </div>

        <div className="mt-16 rounded-2xl border border-[#282825] bg-[#161614] overflow-hidden">
          <div className="h-10 px-4 border-b border-[#282825] flex items-center justify-between bg-[#0F0F0E]">
            <span className="font-mono text-[10px] uppercase text-[#8E8D86]">
              LUMIO WORKSPACE PREVIEW
            </span>
            <span className="font-mono text-[10px] text-[#22C55E]">● SOCKET CONNECTED</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#282825] p-6 gap-6 md:gap-0 bg-dot-grid">
            <div className="md:pr-6 space-y-3">
              <p className="font-mono text-[10px] uppercase text-[#8E8D86]">Active Threads</p>
              <div className="p-3 rounded-xl bg-[#1E1E1B] border-l-2 border-l-[#FF5722] border border-[#282825]">
                <p className="text-xs font-semibold">Aria Chen</p>
                <p className="text-[11px] text-[#8E8D86] mt-0.5">Pushed updated tokens...</p>
              </div>
              <div className="p-3 rounded-xl bg-[#0F0F0E] border border-[#282825]">
                <p className="text-xs font-semibold">Design Systems</p>
                <p className="text-[11px] text-[#8E8D86] mt-0.5">8 members • 5 online</p>
              </div>
            </div>

            <div className="md:col-span-2 md:pl-6 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="max-w-md p-3.5 rounded-xl bg-[#1E1E1B] border border-[#282825] text-xs">
                  Switched to Swiss Editorial Dark. Zero visual clutter, crisp 1px grids.
                </div>
                <div className="max-w-md ml-auto p-3.5 rounded-xl bg-[#F4F1EA] text-[#111110] text-xs">
                  <p>Instant Socket.IO delivery synced directly to MongoDB Atlas.</p>
                  <div className="mt-1 flex items-center justify-end gap-1 font-mono text-[10px] opacity-65">
                    <span>14:22</span>
                    <CheckCheck className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <section
          id="features"
          className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[#282825] rounded-2xl overflow-hidden divide-y sm:divide-y-0 sm:divide-x divide-[#282825]"
        >
          {FEATURES.map((feat) => (
            <div key={feat.code} className="p-6 bg-[#161614]/60 flex flex-col justify-between gap-4">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#FF5722]">
                {feat.code}
              </span>
              <div>
                <h3 className="text-base font-semibold text-[#F4F1EA]">{feat.title}</h3>
                <p className="text-xs text-[#8E8D86] mt-2 leading-relaxed">{feat.desc}</p>
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
