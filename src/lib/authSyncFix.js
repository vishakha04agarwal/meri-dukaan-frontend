let syncAuthBlocked = false;

export function resolveDisplayName(payload) {
  if (!payload || typeof payload !== "object") return "मालिक";
  const u = payload.user || payload.data?.user || payload.data || payload;
  return (
    u.name ||
    u.fullName ||
    u.shopName ||
    u.shop ||
    u.phone ||
    u.mobile ||
    payload.name ||
    payload.shopName ||
    payload.phone ||
    "मालिक"
  );
}

export function saveAuthSession(payload) {
  if (!payload || typeof payload !== "object") return;
  syncAuthBlocked = false;
  const token =
    payload.token ||
    payload.accessToken ||
    payload.jwt ||
    payload.data?.token ||
    payload.data?.accessToken ||
    "";
  const displayName = resolveDisplayName(payload);
  try {
    if (token) {
      localStorage.setItem("meridukaan_token_v1", token);
      localStorage.setItem("meridukaan_token", token);
      localStorage.setItem("token", token);
    }
    localStorage.setItem("meridukaan_user_name", displayName);
  } catch {}
}

export function isSyncAuthBlocked() {
  return syncAuthBlocked;
}

export function setSyncAuthBlocked(val) {
  syncAuthBlocked = Boolean(val);
}