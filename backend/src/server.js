const path = require("node:path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const mongoose = require("mongoose");
const app = require("./app");
const { getJwtSecret } = require("./middleware/auth");
const { ensureManagerAccount } = require("./services/managerBootstrap");

async function startServer() {
  const port = Number(process.env.PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535.");
  }
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI must be set before the server can start.");
  }
  getJwtSecret();

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    await ensureManagerAccount();
  } catch (error) {
    try {
      await mongoose.disconnect();
    } catch (disconnectError) {
      console.error("Could not close the MongoDB connection after startup failed:", disconnectError);
    }
    throw error;
  }

  return app.listen(port, () => {
    console.log(`Shift Assignment Management System listening on port ${port}`);
  });
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error("Server startup failed:", error);
    process.exitCode = 1;
  });
}

module.exports = { startServer };
