// Dados do Camisa 10: ligas, clubes, nomes e os lances em que quem joga decide.
// Clubes reais da temporada 2027. Os jogadores dos elencos são inventados.

export const LIGAS = {
  'br-b': { nome: 'Série B', pais: 'Brasil', continente: 'am', nivel: 1 },
  'br-a': { nome: 'Série A', pais: 'Brasil', continente: 'am', nivel: 2 },
  ar: { nome: 'Liga Argentina', pais: 'Argentina', continente: 'am', nivel: 2 },
  pt: { nome: 'Liga Portuguesa', pais: 'Portugal', continente: 'eu', nivel: 3 },
  it: { nome: 'Liga Italiana', pais: 'Itália', continente: 'eu', nivel: 4 },
  es: { nome: 'Liga Espanhola', pais: 'Espanha', continente: 'eu', nivel: 4 },
  en: { nome: 'Liga Inglesa', pais: 'Inglaterra', continente: 'eu', nivel: 4 },
};

export const COPAS = {
  nacional: 'Copa Nacional',
  am: 'Copa Continental',
  eu: 'Copa dos Campeões',
};

// [nome, sigla, cor principal, cor secundária, força]
// O id é o nome sem acento: não muda quando o clube sobe ou cai, e é o nome do arquivo do escudo.
const slug = (nome) => nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const C = (liga, lista) => lista.map(([nome, sigla, cor1, cor2, forca]) => ({ id: slug(nome), liga, nome, sigla, cor1, cor2, forca }));

// Composição de 2027: Série A e Série B conforme a CBF fechou em 2/12/2026 (dez clubes de cada).
export const CLUBES = [
  ...C('br-b', [
    ['Náutico', 'NAU', '#E30613', '#FFFFFF', 48],
    ['Cuiabá', 'CUI', '#006B3F', '#FFD100', 50],
    ['Criciúma', 'CRI', '#FFD100', '#111111', 51],
    ['Remo', 'REM', '#002E6D', '#FFFFFF', 52],
    ['Chapecoense', 'CHA', '#00843D', '#FFFFFF', 53],
    ['Goiás', 'GOI', '#00873E', '#FFFFFF', 55],
    ['Ceará', 'CEA', '#111111', '#FFFFFF', 57],
    ['Sport', 'SPT', '#D10A11', '#111111', 57],
    ['Internacional', 'INT', '#E5050F', '#FFFFFF', 63],
    ['Botafogo', 'BOT', '#111111', '#FFFFFF', 64],
  ]),
  ...C('br-a', [
    ['Vasco', 'VAS', '#111111', '#FFFFFF', 67],
    ['Bahia', 'BAH', '#0057A8', '#E30613', 68],
    ['Grêmio', 'GRE', '#0D80BF', '#111111', 68],
    ['Corinthians', 'COR', '#F4F4F4', '#111111', 69],
    ['São Paulo', 'SAO', '#F4F4F4', '#D2122E', 70],
    ['Atlético-MG', 'CAM', '#111111', '#FFFFFF', 71],
    ['Fluminense', 'FLU', '#7A0026', '#00613C', 72],
    ['Cruzeiro', 'CRU', '#0033A0', '#FFFFFF', 74],
    ['Palmeiras', 'PAL', '#006437', '#FFFFFF', 77],
    ['Flamengo', 'FLA', '#C8102E', '#111111', 78],
  ]),
  ...C('ar', [
    ['San Lorenzo', 'SLO', '#002B5C', '#C8102E', 66],
    ['Lanús', 'LAN', '#7A0026', '#FFFFFF', 67],
    ['Talleres', 'TAL', '#0B2341', '#FFFFFF', 68],
    ['Rosario Central', 'ROS', '#002F6C', '#FDD000', 68],
    ['Independiente', 'IND', '#D50032', '#FFFFFF', 69],
    ['Vélez Sarsfield', 'VEL', '#F4F4F4', '#0033A0', 70],
    ['Estudiantes', 'EST', '#E30613', '#FFFFFF', 71],
    ['Racing', 'RAC', '#6CACE4', '#FFFFFF', 73],
    ['Boca Juniors', 'BOC', '#003C82', '#FDB913', 75],
    ['River Plate', 'RIV', '#F4F4F4', '#E30613', 76],
  ]),
  ...C('pt', [
    ['Estoril', 'EST', '#FFD100', '#003A8C', 65],
    ['Moreirense', 'MOR', '#00843D', '#FFFFFF', 65],
    ['Santa Clara', 'SCL', '#E30613', '#FFFFFF', 66],
    ['Gil Vicente', 'GIL', '#E30613', '#002D72', 67],
    ['Famalicão', 'FAM', '#002D72', '#FFFFFF', 68],
    ['Vitória SC', 'VSC', '#F4F4F4', '#111111', 70],
    ['Braga', 'BRA', '#E30613', '#FFFFFF', 75],
    ['Porto', 'POR', '#003A8C', '#FFFFFF', 80],
    ['Benfica', 'BEN', '#E20613', '#FFFFFF', 80],
    ['Sporting', 'SCP', '#00843D', '#FFFFFF', 81],
  ]),
  ...C('it', [
    ['Fiorentina', 'FIO', '#482E92', '#FFFFFF', 76],
    ['Lazio', 'LAZ', '#87D8F7', '#0B2341', 78],
    ['Bologna', 'BOL', '#A21C26', '#1A2F48', 78],
    ['Como', 'COM', '#1C4B9C', '#FFFFFF', 79],
    ['Roma', 'ROM', '#8E1F2F', '#F0BC42', 81],
    ['Atalanta', 'ATA', '#1E71B8', '#111111', 81],
    ['Juventus', 'JUV', '#111111', '#FFFFFF', 83],
    ['Milan', 'MIL', '#FB090B', '#111111', 83],
    ['Napoli', 'NAP', '#12A0D7', '#FFFFFF', 85],
    ['Inter', 'INT', '#0068A8', '#111111', 86],
  ]),
  ...C('es', [
    ['Valencia', 'VAL', '#F4F4F4', '#F18E00', 75],
    ['Sevilla', 'SEV', '#F4F4F4', '#D71920', 76],
    ['Celta', 'CEL', '#8AC3EE', '#E30613', 76],
    ['Real Sociedad', 'RSO', '#0067B1', '#FFFFFF', 78],
    ['Real Betis', 'BET', '#00954C', '#FFFFFF', 79],
    ['Villarreal', 'VIL', '#FFE667', '#005187', 81],
    ['Athletic Club', 'ATH', '#EE2523', '#FFFFFF', 81],
    ['Atlético de Madrid', 'ATM', '#CB3524', '#FFFFFF', 85],
    ['Barcelona', 'BAR', '#A50044', '#004D98', 89],
    ['Real Madrid', 'RMA', '#F4F4F4', '#00529F', 89],
  ]),
  ...C('en', [
    ['Nottingham Forest', 'NFO', '#DD0000', '#FFFFFF', 79],
    ['Brighton', 'BHA', '#0057B8', '#FFFFFF', 80],
    ['Aston Villa', 'AVL', '#670E36', '#95BFE5', 82],
    ['Tottenham', 'TOT', '#F4F4F4', '#132257', 82],
    ['Manchester United', 'MUN', '#DA291C', '#FBE122', 83],
    ['Newcastle', 'NEW', '#241F20', '#FFFFFF', 83],
    ['Chelsea', 'CHE', '#034694', '#FFFFFF', 86],
    ['Liverpool', 'LIV', '#C8102E', '#FFFFFF', 88],
    ['Manchester City', 'MCI', '#6CABDD', '#FFFFFF', 88],
    ['Arsenal', 'ARS', '#EF0107', '#FFFFFF', 89],
  ]),
];

export const NOMES = {
  br: {
    nomes: ['Juninho', 'Kauã', 'Davi', 'Breno', 'Caio', 'Rafael', 'Thiago', 'Gabriel', 'Lucas', 'Matheus', 'Pedro', 'Igor', 'Wesley', 'Renan', 'Diego', 'Felipe', 'Vitor', 'Bruno', 'Éverton', 'Luan', 'Murilo', 'Nathan', 'Yuri', 'Henrique'],
    sobrenomes: ['Alves', 'Souza', 'Rocha', 'Pereira', 'Lima', 'Carvalho', 'Moura', 'Teixeira', 'Barbosa', 'Nunes', 'Ramos', 'Cardoso', 'Freitas', 'Prado', 'Machado', 'Vieira', 'Dias', 'Siqueira', 'Gomes', 'Duarte'],
  },
  ar: {
    nomes: ['Facundo', 'Thiago', 'Nicolás', 'Lautaro', 'Julián', 'Matías', 'Agustín', 'Santiago', 'Tomás', 'Franco', 'Emiliano', 'Gonzalo'],
    sobrenomes: ['Ferreyra', 'Gutiérrez', 'Romero', 'Benítez', 'Acosta', 'Sosa', 'Ledesma', 'Medina', 'Quiroga', 'Pereyra', 'Giménez', 'Ojeda'],
  },
  pt: {
    nomes: ['João', 'Rúben', 'Tiago', 'Diogo', 'Gonçalo', 'André', 'Nuno', 'Rafael', 'Bernardo', 'Francisco', 'Rui', 'Hugo'],
    sobrenomes: ['Silva', 'Fonseca', 'Mendes', 'Lopes', 'Antunes', 'Pires', 'Correia', 'Tavares', 'Neves', 'Coelho', 'Simões', 'Rebelo'],
  },
  es: {
    nomes: ['Pablo', 'Álvaro', 'Sergio', 'Hugo', 'Iker', 'Marcos', 'Dani', 'Javi', 'Adrián', 'Raúl', 'Unai', 'Rodrigo'],
    sobrenomes: ['García', 'Navarro', 'Moreno', 'Ortega', 'Castillo', 'Herrera', 'Vidal', 'Serrano', 'Molina', 'Delgado', 'Iglesias', 'Rubio'],
  },
  en: {
    nomes: ['Jack', 'Harry', 'Oliver', 'George', 'Charlie', 'Alfie', 'Freddie', 'Mason', 'Callum', 'Ryan', 'Kieran', 'Declan'],
    sobrenomes: ['Walker', 'Hughes', 'Bennett', 'Palmer', 'Fletcher', 'Turner', 'Shaw', 'Mitchell', 'Barnes', 'Lloyd', 'Wright', 'Carter'],
  },
  it: {
    nomes: ['Lorenzo', 'Matteo', 'Federico', 'Alessandro', 'Davide', 'Riccardo', 'Nicolò', 'Andrea', 'Simone', 'Gianluca', 'Marco', 'Stefano'],
    sobrenomes: ['Rossi', 'Bianchi', 'Ferrara', 'Conti', 'Marino', 'Greco', 'Lombardi', 'Barbieri', 'Fontana', 'Rinaldi', 'Galli', 'Moretti'],
  },
};
export const PAIS_NOMES = { 'br-b': 'br', 'br-a': 'br', ar: 'ar', pt: 'pt', it: 'it', es: 'es', en: 'en' };

// ---------- posições e atributos ----------
export const ATRIBUTOS = {
  vel: 'Velocidade', fin: 'Finalização', tec: 'Técnica', fis: 'Físico', pas: 'Passe', mar: 'Marcação',
};
// Cada posição mostra quatro atributos; o peso de cada um forma o nível.
export const POSICOES = {
  ata: { nome: 'Atacante', curto: 'ATA', pesos: { fin: 0.35, vel: 0.25, tec: 0.25, fis: 0.15 } },
  mei: { nome: 'Meia', curto: 'MEI', pesos: { pas: 0.35, tec: 0.3, vel: 0.15, fin: 0.2 } },
  zag: { nome: 'Zagueiro', curto: 'ZAG', pesos: { mar: 0.4, fis: 0.3, vel: 0.15, pas: 0.15 } },
  gol: { nome: 'Goleiro', curto: 'GOL', pesos: {} },
};

export const FORMACOES = {
  '4-3-3': { gol: 1, zag: 4, mei: 3, ata: 3 },
  '4-4-2': { gol: 1, zag: 4, mei: 4, ata: 2 },
  '3-5-2': { gol: 1, zag: 3, mei: 5, ata: 2 },
  '5-3-2': { gol: 1, zag: 5, mei: 3, ata: 2 },
};

export const ESTILOS = {
  ofensivo: { nome: 'Ofensivo', ataque: 1.28, defesa: 1.22 },
  equilibrado: { nome: 'Equilibrado', ataque: 1, defesa: 1 },
  retranca: { nome: 'Retranca', ataque: 0.68, defesa: 0.72 },
};

// ---------- lances do modo jogador ----------
// Cada opção diz que atributos pesam, a dificuldade (chance base) e o que acontece se der certo.
// efeito: gol (você marca), assist (o companheiro marca se a jogada sair), falta (ganha cobrança), corte (evita gol deles).
export const LANCES = {
  profundidade: {
    para: ['ata', 'mei'],
    texto: 'Lançamento em profundidade. {nome} sai na frente da zaga.',
    opcoes: [
      { texto: 'Bater cruzado', attrs: ['fin'], base: 0.42, efeito: 'gol', ok: '{nome} bate cruzado, no canto. Sem chance pro goleiro.', erro: 'A bola sai rente à trave. Por pouco.' },
      { texto: 'Driblar o goleiro', attrs: ['tec', 'vel'], base: 0.36, efeito: 'gol', ok: '{nome} tira o goleiro da jogada e empurra pro gol vazio.', erro: 'O goleiro sai rápido e abafa.' },
      { texto: 'Rolar pro companheiro', attrs: ['pas'], base: 0.5, efeito: 'assist', ok: '{nome} rola no meio e o {comp} só escora.', erro: 'O passe sai forte demais e o zagueiro corta.' },
    ],
  },
  entrada: {
    para: ['ata', 'mei'],
    texto: '{nome} recebe na entrada da área, de costas pro gol.',
    opcoes: [
      { texto: 'Girar e bater', attrs: ['tec', 'fin'], base: 0.3, efeito: 'gol', ok: 'Giro rápido e chute no ângulo. Que golaço de {nome}!', erro: 'O chute sai por cima do travessão.' },
      { texto: 'Tabelar', attrs: ['pas', 'tec'], base: 0.44, efeito: 'assist', ok: 'Tabela de primeira, a bola volta e o {comp} finaliza pro gol.', erro: 'A zaga lê a tabela e afasta.' },
      { texto: 'Segurar e cavar a falta', attrs: ['fis'], base: 0.55, efeito: 'falta', ok: '{nome} protege a bola e sofre a falta. Boa posição.', erro: '{nome} perde a dividida.' },
    ],
  },
  contra: {
    para: ['ata', 'mei'],
    texto: 'Contra-ataque, três contra dois. A bola está com {nome}.',
    opcoes: [
      { texto: 'Conduzir e finalizar', attrs: ['vel', 'fin'], base: 0.38, efeito: 'gol', ok: '{nome} arranca, deixa o zagueiro pra trás e fuzila.', erro: 'O zagueiro chega na cobertura e trava o chute.' },
      { texto: 'Enfiar a bola', attrs: ['pas'], base: 0.48, efeito: 'assist', ok: 'Enfiada perfeita de {nome}. O {comp} sai cara a cara e marca.', erro: 'A bola fica longa e sai pela linha de fundo.' },
      { texto: 'Segurar e esperar o time', attrs: ['tec'], base: 0.6, efeito: 'posse', ok: '{nome} segura a bola, o time chega e a pressão continua.', erro: '{nome} demora e perde a bola.' },
    ],
  },
  cruzamento: {
    para: ['ata', 'zag', 'mei'],
    texto: 'Cruzamento na área. {nome} sobe com o zagueiro.',
    opcoes: [
      { texto: 'Cabecear no canto', attrs: ['fis', 'fin'], base: 0.32, efeito: 'gol', ok: 'Testada firme de {nome}, no canto. Gol!', erro: 'A cabeçada sai fraca, nas mãos do goleiro.' },
      { texto: 'Emendar de voleio', attrs: ['tec'], base: 0.22, efeito: 'gol', ok: 'Voleio de {nome}! A bola entra no ângulo.', erro: 'O voleio vai parar na arquibancada.' },
      { texto: 'Ajeitar de peito pro lado', attrs: ['tec', 'pas'], base: 0.45, efeito: 'assist', ok: '{nome} amortece e o {comp} chega batendo. Gol!', erro: 'O {comp} chega atrasado.' },
    ],
  },
  falta: {
    para: ['ata', 'mei'],
    texto: 'Falta perto da área. {nome} pega a bola.',
    opcoes: [
      { texto: 'Por cima da barreira', attrs: ['tec', 'fin'], base: 0.26, efeito: 'gol', ok: 'A bola passa por cima da barreira e cai no ângulo. {nome}!', erro: 'Na barreira.' },
      { texto: 'Forte, no canto do goleiro', attrs: ['fin', 'fis'], base: 0.24, efeito: 'gol', ok: 'Pancada de {nome}! O goleiro nem se mexe.', erro: 'O goleiro espalma pra escanteio.' },
      { texto: 'Rolar pro lado', attrs: ['pas'], base: 0.4, efeito: 'assist', ok: 'Jogada ensaiada: {nome} rola e o {comp} bate rasteiro. Gol!', erro: 'A barreira sai rápido e bloqueia.' },
    ],
  },
  defesa: {
    para: ['zag', 'mei'],
    texto: 'O atacante deles parte em velocidade pra cima de {nome}.',
    opcoes: [
      { texto: 'Dar o bote', attrs: ['mar'], base: 0.48, efeito: 'corte', ok: 'Bote certeiro de {nome}. Bola recuperada.', erro: '{nome} se atira e o atacante passa.' },
      { texto: 'Acompanhar sem se jogar', attrs: ['vel', 'mar'], base: 0.55, efeito: 'corte', ok: '{nome} acompanha, fecha o ângulo e o chute sai fraco.', erro: 'O atacante corta pra dentro e acha o espaço.' },
      { texto: 'Falta tática', attrs: ['fis'], base: 0.85, efeito: 'corte', amarelo: 0.6, ok: '{nome} para a jogada com falta.', erro: 'A falta sai dentro da área.' },
    ],
  },
  escanteio: {
    para: ['zag'],
    texto: 'Escanteio pra nós. {nome} sobe pra área.',
    opcoes: [
      { texto: 'Atacar o primeiro pau', attrs: ['fis', 'vel'], base: 0.3, efeito: 'gol', ok: '{nome} antecipa no primeiro pau e desvia pro gol!', erro: 'O goleiro sai e soca a bola.' },
      { texto: 'Esperar no segundo pau', attrs: ['fis'], base: 0.26, efeito: 'gol', ok: 'A bola sobra no segundo pau e {nome} manda pra rede.', erro: 'A bola passa por todo mundo.' },
      { texto: 'Desviar pro meio', attrs: ['tec', 'pas'], base: 0.4, efeito: 'assist', ok: '{nome} escora de cabeça e o {comp} completa.', erro: 'O desvio sai pela linha de fundo.' },
    ],
  },
  saida: {
    para: ['zag', 'mei'],
    texto: '{nome} recebe pressionado na saída de bola.',
    opcoes: [
      { texto: 'Lançar longo', attrs: ['pas'], base: 0.42, efeito: 'assist', ok: 'Lançamento de 40 metros de {nome}. O {comp} domina e marca!', erro: 'O lançamento fica com a zaga deles.' },
      { texto: 'Sair driblando', attrs: ['tec', 'vel'], base: 0.4, efeito: 'posse', ok: '{nome} passa pelo primeiro e o time sai jogando.', erro: '{nome} perde a bola perto da área. Perigo!', perigo: 0.45 },
      { texto: 'Tocar pro lado', attrs: ['pas'], base: 0.78, efeito: 'posse', ok: 'Toque seguro de {nome}.', erro: 'O passe é interceptado.' },
    ],
  },
};

// Frases do resto do jogo. {a} é o time com a bola, {b} o outro.
export const NARRACAO = {
  meio: [
    '{a} troca passes no meio, sem pressa.',
    '{a} tenta pelo lado esquerdo, mas a bola sai.',
    'Jogo truncado no meio-campo.',
    '{a} gira a bola de um lado pro outro.',
    'Falta dura no meio. O juiz só adverte.',
    '{b} marca alto e não deixa {a} respirar.',
    'Torcida canta alto nas arquibancadas.',
  ],
  chance: [
    '{a} chega pela direita, cruza, e a zaga afasta.',
    'Chute de longe do {a}. Pra fora.',
    'Que chance do {a}! O goleiro salva com o pé.',
    '{a} acerta a trave!',
    'Cabeçada do {a} passa rente ao travessão.',
    'Escanteio para o {a}. A zaga afasta.',
  ],
  gol: [
    'Gol do {a}! Chute rasteiro, no canto.',
    'Gol do {a}! Cabeçada após escanteio.',
    'Gol do {a}! Contra-ataque rápido e finalização na saída do goleiro.',
    'Gol do {a}! Bola desviada na zaga, sem chance pro goleiro.',
    'Gol do {a}! Chute de fora da área no ângulo.',
  ],
};

// ---------- fora de campo (modo jogador) ----------
// Entre um jogo e outro, às vezes acontece alguma coisa. Cada opção mexe em moral, fama, forma, dinheiro ou atributo.
// quando: 'sempre', 'derrota' ou 'vitoria'. efeito: { moral, fama, forma, dinheiro (mil), treino, lesao, sorte: [chance, efeito] }
// Bens da vida fora de campo (aba Jogador). Preço em mil reais. Efeitos que duram:
// moral: puxa a moral de cada semana pra cima; energia: recupera mais por semana; lesao: corta a chance de lesão.
// Efeitos de uma vez: fama, torcida.
export const BENS = [
  { id: 'videogame', nome: 'Videogame novo', preco: 6, moral: 2, texto: 'Pra desligar a cabeça depois do treino.' },
  { id: 'nutricionista', nome: 'Nutricionista', preco: 45, energia: 4, texto: 'Comida certa, perna inteira no fim do jogo.' },
  { id: 'carro', nome: 'Carro esportivo', preco: 260, moral: 4, fama: 3, texto: 'Chega no treino e todo mundo olha.' },
  { id: 'fisio', nome: 'Fisioterapeuta particular', preco: 420, energia: 5, lesao: 0.45, texto: 'Menos lesão e recuperação mais rápida.' },
  { id: 'apartamento', nome: 'Apartamento perto do CT', preco: 1200, moral: 5, energia: 3, texto: 'Menos trânsito, mais descanso.' },
  { id: 'instituto', nome: 'Instituto na sua cidade', preco: 1800, torcida: 15, fama: 6, texto: 'Escolinha de futebol para a criançada do bairro.' },
  { id: 'casa', nome: 'Casa com piscina', preco: 4500, moral: 8, texto: 'A família toda junta.' },
  { id: 'jatinho', nome: 'Jatinho', preco: 22000, moral: 6, fama: 10, energia: 4, texto: 'Viagem de jogo sem cansaço.' },
];

export const EVENTOS = [
  {
    id: 'entrevista', quando: 'sempre', texto: 'Na saída do vestiário, os repórteres querem falar com você.',
    opcoes: [
      { texto: 'Elogiar o grupo', efeito: { moral: 4, fama: 1 }, fim: 'O vestiário gostou. O grupo está fechado com você.' },
      { texto: 'Dizer que merece mais minutos', efeito: { fama: 3, sorte: [0.5, { titular: 1 }, { moral: -6 }] }, fim: 'A frase rodou as redes.' },
      { texto: 'Passar reto', efeito: {}, fim: 'Sem polêmica, sem manchete.' },
    ],
  },
  {
    id: 'festa', quando: 'sempre', texto: 'Uns amigos chamam pra uma festa na véspera do próximo jogo.',
    opcoes: [
      { texto: 'Ir só um pouquinho', efeito: { moral: 6, sorte: [0.45, { forma: -12, fama: -3 }, {}] }, fim: 'A noite foi longa.' },
      { texto: 'Ficar em casa e dormir cedo', efeito: { forma: 4 }, fim: 'Corpo descansado pro próximo jogo.' },
    ],
  },
  {
    id: 'empresario', quando: 'sempre', texto: 'Um empresário oferece um contrato de imagem com uma marca de chuteira.',
    opcoes: [
      { texto: 'Aceitar', efeito: { dinheiro: 'salario2', fama: 2 }, fim: 'Seu rosto vai estar nas vitrines.' },
      { texto: 'Recusar e focar no futebol', efeito: { moral: 3 }, fim: 'Cabeça só no campo.' },
    ],
  },
  {
    id: 'extra', quando: 'sempre', texto: 'Depois do treino, o preparador físico topa ficar mais uma hora com você.',
    opcoes: [
      { texto: 'Ficar e treinar mais', efeito: { treino: 1, sorte: [0.15, { lesao: 1 }, {}] }, fim: 'Treino puxado.' },
      { texto: 'Ir pra casa descansar', efeito: { forma: 2 }, fim: 'Recuperação também é treino.' },
    ],
  },
  {
    id: 'torcida', quando: 'derrota', texto: 'Depois da derrota, a torcida protesta no portão do CT.',
    opcoes: [
      { texto: 'Ir conversar com eles', efeito: { fama: 2, sorte: [0.6, { moral: 4 }, { moral: -5 }] }, fim: 'A conversa foi tensa.' },
      { texto: 'Responder nas redes', efeito: { fama: -4, moral: 3 }, fim: 'Virou polêmica.' },
      { texto: 'Não dizer nada', efeito: { moral: -2 }, fim: 'O protesto passou.' },
    ],
  },
  {
    id: 'base', quando: 'vitoria', texto: 'Um garoto da base pede pra treinar finalização com você.',
    opcoes: [
      { texto: 'Ajudar o garoto', efeito: { moral: 5, fama: 1 }, fim: 'O garoto não para de falar de você.' },
      { texto: 'Dizer que hoje não dá', efeito: {}, fim: 'Fica pra próxima.' },
    ],
  },
  {
    id: 'comemoracao', quando: 'vitoria', texto: 'O time quer que você puxe a comemoração no vestiário.',
    opcoes: [
      { texto: 'Puxar o samba', efeito: { moral: 6 }, fim: 'Vestiário em festa.' },
      { texto: 'Comemorar quieto', efeito: { moral: 1 }, fim: 'Cada um do seu jeito.' },
    ],
  },
];
