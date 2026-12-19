const fs = require("fs");
const path = require("path");
const axios = require("axios");
require("dotenv").config();

const WHATSAPP_API_URL = `https://graph.facebook.com/v21.0/${process.env.PHONE_NUMBER_ID}/messages`;
const WHATSAPP_MEDIA_URL = `https://graph.facebook.com/v21.0/${process.env.PHONE_NUMBER_ID}/media`;

const mediaIdCache = new Map();

function getHeaders() {
  return {
    Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
    "Content-Type": "application/json",
  };
}

function normalizePhone(phone) {
  return String(phone || "").replace(/[^\d]/g, "");
}

async function postWhatsApp(payload) {
  try {
    const response = await axios.post(WHATSAPP_API_URL, payload, {
      headers: getHeaders(),
    });
    console.log("✅ WhatsApp API Response:", JSON.stringify(response.data));
    return response.data;
  } catch (err) {
    console.error(
      "❌ WhatsApp API Error:",
      JSON.stringify(err.response?.data || err.message, null, 2)
    );
    throw err;
  }
}

/**
 * Upload a local PNG from media/ to WhatsApp Cloud Media API and cache its media ID.
 */
async function uploadLocalMedia(filename) {
  if (mediaIdCache.has(filename)) {
    return mediaIdCache.get(filename);
  }

  const filePath = path.join(process.cwd(), "media", filename);
  const buffer = fs.readFileSync(filePath);

  for (let attempt = 1; attempt <= 2; attempt++) {
    const form = new FormData();
    form.append("messaging_product", "whatsapp");
    form.append("type", "image/png");
    form.append("file", new Blob([buffer], { type: "image/png" }), filename);

    try {
      const response = await axios.post(WHATSAPP_MEDIA_URL, form, {
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
        },
      });

      const mediaId = response.data?.id;
      if (!mediaId) {
        throw new Error(`Failed to obtain media ID for ${filename}`);
      }

      mediaIdCache.set(filename, mediaId);
      console.log(`🖼️ Uploaded ${filename} -> Media ID: ${mediaId}`);
      return mediaId;
    } catch (err) {
      if (attempt === 2 || (err.response?.status && err.response.status < 500)) {
        throw err;
      }
      console.warn(`⚠️ Retrying media upload for ${filename}...`);
    }
  }
}

/**
 * Send a plain text WhatsApp message.
 */
async function sendTextMessage(to, text) {
  return postWhatsApp({
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: normalizePhone(to),
    type: "text",
    text: {
      preview_url: true,
      body: text,
    },
  });
}

/**
 * Send the MOSTECH welcome/overview message.
 */
async function sendMostechWelcomeMessage(to) {
  const message = [
    `Discover *MOSTECH*, your trusted technology partner in the UAE, committed to delivering innovative digital solutions that help businesses grow, evolve, and succeed in today's competitive digital landscape.`,
    ``,
    `From building a strong digital presence to developing advanced technology solutions, we combine creativity, expertise, and innovation to deliver customized solutions that meet your unique business needs.`,
    ``,
    `At MOSTECH, we believe in building long-term partnerships, delivering exceptional quality, and empowering businesses to achieve their goals through smart and reliable technology.`,
    ``,
    `🌐 Discover more: https://mostech.ae/`,
  ].join("\n");

  return sendTextMessage(to, message);
}

const MOSTECH_CARDS = [
  {
    file: "Modern Website Design Studio.png",
    body: "*Website Design Studio*\nCustom, responsive websites built to strengthen your digital presence and convert visitors into clients.",
  },
  {
    file: "Digital Marketing SEO Growth Scene.png",
    body: "*Digital Marketing & SEO*\nData-driven SEO and growth campaigns that boost visibility, traffic, and measurable business ROI.",
  },
  {
    file: "Custom Software Development Solutions.png",
    body: "*Custom Software Solutions*\nScalable web and enterprise software engineered to match your unique business workflows and goals.",
  },
  {
    file: "AI WhatsApp Chatbot Solutions.png",
    body: "*AI WhatsApp Chatbots*\nSmart 24/7 WhatsApp automation that engages customers, answers queries, and captures leads instantly.",
  },
  {
    file: "Business Automation Dashboard.png",
    body: "*Business Automation*\nStreamlined dashboards and automated workflows that save time, reduce manual work, and scale operations.",
  },
];

const MOSTECH_INTRO_BODY = [
  `Discover *MOSTECH*, your trusted technology partner in the UAE, committed to delivering innovative digital solutions that help businesses grow, evolve, and succeed in today's competitive digital landscape.`,
  ``,
  `From building a strong digital presence to developing advanced technology solutions, we combine creativity, expertise, and innovation to deliver customized solutions that meet your unique business needs.`,
  ``,
  `🌐 Discover more: https://mostech.ae/`,
].join("\n");

/**
 * Send a 5-card interactive WhatsApp carousel showcasing MOSTECH services.
 */
async function sendMostechServicesCarousel(to) {
  const introBody = MOSTECH_INTRO_BODY;

  const mediaIds = [];
  for (const card of MOSTECH_CARDS) {
    mediaIds.push(await uploadLocalMedia(card.file));
  }

  const cards = MOSTECH_CARDS.map((card, index) => ({
    card_index: index,
    type: "cta_url",
    header: {
      type: "image",
      image: {
        id: mediaIds[index],
      },
    },
    body: {
      text: card.body,
    },
    action: {
      name: "cta_url",
      parameters: {
        display_text: "Discover More",
        url: "https://mostech.ae/",
      },
    },
  }));

  return postWhatsApp({
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: normalizePhone(to),
    type: "interactive",
    interactive: {
      type: "carousel",
      body: {
        text: introBody,
      },
      action: {
        cards,
      },
    },
  });
}

module.exports = {
  sendTextMessage,
  sendMostechWelcomeMessage,
  sendMostechServicesCarousel,
  MOSTECH_CARDS,
  MOSTECH_INTRO_BODY,
};
