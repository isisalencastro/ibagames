// Motor do Camisa 10: mundo, calendário, tabelas, copas, evolução, propostas e elenco.
// Lógica pura, sem tela: o mesmo código roda no navegador e no teste em Node.
import {
  BENS,
  CLUBES, COPAS, EVENTOS, FORMACOES, LIGAS, NOMES, PAIS_NOMES, POSICOES,
} from './dados.js?v=ef62a55a';
import { avatarAleatorio, completarAvatar } from './avatar.js?v=b726cc6b';

// Versão 2: clubes reais. Carreira salva na versão 1 (clubes inventados) não abre mais.
export const VERSAO = 2;
export const MANDO = 3;
// Camisas: cada posição prefere os números de sempre; quem sobra pega o próximo livre.
const NUMEROS = { gol: [1, 12, 23], zag: [2, 3, 4, 6, 13, 14, 15, 24], mei: [5, 8, 10, 16, 17, 18, 20, 25], ata: [7, 9, 11, 19, 21, 22, 26, 27] };
export function numerar(elenco) {
  const usados = new Set(elenco.filter((a) => a.num).map((a) => a.num));
  for (const a of elenco.filter((x) => !x.num).sort((x, y) => y.ovr - x.ovr)) {
    a.num = NUMEROS[a.pos].find((n) => !usados.has(n)) ?? Array.from({ length: 99 }, (_, i) => i + 1).find((n) => !usados.has(n));
    usados.add(a.num);
  }
  return elenco;
} // quem joga em casa ganha 3 pontos de força
export const ANO_INICIAL = 2027;

// ---------- utilidades ----------
export const limitar = (x, a, b) => Math.max(a, Math.min(b, x));
export const sortear = (xs, rng) => xs[Math.floor(rng() * xs.length)];
export const entre = (a, b, rng) => a + Math.floor(rng() * (b - a + 1));
export function embaralhar(xs, rng) {
  const ys = [...xs];
  for (let i = ys.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [ys[i], ys[j]] = [ys[j], ys[i]];
  }
  return ys;
}
export function poisson(l, rng) {
  const L = Math.exp(-l);
  let k = 0;
  let p = 1;
  do { k += 1; p *= rng(); } while (p > L);
  return k - 1;
}
let contador = 0;
const novoId = (rng) => `j${Date.now().toString(36)}${Math.floor(rng() * 1e6).toString(36)}${(contador += 1)}`;

export function nomeAleatorio(liga, rng) {
  const n = NOMES[PAIS_NOMES[liga] ?? 'br'];
  return `${sortear(n.nomes, rng)} ${sortear(n.sobrenomes, rng)}`;
}

// Salário mensal em mil reais, pela força do clube.
export const salarioDe = (forca) => Math.round(6 * 1.095 ** (forca - 45));
export function dinheiro(mil) {
  if (mil >= 1000) return `R$ ${(mil / 1000).toFixed(1).replace('.', ',').replace(',0', '')} mi`;
  return `R$ ${Math.round(mil)} mil`;
}

// ---------- mundo ----------
export function criarMundo() {
  const clubes = {};
  const ligas = {};
  for (const id of Object.keys(LIGAS)) ligas[id] = [];
  for (const c of CLUBES) {
    clubes[c.id] = { ...c };
    ligas[c.liga].push(c.id);
  }
  return { clubes, ligas };
}

// Quatro primeiros de cada liga, para a copa do continente. No primeiro ano, os quatro mais fortes.
function classificadosIniciais(mundo) {
  const out = {};
  for (const [liga, ids] of Object.entries(mundo.ligas)) {
    out[liga] = [...ids].sort((a, b) => mundo.clubes[b].forca - mundo.clubes[a].forca).slice(0, 4);
  }
  return out;
}

// ---------- calendário ----------
// Turno único pelo método do círculo: 10 clubes, 9 rodadas de 5 jogos.
export function turnoUnico(ids, rng) {
  const xs = embaralhar(ids, rng);
  const n = xs.length;
  const rodadas = [];
  for (let r = 0; r < n - 1; r += 1) {
    const jogos = [];
    for (let i = 0; i < n / 2; i += 1) {
      const a = xs[i];
      const b = xs[n - 1 - i];
      jogos.push((r + i) % 2 === 0 ? [a, b] : [b, a]);
    }
    rodadas.push(jogos);
    xs.splice(1, 0, xs.pop());
  }
  return rodadas;
}

// Turno e returno: o returno repete o turno com o mando invertido. 18 rodadas.
export const turnoEReturno = (ids, rng) => {
  const turno = turnoUnico(ids, rng);
  return [...turno, ...turno.map((jogos) => jogos.map(([a, b]) => [b, a]))];
};

const linhaZerada = () => ({ j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0 });

export function registrar(tabela, a, b, ga, gb) {
  for (const [id, pro, contra] of [[a, ga, gb], [b, gb, ga]]) {
    const l = tabela[id];
    if (!l) continue;
    l.j += 1; l.gp += pro; l.gc += contra;
    if (pro > contra) { l.v += 1; l.pts += 3; } else if (pro === contra) { l.e += 1; l.pts += 1; } else l.d += 1;
  }
}

export function classificacao(tabela, clubes) {
  return Object.entries(tabela)
    .map(([id, l]) => ({ id, ...l, sg: l.gp - l.gc }))
    .sort((x, y) => y.pts - x.pts || y.sg - x.sg || y.gp - x.gp || y.v - x.v || clubes[x.id].nome.localeCompare(clubes[y.id].nome));
}

export function simularPlacar(casa, fora, rng) {
  const fa = casa + MANDO;
  const fb = fora;
  const la = limitar(1.2 * 1.05 ** (fa - fb), 0.25, 3.8);
  const lb = limitar(1.2 * 1.05 ** (fb - fa), 0.25, 3.8);
  return [poisson(la, rng), poisson(lb, rng)];
}
// Empate em mata-mata: pênaltis, com leve vantagem do mais forte.
export const venceNosPenaltis = (fa, fb, rng) => rng() < limitar(0.5 + (fa - fb) * 0.008, 0.3, 0.7);

const FASES = ['Quartas de final', 'Semifinal', 'Final'];

// Monta a temporada: rodadas das sete ligas, as copas e a ordem das datas.
export function novaTemporada(estado, rng) {
  const { mundo } = estado;
  const clubeId = clubeDoUsuario(estado);
  const ligaUsuario = mundo.clubes[clubeId].liga;
  const rodadas = {};
  const tabelas = {};
  for (const [liga, ids] of Object.entries(mundo.ligas)) {
    rodadas[liga] = turnoEReturno(ids, rng);
    tabelas[liga] = Object.fromEntries(ids.map((id) => [id, linhaZerada()]));
  }
  // Copa nacional: oito clubes do país, sempre com o do usuário.
  const doPais = Object.keys(mundo.ligas).filter((l) => LIGAS[l].pais === LIGAS[ligaUsuario].pais).flatMap((l) => mundo.ligas[l]);
  const nacional = [clubeId, ...embaralhar(doPais.filter((id) => id !== clubeId), rng).slice(0, 7)];
  const copas = { nacional: { nome: `${COPAS.nacional} (${LIGAS[ligaUsuario].pais})`, vivos: embaralhar(nacional, rng), fase: 0, chaves: null, campeao: null } };
  // Copa do continente: só se o clube se classificou no ano anterior.
  const cont = LIGAS[ligaUsuario].continente;
  const classificados = estado.classificados ?? classificadosIniciais(mundo);
  const ligasCont = Object.keys(LIGAS).filter((l) => LIGAS[l].continente === cont && LIGAS[l].nivel >= 2);
  const porLiga = cont === 'am' ? 4 : 2;
  const vagas = ligasCont.flatMap((l) => (classificados[l] ?? []).slice(0, porLiga));
  if (vagas.includes(clubeId)) {
    copas.continental = { nome: COPAS[cont], vivos: embaralhar(vagas.slice(0, 8), rng), fase: 0, chaves: null, campeao: null };
  }
  const datas = [];
  for (let r = 0; r < 18; r += 1) {
    datas.push({ tipo: 'liga', rodada: r });
    if (r === 3 || r === 8 || r === 13) datas.push({ tipo: 'copa', copa: 'nacional' });
    if (copas.continental && (r === 5 || r === 10 || r === 15)) datas.push({ tipo: 'copa', copa: 'continental' });
  }
  estado.temporada = { ano: estado.ano, rodadas, tabelas, copas, datas, indice: 0, jogos: [], titulos: [] };
  return estado.temporada;
}

export const clubeDoUsuario = (estado) => (estado.modo === 'jogador' ? estado.jogador.clube : estado.treinador.clube);

function sortearChaves(copa, rng) {
  const xs = embaralhar(copa.vivos, rng);
  copa.chaves = [];
  for (let i = 0; i < xs.length; i += 2) copa.chaves.push([xs[i], xs[i + 1]]);
}

// O jogo do usuário na data atual, ou null se não joga nela (eliminado da copa).
export function jogoDaData(estado, rng) {
  const t = estado.temporada;
  const data = t.datas[t.indice];
  if (!data) return null;
  const meu = clubeDoUsuario(estado);
  if (data.tipo === 'liga') {
    const liga = estado.mundo.clubes[meu].liga;
    const par = t.rodadas[liga][data.rodada].find(([a, b]) => a === meu || b === meu);
    return { tipo: 'liga', rotulo: `${LIGAS[liga].nome} · Rodada ${data.rodada + 1}`, casa: par[0], fora: par[1], mataMata: false };
  }
  const copa = t.copas[data.copa];
  if (!copa.chaves) sortearChaves(copa, rng);
  const par = copa.chaves.find(([a, b]) => a === meu || b === meu);
  if (!par) return null;
  return { tipo: 'copa', rotulo: `${copa.nome} · ${FASES[copa.fase]}`, casa: par[0], fora: par[1], mataMata: true };
}

// Fecha a data atual: simula todos os outros jogos e registra o do usuário.
// resultado = { gc, gf, penaltisCasa? } do ponto de vista casa/fora, ou null se o usuário não jogou.
export function fecharData(estado, resultado, rng) {
  const t = estado.temporada;
  const { clubes } = estado.mundo;
  const data = t.datas[t.indice];
  const meu = clubeDoUsuario(estado);
  if (data.tipo === 'liga') {
    for (const [liga, rodadas] of Object.entries(t.rodadas)) {
      for (const [a, b] of rodadas[data.rodada]) {
        let ga; let gb;
        if ((a === meu || b === meu) && resultado) [ga, gb] = [resultado.casa, resultado.fora];
        else [ga, gb] = simularPlacar(clubes[a].forca, clubes[b].forca, rng);
        registrar(t.tabelas[liga], a, b, ga, gb);
      }
    }
  } else {
    const copa = t.copas[data.copa];
    if (!copa.chaves) sortearChaves(copa, rng);
    const vivos = [];
    for (const [a, b] of copa.chaves) {
      let passa;
      if ((a === meu || b === meu) && resultado) {
        if (resultado.casa !== resultado.fora) passa = resultado.casa > resultado.fora ? a : b;
        else passa = resultado.penaltisCasa ? a : b;
      } else {
        const [ga, gb] = simularPlacar(clubes[a].forca, clubes[b].forca, rng);
        if (ga !== gb) passa = ga > gb ? a : b;
        else passa = venceNosPenaltis(clubes[a].forca, clubes[b].forca, rng) ? a : b;
      }
      vivos.push(passa);
    }
    copa.vivos = vivos;
    copa.chaves = null;
    copa.fase += 1;
    if (vivos.length === 1) {
      copa.campeao = vivos[0];
      if (vivos[0] === meu) t.titulos.push(copa.nome.replace(/ \(.*\)$/, ''));
    }
  }
  t.indice += 1;
  return t.indice >= t.datas.length;
}

export const temporadaAcabou = (estado) => estado.temporada.indice >= estado.temporada.datas.length;

// Fim de ano: campeões, acesso e queda, vagas continentais e clubes que mudam de força.
export function fecharTemporada(estado, rng) {
  const t = estado.temporada;
  const { mundo } = estado;
  const meu = clubeDoUsuario(estado);
  const finais = {};
  for (const liga of Object.keys(t.tabelas)) finais[liga] = classificacao(t.tabelas[liga], mundo.clubes);
  const ligaMeu = mundo.clubes[meu].liga;
  const posicao = finais[ligaMeu].findIndex((l) => l.id === meu) + 1;
  if (posicao === 1) t.titulos.unshift(LIGAS[ligaMeu].nome);
  const campeoes = Object.fromEntries(Object.entries(finais).map(([l, f]) => [l, f[0].id]));
  // Acesso e queda entre Série B e Série A: dois sobem, dois caem.
  const sobem = finais['br-b'].slice(0, 2).map((l) => l.id);
  const caem = finais['br-a'].slice(-2).map((l) => l.id);
  mundo.ligas['br-b'] = mundo.ligas['br-b'].filter((id) => !sobem.includes(id)).concat(caem);
  mundo.ligas['br-a'] = mundo.ligas['br-a'].filter((id) => !caem.includes(id)).concat(sobem);
  for (const id of sobem) mundo.clubes[id].liga = 'br-a';
  for (const id of caem) mundo.clubes[id].liga = 'br-b';
  estado.classificados = Object.fromEntries(Object.entries(finais).map(([l, f]) => [l, f.slice(0, 4).map((x) => x.id)]));
  // A força muda um pouco: quem foi bem investe, quem foi mal perde jogador.
  for (const [liga, f] of Object.entries(finais)) {
    f.forEach((linha, i) => {
      if (estado.modo === 'treinador' && linha.id === meu) return; // a força do seu time vem do seu elenco
      const c = mundo.clubes[linha.id];
      const ajuste = (i < 3 ? 1 : 0) - (i > 6 ? 1 : 0) + entre(-2, 2, rng);
      const piso = liga === 'br-b' ? 44 : 55;
      c.forca = limitar(c.forca + ajuste, piso, 90);
    });
  }
  for (const id of sobem) mundo.clubes[id].forca = Math.max(mundo.clubes[id].forca, 58);
  const resumo = {
    ano: t.ano, liga: ligaMeu, posicao, titulos: [...t.titulos], campeoes,
    subiu: sobem.includes(meu), caiu: caem.includes(meu), tabela: finais[ligaMeu],
  };
  return resumo;
}

// ---------- jogador ----------
export function nivelDe(j) {
  const pesos = POSICOES[j.pos].pesos;
  return Math.round(Object.entries(pesos).reduce((s, [k, p]) => s + j.attrs[k] * p, 0));
}
export function potencialDe(j) {
  const pesos = POSICOES[j.pos].pesos;
  return Math.round(Object.entries(pesos).reduce((s, [k, p]) => s + j.pot[k] * p, 0));
}
export const atributosDe = (pos) => Object.keys(POSICOES[pos].pesos);

export function criarJogador({ nome, pos }, rng) {
  const attrs = {};
  const pot = {};
  const chaves = atributosDe(pos);
  chaves.forEach((k, i) => {
    attrs[k] = entre(50, 58, rng) + (i < 2 ? 2 : 0);
    pot[k] = limitar(entre(78, 92, rng) - (i > 2 ? 4 : 0), attrs[k] + 15, 95);
  });
  return {
    nome, pos, idade: 17, attrs, pot, reputacao: 5, notas: [],
    clube: null, papel: 'Reserva', salario: 0, contrato: 0, dinheiro: 0,
    total: { jogos: 0, gols: 0, ass: 0 }, temp: { jogos: 0, gols: 0, ass: 0, notas: 0 },
    clubes: [], titulos: [], historico: [], amarelo: 0,
    moral: 60, lesao: 0, formaExtra: 0, titularGarantido: false, selecao: 0,
    energia: 100, rel: { tecnico: 50, elenco: 50, torcida: 50 }, bens: [],
  };
}

// Carreira salva antes da energia e das relações: completa o que falta.
export function completarJogador(j) {
  j.energia ??= 100;
  j.rel ??= { tecnico: 50, elenco: 50, torcida: 50 };
  j.bens ??= [];
  j.avatar = completarAvatar(j.avatar);
  return j;
}
// Carreira de treinador salva antes do plantel e do avatar: completa o que falta.
export function completarTreinador(t, mundo, rng = Math.random) {
  t.avatar = completarAvatar(t.avatar, rng);
  for (const a of t.elenco ?? []) completarAtleta(a, rng);
  numerar(t.elenco ?? []);
  const c = mundo?.clubes?.[t.clube];
  t.base ??= c ? Array.from({ length: 3 }, () => criarAtleta(c.liga, sortear(['zag', 'mei', 'ata', 'gol'], rng), c.forca - 12, rng, entre(16, 17, rng))) : [];
  t.treino ??= 'equilibrado';
  return t;
}

const somaBens = (j, k) => (j.bens ?? []).reduce((s, id) => s + (BENS.find((b) => b.id === id)?.[k] ?? 0), 0);

// Energia (12/12/2026): recupera em proporção ao que falta, como um corpo de verdade. Vazia, volta rápido; quase cheia,
// devagar. Quem joga 90 minutos e treina toda semana fica por volta de 75; com descanso e bons hábitos (bens), mais.
// Cada ponto de "energia" dos bens soma 1,2% na taxa de recuperação.
export const ENERGIA = { taxa: 0.5, base: 6, jogo: 20, banco: 3, treino: 8, descanso: 0.55, rende: 45, limite: 35 };
export const recuperacao = (j, taxa = ENERGIA.taxa) => Math.round((100 - j.energia) * (taxa + somaBens(j, 'energia') * 0.012)) + ENERGIA.base;
// Desgaste do jogo: proporcional aos minutos; físico alto cansa menos.
export const desgaste = (j, minutos) => (minutos > 0 ? Math.round(ENERGIA.jogo * (minutos / 90) * (1.15 - (j.attrs?.fis ?? 60) / 200)) + 2 : ENERGIA.banco);
export function estadoDaEnergia(e) {
  if (e >= 70) return { nome: 'Inteiro', cor: 'verde' };
  if (e >= ENERGIA.rende) return { nome: 'Cansado', cor: 'amarelo' };
  if (e >= ENERGIA.limite) return { nome: 'Rende menos', cor: 'laranja' };
  return { nome: 'No limite', cor: 'vermelho' };
}

// Semana: salário cai na conta, a energia volta e a moral puxa para o nível de vida.
export function fecharSemana(estado) {
  const j = estado.jogador;
  const semanas = estado.temporada.datas.length;
  j.dinheiro += Math.round((j.salario * 12) / semanas);
  j.energia = limitar(j.energia + recuperacao(j), 0, 100);
  const alvo = 55 + somaBens(j, 'moral');
  if (j.moral < alvo) j.moral += 1; else if (j.moral > alvo + 15) j.moral -= 1;
}

export function descansar(j) {
  const antes = j.energia;
  j.energia = limitar(j.energia + recuperacao(j, ENERGIA.descanso), 0, 100);
  return j.energia - antes;
}

export function comprar(j, id) {
  const b = BENS.find((x) => x.id === id);
  if (!b || j.bens.includes(id) || j.dinheiro < b.preco) return false;
  j.dinheiro -= b.preco;
  j.bens.push(id);
  if (b.fama) j.reputacao = limitar(j.reputacao + b.fama, 0, 100);
  if (b.torcida) j.rel.torcida = limitar(j.rel.torcida + b.torcida, 0, 100);
  if (b.moral) j.moral = limitar(j.moral + b.moral, 0, 100);
  return true;
}

// Forma: média das últimas cinco notas, em 0 a 100.
export const formaDe = (j) => limitar((j.notas.length ? Math.round((j.notas.reduce((s, n) => s + n, 0) / j.notas.length) * 10) : 60) + (j.formaExtra ?? 0), 0, 100);

export function chanceDeTitular(j, clube) {
  if (j.titularGarantido) return 1;
  const cansado = (j.energia ?? 100) < ENERGIA.limite ? 0.12 : 0;
  return limitar(0.5 + (nivelDe(j) - (clube.forca - 2)) * 0.09 + (formaDe(j) - 62) * 0.012 + (j.moral - 60) * 0.004 + ((j.rel?.tecnico ?? 50) - 50) * 0.005 - cansado, 0.04, 0.97);
}

// Treino da semana: quanto mais novo, mais cresce. Nada passa do potencial. Cansa um pouco e o técnico gosta.
export function treinar(j, attr, rng) {
  if (j.energia !== undefined) j.energia = limitar(j.energia - ENERGIA.treino, 0, 100);
  if (j.rel) j.rel.tecnico = limitar(j.rel.tecnico + 1, 0, 100);
  const ganho = j.idade <= 20 ? entre(2, 3, rng) : j.idade <= 24 ? entre(1, 2, rng) : j.idade <= 29 ? entre(0, 1, rng) : (rng() < 0.3 ? 1 : 0);
  const antes = j.attrs[attr];
  j.attrs[attr] = Math.min(j.pot[attr], antes + ganho);
  return j.attrs[attr] - antes;
}

export function anotarJogo(j, { gols, ass, nota, jogou, venceu, gf, gc, minutos = jogou ? 90 : 0 }) {
  j.titularGarantido = false;
  j.formaExtra = 0;
  // A moral sobe e desce com o resultado do time, jogando ou não.
  j.moral = limitar(j.moral + (venceu ? 3 : gf === gc ? 0 : -3), 0, 100);
  if (j.rel) j.rel.elenco = limitar(j.rel.elenco + (venceu ? 1 : 0), 0, 100);
  if (j.energia !== undefined) j.energia = limitar(j.energia - desgaste(j, minutos), 0, 100);
  if (!jogou) return;
  if (j.rel) {
    j.rel.tecnico = limitar(j.rel.tecnico + (nota >= 7 ? 2 : nota <= 5.6 ? -2 : 0), 0, 100);
    j.rel.torcida = limitar(j.rel.torcida + gols * 2 + Math.round(nota - 6.5), 0, 100);
    j.rel.elenco = limitar(j.rel.elenco + ass, 0, 100);
  }
  j.moral = limitar(j.moral + Math.round((nota - 6.3) * 3), 0, 100);
  j.temp.jogos += 1; j.temp.gols += gols; j.temp.ass += ass; j.temp.notas += nota;
  j.total.jogos += 1; j.total.gols += gols; j.total.ass += ass;
  j.notas = [...j.notas, nota].slice(-5);
  // A torcida do seu lado faz a fama andar mais rápido.
  const torcida = 0.8 + (j.rel?.torcida ?? 50) / 250;
  j.reputacao = limitar(j.reputacao + ((nota - 6.2) * 0.9 + gols * 0.6 + ass * 0.3) * torcida, 0, 100);
}

// Lesão depois do jogo: rara, um pouco mais comum para quem tem pouco físico. Devolve quantos jogos fica fora.
export function rolarLesao(j, rng) {
  const fis = j.attrs.fis ?? 60;
  const cansaco = (j.energia ?? 100) < 30 ? 0.03 : 0;
  const fisio = 1 - somaBens(j, 'lesao');
  if (rng() >= (0.035 + (70 - fis) * 0.0008 + cansaco) * fisio) return 0;
  j.lesao = entre(1, 4, rng);
  j.moral = limitar(j.moral - 6, 0, 100);
  return j.lesao;
}

// Evento fora de campo: em mais ou menos um terço das semanas.
export function sortearEvento(res, rng) {
  if (rng() > 0.35) return null;
  const quando = res?.venceu ? 'vitoria' : res && res.gf < res.gc ? 'derrota' : 'empate';
  const cabem = EVENTOS.filter((e) => e.quando === 'sempre' || e.quando === quando);
  return sortear(cabem, rng).id;
}

function aplicarEfeito(j, ef, rng, notas) {
  if (ef.moral) { j.moral = limitar(j.moral + ef.moral, 0, 100); notas.push(`Moral ${ef.moral > 0 ? '+' : ''}${ef.moral}`); }
  if (ef.fama) { j.reputacao = limitar(j.reputacao + ef.fama, 0, 100); notas.push(`Fama ${ef.fama > 0 ? '+' : ''}${ef.fama}`); }
  if (ef.forma) { j.formaExtra = (j.formaExtra ?? 0) + ef.forma; notas.push(`Em campo ${ef.forma > 0 ? '+' : ''}${ef.forma} no próximo jogo`); }
  if (ef.dinheiro) { const v = ef.dinheiro === 'salario2' ? Math.max(20, j.salario * 2) : ef.dinheiro; j.dinheiro += v; notas.push(`+${dinheiro(v)}`); }
  if (ef.treino) {
    const k = sortear(atributosDe(j.pos), rng);
    const antes = j.attrs[k];
    j.attrs[k] = Math.min(j.pot[k], antes + ef.treino);
    if (j.attrs[k] > antes) notas.push(`${({ vel: 'Velocidade', fin: 'Finalização', tec: 'Técnica', fis: 'Físico', pas: 'Passe', mar: 'Marcação' })[k]} +${j.attrs[k] - antes}`);
  }
  if (ef.titular) { j.titularGarantido = true; notas.push('O técnico vai te dar a chance de começar jogando'); }
  if (ef.lesao) { j.lesao = Math.max(j.lesao, ef.lesao); notas.push(`Sentiu a coxa: fora de ${ef.lesao} jogo`); }
}

// Aplica a escolha e devolve o texto do que aconteceu.
export function escolherEvento(j, id, i, rng) {
  const op = EVENTOS.find((e) => e.id === id).opcoes[i];
  const notas = [];
  const { sorte, ...resto } = op.efeito;
  aplicarEfeito(j, resto, rng, notas);
  if (sorte) aplicarEfeito(j, rng() < sorte[0] ? sorte[1] : sorte[2], rng, notas);
  return { texto: op.fim, notas };
}

export function envelhecer(j, rng) {
  j.idade += 1;
  if (j.idade >= 31) {
    for (const k of Object.keys(j.attrs)) j.attrs[k] = Math.max(30, j.attrs[k] - entre(j.idade >= 34 ? 1 : 0, j.idade >= 33 ? 3 : 2, rng));
  }
}

function papelPara(nivel, clube) {
  return nivel >= clube.forca - 3 ? 'Titular' : nivel >= clube.forca - 9 ? 'Rotação' : 'Reserva';
}

// Propostas de fim de ano: clubes do seu tamanho ou um pouco acima, mais longe quanto maior a fama.
export function propostasJogador(estado, rng) {
  const j = estado.jogador;
  const { clubes } = estado.mundo;
  const nivel = nivelDe(j);
  const teto = nivel + 3 + j.reputacao / 14;
  const piso = nivel - 8;
  const candidatos = embaralhar(Object.values(clubes).filter((c) => c.id !== j.clube && c.forca <= teto && c.forca >= piso), rng)
    .sort((a, b) => b.forca - a.forca);
  const escolhidos = [];
  const ligasUsadas = new Set();
  for (const c of candidatos) {
    if (escolhidos.length >= 3) break;
    if (ligasUsadas.has(c.liga) && candidatos.length > 6) continue;
    if (rng() > 0.55 + j.reputacao / 200) continue;
    ligasUsadas.add(c.liga);
    escolhidos.push(c);
  }
  const propostas = escolhidos.map((c) => ({
    clube: c.id, salario: Math.round(salarioDe(c.forca) * (0.9 + rng() * 0.4)),
    luvas: Math.round(salarioDe(c.forca) * entre(2, 6, rng)), anos: entre(2, 4, rng), papel: papelPara(nivel, c),
  }));
  const atual = clubes[j.clube];
  propostas.push({ clube: atual.id, renovar: true, salario: Math.round(Math.max(j.salario, salarioDe(atual.forca)) * 1.1), luvas: 0, anos: 2, papel: papelPara(nivel, atual) });
  return propostas;
}

export function assinar(j, proposta, clubes) {
  if (j.clube !== proposta.clube) j.clubes.push(proposta.clube);
  j.clube = proposta.clube;
  j.salario = proposta.salario;
  j.contrato = proposta.anos;
  j.papel = proposta.papel;
  j.dinheiro += proposta.luvas;
  j.reputacao = limitar(j.reputacao + (proposta.renovar ? 0 : 2), 0, 100);
  return clubes[proposta.clube];
}

// Primeiro clube: um dos mais fracos da Série B, que aposta na base.
export function primeiroClube(estado, rng) {
  const ids = [...estado.mundo.ligas['br-b']].sort((a, b) => estado.mundo.clubes[a].forca - estado.mundo.clubes[b].forca).slice(0, 5);
  const c = estado.mundo.clubes[sortear(ids, rng)];
  return { clube: c.id, salario: Math.round(salarioDe(c.forca) * 0.4), luvas: 0, anos: 3, papel: 'Reserva' };
}

export function novaCarreiraJogador({ nome, pos, avatar }, rng) {
  const estado = { versao: VERSAO, modo: 'jogador', ano: ANO_INICIAL, mundo: criarMundo(), classificados: null };
  estado.jogador = criarJogador({ nome, pos }, rng);
  estado.jogador.avatar = completarAvatar(avatar ?? avatarAleatorio(rng), rng);
  assinar(estado.jogador, primeiroClube(estado, rng), estado.mundo.clubes);
  novaTemporada(estado, rng);
  return estado;
}

// Fecha o ano do jogador: guarda a linha da carreira e envelhece.
export function fecharAnoJogador(estado, resumo, rng) {
  const j = estado.jogador;
  const media = j.temp.jogos ? j.temp.notas / j.temp.jogos : 0;
  j.historico.push({
    ano: resumo.ano, clube: j.clube, liga: resumo.liga, posicao: resumo.posicao,
    jogos: j.temp.jogos, gols: j.temp.gols, ass: j.temp.ass, nota: Math.round(media * 10) / 10, titulos: resumo.titulos,
  });
  j.titulos.push(...resumo.titulos.map((t) => `${t} ${resumo.ano}`));
  j.reputacao = limitar(j.reputacao + resumo.titulos.length * 4 + (LIGAS[resumo.liga].nivel - 1) * 2, 0, 100);
  // O salário já foi pago semana a semana (fecharSemana).
  // Convocação: nível alto, fama alta e uma boa temporada.
  const convocado = nivelDe(j) >= 79 && j.reputacao >= 60 && media >= 6.8 && rng() < 0.3 + (nivelDe(j) - 79) * 0.07;
  if (convocado) { j.selecao += 1; j.reputacao = limitar(j.reputacao + 6, 0, 100); j.historico.at(-1).selecao = true; }
  j.contrato = Math.max(0, j.contrato - 1);
  j.temp = { jogos: 0, gols: 0, ass: 0, notas: 0 };
  envelhecer(j, rng);
  return { media, convocado };
}

// ---------- treinador ----------
export function criarAtleta(liga, pos, centro, rng, idade = entre(18, 33, rng)) {
  const ovr = limitar(Math.round(centro + (rng() + rng() + rng() - 1.5) * 9), 35, 92);
  const pot = idade <= 22 ? limitar(ovr + entre(4, 16, rng), ovr, 94) : idade <= 26 ? ovr + entre(0, 5, rng) : ovr;
  return completarAtleta({ id: novoId(rng), nome: nomeAleatorio(liga, rng), pos, ovr, pot, idade, gols: 0 }, rng);
}

// Plantel (12/12/2026): cada atleta tem condição física, moral, lesão, contrato, salário e números da temporada.
// Salário em mil reais por mês; contrato em temporadas.
export const salarioAtleta = (a) => Math.max(2, Math.round(salarioDe(a.ovr) * 0.55));
export function valorDe(a) {
  const idade = a.idade <= 21 ? 1.6 : a.idade <= 24 ? 1.3 : a.idade <= 29 ? 1 : a.idade <= 32 ? 0.6 : 0.3;
  return Math.round(salarioDe(a.ovr) * 10 * idade * (1 + Math.max(0, a.pot - a.ovr) * 0.02));
}
export function completarAtleta(a, rng = Math.random) {
  a.energia ??= 100;
  a.moral ??= 60;
  a.lesao ??= 0;
  a.contrato ??= entre(1, 4, rng);
  a.salario ??= salarioAtleta(a);
  a.jogos ??= 0; a.ass ??= 0; a.notas ??= []; a.notaSoma ??= 0; a.semJogar ??= 0; a.xp ??= 0;
  return a;
}
// Quanto o atleta rende hoje: o nível, menos o cansaço, mais ou menos a moral.
export const efetivo = (a) => a.ovr - Math.max(0, 70 - (a.energia ?? 100)) * 0.12 + ((a.moral ?? 60) - 60) * 0.03;
export const disponivel = (a) => !(a.lesao > 0);

export function criarElenco(clube, rng) {
  const quantos = { gol: 2, zag: 6, mei: 6, ata: 5 };
  const elenco = [];
  for (const [pos, n] of Object.entries(quantos)) {
    for (let i = 0; i < n; i += 1) elenco.push(criarAtleta(clube.liga, pos, clube.forca + (i < Math.ceil(n / 2) ? 2 : -4), rng));
  }
  return elenco;
}

export function escalarMelhores(elenco, formacao) {
  const vagas = FORMACOES[formacao];
  const ids = [];
  for (const [pos, n] of Object.entries(vagas)) {
    elenco.filter((a) => a.pos === pos && disponivel(a)).sort((a, b) => efetivo(b) - efetivo(a)).slice(0, n).forEach((a) => ids.push(a.id));
  }
  // Faltou gente numa posição (lesões): completa com o melhor disponível de outra, menos o goleiro.
  const resto = elenco.filter((a) => disponivel(a) && a.pos !== 'gol' && !ids.includes(a.id)).sort((a, b) => efetivo(b) - efetivo(a));
  while (ids.length < 11 && resto.length) ids.push(resto.shift().id);
  return ids;
}

// Força do time escalado: média dos onze, com desconto para quem joga fora de posição ou falta.
export function forcaDoTime(elenco, titulares, formacao) {
  const vagas = { ...FORMACOES[formacao] };
  const escalados = titulares.map((id) => elenco.find((a) => a.id === id)).filter(Boolean);
  let soma = 0;
  for (const a of escalados) {
    const n = efetivo(a);
    if (vagas[a.pos] > 0) { vagas[a.pos] -= 1; soma += n; } else soma += n - (a.pos === 'gol' || vagas.gol > 0 ? 20 : 7);
  }
  const faltam = 11 - escalados.length;
  soma += faltam * 25;
  if (vagas.gol > 0) soma -= 15;
  return Math.round(soma / 11);
}

// Moral do elenco: de -3 a +3 na força do time.
export const bonusMoral = (moral) => Math.round(((moral ?? 60) - 60) / 12);

export function validarEscalacao(elenco, titulares) {
  const escalados = titulares.map((id) => elenco.find((a) => a.id === id)).filter(Boolean);
  if (escalados.length !== 11) return `Escale 11 jogadores (agora ${escalados.length}).`;
  const machucado = escalados.find((a) => !disponivel(a));
  if (machucado) return `${machucado.nome} está machucado (fora de ${machucado.lesao} ${machucado.lesao === 1 ? 'jogo' : 'jogos'}).`;
  const goleiros = escalados.filter((a) => a.pos === 'gol').length;
  // Os dois goleiros machucados: um jogador de linha vai para o gol (e o time sofre).
  const semGoleiro = !elenco.some((a) => a.pos === 'gol' && disponivel(a));
  if (semGoleiro ? goleiros !== 0 : goleiros !== 1) return 'Escale um goleiro, e só um.';
  return '';
}

export function objetivoDo(estado) {
  const { mundo } = estado;
  const c = mundo.clubes[estado.treinador.clube];
  const ranking = [...mundo.ligas[c.liga]].sort((a, b) => mundo.clubes[b].forca - mundo.clubes[a].forca);
  const r = ranking.indexOf(c.id) + 1;
  if (c.liga === 'br-b') return r <= 4 ? { texto: 'Subir para a Série A', ate: 2 } : { texto: 'Terminar entre os seis', ate: 6 };
  const temQueda = c.liga === 'br-a';
  if (r <= 2) return { texto: 'Ser campeão', ate: 1 };
  if (r <= 5) return { texto: 'Terminar entre os quatro', ate: 4 };
  if (r <= 8) return { texto: 'Terminar entre os sete', ate: 7 };
  return temQueda ? { texto: 'Não cair', ate: 8 } : { texto: 'Não ser o lanterna', ate: 9 };
}

function forcaDoElenco(t) {
  return forcaDoTime(t.elenco, escalarMelhores(t.elenco, t.formacao), t.formacao);
}

export function assumirClube(estado, clubeId, rng) {
  const t = estado.treinador;
  const c = estado.mundo.clubes[clubeId];
  t.clube = clubeId;
  t.elenco = numerar(criarElenco(c, rng));
  t.base = Array.from({ length: 3 }, () => criarAtleta(c.liga, sortear(['zag', 'mei', 'ata', 'gol'], rng), c.forca - 12, rng, entre(16, 17, rng)));
  t.mercadoAberto = null;
  t.titulares = escalarMelhores(t.elenco, t.formacao);
  t.confianca = 60;
  t.moral = 60;
  t.caixa = Math.round(salarioDe(c.forca) * 30);
  c.forca = forcaDoElenco(t);
  t.clubes.push(clubeId);
  t.objetivo = objetivoDo(estado);
}

export function novaCarreiraTreinador({ nome, clube, avatar }, rng) {
  const estado = { versao: VERSAO, modo: 'treinador', ano: ANO_INICIAL, mundo: criarMundo(), classificados: null };
  estado.treinador = {
    nome, avatar: completarAvatar(avatar ?? avatarAleatorio(rng), rng), clube: null, reputacao: 10, confianca: 60, formacao: '4-3-3', estilo: 'equilibrado',
    elenco: [], titulares: [], caixa: 0, clubes: [], titulos: [], historico: [], objetivo: null, moral: 60, base: [], treino: 'equilibrado',
    total: { jogos: 0, v: 0, e: 0, d: 0 }, temp: { jogos: 0, v: 0, e: 0, d: 0 },
  };
  assumirClube(estado, clube, rng);
  novaTemporada(estado, rng);
  return estado;
}

// Clubes que aceitam um treinador novato: os mais fracos da Série B.
export function clubesIniciais(mundo) {
  return [...mundo.ligas['br-b']].sort((a, b) => mundo.clubes[a].forca - mundo.clubes[b].forca).slice(0, 6);
}

// A diretoria compara o resultado com o que esperava do jogo.
export function anotarTreinador(estado, { gf, gc }, forcaAdv) {
  const t = estado.treinador;
  const meu = estado.mundo.clubes[t.clube];
  const esperado = limitar(1.4 + (meu.forca - forcaAdv) * 0.08, 0.3, 2.6);
  const pts = gf > gc ? 3 : gf === gc ? 1 : 0;
  t.confianca = limitar(Math.round(t.confianca + (pts - esperado) * 5), 0, 100);
  t.moral = limitar(Math.round(t.moral + (pts - 1.3) * 4), 15, 95);
  const chave = gf > gc ? 'v' : gf === gc ? 'e' : 'd';
  t.temp.jogos += 1; t.temp[chave] += 1; t.total.jogos += 1; t.total[chave] += 1;
  t.reputacao = limitar(t.reputacao + (pts - esperado) * 0.6, 0, 100);
  return t.confianca <= 8 && t.temp.jogos >= 4;
}

export function fecharAnoTreinador(estado, resumo, rng) {
  const t = estado.treinador;
  const bateu = resumo.posicao <= t.objetivo.ate || (t.objetivo.ate === 2 && resumo.subiu);
  t.historico.push({
    ano: resumo.ano, clube: t.clube, liga: resumo.liga, posicao: resumo.posicao, objetivo: t.objetivo.texto, bateu,
    ...t.temp, titulos: resumo.titulos,
  });
  t.titulos.push(...resumo.titulos.map((x) => `${x} ${resumo.ano}`));
  t.confianca = limitar(t.confianca + (bateu ? 25 : -30), 0, 100);
  t.reputacao = limitar(t.reputacao + (bateu ? 8 : -4) + resumo.titulos.length * 7 + (resumo.subiu ? 6 : 0), 0, 100);
  t.temp = { jogos: 0, v: 0, e: 0, d: 0 };
  // O elenco envelhece: novos crescem, veteranos caem, quem passa dos 34 para. Contrato que acaba, sai de graça.
  const saidas = [];
  const fimDeContrato = [];
  for (const a of t.elenco) {
    completarAtleta(a, rng);
    a.idade += 1;
    if (a.idade <= 23) a.ovr = Math.min(a.pot, a.ovr + entre(1, 4, rng));
    else if (a.idade >= 31) a.ovr = Math.max(35, a.ovr - entre(0, a.idade >= 33 ? 4 : 2, rng));
    Object.assign(a, { gols: 0, ass: 0, jogos: 0, notas: [], notaSoma: 0, semJogar: 0, energia: 100, lesao: 0, moral: Math.round((a.moral + 60) / 2) });
    a.contrato -= 1;
  }
  t.elenco = t.elenco.filter((a) => {
    if (a.idade > 34) { saidas.push(a.nome); return false; }
    if (a.contrato <= 0) { fimDeContrato.push(a.nome); return false; }
    return true;
  });
  const c = estado.mundo.clubes[t.clube];
  // A categoria de base revela três garotos por ano; o treinador escolhe quem sobe (tela Base).
  t.base = Array.from({ length: 3 }, () => criarAtleta(c.liga, sortear(['zag', 'mei', 'ata', 'mei', 'ata', 'gol'], rng), c.forca - 12, rng, entre(16, 17, rng)));
  const novos = [];
  for (const pos of ['gol', 'zag', 'mei', 'ata']) {
    const min = { gol: 2, zag: 5, mei: 5, ata: 4 }[pos];
    while (t.elenco.filter((a) => a.pos === pos).length < min) { const a = criarAtleta(c.liga, pos, c.forca - 6, rng, 19); a.contrato = 2; t.elenco.push(a); novos.push(a); }
  }
  numerar(t.elenco);
  t.caixa += Math.round(salarioDe(c.forca) * (12 + (bateu ? 10 : 0) + resumo.titulos.length * 8));
  t.titulares = escalarMelhores(t.elenco, t.formacao);
  return { bateu, saidas, fimDeContrato, novos: novos.map((a) => a.nome), demitido: t.confianca <= 15 };
}

// Mercado de fim de ano: seis jogadores à venda, um pouco acima e um pouco abaixo do seu time.
export function mercado(estado, rng) {
  const t = estado.treinador;
  const c = estado.mundo.clubes[t.clube];
  const ligas = Object.keys(LIGAS);
  return Array.from({ length: 6 }, (_, i) => {
    const pos = ['ata', 'mei', 'zag', 'ata', 'mei', 'gol'][i];
    const a = criarAtleta(sortear(ligas, rng), pos, c.forca + entre(-1, 8, rng), rng, entre(19, 31, rng));
    a.preco = Math.round(salarioDe(a.ovr) * (a.idade <= 23 ? 14 : 9) * (0.85 + rng() * 0.3));
    return a;
  });
}

export const MAX_ELENCO = 25;
export function contratar(estado, atleta) {
  const t = estado.treinador;
  if (t.caixa < atleta.preco || t.elenco.length >= MAX_ELENCO) return false;
  t.caixa -= atleta.preco;
  const { preco: _preco, ...resto } = atleta; // eslint-disable-line no-unused-vars
  completarAtleta(resto);
  resto.contrato = 3;
  resto.salario = Math.round(salarioAtleta(resto) * 1.1);
  t.elenco.push(resto);
  numerar(t.elenco);
  t.titulares = escalarMelhores(t.elenco, t.formacao);
  estado.mundo.clubes[t.clube].forca = forcaDoElenco(t);
  return true;
}

export function atualizarForcaDoClube(estado) {
  const t = estado.treinador;
  estado.mundo.clubes[t.clube].forca = forcaDoElenco(t);
}

export function propostasTreinador(estado, rng, demitido = false) {
  const t = estado.treinador;
  const { clubes } = estado.mundo;
  const teto = 48 + t.reputacao * 0.45 + (demitido ? -6 : 0);
  const atual = clubes[t.clube].forca;
  // Empregado, só interessa clube maior que o seu. Demitido, aceita o que vier.
  const candidatos = embaralhar(Object.values(clubes).filter((c) => c.id !== t.clube && c.forca <= teto && c.forca >= teto - 14 && (demitido || c.forca > atual)), rng)
    .sort((a, b) => b.forca - a.forca);
  const out = [];
  for (const c of candidatos) {
    if (out.length >= 3) break;
    if (rng() < 0.5 + t.reputacao / 200) out.push(c.id);
  }
  if (!out.length && demitido) {
    const fracos = Object.values(clubes).filter((c) => c.liga === 'br-b' && c.id !== t.clube).sort((a, b) => a.forca - b.forca);
    out.push(fracos[0].id);
  }
  return out;
}
