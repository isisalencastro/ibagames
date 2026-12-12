// Tela do truco: desenha a partida, recebe os toques e chama as regras e a máquina.
import {
  acoesDe, agir, falta, novaPartida, pontosEnvido, pontosFlor, proximaMao, temFlor, valoresEnvido, vezDe, visaoDe, forca, baralho,
} from './truco/regras.js?v=57acef4d';
import { decidir, PERFIS } from './truco/maquina.js?v=aebef40c';
import {
  ADVERSARIOS, nomeCarta, svgAdversario, svgCarta, svgCuia, svgFeijoes, svgJanela, svgVerso,
} from './truco/arte.js?v=8cb21975';
import { anotar, fichaDe, porcento } from './truco/placar.js?v=2cc195a1';
import { abrirEquipes, fecharEquipes, fichaEquipes } from './truco/mesa-equipes.js?v=bf7a3b2f';

const CHAVE = 'iba:truco:v1';
const $ = (id) => document.getElementById(id);
const esperar = (ms) => new Promise((ok) => { setTimeout(ok, ms); });
const sortearDe = (xs) => xs[Math.floor(Math.random() * xs.length)];
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

const ROTULO = {
  truco: 'Truco', retruco: 'Retruco', vale_quatro: 'Vale quatro',
  envido: 'Envido', real_envido: 'Real envido', falta_envido: 'Falta envido',
  flor: 'Flor', contraflor: 'Contraflor', contraflor_resto: 'Contraflor ao resto', achico: 'Me achico',
  quero: 'Quero', nao_quero: 'Não quero', baralho: 'Ir ao baralho',
};
const FALA_APOSTA = {
  truco: 'Truco!', retruco: 'Quero, retruco!', vale_quatro: 'Quero, vale quatro!',
  envido: 'Envido!', real_envido: 'Real envido!', falta_envido: 'Falta envido!',
  flor: 'Flor!', contraflor: 'Contraflor!', contraflor_resto: 'Contraflor ao resto!', achico: 'Com flor, me achico.',
};
const MOTIVO = {
  envido: 'Envido', envido_recusado: 'Envido recusado', flor: 'Flor', mao: 'Truco',
  truco_recusado: 'Truco recusado', baralho: 'Foi ao baralho',
};

// ---------- o que fica guardado neste navegador ----------
function ler() {
  const base = { adversario: 'bento', alvo: 12, placar: {}, partida: null, modo: 2, nivel: 'medio' };
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE)) ?? {};
    if (!ADVERSARIOS[g.adversario]) g.adversario = base.adversario;
    if (g.alvo !== 24) g.alvo = 12;
    g.placar = Object.fromEntries(Object.keys(ADVERSARIOS).map((id) => [id, fichaDe(g.placar?.[id])]));
    if (g.partida?.versao !== 1) g.partida = null;
    // Partida salva antes de a máquina ter memória da mão: mantém o placar e dá cartas de novo.
    if (g.partida && !g.partida.historico) g.partida = proximaMao({ ...g.partida, fase: 'fim_mao' }, Math.random);
    return { ...base, ...g };
  } catch {
    return base;
  }
}
const guardado = ler();
function guardar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(guardado)); } catch { /* sem armazenamento, vale só nesta visita */ }
}

let partida = null;
let ocupado = false;
let humor = 'calmo';
// Muda a cada partida ou saída da mesa: o que estava em andamento na antiga para sozinho.
let sessao = 0;

const ele = () => ADVERSARIOS[guardado.adversario];
const nomeDe = (j) => (j === 0 ? 'Você' : ele().curto);

// ---------- desenho ----------
function desenharAdversario(h = humor) {
  humor = h;
  $('tr-adversario').innerHTML = svgAdversario(guardado.adversario, h);
}

function falar(texto, h) {
  const b = $('tr-balao');
  b.textContent = texto;
  b.hidden = !texto;
  b.classList.toggle('tr-balao-longo', texto.length > 18);
  if (texto) { b.style.animation = 'none'; b.getBoundingClientRect(); b.style.animation = ''; }
  if (h) desenharAdversario(h);
}

const avisar = (texto) => { $('tr-aviso').textContent = texto; };

// Quem ganha flor ou envido no "quero" precisa mostrar as cartas no fim da mão.
const mostraCartas = () => partida.fase !== 'jogando'
  && partida.resumo.some((r) => r.quem === 1 && (r.motivo === 'flor' || r.motivo === 'envido'));

function desenharMesa() {
  const abertas = mostraCartas();
  $('tr-versos').innerHTML = partida.cartas[1].map((c) => (abertas ? svgCarta(c) : svgVerso())).join('');
  $('tr-versos').classList.toggle('tr-versos-abertas', abertas);

  $('tr-placar').innerHTML = [1, 0].map((j) => `<div class="tr-pontos"><p><span>${nomeDe(j)}</span> <strong>${partida.pontos[j]}</strong></p>${svgFeijoes(partida.pontos[j], partida.alvo)}</div>`).join('')
    + `<p class="tr-valor">A mão vale ${partida.truco.valor}</p>`;

  $('tr-rodadas').innerHTML = partida.rodadas.filter((r) => r.cartas[0] || r.cartas[1]).map((r) => {
    const classe = (j) => (r.vencedor === j ? 'tr-levou' : r.vencedor === 1 - j ? 'tr-perdeu' : '');
    const carta = (j) => (r.cartas[j] ? `<div class="tr-jogada tr-jogada-${j} ${classe(j)}" data-carta="${r.cartas[j].k}${r.cartas[j].n}">${svgCarta(r.cartas[j])}</div>` : '');
    const legenda = r.vencedor === null ? '' : r.vencedor === -1 ? 'Empate' : `${nomeDe(r.vencedor)}`;
    return `<div class="tr-rodada">${carta(1)}${carta(0)}<p>${legenda}</p></div>`;
  }).join('');
  // Só a carta que acabou de cair se mexe.
  const nova = $('tr-rodadas').querySelectorAll('.tr-jogada');
  nova.forEach((n) => n.classList.toggle('tr-caiu', n.dataset.carta === ultimaCarta));

  const podeJogar = !ocupado && acoesDe(partida, 0).some((a) => a.tipo === 'carta');
  $('tr-mao').innerHTML = partida.cartas[0].map((c, i) => `<button type="button" class="tr-carta" data-i="${i}" aria-label="Jogar ${nomeCarta(c)}" ${podeJogar ? '' : 'disabled'}>${svgCarta(c, false)}</button>`).join('');
}
let ultimaCarta = null;

function explicar(acao) {
  const e = partida;
  const { pendente } = e.flor;
  const dobro = (n) => `vale ${n}`;
  if (pendente && acao === 'quero') return dobro(pendente.tipo === 'contraflor_resto' ? 6 + falta(e) : 6);
  if (acao === 'contraflor') return dobro(6);
  if (acao === 'contraflor_resto') return dobro(6 + falta(e));
  if (acao === 'achico') return 'dá 4';
  if (acao === 'flor') return dobro(3);
  if (acao === 'falta_envido') return dobro(falta(e));
  if (acao === 'envido' || acao === 'real_envido') {
    const antes = e.envido.pendente !== null ? valoresEnvido(e).aceito : 0;
    return antes ? `sobe para ${antes + (acao === 'envido' ? 2 : 3)}` : dobro(acao === 'envido' ? 2 : 3);
  }
  if (acao === 'baralho') return `dá ${e.truco.valor}`;
  if (acao === 'truco') return dobro(2);
  if (acao === 'retruco') return 'sobe para 3';
  if (acao === 'vale_quatro') return 'sobe para 4';
  const v = e.envido.pendente !== null ? valoresEnvido(e)
    : { aceito: e.truco.pendente.nivel, recusado: e.truco.pendente.nivel - 1 };
  return acao === 'quero' ? dobro(v.aceito) : `dá ${v.recusado}`;
}

function desenharAcoes() {
  const caixa = $('tr-acoes');
  if (ocupado) {
    caixa.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    return;
  }
  const ordem = ['nao_quero', 'achico', 'contraflor', 'retruco', 'vale_quatro', 'quero', 'flor', 'truco', 'envido', 'real_envido', 'falta_envido', 'contraflor_resto', 'baralho'];
  const acoes = acoesDe(partida, 0).filter((a) => typeof a === 'string').sort((a, b) => ordem.indexOf(a) - ordem.indexOf(b));
  const principal = ['quero', 'flor', 'truco'].find((a) => acoes.includes(a));
  caixa.innerHTML = acoes.map((a) => `<button type="button" class="tr-botao ${a === principal ? 'tr-principal' : ''}" data-acao="${a}">${ROTULO[a]}<span>${explicar(a)}</span></button>`).join('');
}

function pergunta() {
  const e = partida;
  const meus = temFlor(e.iniciais[0]) ? `Sua flor: ${pontosFlor(e.iniciais[0])}.` : `Seu envido: ${pontosEnvido(e.iniciais[0])}.`;
  const acoes = acoesDe(e, 0);
  if (e.flor.pendente) return `${ele().curto} também tem flor. ${meus}`;
  if (acoes.includes('flor')) return `Você tem flor e precisa cantar. ${meus}`;
  if (e.envido.pendente !== null) return `${ele().curto} apostou no envido. ${meus}`;
  if (e.truco.pendente) return `${ele().curto} pediu ${ROTULO[['truco', 'retruco', 'vale_quatro'][e.truco.pendente.nivel - 2]].toLowerCase()}. Você quer?`;
  return acoes.includes('envido') ? `Sua vez. ${meus}` : 'Sua vez. Toque numa carta para jogar.';
}

// ---------- andamento ----------
async function narrar(eventos, minha) {
  for (const ev of eventos) {
    if (ev.tipo === 'acao') {
      ultimaCarta = ev.carta ? ev.carta.k + ev.carta.n : null;
      if (ev.quem === 1) {
        if (ev.acao === 'carta') falar('', 'calmo');
        else falar(FALA_APOSTA[ev.acao] ?? sortearDe(ele().falas[ev.acao]), FALA_APOSTA[ev.acao] ? 'serio' : 'calmo');
        avisar(ev.carta ? `${ele().curto} jogou ${nomeCarta(ev.carta)}.` : `${ele().curto}: ${$('tr-balao').textContent}`);
      } else {
        falar('', ev.carta || ev.acao === 'quero' || ev.acao === 'nao_quero' ? 'calmo' : 'surpresa');
        avisar(ev.carta ? `Você jogou ${nomeCarta(ev.carta)}.` : `Você: ${FALA_APOSTA[ev.acao] ?? `${ROTULO[ev.acao]}.`}`);
      }
      desenharMesa();
      await esperar(ev.carta ? 450 : 900);
    } else if (ev.tipo === 'rodada') {
      avisar(ev.quem === -1 ? `A ${ev.numero}ª rodada empatou.` : `${nomeDe(ev.quem)} levou a ${ev.numero}ª rodada.`);
      await esperar(900);
    } else if (ev.tipo === 'envido_comparado') {
      const [eu, dela] = ev.cantado;
      const meu = eu === null ? 'você diz que são boas' : `você tem ${eu}`;
      avisar(`Envido: ${meu}, ${dela === null ? `${ele().curto} diz que são boas` : `${ele().curto} tem ${dela}`}.`);
      falar(dela === null ? 'São boas.' : `${dela}!`, ev.quem === 1 ? 'feliz' : 'surpresa');
      await esperar(1900);
    } else if (ev.tipo === 'flor_comparada') {
      avisar(`Flor: você tem ${ev.pontos[0]}, ${ele().curto} tem ${ev.pontos[1]}.`);
      await esperar(1900);
    } else if (ev.tipo === 'pontos') {
      avisar(`${MOTIVO[ev.motivo]}: ${plural(ev.valor, 'ponto', 'pontos')} para ${ev.quem === 0 ? 'você' : ele().curto}.`);
      await esperar(1000);
    }
    if (minha !== sessao) return;
  }
}

async function passo(j, acao) {
  const minha = sessao;
  ocupado = true;
  const r = agir(partida, j, acao);
  partida = r.estado;
  guardado.partida = partida;
  if (partida.fase !== 'jogando') guardado.placar[guardado.adversario] = anotar(guardado.placar[guardado.adversario], partida);
  if (partida.fase === 'fim_partida') guardado.partida = null;
  guardar();
  desenharAcoes();
  await narrar(r.eventos, minha);
  if (minha === sessao) seguir();
}

async function seguir() {
  const minha = sessao;
  if (partida.fase === 'fim_partida') { terminar(); return; }
  if (partida.fase === 'fim_mao') { fecharMao(); return; }
  if (vezDe(partida) === 1) {
    ocupado = true;
    desenharMesa();
    desenharAcoes();
    avisar(`${ele().curto} está pensando.`);
    await esperar(400 + Math.random() * 600);
    if (minha !== sessao) return;
    passo(1, decidir(visaoDe(partida, 1), PERFIS[guardado.adversario], Math.random, 300));
    return;
  }
  ocupado = false;
  const estavaNaMesa = focoNaMesa();
  desenharMesa();
  desenharAcoes();
  avisar(pergunta());
  if (estavaNaMesa) ($('tr-mao').querySelector('button:enabled') ?? $('tr-acoes').querySelector('button'))?.focus({ preventScroll: true });
}

// Redesenhar apaga o botão que tinha o foco. Quem joga pelo teclado não pode perder o lugar.
let ultimoFocoNaMesa = false;
document.addEventListener('focusin', (ev) => { ultimoFocoNaMesa = Boolean(ev.target.closest?.('#tr-jogo')); });
const focoNaMesa = () => ultimoFocoNaMesa && (document.activeElement === document.body || Boolean(document.activeElement.closest('#tr-jogo')));

function fecharMao() {
  ocupado = true;
  const ganhei = partida.vencedorMao === 0;
  falar(sortearDe(ganhei ? ele().falas.perdeu : ele().falas.ganhou), ganhei ? 'serio' : 'feliz');
  desenharMesa();
  avisar(partida.resumo.map((r) => `${MOTIVO[r.motivo]}: ${nomeDe(r.quem)} +${r.valor}`).join(' · '));
  $('tr-acoes').innerHTML = '<button type="button" class="tr-botao tr-principal tr-largo" data-proxima>Próxima mão</button>';
  if (focoNaMesa()) $('tr-acoes').querySelector('button').focus({ preventScroll: true });
}

function terminar() {
  const ganhei = partida.vencedor === 0;
  const p = guardado.placar[guardado.adversario];
  falar('', ganhei ? 'surpresa' : 'feliz');
  desenharMesa();
  $('tr-acoes').innerHTML = '';
  avisar('');
  $('tr-fim-arte').innerHTML = svgAdversario(guardado.adversario, ganhei ? 'surpresa' : 'feliz');
  $('tr-fim-titulo').textContent = ganhei ? 'Você venceu!' : `${ele().nome} venceu`;
  $('tr-fim-placar').textContent = `${partida.pontos[0]} a ${partida.pontos[1]}. “${sortearDe(ganhei ? ele().falas.derrota : ele().falas.venceu)}”`;
  $('tr-fim-historico').textContent = `Contra ${ele().nome}: ${plural(p.venceu, 'vitória', 'vitórias')} em ${plural(p.jogou, 'partida', 'partidas')} (${porcento(p.venceu, p.jogou)}%).${p.seguidas > 1 ? ` São ${p.seguidas} seguidas!` : ''}`;
  $('tr-fim').hidden = false;
  $('tr-de-novo').focus({ preventScroll: true });
}

// ---------- telas ----------
function abrirMesa() {
  sessao += 1;
  ultimaCarta = null;
  ocupado = true;
  $('tr-inicio').hidden = true;
  $('tr-fim').hidden = true;
  $('tr-jogo').hidden = false;
  document.documentElement.classList.add('tr-jogando');
  $('tr-acoes').innerHTML = '';
  desenharMesa();
  ultimoFocoNaMesa = true;
}

async function comecar() {
  partida = novaPartida({ alvo: guardado.alvo, mao: Math.random() < 0.5 ? 0 : 1, sorteio: Math.random });
  guardado.partida = partida;
  guardar();
  abrirMesa();
  const minha = sessao;
  falar(sortearDe(ele().falas.oi), 'feliz');
  avisar(partida.mao === 0 ? 'Você é o mão e começa.' : `${ele().nome} começa.`);
  await esperar(1700);
  if (minha !== sessao) return;
  falar('', 'calmo');
  seguir();
}

function continuar() {
  partida = guardado.partida;
  abrirMesa();
  falar('', 'calmo');
  seguir();
}

function mostrarInicio() {
  sessao += 1;
  fecharEquipes();
  document.documentElement.classList.remove('tr-jogando');
  $('tr-jogo').hidden = true;
  $('tr-fim').hidden = true;
  $('tr-inicio').hidden = false;
  const s = guardado.partida;
  $('tr-continuar').hidden = !s;
  if (s) $('tr-continuar-placar').textContent = `${s.pontos[0]} a ${s.pontos[1]} contra ${ele().nome}`;
  $('tr-jogar').textContent = s ? 'Começar outra' : 'Jogar';
  $('tr-jogar').classList.toggle('tr-principal', !s);
  atualizarModo();
}

const modoEscolhido = () => Number(document.querySelector('input[name="tr-modo"]:checked').value);

function atualizarModo() {
  const n = modoEscolhido();
  $('tr-so-um').hidden = n !== 2;
  $('tr-dificuldade').hidden = n === 2;
  $('tr-continuar').hidden = n !== 2 || !guardado.partida;
  if (n === 2) { atualizarEscolha(); return; }
  const f = fichaEquipes(n);
  $('tr-resumo').textContent = `${n === 4 ? 'Você e Dona Zilá contra Seu Bento e Seu Juca.' : 'Você, Nico e Dona Zilá contra Seu Bento, Seu Juca e Lia.'} O parceiro faz sinal da carta boa que tem.${f.jogou ? ` Você venceu ${f.venceu} de ${f.jogou}.` : ''}`;
}

function comecarEquipes() {
  const n = modoEscolhido();
  guardado.modo = n;
  guardado.nivel = document.querySelector('input[name="tr-nivel"]:checked').value;
  guardado.alvo = Number(document.querySelector('input[name="tr-alvo"]:checked').value);
  guardar();
  sessao += 1;
  $('tr-inicio').hidden = true;
  $('tr-fim').hidden = true;
  $('tr-jogo').hidden = true;
  document.documentElement.classList.add('tr-jogando');
  abrirEquipes($('tr-equipes'), { n, alvo: guardado.alvo, perfil: guardado.nivel, aoSair: mostrarInicio });
}

function atualizarEscolha() {
  if (modoEscolhido() !== 2) return;
  const id = document.querySelector('input[name="tr-adversario"]:checked').value;
  const p = fichaDe(guardado.placar[id]);
  $('tr-resumo').textContent = ADVERSARIOS[id].resumo + (p.jogou ? ` Você venceu ${p.venceu} de ${p.jogou} (${porcento(p.venceu, p.jogou)}%).` : '');
}

// ---------- placar ----------
function desenharPlacar() {
  const fichas = Object.keys(ADVERSARIOS).map((id) => [id, fichaDe(guardado.placar[id])]);
  const soma = (k) => fichas.reduce((t, [, f]) => t + f[k], 0);
  const jogou = soma('jogou');
  // Linha sem contagem não aparece: quem jogou antes deste placar só tem partidas e vitórias guardadas.
  const linha = (nome, valor, mostra) => (mostra ? `<div><dt>${nome}</dt><dd>${valor}</dd></div>` : '');
  const conta = (nome, parte, total) => linha(nome, `${parte} de ${total} (${porcento(parte, total)}%)`, total);
  $('tr-placar-total').textContent = jogou
    ? `${plural(jogou, 'partida', 'partidas')}, ${plural(soma('venceu'), 'vitória', 'vitórias')} (${porcento(soma('venceu'), jogou)}%).`
    : 'Termine uma partida para ela aparecer aqui.';
  $('tr-fichas').innerHTML = fichas.map(([id, f]) => `<li class="tr-ficha">
    <div class="tr-ficha-topo"><span class="tr-ficha-retrato">${svgAdversario(id, 'calmo')}</span>
      <div><h3>${ADVERSARIOS[id].nome}</h3><p>${f.jogou ? `Venceu ${f.venceu} de ${f.jogou}` : 'Nenhuma partida ainda'}</p></div>
      ${f.jogou ? `<strong>${porcento(f.venceu, f.jogou)}%</strong>` : ''}</div>
    ${f.jogou ? `<div class="tr-barra" aria-hidden="true"><span style="width:${porcento(f.venceu, f.jogou)}%"></span></div>` : ''}
    <dl>${linha('Vitórias seguidas', `${f.seguidas} (recorde: ${f.melhor})`, f.melhor)}${conta('Mãos vencidas', f.maosVencidas, f.maos)}${conta('Envidos vencidos', f.envidosVencidos, f.envidos)}</dl></li>`).join('');
  $('tr-zerar').hidden = !jogou && !soma('maos');
  pedirZerar(false);
}

// Zerar não tem volta: o primeiro toque só pergunta.
function pedirZerar(sim) {
  $('tr-zerar').textContent = sim ? 'Apagar tudo? Toque de novo' : 'Zerar placar';
  $('tr-zerar').dataset.certeza = sim ? 'sim' : '';
}

function iniciar() {
  if (!$('tr-mesa')) return;
  $('tr-escolha').innerHTML = Object.entries(ADVERSARIOS).map(([id, a]) => `
    <label class="tr-opcao"><input type="radio" name="tr-adversario" value="${id}" ${id === guardado.adversario ? 'checked' : ''} />
      <span class="tr-retrato">${svgAdversario(id, 'calmo')}</span>
      <span class="tr-nome">${a.nome}</span><span class="tr-estilo">${a.estilo}</span></label>`).join('');
  document.querySelector(`input[name="tr-alvo"][value="${guardado.alvo}"]`).checked = true;
  $('tr-cenario').innerHTML = svgJanela;
  $('tr-cuia').innerHTML = svgCuia;

  // Força das cartas na tela de regras, da mais forte para a mais fraca.
  const niveis = new Map();
  baralho().forEach((c) => niveis.set(forca(c), [...(niveis.get(forca(c)) ?? []), c]));
  $('tr-forca').innerHTML = [...niveis.entries()].sort((a, b) => b[0] - a[0])
    .map(([, cs]) => `<li>${svgCarta(cs[0])}<span>${cs.length === 1 ? nomeCarta(cs[0]) : cs.length === 2 ? `${cs[0].n === 1 ? 'Ás' : cs[0].n} de ${cs.map((c) => nomeCarta(c).split(' de ')[1]).join(' e ')}` : `Todo ${nomeCarta(cs[0]).split(' de ')[0]}`}</span></li>`).join('');

  $('tr-escolha').addEventListener('change', atualizarEscolha);
  document.querySelector(`input[name="tr-modo"][value="${guardado.modo}"]`)?.click();
  document.querySelector(`input[name="tr-nivel"][value="${guardado.nivel}"]`)?.click();
  $('tr-modos').addEventListener('change', atualizarModo);
  $('tr-jogar').addEventListener('click', () => {
    if (modoEscolhido() !== 2) { comecarEquipes(); return; }
    guardado.adversario = document.querySelector('input[name="tr-adversario"]:checked').value;
    guardado.alvo = Number(document.querySelector('input[name="tr-alvo"]:checked').value);
    comecar();
  });
  $('tr-continuar').addEventListener('click', continuar);
  $('tr-sair').addEventListener('click', () => { mostrarInicio(); $('tr-continuar').focus({ preventScroll: true }); });
  // "Sair da mesa" do menu lateral faz o mesmo que o botão da cena, se houver partida na tela.
  document.querySelectorAll('[data-sair-mesa]').forEach((b) => b.addEventListener('click', () => {
    if (!$('tr-jogo').hidden) $('tr-sair').click();
    else if (!$('tr-equipes').hidden) mostrarInicio();
  }));
  $('tr-de-novo').addEventListener('click', comecar);
  $('tr-trocar').addEventListener('click', mostrarInicio);
  document.querySelectorAll('[data-regras]').forEach((b) => b.addEventListener('click', () => $('tr-regras').showModal()));
  $('tr-regras').addEventListener('click', (ev) => { if (ev.target === $('tr-regras')) $('tr-regras').close(); });

  document.querySelectorAll('[data-placar]').forEach((b) => b.addEventListener('click', () => { desenharPlacar(); $('tr-historico').showModal(); }));
  $('tr-historico').addEventListener('click', (ev) => { if (ev.target === $('tr-historico')) $('tr-historico').close(); });
  $('tr-zerar').addEventListener('click', () => {
    if (!$('tr-zerar').dataset.certeza) { pedirZerar(true); return; }
    guardado.placar = {};
    guardar();
    desenharPlacar();
    atualizarEscolha();
    $('tr-historico').querySelector('form button').focus();
  });

  $('tr-mao').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b && !b.disabled && !ocupado) passo(0, { tipo: 'carta', i: Number(b.dataset.i) });
  });
  $('tr-acoes').addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b || b.disabled) return;
    if ('proxima' in b.dataset) {
      partida = proximaMao(partida, Math.random);
      guardado.partida = partida;
      guardar();
      ultimaCarta = null;
      $('tr-acoes').innerHTML = '';
      falar('', 'calmo');
      seguir();
    } else if (!ocupado) {
      passo(0, b.dataset.acao);
    }
  });
  mostrarInicio();
}

iniciar();
