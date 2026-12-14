#!/usr/bin/env bash
# start_mock.sh - UIプロトタイプ用ローカルHTTPサーバー起動スクリプト
# Property Management Harness - Orcaブラウザ活用のための正式手順

set -euo pipefail

PORT=8081
PID_FILE="/tmp/property-pm-harness-mock.pid"
LOG_FILE="/tmp/property-pm-harness-mock.log"
DROPS_DIR="/home/kireek/orca/workspaces/kireek/anhinga/.orca/drops"
PROTO_HTML="proto_v2.html"
ASCII_PROTO="proto.html"

echo "🔍 UIプロトタイプHTTPサーバー起動..."

# 既存プロセスの殺却
if [ -f "$PID_FILE" ]; then
  OLD_PID=$(cat "$PID_FILE" 2>/dev/null || true)
  if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" 2>/dev/null; then
    echo "📛 既存プロセスを停止中 (PID: $OLD_PID)..."
    kill "$OLD_PID" 2>/dev/null || true
    sleep 2
    kill -9 "$OLD_PID" 2>/dev/null || true
  fi
  rm -f "$PID_FILE"
fi

# ポート解放（残存プロセスがあれば殺却）
pkill -f "python3 -m http.server $PORT" 2>/dev/null || true
sleep 1

# ASCII名のプロトタイプHTMLを作成（日本語ファイル名対策）
if [ ! -f "$DROPS_DIR/$ASCII_PROTO" ]; then
  echo "📋 ASCII名コピー: $ASCII_PROTO"
  cp "$DROPS_DIR/$PROTO_HTML" "$DROPS_DIR/$ASCII_PROTO"
fi

# HTTPサーバー起動（バックグラウンド）
cd "$DROPS_DIR"
nohup python3 -m http.server "$PORT" > "$LOG_FILE" 2>&1 &
SERVER_PID=$!
echo $SERVER_PID > "$PID_FILE"

# 起動確認（最大10秒リトライ）
echo "⏳ サーバー起動待ち..."
for i in $(seq 1 10); do
  if curl -s -o /dev/null -w "%{http_code}" "http://localhost:$PORT/$ASCII_PROTO" 2>/dev/null | grep -q "200"; then
    echo "✅ サーバー起動完了: http://localhost:$PORT/$ASCII_PROTO"
    echo "   PID: $SERVER_PID | ログ: $LOG_FILE"
    echo ""
    echo "🌐 Orcaブラウザで開くコマンド:"
    echo "   orca tab create --url http://localhost:$PORT/$ASCII_PROTO"
    exit 0
  fi
  sleep 1
done

echo "❌ サーバー起動に失敗しました。ログを確認してください:"
cat "$LOG_FILE"
exit 1