---
assunto: concorrencia-e-estado
tipo: critica de conteudo
data: 2026-12-24
---
# Crítica: concorrencia-e-estado

## Achados

### A01 · média · [verificável] · `02-condicoes-de-corrida.md` › Exemplo agnóstico (laço de repetição com `gravaSe`)
- **Problema:** o texto oferece o laço `lêComVersão` / `gravaSe` como substituto "se o armazenamento não oferecer unidade atômica com condição". O laço protege só o saldo. Ele descarta a inserção única de `resgate` por `pedidoId` e a invariante "débito e registro existem juntos", que são os pontos (2) e (3) da versão corrigida logo acima.
- **Consequência:** quem copiar o laço num armazenamento sem transação debita duas vezes em duplo clique ou retry, exatamente o requisito que o exemplo declara ("debitado uma única vez por pedido").
- **Correção:** completar o laço: gravar primeiro o registro de resgate com "insere se ausente" por `pedidoId` em estado `PENDENTE` (duplicata devolve o resultado existente), depois o débito condicional por versão, depois marcar `CONCLUIDO`; registro `PENDENTE` órfão é retomado ou compensado. Ou dizer explicitamente que o laço cobre só a atualização perdida e que a unicidade por pedido continua obrigatória.
- **Fonte:** não se aplica (leitura do próprio pseudocódigo).
- **Destino:** aplicado: saldo e pedidos aplicados ficam no mesmo registro, gravados por uma só escrita condicional; repetição devolve OK. Não usei `PENDENTE` → débito → `CONCLUIDO`: após queda entre débito e marcação não se sabe se o débito ocorreu

### A02 · média · [verificável] · `04-modelos-de-concorrencia.md` › Exemplo agnóstico (ator `Account`)
- **Problema:** seguindo o pseudocódigo: (a) `Charge` guarda só `state.pending = msg_id`; `AuthorizeResult` usa `pending_amount`, que nunca foi armazenado. (b) `Charge` não tem `seen(msg_id)`, mas os "Pontos a observar" afirmam "idempotência por `msg_id` porque a entrega pode duplicar": um `Charge` reentregue depois de concluído cobra de novo. (c) `AuthorizeResult` não limpa `pending`, e `Timeout` testa só `pending == msg_id`, não o `status`: um `Timeout` que chega depois do sucesso põe `IDLE` e envia um segundo `Result(timeout)` contraditório. (d) `Timeout` trata resultado desconhecido como falha: a autorização pode ter sido concedida no serviço externo e a resposta tardia é descartada, ficando autorização sem débito e sem estorno.
- **Consequência:** o exemplo que deveria mostrar "estado explícito em vez de reentrância" ensina cobrança duplicada e resposta dupla, justamente os erros que o tópico diz evitar.
- **Correção:** guardar `pending = {msg_id, amount}`; aplicar `seen(msg_id)` em `Charge`; em `AuthorizeResult` limpar `pending` e registrar `msg_id` como visto; em `Timeout` exigir `status == AWAITING_AUTH e pending.msg_id == msg_id`; no estouro, ir para um estado `DESCONHECIDO` que consulta ou cancela a autorização com a mesma chave em vez de responder falha.
- **Fonte:** não se aplica (leitura do próprio pseudocódigo).
- **Destino:** aplicado: `pending` guarda `msg_id`, valor e cliente; `Charge` deduplica; `Timeout` leva a `UNKNOWN` e repete a autorização com a mesma chave enquanto ela vale, depois alerta; resposta tardia é aceita

### A03 · alta · [verificável] · `12-locks-distribuidos-leases-e-fencing-tokens.md` › Exemplo agnóstico (`escrever` do recurso protegido)
- **Problema:** a verificação do token é `maior = ler(...)`; `se token < maior: rejeitar`; `gravar(...)`; `gravar(maior_token, token)` dentro de "transação". Isso é verificar-depois-agir. Em isolamento padrão de banco relacional (leitura confirmada) duas escritas concorrentes com tokens 33 e 34 leem `maior = 32`, as duas passam, e se a de 33 confirmar por último o valor antigo vence e `maior_token` regride para 33. A regra 4 do próprio tópico exige "na mesma operação atômica"; o exemplo não cumpre.
- **Consequência:** a cerca falha exatamente no caso para o qual existe (dono antigo e dono novo escrevendo ao mesmo tempo). Quem copiar o exemplo acredita ter proteção de correção e não tem.
- **Correção:** trocar por escrita condicional de um comando: `afetadas = atualizar meta definir maior_token = :token onde nome_lock = :nome e maior_token <= :token`; `se afetadas == 0: rejeitar(TOKEN_ANTIGO)`; a gravação do dado vai na mesma transação. Alternativa: declarar que a transação precisa ser serializável ou travar a linha de meta antes de ler.
- **Fonte:** não se aplica (leitura do pseudocódigo; a regra violada é a 4 do próprio arquivo e a regra-núcleo 3 do INDICE).
- **Destino:** aplicado: exemplo usa `UPDATE` condicional em `cerca` antes de gravar o dado, na mesma transação, com inserção da linha se ausente; regra 4 e explicação da intercalação 33/34 ajustadas

### A04 · média · [verificável] · `12-locks-distribuidos-leases-e-fencing-tokens.md` › Exemplo agnóstico (`trabalhar`)
- **Problema:** `limite_local = t0 + prazo - margem` é calculado uma vez na aquisição e nunca é atualizado quando `renovar(...)` tem sucesso. O laço aborta em `relogio_monotonico() >= limite_local` aos ~30 s menos a margem, com qualquer número de renovações bem-sucedidas. A renovação não tem efeito no lado do dono.
- **Consequência:** trabalho mais longo que um prazo sempre aborta; quem "consertar" removendo a checagem local perde a regra 7.
- **Correção:** na renovação, `t1 = relogio_monotonico()` antes do pedido e, se `ok`, `limite_local = t1 + prazo - margem`.
- **Fonte:** não se aplica.
- **Destino:** aplicado: só renovação confirmada estende `limite_local`, contado do início do pedido; sem resposta, o limite não avança; item no checklist

### A05 · média · [julgamento] · `12-locks-distribuidos-leases-e-fencing-tokens.md` › Regras, regra 5
- **Problema:** "DEVE rejeitar também token igual quando a operação não é idempotente por dono [...] Porque: duas concessões nunca compartilham token; igual significa o mesmo dono." O porquê contradiz a regra: se igual é sempre o mesmo dono, a cerca não tem o que rejeitar. No exemplo do mesmo arquivo o dono faz vários `recurso.escrever(chave, valor, token)` com o mesmo token; rejeitar igual quebraria o segundo passo. Repetição de operação não idempotente é problema de chave de idempotência por operação, não de cerca.
- **Consequência:** implementação que rejeita `<=` trava o próprio dono legítimo; implementação que tenta "aceitar igual só para a mesma operação" mistura dois mecanismos sem dizer como.
- **Correção:** "DEVE rejeitar token menor e aceitar token igual. Repetição do mesmo dono em operação não idempotente DEVE ser tratada por identificador de operação, separado do token."
- **Fonte:** https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html (aberta: o artigo descreve só a rejeição de token menor que o já processado e não trata token igual). Contradição interna: o exemplo do tópico 16 usa `WHERE ... token_cerca <= :meu_token`, que aceita token igual.
- **Destino:** aplicado: regra 5 aceita token igual e manda a repetição para identificador de operação; tópicos 13 e 16 usam a mesma comparação

### A06 · média · [julgamento] · `12-locks-distribuidos-leases-e-fencing-tokens.md` › Conceitos (token de cerca) e Nota (limite do token)
- **Problema:** o texto afirma "mesmo que dois processos acreditem ser donos, a escrita do antigo é recusada" e "o token impede escritas novas do dono antigo". Isso só vale depois que o recurso viu o token maior. Entre a concessão ao dono novo (34) e a primeira escrita dele, uma escrita atrasada do antigo (33) é aceita, pois 33 ≥ maior (32). Se o dono novo já leu o estado, grava por cima sem tê-la visto. Falta também dizer o escopo do `maior_token`: o exemplo usa `chave_meta` sem definir se é por chave gravada ou por lock; se for por chave, o dono antigo escreve livremente em chaves que o novo ainda não tocou.
- **Consequência:** lock de correção com token implementado como no texto ainda admite atualização perdida na troca de dono.
- **Correção:** acrescentar regra: "o `maior_token` é guardado por escopo do lock (mesmo nome do lock), não por chave; o dono novo DEVE registrar seu token no recurso antes de ler o estado que vai alterar (primeira operação sob o lock), ou toda escrita DEVE ser condicional também na versão do dado lido". Ajustar a nota de limite.
- **Fonte:** não se aplica (rastreio do protocolo).
- **Destino:** aplicado: token guardado por lock (regra 4); regra 23 nova: registrar o token antes de ler ou condicionar à versão lida; conceito, nota, checklist e exemplo (`assumir`) ajustados

### A07 · média · [verificável] · `13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md` › Exemplo agnóstico (`rodarPosto` / `renovar`)
- **Problema:** (a) a renovação roda em `tarefaRenovacao = executarJunto(renovar(...))`, um laço `dormir(INTERVALO); armazem.renovar(...)` sem nenhuma ligação com o progresso de `trabalho`. É o antipadrão que o próprio tópico proíbe na regra 10, no checklist ("não a uma tarefa de fundo independente") e na tabela de antipadrões: se `trabalho` travar, o lease é renovado para sempre e ninguém assume. (b) `posse.valido_ate` só é atribuído dentro de `renovar`, depois do primeiro `dormir(INTERVALO)`; nos primeiros 10 s `temposRestante(posse)` lê um campo indefinido. (c) `posse.valido_ate` é escrito por uma tarefa e lido por outra sem sincronização declarada. (d) `armazem.renovar` não tem prazo: se pendurar, `aguardar(tarefaRenovacao)` no `finalmente` pendura junto.
- **Consequência:** o exemplo de referência do tópico reproduz o líder travado que segura o posto e deixa a checagem de margem sem valor inicial.
- **Correção:** medir `t0` antes de `armazem.adquirir` e iniciar `posse.valido_ate = t0 + PRAZO`; renovar a partir do laço de trabalho (entre unidades) ou fazer a tarefa de renovação parar quando a idade do último progresso passar de um limite; `valido_ate` como variável atômica; prazo na chamada de renovação.
- **Fonte:** não se aplica (contradição interna: regra 10, checklist e antipadrões do mesmo arquivo; regra 12 do tópico 12).
- **Destino:** aplicado: renovação feita pelo próprio trabalho (`manterPosse`), com prazo na chamada; `valido_ate` nasce na aquisição; token registrado antes da leitura; checkpoint recusado encerra o líder; sem progresso repetido, cede o posto

### A08 · média · [verificável] · `13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md` › Exemplo agnóstico (variante com partições) e seção "Divisão e redistribuição de partições"
- **Problema:** `vivos = donosDistintos(leases onde nao expirado)` e `alvo = teto(total / max(1, |vivos|))`. A instância que ainda não tem lease não entra em `vivos`. Conta: 10 partições, A sobe primeiro: `vivos = {}`, alvo = 10, A pega as 10. B sobe: `vivos = {A}`, alvo = 10, não há livres, `existeDonoAcimaDoAlvo(leases, 10)` é falso. B nunca recebe partição. Com A = 5, B = 5 e C entrando: alvo = teto(10/2) = 5, ninguém acima de 5, C fica com zero.
- **Consequência:** o algoritmo produz o antipadrão que a tabela do mesmo tópico lista ("uma instância acumula todas as partições ao subir primeiro") e a escala horizontal não acontece.
- **Correção:** `vivos = donosDistintos(...) ∪ {eu}`. Com isso, no caso A = 10 e B entrando, alvo = 5 e B toma uma por ciclo. Dizer também que com `teto` o equilíbrio final pode ficar desigual (10 partições, 3 instâncias: 4, 4, 2) e que isso é aceito pela histerese.
- **Fonte:** não se aplica (conta refeita).
- **Destino:** aplicado: `vivos` inclui a própria instância; a tomada ocorre enquanto a diferença para o maior dono for de duas ou mais, o que leva 10 partições e 3 instâncias a 4, 3, 3 (a histerese antiga deixaria 5, 5, 0); texto e exemplo ajustados, com renovação atrelada ao progresso

### A09 · alta · [verificável] · `05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md` › Regras, regra 12
- **Problema:** "Se for inevitável, usar pool distinto para cada nível de dependência ou **fila de tamanho ilimitado só para essa relação**". Fila ilimitada não evita o deadlock por fome de threads. Rastreio: pool fixo de 2 threads, fila ilimitada; duas tarefas pai ocupam as 2 threads, cada uma submete a filha e espera; as filhas ficam na fila para sempre. O que evita é pool (número de threads) ilimitado ou grande o bastante, não fila ilimitada. A frase também contradiz as regras 5 e 20 do mesmo tópico (nunca fila ilimitada).
- **Consequência:** quem seguir a regra mantém o deadlock e ainda ganha uma fila sem limite.
- **Correção:** "Se for inevitável, usar pool distinto para cada nível de dependência ou reescrever em continuação (não esperar, encadear)." Retirar a opção da fila ilimitada. Se quiser registrar a alternativa da fonte, ela é "pool sem limite de threads com entrega direta", com o custo que a regra 20 já descreve.
- **Fonte:** https://dan-chow.github.io/notes/Java_Concurrency_in_Practice/Ch08_Applying_Thread_Pools.html (aberta; resumo do cap. 8 citado pelo próprio tópico): "submitting tasks that depend on other tasks risks deadlock unless the pool is unbounded" e "unless you can guarantee that the pool is large enough". Fala de pool, não de fila.
- **Destino:** aplicado: fila ilimitada retirada da regra 12, com o porquê de a fila não resolver

### A10 · baixa · [julgamento] · `05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md` › Dimensionamento e Exemplo agnóstico
- **Problema:** a fórmula `N_núcleos × U × (1 + W/C)` supõe que o pool tem os núcleos só para si; o texto não declara isso. O exemplo cria no mesmo processo `pool_cpu = NUCLEOS` (alvo de 100% de CPU) e `pool_bloq` calculado com `U = 0,8` sobre os mesmos núcleos, além do laço de eventos. Outro detalhe do exemplo: a "verificação por simulação" fala em chamada "demorando 30 s", mas a chamada tem `tempo_limite = 800ms`; e diz que o laço segue atendendo "requisições que não usam o recurso", caminho que o manipulador não tem.
- **Consequência:** soma de pools dimensionados isoladamente excede a CPU; o leitor aplica a fórmula por pool sem repartir `U`.
- **Correção:** acrescentar em Dimensionamento: "com vários pools no mesmo processo, reparta `U` (ou os núcleos) entre eles; a soma das utilizações alvo não passa de 1". Ajustar a simulação para "dependência lenta: cada chamada estoura em 800 ms".
- **Fonte:** não se aplica.
- **Destino:** aplicado: repartição de `U` entre pools em Dimensionamento; exemplo com `U_CPU` e `U_BLOQ`; simulação refeita com o limite de 800 ms

### A11 · média · [julgamento] · `14-maquinas-de-estado-explicitas.md` › Regras, regra 8, × Decisões (evento adiantado)
- **Problema:** a regra 8 manda classificar toda rejeição de evento inválido como não retentável ("confirmar/descartar com registro"). A função `transitar` devolve o mesmo `REJEITADA` para evento tardio (nunca será válido) e para evento adiantado (ainda não é válido, por exemplo `pagamento_confirmado` com a entidade ainda em `rascunho` porque `enviar` não foi processado). A política (a) da tabela de Decisões, "rejeitar e deixar o produtor reenviar", pressupõe reentrega, que a regra 8 acabou de desligar ao confirmar a mensagem.
- **Consequência:** confirmação de pagamento que chega fora de ordem é confirmada e descartada; a entidade fica presa e o evento se perde.
- **Correção:** dividir o resultado: `REJEITADA_DEFINITIVA` (origem em estado terminal ou evento que só vale em estado já ultrapassado) é não retentável; `AINDA_NAO_APLICAVEL` (existe caminho na tabela do estado atual até uma origem válida do evento) é reentregue com recuo e teto, ou estacionado e reavaliado após a próxima transição. Reescrever a regra 8 com essa distinção e acrescentar o caso "adiantado" ao exemplo 4.
- **Fonte:** não se aplica.
- **Destino:** aplicado: regras 6 e 8 separam rejeição definitiva de evento ainda não aplicável; Decisões, checklist, antipadrões, função e exemplo 4 ajustados

### A12 · baixa · [verificável] · `14-maquinas-de-estado-explicitas.md` › Exemplo agnóstico (2 e 3)
- **Problema:** (a) as regras 6 e 7 e a tabela de Decisões pedem "já no destino pelo mesmo evento = sucesso idempotente"; `transitar` só reconhece repetição por `id_evento` igual. Evento equivalente com outro identificador encontra `tabela[(pago, pagamento_confirmado)]` ausente e sai como `REJEITADA`. (b) o `UPDATE` da função grava só `estado` e `versao`, mas o esquema do item 3 tem `CHECK ((estado IN ('pago', ...)) = (pago_em IS NOT NULL))`: a transição `enviado → pago` do exemplo viola a restrição do próprio exemplo, e `pago → cancelado` exige apagar `pago_em`.
- **Consequência:** o exemplo não roda contra o próprio esquema; a terceira saída da regra 6 fica sem implementação de referência.
- **Correção:** antes de consultar a tabela, `se linha.estado é destino de alguma regra com esse evento: retornar REPETICAO (registrando divergência de dados, se houver)`; no `UPDATE`, gravar os dados do estado de destino (`pago_em = :instante`, e `pago_em = NULL` ao cancelar) junto com o estado.
- **Fonte:** não se aplica.
- **Destino:** aplicado: repetição por destino já alcançado, verificada só quando não há regra para o par; `UPDATE` grava os dados do estado de destino, conferidos contra as duas restrições

### A13 · média · [verificável] · `11-controle-otimista-e-pessimista-e-tratamento-de-conflito.md` › Exemplo agnóstico (bloqueio lógico)
- **Problema:** `adquirir` faz `token = token + 1` na linha de `bloqueio_logico`, mas `liberar` e `liberar_forcado` **removem** a linha. A próxima aquisição insere linha nova e o contador recomeça. O token deixa de ser crescente, e um dono antigo com token alto passa na verificação "opcionalmente exige token do bloqueio". O tópico 12 faz o contrário de propósito (`liberar` só marca vencido, "mantém o contador de token") e exige contador durável.
- **Consequência:** a cerca opcional por token aceita gravação de dono antigo depois de uma liberação; contradição entre 11 e 12.
- **Correção:** `liberar` e `liberar_forcado` definem `dono = nulo, expira_em = agora()` e mantêm a linha e o `token`; ou o token vem de uma sequência do armazenamento, fora da linha.
- **Fonte:** não se aplica (comparação com `12-locks-distribuidos-leases-e-fencing-tokens.md`, exemplo `liberar`).
- **Destino:** aplicado: `liberar` e `liberar_forcado` mantêm a linha e o token; renovar e liberar exigem o token; a liberação forçada o incrementa

### A14 · média · [julgamento] · `03-modelo-de-memoria-e-visibilidade.md` › Conceitos ("Campos imutáveis e inicialização segura"), regra 6, Decisões (linha "O dado é imutável após a construção")
- **Problema:** contexto não declarado. O texto afirma sem ressalva que campo declarado imutável e atribuído no construtor é visto corretamente por "qualquer thread que obtenha a referência, mesmo por corrida de dados", e a tabela manda "publique de qualquer forma". Essa garantia pertence a um modelo de memória específico (campos `final` da plataforma Java, de onde vêm as fontes do tópico); o tópico se apresenta como agnóstico e não diz que ela depende da linguagem. A ressalva existente ("ou idioma seguro se não puder declarar imutável") cobre quem não tem a palavra-chave, mas não quem tem um qualificador de imutabilidade sem essa garantia de publicação. O modelo de memória de Go, aberto para conferência, mostra o caso contrário: estrutura inicializada antes da publicação e publicada por corrida pode ser vista com o campo não inicializado, e nenhuma exceção é prevista para dado nunca modificado.
- **Consequência:** leitor de outra linguagem toma "imutável, logo publico de qualquer forma" como regra geral e publica referência por corrida de dados.
- **Correção:** qualificar o conceito, a regra 6 e a linha da tabela: "onde o modelo de memória da linguagem dá garantia explícita de publicação para campos imutáveis de construção (confirme na especificação), a referência pode ser publicada sem sincronização; caso contrário, objeto imutável também é publicado por idioma seguro (variável atômica, lock, canal, inicialização única)".
- **Fonte:** https://go.dev/ref/mem (aberta), seção "Incorrect synchronization": "there is no guarantee that it will observe the initialized value for `g.msg`". Para C e C++ nenhuma fonte foi aberta (não confirmado).
- **Destino:** aplicado: garantia de campo imutável condicionada à linguagem no conceito, nas regras 4, 6 e 7, na tabela e no antipadrão; fonte https://go.dev/ref/mem acrescentada

### A15 · baixa · [verificável] · `04-modelos-de-concorrencia.md` › Falhas típicas (fixação) e Antipadrões
- **Problema:** o tópico lista a trava do tipo monitor como causa de fixação (pinning) da thread leve e manda "substituir a trava incompatível por uma do runtime". A fonte citada é a documentação de threads virtuais da versão 21. Na documentação da versão 25 da mesma plataforma (aberta) a fixação é descrita só para método nativo e função estrangeira; o monitor não aparece mais como causa. Em que versão exata a mudança entrou não foi confirmado. O mesmo texto superado está em `05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads.md`, ressalvas de threads leves ("seção crítica com monitor"), com a mesma referência à versão 21.
- **Consequência:** refatoração desnecessária de seções críticas e diagnóstico errado de esgotamento de transportadoras em plataformas atualizadas.
- **Correção:** "Fixação: ocorre em chamada nativa e em regiões que o runtime não consegue desmontar; em versões antigas de algumas plataformas também em trava do tipo monitor. Confirme na documentação da versão em uso antes de trocar a trava." Aplicar em 04 e 05 e atualizar o link das duas referências para a versão corrente.
- **Fonte:** https://docs.oracle.com/en/java/javase/25/core/virtual-threads.html (aberta). A proposta de mudança (https://openjdk.org/jeps/491) retornou 403 e não foi aberta.
- **Destino:** aplicado: fixação por monitor restrita a versões antigas em 04 e 05; link da versão 25, mantido o da 21, que ainda lista o monitor (as duas páginas abertas)

### A16 · baixa · [verificável] · `07-primitivas-de-sincronizacao.md` › Regras, regra 27
- **Problema:** a regra manda usar o lock cooperativo e "mantê-lo apenas em trechos **sem** pontos de suspensão", e o porquê diz que "o lock só é necessário quando a invariante atravessa uma suspensão". As duas metades se anulam: trecho sem suspensão não precisa do lock; o caso que precisa é o que a regra proíbe. A tabela de Decisões do mesmo tópico ("Se a invariante atravessa suspensão, lock cooperativo mantendo a seção curta, com limite de tempo") e o exemplo do tópico 06 (lock assíncrono mantido através de `esperar`) dizem o contrário da regra.
- **Consequência:** regra inaplicável; o leitor não sabe se pode segurar lock cooperativo através de `await`.
- **Correção:** "DEVERIA dispensar lock em trecho sem ponto de suspensão (já é atômico entre tarefas da mesma thread) e usar o lock cooperativo só quando a invariante atravessa uma suspensão, mantendo a seção curta e com prazo."
- **Fonte:** não se aplica (contradição interna e com `06`).
- **Destino:** aplicado: regra 27 reescrita: sem suspensão dispensa lock; lock cooperativo só quando a invariante atravessa a suspensão

### A17 · baixa · [verificável] · `08-deadlock-livelock-e-starvation.md` › Checklist, Decisões e Antipadrões (pool de conexões)
- **Problema:** três frases do tópico sobre o mesmo ponto não fecham entre si nem com a fórmula `T × (C − 1) + 1` que o tópico 05 e `banco-de-dados/11` (regra 20) adotam. (a) Checklist: "cada unidade de trabalho segura no máximo uma conexão de pool por vez; o tamanho do pool excede a concorrência máxima de entrada". Com uma conexão por unidade (C = 1) o mínimo da fórmula é 1; exigir pool maior que a concorrência não tem base e empurra para o pool do tamanho do número de threads que 05 ("pool pequeno com clientes esperando é o estado saudável") e `banco-de-dados/11` (regras 16 e 21) condenam. (b) Decisões: "pool dedicado com tamanho > concorrência máxima" para unidade que precisa de mais de uma conexão. Só basta para C = 2 (T + 1); com C = 3 o mínimo é 2T + 1. (c) Antipadrões: "pool maior que a concorrência não resolve, só adia". Pela fórmula, com concorrência limitada a T e C = 2, pool de T + 1 resolve; a frase contradiz (b) e a fórmula.
- **Consequência:** o leitor recebe do mesmo tópico "exceda a concorrência", "exceder resolve" e "exceder não resolve".
- **Correção:** checklist: "cada unidade de trabalho segura no máximo uma conexão por vez; se segurar C > 1, a concorrência de entrada T é limitada e o pool tem pelo menos `T × (C − 1) + 1`; a espera por conexão tem prazo". Decisões: trocar "tamanho > concorrência máxima" pela fórmula. Antipadrões: "aumentar o pool só resolve se a concorrência de entrada for limitada e o pool atingir `T × (C − 1) + 1`; sem limite de entrada, só adia".
- **Fonte:** não se aplica (conta refeita; comparação com `05`, antipadrão do pool de conexões, e `banco-de-dados/11-acesso-a-dados-pela-aplicacao.md`, regras 16, 20 e 21).
- **Destino:** aplicado: checklist, Decisões e antipadrão usam `T × (C − 1) + 1` com concorrência de entrada limitada

### A18 · baixa · [verificável] · `08-deadlock-livelock-e-starvation.md` › Exemplo agnóstico 2 (`com_dois_locks`)
- **Problema:** quando `l1.tentar` falha, o `continuar` pula o recuo aleatório; depois que `prazo_total` se esgota, `resto(...)` vale zero e o laço gira as tentativas restantes sem dormir. O `dormir` e o `l2.tentar(prazo = curto)` não conferem o prazo total, que pode ser ultrapassado em até `max_tentativas × (curto + base × 2^n)`.
- **Consequência:** exemplo de referência com espera ocupada e prazo total não respeitado.
- **Correção:** no início de cada volta, `se resto(prazo_total, inicio) <= 0: erro(...)`; aplicar o recuo também quando `l1.tentar` falha; limitar `dormir` ao resto do prazo.
- **Fonte:** não se aplica (rastreio).
- **Destino:** aplicado: prazo total conferido a cada volta, recuo também na falha de `l1` e espera limitada ao resto do prazo

### A19 · baixa · [verificável] · `01-fundamentos-de-concorrencia-e-estado-compartilhado.md` › Exemplo agnóstico (`transferir`, versão correta)
- **Problema:** com `de == para`, `ordenar_por_id` devolve a mesma conta duas vezes e a função chama `adquirir` duas vezes na mesma trava. Com mutex não reentrante (o padrão que o tópico 07 recomenda) é autodeadlock. O exemplo 1 do tópico 08 trata a igualdade; este não.
- **Consequência:** exemplo "correto" trava em entrada válida.
- **Correção:** `se de == para: retornar OK` (ou erro de validação) antes de ordenar.
- **Fonte:** não se aplica (rastreio).
- **Destino:** aplicado: contas iguais devolvem `CONTAS_IGUAIS` antes de travar

### A20 · média · [verificável] · `16-antipadroes-e-criterios-de-escolha-em-concorrencia.md` › Exemplo agnóstico (`autorizar`)
- **Problema:** `resposta = gateway.autorizar(..., prazo = 3s)` seguido de `destino = AUTORIZADO se resposta.ok senão FALHOU`. Estouro de prazo é resultado desconhecido, não recusa: o gateway pode ter autorizado. O exemplo grava `FALHOU` (sem saída na tabela de transições) com o valor retido no cliente. Segundo caso: se o processo cai entre o primeiro `UPDATE` e o segundo, o pagamento fica em `AUTORIZANDO` para sempre; a tabela de transições não tem saída por expiração e a "reconciliação periódica" citada não diz que trata esse estado. Isso contraria a regra 18 do tópico 14 ("todo estado transitório precisa de saída por sucesso, falha e expiração"). Nova chamada de `autorizar` nesse estado cai em `resultado_idempotente(atual, ...)`, que não está definido para `AUTORIZANDO`. É o mesmo defeito do exemplo do tópico 04 (A02).
- **Consequência:** exemplo-síntese do assunto, sobre evitar cobrança dupla, ensina a marcar como falho um pagamento possivelmente autorizado e deixa entidade presa após queda.
- **Correção:** separar três resultados: `ok → AUTORIZADO`; recusa explícita `→ FALHOU`; prazo estourado ou erro de transporte `→` permanece `AUTORIZANDO` e a reconciliação consulta o gateway pela `chave_idempotencia` (ou repete a chamada idempotente) para decidir. Acrescentar `iniciado_em` ao estado e a regra "reconciliação resolve `AUTORIZANDO` mais velho que X consultando o gateway"; listar essa saída nas transições.
- **Fonte:** não se aplica (rastreio; contradição com `14-maquinas-de-estado-explicitas.md`, regra 18).
- **Destino:** aplicado: três desfechos; sem resposta permanece `AUTORIZANDO`; chave e `iniciado_em` gravados antes da chamada; `reconciliar()` repete a chamada com a mesma chave; cerca do comentário grava o maior token por lock

### A21 · baixa · [verificável] · `INDICE.md` › tabela de tópicos, linha 16
- **Problema:** o índice anuncia "16 antipadrões"; a tabela de antipadrões do tópico 16 tem 17 linhas.
- **Consequência:** nenhuma para a decisão; só divergência de contagem.
- **Correção:** "17 antipadrões" ou retirar o número.
- **Fonte:** não se aplica (contagem).
- **Destino:** aplicado: "17 antipadrões" no índice (contagem refeita)

## Cobertura
| Tópico | Lido por inteiro | Achados |
|---|---|---|
| INDICE.md | sim | A21 |
| 01-fundamentos-de-concorrencia-e-estado-compartilhado | sim | A19 |
| 02-condicoes-de-corrida | sim | A01 |
| 03-modelo-de-memoria-e-visibilidade | sim | A14 |
| 04-modelos-de-concorrencia | sim | A02, A15 |
| 05-es-bloqueante-e-nao-bloqueante-e-pools-de-threads | sim | A09, A10, A15 |
| 06-programacao-assincrona-e-concorrencia-estruturada | sim | sem achados |
| 07-primitivas-de-sincronizacao | sim | A16 |
| 08-deadlock-livelock-e-starvation | sim | A17, A18 |
| 09-operacoes-atomicas-e-algoritmos-sem-bloqueio | sim | sem achados |
| 10-confinamento-imutabilidade-e-estruturas-concorrentes | sim | sem achados |
| 11-controle-otimista-e-pessimista-e-tratamento-de-conflito | sim | A13 |
| 12-locks-distribuidos-leases-e-fencing-tokens | sim | A03, A04, A05, A06 |
| 13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao | sim | A07, A08 |
| 14-maquinas-de-estado-explicitas | sim | A11, A12 |
| 15-diagnostico-de-problemas-de-concorrencia | sim | sem achados |
| 16-antipadroes-e-criterios-de-escolha-em-concorrencia | sim | A20 (e A05, pela comparação `<=`) |

Verificações sem achado: números do estudo de Lu et al. usados em 02, 08 e 15 conferem com o que se conhece do artigo, mas o PDF não foi aberto (não confirmado, não registrado como erro). A fórmula `N × U × (1 + W/C)` não aparece no resumo aberto do cap. 8 citado por 05; o próprio tópico já declara que a cita de memória. Custos do detector de corridas em 15 e `n ≈ 3/p` conferem. Laço de CAS, pilha com versão e acumulador de máximo em 09 foram rastreados sob intercalação e estão corretos.

Vizinhos (checados por busca, não lidos por inteiro): `banco-de-dados/13` (versão com `UPDATE ... WHERE versao`, linhas afetadas, ordem global de locks), `banco-de-dados/11` (`T × (C − 1) + 1`), `sistemas-distribuidos-e-consistencia` 06, 12, 18 e 23 (lease com token de cerca verificado pelo recurso; época rejeitada quando menor) e `mensageria` 04, 12 e 14 (prazo de invisibilidade, lease de job, disparo único por registro) são coerentes com este assunto. Divergência encontrada com vizinho: só a de A17 (tamanho de pool). Observação fora da pasta: `mensageria-e-processamento-assincrono/14-agendamento-de-tarefas.md` (Conceitos, "Líder único", e parágrafo "Fronteira") aponta "locks, leases e eleição de líder" para `sistemas-distribuidos-e-consistencia`; pela fronteira de `assuntos.json`, locks distribuídos e leases são deste assunto (tópicos 12 e 13). Não abertos: PDF de Lu et al., página da JEP 491 (403).

## Temas ausentes do Atlas
Nenhum tema ausente com impacto em decisão. Candidatos conferidos por busca em `assuntos/` e já cobertos: escrita condicional por ETag (11 e `apis-e-contratos`), lock consultivo de banco (`banco-de-dados/13`), verificação de modelo de máquinas de estado e protocolos (14, `sistemas-distribuidos/22`, `testes/18`), recuperação de memória em estruturas sem bloqueio (09).

## Veredito
Assunto sólido nos conceitos, nas regras e nas tabelas de decisão; os defeitos se concentram nos exemplos em pseudocódigo, que várias vezes violam as regras do próprio tópico. São 21 achados: 2 altos, 11 médios, 8 baixos.

Os três mais importantes:
1. A03: o recurso protegido do tópico 12 verifica o token com leitura seguida de escrita, o que deixa o token regredir sob concorrência. É o exemplo central do assunto e anula a cerca.
2. A09: a regra 12 do tópico 05 oferece fila ilimitada como saída para subtarefa no mesmo pool; isso mantém o deadlock.
3. A07, A08 e A20 em conjunto: os exemplos de líder, de partições e de pagamento reproduzem os antipadrões que os tópicos condenam (renovação desligada do progresso, instância que nunca recebe partição, prazo estourado tratado como falha).

Fora dos exemplos, A14 (garantia de campo imutável apresentada sem dizer de qual modelo de memória depende) é ponto de julgamento a qualificar.
