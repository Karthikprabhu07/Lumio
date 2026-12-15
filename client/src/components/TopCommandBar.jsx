import { Search, Bell, Settings, LogOut } from "lucide-react";

const PRESENCE_DOT = {
  online: "bg-[#22C55E]",
  away: "bg-amber-400",
  offline: "bg-[#8E8D86]",
};

export default function TopCommandBar({
  activeTab,
  onTabChange,
  onOpenSearch,
  onLogout,
  unreadAlerts = 3,
  currentUser,
}) {
  const tabs = [
    { id: "inbox", label: "Inbox" },
    { id: "groups", label: "Groups" },
    { id: "settings", label: "Settings" },
  ];

  const presenceDotClass = PRESENCE_DOT[currentUser?.presence] || PRESENCE_DOT.online;

  return (
    <header className="h-14 w-full bg-[#0F0F0E] border-b border-[#282825] px-4 lg:px-5 flex items-center justify-between gap-4 shrink-0 z-20">
      {/* Left: LUMIO Wordmark + Signal Vermilion Live Dot */}
      <button
        onClick={() => onTabChange("inbox")}
        className="flex items-center gap-2.5 cursor-pointer group shrink-0"
      >
        <span className="font-mono text-sm font-semibold tracking-[0.22em] text-[#F4F1EA]">
          LUMIO
        </span>
        <span className="w-2 h-2 rounded-full bg-[#FF5722] inline-block" />
      </button>

      {/* Center: Recessed Command Search Trigger */}
      <button
        onClick={onOpenSearch}
        className="hidden sm:flex items-center justify-between w-full max-w-md h-9 px-3.5 rounded-xl bg-[#161614] border border-[#282825] hover:border-[#3A3A35] text-[#8E8D86] transition cursor-pointer"
      >
        <span className="flex items-center gap-2.5 text-xs">
          <Search className="w-3.5 h-3.5" />
          <span>Search people, chats, or messages...</span>
        </span>
        <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0F0F0E] border border-[#282825] text-[#8E8D86]">
          ⌘K
        </kbd>
      </button>

      {/* Right: Navigation Tabs + Alerts + User Avatar */}
      <div className="flex items-center gap-1 sm:gap-4 shrink-0">
        <nav className="hidden md:flex items-center gap-5 h-14">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`relative h-full flex items-center text-xs font-medium transition cursor-pointer ${
                  isActive ? "text-[#F4F1EA]" : "text-[#8E8D86] hover:text-[#F4F1EA]"
                }`}
              >
                {tab.label}
                {isActive && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F4F1EA]" />
                )}
              </button>
            );
          })}
        </nav>

        <button
          onClick={onOpenSearch}
          aria-label="Search"
          className="sm:hidden p-2 rounded-lg text-[#8E8D86] hover:text-[#F4F1EA] hover:bg-[#161614] cursor-pointer"
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          onClick={() => onTabChange("settings")}
          aria-label="Notifications"
          className="relative p-2 rounded-lg text-[#8E8D86] hover:text-[#F4F1EA] hover:bg-[#161614] transition cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {unreadAlerts > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF5722] ring-2 ring-[#0F0F0E]" />
          )}
        </button>

        <button
          onClick={() => onTabChange("settings")}
          className="flex items-center gap-2 pl-1 cursor-pointer"
          title="Profile & Settings"
        >
          <div className="relative w-8 h-8 rounded-[10px] bg-[#1E1E1B] border border-[#282825] flex items-center justify-center font-mono text-[11px] font-semibold text-[#F4F1EA]">
            {currentUser?.avatar?.url ? (
              <img
                src={currentUser.avatar.url}
                alt={currentUser.name}
                className="w-full h-full object-cover rounded-[10px]"
              />
            ) : (
              currentUser?.initials || "U"
            )}
            <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${presenceDotClass} ring-2 ring-[#0F0F0E]`} />
          </div>
          <Settings className="w-3.5 h-3.5 text-[#8E8D86] hidden lg:block" />
        </button>

        {onLogout && (
          <button
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign Out"
            className="p-2 rounded-lg text-[#8E8D86] hover:text-[#FF5722] hover:bg-[#161614] transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
}
