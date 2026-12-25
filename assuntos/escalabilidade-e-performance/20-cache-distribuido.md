---
assunto: escalabilidade-e-performance
topico: cache-distribuido
resumo: Como projetar e operar um cache compartilhado entre instâncias, escolhendo onde ele mora (processo, camada remota ou ambos), como particiona e replica chaves, o que acontece quando nós entram, saem ou caem, como a aplicação sobrevive a um cache lento ou ausente e quais sinais acompanhar.
quando_ler: ao decidir entre cache local e cache remoto, ao dimensionar ou reestruturar um cluster de cache, ao definir timeouts e o comportamento da aplicação quando o cache falha, ao compartilhar um cluster entre vários usos ou ao levar o cache para várias regiões.
relacionados: [escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, escalabilidade-e-performance/12-servicos-stateless-e-externalizacao-de-estado, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/19-politicas-de-evicao-e-dimensionamento-de-cache, escalabilidade-e-performance/21-cache-http, escalabilidade-e-performance/22-cdn, banco-de-dados/17-replicacao-e-replicas-de-leitura, sistemas-distribuidos-e-consistencia, resiliencia-e-tolerancia-a-falhas, multi-tenancy, observabilidade-e-operacao]
---
# Cache distribuído: topologia e operação

## Conceitos

**Cache distribuído** é uma camada de memória compartilhada por várias instâncias da aplicação, que guarda cópias descartáveis de dados cuja fonte da verdade (a **origem**) está em outro lugar. Este tópico trata do formato do cluster e da operação. Para o que cachear, camadas e padrões de leitura e escrita, ver [15](./15-fundamentos-e-camadas-de-cache.md) e [16](./16-padroes-de-leitura-e-escrita-em-cache.md). Para invalidação, [17](./17-invalidacao-e-consistencia-de-cache.md). Para estouro de origem por miss simultâneo, [18](./18-stampede-e-modos-de-falha-de-cache.md). Para evicção e dimensionamento de memória, [19](./19-politicas-de-evicao-e-dimensionamento-de-cache.md).

### Três posicionamentos

| Posicionamento | Onde mora | Ganho | Custo |
|---|---|---|---|
| **Em processo (local)** | Memória do próprio processo da aplicação | Sem rede e sem serialização; latência de nanossegundos a microssegundos | Cada instância tem sua cópia; carga na origem cresce com o tamanho da frota; esfria a cada implantação; instâncias divergem entre si |
| **Remoto compartilhado** | Cluster dedicado acessado por rede | Visão única para toda a frota; carga na origem independe do número de instâncias; sobrevive a implantações da aplicação | Um salto de rede e serialização em todo acesso; mais uma frota para operar; pode ser menos disponível que o serviço que protege |
| **Combinado (local próximo + remoto)** | Pequena camada local na frente do remoto | Absorve as chaves mais quentes sem rede; reduz carga no cluster remoto | Duas camadas de inconsistência; invalidação precisa alcançar todas as cópias locais |

O **cache próximo** (near cache) é a camada local que age como réplica parcial e de vida curta do cache remoto. Ele só é eficaz com dados de leitura predominante, tamanho pequeno a médio e tolerância a leitura levemente defasada. Quando a taxa de invalidação é alta, o custo de propagá-las supera o benefício da localidade.

### O custo de rede e de serialização é parte do custo do cache

Um acesso remoto custa ida e volta na rede, serialização e desserialização do valor, e fila no nó. Um hit remoto não é "de graça": ele troca trabalho de origem por trabalho de rede e de CPU de serialização. Duas consequências de projeto:

- O ganho de um cache remoto existe quando `custo(origem) − custo(hit remoto)` é grande. Para dados baratos de recalcular, um hit remoto pode ser mais lento que recalcular.
- Páginas e telas costumam montar centenas de itens. O número de idas e voltas, e não o custo de cada uma, domina a latência da requisição. Por isso **operações em lote** e **paralelismo** são requisitos de projeto, não otimizações opcionais (ver [09](./09-desempenho-de-rede-e-comunicacao.md) e [02](./02-latencia-percentis-e-cauda.md) para a latência de cauda de chamadas em leque).

### Partição de chaves

Cada chave pertence a exatamente um **nó dono** (ou a um grupo dono, quando há réplicas). Há três formas de decidir quem é o dono e de encaminhar a requisição:

1. **Particionamento no cliente.** A biblioteca ou um proxy local mapeia chave → nó por função determinística. Os nós são independentes e não conversam entre si; não há replicação nem sincronização entre eles. Invalidar significa falar direto com o nó dono. É a forma mais simples e a de menor latência (sem salto extra), e exige que todos os clientes tenham a mesma visão da lista de nós, mantida por um sistema de configuração.
2. **Particionamento no servidor, com espaço de chaves em fatias fixas.** O espaço é dividido em um número fixo e grande de **fatias** (ordem de milhares) e cada nó dono recebe um subconjunto. Adicionar ou remover nós move fatias inteiras, nunca recalcula a função de hash das chaves. O cliente envia ao nó que acha correto e, se errou, recebe um redirecionamento para o nó certo. Durante a migração de uma fatia, o nó de origem responde ao que ainda tem e redireciona o resto, de modo que a migração é online.
3. **Camada de roteamento (proxy).** Um nível intermediário esconde a topologia dos clientes, coalesce conexões (um cliente por processo de aplicação multiplicado por todos os nós gera conexões demais) e concentra regras como pools, lotes e fallback. Custa um salto a mais; em troca, centraliza política e deixa os clientes simples. A mesma escolha existe em sistemas de armazenamento distribuído: um cliente que conhece a partição evita um salto, e um balanceador genérico dispensa lógica específica no cliente.

O algoritmo de hash consistente e a distribuição de chaves estão em [14](./14-hash-consistente-e-distribuicao-de-chaves.md). Aqui vale só a consequência operacional: com nós virtuais ou fatias fixas, a carga de um nó que sai se dispersa de forma aproximadamente uniforme entre os restantes, e um nó que entra recebe uma parcela equivalente de cada um. Com `hash(chave) mod N`, trocar N muda o dono de quase todas as chaves e esvazia o cache inteiro de uma vez.

**Operações com várias chaves.** Em partição por fatias, uma operação que envolve mais de uma chave só é atômica ou aceita quando todas as chaves estão no mesmo nó. A solução é um **marcador de co-localização** no nome da chave: só o trecho marcado entra no hash, e chaves que compartilham o marcador caem na mesma fatia. Preço: concentra carga e capacidade num único nó; usar só quando a operação conjunta é necessária. Já o lote de leituras independentes (várias chaves, sem atomicidade) deve ser quebrado pelo cliente por nó dono e despachado em paralelo.

### Replicação e o que ela custa

Replicar no cache tem três motivos distintos, com custos distintos:

| Motivo | Forma | Custo |
|---|---|---|
| **Disponibilidade do dado quente** (nó cai e o conteúdo continua) | Réplica assíncrona por fatia, promovida na falha do dono | Memória multiplicada; pode perder escritas já confirmadas se o dono cai antes de propagar; a promoção leva alguns segundos |
| **Capacidade de leitura** (conjunto pequeno, taxa altíssima, leituras em lote) | Cópia completa do conjunto em vários nós; cliente escolhe uma qualquer | Invalidação precisa alcançar todas as cópias; vale quando o conjunto cabe em um ou dois nós e a taxa de pedidos excede o que um nó atende |
| **Isolamento de falha e latência por zona ou cluster** | Um cache completo por zona, leitura sempre local, escrita em todas as cópias | N vezes a memória e N vezes o tráfego de escrita; em troca, perder uma zona não esvazia o cache dos demais |

Regra de bolso do conjunto pequeno com taxa alta: dividir o espaço de chaves em dois nós não reduz a carga por nó se cada requisição pede todas as chaves, pois ambos continuam recebendo todas as requisições; replicar o conjunto e distribuir as requisições entre as réplicas, sim.

Para **cache, a perda de uma escrita confirmada é quase sempre aceitável**, pois a origem tem o valor. Por isso replicação síncrona de cache raramente compensa a latência. O que não é aceitável é a *inconsistência persistente* (um valor velho que nunca expira nem é invalidado). A discussão formal de réplicas, quóruns e consistência está em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/) e, para banco, em [../banco-de-dados/17-replicacao-e-replicas-de-leitura.md](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md).

### O que se perde quando nós mudam

O cache não é fonte da verdade; perder um nó equivale a **converter hits em misses para as chaves daquele nó**. O dano real é a carga que esses misses despejam na origem.

- **Nó cai, sem réplica:** as chaves do nó viram miss. A fração de hit perdida é aproximadamente `1/N` por nó, mais o efeito de concentração se o nó segurava chaves muito quentes (uma única chave pode responder por algo como um quinto das requisições de um nó).
- **Nó cai, com réplica:** a réplica é promovida após o tempo de detecção de falha mais a eleição (da ordem de segundos); escritas ainda não propagadas são perdidas.
- **Nó é substituído:** o novo nó nasce vazio (**frio**). Até aquecer, todas as suas chaves são miss.
- **Partição de rede:** o lado minoritário que contém um dono pode continuar aceitando escritas até o tempo de detecção, e esse trecho de escritas é perdido se uma réplica for promovida do outro lado. Bons sistemas recusam escritas no lado minoritário depois de uma janela limitada.
- **Redistribuir as chaves do nó caído entre os restantes** (religar o hash) parece natural e é perigoso: se a carga por chave é muito assimétrica, o nó que herda uma chave quente pode saturar e cair também, em cascata. Alternativa dominante: **um pequeno pool de transbordo** ocioso assume temporariamente as chaves do nó falho (ver Regras).

### O cache como dependência com comportamento modal

Com o tempo, um cache que "só acelera" vira requisito: o serviço passa a operar com hit rate de 99% e a origem é dimensionada para 1% do tráfego. Nesse ponto o sistema tem **dois modos** (hit alto e hit baixo) e o modo de miss é o que derruba a origem. Um cache de miss ratio muito baixo é o mais eficaz e também o mais frágil: manutenção ou falha do cache vira a maior fonte de disrupção, e a origem precisa de margem. Existe um limite prático do quanto o cache pode reduzir o tráfego que a origem precisa suportar.

## Regras

### Escolha de posicionamento

1. **DEVE** começar por um cache local em processo quando o dado é pequeno, de leitura predominante, tolera defasagem de segundos a minutos e a frota é pequena. Porque: sem rede, sem serialização e sem operar nada novo; o custo é carga na origem proporcional ao número de instâncias e esfriamento a cada implantação.
2. **DEVE** passar a um cache remoto compartilhado quando houver pelo menos um destes sinais: carga na origem cresce linearmente com a frota, implantações frequentes esvaziam o cache local e geram rajadas na origem, instâncias devolvem versões diferentes do mesmo dado de forma visível ao usuário, ou o conjunto de trabalho não cabe na memória de uma instância. Porque: o cache remoto dá visão única e preserva o conteúdo entre implantações.
3. **DEVERIA** combinar um cache local pequeno (de poucos segundos de vida, por contagem de itens) na frente do remoto só para as chaves quentes e de baixa taxa de mudança. Porque: absorve a cauda de popularidade sem rede, mas só vale se a defasagem somada das duas camadas for aceitável.
4. **EVITAR** cache local para dado cuja defasagem seja inaceitável para o usuário. Porque: duas chamadas consecutivas atendidas por instâncias diferentes podem devolver o dado novo e depois o antigo.

### Combinar local e remoto sem multiplicar inconsistência

5. **DEVE** definir a defasagem máxima tolerada como orçamento e **somar** as camadas: defasagem local máxima = TTL local + atraso de propagação da invalidação; defasagem total = defasagem do remoto + defasagem local ≤ orçamento. Declarar também a idade máxima de um valor servido em modo degradado. Porque: quando invalidações se perdem, só os TTLs das camadas limitam a defasagem.
6. **DEVE** tratar invalidação para cópias locais como **melhor esforço** e manter TTL curto como rede de segurança. Porque: a propagação assíncrona pode perder eventos, e uma cópia local sem expiração fica velha indefinidamente. Sistemas que prometem consistência eventual para o cache próximo detectam perda de invalidação e fazem reconciliação periódica; sem isso, só o TTL protege.
7. **DEVE** garantir leitura do próprio escrito (read-your-writes) apenas para a instância que escreveu, invalidando ou atualizando o cache local na própria escrita, depois de invalidar o remoto. Não cobre a sessão que muda de instância nem leitura já em curso. Porque: custa quase nada e remove a anomalia mais visível ao usuário.
8. **DEVE** configurar TTL (e, se houver, ociosidade) **na camada local**, e não esperar que expirações ou evicções do remoto invalidem as cópias locais. Porque: expirar no remoto normalmente não gera evento para quem copiou; um item lido com frequência na camada local pode até deixar o original expirar sem ser notificado, por não registrar acessos no remoto.
9. **EVITAR** cache próximo com escrita frequente no mesmo dado. Porque: o custo de invalidar todas as cópias supera o ganho; invalidar em lote reduz tráfego ao preço de uma janela de defasagem maior.
10. **DEVERIA** versionar o formato do valor guardado e aceitar ler a versão anterior durante implantações. Porque: instâncias novas e antigas convivem; um valor ilegível para a versão nova que persiste no cache vira falha em massa.

### Partição, replicação e topologia

11. **DEVE** usar particionamento com fatias fixas ou nós virtuais, nunca `hash mod N` com N variável. Porque: mudar N esvazia quase todo o cache de uma vez e despeja a carga na origem.
12. **DEVE** dar a todos os clientes a mesma visão da lista de nós (ou usar proxy) e propagar mudanças de topologia por um canal único e versionado. Porque: clientes com visões diferentes escrevem e invalidam em nós diferentes, deixando valores velhos que nenhuma invalidação alcança.
13. **DEVE** distribuir um lote de leituras por nó dono e despachá-lo **em paralelo**, com um limite de requisições em voo. Porque: lotes grandes de respostas simultâneas congestionam a rede (incast) e saturam um nó; um limite que cresce devagar quando as respostas chegam e encolhe quando uma se perde (como o controle de congestão do transporte) equilibra latência e congestionamento.
14. **DEVERIA** replicar um conjunto de chaves por cópia completa **apenas** quando as três condições valerem: a aplicação busca muitas dessas chaves juntas, o conjunto cabe em um ou dois nós e a taxa excede o que um nó atende. Porque: fora disso, dividir o espaço de chaves usa menos memória por dado.
15. **DEVERIA** escolher réplicas assíncronas de disponibilidade apenas para dados cuja reconstrução na origem seja cara demais para esperar o reaquecimento. Porque: cada réplica multiplica a memória e o tráfego de escrita, e mesmo assim escritas confirmadas podem ser perdidas.
16. **EVITAR** operações atômicas entre várias chaves em cache. Porque: exigem co-localização, que concentra carga; se for indispensável, use o marcador de co-localização em um conjunto pequeno e de tamanho conhecido.

### Perda de nó, reinício e aquecimento

17. **DEVE** planejar capacidade da origem para o **pior cenário de miss** que a operação aceita (um nó, uma zona ou o cluster inteiro frio), e não só para o hit rate normal. Porque: a perda de nó dispara a carga que o cache escondia.
18. **DEVERIA** manter um pequeno pool de transbordo (da ordem de 1% dos nós) para absorver as chaves de nós falhos: o cliente, sem resposta do nó dono, consulta o pool; se também der miss, busca na origem e grava lá com **TTL curto**. Porque: converte parte das falhas em hits sem religar o hash e sem propagar chaves quentes para nós saudáveis; o TTL curto dispensa invalidação. Defasagem pequena é o preço. Ao readmitir o nó que caiu com a memória intacta, **esvaziá-lo** antes: ele não recebeu as invalidações do período.
19. **DEVE** tratar erro ou timeout de leitura como miss, mas **não gravar** o valor recomputado no cache quando a leitura falhou por erro de rede ou de nó. Porque: gravar no nó doente piora a sobrecarga.
20. **DEVERIA** aquecer nós novos a partir de uma cópia quente (outro cluster ou zona) em vez da origem, protegendo contra corrida de invalidação: a invalidação enviada ao cluster frio carrega uma janela de retenção durante a qual `adicionar-se-ausente` é rejeitado; se a gravação de aquecimento falhar, o dado é recarregado da origem. Desligar o aquecimento quando o hit rate estabiliza. Porque: recupera o cluster em horas em vez de dias, ao custo de inconsistência rara (invalidação atrasada além da janela).
21. **DEVERIA** substituir nós **um de cada vez** e verificar a substituição antes de religar a topologia, com um modo "somente escrita" para nós que estão sendo aquecidos ou redimensionados. Porque: reduz o número de chaves frias simultâneas.
22. **DEVERIA** usar persistência do conteúdo em memória (reinício quente) apenas quando perder o cache numa atualização é caro e o reinício é gracioso. Ao restaurar, **DEVE** assumir que invalidações e escritas feitas durante o tempo de inatividade foram perdidas, e portanto: restaurar só se a inatividade for curta frente ao TTL, ou avançar uma **época de versão** nas chaves para descartar o conteúdo suspeito. Porque: o reinício quente traz de volta itens que a origem já mudou, e a restauração não protege contra queda abrupta.
23. **EVITAR** persistência durável do cache como se fosse banco de dados. Porque: um cache com persistência passa a ser tratado como fonte da verdade e perde a propriedade que o torna simples (poder esvaziar).

### Aplicação diante de cache lento ou fora do ar

24. **DEVE** definir um **prazo curto** para cada chamada ao cache, derivado do orçamento de latência (ver [07](./07-orcamento-de-latencia.md)): da ordem de um pequeno múltiplo do p99 observado do cache, e muito menor que o prazo da requisição. Porque: um cache lento é pior que um cache ausente, pois consome o prazo inteiro da requisição antes de cair para a origem.
25. **DEVE** isolar o cache com **disjuntor** (parar de chamar após falhas consecutivas e testar de tempos em tempos) e com **limite de concorrência próprio** (compartimento). Porque: threads presas no cache esgotam o processo e transformam lentidão do cache em indisponibilidade da aplicação.
26. **DEVE** proteger a origem na queda para ela: **coalescer** pedidos concorrentes da mesma chave, **limitar a taxa/concorrência** das chamadas à origem e **descartar carga** quando a origem sinalizar contrapressão. Porque: cair para a origem sem proteção transforma falha do cache em falha da origem. Ver [18](./18-stampede-e-modos-de-falha-de-cache.md).
27. **DEVERIA** usar **TTL suave e TTL duro**: após o suave, o item é servido enquanto uma única requisição o renova; após o duro, só serve se a origem estiver indisponível ou recusar carga, e até uma idade máxima declarada, que é o TTL físico da entrada (se o TTL físico for igual ao duro, a entrada já não existe quando a origem falha). Porque: mantém serviço durante falha da origem e evita o recálculo simultâneo.
28. **DEVERIA** ter um cache local pequeno de último recurso para as chaves mais quentes durante a falha do remoto: dentro do TTL local serve direto; vencido, a leitura vai à origem **sob limite**, e a cópia vencida só é servida se a origem recusar ou falhar, até a idade máxima declarada. Porque: servir a cópia vencida antes de tentar a origem transforma falha do cache em dado velho sem prazo; ir à origem sem limite a derruba.
29. **DEVERIA** cachear respostas de erro e de "não existe" com TTL próprio e curto. Porque: evita que cada nova requisição repita a consulta que sabidamente falha.
30. **DEVE** testar a aplicação com o cache **desligado** em teste de carga realista e registrar o resultado como requisito de capacidade. Porque: só assim o modo de miss deixa de ser descoberto em produção.
31. **EVITAR** retentativas imediatas e agressivas contra um cache lento. Porque: multiplicam a carga no momento em que ele está mais fraco; no máximo uma tentativa, com prazo curto e jitter.

### Itens grandes, lotes e limites

32. **DEVE** tratar o tamanho do item como limite de projeto: a maior parte dos itens de cache é pequena (chaves de dezenas de bytes e valores de centenas de bytes a poucos KB), e implementações costumam impor um teto da ordem de 1 MB por item. Porque: itens grandes bloqueiam o nó, ocupam rede e se acumulam em fatias de memória mal ajustadas.
33. **DEVERIA** dividir valores grandes em pedaços com um item "índice" (e versão em comum), ou guardar só a referência para um armazenamento de objetos, e **comprimir** valores compressíveis. Porque: reduz memória e tráfego; compressão entre regiões reduziu o tráfego em dezenas de por cento. Medir o custo de CPU.
34. **DEVE** limitar o número de chaves por lote (da ordem de dezenas, não milhares) e o tamanho total da resposta. Porque: lotes enormes geram congestionamento e aumentam a latência de cauda; a média observada em sistemas grandes ficou em torno de duas dezenas de chaves por lote.
35. **DEVERIA** usar **pipelining** (várias requisições na mesma conexão sem esperar cada resposta) para operações independentes e reutilizar conexões, preferindo menos conexões longas a muitas curtas. Porque: elimina ida e volta por operação e reduz o custo de conexões no nó.
36. **DEVE** distribuir o tamanho de item no dimensionamento, pois a distribuição de tamanhos muda ao longo do dia e com eventos. Porque: caches com gerenciamento de memória por classes de tamanho sofrem quando a mistura muda de repente.

### Isolamento entre usos no mesmo cluster

37. **DEVE** separar em pools (ou clusters) os usos com perfis diferentes: rotatividade de chaves, custo do miss, tamanho de item e exigência de latência. Porque: chaves de alta rotatividade e pouco valor expulsam chaves valiosas de baixa rotatividade; um uso mal comportado reduz o hit rate dos demais. Dimensionar o pool de alta rotatividade pelo custo do seu miss.
38. **DEVERIA** dar a cada serviço um cluster ou pool próprio quando o custo operacional permitir, e usar o cluster compartilhado só para usos pequenos. Porque: permite medir cada carga isoladamente e limitar o raio de impacto de falha.
39. **DEVE** prefixar chaves com espaço de nomes e versão por uso. Porque: evita colisão entre usos, permite invalidar um uso em massa trocando a versão e permite atribuir métricas por prefixo.
40. **DEVERIA** impor cota de memória e de taxa por uso ou limitar o tamanho de item por pool. Porque: sem limites, um uso consome o cluster; para o modelo completo de isolamento e cotas por locatário, ver [../multi-tenancy/](../multi-tenancy/).
41. **DEVE** tratar chaves como **marcadores** (cuja presença muda comportamento, como um marcador de "dado em replicação") separadas do cache puro, em pool com garantia maior ou outro armazenamento. Porque: no cache, evictar é sempre seguro; num marcador, evictar quebra a correção.

### Várias regiões

42. **DEVE** manter um cache por região (leitura sempre local) e **não** ler cache de outra região no caminho comum. Porque: latência e largura de banda entre regiões são caras (na ordem de 40% menos banda entre clusters que dentro de um).
43. **DEVE** propagar entre regiões **invalidações** (ou metadados), não valores, e transportá-las pelo mesmo canal e ordem da replicação do banco quando possível. Porque: invalidar antes de a réplica do banco ter recebido a mudança faz a região remota recarregar o valor velho; atrelar a invalidação ao commit e à replicação evita a corrida e permite reenviar o que se perdeu.
44. **DEVERIA** usar um **marcador remoto** quando uma escrita ocorre numa região que não é a mestre: grava-se o marcador, a escrita, e apaga-se a chave; leituras que acham o marcador vão à região mestre. Porque: troca latência extra no miss por menor chance de ler dado velho enquanto a réplica atrasa.
45. **DEVERIA**, quando o objetivo for tolerar a perda de uma região sem recalcular tudo, replicar valores de forma assíncrona enviando só chave, TTL e instante de criação por uma fila e buscando o valor no cache local de origem; descartar eventos de baixo valor (TTL muito curto) e comprimir lotes. Porque: reduz o tráfego entre regiões e preserva o conteúdo para o failover; consistência é eventual.
46. **EVITAR** replicar entre regiões todo o conteúdo do cache. Porque: multiplica memória e banda; replicar só o que for caro de reconstruir.

### Sinais operacionais

47. **DEVE** acompanhar, por pool/prefixo e por nó: taxa de hit e miss; evicções e expirações por segundo; memória usada; latência (p50, p99, p99,9) por operação; timeouts e erros; conexões; banda de rede; distribuição de tamanho de item; e distribuição de requisições por nó e por chave (os mais quentes). Porque: cada um aponta uma causa diferente (capacidade, má configuração, nó quente, congestionamento).
48. **DEVE** acompanhar a **carga da origem** junto com o miss ratio do cache e alarmar a razão `requisições à origem / requisições ao cache`. Porque: é o efeito que importa e o primeiro sinal de queda do hit rate.
49. **DEVE** acompanhar o estado do cluster: nós vivos e mortos, promoções, migrações de fatia em andamento, **atraso de invalidação** e de replicação entre regiões e eventos de perda de invalidação. Porque: janelas de defasagem e de perda de escrita aparecem aí.
50. **DEVERIA** distinguir picos causados por chave quente de picos causados por varredura, retentativa, tarefa periódica ou surto externo (nesses o número de chaves distintas também sobe). Porque: o remédio é diferente (réplica ou cache próximo para a chave quente; limitação de taxa e coalescência para os demais).
51. **DEVE** tratar um nó, uma zona e o cluster inteiro frio como cenários de teste de carga, e ensaiar a troca de nó em horário de baixa. Porque: o primeiro contato com a falha não deve ser em produção.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dado pequeno, leitura predominante, defasagem de segundos tolerada, poucas instâncias | Cache local em processo | Cache remoto |
| Carga na origem cresce com a frota, implantações esvaziam o cache ou há versões divergentes visíveis | Cache remoto compartilhado | Manter local |
| Poucas chaves respondem por grande parte das leituras e há tolerância a defasagem curta | Cache próximo local de TTL curto na frente do remoto | Sem camada local; replicar o conjunto quente no remoto se um nó saturar |
| Defasagem inaceitável para o dado (saldo que decide débito, acesso de alto risco) | Ler da origem; se houver prazo de revogação declarado, só no remoto, com esse TTL e invalidação na escrita ([17](./17-invalidacao-e-consistencia-de-cache.md), regra 29) | Aceitar TTL como limite |
| Poucos nós independentes, equipe pequena, sem necessidade de migração online | Particionamento no cliente | Fatias fixas no servidor com redirecionamento |
| Muitos clientes e conexões, necessidade de política central (pools, lotes, fallback) | Proxy de roteamento | Biblioteca no cliente |
| Origem pode reconstruir o dado em tempo aceitável e perda de nó é tolerável | Sem réplicas; pool de transbordo para chaves de nós falhos | Réplicas assíncronas por fatia |
| Conjunto pequeno, taxa altíssima, leituras em lote | Cópias completas do conjunto em vários nós | Particionar o conjunto |
| Operação atômica sobre várias chaves | Marcador de co-localização em conjunto pequeno | Operar chave a chave |
| Valor acima do teto ou perto dele | Dividir em pedaços ou guardar referência ao armazenamento de objetos | Comprimir e manter |
| Usos com churn, custo de miss ou tamanho diferentes | Pools ou clusters separados | Um pool, com prefixos e cotas |
| Perda do cache numa atualização é muito cara, reinício gracioso | Reinício quente com época de versão ou TTL curto | Reaquecer por cópia quente |
| Nó novo ou cluster frio | Aquecer a partir de cluster quente com janela de retenção na invalidação | Aquecer pela origem com limitação de taxa |
| Várias regiões, leitura local obrigatória | Cache por região; invalidação ligada à replicação do banco; marcador remoto | Leitura remota só como exceção |
| Tolerar perda de região sem recomputar | Replicação assíncrona de itens caros, só metadados na fila | Reaquecer na região de destino |
| Cache lento ou fora | Prazo curto, disjuntor, compartimento, coalescência, limite na origem, TTL suave/duro | Nunca cair para a origem sem proteção |

> Nota (posição minoritária): parte dos autores recomenda **redistribuir as chaves do nó caído entre os nós vivos** (religar o hash) como o comportamento padrão, por ser simples e manter o hit rate. A posição dominante em escala grande é a de não fazê-lo quando a carga por chave é muito assimétrica, pois a chave quente que migra pode derrubar o nó herdeiro; ali se prefere o pool de transbordo ou a réplica. Em frotas pequenas e de carga uniforme, religar costuma ser aceitável, com TTL curto no desvio. É a mesma condição da regra 9 de [14](./14-hash-consistente-e-distribuicao-de-chaves.md).

> Nota (posição minoritária): lições de uma análise de centenas de clusters apontam que a política de evicção mais simples (FIFO) se iguala à LRU na maioria dos casos com cache de tamanho razoável, e que remover itens expirados deve ter prioridade sobre evicção. Ver [19](./19-politicas-de-evicao-e-dimensionamento-de-cache.md).

## Checklist

**Ao planejar**

- [ ] A razão para sair do cache local está registrada (carga na origem, implantações, divergência, tamanho do conjunto).
- [ ] Defasagem máxima tolerada por tipo de dado definida; defasagem somada das camadas (local + propagação + remoto) cabe nela.
- [ ] Topologia escolhida (cliente, fatias no servidor ou proxy) com a origem da lista de nós e o mecanismo de atualização únicos.
- [ ] Particionamento sem dependência de `mod N` variável.
- [ ] Decisão de replicação justificada por um dos três motivos, com custo de memória estimado.
- [ ] Cenários de perda definidos (um nó, uma zona, cluster frio) e carga resultante na origem calculada e aceita.
- [ ] Pool de transbordo ou réplica definidos para as chaves de nós falhos.
- [ ] Plano de aquecimento de nó novo e de cluster frio (cópia quente ou limitação de taxa na origem).
- [ ] Prazos curtos por operação derivados do orçamento de latência; disjuntor e compartimento previstos.
- [ ] Proteção da origem na queda: coalescência, limite de taxa, descarte de carga, TTL suave e duro.
- [ ] Limite de tamanho de item, de chaves por lote e política para valores grandes (dividir, referência, comprimir).
- [ ] Pools ou clusters separados por perfil de uso; espaço de nomes e versão em todas as chaves.
- [ ] Marcadores de correção fora do cache puro.
- [ ] Estratégia multirregião: cache por região, invalidação ligada à replicação, marcador remoto se houver escrita fora da região mestre.
- [ ] Persistência/reinício quente só com plano para invalidações perdidas durante a inatividade.
- [ ] Painel e alarmes definidos para os sinais operacionais.

**Ao revisar**

- [ ] Existe teste de carga com o cache desligado e com um nó frio, e o resultado cabe na capacidade da origem.
- [ ] O timeout do cache é muito menor que o da requisição e há limite de concorrência separado.
- [ ] Erros de leitura não gravam valor no cache, e o preenchimento após miss é condicional (ficha ou versão).
- [ ] Valor servido em modo degradado tem idade máxima e a resposta sai marcada.
- [ ] Falha ao apagar no remoto é registrada e repetida, e não impede a invalidação local nem a difusão.
- [ ] Nenhum lote nem item ultrapassa os limites; não há leituras sequenciais de chaves que poderiam ir em lote paralelo.
- [ ] O TTL local limita a defasagem mesmo se a invalidação se perder.
- [ ] Nenhum uso novo entrou num pool compartilhado sem avaliar churn, custo de miss e tamanho.
- [ ] Os alarmes cobrem hit rate, carga da origem, p99 do cache, evicções, nós quentes e atraso de invalidação.
- [ ] A troca ou remoção de um nó foi ensaiada e não esvaziou parcela relevante do cache.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Hit rate despenca após adicionar ou remover um nó | Passar a fatias fixas ou nós virtuais; nunca `mod N` variável |
| Queda de um nó derruba a origem ou um nó vizinho em cascata | Pool de transbordo, coalescência, limite na origem; não religar hash com chaves muito quentes |
| Timeout do cache igual ou maior que o da requisição | Prazo curto derivado do orçamento; disjuntor |
| Requisições presas esperando cache lento, processo sem threads | Compartimento e limite de concorrência separados; falhar rápido |
| Retentativas em massa quando o cache degrada | Uma tentativa no máximo, com jitter; disjuntor |
| Aplicação não sobrevive a cache desligado (nunca testado) | Teste de carga sem cache; dimensionar a origem para o pior miss |
| Queda para a origem sem proteção após falha do cache | Coalescência, limite de taxa, descarte de carga, TTL suave e duro |
| Valor gravado no cache após falha de leitura por erro de rede | Pular a gravação quando a leitura falhou por erro |
| Páginas com centenas de leituras sequenciais ao cache | Grafo de dependências e leituras em lote e em paralelo |
| Lotes de milhares de chaves, respostas enormes | Limitar chaves por lote e tamanho; janela de requisições em voo |
| Itens de megabytes em cache | Dividir, guardar referência, comprimir, medir |
| Um cluster com todos os usos misturados, hit rate de um cai quando outro sobe | Pools por perfil; cota; cluster por serviço |
| Chave quente concentra carga num nó | Réplica do conjunto quente, cache próximo local, ou dividir a chave em várias com sufixo |
| Cópias locais divergentes visíveis ao usuário | Cache local só para dado tolerante, ou invalidação com TTL curto de segurança |
| Cache local sem TTL, confiando só em invalidação | TTL local obrigatório |
| Todas as instâncias esfriam em cada implantação | Cache remoto; aquecer; implantação gradual |
| Cache próximo de dado que muda a toda hora | Remover a camada local ou usar TTL de segundos |
| Marcador de correção guardado no pool de cache comum | Pool dedicado ou armazenamento com garantia |
| Persistência do cache tratada como dado durável | Voltar a tratar como descartável; origem é a fonte |
| Reinício quente devolve itens velhos | Época de versão nas chaves ou TTL curto; restaurar só após inatividade breve |
| Réplicas em todas as zonas e regiões sem necessidade | Replicar só o que é caro de reconstruir; reaquecer o resto |
| Invalidação entre regiões antes da replicação do banco | Acoplar invalidação à replicação (mesmo canal e ordem) e permitir reenvio |
| Painel só com hit rate médio | Hit rate por prefixo, p99 por operação, carga na origem, nós quentes |

## Exemplo agnóstico

```text
# Leitura com cache local próximo + remoto, prazo curto, proteção da origem

constantes:
  TTL_LOCAL        = 5 s            # acrescenta até 5 s à idade em operação normal
  TTL_SUAVE        = 60 s           # após isso, renovar em segundo plano
  TTL_DURO         = 600 s          # após isso, só serve se a origem falhar ou recusar
  IDADE_MAXIMA     = 1200 s         # teto absoluto, contado da leitura na origem; TTL físico nas duas camadas
  PRAZO_CACHE      = 5 ms           # ~ múltiplo pequeno do p99 do cache
  MAX_CHAVES_LOTE  = 24
  LIMITE_ORIGEM    = capacidade_da_origem_sem_cache / instancias_maximas   # semáforo por instância

funcao ler(chave):
    item = local.obter(chave)                                      # devolve também vencido, até IDADE_MAXIMA
    se item e item.tempo_na_copia < TTL_LOCAL: retorne item.valor

    # ACERTO(valor, lido_em) | FALTA(ficha) | FALHA (timeout, erro, disjuntor aberto)
    r = cache_remoto.obter(chave, prazo = PRAZO_CACHE)             # via disjuntor + compartimento
    se r é ACERTO e idade(r) < TTL_DURO:
        local.gravar(chave, r.valor, r.lido_em)
        se idade(r) >= TTL_SUAVE: renovar_em_segundo_plano_uma_vez(chave)   # pedir_ficha + carregar, coalescido
        retorne r.valor                                            # acima do suave, serve o "velho" dentro do duro

    # chega à origem com proteção; vale também com o cache remoto fora do ar
    ficha = r é FALTA ? r.ficha : (r é ACERTO ? cache_remoto.pedir_ficha(chave) : nulo)
    tentar:
        retorne coalescer(chave, funcao(): carregar(chave, ficha))
    falha Sobrecarga ou ErroDaOrigem:                              # só aqui serve além do duro
        velho = mais_recente(r se ACERTO, item)                    # por lido_em
        se velho e idade(velho) <= IDADE_MAXIMA: retorne marcar_degradado(velho.valor)
        relance

funcao carregar(chave, ficha):
    se nao LIMITE_ORIGEM.tentar_adquirir(): lance Sobrecarga       # descarta carga
    tentar:
        lido_em = agora()                                          # antes da leitura
        valor = origem.buscar(chave, prazo = PRAZO_ORIGEM)
    finalmente: LIMITE_ORIGEM.liberar()
    local.gravar(chave, valor, lido_em)
    se ficha != nulo:                                              # sem ficha (cache fora): não gravar no nó doente
        # preenchimento condicional: rejeitado se a chave foi invalidada desde a ficha (ver 17, regra 5)
        cache_remoto.gravar_com_ficha(chave, valor, ficha, lido_em, ttl_fisico = IDADE_MAXIMA com jitter para menos)
    retorne valor

# Lote: quebra por nó dono, paralelo, com janela de requisições em voo
funcao ler_lote(chaves):
    para cada bloco de até MAX_CHAVES_LOTE em chaves:
        por_no = agrupar(bloco, por = dono(chave))
        respostas = em_paralelo(por_no, janela = J)   # J cresce a cada sucesso e encolhe a cada perda
    retorne mesclar(respostas), tratando chaves sem resposta como miss

# Escrita: invalida (não atualiza) e propaga invalidação em lote
funcao escrever(chave, valor):
    origem.gravar(chave, valor)                        # se falhar, propaga: nada a invalidar
    tentar: cache_remoto.apagar(chave, prazo = PRAZO_CACHE)   # idempotente; anula as fichas da chave
    falha:  registrar; reenfileirar_invalidacao(chave) # a escrita já está confirmada: não falha por isso
    # sempre executa, mesmo com o remoto fora; depois do remoto, para a cópia local não ser reposta com o antigo
    local.apagar(chave); coalescer.esquecer(chave)     # leitura seguinte não se junta a uma carga anterior à escrita
    publicar_invalidacao(chave)                        # melhor esforço; TTL_LOCAL é a rede de segurança
```

Tetos de defasagem deste desenho, para declarar junto do código:

| Situação | Teto |
|---|---|
| Invalidação entregue | Atraso da invalidação + `TTL_LOCAL` |
| Remoto fora, origem saudável | `TTL_LOCAL`: a leitura vai à origem, a até `instâncias × LIMITE_ORIGEM` buscas simultâneas; o excedente recebe valor velho ou erro |
| Remoto volta com valor cujo apagar falhou | Até a invalidação reenfileirada, ou `TTL_DURO` + `TTL_LOCAL` se ela se perder |
| Origem falha ou recusa | `IDADE_MAXIMA`, com resposta marcada como degradada; depois, erro |

O exemplo não garante que toda instância veja a escrita de outra logo em seguida, nem que uma leitura já em curso na mesma instância não reponha a cópia antiga por até `TTL_LOCAL`. Quem precisa ver a própria escrita sem exceção usa versão mínima por sessão ([17](./17-invalidacao-e-consistencia-de-cache.md)).

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, capítulos 5 (Replication) e 6 (Partitioning) — https://dataintensive.net/ — (não aberto: citado por conhecimento consolidado) — embasa: partição de chaves (hash × intervalo), hot spots e chaves quentes, rebalanceamento com número fixo de partições e roteamento de requisições, replicação assíncrona e janela de perda de escritas; confirmado pelo artigo do Dynamo e pela documentação de cluster abaixo.

**Artigos/papers**

- Rajesh Nishtala et al., *Scaling Memcache at Facebook*, NSDI 2013 — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf — embasa: cache look-aside, lotes e paralelismo por DAG de dependências, janela de requisições em voo contra incast, protocolo de transporte para leitura × escrita, leases, pools por churn, replicação dentro de pool, pool de transbordo (Gutter), pools regionais, aquecimento de cluster frio com janela de retenção, invalidação em lote, marcador remoto e invalidação ligada à replicação do banco entre regiões, números citados.
- Juncheng Yang, Yao Yue, K. V. Rashmi, *A Large Scale Analysis of Hundreds of In-memory Cache Clusters at Twitter*, OSDI 2020 — https://files.usenix.org/s3fs-public/cdn/osdi20-yang.pdf — embasa: clusters por serviço (isolamento), predominância de itens pequenos, distribuição de tamanho que muda no tempo, TTL como parâmetro central e jitter de TTL, picos de requisições que nem sempre são chaves quentes, risco de miss ratio muito baixo, FIFO vs. LRU.
- Giuseppe DeCandia et al., *Dynamo: Amazon's Highly Available Key-value Store*, SOSP 2007 — https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf — embasa: nós virtuais (carga de nó que sai dispersa entre os restantes; nó que entra recebe de todos; capacidade heterogênea), lista de preferência com mais de N nós, roteamento por biblioteca ciente da partição × balanceador genérico.
- Brad Fitzpatrick, *Distributed Caching with Memcached*, Linux Journal, 2004 — https://www.linuxjournal.com/article/7451 — embasa: servidores independentes sem comunicação entre si, escolha do nó no cliente, falha de nó como miss, roteamento ao redor de nó morto pode servir dado velho, cache como dado descartável.

**Blogs**

- AWS Builders' Library, *Caching challenges and strategies* — https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies — embasa: local × externo, inconsistência entre cópias locais, partida a frio em implantações, comportamento modal do cache como dependência, queda para a origem e proteção (coalescência, limite de taxa, TTL suave e duro, cache negativo), teste com cache desligado, métricas e hash consistente para escalar sem invalidação em massa.
- Netflix Technology Blog / InfoQ, *Netflix EVCache Cross-Region Replication* — https://infoq.com/articles/netflix-global-cache — embasa: replicação entre regiões por eventos assíncronos de chave, TTL e instante (sem o valor), filtragem de eventos de baixo valor, retentativas de mutações falhas, compressão em lote, consistência eventual.

**Sites/guias de referência**

- Documentação do Redis, *Scale with Redis Cluster* — https://redis.io/docs/latest/operate/oss_and_stack/management/scaling/ — embasa: espaço dividido em fatias fixas, replicação assíncrona e perda de escritas confirmadas, janela de perda em partição, operações de várias chaves só com co-localização por marcador no nome.
- Documentação do Redis, *Redis cluster specification* — https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/ — embasa: 16384 fatias, tempo limite de nó para detecção de falha e promoção (segundos), minoria recusa escritas após a janela, redirecionamentos durante migração online, leitura em réplicas.
- Documentação do Hazelcast, *Near Cache* — https://docs.hazelcast.com/hazelcast/5.4/cluster-performance/near-cache — embasa: cache próximo para dados de leitura predominante e tamanho pequeno a médio, consistência eventual, invalidação assíncrona que pode se perder com detecção e reconciliação, invalidação em lote, TTL e evicção configurados na camada local, leitura do próprio escrito por política de atualização local, pré-carga de chaves após reinício.
- Documentação do Memcached, *Overview* — https://docs.memcached.org/ — embasa: servidores que não se conhecem, distribuição de chaves no cliente, invalidação direta ao nó dono, evicção LRU e expiração por TTL.
- Documentação do Memcached, *Warm Restart* — https://docs.memcached.org/features/restart/ — embasa: reinício quente com conteúdo preservado em memória, apenas reinício gracioso, escritas e remoções durante a inatividade são perdidas, dependência do relógio para TTL.
- Documentação do EVCache (Netflix), *Features* — https://netflix.github.io/EVCache/features — embasa: cache espelhado por zona, leitura preferencialmente local, sharding dentro da zona, modo somente escrita para nós em redimensionamento, replicação global por serviço próprio.
