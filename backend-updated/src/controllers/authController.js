import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../db.js';
import { isEmail } from '../utils/validators.js';

function sign(user) {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES || '7d'
  });
}

export async function register(req, res) {
  try {
    const { email, password, name } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email ve password gerekli' });
    if (!isEmail(email)) return res.status(400).json({ error: 'email formatı hatalı' });
    const hashed = await bcrypt.hash(String(password), 10);
    const q = await pool.query(
      `INSERT INTO users (email, password_hash, name, role)
       VALUES ($1, $2, $3, 'user')
       ON CONFLICT (email) DO NOTHING
       RETURNING id, email, name, role`,
      [email.trim().toLowerCase(), hashed, name || null]
    );
    if (q.rows.length === 0) return res.status(409).json({ error: 'Email kayıtlı' });
    const user = q.rows[0];
    const token = sign(user);
    res.json({ token, user });
  } catch (e) {
    res.status(500).json({ error: 'Sunucu hatası' });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return res.status(400).json({ error: 'email ve password gerekli' });
    const q = await pool.query(`SELECT id, email, name, role, password_hash FROM users WHERE email=$1`, [email.trim().toLowerCase()]);
    if (q.rows.length === 0) return res.status(401).json({ error: 'Geçersiz bilgiler' });
    const user = q.rows[0];
    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Geçersiz bilgiler' });
    const token = sign(user);
    delete user.password_hash;
    res.json({ token, user });
  } catch (e) {
    res.status(500).json({ error: 'Sunucu hatası' });
  }
}

export async function me(req, res) {
  try {
    const q = await pool.query(`SELECT id, email, name, role FROM users WHERE id=$1`, [req.user.id]);
    if (q.rows.length === 0) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    res.json(q.rows[0]);
  } catch (e) {
    res.status(500).json({ error: 'Sunucu hatası' });
  }
}