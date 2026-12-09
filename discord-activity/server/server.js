import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import fetch from 'node-fetch';
import { WebSocketServer } from 'ws';

dotenv.config({ path: '../.env' });
const app = express();
const port = Number(process.env.PORT || 3001);
const rooms = new Map();
const currentDir = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json());
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});
app.get('/health', (_req, res) => res.json({ ok: true, rooms: rooms.size }));
app.post('/api/token', async (req, res) => {
  if (!process.env.DISCORD_CLIENT_SECRET || !process.env.VITE_DISCORD_CLIENT_ID)
    return res.status(503).json({ error: 'Discord OAuth is not configured' });
  const response = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.VITE_DISCORD_CLIENT_ID,
      client_secret: process.env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code: req.body.code,
    }),
  });
  const payload = await response.json();
  if (!response.ok) return res.status(response.status).json(payload);
  res.send({ access_token: payload.access_token });
});

// Production mode can serve the built Activity and its API/WebSocket from one HTTPS origin.
const clientDist = path.join(currentDir, '../client/dist');
app.use(express.static(clientDist));
app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', (client) => {
  let roomId = null;
  client.on('message', (raw) => {
    let message;
    try {
      message = JSON.parse(raw.toString());
    } catch {
      return;
    }
    if (message.type === 'join') {
      roomId = String(message.room || 'ART-42').slice(0, 8);
      if (!rooms.has(roomId)) rooms.set(roomId, new Set());
      rooms.get(roomId).add(client);
      client.send(
        JSON.stringify({
          type: 'joined',
          room: roomId,
          players: rooms.get(roomId).size,
        })
      );
      return;
    }
    const peers = roomId ? rooms.get(roomId) : null;
    if (!peers) return;
    for (const peer of peers)
      if (peer !== client && peer.readyState === 1)
        peer.send(JSON.stringify(message));
  });
  client.on('close', () => {
    if (roomId && rooms.has(roomId)) {
      const peers = rooms.get(roomId);
      peers.delete(client);
      if (!peers.size) rooms.delete(roomId);
    }
  });
});
server.listen(port, () =>
  console.log(`Doodle Duel server listening at http://localhost:${port}`)
);
