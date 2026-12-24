---
assunto: sistemas-distribuidos-e-consistencia
topico: relogios-fisicos-e-incerteza-de-tempo
resumo: O que o relógio de uma máquina garante (pouco), como o erro de sincronização nasce e é limitado, e quando carimbo de tempo físico pode ou não ordenar eventos, expirar concessões ou decidir escritas.
quando_ler: ao usar carimbo de tempo para ordenar eventos, resolver conflito de escrita ("última escrita vence"), expirar concessão ou trava, medir duração, ou ao projetar qualquer lógica que dependa de "agora" em mais de uma máquina
relacionados: [sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes, tempo-dinheiro-e-identificadores, concorrencia-e-estado, resiliencia-e-tolerancia-a-falhas]
---
# Relógios físicos e incerteza de tempo

## Conceitos

**O que é um relógio de máquina.** Um contador de oscilações de um cristal, convertido em "segundos desde uma data de referência". O cristal é barato e impreciso: cada oscilador roda ligeiramente mais rápido ou mais lento que outro, e a frequência varia com a temperatura. Não existe "o horário" dentro da máquina, existe uma estimativa com erro.

**Vocabulário exato.**

- **Deriva (drift):** taxa com que um relógio adianta ou atrasa em relação ao tempo de referência, medida em partes por milhão (ppm). 1 ppm = 1 µs por segundo = ~86 ms por dia = ~32 s por ano. Relógios comuns de computador ficam na ordem de dezenas de ppm (ordem de grandeza: até ~50 ppm), e relógios de servidor típicos são tratados nas fontes com limites de pior caso da ordem de 200 µs por segundo (200 ppm) quando se quer garantia, não média.
- **Desvio (skew / offset):** diferença entre dois relógios em um instante. Deriva é a taxa; desvio é a diferença acumulada.
- **Sincronização:** correção periódica do relógio local usando uma fonte de referência (receptor de satélite de navegação, relógio atômico) alcançada por rede. O erro residual depende da latência de rede, que é variável e frequentemente assimétrica.
- **Tempo UTC e segundos intercalares:** UTC é o tempo civil e inclui segundos intercalares inseridos (ou, em teoria, removidos) para acompanhar a rotação da Terra. Logo, um dia nem sempre tem 86 400 s e uma hora nem sempre 3 600 s. A maioria dos sistemas de "tempo Unix" finge que o segundo intercalar não existe, o que gera um relógio de parede que repete ou salta um segundo.

**Duas classes de relógio, com contratos opostos.**

| Propriedade | Relógio de parede (hora do dia) | Relógio monotônico |
|---|---|---|
| Valor | Tempo desde uma data fixa (época) | Tempo desde um ponto arbitrário (ex.: boot) |
| Pode andar para trás | Sim (ajuste por salto, segundo intercalar, ajuste manual) | Não |
| Pode saltar para frente | Sim | Não (só a taxa pode ser ajustada gradualmente) |
| Comparável entre máquinas | Só até o erro de sincronização | Nunca (valor absoluto não tem significado) |
| Serve para | Rotular instantes para humanos, registros, prazos de calendário | Medir duração, timeouts, expiração local |

**Como a sincronização corrige o relógio.** O cliente troca mensagens com um servidor de tempo, anotando quatro instantes: envio do pedido (t1, relógio do cliente), recebimento (t2) e envio da resposta (t3) no servidor, recebimento da resposta (t4) no cliente. Estima a latência de ida como metade de `(t4 - t1) - (t3 - t2)` e o desvio como `(t3 + latência) - t4`. A estimativa **assume latência simétrica**; se a fila de rede é maior em um sentido, o erro chega a meio atraso de ida e volta, sem que o cliente consiga saber. Em rede boa o resultado fica em poucos milissegundos; em rede congestionada ou assimétrica pode ser muito pior. Depois de estimar o desvio, o cliente escolhe a correção conforme o tamanho:

- **Desvio pequeno (ordem de 100 ms):** *slew*, acelera ou desacelera o relógio levemente (até ~500 ppm) até convergir, em minutos. O relógio continua monotônico.
- **Desvio médio (de ~100 ms até ~1000 s):** *step*, redefine o relógio de uma vez. O relógio de parede salta, inclusive para trás.
- **Desvio muito grande (≥ ~1000 s):** o cliente entra em pânico e **não corrige**, deixando para um operador. Um nó pode estar executando o cliente de sincronização e ainda assim estar com horas de erro.

**Segundos intercalares.** Três estratégias: (a) ignorar e deixar o relógio de parede repetir ou travar 1 s; (b) tratar explicitamente com um segundo 23:59:60; (c) **diluir (smear)** o segundo ao longo de horas, acelerando ou desacelerando o relógio de forma imperceptível. A diluição evita saltos, mas faz com que máquinas que diluem e máquinas que não diluem discordem por até 0,5 s durante a janela, e misturar as duas políticas na mesma frota é fonte de erro. O problema tem data para sair de cena: a CGPM decidiu em 2026 que o UTC passa a ser contínuo em 20 de maio de 2027, com tolerância |UT1−UTC| de até 3 600 s. Até lá, mantenha a política uniforme; depois, o cuidado continua valendo para instantes passados.

**Incerteza explícita (intervalo de tempo limitado).** Em vez de devolver um número, a interface de tempo devolve um intervalo `[mais_cedo, mais_tarde]` com a garantia de que o instante real da chamada está dentro dele. Largura do intervalo = 2·ε, onde ε é o erro máximo. Operações derivadas: `depois(t)` é verdadeiro se `t` definitivamente já passou (`t < mais_cedo`); `antes(t)` é verdadeiro se `t` definitivamente ainda não chegou (`t > mais_tarde`). O sistema real que popularizou o padrão obtém ε com: referências físicas redundantes e de modos de falha independentes (receptores de satélite e relógios atômicos), um daemon por máquina que consulta várias fontes, rejeita fontes mentirosas por interseção de intervalos e anuncia incerteza que **cresce linearmente entre sincronizações** (pela deriva de pior caso aplicada de forma conservadora). Resultado reportado: ε em dente de serra de ~1 a ~7 ms por intervalo de consulta (30 s), tipicamente ~4 ms, com excursões em caso de falha de fonte, máquina sobrecarregada ou rede congestionada.

**Espera de commit (commit wait).** Técnica de "esperar a incerteza passar": ao atribuir carimbo `s` a uma transação, o coordenador escolhe `s ≥ mais_tarde` do instante atual e **só torna a escrita visível depois que `depois(s)` for verdadeiro**. Assim, qualquer transação que comece depois de a primeira ficar visível obtém carimbo maior (consistência externa, ordem de tempo real). O custo é latência de escrita da ordem de 2·ε (média) a cada commit; reduzir ε reduz diretamente a latência.

**Pausas de processo.** Um processo pode parar por tempo arbitrário sem perceber: coleta de lixo com parada total, troca de contexto, falta de página, VM suspensa e retomada, migração de VM, sinal de parada, atraso de CPU. Do ponto de vista do próprio processo, nenhum tempo passou entre duas instruções; do ponto de vista do mundo, passaram segundos ou minutos. Atrasos de rede têm o mesmo efeito (pacote retido por dezenas de segundos já foi observado em produção). Logo, "verifiquei que tenho a concessão e então escrevo" não é atômico: uma pausa entre o teste e a escrita invalida o teste.

**Por que a técnica existe.** Sistemas distribuídos precisam, muitas vezes, de "antes/depois" entre máquinas. Sem relógio global perfeito, existem só três saídas: (1) não usar tempo físico para ordem (ordem causal, consenso; ver [03-relogios-logicos-e-causalidade](./03-relogios-logicos-e-causalidade.md) e [12-consenso-e-maquina-de-estados-replicada](./12-consenso-e-maquina-de-estados-replicada.md)); (2) usar tempo físico apenas onde o erro é tolerável (medição, registro, expiração aproximada); (3) pagar para limitar e expor a incerteza (intervalos, espera de commit).

## Regras

1. **DEVE** tratar todo relógio de parede como estimativa com erro desconhecido e ilimitado, a menos que exista infraestrutura que meça e anuncie o limite de erro. Porque: sincronização por rede deixa incerteza residual, e o pior caso (rede assimétrica, fonte quebrada, cliente em pânico) não tem teto.
2. **DEVE** medir duração, timeout, intervalo de repetição e expiração local com relógio monotônico. Porque: o relógio de parede pode andar para trás ou saltar; diferença entre dois instantes de parede pode ser negativa ou gigante.
3. **DEVE** tratar a diferença de dois instantes de parede como possivelmente negativa quando for inevitável usá-la, validando e descartando amostras inválidas antes de alimentar médias, aleatoriedade, divisões ou escolha de servidor. Porque: um único valor negativo de um salto de 1 s derrubou um serviço de resolução de nomes em produção.
4. **DEVE** usar relógio de parede para rotular instantes que humanos ou sistemas externos lerão (registro, auditoria, prazo de calendário), sabendo que a precisão é a do melhor erro conhecido. Porque: o relógio monotônico não tem significado fora da máquina.
5. **NUNCA** comparar valores monotônicos de máquinas diferentes, nem persistir valor monotônico esperando interpretá-lo após reinício. Porque: o ponto de origem é arbitrário e reinicia no boot.
6. **NÃO DEVE** ordenar eventos ou escritas de nós diferentes por carimbo de relógio de parede para decidir "o mais recente vence" quando perder uma escrita for inaceitável. Porque: um nó com relógio adiantado vence escritas posteriores de nós corretos e a escrita legítima é descartada sem erro nem aviso; ver [10-conflitos-em-replicacao-multi-lider-e-sem-lider](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md).
7. **NÃO DEVE** assumir que carimbo maior significa "aconteceu depois" entre nós. Porque: com relógios sincronizados ainda é possível que a resposta a uma mensagem receba carimbo menor que a mensagem; o carimbo físico é inconsistente com causalidade. Use ordem causal ([03](./03-relogios-logicos-e-causalidade.md)).
8. **NÃO DEVE** basear segurança (exclusão mútua, unicidade de líder, ausência de dupla escrita) em expiração por relógio, em teste de validade seguido de ação, ou em premissa de pausa limitada. Porque: pausa de processo e salto de relógio violam a premissa sem que o processo perceba. O tempo pode afetar vivacidade (progresso), não segurança. Exija verificação no recurso protegido por token monotônico (mecanismo em [concorrência e estado](../concorrencia-e-estado/)).
9. **DEVE** exigir que qualquer concessão com prazo declare: quem mede o prazo, com qual relógio, a margem de erro e o que acontece se o titular for pausado após a expiração. Porque: concessão sem esse contrato é uma premissa de sincronia disfarçada.
10. **DEVE** monitorar o desvio do relógio de cada nó (offset estimado, estado do cliente de sincronização, número de fontes alcançáveis, saltos recentes) e alertar antes do limiar em que a lógica de negócio quebra. Porque: o cliente pode estar em estado de recusa e o nó seguir com horas de erro.
11. **DEVERIA** remover do conjunto de membros (isolar) o nó cujo desvio exceda o limite assumido pelo projeto, em vez de deixá-lo operar. Porque: um relógio quebrado só é inofensivo se não participar de decisões que dependam dele.
12. **DEVERIA** usar a mesma política de segundo intercalar (todos diluem ou nenhum) em toda a frota e em todas as fontes de tempo. Porque: política mista cria divergência de até meio segundo durante a janela.
13. **DEVERIA** usar mais de uma fonte de tempo, de caminhos de rede e de falha independentes, descartando outliers. Porque: uma fonte única mentirosa corrompe o relógio inteiro.
14. **DEVE** quando precisar ordenar por tempo físico com garantia: usar interface de intervalo com limite de erro auditado, atribuir carimbo no limite superior e esperar a incerteza passar antes de expor o resultado. Porque: sem a espera, duas transações em ordem de tempo real podem receber carimbos invertidos.
15. **DEVERIA** limitar o custo de espera de commit reduzindo ε (fontes locais, consulta frequente, rede de tempo dedicada) e não aumentando-o. Porque: a latência de escrita cresce linearmente com a incerteza anunciada.
16. **DEVERIA** quando os relógios forem usados só para desempate heurístico (ex.: preferir o mais recente em dados de baixo valor, descartáveis), registrar explicitamente a premissa e a perda aceita. Porque: o risco passa a ser decisão de produto, não falha oculta.
17. **EVITAR** usar tempo de parede como chave de unicidade ou de ordem de entrega de mensagens. Porque: duas máquinas geram o mesmo instante, ou instantes fora de ordem; ver [04-ordenacao-de-eventos-e-difusao](./04-ordenacao-de-eventos-e-difusao.md).
18. **EVITAR** testar relógio com valores de hora fixos e saltos ausentes. Porque: os defeitos aparecem só com salto, recuo, pausa e desvio; injete-os (relógio falso, pausa forçada, passo de -1 s, desvio de +5 s em um nó).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa medir quanto tempo algo levou, ou agendar timeout local | Relógio monotônico | (nunca parede) |
| Precisa mostrar instante a um humano ou exportar a terceiros | Relógio de parede, rotulado como aproximado | — |
| Precisa decidir qual de duas escritas de nós diferentes vence e perder uma é inaceitável | Ordem causal/versões ([03](./03-relogios-logicos-e-causalidade.md), [10](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md)) ou líder único via consenso ([12](./12-consenso-e-maquina-de-estados-replicada.md)) | Se perder é aceitável e documentado, "último por tempo" com relógios monitorados |
| Precisa de ordem de tempo real entre transações de várias máquinas | Intervalo com erro limitado + espera de commit, só se o limite de erro for realmente garantido | Consenso com ordenador único; aceitar consistência mais fraca ([06-modelos-de-consistencia](./06-modelos-de-consistencia.md)) |
| Precisa de exclusão mútua ou líder único com correção estrita | Consenso mais token monotônico verificado pelo recurso | Concessão por tempo apenas se for só otimização (duplicar trabalho é barato) |
| Concessão por tempo para eficiência apenas | Expiração por monotônico local, com renovação, tolerando dupla posse | — |
| Rede de tempo ruim ou nós em nuvem sem fonte dedicada | Assumir erro de dezenas a centenas de ms, tratar tempo como dica, monitorar | Fonte local dedicada (satélite/atômica) se o requisito exigir ε pequeno |
| Frota expõe segundo intercalar | Diluir de forma uniforme | Tratar o segundo explicitamente em todo o código de tempo |
| Dados em várias regiões, consulta por "estado em tempo T" | Instantâneo por carimbo causal ou por intervalo, ver [21-consistencia-de-dados-entre-regioes](./21-consistencia-de-dados-entre-regioes.md) | Leitura com limite de obsolescência declarado |
| Calendário, fuso, datas de negócio | Ver [tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/) | — |

> Nota (posição minoritária): parte da literatura de sistemas práticos aceita "última escrita vence" por relógio de parede como política padrão por simplicidade, defendendo que a perda é rara com relógios bem sincronizados. A posição dominante em análise de correção é que a perda é silenciosa, não rara o suficiente em casos de salto/desvio, e só deve ser aceita quando o dado é descartável. Outra divergência: parte das fontes considera a diluição do segundo intercalar uma solução prática suficiente; outras preferem a representação explícita, porque a diluição quebra a hipótese de relógio igual ao de outras fontes durante a janela. Adote diluição uniforme como padrão operacional.

## Checklist

**Ao planejar**

- [ ] Listei cada ponto do sistema que lê "agora" e classifiquei: duração/timeout (monotônico), rótulo para humano (parede), ordem entre nós (causal/consenso), decisão de segurança (nunca por tempo).
- [ ] Declarei o erro de sincronização assumido (e o piso físico que o justifica) e o que o sistema faz se for violado.
- [ ] Defini política de segundo intercalar única para toda a frota.
- [ ] Defini monitoração de desvio por nó, estado da sincronização e alerta, com limiar derivado do requisito de negócio.
- [ ] Para cada concessão ou trava com prazo: dono do relógio, margem, e proteção no recurso (token monotônico) para o caso de pausa do titular.
- [ ] Se há ordem por tempo físico: decidi a latência aceitável (≈ 2·ε por escrita) e a política de falha quando ε explode.
- [ ] Planejei testes com injeção de salto de relógio, recuo, desvio em um nó e pausa de processo.

**Ao revisar**

- [ ] Nenhuma duração é calculada subtraindo duas leituras de relógio de parede.
- [ ] Nenhum valor monotônico é persistido ou enviado a outro nó.
- [ ] Nenhuma resolução de conflito escolhe vencedor por carimbo de parede sem decisão explícita de perda aceitável.
- [ ] Nenhuma verificação "ainda tenho a trava?" é seguida de uma ação não protegida.
- [ ] Diferenças de tempo passam por validação (não negativa, não absurda) antes de entrar em estatística ou escolha aleatória.
- [ ] Rotinas de expiração (cache, sessão, token) usam o relógio adequado e toleram salto.
- [ ] Alertas de desvio e de estado do cliente de sincronização existem e foram exercitados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `fim - inicio` com relógio de parede para medir latência ou timeout | Trocar por relógio monotônico; validar resultado ≥ 0 |
| Escrita recente some sem erro após replicação; nó com hora adiantada "ganha" | Substituir "último por parede" por versões/ordem causal ou líder único |
| Coluna "atualizado_em" decide qual réplica vence | Versão por réplica ou relógio lógico; carimbo só para exibição |
| Trava/concessão por tempo protege recurso compartilhado sem token no recurso | Token estritamente crescente verificado pelo recurso; consenso |
| "Checo se a concessão ainda vale e depois escrevo" | A checagem não é atômica com a escrita; mover a verificação para o recurso |
| Hipótese "pausas duram milissegundos" no projeto | Assumir pausa ilimitada; só vivacidade depende de tempo |
| Expiração (cache, sessão) com hora absoluta lida de outra máquina | Duração relativa medida localmente (monotônico), ou margem de erro explícita |
| Ordenar mensagens ou eventos de nós distintos por hora e supor causalidade | Ordem causal ([03](./03-relogios-logicos-e-causalidade.md)); sequência por origem |
| Serviço cai no segundo intercalar ou na virada, ou dispara média negativa | Rever todo uso de diferença de parede; política uniforme de segundo intercalar |
| Nó "sincronizado" mas com horas de erro | Monitorar offset real e estado do cliente; ejetar o nó |
| Um único servidor de tempo para toda a frota | Várias fontes independentes; descartar outliers |
| Transações em ordem real recebem carimbos invertidos entre máquinas | Espera de commit com intervalo de erro garantido, ou ordenador único |
| Testes só passam porque o relógio de teste nunca salta | Relógio injetável, testes com salto, recuo e pausa |
| Latência de escrita alta após adotar tempo com incerteza | Reduzir ε na fonte (satélite/atômica local, consulta frequente); medir ε publicado |

## Exemplo agnóstico

Pseudocódigo. Três usos de tempo, cada um com o relógio certo.

```text
# 1) Duração e timeout: monotônico
inicio = relogio_monotonico()
resposta = chamar(servico)
duracao = relogio_monotonico() - inicio          # sempre >= 0
se duracao > TIMEOUT: tratar_lentidao()

# 2) Rótulo para humano: parede, com aviso de precisão
registro.ocorrido_em_aprox = relogio_parede()    # aproximado; nunca usado para ordenar entre nós

# 3) Medida que usa diferença de parede: validar
delta = parede_agora - parede_antes
se delta < 0 ou delta > LIMITE_RAZOAVEL:
    descartar_amostra()                          # não entra em média, aleatoriedade, divisão
senao:
    atualizar_media(delta)
```

Escrita protegida contra pausa do titular (a verificação vive no recurso):

```text
# serviço de concessão (via consenso) devolve token estritamente crescente
concessao = servico.adquirir(recurso, duracao=10s)    # { token: 34, expira_em: ... }

# CLIENTE: pode ser pausado a qualquer momento; não se confia em seu relógio
recurso.escrever(dados, token=concessao.token)

# RECURSO: única fonte de verdade sobre quem é o titular atual
funcao escrever(dados, token):
    se token < maior_token_visto:
        rejeitar("concessão antiga")                  # titular pausado, expirado, deposto
    maior_token_visto = token
    gravar(dados)
```

Escrita com ordem de tempo real por intervalo de incerteza limitada (só se o limite de erro for garantido):

```text
funcao confirmar_transacao(tx):
    s = intervalo_agora().mais_tarde                  # carimbo no limite superior
    tx.carimbo = s
    replicar_e_gravar(tx)                             # trabalho útil corre em paralelo
    esperar_ate(depois(s))                            # depois(s): intervalo_agora().mais_cedo > s
    tornar_visivel(tx)                                # custo adicional ~ 2*epsilon
```

Se `epsilon` do nó exceder o limite do projeto, o nó não confirma transações com ordem de tempo real: ele falha, é removido do grupo, ou degrada o modo de consistência declarado, nunca prossegue em silêncio.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 "The Trouble with Distributed Systems" (seções sobre relógios não confiáveis, relógios de parede versus monotônicos, sincronização e confiança no tempo, pausas de processo, limites de conhecimento) — (não aberto: citado por conhecimento consolidado) — embasa: contrato dos dois tipos de relógio, perda silenciosa de escrita por carimbo físico, pausas de processo e intervalos de confiança; regras confirmadas pelo material de curso do mesmo autor e pelo artigo de bloqueio distribuído abaixo.
- Martin Kleppmann, *Distributed Systems* (notas e vídeos de curso, Universidade de Cambridge), seção 3 "Physical time" (relógios de quartzo, deriva em ppm, estratos de sincronização, estimativa de desvio com quatro carimbos, slew/step/pânico, relógio de hora do dia versus monotônico, segundos intercalares, diluição, carimbos inconsistentes com causalidade) — https://www.cl.cam.ac.uk/teaching/2122/ConcDisSys/dist-sys-notes.pdf — embasa: conceitos de deriva, desvio, sincronização e a diferença entre as duas classes de relógio; regras 1, 2, 5, 7, 10, 12.

**Artigos/papers**

- J. C. Corbett et al., "Spanner: Google's Globally-Distributed Database", OSDI 2012, seção 3 (API de intervalo, fontes de tempo, daemon, ε típico de 1 a 7 ms) e seção 4 (espera de commit, consistência externa, invariante de leases disjuntos) — https://static.googleusercontent.com/media/research.google.com/en//archive/spanner-osdi2012.pdf — embasa: intervalos de incerteza limitada, espera de commit, custo ≈ 2·ε, política de falha quando ε cresce; regras 11, 13, 14, 15.
- Justin Sheehy, "There Is No Now", ACM Queue, 2015 — não aberto (acesso negado, HTTP 403); não usado como fonte de regra.
- D. L. Mills, "Internet Time Synchronization: The Network Time Protocol" — não aberto; não usado como fonte de regra.

**Blogs**

- Martin Kleppmann, "How to do distributed locking", 2016 — https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html — embasa: pausas de processo, atraso de rede, salto de relógio, concessão que expira com titular ainda ativo, token de verificação, premissas de sincronia versus consenso; regras 8, 9 e exemplo de escrita protegida.
- Cloudflare, "How and why the leap second affected Cloudflare DNS", 2017 — https://blog.cloudflare.com/how-and-why-the-leap-second-affected-cloudflare-dns/ — embasa: diferença de relógio de parede negativa no segundo intercalar derrubando serviço; regras 2, 3 e antipadrão correspondente.

**Sites/guias de referência**

- BIPM, Resolução 5 da 28ª CGPM (2026) — https://www.bipm.org/en/cgpm-2026/resolution-5 — embasa: UTC contínuo a partir de 20 de maio de 2027 e valor máximo de |UT1−UTC| de 3 600 s; revê a meta de "até 2035" da Resolução 4 da 27ª CGPM (2022), https://www.bipm.org/en/cgpm-2022/resolution-4.
- Material de curso do mesmo autor (notas citadas acima), usado como guia de referência para o vocabulário e os limiares de correção de relógio.
