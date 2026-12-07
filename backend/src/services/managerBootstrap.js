const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { ROLES } = require("../constants");

async function ensureManagerAccount() {
  const name = process.env.MANAGER_NAME;
  const email = process.env.MANAGER_EMAIL;
  const password = process.env.MANAGER_PASSWORD;
  const configuredValues = [name, email, password].filter(Boolean).length;

  if (configuredValues === 0) {
    console.warn("Manager bootstrap skipped; set MANAGER_NAME, MANAGER_EMAIL, and MANAGER_PASSWORD to create a manager account.");
    return;
  }
  if (configuredValues !== 3) {
    throw new Error("Set MANAGER_NAME, MANAGER_EMAIL, and MANAGER_PASSWORD together.");
  }
  if (password.length < 12 || password.length > 128) {
    throw new Error("MANAGER_PASSWORD must be between 12 and 128 characters.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    if (existingUser.role !== ROLES.MANAGER) {
      throw new Error("MANAGER_EMAIL belongs to an account that is not a manager.");
    }
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: ROLES.MANAGER,
  });
  console.log("Manager bootstrap account created.");
}

module.exports = { ensureManagerAccount };
