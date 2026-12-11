// localStorage key for saving sidebar collapse state across reloads
const STORAGE_KEY = "carenest_sidebar_collapsed";
// Viewport width threshold for mobile drawer vs. desktop sidebar behavior
const MOBILE_BREAKPOINT = 900;

// Navigation links shown inside the drawer for root and /modules/ pages
const DRAWER_ITEMS = [
  { key: "dashboard", label: "Dashboard", icon: "bi-grid-1x2-fill", rootHref: "index.html", moduleHref: "../index.html" },
  { key: "child-welfare", label: "Child Welfare", icon: "bi-person-plus-fill", rootHref: "modules/child-welfare.html", moduleHref: "child-welfare.html" },
  { key: "inventory", label: "Inventory", icon: "bi-box-seam", rootHref: "modules/inventory.html", moduleHref: "inventory.html" },
  { key: "donations", label: "Donations", icon: "bi-heart", rootHref: "modules/donation.html", moduleHref: "donation.html" },
  { key: "staff", label: "Staff & Admin", icon: "bi-people", rootHref: "modules/staff.html", moduleHref: "staff.html" }
];

// Determine active navigation key from explicit override or current URL path
function detectActiveKey(explicitKey) {
  if (explicitKey) return explicitKey;
  const path = window.location.pathname.toLowerCase();
  if (path.includes("child-welfare")) return "child-welfare";
  if (path.includes("inventory")) return "inventory";
  if (path.includes("donation")) return "donations";
  if (path.includes("staff")) return "staff";
  if (path.includes("help")) return "help";
  return "dashboard";
}

// Check whether the current page lives inside a /modules/ subfolder
function isModuleSubpage() {
  return window.location.pathname.toLowerCase().replace(/\\/g, "/").includes("/modules/");
}

// Resolve relative path to the help page
function getHelpHref() {
  return isModuleSubpage() ? "help.html" : "modules/help.html";
}

// Resolve relative path to the backend auth API endpoint
function getAuthApiUrl() {
  return isModuleSubpage() ? "../api/auth.php" : "api/auth.php";
}

// Remove leftover sign-in/auth buttons from older drawer templates
function removeLegacyDrawerAuth(root = document) {
  root?.querySelectorAll("#siteDrawerSignInBtn, [data-auth-action]").forEach((el) => {
    if (el.closest(".site-header")) return;
    const box = el.closest(".mt-auto.pt-3.border-top");
    if (box && box.children.length === 1) box.remove();
    else el.remove();
  });
}

// Display a logout confirmation modal and run onDone when dismissed
function showLogoutPopupModal(onDone) {
  document.getElementById("carenestLogoutPopup")?.remove();

  const modal = document.createElement("div");
  modal.id = "carenestLogoutPopup";
  modal.style.cssText =
    "position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:2000;";
  modal.innerHTML = `
    <div style="background:#fff;border-radius:14px;padding:22px 24px;max-width:360px;width:90%;box-shadow:0 12px 32px rgba(0,0,0,.22);text-align:center;">
      <div class="fw-bold fs-6 mb-2">Logged out successfully.</div>
      <button id="carenestLogoutOkBtn" type="button" class="btn-primary-brand px-4 py-1 mt-1">OK</button>
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector("#carenestLogoutOkBtn")?.addEventListener("click", () => {
    modal.remove();
    onDone?.();
  });
}

// Build bottom footer HTML containing Help & Queries link and Logout button
function buildHelpFooterHtml(helpHref, isActive) {
  const activeClass = isActive ? "is-active" : "";
  const currentAttr = isActive ? 'aria-current="page"' : "";
  return `
    <div data-sidebar-help-footer="true" class="mt-auto pt-3 border-top border-secondary border-opacity-25 w-100">
      <a href="${helpHref}" class="sidebar-link ${activeClass}" title="Help &amp; Query Resolution" aria-label="Help and Query Resolution" ${currentAttr}>
        <i class="bi bi-question-circle fw-bold" aria-hidden="true"></i>
        <span>Help &amp; Queries</span>
      </a>
      <button type="button" data-sidebar-logout-btn="true" class="sidebar-link w-100 text-start border-0 bg-transparent mt-1" title="Logout" aria-label="Logout">
        <i class="bi bi-box-arrow-right" aria-hidden="true"></i>
        <span>Logout</span>
      </button>
    </div>
  `;
}

// Attach logout request, local cache cleanup, event dispatch, and reload behavior
function bindLogout(container) {
  container?.querySelectorAll("[data-sidebar-logout-btn]").forEach((btn) => {
    if (btn.dataset.bound === "true") return;
    btn.dataset.bound = "true";
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      try {
        await fetch(getAuthApiUrl(), {
          method: "POST",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "logout" })
        });
      } catch {}
      localStorage.removeItem("carenest_active_user");
      window.dispatchEvent(new Event("carenest:logged-out"));
      showLogoutPopupModal(() => window.location.reload());
    });
  });
}

// Bind desktop collapse persistence and mobile slide-open toggle for the sidebar
function bindSidebarCollapseToggle(toggleBtn, shellSelector = "body", persistState = true) {
  const shell = document.querySelector(shellSelector);
  if (!toggleBtn || !shell || toggleBtn.dataset.sidebarToggleBound === "true") return;
  toggleBtn.dataset.sidebarToggleBound = "true";

  // Restore saved desktop collapse state on initial load
  if (persistState && window.innerWidth > MOBILE_BREAKPOINT) {
    const savedCollapsed = localStorage.getItem(STORAGE_KEY) === "true";
    shell.classList.toggle("sidebar-collapsed", savedCollapsed);
  }

  toggleBtn.addEventListener("click", () => {
    // Toggle mobile drawer overlay on narrow viewports
    if (window.innerWidth <= MOBILE_BREAKPOINT) {
      shell.classList.toggle("sidebar-open");
      return;
    }
    // Toggle and optionally persist desktop collapsed state
    const isCollapsed = shell.classList.toggle("sidebar-collapsed");
    if (persistState) localStorage.setItem(STORAGE_KEY, String(isCollapsed));
  });

  // Clean up mobile open class when resizing back to desktop
  window.addEventListener("resize", () => {
    if (window.innerWidth > MOBILE_BREAKPOINT) shell.classList.remove("sidebar-open");
  });
}

// Initialize static sidebar footer/toggle or dynamically render and wire the navigation drawer
export function initSiteDrawer(options = {}) {
  const {
    buttonSelector = "#closeSiteDrawerBtn",
    mountSelector = "#site-drawer-mount",
    shellSelector = "body",
    activePage = "",
    persistState = true
  } = options;

  removeLegacyDrawerAuth(document);

  const activeKey = detectActiveKey(activePage);
  const helpHref = getHelpHref();
  const isHelpActive = activeKey === "help";

  // Enhance pre-existing static sidebar if present on the page
  const staticSidebar = document.querySelector(".app-shell .sidebar-panel");
  if (staticSidebar) {
    if (!staticSidebar.querySelector("[data-sidebar-help-footer]")) {
      staticSidebar.insertAdjacentHTML("beforeend", buildHelpFooterHtml(helpHref, isHelpActive));
    }
    bindLogout(staticSidebar);
    const staticToggleBtn = document.querySelector("#sidebarToggleBtn") || document.querySelector(buttonSelector);
    bindSidebarCollapseToggle(staticToggleBtn, shellSelector, persistState);
    const mount = document.querySelector(mountSelector);
    if (mount) mount.innerHTML = "";
    return;
  }

  // Create or locate the mount container for the dynamic drawer
  let mount = document.querySelector(mountSelector);
  if (!mount) {
    mount = document.createElement("div");
    mount.id = mountSelector.replace(/^#/, "");
    document.body.prepend(mount);
  }

  // Render module and dashboard navigation links with active state
  const inSubfolder = isModuleSubpage();
  const navLinksHtml = DRAWER_ITEMS.map((item) => {
    const href = inSubfolder ? item.moduleHref : item.rootHref;
    const activeClass = item.key === activeKey ? "is-active" : "";
    return `
      <a href="${href}" class="sidebar-link ${activeClass}" title="${item.label}" ${activeClass ? 'aria-current="page"' : ""}>
        <i class="bi ${item.icon}" aria-hidden="true"></i>
        <span>${item.label}</span>
      </a>
    `;
  }).join("");

  // Inject full drawer markup
  mount.innerHTML = `
    <aside id="siteNavDrawer" class="home-side-drawer is-collapsed" aria-label="CareNest Navigation Drawer">
      <div class="sidebar-top-stack">
        <button id="closeSiteDrawerBtn" type="button" class="sidebar-toggle-btn" aria-label="Toggle Navigation Drawer" title="Toggle Navigation Drawer">
          <i class="bi bi-list fs-5" aria-hidden="true"></i>
        </button>
        <div class="sidebar-brand-row">
          <span class="d-inline-flex align-items-center justify-content-center rounded-circle bg-danger text-white flex-shrink-0" style="width: 34px; height: 34px;">
            <i class="bi bi-heart-fill small" aria-hidden="true"></i>
          </span>
          <div class="sidebar-brand-text text-truncate">
            <div class="fw-bold font-serif fs-5 text-white lh-1">CareNest</div>
            <small class="text-white-50">Children's Home</small>
          </div>
        </div>
      </div>
      <nav class="sidebar-nav">${navLinksHtml}</nav>
      ${buildHelpFooterHtml(helpHref, isHelpActive)}
    </aside>
  `;

  bindLogout(mount);

  const drawer = mount.querySelector("#siteNavDrawer");
  const drawerBtn = mount.querySelector(buttonSelector) || mount.querySelector("#sidebarToggleBtn");

  // Update drawer open/collapsed classes and body state
  function setDrawerOpen(open) {
    drawer.classList.toggle("is-open", open);
    drawer.classList.toggle("is-collapsed", !open);
    document.body.classList.toggle("drawer-open", open);
  }

  setDrawerOpen(false);
  drawerBtn?.addEventListener("click", () => setDrawerOpen(!drawer.classList.contains("is-open")));
  bindSidebarCollapseToggle(drawerBtn, shellSelector, persistState);

  // Close drawer when Escape key is pressed
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("is-open")) setDrawerOpen(false);
  });
}