/*
 * O Retangulo do dia: terceiro jogo diario dos Jogos IBA (estudio IBA).
 *
 * Regras (mecanica do Shikaku): divida a grade inteira em retangulos. Cada retangulo
 * precisa fechar sobre exatamente um numero, e a area dele tem de ser igual a esse
 * numero. Sem sobrepor e sem sobrar casa.
 *
 * Decisao de projeto, igual a dos outros dois jogos: o jogo valida a REGRA, nao um
 * gabarito guardado. Qualquer recorte que cubra a grade com retangulos validos vence,
 * mesmo que seja diferente do que o gerador sorteou. A solucao que vem no arquivo de
 * dados serve apenas para o botao de ver a resposta.
 *
 * O tabuleiro do dia vem pronto de assets/data/retangulo-do-dia.json (400 dias),
 * gerado por scripts/gerar_retangulo_do_dia.py e conferido por
 * scripts/conferir_retangulo_do_dia.mjs. Todo dia do arquivo tem solucao unica.
 *
 * Chave de armazenamento: jogo novo, chave nova. Nao reaproveitar chave de outro jogo,
 * porque isso zera o recorde de quem ja jogava o outro.
 */

const CAMINHO_DADOS = "../assets/data/retangulo-do-dia.json";
const CHAVE_ESTADO = "iba:retangulo-do-dia:v1";

// Por padrao nada sai daqui. Quem quiser contar partidas por dia troca null pelo endereco do
// proprio coletor (o webhook do n8n da casa serve). Sem endereco, o evento fica so no navegador.
const ENDERECO_EVENTOS = null;

const SEGUNDOS_DO_POPUP = 4;

const estado = {
  dados: null,
  dia: null,
  lado: 0,
  numeros: [],
  colocados: [],       // { r, c, a, l } em ordem de colocacao
  venceu: false,
  comecou: 0,          // instante da primeira acao
  segundos: 0,
  eventoIniciado: false,
  ancora: null,        // { r, c } de onde comeca o arrasto
  cursor: { r: 0, c: 0 },
};

/** Testa se o navegador deixa guardar. O navegador embutido do WhatsApp e do Instagram nao deixa. */
function memoriaDisponivel() {
  try {
    const sonda = CHAVE_ESTADO + ":sonda";
    localStorage.setItem(sonda, "1");
    localStorage.removeItem(sonda);
    return true;
  } catch {
    return false;
  }
}

function estadoBase() {
  return { jogados: 0, vitorias: 0, sequencia: 0, recorde: 0,
           ultimoDia: null, ultimoDiaVitoria: null, historico: [] };
}

function lerEstado() {
  try {
    const bruto = localStorage.getItem(CHAVE_ESTADO);
    return bruto ? { ...estadoBase(), ...JSON.parse(bruto) } : estadoBase();
  } catch {
    return estadoBase();
  }
}

function gravarEstado(dados) {
  try {
    localStorage.setItem(CHAVE_ESTADO, JSON.stringify(dados));
  } catch {
    // navegador sem armazenamento (aba privada): o jogo continua, so nao guarda o habito
  }
}

function registrarEvento(evento, extra = {}) {
  const registro = { evento, dia: estado.dia ? estado.dia.n : null, em: new Date().toISOString(), ...extra };
  if (ENDERECO_EVENTOS) {
    try {
      navigator.sendBeacon(ENDERECO_EVENTOS, JSON.stringify(registro));
    } catch {
      // se o coletor cair, o jogo nao pode cair junto
    }
  }
  return registro;
}

/** Data no fuso do Brasil (-03), que e o dia do jogo. Mesma funcao dos outros dois jogos. */
function dataLocalIso(quando = new Date()) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(quando);
  } catch {
    const ano = quando.getFullYear();
    const mes = String(quando.getMonth() + 1).padStart(2, "0");
    const dia = String(quando.getDate()).padStart(2, "0");
    return `${ano}-${mes}-${dia}`;
  }
}

function diferencaEmDias(inicioIso, fimIso) {
  const inicio = new Date(`${inicioIso}T12:00:00`);
  const fim = new Date(`${fimIso}T12:00:00`);
  return Math.round((fim - inicio) / 86400000);
}

function acharDiaDeHoje(dados) {
  const hoje = dataLocalIso();
  const indice = diferencaEmDias(dados.inicio, hoje);
  const lista = dados.dias;
  if (indice < 0) return lista[0];
  if (indice >= lista.length) return lista[indice % lista.length];
  return lista[indice];
}

function mostrarFalha(etapa, erro) {
  const alvo = document.getElementById("re-mensagem");
  if (alvo) {
    alvo.textContent = `O tabuleiro de hoje não abriu (falhou em ${etapa}). ` +
      `Anote esta mensagem e avise: ${(erro && erro.message) || erro}`;
  }
  console.error("retangulo-do-dia:", etapa, erro);
}

/** Plural escrito de verdade, sem "(s)": a interface da casa nao usa parentese de genero. */
function plural(n, singular, varios) {
  return `${n} ${n === 1 ? singular : varios}`;
}

function formatarTempo(segundos) {
  const total = Math.max(0, Math.floor(segundos));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const dois = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${dois(m)}:${dois(s)}` : `${dois(m)}:${dois(s)}`;
}

// ------------------------------------------------------------------ desenhar

function desenhar() {
  const alvo = document.getElementById("re-tabuleiro");
  const aviso = alvo.querySelector(".re-carregando");
  if (aviso) aviso.remove();
  alvo.style.setProperty("--lado", String(estado.lado));

  for (let r = 0; r < estado.lado; r += 1) {
    for (let c = 0; c < estado.lado; c += 1) {
      const casa = document.createElement("div");
      casa.className = "re-casa";
      casa.id = `re-casa-${r}-${c}`;
      casa.dataset.linha = String(r);
      casa.dataset.coluna = String(c);
      casa.setAttribute("role", "gridcell");
      const numero = estado.numeros[r][c];
      if (numero) {
        casa.classList.add("re-casa-numero");
        const valor = document.createElement("span");
        valor.className = "re-numero";
        valor.textContent = String(numero);
        casa.appendChild(valor);
      }
      alvo.appendChild(casa);
    }
  }
  return alvo;
}

function rotuloCasa(r, c) {
  const numero = estado.numeros[r][c];
  const dono = retanguloEm(r, c);
  const cobertura = dono
    ? `dentro de um retângulo de ${dono.a * dono.l} casas`
    : "sem retângulo";
  return `linha ${r + 1}, coluna ${c + 1}${numero ? `, número ${numero}` : ""}: ${cobertura}`;
}

function pintar() {
  const casas = document.querySelectorAll(".re-casa");
  casas.forEach((casa) => {
    const r = Number(casa.dataset.linha);
    const c = Number(casa.dataset.coluna);
    casa.classList.toggle("re-casa-coberta", Boolean(retanguloEm(r, c)));
    casa.classList.toggle("re-casa-cursor", estado.cursor.r === r && estado.cursor.c === c);
    casa.setAttribute("aria-label", rotuloCasa(r, c));
  });

  const camada = document.getElementById("re-pecas");
  camada.innerHTML = "";
  estado.colocados.forEach((peca, indice) => {
    const caixa = document.createElement("span");
    caixa.className = "re-peca";
    caixa.dataset.peca = String(indice);
    posicionar(caixa, peca);
    camada.appendChild(caixa);
  });

  atualizarCobertura();
}

function posicionar(elemento, caixa) {
  const lado = estado.lado;
  elemento.style.left = `${(caixa.c / lado) * 100}%`;
  elemento.style.top = `${(caixa.r / lado) * 100}%`;
  elemento.style.width = `${(caixa.l / lado) * 100}%`;
  elemento.style.height = `${(caixa.a / lado) * 100}%`;
}

// ------------------------------------------------------------------ caixas

function retanguloEm(r, c) {
  return estado.colocados.find(
    (p) => r >= p.r && r < p.r + p.a && c >= p.c && c < p.c + p.l,
  ) || null;
}

function caixaEntre(a, b) {
  const r = Math.min(a.r, b.r);
  const c = Math.min(a.c, b.c);
  return { r, c, a: Math.abs(a.r - b.r) + 1, l: Math.abs(a.c - b.c) + 1 };
}

function contarNumeros(caixa) {
  const numeros = [];
  for (let r = caixa.r; r < caixa.r + caixa.a; r += 1) {
    for (let c = caixa.c; c < caixa.c + caixa.l; c += 1) {
      if (estado.numeros[r][c]) numeros.push(estado.numeros[r][c]);
    }
  }
  return numeros;
}

/** Diz se a caixa pode entrar no tabuleiro, e por que nao quando nao pode. */
function avaliarCaixa(caixa) {
  for (const peca of estado.colocados) {
    const encosta = caixa.r < peca.r + peca.a && peca.r < caixa.r + caixa.a &&
                    caixa.c < peca.c + peca.l && peca.c < caixa.c + caixa.l;
    if (encosta) {
      return { ok: false, motivo: "Esse retângulo encosta em um que já está no tabuleiro." };
    }
  }
  const numeros = contarNumeros(caixa);
  if (numeros.length === 0) {
    return { ok: false, motivo: "Um retângulo precisa fechar sobre um número. Esse não pega nenhum." };
  }
  if (numeros.length > 1) {
    return {
      ok: false,
      motivo: `Esse retângulo pega ${numeros.length} números. Cada retângulo pega exatamente um.`,
    };
  }
  const area = caixa.a * caixa.l;
  if (area !== numeros[0]) {
    return {
      ok: false,
      motivo: `A área desse retângulo é ${area}, e o número dentro dele pede ${numeros[0]}.`,
    };
  }
  return { ok: true, motivo: "" };
}

// ------------------------------------------------------------------ tempo

function iniciarRelogio() {
  if (estado.comecou) return;
  estado.comecou = Date.now();
  estado.eventoIniciado = true;
  registrarEvento("partida_iniciada");
  const tique = () => {
    if (estado.venceu) return;
    estado.segundos = Math.round((Date.now() - estado.comecou) / 1000);
    const alvo = document.getElementById("re-tempo");
    if (alvo) alvo.textContent = formatarTempo(estado.segundos);
    if (!estado.venceu) setTimeout(tique, 1000);
  };
  tique();
}

// ------------------------------------------------------------------ acoes

function avisar(motivo, tom = "erro") {
  const alvo = document.getElementById("re-mensagem");
  if (!alvo) return;
  alvo.textContent = motivo;
  alvo.dataset.tom = tom;
}

function tentarColocar(caixa) {
  if (estado.venceu) return;
  const avaliacao = avaliarCaixa(caixa);
  if (!avaliacao.ok) {
    avisar(avaliacao.motivo);
    const arrasto = document.getElementById("re-arrasto");
    if (arrasto) {
      arrasto.hidden = true;
      const alvo = document.getElementById("re-tabuleiro");
      alvo.classList.remove("re-recusado");
      void alvo.offsetWidth; // reinicia a animacao de recusa
      alvo.classList.add("re-recusado");
      setTimeout(() => alvo.classList.remove("re-recusado"), 400);
    }
    return;
  }
  estado.colocados.push(caixa);
  pintar();
  verificarVitoria();
  if (!estado.venceu) {
    const total = estado.lado * estado.lado;
    const cobertas = cobertura();
    avisar(cobertas === total
      ? ""
      : `Boa. ${cobertas} de ${total} casas cobertas, com ${plural(estado.colocados.length, "retângulo", "retângulos")}.`, "ok");
  }
}

function removerEm(r, c) {
  if (estado.venceu) return;
  const dono = retanguloEm(r, c);
  if (!dono) return;
  estado.colocados = estado.colocados.filter((peca) => peca !== dono);
  pintar();
  const total = estado.lado * estado.lado;
  avisar(`Tirei o retângulo de ${dono.a * dono.l} casas. ${cobertura()} de ${total} casas cobertas.`, "neutro");
}

function cobertura() {
  return estado.colocados.reduce((soma, peca) => soma + peca.a * peca.l, 0);
}

function atualizarCobertura() {
  const total = estado.lado * estado.lado;
  const alvo = document.getElementById("re-cobertura");
  if (alvo) {
    alvo.textContent = estado.venceu
      ? `${total} de ${total} casas`
      : `${cobertura()} de ${total} casas`;
  }
}

function verificarVitoria() {
  if (estado.venceu) return;
  const total = estado.lado * estado.lado;
  if (cobertura() !== total) return;
  if (estado.colocados.some((peca) => !avaliarCaixaSozinha(peca))) return;

  estado.venceu = true;
  estado.segundos = estado.comecou ? Math.round((Date.now() - estado.comecou) / 1000) : 0;

  const guardado = lerEstado();
  const hoje = estado.dia.data;
  const ontem = dataLocalIso(new Date(new Date(`${hoje}T12:00:00`).getTime() - 86400000));
  const sequencia = guardado.ultimoDiaVitoria === ontem ? (guardado.sequencia || 0) + 1 : 1;

  gravarEstado({
    ...guardado,
    jogados: (guardado.jogados || 0) + 1,
    vitorias: (guardado.vitorias || 0) + 1,
    sequencia,
    recorde: Math.max(guardado.recorde || 0, sequencia),
    ultimoDia: hoje,
    ultimoDiaVitoria: hoje,
    historico: [...(guardado.historico || []).slice(-364),
                { data: hoje, venceu: true, segundos: estado.segundos }],
  });

  registrarEvento("partida_concluida", { segundos: estado.segundos, retangulos: estado.colocados.length });
  document.getElementById("re-mensagem").dataset.tom = "ok";
  document.getElementById("re-mensagem").textContent =
    `Grade fechada com ${plural(estado.colocados.length, "retângulo", "retângulos")}. O tabuleiro de hoje está resolvido.`;
  document.getElementById("re-compartilhar").hidden = false;
  // A grade e repintada ANTES da comemoracao: pintar troca os elementos dos retangulos, e a
  // classe da onda mora neles. Comemorar primeiro apagaria a propria animacao.
  pintar();
  mostrarResumo();
  celebrar();
}

/** Reconfere uma peca isolada, sem depender das vizinhas (so as tres regras dela). */
function avaliarCaixaSozinha(peca) {
  const numeros = contarNumeros(peca);
  return numeros.length === 1 && numeros[0] === peca.a * peca.l;
}

function limparTabuleiro() {
  if (estado.venceu) return;
  estado.colocados = [];
  estado.ancora = null;
  const arrasto = document.getElementById("re-arrasto");
  if (arrasto) arrasto.hidden = true;
  pintar();
  avisar("Tabuleiro limpo. A grade de hoje está esperando.", "neutro");
}

function mostrarResposta() {
  if (estado.venceu) return;
  estado.venceu = true;
  estado.colocados = estado.dia.solucao.map(([r, c, a, l]) => ({ r, c, a, l }));
  pintar();
  const guardado = lerEstado();
  gravarEstado({ ...guardado, ultimoDia: estado.dia.data, sequencia: 0,
                 historico: [...(guardado.historico || []).slice(-364),
                             { data: estado.dia.data, venceu: false }] });
  avisar("Esta é uma das respostas possíveis. A sequência voltou a zero, e amanhã tem grade nova.", "neutro");
}

// ------------------------------------------------------------------ comemoracao

function esconderComemoracao() {
  const festa = document.getElementById("re-festa");
  if (!festa || festa.hidden) return;
  festa.hidden = true;
  festa.classList.remove("no-festa-ativa");
  if (esconderComemoracao.prazo) {
    clearTimeout(esconderComemoracao.prazo);
    esconderComemoracao.prazo = null;
  }
  document.removeEventListener("keydown", escaparComemoracao);
}

function escaparComemoracao(evento) {
  if (evento.key === "Escape") esconderComemoracao();
}

function celebrar() {
  const festa = document.getElementById("re-festa");
  const tempo = document.getElementById("re-festa-tempo");
  if (tempo) {
    tempo.textContent = estado.segundos
      ? `Você resolveu em ${formatarTempo(estado.segundos)}.`
      : "";
  }
  if (!festa) return;

  const pecas = document.querySelectorAll(".re-peca");
  pecas.forEach((peca, i) => {
    peca.style.setProperty("--atraso", `${i * 90}ms`);
    peca.classList.add("re-onda");
  });

  festa.hidden = false;
  festa.classList.add("no-festa-ativa");

  const fechar = document.getElementById("re-festa-fechar");
  if (fechar && !fechar.dataset.ligado) {
    fechar.dataset.ligado = "1";
    fechar.addEventListener("click", esconderComemoracao);
    const fundo = festa.querySelector(".no-festa-fundo");
    if (fundo) fundo.addEventListener("click", esconderComemoracao);
    document.addEventListener("keydown", escaparComemoracao);
  }

  if (esconderComemoracao.prazo) clearTimeout(esconderComemoracao.prazo);
  esconderComemoracao.prazo = setTimeout(esconderComemoracao, SEGUNDOS_DO_POPUP * 1000);
}

function mostrarResumo() {
  const guardado = lerEstado();
  document.getElementById("re-resumo").hidden = false;
  document.getElementById("re-sequencia").textContent = `Sequência: ${guardado.sequencia || 0}`;
  document.getElementById("re-jogados").textContent = `Jogados: ${guardado.jogados || 0}`;
  document.getElementById("re-vitorias").textContent = `Venceu: ${guardado.vitorias || 0}`;
  const legenda = estado.segundos
    ? `Você fechou a grade em ${formatarTempo(estado.segundos)}.` : "";
  document.getElementById("re-legenda").textContent = memoriaDisponivel()
    ? legenda
    : `${legenda} Este navegador não deixa o jogo guardar a sequência; para a sequência valer, abra no navegador do celular.`;
}

// ------------------------------------------------------------------ compartilhar

function montarCompartilhamento() {
  const guardado = lerEstado();
  const sequencia = guardado.sequencia || 1;
  return [
    `O Retângulo do dia #${estado.dia.n}`,
    `${sequencia} ${sequencia === 1 ? "dia" : "dias"} de sequência`,
    `Resolvido em ${formatarTempo(estado.segundos)}, com ${plural(estado.colocados.length, "retângulo", "retângulos")}.`,
    "",
    "https://jogos.ibaestudio.com/jogos/retangulo-do-dia.html",
  ].join("\n");
}

async function compartilhar() {
  const texto = montarCompartilhamento();
  const botao = document.getElementById("re-compartilhar");
  if (navigator.share) {
    try {
      await navigator.share({ title: "O Retângulo do dia", text: texto });
      botao.textContent = "Compartilhado";
      return;
    } catch (erro) {
      if (erro && erro.name === "AbortError") return; // a pessoa desistiu, nao e defeito
    }
  }
  try {
    await navigator.clipboard.writeText(texto);
    botao.textContent = "Copiado";
    return;
  } catch {
    // Ultimo recurso, e o que vale no navegador embutido do WhatsApp e do Instagram:
    // por o texto na tela, ja selecionado.
    const caixa = document.getElementById("re-resultado-caixa");
    caixa.hidden = false;
    caixa.value = texto;
    caixa.focus();
    caixa.select();
    botao.textContent = "Toque em copiar";
  }
  setTimeout(() => { botao.textContent = "Compartilhar resultado"; }, 2500);
}

function mostrarProximo() {
  const alvo = document.getElementById("re-proximo");
  if (!alvo) return;
  const atualizar = () => {
    const agora = new Date();
    const proxima = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1, 0, 0, 0);
    const minutos = Math.max(0, Math.round((proxima - agora) / 60000));
    const horas = Math.floor(minutos / 60);
    alvo.textContent = `Grade nova em ${horas}h ${String(minutos % 60).padStart(2, "0")}min.`;
  };
  atualizar();
  setInterval(atualizar, 60000);
}

// ------------------------------------------------------------------ ponteiro e teclado

function celulaDoPonto(evento) {
  const caixa = document.getElementById("re-tabuleiro").getBoundingClientRect();
  const x = (evento.clientX - caixa.left) / caixa.width;
  const y = (evento.clientY - caixa.top) / caixa.height;
  if (x < 0 || x >= 1 || y < 0 || y >= 1) return null;
  return {
    r: Math.min(estado.lado - 1, Math.max(0, Math.floor(y * estado.lado))),
    c: Math.min(estado.lado - 1, Math.max(0, Math.floor(x * estado.lado))),
  };
}

function mostrarArrasto(caixa) {
  const arrasto = document.getElementById("re-arrasto");
  if (!arrasto) return;
  if (!caixa) {
    arrasto.hidden = true;
    return;
  }
  posicionar(arrasto, caixa);
  arrasto.hidden = false;
}

function ligarPonteiro() {
  const tabuleiro = document.getElementById("re-tabuleiro");
  let movimento = false;
  let ultimo = null;

  tabuleiro.addEventListener("pointerdown", (evento) => {
    if (estado.venceu) return;
    const casa = celulaDoPonto(evento);
    if (!casa) return;
    evento.preventDefault();
    iniciarRelogio();
    estado.ancora = casa;
    movimento = false;
    ultimo = casa;
    if (tabuleiro.setPointerCapture) {
      try { tabuleiro.setPointerCapture(evento.pointerId); } catch { /* ignora */ }
    }
    mostrarArrasto({ r: casa.r, c: casa.c, a: 1, l: 1 });
  });

  tabuleiro.addEventListener("pointermove", (evento) => {
    if (!estado.ancora) return;
    const casa = celulaDoPonto(evento);
    if (!casa || (ultimo && casa.r === ultimo.r && casa.c === ultimo.c)) return;
    ultimo = casa;
    if (casa.r !== estado.ancora.r || casa.c !== estado.ancora.c) movimento = true;
    mostrarArrasto(caixaEntre(estado.ancora, casa));
  });

  const soltar = (evento) => {
    if (!estado.ancora) return;
    const ancora = estado.ancora;
    estado.ancora = null;
    mostrarArrasto(null);
    const casa = celulaDoPonto(evento) || ancora;
    if (!movimento && casa.r === ancora.r && casa.c === ancora.c) {
      // Toque sem arrasto: tira o retangulo que ja esta ali, ou fecha um de uma casa so
      // quando a casa pede area 1. Sem esta segunda parte, o numero 1 ficaria impossivel
      // de resolver por toque, porque um retangulo de uma casa nao tem o que arrastar.
      if (retanguloEm(ancora.r, ancora.c)) {
        removerEm(ancora.r, ancora.c);
        return;
      }
      if (estado.numeros[ancora.r][ancora.c] === 1) {
        tentarColocar({ r: ancora.r, c: ancora.c, a: 1, l: 1 });
        return;
      }
      avisar("Para desenhar um retângulo, arraste de uma casa até o canto oposto dele.", "neutro");
      return;
    }
    tentarColocar(caixaEntre(ancora, casa));
  };
  tabuleiro.addEventListener("pointerup", soltar);
  tabuleiro.addEventListener("pointercancel", () => {
    estado.ancora = null;
    mostrarArrasto(null);
  });
}

function ligarTeclado() {
  const tabuleiro = document.getElementById("re-tabuleiro");
  tabuleiro.addEventListener("keydown", (evento) => {
    const passo = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[evento.key];
    if (passo) {
      if (estado.venceu) return;
      evento.preventDefault();
      estado.cursor = {
        r: Math.min(estado.lado - 1, Math.max(0, estado.cursor.r + passo[0])),
        c: Math.min(estado.lado - 1, Math.max(0, estado.cursor.c + passo[1])),
      };
      estado.ancora = { ...estado.cursor };
      iniciarRelogio();
      tabuleiro.setAttribute("aria-activedescendant", `re-casa-${estado.cursor.r}-${estado.cursor.c}`);
      mostrarArrasto({ r: estado.cursor.r, c: estado.cursor.c, a: 1, l: 1 });
      pintar();
      return;
    }
    if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      if (estado.venceu) return;
      iniciarRelogio();
      if (!estado.ancora) {
        estado.ancora = { ...estado.cursor };
        mostrarArrasto({ r: estado.cursor.r, c: estado.cursor.c, a: 1, l: 1 });
        avisar("Canto marcado. Ande com as setas e aperte Enter de novo para fechar o retângulo.", "neutro");
        return;
      }
      const caixa = caixaEntre(estado.ancora, estado.cursor);
      estado.ancora = null;
      mostrarArrasto(null);
      tentarColocar(caixa);
      return;
    }
    if (evento.key === "Escape" && estado.ancora) {
      evento.preventDefault();
      estado.ancora = null;
      mostrarArrasto(null);
      avisar("Seleção cancelada.", "neutro");
      return;
    }
    if (evento.key === "Delete" || evento.key === "Backspace") {
      evento.preventDefault();
      removerEm(estado.cursor.r, estado.cursor.c);
    }
  });
}

// ------------------------------------------------------------------ inicio

async function iniciar() {
  let dados;
  try {
    const resposta = await fetch(CAMINHO_DADOS);
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    dados = await resposta.json();
  } catch (erro) {
    document.getElementById("re-mensagem").textContent =
      "Não consegui carregar o tabuleiro de hoje. Recarregue a página.";
    console.error("falha ao carregar os tabuleiros", erro);
    return;
  }
  estado.dados = dados;
  try {
    estado.dia = acharDiaDeHoje(dados);
    if (!estado.dia) throw new Error("o dia de hoje nao esta no arquivo de tabuleiros");
    estado.lado = estado.dia.lado;
    estado.numeros = estado.dia.numeros;
  } catch (erro) {
    mostrarFalha("achar o dia de hoje", erro);
    return;
  }
  try {
    desenhar();
  } catch (erro) {
    mostrarFalha("desenhar a grade", erro);
    // O return e obrigatorio: sem ele o resto do fluxo roda e repinta a mensagem padrao
    // por cima do aviso, e a pessoa ve uma tela muda e bonita, que foi o report de 28/09/2026.
    return;
  }

  estado.cursor = { r: 0, c: 0 };
  pintar();
  ligarPonteiro();
  ligarTeclado();

  document.getElementById("re-dia").textContent =
    `Tabuleiro nº ${estado.dia.n}, de ${new Date(`${estado.dia.data}T12:00:00`).toLocaleDateString("pt-BR")}.`;
  document.getElementById("re-tempo").textContent = "00:00";
  mostrarProximo();
  avisar("Arraste de uma casa a outra para desenhar o primeiro retângulo. Cada retângulo fecha sobre um número, e a área dele tem de dar esse número.", "neutro");

  const guardado = lerEstado();
  if ((guardado.jogados || 0) > 0) mostrarResumo();

  document.getElementById("re-limpar").addEventListener("click", limparTabuleiro);
  document.getElementById("re-resposta").addEventListener("click", mostrarResposta);
  document.getElementById("re-compartilhar").addEventListener("click", compartilhar);
}

iniciar();
