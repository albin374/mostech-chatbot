const express = require("express");
const router = express.Router();
const { sendMostechServicesCarousel } = require("../services/whatsapp");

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
router.post("/", async (req, res) => {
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

    const from = message.from;
    console.log(`📩 Incoming message from ${from}`);

    await sendMostechServicesCarousel(from);

    return res.sendStatus(200);
  } catch (err) {
    console.error("❌ Webhook Error:", err);
    return res.sendStatus(500);
  }
});

module.exports = router;
