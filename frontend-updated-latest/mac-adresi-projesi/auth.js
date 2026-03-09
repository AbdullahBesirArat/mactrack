// auth.js — Frontend oturum & istek yardımcıları (ES Module)

// ─────────────────────────────────────────────────────────────
// API tabanı (auto-persist + override)
// ─────────────────────────────────────────────────────────────
const DEFAULT_API = 'http://localhost:3000';
let API_BASE = localStorage.getItem('API_BASE') || DEFAULT_API;

export function setApiBase(url) {
  if (typeof url === 'string' && url.trim()) {
    API_BASE = url.trim().replace(/\/+$/, '');
    localStorage.setItem('API_BASE', API_BASE);
  }
}
export function getApiBase() { return API_BASE; }

// ─────────────────────────────────────────────────────────────
// Oturum saklama / temizleme / getter'lar
// ─────────────────────────────────────────────────────────────
export function saveSession({ token, refreshToken, role }) {
  if (token)        localStorage.setItem('token', token);
  if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
  if (role)         localStorage.setItem('role', role);
}
export function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('role');
}
export function getToken()        { return localStorage.getItem('token'); }
export function getRefreshToken() { return localStorage.getItem('refreshToken'); }
export function getRole()         { return localStorage.getItem('role') || 'user'; }
export function isAdmin()         { return getRole() === 'admin'; }
export function bearer(t)         { return t ? `Bearer ${t}` : ''; }

// ─────────────────────────────────────────────────────────────
// Sayfa korumaları
// ─────────────────────────────────────────────────────────────
export function requireAuth(redirectTo = 'login-register.html', next = true) {
  if (getToken()) return;
  if (!next) { window.location.href = redirectTo; return; }
  const here = encodeURIComponent(location.pathname + location.search + location.hash);
  window.location.href = `${redirectTo}?next=${here}`;
}

export function ensureAdmin(redirectTo = 'anasayfa.html') {
  requireAuth();
  if (!isAdmin()) {
    alert('Bu sayfa sadece adminler içindir.');
    window.location.href = redirectTo;
  }
}

// ─────────────────────────────────────────────────────────────
// Refresh token ile access yenileme (tek sefer lock'lı)
// ─────────────────────────────────────────────────────────────
let refreshLock = null;

async function doRefresh() {
  const rt = getRefreshToken();
  if (!rt) return null;

  try {
    const res = await fetch(`${API_BASE}/api/users/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ refreshToken: rt })
    });
    if (!res.ok) return null;

    const data = await safeJson(res);
    if (data?.token) {
      localStorage.setItem('token', data.token);
      if (data.role) localStorage.setItem('role', data.role);
      return data.token;
    }
  } catch (err) {
    console.error('Refresh hatası:', err);
  }
  return null;
}

export async function refreshAccess() {
  if (!refreshLock) {
    refreshLock = doRefresh().finally(() => { refreshLock = null; });
  }
  return refreshLock;
}

// ─────────────────────────────────────────────────────────────
// Yardımcılar
// ─────────────────────────────────────────────────────────────
async function safeJson(res) {
  try { return await res.json(); } catch { return null; }
}
export async function getJSON(res) {
  const data = await safeJson(res);
  return { ok: res.ok, status: res.status, data };
}

// ─────────────────────────────────────────────────────────────
// Yetkili istekler
// ─────────────────────────────────────────────────────────────
export async function fetchWithAuth(path, opts = {}) {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const headers = {
    'Accept': 'application/json',
    ...(opts.headers || {})
  };
  const t = getToken();
  if (t && !headers.Authorization) headers.Authorization = bearer(t);

  let res;
  try {
    res = await fetch(url, { ...opts, headers });
  } catch (e) {
    return new Response(JSON.stringify({ error: 'Ağ hatası' }), { status: 0 });
  }

  if (res.status !== 401) return res;

  let msg = '';
  try { msg = (await res.clone().json())?.error || ''; } catch {}

  if (msg.includes('Oturum süresi doldu') || msg.includes('Geçersiz token') || res.status === 401) {
    const newToken = await refreshAccess();
    if (newToken) {
      headers.Authorization = bearer(newToken);
      try {
        return await fetch(url, { ...opts, headers });
      } catch {
        return new Response(JSON.stringify({ error: 'Ağ hatası' }), { status: 0 });
      }
    } else {
      clearSession();
      window.location.href = 'login-register.html';
      return new Response(JSON.stringify({ error: 'Oturum kapatıldı' }), { status: 401 });
    }
  }

  return res;
}

// ─────────────────────────────────────────────────────────────
// Logout
// ─────────────────────────────────────────────────────────────
export async function logout() {
  try {
    const rt = getRefreshToken();
    if (rt) {
      await fetch(`${API_BASE}/api/users/logout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ refreshToken: rt })
      });
    }
  } catch (err) {
    console.warn('Logout isteği başarısız:', err);
  } finally {
    clearSession();
    const next = new URLSearchParams(location.search).get('next');
    window.location.href = next ? decodeURIComponent(next) : 'login-register.html';
  }
}
