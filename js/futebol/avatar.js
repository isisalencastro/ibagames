// Avatar do Camisa 10: o boneco de quem joga, jogador ou treinador, homem ou mulher, montado por partes em SVG no mesmo
// traço dos personagens do truco (contorno escuro, formas redondas, olho que pisca). A roupa pega as cores do clube.
//
// av = { sexo: 'h'|'m', pele, cabelo, corCabelo, barba, olhos, acessorio, roupa }
// svgAvatar(av, { cores: [c1, c2], num, papel: 'jogador'|'treinador' })
const T = '#1D1B2C';
const g5 = `stroke="${T}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;

export const PELES = ['#F3D3B5', '#E8B489', '#D29A6C', '#B57A4A', '#8D5B3E', '#5E3A26'];
export const CORES_CABELO = {
  preto: '#1E1611', escuro: '#3B2416', castanho: '#6B4226', ruivo: '#A8432A', loiro: '#D9A441',
  platinado: '#EADFC8', grisalho: '#9A98A6', azul: '#3D6FD1', rosa: '#D9578C',
};
export const CORES_OLHOS = { castanho: '#5A3A22', preto: '#1D1B2C', mel: '#A87A2E', verde: '#4E8B4A', azul: '#3C7BC7' };
export const CABELOS = {
  h: { curto: 'Curto', raspado: 'Raspado', topete: 'Topete', cacheado: 'Cacheado', blackpower: 'Black power', dreads: 'Dreads', moicano: 'Moicano', careca: 'Careca' },
  m: { rabo: 'Rabo de cavalo', coque: 'Coque', longo: 'Longo', cacheado: 'Cacheado', blackpower: 'Black power', trancas: 'Tranças', curto: 'Curtinho', chanel: 'Chanel' },
};
export const BARBAS = { nenhuma: 'Sem barba', rala: 'Rala', bigode: 'Bigode', cavanhaque: 'Cavanhaque', cheia: 'Cheia' };
export const ACESSORIOS = { nenhum: 'Nenhum', faixa: 'Faixa', brinco: 'Brinco', oculos: 'Óculos' };
export const ROUPAS = { agasalho: 'Agasalho do clube', terno: 'Terno', polo: 'Camisa polo' };

const escurecer = (hex, k = 0.72) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;

export function avatarAleatorio(rng = Math.random, sexo = rng() < 0.5 ? 'h' : 'm') {
  const de = (xs) => xs[Math.floor(rng() * xs.length)];
  const pele = de(PELES);
  const escura = PELES.indexOf(pele) >= 3;
  const cabelos = Object.keys(CABELOS[sexo]);
  const comuns = ['preto', 'escuro', 'castanho', 'castanho', 'loiro', 'ruivo'];
  return {
    sexo, pele,
    cabelo: de(escura ? cabelos : cabelos.filter((c) => c !== 'blackpower' && c !== 'dreads')),
    corCabelo: escura ? de(['preto', 'escuro', 'escuro', 'castanho']) : de(comuns),
    barba: sexo === 'h' ? de(['nenhuma', 'nenhuma', 'rala', 'bigode', 'cavanhaque', 'cheia']) : 'nenhuma',
    olhos: de(escura ? ['castanho', 'preto', 'castanho', 'mel'] : Object.keys(CORES_OLHOS)),
    acessorio: de(['nenhum', 'nenhum', 'nenhum', 'faixa', 'brinco']),
    roupa: 'agasalho',
  };
}

// Corrige um avatar que veio de outro sexo ou de versão antiga.
export function completarAvatar(av, rng = Math.random) {
  const base = avatarAleatorio(rng, av?.sexo === 'm' ? 'm' : 'h');
  const a = { ...base, ...(av ?? {}) };
  if (!CABELOS[a.sexo][a.cabelo]) a.cabelo = Object.keys(CABELOS[a.sexo])[0];
  if (a.sexo === 'm') a.barba = 'nenhuma';
  if (!PELES.includes(a.pele)) a.pele = base.pele;
  if (!CORES_CABELO[a.corCabelo]) a.corCabelo = base.corCabelo;
  if (!CORES_OLHOS[a.olhos]) a.olhos = base.olhos;
  if (!ACESSORIOS[a.acessorio]) a.acessorio = 'nenhum';
  if (!ROUPAS[a.roupa]) a.roupa = 'agasalho';
  return a;
}

// ---------- partes ----------
// Cabelo de trás (antes da cabeça) e da frente (depois), por estilo.
function cabelo(av, c) {
  const cachos = (pts, r) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  const arco = (n, raio, cy, de, ate) => Array.from({ length: n }, (_, i) => {
    const a = de + ((ate - de) * i) / (n - 1);
    return [Math.cos(a) * raio, cy + Math.sin(a) * raio];
  });
  const tampa = `M-64 4Q-72-80 0-82 72-80 64 4 58-28 38-38 0-33-38-38-58-28-64 4Z`;
  const T_ = {
    curto: ['', `<path d="${tampa}"/>`],
    raspado: ['', `<path d="M-61-6Q-64-74 0-75 64-74 61-6 54-36 0-42-54-36-61-6Z" opacity=".85"/>`],
    topete: ['', `<path d="M-63 2Q-72-70-20-86 0-108 40-96 72-84 64 2 58-30 30-44-6-40-36-42-56-30-63 2Z"/>`],
    cacheado: ['', `<g>${cachos(arco(9, 58, -18, Math.PI * 1.05, Math.PI * 1.95), 19)}${cachos([[-20, -64], [12, -68], [-44, -52], [40, -54]], 18)}</g>`],
    blackpower: [`<circle cy="-30" r="96"/>`, `<path d="M-62-2Q-64-58 0-62 64-58 62-2 50-34 0-38-50-34-62-2Z"/>`],
    dreads: [`<g>${[-70, -52, -34, 34, 52, 70].map((x) => `<rect x="${x - 9}" y="-40" width="18" height="${x * x > 3000 ? 150 : 120}" rx="9"/>`).join('')}</g>`, `<path d="${tampa}"/>${[-36, -12, 12, 36].map((x) => `<path d="M${x} -76V-40" fill="none" stroke-width="3"/>`).join('')}`],
    moicano: ['', `<path d="M-60-8Q-62-60 0-64 62-60 60-8 50-30 0-36-50-30-60-8Z" opacity=".5"/><path d="M-16-40Q-22-100 0-118 22-100 16-40Z"/>`],
    careca: ['', `<path d="M-30-52Q-10-62 8-60" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="7"/>`],
    rabo: [`<path d="M40-60Q120-60 100 60 92 110 70 120 86 60 60 0Z"/>`, `<path d="M-64 6Q-74-82 4-84 74-80 64 6 54-30 16-46-30-36-50-28-60-14-64 6Z"/>`],
    coque: [`<circle cy="-92" r="30"/>`, `<path d="M-64 6Q-74-80 0-82 74-80 64 6 56-32 0-42-56-32-64 6Z"/><path d="M-10-74Q0-60 10-74" fill="none" stroke-width="3"/>`],
    longo: [`<path d="M-76-10Q-86-92 0-92 86-92 76-10L86 150Q40 168 0 160-40 168-86 150Z"/>`, `<path d="M-66 30Q-76-82 0-84 76-82 66 30 60-26 30-44 6-34 2-60-2-34-30-44-60-26-66 30Z"/>`],
    cacheado_m: [`<g>${cachos([...arco(10, 80, -6, Math.PI * 0.85, Math.PI * 2.15), [-70, 70], [70, 70], [-62, 110], [62, 110], [-78, 30], [78, 30]], 24)}</g>`, `<g>${cachos(arco(8, 56, -18, Math.PI * 1.05, Math.PI * 1.95), 18)}</g>`],
    trancas: [`<g>${[-1, 1].map((s) => [0, 1, 2, 3, 4].map((i) => `<ellipse cx="${s * 70}" cy="${30 + i * 26}" rx="15" ry="16"/>`).join('')).join('')}</g>`, `<path d="M-64 6Q-72-82 0-84 72-82 64 6 58-34 4-40 0-80-4-40-58-34-64 6Z"/>`],
    curto_m: ['', `<path d="M-64 8Q-74-84 6-84 76-78 64 0 60-30 30-34Q-10-30-40-56-56-30-64 8Z"/>`],
    chanel: [`<path d="M-74-16Q-84-92 0-92 84-92 74-16L80 66Q40 78 0 74-40 78-80 66Z"/>`, `<path d="M-66 10Q-76-84 0-86 76-84 66 10 66-18 60-24H-60Q-66-18-66 10Z"/>`],
  };
  const chave = av.sexo === 'm' && (av.cabelo === 'cacheado' || av.cabelo === 'curto') ? `${av.cabelo}_m` : av.cabelo;
  const [tras, frente] = T_[chave] ?? T_.curto;
  const grupo = (s) => (s ? `<g fill="${c}" ${g5}>${s}</g>` : '');
  return { tras: grupo(tras), frente: grupo(frente) };
}

function barba(av, c, pele) {
  switch (av.barba) {
    case 'rala': return `<path d="M-56 36Q-54 90 0 92 54 90 56 36 44 70 0 72-44 70-56 36Z" fill="${c}" opacity=".35"/>`;
    case 'bigode': return `<path d="M0 46Q-14 38-30 46-40 52-44 46-40 62-22 60-6 58 0 52 6 58 22 60 40 62 44 46 40 52 30 46 14 38 0 46Z" fill="${c}" ${g5}/>`;
    case 'cavanhaque': return `<g fill="${c}" ${g5}><path d="M0 46Q-12 40-26 48-20 58 0 54 20 58 26 48 12 40 0 46Z"/><path d="M-16 74Q0 70 16 74 14 96 0 98-14 96-16 74Z"/></g>`;
    case 'cheia': return `<path d="M-60 20Q-62 98 0 104 62 98 60 20 56 52 40 54 22 44 0 48-22 44-40 54-56 52-60 20Z" fill="${c}" ${g5}/><path d="M-14 66Q0 74 14 66" fill="none" stroke="${pele}" stroke-width="5" stroke-linecap="round"/>`;
    default: return '';
  }
}

function roupa(av, papel, [c1, c2], num) {
  if (papel === 'jogador') {
    return `<g ${g5}><path d="M-124 215Q-120 96 0 92 120 96 124 215Z" fill="${c1}"/><path d="M-124 215Q-118 130-96 112L-84 215ZM124 215Q118 130 96 112L84 215Z" fill="${c2}" opacity=".9"/><path d="M-26 92 0 122 26 92" fill="${c2}"/></g>
      <text x="52" y="176" text-anchor="middle" font-family="Archivo, sans-serif" font-weight="900" font-size="40" fill="${c2}" stroke="${T}" stroke-width="3" paint-order="stroke">${num ?? ''}</text>`;
  }
  if (av.roupa === 'terno') {
    return `<g ${g5}><path d="M-124 215Q-120 96 0 92 120 96 124 215Z" fill="#2B2F45"/><path d="M-30 94 0 150 30 94Z" fill="#F4F1FA"/><path d="M-8 108H8L12 170 0 182-12 170Z" fill="${c1}"/><path d="M-30 94-46 215M30 94 46 215" fill="none"/><path d="M-30 94-14 136-40 128ZM30 94 14 136 40 128Z" fill="#3A3F5C"/></g>`;
  }
  if (av.roupa === 'polo') {
    return `<g ${g5}><path d="M-124 215Q-120 96 0 92 120 96 124 215Z" fill="${c1}"/><path d="M-36 92 0 112 36 92 30 80-30 80Z" fill="${c2}"/><path d="M0 112V150" fill="none"/><circle cx="0" cy="126" r="3" fill="${T}"/></g>`;
  }
  // Agasalho do clube: zíper no meio e faixas nas cores do time.
  return `<g ${g5}><path d="M-124 215Q-120 96 0 92 120 96 124 215Z" fill="${c1}"/><path d="M-40 88Q0 104 40 88L36 110Q0 122-36 110Z" fill="${c2}"/><path d="M0 110V215" fill="none" stroke-width="4"/><path d="M-122 205Q-116 126-100 112M122 205Q116 126 100 112" fill="none" stroke="${c2}" stroke-width="12"/></g>`;
}

// ---------- o boneco ----------
export function svgAvatar(avEntrada, { cores = ['#185CB6', '#FFFFFF'], num = '', papel = 'jogador', classe = '' } = {}) {
  const av = completarAvatar(avEntrada);
  const pele = av.pele;
  const sombra = escurecer(pele, 0.86);
  const cab = CORES_CABELO[av.corCabelo];
  const sob = av.cabelo === 'careca' || av.cabelo === 'raspado' ? escurecer(cab === CORES_CABELO.platinado ? '#9A8A70' : cab, 0.9) : escurecer(cab, 0.85);
  const iris = CORES_OLHOS[av.olhos];
  const m = av.sexo === 'm';
  const rosto = m ? 'M-56-12Q-56-64 0-64 56-64 56-12V28Q54 88 0 90-54 88-56 28Z' : 'M-60-14Q-60-66 0-66 60-66 60-14V30Q58 92 0 94-58 92-60 30Z';
  const { tras, frente } = cabelo(av, cab);
  const olho = (x) => `<ellipse cx="${x}" cy="14" rx="${m ? 11 : 10}" ry="${m ? 12 : 11}" fill="#fff"/><circle cx="${x + 1}" cy="15" r="7.5" fill="${iris}"/><circle cx="${x + 1}" cy="15" r="3.6" fill="${T}"/><circle cx="${x + 4}" cy="11" r="2.4" fill="#fff"/>`;
  const cilios = m ? `<path d="M-37 4-44-2M37 4 44-2" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round"/>` : '';
  const sobrancelha = `<path d="M-40-6Q-26-${m ? 14 : 16}-12-8M12-8Q26-${m ? 14 : 16} 40-6" fill="none" stroke="${sob}" stroke-width="${m ? 5 : 7}" stroke-linecap="round"/>`;
  const acess = {
    faixa: `<path d="M-63-30Q0-46 63-30L62-18Q0-34-62-18Z" fill="${cores[1] === '#FFFFFF' || cores[1] === '#ffffff' ? '#F4F1FA' : cores[1]}" ${g5}/>`,
    brinco: `<circle cx="-62" cy="38" r="6" fill="#F6B73C" stroke="${T}" stroke-width="3"/><circle cx="62" cy="38" r="6" fill="#F6B73C" stroke="${T}" stroke-width="3"/>`,
    oculos: `<g fill="none" stroke="${T}" stroke-width="5"><circle cx="-24" cy="15" r="18" fill="#fff" fill-opacity=".18"/><circle cx="24" cy="15" r="18" fill="#fff" fill-opacity=".18"/><path d="M-6 13Q0 9 6 13M-42 12-58 6M42 12 58 6"/></g>`,
  }[av.acessorio] ?? '';
  return `<svg class="fb-avatar ${classe}" viewBox="-135 -125 270 335" aria-hidden="true">
    ${tras}
    ${roupa(av, papel, cores, num)}
    <g ${g5}><path d="M-22 70H22V104Q0 118-22 104Z" fill="${sombra}"/>
      <circle cx="-58" cy="18" r="13" fill="${pele}"/><circle cx="58" cy="18" r="13" fill="${pele}"/>
      <path d="${rosto}" fill="${pele}"/></g>
    ${m ? `<circle cx="-38" cy="44" r="9" fill="#E8826A" opacity=".35"/><circle cx="38" cy="44" r="9" fill="#E8826A" opacity=".35"/>` : ''}
    ${barba(av, cab, pele)}
    <g class="olhos">${olho(-24)}${olho(24)}</g>${cilios}
    ${sobrancelha}
    <path d="M-5 34Q0 40 5 34" fill="none" stroke="${escurecer(pele, 0.6)}" stroke-width="4" stroke-linecap="round"/>
    ${av.barba === 'cheia' ? '' : `<path d="M-16 ${av.barba === 'bigode' || av.barba === 'cavanhaque' ? 64 : 60}Q0 ${av.barba === 'bigode' || av.barba === 'cavanhaque' ? 74 : 72} 16 ${av.barba === 'bigode' || av.barba === 'cavanhaque' ? 64 : 60}" fill="none" stroke="${T}" stroke-width="5" stroke-linecap="round"/>`}
    ${frente}
    ${acess}
  </svg>`;
}

// ---------- editor ----------
// HTML do editor (prévia + escolhas). Os botões têm data-av="campo" e data-valor="valor"; quem usa trata o clique,
// atualiza o avatar e chama de novo.
export function editorAvatar(avEntrada, { papel = 'jogador', cores, num } = {}) {
  const av = completarAvatar(avEntrada);
  const chips = (campo, opcoes) => Object.entries(opcoes).map(([k, nome]) => `<button type="button" class="fb-chip" data-av="${campo}" data-valor="${k}" aria-pressed="${av[campo] === k}">${nome}</button>`).join('');
  const cores_ = (campo, lista) => Object.entries(lista).map(([k, cor]) => `<button type="button" class="fb-cor" data-av="${campo}" data-valor="${k}" aria-pressed="${av[campo] === k}" aria-label="${k}" style="--cor:${cor}"></button>`).join('');
  const peles = PELES.map((p, i) => `<button type="button" class="fb-cor" data-av="pele" data-valor="${p}" aria-pressed="${av.pele === p}" aria-label="Tom de pele ${i + 1}" style="--cor:${p}"></button>`).join('');
  return `<div class="fb-avatar-editor">
    <div class="fb-avatar-previa">${svgAvatar(av, { cores, num, papel })}<button type="button" class="fb-botao" data-av="sortear">Sortear</button></div>
    <div class="fb-avatar-opcoes">
      <p class="fb-rotulo">Quem é</p><div class="fb-chips">${chips('sexo', { h: 'Homem', m: 'Mulher' })}</div>
      <p class="fb-rotulo">Pele</p><div class="fb-chips">${peles}</div>
      <p class="fb-rotulo">Cabelo</p><div class="fb-chips">${chips('cabelo', CABELOS[av.sexo])}</div>
      <p class="fb-rotulo">Cor do cabelo</p><div class="fb-chips">${cores_('corCabelo', CORES_CABELO)}</div>
      ${av.sexo === 'h' ? `<p class="fb-rotulo">Barba</p><div class="fb-chips">${chips('barba', BARBAS)}</div>` : ''}
      <p class="fb-rotulo">Olhos</p><div class="fb-chips">${cores_('olhos', CORES_OLHOS)}</div>
      <p class="fb-rotulo">Acessório</p><div class="fb-chips">${chips('acessorio', ACESSORIOS)}</div>
      ${papel === 'treinador' ? `<p class="fb-rotulo">Roupa à beira do campo</p><div class="fb-chips">${chips('roupa', ROUPAS)}</div>` : ''}
    </div>
  </div>`;
}

// Aplica um clique do editor. Devolve o avatar novo (ou o mesmo, se o clique não era do editor).
export function mudarAvatar(av, campo, valor, rng = Math.random) {
  if (campo === 'sortear') return { ...avatarAleatorio(rng, av.sexo), roupa: av.roupa };
  const novo = { ...av, [campo]: valor };
  if (campo === 'sexo' && valor !== av.sexo) return completarAvatar({ ...avatarAleatorio(rng, valor), pele: av.pele, corCabelo: av.corCabelo, olhos: av.olhos, roupa: av.roupa });
  return completarAvatar(novo);
}

// Palavras que mudam com o sexo do avatar: g(av, 'o', 'a').
export const g = (av, masc, fem) => (av?.sexo === 'm' ? fem : masc);
