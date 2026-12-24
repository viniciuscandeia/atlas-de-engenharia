---
assunto: planejamento-e-requisitos
topico: atributos-de-qualidade
resumo: Taxonomia e significado dos atributos de qualidade (desempenho, disponibilidade, segurança, modificabilidade, implantabilidade, observabilidade e demais), modelos de qualidade, interações entre atributos e seleção dos poucos que dirigem a arquitetura.
quando_ler: ao levantar ou revisar os atributos de qualidade de um sistema, antes de escrever cenários mensuráveis ou de escolher estilo e estrutura arquitetural.
relacionados: [planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/04-analise-de-trade-offs, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, arquitetura-e-estilos, escalabilidade-e-performance, resiliencia-e-tolerancia-a-falhas, seguranca-por-design, observabilidade-e-operacao]
---
# Atributos de qualidade: índice

Este tópico foi dividido em subtópicos porque o catálogo completo dos atributos passa de 500 linhas. Cada arquivo segue o modelo completo (conceitos, regras, decisões, checklist, antipadrões, exemplo, referências).

## Resumo do tópico

- Um **atributo de qualidade** é propriedade mensurável do sistema, distinta da função, e só tem sentido **relativo a um estímulo** (uma mudança, uma carga, uma falha, um ataque). Sem estímulo e medida, é só um desejo.
- Existem **modelos** que catalogam atributos (ISO/IEC 25010 com 9 características, FURPS+, características arquiteturais, modelo arc42). Eles servem de **checklist de levantamento**; nenhum é obrigatório por inteiro.
- Atributos se classificam em **execução** (observáveis com o sistema rodando) e **evolução/operação** (observáveis ao mudar, testar, implantar, operar); em **internos** e **externos**; em **explícitos** e **implícitos**.
- Os atributos **conflitam** (por indireção, verificação, redundância, instrumentação) e **se reforçam** (modularidade, testabilidade, implantabilidade, observabilidade, simplicidade). Nada se obtém isoladamente.
- A arquitetura é dirigida por **três a cinco** atributos escolhidos pelos interessados (teto informal sete). O resto recebe nível mínimo aceito. Atributos **esquecidos** com mais frequência: implantabilidade, operabilidade, observabilidade, custo, auditabilidade, conformidade legal, acessibilidade.
- A arquitetura **permite**, mas **não garante**, o atributo: a implementação pode destruí-lo. Verificação contínua é obrigatória.

## Subtópicos

| Subtópico | Arquivo | Quando ler |
|---|---|---|
| Modelos de qualidade e classificações | [01-modelos-de-qualidade-e-classificacoes.md](./01-modelos-de-qualidade-e-classificacoes.md) | Ao escolher o vocabulário de qualidade, mapear ISO/IEC 25010, FURPS+, características arquiteturais e arc42; ao classificar atributos (execução x evolução, interna x externa, explícita x implícita) |
| Atributos de execução | [02-atributos-de-execucao.md](./02-atributos-de-execucao.md) | Ao definir desempenho, escalabilidade, elasticidade, disponibilidade, confiabilidade, segurança, proteção (safety), usabilidade, interoperabilidade, compatibilidade |
| Atributos de evolução e operação | [03-atributos-de-evolucao-e-operacao.md](./03-atributos-de-evolucao-e-operacao.md) | Ao definir manutenibilidade, modificabilidade, testabilidade, implantabilidade, observabilidade, operabilidade, portabilidade, integrabilidade, reuso, custo; ao procurar atributos esquecidos |
| Conflitos e reforços entre atributos | [04-conflitos-e-reforcos-entre-atributos.md](./04-conflitos-e-reforcos-entre-atributos.md) | Ao suspeitar de requisitos incompatíveis, ao preparar análise de trade-offs, ao traduzir objetivo de negócio em conjunto de atributos |
| Seleção dos atributos prioritários | [05-selecao-dos-atributos-prioritarios.md](./05-selecao-dos-atributos-prioritarios.md) | Ao fechar a lista de drivers arquiteturais, quando "tudo é prioridade", ao revisar a lista com o contexto mudado |

## Respostas às perguntas-chave

| Pergunta | Resposta curta | Onde |
|---|---|---|
| Quais atributos existem e como cada um se define? | Catálogo em dois grupos, com definição, exigências e medidas | [02](./02-atributos-de-execucao.md), [03](./03-atributos-de-evolucao-e-operacao.md) |
| Como escolher os três a cinco que dirigem a arquitetura? | Checklist, tradução de preocupações de negócio, extração de implícitos, filtro estrutural, escolha pelos interessados | [05](./05-selecao-dos-atributos-prioritarios.md) |
| Quais atributos conflitam e quais se reforçam? | Mapa por mecanismo (indireção, verificação, redundância, instrumentação) e aglomerados de reforço | [04](./04-conflitos-e-reforcos-entre-atributos.md) |
| Qual a diferença entre execução e evolução? | Execução: mede-se com o sistema rodando; evolução: mede-se ao mudar, testar, implantar | [01](./01-modelos-de-qualidade-e-classificacoes.md) |
| Como a ISO/IEC 25010 organiza características? | 9 características e subcaracterísticas (edição 2023); a qualidade em uso está em norma própria, a ISO/IEC 25019:2023, com 3 características | [01](./01-modelos-de-qualidade-e-classificacoes.md) |
| Que atributos costumam ser esquecidos? | Implantabilidade, operabilidade, observabilidade, custo, auditabilidade, conformidade, acessibilidade | [03](./03-atributos-de-evolucao-e-operacao.md) |

## Fora do escopo (ver irmãos e outros assuntos)

- Escrever cenários mensuráveis e quantificar requisitos: [Cenários de atributos de qualidade](../03-cenarios-de-atributos-de-qualidade.md).
- Ponderar e decidir entre atributos em conflito: [Análise de trade-offs arquiteturais](../04-analise-de-trade-offs.md).
- Táticas por atributo: [escalabilidade e performance](../../escalabilidade-e-performance/), [resiliência e tolerância a falhas](../../resiliencia-e-tolerancia-a-falhas/), [segurança por design](../../seguranca-por-design/), [observabilidade e operação](../../observabilidade-e-operacao/).
- Custo em profundidade: [custo e eficiência](../../custo-e-eficiencia/).
- Funções de aptidão (fitness functions) e verificação contínua: [decisões e documentação](../../decisoes-e-documentacao/09-fitness-functions.md).
- Requisitos funcionais, restrições e drivers: [Fundamentos de requisitos](../01-fundamentos-de-requisitos.md).
