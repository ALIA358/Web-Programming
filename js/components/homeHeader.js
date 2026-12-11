// Key used to store data in browser localStorage
const PROFILE_STORAGE_KEY = "carenest_active_user";

// Resolve backend auth API path 
function getAuthEndpoint() {
  const path = window.location.pathname.toLowerCase().replace(/\\/g, "/");
  return path.includes("/modules/") ? "../api/auth.php" : "api/auth.php";
}

// Render top navigation bar and Login/Signup authentication modal
export function renderHomeHeader(targetSelector, options = {}) {
  const mount = document.querySelector(targetSelector);
  if (!mount) return;

  const {
    brandHref = "index.html",
    brandText = "HopeShelter Care",
    onJumpChange = null,
    onAuthClick = null
  } = options;

  let activeUser = null;
  let authMode = "login";

  // Inject header bar (brand, search filter, About menu, Profile button, Login trigger) and auth modal
  mount.innerHTML = `
    <header class="site-header">
      <!-- Brand logo and home link -->
      <a href="${brandHref}" class="site-brand">
        <i class="bi bi-house-heart-fill text-danger" ></i>
        <span>${brandText}</span>
      </a>

      <!-- Live module search input -->
      <div class="header-jump-box" role="search">
        <i class="bi bi-search" aria-hidden="true"></i>
        <input
          id="header-module-filter"
          type="search"
          class="header-jump-input"
          placeholder="Filter modules (welfare, inventory, staff)..."
        />
      </div>

      <!-- Right-side header controls: About dropdown, Profile trigger, and Login button -->
      <div class="header-account-actions d-flex align-items-center gap-2">
        <div class="dropdown">
          <button
            id="homeAboutDropdownBtn"
            type="button"
            class="btn-header-ghost dropdown-toggle d-inline-flex align-items-center gap-1"
            data-bs-toggle="dropdown"
            aria-expanded="false"
          >
            <i class="bi bi-info-circle" aria-hidden="true"></i>
            <span>About</span>
          </button>

          <ul class="dropdown-menu dropdown-menu-end shadow-sm border-0 rounded-3 p-2" aria-labelledby="homeAboutDropdownBtn">
            <li>
              <a class="dropdown-item rounded-2 py-2" href="#modules-section">
                <i class="bi bi-grid-1x2 me-2 text-success" aria-hidden="true"></i>Core Management Modules
              </a>
            </li>
            <li>
              <a class="dropdown-item rounded-2 py-2" href="#galleryHeading">
                <i class="bi bi-images me-2 text-primary" aria-hidden="true"></i>A Peek Inside Our World
              </a>
            </li>
            <li>
              <a class="dropdown-item rounded-2 py-2" href="#environmentHeading">
                <i class="bi bi-house-heart me-2 text-success" aria-hidden="true"></i>Our Environment
              </a>
            </li>
            <li>
              <a class="dropdown-item rounded-2 py-2" href="#safetyHeading">
                <i class="bi bi-shield-check me-2 text-warning" aria-hidden="true"></i>Safety &amp; Protection Standards
              </a>
            </li>
            <li><hr class="dropdown-divider my-2" /></li>
            <li>
              <a id="aboutContactFooterLink" class="dropdown-item rounded-2 py-2 fw-semibold" href="#footer-mount">
                <i class="bi bi-envelope me-2 text-danger" aria-hidden="true"></i>Contact
              </a>
            </li>
          </ul>
        </div>

        <!-- Opens the user profile modal -->
        <button
          id="homeProfileBtn"
          type="button"
          class="btn-header-ghost d-inline-flex align-items-center gap-2"
          data-bs-toggle="modal"
          data-bs-target="#userProfileModal"
          title="View &amp; Edit Profile"
        >
          <img
            id="headerProfileAvatar"
            src=""
            alt=""
            class="rounded-circle d-none"
            style="width: 24px; height: 24px; object-fit: cover;"
          />
          <i id="headerProfileFallbackIcon" class="bi bi-person-circle fs-5" aria-hidden="true"></i>
          <span id="headerProfileName" class="d-none d-md-inline">Profile</span>
        </button>

        <!-- Auth action button container -->
        <div id="header-account-auth-controls" class="d-flex align-items-center gap-2">
          <button id="hdr-login-btn" type="button" class="btn-header-ghost" data-auth-mode="login">Log in</button>
        </div>
      </div>
    </header>

    <!-- Login & Signup modal dialog -->
    <div id="home-auth-modal" class="auth-modal-backdrop d-none" role="dialog" aria-labelledby="home-auth-title">
      <div class="auth-modal-card">
        <div class="d-flex justify-content-between align-items-center mb-3">
          <h2 id="home-auth-title" class="h5 fw-bold mb-0">Log in to HopeShelter Care</h2>
          <button id="close-home-auth-btn" type="button" class="btn-close" aria-label="Close"></button>
        </div>

        <!-- Mode switcher tabs -->
        <div class="d-flex gap-2 mb-3">
          <button id="tab-home-login" type="button" class="btn btn-sm btn-dark rounded-pill px-3">Log in</button>
          <button id="tab-home-signup" type="button" class="btn btn-sm btn-outline-secondary rounded-pill px-3">Sign up</button>
        </div>

        <!-- Authentication form -->
        <form id="home-auth-form" class="d-grid gap-3">
          <!-- Full Name input (visible only in Sign up mode) -->
          <div id="home-signup-name-group" class="field-group d-none">
            <label for="home-auth-name" class="field-label">Full Name</label>
            <input id="home-auth-name" type="text" class="field-input" placeholder="e.g. Ayesha Khan" />
          </div>

          <div class="field-group">
            <label for="home-auth-email" class="field-label">Email Address</label>
            <input id="home-auth-email" type="email" class="field-input" required placeholder="staff@hopeshelter.org" />
          </div>

          <!-- Password input with show/hide eye toggle button -->
          <div class="field-group">
            <label for="home-auth-password" class="field-label">Password</label>
            <div class="position-relative">
              <input id="home-auth-password" type="password" class="field-input pe-5" required placeholder="••••••••" />
              <button
                id="toggle-home-password-btn"
                type="button"
                class="btn btn-link text-muted position-absolute top-50 end-0 translate-middle-y text-decoration-none px-2"
                aria-label="Toggle password visibility"
                title="Show / Hide password"
              >
                <i id="toggle-home-password-icon" class="bi bi-eye" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <!-- Staff role selector -->
          <div class="field-group">
            <label for="home-auth-role" class="field-label">Role</label>
            <select id="home-auth-role" class="field-select">
              <option value="Warden / Admin">Warden / Admin</option>
              <option value="Care Staff">Care Staff</option>
              <option value="Inventory Coordinator">Inventory Coordinator</option>
            </select>
          </div>

          <p id="home-auth-feedback" class="small text-success mb-0 d-none"></p>

          <button id="submit-home-auth-btn" type="submit" class="btn-primary-brand w-100">Log in</button>
        </form>
      </div>
    </div>
  `;

  // Cache DOM references
  const filterInput = mount.querySelector("#header-module-filter");
  const contactFooterLink = mount.querySelector("#aboutContactFooterLink");
  const authControls = mount.querySelector("#header-account-auth-controls");
  const modal = mount.querySelector("#home-auth-modal");
  const modalTitle = mount.querySelector("#home-auth-title");
  const loginTab = mount.querySelector("#tab-home-login");
  const signupTab = mount.querySelector("#tab-home-signup");
  const nameGroup = mount.querySelector("#home-signup-name-group");
  const authForm = mount.querySelector("#home-auth-form");
  const submitBtn = mount.querySelector("#submit-home-auth-btn");
  const feedbackEl = mount.querySelector("#home-auth-feedback");
  const passwordInput = mount.querySelector("#home-auth-password");
  const togglePasswordBtn = mount.querySelector("#toggle-home-password-btn");
  const togglePasswordIcon = mount.querySelector("#toggle-home-password-icon");

  // Toggle password field between masked (password) and plain text
  togglePasswordBtn?.addEventListener("click", () => {
    if (!passwordInput) return;
    const isHidden = passwordInput.type === "password";
    passwordInput.type = isHidden ? "text" : "password";
    if (togglePasswordIcon) {
      togglePasswordIcon.className = isHidden ? "bi bi-eye-slash" : "bi bi-eye";
    }
  });

  // Smooth scroll to page footer when Contact link is clicked
  contactFooterLink?.addEventListener("click", (e) => {
    const footerTarget =
      document.querySelector("#footer-contact, #contact-section, #footer-mount, #site-footer-mount");
    if (footerTarget) {
      e.preventDefault();
      footerTarget.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  // Show/hide dashboard module tiles matching the search query
  function applyModuleFilter(rawQuery) {
    const clean = rawQuery.trim().toLowerCase();
    if (typeof onJumpChange === "function") {
      onJumpChange(clean);
      return;
    }

    const tiles = document.querySelectorAll("#four-modules-grid .module-tile, #four-modules-grid > *");
    tiles.forEach((tile) => {
      const isMatch = !clean || tile.textContent.toLowerCase().includes(clean);
      tile.style.display = isMatch ? "" : "none";
    });
  }

  // Trigger live filter on input
  filterInput?.addEventListener("input", (e) => {
    applyModuleFilter(e.target.value);
  });

  // Handle Escape (clear search) and Enter (scroll to first matched module)
  filterInput?.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      filterInput.value = "";
      applyModuleFilter("");
    } else if (e.key === "Enter") {
      e.preventDefault();
      const firstMatch = Array.from(
        document.querySelectorAll("#four-modules-grid .module-tile, #four-modules-grid > *")
      ).find((el) => el.style.display !== "none");
      firstMatch?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });

  // Switch modal UI and labels between 'login' and 'signup' modes
  function setAuthMode(mode) {
    authMode = mode;
    const isSignup = mode === "signup";
    modalTitle.textContent = isSignup ? "Create an account" : "Log in to HopeShelter Care";
    submitBtn.textContent = isSignup ? "Sign up" : "Log in";
    nameGroup.classList.toggle("d-none", !isSignup);
    feedbackEl.classList.add("d-none");

    loginTab.className = isSignup ? "btn btn-sm btn-outline-secondary rounded-pill px-3" : "btn btn-sm btn-dark rounded-pill px-3";
    signupTab.className = isSignup ? "btn btn-sm btn-dark rounded-pill px-3" : "btn btn-sm btn-outline-secondary rounded-pill px-3";
  }

  // Open auth modal (defaults to 'signup' if no user is currently authenticated)
  function openAuthModal(mode) {
    const targetMode = !activeUser ? "signup" : mode || "login";
    setAuthMode(targetMode);
    modal.classList.remove("d-none");
    if (typeof onAuthClick === "function") {
      onAuthClick(targetMode);
    }
  }

  // Hide auth modal
  function closeAuthModal() {
    modal.classList.add("d-none");
  }

  // Render single Log in button in header and attach click handler
  function renderAccountControls() {
    authControls.innerHTML = `
      <button id="hdr-login-btn" type="button" class="btn-header-ghost" data-auth-mode="login">Log in</button>
    `;
    authControls.querySelector("#hdr-login-btn")?.addEventListener("click", () => {
      openAuthModal(!activeUser ? "signup" : "login");
    });
  }

  // Check active backend session on page load
  fetch(`${getAuthEndpoint()}?_t=${Date.now()}`, { cache: "no-store" })
    .then((r) => r.json().catch(() => null))
    .then((data) => {
      if (data?.success && data.authenticated && data.user) {
        activeUser = {
          label: `${data.user.full_name} (${data.user.role})`
        };
      }
    })
    .catch(() => {});

  renderAccountControls();

  // Modal close, backdrop click, and tab switch listeners
  mount.querySelector("#close-home-auth-btn")?.addEventListener("click", closeAuthModal);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeAuthModal();
  });
  loginTab?.addEventListener("click", () => setAuthMode("login"));
  signupTab?.addEventListener("click", () => setAuthMode("signup"));

  // Submit Login/Signup credentials to auth.php and sync local profile
  authForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = mount.querySelector("#home-auth-email").value.trim().toLowerCase();
    const password = mount.querySelector("#home-auth-password").value;
    const fullName = mount.querySelector("#home-auth-name").value.trim();
    const role = mount.querySelector("#home-auth-role").value;
    if (!email || !password) return;

    try {
      const res = await fetch(getAuthEndpoint(), {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: authMode,
          full_name: fullName,
          email,
          password,
          role
        })
      });
      const data = await res.json().catch(() => null);

      // Show error and switch to Sign up tab if login fails due to unregistered user
      if (!res.ok || !data?.success) {
        if (authMode === "login" && (data?.require_signup || res.status === 404)) {
          setAuthMode("signup");
        }
        feedbackEl.textContent = data?.message || "Please sign up first before logging in.";
        feedbackEl.classList.remove("d-none", "text-success");
        feedbackEl.classList.add("text-danger");
        return;
      }

      // Save authenticated user details to localStorage and notify profile component
      const resolvedName = data.user?.full_name || fullName || email.split("@")[0];
      const resolvedRole = data.user?.role || role;
      activeUser = { label: `${resolvedName} (${resolvedRole})` };

      try {
        localStorage.setItem(
          PROFILE_STORAGE_KEY,
          JSON.stringify({
            name: resolvedName,
            email: data.user?.email || email,
            role: resolvedRole,
            avatar: data.user?.avatar_url || ""
          })
        );
        window.dispatchEvent(new StorageEvent("storage", { key: PROFILE_STORAGE_KEY }));
      } catch {
        // Ignore storage errors
      }

      // Display success message, close modal, and reload page
      feedbackEl.textContent = `${authMode === "signup" ? "Account created" : "Signed in"} as ${resolvedName}.`;
      feedbackEl.classList.remove("d-none", "text-danger");
      feedbackEl.classList.add("text-success");
      renderAccountControls();
      setTimeout(() => {
        closeAuthModal();
        window.location.reload();
      }, 450);
    } catch (err) {
      feedbackEl.textContent = err.message || "Authentication request failed.";
      feedbackEl.classList.remove("d-none", "text-success");
      feedbackEl.classList.add("text-danger");
    }
  });
}