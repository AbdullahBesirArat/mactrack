import pool from '../db.js';

// GET /api/devices  →  { items: [...] }
export async function listDevices(req, res) {
  try {
    const q = await pool.query(`
      SELECT d.id, d.gateway_id, d.mac, d.status, d.created_at, d.user_id, g.last_seen
      FROM devices d
      LEFT JOIN gateways g ON d.gateway_id = g.gateway_id
      ORDER BY d.created_at DESC
    `);
    res.json({ items: q.rows });
  } catch (e) {
    console.error('[devices/list]', e);
    res.status(500).json({ error: 'DB error' });
  }
}

// POST /api/devices
export async function createDevice(req, res) {
  try {
    const { mac, gateway_id = null, status = 'aktif' } = req.body || {};
    if (!mac) return res.status(400).json({ error: 'mac gerekli' });

    await pool.query(
      `INSERT INTO devices (gateway_id, mac, status, user_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (mac)
       DO UPDATE SET gateway_id = EXCLUDED.gateway_id,
                     status     = EXCLUDED.status,
                     user_id    = EXCLUDED.user_id,
                     created_at = NOW()`,
      [gateway_id, String(mac).trim().toUpperCase(), status, req.user?.id || null]
    );
    res.json({ ok: true });
  } catch (e) {
    console.error('[devices/create]', e);
    res.status(500).json({ error: 'DB error' });
  }
}

// DELETE /api/devices/:id
export async function deleteDevice(req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return res.status(400).json({ error: 'id gerekli' });

    const isAdmin = req.user?.role === 'admin';
    const q = await pool.query(
      `DELETE FROM devices WHERE id=$1 ${isAdmin ? '' : 'AND user_id=$2'} RETURNING id`,
      isAdmin ? [id] : [id, req.user.id]
    );
    if (q.rows.length === 0)
      return res.status(404).json({ error: 'Cihaz bulunamadı veya yetkiniz yok' });

    res.json({ ok: true });
  } catch (e) {
    console.error('[devices/delete]', e);
    res.status(500).json({ error: 'DB error' });
  }
}

// GET /api/devices/export.csv
export async function exportCSV(req, res) {
  try {
    const q = await pool.query(`
      SELECT d.id, d.gateway_id, d.mac, d.status,
             TO_CHAR(d.created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at,
             TO_CHAR(g.last_seen,  'YYYY-MM-DD HH24:MI:SS') AS last_seen
      FROM devices d
      LEFT JOIN gateways g ON d.gateway_id = g.gateway_id
      ORDER BY d.created_at DESC
    `);

    const header = 'id,gateway_id,mac,status,created_at,last_seen\n';
    const rows = q.rows.map(r =>
      [r.id, r.gateway_id ?? '', r.mac, r.status, r.created_at, r.last_seen ?? ''].join(',')
    ).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="devices.csv"');
    res.send(header + rows);
  } catch (e) {
    console.error('[devices/csv]', e);
    res.status(500).json({ error: 'CSV oluşturulamadı' });
  }
}