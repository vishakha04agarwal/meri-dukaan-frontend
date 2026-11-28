import { supabase } from './supabase';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://meri-dukaan-backend.onrender.com').replace(/\/+$/, '');

async function getAuthHeaders() {
  if (!supabase) return { 'Content-Type': 'application/json' };
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export async function apiRequest(path, options = {}) {
  if (!API_BASE) {
    throw new Error('VITE_API_BASE_URL is not configured');
  }
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers || {})
    }
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || `Request failed (${res.status})`);
  }
  return payload;
}
