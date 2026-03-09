// dashboard.js (güncel)
(() => {
  // API kökü
  const API = (window.API_BASE || localStorage.getItem('API_BASE') || 'http://localhost:3000')
    .replace(/\/$/, '');

  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'login-register.html';
    return;
  }

  const refreshBtn = document.getElementById('refresh-btn');
  const csvLink   = document.getElementById('csvLink');

  const elTotal = document.getElementById('total-devices');
  const elAktif = document.getElementById('active-devices');
  const elGw    = document.getElementById('total-gateways');

  const cardsWrap = document.getElementById('device-stats');
  const statsList = document.getElementById('stats-list');

  // CSV linkini API_BASE'e göre ayarla
  if (csvLink) {
    csvLink.href = `${API}/api/devices/export.csv`;
  }

  async function getDevices() {
    const res = await fetch(`${API}/api/devices`, {
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    });

    if (res.status === 401 || res.status === 403) {
      localStorage.clear();
      window.location.href = 'login-register.html';
      return { items: [] };
    }

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  function renderCounters(devices) {
    const total = devices.length;
    const aktif = devices.filter(x => (x.status || '').toLowerCase() === 'online' || (x.status || '').toLowerCase() === 'aktif').length;
    const uniqGw = new Set(devices.map(x => x.gateway_id).filter(Boolean)).size;

    if (elTotal) elTotal.textContent = total;
    if (elAktif) elAktif.textContent = aktif;
    if (elGw)    elGw.textContent    = uniqGw;

    if (statsList) {
      statsList.innerHTML = `
        <li>Toplam cihaz: <strong>${total}</strong></li>
        <li>Aktif cihaz: <strong>${aktif}</strong></li>
        <li>Gateway sayısı: <strong>${uniqGw}</strong></li>
        <li>Son güncelleme: <strong>${new Date().toLocaleString()}</strong></li>
      `;
    }
  }

  function renderCards(devices) {
    if (!cardsWrap) return;
    const last = [...devices]
      .sort((a,b) => new Date(b.created_at||0) - new Date(a.created_at||0))
      .slice(0,4);

    cardsWrap.innerHTML = last.map(d => `
      <div class="device-card">
        <div class="device-card__title">${d.gateway_id || '-'}</div>
        <div class="device-card__mac">${d.mac || '-'}</div>
        <div class="device-card__row">
          <span class="badge ${((d.status||'').toLowerCase()==='online' || (d.status||'').toLowerCase()==='aktif')?'ok':'idle'}">
            ${d.status || '-'}
          </span>
          <span class="muted">${d.created_at ? new Date(d.created_at).toLocaleString('tr-TR') : '-'}</span>
        </div>
      </div>
    `).join('');
  }

  async function loadStats() {
    try {
      const data = await getDevices();
      const devices = data.items || [];
      renderCounters(devices);
      renderCards(devices);
    } catch (e) {
      console.error('Dashboard verileri alınamadı:', e);
    }
  }

  // Yenile butonu
  if (refreshBtn) {
    refreshBtn.addEventListener('click', loadStats);
  }

  // İlk yükleme
  document.addEventListener('DOMContentLoaded', loadStats);

  // 5 sn’de bir otomatik tazele
  setInterval(loadStats, 5000);
})();
