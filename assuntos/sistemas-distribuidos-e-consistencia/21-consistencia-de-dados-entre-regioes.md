---
assunto: sistemas-distribuidos-e-consistencia
topico: consistencia-de-dados-entre-regioes
resumo: Como decidir, por classe de dado, entre coordenação síncrona entre regiões e convergência assíncrona, fixando a região dona de cada registro e definindo o que o usuário vê ao trocar de região.
quando_ler: ao decidir que dados exigem escrita coordenada entre regiões, ao escolher replicação síncrona ou assíncrona entre regiões, ao definir região de origem por registro ou usuário, ou ao especificar o comportamento em isolamento de região e na troca de região do usuário
relacionados: [sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/08-garantias-de-sessao, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes, banco-de-dados/17-replicacao-e-replicas-de-leitura]
---
# Consistência de dados entre regiões

## Conceitos

**Região** é um conjunto de datacenters ou zonas de disponibilidade próximos entre si (latência de ida e volta da ordem de 1 ms ou menos dentro da região, dezenas a centenas de ms entre regiões). Entre regiões o atraso mínimo é imposto pela velocidade da luz na fibra e não diminui com mais hardware; medições reais ficam acima do mínimo teórico (um trajeto intercontinental com mínimo teórico de ~115 ms apresentou média de ~350 ms) e a cauda de latência é muito pior que a média. Entre regiões, a comunicação é de 44 a 720 vezes mais lenta que dentro de uma zona de disponibilidade.

**Consequência estrutural.** Toda operação que precisa de resposta de outra região para completar paga pelo menos um RTT inter-regional. Isso gera o tradeoff central do tópico, válido mesmo sem falhas (a parte "se não há partição, latência versus consistência" de [CAP e PACELC](./05-cap-e-pacelc.md)):

- **Coordenação síncrona entre regiões:** consistência forte, latência de escrita (e às vezes de leitura) de pelo menos um RTT inter-regional, e indisponibilidade das operações que perdem contato com o quórum.
- **Replicação assíncrona entre regiões:** latência local, mas leitores em outras regiões veem estado defasado e, se a região de origem cair, escritas confirmadas e ainda não replicadas podem ser perdidas ou ficar presas.

**Três formas de distribuir escritas** (classificação de Abadi): (1) enviar a escrita a todas as réplicas ao mesmo tempo, o que diverge sem um protocolo de ordenação; (2) enviar a escrita a um nó "dono" acordado, que ordena e replica; (3) enviar a um nó arbitrário, que aplica e propaga. Cada uma combinada com replicação síncrona, assíncrona ou mista tem um ponto fixo no espaço consistência × latência. Não existe opção que evite o tradeoff quando a replicação atravessa a WAN.

**Dono da escrita (home region, região de origem).** A região que ordena todas as escritas de um registro. Escritas originadas em outra região são encaminhadas ao dono antes de confirmar. A granularidade importa: dono por registro (ou por usuário, tenant, agregado) aproveita a localidade natural das escritas; dono por tabela ou por shard faz muitas escritas pagarem RTT inter-regional. Em carga real de um serviço de dados de usuários, em média 85% das escritas de um registro vinham do mesmo datacenter, o que justifica o dono por registro.

**Consistência de linha do tempo por registro (timeline).** Todas as réplicas de um registro aplicam as mesmas atualizações na mesma ordem (a ordem do dono); réplicas só avançam na linha do tempo. Leitor local pode ver versão antiga, nunca versão fora de ordem. É mais fraca que linearizabilidade e mais forte que consistência eventual simples.

**Consistência causal com convergência (causal+).** Modelo mais forte alcançável sem coordenação síncrona entre regiões (de acordo com o trabalho de referência sobre armazenamento de área ampla): respeita dependências causais entre operações (a referência a uma foto nunca é visível antes da foto) e garante que conflitos na mesma chave sejam resolvidos igualmente em todas as regiões. Exige rastrear dependências e verificá-las antes de tornar uma escrita replicada visível na região de destino. Em falha de região, escritas locais ainda não copiadas são perdidas (custo inevitável de escrita local rápida) e o estado de dependências pendentes cresce até a partição acabar ou a região ser removida da configuração.

**Garantias de sessão** ([ver tópico](./08-garantias-de-sessao.md)) são o mecanismo barato para dar ao usuário a ilusão de consistência: ler as próprias escritas, leituras monotônicas, leituras causais. Garantias que dependem de "continuar vendo o que já vi" só são disponíveis de forma "pegajosa" (sticky): exigem que o cliente reencontre uma réplica que contenha o que ele já viu. A troca de região quebra exatamente essa premissa, por isso exige mecanismo explícito (token de versão).

**Classes de dado por necessidade.**

| Classe | Alcance da garantia | Exemplos genéricos | Mecanismo típico |
|---|---|---|---|
| Global forte | Linearizável ou serializável entre regiões | saldo, unicidade global (e-mail, nome de usuário), estoque finito, alocação de identificador escasso, credenciais e revogação | consenso entre regiões, ou dono único síncrono para esse dado |
| Regional | Forte dentro da região dona, convergente fora | perfil, carrinho, pedido em andamento, configurações do usuário | dono por registro + replicação assíncrona |
| Local | Sem replicação entre regiões ou descartável | cache, sessão, filas de trabalho regionais, telemetria bruta | sem replicação, ou replicação eventual sem ordem |
| Convergente sem conflito | Qualquer região escreve, merge determinístico | contadores, conjuntos, marcações, curtidas | tipos replicados livres de conflito ([ver tópico](./19-crdts.md)) |

Tópicos adjacentes (não cobertos aqui): arquitetura multi-região, ativo-ativo, roteamento geográfico e residência de dados em [resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/); RTO e RPO como prática de recuperação de desastre no mesmo assunto; mecânica de replicação de um banco entre regiões em [replicação e réplicas de leitura](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md); CDN e cache de borda em [escalabilidade e performance](../escalabilidade-e-performance/).

## Regras

1. **DEVE** classificar cada conjunto de dados em global forte, regional, local ou convergente sem conflito antes de escolher replicação. Porque: aplicar consistência global a tudo paga RTT inter-regional em toda escrita; aplicar convergência assíncrona a tudo quebra invariantes (unicidade, saldo).
2. **DEVE** tratar como global forte somente o que tem invariante que não pode ser violada nem temporariamente (unicidade, não exceder estoque, revogação de credencial) e que não pode ser reformulada como reserva ou compensação ([ver tópico](./17-coordenacao-minima-e-monotonicidade.md)). Porque: coordenação entre regiões é o recurso mais caro e menos disponível do sistema.
3. **DEVE** fixar um único dono de escrita por registro (ou por unidade de afinidade: usuário, tenant, agregado) e registrar a identidade do dono no próprio registro ou em metadado versionado. Porque: um único ordenador por registro elimina conflito de escrita entre regiões sem consenso global.
4. **DEVE** escolher o dono pela região de onde vem a maioria das escritas daquele registro (normalmente a mais próxima do usuário), nunca pela região do banco "principal" da empresa. Porque: dono distante faz toda escrita pagar RTT inter-regional sem benefício.
5. **DEVE** encaminhar escrita recebida em região não dona ao dono, retornando erro explícito ao cliente se o encaminhamento falhar durante troca de dono; não repetir silenciosamente. Porque: repetição automática durante migração de dono pode duplicar efeitos ou escrever em dois donos.
6. **DEVE** trocar o dono de forma coordenada (protocolo com passos: parar escritas no dono antigo, drenar replicação pendente, publicar o novo dono, retomar), e nunca por heurística local de cada região. Porque: duas regiões que se julgam donas produzem escritas concorrentes sem ordem.
7. **DEVE** decidir, por classe de dado, entre replicação síncrona e assíncrona e documentar o RPO por classe: quanta escrita confirmada pode ser perdida se a região dona cair. Porque: na replicação assíncrona o cliente recebe "confirmado" antes de a escrita existir em outra região; o RPO real é o atraso de replicação no momento da falha.
8. **DEVE** garantir que, antes de confirmar ao cliente, a escrita esteja em armazenamento durável (e, para dados importantes, replicada a pelo menos uma segunda zona da mesma região). Porque: assíncrono entre regiões não implica volátil dentro da região; perde-se só o que estava em trânsito entre regiões.
9. **DEVE** manter, para cada classe regional, um procedimento para a divergência na volta de uma região isolada: identificar escritas confirmadas e não replicadas, reaplicá-las por ordem do dono, ou descartá-las e notificar quem as originou. Porque: promover outra região a dono sem esse procedimento cria uma segunda linha do tempo para o mesmo registro (escritas bifurcadas) que alguém terá de reconciliar.
10. **DEVE** configurar o quórum de consenso entre regiões com quantidade e localização de réplicas votantes calculadas contra o tolerado: tolerar a perda de uma região inteira exige pelo menos três regiões (ou duas mais uma testemunha), com o líder na região de maior volume de escrita. Porque: com duas regiões simétricas, a perda de uma impede maioria; a posição do líder define a latência de toda escrita.
11. **DEVERIA** manter as réplicas votantes de um grupo de consenso próximas entre si (mesmo continente ou ~1.000 milhas, segundo a prática do produto de referência) e colocar réplicas distantes como não votantes ou apenas de leitura. Porque: o commit exige resposta da maioria; a réplica mais lenta dentre a maioria define a latência.
12. **DEVERIA** oferecer leituras defasadas com limite explícito (ler a versão mais recente com no máximo X segundos de atraso, ou em um timestamp passado) para leituras que podem ser servidas por qualquer réplica. Porque: leitura local sem coordenação elimina o RTT de leitura, e o limite de defasagem torna o comportamento especificável.
13. **DEVERIA** oferecer ao menos duas modalidades de leitura por API: "local, possivelmente defasada" (padrão) e "crítica" (encaminhada ao dono ou condicionada a uma versão mínima). Porque: a maioria das leituras tolera atraso, uma minoria (autenticação, verificação de saldo antes de debitar) não.
14. **DEVE** entregar ao cliente um token de versão (identificador da última escrita vista) e exigir que qualquer região que atenda a sessão só responda com estado que inclua essa versão, esperando ou encaminhando ao dono se ainda não incluir. Porque: sem token, a troca de região mostra ao usuário dados mais antigos que os que ele já viu ou editou.
15. **DEVE** aplicar a invalidação de cache e a atualização de índices derivados na região de destino somente após a escrita correspondente ter chegado ao armazenamento local dessa região. Porque: invalidar antes da chegada faz o cache ser recarregado com valor antigo e o dado "voltar no tempo".
16. **DEVE** usar timestamps de relógio de parede para resolver conflito (última escrita vence) somente para dados de baixo valor cujo descarte seja aceitável, e nunca como mecanismo de ordem para dados com invariante. Porque: relógios de máquinas diferentes divergem, e a escrita mais recente real pode ser descartada.
17. **DEVE** testar a região isolada, a região dona caída, o atraso de replicação elevado e a migração de dono por injeção de falha com verificador de histórico, não apenas por inspeção do projeto. Porque: os modos de falha entre regiões (escritas perdidas, bifurcação, leituras fora de ordem) só aparecem sob falha.
18. **EVITAR** transação distribuída síncrona entre regiões como mecanismo padrão. Porque: cada passo adiciona RTT inter-regional e bloqueios mantidos durante esses RTTs aumentam a contenção; prefira dados particionados por dono de modo que a transação toque uma única região.
19. **EVITAR** replicação multi-dono (escrita em qualquer região no mesmo registro) para dados sem estratégia de resolução definida. Porque: conflitos só são detectados depois, de forma assíncrona; a resolução por última escrita perde dados em silêncio.
20. **EVITAR** assumir que o roteamento do balanceador mantém o usuário na mesma região. Porque: falha, balanceamento e viagem levam o usuário a outra região sem aviso; as garantias de sessão não podem depender de afinidade.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O dado tem invariante que não tolera violação nem temporária (unicidade global, estoque finito, revogação) | Coordenar entre regiões: dono único síncrono para esse dado, ou consenso entre regiões com líder na região de maior escrita; aceitar latência de ≥1 RTT inter-regional | Se a invariante puder virar reserva ou compensação, tratar como regional com reconciliação |
| As escritas de cada registro vêm majoritariamente de uma região (localidade por usuário, tenant ou agregado) | Dono por registro; escritas locais ao dono; replicação assíncrona às demais; encaminhar escritas de regiões não donas | Se a localidade for baixa ou o dono for sempre o mesmo, rever a partição por afinidade antes de aceitar escrita remota cara |
| O RPO aceito é zero para a classe | Replicação síncrona a pelo menos uma segunda região (quórum entre regiões), aceitando latência e menor disponibilidade em isolamento | Replicação assíncrona com RPO igual ao atraso de replicação, documentado e monitorado |
| O RPO aceito é de segundos a minutos e latência local é prioridade | Replicação assíncrona; confirmar após durabilidade local na região dona; monitorar atraso de replicação | Replicação mista: síncrona para uma região próxima, assíncrona para as distantes |
| Duas regiões precisam escrever o mesmo registro ao mesmo tempo | Estrutura sem conflito (merge determinístico) ou resolução definida pela aplicação | Se não houver merge possível, voltar ao dono único para esse registro |
| A região dona isolou-se e o negócio exige continuar escrevendo | Permitir escrita bifurcada apenas para classes com merge ou compensação e registrar origem para reconciliar | Manter o registro somente-leitura nas demais regiões até a região dona voltar ou ser substituída por decisão coordenada |
| Leitura precisa ver as próprias escritas do usuário | Token de versão do cliente + leitura condicionada a essa versão, ou leitura no dono por janela após escrita | Aceitar leitura defasada se a tela puder tolerar |
| Usuário trocou de região | Exigir que a nova região alcance a versão do token antes de responder (esperar ou encaminhar ao dono) | Para dados regionais sem requisito de sessão, servir local defasado |
| Leitura é crítica (autenticação, decisão financeira) | Encaminhar ao dono ou exigir a versão mínima | Leitura local defasada |
| Dado é só local (cache, sessão, fila regional) | Sem replicação entre regiões; reconstruir na região de destino | Se for preciso preservar, replicar por evento assíncrono sem ordem |
| Três ou mais regiões e perda de uma região deve manter escrita global forte | Quórum de consenso com maioria entre regiões, líder próximo da escrita | Com duas regiões, adicionar testemunha ou aceitar parada de escrita em isolamento |
| A latência de consenso entre regiões é inaceitável | Reduzir a distância entre votantes; mover líder para a região dominante; reduzir o número de dados que exigem consenso | Reclassificar o dado para regional com dono por registro |

> Nota (posição minoritária): parte da literatura defende que a consistência forte entre regiões é viável como padrão para a maior parte dos dados quando os votantes ficam na mesma área geográfica, e que o custo recai sobretudo sobre a escrita (commit wait e consenso), enquanto leituras de snapshot continuam locais. A posição dominante neste tópico é mais conservadora: para dados que atravessam continentes, nenhuma técnica evita o RTT em transações arbitrárias com consistência estrita; reduza o volume de dado que exige isso e use dono por registro para o restante.

> Nota (posição minoritária): a classificação "dono por registro com leitura local defasada" (timeline) pode ser lida como CP em partição porque o dado cujo dono ficou isolado fica indisponível para escrita; a posição dominante o descreve pelo tradeoff de latência do caso sem falha, não por CAP. O ponto prático é o mesmo: o dono isolado bloqueia escritas, ou quem as aceita em outra região está criando uma segunda linha do tempo.

## Checklist

**Ao planejar**

- [ ] Cada conjunto de dados está classificado como global forte, regional, local ou convergente sem conflito, com justificativa por invariante.
- [ ] Para cada classe regional há unidade de afinidade (registro, usuário, tenant) e regra de escolha do dono.
- [ ] O RPO aceito por classe está escrito e é compatível com o modo de replicação (síncrono, assíncrono, misto).
- [ ] O número e a posição das réplicas votantes tolera a perda de uma região inteira.
- [ ] A latência de escrita esperada foi calculada a partir de RTTs medidos entre as regiões envolvidas (não do mínimo teórico), incluindo a cauda.
- [ ] O protocolo de migração de dono está definido (parada, drenagem, publicação, retomada) e tem timeout.
- [ ] As modalidades de leitura expostas (local, crítica, condicionada a versão) estão definidas por endpoint.
- [ ] O token de versão da sessão e o caminho de troca de região foram especificados.
- [ ] O comportamento em isolamento de região está decidido por classe: somente-leitura, bloqueia, ou escrita bifurcada com reconciliação.
- [ ] O procedimento de reconciliação (reaplicar, descartar, notificar) existe para cada classe que aceita escrita bifurcada.
- [ ] A política de resolução de conflito, quando houver multi-dono, é por tipo de dado e não depende de relógio de parede para dados com invariante.

**Ao revisar**

- [ ] Nenhum dado com invariante forte é replicado só de forma assíncrona sem reserva ou compensação.
- [ ] Nenhuma escrita é confirmada antes de estar em armazenamento durável na região dona.
- [ ] Toda escrita em região não dona é encaminhada ao dono, e a falha do encaminhamento não é tentada em outro dono.
- [ ] Nenhum cache ou índice derivado é invalidado antes de a escrita chegar ao armazenamento local dessa região.
- [ ] O atraso de replicação entre regiões é medido, tem alerta e é comparado ao RPO aceito.
- [ ] Há teste automatizado com região isolada, dono caído, atraso alto e migração de dono, com verificação de histórico.
- [ ] O fluxo de troca de região foi testado: o usuário não vê versão anterior à do token.
- [ ] Nenhuma tela ou API assume afinidade de região do usuário.
- [ ] A volta de uma região isolada foi ensaiada com divergência real (escritas confirmadas e não replicadas).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Toda escrita de qualquer região vai ao banco principal da empresa em outra região | Dono por registro pela região de maior escrita; só o dado global forte paga o RTT |
| Latência de escrita varia com a localização do usuário e a causa é o dono fixo em uma região | Reatribuir o dono por registro conforme a origem das escritas, com migração coordenada |
| Usuário viaja e vê dados mais antigos que os que acabou de editar | Token de versão da sessão e leitura condicionada à versão na nova região |
| Registro mostra valor antigo depois de ter mostrado um novo (volta no tempo) | Fixar leitura monotônica pela versão; invalidar cache só após a escrita chegar ao armazenamento local |
| Região cai e escritas confirmadas ao usuário somem | Documentar o RPO; para dados que não toleram, replicação síncrona a segunda região; para os demais, trilha de escritas não replicadas para reaplicar |
| Duas regiões acham que são donas do mesmo registro após uma partição | Promoção de dono só por decisão coordenada com quórum; fechar o dono antigo antes de abrir o novo |
| Resolução de conflito por última escrita (relógio de parede) em dado com invariante | Resolver por tipo de dado (merge), por versão do dono ou por reconciliação explícita |
| Consenso entre regiões distantes para todo dado | Reclassificar: só os dados com invariante global ficam no grupo de consenso; o resto, dono por registro |
| Quórum de consenso com duas regiões simétricas | Adicionar uma terceira região ou testemunha; ou aceitar parada de escrita em isolamento |
| Líder de consenso longe da região que mais escreve | Mover o líder para a região dominante; ajustar prioridade de eleição |
| Transação distribuída síncrona entre regiões em caminho quente | Particionar dados por dono para que a transação toque uma região; usar saga ou reserva ([ver tópico](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)) |
| Teste de resiliência só derruba instâncias, nunca isola uma região | Injetar partição de região e atraso de replicação com verificador de histórico |
| Escrita em região não dona repetida automaticamente durante migração de dono | Falhar explicitamente e deixar o cliente repetir com chave de idempotência ([ver tópico](./18-ilusao-do-exactly-once.md)) |
| Autenticação lê credencial da réplica local e aceita credencial revogada | Classificar credencial e revogação como global forte, ou fazer leitura crítica ao dono |

## Exemplo agnóstico

Pseudocódigo de dono por registro, escrita encaminhada, leitura condicionada à versão e troca de região. Esquema neutro.

```
-- Esquema (em cada região, mesma estrutura)
record(
  id,
  owner_region,        -- região dona; muda só por migração coordenada
  version,             -- inteiro monotônico atribuído pelo dono
  payload,
  last_origins[3]      -- origem das últimas escritas, para decidir migração
)
replication_lag(region, record_range, applied_version)  -- mantido pela replicação

-- Escrita: sempre ordenada pelo dono
function write(region, id, change, idem_key):
    rec = local_read_metadata(region, id)
    if rec.owner_region != region:
        return forward(rec.owner_region, id, change, idem_key)  -- falha vira erro; sem retry em outro dono
    if already_applied(idem_key): return stored_result(idem_key)
    new_version = rec.version + 1
    durable_commit atômico, durável na região (zonas) antes de responder:
        aplicar change com new_version SE version = rec.version E owner_region = region E não congelado
        gravar resultado de idem_key e origem da escrita
        gravar entrada (id, change, new_version, idem_key) no log de replicação
    se a condição falhou: reler e recomeçar           -- outra escrita ou migração de dono venceu
    -- o fluxo entre regiões lê esse log em ordem por registro; publicar à parte seria escrita dupla
    return ack(new_version)           -- token entregue ao cliente

-- Leitura: local por padrão, condicionada à versão do cliente
function read(region, id, min_version = null, critical = false):
    rec = local_read(region, id)
    if critical:
        return forward_read(rec.owner_region, id)
    if min_version != null and rec.version < min_version:
        if wait_until_applied(region, id, min_version, timeout = T): return local_read(region, id)
        return forward_read(rec.owner_region, id)   -- cai para o dono
    return rec   -- possivelmente defasada, nunca fora de ordem

-- Cliente: guarda o maior token visto por registro, envia em toda leitura
session.last_seen[id] = max(session.last_seen[id], response.version)
read(any_region, id, min_version = session.last_seen[id])   -- vale após troca de região

-- Migração de dono: protocolo coordenado
function migrate_owner(id, new_region):
    old = owner(id)
    freeze_writes(old, id)                  -- escritas passam a falhar, sem fila infinita
    wait_until_replicated(id, to = new_region)       -- drena até a versão final
    publish_new_owner(id, new_region)        -- decisão em quórum ou por dono do diretório
    unfreeze(new_region, id)
    -- se wait_until_replicated expira, abortar e manter o dono antigo

-- Região dona isolada
-- classe global forte:   escrita falha (indisponível) nas regiões sem quórum
-- classe regional:       escrita só na região dona; demais regiões leem defasado
-- classe com merge:      escrita permitida em outra região; marcada como bifurcação; merge na volta
-- ao voltar:             comparar versões; reaplicar escritas confirmadas e não replicadas ou notificar
```

Cálculo de latência para decidir a classe (valores ilustrativos, medir os reais):

```
escrita_forte_entre_regioes  ≈ RTT(líder, maioria) + tempo_de_commit
escrita_dono_local            ≈ latência local (replicação assíncrona não bloqueia a resposta)
leitura_critica_remota        ≈ RTT(região_do_usuário, dono)
perda_potencial_em_falha      ≈ taxa_de_escrita × atraso_de_replicação_no_momento
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 5 (Replicação: multi-líder, operação multi-datacenter, resolução de conflitos, atraso de replicação, ler as próprias escritas, leituras monotônicas) e cap. 9 (Consistência e consenso) — https://dataintensive.net/ (página oficial do livro, aberta; sumário dos capítulos não aberto) e https://github.com/jguamie/system-design/blob/master/notes/replication.md (notas por capítulo, abertas) — embasa: dono único por registro como forma recomendada de evitar conflito (atribuir a cada usuário um datacenter de origem), leitura no líder após escrita recente, leituras monotônicas por afinidade a réplica, métodos de resolução (última escrita, merge, lógica customizada). Texto do capítulo não aberto (o site da editora respondeu 403 e a prévia do Google Books exigiu verificação anti-robô, não contornada): citado por conhecimento consolidado nos pontos de dono por registro e resolução de conflito; confirmado por fonte aberta (resumo por capítulo e pelos papers abaixo).

**Artigos/papers**

- Corbett et al., *Spanner: Google's Globally-Distributed Database*, OSDI 2012 — https://research.google/pubs/spanner-googles-globally-distributed-database-2/ e https://courses.cs.duke.edu/spring15/cps210/readings/spanner-osdi2012.pdf — embasa: replicação síncrona por consenso por grupo; replicação colocada por diretório (número e geografia de réplicas escolhidos pela aplicação, por exemplo dados de um usuário com três réplicas na Europa); latência de escrita = consenso + espera de commit; a maioria das aplicações replica entre 3 e 5 datacenters em uma região geográfica, preferindo menor latência a maior disponibilidade; prioridade de líder na região dominante; transações de leitura sem bloqueio e leituras em snapshot servidas por réplicas suficientemente atualizadas.
- Cooper et al., *PNUTS: Yahoo!'s Hosted Data Serving Platform*, VLDB 2008 — https://www.vldb.org/pvldb/vol1/1454167.pdf — embasa: consistência de linha do tempo por registro; mestre por registro (85% das escritas de um registro vêm do mesmo datacenter em um traço de 9,8 milhões de usuários); escritas em região não mestre encaminhadas ao mestre; metadados com a origem das últimas N escritas para migrar mestria; chamadas de leitura de graus diferentes (qualquer réplica, crítica com versão mínima, mais recente) e escrita condicional por versão; limitação reconhecida: se a região mestra inteira cair, continuar escrevendo em outra pode bifurcar a linha do tempo.
- Bronson et al., *TAO: Facebook's Distributed Data Store for the Social Graph*, USENIX ATC 2013 — https://files.usenix.org/s3fs-public/cdn/atc13-bronson.pdf — embasa: uma cópia completa por região; leituras atendidas na região local (latência independente do RTT inter-regional); escritas encaminhadas à região mestra por shard; mestra por shard trocada automaticamente na falha, com escritas em curso falhando e sem retry; leitura marcada como crítica encaminhada à região mestra; invalidações entregues no fluxo de replicação só após a escrita chegar à réplica; atraso de replicação normalmente abaixo de 1 s; latência média de escrita 12,1 ms na região mestra e 74,4 ms em região remota.
- Lloyd et al., *Don't Settle for Eventual: Scalable Causal Consistency for Wide-Area Storage with COPS*, SOSP 2011 — https://www.cs.princeton.edu/~mfreed/docs/cops-sosp11.pdf — embasa: sistemas de área ampla com disponibilidade, baixa latência, tolerância a partição e escala; consistência causal com convergência como o mais forte alcançável nesse regime; verificação de dependências na região de destino antes de tornar a escrita visível; em falha de região, escritas locais ainda não copiadas são perdidas e filas de replicação crescem; a decisão operacional é deixar crescer ou remover a região.
- Abadi, *Consistency Tradeoffs in Modern Distributed Database System Design: CAP is Only Part of the Story*, IEEE Computer, 2012 — https://www.cs.umd.edu/~abadi/papers/abadi-pacelc.pdf — embasa: tradeoff consistência × latência presente mesmo sem partição; três formas de enviar escritas (todas as réplicas, nó dono, nó arbitrário) e variantes síncrona, assíncrona e mista; replicação pela WAN não escapa do tradeoff; PACELC; caso de leitura consistente barata dentro de uma região e cara entre regiões.

**Blogs**

- Daniel Abadi, *The Strict Serializability vs. Low Latency Tradeoff* (DBMS Musings, 2019) — https://dbmsmusings.blogspot.com/2019/10 — embasa: para transações arbitrárias, não há como combinar serialização estrita e baixa latência em sistemas geodistribuídos; escritas por consenso entre continentes não se completam em menos de ~100 ms; sistemas de referência limitam a distância entre regiões votantes (cerca de mil milhas).
- Peter Bailis, *Communication Costs in Real-world Networks* — https://www.bailis.org/blog/communication-costs-in-real-world-networks/ — embasa: números de latência (inter-região de 44 a 720 vezes mais lenta que dentro de uma zona; mínimo teórico ~115 ms contra média ~350 ms entre dois continentes; cauda muito acima da média); técnicas que evitam comunicação.

**Sites/guias de referência**

- Jepsen, *Consistency Models* — https://jepsen.io/consistency/models — embasa: modelos acima de ler as próprias escritas no máximo "pegajosos" (sticky available) e modelos mais fortes (snapshot, sequencial, serializável) não totalmente disponíveis em redes assíncronas, o que fundamenta a necessidade de token de versão ou roteamento explícito na troca de região; ver também https://jepsen.io/consistency (aberta).
