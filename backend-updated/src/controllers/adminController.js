import pool from '../db.js';

// GET /api/admin/users
export async function listUsers(req, res) {
  try {
    const q = await pool.query(
      'SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(q.rows);
  } catch (e) {
    console.error('[admin/users]', e);
    res.status(500).json({ error: 'DB error' });
  }
}

// GET /api/admin/devices — tüm cihazlar (tüm kullanıcıların)
export async function listAllDevices(req, res) {
  try {
    const q = await pool.query(`
      SELECT d.id, d.gateway_id, d.mac, d.status, d.created_at, d.user_id,
             g.last_seen,
             u.name AS user_name, u.email AS user_email
      FROM devices d
      LEFT JOIN gateways g ON d.gateway_id = g.gateway_id
      LEFT JOIN users    u ON d.user_id    = u.id
      ORDER BY d.created_at DESC
    `);
    res.json({ items: q.rows });
  } catch (e) {
    console.error('[admin/devices]', e);
    res.status(500).json({ error: 'DB error' });
  }
}

// DELETE /api/admin/users/:id
export async function deleteUser(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: 'id gerekli' });

    // Admin kendisini silemez
    if (id === req.user.id) return res.status(400).json({ error: 'Kendinizi silemezsiniz' });

    const q = await pool.query('DELETE FROM users WHERE id=$1 RETURNING id', [id]);
    if (!q.rows[0]) return res.status(404).json({ error: 'Kullanıcı bulunamadı' });

    res.json({ ok: true });
  } catch (e) {
    console.error('[admin/deleteUser]', e);
    res.status(500).json({ error: 'DB error' });
  }
}