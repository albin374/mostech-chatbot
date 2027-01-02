const express = require("express");
const axios = require("axios");
const router = express.Router();
const {
  sendMostechServicesCarousel,
  MOSTECH_CARDS,
  MOSTECH_INTRO_BODY,
} = require("../services/whatsapp");
const db = require("../dashboard/server/db");
const {
  sendInteractiveTemplate,
  sendInteractiveCarousel,
} = require("../dashboard/server/whatsapp");

const DASHBOARD_URL = process.env.DASHBOARD_URL || `http://localhost:${process.env.PORT || 3000}`;

function forwardToDashboard(path, payload) {
  axios.post(`${DASHBOARD_URL}${path}`, payload, { timeout: 2000 }).catch(() => {});
}

// Track processed WhatsApp message IDs to prevent duplicate replies on Meta retries
const processedMessageIds = new Set();

function trackMessageId(id) {
  if (!id) return true;
  if (processedMessageIds.has(id)) return false;

  processedMessageIds.add(id);
  if (processedMessageIds.size > 1000) {
    const oldest = processedMessageIds.values().next().value;
    processedMessageIds.delete(oldest);
  }
  return true;
}

// Verification
router.get("/", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === process.env.VERIFY_TOKEN) {
    console.log("✅ Webhook Verified");
    return res.status(200).send(challenge);
  }

  return res.sendStatus(403);
});

// Incoming WhatsApp events
router.post("/", (req, res) => {
  try {
    console.log("🔥 POST /webhook received:", JSON.stringify(req.body));
    const value = req.body.entry?.[0]?.changes?.[0]?.value;

    const statusUpdate = value?.statuses?.[0];
    if (statusUpdate) {
      forwardToDashboard("/api/log-webhook", req.body);
      if (statusUpdate.status === "failed") {
        console.error(
          "❌ WhatsApp Delivery Failed:",
          JSON.stringify(statusUpdate.errors, null, 2)
        );
      }
      return res.sendStatus(200);
    }

    const message = value?.messages?.[0];
    if (!message || message.type === "unsupported") {
      return res.sendStatus(200);
    }

    // Only reply to real user messages (ignore system/reaction/unknown events)
    if (!["text", "interactive", "button"].includes(message.type)) {
      console.log(`⏭️ Ignoring non-chat message type: ${message.type}`);
      return res.sendStatus(200);
    }

    // Ignore stale Meta retries older than 5 minutes (e.g. after server restart)
    const msgTimestamp = Number(message.timestamp);
    if (msgTimestamp) {
      const ageSeconds = Math.floor(Date.now() / 1000) - msgTimestamp;
      if (ageSeconds > 300) {
        console.log(`⏭️ Ignoring stale retried message (${ageSeconds}s old): ${message.id}`);
        return res.sendStatus(200);
      }
    }

    // Deduplicate retries by message.id
    if (!trackMessageId(message.id)) {
      console.log(`⏭️ Duplicate message ignored: ${message.id}`);
      return res.sendStatus(200);
    }

    // Acknowledge Meta immediately so it doesn't time out and retry
    res.sendStatus(200);

    // Forward incoming message to dashboard (non-blocking)
    forwardToDashboard("/api/log-webhook", req.body);

    const from = message.from;
    console.log(`📩 Incoming message from ${from}`);

    // If user tapped a Quick Reply button linked to a saved Template or Carousel, send it
    const buttonReplyId =
      message.interactive?.button_reply?.id ||
      message.button?.payload ||
      "";
    const tplMatch = String(buttonReplyId).match(/^tpl_send_(\d+)_/);
    if (tplMatch) {
      const targetTpl = db.getTemplateById(Number(tplMatch[1]));
      if (targetTpl) {
        const isCarousel =
          targetTpl.template_type === "carousel" && (targetTpl.cards || []).length >= 2;
        const sendPromise = isCarousel
          ? sendInteractiveCarousel({
              to: from,
              bodyText: targetTpl.body_text,
              cards: targetTpl.cards,
              variables: targetTpl.variables,
            })
          : sendInteractiveTemplate({
              to: from,
              templateName: targetTpl.name,
              language: targetTpl.language,
              metaTemplateId: targetTpl.meta_template_id,
              headerType: targetTpl.header_type,
              headerValue: targetTpl.header_value,
              bodyText: targetTpl.body_text,
              footerText: targetTpl.footer_text,
              buttons: targetTpl.buttons,
              variables: targetTpl.variables,
            });

        sendPromise
          .then((result) => {
            if (!result.deliveredViaMeta) {
              console.error("❌ Failed to send linked template:", result.error);
              return;
            }
            const loggedBody = isCarousel
              ? JSON.stringify({
                  intro: result.resolvedBody || targetTpl.body_text,
                  cards: targetTpl.cards.map((c) => ({
                    image: c.imageUrl,
                    body: c.body,
                    ctaText: c.buttons?.[0]?.text || "Discover More",
                    ctaUrl: c.buttons?.[0]?.value || "https://mostech.ae/",
                  })),
                })
              : result.resolvedBody || targetTpl.body_text;

            forwardToDashboard("/api/log-bot-reply", {
              phone: from,
              waMessageId: result.waMessageId,
              type: isCarousel ? "carousel" : "interactive",
              body: loggedBody,
            });
          })
          .catch((err) => {
            console.error("❌ Failed to send linked template:", err.message);
          });
        return;
      }
    }

    sendMostechServicesCarousel(from)
      .then((data) => {
        const waMessageId = data?.messages?.[0]?.id || null;
        const carouselPayload = JSON.stringify({
          intro: MOSTECH_INTRO_BODY,
          cards: MOSTECH_CARDS.map((card) => ({
            image: `/media/${encodeURIComponent(card.file)}`,
            body: card.body,
            ctaText: "Discover More",
            ctaUrl: "https://mostech.ae/",
          })),
        });
        forwardToDashboard("/api/log-bot-reply", {
          phone: from,
          waMessageId,
          type: "carousel",
          body: carouselPayload,
        });
      })
      .catch((err) => {
        console.error("❌ Failed to send carousel:", err.message);
      });
  } catch (err) {
    console.error("❌ Webhook Error:", err);
    if (!res.headersSent) {
      return res.sendStatus(500);
    }
  }
});

module.exports = router;
