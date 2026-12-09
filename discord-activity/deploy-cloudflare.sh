#!/usr/bin/env bash
set -euo pipefail

activity_dir="$(cd "$(dirname "$0")" && pwd)"
cd "$activity_dir/.."

if [[ ! -f "$activity_dir/.env" ]]; then
  echo "Missing discord-activity/.env" >&2
  exit 1
fi
set -a
. "$activity_dir/.env"
set +a
: "${VITE_DISCORD_CLIENT_ID:?VITE_DISCORD_CLIENT_ID is required}"
: "${DISCORD_CLIENT_SECRET:?DISCORD_CLIENT_SECRET is required}"

node - <<'NODE'
const fs = require('fs');
const path = 'discord-activity/wrangler.toml';
const clientId = process.env.VITE_DISCORD_CLIENT_ID;
let text = fs.readFileSync(path, 'utf8');
text = text.replace(/DISCORD_CLIENT_ID = ".*"/, `DISCORD_CLIENT_ID = "${clientId.replaceAll('"', '\\"')}"`);
fs.writeFileSync(path, text);
NODE

pnpm --dir discord-activity/client build
printf '%s' "$DISCORD_CLIENT_SECRET" | npx wrangler secret put DISCORD_CLIENT_SECRET --config discord-activity/wrangler.toml
npx wrangler deploy --config discord-activity/wrangler.toml
