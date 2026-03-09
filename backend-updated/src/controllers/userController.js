import bcrypt from 'bcrypt';
import pool from '../db.js';

// GET /api/users/me
export async function getMe(req, res) {
  try {
    const q = await pool.query(
      'SELECT id, email, name, role, created_at FROM users WHERE id=$1',
      [req.user.id]
    );
    if (!q.rows[0]) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    res.json(q.rows[0]);
  } catch (e) {
    console.error('[users/me]', e);
    res.status(500).json({ error: 'Sunucu hatası' });
  }
}

// PATCH /api/users/me  — { name, email, phone }
export async function updateMe(req, res) {
  try {
    const { name, email, phone } = req.body || {};
    if (!name && !email && !phone)
      return res.status(400).json({ error: 'Güncellenecek alan yok' });

    const fields = [];
    const vals   = [];
    let idx = 1;

    if (name)  { fields.push(`name=$${idx++}`);  vals.push(name.trim()); }
    if (email) { fields.push(`email=$${idx++}`); vals.push(email.trim().toLowerCase()); }
    if (phone) { fields.push(`phone=$${idx++}`); vals.push(phone.trim()); }

    vals.push(req.user.id);
    const q = await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id=$${idx}
       RETURNING id, email, name, role, created_at`,
      vals
    );
    res.json(q.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Email zaten kullanımda' });
    console.error('[users/update]', e);
    res.status(500).json({ error: 'Sunucu hatası' });
  }
}

// POST /api/users/change-password  — { currentPassword, newPassword }
export async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword)
      return res.status(400).json({ error: 'currentPassword ve newPassword gerekli' });
    if (String(newPassword).length < 6)
      return res.status(400).json({ error: 'Yeni şifre en az 6 karakter olmalı' });

    const q = await pool.query('SELECT password_hash FROM users WHERE id=$1', [req.user.id]);
    if (!q.rows[0]) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });

    const ok = await bcrypt.compare(String(currentPassword), q.rows[0].password_hash);
    if (!ok) return res.status(401).json({ error: 'Mevcut şifre hatalı' });

    const hashed = await bcrypt.hash(String(newPassword), 10);
    await pool.query('UPDATE users SET password_hash=$1 WHERE id=$2', [hashed, req.user.id]);

    res.json({ message: 'Şifre başarıyla güncellendi' });
  } catch (e) {
    console.error('[users/change-password]', e);
    res.status(500).json({ error: 'Sunucu hatası' });
  }
}