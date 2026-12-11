// Import chart rendering utilities for the Medical and Academic analytics panels
import { renderMedicalAnalytics } from "./utils/medicalChart.js";
import { renderAcademicAnalytics } from "./utils/academicChart.js";

// Backend REST endpoint for child registration, medical, academic, and profile operations
const API_URL = "../api/children.php";

// Predefined medical condition options for the medical dropdown
const MEDICAL_CONDITIONS = [
  "Healthy / Routine",
  "Seasonal Flu & Fever",
  "Chest Infection / Asthma",
  "Skin Allergy",
  "Stomach Infection"
];

// Allowed medical treatment/health status options
const HEALTH_STATUSES = [
  "Healthy",
  "Under Treatment",
  "Recovered"
];

// Grade 1 through 12 plus Pass Out / Graduated options for academic records
const ACADEMIC_GRADES = [
  ...Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`),
  "Pass Out / Graduated"
];

// Escape special HTML characters to prevent XSS when injecting dynamic strings into HTML templates
function escapeHtml(text = "") {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Build an HTML <select> element for medical conditions with the matching option selected
function createConditionSelect(selectedValue = "Healthy / Routine") {
  return `<select class="field-select med-condition-select">${MEDICAL_CONDITIONS.map(
    (cond) => `<option value="${escapeHtml(cond)}" ${cond === selectedValue ? "selected" : ""}>${escapeHtml(cond)}</option>`
  ).join("")}</select>`;
}

// Build an HTML <select> element for health/treatment status
function createStatusSelect(selectedValue = "Healthy") {
  return `<select class="field-select med-status-select">${HEALTH_STATUSES.map(
    (st) => `<option value="${escapeHtml(st)}" ${st === selectedValue ? "selected" : ""}>${escapeHtml(st)}</option>`
  ).join("")}</select>`;
}

// Build an HTML <select> element for academic grades (Grade 1-12 & Pass Out / Graduated)
function createGradeSelect(selectedGrade = "Grade 1") {
  return `<select class="field-select acad-grade-select">${ACADEMIC_GRADES.map(
    (grade) => `<option value="${escapeHtml(grade)}" ${grade === selectedGrade ? "selected" : ""}>${escapeHtml(grade)}</option>`
  ).join("")}</select>`;
}

// Send an HTTP request to the children API, parse JSON safely, and throw on HTTP/API errors
async function requestChildren(url, options = {}) {
  const res = await fetch(url, {
    // Bypass browser cache so fresh server data is always fetched
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  // Read raw text first so non-JSON responses can be reported clearly
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Invalid JSON (${res.status}): ${text.slice(0, 120)}`);
  }

  // Throw if HTTP status failed or backend explicitly returned success: false
  if (!res.ok || !data || data.success === false) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }

  return data;
}

// Main controller that initializes tabs, forms, tables, modal, search, and analytics charts
export function initChildWelfareUI() {
  // Sub-navigation tab buttons and corresponding tab panels
  const tabs = document.querySelectorAll(".welfare-tab-btn");
  const panels = {
    registration: document.getElementById("tab-registration"),
    medical: document.getElementById("tab-medical"),
    academic: document.getElementById("tab-academic")
  };

  // Registration tab DOM references
  const regForm = document.getElementById("childRegistrationForm");
  const childTableBody = document.getElementById("childTable");
  const countHeading = document.getElementById("registeredCountHeading");
  const searchInput = document.getElementById("searchChild");

  // Medical tab mount and table body references
  const medicalAnalyticsMount = "#medicalAnalyticsMount";
  const medicalTableBody = document.getElementById("medicalTableBody");

  // Academic tab mount and table body references
  const academicAnalyticsMount = "#academicAnalyticsMount";
  const academicTableBody = document.getElementById("academicTableBody");

  // Edit/view profile modal elements and form inputs
  const modalEl = document.getElementById("sampleChildModal");
  const modalTitleEl = document.getElementById("sampleChildModalTitle");
  const modalForm = document.getElementById("sampleChildEditForm") || modalEl?.querySelector("form") || null;
  const modalNameInput = modalForm?.querySelector('[name="name"]') || null;
  const modalGenderInput = modalForm?.querySelector('[name="gender"]') || null;
  const modalDobInput = modalForm?.querySelector('[name="date_of_birth"]') || null;
  const modalAdmissionInput = modalForm?.querySelector('[name="admission_date"]') || null;
  const modalGuardianInput = modalForm?.querySelector('[name="guardian"]') || null;
  const saveChangesBtn = document.getElementById("saveSampleChildBtn") || modalForm?.querySelector('button[type="submit"]') || null;
  const closeHeaderBtn = document.getElementById("closeSampleChildModalBtn");
  const cancelFooterBtn = document.getElementById("cancelSampleChildBtn");

  // Local state holding the child being edited in the modal and all fetched children
  let activeEditingChildId = null;
  let childrenList = [];

  // Populate and show the profile view/update modal for a selected child
  function openSampleModal(child) {
    if (!child || !modalEl) return;
    activeEditingChildId = Number(child.child_id || 0);

    if (modalTitleEl) {
      modalTitleEl.innerHTML = `<i class="bi bi-person-badge me-2" aria-hidden="true"></i>View / Update Profile: ${escapeHtml(child.name || "")}`;
    }
    if (modalNameInput) modalNameInput.value = child.name ?? "";
    if (modalGenderInput) modalGenderInput.value = child.gender ?? "Female";
    if (modalDobInput) modalDobInput.value = child.date_of_birth ?? "";
    if (modalAdmissionInput) modalAdmissionInput.value = child.admission_date ?? "";
    if (modalGuardianInput) modalGuardianInput.value = child.guardian ?? "";

    // Clean up any leftover backdrops and display the modal manually
    document.querySelectorAll(".modal-backdrop").forEach((b) => b.remove());
    modalEl.classList.add("show");
    modalEl.style.display = "block";
    modalEl.removeAttribute("aria-hidden");
    modalEl.setAttribute("aria-modal", "true");
    document.body.classList.add("modal-open");
  }

  // Hide the profile modal and clean up body modal classes/styles
  function closeSampleModal() {
    if (!modalEl) return;
    modalEl.classList.remove("show");
    modalEl.style.display = "none";
    modalEl.setAttribute("aria-hidden", "true");
    modalEl.removeAttribute("aria-modal");
    document.querySelectorAll(".modal-backdrop").forEach((b) => b.remove());
    document.body.classList.remove("modal-open");
    document.body.style.removeProperty("overflow");
    document.body.style.removeProperty("padding-right");
  }

  // Bind modal close triggers (header button, cancel button, and clicking outside modal card)
  closeHeaderBtn?.addEventListener("click", closeSampleModal);
  cancelFooterBtn?.addEventListener("click", closeSampleModal);

  modalEl?.addEventListener("click", (e) => {
    if (e.target === modalEl) {
      closeSampleModal();
    }
  });

  // Submit updated profile fields via PUT request and reload child records
  modalForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!activeEditingChildId) return;

    const name = modalNameInput?.value.trim() || "";
    const gender = modalGenderInput?.value.trim() || "";
    const date_of_birth = modalDobInput?.value.trim() || "";
    const admission_date = modalAdmissionInput?.value.trim() || "";
    const guardian = modalGuardianInput?.value.trim() || "";

    if (!name || !gender) {
      alert("Full Name and Gender are required.");
      return;
    }

    if (saveChangesBtn) saveChangesBtn.disabled = true;
    try {
      await requestChildren(API_URL, {
        method: "PUT",
        body: JSON.stringify({
          child_id: activeEditingChildId,
          section: "profile",
          name,
          gender,
          date_of_birth,
          admission_date,
          guardian
        })
      });
      closeSampleModal();
      await loadChildren();
    } catch (err) {
      alert(err.message || "Failed to update child profile.");
    } finally {
      if (saveChangesBtn) saveChangesBtn.disabled = false;
    }
  });

  // Read current medical values from every row in the medical table
  function collectMedicalRecords() {
    if (!medicalTableBody) return [];
    return Array.from(medicalTableBody.querySelectorAll("tr")).map((row) => ({
      name: row.querySelector(".med-child-name")?.textContent?.trim() || "",
      condition: row.querySelector(".med-condition-select")?.value || "Healthy / Routine",
      status: row.querySelector(".med-status-select")?.value || "Healthy",
      checkupDate: row.querySelector(".med-checkup-date")?.value || ""
    }));
  }

  // Re-render the medical chart & summary using live table values
  function refreshMedicalAnalytics() {
    try {
      renderMedicalAnalytics(medicalAnalyticsMount, collectMedicalRecords());
    } catch {}
  }

  // Attach live chart refresh on condition change and backend save handler on Save button
  function bindMedicalRowEvents(row) {
    row.querySelector(".med-condition-select")?.addEventListener("change", refreshMedicalAnalytics);
    const saveBtn = row.querySelector(".med-save-btn");
    saveBtn?.addEventListener("click", async () => {
      const childId = Number(row.dataset.childId || 0);
      const disease_name = row.querySelector(".med-condition-select")?.value || "Healthy / Routine";
      const medical_status = row.querySelector(".med-status-select")?.value || "Healthy";
      const last_checkup = row.querySelector(".med-checkup-date")?.value || "";
      refreshMedicalAnalytics();
      if (!childId) return;

      const originalText = saveBtn.textContent;
      saveBtn.disabled = true;
      try {
        await requestChildren(API_URL, {
          method: "PUT",
          body: JSON.stringify({ child_id: childId, section: "medical", disease_name, medical_status, last_checkup })
        });
        saveBtn.textContent = "Saved";
        setTimeout(() => { saveBtn.textContent = originalText; }, 900);
      } catch (err) {
        alert(err.message || "Failed to save medical record.");
      } finally {
        saveBtn.disabled = false;
      }
    });
  }

  // Read current grade, attendance, marks, and school values from every academic row
  function collectAcademicRecords() {
    if (!academicTableBody) return [];
    return Array.from(academicTableBody.querySelectorAll("tr")).map((row) => ({
      name: row.querySelector(".acad-child-name")?.textContent?.trim() || "",
      grade: row.querySelector(".acad-grade-select")?.value || "Grade 1",
      attendance: Number(row.querySelector(".acad-attendance-input")?.value ?? 90),
      marks: Number(row.querySelector(".acad-marks-input")?.value ?? 85),
      school: row.querySelector(".acad-school-input")?.value?.trim() || ""
    }));
  }

  // Re-render the academic doughnut chart & summary using live table values
  function refreshAcademicAnalytics() {
    try {
      renderAcademicAnalytics(academicAnalyticsMount, collectAcademicRecords());
    } catch {}
  }

  // Attach live chart refresh on grade/attendance edits and backend save handler on Save button
  function bindAcademicRowEvents(row) {
    row.querySelector(".acad-grade-select")?.addEventListener("change", refreshAcademicAnalytics);
    row.querySelector(".acad-attendance-input")?.addEventListener("input", refreshAcademicAnalytics);
    const saveBtn = row.querySelector(".acad-save-btn");
    saveBtn?.addEventListener("click", async () => {
      const childId = Number(row.dataset.childId || 0);
      const grade_level = row.querySelector(".acad-grade-select")?.value || "Grade 1";
      const attendance_rate = Number(row.querySelector(".acad-attendance-input")?.value ?? 90);
      const academic_percentage = Number(row.querySelector(".acad-marks-input")?.value ?? 85);
      const academic_record = row.querySelector(".acad-school-input")?.value?.trim() || "";
      refreshAcademicAnalytics();
      if (!childId) return;

      const originalText = saveBtn.textContent;
      saveBtn.disabled = true;
      try {
        await requestChildren(API_URL, {
          method: "PUT",
          body: JSON.stringify({ child_id: childId, section: "academic", grade_level, attendance_rate, academic_percentage, academic_record })
        });
        saveBtn.textContent = "Saved";
        setTimeout(() => { saveBtn.textContent = originalText; }, 900);
      } catch (err) {
        alert(err.message || "Failed to save academic record.");
      } finally {
        saveBtn.disabled = false;
      }
    });
  }

  // Update the heading showing how many children are currently registered
  function updateRegisteredCount() {
    if (countHeading) {
      countHeading.textContent = `Registered children (${childrenList.length})`;
    }
  }

  // Render registration, medical, and academic tables (or an error state) and refresh analytics
  function renderAllTables(errorMessage = "") {
    updateRegisteredCount();

    // Display error row and clear dependent tables/charts if fetching failed
    if (errorMessage) {
      if (childTableBody) {
        childTableBody.innerHTML = `<tr><td colspan="6" class="text-center text-danger py-4">${escapeHtml(errorMessage)}</td></tr>`;
      }
      if (medicalTableBody) medicalTableBody.innerHTML = "";
      if (academicTableBody) academicTableBody.innerHTML = "";
      refreshMedicalAnalytics();
      refreshAcademicAnalytics();
      return;
    }

    // Filter children for the registration table based on search input text
    const q = (searchInput?.value || "").trim().toLowerCase();
    const filteredChildren = q
      ? childrenList.filter((item) =>
          [item.child_id, item.name, item.gender, item.date_of_birth, item.admission_date, item.guardian, item.grade_level, item.disease_name, item.medical_status]
            .join(" ")
            .toLowerCase()
            .includes(q)
        )
      : childrenList;

    // Render registration table rows and bind View/Update modal + Delete row actions
    if (childTableBody) {
      childTableBody.innerHTML = filteredChildren
        .map(
          (item) => `
          <tr data-child-id="${escapeHtml(item.child_id)}" data-child-name="${escapeHtml(item.name)}">
            <td class="fw-bold text-dark">${escapeHtml(item.name)}</td>
            <td>${escapeHtml(item.gender)}</td>
            <td>${escapeHtml(item.date_of_birth || "-")}</td>
            <td>${escapeHtml(item.admission_date || "-")}</td>
            <td class="text-muted small">${escapeHtml(item.guardian || "-")}</td>
            <td>
              <button type="button" class="btn btn-sm btn-link text-decoration-none fw-bold p-0 text-primary view-update-btn" data-child-id="${escapeHtml(item.child_id)}">View / Update</button>
              <span class="text-muted mx-1">|</span>
              <button type="button" class="btn btn-sm btn-link text-danger text-decoration-none fw-bold p-0 del-row-btn" data-child-id="${escapeHtml(item.child_id)}">Delete</button>
            </td>
          </tr>
        `
        )
        .join("");

      childTableBody.querySelectorAll(".view-update-btn").forEach((btn) => {
        btn.addEventListener("click", (e) => {
          e.preventDefault();
          const childId = Number(btn.dataset.childId || 0);
          const child = childrenList.find((row) => Number(row.child_id) === childId);
          if (child) openSampleModal(child);
        });
      });

      childTableBody.querySelectorAll(".del-row-btn").forEach((delBtn) => {
        delBtn.addEventListener("click", async () => {
          const childId = Number(delBtn.dataset.childId || 0);
          if (!childId) return;
          delBtn.disabled = true;
          try {
            await requestChildren(`${API_URL}?child_id=${encodeURIComponent(childId)}`, { method: "DELETE" });
            await loadChildren();
          } catch (err) {
            delBtn.disabled = false;
            alert(err.message || "Failed to delete child record.");
          }
        });
      });
    }

    // Default checkup date (YYYY-MM-DD) when no checkup date is stored yet
    const today = new Date().toISOString().split("T")[0];

    // Render medical table rows and bind row events
    if (medicalTableBody) {
      medicalTableBody.innerHTML = childrenList
        .map(
          (item) => `
          <tr data-child-id="${escapeHtml(item.child_id)}" data-child-name="${escapeHtml(item.name)}">
            <td class="fw-bold text-dark med-child-name">${escapeHtml(item.name)}</td>
            <td>${createConditionSelect(item.disease_name || "Healthy / Routine")}</td>
            <td>${createStatusSelect(item.medical_status || "Healthy")}</td>
            <td><input type="date" class="field-input med-checkup-date" value="${escapeHtml(item.last_checkup || today)}" /></td>
            <td><button type="button" class="btn-primary-brand med-save-btn">Save</button></td>
          </tr>
        `
        )
        .join("");
      medicalTableBody.querySelectorAll("tr").forEach(bindMedicalRowEvents);
    }

    // Render academic table rows and bind row events
    if (academicTableBody) {
      academicTableBody.innerHTML = childrenList
        .map(
          (item) => `
          <tr data-child-id="${escapeHtml(item.child_id)}" data-child-name="${escapeHtml(item.name)}">
            <td class="fw-bold text-dark acad-child-name">${escapeHtml(item.name)}</td>
            <td>${createGradeSelect(item.grade_level || item.class || "Grade 1")}</td>
            <td><input type="number" class="field-input acad-attendance-input" value="${escapeHtml(item.attendance_rate ?? 94)}" min="0" max="100" /></td>
            <td><input type="number" class="field-input acad-marks-input" value="${escapeHtml(item.academic_percentage ?? 85)}" min="0" max="100" /></td>
            <td><input type="text" class="field-input acad-school-input" value="${escapeHtml(item.academic_record || "CareNest Public School, Islamabad")}" /></td>
            <td><button type="button" class="btn-primary-brand acad-save-btn">Save</button></td>
          </tr>
        `
        )
        .join("");
      academicTableBody.querySelectorAll("tr").forEach(bindAcademicRowEvents);
    }

    // Sync both charts with the newly rendered table rows
    refreshMedicalAnalytics();
    refreshAcademicAnalytics();
  }

  // Fetch all children from the backend API and render tables/analytics
  async function loadChildren() {
    try {
      const result = await requestChildren(`${API_URL}?_t=${Date.now()}`);
      childrenList = Array.isArray(result.data) ? result.data : [];
      renderAllTables();
    } catch (err) {
      childrenList = [];
      renderAllTables(err.message || "Could not load children from server.");
    }
  }

  // Switch active tab button and toggle visibility of registration, medical, and academic panels
  tabs.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabs.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", active ? "true" : "false");
      });
      Object.entries(panels).forEach(([key, el]) => {
        el?.classList.toggle("d-none", key !== target);
      });
      if (target === "medical") refreshMedicalAnalytics();
      else if (target === "academic") refreshAcademicAnalytics();
    });
  });

  // Handle new child registration form submission via POST request
  regForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("childName")?.value.trim() || "";
    const age = document.getElementById("childAge")?.value.trim() || "";
    const gender = document.getElementById("childGender")?.value || "";
    const date_of_birth = document.getElementById("childDob")?.value || "";
    const admission_date = document.getElementById("admissionDate")?.value || "";
    const guardian = document.getElementById("childGuardian")?.value.trim() || "";

    if (!name || !gender) return;

    const submitBtn = regForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      await requestChildren(API_URL, {
        method: "POST",
        body: JSON.stringify({ name, age, gender, date_of_birth, admission_date, guardian })
      });
      await loadChildren();
      regForm.reset();
    } catch (err) {
      alert(err.message || "Failed to register child.");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  // Re-render filtered table rows as the user types in the search box
  searchInput?.addEventListener("input", () => renderAllTables());

  // Initial load of child records on UI startup
  loadChildren();
}