/**
 * Shared API Helper for CareNest Frontend Modules
 * Resolves relative paths cleanly from /modules/*.html or root /index.html
 */

export function resolveApiUrl(endpoint) {
  const clean = endpoint.replace(/^\/+/, "");
  const inModulesFolder = window.location.pathname.includes("/modules/");
  return inModulesFolder ? `../${clean}` : clean;
}

export async function apiRequest(endpoint, options = {}) {
  const url = resolveApiUrl(endpoint);
  const config = {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  };

  const response = await fetch(url, config);
  const data = await response.json().catch(() => null);

  if (!response.ok || !data || data.success === false) {
    const message = data?.message || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data;
}