// login-register.js  (ES Module)
import { saveSession, getApiBase } from './auth.js';

document.addEventListener('DOMContentLoaded', () => {
  // 🌙 Dark mode
  if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode');
  }

  // Panel geçişleri
  const signUpButton = document.getElementById('signUp');
  const signInButton = document.getElementById('signIn');
  const container    = document.getElementById('container');

  signUpButton?.addEventListener('click', () => {
    container?.classList.add('right-panel-active');
  });
  signInButton?.addEventListener('click', () => {
    container?.classList.remove('right-panel-active');
  });

  // Yardımcılar
  const API = getApiBase();
  const setMsg = (el, text, ok) => {
    if (!el) return;
    el.style.color = ok ? '#41aa5a' : '#c00';
    el.textContent = text || '';
  };
  const disable = (btn, v) => { if (btn) btn.disabled = !!v; };

  // ✅ REGISTER (KAYIT)
  const registerForm = document.getElementById('register-form');
  registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name     = document.getElementById('register-name').value.trim();
    const email    = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const msgEl    = document.getElementById('register-msg');
    const btn      = registerForm.querySelector('button[type="submit"]');

    if (!name || !email || !password) {
      return setMsg(msgEl, 'Lütfen tüm alanları doldurun!', false);
    }

    try {
      disable(btn, true);
      setMsg(msgEl, 'Gönderiliyor...', true);

      const res = await fetch(`${API}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return setMsg(msgEl, data.error || 'Kayıt başarısız!', false);
      }

      // token + refreshToken + role döner
      saveSession({ 
        token: data.token, 
        refreshToken: data.refreshToken, 
        role: data?.user?.role || data.role 
      });

      // ufak kullanıcı bilgileri (opsiyonel)
      localStorage.setItem('username', data?.user?.name || name);
      localStorage.setItem('email', data?.user?.email || email);

      setMsg(msgEl, data.message || 'Kayıt başarılı!', true);

      // İstersen doğrudan anasayfaya da alabiliriz:
      setTimeout(() => {
        container?.classList.remove('right-panel-active'); // login paneline dön
        // window.location.href = 'anasayfa.html';
      }, 800);
    } catch (err) {
      console.error(err);
      setMsg(msgEl, 'Sunucuya bağlanılamadı!', false);
    } finally {
      disable(btn, false);
    }
  });

  // ✅ LOGIN (GİRİŞ)
  const loginForm = document.getElementById('login-form');
  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const msgEl    = document.getElementById('login-msg');
    const btn      = loginForm.querySelector('button[type="submit"]');

    if (!email || !password) {
      return setMsg(msgEl, 'Lütfen tüm alanları doldurun!', false);
    }

    try {
      disable(btn, true);
      setMsg(msgEl, 'Giriş yapılıyor...', true);

      const res = await fetch(`${API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        return setMsg(msgEl, data.error || 'Giriş başarısız!', false);
      }

      // token + refreshToken + role kaydet
      saveSession({ 
        token: data.token, 
        refreshToken: data.refreshToken, 
        role: data?.user?.role || data.role 
      });

      // ek bilgiler (opsiyonel)
      localStorage.setItem('isLoggedIn', 'true');
      localStorage.setItem('username', data?.user?.name || email.split('@')[0]);
      localStorage.setItem('email', data?.user?.email || email);
      localStorage.setItem('lastLogin', new Date().toISOString());

      setMsg(msgEl, data.message || 'Giriş başarılı', true);

      setTimeout(() => {
        window.location.href = 'anasayfa.html';
      }, 600);
    } catch (err) {
      console.error(err);
      setMsg(msgEl, 'Sunucuya bağlanılamadı!', false);
    } finally {
      disable(btn, false);
    }
  });
});
