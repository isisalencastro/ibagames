// Truco gaúcho em equipe: duplas (4 jogadores) ou trios (6 jogadores). Sem tela.
// Lugares 0..n-1 em volta da mesa, no sentido em que se joga. Lugar 0 é a pessoa.
// Equipe = lugar % 2: a equipe 0 (nós) são os lugares pares, a 1 (eles) os ímpares.
// Regras como no um contra um (js/truco/regras.js), com o que muda em equipe:
//  - a rodada é da equipe que jogou a carta mais alta; carta igual de equipes diferentes é parda;
//  - quem responde a uma aposta é o adversário seguinte na mesa;
//  - no envido conta o melhor de cada equipe, e no empate ganha quem está mais perto do mão;
//  - flor: cada flor cantada vale 3; se as duas equipes cantam, a de flor maior leva mais 3 (flor contra flor).
import {
  APOSTAS_TRUCO, embaralhar, forca, pontosEnvido, pontosFlor, temFlor, vencedorMao,
} from './regras.js?v=57acef4d';

const PONTOS_ENVIDO = { envido: 2, real_envido: 3 };
export const equipe = (s) => s % 2;
const seguinte = (e, s) => (s + 1) % e.n;

export function novaPartidaEquipes({ n, alvo, mao = 0, sorteio }) {
  return darCartas({ n, alvo, pontos: [0, 0], vencedor: null }, mao, sorteio);
}

export function proximaMaoEquipes(e, sorteio) {
  return darCartas({ n: e.n, alvo: e.alvo, pontos: [...e.pontos], vencedor: null }, seguinte(e, e.mao), sorteio);
}

function darCartas(base, mao, sorteio) {
  const b = embaralhar(sorteio);
  const cartas = Array.from({ length: base.n }, (_, i) => b.slice(i * 3, i * 3 + 3));
  return {
    ...base,
    fase: 'jogando',
    mao,
    cartas: cartas.map((c) => [...c]),
    iniciais: cartas.map((c) => [...c]),
    rodadas: [{ abre: mao, cartas: Array(base.n).fill(null), vencedor: null, ganhou: null }],
    vezCarta: mao,
    jogou: Array(base.n).fill(false),
    truco: { valor: 1, podeSubir: null, pendente: null },
    envido: { encerrado: false, lances: [], pendente: null, ganhador: null, cantos: [] },
    flor: { cantou: Array(base.n).fill(false), equipes: [false, false], ganhador: null },
    sinais: Array(base.n).fill(null),
    vencedorMao: null,
    resumo: [],
  };
}

export const faltaEquipes = (e) => e.alvo - Math.max(...e.pontos);
export const rodadaAtualEquipes = (e) => e.rodadas[e.rodadas.length - 1];

export function valoresEnvidoEquipes(e) {
  const { lances } = e.envido;
  const somar = (xs) => xs.reduce((s, l) => s + (PONTOS_ENVIDO[l] ?? 0), 0);
  const ultimo = lances[lances.length - 1];
  return { aceito: ultimo === 'falta_envido' ? faltaEquipes(e) : somar(lances), recusado: Math.max(1, somar(lances.slice(0, -1))) };
}

export function vezDeEquipes(e) {
  if (e.fase !== 'jogando') return null;
  if (e.envido.pendente) return e.envido.pendente.responde;
  if (e.truco.pendente) return e.truco.pendente.responde;
  return e.vezCarta;
}

function subidas(lances) {
  const quantos = (l) => lances.filter((x) => x === l).length;
  if (lances.includes('falta_envido')) return [];
  const s = [];
  if (quantos('envido') < 2 && quantos('real_envido') === 0) s.push('envido');
  if (quantos('real_envido') === 0) s.push('real_envido');
  s.push('falta_envido');
  return s;
}

const algumaFlor = (e) => e.flor.cantou.some(Boolean);

export function acoesEquipes(e, s) {
  if (vezDeEquipes(e) !== s) return [];
  if (temFlor(e.iniciais[s]) && !e.flor.cantou[s] && !e.jogou[s]) return ['flor'];
  if (e.envido.pendente) return ['quero', 'nao_quero', ...subidas(e.envido.lances)];
  const cabeEnvido = !e.envido.encerrado && !algumaFlor(e) && !e.jogou[s] && e.rodadas.length === 1 && e.truco.valor === 1;
  const envidos = cabeEnvido ? subidas([]) : [];
  if (e.truco.pendente) {
    const proxima = APOSTAS_TRUCO[e.truco.pendente.nivel - 1];
    const resp = ['quero', 'nao_quero', ...(proxima ? [proxima] : [])];
    return e.truco.pendente.nivel === 2 ? [...resp, ...envidos] : resp;
  }
  const podeTruco = e.truco.valor < 4 && (e.truco.podeSubir === null || e.truco.podeSubir === equipe(s));
  return [...e.cartas[s].map((_, i) => ({ tipo: 'carta', i })), ...envidos, ...(podeTruco ? [APOSTAS_TRUCO[e.truco.valor - 1]] : []), 'baralho'];
}

// Quem leva o empate (no envido e na flor): o primeiro da lista a partir do mão.
function ordemDesdeMao(e) {
  return Array.from({ length: e.n }, (_, i) => (e.mao + i) % e.n);
}

export function agirEquipes(e0, s, acao) {
  const tipo = typeof acao === 'string' ? acao : acao.tipo;
  const ok = acoesEquipes(e0, s).some((a) => (typeof a === 'string' ? a === tipo : tipo === 'carta' && a.i === acao.i));
  if (!ok) throw new Error(`Ação fora da regra: ${tipo} do lugar ${s}.`);
  const e = structuredClone(e0);
  return { estado: e, eventos: aplicarEquipes(e, s, acao) };
}

export function aplicarEquipes(e, s, acao) {
  const tipo = typeof acao === 'string' ? acao : acao.tipo;
  const ev = [{ tipo: 'acao', quem: s, acao: tipo }];
  const eq = equipe(s);

  const pontuar = (time, valor, motivo) => {
    if (e.fase === 'fim_partida') return;
    e.pontos[time] = Math.min(e.alvo, e.pontos[time] + valor);
    e.resumo.push({ quem: time, valor, motivo });
    ev.push({ tipo: 'pontos', quem: time, valor, motivo });
    if (e.pontos[time] >= e.alvo) { e.fase = 'fim_partida'; e.vencedor = time; ev.push({ tipo: 'fim_partida', quem: time }); }
  };
  const fecharMao = (time, motivo) => {
    e.vencedorMao = time;
    e.truco.pendente = null;
    e.envido.pendente = null;
    pontuar(time, e.truco.valor, motivo);
    if (e.fase === 'jogando') e.fase = 'fim_mao';
    ev.push({ tipo: 'fim_mao', quem: time, motivo });
  };

  if (tipo === 'carta') {
    const [c] = e.cartas[s].splice(acao.i, 1);
    ev[0].carta = c;
    e.jogou[s] = true;
    const r = rodadaAtualEquipes(e);
    r.cartas[s] = c;
    const prox = seguinte(e, s);
    if (prox !== r.abre) { e.vezCarta = prox; return ev; }
    // Todos jogaram: a mais alta leva. Se a mais alta empata entre equipes, é parda.
    let max = 0;
    r.cartas.forEach((x) => { max = Math.max(max, forca(x)); });
    const donos = [];
    for (let i = 0; i < e.n; i += 1) { const lugar = (r.abre + i) % e.n; if (forca(r.cartas[lugar]) === max) donos.push(lugar); }
    const times = new Set(donos.map(equipe));
    r.vencedor = times.size > 1 ? -1 : equipe(donos[0]);
    r.ganhou = times.size > 1 ? null : donos[0];
    ev.push({ tipo: 'rodada', quem: r.vencedor, lugar: r.ganhou, numero: e.rodadas.length });
    const v = vencedorMao(e.rodadas.map((x) => x.vencedor), equipe(e.mao));
    if (v !== null) fecharMao(v, 'mao');
    else {
      const abre = r.vencedor === -1 ? r.abre : r.ganhou;
      e.rodadas.push({ abre, cartas: Array(e.n).fill(null), vencedor: null, ganhou: null });
      e.vezCarta = abre;
    }
  } else if (tipo === 'baralho') {
    fecharMao(1 - eq, 'baralho');
  } else if (tipo === 'flor') {
    e.flor.cantou[s] = true;
    e.envido.encerrado = true;
    e.envido.pendente = null;
    const outraJa = e.flor.equipes[1 - eq];
    e.flor.equipes[eq] = true;
    pontuar(eq, 3, 'flor');
    if (outraJa && e.flor.ganhador === null) {
      // Flor contra flor: compara a maior flor de cada equipe.
      const melhor = [0, 1].map((t) => Math.max(0, ...ordemDesdeMao(e).filter((x) => equipe(x) === t && e.flor.cantou[x]).map((x) => pontosFlor(e.iniciais[x]))));
      const ganha = melhor[0] === melhor[1] ? equipe(ordemDesdeMao(e).find((x) => e.flor.cantou[x] && pontosFlor(e.iniciais[x]) === melhor[0])) : Number(melhor[1] > melhor[0]);
      e.flor.ganhador = ganha;
      ev.push({ tipo: 'flor_comparada', pontos: melhor, quem: ganha });
      pontuar(ganha, 3, 'contraflor');
    }
  } else if (tipo === 'envido' || tipo === 'real_envido' || tipo === 'falta_envido') {
    e.envido.lances.push(tipo);
    e.envido.pendente = { de: s, responde: seguinte(e, s) };
  } else if (APOSTAS_TRUCO.includes(tipo)) {
    const nivel = APOSTAS_TRUCO.indexOf(tipo) + 2;
    if (e.truco.pendente) e.truco.valor = e.truco.pendente.nivel;
    e.truco.pendente = { de: s, nivel, responde: seguinte(e, s) };
  } else if (e.envido.pendente) {
    if (tipo === 'quero') {
      const valor = valoresEnvidoEquipes(e).aceito;
      const ordem = ordemDesdeMao(e);
      const pts = ordem.map((x) => ({ x, p: pontosEnvido(e.iniciais[x]) }));
      const melhor = [0, 1].map((t) => Math.max(...pts.filter((q) => equipe(q.x) === t).map((q) => q.p)));
      const ganha = melhor[0] === melhor[1] ? equipe(pts.find((q) => q.p === melhor[0]).x) : Number(melhor[1] > melhor[0]);
      const quem = pts.find((q) => equipe(q.x) === ganha && q.p === melhor[ganha]).x;
      e.envido.ganhador = ganha;
      e.envido.cantos = [{ lugar: quem, pontos: melhor[ganha] }];
      e.envido.encerrado = true;
      e.envido.pendente = null;
      ev.push({ tipo: 'envido_comparado', melhor, quem: ganha, lugar: quem });
      pontuar(ganha, valor, 'envido');
    } else {
      const { recusado } = valoresEnvidoEquipes(e);
      const quemCantou = e.envido.pendente.de;
      e.envido.pendente = null;
      e.envido.encerrado = true;
      pontuar(equipe(quemCantou), recusado, 'envido_recusado');
    }
  } else if (tipo === 'quero') {
    e.truco.valor = e.truco.pendente.nivel;
    e.truco.podeSubir = eq;
    e.truco.pendente = null;
    e.envido.encerrado = true;
  } else {
    // Não quero no truco.
    e.truco.valor = e.truco.pendente.nivel - 1;
    fecharMao(1 - eq, 'truco_recusado');
  }
  return ev;
}

// ---------- sinais entre parceiros ----------
// O sinal diz a melhor carta (ou que não tem nada) e se o envido é bom.
export const SINAIS = {
  espadao: { gesto: 'ergue as sobrancelhas', diz: 'tem o espadão (ás de espadas)' },
  bastiao: { gesto: 'pisca o olho', diz: 'tem o bastião (ás de paus)' },
  sete_espadas: { gesto: 'mostra a ponta da língua', diz: 'tem o 7 de espadas' },
  sete_ouros: { gesto: 'faz um biquinho', diz: 'tem o 7 de ouros' },
  tres: { gesto: 'morde o lábio', diz: 'tem um 3' },
  nada: { gesto: 'fecha os olhos', diz: 'não tem nada bom' },
};
export function sinalDe(tres) {
  const f = Math.max(...tres.map(forca));
  const tipo = f === 14 ? 'espadao' : f === 13 ? 'bastiao' : f === 12 ? 'sete_espadas' : f === 11 ? 'sete_ouros' : f === 10 ? 'tres' : 'nada';
  return { tipo, envido: pontosEnvido(tres) >= 28, forca: f };
}
export function fazerSinal(e, s) { e.sinais[s] = sinalDe(e.iniciais[s]); return e.sinais[s]; }

// ---------- máquina (parceiros e adversários) ----------
const PERFIS = { facil: { blefe: 0.04, ousadia: -1 }, medio: { blefe: 0.1, ousadia: 0 }, dificil: { blefe: 0.16, ousadia: 1 } };

function forcaDoParceiro(e, s) {
  // O que a máquina sabe dos parceiros: só o sinal.
  let melhor = 0;
  for (let x = 0; x < e.n; x += 1) if (x !== s && equipe(x) === equipe(s) && e.sinais[x]) melhor = Math.max(melhor, e.sinais[x].forca);
  return melhor;
}

function avaliarMao(e, s) {
  const minhas = e.cartas[s].map(forca).sort((a, b) => b - a);
  const ganhas = e.rodadas.filter((r) => r.vencedor === equipe(s)).length;
  const perdidas = e.rodadas.filter((r) => r.vencedor === 1 - equipe(s)).length;
  const parceiro = forcaDoParceiro(e, s);
  return (minhas[0] ?? 0) + (minhas[1] ?? 0) * 0.45 + Math.max(0, parceiro - 8) * 0.5 + ganhas * 4 - perdidas * 4;
}

function escolherCarta(e, s) {
  const r = rodadaAtualEquipes(e);
  const eq = equipe(s);
  const mao = e.cartas[s].map((c, i) => ({ i, f: forca(c) })).sort((a, b) => a.f - b.f);
  let nosso = 0; let deles = 0;
  r.cartas.forEach((c, x) => { if (!c) return; if (equipe(x) === eq) nosso = Math.max(nosso, forca(c)); else deles = Math.max(deles, forca(c)); });
  // Quem ainda joga nesta rodada depois de mim.
  const faltam = [];
  for (let x = seguinte(e, s); x !== r.abre; x = seguinte(e, x)) faltam.push(x);
  const advFaltam = faltam.filter((x) => equipe(x) !== eq).length;
  const parceiroForte = faltam.some((x) => equipe(x) === eq && (e.sinais[x]?.forca ?? 0) >= 11);
  if (nosso > deles && (advFaltam === 0 || nosso >= 12)) return mao[0].i;
  const ganha = mao.filter((m) => m.f > deles && m.f > nosso);
  if (advFaltam === 0) return (ganha[0] ?? mao[0]).i;
  if (parceiroForte && e.rodadas.length === 1) return mao[0].i;
  if (!ganha.length) return mao[0].i;
  // Primeira rodada abrindo: guarda a melhor, joga a do meio.
  if (r.abre === s && mao.length === 3) return mao[1].f >= 8 ? mao[1].i : mao[2].i;
  return ganha[0].f >= 8 || advFaltam === 1 ? ganha[0].i : ganha[ganha.length - 1].i;
}

export function decidirEquipes(e, s, perfilId = 'medio', sorteio = Math.random) {
  const acoes = acoesEquipes(e, s);
  if (!acoes.length) return null;
  const perfil = PERFIS[perfilId] ?? PERFIS.medio;
  const tem = (a) => acoes.includes(a);
  if (tem('flor')) return 'flor';
  const meuEnvido = pontosEnvido(e.iniciais[s]);
  const parceiroEnvido = [...Array(e.n).keys()].some((x) => x !== s && equipe(x) === equipe(s) && e.sinais[x]?.envido);
  const val = avaliarMao(e, s) + perfil.ousadia;
  const blefa = sorteio() < perfil.blefe;

  if (e.envido.pendente) {
    const forte = Math.max(meuEnvido, parceiroEnvido ? 29 : 0);
    if (forte >= 32 && tem('falta_envido') && sorteio() < 0.5) return 'falta_envido';
    if (forte >= 30 && tem('real_envido') && sorteio() < 0.4) return 'real_envido';
    return forte >= 26 || blefa ? 'quero' : 'nao_quero';
  }
  if (e.truco.pendente) {
    const limite = { 2: 15, 3: 18, 4: 21 }[e.truco.pendente.nivel];
    if (e.truco.pendente.nivel === 2 && acoes.includes('envido') && meuEnvido >= 29 && sorteio() < 0.6) return 'envido';
    const proxima = APOSTAS_TRUCO[e.truco.pendente.nivel - 1];
    if (proxima && tem(proxima) && (val >= limite + 6 || (blefa && val >= limite))) return proxima;
    return val >= limite || blefa ? 'quero' : 'nao_quero';
  }
  // Na vez de jogar: envido, truco ou carta.
  if (tem('envido') && (meuEnvido >= 28 || (meuEnvido >= 25 && parceiroEnvido) || (blefa && sorteio() < 0.3))) {
    if (meuEnvido >= 31 && sorteio() < 0.3) return 'real_envido';
    return 'envido';
  }
  const aposta = acoes.find((a) => APOSTAS_TRUCO.includes(a));
  if (aposta) {
    const limite = { truco: 19, retruco: 22, vale_quatro: 25 }[aposta];
    if (val >= limite ? sorteio() < 0.7 : blefa && sorteio() < 0.5) return aposta;
  }
  return { tipo: 'carta', i: escolherCarta(e, s) };
}
