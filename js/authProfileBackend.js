// Backend authentication and user profile endpoint
const AUTH_API = "../api/auth.php";

// Clear cached user, auth, or session keys from localStorage and sessionStorage
function clearStoredProfileData() {
  try {
    // Collect and remove matching keys from localStorage
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && /profile|user|auth|session|carenest|hopeshelter/i.test(k)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));

    // Collect and remove matching keys from sessionStorage
    const sessionKeysToRemove = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && /profile|user|auth|session|carenest|hopeshelter/i.test(k)) {
        sessionKeysToRemove.push(k);
      }
    }
    sessionKeysToRemove.forEach((k) => sessionStorage.removeItem(k));
  } catch {
    // Ignore storage access errors (e.g., private browsing restrictions)
  }
}

// Reset header profile display to default logged-out state ("Profile" label + fallback icon)
function resetHeaderProfileUI() {
  const nameEl = document.getElementById("headerProfileName");
  if (nameEl) {
    nameEl.textContent = "Profile";
  }

  const avatarEl = document.getElementById("headerProfileAvatar");
  const fallbackIcon = document.getElementById("headerProfileFallbackIcon");
  if (avatarEl) {
    avatarEl.src = "";
    avatarEl.classList.add("d-none");
  }
  if (fallbackIcon) {
    fallbackIcon.classList.remove("d-none");
  }
}

// Populate header profile name and avatar image for an authenticated user
function applyHeaderProfileUI(user) {
  if (!user) {
    resetHeaderProfileUI();
    return;
  }

  const nameEl = document.getElementById("headerProfileName");
  if (nameEl && user.full_name) {
    nameEl.textContent = user.full_name;
  }

  const avatarEl = document.getElementById("headerProfileAvatar");
  const fallbackIcon = document.getElementById("headerProfileFallbackIcon");
  if (avatarEl && user.avatar_url) {
    // Show custom user avatar and hide default icon
    avatarEl.src = user.avatar_url;
    avatarEl.classList.remove("d-none");
    fallbackIcon?.classList.add("d-none");
  } else if (avatarEl) {
    // Fall back to default icon when no avatar URL exists
    avatarEl.src = "";
    avatarEl.classList.add("d-none");
    fallbackIcon?.classList.remove("d-none");
  }
}

// Send POST action (login, signup, logout, profile update) to auth API and handle errors
async function postAuth(payload) {
  const res = await fetch(AUTH_API, {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.success === false) {
    const err = new Error(data?.message || `Auth request failed (${res.status})`);
    // Flag whether backend indicates the user needs to register first
    err.requireSignup = Boolean(data?.require_signup);
    throw err;
  }
  return data;
}

// Fetch the currently logged-in user from the active server session (returns null if unauthenticated)
export async function getCurrentSessionUser() {
  try {
    const res = await fetch(`${AUTH_API}?_t=${Date.now()}`, { cache: "no-store" });
    const data = await res.json().catch(() => null);
    if (data?.success && data.authenticated && data.user) {
      return data.user;
    }
    return null;
  } catch {
    return null;
  }
}

// Activate and slide the authentication modal to the Sign Up tab
function slideToSignupTab(authModal) {
  if (!authModal) return;
  const candidates = [...authModal.querySelectorAll("button, [role='tab'], a")];
  const signupTab = candidates.find((el) =>
    /^\s*sign\s*up\s*$/i.test(el.textContent || "")
  );
  if (signupTab) {
    signupTab.click();
    signupTab.classList.add("active");
  }

  // Slide form/panel into view if a sliding container exists
  const sliderTrack = authModal.querySelector(".auth-slider-track, .tab-content, [data-slide-target='signup']");
  if (sliderTrack) {
    sliderTrack.scrollLeft = sliderTrack.scrollWidth;
    if (sliderTrack.dataset?.slideTarget === "signup" || sliderTrack.classList.contains("auth-slider-track")) {
      sliderTrack.style.transform = "translateX(-50%)";
      sliderTrack.style.transition = "transform 0.3s ease";
    }
  }
}

// Combine separate header "Log in" and "Sign up" buttons into a single "Log in / Sign up" trigger
function mergeLoginSignupHeaderButtons(authModal) {
  const header = document.querySelector("header");
  if (!header) return;

  const btns = [...header.querySelectorAll("button, a")];
  const loginBtn = btns.find((el) => /^\s*log\s*in\s*$/i.test(el.textContent || ""));
  const signupBtn = btns.find((el) => /^\s*sign\s*up\s*$/i.test(el.textContent || ""));

  if (loginBtn && signupBtn && loginBtn !== signupBtn) {
    signupBtn.remove();
    loginBtn.textContent = "Log in / Sign up";
    // Default unauthenticated visitors to the Sign Up tab after modal opens
    loginBtn.addEventListener("click", async (e) => {
      const currentUser = await getCurrentSessionUser();
      if (!currentUser) {
        setTimeout(() => slideToSignupTab(authModal), 80);
      }
    });
  }
}

// Inject a Logout button into the sidebar below "Help & Queries" (if not already present)
function ensureSidebarLogoutButton() {
  const sidebar = document.querySelector("aside, .sidebar-panel, #sidebar-slot");
  if (!sidebar) return;
  if (document.getElementById("sidebarLogoutBtn")) return;

  const logoutBtn = document.createElement("button");
  logoutBtn.id = "sidebarLogoutBtn";
  logoutBtn.type = "button";
  logoutBtn.className = "sidebar-link w-100 text-start border-0 bg-transparent mt-1";
  logoutBtn.innerHTML = `<i class="bi bi-box-arrow-right" aria-hidden="true"></i><span>Logout</span>`;

  // Log out on click and reload the page to reset UI state
  logoutBtn.addEventListener("click", async () => {
    logoutBtn.disabled = true;
    try {
      await logoutUser();
      window.location.reload();
    } finally {
      logoutBtn.disabled = false;
    }
  });

  // Insert directly after the "Help & Queries" link if found, otherwise append to sidebar
  const helpEl = [...sidebar.querySelectorAll("a, button")].find((el) =>
    /help\s*&\s*queries/i.test(el.textContent || "")
  );

  if (helpEl && helpEl.parentNode) {
    helpEl.insertAdjacentElement("afterend", logoutBtn);
  } else {
    sidebar.appendChild(logoutBtn);
  }
}

// Synchronize authentication controls, session state, header profile UI, and profile edit modal on page load
export async function syncAuthAndProfileBackend() {
  const authModal = [...document.querySelectorAll(".modal")].find((m) =>
    /log\s*in\s*to\s*hopeshelter/i.test(m.textContent || "")
  );

  mergeLoginSignupHeaderButtons(authModal);
  ensureSidebarLogoutButton();

  // Check active server session and update or reset header profile display
  const user = await getCurrentSessionUser();
  if (user) {
    applyHeaderProfileUI(user);
  } else {
    clearStoredProfileData();
    resetHeaderProfileUI();
  }

  // Bind profile modal form submission to persist profile details and optional avatar image
  const profileModal = document.getElementById("userProfileModal");
  const profileForm = profileModal?.querySelector("form");
  if (profileForm) {
    profileForm.addEventListener("submit", async (e) => {
      const inputs = [...profileForm.querySelectorAll("input, select")];
      const full_name = inputs[0]?.value?.trim() || "";
      const email = inputs[1]?.value?.trim() || "";
      const role = inputs[2]?.value?.trim() || "Warden / Admin";
      const fileInput = profileForm.querySelector('input[type="file"]');
      let avatar_url = null;

      // Convert uploaded avatar file into a Base64 Data URL if selected
      if (fileInput?.files?.[0]) {
        avatar_url = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(fileInput.files[0]);
        });
      }

      if (!full_name || !email) return;

      try {
        const res = await postAuth({
          action: "profile",
          full_name,
          email,
          role,
          avatar_url
        });
        applyHeaderProfileUI(res.user);
      } catch (err) {
        e.preventDefault();
        alert(err.message || "Failed to save profile to database.");
      }
    });
  }
}

// Authenticate an existing user and update the header profile UI
export async function loginUser({ email, password, role }) {
  const res = await postAuth({ action: "login", email, password, role });
  applyHeaderProfileUI(res.user);
  return res;
}

// Register a new user account and update the header profile UI
export async function signupUser({ full_name, email, password, role }) {
  const res = await postAuth({ action: "signup", full_name, email, password, role });
  applyHeaderProfileUI(res.user);
  return res;
}

// End the current server session, clear local storage, and reset header profile UI
export async function logoutUser() {
  try {
    await postAuth({ action: "logout" });
  } finally {
    clearStoredProfileData();
    resetHeaderProfileUI();
  }
}