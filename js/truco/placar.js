// O histórico de quem joga, por adversário. Fica só no navegador da pessoa.
const ZERADO = { jogou: 0, venceu: 0, seguidas: 0, melhor: 0, maos: 0, maosVencidas: 0, envidos: 0, envidosVencidos: 0 };

// Aceita o formato antigo, que só tinha partidas e vitórias, e ignora o que não for número.
export function fichaDe(salvo) {
  const f = { ...ZERADO };
  for (const k of Object.keys(f)) if (Number.isSafeInteger(salvo?.[k]) && salvo[k] > 0) f[k] = salvo[k];
  f.venceu = Math.min(f.venceu, f.jogou);
  f.maosVencidas = Math.min(f.maosVencidas, f.maos);
  f.envidosVencidos = Math.min(f.envidosVencidos, f.envidos);
  return f;
}

// Chamado uma vez por mão, quando ela (ou a partida) acaba. Partida abandonada não conta como derrota.
export function anotar(salvo, partida) {
  const f = fichaDe(salvo);
  if (partida.vencedorMao !== null) {
    f.maos += 1;
    f.maosVencidas += Number(partida.vencedorMao === 0);
  }
  const envido = partida.resumo.find((r) => r.motivo === 'envido');
  if (envido) {
    f.envidos += 1;
    f.envidosVencidos += Number(envido.quem === 0);
  }
  if (partida.fase === 'fim_partida') {
    const ganhei = partida.vencedor === 0;
    f.jogou += 1;
    f.venceu += Number(ganhei);
    f.seguidas = ganhei ? f.seguidas + 1 : 0;
    f.melhor = Math.max(f.melhor, f.seguidas);
  }
  return f;
}

export const porcento = (parte, total) => (total ? Math.round((100 * parte) / total) : 0);
