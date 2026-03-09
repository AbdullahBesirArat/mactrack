// anasayfa.js  (ES Module)
import { getApiBase } from './auth.js';

document.addEventListener('DOMContentLoaded', () => {
  const API_BASE = getApiBase(); // ör: http://localhost:3000

  // 🔐 Oturum kontrolü
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'login-register.html';
    return;
  }

  // 🌟 Kullanıcı bilgileri
  const username = localStorage.getItem('username') || 'Kullanıcı';
  const kullaniciSpan = document.getElementById('kullanici-adi');
  if (kullaniciSpan) kullaniciSpan.innerText = username;

  const lastLogin = localStorage.getItem('lastLogin');
  const now = new Date().toISOString();
  const sonGiris = document.getElementById('son-giris');
  if (sonGiris) {
    sonGiris.innerText = lastLogin
      ? new Date(lastLogin).toLocaleString('tr-TR')
      : 'İlk girişin gibi görünüyor!';
  }
  localStorage.setItem('lastLogin', now);

  // ☰ Mobil menü
  const mobileMenu = document.getElementById('mobile-menu');
  const navbarMenu = document.querySelector('.navbar-menu');
  if (mobileMenu && navbarMenu) {
    mobileMenu.addEventListener('click', () => {
      navbarMenu.classList.toggle('active');
    });
  }

  // 🚪 Çıkış
  const logoutLink = document.getElementById('logout-link');
  if (logoutLink) {
    logoutLink.addEventListener('click', (e) => {
      e.preventDefault();
      if (confirm('Çıkış yapmak istediğinizden emin misiniz?')) {
        localStorage.clear();
        window.location.href = 'login-register.html';
      }
    });
  }

  // 🌙 Tema geçişi
  const themeToggle = document.getElementById('theme-toggle');
  if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode');
  }
  if (themeToggle) {
    themeToggle.addEventListener('click', (e) => {
      e.preventDefault();
      document.body.classList.toggle('dark-mode');
      const mode = document.body.classList.contains('dark-mode') ? 'dark' : 'light';
      localStorage.setItem('theme', mode);
    });
  }

  // 🗓 Yardımcı tarih formatı
  const fmtDate = (d) => {
    try { return new Date(d).toLocaleString('tr-TR'); }
    catch { return '-'; }
  };

  // 💻 Cihaz tablosu (backend'den)
  const cihazTablosu = document.getElementById('cihaz-tablosu');

  async function yukleCihazlar() {
    if (!cihazTablosu) return;

    // Başlık satırı
    cihazTablosu.innerHTML = `
      <tr>
        <th>Gateway</th>
        <th>MAC</th>
        <th>Durum</th>
        <th>Tarih</th>
      </tr>
    `;

    try {
      const res = await fetch(`${API_BASE}/api/devices`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (res.status === 401 || res.status === 403) {
        // Token geçersiz/bitmiş → login
        localStorage.removeItem('token');
        window.location.href = 'login-register.html';
        return;
      }

      if (!res.ok) {
        throw new Error(`İstek başarısız (HTTP ${res.status})`);
      }

      const data = await res.json().catch(() => ({ items: [] }));
      const items = Array.isArray(data.items) ? data.items : [];

      if (items.length === 0) {
        const row = document.createElement('tr');
        row.innerHTML = `<td colspan="4" style="text-align:center;">Kayıt bulunamadı</td>`;
        cihazTablosu.appendChild(row);
        return;
      }

      // En yeni üstte
      items
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .forEach((cihaz) => {
          const row = document.createElement('tr');
          row.innerHTML = `
            <td>${cihaz.gateway_id || '-'}</td>
            <td>${cihaz.mac || '-'}</td>
            <td>${cihaz.status || '-'}</td>
            <td>${fmtDate(cihaz.created_at)}</td>
          `;
          cihazTablosu.appendChild(row);
        });

    } catch (err) {
      console.error('Cihazlar yüklenemedi:', err);
      const row = document.createElement('tr');
      row.innerHTML = `<td colspan="4" style="color:#c00; text-align:center;">Cihazlar yüklenemedi: ${err.message || err}</td>`;
      cihazTablosu.appendChild(row);
    }
  }

  yukleCihazlar();
});
