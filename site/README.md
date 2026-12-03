# Atlas de Engenharia — site

Casos interativos de planejamento de arquitetura, com os textos de referência do atlas (pasta `../assuntos`).
No ar em **https://viniciuscandeia.com.br/atlas-de-engenharia/**.

Stack: Astro 7 (páginas estáticas) + ilhas React (`CasePlayer`, `Diagram`) + Pagefind (busca).
Decisões de produto em `../docs/decisoes/`, stack e versões em `../docs/planejamento/stack-e-roteiro.md`,
visual em `DESIGN.md` e `../docs/planejamento/visual.md`.

## Rodar localmente

Requer Node ≥ 22.23.4 (o deploy usa Node 24).

```bash
cd site
npm install
npm run dev          # http://localhost:4321/atlas-de-engenharia/ (recarrega ao salvar)
```

A busca só funciona sobre o build: o índice do Pagefind é gerado depois do `astro build`.

```bash
npm run build        # astro build && pagefind --site dist
npm run preview      # serve dist/ como em produção
```

## Checagens antes de publicar

```bash
npx tsc --noEmit -p .     # tipos
npm run build             # build + índice de busca
npm run check:contrast    # contraste WCAG dos tokens nos dois temas; deve dar 0 falhas
```

Abra um caso no `preview` e veja o console: nenhum erro de hidratação (React #418).

## Deploy

Automático. **Todo push na `master` publica** pelo workflow `../.github/workflows/deploy.yml`:

1. `withastro/action` instala e roda `npm run build` em `site/` (inclui o Pagefind).
2. `actions/deploy-pages` publica `site/dist` no GitHub Pages.

Publicar à mão (sem commit novo): aba **Actions → Deploy do site → Run workflow**, ou

```bash
gh workflow run deploy.yml
```

Acompanhar:

```bash
gh run list --workflow deploy.yml -L 3
gh run watch <id> --exit-status
```

Configuração do repositório (feita uma vez; não mexer): **Settings → Pages → Source: GitHub Actions**.
O repositório precisa ser público (Pages gratuito).

### Branches

Trabalho em `ponto-de-decisao`; publicar = merge (fast-forward) na `master` + push.
Hoje as duas apontam para o mesmo commit.

## Domínio

- O domínio `viniciuscandeia.com.br` (DNS, HTTPS, `CNAME`) pertence ao repositório do **site de usuário**
  (`viniciuscandeia.github.io`). Este repositório é um site de projeto: o GitHub o serve em
  `/<nome-do-repo>/` debaixo desse domínio. Por isso **não há `public/CNAME` aqui** — criar um quebraria o domínio.
- O caminho vem de `base: '/atlas-de-engenharia'` em `astro.config.mjs`. Se o repositório for renomeado,
  mude `base` junto. Links internos usam o helper de `src/lib/url.ts`; não escreva `/` absoluto à mão.

## Estrutura

```
src/
  pages/           index, casos/[id], atlas/[...id] (textos do atlas), busca, 404
  cases/           um arquivo .ts por caso + types.ts; registrar em cases/index.ts
  components/      CasePlayer (passos, HUD, decisões), Diagram (palco), IsoArt (desenhos), motion.ts
  i18n/pt-br.ts    textos da interface
  styles/          tokens.css (cores/escala, temas claro e escuro), global, case, home
  lib/             remark-atlas-links (links entre textos do atlas), url
  content.config.ts  coleção do atlas, lida de ../assuntos
scripts/check-contrast.mjs
```

### Adicionar um caso

1. Criar `src/cases/<id>.ts` exportando um `Case` (ver `types.ts` e `encurtador-de-url.ts`).
2. Incluir no array `cases` de `src/cases/index.ts`. A página `/casos/<id>/` sai sozinha.
3. Todo termo técnico novo vai em `conceitos` do passo em que aparece pela primeira vez
   (o público não sabe nada de arquitetura).

## Dados no navegador (localStorage)

Prefixo `pd:v1:` (compartilhado com o resto do domínio; mudar o `v1` invalida tudo).

| Chave | Conteúdo |
|---|---|
| `pd:v1:tema` | `light` / `dark` |
| `pd:v1:movimento` | `reduce` / `full` |
| `pd:v1:objetivos-aberto` | painel Objetivos aberto |
| `pd:v1:caso:<id>` | `{ passo, max, escolhas }`, validado contra o caso ao carregar |

## Armadilhas conhecidas

- **Erro de hidratação**: componente React não pode ler `window`, `localStorage` ou `matchMedia`
  durante o render — o servidor não tem. Ler em `useEffect` e guardar em estado
  (ex.: `reduce` no `CasePlayer`, passado ao `Diagram`).
- **Movimento reduzido**: toda animação nova respeita `reducedMotion()` (JS) ou `data-motion`/`prefers-reduced-motion` (CSS).
- **404 em `/atlas-de-engenharia/`**: Pages desligado ou último deploy falhou — ver Actions.
- **Site sem estilo**: `base` errado ou link escrito sem o helper de URL.
