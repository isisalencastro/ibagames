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
const num = (t, x, y, s, cor = T) => `<text x="${x}" y="${y}" font-family="Archivo, Arial, sans-serif" font-weight="800" font-size="${s}" text-anchor="middle" fill="${cor}">${t}</text>`;

// ---------- cenas, todas em 800x450 ----------
const tabuas = Array.from({ length: 16 }, (_, i) => `<path d="M${i * 54} 0V300" stroke="#4a2c1e" stroke-width="3"/>`).join('');
const leque = [[{ n: 7, k: 'o' }, 500, -14], [{ n: 1, k: 'e' }, 570, 0], [{ n: 3, k: 'c' }, 640, 14]]
  .map(([c, x, g]) => por(svgCarta(c, false), x, 208 + Math.abs(g) * 0.9, 118, 182, g)).join('');
const truco = `<rect width="800" height="450" fill="#6b4230"/>${tabuas}${por(svgJanela, 46, 44, 168, 149)}
  ${por(svgAdversario('bento', 'feliz'), 170, 14, 300, 372)}
  <path d="M0 318H800V450H0Z" fill="#b9763f"/><path d="M0 318H800V336H0Z" fill="#de9c5c"/><path d="M0 318H800" ${linha}/>
  ${por(svgCuia, 76, 262, 92, 122)}${leque}`;

const regioes = ['00112', '30142', '33442', '35542', '55544'];
const tons = ['#dfe9fb', '#ffecd0', '#d8f2e2', '#ece5fd', '#fde4f0', '#bcd4f7'];
const pecas = [[0, 1], [1, 3], [2, 0], [3, 2], [4, 4]];
const tabuleiro = `<g transform="translate(404 52) rotate(4 165 165)"><rect x="-12" y="-12" width="354" height="354" rx="22" fill="#fff" ${linha}/>${regioes.map((l, y) => [...l].map((r, x) => `<rect x="${x * 66}" y="${y * 66}" width="66" height="66" fill="${tons[r]}" stroke="#fff" stroke-width="3"/>`).join('')).join('')}${pecas.map(([l, c]) => `<circle cx="${c * 66 + 33}" cy="${l * 66 + 33}" r="21" fill="#ffbd59" ${traco(5)}/>`).join('')}</g>`;
const polvo = `<g transform="translate(56 92) scale(.64)"><g fill="none" stroke="#fff" stroke-width="44"><path d="M152 172V127A105 105 0 0 1 362 127V265A65 65 0 0 0 492 265 65 65 0 0 0 410 202"/><path d="M146 281A64 64 0 1 1 112 202L229 262"/><path d="M301 311A64 64 0 1 1 223 304L318 245"/></g><circle cx="223" cy="132" r="21" fill="#fff"/><circle cx="291" cy="132" r="21" fill="#fff"/><path d="M431 92Q436 123 467 128 436 133 431 165 426 133 395 128 426 123 431 92Z" fill="#ffbd59"/></g>`;
const no = `<rect width="800" height="450" fill="#185cb6"/><path d="M0 372Q200 330 400 372T800 360V450H0Z" fill="#124c97"/>${polvo}${tabuleiro}`;

const teclas = ['7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+'].map((t, i) => {
  const x = 300 + (i % 4) * 54;
  const y = 214 + Math.floor(i / 4) * 54;
  const sinal = i % 4 === 3;
  return `<rect x="${x}" y="${y}" width="44" height="44" rx="11" fill="${sinal ? '#ffbd59' : '#fff'}" ${traco(4)}/>${num(t, x + 22, y + 31, 25)}`;
}).join('');
const ficha = (t, x, y, g, cor) => `<g transform="rotate(${g} ${x} ${y})"><rect x="${x - 46}" y="${y - 46}" width="92" height="92" rx="20" fill="${cor}" ${linha}/>${num(t, x, y + 20, 56)}</g>`;
const conta = `<rect width="800" height="450" fill="#6a4fb3"/><path d="M0 392Q220 350 430 390T800 372V450H0Z" fill="#543c96"/>
  <path d="M322 404 300 438M478 404 500 438" ${traco(12)}/><path d="M276 240Q214 250 206 194M524 240Q590 244 596 186" fill="none" ${traco(12)}/>
  <rect x="276" y="34" width="248" height="376" rx="32" fill="#8fc6f2" ${linha}/><rect x="300" y="60" width="200" height="132" rx="18" fill="#eaf6d8" ${traco(5)}/>
  <ellipse cx="364" cy="112" rx="10" ry="13" fill="${T}"/><ellipse cx="436" cy="112" rx="10" ry="13" fill="${T}"/><circle cx="368" cy="107" r="4" fill="#fff"/><circle cx="440" cy="107" r="4" fill="#fff"/><path d="M372 142Q400 176 428 142 400 152 372 142Z" fill="#fff" ${traco(5)}/>
  ${teclas}${ficha('6', 118, 120, -12, '#ffecd0')}${ficha('×', 92, 284, 9, '#ffbd59')}${ficha('7', 672, 116, 10, '#ffecd0')}${ficha('42', 704, 280, -8, '#d8f2e2')}`;

const blocos = [[0, 0, 2, 3, 6, '#ffecd0'], [2, 0, 4, 1, 4, '#dfe9fb'], [2, 1, 2, 2, 4, '#fde4f0'], [4, 1, 2, 2, 4, '#d8f2e2'], [0, 3, 3, 1, 3, '#ece5fd'], [3, 3, 3, 1, 3, '#ffbd59']]
  .map(([x, y, w, h, n, cor]) => `<rect x="${x * 74 + 5}" y="${y * 74 + 5}" width="${w * 74 - 10}" height="${h * 74 - 10}" rx="14" fill="${cor}" ${traco(5)}/>${num(n, (x + w / 2) * 74, (y + h / 2) * 74 + 16, 44)}`).join('');
const lapis = `<g transform="translate(640 250) rotate(38)"><path d="M-26-190H26V70L0 128-26 70Z" fill="#ffbd59" ${linha}/><path d="M-26 70H26L0 128Z" fill="#f0c6a2" ${linha}/><path d="M-9 108 0 128 9 108Z" fill="${T}"/><path d="M-26-190H26V-146H-26Z" fill="#f09a7a" ${linha}/><path d="M-26-146H26V-126H-26Z" fill="#c9ccd8" ${traco(5)}/><ellipse cx="-9" cy="-22" rx="5" ry="7" fill="${T}"/><ellipse cx="11" cy="-22" rx="5" ry="7" fill="${T}"/><path d="M-8-4Q1 8 11-4" fill="none" ${traco(4)}/></g>`;
const retangulo = `<rect width="800" height="450" fill="#2f7d5b"/><path d="M0 384Q240 344 460 384T800 366V450H0Z" fill="#256549"/>
  <g transform="translate(96 72) rotate(-3 222 148)"><rect x="-14" y="-14" width="472" height="324" rx="24" fill="#fff" ${linha}/>${blocos}</g>${lapis}`;

const CENAS = {
  truco: { nome: 'Truco gaúcho', frase: 'Contra a máquina, com envido e flor', cena: truco, cor: '#4a2c1e' },
  'no-do-dia': { nome: 'O Nó do dia', frase: 'Oito peças, nenhuma encostando', cena: no, cor: '#124c97' },
  'conta-do-dia': { nome: 'A Conta do dia', frase: 'Chegue no número com uma conta sua', cena: conta, cor: '#543c96' },
  'retangulo-do-dia': { nome: 'O Retângulo do dia', frase: 'Divida a grade em retângulos', cena: retangulo, cor: '#256549' },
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
const quatro = Object.values(CENAS).map(({ cena }) => `<svg viewBox="0 0 800 450">${cena}</svg>`).join('');
png('assets/social-card.png', {
  css: `${cssRodape}body{display:grid;grid-template-rows:480px 150px}.g{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:6px;background:${T};min-height:0}.g svg{width:100%;height:100%;object-fit:cover}.f{display:flex;align-items:center;justify-content:space-between;padding:0 48px;border-top:6px solid ${T};font-size:44px;font-weight:800}`,
  html: `<div class="g">${quatro.replaceAll('<svg viewBox="0 0 800 450">', '<svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice">')}</div><div class="f"><span>Jogos rápidos, direto no navegador</span>${rodape}</div>`,
}, '#185cb6');
console.log('capas geradas');
