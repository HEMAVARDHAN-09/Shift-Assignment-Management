const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const pagePath = path.join(__dirname, "..", "index.html");

const server = http.createServer((request, response) => {
  if (request.url !== "/" && request.url !== "/index.html") {
    response.writeHead(404);
    response.end("Not Found");
    return;
  }

  fs.readFile(pagePath, (error, page) => {
    if (error) {
      response.writeHead(500);
      response.end("Unable to load the page.");
      return;
    }

    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(page);
  });
});

server.listen(5000, () => {
  console.log("Server running at http://localhost:5000");
});
