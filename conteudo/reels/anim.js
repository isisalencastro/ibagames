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
