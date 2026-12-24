---
assunto: "construcao-do-zero"
topico: "esqueleto-ambulante-com-pipeline"
resumo: "Fase 07 da construção do zero: o foco é pôr no ar a fatia mais fina que atravessa todos os componentes e a integração de maior risco, em código de produção, com build, testes, migração e implantação automatizados, autenticação real e observabilidade mínima."
quando_ler: "com arquitetura, decisões de dados e contratos registrados, antes de construir qualquer funcionalidade; é o primeiro código do produto"
relacionados: [construcao-do-zero/04-arquitetura-e-registro-de-decisoes, construcao-do-zero/06-contratos, construcao-do-zero/08-linha-de-base-de-seguranca-e-identidade, construcao-do-zero/09-primeira-fatia-vertical-com-testes, planejamento-e-requisitos/16-arquitetura-minima-viavel, entrega-continua/02-integracao-continua, entrega-continua/04-pipeline-de-implantacao, infraestrutura-e-runtime/02-aplicacao-de-doze-fatores, infraestrutura-e-runtime/14-ambientes-e-paridade, infraestrutura-e-runtime/15-infraestrutura-como-codigo, testes-e-qualidade/11-testes-ponta-a-ponta-e-de-aceitacao, observabilidade-e-operacao/03-logs-estruturados]
---
# Fase 07: esqueleto ambulante com pipeline

## Conceitos

**Foco desta fase.** Provar que as decisões das fases 04 a 06 funcionam juntas, no ambiente real, antes de existir funcionalidade. O esqueleto ambulante é uma implementação minúscula que executa uma função pequena de ponta a ponta e liga os componentes principais. O pipeline é o caminho único e automatizado do repositório até o ambiente. Os dois nascem juntos: esqueleto sem pipeline só prova que funciona na máquina de quem escreveu.

**Por que vem aqui.** É o primeiro código do produto e vem antes das funcionalidades porque a maior fonte de surpresa tardia é integração, ambiente e ferramental, não regra de negócio. Vem depois das fases 04 a 06 porque grava dado, expõe contrato e usa identificadores cujas formas são de mão única. A definição e as regras do esqueleto estão em [arquitetura mínima viável](../planejamento-e-requisitos/16-arquitetura-minima-viavel.md); esta fase diz o que precisa estar de pé e em que ordem.

**Ordem de montagem.**

| Passo | O que fica de pé | O que prova |
|---|---|---|
| 1 | Repositório, build reproduzível e ambiente local em um comando | Qualquer pessoa do time começa em minutos |
| 2 | Pipeline: build, testes e análise a cada envio à linha principal | Integração contínua desde o primeiro dia |
| 3 | Ambiente real definido como código e implantação automática | O caminho até o ambiente existe e se repete |
| 4 | Uma operação do contrato, com autenticação real | Identidade e contrato funcionam de ponta a ponta |
| 5 | Persistência real, com a primeira migração aplicada pelo pipeline | Esquema, isolamento e invariantes valem no banco de verdade |
| 6 | A integração externa de maior risco, com contrato real em ambiente de teste do fornecedor | O risco de integração da fase 03 foi exposto |
| 7 | Observabilidade mínima: log estruturado com correlação, uma métrica, verificação de saúde | Dá para saber se está no ar e por que falhou |
| 8 | Um teste de ponta a ponta no ambiente implantado e a verificação de pelo menos um cenário de qualidade | O conjunto funciona e a régua da fase 02 já mede |

**O que sai pronto.**

| Artefato | Forma mínima |
|---|---|
| Repositório com esqueleto | Código de produção: revisado, testado, versionado |
| Pipeline | Um caminho automatizado até o ambiente, sem passo manual, com duração medida |
| Ambiente real | Definido como código; configuração e segredos injetados na execução |
| Migração inicial | Versionada e aplicada pelo pipeline |
| Testes | Um de ponta a ponta no ambiente implantado; os de nível inferior que a fatia pede |
| Verificações estruturais | As regras anotadas na fase 04, rodando no pipeline |
| Observabilidade mínima | Log estruturado com identificador de correlação, uma métrica de negócio, verificação de saúde |

**Segurança, testes e operação começam aqui em código, não na fase 08, 09 ou 10.** O esqueleto já tem autenticação real, autorização por cliente na única operação, tráfego cifrado, segredos fora do repositório, teste automatizado e telemetria mínima. As fases 08, 09 e 10 aprofundam cada fio; nenhuma delas o inicia.

**Iteração.** Volta-se à fase quando entra um componente novo (novo tipo de cliente, novo terceiro, tarefa em segundo plano): ele ganha primeiro uma travessia mínima pelo pipeline e só depois funcionalidade. Se o esqueleto contradiz um registro de decisão, a decisão é reaberta agora, enquanto é barato.

**Onde está o conhecimento.**

| Tema | Tópico dono |
|---|---|
| Esqueleto ambulante, código traçante, protótipo e spike | [arquitetura mínima viável](../planejamento-e-requisitos/16-arquitetura-minima-viavel.md) |
| Integrar na linha principal todo dia, com conserto imediato de quebra | [integração contínua](../entrega-continua/02-integracao-continua.md) |
| Ramos curtos e desenvolvimento na linha principal | [trunk-based development e estratégias de ramificação](../entrega-continua/03-trunk-based-development-e-estrategias-de-ramificacao.md) |
| Estágios, portões, artefato construído uma vez e promovido | [pipeline de implantação](../entrega-continua/04-pipeline-de-implantacao.md) |
| Ordem de implantação entre schema e versões da aplicação | [migrations sem downtime coordenadas com a implantação](../entrega-continua/11-migrations-sem-downtime-coordenadas-com-a-implantacao.md) |
| Contrato entre aplicação e plataforma | [aplicação de doze fatores](../infraestrutura-e-runtime/02-aplicacao-de-doze-fatores.md) |
| Configuração recebida sem reconstrução, validada na partida | [configuração em runtime](../infraestrutura-e-runtime/13-configuracao-em-runtime.md) |
| Quais ambientes ter e que paridade importa | [ambientes e paridade](../infraestrutura-e-runtime/14-ambientes-e-paridade.md) |
| Infraestrutura definida e alterada por código versionado | [infraestrutura como código](../infraestrutura-e-runtime/15-infraestrutura-como-codigo.md) |
| Verificações de partida, vivacidade e prontidão | [verificações de saúde e prontidão](../infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao.md) |
| Poucas jornadas críticas de ponta a ponta | [testes ponta a ponta e de aceitação](../testes-e-qualidade/11-testes-ponta-a-ponta-e-de-aceitacao.md) |
| Testar junto com as dependências reais | [testes de integração](../testes-e-qualidade/09-testes-de-integracao.md) |
| Ambiente de teste do fornecedor e simuladores | [sandbox e testes de integrações com terceiros](../integracao-e-legado/07-sandbox-e-testes-de-integracoes-com-terceiros.md) |
| Log como evento estruturado, com correlação | [logs estruturados](../observabilidade-e-operacao/03-logs-estruturados.md) |
| Onde e como instrumentar | [instrumentação de aplicações](../observabilidade-e-operacao/02-instrumentacao-de-aplicacoes.md) |
| Guardar e entregar credenciais sem expô-las | [gestão de segredos](../seguranca-por-design/10-gestao-de-segredos.md) |
| Levar o contexto do cliente até o último acesso a dados | [resolução e propagação do contexto de tenant](../multi-tenancy/03-resolucao-e-propagacao-do-contexto-de-tenant.md) |
| Ambiente de desenvolvimento reproduzível | [ambiente de desenvolvimento local](../sociotecnico/15-ambiente-de-desenvolvimento-local.md) |

## Regras

1. **DEVE** construir o esqueleto antes de qualquer funcionalidade, escolhendo a fatia de menor valor funcional que atravesse todos os componentes principais. Porque: expõe a incerteza de integração e de ambiente quando corrigir ainda é barato.
2. **DEVE** montar o pipeline no primeiro dia da fase e fazer todo código chegar ao ambiente só por ele. Porque: passo manual é fonte de variação e o hábito de contorná-lo se instala cedo. Ver [pipeline de implantação](../entrega-continua/04-pipeline-de-implantacao.md).
3. **DEVE** implantar o esqueleto em ambiente real ou equivalente, definido como código, com configuração e segredos fora do artefato. Porque: ambiente montado à mão não se reproduz e metade do risco está na implantação. Ver [infraestrutura como código](../infraestrutura-e-runtime/15-infraestrutura-como-codigo.md) e [gestão de segredos](../seguranca-por-design/10-gestao-de-segredos.md).
4. **DEVE** escrever o esqueleto como código de produção, revisado e testado. Porque: ele não é descartado; é a base de todas as fatias.
5. **DEVE** implementar a operação do esqueleto pelo contrato da fase 06 e verificar no pipeline que a implementação concorda com a descrição formal. Porque: é o momento mais barato de descobrir que o contrato não se sustenta.
6. **DEVE** usar autenticação real e aplicar o isolamento entre clientes na operação do esqueleto, com teste automatizado de acesso cruzado. Porque: segurança básica é inegociável desde a primeira entrega e o retrofit em dados existentes é caro. Ver [resolução e propagação do contexto de tenant](../multi-tenancy/03-resolucao-e-propagacao-do-contexto-de-tenant.md).
7. **DEVE** aplicar a primeira migração pelo pipeline, no banco real, com as invariantes da fase 05. Porque: valida a política de migração antes de haver dado a perder.
8. **DEVE** incluir a integração externa de maior risco, chamando o contrato real do fornecedor em ambiente de teste. Porque: integração é a principal causa de surpresa tardia. Ver [sandbox e testes de integrações com terceiros](../integracao-e-legado/07-sandbox-e-testes-de-integracoes-com-terceiros.md).
9. **DEVE** instalar observabilidade mínima: log estruturado com identificador de correlação, uma métrica e verificação de saúde. Porque: é o sensor que dirá, nas fases seguintes, quando algo deixou de bastar. Ver [logs estruturados](../observabilidade-e-operacao/03-logs-estruturados.md).
10. **DEVE** ter pelo menos um teste de ponta a ponta rodando contra o ambiente implantado e verificar pelo menos um cenário de qualidade da fase 02. Porque: o esqueleto existe para provar conexões e a régua precisa começar a medir.
11. **DEVE** manter a linha principal sempre verde e tratar pipeline quebrado como parada de linha. Porque: trabalho novo sobre base quebrada multiplica o custo do conserto. Ver [integração contínua](../entrega-continua/02-integracao-continua.md).
12. **DEVERIA** fazer o esqueleto subir localmente com um comando e servir de ponto de partida de toda pessoa nova. Porque: ele é a referência viva da arquitetura. Ver [ambiente de desenvolvimento local](../sociotecnico/15-ambiente-de-desenvolvimento-local.md).
13. **DEVERIA** manter o tempo do pipeline dentro de um orçamento curto e medi-lo desde já. Porque: pipeline lento desestimula integrar com frequência.
14. **DEVERIA** automatizar no pipeline as regras estruturais anotadas na fase 04. Porque: é o momento em que a regra custa quase nada para impor.
15. **EVITAR** esqueleto que atravessa só uma camada, usa dados fixos ou não é implantado. Porque: não valida as conexões, que são o propósito.
16. **EVITAR** engordar o esqueleto com funcionalidade. Porque: cada regra de negócio a mais adia a prova de que o caminho até o ambiente funciona.
17. **EVITAR** ambiente de produção criado só na véspera do lançamento. Porque: a primeira implantação em produção é sempre a que mais falha; ela deve acontecer nesta fase, sem usuários.

## Decisões

**O que fazer agora e o que adiar**

| Se | Faça | Senão |
|---|---|---|
| o risco dominante é técnico ou de integração | Esqueleto completo, com todos os componentes e o terceiro real | Ver a nota minoritária abaixo |
| o fornecedor tem ambiente de teste | Chamar o contrato real nesse ambiente, dentro do esqueleto | Simulador próprio derivado do contrato, com verificação marcada para a fase 09 |
| há cliente (web ou móvel) separado do servidor | O esqueleto inclui uma tela mínima que chama a operação | Só o servidor, exercitado pelo teste de ponta a ponta |
| há tarefa em segundo plano na arquitetura | Uma tarefa mínima atravessa o pipeline agora | Adiar até a primeira fatia que precisar |
| a equipe ainda não tem ambiente de produção | Criar por código nesta fase e implantar o esqueleto nele | Usar o existente, com a mesma definição dos demais ambientes |
| o esqueleto contradiz um registro de decisão | Reabrir a decisão agora, com registro novo | Seguir |

> Nota (posição minoritária): quando a pergunta dominante é de mercado e não de viabilidade técnica, defende-se entregar a interface na forma final sobre um back-end provisório (serviços prontos de terceiros, arquivos), substituído por partes. Ganha tempo até o primeiro valor e adia exatamente o que o esqueleto expõe. A posição adotada é o esqueleto completo sempre que houver risco técnico ou de integração alto.

**Adiado nesta fase, com o gatilho que tira do adiamento**

| Adiado | Gatilho |
|---|---|
| Demais operações do contrato | Fatias verticais, da fase 09 em diante |
| Estratégias de implantação gradual e chaves de funcionalidade | Fase 11, ou primeira mudança arriscada com usuários reais |
| Métricas, alertas, painéis e plantão | Fase 10 |
| Modelo de autorização por papéis e endurecimento | Fase 08 |
| Ambientes além de um de teste e um de produção | Necessidade concreta (homologação por cliente, teste de carga) |
| Cache de build e paralelismo do pipeline | Duração do pipeline passar do orçamento definido |

**Rigor conforme o porte**

| Contexto | Rigor |
|---|---|
| Protótipo descartável | Sem esqueleto nem pipeline; roda onde o autor conseguir mostrar |
| Produto pequeno (1 a 3 pessoas) | Uma unidade, um ambiente de teste e um de produção, pipeline de poucos minutos, um teste de ponta a ponta; cerca de 1 semana |
| Sistema crítico ou regulado | Ambientes segregados com controle de acesso, trilha de quem implantou o quê, artefato assinado, aprovação registrada no pipeline, cenários de segurança e recuperação verificados já no esqueleto |

## Checklist

**Ao planejar**

- [ ] A fatia do esqueleto foi escolhida e toca todos os componentes e o terceiro de maior risco?
- [ ] O ambiente de teste do fornecedor e as credenciais de teste estão disponíveis?
- [ ] A operação do esqueleto está na descrição formal do contrato?
- [ ] O orçamento de tempo do pipeline foi definido?

**Ao revisar (critério para avançar)**

- [ ] Um envio à linha principal chega ao ambiente real sem passo manual?
- [ ] A implantação em produção já aconteceu ao menos uma vez, sem usuários?
- [ ] A operação responde com autenticação real e o teste de acesso cruzado entre clientes passa?
- [ ] A migração foi aplicada pelo pipeline no banco real?
- [ ] A chamada ao terceiro de maior risco usa o contrato real?
- [ ] O teste de ponta a ponta roda contra o ambiente implantado e está verde?
- [ ] Pelo menos um cenário de qualidade tem verificação automatizada?
- [ ] Há log estruturado com correlação, uma métrica e verificação de saúde?
- [ ] Nenhum segredo está no repositório e a configuração vem de fora do artefato?
- [ ] Uma pessoa que não escreveu o esqueleto consegue cloná-lo, rodá-lo e testá-lo em minutos?
- [ ] A duração do pipeline foi medida e está dentro do orçamento?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Esqueleto" que é só a interface com dados fixos | Refazer atravessando persistência, identidade, terceiro e implantação |
| Funciona na máquina de quem escreveu e em nenhum outro lugar | Automatizar build e implantação; ambiente como código |
| Pipeline planejado "para quando o projeto estabilizar" | Montar no primeiro dia; o projeto estabiliza por causa dele |
| Autenticação simulada "só no esqueleto" | Usar o provedor real desde já |
| Terceiro substituído por função que devolve sucesso | Chamar o contrato real em ambiente de teste |
| Banco criado à mão no ambiente | Migração versionada aplicada pelo pipeline |
| Três semanas no esqueleto, com cinco funcionalidades dentro | Cortar para uma operação; o resto é fatia |
| Segredo ou chave de acesso no repositório | Revogar, mover para cofre ou injeção na execução, varrer o histórico |
| Primeira implantação em produção no dia do lançamento | Implantar o esqueleto em produção nesta fase |
| Linha principal vermelha por dias | Parar e consertar; quebra é prioridade do time |

## Exemplo agnóstico

Continuação do sistema de locação de equipamentos (ficha no [índice](./INDICE.md)).

```
fase: 07 (dias 10 a 14 de 30)
fatia_do_esqueleto: atendente autenticado da locadora A cria uma reserva;
                    o sistema pré-autoriza a caução no provedor de pagamento e grava
operacoes_implementadas: 1 de 6 (criar_reserva)

montagem:
  dia 10  repositório, build, ambiente local em um comando, pipeline rodando a cada envio
  dia 11  ambientes de teste e de produção criados por código; implantação automática; verificação de saúde
  dia 12  criar_reserva com token real do provedor de identidade (ADR-003);
          migração 001 aplicada pelo pipeline: 6 tabelas, locadora_id, política por linha (ADR-004),
          restrição de exclusão de períodos (I1)
  dia 13  PortaDePagamento chamando pre_autorizar no ambiente de teste do provedor (R2);
          log estruturado com correlação; métrica reservas_criadas
  dia 14  testes fechando a fase; primeira implantação em produção, sem usuários

pipeline (orçamento: 10 minutos; medido: 6):
  build -> testes de unidade e de integração -> verificação do contrato (ADR-007)
        -> verificação de dependências entre módulos (ADR-001)
        -> implantação em teste, com migração -> teste de ponta a ponta -> implantação em produção

testes_ao_fim_da_fase:
  ponta a ponta (1), no ambiente de teste:
    dado atendente da locadora A autenticado
    quando cria reserva da betoneira de 10 a 13 de março
    então a reserva existe com locadora_id = A
      e a caução de 50.000 centavos foi pré-autorizada no provedor
      e o atendente da locadora B, ao tentar reservar esse mesmo equipamento da locadora A,
        recebe nao_encontrado                                               (Q2)
  integração, com banco real efêmero:
    100 tentativas paralelas de reservar o mesmo período -> 1 sucesso, 99 periodo_indisponivel   (Q1, fecha R1)

riscos_apos_a_fase: R1 fechado; R2 exposto e tratado (p95 da pré-autorização em teste: 320 ms, abaixo do gatilho de 500 ms);
                    R4 com primeiro teste; R3 e R5 seguem abertos
```

## Referências

**Livros**

- Steve Freeman e Nat Pryce, *Growing Object-Oriented Software, Guided by Tests*, cap. 4 ("Kick-Starting the Test-Driven Cycle") e cap. 10 ("The Walking Skeleton") — https://growing-object-oriented-software.com/toc.html — embasa: o esqueleto ambulante como primeiro teste e primeiro passo de um projeto (aberto só o sumário oficial, que traz os títulos das seções; texto dos capítulos não aberto, citado por conhecimento consolidado).
- Jez Humble e David Farley, *Continuous Delivery* (2010), site do livro — https://continuousdelivery.com/foundations/ — embasa: entrega contínua apoiada em três fundamentos: gestão de configuração abrangente, integração contínua e teste contínuo (aberta a página de fundamentos do site, que lista o livro; a página não cita o nome de Farley; texto do livro não aberto).

**Artigos/papers**

- Martin Fowler, "Continuous Integration" — https://martinfowler.com/articles/continuousIntegration.html — embasa: build automatizado e autotestável, envio diário à linha principal, conserto imediato de build quebrado, orientação de build de dez minutos, teste em clone de produção, implantação automatizada.

**Blogs**

- Gojko Adzic, "Forget the walking skeleton, put it on crutches" (2014) — https://gojko.net/2014/06/09/forget-the-walking-skeleton-put-it-on-crutches/ — embasa: definição de esqueleto ambulante atribuída a Alistair Cockburn (implementação minúscula que executa uma função de ponta a ponta e liga os componentes principais) e a alternativa minoritária das muletas.
- Jeff Patton, "The New User Story Backlog is a Map" — https://www.jpattonassociates.com/the-new-backlog/ — embasa: o esqueleto como o menor sistema possível com funcionalidade de ponta a ponta, construído primeiro.

**Sites/guias de referência**

- The Twelve-Factor App — https://12factor.net/ — embasa: base de código única versionada, dependências declaradas, configuração no ambiente, separação entre build, release e execução, paridade entre desenvolvimento e produção, logs como fluxo de eventos.
- DORA, "Capabilities" — https://dora.dev/capabilities/ — embasa: integração contínua, automação de implantação, desenvolvimento na linha principal, automação de testes e gestão de mudanças de banco catalogadas como capacidades associadas ao desempenho de entrega (aberta a página de catálogo, não os artigos de cada capacidade).
