const mongoose = require("mongoose");
const Assignment = require("../models/Assignment");
const Shift = require("../models/Shift");
const User = require("../models/User");
const { ROLES } = require("../constants");
const { HttpError } = require("../errors");

function shiftsOverlap(firstStart, firstEnd, secondStart, secondEnd) {
  return new Date(firstStart) < new Date(secondEnd)
    && new Date(firstEnd) > new Date(secondStart);
}

function requireObjectId(value, label) {
  if (!mongoose.isValidObjectId(value)) {
    throw new HttpError(400, `${label} is invalid.`);
  }
}

async function serializeStaffSchedules(staffIds, session) {
  const ids = [...new Set(staffIds.map((id) => String(id)))].sort();
  if (ids.length === 0) {
    return;
  }

  const result = await User.updateMany(
    { _id: { $in: ids } },
    { $inc: { scheduleVersion: 1 } },
    { session },
  );
  if (result.modifiedCount !== ids.length) {
    throw new Error("An assigned staff account could not be found.");
  }
}

async function assertNoOverlap(staffId, ignoredShiftId, startTime, endTime, session) {
  const otherAssignments = await Assignment.find({
    staff: staffId,
    shift: { $ne: ignoredShiftId },
  })
    .populate({ path: "shift", select: "title startTime endTime" })
    .session(session);

  for (const assignment of otherAssignments) {
    if (!assignment.shift) {
      throw new Error("An assignment refers to a missing shift.");
    }
    if (shiftsOverlap(
      startTime,
      endTime,
      assignment.shift.startTime,
      assignment.shift.endTime,
    )) {
      throw new HttpError(
        409,
        `This staff member already has an overlapping shift: ${assignment.shift.title}.`,
      );
    }
  }
}

async function assignShift(managerId, shiftId, staffId) {
  requireObjectId(shiftId, "Shift ID");
  requireObjectId(staffId, "Staff ID");

  return mongoose.connection.transaction(async (session) => {
    const shift = await Shift.findById(shiftId).session(session);
    if (!shift) {
      throw new HttpError(404, "Shift not found.");
    }

    const staffMember = await User.findOne({
      _id: staffId,
      role: ROLES.STAFF,
      active: true,
    }).session(session);
    if (!staffMember) {
      throw new HttpError(404, "Active staff member not found.");
    }

    const existing = await Assignment.findOne({ shift: shift._id }).session(session);
    await serializeStaffSchedules(
      [staffMember._id, ...(existing ? [existing.staff] : [])],
      session,
    );
    await assertNoOverlap(staffMember._id, shift._id, shift.startTime, shift.endTime, session);

    if (existing) {
      existing.staff = staffMember._id;
      existing.assignedBy = managerId;
      return existing.save({ session });
    }

    const [assignment] = await Assignment.create(
      [{ shift: shift._id, staff: staffMember._id, assignedBy: managerId }],
      { session },
    );
    return assignment;
  });
}

async function removeAssignment(assignmentId) {
  requireObjectId(assignmentId, "Assignment ID");

  return mongoose.connection.transaction(async (session) => {
    const assignment = await Assignment.findById(assignmentId).session(session);
    if (!assignment) {
      throw new HttpError(404, "Assignment not found.");
    }

    await serializeStaffSchedules([assignment.staff], session);
    await Assignment.deleteOne({ _id: assignment._id }, { session });
  });
}

async function updateShift(shiftId, values) {
  requireObjectId(shiftId, "Shift ID");

  return mongoose.connection.transaction(async (session) => {
    const shift = await Shift.findById(shiftId).session(session);
    if (!shift) {
      throw new HttpError(404, "Shift not found.");
    }

    const assignments = await Assignment.find({ shift: shift._id }).select("staff").session(session);
    await serializeStaffSchedules(assignments.map((assignment) => assignment.staff), session);

    for (const assignment of assignments) {
      await assertNoOverlap(
        assignment.staff,
        shift._id,
        values.startTime,
        values.endTime,
        session,
      );
    }

    shift.set(values);
    return shift.save({ session });
  });
}

async function deleteShift(shiftId) {
  requireObjectId(shiftId, "Shift ID");

  return mongoose.connection.transaction(async (session) => {
    const shift = await Shift.findById(shiftId).session(session);
    if (!shift) {
      throw new HttpError(404, "Shift not found.");
    }

    const assignments = await Assignment.find({ shift: shift._id }).select("staff").session(session);
    await serializeStaffSchedules(assignments.map((assignment) => assignment.staff), session);
    await Assignment.deleteMany({ shift: shift._id }, { session });
    await Shift.deleteOne({ _id: shift._id }, { session });
  });
}

module.exports = {
  assertNoOverlap,
  assignShift,
  deleteShift,
  removeAssignment,
  shiftsOverlap,
  updateShift,
};
