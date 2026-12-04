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
- Botões: `.btn` 36 px (`--control-h`), `.btn-sm` 28 px; em tela de toque (`pointer: coarse`) 44 e 36 px. Sombra dura 2×2 px. Texto de leitura nunca abaixo de 16 px (inclui célula de tabela da prosa, que rola de lado com sombra só no lado escondido e, só quando rola, vira região focável e rotulada; vale também para o bloco de código da prosa, rotulado pelo negrito ou título que o antecede, e para a faixa de métricas do palco, onde a seta rola a faixa em vez de trocar de passo, a borda que esconde métricas esmaece e, ao trocar de passo, a métrica que mudou rola para a vista; a barra de passos esmaece a borda do mesmo jeito); chrome: botão 14 px, nome de módulo na trilha 14 px com "em breve" em 11 px, pílula e métrica 12–13 px, rótulo mono 11 px. Páginas no contêiner `--page-max` 64rem; a marca do cabeçalho alinha com ele.
- Peças do diagrama: a forma e o nome dizem o tipo; o matiz do sólido (`--kind-*`) só ajuda a achar. Estado e diff seguem com hachura, marca e palavra.
- Tintas pastel (`--tint-*`, texto em `--text`) para pílulas, nível do módulo e ícones das métricas. Sem tinta azul: azul é do clicável.
- Corpo do passo em IBM Plex Sans 17 px; mono só em rótulos, HUD, diagrama e código.
- Tela do caso: palco | trilho `clamp(27rem, 36vw, 34rem)`; trilha em gaveta (`dialog`); em tela ≥ 90em × 36em, na página de item, a mesma gaveta fica fixa à esquerda (16rem, aberta sem ser modal, abaixo do cabeçalho, que fica inteiro em cima; só o conteúdo recua), o trilho cai para 27rem para o palco passar de 720 px, e o ☰ a esconde; ao clicar, coluna e recuo do conteúdo deslizam juntos (320 ms abrindo, 200 ms fechando; ao carregar, nada desliza); só o trilho rola. Duas colunas só a partir de 74em (trilho mínimo + 720 px de palco; abaixo disso o diagrama gira e precisa crescer). Na coluna única o palco em perspectiva tem altura `clamp(22rem, max(50dvh, 100dvh - 21.5rem), 36rem)`: cresce só até onde "Próximo" ainda aparece na primeira tela. Para sobrar altura, o selo do passo fica na linha do título e a legenda divide a linha com "Componentes e ligações" (a 1024×768, câmera 0,80). Em janela baixa de desktop (≤ 46em de altura) a barra de passos sai de baixo do palco e vai para o topo do trilho, só com números. Gaveta: árvore compacta como na referência (módulo 14 px/600 com contagem 11 px à direita; itens 13 px pendurados numa linha-guia; item aberto em tecla: borda + `--lift`); item ou módulo que ainda não saiu leva relógio (com "em breve" para leitor de tela e legenda no pé), não o texto em cada linha; pé com progresso, barra e links numa linha; módulo abre (220 ms) e fecha (180 ms) deslizando a altura, seta gira junto; alvos de 44 px em toque. Painéis flutuantes do caso (Objetivos, Glossário, Componentes e ligações) fecham com Esc e com clique fora; o foco que estava dentro volta ao botão que abriu. Teclado no caso: ← → trocam de passo; R repete o traço e Espaço pausa, só com o foco dentro do caso e fora de botão e link (exceção do WCAG 2.1.4 para atalho de uma tecla), e Espaço só na tela única de desktop, onde não rola a página. Em desktop com altura ≥ 52em, os objetivos ficam fixos sob a navegação do trilho (como na referência) e o botão "Objetivos" some; abaixo disso, botão com painel. Meta: texto do diagrama não cai abaixo de ~9 px (câmera ≥ 0,8) nos tamanhos comuns.
- "Objetivos" é `details` recolhido por padrão, painel sobreposto; em desktop com altura ≥ 52em vira lista fixa sob a navegação.
- Busca (Pagefind): o Pagefind corta a palavra até achar um começo no índice e nunca fica vazio. Se nenhum trecho destacado nos 5 primeiros resultados cobre ≥ 60% de alguma palavra digitada (mínimo 3 letras), a página mostra "Nada encontrado" com links para o atlas e os conceitos e esconde filtros e lista.
- Nada pula ao carregar (CLS < 0,1): o palco não pinta peças antes de medir a largura (`is-medindo`), a altura do palco estreito sai de container query, e preferência salva que muda o layout (tema, trilha fechada) vai no script inline do `<head>`.
- Diagrama: nós HTML em grade 5 × 3 (gira abaixo de 720 px), rota numerada ①②③ visível sem animação. Vista iso (no padrão da referência): palco creme `--diagram-stage` com grade fina em losango que some do centro para fora; colunas e linhas sem nó somem no passo e a câmera aproxima até 1,4×. Sólidos (`IsoArt.tsx`) com topo e lado em gradiente por matiz (`--solid-*`: laranja serviço em caixa arredondada, lilás banco em cilindro, verde cache, amarelo fila, teal balanceador, placa creme para cliente, ator e externo), contorno de 1,9 px do mundo que escala com a câmera e sombra quente suave. Ligações em tinta (1,9, pontas redondas, cotovelo raio 10) que param no contorno do sólido e chegam com seta; tracejada sem seta. Nota sem ligação vai para o primeiro canto livre do palco; no palco estreito (< 720 px), ganha faixa própria no topo, com a largura do palco. No estreito, nome de peça mais largo que a peça quebra com hífen. Rótulo de ligação desvia de nota. Nota não tem desenho.

## Movimento

- Utilitário único em `src/components/motion.ts` (`reducedMotion`, `finishAll`); preferência do produto vence a do sistema.
- Traço: um pacote por vez (ponto: requisição lilás cheio, resposta anel verde, cache verde com ✓, fila quadrado âmbar, falha quadrado vermelho com ×), cada salto vai da ponta de um fio à outra (borda da peça, não o centro), esmaece 250 ms ao sair e ao chegar e para ~220 ms na peça antes do fio seguinte (como na referência), repete em laço enquanto o passo está aberto; Pausar para; movimento reduzido não anima.
- Nós: entram 240 ms, saem como fantasma tracejado, reposicionam com FLIP 400 ms.
- Trilho: fade 110 ms; consequência é o único momento expressivo.
- Troca de página (View Transitions entre documentos, tipo `pagina`): cabeçalho e trilha fixa ficam parados; o conteúdo antigo esmaece 200 ms e o novo entra 320 ms subindo 0,75rem. A troca de tema (sem tipo) segue circular. Movimento reduzido, do sistema ou do produto, troca direto.

## Não fazer

- Sombra dura em peça que não se clica, faixa lateral colorida em callout, `transition: all`, animação em laço sem Pausar, informação só por cor ou só por movimento.
