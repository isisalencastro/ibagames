// Como a máquina decide. Entra só a visão dela (visaoDe), nunca as suas cartas.
//
// 1. politica(): um jogador de truco simples, que olha as próprias cartas e responde com chances.
// 2. suspeitas(): as mãos que você pode ter, pesadas pelo que você apostou e jogou até aqui.
// 3. decidir(): para cada opção, joga o resto da mão muitas vezes contra essas mãos e fica com a que
//    mais aumenta a chance de vencer a partida (não a mão: o placar conta).
import {
  acoesDe, aplicar, APOSTAS_TRUCO, baralho, copiar, forca, maoCom, mesmaCarta, pontosEnvido, pontosFlor, temFlor,
  valoresEnvido, vencedorMao, vezDe,
} from './regras.js?v=20261211b';

// amostras: quantas mãos ela simula por opção (0 = joga só pela intuição de politica()).
// Acima de umas 100 ela quase não melhora; abaixo de 20 ela erra o bastante para perder mais.
// ousadia: quanto ela aceita perder de chance para apostar em vez de ficar quieta.
export const PERFIS = {
  nico: { amostras: 0, ousadia: 0 },
  bento: { amostras: 12, ousadia: 0 },
  zila: { amostras: 160, ousadia: 0.006 },
};

const curva = (x, meio, largura) => 1 / (1 + Math.exp((meio - x) / largura));
const tipoDe = (a) => (typeof a === 'string' ? a : a.tipo);

// ---------- quanto valem as cartas contra uma mão qualquer ----------

// Mãos de referência, sempre as mesmas, só com a força das cartas.
const REFERENCIA = (() => {
  let x = 77;
  const acaso = () => { x = (x * 48271) % 2147483647; return x / 2147483647; };
  const forcas = baralho().map(forca);
  return Array.from({ length: 64 }, () => {
    const resto = [...forcas];
    return [0, 1, 2].map(() => resto.splice(Math.floor(acaso() * resto.length), 1)[0]);
  });
})();

// Com as duas mãos abertas, quem ganha se os dois jogarem certo? 1 = jogador 0.
// mesa é a força da carta que espera resposta, ou null.
function resolver(maos, resultados, abre, mesa, vez, mao) {
  const ganhou = 1 - vez;
  for (let i = 0; i < maos[vez].length; i += 1) {
    const sobra = maos[vez].filter((_, x) => x !== i);
    const novas = vez === 0 ? [sobra, maos[1]] : [maos[0], sobra];
    if (depoisDaCarta(novas, resultados, abre, mesa, vez, mao, maos[vez][i]) === ganhou) return ganhou;
  }
  return 1 - ganhou;
}

function depoisDaCarta(maos, resultados, abre, mesa, vez, mao, f) {
  if (mesa === null) return resolver(maos, resultados, abre, f, 1 - vez, mao);
  let quem = -1;
  if (f !== mesa) quem = f > mesa ? vez : 1 - vez;
  const novos = [...resultados, quem];
  const fim = vencedorMao(novos, mao);
  if (fim !== null) return 1 - fim;
  const proximo = quem === -1 ? abre : quem;
  return resolver(maos, novos, proximo, null, proximo, mao);
}

const lembradas = new Map();

// Retrato da mão do ponto de vista de quem decide: ele vira o jogador 0.
function retrato(e, j) {
  const meu = (x) => (x === -1 || x === j ? Math.min(x, 0) : 1);
  const r = e.rodadas[e.rodadas.length - 1];
  const resultados = e.rodadas.filter((x) => x.vencedor !== null).map((x) => meu(x.vencedor));
  return {
    minhas: e.cartas[j].map(forca),
    quantasDele: e.cartas[1 - j].length,
    resultados,
    abre: meu(r.abre),
    minhaNaMesa: r.cartas[j] && forca(r.cartas[j]),
    deleNaMesa: r.cartas[1 - j] && forca(r.cartas[1 - j]),
    mao: meu(e.mao),
  };
}

// Chance de ganhar a mão. Com `carta`, a chance depois de jogar a carta dessa posição.
function chanceDaMao(q, carta = null) {
  const minhas = carta === null ? [...q.minhas].sort((a, b) => a - b) : q.minhas.filter((_, i) => i !== carta);
  if (carta !== null) minhas.sort((a, b) => a - b);
  const f = carta === null ? null : q.minhas[carta];
  const chave = `${minhas}|${q.quantasDele}|${q.resultados}|${q.abre}|${q.minhaNaMesa}|${q.deleNaMesa}|${q.mao}|${f}`;
  const pronta = lembradas.get(chave);
  if (pronta !== undefined) return pronta;
  let soma = 0;
  for (const tres of REFERENCIA) {
    const maos = [minhas, tres.slice(0, q.quantasDele)];
    if (f !== null) soma += depoisDaCarta(maos, q.resultados, q.abre, q.deleNaMesa, 0, q.mao, f);
    else if (q.minhaNaMesa) soma += resolver(maos, q.resultados, q.abre, q.minhaNaMesa, 1, q.mao);
    else soma += resolver(maos, q.resultados, q.abre, q.deleNaMesa, 0, q.mao);
  }
  const p = soma / REFERENCIA.length;
  lembradas.set(chave, p);
  return p;
}

// Quantas mãos do baralho fazem cada pontuação, para saber quantas a minha vence.
const TABELAS = (() => {
  const envido = new Array(60).fill(0);
  const flor = new Array(60).fill(0);
  const b = baralho();
  for (let i = 0; i < 40; i += 1) {
    for (let k = i + 1; k < 40; k += 1) {
      for (let m = k + 1; m < 40; m += 1) {
        const tres = [b[i], b[k], b[m]];
        if (temFlor(tres)) flor[pontosFlor(tres)] += 1;
        else envido[pontosEnvido(tres)] += 1;
      }
    }
  }
  return { envido, flor };
})();

function chanceDePontos(tabela, pontos, souMao) {
  let total = 0;
  let venco = 0;
  tabela.forEach((n, p) => {
    total += n;
    if (p < pontos || (p === pontos && souMao)) venco += n;
  });
  return venco / total;
}

// ---------- o jogador simples ----------

// Quanto a mão precisa passar do ponto de empate para pagar uma aposta. Ajustado em partidas medidas.
const FOLGA = { envido: 0.18, falta: 0.24, truco: 0.12 };

// Devolve [[ação, chance], ...]. Lê só as cartas de j e o que está na mesa.
function politica(e, j) {
  const acoes = acoesDe(e, j);
  if (acoes.length === 1) return [[acoes[0], 1]];
  const pode = (a) => acoes.includes(a);
  const o = 1 - j;
  const souMao = e.mao === j;
  const eleFechaCom = (valor) => e.pontos[o] + valor >= e.alvo;
  const saida = [];
  let resta = 1;
  const reservar = (a, chance) => {
    if (!pode(a) || chance <= 0) return;
    saida.push([a, resta * chance]);
    resta *= 1 - chance;
  };
  const fechar = (a) => { saida.push([a, resta]); return saida; };

  if (e.flor.pendente) {
    const p = chanceDePontos(TABELAS.flor, pontosFlor(e.iniciais[j]), souMao);
    reservar('contraflor_resto', curva(p, 0.92, 0.03));
    reservar('contraflor', eleFechaCom(4) ? 1 : curva(p, 0.55, 0.08));
    reservar('quero', eleFechaCom(4) ? 1 : curva(p, 0.5, 0.08));
    return fechar('achico');
  }

  const envido = () => chanceDePontos(TABELAS.envido, pontosEnvido(e.iniciais[j]), souMao);
  if (e.envido.pendente !== null) {
    const p = envido();
    const { aceito, recusado } = valoresEnvido(e);
    reservar('falta_envido', 0.5 * curva(p, 0.96, 0.015));
    reservar('real_envido', 0.5 * curva(p, 0.9, 0.03));
    // O ponto em que pagar empata, mais uma folga: quem aposta costuma ter.
    const meio = (aceito - recusado) / (2 * aceito)
      + (e.envido.lances.includes('falta_envido') ? FOLGA.falta : FOLGA.envido);
    reservar('quero', eleFechaCom(recusado) ? 1 : curva(p, meio, 0.06));
    return fechar('nao_quero');
  }
  if (pode('envido')) {
    const p = envido();
    reservar('falta_envido', 0.1 * curva(p, 0.95, 0.02));
    reservar('real_envido', 0.25 * curva(p, 0.88, 0.04));
    reservar('envido', 0.05 + 0.75 * curva(p, 0.66, 0.06));
  }

  const proxima = APOSTAS_TRUCO.find(pode);
  const q = retrato(e, j);
  const p = chanceDaMao(q);
  if (e.truco.pendente) {
    const { nivel } = e.truco.pendente;
    const fecho = eleFechaCom(nivel - 1);
    if (proxima && e.pontos[j] + nivel < e.alvo) reservar(proxima, fecho ? 0.9 : 0.03 + 0.6 * curva(p, 0.86, 0.05));
    reservar('quero', fecho ? 1 : curva(p, 1 / (2 * nivel) + FOLGA.truco, 0.06));
    return fechar('nao_quero');
  }
  if (proxima && e.pontos[j] + e.truco.valor < e.alvo) {
    reservar(proxima, 0.04 + 0.6 * curva(p, 0.64 + (e.truco.valor - 1) * 0.1, 0.06));
  }

  // Entre cartas que rendem quase o mesmo, gasta a mais fraca.
  const pesos = q.minhas.map((f, i) => Math.exp((chanceDaMao(q, i) - f * 0.006) / 0.035));
  const total = pesos.reduce((s, x) => s + x, 0);
  pesos.forEach((x, i) => saida.push([{ tipo: 'carta', i }, (resta * x) / total]));
  return saida;
}

function sortear(opcoes, sorteio) {
  let x = sorteio();
  for (const [a, p] of opcoes) {
    x -= p;
    if (x <= 0) return a;
  }
  return opcoes[opcoes.length - 1][0];
}

// ---------- o que você pode ter ----------

// Refaz a mão atual desde o começo com as cartas imaginadas. Devolve o estado de agora e quanto
// as suas jogadas combinam com essas cartas.
function refazer(v, tres, medir) {
  const cartas = v.eu === 0 ? [v.iniciais, tres] : [tres, v.iniciais];
  const e = maoCom({ alvo: v.alvo, pontos: v.pontosInicio, mao: v.mao, cartas });
  let peso = 1;
  for (const h of v.historico) {
    const acao = h.tipo === 'carta'
      ? { tipo: 'carta', i: e.cartas[h.quem].findIndex((c) => mesmaCarta(c, h.carta)) } : h.tipo;
    if (medir && h.quem !== v.eu) {
      const achada = politica(e, h.quem).find(([a]) => tipoDe(a) === h.tipo && a.i === acao.i);
      // Gente de verdade foge do esperado: nenhuma jogada zera uma suspeita.
      peso *= 0.06 + 0.94 * (achada ? achada[1] : 0);
    }
    aplicar(e, h.quem, acao);
  }
  return { e, peso };
}

// Todas as mãos que não contradizem o que já foi mostrado ou dito.
function possiveis(v) {
  const jogadas = v.rodadas.map((r) => r.cartas[1 - v.eu]).filter(Boolean);
  const vistas = [...v.iniciais, ...jogadas];
  const livres = baralho().filter((c) => !vistas.some((x) => mesmaCarta(x, c)));
  const meuEnvido = pontosEnvido(v.iniciais);
  // Se eu cantei flor e o outro não respondeu com a dele, é porque não tem.
  const euCantei = v.historico.some((h) => h.quem === v.eu && h.tipo === 'flor');
  const semFlor = !v.outro.flor && (v.outro.semFlor || euCantei);
  const combina = (tres) => {
    const flor = temFlor(tres);
    if ((v.outro.flor && !flor) || (semFlor && flor)) return false;
    if (v.outro.envido !== null) return pontosEnvido(tres) === v.outro.envido;
    return !(v.outro.disseSaoBoas && pontosEnvido(tres) > meuEnvido);
  };
  const saida = [];
  const completar = (tres, de) => {
    if (tres.length === 3) {
      if (combina(tres)) saida.push(tres);
      return;
    }
    for (let i = de; i < livres.length; i += 1) completar([...tres, livres[i]], i + 1);
  };
  completar(jogadas, 0);
  return saida;
}

function suspeitas(v, quantas, sorteio) {
  const todas = possiveis(v);
  const olhadas = Math.min(todas.length, quantas * 2);
  const mesas = [];
  let total = 0;
  for (let t = 0; t < olhadas; t += 1) {
    const k = t + Math.floor(sorteio() * (todas.length - t));
    [todas[t], todas[k]] = [todas[k], todas[t]];
    const m = refazer(v, todas[t], true);
    total += m.peso;
    mesas.push(m);
  }
  // Sorteio em passos iguais: as mãos mais prováveis aparecem mais vezes.
  const saida = [];
  let soma = 0;
  let k = -1;
  const inicio = sorteio();
  for (let t = 0; t < quantas; t += 1) {
    const ponto = ((t + inicio) / quantas) * total;
    while (soma <= ponto && k < mesas.length - 1) { k += 1; soma += mesas[k].peso; }
    saida.push(mesas[k].e);
  }
  return saida;
}

// ---------- a decisão ----------

// Chance de vencer a partida faltando a pontos para mim e b para o outro, com mãos que rendem
// de 1 a 6 pontos para um dos dois lados.
const RENDE = [0.35, 0.25, 0.18, 0.12, 0.06, 0.04];
const chancePartida = (() => {
  const t = [];
  for (let a = 0; a <= 24; a += 1) {
    t.push([]);
    for (let b = 0; b <= 24; b += 1) {
      if (a === 0 || b === 0) t[a].push(a === 0 ? 1 : 0);
      else t[a].push(RENDE.reduce((s, p, i) => s + (p / 2) * (t[Math.max(0, a - i - 1)][b] + t[a][Math.max(0, b - i - 1)]), 0));
    }
  }
  return (a, b) => t[a][b];
})();

function jogarAteOFim(e, eu, sorteio) {
  while (e.fase === 'jogando') {
    const j = vezDe(e);
    aplicar(e, j, sortear(politica(e, j), sorteio));
  }
  return chancePartida(e.alvo - e.pontos[eu], e.alvo - e.pontos[1 - eu]);
}

const APOSTAS = [...APOSTAS_TRUCO, 'envido', 'real_envido', 'falta_envido'];

// limite: teto em milissegundos, para celular lento não travar.
export function decidir(v, perfil, sorteio, limite = Infinity) {
  const acoes = v.acoes.filter((a) => a !== 'baralho');
  if (acoes.length === 1) return acoes[0];
  if (!perfil.amostras) return sortear(politica(refazer(v, possiveis(v)[0], false).e, v.eu), sorteio);

  const comeco = performance.now();
  const soma = acoes.map(() => 0);
  const mesas = suspeitas(v, perfil.amostras, sorteio);
  // Fora de ordem, para um corte por tempo não favorecer um tipo de mão.
  for (let t = mesas.length - 1; t > 0; t -= 1) {
    const k = Math.floor(sorteio() * (t + 1));
    [mesas[t], mesas[k]] = [mesas[k], mesas[t]];
  }
  let feitas = 0;
  for (const mesa of mesas) {
    acoes.forEach((a, i) => {
      const e = copiar(mesa);
      aplicar(e, v.eu, a);
      soma[i] += jogarAteOFim(e, v.eu, sorteio);
    });
    feitas += 1;
    if (feitas >= 24 && performance.now() - comeco > limite) break;
  }
  const nota = acoes.map((a, i) => soma[i] / feitas + (APOSTAS.includes(a) ? perfil.ousadia : 0)
    - (a.tipo === 'carta' ? forca(v.cartas[a.i]) * 0.0003 : 0));
  return acoes[nota.indexOf(Math.max(...nota))];
}
