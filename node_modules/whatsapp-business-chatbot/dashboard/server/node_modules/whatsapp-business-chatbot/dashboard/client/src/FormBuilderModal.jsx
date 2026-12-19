import { useState } from "react";
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckSquare,
  ChevronDown,
  CircleDot,
  FileSpreadsheet,
  Hash,
  Lock,
  Mail,
  Phone,
  Plus,
  Trash2,
  Type,
  X,
} from "lucide-react";

const COMPONENT_GROUPS = [
  {
    title: "INPUT FIELDS",
    items: [
      { type: "text", label: "Text Input", defaultLabel: "Full Name", icon: Type },
      { type: "email", label: "Email", defaultLabel: "Email Address", icon: Mail },
      { type: "phone", label: "Phone", defaultLabel: "Phone Number", icon: Phone },
      { type: "number", label: "Number", defaultLabel: "Quantity / Budget", icon: Hash },
      { type: "password", label: "Password", defaultLabel: "Access PIN", icon: Lock },
    ],
  },
  {
    title: "MULTI-LINE & RICH",
    items: [
      { type: "textarea", label: "Text Area", defaultLabel: "Project Details", icon: AlignLeft },
      { type: "paragraph", label: "Paragraph", defaultLabel: "Please provide accurate details so our team can respond quickly.", icon: Type },
      { type: "caption", label: "Caption", defaultLabel: "All fields marked * are required.", icon: Type },
    ],
  },
  {
    title: "SELECTION",
    items: [
      {
        type: "dropdown",
        label: "Dropdown",
        defaultLabel: "Select Service",
        options: ["Website Design", "SEO & Marketing", "AI WhatsApp Chatbot", "Custom Software"],
        icon: ChevronDown,
      },
      {
        type: "radio",
        label: "Single Choice",
        defaultLabel: "Preferred Contact Method",
        options: ["WhatsApp", "Phone Call", "Email"],
        icon: CircleDot,
      },
      {
        type: "checkbox",
        label: "Multiple Choice",
        defaultLabel: "Interested Services",
        options: ["Web Development", "Automation", "SEO"],
        icon: CheckSquare,
      },
      {
        type: "date",
        label: "Date Picker",
        defaultLabel: "Preferred Date",
        icon: Calendar,
      },
    ],
  },
];

const CATEGORY_OPTIONS = [
  "LEAD_GENERATION, OTHER",
  "APPOINTMENT_BOOKING",
  "CUSTOMER_SUPPORT",
  "SURVEY, OTHER",
];

export default function FormBuilderModal({ onClose, onCreate }) {
  const [formName, setFormName] = useState("");
  const [description, setDescription] = useState("");
  const [categories, setCategories] = useState(CATEGORY_OPTIONS[0]);
  const [status, setStatus] = useState("PUBLISHED");
  const [fields, setFields] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const addComponent = (comp) => {
    setFields((prev) => [
      ...prev,
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: comp.type,
        label: comp.defaultLabel,
        required: comp.type !== "paragraph" && comp.type !== "caption",
        options: comp.options ? [...comp.options] : [],
      },
    ]);
  };

  const updateField = (id, patch) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };

  const removeField = (id) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
  };

  const moveField = (idx, dir) => {
    setFields((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formName.trim() || submitting) return;
    setSubmitting(true);
    try {
      const ok = await onCreate({
        name: formName.trim(),
        categories,
        status,
        introText: description.trim() || "Hi! Please click below to fill out our form.",
        ctaText: "Submit",
        fields: fields.map(({ type, label, required, options }) => ({
          type,
          label: label.trim() || "Untitled Field",
          required,
          options,
        })),
      });
      if (ok) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.72)",
        backdropFilter: "blur(4px)",
        display: "grid",
        placeItems: "center",
        padding: 20,
        zIndex: 70,
      }}
    >
      <div
        style={{
          width: "min(1180px, 96vw)",
          height: "min(740px, 92vh)",
          background: "#0d1417",
          border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: 14,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          boxShadow: "0 24px 64px rgba(0,0,0,0.65)",
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            padding: "14px 20px",
            borderBottom: "1px solid rgba(255,255,255,0.08)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            background: "#11191d",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 9,
                background: "#00a878",
                color: "#05221a",
                display: "grid",
                placeItems: "center",
              }}
            >
              <FileSpreadsheet size={18} />
            </div>
            <span style={{ fontWeight: 700, fontSize: 15.5, color: "#e9edef" }}>
              Add WhatsApp Form
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: "50%",
              border: "1px solid rgba(255,255,255,0.08)",
              background: "#182227",
              color: "#8696a0",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* 3-Pane Builder Body */}
        <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
          {/* Left Pane: Component Palette */}
          <aside
            style={{
              width: 225,
              borderRight: "1px solid rgba(255,255,255,0.08)",
              background: "#0b1114",
              padding: "14px 12px",
              overflowY: "auto",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: 1,
                color: "#00a878",
              }}
            >
              COMPONENTS
            </div>
            <div style={{ fontSize: 11.5, color: "#8696a0", marginTop: 3, marginBottom: 14 }}>
              Click to add a field
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {COMPONENT_GROUPS.map((group) => (
                <div key={group.title} style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      letterSpacing: 0.7,
                      color: "#667781",
                    }}
                  >
                    {group.title}
                  </div>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => addComponent(item)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: 8,
                          border: "1px solid rgba(255,255,255,0.08)",
                          background: "#0d1417",
                          color: "#e9edef",
                          fontSize: 12.5,
                          cursor: "pointer",
                          textAlign: "left",
                        }}
                      >
                        <Icon size={14} color="#00a878" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </aside>

          {/* Center Pane: Form Canvas */}
          <form
            onSubmit={handleSubmit}
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              padding: 18,
              gap: 14,
              overflowY: "auto",
              background: "#0d1417",
              minWidth: 0,
            }}
          >
            {/* Form Name & Description Box */}
            <div
              style={{
                background: "#11191d",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 10,
                padding: 14,
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <input
                required
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="Form Name"
                style={canvasInputStyle}
              />
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description (optional)"
                style={canvasInputStyle}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 150px", gap: 10 }}>
                <select
                  value={categories}
                  onChange={(e) => setCategories(e.target.value)}
                  style={canvasInputStyle}
                >
                  {CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  style={canvasInputStyle}
                >
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="DRAFT">DRAFT</option>
                </select>
              </div>
            </div>

            {/* Canvas Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: "#cfd8dc" }}>Form Canvas</span>
              <span
                style={{
                  fontSize: 11.5,
                  fontWeight: 600,
                  color: "#00a878",
                  background: "rgba(0,168,120,0.12)",
                  border: "1px solid rgba(0,168,120,0.35)",
                  padding: "2px 9px",
                  borderRadius: 6,
                }}
              >
                {fields.length} {fields.length === 1 ? "field" : "fields"}
              </span>
            </div>

            {/* Canvas Drop/Field Area */}
            <div
              style={{
                flex: 1,
                minHeight: 220,
                background: "rgba(0, 77, 56, 0.22)",
                border: "1px solid rgba(0,168,120,0.22)",
                borderRadius: 12,
                padding: 14,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                overflowY: "auto",
              }}
            >
              {fields.length === 0 ? (
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                    color: "#8696a0",
                    fontSize: 13,
                  }}
                >
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: "rgba(0,168,120,0.16)",
                      color: "#00a878",
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    <Plus size={18} />
                  </div>
                  <span>Click a component on the left to add fields</span>
                </div>
              ) : (
                fields.map((field, idx) => (
                  <div
                    key={field.id}
                    style={{
                      background: "#11191d",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 10,
                      padding: 12,
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          textTransform: "uppercase",
                          background: "rgba(0,168,120,0.16)",
                          color: "#00a878",
                          padding: "2px 7px",
                          borderRadius: 4,
                        }}
                      >
                        {field.type}
                      </span>
                      <input
                        value={field.label}
                        onChange={(e) => updateField(field.id, { label: e.target.value })}
                        placeholder="Field label"
                        style={{
                          flex: 1,
                          background: "#0d1417",
                          border: "1px solid rgba(255,255,255,0.08)",
                          borderRadius: 6,
                          padding: "5px 9px",
                          color: "#e9edef",
                          fontSize: 13,
                          outline: "none",
                        }}
                      />
                      {field.type !== "paragraph" && field.type !== "caption" && (
                        <label
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                            fontSize: 11.5,
                            color: "#8696a0",
                            cursor: "pointer",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={field.required}
                            onChange={(e) =>
                              updateField(field.id, { required: e.target.checked })
                            }
                          />
                          Required
                        </label>
                      )}
                      <button
                        type="button"
                        onClick={() => moveField(idx, -1)}
                        style={miniIconBtnStyle}
                        title="Move up"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveField(idx, 1)}
                        style={miniIconBtnStyle}
                        title="Move down"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeField(field.id)}
                        style={{ ...miniIconBtnStyle, color: "#f87171" }}
                        title="Remove"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>

                    {(field.type === "dropdown" ||
                      field.type === "radio" ||
                      field.type === "checkbox") && (
                      <input
                        value={(field.options || []).join(", ")}
                        onChange={(e) =>
                          updateField(field.id, {
                            options: e.target.value.split(",").map((s) => s.trim()),
                          })
                        }
                        placeholder="Comma-separated options (e.g. Option A, Option B)"
                        style={{
                          background: "#0d1417",
                          border: "1px solid rgba(255,255,255,0.08)",
                          borderRadius: 6,
                          padding: "5px 9px",
                          color: "#8696a0",
                          fontSize: 12,
                          outline: "none",
                        }}
                      />
                    )}
                  </div>
                ))
              )}
            </div>

            {/* Bottom Create Form Button */}
            <button
              type="submit"
              disabled={!formName.trim() || submitting}
              style={{
                padding: "11px 16px",
                borderRadius: 9,
                border: "none",
                background: formName.trim() ? "#00a878" : "#1f2b30",
                color: formName.trim() ? "#05221a" : "#8696a0",
                fontWeight: 700,
                fontSize: 13.5,
                cursor: formName.trim() ? "pointer" : "default",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
              }}
            >
              <Plus size={16} />
              <span>{submitting ? "Creating..." : "Create Form"}</span>
            </button>
          </form>

          {/* Right Pane: Live Phone Preview */}
          <aside
            style={{
              width: 280,
              borderLeft: "1px solid rgba(255,255,255,0.08)",
              background: "#0b1114",
              padding: 16,
              display: "flex",
              flexDirection: "column",
              gap: 12,
              flexShrink: 0,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#cfd8dc" }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#00a878" }} />
              <span style={{ fontWeight: 600 }}>Live Preview</span>
            </div>

            {/* Phone Mockup */}
            <div
              style={{
                borderRadius: 22,
                border: "3px solid #1e293b",
                background: "#e5ddd5",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                boxShadow: "0 12px 32px rgba(0,0,0,0.5)",
                maxHeight: 540,
              }}
            >
              {/* Status Bar + WhatsApp Business Header */}
              <div
                style={{
                  background: "#075e54",
                  color: "#fff",
                  padding: "8px 12px",
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <div
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: "50%",
                    background: "#00a878",
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 700,
                    fontSize: 11,
                  }}
                >
                  M
                </div>
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 700 }}>MOSTECH Business</div>
                  <div style={{ fontSize: 9.5, color: "#a7f3d0" }}>● Online</div>
                </div>
              </div>

              {/* Chat Bubble Prompt */}
              <div style={{ padding: 10 }}>
                <div
                  style={{
                    background: "#fff",
                    color: "#111b21",
                    borderRadius: 8,
                    padding: "8px 10px",
                    fontSize: 10.5,
                    boxShadow: "0 1px 2px rgba(0,0,0,0.12)",
                  }}
                >
                  <div>Hi! Please click below to fill out our form.</div>
                  <div
                    style={{
                      marginTop: 6,
                      paddingTop: 5,
                      borderTop: "1px solid #e5e7eb",
                      textAlign: "center",
                      color: "#008069",
                      fontWeight: 700,
                      fontSize: 10.5,
                    }}
                  >
                    Preview Flow
                  </div>
                </div>
              </div>

              {/* Flow Bottom Sheet */}
              <div
                style={{
                  background: "#fff",
                  color: "#111b21",
                  borderTopLeftRadius: 14,
                  borderTopRightRadius: 14,
                  padding: "12px 12px 14px",
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  flex: 1,
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13 }}>
                  {formName.trim() || "Form"}
                </div>
                {description.trim() && (
                  <div style={{ fontSize: 10.5, color: "#667781" }}>{description}</div>
                )}

                {fields.length === 0 ? (
                  <div
                    style={{
                      padding: "22px 8px",
                      textAlign: "center",
                      color: "#94a3b8",
                      fontSize: 10.5,
                    }}
                  >
                    Add fields to preview
                  </div>
                ) : (
                  fields.map((f) => (
                    <div key={f.id} style={{ fontSize: 10.5 }}>
                      {f.type === "paragraph" || f.type === "caption" ? (
                        <div
                          style={{
                            color: f.type === "caption" ? "#8696a0" : "#cfd8dc",
                            fontSize: f.type === "caption" ? 9.5 : 10.5,
                          }}
                        >
                          {f.label}
                        </div>
                      ) : (
                        <>
                          <div style={{ fontWeight: 600, marginBottom: 3, color: "#cfd8dc" }}>
                            {f.label}
                            {f.required && <span style={{ color: "#ef4444" }}> *</span>}
                          </div>
                          {f.type === "radio" || f.type === "checkbox" ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                              {(f.options || []).filter(Boolean).map((opt, i) => (
                                <div key={i} style={{ display: "flex", alignItems: "center", gap: 5, color: "#b0bec5" }}>
                                  <span>{f.type === "radio" ? "○" : "☐"}</span>
                                  <span>{opt}</span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div
                              style={{
                                border: "1px solid #cbd5e1",
                                borderRadius: 6,
                                padding: "5px 8px",
                                color: "#94a3b8",
                                background: "#f8fafc",
                              }}
                            >
                              {f.type === "dropdown"
                                ? (f.options?.[0] || "Select...")
                                : f.type === "textarea"
                                  ? "Enter details..."
                                  : `Enter ${f.label.toLowerCase()}...`}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ))
                )}

                {fields.length > 0 && (
                  <div
                    style={{
                      marginTop: 4,
                      background: "#00a878",
                      color: "#fff",
                      textAlign: "center",
                      padding: "6px 8px",
                      borderRadius: 99,
                      fontWeight: 700,
                      fontSize: 11,
                    }}
                  >
                    Submit
                  </div>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

const canvasInputStyle = {
  width: "100%",
  background: "#0d1417",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 8,
  padding: "9px 12px",
  color: "#e9edef",
  fontSize: 13,
  outline: "none",
};

const miniIconBtnStyle = {
  background: "transparent",
  border: "none",
  color: "#8696a0",
  cursor: "pointer",
  padding: 2,
  display: "grid",
  placeItems: "center",
};
