---
assunto: "escalabilidade-e-performance"
topico: "capacity-planning"
resumo: "Método para ter capacidade suficiente antes que a demanda chegue: da meta de negócio à carga por componente, capacidade medida de uma unidade, recurso limitante, folga e redundância, previsão, cotas externas, prazos de provisionamento, revisão contra a realidade e preparação de picos com data marcada."
quando_ler: "ao dimensionar um sistema novo (estimativa de ordem de grandeza), ao traduzir uma projeção de negócio em recursos, ao definir folga e redundância por zona, ao planejar crescimento de dados e de tráfego, ao preparar um lançamento ou evento de pico, ao revisar periodicamente o plano de capacidade"
relacionados: [escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade, escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas, escalabilidade-e-performance/04-metodologias-de-analise-de-desempenho, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/11-escala-vertical-e-horizontal, escalabilidade-e-performance/23-elasticidade-e-autoscaling, escalabilidade-e-performance/25-prevencao-de-regressoes-de-desempenho, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, custo-e-eficiencia, testes-e-qualidade, resiliencia-e-tolerancia-a-falhas, multi-tenancy, banco-de-dados]
---
# Capacity planning: técnica de planejamento de capacidade

## Conceitos

**Capacity planning** é o método que mantém a capacidade do sistema maior que a demanda prevista, com folga explícita e com antecedência igual ao prazo de obter os recursos. A pergunta que ele responde: "quanto de cada recurso, em cada camada e em cada local, precisamos ter daqui a N meses para atender a demanda com o nível de serviço prometido, mesmo com falhas e picos?"

**Provisionamento × planejamento.** São duas perguntas distintas e complementares:

- *Provisionamento de recursos* (tático): quanto é preciso para operar bem **agora**, dado o pico atual, a redundância exigida e a utilização-alvo.
- *Planejamento de capacidade* (estratégico): quanto será preciso em **vários pontos do futuro** (3, 6, 12 meses), somando crescimento orgânico, lançamentos e prazo de entrega dos recursos.

**Vocabulário.**

- **Demanda**: trabalho que chega, medido em unidades de negócio (usuários ativos, pedidos, uploads) e depois convertido em **carga** técnica (requisições por segundo, bytes por segundo, operações de disco por segundo).
- **Capacidade**: carga máxima que uma unidade ou conjunto sustenta dentro do objetivo de latência e de erro. Capacidade sem o objetivo de latência junto não significa nada (ver [./02-latencia-percentis-e-cauda.md](./02-latencia-percentis-e-cauda.md)).
- **Utilização**: fração do recurso em uso. **Utilização-alvo (ou máxima de pico)**: a maior utilização de uma classe de recurso em que o serviço ainda se comporta bem. Quase nunca é 100%: coleta de lixo, filas e contenção degradam antes disso.
- **Recurso limitante**: o recurso que satura primeiro numa unidade (processador, memória, banda de rede, operações de disco por segundo, conexões, descritores, cota externa). Ele, e não o preço da máquina, define quantas unidades a carga exige.
- **Folga (headroom)**: diferença entre a capacidade provisionada e a carga prevista de pico. Tem três origens: margem de segurança sobre o teto medido, redundância para falha (N+x) e reserva para o desconhecido.
- **Redundância N+x**: N unidades ativas necessárias para a carga, mais x unidades que podem falhar sem perda de serviço. Vale por camada e por domínio de falha (instância, zona, região).
- **Crescimento orgânico**: aumento de demanda por adoção e uso. **Crescimento inorgânico**: aumento por eventos que se sabem de antemão (lançamento de recurso, campanha, migração de clientes grandes).
- **Prazo de provisionamento (lead time)**: tempo entre decidir ter o recurso e ele servir carga (compra, aprovação de cota, contrato, instalação, aquecimento de cache, carga de dados). O plano precisa agir com antecedência **maior** que esse prazo.

**Cadeia do método.** Cada passo gera um número verificável:

```
meta de negócio
  → demanda (unidades de negócio, por período e por região)
  → carga por componente (taxa de pico, com fan-out e custo por operação)
  → capacidade de uma unidade (medida, no recurso limitante, na utilização-alvo)
  → unidades necessárias (carga de pico ÷ capacidade da unidade)
  → folga e redundância (falha de zona/nó, margem, reserva)
  → verificação de limites externos (cotas, licenças, dependências)
  → calendário (prazo de provisionamento vs data de necessidade)
  → revisão periódica (previsto × observado → corrigir o modelo)
```

**Por que a técnica existe.** Falta de capacidade produz latência crescente e, no extremo, fila acumulada que só se desfaz quando a carga cai ou o serviço reinicia; falta de armazenamento faz as escritas falharem; falta de memória ou de conexões faz processos travarem ou reiniciarem, o que reduz ainda mais a capacidade e dispara falha em cascata. Excesso de capacidade custa dinheiro (custo e dimensionamento financeiro: [../custo-e-eficiencia/](../custo-e-eficiencia/)). O planejamento controla essa incerteza com números explícitos, e não com palpite ou com "compre o máximo".

**Capacity planning × autoscaling.** O dimensionamento automático (ver [./23-elasticidade-e-autoscaling.md](./23-elasticidade-e-autoscaling.md)) reage à carga dentro de limites. Ele não elimina o planejamento: precisa de teto de instâncias, cotas, capacidade de dependências, prazo de aquecimento e capacidade de zona remanescente. O plano define esses limites e verifica que os recursos de que o autoscaling depende existem.

## Regras

### Traduzir negócio em carga

1. **DEVE** partir de uma meta de negócio com número e prazo (usuários ativos, pedidos por dia, volume de dados) e converter, passo a passo, em carga por componente, registrando cada premissa com unidade. Porque: premissas escritas podem ser contestadas e corrigidas; um número solto não pode.
2. **DEVE** converter volumes diários em taxa por segundo dividindo por 86.400 (ou por 10^5 em estimativas rápidas) e **sempre** estimar o **pico**, não a média. Porque: o sistema falha no pico, e a média esconde a razão pico/média, que costuma ser de 2x a 10x.
3. **DEVE** modelar a **razão pico/média** a partir de dados reais (sazonalidade diária, semanal, anual, eventos). Sem histórico, usar 2x como piso para tráfego geral e uma razão maior para domínios com eventos (comércio em datas promocionais, notícias, esportes), e rotular como premissa a validar. Porque: cada tipo de serviço tem picos em horários e datas diferentes, e usuários em vários fusos suavizam ou deslocam o pico.
4. **DEVE** calcular o **fan-out**: quantas chamadas internas, leituras e escritas uma ação do usuário gera em cada componente. A carga de cada camada é a carga do usuário vezes o fan-out até ela, calculada duas vezes: com o cache quente (regime) e com o cache vazio ou com um nó a menos (pior caso). A capacidade da origem cobre o pior caso, ou o plano registra a proteção que limita a carga nela nesse período (coalescência, limite de concorrência, aquecimento antes de receber tráfego; ver [stampede e modos de falha](./18-stampede-e-modos-de-falha-de-cache.md)). Porque: a camada de dados costuma receber muito mais operações que a borda, e subestimar o fan-out é o erro de carga mais comum.
5. **DEVE** incluir a carga que não vem de usuário: sincronizações periódicas de clientes, tarefas em lote, manutenção, replicação, reindexação, retentativas. Porque: clientes que operam sozinhos multiplicam a carga (reduzir o intervalo de sincronização de 10 minutos para 1 minuto multiplica por 10), e trabalho em lote desloca o pico.
6. **DEVERIA** separar carga sensível a latência (caminho do usuário) de carga tolerante (lote, assíncrona) e prover capacidade distinta, ou agendar a tolerante fora do pico, ou dar-lhe menor prioridade. Porque: a carga tolerante eleva o pico do conjunto e, se competir com a do usuário, degrada-a.

### Medir a capacidade de uma unidade

7. **DEVE** determinar a capacidade de uma unidade (instância, nó, shard) **empiricamente**: carga crescente, em ambiente representativo, até a latência-alvo ou a taxa de erro ser violada; registrar o recurso que saturou. Execução e desenho do teste: [./06-benchmarking-e-medicao-de-desempenho.md](./06-benchmarking-e-medicao-de-desempenho.md) e [../testes-e-qualidade/](../testes-e-qualidade/). Porque: modelos analíticos não capturam contenção, coleta de lixo, cache frio nem dependências.
8. **DEVE** definir a capacidade **utilizável** como fração do ponto de saturação medido (utilização-alvo), e não o ponto de saturação. Exemplo: saturou em 580 req/s na latência-alvo; utilizar 60% (350 req/s) como capacidade de planejamento. Porque: acima da utilização-alvo a latência cresce de modo não linear e a unidade perde margem para variações, regressões e reinícios (ver [./03-leis-de-escalabilidade-e-teoria-de-filas.md](./03-leis-de-escalabilidade-e-teoria-de-filas.md)).
9. **DEVE** extrapolar só entre unidades idênticas. Se uma unidade com 1 núcleo serve 100 req/s, duas unidades de 1 núcleo servem cerca de 200 req/s; **não** se deve supor que uma unidade de 2 núcleos serve 200 req/s. Porque: pode haver outro gargalo (memória, trava, disco, rede) e os ganhos por unidade maior são sublineares.
10. **DEVE** repetir a medição quando o código, a configuração, o tipo de máquina ou o perfil da carga mudar de forma relevante, e ligar isso à detecção de regressões ([./25-prevencao-de-regressoes-de-desempenho.md](./25-prevencao-de-regressoes-de-desempenho.md)). Porque: a capacidade por unidade é um fato com validade, e as versões novas a alteram.
11. **DEVERIA** complementar o teste sintético com **medição em produção**: carga real desviada para um subconjunto da frota (uma zona, um cluster, uma região) em escada, com monitoramento de latência de cauda e erro, interrompendo automaticamente ao violar o limite. Porque: carga real tem mistura de leituras e escritas, chegada irregular e dependências reais, que testes sintéticos dificilmente reproduzem. Exige serviço sem afinidade de sessão e carga controlável por roteamento.
12. **DEVERIA** medir a **distância entre a capacidade empírica e a teórica** (soma das capacidades unitárias) em grupos maiores de unidades. Porque: em grupos grandes os efeitos de sistema (desbalanceamento, dependências compartilhadas) fazem a capacidade real ficar abaixo da soma, e essa diferença é a primeira coisa a corrigir.
13. **EVITAR** capacidade derivada só de ficha técnica, de benchmark de terceiros ou de teste com dados vazios. Porque: carga, tamanho de dados e padrão de acesso do seu sistema não são os do benchmark.

### Identificar o recurso limitante e modelar por camada

14. **DEVE** construir o modelo de capacidade **por componente e por classe de recurso** (processador, memória, armazenamento, vazão e operações de disco por segundo, rede, conexões, cota externa), com o número de componentes, de instâncias, de regiões e de pontos no tempo. Porque: o total de valores a determinar é o produto desses fatores; um serviço de dois componentes que somam 6 valores de recurso, com 3 réplicas e previsão trimestral de 12 meses, já tem 6 × 3 × 4 = 72 valores, e a omissão de um deles é o furo do plano.
15. **DEVE** identificar o recurso limitante por componente e **recalculá-lo** após cada otimização ou mudança de carga: o gargalo se desloca (processador deixa de limitar, passa a limitar a conexão com o banco). Porque: o plano baseado no gargalo antigo superdimensiona uma coisa e subdimensiona outra.
16. **DEVE** modelar **dependências em cascata**: a demanda de um serviço de armazenamento ou de um serviço compartilhado vem da soma das demandas dos clientes. Cada dependência declara a taxa que aceita, e cada cliente declara quanto gera por unidade de demanda. Porque: o ponto onde a capacidade acaba costuma estar numa camada compartilhada, que ninguém dimensiona como produto.
17. **DEVERIA** projetar a arquitetura para que acrescentar recursos a um componente aumente a capacidade do serviço de modo aproximadamente linear, e separar componentes por ritmo de crescimento para escalar cada um de forma independente. Porque: capacidade previsível exige unidade replicável (ver [./11-escala-vertical-e-horizontal.md](./11-escala-vertical-e-horizontal.md)).
18. **DEVE** tratar o que escala mal (escrita num único dono, estado compartilhado, trava global) como **limite duro** com número e data estimada de esgotamento, e planejar a mudança estrutural com antecedência (particionar, mover estado). Porque: não se compra capacidade para um limite arquitetural; comprar só adia a data. Detalhes do banco: [../banco-de-dados/INDICE.md](../banco-de-dados/INDICE.md).

### Folga, redundância e margem

19. **DEVE** dimensionar para a **perda do maior domínio de falha** que a promessa de disponibilidade exige tolerar (uma instância, um nó, uma zona, uma região): a capacidade restante, depois da perda, precisa atender o pico previsto na utilização-alvo. Porque: a falha acontece no pior momento, e sem capacidade remanescente o failover derruba o que sobrou.
20. **DEVE** calcular a redundância com a fórmula e **não** com acréscimo percentual intuitivo. Com N+x unidades iguais atendendo carga L e todas as x podendo falhar, a capacidade de cada unidade é L ÷ (total − x) e a utilização máxima em regime normal é (total − x) ÷ total. Exemplo: 3 réplicas tolerando 2 perdas operam no máximo a 33%; 5 réplicas tolerando 2 perdas, a 60%. Porque: quanto mais unidades menores, mais barato é cada nível de redundância (5 réplicas custam cerca de 57% de 3 réplicas para o mesmo N+2).
21. **DEVE** considerar que réplicas de tamanhos diferentes pedem mais capacidade total: o dimensionamento é pelo maior domínio, e os menores precisam absorver sua parte da perda do maior. Porque: a heterogeneidade encarece a redundância.
22. **DEVE** distinguir tráfego **distribuído** (leituras, requisições sem estado, que se redistribuem entre as unidades sobreviventes e as sobrecarregam) de tráfego **replicado** (escritas aplicadas em todas as réplicas, que não aumentam a carga ao perder uma, mas geram **carga de recuperação** quando ela volta e precisa se ressincronizar). Porque: o pico de recuperação pode derrubar a réplica que acabou de voltar e as demais; limitar a taxa de ressincronização.
23. **DEVERIA** incluir no plano a capacidade para operações de rotina durante a perda de redundância (implantação gradual, manutenção, reinícios): nesses momentos o sistema já opera com N+x−1. Porque: sem isso, uma manutenção planejada somada a uma falha real vira indisponibilidade.
24. **DEVERIA** reservar uma margem explícita e nomeada para o desconhecido (regressão de uma biblioteca, custo de criptografia nova, erro de previsão), com tamanho decidido e revisto, em vez de embutir folgas escondidas em cada camada. Porque: folgas implícitas acumulam e geram superdimensionamento que ninguém consegue justificar nem retirar.
25. **DEVE** tratar a margem de segurança como **fator sobre o teto medido** e dimensioná-lo pela imprevisibilidade da carga (sazonalidade forte e picos de notícia pedem fator maior), equilibrando com o custo da capacidade ociosa. Porque: a folga certa varia por serviço; um percentual único para todos erra para cima ou para baixo.

### Previsão de demanda

26. **DEVE** prever com base em série histórica de métricas de negócio **e** de sistema correlacionadas (usuários, pedidos, bytes ↔ processador, memória, disco, rede), e comparar a previsão técnica com a previsão do negócio, investigando as divergências. Porque: sem histórico se está adivinhando; sem ligação com o negócio não se sabe o que causa o crescimento.
27. **DEVE** separar na previsão: (a) tendência orgânica, (b) sazonalidade (dia, semana, ano), (c) eventos inorgânicos conhecidos (lançamentos, campanhas, migração de clientes), (d) cenário de superação (sucesso acima do esperado). Planejar o caso base **e** pelo menos um cenário de estresse. Porque: extrapolação linear ignora picos e lançamentos, e a incerteza do lançamento é a maior de todas.
28. **DEVE** coletar do planejamento de produto, em cadência fixa, a lista de funcionalidades e campanhas que alteram a carga (por exemplo, recurso que consulta um shard a mais por requisição). Porque: mudanças de produto alteram a capacidade por unidade de demanda, e a série histórica não as antecipa.
29. **DEVE** tratar previsão como estimativa com erro: usar faixas (baixo, base, alto), registrar o erro das previsões passadas e usar o pior caso razoável para recursos de prazo longo. Porque: erros de 15x sobre a estimativa inicial de lançamentos já ocorreram, e recursos de prazo longo não corrigem a tempo.
30. **DEVERIA** definir o **gatilho de ação** como "dias até esgotar a capacidade" menos o prazo de provisionamento, com alerta quando a margem se reduzir a um valor definido, em vez de olhar só a utilização atual. Porque: a utilização atual é um retrato; o que importa é quando ela atinge o teto e se ainda há tempo de agir.

### Armazenamento e crescimento de dados

31. **DEVE** estimar o crescimento de dados com: registros por unidade de demanda × tamanho médio arredondado para cima × retenção × fator de réplicas × sobrecarga de índices e metadados ÷ ocupação-alvo, integrando o crescimento da demanda ao longo da retenção em vez de usar a taxa de hoje (não encher o disco além de uma fração segura, como 70% a 80%). Porque: o armazenamento cheio faz escritas, e às vezes leituras, falharem, e o crescimento de dados é acumulativo.
32. **DEVE** dimensionar armazenamento em **duas dimensões**: volume (bytes) e vazão ou operações por segundo. Muitas vezes é a segunda que limita e exige mais dispositivos do que o volume indicaria. Porque: um volume que cabe numa máquina pode exigir centenas de discos para suportar a taxa de operações.
33. **DEVE** incluir no plano o custo de operações de manutenção (reconstrução de índices, compactação, migração de esquema, restauração de cópia de segurança, adição de nó com rebalanceamento) em tempo e em carga. Porque: reorganizar dados em volumes grandes leva dias e consome a capacidade que se queria acrescentar.
34. **DEVERIA** definir política de retenção, arquivamento e remoção como ferramenta de capacidade (ver [../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/)), antes de comprar armazenamento. Porque: dado que não precisa existir é a capacidade mais barata.

### Limites e cotas externas

35. **DEVE** inventariar os limites **não controlados pelo time** que a carga prevista pode atingir: cotas e limites de taxa da plataforma ou de provedores, número de instâncias, endereços, conexões, volume por recurso, licenças, limites de dependências de terceiros, limites por região. Registrar para cada um: valor atual, uso atual, se é ajustável, prazo para ajuste. Porque: o limite externo costuma ser descoberto no pico, quando o autoscaling bate numa cota.
36. **DEVE** monitorar o uso de cada limite contra o valor e alertar antes de atingir (por exemplo, a 70% a 80%), inclusive os limites **fixos**, e ter processo definido para responder ao alerta. Porque: alerta sem processo de resposta não evita nada, e limite fixo só se contorna por arquitetura.
37. **DEVE** manter **folga entre a cota e o uso máximo** para absorver o failover (por exemplo, margem de cerca de 15% sobre o pico e a conta de recursos duplicados durante a troca de implantação ou recursos inacessíveis que continuam contando). Porque: na falha de uma zona a carga migra para outra, e a cota dela precisa comportar a soma.
38. **DEVE** verificar que as cotas existem em **todos os locais** onde o sistema pode rodar (zona, região, conta), inclusive os de recuperação de desastre, e comparar divergências entre eles. Porque: o plano de contingência que depende de cota inexistente na região de destino não funciona.
39. **DEVE** tratar o pedido de aumento de cota como item de prazo longo no calendário, sem supor aprovação imediata ou automática. Porque: o aumento pode demorar ou ser parcialmente negado, e é preciso ter plano alternativo.
40. **DEVERIA** reservar antecipadamente a capacidade de recursos escassos ou críticos (reserva de instâncias, contrato de banda, hardware especial) para o failover e para datas de pico. Porque: no momento da crise o tipo e a quantidade desejados podem não estar disponíveis.
41. **DEVE** registrar a capacidade e as cotas das **dependências** (serviços internos, terceiros, bancos compartilhados) e pedir a elas capacidade para a carga que o sistema vai gerar; capacidade e quotas por inquilino em [../multi-tenancy/](../multi-tenancy/). Porque: o sistema só entrega a capacidade da dependência mais fraca na cadeia.

### Prazos, revisão e governança

42. **DEVE** registrar o **prazo de provisionamento** de cada recurso (compra, instalação, cota, contrato, rede, carga de dados, aquecimento) e iniciar a ação com folga sobre ele. Recursos de rede e de local físico têm prazos longos. Porque: a capacidade que chega depois da demanda é inútil.
43. **DEVE** revisar o plano em **cadência fixa** (mensal ou trimestral, e a cada lançamento relevante), comparando previsto × observado para carga, capacidade por unidade, utilização e crescimento de dados, e corrigindo o modelo. Porque: o modelo envelhece com a carga e o software; sem revisão, o plano vira ficção.
44. **DEVE** tornar capacidade **requisito de lançamento**: nenhum lançamento relevante sem estimativa de carga, de fan-out e de crescimento, e sem verificar a capacidade das dependências. Porque: a capacidade deve viabilizar o negócio, e a descoberta no momento do lançamento custa mais.
45. **DEVERIA** guardar o estado de capacidade (alocações, cotas, parâmetros do modelo) como configuração versionada, com revisão por pares e implantação gradual. Porque: dá rastreabilidade e reversão a mudanças que afetam a produção.
46. **DEVERIA**, quando a organização tiver muitos serviços, declarar a necessidade como **intenção** (por exemplo, "atender a demanda de cada região com N+2") e gerar a alocação por ferramenta, em vez de números concretos por serviço; manter prioridade explícita para quando a oferta não cobrir tudo. Porque: a intenção sobrevive a mudanças de oferta e de demanda; o número fixo precisa ser refeito à mão.
47. **DEVERIA** agrupar serviços pequenos em reserva compartilhada dimensionada de forma aproximada e conservadora, e planejar em detalhe só os grandes. Porque: reduz o esforço e a fragmentação, ao custo de menor isolamento.

### Estimativas de ordem de grandeza

48. **DEVE** fazer estimativa rápida no início do projeto, antes de escolher a arquitetura: requisitos como nível de serviço e taxas; tamanho de registro arredondado para cima; volume diário em notação científica; verificação de cada limite (operações de disco, memória, rede); identificação de pontos únicos de falha. Porque: mostra cedo se um desenho cabe numa máquina ou exige particionamento, quando mudar ainda é barato.
49. **DEVE** escrever as premissas, rotular unidades, arredondar de forma agressiva (potências de 10 e de 2) e conhecer as ordens de grandeza de operações básicas (memória em nanossegundos, rede interna em centenas de microssegundos, disco em milissegundos, rede entre continentes em centenas de milissegundos). Porque: a estimativa vale pelo raciocínio e pela ordem de grandeza, não pela precisão.
50. **DEVE** tratar a estimativa inicial como hipótese a substituir por medição assim que existir protótipo ou carga real. Porque: as primeiras estimativas erram por fatores, e o risco é só agir sobre elas.
51. **EVITAR** converter a estimativa de ordem de grandeza em compromisso de compra ou de contrato. Porque: ela tem margem de erro de ordem de grandeza.

### Preparar um evento de pico com data marcada

52. **DEVE** levantar as perguntas do evento: há anúncio, campanha, comunicado ou transmissão ligados a ele; qual o tráfego e a taxa de crescimento esperados; a carga é permanente ou transitória; qual a mistura de operações (muitas vezes diferente do regime normal); quais regiões; quais dependências e parceiros serão afetados. Porque: a carga de lançamento tem perfil diferente do regime e invalida resultados de teste do regime normal.
53. **DEVE** dimensionar para o **cenário alto** do evento, não para o caso base, e prever o erro grande de previsão (picos de ordem de grandeza acima da estimativa inicial já ocorreram). Porque: o pior erro de previsão está em eventos novos, e a falha é pública.
54. **DEVE** testar a carga do evento antes dele, com a mistura de operações do evento, inclusive **o comportamento em sobrecarga** e a perda de uma zona durante o pico. Porque: degradação perto do limite é não linear e dificilmente prevista por cálculo.
55. **DEVE** liberar de forma gradual sempre que possível: por região, por coorte de usuários (de 1% a 10% no início), por conta, por convite, com chaves de funcionalidade que permitam reduzir ou desligar. Porque: a liberação gradual expõe o efeito na carga antes do total e dá a oportunidade de reagir.
56. **DEVE** definir e ensaiar os mecanismos de proteção que o evento exige: limitação de taxa, retentativa com recuo exponencial e aleatoriedade (jitter), prazos máximos de requisição, rejeição antecipada, degradação de funcionalidades não críticas, sala de espera (técnicas em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/)). Porque: mesmo com plano, o pico pode passar do previsto, e a proteção converte colapso em degradação.
57. **DEVE** pedir com antecedência tudo de prazo longo (capacidade, cotas, reservas, contratos de parceiros, banda) e **congelar mudanças** de risco perto da data. Porque: não há como obter recursos de prazo longo na véspera, e mudanças novas somam risco desconhecido.
58. **DEVERIA** preparar para o evento: aquecer caches e conexões, pré-escalar a capacidade (sem depender só de reação), ter equipe e canal de acompanhamento, painel de capacidade com os limiares, critérios de reversão definidos e fase de reflexão posterior com comparação previsto × observado. Porque: aquecimento e pré-escala evitam a janela em que a reação automática ainda não chegou.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O sistema é novo e não há dados | Estimativa de ordem de grandeza com premissas escritas, razão pico/média pelo menos 2x e fator de incerteza; validar com protótipo | Se há histórico, parta da série histórica e use a estimativa só para checar |
| Há histórico de demanda de pelo menos um ciclo sazonal | Previsão com tendência + sazonalidade + eventos conhecidos, em faixa (baixo/base/alto) | Se o histórico é curto, planejar com margem maior, revisar mensalmente e tratar a previsão como hipótese |
| Precisa saber a capacidade de uma unidade | Teste de carga crescente até violar latência/erro, registrar o recurso limitante, usar fração como capacidade utilizável | Se o teste sintético não reproduz a produção, desviar carga real em escada por um subconjunto |
| Serviço sem estado e carga controlável por roteamento | Medição empírica com tráfego real desviado em degraus, com parada automática | Serviços globais (lote, filas, armazenamento) exigem testes dedicados: o desvio de tráfego não os alcança |
| Disponibilidade exigida tolera perda de uma zona | Capacidade restante após perder a maior zona ≥ pico na utilização-alvo; dividir em mais zonas diminui o custo | Se só se tolera perda de instância, N+1 ou N+2 por camada basta |
| Poucas réplicas grandes | Verificar o custo da redundância com a fórmula; considerar mais réplicas menores | Se réplicas são heterogêneas, dimensionar pelo maior e conferir as menores |
| Há dependência crítica (banco, serviço compartilhado) | Declarar a taxa por unidade de demanda, pedir capacidade ao dono e incluir no modelo | Se a dependência é terceiro com limite fixo, projetar a arquitetura para o limite (cache, fila, lote) |
| Limite externo é ajustável | Pedir aumento com antecedência maior que o prazo e com folga para failover | Se é fixo, projetar para ele e monitorar: não há como "comprar" mais |
| Gargalo é arquitetural (escrita num dono, estado compartilhado) | Planejar a mudança estrutural com data e gatilho | Se há tempo e orçamento, adiar com a escala vertical e medir o esgotamento |
| Há lançamento ou evento com data marcada | Dimensionar para o cenário alto, testar o perfil do evento, liberar de forma gradual, pré-escalar e ensaiar proteções | Se a data não pode mudar e a capacidade não chega, reduzir o escopo (funcionalidades, regiões, convites) |
| Crescimento de dados domina | Plano de retenção, arquivamento, particionamento e prazo para expansão; tratar volume e vazão | Se o volume cabe e a vazão não, dimensionar pela vazão |
| A carga varia muito e o prazo de provisionamento é curto | Autoscaling dentro de teto e com cotas verificadas, mais base reservada para o piso | Se o prazo é longo, planejar a base com antecedência e usar a elasticidade só para o excesso |
| Muitos serviços com requisitos parecidos | Declarar intenção (redundância por região) e gerar alocação por ferramenta, com prioridades | Poucos serviços: planilha versionada e revisão periódica bastam |

> Nota (posição minoritária): parte da literatura de operações enfatiza que o modelo analítico e a simulação bastam para planejar. A posição dominante em serviços grandes e em evolução rápida é que o modelo não acompanha o software e a carga e que a capacidade deve ser **medida** regularmente, de preferência com carga real; o modelo serve para prever e para a estimativa inicial. Esta nota adota a combinação: modelo para estimar e prever, medição para calibrar e verificar.

> Nota (posição minoritária): há quem defenda N+1 como regra única de redundância e quem exija N+2 por região. A escolha depende da promessa de disponibilidade e do custo; N+2 permite manutenção planejada de uma região sem abrir mão de tolerar uma falha não planejada. A regra é dimensionar pela falha que o objetivo de disponibilidade exige tolerar, e não por um número fixo.

> Nota (posição minoritária): a razão pico/média de 2x é um piso de referência para estimativa rápida, não uma constante. Trate-a como premissa a trocar por medição.

## Checklist

**Ao planejar**

- [ ] Meta de negócio com número e prazo registrada, convertida em demanda e depois em carga com cada premissa e unidade escritas.
- [ ] Taxa de pico (não média) estimada, com razão pico/média justificada por dados ou rotulada como premissa.
- [ ] Fan-out por componente calculado, com o efeito de cache e de retentativas.
- [ ] Carga que não vem de usuário (clientes automáticos, lote, replicação, manutenção) incluída.
- [ ] Capacidade de uma unidade **medida**, com recurso limitante identificado e utilização-alvo definida.
- [ ] Modelo por componente × classe de recurso × região × ponto no tempo, sem classe esquecida (processador, memória, disco, vazão, rede, conexões).
- [ ] Dependências compartilhadas com capacidade e taxa por unidade de demanda declaradas pelo dono.
- [ ] Redundância calculada pela fórmula para o maior domínio de falha tolerado, inclusive capacidade da zona remanescente.
- [ ] Margem de segurança e reserva para o desconhecido com valor explícito.
- [ ] Previsão em faixa (baixo, base, alto) com sazonalidade e eventos inorgânicos.
- [ ] Crescimento de dados estimado (registros × tamanho × retenção × réplicas × índices ÷ ocupação-alvo), em volume e em vazão.
- [ ] Inventário de cotas, licenças e limites externos com valor, uso, ajustabilidade e prazo, em todas as regiões e contas.
- [ ] Prazo de provisionamento de cada recurso registrado e calendário de ações construído a partir dele.
- [ ] Gatilho de ação definido como "dias até esgotar menos prazo de provisionamento".
- [ ] Cadência de revisão do plano definida e dono nomeado.

**Ao revisar**

- [ ] Previsto × observado comparado para carga de pico, capacidade por unidade, utilização, crescimento de dados e razão pico/média; modelo corrigido onde divergiu.
- [ ] Capacidade por unidade remedida após mudança relevante de código, configuração ou perfil.
- [ ] O recurso limitante continua o mesmo? Se mudou, o modelo foi atualizado.
- [ ] Alertas de cota e de capacidade têm responsável e processo de resposta; foram testados.
- [ ] A perda da maior zona foi testada ou calculada contra a carga de pico atual (não a de quando o plano foi feito).
- [ ] Lançamentos e eventos dos próximos meses estão no plano, com cenário alto e data de pedido de recursos.
- [ ] Limites fixos e gargalos arquiteturais têm data estimada de esgotamento e plano de mudança.
- [ ] Recursos ociosos e folgas escondidas identificados e justificados (custo: [../custo-e-eficiencia/](../custo-e-eficiencia/)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Plano usa carga média, e o incidente acontece no pico | Dimensionar pelo pico com razão pico/média medida; incluir sazonalidade e eventos |
| Capacidade da unidade vem de ficha técnica ou de suposição | Medir por carga crescente no ambiente representativo e registrar o recurso limitante |
| Dimensiona-se para 100% de utilização na saturação | Definir utilização-alvo como fração do ponto de saturação; considerar a não linearidade da latência |
| "Duas máquinas de 2 núcleos = quatro vezes uma de 1 núcleo" sem medir | Extrapolar só entre unidades idênticas; medir cada tamanho |
| Carga de dependências ignorada: a camada de dados recebe mais do que o modelo previa | Calcular fan-out e a demanda por dependência; envolver o dono da dependência no plano |
| Redundância dada por "mais 20%" | Calcular pela perda do maior domínio de falha; verificar a utilização máxima resultante |
| Failover derruba a zona que sobrou | Dimensionar a zona remanescente para a carga total; testar a perda de zona em pico |
| Autoscaling esbarra em cota ou limite da plataforma | Inventariar cotas, monitorar o uso, pedir aumento com antecedência e manter folga para failover |
| Aumento de cota pedido na véspera do evento | Pedido no calendário, com prazo de resposta e plano alternativo para negativa parcial |
| Cota ajustada em uma região e esquecida na região de recuperação | Comparar cotas entre todos os locais e automatizar a verificação |
| Alertas de cota existem, mas ninguém sabe o que fazer ao receber | Processo de resposta com responsável, passos e prazo |
| Disco enche porque só o volume foi planejado | Incluir réplicas, índices, retenção, ocupação-alvo e a vazão de operações |
| Recurso limitante mudou após otimização, e o plano continua no antigo | Recalcular o gargalo por componente após cada mudança relevante |
| Previsão linear em serviço sazonal; o pico de fim de ano surpreende | Modelar tendência + sazonalidade + eventos; cenário alto |
| Lançamento sem estimativa de carga, e o tráfego passa de 10x a estimativa | Requisito de lançamento: carga, fan-out, cenário alto, liberação gradual, proteção de sobrecarga |
| Clientes automáticos sincronizam todos na mesma hora | Aleatoriedade (jitter) nos intervalos e nas retentativas; limitar a taxa |
| Teste de carga feito só com a mistura do regime normal | Usar a mistura de operações do evento e incluir sobrecarga e falha de zona |
| Plano feito uma vez e nunca revisto | Cadência de revisão com previsto × observado; dono nomeado |
| Folgas escondidas em toda camada, ninguém sabe o total | Margem para o desconhecido única e explícita; revisar o tamanho |
| Compra baseada em estimativa de ordem de grandeza | Medir com protótipo ou carga real antes de comprometer prazo longo ou contrato |
| Gargalo arquitetural (escrita num dono) tratado com mais hardware | Datar o esgotamento e planejar a mudança estrutural (ver [./26-antipadroes-e-limites-de-escalabilidade.md](./26-antipadroes-e-limites-de-escalabilidade.md)) |

## Exemplo agnóstico

Cenário: serviço com 2 milhões de usuários ativos por dia, 10 ações por usuário por dia, previsão de dobrar em 12 meses e uma campanha que soma 50% sobre o pico no lançamento. Três zonas; o serviço deve sobreviver à perda de uma zona.

```
# 1. Demanda → carga de pico
acoes_dia        = 2_000_000 * 10                      # 2e7
taxa_media       = acoes_dia / 86_400                  # ~231 acoes/s
razao_pico_media = 4                                   # medida no historico; piso de 2 se nao houver dados
pico_hoje        = taxa_media * razao_pico_media       # ~925 acoes/s
pico_12m         = pico_hoje * 2                       # crescimento organico previsto: x2
pico_plano       = pico_12m * 1.5                      # campanha: +50% (inorganico)  -> ~2.800 acoes/s

# 2. Fan-out por camada (premissas a validar)
camada_borda     = pico_plano * 1                      # ~2.800 req/s
servico_B        = pico_plano * 3                      # 3 chamadas por acao  -> ~8.400 req/s
dados_leitura    = pico_plano * 1 * (1 - 0.80)         # 1 leitura por acao, 80% absorvido pelo cache -> ~560 leituras/s
dados_leitura_cache_frio = pico_plano * 1              # cache vazio ou purgado -> ~2.800 leituras/s, 5x o regime
# decisao: dimensionar a camada de dados para 2.800 leituras/s, ou limitar a concorrencia nela ao que aguenta
#          e aquecer o cache antes de receber trafego, aceitando recusas no intervalo; registrar qual das duas
dados_escrita    = pico_plano * 0.2                    # 20% das acoes persistem -> ~560 escritas/s

# 3. Capacidade de uma unidade da borda (medida)
saturacao_medida = 580                                 # req/s ate violar a latencia-alvo; recurso limitante: processador
utilizacao_alvo  = 0.60
cap_unidade      = saturacao_medida * utilizacao_alvo  # ~350 req/s

# 4. Unidades e redundancia por zona
unidades_necessarias = ceil(camada_borda / cap_unidade)        # 8
zonas = 3
# perdendo 1 zona, as 2 restantes precisam atender tudo:
por_zona = ceil(unidades_necessarias / (zonas - 1))            # 4
total    = por_zona * zonas                                    # 12
utilizacao_normal = unidades_necessarias / total               # ~67% da capacidade utilizavel
# acrescentar: +1 unidade por zona para implantacao gradual durante a perda? decidir e registrar

# 5. Armazenamento
registros_dia  = acoes_dia * 0.2                       # 4e6, hoje
bytes_dia      = registros_dia * 2_000                 # 8 GB/dia hoje (tamanho arredondado para cima)
fator_medio    = (2 - 1) / ln(2)                       # ~1,44: media do ano com a demanda dobrando em 12 meses
retencao_dias  = 365
replicas       = 3
sobrecarga_idx = 1.5
ocupacao_alvo  = 0.70
base           = bytes_dia * retencao_dias * replicas * sobrecarga_idx / ocupacao_alvo  # ~19 TB com a taxa de hoje
em_12_meses    = base * fator_medio                    # ~27 TB gravados ao longo do primeiro ano
em_24_meses    = base * 2                              # ~38 TB se a demanda estabilizar no dobro; mais, se seguir crescendo
# verificar tambem vazao: 560 escritas/s * replicas contra a capacidade de operacoes por segundo do armazenamento

# 6. Limites externos e calendario
para cada limite em inventario:
    uso_projetado = projetar(limite, pico_plano, folga_failover = 1.15)
    se uso_projetado > valor_atual:
        data_limite_para_pedir = data_necessidade - prazo_provisionamento(limite) - margem
        registrar_pedido(limite, valor_necessario, data_limite_para_pedir)

# 7. Gatilho de revisao
dias_ate_esgotar = (capacidade_utilizavel - carga_atual) / crescimento_diario
alertar se dias_ate_esgotar < prazo_provisionamento + margem

# 8. Revisao mensal
comparar(previsto, observado) para: pico, razao_pico_media, saturacao_medida, crescimento_dados
se desvio > limiar: corrigir premissas e refazer os passos 1 a 6
```

## Referências

**Livros**

- John Allspaw, *The Art of Capacity Planning*, capítulos sobre metas e processo, medição, previsão de tendências e implantação — (não aberto: citado por conhecimento consolidado; a regra de ceiling × fator de segurança, a medição ligada ao negócio e a capacidade como requisito de lançamento estão confirmadas pela entrevista do autor em https://highscalability.com/how-to-succeed-at-capacity-planning-without-really-trying-an/) — embasa: processo rotineiro, teto por componente, folga como fator sobre o teto, previsão a partir de histórico.
- Betsy Beyer et al. (orgs.), *Site Reliability Engineering*, capítulo "Software Engineering in SRE" (planejamento de capacidade por intenção) — https://sre.google/sre-book/software-engineering-in-sre/ — embasa: planejamento por intenção, demanda por dependências, métricas de desempenho, prioridade, N+2 por região e a fragilidade do planejamento manual.
- Betsy Beyer et al. (orgs.), *Site Reliability Engineering*, capítulo "Reliable Product Launches at Scale" — https://sre.google/sre-book/reliable-product-launches/ — embasa: planejamento de capacidade para lançamentos, erros de previsão de até 15x, fan-out e carga de clientes automáticos, liberação gradual, cotas e dependências, sobrecarga.
- Betsy Beyer et al. (orgs.), *The Site Reliability Engineering Workbook*, capítulo 12 "Introducing Non-Abstract Large System Design" — https://sre.google/workbook/non-abstract-design/ — embasa: estimativa de ordem de grandeza passo a passo, verificação de cada limite de recurso, partição por chave e dimensionamento com réplicas.
- Alex Xu, *System Design Interview: An Insider's Guide*, capítulo "Back-of-the-envelope Estimation" — https://bytebytego.com/courses/system-design-interview/back-of-the-envelope-estimation — embasa: potências de dois, ordens de grandeza de latência, estimativa de taxa de pico (2x a média) e de armazenamento, dicas de arredondamento e de registro de premissas.

**Artigos/papers**

- Luis Quesada Torres e Doug Colish, "SRE Best Practices for Capacity Management", *;login:* vol. 45 n. 4 (inverno de 2020) — https://static.googleusercontent.com/media/sre.google/en//static/pdf/login_winter20_10_torres.pdf — embasa: provisionamento × planejamento, utilização-alvo, N+x e custo da redundância (3 × 5 réplicas), tráfego replicado × distribuído, fórmula de valores de capacidade, extrapolação só entre unidades idênticas, reserva para o desconhecido, métricas de monitoramento e reserva compartilhada.
- Kaushik Veeraraghavan et al., "Kraken: Leveraging Live Traffic Tests to Identify and Resolve Resource Utilization Bottlenecks in Large Scale Web Services", OSDI 2016 — https://files.usenix.org/s3fs-public/cdn/osdi16-veeraraghavan.pdf (resumo: https://www.usenix.org/conference/osdi16/technical-sessions/presentation/veeraraghavan) — embasa: medição da capacidade com tráfego real desviado em escada, métricas de saúde para parar o teste, diferença entre capacidade empírica e teórica, metas de 90% a 93% da capacidade teórica, limites do modelo analítico em sistemas em evolução, premissas (serviço sem estado, carga controlável por roteamento).

**Blogs**

- Entrevista com John Allspaw, "How to Succeed at Capacity Planning Without Really Trying", High Scalability — https://highscalability.com/how-to-succeed-at-capacity-planning-without-really-trying-an/ — embasa: capacidade como processo rotineiro e requisito de lançamento, medição ligada ao negócio, teto testado em produção, folga como fator de segurança, uso de chaves de funcionalidade para emergências.

**Sites/guias de referência**

- AWS Well-Architected Framework, Reliability Pillar, REL01-BP01 "Aware of service quotas and constraints" — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_manage_service_limits_aware_quotas_and_constraints.html — embasa: cotas × restrições de recurso, antipadrões (supor que não há limite, supor aumento automático, ignorar o prazo do pedido), teste no pico, revisão de cotas antes de produção.
- AWS Well-Architected Framework, Reliability Pillar, REL01-BP04 "Monitor and manage quotas" — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_manage_service_limits_monitor_manage_limits.html — embasa: monitorar uso de cota inclusive de limites fixos, ter processo de resposta ao alerta, comparar cotas entre regiões, prazo do aumento de cota.
- AWS Well-Architected Framework, Reliability Pillar, REL01-BP06 "Ensure that a sufficient gap exists between the current quotas and the maximum usage to accommodate failover" — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_manage_service_limits_suff_buffer_limits.html — embasa: folga entre cota e uso máximo para failover (exemplo de 15%), recursos inacessíveis que continuam contando na cota, reserva antecipada de capacidade.
