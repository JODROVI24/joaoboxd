# Joaoboxd

Projeto estático em HTML, CSS e JavaScript puro inspirado na estética e experiência do **Letterboxd**.

## Estrutura do Projeto

```
joaoboxd/
├── PLANO_DE_MELHORIA.md      # Diagnóstico e plano priorizado de evolução (P0–P3)
├── README.md                 # Documentação do projeto
├── package.json              # Script de validação automatizada (`npm test`)
├── tests/
│   └── site.test.mjs         # Testes estruturais, de acessibilidade, CSS e JS
└── SITE/
    ├── index.html            # Página inicial e apresentação dos recursos
    ├── assinaturas.html      # Planos Gratuito, Pro e Patron com alternância Anual/Mensal
    ├── news.html             # Notícias com filtro instantâneo por título, filme ou autor
    ├── css/style.css         # Folha de estilos responsiva com variáveis CSS e skip-link
    ├── js/main.js            # Interatividade progressiva sem dependências
    └── image/                # Imagens e logotipos do projeto
```

## Melhorias Implementadas

- **Responsividade e Acessibilidade**: Layout fluido com `max-width`, `box-sizing: border-box`, link de salto (`skip-link`), landmarks semânticos (`<header>`, `<main>`, `<footer>`), um único `<h1>` por página, `aria-current="page"`, navegação semântica em lista (`<ul class="nav-list">`), foco visível (`:focus-visible`) e suporte a `prefers-reduced-motion`.
- **SEO e Metadados**: Tags `<meta name="description">`, Open Graph (`og:*`) e favicon em todas as páginas.
- **Interatividade Progressiva (`SITE/js/main.js`)**:
  - Alternância **Anual / Mensal** nos preços de `assinaturas.html` com anúncio `aria-live` e persistência em `localStorage`.
  - Filtro instantâneo de artigos (insensível a acentos e maiúsculas) em `news.html` com contagem dinâmica, estado vazio e sincronização via query string `?q=`.

## Como Executar e Testar

Abra `SITE/index.html` diretamente no navegador (ou via servidor HTTP local) e execute os testes automatizados com Node.js:

```bash
npm test
```
