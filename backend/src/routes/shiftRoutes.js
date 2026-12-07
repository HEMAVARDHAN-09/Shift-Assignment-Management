const express = require("express");
const Assignment = require("../models/Assignment");
const Shift = require("../models/Shift");
const { ROLES } = require("../constants");
const { authenticate, authorize } = require("../middleware/auth");
const { HttpError } = require("../errors");
const { deleteShift, updateShift } = require("../services/scheduling");

const router = express.Router();
router.use(authenticate);
router.use(authorize(ROLES.MANAGER));

function normalizeShift(body) {
  body = body && typeof body === "object" ? body : {};
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const department = typeof body.department === "string" ? body.department.trim() : "";
  const startTime = typeof body.startTime === "string" ? new Date(body.startTime) : new Date(NaN);
  const endTime = typeof body.endTime === "string" ? new Date(body.endTime) : new Date(NaN);

  if (!title || title.length > 120) {
    throw new HttpError(400, "Shift title is required and must be 120 characters or fewer.");
  }
  if (!department || department.length > 100) {
    throw new HttpError(400, "Department is required and must be 100 characters or fewer.");
  }
  if (!Number.isFinite(startTime.getTime()) || !Number.isFinite(endTime.getTime())) {
    throw new HttpError(400, "Valid shift start and end times are required.");
  }
  if (endTime <= startTime) {
    throw new HttpError(400, "Shift end time must be after its start time.");
  }

  return { title, department, startTime, endTime };
}

router.get("/", async (request, response) => {
  const shifts = await Shift.find().sort({ startTime: 1 });
  const assignments = await Assignment.find({ shift: { $in: shifts.map((shift) => shift._id) } })
    .populate("staff", "name email")
    .select("shift staff");
  const assignedStaffByShift = new Map(
    assignments.map((assignment) => [String(assignment.shift), assignment.staff]),
  );

  return response.json({
    shifts: shifts.map((shift) => ({
      ...shift.toJSON(),
      assignedStaff: assignedStaffByShift.get(String(shift._id)) || null,
    })),
  });
});

router.post("/", async (request, response) => {
  const shift = await Shift.create({
    ...normalizeShift(request.body),
    createdBy: request.user._id,
  });
  return response.status(201).json({ shift });
});

router.patch("/:shiftId", async (request, response) => {
  const shift = await updateShift(request.params.shiftId, normalizeShift(request.body));
  return response.json({ shift });
});

router.delete("/:shiftId", async (request, response) => {
  await deleteShift(request.params.shiftId);
  return response.status(204).end();
});

module.exports = router;
