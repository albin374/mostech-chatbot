import { useMemo, useState } from "react";
import {
  FileSpreadsheet,
  FileText,
  Megaphone,
  MessageSquare,
  Plus,
  Search,
  Send,
  Users,
  X,
} from "lucide-react";

export default function ContactsCampaigns({
  mode = "contacts", // "contacts" | "campaigns"
  conversations = [],
  labels = [],
  forms = [],
  templates = [],
  campaigns = [],
  onAddContact,
  onChangeLabel,
  onSendCampaign,
  onOpenChat,
  onSwitchToCampaign,
}) {
  const [labelFilter, setLabelFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [showAddContact, setShowAddContact] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newLabelId, setNewLabelId] = useState("");

  // Campaign Builder state
  const [campName, setCampName] = useState("");
  const [targetLabel, setTargetLabel] = useState("all");
  const [contentType, setContentType] = useState("form"); // "form" | "template" | "text"
  const [contentId, setContentId] = useState("");
  const [textBody, setTextBody] = useState("");
  const [sendingCamp, setSendingCamp] = useState(false);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      if (labelFilter === "unlabeled" && c.label_id) return false;
      if (labelFilter !== "all" && labelFilter !== "unlabeled" && c.label_id !== Number(labelFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        (c.name || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q)
      );
    });
  }, [conversations, labelFilter, search]);

  const targetRecipientsCount = useMemo(() => {
    if (targetLabel === "all") return conversations.length;
    if (targetLabel === "unlabeled") return conversations.filter((c) => !c.label_id).length;
    return conversations.filter((c) => c.label_id === Number(targetLabel)).length;
  }, [conversations, targetLabel]);

  const handleAddContactSubmit = async (e) => {
    e.preventDefault();
    if (!newPhone.trim()) return;
    const ok = await onAddContact({
      name: newName.trim(),
      phone: newPhone.trim(),
      label_id: newLabelId ? Number(newLabelId) : null,
    });
    if (ok) {
      setShowAddContact(false);
      setNewName("");
      setNewPhone("");
      setNewLabelId("");
    }
  };

  const handleSendCampaignSubmit = async (e) => {
    e.preventDefault();
    if (sendingCamp || targetRecipientsCount === 0) return;

    const chosenId =
      contentType === "form"
        ? Number(contentId || forms[0]?.id)
        : contentType === "template"
          ? Number(contentId || templates[0]?.id)
          : null;

    if (contentType !== "text" && !chosenId) return;
    if (contentType === "text" && !textBody.trim()) return;

    setSendingCamp(true);
    try {
      const ok = await onSendCampaign({
        name: campName.trim() || `Campaign (${new Date().toLocaleTimeString()})`,
        targetLabel,
        contentType,
        contentId: chosenId,
        textBody: textBody.trim(),
      });
      if (ok) {
        setCampName("");
        setTextBody("");
      }
    } finally {
      setSendingCamp(false);
    }
  };

  if (mode === "contacts") {
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 14,
          padding: 18,
          overflowY: "auto",
          background: "#0b1114",
        }}
      >
        {/* Header */}
        <div
          style={{
            background: "#11191d",
            border: "1px solid var(--border-subtle)",
            borderRadius: 12,
            padding: "16px 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={iconBoxStyle}>
              <Users size={20} />
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 700 }}>Contacts</div>
              <div style={{ fontSize: 13, color: "#8696a0", marginTop: 2 }}>
                Organize contacts by label and broadcast forms, templates, or messages
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={() => {
                setTargetLabel(labelFilter);
                onSwitchToCampaign();
              }}
              style={outlineBtnStyle}
            >
              <Megaphone size={14} /> Send Campaign to Group
            </button>
            <button
              type="button"
              onClick={() => setShowAddContact(true)}
              style={primaryBtnStyle}
            >
              <Plus size={15} /> Add Contact
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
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
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <FilterChip
              active={labelFilter === "all"}
              label={`All (${conversations.length})`}
              onClick={() => setLabelFilter("all")}
            />
            <FilterChip
              active={labelFilter === "unlabeled"}
              label={`Unlabeled (${conversations.filter((c) => !c.label_id).length})`}
              onClick={() => setLabelFilter("unlabeled")}
            />
            {labels.map((l) => (
              <FilterChip
                key={l.id}
                active={labelFilter === String(l.id)}
                color={l.color}
                label={`${l.name} (${conversations.filter((c) => c.label_id === l.id).length})`}
                onClick={() => setLabelFilter(String(l.id))}
              />
            ))}
          </div>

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
              placeholder="Search contacts..."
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
        </div>

        {/* Contacts Table */}
        <div
          style={{
            background: "#11191d",
            border: "1px solid var(--border-subtle)",
            borderRadius: 12,
            overflow: "hidden",
          }}
        >
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#0d1417", color: "#8696a0", textAlign: "left" }}>
                <th style={thStyle}>Contact</th>
                <th style={thStyle}>Phone</th>
                <th style={thStyle}>Label Group</th>
                <th style={thStyle}>Last Message</th>
                <th style={thStyle}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredContacts.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: 28, textAlign: "center", color: "#8696a0" }}>
                    No contacts found in this label group.
                  </td>
                </tr>
              ) : (
                filteredContacts.map((c) => (
                  <tr key={c.id} style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                    <td style={tdStyle}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: "50%",
                            background: c.avatar_color || "#00a878",
                            display: "grid",
                            placeItems: "center",
                            fontWeight: 700,
                            fontSize: 12,
                            color: "#fff",
                          }}
                        >
                          {(c.name || c.phone || "?").charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600 }}>{c.name || c.phone}</span>
                      </div>
                    </td>
                    <td style={tdStyle}>{c.phone}</td>
                    <td style={tdStyle}>
                      <select
                        value={c.label_id || ""}
                        onChange={(e) =>
                          onChangeLabel(c.id, e.target.value ? Number(e.target.value) : null)
                        }
                        style={{
                          background: "#0d1417",
                          border: "1px solid rgba(255,255,255,0.1)",
                          borderRadius: 6,
                          padding: "5px 8px",
                          color: "#e9edef",
                          fontSize: 12,
                        }}
                      >
                        <option value="">Unlabeled</option>
                        {labels.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td style={{ ...tdStyle, maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#8696a0" }}>
                      {c.last_message_text}
                    </td>
                    <td style={tdStyle}>
                      <button
                        type="button"
                        onClick={() => onOpenChat(c.id)}
                        style={{
                          background: "rgba(0,168,120,0.14)",
                          color: "#00a878",
                          border: "none",
                          borderRadius: 6,
                          padding: "5px 10px",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        Open Chat
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Add Contact Modal */}
        {showAddContact && (
          <div style={modalBackdropStyle}>
            <div style={modalCardStyle}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <strong>Add Contact</strong>
                <button
                  type="button"
                  onClick={() => setShowAddContact(false)}
                  style={{ background: "transparent", border: "none", color: "#8696a0", cursor: "pointer" }}
                >
                  <X size={18} />
                </button>
              </div>
              <form onSubmit={handleAddContactSubmit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Name (e.g. Albin)"
                  style={inputStyle}
                />
                <input
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="WhatsApp Phone (e.g. +918590301089)"
                  style={inputStyle}
                />
                <select
                  value={newLabelId}
                  onChange={(e) => setNewLabelId(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">Unlabeled</option>
                  {labels.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name}
                    </option>
                  ))}
                </select>
                <button type="submit" style={primaryBtnStyle}>
                  Save Contact
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Send Campaign Page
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
      {/* Header */}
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
        <div style={iconBoxStyle}>
          <Megaphone size={20} />
        </div>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700 }}>Send Campaign</div>
          <div style={{ fontSize: 13, color: "#8696a0", marginTop: 2 }}>
            Send your WhatsApp Forms, Meta Templates, Carousels, or messages to a label group
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: 16, alignItems: "start" }}>
        {/* Campaign Builder */}
        <form
          onSubmit={handleSendCampaignSubmit}
          style={{
            background: "#11191d",
            border: "1px solid var(--border-subtle)",
            borderRadius: 12,
            padding: 18,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 15 }}>Create Broadcast Campaign</div>

          <div>
            <div style={labelStyle}>Campaign Name</div>
            <input
              value={campName}
              onChange={(e) => setCampName(e.target.value)}
              placeholder="e.g. Digital Marketing Lead Follow-up"
              style={inputStyle}
            />
          </div>

          <div>
            <div style={labelStyle}>
              Target Label Group ({targetRecipientsCount}{" "}
              {targetRecipientsCount === 1 ? "contact" : "contacts"})
            </div>
            <select
              value={targetLabel}
              onChange={(e) => setTargetLabel(e.target.value)}
              style={inputStyle}
            >
              <option value="all">All Contacts ({conversations.length})</option>
              <option value="unlabeled">
                Unlabeled ({conversations.filter((c) => !c.label_id).length})
              </option>
              {labels.map((l) => (
                <option key={l.id} value={String(l.id)}>
                  {l.name} ({conversations.filter((c) => c.label_id === l.id).length})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div style={labelStyle}>What to Send</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 }}>
              {[
                { id: "form", label: "WhatsApp Form", icon: FileSpreadsheet },
                { id: "template", label: "Template / Carousel", icon: FileText },
                { id: "text", label: "Custom Text", icon: MessageSquare },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = contentType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setContentType(opt.id);
                      setContentId("");
                    }}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 6,
                      padding: 10,
                      borderRadius: 8,
                      border: active
                        ? "1.5px solid #00a878"
                        : "1px solid rgba(255,255,255,0.08)",
                      background: active ? "rgba(0,168,120,0.14)" : "#0d1417",
                      color: active ? "#00a878" : "#cfd8dc",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <Icon size={16} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {contentType === "form" && (
            <div>
              <div style={labelStyle}>Select WhatsApp Form</div>
              {forms.length === 0 ? (
                <div style={{ fontSize: 12.5, color: "#f87171" }}>
                  No forms found. Create one in WhatsApp Forms first.
                </div>
              ) : (
                <select
                  value={contentId || forms[0]?.id || ""}
                  onChange={(e) => setContentId(e.target.value)}
                  style={inputStyle}
                >
                  {forms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.status})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {contentType === "template" && (
            <div>
              <div style={labelStyle}>Select Template / Carousel</div>
              {templates.length === 0 ? (
                <div style={{ fontSize: 12.5, color: "#f87171" }}>
                  No templates found. Create one in Create Meta Template first.
                </div>
              ) : (
                <select
                  value={contentId || templates[0]?.id || ""}
                  onChange={(e) => setContentId(e.target.value)}
                  style={inputStyle}
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.template_type})
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {contentType === "text" && (
            <div>
              <div style={labelStyle}>Message Text</div>
              <textarea
                rows={4}
                value={textBody}
                onChange={(e) => setTextBody(e.target.value)}
                placeholder="Write your campaign message..."
                style={{ ...inputStyle, resize: "vertical" }}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={sendingCamp || targetRecipientsCount === 0}
            style={{
              ...primaryBtnStyle,
              justifyContent: "center",
              padding: "11px 16px",
              opacity: targetRecipientsCount === 0 ? 0.5 : 1,
            }}
          >
            <Send size={15} />
            <span>
              {sendingCamp
                ? "Sending Campaign..."
                : `Send to ${targetRecipientsCount} Contact(s)`}
            </span>
          </button>
        </form>

        {/* Campaign History */}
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
          <div style={{ fontWeight: 700, fontSize: 15 }}>
            Campaign History ({campaigns.length})
          </div>
          {campaigns.length === 0 ? (
            <div style={{ color: "#8696a0", fontSize: 13, padding: "20px 0" }}>
              No campaigns sent yet.
            </div>
          ) : (
            campaigns.map((camp) => (
              <div
                key={camp.id}
                style={{
                  background: "#0d1417",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 10,
                  padding: 12,
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <strong style={{ fontSize: 13.5 }}>{camp.name}</strong>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      background: "rgba(0,168,120,0.16)",
                      color: "#00a878",
                      padding: "2px 8px",
                      borderRadius: 99,
                    }}
                  >
                    {camp.sent_count}/{camp.total_count} Sent
                  </span>
                </div>
                <div style={{ fontSize: 12, color: "#cfd8dc" }}>{camp.message_preview}</div>
                <div style={{ fontSize: 11, color: "#8696a0" }}>
                  {new Date(camp.created_at).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function FilterChip({ active, label, color, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "6px 12px",
        borderRadius: 99,
        border: active ? "1px solid #00a878" : "1px solid rgba(255,255,255,0.08)",
        background: active ? "#00a878" : "#182227",
        color: active ? "#05221a" : "#cfd8dc",
        fontSize: 12,
        fontWeight: active ? 700 : 500,
        cursor: "pointer",
      }}
    >
      {color && (
        <span style={{ width: 7, height: 7, borderRadius: "50%", background: active ? "#05221a" : color }} />
      )}
      <span>{label}</span>
    </button>
  );
}

const iconBoxStyle = {
  width: 42,
  height: 42,
  borderRadius: 10,
  background: "rgba(0,168,120,0.16)",
  color: "#00a878",
  display: "grid",
  placeItems: "center",
  flexShrink: 0,
};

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

const labelStyle = { fontSize: 12, color: "#8696a0", marginBottom: 6 };
const inputStyle = {
  width: "100%",
  background: "#0d1417",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 8,
  padding: "9px 12px",
  color: "#e9edef",
  fontSize: 13,
  outline: "none",
};
const thStyle = { padding: "10px 14px", fontWeight: 600, fontSize: 12 };
const tdStyle = { padding: "10px 14px", color: "#e9edef" };
const modalBackdropStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.65)",
  display: "grid",
  placeItems: "center",
  zIndex: 70,
};
const modalCardStyle = {
  width: 380,
  background: "#11191d",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 12,
  padding: 18,
  display: "flex",
  flexDirection: "column",
  gap: 12,
};
