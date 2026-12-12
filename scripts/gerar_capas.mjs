// Gera a arte dos cartões (assets/img/arte-*.svg, sem texto) e as capas de compartilhamento
// (assets/img/capa-*.png e assets/social-card.png, 1200x630, com o nome do jogo).
// Uso: node scripts/gerar_capas.mjs   (precisa do Google Chrome instalado para os PNG)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { svgAdversario, svgCarta, svgJanela, svgCuia } from '../js/truco/arte.js';

const raiz = new URL('..', import.meta.url).pathname;
const T = '#1d1b2c';
const traco = (w) => `stroke="${T}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const linha = traco(6);
// Encaixa um SVG pronto dentro de outro, na posição e no tamanho pedidos.
const por = (svg, x, y, w, h, giro = 0) => `<g transform="rotate(${giro} ${x + w / 2} ${y + h / 2})">${svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `)}</g>`;

// ---------- cenas, todas em 800x450 ----------
const tabuas = Array.from({ length: 16 }, (_, i) => `<path d="M${i * 54} 0V300" stroke="#4a2c1e" stroke-width="3"/>`).join('');
const leque = [[{ n: 7, k: 'o' }, 500, -14], [{ n: 1, k: 'e' }, 570, 0], [{ n: 3, k: 'c' }, 640, 14]]
  .map(([c, x, g]) => por(svgCarta(c, false), x, 208 + Math.abs(g) * 0.9, 118, 182, g)).join('');
const truco = `<rect width="800" height="450" fill="#6b4230"/>${tabuas}${por(svgJanela, 46, 44, 168, 149)}
  ${por(svgAdversario('bento', 'feliz'), 170, 14, 300, 372)}
  <path d="M0 318H800V450H0Z" fill="#b9763f"/><path d="M0 318H800V336H0Z" fill="#de9c5c"/><path d="M0 318H800" ${linha}/>
  ${por(svgCuia, 76, 262, 92, 122)}${leque}`;

// Camisa 10: gramado listrado, a área, a camisa 10, a bola e o cartão de atributos.
const faixas = Array.from({ length: 8 }, (_, i) => `<rect x="${i * 100}" width="100" height="450" fill="${i % 2 ? '#186a3b' : '#145a32'}"/>`).join('');
const giz = 'fill="none" stroke="#e8f5ec" stroke-opacity=".55" stroke-width="5"';
const gomos = [[0, -22], [21, -7], [13, 18], [-13, 18], [-21, -7]].map(([x, y]) => `<path d="M${x} ${y}l7 5-3 8h-8l-3-8Z" transform="translate(${x * 0.25} ${y * 0.25})" fill="${T}"/>`).join('');
const barras = [[0.78, 0.9], [0.62, 0.88], [0.7, 0.94], [0.55, 0.8]].map(([v, cap], i) => `<rect x="560" y="${172 + i * 34}" width="170" height="14" rx="7" fill="#ffffff" fill-opacity=".14"/><rect x="560" y="${172 + i * 34}" width="${170 * v}" height="14" rx="7" fill="#7ed957"/><rect x="${558 + 170 * cap}" y="${167 + i * 34}" width="4" height="24" fill="#ffffff" fill-opacity=".75"/>`).join('');
const futebol = `${faixas}<path d="M240 450V318H560V450M320 450V390H480V450" ${giz}/><path d="M340 318Q400 268 460 318" ${giz}/><path d="M0 40H800" ${giz}/>
  <g ${traco(7)}><path d="M60 124 150 78Q200 100 250 78L340 124 306 198 280 186V400H120V186L94 198Z" fill="#185cb6"/><path d="M150 78Q200 116 250 78" fill="none"/></g>
  <text x="200" y="300" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="900" font-size="118" fill="#fff" stroke="${T}" stroke-width="6" paint-order="stroke">10</text>
  <rect x="530" y="96" width="230" height="218" rx="18" fill="#0f1713" stroke="${T}" stroke-width="6"/>
  <rect x="556" y="118" width="64" height="34" rx="8" fill="#7ed957"/><rect x="632" y="126" width="96" height="18" rx="9" fill="#ffffff" fill-opacity=".25"/>${barras}
  <g transform="translate(440 330)"><circle r="40" fill="#fff" stroke="${T}" stroke-width="6"/>${gomos.replace(/translate\(([-\d.]+) ([-\d.]+)\)/g, (m, x, y) => `translate(${x} ${y})`)}<circle r="10" fill="${T}"/></g>`;

const CENAS = {
  truco: { nome: 'Truco gaúcho', frase: 'Contra a máquina, com envido e flor', cena: truco, cor: '#4a2c1e' },
  futebol: { nome: 'Camisa 10', frase: 'De promessa a craque, ou de técnico a campeão', cena: futebol, cor: '#0f3d26' },
};

const tmp = mkdtempSync(join(tmpdir(), 'capas-'));
const fonte = readFileSync(join(raiz, 'assets/fonts/archivo-latin-wght-normal.woff2')).toString('base64');
const marca = readFileSync(join(raiz, 'assets/img/marca-jogos.svg'), 'utf8');
function png(destino, miolo, cor) {
  const html = join(tmp, 'capa.html');
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:Archivo;font-weight:100 900;src:url(data:font/woff2;base64,${fonte})}
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;overflow:hidden;background:${cor};color:#fff;font-family:Archivo}${miolo.css}</style>${miolo.html}`);
  execFileSync('google-chrome-stable', ['--headless=new', `--user-data-dir=${join(tmp, 'perfil')}`, '--window-size=1200,630', '--hide-scrollbars', `--screenshot=${join(raiz, destino)}`, `file://${html}`], { stdio: 'ignore' });
}
const rodape = `<div class="marca">${marca}<b>Jogos IBA</b></div>`;
const cssRodape = '.marca{display:flex;align-items:center;gap:14px;font-size:30px}.marca svg{width:54px;height:54px}';

for (const [slug, { nome, frase, cena, cor }] of Object.entries(CENAS)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450">${cena}</svg>`;
  // Dentro de <img> o SVG é XML: atributo repetido, que o HTML perdoa, apaga a imagem inteira.
  for (const [tag] of svg.matchAll(/<[a-z][^>]*>/gi)) {
    const nomes = [...tag.matchAll(/\s([\w:-]+)=/g)].map((m) => m[1]);
    if (new Set(nomes).size !== nomes.length) throw new Error(`${slug}: atributo repetido em ${tag}`);
  }
  writeFileSync(join(raiz, `assets/img/arte-${slug}.svg`), svg.replace(/\n\s*/g, ''));
  png(`assets/img/capa-${slug}.png`, {
    css: `${cssRodape}body>svg{position:absolute;inset:0;width:1200px;height:auto;top:-80px}.faixa{position:absolute;left:0;right:0;bottom:0;height:150px;padding:0 48px;background:${cor};display:flex;align-items:center;justify-content:space-between;border-top:6px solid ${T}}h1{margin:0;font-size:56px;line-height:1;font-weight:800}p{margin:10px 0 0;font-size:27px;font-weight:500}`,
    html: `${svg}<div class="faixa"><div><h1>${nome}</h1><p>${frase}</p></div>${rodape}</div>`,
  }, cor);
}
png('assets/social-card.png', {
  css: `${cssRodape}body>svg{position:absolute;left:0;top:-80px;width:1200px;height:auto}.f{position:absolute;inset:auto 0 0;height:150px;display:flex;align-items:center;justify-content:space-between;padding:0 48px;background:#185cb6;border-top:6px solid ${T};font-size:42px;font-weight:800}`,
  html: `<svg viewBox="0 0 800 450">${truco}</svg><div class="f"><span>Truco e futebol, direto no navegador</span>${rodape}</div>`,
}, '#185cb6');
console.log('capas geradas');
