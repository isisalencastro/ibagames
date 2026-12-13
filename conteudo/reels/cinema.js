// Acabamento de cinema para os Reels: câmera que respira, luz quente, cor de filme (laranja nas luzes,
// azul-petróleo nas sombras), vinheta, granulado e poeira na luz. Tudo é função de t: o gravador tira
// o mesmo quadro sempre que pedir o mesmo instante.
//
// Uso, dentro do <script type="module"> do reel, antes de window.cena(0):
//   import { cinema } from '../cinema.js';
//   cinema({ luz: [50, 30] });   // posição da luz em % da tela
import { tranco } from './anim.js';

// batidas: [[t, força], ...], os momentos fortes (um "Truco!", um gol): a câmera dá um tranco curto e assenta.
export function cinema({ luz = [50, 28], forca = 1, empurrao = 0.035, batidas = [] } = {}) {
  const corpo = document.body;
  const camera = document.createElement('div');
  camera.className = 'cin-camera';
  while (corpo.firstChild) camera.append(corpo.firstChild);
  corpo.append(camera);

  const estilo = document.createElement('style');
  estilo.textContent = `
    .cin-camera { position: absolute; inset: 0; transform-origin: ${luz[0]}% ${luz[1] + 20}%; }
    .cin { position: absolute; inset: 0; pointer-events: none; }
    .cin-luz { mix-blend-mode: screen; }
    .cin-tom { mix-blend-mode: soft-light; background: linear-gradient(180deg, rgba(255,170,80,.55), rgba(255,140,60,.2) 45%, rgba(20,70,90,.55)); }
    .cin-vinheta { background: radial-gradient(ellipse 75% 62% at 50% 45%, rgba(0,0,0,0) 55%, rgba(12,6,2,.62) 100%); }
    .cin-grao { opacity: .09; mix-blend-mode: overlay; background-size: 360px 360px;
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='360' height='360'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E"); }
    .cin-po { position: absolute; border-radius: 50%; background: radial-gradient(circle, rgba(255,226,170,.9), rgba(255,226,170,0) 70%); filter: blur(2px); }
  `;
  document.head.append(estilo);
  const camada = (cls) => { const d = document.createElement('div'); d.className = `cin ${cls}`; corpo.append(d); return d; };
  const luzEl = camada('cin-luz');
  camada('cin-tom');
  const poeira = camada('cin-poeira');
  camada('cin-vinheta');
  const grao = camada('cin-grao');

  // Poeira: partículas que sobem devagar dentro do facho de luz.
  const PO = Array.from({ length: 22 }, (_, i) => {
    const d = document.createElement('div');
    d.className = 'cin-po';
    const r = 6 + ((i * 37) % 14);
    d.style.width = `${r}px`; d.style.height = `${r}px`;
    poeira.append(d);
    return { d, x: (i * 53) % 100, fase: (i * 0.61) % 1, vel: 0.02 + ((i * 17) % 10) / 400, larg: 10 + (i % 5) * 4 };
  });

  const original = window.cena;
  window.cena = (t) => {
    original(t);
    // Câmera: empurra devagar e balança de leve, como steadicam.
    const s = 1 + empurrao * (0.5 + 0.5 * Math.sin(t * 0.33 - 1.2)) + 0.012;
    const dx = Math.sin(t * 0.47) * 6;
    const dy = Math.cos(t * 0.39) * 5;
    const k = batidas.reduce((acc, [t0, f]) => { const b = tranco(t, t0, f); return { s: acc.s + b.s, x: acc.x + b.x, y: acc.y + b.y }; }, { s: 0, x: 0, y: 0 });
    camera.style.transform = `translate(${dx + k.x}px, ${dy + k.y}px) scale(${s + k.s})`;
    // Lampião que tremula um pouco.
    const tremor = 0.92 + 0.05 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 13.1);
    luzEl.style.background = `radial-gradient(ellipse 70% 45% at ${luz[0]}% ${luz[1]}%, rgba(255,196,120,${0.42 * forca * tremor}), rgba(255,170,90,${0.12 * forca}) 45%, rgba(0,0,0,0) 75%)`;
    for (const p of PO) {
      const k = (p.fase + t * p.vel) % 1;
      const x = luz[0] + (p.x - 50) * 0.6 + Math.sin(t * 0.8 + p.x) * 2;
      const y = luz[1] + 40 - k * 70;
      p.d.style.left = `${x}%`; p.d.style.top = `${y}%`;
      p.d.style.opacity = String(Math.sin(k * Math.PI) * 0.55);
    }
    // Granulado muda a cada quadro (30 por segundo).
    const q = Math.floor(t * 30);
    grao.style.backgroundPosition = `${(q * 97) % 360}px ${(q * 53) % 360}px`;
  };
}
