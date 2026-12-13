# Atlas de Engenharia — site

Trilha de lições e casos interativos de planejamento de arquitetura, com o atlas inteiro (pasta `../assuntos`).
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
npm run check:links       # todo href/src interno de dist/ existe; rodar depois do build
```

Abra um caso no `preview` e veja o console: nenhum erro de hidratação (React #418).

### Pacote em cima do fio

Mudou o traço (`Diagram.tsx`: `play`, fios, câmera, pílulas) ou o CSS do `.packet`? Confira que o pacote anda em cima
do fio desenhado, do surgir ao sumir:

1. `npm run build && npm run preview` e abra a lição ou o caso numa janela com 720 px ou mais (vista iso).
2. Cole `scripts/check-packet.js` no console da página.
3. `await __pacote(4000, true)` percorre os passos liberados (`#passo-N`); `await __pacote()` mede só o passo atual.
4. Esperado: `desvio` ≤ 1 em todo passo com `amostras` > 0. O campo `pior` (em `__pacoteRes`) diz onde o ponto saiu do
   fio, com a opacidade e a escala do momento.

Repita numa janela larga (≈ 2000 px) e passando pelos passos com **Próximo** e **Voltar**: a câmera reenquadra e as
pílulas mudam de tamanho no mundo. A medida é a posição **renderizada** (`getBoundingClientRect` do ponto), não o
`transform`/`translate` declarado: a escala do surgir e do pulso só aparece no que é desenhado.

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
  pages/           index e en/ (home), licoes/[id], casos/[id], atlas/ e atlas/[...id], conceitos, busca, 404
  cases/           modulos.ts (28 módulos + itens planejados), um .ts por item escrito, types.ts, index.ts (trilha)
  components/      Home, ItemPage, Gaveta, CasePlayer (passos, HUD, decisões), Diagram (palco iso), IsoArt, Icon, motion.ts
  i18n/            pt-br.ts e en.ts (textos da interface), index.ts (localeOf, fmt)
  styles/          tokens.css (cores, tintas, escala, temas claro e escuro), global, case, home
  lib/             remark-atlas-links (verifica e reescreve links do atlas), url, progresso, revisados
  content.config.ts  coleção do atlas: todo .md de ../assuntos
scripts/           check-contrast.mjs, check-links.mjs, check-overlap.js e check-packet.js (colados no console)
```

### Trilha

Vinte e oito módulos em `src/cases/modulos.ts` (26 e dois extras), do iniciante ao avançado; cada um tem lições curtas e fecha com um caso.
Roteiro em `../docs/planejamento/trilha.md`. Item ainda não escrito fica em `planejados` e aparece como "em breve"
na home e na gaveta. O detalhe de cada módulo (conceitos, decisões, tópicos do atlas) fica em
`../docs/planejamento/modulos/`, conferido por `python3 ../docs/planejamento/verificar_trilha.py`.

### Escrever uma lição ou um caso

1. Criar `src/cases/<id>.ts` exportando um `Case` com `formato: 'licao'` ou `'caso'` e o `modulo`
   (ver `types.ts` e `encurtador-de-url.ts`). O `id` é o slug do título planejado: assim o item escrito
   toma o lugar dele na trilha.
2. Incluir no array `cases` de `src/cases/index.ts`. A página `/licoes/<id>/` ou `/casos/<id>/` sai sozinha.
3. Todo termo técnico novo vai em `conceitos` do passo em que aparece pela primeira vez, com `id` estável
   (o público não sabe nada de arquitetura). Termo já ensinado antes entra em `conceitosPrevios`.
   A página `/conceitos/` junta tudo.

### Atlas

Todo `.md` de `../assuntos` vira página em `/atlas/<caminho>/`. Link relativo quebrado entre textos
derruba o build (`remark-atlas-links`). Tópico revisado por pessoa: registrar em `src/lib/revisados.ts`.

### Idiomas

A interface tem português (`/`) e inglês (`/en/`): toda chave de `i18n/pt-br.ts` precisa existir em `en.ts`.
Itens, atlas e conceitos só existem em português; no inglês aparecem marcados com `lang="pt-BR"`.

## Dados no navegador (localStorage)

Prefixo `pd:v1:` (compartilhado com o resto do domínio; mudar o `v1` invalida tudo).

| Chave | Conteúdo |
|---|---|
| `pd:v1:tema` | `light` / `dark` |
| `pd:v1:movimento` | `reduce` / `full` |
| `pd:v1:objetivos-aberto` | painel Objetivos aberto |
| `pd:v1:trilha-fixa` | `fechada` quando a pessoa esconde a trilha fixa (tela ≥ 90em) |
| `pd:v1:caso:<id>` | `{ passo, max, escolhas }`, validado contra o item ao carregar; a gaveta e a home leem daqui o progresso |

## Armadilhas conhecidas

- **Erro de hidratação**: componente React não pode ler `window`, `localStorage` ou `matchMedia`
  durante o render — o servidor não tem. Ler em `useEffect` e guardar em estado
  (ex.: `reduce` no `CasePlayer`, passado ao `Diagram`).
- **Movimento reduzido**: toda animação nova respeita `reducedMotion()` (JS) ou `data-motion`/`prefers-reduced-motion` (CSS).
- **404 em `/atlas-de-engenharia/`**: Pages desligado ou último deploy falhou — ver Actions.
- **Site sem estilo**: `base` errado ou link escrito sem o helper de URL.
