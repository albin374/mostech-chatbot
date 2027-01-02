const fs = require("fs");
const path = require("path");
const axios = require("axios");

function normalizePhone(phone) {
  return String(phone || "").replace(/[^\d]/g, "");
}

async function sendWhatsAppText(to, text) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    return {
      deliveredViaMeta: false,
      waMessageId: `local_${Date.now()}`,
      note: "Missing WHATSAPP_TOKEN or PHONE_NUMBER_ID; saved locally.",
    };
  }

  const url = `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`;
  try {
    const response = await axios.post(
      url,
      {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalizePhone(to),
        type: "text",
        text: {
          preview_url: true,
          body: text,
        },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      }
    );

    const waMessageId = response.data?.messages?.[0]?.id || `meta_${Date.now()}`;
    return { deliveredViaMeta: true, waMessageId };
  } catch (err) {
    const metaErr = err.response?.data?.error?.message || err.message;
    return {
      deliveredViaMeta: false,
      waMessageId: `local_${Date.now()}`,
      error: metaErr,
    };
  }
}

function buildMetaFlowJson({ name, introText, fields = [], ctaText = "Submit" }) {
  const formChildren = [];
  const payload = {};

  if (introText) {
    formChildren.push({
      type: "TextBody",
      text: String(introText).slice(0, 4096),
    });
  }

  fields.forEach((f, idx) => {
    const key = `field_${idx}`;
    const label = String(f.label || `Field ${idx + 1}`).slice(0, 80);
    const required = Boolean(f.required);

    if (f.type === "paragraph") {
      formChildren.push({ type: "TextBody", text: String(f.label || "").slice(0, 4096) });
      return;
    }
    if (f.type === "caption") {
      formChildren.push({ type: "TextCaption", text: String(f.label || "").slice(0, 409) });
      return;
    }

    payload[key] = `\${form.${key}}`;

    if (f.type === "textarea") {
      formChildren.push({ type: "TextArea", name: key, label, required });
    } else if (f.type === "date") {
      formChildren.push({ type: "DatePicker", name: key, label, required });
    } else if (f.type === "dropdown" || f.type === "radio" || f.type === "checkbox") {
      const opts = (f.options || []).filter(Boolean);
      const dataSource = (opts.length ? opts : ["Option 1"]).map((o, oIdx) => ({
        id: `opt_${oIdx}`,
        title: String(o).slice(0, 30),
      }));
      const compType =
        f.type === "dropdown"
          ? "Dropdown"
          : f.type === "radio"
            ? "RadioButtonsGroup"
            : "CheckboxGroup";
      formChildren.push({
        type: compType,
        name: key,
        label,
        required,
        "data-source": dataSource,
      });
    } else {
      const inputType = ["email", "phone", "number", "password"].includes(f.type)
        ? f.type
        : "text";
      formChildren.push({
        type: "TextInput",
        name: key,
        label,
        required,
        "input-type": inputType,
      });
    }
  });

  if (formChildren.length === 0) {
    formChildren.push({ type: "TextBody", text: "Please submit this form." });
  }

  formChildren.push({
    type: "Footer",
    label: String(ctaText || "Submit").slice(0, 35),
    "on-click-action": {
      name: "complete",
      payload,
    },
  });

  return {
    version: "6.0",
    screens: [
      {
        id: "FORM_SCREEN",
        title: String(name || "Form").slice(0, 80),
        terminal: true,
        data: {},
        layout: {
          type: "SingleColumnLayout",
          children: [
            {
              type: "Form",
              name: "form",
              children: formChildren,
            },
          ],
        },
      },
    ],
  };
}

async function createAndPublishMetaFlow({
  name,
  categories = "LEAD_GENERATION, OTHER",
  introText = "",
  fields = [],
  ctaText = "Submit",
  publish = true,
}) {
  const token = process.env.WHATSAPP_TOKEN;
  const wabaId = process.env.WABA_ID;
  if (!token || !wabaId) {
    return { createdOnMeta: false, error: "Missing WHATSAPP_TOKEN or WABA_ID" };
  }

  const catList = String(categories)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  try {
    // 1. Create the Flow on Meta
    const createRes = await axios.post(
      `https://graph.facebook.com/v21.0/${wabaId}/flows`,
      {
        name,
        categories: catList.length ? catList : ["OTHER"],
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );

    const flowId = createRes.data?.id;
    if (!flowId) throw new Error("Meta did not return a Flow ID");

    // 2. Upload Flow JSON asset
    const flowJson = buildMetaFlowJson({ name, introText, fields, ctaText });
    const form = new FormData();
    form.append("name", "flow.json");
    form.append("asset_type", "FLOW_JSON");
    form.append(
      "file",
      new Blob([JSON.stringify(flowJson)], { type: "application/json" }),
      "flow.json"
    );

    await axios.post(`https://graph.facebook.com/v21.0/${flowId}/assets`, form, {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 15000,
    });

    // 3. Publish if requested (if blocked by Meta integrity check, keep real flowId in DRAFT)
    let finalStatus = "DRAFT";
    let publishWarning = null;
    if (publish) {
      try {
        await axios.post(
          `https://graph.facebook.com/v21.0/${flowId}/publish`,
          {},
          {
            headers: { Authorization: `Bearer ${token}` },
            timeout: 15000,
          }
        );
        finalStatus = "PUBLISHED";
      } catch (pubErr) {
        publishWarning =
          pubErr.response?.data?.error?.error_user_msg ||
          pubErr.response?.data?.error?.message ||
          pubErr.message;
      }
    }

    return { createdOnMeta: true, flowId, status: finalStatus, publishWarning };
  } catch (err) {
    const metaErr =
      err.response?.data?.error?.error_user_msg ||
      err.response?.data?.error?.message ||
      err.message;
    return { createdOnMeta: false, error: metaErr };
  }
}

async function sendWhatsAppFlow({
  to,
  flowId,
  headerText = "Form",
  bodyText = "Please click below to fill out our form.",
  ctaText = "Open Form",
  isDraft = false,
}) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    return {
      deliveredViaMeta: false,
      waMessageId: `local_${Date.now()}`,
      error: "Missing WHATSAPP_TOKEN or PHONE_NUMBER_ID",
    };
  }

  const parameters = {
    flow_message_version: "3",
    flow_id: String(flowId),
    flow_cta: String(ctaText || "Open Form").slice(0, 30),
    flow_action: "navigate",
    flow_action_payload: {
      screen: "FORM_SCREEN",
    },
  };
  if (isDraft) {
    parameters.mode = "draft";
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalizePhone(to),
        type: "interactive",
        interactive: {
          type: "flow",
          header: {
            type: "text",
            text: String(headerText || "Form").slice(0, 60),
          },
          body: {
            text: String(bodyText || "Please click below to fill out our form.").slice(0, 1024),
          },
          action: {
            name: "flow",
            parameters,
          },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      }
    );

    const waMessageId = response.data?.messages?.[0]?.id || `meta_${Date.now()}`;
    return { deliveredViaMeta: true, waMessageId };
  } catch (err) {
    const metaErr =
      err.response?.data?.error?.error_user_msg ||
      err.response?.data?.error?.message ||
      err.message;
    return {
      deliveredViaMeta: false,
      waMessageId: `local_${Date.now()}`,
      error: metaErr,
    };
  }
}

async function submitMetaTemplate({
  name,
  language = "en",
  category = "UTILITY",
  headerType = "NONE",
  headerValue = "",
  bodyText = "",
  footerText = "",
  buttons = [],
  variables = {},
}) {
  const token = process.env.WHATSAPP_TOKEN;
  const wabaId = process.env.WABA_ID;
  if (!token || !wabaId) {
    return { submittedToMeta: false, error: "Missing WHATSAPP_TOKEN or WABA_ID" };
  }

  const components = [];
  if (headerType === "TEXT" && headerValue.trim()) {
    components.push({
      type: "HEADER",
      format: "TEXT",
      text: headerValue.trim(),
    });
  } else if (["IMAGE", "VIDEO", "DOCUMENT"].includes(headerType)) {
    components.push({
      type: "HEADER",
      format: headerType,
    });
  }

  const bodyComponent = {
    type: "BODY",
    text: bodyText,
  };
  const varMatches = [...new Set(String(bodyText).match(/\{\{\d+\}\}/g) || [])].sort(
    (a, b) => Number(a.replace(/\D/g, "")) - Number(b.replace(/\D/g, ""))
  );
  if (varMatches.length > 0) {
    bodyComponent.example = {
      body_text: [varMatches.map((v) => String(variables[v] || "Sample"))],
    };
  }
  components.push(bodyComponent);

  if (footerText.trim()) {
    components.push({
      type: "FOOTER",
      text: footerText.trim(),
    });
  }

  if (Array.isArray(buttons) && buttons.length > 0) {
    const formattedBtns = buttons
      .filter((b) => b.text && b.text.trim())
      .map((b) => {
        if (b.type === "URL") {
          return { type: "URL", text: b.text.trim(), url: b.value || "https://mostech.ae/" };
        }
        if (b.type === "PHONE_NUMBER") {
          return {
            type: "PHONE_NUMBER",
            text: b.text.trim(),
            phone_number: b.value || "+971500000000",
          };
        }
        return { type: "QUICK_REPLY", text: b.text.trim() };
      });
    if (formattedBtns.length > 0) {
      components.push({ type: "BUTTONS", buttons: formattedBtns });
    }
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v21.0/${wabaId}/message_templates`,
      {
        name,
        language,
        category: String(category).toUpperCase(),
        components,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );

    return {
      submittedToMeta: true,
      metaTemplateId: response.data?.id || null,
      status: response.data?.status || "PENDING",
    };
  } catch (err) {
    const metaErr =
      err.response?.data?.error?.error_user_msg ||
      err.response?.data?.error?.message ||
      err.message;
    return { submittedToMeta: false, error: metaErr };
  }
}

async function sendWhatsAppCtaUrl({
  to,
  headerText = "Form",
  bodyText = "Please tap below to fill out our form.",
  ctaText = "Fill Form",
  url,
}) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    return {
      deliveredViaMeta: false,
      waMessageId: `local_${Date.now()}`,
      error: "Missing WHATSAPP_TOKEN or PHONE_NUMBER_ID",
    };
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalizePhone(to),
        type: "interactive",
        interactive: {
          type: "cta_url",
          header: {
            type: "text",
            text: String(headerText || "Form").slice(0, 60),
          },
          body: {
            text: String(bodyText || "Please tap below to fill out our form.").slice(0, 1024),
          },
          action: {
            name: "cta_url",
            parameters: {
              display_text: String(ctaText || "Fill Form").slice(0, 20),
              url,
            },
          },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      }
    );

    const waMessageId = response.data?.messages?.[0]?.id || `meta_${Date.now()}`;
    return { deliveredViaMeta: true, waMessageId };
  } catch (err) {
    const metaErr =
      err.response?.data?.error?.error_user_msg ||
      err.response?.data?.error?.message ||
      err.message;
    return {
      deliveredViaMeta: false,
      waMessageId: `local_${Date.now()}`,
      error: metaErr,
    };
  }
}

async function sendMetaTemplate({
  to,
  name,
  language = "en",
  headerType = "NONE",
  headerValue = "",
  bodyText = "",
  buttons = [],
  variables = {},
}) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.PHONE_NUMBER_ID;

  let resolvedBody = String(bodyText || "");
  for (const [k, v] of Object.entries(variables || {})) {
    resolvedBody = resolvedBody.split(k).join(String(v || k));
  }

  if (!token || !phoneNumberId || !name) {
    return { deliveredViaMeta: false, error: "Missing token, phoneNumberId, or template name" };
  }

  const components = [];
  if (headerType === "IMAGE" && String(headerValue || "").trim()) {
    try {
      const headerImage = await resolveImageMedia(headerValue.trim());
      if (headerImage) {
        components.push({
          type: "header",
          parameters: [{ type: "image", image: headerImage }],
        });
      }
    } catch (err) {
      return { deliveredViaMeta: false, error: `Image upload failed: ${err.message}` };
    }
  }

  const varMatches = [...new Set(String(bodyText).match(/\{\{\d+\}\}/g) || [])].sort(
    (a, b) => Number(a.replace(/\D/g, "")) - Number(b.replace(/\D/g, ""))
  );
  if (varMatches.length > 0) {
    components.push({
      type: "body",
      parameters: varMatches.map((v) => ({
        type: "text",
        text: String((variables || {})[v] || v),
      })),
    });
  }

  const quickReplies = (buttons || []).filter((b) => b.type === "QUICK_REPLY" && b.text);
  quickReplies.forEach((b, idx) => {
    if (b.targetTemplateId) {
      const payload =
        b.targetTemplateId === "builtin:mostech_services"
          ? `tpl_builtin_mostech_services_${idx}_${Date.now()}`
          : `tpl_send_${b.targetTemplateId}_${idx}_${Date.now()}`;
      components.push({
        type: "button",
        sub_type: "quick_reply",
        index: String(idx),
        parameters: [{ type: "payload", payload }],
      });
    }
  });

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalizePhone(to),
        type: "template",
        template: {
          name,
          language: { code: language || "en" },
          ...(components.length > 0 ? { components } : {}),
        },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );
    const waMessageId = response.data?.messages?.[0]?.id || `meta_${Date.now()}`;
    return { deliveredViaMeta: true, waMessageId, resolvedBody, viaTemplate: true };
  } catch (err) {
    const metaErr =
      err.response?.data?.error?.error_user_msg ||
      err.response?.data?.error?.message ||
      err.message;
    return { deliveredViaMeta: false, resolvedBody, error: metaErr };
  }
}

async function sendInteractiveTemplate({
  to,
  templateName = "",
  language = "en",
  metaTemplateId = null,
  headerType = "NONE",
  headerValue = "",
  bodyText = "",
  footerText = "",
  buttons = [],
  variables = {},
}) {
  // Try official Meta template first (works outside 24h window / for new contacts)
  if (templateName) {
    const tplRes = await sendMetaTemplate({
      to,
      name: templateName,
      language,
      headerType,
      headerValue,
      bodyText,
      buttons,
      variables,
    });
    if (tplRes.deliveredViaMeta) {
      return tplRes;
    }
    console.warn(`[WhatsApp] Meta template "${templateName}" send failed (${tplRes.error}), falling back to session message`);
  }
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.PHONE_NUMBER_ID;

  let resolvedBody = String(bodyText || "");
  for (const [k, v] of Object.entries(variables || {})) {
    resolvedBody = resolvedBody.split(k).join(String(v || k));
  }

  if (!token || !phoneNumberId) {
    return {
      deliveredViaMeta: false,
      waMessageId: `local_${Date.now()}`,
      resolvedBody,
      error: "Missing WHATSAPP_TOKEN or PHONE_NUMBER_ID",
    };
  }

  const quickReplies = (buttons || []).filter((b) => b.type === "QUICK_REPLY" && b.text);
  const urlBtn = (buttons || []).find((b) => b.type === "URL" && b.text);

  let headerImage = null;
  if (headerType === "IMAGE" && String(headerValue || "").trim()) {
    try {
      headerImage = await resolveImageMedia(headerValue.trim());
    } catch (uploadErr) {
      const errMsg =
        uploadErr.response?.data?.error?.error_user_msg ||
        uploadErr.response?.data?.error?.message ||
        uploadErr.message;
      console.error("[WhatsApp] Image upload failed:", errMsg);
      return {
        deliveredViaMeta: false,
        waMessageId: `local_${Date.now()}`,
        resolvedBody,
        error: `Image upload failed: ${errMsg}`,
      };
    }
  }

  // If no interactive buttons (or only phone CTA), send as image+caption or formatted text
  if (quickReplies.length === 0 && !urlBtn) {
    const fullText = [
      headerType === "TEXT" && headerValue ? `*${headerValue}*` : "",
      resolvedBody,
      footerText ? `_${footerText}_` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    if (headerImage) {
      try {
        const response = await axios.post(
          `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
          {
            messaging_product: "whatsapp",
            recipient_type: "individual",
            to: normalizePhone(to),
            type: "image",
            image: { ...headerImage, caption: fullText.slice(0, 1024) },
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            timeout: 10000,
          }
        );
        const waMessageId = response.data?.messages?.[0]?.id || `meta_${Date.now()}`;
        return { deliveredViaMeta: true, waMessageId, resolvedBody: fullText };
      } catch (err) {
        const metaErr =
          err.response?.data?.error?.error_user_msg ||
          err.response?.data?.error?.message ||
          err.message;
        console.error("[WhatsApp] Image message send failed:", metaErr);
        return {
          deliveredViaMeta: false,
          waMessageId: `local_${Date.now()}`,
          resolvedBody: fullText,
          error: metaErr,
        };
      }
    }

    const res = await sendWhatsAppText(to, fullText);
    return { ...res, resolvedBody: fullText };
  }

  const interactive = {
    body: { text: resolvedBody.slice(0, 1024) },
  };
  if (headerImage) {
    interactive.header = { type: "image", image: headerImage };
  } else if (headerType === "TEXT" && headerValue.trim()) {
    interactive.header = { type: "text", text: headerValue.trim().slice(0, 60) };
  }
  if (footerText.trim()) {
    interactive.footer = { text: footerText.trim().slice(0, 60) };
  }

  if (quickReplies.length > 0) {
    interactive.type = "button";
    interactive.action = {
      buttons: quickReplies.slice(0, 3).map((b, idx) => ({
        type: "reply",
        reply: {
          id:
            b.targetTemplateId === "builtin:mostech_services"
              ? `tpl_builtin_mostech_services_${idx}_${Date.now()}`
              : b.targetTemplateId
                ? `tpl_send_${b.targetTemplateId}_${idx}_${Date.now()}`
                : `tpl_btn_${idx}_${Date.now()}`,
          title: b.text.trim().slice(0, 20),
        },
      })),
    };
  } else if (urlBtn) {
    interactive.type = "cta_url";
    interactive.action = {
      name: "cta_url",
      parameters: {
        display_text: urlBtn.text.trim().slice(0, 20),
        url: urlBtn.value || "https://mostech.ae/",
      },
    };
  }

  try {
    const response = await axios.post(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalizePhone(to),
        type: "interactive",
        interactive,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      }
    );
    const waMessageId = response.data?.messages?.[0]?.id || `meta_${Date.now()}`;
    return { deliveredViaMeta: true, waMessageId, resolvedBody };
  } catch (err) {
    const metaErr =
      err.response?.data?.error?.error_user_msg ||
      err.response?.data?.error?.message ||
      err.message;
    return {
      deliveredViaMeta: false,
      waMessageId: `local_${Date.now()}`,
      resolvedBody,
      error: metaErr,
    };
  }
}

async function uploadMediaFileToMeta(localPath) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.PHONE_NUMBER_ID;
  const buffer = fs.readFileSync(localPath);
  const ext = path.extname(localPath).toLowerCase();
  const mime = ext === ".png" ? "image/png" : "image/jpeg";

  const form = new FormData();
  form.append("messaging_product", "whatsapp");
  form.append("type", mime);
  form.append("file", new Blob([buffer], { type: mime }), path.basename(localPath));

  const response = await axios.post(
    `https://graph.facebook.com/v21.0/${phoneNumberId}/media`,
    form,
    {
      headers: { Authorization: `Bearer ${token}` },
      timeout: 60000,
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
    }
  );
  return response.data?.id;
}

async function resolveImageMedia(imageUrl) {
  const url = String(imageUrl || "").trim();
  if (!url) return null;
  if (url.startsWith("/uploads/")) {
    const localFile = path.join(__dirname, url.replace(/^\//, ""));
    if (fs.existsSync(localFile)) {
      return { id: await uploadMediaFileToMeta(localFile) };
    }
    return null;
  }
  if (url.startsWith("http")) {
    return { link: url };
  }
  return null;
}

async function sendInteractiveCarousel({
  to,
  bodyText = "",
  cards = [],
  variables = {},
}) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.PHONE_NUMBER_ID;

  let resolvedBody = String(bodyText || "");
  for (const [k, v] of Object.entries(variables || {})) {
    resolvedBody = resolvedBody.split(k).join(String(v || k));
  }

  if (!token || !phoneNumberId) {
    return {
      deliveredViaMeta: false,
      waMessageId: `local_${Date.now()}`,
      resolvedBody,
      error: "Missing WHATSAPP_TOKEN or PHONE_NUMBER_ID",
    };
  }

  try {
    const builtCards = [];
    for (let idx = 0; idx < cards.length; idx++) {
      const c = cards[idx];
      let cardBody = String(c.body || "");
      for (const [k, v] of Object.entries(variables || {})) {
        cardBody = cardBody.split(k).join(String(v || k));
      }

      const headerImage = (await resolveImageMedia(c.imageUrl)) || {};

      const firstBtn = (c.buttons || [])[0];
      const action =
        firstBtn && firstBtn.type === "URL"
          ? {
              name: "cta_url",
              parameters: {
                display_text: String(firstBtn.text || "Discover More").slice(0, 20),
                url: firstBtn.value || "https://mostech.ae/",
              },
            }
          : {
              name: "cta_url",
              parameters: {
                display_text: String(firstBtn?.text || "Learn More").slice(0, 20),
                url: "https://mostech.ae/",
              },
            };

      builtCards.push({
        card_index: idx,
        type: "cta_url",
        header: {
          type: "image",
          image: headerImage,
        },
        body: { text: cardBody.slice(0, 160) },
        action,
      });
    }

    const response = await axios.post(
      `https://graph.facebook.com/v21.0/${phoneNumberId}/messages`,
      {
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: normalizePhone(to),
        type: "interactive",
        interactive: {
          type: "carousel",
          body: { text: resolvedBody.slice(0, 1024) },
          action: { cards: builtCards },
        },
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        timeout: 15000,
      }
    );

    const waMessageId = response.data?.messages?.[0]?.id || `meta_${Date.now()}`;
    return { deliveredViaMeta: true, waMessageId, resolvedBody };
  } catch (err) {
    const metaErr =
      err.response?.data?.error?.error_user_msg ||
      err.response?.data?.error?.message ||
      err.message;
    return {
      deliveredViaMeta: false,
      waMessageId: `local_${Date.now()}`,
      resolvedBody,
      error: metaErr,
    };
  }
}

async function fetchMetaTemplates() {
  const token = process.env.WHATSAPP_TOKEN;
  const wabaId = process.env.WABA_ID;
  if (!token || !wabaId) {
    return { ok: false, error: "Missing WHATSAPP_TOKEN or WABA_ID", templates: [] };
  }
  try {
    const response = await axios.get(
      `https://graph.facebook.com/v21.0/${wabaId}/message_templates?limit=100`,
      {
        headers: { Authorization: `Bearer ${token}` },
        timeout: 15000,
      }
    );
    return { ok: true, templates: response.data?.data || [] };
  } catch (err) {
    const metaErr =
      err.response?.data?.error?.error_user_msg ||
      err.response?.data?.error?.message ||
      err.message;
    return { ok: false, error: metaErr, templates: [] };
  }
}

module.exports = {
  sendWhatsAppText,
  buildMetaFlowJson,
  createAndPublishMetaFlow,
  sendWhatsAppFlow,
  sendWhatsAppCtaUrl,
  submitMetaTemplate,
  fetchMetaTemplates,
  sendInteractiveTemplate,
  sendInteractiveCarousel,
};
