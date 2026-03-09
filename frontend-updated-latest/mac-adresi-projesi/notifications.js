// notifications.js — Çevrimdışı cihaz uyarıları + bildirim merkezi

const API = () => (window.API_BASE || localStorage.getItem('API_BASE') || 'http://localhost:3000').replace(/\/$/, '');

let notifications = [];
let pollTimer = null;

export function initNotifications(topbarRightSelector = '.topbar-right') {
  const container = document.querySelector(topbarRightSelector);
  if (!container) return;

  // Toast container
  if (!document.getElementById('toast-container')) {
    document.body.insertAdjacentHTML('beforeend', '<div id="toast-container"></div>');
  }

  // Notification bell HTML
  const bellHTML = `
    <div style="position:relative">
      <button class="notif-btn" id="notif-btn" title="Bildirimler">
        🔔
        <span class="notif-badge" id="notif-badge"></span>
      </button>
      <div class="notif-panel" id="notif-panel">
        <div class="notif-header">🔔 Bildirimler</div>
        <div id="notif-list"><div class="notif-empty">Yükleniyor...</div></div>
      </div>
    </div>
  `;
  container.insertAdjacentHTML('afterbegin', bellHTML);

  document.getElementById('notif-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('notif-panel')?.classList.toggle('open');
  });
  document.addEventListener('click', () => {
    document.getElementById('notif-panel')?.classList.remove('open');
  });

  // Initial fetch + polling every 30s
  checkOfflineDevices();
  pollTimer = setInterval(checkOfflineDevices, 30000);
}

async function checkOfflineDevices() {
  const token = localStorage.getItem('token');
  if (!token) return;

  try {
    const res = await fetch(`${API()}/api/devices`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    if (!res.ok) return;

    const data = await res.json();
    const devices = data.items || [];

    // Find offline/pasif devices
    const offline = devices.filter(d => {
      const s = (d.status || '').toLowerCase();
      return s === 'offline' || s === 'pasif';
    });

    // Build notifications
    notifications = [];

    if (offline.length > 0) {
      offline.forEach(d => {
        notifications.push({
          type: 'danger',
          msg: `<strong>${d.gateway_id || d.mac || 'Cihaz'}</strong> çevrimdışı`,
          sub: d.mac,
          time: d.created_at ? timeAgo(d.created_at) : '',
        });
      });
    }

    // Check last_seen > 1 hour
    const stale = devices.filter(d => {
      if (!d.last_seen) return false;
      const diff = Date.now() - new Date(d.last_seen).getTime();
      return diff > 60 * 60 * 1000; // 1 hour
    });
    stale.forEach(d => {
      if (!notifications.find(n => n.sub === d.mac)) {
        notifications.push({
          type: 'info',
          msg: `<strong>${d.mac}</strong> 1 saatten uzun süredir sessiz`,
          sub: d.mac,
          time: d.last_seen ? timeAgo(d.last_seen) : '',
        });
      }
    });

    updateBell();
    renderNotifications();
  } catch (e) {
    // silently fail
  }
}

function updateBell() {
  const badge = document.getElementById('notif-badge');
  if (!badge) return;
  const count = notifications.length;
  if (count > 0) {
    badge.textContent = count > 9 ? '9+' : count;
    badge.classList.add('visible');
  } else {
    badge.classList.remove('visible');
  }
}

function renderNotifications() {
  const list = document.getElementById('notif-list');
  if (!list) return;

  if (notifications.length === 0) {
    list.innerHTML = '<div class="notif-empty">✅ Tüm cihazlar aktif</div>';
    return;
  }

  list.innerHTML = notifications.map(n => `
    <div class="notif-item">
      <div class="notif-dot ${n.type === 'info' ? 'info' : ''}"></div>
      <div>
        <div class="notif-msg">${n.msg}</div>
        <div class="notif-time">${n.sub}${n.time ? ' · ' + n.time : ''}</div>
      </div>
    </div>
  `).join('');
}

// ── Toast ────────────────────────────────────────
export function showToast(msg, type = 'info', duration = 3500) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${msg}</span>`;
  container.appendChild(el);

  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(20px)';
    el.style.transition = 'all 0.3s ease';
    setTimeout(() => el.remove(), 300);
  }, duration);
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'az önce';
  if (m < 60) return `${m}dk önce`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}s önce`;
  return `${Math.floor(h/24)}g önce`;
}