// cihaz-listele.js (güncel)
(() => {
  // API kökü
  const API = (window.API_BASE || localStorage.getItem('API_BASE') || 'http://localhost:3000').replace(/\/$/, '');

  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'login-register.html';
    return;
  }

  const tableBody   = document.querySelector('#device-table tbody');
  const searchInput = document.getElementById('search-input');

  if (!tableBody) {
    console.error('Tablo gövdesi (#device-table tbody) bulunamadı.');
    return;
  }

  async function loadDevices() {
    try {
      const res = await fetch(`${API}/api/devices`, {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });

      if (res.status === 401 || res.status === 403) {
        localStorage.clear();
        window.location.href = 'login-register.html';
        return;
      }

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const devices = data.items || [];

      renderRows(devices);
      attachSearch(devices);
    } catch (e) {
      console.error('Cihaz listesi alınamadı:', e);
      alert('Cihaz listesi alınamadı. API_BASE veya giriş bilgilerini kontrol edin.');
    }
  }

  function renderRows(list) {
    tableBody.innerHTML = '';
    list.forEach((d) => {
      const tr = document.createElement('tr');

      const cihazAdi = d.gateway_id || d.name || '-';
      const mac      = d.mac || '-';
      const tarih    = d.created_at ? new Date(d.created_at).toLocaleString('tr-TR') : '-';
      const durum    = d.status || '-';

      tr.innerHTML = `
        <td>${cihazAdi}</td>
        <td>${mac}</td>
        <td>${tarih}</td>
        <td><span class="badge ${(durum.toLowerCase()==='online'||durum.toLowerCase()==='aktif')?'ok':'idle'}">${durum}</span></td>
        <td><button class="btn-delete" data-id="${d.id}"><i class="fa fa-trash"></i></button></td>
      `;

      tableBody.appendChild(tr);
    });

    // Silme butonları
    tableBody.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        if (!id) return;
        if (!confirm('Bu cihazı silmek istediğine emin misin?')) return;
        try {
          const res = await fetch(`${API}/api/devices/${id}`, {
            method: 'DELETE',
            headers: { "Authorization": `Bearer ${token}` }
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          await loadDevices();
        } catch (err) {
          console.error('Silme hatası:', err);
          alert('Cihaz silinemedi.');
        }
      });
    });
  }

  function attachSearch(data) {
    if (!searchInput) return;
    searchInput.oninput = () => {
      const q = searchInput.value.trim().toLowerCase();
      if (!q) { renderRows(data); return; }
      const filtered = data.filter(d =>
        (d.gateway_id || '').toLowerCase().includes(q) ||
        (d.name || '').toLowerCase().includes(q) ||
        (d.mac || '').toLowerCase().includes(q) ||
        (d.status || '').toLowerCase().includes(q)
      );
      renderRows(filtered);
    };
  }

  // İlk yükleme
  document.addEventListener('DOMContentLoaded', loadDevices);

  // 5 sn’de bir yenile
  setInterval(loadDevices, 5000);
})();
