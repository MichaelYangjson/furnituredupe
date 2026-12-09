# Doodle Duel · Discord Activity

一个基于 Discord 官方 Activity Starter 改造的画画猜词小游戏原型。它使用 Vite、Node.js、Express、WebSocket 和 `@discord/embedded-app-sdk`，适合在 Discord 语音频道中启动。

## 本地运行

```bash
cp .env.example .env
# 填入 VITE_DISCORD_CLIENT_ID。仅在 Discord 内运行 SDK 时需要
pnpm --dir client install
pnpm --dir server install
pnpm --dir client build
pnpm --dir server start
# 开发时另开终端运行 pnpm --dir client dev --host 0.0.0.0
```

生产预览访问 `http://localhost:3001`，它会由服务端提供 `client/dist`。开发预览访问 `http://localhost:5173`，多人同步服务运行在 `http://localhost:3001`。

## Discord Activity 配置

1. 在 Discord Developer Portal 创建 Application，复制 OAuth2 Client ID 和 Client Secret。
2. 在 Activities Settings 开启 Activities，并配置 URL Mapping。开发阶段可用 Cloudflare Tunnel 或 cloudflared 把 Vite 端口暴露为 HTTPS。
3. Root Mapping 指向客户端 HTTPS 地址。`/api` 和 `/ws` 需要通过同一域名反向代理到服务器。开发环境的 Vite proxy 已配置这两个路径。
4. 配置 `VITE_DISCORD_CLIENT_ID` 和 `DISCORD_CLIENT_SECRET`，先运行 `pnpm --dir client build`，再部署 `server`。同一个 HTTPS 域名会同时提供页面、`/api/token` 和 `/ws`。
5. 在 Discord 的 Activity URL 中使用服务端根地址，重新启动 Activity 进行测试。

官方模板和发布步骤见 Discord 的 [Building an Activity](https://discord.com/developers/docs/activities/building-an-activity) 文档。

## 验证

```bash
pnpm --dir client build
node --check ../discord-activity/server/server.js
curl http://localhost:3001/health
```

`/api/token` 会在 Activity 内完成 OAuth code exchange，再调用 SDK 的 `authenticate`。浏览器直接打开时会保留预览模式。

## 单服务部署

`Dockerfile` 会先构建客户端，再由 Express 同时提供 Activity 页面、OAuth 接口和 WebSocket。

```bash
docker build -t doodle-duel discord-activity
docker run --env-file discord-activity/.env -p 3001:3001 doodle-duel
```

## Cloudflare 部署

Wrangler 已确认当前 Cloudflare 账号具备 Workers、Pages 和 Secrets 权限。把凭据写进 `discord-activity/.env` 后执行：

```bash
./discord-activity/deploy-cloudflare.sh
```

脚本会构建客户端、写入 `DISCORD_CLIENT_SECRET` Secret，并部署 Worker 与 Durable Object。部署前请确认 Discord Developer Portal 的 Activity URL Mapping 使用最终的 `workers.dev` 地址。
