# Stack verificada e roteiro do 1º caso

Verificado em 2026-12-03.

## Stack

| Pacote | Versão |
|---|---|
| `astro` | 7.4.14 (Node ≥ 22.23.4) |
| `@astrojs/react` | 7.1.9 |
| `pagefind` | 1.6.0 |
| `withastro/action` | v6 |
| `actions/deploy-pages` | v5 |

Pontos de atenção:
- Astro 7 usa o processador Sätteri por padrão, que não roda plugins remark. Usar `markdown: { processor: unified({ remarkPlugins }) }` de `@astrojs/markdown-remark`.
- Placeholders como `<alternativas>` no atlas são HTML válido e somem; o plugin converte nós `html` em texto (22 ocorrências em 6 arquivos).
- Config: `site: 'https://viniciuscandeia.com.br'`, `base: '/atlas-de-engenharia'`, `trailingSlash: 'always'`. Links em `.astro` e `public/` precisam de helper `url()`.
- Sem roteamento i18n por enquanto; strings em `src/i18n/pt-br.ts`.
- Pagefind via CLI: `astro build && pagefind --site dist`; Component UI com `base-url` e `bundle-path` derivados de `BASE_URL`. Índice não existe em `astro dev`.
- Deploy: `.github/workflows/deploy.yml` na raiz, `branches: [master]`, `withastro/action@v6` com `path: site`. Sem `public/CNAME` (herda o domínio do site de usuário).
- localStorage compartilhado no domínio: prefixo `pd:v1:`, leitura em `useEffect`, try/catch.

## Premissas do HUD

| # | Premissa | Resultado |
|---|---|---|
| P1 | 1.000 links/dia; leitura:escrita 100:1; pico/média 2x | 100 mil redirecionamentos/dia; pico 2,3 rps |
| P2 | 500 B × 5 anos × 1,5 ÷ 0,7 | 2 GB em 5 anos (fase 1); no mês 6, 9 milhões de links ≈ 7 GB, e ~100 GB projetados em 5 anos |
| P3 | Mês 6: 50 mil links/dia; 20 mi redirecionamentos/dia (400 cliques por link); pico/média 4x | pico 926 rps |
| P4 | Instância satura em 1.000 rps; alvo 60% | 3 instâncias com N+1 |
| P5 | Banco satura em 3.000 leituras/s; 1.800 utilizáveis | 51% no pico da fase 2; gatilho do cache em 1.260/s |
| P6 | base62, 7 caracteres: 3,5×10¹²; 9,1×10⁷ links | 1 acerto a cada ~38,6 mil chutes |
| P7 | Link viral = 40% do pico | 370 cliques/s na mesma chave |

## Roteiro (8 decisões, em dois casos)

Partido em 2026-12-06: os passos 1–9 são o caso **Encurtador de URL** (M01), com uma revisão depois do passo 1, uma transferência e um resumo próprio; os passos 10–16 são o caso **Encurtador de URL: o crescimento** (M03), que abre recompondo o sistema do primeiro caso.


1. Problema — "Faz um encurtador igual àquele famoso".
2. Decisão D1 — O que precisa ser bom? (recomendada: 3–4 atributos com medida).
3. Solução — Conta de guardanapo (pico 2,3 rps; 2 GB).
4. Trade-off — Decidir agora × adiar com gatilho.
5. Decisão D2 — Estrutura (recomendada: monolito modular).
6. Decisão D3 — Armazenamento (recomendada: relacional + índice único).
7. Decisão D4 — Código (recomendada: 7 caracteres aleatórios + unicidade + novo sorteio).
8. Decisão D5 — 301 ou 302 (recomendada: 302 com `Cache-Control: no-store`, para contar cada clique e remover link na hora).
9. Solução — Esqueleto ambulante no ar (p99 14 ms; 99,95%).
10. Problema — Semana 3: domínio em lista de bloqueio (remoção em 72 h).
11. Decisão D6 — Abuso (recomendada: defesa em camadas; 72 → 0,5 h).
12. Decisão D7 — Contar cliques (recomendada: contagem em memória, lote a cada 10 s).
13. Problema — Mês 6: gatilho disparou (926 rps; p99 180 ms).
14. Decisão D8 — O que fazer (recomendada: 3 instâncias N+1 atrás de balanceador).
15. Trade-off — O que ganhamos e o que pagamos.
16. Resumo — Decisões registradas.

O texto completo de cada passo fica em `site/src/cases/encurtador-de-url.ts` (1–9) e `site/src/cases/encurtador-crescimento.ts` (10–16).

## Tópicos do atlas para "aprofundar"

`planejamento-e-requisitos/16-arquitetura-minima-viavel`, `planejamento-e-requisitos/02-atributos-de-qualidade/05-selecao-dos-atributos-prioritarios`, `planejamento-e-requisitos/04-analise-de-trade-offs`, `escalabilidade-e-performance/24-capacity-planning`, `escalabilidade-e-performance/11-escala-vertical-e-horizontal`, `escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache`, `escalabilidade-e-performance/21-cache-http`, `escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache`, `banco-de-dados/19-escolha-do-modelo-de-dados`, `tempo-dinheiro-e-identificadores/12-identificadores-aleatorios`, `arquitetura-e-estilos/07-monolito-modular`, `seguranca-por-design/18-abuso-e-fraude`, `observabilidade-e-operacao/12-slo-e-error-budget`, `decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura`.
