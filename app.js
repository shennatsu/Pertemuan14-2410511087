const express = require('express');
const mqtt = require('mqtt');
const app = express();

// In-memory store (produksi: gunakan database)
const deviceData = {};

// MQTT Bridge
const mqttClient = mqtt.connect('mqtt://broker.hivemq.com:1883');
mqttClient.on('connect', () => {
 mqttClient.subscribe('iot/sensors/#');
 console.log('MQTT Bridge aktif');
});

mqttClient.on('message', (topic, message) => {
    const raw = message.toString();

    if (!raw.startsWith('{')) return;


 try {
 const data = JSON.parse(message.toString());
 deviceData[data.device_id] = {
 ...data, receivedAt: new Date().toISOString()
 };
 } catch (e) { console.error('Parse error:', e); }
});

// REST Endpoints
app.get('/api/devices', (req, res) => {
 res.json({ devices: Object.keys(deviceData), count:
Object.keys(deviceData).length });
});

app.get('/api/devices/:id/data', (req, res) => {
 const data = deviceData[req.params.id];
 if (!data) return res.status(404).json({ error: 'Device not found' });
 res.json(data);
});

app.post('/api/devices/:id/command', (req, res) => {
 const { command, value } = req.body;
 const topic = `iot/commands/${req.params.id}`;
 mqttClient.publish(topic, JSON.stringify({ command, value }));
 res.json({ status: 'sent', topic });
});
app.listen(4087, () => console.log('IoT Service running on port 4087'));