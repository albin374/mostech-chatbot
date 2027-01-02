import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import KanbanBoard from "./KanbanBoard.jsx";
import WhatsAppForms from "./WhatsAppForms.jsx";
import CreateMetaTemplate from "./CreateMetaTemplate.jsx";
import ContactsCampaigns from "./ContactsCampaigns.jsx";
import Overview from "./Overview.jsx";
import {
  Bot,
  Check,
  CheckCheck,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Globe,
  Home,
  Inbox,
  Info,
  Kanban,
  LayoutGrid,
  Megaphone,
  MessageSquare,
  MessageSquarePlus,
  MoreVertical,
  Paperclip,
  Phone,
  Search,
  Send,
  Settings,
  Smile,
  Users,
  X,
  Zap,
} from "lucide-react";

const QUICK_REPLIES = [
  {
    cmd: "/welcome",
    label: "MOSTECH Welcome",
    text: "Welcome to MOSTECH! How can we help your business grow today? 🌐 https://mostech.ae/",
  },
  {
    cmd: "/pricing",
    label: "Request Requirements",
    text: "Could you share a few details about your project requirements so we can prepare a custom quote?",
  },
  {
    cmd: "/support",
    label: "Support Follow-up",
    text: "Our technical support team is reviewing your request and will update you shortly.",
  },
  {
    cmd: "/call",
    label: "Schedule a Call",
    text: "Would you like to schedule a quick 15-minute call with our team? Please share your preferred time.",
  },
];

const EMOJIS = ["👍", "👋", "🙏", "✅", "🚀", "💬", "😊", "🌐"];

function formatTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function formatListDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return formatTime(iso);

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";

  return d.toLocaleDateString([], { month: "2-digit", day: "2-digit", year: "2-digit" });
}

function formatDateDivider(iso) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
}

function parseCarouselBody(msg) {
  if (msg.type !== "carousel") return null;
  try {
    const parsed = JSON.parse(msg.body);
    if (parsed && Array.isArray(parsed.cards)) return parsed;
  } catch {
    return null;
  }
  return null;
}

function StatusTicks({ status }) {
  if (status === "read") {
    return <CheckCheck size={14} color="#53bdeb" style={{ flexShrink: 0 }} />;
  }
  if (status === "delivered") {
    return <CheckCheck size={14} color="#d9fdd3" style={{ flexShrink: 0, opacity: 0.85 }} />;
  }
  return <Check size={14} color="#d9fdd3" style={{ flexShrink: 0, opacity: 0.75 }} />;
}

export default function App() {
  const [activePage, setActivePage] = useState("inbox");
  const [conversations, setConversations] = useState([]);
  const [labels, setLabels] = useState([]);
  const [forms, setForms] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [chatSearch, setChatSearch] = useState("");
  const [showChatSearch, setShowChatSearch] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showEmojis, setShowEmojis] = useState(false);
  const [toast, setToast] = useState(null);

  // Simulator form state (in Info drawer or New Chat modal)
  const [simPhone, setSimPhone] = useState("");
  const [simName, setSimName] = useState("");
  const [simText, setSimText] = useState("");

  const messagesEndRef = useRef(null);
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Load conversations
  const fetchConversations = async (f = filter, q = search) => {
    const params = new URLSearchParams({ filter: f, search: q });
    const res = await fetch(`/api/conversations?${params}`);
    if (!res.ok) return;
    const data = await res.json();
    setConversations(data);
    if (!activeIdRef.current && data.length > 0) {
      setActiveId(data[0].id);
    }
  };

  // Load messages for active conversation
  const fetchMessages = async (convId) => {
    if (!convId) return;
    const res = await fetch(`/api/conversations/${convId}/messages`);
    if (!res.ok) return;
    const data = await res.json();
    setMessages(data.messages || []);
    // Mark as read if unread
    if (data.conversation?.unread_count > 0) {
      await fetch(`/api/conversations/${convId}/read`, { method: "POST" });
    }
  };

  const fetchLabels = async () => {
    const res = await fetch("/api/labels");
    if (res.ok) setLabels(await res.json());
  };

  const fetchForms = async () => {
    const res = await fetch("/api/forms");
    if (res.ok) {
      const data = await res.json();
      setForms(data.forms || []);
      setSubmissions(data.submissions || []);
    }
  };

  const fetchTemplates = async () => {
    const res = await fetch("/api/templates");
    if (res.ok) setTemplates(await res.json());
  };

  const fetchCampaigns = async () => {
    const res = await fetch("/api/campaigns");
    if (res.ok) setCampaigns(await res.json());
  };

  useEffect(() => {
    fetchConversations(filter, search);
  }, [filter, search]);

  useEffect(() => {
    fetchLabels();
    fetchForms();
    fetchTemplates();
    fetchCampaigns();
  }, []);

  useEffect(() => {
    if (activeId) {
      fetchMessages(activeId);
    }
  }, [activeId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Real-time Socket.IO connection
  useEffect(() => {
    const socket = io();
    socket.on("message:new", ({ message, conversation }) => {
      setConversations((prev) => {
        const others = prev.filter((c) => c.id !== conversation.id);
        return [conversation, ...others];
      });
      if (activeIdRef.current === conversation.id) {
        setMessages((prev) =>
          prev.some((m) => m.id === message.id) ? prev : [...prev, message]
        );
        if (message.direction === "inbound") {
          fetch(`/api/conversations/${conversation.id}/read`, { method: "POST" });
        }
      }
    });

    socket.on("conversation:updated", (updated) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
    });

    socket.on("message:status", (updatedMsg) => {
      setMessages((prev) =>
        prev.map((m) => (m.id === updatedMsg.id ? updatedMsg : m))
      );
    });

    socket.on("labels:updated", (updatedLabels) => {
      setLabels(updatedLabels);
    });

    socket.on("forms:updated", ({ forms: nextForms, submissions: nextSubs }) => {
      setForms(nextForms || []);
      setSubmissions(nextSubs || []);
    });

    socket.on("templates:updated", (nextTemplates) => {
      setTemplates(nextTemplates || []);
    });

    socket.on("campaigns:updated", (nextCampaigns) => {
      setCampaigns(nextCampaigns || []);
    });

    return () => socket.disconnect();
  }, []);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeId) || null,
    [conversations, activeId]
  );

  const visibleMessages = useMemo(() => {
    if (!chatSearch.trim()) return messages;
    const q = chatSearch.toLowerCase();
    return messages.filter((m) => m.body.toLowerCase().includes(q));
  }, [messages, chatSearch]);

  const showQuickReplies = replyText.startsWith("/");

  const handleSendReply = async (e) => {
    e?.preventDefault();
    if (!activeConv || !replyText.trim() || sending) return;
    setSending(true);
    try {
      const res = await fetch(`/api/conversations/${activeConv.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: replyText.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setReplyText("");
        setShowEmojis(false);
        if (data.meta && !data.meta.deliveredViaMeta && data.meta.error) {
          showToast(`Saved locally (Meta API: ${data.meta.error})`);
        }
      } else {
        showToast(data.error || "Failed to send reply");
      }
    } catch {
      showToast("Network error sending reply");
    } finally {
      setSending(false);
    }
  };

  const handleToggleBot = async () => {
    if (!activeConv) return;
    const next = !Boolean(activeConv.bot_enabled);
    await fetch(`/api/conversations/${activeConv.id}/bot`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled: next }),
    });
    showToast(next ? "Bot auto-reply enabled" : "Bot paused (Human takeover)");
  };

  const handleSimulateInbound = async (e) => {
    e.preventDefault();
    if (!simPhone.trim() || !simText.trim()) return;
    const res = await fetch("/api/simulate-inbound", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: simPhone.trim(),
        name: simName.trim(),
        text: simText.trim(),
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setSimText("");
      setActiveId(data.inbound.conversation.id);
      showToast("Incoming message simulated");
    }
  };

  const handleExportChat = () => {
    if (!activeConv) return;
    const lines = messages.map(
      (m) => `[${new Date(m.created_at).toLocaleString()}] ${m.sender_type.toUpperCase()}: ${m.body}`
    );
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chat-${activeConv.phone.replace(/[^\d]/g, "")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const unreadTotal = useMemo(
    () => conversations.reduce((acc, c) => acc + (c.unread_count > 0 ? 1 : 0), 0),
    [conversations]
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#0b1114" }}>
      {/* Top Global Bar */}
      <header
        style={{
          height: 50,
          background: "#0d1417",
          borderBottom: "1px solid var(--border-subtle)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 8,
              background: "#ffffff",
              padding: 3,
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <img
              src="/media/main%20logo.webp"
              alt="MOSTECH"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "contain",
                display: "block",
              }}
            />
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#8696a0", fontSize: 13 }}>
            <Home size={14} />
            <ChevronRight size={13} />
            <span style={{ color: "#e9edef", fontWeight: 500 }}>{activePage}</span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              fontSize: 12,
              color: "#cfd8dc",
            }}
          >
            <Globe size={13} />
            <span>English</span>
          </div>
          <button
            onClick={() => setShowInfo((s) => !s)}
            title="Simulator & Settings"
            style={{
              background: "transparent",
              border: "none",
              color: "#8696a0",
              cursor: "pointer",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Settings size={17} />
          </button>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: "50%",
              background: "#0f4c3a",
              border: "1px solid #00a878",
              display: "grid",
              placeItems: "center",
              fontSize: 11,
              fontWeight: 700,
              color: "#6ee7b7",
            }}
          >
            SA
          </div>
        </div>
      </header>

      {/* Main 3-Pane Body */}
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        {/* Left Navigation Icon Rail */}
        <aside
          style={{
            width: 56,
            background: "#0d1417",
            borderRight: "1px solid var(--border-subtle)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 0",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
            <RailIcon
              icon={<LayoutGrid size={18} />}
              title="Overview"
              active={activePage === "overview"}
              onClick={() => setActivePage("overview")}
            />
            <RailIcon
              icon={<Inbox size={18} />}
              title="Inbox"
              active={activePage === "inbox"}
              onClick={() => setActivePage("inbox")}
            />
            <RailIcon
              icon={<Kanban size={18} />}
              title="Kanban Board"
              active={activePage === "kanban"}
              onClick={() => setActivePage("kanban")}
            />
            <RailIcon
              icon={<FileSpreadsheet size={18} />}
              title="WhatsApp Forms"
              active={activePage === "wa-forms"}
              onClick={() => setActivePage("wa-forms")}
            />
            <RailIcon
              icon={<FileText size={18} />}
              title="Create Meta Template"
              active={activePage === "create-meta-template"}
              onClick={() => setActivePage("create-meta-template")}
            />
            <RailIcon
              icon={<Users size={18} />}
              title="Contacts"
              active={activePage === "contacts"}
              onClick={() => setActivePage("contacts")}
            />
            <RailIcon
              icon={<Megaphone size={18} />}
              title="Send Campaign"
              active={activePage === "campaigns"}
              onClick={() => setActivePage("campaigns")}
            />
            <RailIcon icon={<MessageSquare size={18} />} title="Templates" />
            <RailIcon icon={<Zap size={18} />} title="Automations" />
            <RailIcon icon={<Bot size={18} />} title="Chatbot" />
            <RailIcon icon={<Phone size={18} />} title="Channels" />
          </div>
          <div style={{ fontSize: 10, color: "#00a878", fontWeight: 600 }}>v1.0</div>
        </aside>

        {activePage === "overview" ? (
          <Overview
            conversations={conversations}
            labels={labels}
            forms={forms}
            submissions={submissions}
            templates={templates}
            campaigns={campaigns}
            onNavigate={(page) => setActivePage(page)}
            onOpenChat={(convId) => {
              setActiveId(convId);
              setActivePage("inbox");
            }}
          />
        ) : activePage === "contacts" || activePage === "campaigns" ? (
          <ContactsCampaigns
            mode={activePage}
            conversations={conversations}
            labels={labels}
            forms={forms}
            templates={templates}
            campaigns={campaigns}
            onAddContact={async (payload) => {
              const res = await fetch("/api/contacts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
              if (!res.ok) {
                showToast("Failed to add contact");
                return false;
              }
              fetchConversations(filter, search);
              showToast("Contact saved");
              return true;
            }}
            onChangeLabel={async (convId, labelId) => {
              await fetch(`/api/conversations/${convId}/label`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ label_id: labelId }),
              });
              showToast("Label updated");
            }}
            onSendCampaign={async (payload) => {
              const res = await fetch("/api/campaigns/send", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
              const data = await res.json();
              if (!res.ok) {
                showToast(data.error || "Failed to send campaign");
                return false;
              }
              showToast(`Campaign sent: ${data.sent_count}/${data.total_count} delivered`);
              return true;
            }}
            onOpenChat={(convId) => {
              setActiveId(convId);
              setActivePage("inbox");
            }}
            onSwitchToCampaign={() => setActivePage("campaigns")}
          />
        ) : activePage === "create-meta-template" ? (
          <CreateMetaTemplate
            templates={templates}
            conversations={conversations}
            onSyncTemplates={async () => {
              const res = await fetch("/api/templates/sync", { method: "POST" });
              let data = {};
              try {
                data = await res.json();
              } catch {
                showToast("Sync failed — invalid server response");
                return false;
              }
              if (!res.ok) {
                showToast(data.error || "Failed to sync templates from Meta");
                return false;
              }
              showToast(`Synced ${data.syncedCount} template(s) from Meta`);
              return true;
            }}
            onSubmitTemplate={async (payload) => {
              const res = await fetch("/api/templates", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
              let data = {};
              try {
                data = await res.json();
              } catch {
                showToast("Backend route unavailable — please restart Terminal 2 (dashboard/server)");
                return false;
              }
              if (!res.ok) {
                showToast(data.error || "Failed to create template");
                return false;
              }
              showToast(
                data.submittedToMeta
                  ? `Submitted to Meta (${data.status})`
                  : `Saved locally (${data.metaError || "Meta review skipped"})`
              );
              return true;
            }}
            onSendTemplate={async (tplId, payload) => {
              const res = await fetch(`/api/templates/${tplId}/send`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
              const data = await res.json();
              if (!res.ok) {
                showToast(data.error || "Failed to send template");
                return false;
              }
              showToast(
                data.deliveredViaMeta
                  ? "Template sent to WhatsApp"
                  : `Saved to Inbox (${data.error || "local mode"})`
              );
              return true;
            }}
            onDeleteTemplate={async (id) => {
              await fetch(`/api/templates/${id}`, { method: "DELETE" });
              showToast("Template deleted");
            }}
          />
        ) : activePage === "wa-forms" ? (
          <WhatsAppForms
            forms={forms}
            submissions={submissions}
            conversations={conversations}
            onRefresh={fetchForms}
            onCreateForm={async (payload) => {
              const res = await fetch("/api/forms", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
              if (!res.ok) {
                showToast("Failed to create form");
                return false;
              }
              showToast("WhatsApp Form created");
              return true;
            }}
            onToggleStatus={async (formId, nextStatus) => {
              await fetch(`/api/forms/${formId}/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: nextStatus }),
              });
            }}
            onDeleteForm={async (formId) => {
              await fetch(`/api/forms/${formId}`, { method: "DELETE" });
              showToast("Form deleted");
            }}
            onSendForm={async (formId, payload) => {
              const res = await fetch(`/api/forms/${formId}/send`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
              const data = await res.json();
              if (!res.ok) {
                showToast(data.error || "Failed to send form");
                return false;
              }
              showToast(
                data.deliveredViaMeta
                  ? "Form sent to WhatsApp"
                  : `Saved to Inbox (${data.error || "local mode"})`
              );
              return true;
            }}
            onSyncMeta={async () => {
              const res = await fetch("/api/forms/sync-meta", { method: "POST" });
              const data = await res.json();
              if (!res.ok) {
                showToast(data.error || "Meta sync failed");
                return;
              }
              showToast(
                data.note || `Synced ${data.synced} flow(s) from Meta`
              );
            }}
          />
        ) : activePage === "kanban" ? (
          <KanbanBoard
            conversations={conversations}
            labels={labels}
            onRefresh={() => {
              fetchConversations(filter, search);
              fetchLabels();
            }}
            onMoveLabel={async (convId, labelId) => {
              const res = await fetch(`/api/conversations/${convId}/label`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ label_id: labelId }),
              });
              if (!res.ok) showToast("Failed to move chat");
            }}
            onCreateLabel={async (name, color) => {
              const res = await fetch("/api/labels", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, color }),
              });
              if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                showToast(err.error || "Failed to create label");
                return false;
              }
              return true;
            }}
            onDeleteLabel={async (labelId) => {
              await fetch(`/api/labels/${labelId}`, { method: "DELETE" });
              fetchConversations(filter, search);
            }}
            onOpenChat={(convId) => {
              setActiveId(convId);
              setActivePage("inbox");
            }}
          />
        ) : (
          <>
        {/* Conversation List Sidebar */}
        <section
          style={{
            width: 330,
            background: "#11191d",
            borderRight: "1px solid var(--border-subtle)",
            display: "flex",
            flexDirection: "column",
            flexShrink: 0,
          }}
        >
          {/* Inbox Header */}
          <div
            style={{
              padding: "14px 16px 10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  background: "rgba(0,168,120,0.16)",
                  color: "#00a878",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Inbox size={16} />
              </div>
              <span style={{ fontSize: 16, fontWeight: 600 }}>Inbox</span>
            </div>
            <button
              onClick={() => setShowInfo(true)}
              title="Simulate New Message"
              style={{
                background: "rgba(0,168,120,0.16)",
                border: "none",
                color: "#00a878",
                borderRadius: 6,
                width: 28,
                height: 28,
                cursor: "pointer",
                display: "grid",
                placeItems: "center",
              }}
            >
              <MessageSquarePlus size={15} />
            </button>
          </div>

          {/* Search Bar */}
          <div style={{ padding: "0 14px 10px", display: "flex", gap: 8, alignItems: "center" }}>
            <MoreVertical size={16} color="#8696a0" />
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                gap: 8,
                background: "#0d1417",
                border: "1px solid var(--border-subtle)",
                borderRadius: 8,
                padding: "7px 10px",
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
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setFilter(filter === "unread" ? "all" : "unread")}
                title="Toggle Unread Filter"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: "50%",
                  border: "1px solid var(--border-subtle)",
                  background: "#0d1417",
                  color: "#00a878",
                  display: "grid",
                  placeItems: "center",
                  cursor: "pointer",
                }}
              >
                <Filter size={14} />
              </button>
              {unreadTotal > 0 && (
                <span
                  style={{
                    position: "absolute",
                    top: -4,
                    right: -2,
                    background: "#00a878",
                    color: "#fff",
                    fontSize: 10,
                    fontWeight: 700,
                    borderRadius: 99,
                    padding: "1px 5px",
                  }}
                >
                  {unreadTotal}
                </span>
              )}
            </div>
          </div>

          {/* Filter Tabs: All / Unread / Read */}
          <div
            style={{
              display: "flex",
              gap: 18,
              padding: "0 16px",
              borderBottom: "1px solid var(--border-subtle)",
            }}
          >
            {["all", "unread", "read"].map((tab) => {
              const active = filter === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  style={{
                    background: "transparent",
                    border: "none",
                    borderBottom: active ? "2px solid #00a878" : "2px solid transparent",
                    color: active ? "#00a878" : "#8696a0",
                    fontSize: 13,
                    fontWeight: active ? 600 : 400,
                    padding: "8px 2px",
                    cursor: "pointer",
                    textTransform: "capitalize",
                  }}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Conversation Rows */}
          <div style={{ flex: 1, overflowY: "auto" }}>
            {conversations.length === 0 ? (
              <div style={{ padding: 24, textAlign: "center", color: "#8696a0", fontSize: 13 }}>
                No conversations match this filter.
              </div>
            ) : (
              conversations.map((conv) => {
                const isSelected = conv.id === activeId;
                const initial = (conv.name || conv.phone || "?").charAt(0).toUpperCase();
                return (
                  <div
                    key={conv.id}
                    onClick={() => setActiveId(conv.id)}
                    style={{
                      display: "flex",
                      gap: 12,
                      padding: "12px 14px",
                      cursor: "pointer",
                      background: isSelected ? "#0e332d" : "transparent",
                      borderBottom: "1px solid rgba(255,255,255,0.05)",
                      transition: "background 0.15s",
                    }}
                  >
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: "50%",
                        background: conv.avatar_color || "#e04f44",
                        display: "grid",
                        placeItems: "center",
                        fontWeight: 700,
                        fontSize: 15,
                        color: "#fff",
                        flexShrink: 0,
                      }}
                    >
                      {initial}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <span
                          style={{
                            fontWeight: 600,
                            fontSize: 14,
                            color: "#e9edef",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {conv.phone}
                        </span>
                        <span style={{ fontSize: 11, color: "#8696a0", flexShrink: 0 }}>
                          {formatListDate(conv.last_message_at)}
                        </span>
                      </div>

                      <div
                        style={{
                          fontSize: 12,
                          color: "#8696a0",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          marginTop: 2,
                        }}
                      >
                        ↑ {conv.last_message_text || "No messages yet"}
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          marginTop: 6,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 600,
                            background: "#0066cc",
                            color: "#fff",
                            padding: "1px 6px",
                            borderRadius: 4,
                          }}
                        >
                          {conv.channel || "Meta"}
                        </span>
                        {conv.unread_count > 0 && (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              background: "#00a878",
                              color: "#fff",
                              borderRadius: 99,
                              padding: "1px 6px",
                            }}
                          >
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Main Chat Thread Area */}
        <main style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          {activeConv ? (
            <>
              {/* Chat Header */}
              <div
                style={{
                  height: 60,
                  background: "#11191d",
                  borderBottom: "1px solid var(--border-subtle)",
                  padding: "0 18px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexShrink: 0,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: "50%",
                      background: activeConv.avatar_color || "#e04f44",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 700,
                      color: "#fff",
                    }}
                  >
                    {(activeConv.name || activeConv.phone).charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>
                      {activeConv.name || activeConv.phone}
                    </div>
                    <div style={{ fontSize: 12, color: "#8696a0" }}>{activeConv.phone}</div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <button
                    onClick={handleToggleBot}
                    title="Toggle Chatbot Auto-Reply"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      padding: "5px 10px",
                      borderRadius: 99,
                      border: "1px solid var(--border-subtle)",
                      background: activeConv.bot_enabled
                        ? "rgba(0,168,120,0.16)"
                        : "rgba(255,255,255,0.06)",
                      color: activeConv.bot_enabled ? "#00a878" : "#8696a0",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    <Bot size={14} />
                    <span>{activeConv.bot_enabled ? "Bot ON" : "Bot OFF"}</span>
                  </button>

                  {showChatSearch && (
                    <input
                      value={chatSearch}
                      onChange={(e) => setChatSearch(e.target.value)}
                      placeholder="Find in chat..."
                      style={{
                        background: "#0d1417",
                        border: "1px solid var(--border-subtle)",
                        borderRadius: 6,
                        padding: "4px 8px",
                        color: "#e9edef",
                        fontSize: 12,
                        outline: "none",
                      }}
                    />
                  )}

                  <IconButton
                    icon={<Search size={16} />}
                    title="Search in chat"
                    onClick={() => setShowChatSearch((s) => !s)}
                  />
                  <IconButton
                    icon={<Download size={16} />}
                    title="Export chat"
                    onClick={handleExportChat}
                  />
                  <IconButton
                    icon={<Info size={16} />}
                    title="Contact Info & Simulator"
                    onClick={() => setShowInfo((s) => !s)}
                  />
                </div>
              </div>

              {/* Messages Feed */}
              <div
                className="chat-wallpaper"
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "18px 28px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                {visibleMessages.map((msg, idx) => {
                  const prev = visibleMessages[idx - 1];
                  const showDivider =
                    !prev ||
                    formatDateDivider(prev.created_at) !== formatDateDivider(msg.created_at);
                  const isOut = msg.direction === "outbound";

                  return (
                    <div key={msg.id} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {showDivider && (
                        <div style={{ display: "flex", justifyContent: "center", margin: "6px 0" }}>
                          <span
                            style={{
                              background: "#182227",
                              color: "#8696a0",
                              fontSize: 11,
                              padding: "4px 12px",
                              borderRadius: 8,
                            }}
                          >
                            {formatDateDivider(msg.created_at)}
                          </span>
                        </div>
                      )}

                      <div
                        style={{
                          display: "flex",
                          justifyContent: isOut ? "flex-end" : "flex-start",
                        }}
                      >
                        <div
                          style={{
                            maxWidth: "66%",
                            background: isOut ? "#00a878" : "#11191d",
                            color: isOut ? "#05221a" : "#e9edef",
                            padding: "8px 12px",
                            borderRadius: isOut ? "12px 12px 2px 12px" : "12px 12px 12px 2px",
                            fontSize: 13.5,
                            lineHeight: 1.45,
                            boxShadow: "0 1px 2px rgba(0,0,0,0.25)",
                          }}
                        >
                          {isOut && msg.sender_type === "bot" && (
                            <div
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                opacity: 0.75,
                                marginBottom: 2,
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                              }}
                            >
                              <Bot size={11} /> BOT
                            </div>
                          )}
                          {(() => {
                            const carousel = parseCarouselBody(msg);
                            if (!carousel) {
                              return (
                                <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                  {msg.body}
                                </div>
                              );
                            }
                            return (
                              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                <div style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                                  {carousel.intro}
                                </div>
                                <div
                                  style={{
                                    display: "flex",
                                    gap: 10,
                                    overflowX: "auto",
                                    paddingBottom: 4,
                                    maxWidth: 520,
                                  }}
                                >
                                  {carousel.cards.map((card, cIdx) => (
                                    <div
                                      key={cIdx}
                                      style={{
                                        minWidth: 200,
                                        maxWidth: 200,
                                        background: "#0d1417",
                                        color: "#e9edef",
                                        borderRadius: 10,
                                        overflow: "hidden",
                                        border: "1px solid rgba(255,255,255,0.12)",
                                        display: "flex",
                                        flexDirection: "column",
                                        flexShrink: 0,
                                      }}
                                    >
                                      <img
                                        src={card.image}
                                        alt={`Service ${cIdx + 1}`}
                                        style={{
                                          width: "100%",
                                          height: 112,
                                          objectFit: "cover",
                                          display: "block",
                                        }}
                                      />
                                      <div
                                        style={{
                                          padding: "8px 10px",
                                          fontSize: 12,
                                          lineHeight: 1.4,
                                          whiteSpace: "pre-wrap",
                                          flex: 1,
                                        }}
                                      >
                                        {card.body}
                                      </div>
                                      <a
                                        href={card.ctaUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        style={{
                                          display: "block",
                                          textAlign: "center",
                                          padding: "7px 8px",
                                          fontSize: 12,
                                          fontWeight: 600,
                                          color: "#00a878",
                                          borderTop: "1px solid rgba(255,255,255,0.08)",
                                          textDecoration: "none",
                                        }}
                                      >
                                        {card.ctaText || "Discover More"}
                                      </a>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "flex-end",
                              gap: 4,
                              marginTop: 4,
                              fontSize: 10.5,
                              color: isOut ? "rgba(5,34,26,0.75)" : "#8696a0",
                            }}
                          >
                            <span>{formatTime(msg.created_at)}</span>
                            {isOut && <StatusTicks status={msg.status} />}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Reply Composer */}
              <div
                style={{
                  position: "relative",
                  background: "#11191d",
                  borderTop: "1px solid var(--border-subtle)",
                  padding: "10px 16px",
                }}
              >
                {showQuickReplies && (
                  <div
                    style={{
                      position: "absolute",
                      bottom: "100%",
                      left: 16,
                      right: 16,
                      marginBottom: 8,
                      background: "#182227",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 10,
                      overflow: "hidden",
                      boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
                    }}
                  >
                    {QUICK_REPLIES.map((qr) => (
                      <button
                        key={qr.cmd}
                        type="button"
                        onClick={() => setReplyText(qr.text)}
                        style={{
                          width: "100%",
                          textAlign: "left",
                          background: "transparent",
                          border: "none",
                          borderBottom: "1px solid rgba(255,255,255,0.05)",
                          padding: "10px 14px",
                          color: "#e9edef",
                          cursor: "pointer",
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 13,
                        }}
                      >
                        <span style={{ color: "#00a878", fontWeight: 600 }}>{qr.cmd}</span>
                        <span style={{ color: "#8696a0" }}>{qr.label}</span>
                      </button>
                    ))}
                  </div>
                )}

                {showEmojis && (
                  <div
                    style={{
                      position: "absolute",
                      bottom: "100%",
                      right: 16,
                      marginBottom: 8,
                      background: "#182227",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 10,
                      padding: "6px 10px",
                      display: "flex",
                      gap: 8,
                    }}
                  >
                    {EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setReplyText((t) => t + em)}
                        style={{
                          background: "transparent",
                          border: "none",
                          fontSize: 18,
                          cursor: "pointer",
                        }}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={handleSendReply}
                  style={{ display: "flex", alignItems: "center", gap: 10 }}
                >
                  <IconButton
                    icon={<Paperclip size={18} />}
                    title="Attach"
                    onClick={() => showToast("Attachment upload can be wired via multer")}
                  />
                  <IconButton
                    icon={<Zap size={18} />}
                    title="Quick Replies"
                    onClick={() => setReplyText("/")}
                  />

                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type / for quick replies..."
                    style={{
                      flex: 1,
                      background: "#182227",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: 20,
                      padding: "10px 16px",
                      color: "#e9edef",
                      fontSize: 13.5,
                      outline: "none",
                    }}
                  />

                  <IconButton
                    icon={<Smile size={18} />}
                    title="Emojis"
                    onClick={() => setShowEmojis((s) => !s)}
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: "50%",
                      border: "none",
                      background: replyText.trim() ? "#00a878" : "#182227",
                      color: replyText.trim() ? "#fff" : "#8696a0",
                      display: "grid",
                      placeItems: "center",
                      cursor: replyText.trim() ? "pointer" : "default",
                    }}
                  >
                    <Send size={16} />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div
              className="chat-wallpaper"
              style={{
                flex: 1,
                display: "grid",
                placeItems: "center",
                color: "#8696a0",
                fontSize: 14,
              }}
            >
              Select a conversation from the Inbox to view messages and reply.
            </div>
          )}
        </main>

        {/* Right Contact Info & Incoming Message Simulator Drawer */}
        {showInfo && (
          <aside
            style={{
              width: 300,
              background: "#11191d",
              borderLeft: "1px solid var(--border-subtle)",
              padding: 16,
              display: "flex",
              flexDirection: "column",
              gap: 16,
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontWeight: 600, fontSize: 14 }}>Contact & Test Panel</span>
              <IconButton icon={<X size={16} />} title="Close" onClick={() => setShowInfo(false)} />
            </div>

            {activeConv && (
              <div
                style={{
                  background: "#0d1417",
                  borderRadius: 10,
                  padding: 12,
                  border: "1px solid var(--border-subtle)",
                  fontSize: 13,
                  display: "flex",
                  flexDirection: "column",
                  gap: 6,
                }}
              >
                <div style={{ fontWeight: 600 }}>{activeConv.name || "Unknown"}</div>
                <div style={{ color: "#8696a0" }}>{activeConv.phone}</div>
                <div style={{ color: "#8696a0", fontSize: 12 }}>
                  Channel: <strong style={{ color: "#e9edef" }}>{activeConv.channel}</strong>
                </div>
                <div style={{ color: "#8696a0", fontSize: 12 }}>
                  Bot Auto-Reply:{" "}
                  <strong style={{ color: activeConv.bot_enabled ? "#00a878" : "#f87171" }}>
                    {activeConv.bot_enabled ? "Active" : "Paused"}
                  </strong>
                </div>
              </div>
            )}

            <form
              onSubmit={handleSimulateInbound}
              style={{
                background: "#0d1417",
                borderRadius: 10,
                padding: 12,
                border: "1px solid var(--border-subtle)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <div style={{ fontWeight: 600, fontSize: 13, color: "#00a878" }}>
                Simulate Incoming WhatsApp Message
              </div>
              <input
                value={simPhone}
                onChange={(e) => setSimPhone(e.target.value)}
                placeholder="Phone (e.g. +971501234567)"
                style={inputStyle}
              />
              <input
                value={simName}
                onChange={(e) => setSimName(e.target.value)}
                placeholder="Contact Name"
                style={inputStyle}
              />
              <textarea
                rows={3}
                value={simText}
                onChange={(e) => setSimText(e.target.value)}
                placeholder="User message..."
                style={{ ...inputStyle, resize: "vertical" }}
              />
              <button
                type="submit"
                style={{
                  background: "#00a878",
                  color: "#fff",
                  border: "none",
                  borderRadius: 8,
                  padding: "8px 12px",
                  fontWeight: 600,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                Simulate User Message
              </button>
            </form>
          </aside>
        )}
          </>
        )}
      </div>

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 20,
            right: 20,
            background: "#182227",
            color: "#e9edef",
            border: "1px solid #00a878",
            padding: "8px 14px",
            borderRadius: 8,
            fontSize: 12.5,
            zIndex: 50,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

const inputStyle = {
  background: "#182227",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 6,
  padding: "7px 10px",
  color: "#e9edef",
  fontSize: 12.5,
  outline: "none",
};

function RailIcon({ icon, title, active, onClick }) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: "relative",
        width: 38,
        height: 38,
        borderRadius: 10,
        display: "grid",
        placeItems: "center",
        color: active ? "#00a878" : hovered ? "#e9edef" : "#8696a0",
        background: active
          ? "rgba(0,168,120,0.16)"
          : hovered
            ? "rgba(255,255,255,0.06)"
            : "transparent",
        cursor: "pointer",
        transition: "background 0.15s, color 0.15s",
      }}
    >
      {icon}
      {hovered && title && (
        <div
          style={{
            position: "absolute",
            left: "calc(100% + 12px)",
            top: "50%",
            transform: "translateY(-50%)",
            background: "#f1f5f9",
            color: "#0f172a",
            fontSize: 12.5,
            fontWeight: 600,
            padding: "6px 12px",
            borderRadius: 8,
            whiteSpace: "nowrap",
            boxShadow: "0 8px 20px rgba(0,0,0,0.4)",
            pointerEvents: "none",
            zIndex: 80,
          }}
        >
          <span
            style={{
              position: "absolute",
              left: -5,
              top: "50%",
              transform: "translateY(-50%) rotate(45deg)",
              width: 10,
              height: 10,
              background: "#f1f5f9",
            }}
          />
          <span style={{ position: "relative" }}>{title}</span>
        </div>
      )}
    </div>
  );
}

function IconButton({ icon, title, onClick }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      style={{
        background: "transparent",
        border: "none",
        color: "#8696a0",
        cursor: "pointer",
        display: "grid",
        placeItems: "center",
        padding: 4,
      }}
    >
      {icon}
    </button>
  );
}
