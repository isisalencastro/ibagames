// Joga carreiras inteiras do Camisa 10 sem tela, nos dois modos, com escolhas ao acaso.
// Uso: node scripts/testar_futebol.mjs [carreiras]
import assert from 'node:assert/strict';
import * as M from '../js/futebol/motor.js';
import { criarPartida, passo, responder, resultado } from '../js/futebol/partida.js';

const N = Number(process.argv[2] ?? 20);
function semente(s) {
  let x = s >>> 0;
  return () => { x = (x + 0x6d2b79f5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function jogarAte(p, rng) {
  let eventos = 0;
  for (;;) {
    const e = passo(p);
    if (!e) break;
    eventos += 1;
    assert.ok(eventos < 500, 'partida sem fim');
    if (e.tipo === 'aguardando') { assert.ok(p.pendente); continue; }
    if (e.tipo === 'decisao') {
      assert.ok(e.opcoes.length >= 1 && e.opcoes.length <= 5, 'decisão sem opções');
      responder(p, Math.floor(rng() * e.opcoes.length));
    }
  }
  return resultado(p);
}

const est = { gols: 0, jogos: 0, empates: 0, notas: [], nivelFinal: [], ligasFinais: {}, demissoes: 0, titulosT: 0 };

for (let c = 0; c < N; c += 1) {
  const rng = semente(1000 + c);
  // ---------- jogador ----------
  const pos = ['ata', 'mei', 'zag'][c % 3];
  const e = M.novaCarreiraJogador({ nome: 'Teste Silva', pos }, rng);
  for (let ano = 0; ano < 14; ano += 1) {
    while (!M.temporadaAcabou(e)) {
      const jogo = M.jogoDaData(e, rng);
      let res = null;
      if (jogo) {
        const { clubes } = e.mundo;
        const meu = clubes[e.jogador.clube];
        const titular = rng() < M.chanceDeTitular(e.jogador, meu);
        const entra = titular ? 0 : (rng() < 0.65 ? 60 : null);
        const p = criarPartida({
          casa: clubes[jogo.casa], fora: clubes[jogo.fora], lado: jogo.casa === meu.id ? 'casa' : 'fora', modo: 'jogador',
          mataMata: jogo.mataMata, liga: meu.liga, jogador: { nome: 'Teste', pos, attrs: e.jogador.attrs }, entra,
        }, rng);
        res = jogarAte(p, rng);
        assert.ok(Number.isInteger(res.casa) && Number.isInteger(res.fora));
        if (jogo.mataMata && res.casa === res.fora) assert.notEqual(res.penaltisCasa, null);
        est.gols += res.casa + res.fora; est.jogos += 1; if (res.casa === res.fora) est.empates += 1;
        M.anotarJogo(e.jogador, res);
        if (res.jogou) est.notas.push(res.nota);
        M.treinar(e.jogador, M.atributosDe(pos)[Math.floor(rng() * 4)], rng);
      }
      M.fecharData(e, res, rng);
    }
    const resumo = M.fecharTemporada(e, rng);
    assert.equal(resumo.tabela.length, 10);
    assert.equal(e.mundo.ligas['br-a'].length, 10);
    assert.equal(e.mundo.ligas['br-b'].length, 10);
    M.fecharAnoJogador(e, resumo, rng);
    const props = M.propostasJogador(e, rng);
    assert.ok(props.length >= 1);
    M.assinar(e.jogador, props[Math.floor(rng() * props.length)], e.mundo.clubes);
    e.ano += 1;
    M.novaTemporada(e, rng);
    JSON.parse(JSON.stringify(e)); // precisa caber no localStorage
  }
  est.nivelFinal.push(M.nivelDe(e.jogador));
  const ligaFinal = e.mundo.clubes[e.jogador.clube].liga;
  est.ligasFinais[ligaFinal] = (est.ligasFinais[ligaFinal] ?? 0) + 1;

  // ---------- treinador ----------
  const mundo = M.criarMundo();
  const t = M.novaCarreiraTreinador({ nome: 'Prof', clube: M.clubesIniciais(mundo)[c % 6] }, rng);
  for (let ano = 0; ano < 8; ano += 1) {
    let demitido = false;
    while (!M.temporadaAcabou(t)) {
      const jogo = M.jogoDaData(t, rng);
      let res = null;
      if (jogo) {
        const tr = t.treinador;
        assert.equal(M.validarEscalacao(tr.elenco, tr.titulares), '');
        const { clubes } = t.mundo;
        const lado = jogo.casa === tr.clube ? 'casa' : 'fora';
        const p = criarPartida({
          casa: clubes[jogo.casa], fora: clubes[jogo.fora], lado, modo: 'treinador', mataMata: jogo.mataMata,
          liga: clubes[tr.clube].liga, elenco: tr.elenco, titulares: tr.titulares, estilo: tr.estilo,
          forca: M.forcaDoTime(tr.elenco, tr.titulares, tr.formacao),
        }, rng);
        res = jogarAte(p, rng);
        const adv = clubes[lado === 'casa' ? jogo.fora : jogo.casa];
        demitido = M.anotarTreinador(t, res, adv.forca) || demitido;
      }
      M.fecharData(t, res, rng);
      if (demitido) {
        est.demissoes += 1;
        const ofertas = M.propostasTreinador(t, rng, true);
        assert.ok(ofertas.length >= 1);
        M.assumirClube(t, ofertas[0], rng);
        demitido = false;
      }
    }
    const resumo = M.fecharTemporada(t, rng);
    est.titulosT += resumo.titulos.length;
    const fim = M.fecharAnoTreinador(t, resumo, rng);
    for (const a of M.mercado(t, rng)) M.contratar(t, a);
    if (fim.demitido) { const o = M.propostasTreinador(t, rng, true); M.assumirClube(t, o[0], rng); }
    t.ano += 1;
    M.novaTemporada(t, rng);
  }
}

const media = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;
console.log(`${N} carreiras de jogador (14 anos) e ${N} de treinador (8 anos): ok`);
console.log(`gols por jogo ${(est.gols / est.jogos).toFixed(2)}, empates ${Math.round((est.empates / est.jogos) * 100)}%`);
console.log(`nota média ${media(est.notas).toFixed(2)}, nível final médio ${media(est.nivelFinal).toFixed(1)}`);
console.log('liga no fim da carreira:', est.ligasFinais);
console.log(`demissões ${est.demissoes}, títulos de treinador ${est.titulosT}`);
