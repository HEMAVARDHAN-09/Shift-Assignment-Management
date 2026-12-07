const { startServer } = require("./backend/src/server");

startServer().catch((error) => {
  console.error("Server startup failed:", error);
  process.exitCode = 1;
});
