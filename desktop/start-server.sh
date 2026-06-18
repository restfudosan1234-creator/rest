#!/bin/bash
NODE="/Users/maedanaoya/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"
VITE_JS="/Users/maedanaoya/クロウドコード/realestate-ai-app/node_modules/.pnpm/vite@8.0.16_@types+node@24.13.2_jiti@2.7.0/node_modules/vite/bin/vite.js"
APP_DIR="/Users/maedanaoya/クロウドコード/realestate-ai-app"
PORT=5173

# すでに起動中か確認
if /usr/bin/curl -s --max-time 1 "http://127.0.0.1:$PORT" > /dev/null 2>&1; then
  echo "already_running"
  exit 0
fi

# 既存プロセスを停止
lsof -ti:$PORT | xargs kill -9 2>/dev/null
sleep 0.3

# サーバー起動
cd "$APP_DIR"
nohup "$NODE" "$VITE_JS" preview --port $PORT --host 127.0.0.1 > /tmp/realestate-ai.log 2>&1 &
disown

# 最大12秒待つ
for i in $(seq 1 24); do
  sleep 0.5
  if /usr/bin/curl -s --max-time 1 "http://127.0.0.1:$PORT" > /dev/null 2>&1; then
    echo "started"
    exit 0
  fi
done

echo "timeout"
exit 1
