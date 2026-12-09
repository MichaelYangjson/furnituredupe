export class Room {
  constructor(state) {
    this.state = state;
    this.sessions = new Set();
  }

  async fetch(request) {
    if (request.headers.get('Upgrade') !== 'websocket')
      return new Response('Expected websocket', { status: 426 });
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    this.sessions.add(server);
    server.addEventListener('message', (event) => {
      for (const peer of this.sessions) {
        if (peer !== server && peer.readyState === WebSocket.OPEN)
          peer.send(event.data);
      }
    });
    const remove = () => this.sessions.delete(server);
    server.addEventListener('close', remove);
    server.addEventListener('error', remove);
    return new Response(null, { status: 101, webSocket: client });
  }
}

async function exchangeDiscordCode(request, env) {
  if (!env.DISCORD_CLIENT_SECRET || !env.DISCORD_CLIENT_ID)
    return Response.json(
      { error: 'Discord OAuth is not configured' },
      { status: 503 }
    );
  const body = await request.json();
  const response = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: env.DISCORD_CLIENT_ID,
      client_secret: env.DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code: body.code,
    }),
  });
  const payload = await response.json();
  return Response.json(payload, {
    status: response.ok ? 200 : response.status,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/token' && request.method === 'POST')
      return exchangeDiscordCode(request, env);
    if (url.pathname === '/health')
      return Response.json({ ok: true, service: 'doodle-duel-activity' });
    if (
      url.pathname === '/ws' &&
      request.headers.get('Upgrade') === 'websocket'
    ) {
      const room =
        (url.searchParams.get('room') || 'ART-42')
          .replace(/[^a-zA-Z0-9_-]/g, '')
          .slice(0, 8) || 'ART-42';
      const id = env.ROOMS.idFromName(room);
      return env.ROOMS.get(id).fetch(request);
    }
    return env.ASSETS.fetch(request);
  },
};
