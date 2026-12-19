require("dotenv").config();

const http = require("http");
const express = require("express");
const cors = require("cors");
const { attachDashboard } = require("./dashboard/server/index");

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use("/uploads", express.static("uploads"));
app.use("/media", express.static("media"));

const webhook = require("./routes/webhook");
app.use("/webhook", webhook);

const apiRoutes = require("./routes/api");
app.use("/api", apiRoutes);

// Mount WhatsApp Inbox Dashboard, Forms, Templates, Campaigns & Socket.IO on the same server
attachDashboard(app, server);

const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
  console.log(`🚀 Server & Dashboard running on port ${PORT}`);
});
