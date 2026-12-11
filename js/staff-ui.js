// Backend REST API endpoint for staff CRUD operations
const API_URL = "../api/staff.php";

// Escape special HTML characters to prevent XSS when inserting strings into HTML
function escapeText(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Return today's date formatted as YYYY-MM-DD in local time
function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Normalize date strings to YYYY-MM-DD or fall back to today's date
function normalizeDateInput(val) {
  const str = String(val ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  return getToday();
}

// Render a styled status badge based on staff status text
function renderStatusBadge(status) {
  const clean = String(status || "Active").trim();
  const lower = clean.toLowerCase();
  if (lower === "active") {
    return `<span class="badge bg-success-subtle text-success border border-success-subtle">${escapeText(clean)}</span>`;
  }
  if (lower === "on leave") {
    return `<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">${escapeText(clean)}</span>`;
  }
  return `<span class="badge bg-secondary-subtle text-secondary border border-secondary-subtle">${escapeText(clean)}</span>`;
}

// Send JSON requests to the staff API and validate HTTP and payload status
async function requestStaff(url, options = {}) {
  const config = {
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  };

  const res = await fetch(url, config);
  const text = await res.text();
  let data = null;

  // Parse JSON response and surface raw snippet if malformed
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Invalid JSON (${res.status}): ${text.slice(0, 120)}`);
  }

  if (!res.ok || !data || data.success === false) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }

  return data;
}

// Re-enable form controls and clear accidental disabled/readonly states
function enableAllFormControls() {
  document.querySelectorAll("input, select, textarea, button").forEach((el) => {
    if (el.id === "saveStaffButton" || el.id === "saveStaffChangesBtn") return;
    el.disabled = false;
    el.readOnly = false;
    el.style.pointerEvents = "auto";
  });
}

// Initialize staff form, table rendering, search filtering, modal editing, and CRUD handlers
document.addEventListener("DOMContentLoaded", () => {
  enableAllFormControls();

  const form = document.getElementById("staffForm");
  const tbody = document.getElementById("staffRecords");
  if (!form || !tbody) return;

  // Main create form inputs and summary/search elements
  const nameInput = document.getElementById("staff_name");
  const roleInput = document.getElementById("staff_role");
  const contactInput = document.getElementById("staff_contact");
  const shiftInput = document.getElementById("staff_shift");
  const joiningInput = document.getElementById("joining_date");
  const statusInput = document.getElementById("staff_status");
  const notesInput = document.getElementById("staff_notes");
  const saveBtn = document.getElementById("saveStaffButton");
  const totalCountEl = document.getElementById("totalStaffCount");
  const activeCountEl = document.getElementById("activeStaffCount");
  const searchInput = document.getElementById("searchStaff");

  // Edit modal container, controls, and input fields
  const modalEl = document.getElementById("editStaffModal");
  const modalTitleEl = document.getElementById("editStaffModalTitle");
  const modalForm = document.getElementById("editStaffForm");
  const closeModalBtn = document.getElementById("closeStaffModalBtn");
  const cancelModalBtn = document.getElementById("cancelStaffModalBtn");
  const saveModalBtn = document.getElementById("saveStaffChangesBtn");

  const modalNameInput = document.getElementById("modal_staff_name");
  const modalRoleInput = document.getElementById("modal_staff_role");
  const modalContactInput = document.getElementById("modal_staff_contact");
  const modalShiftInput = document.getElementById("modal_staff_shift");
  const modalJoiningInput = document.getElementById("modal_joining_date");
  const modalStatusInput = document.getElementById("modal_staff_status");
  const modalNotesInput = document.getElementById("modal_staff_notes");

  // Default joining date to today when empty
  if (joiningInput && !joiningInput.value) {
    joiningInput.value = getToday();
  }

  // In-memory staff cache, edit target ID, and submission guards
  let staffList = [];
  let activeEditingId = null;
  let isSubmitting = false;
  let isModalSubmitting = false;

  // Populate and force-show the edit modal for a selected staff record
  function openEditModal(item) {
    if (!item || !modalEl) return;
    activeEditingId = Number(item.id ?? item.staff_id ?? 0);

    if (modalTitleEl) {
      modalTitleEl.innerHTML = `<i class="bi bi-pencil-square me-2" aria-hidden="true"></i>Update Staff: ${escapeText(item.staff_name || "")}`;
    }
    if (modalNameInput) modalNameInput.value = item.staff_name || "";
    if (modalRoleInput) modalRoleInput.value = item.staff_role || "";
    if (modalContactInput) modalContactInput.value = item.staff_contact || "";
    if (modalShiftInput) modalShiftInput.value = item.staff_shift || "";
    if (modalJoiningInput) modalJoiningInput.value = normalizeDateInput(item.joining_date);
    if (modalStatusInput) modalStatusInput.value = item.staff_status || "Active";
    if (modalNotesInput) modalNotesInput.value = item.staff_notes || "";

    document.querySelectorAll(".modal-backdrop").forEach((b) => b.remove());
    modalEl.classList.add("show");
    modalEl.style.setProperty("display", "block", "important");
    modalEl.style.setProperty("visibility", "visible", "important");
    modalEl.style.setProperty("opacity", "1", "important");
    modalEl.style.setProperty("pointer-events", "auto", "important");
    modalEl.style.setProperty("z-index", "1060", "important");
    modalEl.removeAttribute("aria-hidden");
    modalEl.setAttribute("aria-modal", "true");
    document.body.classList.add("modal-open");
    enableAllFormControls();
  }

  // Hide the edit modal, clean up backdrops/body lock styles, and reset edit state
  function closeEditModal() {
    if (!modalEl) return;
    modalEl.classList.remove("show");
    modalEl.style.setProperty("display", "none", "important");
    modalEl.style.removeProperty("visibility");
    modalEl.style.removeProperty("opacity");
    modalEl.style.removeProperty("pointer-events");
    modalEl.setAttribute("aria-hidden", "true");
    modalEl.removeAttribute("aria-modal");
    document.querySelectorAll(".modal-backdrop").forEach((b) => b.remove());
    document.body.classList.remove("modal-open");
    document.body.style.removeProperty("overflow");
    document.body.style.removeProperty("padding-right");
    activeEditingId = null;
    enableAllFormControls();
  }

  // Bind modal close button, cancel button, and outside-backdrop click dismissal
  closeModalBtn?.addEventListener("click", closeEditModal);
  cancelModalBtn?.addEventListener("click", closeEditModal);
  modalEl?.addEventListener("click", (e) => {
    if (e.target === modalEl) closeEditModal();
  });

  // Reset main form fields back to default values
  function resetForm() {
    form.reset();
    if (joiningInput) joiningInput.value = getToday();
    if (statusInput) statusInput.value = "Active";
    if (saveBtn) {
      saveBtn.textContent = "Save Staff Member";
      saveBtn.disabled = false;
    }
    enableAllFormControls();
  }

  // Recalculate and display total and active staff counts
  function updateSummary() {
    const total = staffList.length;
    const active = staffList.filter(
      (row) => String(row.staff_status || "").trim().toLowerCase() === "active"
    ).length;

    if (totalCountEl) totalCountEl.textContent = String(total);
    if (activeCountEl) activeCountEl.textContent = String(active);
  }

  // Filter cached records by search query and render table rows or status messages
  function showTable(errorMessage = "") {
    updateSummary();

    if (errorMessage) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="text-center text-danger py-4">
            ${escapeText(errorMessage)}
          </td>
        </tr>
      `;
      return;
    }

    const query = (searchInput?.value || "").trim().toLowerCase();
    const rows = query
      ? staffList.filter((item) => {
          const rowId = item.id ?? item.staff_id;
          return [
            rowId,
            item.staff_name,
            item.staff_role,
            item.staff_contact,
            item.staff_shift,
            item.joining_date,
            item.staff_status,
            item.staff_notes
          ]
            .join(" ")
            .toLowerCase()
            .includes(query);
        })
      : staffList;

    if (rows.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="text-center text-muted py-4">
            ${query ? "No matching staff records found." : "No staff members recorded yet."}
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = rows
      .map((item) => {
        const rowId = item.id ?? item.staff_id;
        return `
          <tr>
            <td class="text-muted small fw-semibold">#${escapeText(rowId)}</td>
            <td class="fw-bold text-dark">${escapeText(item.staff_name)}</td>
            <td>${escapeText(item.staff_role)}</td>
            <td>${escapeText(item.staff_contact)}</td>
            <td><span class="badge bg-light text-dark border">${escapeText(item.staff_shift)}</span></td>
            <td class="text-muted small">${escapeText(normalizeDateInput(item.joining_date))}</td>
            <td>${renderStatusBadge(item.staff_status)}</td>
            <td>
              <button type="button" class="btn btn-sm btn-link text-decoration-none fw-bold p-0 text-primary edit-btn" data-id="${escapeText(rowId)}">Edit</button>
              <span class="text-muted mx-1">|</span>
              <button type="button" class="btn btn-sm btn-link text-danger text-decoration-none fw-bold p-0 del-btn" data-id="${escapeText(rowId)}">Delete</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  // Fetch latest staff list from the API (cache-busted) and update the table
  async function loadStaff() {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-muted py-4">Loading staff records...</td>
      </tr>
    `;

    try {
      const result = await requestStaff(`${API_URL}?_t=${Date.now()}`);
      staffList = Array.isArray(result.data) ? result.data : [];
      showTable();
    } catch (err) {
      staffList = [];
      showTable(err.message || "Could not load staff records from server.");
    }
  }

  // Handle new staff creation via POST
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const staff_name = nameInput?.value.trim() || "";
    const staff_role = roleInput?.value || "";
    const staff_contact = contactInput?.value.trim() || "";
    const staff_shift = shiftInput?.value || "";
    const joining_date = normalizeDateInput(joiningInput?.value);
    const staff_status = statusInput?.value || "Active";
    const staff_notes = notesInput?.value.trim() || "";

    if (!staff_name || !staff_role || !staff_contact || !staff_shift) return;

    isSubmitting = true;
    if (saveBtn) saveBtn.disabled = true;

    try {
      await requestStaff(API_URL, {
        method: "POST",
        body: JSON.stringify({
          staff_name,
          staff_role,
          staff_contact,
          staff_shift,
          joining_date,
          staff_status,
          staff_notes
        })
      });

      await loadStaff();
      resetForm();
    } catch (err) {
      alert(err.message || "Failed to save staff member.");
    } finally {
      isSubmitting = false;
      if (saveBtn) saveBtn.disabled = false;
    }
  });

  // Handle editing an existing staff member via PUT
  modalForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!activeEditingId || isModalSubmitting) return;

    const staff_name = modalNameInput?.value.trim() || "";
    const staff_role = modalRoleInput?.value || "";
    const staff_contact = modalContactInput?.value.trim() || "";
    const staff_shift = modalShiftInput?.value || "";
    const joining_date = normalizeDateInput(modalJoiningInput?.value);
    const staff_status = modalStatusInput?.value || "Active";
    const staff_notes = modalNotesInput?.value.trim() || "";

    if (!staff_name || !staff_role || !staff_contact || !staff_shift) return;

    isModalSubmitting = true;
    if (saveModalBtn) saveModalBtn.disabled = true;

    try {
      await requestStaff(API_URL, {
        method: "PUT",
        body: JSON.stringify({
          id: activeEditingId,
          staff_name,
          staff_role,
          staff_contact,
          staff_shift,
          joining_date,
          staff_status,
          staff_notes
        })
      });

      closeEditModal();
      await loadStaff();
    } catch (err) {
      alert(err.message || "Failed to update staff member.");
    } finally {
      isModalSubmitting = false;
      if (saveModalBtn) saveModalBtn.disabled = false;
    }
  });

  // Defer resetForm until native form reset clears input values
  form.addEventListener("reset", () => {
    setTimeout(resetForm, 0);
  });

  // Delegate Edit and Delete button clicks on table rows
  tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const id = String(btn.dataset.id || "").trim();
    if (!id) return;

    if (btn.classList.contains("edit-btn")) {
      const item = staffList.find((row) => String(row.id ?? row.staff_id) === id);
      if (item) openEditModal(item);
      return;
    }

    if (btn.classList.contains("del-btn")) {
      btn.disabled = true;
      try {
        await requestStaff(`${API_URL}?id=${encodeURIComponent(id)}`, {
          method: "DELETE"
        });

        await loadStaff();
      } catch (err) {
        btn.disabled = false;
        alert(err.message || "Failed to delete staff member.");
      }
    }
  });

  // Re-render filtered rows live as the user types in the search box
  searchInput?.addEventListener("input", () => showTable());

  // Initial load of staff records
  loadStaff();
});