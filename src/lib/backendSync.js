const DEFAULT_API_BASE = "https://meri-dukaan-backend.onrender.com";

export function getApiBase() {
  try {
    return (
      (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_API_URL) ||
      localStorage.getItem("meridukaan_api_base") ||
      DEFAULT_API_BASE
    ).replace(/\/+$/, "");
  } catch {
    return DEFAULT_API_BASE;
  }
}

export function getAuthToken() {
  try {
    return (
      localStorage.getItem("meridukaan_token_v1") ||
      localStorage.getItem("meridukaan_token") ||
      localStorage.getItem("token") ||
      ""
    );
  } catch {
    return "";
  }
}

export async function pullStateFromBackend(fallbackState) {
  const token = getAuthToken();
  if (!token) return null;
  try {
    const res = await fetch(`${getApiBase()}/api/sync`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const remoteState = data && (data.state || data.data || data);
    if (!remoteState || typeof remoteState !== "object") return null;
    return { ...fallbackState, ...remoteState };
  } catch {
    return null;
  }
}

export async function pushStateToBackend(state) {
  const token = getAuthToken();
  if (!token) return { ok: false, offline: true };
  try {
    const res = await fetch(`${getApiBase()}/api/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ state }),
    });
    if (!res.ok) return { ok: false, status: res.status };
    const json = await res.json().catch(() => ({}));
    return { ok: true, data: json };
  } catch {
    return { ok: false, offline: true };
  }
}

export async function postEventToBackend(endpoint, payload) {
  const token = getAuthToken();
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${getApiBase()}${endpoint}`, {
      method: "POST",
      headers,
      body: JSON.stringify(payload || {}),
    });
    if (!res.ok) return { ok: false, status: res.status };
    const json = await res.json().catch(() => ({}));
    return { ok: true, data: json };
  } catch {
    return { ok: false, offline: true };
  }
}