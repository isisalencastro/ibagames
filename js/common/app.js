// Casca das páginas de jogo: o jogo ocupa a aba inteira, com barra no topo, abas e o menu lateral.
// Só age em página com #app-menu. O menu fecha com Esc, com o botão Fechar, tocando fora dele
// ou depois de qualquer ação lá dentro (menos as que só ligam e desligam, marcadas com data-fica).

function initMenu() {
  const menu = document.getElementById('app-menu');
  const botao = document.getElementById('app-menu-botao');
  const fundo = document.getElementById('app-menu-fundo');
  if (!menu || !botao) return;

  let antes = null;
  const abrir = () => {
    antes = document.activeElement;
    menu.hidden = false;
    if (fundo) fundo.hidden = false;
    botao.setAttribute('aria-expanded', 'true');
    document.body.classList.add('app-menu-aberto');
    menu.querySelector('button, a')?.focus();
  };
  const fechar = (devolverFoco = true) => {
    if (menu.hidden) return;
    menu.hidden = true;
    if (fundo) fundo.hidden = true;
    botao.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('app-menu-aberto');
    if (devolverFoco) (antes ?? botao).focus?.({ preventScroll: true });
  };

  botao.addEventListener('click', () => (menu.hidden ? abrir() : fechar()));
  fundo?.addEventListener('click', () => fechar());
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fechar(); });
  menu.addEventListener('click', (e) => {
    const alvo = e.target.closest('button, a');
    if (!alvo || alvo.hasAttribute('data-fica')) return;
    // A ação roda primeiro (o próprio jogo escuta o clique); o menu fecha logo depois.
    setTimeout(() => fechar(!alvo.matches('[data-regras], [data-placar]')), 0);
  });
  window.fecharMenuDoApp = fechar;
}

// Tela cheia de verdade (sem as barras do navegador), onde o navegador deixa.
function initTelaCheia() {
  const botoes = [...document.querySelectorAll('[data-tela-cheia]')];
  if (!botoes.length) return;
  const raiz = document.documentElement;
  if (!raiz.requestFullscreen) { botoes.forEach((b) => { b.hidden = true; }); return; }
  const atualizar = () => {
    const ligada = !!document.fullscreenElement;
    botoes.forEach((b) => {
      b.setAttribute('aria-pressed', String(ligada));
      const rotulo = ligada ? 'Sair da tela cheia' : 'Tela cheia';
      if (b.dataset.telaCheia === 'icone') b.setAttribute('aria-label', rotulo); else b.textContent = rotulo;
    });
  };
  botoes.forEach((b) => b.addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen?.(); else raiz.requestFullscreen().catch(() => {});
  }));
  document.addEventListener('fullscreenchange', atualizar);
  atualizar();
}

export function initApp() {
  if (!document.getElementById('app-menu')) return;
  initMenu();
  initTelaCheia();
}
