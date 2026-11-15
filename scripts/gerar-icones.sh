#!/usr/bin/env bash
# Gera favicon.ico e os PNG de ícone a partir de assets/img/marca-jogos.svg (fonte única).
set -euo pipefail
cd "$(dirname "$0")/../assets/img"
for t in 16 32 48 64 192 512; do rsvg-convert -w $t -h $t marca-jogos.svg -o favicon-$t.png; done
# Ícone do iPhone sem cantos: o sistema arredonda sozinho, e canto transparente vira preto.
rsvg-convert -w 180 -h 180 -b '#185cb6' marca-jogos.svg -o apple-touch-icon.png
magick favicon-16.png favicon-32.png favicon-48.png favicon.ico
cp favicon.ico ../../favicon.ico
