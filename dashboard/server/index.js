const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const http = require("http");
const express = require("express");
const cors = require("cors");
const { Server } = require("socket.io");

const db = require("./db");
const { renderFormHtml } = require("./formPage");
const {
  sendWhatsAppText,
  createAndPublishMetaFlow,
  sendWhatsAppFlow,
  sendWhatsAppCtaUrl,
  submitMetaTemplate,
  fetchMetaTemplates,
  sendInteractiveTemplate,
  sendInteractiveCarousel,
} = require("./whatsapp");

function attachDashboard(app, server, { standalone = false } = {}) {
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST", "PATCH"],
    },
  });

  const uploadsDir = path.join(__dirname, "uploads");
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

  app.use("/media", express.static(path.resolve(__dirname, "../../media")));
  app.use("/uploads", express.static(uploadsDir));

// Upload image (base64 dataUrl) for Carousel cards / media headers
app.post("/api/upload-media", (req, res) => {
  const { filename = "image.png", dataUrl = "" } = req.body || {};
  const match = String(dataUrl).match(/^data:(image\/(png|jpeg|jpg));base64,(.+)$/i);
  if (!match) {
    return res.status(400).json({ error: "Only JPEG/PNG base64 images are supported" });
  }
  const ext = match[2].toLowerCase() === "png" ? ".png" : ".jpg";
  const safeBase = path.basename(filename, path.extname(filename)).replace(/[^a-zA-Z0-9_-]/g, "_");
  const outName = `${Date.now()}_${safeBase}${ext}`;
  fs.writeFileSync(path.join(uploadsDir, outName), Buffer.from(match[3], "base64"));
  res.json({ url: `/uploads/${outName}` });
});

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "mostech-dashboard-server" });
});

// List conversations with optional filter (all | unread | read) and search query
app.get("/api/conversations", (req, res) => {
  const { filter = "all", search = "" } = req.query;
  const rows = db.listConversations({ filter, search });
  res.json(rows);
});

// Get messages for a conversation
app.get("/api/conversations/:id/messages", (req, res) => {
  const id = Number(req.params.id);
  const conv = db.getConversationById(id);
  if (!conv) return res.status(404).json({ error: "Conversation not found" });

  const messages = db.getMessages(id);
  res.json({ conversation: conv, messages });
});

// Mark conversation as read
app.post("/api/conversations/:id/read", (req, res) => {
  const id = Number(req.params.id);
  const conv = db.markConversationRead(id);
  if (!conv) return res.status(404).json({ error: "Conversation not found" });

  io.emit("conversation:updated", conv);
  res.json(conv);
});

// Toggle bot auto-reply on/off for a conversation
app.patch("/api/conversations/:id/bot", (req, res) => {
  const id = Number(req.params.id);
  const { enabled } = req.body;
  const conv = db.toggleBot(id, Boolean(enabled));
  if (!conv) return res.status(404).json({ error: "Conversation not found" });

  io.emit("conversation:updated", conv);
  res.json(conv);
});

// Labels & Kanban endpoints
app.get("/api/labels", (_req, res) => {
  res.json(db.listLabels());
});

app.post("/api/labels", (req, res) => {
  const name = String(req.body?.name || "").trim();
  const color = String(req.body?.color || "#00a878").trim();
  if (!name) return res.status(400).json({ error: "Label name is required" });
  try {
    const label = db.createLabel({ name, color });
    io.emit("labels:updated", db.listLabels());
    res.status(201).json(label);
  } catch (err) {
    res.status(409).json({ error: "Label already exists" });
  }
});

app.delete("/api/labels/:id", (req, res) => {
  const id = Number(req.params.id);
  db.deleteLabel(id);
  io.emit("labels:updated", db.listLabels());
  res.json({ ok: true });
});

app.patch("/api/conversations/:id/label", (req, res) => {
  const id = Number(req.params.id);
  const rawLabelId = req.body?.label_id;
  const labelId = rawLabelId === null || rawLabelId === undefined || rawLabelId === "" ? null : Number(rawLabelId);
  const conv = db.updateConversationLabel(id, labelId);
  if (!conv) return res.status(404).json({ error: "Conversation not found" });

  io.emit("conversation:updated", conv);
  res.json(conv);
});

// WhatsApp Forms endpoints
app.get("/api/forms", (_req, res) => {
  res.json({
    forms: db.listForms(),
    submissions: db.listFormSubmissions(),
  });
});

app.post("/api/forms", async (req, res) => {
  const name = String(req.body?.name || "").trim();
  if (!name) return res.status(400).json({ error: "Form name is required" });

  const requestedStatus = req.body?.status || "PUBLISHED";
  const categories = req.body?.categories || "LEAD_GENERATION, OTHER";
  const introText = req.body?.introText || "";
  const fields = Array.isArray(req.body?.fields) ? req.body.fields : [];
  const ctaText = req.body?.ctaText || "Submit";

  // Create & upload Flow JSON on Meta so it can open as a native WhatsApp Form
  const metaRes = await createAndPublishMetaFlow({
    name,
    categories,
    introText,
    fields,
    ctaText,
    publish: requestedStatus === "PUBLISHED",
  });

  if (!metaRes.createdOnMeta) {
    console.warn("⚠️ Meta Flow creation warning:", metaRes.error);
  }

  const form = db.createForm({
    name,
    flowId: metaRes.createdOnMeta ? metaRes.flowId : null,
    status: metaRes.createdOnMeta ? metaRes.status : requestedStatus,
    categories,
    introText,
    fields,
    ctaText,
  });

  io.emit("forms:updated", { forms: db.listForms(), submissions: db.listFormSubmissions() });
  res.status(201).json({
    ...form,
    metaCreated: metaRes.createdOnMeta,
    metaError: metaRes.error || null,
  });
});

app.patch("/api/forms/:id/status", (req, res) => {
  const id = Number(req.params.id);
  const form = db.updateFormStatus(id, req.body?.status);
  if (!form) return res.status(404).json({ error: "Form not found" });

  io.emit("forms:updated", { forms: db.listForms(), submissions: db.listFormSubmissions() });
  res.json(form);
});

app.delete("/api/forms/:id", (req, res) => {
  const id = Number(req.params.id);
  db.deleteForm(id);
  io.emit("forms:updated", { forms: db.listForms(), submissions: db.listFormSubmissions() });
  res.json({ ok: true });
});

app.post("/api/forms/:id/send", async (req, res) => {
  const id = Number(req.params.id);
  const phone = String(req.body?.phone || "").trim();
  const name = String(req.body?.name || "").trim();
  if (!phone) return res.status(400).json({ error: "Recipient phone is required" });

  const form = db.getFormById(id);
  if (!form) return res.status(404).json({ error: "Form not found" });

  // Attempt native WhatsApp Flow first
  let sendResult = await sendWhatsAppFlow({
    to: phone,
    flowId: form.flow_id,
    headerText: form.name,
    bodyText: form.intro_text || "Please click below to fill out our form.",
    ctaText: "Fill Form",
    isDraft: form.status === "DRAFT",
  });

  let messageBody = `[WhatsApp Form: ${form.name}] (Flow ID: ${form.flow_id})`;

  // Fallback to clickable Hosted Web Form CTA button if Meta blocks native Flow
  if (!sendResult.deliveredViaMeta) {
    const flowError = sendResult.error;
    const publicBase = (process.env.PUBLIC_URL || `http://localhost:${process.env.DASHBOARD_PORT || 4000}`).replace(/\/$/, "");
    const formUrl = `${publicBase}/form/${form.id}?phone=${encodeURIComponent(phone)}&name=${encodeURIComponent(name)}`;

    sendResult = await sendWhatsAppCtaUrl({
      to: phone,
      headerText: form.name,
      bodyText: form.intro_text || "Please tap the button below to fill out our form.",
      ctaText: "Fill Form",
      url: formUrl,
    });
    messageBody = `[Form Link: ${form.name}] ${formUrl}`;
    sendResult.flowFallbackReason = flowError;
  }

  const { conversation } = db.upsertContactAndConversation({ phone, name });
  const saved = db.addMessage({
    conversationId: conversation.id,
    waMessageId: sendResult.waMessageId,
    direction: "outbound",
    senderType: "agent",
    type: "text",
    body: messageBody,
    status: sendResult.deliveredViaMeta ? "sent" : "delivered",
  });

  io.emit("message:new", saved);
  res.json({
    ok: true,
    deliveredViaMeta: sendResult.deliveredViaMeta,
    flowFallbackReason: sendResult.flowFallbackReason || null,
    error: sendResult.error || null,
  });
});

app.post("/api/forms/:id/submit", (req, res) => {
  const id = Number(req.params.id);
  const phone = String(req.body?.phone || "").trim();
  const contactName = String(req.body?.contactName || "").trim();
  const answers = req.body?.answers || {};

  if (!phone) return res.status(400).json({ error: "Phone is required" });
  const form = db.getFormById(id);
  if (!form) return res.status(404).json({ error: "Form not found" });

  const sub = db.addFormSubmission({ formId: id, phone, contactName, answers });
  io.emit("forms:updated", { forms: db.listForms(), submissions: db.listFormSubmissions() });
  res.status(201).json(sub);
});

app.post("/api/forms/sync-meta", async (_req, res) => {
  const wabaId = process.env.WABA_ID;
  const token = process.env.WHATSAPP_TOKEN;
  if (!wabaId || !token) {
    return res.json({
      synced: 0,
      note: "Add WABA_ID to .env to sync Meta Flows directly. Local custom forms are active.",
    });
  }
  try {
    const axios = require("axios");
    const resp = await axios.get(`https://graph.facebook.com/v21.0/${wabaId}/flows`, {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 10000,
    });
    const metaFlows = resp.data?.data || [];
    let synced = 0;
    for (const mf of metaFlows) {
      try {
        db.createForm({
          name: mf.name,
          flowId: mf.id,
          status: mf.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
          categories: (mf.categories || ["OTHER"]).join(", "),
        });
        synced++;
      } catch {
        // Already exists
      }
    }
    io.emit("forms:updated", { forms: db.listForms(), submissions: db.listFormSubmissions() });
    res.json({ synced, totalMeta: metaFlows.length });
  } catch (err) {
    res.status(502).json({
      error: err.response?.data?.error?.message || err.message,
    });
  }
});

// Send an agent reply (persists to DB, sends via Meta Cloud API, emits live event)
app.post("/api/conversations/:id/reply", async (req, res) => {
  const id = Number(req.params.id);
  const text = String(req.body?.text || "").trim();
  if (!text) return res.status(400).json({ error: "Reply text is required" });

  const conv = db.getConversationById(id);
  if (!conv) return res.status(404).json({ error: "Conversation not found" });

  const sendResult = await sendWhatsAppText(conv.phone, text);
  const { message, conversation } = db.addMessage({
    conversationId: id,
    waMessageId: sendResult.waMessageId,
    direction: "outbound",
    senderType: "agent",
    type: "text",
    body: text,
    status: sendResult.deliveredViaMeta ? "sent" : "delivered",
  });

  io.emit("message:new", { message, conversation });
  res.json({
    message,
    conversation,
    meta: {
      deliveredViaMeta: sendResult.deliveredViaMeta,
      error: sendResult.error || null,
    },
  });
});

// Start a new chat or simulate an incoming WhatsApp message from a user
app.post("/api/simulate-inbound", (req, res) => {
  const phone = String(req.body?.phone || "").trim();
  const name = String(req.body?.name || "").trim();
  const text = String(req.body?.text || "").trim();

  if (!phone || !text) {
    return res.status(400).json({ error: "phone and text are required" });
  }

  const { conversation: conv } = db.upsertContactAndConversation({ phone, name });
  const inbound = db.addMessage({
    conversationId: conv.id,
    waMessageId: `sim_in_${Date.now()}`,
    direction: "inbound",
    senderType: "user",
    type: "text",
    body: text,
    status: "read",
  });

  io.emit("message:new", inbound);

  let botReply = null;
  if (inbound.conversation.bot_enabled) {
    const autoText =
      "Thanks for messaging MOSTECH! Our team has received your message and will assist you shortly. 🌐 https://mostech.ae/";
    botReply = db.addMessage({
      conversationId: conv.id,
      waMessageId: `sim_bot_${Date.now()}`,
      direction: "outbound",
      senderType: "bot",
      type: "text",
      body: autoText,
      status: "delivered",
    });
    io.emit("message:new", botReply);
  }

  res.json({ inbound, botReply });
});

// Meta Message Templates endpoints
app.get("/api/templates", (_req, res) => {
  res.json(db.listTemplates());
});

app.post("/api/templates/sync", async (_req, res) => {
  const result = await fetchMetaTemplates();
  if (!result.ok) {
    return res.status(502).json({ error: result.error || "Failed to fetch Meta templates" });
  }
  let syncedCount = 0;
  for (const t of result.templates) {
    const saved = db.upsertTemplateFromMeta(t);
    if (saved) syncedCount++;
  }
  const templates = db.listTemplates();
  io.emit("templates:updated", templates);
  res.json({ syncedCount, templates });
});

app.post("/api/templates", async (req, res) => {
  const rawName = String(req.body?.name || "").trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
  const bodyText = String(req.body?.bodyText || "").trim();
  if (!rawName || !bodyText) {
    return res.status(400).json({ error: "Template name and body text are required" });
  }

  const templateType = req.body?.templateType || "standard";
  const language = req.body?.language || "en";
  const category = String(req.body?.category || "UTILITY").toUpperCase();
  const headerType = req.body?.headerType || "NONE";
  const headerValue = req.body?.headerValue || "";
  const footerText = req.body?.footerText || "";
  const buttons = Array.isArray(req.body?.buttons) ? req.body.buttons : [];
  const cards = Array.isArray(req.body?.cards) ? req.body.cards : [];
  const variables = req.body?.variables || {};

  const metaRes =
    templateType === "carousel"
      ? { submittedToMeta: false, error: "Carousel ready for instant WhatsApp sending" }
      : await submitMetaTemplate({
          name: rawName,
          language,
          category,
          headerType,
          headerValue,
          bodyText,
          footerText,
          buttons,
          variables,
        });

  const saved = db.createTemplate({
    name: rawName,
    templateType,
    language,
    category,
    headerType,
    headerValue,
    bodyText,
    footerText,
    buttons,
    cards,
    variables,
    metaTemplateId: metaRes.metaTemplateId || null,
    status: metaRes.submittedToMeta ? metaRes.status : "LOCAL",
  });

  io.emit("templates:updated", db.listTemplates());
  res.status(201).json({
    ...saved,
    submittedToMeta: metaRes.submittedToMeta,
    metaError: metaRes.error || null,
  });
});

app.delete("/api/templates/:id", (req, res) => {
  db.deleteTemplate(Number(req.params.id));
  io.emit("templates:updated", db.listTemplates());
  res.json({ ok: true });
});

app.post("/api/templates/:id/send", async (req, res) => {
  const id = Number(req.params.id);
  const phone = String(req.body?.phone || "").trim();
  const name = String(req.body?.name || "").trim();
  if (!phone) return res.status(400).json({ error: "Recipient phone is required" });

  const tpl = db.getTemplateById(id);
  if (!tpl) return res.status(404).json({ error: "Template not found" });

  const isCarousel = tpl.template_type === "carousel" && (tpl.cards || []).length >= 2;
  const sendResult = isCarousel
    ? await sendInteractiveCarousel({
        to: phone,
        bodyText: tpl.body_text,
        cards: tpl.cards,
        variables: tpl.variables,
      })
    : await sendInteractiveTemplate({
        to: phone,
        templateName: tpl.name,
        language: tpl.language,
        metaTemplateId: tpl.meta_template_id,
        headerType: tpl.header_type,
        headerValue: tpl.header_value,
        bodyText: tpl.body_text,
        footerText: tpl.footer_text,
        buttons: tpl.buttons,
        variables: tpl.variables,
      });

  const { conversation } = db.upsertContactAndConversation({ phone, name });
  const msgBody = isCarousel
    ? JSON.stringify({
        intro: sendResult.resolvedBody || tpl.body_text,
        cards: tpl.cards.map((c) => ({
          image: c.imageUrl,
          body: c.body,
          ctaText: c.buttons?.[0]?.text || "Discover More",
          ctaUrl: c.buttons?.[0]?.value || "https://mostech.ae/",
        })),
      })
    : sendResult.resolvedBody || tpl.body_text;

  const saved = db.addMessage({
    conversationId: conversation.id,
    waMessageId: sendResult.waMessageId,
    direction: "outbound",
    senderType: "agent",
    type: isCarousel ? "carousel" : "interactive",
    body: msgBody,
    previewText: isCarousel ? `${tpl.name} (${tpl.cards.length} cards)` : null,
    status: sendResult.deliveredViaMeta ? "sent" : "delivered",
  });

  io.emit("message:new", saved);
  res.json({
    ok: true,
    deliveredViaMeta: sendResult.deliveredViaMeta,
    error: sendResult.error || null,
  });
});

// Contacts & Label-based Campaigns endpoints
app.get("/api/contacts", (req, res) => {
  const { label = "all", search = "" } = req.query;
  res.json(db.listContacts({ labelFilter: label, search }));
});

app.post("/api/contacts", (req, res) => {
  const phone = String(req.body?.phone || "").trim();
  const name = String(req.body?.name || "").trim();
  const labelId = req.body?.label_id ? Number(req.body.label_id) : null;
  if (!phone) return res.status(400).json({ error: "Phone is required" });

  const { conversation } = db.upsertContactAndConversation({ phone, name });
  const updated = labelId
    ? db.updateConversationLabel(conversation.id, labelId)
    : db.getConversationById(conversation.id);
  io.emit("conversation:updated", updated);
  res.status(201).json(updated);
});

app.get("/api/campaigns", (_req, res) => {
  res.json(db.listCampaigns());
});

app.post("/api/campaigns/send", async (req, res) => {
  const name = String(req.body?.name || "").trim() || `Campaign ${new Date().toLocaleDateString()}`;
  const targetLabel = String(req.body?.targetLabel || "all");
  const contentType = String(req.body?.contentType || "text");
  const contentId = req.body?.contentId ? Number(req.body.contentId) : null;
  const textBody = String(req.body?.textBody || "").trim();

  const recipients = db.listContacts({ labelFilter: targetLabel });
  if (recipients.length === 0) {
    return res.status(400).json({ error: "No contacts found in this label group" });
  }

  let form = null;
  let tpl = null;
  let preview = textBody;

  if (contentType === "form") {
    form = db.getFormById(contentId);
    if (!form) return res.status(404).json({ error: "Selected form not found" });
    preview = `Form: ${form.name}`;
  } else if (contentType === "template") {
    tpl = db.getTemplateById(contentId);
    if (!tpl) return res.status(404).json({ error: "Selected template not found" });
    preview = `Template: ${tpl.name}`;
  } else if (!textBody) {
    return res.status(400).json({ error: "Message text is required" });
  }

  let sentCount = 0;
  let failedCount = 0;

  for (const r of recipients) {
    let sendResult;
    let msgType = "text";
    let msgBody = textBody;
    let previewText = null;

    if (contentType === "form" && form) {
      sendResult = await sendWhatsAppFlow({
        to: r.phone,
        flowId: form.flow_id,
        headerText: form.name,
        bodyText: form.intro_text || "Please click below to fill out our form.",
        ctaText: "Fill Form",
        isDraft: form.status === "DRAFT",
      });
      msgBody = `[WhatsApp Form: ${form.name}] (Flow ID: ${form.flow_id})`;
      if (!sendResult.deliveredViaMeta) {
        const publicBase = (process.env.PUBLIC_URL || `http://localhost:${process.env.DASHBOARD_PORT || 4000}`).replace(/\/$/, "");
        const formUrl = `${publicBase}/form/${form.id}?phone=${encodeURIComponent(r.phone)}&name=${encodeURIComponent(r.name || "")}`;
        sendResult = await sendWhatsAppCtaUrl({
          to: r.phone,
          headerText: form.name,
          bodyText: form.intro_text || "Please tap the button below to fill out our form.",
          ctaText: "Fill Form",
          url: formUrl,
        });
        msgBody = `[Form Link: ${form.name}] ${formUrl}`;
      }
    } else if (contentType === "template" && tpl) {
      const isCarousel = tpl.template_type === "carousel" && (tpl.cards || []).length >= 2;
      sendResult = isCarousel
        ? await sendInteractiveCarousel({
            to: r.phone,
            bodyText: tpl.body_text,
            cards: tpl.cards,
            variables: tpl.variables,
          })
        : await sendInteractiveTemplate({
            to: r.phone,
            templateName: tpl.name,
            language: tpl.language,
            metaTemplateId: tpl.meta_template_id,
            headerType: tpl.header_type,
            headerValue: tpl.header_value,
            bodyText: tpl.body_text,
            footerText: tpl.footer_text,
            buttons: tpl.buttons,
            variables: tpl.variables,
          });
      msgType = isCarousel ? "carousel" : "interactive";
      msgBody = isCarousel
        ? JSON.stringify({
            intro: sendResult.resolvedBody || tpl.body_text,
            cards: tpl.cards.map((c) => ({
              image: c.imageUrl,
              body: c.body,
              ctaText: c.buttons?.[0]?.text || "Discover More",
              ctaUrl: c.buttons?.[0]?.value || "https://mostech.ae/",
            })),
          })
        : sendResult.resolvedBody || tpl.body_text;
      previewText = isCarousel ? `${tpl.name} (${tpl.cards.length} cards)` : null;
    } else {
      sendResult = await sendWhatsAppText(r.phone, textBody);
    }

    if (sendResult.deliveredViaMeta) sentCount++;
    else {
      failedCount++;
      console.error(`[Campaign] Failed to send to ${r.phone}:`, sendResult.error);
    }

    const savedMsg = db.addMessage({
      conversationId: r.conversation_id,
      waMessageId: sendResult.waMessageId,
      direction: "outbound",
      senderType: "agent",
      type: msgType,
      body: msgBody,
      previewText,
      status: sendResult.deliveredViaMeta ? "sent" : "failed",
    });
    io.emit("message:new", savedMsg);
  }

  const campaign = db.createCampaign({
    name,
    targetLabel,
    contentType,
    contentId,
    messagePreview: preview,
    totalCount: recipients.length,
    sentCount,
    failedCount,
  });

  io.emit("campaigns:updated", db.listCampaigns());
  res.status(201).json(campaign);
});

// Log an outbound bot reply sent by the main chatbot server (non-blocking)
app.post("/api/log-bot-reply", (req, res) => {
  const phone = String(req.body?.phone || "").trim();
  const body = String(req.body?.body || "").trim();
  const type = String(req.body?.type || "interactive").trim();
  const waMessageId = req.body?.waMessageId || null;

  if (!phone || !body) {
    return res.status(400).json({ error: "phone and body are required" });
  }

  const previewText =
    type === "carousel" ? "MOSTECH Services Carousel (5 cards)" : body;

  const { conversation } = db.upsertContactAndConversation({ phone });
  const saved = db.addMessage({
    conversationId: conversation.id,
    waMessageId,
    direction: "outbound",
    senderType: "bot",
    type,
    body,
    previewText,
    status: "sent",
  });

  io.emit("message:new", saved);
  res.json(saved);
});

function handleWebhookPayload(req, res) {
  res.sendStatus(200);
  try {
    const value = req.body?.entry?.[0]?.changes?.[0]?.value;
    const statusUpdate = value?.statuses?.[0];
    if (statusUpdate) {
      const updated = db.updateMessageStatus(statusUpdate.id, statusUpdate.status);
      if (updated) io.emit("message:status", updated);
      return;
    }

    const message = value?.messages?.[0];
    if (!message) return;

    const contactName = value?.contacts?.[0]?.profile?.name || "";
    let bodyText =
      message.text?.body ||
      message.interactive?.button_reply?.title ||
      message.interactive?.list_reply?.title ||
      `[${message.type}]`;

    // Capture native WhatsApp Flow (nfm_reply) submissions
    if (message.interactive?.type === "nfm_reply" && message.interactive?.nfm_reply?.response_json) {
      try {
        const answers = JSON.parse(message.interactive.nfm_reply.response_json);
        bodyText = `Form Submission:\n${Object.entries(answers)
          .map(([k, v]) => `• ${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
          .join("\n")}`;

        const allForms = db.listForms();
        if (allForms.length > 0) {
          db.addFormSubmission({
            formId: allForms[0].id,
            phone: message.from,
            contactName,
            answers,
          });
          io.emit("forms:updated", {
            forms: db.listForms(),
            submissions: db.listFormSubmissions(),
          });
        }
      } catch {
        bodyText = message.interactive.nfm_reply.response_json;
      }
    }

    const { conversation } = db.upsertContactAndConversation({
      phone: message.from,
      name: contactName,
    });
    const saved = db.addMessage({
      conversationId: conversation.id,
      waMessageId: message.id,
      direction: "inbound",
      senderType: "user",
      type: message.type || "text",
      body: bodyText,
      status: "read",
    });
    io.emit("message:new", saved);
  } catch (err) {
    console.error("Webhook processing error:", err.message);
  }
}

app.post("/api/log-webhook", handleWebhookPayload);

if (standalone) {
  app.get("/webhook", (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];
    if (mode === "subscribe" && token === process.env.VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.sendStatus(403);
  });
  app.post("/webhook", handleWebhookPayload);
}

// Hosted Web Form routes (GET/POST /form/:id)
app.get("/form/:id", (req, res) => {
  const form = db.getFormById(Number(req.params.id));
  if (!form) return res.status(404).send("Form not found");

  res.send(
    renderFormHtml(form, {
      phone: String(req.query.phone || ""),
      name: String(req.query.name || ""),
    })
  );
});

app.post("/form/:id", (req, res) => {
  const form = db.getFormById(Number(req.params.id));
  if (!form) return res.status(404).send("Form not found");

  const phone = String(req.body._phone || "Unknown").trim();
  const contactName = String(req.body._name || "").trim();
  const answers = {};
  (form.fields || []).forEach((f, idx) => {
    const key = `field_${idx}`;
    if (req.body[key] !== undefined) {
      answers[f.label || key] = req.body[key];
    }
  });

  db.addFormSubmission({ formId: form.id, phone, contactName, answers });
  io.emit("forms:updated", { forms: db.listForms(), submissions: db.listFormSubmissions() });

  if (phone && phone !== "Unknown") {
    const { conversation } = db.upsertContactAndConversation({ phone, name: contactName });
    const summary = Object.entries(answers)
      .map(([k, v]) => `• ${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
      .join("\n");
    const savedMsg = db.addMessage({
      conversationId: conversation.id,
      waMessageId: `form_sub_${Date.now()}`,
      direction: "inbound",
      senderType: "user",
      type: "text",
      body: `Form Submitted (${form.name}):\n${summary}`,
      status: "read",
    });
    io.emit("message:new", savedMsg);
  }

  res.send(renderFormHtml(form, { phone, name: contactName, submitted: true }));
});

  // Serve built React frontend (Express 4 & Express 5 compatible)
  const clientDist = path.join(__dirname, "../client/dist");
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (
      req.method === "GET" &&
      !req.path.startsWith("/api") &&
      !req.path.startsWith("/webhook") &&
      !req.path.startsWith("/form")
    ) {
      return res.sendFile(path.join(clientDist, "index.html"));
    }
    next();
  });
}

if (require.main === module) {
  const app = express();
  const server = http.createServer(app);
  app.use(cors());
  app.use(express.json({ limit: "10mb" }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));
  attachDashboard(app, server, { standalone: true });

  const PORT = process.env.DASHBOARD_PORT || 4000;
  server.listen(PORT, () => {
    console.log(`💬 Dashboard running on http://localhost:${PORT}`);
  });
}

module.exports = { attachDashboard };
