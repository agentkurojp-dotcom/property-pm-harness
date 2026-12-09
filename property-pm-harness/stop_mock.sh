#!/usr/bin/env bash
# stop_mock.sh - UIプロトタイプ用ローカルHTTPサーバー停止スクリプト

set -euo pipefail

PORT=8081
PID_FILE="/tmp/property-pm-harness-mock.pid"
LOG_FILE="/tmp/property-pm-harness-mock.log"

echo "🛑 UIプロトタイプHTTPサーバー停止..."

# PIDファイルから停止
if [ -f "$PID_FILE" ]; then
  PID=$(cat "$PID_FILE" 2>/dev/null || true)
  if [ -n "$PID" ] && kill -0 "$PID" 2>/dev/null; then
    echo "📛 プロセス停止中 (PID: $PID)..."
    kill "$PID" 2>/dev/null || true
    sleep 2
    if kill -0 "$PID" 2>/dev/null; then
      kill -9 "$PID" 2>/dev/null || true
      echo "   強制終了しました"
    else
      echo "   正常に停止しました"
    fi
  else
    echo "   実行中のプロセスが見つかりません (PID: $PID)"
  fi
  rm -f "$PID_FILE"
else
  echo "   PIDファイルがありません"
fi

# ポート占有プロセスも念のため解放
pkill -f "python3 -m http.server $PORT" 2>/dev/null || true

echo "✅ 停止完了"