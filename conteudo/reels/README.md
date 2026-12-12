# Reels dos Jogos IBA

Cada pasta tem um Reel de anúncio (1080x1920, 30 quadros por segundo) feito em HTML com a arte e a interface
reais do jogo, a legenda para o Instagram e a capa.

| Pasta | Jogo | Duração |
| --- | --- | --- |
| `futebol/` | Camisa 10 | 25 s |
| `truco/` | Truco gaúcho | 21 s |

## Como regravar

Antes de mexer no visual: todo Reel usa `cinema.js` (câmera, luz quente, cor de filme, vinheta e granulado). Para desligar num Reel, tire a linha `cinema(...)` do script dele.

1. Servir o site: `python3 -m http.server 8765 --bind 127.0.0.1` na raiz do repositório.
2. Conferir: `node conteudo/reels/gravar.mjs futebol --previa` gera `futebol/previa.png` com 12 quadros.
3. Gravar: `node conteudo/reels/gravar.mjs futebol` gera `reel-futebol.mp4` e `capa-futebol.png`.

Precisa do Google Chrome, do ffmpeg e do `@playwright/cli` global (o gravador usa o `playwright-core` dele).

A página do Reel expõe `window.cena(t)`, que desenha o quadro do segundo `t`, e `window.DURACAO`. Nada de animação
CSS: tudo é função do tempo, para o quadro sair igual em toda gravação. Os ajudantes ficam em `anim.js`.

Os vídeos saem sem áudio: a música entra no próprio Instagram, na hora de publicar.
