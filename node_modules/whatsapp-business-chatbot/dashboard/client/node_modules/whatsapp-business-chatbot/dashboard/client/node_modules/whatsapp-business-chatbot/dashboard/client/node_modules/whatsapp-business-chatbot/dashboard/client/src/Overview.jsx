import {
  FileSpreadsheet,
  FileText,
  Inbox,
  Kanban,
  LayoutGrid,
  Megaphone,
  MessageCircle,
  Send,
  Users,
} from "lucide-react";

export default function Overview({
  conversations = [],
  labels = [],
  forms = [],
  submissions = [],
  templates = [],
  campaigns = [],
  onNavigate,
  onOpenChat,
}) {
  const unreadCount = conversations.filter((c) => c.unread_count > 0).length;
  const totalCampaignSent = campaigns.reduce((acc, c) => acc + (c.sent_count || 0), 0);
  const carouselCount = templates.filter((t) => t.template_type === "carousel").length;

  const labelGroups = [
    {
      key: "unlabeled",
      name: "Unlabeled",
      color: "#8696a0",
      count: conversations.filter((c) => !c.label_id).length,
    },
    ...labels.map((l) => ({
      key: `label-${l.id}`,
      name: l.name,
      color: l.color,
      count: conversations.filter((c) => c.label_id === l.id).length,
    })),
  ];

  const recentChats = conversations.slice(0, 5);

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: 16,
        padding: 18,
        overflowY: "auto",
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
          justifyContent: "space-between",
          gap: 14,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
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
            <LayoutGrid size={20} />
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#e9edef" }}>
              MOSTECH Overview
            </div>
            <div style={{ fontSize: 13, color: "#8696a0", marginTop: 2 }}>
              Live summary of your WhatsApp Inbox, Kanban Leads, Forms, Templates & Campaigns
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          <button
            type="button"
            onClick={() => onNavigate("inbox")}
            style={outlineBtnStyle}
          >
            <Inbox size={14} /> Open Inbox
          </button>
          <button
            type="button"
            onClick={() => onNavigate("campaigns")}
            style={primaryBtnStyle}
          >
            <Send size={14} /> Send Campaign
          </button>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 14,
        }}
      >
        <StatCard
          title="Total Conversations"
          value={conversations.length}
          sub={`${unreadCount} unread`}
          color="#00a878"
          bg="rgba(0,168,120,0.07)"
          border="rgba(0,168,120,0.3)"
          icon={<MessageCircle size={18} />}
          onClick={() => onNavigate("inbox")}
        />
        <StatCard
          title="WhatsApp Forms"
          value={forms.length}
          sub={`${submissions.length} submissions`}
          color="#10b981"
          bg="rgba(16,185,129,0.07)"
          border="rgba(16,185,129,0.3)"
          icon={<FileSpreadsheet size={18} />}
          onClick={() => onNavigate("wa-forms")}
        />
        <StatCard
          title="Meta Templates"
          value={templates.length}
          sub={`${carouselCount} carousel(s)`}
          color="#3b82f6"
          bg="rgba(59,130,246,0.07)"
          border="rgba(59,130,246,0.3)"
          icon={<FileText size={18} />}
          onClick={() => onNavigate("create-meta-template")}
        />
        <StatCard
          title="Campaigns Sent"
          value={campaigns.length}
          sub={`${totalCampaignSent} messages delivered`}
          color="#f59e0b"
          bg="rgba(245,158,11,0.07)"
          border="rgba(245,158,11,0.3)"
          icon={<Megaphone size={18} />}
          onClick={() => onNavigate("campaigns")}
        />
      </div>

      {/* Middle 2-Column Section */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 16,
        }}
      >
        {/* Left: Leads by Label */}
        <div
          style={{
            background: "#11191d",
            border: "1px solid var(--border-subtle)",
            borderRadius: 12,
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 15 }}>Leads by Label</strong>
            <button
              type="button"
              onClick={() => onNavigate("kanban")}
              style={{
                background: "transparent",
                border: "none",
                color: "#00a878",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Open Kanban →
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {labelGroups.map((g) => {
              const pct =
                conversations.length > 0
                  ? Math.round((g.count / conversations.length) * 100)
                  : 0;
              return (
                <div key={g.key} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 8, color: "#cfd8dc" }}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: g.color,
                        }}
                      />
                      {g.name}
                    </span>
                    <span style={{ color: "#8696a0" }}>
                      {g.count} ({pct}%)
                    </span>
                  </div>
                  <div
                    style={{
                      height: 6,
                      borderRadius: 99,
                      background: "#0d1417",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: g.color,
                        borderRadius: 99,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Recent Conversations */}
        <div
          style={{
            background: "#11191d",
            border: "1px solid var(--border-subtle)",
            borderRadius: 12,
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 15 }}>Recent Chats</strong>
            <button
              type="button"
              onClick={() => onNavigate("inbox")}
              style={{
                background: "transparent",
                border: "none",
                color: "#00a878",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              View All →
            </button>
          </div>

          {recentChats.length === 0 ? (
            <div style={{ color: "#8696a0", fontSize: 13, padding: "18px 0" }}>
              No conversations yet. Incoming WhatsApp messages will appear here.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {recentChats.map((c) => (
                <div
                  key={c.id}
                  onClick={() => onOpenChat(c.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: "9px 10px",
                    borderRadius: 8,
                    background: "#0d1417",
                    border: "1px solid rgba(255,255,255,0.06)",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: "50%",
                      background: c.avatar_color || "#00a878",
                      color: "#fff",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 700,
                      fontSize: 13,
                      flexShrink: 0,
                    }}
                  >
                    {(c.name || c.phone || "?").charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "#e9edef" }}>
                      {c.name || c.phone}
                    </div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: "#8696a0",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {c.last_message_text || "No messages"}
                    </div>
                  </div>
                  {c.unread_count > 0 && (
                    <span
                      style={{
                        background: "#00a878",
                        color: "#05221a",
                        fontSize: 10.5,
                        fontWeight: 700,
                        borderRadius: 99,
                        padding: "2px 7px",
                      }}
                    >
                      {c.unread_count}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick Modules Strip */}
      <div
        style={{
          background: "#11191d",
          border: "1px solid var(--border-subtle)",
          borderRadius: 12,
          padding: 16,
        }}
      >
        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>Quick Access</div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 10,
          }}
        >
          {[
            { id: "inbox", label: "Inbox", icon: Inbox },
            { id: "kanban", label: "Kanban Board", icon: Kanban },
            { id: "wa-forms", label: "WhatsApp Forms", icon: FileSpreadsheet },
            { id: "create-meta-template", label: "Create Template", icon: FileText },
            { id: "contacts", label: "Contacts", icon: Users },
            { id: "campaigns", label: "Send Campaign", icon: Megaphone },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onNavigate(m.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "11px 12px",
                  borderRadius: 9,
                  background: "#0d1417",
                  border: "1px solid rgba(255,255,255,0.08)",
                  color: "#e9edef",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                <Icon size={16} color="#00a878" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, sub, color, bg, border, icon, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 12,
        padding: "16px 18px",
        cursor: "pointer",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 12.5, color: "#cfd8dc", fontWeight: 500 }}>{title}</span>
        <span style={{ color }}>{icon}</span>
      </div>
      <div style={{ fontSize: 26, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 11.5, color: "#8696a0" }}>{sub}</div>
    </div>
  );
}

const primaryBtnStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  padding: "8px 14px",
  borderRadius: 8,
  border: "none",
  background: "#00a878",
  color: "#05221a",
  fontSize: 13,
  fontWeight: 700,
  cursor: "pointer",
};

const outlineBtnStyle = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  padding: "8px 14px",
  borderRadius: 8,
  border: "1px solid rgba(0,168,120,0.45)",
  background: "rgba(0,168,120,0.08)",
  color: "#00a878",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};
