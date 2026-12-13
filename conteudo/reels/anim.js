// Ajudantes dos Reels: tudo é função do tempo t, em segundos, para o gravador tirar quadro a quadro.
export const limitar = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const prog = (t, a, b) => limitar((t - a) / (b - a));
export const suave = (x) => 1 - (1 - x) ** 3;
export const mola = (x) => { const c = 1.70158; return x <= 0 ? 0 : 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const $ = (sel, raiz = document) => raiz.querySelector(sel);
export const $$ = (sel, raiz = document) => [...raiz.querySelectorAll(sel)];

// Cena que entra em a e sai em b: devolve 0..1 de entrada e de saída.
export function janela(t, a, b, ent = 0.45, sai = 0.35) {
  return { e: suave(prog(t, a, a + ent)), s: prog(t, b - sai, b), ativa: t >= a && t < b };
}

// Aplica entrada (sobe e aparece) e saída (sobe e some) num elemento.
export function mostrarCena(el, j, dist = 70) {
  el.style.visibility = j.ativa ? 'visible' : 'hidden';
  el.style.opacity = String(Math.min(j.e, 1 - j.s));
  el.style.transform = `translateY(${(1 - j.e) * dist - j.s * dist * 0.6}px)`;
}

// Elemento que aparece em t0 com um pulo (escala com mola).
export function pular(el, t, t0, dur = 0.45, de = 0.4) {
  const p = prog(t, t0, t0 + dur);
  el.style.opacity = String(limitar(p * 3));
  el.style.transform = `scale(${de + (1 - de) * mola(p)})`;
}

export function entrarDeBaixo(el, t, t0, dur = 0.5, dist = 80) {
  const p = suave(prog(t, t0, t0 + dur));
  el.style.opacity = String(p);
  el.style.transform = `translateY(${(1 - p) * dist}px)`;
}

export const contar = (t, t0, t1, de, ate) => Math.round(de + (ate - de) * suave(prog(t, t0, t1)));

// ---------- motion de animação (12/12/2026): para o vídeo nunca parecer slide ----------
// Regras: nada aparece com fade parado; tudo entra com movimento e assenta com mola; a troca de cena é um chicote de
// câmera com desfoque de movimento; personagem em cena nunca fica congelado (respira, pisca, mexe a cabeça ao falar).

// Mola amortecida: passa do ponto e assenta (0 -> 1), como coisa com peso.
export const molaViva = (x, rigidez = 11, amort = 5.5) => (x <= 0 ? 0 : x >= 1.6 ? 1 : 1 - Math.exp(-amort * x) * Math.cos(rigidez * x));
// Entra devagar e sai rápido, para o começo do chicote; e o contrário para a chegada.
export const acelera = (x) => x * x * x;
export const freia = (x) => 1 - (1 - x) ** 4;
// Ruído suave e repetível (para tremores e oscilações que não parecem senoide).
export const ruido = (t, s = 1) => Math.sin(t * 1.7 + s) * 0.5 + Math.sin(t * 2.9 + s * 2.1) * 0.3 + Math.sin(t * 5.3 + s * 3.7) * 0.2;

// Desfoque de movimento só na horizontal: um filtro SVG por elemento, ajustado a cada quadro.
let nFiltro = 0;
export function desfoqueX(el, quanto, eixo = 'x') {
  if (!el._desfoque) {
    nFiltro += 1;
    const id = `desfoque-${nFiltro}`;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.innerHTML = `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0 0"/></filter>`;
    document.body.append(svg);
    el._desfoque = { id, blur: svg.querySelector('feGaussianBlur') };
  }
  const q = Math.round(quanto * 10) / 10;
  if (q < 0.6) { el.style.filter = ''; return; }
  el._desfoque.blur.setAttribute('stdDeviation', eixo === 'x' ? `${q} 0` : `0 ${q}`);
  el.style.filter = `url(#${el._desfoque.id})`;
}

// Troca de cena em chicote: a cena sai acelerando para um lado e a próxima chega freando do outro, com desfoque de
// movimento proporcional à velocidade. dir 1: a câmera vira para a direita (a cena anda para a esquerda).
// eixo 'y': a câmera sobe (dir 1) ou desce, para fundos com listras deitadas (o gramado).
export function chicote(el, t, a, b, { ent = 0.42, sai = 0.3, dir = 1, eixo = 'x', largura = eixo === 'x' ? 1080 : 1920, primeira = false, ultima = false } = {}) {
  const ativa = t >= a && t < b;
  el.style.visibility = ativa ? 'visible' : 'hidden';
  if (!ativa) { desfoqueX(el, 0, eixo); return; }
  const pe = primeira ? 1 : prog(t, a, a + ent);
  const ps = ultima ? 0 : prog(t, b - sai, b);
  const x = (1 - freia(pe)) * largura * dir - acelera(ps) * largura * dir;
  // Velocidade aproximada (derivada numérica), em pixels por quadro de 30 fps.
  const dt = 1 / 30;
  const x2 = (1 - freia(primeira ? 1 : prog(t + dt, a, a + ent))) * largura * dir - acelera(ultima ? 0 : prog(t + dt, b - sai, b)) * largura * dir;
  el.style.opacity = '1';
  el.style.transform = eixo === 'x' ? `translateX(${x}px) skewX(${limitar((x2 - x) * -0.04, -8, 8)}deg)` : `translateY(${x}px) scaleY(${1 + Math.min(0.08, Math.abs(x2 - x) * 0.0006)})`;
  desfoqueX(el, Math.min(38, Math.abs(x2 - x) * 0.35), eixo);
}

// Letreiro: o título entra palavra por palavra, cada uma subindo de trás de uma linha invisível, girando e assentando
// com mola; sai em cascata para cima. Aceita <b>, <em> e <br> no texto.
export function letreiro(el, t, t0, t1 = Infinity, { passo = 0.07, dur = 0.55 } = {}) {
  if (!el._palavras) {
    const partes = [];
    const embrulhar = (no) => {
      for (const filho of [...no.childNodes]) {
        if (filho.nodeType === 3) {
          const frag = document.createDocumentFragment();
          for (const pedaco of filho.textContent.split(/(\s+)/)) {
            if (!pedaco) continue;
            if (/^\s+$/.test(pedaco)) { frag.append(pedaco); continue; }
            const caixa = document.createElement('span');
            caixa.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:top;padding:0 0.04em 0.12em;margin:0 -0.04em -0.12em';
            const pal = document.createElement('span');
            pal.style.cssText = 'display:inline-block;transform-origin:0 100%';
            pal.textContent = pedaco;
            caixa.append(pal);
            frag.append(caixa);
            partes.push(pal);
          }
          filho.replaceWith(frag);
        } else if (filho.nodeType === 1 && filho.tagName !== 'BR') embrulhar(filho);
      }
    };
    embrulhar(el);
    el._palavras = partes;
    el.style.opacity = '1';
  }
  el._palavras.forEach((pal, i) => {
    const pe = (t - t0 - i * passo) / dur;
    const ps = prog(t, t1 - 0.3 + i * 0.03, t1 + i * 0.03);
    const m = molaViva(pe);
    const y = (1 - m) * 115 - acelera(ps) * 120;
    pal.style.transform = `translateY(${y}%) rotate(${(1 - m) * 9}deg)`;
  });
}

// Vida de personagem: respira (o corpo estica e encolhe um pouco), balança, pisca e, se estiver falando, mexe a cabeça.
// el: a caixa com o SVG dentro (o movimento vai no SVG, então a caixa pode ter o próprio transform).
// fala: 0..1, quanto está falando agora.
export function vida(el, t, { semente = 0, fala = 0 } = {}) {
  const svg = el.querySelector('svg');
  if (!svg) return;
  const resp = Math.sin(t * 2.2 + semente);
  const bob = fala * Math.abs(Math.sin(t * 9 + semente)) * -10;
  const gira = ruido(t * 0.6, semente) * 1.6 + fala * Math.sin(t * 6 + semente) * 2.2;
  svg.style.transformOrigin = '50% 100%';
  svg.style.transform = `translateY(${bob + resp * 2}px) rotate(${gira}deg) scale(${1 - resp * 0.006}, ${1 + resp * 0.012})`;
  // Piscada: a cada ~2,6 a 3,8 s, fecha e abre em 0,14 s.
  const ciclo = 2.6 + ((semente * 7) % 1.2);
  const fase = ((t + semente * 1.3) % ciclo) / 0.14;
  const fecha = fase < 1 ? Math.sin(fase * Math.PI) : 0;
  for (const o of el.querySelectorAll('.olhos')) {
    o.style.transformBox = 'fill-box';
    o.style.transformOrigin = 'center';
    o.style.transform = `scaleY(${1 - fecha * 0.92})`;
  }
}

// Tranco de câmera: devolve escala e deslocamento extras para uma batida em t0 (zoom rápido que assenta, com tremor).
export function tranco(t, t0, forca = 1) {
  const p = (t - t0) / 0.5;
  if (p < 0 || p > 1.6) return { s: 0, x: 0, y: 0 };
  const env = Math.exp(-4.5 * p);
  return { s: 0.05 * forca * env * Math.cos(p * 3), x: ruido(t * 40, 1) * 14 * forca * env, y: ruido(t * 40, 5) * 10 * forca * env };
}

// Fundo que corre junto nos chicotes: devolve o deslocamento acumulado (px) para os cortes [t, dir] até t.
export function panoDeFundo(t, cortes, { largura = 1080, antes = 0.3, depois = 0.42 } = {}) {
  let x = 0;
  for (const [tc, dir = 1] of cortes) {
    const p = prog(t, tc - antes, tc + depois);
    // Acelera até o corte e freia depois: a mesma curva do chicote.
    const c = p < antes / (antes + depois) ? acelera(p / (antes / (antes + depois))) * 0.5 : 0.5 + freia((p - antes / (antes + depois)) / (depois / (antes + depois))) * 0.5;
    x += c * largura * dir;
  }
  return x;
}
