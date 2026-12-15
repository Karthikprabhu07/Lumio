import { MessageSquare, Users, Search, User, Plus } from "lucide-react";

export default function MobileBottomNav({
  activeTab,
  onTabChange,
  onOpenSearch,
  onNewChat,
}) {
  return (
    <nav className="md:hidden min-h-16 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-[#0F0F0E] border-t border-[#282825] px-4 flex items-center justify-between shrink-0 z-20">
      <button
        onClick={() => onTabChange("inbox")}
        className={`flex flex-col items-center gap-1 text-[10px] font-mono uppercase cursor-pointer ${
          activeTab === "inbox" ? "text-[#F4F1EA]" : "text-[#8E8D86]"
        }`}
      >
        <MessageSquare className="w-4 h-4" />
        <span>Chats</span>
      </button>

      <button
        onClick={() => onTabChange("groups")}
        className={`flex flex-col items-center gap-1 text-[10px] font-mono uppercase cursor-pointer ${
          activeTab === "groups" ? "text-[#F4F1EA]" : "text-[#8E8D86]"
        }`}
      >
        <Users className="w-4 h-4" />
        <span>Groups</span>
      </button>

      {/* Standout Bone White Compose CTA */}
      <button
        onClick={onNewChat}
        aria-label="New conversation"
        className="w-10 h-10 rounded-xl bg-[#F4F1EA] text-[#111110] flex items-center justify-center shadow-sm active:scale-95 transition cursor-pointer"
      >
        <Plus className="w-5 h-5" />
      </button>

      <button
        onClick={onOpenSearch}
        className="flex flex-col items-center gap-1 text-[10px] font-mono uppercase text-[#8E8D86] cursor-pointer"
      >
        <Search className="w-4 h-4" />
        <span>Search</span>
      </button>

      <button
        onClick={() => onTabChange("settings")}
        className={`flex flex-col items-center gap-1 text-[10px] font-mono uppercase cursor-pointer ${
          activeTab === "settings" ? "text-[#F4F1EA]" : "text-[#8E8D86]"
        }`}
      >
        <User className="w-4 h-4" />
        <span>Profile</span>
      </button>
    </nav>
  );
}
