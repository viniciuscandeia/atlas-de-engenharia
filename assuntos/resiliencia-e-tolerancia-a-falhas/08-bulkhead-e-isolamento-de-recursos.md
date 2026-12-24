---
assunto: resiliencia-e-tolerancia-a-falhas
topico: bulkhead-e-isolamento-de-recursos
resumo: Compartimentar recursos (pools, limites de concorrência, filas, processos, instâncias) para que a lentidão ou a saturação de uma parte não consuma a capacidade das outras.
quando_ler: ao projetar chamadas a várias dependências, ao separar tráfego crítico de tráfego de menor prioridade, ou ao dimensionar limites de concorrência e filas de um serviço
relacionados: [resiliencia-e-tolerancia-a-falhas/02-modos-de-falha-em-sistemas-distribuidos, resiliencia-e-tolerancia-a-falhas/03-falhas-em-cascata-sobrecarga-e-metaestabilidade, resiliencia-e-tolerancia-a-falhas/04-timeouts-e-propagacao-de-prazos, resiliencia-e-tolerancia-a-falhas/07-circuit-breaker, resiliencia-e-tolerancia-a-falhas/09-arquitetura-celular-e-reducao-do-raio-de-impacto, resiliencia-e-tolerancia-a-falhas/12-load-shedding, resiliencia-e-tolerancia-a-falhas/13-degradacao-graciosa-e-fallbacks, resiliencia-e-tolerancia-a-falhas/15-redundancia-e-dominios-de-falha, resiliencia-e-tolerancia-a-falhas/21-analise-de-modos-de-falha-e-composicao-de-padroes]
---
# Bulkhead e isolamento de recursos

## Conceitos

**Bulkhead (antepara)** é a partição de um recurso finito em compartimentos independentes, de modo que o esgotamento de um compartimento não afete os demais. A metáfora vem do casco de navio: uma brecha alaga apenas a seção atingida. O padrão não evita a falha da dependência; limita **quanto do sistema a falha pode consumir**.

**Mecanismo de dano que o padrão combate.** Toda chamada síncrona segura recursos enquanto espera: uma thread, uma conexão, um slot de requisição em andamento, memória de buffer, um descritor de arquivo. Quando uma dependência fica lenta (não morta), cada chamada segura seus recursos por muito mais tempo. Pela Lei de Little, a concorrência necessária é `concorrência = taxa de chegada × tempo de permanência`. Se o tempo de permanência sobe 10x e a taxa continua, a concorrência exigida sobe 10x até bater no teto do recurso compartilhado. A partir daí, chamadas para dependências **saudáveis** também ficam sem recurso e o serviço inteiro para. Lentidão é pior que erro rápido: erro libera o recurso imediatamente, lentidão o retém.

**Recursos compartilhados que transformam uma dependência lenta em parada geral** (inventário a revisar em todo serviço):

- pool de threads ou de workers de requisição único para todos os tipos de trabalho;
- pool de conexões de saída (para outro serviço ou para armazenamento) compartilhado entre dependências;
- limite global de requisições em voo do processo ou do balanceador;
- fila de entrada única, sem separação por classe;
- memória (buffers, caches de resposta pendente) sem teto por consumidor;
- CPU e I/O de uma mesma máquina ou contêiner dividido entre cargas de naturezas diferentes;
- descritores de arquivo e portas efêmeras;
- cotas de uma dependência externa consumidas por um único chamador;
- fila de mensagens ou consumidor único atendendo cargas de prioridades distintas.

**Níveis de isolamento** (do mais barato e menos forte ao mais caro e mais forte):

| Nível | O que separa | Falha que contém | Custo |
|---|---|---|---|
| Limite de concorrência (semáforo) | Número de chamadas simultâneas a uma dependência, no mesmo pool de execução | Esgotamento do pool compartilhado por uma dependência | Quase nulo; não permite abandonar a chamada |
| Pool dedicado (threads, conexões, workers) | Execução e fila por dependência ou classe | Lentidão, travamento de código cliente | Troca de contexto, enfileiramento, mais threads ociosas |
| Processo | Memória, descritores, falhas fatais do runtime | Vazamento de memória, crash, loop infinito de uma classe de carga | Memória por processo, comunicação entre processos |
| Instância / contêiner / máquina | CPU, memória, rede reservados | Competição por CPU e memória entre cargas | Capacidade ociosa por instância, mais itens a operar |
| Implantação (fleet, cluster ou célula separados) | Tudo, inclusive versão de software e configuração | Defeito de release, configuração ruim, requisição venenosa | Maior: duplicação de capacidade e de operação |

**Bulkhead de consumidor × bulkhead de serviço.** No lado do **chamador**, particiona-se o que é usado para chamar (pool por dependência). No lado do **chamado**, particiona-se quem atende (instâncias ou filas dedicadas por cliente ou por classe de tráfego), de forma que um cliente abusivo derrube só a sua parcela.

**Semáforo × pool dedicado.**

- *Semáforo de concorrência*: contador de permissões; a chamada executa na thread do chamador. Limita a concorrência e rejeita o excesso, mas **não permite desistir** de uma chamada lenta: o chamador fica bloqueado até o timeout do cliente de rede. Overhead desprezível.
- *Pool dedicado com fila limitada*: a chamada executa em threads próprias; o chamador pode abandonar a espera ao estourar o prazo e liberar a sua thread. Protege contra código cliente que trava ou ignora interrupção, ao custo de enfileiramento e troca de contexto (medido em poucos milissegundos nos percentis altos em um caso publicado).

**Fila limitada.** Uma fila entre produtor e consumidor absorve rajadas, mas fila ilimitada converte sobrecarga em latência crescente e memória crescente. Fila só é compartimento se tiver tamanho máximo e política de rejeição.

**Custo central.** Isolar é **reservar capacidade**; capacidade reservada e não usada é desperdício. O trade-off fundamental é isolamento × utilização. Quanto mais compartimentos e menores forem, maior a ociosidade média e menor a capacidade de absorver pico em um deles (efeito de perda de multiplexação estatística).

**Escopo deste tópico.** Aqui trata-se do isolamento de recursos para conter falha e saturação. Fora do escopo, com link: isolamento entre tenants e vizinho barulhento em [multi-tenancy](../multi-tenancy/); dimensionamento detalhado de pools de threads e modelos de concorrência em [concorrencia-e-estado](../concorrencia-e-estado/); pool de conexões de banco em [banco-de-dados](../banco-de-dados/INDICE.md); células e shuffle sharding em [09-arquitetura-celular](./09-arquitetura-celular-e-reducao-do-raio-de-impacto.md).

## Regras

1. **DEVE** inventariar os recursos compartilhados por mais de uma dependência ou classe de tráfego e decidir, para cada um, se será particionado. Porque: o bulkhead só protege o que foi explicitamente separado; o recurso esquecido é o ponto de falha comum.
2. **DEVE** impor um limite máximo de concorrência por dependência de saída (chamadas em voo), com rejeição imediata ou espera curtíssima e limitada ao exceder. Porque: sem teto, uma dependência lenta absorve toda a concorrência do processo (Lei de Little).
3. **DEVE** combinar bulkhead com timeout. O limite de concorrência só libera recurso se a chamada terminar; timeout garante o término. Ver [04-timeouts](./04-timeouts-e-propagacao-de-prazos.md). Porque: bulkhead sem timeout apenas limita quantas chamadas penduradas existem, não por quanto tempo.
4. **DEVE** definir o comportamento ao rejeitar (erro rápido, fallback, degradação) antes de ativar o limite. Ver [13-degradacao-graciosa](./13-degradacao-graciosa-e-fallbacks.md). Porque: rejeitar sem plano converte a lentidão de uma dependência em erro para o usuário sem ganho.
5. **DEVE** limitar todas as filas por tamanho e, quando possível, por idade máxima do item, com política explícita de descarte. Porque: fila ilimitada esconde a sobrecarga como latência e acaba em exaustão de memória.
6. **DEVE** emitir métricas por compartimento: uso corrente, pico, rejeições, tempo de espera na fila, tempo de execução, timeouts. Porque: sem isso o dimensionamento é adivinhação e uma configuração errada fica invisível.
7. **DEVE** separar tráfego crítico (fluxos que sustentam a razão de existir do serviço) de tráfego não crítico (relatórios, sincronizações em lote, prefetch, integrações opcionais) em compartimentos distintos com capacidade reservada para o crítico. Porque: carga de menor prioridade é a causa mais comum de saturação sobre fluxos que não podem parar.
8. **DEVE** dimensionar cada compartimento a partir de medição (taxa esperada × latência típica, mais margem) e validar sob teste de carga com a dependência degradada. Porque: valor chutado ou copiado de padrão de biblioteca costuma estar errado em ambas as direções.
9. **DEVERIA** usar pool dedicado quando a chamada puder travar sem respeitar cancelamento (biblioteca cliente não confiável, chamada bloqueante sem timeout garantido) e semáforo quando a chamada for não bloqueante, de latência muito baixa ou já executar em modelo assíncrono com timeout confiável. Porque: pool compra capacidade de abandonar a chamada ao preço de overhead; semáforo não tem custo, mas deixa o chamador preso.
10. **DEVERIA** subir o nível de isolamento (processo, instância, implantação) apenas para cargas com perfil de falha realmente diferente (vazamento de memória, uso intenso de CPU, código de terceiros, criticidade muito distinta). Porque: cada nível acima multiplica custo e operação.
11. **DEVERIA** garantir que o compartimento crítico tenha caminho de rejeição próprio e não compartilhe a fila, o pool nem o limite com o não crítico, mesmo a montante (balanceador, fila de entrada). Porque: um bulkhead interno atrás de uma fila de entrada comum não impede que a fila comum encha.
12. **DEVERIA** permitir que carga não crítica use capacidade ociosa do crítico apenas se puder ser retomada imediatamente (preempção ou limite de empréstimo). Porque: reservas inteiramente rígidas desperdiçam; empréstimos sem devolução reintroduzem o compartilhamento.
13. **DEVERIA** alinhar fronteiras de partição às fronteiras de negócio e de contexto delimitado. Porque: partições que cortam um fluxo de negócio criam dependências cruzadas que anulam o isolamento.
14. **DEVERIA** usar controles da plataforma (limites de CPU e memória por contêiner, cotas por cliente no gateway, limites de concorrência por função) em vez de reimplementá-los na aplicação. Porque: o enforcement fora do processo funciona mesmo quando o processo está travado.
15. **EVITAR** compartimentos tão pequenos que o pico normal os sature. Porque: rejeição em carga normal é indisponibilidade autoinfligida.
16. **EVITAR** isolar por pool e depois compartilhar a dependência final (mesmo banco, mesma fila, mesma cota externa) sem limite a jusante. Porque: o gargalo apenas muda de lugar; o isolamento precisa chegar ao recurso escasso real.
17. **EVITAR** retentativas que atravessam compartimentos ou que consomem permissões do mesmo compartimento sem orçamento. Ver [05-retentativas](./05-retentativas-backoff-e-jitter.md). Porque: retry multiplica a demanda sobre o compartimento já saturado.
18. **EVITAR** aumentar o tamanho do pool ou da fila como reação a rejeições sem investigar a causa. Porque: o aumento só expõe mais recurso à dependência lenta e adia o colapso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço chama 2 ou mais dependências com perfis de latência ou confiabilidade diferentes | Compartimento (limite de concorrência no mínimo) por dependência | Um único limite global é aceitável se há só uma dependência |
| Chamada é bloqueante e o cliente pode ignorar cancelamento | Pool dedicado com fila curta e timeout | Semáforo de concorrência |
| Chamada é de latência sub-milissegundo ou muito frequente (acesso a memória local ou cache próximo) | Semáforo; pool seria overhead dominante | Pool dedicado |
| Modelo de execução é assíncrono, não bloqueante | Limite de chamadas em voo (semáforo lógico) com timeout confiável | Pool dedicado se houver trechos bloqueantes |
| Excesso deve ser tratado com espera | Fila limitada pequena, com idade máxima | Rejeição imediata (preferida em caminho síncrono interativo) |
| Cargas críticas e não críticas compartilham o serviço | Compartimentos separados com reserva para o crítico, a começar na entrada | Instâncias ou implantações separadas se a classe não crítica é pesada ou instável |
| Carga não crítica é por natureza em lote, tolera atraso | Fila própria com consumidores limitados, de baixa prioridade | Rate limit + janela de execução |
| Um tipo de requisição pode derrubar o processo (memória, travamento) | Isolar por processo ou instância | Pool dedicado basta se a falha é só de latência |
| Defeito de release ou configuração é o risco dominante | Isolamento por implantação (grupos com rollout escalonado), ver [09-arquitetura-celular](./09-arquitetura-celular-e-reducao-do-raio-de-impacto.md) | Isolamento por instância |
| Um cliente (interno ou externo) pode monopolizar um serviço | Cota e limite de concorrência por cliente no chamado; instâncias dedicadas para clientes de alto valor | Compartimento único com rate limit por cliente. Para vizinho barulhento entre tenants: [multi-tenancy](../multi-tenancy/) |
| Muitos compartimentos pequenos desperdiçam capacidade | Agrupar dependências de perfil parecido no mesmo compartimento; manter separado apenas o que tem risco distinto | Manter um por dependência se o risco for alto |
| Dependência é lenta de forma persistente | Bulkhead + circuit breaker ([07](./07-circuit-breaker.md)) | Apenas bulkhead se a lentidão é rara e curta |
| Compartimento rejeita com frequência em carga normal | Revisar dimensionamento com medição; ver capacidade do recurso a jusante | Não aumentar sem evidência |

> Nota (posição minoritária): parte da literatura recomenda pool dedicado de threads por dependência como padrão e vê o semáforo como exceção para chamadas de latência ínfima. Outra parte, com modelos assíncronos e clientes com timeout confiável, trata o semáforo (limite de concorrência) como padrão e reserva o pool para código não confiável. A posição adotada aqui depende do modelo de execução: pool quando a chamada pode travar sem cancelamento, semáforo caso contrário.

> Nota (terminologia): algumas fontes chamam de bulkhead a arquitetura celular inteira. Aqui, bulkhead é o princípio de compartimentação; a arquitetura celular é a forma mais forte dele (implantações completas e independentes, com roteamento por chave de partição) e tem tópico próprio.

## Como dimensionar cada compartimento

1. **Medir a demanda**: taxa de pico esperada `R` (chamadas/s) e latência de referência `L` (por exemplo p99 saudável) da dependência.
2. **Calcular a concorrência base**: `C = R × L`. Exemplo: 200 chamadas/s com p99 de 50 ms → `C = 10` chamadas em voo.
3. **Aplicar margem**: multiplicar por 1,5 a 2 para variação normal de latência. O limite resultante deve ser alto o bastante para não rejeitar em operação normal e baixo o bastante para que, com a dependência 10x mais lenta, o excesso seja rejeitado em vez de consumir o recurso comum.
4. **Verificar a soma**: a soma dos limites de todos os compartimentos, mais a reserva do trabalho próprio, deve caber no recurso físico compartilhado (threads, memória, conexões). Se a soma excede o recurso, aceita-se sobresubscrição consciente (nem todos os compartimentos atingem o teto ao mesmo tempo) e documenta-se o risco; se não excede, o isolamento é garantido.
5. **Fila**: tamanho da fila ≤ o que pode ser atendido dentro do prazo restante da requisição. `tamanho_fila ≈ concorrência × (prazo_aceitável_de_espera / latência)`. Em caminho interativo, preferir fila zero ou muito curta.
6. **Validar sob falha**: teste de carga com a dependência lenta (latência 10x) e com a dependência indisponível. Critérios: os demais compartimentos mantêm latência e taxa de sucesso; a rejeição do compartimento afetado é rápida; o sistema se recupera sozinho quando a dependência volta.
7. **Revisar periodicamente** com os dados de produção (pico de uso, rejeições, tempo de espera) e após mudança de tráfego ou de dependência.

**Limites estáticos × adaptativos.** Limites fixos exigem manutenção quando a capacidade do recurso muda. Limites de concorrência adaptativos (que sobem e descem conforme a latência observada, como controle de congestão) reduzem a necessidade de ajuste manual, mas introduzem comportamento dinâmico a testar. Adote fixo como base e adaptativo quando a capacidade do recurso variar muito.

## Separação entre tráfego crítico e não crítico

- **Classificar** o tráfego por impacto de negócio, não por origem: fluxos que geram receita ou cumprem obrigação legal e sem os quais o produto deixa de funcionar são críticos; tudo que tolera atraso, perda parcial ou degradação é não crítico.
- **Aplicar a separação desde a entrada**: filas de entrada, limites de concorrência e pools distintos por classe. Classificar a requisição o mais cedo possível (cabeçalho, rota, identidade do chamador, propriedade da mensagem), com valor padrão seguro quando faltar a marca.
- **Reserva e empréstimo**: o crítico tem capacidade reservada que o não crítico nunca toma. O não crítico pode ter limite próprio menor. Empréstimo de capacidade ociosa do crítico para o não crítico só com devolução imediata.
- **Sob sobrecarga**, o não crítico é rejeitado ou adiado primeiro (ver [12-load-shedding](./12-load-shedding.md)), preservando o crítico.
- **Chamadas entre serviços** propagam a classe: um serviço crítico não deve chamar uma dependência no compartimento não crítico dela, nem o contrário, sem decisão explícita; do contrário a separação se perde na primeira chamada.
- **Dependências compartilhadas por ambas as classes** (armazenamento, fila): a separação precisa chegar até elas (cota por classe, conexões reservadas), ou o bulkhead termina na fronteira do serviço.
- **Mensageria**: filas ou partições separadas por prioridade, com grupos de consumidores distintos e limitados; consumidor único com fila única não isola. Ver [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).

## Trade-off: isolamento × utilização

- **Custo**: capacidade reservada fica ociosa; mais compartimentos significam mais métricas, configuração e pontos de ajuste; níveis altos (instância, implantação) duplicam a infraestrutura e a operação.
- **Ganho**: a falha de uma parte tem teto de dano previsível; qualidade de serviço diferenciada por classe; detecção mais rápida (a métrica do compartimento aponta a dependência culpada).
- **Regra prática**: isole mais onde (a) a dependência é menos confiável ou fora do seu controle, (b) o recurso compartilhado é escasso, (c) a classe de tráfego é crítica ou (d) a carga tem perfil de falha distinto. Agrupe onde as dependências têm perfil e criticidade parecidos.
- **Eficiência recuperável**: agrupar clientes ou dependências de perfil similar; usar empréstimo com preempção; escolher o nível mais barato que contenha o modo de falha observado; autoescalar cada compartimento separadamente quando a plataforma permitir (a escala individual é um benefício adicional da partição).
- **Isolamento não substitui capacidade**: se o compartimento está subdimensionado para a carga legítima, ele falha sozinho. Bulkhead limita o alcance da falha, não a causa.

## Checklist

**Ao planejar**

- [ ] Lista dos recursos compartilhados (pools de execução, conexões, filas, memória, cotas) e das dependências que os consomem.
- [ ] Para cada dependência: perfil de latência, criticidade e confiabilidade; decisão de compartimento própria ou agrupada.
- [ ] Nível de isolamento escolhido por compartimento (semáforo, pool, processo, instância, implantação) com justificativa.
- [ ] Classificação do tráfego em crítico e não crítico, com ponto de classificação definido na entrada.
- [ ] Limites calculados por `taxa × latência` com margem; soma dos limites confrontada com o recurso físico.
- [ ] Filas com tamanho máximo, idade máxima e política de descarte.
- [ ] Comportamento definido ao rejeitar (erro rápido, fallback, degradação).
- [ ] Timeouts configurados em todas as chamadas protegidas; interação com retry e circuit breaker definida.
- [ ] Isolamento estende-se ao recurso a jusante que de fato é o gargalo.
- [ ] Teste de falha planejado: dependência lenta, dependência fora, rajada de carga não crítica.

**Ao revisar**

- [ ] Existe algum pool, fila ou limite compartilhado entre dependências sem teto por dependência?
- [ ] Alguma fila é ilimitada ou sem idade máxima?
- [ ] Rejeições aparecem em carga normal (limite baixo demais) ou nunca aparecem no teste de falha (limite alto demais)?
- [ ] Tráfego não crítico consegue consumir capacidade reservada ao crítico?
- [ ] Métricas por compartimento (uso, pico, rejeição, espera) existem e têm alarme?
- [ ] Aumentos de limite foram justificados por medição, não por reação a incidente?
- [ ] O teste de falha mostrou que os compartimentos saudáveis mantiveram latência e sucesso?
- [ ] Rollouts de software afetam todos os compartimentos ao mesmo tempo?
- [ ] A soma de retentativas (cliente + camadas intermediárias) cabe no limite do compartimento?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma dependência lenta faz todas as rotas do serviço degradarem, inclusive as que não a usam | Pool ou limite de concorrência por dependência |
| Threads do serviço quase todas bloqueadas em uma única chamada externa | Limite de concorrência por dependência com timeout; pool dedicado se a chamada não é cancelável |
| Fila interna cresce sem parar, latência e memória sobem durante incidente | Fila limitada com rejeição ou descarte por idade |
| Relatório ou lote em horário de pico derruba fluxo interativo | Compartimento separado e limitado para o lote; janela de execução |
| Aumento do pool "resolveu" um incidente e o seguinte foi pior | Reverter para limite medido; tratar a causa (dependência, timeout) |
| Bulkhead por pool, mas todos os pools usam o mesmo banco ou fila sem cota | Cota ou limite por compartimento no recurso final |
| Um cliente consome todas as conexões ou a capacidade de um serviço compartilhado | Cota e concorrência máxima por cliente no chamado; instâncias dedicadas se necessário |
| Limite rejeita em operação normal | Recalcular com `taxa × latência`; revisar agrupamentos |
| Rejeição por bulkhead vira erro 5xx para o usuário sem alternativa | Definir fallback ou degradação; reconsiderar se o fluxo precisa do compartimento |
| Semáforo usado com chamada que não tem timeout confiável; chamador preso mesmo com limite | Pool dedicado ou timeout efetivo no cliente de rede |
| Pool dedicado por tudo, com dezenas de pools quase vazios e overhead alto | Agrupar dependências de perfil similar; semáforo para chamadas rápidas |
| Tráfego crítico e não crítico na mesma fila de entrada | Separar a fila e os consumidores por classe desde a entrada |
| Deploy atinge todas as instâncias ao mesmo tempo e um defeito derruba tudo | Isolamento por implantação com rollout escalonado ([09](./09-arquitetura-celular-e-reducao-do-raio-de-impacto.md)) |
| Compartimento crítico e não crítico recuperam em tempo diferente e o crítico espera o outro | Remover dependência cruzada entre eles |
| Métrica global de saturação é a única visão | Métricas por compartimento com alarmes próprios |

## Exemplo agnóstico

Serviço de pedidos chama três dependências (pagamento, estoque, recomendação) e executa também um lote noturno de conciliação. Pagamento e estoque são críticos; recomendação e lote não.

```
# Configuração declarativa dos compartimentos
compartimento pagamento:
  tipo: pool_dedicado          # cliente de rede pode travar sem cancelar
  threads: 14                  # R=150/s * L=60ms = 9 -> margem ~1,5
  fila_max: 4
  espera_max_ms: 50
  timeout_chamada_ms: 800
  ao_rejeitar: erro_rapido("pagamento_indisponivel")    # nada foi enviado
  ao_estourar: resultado_desconhecido_e_reconciliar     # a cobrança pode ter ocorrido: consultar o estado
                                                        # ou reenviar com a mesma chave de idempotência

compartimento estoque:
  tipo: semaforo               # cliente assíncrono com timeout confiável
  max_concorrentes: 20         # R=300/s * L=40ms = 12 -> margem ~1,7
  espera_max_ms: 0
  timeout_chamada_ms: 400
  ao_rejeitar: usar_ultimo_valor_em_cache_ou_erro_rapido
  ao_estourar: usar_ultimo_valor_em_cache_ou_erro_rapido   # só consulta, sem efeito colateral

compartimento recomendacao:    # não crítico
  tipo: semaforo
  max_concorrentes: 5
  espera_max_ms: 0
  timeout_chamada_ms: 150
  ao_rejeitar: omitir_bloco_na_resposta
  ao_estourar: omitir_bloco_na_resposta

compartimento lote_conciliacao: # não crítico, tolera atraso
  tipo: pool_dedicado
  threads: 2
  fila_max: 100                # com idade máxima
  idade_max_s: 3600
  ao_rejeitar: adiar_para_proxima_janela
  ao_estourar: adiar_para_proxima_janela       # a conciliação é reexecutável

# Reserva global: a soma dos limites cabe no recurso físico
assert pagamento.threads + lote.threads + folga_trabalho_proprio <= threads_do_processo

funcao chamar(compartimento c, operacao op, prazo_restante):
  se prazo_restante <= 0: retornar erro_rapido("prazo_esgotado")
  permissao = c.tentar_adquirir(espera_max = min(c.espera_max, prazo_restante))
  se não permissao:
    metrica.incrementar(c.nome, "rejeitada")
    retornar c.ao_rejeitar()
  tentar:
    retornar op.executar(timeout = min(c.timeout, prazo_restante))
  senao em timeout:
    metrica.incrementar(c.nome, "timeout")
    retornar c.ao_estourar()                   # já foi enviada: timeout não é rejeição
  finalmente:
    c.liberar(permissao)

# Classificação na entrada: requisição não marcada é tratada como não crítica
funcao rotear_entrada(req):
  classe = req.classe_declarada ?? "nao_critico"
  retornar fila_entrada[classe].tentar_enfileirar(req)   # filas separadas e limitadas

# Teste de falha esperado
simular(estoque.latencia = 10x):
  esperar pagamento.sucesso >= 99%    # inalterado
  esperar estoque.rejeicoes > 0 e estoque.tempo_de_rejeicao < 5ms
  esperar recomendacao.sucesso inalterado
```

## Referências

**Livros**

- Michael T. Nygard, *Release It!*, 2ª ed., capítulo de padrões de estabilidade, padrão Bulkheads — página de catálogo sem texto completo; trecho inicial confirmado apenas na busca de metadados (não aberto: citado por conhecimento consolidado) — embasa: definição do padrão como partição de recursos, escolha de granularidade e custo em utilização; confirmado pelas fontes abertas abaixo.
- Sam Newman, *Building Microservices*, 2ª ed., capítulo sobre resiliência (não aberto: citado por conhecimento consolidado) — embasa: bulkhead como isolamento de recursos por dependência, em conjunto com timeouts e circuit breaker; confirmado pelas fontes abertas abaixo.

**Artigos/papers**

- Ben Maurer, "Fail at Scale", ACM Queue, 2015 (não aberto: acesso retornou 403; citado por conhecimento consolidado, apenas como direção para filas controladas e limite de concorrência por cliente; nenhuma regra acima depende só dele).

**Blogs**

- Amazon Builders' Library, "Fairness in multi-tenant systems" — https://builder.aws.com/content/3Eupj3d2bo4fEvlzYbICMZNhQ3B/fairness-in-multi-tenant-systems — embasa: separação entre cargas de alta e baixa prioridade, cotas por cliente, admissão que protege quem está dentro do uso planejado, empréstimo de capacidade que cede ao dono.

**Sites/guias de referência**

- Microsoft, Azure Architecture Center, "Bulkhead pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/bulkhead — embasa: problema (esgotamento de pool por serviço lento), bulkhead de consumidor e de serviço, níveis de isolamento (processos, pools, semáforos, contêineres, filas separadas), granularidade, combinação com retry, circuit breaker e throttling, uso de controles da plataforma, quando não usar (eficiência de recursos).
- Microsoft, Azure Architecture Center, "Queue-Based Load Leveling pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/queue-based-load-leveling — embasa: fila como amortecedor, crescimento ilimitado quando produtor excede consumidor, necessidade de limitar a taxa agregada a jusante.
- AWS Well-Architected Framework, Reliability Pillar, REL10-BP03 "Use bulkhead architectures to limit scope of impact" — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_fault_isolation_use_bulkhead.html — embasa: partição por chave, tamanho máximo de compartimento, rollout escalonado, não compartilhar estado entre compartimentos.
- AWS Well-Architected Framework, "Use fault isolation to protect your workload" — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/use-fault-isolation-to-protect-your-workload.html — embasa: fronteiras de isolamento de falha como limite de impacto.
- Netflix Hystrix wiki, "How it Works" (isolamento) — https://github.com/Netflix/Hystrix/wiki/How-it-Works — embasa: pool por dependência, diferença entre pool e semáforo, medição de overhead (≈0 ms mediana, 3 ms p90, 9 ms p99 no exemplo), dezenas de pools pequenos por instância, rejeição quando pool/fila/semáforo cheios, limitação de timeout sem cancelamento.
- resilience4j, documentação do Bulkhead — https://resilience4j.readme.io/docs/bulkhead — embasa: semáforo × pool com fila limitada, espera máxima na entrada, necessidade de alinhar o pool próprio ao limite de concorrência, eventos de permissão e rejeição para monitoramento.
