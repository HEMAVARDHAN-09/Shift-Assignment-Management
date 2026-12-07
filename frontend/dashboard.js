const notice = document.querySelector("#notice");
const accountLabel = document.querySelector("#account-label");
const managerDashboard = document.querySelector("#manager-dashboard");
const staffDashboard = document.querySelector("#staff-dashboard");
const shiftForm = document.querySelector("#shift-form");
const assignmentForm = document.querySelector("#assignment-form");
const managerShiftsBody = document.querySelector("#manager-shifts");
const managerAssignmentsBody = document.querySelector("#manager-assignments");
const staffAssignmentsBody = document.querySelector("#staff-assignments");
const shiftSelect = assignmentForm.elements.shiftId;
const staffSelect = assignmentForm.elements.staffId;
const shiftFormTitle = document.querySelector("#shift-form-title");
const saveShiftButton = document.querySelector("#save-shift-button");
const cancelEditButton = document.querySelector("#cancel-edit-button");

let managerData = { shifts: [], staff: [], assignments: [] };

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (response.status === 204) {
    return null;
  }

  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401) {
      window.location.assign("/");
    }
    throw new Error(result.error || "The request could not be completed.");
  }
  return result;
}

function showNotice(text, isError = false) {
  notice.textContent = text;
  notice.classList.toggle("is-error", isError);
  notice.hidden = !text;
}

function makeElement(tagName, className, text) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

function makeCell(text, className = "") {
  return makeElement("td", className, text);
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

function toLocalInputValue(value) {
  const date = new Date(value);
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 16);
}

function addRowTitle(cell, title, subtitle) {
  cell.replaceChildren(
    makeElement("span", "table-title", title),
    makeElement("span", "table-subtitle", subtitle),
  );
}

function addActionButton(container, label, action, id, danger = false) {
  const button = makeElement(
    "button",
    `button ${danger ? "button-danger" : "button-secondary"}`,
    label,
  );
  button.type = "button";
  button.dataset.action = action;
  button.dataset.id = id;
  container.append(button);
}

function renderShiftRows(shifts) {
  const rows = shifts.map((shift) => {
    const row = document.createElement("tr");
    const titleCell = makeCell(shift.title, "table-title");

    const startCell = makeCell(formatDateTime(shift.startTime));
    const endCell = makeCell(formatDateTime(shift.endTime));
    const assignee = shift.assignedStaff
      ? shift.assignedStaff.name
      : "Unassigned";
    const assigneeCell = makeCell(assignee);
    const actions = makeCell("");
    const actionGroup = makeElement("div", "row-actions");

    addActionButton(actionGroup, "Edit", "edit-shift", shift._id);
    addActionButton(actionGroup, "Delete", "delete-shift", shift._id, true);
    actions.append(actionGroup);

    row.append(
      titleCell,
      makeCell(shift.department),
      startCell,
      endCell,
      assigneeCell,
      actions,
    );
    return row;
  });

  managerShiftsBody.replaceChildren(...rows);
}

function renderAssignmentRows(assignments) {
  const rows = assignments.map((assignment) => {
    const row = document.createElement("tr");
    const shiftCell = makeCell("");
    addRowTitle(shiftCell, assignment.shift.title, assignment.shift.department);

    const timeCell = makeCell(
      `${formatDateTime(assignment.shift.startTime)} – ${formatDateTime(assignment.shift.endTime)}`,
    );
    const staffCell = makeCell(assignment.staff.name);
    const assignedByCell = makeCell(assignment.assignedBy.name);
    const actionCell = makeCell("");
    const actionGroup = makeElement("div", "row-actions");
    addActionButton(actionGroup, "Remove", "remove-assignment", assignment._id, true);
    actionCell.append(actionGroup);

    row.append(shiftCell, timeCell, staffCell, assignedByCell, actionCell);
    return row;
  });

  managerAssignmentsBody.replaceChildren(...rows);
}

function populateAssignmentForm() {
  const shiftOptions = [new Option("Select a shift", "")];
  managerData.shifts.forEach((shift) => {
    const assignedTo = shift.assignedStaff ? ` — ${shift.assignedStaff.name}` : " — open";
    shiftOptions.push(new Option(`${shift.title} (${shift.department})${assignedTo}`, shift._id));
  });

  const staffOptions = [new Option("Select staff", "")];
  managerData.staff.forEach((member) => {
    staffOptions.push(new Option(`${member.name} (${member.email})`, member._id));
  });

  shiftSelect.replaceChildren(...shiftOptions);
  staffSelect.replaceChildren(...staffOptions);
}

async function loadManagerData() {
  const [shiftsResponse, staffResponse, assignmentsResponse] = await Promise.all([
    apiRequest("/api/shifts"),
    apiRequest("/api/staff"),
    apiRequest("/api/assignments"),
  ]);

  managerData = {
    shifts: shiftsResponse.shifts,
    staff: staffResponse.staff,
    assignments: assignmentsResponse.assignments,
  };
  renderShiftRows(managerData.shifts);
  renderAssignmentRows(managerData.assignments);
  populateAssignmentForm();
}

function renderStaffAssignments(assignments) {
  const rows = assignments.map((assignment) => {
    const row = document.createElement("tr");
    const titleCell = makeCell(assignment.shift.title, "table-title");
    row.append(
      titleCell,
      makeCell(assignment.shift.department),
      makeCell(formatDateTime(assignment.shift.startTime)),
      makeCell(formatDateTime(assignment.shift.endTime)),
    );
    return row;
  });

  staffAssignmentsBody.replaceChildren(...rows);
  document.querySelector("#staff-empty").hidden = rows.length > 0;
}

function resetShiftForm() {
  shiftForm.reset();
  shiftForm.elements.shiftId.value = "";
  shiftFormTitle.textContent = "Create a shift";
  saveShiftButton.textContent = "Create shift";
  cancelEditButton.hidden = true;
}

function editShift(shiftId) {
  const shift = managerData.shifts.find((item) => item._id === shiftId);
  if (!shift) {
    showNotice("The selected shift could not be found. Refresh and try again.", true);
    return;
  }

  shiftForm.elements.shiftId.value = shift._id;
  shiftForm.elements.title.value = shift.title;
  shiftForm.elements.department.value = shift.department;
  shiftForm.elements.startTime.value = toLocalInputValue(shift.startTime);
  shiftForm.elements.endTime.value = toLocalInputValue(shift.endTime);
  shiftFormTitle.textContent = "Edit shift";
  saveShiftButton.textContent = "Save changes";
  cancelEditButton.hidden = false;
  shiftForm.scrollIntoView({ behavior: "smooth", block: "center" });
}

function shiftPayload() {
  const startTime = new Date(shiftForm.elements.startTime.value);
  const endTime = new Date(shiftForm.elements.endTime.value);
  if (!Number.isFinite(startTime.getTime()) || !Number.isFinite(endTime.getTime())) {
    throw new Error("Enter valid shift start and end times.");
  }
  if (endTime <= startTime) {
    throw new Error("Shift end time must be after its start time.");
  }

  return {
    title: shiftForm.elements.title.value.trim(),
    department: shiftForm.elements.department.value.trim(),
    startTime: startTime.toISOString(),
    endTime: endTime.toISOString(),
  };
}

async function initializeDashboard() {
  const { user } = await apiRequest("/api/auth/me");
  accountLabel.textContent = `${user.name} · ${user.role}`;

  if (user.role === "MANAGER") {
    managerDashboard.hidden = false;
    await loadManagerData();
    return;
  }

  if (user.role === "STAFF") {
    staffDashboard.hidden = false;
    const { assignments } = await apiRequest("/api/assignments/me");
    renderStaffAssignments(assignments);
    return;
  }

  throw new Error("This account does not have a supported role.");
}

document.querySelector("#logout-button").addEventListener("click", async () => {
  try {
    await apiRequest("/api/auth/logout", { method: "POST" });
    window.location.assign("/");
  } catch (error) {
    showNotice(error.message, true);
  }
});

shiftForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const shiftId = shiftForm.elements.shiftId.value;

  try {
    const method = shiftId ? "PATCH" : "POST";
    const url = shiftId ? `/api/shifts/${encodeURIComponent(shiftId)}` : "/api/shifts";
    await apiRequest(url, { method, body: JSON.stringify(shiftPayload()) });
    resetShiftForm();
    await loadManagerData();
    showNotice(shiftId ? "Shift updated." : "Shift created.");
  } catch (error) {
    showNotice(error.message, true);
  }
});

cancelEditButton.addEventListener("click", resetShiftForm);

assignmentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = {
    shiftId: shiftSelect.value,
    staffId: staffSelect.value,
  };

  try {
    await apiRequest("/api/assignments", {
      method: "POST",
      body: JSON.stringify(body),
    });
    assignmentForm.reset();
    await loadManagerData();
    showNotice("Shift assigned successfully.");
  } catch (error) {
    showNotice(error.message, true);
  }
});

managerShiftsBody.addEventListener("click", async (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }
  const button = event.target.closest("[data-action]");
  if (!(button instanceof HTMLButtonElement)) {
    return;
  }

  if (button.dataset.action === "edit-shift") {
    editShift(button.dataset.id);
    return;
  }
  if (button.dataset.action !== "delete-shift") {
    return;
  }
  if (!window.confirm("Delete this shift and its assignment?")) {
    return;
  }

  try {
    await apiRequest(`/api/shifts/${encodeURIComponent(button.dataset.id)}`, { method: "DELETE" });
    await loadManagerData();
    showNotice("Shift deleted.");
  } catch (error) {
    showNotice(error.message, true);
  }
});

managerAssignmentsBody.addEventListener("click", async (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }
  const button = event.target.closest('[data-action="remove-assignment"]');
  if (!(button instanceof HTMLButtonElement)) {
    return;
  }

  try {
    await apiRequest(`/api/assignments/${encodeURIComponent(button.dataset.id)}`, {
      method: "DELETE",
    });
    await loadManagerData();
    showNotice("Assignment removed. The shift is now open.");
  } catch (error) {
    showNotice(error.message, true);
  }
});

initializeDashboard().catch((error) => {
  if (!window.location.pathname.endsWith("/")) {
    showNotice(error.message, true);
  }
});
