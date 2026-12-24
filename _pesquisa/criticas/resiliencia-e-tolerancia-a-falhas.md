---
assunto: resiliencia-e-tolerancia-a-falhas
tipo: critica de conteudo
data: 2026-12-24
---
# Crítica: resiliencia-e-tolerancia-a-falhas

## Achados

### A01 · alta · [verificável] · `01-fundamentos-de-resiliencia-e-confiabilidade.md` › Exemplo agnóstico (pseudocódigo de verificação de teto)
- **Problema:** o comentário `teto_serie(0,9999, [0,99999]*5) = 0,9999 × 0,99995 ≈ 0,99985   # cabe em 99,99% com folga pequena` está invertido. 0,99985 < 0,9999: o teto é 99,985% e `viavel(0,9999, ...)` devolve falso. O próprio exemplo logo acima mostra o porquê: as cinco dependências a 99,999% consomem 26 dos 53 min, então o serviço próprio precisa de ~99,995% (27 min), não 99,99%.
- **Consequência:** o leitor conclui que serviço próprio a 99,99% mais cinco dependências a 99,999% cumpre meta de 99,99%; na verdade estoura o orçamento em ~50% (79 min contra 53 min por ano). É exatamente a conta que o tópico manda fazer antes de prometer meta.
- **Correção:** trocar a linha por `teto_serie(0,99995, [0,99999]*5) = 0,99995 × 0,99995 ≈ 0,99990   # cabe no limite: orçamento próprio de ~26 min/ano` e acrescentar `teto_serie(0,9999, [0,99999]*5) ≈ 0,99985   # não cabe: o próprio serviço já consome o orçamento inteiro`.
- **Fonte:** não se aplica (aritmética: 0,9999 × 0,99999^5 = 0,99985).
- **Destino:** aplicado: o exemplo usa 99,995% para o próprio serviço, que cabe no limite, e mantém 99,99% como contraexemplo que não cabe.

### A02 · baixa · [verificável] · `01-fundamentos-de-resiliencia-e-confiabilidade.md` › Aritmética de disponibilidade (regra do nove extra) e Regra 4
- **Problema:** o texto diz "com 5 a 10 dependências críticas únicas, cada uma pode consumir 1/10 a 1/20 do orçamento total" e, na frase seguinte e na regra 4, "cada uma contribuindo 1/N" / "≈ 1/N do total". As duas frações não batem (N=5 dá 1/5, não 1/10) e a regra 4 pede ao mesmo tempo "1/N" e "um nove a mais" (1/10): com N=10 e um nove a mais as dependências consomem 100% do orçamento e não sobra nada para o próprio serviço.
- **Consequência:** quem aplica a regra 4 ao pé da letra com muitas dependências fecha a conta sem orçamento próprio.
- **Correção:** declarar a partilha: "reserve parte do orçamento (por exemplo metade) para o próprio serviço; o restante dividido por N dá a cota de cada dependência crítica. Um nove a mais (1/10 cada) só fecha com até ~5 dependências; acima disso exija mais que um nove ou reduza N."
- **Fonte:** não se aplica (aritmética); a partilha metade/metade é a do exemplo do próprio tópico.
- **Destino:** aplicado: conceito e regra 4 declaram a repartição: uma parte para o próprio serviço, o restante dividido por N; o nove extra só fecha com até 5 dependências.

### A03 · baixa · [verificável] · `01-fundamentos-de-resiliencia-e-confiabilidade.md` › Cadeia defeito, erro, falha
- **Problema:** "Este assunto trata do terceiro e do segundo meio na operação: aceitar que prevenção e remoção nunca são completas". Na ordem listada, o terceiro meio é a remoção de defeitos, que a mesma frase declara insuficiente; o assunto trata de tolerância (segundo) e, no tópico 20/21, de previsão (quarto).
- **Consequência:** confusão pontual sobre o recorte do assunto.
- **Correção:** "Este assunto trata sobretudo do segundo meio (tolerância) e, na análise de modos de falha, do quarto (previsão)."
- **Fonte:** não se aplica.
- **Destino:** aplicado: o texto passa a citar o segundo meio (tolerância) e o quarto (previsão).

### A04 · baixa · [julgamento] · `04-timeouts-e-propagacao-de-prazos.md` › Exemplo agnóstico (`chamar_com_retentativa`)
- **Problema:** `se restante(prazo) < p99_9: lancar PrazoExcedido   # sem tempo útil` recusa a chamada sempre que o tempo restante é menor que o p99,9 da dependência. Por definição 99,9% das chamadas terminam antes disso; com restante entre a latência típica e o p99,9 a chamada quase sempre teria sucesso. O próprio servidor do exemplo usa o critério certo (`restante(prazo) < latencia_minima(etapa)`), e `chamar` já faz `min(timeout_tentativa, r)`.
- **Consequência:** quem copiar o laço descarta requisições viáveis justamente quando o orçamento aperta (cadeias longas, segunda tentativa), convertendo lentidão leve em erro.
- **Correção:** trocar a guarda por `se restante(prazo) <= latencia_minima(destino): lancar PrazoExcedido` e deixar o `min(timeout_tentativa, r)` de `chamar` limitar a tentativa.
- **Fonte:** não se aplica (coerência interna com a regra 8 e com `tratar`).
- **Destino:** aplicado: a tentativa só é negada quando o prazo restante não passa da latência mínima útil; corrigida a mesma regra no 05 (Decisões) e no 21 (Decisões).

### A05 · baixa · [verificável] · `05-retentativas-backoff-e-jitter.md` › Conceitos (Amplificação por camadas) e Regra 8
- **Problema:** "tentativas" e "retentativas" estão trocadas nas duas contas. "com 3 retentativas por camada em 5 camadas, a camada mais baixa recebe até 3^5 = 243" e, na regra 8, "3^5 = 243x em cinco camadas com três retentativas cada": 3 retentativas são 4 tentativas, o que daria 4^5 = 1.024; 243 vale para 3 **tentativas** por camada. Na mesma frase, "3 camadas de 3 tentativas geram 64 chamadas [...] contando a tentativa original": 64 = 4^3, isto é, 3 **retentativas** (4 tentativas) por camada. Os tópicos 03 (regra 4: "4 por camada em 3 camadas dá 64") e 04 (regra 24: "3 tentativas em 5 camadas") estão certos; o 05, que é o dono da conta, está errado nos dois sentidos.
- **Consequência:** quem calcula a "amplificação máxima de pior caso" pedida no checklist erra por um fator de (k+1)^n / k^n (4x em cinco camadas com k=3).
- **Correção:** "Se cada camada faz k tentativas (1 original + k-1 retentativas), a camada mais baixa recebe até k^n chamadas em n camadas: 3 tentativas em 5 camadas = 3^5 = 243; 4 tentativas (3 retentativas) em 3 camadas = 4^3 = 64." Ajustar a regra 8 para "três tentativas cada".
- **Fonte:** https://sre.google/sre-book/addressing-cascading-failures/ (três camadas, cada uma retentando 3 vezes, isto é 4 tentativas: 64 tentativas no banco). A Builders' Library (https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter, aberta) escreve "three retries at each layer" para chegar a 243x, ou seja, a própria fonte usa "retries" no sentido de tentativas; o tópico herdou a imprecisão. O achado fica como inconsistência interna (243 e 64 descritos com a mesma palavra para contagens diferentes), por isso severidade baixa.
- **Destino:** aplicado: a fórmula usa k tentativas (1 original + k−1 retentativas), com 3^5 = 243 e 4^3 = 64; regra 8 ajustada.

### A06 · baixa · [verificável] · `05-retentativas-backoff-e-jitter.md` › Exemplo agnóstico × Regra 13
- **Problema:** a regra 13 manda usar a espera indicada pelo servidor "como piso do backoff (somando jitter)", mas o exemplo faz `espera = max(espera, resposta.espera_indicada)`. Quando a indicação domina (caso comum em sobrecarga), todos os clientes que receberam o mesmo valor voltam no mesmo instante, sem jitter.
- **Consequência:** onda sincronizada exatamente no momento em que o servidor pediu recuo.
- **Correção:** `espera = resposta.espera_indicada + aleatorio(0, min(TETO, BASE * 2^n))` quando houver indicação.
- **Fonte:** não se aplica (coerência regra × exemplo).
- **Destino:** aplicado: a espera indicada pelo servidor vira piso somado ao jitter; circuito aberto entrou na lista de não retentáveis.

### A07 · alta · [verificável] · `06-idempotencia-conceito.md` › Exemplo agnóstico (pseudocódigo `transferir`)
- **Problema:** o débito é condicional (`atualizar conta set saldo = saldo - valor ... onde id = origem e saldo >= valor`), mas o código não verifica quantas linhas foram afetadas e segue para o crédito e para `estado='concluido'` com `status:'ok'`. Com saldo insuficiente (ou conta de origem inexistente) nada é debitado, o destino é creditado e a operação fica registrada como concluída; a repetição devolve o "ok" gravado.
- **Consequência:** o exemplo, copiado, cria dinheiro e ainda torna o erro idempotentemente permanente.
- **Correção:** após o débito, `se linhas_afetadas == 0: reverter_transação(); gravar estado='concluido' com resposta de erro de negócio (ou remover o registro) e retornar ERRO_SALDO_INSUFICIENTE`; idem para o crédito em conta inexistente.
- **Fonte:** não se aplica (execução passo a passo do pseudocódigo).
- **Destino:** aplicado: o pseudocódigo trava as duas contas em ordem fixa, confere existência e saldo antes de qualquer escrita e grava débito e crédito na mesma transação.

### A08 · alta · [verificável] · `06-idempotencia-conceito.md` › Exemplo agnóstico (reserva, falha no meio e efeito externo)
- **Problema:** três falhas no caminho de queda, que é o caso que o exemplo existe para cobrir. (1) A reserva `em_andamento` é confirmada fora da transação do efeito; se o processo morre entre a reserva e o `confirmar_transação()`, o registro fica `em_andamento` e toda repetição recebe `SINAL_EM_ANDAMENTO_RETENTAVEL` até `expira_em` (a janela inteira). O comentário diz "uma repetição posterior reabre e tenta de novo", mas o código só reabre a partir de `falho`, e nada no código grava `falho`. (2) A reabertura `falho -> em_andamento` não confere nem regrava `hash_parametros`/`expira_em`, detalhe menor. (3) `enviar_notificacao` ocorre depois do commit e fora de qualquer registro durável: queda entre o commit e o envio deixa `concluido`, a repetição devolve a resposta gravada e a notificação nunca sai, contra a regra 20 do próprio tópico ("registrar a intenção de modo durável").
- **Consequência:** operação presa por toda a janela de retenção após uma queda comum; efeito externo perdido em silêncio. O leitor conclui que o esquema de três estados basta sem prazo de posse.
- **Correção:** opção simples: fazer a reserva dentro da mesma transação do efeito (inserção com chave única; a repetição concorrente bloqueia ou falha na unicidade e a queda desfaz tudo), dispensando o estado `falho`. Se a reserva precisar ser separada: gravar `reservado_em` e permitir retomada quando `em_andamento` for mais antigo que um prazo de posse maior que o prazo da requisição. Para o efeito externo: gravar a intenção de notificação na mesma transação (tabela de saída) e enviá-la por processo que repete com `id_operacao + ':notif-1'`.
- **Fonte:** https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/ (identificador e efeitos gravados na mesma unidade atômica); o restante decorre da execução passo a passo.
- **Destino:** aplicado: reserva, efeito, resposta e intenção de notificar ficam em uma transação; a notificação sai por despachante com id fixo; conceito, regra 9, checklist e antipadrões exigem prazo de posse quando a reserva é confirmada antes.

### A09 · média · [verificável] · `06-idempotencia-conceito.md` › Regra 14 × `05-retentativas-backoff-e-jitter.md` › Regra 2
- **Problema:** 06 regra 14: "tratar erro de validação como não retentável e todos os demais erros como retentáveis no contrato idempotente"; o cliente do exemplo repete tudo que não for sucesso ou validação. 05 regra 2 lista como não retentáveis também autenticação, autorização, recurso inexistente, violação de regra de negócio e erro de programação.
- **Consequência:** seguindo o 06, o cliente repete "permissão negada" e "saldo insuficiente" até o prazo, que é carga pura e o antipadrão descrito no 05.
- **Correção:** no 06, regra 14: "classificar os erros como no tópico 05; no contrato idempotente, erro permanente (validação, permissão, regra de negócio) encerra a sequência, e só falha transitória ou resultado desconhecido é repetido com o mesmo identificador". Ajustar o comentário do cliente do exemplo.
- **Fonte:** não se aplica (contradição entre tópicos).
- **Destino:** aplicado: a regra 14 classifica os erros como o 05: erro permanente encerra, só falha transitória ou resultado desconhecido se repete; o cliente do exemplo segue a regra.

### A10 · média · [verificável] · `07-circuit-breaker.md` › Exemplo agnóstico (fechamento do circuito)
- **Problema:** `fechar()` nunca é definida e nada zera a janela ao fechar. Com `janela = 30 s` e `espera_inicial = 10 s`, as falhas que abriram o circuito continuam dentro da janela quando as 3 provas passam. A primeira chamada em FECHADO, mesmo bem-sucedida, cai em `se total(janela) >= volume_minimo e taxa_falha(janela) >= taxa_limite: abrir(...)` (ex.: 20 falhas antigas + 4 sucessos = 83%) e reabre o circuito. Como a reabertura parte de FECHADO, `espera` já voltou a `espera_inicial`, então o circuito oscila a cada ~10 s até as falhas antigas saírem da janela.
- **Consequência:** implementação copiada do exemplo produz exatamente a oscilação que o tópico lista como problema conhecido, e mantém o circuito aberto ~20 s além da recuperação.
- **Correção:** definir `função fechar(): estado = FECHADO ; limpar(janela) ; emitir_evento(estado)` e dizer no texto de Janelas que a janela é reiniciada na transição para fechado.
- **Fonte:** https://martinfowler.com/bliki/CircuitBreaker.html (o contador de falhas é zerado ao voltar para fechado); o restante é execução passo a passo.
- **Destino:** aplicado: o exemplo limpa a janela a cada mudança de estado e ignora resultado de chamada iniciada em estado anterior; o conceito de janela diz o mesmo.

### A11 · média · [verificável] · `08-bulkhead-e-isolamento-de-recursos.md` › Exemplo agnóstico (`chamar`, ramo de timeout)
- **Problema:** `senao em timeout: ... retornar c.ao_rejeitar()` trata timeout de chamada já enviada igual a rejeição na entrada. Para o compartimento `pagamento`, isso devolve `erro_rapido("pagamento_indisponivel")` depois de 800 ms de uma cobrança que pode ter sido efetuada. Os tópicos 02 (F3), 04 (regra 15) e 06 dizem que timeout é resultado desconhecido.
- **Consequência:** o usuário recebe "indisponível", tenta de novo e é cobrado duas vezes; ou o pedido é cancelado com a cobrança feita.
- **Correção:** separar os ramos: rejeição (não enviou) usa `c.ao_rejeitar()`; timeout usa `c.ao_timeout()`, que para operação com efeito colateral devolve `resultado_desconhecido` e aciona consulta de estado ou reenvio com a mesma chave de idempotência. Acrescentar `ao_timeout: resultado_desconhecido_e_reconciliar` no compartimento `pagamento`.
- **Fonte:** não se aplica (contradição com 02, 04 e 06).
- **Destino:** aplicado: `ao_estourar` separado de `ao_rejeitar`; no pagamento, timeout é resultado desconhecido a reconciliar.

### A12 · baixa · [verificável] · `08-bulkhead-e-isolamento-de-recursos.md` › Como dimensionar × Exemplo
- **Problema:** o passo 3 manda "multiplicar por 1,5 a 2"; o exemplo usa `threads: 12  # R=150/s * L=60ms = 9 -> margem ~1,3` para o compartimento crítico de pagamento.
- **Consequência:** o exemplo contradiz a regra de dimensionamento justamente no compartimento que não pode rejeitar em carga normal.
- **Correção:** `threads: 14` (margem ~1,5) ou justificar a margem menor.
- **Fonte:** não se aplica.
- **Destino:** aplicado: 14 threads, margem de cerca de 1,5.

### A13 · média · [verificável] · `09-arquitetura-celular-e-reducao-do-raio-de-impacto.md` › Exemplo agnóstico 2 (migração online de uma chave)
- **Problema:** a sequência é "1. clonar ... manter replicação; 2. travar escrita; 3. promover". Falta a condição entre 2 e 3: esperar a replicação alcançar a origem (atraso zero confirmado) antes de promover. Escritas aceitas pela origem logo antes da trava e ainda não replicadas ficam fora da cópia que vira autoritativa. Além disso o título e o checklist falam em "quatro fases" e o exemplo lista cinco passos.
- **Consequência:** perda silenciosa das últimas escritas do cliente migrado, exatamente no procedimento que a regra 10 justifica com "migração improvisada sob pressão é onde se perde dados".
- **Correção:** inserir "2b. aguardar a replicação drenar (posição do destino = posição final da origem) e verificar contagem/soma de verificação; só então promover; se não drenar dentro do prazo, destravar e reverter". Unificar a contagem de fases.
- **Fonte:** não se aplica (execução passo a passo).
- **Destino:** aplicado: a fase de promoção ganhou travar, drenar e trocar o dono, com ponto a partir do qual só se avança; seguem quatro fases.

### A14 · baixa · [verificável] · `09-arquitetura-celular-e-reducao-do-raio-de-impacto.md` › Exemplo agnóstico 1 (roteador)
- **Problema:** o comentário `// não desvia para outra: isolaria a falha` diz o contrário do pretendido: desviar para outra célula **quebraria** o isolamento (espalharia a falha).
- **Consequência:** leitura literal sugere que desviar é o que isola.
- **Correção:** `// não desvia para outra célula: desviar espalharia a falha`.
- **Fonte:** não se aplica.
- **Destino:** aplicado: comentário corrigido: desviar espalharia a falha.

### A15 · alta · [verificável] · `10-algoritmos-de-rate-limiting.md` › Exemplo agnóstico (`executar_limitado`) e Regra 6
- **Problema:** o limite de concorrência "com lease" é um contador único com TTL: `n = incrementar(chave, ttl = prazo_maximo_do_trabalho)`. Isso não recupera permissões vazadas. Se o TTL é renovado a cada incremento (o natural no pseudocódigo), sob tráfego contínuo a chave nunca expira: cada processo que morre sem decrementar deixa +1 permanente, e ao chegar a `maximo` todas as requisições passam a ser rejeitadas (e cada rejeição ainda renova o TTL). Se o TTL vale só da criação, o contador expira com trabalhos em andamento, recomeça de zero e os decrementos posteriores o levam abaixo de zero, admitindo acima do limite. A regra 6 e o antipadrão "Chaves de concorrência presas após crash → TTL/lease no contador" prometem que o TTL resolve.
- **Consequência:** limitador de concorrência que trava a chave para sempre depois de algumas quedas, ou que deixa de limitar; é o modo de falha que o tópico diz evitar.
- **Correção:** lease por permissão, não por contador: conjunto ordenado por chave com `id_da_requisição → instante_de_expiração`; a cada chegada, remover os expirados, contar os restantes e inserir o próprio id se `contagem < maximo`, tudo em uma operação atômica; ao terminar, remover o próprio id. Reescrever a regra 6: "dar prazo de validade a cada permissão (não ao contador)".
- **Fonte:** https://stripe.com/blog/rate-limiters (o limitador de requisições concorrentes do artigo usa conjunto ordenado com carimbo de tempo por requisição e remove as entradas antigas antes de contar). A implementação está no gist ligado pelo artigo, aberto: https://gist.github.com/ptarjan/e38f45f2dfe601419ca3af937fff574d (ZREMRANGEBYSCORE das entradas mais velhas que o TTL, ZCARD, ZADD com carimbo de tempo, ZREM ao terminar).
- **Destino:** aplicado: concorrência por conjunto de permissões, cada uma com prazo próprio e relógio do armazenamento; corrigidos conceito, regra 6, checklist e antipadrão.

### A16 · baixa · [verificável] · `10-algoritmos-de-rate-limiting.md` › Famílias, item 9
- **Problema:** o item chama-se "Marcadores de duas cores/três cores"; as duas normas citadas são marcadores de **três** cores, um de taxa única (RFC 2697) e um de taxa dupla (RFC 2698). Não há "duas cores" nas fontes.
- **Consequência:** termo inexistente para quem for buscar a norma.
- **Correção:** "Marcadores de três cores, de taxa única e de taxa dupla".
- **Fonte:** https://www.rfc-editor.org/rfc/rfc2697 ("A Single Rate Three Color Marker") e https://www.rfc-editor.org/rfc/rfc2698 ("A Two Rate Three Color Marker").
- **Destino:** aplicado: item renomeado para marcadores de três cores, de taxa única e de taxa dupla.

### A17 · média · [verificável] · `11-rate-limiting-como-protecao.md` › Exemplo agnóstico (lado do cliente, limitação adaptativa)
- **Problema:** o exemplo descarta localmente **antes** de contar a tentativa: `se aleatorio() < p_rejeitar: retornar erro_local(...)` vem antes de `stats.tentadas += 1`. Na fórmula da fonte, "tentadas" inclui as requisições rejeitadas localmente; é isso que mantém a razão alta enquanto o backend rejeita. Sem contar os descartes locais, com backend que aceita C e demanda R, o cliente converge para enviar √(K·R·C) em vez de K·C: para R = 100·C e K = 2, envia ~14× a capacidade em vez de 2×. O tópico 07 implementa certo (`tentativas++` antes do sorteio) e o próprio texto do 07 diz "o descarte local não conta como aceito, então a razão continua alta".
- **Consequência:** limitação adaptativa copiada do 11 quase não alivia o backend em sobrecarga forte; dois tópicos dão pseudocódigos divergentes para o mesmo algoritmo.
- **Correção:** mover `stats.tentadas += 1` para antes do sorteio (como no 07) ou remover o trecho e apontar para o 07.
- **Fonte:** https://sre.google/sre-book/handling-overload/ ("requests: the number of requests attempted by the application layer", acima da camada de limitação; e "As the client itself starts rejecting requests, requests will continue to exceed accepts"). A fórmula aparece na página como imagem e não foi conferida em texto.
- **Destino:** aplicado: `tentadas` é somada antes do sorteio, contando o descarte local.

### A18 · média · [verificável] · `11-rate-limiting-como-protecao.md` › Como derivar o valor do limite (passo 6) e Checklist "Ao revisar"
- **Problema:** "Mantenha a taxa de falso positivo (rejeitou requisição que havia capacidade para atender) em zero; qualquer valor não nulo indica limite sensível demais." Isso é critério de load shedding (a fonte é o artigo de load shedding), não de cota por chamador. O próprio tópico afirma, em "Limite nominal não é capacidade", que "um chamador acima da cota recebe erro mesmo com folga na frota" e que a soma das cotas pode exceder a capacidade. As duas afirmações não convivem.
- **Consequência:** quem segue o passo 6 afrouxa as cotas até nunca rejeitar com folga, o que elimina a justiça entre chamadores (objetivo 2) e deixa o chamador dominante ocupar a folga de todos.
- **Correção:** no 11, trocar por "para limitador por cota, medir rejeições de chamadores dentro do uso planejado (deve ser zero) e rever cotas com rejeição recorrente e folga na frota; o critério de falso positivo zero vale para o load shedding do tópico 12". Ajustar o item do checklist.
- **Fonte:** https://builder.aws.com/content/3Eun1EEyX6p2e3VYNyRLSJzLuMV/using-load-shedding-to-avoid-overload (o falso positivo zero é enunciado para o descarte por sobrecarga do servidor).
- **Destino:** aplicado: passo 6 e checklist medem rejeição de quem está dentro do uso planejado; falso positivo zero por capacidade ficou com o load shedding.

### A19 · baixa · [julgamento] · `11-rate-limiting-como-protecao.md` › Exemplo agnóstico (`identidade_barata`)
- **Problema:** `chave = identidade_barata(req)   # credencial verificada de forma leve`, antes da autenticação completa. Não diz o que a verificação leve precisa garantir. Se a chave for uma identidade apenas declarada (cabeçalho, identificador sem prova), um terceiro consome a cota de outro chamador, caso que a regra 4 chama de "pior".
- **Consequência:** negação de serviço dirigida a um cliente específico usando o próprio limitador.
- **Correção:** comentar: "a verificação leve deve ser não forjável (assinatura ou resumo da credencial conferido em cache local); identidade não comprovada cai no bucket anônimo".
- **Fonte:** não se aplica.
- **Destino:** aplicado: a identidade leve precisa ser não forjável; a não comprovada cai no limite `anonimo`, que agora é usado no consumo.

### A20 · baixa · [verificável] · `12-load-shedding.md` › Conceitos (fila boa e ruim), Decisões (1ª linha) × Exemplo agnóstico
- **Problema:** o texto diz que "o indicador é o atraso mínimo observado numa janela, não o médio" e a tabela manda usar "atraso de fila (mínimo numa janela de ~1 s ou ~2000 requisições)", mas o exemplo decide com `se janela.atraso_medio > ALVO_ATRASO`. A janela de 1 s ou 2.000 requisições e o alvo de 20 ms vêm do estudo de microsserviços citado, que usa o atraso **médio**; o mínimo por janela é do controle de atraso de fila (alvo 5 ms, intervalo 100 ms). A tabela mistura os dois. O exemplo também não zera `histograma` ao fim da janela e omite `retornar` depois de `aceitar_direto`, de `rejeitar(req, "PRAZO_VENCIDO")` e de `devolver_a_fila_ou_rejeitar`, de modo que a requisição de saúde e a expirada seguem para a fila e a devolvida é processada.
- **Consequência:** implementações diferentes conforme a seção lida; com média e alvo de 20 ms o disparo é mais tardio que com mínimo; os retornos ausentes anulam as três guardas.
- **Correção:** declarar as duas variantes com seus parâmetros (média em janela de 1 s/2.000 requisições com alvo ~20 ms; mínimo em intervalo de ~100 ms com alvo ~5 ms) e alinhar o exemplo a uma delas; acrescentar os `retornar` e `histograma.zerar()` no fim da janela.
- **Fonte:** https://ar5iv.labs.arxiv.org/html/1806.04075 (tempo médio de espera em fila, janela de 1 s ou 2.000 requisições, limiar 20 ms); https://en.wikipedia.org/wiki/CoDel (atraso mínimo no intervalo, alvo 5 ms, intervalo 100 ms).
- **Destino:** aplicado: as duas variantes (média e mínimo) foram separadas com seus parâmetros; o exemplo declara a média; também corrigidos retornos ausentes, contagem em andamento e reinício da janela.

### A21 · baixa · [verificável] · `13-degradacao-graciosa-e-fallbacks.md` › Exemplo agnóstico (`resumo_conta`)
- **Problema:** `medir("resposta_degradada", bloco = bloco.nome, motivo = r.motivo)` está fora dos ramos de falha: é emitida para todo bloco, inclusive quando `r.ok`. A métrica que a regra 5 exige ("quantas respostas saíram degradadas") passa a contar 100% das respostas.
- **Consequência:** alerta de proporção de degradadas inútil (sempre no teto), que é o "fallback silencioso" que o tópico manda evitar.
- **Correção:** mover a chamada para dentro dos dois ramos `senao` (cópia e omissão), com `tipo = "copia" | "omitido"`.
- **Fonte:** não se aplica.
- **Destino:** aplicado: a métrica só é emitida nos ramos degradados, com o tipo (cópia ou omitido).

### A22 · média · [verificável] · `18-arquitetura-multi-regiao.md` › Exemplo agnóstico (`tratar`) × Residência de dados e Regra 13
- **Problema:** o exemplo declara `tabela conta(...)  # dado regional: gravado só na regiao_origem` e, para leituras comuns, faz `processar_local(req)  # leitura de réplica local` em qualquer região. O tópico define dado regional como "fixo a uma jurisdição" e a regra 13 manda fixar dados **e processamento**, incluindo caches e réplicas. Ler `conta` de réplica local em região de outra jurisdição pressupõe que o dado foi replicado para lá. A coluna `jurisdicao` existe em `usuario_regiao`, mas `tratar` não a consulta; só `escolher_regiao` filtra por jurisdição, e só quando `req.jurisdicao_fixa`.
- **Consequência:** quem copia o exemplo replica dado com residência obrigatória para todas as regiões, a violação que a regra 14 chama de irreversível.
- **Correção:** em `tratar`: `se dado_regional(req) e jurisdicao(REGIAO_LOCAL) != usuario.jurisdicao: encaminhar(origem, req)`; comentar que só dados globais (ou regionais da mesma jurisdição) têm réplica local, e renomear o comentário de `conta` para deixar claro se ela é fixa por jurisdição ou apenas tem dono de escrita.
- **Fonte:** não se aplica (contradição exemplo × regra 13 do mesmo tópico).
- **Destino:** aplicado: dado regional fora da jurisdição é encaminhado à origem, sem leitura nem réplica local.

### A23 · média · [verificável] · `18-arquitetura-multi-regiao.md` › Exemplo agnóstico (`evacuar`)
- **Problema:** a evacuação termina com `promover_particoes_de_escrita(R) conforme política`, sem os dois passos que tornam a promoção segura: (a) impedir que R continue aceitando escrita das suas partições (as outras regiões ainda fazem `encaminhar(origem, req)` para R até o mapa mudar) e (b) esperar a replicação de R alcançar o destino antes de promover. O texto diz que ativo-passivo usa replicação assíncrona (RPO > 0), então promover direto perde as escritas em trânsito mesmo numa evacuação planejada, em que perda zero é possível; sem (a) há dois escritores para a mesma partição durante a troca, contra a regra 5 ("um único caminho de escrita por partição").
- **Consequência:** perda ou divergência de dados no exercício mensal que o próprio exemplo agenda.
- **Correção:** substituir a linha por: `para cada partição de R: bloquear escrita em R (cerca); aguardar replicação drenar até o destino; promover no destino (mesma jurisdição); atualizar usuario_regiao; só então liberar escrita`. Referenciar as regras 22 e 23 do tópico 16.
- **Fonte:** não se aplica (execução passo a passo; coerência com `16-deteccao-de-falhas-e-failover.md`, regras 22 a 24).
- **Destino:** aplicado: a promoção por partição bloqueia a escrita, drena, promove com época nova e só então libera; caso de região já morta anotado.

### A24 · média · [verificável] · `17-recuperacao-rapida-e-software-crash-only.md` › Regra 1, Conceitos (Software crash-only) e Checklist × `infraestrutura-e-runtime/11-desligamento-gracioso.md`
- **Problema:** a regra 1 manda "tratar a queda abrupta como o único modelo de parada", o conceito diz "não existe caminho de desligamento limpo separado" e o checklist pede "uma única operação de parar (externa)". O tópico 11 de infraestrutura-e-runtime tem 33 regras, várias DEVE, exigindo o contrário no dia a dia: tratar o sinal de término, sinalizar não pronto, drenar requisições em voo, devolver mensagens, liberar locks. A conciliação existe, mas só numa nota minoritária do 17 ("o caminho limpo só vale como otimização opcional, nunca como requisito de correção") e numa linha de antipadrão; as regras normativas dos dois assuntos, lidas ao pé da letra, se contradizem.
- **Consequência:** quem aplica o 17 literalmente encerra instâncias sem drenagem em toda implantação e produz erro visível ao cliente; quem aplica o 11 sem o 17 passa a depender do desligamento limpo para correção.
- **Correção:** reescrever a regra 1: "DEVE garantir correção (nenhum dado perdido ou corrompido) sob queda abrupta em qualquer instante; o desligamento gracioso de `infraestrutura-e-runtime/11` continua obrigatório como otimização de disponibilidade em paradas planejadas, e nunca pode ser requisito de correção". Ajustar o item de checklist no mesmo sentido.
- **Fonte:** não se aplica (contradição entre assuntos).
- **Destino:** aplicado: queda abrupta é requisito de correção; o desligamento gracioso segue obrigatório em parada planejada, com link; conceito, regra 1, nota e checklist alinhados.

### A25 · baixa · [julgamento] · `17-recuperacao-rapida-e-software-crash-only.md` › Exemplo agnóstico (`apto()`) e `18-arquitetura-multi-regiao.md` › Exemplo agnóstico (`escolher_regiao`)
- **Problema:** no 17, `apto(): retornar dependencias_conectadas() e ...` é usada tanto para liberar a instância na partida quanto como verificação contínua que a retira de rotação, sem dizer se "dependências conectadas" é estado local (pool aberto) ou alcance de dependência compartilhada. No 18, `candidatas = regioes onde saudavel[r] e capacidade_livre[r] > limite` não tem comportamento definido quando o conjunto fica vazio por saúde (todas as regiões reprovam ao mesmo tempo). O tópico 16 (regras 15 e 16) e `infraestrutura-e-runtime/10` (regras 8 e 11) pedem, para esse caso, não incluir dependência compartilhada na decisão de remoção e falhar aberto.
- **Consequência:** lido da forma mais direta, uma dependência compartilhada lenta reprova `apto()` em toda a frota, ou todas as regiões no roteador, e uma degradação parcial vira indisponibilidade total.
- **Correção:** no 17, separar aptidão de partida (dependências conectadas uma vez, antes de `declarar_apto`) de aptidão contínua (só condições locais) e apontar para as regras 15 e 16 do 16. No 18, acrescentar ao roteador: `se candidatas vazio por saúde: manter a última distribuição conhecida (falhar aberto) e alertar`.
- **Fonte:** não se aplica (coerência com o tópico 16 e com `infraestrutura-e-runtime/10`).
- **Destino:** aplicado: `apto()` usa só condições locais; o roteador falha aberto quando todas as regiões permitidas reprovam, sem sair da jurisdição.

### A26 · baixa · [verificável] · `19-recuperacao-de-desastre-rto-e-rpo.md` › Exemplo agnóstico (ficha de `pagamentos`) × Regra 6
- **Problema:** a ficha declara `corrupcao_logica: ... rto 4h / rpo 15m`. A regra 6 diz que o RPO real de corrupção lógica é a distância entre o erro e a descoberta, e que erros silenciosos "podem ter semanas". Um RPO de 15 minutos só vale se a corrupção for detectada em até 15 minutos, e a ficha não registra essa premissa nem o mecanismo de detecção.
- **Consequência:** o leitor copia um RPO de corrupção igual à granularidade da cópia pontual, que é o erro que a regra 6 tenta evitar.
- **Correção:** anotar na ficha: `rpo 15m (granularidade da cópia) + tempo de detecção; meta de detecção: <valor>, por validação contínua de invariantes`, ou trocar o valor por algo coerente com a detecção assumida.
- **Fonte:** não se aplica (coerência exemplo × regra 6).
- **Destino:** aplicado: a ficha declara o RPO de 15 min mais o tempo de detecção, com meta de detecção.

### A27 · alta · [verificável] · `21-analise-de-modos-de-falha-e-composicao-de-padroes.md` › Regra 13 e Decisões ("Retentativa e circuito ambos desejados") × `07-circuit-breaker.md` › Regra 7
- **Problema:** a justificativa da regra 13 é falsa: "o bulkhead e o disjuntor ficam por fora da retentativa quando se quer que cada tentativa conte contra o limite". Um disjuntor por fora da retentativa vê um resultado por operação lógica (depois de esgotadas as tentativas), não um por tentativa; um bulkhead por fora segura uma única vaga durante todas as tentativas e as esperas de backoff. Para cada tentativa contar, o padrão precisa estar por dentro da retentativa. Com base nessa frase, o 21 prescreve como DEVE "circuit breaker → retentativa" (disjuntor por fora), e o 07, regra 7, prescreve como DEVE o oposto, com o mesmo objetivo: "posicionar a retentativa *fora* (acima) do disjuntor para que cada tentativa seja contabilizada". A nota minoritária do 21 só admite variação de posição para o bulkhead, não para o disjuntor.
- **Consequência:** o disjuntor composto pelo 21 recebe k vezes menos amostras e abre mais tarde do que o leitor espera; a vaga do bulkhead fica presa enquanto o chamador dorme. Quem lê os dois tópicos recebe duas ordens obrigatórias e incompatíveis.
- **Correção:** corrigir a frase ("por dentro da retentativa, cada tentativa conta contra o limite e alimenta o disjuntor; por fora, conta a operação inteira") e alinhar a regra 13 e a linha de Decisões ao 07: retentativa com orçamento por fora do disjuntor, com "circuito aberto" e "bulkhead cheio" como erros não retentáveis (a regra 15 já diz isso). Se a variante "disjuntor por fora" for mantida, declará-la como alternativa e dizer o que ela muda.
- **Fonte:** https://resilience4j.readme.io/docs/getting-started-3 (ordem padrão dos aspectos: "Retry ( CircuitBreaker ( RateLimiter ( TimeLimiter ( Bulkhead ( Function ) ) ) ) )"; usada aqui só para a relação retentativa por fora do disjuntor). O restante é lógica de composição e contradição entre tópicos.
- **Destino:** aplicado: ordem única no 07 (regra 7) e no 21 (regra 13, Decisões e exemplo): retentativa por fora, bulkhead e disjuntor por dentro. A ordem inversa ficou como posição minoritária nos dois, com a condição em que vale.

### A28 · média · [verificável] · `21-analise-de-modos-de-falha-e-composicao-de-padroes.md` › Exemplo agnóstico (`cobrar`)
- **Problema:** percorrendo o pseudocódigo: (a) `vaga = bulkhead_pagamento.obter(...)` nunca é liberada, em nenhum caminho (sucesso, exceção ou fallback), e fica retida durante `dormir(backoff...)`; (b) `circuito_pagamento.aberto()` é consultado uma única vez antes do laço, enquanto `circuito.registrar_falha()` roda a cada tentativa: se o circuito abre na primeira falha, as tentativas 2 e 3 saem do mesmo jeito, o que desmente a regra 13 ("um circuito aberto interrompa as tentativas"); (c) depois da terceira falha o código ainda consome orçamento, dorme o backoff e sai do laço sem lançar nem retornar; `ErroFinal`, capturado abaixo, nunca é lançado.
- **Consequência:** copiado como está, o bulkhead esgota as vagas depois de poucas chamadas e passa a rejeitar tudo; o exemplo não demonstra a ordem que o tópico prescreve.
- **Correção:** envolver o corpo em `tentar ... finalmente: vaga.liberar()` (ou adquirir a vaga por tentativa, conforme a ordem escolhida em A27); consultar o circuito no início de cada iteração; trocar o fim do laço por `se tentativa == MAX_TENTATIVAS: lançar ErroFinal` antes de consumir orçamento e dormir.
- **Fonte:** não se aplica (execução passo a passo).
- **Destino:** aplicado: exemplo reescrito na ordem da regra 13: vaga liberada em todos os caminhos e não retida no backoff, disjuntor consultado e alimentado a cada tentativa, erro permanente sem fallback.

### A29 · média · [verificável] · `17-recuperacao-rapida-e-software-crash-only.md` › Exemplo agnóstico (`supervisionar`) × Regra 6
- **Problema:** a política é `max_reinicios = 5 em janela de 60 s` com atraso `min(1 s × 2^tentativas, 60 s)`, em que `tentativas` é a contagem de quedas na janela. Para uma unidade que cai logo ao partir, os atrasos nominais são 2, 4, 8, 16 e 32 s: as quedas ocorrem em t = 0, 2, 6, 14, 30 e 62 s. Na sexta queda (t = 62 s) a primeira já saiu da janela de 60 s, a contagem é 5 e `tentativas > max_reinicios` é falso. Depois disso a contagem cai (em t = 94 s há 2 quedas na janela) e o ciclo recomeça. Se a contagem não incluir a queda corrente, o resultado é o mesmo (quedas em 0, 1, 3, 7, 15, 31, 63 s; nunca mais de 5 na janela). O limite só estoura quando o jitter de −25% encurta a soma dos atrasos para menos de 60 s, e nunca estoura se a unidade roda alguns segundos antes de cair.
- **Consequência:** o supervisor do exemplo reinicia para sempre sem escalar nem alertar, o laço de reinício que a regra 6 e o checklist ("laço de reinício para sozinho ao atingir o limite e gera alerta") mandam impedir.
- **Correção:** desacoplar o limite do atraso: contar reinícios consecutivos sem período estável (zerar só depois de a unidade ficar saudável por um tempo mínimo) e escalar ao passar de `max_reinicios`; ou usar janela bem maior que a soma dos atrasos (por exemplo 5 reinícios em 10 min).
- **Fonte:** não se aplica (execução passo a passo).
- **Destino:** aplicado: conta reinícios consecutivos sem período estável; regra 6 explica por que janela curta nunca estoura.

### A30 · baixa · [verificável] · `19-recuperacao-de-desastre-rto-e-rpo.md` › Exemplo agnóstico (Verificação contínua entre exercícios)
- **Problema:** `a_cada_hora: alerta se defasagem_de_replicacao > rpo * 0.5` convive, no mesmo exemplo, com níveis de `rpo: "1 min"` (N1) e `"5 min"` (N2). Uma checagem horária deixa a replicação até 59 minutos acima do RPO sem alarme.
- **Consequência:** o RPO de 1 minuto do sistema de pagamentos do exemplo pode estar violado por quase uma hora quando o desastre ocorre, contra a regra 19 (verificação contínua de "replicação dentro do RPO").
- **Correção:** trocar por avaliação contínua: `continuo (intervalo <= rpo / 4): alerta se defasagem_de_replicacao > rpo * 0.5`.
- **Fonte:** não se aplica (coerência interna do exemplo).
- **Destino:** aplicado: verificação contínua, com intervalo de no máximo um quarto do RPO.

## Cobertura

| Tópico | Lido por inteiro | Achados |
|---|---|---|
| INDICE.md | sim | sem achados |
| 01-fundamentos-de-resiliencia-e-confiabilidade | sim | A01, A02, A03 |
| 02-modos-de-falha-em-sistemas-distribuidos | sim | sem achados |
| 03-falhas-em-cascata-sobrecarga-e-metaestabilidade | sim | sem achados |
| 04-timeouts-e-propagacao-de-prazos | sim | A04 |
| 05-retentativas-backoff-e-jitter | sim | A05, A06 |
| 06-idempotencia-conceito | sim | A07, A08, A09 |
| 07-circuit-breaker | sim | A10 (e A27, pela contradição com o 21) |
| 08-bulkhead-e-isolamento-de-recursos | sim | A11, A12 |
| 09-arquitetura-celular-e-reducao-do-raio-de-impacto | sim | A13, A14 |
| 10-algoritmos-de-rate-limiting | sim | A15, A16 |
| 11-rate-limiting-como-protecao | sim | A17, A18, A19 |
| 12-load-shedding | sim | A20 |
| 13-degradacao-graciosa-e-fallbacks | sim | A21 |
| 14-estabilidade-estatica-e-planos-de-controle-e-de-dados | sim | sem achados |
| 15-redundancia-e-dominios-de-falha | sim | sem achados |
| 16-deteccao-de-falhas-e-failover | sim | sem achados (usado como referência em A23 e A25) |
| 17-recuperacao-rapida-e-software-crash-only | sim | A24, A25, A29 |
| 18-arquitetura-multi-regiao | sim | A22, A23 (e A25) |
| 19-recuperacao-de-desastre-rto-e-rpo | sim | A26, A30 |
| 20-chaos-engineering | sim | sem achados |
| 21-analise-de-modos-de-falha-e-composicao-de-padroes | sim | A27, A28 |

Assuntos vizinhos conferidos por busca dirigida (não lidos por inteiro): `apis-e-contratos/18` (429 para cota, coerente com a nota do 11; sem repetição de algoritmos), `observabilidade-e-operacao/12` (43 min para 99,9% em 30 dias e teto de 99,7% com três dependências, coerentes com o 01), `escalabilidade-e-performance/02` (hedging com orçamento e cancelamento, coerente com o 04), `infraestrutura-e-runtime/10` e `11` (contradição registrada em A24; coerência cobrada em A25).

Fontes abertas nesta revisão: SRE book (Handling Overload, Addressing Cascading Failures), Resilience4j (ordem dos aspectos), Stripe (artigo e gist do limitador), RFC 2697 e RFC 2698, Fowler (CircuitBreaker), DAGOR (ar5iv), CoDel (Wikipedia), Builders' Library (load shedding, APIs idempotentes, timeouts e retentativas). Os demais achados se sustentam em aritmética, execução passo a passo ou contradição interna.

## Temas ausentes do Atlas

- **Ciclos no grafo de chamadas em tempo de requisição** (serviço A chama B que volta a chamar A; limite de saltos ou de profundidade propagado na requisição). A busca em `assuntos/` por "ciclo de chamadas", "chamada circular", "profundidade de chamada" e "limite de recursão" encontra uma única ocorrência, fora deste assunto. O 19 trata dependência circular só na recuperação; o 03 e o 21 não tratam o laço de chamadas como modo de falha em cascata.

Não encontrei outro tema ausente: contrapressão, trabalho constante, limite adaptativo de concorrência, coalescência, token de cerca, quarentena de entrada venenosa e métodos formais aparecem neste assunto ou em vizinhos.

## Veredito

Assunto de qualidade alta nos conceitos, regras e tabelas de decisão: a aritmética de disponibilidade, de reserva por domínio, de shuffle sharding e de GCRA confere, e os tópicos 02, 03, 14, 15, 16 e 20 não têm achados. Os problemas se concentram nos exemplos em pseudocódigo, que não resistem à execução passo a passo, e em contradições entre tópicos (06 × 05, 21 × 07, 17 × infraestrutura-e-runtime/11).

Os três problemas mais importantes:

1. **Pseudocódigo de idempotência que perde ou duplica dinheiro** (A07, A08): crédito sem conferir o débito condicional, e reserva `em_andamento` fora da transação que trava a chave para sempre.
2. **Ordem de composição retentativa × circuit breaker contraditória entre o 07 e o 21** (A27, A28), com justificativa invertida no 21 e exemplo que vaza a vaga do bulkhead.
3. **Limitador de concorrência com contador único e TTL** (A15): não recupera vagas vazadas, e a regra 6 do tópico 10 afirma que recupera.

Total: 30 achados (5 de severidade alta, 11 média, 14 baixa).
