---
assunto: "construcao-do-zero"
topico: "requisitos-e-atributos-de-qualidade"
resumo: "Fase 02 da construção do zero: o foco é transformar o problema entendido em fluxo central, restrições e de três a cinco cenários de qualidade mensuráveis que vão dirigir a arquitetura."
quando_ler: "depois de declarar o problema e antes de avaliar riscos, cortar escopo ou escolher estrutura e tecnologia"
relacionados: [construcao-do-zero/01-entender-o-problema-e-o-dominio, construcao-do-zero/03-riscos-e-escopo-minimo, construcao-do-zero/04-arquitetura-e-registro-de-decisoes, planejamento-e-requisitos/01-fundamentos-de-requisitos, planejamento-e-requisitos/02-atributos-de-qualidade, planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade, planejamento-e-requisitos/12-casos-de-uso-e-especificacao-funcional, custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, seguranca-por-design/20-frameworks-de-conformidade]
---
# Fase 02: requisitos e atributos de qualidade

## Conceitos

**Foco desta fase.** Dizer, de forma verificável, o que o sistema precisa fazer no fluxo central e quão bem precisa fazê-lo. O produto da fase é curto: o fluxo central em passos, as restrições e poucos cenários de qualidade com número. A arquitetura da fase 04 é resposta a esses cenários; sem eles, a escolha de estrutura vira preferência pessoal.

**Por que vem depois da fase 01 e antes da 03.** Requisito escrito sem o problema entendido descreve a solução imaginada. Risco avaliado sem requisito de qualidade não tem contra o que medir: "risco de ficar lento" só vira risco quando existe o limite de latência.

**O que sai pronto.**

| Artefato | Forma mínima |
|---|---|
| Fluxo central | Um caso de uso por objetivo, cenário principal em passos, desvios listados |
| Requisitos classificados | Cada item marcado como funcional, de qualidade ou restrição |
| Cenários de qualidade | Três a cinco, cada um com estímulo, resposta e medida (unidade, janela, população, percentil) |
| Atributos excluídos | Os que não dirigem a arquitetura, com o nível mínimo aceito |
| Restrições | Origem, dono e validade de cada uma: lei, orçamento, prazo, time, sistema existente |
| Ordem de grandeza da carga | Contas simples de volume e pico, com as premissas escritas |

**Os dois testes de um cenário de qualidade.** (1) Alguém consegue escrever um teste ou uma medição que diga se foi atendido. (2) Trocar o número mudaria a estrutura do sistema. Cenário que falha no segundo teste não dirige a arquitetura e vai para a lista de excluídos com nível mínimo.

**Fios que continuam aqui.** Segurança entra como cenário e como restrição, não como frase ("o sistema deve ser seguro"): isolamento de dados, obrigação legal e dado sensível ganham medida. Testes: cada cenário já nasce com a forma de verificação, que a fase 07 começa a automatizar. Operação: disponibilidade e recuperação são cenários desta fase e viram objetivo de nível de serviço na fase 10. Custo é restrição com número.

**Iteração.** Os números são a melhor estimativa de agora. Volta-se à fase quando a fase 03 mostrar que um cenário é inviável no prazo, quando a fase 04 revelar conflito entre dois atributos, e depois do lançamento, quando a medição real substituir a suposição.

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| Funcional, qualidade e restrição; requisito arquiteturalmente significativo | [fundamentos de requisitos](../planejamento-e-requisitos/01-fundamentos-de-requisitos.md) |
| Catálogo de atributos, conflitos e seleção dos prioritários | [atributos de qualidade](../planejamento-e-requisitos/02-atributos-de-qualidade/INDICE.md) |
| Cenário com estímulo, resposta e medida; percentis; metas com dono | [cenários de atributos de qualidade](../planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade.md) |
| Caso de uso por objetivo, regras de negócio, tabela de decisão | [casos de uso e especificação funcional](../planejamento-e-requisitos/12-casos-de-uso-e-especificacao-funcional.md) |
| Troca entre atributos e aceite do atributo sacrificado | [análise de trade-offs](../planejamento-e-requisitos/04-analise-de-trade-offs.md) |
| Custo como atributo de qualidade e restrição | [fundamentos de custo](../custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura.md) |
| Regimes de conformidade e o que impõem ao desenho | [frameworks de conformidade](../seguranca-por-design/20-frameworks-de-conformidade.md) |
| Que dados existem e com que sensibilidade | [inventário e classificação de dados](../ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados.md) |

## Regras

1. **DEVE** escrever o fluxo central como um caso de uso por objetivo, com um cenário principal e os desvios separados. Porque: é o fio que o esqueleto da fase 07 e a fatia da fase 09 vão atravessar. Ver [casos de uso](../planejamento-e-requisitos/12-casos-de-uso-e-especificacao-funcional.md).
2. **DEVE** classificar cada requisito em funcional, de qualidade ou restrição, e registrar origem e dono de toda restrição. Porque: o tipo muda o projeto e restrição sem dono não pode ser renegociada. Ver [fundamentos de requisitos](../planejamento-e-requisitos/01-fundamentos-de-requisitos.md).
3. **DEVE** escolher de três a cinco atributos que dirigem a arquitetura e registrar os excluídos com nível mínimo. Porque: tudo prioritário não prioriza nada. Ver [atributos de qualidade](../planejamento-e-requisitos/02-atributos-de-qualidade/INDICE.md).
4. **DEVE** transformar cada atributo escolhido em cenário com estímulo, resposta e medida, usando percentil em vez de média e declarando unidade, janela e população. Porque: adjetivo não é requisito. Ver [cenários](../planejamento-e-requisitos/03-cenarios-de-atributos-de-qualidade.md).
5. **DEVE** ordenar os cenários por importância para o negócio e por risco técnico, e levar os de classificação alta nos dois eixos para a fase 03. Porque: são eles que justificam esforço de projeto.
6. **DEVE** estimar a ordem de grandeza da carga com contas explícitas (usuários, operações por dia, pico, volume por ano). Porque: uma conta de uma linha evita tanto o servidor único subdimensionado quanto a arquitetura para escala hipotética.
7. **DEVE** incluir segurança, privacidade e obrigação legal como cenários ou restrições com medida. Porque: são inegociáveis no corte de escopo da fase 03 e mudam o modelo de dados da fase 05.
8. **DEVE** obter aceite de quem responde pelo negócio para cada limiar e para cada atributo sacrificado. Porque: limiar sem dono vira discussão na véspera do lançamento. Ver [análise de trade-offs](../planejamento-e-requisitos/04-analise-de-trade-offs.md).
9. **DEVERIA** limitar a especificação funcional ao fluxo central e a seus desvios; o resto fica como título de história até a fase em que for construído. Porque: detalhar o distante gera documento que será refeito.
10. **EVITAR** números copiados de outros sistemas ou de metas aspiracionais ("99,999%", "milhões de usuários") sem relação com o negócio descrito na fase 01. Porque: cada nove a mais e cada ordem de grandeza a mais mudam o custo e a estrutura.
11. **EVITAR** fechar a fase com requisito de qualidade sem forma de verificação. Porque: o que não se mede não pode ser critério de avanço em nenhuma fase seguinte.

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| o atributo, com outro número, mudaria a estrutura | Escrever cenário completo e priorizar | Registrar nível mínimo na lista de excluídos |
| há lei, norma ou contrato incidente | Registrar como restrição com origem e dono; consultar especialista | Seguir sem restrição regulatória |
| o sistema atende vários clientes na mesma instalação | Escrever cenário de isolamento entre clientes | Registrar que há um só cliente e o gatilho de mudança |
| o sistema movimenta dinheiro ou dado pessoal | Cenários de integridade e de privacidade obrigatórios | Tratar integridade como requisito funcional comum |
| não há dado para estimar a carga | Estimar por analogia com o processo manual atual e declarar a premissa | Usar o dado real |
| dois atributos conflitam | Levar o conflito para decisão explícita com aceite | Manter os dois cenários |

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Especificação de fluxos secundários | A fatia vertical correspondente entrar em construção |
| Critérios de aceite detalhados por história | Fase 09, antes de implementar cada fatia |
| Cenários para escala além da meta de 12 meses | Carga medida passar de metade do teto do cenário de desempenho |
| Objetivo de nível de serviço formal e orçamento de erro | Fase 10, com o cenário de disponibilidade como entrada |
| Acessibilidade e internacionalização detalhadas | Existir interface com usuário final externo, ou exigência legal |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | Fluxo central em passos e a única medida que o protótipo precisa demonstrar |
| Produto pequeno (1 a 3 pessoas) | Uma página: fluxo, restrições, três a cinco cenários, conta de carga; cerca de 1 dia |
| Sistema crítico ou regulado | Oficina de atributos com partes interessadas, rastreabilidade de cada requisito à norma, cenários de segurança e recuperação revisados por especialista |

## Checklist

**Ao planejar**

- [ ] A saída da fase 01 foi aprovada por alguém do domínio?
- [ ] Quem responde pelo negócio está disponível para aceitar limiares?
- [ ] As obrigações legais conhecidas estão listadas para virar restrição?

**Ao revisar (critério para avançar)**

- [ ] O fluxo central está escrito em passos, com desvios separados?
- [ ] Há de três a cinco cenários de qualidade, cada um com estímulo, resposta, medida e forma de verificação?
- [ ] Cada cenário passou no teste "outro número mudaria a estrutura"?
- [ ] Os atributos excluídos têm nível mínimo registrado?
- [ ] Toda restrição tem origem e dono?
- [ ] A conta de carga fecha e tem as premissas escritas?
- [ ] Segurança e privacidade aparecem como cenário ou restrição com medida?
- [ ] Os limiares têm aceite de quem responde pelo negócio?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Rápido", "seguro", "escalável" sem número | Reescrever como cenário com medida, ou excluir com nível mínimo |
| Dez ou mais atributos "prioritários" | Aplicar o teste de mudança de estrutura; ficar com três a cinco |
| Documento de requisitos de dezenas de páginas antes de qualquer código | Cortar para o fluxo central; o resto vira título de história |
| Meta de disponibilidade copiada de um grande provedor | Derivar do horário e da tolerância do negócio registrados na fase 01 |
| Média de tempo de resposta como requisito | Trocar por percentil com janela e população |
| Segurança ausente porque "é só a primeira versão" | Incluir isolamento, dado sensível e obrigação legal como cenários ou restrições |
| Restrição de orçamento ou prazo só na cabeça do patrocinador | Escrever com número, origem e dono |
| Carga "não sabemos" | Fazer a conta por analogia e declarar a premissa |

## Exemplo agnóstico

Continuação do sistema de locação de equipamentos (ficha no [índice](./INDICE.md)).

```
fase: 02 (dia 3 de 30)
fluxo_central: atendente consulta disponibilidade -> cria reserva com caução pré-autorizada
               -> abre contrato na retirada -> registra devolução -> sistema calcula diárias e cobra
conta_de_carga:
  piloto:  5 locadoras x 40 contratos/dia  =   200 contratos/dia
  meta 12 meses: 50 locadoras x 40         = 2.000 contratos/dia
  itens:   2.000 x 3 itens por contrato    = 6.000 itens/dia
  ano:     2.000 x 300 dias úteis          = 600.000 contratos/ano (1.800.000 itens)
  requisicoes: 2.000 contratos x 10        = 20.000 requisições/dia
  pico:    20.000 / 10 h = 2.000/h; pico de 3x = 6.000/h, cerca de 1,7 requisição por segundo
cenarios_de_qualidade (4):
  Q1 integridade:    dois atendentes confirmam reservas sobrepostas do mesmo equipamento ao mesmo tempo
                     -> exatamente uma é aceita; 0 reserva dupla; teste com 100 tentativas paralelas: 1 sucesso, 99 conflitos
  Q2 isolamento:     usuário da locadora A tenta ler ou alterar dado da locadora B -> negado; 0 ocorrências;
                     teste automatizado em toda operação da API
  Q3 desempenho:     criar reserva responde em até 800 ms no p95, medido no servidor, com carga de 50 locadoras
  Q4 disponibilidade: 99,5% das requisições de reserva e de contrato com sucesso em janela de 30 dias
excluidos_com_minimo:
  escala acima de 50 locadoras: não projetar; rever quando houver 25 locadoras ativas
  uso sem conexão: fora; a planilha continua como contingência
restricoes:
  time: 3 pessoas, sem experiência de operação em produção (origem: empresa)
  prazo: piloto em 6 semanas, 30 dias úteis (origem: acordo com as locadoras do piloto)
  custo: infraestrutura até R$ 1.500 por mês (origem: orçamento)
  legal: documento e telefone do cliente são dados pessoais (origem: lei de proteção de dados)
```

Leitura da conta: 1,7 requisição por segundo no pico da meta de 12 meses cabe em uma instância e um banco relacional; a fase 04 não precisa de cache, fila nem divisão em serviços para atender Q3. Critério para avançar, verificado: os quatro cenários têm teste ou medição definidos e o dono do produto aceitou os limiares.

## Referências

**Livros**

- Humberto Cervantes e Rick Kazman, *Designing Software Architectures: A Practical Approach*, seção 2.4 ("Architectural Drivers") — https://www.informit.com/articles/article.aspx?p=2738304&seqNum=4 — embasa: direcionadores (propósito, atributos de qualidade, funcionalidade primária, preocupações, restrições) e priorização de cenários por importância para o negócio e risco técnico (trecho do livro publicado pela editora).
- Google, *The Site Reliability Workbook*, cap. 2 ("Implementing SLOs") — https://sre.google/workbook/implementing-slos/ — embasa: partir das interações mais críticas do usuário, meta abaixo de 100% e aceite das partes interessadas (capítulo lido online).

**Artigos/papers**

- Mario Barbacci e outros, *Quality Attribute Workshops (QAWs), Third Edition* (SEI, CMU/SEI-2003-TR-016) — https://www.sei.cmu.edu/library/quality-attribute-workshops-qaws-third-edition/ — embasa: oficina com partes interessadas, aplicada cedo, antes de existir arquitetura, que produz cenários priorizados e refinados (aberta só a página do relatório, com o resumo).

**Sites/guias de referência**

- arc42 Quality Model — https://quality.arc42.org/ — embasa: catálogo de características de qualidade e exemplos de requisitos de qualidade escritos como cenários mensuráveis.
- ISO 25000 Portal, "ISO/IEC 25010" — https://iso25000.com/index.php/en/iso-25000-standards/iso-25010 — embasa: existência de um modelo padronizado de nove características de qualidade de produto para usar como lista de conferência (o texto da página nomeia quatro delas; as demais estão em figura, não lida).
