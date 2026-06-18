#!/bin/bash
# このファイルをダブルクリックするとサーバーが起動します

cd "$(dirname "$0")"

NODE="/Users/maedanaoya/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  不動産AI分析 サーバー起動中..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 既存のプロセスを停止
lsof -ti :3001 | xargs kill -9 2>/dev/null
lsof -ti :5173 | xargs kill -9 2>/dev/null

# Viteのパスを動的に探す
VITE=$(find ./node_modules -name "vite.js" -path "*/bin/vite.js" 2>/dev/null | head -1)

if [ -z "$VITE" ]; then
  echo "❌ Viteが見つかりません。依存パッケージをインストールしてください。"
  read -p "Enterキーで閉じる"
  exit 1
fi

# バックエンドサーバーをバックグラウンドで起動
echo "▶ バックエンドサーバー起動中 (ポート3001)..."
"$NODE" server/index.mjs &
SERVER_PID=$!

sleep 1

# フロントエンドを起動
echo "▶ フロントエンド起動中 (ポート5173)..."
echo ""
echo "  ブラウザで開く → http://localhost:5173"
echo "  終了するにはこのウィンドウを閉じてください"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# 終了時に両方のプロセスを止める
trap "kill $SERVER_PID 2>/dev/null; exit" INT TERM EXIT

"$NODE" "$VITE" --open
