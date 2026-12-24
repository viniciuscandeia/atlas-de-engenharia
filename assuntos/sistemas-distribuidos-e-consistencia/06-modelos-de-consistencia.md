---
assunto: sistemas-distribuidos-e-consistencia
topico: modelos-de-consistencia
resumo: Hierarquia de garantias de um sistema replicado (linearizável, sequencial, causal, eventual forte, eventual), diferença entre linearizabilidade e serializabilidade, quais modelos sobrevivem à partição e como traduzir a promessa de um componente em invariantes de aplicação.
quando_ler: ao escolher ou avaliar um armazenamento replicado; ao ler a promessa "consistente" de um componente; ao mapear um requisito de negócio (saldo, unicidade, fila, feed) para a garantia mais fraca que o cumpre; ao ver leituras velhas ou ordem estranha em produção.
relacionados: [sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, sistemas-distribuidos-e-consistencia/04-ordenacao-de-eventos-e-difusao, sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/08-garantias-de-sessao, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/17-coordenacao-minima-e-monotonicidade, sistemas-distribuidos-e-consistencia/19-crdts, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes, banco-de-dados/12-transacoes-e-niveis-de-isolamento, banco-de-dados/17-replicacao-e-replicas-de-leitura]
---
# Modelos de consistência

## Conceitos

**Modelo de consistência é uma propriedade de segurança (safety).** Define o conjunto de históricos de operações que o sistema pode produzir. Um histórico é a sequência de invocações e respostas observada pelos clientes, com os instantes de início e fim de cada operação. "O sistema é X" significa: nenhum histórico fora do conjunto X é possível. Modelo mais forte = conjunto menor de históricos legais = menos surpresas para o cliente = mais coordenação entre réplicas.

**Dois eixos independentes.** Confundi-los é a origem da maioria dos defeitos.

| Eixo | Pergunta | Unidade | Modelos típicos |
|---|---|---|---|
| Consistência de réplica (ordem e recência de operações sobre objetos) | Que valor uma leitura pode devolver, dado o que outros escreveram? | Operação em um objeto | linearizável, sequencial, causal, eventual |
| Isolamento de transações (como transações concorrentes se entrelaçam) | Que entrelaçamentos de transações de vários objetos são permitidos? | Transação sobre vários objetos | serializável, isolamento por instantâneo, leitura confirmada |

O isolamento é detalhado em [banco-de-dados/12-transacoes-e-niveis-de-isolamento](../banco-de-dados/12-transacoes-e-niveis-de-isolamento.md). Este tópico cobre o eixo de réplica e o ponto de contato entre os eixos (serializabilidade estrita).

### Modelos do eixo de réplica, do mais forte ao mais fraco

**Linearizabilidade (consistência atômica, forte, "cópia única").** Cada operação parece ocorrer atomicamente em um único instante entre sua invocação e sua resposta, e a ordem total resultante respeita o tempo real: se a operação B **começa depois** que A **termina**, B enxerga A ou algo posterior. É uma garantia de **recência** sobre **um objeto** (uma chave, um registrador, uma fila, ou o banco inteiro tratado como um objeto). Duas propriedades formais:

- **Local (composável):** se cada objeto é linearizável isoladamente, o sistema inteiro é. Permite raciocinar e verificar objeto a objeto.
- **Não bloqueante:** o modelo em si não obriga uma operação total a esperar outra. (A implementação em rede com partição, sim, bloqueia: ver disponibilidade.)

**Consistência sequencial.** Existe uma ordem total única de todas as operações, consistente com a **ordem de programa** de cada processo, mas **sem restrição de tempo real**. Todos concordam na ordem, mas essa ordem pode estar arbitrariamente atrás do relógio: um cliente pode ler estado velho, e dois processos podem estar "adiantados" ou "atrasados" entre si. Uma vez que um processo observou uma operação de outro, não observa mais nada anterior a ela. Não é composável: dois objetos sequencialmente consistentes isolados podem, juntos, não admitir uma ordem total única.

**Consistência causal.** Operações **causalmente relacionadas** (ordem de programa, leitura que viu uma escrita, escrita feita depois de ler algo) aparecem na mesma ordem para todos. Operações **concorrentes** (sem relação causal) podem aparecer em ordens diferentes para observadores diferentes. Garantia típica: ninguém vê a resposta antes da pergunta. Equivale a combinar as quatro garantias de sessão (ler as próprias escritas, leituras monotônicas, escritas monotônicas, escritas seguem leituras). Ver [03-relogios-logicos-e-causalidade](./03-relogios-logicos-e-causalidade.md) para a relação "aconteceu antes" e [08-garantias-de-sessao](./08-garantias-de-sessao.md) para as garantias de sessão. A variante **causal convergente** exige também que réplicas que viram o mesmo conjunto de operações tenham o mesmo valor.

**PRAM (FIFO por processo).** Cada processo vê as escritas de cada outro processo na ordem em que foram emitidas, sem exigir ordem entre processos diferentes. É a causal sem "escritas seguem leituras".

**Consistência eventual.** Garantia de **vivacidade (liveness)**: se não houver novas escritas, todas as réplicas convergem para o mesmo valor, em algum momento não especificado. Não diz nada sobre o que se lê antes de convergir (valor velho, fora de ordem, valor que depois some). Mecânica de convergência em [07-consistencia-eventual-na-pratica](./07-consistencia-eventual-na-pratica.md).

**Consistência eventual forte.** Acrescenta à eventual uma garantia de **segurança**: duas réplicas que receberam o mesmo conjunto de atualizações (em qualquer ordem) estão no mesmo estado, de forma determinística, sem arbitragem posterior e sem desfazer escritas aceitas. Obtém-se com tipos de dados cuja função de mesclagem é comutativa, associativa e idempotente. Ver [19-crdts](./19-crdts.md) e [17-coordenacao-minima-e-monotonicidade](./17-coordenacao-minima-e-monotonicidade.md).

### Hierarquia (A → B: A é estritamente mais forte; todo histórico legal de A é legal em B)

```
serializável estrito
   ├─→ linearizável  (objeto único)
   └─→ serializável  (transações, sem tempo real)
linearizável → sequencial → causal → PRAM → { leitura monotônica, escrita monotônica, ler as próprias escritas }
causal = PRAM + escritas seguem leituras
causal convergente → eventual forte → eventual
```

Linearizável e serializável **não são comparáveis** entre si: o primeiro tem tempo real e um objeto; o segundo tem transações e nenhum tempo real. Só a serializabilidade estrita implica os dois.

### Linearizabilidade versus serializabilidade

| Aspecto | Linearizabilidade | Serializabilidade |
|---|---|---|
| Origem | Computação concorrente e sistemas distribuídos | Bancos de dados |
| Unidade | Operação isolada sobre um objeto | Transação com várias operações sobre vários objetos |
| Garantia | A ordem total respeita o tempo real (recência) | Equivale a **alguma** execução serial de transações; qualquer ordem serial serve |
| Tempo real | Sim | Não: uma leitura posterior pode legalmente ver estado antigo, inclusive vazio |
| Composável | Sim (propriedade local) | Não |
| Letra no vocabulário | "C" do teorema CAP | "I" de ACID (isolamento) |
| Previne | Leitura velha após escrita concluída, dois líderes aceitos | Anomalias de entrelaçamento: atualização perdida, assimetria de escrita (write skew), fantasmas |
| Não previne | Invariantes entre objetos (não há transação) | Leitura velha em relação ao relógio; perda de "leia suas escritas" entre transações diferentes |

**Serializabilidade estrita** = serializável + a ordem serial respeita o tempo real. Equivale a um objeto linearizável cujo estado é o banco inteiro. Se T1 confirma antes de T2 começar, T2 vê T1. É o que a maioria das pessoas imagina quando diz "o banco é consistente". Em um único nó com bloqueio estrito, vem de graça; em um sistema replicado, exige coordenação por transação.

Custo relativo: leitura/escrita linearizável é alcançável com consenso por objeto; transação serializável multiobjeto exige ainda compromisso atômico, mais caro que consenso; leitura-modificação-escrita linearizável é mais difícil que leitura e escrita simples. A análise de Kung e Papadimitriou mostra que, **sem conhecimento da aplicação**, a serializabilidade é essencialmente ótima: se o sistema sabe o que "correto" significa para a aplicação, pode evitar parte desse custo (ver [17-coordenacao-minima-e-monotonicidade](./17-coordenacao-minima-e-monotonicidade.md)).

### Disponibilidade sob partição

Três classes (taxonomia de transações altamente disponíveis):

| Classe | Significado | Modelos |
|---|---|---|
| **Totalmente disponível** | Qualquer nó não falho responde a qualquer requisição, mesmo particionado, com qualquer réplica | eventual, eventual forte, leituras monotônicas, escritas monotônicas, escritas seguem leituras, leitura confirmada, leitura sem confirmação, visão atômica monotônica |
| **Disponível com afinidade (sticky)** | Disponível desde que cada cliente continue falando com a mesma réplica (ou conjunto coerente de réplicas) | ler as próprias escritas, PRAM, causal |
| **Indisponível** | Algum lado da partição precisa recusar ou bloquear | linearizável, sequencial, serializável, serializável estrito, isolamento por instantâneo, leitura repetível, qualquer limite de recência |

Por que ficam de fora: impedir **atualização perdida** e **assimetria de escrita** exige que duas transações concorrentes em lados opostos de uma partição não confirmem ambas, o que reduz a linearizabilidade de um registrador e cai no teorema CAP. Limites de recência ("no máximo N segundos de atraso") também: uma partição pode estourar qualquer limite. Ler as próprias escritas é indisponível sem afinidade: um cliente que troca de réplica pode cair em uma que ainda não recebeu a escrita.

Indisponível aqui significa: **em algum nó** a requisição não recebe resposta útil durante a partição. Um sistema linearizável continua útil para clientes que alcançam o lado majoritário; não cumpre "toda requisição em todo nó não falho responde". Ver [05-cap-e-pacelc](./05-cap-e-pacelc.md). Fora de partição, a troca é entre **latência** e consistência: coordenar custa pelo menos uma ida e volta; em múltiplas regiões isso é centenas de milissegundos.

Resultado de limite: a causal é o ponto mais forte alcançável com afinidade; sem afinidade total, sobram as três garantias de sessão que não dependem de afinidade (leituras monotônicas, escritas monotônicas, escritas seguem leituras) e perde-se a leitura das próprias escritas. Existe na literatura uma variante "causal em tempo real" como o modelo mais forte sempre disponível com convergência unidirecional, mas não a trate como padrão de mercado.

### Anomalias observáveis por modelo

| Anomalia (cliente observa) | Linearizável | Sequencial | Causal | Eventual |
|---|---|---|---|---|
| Ler valor anterior a uma escrita **já confirmada a outro cliente** (leitura velha entre clientes) | Impossível | **Possível** | Possível | Possível |
| Ver resposta antes da pergunta (violação de causalidade) | Impossível | Impossível | Impossível | Possível |
| Dois clientes discordam da ordem de duas escritas **concorrentes** | Impossível | Impossível | **Possível** | Possível |
| Não ler a própria escrita | Impossível | Impossível | Impossível (com afinidade) | Possível |
| Leitura retrocede no tempo (vê v2, depois v1) | Impossível | Impossível | Impossível | Possível |
| Duas réplicas permanentemente diferentes | Impossível | Impossível | Possível, se não convergente | Impossível (converge) |
| Escrita aceita desaparece depois (descartada na resolução) | Impossível | Impossível | Possível, se resolução "última escrita vence" | Possível |

Anomalias de transação (atualização perdida, assimetria de escrita, fantasma) não aparecem nesta tabela porque pertencem ao eixo de isolamento; um sistema linearizável por objeto ainda as produz se transações não forem serializáveis.

**Teste mental de recência.** Se o cliente A recebe a confirmação de escrita e avisa o cliente B por **outro canal** (mensagem, e-mail, tela), B espera ler o valor novo. Só a linearizabilidade (e a serializabilidade estrita) garante isso. Esse é o canal lateral que quebra sistemas "só sequenciais" ou "só causais".

### Onde a linearizabilidade é necessária de fato

Casos em que a correção depende da recência ou de uma ordem única visível a todos:

- **Eleição de líder e travas** (exclusão mútua): dois detentores simultâneos violam a invariante.
- **Unicidade** (nome de usuário, número de série, assento): duas escritas concorrentes na mesma chave precisam ser ordenadas, com uma rejeitada.
- **Restrições de saldo mínimo** com leitura-modificação-escrita sobre um único valor.
- **Coordenação por canal lateral** (acima).

A consistência de **propriedade única por chave** (unicidade, trava) é linearizabilidade de um objeto e é fatiável por chave: não exige ordem global. Tipicamente implementada por consenso por chave ([12-consenso-e-maquina-de-estados-replicada](./12-consenso-e-maquina-de-estados-replicada.md)).

### Replicação e linearizabilidade (o que costuma ou não bastar)

| Arquitetura de replicação | Linearizável? |
|---|---|
| Líder único, leitura e escrita no líder, com confirmação de que ainda é líder | Sim (potencialmente) |
| Líder único, leitura em seguidor assíncrono | Não (leitura velha) |
| Replicação por consenso com leitura passando pelo consenso (ou lease de líder com tempo limitado) | Sim |
| Multilíder (várias réplicas aceitam escrita) | Não: escritas concorrentes conflitam |
| Sem líder com quórum (R + W > N) | **Não garantido**: relógios, escritas parciais e quórum "frouxo" quebram; só com leitura-reparo/escrita síncrona e sem quórum frouxo chega perto, e mesmo assim não cobre leitura-modificação-escrita |
| Cache local sem invalidação coordenada | Não |

Ver [09-quoruns](./09-quoruns.md) e [banco-de-dados/17-replicacao-e-replicas-de-leitura](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md).

## Regras

1. **DEVE** tratar "consistência" como uma palavra ambígua e perguntar sempre: sobre que unidade (objeto, transação), com ou sem tempo real, com que disponibilidade sob partição. Porque: o mesmo termo designa invariantes de aplicação (ACID), recência (CAP) e convergência (eventual).
2. **DEVE** distinguir linearizabilidade (objeto único, tempo real) de serializabilidade (transação, sem tempo real) e exigir serializabilidade **estrita** quando a aplicação precisa dos dois. Porque: banco "serializável" pode devolver estado antigo após uma escrita já confirmada a outro cliente.
3. **DEVE** escolher, para cada operação, o modelo **mais fraco** que ainda preserva a invariante de negócio daquela operação, e registrar o motivo. Porque: cada degrau acima custa latência, disponibilidade sob partição e vazão.
4. **DEVE** decidir consistência **por operação ou por invariante**, não por sistema inteiro. Porque: leitura de catálogo e reserva de último item têm necessidades opostas no mesmo componente.
5. **DEVE** exigir linearizabilidade (ou consenso por chave) para exclusão mútua, eleição de líder e unicidade sob concorrência. Porque: com garantia mais fraca, dois escritores concorrentes são aceitos.
6. **DEVE** garantir afinidade de sessão (mesmo nó ou token de sessão carregado pelo cliente) se a aplicação depende de ler as próprias escritas ou de ordem causal em um sistema só disponível-com-afinidade. Porque: sem afinidade, o cliente que troca de réplica enxerga o passado.
7. **DEVE** ler a promessa de consistência de um componente como: modelo, unidade, **condições** (configuração de quórum, tipo de leitura, versão do protocolo) e **modo de falha** (o que acontece em partição, em troca de líder, em relógio errado). Porque: rótulos de marketing omitem exatamente isso.
8. **DEVE** exigir de qualquer componente que alegue linearizabilidade ou serializabilidade evidência de teste adversarial (injeção de partição, pausa de processo, falha de relógio, verificação de histórico), e não só documentação. Porque: implementações reais violam o que prometem sob falhas.
9. **DEVE** tratar leitura em réplica, cache ou índice secundário como potencialmente velha, salvo se a promessa disser o contrário. Porque: replicação assíncrona é o padrão.
10. **DEVERIA** compor garantias em vez de subir tudo para o máximo: sequência causal para o fluxo normal, linearizabilidade só na operação que cria a invariante (reserva, unicidade, trava). Porque: a coordenação fica restrita ao ponto estreito.
11. **DEVERIA** modelar as invariantes em duas classes: **confluentes** (preservadas sem coordenação: contadores monotônicos, conjuntos que só crescem, integridade referencial com apagamento tardio) e **não confluentes** (limites, unicidade, saldo mínimo). Só as segundas pedem modelo forte. Porque: reduz a área que depende de coordenação. Ver [17-coordenacao-minima-e-monotonicidade](./17-coordenacao-minima-e-monotonicidade.md).
12. **DEVERIA** documentar, para cada componente de armazenamento, uma tabela "operação → modelo efetivo → anomalias aceitas → compensação". Porque: é o artefato que permite revisar o desenho e testar o comportamento.
13. **DEVERIA** definir um limite de **obsolescência aceitável em tempo** (ex.: "estado exibido pode estar até 5 s atrás") como requisito mensurável quando o produto tolera leitura velha, e monitorar o atraso real de replicação contra ele. Porque: "eventual" sem limite não é requisito testável. (Um limite de recência rígido é inatingível em partição; vale como meta operacional, não garantia.)
14. **EVITAR** usar "CP" ou "AP" como classificação de produto. Porque: o teorema usa definições estreitas; a maioria dos sistemas reais não cabe nelas e tem comportamento diferente por operação.
15. **EVITAR** presumir que quórum de leitura e escrita sobreposto (R + W > N) entrega linearizabilidade. Porque: escrita parcial falhada, quórum frouxo, relógios e ausência de ordem de escritas concorrentes permitem leitura velha.
16. **EVITAR** usar relógio de parede para ordenar escritas e chamar o resultado de consistente. Porque: desvio de relógio descarta escritas legítimas; ver [02-relogios-fisicos-e-incerteza-de-tempo](./02-relogios-fisicos-e-incerteza-de-tempo.md).
17. **EVITAR** escolher o modelo mais forte "por segurança". Porque: custo oculto em latência, em partição e em escala; e a aplicação passa a falhar fechado em incidente de rede.
18. **EVITAR** chamar de "consistência forte" qualquer garantia não nomeada. Porque: sem nome não há como verificar nem testar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A invariante exige unicidade, trava ou escolha de um único vencedor | Linearizabilidade por chave (consenso por chave ou líder único com confirmação de liderança) | Garantia mais fraca basta |
| Uma transação envolve várias chaves e a invariante cruza chaves, e não há como reformular | Serializabilidade; estrita se houver canal lateral ou leitura que deva ver escrita recente | Reformule a invariante para ser confluente ou use reserva ([16-reserva-reconciliacao-e-invariantes-entre-servicos](./16-reserva-reconciliacao-e-invariantes-entre-servicos.md)) |
| A aplicação só precisa que "resposta não apareça antes da pergunta", feed, comentários, notificações | Causal (com afinidade ou token de causalidade) | Eventual com ordenação por versão no cliente |
| O usuário precisa ver o que acabou de escrever, mas nada mais | Ler as próprias escritas por afinidade ou token de sessão | Eventual simples |
| Dados que só acumulam (contadores, conjuntos, ledger de eventos) e tolerância a atraso | Eventual forte com tipo de dado que mescla sem conflito ([19-crdts](./19-crdts.md)) | Escolha explícita de política de conflito ([10-conflitos-em-replicacao-multi-lider-e-sem-lider](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md)) |
| Multi-região e a escrita precisa continuar nos dois lados da partição | Causal ou eventual forte; conflito resolvido por tipo de dado ou política | Aceitar indisponibilidade em um lado e usar linearizabilidade |
| Leitura precisa estar "atualizada em até N segundos" e há partição possível | Alvo operacional com monitoramento; degradar visivelmente quando estourar | Linearizável com recusa em partição |
| Componente declara "forte" ou "consistente" | Perguntar modelo, unidade, condições e modo de falha; exigir teste adversarial | Tratar como eventual para fins de projeto |
| Sistema único (um nó, um banco local) com transações | Serializável estrito costuma ser alcançável sem custo de rede | Revisar quando houver réplica de leitura |

> Nota (posição minoritária): parte da literatura define a consistência causal como "sempre disponível" sem afinidade, adotando variantes como causal em tempo real; a posição dominante, adotada aqui, é a de que a causal comum exige afinidade de cliente (sticky) para incluir ler as próprias escritas. Outra divergência: alguns textos usam "consistência forte" para linearizabilidade, outros para serializabilidade ou para qualquer garantia acima da eventual; aqui, sempre nomear o modelo.

> Nota (terminologia): "consistência eventual forte" e "consistência eventual" nem sempre aparecem nas taxonomias de armazenamento não transacional; são modelos de convergência, ortogonais à ordenação, e podem ser combinados com causal (causal convergente).

## Checklist

**Ao planejar**

- [ ] Listei as invariantes de negócio (unicidade, limites, ordem, recência) e classifiquei cada uma como confluente ou não confluente.
- [ ] Para cada operação, escolhi o modelo mais fraco que a satisfaz e escrevi o motivo.
- [ ] Defini o que acontece sob partição para cada operação (recusar, atrasar, aceitar e reconciliar).
- [ ] Defini onde há canal lateral (confirmação a um cliente que informa outro) e, portanto, necessidade de recência.
- [ ] Defini o escopo de cada garantia: por chave, por partição ou global.
- [ ] Decidi como a afinidade de sessão será obtida (roteamento, token) quando usar garantias disponíveis-com-afinidade.
- [ ] Defini o limite de obsolescência aceitável em tempo e como será medido.
- [ ] Registrei a tabela operação → modelo → anomalias aceitas → compensação.

**Ao revisar**

- [ ] A documentação do componente afirma modelo, unidade, condições e modo de falha, e não só "forte" ou "consistente".
- [ ] Existe evidência de teste com partição, pausa de processo e relógio errado para qualquer garantia forte alegada.
- [ ] Nenhuma leitura em réplica, cache ou índice secundário é usada como base para decisão que exige recência.
- [ ] Nenhuma unicidade ou trava depende de garantia mais fraca que linearizabilidade por chave.
- [ ] Nenhum "último a escrever vence" por relógio de parede aplicado a dado que não pode perder escrita.
- [ ] "Serializável" não foi confundido com "linearizável" ou "atual".
- [ ] Os testes cobrem leitura velha, retrocesso de leitura, e violação de causalidade nos pontos em que a invariante depende deles.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Documento de projeto diz "banco consistente" sem nomear o modelo | Substituir por modelo, unidade, condições e anomalias aceitas |
| Time diz "nosso banco é serializável, logo lê o dado mais recente" | Esclarecer: serializável não tem tempo real; exigir serializabilidade estrita ou leitura no líder |
| Usuário confirma pagamento e outra tela mostra "pendente" | Ler no líder após escrita, token de sessão, ou reduzir a promessa de tela ("processando") |
| Duas contas com o mesmo identificador único | Checar unicidade por linearizabilidade de chave; índice único em réplica assíncrona não basta |
| Dois processos acreditam ser líder ou detentor de trava | Usar consenso ou lease com token de cerca (fencing) validado pelo recurso protegido |
| Leitura por quórum "R + W > N" tratada como linearizável | Verificar escritas parciais, quórum frouxo e relógios; só prometer o que o protocolo prova |
| Mensagem aparece antes da pergunta que responde | Propagar dependências causais (identificador da mensagem pai) e só tornar visível após a dependência |
| Leitura recua entre duas chamadas seguidas do mesmo usuário | Afinidade de sessão ou versão mínima carregada pelo cliente |
| Tudo em linearizabilidade "por segurança" e latência alta em múltiplas regiões | Restringir a linearizabilidade à operação que cria a invariante; o resto em causal/eventual |
| Rótulo "CP" ou "AP" usado para justificar a escolha | Reescrever como comportamento por operação em partição e sem partição |
| Teste de consistência só no caminho feliz | Testes com injeção de falha e verificação de histórico contra o modelo prometido |
| Saldo calculado com leitura-modificação-escrita em réplica eventual | Escrita por operação comutativa (créditos e débitos como eventos) mais verificação do limite em ponto linearizável |

## Exemplo agnóstico

Requisito: loja com estoque limitado, carrinho e feed de atividade. Mapeamento operação → modelo efetivo:

```
operação                      invariante                        modelo mínimo            mecanismo
-----------------------------------------------------------------------------------------------------
reservar_ultima_unidade(sku)  nunca vender além do estoque      linearizável por chave   registro do SKU em
                                                                (não confluente)         grupo de consenso
adicionar_ao_carrinho         sem perda de item do usuário      ler as próprias escritas  afinidade de sessão;
                                                                + causal                 carrinho = conjunto que só
                                                                                         acumula (mescla sem conflito)
exibir_catalogo               tolera atraso de ≤ 30 s           eventual                 réplicas de leitura, cache
comentario_em_resposta        resposta nunca antes da pergunta  causal                   cada comentário carrega
                                                                                         id_pai; só visível após o pai
confirmar_pedido (N chaves)   atomicidade e isolamento          serializável             uma transação em um só
                                                                                         grupo; senão, saga
                                                                                         (ver 15-saga)
```

Pseudocódigo de leitura causal com token de sessão (cliente carrega a versão mais alta vista):

```
// cliente
sessao.versao_vista = 0

function ler(chave):
    resposta = replica.ler(chave, versao_minima = sessao.versao_vista)
    // a réplica só responde quando seu estado >= versao_minima; senão, espera ou redireciona
    sessao.versao_vista = max(sessao.versao_vista, resposta.versao)
    return resposta.valor

function escrever(chave, valor):
    ack = replica.escrever(chave, valor, depende_de = sessao.versao_vista)
    sessao.versao_vista = max(sessao.versao_vista, ack.versao)
```

Efeito: garante ler as próprias escritas, leituras monotônicas e escritas seguem leituras (causal), sem coordenação global, mas **não** garante recência entre clientes diferentes: o cliente B pode ler estoque antigo após A reservar. Por isso `reservar_ultima_unidade` não usa esse caminho.

Teste de histórico para verificar uma alegação de linearizabilidade (esboço):

```
histórico = []                     // entradas: (cliente, tipo, chave, valor, t_inicio, t_fim)
repetir N vezes, em paralelo, com injeção de partição e pausa de nó:
    registrar cada operação com t_inicio e t_fim medidos no cliente
    sem resposta (tempo esgotado): t_fim = infinito; o efeito pode ocorrer a qualquer momento ou nunca
ok = existe_ordem_total(histórico, com ou sem cada operação sem resposta) tal que
        - cada leitura devolve a última escrita anterior na ordem
        - se A.t_fim < B.t_inicio então A precede B na ordem
se não ok: o componente não é linearizável nas condições testadas
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulo 9 (Consistency and Consensus: linearizabilidade, custo da linearizabilidade, garantias de ordem, causalidade versus linearizabilidade) (não aberto: citado por conhecimento consolidado; a página da editora recusou acesso e a prévia do Google Books exigiu verificação). Confirmado por fontes abertas: http://www.bailis.org/blog/linearizability-versus-serializability/ e https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html — embasa: linearizabilidade como garantia de recência, ordem causal como parcial, relação com consenso e transmissão com ordem total.

**Artigos/papers**

- Maurice Herlihy, Jeannette Wing, *Linearizability: A Correctness Condition for Concurrent Objects* — https://cs.brown.edu/~mph/HerlihyW90/p463-herlihy.pdf — embasa: definição de linearizabilidade, localidade (composabilidade) e propriedade não bloqueante.
- Peter Bailis, Aaron Davidson, Alan Fekete, Ali Ghodsi, Joseph Hellerstein, Ion Stoica, *Highly Available Transactions: Virtues and Limitations* — https://arxiv.org/pdf/1302.0309 (resumo em https://arxiv.org/abs/1302.0309) — embasa: taxonomia totalmente disponível, disponível com afinidade e indisponível; impossibilidade de impedir atualização perdida, assimetria de escrita e garantir recência; causal e PRAM como sticky.
- Martin Kleppmann, *A Critique of the CAP Theorem* — https://arxiv.org/pdf/1509.05393 — embasa: linearizabilidade é garantia de recência e 1SR não; CAP não distingue linearizável de eventual sem a noção de terminação; custo de latência.

**Blogs**

- Peter Bailis, *Linearizability versus Serializability* — http://www.bailis.org/blog/linearizability-versus-serializability/ — embasa: diferenças unidade, tempo real, composabilidade; serializabilidade estrita; custos relativos de coordenação; otimalidade da serializabilidade sem conhecimento da aplicação.
- Martin Kleppmann, *Please stop calling databases CP or AP* — https://martin.kleppmann.com/2015/05/11/please-stop-calling-databases-cp-or-ap.html — embasa: rótulos CP/AP enganosos, definição de disponibilidade do teorema, comportamento por operação e por configuração, latência fora do teorema.

**Sites/guias de referência**

- Jepsen, *Consistency Models* — https://jepsen.io/consistency — embasa: modelo como conjunto de históricos legais.
- Jepsen, *Consistency Models*, seção sobre quedas — https://jepsen.io/consistency/models — embasa: operação que nunca completa é concorrente com todas as posteriores e pode ou não ter efeito.
- Jepsen, *Linearizable* — https://jepsen.io/consistency/models/linearizable — embasa: definição, restrição de tempo real, escopo de objeto único, indisponível sob partição.
- Jepsen, *Strict Serializable* — https://jepsen.io/consistency/models/strict-serializable — embasa: serializabilidade estrita implica serializável e linearizável; indisponível.
- Jepsen, *Serializable* — https://jepsen.io/consistency/models/serializable — embasa: ausência de tempo real e anomalias permitidas (leitura velha, perda de escritas próprias entre transações).
- Jepsen, *Sequential* — https://jepsen.io/consistency/models/sequential — embasa: ordem total sem tempo real; diferença para linearizável.
- Jepsen, *Causal* — https://jepsen.io/consistency/models/causal — embasa: ordem causal, concorrentes em ordens distintas, sticky available.
- Jepsen, *Read Your Writes* — https://jepsen.io/consistency/models/read-your-writes — embasa: definição e classe sticky available.
