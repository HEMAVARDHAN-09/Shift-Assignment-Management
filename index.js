const express = require("express");

require("dotenv").config();

const app = express();
const port = process.env.PORT || 5000;

app.get("/health", (request, response) => {
  response.status(200).json({ status: "ok" });
});

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
