const assert = require("node:assert/strict");
const test = require("node:test");
const Shift = require("../src/models/Shift");
const User = require("../src/models/User");
const { ROLES } = require("../src/constants");

test("new users default to the staff role", async () => {
  const user = new User({
    name: "Staff Member",
    email: "STAFF@example.com",
    passwordHash: "hashed-password",
  });

  await user.validate();
  assert.equal(user.role, ROLES.STAFF);
  assert.equal(user.email, "staff@example.com");
});

test("manager is a valid user role", async () => {
  const user = new User({
    name: "Shift Manager",
    email: "manager@example.com",
    passwordHash: "hashed-password",
    role: ROLES.MANAGER,
  });

  await user.validate();
  assert.equal(user.role, ROLES.MANAGER);
});

test("shifts require an end time after the start time", async () => {
  const shift = new Shift({
    title: "Morning",
    department: "Front desk",
    startTime: "2026-12-07T13:00:00Z",
    endTime: "2026-12-07T12:00:00Z",
    createdBy: "64b000000000000000000001",
  });

  await assert.rejects(shift.validate(), /Shift end time must be after its start time/);
});
