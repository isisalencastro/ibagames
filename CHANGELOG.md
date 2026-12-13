# Changelog

Todas as mudanças relevantes deste projeto serão documentadas aqui.

O formato segue a ideia de *Keep a Changelog* e versionamento semântico como referência.

- Nome de vitrine do produto alterado de "IBAGameTools" para "Jogos IBA", a pedido da Isis (28/09/2026). Identificadores tecnicos preservados: nome do pacote, chaves de armazenamento local, URL do repositorio, URL do GitHub Pages e nome do arquivo do favicon.

## [Unreleased]

### Camisa 10: plantel no modo treinador e avatar do personagem (12/12/2026)
- `js/futebol/plantel.js`: o elenco vive entre os jogos. Cada atleta tem número de camisa, energia, moral, lesão, contrato, salário, valor de mercado e números da temporada (jogos, gols, assistências, notas). Quem joga cansa e pode se machucar (mais se jogar cansado); quem fica no banco perde a paciência; jovens crescem jogando e no treino técnico.
- A força do time usa o nível de cada um corrigido pela energia e pela moral. "Escalar os melhores" pula machucados; a escalação não aceita machucado; titular que se machuca é trocado sozinho pelo departamento médico. Sem goleiro disponível, um jogador de linha vai para o gol.
- Aba Plantel: lista com filtros (setor, machucados), barras de energia e moral, contrato acabando, artilheiro e garçom. A ficha de cada atleta permite pôr ou tirar do time, conversar, renovar e vender.
- Mercado aberto durante a temporada (seis nomes, renovados a cada cinco rodadas), categoria de base com três garotos por ano para subir, elenco de até 25.
- Depois de cada jogo: notas de todos que jogaram e o craque do jogo, receita e salários no caixa, notícias do vestiário (lesões, recuperações, evoluções) e o treino da semana (equilibrado, físico, tático, técnico ou folga). Às vezes, um acontecimento: jogador encostado pedindo chance, coletiva depois de derrota, proposta de clube grande, pedido de aumento. Promessa de vaga não cumprida derruba a moral.
- Contrato que acaba no fim da temporada sai de graça.
- Carreira de treinador salva antes disso abre normalmente: o que falta é completado (`completarTreinador`).
- `js/futebol/avatar.js`: boneco em SVG no traço do truco, homem ou mulher, com tom de pele, 8 cabelos para cada um, cor do cabelo, barba, cor dos olhos, acessório e, para treinador, a roupa à beira do campo. A roupa pega as cores do clube. Editor com prévia e botão Sortear nas duas telas de criação; o boneco aparece no cartão do jogador e no painel do treinador.
- `npm test` joga as carreiras de treinador mexendo no plantel (treinos, eventos, conversas, renovações, vendas, base, mercado) e confere energia, moral, números de camisa, tamanho do elenco e escalação válida a cada jogo; desenha 400 avatares sorteados.

### Corrigido: chute do adversário aparecia como chance sua (12/12/2026)
- No lance de defesa, quando o atacante deles finalizava para fora, a placa e a narração tratavam como chute seu perdido. Agora o resultado é `foraDeles`: "Ufa! Pra fora", com a narração do lado deles, sem baixar a sua nota.

### Energia do jogador (12/12/2026)
- A energia ficava no fundo (média 10 antes dos jogos). Agora a recuperação é proporcional ao que falta, o desgaste depende dos minutos jogados e do físico, e há faixas com nome (Inteiro, Cansado, Rende menos, No limite). O painel e a tela de treino mostram o estado e quanto o descanso devolve. Titular que treina chega aos jogos com 88 de média.

### Reels com traço e movimento de animação (12/12/2026)
- `conteudo/reels/traco.js`: contorno grosso por fora e fino por dentro, e volume com luz em cima dos personagens e das cartas.
- `conteudo/reels/anim.js`: mola com sobra, aceleração e freada, chicote de câmera com desfoque de movimento entre as cenas, texto entrando palavra por palavra, personagens que respiram, piscam e falam, tranco de câmera nos impactos e fundo que corre com a câmera. Os dois Reels foram refeitos com isso, sem corte seco entre cenas.


### Corrigido: chute do companheiro parecia ser seu (12/12/2026)
- No lance jogado do Camisa 10, depois do seu passe você passa a conduzir o companheiro. Antes, nada dizia isso: ele não tinha nome, e a placa e a narração tratavam o chute dele como seu ("Fulano arrisca, mas manda pra fora" com o seu nome), baixando a sua nota.
- Os companheiros do lance têm nome, o mesmo na partida inteira. Quando a bola chega a um deles, aparece "Bola com Éverton. Agora você joga com ele." e o nome dele fica em laranja em cima do jogador.
- O fim do lance diz quem terminou a jogada (`fim.quem`) e se o passe foi seu (`fim.passeMeu`). A placa mostra "GOL de Éverton!" com "Assistência sua", ou "Chute de Éverton"; a narração cita ele; erro do companheiro não baixa a sua nota (o seu passe que criou a chance vale +0,1).
- `npm test` joga 200 lances em que você toca e o companheiro chuta, e confere o lance, a narração, os gols e a nota.

### Corrigido: Camisa 10 travado em "Abrindo o vestiário" depois de cada publicação (12/12/2026)
- Causa: o Cloudflare guarda os arquivos de `/js/` no navegador por 4 horas, mesmo com `max-age=0` no `vercel.json`. Os módulos importados não tinham versão no endereço, então quem tinha aberto o jogo antes de uma publicação recebia a página nova com módulos velhos (`dados.js` sem `BENS`, por exemplo). O import falhava e o jogo nunca abria, nem recarregando.
- `scripts/versionar.mjs` (ou `npm run versionar`) carimba `?v=<hash do conteúdo>` em todo import relativo de `js/` e em todo script, CSS e modulepreload das páginas, em cascata: mudou um módulo, muda o endereço dele e o de quem o importa. Rode antes de cada commit; o `npm test` falha se algum carimbo estiver velho.
- `vercel.json`: JS e CSS com `?v=` ficam um ano no cache (`immutable`); sem `?v=`, sempre revalidam. Segunda visita não baixa nada de novo.
- A tela de carregamento mostra o aviso de recarregar na hora, se um arquivo do jogo não carregar, em vez de esperar 10 segundos.

### Visual de cinema nos jogos e nos Reels (12/12/2026)
- Truco: lampião aceso sobre a mesa, luz quente na parede e no tampo, sombra nas cartas e nos personagens, vinheta e granulado de filme. Mesa de duplas e trios e tela inicial no mesmo tom.
- Camisa 10: fim de tarde no estádio, com sol baixo, cartões com sombra, vinheta e granulado. No lance jogado, o canvas ganhou luz do sol, bordas escurecidas e sombras compridas.
- Reels: `conteudo/reels/cinema.js` dá a todos os Reels câmera que respira, luz quente que tremula, cor de filme, poeira na luz, vinheta e granulado. O Reel do futebol agora mostra o lance jogado (arraste em curva e a bola no ângulo), e o do truco fala de duplas e trios. Vídeos e capas regravados.

### Added (12/12/2026, truco em duplas e trios)

- Truco ganhou modos Duplas (2 contra 2) e Trios (3 contra 3), além do um contra um. Regras de equipe em
  `js/truco/equipes.js` (parda, aposta respondida pelo adversário seguinte, envido e flor por equipe, sinais entre
  parceiros) e mesa em `js/truco/mesa-equipes.js`: mesa de madeira sob a luz do lampião, com vinheta.
- Dois personagens novos para completar a mesa: Seu Juca e Lia.
- Nível da mesa (Tranquila, Firme, Braba) e placar de vitórias por modo. `npm test` joga 300 partidas de equipe.

### Added (12/12/2026, Camisa 10: lances jogáveis e vida fora de campo)

- Lances jogados em campo, num minijogo visto de cima: toque num companheiro para passar, toque no campo para
  conduzir, arraste para chutar (comprimento é a força, curva no arraste dá efeito), com prévia da trajetória.
  Na defesa, corra e dê o bote. Faltas com barreira e pênaltis (no modo treinador, você bate o pênalti).
  Motor em `js/futebol/lance.js`, tela em `js/futebol/lance-tela.js`. Dá para voltar aos botões no menu.
- Energia, relação com técnico, elenco e torcida, salário pago por semana, opção de descansar no lugar do treino
  e uma loja de bens (videogame, nutricionista, carro, fisioterapeuta, apartamento, instituto, casa, jatinho).

### Changed (12/12/2026, carregamento do Camisa 10)

- Tela de carregamento nova, só em CSS (bola quicando no círculo central, frases que se alternam, barra animada e
  aviso para recarregar depois de 10 s); respeita "menos movimento".
- Carrega mais rápido: `modulepreload` de todos os módulos na página e os módulos de `js/futebol/` importados sem
  `?v=`, o que evitava baixar e rodar `motor.js` e `dados.js` duas vezes.

### Changed (12/12/2026, jogos em tela inteira)

- Truco e Camisa 10 ocupam a aba inteira: barra no topo com volta para a página inicial, nome do jogo, botão de tela
  cheia (Fullscreen API) e menu lateral (ações do jogo, outros jogos, tela cheia, tema, como jogar e anúncio).
  Casca em `js/common/app.js` e no fim de `styles.css`.
- Camisa 10 ganhou abas (Painel, Jogador ou Elenco, Tabela, Calendário, Carreira), travadas durante a partida,
  e as telas de Jogador, Elenco e Calendário. A velocidade da partida fica guardada.

### Changed (12/12/2026, Camisa 10 com clubes reais)

- Clubes reais da temporada 2027 nas sete ligas (dez por liga; Série A e Série B como a CBF fechou em 2/12/2026).
  Os jogadores dos elencos continuam inventados. Carreira salva antes desta versão não abre mais.
- Escudos: arquivo em `assets/escudos/<id do clube>` e `node scripts/escudos.mjs`. Sem arquivo, o escudo é desenhado
  nas cores do clube.
- Turno e returno (18 rodadas), mando de campo, moral do jogador e do elenco, lesões, eventos fora de campo com
  escolhas, convocação para a Seleção e o botão "Simular jogo".

### Added (12/12/2026)

- **Camisa 10**, carreira no futebol (`jogos/futebol.html`). Modo jogador: começa aos 17 anos na Série B, decide os
  lances, treina um atributo por semana e escolhe propostas de sete ligas. Modo treinador: escala, escolhe esquema e
  estilo, mexe no intervalo, contrata no mercado e responde à diretoria. Copa Nacional, Copa Continental e Copa dos
  Campeões. Clubes e jogadores inventados. Carreira salva no navegador. Testes em `npm test`.
- Arte e capa do Camisa 10 em `scripts/gerar_capas.mjs`; o cartão de compartilhamento do site fala dos dois jogos.

### Added (11/12/2026)

- **Truco gaúcho** contra a máquina (`jogos/truco.html`): baralho espanhol, envido, flor, três adversários, 12 ou 24
  pontos e partida que continua de onde parou. Testes em `npm test`.
- Arte própria por jogo, gerada por `scripts/gerar_capas.mjs`, e o `assets/social-card.png` que faltava.

### Added (11/12/2026, placar)

- **Seu placar** no truco: partidas, % de vitórias, sequência, mãos e envidos por adversário, guardados no navegador.

### Removed (11/12/2026)

- **O Nó do dia, A Conta do dia e O Retângulo do dia**, com dados, geradores e conferências, a pedido da Isis: não
  prendiam quem joga. Os endereços antigos levam para a home. Para trazer de volta: commit `c8a08e4`.
- Página de catálogo (`jogos.html`): com um jogo só, ela repetia a home.

### Changed (11/12/2026)

- Truco mais difícil nos três adversários: a máquina deduz pelo que a pessoa aposta e joga, e considera o placar.
- Home e catálogo refeitos: cada jogo aparece uma vez, com o andamento do dia no próprio cartão. Saiu a busca.
- Páginas de jogo: tabuleiros centralizados e maiores, regras num lugar só, lista de outros jogos, anúncio vazio compacto.
- Endereços, regras e recordes salvos dos três jogos diários não mudaram.

### Fixed

- **O campo `solucoes` do No do dia publicava um piso, nao a contagem.** O gerador conta as solucoes
  com teto de 8, por heuristica de dificuldade, e gravava esse mesmo 8 no arquivo do ano. Lido como
  contagem exata, era falso: a conferencia de 04/10/2026 mediu a contagem real e achou 74, 126, 217,
  284, 105 e 125 nos dias 1, 2, 3, 5, 200 e 400. O campo passou a ser a contagem exata (faixa de 41 a
  409 nos 400 dias), o gerador calcula a contagem exata so para a saida, sem mudar a escolha do
  tabuleiro, e `scripts/conferir_no_do_dia.mjs` reconta tudo e compara dia a dia. Nenhum tabuleiro
  mudou (mesmas regioes, mesmas datas, mesma solucao guardada).
- Adicionado `scripts/conferir_no_do_dia.mjs`, a conferencia independente que faltava para o No do
  dia (a Conta e o Retangulo ja tinham a sua): solver escrito de novo em Node, relendo o arquivo do
  ano em outra linguagem.

### Added

- **A Conta do dia**, o segundo jogo diario do catalogo: pagina `jogos/conta-do-dia.html`, modulo
  `js/conta-do-dia.js`, regra compartilhada em `js/common/conta-regra.js`, dados em
  `assets/data/conta-do-dia.json` (400 dias, de 01/10/2026 a 04/11/2027, 35 KB).
  O jogo publica alvo e teto de caracteres por dia, valida qualquer conta que chegue no alvo e
  aceita mais de uma resposta, como o No do dia.
- `scripts/gerar_conta_do_dia.py`: gerador com medicao de dificuldade por forca bruta. O teto de
  cada dia e o MENOR tamanho de conta que chega naquele alvo, entao "no maximo N caracteres" tem
  o mesmo conjunto de respostas que "exatamente N".
- `scripts/conferir_conta_do_dia.mjs` e `scripts/corpus-conta.json`: teste de paridade entre a
  regra do Python e a do navegador (12.852 contas conferidas) mais a releitura do arquivo do ano
  em outra linguagem, incluindo a checagem de que nenhum alvo tem resposta mais curta que o teto.
- **O Retângulo do dia**, o terceiro jogo diário do catálogo: página `jogos/retangulo-do-dia.html`,
  módulo `js/retangulo-do-dia.js` e dados em `assets/data/retangulo-do-dia.json` (400 dias, de
  04/10/2026 a 07/11/2027, 103 KB). Grade 6x6 para dividir em retângulos: cada retângulo fecha sobre
  exatamente um número, e a área dele tem de dar esse número. O jogo valida a REGRA, não um gabarito
  guardado, igual aos outros dois: qualquer recorte válido vence.
- `scripts/gerar_retangulo_do_dia.py`: gerador por partição sorteada, com solver que só aceita o dia
  quando a solução é única. Medido: 400 de 400 dias com solução única.
- `scripts/conferir_retangulo_do_dia.mjs`: conferência independente do arquivo do ano em Node, com
  solver escrito de novo (não é o Python convertido), provando solução e área dia a dia.
- `scripts/medir_contraste.mjs`: sensor de contraste WCAG que lê os tokens do `styles.css` nos dois
  temas e reprova texto abaixo de 4,5:1 e forma abaixo de 3:1.
- `scripts/gerar_capa_retangulo.py`: capa do jogo em `assets/img/capa-retangulo-do-dia.png` (1200x675)
  e `-800.png` (800x450), medindo a composição contra a capa do Nó do dia e reaproveitando o recorte
  do mascote, que é a arte aprovada da marca.

### Changed

- O laranja passou a ser de UMA ação por tela. Com três jogos no catálogo, um botão laranja por cartão
  passaria do teto de dois da regra da casa: o botão do cartão de jogo virou azul (`btn-secondary`) e
  o destaque laranja da home ficou no atalho do jogo mais novo.
- Home, catálogo, painel "Hoje" (`js/common/hoje.js`), `sitemap.xml`, `vercel.json` e `README.md`
  passam a listar três jogos diários. O carimbo do CSS subiu para `styles.css?v=20261004a` em todas as
  páginas.

### Changed

- Reestrutura do design com movimento (02/10/2026):
  - Home: o hero ganhou o painel "Hoje", com a situacao de cada jogo neste navegador
    (novo, tentativas usadas, resolvido, encerrado), a sequencia viva e um relogio ate a
    meia-noite de Brasilia (`js/common/hoje.js`, so leitura do que os jogos ja guardam).
    Nova secao "Como funciona", revelada ao rolar.
  - Paginas de jogo em duas colunas no computador: o jogo e uma lateral com "Como jogar" e o
    outro jogo do dia. Trilha "Jogos / nome do jogo" acima do titulo. No celular a lateral
    desce para baixo do jogo.
  - Movimento: transicao entre paginas (View Transitions entre documentos, com o cabecalho
    parado), troca de tema em cross-fade, cabecalho que ganha sombra ao sair do topo e
    blocos revelados ao rolar (`js/common/motion.js`). Sem JS ou com menos movimento
    pedido, tudo aparece de saida e nada anima.
- Avatar da Conta do dia refeito (02/10/2026): a capa usava uma copia reduzida e borrada da
  boneca, cortada na borda do painel. O painel foi alargado e recebeu a mesma arte nitida da capa
  do No do dia, sem reamostrar. A boneca da janela de vitoria (usada pelos dois jogos) passou a
  sair da mesma arte, em 2x e com fundo transparente, e deixou de usar `image-rendering: pixelated`.
- Revisao de UX/UI e movimento (01/10/2026):
  - Uma superficie por vez: a pagina deixou de ser caixa dentro de caixa dentro de caixa.
    So o hero, os cartoes e o jogo tem borda; o rodape virou uma linha simples.
  - Corrigido: o atributo `hidden` perdia para `display` do CSS, e o "Compartilhar resultado",
    o rotulo "Seu resultado" e o placar apareciam antes de a pessoa jogar.
  - Corrigido: rolagem lateral no O No do dia em celular, causada pelo rotulo solto.
  - Corrigido: `.field`/`.field-row` so recebiam estilo no tema escuro (seletor quebrado).
  - Catalogo: o select de categorias (que oferecia Reflexo, Estrategia e Conhecimento, todas
    sem jogo) virou botoes de filtro com contagem; categoria vazia nao aparece. Busca com
    rotulo para leitor de tela e botao "Mostrar todos" quando nada bate.
  - Home: o hero tinha tres botoes e um laranja a mais que a regra de dois por tela; agora
    sao dois atalhos (azul e contorno), e o laranja fica so nos cartoes de "Jogos de hoje".
  - Movimento: uma curva e tres duracoes em tokens (`--ease-out`, `--dur-1..3`). Sai o
    cabecalho caindo, o selo quicando e a cascata de ate 0,65 s; entra uma entrada curta do
    conteudo, capa que aproxima e seta que anda no hover do cartao, botao que afunda no toque,
    peca que surge no tabuleiro, tentativa nova que entra e a errada que treme.
    Tudo desliga com `prefers-reduced-motion`.
  - Tema escuro aplicado antes da primeira pintura, sem piscar claro a cada pagina.
  - `styles.css` perdeu cerca de 700 linhas de estilo de jogos removidos (reacao, memoria,
    quiz, debug, pedra-papel-tesoura, clique rapido) e 40 linhas repetidas de tons do tabuleiro.
- Capa da Conta do dia desenhada e publicada: `assets/img/capa-conta-do-dia.png` (1200x675,
  para o compartilhamento) e `assets/img/capa-conta-do-dia-800.png` (800x450, para o cartao do
  catalogo e para o destaque da home). O desenho em CSS que fazia esse papel foi removido, e a
  pagina do jogo deixou de apontar a imagem de compartilhamento para a capa generica do site.
- `jogos.html` e `index.html` passam a listar os dois jogos diarios, cada um com imagem de capa.
  `sitemap.xml` ganhou a URL nova.
- `README.md` e o texto de SEO do catalogo passam a falar de dois jogos diarios.

### Removed

- Ferramentas utilitárias removidas do produto: `ferramentas.html`, a pasta `ferramentas/` (7 páginas) e a pasta
  `js/tools/` (9 módulos). O produto passa a ser somente jogos.
- Links de "Ferramentas" retirados do menu e do rodapé de todas as páginas, junto com a seção de destaques da home
  e as entradas correspondentes em `sitemap.xml`, `README.md`, `CONTRIBUTING.md` e `docs/`.

### Changed

- Módulo `js/tools/confetti.js` movido para `js/common/confetti.js`, porque 5 jogos dependem dele.
- Nova identidade visual da IBA em `styles.css`: fundo branco, superfícies claras, borda fina de 1px, sombra
  discreta, azul `#185CB6` e laranja `#FFBD59` restrito à ação. Sai o amarelo `#f3d63a` e o contorno preto.
- Fontes Archivo (títulos) e Inter (corpo) servidas localmente em `assets/fonts/`, com `font-display: swap`.
- Tema escuro mantido como opção do visitante, reprojetado com os matizes da IBA. O padrão continua claro.
- Marca discreta no rodapé: mascote Nó e logo da IBA, em `assets/img/`.

### Fixed

- Corrigido nome do projeto na documentação: "GameTools" substituído por "IBAGameTools" em todos os documentos.
- Corrigida descrição dos scripts de lint no `README.md` e `CONTRIBUTING.md`:
  - `lint:css` descrevia uso de Stylelint, mas o script real valida apenas chaves balanceadas e bloco `:root` em `styles.css`.
  - `lint:html` descrevia validação automática de todas as páginas, mas o script real só valida `index.html`.
- Corrigido caminho de arquivos JS no `docs/FEATURE_TEMPLATE.md`: `jogos/<slug>.js` substituído por `js/games/<slug>.js`.
- Corrigidos exemplos no `docs/SEO_CHECKLIST.md` com URLs de produção reais em vez de placeholders genéricos.

### Added

- Tabela de funcionalidades disponíveis no `README.md` com mapeamento entre páginas HTML e módulos JS.
- Seção de módulos JS pendentes de publicação (`guess.js`, `percentage.js`, `temperature.js`) no `README.md`.
- Tabela detalhada dos scripts de lint com limitações conhecidas no `README.md` e `CONTRIBUTING.md`.
- Estrutura de pastas completa no `README.md` incluindo `assets/`, `package.json`, `eslint.config.js`, `CONTRIBUTING.md` e `CHANGELOG.md`.
- Nota sobre imagem `social-card.png` inexistente no `docs/SEO_CHECKLIST.md`.
- Etapa de registro em `js/main.js` adicionada ao `docs/FEATURE_TEMPLATE.md`.
- Seção de passos para adicionar nova feature no `CONTRIBUTING.md`.

### Changed

- `README.md` reestruturado com tabelas de jogos/ferramentas, detalhamento de lint e roadmap atualizado.
- Estrutura de pastas no `README.md` agora inclui comentários explicativos e marca módulos pendentes.
- Onboarding no `README.md` agora inclui URL real do repositório e etapa de registro em `main.js`.
- Roadmap atualizado com item sobre publicação de páginas para módulos pendentes (v1.1) e expansão de lint (v1.2).

## [1.0.0] - 2026-02-23

### Added

- Estrutura inicial do IBAGameTools com páginas estáticas para home, jogos e ferramentas.
- 5 jogos: Teste de Reação, Jogo da Memória, Pedra-Papel-Tesoura, Quiz Rápido, Clique Rápido 10s.
- 6 ferramentas: Calculadora de IMC, Regra de Três, Conversor de Moedas, Idade Exata, Juros, Pomodoro.
- Módulos JS utilitários compartilhados (`catalog.js`, `theme.js`, `utils.js`).
- Arquivos de SEO técnico (`robots.txt` e `sitemap.xml`).
- Scripts de lint para JS, CSS e HTML via NPM.
- Documentação inicial: `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/FEATURE_TEMPLATE.md`, `docs/SEO_CHECKLIST.md`.
