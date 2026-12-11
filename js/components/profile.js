// localStorage key used to persist the active user's profile and avatar
const STORAGE_KEY = "carenest_active_user";

// Empty profile structure used when no active user is stored
const DEFAULT_PROFILE = {
  name: "",
  email: "",
  role: "",
  avatar: ""
};

// Inject the profile modal markup into document.body if not already rendered
function ensureProfileModalExists() {
  if (document.getElementById("userProfileModal")) return;

  const container = document.createElement("div");
  container.innerHTML = `
    <div class="modal fade" id="userProfileModal" tabindex="-1" aria-labelledby="userProfileModalLabel" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered modal-lg">
        <div class="modal-content surface-card p-3 p-md-4">
          <div class="modal-header border-0 pb-2 pt-0">
            <div class="d-flex align-items-center gap-3">
              <div class="position-relative flex-shrink-0" style="width: 56px; height: 56px;">
                <img id="profileAvatarPreview" src="" alt="Profile picture" class="rounded-circle w-100 h-100 d-none" style="object-fit: cover; border: 2px solid var(--teal-dark);" />
                <span id="profileAvatarFallback" class="d-inline-flex align-items-center justify-content-center rounded-circle text-white fw-bold fs-4 w-100 h-100" style="background-color: var(--teal-dark);">
                  <i class="bi bi-person-fill" aria-hidden="true"></i>
                </span>
              </div>
              <h2 id="userProfileModalLabel" class="h5 fw-bold mb-0">Profile</h2>
            </div>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>

          <div class="modal-body py-2">
            <div id="profileSummaryBox" class="p-3 rounded-3 mb-3 d-none justify-content-between align-items-center gap-2" style="background-color: var(--bg-soft); border: 1px solid var(--border-soft);">
              <div>
                <div class="fw-bold fs-6 text-dark" id="profileDisplayName"></div>
                <div class="small text-muted" id="profileDisplayEmail"></div>
              </div>
              <span class="badge" style="background-color: var(--teal-dark);" id="profileDisplayRole"></span>
            </div>

            <form id="profilePreviewForm" class="d-grid gap-3">
              <div class="grid-2-col">
                <div class="field-group">
                  <label for="profileInputName" class="field-label">Full Name</label>
                  <input id="profileInputName" type="text" class="field-input" required />
                </div>
                <div class="field-group">
                  <label for="profileInputEmail" class="field-label">Email Address</label>
                  <input id="profileInputEmail" type="email" class="field-input" required />
                </div>
              </div>

              <div class="grid-2-col">
                <div class="field-group">
                  <label for="profileInputRole" class="field-label">Role</label>
                  <select id="profileInputRole" class="field-select">
                    <option value="">Select Role</option>
                    <option value="Warden / Admin">Warden / Admin</option>
                    <option value="Care Staff">Care Staff</option>
                    <option value="Inventory Coordinator">Inventory Coordinator</option>
                  </select>
                </div>
                <div class="field-group">
                  <label for="profilePhotoInput" class="field-label">Profile Picture</label>
                  <div class="d-flex align-items-center gap-2">
                    <input id="profilePhotoInput" type="file" accept="image/*" class="field-input py-1" />
                    <button id="removeProfilePhotoBtn" type="button" class="btn btn-sm btn-outline-danger px-2" title="Remove photo" aria-label="Remove photo">
                      <i class="bi bi-trash" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>
              </div>

              <div class="d-flex justify-content-end gap-2 pt-1">
                <button type="button" class="btn btn-light border px-3" data-bs-dismiss="modal">Close</button>
                <button type="submit" class="btn-primary-brand">Save Profile</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;

  document.body.appendChild(container.firstElementChild);
}

// Load and normalize saved profile data from localStorage
export function loadActiveProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROFILE };
    const parsed = JSON.parse(raw);
    return {
      name: parsed.name || parsed.label || DEFAULT_PROFILE.name,
      email: parsed.email || DEFAULT_PROFILE.email,
      role: parsed.role || DEFAULT_PROFILE.role,
      avatar: parsed.avatar || ""
    };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

// Remove stored profile and reset header/modal UI to defaults
export function clearActiveProfile() {
  localStorage.removeItem(STORAGE_KEY);
  syncProfileUI({ ...DEFAULT_PROFILE });
}

// Toggle avatar image vs. fallback icon in header and modal
function applyAvatarVisual(avatarUrl) {
  const headerImg = document.getElementById("headerProfileAvatar");
  const headerIcon = document.getElementById("headerProfileFallbackIcon");
  const modalImg = document.getElementById("profileAvatarPreview");
  const modalFallback = document.getElementById("profileAvatarFallback");
  const hasPhoto = Boolean(avatarUrl);

  if (headerImg && headerIcon) {
    headerImg.src = avatarUrl || "";
    headerImg.classList.toggle("d-none", !hasPhoto);
    headerIcon.classList.toggle("d-none", hasPhoto);
  }

  if (modalImg && modalFallback) {
    modalImg.src = avatarUrl || "";
    modalImg.classList.toggle("d-none", !hasPhoto);
    modalFallback.classList.toggle("d-none", hasPhoto);
  }
}

// Sync profile name, email, role, and avatar across header, summary box, and form inputs
function syncProfileUI(profile) {
  const headerNameEl = document.getElementById("headerProfileName");
  const summaryBox = document.getElementById("profileSummaryBox");
  const dispNameEl = document.getElementById("profileDisplayName");
  const dispEmailEl = document.getElementById("profileDisplayEmail");
  const dispRoleEl = document.getElementById("profileDisplayRole");

  const inputName = document.getElementById("profileInputName");
  const inputEmail = document.getElementById("profileInputEmail");
  const inputRole = document.getElementById("profileInputRole");

  const hasAnyInfo = Boolean(profile.name || profile.email || profile.role);

  if (headerNameEl) headerNameEl.textContent = profile.name || "Profile";
  if (summaryBox) {
    summaryBox.classList.toggle("d-none", !hasAnyInfo);
    summaryBox.classList.toggle("d-flex", hasAnyInfo);
  }
  if (dispNameEl) dispNameEl.textContent = profile.name || "";
  if (dispEmailEl) dispEmailEl.textContent = profile.email || "";
  if (dispRoleEl) {
    dispRoleEl.textContent = profile.role || "";
    dispRoleEl.classList.toggle("d-none", !profile.role);
  }

  if (inputName) inputName.value = profile.name || "";
  if (inputEmail) inputEmail.value = profile.email || "";
  if (inputRole) inputRole.value = profile.role || "";

  applyAvatarVisual(profile.avatar || "");
}

// Initialize profile modal, photo upload/removal, form saving, and logout/storage sync
export function initProfile() {
  ensureProfileModalExists();
  // Temporary data URL held until the form is saved
  let draftAvatar = loadActiveProfile().avatar || "";
  syncProfileUI(loadActiveProfile());

  // Read selected image file as a base64 data URL for live preview
  const photoInput = document.getElementById("profilePhotoInput");
  if (photoInput && photoInput.dataset.profileBound !== "true") {
    photoInput.dataset.profileBound = "true";
    photoInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        draftAvatar = String(reader.result || "");
        applyAvatarVisual(draftAvatar);
      };
      reader.readAsDataURL(file);
    });
  }

  // Clear uploaded avatar selection and revert to fallback icon
  const removeBtn = document.getElementById("removeProfilePhotoBtn");
  if (removeBtn && removeBtn.dataset.profileBound !== "true") {
    removeBtn.dataset.profileBound = "true";
    removeBtn.addEventListener("click", () => {
      draftAvatar = "";
      if (photoInput) photoInput.value = "";
      applyAvatarVisual("");
    });
  }

  // Save updated profile to localStorage, refresh UI, and close Bootstrap modal
  const form = document.getElementById("profilePreviewForm");
  if (form && form.dataset.profileBound !== "true") {
    form.dataset.profileBound = "true";
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const updated = {
        name: document.getElementById("profileInputName")?.value.trim() || "",
        email: document.getElementById("profileInputEmail")?.value.trim() || "",
        role: document.getElementById("profileInputRole")?.value || "",
        avatar: draftAvatar
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      syncProfileUI(updated);

      const modalEl = document.getElementById("userProfileModal");
      if (modalEl && window.bootstrap?.Modal) {
        const modalInstance = window.bootstrap.Modal.getInstance(modalEl) || new window.bootstrap.Modal(modalEl);
        modalInstance.hide();
      }
    });
  }

  // Bind global logout and cross-tab storage listeners once
  if (window.__carenestProfileBound !== true) {
    window.__carenestProfileBound = true;
    window.addEventListener("carenest:logged-out", () => {
      draftAvatar = "";
      clearActiveProfile();
    });
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEY) syncProfileUI(loadActiveProfile());
    });
  }
}