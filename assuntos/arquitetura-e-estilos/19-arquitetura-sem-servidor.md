---
assunto: "arquitetura-e-estilos"
topico: "arquitetura-sem-servidor"
resumo: "Estilo sem servidor: funções efêmeras e sem estado acionadas por eventos, combinadas com serviços gerenciados de back-end; o que ele impõe ao desenho e onde falha."
quando_ler: "ao decidir se um sistema ou componente deve ser desenhado como funções acionadas por eventos, ou ao revisar um desenho que já usa funções efêmeras e serviços gerenciados"
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/03-arquitetura-hexagonal, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos, arquitetura-e-estilos/17-estilo-pipeline, arquitetura-e-estilos/18-microkernel-e-plug-ins, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos]
---
# Estilo sem servidor

## Conceitos

**Definição.** O estilo sem servidor estrutura um sistema como a combinação de duas coisas: (1) **funções como serviço**: trechos de código customizado executados em ambientes efêmeros, sem estado, acionados por eventos e gerenciados pelo provedor; (2) **serviços gerenciados de back-end** (banco, armazenamento de objetos, autenticação, fila, barramento de eventos, fluxo de trabalho, gateway de API), que guardam o estado e fazem a coordenação. Servidores continuam existindo; a diferença é que a equipe não os provisiona, não os corrige e não dimensiona a capacidade. O código próprio vira "cola" e regra de negócio entre serviços que outros operam.

**O que caracteriza o estilo além de não administrar máquinas.** São cinco propriedades que decidem o desenho:

1. **Unidade de computação efêmera e sem estado.** Nada que ficou em memória ou em disco local numa invocação pode ser assumido na seguinte. Estado durável fica fora da função.
2. **Acionamento por evento.** A função só roda em resposta a um gatilho: requisição HTTP roteada por um gateway, mensagem em fila, objeto gravado, mudança em tabela, relógio. Não há processo de longa vida ouvindo uma porta.
3. **Escala automática e horizontal por invocação concorrente**, inclusive até zero instâncias. O parâmetro de projeto é a **concorrência** (quantas execuções simultâneas), não o total de requisições.
4. **Cobrança por execução** (duração × memória × contagem), sem custo de ociosidade. Código mais rápido custa menos de forma direta; espera custa dinheiro.
5. **Limites impostos pela plataforma:** duração máxima por invocação, memória e CPU máximas, concorrência máxima por conta ou região, tamanho de pacote e de payload, nenhuma afinidade de hardware garantida, funções não endereçáveis por rede (só se comunicam por serviços intermediários).

**Modelo mental.** O sistema é um grafo de gatilhos e serviços gerenciados. Cada função é uma transformação curta: recebe um evento, lê ou grava estado externo, emite outro efeito. O fluxo do negócio vive nas **arestas** (eventos, filas, máquinas de estado), não em chamadas dentro do código. Por isso o estilo herda os problemas e as soluções de [arquitetura orientada a eventos](./14-arquitetura-orientada-a-eventos/INDICE.md): entrega ao-menos-uma-vez, duplicatas, ordem, consistência eventual, correlação.

**Como o estilo se relaciona com outros.** Funções encadeadas por filas ou fluxos de trabalho formam um [pipeline](./17-estilo-pipeline.md) cujos estágios escalam de forma independente. Um ponto de extensão em que cada plug-in é uma função acionada por evento aproxima o estilo de um [microkernel](./18-microkernel-e-plug-ins.md): o núcleo publica o evento, o plug-in é a função. Em relação a [microsserviços](./09-microsservicos.md), o estilo leva ao limite a decomposição em unidades pequenas e independentes, mas troca a operação do serviço pela dependência de serviços do provedor.

**Granularidade de função.** Há três pontos no espectro:

- **Função por operação** (uma função, uma rota ou um tipo de evento): permissões mínimas, métricas e escala por operação, deploy isolado; custa mais artefatos e mais configuração.
- **Função por agregado ou recurso** (poucas funções, cada uma abrigando um conjunto coeso de operações): compromisso comum.
- **Função que abriga a aplicação inteira** (roteador interno, todas as rotas num único pacote): migração simples de aplicação existente e menos partidas a frio dispersas; perde permissão mínima por operação, escala e métrica por operação, e os pacotes crescem, o que piora o tempo de inicialização.

O custo dos extremos: no fino demais, explosão de artefatos, de permissões e de eventos, e tendência a encadear funções de forma síncrona; no grosso demais, perde-se o que justificava o estilo e recria-se um [monolito](./07-monolito-modular.md) com as restrições de uma função (limites de duração, concorrência compartilhada por toda a aplicação).

**Consequências dos limites de plataforma.**

- **Partida a frio:** a primeira invocação numa instância nova paga o custo de criar o ambiente e inicializar o código. Depende de linguagem, tamanho de dependências e pacote, e de conectividade de rede privada. Afeta a cauda de latência de caminhos síncronos, quase nunca o processamento assíncrono.
- **Duração máxima:** trabalho longo precisa ser quebrado em etapas curtas, cada uma retomável, coordenadas por um fluxo de trabalho durável (mecanismo em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/)).
- **Concorrência:** a escala elástica esbarra no teto de concorrência da conta e, principalmente, em tudo o que a função chama e que tem capacidade fixa.
- **Cobrança por execução:** favorece cargas ociosas, esporádicas ou muito variáveis; desfavorece carga contínua e alta (decisão de custo em [custo-e-eficiencia](../custo-e-eficiencia/)).

**Elasticidade contra capacidade fixa.** Mil execuções concorrentes que abrem conexão cada uma com um banco relacional esgotam as conexões do banco muito antes de esgotar a capacidade da função. O mesmo vale para APIs de terceiros com cota, sistemas legados e qualquer recurso dimensionado de forma estática. O estilo desloca o gargalo de "falta de servidor de aplicação" para "excesso de pressão no recurso a jusante" (mecânica de pool em [banco-de-dados/11-acesso-a-dados-pela-aplicacao](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md)).

**Dependência do provedor.** O acoplamento não está só na função: está em formatos de evento, gateway, fluxos de trabalho, permissões, ferramentas de deploy e monitoramento. Trocar de provedor reescreve a infraestrutura e a cola, não só o código de negócio. A mitigação eficaz é delimitar onde o acoplamento mora (ver Regras), não tentar torná-lo inexistente.

**Teste, depuração e visibilidade.** Teste unitário da lógica é simples. Teste de integração é difícil porque os serviços gerenciados são difíceis de simular e emuladores locais não reproduzem o comportamento real de permissões, limites e tempos. Depurar remotamente uma execução disparada em produção é limitado. Ambientes efêmeros tornam o monitoramento básico do provedor insuficiente (estratégias em [testes-e-qualidade](../testes-e-qualidade/) e [observabilidade-e-operacao](../observabilidade-e-operacao/)).

**Perfis em que o estilo compensa:** carga baixa, em picos ou imprevisível; processamento orientado a eventos com poucos tipos de evento (reagir a upload, mensagem, mudança de dado, tarefa agendada); APIs de baixo a médio tráfego com tolerância a cauda de latência; automação e integração entre serviços; equipes pequenas que não querem operar infraestrutura; prototipagem e experimentação rápida.

**Perfis em que não compensa:** carga contínua e alta, em que capacidade dedicada custa menos; latência baixa e previsível exigida em todo percentil; comunicação intensa e de baixa latência entre componentes (as funções não são endereçáveis e trocam dados por armazenamento intermediário, ordens de grandeza mais lento que rede direta); treinamento ou processamento que precisa de muito dado local, estado grande em memória ou hardware especializado; processos de longa vida e conexões persistentes (streaming bidirecional, sessões); coordenação de granularidade fina entre muitos agentes.

## Regras

**Estado e unidade de computação**

1. **DEVE** tratar toda função como sem estado e externalizar o estado durável (banco, armazenamento de objetos, cache distribuído, fluxo de trabalho). Porque: o ambiente é descartado a qualquer momento e nada local é garantido entre invocações.
2. **DEVE** tratar memória e disco locais apenas como cache oportunista, nunca como fonte de verdade, e reinicializar sem dependência dele. Porque: o reaproveitamento do ambiente existe mas não é garantido.
3. **DEVE** escrever cada função para execução concorrente, dentro e fora do mesmo ambiente: estado global só de leitura depois da inicialização, ou protegido e isolado por invocação; e para ambiente sem afinidade de hardware (sem depender de instruções de CPU ou de máquina específica). Porque: a infraestrutura subjacente muda sem aviso, a escala cria muitas cópias simultâneas, e o mesmo ambiente pode atender uma invocação por vez ou várias ao mesmo tempo, conforme a plataforma e a configuração.
4. **DEVERIA** manter cada função curta, de propósito único e rápida de iniciar, com poucas dependências. Porque: tempo de inicialização e duração entram na latência e na conta.

**Composição**

5. **DEVE** acionar transações por eventos assíncronos sempre que o chamador não precisar da resposta imediata, com fila ou canal durável entre produtor e função. Porque: a fila absorve picos, aplica retentativa e desacopla escala de produtor e consumidor.
6. **DEVE** projetar toda função acionada por evento como idempotente e tolerante a duplicatas e a reentrega. Porque: entrega ao-menos-uma-vez e retentativa automática são o padrão dos gatilhos; ver [arquitetura-orientada-a-eventos](./14-arquitetura-orientada-a-eventos/INDICE.md) e [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/).
7. **DEVE** orquestrar processos com várias etapas, ramificações, esperas ou compensação por um fluxo de trabalho gerenciado (máquina de estados), não por uma função que chama a próxima. Porque: encadear funções no código gera acoplamento forte, tempo de espera pago e erro difícil de tratar; escolha entre orquestração e coreografia em [interacao entre servicos](./12-interacao-entre-servicos-orquestracao-e-coreografia.md).
8. **DEVERIA** usar coreografia por evento (publicar fato, consumidores independentes) para reações simples e desacopladas, e orquestração explícita quando houver estado de processo, ordem entre etapas ou compensação. Porque: coreografia pura não tem dono do estado do processo e dificulta retomada e depuração.
9. **DEVE** incluir identificador de correlação em todo evento e propagá-lo nos logs de cada função. Porque: sem pilha de chamada compartilhada, é o único modo de reconstruir uma transação que atravessa funções.
10. **DEVERIA** manter lógica de negócio fora da configuração do gateway ou do barramento (transformações complexas, regras de roteamento condicionais) e versionar toda configuração como código. Porque: lógica em configuração é difícil de testar, versionar e portar.

**Limites de plataforma**

11. **DEVE** quebrar trabalho que pode exceder a duração máxima em etapas curtas e retomáveis (com ponto de controle ou fluxo de trabalho durável), ou movê-lo para outro modelo de execução. Porque: uma invocação interrompida pelo limite perde o trabalho em memória; o critério de escolha entre modelos fica em [infraestrutura-e-runtime](../infraestrutura-e-runtime/).
12. **DEVE** medir a partida a frio no percentil alto de latência de qualquer caminho síncrono voltado ao usuário antes de adotá-lo, e decidir por orçamento de latência. Porque: a média esconde a cauda causada por instâncias novas, e a frequência depende do tráfego (rotas pouco usadas partem a frio com mais frequência).
13. **DEVERIA** reduzir o custo de inicialização por menos dependências, pacotes menores, inicialização pesada fora do caminho da requisição e reaproveitada quando o ambiente for reutilizado; capacidade pré-aquecida ou pré-aprovisionada é paliativo pago, só para caminhos que exigem. Porque: pré-aquecimento reintroduz custo de ociosidade, que era a vantagem do estilo.
14. **EVITAR** colocar caminho crítico de latência baixa e rígida em função com partida a frio sem medição e sem plano. Porque: a cauda de latência não é controlável pela aplicação.

**Capacidade fixa e dependência**

15. **DEVE** limitar a concorrência de cada função ao que o recurso a jusante suporta (por reserva ou teto de concorrência por função) e proteger funções críticas da concorrência consumida por funções de menor prioridade. Porque: o teto de concorrência costuma ser compartilhado pela conta; um lote ou teste de carga pode esgotá-lo e derrubar a produção.
16. **DEVE** colocar fila entre a função elástica e o recurso de capacidade fixa quando o fluxo for assíncrono, com consumo limitado (nivelamento de carga), e usar intermediário de conexões ou interface de dados sem conexão persistente quando o acesso for síncrono. Porque: sem isso, a rajada de invocações vira rajada de conexões e de consultas no recurso.
17. **DEVE** separar produção, teste e teste de carga em contas ou projetos distintos. Porque: concorrência, cotas e permissões compartilhados fazem testes interferirem na produção.
18. **DEVERIA** delimitar a dependência do provedor: manter a regra de negócio em módulos puros sem tipos de evento do provedor, tratando o handler como adaptador fino que traduz o evento para um comando interno ([portas e adaptadores](./03-arquitetura-hexagonal.md)); declarar a infraestrutura como código; registrar uma lista dos serviços gerenciados usados e o custo estimado de saída de cada um. Porque: o acoplamento inevitável fica concentrado na borda e o resto continua testável e portável.
19. **EVITAR** abstração multi-provedor genérica para "poder trocar de provedor" sem requisito concreto. Porque: costuma custar mais do que a troca que ela evita e anula os recursos gerenciados que motivaram o estilo.

**Qualidade e operação**

20. **DEVE** conceder a cada função apenas as permissões de que ela precisa. Porque: cada função e cada serviço aumentam a superfície de ataque e políticas de acesso amplas são o erro mais comum ([seguranca-por-design](../seguranca-por-design/)).
21. **DEVE** testar a lógica em módulos puros por testes unitários e validar integrações no ambiente real do provedor, em ambiente efêmero por mudança, no pipeline de entrega; emulador local serve a desenvolvimento e depuração. Porque: emuladores não reproduzem permissões, limites e latências.
22. **DEVE** definir, para cada fila ou gatilho de função, fila de mensagens não processadas, número máximo de tentativas e alarme. Porque: sem isso, mensagem venenosa é reprocessada indefinidamente e paga a cada tentativa.
23. **DEVERIA** definir alarmes e teto de gasto sobre invocações, concorrência e duração. Porque: erro lógico (laço, retentativa) escala sozinho e vira conta; sem operação, o estilo "sem operação" falha em silêncio.
24. **DEVERIA** adotar o estilo por componente, não por sistema inteiro, e combinar com outros estilos conforme o perfil de carga ([seleção e combinação](./21-selecao-combinacao-e-evolucao-de-estilos.md)). Porque: a carga de um sistema costuma ter partes ociosas e partes contínuas, e o estilo só compensa nas primeiras.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Carga baixa, em picos ou imprevisível, tolerante a cauda de latência | Funções com serviços gerenciados | Serviço de longa vida com capacidade dimensionada |
| Carga contínua, alta e estável | Calcular custo por unidade nos dois modelos antes de escolher; em geral, capacidade dedicada | Funções, se o custo operacional evitado compensar |
| Componente orientado a evento com poucos tipos de evento | Uma função por tipo de evento | Considerar serviço com muitos pontos de entrada |
| Componente síncrono com muitas operações e pontos de entrada | Agrupar por recurso ou usar serviço convencional | Função por operação, aceitando a multiplicação de artefatos |
| Migração rápida de aplicação web existente com tráfego baixo | Função que abriga a aplicação com roteador interno, como etapa transitória | Dividir por operação quando escala, permissão ou métrica por operação passarem a importar |
| Necessidade de permissões, escala e métrica por operação | Função por operação ou por agregado | Função única, com permissão do mínimo comum |
| Processo com várias etapas, espera ou compensação | Fluxo de trabalho gerenciado (máquina de estados) | Uma fila entre duas funções, se for só uma etapa assíncrona |
| Reação independente a um fato (notificar, indexar, auditar) | Evento publicado, consumidores independentes | Chamada direta, se o chamador precisa do resultado |
| Resposta imediata necessária e dependente de outra função | Mesclar na mesma função ou mover para componente síncrono único | Dividir só se as unidades forem implantadas e escaladas de forma independente de fato |
| Função elástica acessa recurso de capacidade fixa | Teto de concorrência da função + fila + intermediário de conexões | Escalar o recurso a jusante ou trocá-lo por um que escale |
| Tarefa excede a duração máxima | Etapas retomáveis com fluxo de trabalho | Outro modelo de execução para essa tarefa |
| Caminho síncrono com latência rígida em todo percentil | Medir partida a frio; usar capacidade pré-aprovisionada se necessário | Tirar o caminho do estilo |
| Comunicação intensa, estado grande, hardware especializado | Não usar funções para esse componente | Usar funções só para a borda e a cola |
| Risco de dependência do provedor aceitável e declarado | Aproveitar os serviços gerenciados plenamente, com a cola isolada | Reduzir o conjunto de serviços proprietários usados |

> Nota (posição minoritária): parte dos autores recomenda função de propósito único como regra geral, por permissão mínima, métrica e deploy por operação; outros defendem uma função que abriga um conjunto de rotas quando a equipe valoriza simplicidade e menos partidas a frio dispersas. As duas posições coincidem em que a dispersão de partidas a frio não deve decidir a granularidade sozinha. Este tópico adota a granularidade por operação ou agregado como padrão e a função "aplicação inteira" como etapa de migração ou caso de baixo tráfego.

> Nota (posição minoritária): o texto de referência mais citado de 2016 recomenda preferir coreografia a orquestração, por não haver servidor central; a orientação mais recente dos provedores recomenda orquestrar processos multietapa com máquina de estados em vez de encadear funções. As duas concordam em evitar função que chama função; a regra 8 reconcilia: coreografia para reações simples, orquestração gerenciada para processo com estado.

> Nota (posição minoritária): a crítica acadêmica de 2019 sustenta que o modelo de primeira geração (funções sem endereço, vida curta, dados via armazenamento) é inadequado para processamento intensivo em dados e coordenação fina, e propõe agentes endereçáveis de longa vida e colocação flexível de código e dados. A visão contrária de Berkeley prevê que as limitações serão resolvidas e o estilo passará a dominar. Para decisões atuais, trate as limitações como reais e reavalie quando a plataforma mudar.

## Checklist

**Ao planejar**

- [ ] Perfil de carga caracterizado (média, pico, ociosidade, percentil de latência exigido) e comparado com o perfil de adequação do estilo.
- [ ] Custo por unidade de trabalho estimado nos dois modelos (função e capacidade dedicada) para o volume esperado e para 10× o volume.
- [ ] Todo estado durável mapeado para um serviço externo; nenhuma função depende de memória ou disco local.
- [ ] Gatilho de cada função, semântica de entrega (ao-menos-uma-vez) e política de duplicata definidos.
- [ ] Processos com várias etapas desenhados como fluxo de trabalho gerenciado, não como cadeia de chamadas.
- [ ] Limites de plataforma (duração, memória, concorrência, payload) comparados com o pior caso de cada função.
- [ ] Todo recurso de capacidade fixa acessado por função identificado, com teto de concorrência, fila ou intermediário definidos.
- [ ] Caminhos síncronos voltados ao usuário com orçamento de latência e plano para partida a frio.
- [ ] Granularidade de função decidida por critério explícito (permissão, escala, métrica, deploy), não por hábito.
- [ ] Dependência do provedor listada, com custo de saída estimado e borda de adaptação definida.
- [ ] Ambientes separados para produção, teste e carga; estratégia de teste de integração no ambiente real.
- [ ] Estratégia de correlação, métricas, alarmes e teto de gasto definidos antes do primeiro deploy.

**Ao revisar**

- [ ] Nenhuma função chama outra de forma síncrona e espera a resposta (exceto com justificativa de implantação e escala independentes).
- [ ] Nenhuma função aciona, direta ou indiretamente, o próprio gatilho (mesma origem e destino de eventos); há alarme de invocação anômala.
- [ ] Toda função é idempotente; chave de idempotência e armazenamento dela identificados.
- [ ] Toda fila ou gatilho tem limite de tentativas, fila de mensagens não processadas e alarme.
- [ ] Nenhuma função aguarda de forma ociosa (espera fixa, polling, resposta de terceiro lenta) sem necessidade.
- [ ] Nenhum pacote de função inclui a aplicação inteira sem a justificativa da decisão de granularidade.
- [ ] Concorrência de cada função limitada ao que o recurso a jusante suporta.
- [ ] Permissões de cada função mínimas; nenhuma política de acesso ampla.
- [ ] Regra de negócio testável sem o provedor; handler fino.
- [ ] Lógica de negócio fora da configuração de gateway ou barramento.
- [ ] Partida a frio medida no percentil alto dos caminhos síncronos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Função chama outra função de forma síncrona e aguarda (cadeia de funções); latência e custo somam; falha de uma propaga | Mesclar as funções, ou mover a sequência para fluxo de trabalho gerenciado, ou usar fila entre elas |
| Função inteira esperando resposta de API lenta ou de outra função enquanto a execução é cobrada | Tornar assíncrono (evento + resposta por callback ou consulta), ou reduzir a dependência síncrona |
| Monolito dentro de uma função: pacote grande, roteador interno, dezenas de rotas, tempo de inicialização alto, todas as rotas sob o mesmo teto de concorrência e as mesmas permissões | Dividir por agregado ou operação conforme escala, permissão e métrica; ou assumir conscientemente como etapa de migração |
| Recursão acidental por evento: função grava no mesmo destino que a aciona (por exemplo, grava no mesmo armazenamento cujo evento a dispara) e as invocações crescem em laço | Separar origem e destino, filtrar o gatilho, teto de concorrência como disjuntor, alarme de invocação e de gasto |
| Rajada de funções esgota conexões ou cota do recurso a jusante; erros de conexão sob carga | Teto de concorrência, fila para nivelar a carga, intermediário de conexões, ou recurso que escale |
| Teste de carga ou lote derruba produção por consumir a concorrência compartilhada | Contas separadas e reserva de concorrência para funções críticas |
| Estado em variável global ou disco local assumido entre invocações | Externalizar o estado; usar apenas como cache descartável |
| Dado de uma requisição guardado em variável global; aparece na resposta de outra | Passar o dado por parâmetro ou contexto da invocação; global só de leitura após a inicialização |
| Retentativa sem idempotência: cobrança ou envio duplicados | Chave de idempotência e registro de processamento |
| Mensagem venenosa reprocessada sem limite | Limite de tentativas, fila de mensagens não processadas e alarme |
| Lógica de negócio e transformações complexas na configuração do gateway | Mover para código versionado e testável |
| Tipos de evento do provedor espalhados pela regra de negócio | Handler adaptador que traduz para comando interno |
| Camada de abstração multi-provedor construída "por precaução" | Remover; concentrar o acoplamento na borda e registrar custo de saída |
| Pré-aquecimento permanente de todas as funções para evitar partida a frio | Pré-aquecer só caminhos críticos medidos; reavaliar se o estilo serve a esse perfil |
| Função por mudança de campo ou por micro-operação (granularidade excessiva), com dezenas de eventos entre elas | Reagrupar por agregado; eventos só para fatos que alguém consome |
| Estilo adotado em carga contínua e alta sem comparar custo | Calcular custo por unidade; mover o componente para capacidade dedicada |
| "Sem operação": nenhum alarme, nenhum teste de carga, nenhuma resposta a incidente | Operação continua necessária: monitoramento, segurança, teste de carga, incidente |
| Processo longo forçado em uma função até estourar a duração máxima | Etapas retomáveis com fluxo de trabalho durável |

## Exemplo agnóstico

Cenário: recebimento de documentos enviados por clientes, validação e processamento pesado, gravação em banco relacional de capacidade fixa.

```
Fluxo
  cliente -> gateway(HTTP) -> F_receber (com teto de concorrência)
  F_receber(requisição, chaveIdempotencia do cliente):
      idDocumento = derivar(cliente, chaveIdempotencia)       # repetir a requisição dá o mesmo id
      valida; grava o documento no armazenamento de objetos, sob idDocumento, se ainda não existe
      em transação curta:
          inserir registro(idDocumento único, "recebido")     # se já existe, segue: requisição repetida
          inserir saida(DocumentoRecebido, idDocumento) se ainda não existe
      responde 202 com idDocumento                            # não espera o processamento

  F_despachar (acionada pela inserção em saida e, por agenda, para o que ficou para trás):
      para cada linha de saida ainda não enviada: publicar; marcar enviada
      # queda entre publicar e marcar repete o evento; o consumidor é idempotente

  evento DocumentoRecebido -> fila_processar (com DLQ, maxTentativas=5)
  fila_processar -> F_processar (concorrenciaMaxima = 20)   # = capacidade segura do banco

  F_processar(evento):
      se registro.estado(evento.idDocumento) == "processado": retorna   # atalho; não é a proteção
      resultado = nucleo.processar(carregar(evento.idDocumento))        # regra pura, sem tipos do provedor
      em transação curta:
          inserir resultado(idDocumento único)      # violação: outra entrega já gravou; reverter e retornar
          registro.estado(idDocumento) = "processado"
          inserir saida(DocumentoProcessado, idDocumento, correlationId = evento.correlationId)

  Processo com várias etapas (verificar -> enriquecer -> aprovar/rejeitar -> notificar):
      fluxoDeTrabalho DocumentoFlow
          etapa verificar    -> chama F_verificar
          etapa enriquecer   -> chama F_enriquecer   (retentativa com espera crescente)
          escolha aprovar?   -> F_aprovar | F_rejeitar (compensação: desfaz reservas)
          etapa notificar    -> publica evento
      # cada função é curta e sem estado; o estado do processo vive no fluxo
```

Pontos do exemplo: o recebimento responde sem esperar (sem espera ociosa paga); a fila nivela a carga e a concorrência máxima de `F_processar` protege o banco; a reentrega é segura porque resultado, estado e evento de saída são gravados juntos, sob chave única, e o evento só é publicado a partir desse registro ([outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md)); a agenda de `F_despachar` recupera o que uma queda deixou sem publicar; o núcleo de regra é puro e testável fora do provedor; o handler só traduz evento em comando; o fluxo de trabalho concentra a orquestração e a compensação; todo evento carrega `correlationId`; a DLQ com limite de tentativas impede reprocessamento infinito.

## Referências

**Livros**

- Peter Sbarski, Yan Cui, Ajay Nair, *Serverless Architectures on AWS*, 2ª ed., Manning — https://www.manning.com/books/serverless-architectures-on-aws-second-edition — embasa: escopo do estilo (princípios de projeto sem servidor, padrões e trade-offs); somente a página oficial foi aberta, sem o texto dos capítulos (não aberto: citado por conhecimento consolidado, capítulos sobre princípios de projeto e padrões de arquitetura); as regras que dependem dele foram confirmadas pelas fontes abertas abaixo.
- Sam Newman, *Building Microservices*, 2ª ed., seção sobre funções como serviço — não aberto: citado por conhecimento consolidado, capítulo sobre modelos de implantação; usado apenas para a ideia de que FaaS é uma opção de implantação com limites e dependência do provedor, confirmada por Roberts (abaixo).

**Artigos/papers**

- Joseph M. Hellerstein et al., *Serverless Computing: One Step Forward, Two Steps Back* (CIDR 2019) — https://ar5iv.labs.arxiv.org/html/1812.03651 — embasa: limites de duração, funções não endereçáveis, comunicação por armazenamento lento, ausência de hardware especializado, medições de latência e de custo em cargas intensivas em dados e em coordenação, e as direções propostas (agentes endereçáveis, colocação flexível de código e dados).
- Eric Jonas et al., *Cloud Programming Simplified: A Berkeley View on Serverless Computing* — https://arxiv.org/abs/1902.03383 — embasa: definição do estilo como transferência da administração de sistema ao provedor, e a posição de que as limitações são solucionáveis (resumo lido; texto integral não aberto).

**Blogs**

- Mike Roberts, *Serverless Architectures*, martinfowler.com — https://martinfowler.com/articles/serverless.html — embasa: definição (BaaS e FaaS), estado externalizado, duração, partida a frio, concorrência, cobrança, benefícios e desvantagens, concorrência compartilhada e isolamento de ambientes, dificuldade de teste e depuração, dependência do provedor, sobre-ambição do gateway de API, "não é sem operação", escolha por perfil de carga.

**Sites/guias de referência**

- AWS Well-Architected Framework, *Serverless Applications Lens* (princípios gerais de projeto) — https://docs.aws.amazon.com/wellarchitected/latest/serverless-applications-lens/general-design-principles.html — embasa: funções curtas e de propósito único, pensar em concorrência, nada compartilhado, sem afinidade de hardware, orquestrar com máquina de estados e não com funções, acionar por eventos, projetar para falhas e duplicatas.
- AWS Lambda, *Lambda Managed Instances*, seção "Concurrency model" — https://docs.aws.amazon.com/lambda/latest/dg/lambda-managed-instances.html — embasa: existem os dois modelos, uma invocação por ambiente (padrão) e várias invocações simultâneas no mesmo ambiente, e no segundo a segurança entre threads, o estado e o isolamento de contexto precisam de tratamento próprio.
- Microsoft Azure Architecture Center, *Event-driven architecture style* — https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/event-driven — embasa: consequências do desenho orientado a eventos sobre funções acionadas por eventos (correlação, idempotência, consistência eventual, tratamento de erro e mensagens não processadas, ordem, observabilidade) e critérios de adequação.
