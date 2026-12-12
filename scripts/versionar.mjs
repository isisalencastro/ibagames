// Carimba ?v=<hash do conteúdo> em todo import relativo dos módulos (js/**) e em todo script, CSS e
// modulepreload das páginas. Mudou um arquivo, muda o endereço dele e o de quem o importa, em cascata.
// Com isso o navegador e o Cloudflare podem guardar JS e CSS por um ano (vercel.json) sem nunca misturar
// versão nova com módulo velho, e cada módulo tem um endereço só (nada de baixar o mesmo arquivo duas vezes).
//
//   node scripts/versionar.mjs            carimba
//   node scripts/versionar.mjs --conferir só confere (o npm test usa): falha se algum carimbo está velho
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const conferir = process.argv.includes('--conferir');
const hash = (texto) => createHash('sha1').update(texto).digest('hex').slice(0, 8);

const listar = (pasta, ext) => readdirSync(join(RAIZ, pasta), { withFileTypes: true }).flatMap((d) => {
  const p = join(pasta, d.name);
  if (d.isDirectory()) return listar(p, ext);
  return d.name.endsWith(ext) ? [p] : [];
});

// import ... from './x.js'   import './x.js'   import('./x.js')
const IMPORT = /((?:from|import)\s*\(?\s*)(['"])(\.{1,2}\/[^'"?]+\.js)(?:\?v=[\w-]*)?\2/g;

const versoes = new Map(); // caminho absoluto -> hash
const novos = new Map(); // caminho absoluto -> texto carimbado
function versaoDe(arquivo, pilha = []) {
  if (versoes.has(arquivo)) return versoes.get(arquivo);
  if (pilha.includes(arquivo)) throw new Error(`Import circular: ${[...pilha, arquivo].map((p) => relative(RAIZ, p)).join(' -> ')}`);
  let texto = readFileSync(arquivo, 'utf8');
  if (arquivo.endsWith('.js')) {
    texto = texto.replace(IMPORT, (_, antes, aspas, alvo) => {
      const v = versaoDe(resolve(dirname(arquivo), alvo), [...pilha, arquivo]);
      return `${antes}${aspas}${alvo}?v=${v}${aspas}`;
    });
  }
  novos.set(arquivo, texto);
  const v = hash(texto);
  versoes.set(arquivo, v);
  return v;
}

const modulos = listar('js', '.js').map((p) => join(RAIZ, p));
modulos.forEach((m) => versaoDe(m));

// Páginas: <script src>, <link href> de CSS e modulepreload, só caminhos locais.
const paginas = ['index.html', ...listar('jogos', '.html')].map((p) => join(RAIZ, p));
const REF = /((?:src|href)=")((?:\.\.\/|\.\/)?(?:js\/[^"?]+\.js|[\w-]+\.css))(?:\?v=[\w-]*)?"/g;
for (const pagina of paginas) {
  const texto = readFileSync(pagina, 'utf8').replace(REF, (_, antes, alvo) => `${antes}${alvo}?v=${versaoDe(resolve(dirname(pagina), alvo))}"`);
  novos.set(pagina, texto);
}

const mudaram = [...novos].filter(([p, t]) => readFileSync(p, 'utf8') !== t).map(([p]) => relative(RAIZ, p));
if (conferir) {
  if (mudaram.length) {
    console.error(`Carimbos de versão desatualizados em: ${mudaram.join(', ')}.\nRode: node scripts/versionar.mjs`);
    process.exit(1);
  }
  console.log('versões dos arquivos: ok');
} else {
  for (const [p, t] of novos) if (readFileSync(p, 'utf8') !== t) writeFileSync(p, t);
  console.log(mudaram.length ? `carimbados: ${mudaram.join(', ')}` : 'nada mudou');
}
