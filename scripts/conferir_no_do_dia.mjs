/*
 * Conferencia independente do arquivo do ano de O No do dia.
 *
 * Roda em Node, com solver escrito de novo (nao e o Python convertido): a ideia e
 * desconfiar do gerador. Para cada dia ele responde:
 *   - a grade e 8x8 com oito regioes contiguas, cada uma com oito casas?
 *   - a solucao guardada respeita as quatro regras?
 *   - quantas solucoes o tabuleiro tem de verdade? bate com o que o arquivo declara?
 *
 * O campo `solucoes` do arquivo e a contagem EXATA. Ja foi um piso ("8 ou mais",
 * com teto de busca) e a conferencia de 04/10/2026 pegou a diferenca: o arquivo
 * dizia 8 em todos os 400 dias e a contagem real vai de 41 a 409.
 *
 * Uso: node scripts/conferir_no_do_dia.mjs assets/data/no-do-dia.json
 */
import { readFileSync } from "node:fs";

const caminho = process.argv[2] || "assets/data/no-do-dia.json";
const dados = JSON.parse(readFileSync(caminho, "utf8"));

const LADO = dados.lado;
const BRACOS = dados.pecas;

/** Conta TODAS as solucoes: uma peca por linha, uma por coluna, uma por regiao,
 *  nenhuma encostando em outra nem na diagonal. Linha por linha, so a linha de cima
 *  importa para "nao encostar", entao a coluna vira mascara de bits. */
function contarSolucoes(regioes) {
  const mascara = (1 << LADO) - 1;
  let total = 0;

  function busca(linha, colunas, usadas, proibidas) {
    if (linha === LADO) {
      total += 1;
      return;
    }
    let livres = (~(colunas | proibidas)) & mascara;
    while (livres) {
      const bit = livres & -livres;
      livres ^= bit;
      const coluna = 31 - Math.clz32(bit);
      const registro = 1 << Number(regioes[linha][coluna]);
      if (usadas & registro) continue;
      busca(linha + 1, colunas | bit, usadas | registro,
            (bit | (bit << 1) | (bit >> 1)) & mascara);
    }
  }

  busca(0, 0, 0, 0);
  return total;
}

/** Confere a forma das regioes: oito regioes contiguas, cada uma com oito casas. */
function conferirRegioes(regioes) {
  const contagem = new Array(BRACOS).fill(0);
  for (let l = 0; l < LADO; l += 1) {
    if (typeof regioes[l] !== "string" || regioes[l].length !== LADO) {
      return `linha ${l} fora de ${LADO} colunas`;
    }
    for (let c = 0; c < LADO; c += 1) {
      const v = Number(regioes[l][c]);
      if (!Number.isInteger(v) || v < 0 || v >= BRACOS) return `digito ${regioes[l][c]} fora de 0..${BRACOS - 1}`;
      contagem[v] += 1;
    }
  }
  if (contagem.some((n) => n !== LADO)) return `regioes com tamanho errado: ${contagem.join(",")}`;

  for (let alvo = 0; alvo < BRACOS; alvo += 1) {
    const casas = [];
    for (let l = 0; l < LADO; l += 1) {
      for (let c = 0; c < LADO; c += 1) if (Number(regioes[l][c]) === alvo) casas.push(`${l},${c}`);
    }
    const vistas = new Set([casas[0]]);
    const fila = [casas[0]];
    while (fila.length) {
      const [l, c] = fila.shift().split(",").map(Number);
      for (const [dl, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        const nl = l + dl; const nc = c + dc;
        if (nl < 0 || nl >= LADO || nc < 0 || nc >= LADO) continue;
        const chave = `${nl},${nc}`;
        if (!vistas.has(chave) && Number(regioes[nl][nc]) === alvo) { vistas.add(chave); fila.push(chave); }
      }
    }
    if (vistas.size !== casas.length) return `regiao ${alvo} partida em pedacos`;
  }
  return null;
}

/** Confere a solucao guardada contra as quatro regras, sem solver nenhum. */
function conferirSolucao(dia) {
  const linhas = new Array(LADO).fill(0);
  const colunas = new Array(LADO).fill(0);
  const regioes = new Array(BRACOS).fill(0);
  for (const [l, c] of dia.solucao) {
    linhas[l] += 1; colunas[c] += 1; regioes[Number(dia.regioes[l][c])] += 1;
  }
  if (linhas.some((n) => n !== 1)) return "repete linha";
  if (colunas.some((n) => n !== 1)) return "repete coluna";
  if (regioes.some((n) => n !== 1)) return "repete regiao";
  for (let i = 0; i < dia.solucao.length; i += 1) {
    for (let j = i + 1; j < dia.solucao.length; j += 1) {
      const [a, b] = dia.solucao[i];
      const [d, e] = dia.solucao[j];
      if (Math.abs(a - d) <= 1 && Math.abs(b - e) <= 1) return "pecas encostando";
    }
  }
  return null;
}

let problemas = 0;
const distribuicao = {};
for (const dia of dados.dias) {
  const erroRegiao = conferirRegioes(dia.regioes);
  if (erroRegiao) { console.log(`FALHA dia ${dia.n}: ${erroRegiao}`); problemas += 1; continue; }

  const erroSolucao = conferirSolucao(dia);
  if (erroSolucao) { console.log(`FALHA dia ${dia.n}: solucao guardada ${erroSolucao}`); problemas += 1; continue; }

  const real = contarSolucoes(dia.regioes);
  if (real === 0) { console.log(`FALHA dia ${dia.n}: tabuleiro SEM SOLUCAO`); problemas += 1; continue; }
  if (real !== dia.solucoes) {
    console.log(`FALHA dia ${dia.n}: arquivo diz ${dia.solucoes}, solver achou ${real}`);
    problemas += 1;
    continue;
  }
  distribuicao[real] = (distribuicao[real] || 0) + 1;
}

console.log(`arquivo: ${caminho}`);
console.log(`jogo: ${dados.jogo} | inicio: ${dados.inicio} | dias: ${dados.dias.length} | grade ${LADO}x${LADO}`);
console.log(`contagem exata de solucoes confere em todos os dias: ${problemas === 0}`);
const chaves = Object.keys(distribuicao).map(Number).sort((a, b) => a - b);
console.log(`faixa de solucoes por dia: ${chaves[0]} a ${chaves[chaves.length - 1]}`);
console.log(`problemas: ${problemas}`);

if (problemas > 0) process.exit(1);
