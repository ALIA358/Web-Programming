// Core system modules rendered on the main dashboard bento grid
export const coreModules = [
  {
    key: "child welfare care profiles admissions",
    tag: "Module 01",
    title: "Child Welfare",
    description: "Manage resident profiles, admissions, schooling progress, and welfare records.",
    icon: "bi-people-fill",
    iconStyle: "background:#e6f4ea;color:#137333;",
    href: "modules/child-welfare.html"
  },
  {
    key: "inventory stock expenses food medical",
    tag: "Module 02",
    title: "Inventory & Expenses",
    description: "Monitor daily supplies, food ration, medical stock, and low-stock alerts.",
    icon: "bi-box-seam-fill",
    iconStyle: "background:#e8f0fe;color:#1967d2;",
    href: "modules/inventory.html"
  },
  {
    key: "donations donors funds charity aid contributions",
    tag: "Module 03",
    title: "Donations",
    description: "Record donor contributions, track cash and in-kind aid, and monitor campaign funds.",
    icon: "bi-heart-fill",
    iconStyle: "background:#fcece8;color:#c54b32;",
    href: "modules/donation.html"
  },
  {
    key: "staff caretakers shifts roles duty admin",
    tag: "Module 04",
    title: "Staff & Caretakers",
    description: "Organize care staff shifts, shelter roles, and daily duty schedules.",
    icon: "bi-person-badge-fill",
    iconStyle: "background:#fef7e0;color:#b06000;",
    href: "modules/staff.html"
  }
];

// Render module cards into targetSelector using bento grid and stagger animation classes
export function renderModuleGrid(targetSelector, modules = coreModules) {
  const container = document.querySelector(targetSelector);
  if (!container) return;

  container.classList.add("modules-bento-grid", "bento-stagger");

  // Map each module object into a clickable card with searchable keywords
  container.innerHTML = modules
    .map(
      (mod) => `
      <article class="module-tile" data-search-terms="${mod.key}">
        <div class="d-flex align-items-center justify-content-between gap-2">
          <span class="module-icon-badge" style="${mod.iconStyle}">
            <i class="bi ${mod.icon}" aria-hidden="true"></i>
          </span>
          <span class="module-tag">${mod.tag}</span>
        </div>
        <div>
          <h3 class="h4 fw-bold mb-2">${mod.title}</h3>
          <p class="text-muted small mb-0">${mod.description}</p>
        </div>
        <a href="${mod.href}" class="module-cta">
          <span>Open Module</span>
          <i class="bi bi-arrow-right" aria-hidden="true"></i>
        </a>
      </article>
    `
    )
    .join("");
}

// Show or hide module cards based on a search or jump filter query
export function filterModuleGrid(targetSelector, query) {
  const container = document.querySelector(targetSelector);
  if (!container) return;

  const normalizedQuery = String(query ?? "").trim().toLowerCase();

  // Match query against visible card text and extra keyword tags
  container.querySelectorAll(".module-tile").forEach((card) => {
    const haystack = `${card.innerText.toLowerCase()} ${card.dataset.searchTerms || ""}`;
    card.style.display = haystack.includes(normalizedQuery) ? "" : "none";
  });
}