// Dados do Camisa 10: ligas, clubes, nomes e os lances em que quem joga decide.
// Todos os clubes são inventados. Nenhum nome, escudo ou cor de clube real.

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
const C = (liga, lista) => lista.map(([nome, sigla, cor1, cor2, forca]) => ({ id: `${liga}-${sigla.toLowerCase()}`, liga, nome, sigla, cor1, cor2, forca }));

export const CLUBES = [
  ...C('br-b', [
    ['Capivara FC', 'CAP', '#2F7D4F', '#F6B73C', 47],
    ['Atlético Ventania', 'VEN', '#6A4FB3', '#FFFFFF', 49],
    ['União do Vale', 'UNI', '#185CB6', '#FFFFFF', 51],
    ['Ferroviário Central', 'FER', '#B8371F', '#1D1B2C', 52],
    ['Real Mangue', 'MAN', '#0F8A8A', '#FFFFFF', 53],
    ['Pampa FC', 'PAM', '#1D1B2C', '#F6B73C', 54],
    ['Sertão AC', 'SER', '#C46A1A', '#FFFFFF', 55],
    ['Ipê EC', 'IPE', '#E0B21A', '#1D1B2C', 57],
    ['Maré Alta FC', 'MAR', '#1E6FB8', '#9CC3F5', 58],
    ['Mineiros da Serra', 'MIN', '#3A3A3A', '#FFFFFF', 60],
  ]),
  ...C('br-a', [
    ['Bandeirante EC', 'BAN', '#7A1F2B', '#FFFFFF', 61],
    ['Tropical AC', 'TRP', '#16A34A', '#FDE047', 63],
    ['Nacional Ribeirinho', 'RIB', '#0E7490', '#FFFFFF', 64],
    ['Corsários FC', 'CRS', '#111827', '#FFFFFF', 66],
    ['Esporte Clube Litoral', 'LIT', '#2563EB', '#FACC15', 67],
    ['Atlético Cerrado', 'CER', '#B45309', '#1D1B2C', 69],
    ['Imperial do Sul', 'IMP', '#1E3A8A', '#FFFFFF', 70],
    ['Sport Aurora', 'AUR', '#DC2626', '#111827', 72],
    ['Leões do Planalto', 'LEO', '#15803D', '#FFFFFF', 74],
    ['Trovão FC', 'TRO', '#B91C1C', '#FFFFFF', 76],
  ]),
  ...C('ar', [
    ['Rosales FC', 'ROS', '#BE185D', '#FFFFFF', 60],
    ['Club Atlético Pingüino', 'PIN', '#0F172A', '#E2E8F0', 62],
    ['Juventud Riojana', 'RIO', '#65A30D', '#FFFFFF', 63],
    ['Ferro Patagonia', 'PAT', '#0369A1', '#FFFFFF', 65],
    ['Defensores del Plata', 'PLA', '#94A3B8', '#1E3A8A', 66],
    ['Sportivo Tango', 'TAN', '#9F1239', '#FDE68A', 68],
    ['Unión Andina', 'AND', '#1D4ED8', '#FACC15', 70],
    ['Estrella Austral', 'AUS', '#38BDF8', '#FFFFFF', 71],
    ['Club Atlético Malbec', 'MAL', '#581C87', '#FFFFFF', 73],
    ['Deportivo Pampero', 'PMP', '#1D1B2C', '#38BDF8', 75],
  ]),
  ...C('pt', [
    ['Atlético Galo', 'GAL', '#1D1B2C', '#DC2626', 64],
    ['Gaivotas FC', 'GAI', '#E2E8F0', '#0369A1', 66],
    ['Desportivo Minho', 'MNH', '#15803D', '#FFFFFF', 67],
    ['Clube Naval', 'NAV', '#1E3A8A', '#E2E8F0', 69],
    ['União Algarvia', 'ALG', '#EA580C', '#FFFFFF', 70],
    ['Estrela Lusitana', 'LUS', '#B91C1C', '#16A34A', 72],
    ['Vitória do Tejo', 'TEJ', '#7C3AED', '#FFFFFF', 74],
    ['FC Caravela', 'CAR', '#0F766E', '#FDE047', 76],
    ['Académica do Douro', 'DOU', '#111827', '#FFFFFF', 78],
    ['Sporting Atlântico', 'ATL', '#2563EB', '#FFFFFF', 80],
  ]),
  ...C('it', [
    ['Stella Alpina', 'ALP', '#E2E8F0', '#15803D', 69],
    ['Calcio Etna', 'ETN', '#B91C1C', '#1D1B2C', 71],
    ['Pro Adriatico', 'ADR', '#0EA5E9', '#FFFFFF', 72],
    ['Real Sicilia', 'SIC', '#F59E0B', '#B91C1C', 74],
    ['FC Dolomiti', 'DOL', '#475569', '#FFFFFF', 75],
    ['Unione Toscana', 'TOS', '#7E22CE', '#FFFFFF', 77],
    ['Sporting Tirreno', 'TIR', '#1D4ED8', '#1D1B2C', 79],
    ['Virtus Aurelia', 'AUE', '#991B1B', '#FACC15', 81],
    ['AC Laguna', 'LAG', '#111827', '#3B82F6', 83],
    ['Atletico Vesuvio', 'VES', '#38BDF8', '#FFFFFF', 86],
  ]),
  ...C('es', [
    ['Galicia Atlántica', 'GLC', '#38BDF8', '#FFFFFF', 70],
    ['Racing Aragón', 'ARA', '#FDE047', '#B91C1C', 72],
    ['Sporting Meseta', 'MES', '#A16207', '#FFFFFF', 73],
    ['CF Mediterráneo', 'MED', '#1D4ED8', '#FFFFFF', 75],
    ['Club Toro Bravo', 'TOR', '#7F1D1D', '#FFFFFF', 77],
    ['Unión Andaluz', 'ADZ', '#15803D', '#FFFFFF', 79],
    ['Deportivo Faro', 'FAR', '#1E3A8A', '#F59E0B', 81],
    ['Ciudad Dorada CF', 'DOR', '#CA8A04', '#111827', 83],
    ['Atlético Sierra', 'SIE', '#DC2626', '#FFFFFF', 85],
    ['Real Armada', 'ARM', '#F8FAFC', '#6D28D9', 88],
  ]),
  ...C('en', [
    ['Thornbury Forest', 'THO', '#166534', '#FFFFFF', 71],
    ['Ironside Town', 'IRO', '#334155', '#F59E0B', 72],
    ['Westvale Albion', 'WES', '#1D4ED8', '#FFFFFF', 74],
    ['Ashford Rovers', 'ASH', '#0F172A', '#FFFFFF', 76],
    ['Blackmoor Wanderers', 'BLA', '#F97316', '#111827', 78],
    ['Riverside FC', 'RIV', '#0EA5E9', '#1E3A8A', 80],
    ['Harborough Athletic', 'HAR', '#7C2D12', '#38BDF8', 82],
    ['Northgate FC', 'NOR', '#DC2626', '#FFFFFF', 84],
    ['Redcliffe City', 'RED', '#7DD3FC', '#FFFFFF', 86],
    ['Kingsbridge United', 'KIN', '#B91C1C', '#FDE047', 89],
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
