// Backend REST API endpoint for inventory items
const API_URL = "../api/inventory.php";

// Escape special HTML characters to prevent XSS in template strings
function escapeHtml(text = "") {
  return String(text ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Convert escaped ampersands back into plain '&' characters
function decodeEntities(text = "") {
  return String(text ?? "").replace(/&amp;/g, "&");
}

// Format numeric values cleanly without trailing decimal zeros
function formatNumber(val) {
  const num = Number(val ?? 0);
  if (Number.isNaN(num)) return "0";
  return Number.isInteger(num) ? String(num) : String(Number(num.toFixed(2)));
}

// Send an HTTP request to the inventory API, parse JSON, and throw on failure
async function requestInventory(url, options = {}) {
  const res = await fetch(url, {
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  // Parse raw response text safely so non-JSON errors are clear
  const text = await res.text();
  let data = null;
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

// Initialize inventory form, KPI cards, search filter, table rows, and edit modal
export function initInventoryUI() {
  // Form, table, counter, and search input elements
  const form = document.getElementById("inventoryForm");
  const tableBody = document.getElementById("inventoryTableBody");
  const countHeading = document.getElementById("inventoryCountHeading");
  const searchInput = document.getElementById("searchInventory");

  // Summary KPI card elements
  const totalStockCountEl = document.getElementById("totalStockCount");
  const totalUnitsNumberEl = document.getElementById("totalUnitsNumber");
  const lowStockCountEl = document.getElementById("lowStockCount");

  // Edit modal container, controls, and form fields
  const modalEl = document.getElementById("editInventoryModal");
  const modalTitleEl = document.getElementById("editInventoryModalTitle");
  const modalForm = document.getElementById("editInventoryForm");
  const closeBtn = document.getElementById("closeInventoryModalBtn");
  const cancelBtn = document.getElementById("cancelInventoryModalBtn");

  const nameInput = modalForm?.querySelector('[name="item_name"]');
  const categoryInput = modalForm?.querySelector('[name="category"]');
  const qtyInput = modalForm?.querySelector('[name="quantity"]');
  const unitInput = modalForm?.querySelector('[name="unit"]');
  const thresholdInput = modalForm?.querySelector('[name="min_threshold"]');

  // Client-side state for active modal item and fetched inventory rows
  let activeEditingId = null;
  let inventoryList = [];

  // Populate fields and display the edit modal for a selected item
  function openEditModal(item) {
    if (!item || !modalEl) return;
    activeEditingId = Number(item.item_id || 0);

    if (modalTitleEl) {
      modalTitleEl.innerHTML = `<i class="bi bi-pencil-square me-2" aria-hidden="true"></i>Update Item: ${escapeHtml(item.item_name || "")}`;
    }
    if (nameInput) nameInput.value = item.item_name ?? "";
    if (categoryInput) categoryInput.value = decodeEntities(item.category ?? "General");
    if (qtyInput) qtyInput.value = item.quantity ?? 0;
    if (unitInput) unitInput.value = item.unit ?? "";
    if (thresholdInput) thresholdInput.value = item.min_threshold ?? 10;

    modalEl.classList.add("show");
    modalEl.style.display = "block";
    modalEl.removeAttribute("aria-hidden");
    modalEl.setAttribute("aria-modal", "true");
    document.body.classList.add("modal-open");
  }

  // Hide the edit modal and clear active editing state
  function closeEditModal() {
    if (!modalEl) return;
    modalEl.classList.remove("show");
    modalEl.style.display = "none";
    modalEl.setAttribute("aria-hidden", "true");
    modalEl.removeAttribute("aria-modal");
    document.body.classList.remove("modal-open");
    activeEditingId = null;
  }

  // Bind modal close triggers (buttons and backdrop click)
  closeBtn?.addEventListener("click", closeEditModal);
  cancelBtn?.addEventListener("click", closeEditModal);
  modalEl?.addEventListener("click", (e) => {
    if (e.target === modalEl) closeEditModal();
  });

  // Recalculate and display total item count, total units, and low-stock count
  function updateKpiCards() {
    const itemCount = inventoryList.length;
    const totalUnits = inventoryList.reduce((sum, row) => sum + Number(row.quantity ?? 0), 0);
    const lowStockItems = inventoryList.filter(
      (row) => Number(row.quantity ?? 0) <= Number(row.min_threshold ?? 0)
    ).length;

    if (totalStockCountEl) totalStockCountEl.textContent = String(itemCount);
    if (totalUnitsNumberEl) totalUnitsNumberEl.textContent = formatNumber(totalUnits);
    if (lowStockCountEl) lowStockCountEl.textContent = String(lowStockItems);
  }

  // Render filtered inventory rows, stock badges, and row action handlers
  function renderTable(errorMessage = "") {
    if (countHeading) {
      countHeading.textContent = `Inventory items (${inventoryList.length})`;
    }
    updateKpiCards();

    if (!tableBody) return;

    if (errorMessage) {
      tableBody.innerHTML = `<tr><td colspan="8" class="text-center text-danger py-4">${escapeHtml(errorMessage)}</td></tr>`;
      return;
    }

    // Filter rows by search query across ID, name, category, and unit
    const q = (searchInput?.value || "").trim().toLowerCase();
    const filtered = q
      ? inventoryList.filter((row) =>
          [row.item_id, row.item_name, decodeEntities(row.category), row.unit]
            .join(" ")
            .toLowerCase()
            .includes(q)
        )
      : inventoryList;

    if (filtered.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="8" class="text-center text-muted py-4">No inventory items found.</td></tr>`;
      return;
    }

    // Build table rows with Low Stock / In Stock badges
    tableBody.innerHTML = filtered
      .map((row) => {
        const qty = Number(row.quantity ?? 0);
        const minTh = Number(row.min_threshold ?? 0);
        const isLow = qty <= minTh;
        const badge = isLow
          ? `<span class="badge bg-danger-subtle text-danger border border-danger-subtle">Low Stock</span>`
          : `<span class="badge bg-success-subtle text-success border border-success-subtle">In Stock</span>`;

        return `
          <tr data-item-id="${escapeHtml(row.item_id)}">
            <td class="fw-bold text-dark">${escapeHtml(row.item_name)}</td>
            <td>${escapeHtml(decodeEntities(row.category || "-"))}</td>
            <td>${escapeHtml(row.quantity ?? 0)}</td>
            <td>${escapeHtml(row.unit || "-")}</td>
            <td>${escapeHtml(row.min_threshold ?? 0)}</td>
            <td>${badge}</td>
            <td class="text-muted small">${escapeHtml(row.last_updated || "-")}</td>
            <td>
              <button type="button" class="btn btn-sm btn-link text-decoration-none fw-bold p-0 text-primary edit-inv-btn" data-item-id="${escapeHtml(row.item_id)}">Update</button>
              <span class="text-muted mx-1">|</span>
              <button type="button" class="btn btn-sm btn-link text-danger text-decoration-none fw-bold p-0 del-inv-btn" data-item-id="${escapeHtml(row.item_id)}">Delete</button>
            </td>
          </tr>
        `;
      })
      .join("");

    // Open edit modal when Update is clicked
    tableBody.querySelectorAll(".edit-inv-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.itemId || 0);
        const found = inventoryList.find((r) => Number(r.item_id) === id);
        if (found) openEditModal(found);
      });
    });

    // Delete item via DELETE endpoint and reload list
    tableBody.querySelectorAll(".del-inv-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = Number(btn.dataset.itemId || 0);
        if (!id) return;
        btn.disabled = true;
        try {
          await requestInventory(`${API_URL}?item_id=${encodeURIComponent(id)}`, { method: "DELETE" });
          await loadInventory();
        } catch (err) {
          btn.disabled = false;
          alert(err.message || "Failed to delete inventory item.");
        }
      });
    });
  }

  // Fetch all inventory records from the server and update UI
  async function loadInventory() {
    try {
      const res = await requestInventory(`${API_URL}?_t=${Date.now()}`);
      inventoryList = Array.isArray(res.data) ? res.data : [];
      renderTable();
    } catch (err) {
      inventoryList = [];
      renderTable(err.message || "Could not load inventory.");
    }
  }

  // Create a new inventory item on form submission via POST
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const item_name = document.getElementById("itemName")?.value.trim() || "";
    const category = document.getElementById("itemCategory")?.value || "General";
    const quantity = Number(document.getElementById("itemQuantity")?.value ?? 0);
    const unit = document.getElementById("itemUnit")?.value.trim() || "units";
    const min_threshold = Number(document.getElementById("itemMinThreshold")?.value ?? 10);

    if (!item_name) return;

    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    try {
      await requestInventory(API_URL, {
        method: "POST",
        body: JSON.stringify({ item_name, category, quantity, unit, min_threshold })
      });
      await loadInventory();
      form.reset();
    } catch (err) {
      alert(err.message || "Failed to save item.");
    } finally {
      if (btn) btn.disabled = false;
    }
  });

  // Update an existing inventory item via PUT when modal form is submitted
  modalForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!activeEditingId) return;

    const item_name = nameInput?.value.trim() || "";
    const category = categoryInput?.value || "General";
    const quantity = Number(qtyInput?.value ?? 0);
    const unit = unitInput?.value.trim() || "units";
    const min_threshold = Number(thresholdInput?.value ?? 10);

    if (!item_name) return;

    const saveBtn = document.getElementById("saveInventoryChangesBtn");
    if (saveBtn) saveBtn.disabled = true;
    try {
      await requestInventory(API_URL, {
        method: "PUT",
        body: JSON.stringify({ item_id: activeEditingId, item_name, category, quantity, unit, min_threshold })
      });
      closeEditModal();
      await loadInventory();
    } catch (err) {
      alert(err.message || "Failed to update item.");
    } finally {
      if (saveBtn) saveBtn.disabled = false;
    }
  });

  // Re-render filtered table rows on search input
  searchInput?.addEventListener("input", () => renderTable());

  // Initial inventory load on module startup
  loadInventory();
}