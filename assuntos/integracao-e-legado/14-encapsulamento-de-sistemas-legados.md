---
assunto: integracao-e-legado
topico: encapsulamento-de-sistemas-legados
resumo: "Como descobrir o comportamento real de um legado, achar costuras, expor o sistema por fachada ou por canais sem interface, protegê-lo de carga nova e decidir entre encapsular, migrar, reescrever ou aposentar."
quando_ler: "ao integrar um sistema novo com um legado sem interface de integração, ou ao decidir o destino de um legado antes de investir nele"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/04-camada-anticorrupcao, integracao-e-legado/05-integracao-via-banco-compartilhado, integracao-e-legado/12-integracao-por-arquivo, integracao-e-legado/13-integracao-em-lote, integracao-e-legado/15-strangler-fig, integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao, testes-e-qualidade, design-de-codigo, decisoes-e-documentacao]
---
# Entendimento e encapsulamento de sistemas legados

## Conceitos

**Legado** é um sistema em produção, valioso o bastante para ter sobrevivido, mas difícil de mudar: falta documentação, falta teste automatizado, falta quem conheça as decisões originais. Idade da tecnologia não define legado; falta de entendimento e de segurança para mudar define. O sistema em execução é a única especificação confiável, e mesmo ela mistura regras de negócio deliberadas com acidentes históricos.

**Encapsulamento** é colocar uma fronteira controlada em volta do legado, de modo que sistemas novos conversem com a fronteira e não com as entranhas. O legado continua existindo e funcionando; muda quem fala com ele e como. Encapsular não resolve a causa do problema (o legado continua legado), mas compra tempo, reduz o raio de impacto e cria o ponto de apoio para substituir depois.

Conceitos centrais:

- **Costura (seam):** lugar onde se altera o comportamento sem editar naquele lugar. Toda costura tem um **ponto de habilitação** (enabling point), onde se escolhe qual comportamento roda. Existem costuras técnicas (uma mensagem entre módulos, uma chamada de biblioteca, uma tabela compartilhada, um arquivo trocado, uma tela) e costuras de negócio (tipo de produto, região, perfil de cliente). Costuras servem a três fins: testar com dependências substituídas, observar (colocar sonda) e redirecionar trabalho para componentes novos.
- **Fachada de serviço sobre o legado:** componente novo que expõe uma interface moderna e estável e traduz cada chamada para o mecanismo que o legado aceita (procedimento, tela, tabela, arquivo, fila). É a forma mais comum de encapsular.
- **Mímico de legado:** componente que interage com o legado de modo que ele não perceba a mudança. Duas formas: o mímico que *provê* serviço (entrega a implementação nova atrás da interface antiga) e o mímico que *consome* (chama as interfaces antigas, ou grava no esquema antigo, para que o legado continue recebendo o que precisa). Quando é temporário, é arquitetura de transição.
- **Interceptação de eventos:** inserir um roteador na passagem de mensagens ou atualizações de estado para desviar parte delas a componentes novos, sem mexer no emissor.
- **Arquitetura de transição:** código escrito com o propósito explícito de ser removido quando a substituição terminar. Deve ser rastreado como investimento temporário, com data ou critério de remoção.
- **Arqueologia:** recuperar contexto (regras, motivos, dependências ocultas) a partir de código, dados, logs, tráfego e pessoas. As dependências que surgem tarde (um relatório que lê uma tabela interna, uma planilha que alguém alimenta à mão) costumam ser a causa de incidentes na virada.
- **Regra implícita:** comportamento que ninguém especificou, mas de que alguém depende (ordem de processamento, arredondamento, tratamento de valor nulo, horário em que o lote termina, mensagem de erro que um cliente interpreta).
- **Conhecimento perdido:** o motivo das decisões saiu com as pessoas. Sem recuperá-lo, remover ou reescrever uma parte é apostar. Regra prática: antes de remover algo, entenda por que existe.

Modelo mental: o legado tem **superfícies de contato** (interface oficial, tela, banco, arquivo, fila, efeito colateral observável) e **restrições operacionais** (janelas de manutenção, capacidade, licença por volume ou por conexão, único ambiente). O trabalho de encapsular é escolher a superfície menos frágil, colocar uma fronteira sobre ela e impor as restrições na fronteira, não nos clientes.

Estratégias de destino (nomes variam entre fontes; o conjunto é o mesmo): **manter** (não mexer), **encapsular** (fachada, sem mudar o interior), **reposicionar** (mover de hospedagem sem alterar o desenho), **refatorar/rearquitetar** (mudar o interior por partes), **substituir incrementalmente** ([strangler fig](./15-strangler-fig.md)), **reescrever** (construir novo com o mesmo escopo) e **aposentar** (desligar). Encapsular e manter são estratégias de curto prazo; as demais mudam o legado.

Fora do escopo deste tópico, com link: refatoração e design de código em nível de classe em [design-de-codigo](../design-de-codigo/); técnica de testes de caracterização em [testes-e-qualidade](../testes-e-qualidade/); substituição incremental em [15-strangler-fig](./15-strangler-fig.md); migração e virada de dados em [16-coexistencia-e-migracao-de-dados-do-legado](./16-coexistencia-e-migracao-de-dados-do-legado.md); dívida técnica como decisão registrada em [decisoes-e-documentacao](../decisoes-e-documentacao/).

## Regras

### Descobrir antes de integrar

1. **DEVE** definir o resultado desejado antes de escolher técnica (reduzir custo de mudança, aposentar, melhorar processo, responder a evento externo). Porque: sem resultado ranqueado, cada área puxa para um lado e o esforço perde ritmo; perda de ritmo é o principal risco de projetos longos.
2. **DEVE** tratar o sistema em produção como fonte de verdade a investigar, não como especificação a copiar. Porque: ele mistura regra de negócio, acidente e defeito; copiar tudo leva defeitos e custa paridade total.
3. **DEVE** inventariar as superfícies de contato reais do legado: quem lê e quem escreve cada tabela, arquivo, fila e tela; quais jobs e relatórios dependem de quê; quais planilhas e processos manuais existem fora do sistema. Porque: dependências ocultas aparecem tarde e quebram a virada.
4. **DEVE** conversar com usuários, operadores e suporte, não só ler código. Porque: gambiarras de processo e sistemas-sombra só aparecem nas pessoas.
5. **DEVE** observar o comportamento em produção com instrumentação não invasiva (logs de acesso, captura de tráfego, consultas de uso, contadores de chamada) antes de concluir que algo está morto ou é usado. Porque: leitura de código mostra o que *pode* acontecer, tráfego mostra o que *acontece*.
6. **DEVE** fixar o comportamento observado em testes de caracterização (golden master: entradas reais gravadas, saídas reais registradas) antes de alterar o que esteja atrás da fronteira. Técnica em [testes-e-qualidade](../testes-e-qualidade/). Porque: é a única rede de segurança quando não há especificação.
7. **DEVE** registrar cada regra implícita descoberta, com a evidência e o dono provável, num artefato versionado. Porque: o conhecimento recuperado é perdido de novo se ficar na cabeça de quem investigou.
8. **DEVERIA** classificar cada comportamento descoberto como regra de negócio a preservar, acidente tolerado ou defeito a corrigir, com decisão explícita. Porque: sem classificação, tudo vira requisito.
9. **DEVERIA** desligar ou isolar um componente suspeito de estar morto somente de modo reversível e com alguém monitorando falha. Porque: remover o que não se entende é a forma mais cara de descobrir uma dependência.

### Costuras e pontos de interceptação

10. **DEVE** escolher a costura pela estabilidade do contrato e pela facilidade de interceptação, nesta ordem de preferência: interface oficial de serviço; evento ou mensagem já emitido; arquivo de troca já existente; visão ou tabela de integração mantida pelo dono do legado; leitura direta de tabela interna; automação de tela. Porque: quanto mais abaixo na lista, maior o acoplamento a detalhes internos e menor a garantia de estabilidade.
11. **DEVE** introduzir a costura com mudança que preserve comportamento (refatoração mínima que insere o ponto de habilitação) e só depois alterar o comportamento. Porque: mistura de refatoração com mudança impede saber a origem de uma divergência.
12. **DEVERIA** preferir costuras no nível de mensagem ou serviço a costuras no nível de código interno. Porque: costuras no código interno exigem editar o legado frágil e atam a fronteira ao desenho interno.
13. **DEVERIA** alinhar a costura técnica com uma costura de negócio (por produto, região, perfil), para poder migrar por fatias independentes. Porque: fatia por negócio permite virar e reverter parcialmente.
14. **EVITAR** costuras que dependam de efeito colateral não documentado (ordem de gravação, tempo de espera, conteúdo de campo reaproveitado). Porque: qualquer correção no legado as quebra sem aviso.

### Fachada sobre o legado

15. **DEVE** expor ao mundo novo um contrato próprio, estável e versionado, modelado no vocabulário do negócio novo, e não o contrato do legado. A tradução fica na fachada (ver [camada anticorrupção](./04-camada-anticorrupcao.md) e [modelo canônico](./03-modelo-canonico-e-traducao-de-dados.md)). Porque: se a fachada repete o legado, o legado vaza para todos os clientes e a substituição futura exige mudar todos.
16. **DEVE** concentrar numa única fachada todo acesso novo ao legado (um ponto de entrada por capacidade). Porque: fachadas múltiplas pulverizam as restrições operacionais e impedem proteger o legado.
17. **DEVE** tornar a fachada responsável por: tradução de formato e de erro, validação de entrada antes de tocar o legado, idempotência, limite de taxa, tempo máximo, observabilidade e correlação de identificadores. Porque: o legado normalmente não faz nenhuma dessas coisas de modo confiável.
18. **DEVE** traduzir os erros do legado (código opaco, mensagem de texto, falta de resposta) para erros do contrato novo, distinguindo falha transitória, falha de negócio e estado desconhecido. Porque: cliente que não distingue repete operação já aplicada.
19. **DEVERIA** manter a fachada sem regra de negócio nova; regra nova vive no sistema novo, atrás de seu próprio contrato. Porque: regra na fachada cria um terceiro lugar com lógica e dificulta aposentar o legado.
20. **DEVERIA** projetar a fachada de modo que possa ser reimplementada sobre o sistema substituto sem mudar o contrato. Porque: é isso que transforma encapsulamento em passo de substituição, via ramo por abstração.

### Integração quando não há interface

21. **DEVE** escolher o mecanismo de integração conforme a tabela de decisão abaixo e registrar o motivo e a data prevista de saída. Porque: mecanismos sem interface são arquitetura de transição na prática e viram permanentes por inércia.
22. **DEVE**, na integração por tela (automação de interface), tratar cada fluxo como frágil: seletores ou posições isolados num único lugar, sincronização por estado observável e não por espera fixa, verificação do resultado lendo a tela de confirmação, credencial de serviço própria, contas de teste e ambiente de homologação. Porque: qualquer mudança visual ou de texto, ou lentidão, quebra o fluxo, e uma ação repetida pode duplicar efeito.
23. **DEVE**, na integração por tela, serializar as sessões por limite de licença e capacidade, e nunca executar a mesma operação em paralelo sobre o mesmo registro. Porque: licenças e sessões são recurso escasso e o legado não resolve concorrência entre robôs.
24. **DEVE**, na integração por banco, preferir leitura por visão ou tabela de integração mantida sob contrato; escrita no banco do legado só por rotina que o próprio legado oferece ou por mímico que reproduza todas as invariantes (gatilhos, chaves, estados derivados). Porque: gravação direta contorna regras que vivem no código do legado. Ver [integração via banco compartilhado](./05-integracao-via-banco-compartilhado.md).
25. **DEVE**, na integração por arquivo, tratar o arquivo como contrato: nome, layout, codificação, terminador, controle de duplicidade, totais de controle e arquivo de rejeição. Ver [integração por arquivo](./12-integracao-por-arquivo.md) e [em lote](./13-integracao-em-lote.md). Porque: o legado costuma aceitar arquivo malformado e falhar tarde.
26. **DEVERIA**, quando o legado emite eventos ou grava em fila, derivar mudanças de estado por captura de alterações (leitura do log de mudanças do banco ou leitura da fila) e não por consulta periódica a tabelas de negócio. Porque: captura não adiciona carga de leitura ao legado e não perde alterações entre consultas. Ver [polling e sincronização incremental](./10-polling-e-sincronizacao-incremental.md).
27. **DEVERIA** usar um roteador de eventos (roteamento por conteúdo) na passagem de mensagens quando se quer desviar fatias para componentes novos sem mudar o emissor. Porque: o legado segue emitindo o mesmo formato e o desvio é configuração.
28. **DEVERIA** alimentar o legado por um mímico consumidor sempre que o sistema novo passar a ser dono de um dado de que o legado ainda depende (relatórios, rotinas noturnas), reproduzindo o esquema e a semântica antigos. Porque: o legado não pode saber que a fonte mudou.
29. **EVITAR** o legado como fonte de leitura para consultas analíticas ou de consumo massivo. Replicar para um armazenamento próprio e consultar a réplica. Porque: consulta pesada degrada o processamento transacional que o legado faz.

### Proteção do legado contra carga nova

30. **DEVE** medir a capacidade do legado (vazão sustentável, concorrência máxima, horários de pico, custo de cada operação) antes de abrir novo tráfego, e fixar na fachada um orçamento abaixo desse limite. Porque: o legado costuma ter capacidade dimensionada para os clientes de antes e falha por degradação em cascata, não de forma limpa.
31. **DEVE** aplicar na fachada: limite de concorrência (por sessão, conexão ou licença), limite de taxa, fila de absorção para pico, tempo máximo por chamada, disjuntor e descarte controlado de pedidos que perderam validade. Porque: sem isso o pico do sistema novo vira indisponibilidade do legado.
32. **DEVE** respeitar janelas operacionais (manutenção, fechamento de lote, processamento noturno) na fachada: fora de janela a fachada enfileira ou responde indisponibilidade explícita, e não tenta o legado. Porque: acesso durante o lote causa deadlock, dado inconsistente ou atraso de fechamento.
33. **DEVE** tornar a fachada tolerante à indisponibilidade do legado: aceitar o pedido, persistir a intenção e processar quando o legado voltar, ou recusar rápido com erro claro, conforme o requisito. Ver [indisponibilidade de terceiros](./08-indisponibilidade-de-terceiros.md). Porque: o legado cai com frequência para manutenção e o sistema novo não pode cair junto.
34. **DEVERIA** colocar cache ou réplica de leitura para dados lidos com frequência e que toleram defasagem, declarando a defasagem máxima no contrato. Porque: tirar leitura do legado é a proteção mais barata.
35. **DEVERIA** reconciliar periodicamente o estado do sistema novo com o do legado. Ver [reconciliação](./11-reconciliacao-com-sistemas-externos.md). Porque: toda integração sem interface perde ou duplica eventualmente algum efeito.
36. **EVITAR** deixar clientes novos chamarem o legado diretamente "só por enquanto". Porque: o acesso direto contorna toda a proteção e se torna dependência que ninguém lembra de remover.

### Decidir o destino

37. **DEVE** decidir o destino por critérios medidos, não por gosto de tecnologia: custo e prazo de mudança, risco operacional, aderência ao negócio, disponibilidade de pessoas que o entendam, estado do suporte de plataforma e custo de operação. Porque: tecnologia antiga sozinha não justifica substituir, e tecnologia nova não é objetivo.
38. **DEVE** exigir, para qualquer opção que não seja manter ou encapsular, um plano de entregas pequenas e independentes, com critério de sucesso mensurável e prazo. Porque: reescritas em bloco com paridade total de funções repetidamente falham ou chegam obsoletas.
39. **DEVE** incluir o fator organizacional na decisão: apoio da liderança, incentivos dos mantenedores atuais (quem mantém o antigo não pode ser punido pelo sucesso do novo), contratados com interesse na manutenção do estado atual. Porque: a escolha de estratégia depende mais do contexto organizacional do que do técnico; o técnico só restringe as opções.
40. **DEVERIA** começar pelo menor movimento viável e de menor risco, em geral instrumentação, testes e observabilidade sobre o legado, depois fachada, depois substituição por fatias. Porque: cada passo entrega valor e reduz a incerteza do seguinte.
41. **DEVERIA** concluir o que se começa. Reescrita abandonada deixa dois sistemas para manter. Porque: o custo da transição só se paga quando o legado é de fato desligado.
42. **DEVERIA** tratar a arquitetura de transição (roteadores, mímicos, adaptadores) como itens com dono, data-alvo e critério de remoção no registro de decisões. Porque: sem isso ela se torna o próximo legado.
43. **EVITAR** quebrar o legado em muitos serviços só por modismo, e evitar escalar o novo antes da necessidade. Porque: cada serviço novo traz implantação, plantão e falha própria. Quebrar só quando o desacoplamento tiver benefício claro.

> Nota (posição minoritária): parte da literatura de consultorias de modernização trata "encapsular" como estratégia de primeira classe e "reposicionar" (mover para outra infraestrutura sem mudar o desenho) como etapa de estabilização válida; a posição dominante entre os autores de engenharia consultados é que ambas são paliativos, aceitáveis se acompanhadas de plano de saída. Outra divergência: alguns autores aceitam reescrita completa quando o escopo é pequeno, bem especificado e testável; a maioria recomenda substituição por fatias mesmo nesse caso, e este tópico adota a segunda.

## Decisões

### Mecanismo de integração sem interface oficial

| Se | Faça | Senão |
|---|---|---|
| O legado já emite eventos, mensagens ou arquivos de saída com o dado necessário | Consuma o que ele já emite, com roteador ou derivação por captura; é a costura menos invasiva | Próxima linha |
| Existe procedimento, rotina ou módulo chamável com contrato razoavelmente estável | Fachada de serviço chamando a rotina, com limites de concorrência e taxa | Próxima linha |
| O dono do legado pode publicar visão ou tabela de integração (somente leitura) | Leia por ela; combine contrato e comunicação de mudança | Próxima linha |
| O legado já troca arquivos com outros sistemas | Integração por arquivo com contrato de layout, controle de totais e rejeição | Próxima linha |
| Só a tela expõe a operação e o volume é baixo ou médio | Automação de tela serializada por sessão, com verificação de resultado e alerta de quebra | Próxima linha |
| O dado só existe em tabelas internas, a leitura é indispensável e o dono do legado não colabora | Leitura somente-leitura em réplica, com captura de mudanças; documente como acoplamento aceito e temporário | Considere pedir capacidade nova ao legado (extensão mínima) |
| Escrita direta no banco do legado parece a única saída | Evite; implemente mímico que reproduza invariantes e valide com testes de caracterização | Exija rotina de entrada oferecida pelo próprio legado |

### Destino do legado

| Se | Faça | Senão |
|---|---|---|
| Estável, pouco mutável, sem pressão de negócio e sem risco operacional | Manter, com observabilidade e documentação das regras recuperadas | Próxima linha |
| Precisa ser consumido por sistemas novos, mas muda pouco | Encapsular com fachada e proteção de carga; plano de revisão periódica | Próxima linha |
| Problema é infraestrutura obsoleta ou fim de suporte, e o desenho serve | Reposicionar para infraestrutura suportada, como estabilização, com fachada na frente | Próxima linha |
| Custo de mudança alto e o negócio muda rápido nessa área | Substituir por fatias ([strangler fig](./15-strangler-fig.md)) começando pela fatia de menor risco e maior valor | Próxima linha |
| Escopo pequeno, bem entendido, coberto por testes de caracterização e com dono claro | Reescrever esse componente, com execução paralela e comparação de resultados antes da virada | Substituir por fatias |
| Sem uso comprovado por instrumentação e sem dono | Aposentar de modo reversível (desligar com prazo de observação) | Manter até haver evidência |
| Os mantenedores atuais perdem função se a troca der certo, ou liderança instável | Resolva incentivo e patrocínio primeiro; só então escolha técnica | Adie a decisão e faça apenas contenção (encapsular e instrumentar) |

### Proteção de carga

| Se | Faça | Senão |
|---|---|---|
| Pico do sistema novo excede a capacidade do legado | Fila de absorção, limite de taxa e processamento assíncrono na fachada | Limite de concorrência simples |
| Dados lidos com frequência e que toleram defasagem | Cache ou réplica com defasagem máxima declarada | Leitura direta com orçamento de taxa |
| Legado tem janela de lote ou manutenção | Fachada enfileira ou recusa na janela; agenda cargas pesadas fora dela | Aplicação contínua com limite baixo |
| Licença por sessão ou conexão | Pool fixo no limite de licença, com fila de espera e tempo máximo | Dimensione a licença antes de crescer o tráfego |
| Legado falha com frequência | Disjuntor, persistência da intenção e reprocessamento | Falha rápida com erro explícito |

## Checklist

**Ao planejar**

- [ ] O resultado desejado está escrito, ranqueado e acordado com quem decide.
- [ ] As superfícies de contato do legado estão inventariadas (tela, banco, arquivo, fila, evento, relatório, planilha, processo manual).
- [ ] Usuários, operadores e suporte foram ouvidos; os sistemas-sombra e as gambiarras estão listados.
- [ ] O uso real foi medido por instrumentação, não deduzido do código.
- [ ] Regras implícitas descobertas estão registradas com evidência e classificadas (preservar, tolerar, corrigir).
- [ ] Existem testes de caracterização cobrindo o comportamento que a fachada vai tocar.
- [ ] A costura escolhida e seu ponto de habilitação estão definidos, com a alternativa descartada e o porquê.
- [ ] O contrato da fachada está desenhado no vocabulário novo, versionado, sem vazar termos e códigos do legado.
- [ ] Capacidade, janelas e licenças do legado estão medidas, e o orçamento da fachada fica abaixo do limite.
- [ ] Há plano de falha: indisponibilidade, estado desconhecido, reprocessamento e reconciliação.
- [ ] Cada componente de transição tem dono, critério e data de remoção.
- [ ] O destino do legado (manter, encapsular, reposicionar, substituir por fatias, reescrever, aposentar) está decidido por critérios medidos, incluindo fator organizacional.

**Ao revisar**

- [ ] Nenhum cliente novo acessa o legado fora da fachada.
- [ ] A fachada não contém regra de negócio nova.
- [ ] Erros do legado são traduzidos e classificados (transitório, negócio, desconhecido).
- [ ] Operações têm idempotência ou verificação de efeito antes de repetir.
- [ ] Limites de concorrência, taxa e tempo máximo estão configurados e testados sob carga.
- [ ] Fora das janelas permitidas, a fachada não chama o legado.
- [ ] Automação de tela: seletores isolados, sincronização por estado, verificação de resultado, alerta de quebra.
- [ ] Gravação no banco do legado só por rotina do legado ou mímico validado.
- [ ] Consultas pesadas não vão ao legado.
- [ ] Reconciliação periódica roda e seus desvios são alertados.
- [ ] O registro de regras implícitas foi atualizado com o que a implementação revelou.
- [ ] A remoção da arquitetura de transição está no plano e não foi esquecida.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Fachada repete 1:1 os campos e códigos do legado | Redesenhar o contrato no vocabulário novo e traduzir na fachada |
| Vários sistemas novos acessam o legado cada um do seu jeito | Concentrar em uma fachada por capacidade e proibir acesso direto |
| Reescrita pedida com "paridade de funcionalidades" total antes de qualquer entrega | Dividir por costura de negócio, entregar fatias e aposentar partes |
| Código ou tabela removido porque "ninguém usa" sem medição | Instrumentar uso, desligar de modo reversível e observar |
| Regra de negócio só existe na cabeça de uma pessoa | Registrar, caracterizar com teste e dividir a posse |
| Robô de tela com esperas fixas e cliques por coordenada | Sincronizar por estado, isolar seletores e verificar o resultado lido |
| Robôs de tela em paralelo sobre o mesmo registro | Serializar por registro e por sessão |
| Gravação direta em tabela interna do legado | Rotina do legado ou mímico com invariantes e teste |
| Consulta analítica pesada rodando no legado em horário de pico | Réplica ou cópia própria; agendar fora do pico |
| Pico de tráfego novo derruba o legado | Limite de taxa, fila de absorção e disjuntor na fachada |
| Fachada chama o legado durante a janela de lote | Fachada enfileira ou recusa na janela |
| Timeout tratado como falha e a operação repetida sem verificação | Estado desconhecido distinto; consultar o efeito antes de repetir |
| Mímico e roteador "temporários" sem dono nem data | Registrar dono, critério e prazo de remoção |
| Equipe antiga mantém o legado, equipe nova constrói o substituto, sem incentivo comum | Estruturar de modo que o sucesso do substituto não seja fracasso pessoal de ninguém |
| Escolha de tecnologia nova como objetivo da modernização | Voltar ao resultado de negócio e medir |
| Divisão do legado em muitos serviços sem benefício claro | Dividir só onde o desacoplamento tem retorno medido |
| Projeto de modernização perde patrocínio no meio | Entregas pequenas e visíveis, métricas desde o primeiro dia |
| Legado "congelado" e esquecido depois de encapsulado | Revisão periódica de destino e plano de saída |

## Exemplo agnóstico

Cenário: sistema novo de pedidos precisa criar e consultar contratos num legado que só tem tela para criação, um arquivo noturno de saída e tabelas internas. Fachada única de contratos.

```
// Contrato novo (versionado, vocabulário do negócio)
POST /contratos            -> 202 { idOperacao }      // assíncrono
GET  /contratos/{id}       -> estado, defasagemMaxSegundos
GET  /operacoes/{idOp}     -> PENDENTE | EM_EXECUCAO | APLICADA | REJEITADA | DESCONHECIDA

// Fachada
receber(pedido):
    validar(pedido)                                  // antes de tocar o legado
    // chaveIdempotencia única: quem perde a inserção devolve a operação existente
    inserir_se_ausente operacao(chaveIdempotencia, estado=PENDENTE, intencao=pedido) // antes de qualquer chamada
    publicar na fila_absorcao(operacao)              // se falhar, o varredor republica
    devolver 202

// Trabalhador (único consumidor da fila; concorrência = licencas_disponiveis)
laco:
    se fora da janela_permitida(agora): esperar; continuar
    se disjuntor aberto: esperar; continuar
    op = fila_absorcao.pegar()
    se limite_taxa.excedido(): devolver op à fila; continuar
    // confirmado antes de tocar o legado: PENDENTE -> EM_EXECUCAO, prazo_envio = agora + T;
    // zero linhas = já saiu de PENDENTE: nunca é submetida pela segunda vez
    se não iniciar(op): continuar
    resultado = com_tempo_maximo(T, executar_no_legado(op))
    escolher resultado:                              // só altera EM_EXECUCAO ou DESCONHECIDA
        sucesso confirmado:  op.estado = APLICADA
        erro de negócio:     op.estado = REJEITADA(motivo traduzido)
        falhou antes de submeter: op.estado = PENDENTE; o varredor republica
        timeout/sem resposta:
            op.estado = DESCONHECIDA
            agendar verificacao(op)                  // consultar efeito antes de repetir

// Varredor
PENDENTE parada há > X minutos:                 publicar de novo na fila_absorcao
EM_EXECUCAO com prazo_envio + margem vencido:   op.estado = DESCONHECIDA; agendar verificacao(op)

executar_no_legado(op):                              // mecanismo escolhido: tela
    sessao = pool_sessoes.adquirir(op.chaveRegistro) // serializa por registro e por licença
    abrir_formulario(sessao)
    preencher(sessao, mapear(op.intencao))           // mapeamento isolado num único módulo
    se agora >= op.prazo_envio: devolver "falhou antes de submeter"   // nunca submeter fora do prazo
    submeter(sessao)                                 // leva op.chaveNegocio num campo consultável do legado
    esperar_ate(sessao.estado == CONFIRMACAO or ERRO, T)
    ler numero_do_contrato da tela de confirmação
    devolver sucesso(numero) ou erro(codigo_legado)

verificacao(op):
    se copia tem op.chaveNegocio: op.estado = APLICADA; fim
    // ausência só prova algo quando a cópia já cobre o último instante em que a submissão era possível
    se copia.atualizada_ate > op.prazo_envio + folga: op.estado = REJEITADA("não aplicada no legado"); fim
    reagendar; alertar se a cópia não avança

// Leitura: nunca vai ao legado em tempo de requisição
GET /contratos/{id}: ler da copia_local, atualizada por captura de mudanças ou pelo arquivo noturno

// Reconciliação diária: compara copia_local com o arquivo noturno; desvios geram alerta
// Registro de transição: fachada-por-tela (dono, saída quando o legado oferecer rotina de entrada)
```

Pontos a notar: a intenção é persistida antes da chamada; o estado desconhecido existe e é resolvido por verificação, não por repetição às cegas; ausência na cópia só conclui depois que ela passa do prazo de envio (com arquivo noturno, no dia seguinte); leitura não consome o legado; a fachada pode ser reimplementada sobre o sistema substituto sem mudar o contrato.

## Referências

**Livros**

- Marianne Bellotti, *Kill It with Fire*, cap. 1 e seções de estratégias (reescrita, iteração no lugar, divisão no lugar, corte seco) — https://oreilly.com/library/view/kill-it-with/9781098128883 (sumário e descrição abertos) e resumo técnico por pontos-chave em https://understandlegacycode.com/blog/key-points-of-kill-it-with-fire — embasa: recuperar contexto antes de remover, o sistema em execução não é especificação, perda de ritmo como principal risco, escolha da estratégia por contexto organizacional, concluir o que se começa.
- Michael Feathers, *Working Effectively with Legacy Code*, cap. 4 (The Seam Model) — (não aberto: citado por conhecimento consolidado; a definição de costura e de ponto de habilitação foi confirmada em https://martinfowler.com/bliki/LegacySeam.html) — embasa: conceito de costura, ponto de habilitação, preferência por costuras de objeto sobre as de ligação e de pré-processamento, legado como código sem testes.
- Sam Newman, *Monolith to Microservices*, cap. 3 (padrões de migração: interceptação por fachada, composição de interface, execução paralela, captura de mudanças, ramo por abstração) — (não aberto: citado por conhecimento consolidado; a convergência com padrões equivalentes foi confirmada em https://martinfowler.com/articles/patterns-legacy-displacement/legacy-mimic.html) — embasa: fachada sobre o legado, mímicos, execução paralela e comparação antes da virada.
- Demeyer, Ducasse, Nierstrasz, *Object-Oriented Reengineering Patterns* (primeiros contatos, leitura inicial, entrevistas com quem conhece o sistema) — (não aberto: citado por conhecimento consolidado; a prática de ouvir usuários e investigar antes de mudar confirmada em https://martinfowler.com/articles/patterns-legacy-displacement/ e no resumo de *Kill It with Fire*) — embasa: engenharia reversa e investigação antes de mudar.

**Artigos/papers**

- Entrevista/artigo "Modernize, Maintain, Future-Proof Systems" (Marianne Bellotti) — https://www.infoq.com/articles/modernize-maintain-future-proof-systems — embasa: escolha de estratégia por contexto organizacional, incentivos dos mantenedores, legado como ausência de teste, conhecimento institucional como risco, métricas desde o início, começar por vitória visível.

**Blogs**

- Martin Fowler et al., "Patterns of Legacy Displacement" — https://martinfowler.com/articles/patterns-legacy-displacement/ — embasa: definir resultados, mapear capacidades antes de escolher costuras, mudar processo junto com tecnologia, interceptação de eventos, arquitetura de transição, arqueologia e riscos (paridade de funções, corte em bloco).
- Martin Fowler, "Legacy Seam" — https://martinfowler.com/bliki/LegacySeam.html — embasa: definição de costura e ponto de habilitação, uso para teste, observabilidade e redirecionamento.
- Martin Fowler, "Strangler Fig Application" — https://martinfowler.com/bliki/StranglerFigApplication.html — embasa: modernização gradual, substituir primeiro componentes pequenos, arquitetura de transição e fator organizacional.

**Sites/guias de referência**

- "Legacy Mimic" (Patterns of Legacy Displacement) — https://martinfowler.com/articles/patterns-legacy-displacement/legacy-mimic.html — embasa: mímico provedor e consumidor de serviço, relação com camada anticorrupção, contratos implícitos a descobrir, remoção do mímico transitório.
- Nicolas Carlo, "Key points of Kill It with Fire" — https://understandlegacycode.com/blog/key-points-of-kill-it-with-fire — embasa: resumo por capítulos de Bellotti (acima).
