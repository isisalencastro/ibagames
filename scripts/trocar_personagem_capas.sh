#!/usr/bin/env bash
# Põe a protagonista vetorial dos Reels (arte/protagonista-*.svg) no lugar da boneca pixel, nas capas
# dos jogos e na arte da comemoração. Caixa da personagem medida nas capas de 1200x675: 254x324 a
# partir de x=60 (Nó e Retângulo em y=285, Conta em y=260). Rodar uma vez: a capa sai já trocada.
set -euo pipefail
cd "$(dirname "$0")/.."
IMG=assets/img
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
capa() { # jogo expressao topo
  rsvg-convert -h 324 "arte/protagonista-busto-$2.svg" -o "$TMP/busto.png"
  magick "$IMG/capa-$1-do-dia.png" -fill '#F2F6FC' -draw "rectangle 54,$(($3-6)) 322,$(($3+330))" \
    "$TMP/busto.png" -geometry +67+$3 -composite "$IMG/capa-$1-do-dia.png"
  magick "$IMG/capa-$1-do-dia.png" -resize 800x450 "$IMG/capa-$1-do-dia-800.png"
}
capa no surpresa 285
capa retangulo feliz 285
capa conta pensando 260
rsvg-convert -w 186 -h 240 arte/protagonista-comemorando.svg -o "$IMG/boneca-comemorando.png"
