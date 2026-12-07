const express = require("express");
const path = require("node:path");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const authRoutes = require("./routes/authRoutes");
const shiftRoutes = require("./routes/shiftRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");
const staffRoutes = require("./routes/staffRoutes");
const { errorHandler } = require("./errors");

const app = express();
const frontendPath = path.resolve(__dirname, "../../frontend");

app.disable("x-powered-by");
app.use(express.json({ limit: "16kb" }));
app.use(cookieParser());

app.get("/health", (request, response) => {
  const connected = mongoose.connection.readyState === 1;
  return response.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/shifts", shiftRoutes);
app.use("/api/assignments", assignmentRoutes);
app.use("/api/staff", staffRoutes);
app.use(express.static(frontendPath));

app.use((request, response) => {
  if (request.path.startsWith("/api/")) {
    return response.status(404).json({ error: "API endpoint not found." });
  }
  return response.status(404).send("Not found");
});

app.use(errorHandler);

module.exports = app;
