---
assunto: sistemas-distribuidos-e-consistencia
topico: quoruns
resumo: Quóruns de leitura e escrita, condição de interseção, o que ela garante e não garante, quóruns frouxos e parciais, ajuste de tamanhos, latência de cauda e número de participantes.
quando_ler: ao escolher quantas réplicas devem confirmar uma escrita ou responder uma leitura, ao ajustar consistência por requisição, ao distribuir réplicas entre zonas ou regiões, ou ao decidir o número de participantes de um grupo.
relacionados: [sistemas-distribuidos-e-consistencia/05-cap-e-pacelc, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/07-consistencia-eventual-na-pratica, sistemas-distribuidos-e-consistencia/08-garantias-de-sessao, sistemas-distribuidos-e-consistencia/10-conflitos-em-replicacao-multi-lider-e-sem-lider, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/21-consistencia-de-dados-entre-regioes, banco-de-dados/INDICE]
---
# Quóruns

## Conceitos

**Quórum** é o subconjunto de réplicas cuja participação basta para considerar uma operação concluída. Em vez de exigir todas as réplicas (indisponível se uma cair) ou apenas uma (sem garantia de recência), a técnica exige um número intermediário escolhido para que quóruns relevantes se sobreponham.

**Parâmetros.** N = número de réplicas de um item. W = réplicas que devem confirmar uma escrita para ela ser reportada como bem-sucedida. R = réplicas que devem responder uma leitura. Cada réplica guarda a versão que recebeu, com um carimbo de versão (contador, relógio lógico ou físico).

**Condição de interseção.** Se R + W > N, todo conjunto de leitura compartilha ao menos uma réplica com todo conjunto de escrita bem-sucedida. A leitura que recebe respostas de R réplicas contém ao menos uma que viu a última escrita confirmada; o leitor escolhe a resposta de maior versão. Generalização: quaisquer dois quóruns que precisem se ver devem se interseccionar. Quóruns de escrita entre si também precisam se interseccionar (W > N/2) quando duas escritas concorrentes precisam ser ordenadas ou uma delas detectada pela outra.

**Quórum de maioria.** R = W = ⌊N/2⌋ + 1. Tolera ⌊(N−1)/2⌋ falhas para leitura e escrita. É a base de protocolos de consenso (ver [consenso e máquina de estados replicada](./12-consenso-e-maquina-de-estados-replicada.md)).

**Quórum ponderado.** Cada réplica tem um número de votos; o quórum é um peso total mínimo, não uma contagem. Condição: votos de leitura + votos de escrita > total de votos. Permite que réplicas rápidas ou confiáveis valham mais, que réplicas lentas (cópias de leitura) valham zero ou pouco, e que o sistema favoreça leituras (R pequeno, W grande) ou escritas.

**Quórum flexível.** Dentro de um protocolo com fases (por exemplo, eleição de líder e replicação), a interseção só precisa existir entre quóruns de fases diferentes, não dentro da mesma fase. Isso permite quórum de replicação pequeno e quórum de eleição grande (soma > N), trocando latência em regime normal por custo na troca de líder.

**Quórum parcial (não estrito).** R + W ≤ N. Existem pares leitura/escrita sem réplica em comum. A leitura pode devolver valor velho. Em troca, menos réplicas precisam responder, e a latência cai.

**Quórum frouxo (sloppy).** Quando réplicas "da casa" do item estão inacessíveis, a operação usa as primeiras N réplicas saudáveis da lista de preferência, mesmo fora do conjunto original. A réplica substituta guarda a escrita com uma dica (hint) do destino pretendido e a entrega quando ele volta (entrega por dica, hinted handoff). Preserva disponibilidade e durabilidade de escrita, mas destrói a interseção: as W réplicas que confirmaram podem não pertencer ao conjunto que a leitura consultará.

**Consistência ajustável por requisição.** R e W (ou níveis nomeados equivalentes: um, maioria, todos, maioria local) escolhidos por operação, não por sistema. Cada operação escolhe seu ponto entre latência, disponibilidade e recência.

**O que a interseção garante.** Que, na ausência de falhas além das toleradas e com carimbos de versão corretos, a leitura enxerga ao menos a última escrita já confirmada ao cliente quando a leitura inicia depois da confirmação.

**O que a interseção não garante (anomalias possíveis mesmo com R + W > N).**

1. *Linearizabilidade.* Escrita parcial: uma escrita que alcançou menos de W réplicas e falhou para o cliente fica visível a leituras que por acaso a incluam, e some para outras. Leitor A vê o valor novo; leitor B, depois, consulta outras réplicas e vê o velho. Viola a ordem em tempo real. A escrita "falha" pode ainda ser aplicada depois por reparo.
2. *Leituras monotônicas.* Sem reparo na leitura ou escrita-de-volta, leituras sucessivas podem retroceder (caso acima).
3. *Escritas concorrentes.* Dois escritores com quóruns de escrita que se interseccionam não são ordenados por isso; a ordem depende do carimbo. Com relógio físico e política "a última escrita vence", relógios dessincronizados ou colisão de carimbos descartam escritas confirmadas em silêncio. Resolução em [conflitos em replicação](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md).
4. *Atualização condicional (ler, modificar, escrever).* Dois clientes leem o mesmo valor e gravam ambos; a interseção não impede a perda de uma atualização. Exige comparação-e-troca por consenso.
5. *Mudança de membros.* Réplicas que entram ou saem quebram a interseção se leitor e escritor usarem visões diferentes do conjunto.
6. *Quórum frouxo ou escrita que falha parcialmente* (itens acima e abaixo): sem interseção efetiva.
7. *Escrita concorrente com leitura.* A leitura que ocorre durante a propagação pode ver o valor novo em uma réplica e o antigo em outras; se o leitor devolve o mais novo sem reescrevê-lo, leituras seguintes por outro quórum podem retroceder.

Linearizabilidade com réplicas exige, além da interseção, que a leitura escreva de volta o valor mais novo a um quórum antes de responder (ou que a escrita tenha duas fases), e que as escritas sejam ordenadas por um protocolo que impeça perda (consenso ou registro atômico). Interseção é condição necessária, não suficiente.

**Registro atômico por quóruns.** O protocolo clássico de memória compartilhada robusta em passagem de mensagens obtém um registro linearizável (por chave) com quóruns de maioria em duas fases: escrita (1: descobre a maior versão por quórum de leitura; 2: grava versão maior em quórum) e leitura (1: lê de quórum; 2: escreve de volta o valor mais novo a quórum antes de retornar). Tolera falha de minoria, assume reposição de mensagens e réplicas que não perdem estado. É a ponte entre quóruns e linearizabilidade; não resolve transações multi-item nem operações condicionais.

**Staleness probabilística.** Com quórum parcial, a chance de leitura velha é calculável. Para réplicas e quóruns escolhidos ao acaso, a probabilidade de a leitura perder a última escrita é C(N−W, R) / C(N, R), considerando só a escrita já concluída em todas as réplicas dos quóruns. Na prática a propagação para as réplicas restantes continua em segundo plano, então a probabilidade cai com o tempo desde a escrita. Medições em produção mostram que a janela de inconsistência costuma ser curta (da ordem de dezenas a centenas de milissegundos em ambientes com discos rápidos) e que quóruns parciais reduzem muito a latência de cauda, mas a janela depende da distribuição de latência de escrita, de confirmação, de leitura e de resposta, e da cauda de rede e disco.

## Regras

1. **DEVE** escolher R + W > N quando a leitura precisa ver a última escrita confirmada, e documentar que isso não implica linearizabilidade. Porque: interseção só garante que a versão mais nova está no conjunto consultado, não a ordem em tempo real nem a atomicidade de operações.
2. **DEVE** calcular a tolerância a falhas por tipo de operação: leitura tolera N − R réplicas indisponíveis; escrita tolera N − W. Porque: R + W > N amarra os dois, e aumentar um tolerância diminui a do outro.
3. **DEVE** usar W > N/2 quando escritas concorrentes na mesma chave precisam se detectar ou ordenar. Porque: sem interseção entre quóruns de escrita, duas escritas podem ser aceitas por conjuntos disjuntos sem que nenhuma saiba da outra.
4. **DEVE** versionar cada escrita com carimbo que não dependa de relógio físico sincronizado para correção (contador por réplica, vetor de versões, relógio lógico híbrido) quando houver escritores concorrentes. Porque: carimbo por relógio físico faz uma escrita confirmada ser descartada quando outra tem carimbo maior por desvio de relógio ou colisão.
5. **DEVE** tratar escrita que falhou ou expirou com resultado desconhecido, não como não ocorrida. Porque: ela pode ter chegado a réplicas e ser tornada visível depois por reparo, o que quebra a suposição "falhou = nada aconteceu".
6. **DEVE** limitar quóruns frouxos a dados que toleram leitura velha e tenham mecanismo de convergência (reparo, entrega por dica, anti-entropia) e monitorar o volume de dicas pendentes. Porque: quóruns frouxos trocam interseção por disponibilidade de escrita; dicas perdidas antes da entrega reduzem a durabilidade.
7. **DEVE** usar quórum de leitura que reescreve o valor mais novo (reparo na leitura ou escrita-de-volta) quando leituras monotônicas importam e o sistema é por quórum. Porque: sem isso, duas leituras seguidas por quóruns diferentes podem retroceder.
8. **DEVE** usar protocolo de consenso, não quórum simples, para atualização condicional, unicidade, eleição e qualquer invariante que dependa de ordem total. Porque: interseção de quóruns não serializa decisões concorrentes.
9. **DEVERIA** escolher número ímpar de participantes para quórum de maioria (3, 5, 7). Porque: com N par, a maioria é N/2 + 1, tolera o mesmo número de falhas que N − 1 e aumenta o custo e a latência do quórum.
10. **DEVERIA** definir R e W por operação a partir da carga: leitura frequente favorece R pequeno e W grande; escrita frequente favorece W pequeno e R grande. Porque: a soma é fixa (> N); o par escolhido desloca o custo para o lado menos frequente.
11. **DEVERIA** pedir quóruns de latência cruzada entre zonas em vez de regiões quando a meta é perda de zona, e dimensionar N para que a perda de uma zona mais uma réplica ainda deixe quórum. Porque: falhas são correlacionadas por domínio de falha, e quórum que depende de uma região sofre latência de ida e volta intercontinental em todas as operações.
12. **DEVERIA** medir latência de cauda por operação com o tamanho de quórum escolhido, e considerar pedir resposta a mais réplicas que o necessário e usar as R primeiras (requisição especulativa ou coberta). Porque: a operação é tão lenta quanto a k-ésima réplica mais rápida, e a cauda dessa estatística cai quando k é menor que o número de réplicas consultadas.
13. **EVITAR** R = W = 1 em sistemas com N > 1 quando a leitura de valor velho é inaceitável. Porque: não há interseção, a leitura pode ir a uma réplica que não recebeu a escrita.
14. **EVITAR** quóruns de leitura e escrita parciais "por padrão" sem medir a janela de inconsistência. Porque: o ganho de latência é real, mas a probabilidade de leitura velha depende da propagação e não é zero.
15. **EVITAR** partição simétrica sem desempate (dois grupos de tamanho igual, ou número par de participantes divididos pela metade). Porque: nenhum lado tem maioria, e o sistema para ou os dois lados continuam.
16. **EVITAR** alterar o conjunto de réplicas sem protocolo de reconfiguração (quóruns antigo e novo devem se interseccionar durante a transição). Porque: leitor e escritor com visões distintas deixam de se interseccionar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Leitura precisa ver a última escrita confirmada | R + W > N; reparo na leitura se leituras sucessivas não podem retroceder | Quórum parcial (R + W ≤ N) com janela medida |
| Leituras muito mais frequentes que escritas | R pequeno, W grande (ex.: N = 5, R = 1–2, W = 4–5), aceitando que a escrita tolera menos falhas | Escritas frequentes: W pequeno, R grande |
| Cargas equilibradas e meta de máxima tolerância | Maioria: R = W = ⌊N/2⌋ + 1 | Quóruns ponderados ou flexíveis |
| Precisa de linearizabilidade por item | Registro atômico por quóruns (leitura com escrita-de-volta, escrita em duas fases) ou consenso | Consistência de sessão ou eventual (ver [garantias de sessão](./08-garantias-de-sessao.md)) |
| Precisa de unicidade, atualização condicional ou eleição | Consenso ([12](./12-consenso-e-maquina-de-estados-replicada.md)) | Nunca resolver só com R + W > N |
| Escritas devem ser aceitas mesmo com réplicas da casa fora e leitura velha é tolerável | Quórum frouxo com entrega por dica e reparo | Quórum estrito: a escrita falha e o cliente tenta de novo |
| Escritas concorrentes na mesma chave e aceitas por réplicas diferentes | Vetor de versões ou tipo convergente; ver [conflitos](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md) | Escritor único (líder) por chave |
| Réplicas com desempenho ou confiabilidade muito diferentes | Votos ponderados; réplicas fracas com peso zero (só leitura, cache) | Votos iguais |
| Tolerar perda de uma zona | N em ao menos 3 zonas, tamanho de quórum que sobrevive à perda de uma zona inteira; para N = 9, 3 por zona tolera uma zona mais uma réplica | Duas zonas: nenhuma tolera perda de uma sem desempate externo |
| Tolerar perda de região com latência aceitável | Quórum de maioria com participantes em 3 ou mais regiões, ou quórum flexível de replicação local mais eleição global | Replicação assíncrona entre regiões ([21](./21-consistencia-de-dados-entre-regioes.md)) |
| Número par de réplicas por restrição | Participante testemunha (voto sem dados) para formar N ímpar | Aceitar N par sabendo que tolera o mesmo que N − 1 |
| Cauda de latência dominada pela réplica mais lenta | Enviar a mais réplicas que R/W e usar as primeiras respostas; usar quórum menor onde a recência permite | Aceitar a cauda e documentar |

> Nota (posição minoritária): parte da literatura de sistemas avalia que R + W > N "dá consistência forte" em sistemas sem líder. A posição dominante em análise de correção (testes de falhas e provas) é que isso só vale sob as condições acima e não equivale a linearizabilidade; adote essa posição. Outra nota minoritária: a análise de disponibilidade por falhas independentes sugere que clusters maiores sempre são mais disponíveis; para taxas de falha por nó acima de 50%, ou com falhas correlacionadas, isso deixa de valer, e o desenho deve partir dos domínios de falha, não da fórmula.

## Checklist

**Ao planejar**

- [ ] Definir N por domínio de falha (zonas, regiões), não só por custo.
- [ ] Definir, por operação, a garantia necessária: última escrita confirmada, leituras monotônicas, linearizabilidade, só convergência.
- [ ] Calcular tolerância de leitura (N − R) e de escrita (N − W) e comparar com a meta de disponibilidade.
- [ ] Escolher R e W pela razão leitura/escrita da carga e pela latência de cauda medida.
- [ ] Decidir se quórum frouxo é aceitável por dado; se sim, definir como a entrega por dica e o reparo convergem e o que acontece com dicas expiradas.
- [ ] Definir o carimbo de versão e a política para escritas concorrentes; verificar que não depende de relógio físico sincronizado.
- [ ] Definir como o cliente trata escrita com resultado desconhecido (nova tentativa idempotente, reconciliação).
- [ ] Definir o que é feito para operações condicionais e unicidade (consenso, escritor único).
- [ ] Definir protocolo de reconfiguração do conjunto de réplicas.
- [ ] Usar N ímpar ou testemunha; prever o que ocorre numa partição simétrica.

**Ao revisar**

- [ ] Alguém afirmou "R + W > N, então é fortemente consistente"? Pedir a lista de anomalias remanescentes.
- [ ] Algum fluxo lê e depois escreve condicionalmente sem comparar e trocar?
- [ ] O carimbo de escrita usa relógio de parede de cada servidor?
- [ ] A escrita "falha" é tratada como não ocorrida?
- [ ] Há dicas pendentes monitoradas, com limite de idade e alarme?
- [ ] Os quóruns cruzam região em todo caminho quente?
- [ ] O número de participantes é par sem desempate?
- [ ] A mudança de membros é feita com quóruns que se interseccionam?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uso de R + W > N como prova de linearizabilidade | Documentar anomalias; adotar registro atômico (leitura com escrita-de-volta) ou consenso |
| Escritas confirmadas desaparecem sob carga de escritas concorrentes na mesma chave | Trocar carimbo por relógio físico por versões causais ou escritor único; ver [10](./10-conflitos-em-replicacao-multi-lider-e-sem-lider.md) |
| Contador ou saldo atualizado por ler e gravar com quórum | Operação condicional por consenso ou tipo convergente ([19](./19-crdts.md)) |
| Leitura retrocede depois de erro de escrita do cliente | Reparo na leitura; tratar erro como resultado desconhecido; sessão sticky ou garantias de sessão ([08](./08-garantias-de-sessao.md)) |
| Operador ajusta W = 1 "temporariamente" e fica | Registrar a mudança como alteração de garantia e medir leituras velhas |
| Quórum frouxo em dado que exige leitura recente | Quórum estrito para esse dado; separar por classe de dado |
| Dicas acumuladas por dias, nós perdidos antes da entrega | Limite de idade, alarme, reparo em segundo plano (anti-entropia) |
| N = 4 ou N = 6 para "mais tolerância" | Passar a 5 ou 7, ou incluir testemunha |
| Dois datacenters com votos iguais e partição entre eles | Terceiro local (testemunha) ou maioria ponderada |
| Todas as réplicas do quórum de escrita na mesma zona | Espalhar entre zonas e calcular o quórum para perda de zona |
| Latência p99 alta com quórum de maioria entre regiões | Quórum flexível, replicação local mais eleição global, ou replicação assíncrona entre regiões |
| Adicionar réplica trocando a lista em um só passo | Reconfiguração em duas fases com interseção entre visão antiga e nova |
| Cálculo de disponibilidade assume falhas independentes com alta taxa por nó | Modelar domínios de falha correlacionados; testar com injeção de falhas |

## Exemplo agnóstico

Pseudocódigo de leitura e escrita por quóruns com reparo na leitura. Parâmetros por operação; N fixo por item.

```
função escrever(chave, valor, W):
    v = ler_versão_máxima(chave, quórum = R_escrita)   # descobre a maior versão
    nova = (v.contador + 1, id_do_escritor)           # sem relógio físico
    enviar_a_todas(réplicas(chave), (chave, valor, nova))
    aguardar confirmações de W réplicas (com prazo)
    se W confirmações antes do prazo: retornar OK
    senão: retornar DESCONHECIDO   # pode ter sido aplicada em algumas réplicas

função ler(chave, R):
    enviar_a_todas(réplicas(chave), pedir(chave))      # consulta a todas, usa as R primeiras
    respostas = aguardar R respostas
    melhor = máximo por versão de respostas
    se alguma resposta tem versão menor que melhor:
        escrever_de_volta(réplicas com versão menor, melhor)  # reparo na leitura
    se exige leituras monotônicas ou linearizáveis:
        aguardar escrita-de-volta confirmada por quórum antes de responder
    retornar melhor.valor
```

Escolha de parâmetros, N = 5:

| Perfil | R | W | Tolera (leitura / escrita) | Observação |
|---|---|---|---|---|
| Equilibrado, maioria | 3 | 3 | 2 / 2 | interseção; base para consenso |
| Muita leitura | 2 | 4 | 3 / 1 | escrita sensível a falhas |
| Muita escrita | 4 | 2 | 1 / 3 | escritas concorrentes não se interseccionam (W ≤ N/2); exige versões causais |
| Parcial, baixa latência | 2 | 2 | 3 / 3 | R + W ≤ N: pode devolver valor velho; medir a janela |

Com N = 4, maioria = 3 e tolera 1 falha, como N = 3.

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 5 (Replication: quóruns para leitura e escrita, quóruns frouxos e entrega por dica, limitações da consistência por quórum) — https://dataintensive.net/ (página oficial do livro aberta; o texto do capítulo não foi aberto: citado por conhecimento consolidado) — embasa: R + W > N, quórum frouxo e lista de casos em que R + W > N não dá a garantia (escrita parcial, escritas concorrentes, escrita concorrente com leitura, falha após sucesso parcial); confirmado por Dynamo, PBS e Jepsen abaixo.

**Artigos/papers**

- DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store* — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — embasa: N, R, W; configuração comum (3,2,2); quórum frouxo com lista de preferência e entrega por dica; W alto reduz a janela de durabilidade mas aumenta rejeições; metas de latência no percentil 99,9.
- Bailis et al., *Probabilistically Bounded Staleness for Practical Partial Quorums* — http://vldb.org/pvldb/vol5/p776_peterbailis_vldb2012.pdf — embasa: quóruns parciais (R + W ≤ N), fórmula de probabilidade de leitura velha, janela de inconsistência, troca entre latência e consistência medida em produção.
- Howard, Malkhi, Spiegelman, *Flexible Paxos: Quorum Intersection Revisited* — https://arxiv.org/abs/1608.06696 — embasa: interseção necessária apenas entre quóruns de fases diferentes; quórum de replicação menor, mais disponibilidade com N par (resumo aberto).
- Gifford, *Weighted Voting for Replicated Data*; Attiya, Bar-Noy, Dolev, *Sharing Memory Robustly in Message-Passing Systems* — não abertos; citados por conhecimento consolidado: votos ponderados com leitura + escrita > total, e registro atômico por quóruns com leitura em duas fases.

**Blogs**

- Marc Brooker, *Quorum Availability* — https://brooker.co.za/blog/2021/01/06/quorum-availability.html — embasa: disponibilidade de quórum de maioria depende da taxa de falha por nó, falhas correlacionadas invalidam o modelo independente, n = 9 em 3 zonas sobrevive à perda de uma zona mais uma réplica.
- Kyle Kingsbury (Jepsen), *Call Me Maybe: Cassandra* — https://aphyr.com/posts/294-call-me-maybe-cassandra — embasa: quórum com R + W > N perdeu escritas confirmadas sob "a última escrita vence"; leituras repetíveis não são garantidas; colisão de carimbos de relógio.

**Sites/guias de referência**

- Jepsen, *Linearizable* — https://jepsen.io/consistency/models/linearizable — embasa: definição de linearizabilidade (ordem respeita tempo real) e que ela não pode ser totalmente disponível sob partição.
