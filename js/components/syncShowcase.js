// Default slide data for Child Welfare, Inventory, Staff, and Donations
export const defaultSyncSlides = [
  {
    eyebrow: "CHILD WELFARE & CARE",
    focusWord: "child welfare",
    summary: "Manage child admissions, medical checkups, schooling progress, and daily care notes in one organized workspace.",
    bullets: [
      "Child profiles, admission dates, and guardian records",
      "Health checkup tracking and school grade progress",
      "Synced preview for active child welfare workflows"
    ],
    badge: "Child Welfare",
    headline: "Active Care & Resident Profiles",
    caption: "Track admissions, health checkups, schooling milestones, and welfare notes.",
    mediaType: "image",
    videoSrc: "",
    imageSrc: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&q=80&w=1000",
    imageAlt: "Children in a classroom learning session",
    // CSS motion class applied to the image
    animClass: "anim-ken-burns"
  },
  {
    eyebrow: "INVENTORY & STOCK",
    focusWord: "inventory stock",
    summary: "Monitor food ration, medicine supplies, clothing stock, and low-threshold alerts before items run out.",
    bullets: [
      "Stock quantities, unit types, and reorder thresholds",
      "Instant low-stock indicators for essential supplies",
      "Structured inventory data ready for PHP & MySQL"
    ],
    badge: "Inventory",
    headline: "Essential Stock & Low-Alert Tracking",
    caption: "Monitor food ration, medical supplies, and low-stock thresholds cleanly.",
    mediaType: "image",
    videoSrc: "",
    imageSrc: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=1000",
    imageAlt: "Organized storage shelves for shelter inventory",
    animClass: "anim-pan-slow"
  },
  {
    eyebrow: "STAFF & DUTY ROSTER",
    focusWord: "staff roster",
    summary: "Organize caretaker shifts, teacher assignments, admin roles, and daily shelter coverage without overlap.",
    bullets: [
      "Morning, evening, and night shift assignments",
      "Clear role visibility for care and admin staff",
      "Smooth schedule overview across active teams"
    ],
    badge: "Staff & Admin",
    headline: "Shift Schedules & Shelter Coverage",
    caption: "Coordinate care staff shifts and administrative responsibilities clearly.",
    mediaType: "image",
    videoSrc: "",
    imageSrc: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=1000",
    imageAlt: "Care coordinator reviewing shelter schedule",
    animClass: "anim-ken-burns"
  },
  {
    eyebrow: "DONATIONS & RECORDS",
    focusWord: "donation records",
    summary: "Record monetary contributions, in-kind gifts, donor details, and JSON backup snapshots transparently.",
    bullets: [
      "Donor entries, contribution amounts, and dates",
      "Clear tracking of funds and item donations",
      "Exportable JSON snapshots for safe record keeping"
    ],
    badge: "Donations",
    headline: "Contributions & Backup Snapshots",
    caption: "Keep donor records, contributions, and backup snapshots organized.",
    mediaType: "image",
    videoSrc: "",
    imageSrc: "https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&q=80&w=1000",
    imageAlt: "Community donation boxes prepared for distribution",
    animClass: "anim-pan-slow"
  }
];

// Render a <video> if configured as video, otherwise an animated <img>
function renderMediaBlock(item) {
  if (item.mediaType === "video" && item.videoSrc) {
    return `
      <video
        src="${item.videoSrc}"
        autoplay
        muted
        loop
        playsinline
        class="showcase-media-el"
      ></video>
    `;
  }

  return `
    <img
      src="${item.imageSrc}"
      alt="${item.imageAlt}"
      class="showcase-media-el ${item.animClass || "anim-ken-burns"}"
    />
  `;
}

// Initialize left/right hero showcase panels, dot navigation, and auto-rotation timer
export function initSyncShowcase(leftSelector, rightSelector, slides = defaultSyncSlides, intervalMs = 4500) {
  const leftEl = document.querySelector(leftSelector);
  const rightEl = document.querySelector(rightSelector);
  if (!leftEl || !rightEl || !slides.length) return;

  // Current active slide index and interval handle
  let index = 0;
  let timerId = null;

  // Render the active slide into left and right hero containers
  function draw() {
    const item = slides[index];

    // Left column: dynamic focus word, summary, staggered checklist, and CTA
    leftEl.innerHTML = `
      <div class="hero-left-plain">
        <h1 class="hero-dynamic-headline">
          Care with heart for <span class="sync-word-swap">${item.focusWord}</span>
        </h1>

        <p class="hero-module-summary">
          <span class="hero-copy-swap" style="animation-delay: 0.05s;">${item.summary}</span>
        </p>

        <ul class="hero-checklist">
          ${item.bullets
            .map(
              (b, idx) => `
                <li>
                  <i class="bi bi-check2" aria-hidden="true"></i>
                  <span class="hero-copy-swap" style="animation-delay: ${0.1 + idx * 0.06}s;">${b}</span>
                </li>
              `
            )
            .join("")}
        </ul>

        <div class="hero-cta-spacer">
          <a href="#modules-section" class="btn-primary-brand hero-cta-btn">
            <span>Explore Modules</span>
            <i class="bi bi-arrow-right" aria-hidden="true"></i>
          </a>
        </div>
      </div>
    `;

    // Right column: preview card with animated media and slide indicator dots
    rightEl.innerHTML = `
      <article class="showcase-grid-card">
        <div class="showcase-preview-panel showcase-stage-anim">
          <div class="d-flex justify-content-between align-items-start gap-2">
            <h2 class="h6 fw-bold mb-0">${item.headline}</h2>
            <span class="badge rounded-pill text-bg-light border">${item.badge}</span>
          </div>

          <p class="text-muted small mb-0">${item.caption}</p>

          <div class="showcase-visual-box">
            ${renderMediaBlock(item)}
          </div>
        </div>

        <div class="showcase-footer-bar">
          <span class="text-muted">Synced Focus: <strong class="text-dark">${item.focusWord}</strong></span>
          <div class="showcase-dots" role="tablist" aria-label="Showcase slides">
            ${slides.map((_, i) => `
              <button
                type="button"
                class="showcase-dot-btn ${i === index ? "is-active" : ""}"
                data-slide-index="${i}"
                aria-label="Show slide ${i + 1}"
              ></button>
            `).join("")}
          </div>
        </div>
      </article>
    `;

    // Jump directly to a slide when its dot is clicked and reset auto-timer
    rightEl.querySelectorAll("[data-slide-index]").forEach((dot) => {
      dot.addEventListener("click", () => {
        index = Number(dot.dataset.slideIndex);
        draw();
        restartTimer();
      });
    });
  }

  // Reset and start automatic slide cycling every intervalMs
  function restartTimer() {
    if (timerId) clearInterval(timerId);
    timerId = setInterval(() => {
      index = (index + 1) % slides.length;
      draw();
    }, intervalMs);
  }

  // Render initial slide and start auto-advance timer
  draw();
  restartTimer();
  return timerId;
}