---
assunto: escalabilidade-e-performance
topico: politicas-de-evicao-e-dimensionamento-de-cache
resumo: Como escolher a política de substituição e de admissão de um cache, estimar o tamanho necessário a partir do conjunto de trabalho e da curva de taxa de acerto, e medir se política e tamanho servem à carga real.
quando_ler: ao definir o limite de memória de um cache, ao escolher ou trocar a política de evicção, ao investigar taxa de acerto baixa com cache cheio, ou ao cachear itens de tamanhos muito diferentes.
relacionados: [escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/08-eficiencia-de-processamento-e-memoria, escalabilidade-e-performance/24-capacity-planning, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho]
---
# Políticas de evicção e dimensionamento de cache

## Conceitos

**Problema.** Um cache tem capacidade finita e o universo de chaves não. Quando cheio, cada inserção exige decidir quem sai (política de substituição ou evicção) e, em políticas modernas, se o recém-chegado merece entrar (política de admissão). A qualidade dessas duas decisões, mais o tamanho total, determina a taxa de acerto. Todo o resto (latência média, carga no backend, custo) deriva dela.

**Vocabulário mínimo.**

- **Taxa de acerto** (*hit ratio*) = acertos / acessos. **Taxa de erro** = 1 − acerto. A carga no backend é proporcional à taxa de **erro**, não à de acerto: subir de 95% para 97,5% de acerto corta pela metade o tráfego ao backend.
- **Taxa de acerto por bytes** (*byte hit ratio*): fração dos bytes servidos pelo cache. Difere da taxa por objetos quando os itens têm tamanhos diferentes.
- **Evicção**: remoção forçada por falta de espaço. **Expiração**: remoção por fim de validade (TTL). **Invalidação**: remoção por mudança da fonte (ver [17](./17-invalidacao-e-consistencia-de-cache.md)). São mecanismos distintos, com contadores distintos; confundi-los impede o diagnóstico.
- **Conjunto de trabalho** (*working set*): conjunto de itens distintos que a carga reacessa dentro de uma janela de interesse. Se cabe no cache, quase todo acesso a ele é acerto; se não cabe, a política decide quem perde.
- **Distância de reuso** (*reuse distance*, ou distância de pilha): número de itens distintos acessados entre dois acessos ao mesmo item. Um acesso é acerto em um cache LRU de capacidade C se e somente se sua distância de reuso for menor que C. Primeiros acessos têm distância infinita.
- **Curva de taxa de erro por tamanho** (*miss ratio curve*, MRC): taxa de erro em função da capacidade. É o instrumento central de dimensionamento.
- **Item de acesso único** (*one-hit wonder*): objeto inserido e nunca reacessado antes de sair. Em traços de produção, a fração mediana de objetos de acesso único é cerca de 26% no traço inteiro, mas sobe para cerca de 72% em janelas que cobrem 10% dos objetos distintos. Com cache pequeno em relação ao universo, a maior parte do que entra é lixo e ocupa espaço até sair.
- **Política ótima (Bélády)**: remove o item cujo próximo uso é mais distante. Exige conhecer o futuro, serve de limite superior em simulação.
- **Política de admissão**: filtro que decide se o item que acabou de ser lido do backend entra no cache, comparando-o com o candidato a ser removido. **Política de evicção**: escolhe a vítima. Separá-las é o ganho conceitual das políticas modernas.

**Famílias de política.**

| Família | Ideia | Custo por acesso | Ponto forte | Ponto fraco |
|---|---|---|---|---|
| FIFO | Remove o mais antigo na inserção | O(1), sem trabalho no acerto | Simples, sem lock no acerto | Ignora reuso; pode sofrer a anomalia de Bélády |
| Aleatória | Remove item sorteado | O(1), sem metadado | Sem estado; resiste a laços maiores que o cache | Não explora localidade |
| LRU | Remove o menos recentemente usado | O(1), mas reordena a lista no acerto (lock ou buffer) | Bom para localidade temporal; propriedade de pilha (mais capacidade nunca piora) | Poluição por varreduras; promoção no acerto limita concorrência |
| Relógio (CLOCK) / segunda chance | LRU aproximado: bit de referência e ponteiro circular | O(1), só marca bit no acerto | Barato; usado em sistemas operacionais | Mesma fraqueza de LRU contra varreduras |
| LFU | Remove o menos frequentemente usado | Contador por item; heap ou buckets | Ótimo para distribuição estável e enviesada | Itens antigos populares nunca saem; novos são removidos cedo; precisa envelhecimento |
| LRU segmentado (SLRU) | Probatório + protegido: acerto promove | O(1) | Itens de acesso único saem pela região probatória | Tamanho do protegido é parâmetro dependente da carga |
| 2Q | Fila FIFO de entrada + fila LRU + fantasma | O(1) | Barato, resiste a varredura | Fila de entrada grande (cerca de 25%) e parâmetros |
| LRU-K | Usa a K-ésima referência mais recente | O(log N) clássico | Distingue reuso real de acesso único | Custo e histórico por item |
| ARC | Duas listas (recência e frequência) com listas fantasma; parâmetro de balanceamento se ajusta sozinho | O(1) | Autoajustável, resistente a varredura | Mantém diretório de 2× a capacidade em chaves; histórico extra; historicamente sob patente |
| LIRS | Ordena por recência entre reusos | Estrutura complexa | Muito eficiente em muitos traços | Complexa; fila pequena de entrada falha em alguns padrões |
| W-TinyLFU (admissão + evicção) | Janela LRU pequena, região principal segmentada, filtro de frequência decide a admissão | O(1) com sketch | Taxa de acerto próxima do ótimo em muitos traços; sem chaves fantasma | Sketch e metadados; exige adaptação da janela para cargas de rajada |
| S3-FIFO | Três filas FIFO: pequena (~10%), principal (~90%), fantasma só de chaves; contador de 2 bits | O(1), acerto só incrementa contador | Menor taxa de erro média em grande corpus de traços; escala com threads | Falha quando o segundo acesso a um objeto chega depois que ele já saiu da fila pequena |
| SIEVE | FIFO único, bit de visita, ponteiro que remove o não visitado | O(1) | Muito simples; boa em cargas de cache web | Não resiste a varreduras |

**Por que tanta política.** Nenhuma domina todas as cargas. As diferenças práticas dependem do padrão de acesso, do tamanho do cache em relação ao conjunto de trabalho e do custo por operação (concorrência no caminho de acerto, memória de metadados).

**Padrões de acesso e o que quebram.**

- *Enviesado estável* (poucos itens muito quentes, cauda longa): frequência vence recência; LFU com envelhecimento e admissão por frequência ganham.
- *Recência e rajadas* (itens novos recebem vários acessos curtos e esfriam): LRU e janela de recência ganham; filtro de frequência puro rejeita o item novo antes que ele acumule contagem.
- *Varredura* (leitura sequencial única de muitos itens): enche o cache de itens de acesso único e expulsa o conjunto quente em LRU. SLRU, 2Q, ARC, S3-FIFO e admissão por frequência limitam o dano.
- *Laço maior que o cache* (acesso cíclico a N > C itens): LRU e FIFO ficam com taxa de acerto próxima de zero porque cada item sai imediatamente antes de ser reusado; política aleatória ou frequência mantêm fração do laço.
- *Mudança de fase* (a carga troca de conjunto quente): frequência sem envelhecimento retém o conjunto morto; recência se adapta rápido; ARC e janelas adaptativas buscam equilibrar.
- *Acesso único dominante* (cache pequeno, universo grande): decisão de demoção rápida importa mais que a precisão da recência.

**Admissão × evicção.** Em política só de evicção, todo erro de leitura insere o item novo, o que obriga remover alguém. Se o item novo for de acesso único, o cache troca um item possivelmente valioso por um inútil. Com admissão, o candidato só entra se sua frequência histórica estimada superar a da vítima. Em cargas enviesadas, esse filtro costuma render mais taxa de acerto do que trocar LRU por outra política de evicção.

**Filtro de frequência compacto (TinyLFU).**

- Estima a frequência de acesso de uma grande amostra recente de chaves com sketch de contagem (vários contadores pequenos indexados por hash). A frequência é estimada para chaves que já saíram, sem guardá-las.
- **Frescor**: a cada W incrementos (W = tamanho da amostra), divide todos os contadores por 2 (*reset*). Esquece o passado em custo amortizado constante e aumenta a acurácia dos itens frequentes.
- **Contadores pequenos**: para cache de capacidade C, só interessa saber se o candidato é mais popular que a vítima; basta limitar o contador a W/C. Com W/C = 8, 3 bits por contador bastam.
- **Porteiro** (*doorkeeper*): filtro de Bloom à frente do sketch; a primeira ocorrência de uma chave só marca o bit, e só a segunda vai ao sketch. Evita gastar contadores multibit com a cauda de acessos únicos. É zerado no reset.
- **W-TinyLFU**: o filtro puro erra em cargas de rajadas esparsas porque o item novo não tem frequência. A correção é uma janela LRU pequena (na descrição original, 1% da capacidade) por onde todo item novo entra sem filtro; a vítima da janela disputa com a vítima da região principal (segmentada, com cerca de 80% protegida), e o filtro decide quem fica. O tamanho da janela pode ser ajustado em tempo de execução por busca local (*hill climbing*) sobre a taxa de acerto amostrada: janela maior favorece recência; menor favorece frequência.
- **Custo de memória**: da ordem de 8 bytes por entrada para o sketch manter acurácia. ARC precisa de cerca de 2× a capacidade em chaves de histórico; LIRS atinge eficiência máxima com cerca de 3×.
- **Segurança**: hashes previsíveis permitem a um atacante provocar colisões no sketch e bloquear admissões legítimas. Mitigação: admitir aleatoriamente uma pequena fração de candidatos rejeitados com frequência moderada, e degradar buckets colididos para estrutura balanceada.

**Evicção por amostragem.** Manter uma lista LRU exata custa dois ponteiros por item e um lock global. Alternativa: ao precisar de espaço, sortear N itens, calcular a "idade" ou a frequência de cada um e remover o pior da amostra; manter um pequeno *pool* de melhores candidatos entre rodadas melhora o resultado. Amostras pequenas (da ordem de 5) já dão aproximação útil; amostras maiores (da ordem de 10) aproximam LRU exato ao custo de CPU. Em acesso enviesado por lei de potência a diferença para LRU exato é mínima. Frequência pode ser aproximada com contador probabilístico de poucos bits (contador de Morris) com decaimento periódico, para o conjunto quente poder mudar.

**Evicção × expiração.**

- Expiração remove por tempo, evicção por falta de espaço. TTL bem escolhido faz muitas chaves expirarem antes de pressionar a memória; TTL curto demais derruba a taxa de acerto sem que a política seja culpada.
- Item expirado ainda ocupa espaço até ser reclamado. Estratégias: remoção preguiçosa no acesso, varredura periódica, roda de temporizadores hierárquica. Sem reclamação ativa, o cache enche de mortos e evicta vivos.
- Atribuir TTL a cada item custa memória de metadados. Políticas que só consideram itens com TTL misturam cache e dados persistentes na mesma instância; separar as instâncias é preferível.
- Diagnóstico: evicções altas e acertos baixos sugerem política ou tamanho errado; evicções baixas e expirações altas sugerem TTL curto demais.

**Dimensionamento.**

- A taxa de acerto cresce com a capacidade com retornos decrescentes em cargas enviesadas, mas a curva pode ter **joelhos e degraus**: dobrar o cache pode mudar pouco ou muito. Heurísticas (por exemplo "10% do banco") não capturam o perfil de localidade temporal.
- Para política LRU, a MRC sai de um histograma de distâncias de reuso: para cada acesso, calcular a profundidade do item na pilha de recência, contar no histograma e levá-lo ao topo. A taxa de erro para capacidade C é a fração de acessos com distância ≥ C. O algoritmo clássico custa O(N·M) em tempo e O(M) em espaço (N acessos, M itens distintos) e desce a O(N log M) com árvore balanceada; ainda é pesado para produção.
- **Amostragem espacial**: escolher por hash determinístico uma fração R das chaves (por exemplo 0,1%), calcular a MRC só sobre elas e reescalar as distâncias por 1/R. Com R pequeno, o erro médio absoluto relatado fica abaixo de 0,02 na taxa de erro, com memória até quatro ordens de grandeza menor. Vale para LRU; políticas mais complexas podem ser simuladas com um cache em escala reduzida (capacidade × R) sobre o mesmo fluxo amostrado.
- Para distribuição enviesada com expoente s sobre N itens, o acerto de um cache ideal por frequência com C itens é aproximadamente H(C,s)/H(N,s), com H(k,s) = Σ i^(−s), i de 1 a k. Serve de primeira estimativa antes de ter traço real.
- Regra de campo: se um subconjunto quente cabe no cache e responde por 75% dos acessos, espere taxa de acerto perto de 75%; resultado bem abaixo indica política errada, TTL curto ou subdimensionamento.

**Cache pequeno demais.**

- Itens saem antes de serem reusados: o cache vira filtro ineficaz que paga o custo de escrever e remover sem ganhar acertos.
- Em laço ou varredura maior que o cache, LRU e FIFO caem para perto de zero de acerto (*thrashing*), com taxa de evicção quase igual à taxa de inserção.
- Política com admissão por frequência pode rejeitar itens que só aparecem duas vezes perto um do outro; política com fila de entrada pequena (S3-FIFO, 2Q, LIRS) falha no segundo acesso se ele chegar depois que o objeto saiu da fila, e isso importa sobretudo com cache muito pequeno (milhares de objetos).
- Efeito sistêmico: o backend recebe a carga inteira, a latência de cauda sobe e surgem rajadas coordenadas (ver [18](./18-stampede-e-modos-de-falha-de-cache.md)).
- Monotonicidade não é garantida: LRU tem propriedade de pilha (mais capacidade nunca reduz acertos), mas FIFO e algumas outras políticas podem ter taxa de acerto que cai quando a capacidade sobe (anomalia de Bélády). Em simulações com acesso aleatório e distribuição enviesada o fenômeno é raro (menos de 0,2% dos casos) e pequeno, mas explica MRCs não monotônicas e impede extrapolar de dois pontos.

**Itens de tamanhos muito diferentes.**

- Limite por **contagem** de itens trata um objeto de 100 bytes e um de 10 MB como iguais: a memória real oscila e estoura. Limite por **custo** (peso por item, tipicamente bytes) é o limite correto quando os tamanhos variam.
- O peso é calculado na criação ou atualização do item e é estático depois; precisa refletir memória real, não só o *payload* (ver estimativa abaixo).
- Para admitir um item grande, a política precisa remover muitos pequenos; um item grande que não será reusado pode apagar centenas de itens úteis. A taxa de acerto por objetos e a por bytes divergem: otimizar uma não otimiza a outra. Definir qual métrica importa (custo de erro por objeto ou por byte).
- Em algumas implementações o peso não participa da escolha da vítima (a política escolhe por recência e frequência e só então desconta o peso). Itens grandes devem ser tratados explicitamente: teto de tamanho por item, não cachear acima de uma fração da capacidade, ou cache separado por classe de tamanho.
- **Fragmentação em alocadores por classes de tamanho**: itens são arredondados ao bloco da classe mais próxima, e a sobra é desperdício; páginas atribuídas a uma classe podem ficar presas a ela, de modo que uma carga que muda de distribuição de tamanhos deixa uma classe sem espaço enquanto outra sobra. Cada classe tem sua própria lista de evicção, então o cache se comporta como vários caches pequenos independentes e a evicção ocorre em uma classe mesmo com memória livre em outra. Monitorar por classe, não só no total.

**Estimativa de memória por item.**
`memória_item = chave + valor_serializado + cabeçalho_do_item + metadados_da_política + arredondamento_do_alocador + estrutura_do_índice`

- Cabeçalho do item: dezenas de bytes (ponteiros, tempos, contadores, versão); acrescente o custo por TTL e por contador de frequência.
- Índice (tabela hash) e buffers por conexão somam alguns por cento acima do limite configurado.
- Sketch de frequência: cerca de 8 bytes por entrada; listas fantasma: só chaves, de 1× a 2× a capacidade de entradas conforme a política.
- Em linguagens com objetos gerenciados, cada objeto tem cabeçalho e alinhamento; chave e valor boxed multiplicam o custo.
- Memória usada por replicação e persistência (buffers de propagação) pode não entrar na conta do limite; deixar folga. Uma operação que insere muito de uma vez pode ultrapassar temporariamente o limite por larga margem.
- **Medir, não calcular**: encher o cache com amostra real de itens e comparar memória do processo com a soma dos *payloads*. A razão (fator de sobrecarga) entra na fórmula de dimensionamento.

**Cache local e coletor de lixo.**

- Entradas de longa vida em cache em processo migram para as gerações antigas do coletor; o tempo de pausa e o custo de marcação crescem com o conjunto vivo. Um cache grande em memória gerenciada tensiona a folga do processo.
- Cada evicção, atualização e embrulho de entrada gera lixo de vida curta; estruturas de buffer de tamanho fixo e anéis reduzem esse lixo.
- Referências fracas ou brandas ao coletor como mecanismo de evicção têm custo de desempenho e comparam por identidade; limite explícito por contagem ou peso é preferível.
- Cache grande: avaliar armazenar valores serializados ou fora do heap, ao custo de (des)serialização por acesso. Dimensionar o cache local como fração do heap, nunca como "o que sobrar".
- Cada instância mantém seu próprio cache local: N instâncias duplicam o conjunto quente e a capacidade efetiva de itens distintos é menor que N × C. Ver [20](./20-cache-distribuido.md) e [08](./08-eficiencia-de-processamento-e-memoria.md).

**Fora deste tópico.** Buffer pool e cache de páginas de banco: ver [../banco-de-dados/INDICE.md](../banco-de-dados/INDICE.md). Topologia e particionamento de cache distribuído: [20](./20-cache-distribuido.md). Custo financeiro de memória: [../custo-e-eficiencia/](../custo-e-eficiencia/). Gerência de memória do processo em geral: [08](./08-eficiencia-de-processamento-e-memoria.md).

## Regras

1. **DEVE** limitar o cache por custo (bytes estimados) quando os tamanhos dos itens variam mais que uma ordem de grandeza, e por contagem só quando são homogêneos. Porque: limite por contagem permite que poucos itens grandes consumam a memória e estourem o processo.
2. **DEVE** estimar a memória real por item (chave, valor, cabeçalho, metadados da política, arredondamento) medindo com amostra real. Porque: a soma de *payloads* subestima o uso de forma sistemática, e o limite configurado vira ficção.
3. **DEVE** deixar folga de memória além do limite do cache para índice, buffers de replicação ou persistência, picos de inserção e coletor de lixo. Porque: o limite em geral cobre só os dados, e inserções grandes ultrapassam o limite temporariamente.
4. **DEVE** dimensionar a partir do conjunto de trabalho e de uma curva de taxa de erro (medida ou estimada), não de percentual fixo do banco. Porque: o ganho marginal por byte varia por ordens de grandeza conforme a localidade da carga.
5. **DEVE** definir a taxa de acerto alvo em termos de carga no backend (taxa de erro × tráfego) e do que o backend suporta. Porque: de 95% para 97,5% o tráfego ao backend cai pela metade, e é ele que define o dimensionamento.
6. **DEVE** medir separadamente acertos, evicções e expirações (por classe de chave e, se houver, por classe de tamanho). Porque: sem a separação não se distingue política ruim, cache pequeno e TTL curto.
7. **DEVE** tratar cargas com varredura (jobs em lote, rastreadores, exportações) fora do cache compartilhado ou com política resistente a varredura. Porque: uma única varredura expulsa o conjunto quente em LRU puro.
8. **DEVE** usar política com envelhecimento quando usar frequência. Porque: contagem sem decaimento retém indefinidamente itens que já esfriaram.
9. **DEVERIA** adotar por padrão uma política que combine admissão ou demoção rápida com recência e frequência (classe W-TinyLFU ou S3-FIFO) quando houver implementação madura disponível e a carga for enviesada. Porque: ganham de LRU em corpora amplos de traços e resistem a varreduras e a itens de acesso único.
10. **DEVERIA** aceitar LRU (ou aproximação por amostragem) como padrão quando a carga for dominada por recência, o cache for grande em relação ao conjunto de trabalho ou não houver implementação confiável de política melhor. Porque: LRU é bem entendido e a diferença para as modernas tende a ser pequena nesse regime.
11. **DEVERIA** preferir políticas sem trabalho de reordenação no acerto (relógio, famílias FIFO com contador, buffers de leitura) em cache local muito concorrente. Porque: promoção em LRU exige lock ou fila e limita a escalabilidade em muitas threads.
12. **DEVERIA** impor teto de tamanho por item e recusar itens acima dele. Porque: um item enorme expulsa muitos pequenos e raramente se paga.
13. **DEVERIA** reservar cache separado por classe de dado (valores grandes × pequenos, efêmeros × persistentes, tenant crítico × demais). Porque: políticas, tamanhos e TTLs diferentes se contaminam em instância única.
14. **DEVERIA** validar a política candidata por simulação de reprodução de traço real antes de trocá-la em produção. Porque: o ranking de políticas muda com a carga e com a razão tamanho/universo.
15. **DEVERIA** manter limites de cache redimensionáveis em tempo de execução e testar em produção com mudança gradual. Porque: o tamanho ótimo se descobre com dados, e ajuste exige poder alterar sem reiniciar.
16. **EVITAR** implementar política própria de evicção. Porque: detalhes de concorrência, envelhecimento e proteção contra colisões são difíceis; usar biblioteca madura.
17. **EVITAR** extrapolar a taxa de acerto de um tamanho para outro por regra de três. Porque: a MRC tem joelhos, degraus e, em certas políticas, trechos não monotônicos.
18. **EVITAR** misturar dados que não podem ser perdidos com dados descartáveis na mesma instância sujeita a evicção. Porque: política que protege parte do conjunto pode deixar o cache sem como liberar memória e passar a rejeitar escritas.
19. **EVITAR** depender de referências fracas ou brandas do coletor de lixo como mecanismo principal de limite. Porque: o comportamento depende do coletor, é opaco e custa desempenho.
20. **EVITAR** afinar parâmetros (tamanho de amostra, janela, decaimento) sem medir efeito sobre taxa de acerto e CPU. Porque: valores padrão foram validados em cargas amplas e mudanças cegas costumam piorar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Acesso enviesado estável (poucos itens quentes) e cache bem menor que o universo | Política com admissão por frequência e janela de recência (classe W-TinyLFU) | LRU com amostragem se não há implementação madura |
| Muitos itens de acesso único, cache pequeno em relação ao universo, ou muitas threads no acerto | Fila pequena de entrada com demoção rápida (classe S3-FIFO) | Política segmentada (SLRU, 2Q) |
| Carga sem conhecimento prévio e variando entre fases | Política autoajustável (ARC ou janela adaptativa) | LRU e revisar quando a carga estabilizar |
| Varreduras ocasionais compartilhando cache com tráfego interativo | Política resistente a varredura ou isolar a varredura em cache separado | Marcar leituras de varredura para não promover ou não inserir |
| Laço de acesso cíclico maior que o cache | Aumentar o cache até o laço caber, ou política aleatória/frequência | Não cachear esse acesso |
| Tamanhos de itens variam muito | Limite por peso, teto por item e, se necessário, caches por classe de tamanho | Limite por contagem apenas se homogêneo |
| Alocador por classes de tamanho com evicção em classe específica | Reequilibrar classes, ajustar granularidade das classes ou separar por tamanho | Aumentar total e aceitar desperdício |
| Evicções altas e acertos baixos | Medir MRC e shadow de 2× tamanho; aumentar cache ou trocar política conforme o resultado | Se MRC é plana, cachear menos (não vale a pena) |
| Evicções baixas e expirações altas | Revisar TTL e a escolha de chaves com TTL | Investigar invalidação em excesso (ver [17](./17-invalidacao-e-consistencia-de-cache.md)) |
| Cache local grande em memória gerenciada | Limitar a fração do heap; medir pausa do coletor; considerar valores serializados ou fora do heap | Mover o excedente para cache distribuído ([20](./20-cache-distribuido.md)) |
| Taxa de acerto alvo definida, sem traço | Estimar por distribuição enviesada (H(C,s)/H(N,s)), dimensionar com folga e medir | Com traço, MRC por amostragem espacial |
| Acerto precisa ser monotônico no tamanho (planejamento de capacidade) | Política com propriedade de pilha (LRU) ou validar por simulação | Aceitar pequenas irregularidades de políticas não pilha |
| Memória de replicação ou persistência divide o nó com o cache | Subtrair folga do limite do cache | Monitorar o excedente real e ajustar |

> Nota (posição minoritária 1): a documentação de um cache em memória amplamente usado recomenda LRU como padrão quando não há motivo para outra política e atesta que a aproximação por amostragem é praticamente equivalente ao LRU exato sob lei de potência. A literatura mais recente (admissão por frequência, filas FIFO com demoção rápida) mostra ganho consistente sobre LRU, em especial com caches pequenos e itens de acesso único. Adote a posição dominante da literatura para cargas enviesadas e LRU como padrão defensável quando o ganho esperado for pequeno ou a implementação melhor não estiver disponível.

> Nota (posição minoritária 2): os autores de S3-FIFO argumentam que as políticas com fila de entrada ou admissão por frequência são frágeis em traços em que a maioria dos objetos é acessada exatamente duas vezes com intervalo longo, e que ajuste adaptativo do tamanho da fila só vale em cargas adversas e é difícil de afinar em geral. Os autores de W-TinyLFU respondem a essa classe de problema com janela de recência adaptativa. Não há consenso sobre qual vence em todos os traços; decida por simulação sobre sua carga.

> Nota (posição minoritária 3): a anomalia de Bélády é tratada como curiosidade por parte dos autores (rara e de efeito pequeno em carga aleatória) e como risco real por outros (carga adversarial ou de um único locatário pode desencadeá-la). Para planejamento de capacidade, trate MRC não monotônica como possível, não como defeito de medição.

## Checklist
**Ao planejar**

- [ ] Qual é a métrica de sucesso: taxa de acerto por objetos, por bytes ou carga residual no backend? Qual o alvo numérico?
- [ ] Foi estimado o conjunto de trabalho (itens distintos reacessados por janela) e comparado com a capacidade planejada?
- [ ] Existe traço real de acessos (chave, tamanho, tempo) ou estimativa de distribuição para construir a MRC?
- [ ] A memória por item foi medida com amostra real (chave, valor, cabeçalho, metadados, arredondamento)?
- [ ] Limite por custo foi escolhido quando os tamanhos variam? Existe teto por item?
- [ ] Há folga de memória para índice, buffers de replicação ou persistência e picos?
- [ ] A carga inclui varreduras, laços ou jobs em lote que podem poluir o cache? Estão isolados?
- [ ] A política candidata é de biblioteca madura, resistente a varredura e com contadores expostos?
- [ ] TTLs foram definidos separadamente da política e coerentes com a janela de reuso?
- [ ] Em cache local, a fração do heap, a pausa aceitável do coletor e a duplicação entre instâncias foram calculadas?
- [ ] Há plano para redimensionar e trocar de política sem reiniciar?

**Ao revisar**

- [ ] Acertos, erros, evicções e expirações são métricas separadas, por classe de chave (e de tamanho)?
- [ ] A taxa de acerto observada bate com a esperada pelo conjunto quente? Se não, a causa foi classificada (política, tamanho, TTL, varredura)?
- [ ] Há medição de tempo de permanência dos itens evictados e de quantos eram recentes (evicção prematura)?
- [ ] Existe simulação de 2× e ½× o tamanho (cache sombra ou MRC) para o ganho marginal?
- [ ] O uso real de memória do processo concorda com o limite configurado dentro da folga prevista?
- [ ] A distribuição de tamanhos dos itens evictados vs. inseridos foi examinada (itens grandes expulsando muitos pequenos)?
- [ ] Em alocador por classes, a utilização por classe e as evicções por classe foram verificadas?
- [ ] A pausa do coletor de lixo e a taxa de alocação foram medidas com o cache cheio e em regime?
- [ ] A política foi comparada em reprodução de traço real, não só em benchmark sintético?
- [ ] Há tratamento para colisões maliciosas ou varreduras de rastreadores?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Taxa de acerto cai a quase zero durante job em lote ou exportação | Isolar a varredura em cache próprio ou política resistente a varredura; não inserir leituras de varredura |
| Limite por contagem e a memória do processo oscila ou estoura | Limite por peso estimado em bytes, com teto por item |
| Cache "cheio" e evicções por segundo ≈ inserções por segundo com acerto baixo | Cache menor que o conjunto de trabalho ou laço maior que o cache; medir MRC e aumentar ou parar de cachear |
| Frequência sem decaimento e conjunto quente antigo permanece | Envelhecimento (divisão periódica ou decaimento) ou janela de recência |
| Filtro de frequência rejeita itens novos de rajada | Janela de recência na frente do filtro; ajustar tamanho da janela |
| Tamanho do cache definido como "10% do banco" ou "o que sobrar" | Dimensionar pela MRC e pela taxa de erro alvo |
| Taxa de acerto não sobe ao dobrar o cache | MRC plana: conjunto não é reusável (cauda longa ou acesso único); cachear menos ou mudar a chave/granularidade |
| Taxa de acerto sobe pouco ao trocar de política e o custo de CPU cresce | Reverter para a política mais simples; o gargalo é o tamanho ou a carga |
| Expirados acumulados ocupam memória e há evicção de itens vivos | Reclamação ativa de expirados (varredura ou roda de temporizadores) |
| Contador de evicção alto, de expiração baixo, TTL longo, acerto baixo | Política ou tamanho errado, não TTL; simular política e tamanho |
| Contador de expiração alto, evicção baixa, acerto baixo | TTL curto demais ou chaves erradas com TTL; ajustar |
| Memória por item real é muito maior que o payload | Medir fator de sobrecarga e embuti-lo no limite; revisar alocador e estrutura de objetos |
| Alguns tamanhos sem memória enquanto outros sobram (alocador por classes) | Reequilibrar páginas, rever tamanhos das classes, separar por faixa de tamanho |
| Pausas longas do coletor após aumentar o cache local | Reduzir a fração do heap, usar armazenamento fora do heap ou valores serializados, ou mover ao cache distribuído |
| N instâncias com cache local cada, taxa de acerto abaixo do esperado | Considerar roteamento por chave, cache compartilhado ou camada em dois níveis ([20](./20-cache-distribuido.md)) |
| Troca de política em produção sem simulação e regressão de acerto | Reproduzir traço real em simulador antes da troca; mudança gradual |
| Política própria "otimizada" com bugs de concorrência ou memória | Substituir por biblioteca madura |
| Instância mistura dados persistentes e cache e começa a rejeitar escritas | Separar instâncias; proteger só o estritamente necessário |
| Taxa de acerto global boa e taxa por classe crítica ruim | Cache segmentado por classe, cota por locatário ([../multi-tenancy/](../multi-tenancy/)) |
| Evicção prematura: itens inseridos saem antes de qualquer reuso, mas reuso ocorre depois | Cache pequeno ou fila de entrada pequena demais; ampliar ou aumentar o tempo de permanência |

## Exemplo agnóstico
**1. Admissão por frequência com janela (esqueleto).**
```text
estruturas:
  janela      = LRU de tamanho 1% de C
  principal   = LRU segmentada (probatória 20%, protegida 80%) de tamanho 99% de C
  sketch      = contadores pequenos (teto = W / C), aging: a cada W incrementos, divide por 2
  porteiro    = filtro de Bloom, zerado a cada aging

on_access(k):
  sketch.registrar(k)                       # porteiro: 1a vez só marca bit
  se k em janela ou principal: promover(k); retornar ACERTO
  v = buscar_no_backend(k)
  janela.inserir(k, v)                      # todo item novo entra na janela
  se janela.excedeu():
     candidato = janela.remover_vitima()
     vitima    = principal.proxima_vitima()
     se principal.cheia():
        se sketch.estimar(candidato) > sketch.estimar(vitima):
             principal.remover(vitima); principal.inserir_probatoria(candidato)
        senão: descartar(candidato)         # admissão negada
     senão: principal.inserir_probatoria(candidato)
```

**2. Filas FIFO com demoção rápida (esqueleto).**
```text
S = fila FIFO pequena (≈10% de C)       M = fila FIFO principal (≈90% de C)
G = fila FIFO fantasma, só chaves, tamanho ≈ M      freq: contador 2 bits por item, teto 3

on_hit(k):  freq[k] = min(freq[k] + 1, 3)           # sem mover item, sem lock
on_miss(k):
  se k em G: inserir em M   senão: inserir em S
  enquanto ocupação > C: evictar()

evictar():
  se S.tamanho >= 10% de C: evictar_S() senão evictar_M()
evictar_S():
  x = S.remover_mais_antigo()
  se freq[x] > 0: M.inserir(x) (zera freq) senão: G.inserir_chave(x)   # acesso único sai
evictar_M():
  x = M.remover_mais_antigo()
  se freq[x] > 0: freq[x] -= 1; M.inserir_no_fim(x)  # reinserção preguiçosa
  senão: descartar(x)
```

**3. Dimensionar pela MRC amostrada.**
```text
R = 0.001                                   # taxa de amostragem espacial
hist = histograma_de_distancias()
pilha = estrutura_de_distancia_de_reuso()    # árvore balanceada ou equivalente

para cada acesso (chave, tamanho_bytes) no traço:
    se hash(chave) mod P < R * P:           # amostra determinística por chave
        d = pilha.distancia(chave)          # ∞ no primeiro acesso
        hist.registrar(d / R)               # reescala da distância
        pilha.topo(chave)

para cada capacidade C candidata (em itens):
    taxa_erro(C) = fração dos acessos amostrados com distancia >= C
escolher menor C com taxa_erro(C) <= alvo_de_erro
bytes_necessarios = C * tamanho_medio_efetivo   # inclui sobrecarga por item medida
cache_final = bytes_necessarios * (1 + folga)   # folga para índice, buffers e picos
```

**4. Peso por item e limite por custo.**
```text
peso(item) = tamanho(chave) + tamanho(valor_serializado)
           + SOBRECARGA_ITEM            # cabeçalho, ponteiros, índice, medida em amostra
           + (item.tem_ttl ? BYTES_TTL : 0)
           + arredondamento_alocador(tamanho_total)

admitir(item):
   se peso(item) > TETO_ITEM (ex.: 1% da capacidade): recusar (e contar a recusa)
   senão: inserir; enquanto soma_pesos > CAPACIDADE: evictar()
```

**5. Painel mínimo de diagnóstico.**
```text
acerto_objetos = acertos / (acertos + erros)
acerto_bytes   = bytes_acertos / bytes_requisitados
taxa_evicao    = evicoes / s              taxa_expiracao = expiradas / s
idade_media_do_evictado vs. janela_de_reuso_tipica   # evicção prematura
cache_sombra_2x: acerto_hipotetico se a capacidade dobrasse (simulação sobre o mesmo fluxo)
```
Leitura: evicção alta + acerto baixo + sombra 2× muito melhor → aumentar cache; sombra 2× igual → conjunto não reutilizável ou política errada; expiração alta + evicção baixa → TTL.

## Referências
**Livros**

- Alex Petrov, *Database Internals*, cap. 5 (gerência de buffer e evicção de páginas: pinagem, LRU, CLOCK, LRU-K, 2Q) — https://www.databass.dev/ — embasa: a existência e o enquadramento de políticas de substituição de páginas em engines de armazenamento (a página aberta traz só descrição e sumário da obra; **(não aberto: citado por conhecimento consolidado)**, capítulo 5). As regras sobre CLOCK, SLRU, LFU e LRU foram confirmadas pela página de políticas de substituição e pelos artigos abertos abaixo.

**Artigos/papers**

- Nimrod Megiddo, Dharmendra S. Modha, *ARC: A Self-Tuning, Low Overhead Replacement Cache*, FAST 2003 — https://www.usenix.org/legacy/events/fast03/tech/full_papers/megiddo/megiddo.pdf — embasa: ARC (listas de recência e frequência com listas fantasma, diretório de 2× a capacidade, autoajuste sem parâmetros, resistência a varredura, complexidade constante contra LRU-2 e LRFU logarítmicos).
- Gil Einziger, Roy Friedman, Ben Manes, *TinyLFU: A Highly Efficient Cache Admission Policy*, 2015/ACM TOS 2017 — https://arxiv.org/abs/1512.00727 e https://arxiv.org/pdf/1512.00727 — embasa: admissão por frequência, sketch, reset por divisão por 2 a cada W incrementos, teto de contador em W/C, porteiro (Bloom), janela de 1% e região principal segmentada em W-TinyLFU, fraqueza em rajadas esparsas.
- Juncheng Yang, Yazhuo Zhang, Ziyue Qiu, Yao Yue, K. V. Rashmi, *FIFO Queues are All You Need for Cache Eviction*, SOSP 2023 — https://jasony.me/publication/sosp23-s3fifo.pdf e https://s3fifo.com/ — embasa: S3-FIFO (fila pequena ~10%, principal, fantasma, contador de 2 bits), fração de objetos de acesso único (26% no traço, 72% em janela de 10% dos objetos), comparação com 12 algoritmos em 6.594 traços, vazão 6× em 16 threads, carga adversarial (segundo acesso tardio), comparação com 2Q (fila de entrada de 25%), SLRU, LIRS e TinyLFU.
- Carl A. Waldspurger, Nohhyun Park, Alexander Garthwaite, Irfan Ahmad, *Efficient MRC Construction with SHARDS*, FAST 2015 — https://www.usenix.org/conference/fast15/technical-sessions/presentation/waldspurger e https://waldspurger.org/carl/papers/shards-fast15.pdf — embasa: distância de reuso, algoritmo de Mattson (1970) e seu custo, MRC para dimensionamento, amostragem espacial por hash, erro e economia de memória, extensão a políticas não LRU por simulação em escala reduzida.

**Blogs**

- Marc Brooker, post sobre a anomalia de Bélády (23/06/2023) — https://brooker.co.za/blog/2023/06/23/belady.html — embasa: anomalia de Bélády (FIFO sim, LRU não, LFU e ARC possíveis), raridade em simulação (menos de 0,175%) e implicação para o projeto.
- Marc Brooker, post sobre SIEVE (15/12/2023) — https://brooker.co.za/blog/2023/12/15/sieve.html — embasa: SIEVE como FIFO com bit de visita, varreduras e itens de acesso único, ausência de reordenação no acerto, variante com contador.

**Sites/guias de referência**

- Wiki do Caffeine, *Efficiency* — https://github.com/ben-manes/caffeine/wiki/Efficiency — embasa: comparação W-TinyLFU, ARC, LRU e LIRS em traços diversos, custo de memória (sketch ~8 bytes por entrada; ARC ~2× e LIRS ~3× o cache).
- Wiki do Caffeine, *Design* — https://github.com/ben-manes/caffeine/wiki/Design — embasa: janela e região principal, ajuste da janela por hill climbing, mitigação de colisões maliciosas, filas de acesso e roda de temporizadores para expiração, buffers para reduzir lixo.
- Wiki do Caffeine, *Eviction* — https://github.com/ben-manes/caffeine/wiki/Eviction — embasa: limite por contagem × por peso, peso estático, expiração não imediata, referências fracas e brandas e seu custo.
- Documentação do Redis, *Key eviction* — https://redis.io/docs/latest/develop/reference/eviction/ — embasa: evicção aproximada por amostragem e pool de candidatos, LFU com contador probabilístico e decaimento, limite que não inclui buffers de replicação, ultrapassagem temporária do limite, diagnóstico por acertos, erros, evicções e expirações, custo de memória do TTL.
- Wiki do Memcached, *UserInternals* — https://github.com/memcached/memcached/wiki/UserInternals — embasa: classes de slab, arredondamento e desperdício, LRU por classe, páginas presas a classes, cabeçalho de item, reclamação de expirados.
- Wikipedia, *Cache replacement policies* — https://en.wikipedia.org/wiki/Cache_replacement_policies — embasa: panorama de Bélády, aleatória, LRU, CLOCK, SLRU, LFU (e envelhecimento), LIRS, ARC, SIEVE, S3-FIFO.
