# Plano de Melhoria — Projeto Letterboxd (`joaoboxd`)

Este documento apresenta uma análise técnica dos arquivos em `SITE/` (`index.html`, `assinaturas.html`, `news.html` e `css/style.css`) e um plano de melhorias priorizado para elevar a qualidade, acessibilidade, responsividade e manutenibilidade do projeto sem descaracterizar o design visual original.

---

## Diagnóstico Atual

- **Estrutura:** 3 páginas HTML estáticas (`index.html`, `assinaturas.html`, `news.html`) compartilhando uma única folha de estilos (`css/style.css`) e imagens em `image/`. Não há JavaScript atualmente.
- **Pontos positivos:** Uso de `lang="pt-BR"`, `<meta name="viewport">`, variáveis CSS em `:root`, layout flexível nos cards (`.container`) e transições suaves.
- **Principais problemas encontrados:**
  1. **Quebra de responsividade:** `#principal` possui largura fixa (`width: 1000px`), gerando barra de rolagem horizontal em telas menores que 1040px, e `.container` não empilha em telas estreitas.
  2. **Contraste insuficiente (WCAG):** Links dentro de `.info` (`news.html`) usam `--link-color` (`#4b566a`) sobre fundo `gray` (`#808080`), resultando em baixo contraste (~1,6:1).
  3. **Hierarquia semântica e landmarks:** Múltiplos `<h1>` por página (um em cada card), ausência de `<header>` e `<main>`, uso de `<span>` inline (`#forma`) com propriedades de bloco, e ausência de `<footer>` em `news.html`.
  4. **Acessibilidade de navegação:** Falta de indicador de página ativa (`aria-current="page"`), ausência de estilo `:focus-visible` para navegação por teclado e textos de link genéricos (`"Clique aqui para visitar o site"`).
  5. **Inconsistências de conteúdo e CSS:** Marcação Markdown literal (`*The Ugly Stepsister*`) em `news.html`, falta de `box-sizing: border-box`, e `min-height: 100vh` ausente no `body`.

---

## Plano Priorizado de Melhorias

### Prioridade P0 — Crítico (Responsividade e Acessibilidade Básica)
1. **Layout Responsivo (Mobile-First / Breakpoints)**
   - Substituir `width: 1000px` por `max-width: 1000px; width: calc(100% - 32px)` em `#principal` e aplicar `box-sizing: border-box` globalmente.
   - Adicionar media queries (`@media (max-width: 768px)`) para empilhar `.container` em coluna, ajustar imagens e organizar a barra de navegação `#topo` com `flex-wrap`.
2. **Correção de Contraste e Foco por Teclado**
   - Definir cor clara e sublinhado para links dentro de `.info` (`.info a`) garantindo contraste >= 4.5:1 sobre fundo cinza.
   - Adicionar estilo `:focus-visible` visível para todos os links e elementos interativos.

### Prioridade P1 — Alto Impacto (HTML Semântico e Consistência)
3. **Estrutura Semântica e Landmarks**
   - Envolver a navegação em `<header>` e substituir `<section id="conteudo">` por `<main id="conteudo">`.
   - Manter apenas um `<h1>` principal por página e converter os títulos dos cards internos para `<h2>`.
   - Padronizar o `<footer id="rodape">` em todas as páginas (incluindo `news.html`) e corrigir o posicionamento de `#forma`.
4. **Acessibilidade de Links, Imagens e Navegação**
   - Adicionar `aria-current="page"` no link ativo do menu em cada página.
   - Substituir textos de link genéricos em `news.html` por descrições claras e adicionar `target="_blank" rel="noopener noreferrer"` para links externos.
   - Melhorar atributos `alt` duplicados/genéricos e corrigir `*The Ugly Stepsister*` para `<em>The Ugly Stepsister</em>`.

### Prioridade P2 — Médio Impacto (Organização CSS, SEO e Conteúdo)
5. **Refatoração e Padronização do CSS**
   - Centralizar todas as cores (incluindo `#rodape`, `#forma` e `hover`) em variáveis CSS no `:root`.
   - Substituir separadores de texto (`|`) no `<nav>` por uma lista semântica (`<ul>`/`<li>`) estilizada com Flexbox e `gap` ou pseudo-elementos.
   - Garantir `min-height: 100vh` no `body` para evitar corte do gradiente em telas altas.
6. **Metadados e SEO**
   - Adicionar `<meta name="description">` específico em cada página, favicon e tags Open Graph básicas.
   - Revisar imagens duplicadas (ex.: `welcome-list-BlMBUtG2.jpg` repetida em `index.html`, havendo `welcome-markfilm-DHa09wHo.jpg` disponível).

### Prioridade P3 — Evolução Funcional (JavaScript Modular)
7. **Interatividade Progressiva com JS (`js/main.js`)**
   - Criar módulo JS simples para:
     - Menu mobile retrátil (botão hambúrguer com `aria-expanded`) em telas pequenas.
     - Destaque automático da página ativa caso o menu seja componentizado.
     - Filtro rápido de notícias em `news.html` ou alternância mensal/anual de preços em `assinaturas.html`.
8. **Qualidade Contínua**
   - Adicionar scripts de validação (HTMLHint / Stylelint / Prettier) via `package.json` para manter padrões consistentes.

---

## Status de Implementação

- **P0 & P1 (Responsividade, Contraste, Landmarks, Links e `<em>`)**: Concluído.
- **P2 (Variáveis CSS completas, `<ul class="nav-list">` sem separadores `|`, metadados/OG/favicon, correção da imagem duplicada `welcome-markfilm-DHa09wHo.jpg`, `skip-link` e `prefers-reduced-motion`)**: Concluído.
- **P3 (Interatividade progressiva em `SITE/js/main.js` — alternância Anual/Mensal em `assinaturas.html`, filtro em tempo real em `news.html` — além de suíte `node --test` em `tests/site.test.mjs` via `package.json` e `README.md`)**: Concluído.
- **Rodada 2026-12-16 (WCAG AA & Navegação Mobile Retrátil)**:
  - Ajustado `--link-color` / `--button-active-bg` para `#384355`, elevando o contraste sobre `#c5c5b2` para acima de 5,6:1 (WCAG AA) com validação automatizada em `tests/site.test.mjs`.
  - Implementado menu mobile retrátil com progressão gradual (`html.js-ready`, botão `.nav-toggle`, `aria-expanded`, `Escape` para fechar) em `index.html`, `assinaturas.html`, `news.html`, `style.css` e `main.js`.
  - Adicionado botão `#news-filter-clear` ("Limpar") e atalho `Escape` no filtro de notícias em `news.html`.
- **Rodada 2026-12-23 (CLS Zero, Impressão, Theme Color & Fechamento do Menu)**:
  - Adicionadas dimensões intrínsecas exatas (`width`/`height`) em todas as tags `<img>` e `<meta name="theme-color" content="#202830">` em `index.html`, `assinaturas.html` e `news.html`.
  - Adicionado bloco `@media print` em `SITE/css/style.css` ocultando navegação/controles interativos e preservando `break-inside: avoid` nos cards.
  - Atualizado `SITE/js/main.js` para fechar o menu mobile ao clicar em um link de navegação ou fora do menu/botão.
  - Expandida a suíte `tests/site.test.mjs` com verificação binária das dimensões PNG/JPEG, `theme-color`, `@media print` e fechamento do menu mobile.
- **Rodada 2026-12-30 (SEO, Decodificação de Imagens e Estado Persistente)**:
  - Adicionados `<meta property="og:image">`, `fetchpriority="high"` no logotipo do cabeçalho e `decoding="async"` nas imagens `loading="lazy"` em `index.html`, `assinaturas.html` e `news.html`.
  - Persistência da periodicidade de cobrança (`joaoboxd:billingCycle` em `localStorage` com `try/catch`) em `assinaturas.html` e leitura/sincronização do parâmetro `?q=` via `history.replaceState` no filtro de notícias em `news.html` (`SITE/js/main.js`).
  - Novos testes em `tests/site.test.mjs` cobrindo metadados/atributos de imagem, persistência de cobrança e sincronização de `?q=`.
