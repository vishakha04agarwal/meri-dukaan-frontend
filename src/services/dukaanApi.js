const DEFAULT_BASE_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    (import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL)) ||
  "http://localhost:4000";

const TOKEN_KEY = "meri_dukaan_auth_token";
const SESSION_KEY = "meri_dukaan_auth_session";

export function getApiBaseUrl() {
  return String(DEFAULT_BASE_URL || "").replace(/\/+$/, "");
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch (_) {
    return "";
  }
}

export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, String(token));
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch (_) {}
}

export function getSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export function setSavedSession(session) {
  try {
    if (session) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch (_) {}
}

export function clearAuthState() {
  setAuthToken("");
  setSavedSession(null);
}

export async function apiRequest(path, { method = "GET", body, token, skipAuth = false } = {}) {
  const baseUrl = getApiBaseUrl();
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const fullPath = cleanPath.startsWith("/api/") || cleanPath === "/api" ? cleanPath : `/api${cleanPath}`;
  const activeToken = token ?? getAuthToken();

  const headers = {
    "Content-Type": "application/json"
  };

  if (!skipAuth && activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  let res;
  try {
    res = await fetch(`${baseUrl}${fullPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch (networkErr) {
    const err = new Error("सर्वर से कनेक्ट नहीं हो पा रहा है। कृपया इंटरनेट या बैकएंड सर्वर जाँचें।");
    err.status = 0;
    err.cause = networkErr;
    throw err;
  }

  let data = null;
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await res.json().catch(() => null);
  } else {
    const text = await res.text().catch(() => "");
    try {
      data = text ? JSON.parse(text) : null;
    } catch (_) {
      data = { message: text };
    }
  }

  if (res.status === 401) {
    if (!skipAuth) {
      clearAuthState();
    }
    const err = new Error(data?.error || data?.message || "Unauthorized: कृपया दोबारा लॉगिन करें");
    err.status = 401;
    err.data = data;
    throw err;
  }

  if (!res.ok) {
    const err = new Error(data?.error || data?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export async function loginUser(payload) {
  const data = await apiRequest("/api/auth/login", {
    method: "POST",
    body: payload,
    skipAuth: true
  });
  if (data?.token) {
    setAuthToken(data.token);
  }
  const sess = data?.session || data?.user || null;
  if (sess) {
    setSavedSession(sess);
  }
  return data;
}

export async function registerShop(payload) {
  const data = await apiRequest("/api/auth/register", {
    method: "POST",
    body: payload,
    skipAuth: true
  });
  if (data?.token) {
    setAuthToken(data.token);
  }
  const sess = data?.session || data?.user || null;
  if (sess) {
    setSavedSession(sess);
  }
  return data;
}

export async function logoutUser() {
  try {
    await apiRequest("/api/auth/logout", { method: "POST" });
  } catch (_) {}
  clearAuthState();
}

export function fetchCurrentSession() {
  return apiRequest("/api/auth/me");
}

export function pullFullSync() {
  return apiRequest("/api/sync");
}

export function pushFullSync(state) {
  return apiRequest("/api/sync/push", {
    method: "POST",
    body: { state }
  });
}

export function updateShopProfile(payload) {
  return apiRequest("/api/shop", {
    method: "PATCH",
    body: payload
  });
}

export function getStaffList() {
  return apiRequest("/api/staff");
}

export function addStaffMember(payload) {
  return apiRequest("/api/staff", {
    method: "POST",
    body: payload
  });
}

export function updateStaffMember(id, payload) {
  return apiRequest(`/api/staff/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload
  });
}

export function deleteStaffMember(id) {
  return apiRequest(`/api/staff/${encodeURIComponent(id)}`, {
    method: "DELETE"
  });
}

export function saveItem(payload) {
  return apiRequest("/api/items", {
    method: "POST",
    body: payload
  });
}

export function patchItem(id, payload) {
  return apiRequest(`/api/items/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: payload
  });
}

export function deleteItem(id) {
  return apiRequest(`/api/items/${encodeURIComponent(id)}`, {
    method: "DELETE"
  });
}

export function createBill(payload) {
  return apiRequest("/api/bills", {
    method: "POST",
    body: payload
  });
}

export function createReturnSlip(slip) {
  return apiRequest("/api/returns", {
    method: "POST",
    body: { slip }
  });
}

export function createPurchase(purchase) {
  return apiRequest("/api/purchases", {
    method: "POST",
    body: { purchase }
  });
}

export function settleKhata(payload) {
  return apiRequest("/api/khata/settle", {
    method: "POST",
    body: payload
  });
}

export function createHeldBill(payload) {
  return apiRequest("/api/held", {
    method: "POST",
    body: payload
  });
}

export function removeHeldBill(id) {
  return apiRequest(`/api/held/${encodeURIComponent(id)}`, {
    method: "DELETE"
  });
}