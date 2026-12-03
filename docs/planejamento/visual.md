# Plano do sistema visual — Atlas de Engenharia

Fonte: plano feito a partir do repositório de design do autor (`~/development/design`), 2026-12-03. Caminhos citados são relativos a esse repositório.

## 1. Princípios

1. **Cor entra por último e nunca sozinha.** Todo código de cor tem forma, glifo ou palavra junto (`02-cor/05`, WCAG 1.4.1).
2. **Um significado por cor.** Azul só para o que é clicável, focado ou selecionado (`02-cor/06`, `09/06` Regra 2).
3. **Estático primeiro, movimento como camada.** O diagrama se explica parado (rota numerada, selos, palavras) (`15/07`, Tversky).
4. **Consequência perto do clique, uma mudança por vez** (`05/03`, `06/01`).
5. **Texto de lição é texto de leitura.** Sans 16–18 px; mono só onde alinhar dígitos importa (`03/01`, `03/02`).
6. **Prancheta por função, não por fantasia** (`10/regras-destiladas` §12).
7. **"Sem rolagem" é o padrão, não regra rígida.** Zoom, texto ampliado e janela baixa vencem (`08/02`).

## 2. Tokens

### Cor

| Token | Claro | Escuro | Uso |
|---|---|---|---|
| `--bg` | `#f5f7f9` | `#101419` | fundo |
| `--surface` | `#fcfdff` | `#171c22` | trilho, painéis, nós |
| `--stage` | `#edf0f4` | `#0b0f14` | palco |
| `--overlay` | `#fcfdff` | `#1f252c` | gaveta, objetivos |
| `--grid` | `#d7dbe0` | `#22272d` | grade (decorativa) |
| `--border` | `#d4d8dd` | `#2c3137` | filete decorativo |
| `--border-strong` | `#737b85` | `#78818c` | borda de controle, zona |
| `--text` | `#192029` | `#e4e8ed` | texto, traço, pacotes, foco |
| `--text-muted` | `#4b535e` | `#a5abb4` | secundário |
| `--action` | `#2256bb` | `#81aaf7` | links, primário, seleção |
| `--action-hover` | `#1545a2` | `#9bbeff` | |
| `--action-subtle` | `#e7effe` | `#1d2d4c` | opção selecionada |
| `--step-problema` = negativo = diff removido | `#9c1b18` | `#ed7668` | sutil `#fdebe9` / `#41211d` |
| `--step-tradeoff` = atenção = diff alterado | `#896600` | `#ebc669` | sutil `#fbefd2` / `#362d15` |
| `--step-solucao` = positivo = diff adicionado | `#017272` | `#62cfce` | sutil `#e0f5f5` / `#113434` |
| `--step-decisao` | `#681a84` | `#bc6ece` | sutil `#f8ebfb` / `#3a253c` |
| `--step-resumo` | `#414853` | `#9ea5ae` | sutil `#e8ebef` / `#22272d` |
| `--diagram-link` | `#5c646f` | `#7e8792` | ligações |

Regras derivadas das medições de contraste:
- Rótulo de chip usa `--text`; a cor do tipo fica em ícone, marcador e borda.
- Link em parágrafo é sempre sublinhado (link vs. texto: 2,44 / 1,89).
- Foco: `outline: 2px solid var(--text); outline-offset: 2px` + anel interno na cor do fundo.
- Escolha não recomendada nunca fica vermelha; fica neutra.
- Tema: `color-scheme: light dark`, sistema como padrão, `data-theme` para alternar, sem transição de cor.

Canal não cromático: tipo de passo = forma (Problema ▲, Solução ●, Trade-off ◐, Decisão ◆, Resumo ■) + nome; diff = `+` / `~` / `−` + palavra; estado do nó = hachura + ícone + palavra; HUD = sinal + seta + texto.

Contrastes-chave (claro / escuro): texto sobre bg 15,28 / 15,02; secundário sobre bg 7,25 / 8,00; `--action` sobre surface 6,62 / 7,36; rótulo do primário 6,62 / 7,94; Trade-off sobre stage 4,63 / 11,73; Decisão sobre sutil 8,83 / 4,15; `--diagram-link` sobre stage 5,24 / 5,28.

### Tipografia

- IBM Plex Sans (variável) para tudo que se lê; IBM Plex Mono 400/600 só em rótulos do diagrama, HUD, glifos do diff, `kbd`, código e DEVE/DEVERIA/EVITAR.
- Self-host WOFF2 (Fontsource), subset latin, `font-display: swap`, raiz 100%, tamanhos em `rem`.

| Papel | Tamanho / entrelinha / peso |
|---|---|
| `--text-display` (só o hero) | `clamp(2.5rem, 1.5rem + 4vw, 4.5rem)` / 1,1 / 700 |
| `--text-h1` | 2rem / 1,15 / 600 |
| `--text-h2` (= título do passo) | 1,625rem / 1,2 / 600 |
| `--text-h3` (legend, "Consequência", card, gaveta) | 1,25rem / 1,3 / 600 |
| `--text-prose` | 1,125rem / 1,6 / 400, `max-inline-size: 68ch` |
| `--text-lesson` | 1,0625rem / 1,6 / 400 |
| UI e botão | 1rem / 1,5 / 600 no botão |
| `--text-small` | 0,875rem / 1,45 |
| `--text-label` (mono) | 0,75rem / 1,3 / 400, caixa-alta, `letter-spacing: .06em` |
| `--text-node` (mono) | 0,8125rem / 1,2 / 600 |
| `--text-hud-value` (mono) | 1,0625rem / 1,25 / 600, `tabular-nums` |

Nada abaixo de 12 px. Plex Mono carregada só em 400 e 600.

### Demais

- Espaço (base 4): 4, 8, 12, 16, 24, 32, 48, 64. Páginas no contêiner `--page-max` (64rem), topo 48 px.
- Raios: 3 px peças pequenas (`--radius-small`), 6 px controles, 10 px painéis, pílula (`--radius-pill`).
- Bordas: 1 px decorativa; 1 px `--border-strong` em informativo; 1,5 px tinta em clicável; 2 px selecionado/alterado.
- Sombra dura (`--lift`) só em peça clicável; sombra suave (`--shadow-overlay`) só em sobreposições. No escuro a sombra dura usa `--border-strong`.
- Selecionado: azul (`--action`), 2 px. Violeta é de Decisão (moldura, selo, "Recomendado").
- Botões: `.btn` 44 px, `.btn-sm` 32 px, `.btn-ghost` 36 px / 14 px.
- z-index: fixo 10, objetivos 15, gaveta 20, véu 30, diálogo 40, link de pular 60.

### Motion

| Token | Valor | Uso |
|---|---|---|
| `--dur-press` | 70 ms | pressão |
| `--dur-fade` | 110 ms | troca de texto, fades reduzidos |
| `--dur-state` | 150 ms | saída de nó, objetivos |
| `--dur-reveal` | 240 ms | entrada de nó, revelação, gaveta |
| `--dur-stage` | 400 ms | estágio, HUD, FLIP |
| `--dur-cue` | 600 ms | anel de atenção (uma vez) |
| `--dur-hop` | 600–900 ms por salto | pacote (~500 px/s) |
| `--stagger` | 50 ms, teto 200 ms | entradas múltiplas |
| `--ease-standard` | `cubic-bezier(0.2, 0, 0.38, 0.9)` | |
| `--ease-enter` | `cubic-bezier(0, 0, 0.38, 0.9)` | |
| `--ease-exit` | `cubic-bezier(0.2, 0, 1, 0.9)` | |
| `--ease-expressive` | `cubic-bezier(0.4, 0.14, 0.3, 1)` | só consequência da decisão |

## 3. Layout

- Caso: duas colunas, palco | trilho. Trilha do curso em gaveta (`dialog`), aberta pelo botão "Trilha" no cabeçalho.
- Cabeçalho (3rem): marca ◆, "Trilha", título do caso, "Passo 4 de 16" + barra, "Objetivos · 2 de 5", busca, tema, reduzir animações.
- Objetivos: `details` no cabeçalho; painel sobreposto (~22rem) sob o resumo, sem empurrar o trilho; persistido; mobile em fluxo.
- Trilho: `clamp(27rem, 36vw, 34rem)`. 1280 → 461 px; 1440 → 518 px; 1920 → 544 px.
- ≥ 72em × 36em: casca `100dvh`, duas colunas; abaixo, coluna única em fluxo.
- Telas baixas: só o corpo do trilho rola; Voltar/Próximo fixos.
- Orçamento editorial: ~90 palavras, 1 callout, 3 itens de diff por passo.
- Palco: HUD (4–6 métricas), diagrama com barra de controles, timeline.
- Mobile: cabeçalho, objetivos, chip e título, diagrama, HUD 2×2, texto, callout, diff; barra inferior fixa com Voltar/Próximo 48 px.

## 4. Diagrama

- Nós HTML em grid por camadas (cliente → borda → serviço → dados); formas SVG inline; ligações num SVG sobreposto; pacotes HTML. Texto em `rem`, nunca < 12 px. Mobile: eixo gira (container query em 45rem).
- Formas: cliente (retângulo raio 4 + glifo de dispositivo), serviço (retângulo), banco (cilindro), cache (pílula + raio), fila (retângulo com divisórias), balanceador (hexágono), zona (contêiner tracejado com legenda na borda). Losango reservado à marca e a Decisão.
- Traço: nó 1,5 px `--text`, fundo `--surface`; ligação 1,5 px `--diagram-link`, ortogonal, chevron estático; rótulos mono 0,75–0,8125rem.
- Rota numerada ①②③ nas ligações quando o passo tem traço.
- Estados: novo (2 px na cor do tipo + `+`), alterado (2 px + `~`), removido (tracejado, riscado, `−`, fantasma só no passo), sobrecarga (hachura diagonal ocre + palavra), falha (hachura cruzada vermelha + ×; ligação tracejada).

## 5. Componentes

- **Ponto de decisão**: `fieldset` + `legend`; 2–4 rádios em cartões (min 3,5rem); selecionada com borda 2 px `--action` e fundo `--action-subtle`; "Confirmar escolha" com `aria-disabled` até selecionar; ao confirmar, foco no título "Consequência" (`tabindex=-1`); bloco repete em texto as métricas que mudaram; "Sua escolha"; selo "Recomendado" junto da explicação; "Experimentar outra opção".
- **HUD**: `dl` com legenda "valores ilustrativos"; rótulo mono, valor mono tabular com unidade, linha "40 ms → 180 ms (▲ +140 ms)"; `Intl.NumberFormat('pt-BR')`.
- **Diff**: `ul`; glifo em quadrado de 20 px, texto oculto "Adicionado:/Alterado:/Removido:", nome em 600.
- **Timeline**: `nav` + `ol` de links com URL por passo; forma do tipo; `aria-current="step"`.
- **Controles do traço**: Reproduzir/Pausar, Repetir, salto anterior/próximo, 0,5×.
- **Callouts**: "Ideia-chave", "Cuidado"; moldura inteira, sem faixa lateral.
- **Na prática**: `aside` com moldura tracejada e legenda mono na borda.
- **Voltar/Próximo**: 44 px (48 mobile); setas ← → fora de campos; foco vai ao título na troca.
- **Busca**: página `/busca/` com Pagefind tematizado.

## 5b. Animação

Regras gerais: cada animação tem função (continuidade, causa e efeito, atenção); um utilitário único responde "reduzido?" para CSS, WAAPI e rAF (preferência "Reduzir animações" no produto + `prefers-reduced-motion`); tudo interrompível (`document.getAnimations().forEach(a => a.finish())`); movimento reduzido substitui por fade de 110 ms ou troca instantânea; só `transform` e `opacity`; sem biblioteca.

**Diagrama**
- Pacotes 10 px: ● requisição, ○ resposta, × falha (para e fica), ◎ resposta de cache hit (rótulo "hit"), "miss" segue ao banco, ■ fila ("3 na fila").
- 600–900 ms por salto, `--ease-standard`, sem pausa entre saltos, um pacote por vez (sobrecarga até 6, escalonados 120 ms).
- Toca uma vez ao entrar no passo, depois da transição; nunca em laço; não inicia fora da vista.
- Nó entrando 240 ms (opacidade + 4 px); saindo 150 ms (vira fantasma); estado 240 ms; anel de destaque 600 ms uma vez; ligação nova 150 ms.
- FLIP: nós que mudam de célula deslizam 400 ms standard; ligações em fade-through.

**Interface**
- Troca de passo: texto fade 110 ms + foco no título → diagrama (sai, FLIP, entra, anel) → HUD 400 ms → traço.
- HUD: contagem 400 ms só nos valores que mudaram; barra `scaleX` 240 ms.
- Revelação da consequência: único momento expressivo; bloco 240 ms (opacidade + 8 px); diagrama/HUD 400 ms expressiva.
- Gaveta: 240 ms entra / 150 ms sai, `translateX`.
- Objetivos: abre 150 ms; fecha instantâneo.
- Entre páginas: `@view-transition { navigation: auto }`.
- Instantâneos: foco, rádio, checkbox, tema, timeline.

## 6. Acessibilidade

Equivalente textual do diagrama (diff + lista de componentes e ligações + `ol` "Caminho da requisição"); pausa do traço; movimento reduzido nos três motores; sem hover exclusivo; contraste com script; foco visível e gerenciado; teclado completo; alvos ≥ 24 px (44–48 nos principais); 200% de zoom; `forced-colors`; `lang="pt-BR"`; teste com VoiceOver antes de publicar.

## 7. Referência (leitura longa)

68ch, 1,125rem / 1,6, à esquerda; resumo no topo; sumário lateral em telas largas; tabelas Se/Faça/Senão empilham abaixo de 40rem; demais tabelas em região rolável focável.

## 8. Ordem de execução

Tokens e contraste → referência → casca do caso em cinza → diagrama (protótipo em 3 larguras, estados, rota, transições, traço) → componentes → coreografia → landing e busca → passada final (escuro, forced-colors, reduzido, zoom, CPU 4×).

## 9. Riscos

Nada renderizado no planejamento; durações são convenção; hipótese "traço animado ajuda mais que rota estática" não testada; suporte de View Transitions entre documentos e `@starting-style` em `details`/`dialog` a conferir; mapeamento `pt-BR` do Pagefind a conferir.
