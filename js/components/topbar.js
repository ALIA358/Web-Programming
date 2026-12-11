// Render the topbar header into targetSelector with optional title, subtitle, and badge text
export function renderTopbar(targetSelector, options = {}) {
  const container = document.querySelector(targetSelector);
  if (!container) return;

  // Apply defaults when options properties are omitted
  const {
    title = "HopeShelter Care - Management System",
    subtitle = "",
    badgeText = "HTML UI Mode (PHP Ready)"
  } = options;

  // Inject header markup; render subtitle only when provided
  container.innerHTML = `
    <header class="topbar">
      <div class="topbar__brand">
        <i class="bi bi-house-heart-fill text-danger" aria-hidden="true"></i>
        <span>${title}</span>
        ${subtitle ? `<small class="text-light opacity-75 fw-normal">| ${subtitle}</small>` : ""}
      </div>
      <span class="badge rounded-pill text-bg-light">${badgeText}</span>
    </header>
  `;
}