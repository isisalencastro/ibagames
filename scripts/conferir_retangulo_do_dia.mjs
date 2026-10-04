/*
 * Conferencia independente do arquivo do ano de O Retangulo do dia.
 *
 * Roda em Node, com solver escrito de novo (nao e o Python convertido): a ideia e
 * desconfiar do gerador. Para cada dia ele responde:
 *   - a grade e lado x lado e os numeros somam lado x lado (a area toda)?
 *   - a solucao guardada respeita as tres regras?
 *   - existe solucao? e quantas (ate 2)? bate com o que o arquivo declara?
 *
 * Uso: node scripts/conferir_retangulo_do_dia.mjs assets/data/retangulo-do-dia.json
 */
import { readFileSync } from "node:fs";

const caminho = process.argv[2] || "assets/data/retangulo-do-dia.json";
const dados = JSON.parse(readFileSync(caminho, "utf8"));

const LADO = dados.lado;
const AREA = LADO * LADO;

/** Conta solucoes (ate `limite`) com o menor-percurso: a primeira casa livre em ordem de
 *  leitura so pode ser o canto superior esquerdo do retangulo que a cobre, porque tudo
 *  que vem antes dela ja esta coberto. */
function contarSolucoes(numeros, limite = 2) {
  const coberto = new Uint8Array(AREA);

  function rec() {
    let inicio = -1;
    for (let i = 0; i < AREA; i += 1) {
      if (!coberto[i]) { inicio = i; break; }
    }
    if (inicio < 0) return 1;

    const linha0 = Math.floor(inicio / LADO);
    const coluna0 = inicio % LADO;
    let total = 0;

    for (let altura = 1; linha0 + altura <= LADO; altura += 1) {
      for (let largura = 1; coluna0 + largura <= LADO; largura += 1) {
        let valido = true;
        let numero = 0;
        let quantos = 0;
        for (let dl = 0; dl < altura && valido; dl += 1) {
          const base = (linha0 + dl) * LADO + coluna0;
          for (let dc = 0; dc < largura; dc += 1) {
            const casa = base + dc;
            if (coberto[casa]) { valido = false; break; }
            const valor = numeros[linha0 + dl][coluna0 + dc];
            if (valor > 0) { quantos += 1; numero = valor; }
          }
        }
        if (!valido || quantos !== 1 || altura * largura !== numero) continue;

        for (let dl = 0; dl < altura; dl += 1) {
          const base = (linha0 + dl) * LADO + coluna0;
          for (let dc = 0; dc < largura; dc += 1) coberto[base + dc] = 1;
        }
        total += rec();
        for (let dl = 0; dl < altura; dl += 1) {
          const base = (linha0 + dl) * LADO + coluna0;
          for (let dc = 0; dc < largura; dc += 1) coberto[base + dc] = 0;
        }
        if (total >= limite) return total;
      }
    }
    return total;
  }

  return rec();
}

/** Confere a solucao guardada contra as tres regras, sem solver nenhum. */
function conferirSolucao(dia) {
  const conta = new Uint8Array(AREA);
  for (const [r, c, altura, largura] of dia.solucao) {
    const numeros = [];
    for (let dl = 0; dl < altura; dl += 1) {
      for (let dc = 0; dc < largura; dc += 1) {
        const lr = r + dl;
        const lc = c + dc;
        if (lr >= LADO || lc >= LADO) return "retangulo sai da grade";
        conta[lr * LADO + lc] += 1;
        if (dia.numeros[lr][lc] > 0) numeros.push(dia.numeros[lr][lc]);
      }
    }
    if (numeros.length !== 1) return `retangulo com ${numeros.length} numeros`;
    if (numeros[0] !== altura * largura) {
      return `area ${altura * largura} diferente do numero ${numeros[0]}`;
    }
  }
  for (let i = 0; i < AREA; i += 1) {
    if (conta[i] !== 1) return `casa ${Math.floor(i / LADO)},${i % LADO} coberta ${conta[i]} vezes`;
  }
  return null;
}

let problemas = 0;
const distribuicao = {};
const tamanhos = new Set();

for (const dia of dados.dias) {
  if (dia.lado !== LADO) { console.log(`FALHA dia ${dia.n}: lado ${dia.lado}`); problemas += 1; continue; }
  if (dia.numeros.length !== LADO || dia.numeros.some((l) => l.length !== LADO)) {
    console.log(`FALHA dia ${dia.n}: grade fora de ${LADO}x${LADO}`); problemas += 1; continue;
  }
  const soma = dia.numeros.flat().reduce((a, b) => a + b, 0);
  if (soma !== AREA) { console.log(`FALHA dia ${dia.n}: numeros somam ${soma}, esperado ${AREA}`); problemas += 1; continue; }

  const erroSolucao = conferirSolucao(dia);
  if (erroSolucao) { console.log(`FALHA dia ${dia.n}: solucao guardada ${erroSolucao}`); problemas += 1; continue; }

  const quantas = contarSolucoes(dia.numeros, 2);
  if (quantas === 0) { console.log(`FALHA dia ${dia.n}: tabuleiro SEM SOLUCAO`); problemas += 1; continue; }
  if (quantas !== dia.solucoes) {
    console.log(`FALHA dia ${dia.n}: arquivo diz ${dia.solucoes}, solver achou ${quantas}`);
    problemas += 1; continue;
  }
  distribuicao[quantas] = (distribuicao[quantas] || 0) + 1;
  tamanhos.add(dia.retangulos);
}

console.log(`arquivo: ${caminho}`);
console.log(`jogo: ${dados.jogo} | inicio: ${dados.inicio} | dias: ${dados.dias.length} | grade ${LADO}x${LADO}`);
console.log(`ultimo dia: ${dados.dias[dados.dias.length - 1].data}`);
console.log(`todos os dias tem solucao: ${problemas === 0}`);
console.log(`distribuicao de solucoes por dia: ${JSON.stringify(distribuicao)}`);
console.log(`retangulos por dia (faixa observada): ${Math.min(...tamanhos)} a ${Math.max(...tamanhos)}`);
console.log(`problemas: ${problemas}`);
process.exit(problemas ? 1 : 0);
