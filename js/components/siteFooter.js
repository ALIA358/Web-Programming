// Resolve relative links depending on whether the current page is inside /modules/ or at root
function getFooterPaths() {
  const normalizedPath = window.location.pathname.toLowerCase().replace(/\\/g, "/");
  const inModules = normalizedPath.includes("/modules/");
  const prefix = inModules ? "" : "modules/";
  const homeHref = inModules ? "../index.html" : "index.html";

  return {
    homeHref,
    childWelfareHref: `${prefix}child-welfare.html`,
    inventoryHref: `${prefix}inventory.html`,
    donationsHref: `${prefix}donation.html`,
    staffHref: `${prefix}staff.html`,
    helpHref: `${prefix}help.html`,
    contactHref: `${prefix}contact.html`
  };
}

// Render the footer markup into the target mount element
export function renderSiteFooter(targetSelector) {
  const mount = document.querySelector(targetSelector);
  if (!mount) return;

  const paths = getFooterPaths();

  mount.innerHTML = `
    <footer class="site-footer">
      <div class="footer-grid">
        <!-- Column 1: Brand overview and social links -->
        <div>
          <div class="fw-bold font-serif fs-6 mb-1">HopeShelter Care</div>
          <p class="text-muted small mb-3">
            Supporting children in care with safe shelter, daily nutrition, healthcare, schooling, and dedicated staff coordination.
          </p>
          <div class="d-flex align-items-center gap-2" aria-label="Social Links">
            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-outline-secondary btn-sm rounded-circle d-inline-flex align-items-center justify-content-center"
              style="width: 34px; height: 34px;"
              title="Facebook"
              aria-label="Facebook"
            >
              <i class="bi bi-facebook" aria-hidden="true"></i>
            </a>
            <a
              href="https://www.messenger.com/"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-outline-secondary btn-sm rounded-circle d-inline-flex align-items-center justify-content-center"
              style="width: 34px; height: 34px;"
              title="Messenger / Chat"
              aria-label="Messenger or Chat"
            >
              <i class="bi bi-chat-dots-fill" aria-hidden="true"></i>
            </a>
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn-outline-secondary btn-sm rounded-circle d-inline-flex align-items-center justify-content-center"
              style="width: 34px; height: 34px;"
              title="Instagram"
              aria-label="Instagram"
            >
              <i class="bi bi-instagram" aria-hidden="true"></i>
            </a>
          </div>
        </div>

        <!-- Column 2: Care highlights and help page link -->
        <div>
          <div class="fw-bold small text-uppercase text-muted mb-2">Care &amp; Support</div>
          <div class="d-flex flex-column gap-1 small text-muted">
            <span><i class="bi bi-house-heart me-1 text-danger" aria-hidden="true"></i>Safe Residential Living</span>
            <span><i class="bi bi-book me-1 text-primary" aria-hidden="true"></i>Daily Schooling &amp; Study Support</span>
            <span><i class="bi bi-heart-pulse me-1 text-success" aria-hidden="true"></i>Routine Health &amp; Nutrition</span>
            <span><i class="bi bi-people me-1 text-warning" aria-hidden="true"></i>24/7 Caretaker Supervision</span>
            <a href="${paths.helpHref}" class="text-decoration-none text-dark mt-1">
              <i class="bi bi-question-circle me-1" aria-hidden="true"></i>Policies &amp; Query Help
            </a>
          </div>
        </div>

        <!-- Column 3: Contact details, phone lines, emails, and hours -->
        <div>
          <div class="fw-bold small text-uppercase text-muted mb-2">Contact Us</div>
          <div class="d-flex flex-column gap-1 small text-muted">
            <a href="${paths.contactHref}" class="text-decoration-none text-dark fw-semibold">Contact Us &amp; Inquiry Form</a>
            <span><i class="bi bi-geo-alt me-1" aria-hidden="true"></i>F-10 Markaz, Islamabad, Pakistan</span>
            <a href="tel:+92512894410" class="text-decoration-none text-muted"><i class="bi bi-telephone me-1" aria-hidden="true"></i>Main Desk: +92 (51) 289-4410</a>
            <a href="tel:+923005198820" class="text-decoration-none text-muted"><i class="bi bi-shield-exclamation me-1" aria-hidden="true"></i>24/7 Care Helpline: +92 300 5198820</a>
            <a href="mailto:care@carenest.org" class="text-decoration-none text-muted"><i class="bi bi-envelope me-1" aria-hidden="true"></i>care@carenest.org</a>
            <a href="mailto:donations@carenest.org" class="text-decoration-none text-muted"><i class="bi bi-gift me-1" aria-hidden="true"></i>donations@carenest.org</a>
            <span><i class="bi bi-clock me-1" aria-hidden="true"></i>Mon – Sat: 8:30 AM – 6:30 PM</span>
          </div>
        </div>
      </div>
    </footer>
  `;
}