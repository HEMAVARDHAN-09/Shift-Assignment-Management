const express = require("express");
const Assignment = require("../models/Assignment");
const { ROLES } = require("../constants");
const { authenticate, authorize } = require("../middleware/auth");
const { HttpError } = require("../errors");
const { assignShift, removeAssignment } = require("../services/scheduling");

const router = express.Router();
router.use(authenticate);

router.get("/me", authorize(ROLES.STAFF), async (request, response) => {
  const assignments = await Assignment.find({ staff: request.user._id })
    .populate("shift");
  assignments.sort((first, second) => first.shift.startTime - second.shift.startTime);
  return response.json({ assignments });
});

router.get("/", authorize(ROLES.MANAGER), async (request, response) => {
  const assignments = await Assignment.find()
    .populate("shift")
    .populate("staff", "name email")
    .populate("assignedBy", "name email")
    .sort({ createdAt: -1 });
  return response.json({ assignments });
});

router.post("/", authorize(ROLES.MANAGER), async (request, response) => {
  const { shiftId, staffId } = request.body || {};
  if (typeof shiftId !== "string" || typeof staffId !== "string") {
    throw new HttpError(400, "Shift ID and staff ID are required.");
  }

  const assignment = await assignShift(request.user._id, shiftId, staffId);
  const populated = await Assignment.findById(assignment._id)
    .populate("shift")
    .populate("staff", "name email")
    .populate("assignedBy", "name email");
  return response.status(201).json({ assignment: populated });
});

router.delete("/:assignmentId", authorize(ROLES.MANAGER), async (request, response) => {
  await removeAssignment(request.params.assignmentId);
  return response.status(204).end();
});

module.exports = router;
