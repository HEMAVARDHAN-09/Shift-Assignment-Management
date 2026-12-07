const express = require("express");
const User = require("../models/User");
const { ROLES } = require("../constants");
const { authenticate, authorize } = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticate, authorize(ROLES.MANAGER), async (request, response) => {
  const staff = await User.find({ role: ROLES.STAFF, active: true })
    .select("name email")
    .sort({ name: 1 });
  return response.json({ staff });
});

module.exports = router;
