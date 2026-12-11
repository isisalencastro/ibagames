// Como a máquina decide. Entra só a visão dela (visaoDe), nunca as suas cartas.
// Ela imagina muitas mãos possíveis para você, joga cada uma até o fim e aposta pela média.
import {
  APOSTAS_TRUCO, baralho, forca, mesmaCarta, pontosEnvido, pontosFlor, temFlor, vencedorMao, vencedorRodada,
} from './regras.js';

// aposta/aceita/sobe são chances de ganhar a partir das quais ela age; blefe é a chance de apostar sem ter.
export const PERFIS = {
  nico: { amostras: 16, distracao: 0.55, aposta: 0.86, aceita: 0.62, sobe: 0.97, blefe: 0.02 },
  bento: { amostras: 90, distracao: 0, aposta: 0.64, aceita: 0.4, sobe: 0.82, blefe: 0.07 },
  zila: { amostras: 140, distracao: 0, aposta: 0.57, aceita: 0.34, sobe: 0.74, blefe: 0.2 },
};

// Prepara uma vez o que é público e devolve uma função que imagina uma mão possível do outro.
function imaginador(v, sorteio) {
  const jogadas = v.rodadas.map((r) => r.cartas[1 - v.eu]).filter(Boolean);
  const vistas = [...v.iniciais, ...jogadas];
  const livres = baralho().filter((c) => !vistas.some((x) => mesmaCarta(x, c)));
  const meuEnvido = pontosEnvido(v.iniciais);
  const combina = (tres) => {
    const flor = temFlor(tres);
    if ((v.outro.flor && !flor) || (v.outro.semFlor && flor)) return false;
    if (v.outro.envido !== null) return pontosEnvido(tres) === v.outro.envido;
    return !(v.outro.disseSaoBoas && pontosEnvido(tres) > meuEnvido);
  };
  return () => {
    let tres = [];
    for (let t = 0; t < 400; t += 1) {
      const resto = [...livres];
      tres = [...jogadas];
      while (tres.length < 3) tres.push(resto.splice(Math.floor(sorteio() * resto.length), 1)[0]);
      if (combina(tres)) break;
    }
    return { tres, naMao: tres.slice(jogadas.length) };
  };
}

// Com as duas mãos abertas, quem ganha se os dois jogarem certo? 1 = eu.
function resolver(minhas, dele, resultados, abre, naMesa, vez, v) {
  const tentar = (cartas, quem) => {
    const ganhou = quem === v.eu ? 1 : 0;
    for (let i = 0; i < cartas.length; i += 1) {
      if (jogar(cartas, i, quem, minhas, dele, resultados, abre, naMesa, v) === ganhou) return ganhou;
    }
    return 1 - ganhou;
  };
  return vez === v.eu ? tentar(minhas, vez) : tentar(dele, vez);
}

function jogar(cartas, i, quem, minhas, dele, resultados, abre, naMesa, v) {
  const sobra = cartas.filter((_, x) => x !== i);
  const m = quem === v.eu ? sobra : minhas;
  const d = quem === v.eu ? dele : sobra;
  if (!naMesa) return resolver(m, d, resultados, abre, cartas[i], 1 - quem, v);
  const par = quem === 0 ? [cartas[i], naMesa] : [naMesa, cartas[i]];
  const r = vencedorRodada(par);
  const novos = [...resultados, r];
  const fim = vencedorMao(novos, v.mao);
  if (fim !== null) return fim === v.eu ? 1 : 0;
  const proximo = r === -1 ? abre : r;
  return resolver(m, d, novos, proximo, null, proximo, v);
}

function situacao(v) {
  const atual = v.rodadas[v.rodadas.length - 1];
  return {
    resultados: v.rodadas.filter((r) => r.vencedor !== null).map((r) => r.vencedor),
    abre: atual.abre,
    minhaNaMesa: atual.cartas[v.eu],
    deleNaMesa: atual.cartas[1 - v.eu],
  };
}

function chanceDaMao(v, perfil, sorteio) {
  const s = situacao(v);
  const imaginar = imaginador(v, sorteio);
  let soma = 0;
  for (let t = 0; t < perfil.amostras; t += 1) {
    const { naMao } = imaginar();
    if (s.minhaNaMesa) soma += resolver(v.cartas, naMao, s.resultados, s.abre, s.minhaNaMesa, 1 - v.eu, v);
    else soma += resolver(v.cartas, naMao, s.resultados, s.abre, s.deleNaMesa, v.eu, v);
  }
  return soma / perfil.amostras;
}

function escolherCarta(v, perfil, sorteio) {
  if (v.cartas.length === 1) return 0;
  if (sorteio() < perfil.distracao) return Math.floor(sorteio() * v.cartas.length);
  const s = situacao(v);
  const soma = v.cartas.map(() => 0);
  const imaginar = imaginador(v, sorteio);
  for (let t = 0; t < perfil.amostras; t += 1) {
    const { naMao } = imaginar();
    v.cartas.forEach((_, i) => {
      soma[i] += jogar(v.cartas, i, v.eu, v.cartas, naMao, s.resultados, s.abre, s.deleNaMesa, v);
    });
  }
  // Entre cartas que rendem quase o mesmo, gasta a mais fraca.
  const teto = Math.max(...soma) - perfil.amostras * 0.02;
  const ordem = v.cartas.map((c, i) => ({ i, f: forca(c) })).sort((a, b) => a.f - b.f);
  return ordem.find(({ i }) => soma[i] >= teto).i;
}

function chanceDePontos(v, perfil, sorteio, contar) {
  const meus = contar(v.iniciais);
  const imaginar = imaginador(v, sorteio);
  let soma = 0;
  for (let t = 0; t < perfil.amostras; t += 1) {
    const dele = contar(imaginar().tres);
    if (meus > dele || (meus === dele && v.mao === v.eu)) soma += 1;
  }
  return soma / perfil.amostras;
}

export function decidir(v, perfil, sorteio) {
  const pode = (a) => v.acoes.includes(a);
  const o = 1 - v.eu;
  const eleFechaCom = (valor) => v.pontos[o] + valor >= v.alvo;

  if (pode('flor')) return 'flor';

  if (v.florPendente) {
    const p = chanceDePontos(v, perfil, sorteio, pontosFlor);
    if (pode('contraflor_resto') && p > 0.9) return 'contraflor_resto';
    if (pode('contraflor') && p > 0.5) return 'contraflor';
    if (pode('quero') && (p > perfil.aceita || eleFechaCom(4))) return 'quero';
    if (eleFechaCom(4)) return 'contraflor';
    return 'achico';
  }

  if (v.envido.pendente !== null) {
    const p = chanceDePontos(v, perfil, sorteio, pontosEnvido);
    if (eleFechaCom(v.envido.recusado)) return pode('falta_envido') && p > 0.5 ? 'falta_envido' : 'quero';
    if (p > 0.95 && pode('falta_envido')) return 'falta_envido';
    if (p > perfil.sobe && pode('real_envido')) return 'real_envido';
    // Aposta alta pede mão melhor.
    const cautela = v.envido.aceito > 4 ? 0.15 : 0.06;
    return p > perfil.aceita + cautela ? 'quero' : 'nao_quero';
  }

  if (pode('envido')) {
    const p = chanceDePontos(v, perfil, sorteio, pontosEnvido);
    if (p > perfil.aposta || sorteio() < perfil.blefe * 0.6) {
      return p > 0.9 && sorteio() < 0.5 ? 'real_envido' : 'envido';
    }
  }

  const proxima = APOSTAS_TRUCO.find(pode);
  const p = chanceDaMao(v, perfil, sorteio);

  if (v.truco.pendente) {
    const { nivel } = v.truco.pendente;
    if (proxima && p > perfil.sobe) return proxima;
    if (eleFechaCom(nivel - 1)) return 'quero';
    // Blefe de volta só enquanto ainda há carta para assustar.
    if (proxima && p > 0.15 && v.cartas.length > 1 && sorteio() < perfil.blefe * 0.3) return proxima;
    return p > perfil.aceita + (nivel - 2) * 0.06 ? 'quero' : 'nao_quero';
  }

  // Se a mão já fecha a partida no valor atual, não há por que subir.
  if (proxima && v.pontos[v.eu] + v.truco.valor < v.alvo) {
    const minimo = perfil.aposta + (v.truco.valor - 1) * 0.08;
    const blefa = p > 0.05 && sorteio() < perfil.blefe * (v.truco.valor === 1 ? 0.5 : 0.2);
    // Com mão muito forte ela às vezes fica quieta, para não entregar.
    if (blefa || (p > minimo && sorteio() < 0.75)) return proxima;
  }

  return { tipo: 'carta', i: escolherCarta(v, perfil, sorteio) };
}
