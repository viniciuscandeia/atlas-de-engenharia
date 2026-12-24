---
assunto: banco-de-dados
topico: replicacao-e-replicas-de-leitura
resumo: Cópias do banco em vários nós (líder-seguidor, multi-líder, sem líder), modos síncrono/assíncrono/semissíncrono, atraso de replicação e anomalias de leitura, roteamento de leituras, conflitos, promoção segura e monitoramento.
quando_ler: ao adicionar réplica de leitura, ao decidir o que lê da réplica e o que lê do primário, ao escolher modo de replicação por durabilidade, ao desenhar promoção de réplica, ou ao avaliar escrita em mais de uma região
relacionados: [banco-de-dados/11-acesso-a-dados-pela-aplicacao, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/13-locks-e-contencao-no-banco, banco-de-dados/15-migrations-de-schema, banco-de-dados/16-particionamento, banco-de-dados/18-sharding, banco-de-dados/23-cdc-captura-de-mudancas, banco-de-dados/24-operacao-e-saude-do-banco]
---
# Replicação e réplicas de leitura

## Conceitos

**Replicação** é manter cópias dos mesmos dados em mais de um nó. Resolve três problemas distintos, e cada um pede decisões diferentes: (1) **disponibilidade e durabilidade** (sobreviver à perda de um nó sem perder dados), (2) **escala de leitura** (distribuir consultas entre cópias) e (3) **latência geográfica** (dados perto do usuário). Replicação **não** escala escrita: toda escrita precisa chegar a toda cópia. Para escalar escrita, ver [18-sharding](./18-sharding.md) e [16-particionamento](./16-particionamento.md).

**Dificuldade central.** Dados que não mudam são triviais de copiar. O problema é propagar mudanças e decidir o que cada leitor pode ver enquanto a propagação ocorre. Toda a disciplina se resume a: quem aceita escritas, quando a escrita é considerada durável, e quão defasada pode ser uma leitura.

### Topologias

| Topologia | Quem aceita escrita | Ordem das escritas | Conflito de escrita | Uso típico |
|---|---|---|---|---|
| **Líder-seguidor** (primário-réplica) | Um nó (líder) | Total, definida pelo líder | Não existe | Padrão para banco relacional |
| **Multi-líder** | Vários líderes, um por região ou dispositivo | Parcial; cada líder ordena as suas | Existe; precisa de resolução | Multi-região com escrita local, clientes offline |
| **Sem líder** (quórum) | Qualquer nó, via coordenador | Nenhuma ordem global | Existe; versões divergentes | Armazéns chave-valor de alta disponibilidade |

**Líder-seguidor.** O líder grava e emite um **fluxo de mudanças** ordenado (log de transações). Cada seguidor aplica o fluxo na mesma ordem. Seguidores atendem leitura; escrita direta neles é recusada. Variações: **cascata** (réplica alimenta réplica, reduzindo carga no líder ao custo de mais atraso) e **réplica atrasada de propósito** (defasagem deliberada para recuperar de erro humano; não serve para leitura nem para promoção).

### Formas de propagar

- **Física (por bloco/log de armazenamento).** Reproduz as alterações de página do motor, byte a byte. Cópia fiel de toda a instância. Exige mesma versão principal e mesmo formato de armazenamento. Seguidor é somente leitura. Não filtra por tabela.
- **Lógica (por linha).** Descreve a mudança em termos de tabela, chave e valores novos. Permite filtrar tabelas e colunas, replicar entre versões e entre motores diferentes, e manter tabelas extras no destino. Exige identidade de linha estável (chave primária ou equivalente). Costuma não propagar mudanças de esquema, sequências nem objetos grandes automaticamente.
- **Por instrução (statement).** Reenvia o comando SQL. Frágil: funções não determinísticas, ordem sem `ORDER BY` e gatilhos divergem entre nós. Preferir propagação por linha ou mista.
- **Por gatilho/aplicação.** Replicação construída em camada de aplicação ou ferramenta externa. Máxima flexibilidade, máximo custo de manutenção e de erro.

### Modos de confirmação

| Modo | A escrita retorna quando... | Perda ao falhar o líder | Latência de escrita | Disponibilidade de escrita |
|---|---|---|---|---|
| **Assíncrono** | Líder gravou localmente | Pode perder a cauda não enviada | Mínima | Não depende de réplica |
| **Semissíncrono** | Líder gravou e pelo menos uma réplica recebeu e gravou em disco (sem necessariamente aplicar) | Nenhuma de escrita confirmada, enquanto o modo se mantiver | +1 ida e volta de rede | Em geral recua para assíncrono após timeout |
| **Síncrono** | Réplica(s) exigida(s) confirmaram | Nenhuma | Latência da réplica mais lenta exigida | Bloqueia se faltar réplica exigida |
| **Síncrono por quórum** (qualquer *k* de *n*) | *k* de *n* réplicas confirmaram | Nenhuma, se promoção escolher réplica sobreposta | Latência da *k*-ésima mais rápida | Tolera *n−k* réplicas lentas ou fora |

Níveis intermediários de "o que a réplica fez antes de confirmar" existem e mudam a garantia: **recebeu** (em memória do sistema operacional), **gravou em disco**, **aplicou** (visível a consultas). Quanto mais à direita, maior a latência e a garantia. Só o nível **aplicou** permite ler na réplica sem defasagem após a confirmação.

**Síncrono total é raro.** Com várias réplicas, uma réplica lenta ou fora paralisa todas as escritas. Na prática "síncrono" significa um subconjunto pequeno de réplicas exigidas, em geral uma em outro domínio de falha, ou quórum.

### Atraso de replicação e anomalias de leitura

Em replicação assíncrona (e em síncrona que confirma antes de aplicar), uma leitura em réplica pode ver estado antigo. O sistema converge (**consistência eventual**), mas sem limite superior de tempo garantido. O atraso cresce com pico de escrita, transação longa, aplicação em thread única no seguidor, disco ou rede lentos, consulta pesada na réplica e réplica reiniciando.

Anomalias que o usuário percebe (garantias de sessão):

| Garantia violada | Sintoma | Exemplo |
|---|---|---|
| **Ler as próprias escritas** (read-your-writes) | Usuário grava e não vê o que gravou | Salva perfil, recarrega, vê o antigo |
| **Leituras monotônicas** | O tempo "anda para trás" entre duas leituras | Primeira leitura bate em réplica atualizada, segunda em atrasada; item some |
| **Escritas seguem leituras** (writes follow reads) | Resposta aparece antes da pergunta | Comentário visível sem o post a que responde |
| **Escritas monotônicas** | Escritas do mesmo cliente aplicadas fora de ordem | Só ocorre com múltiplos líderes ou escrita em vários nós |
| **Prefixo consistente** | Efeito visível antes da causa, em leituras de partições diferentes | Particionado: partição A adiantada em relação a B |

Líder único com fluxo ordenado já dá escritas monotônicas e escritas-seguem-leituras dentro de uma réplica. O que a aplicação precisa tratar é **ler as próprias escritas** e **leituras monotônicas**, porque o roteador pode alternar entre réplicas com atrasos diferentes.

### Quórum (sem líder)

Com *N* cópias, escrita exige *W* confirmações e leitura consulta *R* cópias. Com **R + W > N** os conjuntos se intersectam e a leitura encontra a última escrita confirmada em condições normais; a latência é a da mais lenta entre as *R* (ou *W*) exigidas. Efeito operacional: quórum frouxo mantém a escrita disponível, mas remove essa garantia; cópias divergentes dependem de reparo na leitura e de sincronização em segundo plano, que precisam ser monitorados; e quórum **não é linearizável** por padrão. Condições, exceções e mecanismos: ver [quóruns](../sistemas-distribuidos-e-consistencia/09-quoruns.md).

### Conflitos de escrita (multi-líder e sem líder)

Duas cópias aceitam escritas na mesma linha sem se verem. Prefira evitar o conflito: toda escrita de uma entidade vai ao mesmo líder (afinidade por dono, região ou chave), sabendo que a afinidade falha ao trocar de líder. Quando não der, a resolução é decisão de domínio (tipos convergentes, fusão por regra, guardar versões concorrentes); última escrita vence por relógio de parede **descarta escritas silenciosamente**. Estratégias e critérios: ver [conflitos em replicação multi-líder e sem líder](../sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider.md).

Multi-líder acrescenta riscos que o líder único não tem: violação de unicidade e de integridade referencial entre líderes, chaves autogeradas colidindo, gatilhos e restrições avaliados com visão parcial, e ciclos de replicação.

### Promoção, falha e divisão de cérebro

**Promoção** (failover) transforma uma réplica em novo líder. Passos: detectar falha, **cercar o líder antigo**, escolher candidata, garantir que ela tem todas as escritas confirmadas, torná-la gravável, redirecionar clientes, reconfigurar demais réplicas. O cerco vem primeiro porque, em falso positivo, o líder vivo continua confirmando escritas e invalida qualquer posição já medida.

Riscos do ponto de vista do banco:

- **Perda de escritas confirmadas (assíncrono):** a cauda do líder que não chegou a nenhuma réplica fica numa linha do tempo bifurcada no líder antigo.
- **Divisão de cérebro (split-brain):** dois nós se julgam líderes e aceitam escrita; os dados divergem sem fusão possível.
- **Reaproveitamento de chaves:** o novo líder atrasado reemite identificadores que o antigo já entregou (chaves autoincrementais, números de pedido), colidindo com caches e sistemas externos que já os viram.
- **Falso positivo de detecção:** timeout curto demais promove em pico de carga e causa a própria queda.
- **Líder antigo voltando:** deve ser **descartado ou refeito como réplica** (reclone ou rebobinamento verificado), nunca religado como líder nem simplesmente como réplica sem verificar divergência.

Estratégia de failover: ver [detecção de falhas e failover](../resiliencia-e-tolerancia-a-falhas/16-deteccao-de-falhas-e-failover.md). RTO/RPO e DR: ver [recuperação de desastre](../resiliencia-e-tolerancia-a-falhas/19-recuperacao-de-desastre-rto-e-rpo.md). Backup e restauração: ver [estratégia de backup](../ciclo-de-vida-dos-dados/10-estrategia-de-backup.md) e [restore testado](../ciclo-de-vida-dos-dados/11-restore-testado.md).

### Roteamento de leituras

Leitura pode ir à réplica quando tolera atraso. Leitura que **decide uma escrita** (ler-modificar-gravar, checar saldo, verificar unicidade, bloquear linha) **deve** ir ao líder. Técnicas para dar garantias de sessão sem forçar tudo no líder:

- **Leitura no líder após escrita recente:** por janela de tempo (ex.: 1 min após escrita do usuário), por entidade tocada ou por tipo de dado editável pelo próprio usuário.
- **Posição de log como token:** após cada escrita, a aplicação guarda a posição do log no líder; a leitura só vai a réplica cuja posição aplicada alcançou o token, ou espera até alcançar; senão cai no líder.
- **Afinidade de sessão:** cada sessão fixa uma réplica (por hash do usuário), garantindo leituras monotônicas; falha ao trocar de réplica.
- **Limite de atraso:** réplica com atraso acima do limite sai do conjunto de leitura.
- **Duas conexões distintas:** pool de escrita e pool de leitura, com a escolha explícita no ponto de uso, nunca "mágica" por inspeção do texto SQL.

Dentro de transação: **uma transação inteira usa um só nó**. Misturar leitura em réplica e escrita no líder na mesma transação lógica quebra o isolamento ([12-transacoes-e-niveis-de-isolamento](./12-transacoes-e-niveis-de-isolamento.md)). Balanceamento de carga genérico: ver [balanceamento de carga](../escalabilidade-e-performance/13-balanceamento-de-carga.md). Garantias de sessão como modelo de consistência: ver [garantias de sessão](../sistemas-distribuidos-e-consistencia/08-garantias-de-sessao.md).

### Conflito entre replicação e consulta na réplica

Na réplica física a aplicação do fluxo não pode ser pulada. Se uma consulta longa ainda lê versões de linha que o líder já removeu (limpeza de versões, soltura de bloqueio exclusivo por DDL), a réplica precisa escolher: **atrasar a aplicação** (aumenta atraso) ou **cancelar a consulta**. Ajustes:

- Réplica para alta disponibilidade/promoção: tolerância curta; consultas pesadas não rodam nela.
- Réplica para relatório: tolerância longa ou ilimitada; aceitar atraso e isolá-la da promoção.
- **Retorno de feedback ao líder** (a réplica informa a consulta mais antiga em curso para o líder não limpar versões necessárias) reduz cancelamentos ao custo de **inchaço no líder**.

## Regras

1. **DEVE** tratar toda réplica assíncrona como potencialmente defasada e escrever a aplicação para isso. Porque: o atraso não tem teto garantido e aparece justamente sob carga e falha.
2. **DEVE** enviar ao líder toda leitura que antecede uma decisão de escrita (ler-modificar-gravar, checar unicidade, saldo, estoque, `SELECT ... FOR UPDATE`). Porque: decidir com dado velho gera escrita incorreta que nenhuma réplica corrige depois.
3. **DEVE** garantir "ler as próprias escritas" para dados que o próprio usuário acabou de alterar (por token de posição, janela de leitura no líder ou espera pela réplica). Porque: é a anomalia que o usuário mais percebe e reporta como bug.
4. **DEVE** garantir leituras monotônicas por sessão (token com a maior posição já lida; afinidade de réplica só reduz trocas e não cobre a troca). Porque: alternar entre réplicas com atrasos diferentes faz dados aparecerem e sumirem.
5. **DEVE** executar cada transação inteira em um único nó. Porque: isolamento e atomicidade só valem dentro de um nó.
6. **DEVE** definir, por tipo de escrita, o nível de durabilidade exigido (assíncrono, semissíncrono, síncrono por quórum) e documentar a perda máxima aceitável. Porque: o padrão assíncrono perde escritas confirmadas ao falhar o líder.
7. **DEVE** garantir que o líder antigo seja **cercado** (impedido de aceitar escrita) antes de medir posições e escolher a candidata. Porque: sem cerco, dois líderes divergem e a reconciliação é manual e com perda; e posição medida com o líder vivo não inclui o que ele confirmou depois.
8. **DEVE** promover apenas réplica cuja posição de log alcança todas as escritas confirmadas (síncrona ou de quórum) ou cujo atraso esteja dentro do limite de perda aceito. Porque: promover réplica atrasada transforma atraso em perda definitiva.
9. **DEVE** monitorar atraso por réplica em **tempo** e em **volume de log**, separando o gargalo em envio (rede/líder), recebimento e aplicação (réplica). Porque: tempo sozinho engana em líder ocioso; bytes sozinhos não dizem o impacto ao usuário.
10. **DEVE** tirar do conjunto de leitura a réplica cujo atraso excede o limite definido, e voltar a incluí-la só depois de recuperar. Porque: evita servir dados muito velhos sem derrubar o serviço.
11. **DEVE** limitar a retenção de log do líder por réplica lenta ou desconectada (retenção máxima), com alerta antes de encher o disco. Porque: um mecanismo de retenção para réplica desconectada pode esgotar o disco do líder e derrubá-lo.
12. **DEVE** replicar mudanças de esquema de forma planejada: em replicação lógica elas não propagam sozinhas; em física propagam, mas bloqueios exclusivos do líder viram conflito na réplica. Ver [15-migrations-de-schema](./15-migrations-de-schema.md). Porque: ordem errada quebra a aplicação do fluxo ou cancela consultas.
13. **DEVERIA** preferir propagação por linha (ou mista) à propagação por instrução. Porque: instrução reexecutada em outro nó diverge com funções não determinísticas.
14. **DEVERIA** usar semissíncrono ou quórum com ao menos uma réplica em domínio de falha distinto (outra zona) para dados cuja perda é inaceitável. Porque: réplica no mesmo domínio cai junto com o líder.
15. **DEVERIA** definir o comportamento ao faltar réplica exigida de forma explícita: bloquear escrita (prioriza durabilidade) ou recuar para assíncrono (prioriza disponibilidade). Porque: o padrão de cada sistema varia, e a escolha é de negócio.
16. **DEVERIA** dedicar réplicas por finalidade (leitura da aplicação, relatório pesado, candidata a promoção, atrasada de propósito). Porque: consulta longa de relatório degrada a réplica que precisa ficar alcançável.
17. **DEVERIA** fazer o cliente descobrir o líder por camada de roteamento (proxy, serviço de descoberta) e não por endereço fixo ou cooperação do nó antigo. Porque: dependência do nó falho para redirecionar atrasa e arrisca divisão de cérebro.
18. **DEVERIA** testar promoção e reentrada do líder antigo regularmente, incluindo partição de rede. Porque: failover nunca exercitado falha quando necessário.
19. **EVITAR** multi-líder quando um líder por região com leitura local resolve. Porque: conflito, unicidade e integridade entre líderes são problemas de produto, não só de infraestrutura.
20. **EVITAR** última escrita vence por relógio de parede para dados que importam. Porque: descarta escritas sem aviso e quebra com deriva de relógio.
21. **EVITAR** usar réplica de leitura para esconder consulta ruim ou falta de índice. Porque: réplica multiplica custo; ver [09-indices](./09-indices.md) e [10-otimizacao-de-consultas](./10-otimizacao-de-consultas.md).
22. **EVITAR** roteamento automático de leitura por inspeção do texto SQL em ponto central sem exceções por contexto. Porque: leituras dentro de transação, de decisão de escrita ou pós-escrita acabam indo à réplica por engano.
23. **EVITAR** colocar a réplica síncrona exigida em enlace de alta latência (outra região) para todo commit. Porque: soma a latência da rede a toda escrita; para multi-região prefira quórum local com réplica remota assíncrona.
24. **EVITAR** réplicas com parâmetros de capacidade menores que os do líder em replicação física. Porque: pode pausar a aplicação do fluxo; dimensionar a réplica para suportar o mesmo pico de escrita que o líder.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Só precisa sobreviver a falha de nó, perda de segundos de escrita é aceitável | Líder-seguidor assíncrono com réplica em outra zona | Semissíncrono ou quórum |
| Perda de escrita confirmada é inaceitável (financeiro, estoque, identidade) | Síncrono/quórum com réplica em outra zona; falha de réplica **bloqueia** escrita | Assíncrono com limite de atraso para promoção |
| Disponibilidade de escrita importa mais que perda de segundos | Semissíncrono com recuo para assíncrono por timeout; registrar o recuo como alerta | Estrito (sem recuo) |
| Há muita leitura tolerante a atraso (catálogo, feed, relatório) | Réplicas de leitura com limite de atraso | Cache ou ampliar o líder |
| Leitura logo após escrita do mesmo usuário | Token de posição de log ou leitura no líder por janela | Afinidade de sessão + espera curta |
| Leitura decide escrita | Líder | Nunca réplica |
| Relatório pesado e longo | Réplica dedicada com tolerância alta a conflito; fora do conjunto de promoção | Armazenamento analítico ([21-oltp-olap-e-armazenamento-colunar](./21-oltp-olap-e-armazenamento-colunar.md)) |
| Precisa replicar parte das tabelas, mudar versão ou alimentar outro sistema | Replicação lógica | Física (cópia total, mesmo formato e versão) |
| Precisa de eventos de mudança para outros sistemas | [23-cdc-captura-de-mudancas](./23-cdc-captura-de-mudancas.md) | Replicação lógica direta se destino for outro banco compatível |
| Usuários em várias regiões, leitura local, escrita pode ir a uma região | Líder único + réplicas regionais | Líder por região com dono por entidade |
| Escrita local em várias regiões é requisito e há dono natural por entidade | Multi-líder com afinidade (conflito evitado) | Tipos convergentes ou fusão por regra |
| Cliente offline ou edição colaborativa | Multi-líder/convergente com tipos desenhados para fusão | Última escrita vence só se perda é aceitável |
| Armazenamento chave-valor com alta disponibilidade, versões concorrentes toleráveis | Sem líder com quórum e reconciliação | Líder-seguidor |
| Dados excedem um nó ou escrita excede um líder | [18-sharding](./18-sharding.md), cada fragmento com seu líder e réplicas | Replicação sozinha não resolve |
| Réplica atrasada acima do limite | Retirar do roteamento, investigar gargalo (envio, recepção, aplicação) | Manter só se tolerância declarada |
| Promoção automática | Só com cerco do líder antigo, detecção robusta (vários observadores) e candidata verificada | Promoção manual guiada |
| Réplica de leitura com muitos cancelamentos de consulta | Aumentar tolerância de aplicação da réplica ou usar feedback ao líder (aceitando inchaço) | Mover consulta longa a réplica dedicada |

> Nota (posição minoritária): parte da literatura de sistemas distribuídos recomenda abandonar replicação assíncrona com promoção automática em favor de replicação baseada em consenso (cada commit exige maioria), que elimina perda e divisão de cérebro por construção. A posição dominante em bancos relacionais de uso geral continua sendo líder único com modos assíncrono/semissíncrono, por custo de latência e simplicidade operacional. Consenso: ver [consenso e máquina de estados replicada](../sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada.md).

> Nota (posição minoritária): em multi-líder, há quem trate conflito como problema resolvido por infraestrutura (última escrita vence). A literatura dominante o trata como decisão de domínio e recomenda evitar o conflito por afinidade antes de resolvê-lo.

## Checklist

**Ao planejar**

- [ ] Objetivo da replicação declarado: durabilidade, escala de leitura, latência regional, ou mais de um.
- [ ] Perda máxima aceitável de escrita por tipo de dado definida e mapeada ao modo de confirmação.
- [ ] Comportamento ao faltar réplica exigida definido (bloquear ou recuar), com dono de negócio.
- [ ] Lista de leituras que **devem** ir ao líder (decisões de escrita, pós-escrita, transações) levantada.
- [ ] Mecanismo de "ler as próprias escritas" e de leituras monotônicas escolhido.
- [ ] Limite de atraso aceitável por finalidade e ação ao exceder (retirar do roteamento, alertar).
- [ ] Réplicas separadas por finalidade; réplica candidata a promoção não recebe consulta pesada.
- [ ] Domínios de falha das réplicas definidos (zona/região) e latência de enlace medida.
- [ ] Forma de replicação escolhida (física ou lógica) e restrições conhecidas (esquema, sequências, objetos grandes, identidade de linha).
- [ ] Procedimento de promoção: detecção, cerco do líder antigo, escolha da candidata, redirecionamento, reconfiguração.
- [ ] Estratégia para chaves autogeradas após promoção (sem reutilização de identificadores).
- [ ] Se multi-líder ou sem líder: estratégia de conflito escolhida e testada; unicidade e integridade referencial analisadas.
- [ ] Retenção máxima de log no líder por réplica lenta configurada.

**Ao revisar**

- [ ] Nenhuma leitura de decisão de escrita vai a réplica.
- [ ] Nenhuma transação mistura nós.
- [ ] Telas pós-gravação leem do líder, token de posição ou esperam a réplica.
- [ ] Alertas de atraso (tempo e volume), de réplica desconectada e de retenção de log existem e foram acionados em teste.
- [ ] Consultas longas em réplica de alta disponibilidade foram movidas para réplica dedicada.
- [ ] Cancelamentos de consulta na réplica monitorados.
- [ ] Teste de promoção recente, incluindo partição de rede e retorno do líder antigo.
- [ ] Líder antigo nunca volta como líder sem verificação de divergência.
- [ ] Aplicações descobrem o líder por roteamento, não por endereço fixo.
- [ ] Parâmetros de capacidade da réplica compatíveis com o líder.
- [ ] Mudanças de esquema planejadas considerando propagação e bloqueios.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Usuário grava e a tela mostra dado antigo | Ler no líder após escrita, token de posição ou espera pela réplica |
| Item aparece numa leitura e some na seguinte | Afinidade de sessão ou token de posição por sessão |
| Checagem de saldo/estoque/unicidade lida de réplica | Mover a leitura ao líder, dentro da transação de escrita |
| Roteador envia todo `SELECT` à réplica | Escolha explícita por ponto de uso; líder como padrão em transações |
| Promoção deixa registros "voltarem no tempo" | Promover só réplica alcançada; síncrono/quórum para dado crítico |
| Dois nós aceitando escrita após falha de rede | Cerco do líder antigo; detecção por múltiplos observadores; descartar o líder antigo |
| Líder antigo religa e vira réplica sem checagem | Verificar divergência; reclonar ou rebobinar de forma validada |
| Identificadores repetidos após failover | Faixas de identificadores reservadas, identificadores não sequenciais ou globais |
| Commit síncrono para réplica em outro continente | Quórum local + réplica remota assíncrona |
| Escrita trava inteiramente quando uma réplica síncrona cai | Quórum *k* de *n* ou recuo explícito, com alerta |
| Recuo silencioso para assíncrono sem alerta | Alertar toda transição de modo; tratar como degradação de durabilidade |
| Disco do líder enche por réplica parada | Limitar retenção por réplica; alertar; remover réplica abandonada |
| Consultas de relatório canceladas na réplica | Réplica dedicada com tolerância alta ou analítico separado |
| Réplica de promoção sobrecarregada por consultas | Separar finalidades |
| Atraso crescente sob pico de escrita | Aplicação paralela na réplica, otimizar transações grandes, dimensionar réplica |
| Transação enorme causa atraso de minutos | Quebrar em lotes; evitar atualização massiva única |
| "Última escrita vence" em dado de negócio | Tipos convergentes, fusão por regra ou afinidade por dono |
| Multi-líder adotado "para disponibilidade" sem plano de conflito | Voltar a líder único + réplicas ou definir dono por entidade |
| Réplica adicionada para consulta sem índice | Corrigir plano e índice antes |
| Atraso medido só em segundos de relógio no líder ocioso | Medir também por posição de log e por marcador de tempo escrito periodicamente no líder |
| Réplica "saudável" mas parada (conectada sem aplicar) | Monitorar posição aplicada, não só conexão |
| Esquema alterado só no líder lógico, réplica quebra | Aplicar alteração compatível primeiro no destino; migrações em ordem |
| Failover só testado no papel | Exercício periódico com medição de tempo e perda |

## Exemplo agnóstico

Pseudocódigo de roteamento com garantia de ler as próprias escritas e atraso limitado.

```text
// Estado por sessão (cookie assinado, cache de sessão ou cabeçalho)
sessao.ultima_posicao_escrita   // posição de log retornada pelo líder no último commit da sessão
sessao.ultima_posicao_lida      // maior posição de log já observada em leitura da sessão

funcao escrever(sessao, operacao):
    tx = lider.iniciar_transacao()
    operacao(tx)
    pos = tx.confirmar()                  // devolve posição de log do commit
    sessao.ultima_posicao_escrita = max(sessao.ultima_posicao_escrita, pos)

funcao ler(sessao, consulta, tolera_atraso: bool):
    se nao tolera_atraso ou dentro_de_transacao_de_escrita:
        retornar ler_em(sessao, lider, consulta)

    piso = max(sessao.ultima_posicao_escrita, sessao.ultima_posicao_lida)   // próprias escritas + monotonia
    candidatas = replicas onde saudavel e atraso_bytes < LIMITE_BYTES e atraso_ms < LIMITE_MS
    se vazio(candidatas): retornar ler_em(sessao, lider, consulta)

    // preferir a réplica já usada só evita trocas; quem garante a monotonia é o piso
    ordenadas = ordenar(candidatas, sessao.replica_fixa primeiro)
    para r em ordenadas:
        se r.posicao_aplicada >= piso:
            sessao.replica_fixa = r
            retornar ler_em(sessao, r, consulta)

    // nenhuma réplica alcançou o piso da sessão
    se esperar_ate(ordenadas[0].posicao_aplicada >= piso, timeout=50ms):
        retornar ler_em(sessao, ordenadas[0], consulta)
    retornar ler_em(sessao, lider, consulta)     // último recurso: líder

funcao ler_em(sessao, no, consulta):
    resultado = no.executar(consulta)
    // posição lida DEPOIS da consulta: nunca menor que o estado que ela enxergou
    sessao.ultima_posicao_lida = max(sessao.ultima_posicao_lida, no.posicao_atual())
    retornar resultado

// Promoção segura (resumo); um único executor por vez
funcao promover(cluster):
    // grava uma vez quem é o antigo; na repetição, o líder publicado já pode ser o novo
    lider_antigo = registrar_se_ausente(promocao_em_curso.lider_antigo, cluster.lider_publicado)
    // desativar escrita, isolar rede/tomada de energia, revogar acesso; repetir é seguro
    se nao cercar(lider_antigo): abortar("cerco não confirmado; não promover")
    // posições só valem daqui em diante: o líder antigo parou de confirmar
    candidatas = replicas onde posicao_recebida >= max(posicao_confirmada_pelo_quorum)
    se vazio(candidatas) e modo == assincrono_com_perda_aceita:
        candidatas = replicas onde atraso está dentro do limite de perda aceito
    se vazio(candidatas):
        // o cluster fica sem escrita até decisão humana: é o preço de não perder escrita confirmada
        abortar("nenhuma réplica alcança todas as escritas confirmadas")
    escolhida = candidata com maior posicao_recebida; empate: domínio de falha preferido
    // grava uma vez; se o executor cair e repetir, devolve a mesma escolha em vez de criar outro líder
    escolhida = registrar_se_ausente(promocao_em_curso.escolhida, escolhida)
    escolhida.aplicar_log_restante()
    escolhida.tornar_gravavel()
    atualizar_servico_de_descoberta(escolhida)
    para r em outras_replicas: r.reapontar_para(escolhida)
    marcar(lider_antigo, "descartar_ou_reconstruir")
    encerrar(promocao_em_curso)
```

Monitoramento mínimo por réplica: atraso em bytes de log (líder − aplicado), atraso em tempo (marcador de tempo gravado periodicamente no líder e lido na réplica), estado da conexão, posição recebida versus aplicada, retenção de log no líder atribuída à réplica, cancelamentos por conflito. Atenção: a réplica pode parecer saudável enquanto a aplicação está parada; alerte pela posição aplicada.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 5 (Replication) — https://dataintensive.net/ — embasa: página oficial do livro (apenas descrição geral; os detalhes de topologias, atraso, anomalias de leitura e conflitos de escrita seguem a estrutura reconhecida do capítulo, não foram lidos nesta pesquisa)
- Alex Petrov, *Database Internals*, parte II (Distributed Systems) — https://www.databass.dev/ — embasa: página oficial; confirma que a replicação é abordada no contexto de modelos de consistência, eleição de líder e consenso (detalhe de capítulos não disponível na página)

**Artigos/papers**

- Giuseppe DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store*, SOSP 2007 — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — embasa: quórum R + W > N, quórum frouxo, reparo na leitura, sincronização em segundo plano, versões concorrentes e reconciliação
- Douglas Terry et al., *Session Guarantees for Weakly Consistent Replicated Data*, 1994 — https://www.cs.cornell.edu/courses/cs734/2000fa/cached%20papers/SessionGuaranteesPDIS_1.html — embasa: definições de ler as próprias escritas, leituras monotônicas, escritas seguem leituras, escritas monotônicas e implementação por vetores de versão
- Alexandre Verbitski et al., *Amazon Aurora: Design Considerations for High Throughput Cloud-Native Relational Databases*, SIGMOD 2017 — https://www.amazon.science/publications/amazon-aurora-design-considerations-for-high-throughput-cloud-native-relational-databases — embasa: apenas o resumo (replicação via armazenamento compartilhado de redo e failover sem perda); detalhes do corpo não foram lidos

**Blogs**

- GitHub Engineering, *MySQL High Availability at GitHub* — https://github.blog/engineering/infrastructure/mysql-high-availability-at-github/ — embasa: líder único com réplicas assíncronas de leitura, semissíncrono com timeout e recuo, promoção com candidatos preferenciais, descoberta por proxy em vez de VIP/DNS, evitar dependência do nó falho, divisão de cérebro residual

**Sites/guias de referência**

- Documentação do PostgreSQL, *High Availability, Load Balancing, and Replication* — https://www.postgresql.org/docs/current/high-availability.html — embasa: primário/standby, warm × hot standby, síncrono × assíncrono e seu custo
- Documentação do PostgreSQL, *Log-Shipping Standby Servers* — https://www.postgresql.org/docs/current/warm-standby.html — embasa: replicação por streaming, níveis de commit síncrono (on, remote_write, remote_apply), FIRST/ANY n, slots de replicação e risco de encher disco, monitoramento de atraso por posição, ler as próprias escritas por espera de posição
- Documentação do PostgreSQL, *Hot Standby* — https://www.postgresql.org/docs/current/hot-standby.html — embasa: conflitos de consulta na réplica, tolerância de atraso de aplicação, feedback de réplica e inchaço, consultas permitidas, requisitos de parâmetros
- Documentação do PostgreSQL, *Logical Replication* — https://www.postgresql.org/docs/current/logical-replication.html — embasa: replicação lógica × física, publicação/assinatura, filtros por linha e coluna, uso entre versões, conflitos quando destino é gravável (restrições de DDL, sequências e objetos grandes vêm de conhecimento geral marcado na própria resposta da página)
- Documentação do MySQL, *Replication* — https://dev.mysql.com/doc/refman/8.4/en/replication.html — embasa: formatos por instrução/linha/misto, assíncrono, semissíncrono, atrasado, identificadores globais de transação
- Documentação do MySQL, *Semisynchronous Replication* — https://dev.mysql.com/doc/refman/8.4/en/replication-semisync.html — embasa: confirmação antes ou depois do commit, recuo por timeout para assíncrono, descarte do líder antigo após failover
- Documentação do Patroni, *Replication modes* — https://patroni.readthedocs.io/en/latest/replication_modes.html — embasa: perda máxima em assíncrono limitada por atraso na promoção, modo síncrono estrito e por quórum, promoção só de nós sobrepostos ao último commit
