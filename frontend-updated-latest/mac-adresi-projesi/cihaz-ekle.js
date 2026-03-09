document.addEventListener('DOMContentLoaded', () => {
  // Giriş kontrolü
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'login-register.html';
    return;
  }

  // API base — api-config.js veya fallback
  const API = (window.API_BASE || localStorage.getItem('API_BASE') || 'http://localhost:3000').replace(/\/$/, '');

  // Tema
  if (localStorage.getItem('theme') === 'dark') {
    document.body.classList.add('dark-mode');
  }

  // Mobil menü
  document.getElementById('mobile-menu')?.addEventListener('click', () => {
    document.querySelector('.navbar-menu')?.classList.toggle('active');
  });

  // Çıkış
  document.getElementById('logout-link')?.addEventListener('click', e => {
    e.preventDefault();
    if (confirm('Çıkış yapmak istiyor musunuz?')) {
      localStorage.clear();
      window.location.href = 'login-register.html';
    }
  });

  // MQTT (WebSocket) bağlantısı — backend ile aynı topic: gateways/+/mac
  const macInput = document.getElementById('mac-address');
  const message  = document.getElementById('message');

  try {
    const mqttWsUrl = (window.MQTT_WS_URL || 'ws://localhost:9001');
    const mqttClient = mqtt.connect(mqttWsUrl);

    mqttClient.on('connect', () => {
      console.log('✅ MQTT WebSocket bağlandı');
      // Backend ile aynı topic'i dinle
      mqttClient.subscribe('gateways/+/mac', err => {
        if (err) console.error('❌ Subscribe hatası:', err);
        else     console.log('📡 Topic dinleniyor: gateways/+/mac');
      });
    });

    mqttClient.on('message', (_topic, payload) => {
      try {
        // Payload: { mac: "AA:BB:CC:DD:EE:FF", status: "aktif" }
        const data = JSON.parse(payload.toString());
        const mac  = String(data?.mac || '').trim();
        const macRegex = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;

        if (macRegex.test(mac)) {
          macInput.value = mac.toUpperCase();
          message.style.color = '#22c55e';
          message.textContent = '✅ MQTT ile MAC adresi başarıyla alındı!';
        } else {
          message.style.color = '#dc2626';
          message.textContent = '⚠️ Geçersiz MAC adresi formatı alındı!';
        }
      } catch {
        // JSON değilse düz MAC dene (geriye dönük uyumluluk)
        const mac = payload.toString().trim();
        const macRegex = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;
        if (macRegex.test(mac)) {
          macInput.value = mac.toUpperCase();
          message.style.color = '#22c55e';
          message.textContent = '✅ MAC adresi alındı!';
        }
      }
    });

    mqttClient.on('error', err => {
      console.error('MQTT Hatası:', err);
      message.style.color = '#dc2626';
      message.textContent = '❌ MQTT bağlantı hatası! (Mosquitto çalışıyor mu?)';
    });

  } catch (e) {
    console.error('MQTT başlatılamadı:', e);
  }

  // Form gönderimi — port 3000 (düzeltildi, 5000 değil)
  document.getElementById('add-device-form')?.addEventListener('submit', async e => {
    e.preventDefault();

    const name = document.getElementById('device-name').value.trim();
    const mac  = macInput.value.trim();
    const macRegex = /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/;

    if (name.length < 2) {
      message.style.color = '#dc2626';
      message.textContent = '⚠️ Cihaz adı çok kısa!';
      return;
    }
    if (!macRegex.test(mac)) {
      message.style.color = '#dc2626';
      message.textContent = '⚠️ Geçerli bir MAC adresi alınamadı!';
      return;
    }

    try {
      const res = await fetch(`${API}/api/devices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ mac, gateway_id: name, status: 'aktif' })
      });

      const data = await res.json().catch(() => ({}));
      message.style.color = res.ok ? '#22c55e' : '#dc2626';
      message.textContent = res.ok
        ? '✅ Cihaz başarıyla eklendi!'
        : (data.error || '❌ Ekleme başarısız');

      if (res.ok) {
        document.getElementById('add-device-form').reset();
      }
    } catch (err) {
      message.style.color = '#dc2626';
      message.textContent = '❌ Sunucuya bağlanılamadı!';
      console.error(err);
    }
  });
});