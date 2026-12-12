// Grava um Reel (1080x1920, 30 quadros por segundo) a partir de conteudo/reels/<nome>/reel.html.
// A página expõe window.cena(t) e window.DURACAO; o gravador tira um quadro por vez e manda pro ffmpeg.
// Uso: node conteudo/reels/gravar.mjs <nome> [--previa]   (precisa do site servido em 127.0.0.1:8765,
// do Google Chrome e do ffmpeg). --previa só gera uma folha com 12 quadros para conferir.
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire('/usr/lib/node_modules/@playwright/cli/node_modules/');
const { chromium } = require('playwright-core');

const [nome, opcao] = process.argv.slice(2);
if (!nome) throw new Error('Uso: node conteudo/reels/gravar.mjs <nome> [--previa]');
const pasta = new URL(`./${nome}/`, import.meta.url).pathname;
const FPS = 30;
const base = process.env.REEL_BASE ?? 'http://127.0.0.1:8765';

const navegador = await chromium.launch({ executablePath: '/usr/bin/google-chrome-stable' });
const pagina = await navegador.newPage({ viewport: { width: 1080, height: 1920 } });
const erros = [];
pagina.on('pageerror', (e) => erros.push(e.message));
await pagina.goto(`${base}/conteudo/reels/${nome}/reel.html`);
await pagina.waitForFunction(() => window.pronto === true);
await pagina.evaluate(() => document.fonts.ready);
const { duracao, capa } = await pagina.evaluate(() => ({ duracao: window.DURACAO, capa: window.CAPA }));

const quadro = async (t, tipo = 'jpeg') => {
  await pagina.evaluate((x) => window.cena(x), t);
  return pagina.screenshot(tipo === 'jpeg' ? { type: 'jpeg', quality: 92 } : { type: 'png' });
};

if (opcao === '--previa') {
  const arquivos = [];
  for (let i = 0; i < 12; i += 1) {
    const t = (duracao * (i + 0.5)) / 12;
    const f = join(pasta, `previa-${i}.png`);
    await pagina.evaluate((x) => window.cena(x), t);
    await pagina.screenshot({ path: f });
    arquivos.push(f);
  }
  execFileSync('magick', ['montage', ...arquivos, '-tile', '6x2', '-geometry', '360x640+6+6', '-background', '#222', join(pasta, 'previa.png')]);
  execFileSync('rm', arquivos);
  console.log(`prévia em ${join(pasta, 'previa.png')}`);
} else {
  const saida = join(pasta, `reel-${nome}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', saida], { stdio: ['pipe', 'inherit', 'inherit'] });
  const total = Math.round(duracao * FPS);
  for (let i = 0; i < total; i += 1) {
    const img = await quadro(i / FPS);
    if (!ff.stdin.write(img)) await new Promise((ok) => { ff.stdin.once('drain', ok); });
  }
  ff.stdin.end();
  await new Promise((ok, falha) => { ff.on('close', (c) => (c === 0 ? ok() : falha(new Error(`ffmpeg saiu com ${c}`)))); });
  await pagina.evaluate((x) => window.cena(x), capa ?? 1);
  await pagina.screenshot({ path: join(pasta, `capa-${nome}.png`) });
  console.log(`${total} quadros em ${saida}`);
}
if (erros.length) console.log('erros na página:', erros);
await navegador.close();
