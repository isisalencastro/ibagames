// Partida ao vivo do Camisa 10: o jogo anda de três em três minutos, narra o que acontece
// e para quando é a vez de quem joga decidir. Lógica pura, sem tela.
import { ESTILOS, LANCES, NARRACAO, POSICOES } from './dados.js?v=ef62a55a';
import {
  entre, limitar, MANDO, nomeAleatorio, sortear, venceNosPenaltis,
} from './motor.js?v=2e18423e';

const PASSO = 3;
const preencher = (txt, vars) => txt.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

// cfg: casa, fora (clubes), lado ('casa' | 'fora'), modo, mataMata, liga do usuário
// jogador: { nome, pos, attrs }, entra (minuto em que entra, ou null se fica no banco)
// treinador: elenco, titulares, estilo, forca
export function criarPartida(cfg, rng = Math.random) {
  const u = cfg.lado === 'casa' ? 0 : 1;
  const forca = [cfg.casa.forca, cfg.fora.forca];
  if (cfg.modo === 'treinador') forca[u] = cfg.forca;
  forca[0] += MANDO; // mando de campo
  const p = {
    cfg, rng, u, o: 1 - u, forca, min: 0, gols: [0, 0], fila: [], pendente: null, fim: false,
    estilo: cfg.estilo ?? 'equilibrado', nomes: [cfg.casa.nome, cfg.fora.nome], siglas: [cfg.casa.sigla, cfg.fora.sigla],
    j: null, decisoesMin: [], eventosMin: {}, trocas: 0, titulares: cfg.titulares ? [...cfg.titulares] : [], expulsao: null, autores: [],
  };
  if (cfg.modo === 'jogador') {
    const entra = cfg.entra;
    p.j = { gols: 0, ass: 0, nota: 6, lances: 0, acertos: 0, emCampo: entra === 0, entra, amarelo: false, saiu: false };
    if (entra !== null) {
      const quantos = entra === 0 ? entre(2, 4, rng) : entre(1, 2, rng);
      const passos = [];
      for (let m = Math.max(entra + PASSO * 2, 9); m <= 87; m += PASSO) if (m !== 45) passos.push(m);
      while (p.decisoesMin.length < quantos && passos.length) {
        const i = Math.floor(rng() * passos.length);
        const m = passos.splice(i, 1)[0];
        if (p.decisoesMin.every((x) => Math.abs(x - m) >= 9)) p.decisoesMin.push(m);
      }
      p.decisoesMin.sort((a, b) => a - b);
    }
  } else {
    if (rng() < 0.4) p.eventosMin[entre(6, 28, rng) * PASSO] = 'penalti';
    if (rng() < 0.4) p.eventosMin[entre(4, 13, rng) * PASSO] = 'amarelo';
    p.eventosMin[45] = 'intervalo';
    p.eventosMin[66] = 'segunda';
  }
  p.fila.push({ tipo: 'linha', min: 0, texto: `Rola a bola: ${cfg.casa.nome} x ${cfg.fora.nome}.` });
  if (p.j && cfg.entra === 0) p.fila.push({ tipo: 'linha', min: 0, texto: `${cfg.jogador.nome} começa jogando.` });
  if (p.j && cfg.entra !== 0) p.fila.push({ tipo: 'linha', min: 0, texto: `${cfg.jogador.nome} começa no banco.` });
  return p;
}

const timeComBola = (p, lado) => ({ a: p.nomes[lado], b: p.nomes[1 - lado] });
export const placarTexto = (p) => `${p.siglas[0]} ${p.gols[0]} x ${p.gols[1]} ${p.siglas[1]}`;

function lambda(p, lado) {
  const est = ESTILOS[p.estilo];
  let l = limitar(1.12 * 1.05 ** (p.forca[lado] - p.forca[1 - lado]), 0.25, 3.8);
  if (lado === p.u) l *= est.ataque; else l *= est.defesa;
  if (p.j && p.j.emCampo && lado === p.u) l *= 0.62; // parte dos gols do time sai dos lances de quem joga
  return l;
}

function autorDoGol(p) {
  const { elenco } = p.cfg;
  const em = p.titulares.map((id) => elenco.find((a) => a.id === id)).filter((a) => a && a.pos !== 'gol');
  const peso = { ata: 6, mei: 3, zag: 1 };
  const total = em.reduce((s, a) => s + peso[a.pos], 0);
  let r = p.rng() * total;
  for (const a of em) { r -= peso[a.pos]; if (r <= 0) return a; }
  return em[0];
}

function marcar(p, lado, texto, extra = {}) {
  p.gols[lado] += 1;
  p.fila.push({ tipo: 'gol', min: p.min, lado, nosso: lado === p.u, texto, placar: [...p.gols], ...extra });
}

function golDeFundo(p, lado) {
  let texto = preencher(sortear(NARRACAO.gol, p.rng), timeComBola(p, lado));
  if (p.cfg.modo === 'treinador' && lado === p.u) {
    const a = autorDoGol(p);
    if (a) { a.gols += 1; p.autores.push(a.nome); texto += ` Marcou ${a.nome}.`; }
  }
  marcar(p, lado, texto);
}

// ---------- decisões do jogador ----------
function lanceDoJogador(p) {
  const pos = p.cfg.jogador.pos;
  const ids = Object.keys(LANCES).filter((k) => LANCES[k].para.includes(pos) && k !== 'falta');
  return sortear(ids, p.rng);
}

// Que minijogo cada lance vira, quando jogado na tela (js/futebol/lance.js).
export function cenarioDoLance(id, pos) {
  if (id === 'falta') return { cenario: 'falta' };
  if (LANCES[id].opcoes.every((op) => op.efeito === 'corte')) return { cenario: 'defesa' };
  return { cenario: 'ataque', variante: pos === 'ata' ? '' : 'meia' };
}

function abrirLance(p, id) {
  const l = LANCES[id];
  const { jogador } = p.cfg;
  const vars = { nome: jogador.nome };
  p.pendente = { tipo: 'lance', id };
  p.j.lances += 1;
  p.fila.push({
    tipo: 'decisao', min: p.min, texto: preencher(l.texto, vars), jogavel: cenarioDoLance(id, jogador.pos),
    opcoes: l.opcoes.map((op) => ({
      texto: op.texto,
      dica: op.attrs.map((k) => `${({ vel: 'Velocidade', fin: 'Finalização', tec: 'Técnica', fis: 'Físico', pas: 'Passe', mar: 'Marcação' })[k]} ${jogador.attrs[k] ?? 40}`).join(' · '),
    })),
  });
}

function resolverLance(p, i) {
  const { id } = p.pendente;
  const op = LANCES[id].opcoes[i];
  const { jogador } = p.cfg;
  const media = op.attrs.reduce((s, k) => s + (jogador.attrs[k] ?? 40), 0) / op.attrs.length;
  // Atributo 68 é a média: abaixo disso a jogada fica mais difícil, acima, mais fácil.
  // Moral e forma do dia também pesam um pouco.
  const animo = ((jogador.moral ?? 60) - 60) * 0.002 + (jogador.formaExtra ?? 0) * 0.004 + Math.min(0, ((jogador.energia ?? 100) - 45) * 0.003) + Math.max(0, ((jogador.energia ?? 100) - 85) * 0.0015);
  const chance = limitar(op.base + (media - 68) * 0.014 + (p.forca[p.u] - p.forca[p.o]) * 0.004 + animo, 0.05, 0.93);
  const ok = p.rng() < chance;
  const vars = { nome: jogador.nome, comp: nomeAleatorio(p.cfg.liga, p.rng).split(' ')[0] };
  p.pendente = null;
  const texto = preencher(ok ? op.ok : op.erro, vars);
  if (ok) {
    p.j.acertos += 1;
    if (op.efeito === 'gol') {
      p.j.gols += 1; p.j.nota += 1.3;
      marcar(p, p.u, texto, { seu: true, golaco: op.base < 0.33 });
    } else if (op.efeito === 'assist') {
      p.j.ass += 1; p.j.nota += 0.8;
      marcar(p, p.u, texto, { assistencia: true });
    } else if (op.efeito === 'falta') {
      p.j.nota += 0.2;
      p.fila.push({ tipo: 'linha', min: p.min, texto, classe: 'bom' });
      abrirLance(p, 'falta');
    } else if (op.efeito === 'corte') {
      p.j.nota += 0.45;
      p.fila.push({ tipo: 'linha', min: p.min, texto, classe: 'bom' });
      if (op.amarelo && p.rng() < op.amarelo) cartao(p);
    } else {
      p.j.nota += 0.25;
      p.fila.push({ tipo: 'linha', min: p.min, texto, classe: 'bom' });
      if (p.rng() < 0.2) golDeFundo(p, p.u);
    }
  } else {
    p.j.nota -= 0.3;
    p.fila.push({ tipo: 'linha', min: p.min, texto, classe: 'ruim' });
    const perigo = op.efeito === 'corte' ? 0.5 : (op.perigo ?? 0);
    if (perigo && p.rng() < perigo) { p.j.nota -= 0.25; golDeFundo(p, p.o); }
  }
}

function cartao(p) {
  if (p.j.amarelo) {
    p.j.emCampo = false; p.j.saiu = true; p.j.saiuEm = p.min; p.j.nota -= 1.5; p.forca[p.u] -= 5;
    p.fila.push({ tipo: 'linha', min: p.min, texto: `Segundo amarelo. ${p.cfg.jogador.nome} está expulso.`, classe: 'ruim' });
    p.decisoesMin = [];
  } else {
    p.j.amarelo = true; p.j.nota -= 0.2;
    p.fila.push({ tipo: 'linha', min: p.min, texto: `Cartão amarelo para ${p.cfg.jogador.nome}.`, classe: 'aviso' });
  }
}

// ---------- decisões do treinador ----------
const atleta = (p, id) => p.cfg.elenco.find((a) => a.id === id);

function sugestaoDeTroca(p, alvoPos = null) {
  const banco = p.cfg.elenco.filter((a) => !p.titulares.includes(a.id) && a.pos !== 'gol' && !p.saidos?.includes(a.id));
  let melhor = null;
  for (const sai of p.titulares.map((id) => atleta(p, id)).filter((a) => a && a.pos !== 'gol')) {
    if (alvoPos && sai.id !== alvoPos) continue;
    for (const entra of banco.filter((b) => b.pos === sai.pos)) {
      const ganho = entra.ovr - sai.ovr;
      if (!melhor || ganho > melhor.ganho) melhor = { sai: sai.id, entra: entra.id, ganho };
    }
  }
  return melhor;
}

function trocar(p, sai, entra) {
  const a = atleta(p, sai);
  const b = atleta(p, entra);
  p.titulares = p.titulares.map((id) => (id === sai ? entra : id));
  p.saidos = [...(p.saidos ?? []), sai];
  p.forca[p.u] += (b.ovr - a.ovr) / 11 + 0.6;
  p.trocas += 1;
  p.fila.push({ tipo: 'linha', min: p.min, texto: `Substituição: sai ${a.nome}, entra ${b.nome}.`, classe: 'aviso' });
}

function abrirTatica(p, momento) {
  const opcoes = [{ texto: 'Manter como está', acao: {} }];
  const lado = p.gols[p.u] - p.gols[p.o];
  if (p.estilo !== 'ofensivo') opcoes.push({ texto: 'Partir pro ataque', dica: 'Mais gols pra nós e pra eles', acao: { estilo: 'ofensivo' } });
  if (p.estilo !== 'retranca') opcoes.push({ texto: 'Fechar a defesa', dica: 'Menos gols pra nós e pra eles', acao: { estilo: 'retranca' } });
  if (p.estilo !== 'equilibrado') opcoes.push({ texto: 'Equilibrar o time', acao: { estilo: 'equilibrado' } });
  const s = p.trocas < 5 ? sugestaoDeTroca(p) : null;
  if (s) {
    const a = atleta(p, s.sai); const b = atleta(p, s.entra);
    opcoes.push({ texto: `Sai ${a.nome}, entra ${b.nome}`, dica: `${POSICOES[a.pos].curto} ${a.ovr} por ${b.ovr}, com perna descansada`, acao: { sai: s.sai, entra: s.entra } });
  }
  const situacao = lado > 0 ? 'Estamos na frente' : lado < 0 ? 'Estamos atrás' : 'Está empatado';
  const texto = momento === 'intervalo'
    ? `Intervalo. ${situacao}: ${placarTexto(p)}. O que muda pro segundo tempo?`
    : `${p.min} minutos. ${situacao}: ${placarTexto(p)}. O time cansa. Mexe?`;
  p.pendente = { tipo: 'tatica', opcoes };
  p.fila.push({ tipo: 'decisao', min: p.min, texto, opcoes: opcoes.map(({ texto: t, dica }) => ({ texto: t, dica })) });
}

function abrirPenalti(p) {
  const batedores = p.titulares.map((id) => atleta(p, id)).filter((a) => a && a.pos !== 'gol')
    .sort((a, b) => (b.pos === 'ata') - (a.pos === 'ata') || b.ovr - a.ovr).slice(0, 3);
  p.pendente = { tipo: 'penalti', batedores: batedores.map((a) => a.id) };
  p.fila.push({
    tipo: 'decisao', min: p.min, texto: 'Pênalti pra nós! Quem bate?', jogavel: { cenario: 'penalti', escolher: true },
    opcoes: batedores.map((a) => ({ texto: a.nome, dica: `${POSICOES[a.pos].nome} · nível ${a.ovr}` })),
  });
}

function abrirAmarelo(p) {
  const alvos = p.titulares.map((id) => atleta(p, id)).filter((a) => a && a.pos !== 'gol');
  const a = sortear(alvos, p.rng);
  const s = sugestaoDeTroca(p, a.id);
  p.pendente = { tipo: 'amarelo', alvo: a.id, troca: s };
  const opcoes = [{ texto: 'Conversar e manter', dica: 'Pode levar o segundo amarelo' }];
  if (s) opcoes.unshift({ texto: `Tirar ${a.nome}`, dica: `Entra ${atleta(p, s.entra).nome} (${atleta(p, s.entra).ovr})` });
  p.fila.push({ tipo: 'decisao', min: p.min, texto: `${a.nome} levou amarelo e está nervoso, discutindo com o juiz.`, opcoes });
}

function resolverTreinador(p, i) {
  const pend = p.pendente;
  p.pendente = null;
  if (pend.tipo === 'tatica') {
    const { acao } = pend.opcoes[i];
    if (acao.estilo) {
      p.estilo = acao.estilo;
      p.fila.push({ tipo: 'linha', min: p.min, texto: `O time muda: agora é ${ESTILOS[acao.estilo].nome.toLowerCase()}.`, classe: 'aviso' });
    }
    if (acao.sai) trocar(p, acao.sai, acao.entra);
    if (!acao.estilo && !acao.sai) p.fila.push({ tipo: 'linha', min: p.min, texto: 'O time segue igual.' });
  } else if (pend.tipo === 'penalti') {
    const a = atleta(p, pend.batedores[i]);
    const chance = limitar(0.64 + (a.ovr - 65) * 0.01 + (a.pos === 'ata' ? 0.05 : 0), 0.5, 0.9);
    if (p.rng() < chance) { a.gols += 1; p.autores.push(a.nome); marcar(p, p.u, `${a.nome} cobra no canto. Gol!`); } else p.fila.push({ tipo: 'linha', min: p.min, texto: `${a.nome} bate e o goleiro defende!`, classe: 'ruim' });
  } else if (pend.tipo === 'amarelo') {
    const tirou = pend.troca && i === 0;
    if (tirou) trocar(p, pend.alvo, pend.troca.entra);
    else if (p.rng() < 0.35) p.expulsao = { min: p.min + entre(2, 8, p.rng) * PASSO, id: pend.alvo };
  }
}

export function responder(p, i) {
  if (!p.pendente) return;
  if (p.pendente.tipo === 'lance') resolverLance(p, i); else resolverTreinador(p, i);
}

// ---------- lance jogado na tela ----------
// fim: o que o minijogo devolveu ({ resultado, golaco }). Mesmo efeito na partida que um lance escolhido.
const JOGADO = {
  gol: { nota: 1.3, bom: true },
  assist: { nota: 0.8, bom: true },
  golCompanheiro: { nota: 0.3, bom: true },
  corte: { nota: 0.45, bom: true },
  segurou: { nota: 0.2, bom: true },
  foraDeles: { nota: 0, bom: true },
  defesa: { nota: -0.05, txt: ['{nome} finaliza e o goleiro defende.', 'Chute de {nome}, o goleiro espalma.'] },
  fora: { nota: -0.05, txt: ['{nome} chuta e a bola sai rente à trave.', '{nome} arrisca, mas manda pra fora.'] },
  bloqueado: { nota: -0.05, txt: ['O chute de {nome} explode na zaga.'] },
  barreira: { nota: -0.1, txt: ['{nome} cobra a falta na barreira.'] },
  perdeu: { nota: -0.3, perigo: 0.22, txt: ['{nome} perde a bola.', 'A zaga desarma {nome}.'] },
  tempo: { nota: -0.15, txt: ['{nome} não acha espaço e a jogada morre.'] },
  salvo: { nota: -0.1, txt: ['O atacante passa por {nome} e chuta. O nosso goleiro salva!'] },
  golSofrido: { nota: -0.5, txt: ['O atacante deixa {nome} pra trás e marca.'] },
  penaltiContra: { nota: -0.7, txt: ['{nome} chega atrasado na área. Pênalti!'] },
};
// Quando quem terminou a jogada foi um companheiro: a narração é dele, e a nota é sua só pelo passe.
const DO_COMPANHEIRO = {
  defesa: ['{comp} finaliza e o goleiro defende.', 'Chute de {comp}, o goleiro espalma.'],
  fora: ['{comp} chuta e a bola sai rente à trave.', '{comp} arrisca, mas manda pra fora.'],
  bloqueado: ['O chute de {comp} explode na zaga.'],
  barreira: ['{comp} cobra a falta na barreira.'],
  perdeu: ['{comp} perde a bola.', 'A zaga desarma {comp}.'],
  tempo: ['{comp} não acha espaço e a jogada morre.'],
};
const TXT_BOM = {
  gol: ['{nome} faz o gol!', 'É dele! {nome} balança a rede!'],
  golaco: ['Que golaço de {nome}!', 'Pintura! {nome} acerta um golaço!'],
  assist: ['Passe de {nome} e o {comp} marca!'],
  golCompanheiro: ['{comp} marca! A jogada passou por {nome}.', 'Gol de {comp}, com participação de {nome}.'],
  corte: ['{nome} desarma o atacante. Bola nossa!', 'Bloqueio de {nome}. Perigo afastado.'],
  segurou: ['{nome} segura o ataque deles.'],
  foraDeles: ['O atacante deles finaliza e a bola sai. Ufa!', 'Chute deles pra fora. Respira, torcida.'],
};

export function responderJogado(p, fim) {
  const pend = p.pendente;
  if (!pend) return;
  if (pend.tipo === 'penalti') { resolverPenaltiJogado(p, fim); return; }
  if (pend.tipo !== 'lance') return;
  p.pendente = null;
  const { jogador } = p.cfg;
  const doComp = fim.quem && !fim.quem.eu;
  const vars = { nome: jogador.nome, comp: (doComp && fim.quem.nome ? fim.quem.nome : nomeAleatorio(p.cfg.liga, p.rng)).split(' ')[0] };
  const r = JOGADO[fim.resultado] ?? JOGADO.tempo;
  const deComp = doComp && DO_COMPANHEIRO[fim.resultado];
  // Erro do companheiro não pesa na sua nota; se o passe foi seu, a chance criada conta um pouco.
  p.j.nota += deComp ? (fim.passeMeu ? 0.1 : 0) : r.nota;
  const deles = fim.resultado === 'foraDeles'; // o chute foi deles: não é acerto seu
  if (r.bom && !deles) p.j.acertos += 1;
  const chave = fim.resultado === 'gol' && fim.golaco ? 'golaco' : fim.resultado;
  const texto = preencher(sortear(deComp || (r.bom ? TXT_BOM[chave] : r.txt), p.rng), vars);
  if (fim.resultado === 'gol') { p.j.gols += 1; marcar(p, p.u, texto, { seu: true, golaco: fim.golaco }); return; }
  if (fim.resultado === 'assist') { p.j.ass += 1; marcar(p, p.u, texto, { assistencia: true, golaco: fim.golaco }); return; }
  if (fim.resultado === 'golCompanheiro') { marcar(p, p.u, texto, { golaco: fim.golaco }); return; }
  if (fim.resultado === 'golSofrido') { marcar(p, p.o, texto); return; }
  p.fila.push({ tipo: 'linha', min: p.min, texto, classe: deles || deComp ? 'aviso' : r.bom ? 'bom' : 'ruim' });
  if (fim.resultado === 'penaltiContra') {
    cartao(p);
    if (p.rng() < 0.76) marcar(p, p.o, `${p.nomes[p.o]} converte o pênalti.`);
    else p.fila.push({ tipo: 'linha', min: p.min, texto: 'O nosso goleiro pega o pênalti!', classe: 'bom' });
  }
  if (r.perigo && !deComp && p.rng() < r.perigo) { p.j.nota -= 0.2; golDeFundo(p, p.o); }
}

// Pênalti do modo treinador: escolhe o batedor (i) e, se jogou, usa o resultado do minijogo.
export function batedorDoPenalti(p, i) {
  return p.pendente?.tipo === 'penalti' ? atleta(p, p.pendente.batedores[i]) : null;
}
function resolverPenaltiJogado(p, fim) {
  const a = atleta(p, p.pendente.escolhido);
  p.pendente = null;
  if (fim.resultado === 'gol') { a.gols += 1; p.autores.push(a.nome); marcar(p, p.u, `${a.nome} bate e converte. Gol!`); return; }
  const txt = { defesa: `${a.nome} bate e o goleiro defende!`, fora: `${a.nome} bate pra fora!` }[fim.resultado] ?? `${a.nome} perde o pênalti.`;
  p.fila.push({ tipo: 'linha', min: p.min, texto: txt, classe: 'ruim' });
}
export function escolherBatedor(p, i) {
  if (p.pendente?.tipo === 'penalti') p.pendente.escolhido = p.pendente.batedores[i];
}

// ---------- o relógio ----------
function avancar(p) {
  p.min += PASSO;
  const m = p.min;
  const { rng } = p;
  if (p.j && !p.j.emCampo && !p.j.saiu && p.j.entra !== null && p.j.entra !== 0 && m >= p.j.entra) {
    p.j.emCampo = true;
    p.fila.push({ tipo: 'linha', min: m, texto: `Substituição: entra ${p.cfg.jogador.nome}.`, classe: 'aviso' });
  }
  if (p.expulsao && m >= p.expulsao.min) {
    const a = atleta(p, p.expulsao.id);
    if (p.titulares.includes(a.id)) {
      p.titulares = p.titulares.filter((id) => id !== a.id);
      p.forca[p.u] -= 5;
      p.fila.push({ tipo: 'linha', min: m, texto: `Segundo amarelo para ${a.nome}. Expulso! O time fica com dez.`, classe: 'ruim' });
    }
    p.expulsao = null;
  }
  if (m === 45) p.fila.push({ tipo: 'apito', min: 45, texto: `Fim do primeiro tempo. ${placarTexto(p)}.` });
  if (p.j && p.decisoesMin.includes(m) && p.j.emCampo) { abrirLance(p, lanceDoJogador(p)); return; }
  const ev = p.eventosMin[m];
  if (ev === 'intervalo' || ev === 'segunda') { abrirTatica(p, ev); return; }
  if (ev === 'penalti') { abrirPenalti(p); return; }
  if (ev === 'amarelo') { abrirAmarelo(p); return; }
  let houve = false;
  for (const lado of [0, 1]) {
    if (rng() < lambda(p, lado) / 30) { golDeFundo(p, lado); houve = true; }
  }
  if (!houve && m !== 45 && rng() < 0.42) {
    const lado = rng() < 0.5 + (p.forca[0] - p.forca[1]) * 0.01 ? 0 : 1;
    const lista = rng() < 0.45 ? NARRACAO.chance : NARRACAO.meio;
    p.fila.push({ tipo: 'linha', min: m, texto: preencher(sortear(lista, rng), timeComBola(p, lado)) });
  }
  if (m >= 90) terminar(p);
}

function terminar(p) {
  p.fim = true;
  const [gc, gf] = p.gols;
  let texto = `Fim de jogo. ${placarTexto(p)}.`;
  p.penaltisCasa = null;
  if (p.cfg.mataMata && gc === gf) {
    p.penaltisCasa = venceNosPenaltis(p.forca[0], p.forca[1], p.rng);
    const venc = p.penaltisCasa ? 0 : 1;
    const a = entre(3, 5, p.rng);
    const b = a - entre(1, 2, p.rng);
    texto += ` Nos pênaltis, ${p.nomes[venc]} vence por ${a} a ${Math.max(b, 1)}.`;
  }
  if (p.j) {
    const nosso = p.gols[p.u];
    const deles = p.gols[p.o];
    if (p.j.emCampo || p.j.saiu) p.j.nota += nosso > deles ? 0.3 : nosso < deles ? -0.3 : 0;
    p.j.nota = Math.round(limitar(p.j.nota, 3, 10) * 10) / 10;
  }
  p.fila.push({ tipo: 'fim', min: 90, texto, placar: [gc, gf] });
}

// Devolve o próximo acontecimento. Com uma decisão aberta, devolve { tipo: 'aguardando' }.
export function passo(p) {
  while (!p.fila.length) {
    if (p.pendente) return { tipo: 'aguardando' };
    if (p.fim) return null;
    avancar(p);
  }
  return p.fila.shift();
}

export function resultado(p) {
  const jogou = !!p.j && (p.j.emCampo || p.j.saiu);
  // Minutos em campo: o desgaste do jogo depende disso (quem entra no fim cansa pouco).
  const minutos = jogou ? Math.max(1, (p.j.saiu ? p.j.saiuEm ?? 90 : 90) - (p.j.entra || 0)) : 0;
  return {
    minutos,
    casa: p.gols[0], fora: p.gols[1], penaltisCasa: p.penaltisCasa, gf: p.gols[p.u], gc: p.gols[p.o],
    jogou, nota: p.j?.nota ?? null, gols: p.j?.gols ?? 0, ass: p.j?.ass ?? 0, autores: p.autores,
    venceu: p.gols[p.u] > p.gols[p.o] || (p.penaltisCasa !== null && (p.penaltisCasa ? 0 : 1) === p.u),
  };
}

// Para o "Simular jogo": escolhe sozinho a opção que o próprio jogador faria melhor.
export function melhorOpcao(p) {
  const pend = p.pendente;
  if (!pend) return 0;
  if (pend.tipo === 'lance') {
    const { jogador } = p.cfg;
    const notas = LANCES[pend.id].opcoes.map((op) => op.base + (op.attrs.reduce((s, k) => s + (jogador.attrs[k] ?? 40), 0) / op.attrs.length - 68) * 0.014 + (op.efeito === 'gol' ? 0.05 : 0));
    return notas.indexOf(Math.max(...notas));
  }
  if (pend.tipo === 'tatica') {
    const i = pend.opcoes.findIndex((o) => o.acao.sai);
    return i >= 0 ? i : 0;
  }
  return 0;
}
