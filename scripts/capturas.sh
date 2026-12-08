#!/usr/bin/env bash
# Genera las capturas de docs/img a partir del modo demostración.
# Requisitos: la interfaz compilada y servida, y un navegador Chromium.
#
#   pnpm build:demo && pnpm preview &
#   bash scripts/capturas.sh
#
# Variables opcionales:
#   URL      origen donde se sirve la interfaz (por defecto http://127.0.0.1:4173)
#   BROWSER  ejecutable de Chromium/Chrome/Edge

set -euo pipefail
cd "$(dirname "$0")/.."

URL="${URL:-http://127.0.0.1:4173}"
OUT="$PWD/docs/img"
mkdir -p "$OUT"

if [ -z "${BROWSER:-}" ]; then
  for candidate in chromium chromium-browser google-chrome google-chrome-stable microsoft-edge; do
    if command -v "$candidate" >/dev/null 2>&1; then BROWSER="$candidate"; break; fi
  done
fi
: "${BROWSER:?No se encontró un navegador Chromium. Define BROWSER=/ruta/al/navegador}"

captura() { # captura <archivo.png> <consulta>
  "$BROWSER" --headless=new --disable-gpu --hide-scrollbars \
    --force-device-scale-factor=1 --window-size=1280,800 --virtual-time-budget=4000 \
    --screenshot="$OUT/$1" "$URL/$2"
  echo "docs/img/$1"
}

captura explorador-claro.png  '?path=/home/usuario/Documents'
captura explorador-oscuro.png '?theme=dark&path=/home/usuario/Documents&details=1'
captura explorador-iconos.png '?view=icons&path=/home/usuario/Downloads'

# Imagen de vista previa social (1280x640) que se sube en Ajustes > General > Social preview.
social_opts="--headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files"
"$BROWSER" $social_opts --force-device-scale-factor=1 --window-size=1280,640 --virtual-time-budget=4000 --screenshot="$OUT/social-preview.png" "file://$PWD/docs/social-preview.html"
echo 'docs/img/social-preview.png'

echo 'Capturas generadas. Los datos provienen de src/demo.ts; no hay rutas ni archivos reales.'
