# DESIGN — Ponto de Decisão

Especificação completa, com a justificativa de cada regra: [`docs/planejamento/visual.md`](../docs/planejamento/visual.md). Este arquivo resume o que o código segue.

## Fonte única

- Tokens em `src/styles/tokens.css` (cor, tipo, espaço, motion; claro e escuro por `data-theme`).
- `npm run check:contrast` falha se um par crítico cair abaixo do WCAG.

## Regras

- Cor nunca sozinha: tipo de passo tem forma (▲ ● ◐ ◆ ■) e nome; diff tem `+ ~ −` e texto oculto; estado do nó tem hachura e palavra.
- Azul (`--action`) só para o que é clicável, focado ou selecionado. Decisão é violeta.
- Corpo do passo em IBM Plex Sans 17 px; mono só em rótulos, HUD, diagrama e código.
- Tela do caso: palco | trilho `clamp(27rem, 36vw, 34rem)`; trilha em gaveta (`dialog`); só o trilho rola.
- "Objetivos" é `details` recolhido por padrão, painel sobreposto.
- Diagrama: nós HTML em grade 5 × 3 (gira abaixo de 720 px), ligações SVG ortogonais, rota numerada ①②③ visível sem animação. A grade fica 2D (legível); só o desenho de cada nó é isométrico (`IsoArt.tsx`): prismas de cantos arredondados com brilho e sombra suaves, contorno escuro; notebook e celular de moldura escura e tela com interface sobre placa (cliente, ator), monitor (externo), prisma hexagonal (serviço), cilindro (banco, cache), caixas em fila, placa com ícone de divisão (balanceador). Nota não tem desenho.

## Movimento

- Utilitário único em `src/components/motion.ts` (`reducedMotion`, `finishAll`); preferência do produto vence a do sistema.
- Traço: um pacote por vez, 600–900 ms por salto, toca uma vez por passo; Pausar, Repetir, 0,5×.
- Nós: entram 240 ms, saem como fantasma tracejado, reposicionam com FLIP 400 ms.
- Trilho: fade 110 ms; consequência é o único momento expressivo.

## Não fazer

- Sombra dura, faixa lateral colorida em callout, `transition: all`, animação em laço, informação só por cor ou só por movimento.
