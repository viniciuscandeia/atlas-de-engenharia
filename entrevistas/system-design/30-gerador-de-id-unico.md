---
categoria: system-design
slug: gerador-de-id-unico
titulo: "Projete um gerador de IDs únicos distribuído"
dificuldade: pleno
frequencia: media
atlas: [tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores, tempo-dinheiro-e-identificadores/11-identificadores-sequenciais, tempo-dinheiro-e-identificadores/12-identificadores-aleatorios, tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo, sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo, sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade, concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens, banco-de-dados/18-sharding]
---

# Projete um gerador de IDs únicos distribuído

## Pergunta

Num sistema com dezenas ou centenas de servidores, bancos particionados e vários datacenters, projete o componente que gera os identificadores de pedidos, mensagens, postagens etc. Um `AUTO_INCREMENT` de banco único não serve: vira ponto de falha e gargalo de escrita, e não funciona quando os dados estão em shards diferentes. A pergunta parece pequena, mas cobre relógio, coordenação, falha e o que "único" e "ordenado" realmente garantem.

## Esclarecimentos

**Requisitos funcionais** (os que assumo, depois de confirmar com o entrevistador)
- IDs **globalmente únicos**, inclusive entre datacenters.
- IDs numéricos de **64 bits** (cabem num `long`/`BIGINT`, indexam bem e ocupam metade de um UUID).
- **Ordenáveis aproximadamente pelo tempo de criação** (útil para paginação e para inserção sequencial em índices de árvore B).
- Geração de pelo menos 10.000 IDs/s por servidor, sem chamada de rede por ID.

**Requisitos não funcionais**
- Sem ponto único de falha; adicionar servidores não exige reconfigurar os existentes.
- Latência de geração na casa de microssegundos.
- Tolerar queda de qualquer servidor, reinício e desvio de relógio sem emitir duplicata.

**Fora de escopo**: ordem total estrita entre nós (explico por que é outro problema), IDs secretos ou imprevisíveis, IDs legíveis por humanos.

## Estimativas

- **Volume**: 10.000 IDs/s por servidor × 100 servidores = **1 milhão de IDs/s**. Por dia: 10⁶ × 86.400 = **86,4 bilhões**; por ano: ≈ 31,5 trilhões.
- **Espaço de 64 bits**: 2⁶³ ≈ 9,2 × 10¹⁸ valores positivos. A 10⁶ IDs/s, durariam 9,2 × 10¹² s, mais de 290.000 anos: não é o espaço total que importa, e sim como ele é **dividido em campos**.
- **Campo de tempo**: 41 bits em milissegundos: 2⁴¹ = 2,2 × 10¹² ms ÷ (1000 × 86.400 × 365,25 = 3,16 × 10¹⁰ ms/ano) ≈ **69,7 anos** a partir de uma época customizada.
- **Campo de nó**: 10 bits = **1.024 geradores** simultâneos.
- **Campo de sequência**: 12 bits = **4.096 IDs por milissegundo por nó** = 4,1 milhões/s por nó. A necessidade é 10 por milissegundo (10.000/s), 400 vezes menos. Sobra capacidade, então posso redistribuir bits (variação nos aprofundamentos).
- **Capacidade teórica**: 1.024 nós × 4,1 M/s ≈ 4,2 bilhões de IDs/s, 4.000 vezes a necessidade.
- **Se fosse um serviço de rede** (um round trip por ID): 10⁶ req/s × ~100 B ≈ 100 MB/s e centenas de milhares de conexões, apenas para entregar um inteiro. Por isso a geração é **local**, embutida como biblioteca em cada serviço.
- **Armazenamento**: 8 B por ID. No pior caso contínuo, 8 B × 86,4 bi = 691 GB/dia só de chaves (sem as linhas). Com UUID de 16 B seria o dobro, mais o custo de índice (ver trade-offs).

## API

O gerador é uma **biblioteca** dentro de cada serviço, não um microsserviço no caminho quente:

```java
interface IdGenerator {
    long nextId();                    // único, ~ordenado por tempo; lança ClockMovedBackwardsException ou LeaseLostException
}

record DecodedId(Instant createdAt, int workerId, int sequence) {}
static DecodedId decode(long id);     // para depuração e auditoria
```

Para clientes sem a biblioteca (linguagens diferentes, scripts), um serviço fino sobre a mesma biblioteca:

```http
GET /v1/ids?count=100
→ 200 { "ids": ["7001263847001601", "7001263847001602", ...] }   // sempre como STRING no JSON
→ 503 se o nó perdeu o lease do worker ou o relógio retrocedeu
```

IDs vão como **string** em JSON: inteiros de 64 bits passam de 2⁵³ e JavaScript e outros parsers que usam `double` os arredondam em silêncio.

## Modelo de dados

O ID em si não tem tabela; o único estado compartilhado é o **registro de workers** (quem tem direito a qual número de nó):

```
worker_leases (worker_id PK, dono, expira_em, ultimo_ts_ms)
```

Num etcd/ZooKeeper isso vira uma chave `/workers/<n>` com lease e TTL; num banco relacional, uma tabela com atualização condicional. `ultimo_ts_ms` guarda o maior timestamp emitido pelo dono anterior, usado para evitar duplicata após reinício (aprofundamento 2).

Layout do ID de 64 bits:

```
 bit 63          bits 62..22        bits 21..12      bits 11..0
┌────────┬──────────────────────┬───────────────┬──────────────┐
│ 0      │ ms desde a época     │ worker (10 b) │ sequência    │
│ (sinal)│ (41 bits)            │ 0..1023       │ (12 b)       │
└────────┴──────────────────────┴───────────────┴──────────────┘
id = (ts - ÉPOCA) << 22 | worker << 12 | sequencia
```

## Solução recomendada

**Decisão**: gerador no estilo **Snowflake**, embutido em cada serviço: 1 bit de sinal + 41 bits de milissegundos desde uma época própria + 10 bits de worker + 12 bits de sequência. O worker é obtido por **lease** num serviço de coordenação (etcd, ZooKeeper ou tabela com TTL) na inicialização e só ele é consultado, nunca na geração. Unicidade vem **por construção**: a tripla (milissegundo, worker, sequência) nunca se repete, desde que dois nós vivos nunca tenham o mesmo worker e o relógio de um nó nunca emita o mesmo milissegundo duas vezes.

```mermaid
flowchart LR
    subgraph N1["Serviço A, instância 1"]
        G1["Biblioteca IdGenerator<br/>worker 17, relógio local"]
    end
    subgraph N2["Serviço B, instância 2"]
        G2["Biblioteca IdGenerator<br/>worker 18, relógio local"]
    end
    ZK[("Coordenação<br/>etcd, ZooKeeper ou tabela<br/>leases de worker_id")]
    NTP["NTP / fonte de tempo"]
    G1 -. "1. lease na partida, renovação periódica" .-> ZK
    G2 -. "1. lease na partida, renovação periódica" .-> ZK
    NTP -. "sincroniza" .-> G1
    NTP -. "sincroniza" .-> G2
    G1 -->|"2. nextId, sem rede"| DB1[("Shard 1")]
    G2 -->|"2. nextId, sem rede"| DB2[("Shard 2")]
```

**Fluxo de geração (`nextId`, dentro de um lock local)**
1. Lê o relógio: `ts = agora_ms`.
2. Se `ts < ultimo_ts`: o relógio retrocedeu. Diferença pequena (até ~5 ms): espera até alcançar `ultimo_ts`. Maior: **recusa** (lança exceção) e alerta; nunca emite com timestamp repetido.
3. Se `ts == ultimo_ts`: `sequencia = (sequencia + 1) & 4095`; se zerou (esgotou os 4.096 do milissegundo), espera o próximo milissegundo.
4. Se `ts > ultimo_ts`: sequência volta para um valor inicial.
5. Atualiza `ultimo_ts` e retorna `(ts - ÉPOCA) << 22 | worker << 12 | sequencia`.

```java
public final class SnowflakeIdGenerator implements IdGenerator {
    private static final long EPOCA_MS = 1_735_689_600_000L;  // 2025-01-01T00:00:00Z; escolha de projeto
    private static final int  BITS_WORKER = 10, BITS_SEQ = 12;
    private static final long MAX_SEQ = (1L << BITS_SEQ) - 1;
    private static final long MAX_RETROCESSO_MS = 5;

    private final long workerId;          // 0..1023, obtido por lease
    private final LeaseGuard lease;       // false se o lease expirou ou a renovação falhou
    private long ultimoTs;                // inicializado com max(agora, ultimo_ts_ms do lease anterior)
    private long sequencia;

    public synchronized long nextId() {
        if (!lease.isValid()) throw new LeaseLostException(workerId);
        long ts = System.currentTimeMillis();
        if (ts < ultimoTs) {
            long atraso = ultimoTs - ts;
            if (atraso > MAX_RETROCESSO_MS) throw new ClockMovedBackwardsException(atraso);
            ts = esperarAte(ultimoTs);
        }
        if (ts == ultimoTs) {
            sequencia = (sequencia + 1) & MAX_SEQ;
            if (sequencia == 0) ts = esperarAte(ultimoTs + 1);   // esgotou o milissegundo
        } else {
            sequencia = ThreadLocalRandom.current().nextLong(0, 16); // ver aprofundamento 3
        }
        ultimoTs = ts;
        return ((ts - EPOCA_MS) << (BITS_WORKER + BITS_SEQ)) | (workerId << BITS_SEQ) | sequencia;
    }

    private static long esperarAte(long alvo) {
        long t;
        while ((t = System.currentTimeMillis()) < alvo) Thread.onSpinWait();
        return t;
    }
}
```

O *lock* é local e a seção crítica dura nanossegundos; uma instância gera facilmente centenas de milhares de IDs/s por thread, ≫ 10.000/s exigidos. Nada nessa função faz I/O.

## Aprofundamentos

**1. Como cada nó recebe um worker único (a falha mais perigosa é dois nós com o mesmo).**
- *Lease com TTL* num serviço de coordenação: na partida o nó reserva um número livre e o renova periodicamente (ex.: TTL de 30 s, renovação a cada 10 s). Se não conseguir renovar, **para de gerar** (`LeaseGuard` inválido) antes do lease expirar, para que outro nó nunca reutilize o número enquanto o antigo ainda emite. É a mesma ideia de cerca (*fencing*) usada em locks distribuídos.
- Alternativa simples em Kubernetes: o índice ordinal de um `StatefulSet` já é único e estável; troca-se o serviço de coordenação por configuração. Pods efêmeros (Deployment) precisam do lease.
- Alternativas fracas: derivar do IP (colide quando IPs são reciclados) e do hash do ID da instância (hash em 10 bits colide por paradoxo do aniversário: com 100 nós em 1.024 vagas a chance de colisão é altíssima).
- *Queda da coordenação*: nós que já têm lease continuam gerando (o caminho quente não depende dela); nós novos não conseguem subir até ela voltar. Mantenha o serviço de coordenação com 3 ou 5 réplicas.

**2. Relógio: o que quebra a unicidade e como se defende.**
- Se o relógio retroceder (ajuste do NTP ou do operador), o nó pode voltar a emitir combinações (ms, sequência) já usadas. A defesa é a do passo 2: esperar quando o atraso é minúsculo e recusar quando é grande, com alerta. Configurar o NTP para **ajustar gradualmente** (*slew*) em vez de saltar reduz a chance.
- **Reinício**: o relógio pode estar atrás do último ID emitido antes da queda. O nó grava periodicamente (ex.: a cada segundo) `ultimo_ts_ms` no registro do lease; ao subir, inicializa `ultimoTs` com o máximo entre agora e o valor gravado, e espera o relógio passar dele. Custa no máximo uma pequena espera e cobre a janela entre gravações.
- **Salto para o futuro**: um relógio adiantado em horas emite IDs com timestamp futuro e, quando corrigido, trava (retrocesso grande). Mitigar monitorando o desvio do NTP (alertar acima de ~10 ms) e recusando saltos fora de um limite razoável.
- Monitoração: métricas de `desvio_ntp_ms`, `retrocessos_total`, `esperas_por_sequencia_total` e `lease_renovacoes_falhas_total`.

**3. Detalhes de bits que o entrevistador vai cavar.**
- *Ordem*: IDs de nós diferentes só são ordenados pelo milissegundo; dentro dele, a ordem entre nós é arbitrária (decidida pelo worker). É **ordenável por tempo aproximado**, não uma ordem causal. Se a regra de negócio exige "A antes de B porque A causou B", o relógio de parede não prova isso: precisa de relógios lógicos ou de um sequenciador por entidade.
- *Início da sequência em zero*: se a carga é baixa, quase todo ID sai com sequência 0, e IDs terminam em valores parecidos; fragmentar por `id % N` concentra tudo em poucos shards. Por isso o código sorteia um valor inicial pequeno por milissegundo, e o roteamento deve usar **hash do ID**, não módulo.
- *Redistribuir bits conforme a carga real*: precisamos de 10 IDs/ms por nó e há 4.096. Troco sequência por worker: 41 de tempo + 14 de worker (16.384 nós) + 8 de sequência (256 por ms por nó = 256.000/s). Ou 3 bits do worker como identificador de região. A conta é sempre a mesma: `2^bits_seq × 1000` ≥ pico por nó, `2^bits_worker` ≥ nós simultâneos incluindo reciclagem, e 41 bits para a vida útil.
- *Época customizada*: a contagem de 69,7 anos começa na época escolhida; usar 1970 gasta 55 anos do espaço.
- *Vazamento de informação*: o ID revela o horário de criação e o worker, e a diferença entre dois IDs estima o volume do sistema. Para IDs expostos a usuários ou concorrentes, use um identificador público opaco separado.

## Trade-offs e gargalos

- **Alternativa: UUID v4 (aleatório de 128 bits).** Zero coordenação e conflito praticamente impossível, mas 16 B, não é ordenável, não cabe em 64 bits e provoca inserções em pontos aleatórios do índice de árvore B (cache de páginas pior e mais divisão de páginas).
- **Alternativa: UUID v7 (RFC 9562).** 48 bits de milissegundos Unix + 74 bits de campos aleatórios e/ou contador, ordenável por tempo e padronizado. Se o requisito de 64 bits não existe, é minha escolha: sem lease, sem worker, biblioteca pronta na maioria das linguagens. O padrão discute explicitamente monotonicidade por contador e o que fazer em retrocesso de relógio (recusar ou esperar). Perde: 128 bits em todo índice e chave estrangeira.
- **Alternativa: servidor de tickets (estilo Flickr).** Tabela com `AUTO_INCREMENT` e `REPLACE INTO` dá IDs sequenciais; dois servidores, um com ímpares e outro com pares, removem o ponto único. É simples e barato. Mas há uma ida e volta de rede por ID, os dois lados se afastam (um gera mais que o outro), e a escala de escrita depende desses poucos bancos. Para reduzir a rede, o cliente reserva um bloco (ex.: 1.000 IDs) e gera localmente; passa a ser contador em blocos, com IDs sem relação com o tempo.
- **Alternativa: multi-master com passo N.** Cada banco incrementa de N em N com deslocamento próprio. Exige reconfigurar todos ao adicionar um nó e só ordena por nó.
- **Sonyflake**: 39 bits de tempo em unidades de 10 ms, 8 de sequência, 16 de máquina (derivada de parte do IP); vive 174 anos e comporta 65.536 máquinas, ao custo de no máximo 256 IDs por 10 ms por instância. Mostra o mesmo trade-off de bits.
- **Ordem estrita global** exige um sequenciador central (ou consenso), com latência e um limite de vazão no líder. Só vale se a regra de negócio realmente precisa disso (ex.: número de nota fiscal sem buracos); nesse caso, separe: o ID técnico é Snowflake e o número fiscal vem de um sequenciador próprio.
- **Gargalos reais**: nenhum no caminho quente. Os riscos são operacionais: colisão de worker, relógio e esgotamento da sequência em rajadas.

## Erros comuns

- Propor um serviço central de IDs chamado a cada criação, ignorando a rede e o ponto único de falha.
- Usar UUID v4 sem discutir tamanho, índice e ordenação, ou rejeitar UUID v7 sem conhecer.
- Não mencionar o relógio, ou achar que "NTP resolve": retrocesso e salto continuam possíveis.
- Atribuir worker por IP ou hash sem tratar colisão.
- Esquecer o reinício (relógio atrás do último ID emitido) e o esgotamento da sequência no milissegundo.
- Prometer "ordem global" quando o esquema só entrega ordem aproximada por tempo.
- Entregar o ID de 64 bits em JSON como número, quebrando clientes JavaScript.
- Expor o ID sequencial/por tempo como identificador público de um recurso sensível.

## Follow-ups do entrevistador

- **E se dois nós receberem o mesmo worker?** → Os IDs colidem sempre que ambos emitirem no mesmo milissegundo com a mesma sequência; por isso o lease com TTL, renovação e parada de emissão ao perder o lease. Defesa em profundidade: o banco tem chave primária, então a colisão vira erro de inserção (e alerta), não corrupção silenciosa.
- **O relógio voltou 2 ms. O que o gerador faz?** → Espera até alcançar o último timestamp emitido; se voltar mais que o limite (~5 ms), recusa com erro e alerta.
- **Como ordenar estritamente eventos entre nós?** → Não com relógio de parede. Use um sequenciador por entidade, versão otimista (número de versão por registro) ou relógios lógicos/vetoriais, conforme a necessidade de causalidade.
- **E se o serviço de coordenação cair?** → Nós com lease seguem gerando até expirar o lease (e a renovação precisa funcionar a tempo; por isso TTL com folga); nós novos esperam.
- **Como estender para vários datacenters?** → Reserve bits do worker para a região (ex.: 3 bits de região, 7 de nó) ou use faixas de worker por região; cada região tem o seu serviço de coordenação.
- **Precisamos de 100.000 nós. E agora?** → Reduza a sequência (necessidade é 10 por ms, não 4.096) e aumente os bits de worker, ou adote UUID v7 e abra mão de 64 bits.
- **O ID é seguro como identificador público?** → Não: é previsível e revela volume e horário. Use um identificador público opaco (aleatório) mapeado internamente.
- **Por que não gerar no banco com sequence?** → Funciona para um banco só. Com shards, cada sequence local precisaria de faixas disjuntas e uma ida ao banco por ID, e a ordem global se perde.

## Ligações com o Atlas

- [Propriedades e critérios de identificadores](../../assuntos/tempo-dinheiro-e-identificadores/10-propriedades-e-criterios-de-identificadores.md): unicidade, tamanho, ordenação e exposição como critérios de escolha.
- [Identificadores sequenciais](../../assuntos/tempo-dinheiro-e-identificadores/11-identificadores-sequenciais.md): contadores, servidores de tickets e o custo de coordenação.
- [Identificadores aleatórios](../../assuntos/tempo-dinheiro-e-identificadores/12-identificadores-aleatorios.md): UUID v4 e o efeito no índice de árvore B.
- [Identificadores ordenáveis por tempo](../../assuntos/tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo.md): Snowflake, UUID v7 e a ordenação aproximada.
- [Relógios físicos e incerteza de tempo](../../assuntos/sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo.md): por que o relógio retrocede e o que NTP garante.
- [Relógios lógicos e causalidade](../../assuntos/sistemas-distribuidos-e-consistencia/03-relogios-logicos-e-causalidade.md): ordem causal que o relógio de parede não dá.
- [Locks distribuídos, leases e fencing tokens](../../assuntos/concorrencia-e-estado/12-locks-distribuidos-leases-e-fencing-tokens.md): o lease que protege a unicidade do worker.
- [Sharding](../../assuntos/banco-de-dados/18-sharding.md): distribuição de chaves por hash do ID em vez de módulo.

## Referências

**Artigos/papers**
- IETF, RFC 9562, "Universally Unique IDentifiers (UUIDs)", seções 5.7, 6.1 e 6.2 — https://www.rfc-editor.org/rfc/rfc9562.html — embasa: layout do UUID v7, métodos de monotonicidade com contador, tratamento de retrocesso do relógio, localidade de índice de IDs ordenados por tempo.

**Blogs**
- Flickr Engineering, "Ticket Servers: Distributed Unique Primary Keys on the Cheap" — https://code.flickr.net/2010/02/08/ticket-servers-distributed-unique-primary-keys-on-the-cheap/ — embasa: servidor de tickets com `REPLACE INTO`, dois servidores com ímpares e pares, deriva entre eles, por que GUIDs foram descartados.
- Neel Mishra, "Design: Unique ID Generator" — https://neelmishra.github.io/blog/hld/real-world/unique-id-generator.html — embasa: requisitos e estimativa, comparação de abordagens (UUID, ticket, multi-master, Snowflake, Sonyflake), layout 1/41/5/5/12, tratamento de relógio retrocedendo e atribuição de worker por ZooKeeper/etcd.

**Sites/guias de referência**
- Sony, repositório *sonyflake* (README) — https://github.com/sony/sonyflake — embasa: variante com 39 bits de tempo em 10 ms, 8 de sequência e 16 de máquina derivada do IP; vida útil de ~174 anos.
