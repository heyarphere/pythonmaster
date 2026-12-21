#!/usr/bin/env bash
set -euo pipefail
# No repository code runs as root. Drop workflow variables, sudo privileges and external routes.
exec sudo unshare --net -- bash -euc '
  ip link set lo up
  exec setpriv --reuid="$1" --regid="$2" --clear-groups --no-new-privs \
    env -i PATH="$3" HOME="$4" LANG=C.UTF-8 CI=true TEST_TARGET=cloudflare \
    PYODIDE_DIR="$5/pyodide" SQLJS_DIR="$5/sql.js/dist" \
    CODEMIRROR_DIR="$5/codemirror" SUPABASE_JS_DIR="$5/@supabase/supabase-js" \
    "$6" -I .github/ci/check.py "${@:7}"
' isolated "$(id -u)" "$(id -g)" "$PATH" "$HOME" "$PWD/.github/ci/node_modules" "$(command -v python)" "$@"
