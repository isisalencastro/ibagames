// Os módulos são importados sem ?v=: os de js/futebol/ se importam assim entre si, e um endereço
// diferente faria o navegador baixar e rodar o mesmo arquivo duas vezes. A Vercel revalida /js/ a cada visita.
// Tela do Camisa 10: carreira de jogador e de treinador. Desenha as telas, recebe os toques
// e chama o motor (js/futebol/motor.js) e a partida (js/futebol/partida.js).
import * as M from './futebol/motor.js?v=2e18423e';
import {
  ATRIBUTOS, ESTILOS, EVENTOS, FORMACOES, LIGAS, POSICOES, BENS } from './futebol/dados.js?v=ef62a55a';
import {
  criarPartida, melhorOpcao, passo, responder, resultado, responderJogado, escolherBatedor, batedorDoPenalti } from './futebol/partida.js?v=df98b4fd';
import { jogarLance } from './futebol/lance-tela.js?v=f9b210d4';
import { ESCUDOS } from './futebol/escudos.js?v=6d5dfbf2';
import { svgAvatar, editorAvatar, mudarAvatar, avatarAleatorio, g as gen } from './futebol/avatar.js?v=b726cc6b';
import * as P from './futebol/plantel.js?v=d53c210f';

const CHAVE = 'iba:futebol:v1';
const app = document.getElementById('fb-app');
const rng = Math.random;
const esperar = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const CAMISA = { ata: 9, mei: 10, zag: 4 };
// Cores da roupa do avatar: as do clube (a segunda clara o bastante para aparecer).
function coresDo(id) {
  const c = id && estado?.mundo?.clubes?.[id];
  return c ? [c.cor1, c.cor2] : ['#185CB6', '#FFFFFF'];
}

// ---------- o que fica guardado ----------
function carregar() {
  try {
    const e = JSON.parse(localStorage.getItem(CHAVE));
    if (e?.versao !== M.VERSAO) return null;
    if (e.jogador) M.completarJogador(e.jogador);
    if (e.treinador) M.completarTreinador(e.treinador, e.mundo);
    return e;
  } catch { return null; }
}
let estado = carregar();
function guardar() {
  try {
    if (estado) localStorage.setItem(CHAVE, JSON.stringify(estado)); else localStorage.removeItem(CHAVE);
  } catch { /* sem armazenamento: a carreira vale só nesta visita */ }
}

// ---------- abas da barra (Painel, Jogador ou Elenco, Tabela, Calendário, Carreira) ----------
const barraAbas = document.getElementById('app-abas');
function abas(atual, travadas = false) {
  if (!barraAbas) return;
  if (!estado || !atual) { barraAbas.innerHTML = ''; return; }
  const lista = [['painel', 'Painel'], estado.modo === 'jogador' ? ['jogador', 'Jogador'] : ['elenco', 'Elenco'], ['tabela', 'Tabela'], ['calendario', 'Calendário'], ['carreira', 'Carreira']];
  barraAbas.innerHTML = lista.map(([id, nome]) => `<button type="button" class="app-aba" data-aba="${id}"${id === atual ? ' aria-current="page"' : ''}${travadas ? ' disabled' : ''}>${nome}</button>`).join('');
}

// Muda a cada tela: uma partida que estava rodando para sozinha quando a pessoa sai dela.
let sessao = 0;
function mostrar(html, foco = true) {
  sessao += 1;
  app.innerHTML = html;
  if (foco) {
    const alvo = app.querySelector('[data-foco]') ?? app.querySelector('h2');
    if (alvo) { alvo.setAttribute('tabindex', '-1'); alvo.focus({ preventScroll: true }); }
  }
  const topo = app.getBoundingClientRect().top;
  if (topo < 0) app.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
}

// ---------- peças ----------
const clube = (id) => estado.mundo.clubes[id];
function escudo(c, tam = 34) {
  if (ESCUDOS[c.id]) return `<img class="fb-escudo" style="width:${tam}px;height:${Math.round(tam * 1.18)}px;object-fit:contain" src="../assets/escudos/${ESCUDOS[c.id]}" alt="" />`;
  return `<svg class="fb-escudo" style="width:${tam}px;height:${Math.round(tam * 1.18)}px" viewBox="0 0 34 40" aria-hidden="true"><path d="M17 1 32 6V19Q32 32 17 39 2 32 2 19V6Z" fill="${c.cor1}" stroke="rgba(255,255,255,.55)" stroke-width="1.5"/><path d="M2 17H32V22H2Z" fill="${c.cor2}" opacity=".9"/><text x="17" y="${c.sigla.length > 2 ? 15 : 16}" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="800" font-size="8.5" fill="${c.cor2}">${c.sigla}</text></svg>`;
}
function rotuloClube(id, sub = '') {
  const c = clube(id);
  return `<div class="fb-clube">${escudo(c)}<div><b>${esc(c.nome)}</b><small>${sub || `${LIGAS[c.liga].nome} · nível ${c.forca}`}</small></div></div>`;
}
const barra = (v, max = 100, cap = null) => `<span class="fb-barra"><i style="width:${Math.max(0, Math.min(100, (v / max) * 100))}%"></i>${cap ? `<b style="left:${Math.min(100, (cap / max) * 100)}%"></b>` : ''}</span>`;

// ---------- início ----------
function telaInicio() {
  abas(null);
  let continuar = '';
  if (estado) {
    const quem = estado.modo === 'jogador' ? estado.jogador : estado.treinador;
    const sub = estado.modo === 'jogador'
      ? `${POSICOES[quem.pos].nome}, ${quem.idade} anos, no ${clube(quem.clube).nome}`
      : `Treinador do ${clube(quem.clube).nome}`;
    continuar = `<button type="button" class="fb-escolha" data-acao="continuar" data-foco><strong>Continuar a carreira de ${esc(quem.nome)}</strong><span>${esc(sub)} · temporada ${estado.ano}</span></button>`;
  }
  mostrar(`
    <p class="fb-sobre">Camisa 10</p>
    <h2 class="fb-manchete">De promessa<br><em>a craque.</em></h2>
    ${continuar ? `<div class="fb-cartao" style="padding:0;border:0;background:none;box-shadow:none">${continuar}</div>` : ''}
    <div class="fb-grade">
      <button type="button" class="fb-escolha" data-acao="novo-jogador"><strong>Jogador</strong><span>Comece aos 17 anos na Série B. Nos lances, você escolhe a jogada. Sete ligas e três copas pela frente.</span></button>
      <button type="button" class="fb-escolha" data-acao="novo-treinador"><strong>Treinador</strong><span>Assuma um time pequeno, escale, escolha o estilo e mexa no intervalo. A diretoria cobra o objetivo.</span></button>
    </div>
    ${estado ? '<p style="margin-top:12px;color:var(--apagado);font-size:.85rem">Começar outra carreira apaga a que está salva.</p>' : ''}
  `);
}

// Avatar em edição na tela de criação (jogador ou treinador).
let avatarNovo = null;
const CORES_NOVO = ['#185CB6', '#FFFFFF'];
function desenharEditor(papel) {
  const caixa = app.querySelector('#fb-avatar');
  if (caixa) caixa.innerHTML = editorAvatar(avatarNovo, { papel, cores: CORES_NOVO, num: papel === 'jogador' ? CAMISA[app.querySelector('[data-pos][aria-pressed="true"]')?.dataset.pos ?? 'ata'] : '' });
}

function telaNovoJogador() {
  abas(null);
  avatarNovo = avatarAleatorio(rng);
  const sugestao = M.nomeAleatorio('br-b', rng);
  mostrar(`
    <p class="fb-sobre">Nova carreira · Jogador</p>
    <h2 class="fb-manchete">Quem é o <em>novo craque?</em></h2>
    <form class="fb-cartao" id="fb-form-jogador">
      <label class="fb-rotulo" for="fb-nome">Nome na camisa</label>
      <input class="fb-campo-texto" id="fb-nome" name="nome" maxlength="22" value="${esc(sugestao)}" autocomplete="off" data-foco />
      <fieldset><legend>Seu jogador</legend><div id="fb-avatar"></div></fieldset>
      <fieldset>
        <legend>Posição</legend>
        <div class="fb-opcoes-pos">
          ${['ata', 'mei', 'zag'].map((p, i) => `<button type="button" class="fb-escolha" data-pos="${p}" aria-pressed="${i === 0}"><strong>${POSICOES[p].nome}</strong><span>${M.atributosDe(p).slice(0, 2).map((k) => ATRIBUTOS[k]).join(', ')}</span></button>`).join('')}
        </div>
      </fieldset>
      <div class="fb-acoes"><button type="submit" class="fb-botao fb-principal">Começar a carreira</button><button type="button" class="fb-botao" data-acao="inicio">Voltar</button></div>
    </form>
  `, false);
  desenharEditor('jogador');
  app.querySelector('#fb-nome').focus();
}

function telaNovoTreinador() {
  abas(null);
  avatarNovo = { ...avatarAleatorio(rng), roupa: 'agasalho' };
  const mundo = M.criarMundo();
  const ids = M.clubesIniciais(mundo);
  mostrar(`
    <p class="fb-sobre">Nova carreira · Treinador</p>
    <h2 class="fb-manchete">Qual time <em>aposta em você?</em></h2>
    <form class="fb-cartao" id="fb-form-treinador">
      <label class="fb-rotulo" for="fb-nome">Seu nome</label>
      <input class="fb-campo-texto" id="fb-nome" name="nome" maxlength="22" value="${gen(avatarNovo, 'Professor', 'Professora')} ${esc(M.nomeAleatorio('br-b', rng).split(' ')[1])}" autocomplete="off" />
      <fieldset><legend>Você à beira do campo</legend><div id="fb-avatar"></div></fieldset>
      <fieldset>
        <legend>Os clubes da Série B que procuram técnico</legend>
        <div class="fb-grade">
          ${ids.map((id, i) => { const c = mundo.clubes[id]; return `<button type="button" class="fb-escolha" data-clube="${id}" aria-pressed="${i === 0}"><div class="fb-clube">${escudo(c)}<div><b>${esc(c.nome)}</b><small>Série B · nível ${c.forca}</small></div></div></button>`; }).join('')}
        </div>
      </fieldset>
      <div class="fb-acoes"><button type="submit" class="fb-botao fb-principal">Assinar contrato</button><button type="button" class="fb-botao" data-acao="inicio">Voltar</button></div>
    </form>
  `, false);
  desenharEditor('treinador');
  app.querySelector('#fb-nome').focus();
}

// ---------- painel ----------
// Acha o próximo jogo do usuário, fechando as datas em que ele não joga (eliminado de copa).
function proximoJogo() {
  for (;;) {
    if (M.temporadaAcabou(estado)) return null;
    const jogo = M.jogoDaData(estado, rng);
    if (jogo) return jogo;
    M.fecharData(estado, null, rng);
  }
}

function cartaoJogador(j, subiu = null) {
  const nivel = M.nivelDe(j);
  const pot = M.potencialDe(j);
  return `
    <div class="fb-cartao">
      <div class="fb-ficha-topo">
        <div class="fb-avatar-mini">${svgAvatar(j.avatar, { cores: coresDo(j.clube), num: CAMISA[j.pos] })}</div>
        <div style="flex:1"><h2>${esc(j.nome)}</h2><p>${POSICOES[j.pos].nome} · ${j.idade} anos</p></div>
        <div class="fb-camisa"><small>CAMISA</small><b>${CAMISA[j.pos]}</b></div>
      </div>
      <div class="fb-numeros">
        <div><small>Nível</small><b class="fb-grande">${nivel}</b><span>de ${pot}</span></div>
        <div><small>Em campo</small><b class="fb-verde">${M.formaDe(j)}</b></div>
        <div><small>Fama</small><b>${Math.round(j.reputacao)}</b></div>
        <div class="fb-progresso"><i style="width:${(nivel / pot) * 100}%"></i></div>
      </div>
      <ul class="fb-atributos">
        ${M.atributosDe(j.pos).map((k) => `<li><strong>${ATRIBUTOS[k]}</strong>${barra(j.attrs[k], 100, j.pot[k])}<em class="${subiu === k ? 'fb-subiu' : ''}">${j.attrs[k]} <small>/ ${j.pot[k]}</small></em></li>`).join('')}
      </ul>
    </div>`;
}

function cartaoProximo(jogo) {
  if (!jogo) return '';
  return `
    <div class="fb-cartao fb-proximo">
      <p class="fb-sobre" style="margin:0">Próximo jogo · ${esc(jogo.rotulo)}</p>
      <div class="fb-confronto">${rotuloClube(jogo.casa)}<span class="fb-x">x</span>${rotuloClube(jogo.fora)}</div>
      <div class="fb-acoes" style="margin-top:0"><button type="button" class="fb-botao fb-principal" style="flex:2" data-acao="jogar">Entrar em campo</button><button type="button" class="fb-botao" style="flex:1" data-acao="simular">Simular jogo</button></div>
    </div>`;
}

function telaPainel() {
  estado.etapa = 'painel';
  abas('painel');
  const jogo = proximoJogo();
  if (!jogo) { fimDeTemporada(); return; }
  guardar();
  const t = estado.temporada;
  if (estado.modo === 'jogador') {
    const j = estado.jogador;
    const media = j.temp.jogos ? (j.temp.notas / j.temp.jogos).toFixed(1) : '–';
    mostrar(`
      ${cartaoJogador(j)}
      <div class="fb-cartao fb-cartao-2">
        ${rotuloClube(j.clube, `${LIGAS[clube(j.clube).liga].nome} · ${j.papel} · ${M.dinheiro(j.salario)} por mês`)}
        <p class="fb-linha-info" style="margin-top:10px">Temporada ${estado.ano}: <b>${plural(j.temp.jogos, 'jogo', 'jogos')}</b> <b>${plural(j.temp.gols, 'gol', 'gols')}</b> <b>${plural(j.temp.ass, 'assistência', 'assistências')}</b> <span>nota média <b>${media}</b></span></p>
        <p class="fb-linha-info" style="margin-top:6px">Energia <b style="color:var(--${COR_ENERGIA[M.estadoDaEnergia(j.energia).cor]})">${j.energia} · ${M.estadoDaEnergia(j.energia).nome}</b> · Moral <b>${j.moral}</b>${j.selecao ? ` · <b>${plural(j.selecao, 'convocação', 'convocações')}</b> pra Seleção` : ''}${j.lesao ? ` · <b style="color:var(--vermelho)">Lesionado, fora de ${plural(j.lesao, 'jogo', 'jogos')}</b>` : ''}</p>
      </div>
      ${cartaoProximo(jogo)}
    `);
  } else {
    const tr = estado.treinador;
    const c = clube(tr.clube);
    const pos = M.classificacao(t.tabelas[c.liga], estado.mundo.clubes).findIndex((l) => l.id === c.id) + 1;
    const al = P.alertas(tr);
    const avisos = [
      al.lesionados.length && `<li><b style="color:var(--vermelho)">${plural(al.lesionados.length, 'machucado', 'machucados')}</b>: ${al.lesionados.map((a) => `${esc(a.nome)} (${a.lesao})`).join(', ')}</li>`,
      al.cansados.length && `<li><b style="color:var(--amarelo)">${plural(al.cansados.length, 'titular cansado', 'titulares cansados')}</b>: ${al.cansados.map((a) => `${esc(a.nome)} (${a.energia})`).join(', ')}</li>`,
      al.contratos.length && `<li><b>${plural(al.contratos.length, 'contrato acaba', 'contratos acabam')}</b> no fim da temporada: ${al.contratos.map((a) => esc(a.nome)).join(', ')}</li>`,
      al.chateados.length && `<li><b>${plural(al.chateados.length, 'insatisfeito', 'insatisfeitos')}</b>: ${al.chateados.map((a) => esc(a.nome)).join(', ')}</li>`,
    ].filter(Boolean);
    mostrar(`
      <p class="fb-sobre">Temporada ${estado.ano} · ${esc(tr.nome)}</p>
      <div class="fb-cartao">
        <div class="fb-treinador-topo"><div class="fb-avatar-mini">${svgAvatar(tr.avatar, { cores: coresDo(tr.clube), papel: 'treinador' })}</div>
        <div style="flex:1;min-width:0">${rotuloClube(tr.clube, `${LIGAS[c.liga].nome} · ${pos}º lugar · força do time ${c.forca}`)}</div></div>
        <div class="fb-numeros" style="grid-template-columns:repeat(3,1fr)">
          <div><small>Jogos</small><b>${tr.temp.jogos}</b></div>
          <div><small>V · E · D</small><b>${tr.temp.v} · ${tr.temp.e} · ${tr.temp.d}</b></div>
          <div><small>Caixa</small><b>${M.dinheiro(tr.caixa)}</b></div>
        </div>
        <p class="fb-linha-info" style="margin:12px 0 6px">Objetivo da diretoria: <b>${esc(tr.objetivo.texto)}</b></p>
        <p class="fb-linha-info" style="margin-bottom:6px">Moral do elenco: <b>${tr.moral}</b> · Confiança da diretoria: <b>${tr.confianca}%</b></p>
        <div class="fb-medidor ${tr.confianca < 30 ? 'fb-baixo' : ''}"><i style="width:${tr.confianca}%"></i></div>
        <p class="fb-linha-info" style="margin-top:12px">Esquema <b>${tr.formacao}</b> · estilo <b>${ESTILOS[tr.estilo].nome}</b> · treino <b>${P.TREINOS_TIME[tr.treino ?? 'equilibrado'].nome}</b></p>
        <p class="fb-linha-info" style="margin-top:6px">Folha <b>${M.dinheiro(P.folhaMensal(tr))}</b> por mês · elenco <b>${tr.elenco.length}</b> de ${M.MAX_ELENCO}</p>
      </div>
      ${avisos.length ? `<div class="fb-cartao"><p class="fb-rotulo">Pede atenção</p><ul class="fb-lista">${avisos.join('')}</ul></div>` : ''}
      ${cartaoProximo(jogo)}
      <div class="fb-acoes fb-acoes-4"><button type="button" class="fb-botao" data-acao="escalacao">Escalação</button><button type="button" class="fb-botao" data-aba="elenco">Plantel</button><button type="button" class="fb-botao" data-acao="mercado-aberto">Mercado</button><button type="button" class="fb-botao" data-acao="base">Base${tr.base?.length ? ` (${tr.base.length})` : ''}</button></div>
    `);
  }
}

// ---------- escalação (treinador) ----------
let rascunho = null;
function telaEscalacao() {
  abas('elenco');
  const tr = estado.treinador;
  if (!rascunho) rascunho = { formacao: tr.formacao, estilo: tr.estilo, titulares: [...tr.titulares] };
  const r = rascunho;
  const erro = M.validarEscalacao(tr.elenco, r.titulares);
  const forca = M.forcaDoTime(tr.elenco, r.titulares, r.formacao);
  const ordem = ['gol', 'zag', 'mei', 'ata'];
  const elenco = [...tr.elenco].sort((a, b) => ordem.indexOf(a.pos) - ordem.indexOf(b.pos) || b.ovr - a.ovr);
  mostrar(`
    <p class="fb-sobre">${esc(clube(tr.clube).nome)}</p>
    <h2 class="fb-manchete" data-foco>Escalação</h2>
    <div class="fb-cartao">
      <p class="fb-rotulo">Esquema</p>
      <div class="fb-segmento">${Object.keys(FORMACOES).map((f) => `<button type="button" class="fb-botao" data-formacao="${f}" aria-pressed="${r.formacao === f}">${f}</button>`).join('')}</div>
      <p class="fb-rotulo" style="margin-top:12px">Estilo</p>
      <div class="fb-segmento">${Object.entries(ESTILOS).map(([k, e]) => `<button type="button" class="fb-botao" data-estilo="${k}" aria-pressed="${r.estilo === k}">${e.nome}</button>`).join('')}</div>
      <p class="fb-linha-info" style="margin-top:12px">Força com esta escalação: <b>${forca}</b> · ${r.titulares.length} de 11</p>
      <p class="fb-aviso-escalacao" role="status">${erro}</p>
    </div>
    <div class="fb-cartao">
      <ul class="fb-elenco">
        ${elenco.map((a) => `<li class="${a.lesao ? 'fb-machucado' : ''}"><label><input type="checkbox" data-titular="${a.id}" ${r.titulares.includes(a.id) ? 'checked' : ''} ${a.lesao && !r.titulares.includes(a.id) ? 'disabled' : ''} /><span class="fb-pos">${POSICOES[a.pos].curto}</span><span>${esc(a.nome)}${a.lesao ? ` <small style="color:var(--vermelho)">machucado (${a.lesao})</small>` : ''}</span><span class="fb-ovr">${a.ovr}</span>${barrinha(a.energia, COR_ENERGIA[M.estadoDaEnergia(a.energia).cor] ?? 'verde')}</label></li>`).join('')}
      </ul>
    </div>
    <div class="fb-acoes">
      <button type="button" class="fb-botao fb-principal" data-acao="salvar-escalacao" ${erro ? 'disabled' : ''}>Confirmar</button>
      <button type="button" class="fb-botao" data-acao="melhores">Escalar os melhores</button>
      <button type="button" class="fb-botao" data-acao="cancelar-escalacao">Voltar</button>
    </div>
  `, false);
}

// ---------- partida ----------
let partida = null;
const COR_ENERGIA = { verde: 'verde', amarelo: 'amarelo', laranja: 'amarelo', vermelho: 'vermelho' };
// Lances jogáveis (minijogo no campo) ou só os botões de escolha. Fica guardado.
let jogaveis = (() => { try { return localStorage.getItem('iba:futebol:lances') !== '0'; } catch { return true; } })();
function mudarJogaveis(valor) {
  jogaveis = valor;
  try { localStorage.setItem('iba:futebol:lances', jogaveis ? '1' : '0'); } catch { /* vale só nesta visita */ }
  document.querySelectorAll('[data-fb="lances"]').forEach((b) => b.setAttribute('aria-pressed', String(jogaveis)));
}

let rapido = (() => { try { return localStorage.getItem('iba:futebol:rapido') === '1'; } catch { return false; } })();
function mudarVelocidade(valor) {
  rapido = valor;
  try { localStorage.setItem('iba:futebol:rapido', rapido ? '1' : '0'); } catch { /* vale só nesta visita */ }
  document.querySelectorAll('[data-fb="velocidade"]').forEach((b) => b.setAttribute('aria-pressed', String(rapido)));
  const botao = app.querySelector('[data-acao="rapido"]');
  if (botao) { botao.setAttribute('aria-pressed', String(rapido)); botao.textContent = rapido ? 'Velocidade normal' : 'Mais rápido'; }
}

// Monta a partida da data atual, nos dois modos.
function montarPartida() {
  const jogo = proximoJogo();
  const meuId = M.clubeDoUsuario(estado);
  const meu = clube(meuId);
  const lado = jogo.casa === meuId ? 'casa' : 'fora';
  const base = { casa: clube(jogo.casa), fora: clube(jogo.fora), lado, mataMata: jogo.mataMata, liga: meu.liga };
  if (estado.modo === 'jogador') {
    const j = estado.jogador;
    const titular = !j.lesao && rng() < M.chanceDeTitular(j, meu);
    const entra = j.lesao ? null : titular ? 0 : (rng() < 0.7 ? M.entre(18, 24, rng) * 3 : null);
    partida = criarPartida({
      ...base, modo: 'jogador', jogador: { nome: j.nome, pos: j.pos, attrs: j.attrs, moral: j.moral, formaExtra: j.formaExtra, energia: j.energia }, entra,
    }, rng);
  } else {
    const tr = estado.treinador;
    partida = criarPartida({
      ...base, modo: 'treinador', elenco: tr.elenco, titulares: tr.titulares, estilo: tr.estilo, forca: M.forcaDoTime(tr.elenco, tr.titulares, tr.formacao) + M.bonusMoral(tr.moral) + (tr.bonusTatico ?? 0),
    }, rng);
    partida.titularesInicio = [...tr.titulares];
    partida.promessasQuebradas = P.cobrarPromessas(tr);
  }
  partida.jogo = jogo;
  return base;
}

// Simular: o jogo acontece todo de uma vez, com as decisões que o próprio jogo tomaria.
function simularJogo() {
  montarPartida();
  for (let n = 0; n < 1000; n += 1) {
    const e = passo(partida);
    if (!e) break;
    if (e.tipo === 'aguardando') responder(partida, melhorOpcao(partida));
  }
  fimDaPartida();
}

function jogar() {
  abas('painel', true);
  const base = montarPartida();
  const { jogo } = partida;
  const [a, b] = [base.casa, base.fora];
  mostrar(`
    <div class="fb-placar" aria-label="Placar">
      <div class="fb-placar-time"><i style="background:${a.cor1}"></i>${a.sigla}</div>
      <div class="fb-placar-gols" id="fb-gols">0 – 0</div>
      <div class="fb-placar-time">${b.sigla}<i style="background:${b.cor1}"></i></div>
    </div>
    <div class="fb-relogio"><span>${esc(jogo.rotulo)}</span><b id="fb-minuto">0'</b></div>
    <div class="fb-tempo"><i id="fb-tempo" style="width:0"></i></div>
    ${estado.modo === 'jogador' ? `<div class="fb-em-jogo" id="fb-em-jogo"></div>` : '<div style="height:10px"></div>'}
    <ol class="fb-narracao" id="fb-narracao" aria-label="Narração"></ol>
    <div id="fb-decisao"></div>
    <div class="fb-controles">
      <button type="button" class="fb-botao" data-acao="rapido" aria-pressed="${rapido}">${rapido ? 'Velocidade normal' : 'Mais rápido'}</button>
      <button type="button" class="fb-botao" data-acao="pular">Pular até o próximo lance</button>
    </div>
  `, false);
  atualizarEmJogo();
  rodar();
}

function atualizarEmJogo() {
  const caixa = document.getElementById('fb-em-jogo');
  if (!caixa || !partida.j) return;
  const { j } = partida;
  const estado2 = j.saiu ? 'Expulso' : j.emCampo ? 'Em campo' : (j.entra === null ? 'No banco' : 'No banco, aquecendo');
  caixa.innerHTML = `<span>${esc(estado.jogador.nome)} · ${estado2}</span><span><b>${j.gols}</b> gols · <b>${j.ass}</b> ass. · nota <b class="fb-nota">${(Math.round(Math.max(3, Math.min(10, j.nota)) * 10) / 10).toFixed(1)}</b></span>`;
}

let pularAte = false;
async function rodar() {
  const minha = sessao;
  const lista = document.getElementById('fb-narracao');
  for (;;) {
    if (minha !== sessao) return;
    const e = passo(partida);
    if (!e) return;
    if (e.tipo === 'aguardando') return;
    if (e.min !== undefined) {
      document.getElementById('fb-minuto').textContent = `${e.min}'`;
      document.getElementById('fb-tempo').style.width = `${(e.min / 90) * 100}%`;
    }
    if (e.tipo === 'decisao') {
      pularAte = false;
      decisaoAtual = e;
      if (jogaveis && e.jogavel && !e.jogavel.escolher) { minijogo(e, null); return; }
      mostrarDecisao(e);
      return;
    }
    const li = document.createElement('li');
    let classe = e.classe ? `fb-${e.classe}` : '';
    if (e.tipo === 'gol') classe = e.nosso ? 'fb-gol-nosso' : 'fb-gol-deles';
    if (e.tipo === 'apito' || e.tipo === 'fim') classe = 'fb-apito';
    li.innerHTML = `<span>${e.min}'</span><span class="${classe}">${esc(e.texto)}</span>`;
    lista.append(li);
    lista.scrollTop = lista.scrollHeight;
    if (e.tipo === 'gol') {
      document.getElementById('fb-gols').textContent = `${e.placar[0]} – ${e.placar[1]}`;
      atualizarEmJogo();
      if (!pularAte || e.seu) await festa(e);
    } else if (e.classe) atualizarEmJogo();
    if (e.tipo === 'fim') { await esperar(pularAte ? 300 : 1200); if (minha === sessao) fimDaPartida(); return; }
    await esperar(pularAte ? 40 : rapido ? 300 : 900);
  }
}

async function festa(e) {
  const div = document.createElement('div');
  div.className = `fb-gol ${e.nosso ? '' : 'fb-gol-deles'}`;
  div.setAttribute('aria-hidden', 'true');
  div.innerHTML = `<span>${e.nosso ? (e.golaco ? 'GOLAÇO!' : 'GOL!') : `Gol do ${esc(partida.siglas[e.lado])}`}</span>`;
  app.append(div);
  await esperar(reduzir ? 700 : 1500);
  div.remove();
}

function mostrarDecisao(e) {
  const caixa = document.getElementById('fb-decisao');
  caixa.innerHTML = `
    <div class="fb-decisao" role="group" aria-labelledby="fb-pergunta">
      <p id="fb-pergunta"><span>${e.min}'</span>${esc(e.texto)}</p>
      <div class="fb-decisao-opcoes">
        ${e.opcoes.map((op, i) => `<button type="button" class="fb-escolha" data-opcao="${i}"><strong>${esc(op.texto)}</strong>${op.dica ? `<span>${esc(op.dica)}</span>` : ''}</button>`).join('')}
      </div>
    </div>`;
  caixa.querySelector('button').focus({ preventScroll: true });
  caixa.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'nearest' });
}

let decisaoAtual = null;

// Abre o minijogo do lance. batedor: atleta do pênalti no modo treinador (ou null para o próprio jogador).
async function minijogo(e, batedor, i = null) {
  const minha = sessao;
  const meuId = M.clubeDoUsuario(estado);
  const adv = clube(partida.jogo.casa === meuId ? partida.jogo.fora : partida.jogo.casa);
  const meu = clube(meuId);
  const j = estado.jogador;
  const eu = batedor
    ? { nome: batedor.nome, num: 9, attrs: { fin: batedor.ovr, tec: batedor.ovr, vel: batedor.ovr } }
    : { nome: j.nome, num: 10, attrs: j.attrs };
  // Os companheiros do lance têm nome, os mesmos na partida inteira: quando você toca e ele chuta, a tela e a
  // narração dizem que foi ele.
  partida.companheiros ??= [0, 1].map(() => ({ nome: M.nomeAleatorio(partida.cfg.liga, rng) }));
  const fim = await jogarLance({
    cfg: { ...e.jogavel, eu, companheiros: partida.companheiros, nivelNos: partida.forca[partida.u], nivelEles: partida.forca[partida.o], energia: batedor ? undefined : j.energia },
    min: e.min, texto: batedor ? `Pênalti! ${batedor.nome} vai pra bola.` : e.texto,
    cores: { nos: [meu.cor1, meu.cor2], eles: [adv.cor1, adv.cor2] }, reduzir, rng, podeDecidir: true,
  });
  if (minha !== sessao || !partida) return;
  if (!fim) {
    if (batedor) { document.getElementById('fb-decisao').innerHTML = ''; responder(partida, i); atualizarEmJogo(); rodar(); } else mostrarDecisao(e);
    return;
  }
  responderJogado(partida, fim);
  atualizarEmJogo();
  rodar();
}

function escolherOpcao(i) {
  if (jogaveis && decisaoAtual?.jogavel?.escolher) {
    const a = batedorDoPenalti(partida, i);
    escolherBatedor(partida, i);
    document.getElementById('fb-decisao').innerHTML = '';
    minijogo(decisaoAtual, a, i);
    return;
  }
  document.getElementById('fb-decisao').innerHTML = '';
  responder(partida, i);
  atualizarEmJogo();
  rodar();
}

let posJogo = null;
function fimDaPartida() {
  const res = resultado(partida);
  const { jogo } = partida;
  const meuId = M.clubeDoUsuario(estado);
  const adv = clube(jogo.casa === meuId ? jogo.fora : jogo.casa);
  estado.temporada.jogos.push({ i: estado.temporada.indice, casa: jogo.casa, fora: jogo.fora, placar: [res.casa, res.fora], pen: res.penaltisCasa, nota: res.jogou ? res.nota : null });
  M.fecharData(estado, res, rng);
  posJogo = { res, jogo, adv: adv.id };
  if (estado.modo === 'jogador') {
    const j = estado.jogador;
    M.anotarJogo(j, res);
    M.fecharSemana(estado);
    if (j.lesao > 0) j.lesao -= 1;
    else if (res.jogou) posJogo.lesao = M.rolarLesao(j, rng);
    posJogo.evento = M.sortearEvento(res, rng);
  } else {
    const antes = estado.treinador.confianca;
    posJogo.demitido = M.anotarTreinador(estado, res, adv.forca);
    posJogo.confianca = [antes, estado.treinador.confianca];
    posJogo.plantel = P.rodadaDoPlantel(estado, {
      titularesInicio: partida.titularesInicio ?? estado.treinador.titulares, titularesFim: partida.titulares, saidos: partida.saidos, emCasa: jogo.casa === meuId,
    }, res, rng);
    posJogo.promessas = partida.promessasQuebradas ?? [];
    if (!posJogo.demitido) posJogo.eventoT = P.sortearEventoTreinador(estado, res, rng);
  }
  estado.etapa = 'pos-jogo';
  estado.posJogo = posJogo;
  guardar();
  partida = null;
  telaPosJogo();
}

function linhaResultado(res, jogo) {
  const a = clube(jogo.casa);
  const b = clube(jogo.fora);
  let pen = '';
  if (res.penaltisCasa !== null && res.penaltisCasa !== undefined) pen = ` · ${res.penaltisCasa ? a.sigla : b.sigla} nos pênaltis`;
  return `${esc(a.nome)} ${res.casa} x ${res.fora} ${esc(b.nome)}${pen}`;
}

function telaPosJogo(treinou = null) {
  abas('painel', true);
  const { res, jogo } = estado.posJogo;
  const titulo = res.venceu ? 'Vitória!' : res.gf === res.gc ? 'Empate.' : 'Derrota.';
  if (estado.modo === 'jogador') {
    const j = estado.jogador;
    const resumo = res.jogou
      ? `<p class="fb-linha-info">Sua nota: <b class="fb-nota">${res.nota.toFixed(1)}</b> · <b>${plural(res.gols, 'gol', 'gols')}</b> · <b>${plural(res.ass, 'assistência', 'assistências')}</b></p>`
      : `<p class="fb-linha-info">Você ficou no banco o jogo inteiro. Treine para ganhar a vaga.</p>`;
    const machucado = estado.posJogo.lesao || (j.lesao && !treinou);
    const treino = machucado && !treinou
      ? `<p class="fb-linha-info" style="margin-bottom:10px"><b style="color:var(--vermelho)">${estado.posJogo.lesao ? 'Você se machucou no jogo.' : 'Departamento médico.'}</b> Fora de ${plural(j.lesao, 'jogo', 'jogos')}. Nesta semana, só recuperação.</p>
         <button type="button" class="fb-botao fb-principal fb-largo" data-acao="seguir">Seguir</button>`
      : treinou
      ? treinou.k === 'descanso'
        ? `<p class="fb-linha-info" style="margin-bottom:10px">Semana de descanso: <b>energia +${treinou.ganho}</b>.</p>
         <button type="button" class="fb-botao fb-principal fb-largo" data-acao="seguir" data-foco>Seguir</button>`
        : `<p class="fb-linha-info" style="margin-bottom:10px">${treinou.ganho ? `Treino bom: <b>${ATRIBUTOS[treinou.k]} +${treinou.ganho}</b>.` : `${ATRIBUTOS[treinou.k]} não subiu desta vez${j.attrs[treinou.k] >= j.pot[treinou.k] ? ': chegou no seu limite' : ''}.`}</p>
         <button type="button" class="fb-botao fb-principal fb-largo" data-acao="seguir" data-foco>Seguir</button>`
      : `<p class="fb-rotulo">Treino da semana: no que você foca?</p>
         <div class="fb-grade" style="grid-template-columns:repeat(2,minmax(0,1fr))">${M.atributosDe(j.pos).map((k) => `<button type="button" class="fb-escolha" data-treino="${k}"><strong>${ATRIBUTOS[k]}</strong><span>${j.attrs[k]} de ${j.pot[k]}</span></button>`).join('')}</div>
         <p class="fb-linha-info" style="margin-top:10px">Energia agora <b style="color:var(--${COR_ENERGIA[M.estadoDaEnergia(j.energia).cor]})">${j.energia}</b> (já recuperou a semana). Treinar: <b>${Math.max(0, j.energia - M.ENERGIA.treino)}</b> · descansar: <b>${Math.min(100, j.energia + M.recuperacao(j, M.ENERGIA.descanso))}</b></p>
         <button type="button" class="fb-escolha fb-descanso" data-treino="descanso"><strong>Descansar</strong><span>Energia ${j.energia} → ${Math.min(100, j.energia + M.recuperacao(j, M.ENERGIA.descanso))} · não treina nesta semana</span></button>`;
    mostrar(`
      <p class="fb-sobre">${esc(jogo.rotulo)}</p>
      <h2 class="fb-manchete">${titulo}</h2>
      <div class="fb-cartao"><p style="font-weight:800;margin-bottom:8px">${linhaResultado(res, jogo)}</p>${resumo}</div>
      ${treinou && treinou.k !== 'descanso' ? cartaoJogador(j, treinou.k) : ''}
      <div class="fb-cartao">${treino}</div>
    `, !treinou);
    if (treinou) app.querySelector('[data-acao="seguir"]').focus({ preventScroll: true });
  } else {
    const { confianca, demitido, plantel: pl, promessas = [] } = estado.posJogo;
    const tr = estado.treinador;
    const autores = res.autores.length ? `<p class="fb-linha-info" style="margin-top:6px">Gols: <b>${res.autores.map(esc).join(', ')}</b></p>` : '';
    const delta = confianca[1] - confianca[0];
    const notas = pl?.notas?.length ? `<div class="fb-cartao"><p class="fb-rotulo">Notas do jogo</p><ul class="fb-notas-jogo">${pl.notas.map((n, i) => `<li class="${i === 0 ? 'fb-craque' : ''}"><span>${esc(n.nome)}${n.gols ? ` <small>${'⚽'.repeat(Math.min(n.gols, 3))}</small>` : ''}${i === 0 ? ' <small>Craque do jogo</small>' : ''}</span><b class="fb-nota">${n.nota.toFixed(1)}</b></li>`).join('')}</ul></div>` : '';
    const noticias = pl ? [
      ...pl.lesoes.map((l) => `<li><b style="color:var(--vermelho)">${esc(l.nome)}</b> se machucou: fora de ${plural(l.jogos, 'jogo', 'jogos')}.</li>`),
      ...pl.curados.map((n) => `<li><b>${esc(n)}</b> está recuperado.</li>`),
      ...pl.cresceram.map((n) => `<li><b>${esc(n)}</b> evoluiu: +1 de nível.</li>`),
      ...promessas.map((n) => `<li><b>${esc(n)}</b> ficou fora apesar da promessa e está furioso.</li>`),
      pl.trocasAuto ? `<li>O departamento médico tirou ${plural(pl.trocasAuto, 'titular machucado', 'titulares machucados')} da escalação.</li>` : '',
    ].filter(Boolean) : [];
    const caixa = pl ? `<p class="fb-linha-info" style="margin-top:10px">Caixa: <b class="fb-verde">+${M.dinheiro(pl.financas.receita)}</b> de receita, <b style="color:var(--vermelho)">−${M.dinheiro(pl.financas.folha)}</b> de salários. Saldo <b>${M.dinheiro(tr.caixa)}</b></p>` : '';
    const treino = demitido ? '' : treinou
      ? `<div class="fb-cartao"><p style="font-weight:800">Treino da semana: ${P.TREINOS_TIME[treinou].nome}.</p><p class="fb-linha-info">${P.TREINOS_TIME[treinou].texto}</p></div>`
      : `<div class="fb-cartao"><p class="fb-rotulo">Treino da semana</p><div class="fb-decisao-opcoes">${Object.entries(P.TREINOS_TIME).map(([k, t]) => `<button type="button" class="fb-escolha" data-treino-time="${k}"><strong>${t.nome}</strong><span>${t.texto}</span></button>`).join('')}</div></div>`;
    const ev = estado.posJogo.eventoT;
    const proximo = demitido ? 'demitido' : ev && !estado.posJogo.eventoFeito ? 'evento-treinador' : 'seguir';
    mostrar(`
      <p class="fb-sobre">${esc(jogo.rotulo)}</p>
      <h2 class="fb-manchete">${titulo}</h2>
      <div class="fb-cartao"><p style="font-weight:800">${linhaResultado(res, jogo)}</p>${autores}
        <p class="fb-linha-info" style="margin:12px 0 6px">Confiança da diretoria: <b>${confianca[1]}%</b> (${delta >= 0 ? '+' : ''}${delta})</p>
        <div class="fb-medidor ${confianca[1] < 30 ? 'fb-baixo' : ''}"><i style="width:${confianca[1]}%"></i></div>
        ${caixa}
      </div>
      ${notas}
      ${noticias.length ? `<div class="fb-cartao"><p class="fb-rotulo">Vestiário</p><ul class="fb-lista">${noticias.join('')}</ul></div>` : ''}
      ${demitido ? '<div class="fb-cartao"><p style="font-weight:800">A diretoria perdeu a paciência. Você foi demitido.</p></div>' : ''}
      ${treino}
      ${demitido || treinou ? `<button type="button" class="fb-botao fb-principal fb-largo" data-acao="${proximo}">${demitido ? 'Ver propostas' : 'Seguir'}</button>` : ''}
    `, !treinou);
    if (treinou) app.querySelector('[data-acao]')?.focus({ preventScroll: true });
  }
}

// ---------- fora de campo ----------
function telaEventoTreinador(feito = null) {
  abas('painel', true);
  const ev = estado.posJogo.eventoT;
  const def = P.EVENTOS_TREINADOR.find((e) => e.id === ev.id);
  const corpo = feito
    ? `<p style="font-weight:800;margin-bottom:14px">${esc(feito)}</p><button type="button" class="fb-botao fb-principal fb-largo" data-acao="seguir">Seguir</button>`
    : `<div class="fb-decisao-opcoes">${def.opcoes.map((op, i) => `<button type="button" class="fb-escolha" data-evento-t="${i}"><strong>${esc(op.texto)}</strong></button>`).join('')}</div>`;
  mostrar(`
    <p class="fb-sobre">Na sala do treinador</p>
    <h2 class="fb-manchete">${esc(ev.texto)}</h2>
    <div class="fb-cartao">${corpo}</div>
  `);
}

function telaEvento(feito = null) {
  abas('painel', true);
  const ev = EVENTOS.find((e) => e.id === estado.posJogo.evento);
  const corpo = feito
    ? `<p style="font-weight:800;margin-bottom:8px">${esc(feito.texto)}</p>${feito.notas.length ? `<ul class="fb-lista">${feito.notas.map((n) => `<li><b>${esc(n)}</b></li>`).join('')}</ul>` : ''}
       <button type="button" class="fb-botao fb-principal fb-largo" style="margin-top:14px" data-acao="seguir">Seguir</button>`
    : `<div class="fb-decisao-opcoes">${ev.opcoes.map((op, i) => `<button type="button" class="fb-escolha" data-evento="${i}"><strong>${esc(op.texto)}</strong></button>`).join('')}</div>`;
  mostrar(`
    <p class="fb-sobre">Fora de campo</p>
    <h2 class="fb-manchete">${esc(ev.texto)}</h2>
    <div class="fb-cartao">${corpo}</div>
  `);
}

// ---------- jogador, elenco e calendário ----------
function telaJogador() {
  abas('jogador');
  const j = estado.jogador;
  const c = clube(j.clube);
  const notas = j.notas.length ? j.notas.map((n) => `<span class="fb-nota" style="margin-right:6px">${n.toFixed(1)}</span>`).join('') : '–';
  mostrar(`
    ${cartaoJogador(j)}
    <div class="fb-cartao">
      ${rotuloClube(j.clube, `${LIGAS[c.liga].nome} · ${j.papel}`)}
      <div class="fb-numeros" style="grid-template-columns:repeat(3,1fr)">
        <div><small>Salário</small><b>${M.dinheiro(j.salario)}</b></div>
        <div><small>Contrato</small><b>${plural(j.contrato, 'temp.', 'temp.')}</b></div>
        <div><small>Patrimônio</small><b>${M.dinheiro(j.dinheiro)}</b></div>
      </div>
      <p class="fb-linha-info" style="margin:10px 0 6px">Moral <b>${j.moral}</b></p>
      <div class="fb-medidor ${j.moral < 35 ? 'fb-baixo' : ''}"><i style="width:${j.moral}%"></i></div>
      <p class="fb-linha-info" style="margin-top:12px">Últimas notas: ${notas}</p>
      ${j.lesao ? `<p class="fb-linha-info" style="margin-top:8px"><b style="color:var(--vermelho)">Lesionado: fora de ${plural(j.lesao, 'jogo', 'jogos')}</b></p>` : ''}
      ${j.selecao ? `<p class="fb-linha-info" style="margin-top:8px">Seleção: <b>${plural(j.selecao, 'convocação', 'convocações')}</b></p>` : ''}
    </div>
    <div class="fb-cartao">
      <p class="fb-rotulo">Fora de campo</p>
      ${[['Energia', j.energia, `${M.estadoDaEnergia(j.energia).nome}. Volta sozinha entre os jogos, mais rápido quanto mais vazia. Abaixo de ${M.ENERGIA.rende} você rende menos; abaixo de ${M.ENERGIA.limite}, perde vaga e se machuca mais. Inteiro (85+), rende um pouco mais.`], ['Técnico', j.rel.tecnico, 'Nota alta e treino puxam pra cima'], ['Elenco', j.rel.elenco, 'Vitórias e assistências'], ['Torcida', j.rel.torcida, 'Gols e boas atuações; faz a fama crescer mais rápido']].map(([n, v, d]) => `
        <div class="fb-relacao"><p class="fb-linha-info"><b>${n}</b> ${v}<span>${d}</span></p><div class="fb-medidor ${v < 35 ? 'fb-baixo' : ''}"><i style="width:${v}%"></i></div></div>`).join('')}
    </div>
    <div class="fb-cartao">
      <p class="fb-rotulo">Loja · patrimônio ${M.dinheiro(j.dinheiro)}</p>
      <div class="fb-loja">
        ${BENS.map((b) => {
          const tem = j.bens.includes(b.id);
          const efeitos = [b.moral && `moral +${b.moral}`, b.energia && `energia +${b.energia} por semana`, b.lesao && 'menos lesão', b.fama && `fama +${b.fama}`, b.torcida && `torcida +${b.torcida}`].filter(Boolean).join(' · ');
          return `<button type="button" class="fb-escolha fb-bem" data-comprar="${b.id}"${tem || j.dinheiro < b.preco ? ' disabled' : ''}${tem ? ' aria-pressed="true"' : ''}>
            <strong>${esc(b.nome)}</strong><span>${esc(b.texto)}</span><span>${efeitos}</span><b>${tem ? 'Já é seu' : M.dinheiro(b.preco)}</b></button>`;
        }).join('')}
      </div>
    </div>
  `, false);
}

// Plantel do treinador: lista rica (energia, moral, lesão, contrato) e ficha de cada atleta.
const ORDEM_POS = ['gol', 'zag', 'mei', 'ata'];
let filtroPlantel = 'todos';
const media = (a) => (a.jogos ? (a.notaSoma / a.jogos).toFixed(1) : '–');
const corMoral = (m) => (m >= 65 ? 'verde' : m >= 40 ? 'amarelo' : 'vermelho');
const rotuloMoral = (m) => (m >= 80 ? 'Empolgado' : m >= 65 ? 'Feliz' : m >= 40 ? 'Normal' : m >= 25 ? 'Chateado' : 'Revoltado');
function situacao(a, tr) {
  if (a.lesao) return `<span class="fb-tag fb-tag-vermelho">Machucado · ${a.lesao}</span>`;
  if (tr.titulares.includes(a.id)) return '<span class="fb-tag fb-tag-verde">Titular</span>';
  if (a.aVenda) return '<span class="fb-tag">À venda</span>';
  return '';
}
function barrinha(v, cor) { return `<span class="fb-barrinha fb-${cor}"><i style="width:${v}%"></i></span>`; }

function telaElenco() {
  abas('elenco');
  const tr = estado.treinador;
  const c = clube(tr.clube);
  const filtros = { todos: 'Todos', gol: 'Goleiros', zag: 'Defesa', mei: 'Meio', ata: 'Ataque', lesao: 'Machucados' };
  const lista = [...tr.elenco]
    .filter((a) => filtroPlantel === 'todos' || (filtroPlantel === 'lesao' ? a.lesao > 0 : a.pos === filtroPlantel))
    .sort((a, b) => ORDEM_POS.indexOf(a.pos) - ORDEM_POS.indexOf(b.pos) || b.ovr - a.ovr);
  const artilheiro = [...tr.elenco].sort((a, b) => b.gols - a.gols)[0];
  const garcom = [...tr.elenco].sort((a, b) => b.ass - a.ass)[0];
  mostrar(`
    <p class="fb-sobre">${esc(c.nome)} · ${tr.elenco.length} de ${M.MAX_ELENCO} no elenco</p>
    <h2 class="fb-manchete">Plantel</h2>
    <div class="fb-cartao">
      <div class="fb-numeros" style="grid-template-columns:repeat(4,1fr)">
        <div><small>Força</small><b>${M.forcaDoTime(tr.elenco, tr.titulares, tr.formacao)}</b></div>
        <div><small>Folha/mês</small><b>${M.dinheiro(P.folhaMensal(tr))}</b></div>
        <div><small>Artilheiro</small><b style="font-size:.95rem">${artilheiro?.gols ? `${esc(artilheiro.nome.split(' ').at(-1))} ${artilheiro.gols}` : '–'}</b></div>
        <div><small>Garçom</small><b style="font-size:.95rem">${garcom?.ass ? `${esc(garcom.nome.split(' ').at(-1))} ${garcom.ass}` : '–'}</b></div>
      </div>
    </div>
    <div class="fb-segmento fb-filtros">${Object.entries(filtros).map(([k, n]) => `<button type="button" class="fb-botao" data-filtro="${k}" aria-pressed="${filtroPlantel === k}">${n}</button>`).join('')}</div>
    <ul class="fb-plantel">
      ${lista.map((a) => `<li><button type="button" class="fb-atleta ${a.lesao ? 'fb-machucado' : ''}" data-atleta="${a.id}">
        <span class="fb-num">${a.num ?? ''}</span>
        <span class="fb-pos">${POSICOES[a.pos].curto}</span>
        <span class="fb-atleta-nome"><b>${esc(a.nome)}</b><small>${a.idade} anos · ${a.jogos} j · ${a.gols} g · ${a.ass} a · média ${media(a)}${a.contrato <= 1 ? ' · <em>contrato acaba</em>' : ''}</small>${situacao(a, tr)}</span>
        <span class="fb-atleta-barras"><small>Energia</small>${barrinha(a.energia, COR_ENERGIA[M.estadoDaEnergia(a.energia).cor] ?? 'verde')}<small>Moral</small>${barrinha(a.moral, corMoral(a.moral))}</span>
        <span class="fb-ovr">${a.ovr}${a.pot > a.ovr ? `<small>${a.pot}</small>` : ''}</span>
      </button></li>`).join('') || '<li class="fb-linha-info" style="padding:14px">Ninguém aqui.</li>'}
    </ul>
    <div class="fb-acoes"><button type="button" class="fb-botao fb-principal" data-acao="escalacao">Escalação</button><button type="button" class="fb-botao" data-acao="mercado-aberto">Mercado</button><button type="button" class="fb-botao" data-acao="base">Categoria de base</button></div>
  `, false);
}

function telaAtleta(id, aviso = '') {
  abas('elenco');
  const tr = estado.treinador;
  const a = tr.elenco.find((x) => x.id === id);
  if (!a) { telaElenco(); return; }
  const oferta = P.ofertaPor(estado, a);
  const renovacao = P.custoRenovacao(a);
  const conversou = a.conversou === estado.temporada?.indice;
  const titular = tr.titulares.includes(a.id);
  mostrar(`
    <p class="fb-sobre">${esc(clube(tr.clube).nome)} · camisa ${a.num ?? '–'}</p>
    <h2 class="fb-manchete">${esc(a.nome)}</h2>
    ${aviso ? `<div class="fb-cartao" role="status"><p style="font-weight:800">${esc(aviso)}</p></div>` : ''}
    <div class="fb-cartao fb-ficha-atleta">
      <div class="fb-numeros" style="grid-template-columns:repeat(4,1fr)">
        <div><small>${POSICOES[a.pos].nome}</small><b class="fb-grande">${a.ovr}</b><span>pode chegar a ${a.pot}</span></div>
        <div><small>Idade</small><b>${a.idade}</b></div>
        <div><small>Valor</small><b>${M.dinheiro(M.valorDe(a))}</b></div>
        <div><small>Salário/mês</small><b>${M.dinheiro(a.salario)}</b></div>
      </div>
      <ul class="fb-atributos" style="margin-top:14px">
        <li><strong>Energia</strong>${barra(a.energia, 100, 100)}<em>${a.energia} <small>${M.estadoDaEnergia(a.energia).nome}</small></em></li>
        <li><strong>Moral</strong>${barra(a.moral, 100, 100)}<em>${a.moral} <small>${rotuloMoral(a.moral)}</small></em></li>
      </ul>
      <p class="fb-linha-info" style="margin-top:10px">${a.lesao ? `<b style="color:var(--vermelho)">Machucado: fora de ${plural(a.lesao, 'jogo', 'jogos')}.</b> ` : ''}Contrato: <b>${plural(a.contrato, 'temporada', 'temporadas')}</b>${a.contrato <= 1 ? ' (acaba no fim desta; se não renovar, sai de graça)' : ''}</p>
    </div>
    <div class="fb-cartao">
      <p class="fb-rotulo">Temporada</p>
      <div class="fb-numeros" style="grid-template-columns:repeat(4,1fr)">
        <div><small>Jogos</small><b>${a.jogos}</b></div><div><small>Gols</small><b>${a.gols}</b></div>
        <div><small>Assist.</small><b>${a.ass}</b></div><div><small>Média</small><b>${media(a)}</b></div>
      </div>
      <p class="fb-linha-info" style="margin-top:10px">Últimas notas: ${a.notas.length ? a.notas.map((n) => `<span class="fb-nota" style="margin-right:6px">${n.toFixed(1)}</span>`).join('') : '–'}</p>
    </div>
    <div class="fb-acoes fb-acoes-ficha">
      <button type="button" class="fb-botao" data-ficha="titular" data-id="${a.id}" ${a.lesao ? 'disabled' : ''}>${titular ? 'Tirar do time' : 'Pôr no time'}</button>
      <button type="button" class="fb-botao" data-ficha="conversar" data-id="${a.id}" ${conversou ? 'disabled' : ''}>${conversou ? 'Já conversaram' : 'Conversar'}</button>
      <button type="button" class="fb-botao" data-ficha="renovar" data-id="${a.id}">Renovar +2 anos (${M.dinheiro(renovacao)}/mês)</button>
      <button type="button" class="fb-botao" data-ficha="vender" data-id="${a.id}" ${P.podeSair(tr, a) ? '' : 'disabled title="Sem reposição na posição"'}>Vender por ${M.dinheiro(oferta)}</button>
    </div>
    <button type="button" class="fb-botao fb-largo" data-aba="elenco">Voltar ao plantel</button>
  `);
}

function telaBase(aviso = '') {
  abas('elenco');
  const tr = estado.treinador;
  mostrar(`
    <p class="fb-sobre">${esc(clube(tr.clube).nome)} · categoria de base</p>
    <h2 class="fb-manchete">Garotos da base</h2>
    ${aviso ? `<div class="fb-cartao" role="status"><p style="font-weight:800">${esc(aviso)}</p></div>` : ''}
    <div class="fb-cartao">
      <p class="fb-linha-info" style="margin-bottom:10px">Todo ano a base revela três garotos. Subir para o profissional custa pouco de salário, e eles crescem jogando e no treino técnico.</p>
      <ul class="fb-elenco">
        ${tr.base.length ? tr.base.map((a) => `<li><div class="fb-linha-mercado"><span class="fb-pos">${POSICOES[a.pos].curto}</span><span>${esc(a.nome)} <small style="color:var(--apagado)">${a.idade} anos, pode chegar a <b>${a.pot}</b></small></span><span class="fb-ovr">${a.ovr}</span><button type="button" class="fb-botao" data-promover="${a.id}" ${tr.elenco.length >= M.MAX_ELENCO ? 'disabled' : ''}>Subir</button></div></li>`).join('') : '<li class="fb-linha-info">Ninguém pronto agora. Novos garotos chegam na próxima temporada.</li>'}
      </ul>
      ${tr.elenco.length >= M.MAX_ELENCO ? `<p class="fb-linha-info" style="margin-top:10px">Elenco cheio (${M.MAX_ELENCO}). Venda alguém para abrir vaga.</p>` : ''}
    </div>
    <button type="button" class="fb-botao fb-largo" data-aba="elenco">Voltar ao plantel</button>
  `);
}

function telaMercadoAberto(aviso = '') {
  abas('elenco');
  const tr = estado.treinador;
  const m = P.mercadoAberto(estado, rng);
  guardar();
  const faltam = 5 - ((estado.temporada?.indice ?? 0) - m.rodada);
  mostrar(`
    <p class="fb-sobre">Mercado · caixa de ${M.dinheiro(tr.caixa)}</p>
    <h2 class="fb-manchete">Reforços</h2>
    ${aviso ? `<div class="fb-cartao" role="status"><p style="font-weight:800">${esc(aviso)}</p></div>` : ''}
    <div class="fb-cartao">
      <ul class="fb-elenco">
        ${m.lista.map((a, i) => {
    const comprado = m.comprados.includes(i);
    return `<li><div class="fb-linha-mercado"><span class="fb-pos">${POSICOES[a.pos].curto}</span><span>${esc(a.nome)} <small style="color:var(--apagado)">${a.idade} anos${a.pot > a.ovr + 3 ? `, pode chegar a ${a.pot}` : ''} · ${M.dinheiro(M.salarioAtleta(a))}/mês</small></span><span class="fb-ovr">${a.ovr}</span><button type="button" class="fb-botao" data-comprar-aberto="${i}" ${comprado || tr.caixa < a.preco || tr.elenco.length >= M.MAX_ELENCO ? 'disabled' : ''}>${comprado ? 'Contratado' : M.dinheiro(a.preco)}</button></div></li>`;
  }).join('')}
      </ul>
      <p class="fb-linha-info" style="margin-top:10px">Novos nomes em ${plural(Math.max(1, faltam), 'rodada', 'rodadas')}. Elenco: ${tr.elenco.length} de ${M.MAX_ELENCO}.</p>
    </div>
    <button type="button" class="fb-botao fb-largo" data-aba="elenco">Voltar ao plantel</button>
  `);
}

const FASES_COPA = ['Quartas de final', 'Semifinal', 'Final'];
function telaCalendario() {
  abas('calendario');
  const t = estado.temporada;
  const meu = M.clubeDoUsuario(estado);
  const liga = clube(meu).liga;
  const fases = {};
  const linhas = t.datas.map((d, i) => {
    const feito = t.jogos.find((g) => g.i === i);
    let rotulo;
    let par = null;
    if (d.tipo === 'liga') {
      rotulo = `Rodada ${d.rodada + 1}`;
      par = t.rodadas[liga]?.[d.rodada]?.find(([a, b]) => a === meu || b === meu) ?? null;
    } else {
      fases[d.copa] = (fases[d.copa] ?? -1) + 1;
      rotulo = `${t.copas[d.copa].nome.replace(/ \(.*\)$/, '')} · ${FASES_COPA[fases[d.copa]]}`;
    }
    if (feito) par = [feito.casa, feito.fora];
    let jogo = '';
    let res = '';
    if (par) {
      const [a, b] = par.map(clube);
      jogo = `${esc(a.sigla)} <span class="fb-x">x</span> ${esc(b.sigla)}`;
      if (feito) {
        const [x, y] = feito.placar;
        const nosso = feito.casa === meu ? x - y : y - x;
        const pen = feito.pen !== null && feito.pen !== undefined ? ' (pên.)' : '';
        const marca = nosso > 0 || (nosso === 0 && pen && (feito.pen ? feito.casa : feito.fora) === meu) ? 'V' : nosso === 0 && !pen ? 'E' : 'D';
        res = `<b>${x} x ${y}</b>${pen} <span class="fb-resultado fb-resultado-${marca}">${marca}</span>`;
      }
    } else if (d.tipo === 'copa') {
      const vivo = t.copas[d.copa].vivos.includes(meu);
      jogo = i < t.indice || !vivo ? '<span class="fb-apagado">Fora da copa</span>' : '<span class="fb-apagado">Adversário a definir</span>';
    }
    const proximo = i === t.indice;
    return `<tr class="${proximo ? 'fb-meu' : ''}"><td>${i + 1}</td><td>${rotulo}${proximo ? ' · <b>próximo</b>' : ''}</td><td>${jogo}</td><td>${res}</td></tr>`;
  }).join('');
  mostrar(`
    <p class="fb-sobre">Temporada ${estado.ano} · ${esc(clube(meu).nome)}</p>
    <h2 class="fb-manchete">Calendário</h2>
    <div class="fb-cartao fb-rolar">
      <table class="fb-tabela fb-tabela-calendario"><thead><tr><th>#</th><th>Data</th><th>Jogo</th><th>Placar</th></tr></thead><tbody>${linhas}</tbody></table>
    </div>
  `, false);
}

// ---------- tabela e carreira ----------
function telaTabela() {
  abas('tabela');
  const meuId = M.clubeDoUsuario(estado);
  const liga = clube(meuId).liga;
  const t = estado.temporada;
  const linhas = M.classificacao(t.tabelas[liga], estado.mundo.clubes);
  const copas = Object.values(t.copas).map((c) => {
    const status = c.campeao ? (c.campeao === meuId ? 'Campeão!' : `Campeão: ${clube(c.campeao).nome}`) : c.vivos.includes(meuId) ? `Vivo · próxima fase: ${['quartas', 'semifinal', 'final'][c.fase]}` : 'Eliminado';
    return `<li><b>${esc(c.nome)}</b>: ${esc(status)}</li>`;
  }).join('');
  mostrar(`
    <p class="fb-sobre">Temporada ${estado.ano}</p>
    <h2 class="fb-manchete" data-foco>${LIGAS[liga].nome}</h2>
    <div class="fb-cartao fb-rolar">${tabelaHtml(linhas, liga, meuId)}</div>
    <div class="fb-cartao"><p class="fb-rotulo">Copas</p><ul class="fb-lista">${copas}</ul></div>
    <button type="button" class="fb-botao" data-acao="painel">Voltar</button>
  `, false);
}

function tabelaHtml(linhas, liga, meuId) {
  return `<table class="fb-tabela"><thead><tr><th>#</th><th>Clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th></tr></thead><tbody>
    ${linhas.map((l, i) => {
    const cls = [l.id === meuId ? 'fb-meu' : '', liga === 'br-b' && i < 2 ? 'fb-sobe' : '', liga === 'br-a' && i >= 8 ? 'fb-cai' : ''].join(' ');
    return `<tr class="${cls}"><td>${i + 1}</td><td>${esc(clube(l.id).nome)}</td><td>${l.pts}</td><td>${l.j}</td><td>${l.v}</td><td>${l.e}</td><td>${l.d}</td><td>${l.sg}</td></tr>`;
  }).join('')}</tbody></table>`;
}

function telaCarreira(fim = false) {
  abas(fim ? null : 'carreira');
  const jogador = estado.modo === 'jogador';
  const q = jogador ? estado.jogador : estado.treinador;
  const linhas = q.historico.map((h) => (jogador
    ? `<tr><td>${h.ano}</td><td>${esc(clube(h.clube).nome)}</td><td>${h.posicao}º</td><td>${h.jogos}</td><td>${h.gols}</td><td>${h.ass}</td><td>${h.nota || '–'}</td></tr>`
    : `<tr><td>${h.ano}</td><td>${esc(clube(h.clube).nome)}</td><td>${h.posicao}º</td><td>${h.v}-${h.e}-${h.d}</td><td>${h.bateu ? 'Sim' : 'Não'}</td></tr>`)).join('');
  const cab = jogador ? '<th>Ano</th><th>Clube</th><th>Liga</th><th>J</th><th>G</th><th>A</th><th>Nota</th>' : '<th>Ano</th><th>Clube</th><th>Liga</th><th>V-E-D</th><th>Meta</th>';
  const total = jogador
    ? `${plural(q.total.jogos, 'jogo', 'jogos')}, ${plural(q.total.gols, 'gol', 'gols')} e ${plural(q.total.ass, 'assistência', 'assistências')}. ${q.selecao ? `${plural(q.selecao, 'convocação', 'convocações')} pra Seleção. ` : ''}Ganhou ${M.dinheiro(q.dinheiro)}.`
    : `${plural(q.total.jogos, 'jogo', 'jogos')}: ${q.total.v} vitórias, ${q.total.e} empates e ${q.total.d} derrotas.`;
  mostrar(`
    <p class="fb-sobre">${fim ? 'Fim da carreira' : 'Carreira'}</p>
    <h2 class="fb-manchete" data-foco>${esc(q.nome)}</h2>
    <div class="fb-cartao"><p class="fb-linha-info">${total}</p>
      <p class="fb-rotulo" style="margin-top:12px">Títulos</p>
      ${q.titulos.length ? `<ul class="fb-lista">${q.titulos.map((x) => `<li><b>${esc(x)}</b></li>`).join('')}</ul>` : '<p class="fb-linha-info">Nenhum ainda.</p>'}
    </div>
    ${linhas ? `<div class="fb-cartao fb-rolar"><table class="fb-tabela"><thead><tr>${cab}</tr></thead><tbody>${linhas}</tbody></table></div>` : ''}
    ${fim ? '<button type="button" class="fb-botao fb-principal" data-acao="apagar">Começar outra carreira</button>' : '<button type="button" class="fb-botao" data-acao="painel">Voltar</button>'}
  `, false);
}

// ---------- fim de temporada ----------
function fimDeTemporada() {
  const resumo = M.fecharTemporada(estado, rng);
  estado.fim = { resumo: { ...resumo, tabela: resumo.tabela } };
  if (estado.modo === 'jogador') {
    const { media, convocado } = M.fecharAnoJogador(estado, resumo, rng);
    estado.fim.media = media;
    estado.fim.convocado = convocado;
    // Com 38 anos não chega mais proposta: só resta pendurar as chuteiras.
    estado.fim.propostas = estado.jogador.idade >= 38 ? [] : M.propostasJogador(estado, rng);
  } else {
    const r = M.fecharAnoTreinador(estado, resumo, rng);
    estado.fim = { ...estado.fim, ...r, mercado: M.mercado(estado, rng), ofertas: M.propostasTreinador(estado, rng, r.demitido), comprados: [] };
  }
  estado.etapa = 'fim';
  guardar();
  telaFim();
}

function telaFim() {
  abas('painel', true);
  const { resumo } = estado.fim;
  const meuId = resumo.tabela.find((l) => l.id === M.clubeDoUsuario(estado)) ? M.clubeDoUsuario(estado) : null;
  const titulos = resumo.titulos.length ? `<p class="fb-linha-info" style="margin-top:8px">Títulos: <b>${resumo.titulos.map(esc).join(', ')}</b></p>` : '';
  const mov = resumo.subiu ? ' Subiu para a Série A!' : resumo.caiu ? ' Caiu para a Série B.' : '';
  let extra = '';
  if (estado.modo === 'jogador') {
    const h = estado.jogador.historico.at(-1);
    extra = `<p class="fb-linha-info" style="margin-top:8px">Você: <b>${plural(h.jogos, 'jogo', 'jogos')}</b> <b>${plural(h.gols, 'gol', 'gols')}</b> <b>${plural(h.ass, 'assistência', 'assistências')}</b> nota média <b>${h.nota || '–'}</b></p>${estado.fim.convocado ? '<p class="fb-linha-info" style="margin-top:8px"><b class="fb-verde">Você foi convocado para a Seleção!</b></p>' : ''}`;
  } else {
    const f = estado.fim;
    extra = `<p class="fb-linha-info" style="margin-top:8px">Objetivo (${esc(estado.treinador.historico.at(-1).objetivo)}): <b>${f.bateu ? 'cumprido' : 'não cumprido'}</b></p>
      ${f.saidas.length ? `<p class="fb-linha-info">Pararam de jogar: <b>${f.saidas.map(esc).join(', ')}</b></p>` : ''}
      <p class="fb-linha-info">Subiram da base: <b>${f.novos.map(esc).join(', ')}</b></p>`;
  }
  mostrar(`
    <p class="fb-sobre">Fim da temporada ${resumo.ano}</p>
    <h2 class="fb-manchete">${resumo.posicao}º lugar na <em>${LIGAS[resumo.liga].nome}</em>.${mov}</h2>
    <div class="fb-cartao">${titulos}${extra}</div>
    <div class="fb-cartao fb-rolar">${tabelaHtml(resumo.tabela, resumo.liga, meuId)}</div>
    <button type="button" class="fb-botao fb-principal fb-largo" data-acao="${estado.modo === 'jogador' ? 'propostas' : 'mercado'}">${estado.modo === 'jogador' ? 'Ver propostas' : 'Ir ao mercado'}</button>
  `);
}

function telaPropostas() {
  abas('painel', true);
  const j = estado.jogador;
  const props = estado.fim.propostas;
  const pode = j.idade >= 33;
  mostrar(`
    <p class="fb-sobre">${esc(j.nome)}, ${POSICOES[j.pos].nome.toLowerCase()}, ${j.idade} anos, nível ${M.nivelDe(j)}</p>
    <h2 class="fb-manchete">Escolha uma <em>proposta</em></h2>
    ${props.map((p, i) => {
    const c = clube(p.clube);
    return `<div class="fb-proposta" style="border-color:${c.cor1}">
        <div class="fb-proposta-topo" style="background:${c.cor1};color:${c.cor2}">${escudo(c, 30)}<div><b>${esc(c.nome)}</b><div class="fb-selos"><span class="fb-selo">${LIGAS[c.liga].nome}</span><span class="fb-selo">Nível ${c.forca}</span><span class="fb-selo">${p.renovar ? 'Renovação' : LIGAS[c.liga].pais}</span></div></div></div>
        <div class="fb-proposta-numeros"><div><small>Salário/mês</small><b>${M.dinheiro(p.salario)}</b></div><div><small>Luvas</small><b>${p.luvas ? M.dinheiro(p.luvas) : '–'}</b></div><div><small>Contrato</small><b>${p.anos} temp.</b></div><div><small>Papel</small><b>${p.papel}</b></div></div>
        <button type="button" class="fb-botao ${i === 0 ? 'fb-principal' : ''}" data-assinar="${i}">${p.renovar ? 'Renovar e ficar' : 'Assinar'}</button>
      </div>`;
  }).join('')}
    ${pode ? `<button type="button" class="fb-botao fb-largo" data-acao="aposentar">${j.idade >= 37 ? 'Pendurar as chuteiras' : 'Pendurar as chuteiras agora'}</button>` : ''}
  `);
}

function telaMercado() {
  abas('painel', true);
  const tr = estado.treinador;
  const f = estado.fim;
  mostrar(`
    <p class="fb-sobre">Mercado · caixa de ${M.dinheiro(tr.caixa)}</p>
    <h2 class="fb-manchete">Reforços para <em>${esc(clube(tr.clube).nome)}</em></h2>
    <div class="fb-cartao">
      <ul class="fb-elenco">
        ${f.mercado.map((a, i) => {
    const comprado = f.comprados.includes(i);
    return `<li><div style="display:grid;grid-template-columns:2.6rem minmax(0,1fr) 2.4rem auto;align-items:center;gap:8px;padding:8px 4px"><span class="fb-pos">${POSICOES[a.pos].curto}</span><span>${esc(a.nome)} <small style="color:var(--apagado)">${a.idade} anos${a.pot > a.ovr + 3 ? `, pode chegar a ${a.pot}` : ''}</small></span><span class="fb-ovr">${a.ovr}</span><button type="button" class="fb-botao" data-comprar="${i}" ${comprado || tr.caixa < a.preco ? 'disabled' : ''}>${comprado ? 'Contratado' : M.dinheiro(a.preco)}</button></div></li>`;
  }).join('')}
      </ul>
    </div>
    <button type="button" class="fb-botao fb-principal fb-largo" data-acao="ofertas">${f.ofertas.length ? 'Ver propostas de outros clubes' : 'Começar a próxima temporada'}</button>
  `);
}

function telaOfertas(demitido = false) {
  abas('painel', true);
  const tr = estado.treinador;
  const ofertas = demitido ? estado.ofertasDemissao : estado.fim.ofertas;
  const fora = demitido || estado.fim.demitido;
  mostrar(`
    <p class="fb-sobre">${fora ? 'Sem clube' : `Treinador do ${esc(clube(tr.clube).nome)}`} · fama ${Math.round(tr.reputacao)}</p>
    <h2 class="fb-manchete">${fora ? 'Quem quer <em>você?</em>' : 'Outros clubes <em>ligaram.</em>'}</h2>
    ${ofertas.map((id) => { const c = clube(id); return `<div class="fb-proposta" style="border-color:${c.cor1}"><div class="fb-proposta-topo" style="background:${c.cor1};color:${c.cor2}">${escudo(c, 30)}<div><b>${esc(c.nome)}</b><div class="fb-selos"><span class="fb-selo">${LIGAS[c.liga].nome}</span><span class="fb-selo">Nível ${c.forca}</span></div></div></div><button type="button" class="fb-botao" data-assumir="${id}" style="margin-top:14px">Assumir o ${esc(c.nome)}</button></div>`; }).join('')}
    ${fora ? '' : `<button type="button" class="fb-botao fb-principal fb-largo" data-acao="ficar">Ficar no ${esc(clube(tr.clube).nome)}</button>`}
    <button type="button" class="fb-botao fb-largo" style="margin-top:10px" data-acao="aposentar">Encerrar a carreira</button>
  `);
}

function proximaTemporada() {
  estado.ano += 1;
  estado.fim = null;
  M.novaTemporada(estado, rng);
  telaPainel();
}

// ---------- toques ----------
function iniciarJogador(form) {
  const nome = form.nome.value.trim().slice(0, 22) || 'Craque';
  const pos = app.querySelector('[data-pos][aria-pressed="true"]').dataset.pos;
  estado = M.novaCarreiraJogador({ nome, pos, avatar: avatarNovo }, rng);
  telaPainel();
}
function iniciarTreinador(form) {
  const nome = form.nome.value.trim().slice(0, 22) || gen(avatarNovo, 'Professor', 'Professora');
  const id = app.querySelector('[data-clube][aria-pressed="true"]').dataset.clube;
  estado = M.novaCarreiraTreinador({ nome, clube: id, avatar: avatarNovo }, rng);
  telaPainel();
}

function retomar() {
  if (!estado) { telaInicio(); return; }
  if (estado.etapa === 'pos-jogo' && estado.posJogo) {
    // Voltou depois do jogo: o treino que não foi escolhido se perde, o resto segue.
    if (estado.modo === 'treinador' && estado.posJogo.demitido) { telaPosJogo(); return; }
    estado.etapa = 'painel';
  }
  if (estado.etapa === 'fim' && estado.fim) { telaFim(); return; }
  if (estado.etapa === 'demitido') { telaOfertas(true); return; }
  if (estado.etapa === 'aposentado') { telaCarreira(true); return; }
  telaPainel();
}

app.addEventListener('submit', (ev) => {
  ev.preventDefault();
  if (ev.target.id === 'fb-form-jogador') iniciarJogador(ev.target);
  if (ev.target.id === 'fb-form-treinador') iniciarTreinador(ev.target);
});

app.addEventListener('change', (ev) => {
  const id = ev.target.dataset.titular;
  if (!id || !rascunho) return;
  rascunho.titulares = ev.target.checked ? [...rascunho.titulares, id] : rascunho.titulares.filter((x) => x !== id);
  const y = window.scrollY;
  telaEscalacao();
  window.scrollTo(0, y);
  app.querySelector(`[data-titular="${id}"]`)?.focus({ preventScroll: true });
});

app.addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.av) {
    const papel = app.querySelector('[data-clube]') ? 'treinador' : 'jogador';
    avatarNovo = mudarAvatar(avatarNovo, d.av, d.valor, rng);
    desenharEditor(papel);
    app.querySelector(`[data-av="${d.av}"]${d.valor ? `[data-valor="${d.valor}"]` : ''}`)?.focus({ preventScroll: true });
    return;
  }
  if (d.pos || d.clube) {
    for (const x of b.parentElement.querySelectorAll('[aria-pressed]')) x.setAttribute('aria-pressed', String(x === b));
    if (d.pos) desenharEditor('jogador');
    return;
  }
  if (d.filtro) { filtroPlantel = d.filtro; telaElenco(); return; }
  if (d.atleta) { telaAtleta(d.atleta); window.scrollTo(0, 0); return; }
  if (d.ficha) {
    const tr = estado.treinador;
    let aviso = '';
    if (d.ficha === 'titular') {
      const a = tr.elenco.find((x) => x.id === d.id);
      if (tr.titulares.includes(d.id)) { tr.titulares = tr.titulares.filter((x) => x !== d.id); aviso = `${a.nome} sai do time. Escale alguém no lugar antes do jogo.`; } else {
        // Entra no lugar do titular mais fraco da mesma posição (ou do mais fraco do time).
        const mesmos = tr.titulares.map((x) => tr.elenco.find((y) => y.id === x)).filter(Boolean);
        const sai = mesmos.filter((x) => x.pos === a.pos).sort((x, y) => M.efetivo(x) - M.efetivo(y))[0] ?? (tr.titulares.length >= 11 ? mesmos.filter((x) => x.pos !== 'gol').sort((x, y) => M.efetivo(x) - M.efetivo(y))[0] : null);
        tr.titulares = [...tr.titulares.filter((x) => x !== sai?.id), a.id];
        aviso = sai ? `${a.nome} entra no lugar de ${sai.nome}.` : `${a.nome} entra no time.`;
      }
    }
    if (d.ficha === 'conversar') { const ganho = P.conversar(estado, d.id); aviso = ganho >= 8 ? 'A conversa fez bem: a moral subiu bastante.' : ganho > 1 ? 'Ele ouviu com atenção. A moral subiu um pouco.' : 'Ele já está tranquilo.'; }
    if (d.ficha === 'renovar') { const v = P.custoRenovacao(tr.elenco.find((x) => x.id === d.id)); P.renovar(tr, d.id); aviso = `Renovado por mais duas temporadas, com salário de ${M.dinheiro(v)} por mês.`; }
    if (d.ficha === 'vender') {
      const nome = tr.elenco.find((x) => x.id === d.id)?.nome;
      const v = P.vender(estado, d.id);
      guardar();
      if (v) { filtroPlantel = 'todos'; telaElenco(); app.insertAdjacentHTML('afterbegin', `<div class="fb-cartao" role="status"><p style="font-weight:800">${esc(nome)} foi vendido por ${M.dinheiro(v)}.</p></div>`); }
      return;
    }
    guardar();
    telaAtleta(d.id, aviso);
    return;
  }
  if (d.promover) {
    const nome = estado.treinador.base.find((x) => x.id === d.promover)?.nome;
    const ok = P.promover(estado, d.promover);
    guardar();
    telaBase(ok ? `${nome} sobe para o profissional.` : 'Elenco cheio.');
    return;
  }
  if (d.comprarAberto !== undefined) {
    const m = P.mercadoAberto(estado, rng);
    const i = Number(d.comprarAberto);
    const ok = M.contratar(estado, m.lista[i]);
    if (ok) m.comprados.push(i);
    guardar();
    telaMercadoAberto(ok ? `${m.lista[i].nome} assinou por três temporadas.` : 'Não deu: falta caixa ou vaga no elenco.');
    return;
  }
  if (d.treinoTime) {
    P.aplicarTreino(estado, d.treinoTime);
    guardar();
    telaPosJogo(d.treinoTime);
    return;
  }
  if (d.eventoT !== undefined) {
    const r = P.resolverEventoTreinador(estado, estado.posJogo.eventoT, Number(d.eventoT), rng);
    estado.posJogo.eventoFeito = true;
    guardar();
    telaEventoTreinador(r);
    return;
  }
  if (d.opcao !== undefined) { escolherOpcao(Number(d.opcao)); return; }
  if (d.comprar) {
    if (M.comprar(estado.jogador, d.comprar)) { guardar(); telaJogador(); }
    return;
  }
  if (d.treino === 'descanso') {
    const ganho = M.descansar(estado.jogador);
    estado.etapa = 'painel';
    guardar();
    telaPosJogo({ k: 'descanso', ganho });
    return;
  }
  if (d.treino) {
    const ganho = M.treinar(estado.jogador, d.treino, rng);
    estado.etapa = 'painel';
    guardar();
    telaPosJogo({ k: d.treino, ganho });
    return;
  }
  if (d.evento !== undefined) {
    const r = M.escolherEvento(estado.jogador, estado.posJogo.evento, Number(d.evento), rng);
    estado.posJogo.eventoFeito = true;
    guardar();
    telaEvento(r);
    return;
  }
  if (d.formacao) { rascunho.formacao = d.formacao; rascunho.titulares = M.escalarMelhores(estado.treinador.elenco, d.formacao); telaEscalacao(); return; }
  if (d.estilo) { rascunho.estilo = d.estilo; telaEscalacao(); return; }
  if (d.assinar !== undefined) {
    M.assinar(estado.jogador, estado.fim.propostas[Number(d.assinar)], estado.mundo.clubes);
    proximaTemporada();
    return;
  }
  if (d.comprar !== undefined) {
    const i = Number(d.comprar);
    if (M.contratar(estado, estado.fim.mercado[i])) estado.fim.comprados.push(i);
    guardar();
    telaMercado();
    return;
  }
  if (d.assumir) {
    const demitido = estado.etapa === 'demitido';
    M.assumirClube(estado, d.assumir, rng);
    if (demitido) { estado.etapa = 'painel'; estado.ofertasDemissao = null; telaPainel(); } else proximaTemporada();
    return;
  }
  switch (d.acao) {
    case 'inicio': telaInicio(); break;
    case 'continuar': retomar(); break;
    case 'novo-jogador': telaNovoJogador(); break;
    case 'novo-treinador': telaNovoTreinador(); break;
    case 'painel': telaPainel(); break;
    case 'jogar': jogar(); break;
    case 'tabela': telaTabela(); break;
    case 'carreira': telaCarreira(); break;
    case 'escalacao': rascunho = null; telaEscalacao(); break;
    case 'melhores': rascunho.titulares = M.escalarMelhores(estado.treinador.elenco, rascunho.formacao); telaEscalacao(); break;
    case 'cancelar-escalacao': rascunho = null; telaPainel(); break;
    case 'salvar-escalacao': {
      const tr = estado.treinador;
      Object.assign(tr, { formacao: rascunho.formacao, estilo: rascunho.estilo, titulares: rascunho.titulares });
      rascunho = null;
      telaPainel();
      break;
    }
    case 'rapido': mudarVelocidade(!rapido); break;
    case 'pular': pularAte = true; break;
    case 'seguir':
      if (estado.modo === 'jogador' && estado.posJogo?.evento && !estado.posJogo.eventoFeito) { telaEvento(); break; }
      estado.etapa = 'painel'; estado.posJogo = null; telaPainel(); break;
    case 'simular': simularJogo(); break;
    case 'demitido':
      estado.etapa = 'demitido';
      estado.ofertasDemissao = M.propostasTreinador(estado, rng, true);
      estado.posJogo = null;
      guardar();
      telaOfertas(true);
      break;
    case 'propostas': telaPropostas(); break;
    case 'mercado-aberto': telaMercadoAberto(); break;
    case 'base': telaBase(); break;
    case 'evento-treinador': telaEventoTreinador(); break;
    case 'mercado': telaMercado(); break;
    case 'ofertas':
      if (estado.fim.ofertas.length || estado.fim.demitido) telaOfertas(); else proximaTemporada();
      break;
    case 'ficar': proximaTemporada(); break;
    case 'aposentar': estado.etapa = 'aposentado'; guardar(); telaCarreira(true); break;
    case 'apagar': estado = null; guardar(); telaInicio(); break;
    default: break;
  }
});

// Abas da barra e itens do menu lateral ficam fora do #fb-app: escutam o documento.
const TELAS_DA_ABA = {
  painel: () => telaPainel(), jogador: () => telaJogador(), elenco: () => telaElenco(),
  tabela: () => telaTabela(), calendario: () => telaCalendario(), carreira: () => telaCarreira(),
};
document.addEventListener('click', (ev) => {
  const aba = ev.target.closest('[data-aba]');
  if (aba && !aba.disabled && estado && TELAS_DA_ABA[aba.dataset.aba]) { rascunho = null; TELAS_DA_ABA[aba.dataset.aba](); return; }
  const item = ev.target.closest('[data-fb]');
  if (!item) return;
  if (item.dataset.fb === 'velocidade') mudarVelocidade(!rapido);
  if (item.dataset.fb === 'lances') mudarJogaveis(!jogaveis);
  if (item.dataset.fb === 'inicio') { partida = null; telaInicio(); }
});
mudarVelocidade(rapido);
mudarJogaveis(jogaveis);
telaInicio();
