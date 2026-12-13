// Plantel do modo treinador (12/12/2026): o elenco vive entre os jogos. Quem joga cansa e pode se machucar, quem
// fica no banco perde a paciência, os jovens crescem jogando e treinando, os salários saem toda semana e as
// propostas chegam. Tudo aqui mexe só em estado.treinador.
import {
  completarAtleta, disponivel, efetivo, entre, escalarMelhores, limitar, MAX_ELENCO, mercado, numerar,
  salarioAtleta, salarioDe, sortear, validarEscalacao, valorDe,
} from './motor.js?v=2e18423e';

const MIN_POR_POSICAO = { gol: 2, zag: 4, mei: 4, ata: 3 };

// ---------- treino do time (escolhido toda semana, depois do jogo) ----------
export const TREINOS_TIME = {
  equilibrado: { nome: 'Equilibrado', texto: 'Um pouco de tudo. Os garotos evoluem no ritmo normal.' },
  fisico: { nome: 'Físico', texto: 'Recupera o fôlego do elenco (+8 de energia), mas ninguém aprende nada novo.' },
  tatico: { nome: 'Tático', texto: 'Ensaia o jogo: +2 de força na próxima partida. Cansa um pouco.' },
  tecnico: { nome: 'Técnico', texto: 'Foco nos jovens (até 23 anos): evoluem o dobro. Cansa um pouco.' },
  descanso: { nome: 'Folga', texto: 'Semana leve: +15 de energia e moral um pouco melhor. A diretoria torce o nariz.' },
};

export function aplicarTreino(estado, tipo) {
  const t = estado.treinador;
  t.treino = tipo;
  t.bonusTatico = 0;
  for (const a of t.elenco) {
    if (tipo === 'fisico') a.energia = limitar(a.energia + 8, 0, 100);
    if (tipo === 'descanso') { a.energia = limitar(a.energia + 15, 0, 100); a.moral = limitar(a.moral + 2, 0, 100); }
    if (tipo === 'tatico' || tipo === 'tecnico') a.energia = limitar(a.energia - 4, 0, 100);
    if (a.idade <= 23 && a.ovr < a.pot && tipo !== 'fisico' && tipo !== 'descanso') a.xp += tipo === 'tecnico' ? 2 : 1;
    crescer(a);
  }
  if (tipo === 'tatico') t.bonusTatico = 2;
  if (tipo === 'descanso') t.confianca = limitar(t.confianca - 1, 0, 100);
}

// Jovem que acumula experiência (jogos e treino) sobe um ponto de nível.
function crescer(a) {
  if (a.xp >= 6 && a.ovr < a.pot) { a.ovr += 1; a.xp = 0; a.cresceu = true; }
}

// ---------- dinheiro ----------
export const folhaMensal = (t) => t.elenco.reduce((s, a) => s + a.salario, 0);
// Receita por rodada: patrocínio e TV pela força do clube, bilheteria em casa, prêmio por vitória.
export function receitaDaRodada(clube, emCasa, venceu) {
  const base = salarioDe(clube.forca) * 0.55 * 22 / 4; // paga a folha de um elenco normal do tamanho do clube
  return Math.round(base * (emCasa ? 1.18 : 0.92) + (venceu ? salarioDe(clube.forca) * 0.8 : 0));
}

// ---------- a rodada do elenco ----------
// info: { titularesInicio, titularesFim, saidos, autores, emCasa } da partida; res: resultado.
export function rodadaDoPlantel(estado, info, res, rng) {
  const t = estado.treinador;
  const clube = estado.mundo.clubes[t.clube];
  const jogaram = new Set([...info.titularesInicio, ...info.titularesFim, ...(info.saidos ?? [])]);
  const rel = { notas: [], lesoes: [], cresceram: [], curados: [], reclamando: [] };
  const saldo = res.gf - res.gc;
  // Assistências: para cada gol nosso com autor, um companheiro de meio ou ataque que jogou.
  for (const nome of res.autores ?? []) {
    const cands = t.elenco.filter((a) => jogaram.has(a.id) && a.nome !== nome && a.pos !== 'gol');
    const peso = (a) => ({ mei: 4, ata: 3, zag: 1 }[a.pos]);
    let r = rng() * cands.reduce((s, a) => s + peso(a), 0);
    for (const a of cands) { r -= peso(a); if (r <= 0) { a.ass += 1; break; } }
  }
  for (const a of t.elenco) {
    completarAtleta(a, rng);
    a.cresceu = false;
    if (a.lesao > 0) { a.lesao -= 1; if (!a.lesao) rel.curados.push(a.nome); }
    if (jogaram.has(a.id)) {
      const titular = info.titularesInicio.includes(a.id);
      a.energia = limitar(a.energia - (titular ? 19 : 8) - (a.idade >= 31 ? 3 : 0), 0, 100);
      a.jogos += 1;
      a.semJogar = 0;
      const gols = (res.autores ?? []).filter((n) => n === a.nome).length;
      const nota = limitar(Math.round((6.2 + saldo * 0.25 + gols * 0.8 + (efetivo(a) - clube.forca) * 0.03 + (rng() - 0.5) * 1.2) * 10) / 10, 3.5, 10);
      a.notas = [...a.notas, nota].slice(-5);
      a.notaSoma += nota;
      a.moral = limitar(a.moral + (res.venceu ? 3 : saldo === 0 ? 0 : -2) + (nota >= 7.5 ? 2 : 0), 0, 100);
      rel.notas.push({ id: a.id, nome: a.nome, nota, gols });
      if (a.idade <= 23 && a.ovr < a.pot) { a.xp += 1; crescer(a); }
      // Lesão: rara; mais comum para quem joga cansado.
      if (rng() < 0.022 + (a.energia < 35 ? 0.05 : 0) + (a.idade >= 32 ? 0.01 : 0)) {
        a.lesao = entre(1, a.energia < 35 ? 5 : 3, rng);
        rel.lesoes.push({ nome: a.nome, jogos: a.lesao });
      }
    } else if (disponivel(a)) {
      a.semJogar += 1;
      // Bom jogador encostado perde a paciência.
      const ranking = [...t.elenco].sort((x, y) => y.ovr - x.ovr).indexOf(a);
      if (a.semJogar >= 3 && ranking < 15) { a.moral = limitar(a.moral - 3, 0, 100); if (a.moral < 40) rel.reclamando.push(a.nome); }
    }
    // Recupera entre os jogos: proporcional ao que falta.
    a.energia = limitar(a.energia + Math.round((100 - a.energia) * 0.32) + 4, 0, 100);
    if (a.cresceu) rel.cresceram.push(a.nome);
  }
  const receita = receitaDaRodada(clube, info.emCasa, res.venceu);
  const folha = Math.round(folhaMensal(t) / 4);
  t.caixa += receita - folha;
  rel.financas = { receita, folha };
  rel.notas.sort((x, y) => y.nota - x.nota);
  t.bonusTatico = 0;
  t.ultimaRodada = rel;
  // Escalação salva com machucado: troca sozinho, para o próximo jogo não começar com dez.
  if (t.titulares.some((id) => !disponivel(t.elenco.find((a) => a.id === id) ?? { lesao: 1 }))) {
    const fora = t.titulares.filter((id) => !disponivel(t.elenco.find((a) => a.id === id) ?? { lesao: 1 }));
    const novos = escalarMelhores(t.elenco, t.formacao).filter((id) => !t.titulares.includes(id));
    t.titulares = t.titulares.filter((id) => !fora.includes(id));
    for (const id of fora) {
      const pos = t.elenco.find((a) => a.id === id)?.pos;
      // Mesmo setor de preferência; goleiro só sai por goleiro, e linha nunca vira goleiro.
      const deAtleta = (n) => t.elenco.find((a) => a.id === n);
      const reservas = t.elenco.filter((a) => disponivel(a) && !t.titulares.includes(a.id) && (pos === 'gol' ? a.pos === 'gol' : a.pos !== 'gol')).sort((x, y) => efetivo(y) - efetivo(x));
      const sub = novos.find((n) => deAtleta(n)?.pos === pos) ?? reservas.find((a) => a.pos === pos)?.id ?? (pos === 'gol' ? null : reservas[0]?.id);
      if (sub) { t.titulares.push(sub); if (novos.includes(sub)) novos.splice(novos.indexOf(sub), 1); }
    }
    if (M_validar(t)) t.titulares = escalarMelhores(t.elenco, t.formacao);
    rel.trocasAuto = fora.length;
  }
  return rel;
}

const M_validar = (t) => validarEscalacao(t.elenco, t.titulares);

// ---------- ações na ficha do atleta ----------
export const ofertaPor = (estado, a) => {
  // A oferta muda de rodada em rodada, mas não a cada toque.
  const k = ((estado.temporada?.indice ?? 0) * 31 + a.id.split('').reduce((s, c) => s + c.charCodeAt(0), 0)) % 25;
  return Math.round(valorDe(a) * (0.78 + k / 100) * (a.moral < 40 ? 0.9 : 1));
};
export const custoRenovacao = (a) => Math.max(Math.round(a.salario * 1.15), salarioAtleta(a));

export function podeSair(t, a) {
  return t.elenco.filter((x) => x.pos === a.pos).length > MIN_POR_POSICAO[a.pos];
}

export function vender(estado, id) {
  const t = estado.treinador;
  const a = t.elenco.find((x) => x.id === id);
  if (!a || !podeSair(t, a)) return null;
  const valor = ofertaPor(estado, a);
  t.caixa += valor;
  t.elenco = t.elenco.filter((x) => x.id !== id);
  t.titulares = t.titulares.filter((x) => x !== id);
  if (t.titulares.length < 11) t.titulares = escalarMelhores(t.elenco, t.formacao);
  // Vender um ídolo mexe com o vestiário.
  if (a.ovr >= Math.max(...t.elenco.map((x) => x.ovr)) - 2) for (const x of t.elenco) x.moral = limitar(x.moral - 3, 0, 100);
  return valor;
}

export function renovar(t, id) {
  const a = t.elenco.find((x) => x.id === id);
  if (!a) return false;
  a.salario = custoRenovacao(a);
  a.contrato += 2;
  a.moral = limitar(a.moral + 8, 0, 100);
  return true;
}

export function conversar(estado, id) {
  const t = estado.treinador;
  const a = t.elenco.find((x) => x.id === id);
  const rodada = estado.temporada?.indice ?? 0;
  if (!a || a.conversou === rodada) return 0;
  a.conversou = rodada;
  const ganho = a.moral < 50 ? 8 : a.moral < 70 ? 4 : 1;
  a.moral = limitar(a.moral + ganho, 0, 100);
  return ganho;
}

export function promover(estado, id) {
  const t = estado.treinador;
  const a = t.base.find((x) => x.id === id);
  if (!a || t.elenco.length >= MAX_ELENCO) return false;
  t.base = t.base.filter((x) => x.id !== id);
  completarAtleta(a);
  a.contrato = 3;
  a.salario = Math.max(2, Math.round(salarioAtleta(a) * 0.6));
  t.elenco.push(a);
  numerar(t.elenco);
  return true;
}

// Mercado durante a temporada: seis nomes, renovados a cada cinco rodadas.
export function mercadoAberto(estado, rng) {
  const t = estado.treinador;
  const rodada = estado.temporada?.indice ?? 0;
  if (!t.mercadoAberto || rodada - t.mercadoAberto.rodada >= 5) t.mercadoAberto = { rodada, lista: mercado(estado, rng), comprados: [] };
  return t.mercadoAberto;
}

// ---------- acontecimentos do treinador ----------
// Cada um: quando pode acontecer (ok), o texto e as opções. As opções devolvem o que mudou, para mostrar.
export const EVENTOS_TREINADOR = [
  {
    id: 'banco',
    ok: (t) => alvoDoBanco(t),
    texto: (t) => `${alvoDoBanco(t).nome} bate na sua porta: está cansado de ficar no banco.`,
    opcoes: [
      { texto: 'Prometer uma chance no próximo jogo', fazer: (t, a) => { a.moral = limitar(a.moral + 12, 0, 100); a.prometido = true; return `${a.nome} sai animado. Ele vai cobrar a promessa.`; } },
      { texto: 'Explicar que precisa treinar mais', fazer: (t, a, rng) => { const ok = rng() < 0.5; a.moral = limitar(a.moral + (ok ? 4 : -6), 0, 100); return ok ? `${a.nome} entende e promete correr atrás.` : `${a.nome} não gosta da resposta.`; } },
      { texto: 'Colocar na lista de transferências', fazer: (t, a) => { a.aVenda = true; a.moral = limitar(a.moral - 4, 0, 100); return `${a.nome} está à venda. Veja a oferta na ficha dele.`; } },
    ],
  },
  {
    id: 'imprensa',
    ok: (t, res) => res && !res.venceu,
    texto: () => 'Coletiva depois do jogo: os jornalistas querem saber o que deu errado.',
    opcoes: [
      { texto: 'Defender o elenco', fazer: (t) => { for (const a of t.elenco) a.moral = limitar(a.moral + 3, 0, 100); t.confianca = limitar(t.confianca - 2, 0, 100); return 'O vestiário gostou. A diretoria queria mais cobrança.'; } },
      { texto: 'Cobrar os jogadores em público', fazer: (t) => { for (const a of t.elenco) a.moral = limitar(a.moral - 4, 0, 100); t.confianca = limitar(t.confianca + 3, 0, 100); return 'A diretoria aprova. O elenco fica de cara fechada.'; } },
      { texto: 'Assumir a culpa', fazer: (t) => { t.moral = limitar(t.moral + 3, 15, 95); return 'Você tira o peso dos jogadores. Ninguém fica bravo.'; } },
    ],
  },
  {
    id: 'proposta',
    ok: (t) => alvoDaProposta(t),
    texto: (t, estado) => { const a = alvoDaProposta(t); return `Um clube grande oferece ${dinheiroCurto(Math.round(ofertaPor(estado, a) * 1.35))} por ${a.nome}.`; },
    opcoes: [
      { texto: 'Vender', fazer: (t, a, rng, estado) => { const v = Math.round(ofertaPor(estado, a) * 1.35); if (!podeSair(t, a)) return 'Não dá: ficaria sem gente na posição.'; t.caixa += v; t.elenco = t.elenco.filter((x) => x.id !== a.id); t.titulares = t.titulares.filter((x) => x !== a.id); if (t.titulares.length < 11) t.titulares = escalarMelhores(t.elenco, t.formacao); return `${a.nome} foi vendido por ${dinheiroCurto(v)}.`; } },
      { texto: 'Recusar e segurar o jogador', fazer: (t, a, rng) => { const quer = rng() < 0.45; a.moral = limitar(a.moral + (quer ? -10 : 5), 0, 100); return quer ? `${a.nome} queria ir e ficou chateado.` : `${a.nome} gostou de ser valorizado.`; } },
    ],
  },
  {
    id: 'aumento',
    ok: (t) => alvoDoAumento(t),
    texto: (t) => { const a = alvoDoAumento(t); return `${a.nome} está jogando muito e pede aumento.`; },
    opcoes: [
      { texto: 'Dar 20% e mais um ano de contrato', fazer: (t, a) => { a.salario = Math.round(a.salario * 1.2); a.contrato += 1; a.moral = limitar(a.moral + 10, 0, 100); return `${a.nome} renovado e feliz.`; } },
      { texto: 'Negar: contrato é contrato', fazer: (t, a) => { a.moral = limitar(a.moral - 10, 0, 100); return `${a.nome} não gostou.`; } },
    ],
  },
];
const dinheiroCurto = (mil) => (mil >= 1000 ? `R$ ${(mil / 1000).toFixed(1).replace('.', ',')} mi` : `R$ ${mil} mil`);
function alvoDoBanco(t) {
  return [...t.elenco].filter((a) => a.semJogar >= 3 && a.moral < 55 && disponivel(a) && !a.aVenda).sort((a, b) => b.ovr - a.ovr)[0];
}
function alvoDaProposta(t) {
  return [...t.elenco].filter((a) => a.idade <= 25 && a.ovr >= 60 && (a.notas.at(-1) ?? 0) >= 7).sort((a, b) => b.ovr - a.ovr)[0];
}
function alvoDoAumento(t) {
  return [...t.elenco].filter((a) => a.notas.length >= 3 && a.notas.reduce((s, n) => s + n, 0) / a.notas.length >= 7.2 && !a.pediuAumento).sort((a, b) => b.ovr - a.ovr)[0];
}

export function sortearEventoTreinador(estado, res, rng) {
  const t = estado.treinador;
  if (rng() > 0.32) return null;
  const possiveis = EVENTOS_TREINADOR.filter((e) => e.ok(t, res));
  if (!possiveis.length) return null;
  const ev = sortear(possiveis, rng);
  const alvo = ev.id === 'banco' ? alvoDoBanco(t) : ev.id === 'proposta' ? alvoDaProposta(t) : ev.id === 'aumento' ? alvoDoAumento(t) : null;
  const texto = ev.texto(t, estado);
  if (ev.id === 'aumento') alvo.pediuAumento = true;
  return { id: ev.id, alvo: alvo?.id ?? null, texto };
}

export function resolverEventoTreinador(estado, ev, i, rng) {
  const t = estado.treinador;
  const def = EVENTOS_TREINADOR.find((e) => e.id === ev.id);
  const a = t.elenco.find((x) => x.id === ev.alvo);
  if (ev.alvo && !a) return 'Esse jogador já não está no elenco.';
  return def.opcoes[i].fazer(t, a, rng, estado);
}

// Promessa de vaga: se ele não for titular no jogo seguinte, a moral despenca.
export function cobrarPromessas(t) {
  const quebradas = [];
  for (const a of t.elenco) {
    if (!a.prometido) continue;
    if (!t.titulares.includes(a.id)) { a.moral = limitar(a.moral - 18, 0, 100); quebradas.push(a.nome); }
    a.prometido = false;
  }
  return quebradas;
}

// Resumo para o painel: o que pede atenção agora.
export function alertas(t) {
  const lesionados = t.elenco.filter((a) => a.lesao > 0);
  const cansados = t.elenco.filter((a) => t.titulares.includes(a.id) && a.energia < 55);
  const contratos = t.elenco.filter((a) => a.contrato <= 1);
  const chateados = t.elenco.filter((a) => a.moral < 40);
  return { lesionados, cansados, contratos, chateados };
}

