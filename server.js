require("dotenv").config();

const express = require("express");
const cors = require("cors");
const app = express();

app.use(cors());

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));
app.use('/media', express.static('media'));

const webhook = require("./routes/webhook");
app.use("/webhook", webhook);

const apiRoutes = require("./routes/api");
app.use("/api", apiRoutes);

// Home route
app.get("/", (req, res) => {
    res.send("Server is running");
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});
