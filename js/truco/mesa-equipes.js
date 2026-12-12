// Tela do truco em equipe (duplas e trios). A pessoa senta embaixo; o parceiro, em frente.
// Regras e máquina em js/truco/equipes.js; arte em js/truco/arte.js.
import {
  acoesEquipes, agirEquipes, decidirEquipes, equipe, fazerSinal, novaPartidaEquipes, proximaMaoEquipes,
  SINAIS, sinalDe, valoresEnvidoEquipes, vezDeEquipes,
} from './equipes.js?v=a8d9207c';
import { pontosEnvido, pontosFlor, temFlor } from './regras.js?v=57acef4d';
import { MESA, nomeCarta, svgAdversario, svgCarta, svgFeijoes, svgVerso } from './arte.js?v=8cb21975';

const CHAVE = 'iba:truco:equipes';
const esperar = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const sortearDe = (xs) => xs[Math.floor(Math.random() * xs.length)];
const reduzir = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Quem senta em cada lugar. Lugar 0 é você; pares são parceiros, ímpares adversários.
const LUGARES = {
  4: [null, 'bento', 'zila', 'juca'],
  6: [null, 'bento', 'nico', 'juca', 'zila', 'lia'],
};
// Posição de cada lugar na mesa, em % (x, y).
const POS = {
  4: [[50, 92], [90, 48], [50, 13], [10, 48]],
  6: [[50, 92], [90, 64], [84, 18], [50, 12], [16, 18], [10, 64]],
};
const ROTULO = {
  truco: 'Truco', retruco: 'Retruco', vale_quatro: 'Vale quatro', envido: 'Envido', real_envido: 'Real envido',
  falta_envido: 'Falta envido', flor: 'Flor', quero: 'Quero', nao_quero: 'Não quero', baralho: 'Ir ao baralho',
};
const FALA = {
  truco: 'Truco!', retruco: 'Quero, retruco!', vale_quatro: 'Quero, vale quatro!', envido: 'Envido!', real_envido: 'Real envido!',
  falta_envido: 'Falta envido!', flor: 'Flor!',
};
const MOTIVO = {
  envido: 'Envido', envido_recusado: 'Envido recusado', flor: 'Flor', contraflor: 'Flor contra flor', mao: 'Truco',
  truco_recusado: 'Truco recusado', baralho: 'Foi ao baralho',
};
const NOME_EQUIPE = ['Nós', 'Eles'];

function lerFicha() {
  try { return JSON.parse(localStorage.getItem(CHAVE)) ?? {}; } catch { return {}; }
}
export function fichaEquipes(n) { const f = lerFicha()[n] ?? {}; return { jogou: f.jogou ?? 0, venceu: f.venceu ?? 0 }; }
function anotarFicha(n, venceu) {
  const tudo = lerFicha();
  const f = fichaEquipes(n);
  tudo[n] = { jogou: f.jogou + 1, venceu: f.venceu + (venceu ? 1 : 0) };
  try { localStorage.setItem(CHAVE, JSON.stringify(tudo)); } catch { /* vale só nesta visita */ }
}

let raiz = null;
let e = null;
let cfg = null;
let sessao = 0;
let ocupado = false;
let sinalFeito = false;

const quem = (s) => (s === 0 ? null : MESA[LUGARES[cfg.n][s]]);
const nome = (s) => (s === 0 ? 'Você' : quem(s).curto);

// ---------- montagem ----------
export function abrirEquipes(host, opcoes) {
  cfg = opcoes;
  sessao += 1;
  raiz = host;
  raiz.hidden = false;
  raiz.className = `tr-equipes te-${cfg.n}`;
  const posicoes = POS[cfg.n];
  raiz.innerHTML = `
    <div class="te-placar" id="te-placar" aria-live="polite"></div>
    <div class="te-mesa">
      <div class="te-luz" aria-hidden="true"></div>
      <div class="te-tampo" aria-hidden="true"></div>
      ${posicoes.map(([x, y], s) => `
        <div class="te-lugar ${s === 0 ? 'te-eu' : ''} ${equipe(s) === 0 ? 'te-nos' : 'te-eles'}" data-lugar="${s}" style="--x:${x}%;--y:${y}%">
          ${s === 0 ? '' : `<div class="te-rosto">${svgAdversario(LUGARES[cfg.n][s], 'calmo')}</div>`}
          <span class="te-nome">${s === 0 ? 'Você' : quem(s).curto}${equipe(s) === 0 && s ? ' · parceiro' : ''}</span>
          <div class="te-versos" aria-hidden="true"></div>
          <p class="te-balao" hidden></p>
        </div>
        <div class="te-jogada" data-jogada="${s}" style="--x:${50 + (x - 50) * 0.5}%;--y:${50 + (y - 50) * (s === 0 ? 0.55 : 0.34)}%"></div>`).join('')}
      <div class="te-centro" id="te-centro"></div>
    </div>
    <p class="te-aviso" id="te-aviso" role="status" aria-live="polite"></p>
    <div class="te-mao" id="te-mao" role="group" aria-label="Suas cartas"></div>
    <div class="te-acoes" id="te-acoes" role="group" aria-label="Apostas"></div>
    <div class="te-fim" id="te-fim" hidden></div>`;
  raiz.querySelector('#te-mao').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b && !b.disabled && !ocupado) jogar(0, { tipo: 'carta', i: Number(b.dataset.i) });
  });
  raiz.querySelector('#te-acoes').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.te === 'proxima') { novaMao(proximaMaoEquipes(e, Math.random)); return; }
    if (b.dataset.te === 'sinal') { mandarSinal(); return; }
    if (!ocupado) jogar(0, b.dataset.acao);
  });
  raiz.querySelector('#te-fim').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b?.dataset.te === 'de-novo') comecar();
    if (b?.dataset.te === 'sair') cfg.aoSair?.();
  });
  comecar();
}

export function fecharEquipes() {
  sessao += 1;
  if (raiz) { raiz.hidden = true; raiz.innerHTML = ''; }
}

function comecar() {
  raiz.querySelector('#te-fim').hidden = true;
  const s0 = Math.floor(Math.random() * cfg.n);
  novaMao(novaPartidaEquipes({ n: cfg.n, alvo: cfg.alvo, mao: s0, sorteio: Math.random }), true);
}

async function novaMao(estado, primeira = false) {
  // Cada mão é uma sessão nova: o que ainda estava andando da mão anterior para sozinho.
  sessao += 1;
  e = estado;
  sinalFeito = false;
  const minha = sessao;
  raiz.querySelector('#te-acoes').innerHTML = '';
  ocupado = true;
  raiz.querySelectorAll('.te-jogada').forEach((x) => { x.innerHTML = ''; });
  desenhar();
  if (primeira) {
    const s = 1 + Math.floor(Math.random() * (cfg.n - 1));
    falar(s, sortearDe(quem(s).falas.oi));
  }
  avisar(e.mao === 0 ? 'Você é o mão nesta.' : `${nome(e.mao)} é o mão.`);
  // Sinais: parceiros te mostram o que têm; adversários trocam sinais entre si, e às vezes você pega um.
  await esperar(primeira ? 1300 : 600);
  if (minha !== sessao) return;
  const recados = [];
  for (let s = 1; s < cfg.n; s += 1) {
    const sinal = fazerSinal(e, s);
    if (equipe(s) === 0) recados.push(`${nome(s)} ${SINAIS[sinal.tipo].gesto}: ${SINAIS[sinal.tipo].diz}${sinal.envido ? ', e tem envido bom' : ''}.`);
    else if (Math.random() < 0.25) recados.push(`Você pegou o sinal de ${nome(s)}: ${SINAIS[sinal.tipo].diz}.`);
  }
  if (recados.length) {
    avisar(recados.join(' '));
    for (let s = 2; s < cfg.n; s += 2) falar(s, `(${SINAIS[e.sinais[s].tipo].gesto})`, 1600);
    await esperar(1500);
    if (minha !== sessao) return;
  }
  ocupado = false;
  laco();
}

// ---------- o andamento ----------
async function laco() {
  const minha = sessao;
  for (;;) {
    if (minha !== sessao) return;
    desenhar();
    if (e.fase === 'fim_partida') { fimDaPartida(); return; }
    if (e.fase === 'fim_mao') { fimDaMao(); return; }
    const s = vezDeEquipes(e);
    if (s === 0) { ocupado = false; desenharAcoes(); return; }
    ocupado = true;
    desenharAcoes();
    await esperar(reduzir() ? 350 : 750 + Math.random() * 400);
    if (minha !== sessao || vezDeEquipes(e) !== s) continue;
    const acao = decidirEquipes(e, s, cfg.perfil, Math.random);
    if (acao) aplicar(s, acao);
    await esperar(280);
  }
}

function jogar(s, acao) {
  aplicar(s, acao);
  laco();
}

function aplicar(s, acao) {
  const r = agirEquipes(e, s, acao);
  e = r.estado;
  for (const ev of r.eventos) narrar(ev, s);
}

function narrar(ev, s) {
  if (ev.tipo === 'acao') {
    if (ev.acao === 'carta') {
      const lugar = raiz.querySelector(`[data-jogada="${s}"]`);
      lugar.innerHTML = `<div class="te-carta-jogada ${reduzir() ? '' : 'te-voando'}">${svgCarta(ev.carta)}</div>`;
      lugar.setAttribute('aria-label', `${nome(s)} jogou ${nomeCarta(ev.carta)}`);
      return;
    }
    if (s !== 0) {
      const fala = FALA[ev.acao] ?? (ev.acao === 'quero' || ev.acao === 'nao_quero' || ev.acao === 'baralho' ? sortearDe(quem(s).falas[ev.acao]) : ROTULO[ev.acao]);
      falar(s, fala);
    } else falar(0, FALA[ev.acao] ?? ROTULO[ev.acao]);
    if (FALA[ev.acao]) avisar(`${nome(s)}: ${FALA[ev.acao]}`);
  }
  if (ev.tipo === 'rodada') {
    const txt = ev.quem === -1 ? 'Parda!' : `${ev.quem === 0 ? 'Nossa' : 'Deles'}: ${nome(ev.lugar)} levou a ${ev.numero}ª.`;
    avisar(txt);
    // Limpa as cartas da rodada um pouco depois, para dar tempo de ver.
    const minha = sessao;
    const n = ev.numero;
    setTimeout(() => {
      if (minha !== sessao || e.rodadas.length === n) return;
      raiz.querySelectorAll('.te-jogada').forEach((x) => { x.innerHTML = ''; });
    }, 1300);
  }
  if (ev.tipo === 'envido_comparado') {
    avisar(`Envido: ${NOME_EQUIPE[0]} ${ev.melhor[0]} x ${ev.melhor[1]} ${NOME_EQUIPE[1]}. ${ev.quem === 0 ? 'É nosso' : 'É deles'} (${nome(ev.lugar)}).`);
  }
  if (ev.tipo === 'flor_comparada') avisar(`Flor contra flor: ${ev.pontos[0]} x ${ev.pontos[1]}. ${ev.quem === 0 ? 'A nossa é maior!' : 'A deles é maior.'}`);
  if (ev.tipo === 'pontos') {
    const placa = raiz.querySelector('#te-placar');
    placa.classList.remove('te-subiu'); void placa.offsetWidth; placa.classList.add('te-subiu');
  }
}

function fimDaMao() {
  ocupado = false;
  const ganhou = e.vencedorMao === 0;
  const linhas = e.resumo.map((r) => `${MOTIVO[r.motivo] ?? r.motivo}: +${r.valor} ${r.quem === 0 ? 'pra nós' : 'pra eles'}`).join(' · ');
  avisar(`${ganhou ? 'Mão nossa!' : 'Mão deles.'} ${linhas}`);
  for (let s = 1; s < cfg.n; s += 1) if (equipe(s) === e.vencedorMao && Math.random() < 0.4) { falar(s, sortearDe(quem(s).falas.ganhou)); break; }
  // Mostra as cartas que sobraram na mão de todo mundo.
  raiz.querySelectorAll('.te-lugar').forEach((el) => {
    const s = Number(el.dataset.lugar);
    if (s) el.querySelector('.te-versos').innerHTML = e.cartas[s].map((c) => `<span class="te-mini">${svgCarta(c, false)}</span>`).join('');
  });
  raiz.querySelector('#te-acoes').innerHTML = '<button type="button" class="tr-botao tr-principal" data-te="proxima">Próxima mão</button>';
  raiz.querySelector('#te-mao').innerHTML = '';
  raiz.querySelector('[data-te="proxima"]').focus({ preventScroll: true });
}

function fimDaPartida() {
  const venceu = e.vencedor === 0;
  anotarFicha(cfg.n, venceu);
  const f = fichaEquipes(cfg.n);
  const fim = raiz.querySelector('#te-fim');
  const parceiros = [...Array(cfg.n).keys()].filter((s) => s && equipe(s) === 0);
  fim.innerHTML = `<div class="tr-fim-cartao">
    <div class="te-fim-rostos">${parceiros.map((s) => svgAdversario(LUGARES[cfg.n][s], venceu ? 'feliz' : 'serio')).join('')}</div>
    <h2>${venceu ? 'Vitória da equipe!' : 'Eles levaram.'}</h2>
    <p>${e.pontos[0]} a ${e.pontos[1]}. ${quem(parceiros[0]).curto}: “${sortearDe(venceu ? ['Ganhamos! Que dupla!', 'Essa foi nossa, parceiro!', 'Joga muito, hein?'] : ['Na próxima a gente pega eles.', 'Faltou carta, não faltou coragem.', 'Revanche?'])}”</p>
    <p>${cfg.n === 4 ? 'Duplas' : 'Trios'}: você venceu ${f.venceu} de ${f.jogou}.</p>
    <button type="button" class="tr-botao tr-principal" data-te="de-novo">Jogar de novo</button>
    <button type="button" class="tr-botao" data-te="sair">Trocar o modo</button>
  </div>`;
  fim.hidden = false;
  fim.querySelector('button').focus({ preventScroll: true });
}

function mandarSinal() {
  if (sinalFeito) return;
  sinalFeito = true;
  const s = fazerSinal(e, 0);
  avisar(`Você ${SINAIS[s.tipo].gesto} pro parceiro: avisa que ${SINAIS[s.tipo].diz.replace(/^(não )?tem/, (m) => `você ${m}`)}${s.envido ? ', e que tem envido bom' : ''}.`);
  desenharAcoes();
}

// ---------- desenho ----------
let tempoBalao = {};
function falar(s, texto, ms = 2200) {
  const b = raiz.querySelector(`[data-lugar="${s}"] .te-balao`);
  if (!b || !texto) return;
  b.textContent = texto;
  b.hidden = false;
  clearTimeout(tempoBalao[s]);
  tempoBalao[s] = setTimeout(() => { b.hidden = true; }, ms);
  if (s) {
    const rosto = raiz.querySelector(`[data-lugar="${s}"] .te-rosto`);
    const humor = /!/.test(texto) ? 'feliz' : /não/i.test(texto) ? 'serio' : 'calmo';
    rosto.innerHTML = svgAdversario(LUGARES[cfg.n][s], humor);
  }
}

function avisar(texto) { raiz.querySelector('#te-aviso').textContent = texto; }

function desenhar() {
  const valor = e.truco.pendente ? `${ROTULO[['', '', 'truco', 'retruco', 'vale_quatro'][e.truco.pendente.nivel]]} na mesa` : `A mão vale ${e.truco.valor}`;
  raiz.querySelector('#te-placar').innerHTML = `
    <div class="te-time te-nos"><b>${NOME_EQUIPE[0]}</b><strong>${e.pontos[0]}</strong>${svgFeijoes(e.pontos[0], e.alvo)}</div>
    <div class="te-valor">${valor}<span>${e.alvo} pontos</span></div>
    <div class="te-time te-eles"><b>${NOME_EQUIPE[1]}</b><strong>${e.pontos[1]}</strong>${svgFeijoes(e.pontos[1], e.alvo)}</div>`;
  raiz.querySelector('#te-centro').innerHTML = [0, 1, 2].map((i) => {
    const r = e.rodadas[i];
    const v = r?.vencedor;
    const cls = v === 0 ? 'te-r-nos' : v === 1 ? 'te-r-eles' : v === -1 ? 'te-r-parda' : '';
    return `<span class="te-rodada ${cls}" title="${i + 1}ª rodada">${i + 1}ª</span>`;
  }).join('');
  const vez = vezDeEquipes(e);
  raiz.querySelectorAll('.te-lugar').forEach((el) => {
    const s = Number(el.dataset.lugar);
    el.classList.toggle('te-vez', vez === s);
    el.classList.toggle('te-e-mao', e.mao === s);
    if (s && e.fase === 'jogando') el.querySelector('.te-versos').innerHTML = e.cartas[s].map(() => `<span class="te-mini">${svgVerso()}</span>`).join('');
  });
  // Suas cartas.
  const minhas = acoesEquipes(e, 0).filter((a) => typeof a !== 'string').map((a) => a.i);
  raiz.querySelector('#te-mao').innerHTML = e.cartas[0].map((c, i) => `<button type="button" class="tr-carta te-minha" data-i="${i}" aria-label="Jogar ${nomeCarta(c)}" ${minhas.includes(i) && !ocupado ? '' : 'disabled'}>${svgCarta(c)}</button>`).join('');
}

function desenharAcoes() {
  const caixa = raiz.querySelector('#te-acoes');
  const acoes = ocupado ? [] : acoesEquipes(e, 0).filter((a) => typeof a === 'string');
  let dica = '';
  if (!ocupado && e.envido.pendente && vezDeEquipes(e) === 0) {
    const v = valoresEnvidoEquipes(e);
    dica = `<p class="te-dica">${nome(e.envido.pendente.de)} cantou ${e.envido.lances.map((l) => ROTULO[l].toLowerCase()).join(', ')}. Você tem ${pontosEnvido(e.iniciais[0])} de envido. Quero vale ${v.aceito}; não quero dá ${v.recusado} pra eles.</p>`;
  } else if (!ocupado && e.truco.pendente && vezDeEquipes(e) === 0) {
    dica = `<p class="te-dica">${nome(e.truco.pendente.de)} pediu ${ROTULO[['', '', 'truco', 'retruco', 'vale_quatro'][e.truco.pendente.nivel]].toLowerCase()}. Se você quiser, a mão vale ${e.truco.pendente.nivel}.</p>`;
  } else if (!ocupado && temFlor(e.iniciais[0]) && acoesEquipes(e, 0).includes('flor')) {
    dica = `<p class="te-dica">Você tem flor (${pontosFlor(e.iniciais[0])}): tem que cantar.</p>`;
  } else if (ocupado) {
    const v = vezDeEquipes(e);
    dica = v !== null && v !== 0 ? `<p class="te-dica">Vez de ${nome(v)}…</p>` : '';
  }
  const podeSinal = !sinalFeito && !e.jogou[0] && e.fase === 'jogando';
  caixa.innerHTML = `${dica}<div class="te-botoes">${acoes.map((a) => `<button type="button" class="tr-botao ${['truco', 'retruco', 'vale_quatro', 'flor', 'quero'].includes(a) ? 'tr-principal' : ''}" data-acao="${a}">${ROTULO[a]}</button>`).join('')}
    ${podeSinal ? `<button type="button" class="tr-botao te-sinal" data-te="sinal" title="Mostra pro parceiro a sua melhor carta (${SINAIS[sinalDe(e.iniciais[0]).tipo].diz})">Fazer sinal</button>` : ''}</div>`;
  desenhar();
}
