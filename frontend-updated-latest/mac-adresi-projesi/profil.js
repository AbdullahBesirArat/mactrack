// profil.js (güncel)
document.addEventListener('DOMContentLoaded', () => {
  // 🌙 Dark mode uygula
  if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode');
  }

  const API   = (window.API_BASE || localStorage.getItem('API_BASE') || 'http://localhost:3000').replace(/\/$/, '');
  const token = localStorage.getItem('token');

  if (!token) {
    window.location.href = "login-register.html";
    return;
  }

  // 👤 Profil bilgilerini backend’den çek
  async function loadProfile() {
    try {
      const res = await fetch(`${API}/api/users/me`, {
        headers: { "Authorization": `Bearer ${token}` }
      });
      if (res.status === 401 || res.status === 403) {
        localStorage.clear();
        window.location.href = "login-register.html";
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const user = await res.json();

      // DOM’a yerleştir
      document.getElementById('profile-name').textContent     = user.name  || '-';
      document.getElementById('profile-email').textContent    = user.email || '-';
      document.getElementById('profile-phone').textContent    = user.phone || '-';
      document.getElementById('profile-register').textContent = user.created_at ? new Date(user.created_at).toLocaleDateString('tr-TR') : '-';
      document.getElementById('profile-login').textContent    = localStorage.getItem('lastLogin') || '-';

      // localStorage’a yaz
      localStorage.setItem('username', user.name || '');
      localStorage.setItem('email', user.email || '');
      if (user.phone) localStorage.setItem('phone', user.phone);

    } catch (err) {
      console.warn("Backend profil bilgisi alınamadı, localStorage kullanılıyor:", err);

      // localStorage fallback
      document.getElementById('profile-name').textContent     = localStorage.getItem('username')     || 'Kullanıcı';
      document.getElementById('profile-email').textContent    = localStorage.getItem('email')        || 'ornek@mail.com';
      document.getElementById('profile-phone').textContent    = localStorage.getItem('phone')        || '+90 555 000 00 00';
      document.getElementById('profile-register').textContent = localStorage.getItem('registerDate') || '01.01.2025';
      document.getElementById('profile-login').textContent    = localStorage.getItem('lastLogin')    || '-';
    }
  }

  loadProfile();

  // 📱 Mobil Menü Toggle
  document.getElementById('mobile-menu')?.addEventListener('click', () => {
    document.querySelector('.navbar-menu')?.classList.toggle('active');
  });

  // 🚪 Çıkış
  document.getElementById('logout-link')?.addEventListener('click', e => {
    e.preventDefault();
    if (confirm("Çıkış yapmak istiyor musunuz?")) {
      localStorage.clear();
      window.location.href = "login-register.html";
    }
  });

  // ✏️ Bilgi Düzenleme Paneli
  const editSection = document.getElementById('edit-section');
  document.getElementById('edit-btn')?.addEventListener('click', () => {
    editSection.style.display = editSection.style.display === 'block' ? 'none' : 'block';
  });

  document.getElementById('save-info')?.addEventListener('click', async () => {
    const newName  = document.getElementById('edit-name').value.trim();
    const newEmail = document.getElementById('edit-email').value.trim();
    const newPhone = document.getElementById('edit-phone').value.trim();

    if (!newName || !newEmail) {
      return alert("Lütfen Ad Soyad ve E-posta alanlarını doldurun.");
    }

    try {
      const res = await fetch(`${API}/api/users/me`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ name: newName, email: newEmail, phone: newPhone })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      localStorage.setItem('username', newName);
      localStorage.setItem('email', newEmail);
      localStorage.setItem('phone', newPhone);

      addActivity("Profil bilgileri güncellendi");
      alert("Bilgileriniz güncellendi.");
      location.reload();
    } catch (err) {
      console.error("Bilgi güncelleme hatası:", err);
      alert("Profil bilgileri güncellenemedi.");
    }
  });

  // 🔐 Şifre Değiştirme Paneli
  const passSection = document.getElementById('password-section');
  document.getElementById('change-pass-btn')?.addEventListener('click', () => {
    passSection.style.display = passSection.style.display === 'block' ? 'none' : 'block';
  });

  document.getElementById('save-password')?.addEventListener('click', async () => {
    const newPass     = document.getElementById('new-password').value.trim();
    const confirmPass = document.getElementById('confirm-password').value.trim();

    if (newPass.length < 5) {
      return alert("Şifre en az 5 karakter olmalıdır.");
    }
    if (newPass !== confirmPass) {
      return alert("Şifreler uyuşmuyor.");
    }

    try {
      const res = await fetch(`${API}/api/users/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ password: newPass })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      addActivity("Şifre değiştirildi");
      alert("Şifreniz başarıyla değiştirildi!");
      passSection.style.display = 'none';
    } catch (err) {
      console.error("Şifre değiştirilemedi:", err);
      alert("Şifre değiştirilemedi.");
    }
  });

  // 📜 Son İşlemler Listesi
  const activityList = document.getElementById('activity-list');
  const defaultActivities = [
    { icon: 'fas fa-sign-in-alt', text: 'Sisteme giriş yapıldı', date: '24.07.2025 16:50' },
    { icon: 'fas fa-plus-circle', text: 'Yeni cihaz eklendi',    date: '22.07.2025 14:12' },
    { icon: 'fas fa-lock',        text: 'Şifre değiştirildi',    date: '21.07.2025 19:05' }
  ];

  defaultActivities.forEach(item => renderActivity(item));

  function renderActivity({ icon, text, date }) {
    const li = document.createElement('li');
    li.className = 'activity-item';
    li.innerHTML = `
      <span><i class="${icon}"></i> ${text}</span>
      <span class="activity-time">${date}</span>
    `;
    activityList.prepend(li);
  }

  function addActivity(text) {
    const now = new Date();
    const dateStr = now.toLocaleDateString('tr-TR') + ' ' +
                    now.toLocaleTimeString('tr-TR',{ hour:'2-digit', minute:'2-digit' });
    renderActivity({ icon:'fas fa-check-circle', text, date: dateStr });
  }
});