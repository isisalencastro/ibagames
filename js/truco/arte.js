// Arte do truco em SVG, desenhada em código: o baralho espanhol, os três adversários e o galpão.
const T = '#1D1B2C';
const OURO = '#F6B73C';
const VERMELHO = '#D9482B';

export const NOME_NAIPE = { o: 'ouros', c: 'copas', e: 'espadas', p: 'paus' };
const NOME_NUMERO = { 1: 'Ás', 10: 'Sota', 11: 'Cavalo', 12: 'Rei' };
export const nomeCarta = (c) => `${NOME_NUMERO[c.n] ?? c.n} de ${NOME_NAIPE[c.k]}`;

// ---------- naipes (centro em 0,0) ----------
const naipe = {
  o: `<circle r="44" fill="${OURO}" stroke="${T}" stroke-width="6"/><circle r="29" fill="#FFE09A" stroke="${T}" stroke-width="4"/><path d="M0-19 6-6 19 0 6 6 0 19-6 6-19 0-6-6Z" fill="${VERMELHO}"/>`,
  c: `<g stroke="${T}" stroke-width="6" stroke-linejoin="round"><path d="M-9 8H9L12 34H-12Z" fill="${OURO}"/><path d="M-30 46Q-28 30 0 30 28 30 30 46Z" fill="${VERMELHO}"/><path d="M-36-44H36Q38 14 0 16-38 14-36-44Z" fill="${VERMELHO}"/><path d="M-36-44H36L34-24H-34Z" fill="${OURO}"/></g>`,
  e: `<g stroke="${T}" stroke-width="6" stroke-linejoin="round"><path d="M0-92 15-68V34H-15V-68Z" fill="#9CC3F5"/><path d="M0-84V34" stroke-width="4"/><path d="M-9 44H9V74H-9Z" fill="${VERMELHO}"/><rect x="-40" y="32" width="80" height="15" rx="7" fill="${OURO}"/><circle cy="80" r="12" fill="${OURO}"/></g>`,
  p: `<g stroke="${T}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M-10 88-20-46Q-30-90 0-92 30-90 20-46L10 88Z" fill="#8A5A33"/><path d="M-21-40Q-46-46-44-70-22-70-18-52ZM18 0Q42-4 44-28 22-30 17-14Z" fill="#5FA04E"/><path d="M-6-66Q4-74 10-62M-8 20Q0 14 8 22" fill="none" stroke-width="5"/><path d="M-12 62H12L10 88H-10Z" fill="${VERMELHO}"/></g>`,
};
const pip = (k, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${naipe[k]}</g>`;

const LUGARES = {
  1: [[50, 77]],
  2: [[50, 44], [50, 110]],
  3: [[50, 35], [50, 77], [50, 119]],
  4: [[36, 46], [64, 46], [36, 108], [64, 108]],
  5: [[36, 42], [64, 42], [50, 77], [36, 112], [64, 112]],
  6: [[36, 38], [64, 38], [36, 77], [64, 77], [36, 116], [64, 116]],
  7: [[36, 38], [64, 38], [50, 57], [36, 77], [64, 77], [36, 116], [64, 116]],
};
// Espadas e paus são compridos; ouros e copas, redondos.
const TAMANHO = {
  redondo: { 1: 0.62, 2: 0.46, 3: 0.36, 4: 0.28, 5: 0.26, 6: 0.23, 7: 0.21 },
  comprido: { 1: 0.62, 2: 0.31, 3: 0.2, 4: 0.28, 5: 0.22, 6: 0.18, 7: 0.17 },
};

// ---------- figuras ----------
const ROUPA = { o: '#185CB6', c: '#B8371F', e: '#6A4FB3', p: '#2F7D4F' };
const grupo = `stroke="${T}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const olhos = (x1, x2, y) => `<circle cx="${x1}" cy="${y}" r="2.8" fill="${T}"/><circle cx="${x2}" cy="${y}" r="2.8" fill="${T}"/>`;
const figura = {
  10: (k) => `<g ${grupo}><path d="M24 138Q22 98 50 96 78 98 76 138Z" fill="${ROUPA[k]}"/><path d="M50 97V138" /><path d="M33 72Q28 96 37 99H63Q72 96 67 72Z" fill="${T}"/><path d="M35 62Q35 52 50 52 65 52 65 62V78Q64 93 50 94 36 93 35 78Z" fill="#C58A60"/><path d="M28 56Q28 38 50 37 74 38 72 56 50 48 28 56Z" fill="${ROUPA[k]}"/><path d="M69 46Q82 36 76 26 66 30 65 41" fill="#fff"/><path d="M39 98 50 108 61 98" fill="#fff"/></g>${olhos(44, 57, 71)}<path d="M45 83q5 4 10 0" fill="none" stroke="${T}" stroke-width="2.4" stroke-linecap="round"/>`,
  11: (k) => `<g ${grupo}><path d="M30 138Q28 112 36 98L50 84 74 100 72 138Z" fill="#B57A4A"/><path d="M36 98Q26 86 22 78 18 66 30 64L46 52 48 36 57 48Q76 60 74 100 62 112 50 104 44 98 36 98Z" fill="#B57A4A"/><path d="M57 47Q80 58 79 104 70 100 69 86 62 74 60 60Z" fill="#4A2E22"/><path d="M27 66 38 94M40 57Q52 78 48 103" fill="none" stroke="${ROUPA[k]}" stroke-width="4.5"/><path d="M30 138Q32 122 51 120 70 122 72 138Z" fill="${ROUPA[k]}"/></g><circle cx="43" cy="68" r="3" fill="${T}"/><circle cx="26" cy="77" r="1.8" fill="${T}"/>`,
  12: (k) => `<g ${grupo}><path d="M24 138Q22 92 50 92 78 92 76 138Z" fill="${ROUPA[k]}"/><path d="M42 93 50 138 58 93Z" fill="${OURO}"/><path d="M31 58Q28 100 50 104 72 100 69 58Z" fill="#7A4A2E"/><path d="M34 52H66V72Q64 84 50 84 36 84 34 72Z" fill="#E9B58C"/><path d="M37 77Q50 70 63 77 60 98 50 100 40 98 37 77Z" fill="#7A4A2E"/><path d="M30 54 27 30 39 41 50 26 61 41 73 30 70 54Z" fill="${OURO}"/></g>${olhos(43, 57, 64)}<path d="M46 83q4 3 8 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="50" cy="43" r="3" fill="${VERMELHO}"/>`,
};

// As interrupções da moldura ("pintas") dizem o naipe: ouros 0, copas 1, espadas 2, paus 3.
const PINTAS = { o: 0, c: 1, e: 2, p: 3 };

export function svgCarta(c, rotulo = true) {
  let pintas = '';
  for (let i = 0; i < PINTAS[c.k]; i += 1) {
    const x = 50 + (i - (PINTAS[c.k] - 1) / 2) * 14;
    pintas += `<path d="M${x - 3.5} 9h7M${x - 3.5} 145h7" stroke="#fff" stroke-width="5"/>`;
  }
  const forma = c.k === 'o' || c.k === 'c' ? 'redondo' : 'comprido';
  const miolo = c.n >= 10
    ? `<g transform="translate(9.5 28.4) scale(.81)">${figura[c.n](c.k)}</g>${pip(c.k, 36, 30, forma === 'redondo' ? 0.25 : 0.2)}`
    : LUGARES[c.n].map(([x, y]) => pip(c.k, x, y, TAMANHO[forma][c.n])).join('');
  const num = `<text x="12.5" y="${c.n > 9 ? 25 : 27}" font-family="Archivo, sans-serif" font-weight="800" font-size="${c.n > 9 ? 14 : 18}" letter-spacing="${c.n > 9 ? -0.6 : 0}" text-anchor="middle" fill="${T}">${c.n}</text>`;
  const acesso = rotulo ? `role="img" aria-label="${nomeCarta(c)}"` : 'aria-hidden="true"';
  return `<svg class="carta" ${acesso} viewBox="0 0 100 154"><rect x="1.5" y="1.5" width="97" height="151" rx="9" fill="#fff" stroke="${T}" stroke-width="3"/><rect x="22" y="9" width="56" height="136" fill="none" stroke="#7BA0D4" stroke-width="1.6"/>${pintas}${miolo}${num}<g transform="rotate(180 50 77)">${num}</g></svg>`;
}

export function svgVerso() {
  const losangos = [35, 77, 119].map((y) => `<path d="M50 ${y - 13}L63 ${y} 50 ${y + 13} 37 ${y}Z" fill="${OURO}"/><path d="M24 ${y - 9}L33 ${y} 24 ${y + 9} 15 ${y}ZM76 ${y - 9}L85 ${y} 76 ${y + 9} 67 ${y}Z" fill="#fff" opacity=".85"/>`).join('');
  return `<svg class="carta" aria-hidden="true" viewBox="0 0 100 154"><rect x="1.5" y="1.5" width="97" height="151" rx="9" fill="#fff" stroke="${T}" stroke-width="3"/><rect x="8" y="8" width="84" height="138" rx="5" fill="#A5301C"/>${losangos}</svg>`;
}

// ---------- adversários ----------
// Cada um usa o mesmo quadro (viewBox -135 -125 270 335) e quatro expressões.
const par = (f, x) => f(-x) + f(x);
function olhar(humor, x, y, r = 8) {
  if (humor === 'feliz') {
    return `<path d="M${-x - 10} ${y + 3}q10-12 20 0M${x - 10} ${y + 3}q10-12 20 0" fill="none" stroke="${T}" stroke-width="5.5" stroke-linecap="round"/>`;
  }
  const alto = humor === 'surpresa' ? r * 1.35 : r * 1.2;
  const corpo = par((cx) => `<ellipse cx="${cx}" cy="${y}" rx="${r}" ry="${alto}" fill="${T}"/><circle cx="${cx + 3}" cy="${y - 4}" r="2.8" fill="#fff"/>`, x);
  return `<g class="olhos">${corpo}</g>`;
}
const SOBRANCELHA = { calmo: [0, 0], feliz: [-4, -2], serio: [6, -5], surpresa: [-12, 0] };
function sobrancelhas(humor, x, y, cor, l = 7) {
  const [sobe, gira] = SOBRANCELHA[humor];
  // "serio" baixa a ponta de dentro.
  return `<path d="M${-x - 15} ${y + sobe + gira}Q${-x} ${y + sobe - 8} ${-x + 14} ${y + sobe - gira}M${x - 14} ${y + sobe - gira}Q${x} ${y + sobe - 8} ${x + 15} ${y + sobe + gira}" fill="none" stroke="${cor}" stroke-width="${l}" stroke-linecap="round"/>`;
}
const BOCA = {
  calmo: 'M-18 0Q0 10 18 0', feliz: 'M-22-4Q0 34 22-4 0 4-22-4Z', serio: 'M-16 3Q0-3 16 3', surpresa: 'M-9 4a9 11 0 1 0 18 0a9 11 0 1 0-18 0Z',
};
const boca = (humor, y) => `<path transform="translate(0 ${y})" d="${BOCA[humor]}" fill="${humor === 'feliz' ? '#fff' : humor === 'surpresa' ? '#5A2A2A' : 'none'}" stroke="${T}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>`;
const g5 = `stroke="${T}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;

const desenho = {
  bento: (h) => `<g ${g5}><path d="M-128 215Q-124 92 0 90 124 92 128 215Z" fill="#F4F1FA"/><path d="M-128 215Q-124 98-56 93L-30 215ZM128 215Q124 98 56 93L30 215Z" fill="#2F5D50"/><path d="M-60-14Q-60-66 0-66 60-66 60-14V30Q58 92 0 94-58 92-60 30Z" fill="#C98A5E"/><circle cx="-62" cy="18" r="13" fill="#C98A5E"/><circle cx="62" cy="18" r="13" fill="#C98A5E"/><path d="M-52 80Q0 118 52 80L44 112Q0 138-44 112Z" fill="${VERMELHO}"/><path d="M-8 116-30 168-2 150 24 170 10 116Z" fill="${VERMELHO}"/><path d="M-112-34Q-60-58 0-58 60-58 112-34 60-14 0-14-60-14-112-34Z" fill="#4A2E22"/><path d="M-56-48Q-58-108-22-106 0-96 22-106 58-108 56-48 0-34-56-48Z" fill="#5E3B2B"/><path d="M-57-60Q0-44 57-60L56-46Q0-30-56-46Z" fill="${T}"/></g>${h === 'feliz' || h === 'surpresa' ? boca(h, 70) : ''}<g ${g5}><path transform="translate(0 ${h === 'feliz' ? -4 : 0})" d="M0 40Q-18 30-36 42-52 54-62 44-56 72-28 68-8 66 0 52 8 66 28 68 56 72 62 44 52 54 36 42 18 30 0 40Z" fill="#4A2E22"/><path d="M-6 26q6 8 12 0" fill="none"/></g>${sobrancelhas(h, 26, h === 'surpresa' ? 8 : 0, '#4A2E22')}${olhar(h, 25, 15, 7)}`,
  zila: (h) => `<g ${g5}><path d="M-108 215Q-106 94 0 88 106 94 108 215Z" fill="#8E63C7"/><path d="M-20 70H20V96L34 92 0 140-34 92-20 96Z" fill="#F0C6A2"/><circle cy="-84" r="29" fill="#E4E3EE"/><path d="M-82 22Q-92-72 0-74 92-72 82 22 80 48 66 52H-66Q-80 48-82 22Z" fill="#E4E3EE"/><path d="M-62 10Q-62-40 0-40 62-40 62 10 62 84 0 86-62 84-62 10Z" fill="#F0C6A2"/><path d="M-64 6Q-42 0-18-38 12-6 64 6 62-58 0-58-62-58-64 6Z" fill="#E4E3EE"/></g><circle cx="-46" cy="52" r="9" fill="#F09A7A"/><circle cx="46" cy="52" r="9" fill="#F09A7A"/><g ${g5}><circle cx="-29" cy="22" r="23" fill="#fff"/><circle cx="29" cy="22" r="23" fill="#fff"/><path d="M-6 20q6-5 12 0" fill="none"/></g>${sobrancelhas(h, 30, -8, '#9A98AE', 6)}${olhar(h, 27, 23, 8)}${boca(h, 60)}<g fill="#fff" stroke="${T}" stroke-width="3.5"><circle cx="-44" cy="101" r="8"/><circle cx="-27" cy="116" r="8"/><circle cy="123" r="8"/><circle cx="27" cy="116" r="8"/><circle cx="44" cy="101" r="8"/></g>`,
  nico: (h) => `<g ${g5}><path d="M-100 215Q-98 108 0 104 98 108 100 215Z" fill="#E9EEF8"/><path d="M-100 215Q-98 120-48 110L-40 215ZM100 215Q98 120 48 110L40 215Z" fill="#3E6FB0"/><path d="M-40 96Q0 130 40 96L34 124Q0 144-34 124Z" fill="#185CB6"/><path d="M-6 130-22 170 0 158 20 172 8 130Z" fill="#185CB6"/><circle cx="-66" cy="24" r="15" fill="#E8B489"/><circle cx="66" cy="24" r="15" fill="#E8B489"/><path d="M-64-10Q-64-56 0-56 64-56 64-10V24Q62 98 0 100-62 98-64 24Z" fill="#E8B489"/><path d="M-66 6Q-70-40-46-48L48-48Q70-40 66 6 52-4 48-20 20-6-14-20-40-2-66 6Z" fill="#8A4B22"/><path d="M-84-40Q-92-92-10-98 88-100 86-50 84-34 60-36 0-50-58-32-78-28-84-40Z" fill="#C43A22"/><path d="M-4-97-2-112" fill="none"/></g><g fill="#B8733F"><circle cx="-38" cy="48" r="3.4"/><circle cx="-48" cy="42" r="3.4"/><circle cx="-30" cy="42" r="3"/><circle cx="38" cy="48" r="3.4"/><circle cx="48" cy="42" r="3.4"/><circle cx="30" cy="42" r="3"/></g><path d="M-6 40q6 7 12 0" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/>${sobrancelhas(h, 28, 2, '#8A4B22', 6)}${olhar(h, 27, 22, 8)}${boca(h, 66)}`,
  juca: (h) => `<g ${g5}><path d="M-112 215Q-110 100 0 96 110 100 112 215Z" fill="#C7772F"/><path d="M-40 92Q0 116 40 92L46 122Q0 140-46 122Z" fill="#2E5E9C"/><circle cx="-62" cy="20" r="13" fill="#D9A07A"/><circle cx="62" cy="20" r="13" fill="#D9A07A"/><path d="M-60-12Q-60-60 0-60 60-60 60-12V26Q58 96 0 98-58 96-60 26Z" fill="#D9A07A"/><path d="M-58 30Q-60 104 0 112 60 104 58 30 44 60 0 58-44 60-58 30Z" fill="#E6E4EC"/><path d="M-70-22Q-74-76 0-80 72-78 76-30 80-18 66-16-10-30-70-22Z" fill="#2E5E9C"/><path d="M-70-22Q-20-36 66-16 90-12 92-4 40-18-70-12Z" fill="#244C80"/><circle cx="2" cy="-80" r="7" fill="#244C80"/></g><path d="M-8 34q8 6 16 0" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/>${sobrancelhas(h, 26, 4, '#E6E4EC', 7)}${olhar(h, 25, 16, 7)}${h === 'feliz' || h === 'surpresa' ? boca(h, 70) : `<path d="M-14 72q14 6 28 0" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/>`}`,
  lia: (h) => `<g ${g5}><circle cx="-70" cy="-40" r="44" fill="#2B1B17"/><circle cx="70" cy="-40" r="44" fill="#2B1B17"/><path d="M-104 215Q-102 104 0 100 102 104 104 215Z" fill="#2F9D6A"/><path d="M-30 96Q0 124 30 96" fill="none"/><path d="M-18 78H18V100Q0 112-18 100Z" fill="#8D5B3E"/><path d="M-60 0Q-60-58 0-58 60-58 60 0V24Q58 90 0 92-58 90-60 24Z" fill="#8D5B3E"/><path d="M-66 6Q-72-70 0-72 72-70 66 6 54-30 30-40 0-26-30-40-54-30-66 6Z" fill="#2B1B17"/></g><circle cx="-66" cy="46" r="8" fill="${OURO}" stroke="${T}" stroke-width="4"/><circle cx="66" cy="46" r="8" fill="${OURO}" stroke="${T}" stroke-width="4"/><circle cx="-38" cy="44" r="8" fill="#C0704F" opacity=".6"/><circle cx="38" cy="44" r="8" fill="#C0704F" opacity=".6"/><path d="M-5 34q5 6 10 0" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/>${sobrancelhas(h, 27, 0, '#2B1B17', 6)}${olhar(h, 26, 18, 8)}${boca(h, 62)}`,
};

export const ADVERSARIOS = {
  nico: {
    nome: 'Nico', artigo: 'o', curto: 'Nico', estilo: 'É novato', resumo: 'O mais fácil dos três. Bom para começar.',
    falas: {
      oi: ['Opa! Me dá uma chance, tá?'], quero: ['Quero! Eu acho.', 'Tá, quero!'], nao_quero: ['Ih, não quero.', 'Essa eu deixo.'],
      baralho: ['Vou pro baralho.'], ganhou: ['Ganhei? Ganhei!'], perdeu: ['Puxa, quase.'], venceu: ['Eu venci! Nem acredito.'], derrota: ['Tu joga muito. De novo?'],
    },
  },
  bento: {
    nome: 'Seu Bento', artigo: 'o', curto: 'Bento', estilo: 'Joga firme', resumo: 'Faz conta antes de apostar e perdoa pouco erro.',
    falas: {
      oi: ['Puxa um banco e vamos jogar.'], quero: ['Quero.', 'Pois quero!'], nao_quero: ['Não quero.', 'Essa é tua, não quero.'],
      baralho: ['Vou ao baralho.'], ganhou: ['Essa ficou aqui.', 'Carta boa.'], perdeu: ['Bem jogado.'], venceu: ['Fechei. Mais uma?'], derrota: ['Me ganhou direitinho.'],
    },
  },
  zila: {
    nome: 'Dona Zilá', artigo: 'a', curto: 'Zilá', estilo: 'Blefa sorrindo', resumo: 'A mais difícil. Repara em tudo o que você aposta.',
    falas: {
      oi: ['Senta, meu bem. Eu nem sei jogar direito.'], quero: ['Quero, meu bem.', 'Mas claro que quero!'],
      nao_quero: ['Não quero, meu bem.', 'Ah, não quero.'], baralho: ['Vou ao baralho.'], ganhou: ['Sorte de principiante.', 'Ai, que coisa boa.'],
      perdeu: ['Deixei, viu?'], venceu: ['Quer um bolinho para consolar?'], derrota: ['Tu andou treinando!'],
    },
  },
};

// Gente que só senta na mesa de duplas e trios.
export const MESA = {
  ...ADVERSARIOS,
  juca: {
    nome: 'Seu Juca', artigo: 'o', curto: 'Juca', estilo: 'Conta causo',
    falas: {
      oi: ['Na minha época se jogava a dinheiro.'], quero: ['Quero, tchê!', 'Mas bah, quero!'], nao_quero: ['Não quero, não.'],
      baralho: ['Vou pro baralho.'], ganhou: ['Isso é que é carta!'], perdeu: ['Tava escrito.'], venceu: ['Ganhamos, tchê!'], derrota: ['Revanche amanhã.'],
    },
  },
  lia: {
    nome: 'Lia', artigo: 'a', curto: 'Lia', estilo: 'Truca sem medo',
    falas: {
      oi: ['Bora, que hoje eu tô com sorte.'], quero: ['Quero!', 'Óbvio que quero.'], nao_quero: ['Essa não.'],
      baralho: ['Baralho.'], ganhou: ['Tô voando!'], perdeu: ['Sorte de vocês.'], venceu: ['Ganhamos! Toca aqui.'], derrota: ['Ah, não acredito.'],
    },
  },
};

export function svgAdversario(id, humor = 'calmo') {
  return `<svg class="adversario" aria-hidden="true" viewBox="-135 -125 270 335">${desenho[id](humor)}</svg>`;
}

// ---------- cenário ----------
export const svgJanela = `<svg class="tr-janela" aria-hidden="true" viewBox="0 0 160 142"><rect x="5" y="5" width="150" height="132" fill="#FFC27A"/><circle cx="83" cy="81" r="24" fill="#FFF0C2"/><path d="M7 99Q45 73 83 93T153 87V135H7Z" fill="#5C8F4E"/><path d="M7 117Q63 99 153 115V135H7Z" fill="#3F7042"/><path d="M80 5V137M5 69H155" stroke="#3B2318" stroke-width="7"/><rect x="5" y="5" width="150" height="132" fill="none" stroke="${T}" stroke-width="10"/><rect x="5" y="5" width="150" height="132" fill="none" stroke="#3B2318" stroke-width="6"/></svg>`;
export const svgCuia = `<svg class="tr-cuia" aria-hidden="true" viewBox="-42 -44 90 120"><ellipse cx="2" cy="62" rx="36" ry="9" fill="#8A5027"/><path d="M10 2 34-34" stroke="${T}" stroke-width="13" stroke-linecap="round"/><path d="M10 2 34-34" stroke="#C9CCD8" stroke-width="7" stroke-linecap="round"/><path d="M-28 12Q-36 60 0 62 36 60 28 12Z" fill="#7B3F22" stroke="${T}" stroke-width="4"/><ellipse cy="12" rx="28" ry="9" fill="#5FA04E" stroke="${T}" stroke-width="4"/></svg>`;

// Placar de feijões, em grupos de 6 por linha.
export function svgFeijoes(quantos, alvo) {
  const linhas = alvo / 6;
  let s = '';
  for (let i = 0; i < alvo; i += 1) {
    const x = 8 + (i % 6) * 14;
    const y = 7 + Math.floor(i / 6) * 12;
    const giro = ((i * 47) % 70) - 35;
    s += `<ellipse cx="${x}" cy="${y}" rx="5.6" ry="4" transform="rotate(${giro} ${x} ${y})" ${i < quantos ? `fill="#3A1F1B" stroke="${T}"` : 'fill="none" stroke="#7A4522"'} stroke-width="1.3"/>`;
  }
  return `<svg class="tr-feijoes" aria-hidden="true" viewBox="0 0 86 ${linhas * 12 + 2}">${s}</svg>`;
}
