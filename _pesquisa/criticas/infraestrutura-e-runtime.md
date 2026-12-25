---
assunto: infraestrutura-e-runtime
tipo: critica de conteudo
data: 2026-12-24
---
# Crítica: infraestrutura-e-runtime

## Achados

### A01 · média · [verificável] · `01-fundamentos-de-infraestrutura-e-runtime.md` › Exemplo agnóstico (laço de reconciliação)
- **Problema:** `diferenca = desejado.replicas - contar(atual.prontas)` conta só as instâncias prontas. Siga o laço: passagem 1 cria 3; na passagem seguinte (N segundos depois, ou no evento de criação) as 3 ainda estão iniciando, `contar(atual.prontas) = 0`, `diferenca = 3`, cria mais 3; e assim a cada passagem até a primeira ficar pronta. O comentário "toda ação é idempotente: repetir não duplica nem quebra" é falso para o código mostrado. O mesmo vale se a prontidão cair por dependência externa: o laço cria réplicas sem limite. Também, na troca de versão, `substituir_gradualmente` e o ajuste de contagem rodam na mesma passagem e disputam as mesmas instâncias.
- **Consequência:** quem implementa um controlador ou script de reconciliação a partir do exemplo cria instâncias em excesso durante toda partida lenta, e amplifica um incidente de prontidão em estouro de cota.
- **Correção:** contar as instâncias existentes e não em término (`contar(atual.existentes_nao_terminando)`), usar a prontidão só para decidir avanço da substituição gradual, e fazer as duas ações mutuamente exclusivas na passagem (`se versao difere: substituir; senão: ajustar contagem`). Acrescentar no comentário: "a ação é idempotente porque compara com o que já foi pedido, não com o que já ficou pronto".
- **Fonte:** não se aplica (execução passo a passo do pseudocódigo).
- **Destino:** aplicado: o laço conta existentes que não estão terminando, limita o tempo de partida com recuo e alerta, separa troca de versão de ajuste de contagem e roda uma passagem por vez.

### A02 · média · [verificável] · `02-aplicacao-de-doze-fatores.md` › Exemplo agnóstico (`processar_tarefa`)
- **Problema:** `se ja_processada(t.id) retorne` fica fora da transação que faz `aplicar(t); marcar_processada(t.id)`. Com duas entregas simultâneas da mesma tarefa (exatamente o caso de reentrega que o fator 9 manda tolerar), as duas leem "não processada", as duas aplicam, e o exemplo não diz que `marcar_processada` falha por unicidade.
- **Consequência:** efeito duplicado justamente no exemplo que deveria mostrar tarefa reentrante; contradiz a regra 19 do tópico e a regra-núcleo 10 do índice.
- **Correção:** `em transacao { se nao inserir_unico(processadas, t.id) retorne; aplicar(t) }  # a restrição de unicidade decide a corrida; a segunda execução aborta ou vê a marca`. Apontar para `../concorrencia-e-estado/` e para o tópico de idempotência de mensageria.
- **Fonte:** não se aplica (execução concorrente do pseudocódigo).
- **Destino:** aplicado: a marca de processada é inserida primeiro, com unicidade, na mesma transação do efeito; confirmação à fila só depois do commit. Mesma correção no exemplo do tópico 08. O tratador de término devolve só o que não foi concluído.

### A03 · média · [verificável] · `04-isolamento-e-virtualizacao.md` › Exemplo agnóstico (`escolher_isolamento`)
- **Problema:** a ordem dos ramos faz o nível mais forte nunca ser alcançado. Uma carga `origem = "terceiro"` e `regulada = verdadeiro` retorna no segundo ramo (`microvm` ou `runtime_em_sandbox`) antes de chegar a `se carga.regulada ou carga.risco_canal_lateral_inaceitavel`; uma carga própria regulada retorna `conteiner` no primeiro ramo. O ramo de hospedeiro dedicado só é atingido por carga que não é própria nem de terceiro, ou seja, quase nunca. Além disso, o ramo de terceiros cai em `runtime_em_sandbox` por omissão sem testar E/S de arquivo, que a tabela de Decisões põe como condição ("se compatibilidade de chamadas permitir e E/S for baixa").
- **Consequência:** política copiada do exemplo coloca dado regulado em contêiner comum ou em microVM co-residente, contrariando o nível 4 da escala do próprio tópico.
- **Correção:** testar primeiro `carga.regulada ou carga.risco_canal_lateral_inaceitavel` (retorna VM em hospedeiro dedicado), depois terceiros, depois própria; no ramo de terceiros, `microvm` como padrão e `runtime_em_sandbox` só se `nao precisa_binario_arbitrario e nao faz_muita_chamada_pequena e es_de_arquivo_baixa`.
- **Fonte:** não se aplica (execução do pseudocódigo contra a escala de níveis e a tabela de Decisões do mesmo arquivo).
- **Destino:** aplicado: requisito mais forte primeiro (hospedeiro dedicado), microVM como padrão para código de terceiro e sandbox só quando os três critérios da regra permitem.

### A04 · alta · [verificável] · `11-desligamento-gracioso.md` › Regra 28 e Exemplo agnóstico (`liberar_lideranca_e_registro_de_presenca`)
- **Problema:** a regra 28 manda "liberar locks, liderança e registros de presença [...] o mais cedo possível após deixar de aceitar trabalho", e o exemplo chama `liberar_lideranca_e_registro_de_presenca()` no passo 2, antes do passo 3 (drenar). O trabalho exclusivo em voo ainda roda durante até `DRENAGEM_MAX` depois da liberação: o sucessor adquire o posto no ciclo seguinte e os dois executam ao mesmo tempo. `concorrencia-e-estado/13`, já corrigido, diz o oposto na regra 11 ("liberar o lease explicitamente no desligamento ordenado, depois de parar ou checkpointar o trabalho [...] liberar antes de parar cria sobreposição"), na seção de desligamento ("Nunca liberar antes de parar o trabalho") e na tabela de antipadrões.
- **Consequência:** todo desligamento planejado (cada implantação) abre uma janela com dois líderes ou dois donos do mesmo lock; tarefa agendada roda duas vezes, escrita do dono antigo chega depois da do novo.
- **Correção:** regra 28: "DEVE liberar locks, liderança e leases só depois de concluir ou checkpointar o trabalho que depende deles, e logo em seguida (sem esperar a expiração natural); registro de presença na descoberta pode sair antes, junto com a retirada do tráfego. Porque: liberar antes cria dois donos; não liberar faz o sucessor esperar o prazo inteiro (ver [concorrência 13](../concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md))". No exemplo: `remover_registro_de_presenca()` no passo 1 ou 2; `liberar_lideranca()` depois dos `aguardar(...)` do passo 3 e antes de fechar dependências.
- **Fonte:** `assuntos/concorrencia-e-estado/13-execucao-exclusiva-e-eleicao-de-lider-na-aplicacao.md`, regra 11 e seção "Troca de líder em implantações e desligamentos"; Kubernetes, Leases (liberação na saída acelera a sucessão; nada sobre liberar com trabalho em curso).
- **Destino:** aplicado: regra 28 passa a DEVE liberar depois de parar ou salvar; se o prazo estourar, não liberar e deixar a posse vencer. Exemplo, checklist e antipadrão alinhados com concorrencia-e-estado/13, regra 11.

### A05 · média · [verificável] · `11-desligamento-gracioso.md` › Exemplo agnóstico (orçamento de prazos)
- **Problema:** a soma do exemplo não cobre o que o tratador pode gastar. `PRAZO_PLATAFORMA = PROPAGACAO + DRENAGEM_MAX + FECHAMENTO + TELEMETRIA + folga`, mas o código faz dois `aguardar(..., ate=DRENAGEM_MAX)` em sequência (ouvinte, depois consumidor) e dois `fechar(..., teto=FECHAMENTO)`. Pior caso com os valores do próprio exemplo (15, 15, 5, 2): 15 + 15 + 15 + 5 + 5 + 2 = 57 s, contra 37 s + folga. Além disso `iniciar_cronometro(PRAZO_INTERNO)` é ligado e nunca consultado: nada no tratador aborta fases ao estourar o prazo interno, que é a única coisa que a regra 4 exige. O consumidor também só para de buscar depois de `dormir(PROPAGACAO)`, embora a espera de propagação só faça sentido para o ouvinte (regra 20: "parar de buscar mensagens novas antes de qualquer outro passo").
- **Consequência:** com fila e requisições lentas ao mesmo tempo o processo é morto à força no meio do fechamento do pool de banco, exatamente o que o exemplo deveria evitar; quem copia a conta dimensiona o prazo de carência curto demais.
- **Correção:** (1) `consumidor.parar_de_buscar()` e `agendador.suspender()` logo após `estado = TERMINANDO`, antes de `dormir(PROPAGACAO)`; (2) aguardar ouvinte e consumidor em paralelo contra um único prazo (`aguardar_todos([...], ate=DRENAGEM_MAX)`); (3) cada fase recebe `min(teto_da_fase, restante(cronometro))`; (4) na soma, contar `FECHAMENTO` uma vez por dependência fechada em série, ou fechar em paralelo.
- **Fonte:** não se aplica (aritmética e execução passo a passo).
- **Destino:** aplicado: fórmula (regra 11) soma o pior caso e o exemplo tem um só prazo interno, tetos por fase, devolução em paralelo e saída forçada no fim: 44 s internos, 47 s na plataforma.

### A06 · média · [verificável] · `01-fundamentos-de-infraestrutura-e-runtime.md` › Exemplo agnóstico (contrato) e `02-aplicacao-de-doze-fatores.md` › Regra 18 e Exemplo (`ao_receber_sinal_de_termino`)
- **Problema:** os dois tópicos de entrada do assunto descrevem o desligamento como "ao receber sinal de término, parar de aceitar requisições novas, concluir as em curso e sair" (01) e `parar_de_aceitar(); aguardar_em_andamento(prazo = 25s); devolver_tarefa_atual_a_fila(); sair(0)` (02). O tópico 11 (regra 6, antipadrão "Picos de erro de conexão recusada [...] com tratador de sinal 'correto'") e a regra-núcleo 6 do índice dizem que fechar o ouvinte no sinal é justamente o erro: a retirada do roteamento corre em paralelo e a instância precisa continuar aceitando durante a propagação. No exemplo de 02 há ainda a ordem trocada para o worker: espera o trabalho em andamento por 25 s e só então "devolve a tarefa atual", sem dizer que a devolução vale só para o que não terminou.
- **Consequência:** quem lê só 01 e 02 (ordem "sistema novo" do índice) implementa o tratador que gera recusas de conexão a cada implantação.
- **Também:** `28-manutencao-e-atualizacao-da-plataforma-de-execucao.md` regra 53 repete a mesma sequência resumida ("parar de aceitar trabalho novo, concluir ou devolver trabalho em curso, e sair") sem a espera de propagação; a remissão ao 11 atenua, mas a frase deve ganhar o mesmo passo.
- **Correção:** em 01: "ao receber sinal de término, continuar atendendo enquanto a retirada do roteamento se propaga, então parar de aceitar, concluir as em curso e sair (ver 11)". Em 02, regra 18 e exemplo: `marcar_nao_pronto(); aguardar_propagacao(); parar_de_aceitar(); aguardar_em_andamento(prazo); devolver_a_fila(tarefas_nao_concluidas); sair(0)`, com `prazo` declarado menor que o prazo de carência.
- **Fonte:** `11-desligamento-gracioso.md` regras 1 e 6; Kubernetes, Container Lifecycle Hooks e "Pods and endpoint termination flow" (a retirada do endpoint não espera o processo).
- **Destino:** aplicado: a ordem "reprovar prontidão, continuar atendendo, parar de aceitar, drenar" agora está em 01, 02, 11 e 28; busca de fila para já no sinal.

### A07 · baixa · [julgamento] · `11-desligamento-gracioso.md` › Conceitos ("Visões da instância") e Regra 10
- **Problema:** "Prontidão sinalizada pelo próprio processo **não** evita a corrida: a retirada é disparada pelo pedido de término" e a regra 10 ("EVITAR confiar na queda de prontidão [...] já é tarde") valem para orquestrador com controlador de endpoints. Em instância atrás de balanceador que só conhece a própria verificação de saúde (grupo de máquinas virtuais, plataforma sem integração entre ciclo de vida e roteamento, balanceador externo apontando para portas de nó), a reprovação da prontidão é o único mecanismo de retirada, e a espera de propagação tem de cobrir `intervalo × limiar de reprovação` do balanceador. O texto não declara o contexto, e o tópico 10 (regra 15, antipadrão "Prontidão falsa ao receber sinal de término") apresenta a queda de prontidão como a correção.
- **Consequência:** leitor fora de orquestrador conclui que não precisa reprovar a prontidão nem esperar o ciclo de verificação do balanceador.
- **Correção:** qualificar: "Em plataforma que retira o destino ao pedir o término, a queda de prontidão chega depois e não basta. Em plataforma em que o balanceador só aprende pela própria sonda, reprovar a prontidão é o mecanismo, e a espera de propagação é no mínimo `intervalo × limiar de reprovação + tempo de desregistro`. Nos dois casos: reprovar a prontidão e continuar servindo durante a espera."
- **Fonte:** não se aplica (declaração de contexto; coerência com `10` regra 15).
- **Destino:** aplicado: regra 10, Conceitos e antipadrão distinguem a plataforma que retira no pedido de término do balanceador que só aprende pela sonda, com a conta da espera.

### A08 · baixa · [verificável] · `07-gestao-de-recursos-do-processo.md` › Conceitos (Processador)
- **Problema:** "uma requisição que precisa de 200 ms de processador leva 440 ms de relógio, porque sofre três paradas de 60 ms". O total está certo, a explicação não: 200 ms a 40 ms por janela ocupam cinco janelas; há quatro paradas de 60 ms (240 ms) entre elas, e 200 + 240 = 440. Com três paradas o total seria 380 ms.
- **Consequência:** conta que não fecha num trecho que o leitor usa para estimar latência sob cota.
- **Correção:** "porque sofre quatro paradas de 60 ms (roda 40 ms em cada uma de cinco janelas)".
- **Fonte:** não se aplica (aritmética); o exemplo de origem é o do Indeed Engineering citado no tópico.
- **Destino:** aplicado: quatro paradas de 60 ms, com 40 ms de execução em cinco janelas.

### A09 · baixa · [verificável] · `07-gestao-de-recursos-do-processo.md` › Conceitos (Despejo no nó)
- **Problema:** "Só cargas que excedem a própria reserva são candidatas na pressão por recurso". A documentação do orquestrador citado ordena o despejo por (1) uso acima da reserva, (2) prioridade, (3) quanto acima; cargas dentro da reserva ficam por último, mas ainda são despejadas se o que consome o nó for processo de sistema acima do reservado para ele.
- **Consequência:** leitura de que classe garantida é imune a despejo; quem não reserva capacidade para o sistema (regra 14) descobre o contrário.
- **Correção:** "Cargas que excedem a própria reserva são despejadas primeiro (por prioridade e depois por quanto excedem); as que estão dentro da reserva ficam por último e só saem se o consumo de processos do sistema ultrapassar o que foi reservado para eles."
- **Fonte:** https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/ (seção "Pod selection for kubelet eviction"), aberta em 2026-12-24: "Guaranteed pods and Burstable pods where the usage is less than requests are evicted last"; se um daemon de sistema consome mais que o reservado e só restam essas cargas, "the kubelet must choose to evict one of these pods".
- **Destino:** aplicado: excedentes saem primeiro; cargas dentro da reserva ficam por último, mas podem sair. Período de 100 ms confirmado na fonte já citada (cgroup v2).

### A10 · média · [verificável] · `06-orquestracao-de-conteineres.md` › Decisões, Antipadrões e Exemplo (espalhamento por zona)
- **Problema:** a linha de Decisões "Réplica deve sobreviver à falha de uma zona → Espalhamento estrito por zona, assimetria 1" e o exemplo (`quando-nao-satisfaz: nao-agendar   # estrito: queda de zona não deve concentrar réplicas`) recomendam o que a tabela de Antipadrões do mesmo tópico manda desfazer ("Cargas pendentes 'sem nó viável' após falha de uma zona → trocar exigências duras por preferências suaves"). Percorrendo a falha: 6 réplicas em 3 zonas (2/2/2); a zona C fica com os nós registrados, porém inalcançáveis. No orquestrador de referência, nós com marcação de indisponível continuam contando como domínio (política de marcações padrão: ignorar), então o mínimo global vira 0 e nenhuma das duas réplicas substitutas pode ir para A ou B (assimetria passaria a 3). O serviço fica com 4 de 6 réplicas até alguém remover os nós ou a restrição.
- **Consequência:** a restrição posta "para sobreviver à falha de zona" é a que impede a recuperação de capacidade durante a falha de zona; o escalonamento automático também fica bloqueado.
- **Correção:** na linha de Decisões e no exemplo, usar espalhamento estrito só quando concentrar réplicas é pior que ficar com capacidade reduzida (quórum, por exemplo) e dizer isso; para serviço sem estado, usar preferência suave (ou estrito com a política de marcações em "respeitar", para que nós indisponíveis saiam da conta), mais reserva de capacidade por zona. Alinhar o comentário do exemplo com a linha de Antipadrões.
- **Fonte:** https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/ (aberta em 2026-12-24): `DoNotSchedule (default) tells the scheduler not to schedule it`; `nodeTaintsPolicy` nulo equivale a `Ignore` ("node taints are ignored. All nodes are included"); domínios "are determined from the existing nodes in the cluster".
- **Destino:** aplicado: regra 16, Decisões e exemplo: espalhamento suave para serviço sem estado, com reserva por zona; estrito para quórum.

### A11 · baixa · [julgamento] · `08-mecanica-de-execucao-sem-servidor.md` › Decisões ("Evento é crítico e a perda é inaceitável")
- **Problema:** a decisão manda usar "Invocação assíncrona com fila de mensagens mortas e idempotência", mas o próprio tópico diz, em "Entrega ao menos uma vez", que na invocação assíncrona "eventos também podem ser descartados quando o consumo não acompanha a produção ou o evento envelhece além do limite". A fila interna da plataforma não é do time, não tem retenção configurável além do limite de idade e não permite reprocessar.
- **Consequência:** evento crítico confiado a um caminho que o texto admite perder eventos sob estrangulamento prolongado; a fila de mensagens mortas só cobre o que esgotou tentativas se o destino de falha estiver configurado e gravável.
- **Correção:** "Evento crítico: gravar primeiro em fila ou fluxo durável do próprio time (retenção e reprocessamento sob seu controle) e consumir dali, com idempotência e destino de falha monitorado. Invocação assíncrona direta só quando a perda sob estrangulamento prolongado é aceitável."
- **Fonte:** não se aplica (coerência interna do tópico).
- **Destino:** aplicado: evento crítico é gravado primeiro em fila ou fluxo durável do time; assíncrona direta só quando a perda é aceitável.

### A12 · baixa · [julgamento] · `08-mecanica-de-execucao-sem-servidor.md` › "Segredos e configuração" (e `16-infraestrutura-imutavel.md` › tabela "Segredos e credenciais | Partida")
- **Problema:** "lidos na inicialização e mantidos em memória; mudanças só chegam a ambientes novos" é descrito como fato neutro e remete só ao tópico 13. Um ambiente quente (ou uma instância imutável de vida longa) continua com o segredo antigo depois da rotação; quando o valor antigo é revogado, todas as invocações desse ambiente falham na autenticação. `seguranca-por-design/10-gestao-de-segredos.md` regra 15 exige que o consumidor recarregue "sem depender de reinício acidental"; nenhum dos dois tópicos daqui repete a exigência nem aponta para ela.
- **Consequência:** rotação de segredo derruba a parcela da frota que não reiniciou; em função sob demanda o sintoma é intermitente (só ambientes antigos).
- **Correção:** acrescentar em 08 e 16: "segredo em memória tem prazo: reler ao expirar o cache e ao receber falha de autenticação (uma nova tentativa com o valor relido); a rotação mantém o valor anterior válido por pelo menos a vida máxima de um ambiente ou instância. Ver `../seguranca-por-design/10-gestao-de-segredos.md` regra 15."
- **Fonte:** não se aplica (coerência com `seguranca-por-design/10`).
- **Destino:** aplicado: 08 e 16: segredo em memória com prazo, releitura ao vencer e uma vez após falha de autenticação, com remissão a seguranca-por-design/10, regra 15.

### A13 · baixa · [julgamento] · `12-armazenamento-no-runtime.md` › Exemplo (carga com estado, 3 réplicas, volume em bloco com criação adiada)
- **Problema:** o exemplo combina volume preso a zona, criação adiada até o agendamento e três réplicas, sem restrição de espalhamento por zona. Com criação adiada, a zona de cada volume é a zona onde a réplica caiu na primeira vez, e fica fixa para sempre (regra 10). Nada impede o agendador de pôr as três réplicas, e portanto os três volumes, na mesma zona.
- **Consequência:** conjunto replicado que perde o quórum inteiro com a queda de uma zona, sem como corrigir depois sem recriar volumes.
- **Correção:** acrescentar ao exemplo o espalhamento estrito por zona das réplicas (aqui o estrito é o certo: concentrar é pior que ficar pendente) e uma linha nas Regras: "carga replicada com volume preso a zona DEVE ter o espalhamento por zona definido antes da primeira criação, porque a zona do volume não muda depois".
- **Fonte:** não se aplica (percurso do exemplo; coerência com a regra 10 do tópico).
- **Destino:** aplicado: regra 9, checklist e exemplo exigem espalhamento por zona antes da primeira criação; estrito no exemplo.

### A14 · média · [verificável] · `13-configuracao-em-runtime.md` › Exemplo (`carregar` e partida)
- **Problema:** `carregar()` executa `erros.adicionar("chave desconhecida", chave, fonte)` sobre uma variável `erros` que não foi declarada nesse escopo e devolve só a configuração efetiva; em seguida a partida faz `erros = validar(efetiva)`, que começa com `erros = []`. Os erros de chave desconhecida são perdidos (ou o pseudocódigo nem executa), e a chave desconhecida é apenas pulada (`continuar`).
- **Consequência:** o exemplo contradiz as regras que ilustra (rejeitar chave desconhecida; relatar todos os erros de uma vez, regra 6): um nome de parâmetro digitado errado é ignorado em silêncio e o serviço sobe com o valor padrão, que é exatamente o incidente que o tópico descreve.
- **Correção:** `carregar()` devolve `(efetiva, erros_de_carga)`; a partida faz `erros = erros_de_carga + validar(efetiva)` antes de decidir. O mesmo na recarga (`candidata`).
- **Fonte:** não se aplica (percurso do pseudocódigo).
- **Destino:** aplicado: `carregar` devolve valores e erros (chave desconhecida e tipo inválido), somados aos da validação na partida e na recarga.

### A15 · média · [verificável] · `16-infraestrutura-imutavel.md` › Exemplo (`atualizar_servico` e rotina de higiene)
- **Problema:** dois defeitos de percurso. (1) Em `atualizar_servico`, a ordem dentro do lote é criar novas, esperar prontas, drenar antigas, `descartar instâncias_antigas` e só então `se taxa_de_erro > limite: parar e manter versão anterior ativa`. Quando a checagem dispara, as antigas daquele lote já foram destruídas; com lote único, ou no último lote, não existe versão anterior ativa para manter. A prontidão só prova que a instância subiu, não que serve sem erro. (2) Na rotina de higiene, `para cada instância: se idade > tempo_de_vida_maximo ou imagem_id != imagem_vigente: substituir` não tem tamanho de lote nem orçamento de interrupção: instâncias criadas juntas vencem juntas, e uma troca de `imagem_vigente` torna a frota inteira elegível no mesmo dia.
- **Consequência:** (1) reversão prometida que não existe no momento em que é necessária; (2) substituição simultânea de toda a frota, contra a regra-núcleo do INDICE sobre substituição gradual e contra o tópico 28.
- **Correção:** (1) dentro do lote: criar, esperar prontas, mover tráfego, **observar a taxa de erro por uma janela**, e só depois descartar as antigas; se a taxa passar do limite, devolver o tráfego às antigas do lote e parar. (2) `substituir` passa a ser `enfileirar para atualizar_servico`, que já limita o lote, e o tempo de vida máximo ganha variação aleatória por instância para não vencer em bloco.
- **Fonte:** não se aplica (percurso do pseudocódigo).
- **Destino:** aplicado: as antigas só saem depois de novas prontas e observadas; prazo, volta do tráfego e parada em falha; uma atualização por vez; higiene usa a mesma rotina, com tempo de vida variado por instância.

### A16 · baixa · [verificável] · `17-organizacao-de-recursos-na-nuvem.md` › Exemplo (`fabrica-de-contas` e `cotas-esperadas`)
- **Problema:** (1) `confirmar-conformidade(conta, ...)` está fora do laço `para cada ambiente`, então só a última conta criada é conferida. (2) O formato de nome usa `<ambiente>` e o exemplo `banco-faturamento-nprod-001`, mas o dicionário de rótulos só admite `ambiente: [dev, teste, prod]`: `nprod` não é um ambiente do próprio exemplo. (3) `instancias-tipo-A: { r1: 200, r2: 200 }   # r2 dimensionada para assumir r1 em falha` só fecha se r2 for passiva; a regra 16 diz que "o tráfego redirecionado soma-se ao uso", e em ativo-ativo a cota de r2 teria de ser uso próprio mais o de r1.
- **Consequência:** exemplo que o leitor copia deixa contas sem conferência e cota de recuperação subdimensionada.
- **Correção:** mover a conferência para dentro do laço; trocar o nome para `banco-faturamento-teste-001`; anotar `r2: 400  # 200 próprios + 200 de r1 em falha` ou declarar r2 passiva.
- **Fonte:** não se aplica (percurso do exemplo).
- **Destino:** aplicado: conferência dentro do laço, nome com ambiente válido, criação idempotente e cota de 400 nas duas regiões (ativo-ativo).

### A17 · média · [verificável] · `18-fundamentos-de-rede-para-aplicacoes.md` › Regra 2 e Exemplo (alinhamento de tempos)
- **Problema:** o exemplo calcula `menor_ocioso_caminho = min(ocioso(nat), ocioso(firewall), ocioso(balanceador))  // ex.: 350 s`, `ocioso_pool_cliente = 175 s` e `ocioso_servidor = 1.5 * ocioso_pool_cliente = 262,5 s`, com o comentário "servidor nunca fecha primeiro". Com balanceador de camada de aplicação no caminho (o exemplo o inclui), quem reutiliza a conexão até o servidor é o balanceador, com ocioso de 350 s. O servidor fecha aos 262 s uma conexão que o balanceador ainda considera viva: é a corrida que produz 502 esporádico. A regra 2 ("tempo ocioso do servidor maior que o do cliente") só vale sem intermediário que termine a conexão. O INDICE (regra-núcleo 11: cliente < intermediário < servidor) e o tópico 21 (regras 14 e 15, exemplo `aplicação.keepalive = 65 # > ociosidade_traseira`) dizem o certo.
- **Consequência:** quem copia a fórmula cria o defeito que o tópico 21 lista como antipadrão ("Erros 502 esporádicos [...] Ociosidade da aplicação ≤ ociosidade traseira do proxy").
- **Correção:** regra 2: "o ocioso de cada lado que **recebe** a conexão deve ser maior que o de quem a **abre**, salto a salto: pool do cliente < intermediário < servidor". Exemplo: `ocioso_servidor = 1.2 * max(ocioso dos intermediários que terminam a conexão)` (420 s com o exemplo de 350 s); manter `1.5 * ocioso_pool_cliente` só para o caso sem intermediário de camada de aplicação.
- **Fonte:** https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-load-balancer-attributes.html (citada pelo tópico 21; conferência na seção Conferência factual).
- **Destino:** aplicado: regra 2, checklist e exemplo do 18 usam a cadeia salto a salto (cliente < intermediário < servidor; 350 s leva a 420 s); exemplo do 21 mostra os três saltos. INDICE regra 11 já estava certo.

### A18 · média · [julgamento] · `19-dns.md` › Regra 12 e Antipadrões (verificação de saúde do roteamento por DNS)
- **Problema:** a regra 12 manda que as verificações de saúde do roteamento por DNS "avaliem a capacidade real de atender (caminho de dependências), e não só a porta aberta", e o antipadrão repete ("incluindo dependências críticas"). O tópico 10 do mesmo assunto adota a posição oposta para toda decisão automática de retirada (regra 8: "EVITAR dependências compartilhadas por toda a frota na prontidão"; nota: "verificações profundas ficam fora do caminho de decisão automática"), e `resiliencia-e-tolerancia-a-falhas/16` regras 13–14 fazem o mesmo para o balanceador. No DNS o risco é maior: uma dependência compartilhada entre regiões (identidade, banco global) reprova todas as regiões de uma vez, e uma oscilação move o tráfego inteiro com latência de TTL para ir e para voltar. A ressalva "sem criar acoplamento perigoso" e o modo de último recurso não dizem o que pode entrar.
- **Consequência:** failover regional disparado por falha que a outra região também tem; tráfego em pingue-pongue entre regiões.
- **Correção:** "A verificação usada pelo DNS testa o que é **próprio daquele destino** (ponto de entrada responde, capacidade local, dependências exclusivas da região); dependência compartilhada entre os destinos fica fora, porque reprova todos juntos. Exigir N falhas consecutivas e tempo mínimo antes de voltar. Manter o modo de último recurso." Remeter a `10` regra 8.
- **Fonte:** não se aplica (coerência com `10-verificacoes-de-saude-e-prontidao.md` e `resiliencia-e-tolerancia-a-falhas/16`).
- **Destino:** aplicado: regra 12, checklist e antipadrões testam só o que é próprio do destino, com N falhas, tempo mínimo para voltar e último recurso.

### A19 · baixa · [verificável] · `20-tls-e-gestao-de-certificados.md` › Regra 3 e Exemplo (limiar de alerta de expiração); `29-antipadroes-e-criterios-de-escolha-em-infraestrutura.md` › Antipadrões ("alerta em 30, 14 e 7 dias")
- **Problema:** o exemplo renova a dois terços da vida (resta um terço) e a sonda externa alerta com `c.dias_ate_expirar < 14`, limiar fixo. A regra 14 do próprio tópico avisa que "intervalo fixo calibrado para validades antigas deixa de bastar quando a validade cai". Refazendo: com certificado de 45 dias a renovação começa com 15 dias restantes e o alerta dispara com 14, um dia depois; com validade de 30 dias ou menos (perfis curtos de emissor público, folhas de CA privada de horas a dias, que o tópico recomenda) o alerta fica disparado o tempo todo. A regra 3, por sua vez, sugere alertar "a um terço da vida restante", o mesmo instante em que a renovação normal começa, de modo que o alerta dispara em todo ciclo saudável. O tópico 29 repete o limiar fixo ("alerta em 30, 14 e 7 dias"): com 45 dias de validade e renovação aos 15 restantes, o alerta de 30 dias fica aceso metade do tempo.
- **Consequência:** alerta permanente, que a equipe silencia, ou alerta que chega tarde demais; a "segunda barreira" deixa de existir.
- **Correção:** limiar proporcional e posterior à janela de renovação: "alertar quando restar menos que metade da janela de renovação (por exemplo, um sexto da validade) e escalar quando restar um doze avos"; no exemplo, `alertar_se(c.restante < cert.validade_total / 6 or c.cadeia_invalida)`.
- **Fonte:** não se aplica (aritmética); cronograma de validade em https://letsencrypt.org/2025/12/02/from-90-to-45 (ver Conferência factual).
- **Destino:** aplicado: alerta com menos de um sexto da validade e escalada com menos de um doze avos, em 20 e 29; a sonda também alerta quando a conexão falha.

### A20 · alta · [verificável] · `23-descoberta-de-servicos.md` › Regra 6 e Exemplo (`chamar`)
- **Problema:** o laço do consumidor repete até 3 vezes em outra instância sempre que `ok(resposta)` é falso: `resposta = enviar(i, requisicao, timeout_conexao=200ms)`; `se ok(resposta): retornar`; senão `marcar_suspeita(i)` e nova tentativa. Não distingue falha de conexão (a requisição não saiu) de erro devolvido pela aplicação ou de queda depois do envio, nem consulta se a operação é idempotente. Percorrendo "queda no meio": a instância recebe o pedido de pagamento, processa e cai antes de responder; o consumidor reenvia a outra instância e o pagamento é feito duas vezes. Um erro 4xx ou 5xx legítimo também marca a instância como suspeita e é repetido três vezes.
- **Consequência:** efeito duplicado em operação não idempotente e amplificação de carga (3×) quando o serviço está em erro; contradiz o tópico 18 (regras 5 e 6 e o exemplo, que só troca a conexão se `req.idempotente`) e a política de retentativa de `resiliencia-e-tolerancia-a-falhas`.
- **Correção:** no exemplo, repetir em outra instância só quando a falha for de **estabelecimento de conexão** (nada foi enviado) ou quando `requisicao.idempotente`; resposta de erro da aplicação volta ao chamador sem marcar suspeita; a quantidade de tentativas fica sob o orçamento de retentativa do assunto de resiliência. Na regra 6, trocar "nova tentativa em outra instância" por "nova tentativa em outra instância quando a conexão não chegou a ser estabelecida, ou quando a operação é idempotente".
- **Fonte:** não se aplica (percurso do pseudocódigo; coerência com `18` regras 5–6).
- **Destino:** aplicado: regra 6, Conceitos, checklist, antipadrão e exemplo separam falha ao conectar (outra instância) de tempo esgotado após o envio (resultado desconhecido: só repete se idempotente), com prazo, limite e orçamento de resiliencia-e-tolerancia-a-falhas/05.

### A21 · baixa · [verificável] · `23-descoberta-de-servicos.md` › Exemplo (autorregistro) e parágrafo final
- **Problema:** (1) `ao_receber_sinal_de_termino` faz `registro.remover(lease)` e dorme a janela de propagação, mas o `agendar_a_cada(10s): registro.renovar(lease)` continua ativo. Em registros em que renovar um lease inexistente recria o registro (ou devolve "não encontrado" e a biblioteca cliente se registra de novo), a instância volta à lista em até 10 s, no meio da drenagem. (2) O parágrafo final diz que "a espera no término deve cobrir" `lease_ttl + propagação + consulta`; na saída graciosa o lease é removido explicitamente, então `lease_ttl` (30 s) não entra: ele só vale para morte abrupta. Somá-lo consome o prazo de desligamento do tópico 11 sem ganho.
- **Consequência:** instância em drenagem reaparece como destino; ou espera de término inflada em 30 s, que estoura o orçamento de desligamento.
- **Correção:** no exemplo, `cancelar(batimento)` antes de `registro.remover(lease)`. No parágrafo: "orçamento de defasagem na morte abrupta ≈ `lease_ttl` + varredura + propagação + consulta; na saída graciosa a espera cobre só propagação + consulta, porque a remoção é explícita".
- **Fonte:** não se aplica (percurso do pseudocódigo).
- **Destino:** aplicado: o batimento é cancelado antes da remoção; `lease_ttl` só entra na morte abrupta; a suspeita de partição é avaliada antes de expirar.

### A22 · baixa · [julgamento] · `24-gateway-de-api.md` › Exemplo (`disjuntor: abrir_apos 50% de erros em 10s`)
- **Problema:** o disjuntor do exemplo abre por taxa de erro em janela de tempo sem volume mínimo. `resiliencia-e-tolerancia-a-falhas/07-circuit-breaker.md` regra 3 exige "taxa de erro em janela com volume mínimo", justamente porque sem ele o disjuntor abre com 1 erro em 2 chamadas.
- **Consequência:** rota de pouco tráfego (madrugada, rota administrativa) é cortada por um único erro.
- **Correção:** `disjuntor: abrir_apos 50% de erros em 10s com no minimo 20 chamadas na janela`.
- **Fonte:** não se aplica (coerência com `resiliencia-e-tolerancia-a-falhas/07`).
- **Destino:** aplicado: volume mínimo de 20 chamadas na janela.

### A23 · baixa · [julgamento] · `25-malha-de-servicos.md` › Conceitos (consequência central), Regra 3 e Exemplo
- **Problema:** "o plano de dados deve continuar funcionando com a última configuração conhecida quando o plano de controle estiver indisponível" é apresentado sem prazo, e o exemplo usa `certificado de carga com validade 24 h, rotação automática` emitido pelo próprio plano de controle. Com o plano de controle fora, os certificados não são renovados; como a rotação ocorre antes do fim da validade, os primeiros vencem poucas horas depois, e a partir daí a criptografia mútua falha carga a carga. Instâncias novas (escala, reinício) nem chegam a obter certificado.
- **Consequência:** equipe trata a queda do plano de controle como evento sem urgência e descobre a indisponibilidade em cascata horas depois; o teste da regra 3 ("derrubar o plano de controle e verificar o tráfego") passa se durar minutos.
- **Correção:** acrescentar à consequência central: "a tolerância dura no máximo a validade restante dos certificados de carga e só vale para instâncias que já existiam"; na regra 3, pedir que o teste dure mais que o intervalo de rotação e inclua criação de instância nova; na regra 14, alarmar pelo menor tempo restante de certificado da frota; escolher a validade (regra 5) como compromisso entre exposição e autonomia.
- **Fonte:** não se aplica (percurso do exemplo).
- **Destino:** aplicado: tolerância limitada à validade restante e a instâncias existentes; teste mais longo que o intervalo de rotação e com instância nova; alarme pela menor validade da frota.

### A24 · média · [verificável] · `26-segmentacao-de-rede.md` › Exemplo (política por carga)
- **Problema:** a microssegmentação do exemplo aplica `política negar-tudo` (sem regras de entrada nem de saída) e `política pedidos` com `saída para carga=catalogo porta 8080` apenas. Como as permissões são aditivas sobre a negação, a carga `pedidos` não tem saída para o serviço de nomes nem para o banco (a permissão `saída para grupo dados porta 5432` está só no filtro do grupo, que não se sobrepõe à política por carga). O exemplo comete o erro que a regra 14 e a linha de Antipadrões do próprio tópico descrevem ("Negação total de saída aplicada sem permitir resolução de nomes").
- **Consequência:** quem copia o exemplo tem a carga sem resolver `catalogo` e sem alcançar os dados; o sintoma é tempo esgotado de resolução, difícil de ligar à política.
- **Correção:** acrescentar ao exemplo uma `política infraestrutura-minima` (todas as cargas: saída para o serviço de nomes, porta 53 em UDP e TCP; entrada das verificações de saúde) e, em `pedidos`, `saída para grupo dados porta 5432`; incluir nos testes de intenção `espera permitido: aplicação-pedidos -> serviço de nomes:53`.
- **Fonte:** não se aplica (percurso do exemplo contra a regra 14 e o antipadrão do próprio tópico).
- **Destino:** aplicado: política mínima de nomes (UDP e TCP) e verificações de saúde; caminhos gateway, pedidos, catalogo e dados completos; grupo gestão com entrada correspondente; testes positivos incluídos.

### A25 · média · [verificável] · `27-conectividade-privada-e-trafego-de-saida.md` › Exemplo (`plano_de_enderecos` e `filtro_anuncia`)
- **Problema:** dois prefixos do exemplo não são blocos válidos. `reservado_regiao_2: 10.110.0.0/12` e `filtro_anuncia=[10.100.0.0/12]`: um /12 em `10.x` só começa em múltiplo de 16 no segundo octeto. Ambos normalizam para `10.96.0.0/12` (10.96.0.0 a 10.111.255.255), isto é, o mesmo bloco, e esse bloco contém a região 1 inteira (`10.100.0.0/20`, `10.101.0.0/16`, `10.102.0.0/16`). A "reserva da região 2" se sobrepõe à região 1, e o anúncio da região 1 cobre a reserva da região 2.
- **Consequência:** o exemplo do tópico cuja regra 1 é "faixas disjuntas, com verificação automática de sobreposição" contém sobreposição; quem deriva o plano dele anuncia à rede local um agregado que engole a outra região.
- **Correção:** `regiao_1: 10.100.0.0/14` (10.100 a 10.103, contém concentrador e raios), `filtro_anuncia=[10.100.0.0/14]`, `reservado_regiao_2: 10.104.0.0/14`.
- **Fonte:** não se aplica (aritmética de prefixos).
- **Destino:** aplicado: região 1 em 10.100.0.0/14 e região 2 em 10.104.0.0/14, sem sobreposição; prefixos de todos os exemplos da pasta validados com `ipaddress` em modo estrito.

### A26 · baixa · [verificável] · `27-conectividade-privada-e-trafego-de-saida.md` › Exemplo (orçamento de portas); `18-fundamentos-de-rede-para-aplicacoes.md` › Exemplo (NAT)
- **Problema:** a conta conclui "com 3 zonas, cada tradutor atende ~1/3 do pico: 40.000 por tradutor -> 1 endereço por zona basta, com folga pequena". Refazendo com a queda de uma zona (o cenário que justifica um tradutor por zona): as cargas das duas zonas restantes absorvem o pico, 120.000 / 2 = 60.000 conexões por tradutor, acima das 55.000 de um endereço. Além disso o tópico 18 dimensiona o mesmo recurso com fator de folga (`teto(alvo / (0.5 * 55_000))`, que daria 2 endereços para 40.000) e este tópico sem fator: os dois exemplos dão respostas diferentes para a mesma pergunta.
- **Consequência:** esgotamento de portas exatamente durante a falha de zona; duas fórmulas no mesmo assunto.
- **Correção:** "dimensionar por zona para o pico com uma zona a menos: 120.000 / 2 = 60.000 -> 2 endereços por zona (com a folga de 50% do tópico 18: 60.000 / 27.500 -> 3)". Usar a mesma fórmula nos dois tópicos.
- **Fonte:** https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html (aberta em 2026-12-24): "Each IPv4 address can support up to 55,000 simultaneous connections to each unique destination".
- **Destino:** aplicado: mesma conta em 18 e 27: 50% de folga e uma zona fora dão 3 endereços por zona, 9 no total.

### A27 · alta · [verificável] · `28-manutencao-e-atualizacao-da-plataforma-de-execucao.md` › Conceitos (instância interrompível), Regra 45 e Exemplo
- **Problema:** o texto generaliza "aviso curto (da ordem de dois minutos)", a regra 45 fala em "além dos dois minutos" e o exemplo fixa `periodo_desligamento: 30s  // menor que o aviso de retirada (120s)`. Dois minutos é o aviso de um provedor. Em outro, a retirada vem "with 30 seconds' notice", entregue em melhor esforço "up to 30 seconds prior"; num terceiro, o aviso prévio padrão é de 0 s e o desligamento é "best effort and up to 30 seconds". Com 30 s de aviso, um período de desligamento de 30 s mais até 5 s de sondagem do observador não cabe.
- **Consequência:** o leitor fora do provedor de referência copia 30 s de desligamento (ou os 37 s do tópico 11) e tem instâncias mortas no meio do trabalho em toda retirada.
- **Correção:** "aviso curto, de **30 segundos a 2 minutos conforme o provedor**, em melhor esforço; levantar o valor do provedor antes de fixar o período de desligamento". Regra 45: "além do aviso final". No exemplo: `periodo_desligamento <= aviso_do_provedor - intervalo_de_sondagem - margem` (com aviso de 30 s e sondagem de 5 s: no máximo 15 a 20 s), e a linha de Decisões "Aviso do provedor menor que o desligamento gracioso" passa a citar esse cálculo.
- **Fonte:** https://learn.microsoft.com/en-us/azure/virtual-machines/spot-vms e https://docs.cloud.google.com/compute/docs/instances/spot (abertas em 2026-12-24; trechos acima); https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/spot-instance-termination-notices.html confirma os dois minutos só para o provedor citado pelo tópico.
- **Destino:** aplicado: aviso de 30 s a 2 min conforme o provedor, ou sem aviso separado; prazo derivado como aviso menos sondagem menos margem, com os 47 s do tópico 11 como exemplo. Fontes dos três provedores abertas.

### A28 · média · [julgamento] · `28-manutencao-e-atualizacao-da-plataforma-de-execucao.md` › Exemplo (observador de aviso de retirada) e Regra 40
- **Problema:** o observador faz `isolar(este_no); drenar(este_no, timeout = aviso.tempo_restante - 10s)`, e `drenar` é definido no tópico como despejo "respeitando orçamento de interrupção". O próprio tópico diz que o orçamento não bloqueia a retirada pelo provedor e que retiradas são correlacionadas (regras 43 e 44). Percorrendo duas execuções simultâneas: dois nós interrompíveis recebem aviso juntos, cada um com uma réplica de `pagamentos` (`maximo_indisponivel: 1`). O primeiro despejo passa; o segundo é recusado pelo orçamento até a réplica substituta ficar pronta, o que não acontece dentro do aviso. A segunda réplica nunca recebe o sinal de término e é morta com a máquina, sem drenagem.
- **Consequência:** o mecanismo criado para dar desligamento gracioso nega o desligamento gracioso justamente quando há retirada em massa.
- **Correção:** no observador: tentar o despejo pelo caminho que respeita o orçamento; para o que for recusado, quando restar `periodo_desligamento + margem` do aviso, encerrar a instância diretamente com o período de desligamento (o nó vai sumir de qualquer modo; o orçamento não tem o que proteger). Registrar a exceção na regra 14 ("nunca forçar sem decisão": aqui a decisão é prévia e automática) e na regra 40.
- **Fonte:** não se aplica (percurso do exemplo com duas retiradas simultâneas).
- **Destino:** aplicado: o observador tenta o despejo com orçamento até restar o período de desligamento e então encerra diretamente; exceção escrita nas regras 14 e 40, Decisões e antipadrão; aviso ausente tratado.

### A29 · alta · [verificável] · `29-antipadroes-e-criterios-de-escolha-em-infraestrutura.md` › Regra 8
- **Problema:** a regra manda usar "dependências externas apenas para decidir se recebe tráfego", e o próprio "Porque" descreve o dano de fazer isso ("verificação que falha quando o banco falha reinicia **ou remove** toda a frota ao mesmo tempo"). O tópico de origem diz o contrário: `10` regra 8 ("EVITAR dependências compartilhadas por toda a frota na prontidão") e a nota que adota a posição restritiva; a linha de Antipadrões do próprio 29 também ("prontidão com tolerância e sem checagem profunda de dependência compartilhada"). O exemplo do tópico 28 tem o mesmo desvio: `prontidao: somente_apos_inicializar_e_dependencias_ok`, sem dizer que são só as dependências exclusivas da instância.
- **Consequência:** a síntese que o leitor consulta antes de ir à produção autoriza a prontidão a checar o banco compartilhado, que é a causa do antipadrão "verificação de saúde que derruba a frota" listado logo abaixo.
- **Correção:** "DEVE escrever verificações de saúde que avaliem só o estado do próprio processo para decidir reinício; para decidir se recebe tráfego, só o que é próprio da instância (inicialização concluída, dependências exclusivas dela, capacidade local). Dependência compartilhada pela frota fica fora da decisão automática e vai para alarme." No exemplo do 28: `prontidao: somente_apos_inicializar  // dependências compartilhadas ficam fora (ver 10, regra 8)`.
- **Fonte:** não se aplica (contradição interna e com `10-verificacoes-de-saude-e-prontidao.md` regra 8).
- **Destino:** aplicado: regra 8 e checklist do 29, regra 54, checklist e exemplo do 28, regra 3 do 09 e regra 5 do INDICE: prontidão só com o que é próprio da instância.

### A30 · baixa · [verificável] · `30-computacao-na-borda-e-webassembly.md` › Conceitos (ambiente de execução típico)
- **Problema:** "Memória por instância limitada (da ordem de centenas de MB, incluindo memória do Wasm)". A fonte que o tópico cita para os limites dá 128 MB por isolado, contando a memória do runtime e as alocações de Wasm.
- **Consequência:** quem orça a lógica com "centenas de MB" (300, 500) estoura o limite real; a regra 2 manda projetar dentro dele.
- **Correção:** "da ordem de uma centena de MB (128 MB no provedor de referência), incluindo memória do Wasm; confirmar o valor do provedor".
- **Fonte:** https://developers.cloudflare.com/workers/platform/limits/ (aberta em 2026-12-24): 128 MB por isolado.
- **Destino:** aplicado: "da ordem de uma centena de MB", com 128 MB no provedor consultado.

## Conferência factual

| Afirmação | Tópico | URL aberta | Resultado |
|---|---|---|---|
| Limite de processador é teto aplicado por estrangulamento; limite de memória é reativo, aplicado por morte do processo sob pressão | 07 | https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/ | sustenta ("cpu limits are enforced by CPU throttling"; "memory limits are enforced reactively") |
| "Só cargas que excedem a própria reserva são candidatas" ao despejo por pressão de recurso | 07 | https://kubernetes.io/docs/concepts/scheduling-eviction/node-pressure-eviction/ | sustenta em parte: são as primeiras; as demais são despejadas por último e podem sair se daemons de sistema excederem o reservado (A09) |
| Limites típicos de função: duração de dezenas de minutos, memória até ~10 GB, carga útil ~6 MB síncrona e ~1 MB assíncrona, ~1.000 descritores, imagem ~10 GB | 08 | https://docs.aws.amazon.com/lambda/latest/dg/gettingstarted-limits.html | sustenta (a página dá hoje 30 min de duração máxima, 10.240 MB, 6 MB / 1 MB, 1.024 descritores, 10 GB; as ordens de grandeza do tópico continuam válidas) |
| Recuo exponencial de reinício: início em dezenas de segundos ou menos, teto de poucos minutos, zerado após alguns minutos estáveis | 09 | https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/ | sustenta ("10s, 20s, 40s, …, capped at 300 seconds"; zera após 10 minutos; teto por nó agora configurável entre 1 s e 300 s) |
| Espalhamento estrito deixa a carga não agendada; domínios vêm dos nós existentes | 06 | https://kubernetes.io/docs/concepts/scheduling-eviction/topology-spread-constraints/ | sustenta; a mesma página mostra que nós marcados continuam na conta por padrão (A10) |
| Ocioso da aplicação maior que o do balanceador, senão 502 | 21 (regras 14–15) | https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-load-balancer-attributes.html | sustenta ("configure the idle timeout of your application to be larger than the idle timeout configured for the load balancer"); o exemplo do tópico 18 não segue (A17) |
| 55.000 conexões simultâneas por endereço e por destino; até 8 endereços; queda por inatividade em 350 s com RST | 18, 27 | https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-basics.html e https://docs.aws.amazon.com/vpc/latest/userguide/nat-gateway-troubleshooting.html | sustenta |
| Espera final de 2×MSL = 4 min; keepalive opcional, desligado por padrão, intervalo ≥ 2 h; MSS padrão 536/1220 | 18 | https://www.rfc-editor.org/rfc/rfc9293.html | sustenta |
| TTL negativo = menor entre SOA MINIMUM e TTL do SOA; falha de servidor guardada por no máximo 5 min; dado vencido servido com TTL de 30 s e idade máxima de 1 a 3 dias | 19 | https://www.rfc-editor.org/rfc/rfc2308 e https://www.rfc-editor.org/rfc/rfc8767 | sustenta |
| Validade de certificado público em redução para 45 dias; renovar a dois terços; intervalo fixo deixa de bastar; três tipos de desafio, curinga só pelo de DNS | 20 | https://letsencrypt.org/2025/12/02/from-90-to-45 e https://letsencrypt.org/docs/challenge-types/ | sustenta (perfil opcional de 45 dias desde 13/05/2026; padrão de 64 dias em 10/02/2027 e de 45 dias em 16/02/2028; a página de desafios segue listando três tipos) |
| API de entrada L7 congelada, estável e sem previsão de remoção | 22 | https://kubernetes.io/docs/concepts/services-networking/ingress/ | sustenta ("has been frozen"; "no plans to remove") |
| Aviso de retirada "da ordem de dois minutos", em melhor esforço, sondado a cada 5 s | 28 | https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/spot-instance-termination-notices.html, https://learn.microsoft.com/en-us/azure/virtual-machines/spot-vms, https://docs.cloud.google.com/compute/docs/instances/spot | não sustenta como regra geral: 2 min, melhor esforço e sondagem de 5 s valem para um provedor; em outro o aviso é de 30 s; num terceiro o aviso prévio padrão é 0 s (120 s opcional) e o desligamento dura até 30 s (A27) |
| Três versões menores mantidas; agente de nó pode estar atrás e nunca à frente do servidor de API; não pular versão menor | 28 | https://kubernetes.io/releases/version-skew-policy/ | sustenta (agente até três versões menores atrás) |
| Memória por instância na borda "da ordem de centenas de MB" | 30 | https://developers.cloudflare.com/workers/platform/limits/ | sustenta em parte: 128 MB por isolado (A30) |
| Versão estável das interfaces de sistema usa o modelo de componentes; a linha mais recente traz assincronia nativa | 30 | https://wasi.dev/releases | sustenta (0.2 "Stable, superseded by 0.3"; 0.3 "Stable, current", com `async func`, `stream<T>`, `future<T>`) |

Não conferidos em fonte (ficam como "não confirmado", sem achado): números do monitor de microVM citados em `04` (tempo de partida, taxa de criação e sobrecarga de memória; o artigo é PDF e não foi aberto); janela de 100 ms da cota de processador e a nota sobre o defeito de contabilidade de cota em kernels de 2018–2019 em `07` (a página aberta confirma o mecanismo, não o período nem o histórico); ordem entre gancho de pré-término, prazo de carência e retirada do endpoint em `11` (a seção detalhada mudou de página e não foi reaberta); padrão de cache de resolução do runtime citado em `19` regra 5.

Conferidos depois, na aplicação (2026-12-25): os quatro itens acima se confirmam na fonte. microVM: menos de 125 ms, até 150 por segundo por hospedeiro, menos de 5 MB (artigo do Firecracker; o tópico dizia MiB e foi corrigido). Cota: período padrão de 100 ms (cgroup v2) e defeito de kernel descrito nos dois artigos citados. Término: o gancho termina antes do sinal, no mesmo prazo de carência, com a retirada do destino em paralelo (https://kubernetes.io/docs/concepts/workloads/pods/pod-termination/). Cache de resolução: positivo sem expiração quando há gerenciador de segurança.

## Cobertura

| Tópico | Lido por inteiro | Achados |
|---|---|---|
| INDICE | sim | sem achados próprios (citado em A06 e A17) |
| 01-fundamentos-de-infraestrutura-e-runtime | sim | A01, A06 |
| 02-aplicacao-de-doze-fatores | sim | A02, A06 |
| 03-modelos-de-computacao-e-criterios-de-escolha | sim | sem achados |
| 04-isolamento-e-virtualizacao | sim | A03 |
| 05-imagens-de-conteiner | sim | sem achados |
| 06-orquestracao-de-conteineres | sim | A10 |
| 07-gestao-de-recursos-do-processo | sim | A08, A09 |
| 08-mecanica-de-execucao-sem-servidor | sim | A11, A12 |
| 09-inicializacao-do-processo-e-sinais | sim | sem achados |
| 10-verificacoes-de-saude-e-prontidao | sim | sem achados |
| 11-desligamento-gracioso | sim | A04, A05, A07 |
| 12-armazenamento-no-runtime | sim | A13 |
| 13-configuracao-em-runtime | sim | A14 |
| 14-ambientes-e-paridade | sim | sem achados |
| 15-infraestrutura-como-codigo | sim | sem achados |
| 16-infraestrutura-imutavel | sim | A15 (e A12) |
| 17-organizacao-de-recursos-na-nuvem | sim | A16 |
| 18-fundamentos-de-rede-para-aplicacoes | sim | A17 (e A26) |
| 19-dns | sim | A18 |
| 20-tls-e-gestao-de-certificados | sim | A19 |
| 21-proxies-e-proxy-reverso | sim | sem achados |
| 22-entrada-de-trafego-e-borda | sim | sem achados |
| 23-descoberta-de-servicos | sim | A20, A21 |
| 24-gateway-de-api | sim | A22 |
| 25-malha-de-servicos | sim | A23 |
| 26-segmentacao-de-rede | sim | A24 |
| 27-conectividade-privada-e-trafego-de-saida | sim | A25, A26 |
| 28-manutencao-e-atualizacao-da-plataforma-de-execucao | sim | A27, A28 (e A06, A29) |
| 29-antipadroes-e-criterios-de-escolha-em-infraestrutura | sim | A29 (e A19) |
| 30-computacao-na-borda-e-webassembly | sim | A30 |

Contas refeitas sem divergência: blocos e sub-redes do exemplo de `26` (quatro /12, /22 e /26 alinhados e disjuntos); margem de troca de DNS de `19` (3600 + 60 + 300 = 3960 s; 420 s após a troca); cadeia de tempos de `21` (60 ≥ 55 ≥ 50 ≥ 45; 30 < 65); índice do endereço do cliente em `21`; orçamento de interrupção de `28` (5 réplicas, mínimo 4, 1 indisponível); `ceil(120.000 / 55.000) = 3` em `27`. Disponibilidade composta e RTO/RPO não aparecem nesta pasta (busca por `RTO`, `RPO` e `99,9` sem ocorrências; o tema está em `resiliencia-e-tolerancia-a-falhas/19`). Quórum aparece só como critério qualitativo (`12` antipadrões; `28` regras 2 e 46 e tabela de Decisões), sem número de réplicas a refazer.

Coerência com os assuntos vizinhos indicados: `resiliencia-e-tolerancia-a-falhas` (sondas: A18 e A29 divergem da posição comum a `10` e a `resiliencia/16`; disjuntor: A22; drenagem: A06); `concorrencia-e-estado/13` regra 11 e `sistemas-distribuidos-e-consistencia/12` (regra 27 e antipadrão do lease que sobrevive à pausa do processo): A04 contradiz ambos; `seguranca-por-design/06` (saída por proxy, resolução única) coerente com `27`; `seguranca-por-design/10` regra 15: A12; `tempo-dinheiro-e-identificadores/04` e `05` (monotônico para duração local, instante absoluto para prazo persistido) e `sistemas-distribuidos-e-consistencia/02`: sem contradição com `20` regra 12 (sincronizar relógios de quem emite ou valida certificado), com o lease de `23` (expiração contada no registro) nem com `30` regra 16.

## Temas ausentes do Atlas

- **Operação em IPv6 e pilha dupla**: plano de endereços nas duas famílias, tradução entre famílias na saída, políticas de rede e listas de permissão que precisam existir em dobro, registros de nome das duas famílias e ordem de tentativa do cliente. A busca em `assuntos/` só encontra menções pontuais (MSS em `18`, registro AAAA em `19`, faixas mapeadas em `seguranca-por-design/06`, e `apis-e-contratos/19`); os tópicos 26 e 27 planejam endereços só em IPv4.

Conferidos e **não** ausentes: escalonamento automático (`escalabilidade-e-performance/23-elasticidade-e-autoscaling.md`), recuperação de desastre com RTO/RPO (`resiliencia-e-tolerancia-a-falhas/19`), recarga de segredo no consumidor (`seguranca-por-design/10`, regra 15).

## Veredito

A pasta é sólida no texto normativo: regras e conceitos de 30 tópicos resistiram à conferência em fonte (12 de 15 afirmações sustentadas por inteiro) e conversam bem entre si e com os assuntos vizinhos. Os defeitos se concentram nos **exemplos**, que foram escritos para o caminho feliz e quebram quando percorridos com queda, repetição ou duas execuções: 22 dos 30 achados tocam pseudocódigo ou conta de exemplo. Os três problemas mais importantes:

1. **A04**: o desligamento gracioso libera a liderança antes de parar o trabalho, o que cria dois líderes e contradiz `concorrencia-e-estado/13`.
2. **A20 e A29**: o consumidor da descoberta de serviços repete operação não idempotente em outra instância (efeito duplicado), e a síntese do tópico 29 autoriza dependência compartilhada na prontidão, contra o tópico 10; no mesmo grupo de coerência entre tópicos estão A17, A18 e A06.
3. **Capacidade interrompível** (A27, A28): o aviso de dois minutos é de um provedor só (30 s ou menos em outros), e o observador que respeita o orçamento deixa réplicas sem sinal de término na retirada em massa.
