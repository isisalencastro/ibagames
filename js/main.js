// Bootstrap principal: inicializa módulos por domínio conforme elementos disponíveis na página.
import { initMobileMenu } from './common/mobile-menu.js?v=4f74953e';
import { initThemeToggle } from './common/theme.js?v=87262bde';
import { initMotion } from './common/motion.js?v=852e012f';
import { initApp } from './common/app.js?v=71909a42';

initThemeToggle();
initMobileMenu();
initMotion();
initApp();

// Licao de 28/09/2026, e ela custou caro: ao apagar um jogo, apague tambem o import dele.
// Import de arquivo inexistente derruba o modulo INTEIRO, e com ele o tema, o menu do
// celular e o filtro do catalogo, em todas as paginas. Nao aparece na tela: a pagina
// segue bonita e os botoes simplesmente nao respondem.
