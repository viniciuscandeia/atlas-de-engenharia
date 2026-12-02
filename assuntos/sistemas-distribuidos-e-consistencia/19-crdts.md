---
assunto: sistemas-distribuidos-e-consistencia
topico: crdts
resumo: CRDTs são tipos de dados replicados cujo merge é determinístico e independe da ordem de entrega; cada tipo embute uma semântica de conflito fixa, e invariantes globais continuam fora do alcance deles.
quando_ler: ao permitir escrita concorrente em múltiplas réplicas sem coordenação (multi-líder, offline, edição colaborativa, contadores e conjuntos replicados) ou ao decidir entre um tipo convergente e coordenação.
relacionados: [sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/16-reserva-reconciliacao-e-invariantes-entre-servicos, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/20-sincronizacao-offline-e-local-first]
---
# CRDTs: tipos de dados replicados livres de conflito

## Conceitos

**Definição.** Um CRDT (*conflict-free replicated data type*) é um tipo abstrato de dados com interface bem definida, projetado para ser replicado em vários processos, com duas propriedades: (i) qualquer réplica aceita atualização sem coordenar com as outras; (ii) quaisquer duas réplicas que receberam o mesmo conjunto de atualizações chegam ao mesmo estado, de forma determinística. Esta segunda propriedade é a *consistência eventual forte* (SEC): além de "eventualmente iguais", réplicas com o mesmo conjunto de atualizações já são iguais, sem rodada de reconciliação e sem desfazer nada. Ver [consistência eventual na prática](./07-consistencia-eventual-na-pratica.md) para a versão fraca.

**Dois aspectos independentes.** Ao projetar com CRDTs há duas perguntas distintas:

1. *Semântica de concorrência*: o que o tipo faz quando duas atualizações não comutam (adição concorrente com remoção, duas escritas no mesmo registrador). Quem usa o tipo precisa conhecê-la e decidir se serve ao produto.
2. *Modelo de sincronização*: o que a infraestrutura precisa garantir na entrega (ordem causal, exatamente uma vez, nada além de "eventualmente chega"). Quem constrói o sistema precisa cumprir.

**Base matemática (variante por estado).** Réplicas convergem se: (i) os estados formam um **semirreticulado de junção** (ordem parcial em que todo par de estados tem um menor limite superior); (ii) toda operação local é uma **inflação** (o novo estado é maior ou igual ao anterior, `s ≤ op(s)`); (iii) o merge calcula a **junção** (menor limite superior) de dois estados. A junção é então comutativa (`a ⊔ b = b ⊔ a`), associativa (`(a ⊔ b) ⊔ c = a ⊔ (b ⊔ c)`) e idempotente (`a ⊔ a = a`). Essas três leis explicam a insensibilidade a ordem, a agrupamento e a duplicata: qualquer sequência de merges de qualquer subconjunto repetido chega ao mesmo estado final quando o conjunto de informações é o mesmo.

**Variante por operação.** Cada operação tem duas fases: um *gerador* (prepare), que roda só na réplica de origem, sem efeito colateral, e produz um *efetor*; e o *efeito* (effect), aplicado em todas as réplicas, inclusive na origem. Há convergência se o efetor é entregue a todas as réplicas e efetores concorrentes comutam. Se a entrega respeita ordem causal, só os concorrentes precisam comutar (caso mais comum); se a ordem causal não é garantida, todos precisam comutar. Os efetores não são idempotentes: a camada de entrega precisa evitar duplicata.

**Variante por delta.** Um δ-mutador devolve apenas o fragmento de estado que representa o efeito da mutação. O delta é um elemento do mesmo semirreticulado: entra no estado local por junção e é enviado aos outros, que também o juntam. Mantém a tolerância do estado (rede perde, duplica, reordena) com mensagens pequenas como as de operação. Deltas são fragmentos, não estados autossuficientes: para preservar consistência causal, só se junta um *intervalo de deltas* a um estado que já reflete tudo o que o emissor tinha antes do intervalo (condição de fusão causal de deltas).

**Variante por operação pura.** Restringe a operação por operação: o gerador só devolve a própria operação (não inspeciona o estado) e o efeito é genérico. O estado é um **log parcialmente ordenado** (PO-Log) de operações, e a camada de difusão causal expõe a informação causal da entrega e avisa quando uma mensagem se torna **causalmente estável** (nenhuma mensagem concorrente a ela poderá ser entregue de novo naquela réplica). Estabilidade permite descartar metadados.

**Comparação resumida das variantes**

| Aspecto | Estado | Operação | Delta | Operação pura |
|---|---|---|---|---|
| Mensagem | estado inteiro | operação (efetor) | fragmento de estado | operação original |
| Tamanho da mensagem | grande, cresce com o dado | pequeno | pequeno | pequeno |
| Perda | tolerada | não tolerada | tolerada (reenvia-se) | não tolerada |
| Duplicata | tolerada (idempotente) | **não** tolerada | tolerada | **não** tolerada |
| Reordenação | tolerada | só se os efetores comutam sem ordem causal | tolerada para convergência; ordem causal exige condição de fusão | exige entrega causal |
| Exige ordem causal da rede | não | geralmente sim | não para SEC; sim para causalidade entre objetos | sim |
| Metadado | no estado | no estado e na mensagem | no estado e nos deltas | no log, compactável por estabilidade |
| Gestão de membros | simples | difícil (a difusão coordena todos os nós) | simples | difícil |

**Tipos de CRDT: a semântica de conflito é parte do tipo.** Operações que comutam por natureza (incremento e decremento de contador) convergem sem decisão. Para o resto existe mais de uma semântica razoável, e escolher o tipo é escolher a regra de arbitragem. A ferramenta de definição é a relação *aconteceu-antes* (ver [relógios lógicos e causalidade](./03-relogios-logicos-e-causalidade.md)): duas atualizações são *concorrentes* quando nenhuma conhecia a outra. Outra relação usada é uma ordem total aproximando o relógio de parede (último escritor vence), que não respeita causalidade a menos que combine relógio físico e lógico ou só arbitre entre concorrentes (ver [relógios físicos](./02-relogios-fisicos-e-incerteza-de-tempo.md)).

**Catálogo e semântica embutida**

| Tipo | Operações | Estado típico | Semântica sob concorrência |
|---|---|---|---|
| Contador só de crescimento | incrementar | mapa réplica → contagem; valor é a soma; merge é máximo por chave | todos os incrementos contam |
| Contador positivo-negativo | incrementar, decrementar | dois contadores só de crescimento; valor é a diferença | todos os incrementos e decrementos contam; **pode ficar negativo** |
| Registrador último-escritor-vence (LWW) | escrever | (valor, carimbo total) | um valor sobrevive; o outro some em silêncio; depende da qualidade do carimbo |
| Registrador multivalor | escrever | conjunto de valores com contexto causal | todos os valores concorrentes são mantidos; a leitura devolve o conjunto; escrita posterior sobrescreve todos |
| Conjunto só de crescimento | adicionar | conjunto; merge é união | sem remoção |
| Conjunto de duas fases | adicionar, remover | conjunto de adições e conjunto de lápides | remoção é definitiva; **não permite readicionar** (viola a semântica sequencial) |
| Conjunto adição-vence (OR-set) | adicionar, remover | elementos com identificadores únicos de adição (dots) e contexto causal | remoção só apaga adições que ela observou; adição concorrente a remoção sobrevive |
| Conjunto remoção-vence | adicionar, remover | análogo | remoção concorrente a adição prevalece |
| Conjunto LWW | adicionar, remover | carimbos por elemento | prevalece a operação de maior carimbo |
| Mapa | atribuir por chave, remover chave | mapa de CRDTs aninhados | depende do tipo do valor e da regra remoção versus atualização aninhada |
| Sequência (lista, texto) | inserir após elemento, remover | elementos com identificador único, posição relativa e lápide | inserções concorrentes na mesma posição recebem ordem determinística; remoção marca lápide |
| Documento aninhado (mapa, lista, registrador) | atribuir, inserir, remover em qualquer nível | árvore de CRDTs | composição das regras; conflito de tipos na mesma chave mantém ambos |

**O que "convergir" não garante.** Convergência é uma propriedade das réplicas entre si, não do resultado frente à intenção. Um conjunto adição-vence pode terminar com um elemento que um usuário removeu e outro readicionou sem saber. Dois usuários que editam a mesma frase convergem para um texto que nenhum dos dois escreveu. Um contador convergente soma duas reservas da última unidade e termina em −1. Em todos os casos as réplicas estão idênticas e o produto está errado.

**Sequências e texto.** Cada elemento ganha um identificador único e imutável (por exemplo, par réplica + contador) e a inserção registra a posição por relação a outro elemento (inserir após X), não por índice. Elementos removidos ficam como **lápide**, porque inserções concorrentes ou futuras podem referenciá-los. Inserções concorrentes na mesma posição são ordenadas por regra determinística (contador lógico maior primeiro, empate pelo identificador da réplica). Há dois riscos de projeto: **intercalação** (caracteres de duas inserções concorrentes se misturam letra a letra, em vez de ficar em blocos) em algoritmos que não a evitam; e **custo por caractere** (identificador, pai, flag de lápide), que torna a implementação ingênua centenas de vezes mais lenta e maior do que a otimizada. Operações de mover elemento e de desfazer não são resolvidas de modo uniforme por todo o catálogo.

**Comparação com transformação operacional (OT).** OT transforma uma operação contra as operações concorrentes antes de aplicá-la, normalmente com um servidor que impõe ordem; as funções de transformação são difíceis de provar corretas fora de topologia centralizada. CRDT dispensa servidor e transformação, ao custo de metadados persistentes por elemento. Em edição colaborativa, a posição dominante hoje é: ambos servem; CRDT quando há pares, offline ou topologia aberta, OT quando há servidor autoritativo e se aceita sua complexidade. Há ainda algoritmos híbridos que guardam um grafo de eventos e só materializam estrutura CRDT durante o merge, para reduzir memória estacionária e tempo de carga. Detalhes de OT estão fora do escopo deste tópico.

**Garantias e limites do modelo.** O CRDT favorece disponibilidade sobre consistência diante de partição (ver [CAP e PACELC](./05-cap-e-pacelc.md)): toda operação é aceita localmente, com latência de durabilidade local, e a leitura pode estar defasada. Tipos por estado e tipos por operação com entrega causal confiável oferecem consistência causal por objeto, o que cobre as garantias de sessão por objeto ([garantias de sessão](./08-garantias-de-sessao.md)); causalidade entre objetos exige que eles estejam dentro do mesmo objeto composto (um mapa) ou de transação mergeável. O que o modelo não expressa: invariantes que dependem de acordo global (unicidade, limite agregado, "exatamente um vencedor", fechamento de leilão).

## Regras

1. **DEVE** escolher o tipo pela semântica de conflito que o produto aceita, antes de escolher por conveniência de implementação. Porque: o tipo fixa o resultado das escritas concorrentes, e dois tipos convergentes podem dar respostas opostas para o mesmo cenário.
2. **DEVE** escrever, para cada campo replicado, a tabela "operação concorrente A × operação concorrente B → resultado" e validá-la com o dono do produto. Porque: convergência não prova correção de intenção; a regra precisa estar explícita e testável.
3. **DEVE** garantir que o merge (estado) seja comutativo, associativo e idempotente e que toda mutação seja inflação, e testar essas leis com propriedades sobre estados e ordens de entrega gerados aleatoriamente. Porque: uma violação só aparece com certa ordem de rede e escapa a testes de exemplo.
4. **DEVE** casar o modelo de sincronização com a entrega que a infraestrutura de fato oferece: por estado ou delta se a rede pode perder, duplicar e reordenar; por operação só com entrega confiável, sem duplicata, e em ordem causal quando o tipo exige. Porque: efetores não são idempotentes; duplicata ou reordenação silenciosa causa divergência permanente.
5. **DEVE** definir identificadores de réplica estáveis e únicos, que nunca são reutilizados por outro dispositivo, processo ou instalação restaurada de backup. Porque: reutilizar identificador faz duas réplicas gerarem os mesmos identificadores de elemento ou o mesmo contador de réplica, e o merge descarta ou funde dados distintos.
6. **DEVE** persistir atomicamente o estado do CRDT (e o contador de eventos local) antes de confirmar a operação ao usuário e antes de enviá-la. Porque: uma operação enviada e esquecida após queda faz a réplica reemitir identificadores já usados.
7. **DEVE** tratar o crescimento de metadados como requisito de projeto: dimensionar lápides, contexto causal e vetores por réplica, e definir a política de compactação antes de liberar. Porque: sem política, o estado só cresce e o custo de carga, de envio e de merge degrada com o tempo e com o número de réplicas.
8. **DEVE** documentar as invariantes do domínio que o CRDT não protege e atribuí-las a outro mecanismo (reserva, coordenação, reconciliação). Porque: o CRDT as viola silenciosamente em estado convergente.
9. **DEVERIA** usar contador de crescimento ou positivo-negativo para quantidades cuja operação natural comuta (visualizações, curtidas, saldo informativo), e **não** para saldo que não pode ficar negativo. Porque: o tipo só garante que todas as operações contam, não um piso.
10. **DEVERIA** preferir conjunto adição-vence a conjunto de duas fases quando o elemento pode ser readicionado. Porque: o conjunto de duas fases impede readição e o adição-vence preserva a semântica sequencial.
11. **DEVERIA** usar registrador multivalor (ou outro tipo que exponha o conflito) quando perder um dos valores concorrentes é inaceitável e há como o usuário ou o código escolher. Porque: LWW descarta em silêncio, e perda silenciosa é pior do que conflito visível.
12. **DEVERIA** compor estruturas por tipos aninhados em um único objeto replicado (mapa de CRDTs), em vez de objetos independentes, quando houver relação causal entre campos. Porque: objetos independentes só garantem causalidade por objeto.
13. **DEVERIA** enviar deltas agrupados em intervalos contíguos com confirmação (ack) por vizinho, e voltar ao estado completo para réplica nova ou muito atrasada. Porque: o intervalo garante a condição de fusão causal e o estado completo resolve o caso em que os deltas já foram descartados.
14. **DEVERIA** usar compactação de log por obsolescência e por estabilidade causal em tipos por operação. Porque: operações obsoletas ou estáveis não precisam de carimbo, e o estado volta a uma estrutura sequencial simples.
15. **DEVERIA** limitar o número de réplicas que geram identificadores próprios (por exemplo, um identificador por dispositivo e não por sessão ou por requisição). Porque: metadados de causalidade crescem linearmente com réplicas; centenas já dominam o custo.
16. **EVITAR** LWW baseado só em relógio de parede de cliente para dados que o usuário não aceita perder. Porque: relógio com deriva faz escrita mais nova perder para escrita mais antiga, sem aviso.
17. **EVITAR** modelar texto longo como registrador (LWW ou multivalor) quando usuários editam o mesmo campo ao mesmo tempo. Porque: o merge descarta ou duplica edições inteiras; use tipo de sequência.
18. **EVITAR** apagar lápides ou entradas de contexto causal por tempo (TTL) sem condição de estabilidade. Porque: uma réplica atrasada reintroduz o elemento removido ("ressurreição") ou duplica efeito.
19. **EVITAR** expor um CRDT a réplicas não confiáveis sem validação e autorização por operação. Porque: qualquer réplica que aceita escrita pode emitir operações que apagam estado, e um estado forjado e sincronizado contamina todas.
20. **EVITAR** adotar CRDT para obter invariantes de unicidade, limites agregados ou autoridade única. Porque: esses casos exigem acordo global ou escrow; ver [coordenação mínima e monotonicidade](./17-coordenacao-minima-e-monotonicidade.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Rede perde, duplica e reordena, ou há topologia ad hoc entre pares | Estado ou delta | Operação, se há difusão causal confiável sem duplicata |
| Estado é grande e as atualizações são pequenas | Delta, com estado completo para réplicas novas | Estado, se o dado é pequeno (contadores) |
| Há difusão causal confiável e membros estáveis, e se busca estado enxuto | Operação (pura, se há estabilidade causal disponível) | Estado ou delta |
| Operações comutam por natureza (somar quantidades) | Contador | Escolha a regra de arbitragem explicitamente |
| Valor único que pode ser sobrescrito e perder escrita concorrente é aceitável | Registrador LWW com carimbo híbrido ou lógico | Registrador multivalor |
| Perda de escrita concorrente é inaceitável e o conflito pode ser exposto | Registrador multivalor | Tipo com mesclagem de domínio (ex.: contador, conjunto) |
| Itens entram e saem e podem voltar | Conjunto adição-vence | Remoção-vence se "removido" deve ser garantido contra edição concorrente |
| Item removido nunca pode voltar | Conjunto de duas fases | Adição-vence com lápide coletada por estabilidade |
| Texto ou lista ordenada com edição concorrente | Sequência com identificadores únicos | Registrador por campo, se a edição concorrente é rara e o texto curto |
| Estrutura aninhada | Mapa de CRDTs ou documento aninhado | Objetos separados, se não há relação causal entre eles |
| Invariante global (unicidade, saldo mínimo, vencedor único) | Reserva por réplica (escrow) ou coordenação ([reserva e invariantes](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md), [consenso](./12-consenso-e-maquina-de-estados-replicada.md)) | CRDT puro só se violação temporária é aceita e há reconciliação |
| Existe servidor autoritativo único e latência baixa | Escrita no servidor com concorrência otimista; CRDT só se há uso offline | CRDT |
| Resolução de conflito por política genérica no servidor basta | Ver [conflitos em replicação](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md) | CRDT se a semântica precisa ser local à réplica e sem servidor |
| Lápides e contexto causal crescem | Compactar por estabilidade causal; para sequências, recomeçar o documento em época coordenada | Limitar o histórico retido e aceitar rejeitar réplicas muito antigas |
| Precisa de sincronização offline, fila e experiência de uso | Ver [sincronização offline e local-first](./20-sincronizacao-offline-e-local-first.md) | n/a |

> Nota (posição minoritária): parte da literatura apresenta OT como alternativa equivalente a CRDT para texto, e há quem prefira OT com servidor central pela maturidade e por metadados menores. A posição adotada aqui é que a escolha depende da topologia (pares ou offline longo favorecem CRDT; servidor autoritativo favorece OT) e que desempenho de CRDT depende mais da estrutura de dados da implementação do que do algoritmo.

> Nota (posição minoritária): há trabalhos que contestam a divisão rígida entre estado e operação, tratando delta como log de operações comprimido e operação pura como estado decomposto. A divisão acima é a dominante e serve para decidir a entrega exigida.

## Checklist

**Ao planejar**

- [ ] Listei cada campo ou coleção replicada e o tipo escolhido, com a regra de conflito em uma frase.
- [ ] Validei com o dono do produto a tabela de operações concorrentes para os casos reais (adição × remoção, escrita × escrita, remoção do pai × edição do filho).
- [ ] Defini o modelo de sincronização e confirmei que a entrega disponível (perda, duplicata, ordem causal) o satisfaz.
- [ ] Defini a identidade de réplica (única, estável, nunca reutilizada) e o que acontece ao restaurar um backup ou clonar um dispositivo.
- [ ] Listei as invariantes de domínio e, para cada uma, marquei se o CRDT a protege, e se não, qual mecanismo a protege.
- [ ] Estimei o crescimento de metadados (por elemento, por réplica, por operação) e defini a política de compactação e a condição de segurança para descartar.
- [ ] Defini como entra uma réplica nova ou muito atrasada (estado completo, instantâneo) e como sai uma réplica definitiva.
- [ ] Defini autorização e validação por operação para réplicas parcialmente confiáveis.
- [ ] Defini como o usuário vê conflitos preservados (registrador multivalor) ou perdas aceitas.

**Ao revisar**

- [ ] O merge é comutativo, associativo e idempotente, e as mutações são inflações; há teste de propriedades com ordens e duplicatas aleatórias.
- [ ] Há teste de convergência: mesmas operações em ordens diferentes, com duplicata e perda, geram o mesmo estado.
- [ ] O estado é gravado de forma atômica antes de ACK e antes do envio; contadores locais não regridem após queda.
- [ ] Nenhuma lápide ou entrada de contexto é descartada sem condição de estabilidade.
- [ ] Nenhum campo usa LWW com relógio de parede sem justificativa de que a perda é aceitável.
- [ ] Nenhuma invariante global é assumida protegida pelo CRDT.
- [ ] O tamanho do estado serializado é medido com histórico realista (meses de uso, muitas edições, remoções), não só com dado novo.
- [ ] O desempenho de carga e de merge é medido em estado grande; a representação evita um item por caractere quando as inserções são sequenciais.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Duas réplicas com o mesmo conjunto de operações e estados diferentes | Merge não é comutativo, associativo ou idempotente, ou operação por operação sem a entrega exigida; testar as leis e corrigir a entrega. |
| Contador "convergente" que fica negativo ou excede o estoque | Contador não impõe limite; usar reserva por réplica (escrow) ou coordenação para o limite. |
| Item removido reaparece após sincronizar uma réplica antiga | Conjunto sem contexto causal, ou lápide descartada por tempo; adotar conjunto com contexto causal e descarte por estabilidade. |
| Escrita do usuário some sem erro | LWW em campo que deveria preservar conflito; trocar por registrador multivalor ou tipo de domínio. |
| Escrita antiga vence escrita nova | Relógio de parede com deriva; usar relógio lógico ou híbrido, ou arbitrar só entre concorrentes. |
| Texto resultante com palavras misturadas letra a letra | Algoritmo de sequência sem proteção contra intercalação; usar algoritmo que preserva blocos de inserção concorrente. |
| Estado serializado cresce sem parar, mesmo com dado final pequeno | Lápides e metadados sem coleta; definir compactação por estabilidade causal ou recomeço em época coordenada. |
| Cada tecla vira um item com identificador, pai e lápide e a memória explode | Representação por trechos contíguos (execuções); estruturas indexadas por posição. |
| Duas réplicas geram o mesmo identificador de elemento | Identidade de réplica reutilizada (clone, backup restaurado, reinício sem estado persistido); identidade nova para cada réplica nova e contador persistido. |
| Duplicata de operação soma duas vezes | Operação por operação sobre entrega com duplicata; passar para estado ou delta, ou garantir exatamente-uma-vez efetivo na camada de difusão (ver [a ilusão do exactly-once](./18-ilusao-do-exactly-once.md)). |
| Campos relacionados chegam em ordem que quebra a relação (filho sem pai) | Objetos independentes; agrupá-los em objeto composto ou garantir entrega causal. |
| Réplica maliciosa ou defeituosa apaga ou corrompe o documento inteiro | Sem validação por operação; validar, autorizar e manter histórico recuperável. |
| "Usamos CRDT" como justificativa para unicidade de nome de usuário | Unicidade é invariante global; usar coordenação ou reserva. |
| Merge devolve estado "convergido" mas inconsistente com o domínio (soma de linhas ≠ total) | Invariante entre campos; recalcular derivados depois do merge ou proteger por outro mecanismo. |

## Exemplo agnóstico

Esquema neutro e pseudocódigo de quatro tipos. Notação: `⊔` é a junção; `dot = (replica, contador)` identifica uma adição de forma única.

```text
# 1. Contador só de crescimento (estado)
state:  map replica -> natural          # cada réplica só escreve na própria entrada
incr(r):        s[r] = s[r] + 1
value():        sum(s.values)
merge(a, b):    for k in keys(a) ∪ keys(b): out[k] = max(a[k] or 0, b[k] or 0)

# Positivo-negativo = dois contadores (P, N); value = value(P) - value(N)
# Não impõe piso: P=1, N=0 em duas réplicas que decrementam em concorrência -> -1.

# 2. Registrador multivalor (estado com contexto causal)
state:  set of (value, dot) , contexto causal C  (conjunto de dots já vistos)
write(r, v):    d = novo dot(r)
                remove de s todo par cujo dot ∈ C      # a escrita sobrescreve o que a réplica conhecia
                s = { (v, d) } ; C = C ∪ {d}
read():         { v | (v, d) ∈ s }                     # >1 valor = conflito exposto
merge(a, b):    mantém (v,d) presente nos dois
                  ∪ (v,d) de a cujo d ∉ C_b           # b nunca viu, logo não removeu
                  ∪ (v,d) de b cujo d ∉ C_a
                contexto = C_a ∪ C_b

# 3. Conjunto adição-vence (mesmo esquema do registrador, com vários elementos)
add(r, e):      d = novo dot(r); s = s ∪ {(e, d)} ; C = C ∪ {d}
remove(e):      s = s - { (x,d) ∈ s | x == e }         # os dots continuam em C: "visto e removido"
merge:          igual ao registrador
# Adição concorrente a remoção: o dot novo não está no contexto do remover, então sobrevive.

# 4. Sequência (identificador único, posição relativa, lápide)
item: { id=(replica,contador), origem=id do item após o qual foi inserido, valor, apagado=falso }
insert_after(x, valor):  novo item com origem = x.id
                         # contador = maior contador visto + 1
ordem entre filhos da mesma origem: contador maior primeiro; empate: id da réplica
delete(x):               x.apagado = verdadeiro        # item permanece: pode ser origem de outros
texto():                 percorrer a árvore em ordem, omitindo itens apagados
merge/aplicação:         um item só é integrado quando sua origem já existe (entrega causal ou espera)

# Delta: o mutador devolve só o fragmento
incr_delta(r):   devolve { r : s[r] + 1 }              # fragmento de um mapa
local:           s = s ⊔ delta ; buffer.append(delta)
envio:           para cada vizinho v: enviar a junção dos deltas a partir de ack[v]
                 (intervalo contíguo); se buffer já descartou o início, enviar estado completo
no receptor:     s = s ⊔ delta_recebido ; responder ack(ate_indice)
coleta:          descartar do buffer o que todos os vizinhos já confirmaram

# Coleta por estabilidade (operação pura / contexto causal)
estavel(op) = toda réplica da associação já entregou op (nenhuma operação concorrente a op pode chegar)
quando estavel: trocar o carimbo de op pelo menor valor possível (descarta metadado causal);
                lápide de item removido e estável pode ser eliminada se nenhum item o referencia
```

Teste de propriedades mínimo (aplicável a qualquer tipo por estado):

```text
para estados a, b, c gerados por sequências aleatórias de operações:
  assert merge(a, b) == merge(b, a)
  assert merge(merge(a, b), c) == merge(a, merge(b, c))
  assert merge(a, a) == a
  assert a <= merge(a, b)
para qualquer operação op: assert s <= op(s)
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo de replicação (seção "Resolução automática de conflitos": CRDTs, estruturas de dados persistentes mescláveis e transformação operacional; capítulo 5 na 1ª edição) — https://dataintensive.net/ (a página da obra foi aberta, mas não traz o texto do capítulo; a tentativa de ler o capítulo na editora retornou acesso negado e a prévia em livraria digital foi bloqueada) — (não aberto: citado por conhecimento consolidado) — embasa: CRDTs como uma das abordagens de resolução automática de conflitos em replicação multi-líder, com OT como alternativa; a regra foi confirmada pelas fontes abertas abaixo (Preguiça, Baquero, Shapiro; Kleppmann e Beresford).

**Artigos/papers**

- Nuno Preguiça, Carlos Baquero, Marc Shapiro, *Conflict-free Replicated Data Types* (verbete de enciclopédia, 2018) — https://arxiv.org/abs/1805.06358 (resumo) e https://arxiv.org/pdf/1805.06358.pdf (texto) — embasa: definição, semântica de concorrência (adição-vence, remoção-vence, LWW, multivalor, contador), condições do semirreticulado, modelo por operação e por delta, escrow e contador limitado, limites de invariantes globais, crescimento de metadados, segurança.
- Paulo Sérgio Almeida, Ali Shoker, Carlos Baquero, *Delta State Replicated Data Types* — https://arxiv.org/pdf/1603.01529 — embasa: δ-mutadores, intervalo de deltas, condição de fusão causal, algoritmo com ack por vizinho e coleta de deltas, tolerância a perda, duplicata e reordenação, custo do estado completo.
- Carlos Baquero, Paulo Sérgio Almeida, Ali Shoker, *Pure Operation-Based Replicated Data Types* — https://arxiv.org/pdf/1710.04469 — embasa: CRDT por operação pura, PO-Log, difusão causal com estabilidade, compactação por obsolescência e por estabilidade causal.
- Martin Kleppmann, Alastair Beresford, *A Conflict-Free Replicated JSON Datatype* — https://arxiv.org/pdf/1608.03960 — embasa: composição de mapas, listas e registradores multivalor, conflitos entre níveis da árvore (atribuição do pai × edição do filho), conflito de tipos na mesma chave, críticas a LWW e a merges ad hoc.

**Blogs**

- Joseph Gentle, *5000x faster CRDTs: An Adventure in Optimization* — https://josephg.com/blog/crdts-go-brrr — embasa: identificadores únicos, ordem de irmãos, lápides, metadados por caractere, agrupamento de inserções sequenciais, impacto da estrutura de dados no desempenho, intercalação.
- Martin Kleppmann, *Eg-walker collaborative text* — https://martin.kleppmann.com/2025/03/30/eg-walker-collaborative-text.html — embasa: tradeoffs OT versus CRDT para texto (merge lento em OT com ramos divergentes; memória e carga em CRDT).
- Martin Kleppmann, *CRDTs: The Hard Parts* — https://martin.kleppmann.com/2020/07/06/crdt-hard-parts-hydra.html — embasa: intercalação, mover elementos, metadados, desempenho como partes difíceis.
- Bartosz Sypytkowski, *The state of a state-based CRDTs* — https://www.bartoszsypytkowski.com/the-state-of-a-state-based-crdts/ — embasa: merge por união e máximo, contador de crescimento e positivo-negativo, conjunto adição-vence, crescimento ilimitado de lápides.

**Sites/guias de referência**

- crdt.tech — https://crdt.tech/ — embasa: definição de CRDT, uso em replicação otimista offline e sem servidor central, referência para os papers fundacionais.
