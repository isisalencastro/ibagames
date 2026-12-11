# SEO Checklist por Página

Use este checklist sempre que criar ou alterar uma página pública.

## 1) Metatags obrigatórias

- [ ] `<title>` único e descritivo.
- [ ] `<meta name="description">` com 140-160 caracteres (referência).
- [ ] `<meta name="robots" content="index,follow">` quando indexável.
- [ ] Open Graph mínimo:
  - [ ] `og:title`
  - [ ] `og:description`
  - [ ] `og:type`
  - [ ] `og:url`
  - [ ] `og:image`
- [ ] Twitter cards mínimo:
  - [ ] `twitter:card`
  - [ ] `twitter:title`
  - [ ] `twitter:description`
  - [ ] `twitter:image`

### Exemplo mínimo (head)

```html
<title>Jogo da Velha online | Jogos IBA</title>
<meta name="description" content="Jogue jogo da velha contra a CPU, com placar e partidas rápidas direto no navegador.">
<link rel="canonical" href="https://isisalencastro.github.io/gametools/jogos/jogo-da-velha.html">
<meta property="og:title" content="Jogo da Velha online | Jogos IBA">
<meta property="og:description" content="Marque três casas em linha antes da CPU.">
<meta property="og:url" content="https://isisalencastro.github.io/gametools/jogos/jogo-da-velha.html">
<meta property="og:image" content="https://isisalencastro.github.io/gametools/assets/social-card.png">
<meta name="twitter:card" content="summary_large_image">
```

### Observações para o projeto Jogos IBA

- A faixa de 140-160 caracteres em `description` é uma referência; em páginas específicas, pode variar para manter
  clareza do conteúdo.
- As imagens de compartilhamento (1200x630) saem de `node scripts/gerar_capas.mjs`: `assets/social-card.png` para
  home e catálogo e `assets/img/capa-<jogo>.png` para cada jogo.

## 2) Canonical e URL

- [ ] `canonical` aponta para a versão preferida da própria página.
- [ ] URL final é estável (evitar mudanças frequentes de slug).
- [ ] Consistência entre:
  - [ ] canonical
  - [ ] `og:url`
  - [ ] entrada correspondente no `sitemap.xml`

## 3) Sitemap e indexação

- [ ] URL adicionada no `sitemap.xml`.
- [ ] `robots.txt` referencia sitemap correto.
- [ ] Nova página acessível por link interno (catálogo ou home).

### Exemplo de entrada no sitemap

```xml
<url>
  <loc>https://isisalencastro.github.io/gametools/jogos/jogo-da-velha.html</loc>
  <changefreq>weekly</changefreq>
  <priority>0.8</priority>
</url>
```

## 4) Conteúdo mínimo por página

Para reduzir thin content, garantir:

- [ ] 1 heading principal (`h1`) claro.
- [ ] 1 parágrafo introdutório explicando como se joga.
- [ ] Instruções de uso (passo a passo curto).
- [ ] Seção de resultado/feedback.
- [ ] FAQ com 2+ perguntas objetivas.
- [ ] Link de contexto para outra página relacionada.

## 5) Qualidade semântica e UX

- [ ] Hierarquia de headings coerente (`h1` -> `h2` -> `h3`).
- [ ] Labels e textos compreensíveis.
- [ ] Tempo de carregamento aceitável (sem assets desnecessários).
- [ ] Contraste medido: 4.5:1 em texto pequeno, 3:1 em texto grande e elemento gráfico.
- [ ] Conteúdo legível em mobile sem zoom horizontal.

## 6) Validação final (exemplo prático)

Fluxo recomendado antes do merge:

1. Validar tags no HTML da página nova.
2. Conferir atualização de `sitemap.xml` e `robots.txt`.
3. Executar `npm run lint`.
4. Revisar preview local via `python3 -m http.server 8080`.

Comando útil:

```bash
npm run lint
```
