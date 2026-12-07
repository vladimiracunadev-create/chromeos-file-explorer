#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for cmd in cargo rustc node pnpm pkg-config; do command -v "$cmd" >/dev/null || { echo "Falta $cmd. Consulta README.md" >&2; exit 1; }; done
pkg-config --exists webkit2gtk-4.1 gtk+-3.0 || { echo 'Faltan dependencias WebKitGTK/GTK' >&2; exit 1; }
export CARGO_BUILD_JOBS="${CARGO_BUILD_JOBS:-2}"
pnpm install
pnpm test
pnpm tauri build --bundles deb
find src-tauri/target/release/bundle/deb -name '*.deb' -print
