---
assunto: escalabilidade-e-performance
topico: fundamentos-e-camadas-de-cache
resumo: Por que cache funciona, como a taxa de acerto vira latência e carga na origem, o que cachear, como projetar chaves, em que camada cachear e quando o cache deixa de ser otimização e vira dependência.
quando_ler: ao decidir se um componente precisa de cache, escolher a camada onde cachear um dado, desenhar chaves de cache ou avaliar se um cache existente está ajudando ou escondendo um problema da origem.
relacionados: [escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/21-cache-http, escalabilidade-e-performance/22-cdn]
---
# Cache: fundamentos, camadas e decisão de uso

## Conceitos

**Cache** é uma cópia descartável de um resultado, guardada mais perto do consumidor ou em meio mais rápido que a **origem** (a fonte autoritativa: banco, serviço, cálculo). A cópia pode sumir a qualquer momento sem perda de dado; quem a lê aceita, em troca de velocidade e menos carga, que ela possa estar defasada em relação à origem. Cache troca **frescor** por **latência e capacidade**. Se o dado cacheado não puder ser reconstruído da origem, ele não é cache: é armazenamento primário e exige as garantias de um.

### Por que funciona

Cache só rende quando os acessos se concentram. Duas propriedades da carga explicam isso:

- **Localidade temporal**: o que foi lido agora tende a ser lido de novo em breve.
- **Distribuição de acesso concentrada**: poucos itens recebem a maior parte das leituras (popularidade com cauda longa, do tipo Zipf). Um cache pequeno que guarde os itens mais populares captura fração desproporcional do tráfego. Trabalhos de medição em tráfego web mostram que a taxa de acerto cresce de forma **logarítmica** com o tamanho do cache: cada dobra de capacidade rende ganho adicional aproximadamente constante, logo cada vez menor em termos relativos. Modificações dos documentos reduzem a taxa de acerto real abaixo da prevista por modelo que as ignora.

Se cada requisição pede um resultado distinto (consultas únicas, parâmetros de alta cardinalidade, dados por usuário lidos uma vez), a taxa de acerto tende a zero e o cache só adiciona custo, complexidade e uma etapa extra no caminho.

### Taxa de acerto, latência e carga na origem

Seja `h` a taxa de acerto, `t_hit` a latência de leitura no cache, `t_miss` a latência adicional de ir à origem e preencher, e `λ` a taxa de requisições:

```
latência_média   = t_hit + (1 - h) * t_miss
carga_na_origem  = (1 - h) * λ
taxa_máx_cliente = capacidade_origem / (1 - h)
```

O efeito é **não linear**, porque a carga na origem depende de `1 - h`, não de `h`:

| h | carga na origem (de λ) | latência média (t_hit=1 ms, t_miss=50 ms) |
|---|---|---|
| 0,50 | 50% | 26 ms |
| 0,90 | 10% | 6 ms |
| 0,95 | 5% | 3,5 ms |
| 0,99 | 1% | 1,5 ms |
| 0,999 | 0,1% | 1,05 ms |

Consequências:

- Ir de 90% para 99% divide a carga da origem por 10; ir de 50% para 90% a divide por 5. Os últimos pontos percentuais valem mais que os primeiros.
- A origem fica **dimensionada para `(1 - h) * λ`**. Com h = 0,95 ela atende 5% do tráfego; se o cache esvaziar ou cair, recebe 20 vezes mais carga. Quanto melhor o cache, maior o salto quando ele falha.
- A **cauda** é governada pelos misses: com h < 0,99, o p99 da requisição é o tempo do miss, não do hit. Cache melhora a média muito mais do que a cauda, a menos que a taxa de acerto seja altíssima. Ver [Latência: distribuições, percentis e cauda](./02-latencia-percentis-e-cauda.md).
- **Fan-out amplifica**: se uma requisição consulta `N` chaves, a probabilidade de todas acertarem é `h^N`. Com h = 0,99 e N = 100, só cerca de 37% das requisições têm todos os itens em cache; as demais pagam ao menos um miss.
- **Custo de erro (miss) não é uniforme**: miss de um item caro (consulta pesada, agregação) vale mais que miss de item barato. O valor de manter um item em cache é aproximadamente `frequência_de_acesso × custo_do_miss`, e não só a frequência.

### O que vale e o que não vale cachear

| Vale cachear | Não vale (ou exige cuidado extra) |
|---|---|
| Lido muito mais do que escrito | Escrito tanto quanto lido (invalida antes de reutilizar) |
| Caro de produzir (consulta pesada, agregação, chamada remota lenta, renderização) | Barato de produzir (lookup por chave primária em origem rápida: o ganho some no custo do hop ao cache) |
| Compartilhado entre muitas requisições e usuários (referência, catálogo, configuração) | Único por requisição ou lido uma vez |
| Tolera defasagem conhecida (segundos a horas) | Exige leitura estritamente atual (saldo para decidir débito, estoque na confirmação, autorização sem prazo de revogação declarado) |
| Imutável ou versionado | Dado que não pode vazar entre contextos e cuja chave não consegue isolá-los com segurança |
| Pode ser reconstruído da origem a qualquer momento | Única cópia do dado |

**Cache de erros e de ausências** também existe: guardar "não encontrado" ou falha da origem com TTL próprio e curto impede que clientes martelem um recurso inexistente ou doente e amplifiquem uma indisponibilidade.

### Granularidade do item cacheado

Granularidade é o tamanho da unidade guardada sob uma chave.

- **Grossa** (página renderizada, resposta de API inteira, resultado agregado): poucos acertos por chave de alta cardinalidade, invalida inteira quando qualquer parte muda, mas economiza o máximo de trabalho por acerto.
- **Fina** (entidade, fragmento, linha): taxa de acerto maior e invalidação precisa, mas exige montar a resposta com muitos lookups (fan-out, `h^N`) e coordenar versões entre fragmentos.
- Separe partes que mudam em ritmos diferentes: guardar a parte estável de uma entidade (cadastro) e buscar só a parte volátil (saldo, contador) em vez de invalidar tudo a cada mudança da parte volátil.
- Item gigante ocupa memória que caberia a muitos itens pequenos e aumenta o custo de cada miss; item minúsculo demais paga mais overhead (rede, metadados) do que economiza.

### Projeto de chaves

A **chave** deve identificar inequivocamente o resultado: tudo que pode mudar o conteúdo da resposta precisa estar na chave, e nada além disso (senão a chave fragmenta o cache e derruba a taxa de acerto).

Dimensões que costumam fazer parte da chave:

- **Recurso**: tipo e identificador.
- **Versão do formato e do esquema** do valor, para que código novo não leia valor antigo incompatível.
- **Ambiente e aplicação** (namespace), para evitar colisão entre sistemas que compartilham o cache.
- **Contexto que altera o resultado**: inquilino, usuário (quando a resposta é personalizada), idioma, moeda, perfil de permissão, parâmetros de consulta que mudam o resultado, versão de política.
- **Parâmetros normalizados**: ordem, caixa e codificação canônicas, para que a mesma consulta caia na mesma chave.

Dimensões que **não** devem entrar na chave: segredos (tokens de sessão, chaves de API: chaves aparecem em logs e consoles administrativos) e parâmetros irrelevantes ao resultado (rastreamento, timestamps), que fragmentam o cache. Só remova um parâmetro da chave depois de confirmar que ele não afeta conteúdo, roteamento nem autorização.

Formato estruturado e versionado, por exemplo: `<ambiente>:<versão-do-formato>:<inquilino>:<tipo>:<id>[:<variante>]`.

A falha típica é **entrada não chaveada**: uma informação que muda a resposta (usuário, inquilino, idioma, cabeçalho de roteamento) mas não está na chave. Resultado: um contexto recebe a resposta guardada para outro. Em respostas personalizadas isso é **vazamento de dados entre usuários**.

### Camadas de cache

Uma requisição típica atravessa várias camadas; cada uma é um cache independente, com dono, TTL e política de invalidação próprios.

| Camada | Onde fica | Escopo | O que costuma guardar | Pontos fortes | Pontos fracos |
|---|---|---|---|---|---|
| **Cliente** | Navegador, app, SDK | Um usuário/dispositivo | Recursos estáticos, respostas privadas, dados de leitura | Zero rede, escala com a base de clientes | Fora do seu controle; invalidar é difícil; fragmentação de versões |
| **Borda / rede de entrega** | Pontos de presença próximos ao usuário | Todos os usuários da região | Conteúdo estático e semi-estático público, respostas públicas de API | Corta latência geográfica; absorve picos antes da origem | Só serve conteúdo compartilhável; risco alto de vazar dado personalizado se configurado errado; purga com atraso |
| **Proxy reverso / gateway** | Na frente dos servidores de aplicação | Todos os usuários do site | Respostas completas de páginas e APIs idempotentes | Sem código de aplicação; protege contra rajadas | Pouco controle sobre a chave; mesmo risco de vazamento |
| **Em processo (local)** | Memória do próprio servidor de aplicação | Uma instância | Configuração, referência, resultados de cálculo, dados quentes pequenos | Latência de memória, sem hop de rede, sem dependência extra | Incoerente entre instâncias; carga na origem cresce com o tamanho da frota; partida a frio a cada implantação |
| **Distribuído / compartilhado** | Serviço de cache em memória acessado pela rede | Toda a frota | Entidades, resultados de consulta, sessões, fragmentos | Coerência entre instâncias; carga na origem independe do tamanho da frota; sem partida a frio por implantação | Hop de rede; mais um sistema para operar; disponibilidade menor que a da origem que protege |
| **Resultado de consulta / aplicação** | Dentro do código, guardando o resultado de uma consulta ou cálculo | Depende do meio (local ou distribuído) | Consultas caras, agregações, respostas de dependências lentas | Evita trabalho mais caro; controle total da chave | Lógica de cache espalhada pelo código; risco de duplicar |
| **Do próprio armazenamento** | Memória do banco ou do sistema de arquivos (páginas, planos, resultados materializados) | O armazenamento | Páginas de dados quentes, planos | Automático, sem código | Fora do escopo deste tópico; ver [Armazenamento interno e motores](../banco-de-dados/08-armazenamento-interno-e-motores.md) e [Otimização de consultas](../banco-de-dados/10-otimizacao-de-consultas.md) |

**Como se combinam.** Camadas mais próximas do usuário economizam mais por acerto (cortam todo o resto do caminho), mas são menos controláveis e menos coerentes. Camadas mais próximas da origem são mais controláveis e mais fáceis de invalidar, mas cada acerto economiza menos. O desenho usual é em cascata: cliente → borda → proxy → local → distribuído → origem, cada nível reduzindo o tráfego que chega ao seguinte. A taxa de acerto **efetiva** é a composição: se o local acerta 60% e o distribuído acerta 90% do que passa, a origem recebe `0,4 × 0,1 = 4%`. O custo da composição é a **soma das defasagens**: um dado pode estar velho em várias camadas ao mesmo tempo, e o tempo máximo de defasagem é, no pior caso, a soma dos TTLs.

**Regra de colocação**: coloque o dado na camada **mais próxima do consumidor em que ele ainda possa ser compartilhado com segurança e invalidado com o rigor que ele exige**.

| Tipo de dado | Camada preferida |
|---|---|
| Recurso estático imutável (versionado por conteúdo) | Cliente + borda, TTL longo |
| Conteúdo público semi-estático (catálogo, páginas públicas) | Borda / proxy reverso |
| Resposta personalizada por usuário | Cliente (privado) ou cache de aplicação com chave por usuário; nunca borda compartilhada sem chave por usuário |
| Configuração e referência pequenas, quase imutáveis | Em processo, com atualização periódica |
| Entidade de negócio lida por muitos serviços | Distribuído |
| Resultado de consulta ou cálculo caro e compartilhável | Resultado de consulta no meio distribuído (ou local se o volume for pequeno) |
| Dado que exige leitura atual e consistente | Não cachear, ou cachear com TTL muito curto e validação |

### Cache como otimização × cache como dependência

- **Otimização**: o sistema atende a carga prevista com o cache vazio; o cache só melhora latência e custo.
- **Dependência**: a origem é dimensionada para `(1 - h) * λ`. Sem o cache, ela não aguenta a carga e o sistema cai. A maioria dos sistemas com bom cache entra nesse estado sem decisão consciente, conforme o tráfego cresce e a origem não acompanha.

Dependência não é defeito por si só, mas precisa ser **declarada, projetada e operada como componente crítico**: capacidade, redundância, monitoramento, plano de partida a frio. O perigo é a dependência acidental.

**Comportamento modal e metaestabilidade.** O sistema tem dois estados estáveis: o "bom", com cache cheio, miss raro, origem tranquila; e o "ruim", com cache vazio, muitos misses, origem saturada, latência alta, timeouts e retentativas que impedem o cache de se encher. O estado ruim pode **persistir mesmo depois de a causa original ter sumido**. Gatilhos: reinício ou implantação que esvazia o cache; perda de nós do cache; expiração sincronizada de muitos itens; mudança no padrão de acesso (nova versão que gera chaves distintas, dado menos concentrado); troca de versão de formato que descarta tudo. Mitigações estão nos tópicos [Stampede e modos de falha de cache](./18-stampede-e-modos-de-falha-de-cache.md) e [Cache distribuído](./20-cache-distribuido.md); a decisão de nível de fundamentos é: **testar o sistema com o cache vazio e desligado** e saber, com número, o que acontece.

### Riscos

| Risco | Descrição | Defesa de fundamentos |
|---|---|---|
| **Dado obsoleto** | Leitor vê valor anterior à última escrita; pior em múltiplas camadas | Defasagem máxima aceita por tipo de dado; TTL conforme essa defasagem; ver [Invalidação e consistência de cache](./17-invalidacao-e-consistencia-de-cache.md) |
| **Vazamento entre usuários/inquilinos** | Chave sem a dimensão de contexto devolve a resposta de outro | Contexto na chave, derivado de identidade autenticada no servidor; autorização a cada requisição, inclusive em acerto; teste cruzado |
| **Mascaramento de problema de origem** | Cache esconde consulta lenta, índice faltando, N+1 ou desenho ruim; o problema reaparece em cada miss, na partida a frio ou em chaves sem acerto | Corrigir a origem primeiro; cache como segunda etapa, não substituto |
| **Dependência oculta** | Origem incapaz de atender sem o cache | Teste com cache vazio; limitar carga à origem; degradar graciosamente |
| **Envenenamento** | Valor malicioso ou defeituoso entra no cache e é servido a todos até expirar | Validar o que entra; não cachear respostas derivadas de entrada não confiável sem normalização; capacidade de purga |
| **Canal lateral por tempo** | Acerto responde mais rápido que miss e revela se alguém pediu aquele item | Não cachear em modo compartilhado o que não pode ser inferido; chaves por contexto |
| **Formato envelhecido** | Código novo lê valor gravado por código antigo e vice-versa | Versão de formato na chave; tolerar campos desconhecidos |
| **Complexidade operacional** | Mais um componente, mais um modo de falha, mais metas de TTL e invalidação | Cache justificado por número; dono definido; métricas |

### Métricas

Para saber se o cache vale o custo:

| Métrica | Por que importa | Alarme típico |
|---|---|---|
| **Taxa de acerto** (por camada, por tipo de chave/prefixo, e agregada) | Mede o benefício; média global esconde categorias com acerto zero | Queda sustentada em relação à linha de base |
| **Acertos, misses e erros do cache** (contados separadamente) | Miss ≠ erro do cache; erro costuma ser tratado como miss e vira carga na origem | Erro > 0 sustentado |
| **Latência de acerto e de miss** (percentis) | Calcula ganho real e confere a cauda | p99 de miss perto do timeout |
| **Carga na origem** (requisições/s, CPU, conexões) e **razão carga_origem / λ** | Prova que o cache está aliviando; mostra a folga se o cache cair | Razão sobe sem mudança de tráfego |
| **Itens evictados** e **uso de memória** | Cache pequeno demais ou dado de baixo valor ocupando espaço | Evicção alta com TTL longo |
| **Idade dos itens servidos / taxa de leitura de dado velho** | Confere se a defasagem real respeita o acordado | Idade acima do limite |
| **Tamanho do item** e distribuição | Itens grandes derrubam taxa de acerto por byte | Cauda de itens enormes |
| **Saúde dos nós** (CPU, memória, conexões, rede) | Cache saturado vira gargalo | CPU alta perto do limite de requisições/s |
| **Taxa de acerto sob cache frio** (teste de carga) | Mede o pior caso real | Origem satura abaixo da carga de pico |

Um cache justifica-se quando **reduz carga na origem ou latência de forma mensurável, com custo operacional e risco proporcionais**. Se a taxa de acerto de uma categoria de chaves é baixa e a origem já aguenta, remova o cache dessa categoria.

## Regras

1. **DEVE** medir antes de cachear: perfil de latência e de carga da origem, distribuição de acesso por chave, razão leitura/escrita e custo de um miss. Porque: cache só rende quando há concentração de acesso e miss caro; sem medida não há como saber se compensa.
2. **DEVE** tentar eliminar o trabalho na origem antes de escondê-lo atrás de cache (índice, consulta, N+1, resposta grande, chamada desnecessária). Porque: cache que mascara um problema da origem o faz reaparecer em cada miss, na partida a frio e nas chaves de baixo acerto. Ver [Redução de trabalho no caminho da requisição](./10-reducao-de-trabalho-no-caminho-da-requisicao.md).
3. **DEVE** tratar o cache como **cópia descartável**: toda entrada pode ser reconstruída da origem, e nenhuma escrita importante existe apenas no cache. Porque: o cache pode esvaziar, evictar ou falhar a qualquer momento sem perda de dado.
4. **DEVE** definir, para cada tipo de dado cacheado, a **defasagem máxima aceita** e derivar o TTL dela. Porque: TTL sem critério vira "o que o desenvolvedor lembrou", e a defasagem acumula entre camadas.
5. **DEVE** incluir na chave tudo que muda o conteúdo da resposta: recurso, versão do formato, ambiente, inquilino, usuário quando personalizada, idioma, variante e parâmetros relevantes normalizados. Porque: entrada não chaveada devolve a resposta de um contexto a outro.
6. **DEVE** derivar tenant e usuário da chave a partir de identidade autenticada no servidor, nunca de entrada não confiável (cabeçalho, parâmetro, corpo). Porque: contexto forjado pelo cliente permite ler ou envenenar o cache de outros.
7. **DEVE** autorizar a requisição atual **antes** de devolver dado de cache, inclusive em acerto. Porque: acerto que pula a checagem de acesso ao objeto vaza dados.
8. **DEVE** tratar resposta personalizada, de inquilino ou sensível como **não compartilhável** por padrão em camadas compartilhadas (borda, proxy), liberando apenas com chave por contexto desenhada e revisada. Porque: o erro é silencioso e só aparece quando alguém recebe dado alheio.
9. **DEVE** testar com o **cache vazio e com o cache indisponível** (carga realista), e conhecer o ponto de saturação da origem nessa condição. Porque: se a origem não suporta, o cache é dependência crítica e precisa ser projetado como tal.
10. **DEVE** manter a carga na origem **limitada** quando o cache falha (limite de concorrência, coalescência de misses, descarte de carga, servir valor velho dentro de limite). Porque: sem isso, o cache indisponível derruba a origem e a recuperação trava no estado ruim. Ver [Stampede e modos de falha de cache](./18-stampede-e-modos-de-falha-de-cache.md) e [Resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/).
11. **DEVE** tratar falha do cache (timeout, erro de conexão) como miss com limite de tempo curto, nunca como espera ilimitada nem como erro ao usuário. Porque: o cache protege a origem; ele não pode derrubar o caminho da requisição.
12. **DEVE** versionar o formato dos valores e das chaves e tolerar campos desconhecidos na leitura. Porque: valor gravado por código antigo é lido por código novo, e descartar tudo ao trocar versão gera partida a frio em massa.
13. **DEVE** expor métricas por camada e por categoria de chave: acertos, misses, erros, evicções, latência, carga na origem. Porque: taxa de acerto global esconde categorias inúteis e queda de acerto precede incidentes.
14. **DEVERIA** cachear o que for caro e compartilhável **na camada mais próxima do consumidor em que ainda seja seguro compartilhar e invalidar**. Porque: cada camada mais próxima economiza mais caminho por acerto.
15. **DEVERIA** escolher granularidade pelo ritmo de mudança: separar parte estável de parte volátil, evitando invalidar tudo por causa de um campo e evitando fan-out excessivo por fragmentação. Porque: granularidade define taxa de acerto, custo de invalidação e custo de montagem.
16. **DEVERIA** cachear ausências e erros da origem com TTL próprio e curto. Porque: sem isso, clientes repetem a mesma consulta falha e amplificam a indisponibilidade.
17. **DEVERIA** preferir **cache compartilhado** quando a carga na origem não pode crescer com o tamanho da frota e a coerência entre instâncias importa; preferir **cache em processo** para dado pequeno, quase imutável, em que o hop de rede custa mais que o ganho. Porque: cache local tem carga na origem proporcional ao número de instâncias e partida a frio a cada implantação.
18. **DEVERIA** combinar cache local pequeno na frente do compartilhado quando o compartilhado puder ficar indisponível, com defasagem do local limitada. Porque: o local funciona como amortecedor se o compartilhado cair.
19. **DEVERIA** variar TTLs com um fator aleatório e evitar expiração simultânea de muitos itens. Porque: expiração sincronizada gera rajada de misses. Detalhes em [Stampede e modos de falha de cache](./18-stampede-e-modos-de-falha-de-cache.md).
20. **DEVERIA** declarar o cache como dependência (capacidade, redundância, monitoramento, plano de partida a frio) quando a origem for dimensionada para `(1 - h) * λ`. Porque: dependência acidental produz incidentes sem plano.
21. **EVITAR** cachear dado cuja única cópia está no cache, ou tratar o cache como armazenamento primário sem as garantias de um. Porque: evicção e falha são operações normais do cache.
22. **EVITAR** cachear antes de ter evidência de taxa de acerto relevante, ou manter cache com taxa de acerto baixa. Porque: cache sem acerto soma latência de lookup, complexidade e risco sem benefício.
23. **EVITAR** colocar segredos, identificadores sensíveis ou dados pessoais na chave. Porque: chaves aparecem em logs, métricas e consoles administrativos.
24. **EVITAR** resolver incoerência entre camadas aumentando TTL ou adicionando outra camada. Porque: mais camadas somam defasagens e dificultam saber quem tem o valor velho.
25. **EVITAR** preencher o cache em massa na partida sem controle de ritmo. Porque: pré-carga grande impõe pico à origem justamente quando o sistema sobe.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A origem é lenta ou cara por defeito corrigível (consulta sem índice, N+1, resposta inchada) | Corrija a origem; cache depois, se ainda for necessário | Prossiga para as linhas seguintes |
| Há leitura repetida do mesmo resultado, resultado caro e defasagem tolerável | Adicione cache e meça a taxa de acerto | Não cacheie; reveja a necessidade |
| Cada requisição produz resultado único ou lido uma vez | Não cacheie esse resultado | Cacheie as partes compartilháveis |
| Defasagem aceita é de poucos segundos e a escrita é frequente | Cache com TTL curto ou sem cache, medindo o ganho de coalescer leituras simultâneas | TTL conforme a defasagem aceita |
| Dado exige leitura estritamente atual (saldo para decisão, confirmação de estoque, autorização de alto risco) | Leia da origem; no máximo cacheie partes estáveis. Decisão de autorização só com prazo de revogação curto e invalidação por evento ([17](./17-invalidacao-e-consistencia-de-cache.md), regra 29) | Cache conforme a defasagem aceita |
| Conteúdo público, igual para todos, mudança rara | Borda / proxy reverso, TTL longo, URL versionada | Camadas mais internas |
| Resposta depende de usuário, inquilino ou permissão | Chave com o contexto e autorização por requisição; cache privado ou de aplicação; nunca borda compartilhada sem chave por contexto | Cache compartilhado normal |
| Dado pequeno, quase imutável, lido em toda requisição | Cache em processo com atualização periódica | Cache distribuído |
| Frota grande; coerência entre instâncias importa; carga na origem não pode crescer com a frota | Cache distribuído | Cache em processo |
| Cache distribuído pode ficar indisponível sem derrubar a origem | Falha tratada como miss com limites de carga | Torne o cache redundante e proteja a origem (limite, valor velho, descarte) |
| A origem não suporta a carga com o cache vazio | Trate o cache como dependência crítica: capacidade, redundância, aquecimento, limite de carga | Mantenha como otimização e monitore |
| Taxa de acerto de uma categoria de chaves é baixa de forma sustentada | Remova ou reformule a chave/granularidade da categoria | Mantenha |
| Mudança no padrão de chaves (nova versão, novo parâmetro) | Valide a taxa de acerto antes e depois; considere aquecimento gradual | Libere normalmente |

> Nota (posição minoritária): parte da literatura de escala (por exemplo, regras de escalabilidade de web) recomenda cachear de forma agressiva em todas as camadas desde o início. A posição dominante em engenharia de confiabilidade é mais cautelosa: cada camada adiciona defasagem, modos de falha e dependência oculta, então o cache deve ser justificado por ganho mensurável e testado com a camada desligada. Este tópico adota a segunda posição.

> Nota (posição minoritária): alguns operadores de grande escala aceitam servir dado velho de propósito para proteger a origem e tratam "probabilidade de ler dado velho" como parâmetro a ajustar, como a latência. É válido quando a defasagem é definida por tipo de dado e monitorada; não é válido para dado que exige leitura atual.

## Checklist

**Ao planejar**

- [ ] Há medida de latência, carga e custo da origem, e a origem já foi otimizada no que for corrigível.
- [ ] A distribuição de acesso por chave foi estimada (concentração, repetição) e a taxa de acerto esperada foi calculada.
- [ ] A defasagem máxima aceita por tipo de dado está escrita e o TTL deriva dela.
- [ ] A camada de cada dado foi escolhida pela regra de colocação (mais próxima que ainda seja segura de compartilhar e invalidar).
- [ ] A chave inclui recurso, versão de formato, ambiente, contexto (inquilino/usuário/idioma/variante) e parâmetros normalizados; não inclui segredo.
- [ ] Respostas personalizadas ou sensíveis têm chave por contexto e não passam por camada compartilhada sem isso.
- [ ] Está definido o que o sistema faz com cache vazio e com cache indisponível, com limite de carga na origem.
- [ ] Está declarado se o cache é otimização ou dependência; se dependência, há capacidade, redundância e plano de partida a frio.
- [ ] A granularidade foi escolhida (fan-out aceitável, partes estáveis separadas das voláteis).
- [ ] Estão previstas as métricas por camada e por categoria de chave, com alarmes.

**Ao revisar**

- [ ] A taxa de acerto real, por categoria de chave, justifica o cache; categorias abaixo do limite foram removidas.
- [ ] Teste de carga com cache vazio e com cache desligado foi executado e a origem sobreviveu ou degrada de forma controlada.
- [ ] Teste cruzado: o mesmo recurso pedido por usuários/inquilinos distintos nunca devolve dado do outro.
- [ ] Autorização é verificada a cada requisição, inclusive nos acertos.
- [ ] Erro do cache é tratado como miss com timeout curto, sem espera ilimitada.
- [ ] Nenhum dado existe só no cache; reconstruir da origem é possível.
- [ ] Mudança de formato de valor ou chave não esvazia o cache de uma vez.
- [ ] TTLs não expiram em bloco; há variação.
- [ ] A razão carga_origem / λ é observada e não cresce sem mudança de tráfego.
- [ ] Cada camada tem dono e política de invalidação documentada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cache adicionado como primeira resposta a "está lento", sem perfil da origem | Perfilar a origem; corrigir consulta, índice ou N+1; cachear só o que sobrar |
| Taxa de acerto global alta, mas uma categoria grande de chaves com acerto próximo de zero | Medir por categoria; remover o cache dela ou mudar chave/granularidade |
| A origem só funciona com o cache cheio; incidente após implantação ou queda do cache | Tratar como dependência: limite de carga, coalescência, valor velho controlado, aquecimento, teste com cache vazio |
| Chave `usuário:id` ausente em resposta personalizada; usuário vê dado de outro | Incluir contexto na chave, derivar do servidor, autorizar por requisição, teste cruzado |
| Tenant/usuário na chave vem de cabeçalho ou parâmetro do cliente | Derivar de identidade autenticada no servidor |
| Resposta autenticada cacheada em camada compartilhada por padrão | Padrão não compartilhável; liberar só com chave por contexto revisada |
| Token de sessão ou dado pessoal na chave | Substituir por identificador interno estável |
| Chave com timestamp ou parâmetro irrelevante: cada requisição cria chave nova | Normalizar a chave; remover parâmetros que não afetam o conteúdo (após confirmar) |
| Cache usado como armazenamento primário de estado | Persistir na origem; cache só como cópia |
| TTL único para todos os dados, ou TTL "grande por via das dúvidas" | TTL por tipo de dado, derivado da defasagem aceita |
| Vários itens expiram no mesmo instante e geram rajada de misses | Variar TTL; ver [Stampede e modos de falha de cache](./18-stampede-e-modos-de-falha-de-cache.md) |
| Camadas de cache empilhadas e ninguém sabe qual serviu o valor velho | Documentar camadas, donos e TTLs; expor idade do item; reduzir camadas desnecessárias |
| Falha do cache vira erro 5xx ou espera sem limite | Tratar como miss com timeout curto e limite de carga |
| Cache local por instância "resolve" o problema, mas a carga na origem cresce com a frota | Cache compartilhado ou camada local pequena na frente de compartilhado |
| Valor de formato antigo derruba o código novo ao ser lido | Versionar formato e tolerar campos desconhecidos |
| Cache justificado por "parece mais rápido" sem números | Comparar latência média, p99 e carga na origem com e sem cache |

## Exemplo agnóstico

Leitura de um perfil de cliente com cache compartilhado e cache local pequeno, chave por contexto, falha como miss e carga limitada na origem:

```
const FORMATO = "v3"
const TTL_BASE = 300 s; const JITTER = 0.2            // 300 s ± 20%
const TTL_AUSENTE = 30 s                              // cache de "não existe"
const IDADE_MAXIMA = 900 s                            // teto declarado para servir vencido; é o TTL físico da entrada
const LIMITE_ORIGEM = semáforo(max = 50)              // por instância: a origem recebe até instâncias × 50

função chave_perfil(ctx, id):
    // ctx vem de identidade autenticada no servidor, nunca do cliente
    retornar juntar(":", [AMBIENTE, FORMATO, ctx.inquilino, "perfil", id, ctx.idioma])

função ler_perfil(ctx, id):
    autorizar(ctx, "ler", "perfil", id)               // antes de qualquer cache
    k = chave_perfil(ctx, id)

    v = cache_local.obter(k)
    se v existe: métrica("hit", camada="local"); retornar ou_nao_encontrado(v)

    // ACERTO(valor) | FALTA(ficha, vencido ou nulo) | FALHA (erro, timeout: segue como miss, sem ficha)
    r = cache_compartilhado.obter(k, timeout = 20 ms)
    se r é ACERTO:
        cache_local.gravar(k, r.valor, ttl = 10 s)    // até 10 s de defasagem a mais; o local não tem ficha
        métrica("hit", camada="compartilhado"); retornar ou_nao_encontrado(r.valor)
    métrica(r é FALHA ? "erro" : "miss", camada="compartilhado")

    lido_em = agora()                                 // idade conta do início da leitura, não da gravação
    se não LIMITE_ORIGEM.tentar_adquirir(espera = 50 ms):
        se r é FALTA e r.vencido existe e idade(r.vencido) <= IDADE_MAXIMA:
            retornar ou_nao_encontrado(r.vencido.valor)   // degradação controlada
        lançar ServiçoOcupado                             // descarta carga em vez de saturar a origem

    tentar:
        v = origem.buscar_perfil(id)                  // fonte autoritativa, com prazo
    finalmente:
        LIMITE_ORIGEM.liberar()

    // preenchimento condicional: rejeitado se uma escrita invalidou k desde o miss (ver 17, regra 5)
    se r é FALTA:
        se v é nulo: cache_compartilhado.gravar_com_ficha(k, AUSENTE, r.ficha, lido_em, ttl = ttl_fisico = TTL_AUSENTE)
        senão:       cache_compartilhado.gravar_com_ficha(k, v, r.ficha, lido_em,
                         ttl = TTL_BASE * aleatório(1 - JITTER, 1 + JITTER), ttl_fisico = IDADE_MAXIMA)
    se v é nulo: lançar NãoEncontrado
    cache_local.gravar(k, v, ttl = 10 s)
    retornar v

função ou_nao_encontrado(v):                          // o sentinela nunca sai do cache como se fosse perfil
    se v é AUSENTE: lançar NãoEncontrado
    retornar v

// escrita: grava na origem, depois apaga k no compartilhado (o apagar anula a ficha e remove o vencido);
// falha ao apagar é registrada e repetida, e até lá o teto é o TTL (ver 17, regra 10)
```

Cálculo de dimensionamento associado:

```
λ = 2000 req/s; h_local = 0,60; h_compartilhado = 0,90 (do que passa); capacidade da origem = 150 req/s
carga na origem = 2000 × (1 - 0,60) × (1 - 0,90) = 80 req/s      -> cabe (150)
com o cache compartilhado indisponível: 2000 × 0,40 = 800 req/s  -> excede 150 em 5,3 vezes
=> sem o compartilhado a origem satura: ele é dependência crítica.
   Opções: redundância do cache, valor velho controlado, descarte de carga (limite de 50 concorrentes),
   ou dimensionar a origem para o caso sem cache.
```

Teste cruzado que deve existir:

```
teste "sem vazamento entre inquilinos":
    ctxA = contexto(inquilino = "A", usuário = "u1"); ctxB = contexto(inquilino = "B", usuário = "u2")
    ler_perfil(ctxA, "p1")                            // aquece o cache
    esperar ler_perfil(ctxB, "p1") lançar AcessoNegado ou devolver o perfil do inquilino B
    esperar chave_perfil(ctxA, "p1") != chave_perfil(ctxB, "p1")
```

## Referências

**Livros**

- Martin L. Abbott, Michael T. Fisher, *Scalability Rules: 50 Principles for Scaling Web Sites*, cap. 6 "Use Caching Aggressively" (caches de página, de objeto, de aplicação, distribuído, borda e cabeçalhos de expiração) — https://ptgmedia.pearsoncmg.com/images/9780321753885/samplepages/0321753887.pdf — embasa: existência e escopo das regras de cache por camada (amostra oficial da editora: sumário, prefácio e índice; o corpo do capítulo 6 não consta na amostra aberta e foi citado por conhecimento consolidado, confirmado pelas fontes abertas abaixo) — (não aberto: capítulo 6 citado por conhecimento consolidado).

**Artigos/papers**

- Lee Breslau, Pei Cao, Li Fan, Graham Phillips, Scott Shenker, *Web Caching and Zipf-like Distributions: Evidence and Implications* (INFOCOM 1999) — https://pages.cs.wisc.edu/~cao/papers/zipf-implications.html (seções abertas: https://pages.cs.wisc.edu/~cao/papers/zipf-implication/node4.html, https://pages.cs.wisc.edu/~cao/papers/zipf-implication/node5.html, https://pages.cs.wisc.edu/~cao/papers/zipf-implication/node6.html) — embasa: crescimento logarítmico da taxa de acerto com o tamanho do cache e com o número de requisições sob popularidade Zipf; efeito das modificações de documentos sobre a taxa de acerto.
- Rajesh Nishtala et al., *Scaling Memcache at Facebook* (NSDI 2013) — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: cache de consulta sob demanda ao lado do armazenamento (leitura, depois preenchimento; escrita e depois remoção por ser idempotente); cache como não autoritativo; protocolo de concessão (lease) contra leituras defasadas e rajadas (pico de 17 mil para 1,3 mil consultas/s no banco); pool de reserva (cerca de 1% dos servidores) que protege a origem de falhas de nós; pools separados por rotatividade e custo de miss; probabilidade de ler dado velho tratada como parâmetro; aquecimento de cluster frio.

**Blogs**

- Marc Brooker, *Caches, Modes, and Unstable Systems* — https://brooker.co.za/blog/2021/08/27/caches.html — embasa: comportamento modal, estado ruim persistente (metaestabilidade), cache como dependência crítica e não como otimização, suposições de localidade e de distribuição não uniforme de chaves.
- AWS Builders' Library, *Caching challenges and strategies* — https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies — embasa: quando não cachear, cache local × externo, comportamento modal e dependência, coalescência de requisições, cache de erros com TTL próprio, segurança de caches (criptografia, envenenamento, canal lateral por tempo), versionamento de formato, métricas de monitoramento.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Caching guidance* — https://learn.microsoft.com/en-us/azure/architecture/best-practices/caching — embasa: cache privado × compartilhado; decidir o que cachear (leitura frequente, escrita rara); cache como armazenamento transitório que pode desaparecer; granularidade parcial de entidades; cache local como amortecedor do compartilhado; não criar dependência crítica do serviço de cache; falha do cache sobrecarregando a origem.
- OWASP, *Web Cache Security Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Web_Cache_Security_Cheat_Sheet.html — embasa: projeto de chaves (versionadas e com inquilino/usuário derivados de contexto autenticado, sem segredos), entradas não chaveadas, caches de aplicação que vazam dados sem cache HTTP, autorização antes de devolver dado de cache, teste cruzado entre usuários e inquilinos.
