class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function errorHandler(error, request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  if (error instanceof HttpError) {
    return response.status(error.status).json({ error: error.message });
  }

  if (error.code === 11000) {
    return response.status(409).json({ error: "A record with that value already exists." });
  }

  if (error.name === "ValidationError" || error.name === "CastError") {
    return response.status(400).json({ error: error.message });
  }

  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ error: "Request body must contain valid JSON." });
  }

  console.error(error);
  return response.status(500).json({ error: "An unexpected server error occurred." });
}

module.exports = { HttpError, errorHandler };
