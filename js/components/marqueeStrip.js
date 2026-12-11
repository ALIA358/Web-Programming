// Default highlight chips displayed in the scrolling marquee strip
export const defaultMarqueeItems = [
  { icon: "bi-people-fill", text: "Child Welfare & Admissions" },
  { icon: "bi-graph-up-arrow", text: "Health & Academic Analytics" },
  { icon: "bi-exclamation-triangle-fill", text: "Low-Stock Threshold Alerts" },
  { icon: "bi-cash-stack", text: "Donation & Aid Ledger" },
  { icon: "bi-calendar2-check-fill", text: "Staff Shifts & Duty Roster" },
  { icon: "bi-bar-chart-line-fill", text: "Live Module Statistics" },
  { icon: "bi-database-check", text: "PHP & SQL Schema Ready" }
];

// Render a seamless horizontal marquee strip into targetSelector
export function renderMarqueeStrip(targetSelector, items = defaultMarqueeItems) {
  const container = document.querySelector(targetSelector);
  if (!container) return;

  // Convert highlight items into badge/chip markup
  const groupMarkup = items
    .map(
      (it) => `
      <span class="marquee-chip">
        <i class="bi ${it.icon}" aria-hidden="true"></i>
        <span>${it.text}</span>
      </span>
    `
    )
    .join("");

  // Duplicate groupMarkup inside .marquee-track for continuous loop scrolling
  container.innerHTML = `
    <section class="marquee-strip bento-enter" aria-label="System Highlights">
      <div class="marquee-track">
        <div class="marquee-group">${groupMarkup}</div>
        <div class="marquee-group" aria-hidden="true">${groupMarkup}</div>
      </div>
    </section>
  `;
}