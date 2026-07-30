#!/usr/bin/env bash
# CoWeb setup for macOS and Linux
# - Enables browser access to a local Ollama server (CORS)
# - Launches CoWeb in your default browser
#
# Usage:  bash scripts/setup.sh

set -euo pipefail

echo ""
echo "  CoWeb setup (macOS/Linux)"
echo "  -------------------------"

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OS="$(uname -s)"

# 1. Persist OLLAMA_ORIGINS=* so the browser can reach Ollama.
persist_env() {
  local line='export OLLAMA_ORIGINS=*'
  for rc in "$HOME/.zshrc" "$HOME/.bashrc" "$HOME/.profile"; do
    if [ -f "$rc" ] && ! grep -q 'OLLAMA_ORIGINS' "$rc"; then
      echo "$line" >> "$rc"
      echo "  [ok] Added OLLAMA_ORIGINS=* to $(basename "$rc")"
    fi
  done
}

if [ "$OS" = "Darwin" ]; then
  # macOS: launchctl makes it available to GUI-launched Ollama.app.
  launchctl setenv OLLAMA_ORIGINS "*" || true
  echo "  [ok] launchctl setenv OLLAMA_ORIGINS=*"
  persist_env
  echo "  [i] Restart the Ollama app for CORS to apply."
else
  # Linux: if Ollama runs under systemd, add a drop-in; otherwise shell rc.
  if command -v systemctl >/dev/null 2>&1 && systemctl status ollama >/dev/null 2>&1; then
    sudo mkdir -p /etc/systemd/system/ollama.service.d
    printf '[Service]\nEnvironment="OLLAMA_ORIGINS=*"\n' | sudo tee /etc/systemd/system/ollama.service.d/override.conf >/dev/null
    sudo systemctl daemon-reload
    sudo systemctl restart ollama
    echo "  [ok] systemd override set and Ollama restarted."
  else
    persist_env
    echo "  [i] Restart your terminal and Ollama for CORS to apply."
  fi
fi

# 2. Launch CoWeb.
open_url() {
  if [ "$OS" = "Darwin" ]; then open "$1"; else xdg-open "$1" >/dev/null 2>&1 || true; fi
}

if command -v node >/dev/null 2>&1; then
  echo "  [i] Starting local server (WebContainers-ready) at http://localhost:4321/"
  ( cd "$ROOT" && node server.mjs ) &
else
  echo "  [i] Node not found. Opening index.html directly."
  open_url "file://$ROOT/index.html"
fi
echo ""
