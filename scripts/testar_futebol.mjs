// Joga carreiras inteiras do Camisa 10 sem tela, nos dois modos, com escolhas ao acaso.
// Uso: node scripts/testar_futebol.mjs [carreiras]
import assert from 'node:assert/strict';
import * as M from '../js/futebol/motor.js';
import {
  criarPartida, melhorOpcao, passo, responder, resultado,
} from '../js/futebol/partida.js';
import { BENS, EVENTOS } from '../js/futebol/dados.js';
import * as P from '../js/futebol/plantel.js';
import { svgAvatar, avatarAleatorio, completarAvatar } from '../js/futebol/avatar.js';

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
      responder(p, rng() < 0.5 ? melhorOpcao(p) : Math.floor(rng() * e.opcoes.length));
    }
  }
  return resultado(p);
}

const est = { lesoes: 0, eventos: 0, convocacoes: 0, gols: 0, jogos: 0, empates: 0, notas: [], nivelFinal: [], ligasFinais: {}, demissoes: 0, titulosT: 0, energias: [], plantel: { lesoes: 0, rodadas: 0, cresceram: 0, eventos: 0, vendas: 0, energias: [] } };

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
        const titular = !e.jogador.lesao && rng() < M.chanceDeTitular(e.jogador, meu);
        const entra = e.jogador.lesao ? null : titular ? 0 : (rng() < 0.65 ? 60 : null);
        const p = criarPartida({
          casa: clubes[jogo.casa], fora: clubes[jogo.fora], lado: jogo.casa === meu.id ? 'casa' : 'fora', modo: 'jogador',
          mataMata: jogo.mataMata, liga: meu.liga, jogador: { nome: 'Teste', pos, attrs: e.jogador.attrs, moral: e.jogador.moral, formaExtra: e.jogador.formaExtra }, entra,
        }, rng);
        res = jogarAte(p, rng);
        if (titular) est.energias.push(e.jogador.energia);
        assert.ok(Number.isInteger(res.casa) && Number.isInteger(res.fora));
        if (jogo.mataMata && res.casa === res.fora) assert.notEqual(res.penaltisCasa, null);
        est.gols += res.casa + res.fora; est.jogos += 1; if (res.casa === res.fora) est.empates += 1;
        M.anotarJogo(e.jogador, res);
        M.fecharSemana(e);
        for (const b of BENS) M.comprar(e.jogador, b.id);
        if (e.jogador.lesao > 0) e.jogador.lesao -= 1; else if (res.jogou && M.rolarLesao(e.jogador, rng)) est.lesoes += 1;
        if (res.jogou) est.notas.push(res.nota);
        const ev = M.sortearEvento(res, rng);
        if (ev) {
          const n = EVENTOS.find((x) => x.id === ev).opcoes.length;
          const r = M.escolherEvento(e.jogador, ev, Math.floor(rng() * n), rng);
          assert.ok(r.texto);
          est.eventos += 1;
        }
        assert.ok(e.jogador.moral >= 0 && e.jogador.moral <= 100);
        if (e.jogador.energia < 40) M.descansar(e.jogador);
        else M.treinar(e.jogador, M.atributosDe(pos)[Math.floor(rng() * 4)], rng);
      }
      M.fecharData(e, res, rng);
    }
    const resumo = M.fecharTemporada(e, rng);
    assert.equal(resumo.tabela.length, 10);
    assert.equal(e.mundo.ligas['br-a'].length, 10);
    assert.equal(e.mundo.ligas['br-b'].length, 10);
    if (M.fecharAnoJogador(e, resumo, rng).convocado) est.convocacoes += 1;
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
        assert.equal(M.validarEscalacao(tr.elenco, tr.titulares), '', `escalação inválida: ${M.validarEscalacao(tr.elenco, tr.titulares)}`);
        const inicio = [...tr.titulares];
        P.cobrarPromessas(tr);
        const { clubes } = t.mundo;
        const lado = jogo.casa === tr.clube ? 'casa' : 'fora';
        const p = criarPartida({
          casa: clubes[jogo.casa], fora: clubes[jogo.fora], lado, modo: 'treinador', mataMata: jogo.mataMata,
          liga: clubes[tr.clube].liga, elenco: tr.elenco, titulares: tr.titulares, estilo: tr.estilo,
          forca: M.forcaDoTime(tr.elenco, tr.titulares, tr.formacao) + M.bonusMoral(tr.moral) + (tr.bonusTatico ?? 0),
        }, rng);
        res = jogarAte(p, rng);
        const adv = clubes[lado === 'casa' ? jogo.fora : jogo.casa];
        demitido = M.anotarTreinador(t, res, adv.forca) || demitido;
        const rel = P.rodadaDoPlantel(t, { titularesInicio: inicio, titularesFim: p.titulares, saidos: p.saidos, emCasa: lado === 'casa' }, res, rng);
        est.plantel.lesoes += rel.lesoes.length;
        est.plantel.rodadas += 1;
        est.plantel.cresceram += rel.cresceram.length;
        for (const a of tr.elenco) {
          assert.ok(a.energia >= 0 && a.energia <= 100 && a.moral >= 0 && a.moral <= 100, `atleta fora da faixa: ${JSON.stringify(a)}`);
          if (inicio.includes(a.id)) est.plantel.energias.push(a.energia);
        }
        P.aplicarTreino(t, ['equilibrado', 'fisico', 'tatico', 'tecnico', 'descanso'][Math.floor(rng() * 5)]);
        const ev = P.sortearEventoTreinador(t, res, rng);
        if (ev) { est.plantel.eventos += 1; assert.equal(typeof P.resolverEventoTreinador(t, ev, Math.floor(rng() * 2), rng), 'string'); }
        // Mexe no elenco como um jogador faria: conversa, renova, vende, sobe garoto da base, compra no mercado aberto.
        const alguem = tr.elenco[Math.floor(rng() * tr.elenco.length)];
        P.conversar(t, alguem.id);
        if (alguem.contrato <= 1 && rng() < 0.5) P.renovar(tr, alguem.id);
        if (rng() < 0.04) { const v = P.vender(t, alguem.id); if (v) est.plantel.vendas += 1; }
        if (tr.base.length && rng() < 0.1) P.promover(t, tr.base[0].id);
        if (rng() < 0.05) { const m = P.mercadoAberto(t, rng); const i = m.lista.findIndex((a, k) => !m.comprados.includes(k)); if (i >= 0 && M.contratar(t, m.lista[i])) m.comprados.push(i); }
        for (const pos of ['gol', 'zag', 'mei', 'ata']) assert.ok(tr.elenco.filter((a) => a.pos === pos).length >= { gol: 2, zag: 4, mei: 4, ata: 3 }[pos] - 0, `faltou ${pos}`);
        assert.ok(tr.elenco.length <= M.MAX_ELENCO);
        assert.ok(new Set(tr.elenco.map((a) => a.num)).size === tr.elenco.length, 'números de camisa repetidos');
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
console.log(`lesões ${est.lesoes}, eventos ${est.eventos}, convocações ${est.convocacoes}`);
// Energia de quem é titular e treina: tem de chegar aos jogos inteira, não no fundo (antes ficava em 10).
{
  const v = est.energias;
  const media = v.reduce((a, b) => a + b, 0) / v.length;
  const abaixo = v.filter((x) => x < 45).length / v.length;
  console.log(`energia do titular antes do jogo: média ${Math.round(media)}, abaixo de 45 em ${(abaixo * 100).toFixed(1)}% dos jogos`);
  assert.ok(media >= 65, `energia média baixa demais: ${media}`);
  assert.ok(abaixo < 0.05, 'titular chegando cansado demais aos jogos');
}
console.log(`demissões ${est.demissoes}, títulos de treinador ${est.titulosT}`);
{
  const pl = est.plantel;
  const e = pl.energias;
  const mediaE = e.reduce((a, b) => a + b, 0) / e.length;
  console.log(`plantel: ${(pl.lesoes / pl.rodadas).toFixed(2)} lesões por jogo, ${pl.cresceram} evoluções, ${pl.eventos} eventos, ${pl.vendas} vendas; energia dos titulares depois da recuperação ${Math.round(mediaE)}`);
  assert.ok(pl.lesoes / pl.rodadas < 0.6 && pl.lesoes > 0, 'lesões fora do esperado');
  assert.ok(mediaE >= 60 && mediaE <= 90, `titulares cansados demais: ${mediaE}`);
  assert.ok(pl.eventos > 0 && pl.cresceram > 0);
}
// Avatar: todas as combinações desenham e se corrigem.
{
  let r = 1;
  const rr = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let i = 0; i < 400; i += 1) {
    const av = avatarAleatorio(rr);
    const svg = svgAvatar(av, { cores: ['#111111', '#EEEEEE'], num: 9, papel: i % 2 ? 'jogador' : 'treinador' });
    assert.ok(svg.startsWith('<svg') && !svg.includes('undefined') && !svg.includes('NaN'), `avatar quebrado: ${JSON.stringify(av)}`);
  }
  assert.equal(completarAvatar({ sexo: 'm', cabelo: 'moicano', barba: 'cheia' }).barba, 'nenhuma');
  console.log('avatar: 400 combinações ok');
}

// Lances jogáveis: um robô joga cada tipo de lance e nada pode travar.
{
  const { criarLance, atualizar, roboJoga } = await import('../js/futebol/lance.js');
  const contagem = {};
  for (const cenario of ['ataque', 'defesa', 'falta', 'penalti']) {
    for (let i = 0; i < 150; i += 1) {
      const n = 50 + (i % 4) * 10;
      const L = criarLance({ cenario, eu: { nome: 'Robô', attrs: { vel: n, fin: n, tec: n, pas: n, mar: n, fis: n } }, nivelNos: n, nivelEles: 50 + (i % 3) * 12 });
      let k = 0;
      while (!L.fim && k < 60 * 40) { roboJoga(L); atualizar(L, 1 / 60); k += 1; }
      assert.ok(L.fim, `lance de ${cenario} travou`);
      contagem[L.fim.resultado] = (contagem[L.fim.resultado] ?? 0) + 1;
    }
  }
  assert.ok(contagem.gol > 30, 'quase nenhum gol nos lances');
  console.log('lances jogáveis (600):', JSON.stringify(contagem));
}

// Toco para o companheiro e ele chuta: o lance, a narração e a nota têm de dizer que foi ele, não eu.
{
  const { criarLance, atualizar, passar, chutar, dono } = await import('../js/futebol/lance.js');
  const { responderJogado } = await import('../js/futebol/partida.js');
  const clubes = Object.values(M.criarMundo().clubes);
  const vistos = {};
  for (let i = 0; i < 200; i += 1) {
    let semente = i + 1;
    const rng = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
    const L = criarLance({ cenario: 'ataque', eu: { nome: 'Kauã Rocha', attrs: { vel: 70, fin: 70, tec: 70, pas: 90 } }, companheiros: [{ nome: 'Rafael Souza' }, { nome: 'Caio Lima' }], nivelNos: 70, nivelEles: 45 }, rng);
    passar(L, 'c1');
    let k = 0;
    while (!L.fim && dono(L)?.id !== 'c1' && k < 600) { atualizar(L, 1 / 60); k += 1; }
    if (L.fim) continue; // passe cortado: não é o caso testado
    const c1 = dono(L);
    chutar(L, 34 - c1.x, -c1.y, 0.6, 0);
    while (!L.fim && k < 60 * 30) { atualizar(L, 1 / 60); k += 1; }
    assert.ok(L.fim, 'lance travou depois do chute do companheiro');
    assert.equal(L.fim.quem.id, 'c1', `quem terminou a jogada deveria ser o companheiro (${L.fim.resultado})`);
    assert.equal(L.fim.quem.nome, 'Rafael Souza');
    assert.equal(L.fim.quem.eu, false);
    assert.equal(L.fim.passeMeu, true);
    assert.notEqual(L.fim.resultado, 'gol', 'gol do companheiro contado como meu');
    vistos[L.fim.resultado] = (vistos[L.fim.resultado] ?? 0) + 1;
    // Narração e nota.
    const p = { pendente: { tipo: 'lance' }, cfg: { jogador: { nome: 'Kauã Rocha' }, liga: clubes[0]?.liga }, rng, j: { nota: 6, acertos: 0, gols: 0, ass: 0 }, fila: [], gols: [0, 0], u: 0, o: 1, min: 30, nomes: ['A', 'B'] };
    responderJogado(p, L.fim);
    const txt = p.fila.at(-1)?.texto ?? '';
    assert.ok(txt.includes('Rafael'), `a narração não cita quem chutou: "${txt}"`);
    assert.ok(!/Kauã Rocha (chuta|finaliza|arrisca|cobra|faz|balança|perde)|(Chute|chute|golaço|Golaço) de Kauã|desarma Kauã/.test(txt), `a narração diz que eu chutei: "${txt}"`);
    assert.equal(p.j.gols, 0, 'gol do companheiro foi para mim');
    if (L.fim.resultado === 'assist') assert.equal(p.j.ass, 1);
    else assert.ok(p.j.nota >= 6, `erro do companheiro baixou a minha nota (${L.fim.resultado})`);
  }
  assert.ok(Object.values(vistos).reduce((a, b) => a + b, 0) > 50, 'poucos chutes do companheiro testados');
  console.log('chute do companheiro depois do meu passe:', JSON.stringify(vistos));
}

// Na defesa quem chuta é o adversário: o fim do lance e a narração não podem tratar como chance minha.
{
  const { criarLance, atualizar, roboJoga } = await import('../js/futebol/lance.js');
  const { responderJogado } = await import('../js/futebol/partida.js');
  const contagem = {};
  for (let i = 0; i < 300; i += 1) {
    let semente = i + 7;
    const rng = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
    const n = 40 + (i % 5) * 8;
    const L = criarLance({ cenario: 'defesa', eu: { nome: 'Kauã Rocha', attrs: { vel: n, fin: n, tec: n, pas: n, mar: n, fis: n } }, nivelNos: 50, nivelEles: 70 }, rng);
    let k = 0;
    while (!L.fim && k < 60 * 40) { if (i % 2) roboJoga(L, rng); atualizar(L, 1 / 60); k += 1; }
    assert.ok(L.fim, 'lance de defesa travou');
    contagem[L.fim.resultado] = (contagem[L.fim.resultado] ?? 0) + 1;
    assert.ok(!['fora', 'defesa', 'bloqueado', 'gol', 'barreira'].includes(L.fim.resultado), `na defesa saiu resultado de chute nosso: ${L.fim.resultado} (${L.fim.texto})`);
    const p = { pendente: { tipo: 'lance' }, cfg: { jogador: { nome: 'Kauã Rocha' }, liga: 'br' }, rng, j: { nota: 6, acertos: 0, gols: 0, ass: 0 }, fila: [], gols: [0, 0], u: 0, o: 1, min: 30, nomes: ['A', 'B'] };
    if (L.fim.resultado === 'penaltiContra' || L.fim.resultado === 'golSofrido') continue;
    responderJogado(p, L.fim);
    const txt = p.fila.at(-1)?.texto ?? '';
    if (L.fim.resultado === 'foraDeles') {
      assert.ok(!txt.includes('Kauã'), `chute deles narrado como meu: "${txt}"`);
      assert.equal(p.j.nota, 6); assert.equal(p.j.acertos, 0);
    }
  }
  assert.ok(contagem.foraDeles > 0, 'nenhum chute deles pra fora testado');
  console.log('lances de defesa (300):', JSON.stringify(contagem));
}
