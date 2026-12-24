---
assunto: "construcao-do-zero"
topico: "arquitetura-e-registro-de-decisoes"
resumo: "Fase 04 da construção do zero: o foco é tomar as poucas decisões estruturais caras de reverter (forma de implantação, módulos e dono dos dados, plataforma, o que comprar), registrá-las com gatilho de revisão e adiar todo o resto."
quando_ler: "com escopo mínimo e riscos definidos, antes de modelar dados, publicar contratos ou criar o repositório"
relacionados: [construcao-do-zero/03-riscos-e-escopo-minimo, construcao-do-zero/05-decisoes-de-dados, construcao-do-zero/06-contratos, construcao-do-zero/07-esqueleto-ambulante-com-pipeline, planejamento-e-requisitos/16-arquitetura-minima-viavel, planejamento-e-requisitos/04-analise-de-trade-offs, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, decisoes-e-documentacao/01-fundamentos-de-decisoes-arquiteturais, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/13-avaliacao-e-selecao-de-tecnologia]
---
# Fase 04: arquitetura e registro de decisões

## Conceitos

**Foco desta fase.** Decidir o mínimo de estrutura que o escopo da fase 03 e os cenários da fase 02 exigem, separar decisões de mão única (caras de reverter) das de mão dupla, e escrever um registro curto para cada decisão de mão única. A saída cabe em um diagrama de contexto, um de unidades executáveis e um punhado de registros de decisão.

**Por que vem aqui.** As fases 05 e 06 detalham duas famílias de decisões de mão única (dados e contratos) e dependem de saber quais módulos existem e quem é dono de quê. O esqueleto da fase 07 materializa esta fase em código: decisão que não aparece no esqueleto ainda é hipótese.

**Teste de inclusão.** Uma decisão é tomada agora se (a) afeta a viabilidade ou a sustentabilidade do produto, (b) reverter depois exigiria migração de dados, quebra de contrato publicado ou reescrita, ou (c) bloqueia o trabalho das fases seguintes. Fora disso, adia-se com gatilho. O conceito e as regras completas estão em [arquitetura mínima viável](../planejamento-e-requisitos/16-arquitetura-minima-viavel.md); esta fase diz apenas quando e em que ordem aplicá-las.

**Decisões desta fase, em ordem.**

| Ordem | Decisão | Por que nesta posição |
|---|---|---|
| 1 | Forma de implantação (uma unidade modular ou poucos serviços) | Define o custo operacional de todo o resto |
| 2 | Módulos e dono de cada dado | Vem dos contextos candidatos da fase 01; é entrada da fase 05 |
| 3 | O que comprar ou adotar (identidade, pagamento, notificação) | Remove subdomínio genérico do caminho antes de modelar |
| 4 | Modelo de armazenamento primário | Dados persistidos são a parte mais difícil de migrar |
| 5 | Plataforma de execução e ambientes | O esqueleto precisa de um destino real |
| 6 | Linguagem, framework e bibliotecas principais | Reversível em parte; pesa a competência do time |

**O que sai pronto.**

| Artefato | Forma mínima |
|---|---|
| Diagrama de contexto e de unidades executáveis | Dois diagramas, com legenda e relações rotuladas |
| Mapa de módulos | Módulos, responsabilidade de cada um e dono de cada dado |
| Registros de decisão | Um por decisão de mão única: contexto, alternativas reais, decisão, consequências e gatilho de revisão |
| Lista de adiados técnicos | Cache, fila, réplica, divisão em serviços e afins, cada um com o número que dispara |
| Regras verificáveis | As restrições estruturais que virarão verificação automática no pipeline |

**Fios que continuam aqui.** Segurança: adotar ou construir a autenticação é decisão desta fase; fronteiras de confiança aparecem no diagrama. Testes: a estrutura escolhida precisa permitir testar regra de negócio sem subir tudo; isso é critério de escolha. Operação: plataforma e número de unidades são escolhidos pelo que o time consegue operar, não pelo que conseguiria construir. Custo: a plataforma é escolhida dentro do teto registrado na fase 02.

**Iteração.** O projeto antecipado tem prazo fixo e termina pelos critérios de avanço. Registro de decisão aceito não é editado: decisão que muda gera registro novo que substitui o anterior. Volta-se à fase quando o esqueleto contradiz uma decisão ou quando um gatilho dispara depois do lançamento (fase 12).

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| Quanto decidir cedo, teste de inclusão, gatilhos | [arquitetura mínima viável](../planejamento-e-requisitos/16-arquitetura-minima-viavel.md) |
| Escolher o estilo a partir dos atributos e do contexto | [seleção, combinação e evolução de estilos](../arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos.md) |
| Uma unidade de implantação com módulos de dados isolados | [monolito modular](../arquitetura-e-estilos/07-monolito-modular.md) |
| Organizar o código por funcionalidade em vez de por camada | [fatias verticais](../arquitetura-e-estilos/05-fatias-verticais.md) |
| Significância, reversibilidade e quando adiar | [fundamentos de decisões arquiteturais](../decisoes-e-documentacao/01-fundamentos-de-decisoes-arquiteturais.md) |
| Estrutura, ciclo de vida e armazenamento dos registros | [registros de decisão de arquitetura](../decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura.md) |
| Diagramas de contexto, contêineres e componentes | [modelo C4](../decisoes-e-documentacao/05-modelo-c-quatro-de-diagramas.md) |
| Escolher linguagem, plataforma, banco ou serviço com critérios | [avaliação e seleção de tecnologia](../decisoes-e-documentacao/13-avaliacao-e-selecao-de-tecnologia.md) |
| Desenvolver, contratar pronto ou adotar | [construir, comprar ou adotar](../decisoes-e-documentacao/17-construir-comprar-ou-adotar.md) |
| Comparar alternativas e aceitar o atributo sacrificado | [análise de trade-offs](../planejamento-e-requisitos/04-analise-de-trade-offs.md) |
| Critérios para escolher o modelo de dados | [escolha do modelo de dados](../banco-de-dados/19-escolha-do-modelo-de-dados.md) |
| Modelos de execução e critérios de escolha | [modelos de computação](../infraestrutura-e-runtime/03-modelos-de-computacao-e-criterios-de-escolha.md) |
| Onde a autenticação vive: própria, biblioteca ou serviço | [provedor de identidade: construir ou adotar](../identidade-e-acesso/15-provedor-de-identidade-construir-ou-adotar.md) |
| Estrutura do sistema e estrutura do time | [lei de Conway](../sociotecnico/02-lei-de-conway.md) |

## Regras

1. **DEVE** derivar cada decisão dos cenários de qualidade, das restrições e dos riscos já escritos, e apontar no registro qual deles a motivou. Porque: decisão sem direcionador é preferência, e preferência não tem critério de revisão.
2. **DEVE** classificar cada decisão como de mão única ou de mão dupla antes de gastar esforço: deliberar nas primeiras, decidir rápido nas segundas. Porque: o rigor se mede pelo custo de reverter. Ver [fundamentos de decisões](../decisoes-e-documentacao/01-fundamentos-de-decisoes-arquiteturais.md).
3. **DEVE** começar por uma única unidade implantável organizada em módulos de negócio com dados isolados, salvo evidência medida que exija distribuição. Porque: fronteiras corretas só se revelam com o uso e todo serviço adicional cobra custo de operação. Ver [monolito modular](../arquitetura-e-estilos/07-monolito-modular.md).
4. **DEVE** definir o dono de cada dado e proibir leitura direta de dados de outro módulo, mesmo dentro da mesma unidade. Porque: dividir depois só é viável se a modularidade já existe.
5. **DEVE** decidir agora o que será comprado ou adotado entre os subdomínios genéricos, começando por autenticação. Porque: construir login próprio é o desvio mais comum e mais arriscado de um sistema novo. Ver [provedor de identidade](../identidade-e-acesso/15-provedor-de-identidade-construir-ou-adotar.md).
6. **DEVE** escolher armazenamento primário pelos acessos e garantias reais, com o relacional de uso geral como padrão. Porque: dado persistido é a parte mais cara de migrar. Ver [escolha do modelo de dados](../banco-de-dados/19-escolha-do-modelo-de-dados.md).
7. **DEVE** escolher plataforma e tecnologia pelo que o time já sabe operar, partindo da opção mais gerenciada que atenda, com critérios fixados antes de comparar. Porque: novidade consome o orçamento de atenção que o domínio precisa. Ver [avaliação e seleção de tecnologia](../decisoes-e-documentacao/13-avaliacao-e-selecao-de-tecnologia.md).
8. **DEVE** escrever um registro por decisão de mão única, com pelo menos duas alternativas reais, consequências negativas e gatilho de revisão, guardado no repositório do código. Porque: escolha sem racional vira fato do código que ninguém ousa mudar. Ver [registros de decisão](../decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura.md).
9. **DEVE** adiar cache, mensageria, réplicas, particionamento, múltiplas regiões e divisão em serviços, registrando o número que reabre cada decisão. Porque: o custo de carregar a peça é pago todo dia e o benefício só existe se a hipótese se confirmar.
10. **DEVE** limitar a fase por tempo e encerrá-la quando os riscos técnicos altos tiverem tratamento e as fases 05 a 07 estiverem desbloqueadas. Porque: sem fim definido, o projeto antecipado se expande.
11. **DEVERIA** anotar as regras estruturais que podem ser verificadas por máquina (dependências entre módulos, acesso a dados) para automatizá-las no pipeline da fase 07. Porque: regra que só existe em diagrama apodrece.
12. **DEVERIA** desenhar só os diagramas de contexto e de unidades executáveis; componentes internos apenas onde houver risco. Porque: documentar por risco, não por completude.
13. **EVITAR** escolher estrutura pelo nome do estilo ou pelo que empresas grandes usam. Porque: estilo é um conjunto de restrições com custo; o custo precisa de um cenário que o pague.
14. **EVITAR** abstração, camada ou parâmetro para caso hipotético. Porque: é funcionalidade presuntiva com custo de construção, atraso, carga e reparo.
15. **EVITAR** tomar decisão de mão única em conversa sem registro. Porque: a razão se perde antes da primeira revisão.

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| o time é pequeno, o domínio é novo e as fronteiras são incertas | Uma unidade implantável modular | Considerar poucos serviços de grão grosso, com fronteiras já estáveis |
| a conta de carga da fase 02 cabe em uma instância | Não introduzir cache, fila nem réplica; registrar gatilho | Adicionar só a peça que o cenário medido exige |
| o subdomínio é genérico | Comprar ou adotar, atrás de interface própria | Construir, se for diferencial |
| a decisão só se desfaz com migração de dados ou quebra de contrato | Registro de decisão com alternativas e evidência | Decidir rápido, sem registro formal |
| duas alternativas empatam nos cenários | Escolher a que o time já domina | Escolher pela que atende ao cenário prioritário |
| trabalho lento atrapalha a resposta ao usuário | Tarefa em segundo plano na mesma unidade | Manter síncrono |
| a decisão bloqueia as fases 05 a 07 | Decidir agora, mesmo que provisoriamente, com gatilho | Manter aberta enquanto se aprende |

> Nota (posição minoritária): começar com serviços separados é defendido para times que já têm experiência com serviços e para substituição de sistema com fronteiras conhecidas. A posição adotada é começar com uma unidade modular.

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Cache | Percentil de latência do cenário violado por dias seguidos, com a consulta já otimizada |
| Broker de mensagens | Tarefa em segundo plano não cumprir prazo, ou chamada síncrona a terceiro estourar o orçamento de latência |
| Réplica de leitura | Utilização sustentada do banco acima do limite registrado |
| Divisão em serviços | Dois times passarem a se bloquear na mesma unidade, com fronteira estável |
| Múltiplas regiões | Exigência contratual ou legal de residência ou de recuperação que uma região não atende |
| Diagramas de componentes | Módulo com risco ou com mais de um time |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | Nenhum registro; escolher o que o autor domina; rotular como descartável |
| Produto pequeno (1 a 3 pessoas) | Dois diagramas, de três a sete registros de decisão de meia página, lista de adiados; cerca de 2 dias |
| Sistema crítico ou regulado | Avaliação formal de alternativas com partes interessadas, revisão de segurança do desenho, prova de conceito por risco alto, registros com aprovação rastreável |

## Checklist

**Ao planejar**

- [ ] Cenários de qualidade, restrições, riscos e escopo mínimo estão escritos e aceitos?
- [ ] A fase tem prazo fixo?
- [ ] A lista de candidatos a comprar ou adotar veio da fase 03?

**Ao revisar (critério para avançar)**

- [ ] Cada decisão de mão única tem registro com alternativas, consequências negativas e gatilho de revisão?
- [ ] Cada registro aponta o cenário, a restrição ou o risco que o motivou?
- [ ] Todo dado tem um módulo dono?
- [ ] Autenticação, pagamento e demais genéricos têm decisão de comprar, adotar ou construir?
- [ ] Todo risco técnico alto da fase 03 tem tratamento na arquitetura ou fase designada?
- [ ] Cada peça adiada tem o número que a reabre?
- [ ] Os dois diagramas existem e outra pessoa consegue explicá-los sem o autor?
- [ ] As fases 05, 06 e 07 podem começar sem pergunta estrutural pendente?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Semanas de diagramas sem código implantado | Encerrar pelo prazo; o esqueleto da fase 07 valida o resto |
| Vários serviços, fila e cache desenhados para 2 requisições por segundo | Refazer a partir da conta de carga; uma unidade modular |
| Tecnologia escolhida porque é nova ou porque alguém quer aprender | Refazer a escolha com critérios e com a competência atual do time |
| Login e gestão de senha construídos em casa sem necessidade | Adotar provedor; registrar a decisão |
| Decisões só em mensagens e reuniões | Escrever os registros antes de avançar |
| Registro de decisão sem alternativa descartada | Acrescentar pelo menos uma alternativa real e por que perdeu |
| Módulos definidos por camada técnica (interface, regra, dados) | Cortar por capacidade de negócio, seguindo os contextos da fase 01 |
| "Deixamos flexível para trocar de banco depois" | Remover a abstração; decidir o banco e registrar o gatilho de troca |
| Arquitetura decidida antes dos cenários de qualidade | Voltar à fase 02 e derivar as decisões dos cenários |

## Exemplo agnóstico

Continuação do sistema de locação de equipamentos (ficha no [índice](./INDICE.md)).

```
fase: 04 (dias 6 e 7 de 30)
modulos (4) e dono dos dados:
  catalogo   -> lojas e equipamentos
  reservas   -> reservas e disponibilidade        (núcleo)
  contratos  -> contratos, retirada e devolução
  cobranca   -> diárias, caução e cobranças
  regra: um módulo só acessa dado de outro pela interface pública do dono

ADR-001  Uma unidade implantável modular
  motivado por: conta de carga (1,7 requisição por segundo no pico), time de 3, R5
  alternativas: quatro serviços; uma unidade sem módulos
  consequência negativa: escala e implantação são do conjunto inteiro
  gatilho de revisão: dois times se bloqueando na mesma unidade

ADR-002  Um banco relacional único, em serviço gerenciado
  motivado por: Q1 (restrição declarativa provada no experimento de R1), custo até R$ 1.500 por mês, R5
  alternativas: banco de documentos; relacional operado pelo time
  consequência negativa: dependência do fornecedor do serviço gerenciado
  gatilho de revisão: utilização do banco acima de 70% por 1 semana

ADR-003  Autenticação por provedor de identidade adotado; pagamento por provedor externo
  motivado por: subdomínios genéricos (fase 01), R4, prazo de 6 semanas
  alternativas: login próprio com senha; biblioteca de autenticação embutida
  consequência negativa: custo por usuário e dependência externa no caminho de entrada
  gatilho de revisão: custo de identidade acima de 10% do teto de infraestrutura

adiados_tecnicos (com o número que reabre):
  cache de disponibilidade  -> p95 de consultar disponibilidade acima de 800 ms por 3 dias seguidos
  broker de mensagens       -> p95 da pré-autorização de caução acima de 500 ms
  réplica de leitura        -> utilização do banco acima de 70% por 1 semana
  separar cobrança          -> dois times se bloqueando
regras_verificaveis (para o pipeline da fase 07):
  nenhum módulo importa o interior de outro; grafo de dependências sem ciclo
```

As decisões de dados (ADR-004 a ADR-006) e de contrato (ADR-007) são das fases 05 e 06.

## Referências

**Livros**

- Neal Ford, Rebecca Parsons e Patrick Kua, *Building Evolutionary Architectures* — https://evolutionaryarchitecture.com/ — embasa: arquitetura construída em incrementos pequenos, com o que significa "adequado" tornado explícito e verificado de forma automática (aberto só o site de apresentação do livro, que enuncia os três princípios; texto do livro não aberto).

**Artigos/papers**

- Martin Fowler, "Is Design Dead?" — https://martinfowler.com/articles/designDead.html — embasa: ponto de partida amplo de arquitetura (camadas, interação com banco) no início; adiar decisões ou torná-las reversíveis; na dúvida, simplicidade; práticas habilitadoras.
- George Fairbanks, "A Risk-Driven Model for Agile Software Architecture" (Methods & Tools) — https://www.methodsandtools.com/archive/agilearchi.html — embasa: projetar só as áreas com risco de falha e parar quando o risco estiver tratado.

**Blogs**

- Michael Nygard, "Documenting Architecture Decisions" (2011) — https://cognitect.com/blog/2011/11/15/documenting-architecture-decisions — embasa: registro curto por decisão, com contexto, decisão, status e consequências (inclusive negativas), guardado no repositório; decisão revertida é marcada como substituída, não apagada.
- Martin Fowler, "MonolithFirst" — https://martinfowler.com/bliki/MonolithFirst.html — embasa: começar com unidade única porque a necessidade não está provada e as fronteiras são difíceis de acertar cedo; posição contrária para times com experiência em serviços.

**Sites/guias de referência**

- ADR GitHub Organization — https://adr.github.io/ — embasa: definições de decisão arquitetural, requisito arquiteturalmente significativo e registro de decisão; conjunto de registros como log de decisões do projeto.
- Simon Brown, The C4 model — https://c4model.com/ — embasa: quatro níveis de diagrama (contexto, contêiner, componente, código).
