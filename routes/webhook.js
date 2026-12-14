const express = require("express");
const router = express.Router();
const { sendMostechServicesCarousel } = require("../services/whatsapp");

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

    const from = message.from;
    console.log(`📩 Incoming message from ${from}`);

    sendMostechServicesCarousel(from).catch((err) => {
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
