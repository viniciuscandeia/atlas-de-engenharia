---
assunto: "construcao-do-zero"
topico: "decisoes-de-dados"
resumo: "Fase 05 da construção do zero: o foco é fechar as decisões de dados que não se desfazem sem migração (entidades centrais e invariantes, isolamento entre clientes, identificadores, dinheiro, tempo, classificação e retenção) e adiar o resto do esquema."
quando_ler: "com módulos e donos de dados definidos, antes de publicar contratos e antes da primeira migração de schema"
relacionados: [construcao-do-zero/04-arquitetura-e-registro-de-decisoes, construcao-do-zero/06-contratos, construcao-do-zero/07-esqueleto-ambulante-com-pipeline, banco-de-dados/02-modelagem-conceitual, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/15-migrations-de-schema, tempo-dinheiro-e-identificadores/03-persistencia-e-transporte-de-tempo, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores, multi-tenancy/02-modelos-de-isolamento-de-dados, ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados]
---
# Fase 05: decisões de dados

## Conceitos

**Foco desta fase.** Não é modelar o banco inteiro. É decidir o que, uma vez gravado em produção, só muda com migração de dados históricos: quais são as entidades centrais e suas invariantes, como os dados de um cliente se separam dos de outro, como são os identificadores, como se representa dinheiro e tempo, e que dados sensíveis existem e por quanto tempo ficam. O esquema completo cresce fatia a fatia, por migrações, a partir da fase 07.

**Por que vem aqui.** Depois da fase 04, porque só então se sabe quais módulos existem e quem é dono de cada dado. Antes da fase 06, porque identificadores, dinheiro e tempo aparecem nos contratos e a forma deles precisa estar decidida antes de ser publicada. Antes da fase 07, porque a primeira migração do esqueleto já grava nessas formas.

**As seis decisões, em ordem.**

| Ordem | Decisão | Custo de errar |
|---|---|---|
| 1 | Entidades centrais do fluxo e invariantes que o banco garante | Regra crítica garantida só na aplicação falha sob concorrência |
| 2 | Isolamento entre clientes (quando houver mais de um na mesma instalação) | Acrescentar o discriminador a todas as tabelas e consultas depois do lançamento |
| 3 | Identificadores: quem gera, formato, o que é exposto | Identificador já publicado em contratos e guardado por terceiros |
| 4 | Dinheiro: unidade, moeda, arredondamento | Valores históricos gravados com erro que não se recupera |
| 5 | Tempo: instante, data civil, fuso | Hora gravada sem zona só se corrige com fonte independente |
| 6 | Classificação, finalidade e retenção dos dados sensíveis | Dado pessoal coletado sem finalidade e espalhado em cópias |

**O que sai pronto.**

| Artefato | Forma mínima |
|---|---|
| Modelo conceitual do fluxo central | Entidades, relacionamentos e cardinalidades, só do escopo mínimo |
| Invariantes | Cada regra crítica com o mecanismo que a garante (chave, unicidade, restrição, transação) |
| Registros de decisão | Isolamento, identificadores, dinheiro e tempo |
| Inventário inicial de dados | Campo sensível, finalidade, dono, prazo de retenção |
| Política de migração | Toda mudança de esquema é migração versionada aplicada pelo pipeline |

**Fios que continuam aqui.** Segurança: o isolamento entre clientes e a classificação de dados sensíveis são decididos nesta fase e testados nas fases 07 e 08. Testes: cada invariante nomeia o teste que a prova, inclusive sob concorrência. Operação: decidir que o esquema só muda por migração versionada é o que permite reverter e recriar ambientes; objetivo de perda máxima de dados é registrado agora e ensaiado na fase 10.

**Iteração.** O modelo conceitual é revisto a cada fatia. As quatro decisões registradas não são revistas sem gatilho; quando mudam, a mudança é uma migração em etapas (expandir, migrar, contrair), não uma edição.

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| Entidades, atributos, relacionamentos e cardinalidade | [modelagem conceitual](../banco-de-dados/02-modelagem-conceitual.md) |
| Traduzir o modelo em tabelas e validar por formas normais | [modelagem lógica e normalização](../banco-de-dados/03-modelagem-logica-e-normalizacao.md) |
| Invariantes garantidas por chave, unicidade, restrição e exclusão | [chaves e integridade referencial](../banco-de-dados/04-chaves-e-integridade-referencial.md) |
| O que cada nível de isolamento protege; atualização perdida | [transações e níveis de isolamento](../banco-de-dados/12-transacoes-e-niveis-de-isolamento.md) |
| Mudar o esquema por migrações versionadas, sem indisponibilidade | [migrations de schema](../banco-de-dados/15-migrations-de-schema.md) |
| Agregado como fronteira de consistência transacional | [agregados](../design-de-codigo/13-agregados.md) |
| Impedir o conflito ou detectá-lo na escrita | [controle otimista e pessimista](../concorrencia-e-estado/11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md) |
| O que é tenant e qual é a unidade de isolamento | [fundamentos e modelos de tenancy](../multi-tenancy/01-fundamentos-e-modelos-de-tenancy.md) |
| Banco dedicado, schema dedicado ou coluna de tenant | [modelos de isolamento de dados](../multi-tenancy/02-modelos-de-isolamento-de-dados.md) |
| Propriedades de um identificador e critérios de escolha | [propriedades e critérios de identificadores](../tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores.md) |
| Forma textual dos identificadores que saem do sistema | [identificadores expostos e legíveis](../tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis.md) |
| Quantia e moeda em unidade mínima inteira; alocação | [modelagem de dinheiro](../tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md) |
| Gravar instante em tempo universal e compromisso em hora civil com zona | [persistência e transporte de tempo](../tempo-dinheiro-e-identificadores/03-persistencia-e-transporte-de-tempo.md) |
| Mapa de dados, classificação e finalidade | [inventário e classificação de dados](../ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados.md) |
| Prazo de retenção como par gatilho e duração | [política de retenção](../ciclo-de-vida-dos-dados/03-politica-de-retencao.md) |

## Regras

1. **DEVE** modelar agora apenas as entidades do fluxo central, com cardinalidades, e deixar as demais para a fatia que as usar. Porque: tabela modelada antes do uso é palpite que vira migração. Ver [modelagem conceitual](../banco-de-dados/02-modelagem-conceitual.md).
2. **DEVE** escrever cada invariante crítica e escolher o mecanismo que a garante para todo escritor, de preferência declarativo no banco. Porque: checar na aplicação e depois gravar falha quando duas requisições chegam juntas. Ver [chaves e integridade referencial](../banco-de-dados/04-chaves-e-integridade-referencial.md).
3. **DEVE** decidir o modelo de isolamento entre clientes antes do primeiro esquema e pôr o identificador do cliente em toda tabela que guarda dado dele, quando o produto atende mais de um cliente na mesma instalação. Porque: acrescentar o discriminador depois é a conversão mais cara. Ver [modelos de isolamento de dados](../multi-tenancy/02-modelos-de-isolamento-de-dados.md).
4. **DEVE** decidir identificadores opacos, imutáveis e nunca reaproveitados, com a forma exposta definida antes de aparecer em contrato. Porque: identificador publicado vira dependência de terceiros. Ver [propriedades e critérios de identificadores](../tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores.md).
5. **DEVE** representar dinheiro como quantia exata mais moeda, nunca em ponto flutuante, com o ponto de arredondamento definido. Porque: erro de centavo gravado não se recupera depois. Ver [modelagem de dinheiro](../tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro.md).
6. **DEVE** gravar fato ocorrido como instante em tempo universal e compromisso futuro como data e hora local mais identificador de fuso. Porque: regras de fuso mudam e hora sem zona não se reconstrói. Ver [persistência e transporte de tempo](../tempo-dinheiro-e-identificadores/03-persistencia-e-transporte-de-tempo.md).
7. **DEVE** registrar, para cada campo sensível, finalidade, dono e prazo de retenção, e não criar campo sem finalidade. Porque: minimizar na coleta é a proteção mais barata. Ver [inventário e classificação de dados](../ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados.md).
8. **DEVE** estabelecer que toda mudança de esquema é uma migração pequena, versionada e aplicada pelo pipeline, desde a primeira tabela. Porque: esquema editado à mão não se reproduz nem se reverte. Ver [migrations de schema](../banco-de-dados/15-migrations-de-schema.md).
9. **DEVE** registrar as decisões de isolamento, identificadores, dinheiro e tempo como decisões de mão única, no formato da fase 04. Porque: são as quatro que mais custam para reverter.
10. **DEVERIA** partir do esquema normalizado e só desnormalizar com evidência medida. Porque: redundância sem dono gera anomalia. Ver [modelagem lógica e normalização](../banco-de-dados/03-modelagem-logica-e-normalizacao.md).
11. **DEVERIA** registrar agora o objetivo de perda máxima de dados e de tempo de recuperação, mesmo sem implementar o ensaio. Porque: o número orienta a escolha do serviço de banco e é cobrado na fase 10.
12. **EVITAR** índices, particionamento, réplicas e ajuste de desempenho nesta fase. Porque: dependem de consultas reais, que ainda não existem.
13. **EVITAR** tabela, coluna ou tipo genérico "para o futuro" (campos extras, estrutura de chave e valor para tudo). Porque: flexibilidade presumida custa integridade agora.
14. **EVITAR** que o modelo de dados copie o formato de um sistema externo. Porque: o modelo próprio herda o desenho alheio; a tradução fica na borda.

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| a regra não pode ser violada nem sob concorrência | Garantir por restrição declarativa ou transação no banco; nomear o teste | Validar na aplicação |
| o produto atende vários clientes na mesma instalação | Decidir o modelo de isolamento e incluir o identificador do cliente desde a primeira tabela | Registrar "cliente único" e o gatilho de mudança |
| o identificador sai do sistema (API, tela, documento) | Formato opaco, com forma exposta decidida | Identificador interno simples |
| há valor monetário | Unidade mínima inteira ou decimal exato, mais moeda, mesmo com moeda única | Não se aplica |
| o dado descreve um compromisso futuro em horário local | Data e hora local mais fuso; instante derivado | Instante em tempo universal |
| o campo é dado pessoal sem finalidade declarada | Não criar | Criar com finalidade e prazo |
| a entidade não participa do fluxo central | Adiar até a fatia que a usar | Modelar agora |

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Índices além de chaves e unicidade | Consulta real com plano medido, a partir da fase 09 |
| Desnormalização e tabelas de leitura | Cenário de latência violado com consulta já otimizada |
| Particionamento, réplica, sharding | Volume ou utilização medidos acima do limite registrado na fase 04 |
| Histórico de alterações e auditoria de dados | Exigência legal identificada na fase 02 ou primeira disputa com cliente |
| Múltiplas moedas e câmbio | Primeiro cliente em outra moeda |
| Expurgo automatizado | Primeiro dado atingir o prazo de retenção registrado |
| Armazenamento analítico | Pergunta de negócio que o banco transacional não responde sem prejudicar a operação |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | Estrutura mínima para a pergunta; dados fictícios; nenhum dado pessoal real |
| Produto pequeno (1 a 3 pessoas) | Modelo do fluxo central, três ou quatro registros de decisão, inventário de uma página; cerca de 1 dia |
| Sistema crítico ou regulado | Modelo revisado por especialista de dados, classificação formal, retenção com base legal por campo, trilha de auditoria desde o primeiro esquema, cifragem definida por classe de dado |

## Checklist

**Ao planejar**

- [ ] Os módulos e o dono de cada dado vieram da fase 04?
- [ ] Os cenários de integridade e isolamento da fase 02 estão à mão?
- [ ] A lista de dados sensíveis da fase 01 foi trazida?

**Ao revisar (critério para avançar)**

- [ ] O modelo cobre todas as entidades do fluxo central e nenhuma fora dele?
- [ ] Cada invariante crítica tem mecanismo de garantia e teste nomeado?
- [ ] O isolamento entre clientes está decidido e registrado, ou "cliente único" está registrado com gatilho?
- [ ] Formato de identificador, representação de dinheiro e de tempo estão registrados como decisões?
- [ ] Todo campo sensível tem finalidade, dono e prazo?
- [ ] Está escrito que o esquema só muda por migração versionada?
- [ ] Os objetivos de perda máxima de dados e de tempo de recuperação têm número?
- [ ] Nada desta fase depende de consulta ou volume ainda não medidos?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Diagrama com dezenas de tabelas antes da primeira fatia | Cortar para as entidades do fluxo central |
| "Não pode haver sobreposição" garantido por consulta seguida de gravação | Mover a garantia para restrição ou transação no banco e testar em paralelo |
| Identificador do cliente ausente porque "por enquanto é um só" | Incluir agora, se o produto é vendido a vários clientes |
| Chave sequencial exposta em endereço ou documento | Trocar por identificador opaco antes de publicar |
| Valor monetário em ponto flutuante | Unidade mínima inteira ou decimal exato, mais moeda |
| Data e hora gravadas no fuso do servidor, sem zona | Instante em tempo universal ou hora local com fuso, conforme o fato |
| Campo de documento pessoal "porque pode ser útil" | Remover até existir finalidade |
| Esquema alterado direto no banco de desenvolvimento compartilhado | Migração versionada; banco próprio por pessoa e por execução do pipeline |
| Índices e particionamento definidos sem nenhuma consulta medida | Remover; adiar com gatilho |

## Exemplo agnóstico

Continuação do sistema de locação de equipamentos (ficha no [índice](./INDICE.md)).

```
fase: 05 (dia 8 de 30)
modelo_conceitual (6 tabelas iniciais):
  locadora 1--N loja 1--N equipamento
  equipamento 1--N reserva        reserva 0..1--1 contrato        contrato 1--N cobranca
  todas, exceto locadora, carregam locadora_id

invariantes:
  I1  um equipamento não tem duas reservas ativas com períodos sobrepostos (Q1)
      mecanismo: restrição de exclusão sobre (equipamento, período); teste: 100 tentativas paralelas, 1 sucesso
  I2  contrato nasce de uma reserva ativa, uma única vez
      mecanismo: unicidade de reserva em contrato
  I3  toda linha pertence a uma locadora e só ela a enxerga (Q2)
      mecanismo: locadora_id obrigatório + política de acesso por linha no banco

ADR-004  Isolamento por coluna locadora_id em tabelas compartilhadas, com política por linha
  alternativas: banco por locadora; schema por locadora
  gatilho de revisão: locadora exigir banco dedicado em contrato

ADR-005  Identificadores opacos, ordenáveis por tempo, gerados pela aplicação, com prefixo por tipo
  exemplos: res_..., ctr_..., eqp_...
  alternativas: sequencial do banco; aleatório puro
  nota: o identificador não é credencial; toda leitura passa por autorização

ADR-006  Dinheiro em centavos inteiros mais moeda; tempo em duas formas
  dinheiro: diária da betoneira = 12.000 centavos (R$ 120,00), moeda BRL
  fatos (retirada, devolução, pagamento): instante em tempo universal
  período da locação: datas locais da loja mais fuso; intervalo semiaberto [retirada, devolução)
    nunca vazio: retirada e devolução no mesmo dia ocupam [dia, dia + 1); intervalo vazio não se sobrepõe a nada
    e furaria I1, então uma restrição do banco exige devolução > retirada no período gravado
  conta: reserva de 10 a 13 de março = diárias dos dias 10, 11 e 12 = 3 x 12.000 = 36.000 centavos
  caução pré-autorizada: 50.000 centavos, valor separado das diárias

inventario_de_dados_sensiveis:
  reserva.locatario_documento  finalidade: identificar o locatário no contrato  retenção: 5 anos após o fim do contrato (prazo do exemplo)
  reserva.locatario_telefone   finalidade: contato sobre a locação              retenção: a mesma do documento
  dados de cartão    não armazenados; ficam no provedor de pagamento
objetivos: perda máxima de dados de 1 hora; recuperação em até 4 horas (ensaio na fase 10)
politica: todo esquema muda por migração versionada aplicada pelo pipeline
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications* — https://dataintensive.net/ — embasa: escolha de armazenamento guiada por confiabilidade, escalabilidade e manutenibilidade e pela comparação de trade-offs (aberta só a página de apresentação do livro; conteúdo citado por conhecimento consolidado).
- Martin Fowler, *Patterns of Enterprise Application Architecture*, padrão Money (catálogo online) — https://martinfowler.com/eaaCatalog/money.html — embasa: dinheiro como tipo próprio que cuida de moeda e de arredondamento para não perder centavos (aberto só o resumo do catálogo; a discussão completa está no cap. 18, não aberto).

**Artigos/papers**

- Pramod Sadalage e Martin Fowler, "Evolutionary Database Design" — https://martinfowler.com/articles/evodb.html — embasa: toda mudança de banco como migração pequena e versionada, artefatos de banco no mesmo repositório, banco próprio por pessoa, integração contínua das mudanças, fase de transição para mudanças destrutivas.

**Blogs**

- Danilo Sato, "ParallelChange" — https://martinfowler.com/bliki/ParallelChange.html — embasa: mudança incompatível em três fases (expandir, migrar, contrair).

**Sites/guias de referência**

- IETF, RFC 9562, "Universally Unique IDentifiers (UUIDs)" (2024) — https://www.rfc-editor.org/rfc/rfc9562 — embasa: identificador ordenável por tempo com melhor localidade em índice de banco; tratar o identificador como opaco; nunca usá-lo como capacidade de segurança (lidos os primeiros 100 mil caracteres do documento).
