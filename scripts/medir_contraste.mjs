/*
 * Medidor de contraste da casa (WCAG 2.x), sem dependencia nenhuma.
 *
 * Le os tokens de cor do styles.css (tema claro e tema escuro) e mede os pares que
 * importam: texto (minimo 4,5:1) e interface/forma (minimo 3:1). Contraste de peca
 * em HTML e NUMERO, nao opiniao de olho.
 *
 * Uso:
 *   node scripts/medir_contraste.mjs            # confere e sai 1 se algum par reprovar
 *   node scripts/medir_contraste.mjs --tabela   # imprime todos os pares medidos
 */
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const tabela = process.argv.includes("--tabela");

function blocoDeTokens(seletor) {
  const inicio = css.indexOf(seletor);
  if (inicio < 0) throw new Error(`seletor nao achado no styles.css: ${seletor}`);
  const abre = css.indexOf("{", inicio);
  let nivel = 0;
  for (let i = abre; i < css.length; i += 1) {
    if (css[i] === "{") nivel += 1;
    if (css[i] === "}") {
      nivel -= 1;
      if (nivel === 0) {
        const corpo = css.slice(abre + 1, i);
        const tokens = {};
        for (const m of corpo.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
          tokens[m[1]] = m[2].trim();
        }
        return tokens;
      }
    }
  }
  throw new Error(`bloco sem fim para ${seletor}`);
}

const claro = blocoDeTokens(":root {");
const escuro = blocoDeTokens(":root[data-theme='dark']");

function resolver(valor, tokens) {
  let atual = valor.trim();
  for (let i = 0; i < 6; i += 1) {
    let nome = null;
    if (atual.startsWith("var(")) nome = atual.slice(4, atual.indexOf(")")).split(",")[0].trim();
    else if (atual.startsWith("--")) nome = atual;
    else break;
    const proximo = tokens[nome];
    if (proximo === undefined) throw new Error(`token sem valor neste tema: ${nome}`);
    atual = proximo;
  }
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(atual)) {
    throw new Error(`cor nao resolvida: ${valor} -> ${atual}`);
  }
  return atual.length === 4
    ? `#${atual[1]}${atual[1]}${atual[2]}${atual[2]}${atual[3]}${atual[3]}`
    : atual.toLowerCase();
}

function luminancia(hex) {
  const canais = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = canais.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function razao(frente, fundo) {
  const a = luminancia(frente);
  const b = luminancia(fundo);
  const [maior, menor] = a > b ? [a, b] : [b, a];
  return (maior + 0.05) / (menor + 0.05);
}

// [rotulo, frente, fundo, papel]  papel: 'texto' pede 4.5:1, 'interface' pede 3:1
const PARES = [
  ["número na casa vazia", "--color-ink", "--color-surface-page", "texto"],
  ["número na casa coberta", "--color-ink", "--color-brand-soft-alt", "texto"],
  ["borda do retângulo colocado", "--color-brand", "--color-surface-page", "interface"],
  ["fundo do retângulo vs. borda", "--color-brand", "--color-brand-soft-alt", "interface"],
  ["rótulo do marcador (12px)", "--color-ink-muted", "--color-surface", "texto"],
  ["tempo e cobertura", "--color-ink", "--color-surface", "texto"],
  ["dica de abertura", "--color-ink-muted", "--color-surface-page", "texto"],
  ["aviso de erro", "--color-danger-ink", "--color-surface-page", "texto"],
  ["aviso de acerto", "--color-success-ink", "--color-surface-page", "texto"],
  ["legenda do placar", "--color-ink-muted", "--color-surface-page", "texto"],
  ["texto do botão laranja", "#101828", "--color-accent", "texto"],
  ["texto do botão secundário", "--color-ink", "--color-surface-page", "texto"],
  ["borda do botão secundário", "--color-border-strong", "--color-surface-page", "interface"],
  ["trilha e links", "--color-brand", "--color-surface-page", "texto"],
  ["selo novo hoje", "--color-brand-dark", "--color-brand-soft-alt", "texto"],
  ["selo resolvido hoje", "--color-success-ink", "--color-success-soft", "texto"],
  ["selo de andamento", "--color-ink", "--color-surface-page", "texto"],
];

let falhas = 0;
for (const [tema, tokens] of [["claro", claro], ["escuro", escuro]]) {
  const linhas = [];
  for (const [rotulo, frente, fundo, papel] of PARES) {
    const minimo = papel === "texto" ? 4.5 : 3;
    let valor = null;
    let erro = null;
    try {
      valor = razao(resolver(frente, tokens), resolver(fundo, tokens));
    } catch (e) {
      erro = e.message;
    }
    const passou = valor !== null && valor >= minimo;
    if (!passou) falhas += 1;
    linhas.push({ rotulo, papel, valor, minimo, passou, erro });
  }
  if (tabela || falhas) {
    console.log(`\ntema ${tema}`);
    for (const l of linhas) {
      const marca = l.erro ? "erro " : l.passou ? "ok " : "FALHA";
      const numero = l.valor === null ? l.erro : `${l.valor.toFixed(2)}:1`;
      console.log(`  ${marca} ${l.rotulo}: ${numero} (minimo ${l.minimo}:1, ${l.papel})`);
    }
  }
}

const total = PARES.length * 2;
console.log(`\npares medidos: ${total} | reprovados: ${falhas}`);
process.exit(falhas ? 1 : 0);
