import { useMemo, useState } from "react";
import FormBuilderModal from "./FormBuilderModal.jsx";
import {
  Calendar,
  FileSpreadsheet,
  Hash,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  X,
} from "lucide-react";

export default function WhatsAppForms({
  forms,
  submissions,
  conversations,
  onRefresh,
  onCreateForm,
  onToggleStatus,
  onDeleteForm,
  onSendForm,
  onSyncMeta,
}) {
  const [activeTab, setActiveTab] = useState("forms"); // "forms" | "submissions"
  const [showBuilder, setShowBuilder] = useState(false);
  const [sendTargetForm, setSendTargetForm] = useState(null);
  const [sendPhone, setSendPhone] = useState("");
  const [sendName, setSendName] = useState("");
  const [sending, setSending] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const stats = useMemo(() => {
    const published = forms.filter((f) => f.status === "PUBLISHED").length;
    const drafts = forms.filter((f) => f.status === "DRAFT").length;
    return {
      total: forms.length,
      published,
      drafts,
      submissions: submissions.length,
    };
  }, [forms, submissions]);

  const handleSendSubmit = async (e) => {
    e.preventDefault();
    if (!sendTargetForm || !sendPhone.trim() || sending) return;
    setSending(true);
    try {
      const ok = await onSendForm(sendTargetForm.id, {
        phone: sendPhone.trim(),
        name: sendName.trim(),
      });
      if (ok) {
        setSendTargetForm(null);
        setSendPhone("");
        setSendName("");
      }
    } finally {
      setSending(false);
    }
  };

  const handleSync = async () => {
    setSyncing(true);
    try {
      await onSyncMeta();
    } finally {
      setSyncing(false);
    }
  };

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
            <FileSpreadsheet size={20} />
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, color: "#e9edef" }}>
              WhatsApp Forms
            </div>
            <div style={{ fontSize: 13, color: "#8696a0", marginTop: 2 }}>
              Collect leads instantly through WhatsApp with smart, automated forms.
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            onClick={handleSync}
            disabled={syncing}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 7,
              padding: "8px 14px",
              borderRadius: 8,
              border: "1px solid rgba(0,168,120,0.45)",
              background: "rgba(0,168,120,0.08)",
              color: "#00a878",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RefreshCw size={14} />
            <span>{syncing ? "Syncing..." : "Sync from Meta"}</span>
          </button>

          <button
            onClick={() => setShowBuilder(true)}
            style={{
              display: "flex",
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
            }}
          >
            <Plus size={15} />
            <span>New Form</span>
          </button>
        </div>
      </div>

      {/* 4 Summary Stat Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 14,
        }}
      >
        <StatCard
          value={stats.total}
          label="Total Forms"
          color="#00a878"
          bg="rgba(0,168,120,0.06)"
          border="rgba(0,168,120,0.28)"
        />
        <StatCard
          value={stats.published}
          label="Published"
          color="#10b981"
          bg="rgba(16,185,129,0.06)"
          border="rgba(16,185,129,0.28)"
        />
        <StatCard
          value={stats.drafts}
          label="Drafts"
          color="#f59e0b"
          bg="rgba(245,158,11,0.07)"
          border="rgba(245,158,11,0.32)"
        />
        <StatCard
          value={stats.submissions}
          label="Submissions"
          color="#3b82f6"
          bg="rgba(59,130,246,0.07)"
          border="rgba(59,130,246,0.32)"
        />
      </div>

      {/* Tabs: My Forms / Submissions */}
      <div
        style={{
          display: "flex",
          gap: 22,
          borderBottom: "1px solid var(--border-subtle)",
          padding: "0 4px",
        }}
      >
        <TabButton
          active={activeTab === "forms"}
          onClick={() => setActiveTab("forms")}
          label={`My Forms (${forms.length})`}
        />
        <TabButton
          active={activeTab === "submissions"}
          onClick={() => setActiveTab("submissions")}
          label={`Submissions (${submissions.length})`}
        />
      </div>

      {/* Tab Content */}
      {activeTab === "forms" ? (
        forms.length === 0 ? (
          <div
            style={{
              background: "#11191d",
              border: "1px dashed rgba(255,255,255,0.12)",
              borderRadius: 12,
              padding: 40,
              textAlign: "center",
              color: "#8696a0",
              fontSize: 13.5,
            }}
          >
            No WhatsApp forms yet. Click <strong style={{ color: "#00a878" }}>+ New Form</strong>{" "}
            above to create your first lead-generation form.
          </div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(270px, 1fr))",
              gap: 14,
            }}
          >
            {forms.map((form) => {
              const isPublished = form.status === "PUBLISHED";
              return (
                <div
                  key={form.id}
                  style={{
                    background: "#11191d",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 12,
                    padding: 16,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                  }}
                >
                  {/* Card Top */}
                  <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: "rgba(0,168,120,0.16)",
                        color: "#00a878",
                        display: "grid",
                        placeItems: "center",
                        flexShrink: 0,
                      }}
                    >
                      <FileSpreadsheet size={17} />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 14,
                          color: "#e9edef",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {form.name}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleStatus(form.id, isPublished ? "DRAFT" : "PUBLISHED")
                        }
                        title="Click to toggle Published / Draft"
                        style={{
                          marginTop: 5,
                          fontSize: 10,
                          fontWeight: 700,
                          padding: "2px 7px",
                          borderRadius: 4,
                          border: "none",
                          cursor: "pointer",
                          background: isPublished
                            ? "rgba(0,168,120,0.18)"
                            : "rgba(245,158,11,0.18)",
                          color: isPublished ? "#00a878" : "#f59e0b",
                        }}
                      >
                        {form.status}
                      </button>
                    </div>
                  </div>

                  {/* Categories */}
                  <div style={{ fontSize: 11.5, color: "#8696a0", letterSpacing: 0.2 }}>
                    {form.categories}
                  </div>

                  {/* Flow ID & Created Date */}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 7,
                      fontSize: 12,
                      color: "#8696a0",
                      borderTop: "1px solid rgba(255,255,255,0.05)",
                      paddingTop: 10,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <Hash size={12} /> Flow ID
                      </span>
                      <span
                        style={{
                          background: "rgba(0,168,120,0.14)",
                          color: "#00a878",
                          padding: "2px 8px",
                          borderRadius: 6,
                          fontFamily: "monospace",
                          fontSize: 11.5,
                        }}
                      >
                        {form.flow_id}
                      </span>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <Calendar size={12} /> Created
                      </span>
                      <span style={{ color: "#cfd8dc" }}>
                        {new Date(form.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                    <button
                      onClick={() => {
                        setSendTargetForm(form);
                        if (conversations.length > 0 && !sendPhone) {
                          setSendPhone(conversations[0].phone);
                          setSendName(conversations[0].name || "");
                        }
                      }}
                      style={{
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 6,
                        padding: "8px 12px",
                        borderRadius: 8,
                        border: "none",
                        background: "#00a878",
                        color: "#05221a",
                        fontWeight: 700,
                        fontSize: 13,
                        cursor: "pointer",
                      }}
                    >
                      <Send size={14} />
                      <span>Send</span>
                    </button>
                    <button
                      onClick={() => onDeleteForm(form.id)}
                      title="Delete Form"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        border: "1px solid rgba(248,113,113,0.28)",
                        background: "rgba(248,113,113,0.1)",
                        color: "#f87171",
                        display: "grid",
                        placeItems: "center",
                        cursor: "pointer",
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : submissions.length === 0 ? (
        <div
          style={{
            background: "#11191d",
            border: "1px dashed rgba(255,255,255,0.12)",
            borderRadius: 12,
            padding: 40,
            textAlign: "center",
            color: "#8696a0",
            fontSize: 13.5,
          }}
        >
          No form submissions recorded yet.
        </div>
      ) : (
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
                <th style={thStyle}>Form</th>
                <th style={thStyle}>Contact</th>
                <th style={thStyle}>Answers</th>
                <th style={thStyle}>Submitted</th>
              </tr>
            </thead>
            <tbody>
              {submissions.map((s) => (
                <tr key={s.id} style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                  <td style={tdStyle}>{s.form_name}</td>
                  <td style={tdStyle}>
                    <div>{s.contact_name || s.phone}</div>
                    <div style={{ fontSize: 11, color: "#8696a0" }}>{s.phone}</div>
                  </td>
                  <td style={tdStyle}>
                    <code style={{ fontSize: 11.5, color: "#6ee7b7" }}>
                      {JSON.stringify(s.answers)}
                    </code>
                  </td>
                  <td style={tdStyle}>{new Date(s.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* + New Form 3-Pane Builder Modal */}
      {showBuilder && (
        <FormBuilderModal
          onClose={() => setShowBuilder(false)}
          onCreate={onCreateForm}
        />
      )}

      {/* Send Form Modal */}
      {sendTargetForm && (
        <div style={modalBackdropStyle}>
          <div style={{ ...modalCardStyle, width: 400 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>Send "{sendTargetForm.name}"</span>
              <button onClick={() => setSendTargetForm(null)} style={closeBtnStyle}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSendSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {conversations.length > 0 && (
                <div>
                  <label style={fieldLabelStyle}>Quick Pick Contact</label>
                  <select
                    value={sendPhone}
                    onChange={(e) => {
                      const chosen = conversations.find((c) => c.phone === e.target.value);
                      setSendPhone(e.target.value);
                      if (chosen) setSendName(chosen.name || "");
                    }}
                    style={fieldInputStyle}
                  >
                    {conversations.map((c) => (
                      <option key={c.id} value={c.phone}>
                        {c.name || c.phone} ({c.phone})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label style={fieldLabelStyle}>WhatsApp Phone *</label>
                <input
                  required
                  value={sendPhone}
                  onChange={(e) => setSendPhone(e.target.value)}
                  placeholder="+918590301089"
                  style={fieldInputStyle}
                />
              </div>

              <button
                type="submit"
                disabled={sending}
                style={{
                  background: "#00a878",
                  color: "#05221a",
                  border: "none",
                  borderRadius: 8,
                  padding: "10px 14px",
                  fontWeight: 700,
                  fontSize: 13.5,
                  cursor: "pointer",
                }}
              >
                {sending ? "Sending..." : "Send Form to WhatsApp"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ value, label, color, bg, border }) {
  return (
    <div
      style={{
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 12,
        padding: "14px 18px",
      }}
    >
      <div style={{ fontSize: 22, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 12, color: "#8696a0", marginTop: 4 }}>{label}</div>
    </div>
  );
}

function TabButton({ active, label, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        background: "transparent",
        border: "none",
        borderBottom: active ? "2px solid #00a878" : "2px solid transparent",
        color: active ? "#00a878" : "#8696a0",
        fontSize: 13.5,
        fontWeight: active ? 600 : 500,
        padding: "8px 2px",
        cursor: "pointer",
      }}
    >
      {label}
    </button>
  );
}

const thStyle = { padding: "10px 14px", fontWeight: 600, fontSize: 12 };
const tdStyle = { padding: "10px 14px", color: "#e9edef" };
const modalBackdropStyle = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.65)",
  display: "grid",
  placeItems: "center",
  zIndex: 60,
};
const modalCardStyle = {
  background: "#11191d",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 12,
  padding: 18,
  display: "flex",
  flexDirection: "column",
  gap: 14,
};
const closeBtnStyle = {
  background: "transparent",
  border: "none",
  color: "#8696a0",
  cursor: "pointer",
};
const fieldLabelStyle = {
  display: "block",
  fontSize: 12,
  color: "#8696a0",
  marginBottom: 5,
};
const fieldInputStyle = {
  width: "100%",
  background: "#0d1417",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 8,
  padding: "8px 10px",
  color: "#e9edef",
  fontSize: 13,
  outline: "none",
};
