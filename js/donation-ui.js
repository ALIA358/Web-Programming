// Backend endpoint for donation records
const API_URL = "../api/donations.php";

// Escape HTML characters to prevent XSS
function escapeText(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Return today's date as YYYY-MM-DD
function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// Extract YYYY-MM-DD or fall back to today
function normalizeDateInput(val) {
  const str = String(val ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  return getToday();
}

// Check if donation type is goods/items
function isGoodsType(type) {
  return String(type ?? "").trim().toLowerCase() === "goods";
}

// Format number as PKR currency
function formatMoney(amount) {
  const num = Number(amount) || 0;
  return `Rs. ${num.toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

// Format row value as item count or PKR amount
function formatRowValue(item) {
  const val = Number(item.amount) || 0;
  if (isGoodsType(item.donation_type)) {
    const qtyLabel = val === 1 ? "item" : "items";
    return `${val.toLocaleString("en-PK")} ${qtyLabel}`;
  }
  return formatMoney(val);
}

// Fetch JSON from donations API and throw on failure
async function requestDonations(url, options = {}) {
  const config = {
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  };

  const res = await fetch(url, config);
  const data = await res.json().catch(() => null);

  if (!res.ok || !data || data.success === false) {
    throw new Error(data?.message || `Request failed (${res.status})`);
  }

  return data;
}

// Swap positions of two DOM elements in their parent
function swapFieldGroups(groupA, groupB) {
  if (!groupA || !groupB || !groupA.parentNode || !groupB.parentNode) return;
  if (groupA === groupB) return;

  const placeholder = document.createElement("span");
  groupA.parentNode.insertBefore(placeholder, groupA);
  groupB.parentNode.insertBefore(groupA, groupB);
  placeholder.parentNode.insertBefore(groupB, placeholder);
  placeholder.remove();
}

// Initialize donation form, table, search, and edit modal on DOM ready
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("donationForm");
  const tbody = document.getElementById("donationRecords");
  if (!form || !tbody) return;

  // Main form and summary DOM elements
  const nameInput = document.getElementById("donor_name");
  const contactInput = document.getElementById("contact");
  const amountInput = document.getElementById("amount");
  const amountLabel = amountInput?.closest(".field-group")?.querySelector(".field-label");
  const dateInput = document.getElementById("donation_date");
  const typeInput = document.getElementById("donation_type");
  const detailsInput = document.getElementById("details");
  const saveBtn = document.getElementById("saveButton");
  const totalCountEl = document.getElementById("totalRecords");
  const totalAmountEl = document.getElementById("totalAmount");
  const searchInput = document.getElementById("searchDonation");

  // Edit modal DOM elements
  const modalEl = document.getElementById("editDonationModal");
  const modalTitleEl = document.getElementById("editDonationModalTitle");
  const modalForm = document.getElementById("editDonationForm");
  const closeModalBtn = document.getElementById("closeDonationModalBtn");
  const cancelModalBtn = document.getElementById("cancelDonationModalBtn");
  const saveModalBtn = document.getElementById("saveDonationChangesBtn");

  // Edit modal input fields
  const modalNameInput = document.getElementById("modal_donor_name");
  const modalContactInput = document.getElementById("modal_contact");
  const modalAmountInput = document.getElementById("modal_amount");
  const modalAmountLabel = document.getElementById("modal_amount_label");
  const modalDateInput = document.getElementById("modal_donation_date");
  const modalTypeInput = document.getElementById("modal_donation_type");
  const modalDetailsInput = document.getElementById("modal_details");

  // Reorder type and amount fields
  const amountGroup = amountInput?.closest(".field-group");
  const typeGroup = typeInput?.closest(".field-group");
  swapFieldGroups(amountGroup, typeGroup);

  // Ensure all form controls are editable
  form.querySelectorAll("input, select, textarea").forEach((field) => {
    field.disabled = false;
    field.readOnly = false;
  });

  // Set default donation date to today
  if (dateInput && !dateInput.value) {
    dateInput.value = getToday();
  }

  // Switch amount/quantity label and input rules by donation type
  function syncFieldLabels(typeSelect, labelEl, inputEl) {
    const goodsSelected = isGoodsType(typeSelect?.value);
    if (labelEl) {
      labelEl.textContent = goodsSelected ? "QUANTITY (ITEMS) *" : "AMOUNT (RS.) *";
    }
    if (inputEl) {
      inputEl.placeholder = goodsSelected ? "Enter quantity" : "Enter amount";
      inputEl.min = goodsSelected ? "1" : "0.01";
      inputEl.step = goodsSelected ? "1" : "any";
      inputEl.setCustomValidity("");
    }
  }

  // Sync labels and clear validation errors on form inputs
  syncFieldLabels(typeInput, amountLabel, amountInput);
  typeInput?.addEventListener("change", () => syncFieldLabels(typeInput, amountLabel, amountInput));
  amountInput?.addEventListener("input", () => amountInput.setCustomValidity(""));

  // Sync labels and clear validation errors on modal inputs
  syncFieldLabels(modalTypeInput, modalAmountLabel, modalAmountInput);
  modalTypeInput?.addEventListener("change", () => syncFieldLabels(modalTypeInput, modalAmountLabel, modalAmountInput));
  modalAmountInput?.addEventListener("input", () => modalAmountInput.setCustomValidity(""));

  // Client state for records, active modal edit ID, and submit locks
  let donations = [];
  let activeEditingId = null;
  let isSubmitting = false;
  let isModalSubmitting = false;

  // Populate and show the edit modal for a donation
  function openEditModal(item) {
    if (!item || !modalEl) return;
    activeEditingId = Number(item.id ?? item.donation_id ?? 0);

    if (modalTitleEl) {
      modalTitleEl.innerHTML = `<i class="bi bi-pencil-square me-2" aria-hidden="true"></i>Update Donation: ${escapeText(item.donor_name || "")}`;
    }
    if (modalNameInput) modalNameInput.value = item.donor_name || "";
    if (modalContactInput) modalContactInput.value = item.contact || "";
    if (modalAmountInput) modalAmountInput.value = String(item.amount ?? "");
    if (modalDateInput) modalDateInput.value = normalizeDateInput(item.donation_date);
    if (modalTypeInput) modalTypeInput.value = item.donation_type || "";
    if (modalDetailsInput) modalDetailsInput.value = item.details || "";

    syncFieldLabels(modalTypeInput, modalAmountLabel, modalAmountInput);

    // Display modal and clean up stray backdrops
    document.querySelectorAll(".modal-backdrop").forEach((b) => b.remove());
    modalEl.classList.add("show");
    modalEl.style.display = "block";
    modalEl.style.opacity = "1";
    modalEl.removeAttribute("aria-hidden");
    modalEl.setAttribute("aria-modal", "true");
    document.body.classList.add("modal-open");
  }

  // Hide edit modal and reset modal state
  function closeEditModal() {
    if (!modalEl) return;
    modalEl.classList.remove("show");
    modalEl.style.display = "none";
    modalEl.style.opacity = "";
    modalEl.setAttribute("aria-hidden", "true");
    modalEl.removeAttribute("aria-modal");
    document.querySelectorAll(".modal-backdrop").forEach((b) => b.remove());
    document.body.classList.remove("modal-open");
    document.body.style.removeProperty("overflow");
    document.body.style.removeProperty("padding-right");
    activeEditingId = null;
  }

  // Close edit modal on close button, cancel button, or backdrop click
  closeModalBtn?.addEventListener("click", closeEditModal);
  cancelModalBtn?.addEventListener("click", closeEditModal);
  modalEl?.addEventListener("click", (e) => {
    if (e.target === modalEl) closeEditModal();
  });

  // Reset main form fields and button state
  function resetForm() {
    form.reset();
    if (dateInput) dateInput.value = getToday();
    if (saveBtn) {
      saveBtn.textContent = "Save Donation";
      saveBtn.disabled = false;
    }
    syncFieldLabels(typeInput, amountLabel, amountInput);
  }

  // Update total count and total cash donations summary
  function updateSummary() {
    const cashSum = donations.reduce((total, item) => {
      if (isGoodsType(item.donation_type)) return total;
      return total + (Number(item.amount) || 0);
    }, 0);

    if (totalCountEl) totalCountEl.textContent = String(donations.length);
    if (totalAmountEl) totalAmountEl.textContent = formatMoney(cashSum);
  }

  // Render filtered donation rows or status/error message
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

    // Filter records by search query
    const query = (searchInput?.value || "").trim().toLowerCase();
    const rows = query
      ? donations.filter((item) => {
          const rowId = item.id ?? item.donation_id;
          return [
            rowId,
            item.donor_name,
            item.contact,
            item.amount,
            formatRowValue(item),
            item.donation_date,
            item.donation_type,
            item.details
          ]
            .join(" ")
            .toLowerCase()
            .includes(query);
        })
      : donations;

    if (rows.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="text-center text-muted py-4">
            ${query ? "No matching donations found." : "No donations recorded yet."}
          </td>
        </tr>
      `;
      return;
    }

    // Render table rows
    tbody.innerHTML = rows
      .map((item) => {
        const rowId = item.id ?? item.donation_id;
        const goods = isGoodsType(item.donation_type);
        const valueClass = goods ? "fw-bold text-dark" : "fw-bold text-success";
        return `
          <tr>
            <td class="text-muted small fw-semibold">#${escapeText(rowId)}</td>
            <td class="fw-bold text-dark">${escapeText(item.donor_name)}</td>
            <td>${escapeText(item.contact)}</td>
            <td class="${valueClass}">${escapeText(formatRowValue(item))}</td>
            <td class="text-muted small">${escapeText(normalizeDateInput(item.donation_date))}</td>
            <td><span class="badge bg-light text-dark border">${escapeText(item.donation_type)}</span></td>
            <td class="text-muted small">${escapeText(item.details || "—")}</td>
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

  // Fetch donations from API and refresh table
  async function loadDonations() {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-muted py-4">Loading donations...</td>
      </tr>
    `;

    try {
      const result = await requestDonations(`${API_URL}?_t=${Date.now()}`);
      donations = Array.isArray(result.data) ? result.data : [];
      showTable();
    } catch (err) {
      donations = [];
      showTable(err.message || "Could not load donations from server.");
    }
  }

  // Create a new donation via POST
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    syncFieldLabels(typeInput, amountLabel, amountInput);

    const donor_name = nameInput?.value.trim() || "";
    const contact = contactInput?.value.trim() || "";
    const amount = Number(amountInput?.value || 0);
    const donation_date = normalizeDateInput(dateInput?.value);
    const donation_type = typeInput?.value || "";
    const details = detailsInput?.value.trim() || "";

    if (!donor_name || !contact || amount <= 0 || !donation_type) return;

    isSubmitting = true;
    if (saveBtn) saveBtn.disabled = true;

    try {
      await requestDonations(API_URL, {
        method: "POST",
        body: JSON.stringify({
          donor_name,
          contact,
          amount,
          donation_date,
          donation_type,
          details
        })
      });

      await loadDonations();
      resetForm();
    } catch (err) {
      alert(err.message || "Failed to save donation.");
    } finally {
      isSubmitting = false;
      if (saveBtn) saveBtn.disabled = false;
    }
  });

  // Update an existing donation via PUT
  modalForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!activeEditingId || isModalSubmitting) return;
    syncFieldLabels(modalTypeInput, modalAmountLabel, modalAmountInput);

    const donor_name = modalNameInput?.value.trim() || "";
    const contact = modalContactInput?.value.trim() || "";
    const amount = Number(modalAmountInput?.value || 0);
    const donation_date = normalizeDateInput(modalDateInput?.value);
    const donation_type = modalTypeInput?.value || "";
    const details = modalDetailsInput?.value.trim() || "";

    if (!donor_name || !contact || amount <= 0 || !donation_type) return;

    isModalSubmitting = true;
    if (saveModalBtn) saveModalBtn.disabled = true;

    try {
      await requestDonations(API_URL, {
        method: "PUT",
        body: JSON.stringify({
          id: activeEditingId,
          donor_name,
          contact,
          amount,
          donation_date,
          donation_type,
          details
        })
      });

      closeEditModal();
      await loadDonations();
    } catch (err) {
      alert(err.message || "Failed to update donation.");
    } finally {
      isModalSubmitting = false;
      if (saveModalBtn) saveModalBtn.disabled = false;
    }
  });

  // Reset form defaults after native reset
  form.addEventListener("reset", () => {
    setTimeout(resetForm, 0);
  });

  // Handle Edit and Delete actions in table rows
  tbody.addEventListener("click", async (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    const id = String(btn.dataset.id || "").trim();
    if (!id) return;

    if (btn.classList.contains("edit-btn")) {
      const item = donations.find((row) => String(row.id ?? row.donation_id) === id);
      if (item) openEditModal(item);
      return;
    }

    if (btn.classList.contains("del-btn")) {
      btn.disabled = true;
      try {
        await requestDonations(`${API_URL}?id=${encodeURIComponent(id)}`, {
          method: "DELETE"
        });

        await loadDonations();
      } catch (err) {
        btn.disabled = false;
        alert(err.message || "Failed to delete donation.");
      }
    }
  });

  // Re-filter table on search input
  searchInput?.addEventListener("input", () => showTable());

  // Initial load of donation records
  loadDonations();
});