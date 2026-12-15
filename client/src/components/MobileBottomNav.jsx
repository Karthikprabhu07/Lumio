import { MessageSquare, Users, Search, Settings, Plus } from "lucide-react";

export default function MobileBottomNav({
  activeTab,
  onTabChange,
  onOpenSearch,
  onNewChat,
}) {
  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden mx-3 mb-[max(0.5rem,env(safe-area-inset-bottom))] mt-1.5 h-15 rounded-xl quartz-panel px-2.5 flex items-center justify-around shrink-0 z-20"
    >
      <button
        type="button"
        onClick={() => onTabChange("inbox")}
        className={`px-3 py-1.5 rounded-lg flex flex-col items-center gap-0.5 text-[10px] font-mono uppercase transition cursor-pointer border-t border-l border-r border-b ${
          activeTab === "inbox"
            ? "bg-[var(--elevated)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)] text-[var(--text-primary)] font-semibold"
            : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <MessageSquare className="w-4 h-4" />
        <span>Chats</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange("groups")}
        className={`px-3 py-1.5 rounded-lg flex flex-col items-center gap-0.5 text-[10px] font-mono uppercase transition cursor-pointer border-t border-l border-r border-b ${
          activeTab === "groups"
            ? "bg-[var(--elevated)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)] text-[var(--text-primary)] font-semibold"
            : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <Users className="w-4 h-4" />
        <span>Groups</span>
      </button>

      <button
        type="button"
        onClick={onNewChat}
        aria-label="New chat"
        className="w-10 h-10 rounded-lg quartz-chamfer bg-[var(--action-bg)] hover:bg-[var(--action-hover)] text-[var(--action-ink)] flex items-center justify-center active:scale-95 transition cursor-pointer"
      >
        <Plus className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={onOpenSearch}
        className="px-3 py-1.5 rounded-lg border border-transparent flex flex-col items-center gap-0.5 text-[10px] font-mono uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
      >
        <Search className="w-4 h-4" />
        <span>Search</span>
      </button>

      <button
        type="button"
        onClick={() => onTabChange("settings")}
        className={`px-3 py-1.5 rounded-lg flex flex-col items-center gap-0.5 text-[10px] font-mono uppercase transition cursor-pointer border-t border-l border-r border-b ${
          activeTab === "settings"
            ? "bg-[var(--elevated)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)] text-[var(--text-primary)] font-semibold"
            : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        }`}
      >
        <Settings className="w-4 h-4" />
        <span>Settings</span>
      </button>
    </nav>
  );
}
