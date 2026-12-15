import { MessageSquare, Users, Search, User, Plus } from "lucide-react";

export default function MobileBottomNav({
  activeTab,
  onTabChange,
  onOpenSearch,
  onNewChat,
}) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden mx-3 mb-[max(0.5rem,env(safe-area-inset-bottom))] mt-1.5 h-16 rounded-2xl glass-panel glass-border-top px-3 flex items-center justify-around shrink-0 z-20"
    >
      <button
        type="button"
        onClick={() => onTabChange("inbox")}
        className={`px-3 py-1.5 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-mono uppercase transition cursor-pointer ${
          activeTab === "inbox"
            ? "bg-[var(--accent-gold-tint)] border border-[var(--border-gold-soft)] text-[var(--accent-gold)] font-semibold"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <MessageSquare className="w-4 h-4" />
        <span>Threads</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange("groups")}
        className={`px-3 py-1.5 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-mono uppercase transition cursor-pointer ${
          activeTab === "groups"
            ? "bg-[var(--accent-gold-tint)] border border-[var(--border-gold-soft)] text-[var(--accent-gold)] font-semibold"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <Users className="w-4 h-4" />
        <span>Groups</span>
      </button>

      <button
        type="button"
        onClick={onNewChat}
        aria-label="New thread"
        className="w-11 h-11 rounded-2xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[var(--accent-on-gold)] flex items-center justify-center shadow-[0_0_20px_var(--accent-gold-glow)] active:scale-95 transition cursor-pointer"
      >
        <Plus className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={onOpenSearch}
        className="px-3 py-1.5 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-mono uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
      >
        <Search className="w-4 h-4" />
        <span>Search</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange("settings")}
        className={`px-3 py-1.5 rounded-xl flex flex-col items-center gap-0.5 text-[10px] font-mono uppercase transition cursor-pointer ${
          activeTab === "settings"
            ? "bg-[var(--accent-gold-tint)] border border-[var(--border-gold-soft)] text-[var(--accent-gold)] font-semibold"
            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <User className="w-4 h-4" />
        <span>Settings</span>
      </button>
    </nav>
  );
}
