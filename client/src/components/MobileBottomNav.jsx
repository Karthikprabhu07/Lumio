import { MessageSquare, Users, Settings } from "lucide-react";

export default function MobileBottomNav({ activeTab, onTabChange }) {
  const items = [
    { id: "inbox", label: "Chats", icon: MessageSquare },
    { id: "groups", label: "Groups", icon: Users },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden w-full quartz-panel border-x-0 border-b-0 rounded-none px-3 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-3 gap-1.5 shrink-0 z-20"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onTabChange(item.id)}
            aria-current={isActive ? "page" : undefined}
            className={`min-h-[46px] px-3 py-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono uppercase transition cursor-pointer border-t border-l border-r border-b ${
              isActive
                ? "quartz-facet bg-[var(--elevated)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)] text-[var(--text-primary)] font-semibold"
                : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
