---
assunto: arquitetura-e-estilos
topico: cqrs
resumo: CQRS separa o modelo que altera estado (comandos) dos modelos que respondem consultas, em níveis de adoção crescentes, e só compensa em partes colaborativas e complexas do sistema.
quando_ler: ao decidir se uma parte do sistema precisa de modelos de leitura e escrita separados, ao projetar comandos, manipuladores e projeções, ou ao lidar com leitura desatualizada logo após uma escrita
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/05-fatias-verticais, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos, arquitetura-e-estilos/16-event-sourcing, arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, banco-de-dados/06-desnormalizacao-consciente, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/23-cdc-captura-de-mudancas]
---
# CQRS: segregação de responsabilidade entre comando e consulta

## Conceitos

**Separação comando-consulta (CQS).** Princípio de nível de método: cada operação de um objeto ou componente é *consulta* (devolve valor, não altera estado observável) ou *comando* (altera estado, não devolve dado de negócio). A vantagem é prática: consultas podem ser chamadas em qualquer lugar e em qualquer ordem sem cuidado; comandos exigem atenção. Exceções pragmáticas existem (retirar item de uma pilha devolve e altera), mas devem ser exceção consciente.

**CQRS.** Extensão do CQS para o nível de componente: onde havia um modelo único para ler e escrever, passa a haver dois (ou mais): um **modelo de escrita** (processa comandos, aplica regras, protege invariantes) e um ou mais **modelos de leitura** (respondem consultas, sem regra de negócio, formatados para o consumidor). A definição mínima é "dois objetos onde havia um", separados pela natureza da operação. Tudo além disso (bancos distintos, mensageria, eventos) é uma escolha de implementação, não parte do padrão.

**Problema que resolve.** Um modelo único tenta servir duas cargas com forças opostas:

- *Escrita*: regras complexas, transações curtas, normalização, proteção de invariantes, concorrência entre vários atores sobre os mesmos dados.
- *Leitura*: formato sob medida para a tela ou relatório, junções e agregações caras, volume muitas vezes ordens de grandeza maior, tolerância a algum atraso.
Quando o mesmo modelo serve a ambas, aparecem: incompatibilidade de representação (campos exigidos na escrita que a leitura não usa e vice-versa), contenção de bloqueios entre leituras pesadas e escritas, consultas complexas sobre estrutura normalizada, entidades de domínio contaminadas com preocupações de apresentação e dificuldade de aplicar permissões distintas a leitura e escrita.

**Duas forças de domínio que motivam o padrão** (Dahan): *colaboração* (vários atores alteram os mesmos dados sob regras sobre quem pode fazer o quê; atores podem ser pessoas ou outras partes do sistema) e *desatualização* (o dado exibido a um usuário já pode ter mudado). Arquiteturas em camadas comuns não tratam nenhuma das duas de forma explícita; CQRS torna explícito *quando* e *por quanto tempo* a leitura pode estar desatualizada: é o mecanismo que propaga mudanças da escrita para a leitura.

**Espectro de adoção.** Cada nível adiciona custo; pare no menor que resolve o problema.

| Nível | O que muda | Armazenamento | Atualização da leitura | Custo |
|---|---|---|---|---|
| 0. CQS em método | Operações classificadas como comando ou consulta | Único | Não se aplica | Mínimo |
| 1. Modelos separados, mesmo armazenamento e mesmo esquema | Manipuladores de comando usam o modelo de domínio; manipuladores de consulta leem direto do esquema e devolvem objetos de transferência sob medida, sem passar pelo domínio | Único, esquema único | Nenhuma (lê o dado corrente) | Baixo |
| 2. Modelos de leitura materializados no mesmo banco | Tabelas ou visões de leitura desnormalizadas, uma por tela ou caso de uso, no mesmo banco | Único banco, esquemas ou tabelas distintos | Síncrona (mesma transação) ou assíncrona (processo à parte) | Médio |
| 3. Armazenamentos distintos | Modelo de leitura em armazenamento próprio, possivelmente de outra tecnologia, escalado à parte | Dois ou mais | Quase sempre assíncrona, via eventos ou captura de mudanças | Alto |

(O nível em que o armazenamento de escrita é um log de eventos é o tópico [Event sourcing](./16-event-sourcing/INDICE.md); CQRS não o exige.)

**Comando.** Pedido imperativo, em linguagem do domínio, para executar uma tarefa ("reservar quarto", "aprovar pedido"). Tem um único destinatário (um manipulador), pode ser rejeitado e carrega a **intenção** do usuário. Não é "definir campo X como Y". O cliente *envia* comandos; não os "publica".

**Evento.** Notificação, no passado, de algo que já aconteceu ("quarto reservado"). Não pode ser rejeitado, pode ter vários consumidores. Eventos são um mecanismo comum para alimentar modelos de leitura, mas não o único. Detalhes de arquitetura orientada a eventos: [Arquitetura orientada a eventos](./14-arquitetura-orientada-a-eventos/INDICE.md).

**Consulta.** Pedido que não altera estado e devolve um objeto de transferência pronto para a visão. Sem regra de domínio.

**Manipulador de comando.** Recebe um comando, carrega o que precisa do *modelo de escrita*, valida regras, aplica a mudança, persiste e (opcionalmente) emite eventos. Um manipulador por comando, independentes entre si, para que cada um evolua e receba versão separadamente.

**Manipulador de consulta.** Recebe parâmetros, lê do modelo de leitura, devolve objeto de transferência. Não carrega entidades de domínio, não dispara regras, não altera estado.

**Projeção.** Função que transforma mudanças do modelo de escrita (eventos, linhas alteradas, registros de mudança) em uma forma de leitura; o resultado armazenado é o **modelo de leitura** (tabela, documento, arquivo, estrutura em memória). Normalmente é um *fold*: estado atual da linha + mudança = novo estado da linha.

**Escopo.** CQRS não é arquitetura de topo. Aplica-se dentro de um contexto delimitado (ou componente de negócio), não ao sistema inteiro. O topo costuma ser outro estilo (serviços, eventos, monolito modular) e cada contexto decide seu próprio nível de modelagem. Partes simples seguem CRUD.

**O que CQRS não é.**

- Não é event sourcing (que armazena fatos em vez de estado) nem exige armazenamento de eventos.
- Não exige mensageria, barramento ou fila: um modelo de leitura pode ser alimentado por visão no banco, por tabela atualizada na mesma transação, por fila em memória ou por captura de mudanças.
- Não exige dois bancos, nem consistência eventual (só aparece quando a propagação é assíncrona).
- Não exige interface baseada em tarefas, embora a favoreça.
- Não é "mediador em processo" despachando objetos de requisição: isso é roteamento de manipuladores e pode ser usado com ou sem CQRS.
- Não é "o mesmo que repositório de leitura": o ganho está em modelos distintos, não em duas classes com a mesma estrutura.

## Regras

### Decisão de adotar

1. **DEVE** partir de um problema mensurável ou de domínio (leituras e escritas em conflito, colaboração com regras complexas, telas que exigem formatos muito diferentes do modelo de domínio, cargas de leitura e escrita com escalas distintas) antes de separar modelos. Porque: adotar por padrão multiplica código, infraestrutura e carga cognitiva sem retorno.
2. **DEVE** escolher o menor nível do espectro que resolve o problema e subir só com evidência. Porque: cada nível acrescenta peças móveis e, a partir do nível 2 assíncrono, atraso de leitura.
3. **DEVE** aplicar o padrão por contexto delimitado ou componente, não ao sistema todo. Porque: a maioria das partes é simples ou não colaborativa e não paga o custo.
4. **DEVERIA** usar CRUD simples em partes de dados de um único dono (perfil, carrinho de um usuário) e escalar por partição por dono. Porque: sem colaboração, o ganho de CQRS é pequeno.
5. **EVITAR** justificar CQRS só por "escalabilidade" de leitura quando uma réplica de leitura, índice ou cache resolve. Porque: são soluções mais baratas e reversíveis (ver [Replicação e réplicas de leitura](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md) e [Desnormalização consciente](../banco-de-dados/06-desnormalizacao-consciente.md)).
6. **EVITAR** adotar CQRS e event sourcing como pacote único. Porque: são decisões independentes; juntá-las eleva o custo e o risco sem que o problema exija as duas.

### Comandos e interface

7. **DEVE** modelar comandos como tarefas de negócio na linguagem do domínio, no imperativo, com granularidade que reduza conflito entre atores (um comando por intenção, não um "salvar tudo"). Porque: captura a intenção, reduz colisões e permite regra específica por tarefa.
8. **DEVE** validar em três camadas: estrutura do comando (bem formado ou não, independe de contexto), regras de negócio (dependem do estado atual) e invariantes no modelo de escrita. A validação no cliente é conveniência; o servidor sempre valida de novo. Porque: o cliente vê dados possivelmente desatualizados e pode ser contornado.
9. **DEVE** tratar a rejeição por regra de negócio como resultado esperado e comunicável, e falhas de infraestrutura (deadlock, indisponibilidade momentânea) com reversão e nova tentativa, sem expô-las ao usuário. Porque: o usuário só pode agir sobre a primeira categoria.
10. **DEVE** tornar comandos idempotentes: identificador único do comando, descartando reenvios já processados. Porque: reenvio pelo cliente, repetição por fila ou perda de resposta são normais.
11. **DEVE** usar controle de concorrência otimista com versão esperada quando o comando alterar estado que o usuário viu em tela: a consulta devolve a versão do agregado, o comando a envia de volta, o modelo de escrita compara e rejeita com conflito se divergir. Porque: o modelo de leitura pode estar atrás da escrita e o comando seria aplicado sobre estado que o usuário não viu.
12. **DEVERIA** fazer o comando devolver apenas confirmação, identificador criado, versão resultante ou erro, não dados de leitura montados. Porque: mantém a fronteira de modelos; exceções pragmáticas (devolver o identificador recém-criado) são aceitáveis e comuns.
13. **DEVERIA** desenhar a interface em torno de tarefas ("mudar endereço de entrega", "aprovar") em vez de formulários de edição de entidade inteira onde há colaboração ou regras por tarefa. Porque: um formulário gigante descarta a intenção e faz a entidade inteira colidir por um campo.
14. **DEVERIA** permitir comandos assíncronos (aceitar, processar depois) somente quando o resultado puder ser consultado por identificador de comando ou notificado. Porque: sem isso o usuário não sabe se a tarefa concluiu.
15. **EVITAR** expor comandos CRUD genéricos ("atualizar entidade com este objeto") como interface de escrita. Porque: voltam ao modelo único e perdem intenção, validação específica e controle de conflito.

### Manipuladores e modelos

16. **DEVE** manter manipuladores de consulta livres de efeitos colaterais: sem escrita, sem regra de domínio, sem carregar agregados. Efeitos como "marcar como lido" são comandos separados. Porque: garante que consultas são seguras para repetir, reordenar, armazenar em cache e escalar.
17. **DEVE** impedir que manipuladores de comando decidam com base no modelo de leitura. A decisão usa o modelo de escrita, que é a fonte da verdade e consistente. Porque: o modelo de leitura pode estar desatualizado.
18. **DEVERIA** manter manipuladores independentes entre si e agrupados por funcionalidade (uma fatia por caso de uso), sem reutilizar um manipulador dentro de outro. Porque: preserva a evolução e o versionamento por comando (ver [Fatias verticais](./05-fatias-verticais.md)).
19. **DEVERIA** criar um modelo de leitura por necessidade de consumo (tela, relatório, integração), com o formato exato que ele precisa, sem junções na hora da consulta. Porque: é o ganho central da separação; um modelo "geral" reintroduz acoplamento entre visões.
20. **DEVERIA** começar pelo nível 1 e promover para tabelas materializadas somente as consultas que medidas mostrem lentas. Porque: preserva simplicidade e evita projeções sem demanda.
21. **EVITAR** consultar por meio do modelo de domínio (carregar agregados e mapear para objeto de transferência). Porque: anula o benefício, traz regras e rastreamento de mudanças para leitura e causa leituras desnecessárias.
22. **EVITAR** dividir o modelo de escrita em "agregado + entidades filhas" apenas por simetria com a leitura. Porque: com a leitura fora do caminho, o modelo de escrita precisa de menos relações; modele só o que protege as invariantes (ver [Agregados](../design-de-codigo/)).

### Projeções

23. **DEVE** escolher o modo de atualização por tela, não globalmente: síncrono (mesma transação da escrita) onde o usuário precisa ver o resultado imediatamente e o armazenamento é o mesmo; assíncrono onde o atraso é tolerável ou o armazenamento é distinto. Porque: síncrono dá leitura imediata ao custo de acoplamento e latência na escrita; assíncrono desacopla ao custo de atraso.
24. **DEVE** tornar projeções idempotentes e tolerantes a reentrega. Opções: gravar estado resultante em vez de deltas (upsert), comparar versão ou posição do evento e ignorar o já visto, ou guardar posição processada (ponto de controle) junto com o dado na mesma transação. Porque: entrega ao-menos-uma-vez repete mensagens.
25. **DEVE** garantir atomicidade entre a mudança de estado na escrita e o registro do que alimenta a projeção (evento, linha de saída ou registro de mudança), na mesma transação local. Porque: sem isso, uma falha entre os dois deixa a leitura permanentemente divergente (detalhes de entrega em [Mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/)).
26. **DEVE** tratar ordem: aplicar mudanças de uma mesma entidade na ordem em que ocorreram (ordenação por entidade, número de sequência ou versão). Descartar a mais antiga e pular versões só é correto quando a mensagem traz o estado completo que a projeção guarda; mensagem de diferença fora de ordem é segurada até chegar a anterior. Porque: aplicar fora de ordem deixa a leitura com estado antigo como se fosse o novo, e descartar uma diferença perde o efeito dela.
27. **DEVERIA** manter um único escritor por modelo de leitura que agrupa dados relacionados. Porque: escritores concorrentes sobre o mesmo agregado de leitura causam corrida e perda de atualização.
28. **DEVERIA** ter projeções versionadas e poder reconstruí-las (ver seção abaixo e Checklist). Porque: requisitos mudam, bugs corrompem dados derivados e novas telas precisam de carga inicial.
29. **DEVERIA** medir e monitorar o atraso de cada projeção (diferença entre a posição da escrita e a processada) com alerta. Porque: o atraso é o contrato de desatualização com o negócio.
30. **EVITAR** projeção que consulta o armazenamento de escrita a cada evento para completar dados. Porque: reacopla leitura e escrita e cria carga e falha cruzada; o evento ou a linha alterada deve carregar o necessário.

### Atraso entre escrita e leitura

31. **DEVE** definir, com o negócio, quanto atraso cada leitura tolera, usando linguagem de domínio ("pode estar alguns segundos desatualizado") em vez de "consistência eventual". Porque: o termo "consistência" soa como "dado errado"; "desatualizado" é entendido.
32. **DEVE** escolher uma técnica explícita para o usuário ver o que acabou de escrever (ver tabela em Decisões) em cada fluxo em que ele volta a uma tela de leitura logo após um comando. Porque: sem técnica, o usuário vê o dado antigo, repete o comando e cria duplicidade.
33. **DEVERIA** começar com a opção mais barata de UX (navegar para uma tela que não depende da projeção, estado local otimista, confirmação textual do resultado) e só usar espera ativa por posição quando necessário. Porque: espera ativa adiciona latência e acoplamento entre consulta e processo de projeção.
34. **EVITAR** esconder o atraso com atualização periódica cega ou nova tentativa infinita na tela. Porque: mascara projeções paradas; use limite de tempo e mensagem honesta de "ainda processando".

### Reconstrução e correção

35. **DEVE** definir, antes de produção, a fonte de reconstrução de cada modelo de leitura: o armazenamento de escrita (estado atual), uma saída de registros de mudança retida ou um log de eventos. Porque: sem fonte confiável e completa, não há como corrigir divergência.
36. **DEVERIA** reconstruir *lado a lado*: criar nova versão do modelo, alimentá-la a partir da fonte e do ponto de controle, comparar o atraso com o limite aceitável e só então redirecionar consultas, descartando a antiga. Porque: a consulta continua atendida sem janela de indisponibilidade.
37. **DEVERIA** usar reconstrução *no lugar* (limpar e reprocessar) só quando indisponibilidade ou dado parcial for aceitável. Porque: durante o reprocessamento a leitura devolve dados incompletos.
38. **DEVE** impedir que dois processos reconstruam ou escrevam a mesma projeção ao mesmo tempo (bloqueio exclusivo, eleição de líder ou marca de estado "reconstruindo" persistida) e salvar ponto de controle durante a reconstrução para poder retomar. Porque: implantações com várias réplicas iniciam trabalhadores duplicados e corrompem o estado.
39. **DEVERIA** executar reconciliação periódica (contagens, somas de verificação ou amostragem entre escrita e leitura) para detectar divergência silenciosa. Porque: mensagem perdida ou bug de projeção só se manifesta quando um usuário reclama.

### Operação e organização

40. **DEVERIA** versionar comandos e consultas como contratos (campos novos opcionais, remoção planejada). Porque: clientes e processos assíncronos de versões diferentes coexistem.
41. **DEVERIA** aproveitar a separação para permissões distintas (escrita restrita ao modelo de escrita; leitura somente leitura). Porque: reduz exposição de dado em contexto indevido.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Parte simples, dados de um único dono, CRUD basta | Não use CQRS; mantenha modelo único | Avalie o nível 1 |
| Regras de escrita complexas e consultas simples (ou o inverso) misturadas no mesmo modelo | Nível 1: manipuladores e modelos separados, mesmo armazenamento | Mantenha modelo único |
| Poucas consultas pesadas, o resto leve | Visão, índice, réplica de leitura ou tabela de relatório pontual | Avalie o nível 2 |
| Muitas telas com formatos distintos do modelo de escrita | Nível 2: modelos de leitura materializados no mesmo banco | Nível 1 |
| Usuário precisa ver o efeito imediatamente e o armazenamento é o mesmo | Projeção síncrona na mesma transação | Projeção assíncrona + técnica de leitura do próprio efeito |
| Leitura precisa de tecnologia, escala ou localização distinta da escrita | Nível 3: armazenamento separado, projeção assíncrona | Fique no nível 2 |
| Projeção assíncrona alimentada por mensagens | Saída transacional + consumidor idempotente + ponto de controle por posição | Se mesma base: tabela atualizada na transação ou captura de mudanças |
| Vários atores alteram o mesmo agregado e o usuário vê dados que mudam | Comandos por tarefa + versão esperada + rejeição por conflito | Última escrita vence só se o negócio aceitar |
| Domínio simples, mas com telas lentas | Otimize consulta e índices antes de separar modelos | Veja [Otimização de consultas](../banco-de-dados/10-otimizacao-de-consultas.md) |
| Precisa de histórico completo e reconstrução a partir dos fatos | Considere [Event sourcing](./16-event-sourcing/INDICE.md) como decisão à parte | Reconstrua a partir do estado e dos registros de mudança |
| Modelo de leitura quebrou ou mudou | Reconstrução lado a lado com versão | In-place se a indisponibilidade for aceitável |
| Reescrever esquema ou lógica da projeção | Nova versão da projeção, carga inicial pela fonte, troca por limiar de atraso | Corrigir em linha só para ajuste trivial |

**Técnicas para o usuário ler o que acabou de escrever**

| Técnica | Como | Quando | Custo |
|---|---|---|---|
| Navegar para onde a projeção não importa | Após o comando, levar à tela de confirmação ou à lista sem depender da linha nova | Padrão para casos simples | Nenhum |
| Estado otimista na interface | Cliente aplica a mudança localmente e reconcilia ao receber a leitura | Listas e contadores | Reconciliar falha |
| Devolver o necessário no resultado do comando | Comando retorna identificador e versão; tela mostra o que já sabe | Criação e edição simples | Viola pureza do comando; aceitável |
| Consulta com espera por posição | Comando devolve posição/versão; consulta passa o token e espera, com limite de tempo, até a projeção alcançar | Telas obrigatoriamente lidas logo depois | Latência e acoplamento ao ritmo da projeção |
| Rotear leitura crítica ao modelo de escrita | Para o próprio autor e janela curta, ler da fonte da verdade | Poucas telas críticas | Carga na escrita; duas implementações |
| Projeção síncrona | Atualizar o modelo de leitura na mesma transação | Armazenamento único, projeção barata | Escrita mais lenta e acoplada |
| Notificação ao concluir | Empurrar aviso (ou espera longa) quando a projeção termina | Comandos assíncronos | Canal de notificação |
| Mensagem honesta | "Processando; atualiza em instantes" com limite de repetição | Fallback universal | Nenhum |

Garantias formais de sessão ("ler as próprias escritas", leitura monotônica) são tratadas em [Sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/); aqui só se escolhe a técnica de produto.

**Quando o padrão costuma compensar (e quando só adiciona custo)**

| Compensa | Só adiciona custo |
|---|---|
| Contexto colaborativo (vários atores sobre os mesmos dados, ex.: reservas disputadas) | Dados de um único dono, sem concorrência |
| Domínio complexo, regras mutáveis, vantagem competitiva | Domínio simples, estático, não central |
| Telas com formatos muito distintos do modelo de escrita | Telas que espelham as tabelas |
| Assimetria de carga comprovada entre leitura e escrita | Carga moderada que cabe em um único banco |
| Equipes ou ritmos diferentes para escrita e leitura | Equipe pequena sem experiência com assincronia |
| Necessidade de interface por tarefas | Interface de manutenção de cadastro |

> Nota (posição minoritária): em 2011 Udi Dahan publicou o texto "Why you should be using CQRS almost everywhere" (citado pelo guia da Microsoft); meses antes escreveu "When to avoid CQRS", afirmando que a maioria dos usos é injustificada. A posição dominante, adotada aqui, é a de aplicação seletiva por contexto e só com benefício identificável (Fowler, Dahan, Young, guia da Microsoft).

> Nota (posição minoritária): Young define o comando como método que não devolve valor, mas a prática comum aceita que o comando devolva identificador ou versão. Dudycz defende que CQRS com manipuladores em fatias verticais pode *reduzir* acoplamento e que a complexidade percebida vem sobretudo de adicionar mensageria e bancos separados. As duas leituras são compatíveis com as regras acima (nível 1 é barato).

> Nota (posição minoritária): Dahan argumenta que processadores de comando não devem consultar o armazenamento de leitura, e a posição dominante concorda. Já o uso do modelo de leitura para *validar na interface* (por exemplo, checar que um endereço existe) é aceito; a validação definitiva fica no servidor, sobre o modelo de escrita.

## Checklist

**Ao planejar**

- [ ] O problema concreto que justifica a separação está escrito (carga, colaboração, formato de tela, regras) e medido ou evidenciado.
- [ ] O escopo é um contexto ou componente, não o sistema inteiro; as demais partes seguem CRUD.
- [ ] O nível do espectro foi escolhido como o menor que resolve o problema, com critério para subir.
- [ ] Alternativas mais baratas foram avaliadas (índice, visão, réplica de leitura, cache, tabela de relatório).
- [ ] Cada comando tem nome de tarefa de negócio, validação em camadas, regra de idempotência, regra de concorrência (versão esperada) e resultado definido.
- [ ] Cada consulta tem modelo de leitura com o formato exato do consumidor.
- [ ] Para cada modelo de leitura: modo de atualização (síncrono ou assíncrono), fonte, ordem, idempotência e proprietário (um escritor).
- [ ] O atraso tolerado por tela foi combinado com o negócio, e a técnica de leitura do próprio efeito foi escolhida por fluxo.
- [ ] A fonte e o procedimento de reconstrução de cada projeção estão definidos, incluindo a troca lado a lado e o ponto de controle.
- [ ] Há plano de monitoramento: atraso, fila de pendentes, falhas de projeção, divergência por reconciliação.
- [ ] A decisão sobre event sourcing foi tomada separadamente; mensageria só entra se a projeção assíncrona exigir.

**Ao revisar**

- [ ] Nenhuma consulta altera estado, aplica regra de domínio ou carrega agregados.
- [ ] Nenhum manipulador de comando decide com base no modelo de leitura.
- [ ] Comandos são tarefas, não "atualizar tudo"; clientes enviam a versão vista e recebem conflito quando divergente.
- [ ] A mudança de estado e o registro que alimenta a projeção ocorrem na mesma transação local.
- [ ] Projeções toleram reentrega e eventos fora de ordem (descarte só com estado completo; diferença exige a versão seguinte); pontos de controle persistidos junto com o dado.
- [ ] Existe teste que derruba a projeção no meio, reentrega mensagens e reconstrói, e o resultado é igual.
- [ ] A reconstrução não deixa consultas sem dados nem permite dois escritores simultâneos.
- [ ] Nenhuma tela mostra dado antigo logo após comando sem técnica explícita.
- [ ] A complexidade adicionada (código, infraestrutura, operação) é proporcional ao benefício medido.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| CQRS aplicado a todos os módulos, inclusive cadastros simples | Restringir aos contextos colaborativos e complexos; CRUD no resto |
| Dois bancos e fila desde o primeiro dia sem problema medido | Voltar ao nível 1 ou 2; subir só com evidência |
| Pacote "CQRS + event sourcing + barramento" tratado como indivisível | Separar as decisões; cada uma com sua justificativa |
| Manipulador de consulta carrega agregado e mapeia para objeto de transferência | Ler direto do esquema ou do modelo de leitura com projeção sob medida |
| Duas classes com a mesma estrutura, "uma para ler, outra para escrever" | Dar a cada modelo o formato que seu consumidor exige, ou desfazer a separação |
| Comando genérico "atualizar entidade" recebe o objeto inteiro | Quebrar em comandos por tarefa com validação própria |
| Comando executa lógica baseada em leitura do modelo de leitura | Mover a decisão para o modelo de escrita |
| Usuário envia comando, volta à lista e a linha nova não aparece; ele reenvia | Aplicar uma técnica de leitura do próprio efeito; tornar comandos idempotentes |
| Consulta com nova tentativa infinita até "aparecer" | Limite de tempo, token de posição e mensagem honesta |
| Projeção perde mensagem e ninguém percebe até haver reclamação | Reconciliação periódica, métrica de atraso, saída transacional |
| Projeção grava delta sem checar posição e duplica ao reentregar | Upsert de estado resultante ou controle de posição |
| Projeção chama o armazenamento de escrita a cada evento | Incluir o necessário no evento ou na linha alterada |
| Reconstrução no lugar em horário de pico; consultas retornam parcial | Reconstrução lado a lado com versão e troca por limiar |
| Vários trabalhadores reconstruindo a mesma projeção após implantação | Bloqueio exclusivo ou marca persistida de estado |
| Um único modelo de leitura "geral" alimenta todas as telas | Um modelo por consumo, com evolução independente |
| Mediador em processo chamado de CQRS sem modelos distintos | Reconhecer como roteamento; separar modelos só se houver necessidade |
| "Consistência eventual" explicada ao negócio com jargão | Reformular como "pode estar desatualizado por alguns segundos" e combinar o limite |
| Manipulador de comando fortemente acoplado a outro (reuso por herança ou chamada) | Manipuladores independentes; extrair só regra de domínio comum |

## Exemplo agnóstico

Contexto: reserva de lugares em eventos, domínio colaborativo (vários compradores disputam o mesmo lote). Nível 3 simplificado: escrita e leitura em armazenamentos distintos, projeção assíncrona, com técnica de leitura do próprio efeito.

```text
// ---------- Lado do comando (modelo de escrita) ----------
comando ReservarLugares {
  idComando:    uuid          // idempotência
  idPedido:     uuid
  idEvento:     uuid
  quantidade:   inteiro
  versaoEsperada: inteiro?    // versão que a tela viu (se alterar algo já existente)
}

manipulador(ReservarLugares cmd) -> Resultado {
  validarEstrutura(cmd)                                // quantidade > 0, ids presentes

  transação {
    // primeira escrita: idComando é chave única; reenvio simultâneo espera aqui
    comandos.inserir(cmd.idComando, resumo: hash(cmd))
      em violação de chave: reverter e retornar resultadoAnterior(cmd)

    lote = escrita.carregarLoteTravando(cmd.idEvento)  // disputa pelo mesmo lote entra em fila
    versaoLida = lote.versao

    se cmd.versaoEsperada != nulo e versaoLida != cmd.versaoEsperada:
      resultado = Conflito("lote mudou desde a leitura")
    senão se lote.disponivel < cmd.quantidade:         // regra de negócio, estado atual
      resultado = Rejeitado("sem lugares suficientes", alternativas)
    senão:
      lote.reservar(cmd.idPedido, cmd.quantidade)
      escrita.salvar(lote, se versao == versaoLida)    // grava versao = versaoLida + 1
      saida.registrar({                                // mesma transação (saída transacional)
        tipo: "LugaresReservados",
        idEvento: cmd.idEvento,
        idPedido: cmd.idPedido,
        quantidade: cmd.quantidade,
        disponivelApos: lote.disponivel,               // estado resultante, não delta
        versao: versaoLida + 1                         // posição por entidade
      })
      resultado = Ok(idPedido, versao: versaoLida + 1) // devolve versão, não dados de leitura

    comandos.gravarResultado(cmd.idComando, resultado) // rejeição também é resposta definitiva
  }
  retornar resultado
}
// sem trava no banco: carregar sem travar e, se salvar falhar pela versão, reverter tudo
// (inclusive o idComando) e refazer a transação, com limite de tentativas

resultadoAnterior(cmd):
  r = comandos.obter(cmd.idComando)
  se r.resumo != hash(cmd): retornar Rejeitado("idComando reutilizado com outro conteúdo")
  retornar r.resultado

// ---------- Projeção (assíncrona, idempotente, ordenada por entidade) ----------
projeção LotesDisponiveis {
  ao receber(msg: LugaresReservados) {
    transação {
      leitura.criarSeAusente(msg.idEvento, ultimaVersaoAplicada: 0)
      linha = leitura.obterTravando(msg.idEvento)
      se msg.versao <= linha.ultimaVersaoAplicada:
        retornar                                       // reentrega ou mais antiga: ignora
      linha.disponivel = msg.disponivelApos            // estado completo: pular versões é seguro
      linha.ultimaVersaoAplicada = msg.versao
      leitura.gravar(linha)                            // dado + posição, mesma transação
    }
  }
}
// se a mensagem trouxesse só a diferença, seria preciso exigir versao == ultima + 1, segurar a que
// chegou cedo e consumir todos os tipos de evento que incrementam a versão do lote

// ---------- Lado da consulta ----------
consulta LugaresDisponiveis(idEvento, aoMenosVersao?: inteiro, esperarMs = 2000) -> LugaresDto {
  se aoMenosVersao != nulo:
    ate esperarMs:                                     // leitura do próprio efeito
      linha = leitura.obter(idEvento)
      se linha != nulo e linha.ultimaVersaoAplicada >= aoMenosVersao: retornar paraDto(linha)
      dormir curto
    retornar paraDto(linha, desatualizado = verdadeiro) // honesto: avisa a tela
  retornar paraDto(leitura.obter(idEvento))            // sem regra de domínio
  // paraDto(nulo) = "ainda sem dados", nunca erro: a projeção pode não ter visto o evento
}

// ---------- Reconstrução lado a lado ----------
reconstruir(LotesDisponiveis, v2):
  criar tabela leitura_lotes_v2 e ponto de controle(v2) = 0, se ainda não existem   // retomável
  repetir sempre:                                      // um único processo escreve em v2
    transação {
      posicao = travar e ler ponto de controle(v2)
      (lote, proxima) = fonte.lerLoteApos(posicao)     // fonte = saída retida ou log, só até a posição segura
      se lote é vazio: encerrar transação e esperar pelo próximo ciclo
      aplicar lote em leitura_lotes_v2                 // mesma regra de versão da projeção acima
      gravar ponto de controle(v2, proxima)
    }
    se consultas ainda em v1 e atraso(v2) < limite: trocar consultas para v2
  // v2 continua sendo alimentada depois da troca; v1 só é descartada após o período de volta atrás
  // posição segura: ver sistemas-distribuidos-e-consistencia/14
```

Pontos a observar: o comando decide só com o modelo de escrita; a tela envia a versão que viu e recebe conflito se mudou; a disputa pelo lote é resolvida na escrita, por trava ou versão; a projeção é idempotente e por entidade; a tela que volta logo após reservar passa `aoMenosVersao` recebido do comando; a reconstrução tem fonte, ponto de controle e troca controlada.

## Referências

**Livros**

- Dominic Betts, Julián Domínguez, Grigori Melnik, Fernando Simonazzi e Mani Subramanian, *Exploring CQRS and Event Sourcing: A Journey into High Scalability, Availability, and Maintainability* (Microsoft patterns & practices, 2012), página do livro, índice e referência cap. 2 "Introducing the Command Query Responsibility Segregation Pattern" — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591573(v=pandp.10) e https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj554200(v=pandp.10) — embasa: definição, CQS e CQRS, escopo por contexto delimitado, quando usar e evitar, colaboração e dado desatualizado, task-based UI, comando × evento.
- Betts et al., *Exploring CQRS and Event Sourcing*, referência cap. 4 "A CQRS and ES Deep Dive" — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591577(v=pandp.10) — embasa: consistência eventual, otimização do lado de leitura, comandos e concorrência otimista por versão, mensagens duplicadas, perdidas e fora de ordem, UI por tarefas.
- Bertrand Meyer, *Object-Oriented Software Construction*, 2ª ed., cap. sobre projeto de classes e o princípio de separação comando-consulta (não aberto: citado por conhecimento consolidado; a definição é confirmada por Fowler e pelo guia da Microsoft acima) — embasa: CQS como princípio de nível de método.

**Artigos/papers**

- Nenhum artigo aberto diretamente. O texto original de Greg Young ("CQRS Documents") não pôde ser lido (PDF ilegível pela ferramenta); a definição de Young e a conversa Young-Dahan sobre CQRS não ser arquitetura de topo foram obtidas pela citação no guia da Microsoft listado em Livros.

**Blogs**

- Martin Fowler, "CQRS" — https://martinfowler.com/bliki/CQRS.html — embasa: definição, variantes (mesmo banco ou separado), risco de complexidade, aplicação restrita a um contexto delimitado, relação com eventos, consistência eventual.
- Martin Fowler, "CommandQuerySeparation" — https://martinfowler.com/bliki/CommandQuerySeparation.html — embasa: definição de Meyer, exceção da pilha, racional de segurança das consultas.
- Udi Dahan, "Clarified CQRS" — https://www.udidahan.com/2009/12/09/clarified-cqrs/ — embasa: colaboração e desatualização, comandos × entrada de dados, validação, rejeição de comando, atualização da leitura por eventos, componentes autônomos.
- Udi Dahan, "When to avoid CQRS" — https://www.udidahan.com/2011/04/22/when-to-avoid-cqrs/ — embasa: domínios não colaborativos, argumento de escalabilidade, adoção em excesso.
- Oskar Dudycz, "CQRS facts and myths explained" — https://event-driven.io/en/cqrs_facts_and_myths_explained/ — embasa: níveis de separação, CQRS sem event sourcing, sem mensageria e sem dois bancos, quando a consistência eventual aparece.
- Oskar Dudycz, "Projections and read models in event-driven architecture" — https://event-driven.io/en/projections_and_read_models_in_event_driven_architecture — embasa: projeções síncronas e assíncronas, idempotência, ordem e pontos de controle, linguagem com o negócio sobre atraso, um modelo por caso de uso.
- Oskar Dudycz, "Rebuilding event-driven read models" — https://event-driven.io/en/rebuilding_event_driven_read_models — embasa: reconstrução no lugar e lado a lado, versionamento, ponto de controle, bloqueio de trabalhadores.
- Jimmy Bogard, "Vertical Slice Architecture" — https://www.jimmybogard.com/vertical-slice-architecture/ — embasa: requisições naturalmente divididas em comandos e consultas dentro de fatias verticais.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, "CQRS pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/cqrs — embasa: modelos separados no mesmo armazenamento e em armazenamentos distintos, comandos como tarefas, saída transacional e consumidor idempotente, quando usar e não usar.
