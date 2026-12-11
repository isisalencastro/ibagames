# Truco gaúcho: especificação (rascunho de 11/12/2026)

Primeiro jogo da IBA contra a máquina. Entra nos Jogos IBA como os outros: HTML, CSS e JS puro, sem servidor.
Canvas das 3 direções: https://claude.ai/artifact/7o5EAcjR7dHLaWgKem38Qz (escolhida a B, Galpão, em 11/12/2026).

## Decidido pela Isis
- Truco gaúcho, baralho espanhol de 40 cartas (sem 8 e 9), um contra um.
- Três adversários cartoon originais, um por nível: cauteloso, equilibrado e blefador.
- Partida de 12 ou 24 pontos, escolhida antes de começar.
- 1ª versão dentro dos Jogos IBA.

## Regras (fonte: https://www.pagat.com/put/truco_ar.html, que cobre o sul do Brasil)
- Força: 1 de espadas, 1 de paus, 7 de espadas, 7 de ouros, 3, 2, 1 (copas e ouros), 12, 11, 10, 7 (copas e paus), 6, 5, 4.
- Melhor de três rodadas. Empatou uma, vale quem ganhou a primeira das outras; empataram todas, ganha o mão.
- Truco 2, retruco 3, vale quatro 4. Recusar dá ao outro o valor anterior. Só quem aceitou pode subir.
- Envido +2, real envido +3, falta envido = o que falta para o líder fechar. Recusar a primeira aposta dá 1; depois, o já aceito.
- Envido só antes de jogar a primeira carta, e vem antes de responder ao truco. Empate no envido: ganha o mão.
- Duas do mesmo naipe: soma + 20. Figuras valem 0.
- Flor (três do mesmo naipe): obrigatório cantar, anula o envido, vale 3. Com duas flores: contraflor e contraflor ao resto.
- Ordem da contagem: flor ou envido primeiro, depois o truco. Quem fecha os pontos no meio da mão já venceu.

## Linha de chegada
- A máquina decide só com o que um jogador veria. Teste: trocar as cartas escondidas da pessoa não muda a decisão.
- Motor de regras separado da tela, com testes; simulação de milhares de partidas sem travar.
- Partida inteira jogada no navegador em 320, 390 e 1200 px, com teclado e com movimento reduzido.
- Cartão na home, capa, sitemap, endereço limpo no vercel.json e carimbo de versão.
- Publicar só com o OK da Isis, depois de ela jogar no celular.

## Simplificações desta versão

- Numa sequência de apostas cabem no máximo dois envidos e um real envido, antes da falta envido.
- Quando os dois têm flor, as respostas são contraflor (6), contraflor ao resto (6 mais a falta) ou "me achico" (4).
- Cada um só aposta na própria vez.
- Fonte das regras: Pagat. O regulamento do MTG não pôde ser comparado (o endereço do PDF não abriu).

## Conferir

`npm test` roda as regras e partidas sorteadas. A máquina só recebe `visaoDe`, que não traz as cartas de quem joga.

## Como a máquina joga (dificuldade aumentada em 11/12/2026)

Ela lembra o que foi dito e jogado na mão, imagina as cartas que combinam com isso, simula o resto da mão para cada
opção e escolhe a que mais aumenta a chance de vencer a partida. Os níveis ficam em `PERFIS`, em `js/truco/maquina.js`.

| Adversário | Como decide | Vitórias em 12 pontos |
| --- | --- | --- |
| Nico | sem simular | 61% contra o Nico anterior (1000 partidas) |
| Seu Bento | 12 mãos por opção | 64% contra o Bento anterior e 64% contra o Nico novo (1000) |
| Dona Zilá | até 160 mãos por opção, no máximo 300 ms | 68% contra a Zilá anterior (500), 73% contra o Nico novo (600), 54% contra o Bento novo (500) |

Ao mudar um arquivo de `js/truco/`, troque o `?v=` em `js/truco.js`, em `maquina.js` e no HTML, todos juntos.

## Placar de quem joga (11/12/2026)

`js/truco/placar.js` guarda por adversário, em `localStorage` (`iba:truco:v1`, campo `placar`): partidas, vitórias,
vitórias seguidas e recorde, mãos e envidos comparados. O total que já existia foi mantido; os campos novos contam a
partir desta versão. Partida abandonada não conta.
