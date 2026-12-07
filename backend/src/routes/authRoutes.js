const bcrypt = require("bcryptjs");
const express = require("express");
const User = require("../models/User");
const { AUTH_COOKIE, ROLES } = require("../constants");
const { authenticate, cookieOptions, createToken } = require("../middleware/auth");
const { HttpError } = require("../errors");

const router = express.Router();

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function setSession(response, user) {
  response.cookie(AUTH_COOKIE, createToken(user), {
    ...cookieOptions(),
    maxAge: 8 * 60 * 60 * 1000,
  });
}

router.post("/register", async (request, response) => {
  const { name, email, password } = request.body || {};

  if (typeof name !== "string" || !name.trim()) {
    throw new HttpError(400, "Name is required.");
  }
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw new HttpError(400, "A valid email address is required.");
  }
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    throw new HttpError(400, "Password must be between 8 and 128 characters.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash,
    role: ROLES.STAFF,
  });

  setSession(response, user);
  return response.status(201).json({ user: publicUser(user) });
});

router.post("/login", async (request, response) => {
  const { email, password } = request.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    throw new HttpError(400, "Email and password are required.");
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
  if (!user || !user.active || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "Email or password is incorrect.");
  }

  setSession(response, user);
  return response.json({ user: publicUser(user) });
});

router.post("/logout", (request, response) => {
  response.clearCookie(AUTH_COOKIE, cookieOptions());
  return response.status(204).end();
});

router.get("/me", authenticate, (request, response) => {
  return response.json({ user: publicUser(request.user) });
});

module.exports = router;
