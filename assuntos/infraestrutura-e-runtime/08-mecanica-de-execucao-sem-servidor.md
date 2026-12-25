---
assunto: infraestrutura-e-runtime
topico: mecanica-de-execucao-sem-servidor
resumo: "Ciclo de vida do ambiente de execução sob demanda, partida a frio, concorrência por instância, limites de plataforma, estado local não confiável, conexões com dependências e retentativas implícitas."
quando_ler: "ao desenhar ou revisar código que roda como função ou contêiner sob demanda, ao investigar latência de primeira requisição, esgotamento de conexões ou execução duplicada"
relacionados: [infraestrutura-e-runtime/01-fundamentos-de-infraestrutura-e-runtime, infraestrutura-e-runtime/03-modelos-de-computacao-e-criterios-de-escolha, infraestrutura-e-runtime/04-isolamento-e-virtualizacao, infraestrutura-e-runtime/07-gestao-de-recursos-do-processo, infraestrutura-e-runtime/09-inicializacao-do-processo-e-sinais, infraestrutura-e-runtime/11-desligamento-gracioso, infraestrutura-e-runtime/12-armazenamento-no-runtime, infraestrutura-e-runtime/27-conectividade-privada-e-trafego-de-saida, arquitetura-e-estilos, banco-de-dados, escalabilidade-e-performance, resiliencia-e-tolerancia-a-falhas, custo-e-eficiencia, mensageria-e-processamento-assincrono]
---
# Mecânica de execução sem servidor

## Conceitos

**Execução sem servidor** (neste tópico: funções sob demanda e contêineres sob demanda) é um modelo em que a plataforma cria, reutiliza, congela e descarta **ambientes de execução** em resposta ao tráfego. O time entrega código ou imagem e não gerencia a máquina. A abstração esconde servidores, mas não esconde as consequências de como eles são gerenciados: latência de criação, ciclo de vida imprevisível, memória e disco efêmeros, limites rígidos e reexecução automática. Este tópico descreve essas consequências. O estilo arquitetural e a decomposição em funções ficam em [arquitetura e estilos](../arquitetura-e-estilos/), a economia de pagamento por uso em [custo e eficiência](../custo-e-eficiencia/), a decisão de escalar a zero em [escalabilidade e performance](../escalabilidade-e-performance/) e a escolha entre modelos de computação em [03 — Modelos de computação](./03-modelos-de-computacao-e-criterios-de-escolha.md).

### Ambiente de execução e seu ciclo de vida

Um **ambiente de execução** (instância) é o sandbox isolado em que o código roda: processo da aplicação, sistema de arquivos próprio, memória e CPU reservadas. Em funções, costuma ser uma micro-VM leve; em contêineres sob demanda, um contêiner (ver [04 — Isolamento e virtualização](./04-isolamento-e-virtualizacao.md)). O ciclo de vida tem quatro momentos:

1. **Criação e inicialização (init).** A plataforma obtém o código ou a imagem, monta o ambiente, inicia o processo e executa o código de inicialização (importações, leitura de configuração, abertura de conexões). Há um prazo máximo para essa fase.
2. **Atendimento (invoke).** A plataforma entrega uma requisição ou evento ao ambiente. O limite de duração por requisição vale aqui.
3. **Ociosidade.** Terminado o atendimento, o ambiente fica retido por um tempo que a plataforma decide. Em modelos de função, ele é **congelado**: o processo para de executar, mas memória e disco local permanecem. Em contêineres sob demanda, o processo pode continuar vivo, com ou sem CPU entre requisições conforme o modo de cobrança.
4. **Descarte.** A plataforma encerra o ambiente: sinal de término, prazo curto de cortesia e, esgotado o prazo, encerramento forçado. O descarte acontece por ociosidade, por rotação de manutenção (mesmo com tráfego contínuo), após falha na invocação ou por redução de escala.

O ponto central: **o time não controla quando o ambiente nasce, é reutilizado ou morre**. Medições independentes em plataformas públicas mostraram que instâncias ociosas podem ser recicladas em intervalos variáveis (na casa de dezenas de minutos para uma plataforma, com variação grande entre fornecedores), que a vida total de uma instância é de horas e que a frequência de requisições altera esses números. Trate esses valores como observações, não como contrato.

### Partida a frio

**Partida a frio** é o custo adicional de uma requisição que chega quando não há ambiente inicializado disponível. Ela se compõe de:

| Componente | O que acontece | Quem controla |
|---|---|---|
| Alocação do ambiente | Plataforma escolhe hospedeiro, cria a micro-VM ou o contêiner | Plataforma |
| Obtenção do código/imagem | Download e descompressão do pacote ou das camadas da imagem | Tamanho do artefato (time) |
| Inicialização do runtime da linguagem | Máquina virtual da linguagem, carregamento de classes ou módulos | Escolha de linguagem e runtime (time) |
| Código de inicialização da aplicação | Importações, injeção de dependências, leitura de segredos, abertura de conexões, aquecimento | Código (time) |
| Anexação de rede privada | Em alguns modelos, criação ou associação de interface de rede à rede privada | Configuração (time) e plataforma |

A literatura e a documentação de plataforma concordam que o maior contribuinte sob controle do time é o **código de inicialização e o tamanho das dependências**. A latência total varia de dezenas de milissegundos a vários segundos conforme linguagem, tamanho do pacote e trabalho de inicialização. A plataforma costuma relatar que a fração de requisições afetadas em produção com tráfego constante é pequena, mas ela é concentrada nos picos (quando novas instâncias são criadas em massa) e em cargas esparsas (ambientes de teste, tarefas agendadas raras). A cauda de latência (p99) é onde a partida a frio aparece.

Plataformas reduzem o custo da criação do lado delas com micro-VMs de boot muito rápido e **reservas de ambientes pré-criados** (poços de ambientes prontos), dimensionadas pela lei de Little: tamanho do poço = taxa de criação × latência de criação.

### Técnicas de mitigação e o que elas realmente fazem

| Técnica | O que faz de fato | Limite |
|---|---|---|
| Reduzir pacote e dependências | Diminui obtenção e carregamento | Ganho proporcional ao que foi removido |
| Inicialização preguiçosa | Move para a primeira requisição o que só alguns caminhos usam | Transfere o custo, não o elimina |
| Runtime de inicialização rápida (compilação antecipada, binário nativo) | Reduz a fase de runtime | Custo em build e compatibilidade |
| Ambientes pré-inicializados (concorrência provisionada, instâncias mínimas) | Mantém N ambientes já inicializados | Paga-se pela reserva; acima de N volta a haver partida a frio; falha na invocação ainda recicla o ambiente |
| Instantâneo do ambiente inicializado | Inicializa uma vez no momento da publicação e restaura de cópia da memória | Estado capturado (aleatoriedade, conexões, relógio, segredos) precisa ser refeito após a restauração |
| Aumentar memória/CPU alocada | Em plataformas que atrelam CPU à memória, acelera a inicialização | Custo maior; ganho diminui |
| Impulso de CPU no início | Mais CPU temporária durante a partida | Específico de alguns modelos |
| Chamadas periódicas de aquecimento | Mantém ao menos um ambiente ocioso vivo | Aquece apenas um ambiente por chamada; não cobre picos nem rotação; frágil |
| Escalonamento antecipado por previsão ou agenda | Pré-aquece antes de picos conhecidos | Requer padrão previsível |

Regra de ouro: **primeiro reduza o trabalho de inicialização, depois reserve ambientes**. Chamadas de aquecimento são paliativo; instâncias mínimas e instantâneos são mecanismos suportados.

### Modelo de concorrência por instância

Há dois modelos dominantes, e a diferença governa conexões, memória e dimensionamento:

- **Uma requisição por vez por instância** (modelo típico de funções): cada requisição simultânea ocupa um ambiente inteiro. Concorrência = taxa de requisições × duração média da requisição. Escalar significa criar mais ambientes, e cada um tem seu próprio estado e suas próprias conexões. Duração menor reduz a concorrência necessária.
- **Várias requisições simultâneas por instância** (modelo típico de contêiner sob demanda, configurável): o mesmo processo atende N requisições em paralelo. Menos instâncias, menos partidas a frio e menos conexões totais, mas o código precisa ser seguro para concorrência (ver [concorrência e estado](../concorrencia-e-estado/)), e as requisições disputam CPU e memória da mesma instância.

Plataformas também impõem **taxa máxima de criação de ambientes** (por exemplo, um número fixo de novos ambientes por intervalo) e **teto de concorrência** por conta e por função. Acima do teto, a plataforma rejeita (resposta de limitação) ou enfileira.

### Limites de plataforma que condicionam o desenho

Todo modelo sem servidor impõe limites, em geral rígidos. As categorias, com ordens de grandeza observadas na documentação consultada (valores mudam; consulte a plataforma-alvo):

| Limite | Ordem de grandeza | Consequência de desenho |
|---|---|---|
| Duração máxima por invocação | Minutos (funções, dezenas de minutos); minutos a uma hora em contêineres sob demanda | Fatiar trabalho longo, usar fila e etapas, ou escolher outro modelo |
| Prazo de inicialização | Segundos a minutos | Inicialização pesada falha; a plataforma pode repetir a inicialização na primeira requisição |
| Memória | Centenas de MB a ~10 GB | CPU costuma escalar com a memória; dimensionar por medição |
| Carga útil por requisição/resposta | ~6 MB síncrona; ~1 MB assíncrona; respostas em fluxo maiores | Passar referência a objeto em armazenamento, não o conteúdo |
| Disco local | Centenas de MB a ~10 GB | Só cache transitório; em alguns modelos o disco é memória |
| Descritores de arquivo e processos | ~1.000 | Limita conexões e threads por ambiente |
| Tamanho do pacote ou imagem | Dezenas a centenas de MB (pacote); ~10 GB (imagem) | Impacta partida a frio |
| Concorrência por conta/região | Milhares por padrão, ampliável | Dimensionar contra dependências |
| Banda de rede por ambiente | Centenas de Mbps | Transferências grandes demoram |

Cobertura crítica: o limite que mais surpreende é o de **duração**. Funções não substituem processos de longa duração, e o limite inclui o tempo gasto em retentativas internas do código e em chamadas lentas a dependências.

### Estado local: o que se pode e o que não se pode assumir

O ambiente reutilizado preserva memória do processo e disco local entre invocações **por conveniência da plataforma, não por garantia**. Portanto:

- **Pode ser usado como cache oportunista:** objetos globais, clientes de rede, modelos carregados, arquivos temporários. Sempre com verificação de existência e reconstrução.
- **Não pode ser assumido:** que a próxima requisição cairá no mesmo ambiente, que o ambiente ainda existe, que um segundo ambiente enxergará o mesmo dado, que o disco sobreviveu, que processos em segundo plano terminaram.
- **Em modelo congelado**, trabalho em segundo plano disparado e não concluído **fica suspenso** e retoma na próxima reutilização, possivelmente com relógio, conexões e prazos vencidos. Em modelos com CPU só durante a requisição, o mesmo vale para trabalho após a resposta: é interrompido ou desacelerado.
- **Vazamento entre requisições:** variáveis globais usadas como contexto de requisição contaminam a requisição seguinte do mesmo ambiente. Dados de uma requisição não podem sobreviver em escopo global quando pertencem a outro usuário ou tenant.
- **Disco como memória:** em alguns modelos, escrever no sistema de arquivos consome memória e pode derrubar a instância.

Estado durável vai para armazenamento externo (ver [12 — Armazenamento no runtime](./12-armazenamento-no-runtime.md)). O desenho de uma aplicação sem estado local é parte do contrato descrito em [02 — Aplicação de doze fatores](./02-aplicacao-de-doze-fatores.md).

### Conexões e esgotamento de conexões com dependências

Ambientes reutilizam conexões abertas na inicialização, e isso é desejável: abrir conexão a cada requisição soma latência de handshake e de autenticação. O problema é a **multiplicação**:

```
conexões_máximas_na_dependência ≈ ambientes_simultâneos × conexões_por_ambiente
```

Com uma requisição por ambiente e escala rápida, centenas ou milhares de ambientes abrem conexões ao mesmo tempo contra uma dependência (banco, cache, broker) dimensionada para dezenas de clientes. O resultado é esgotamento de conexões, recusa de novas e degradação em cascata. Pioram a situação: ambientes descartados sem fechar a conexão (a dependência só percebe depois de um tempo limite), tempestades de reconexão após falha e retentativas automáticas que ampliam a concorrência.

Mitigações, em ordem de preferência:

1. **Intermediário de conexões** (proxy de pool) entre as funções e a dependência: ele multiplexa muitos clientes sobre poucas conexões reais. O desenho do pool em si é assunto de [banco de dados — acesso a dados pela aplicação](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md).
2. **Teto de concorrência da função** igual ou menor que a capacidade da dependência.
3. **Uma conexão (ou poucas) por ambiente**, com tamanho de pool 1 quando há uma requisição por vez.
4. **Dependências que falam protocolos sem conexão persistente** (APIs sobre requisição e resposta) quando disponíveis.
5. **Fila entre a função e a dependência** para suavizar picos (ver [mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/)).

### Invocação síncrona, assíncrona e retentativas implícitas

| Modo | Quem espera | Quem retenta | Onde o evento vive |
|---|---|---|---|
| Síncrono | O chamador, que recebe o resultado ou o erro | O **chamador** (a plataforma não retenta) | Em memória do chamador |
| Assíncrono (fila interna da plataforma) | Ninguém; a plataforma devolve aceite imediato | A **plataforma**: algumas retentativas com intervalos crescentes, e por horas em caso de limitação ou erro do sistema | Fila interna, com idade máxima do evento |
| Origem em fila/fluxo (lote de registros) | A plataforma lê o lote | A **plataforma** reentrega o lote inteiro até sucesso ou expiração | Na fila ou no fluxo de origem |

Consequências para o código:

- **Entrega ao menos uma vez.** Mesmo sem erro, o mesmo evento pode chegar mais de uma vez, porque a fila é eventualmente consistente. Eventos também podem ser descartados quando o consumo não acompanha a produção ou o evento envelhece além do limite.
- **Timeout conta como erro** e dispara a retentativa, ainda que o efeito colateral já tenha sido aplicado. A função que escreveu e estourou o prazo antes de responder será executada de novo.
- **Reentrega de lote:** uma falha em um registro reexecuta o lote inteiro, repetindo o processamento dos registros que já tinham sucesso.
- **Cascata de retentativas:** função com retentativa chamando outra com retentativa multiplica execuções (n × m).
- **Cauda de falhas:** eventos que esgotam as tentativas são descartados, a menos que haja destino de falhas (fila de mensagens mortas ou destino de falha) configurado.

O conceito de idempotência e as estratégias de deduplicação estão em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/). Aqui o que importa é a obrigação: **todo manipulador acionado de forma assíncrona ou por fila DEVE ser seguro para reexecução**.

### Rede e armazenamento disponíveis ao ambiente

- **Saída de rede:** em geral livre para a internet pública; acesso a recursos em rede privada exige anexar o ambiente a uma rede virtual, o que pode somar tempo à partida a frio e consumir endereços ou interfaces (ver [27 — Conectividade privada e tráfego de saída](./27-conectividade-privada-e-trafego-de-saida.md)). Ambientes em rede privada sem rota de saída não alcançam serviços públicos.
- **Entrada de rede:** o ambiente não aceita conexões arbitrárias; recebe requisições pela plataforma (gateway, URL gerenciada, fila). Não há IP fixo de entrada nem conexão persistente iniciada pelo cliente, salvo recursos específicos.
- **Armazenamento:** disco local efêmero e limitado; sistemas de arquivos de rede compartilhados podem ser montados em alguns modelos, ao custo de latência e conexões; volumes de memória com tamanho definido evitam esgotar a memória em modelos em que o disco é memória.
- **Segredos e configuração:** lidos na inicialização e mantidos em memória; sem releitura, mudanças só chegam a ambientes novos (ver [13 — Configuração em runtime](./13-configuracao-em-runtime.md)). Segredo em memória precisa de prazo: reler quando o cache vencer e, uma única vez, ao receber falha de autenticação. A rotação mantém o valor anterior válido até todo ambiente ter relido (ver [gestão de segredos](../seguranca-por-design/10-gestao-de-segredos.md), regra 15).

### Término, sinais e CPU fora da requisição

Ao descartar o ambiente, a plataforma envia sinal de término e concede janela curta (da ordem de segundos; zero em alguns modelos de função sem extensões) antes do encerramento forçado. Código de limpeza (fechar conexões, descarregar buffers de telemetria) precisa caber nessa janela. Detalhes de sinais e de drenagem em [09 — Inicialização do processo e sinais](./09-inicializacao-do-processo-e-sinais.md) e [11 — Desligamento gracioso](./11-desligamento-gracioso.md). Em modelos com CPU só durante a requisição, **telemetria e tarefas após a resposta devem ser concluídas antes de responder** ou entregues a fila.

## Regras

1. **DEVE** manter a inicialização enxuta: importar só o necessário, adiar o que poucos caminhos usam, evitar trabalho de rede pesado fora do estritamente necessário. Porque: o código de inicialização é o principal contribuinte de partida a frio sob controle do time.
2. **DEVE** medir a partida a frio em separado da duração de execução (fase de init versus fase de invocação, percentis altos) antes de decidir mitigação. Porque: otimizar sem medir investe em pré-aquecimento quando o problema pode ser tamanho de pacote.
3. **DEVE** tratar memória e disco local como cache descartável, com verificação e reconstrução a cada uso. Porque: a plataforma pode descartar o ambiente a qualquer momento e a próxima requisição pode cair em outro.
4. **DEVE** guardar estado durável e compartilhado em armazenamento externo. Porque: não há garantia de que dois ambientes ou duas invocações vejam o mesmo estado local.
5. **DEVE** concluir todo trabalho da requisição (incluindo envio de telemetria e escritas) antes de devolver a resposta, ou delegá-lo a fila. Porque: trabalho em segundo plano é suspenso ou interrompido quando o ambiente congela ou perde CPU.
6. **DEVE** não manter dados de requisição em variáveis de escopo global. Porque: o ambiente reutilizado vaza contexto entre requisições e entre usuários.
7. **DEVE** garantir que todo manipulador assíncrono ou acionado por fila seja idempotente. Porque: a plataforma retenta por conta própria, entrega ao menos uma vez e reentrega lotes inteiros.
8. **DEVE** calcular o pico de conexões como ambientes simultâneos × conexões por ambiente e comparar com a capacidade da dependência. Porque: a escala rápida de ambientes multiplica conexões e esgota a dependência.
9. **DEVE** limitar a concorrência da função à capacidade da dependência mais frágil que ela chama. Porque: sem teto, a plataforma escala até o limite da conta e derruba a dependência.
10. **DEVE** configurar destino de falhas (fila de mensagens mortas ou destino de falha) e limites de tentativas e de idade do evento nas invocações assíncronas. Porque: sem isso, eventos que falham somem ou são repetidos por horas.
11. **DEVE** definir o prazo de execução da função abaixo do prazo do chamador e acima do prazo somado das dependências, com margem. Porque: função que estoura o prazo é retentada sem ter respondido, e chamador que desiste antes deixa trabalho órfão.
12. **DEVE** tratar os limites de duração, memória, carga útil e disco como restrições de projeto, e passar dados grandes por referência a objeto externo. Porque: os limites são rígidos e falham de forma abrupta.
13. **DEVERIA** usar intermediário de conexões entre funções e bancos relacionais. Porque: ele desacopla o número de ambientes do número de conexões reais.
14. **DEVERIA** inicializar clientes e conexões uma vez por ambiente, no escopo de inicialização, e recriá-los se a conexão estiver inválida. Porque: elimina o custo por requisição e tolera conexões encerradas durante o congelamento.
15. **DEVERIA** preferir mecanismos suportados de ambiente pré-inicializado ou instantâneo a chamadas periódicas de aquecimento. Porque: chamadas de aquecimento aquecem um ambiente só e não resistem a picos ou rotação.
16. **DEVERIA** refazer, após restaurar um instantâneo, tudo que não é seguro duplicar (geradores de números aleatórios, identificadores únicos, conexões, relógio, segredos temporários). Porque: o estado capturado é reutilizado em muitos ambientes.
17. **DEVERIA** dimensionar memória por medição, já que CPU e banda costumam escalar com ela, e avaliar o custo total, não só o preço da memória. Porque: mais memória pode reduzir a duração e a partida a frio.
18. **DEVERIA** limitar o tamanho do disco local em uso em modelos em que ele é memória. Porque: escrita sem limite derruba a instância.
19. **DEVERIA** tratar eventos de lote com tratamento de falha parcial (reportar apenas os registros que falharam). Porque: evita reprocessar o lote inteiro.
20. **EVITAR** funções síncronas que encadeiam outras funções síncronas. Porque: somam partidas a frio, duração e cobrança, e multiplicam retentativas.
21. **EVITAR** função de longa duração que espera outro recurso. Porque: consome o limite de duração e paga-se para esperar; use fila, máquina de estados ou espera por retorno de chamada.
22. **EVITAR** depender de ordem de execução, afinidade de ambiente ou permanência de estado. Porque: nenhuma das três é garantida.
23. **EVITAR** reter conexões abertas em ambiente congelado sem verificar validade. Porque: a dependência pode ter encerrado a conexão por inatividade durante o congelamento.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A latência de primeira requisição é inaceitável no p99 e o tráfego é constante | Ambientes pré-inicializados (reserva mínima) e redução de inicialização | Aceite a partida a frio e meça |
| A partida a frio vem de runtime pesado com inicialização longa | Instantâneo do ambiente inicializado ou runtime de inicialização rápida | Reduza dependências e adie carga |
| Tráfego esparso, com latência tolerante | Aceitar partida a frio; não pagar reserva | Pré-aquecer por agenda se há picos previsíveis |
| Dependência tem teto baixo de conexões | Intermediário de conexões e teto de concorrência | Pool de tamanho 1 por ambiente e fila |
| Carga com várias requisições por instância é viável e o código é seguro para concorrência | Modelo de concorrência por instância > 1 | Uma por vez e mais instâncias |
| Trabalho excede a duração máxima | Fatiar, fila de etapas, máquina de estados ou outro modelo ([03](./03-modelos-de-computacao-e-criterios-de-escolha.md)) | Aumentar o limite se a plataforma permite, com ressalvas |
| Evento é crítico e a perda é inaceitável | Gravar primeiro em fila ou fluxo durável do próprio time (retenção e reprocessamento sob seu controle) e consumir dali, com idempotência e destino de falhas monitorado | Invocação assíncrona direta, com destino de falhas, só se for aceitável perder eventos sob estrangulamento prolongado |
| A resposta ao chamador exige o resultado | Síncrono com prazo curto e retentativa controlada | Assíncrono com notificação de conclusão |
| A carga útil passa do limite | Enviar referência a objeto externo | Compactar ou fatiar |
| Precisa de acesso a rede privada | Anexar à rede virtual, medindo o efeito na partida | Expor a dependência por interface pública protegida, se a política permitir |
| Estado local seria útil para desempenho | Cache oportunista com reconstrução | Armazenamento externo |
| Carga é contínua e previsível, com CPU alta | Reavaliar o modelo (contêiner orquestrado ou VM) | Manter funções se a economia compensa |

> Nota (posição minoritária): os pesquisadores acadêmicos que criticam o modelo atual apontam que o isolamento de estado e a comunicação via armazenamento lento são limitações estruturais (funções "sem endereço", sem estado local confiável, sem aceleradores), e não detalhes de implementação; defendem evolução com estado e hardware especializado. A visão dominante em documentação de plataforma e na literatura de arquitetura é que essas restrições são o preço aceitável da gestão simples e que a maioria dos problemas se resolve com desenho (idempotência, estado externo, filas). Este tópico adota a visão dominante, mas registra que cargas intensivas em comunicação entre funções ou em estado são más candidatas.

> Nota (posição minoritária): parte dos autores recomenda chamadas periódicas de aquecimento como solução prática. A documentação de plataforma e os relatos de campo mostram que o ganho é limitado a um ambiente por chamada; adote apenas como paliativo.

## Checklist

**Ao planejar**

- [ ] Limites de duração, memória, carga útil e disco da plataforma-alvo foram listados e comparados com o pior caso da carga.
- [ ] A carga tolera partida a frio no p99? Se não, a mitigação foi escolhida (reserva, instantâneo, redução de inicialização).
- [ ] O modelo de concorrência por instância foi identificado (uma ou várias requisições) e o código é compatível.
- [ ] O pico de conexões (ambientes × conexões) foi calculado para cada dependência.
- [ ] Há teto de concorrência alinhado à capacidade da dependência mais frágil.
- [ ] Cada gatilho foi classificado (síncrono, assíncrono, fila) e a política de retentativa da plataforma foi documentada.
- [ ] Idempotência definida para todo manipulador acionado por evento.
- [ ] Destino de falhas, idade máxima do evento e número de tentativas definidos.
- [ ] Estado durável está fora do ambiente; nenhum requisito depende de memória ou disco local.
- [ ] Acesso à rede privada e seu efeito na partida a frio avaliados.

**Ao revisar**

- [ ] Inicialização mede-se em separado e não inclui trabalho evitável.
- [ ] Nenhuma variável global guarda dados de uma requisição.
- [ ] Não há trabalho em segundo plano após a resposta.
- [ ] Clientes e conexões são criados na inicialização e reconstruídos se inválidos.
- [ ] Conexões são fechadas ao receber o sinal de término, dentro da janela permitida.
- [ ] Prazo da função < prazo do chamador e > soma dos prazos das dependências.
- [ ] Lotes tratam falhas parciais.
- [ ] Nenhuma função síncrona espera outra função síncrona em cadeia.
- [ ] Cache local tem verificação, expiração e não é fonte única de verdade.
- [ ] Instantâneo (se usado): estado sensível refeito após restauração.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Picos de latência no p99 logo após ociosidade ou aumento de tráfego | Medir a fase de init; reduzir inicialização; reserva mínima de ambientes ou instantâneo |
| Banco recusando conexões quando o tráfego sobe | Intermediário de conexões, teto de concorrência, pool de tamanho 1 por ambiente |
| Registros duplicados em escrita após timeout | Idempotência com chave de operação; revisar prazo da função |
| Mesma mensagem processada várias vezes em ritmo crescente | Verificar retentativa em camadas (n × m); definir uma única camada responsável |
| Lote inteiro reprocessado por um registro ruim | Reportar falha parcial por registro; isolar registros venenosos em fila de mensagens mortas |
| Dado de um usuário aparecendo na resposta de outro | Remover estado de requisição do escopo global |
| Função falha com erro de "sem espaço" ou instância cai por memória | Limitar uso de disco local; usar armazenamento externo ou volume de memória com limite |
| Tarefa de longa duração estoura o prazo repetidas vezes | Fatiar trabalho, fila de etapas ou máquina de estados; ou migrar de modelo |
| Chamadas periódicas de aquecimento em muitas funções | Substituir por reserva mínima ou instantâneo; reduzir inicialização |
| Função que chama função que chama função, todas síncronas | Colapsar em uma função ou usar fila e eventos |
| Cache em memória usado como fonte única de dados | Mover para armazenamento externo; cache só como otimização |
| Telemetria ou log perdidos após a resposta | Concluir o envio antes de responder ou usar coleta fornecida pela plataforma |
| Erro intermitente ao reutilizar conexão após ociosidade | Validar a conexão ao reutilizar e reconectar; configurar tempo de vida abaixo do da dependência |
| Aumentar memória e timeout como primeira reação a lentidão | Medir; corrigir o gargalo (inicialização, dependência) antes de ampliar limites |

## Exemplo agnóstico

Manipulador de eventos de pedido, acionado de forma assíncrona, com banco atrás de intermediário de conexões e dedupe por chave de operação. Pseudocódigo.

```
# ESCOPO DE INICIALIZAÇÃO — roda uma vez por ambiente (partida a frio)
config   = ler_configuracao_e_segredos()          # em memória, com prazo; reler ao vencer
db       = abrir_cliente(intermediario_de_conexoes, pool_max = 1)
fila_dlq = cliente_da_fila(config.fila_mortas)

# ESCOPO DE REQUISIÇÃO — roda a cada invocação
funcao tratar(evento, contexto):
    # 1. nada de dados da requisição em escopo global
    chave = evento.id_operacao                    # estável entre retentativas

    # 2. validar conexão reutilizada (pode ter sido encerrada durante o congelamento)
    se não db.esta_viva():
        db = reabrir(db)

    # 3. idempotência: reexecução do mesmo evento não repete o efeito
    transacao:
        se não db.inserir_unico("operacao_processada", chave):
            retornar OK                           # já aplicada; a unicidade decide a corrida
        aplicar_regra_de_negocio(evento, db)      # na mesma transação da marca

    # 4. concluir tudo antes de retornar (sem trabalho em segundo plano)
    emitir_metricas_sincrono()

    # 5. erro transitório: lançar para a plataforma retentar; erro permanente: DLQ
    ao_falhar(erro_permanente):
        fila_dlq.enviar(evento, erro)
        retornar OK                               # não retentar o que nunca terá sucesso

# CONFIGURAÇÃO (fora do código)
# concorrência máxima = capacidade_da_dependência / conexões_por_ambiente
# tentativas = 2 ; idade máxima do evento = 1 h ; destino de falhas = fila_dlq
# prazo da função = 30 s  (< prazo do chamador, > soma dos prazos das dependências)
```

Dimensionamento de concorrência:

```
req_por_segundo = 200 ; duração_média = 0,25 s
concorrência    = 200 * 0,25 = 50 ambientes simultâneos (uma requisição por vez)
conexões        = 50 * 1 = 50  → cabe em dependência com limite 100; sem intermediário, 
                                  tráfego 10x (500 ambientes) esgotaria o limite
```

## Referências

**Livros**

- Peter Sbarski, Yan Cui, Ajay Nair, *Serverless Architectures on AWS*, 2ª ed., capítulos sobre fundamentos de funções, limites, concorrência e boas práticas operacionais — (não aberto: citado por conhecimento consolidado) — embasa: ciclo de vida, limites, reuso de conexões e retentativas, confirmados pelas fontes abertas abaixo.
- Sam Newman, *Building Microservices*, 2ª ed., capítulo sobre implantação e unidades de computação — (não aberto: citado por conhecimento consolidado) — embasa: contexto de funções como unidade de implantação e a troca entre controle e facilidade de gestão, confirmada em Roberts (Fowler).

**Artigos/papers**

- Alexandru Agache et al., *Firecracker: Lightweight Virtualization for Serverless Applications*, NSDI 2020 — https://files.usenix.org/s3fs-public/cdn/nsdi20-paper-agache.pdf — embasa: micro-VM com menos de 5 MB de sobrecarga, boot até o código da aplicação em menos de 125 ms, até 150 criações por segundo por hospedeiro, poço de micro-VMs pré-criadas dimensionado pela lei de Little.
- Liang Wang et al., *Peeking Behind the Curtains of Serverless Platforms*, USENIX ATC 2018 — https://www.usenix.org/system/files/conference/atc18/atc18-wang-liang.pdf — embasa: reuso e reciclagem de instâncias, ociosidade máxima observada (cerca de 27 min em uma plataforma), vida de instância na ordem de horas, variação entre fornecedores.
- Eric Jonas et al., *Cloud Programming Simplified: A Berkeley View on Serverless Computing*, 2019 — https://arxiv.org/abs/1902.03383 — embasa: caracterização do modelo e dos obstáculos (somente o resumo foi aberto).
- Joseph Hellerstein et al., *Serverless Computing: One Step Forward, Two Steps Back*, CIDR 2019 — https://www.cidrdb.org/cidr2019/papers/p119-hellerstein-cidr19.pdf — embasa: críticas de ciclo de vida limitado, comunicação por armazenamento lento, ausência de hardware especializado (nota minoritária).

**Blogs**

- Mike Roberts, *Serverless Architectures*, martinfowler.com — https://martinfowler.com/articles/serverless.html — embasa: definição de FaaS, latência de partida e fatores, ausência de estado entre invocações, limite de duração, teste de integração na nuvem.

**Sites/guias de referência**

- AWS Lambda Developer Guide, *Understanding the Lambda execution environment lifecycle* — https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtime-environment.html — embasa: fases init, invoke e shutdown; prazo de init; reset após falha; disco local que persiste ao congelar; processos em segundo plano retomados; rotação a cada poucas horas; instantâneo e concorrência provisionada.
- AWS Lambda Developer Guide, *Lambda quotas* — https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html — embasa: ordens de grandeza de duração, memória, carga útil, disco, descritores, concorrência e taxa de escala.
- AWS Lambda Developer Guide, *Understanding Lambda function scaling* — https://docs.aws.amazon.com/lambda/latest/dg/lambda-concurrency.html — embasa: um ambiente por requisição concorrente, fórmula de concorrência, concorrência reservada versus provisionada, limitação.
- AWS Lambda Developer Guide, *Invocation methods* — https://docs.aws.amazon.com/lambda/latest/dg/lambda-invocation.html — embasa: síncrono versus assíncrono e quem retenta.
- AWS Lambda Developer Guide, *Error handling and retries with asynchronous invocation* — https://docs.aws.amazon.com/lambda/latest/dg/invocation-async-error-handling.html — embasa: retentativas implícitas, janela de horas, entrega ao menos uma vez, destino de falhas.
- Google Cloud Run, *Container runtime contract* — https://docs.cloud.google.com/run/docs/container-contract — embasa: várias requisições por instância, CPU só durante requisição, sistema de arquivos em memória, prazo de partida, SIGTERM e janela de término, timeout incluindo partida.
