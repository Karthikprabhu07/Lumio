export default function MobileBottomNav({
  activeTab,
  onTabChange,
  onOpenSearch,
  onNewChat,
}) {
  const items = [
    { id: "inbox", label: "THREADS", onClick: () => onTabChange("inbox"), active: activeTab === "inbox" },
    { id: "groups", label: "GROUPS", onClick: () => onTabChange("groups"), active: activeTab === "groups" },
    { id: "new", label: "NEW +", onClick: onNewChat, accent: true },
    { id: "search", label: "SEARCH", onClick: onOpenSearch },
    { id: "settings", label: "SETTINGS", onClick: () => onTabChange("settings"), active: activeTab === "settings" },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden w-full bg-[var(--sheet)] border-t border-[var(--rule-strong)] shrink-0 z-20 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-12">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            className={`-mt-[1px] h-full flex items-center justify-center font-mono text-[10px] uppercase tracking-[0.08em] border-t-2 transition-colors cursor-pointer ${
              item.active
                ? "border-[var(--signal)] text-[var(--ink)] font-semibold"
                : item.accent
                  ? "border-transparent text-[var(--signal)] font-semibold"
                  : "border-transparent text-[var(--ink-2)] hover:text-[var(--ink)]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
