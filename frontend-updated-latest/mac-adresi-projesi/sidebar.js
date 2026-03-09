// sidebar.js — Tüm sayfalarda ortak sidebar bileşeni

const SIDEBAR_CSS = `
<style>
#sidebar {
  width: var(--sidebar-w);
  min-height: 100vh;
  background: var(--bg-surface);
  border-right: 1px solid var(--border);
  display: flex; flex-direction: column;
  position: fixed; left: 0; top: 0; bottom: 0; z-index: 100;
  transition: transform 0.3s cubic-bezier(0.16,1,0.3,1);
  overflow-y: auto;
}

#sidebar::-webkit-scrollbar { width: 4px; }
#sidebar::-webkit-scrollbar-track { background: transparent; }
#sidebar::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }

.sidebar-header {
  padding: 20px 16px 16px;
  border-bottom: 1px solid var(--border);
  display: flex; align-items: center; gap: 10px;
}

.sidebar-logo-icon {
  width: 34px; height: 34px; border-radius: 8px;
  background: linear-gradient(135deg, var(--accent), #818cf8);
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; flex-shrink: 0;
}

.sidebar-brand {
  font-family: var(--font-display);
  font-weight: 800; font-size: 0.95rem;
  color: var(--text-1); line-height: 1.2;
}
.sidebar-brand span { color: var(--accent); }
.sidebar-tagline { font-size: 0.68rem; color: var(--text-3); letter-spacing: 0.06em; }

.sidebar-section {
  padding: 12px 8px 0;
}
.sidebar-section-label {
  padding: 6px 10px;
  font-size: 0.68rem; font-weight: 700; letter-spacing: 0.12em;
  color: var(--text-3); text-transform: uppercase;
  font-family: var(--font-display);
}

.nav-item {
  display: flex; align-items: center; gap: 10px;
  padding: 9px 12px; border-radius: var(--r-md);
  color: var(--text-2); text-decoration: none;
  font-size: 0.875rem; font-weight: 500;
  transition: all 0.18s; margin: 1px 0;
  position: relative;
}
.nav-item:hover {
  color: var(--text-1); background: var(--bg-hover);
}
.nav-item.active {
  color: var(--accent); background: var(--accent-glow);
  border: 1px solid var(--border-accent);
}
.nav-item.active .nav-icon { color: var(--accent); }
.nav-item.active::before {
  content: '';
  position: absolute; left: -8px; top: 50%; transform: translateY(-50%);
  width: 3px; height: 60%; background: var(--accent);
  border-radius: 0 2px 2px 0;
}

.nav-icon { font-size: 16px; flex-shrink: 0; width: 20px; text-align: center; }

.nav-badge {
  margin-left: auto;
  background: rgba(255,64,96,0.2); color: var(--danger);
  font-size: 10px; font-weight: 700;
  padding: 1px 6px; border-radius: 99px;
  border: 1px solid rgba(255,64,96,0.3);
  font-family: var(--font-display);
  min-width: 18px; text-align: center;
}

.sidebar-footer {
  margin-top: auto; padding: 12px 8px;
  border-top: 1px solid var(--border);
}

.sidebar-user {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 12px; border-radius: var(--r-md);
  background: var(--bg-card); border: 1px solid var(--border);
}
.sidebar-user-avatar {
  width: 32px; height: 32px; border-radius: 50%;
  background: linear-gradient(135deg, var(--accent), #818cf8);
  display: flex; align-items: center; justify-content: center;
  font-family: var(--font-display); font-weight: 700;
  font-size: 12px; color: var(--bg-base); flex-shrink: 0;
}
.sidebar-user-info { flex: 1; overflow: hidden; }
.sidebar-user-name { font-size: 0.82rem; font-weight: 600; color: var(--text-1); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sidebar-user-role { font-size: 0.7rem; color: var(--text-3); }

.sidebar-logout {
  background: none; border: none; color: var(--text-3);
  cursor: pointer; font-size: 16px; padding: 4px;
  border-radius: var(--r-sm); transition: color 0.2s;
  display: flex; align-items: center;
}
.sidebar-logout:hover { color: var(--danger); }

/* Mobile overlay */
.sidebar-overlay {
  display: none; position: fixed; inset: 0; z-index: 99;
  background: rgba(0,0,0,0.6); backdrop-filter: blur(2px);
}
.sidebar-overlay.show { display: block; }

@media (max-width: 768px) {
  #sidebar { transform: translateX(-100%); width: 240px; }
  #sidebar.open { transform: translateX(0); }
}
</style>
`;

function getNavItems(role) {
  const items = [
    { href: 'anasayfa.html',      icon: '⌂',  label: 'Ana Sayfa',    section: 'Ana Menü' },
    { href: 'dashboard.html',     icon: '◈',  label: 'Dashboard',    section: 'Ana Menü' },
    { href: 'cihaz-listele.html', icon: '⊞',  label: 'Cihazlarım',   section: 'Cihazlar' },
    { href: 'cihaz-ekle.html',    icon: '⊕',  label: 'Cihaz Ekle',   section: 'Cihazlar' },
    { href: 'profil.html',        icon: '◉',  label: 'Profil',       section: 'Hesap'    },
  ];
  if (role === 'admin') {
    items.push({ href: 'admin.html', icon: '⚙', label: 'Admin Panel', section: 'Hesap' });
  }
  return items;
}

export function initSidebar() {
  // Inject CSS
  document.head.insertAdjacentHTML('beforeend', SIDEBAR_CSS);

  const username = localStorage.getItem('username') || 'Kullanıcı';
  const role     = localStorage.getItem('role') || 'user';
  const initial  = username.charAt(0).toUpperCase();
  const page     = location.pathname.split('/').pop() || 'anasayfa.html';

  const navItems = getNavItems(role);
  const sections = [...new Set(navItems.map(i => i.section))];

  const navHTML = sections.map(sec => {
    const links = navItems.filter(i => i.section === sec).map(i => {
      const isActive = i.href === page;
      return `<a href="${i.href}" class="nav-item${isActive ? ' active' : ''}">
        <span class="nav-icon">${i.icon}</span>
        <span>${i.label}</span>
      </a>`;
    }).join('');
    return `<div class="sidebar-section">
      <div class="sidebar-section-label">${sec}</div>
      ${links}
    </div>`;
  }).join('');

  const sidebarHTML = `
    <aside id="sidebar">
      <div class="sidebar-header">
        <div class="sidebar-logo-icon">📡</div>
        <div>
          <div class="sidebar-brand">MAC<span>Track</span></div>
          <div class="sidebar-tagline">IoT Management</div>
        </div>
      </div>
      ${navHTML}
      <div class="sidebar-footer">
        <div class="sidebar-user">
          <div class="sidebar-user-avatar">${initial}</div>
          <div class="sidebar-user-info">
            <div class="sidebar-user-name">${username}</div>
            <div class="sidebar-user-role">${role === 'admin' ? '⚡ Admin' : 'Kullanıcı'}</div>
          </div>
          <button class="sidebar-logout" id="sidebar-logout-btn" title="Çıkış">↪</button>
        </div>
      </div>
    </aside>
    <div class="sidebar-overlay" id="sidebar-overlay"></div>
  `;

  // Insert before #app children or wrap
  const app = document.getElementById('app');
  if (app) {
    app.insertAdjacentHTML('afterbegin', sidebarHTML);
  } else {
    document.body.insertAdjacentHTML('afterbegin', sidebarHTML);
  }

  // Logout
  document.getElementById('sidebar-logout-btn')?.addEventListener('click', async () => {
    if (!confirm('Çıkış yapmak istiyor musunuz?')) return;
    const { logout } = await import('./auth.js');
    logout();
  });

  // Mobile toggle
  document.getElementById('sidebar-overlay')?.addEventListener('click', closeSidebar);
}

export function toggleSidebar() {
  const s = document.getElementById('sidebar');
  const o = document.getElementById('sidebar-overlay');
  const isOpen = s?.classList.contains('open');
  if (isOpen) { closeSidebar(); } else {
    s?.classList.add('open');
    o?.classList.add('show');
  }
}

function closeSidebar() {
  document.getElementById('sidebar')?.classList.remove('open');
  document.getElementById('sidebar-overlay')?.classList.remove('show');
}