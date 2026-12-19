import { useMemo, useState } from "react";
import {
  Calendar,
  Kanban,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  X,
} from "lucide-react";

const DATE_PRESETS = [
  { id: "today", label: "TODAY" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "month", label: "This Month" },
  { id: "lifetime", label: "Lifetime" },
  { id: "custom", label: "Custom Date Range" },
];

const LABEL_COLORS = [
  "#00a878",
  "#3b82f6",
  "#f59e0b",
  "#ef4444",
  "#a855f7",
  "#ec4899",
];

function matchesDateFilter(iso, preset, customFrom, customTo) {
  if (!iso || preset === "lifetime") return true;
  const d = new Date(iso);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (preset === "today") {
    return d >= startOfToday;
  }
  if (preset === "yesterday") {
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    return d >= startOfYesterday && d < startOfToday;
  }
  if (preset === "7d") {
    const cutoff = new Date(startOfToday);
    cutoff.setDate(cutoff.getDate() - 6);
    return d >= cutoff;
  }
  if (preset === "30d") {
    const cutoff = new Date(startOfToday);
    cutoff.setDate(cutoff.getDate() - 29);
    return d >= cutoff;
  }
  if (preset === "month") {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return d >= startOfMonth;
  }
  if (preset === "custom") {
    if (customFrom && d < new Date(`${customFrom}T00:00:00`)) return false;
    if (customTo && d > new Date(`${customTo}T23:59:59`)) return false;
    return true;
  }
  return true;
}

export default function KanbanBoard({
  conversations,
  labels,
  onRefresh,
  onMoveLabel,
  onCreateLabel,
  onDeleteLabel,
  onOpenChat,
}) {
  const [datePreset, setDatePreset] = useState("lifetime");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [search, setSearch] = useState("");
  const [dragOverCol, setDragOverCol] = useState(null);
  const [showManageLabels, setShowManageLabels] = useState(false);
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]);

  const filteredChats = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      if (!matchesDateFilter(c.last_message_at, datePreset, customFrom, customTo)) {
        return false;
      }
      if (!q) return true;
      return (
        (c.name || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q) ||
        (c.last_message_text || "").toLowerCase().includes(q)
      );
    });
  }, [conversations, datePreset, customFrom, customTo, search]);

  const columns = useMemo(
    () => [
      { id: null, key: "unlabeled", name: "Unlabeled", color: "#8696a0" },
      ...labels.map((l) => ({ id: l.id, key: `label-${l.id}`, name: l.name, color: l.color })),
    ],
    [labels]
  );

  const handleDragStart = (e, convId) => {
    e.dataTransfer.setData("text/plain", String(convId));
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = async (e, targetLabelId) => {
    e.preventDefault();
    setDragOverCol(null);
    const convId = Number(e.dataTransfer.getData("text/plain"));
    if (!convId) return;
    await onMoveLabel(convId, targetLabelId);
  };

  const handleAddLabel = async (e) => {
    e.preventDefault();
    if (!newLabelName.trim()) return;
    const ok = await onCreateLabel(newLabelName.trim(), newLabelColor);
    if (ok) setNewLabelName("");
  };

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: 14,
        padding: 18,
        overflow: "hidden",
        background: "#0b1114",
      }}
    >
      {/* Header Banner */}
      <div
        style={{
          background: "#11191d",
          border: "1px solid var(--border-subtle)",
          borderRadius: 12,
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          gap: 14,
        }}
      >
        <div
          style={{
            width: 42,
            height: 42,
            borderRadius: 10,
            background: "rgba(0,168,120,0.16)",
            color: "#00a878",
            display: "grid",
            placeItems: "center",
            flexShrink: 0,
          }}
        >
          <Kanban size={20} />
        </div>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#e9edef" }}>Kanban Board</div>
          <div style={{ fontSize: 13, color: "#8696a0", marginTop: 2 }}>
            Drag and drop chats across label columns
          </div>
        </div>
      </div>

      {/* Date Filter Bar */}
      <div
        style={{
          background: "#11191d",
          border: "1px solid var(--border-subtle)",
          borderRadius: 12,
          padding: "10px 14px",
          display: "flex",
          alignItems: "center",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        {DATE_PRESETS.map((p) => {
          const active = datePreset === p.id;
          return (
            <button
              key={p.id}
              onClick={() => setDatePreset(p.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 99,
                border: active
                  ? "1px solid #00a878"
                  : "1px solid rgba(255,255,255,0.08)",
                background: active ? "#00a878" : "#182227",
                color: active ? "#05221a" : "#cfd8dc",
                fontSize: 12,
                fontWeight: active ? 700 : 500,
                cursor: "pointer",
              }}
            >
              {p.id === "custom" && <Calendar size={13} />}
              <span>{p.label}</span>
            </button>
          );
        })}

        {datePreset === "custom" && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: 6 }}>
            <input
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              style={dateInputStyle}
            />
            <span style={{ color: "#8696a0", fontSize: 12 }}>to</span>
            <input
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              style={dateInputStyle}
            />
          </div>
        )}
      </div>

      {/* Search, Manage Labels, and Count Bar */}
      <div
        style={{
          background: "#11191d",
          border: "1px solid var(--border-subtle)",
          borderRadius: 12,
          padding: "10px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#0d1417",
              border: "1px solid var(--border-subtle)",
              borderRadius: 8,
              padding: "7px 12px",
              width: 230,
            }}
          >
            <Search size={14} color="#8696a0" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              style={{
                background: "transparent",
                border: "none",
                outline: "none",
                color: "#e9edef",
                fontSize: 13,
                width: "100%",
              }}
            />
          </div>

          <button
            onClick={onRefresh}
            title="Refresh"
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "#182227",
              color: "#cfd8dc",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <RefreshCw size={15} />
          </button>

          <button
            onClick={() => setShowManageLabels(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              padding: "7px 12px",
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "#182227",
              color: "#e9edef",
              fontSize: 12.5,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            <Tag size={14} color="#8696a0" />
            <span>Manage Labels</span>
          </button>
        </div>

        <div
          style={{
            padding: "5px 12px",
            borderRadius: 99,
            background: "rgba(0,168,120,0.14)",
            border: "1px solid rgba(0,168,120,0.3)",
            color: "#cfd8dc",
            fontSize: 12,
          }}
        >
          Showing <strong style={{ color: "#00a878" }}>{filteredChats.length}</strong> of{" "}
          <strong>{conversations.length}</strong> Chats
        </div>
      </div>

      {/* Kanban Columns */}
      <div
        style={{
          flex: 1,
          display: "flex",
          gap: 14,
          overflowX: "auto",
          overflowY: "hidden",
          paddingBottom: 6,
          alignItems: "flex-start",
        }}
      >
        {columns.map((col) => {
          const colChats = filteredChats.filter((c) =>
            col.id === null ? !c.label_id : c.label_id === col.id
          );
          const isOver = dragOverCol === col.key;

          return (
            <div
              key={col.key}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col.key);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => handleDrop(e, col.id)}
              style={{
                width: 280,
                minWidth: 280,
                maxHeight: "100%",
                background: isOver ? "#0e332d" : "#11191d",
                border: isOver
                  ? "1px dashed #00a878"
                  : "1px solid var(--border-subtle)",
                borderRadius: 12,
                display: "flex",
                flexDirection: "column",
                transition: "background 0.15s, border-color 0.15s",
              }}
            >
              {/* Column Header */}
              <div
                style={{
                  padding: "12px 14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  borderBottom: "1px solid rgba(255,255,255,0.05)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: col.color,
                      boxShadow: `0 0 6px ${col.color}`,
                    }}
                  />
                  <span style={{ fontWeight: 600, fontSize: 13.5, color: "#e9edef" }}>
                    {col.name}
                  </span>
                </div>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    background: "rgba(255,255,255,0.12)",
                    color: "#e9edef",
                    borderRadius: 6,
                    padding: "2px 7px",
                  }}
                >
                  {colChats.length}
                </span>
              </div>

              {/* Column Cards */}
              <div
                style={{
                  padding: 10,
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  overflowY: "auto",
                }}
              >
                {colChats.length === 0 ? (
                  <div
                    style={{
                      padding: "18px 10px",
                      textAlign: "center",
                      color: "#667781",
                      fontSize: 12,
                    }}
                  >
                    Drop chat here
                  </div>
                ) : (
                  colChats.map((chat) => {
                    const initial = (chat.name || chat.phone || "?").charAt(0).toUpperCase();
                    const cleanPhone = String(chat.phone || "").replace(/^\+/, "");
                    return (
                      <div
                        key={chat.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, chat.id)}
                        onClick={() => onOpenChat(chat.id)}
                        title="Drag to move column, or click to open in Inbox"
                        style={{
                          background: "#0d1417",
                          border: "1px solid rgba(255,255,255,0.08)",
                          borderRadius: 10,
                          padding: 12,
                          cursor: "grab",
                          display: "flex",
                          flexDirection: "column",
                          gap: 10,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 10,
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                            <div
                              style={{
                                width: 34,
                                height: 34,
                                borderRadius: "50%",
                                background: "rgba(255,255,255,0.16)",
                                color: "#e9edef",
                                display: "grid",
                                placeItems: "center",
                                fontWeight: 700,
                                fontSize: 13,
                                flexShrink: 0,
                              }}
                            >
                              {initial}
                            </div>
                            <div style={{ minWidth: 0 }}>
                              <div
                                style={{
                                  fontWeight: 600,
                                  fontSize: 13,
                                  color: "#e9edef",
                                  whiteSpace: "nowrap",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                }}
                              >
                                {chat.name || chat.phone}
                              </div>
                              <div style={{ fontSize: 11, color: "#8696a0" }}>{cleanPhone}</div>
                            </div>
                          </div>

                          <div
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: "50%",
                              background: "rgba(37, 211, 102, 0.14)",
                              color: "#25d366",
                              display: "grid",
                              placeItems: "center",
                              flexShrink: 0,
                            }}
                          >
                            <MessageCircle size={13} />
                          </div>
                        </div>

                        <div
                          style={{
                            background: "#1d282e",
                            borderRadius: 6,
                            padding: "6px 8px",
                            fontSize: 11.5,
                            color: "#b0bec5",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {chat.last_message_text || "No messages yet"}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Manage Labels Modal */}
      {showManageLabels && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.6)",
            display: "grid",
            placeItems: "center",
            zIndex: 60,
          }}
        >
          <div
            style={{
              width: 380,
              background: "#11191d",
              border: "1px solid var(--border-subtle)",
              borderRadius: 12,
              padding: 18,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontWeight: 600, fontSize: 15 }}>Manage Kanban Labels</span>
              <button
                onClick={() => setShowManageLabels(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#8696a0",
                  cursor: "pointer",
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddLabel} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={newLabelName}
                  onChange={(e) => setNewLabelName(e.target.value)}
                  placeholder="New label name (e.g. Hot Lead)"
                  style={{
                    flex: 1,
                    background: "#0d1417",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 8,
                    padding: "8px 10px",
                    color: "#e9edef",
                    fontSize: 13,
                    outline: "none",
                  }}
                />
                <button
                  type="submit"
                  style={{
                    background: "#00a878",
                    color: "#05221a",
                    border: "none",
                    borderRadius: 8,
                    padding: "0 12px",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Plus size={15} /> Add
                </button>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 12, color: "#8696a0" }}>Color:</span>
                {LABEL_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setNewLabelColor(c)}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: "50%",
                      background: c,
                      border: newLabelColor === c ? "2px solid #fff" : "2px solid transparent",
                      cursor: "pointer",
                    }}
                  />
                ))}
              </div>
            </form>

            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 220, overflowY: "auto" }}>
              {labels.length === 0 ? (
                <div style={{ color: "#8696a0", fontSize: 12.5, textAlign: "center", padding: 12 }}>
                  No custom labels yet. Add one above to create a column.
                </div>
              ) : (
                labels.map((l) => (
                  <div
                    key={l.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      background: "#0d1417",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 8,
                      padding: "8px 10px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          background: l.color,
                        }}
                      />
                      <span style={{ fontSize: 13 }}>{l.name}</span>
                    </div>
                    <button
                      onClick={() => onDeleteLabel(l.id)}
                      title="Delete label"
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#f87171",
                        cursor: "pointer",
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const dateInputStyle = {
  background: "#0d1417",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 6,
  padding: "4px 8px",
  color: "#e9edef",
  fontSize: 12,
};
