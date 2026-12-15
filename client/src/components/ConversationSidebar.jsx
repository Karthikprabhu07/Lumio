import { Plus, Search } from "lucide-react";

export default function ConversationSidebar({
  conversations,
  selectedId,
  filter,
  isLoading = false,
  onFilterChange,
  onSelectConversation,
  onNewChat,
  onOpenSearch,
}) {
  const filtered = conversations.filter((conv) => {
    if (filter === "direct") return conv.type === "private";
    if (filter === "groups") return conv.type === "group";
    if (filter === "unread") return conv.unread > 0;
    return true;
  });

  const onlineContacts = conversations.filter((c) => c.type === "private" && c.online);

  return (
    <aside className="w-full md:w-[310px] bg-[#0F0F0E] md:border-r border-[#282825] flex flex-col h-full shrink-0">
      {/* Mobile Search Trigger + Online Strip */}
      <div className="md:hidden px-4 pt-3 space-y-3">
        <button
          onClick={onOpenSearch}
          className="w-full h-10 px-3 rounded-xl bg-[#161614] border border-[#282825] flex items-center gap-2 text-xs text-[#8E8D86]"
        >
          <Search className="w-3.5 h-3.5" />
          <span>Search messages or people...</span>
        </button>

        {onlineContacts.length > 0 && (
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#8E8D86] mb-2">
              Online ({onlineContacts.length})
            </p>
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {onlineContacts.map((person) => (
                <button
                  key={person.id}
                  onClick={() => onSelectConversation(person.id)}
                  className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                >
                  <div className="relative w-11 h-11 rounded-[10px] bg-[#161614] border border-[#282825] flex items-center justify-center font-mono text-xs font-semibold">
                    {person.initials}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22C55E] ring-2 ring-[#0F0F0E]" />
                  </div>
                  <span className="text-[11px] text-[#8E8D86] truncate max-w-14">
                    {person.name.split(" ")[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Filter Tabs + Bone White "+ New" Button */}
      <div className="px-4 py-3 border-b border-[#282825] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {[
            { id: "all", label: "All" },
            { id: "direct", label: "Direct" },
            { id: "groups", label: "Groups" },
            { id: "unread", label: "Unread" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => onFilterChange(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                filter === tab.id
                  ? "bg-[#1E1E1B] text-[#F4F1EA] border border-[#282825]"
                  : "text-[#8E8D86] hover:text-[#F4F1EA]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          onClick={onNewChat}
          className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F4F1EA] hover:bg-white text-[#111110] text-xs font-semibold transition cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" /> New
        </button>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#282825]/60">
        {isLoading ? (
          <div className="p-8 text-center">
            <p className="font-mono text-xs uppercase text-[#8E8D86]">Loading conversations...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="font-mono text-xs uppercase text-[#8E8D86]">No conversations</p>
            <p className="text-xs text-[#8E8D86]">
              Use + New or ⌘K to start a chat or create a group.
            </p>
          </div>
        ) : (
          filtered.map((conv) => {
            const isSelected = conv.id === selectedId;
            return (
              <button
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={`relative w-full px-4 py-3.5 flex items-start gap-3 text-left transition cursor-pointer ${
                  isSelected ? "bg-[#1E1E1B]" : "hover:bg-[#161614]"
                }`}
              >
                {isSelected && (
                  <span className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#FF5722]" />
                )}

                <div className="relative w-10 h-10 rounded-[10px] bg-[#161614] border border-[#282825] flex items-center justify-center font-mono text-xs font-semibold text-[#F4F1EA] shrink-0">
                  {conv.initials}
                  {conv.online && conv.type === "private" && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22C55E] ring-2 ring-[#0F0F0E]" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#F4F1EA] truncate">
                      {conv.name}
                    </span>
                    <span className="font-mono text-[10px] text-[#8E8D86] shrink-0">
                      {conv.timestamp}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-1">
                    <p className="text-xs text-[#8E8D86] truncate">
                      {conv.typing ? (
                        <span className="text-[#FF5722] font-mono text-[11px]">
                          typing...
                        </span>
                      ) : (
                        conv.lastMessage
                      )}
                    </p>
                    {conv.unread > 0 && (
                      <span className="px-1.5 py-0.5 min-w-5 text-center rounded-md bg-[#FF5722] text-[#F4F1EA] font-mono text-[10px] font-semibold shrink-0">
                        {conv.unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
