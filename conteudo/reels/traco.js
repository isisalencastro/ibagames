// Traço de animação para os Reels: a arte do jogo (SVG plano, contorno igual em tudo) ganha hierarquia de linha e volume.
//
// - Silhueta: uma cópia do desenho por trás, só contorno grosso, faz a linha de fora ficar mais pesada que as de dentro
//   (como no traço de animação feito à mão).
// - Linhas de dentro: mais finas e num marrom quente, em vez do preto azulado do jogo.
// - Volume: cada forma ganha sombra no lado oposto à luz e um brilho suave no lado da luz (filtro de luz do SVG),
//   para puxar o desenho para o lado de filme de animação 3D.
//
// Uso: chame instalarTraco() uma vez e passe cada SVG por comTraco(svg).
const LINHA = '#2E1A12';

export function instalarTraco({ luz = 235, altura = 52 } = {}) {
  if (document.getElementById('traco-defs')) return;
  const defs = document.createElement('div');
  defs.id = 'traco-defs';
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  // Duas luzes iguais (difusa e especular) vindas de cima, à esquerda, como o lampião e o sol dos jogos.
  const fonte = `<feDistantLight azimuth="${luz}" elevation="${altura}"/>`;
  defs.innerHTML = `<svg width="0" height="0" aria-hidden="true"><defs>
    <filter id="traco-volume" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="relevo"/>
      <feDiffuseLighting in="relevo" surfaceScale="9" diffuseConstant="1" lighting-color="#fff" result="difusa">${fonte}</feDiffuseLighting>
      <feComposite in="SourceGraphic" in2="difusa" operator="arithmetic" k1="1.22" k2="0" k3="0" k4="0" result="sombreado"/>
      <feSpecularLighting in="relevo" surfaceScale="9" specularConstant=".42" specularExponent="16" lighting-color="#FFE7C2" result="brilho">${fonte}</feSpecularLighting>
      <feComposite in="brilho" in2="SourceAlpha" operator="in" result="brilhoDentro"/>
      <feComposite in="sombreado" in2="brilhoDentro" operator="arithmetic" k2="1" k3=".8" result="luz"/>
      <feComposite in="luz" in2="SourceAlpha" operator="in"/>
    </filter>
  </defs></svg>`;
  document.body.prepend(defs);
  const css = document.createElement('style');
  css.textContent = `
    .traco-silhueta, .traco-silhueta * { fill: ${LINHA} !important; stroke: ${LINHA} !important; stroke-linejoin: round !important; stroke-linecap: round !important; }
    .traco-silhueta * { stroke-width: var(--traco-fora, 13px) !important; }
    .traco-miolo [stroke="#1D1B2C"] { stroke: ${LINHA}; }
    .traco-miolo [fill="#1D1B2C"] { fill: ${LINHA}; }
    .traco-miolo [stroke-width="5"], .traco-miolo [stroke-width="5.5"] { stroke-width: 3.6px; }
    .traco-miolo [stroke-width="6"] { stroke-width: 4.4px; }
    .traco-miolo [stroke-width="4"], .traco-miolo [stroke-width="3.5"] { stroke-width: 2.8px; }
    .traco-miolo [stroke-width="2.6"], .traco-miolo [stroke-width="3"] { stroke-width: 2px; }
    /* Volume só nas formas grandes e claras: olho, boca e detalhe pequeno ficam nítidos. */
    .traco-miolo > g > path:not([fill="none"]):not([fill="#1D1B2C"]),
    .traco-miolo > g > circle:not([fill="#1D1B2C"]), .traco-miolo > g > ellipse:not([fill="#1D1B2C"]),
    .traco-miolo > path:not([fill="none"]):not([fill="#1D1B2C"]) { filter: url(#traco-volume); }
    /* Na carta, o papel fica liso: volume só na moeda, na taça, na espada e na figura. */
    .carta .traco-miolo > g > path, .carta .traco-miolo > g > circle { filter: url(#traco-volume); }
  `;
  document.head.append(css);
}

// Recebe '<svg ...>miolo</svg>' e devolve o mesmo SVG com a silhueta por trás e o miolo marcado.
// fora: espessura do contorno de fora, nas unidades do viewBox do desenho.
export function comTraco(svg, fora = 13) {
  const abre = svg.indexOf('>') + 1;
  const fecha = svg.lastIndexOf('</svg>');
  const miolo = svg.slice(abre, fecha);
  // A silhueta não precisa dos textos nem dos detalhes finos: só a forma.
  const forma = miolo.replace(/<text[\s\S]*?<\/text>/g, '');
  return `${svg.slice(0, abre)}<g class="traco-silhueta" style="--traco-fora:${fora}px" aria-hidden="true">${forma}</g><g class="traco-miolo">${miolo}</g></svg>`;
}
