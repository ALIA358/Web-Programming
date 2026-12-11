// Default photo gallery cards for shelter spaces
export const GALLERY_ITEMS = [
  {
    title: "Study & Learning Hall",
    caption: "Daily study time, books, and guided homework support for school-going children.",
    image: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=900&q=80",
    alt: "Children studying together in learning room"
  },
  {
    title: "Play & Creative Space",
    caption: "Safe indoor and outdoor play area encouraging teamwork, art, and healthy activity.",
    image: "https://images.unsplash.com/photo-1587654780291-39c9404d746b?auto=format&fit=crop&w=900&q=80",
    alt: "Play and activity space for children"
  },
  {
    title: "Dining & Care Corner",
    caption: "Wholesome daily meals served in a warm, welcoming home environment.",
    image: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=900&q=80",
    alt: "Warm care and dining space"
  }
];

// Featured image for the daily routine and environment section
const ENVIRONMENT_IMAGE = {
  src: "https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&w=1000&q=80",
  alt: "Caregiver and children in a supportive home setting"
};

// Safety and security feature cards
const SAFETY_ITEMS = [
  {
    icon: "bi-camera-video-fill",
    badgeClass: "bg-danger-subtle text-danger",
    title: "24/7 Premises Monitoring",
    desc: "Entrances, hallways, and shared spaces remain monitored around the clock for child protection."
  },
  {
    icon: "bi-shield-lock-fill",
    badgeClass: "bg-primary-subtle text-primary",
    title: "Controlled Visitor Access",
    desc: "Only authorized staff, verified visitors, and approved guardians are granted entry."
  },
  {
    icon: "bi-heart-pulse-fill",
    badgeClass: "bg-success-subtle text-success",
    title: "Health, Hygiene & Safety",
    desc: "Regular health checkups, clean living rooms, and safety protocols across the facility."
  }
];

// Render gallery cards, environment overview, and safety cards into targetSelector
export function renderShelterShowcase(targetSelector = "#shelter-showcase-mount", customGallery = null) {
  const mount = document.querySelector(targetSelector);
  if (!mount) return;

  // Use custom gallery items if provided, otherwise fall back to defaults
  const photos = Array.isArray(customGallery) && customGallery.length ? customGallery : GALLERY_ITEMS;

  // Build 3-column gallery card markup
  const galleryHtml = photos
    .map(
      (item) => `
      <div class="col-md-4">
        <div class="card border-0 shadow-sm h-100 rounded-4 overflow-hidden">
          <img
            src="${item.image}"
            alt="${item.alt}"
            class="w-100"
            style="height: 210px; object-fit: cover;"
            loading="lazy"
          />
          <div class="card-body">
            <h3 class="h6 fw-bold mb-1">${item.title}</h3>
            <p class="text-muted small mb-0">${item.caption}</p>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  // Build 3-column facility safety card markup
  const safetyHtml = SAFETY_ITEMS.map(
    (item) => `
      <div class="col-md-4">
        <div class="surface-card h-100">
          <span class="d-inline-flex align-items-center justify-content-center rounded-3 mb-3 ${item.badgeClass}" style="width: 42px; height: 42px;">
            <i class="bi ${item.icon} fs-5" aria-hidden="true"></i>
          </span>
          <h3 class="h6 fw-bold mb-1">${item.title}</h3>
          <p class="text-muted small mb-0">${item.desc}</p>
        </div>
      </div>
    `
  ).join("");

  // Inject gallery, daily routine, and safety sections into mount
  mount.innerHTML = `
    <div class="d-grid gap-5 mt-5">
      <section aria-labelledby="galleryHeading">
        <div class="text-center mb-4">
          <h2 id="galleryHeading" class="h3 fw-bold font-serif mb-1">A Peek Inside Our World</h2>
          <p class="text-muted small mx-auto mb-0" style="max-width: 620px;">
            Safe, caring spaces where children study, play, and grow in a supportive home environment.
          </p>
        </div>
        <div class="row g-4">
          ${galleryHtml}
        </div>
      </section>

      <section class="surface-card" aria-labelledby="environmentHeading">
        <div class="row g-4 align-items-center">
          <div class="col-lg-7">
            <span class="badge bg-success-subtle text-success rounded-pill px-3 py-2 mb-2">OUR ENVIRONMENT</span>
            <h2 id="environmentHeading" class="h3 fw-bold font-serif mb-2">A Safe &amp; Caring Daily Routine</h2>
            <p class="text-muted small mb-3">
              We focus on everyday stability — combining schooling, nutritious meals, rest, and personal care
              so every child feels supported and valued.
            </p>
            <div class="row g-2 small text-dark">
              <div class="col-sm-6"><i class="bi bi-check-circle-fill text-success me-1" aria-hidden="true"></i>Structured study &amp; reading time</div>
              <div class="col-sm-6"><i class="bi bi-check-circle-fill text-success me-1" aria-hidden="true"></i>Balanced daily meals &amp; nutrition</div>
              <div class="col-sm-6"><i class="bi bi-check-circle-fill text-success me-1" aria-hidden="true"></i>Calm rest &amp; sleep schedule</div>
              <div class="col-sm-6"><i class="bi bi-check-circle-fill text-success me-1" aria-hidden="true"></i>Personal care &amp; mentorship</div>
            </div>
          </div>
          <div class="col-lg-5">
            <img
              src="${ENVIRONMENT_IMAGE.src}"
              alt="${ENVIRONMENT_IMAGE.alt}"
              class="w-100 rounded-4 shadow-sm"
              style="height: 240px; object-fit: cover;"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="safetyHeading">
        <div class="text-center mb-4">
          <span class="badge bg-warning-subtle text-warning-emphasis rounded-pill px-3 py-2 mb-2">FACILITY &amp; SAFETY</span>
          <h2 id="safetyHeading" class="h3 fw-bold font-serif mb-1">Safety &amp; Protection Standards</h2>
          <p class="text-muted small mx-auto mb-0" style="max-width: 600px;">
            Practical safety measures maintained across our shelter to protect children and staff.
          </p>
        </div>
        <div class="row g-4">
          ${safetyHtml}
        </div>
      </section>
    </div>
  `;
}