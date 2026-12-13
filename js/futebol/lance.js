// Lance jogável do Camisa 10: um pedaço do campo visto de cima, em metros, com o gol no alto (y = 0).
// Lógica pura, sem tela (a tela fica em js/futebol/lance-tela.js), para dar para testar no Node.
//
// Cenários:
//   ataque: você (e quem estiver com a bola do seu time) contra a zaga. Toque num companheiro para passar,
//           toque no campo para conduzir, arraste para chutar. A curva do arraste vira efeito na bola.
//   defesa: o atacante deles vem com a bola. Toque ou arraste para correr, toque no atacante para dar o bote.
//   falta:  bola parada perto da área, com barreira. Só o chute, com força e curva.
//   penalti: da marca do pênalti, contra o goleiro.
// Quando acaba, L.fim = { resultado, golaco, texto, quem: { id, nome, eu }, passeMeu }: quem é o último do nosso time com a
// bola (quem chutou, perdeu ou segurou demais); passeMeu, se foi seu o passe para ele.

import { limitar } from './motor.js?v=2e18423e';

export const CAMPO = { largura: 68, area: { x0: 13.84, x1: 54.16, y: 16.5 }, pequena: { x0: 24.84, x1: 43.16, y: 5.5 }, trave: [30.34, 37.66], marca: 11 };
const CENTRO_GOL = 34;
const R_JOGADOR = 0.9;
const R_DOMINIO = 1.25;

// Área de campo que cada cenário mostra (a tela enquadra isso).
export const VISTA = {
  ataque: { x0: 0, x1: 68, y0: -3, y1: 46 },
  defesa: { x0: 0, x1: 68, y0: -3, y1: 46 },
  falta: { x0: 8, x1: 60, y0: -3, y1: 34 },
  penalti: { x0: 18, x1: 50, y0: -3, y1: 19 },
};

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const norm = (x, y) => { const d = Math.hypot(x, y) || 1; return { x: x / d, y: y / d }; };
function distSegmento(p, a, b) {
  const vx = b.x - a.x; const vy = b.y - a.y;
  const t = limitar(((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy || 1), 0, 1);
  return Math.hypot(p.x - a.x - vx * t, p.y - a.y - vy * t);
}
const gauss = (rng) => { let s = 0; for (let i = 0; i < 4; i++) s += rng(); return (s - 2) / 0.577; };

// Velocidade em m/s a partir do atributo (0 a 100).
const velDe = (attr) => 5.6 + (attr - 50) * 0.045;

function jogador(id, lado, papel, x, y, nivel, extra = {}) {
  return { id, lado, papel, x, y, vx: 0, vy: 0, alvo: null, nivel, vel: velDe(nivel), caido: 0, num: extra.num ?? '', nome: extra.nome ?? '', ...extra };
}

// cfg: { cenario, eu: { nome, num, attrs }, nivelNos, nivelEles, variante, cores, energia }
export function criarLance(cfg, rng = Math.random) {
  const a = cfg.eu.attrs;
  const at = (k) => a[k] ?? 50;
  const cansaco = cfg.energia !== undefined ? limitar((cfg.energia - 40) * 0.004, -0.12, 0) : 0;
  const L = {
    cenario: cfg.cenario, rng, t: 0, fim: null, jog: [], aviso: '', avisoT: 0,
    bola: { x: 0, y: 0, vx: 0, vy: 0, dono: null, curva: 0, tipo: null, de: null, alto: false, bloqueios: new Set(), saida: null },
    assistEu: false, conduzir: null, alvoEu: null, duracao: cfg.cenario === 'defesa' ? 11 : cfg.cenario === 'ataque' ? 13 : 20,
    nivelNos: cfg.nivelNos, nivelEles: cfg.nivelEles, cansaco, chutou: false, lento: 1, gk: null,
  };
  const nE = cfg.nivelEles;
  const nN = cfg.nivelNos;
  const r = (x0, x1) => x0 + rng() * (x1 - x0);
  const eu = { nome: cfg.eu.nome, num: cfg.eu.num ?? 10, eu: true, attrs: a };
  const comp = (i, num) => ({ num, nome: cfg.companheiros?.[i]?.nome ?? '' });

  if (cfg.cenario === 'ataque') {
    const ladoX = rng() < 0.5 ? -1 : 1;
    const fundo = cfg.variante === 'meia' ? r(30, 36) : r(22, 28);
    const xEu = CENTRO_GOL + ladoX * r(2, 12);
    L.jog.push(jogador('eu', 'nos', 'eu', xEu, fundo, (at('vel') + at('tec')) / 2, eu));
    L.jog.push(jogador('c1', 'nos', 'comp', CENTRO_GOL - ladoX * r(10, 16), fundo - r(3, 7), nN, comp(0, 9)));
    L.jog.push(jogador('c2', 'nos', 'comp', CENTRO_GOL + ladoX * r(16, 22), fundo - r(0, 5), nN, comp(1, 7)));
    L.jog.push(jogador('z1', 'eles', 'zag', xEu + r(-3, 3), fundo - r(7, 9), nE, { num: 4 }));
    L.jog.push(jogador('z2', 'eles', 'zag', CENTRO_GOL - ladoX * r(6, 10), fundo - r(8, 11), nE, { num: 3 }));
    L.jog.push(jogador('z3', 'eles', 'zag', CENTRO_GOL + ladoX * r(9, 14), fundo - r(9, 12), nE, { num: 2 }));
    if (nE >= 62) L.jog.push(jogador('z4', 'eles', 'zag', CENTRO_GOL + ladoX * r(-2, 2), fundo + r(2, 4), nE - 4, { num: 8 }));
    L.gk = jogador('gk', 'eles', 'gol', CENTRO_GOL, 1.2, nE, { num: 1 });
    L.jog.push(L.gk);
    darBola(L, 'eu');
  } else if (cfg.cenario === 'defesa') {
    const xA = r(18, 50);
    L.jog.push(jogador('a1', 'eles', 'ata', xA, r(33, 37), nE, { num: 9 }));
    L.jog.push(jogador('a2', 'eles', 'ata', xA < 34 ? r(40, 50) : r(18, 28), r(28, 33), nE - 2, { num: 11 }));
    L.jog.push(jogador('eu', 'nos', 'eu', xA + r(-6, 6), r(22, 25), (at('vel') + at('mar')) / 2, eu));
    L.jog.push(jogador('c1', 'nos', 'comp', xA < 34 ? r(38, 44) : r(24, 30), r(18, 22), nN, comp(0, 3)));
    L.gk = jogador('gk', 'nos', 'gol', CENTRO_GOL, 1.2, nN, { num: 1 });
    L.jog.push(L.gk);
    darBola(L, 'a1');
  } else if (cfg.cenario === 'falta') {
    const y = r(19, 26);
    const x = CENTRO_GOL + (rng() < 0.5 ? -1 : 1) * r(0, 11);
    L.jog.push(jogador('eu', 'nos', 'eu', x, y + 0.2, at('fin'), eu));
    // Barreira a 9,15 m, entre a bola e o meio do gol, cobrindo o canto mais perto.
    const dir = norm(CENTRO_GOL - x, -y);
    const px = -dir.y; const py = dir.x;
    const cx = x + dir.x * 9.15; const cy = y + dir.y * 9.15;
    const desloca = x < CENTRO_GOL ? -0.6 : 0.6;
    for (let i = 0; i < 4; i++) {
      const k = (i - 1.5) * 0.75 + desloca;
      L.jog.push(jogador(`b${i}`, 'eles', 'barreira', cx + px * k, cy + py * k, nE, { num: '' }));
    }
    L.gk = jogador('gk', 'eles', 'gol', CENTRO_GOL + (x < CENTRO_GOL ? 1.2 : -1.2), 1.2, nE, { num: 1 });
    L.jog.push(L.gk);
    darBola(L, 'eu');
    L.bola.x = x; L.bola.y = y;
  } else {
    L.jog.push(jogador('eu', 'nos', 'eu', CENTRO_GOL, CAMPO.marca + 0.6, at('fin'), eu));
    L.gk = jogador('gk', 'eles', 'gol', CENTRO_GOL, 0.3, nE, { num: 1 });
    L.jog.push(L.gk);
    darBola(L, 'eu');
    L.bola.x = CENTRO_GOL; L.bola.y = CAMPO.marca;
  }
  for (const j of L.jog) j.vel += cansaco * (j.lado === 'nos' ? 10 : 0);
  return L;
}

const porId = (L, id) => L.jog.find((j) => j.id === id);
export const dono = (L) => (L.bola.dono ? porId(L, L.bola.dono) : null);
const parado = (L) => L.cenario === 'falta' || L.cenario === 'penalti';

function darBola(L, id) {
  const j = porId(L, id);
  L.bola.dono = id; L.bola.tipo = null; L.bola.vx = 0; L.bola.vy = 0; L.bola.curva = 0; L.bola.alto = false;
  L.bola.x = j.x; L.bola.y = j.y - 0.6;
  L.conduzir = null;
  L.posseDesde = L.t;
  if (j.lado === 'nos' && id === 'eu') L.assistEu = false;
  if (j.lado === 'nos') {
    L.ultimoNosso = id;
    if (id !== 'eu' && j.nome && !parado(L)) avisar(L, `Bola com ${j.nome.split(' ')[0]}. Agora você joga com ele.`);
  }
}

// Quem o toque controla agora: no ataque, quem está com a bola (se for nosso); na defesa, você.
export function controlado(L) {
  if (L.fim) return null;
  if (L.cenario === 'defesa') return porId(L, 'eu');
  const d = dono(L);
  return d && d.lado === 'nos' ? d : null;
}

function avisar(L, texto) { L.aviso = texto; L.avisoT = 1.1; }

function terminar(L, resultado, texto, golaco = false) {
  if (L.fim) return;
  const q = porId(L, L.ultimoNosso ?? 'eu') ?? porId(L, 'eu');
  L.fim = { resultado, texto, golaco, t: L.t, quem: { id: q?.id ?? 'eu', nome: q?.nome ?? '', eu: !q || q.id === 'eu' }, passeMeu: L.assistEu };
  L.bola.vx *= 0.4; L.bola.vy *= 0.4;
}

// ---------- comandos ----------
export function tocar(L, x, y) {
  if (L.fim) return;
  if (L.cenario === 'defesa') {
    const eu = porId(L, 'eu');
    const d = dono(L);
    if (d && d.lado === 'eles' && Math.hypot(d.x - x, d.y - y) < 3.2) { bote(L); return; }
    if (!eu.caido) L.alvoEu = { x: limitar(x, 0.5, 67.5), y: limitar(y, 0.5, 60) };
    return;
  }
  const d = controlado(L);
  if (!d || parado(L)) return;
  const comp = L.jog.filter((j) => j.lado === 'nos' && j.id !== d.id && j.papel !== 'gol')
    .map((j) => ({ j, d: Math.hypot(j.x - x, j.y - y) })).sort((a, b) => a.d - b.d)[0];
  if (comp && comp.d < 3.4) { passar(L, comp.j.id); return; }
  L.conduzir = { x: limitar(x, 1, 67), y: limitar(y, 0.5, 60) };
}

// Arrastar na defesa: você corre para onde o dedo está.
export function mirarCorrida(L, x, y) {
  if (L.fim || L.cenario !== 'defesa') return;
  const eu = porId(L, 'eu');
  if (!eu.caido) L.alvoEu = { x: limitar(x, 0.5, 67.5), y: limitar(y, 0.5, 60) };
}

export function passar(L, id) {
  const d = controlado(L);
  if (!d) return;
  const alvo = porId(L, id);
  const pas = d.attrs?.pas ?? L.nivelNos;
  const vel = 19 + pas * 0.07;
  // Mira um pouco à frente de quem recebe, na direção do gol.
  const lead = 0.35 * Math.max(dist(d, alvo) / vel, 0.3);
  const tx = alvo.x + (alvo.vx || 0) * lead;
  const ty = alvo.y + (alvo.vy || 0) * lead - 0.6;
  let dir = norm(tx - L.bola.x, ty - L.bola.y);
  const erro = gauss(L.rng) * (0.018 + (100 - pas) * 0.0011);
  const c = Math.cos(erro); const s = Math.sin(erro);
  dir = { x: dir.x * c - dir.y * s, y: dir.x * s + dir.y * c };
  L.bola.dono = null; L.bola.tipo = 'passe'; L.bola.de = d.id; L.bola.para = id;
  L.bola.vx = dir.x * vel; L.bola.vy = dir.y * vel; L.bola.curva = 0; L.bola.bloqueios = new Set([d.id]); L.bola.origem = { x: L.bola.x, y: L.bola.y };
  L.assistEu = d.id === 'eu';
  L.conduzir = null;
}

// dx, dy: direção do arraste (em metros do campo); forca: 0 a 1; curva: -1 a 1.
export function chutar(L, dx, dy, forca, curva = 0) {
  const d = controlado(L);
  if (!d || L.chutou) return;
  const fin = d.attrs?.fin ?? L.nivelNos;
  const tec = d.attrs?.tec ?? fin;
  forca = limitar(forca, 0.15, 1);
  curva = limitar(curva, -1, 1);
  const pressao = L.jog.filter((j) => j.lado === 'eles' && j.papel === 'zag' && dist(j, d) < 2.2).length;
  const distGol = Math.hypot(L.bola.x - CENTRO_GOL, L.bola.y);
  const sigma = 0.022 + (100 - fin) * 0.00095 + pressao * 0.035 + forca * forca * 0.028 + Math.abs(curva) * (100 - tec) * 0.0006
    + (L.cenario === 'penalti' ? -0.008 : 0) - L.cansaco * 0.2;
  const erro = gauss(L.rng) * sigma;
  let dir = norm(dx, dy);
  const c = Math.cos(erro); const s = Math.sin(erro);
  dir = { x: dir.x * c - dir.y * s, y: dir.x * s + dir.y * c };
  const vel = 13 + forca * 19 + (fin - 60) * 0.05;
  const b = L.bola;
  b.dono = null; b.tipo = 'chute'; b.de = d.id; b.vx = dir.x * vel; b.vy = dir.y * vel;
  // A curva empurra a bola de lado (perpendicular ao chute) enquanto ela anda.
  b.curva = curva * (L.cenario === 'falta' ? 7 : 5);
  b.bloqueios = new Set([d.id]);
  b.origem = { x: b.x, y: b.y };
  // Força demais por cima: mais fácil perto do gol (a bola não tem tempo de subir), e na falta precisa passar a barreira.
  const limiteAlto = 0.86 + (fin - 60) * 0.002 - (L.cenario === 'falta' ? 0.04 : 0) + (distGol < 12 ? 0.05 : 0);
  b.alto = forca > limiteAlto && L.rng() < (forca - limiteAlto) * 6;
  b.levantou = L.cenario === 'falta' ? forca >= 0.42 : false; // passa por cima da barreira
  L.chutou = true;
  L.chuteForca = forca;
  L.lento = 0.55;
  if (L.cenario === 'penalti' || L.cenario === 'falta') goleiroEscolhe(L, dir);
}

function bote(L) {
  const eu = porId(L, 'eu');
  const d = dono(L);
  if (!d || eu.caido) return;
  const dd = dist(eu, d);
  if (dd > 2.3) { avisar(L, 'Longe demais pro bote'); L.alvoEu = { x: d.x, y: d.y }; return; }
  const mar = eu.attrs.mar ?? 50;
  const fis = eu.attrs.fis ?? 50;
  const chance = limitar(0.5 + (mar - L.nivelEles) * 0.013 + (fis - 60) * 0.004 - (dd - 1) * 0.16 + L.cansaco, 0.12, 0.92);
  if (L.rng() < chance) {
    terminar(L, 'corte', 'Bote certeiro. Bola recuperada!');
  } else {
    eu.caido = 0.85; eu.vx = 0; eu.vy = 0; L.alvoEu = null;
    // Bote errado dentro da área pode virar pênalti.
    if (d.y < CAMPO.area.y && d.x > CAMPO.area.x0 && d.x < CAMPO.area.x1 && L.rng() < 0.3) {
      terminar(L, 'penaltiContra', 'Chegou atrasado dentro da área. Pênalti!');
      return;
    }
    avisar(L, 'Errou o bote!');
  }
}

// Goleiro em bola parada: escolhe um canto na hora do chute; às vezes acerta.
function goleiroEscolhe(L, dir) {
  const gk = L.gk;
  const yGol = 0;
  const tAte = (L.bola.y - yGol) / Math.max(0.1, -dir.y);
  const xChega = L.bola.x + dir.x * tAte;
  const ler = limitar(0.3 + (L.nivelEles - 60) * 0.008, 0.15, 0.55);
  let alvo;
  if (L.rng() < ler) alvo = xChega;
  else alvo = CENTRO_GOL + (L.rng() < 0.5 ? -1 : 1) * (2 + L.rng() * 1.6) * (L.rng() < 0.2 ? 0 : 1);
  gk.mergulho = { x: limitar(alvo, CAMPO.trave[0] - 0.5, CAMPO.trave[1] + 0.5), t: 0.12 };
}

// ---------- o relógio ----------
export function atualizar(L, dtReal) {
  const dt = dtReal * L.lento;
  if (L.avisoT > 0) L.avisoT -= dtReal;
  if (L.fim) { moverBola(L, dt, true); return; }
  L.t += dt;
  for (const j of L.jog) if (j.caido > 0) j.caido = Math.max(0, j.caido - dt);
  if (L.cenario === 'ataque') iaAtaque(L, dt);
  else if (L.cenario === 'defesa') iaDefesa(L, dt);
  iaGoleiro(L, dt);
  for (const j of L.jog) mover(j, dt);
  separar(L);
  moverBola(L, dt, false);
  if (!L.fim && !L.chutou && L.t > L.duracao) {
    if (L.cenario === 'defesa') terminar(L, 'segurou', 'O ataque deles perde força.');
    else if (parado(L)) terminar(L, 'tempo', 'Demorou demais e o juiz apitou.');
    else terminar(L, 'tempo', 'A jogada morre na marcação.');
  }
}

function irPara(j, x, y, vel = j.vel) {
  const dx = x - j.x; const dy = y - j.y;
  const d = Math.hypot(dx, dy);
  if (d < 0.15) { j.vx *= 0.6; j.vy *= 0.6; return; }
  const v = Math.min(vel, d * 3);
  j.vx += ((dx / d) * v - j.vx) * 0.25;
  j.vy += ((dy / d) * v - j.vy) * 0.25;
}

function mover(j, dt) {
  if (j.caido > 0) { j.vx *= 0.85; j.vy *= 0.85; }
  j.x = limitar(j.x + j.vx * dt, 0.4, 67.6);
  j.y = limitar(j.y + j.vy * dt, 0.2, 60);
}

function separar(L) {
  for (let i = 0; i < L.jog.length; i++) {
    for (let k = i + 1; k < L.jog.length; k++) {
      const a = L.jog[i]; const b = L.jog[k];
      if (a.papel === 'barreira' && b.papel === 'barreira') continue;
      const d = dist(a, b);
      const min = R_JOGADOR * 1.6;
      if (d > 0 && d < min) {
        const push = (min - d) / 2;
        const nx = (a.x - b.x) / d; const ny = (a.y - b.y) / d;
        if (a.papel !== 'barreira') { a.x += nx * push; a.y += ny * push; }
        if (b.papel !== 'barreira') { b.x -= nx * push; b.y -= ny * push; }
      }
    }
  }
}

function iaAtaque(L, dt) {
  const d = dono(L);
  const b = L.bola;
  const zags = L.jog.filter((j) => j.lado === 'eles' && j.papel === 'zag');
  const nossos = L.jog.filter((j) => j.lado === 'nos');
  if (d && d.lado === 'nos') {
    // Quem tem a bola: vai para onde você mandou ou, sem ordem, para a entrada da área desviando da marcação.
    let alvo = L.conduzir;
    if (!alvo) {
      const perto = zags.slice().sort((a, c) => dist(a, d) - dist(c, d))[0];
      let ax = CENTRO_GOL + (d.x - CENTRO_GOL) * 0.7;
      if (perto && dist(perto, d) < 4) ax += (d.x >= perto.x ? 1 : -1) * 4;
      alvo = { x: ax, y: Math.max(9, d.y - 6) };
    }
    irPara(d, alvo.x, alvo.y, d.vel * 0.9);
    if (L.conduzir && dist(d, L.conduzir) < 0.6) L.conduzir = null;
    // Apoio: um corre pro segundo pau, o outro abre do lado.
    const apoio = nossos.filter((j) => j !== d && j.papel !== 'gol');
    apoio.forEach((j, i) => {
      const lado = d.x < CENTRO_GOL ? 1 : -1;
      const tx = i === 0 ? CENTRO_GOL + lado * 5 : d.x - lado * 14;
      const ty = i === 0 ? Math.max(6, Math.min(d.y - 6, 13)) : Math.max(10, d.y + 1);
      irPara(j, limitar(tx, 4, 64), ty, j.vel * 0.92);
    });
    // Marcação: o mais perto pressiona quem tem a bola, os outros fecham os companheiros pelo lado do gol.
    const pressiona = zags.slice().sort((a, c) => dist(a, d) - dist(c, d))[0];
    for (const z of zags) {
      if (z === pressiona) {
        const g = norm(CENTRO_GOL - d.x, -d.y);
        irPara(z, d.x + g.x * 0.8, d.y + g.y * 0.8, z.vel * 0.97);
      } else {
        const marcado = apoio.slice().sort((a, c) => dist(a, z) - dist(c, z))[0] ?? d;
        irPara(z, marcado.x + (CENTRO_GOL - marcado.x) * 0.25, marcado.y - marcado.y * 0.22, z.vel * 0.9);
      }
      // Desarme: quanto mais tempo colado, maior a chance.
      if (z.caido === 0 && dist(z, d) < 1.7) {
        const tec = d.attrs?.tec ?? L.nivelNos;
        const taxa = limitar(0.4 + (L.nivelEles - tec) * 0.014 - L.cansaco * 3, 0.12, 1);
        // Folga logo depois de dominar (e de 1,5 s no começo do lance, para dar tempo de pensar).
        if (L.t - (L.posseDesde ?? 0) > (L.posseDesde ? 0.5 : 1.5) && L.rng() < taxa * dt) {
          z.vx = 0; z.vy = 0;
          terminar(L, 'perdeu', d.id === 'eu' ? 'O zagueiro chega firme e toma a bola.' : `Desarmaram o ${d.num}. Perdemos a bola.`);
          return;
        }
      }
    }
  } else if (!d) {
    // Bola andando: quem vai receber corre pra ela; a zaga tenta cortar.
    const para = b.tipo === 'passe' ? porId(L, b.para) : null;
    if (para) irPara(para, b.x + b.vx * 0.15, b.y + b.vy * 0.15, para.vel);
    for (const j of nossos) if (j !== para && j.papel !== 'gol') { j.vx *= 0.92; j.vy *= 0.92; }
    for (const z of zags) {
      if (b.tipo === 'chute') { z.vx *= 0.9; z.vy *= 0.9; continue; }
      if (dist(z, b) < 4) irPara(z, b.x, b.y, z.vel * 0.9);
      else { z.vx *= 0.9; z.vy *= 0.9; }
    }
  }
}

function iaDefesa(L, dt) {
  const eu = porId(L, 'eu');
  const d = dono(L);
  const a1 = porId(L, 'a1'); const a2 = porId(L, 'a2'); const c1 = porId(L, 'c1');
  if (!eu.caido && L.alvoEu) {
    irPara(eu, L.alvoEu.x, L.alvoEu.y);
    if (dist(eu, L.alvoEu) < 0.3) L.alvoEu = null;
  } else { eu.vx *= 0.85; eu.vy *= 0.85; }
  // O companheiro fecha o outro atacante.
  const outro = d === a1 ? a2 : a1;
  irPara(c1, outro.x + (CENTRO_GOL - outro.x) * 0.2, outro.y - 2.2, c1.vel * 0.92);
  if (d && d.lado === 'eles') {
    // Quem tem a bola vai pro gol e foge de você.
    const fuga = dist(eu, d) < 4 && !eu.caido ? (d.x >= eu.x ? 1 : -1) * 3.5 : 0;
    irPara(d, CENTRO_GOL + (d.x - CENTRO_GOL) * 0.55 + fuga, Math.max(7, d.y - 6), d.vel * 0.88);
    irPara(outro, outro.x + (CENTRO_GOL - outro.x) * 0.02, Math.max(7, d.y - 3), outro.vel * 0.85);
    // Decide: passa se você cola nele e o outro está livre; chuta quando entra na zona boa.
    d.pensar = (d.pensar ?? 0) - dt;
    if (d.pensar <= 0) {
      d.pensar = 0.25;
      const colado = dist(eu, d) < 2.2 && !eu.caido;
      const livre = dist(c1, outro) > 3.5;
      const distGol = Math.hypot(d.x - CENTRO_GOL, d.y);
      if (colado && livre && L.rng() < 0.35 && !L.passouDefesa) {
        L.passouDefesa = true;
        const dir = norm(outro.x - d.x, outro.y - d.y);
        Object.assign(L.bola, { dono: null, tipo: 'passe', de: d.id, para: outro.id, vx: dir.x * 18, vy: dir.y * 18, curva: 0, bloqueios: new Set([d.id]) });
      } else if (distGol < 17 && (L.rng() < (colado ? 0.25 : 0.55) || distGol < 9)) {
        chuteDeles(L, d);
      }
    }
  } else if (!d && L.bola.tipo === 'passe') {
    const para = porId(L, L.bola.para);
    if (para) irPara(para, L.bola.x, L.bola.y, para.vel);
  }
}

function chuteDeles(L, d) {
  const canto = CAMPO.trave[L.rng() < 0.5 ? 0 : 1] + (d.x < CENTRO_GOL ? 1 : -1) * 0;
  const mira = canto + (canto < CENTRO_GOL ? 0.9 : -0.9) + gauss(L.rng) * 1.1;
  const dir = norm(mira - L.bola.x, -L.bola.y);
  const erro = gauss(L.rng) * (0.03 + (100 - L.nivelEles) * 0.0008);
  const c = Math.cos(erro); const s = Math.sin(erro);
  const v = 23 + L.rng() * 6;
  Object.assign(L.bola, { dono: null, tipo: 'chute', de: d.id, vx: (dir.x * c - dir.y * s) * v, vy: (dir.x * s + dir.y * c) * v, curva: 0, alto: L.rng() < 0.12, bloqueios: new Set([d.id]), origem: { x: L.bola.x, y: L.bola.y } });
  L.chutou = true;
  L.lento = 0.6;
}

function iaGoleiro(L, dt) {
  const gk = L.gk;
  if (!gk) return;
  const b = L.bola;
  if (gk.mergulho) {
    gk.mergulho.t -= dt;
    if (gk.mergulho.t <= 0) irPara(gk, gk.mergulho.x, gk.y, 5 + (gk.nivel - 60) * 0.03);
    return;
  }
  if (b.tipo === 'chute' && b.vy < 0) {
    // Reage depois de um instante e vai para onde a bola cruza a linha dele.
    gk.reage = (gk.reage ?? (0.24 - (gk.nivel - 60) * 0.002)) - dt;
    if (gk.reage > 0) return;
    const t = (b.y - gk.y) / -b.vy;
    const lado = b.curva ? norm(-b.vy, b.vx) : { x: 0 };
    const xChega = b.x + b.vx * t + (lado.x || 0) * 0.5 * b.curva * t * t;
    irPara(gk, limitar(xChega, CAMPO.trave[0] - 1.2, CAMPO.trave[1] + 1.2), gk.y, 3.8 + (gk.nivel - 60) * 0.035);
    return;
  }
  // Fica na linha entre a bola e o meio do gol, saindo mais quando a bola chega perto.
  const dGol = Math.hypot(b.x - CENTRO_GOL, b.y);
  const sai = parado(L) ? (L.cenario === 'penalti' ? 0.3 : gk.y) : limitar(dGol * 0.12, 0.8, 3.2);
  const dir = norm(b.x - CENTRO_GOL, b.y);
  const tx = limitar(CENTRO_GOL + dir.x * sai, CAMPO.trave[0] + 0.4, CAMPO.trave[1] - 0.4);
  if (L.cenario === 'falta') { gk.vx *= 0.8; gk.vy *= 0.8; return; }
  irPara(gk, tx, Math.max(0.3, dir.y * sai), 4.5);
}

function moverBola(L, dt, acabou) {
  const b = L.bola;
  const d = dono(L);
  if (d && !acabou) {
    const g = norm(d.vx, d.vy - 0.01);
    b.x = d.x + g.x * 0.75; b.y = d.y + g.y * 0.75;
    return;
  }
  // Atrito e curva.
  const v = Math.hypot(b.vx, b.vy);
  if (v > 0) {
    if (b.curva) {
      const px = -b.vy / v; const py = b.vx / v;
      b.vx += px * b.curva * dt; b.vy += py * b.curva * dt;
    }
    const atrito = b.tipo === 'chute' ? 1.2 : 3.6;
    const nv = Math.max(0, v - atrito * dt);
    b.vx *= nv / v; b.vy *= nv / v;
  }
  const antesY = b.y;
  b.x += b.vx * dt; b.y += b.vy * dt;
  if (acabou) return;

  // Cruzou a linha do gol?
  if (antesY > 0 && b.y <= 0) {
    const dentro = b.x > CAMPO.trave[0] + 0.11 && b.x < CAMPO.trave[1] - 0.11;
    if (b.tipo === 'chute' && dentro && !b.alto) {
      const nosso = porId(L, b.de)?.lado === 'nos';
      if (!nosso) { terminar(L, 'golSofrido', 'Gol deles.'); return; }
      const distancia = Math.hypot(b.origem.x - CENTRO_GOL, b.origem.y);
      const golaco = distancia > 20 || Math.abs(b.curva) > 6 || L.cenario === 'falta';
      if (b.de === 'eu') terminar(L, 'gol', 'GOL!', golaco);
      else terminar(L, L.assistEu ? 'assist' : 'golCompanheiro', 'GOL!', golaco);
      return;
    }
    const naTrave = Math.abs(b.x - CAMPO.trave[0]) < 0.3 || Math.abs(b.x - CAMPO.trave[1]) < 0.3;
    if (b.tipo === 'chute') {
      const nosso = porId(L, b.de)?.lado === 'nos';
      if (!nosso) { terminar(L, 'foraDeles', b.alto && dentro ? 'O chute deles vai por cima.' : naTrave ? 'O chute deles bate na trave!' : 'O chute deles vai pra fora.'); return; }
      terminar(L, 'fora', b.alto && dentro ? 'Por cima do travessão!' : naTrave ? 'Na trave!' : 'Pra fora, por pouco.');
      return;
    }
    terminar(L, L.cenario === 'defesa' ? 'segurou' : 'perdeu', 'A bola sai pela linha de fundo.');
    return;
  }
  if (b.x < 0 || b.x > 68 || b.y > 62) {
    if (L.cenario === 'defesa') terminar(L, 'segurou', 'A bola sai.');
    else terminar(L, 'perdeu', 'A bola sai pela lateral.');
    return;
  }

  // Goleiro defende?
  const gk = L.gk;
  if (gk && b.tipo === 'chute' && porId(L, b.de)?.lado !== gk.lado) {
    const alcance = 0.82 + (gk.nivel - 60) * 0.01 + (L.cenario === 'penalti' ? 0.17 : 0);
    if (Math.hypot(b.x - gk.x, b.y - gk.y) < alcance && !b.alto) {
      const forte = Math.hypot(b.vx, b.vy);
      // Bola muito forte no canto às vezes passa mesmo encostando.
      if (L.rng() < limitar(0.92 - (forte - 26) * 0.02, 0.6, 0.97)) {
        gk.vx = 0; gk.vy = 0; b.vx *= -0.25; b.vy *= -0.35;
        if (gk.lado === 'nos') terminar(L, 'salvo', 'O nosso goleiro defende!');
        else terminar(L, 'defesa', 'O goleiro defende!');
        return;
      }
    }
  }

  // Barreira e corpo dos jogadores.
  for (const j of L.jog) {
    if (j === gk || b.bloqueios.has(j.id) || j.caido > 0) continue;
    const dd = Math.hypot(b.x - j.x, b.y - j.y);
    if (b.tipo === 'chute') {
      if (j.papel === 'barreira') {
        if (dd < 0.75 && !b.levantou) { b.vx *= -0.3; b.vy *= -0.3; terminar(L, 'barreira', 'Na barreira.'); return; }
        continue;
      }
      if (j.lado !== porId(L, b.de)?.lado && dd < R_JOGADOR + 0.15) {
        b.bloqueios.add(j.id);
        const viajou = Math.hypot(b.x - b.origem.x, b.y - b.origem.y);
        if (L.rng() < (viajou < 6 ? 0.75 : 0.45)) {
          b.vx *= -0.3; b.vy *= -0.3;
          if (j.id === 'eu') terminar(L, 'corte', 'Você se joga na frente e bloqueia o chute!');
          else if (j.lado === 'eles') terminar(L, 'bloqueado', 'O zagueiro se joga e bloqueia.');
          else terminar(L, 'segurou', 'A nossa zaga bloqueia.');
          return;
        }
      }
      continue;
    }
    // Passe ou bola solta: o primeiro que chegar domina (zagueiro pode cortar).
    if (dd < R_DOMINIO) {
      // Quem está colado em quem passou não alcança a bola que já saiu.
      if (b.origem && Math.hypot(b.x - b.origem.x, b.y - b.origem.y) < 1.8) continue;
      if (j.lado === 'eles' && L.cenario === 'ataque') {
        b.bloqueios.add(j.id);
        const lento = Math.hypot(b.vx, b.vy) < 9;
        if (L.rng() < (lento ? 0.8 : 0.35)) { terminar(L, 'perdeu', 'Passe interceptado.'); return; }
      } else if (j.lado === 'nos' && L.cenario === 'defesa') {
        b.bloqueios.add(j.id);
        if (L.rng() < 0.8) { terminar(L, 'corte', j.id === 'eu' ? 'Você lê o passe e corta!' : 'O passe é cortado pela nossa zaga.'); return; }
      } else if (j.papel !== 'gol') {
        darBola(L, j.id);
        return;
      }
    }
  }
  // Bola parou sem dono.
  if (b.tipo && Math.hypot(b.vx, b.vy) < 0.4) {
    if (L.cenario === 'defesa') terminar(L, 'segurou', 'A bola fica pra nossa zaga.');
    else terminar(L, b.tipo === 'chute' ? 'fora' : 'perdeu', b.tipo === 'chute' ? 'O chute sai fraco.' : 'A bola morre no campo.');
  }
}

// ---------- robô para os testes: joga razoavelmente, sem ser perfeito ----------
export function roboJoga(L, rng = Math.random) {
  if (L.fim) return;
  L.roboT = (L.roboT ?? 0) - 1 / 60;
  if (L.roboT > 0) return;
  L.roboT = 0.2;
  if (L.cenario === 'defesa') {
    const d = dono(L);
    if (!d) return;
    const eu = porId(L, 'eu');
    if (dist(eu, d) < 1.8 && rng() < 0.5) tocar(L, d.x, d.y);
    else mirarCorrida(L, d.x + (CENTRO_GOL - d.x) * 0.15, d.y - 1.2);
    return;
  }
  const d = controlado(L);
  if (!d) return;
  const canto = CAMPO.trave[d.x < CENTRO_GOL ? 1 : 0] + (d.x < CENTRO_GOL ? -0.8 : 0.8) + gauss(rng) * 0.35;
  if (parado(L)) {
    if (L.t < 0.6) return;
    const forca = L.cenario === 'falta' ? 0.62 + rng() * 0.2 : 0.6 + rng() * 0.3;
    const fora = L.cenario === 'falta' ? (d.x < CENTRO_GOL ? 1.6 : -1.6) : 0;
    chutar(L, canto + fora - L.bola.x, -L.bola.y, forca, L.cenario === 'falta' ? (d.x < CENTRO_GOL ? -0.5 : 0.5) : 0);
    return;
  }
  const distGol = Math.hypot(d.x - CENTRO_GOL, d.y);
  const pressionado = L.jog.some((j) => j.lado === 'eles' && j.papel === 'zag' && dist(j, d) < 2);
  if ((distGol < 15 && (rng() < 0.5 || pressionado)) || (L.t > 4 && distGol < 24)) { chutar(L, canto - L.bola.x, -L.bola.y, 0.6 + rng() * 0.3, 0); return; }
  if (pressionado && rng() < 0.6) {
    const livre = L.jog.filter((j) => j.lado === 'nos' && j !== d && j.papel !== 'gol')
      .map((j) => ({ j, folga: Math.min(...L.jog.filter((z) => z.lado === 'eles' && z.papel !== 'gol').map((z) => distSegmento(z, d, j))) }))
      .sort((a, b) => b.folga - a.folga)[0];
    if (livre && livre.folga > 2) { tocar(L, livre.j.x, livre.j.y); return; }
  }
  // Foge do marcador que vem de frente, na diagonal.
  const z = L.jog.filter((j) => j.lado === 'eles' && j.papel === 'zag').sort((a, b) => dist(a, d) - dist(b, d))[0];
  if (z && dist(z, d) < 3 && z.y < d.y) tocar(L, limitar(d.x + (d.x >= z.x ? 5 : -5), 3, 65), d.y - 3);
}

export const RESULTADOS_BONS = new Set(['gol', 'assist', 'golCompanheiro', 'corte', 'segurou', 'foraDeles']);
