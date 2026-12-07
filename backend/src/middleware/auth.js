const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { AUTH_COOKIE } = require("../constants");

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim().length < 32) {
    throw new Error("JWT_SECRET must be set to a value of at least 32 characters.");
  }
  return secret;
}

function createToken(user) {
  return jwt.sign({ sub: String(user._id) }, getJwtSecret(), { expiresIn: "8h" });
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
  };
}

async function authenticate(request, response, next) {
  const token = request.cookies[AUTH_COOKIE];
  if (!token) {
    return response.status(401).json({ error: "Authentication is required." });
  }

  let claims;
  try {
    claims = jwt.verify(token, getJwtSecret());
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return response.status(401).json({ error: "Your session is invalid or has expired." });
    }
    return next(error);
  }

  if (!claims || typeof claims.sub !== "string") {
    return response.status(401).json({ error: "Your session is invalid or has expired." });
  }

  const user = await User.findById(claims.sub);
  if (!user || !user.active) {
    return response.status(401).json({ error: "Your account is unavailable." });
  }

  request.user = user;
  return next();
}

function authorize(...roles) {
  return (request, response, next) => {
    if (!request.user || !roles.includes(request.user.role)) {
      return response.status(403).json({ error: "You do not have permission to perform this action." });
    }
    return next();
  };
}

module.exports = {
  authenticate,
  authorize,
  cookieOptions,
  createToken,
  getJwtSecret,
};
