// Monta js/futebol/escudos.js a partir dos arquivos em assets/escudos/.
// O arquivo de cada escudo tem o id do clube como nome (ver CLUBES em js/futebol/dados.js),
// por exemplo assets/escudos/flamengo.svg ou assets/escudos/real-madrid.png.
// Uso: node scripts/escudos.mjs
import { readdirSync, writeFileSync } from 'node:fs';
import { CLUBES } from '../js/futebol/dados.js';

const raiz = new URL('..', import.meta.url).pathname;
const arquivos = readdirSync(`${raiz}assets/escudos`).filter((f) => /\.(svg|png|webp)$/i.test(f));
const ids = new Set(CLUBES.map((c) => c.id));
const mapa = {};
for (const f of arquivos) {
  const id = f.replace(/\.[^.]+$/, '');
  if (ids.has(id)) mapa[id] = f; else console.log(`sem clube com esse id, ignorado: ${f}`);
}
const faltam = [...ids].filter((id) => !mapa[id]);
writeFileSync(`${raiz}js/futebol/escudos.js`, `// Gerado por scripts/escudos.mjs: id do clube -> arquivo em assets/escudos/.
// Clube sem arquivo aparece com o escudo desenhado nas cores dele.
export const ESCUDOS = ${JSON.stringify(mapa, null, 2)};
`);
console.log(`${Object.keys(mapa).length} escudos; faltam ${faltam.length}${faltam.length ? `: ${faltam.join(', ')}` : ''}`);
