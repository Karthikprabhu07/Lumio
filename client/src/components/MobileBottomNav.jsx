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
      className="md:hidden w-full bg-[var(--surface)] border-t border-[var(--border)] px-2 flex items-center justify-around shrink-0 z-20 pb-[env(safe-area-inset-bottom)]"
    >
      <button
        type="button"
        onClick={() => onTabChange("inbox")}
        className={`h-14 px-2.5 -mt-[1px] border-t-2 flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
          activeTab === "inbox"
            ? "border-[var(--seal)] text-[var(--seal)] font-semibold"
            : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
        }`}
      >
        <MessageSquare className="w-4 h-4" />
        <span>Journal</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange("groups")}
        className={`h-14 px-2.5 -mt-[1px] border-t-2 flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
          activeTab === "groups"
            ? "border-[var(--seal)] text-[var(--seal)] font-semibold"
            : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
        }`}
      >
        <Users className="w-4 h-4" />
        <span>Groups</span>
      </button>

      <button
        type="button"
        onClick={onNewChat}
        aria-label="New thread entry"
        className="w-10 h-10 rounded-md bg-[var(--seal)] hover:opacity-90 text-[var(--seal-ink)] flex items-center justify-center active:scale-95 transition cursor-pointer"
      >
        <Plus className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={onOpenSearch}
        className="h-14 px-2.5 -mt-[1px] border-t-2 border-transparent flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono uppercase tracking-wider text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
      >
        <Search className="w-4 h-4" />
        <span>Index</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange("settings")}
        className={`h-14 px-2.5 -mt-[1px] border-t-2 flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
          activeTab === "settings"
            ? "border-[var(--seal)] text-[var(--seal)] font-semibold"
            : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
        }`}
      >
        <User className="w-4 h-4" />
        <span>Settings</span>
      </button>
    </nav>
  );
}
