import { DiscordSDK } from '@discord/embedded-app-sdk';

import './style.css';

const clientId = import.meta.env.VITE_DISCORD_CLIENT_ID || '';
const serverUrl = import.meta.env.VITE_GAME_SERVER_URL || '';
const sdk = clientId ? new DiscordSDK(clientId) : null;

const state = {
  connected: false,
  room: 'ART-42',
  name: '你',
  round: 1,
  score: 120,
  drawing: false,
  prompt: '樱花屋顶',
  started: false,
  strokes: [],
  guesses: [
    { name: 'Mika', text: '是一个建筑吗？', correct: false },
    { name: '你', text: '我猜是樱花屋顶！', correct: true },
  ],
};

const prompts = [
  '樱花屋顶',
  '太空猫',
  '火山披萨',
  '海边城堡',
  '会飞的鲸鱼',
  '机器人园丁',
];
const colors = ['#ef476f', '#118ab2', '#06d6a0', '#ffd166', '#f8f9fa'];
let activeColor = colors[0];
let socket;

const app = document.querySelector('#app');
app.innerHTML = `
  <main class="shell">
    <header class="topbar">
      <div class="brand"><span class="brand-mark">✦</span><div><strong>DOODLE DUEL</strong><small>Discord Activity</small></div></div>
      <div class="connection"><span class="dot" id="connection-dot"></span><span id="connection-label">浏览器预览模式</span></div>
      <button class="ghost" id="invite-button">邀请朋友</button>
    </header>
    <section class="lobby" id="lobby">
      <div class="eyebrow">DRAW · GUESS · LAUGH</div>
      <h1>把你的脑洞画出来。</h1>
      <p>一款为 Discord 语音房间设计的轻量画画猜词游戏。</p>
      <div class="lobby-actions"><input id="name-input" value="你" maxlength="16" aria-label="昵称"/><input id="room-input" value="ART-42" maxlength="8" aria-label="房间号"/><button class="primary" id="join-button">进入房间</button></div>
      <div class="microcopy">无需注册 · 2–12 人 · 支持移动端</div>
    </section>
    <section class="game" id="game" hidden>
      <div class="game-head"><div><span class="pill" id="round-label">第 1 局</span><span class="muted">轮到 <b id="drawer-label">Mika</b> 作画</span></div><div class="timer" id="timer">01:00</div><div class="room-code">房间 <b id="room-label">ART-42</b><button class="copy" id="copy-room">复制</button></div></div>
      <div class="game-grid">
        <aside class="players"><div class="panel-title">玩家 <span id="player-count">4</span></div><div id="players-list"></div><div class="rule"></div><div class="round-tip">猜中得分<br/><strong>速度越快，分数越高</strong></div></aside>
        <section class="board-wrap"><div class="board-meta"><span class="hint">提示：<b id="hint-label">类别 · 地点</b></span><span class="word-length">▱ ▱ ▱ ▱</span></div><div class="board-card"><canvas id="canvas" width="900" height="560"></canvas><div class="canvas-watermark" id="canvas-watermark">等待作画…</div></div><div class="toolbar"><div class="colors" id="colors"></div><button class="tool active" data-tool="pen">✎ 画笔</button><button class="tool" data-tool="eraser">⌫ 橡皮</button><button class="tool" data-tool="clear">清空</button><button class="start-round" id="start-button">开始新一局</button></div></section>
        <aside class="chat"><div class="panel-title">猜词区 <span class="live">LIVE</span></div><div class="guess-list" id="guess-list"></div><form class="guess-form" id="guess-form"><input id="guess-input" placeholder="输入你的猜测…" autocomplete="off"/><button aria-label="发送">↗</button></form></aside>
      </div>
    </section>
    <footer><span>Prototype v0.1</span><span id="sdk-label">Discord SDK 待连接</span></footer>
  </main>
`;

const $ = (id) => document.getElementById(id);
const canvas = $('canvas');
const ctx = canvas.getContext('2d');
ctx.lineCap = 'round';
ctx.lineJoin = 'round';
ctx.lineWidth = 7;

function renderPlayers() {
  $('players-list').innerHTML = [
    ['Mika', '✦', 840, 'drawer'],
    ['你', '◉', state.score, 'you'],
    ['Luna', '◈', 560, ''],
    ['Kenji', '◇', 430, ''],
  ]
    .map(
      ([name, icon, score, role]) =>
        `<div class="player ${role}"><span class="avatar">${icon}</span><span class="player-name">${name}${role === 'drawer' ? '<i>作画中</i>' : ''}</span><strong>${score}</strong></div>`
    )
    .join('');
}
function normalizeGuess(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return {
    name: typeof value.name === 'string' ? value.name.slice(0, 32) : '玩家',
    text: typeof value.text === 'string' ? value.text.slice(0, 500) : '',
    correct: value.correct === true,
  };
}
function renderGuesses() {
  const list = $('guess-list');
  list.replaceChildren(
    ...state.guesses.map((value) => {
      const guess = normalizeGuess(value);
      const item = document.createElement('div');
      item.className = `guess${guess?.correct ? ' correct' : ''}`;
      const avatar = document.createElement('span');
      avatar.className = 'guess-avatar';
      avatar.textContent = guess?.name.slice(0, 1) ?? '玩';
      const content = document.createElement('div');
      const name = document.createElement('b');
      name.textContent = guess?.name ?? '玩家';
      const text = document.createElement('p');
      text.textContent = guess?.text ?? '';
      content.append(name, text);
      item.append(avatar, content);
      if (guess?.correct) {
        const check = document.createElement('span');
        check.className = 'check';
        check.textContent = '✓';
        item.append(check);
      }
      return item;
    })
  );
  list.scrollTop = list.scrollHeight;
}
function renderColors() {
  $('colors').innerHTML = colors
    .map(
      (c) =>
        `<button class="color ${c === activeColor ? 'selected' : ''}" style="--color:${c}" data-color="${c}" aria-label="选择颜色"></button>`
    )
    .join('');
}
function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  canvas.width = rect.width * ratio;
  canvas.height = rect.height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
}
function point(e) {
  const r = canvas.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
}
function drawLine(a, b, color = activeColor, width = 7) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}
function startDrawing(e) {
  state.drawing = true;
  state.last = point(e);
  e.currentTarget.setPointerCapture(e.pointerId);
}
function moveDrawing(e) {
  if (!state.drawing) return;
  const next = point(e);
  drawLine(state.last, next, activeColor);
  state.last = next;
  state.strokes.push([state.last, next, activeColor]);
  send({ type: 'stroke', from: state.last, to: next, color: activeColor });
}
function endDrawing() {
  state.drawing = false;
}
function send(message) {
  if (socket?.readyState === WebSocket.OPEN)
    socket.send(JSON.stringify({ room: state.room, ...message }));
}
function connectSocket() {
  const base = serverUrl
    ? `${serverUrl.replace(/^http/, 'ws')}/ws`
    : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
  const url = `${base}?room=${encodeURIComponent(state.room)}`;
  socket = new WebSocket(url);
  socket.onopen = () => {
    send({ type: 'join', name: state.name });
    $('connection-label').textContent = '多人房间已连接';
    $('connection-dot').classList.add('online');
  };
  socket.onmessage = (e) => {
    let m;
    try {
      m = JSON.parse(e.data);
    } catch {
      return;
    }
    if (!m || typeof m !== 'object') return;
    if (m.type === 'stroke') drawLine(m.from, m.to, m.color);
    if (m.type === 'guess') {
      const guess = normalizeGuess(m.guess);
      if (guess) {
        state.guesses.push(guess);
        renderGuesses();
      }
    }
  };
  socket.onclose = () => {
    $('connection-label').textContent = '多人服务已断开';
    $('connection-dot').classList.remove('online');
  };
}
async function setupDiscord() {
  if (!sdk) {
    $('sdk-label').textContent = 'Discord SDK 待连接';
    return;
  }
  try {
    await sdk.ready();
    const { code } = await sdk.commands.authorize({
      client_id: clientId,
      response_type: 'code',
      state: crypto.randomUUID(),
      prompt: 'none',
      scope: ['identify'],
    });
    const tokenEndpoint = `${serverUrl || ''}/api/token`;
    const response = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
    if (!response.ok)
      throw new Error(`Token exchange failed: ${response.status}`);
    const { access_token: accessToken } = await response.json();
    await sdk.commands.authenticate({ access_token: accessToken });
    state.connected = true;
    $('connection-label').textContent = 'Discord Activity 已连接';
    $('connection-dot').classList.add('online');
    $('sdk-label').textContent = 'Discord SDK 已认证';
  } catch (error) {
    console.warn('Discord Activity authentication unavailable', error);
    $('sdk-label').textContent = 'Discord SDK 连接失败，使用预览模式';
  }
}
function beginGame() {
  state.name = $('name-input').value.trim() || '你';
  state.room = $('room-input').value.trim().toUpperCase() || 'ART-42';
  $('room-label').textContent = state.room;
  $('lobby').hidden = true;
  $('game').hidden = false;
  $('canvas-watermark').textContent = '轮到 Mika 作画';
  renderPlayers();
  renderGuesses();
  renderColors();
  resizeCanvas();
  connectSocket();
}
function newRound() {
  state.round++;
  state.prompt = prompts[Math.floor(Math.random() * prompts.length)];
  state.guesses = [];
  $('round-label').textContent = `第 ${state.round} 局`;
  $('canvas-watermark').textContent = '轮到你作画';
  $('drawer-label').textContent = state.name;
  ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
  renderGuesses();
  renderPlayers();
}
$('join-button').addEventListener('click', beginGame);
$('start-button').addEventListener('click', newRound);
$('canvas').addEventListener('pointerdown', startDrawing);
$('canvas').addEventListener('pointermove', moveDrawing);
$('canvas').addEventListener('pointerup', endDrawing);
$('canvas').addEventListener('pointercancel', endDrawing);
$('colors').addEventListener('click', (e) => {
  const color = e.target.dataset.color;
  if (color) {
    activeColor = color;
    renderColors();
  }
});
$('copy-room').addEventListener('click', async () => {
  await navigator.clipboard?.writeText(state.room);
  $('copy-room').textContent = '已复制';
  setTimeout(() => ($('copy-room').textContent = '复制'), 1200);
});
$('invite-button').addEventListener('click', () =>
  alert(
    '在 Discord 语音频道中启动 Activity 后，点击“邀请朋友”即可让同频道成员加入。'
  )
);
$('guess-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('guess-input');
  const text = input.value.trim();
  if (!text) return;
  const correct = text.includes(state.prompt.slice(0, 2));
  const guess = { name: state.name, text, correct };
  state.guesses.push(guess);
  renderGuesses();
  input.value = '';
  send({ type: 'guess', guess });
});
window.addEventListener('resize', resizeCanvas);
setupDiscord();
