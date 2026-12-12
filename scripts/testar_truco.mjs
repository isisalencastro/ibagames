// Testes das regras e da máquina do truco. Rodar: node scripts/testar_truco.mjs
import assert from 'node:assert/strict';
import * as R from '../js/truco/regras.js';
import { decidir, PERFIS } from '../js/truco/maquina.js';
import { anotar, fichaDe, porcento } from '../js/truco/placar.js';

const semente = (s) => () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
const c = (t) => ({ k: t[0], n: Number(t.slice(1)) });
const cs = (t) => t.split(' ').map(c);
function mesa(eu, ela, { mao = 0, alvo = 12, pontos = [0, 0] } = {}) {
  const e = R.novaPartida({ alvo, mao, sorteio: semente(7) });
  e.cartas = [cs(eu), cs(ela)];
  e.iniciais = structuredClone(e.cartas);
  e.pontos = [...pontos];
  return e;
}
// Passos: "0:truco" ou "1:e7" (carta pelo nome).
function rodar(e, passos) {
  for (const p of passos.split(' ').filter(Boolean)) {
    const [j, a] = [Number(p[0]), p.slice(2)];
    const i = e.cartas[j].findIndex((x) => x.k + x.n === a);
    e = R.agir(e, j, i >= 0 ? { tipo: 'carta', i } : a).estado;
  }
  return e;
}
const testes = {
  'placar soma partida, sequência, mão e envido, e aceita o formato antigo': () => {
    let f = fichaDe({ venceu: 2, jogou: 5 });
    assert.deepEqual([f.jogou, f.venceu, f.melhor, f.maos], [5, 2, 0, 0]);
    const fim = (vencedor, extra = {}) => ({ fase: 'fim_partida', vencedor, vencedorMao: vencedor, resumo: [], ...extra });
    f = anotar(f, { fase: 'fim_mao', vencedorMao: 1, resumo: [{ quem: 0, valor: 2, motivo: 'envido' }] });
    assert.deepEqual([f.jogou, f.maos, f.maosVencidas, f.envidos, f.envidosVencidos], [5, 1, 0, 1, 1]);
    f = anotar(anotar(f, fim(0)), fim(0));
    assert.deepEqual([f.jogou, f.venceu, f.seguidas, f.melhor], [7, 4, 2, 2]);
    f = anotar(f, fim(1, { vencedorMao: null, resumo: [{ quem: 1, valor: 2, motivo: 'envido' }] }));
    assert.deepEqual([f.jogou, f.venceu, f.seguidas, f.melhor, f.maos, f.envidosVencidos], [8, 4, 0, 2, 3, 1]);
    assert.equal(porcento(f.venceu, f.jogou), 50);
    assert.equal(porcento(0, 0), 0);
    assert.deepEqual(fichaDe({ jogou: '<b>', venceu: -3 }), fichaDe());
  },
  'baralho tem 40 cartas, sem 8 e 9': () => {
    const b = R.baralho();
    assert.equal(new Set(b.map((x) => x.k + x.n)).size, 40);
    assert.ok(!b.some((x) => x.n === 8 || x.n === 9));
  },
  'força das cartas': () => {
    const ordem = cs('e1 p1 e7 o7 c3 o2 c1 e12 p11 o10 p7 e6 c5 o4').map(R.forca);
    ordem.slice(1).forEach((f, i) => assert.ok(ordem[i] > f));
    assert.equal(R.forca(c('c1')), R.forca(c('o1')));
    assert.equal(R.forca(c('c7')), R.forca(c('p7')));
  },
  'pontos de envido e de flor': () => {
    assert.equal(R.pontosEnvido(cs('e7 e6 c1')), 33);
    assert.equal(R.pontosEnvido(cs('e12 c11 o10')), 0);
    assert.equal(R.pontosEnvido(cs('e12 e11 o7')), 20);
    assert.equal(R.pontosEnvido(cs('e4 c5 o7')), 7);
    assert.equal(R.pontosFlor(cs('e5 e6 e7')), 38);
  },
  'empates na mão': () => {
    assert.equal(R.vencedorMao([-1, 1], 0), 1);
    assert.equal(R.vencedorMao([1, -1], 0), 1);
    assert.equal(R.vencedorMao([0, 1, -1], 1), 0);
    assert.equal(R.vencedorMao([-1, -1, 1], 0), 1);
    assert.equal(R.vencedorMao([-1, -1, -1], 1), 1);
    assert.equal(R.vencedorMao([0, 1], 0), null);
  },
  'mão simples vale 1 e quem empata reabre': () => {
    const e = rodar(mesa('c3 o4 e5', 'o3 p4 c6'), '0:c3 1:o3');
    assert.equal(R.vezDe(e), 0);
    const f = rodar(e, '0:o4 1:c6');
    assert.deepEqual(f.pontos, [0, 1]);
    assert.equal(f.fase, 'fim_mao');
  },
  'truco, retruco e vale quatro: aceito e recusado': () => {
    const n = () => mesa('e1 o4 c5', 'p1 c4 o5');
    assert.deepEqual(rodar(n(), '0:truco 1:nao_quero').pontos, [1, 0]);
    assert.deepEqual(rodar(n(), '0:truco 1:retruco 0:nao_quero').pontos, [0, 2]);
    assert.deepEqual(rodar(n(), '0:truco 1:retruco 0:vale_quatro 1:nao_quero').pontos, [3, 0]);
    const q = rodar(n(), '0:truco 1:retruco 0:vale_quatro 1:quero 0:e1 1:p1 0:c5 1:o5');
    assert.deepEqual(q.pontos, [4, 0]); // ganhou a 1ª, empatou a 2ª
  },
  'só quem aceitou pode subir': () => {
    const e = rodar(mesa('e1 o4 c5', 'p1 c4 o5'), '0:truco 1:quero');
    assert.ok(!R.acoesDe(e, 0).includes('retruco'));
    assert.ok(R.acoesDe(rodar(e, '0:e1'), 1).includes('retruco'));
  },
  'envido: valores aceitos e recusados': () => {
    const n = () => mesa('e7 e6 c1', 'o7 o5 c2');
    assert.deepEqual(rodar(n(), '0:envido 1:quero').pontos, [2, 0]);
    assert.deepEqual(rodar(n(), '0:envido 1:nao_quero').pontos, [1, 0]);
    assert.deepEqual(rodar(n(), '0:envido 1:envido 0:real_envido 1:quero').pontos, [7, 0]);
    assert.deepEqual(rodar(n(), '0:envido 1:real_envido 0:nao_quero').pontos, [0, 2]);
    assert.deepEqual(rodar(n(), '0:falta_envido 1:nao_quero').pontos, [1, 0]);
  },
  'falta envido vale o que falta para quem lidera': () => {
    const e = rodar(mesa('e7 e6 c1', 'o7 o5 c2', { pontos: [2, 7] }), '0:falta_envido 1:quero');
    assert.deepEqual(e.pontos, [7, 7]);
  },
  'empate no envido é do mão': () => {
    assert.deepEqual(rodar(mesa('e7 e6 c1', 'o7 o6 c2', { mao: 1 }), '1:envido 0:quero').pontos, [0, 2]);
  },
  'envido vem antes de responder ao truco': () => {
    const e = rodar(mesa('e7 e6 c1', 'o7 o5 c2'), '0:truco 1:envido 0:quero');
    assert.deepEqual(e.pontos, [2, 0]);
    assert.equal(R.vezDe(e), 1);
    assert.ok(R.acoesDe(e, 1).includes('quero') && !R.acoesDe(e, 1).includes('envido'));
  },
  'sem envido depois de jogar, de aceitar truco ou na segunda rodada': () => {
    const e = rodar(mesa('e7 e6 c1', 'o7 o5 c2'), '0:truco 1:quero');
    assert.ok(!R.acoesDe(e, 0).includes('envido'));
    const f = rodar(mesa('e7 e6 c1', 'o7 o5 c2'), '0:c1 1:c2');
    assert.ok(!R.acoesDe(f, R.vezDe(f)).includes('envido'));
  },
  'flor é obrigatória, anula o envido e vale 3': () => {
    const e = rodar(mesa('e7 o6 c1', 'o7 o5 o2'), '0:envido');
    assert.deepEqual(R.acoesDe(e, 1), ['flor']);
    const f = rodar(e, '1:flor');
    assert.deepEqual(f.pontos, [0, 3]);
    assert.equal(R.vezDe(f), 0);
    assert.ok(!R.acoesDe(f, 0).includes('envido'));
  },
  'flor contra flor': () => {
    const n = (p) => mesa('e7 e6 e1', 'o7 o5 o2', { pontos: p ?? [0, 0], alvo: 24 });
    assert.deepEqual(rodar(n(), '0:flor 1:achico').pontos, [4, 0]);
    assert.deepEqual(rodar(n(), '0:flor 1:contraflor 0:quero').pontos, [6, 0]);
    assert.deepEqual(rodar(n(), '0:flor 1:contraflor 0:achico').pontos, [0, 4]);
    assert.equal(rodar(n([5, 10]), '0:flor 1:contraflor_resto 0:quero').vencedor, 0); // 5 + 6 + 14 passa de 24
    assert.deepEqual(rodar(n([2, 10]), '0:flor 1:contraflor_resto 0:quero').pontos, [22, 10]);
  },
  'quem fecha no envido vence antes do truco': () => {
    const e = rodar(mesa('e7 e6 c1', 'o7 o5 c2', { pontos: [10, 11] }), '0:envido 1:quero');
    assert.equal(e.vencedor, 0);
    assert.equal(e.fase, 'fim_partida');
    assert.equal(R.vezDe(e), null);
  },
  'ir ao baralho entrega o valor da mão': () => {
    assert.deepEqual(rodar(mesa('e7 o6 c1', 'o7 p5 c2'), '0:truco 1:quero 0:baralho').pontos, [0, 2]);
  },
  'ação proibida dá erro': () => {
    assert.throws(() => R.agir(mesa('e7 o6 c1', 'o7 p5 c2'), 1, 'truco'));
  },
  'quem cantou flor sem resposta sabe que o outro não tem': () => {
    let e = mesa('c1 p4 e5', 'o7 o6 o5', { mao: 1 });
    e = R.agir(e, 1, 'flor').estado;
    assert.ok(!R.visaoDe(e, 1).outro.semFlor);
    for (const nome of Object.keys(PERFIS)) assert.ok(R.acoesDe(e, 1).some((x) => (x.tipo ?? x) === (decidir(R.visaoDe(e, 1), PERFIS[nome], semente(3)).tipo ?? decidir(R.visaoDe(e, 1), PERFIS[nome], semente(3)))), nome);
  },
  'a memória da mão refaz o mesmo estado': () => {
    const s = semente(5);
    for (let g = 0; g < 300; g += 1) {
      let e = R.novaPartida({ alvo: 24, mao: g % 2, sorteio: s });
      while (e.fase === 'jogando') {
        const j = R.vezDe(e);
        const v = R.visaoDe(e, j);
        const r = R.maoCom({ alvo: e.alvo, pontos: e.pontosInicio, mao: e.mao, cartas: e.iniciais });
        for (const h of v.historico) R.aplicar(r, h.quem, h.carta ? { tipo: 'carta', i: r.cartas[h.quem].findIndex((c2) => R.mesmaCarta(c2, h.carta)) } : h.tipo);
        assert.deepEqual(r, e);
        assert.deepEqual(R.copiar(e), e);
        e = R.agir(e, j, v.acoes[Math.floor(s() * v.acoes.length)]).estado;
      }
    }
  },
  'a máquina não enxerga as cartas escondidas': () => {
    // Troca as cartas que a pessoa ainda não mostrou: visão e decisão têm de ficar iguais.
    const s = semente(99);
    let comparadas = 0;
    for (let g = 0; g < 400; g += 1) {
      let e = R.novaPartida({ alvo: 12, mao: g % 2, sorteio: s });
      while (e.fase === 'jogando') {
        const j = R.vezDe(e);
        if (j === 1) {
          const outra = structuredClone(e);
          const vistas = [...e.iniciais[1], ...e.rodadas.map((r) => r.cartas[0]).filter(Boolean)];
          const livres = R.baralho().filter((x) => !vistas.some((y) => R.mesmaCarta(x, y)));
          const novas = e.cartas[0].map(() => livres.splice(Math.floor(s() * livres.length), 1)[0]);
          outra.cartas[0] = novas;
          outra.iniciais[0] = [...e.rodadas.map((r) => r.cartas[0]).filter(Boolean), ...novas];
          assert.deepEqual(R.visaoDe(outra, 1), R.visaoDe(e, 1));
          assert.deepEqual(
            decidir(R.visaoDe(outra, 1), PERFIS.nico, semente(g + 5)),
            decidir(R.visaoDe(e, 1), PERFIS.nico, semente(g + 5)),
          );
          comparadas += 1;
        }
        const acoes = R.acoesDe(e, j).filter((a) => a !== 'baralho');
        e = R.agir(e, j, acoes[Math.floor(s() * acoes.length)]).estado;
      }
    }
    assert.ok(comparadas > 500, String(comparadas));
  },
};

let falhas = 0;
for (const [nome, t] of Object.entries(testes)) {
  try { t(); console.log('ok    ', nome); } catch (erro) { falhas += 1; console.log('FALHOU', nome, '\n', erro.message); }
}

// Partidas inteiras, com toda decisão conferida pela regra.
function partida(joga, alvo, s, mao) {
  let e = R.novaPartida({ alvo, mao, sorteio: s });
  for (let passos = 0; ; passos += 1) {
    assert.ok(passos < 5000, 'partida sem fim');
    if (e.fase === 'fim_partida') return e;
    if (e.fase === 'fim_mao') { e = R.proximaMao(e, s); continue; }
    const j = R.vezDe(e);
    const antes = e.pontos[0] + e.pontos[1];
    e = R.agir(e, j, joga[j](R.visaoDe(e, j), s)).estado;
    assert.ok(e.pontos[0] + e.pontos[1] >= antes && Math.max(...e.pontos) <= alvo);
  }
}
const sorteado = (v, s) => v.acoes[Math.floor(s() * v.acoes.length)];
const bot = (nome) => (v, s) => decidir(v, PERFIS[nome], s);
const s = semente(2026);
for (let g = 0; g < 4000; g += 1) partida([sorteado, sorteado], g % 2 ? 12 : 24, s, g % 2);
console.log('ok     4000 partidas sorteadas terminam, sem ação fora da regra');

const N = Number(process.argv[2] ?? 300);
const sempre = (v) => ['flor', 'truco', 'retruco', 'vale_quatro', 'quero', 'contraflor'].find((a) => v.acoes.includes(a))
  ?? v.acoes.find((a) => a.tipo === 'carta');
for (const [a, b, fa, fb] of [
  ['bento', 'nico', bot('bento'), bot('nico')], ['zila', 'nico', bot('zila'), bot('nico')],
  ['zila', 'bento', bot('zila'), bot('bento')], ['nico', 'quem sempre truca', bot('nico'), sempre],
  ['bento', 'quem sempre truca', bot('bento'), sempre], ['zila', 'quem sempre truca', bot('zila'), sempre],
]) {
  let v = 0;
  for (let g = 0; g < N; g += 1) v += partida([fa, fb], 12, s, g % 2).vencedor === 0;
  console.log(`medida ${a} vence ${b} em ${Math.round((100 * v) / N)}% de ${N} partidas`);
}

// ---------- truco em equipe (duplas e trios): a máquina joga partidas inteiras sozinha ----------
{
  const T = await import('../js/truco/equipes.js');
  for (const n of [4, 6]) {
    let vitorias = [0, 0]; let maos = 0; let flores = 0; let envidos = 0; let truco = 0;
    for (let p = 0; p < 150; p += 1) {
      let seed = p * 7919 + n;
      const sorteio = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      let e = T.novaPartidaEquipes({ n, alvo: 12, mao: p % n, sorteio });
      for (let passos = 0; passos < 5000 && e.fase !== 'fim_partida'; passos += 1) {
        if (e.fase === 'fim_mao') { e = T.proximaMaoEquipes(e, sorteio); maos += 1; continue; }
        if (e.jogou.every((x) => !x) && e.rodadas.length === 1) for (let s = 1; s < n; s += 1) if (!e.sinais[s]) T.fazerSinal(e, s);
        const s = T.vezDeEquipes(e);
        const a = T.decidirEquipes(e, s, ['facil', 'medio', 'dificil'][s % 3], sorteio);
        const r = T.agirEquipes(e, s, a);
        for (const ev of r.eventos) {
          if (ev.tipo === 'pontos' && ev.motivo === 'flor') flores += 1;
          if (ev.tipo === 'envido_comparado') envidos += 1;
          if (ev.tipo === 'acao' && ev.acao === 'truco') truco += 1;
        }
        e = r.estado;
        const total = e.cartas.reduce((t, c) => t + c.length, 0) + e.rodadas.reduce((t, rd) => t + rd.cartas.filter(Boolean).length, 0);
        assert.equal(total, n * 3, 'carta sumiu ou apareceu');
      }
      assert.equal(e.fase, 'fim_partida', `partida de ${n} não terminou`);
      assert.ok(e.pontos[e.vencedor] >= 12);
      vitorias[e.vencedor] += 1;
    }
    console.log(`equipes de ${n}: 150 partidas, ${maos} mãos, vitórias ${vitorias.join(' x ')}, flores ${flores}, envidos ${envidos}, trucos ${truco}`);
  }
}

process.exit(falhas ? 1 : 0);
