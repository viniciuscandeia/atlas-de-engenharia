---
categoria: casos-reais
slug: twitter-snowflake-ids
titulo: "Como o Twitter gera IDs únicos e ordenáveis com o Snowflake"
empresa: "Twitter"
ano: 2010
dificuldade: pleno
frequencia: alta
atlas: [tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores, tempo-dinheiro-e-identificadores/11-identificadores-sequenciais, tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo, tempo-dinheiro-e-identificadores/05-relogio-como-dependencia, sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo, banco-de-dados/18-sharding]
---

# Como o Twitter gera IDs únicos e ordenáveis com o Snowflake

## Contexto e escala

O Twitter, rede de mensagens curtas, publicou em 2010 o Snowflake, um serviço de rede para gerar números de identificação únicos em alta escala. A motivação, no README do projeto, é que a empresa estava migrando do MySQL para o Cassandra (banco NoSQL distribuído) e precisava de uma nova forma de gerar IDs. O repositório descreve o serviço como um servidor Thrift (RPC) escrito em Scala. Segundo a Wikipédia, o formato foi anunciado em junho de 2010 e o lançamento em produção ficou para mais tarde no mesmo ano por dificuldades de implementação.

O README não traz números de escala do Twitter (tweets por dia, por exemplo), só os requisitos do serviço, listados abaixo. O blog oficial de anúncio (blog.x.com) respondeu 403 e não pôde ser aberto; nada do texto depende dele.

## O problema

Com o MySQL, o ID de um registro vinha de uma coluna de auto incremento, que um banco único entrega em ordem e sem repetição. No Cassandra não há esse recurso (**inferência** a partir da motivação do README, que só diz que era preciso uma nova forma de gerar IDs): os dados vivem em vários nós que aceitam escrita sem coordenação central, então a aplicação precisa produzir o ID sozinha. Os requisitos do README:

- **Desempenho**: alta vazão e baixa latência. O mínimo prometido é 10 mil IDs por segundo por processo, com resposta em 2 ms mais a latência de rede.
- **Sem coordenação**: as máquinas geradoras não conversam entre si, para manter disponibilidade dentro e entre data centers.
- **Aproximadamente ordenado no tempo** ("k-sorted"): o limite prometido é de 1 segundo, com meta de dezenas de milissegundos.
- **Ordenável diretamente**: os IDs se ordenam sem carregar os objetos que representam.
- **Compacto**: menos de 64 bits.
- **Altamente disponível**: ao menos tão disponível quanto os serviços de armazenamento relacionados.

## Por que a solução óbvia falhou

Há três soluções óbvias, e cada uma quebra pelo menos um requisito acima. Os motivos abaixo vêm de requisitos da própria fonte e de limites conhecidos de cada técnica; o README não discute alternativas, então a comparação é **inferência**.

1. **Auto incremento num banco central** (a forma do MySQL): é um ponto único de coordenação, contra "sem coordenação" e "alta disponibilidade". Uma variante, os ticket servers do Flickr (dois bancos MySQL, um gerando IDs ímpares e outro pares, com clientes alternando entre eles), mostra o custo: uma tabela dedicada e um serviço a mais para operar, com ordem apenas aproximada entre os dois. Funciona bem para o Flickr, que descreve cerca de 60 uploads por segundo, mas é outra ordem de grandeza do requisito de 10 mil IDs por segundo por processo.
2. **UUID aleatório de 128 bits**: não precisa de coordenação, mas passa de 64 bits e não é ordenável por tempo. O Flickr cita que GUIDs são grandes e se indexam mal no MySQL, porque o índice precisa caber em memória.
3. **Coordenar um contador por consenso**: garante ordem estrita, mas custa uma ida à rede coordenada a cada ID, que é o oposto de "sem coordenação".

## Solução recomendada

O Snowflake monta o ID de 64 bits a partir de três campos, que a própria máquina consegue preencher sozinha.

| Campo | Bits | Conteúdo |
|---|---|---|
| Tempo | 41 | milissegundos desde uma época personalizada |
| Máquina | 10 | identificador configurado por máquina (até 1.024 máquinas) |
| Sequência | 12 | contador local que reinicia a cada 4.096 IDs |

Cálculos com os números da fonte:

- 41 bits de milissegundos: 2^41 ms ≈ 2,2 × 10^12 ms ≈ 69,7 anos. O README fala em "cerca de 69 anos".
- 12 bits de sequência: 4.096 IDs por milissegundo por máquina, ou 4,096 milhões por segundo por máquina, no teto teórico (**inferência**, o README só cita o mínimo de 10 mil por segundo).
- 10 bits de máquina: 2^10 = 1.024 geradores simultâneos distintos.

Como o campo de tempo ocupa os bits mais altos, ordenar os IDs como inteiros equivale a ordenar por tempo de geração. O README diz que há proteção contra rollover da sequência dentro do mesmo milissegundo; a forma da proteção não é descrita (esperar o próximo milissegundo é a solução usual, **inferência**).

Relógio atrasado: o README diz que, se o NTP (protocolo de sincronização de hora) mover o relógio para trás, o gerador se recusa a emitir IDs até que o relógio ultrapasse o instante do último ID, e recomenda rodar o NTP num modo que nunca retroceda o relógio. A época de 41 bits é "personalizada", e o README não informa o valor; segundo a Wikipédia, a do Twitter é 1288834974657 (milissegundos Unix).

```mermaid
flowchart LR
    C[Cliente\nprecisa de um ID] -->|Thrift| G[Gerador Snowflake\nmáquina com ID 0 a 1023]
    G --> T{Relógio atual\nmaior que o último?}
    T -->|menor| W[Recusa gerar\naté o relógio alcançar]
    T -->|igual| S[Incrementa sequência\n12 bits]
    T -->|maior| Z[Zera sequência]
    S --> M[Monta: tempo 41 bits\nmáquina 10 bits\nsequência 12 bits]
    Z --> M
    S -->|sequência esgotou, inferência| X[Espera o próximo ms]
    X --> M
    M --> R[ID de 64 bits\nordenável por tempo]
```

Observação de uso, **inferência**: o ID de máquina 10 bits precisa ser único entre geradores vivos, e o README (tag snowflake-2010) fala apenas em "machine id configurado", sem detalhar como é atribuído. Dois geradores com o mesmo valor podem produzir o mesmo ID. Outros projetos que adotaram o formato dividem esses bits de outro jeito: a documentação do Discord descreve 42 bits de tempo (época em 2015), 5 de worker, 5 de processo e 12 de incremento, e entrega o ID em texto na API porque números de 64 bits não cabem com segurança em todos os clientes. A Wikipédia lista o Instagram entre os adotantes de uma variante com 13 bits de shard.

## Resultados

A fonte não traz medições de produção (latência ou vazão reais, número de IDs gerados). O que ela dá são metas de projeto: mínimo de 10 mil IDs por segundo por processo, resposta de 2 ms mais rede, ordem aproximada com limite de 1 segundo e meta de dezenas de milissegundos. Trate esses números como requisitos declarados, não como resultados medidos.

## Lição reaproveitável

Padrão: **ID composto (tempo, quem gerou, contador) para unicidade sem coordenação e ordenação grosseira por tempo**.

1. Separe a unicidade em dimensões que cada gerador controla sozinho: o tempo, a identidade do gerador e um contador local. Como cada dimensão é local, a coordenação sai do caminho crítico.
2. Ponha o tempo nos bits mais altos para ter ordenação aproximada (k-sorted) de graça e índices B-tree que crescem pela direita, em vez de espalhar inserções como o UUID aleatório.
3. Trate o relógio como dependência: defina o que fazer se ele retroceder (recusar emitir, como o Snowflake) e como atribuir o ID de gerador sem duplicar.

**Quando aplicar:** muitos produtores independentes (várias réplicas de aplicação, várias regiões), necessidade de ID compacto e ordenável, tolerância a ordem apenas aproximada entre geradores.

**Quando não aplicar:** quando a ordem precisa ser estrita e global (use uma sequência única ou um log com um líder); quando o ID não pode revelar o momento de criação (o campo de tempo expõe a data, o que pode vazar volume do negócio); ou quando os 64 bits já são pequenos para o domínio e a sequência por milissegundo é insuficiente.

## Como usar numa entrevista

Cite em: "projete um gerador de ID único", "como gerar chave primária em banco distribuído", "como ordenar o feed por tempo sem consultar o banco", "UUID versus ID sequencial" e qualquer pergunta sobre relógio e ordem.

Frase pronta: "Eu usaria o formato do Snowflake do Twitter: 64 bits com 41 de tempo em milissegundos, 10 de identificador da máquina e 12 de sequência. Cada máquina gera sozinha, sem coordenar com as outras, e o tempo nos bits altos faz o ID ser ordenável. O ponto de atenção é o relógio: o Snowflake se recusa a emitir ID se o relógio andar para trás."

Aprofundamentos prováveis: como atribuir os 10 bits de máquina sem duplicar; o que acontece com saltos de relógio e NTP; quantos IDs por segundo cada nó entrega (4.096 por milissegundo no teto); por que não UUID; por que não ticket server; e por que o ID em JavaScript precisa ir como texto.

## Ligações com o Atlas

- [Propriedades e critérios de identificadores](../../assuntos/tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores.md): unicidade, tamanho e ordenação como critérios de escolha.
- [Identificadores sequenciais](../../assuntos/tempo-dinheiro-e-identificadores/11-identificadores-sequenciais.md): o auto incremento que o Cassandra não oferece e seus limites.
- [Identificadores ordenáveis por tempo](../../assuntos/tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo.md): a família à qual o Snowflake pertence.
- [Relógio como dependência](../../assuntos/tempo-dinheiro-e-identificadores/05-relogio-como-dependencia.md): o que fazer quando o relógio retrocede.
- [Relógios físicos e incerteza de tempo](../../assuntos/sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo.md): por que a ordem é só aproximada entre máquinas.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): o ID com campo de máquina ou shard facilita rotear e distribuir dados.
- Perguntas relacionadas: [Gerador de ID único](../system-design/30-gerador-de-id-unico.md).

## Referências

**Artigos/papers**
- Twitter, *Snowflake* (README da tag snowflake-2010) — https://github.com/twitter-archive/snowflake/tree/snowflake-2010 — embasa: motivação (Cassandra), servidor Thrift em Scala, layout 41/10/12, requisitos (10 mil IDs/s, 2 ms, k-sorted, sem coordenação), tratamento de relógio retrógrado (fonte primária da empresa)

**Blogs**
- Flickr Engineering, *Ticket Servers: Distributed Unique Primary Keys on the Cheap* — https://code.flickr.net/2010/02/08/ticket-servers-distributed-unique-primary-keys-on-the-cheap/ — embasa: alternativa de ticket servers MySQL com IDs pares e ímpares, 60+ uploads por segundo, problema de GUIDs em índices (outra empresa)

**Sites/guias de referência**
- Discord, *Developer Documentation: Reference, Snowflakes* — https://docs.discord.com/developers/reference — embasa: variante do formato (42/5/5/12, época de 2015) e ID entregue como texto
- Wikipédia, *Snowflake ID* — https://en.wikipedia.org/wiki/Snowflake_ID — embasa: época do Twitter (1288834974657), anúncio em junho de 2010 e adotantes do formato
