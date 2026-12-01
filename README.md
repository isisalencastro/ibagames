# IBA Games

🇺🇸 English · 🇧🇷 [Leia em português](README.pt-BR.md)

**Live:** [isisalencastro.github.io/ibagames](https://isisalencastro.github.io/ibagames/)

A web platform of daily mini games built with plain HTML, CSS and JavaScript, focused on simplicity, performance and
static deployment. The game interface is in Brazilian Portuguese.

## Highlights

- **Three daily puzzles**, each with a pre-generated year (400 days) of boards.
- **Rule-based validation**: the game checks the rules, not a stored answer key, so any valid solution wins.
- **Independently verified data**: every year file is re-checked by a second solver written from scratch in another
  language (Python generator → Node.js checker). 400 days with a unique solution, 12,852 equations cross-checked.
- **Measured accessibility**: a script reads the design tokens and fails the build below 4.5:1 text contrast or 3:1
  UI contrast, in both light and dark themes.
- **No backend, no framework**: a static multi-page app with self-hosted fonts and a small JavaScript budget.

## Product vision

**IBA Games** is a catalog of short games for 1 to 5 minute sessions, with three published daily games:
O Nó do dia (The Daily Knot), A Conta do dia (The Daily Equation) and O Retângulo do dia (The Daily Rectangle).

The product is games only. The history of what left the scope lives in `CHANGELOG.md`.

### Goals

- A smooth experience with no backend dependency.
- Easy organic indexing (technical SEO plus minimal content per page).
- Low operating cost as a static site.
- A low learning curve for new contributors to publish new games.

### Audience

- People who want a quick game in the browser without installing anything.
- Mobile users who prefer lightweight pages.
- Beginner contributors who want to practice HTML/CSS/JS in production.

## Architecture

The project follows a **static multi-page app (MPA)** pattern:

- Each game has its own HTML page.
- Scripts are organized by domain (`js/games`, `js/common`).
- Styles are centralized in `styles.css`, with color tokens in `:root`.
- Technical SEO with `robots.txt` and `sitemap.xml`.

### Navigation flow

1. `index.html` shows the overview and three featured games.
2. `jogos.html` lists every game with category filter and search.
3. The user opens the chosen game page.
4. All interaction runs in the browser (no required external API).

### Principles

- **Progressive enhancement**: main content must work with minimal JS.
- **Simple per-page components**: each game encapsulates its behavior.
- **Shared utilities**: helpers in `js/common` to avoid duplication.
- **SEO first**: metadata, canonical URLs and sitemap kept in sync.

## Published games

| Game | Page | JS module | Data |
| --- | --- | --- | --- |
| O Nó do dia | `jogos/no-do-dia.html` | `js/no-do-dia.js` | `assets/data/no-do-dia.json` |
| A Conta do dia | `jogos/conta-do-dia.html` | `js/conta-do-dia.js` | `assets/data/conta-do-dia.json` |
| O Retângulo do dia | `jogos/retangulo-do-dia.html` | `js/retangulo-do-dia.js` | `assets/data/retangulo-do-dia.json` |

All three are daily and share the same house rules: the day is Brazil's day (`America/Sao_Paulo`), the game validates
the **rule** and not a stored answer (any valid solution wins), each game has its own storage key
(`iba:no-do-dia:v1`, `iba:conta-do-dia:v1` and `iba:retangulo-do-dia:v1`), and the streak resets when the player asks
for the answer.

The equation rule, which must be identical in the generator and in the browser, lives in `js/common/conta-regra.js`.

### JS modules without an HTML page (pending)

| Module | File | Description |
| --- | --- | --- |
| Guessing game | `js/games/guess.js` | Guess a number from 1 to 100 with hints |

The module guards its DOM lookups (it returns silently when the elements are not on the page), so it causes no errors
in production.

## Visual identity

IBA's canonical tokens live in the `:root` block of `styles.css`:

| Role | Token | Value |
| --- | --- | --- |
| Page background | `--color-surface-page` | `#FFFFFF` |
| Surface | `--color-surface` | `#F7F9FC` |
| Alternate surface | `--color-surface-alt` | `#EEF2F8` |
| Primary text | `--color-ink` | `#101828` |
| Secondary text | `--color-ink-muted` | `#4A5568` |
| Tertiary text | `--color-ink-soft` | `#667085` |
| Brand blue | `--color-brand` | `#185CB6` |
| Dark blue | `--color-brand-dark` | `#124C97` |
| Soft blue | `--color-brand-soft` | `#F2F6FC` |
| Soft blue 2 | `--color-brand-soft-alt` | `#E8F0FB` |
| Orange (actions only) | `--color-accent` | `#FFBD59` |
| Dark orange | `--color-accent-dark` | `#F0A62A` |

Skin rules:

- White background, no decorative gradients, no frosted glass.
- Light surfaces with a thin 1px border and a subtle shadow. No black outlines and no hard shadows.
- Orange only on action buttons, at most two highlights per screen.
- Archivo (headings) and Inter (body) fonts, self-hosted from `assets/fonts/` with `font-display: swap`. System mono
  for code.
- Radii of 6px, 8px and 12px.
- No emoji in headings, labels, buttons or meta tags.
- Dark theme is a visitor choice, never the default.

## Links and base path

The project uses **relative links** as its only internal navigation strategy:

- Root pages (`index.html`, `jogos.html`) use `./...`.
- Pages in subfolders (`jogos/*.html`) use `../...` to go back to the root.
- Navigation therefore works both at a domain root and under a subpath (GitHub Pages) without rewriting links.

> Rule of thumb: **never use absolute internal links starting with `/<repo>/...`**. Always use paths relative to the
> current file.

`rel="canonical"` tags keep the absolute public URL for SEO; this does not affect local navigation. When the public
domain or path changes, update canonicals and social meta tags (`og:url`, `og:image`, `twitter:image`) on every page,
plus `sitemap.xml` and `robots.txt`.

## Folder structure

```text
.
├── index.html                  # Home page
├── jogos.html                  # Game catalog with filters
├── styles.css                  # Global styles (light/dark theme)
├── robots.txt / sitemap.xml    # Crawling and indexing
├── package.json                # NPM scripts (lint)
├── eslint.config.js            # ESLint configuration
├── CONTRIBUTING.md             # Contribution guide
├── CHANGELOG.md                # Version history
├── jogos/                      # One HTML page per game
├── js/
│   ├── main.js                 # Bootstrap: imports and initializes every module
│   ├── no-do-dia.js | conta-do-dia.js | retangulo-do-dia.js
│   ├── common/                 # catalog, confetti, equation rule, "Today" panel, menu, motion, theme, utils
│   └── games/                  # smaller game modules
├── scripts/                    # Generators, independent checkers and the contrast meter
├── assets/
│   ├── data/                   # Year files for each daily game
│   ├── fonts/                  # Archivo and Inter (woff2, self-hosted)
│   └── img/ · svgs/
└── docs/
    ├── FEATURE_TEMPLATE.md     # Template for new games
    └── SEO_CHECKLIST.md        # Per-page SEO checklist
```

Conventions: a new game is `jogos/<slug>.html` + `js/games/<slug>.js` exporting an `init*Feature` function. Slugs are
lowercase and hyphenated.

## Quick start

```bash
git clone https://github.com/isisalencastro/ibagames.git
cd ibagames
npm install
python3 -m http.server 8080
```

Open `http://localhost:8080`.

### Adding a new game (example: Tic-tac-toe)

1. Create `jogos/jogo-da-velha.html` with a title, board and result area.
2. Create `js/games/jogo-da-velha.js` exporting `initJogoDaVelhaFeature()`.
3. Import and call it in `js/main.js`.
4. Add a card in `jogos.html` (and on the home page if featured).
5. Add the URL to `sitemap.xml`.
6. Check canonical and meta tags with `docs/SEO_CHECKLIST.md`.
7. Run `npm run lint` before opening a PR.

## Quality and verification

```bash
npm run lint       # all checks
npm run lint:js    # ESLint on js/**/*.js
npm run lint:css   # structural check of styles.css (balanced braces and a :root block)
npm run lint:html  # structural check of index.html (DOCTYPE, html, head, body)
```

### The Daily Knot: generator and verification

The year file (`assets/data/no-do-dia.json`) stores, per day, `regioes` (eight contiguous regions of eight cells),
a `solucao` used only by the "Show answer" button, and `solucoes`, the **exact count** of arrangements that satisfy
that day's four rules (between 41 and 409 across the 400 days).

```bash
# generate the year file (400 days). The generator lives outside this repository.
python3 /opt/data/scripts/gerar_no_do_dia.py --dias 400 --inicio 2026-09-28 --semente 20260929

# INDEPENDENT check in Node with a solver written from scratch: recounts every solution per day,
# verifies the stored solution and region shapes, and compares with what the file declares.
node scripts/conferir_no_do_dia.mjs assets/data/no-do-dia.json
```

### The Daily Equation: generator and verification

The year file is generated by brute force, and the same rule exists in Python (generator) and JavaScript (browser).
Both are cross-checked by execution:

```bash
python3 scripts/gerar_conta_do_dia.py gerar 400 2026-10-01           # generate the year
python3 scripts/gerar_conta_do_dia.py corpus scripts/corpus-conta.json  # corpus with Python's values
node scripts/conferir_conta_do_dia.mjs                                # check against the browser rule
```

Each day's character limit is the **shortest** expression that reaches the target, so "at most N characters" has
exactly the same answer set as "exactly N".

### The Daily Rectangle: generator and verification

Each day is a 6x6 grid to be split into rectangles, each containing exactly one number equal to its area. Boards are
generated from a random partition and only enter the file after the solver confirms them: **no day is unsolvable**,
and all 400 generated days have a unique solution.

```bash
python3 scripts/gerar_retangulo_do_dia.py gerar 400 2026-10-04
python3 scripts/gerar_retangulo_do_dia.py conferir assets/data/retangulo-do-dia.json
node scripts/conferir_retangulo_do_dia.mjs assets/data/retangulo-do-dia.json   # independent solver
```

### Interface contrast

Contrast is a number, not an eyeball opinion. The meter reads the tokens in `styles.css` (light and dark themes) and
fails anything below 4.5:1 for text and 3:1 for UI:

```bash
node scripts/medir_contraste.mjs            # exits 1 if any pair fails
node scripts/medir_contraste.mjs --tabela   # prints every measured pair
```

## Roadmap

**Done:** static site with home, catalog and game pages; JS/CSS/HTML lint via NPM scripts; technical SEO; onboarding,
contribution docs and templates; utility tools removed (games only); full re-skin in IBA's visual identity with an
optional dark theme.

**Next:** consistent description, instructions and FAQ on every page; standard accessibility blocks (`aria-live`,
visible focus, labels); an HTML page for `guess.js`; a release checklist for new pages; optional client-side
telemetry; `lint:html` covering every page; category pages and long-tail content for SEO.

## Contributor docs

- Contribution guide: `CONTRIBUTING.md`
- New game template: `docs/FEATURE_TEMPLATE.md`
- SEO checklist: `docs/SEO_CHECKLIST.md`
- Version history: `CHANGELOG.md`

## License

Free to use for study and adaptation.
