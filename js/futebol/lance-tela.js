// Tela do lance jogável: desenha o campo em canvas e traduz toque e arraste em comandos do motor
// (js/futebol/lance.js). jogarLance() devolve uma Promise com o fim do lance, ou null se a pessoa
// preferir decidir pelos botões.
import {
  CAMPO, VISTA, atualizar, chutar, controlado, criarLance, mirarCorrida, tocar,
} from './lance.js?v=7d34d1a9';

const INSTRUCOES = {
  ataque: [
    ['Toque num companheiro', 'passe'],
    ['Toque no campo', 'conduz a bola até lá'],
    ['Arraste', 'chuta: quanto mais longo, mais forte'],
    ['Arraste em curva', 'a bola faz a curva'],
  ],
  defesa: [
    ['Toque ou arraste', 'você corre até lá'],
    ['Toque no atacante', 'dá o bote, se estiver colado'],
    ['Dica', 'fique entre ele e o gol'],
  ],
  falta: [
    ['Arraste', 'chuta: quanto mais longo, mais forte'],
    ['Arraste em curva', 'a bola faz a curva e passa a barreira'],
    ['Força demais', 'a bola vai por cima'],
  ],
  penalti: [
    ['Arraste para o canto', 'quanto mais longo, mais forte'],
    ['Força demais', 'a bola vai por cima'],
  ],
};

const RESULTADO_PLACA = {
  gol: ['GOL!', 'bom'], assist: ['GOL! Assistência sua', 'bom'], golCompanheiro: ['GOL!', 'bom'],
  corte: ['Bola recuperada', 'bom'], segurou: ['Ataque parado', 'bom'], foraDeles: ['Ufa! Pra fora', 'bom'],
  defesa: ['Defendeu!', 'ruim'], fora: ['Pra fora', 'ruim'], bloqueado: ['Bloqueado', 'ruim'], barreira: ['Na barreira', 'ruim'],
  perdeu: ['Perdeu a bola', 'ruim'], tempo: ['A jogada morreu', 'ruim'], salvo: ['O goleiro salva', 'ruim'],
  golSofrido: ['Gol deles', 'ruim'], penaltiContra: ['Pênalti contra', 'ruim'],
};

// Placa do fim do lance. Quando quem terminou a jogada foi um companheiro, a placa diz o nome dele.
function textoDaPlaca(fim) {
  const [txt, tipo] = RESULTADO_PLACA[fim.resultado] ?? [fim.texto, 'ruim'];
  const extra = fim.texto === txt ? '' : fim.texto;
  const nome = fim.quem && !fim.quem.eu && fim.quem.nome ? fim.quem.nome.split(' ')[0] : '';
  if (fim.resultado === 'gol') return [fim.golaco ? 'GOLAÇO!' : 'GOL!', tipo, ''];
  if (fim.resultado === 'assist') return [nome ? `GOL de ${nome}!` : 'GOL!', tipo, 'Assistência sua'];
  if (fim.resultado === 'golCompanheiro') return [nome ? `GOL de ${nome}!` : 'GOL do time!', tipo, ''];
  if (!nome) return [txt, tipo, extra];
  const deles = { defesa: `Chute de ${nome}`, fora: `Chute de ${nome}`, bloqueado: `Chute de ${nome}`, barreira: `Cobrança de ${nome}`,
    perdeu: `${nome} perdeu a bola`, tempo: `${nome} segurou demais` }[fim.resultado];
  return deles ? [txt, tipo, extra ? `${deles}. ${extra}` : `${deles}.`] : [txt, tipo, extra];
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function corDistante(a, b) {
  const rgb = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const [x, y] = [rgb(a), rgb(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) > 120;
}

// opcoes: { cfg (para criarLance), min, texto, cores: { nos: [c1, c2], eles: [c1, c2] }, reduzir, rng, podeDecidir }
export function jogarLance(opcoes) {
  return new Promise((resolver) => {
    const { cfg, reduzir } = opcoes;
    const L = criarLance(cfg, opcoes.rng);
    const nos = opcoes.cores.nos;
    let eles = opcoes.cores.eles;
    if (!corDistante(nos[0], eles[0])) eles = corDistante(nos[0], eles[1]) ? [eles[1], eles[0]] : ['#f4f4f4', '#1d1b2c'];

    const raiz = document.createElement('div');
    raiz.className = 'fb-lance';
    raiz.setAttribute('role', 'dialog');
    raiz.setAttribute('aria-modal', 'true');
    raiz.setAttribute('aria-label', 'Lance da partida');
    raiz.innerHTML = `
      <div class="fb-lance-topo">
        <p><b>${esc(opcoes.min)}'</b> ${esc(opcoes.texto)}</p>
        <div class="fb-lance-tempo" aria-hidden="true"><i></i></div>
      </div>
      <canvas class="fb-lance-campo" aria-label="Campo do lance"></canvas>
      <p class="fb-lance-aviso" aria-live="polite"></p>
      <div class="fb-lance-inicio">
        <div class="fb-lance-cartao">
          <p class="fb-lance-rotulo">Lance de ${esc(cfg.eu.nome)}</p>
          <h3>${esc(opcoes.texto)}</h3>
          <dl>${INSTRUCOES[cfg.cenario].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
          <button type="button" class="fb-botao fb-principal fb-largo" data-lance="jogar">Jogar o lance</button>
          ${opcoes.podeDecidir ? '<button type="button" class="fb-botao fb-largo" data-lance="decidir">Prefiro decidir nos botões</button>' : ''}
        </div>
      </div>
      <div class="fb-lance-placa" hidden></div>`;
    document.body.append(raiz);
    const canvas = raiz.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    const barra = raiz.querySelector('.fb-lance-tempo i');
    const aviso = raiz.querySelector('.fb-lance-aviso');
    const placa = raiz.querySelector('.fb-lance-placa');
    const inicio = raiz.querySelector('.fb-lance-inicio');
    raiz.querySelector('[data-lance="jogar"]').focus({ preventScroll: true });

    // ---------- enquadramento ----------
    const vista = VISTA[cfg.cenario];
    let W = 0; let H = 0; let s = 1; let ox = 0; let oy = 0; let dpr = 1;
    function medir() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      // No celular em pé, mostrar o campo inteiro de lado a lado deixa tudo minúsculo: a câmera mostra
      // uns 32 m de largura e acompanha a bola. No computador cabe a vista toda.
      const vw = vista.x1 - vista.x0;
      const vh = vista.y1 - vista.y0;
      s = Math.min(H / vh, Math.max(W / vw, W / 32));
      oy = -vista.y0 * s + Math.max(0, Math.min(10, (H - vh * s) / 2));
      camera(true);
    }
    let camX = null;
    function camera(pular = false) {
      const vw = vista.x1 - vista.x0;
      const meia = W / s / 2;
      let alvo;
      if (meia * 2 >= vw) alvo = (vista.x0 + vista.x1) / 2;
      else alvo = Math.max(vista.x0 + meia, Math.min(vista.x1 - meia, L.bola.x));
      camX = pular || camX === null ? alvo : camX + (alvo - camX) * 0.08;
      ox = W / 2 - camX * s;
    }
    const tela = (x, y) => [ox + x * s, oy + y * s];
    const mundo = (px, py) => ({ x: (px - ox) / s, y: (py - oy) / s });
    const obs = new ResizeObserver(() => { medir(); desenhar(); });
    obs.observe(canvas);
    medir();

    // ---------- desenho ----------
    let pulso = 0;
    let toqueMarca = null;
    let mira = null; // { pts: [[x,y]...] } em pixels, durante o arraste

    function desenharCampo() {
      ctx.fillStyle = '#1b6b37';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#1f7a40';
      for (let y = -10; y < 80; y += 10) {
        const [, a] = tela(0, y); const [, b] = tela(0, y + 5);
        ctx.fillRect(0, a, W, b - a);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(1.5, 0.12 * s);
      const linha = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = tela(x, y); if (i) ctx.lineTo(a, b); else ctx.moveTo(a, b); }); ctx.stroke(); };
      linha([[0, 80], [0, 0], [68, 0], [68, 80]]);
      linha([[CAMPO.area.x0, 0], [CAMPO.area.x0, CAMPO.area.y], [CAMPO.area.x1, CAMPO.area.y], [CAMPO.area.x1, 0]]);
      linha([[CAMPO.pequena.x0, 0], [CAMPO.pequena.x0, CAMPO.pequena.y], [CAMPO.pequena.x1, CAMPO.pequena.y], [CAMPO.pequena.x1, 0]]);
      const [mx, my] = tela(34, CAMPO.marca);
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(mx, my, Math.max(2, 0.22 * s), 0, Math.PI * 2); ctx.fill();
      const ang = Math.asin((CAMPO.area.y - CAMPO.marca) / 9.15);
      ctx.beginPath(); ctx.arc(mx, my, 9.15 * s, ang, Math.PI - ang); ctx.stroke();
      // Gol com rede.
      const [g0, gy0] = tela(CAMPO.trave[0], -2.2); const [g1, gy1] = tela(CAMPO.trave[1], 0);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(g0, gy0, g1 - g0, gy1 - gy0);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1;
      for (let x = g0; x <= g1; x += Math.max(5, 0.5 * s)) { ctx.beginPath(); ctx.moveTo(x, gy0); ctx.lineTo(x, gy1); ctx.stroke(); }
      for (let y = gy0; y <= gy1; y += Math.max(5, 0.5 * s)) { ctx.beginPath(); ctx.moveTo(g0, y); ctx.lineTo(g1, y); ctx.stroke(); }
      ctx.restore();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(3, 0.25 * s);
      ctx.beginPath(); ctx.moveTo(g0, gy1); ctx.lineTo(g0, gy0); ctx.lineTo(g1, gy0); ctx.lineTo(g1, gy1); ctx.stroke();
    }

    function desenharJogador(j, ctrl) {
      const [x, y] = tela(j.x, j.y);
      const r = Math.max(9, 0.95 * s);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      // Sombra comprida para baixo e para a esquerda: o sol está no canto de cima, à direita.
      ctx.beginPath(); ctx.ellipse(x - r * 0.7, y + r * 0.75, r * 1.5, r * 0.55, -0.6, 0, Math.PI * 2); ctx.fill();
      let [c1, c2] = j.lado === 'nos' ? nos : eles;
      if (j.papel === 'gol') [c1, c2] = j.lado === 'nos' ? ['#38c4ff', '#0b2a3a'] : ['#ffd23f', '#1d1b2c'];
      if (j.id === 'eu' || ctrl) {
        const pr = r + 4 + (reduzir ? 0 : Math.sin(pulso * 6) * 2);
        ctx.strokeStyle = j.id === 'eu' ? '#ffffff' : '#ffbd59';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, pr, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = j.caido > 0 ? 0.55 : 1;
      ctx.fillStyle = c1;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 2.5; ctx.strokeStyle = c2; ctx.stroke();
      ctx.globalAlpha = 1;
      if (j.num !== '') {
        ctx.fillStyle = c2;
        ctx.font = `800 ${Math.round(r * 0.95)}px Archivo, Inter, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(j.num), x, y + 1);
      }
      if (j.nome && (j.id === 'eu' || (ctrl && j.lado === 'nos'))) {
        const nome = String(j.nome).split(' ')[0];
        ctx.font = '800 13px Inter, sans-serif';
        const w = ctx.measureText(nome).width + 12;
        ctx.fillStyle = j.id === 'eu' ? 'rgba(0,0,0,0.6)' : '#ffbd59';
        ctx.beginPath(); ctx.roundRect(x - w / 2, y - r - 26, w, 19, 6); ctx.fill();
        ctx.fillStyle = j.id === 'eu' ? '#fff' : '#1d1b2c'; ctx.textBaseline = 'middle';
        ctx.fillText(nome, x, y - r - 16);
      }
    }

    function trajetoria(dx, dy, forca, curva) {
      // Prévia sem o erro do chute: onde a bola iria se saísse perfeita.
      const v0 = 13 + forca * 19;
      const d = Math.hypot(dx, dy) || 1;
      let vx = (dx / d) * v0; let vy = (dy / d) * v0;
      let { x, y } = L.bola;
      const k = curva * (cfg.cenario === 'falta' ? 7 : 5);
      const pts = [[x, y]];
      for (let i = 0; i < 70 && y > -1; i++) {
        const dt = 1 / 60 * 1.5;
        const v = Math.hypot(vx, vy);
        const px = -vy / v; const py = vx / v;
        vx += px * k * dt; vy += py * k * dt;
        x += vx * dt; y += vy * dt;
        pts.push([x, y]);
      }
      return pts;
    }

    function lerArraste() {
      const pts = mira.pts;
      const [ax, ay] = pts[0]; const [bx, by] = pts[pts.length - 1];
      const dx = bx - ax; const dy = by - ay;
      const len = Math.hypot(dx, dy) || 1;
      let desvio = 0;
      for (const [px, py] of pts) {
        const lado = ((px - ax) * -dy + (py - ay) * dx) / len;
        if (Math.abs(lado) > Math.abs(desvio)) desvio = lado;
      }
      const forca = Math.min(1, Math.max(0.15, len / (Math.min(W, H) * 0.45)));
      const curva = Math.max(-1, Math.min(1, (desvio / len) * 3.2));
      return { dx, dy, forca, curva, len };
    }

    function desenhar() {
      if (!mira) camera();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      desenharCampo();
      const ctrl = controlado(L);
      // Companheiros que podem receber: anel tracejado.
      if (ctrl && cfg.cenario === 'ataque' && !mira) {
        ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
        for (const j of L.jog) {
          if (j.lado !== 'nos' || j === ctrl) continue;
          const [x, y] = tela(j.x, j.y);
          ctx.beginPath(); ctx.arc(x, y, Math.max(9, 0.95 * s) + 9, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      if (toqueMarca && toqueMarca.t > 0) {
        const [x, y] = tela(toqueMarca.x, toqueMarca.y);
        ctx.strokeStyle = `rgba(255,255,255,${toqueMarca.t})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x, y, 14 - toqueMarca.t * 6, 0, Math.PI * 2); ctx.stroke();
      }
      // Alvo da corrida na defesa.
      if (cfg.cenario === 'defesa' && L.alvoEu) {
        const [x, y] = tela(L.alvoEu.x, L.alvoEu.y);
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - 6, y - 6); ctx.lineTo(x + 6, y + 6); ctx.moveTo(x + 6, y - 6); ctx.lineTo(x - 6, y + 6); ctx.stroke();
      }
      const ordem = [...L.jog].sort((a, b) => a.y - b.y);
      for (const j of ordem) desenharJogador(j, j === ctrl && j.id !== 'eu');
      // Bola (sobe um pouco quando vai por cima).
      const b = L.bola;
      const [bx, by] = tela(b.x, b.y);
      const alto = b.tipo === 'chute' && (b.alto || b.levantou) ? Math.min(14, Math.hypot(b.x - (b.origem?.x ?? b.x), b.y - (b.origem?.y ?? b.y)) * 1.1) : 0;
      const rb = Math.max(5, 0.42 * s);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.beginPath(); ctx.ellipse(bx + 2, by + 3, rb, rb * 0.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1d1b2c'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(bx, by - alto, rb + alto * 0.12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1d1b2c';
      ctx.beginPath(); ctx.arc(bx, by - alto, rb * 0.38, 0, Math.PI * 2); ctx.fill();
      // Cinema: sol baixo no canto de cima e bordas escurecidas. A mira vem depois, por cima, nítida.
      const sol = ctx.createRadialGradient(W * 0.85, -H * 0.08, 0, W * 0.85, -H * 0.08, Math.max(W, H) * 0.9);
      sol.addColorStop(0, 'rgba(255,205,130,0.32)');
      sol.addColorStop(1, 'rgba(255,205,130,0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = sol; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      const vin = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.45, Math.max(W, H) * 0.75);
      vin.addColorStop(0, 'rgba(0,0,0,0)');
      vin.addColorStop(1, 'rgba(8,14,6,0.5)');
      ctx.fillStyle = vin; ctx.fillRect(0, 0, W, H);
      // Mira do chute.
      if (mira && mira.chute) {
        const { dx, dy, forca, curva } = lerArraste();
        const pts = trajetoria(dx, dy, forca, curva);
        ctx.setLineDash([7, 6]); ctx.lineWidth = 3;
        ctx.strokeStyle = forca > 0.86 ? '#ff7a6b' : '#ffbd59';
        ctx.beginPath();
        pts.forEach(([x, y], i) => { const [a, c] = tela(x, y); if (i) ctx.lineTo(a, c); else ctx.moveTo(a, c); });
        ctx.stroke(); ctx.setLineDash([]);
        // Força: arco em volta da bola.
        ctx.lineWidth = 5; ctx.strokeStyle = forca > 0.86 ? '#ff7a6b' : '#7ed957';
        ctx.beginPath(); ctx.arc(bx, by, rb + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * forca); ctx.stroke();
      }
      barra.style.width = `${Math.max(0, 1 - L.t / L.duracao) * 100}%`;
    }

    // ---------- toque e arraste ----------
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let ativo = false;
    canvas.addEventListener('pointerdown', (e) => {
      if (!rodando || L.fim) return;
      canvas.setPointerCapture(e.pointerId);
      mira = { pts: [pos(e)], chute: false };
      ativo = true;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!ativo || !mira) return;
      const p = pos(e);
      mira.pts.push(p);
      const [ax, ay] = mira.pts[0];
      const longe = Math.hypot(p[0] - ax, p[1] - ay) > 14;
      if (!longe) return;
      if (cfg.cenario === 'defesa') { const m = mundo(...p); mirarCorrida(L, m.x, m.y); return; }
      if (controlado(L)) mira.chute = true;
    });
    const soltar = (e) => {
      if (!ativo) return;
      ativo = false;
      const p = pos(e);
      const [ax, ay] = mira.pts[0];
      const curto = Math.hypot(p[0] - ax, p[1] - ay) <= 14;
      if (curto) {
        const m = mundo(...p);
        tocar(L, m.x, m.y);
        toqueMarca = { ...m, t: 1 };
      } else if (mira.chute && controlado(L)) {
        mira.pts.push(p);
        const { dx, dy, forca, curva } = lerArraste();
        chutar(L, dx / s, dy / s, forca, curva);
      }
      mira = null;
    };
    canvas.addEventListener('pointerup', soltar);
    canvas.addEventListener('pointercancel', () => { ativo = false; mira = null; });

    // ---------- relógio ----------
    let rodando = false;
    let raf = 0;
    let ultimo = 0;
    let sobra = 0;
    let fimEm = null;
    function quadro(agora) {
      const dt = Math.min(0.05, (agora - ultimo) / 1000);
      ultimo = agora;
      pulso += dt;
      if (toqueMarca) toqueMarca.t -= dt * 2;
      sobra += dt;
      while (sobra >= 1 / 60) { atualizar(L, 1 / 60); sobra -= 1 / 60; }
      if (L.avisoT > 0) aviso.textContent = L.aviso; else if (aviso.textContent) aviso.textContent = '';
      desenhar();
      if (L.fim && fimEm === null) {
        fimEm = agora;
        const [txt, tipo, sub] = textoDaPlaca(L.fim);
        placa.innerHTML = `<strong>${esc(txt)}</strong><span>${esc(sub)}</span>`;
        placa.className = `fb-lance-placa fb-lance-${tipo}`;
        placa.hidden = false;
      }
      if (fimEm !== null && agora - fimEm > (reduzir ? 1100 : 1700)) { fechar(L.fim); return; }
      raf = requestAnimationFrame(quadro);
    }
    function comecar() {
      inicio.remove();
      rodando = true;
      ultimo = performance.now();
      raf = requestAnimationFrame(quadro);
      canvas.focus?.();
    }
    function fechar(fim) {
      cancelAnimationFrame(raf);
      obs.disconnect();
      raiz.remove();
      resolver(fim);
    }
    raiz.querySelector('[data-lance="jogar"]').addEventListener('click', comecar);
    raiz.querySelector('[data-lance="decidir"]')?.addEventListener('click', () => fechar(null));
    // Para o teste automático e para quem usa teclado no computador: Enter começa.
    raiz.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !rodando && opcoes.podeDecidir) fechar(null); });
    // Expõe o lance para testes no navegador.
    raiz.lance = L;
    desenhar();
  });
}
