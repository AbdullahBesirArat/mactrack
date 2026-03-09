import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mqtt from 'mqtt';
import pool from './db.js';
import authRoutes   from './routes/authRoutes.js';
import deviceRoutes from './routes/deviceRoutes.js';
import userRoutes   from './routes/userRoutes.js';
import adminRoutes  from './routes/adminRoutes.js';

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGINS?.split(',') || '*', credentials: true }));
app.use(express.json());

const PORT       = process.env.PORT       || 3000;
const MQTT_URL   = process.env.MQTT_URL   || 'mqtt://localhost:1883';
const MQTT_TOPIC = process.env.MQTT_TOPIC || 'gateways/+/mac';

async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            SERIAL PRIMARY KEY,
      email         VARCHAR(255) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name          VARCHAR(255),
      phone         VARCHAR(32),
      role          VARCHAR(32) DEFAULT 'user',
      created_at    TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS gateways (
      id         SERIAL PRIMARY KEY,
      gateway_id VARCHAR(64) UNIQUE,
      last_seen  TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS devices (
      id         SERIAL PRIMARY KEY,
      user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
      gateway_id VARCHAR(64),
      mac        VARCHAR(20) UNIQUE NOT NULL,
      status     VARCHAR(20) DEFAULT 'aktif',
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS device_data (
      id          BIGSERIAL PRIMARY KEY,
      device_id   INTEGER NOT NULL REFERENCES devices(id) ON DELETE CASCADE,
      payload     JSONB NOT NULL,
      received_at TIMESTAMP DEFAULT NOW()
    );
  `);
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(32);`);
  await pool.query(`CREATE INDEX IF NOT EXISTS idx_device_data_device ON device_data(device_id);`);
  console.log('[DB] Schema hazır');
}

const mqttClient = mqtt.connect(MQTT_URL);
mqttClient.on('connect', () => {
  console.log('[MQTT] Bağlandı:', MQTT_URL);
  mqttClient.subscribe(MQTT_TOPIC, err => {
    if (err) console.error('[MQTT] Subscribe hatası:', err);
    else     console.log('[MQTT] Topic:', MQTT_TOPIC);
  });
});
mqttClient.on('message', async (topic, message) => {
  try {
    const data   = JSON.parse(message.toString());
    const parts  = topic.split('/');
    const gwId   = parts.length >= 3 ? parts[1] : null;
    const mac    = String(data?.mac || '').trim().toUpperCase();
    const status = data?.status || 'aktif';
    if (!mac) return;

    await pool.query(
      `INSERT INTO gateways (gateway_id, last_seen) VALUES ($1, NOW())
       ON CONFLICT (gateway_id) DO UPDATE SET last_seen = NOW()`, [gwId]
    );
    const res = await pool.query(
      `INSERT INTO devices (gateway_id, mac, status)
       VALUES ($1, $2, $3)
       ON CONFLICT (mac) DO UPDATE SET gateway_id=EXCLUDED.gateway_id, status=EXCLUDED.status, created_at=NOW()
       RETURNING id`,
      [gwId, mac, status]
    );
    // Save payload to device_data if numeric fields exist
    const deviceId = res.rows[0]?.id;
    if (deviceId && typeof data === 'object') {
      await pool.query(
        'INSERT INTO device_data (device_id, payload) VALUES ($1, $2)',
        [deviceId, JSON.stringify(data)]
      );
    }
    console.log('[MQTT] Kaydedildi:', { gwId, mac, status });
  } catch (e) {
    console.error('[MQTT] Mesaj hatası:', e.message);
  }
});
mqttClient.on('error',     e => console.error('[MQTT] Hata:', e.message));
mqttClient.on('reconnect', () => console.log('[MQTT] Yeniden bağlanılıyor...'));

app.get('/health', (_req, res) => res.json({ ok: true, ts: new Date() }));
app.use('/api/auth',    authRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/users',   userRoutes);
app.use('/api/admin',   adminRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Endpoint bulunamadı' }));
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err);
  res.status(500).json({ error: 'Beklenmeyen sunucu hatası' });
});

ensureSchema().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 API → http://localhost:${PORT}`);
    console.log('  /api/auth | /api/devices | /api/users | /api/admin\n');
  });
});