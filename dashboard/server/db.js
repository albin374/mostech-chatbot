const fs = require("fs");
const path = require("path");
const { DatabaseSync } = require("node:sqlite");

const DB_PATH = path.join(__dirname, "dashboard.db");
const SCHEMA_PATH = path.join(__dirname, "schema.sql");

const db = new DatabaseSync(DB_PATH);
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

const schemaSql = fs.readFileSync(SCHEMA_PATH, "utf8");
db.exec(schemaSql);

// Safe migration for existing DBs that predate label_id / cards_json
const convCols = db.prepare("PRAGMA table_info(conversations)").all();
if (!convCols.some((c) => c.name === "label_id")) {
  db.exec("ALTER TABLE conversations ADD COLUMN label_id INTEGER");
}
const tplCols = db.prepare("PRAGMA table_info(meta_templates)").all();
if (!tplCols.some((c) => c.name === "cards_json")) {
  db.exec("ALTER TABLE meta_templates ADD COLUMN cards_json TEXT NOT NULL DEFAULT '[]'");
}

const AVATAR_COLORS = [
  "#e04f44",
  "#2ba84a",
  "#7b5a44",
  "#00897b",
  "#d93829",
  "#5c6bc0",
  "#ef6c00",
];

function pickColor(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function seedIfEmpty() {
  const row = db.prepare("SELECT COUNT(*) AS cnt FROM contacts").get();
  if (row.cnt > 0) return;

  const now = Date.now();
  const iso = (offsetMs) => new Date(now + offsetMs).toISOString();

  const insertContact = db.prepare(
    "INSERT INTO contacts (phone, name, avatar_color, created_at, updated_at) VALUES (?, ?, ?, ?, ?)"
  );
  const insertConv = db.prepare(
    "INSERT INTO conversations (contact_id, channel, last_message_text, last_message_at, unread_count, bot_enabled) VALUES (?, ?, ?, ?, ?, ?)"
  );
  const insertMsg = db.prepare(
    "INSERT INTO messages (conversation_id, wa_message_id, direction, sender_type, type, body, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  );

  const contactsData = [
    {
      phone: "+971500000001",
      name: "Sample Customer",
      color: "#e04f44",
      unread: 0,
      bot: 1,
      messages: [
        { dir: "inbound", sender: "user", body: "Hi", status: "read", at: iso(-86400000 + 3600000) },
        {
          dir: "outbound",
          sender: "bot",
          body: "Welcome to MOSTECH! Discover our Website Design, SEO, Custom Software & AI WhatsApp Chatbot solutions.",
          status: "read",
          at: iso(-86400000 + 3660000),
        },
        { dir: "outbound", sender: "agent", body: "hi, how can we help you today?", status: "read", at: iso(-1200000) },
      ],
    },
    {
      phone: "+919679502039",
      name: "Babu Nair",
      color: "#2ba84a",
      unread: 2,
      bot: 1,
      messages: [
        { dir: "inbound", sender: "user", body: "button", status: "read", at: iso(-172800000) },
        { dir: "inbound", sender: "user", body: "I want details on AI WhatsApp Chatbot pricing", status: "read", at: iso(-3600000) },
      ],
    },
    {
      phone: "+919952544779",
      name: "Arjun Menon",
      color: "#7b5a44",
      unread: 0,
      bot: 1,
      messages: [
        { dir: "inbound", sender: "user", body: "Hello", status: "read", at: iso(-259200000) },
        { dir: "outbound", sender: "bot", body: "Welcome to MOSTECH! Visit https://mostech.ae/ for more.", status: "delivered", at: iso(-259100000) },
      ],
    },
    {
      phone: "+919944514567",
      name: "Suresh Kumar",
      color: "#00897b",
      unread: 1,
      bot: 1,
      messages: [
        { dir: "inbound", sender: "user", body: "9074797422", status: "read", at: iso(-432000000) },
      ],
    },
    {
      phone: "+918754561858",
      name: "Nikhil Raj",
      color: "#d93829",
      unread: 0,
      bot: 0,
      messages: [
        { dir: "inbound", sender: "user", body: "button", status: "read", at: iso(-518400000) },
        { dir: "outbound", sender: "agent", body: "Our team will call you shortly.", status: "read", at: iso(-518000000) },
      ],
    },
    {
      phone: "+918870678769",
      name: "Priya Sharma",
      color: "#e04f44",
      unread: 0,
      bot: 1,
      messages: [
        { dir: "outbound", sender: "bot", body: "Welcome to MOSTECH! How can we assist your business?", status: "delivered", at: iso(-604800000) },
      ],
    },
  ];

  for (const item of contactsData) {
    const firstAt = item.messages[0].at;
    const lastMsg = item.messages[item.messages.length - 1];
    const cRes = insertContact.run(item.phone, item.name, item.color, firstAt, lastMsg.at);
    const convRes = insertConv.run(
      cRes.lastInsertRowid,
      "Meta",
      lastMsg.body,
      lastMsg.at,
      item.unread,
      item.bot
    );
    for (const m of item.messages) {
      insertMsg.run(
        convRes.lastInsertRowid,
        null,
        m.dir,
        m.sender,
        "text",
        m.body,
        m.status,
        m.at
      );
    }
  }
}

function listConversations({ filter = "all", search = "" } = {}) {
  let sql = `
    SELECT
      c.id,
      c.contact_id,
      ct.phone,
      ct.name,
      ct.avatar_color,
      c.channel,
      c.last_message_text,
      c.last_message_at,
      c.unread_count,
      c.bot_enabled,
      c.label_id
    FROM conversations c
    JOIN contacts ct ON ct.id = c.contact_id
    WHERE 1 = 1
  `;
  const params = [];

  if (filter === "unread") {
    sql += " AND c.unread_count > 0";
  } else if (filter === "read") {
    sql += " AND c.unread_count = 0";
  }

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    sql += " AND (ct.phone LIKE ? OR ct.name LIKE ? OR c.last_message_text LIKE ?)";
    params.push(q, q, q);
  }

  sql += " ORDER BY c.last_message_at DESC";
  return db.prepare(sql).all(...params);
}

function getConversationById(id) {
  return db
    .prepare(
      `SELECT
        c.id, c.contact_id, ct.phone, ct.name, ct.avatar_color,
        c.channel, c.last_message_text, c.last_message_at, c.unread_count, c.bot_enabled, c.label_id
      FROM conversations c
      JOIN contacts ct ON ct.id = c.contact_id
      WHERE c.id = ?`
    )
    .get(id);
}

function getMessages(conversationId) {
  return db
    .prepare(
      `SELECT id, conversation_id, wa_message_id, direction, sender_type, type, body, status, created_at
       FROM messages
       WHERE conversation_id = ?
       ORDER BY created_at ASC, id ASC`
    )
    .all(conversationId);
}

function markConversationRead(conversationId) {
  db.prepare("UPDATE conversations SET unread_count = 0 WHERE id = ?").run(conversationId);
  return getConversationById(conversationId);
}

function toggleBot(conversationId, enabled) {
  db.prepare("UPDATE conversations SET bot_enabled = ? WHERE id = ?").run(
    enabled ? 1 : 0,
    conversationId
  );
  return getConversationById(conversationId);
}

function upsertContactAndConversation({ phone, name = "" }) {
  const normalized = phone.startsWith("+") ? phone : `+${phone.replace(/[^\d]/g, "")}`;
  let contact = db.prepare("SELECT * FROM contacts WHERE phone = ?").get(normalized);
  const now = new Date().toISOString();

  if (!contact) {
    const res = db
      .prepare(
        "INSERT INTO contacts (phone, name, avatar_color, created_at, updated_at) VALUES (?, ?, ?, ?, ?)"
      )
      .run(normalized, name || normalized, pickColor(normalized), now, now);
    contact = db.prepare("SELECT * FROM contacts WHERE id = ?").get(res.lastInsertRowid);
  } else if (name && name !== contact.name && contact.name === contact.phone) {
    db.prepare("UPDATE contacts SET name = ?, updated_at = ? WHERE id = ?").run(
      name,
      now,
      contact.id
    );
    contact.name = name;
  }

  let conv = db.prepare("SELECT * FROM conversations WHERE contact_id = ?").get(contact.id);
  if (!conv) {
    const res = db
      .prepare(
        "INSERT INTO conversations (contact_id, channel, last_message_text, last_message_at, unread_count, bot_enabled) VALUES (?, 'Meta', '', ?, 0, 1)"
      )
      .run(contact.id, now);
    conv = db.prepare("SELECT * FROM conversations WHERE id = ?").get(res.lastInsertRowid);
  }

  return { contact, conversation: conv };
}

function addMessage({
  conversationId,
  waMessageId = null,
  direction,
  senderType,
  type = "text",
  body,
  previewText = null,
  status = "sent",
}) {
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO messages (conversation_id, wa_message_id, direction, sender_type, type, body, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(conversationId, waMessageId, direction, senderType, type, body, status, now);

  const unreadDelta = direction === "inbound" ? 1 : 0;
  db.prepare(
    `UPDATE conversations
     SET last_message_text = ?, last_message_at = ?, unread_count = unread_count + ?
     WHERE id = ?`
  ).run(previewText || body, now, unreadDelta, conversationId);

  const message = db
    .prepare("SELECT * FROM messages WHERE id = ?")
    .get(res.lastInsertRowid);
  const conversation = getConversationById(conversationId);
  return { message, conversation };
}

function updateMessageStatus(waMessageId, status) {
  if (!waMessageId) return null;
  db.prepare("UPDATE messages SET status = ? WHERE wa_message_id = ?").run(status, waMessageId);
  return db.prepare("SELECT * FROM messages WHERE wa_message_id = ?").get(waMessageId);
}

function listLabels() {
  return db
    .prepare("SELECT id, name, color, sort_order FROM labels ORDER BY sort_order ASC, id ASC")
    .all();
}

function createLabel({ name, color = "#00a878" }) {
  const maxOrder = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS m FROM labels").get().m;
  const res = db
    .prepare("INSERT INTO labels (name, color, sort_order) VALUES (?, ?, ?)")
    .run(name.trim(), color, maxOrder + 1);
  return db.prepare("SELECT id, name, color, sort_order FROM labels WHERE id = ?").get(res.lastInsertRowid);
}

function deleteLabel(id) {
  db.prepare("UPDATE conversations SET label_id = NULL WHERE label_id = ?").run(id);
  db.prepare("DELETE FROM labels WHERE id = ?").run(id);
}

function updateConversationLabel(conversationId, labelId) {
  db.prepare("UPDATE conversations SET label_id = ? WHERE id = ?").run(
    labelId === null || labelId === undefined ? null : Number(labelId),
    conversationId
  );
  return getConversationById(conversationId);
}

function listForms() {
  return db
    .prepare("SELECT * FROM wa_forms ORDER BY created_at DESC, id DESC")
    .all()
    .map((f) => ({
      ...f,
      fields: JSON.parse(f.fields_json || "[]"),
    }));
}

function getFormById(id) {
  const f = db.prepare("SELECT * FROM wa_forms WHERE id = ?").get(id);
  if (!f) return null;
  return { ...f, fields: JSON.parse(f.fields_json || "[]") };
}

function createForm({
  name,
  flowId = null,
  status = "PUBLISHED",
  categories = "LEAD_GENERATION, OTHER",
  introText = "",
  fields = [],
  ctaText = "Submit",
}) {
  const generatedFlowId =
    flowId || String(Math.floor(100000000000000 + Math.random() * 899999999999999));
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO wa_forms (name, flow_id, status, categories, intro_text, fields_json, cta_text, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name.trim(),
      generatedFlowId,
      status === "DRAFT" ? "DRAFT" : "PUBLISHED",
      categories,
      introText,
      JSON.stringify(fields),
      ctaText || "Submit",
      now
    );
  return getFormById(res.lastInsertRowid);
}

function updateFormStatus(id, status) {
  const next = status === "DRAFT" ? "DRAFT" : "PUBLISHED";
  db.prepare("UPDATE wa_forms SET status = ? WHERE id = ?").run(next, id);
  return getFormById(id);
}

function deleteForm(id) {
  db.prepare("DELETE FROM wa_forms WHERE id = ?").run(id);
}

function listFormSubmissions() {
  return db
    .prepare(
      `SELECT s.*, f.name AS form_name, f.flow_id
       FROM wa_form_submissions s
       JOIN wa_forms f ON f.id = s.form_id
       ORDER BY s.created_at DESC, s.id DESC`
    )
    .all()
    .map((s) => ({
      ...s,
      answers: JSON.parse(s.answers_json || "{}"),
    }));
}

function addFormSubmission({ formId, phone, contactName = "", answers = {} }) {
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO wa_form_submissions (form_id, phone, contact_name, answers_json, created_at)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(formId, phone, contactName, JSON.stringify(answers), now);
  return db
    .prepare(
      `SELECT s.*, f.name AS form_name, f.flow_id
       FROM wa_form_submissions s
       JOIN wa_forms f ON f.id = s.form_id
       WHERE s.id = ?`
    )
    .get(res.lastInsertRowid);
}

function listTemplates() {
  return db
    .prepare("SELECT * FROM meta_templates ORDER BY created_at DESC, id DESC")
    .all()
    .map((t) => ({
      ...t,
      buttons: JSON.parse(t.buttons_json || "[]"),
      cards: JSON.parse(t.cards_json || "[]"),
      variables: JSON.parse(t.variables_json || "{}"),
    }));
}

function getTemplateById(id) {
  const t = db.prepare("SELECT * FROM meta_templates WHERE id = ?").get(id);
  if (!t) return null;
  return {
    ...t,
    buttons: JSON.parse(t.buttons_json || "[]"),
    cards: JSON.parse(t.cards_json || "[]"),
    variables: JSON.parse(t.variables_json || "{}"),
  };
}

function createTemplate({
  name,
  templateType = "standard",
  language = "en",
  category = "UTILITY",
  headerType = "NONE",
  headerValue = "",
  bodyText = "",
  footerText = "",
  buttons = [],
  cards = [],
  variables = {},
  metaTemplateId = null,
  status = "PENDING",
}) {
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO meta_templates
       (name, template_type, language, category, header_type, header_value, body_text, footer_text, buttons_json, cards_json, variables_json, meta_template_id, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      name.trim(),
      templateType,
      language,
      category,
      headerType,
      headerValue,
      bodyText,
      footerText,
      JSON.stringify(buttons),
      JSON.stringify(cards),
      JSON.stringify(variables),
      metaTemplateId,
      status,
      now
    );
  const row = db.prepare("SELECT * FROM meta_templates WHERE id = ?").get(res.lastInsertRowid);
  return {
    ...row,
    buttons: JSON.parse(row.buttons_json || "[]"),
    cards: JSON.parse(row.cards_json || "[]"),
    variables: JSON.parse(row.variables_json || "{}"),
  };
}

function upsertTemplateFromMeta(metaTpl) {
  const name = String(metaTpl?.name || "").trim();
  const language = String(metaTpl?.language || "en").trim();
  if (!name) return null;

  const existing = db
    .prepare(
      "SELECT * FROM meta_templates WHERE meta_template_id = ? OR (name = ? AND language = ?)"
    )
    .get(metaTpl.id || "", name, language);

  if (existing) {
    db.prepare(
      "UPDATE meta_templates SET meta_template_id = ?, status = ? WHERE id = ?"
    ).run(metaTpl.id || existing.meta_template_id, metaTpl.status || existing.status, existing.id);
    return getTemplateById(existing.id);
  }

  const comps = Array.isArray(metaTpl.components) ? metaTpl.components : [];
  const headerComp = comps.find((c) => c.type === "HEADER");
  const bodyComp = comps.find((c) => c.type === "BODY");
  const footerComp = comps.find((c) => c.type === "FOOTER");
  const buttonsComp = comps.find((c) => c.type === "BUTTONS");

  const headerType = headerComp?.format || "NONE";
  const headerValue = headerType === "TEXT" ? headerComp?.text || "" : "";
  const bodyText = bodyComp?.text || "";
  const footerText = footerComp?.text || "";
  const buttons = (buttonsComp?.buttons || []).map((b) => ({
    type: b.type || "QUICK_REPLY",
    text: b.text || "",
    value: b.url || b.phone_number || "",
  }));

  return createTemplate({
    name,
    templateType: "standard",
    language,
    category: metaTpl.category || "UTILITY",
    headerType,
    headerValue,
    bodyText,
    footerText,
    buttons,
    cards: [],
    variables: {},
    metaTemplateId: metaTpl.id || null,
    status: metaTpl.status || "APPROVED",
  });
}

function deleteTemplate(id) {
  db.prepare("DELETE FROM meta_templates WHERE id = ?").run(id);
}

function listContacts({ labelFilter = "all", search = "" } = {}) {
  let sql = `
    SELECT
      c.id AS conversation_id,
      ct.id AS contact_id,
      ct.phone,
      ct.name,
      ct.avatar_color,
      c.label_id,
      l.name AS label_name,
      l.color AS label_color,
      c.last_message_at,
      c.last_message_text
    FROM conversations c
    JOIN contacts ct ON ct.id = c.contact_id
    LEFT JOIN labels l ON l.id = c.label_id
    WHERE 1 = 1
  `;
  const params = [];

  if (labelFilter === "unlabeled") {
    sql += " AND c.label_id IS NULL";
  } else if (labelFilter !== "all" && labelFilter !== "") {
    sql += " AND c.label_id = ?";
    params.push(Number(labelFilter));
  }

  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    sql += " AND (ct.phone LIKE ? OR ct.name LIKE ?)";
    params.push(q, q);
  }

  sql += " ORDER BY c.last_message_at DESC";
  return db.prepare(sql).all(...params);
}

function listCampaigns() {
  return db.prepare("SELECT * FROM campaigns ORDER BY created_at DESC, id DESC").all();
}

function createCampaign({
  name,
  targetLabel = "all",
  contentType = "text",
  contentId = null,
  messagePreview = "",
  totalCount = 0,
  sentCount = 0,
  failedCount = 0,
}) {
  const now = new Date().toISOString();
  const res = db
    .prepare(
      `INSERT INTO campaigns (name, target_label, content_type, content_id, message_preview, total_count, sent_count, failed_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(name, String(targetLabel), contentType, contentId, messagePreview, totalCount, sentCount, failedCount, now);
  return db.prepare("SELECT * FROM campaigns WHERE id = ?").get(res.lastInsertRowid);
}

module.exports = {
  listConversations,
  getConversationById,
  getMessages,
  markConversationRead,
  toggleBot,
  upsertContactAndConversation,
  addMessage,
  updateMessageStatus,
  listLabels,
  createLabel,
  deleteLabel,
  updateConversationLabel,
  listForms,
  getFormById,
  createForm,
  updateFormStatus,
  deleteForm,
  listFormSubmissions,
  addFormSubmission,
  listTemplates,
  getTemplateById,
  createTemplate,
  upsertTemplateFromMeta,
  deleteTemplate,
  listContacts,
  listCampaigns,
  createCampaign,
};
