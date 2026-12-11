/**
 * Reusable Utility Helpers
 * Exported helper functions for table filtering, status calculation, and toast feedback.
 */

/**
 * Filters table rows by matching search text across cell values.
 * @param {string} inputId - ID of the search input element.
 * @param {string} tableBodyId - ID of the tbody element.
 */
export function bindTableSearch(inputId, tableBodyId) {
  const searchInput = document.getElementById(inputId);
  const tbody = document.getElementById(tableBodyId);
  if (!searchInput || !tbody) return;

  searchInput.addEventListener("keyup", () => {
    const query = searchInput.value.trim().toLowerCase();
    const rows = tbody.querySelectorAll("tr");

    rows.forEach((row) => {
      const text = row.innerText.toLowerCase();
      row.style.display = text.includes(query) ? "" : "none";
    });
  });
}

/**
 * Determines stock status metadata based on quantity and minimum threshold.
 * @param {number} quantity
 * @param {number} minThreshold
 */
export function getStockStatus(quantity, minThreshold) {
  const qty = Number(quantity) || 0;
  const threshold = Number(minThreshold) || 0;
  if (qty <= threshold) {
    return { label: "Low Stock", isLow: true, badgeClass: "bg-danger" };
  }
  return { label: "In Stock", isLow: false, badgeClass: "bg-success" };
}

/**
 * Escapes HTML characters to prevent XSS when rendering dynamic strings.
 * @param {string} value
 */
export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
