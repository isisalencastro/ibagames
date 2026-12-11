// Regras do truco gaúcho, um contra um. Sem tela e sem sorteio escondido: recebe um estado e uma
// ação, devolve o estado novo e a lista do que aconteceu. Especificação em docs/truco.md.
// Jogador 0 é a pessoa, jogador 1 é a máquina. "Mão" é quem abre a primeira rodada.

export const NAIPES = ['e', 'p', 'o', 'c'];
export const NUMEROS = [1, 2, 3, 4, 5, 6, 7, 10, 11, 12];
export const APOSTAS_TRUCO = ['truco', 'retruco', 'vale_quatro'];

const FORCA_ESPECIAL = { e1: 14, p1: 13, e7: 12, o7: 11 };
const FORCA_COMUM = { 3: 10, 2: 9, 1: 8, 12: 7, 11: 6, 10: 5, 7: 4, 6: 3, 5: 2, 4: 1 };
const PONTOS_ENVIDO = { envido: 2, real_envido: 3 };

export function baralho() {
  return NAIPES.flatMap((k) => NUMEROS.map((n) => ({ n, k })));
}

export const forca = (c) => FORCA_ESPECIAL[c.k + c.n] ?? FORCA_COMUM[c.n];
export const mesmaCarta = (a, b) => a.n === b.n && a.k === b.k;
export const temFlor = (tres) => tres.length === 3 && tres.every((c) => c.k === tres[0].k);

const valorNoEnvido = (c) => (c.n >= 10 ? 0 : c.n);

export function pontosEnvido(tres) {
  let melhor = Math.max(...tres.map(valorNoEnvido));
  for (let i = 0; i < tres.length; i += 1) {
    for (let j = i + 1; j < tres.length; j += 1) {
      if (tres[i].k === tres[j].k) {
        melhor = Math.max(melhor, 20 + valorNoEnvido(tres[i]) + valorNoEnvido(tres[j]));
      }
    }
  }
  return melhor;
}

export const pontosFlor = (tres) => 20 + tres.reduce((s, c) => s + valorNoEnvido(c), 0);

// Vencedor da rodada: 0, 1 ou -1 (empate).
export function vencedorRodada(cartas) {
  const d = forca(cartas[0]) - forca(cartas[1]);
  if (d === 0) return -1;
  return d > 0 ? 0 : 1;
}

// Vencedor da mão, ou null enquanto não dá para saber. r = resultados das rodadas já fechadas.
export function vencedorMao(r, mao) {
  if (r.length < 2) return null;
  const [a, b, c] = r;
  if (a === -1 && b !== -1) return b;
  if (a !== -1 && (b === -1 || a === b)) return a;
  if (r.length < 3) return null;
  if (c !== -1) return c;
  return a !== -1 ? a : mao;
}

export function embaralhar(sorteio) {
  const b = baralho();
  for (let i = b.length - 1; i > 0; i -= 1) {
    const j = Math.floor(sorteio() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function darCartas(base, mao, sorteio) {
  const b = embaralhar(sorteio);
  return abrirMao(base, mao, [b.slice(0, 3), b.slice(3, 6)]);
}

function abrirMao(base, mao, cartas) {
  return {
    ...base,
    fase: 'jogando',
    mao,
    cartas: cartas.map((c) => [...c]),
    iniciais: cartas.map((c) => [...c]),
    rodadas: [{ abre: mao, cartas: [null, null], vencedor: null }],
    vezCarta: mao,
    agiu: [false, false],
    truco: { valor: 1, podeSubir: null, pendente: null },
    envido: { encerrado: false, lances: [], pendente: null, cantado: [null, null], ganhador: null },
    flor: { cantou: [false, false], pendente: null, ganhador: null },
    resumo: [],
    vencedorMao: null,
    // O que foi dito e jogado nesta mão, na ordem. Tudo público: é a memória da máquina.
    historico: [],
    pontosInicio: [...base.pontos],
  };
}

// Uma mão já repartida com estas cartas, para a máquina refazer a mão atual com o que ela imagina.
export function maoCom({ alvo, pontos, mao, cartas }) {
  return abrirMao({ versao: 1, alvo, pontos: [...pontos], vencedor: null }, mao, cartas);
}

export function novaPartida({ alvo, mao, sorteio }) {
  return darCartas({ versao: 1, alvo, pontos: [0, 0], vencedor: null }, mao, sorteio);
}

export function proximaMao(e, sorteio) {
  if (e.fase !== 'fim_mao') throw new Error('A mão ainda não acabou.');
  const base = { versao: e.versao, alvo: e.alvo, pontos: [...e.pontos], vencedor: null };
  return darCartas(base, 1 - e.mao, sorteio);
}

export const falta = (e) => e.alvo - Math.max(...e.pontos);
export const rodadaAtual = (e) => e.rodadas[e.rodadas.length - 1];

// Valor do envido se a última aposta for aceita, e se for recusada.
export function valoresEnvido(e) {
  const { lances } = e.envido;
  const somar = (xs) => xs.reduce((s, l) => s + (PONTOS_ENVIDO[l] ?? 0), 0);
  const ultimo = lances[lances.length - 1];
  return {
    aceito: ultimo === 'falta_envido' ? falta(e) : somar(lances),
    recusado: Math.max(1, somar(lances.slice(0, -1))),
  };
}

// De quem é a decisão agora. Só existe uma decisão por vez.
export function vezDe(e) {
  if (e.fase !== 'jogando') return null;
  if (e.flor.pendente) return 1 - e.flor.pendente.de;
  if (e.envido.pendente !== null) return 1 - e.envido.pendente;
  if (e.truco.pendente) return 1 - e.truco.pendente.de;
  return e.vezCarta;
}

const jaJogou = (e, j) => e.rodadas[0].cartas[j] !== null;

function subidasEnvido(lances) {
  const quantos = (l) => lances.filter((x) => x === l).length;
  if (lances.includes('falta_envido')) return [];
  const s = [];
  if (quantos('envido') < 2 && quantos('real_envido') === 0) s.push('envido');
  if (quantos('real_envido') === 0) s.push('real_envido');
  s.push('falta_envido');
  return s;
}

// Ações permitidas. Carta vai como { tipo: 'carta', i }, o resto só com o tipo.
export function acoesDe(e, j) {
  if (vezDe(e) !== j) return [];

  if (e.flor.pendente) {
    const { tipo } = e.flor.pendente;
    if (tipo === 'flor') return ['contraflor', 'contraflor_resto', 'achico'];
    if (tipo === 'contraflor') return ['quero', 'contraflor_resto', 'achico'];
    return ['quero', 'achico'];
  }

  // A flor é obrigatória: quem tem canta antes de qualquer outra coisa.
  if (temFlor(e.iniciais[j]) && !e.flor.cantou[j]) return ['flor'];

  if (e.envido.pendente !== null) {
    return ['quero', 'nao_quero', ...subidasEnvido(e.envido.lances)];
  }

  // O envido vem primeiro: cabe até em resposta ao truco, se a pessoa ainda não jogou carta.
  const cabeEnvido = !e.envido.encerrado && !jaJogou(e, j) && e.rodadas.length === 1 && e.truco.valor === 1;
  const envidos = cabeEnvido ? subidasEnvido([]) : [];

  if (e.truco.pendente) {
    const proxima = APOSTAS_TRUCO[e.truco.pendente.nivel - 1];
    const respostas = ['quero', 'nao_quero', ...(proxima ? [proxima] : [])];
    return e.truco.pendente.nivel === 2 ? [...respostas, ...envidos] : respostas;
  }

  const podeTruco = e.truco.valor < 4 && (e.truco.podeSubir === null || e.truco.podeSubir === j);
  return [
    ...e.cartas[j].map((_, i) => ({ tipo: 'carta', i })),
    ...envidos,
    ...(podeTruco ? [APOSTAS_TRUCO[e.truco.valor - 1]] : []),
    'baralho',
  ];
}

export function agir(estado, j, acao) {
  const tipo = typeof acao === 'string' ? acao : acao.tipo;
  const permitida = acoesDe(estado, j).some((a) => (
    typeof a === 'string' ? a === tipo : tipo === 'carta' && a.i === acao.i));
  if (!permitida) throw new Error(`Ação fora da regra: ${tipo} do jogador ${j}.`);

  const e = structuredClone(estado);
  return { estado: e, eventos: aplicar(e, j, acao) };
}

// Cópia rápida, para a máquina simular muitas mãos por segundo.
export function copiar(e) {
  return {
    ...e,
    pontos: [...e.pontos],
    cartas: [[...e.cartas[0]], [...e.cartas[1]]],
    rodadas: e.rodadas.map((r) => ({ ...r, cartas: [...r.cartas] })),
    agiu: [...e.agiu],
    truco: { ...e.truco },
    envido: { ...e.envido, lances: [...e.envido.lances], cantado: [...e.envido.cantado] },
    flor: { ...e.flor, cantou: [...e.flor.cantou] },
    resumo: [...e.resumo],
    historico: [...e.historico],
  };
}

// Muda o próprio estado recebido e não confere a regra: quem chama já escolheu entre acoesDe.
export function aplicar(e, j, acao) {
  const tipo = typeof acao === 'string' ? acao : acao.tipo;
  const eventos = [];
  const outro = 1 - j;
  e.agiu[j] = true;
  e.historico.push({ quem: j, tipo, carta: tipo === 'carta' ? e.cartas[j][acao.i] : null });

  const pontuar = (quem, valor, motivo) => {
    e.pontos[quem] = Math.min(e.alvo, e.pontos[quem] + valor);
    e.resumo.push({ quem, valor, motivo });
    eventos.push({ tipo: 'pontos', quem, valor, motivo });
    if (e.pontos[quem] >= e.alvo) {
      e.fase = 'fim_partida';
      e.vencedor = quem;
      eventos.push({ tipo: 'fim_partida', quem });
    }
  };

  const fecharMao = (quem, motivo) => {
    e.vencedorMao = quem;
    e.truco.pendente = null;
    pontuar(quem, e.truco.valor, motivo);
    if (e.fase === 'jogando') e.fase = 'fim_mao';
    eventos.push({ tipo: 'fim_mao', quem, motivo });
  };

  const compararFlor = (valor) => {
    const p = e.iniciais.map(pontosFlor);
    const quem = p[0] === p[1] ? e.mao : Number(p[1] > p[0]);
    e.flor.pendente = null;
    e.flor.ganhador = quem;
    eventos.push({ tipo: 'flor_comparada', pontos: p, quem });
    pontuar(quem, valor, 'flor');
  };

  const compararEnvido = () => {
    const valor = valoresEnvido(e).aceito;
    const p = e.iniciais.map(pontosEnvido);
    const m = e.mao;
    const quem = p[0] === p[1] ? m : Number(p[1] > p[0]);
    // O mão canta primeiro. Se o outro não passa, diz "são boas" e não conta quanto tinha.
    e.envido.cantado[m] = p[m];
    if (quem !== m) e.envido.cantado[quem] = p[quem];
    e.envido.ganhador = quem;
    e.envido.pendente = null;
    e.envido.encerrado = true;
    eventos.push({ tipo: 'envido_comparado', cantado: [...e.envido.cantado], quem, mao: m });
    pontuar(quem, valor, 'envido');
  };

  eventos.push({ tipo: 'acao', quem: j, acao: tipo });

  if (tipo === 'carta') {
    const [c] = e.cartas[j].splice(acao.i, 1);
    const r = rodadaAtual(e);
    r.cartas[j] = c;
    eventos[0].carta = c;
    if (r.cartas[outro] === null) {
      e.vezCarta = outro;
    } else {
      r.vencedor = vencedorRodada(r.cartas);
      eventos.push({ tipo: 'rodada', quem: r.vencedor, numero: e.rodadas.length });
      const v = vencedorMao(e.rodadas.map((x) => x.vencedor), e.mao);
      if (v !== null) {
        fecharMao(v, 'mao');
      } else {
        const abre = r.vencedor === -1 ? r.abre : r.vencedor;
        e.rodadas.push({ abre, cartas: [null, null], vencedor: null });
        e.vezCarta = abre;
      }
    }
  } else if (tipo === 'baralho') {
    fecharMao(outro, 'baralho');
  } else if (tipo === 'flor') {
    e.flor.cantou[j] = true;
    e.envido.encerrado = true;
    e.envido.pendente = null;
    e.envido.lances = [];
    if (temFlor(e.iniciais[outro]) && !jaJogou(e, outro)) {
      e.flor.pendente = { de: j, tipo: 'flor' };
    } else {
      e.flor.ganhador = j;
      pontuar(j, 3, 'flor');
    }
  } else if (e.flor.pendente) {
    const { tipo: anterior, de } = e.flor.pendente;
    e.flor.cantou[j] = true;
    if (tipo === 'achico') {
      e.flor.pendente = null;
      e.flor.ganhador = de;
      pontuar(de, 4, 'flor');
    } else if (tipo === 'quero') {
      compararFlor(anterior === 'contraflor_resto' ? 6 + falta(e) : 6);
    } else {
      e.flor.pendente = { de: j, tipo };
    }
  } else if (tipo === 'envido' || tipo === 'real_envido' || tipo === 'falta_envido') {
    e.envido.lances.push(tipo);
    e.envido.pendente = j;
  } else if (APOSTAS_TRUCO.includes(tipo)) {
    // Subir uma aposta pendente é aceitar e propor a seguinte.
    const nivel = APOSTAS_TRUCO.indexOf(tipo) + 2;
    if (e.truco.pendente) e.truco.valor = e.truco.pendente.nivel;
    e.truco.pendente = { de: j, nivel };
  } else if (e.envido.pendente !== null) {
    if (tipo === 'quero') {
      compararEnvido();
    } else {
      const { recusado } = valoresEnvido(e);
      e.envido.pendente = null;
      e.envido.encerrado = true;
      pontuar(outro, recusado, 'envido_recusado');
    }
  } else if (tipo === 'quero') {
    e.truco.valor = e.truco.pendente.nivel;
    e.truco.podeSubir = j;
    e.truco.pendente = null;
    e.envido.encerrado = true;
  } else {
    e.truco.valor = e.truco.pendente.nivel - 1;
    fecharMao(outro, 'truco_recusado');
  }

  return eventos;
}

// O que o jogador j tem direito de saber. A máquina só recebe isto, nunca o estado inteiro.
export function visaoDe(e, j) {
  const o = 1 - j;
  const { cantado, ganhador } = e.envido;
  return {
    eu: j,
    alvo: e.alvo,
    pontos: [...e.pontos],
    mao: e.mao,
    cartas: structuredClone(e.cartas[j]),
    iniciais: structuredClone(e.iniciais[j]),
    rodadas: structuredClone(e.rodadas),
    truco: structuredClone(e.truco),
    envido: {
      lances: [...e.envido.lances],
      pendente: e.envido.pendente,
      ...(e.envido.pendente !== null ? valoresEnvido(e) : {}),
    },
    // Só o que foi dito em voz alta sobre a mão do outro.
    outro: {
      envido: cantado[o],
      disseSaoBoas: ganhador === j && cantado[o] === null,
      flor: e.flor.cantou[o],
      semFlor: e.agiu[o] && !e.flor.cantou[o],
    },
    florPendente: e.flor.pendente?.tipo ?? null,
    falta: falta(e),
    historico: structuredClone(e.historico),
    pontosInicio: [...e.pontosInicio],
    acoes: acoesDe(e, j),
  };
}
