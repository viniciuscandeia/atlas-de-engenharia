---
assunto: integracao-e-legado
topico: antipadroes-e-criterios-de-escolha-em-integracao
resumo: "Antipadrões recorrentes de integração e de substituição de legado, e guia de decisão para escolher estilo de integração, nível de isolamento, sincronização e estratégia de legado."
quando_ler: "ao desenhar ou revisar uma integração nova com sistema externo, ao decidir o que fazer com um legado (encapsular, estrangular, reescrever, manter) ou ao diagnosticar integração que dá incidentes recorrentes"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/02-padroes-de-integracao-empresarial, integracao-e-legado/04-camada-anticorrupcao, integracao-e-legado/09-consumo-de-webhooks-de-terceiros, integracao-e-legado/10-polling-e-sincronizacao-incremental, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/14-encapsulamento-de-sistemas-legados, integracao-e-legado/15-strangler-fig, integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado]
---
# Antipadrões e critérios de escolha em integração e legado

## Conceitos

Este tópico é uma síntese de decisão. Cada técnica citada é detalhada em seu tópico próprio; aqui ficam os modos de falha recorrentes e os critérios para escolher entre alternativas.

**Quatro decisões independentes** estruturam qualquer integração com sistema externo ou legado:

1. **Estilo de integração**: chamada síncrona, mensagem/evento assíncrono, troca de arquivo, lote, ou banco compartilhado. Ver [fundamentos](./01-fundamentos-de-integracao-entre-sistemas.md) e [padrões empresariais](./02-padroes-de-integracao-empresarial.md). Os estilos clássicos são transferência de arquivo, banco compartilhado, chamada remota e mensageria; nenhum é superior em tudo, e uma mesma integração pode combinar estilos.
2. **Nível de isolamento**: quanto do modelo, dos erros e do ritmo do outro lado pode entrar no seu domínio. Vai de um adaptador fino a uma [camada anticorrupção](./04-camada-anticorrupcao.md) completa.
3. **Estratégia de sincronização**: como o estado local converge com o estado remoto. Combina [notificação](./09-consumo-de-webhooks-de-terceiros.md), [polling incremental](./10-polling-e-sincronizacao-incremental.md) e [reconciliação](./11-reconciliacao-com-sistemas-externos.md).
4. **Estratégia de substituição de legado**: manter, [encapsular](./14-encapsulamento-de-sistemas-legados.md), [estrangular](./15-strangler-fig.md) ou reescrever, com [coexistência e migração de dados](./16-coexistencia-e-migracao-de-dados-do-legado.md).

**Por que antipadrões merecem catálogo próprio.** Integrações falham por acúmulo de decisões locais razoáveis, não por um erro único. O custo aparece tarde: no incidente em que dados divergem sem alarme, na mudança do fornecedor que quebra dezenas de pontos, ou no programa de substituição que nunca termina. O catálogo abaixo lista o sinal observável de cada falha para permitir detecção cedo.

**Princípio unificador.** O custo de uma integração é dominado pelo custo de mudar depois, não pelo custo de fazê-la funcionar agora. Toda escolha deve ser julgada por: onde fica o conhecimento do outro lado (deve estar em um só lugar), quem detecta quando algo diverge (deve existir um mecanismo, não a sorte) e se a decisão pode ser refeita em prazo curto.

## Regras

### Estrutura e acoplamento

1. **DEVE** concentrar o conhecimento de cada sistema externo em um único módulo de borda (adaptador ou camada anticorrupção). Porque: espalhar o modelo do fornecedor pelo domínio transforma cada mudança dele em mudança do sistema inteiro.
2. **DEVE** manter lógica de negócio nos sistemas que são donos do domínio, e deixar o mediador (barramento, gateway, orquestrador de integração) apenas com roteamento, transformação de formato e preocupações transversais. Porque: regra de negócio em infraestrutura central cria acoplamento, reduz transparência e aumenta dependência de fornecedor sem ganho claro.
3. **DEVE** tratar o modelo do terceiro como linguagem estrangeira: traduzir na borda para termos do seu domínio, inclusive estados, códigos de erro e unidades. Porque: tipos e enumerações do terceiro dentro do domínio fazem o fornecedor ditar a evolução do seu modelo.
4. **EVITAR** integração ponto a ponto crescendo sem inventário. Porque: com N sistemas há até N(N-1)/2 ligações, cada uma com contrato, falhas e dono próprios; o emaranhado só é visível quando já é caro.
5. **EVITAR** trocar o emaranhado por um ponto central sem mudar a responsabilidade. Porque: um mediador que absorve as mesmas ligações apenas esconde o emaranhado dentro de uma caixa.
6. **EVITAR** integrar por leitura ou escrita direta nas tabelas de outro sistema sem contrato e sem decisão explícita. Porque: o esquema interno de outro sistema muda sem aviso e a falha aparece como dado errado, não como erro. Ver [banco compartilhado](./05-integracao-via-banco-compartilhado.md).

### Confiabilidade e consistência

7. **DEVE** tratar notificação (webhook, evento) como dica de que algo mudou, não como fonte da verdade. Porque: notificações podem ser perdidas, duplicadas, atrasadas ou fora de ordem; sem verificação o estado local diverge em silêncio.
8. **DEVE** prever reconciliação periódica contra a fonte para toda integração que mantém cópia de estado externo. Porque: sem ela, divergências só aparecem quando um usuário reclama, e o tamanho do desvio é desconhecido.
9. **DEVE** tornar consumidores idempotentes e deduplicar por identificador do evento ou da operação. Porque: entrega ao-menos-uma-vez é o contrato realista em toda borda de rede.
10. **EVITAR** escrita dupla (gravar em dois sistemas na mesma operação sem mecanismo atômico ou compensação). Porque: a falha entre as duas escritas deixa os sistemas inconsistentes e não há ordem de escrita que a evite. Use um registro único de intenção (fila transacional de saída), uma única fonte de verdade com replicação, ou compensação com reconciliação.
11. **DEVE** definir, para cada dado replicado, qual sistema é a fonte da verdade e em que direção a correção flui. Porque: sem dono, a reconciliação não sabe quem corrige quem.
12. **DEVE** aplicar timeout, limite de tentativas com recuo e disjuntor a toda chamada ao exterior. Porque: o terceiro vai ficar indisponível; sem limites a falha dele vira a sua. Ver [indisponibilidade de terceiros](./08-indisponibilidade-de-terceiros.md).

### Ambientes e testes

13. **EVITAR** tratar o ambiente de testes do terceiro (sandbox) como equivalente ao de produção. Porque: sandboxes divergem em dados, limites, latência, validações, falhas e ordem de eventos; aprovação no sandbox não prova comportamento real. Ver [sandbox e testes](./07-sandbox-e-testes-de-integracoes-com-terceiros.md).
14. **DEVERIA** validar a integração em produção com tráfego controlado (conta de teste real, execução sombra, comparação em paralelo) antes de depender dela. Porque: só produção revela limites reais, formatos reais e falhas reais.

### Substituição de legado

15. **EVITAR** reescrita total de sistema em uso como estratégia padrão. Porque: o código antigo carrega correções de casos reais que ninguém documentou; a paridade de funcionalidades vira alvo móvel; o negócio fica meses ou anos sem entrega; e não há garantia de que a nova equipe não repita os erros antigos.
16. **DEVE** entregar a substituição em fatias que gerem valor e permitam desligar partes do legado (estrangulamento). Porque: reduz risco, antecipa retorno e deixa o aprendizado de cada etapa orientar a seguinte.
17. **DEVE** definir critério e data de desligamento de cada parte do legado antes de começar a migrar. Porque: sem critério de fim, a coexistência vira estado permanente e o custo de manter dois sistemas se soma, em vez de substituir.
18. **DEVE** tratar a arquitetura transitória (código de coexistência, sincronização, roteamento) como custo explícito, com plano de remoção. Porque: ela é descartável por definição; se ninguém planeja removê-la, ela permanece.
19. **DEVE** investigar dependências ocultas do legado (relatórios, cargas, consumidores informais, regras implícitas) antes de desligar qualquer componente. Porque: o que parece morto costuma alimentar um processo de negócio que ninguém lembrava.
20. **DEVERIA** mudar também a organização (donos, ritmo de entrega, aprovação de mudanças) quando a causa do legado é organizacional. Porque: trocar só a tecnologia repete o resultado e reinicia o ciclo de substituições.
21. **EVITAR** adotar tecnologia ou estilo por moda ou por imitação de empresas de escala muito maior. Porque: o custo de complexidade não vem acompanhado do benefício quando o problema não o exige.

## Decisões

### Escolha do estilo de integração

| Se | Faça | Senão |
|---|---|---|
| Precisa de resposta imediata para decidir o fluxo do usuário e o outro lado tem disponibilidade e latência compatíveis | Chamada síncrona com timeout, tentativa limitada e disjuntor | Se o outro lado é instável ou lento, desacople por fila ou mensagem |
| A operação pode ser concluída depois sem o usuário esperar, ou o outro lado precisa absorver picos | Mensagem ou evento assíncrono, com consumidor idempotente | Se há ordem estrita e estado compartilhado complexo, avalie chamada síncrona com idempotência |
| O terceiro só oferece arquivo (formato fixo, janela diária, volume alto, parceiro regulado) | Integração por arquivo com validação, nome e checksum, controle de recebimento e reprocessamento. Ver [arquivo](./12-integracao-por-arquivo.md) | Se o terceiro também oferece API, prefira a API para o fluxo corrente e deixe o arquivo para carga inicial ou conciliação |
| O volume é grande, a latência de horas é aceitável e a janela é conhecida | Lote com particionamento, pontos de retomada e reprocessamento. Ver [lote](./13-integracao-em-lote.md) | Se o negócio exige frescor de minutos, use eventos ou polling incremental |
| Dois sistemas do mesmo time e mesmo ciclo de vida precisam do mesmo dado, e o esquema é contrato assumido | Banco compartilhado só em área estável, com visões ou esquema de contrato e dono único de escrita | Senão, exponha o dado por API ou evento; nunca tabelas internas de terceiro |
| Mais de uma necessidade na mesma integração (tempo real mais correção) | Combine estilos: evento ou chamada para o fluxo corrente, lote ou arquivo para carga e reconciliação | Um estilo único só se a necessidade for única |

> Nota (posição minoritária): parte da literatura trata mensageria como o melhor estilo padrão para a maioria das integrações. A posição mais cautelosa, adotada aqui, é que o estilo segue o requisito de frescor, acoplamento temporal e disponibilidade do outro lado, e que mensageria acrescenta infraestrutura e dependência que precisam se justificar.

### Escolha do nível de isolamento

| Se | Faça | Senão |
|---|---|---|
| O terceiro é periférico, a API é estável, simples e usa conceitos próximos ao seu domínio, e a troca de fornecedor é improvável | Adaptador fino: uma interface sua, uma implementação, tradução mínima de erros e tipos | Suba de nível se qualquer condição falhar |
| O modelo do terceiro difere do seu (estados, identificadores, semântica), ou o terceiro muda com frequência | Camada anticorrupção com tradução de modelo, erros e estados, testes de contrato próprios | Adaptador fino com monitoramento de mudança |
| A integração toca o núcleo do negócio, ou há legado com modelo de dados ruim | Camada anticorrupção completa mais modelo próprio; ninguém fora da borda vê o modelo externo | Não aceite o modelo externo "só por ora" |
| Pode haver mais de um fornecedor para a mesma capacidade | Interface substituível por capacidade, com contrato de comportamento e testes que rodam contra qualquer implementação. Ver [dependência de fornecedores](./17-dependencia-de-fornecedores-e-multiplos-provedores.md) | Fronteira do fornecedor com um adaptador; evite interface neutra entre provedores sem segundo provedor concreto nem probabilidade de troca registrada |
| O modelo canônico é proposto para N sistemas | Use só onde há ao menos quatro participantes (com três, o número de tradutores empata) e ritmo de mudança coordenado. Ver [modelo canônico](./03-modelo-canonico-e-traducao-de-dados.md) | Tradução ponto a ponto na borda de cada consumidor |

Regra prática de custo: isolamento é seguro de contratar e caro de remover. Comece com adaptador fino em integração periférica e promova a camada completa ao primeiro sinal de vazamento do modelo externo (tipos do terceiro em assinaturas do domínio, condicionais por fornecedor fora da borda).

### Escolha da estratégia de sincronização

| Se | Faça | Senão |
|---|---|---|
| O terceiro emite notificações e a perda ocasional é tolerável por minutos | Notificação como gatilho, consulta ao recurso para obter o estado atual, e reconciliação periódica | Sem reconciliação, não use só notificação |
| O terceiro não emite notificações ou elas são pouco confiáveis | Polling incremental por cursor ou marca de modificação, com sobreposição de janela, mais reconciliação | Polling por faixa de datas sem cursor só para volume pequeno |
| A divergência tem custo financeiro, regulatório ou de confiança | Os três juntos: notificação para latência, polling para recuperação rápida, reconciliação completa para garantia, com relatório de divergência e dono | Reconciliação mais espaçada para dados de baixo valor |
| O volume ou limite de requisições torna o polling caro | Aumente o intervalo, filtre por modificados, use extração em lote fora de horário | Negocie notificação com o terceiro |
| O dado local é só cache sem decisão crítica | Expiração por tempo e leitura sob demanda; sem reconciliação formal | Se decisões dependem dele, trate como cópia e reconcilie |

### Escolha da estratégia de substituição de legado

| Se | Faça | Senão |
|---|---|---|
| O legado atende, muda pouco e não bloqueia o negócio | Manter, com testes de caracterização e documentação mínima; encapsule se vazar para novos sistemas | Reavalie por custo de mudança, não por idade |
| O legado funciona mas seu modelo ou protocolo contamina sistemas novos | Encapsular atrás de interface ou camada anticorrupção; novos consumidores só falam com a camada | Se a camada exige entender regras que ninguém conhece, invista antes em caracterização |
| Há seams (capacidades separáveis, fluxos interceptáveis) e o negócio precisa de entregas contínuas | Estrangular: interceptar na borda, desviar fatia a fatia, desligar o que for substituído | Se não há seam, crie um primeiro (fachada, extração de módulo) antes de migrar |
| O legado é pequeno, bem entendido, com testes e comportamento especificável | Reescrever pode ser aceitável, com execução em paralelo e comparação antes da virada | Se for grande, em uso e mal entendido, não reescreva de uma vez |
| O legado está em fim de vida técnico ou contratual (sem suporte, sem hardware, licença) com data firme | Estrangular com prazo e orçamento da arquitetura transitória; priorize as fatias que removem o risco | Se não há data, trate como manter |
| Há muita dependência oculta (relatórios, cargas, consumidores desconhecidos) | Arqueologia antes: inventário de consumidores e de saídas, tráfego observado por período completo | Não desligue por silêncio de um mês; ciclos mensais, trimestrais e anuais existem |

> Nota (posição minoritária): alguns autores admitem reescrita de partes pequenas e experimentais como aceitável, mesmo no tema de reescrita total; a posição dominante é a de evitar reescrita total de sistemas grandes e em uso.

## Checklist

**Ao planejar**

- [ ] Inventário de integrações atualizado: origem, destino, estilo, dono, contrato, frequência, volume.
- [ ] Estilo escolhido com base em frescor exigido, volume, disponibilidade do outro lado e acoplamento temporal aceitável (não por costume do time).
- [ ] Nível de isolamento decidido e registrado, com gatilho para promover a camada completa.
- [ ] Para cada dado replicado: fonte da verdade, direção de correção e frequência de reconciliação definidas.
- [ ] Estratégia de falha do terceiro: timeout, tentativa, disjuntor, degradação, fila de pendências.
- [ ] Plano de teste que não depende só do sandbox, com validação controlada em produção.
- [ ] Legado: resultado de negócio esperado definido (custo de mudança, desligamento, risco) e não só "modernizar".
- [ ] Legado: seams identificados, dependências ocultas investigadas, critério e data de desligamento por fatia.
- [ ] Custo da arquitetura transitória estimado e plano de remoção.
- [ ] Decisão reversível em 2 a 3 anos; se não for, justificada.

**Ao revisar**

- [ ] Nenhum tipo, enumeração ou código de erro do terceiro aparece fora da borda.
- [ ] Nenhuma regra de negócio no mediador, no gateway ou nas rotas de transformação.
- [ ] Consumidores idempotentes; duplicatas e reordenação testadas.
- [ ] Existe reconciliação com relatório de divergências, alarme e dono.
- [ ] Nenhuma operação grava em dois sistemas sem mecanismo de atomicidade ou compensação.
- [ ] Ambiente de teste do terceiro não é a única evidência de correção.
- [ ] Nenhuma coexistência sem data de término; nenhuma camada transitória sem plano de remoção.
- [ ] Chaves, limites de requisição, janelas e credenciais do terceiro por ambiente, sem mistura entre teste e produção.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Integração ponto a ponto descontrolada: ninguém sabe quantos sistemas falam com quem; mudar um contrato exige procurar consumidores por tentativa e erro; cada par tem formato próprio | Inventário e dono por integração; contratos versionados; adotar publicação de eventos ou camada de borda por consumidor onde o ganho for real. Não substituir por um ponto central que acumula regra |
| Lógica de negócio no mediador: regras de decisão, enriquecimento e orquestração de negócio vivem em fluxos do barramento ou do gateway; só o time do mediador entende; mudanças de negócio exigem deploy do mediador | Mover regras para os sistemas donos do domínio; mediador só roteia, converte formato e aplica preocupações transversais; endpoints inteligentes, canais simples |
| Modelo do fornecedor espalhado: tipos e enums do terceiro em telas, regras e banco; condicionais por fornecedor em várias camadas; troca de versão da API do terceiro altera dezenas de arquivos | Camada anticorrupção; traduzir na borda; proibir tipos externos nas assinaturas do domínio; testes de contrato na borda |
| Confiança cega em notificações: o estado local é atualizado diretamente pelo corpo do evento; sem verificação de origem, de ordem ou de duplicata; sem consulta de confirmação | Tratar notificação como gatilho, consultar o recurso, deduplicar por identificador, validar autenticidade, e manter polling ou reconciliação de segurança |
| Ausência de reconciliação: divergências só aparecem por reclamação de usuário ou de financeiro; ninguém sabe o tamanho do desvio | Rotina periódica de comparação com a fonte, relatório de divergência, regra de correção por direção e alarme por limite |
| Escrita dupla: uma operação grava no sistema local e no externo em sequência, sem compensação; falha parcial deixa pares inconsistentes | Registro único de intenção com envio confiável posterior (fila transacional de saída), compensação, e reconciliação como rede de segurança |
| Reescrita total: programa longo, sem entrega intermediária, com paridade de funcionalidades como meta; requisitos mudam e o plano não; o legado continua recebendo correções em paralelo | Estrangulamento por fatias; entregar valor cedo; desligar partes; reescrita só de componentes pequenos e bem entendidos |
| Migração eterna: o legado nunca é desligado; camadas novas empilhadas sobre antigas; dois sistemas mantidos por anos; programas de substituição sucessivos | Critério e data de desligamento por fatia; orçamento da arquitetura transitória; tratar a causa organizacional (donos, aprovações, ritmo); medir sistemas efetivamente desligados |
| Sandbox tratado como produção: homologação aprovada, produção falha em limites, formatos, latência, estados ou ordem de eventos; dados de teste diferentes dos reais | Validar em produção de forma controlada; diferenças do sandbox documentadas; testes de contrato com amostras reais anonimizadas; gravar e reproduzir respostas reais |
| Integração por tabelas internas de outro sistema, sem contrato | Contrato explícito (visão estável, API, evento) e dono único de escrita; ver [banco compartilhado](./05-integracao-via-banco-compartilhado.md) |
| Moda técnica: serviços ou mensageria adotados para um sistema pequeno, com custo de operação sem ganho | Manter o simples; adotar quando a complexidade ou a escala exigir; modularizar internamente antes |
| Desligamento por silêncio: componente do legado desligado porque ninguém reclamou, e quebra no fechamento do mês | Observar tráfego por um ciclo completo de negócio, inventariar consumidores, desligar em etapas reversíveis |

## Exemplo agnóstico

Árvore de decisão resumida, em pseudocódigo, para uma integração nova de consulta e atualização de dados com terceiro.

```text
função escolherIntegracao(req):
    // 1. estilo
    se req.precisaRespostaNoFluxoDoUsuario e req.terceiro.disponibilidade >= req.exigida:
        estilo = CHAMADA_SINCRONA   // timeout, tentativas limitadas, disjuntor
    senão se req.terceiro.soOfereceArquivo:
        estilo = ARQUIVO            // checksum, controle de recebimento, reprocesso
    senão se req.volumeAlto e req.frescorAceito >= horas:
        estilo = LOTE
    senão:
        estilo = MENSAGEM_OU_EVENTO // consumidor idempotente

    // 2. isolamento
    se req.modeloDiferenteDoDominio ou req.terceiroMudaMuito ou req.nucleoDoNegocio:
        isolamento = CAMADA_ANTICORRUPCAO
    senão:
        isolamento = ADAPTADOR_FINO   // gatilho de promoção: tipo externo vaza para o domínio

    // 3. sincronização
    sync = []
    se req.terceiro.emiteNotificacoes: sync += NOTIFICACAO_COMO_GATILHO
    senão:                              sync += POLLING_INCREMENTAL(cursor, janelaComSobreposicao)
    se req.mantemCopiaDeEstadoExterno:  sync += RECONCILIACAO_PERIODICA(fonteDaVerdade = terceiro)

    retornar {estilo, isolamento, sync}

função escolherEstrategiaLegado(l):
    se l.atende e l.mudaPouco:                      retornar MANTER (com testes de caracterização)
    se l.contaminaSistemasNovos e não l.vaiSair:    retornar ENCAPSULAR
    se l.pequeno e l.bemEntendido e l.temTestes:    retornar REESCREVER(execucaoParalela, comparacao)
    se l.temSeams ou l.podeCriarSeam:               retornar ESTRANGULAR(fatias, criterioDeDesligamento, data)
    retornar ESTRANGULAR   // padrão seguro quando há dúvida
```

Esquema neutro de registro de integração (inventário), um por linha:

```text
integracao: pagamentos-externo
estilo: chamada + notificação + lote noturno de conciliação
isolamento: camada anticorrupção
fonte_da_verdade: terceiro
reconciliacao: diária, relatório de divergência, dono = equipe-financeiro
falha_do_terceiro: fila de pendências, disjuntor, degradação para "processando"
revisao_de_isolamento: se surgir segundo fornecedor ou mudança de versão incompatível
```

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, cap. 1 (estilos de integração) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/IntegrationStylesIntro.html — embasa: os quatro estilos (arquivo, banco compartilhado, chamada remota, mensageria), o fato de que estilos podem ser combinados e a latência de lote como fator de escolha
- Sam Newman, *Monolith to Microservices*, caps. 2 e 3 (planejamento de migração e padrões de divisão) — https://samnewman.io/books/monolith-to-microservices/ — embasa: migração incremental em vez de reescrita, e catálogo de padrões (estrangulamento, branch by abstraction, execução paralela). Apenas a página do livro foi aberta (sumário e descrição); o detalhe dos padrões é conhecimento consolidado, confirmado nas fontes de Fowler abaixo (não aberto: citado por conhecimento consolidado, caps. 2 e 3)
- Michael Nygard, *Release It!*, caps. sobre padrões e antipadrões de estabilidade (timeouts, disjuntores, pontos de integração como fonte de falha) — (não aberto: citado por conhecimento consolidado) — embasa: regra 12, pontos de integração como a causa mais comum de falhas em produção; a chamada remota depender da disponibilidade do outro lado é confirmada pela página de estilos de integração aberta acima

**Artigos/papers**

- Thoughtworks Technology Radar, "ESBs in API gateway's clothing" (2020, status Hold) — https://www.thoughtworks.com/radar/techniques/esbs-in-api-gateway-s-clothing — embasa: lógica de negócio no mediador gera acoplamento, perda de transparência e dependência de fornecedor; gateways devem tratar só preocupações transversais

**Blogs**

- Martin Fowler et al., "Patterns of Legacy Displacement" — https://martinfowler.com/articles/patterns-legacy-displacement/ — embasa: critérios de escolha por resultado de negócio, riscos de reescrita total e paridade de funcionalidades, migração eterna e causas organizacionais, arquitetura transitória, dependências ocultas, "Netflix envy"
- Martin Fowler, "Strangler Fig Application" — https://martinfowler.com/bliki/StranglerFigApplication.html — embasa: motivações contra reescrita total, seams, custo do código transitório e riscos do estrangulamento
- Martin Fowler, "Microservice Premium" — https://martinfowler.com/bliki/MicroservicePremium.html — embasa: não adotar estilo mais complexo sem que a complexidade do sistema o exija
- Joel Spolsky, "Things You Should Never Do, Part I" — https://www.joelonsoftware.com/2000/04/06/things-you-should-never-do-part-i/ — embasa: o código antigo carrega correções de casos reais, a reescrita total descarta esse conhecimento e para a entrega; alternativas por refatoração localizada

**Sites/guias de referência**

- enterpriseintegrationpatterns.com, "Integration Styles" — https://www.enterpriseintegrationpatterns.com/patterns/messaging/IntegrationStylesIntro.html — embasa: critérios de escolha entre estilos e combinação de estilos
