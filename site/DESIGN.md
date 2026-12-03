# DESIGN — Atlas de Engenharia

Especificação completa, com a justificativa de cada regra: [`docs/planejamento/visual.md`](../docs/planejamento/visual.md). Este arquivo resume o que o código segue.

## Fonte única

- Tokens em `src/styles/tokens.css` (cor, tipo, espaço, motion; claro e escuro por `data-theme`).
- `npm run check:contrast` falha se um par crítico cair abaixo do WCAG.

## Regras

- Cor nunca sozinha: tipo de passo tem forma (▲ ● ◐ ◆ ■) e nome; diff tem `+ ~ −` e texto oculto; estado do nó tem hachura e palavra.
- Azul (`--action`) só para o que é clicável, focado ou selecionado (inclusive a opção marcada numa decisão). Decisão é violeta: moldura, selo, losango e "Recomendado".
- Peça clicável: contorno de tinta (`--edge`) + sombra dura (`--lift`). Sobreposição (Objetivos, Glossário, Trilha): borda de 1 px + `--shadow-overlay`. Informativo (pílula, kbd): 1 px `--border-strong`.
- Escala de tipo: h1 32, h2 = título do passo 26, h3 20, prosa 18, lição 17, UI 16, pequeno 14, rótulo mono 12, nome de nó 13. Peso 600 em títulos; 700 só no display.
- Raios: `--radius-small` 3 px (peças até ~24 px), `--radius-control` 6 px, `--radius-panel` 10 px, `--radius-pill`.
- Botões: `.btn` 36 px (`--control-h`), `.btn-sm` 28 px; em tela de toque (`pointer: coarse`) 44 e 36 px. Sombra dura 2×2 px. Texto de leitura nunca abaixo de 16 px; chrome: botão 14 px, pílula e métrica 12–13 px, rótulo mono 11 px. Páginas no contêiner `--page-max` 64rem; a marca do cabeçalho alinha com ele.
- Peças do diagrama: a forma e o nome dizem o tipo; o matiz do sólido (`--kind-*`) só ajuda a achar. Estado e diff seguem com hachura, marca e palavra.
- Tintas pastel (`--tint-*`, texto em `--text`) para pílulas, nível do módulo e ícones das métricas. Sem tinta azul: azul é do clicável.
- Corpo do passo em IBM Plex Sans 17 px; mono só em rótulos, HUD, diagrama e código.
- Tela do caso: palco | trilho `clamp(27rem, 36vw, 34rem)`; trilha em gaveta (`dialog`); só o trilho rola.
- "Objetivos" é `details` recolhido por padrão, painel sobreposto.
- Diagrama: nós HTML em grade 5 × 3 (gira abaixo de 720 px), ligações SVG ortogonais, rota numerada ①②③ visível sem animação. A grade fica 2D (legível); só o desenho de cada nó é isométrico (`IsoArt.tsx`): prismas de cantos arredondados com brilho e sombra suaves, contorno escuro; notebook e celular de moldura escura e tela com interface sobre placa (cliente, ator), monitor (externo), prisma hexagonal (serviço), cilindro (banco, cache), caixas em fila, placa com ícone de divisão (balanceador). Nota não tem desenho.

## Movimento

- Utilitário único em `src/components/motion.ts` (`reducedMotion`, `finishAll`); preferência do produto vence a do sistema.
- Traço: um pacote por vez, 600–900 ms por salto, repete em laço enquanto o passo está aberto; Pausar para; movimento reduzido não anima.
- Nós: entram 240 ms, saem como fantasma tracejado, reposicionam com FLIP 400 ms.
- Trilho: fade 110 ms; consequência é o único momento expressivo.

## Não fazer

- Sombra dura em peça que não se clica, faixa lateral colorida em callout, `transition: all`, animação em laço sem Pausar, informação só por cor ou só por movimento.
