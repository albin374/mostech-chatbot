import { useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Info,
  Layers,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Send,
  ShoppingBag,
  Trash2,
  UploadCloud,
  Video,
} from "lucide-react";

const STANDARD_STEPS = [
  { id: 1, key: "basic", label: "Basic Info" },
  { id: 2, key: "header", label: "Header" },
  { id: 3, key: "body", label: "Body" },
  { id: 4, key: "buttons", label: "Buttons" },
  { id: 5, key: "variables", label: "Variables" },
  { id: 6, key: "review", label: "Review & Submit" },
];

const CAROUSEL_STEPS = [
  { id: 1, key: "basic", label: "Basic Info" },
  { id: 2, key: "body", label: "Body" },
  { id: 3, key: "cards", label: "Carousel Cards" },
  { id: 4, key: "variables", label: "Variables" },
  { id: 5, key: "review", label: "Review & Submit" },
];

const TEMPLATE_TYPES = [
  {
    id: "standard",
    title: "Standard",
    desc: "Text, media, buttons",
    icon: FileText,
    color: "#3b82f6",
  },
  {
    id: "carousel",
    title: "Carousel",
    desc: "Multiple image cards",
    icon: Layers,
    color: "#a855f7",
  },
  {
    id: "catalog",
    title: "Catalog",
    desc: "Product catalog message",
    icon: ShoppingBag,
    color: "#00a878",
  },
];

const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "en_US", label: "English (US)" },
  { code: "ar", label: "Arabic" },
  { code: "hi", label: "Hindi" },
  { code: "ml", label: "Malayalam" },
];

const CATEGORIES = [
  { id: "UTILITY", label: "Utility" },
  { id: "MARKETING", label: "Marketing" },
  { id: "AUTHENTICATION", label: "Authentication" },
];

export default function CreateMetaTemplate({
  templates = [],
  conversations = [],
  onSubmitTemplate,
  onSyncTemplates,
  onSendTemplate,
  onDeleteTemplate,
}) {
  const [step, setStep] = useState(1);
  const [showPreview, setShowPreview] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [sendTargetTpl, setSendTargetTpl] = useState(null);
  const [sendPhone, setSendPhone] = useState("");
  const [sendName, setSendName] = useState("");
  const [sending, setSending] = useState(false);

  // Wizard fields
  const [templateType, setTemplateType] = useState("standard");
  const [name, setName] = useState("");
  const [language, setLanguage] = useState("en");
  const [category, setCategory] = useState("UTILITY");
  const [headerType, setHeaderType] = useState("NONE");
  const [headerValue, setHeaderValue] = useState("");
  const [headerPreviewUrl, setHeaderPreviewUrl] = useState("");
  const fileInputRef = useRef(null);
  const [bodyText, setBodyText] = useState("");
  const [footerText, setFooterText] = useState("MOSTECH UAE • https://mostech.ae");
  const [buttons, setButtons] = useState([]);
  const [buttonMode, setButtonMode] = useState("NONE"); // "NONE" | "QUICK_REPLY" | "CTA"
  const [draftBtnText, setDraftBtnText] = useState("");
  const [draftBtnTargetId, setDraftBtnTargetId] = useState("");
  const [draftCtaType, setDraftCtaType] = useState("URL");
  const [draftCtaValue, setDraftCtaValue] = useState("https://mostech.ae/");
  const [cards, setCards] = useState([
    {
      id: "card_1",
      imageUrl: "",
      imageName: "",
      body: "",
      buttons: [{ type: "URL", text: "Discover More", value: "https://mostech.ae/" }],
    },
    {
      id: "card_2",
      imageUrl: "",
      imageName: "",
      body: "",
      buttons: [{ type: "URL", text: "Discover More", value: "https://mostech.ae/" }],
    },
  ]);
  const [variables, setVariables] = useState({});

  const activeSteps = templateType === "carousel" ? CAROUSEL_STEPS : STANDARD_STEPS;
  const currentStepKey = activeSteps[step - 1]?.key || "basic";
  const maxStep = activeSteps.length;

  const detectedVars = useMemo(() => {
    const matches = String(bodyText).match(/\{\{\d+\}\}/g) || [];
    return [...new Set(matches)].sort(
      (a, b) => Number(a.replace(/\D/g, "")) - Number(b.replace(/\D/g, ""))
    );
  }, [bodyText]);

  const previewBody = useMemo(() => {
    if (!bodyText.trim()) return "Your message will appear here...";
    let out = bodyText;
    for (const v of detectedVars) {
      out = out.split(v).join(variables[v] || v);
    }
    return out;
  }, [bodyText, detectedVars, variables]);

  const handleNameChange = (val) => {
    const sanitized = val.toLowerCase().replace(/\s+/g, "_").replace(/[^a-z0-9_]/g, "");
    setName(sanitized);
  };

  const addVariable = () => {
    const nextNum = detectedVars.length + 1;
    setBodyText((prev) => `${prev}${prev.endsWith(" ") || !prev ? "" : " "}{{${nextNum}}}`);
  };

  const addButton = (type) => {
    if (buttons.length >= 3) return;
    setButtons((prev) => [
      ...prev,
      {
        type,
        text:
          type === "URL"
            ? "Visit Website"
            : type === "PHONE_NUMBER"
              ? "Call Us"
              : "Get Started",
        value:
          type === "URL"
            ? "https://mostech.ae/"
            : type === "PHONE_NUMBER"
              ? "+971582050715"
              : "",
      },
    ]);
  };

  const handleSubmit = async () => {
    if (!name.trim() || !bodyText.trim() || submitting) return;
    setSubmitting(true);
    try {
      const ok = await onSubmitTemplate({
        name: name.trim(),
        templateType,
        language,
        category,
        headerType,
        headerValue,
        bodyText,
        footerText,
        buttons,
        cards: templateType === "carousel" ? cards : [],
        variables,
      });
      if (ok) {
        setStep(1);
        setName("");
      }
    } finally {
      setSubmitting(false);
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
          <FileText size={20} />
        </div>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, color: "#e9edef" }}>
            Create Meta Template
          </div>
          <div style={{ fontSize: 13, color: "#8696a0", marginTop: 2 }}>
            Build and submit WhatsApp message templates for your campaigns
          </div>
        </div>
      </div>

      {/* Main Wizard + Live Phone Preview Row */}
      <div style={{ display: "flex", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
        {/* Left Wizard Card */}
        <div
          style={{
            flex: 1,
            minWidth: 460,
            background: "#11191d",
            border: "1px solid var(--border-subtle)",
            borderRadius: 14,
            padding: 20,
            display: "flex",
            flexDirection: "column",
            gap: 20,
          }}
        >
          {/* 6-Step Stepper */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 6,
              paddingBottom: 14,
              borderBottom: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            {activeSteps.map((s) => {
              const isCurrent = step === s.id;
              const isDone = step > s.id;
              return (
                <div
                  key={s.id}
                  onClick={() => setStep(s.id)}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 6,
                    cursor: "pointer",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "50%",
                      background: isCurrent
                        ? "#00a878"
                        : isDone
                          ? "rgba(0,168,120,0.22)"
                          : "#11191d",
                      color: isCurrent ? "#05221a" : isDone ? "#00a878" : "#8696a0",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 12,
                      fontWeight: 700,
                      border: isCurrent ? "none" : "1px solid rgba(255,255,255,0.08)",
                    }}
                  >
                    {isDone ? <Check size={14} /> : s.id}
                  </div>
                  <span
                    style={{
                      fontSize: 11.5,
                      fontWeight: isCurrent ? 600 : 400,
                      color: isCurrent ? "#e9edef" : "#8696a0",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Step: Basic Info */}
          {currentStepKey === "basic" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <div style={sectionLabelStyle}>Template Type</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                  {TEMPLATE_TYPES.map((t) => {
                    const Icon = t.icon;
                    const active = templateType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTemplateType(t.id)}
                        style={{
                          background: active ? "rgba(59,130,246,0.08)" : "#0d1417",
                          border: active
                            ? "1.5px solid #3b82f6"
                            : "1px solid rgba(255,255,255,0.08)",
                          borderRadius: 10,
                          padding: 14,
                          textAlign: "left",
                          cursor: "pointer",
                          display: "flex",
                          flexDirection: "column",
                          gap: 8,
                        }}
                      >
                        <div
                          style={{
                            width: 30,
                            height: 30,
                            borderRadius: 8,
                            background: `${t.color}22`,
                            color: t.color,
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          <Icon size={16} />
                        </div>
                        <div style={{ fontWeight: 600, fontSize: 13.5, color: "#e9edef" }}>
                          {t.title}
                        </div>
                        <div style={{ fontSize: 11.5, color: "#8696a0" }}>{t.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div style={sectionLabelStyle}>Template Name</div>
                <input
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. order_confirmation"
                  style={inputStyle}
                />
                <div style={{ fontSize: 11, color: "#8696a0", marginTop: 5 }}>
                  Only letters, numbers and underscores allowed
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <div style={sectionLabelStyle}>Language</div>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    style={inputStyle}
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <div style={sectionLabelStyle}>Category</div>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    style={inputStyle}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div
                style={{
                  background: "rgba(30, 58, 138, 0.22)",
                  border: "1px solid rgba(59, 130, 246, 0.3)",
                  borderRadius: 10,
                  padding: 14,
                  fontSize: 12,
                  color: "#93c5fd",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, marginBottom: 6 }}>
                  <Info size={14} /> Template Name Guidelines
                </div>
                <ul style={{ paddingLeft: 18, display: "flex", flexDirection: "column", gap: 3 }}>
                  <li>Use lowercase letters only</li>
                  <li>Use underscores instead of spaces (e.g. order_update)</li>
                  <li>Maximum 512 characters allowed</li>
                </ul>
              </div>
            </div>
          )}

          {/* Step: Header */}
          {currentStepKey === "header" && (() => {
            const isMedia = ["IMAGE", "VIDEO", "DOCUMENT"].includes(headerType);
            const mediaMeta = {
              IMAGE: {
                accept: ".jpg,.jpeg,.png,image/jpeg,image/png",
                hint: "Allowed formats: .jpg, .jpeg, .png · Max 5MB",
                btn: "Upload image",
              },
              VIDEO: {
                accept: ".mp4,video/mp4",
                hint: "Allowed formats: .mp4 · Max 16MB",
                btn: "Upload video",
              },
              DOCUMENT: {
                accept: ".pdf,application/pdf",
                hint: "Allowed formats: .pdf · Max 100MB",
                btn: "Upload document",
              },
            }[headerType] || {};

            return (
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div>
                  <div style={sectionLabelStyle}>Header Format</div>
                  <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                    {[
                      { id: "NONE", label: "None", active: headerType === "NONE" },
                      { id: "TEXT", label: "Text", active: headerType === "TEXT" },
                      { id: "IMAGE", label: "Media", active: isMedia },
                    ].map((opt) => (
                      <RadioOption
                        key={opt.id}
                        active={opt.active}
                        label={opt.label}
                        onClick={() => setHeaderType(opt.id)}
                      />
                    ))}
                  </div>
                </div>

                {headerType === "TEXT" && (
                  <div>
                    <div style={sectionLabelStyle}>Header Text (max 60 chars)</div>
                    <input
                      maxLength={60}
                      value={headerValue}
                      onChange={(e) => setHeaderValue(e.target.value)}
                      placeholder="e.g. Welcome to MOSTECH"
                      style={inputStyle}
                    />
                  </div>
                )}

                {isMedia && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                    <div>
                      <div style={sectionLabelStyle}>Media Type</div>
                      <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
                        <RadioOption
                          active={headerType === "IMAGE"}
                          label="Image"
                          icon={<ImageIcon size={14} />}
                          onClick={() => setHeaderType("IMAGE")}
                        />
                        <RadioOption
                          active={headerType === "VIDEO"}
                          label="Video"
                          icon={<Video size={14} />}
                          onClick={() => setHeaderType("VIDEO")}
                        />
                        <RadioOption
                          active={headerType === "DOCUMENT"}
                          label="Document"
                          icon={<FileText size={14} />}
                          onClick={() => setHeaderType("DOCUMENT")}
                        />
                      </div>
                    </div>

                    <div style={{ fontSize: 12, color: "#8696a0" }}>{mediaMeta.hint}</div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={mediaMeta.accept}
                        style={{ display: "none" }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setHeaderPreviewUrl(URL.createObjectURL(file));
                          if (headerType === "IMAGE") {
                            const reader = new FileReader();
                            reader.onload = async () => {
                              try {
                                const resp = await fetch("/api/upload-media", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    filename: file.name,
                                    dataUrl: reader.result,
                                  }),
                                });
                                if (resp.ok) {
                                  const { url } = await resp.json();
                                  setHeaderValue(url);
                                  return;
                                }
                              } catch {
                                // fallback below
                              }
                              setHeaderValue(file.name);
                            };
                            reader.readAsDataURL(file);
                          } else {
                            setHeaderValue(file.name);
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "8px 14px",
                          borderRadius: 8,
                          border: "1px solid rgba(0,168,120,0.45)",
                          background: "rgba(0,168,120,0.1)",
                          color: "#00a878",
                          fontSize: 12.5,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        <UploadCloud size={15} />
                        <span>{mediaMeta.btn}</span>
                      </button>
                      {headerValue && (
                        <span style={{ fontSize: 12, color: "#cfd8dc" }}>{headerValue}</span>
                      )}
                    </div>
                  </div>
                )}

                <div
                  style={{
                    background: "rgba(30, 58, 138, 0.22)",
                    border: "1px solid rgba(59, 130, 246, 0.3)",
                    borderRadius: 10,
                    padding: 14,
                    fontSize: 12,
                    color: "#93c5fd",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, marginBottom: 6 }}>
                    <Info size={14} /> Header Guidelines
                  </div>
                  <ul style={{ paddingLeft: 18, display: "flex", flexDirection: "column", gap: 3 }}>
                    <li>Text header maximum 60 characters</li>
                    <li>Images should be clear and high quality</li>
                    <li>Videos maximum 16MB · MP4 format only</li>
                    <li>PDF documents are supported</li>
                  </ul>
                </div>
              </div>
            );
          })()}

          {/* Step: Body */}
          {currentStepKey === "body" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={sectionLabelStyle}>Message Body *</div>
                <button
                  type="button"
                  onClick={addVariable}
                  style={{
                    background: "rgba(0,168,120,0.16)",
                    color: "#00a878",
                    border: "none",
                    borderRadius: 6,
                    padding: "4px 10px",
                    fontSize: 11.5,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  + Add Variable
                </button>
              </div>
              <textarea
                rows={5}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                placeholder="Write your template message... Use {{1}}, {{2}} for dynamic variables."
                style={{ ...inputStyle, resize: "vertical" }}
              />
              <div>
                <div style={sectionLabelStyle}>Footer (optional, max 60 chars)</div>
                <input
                  maxLength={60}
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  placeholder="e.g. Reply STOP to unsubscribe"
                  style={inputStyle}
                />
              </div>
            </div>
          )}

          {/* Step: Carousel Cards */}
          {currentStepKey === "cards" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ ...sectionLabelStyle, marginBottom: 0 }}>
                  Carousel Cards ({cards.length}/10)
                </div>
                {cards.length < 10 && (
                  <button
                    type="button"
                    onClick={() =>
                      setCards((prev) => [
                        ...prev,
                        {
                          id: `card_${Date.now()}`,
                          imageUrl: "",
                          imageName: "",
                          body: "",
                          buttons: [{ type: "URL", text: "Discover More", value: "https://mostech.ae/" }],
                        },
                      ])
                    }
                    style={addBtnStyle}
                  >
                    <Plus size={13} /> Add Card
                  </button>
                )}
              </div>

              {cards.map((card, cIdx) => (
                <div
                  key={card.id}
                  style={{
                    background: "#0d1417",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: 10,
                    padding: 14,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ fontSize: 13.5, color: "#e9edef" }}>Card {cIdx + 1}</strong>
                    {cards.length > 2 && (
                      <button
                        type="button"
                        onClick={() => setCards((prev) => prev.filter((_, i) => i !== cIdx))}
                        style={{ background: "transparent", border: "none", color: "#8696a0", cursor: "pointer" }}
                        title="Remove card"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  {/* Card Image * */}
                  <div>
                    <div style={{ fontSize: 12, color: "#cfd8dc", marginBottom: 6 }}>
                      Card Image <span style={{ color: "#f87171" }}>*</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <label
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 7,
                          padding: "7px 12px",
                          borderRadius: 8,
                          border: "1px solid rgba(0,168,120,0.45)",
                          background: "rgba(0,168,120,0.1)",
                          color: "#00a878",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        <UploadCloud size={14} />
                        <span>Upload Image</span>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                          style={{ display: "none" }}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = async () => {
                              const resp = await fetch("/api/upload-media", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  filename: file.name,
                                  dataUrl: reader.result,
                                }),
                              });
                              if (resp.ok) {
                                const { url } = await resp.json();
                                setCards((prev) =>
                                  prev.map((item, i) =>
                                    i === cIdx ? { ...item, imageUrl: url, imageName: file.name } : item
                                  )
                                );
                              }
                            };
                            reader.readAsDataURL(file);
                          }}
                        />
                      </label>
                      {card.imageUrl && (
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <img
                            src={card.imageUrl}
                            alt={`Card ${cIdx + 1}`}
                            style={{ width: 42, height: 28, objectFit: "cover", borderRadius: 4 }}
                          />
                          <span style={{ fontSize: 11.5, color: "#8696a0" }}>{card.imageName}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Body Text * */}
                  <div>
                    <div style={{ fontSize: 12, color: "#cfd8dc", marginBottom: 6 }}>
                      Card Body Text <span style={{ color: "#f87171" }}>*</span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={160}
                      value={card.body}
                      onChange={(e) =>
                        setCards((prev) =>
                          prev.map((item, i) => (i === cIdx ? { ...item, body: e.target.value } : item))
                        )
                      }
                      placeholder="Describe this card..."
                      style={{ ...inputStyle, resize: "vertical" }}
                    />
                    <div style={{ fontSize: 11, color: "#8696a0", marginTop: 4 }}>
                      {card.body.length}/160
                    </div>
                  </div>

                  {/* Card Buttons (Max 2) */}
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                      <div style={{ fontSize: 12, color: "#cfd8dc" }}>
                        Buttons <span style={{ color: "#667781" }}>(Max 2)</span>
                      </div>
                      {card.buttons.length < 2 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCards((prev) =>
                              prev.map((item, i) =>
                                i === cIdx
                                  ? {
                                      ...item,
                                      buttons: [
                                        ...item.buttons,
                                        { type: "QUICK_REPLY", text: "", value: "" },
                                      ],
                                    }
                                  : item
                              )
                            )
                          }
                          style={{
                            background: "transparent",
                            border: "none",
                            color: "#00a878",
                            fontSize: 12,
                            fontWeight: 600,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <Plus size={13} /> Add Button
                        </button>
                      )}
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      {card.buttons.map((b, bIdx) => (
                        <div key={bIdx} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                          <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
                            {[
                              { id: "QUICK_REPLY", label: "Quick Reply" },
                              { id: "URL", label: "URL" },
                              { id: "PHONE_NUMBER", label: "Phone" },
                            ].map((opt) => (
                              <RadioOption
                                key={opt.id}
                                active={b.type === opt.id}
                                label={opt.label}
                                onClick={() =>
                                  setCards((prev) =>
                                    prev.map((item, i) =>
                                      i === cIdx
                                        ? {
                                            ...item,
                                            buttons: item.buttons.map((btn, j) =>
                                              j === bIdx
                                                ? {
                                                    ...btn,
                                                    type: opt.id,
                                                    value:
                                                      opt.id === "URL"
                                                        ? btn.value || "https://mostech.ae/"
                                                        : opt.id === "PHONE_NUMBER"
                                                          ? btn.value || "+971582050715"
                                                          : "",
                                                  }
                                                : btn
                                            ),
                                          }
                                        : item
                                    )
                                  )
                                }
                              />
                            ))}
                            {card.buttons.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setCards((prev) =>
                                    prev.map((item, i) =>
                                      i === cIdx
                                        ? { ...item, buttons: item.buttons.filter((_, j) => j !== bIdx) }
                                        : item
                                    )
                                  )
                                }
                                style={{
                                  marginLeft: "auto",
                                  background: "transparent",
                                  border: "none",
                                  color: "#f87171",
                                  cursor: "pointer",
                                }}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>

                          <div style={{ display: "grid", gridTemplateColumns: b.type === "QUICK_REPLY" ? "1fr" : "1fr 1fr", gap: 8 }}>
                            <div>
                              <input
                                maxLength={20}
                                value={b.text}
                                onChange={(e) =>
                                  setCards((prev) =>
                                    prev.map((item, i) =>
                                      i === cIdx
                                        ? {
                                            ...item,
                                            buttons: item.buttons.map((btn, j) =>
                                              j === bIdx ? { ...btn, text: e.target.value } : btn
                                            ),
                                          }
                                        : item
                                    )
                                  )
                                }
                                placeholder="Button text..."
                                style={inputStyle}
                              />
                              <div style={{ fontSize: 11, color: "#8696a0", marginTop: 3 }}>
                                {b.text.length}/20
                              </div>
                            </div>
                            {b.type !== "QUICK_REPLY" && (
                              <input
                                value={b.value}
                                onChange={(e) =>
                                  setCards((prev) =>
                                    prev.map((item, i) =>
                                      i === cIdx
                                        ? {
                                            ...item,
                                            buttons: item.buttons.map((btn, j) =>
                                              j === bIdx ? { ...btn, value: e.target.value } : btn
                                            ),
                                          }
                                        : item
                                    )
                                  )
                                }
                                placeholder={b.type === "URL" ? "https://mostech.ae/" : "+971..."}
                                style={{ ...inputStyle, alignSelf: "start" }}
                              />
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}

              <div
                style={{
                  background: "rgba(30, 58, 138, 0.22)",
                  border: "1px solid rgba(59, 130, 246, 0.3)",
                  borderRadius: 10,
                  padding: 14,
                  fontSize: 12,
                  color: "#93c5fd",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, marginBottom: 6 }}>
                  <Info size={14} /> Carousel Guidelines
                </div>
                <ul style={{ paddingLeft: 18, display: "flex", flexDirection: "column", gap: 3 }}>
                  <li>Minimum 2 cards, maximum 10</li>
                  <li>Each card needs a JPEG/PNG image (max 5MB)</li>
                  <li>Card body max 160 characters</li>
                  <li>Use {"{{1}}"}, {"{{2}}"} for dynamic variables</li>
                  <li>All cards must have the same button types</li>
                </ul>
              </div>
            </div>
          )}

          {/* Step: Buttons (Standard) */}
          {currentStepKey === "buttons" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div>
                <div style={sectionLabelStyle}>Button Type</div>
                <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
                  <RadioOption
                    active={buttonMode === "NONE"}
                    label="None"
                    onClick={() => {
                      setButtonMode("NONE");
                      setButtons([]);
                    }}
                  />
                  <RadioOption
                    active={buttonMode === "QUICK_REPLY"}
                    label="Quick Reply"
                    onClick={() => {
                      setButtonMode("QUICK_REPLY");
                      setButtons((prev) => prev.filter((b) => b.type === "QUICK_REPLY").slice(0, 3));
                    }}
                  />
                  <RadioOption
                    active={buttonMode === "CTA"}
                    label="Call to Action"
                    onClick={() => {
                      setButtonMode("CTA");
                      setButtons((prev) => prev.filter((b) => b.type !== "QUICK_REPLY").slice(0, 2));
                    }}
                  />
                </div>
              </div>

              {buttonMode === "QUICK_REPLY" && (
                <div>
                  <div style={sectionLabelStyle}>
                    Quick Reply Buttons <span style={{ color: "#667781", fontWeight: 400 }}>(Max 3)</span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      background: "#0d1417",
                      border: "1px solid rgba(0,168,120,0.4)",
                      borderRadius: 8,
                      padding: "5px 6px 5px 12px",
                    }}
                  >
                    <input
                      maxLength={20}
                      value={draftBtnText}
                      onChange={(e) => setDraftBtnText(e.target.value)}
                      placeholder="Button text..."
                      style={{
                        flex: 1,
                        background: "transparent",
                        border: "none",
                        outline: "none",
                        color: "#e9edef",
                        fontSize: 13,
                      }}
                    />
                    <button
                      type="button"
                      disabled={!draftBtnText.trim() || buttons.length >= 3}
                      onClick={() => {
                        if (!draftBtnText.trim() || buttons.length >= 3) return;
                        const isBuiltin = draftBtnTargetId === "builtin:mostech_services";
                        const attachedTpl = isBuiltin
                          ? null
                          : templates.find((t) => String(t.id) === String(draftBtnTargetId));
                        setButtons((prev) => [
                          ...prev,
                          {
                            type: "QUICK_REPLY",
                            text: draftBtnText.trim(),
                            value: "",
                            targetTemplateId: isBuiltin
                              ? "builtin:mostech_services"
                              : attachedTpl
                                ? attachedTpl.id
                                : null,
                            targetTemplateName: isBuiltin
                              ? "MOSTECH Services Carousel"
                              : attachedTpl
                                ? attachedTpl.name
                                : "",
                            targetTemplateType: isBuiltin
                              ? "carousel"
                              : attachedTpl
                                ? attachedTpl.template_type
                                : "",
                          },
                        ]);
                        setDraftBtnText("");
                        setDraftBtnTargetId("");
                      }}
                      style={{
                        padding: "6px 14px",
                        borderRadius: 6,
                        border: "none",
                        background:
                          draftBtnText.trim() && buttons.length < 3 ? "#00a878" : "#2b3940",
                        color:
                          draftBtnText.trim() && buttons.length < 3 ? "#05221a" : "#8696a0",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor:
                          draftBtnText.trim() && buttons.length < 3 ? "pointer" : "default",
                      }}
                    >
                      Add
                    </button>
                  </div>
                  <div style={{ fontSize: 11, color: "#8696a0", marginTop: 5 }}>
                    {draftBtnText.length}/20
                  </div>
                  <div style={{ marginTop: 10 }}>
                    <div style={{ fontSize: 11.5, color: "#8696a0", marginBottom: 4 }}>
                      On button click, auto-send Template / Carousel (optional)
                    </div>
                    <select
                      value={draftBtnTargetId}
                      onChange={(e) => setDraftBtnTargetId(e.target.value)}
                      style={{
                        width: "100%",
                        background: "#0d1417",
                        border: "1px solid rgba(255,255,255,0.12)",
                        borderRadius: 8,
                        padding: "8px 10px",
                        color: "#e9edef",
                        fontSize: 12.5,
                        outline: "none",
                      }}
                    >
                      <option value="">None (just Quick Reply)</option>
                      <option value="builtin:mostech_services">
                        MOSTECH Services Carousel (Built-in)
                      </option>
                      {templates.map((t) => (
                        <option key={t.id} value={String(t.id)}>
                          {t.name} ({t.template_type === "carousel" ? "Carousel" : "Template"})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {buttonMode === "CTA" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={sectionLabelStyle}>
                    Call to Action Buttons <span style={{ color: "#667781", fontWeight: 400 }}>(Max 2)</span>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "140px 1fr 1fr auto", gap: 8, alignItems: "center" }}>
                    <select
                      value={draftCtaType}
                      onChange={(e) => {
                        const t = e.target.value;
                        setDraftCtaType(t);
                        setDraftCtaValue(t === "URL" ? "https://mostech.ae/" : "+971582050715");
                      }}
                      style={inputStyle}
                    >
                      <option value="URL">Visit Website</option>
                      <option value="PHONE_NUMBER">Call Phone</option>
                    </select>
                    <input
                      maxLength={20}
                      value={draftBtnText}
                      onChange={(e) => setDraftBtnText(e.target.value)}
                      placeholder="Button text (max 20)..."
                      style={inputStyle}
                    />
                    <input
                      value={draftCtaValue}
                      onChange={(e) => setDraftCtaValue(e.target.value)}
                      placeholder={draftCtaType === "URL" ? "https://..." : "+971..."}
                      style={inputStyle}
                    />
                    <button
                      type="button"
                      disabled={!draftBtnText.trim() || buttons.length >= 2}
                      onClick={() => {
                        if (!draftBtnText.trim() || buttons.length >= 2) return;
                        setButtons((prev) => [
                          ...prev,
                          {
                            type: draftCtaType,
                            text: draftBtnText.trim(),
                            value: draftCtaValue.trim(),
                          },
                        ]);
                        setDraftBtnText("");
                      }}
                      style={{
                        padding: "9px 14px",
                        borderRadius: 8,
                        border: "none",
                        background:
                          draftBtnText.trim() && buttons.length < 2 ? "#00a878" : "#2b3940",
                        color:
                          draftBtnText.trim() && buttons.length < 2 ? "#05221a" : "#8696a0",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor:
                          draftBtnText.trim() && buttons.length < 2 ? "pointer" : "default",
                      }}
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}

              {buttons.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {buttons.map((b, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        background: "#0d1417",
                        padding: "8px 12px",
                        borderRadius: 8,
                        border: "1px solid rgba(255,255,255,0.08)",
                        fontSize: 12.5,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <span style={{ fontSize: 10.5, fontWeight: 700, color: "#00a878" }}>{b.type}</span>
                        <span style={{ color: "#e9edef", fontWeight: 600 }}>{b.text}</span>
                        {b.value && <span style={{ color: "#8696a0", fontSize: 11.5 }}>{b.value}</span>}
                        {b.targetTemplateId && (
                          <span
                            style={{
                              fontSize: 11,
                              color: "#93c5fd",
                              background: "rgba(59,130,246,0.15)",
                              padding: "2px 8px",
                              borderRadius: 6,
                            }}
                          >
                            → Sends: {b.targetTemplateName || `#${b.targetTemplateId}`}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setButtons((prev) => prev.filter((_, i) => i !== idx))}
                        style={{ background: "transparent", border: "none", color: "#f87171", cursor: "pointer" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div
                style={{
                  background: "rgba(30, 58, 138, 0.22)",
                  border: "1px solid rgba(59, 130, 246, 0.3)",
                  borderRadius: 10,
                  padding: 14,
                  fontSize: 12,
                  color: "#93c5fd",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, marginBottom: 6 }}>
                  <Info size={14} /> Button Guidelines
                </div>
                <ul style={{ paddingLeft: 18, display: "flex", flexDirection: "column", gap: 3 }}>
                  <li>Maximum 3 quick reply buttons allowed</li>
                  <li>Maximum 2 call-to-action buttons allowed</li>
                  <li>Button text maximum 20 characters</li>
                </ul>
              </div>
            </div>
          )}

          {/* Step: Variables */}
          {currentStepKey === "variables" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={sectionLabelStyle}>Sample Values for Variables</div>
              {detectedVars.length === 0 ? (
                <div style={{ color: "#8696a0", fontSize: 13 }}>
                  No variables (`{"{{1}}"}`) detected in your body text.
                </div>
              ) : (
                detectedVars.map((v) => (
                  <div key={v} style={{ display: "grid", gridTemplateColumns: "80px 1fr", gap: 10, alignItems: "center" }}>
                    <span style={{ fontWeight: 700, color: "#00a878", fontSize: 13 }}>{v}</span>
                    <input
                      value={variables[v] || ""}
                      onChange={(e) =>
                        setVariables((prev) => ({ ...prev, [v]: e.target.value }))
                      }
                      placeholder={`Sample value for ${v}`}
                      style={inputStyle}
                    />
                  </div>
                ))
              )}
            </div>
          )}

          {/* Step: Review & Submit */}
          {currentStepKey === "review" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
              <div style={reviewRowStyle}>
                <span style={{ color: "#8696a0" }}>Name:</span>
                <strong>{name || "(missing — go to Step 1)"}</strong>
              </div>
              <div style={reviewRowStyle}>
                <span style={{ color: "#8696a0" }}>Type / Category / Language:</span>
                <span>
                  {templateType} • {category} • {language}
                </span>
              </div>
              <div style={reviewRowStyle}>
                <span style={{ color: "#8696a0" }}>Header:</span>
                <span>{headerType}{headerValue ? ` (${headerValue})` : ""}</span>
              </div>
              <div style={reviewRowStyle}>
                <span style={{ color: "#8696a0" }}>Body:</span>
                <span style={{ whiteSpace: "pre-wrap" }}>{previewBody}</span>
              </div>
              <div style={reviewRowStyle}>
                <span style={{ color: "#8696a0" }}>Buttons:</span>
                <span>{buttons.length ? buttons.map((b) => b.text).join(", ") : "None"}</span>
              </div>
            </div>
          )}

          {/* Bottom Wizard Footer Controls */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              paddingTop: 14,
              borderTop: "1px solid rgba(255,255,255,0.06)",
            }}
          >
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 4,
                padding: "8px 14px",
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.08)",
                background: "#182227",
                color: step === 1 ? "#526069" : "#cfd8dc",
                fontSize: 13,
                cursor: step === 1 ? "default" : "pointer",
              }}
            >
              <ChevronLeft size={15} /> Back
            </button>

            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <button
                type="button"
                onClick={() => setShowPreview((p) => !p)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 8,
                  border: "1px solid rgba(0,168,120,0.45)",
                  background: "rgba(0,168,120,0.08)",
                  color: "#00a878",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
                <span>{showPreview ? "Hide Preview" : "Show Preview"}</span>
              </button>

              {step < maxStep ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(maxStep, s + 1))}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: "#00a878",
                    color: "#05221a",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Next <ChevronRight size={15} />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!name.trim() || !bodyText.trim() || submitting}
                  onClick={handleSubmit}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "8px 16px",
                    borderRadius: 8,
                    border: "none",
                    background: name.trim() ? "#00a878" : "#1f2b30",
                    color: name.trim() ? "#05221a" : "#8696a0",
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: name.trim() ? "pointer" : "default",
                  }}
                >
                  <Send size={14} />
                  <span>{submitting ? "Submitting..." : "Submit Template"}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Live Phone Preview */}
        {showPreview && (
          <div
            style={{
              width: 290,
              borderRadius: 28,
              border: "4px solid #1e293b",
              background: "#0b141a",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 16px 40px rgba(0,0,0,0.55)",
              flexShrink: 0,
              height: 530,
            }}
          >
            {/* Phone Status + WhatsApp Header */}
            <div
              style={{
                background: "#075e54",
                color: "#fff",
                padding: "10px 14px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    background: "#00a878",
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 700,
                    fontSize: 12,
                  }}
                >
                  B
                </div>
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 700 }}>Business</div>
                  <div style={{ fontSize: 10, color: "#a7f3d0" }}>online</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, opacity: 0.85 }}>
                <Video size={14} />
                <Phone size={13} />
              </div>
            </div>

            {/* Chat Canvas */}
            <div
              className="chat-wallpaper"
              style={{
                flex: 1,
                padding: 12,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                overflowY: "auto",
              }}
            >
              <div style={{ display: "flex", justifyContent: "center" }}>
                <span
                  style={{
                    background: "#182229",
                    color: "#8696a0",
                    fontSize: 10,
                    padding: "3px 10px",
                    borderRadius: 6,
                  }}
                >
                  TODAY
                </span>
              </div>

              <div
                style={{
                  background: "#1f2c34",
                  color: "#e9edef",
                  borderRadius: 10,
                  padding: 10,
                  fontSize: 12,
                  lineHeight: 1.45,
                  maxWidth: "92%",
                }}
              >
                {headerType === "TEXT" && headerValue && (
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>{headerValue}</div>
                )}
                {["IMAGE", "VIDEO", "DOCUMENT"].includes(headerType) && (
                  headerPreviewUrl && headerType === "IMAGE" ? (
                    <img
                      src={headerPreviewUrl}
                      alt="Header preview"
                      style={{
                        width: "100%",
                        maxHeight: 140,
                        objectFit: "cover",
                        borderRadius: 6,
                        marginBottom: 6,
                        display: "block",
                      }}
                    />
                  ) : headerPreviewUrl && headerType === "VIDEO" ? (
                    <video
                      src={headerPreviewUrl}
                      controls
                      style={{
                        width: "100%",
                        maxHeight: 140,
                        borderRadius: 6,
                        marginBottom: 6,
                        display: "block",
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        background: "#0d1417",
                        borderRadius: 6,
                        padding: 14,
                        marginBottom: 6,
                        display: "grid",
                        placeItems: "center",
                        gap: 4,
                        color: "#8696a0",
                        fontSize: 11,
                      }}
                    >
                      <ImageIcon size={18} />
                      <span>{headerValue || `${headerType} HEADER`}</span>
                    </div>
                  )
                )}
                <div style={{ whiteSpace: "pre-wrap" }}>{previewBody}</div>
                {footerText && (
                  <div style={{ fontSize: 10.5, color: "#8696a0", marginTop: 6 }}>{footerText}</div>
                )}
                <div style={{ textAlign: "right", fontSize: 9.5, color: "#8696a0", marginTop: 4 }}>
                  11:15 AM ✓✓
                </div>

                {templateType === "carousel" && (
                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      overflowX: "auto",
                      marginTop: 8,
                      paddingBottom: 4,
                    }}
                  >
                    {cards.map((card, cIdx) => (
                      <div
                        key={card.id}
                        style={{
                          minWidth: 165,
                          maxWidth: 165,
                          background: "#0d1417",
                          borderRadius: 8,
                          overflow: "hidden",
                          border: "1px solid rgba(255,255,255,0.1)",
                          flexShrink: 0,
                        }}
                      >
                        {card.imageUrl ? (
                          <img
                            src={card.imageUrl}
                            alt={`Card ${cIdx + 1}`}
                            style={{ width: "100%", height: 85, objectFit: "cover", display: "block" }}
                          />
                        ) : (
                          <div
                            style={{
                              height: 85,
                              background: "#182227",
                              display: "grid",
                              placeItems: "center",
                              color: "#8696a0",
                              fontSize: 10.5,
                            }}
                          >
                            Card {cIdx + 1} Image
                          </div>
                        )}
                        <div style={{ padding: "7px 8px", fontSize: 11, color: "#cfd8dc", minHeight: 36 }}>
                          {card.body || "Describe this card..."}
                        </div>
                        {card.buttons.map((b, bIdx) => (
                          <div
                            key={bIdx}
                            style={{
                              textAlign: "center",
                              padding: "5px 6px",
                              fontSize: 11,
                              fontWeight: 600,
                              color: "#53bdeb",
                              borderTop: "1px solid rgba(255,255,255,0.08)",
                            }}
                          >
                            {b.text || "Button"}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )}

                {buttons.length > 0 && templateType !== "carousel" && (
                  <div style={{ marginTop: 8, borderTop: "1px solid rgba(255,255,255,0.08)", paddingTop: 6, display: "flex", flexDirection: "column", gap: 4 }}>
                    {buttons.map((b, i) => (
                      <div
                        key={i}
                        style={{
                          textAlign: "center",
                          color: "#53bdeb",
                          fontSize: 11.5,
                          fontWeight: 600,
                          padding: "4px 0",
                        }}
                      >
                        {b.text}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Input Mockup */}
            <div
              style={{
                padding: "8px 10px",
                background: "#111b21",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <div
                style={{
                  flex: 1,
                  background: "#202c33",
                  color: "#8696a0",
                  fontSize: 11,
                  padding: "7px 12px",
                  borderRadius: 99,
                }}
              >
                Type a message
              </div>
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  background: "#00a878",
                  color: "#fff",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Send size={12} />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Saved / Submitted Templates List */}
      <div
        style={{
          background: "#11191d",
          border: "1px solid var(--border-subtle)",
          borderRadius: 12,
          padding: 16,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            marginBottom: templates.length > 0 ? 10 : 0,
            flexWrap: "wrap",
          }}
        >
          <div style={{ fontWeight: 600, fontSize: 14 }}>
            Created Templates ({templates.length})
          </div>
          {onSyncTemplates && (
            <button
              type="button"
              disabled={syncing}
              onClick={async () => {
                setSyncing(true);
                try {
                  await onSyncTemplates();
                } finally {
                  setSyncing(false);
                }
              }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 12px",
                borderRadius: 8,
                border: "1px solid rgba(0,168,120,0.45)",
                background: "rgba(0,168,120,0.12)",
                color: "#00a878",
                fontSize: 12,
                fontWeight: 600,
                cursor: syncing ? "wait" : "pointer",
              }}
            >
              <RefreshCw size={13} />
              <span>{syncing ? "Syncing..." : "Sync from Meta"}</span>
            </button>
          )}
        </div>
        {templates.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 10 }}>
            {templates.map((t) => (
              <div
                key={t.id}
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
                  <strong style={{ fontSize: 13 }}>{t.name}</strong>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "2px 6px",
                      borderRadius: 4,
                      background: "rgba(0,168,120,0.16)",
                      color: "#00a878",
                    }}
                  >
                    {t.status}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: "#8696a0" }}>
                  {t.category} • {t.language}
                </div>
                <div style={{ fontSize: 12, color: "#cfd8dc", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {t.body_text}
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 6 }}>
                  <button
                    type="button"
                    onClick={() => {
                      setSendTargetTpl(t);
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
                      gap: 5,
                      padding: "6px 10px",
                      borderRadius: 6,
                      border: "none",
                      background: "#00a878",
                      color: "#05221a",
                      fontWeight: 700,
                      fontSize: 12,
                      cursor: "pointer",
                    }}
                  >
                    <Send size={12} /> Send
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTemplate(t.id)}
                    style={{
                      background: "rgba(248,113,113,0.1)",
                      border: "1px solid rgba(248,113,113,0.28)",
                      borderRadius: 6,
                      padding: "6px 10px",
                      color: "#f87171",
                      cursor: "pointer",
                      fontSize: 11.5,
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {sendTargetTpl && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.65)",
            display: "grid",
            placeItems: "center",
            zIndex: 70,
          }}
        >
          <div
            style={{
              width: 400,
              background: "#11191d",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 12,
              padding: 18,
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <strong style={{ fontSize: 15 }}>Send "{sendTargetTpl.name}"</strong>
              <button
                type="button"
                onClick={() => setSendTargetTpl(null)}
                style={{ background: "transparent", border: "none", color: "#8696a0", cursor: "pointer" }}
              >
                ✕
              </button>
            </div>

            {conversations.length > 0 && (
              <div>
                <div style={{ fontSize: 12, color: "#8696a0", marginBottom: 4 }}>Quick Pick Contact</div>
                <select
                  value={sendPhone}
                  onChange={(e) => {
                    const chosen = conversations.find((c) => c.phone === e.target.value);
                    setSendPhone(e.target.value);
                    if (chosen) setSendName(chosen.name || "");
                  }}
                  style={inputStyle}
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
              <div style={{ fontSize: 12, color: "#8696a0", marginBottom: 4 }}>WhatsApp Phone *</div>
              <input
                value={sendPhone}
                onChange={(e) => setSendPhone(e.target.value)}
                placeholder="+971501234567"
                style={inputStyle}
              />
            </div>

            <button
              type="button"
              disabled={sending || !sendPhone.trim()}
              onClick={async () => {
                if (!sendPhone.trim() || sending) return;
                setSending(true);
                try {
                  const ok = await onSendTemplate(sendTargetTpl.id, {
                    phone: sendPhone.trim(),
                    name: sendName.trim(),
                  });
                  if (ok) setSendTargetTpl(null);
                } finally {
                  setSending(false);
                }
              }}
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
              {sending ? "Sending..." : "Send Template to WhatsApp"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function RadioOption({ active, label, icon, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        background: "transparent",
        border: "none",
        color: "#e9edef",
        fontSize: 13,
        cursor: "pointer",
        padding: "2px 0",
      }}
    >
      <span
        style={{
          width: 16,
          height: 16,
          borderRadius: "50%",
          border: active ? "2px solid #00a878" : "2px solid #cfd8dc",
          display: "grid",
          placeItems: "center",
        }}
      >
        {active && (
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "#00a878",
            }}
          />
        )}
      </span>
      {icon && <span style={{ color: "#8696a0", display: "grid", placeItems: "center" }}>{icon}</span>}
      <span>{label}</span>
    </button>
  );
}

const sectionLabelStyle = {
  fontSize: 12.5,
  fontWeight: 600,
  color: "#cfd8dc",
  marginBottom: 8,
};

const inputStyle = {
  width: "100%",
  background: "#0d1417",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 8,
  padding: "9px 12px",
  color: "#e9edef",
  fontSize: 13,
  outline: "none",
};

const addBtnStyle = {
  display: "flex",
  alignItems: "center",
  gap: 5,
  padding: "7px 12px",
  borderRadius: 8,
  border: "1px solid rgba(0,168,120,0.4)",
  background: "rgba(0,168,120,0.1)",
  color: "#00a878",
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};

const reviewRowStyle = {
  display: "flex",
  flexDirection: "column",
  gap: 3,
  background: "#0d1417",
  padding: "9px 12px",
  borderRadius: 8,
  border: "1px solid rgba(255,255,255,0.06)",
};
