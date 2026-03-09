const mqtt = require('./node_modules/mqtt');
const client = mqtt.connect('mqtt://localhost:1883');
client.on('connect', () => {
  client.publish('gateways/gw-01/mac', JSON.stringify({mac:'11:22:33:44:55:66',status:'aktif'}));
  console.log('Gonderildi!');
  setTimeout(() => client.end(), 500);
});