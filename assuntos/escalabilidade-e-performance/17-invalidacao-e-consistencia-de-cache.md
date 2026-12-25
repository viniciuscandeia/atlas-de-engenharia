---
assunto: "escalabilidade-e-performance"
topico: "invalidacao-e-consistencia-de-cache"
resumo: "Como manter um cache correto o bastante: expiração, invalidação explícita e por eventos, chaves versionadas, etiquetas, corridas entre leitura e escrita, várias camadas e regiões, cache negativo, leitura das próprias escritas e orçamento de obsolescência."
quando_ler: "ao decidir como um dado em cache deixa de valer depois de uma escrita, ao investigar dado antigo preso no cache, ao colocar cache em frente a réplicas ou várias regiões, ou ao negociar com o negócio quanto atraso é aceitável."
relacionados: [escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/16-padroes-de-leitura-e-escrita-em-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/20-cache-distribuido, escalabilidade-e-performance/21-cache-http, escalabilidade-e-performance/22-cdn, banco-de-dados/17-replicacao-e-replicas-de-leitura, banco-de-dados/23-cdc-captura-de-mudancas, sistemas-distribuidos-e-consistencia, mensageria-e-processamento-assincrono]
---
# Invalidação e consistência de cache

## Conceitos

**O que é o problema.** Um cache guarda uma cópia derivada de um dado cuja fonte de verdade está em outro lugar. A cópia não participa da transação da fonte. Toda escrita na fonte cria uma janela em que a cópia pode estar errada, e toda técnica deste tópico existe para limitar essa janela ou para torná-la explícita. Não existe cache "sempre correto" com custo de leitura próximo de zero: existe cache com **obsolescência máxima declarada** e mecanismos que a cumprem.

**Obsolescência (staleness).** Tempo durante o qual uma leitura pode devolver um valor que já não é o da fonte. Duas classes se comportam de forma diferente:

- **Transitória:** o cache vai convergir quando a invalidação chegar. É o custo normal do desenho e é limitada pelo atraso de propagação.
- **Presa (indefinida):** o cache nunca converge sozinho, porque a invalidação foi perdida, aplicada na ordem errada ou sobrescrita por um preenchimento antigo. Só a expiração por tempo, se existir, encerra o problema. É o defeito a eliminar; a transitória é o preço a negociar.

**Invariante a proteger.** "Toda mudança confirmada na fonte resulta, em tempo finito, em uma invalidação entregue e processada, e nenhum preenchimento calculado a partir de um estado anterior pode sobrescrever um estado posterior." Os dois lados importam: perder a invalidação e aceitar um preenchimento antigo produzem o mesmo sintoma.

**Mecanismos de invalidação**

- **Expiração por tempo (TTL):** a entrada vale por uma duração fixa. Não exige acoplamento com a escrita; a obsolescência é limitada pelo TTL. Tem duas variantes úteis: TTL "suave" (a entrada ainda é servida, mas dispara renovação) e TTL "duro" (a entrada é descartada); entre os dois, pode-se continuar servindo o valor se a fonte falhar.
- **Invalidação explícita na escrita:** o escritor, após gravar na fonte, apaga (ou atualiza) a entrada. Janela transitória mínima, mas o escritor precisa saber todas as chaves afetadas, e a falha da invalidação deixa dado preso.
- **Invalidação orientada a eventos / captura de mudanças:** um processo lê a sequência ordenada de mudanças confirmadas da fonte e invalida as entradas afetadas. Cobre escritas que a aplicação não enxerga (escritas condicionais em várias linhas, ferramentas administrativas, outros serviços). Mecanismo da captura em [banco-de-dados/23](../banco-de-dados/23-cdc-captura-de-mudancas.md); transporte em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).
- **Chaves versionadas / por geração:** a versão faz parte da chave; uma mudança gera chave nova e a antiga deixa de ser lida, sem apagar nada. O espaço das chaves antigas é recuperado por evicção ou TTL.
- **Etiquetas (tags) ou dependências:** cada entrada declara de que depende; invalidar a etiqueta invalida todas as entradas associadas sem enumerar chaves.

**Apagar × atualizar a entrada.** Apagar é idempotente: repetir, reordenar ou perder uma duplicata não muda o resultado final, e o cache já pode perder entradas a qualquer momento (evicção), logo apagar nunca viola uma garantia que o cache já não tenha. Atualizar exige que o novo valor seja calculado e entregue na ordem correta, e duas atualizações concorrentes podem chegar ao cache em ordem inversa à da fonte. Atualizar compra "leitura imediata do novo valor" ao custo de ordenação.

**A corrida canônica (preenchimento antigo após invalidação).**
```
leitor:   miss em K
leitor:   lê K da fonte -> v1
escritor: grava K=v2 na fonte
escritor: apaga K do cache
leitor:   grava K=v1 no cache      // v1 fica preso até o TTL
```
Variantes com a mesma raiz: (a) invalidar *antes* de gravar na fonte; (b) preencher a partir de uma réplica ainda atrasada, que ainda tem v1 mesmo depois da invalidação; (c) duas atualizações da entrada (em vez de apagar) que chegam ao cache em ordem inversa à da fonte; (d) preenchimento de um cache "frio" a partir de um cache "quente" que ainda não recebeu a invalidação; (e) escrita dupla (fonte e cache) sem ordem global, que diverge sem erro visível. A causa comum é que **o cache aceita gravações sem saber se elas são mais novas que o estado atual da fonte**.

**Defesas contra a corrida**, da mais forte para a mais fraca:

1. **Concessão (lease) com ficha:** no miss (ou ao pedir para renovar uma entrada presente), o cache entrega ao leitor uma ficha vinculada à chave; o leitor só consegue gravar apresentando a ficha; uma invalidação da chave anula as fichas emitidas. Equivale a um "load-linked/store-conditional" no cache. Barra todo preenchimento iniciado antes da invalidação; **não** barra o iniciado depois dela que leu uma réplica atrasada. Como efeito colateral, o cache pode limitar a emissão de fichas por chave e fazer os demais leitores esperarem ou receberem um valor obsoleto marcado, o que também reduz o efeito manada (detalhes em [18](./18-stampede-e-modos-de-falha-de-cache.md)).
2. **Versão comparada:** o valor leva a versão gerada pela fonte; a gravação só vale se a versão for maior que a presente (incluindo um marcador de invalidação que guarda a versão). Protege contra reordenação de atualizações e de preenchimentos, inclusive a partir de réplica, **enquanto o marcador existir**. Contra o marcador, rejeite só versão **menor**: rejeitar também a igual impede o valor corrente de voltar ao cache.
3. **Marcador de preenchimento em andamento (placeholder):** antes de ler a fonte, o leitor grava um marcador local; se uma invalidação chegar antes da resposta, o marcador é removido e a resposta é descartada. Útil em cache local de processo.
4. **Retenção da chave apagada (hold-off):** o apagar vem com uma janela durante a qual inserções condicionais ("só se ausente") são rejeitadas. É probabilística: falha se a invalidação atrasar, ou o preenchimento durar, além da janela. "Só se ausente" **sem** a retenção não é defesa: depois do apagar a chave está ausente e o valor antigo entra.
5. **Apagar com atraso / apagar duas vezes:** uma segunda invalidação após um intervalo cobre preenchimentos em voo. Também probabilística; use como reforço, nunca como único mecanismo.
6. **TTL em toda entrada:** não evita a corrida, mas transforma "preso para sempre" em "preso por no máximo TTL".

Nenhuma das defesas 1 a 5 age se a invalidação nunca chega ao cache: aí o limite é o TTL. E todas exigem que a condição seja verificada pelo próprio cache, na mesma operação da gravação; ler, comparar e gravar em passos separados reabre a corrida. No **cache local de processo**, preenchido a partir do compartilhado, a corrida se repete entre a leitura do compartilhado e a gravação local: use o marcador (3) ou aceite o TTL local como teto e o declare.

**Ordem na escrita.** Grave na fonte e só depois invalide. Invalidar antes abre uma janela em que um leitor repreenche a chave com o valor antigo (a fonte ainda não mudou) sem que haja nova invalidação por vir.

**Várias camadas.** Quando a mesma informação passa por cache local de processo, cache compartilhado e cache nas bordas, uma camada externa que se preenche a partir de uma interna ainda obsoleta recria o dado velho. Por isso a invalidação percorre as camadas **da mais próxima da fonte para a mais distante**, e as camadas externas têm TTL e orçamento de obsolescência menores ou iguais ao do dado. Caches que o serviço não controla (navegador, intermediários) só se invalidam por mudança de identificador do recurso ou por tempo; semântica e diretivas em [21](./21-cache-http.md) e purga em [22](./22-cdn.md).

**Várias regiões.** Escrever na região primária e ler em réplicas atrasadas cria duas fontes de erro: o preenchimento da região remota lê a réplica antes que ela tenha aplicado a escrita, e a invalidação pode chegar antes dos dados replicados. Práticas consolidadas: (a) entregar a invalidação a partir do fluxo de replicação da própria réplica, para que ela só chegue depois que a réplica aplicou a mudança; (b) **marcador remoto:** antes de escrever, o escritor grava no cache regional um marcador "esta chave pode estar obsoleta na réplica"; num miss com marcador, a leitura vai à região primária em vez da réplica local, trocando latência por menor chance de dado antigo; (c) enfileirar e reenviar invalidações quando o destino está indisponível. Um marcador remoto, diferente de uma entrada de cache, **não pode ser descartado sem consequência**: é estado de consistência, não cópia descartável.

**Cache negativo.** Guardar também a ausência ("não existe") evita que consultas repetidas a chaves inexistentes atravessem o cache. Exige um valor sentinela que distinga "ausência conhecida" de "nada em cache", TTL bem menor que o das entradas positivas (a chave pode ser criada em seguida) e invalidação na criação. Uma criação logo após uma leitura negativa é a origem clássica de "o usuário criou e não vê". Não protege de chaves aleatórias ilimitadas; para isso, filtro probabilístico de existência ou limitação de taxa.

**Leitura das próprias escritas (read-your-writes) com cache no caminho.** O cache quebra a garantia porque devolve o valor antigo logo após a escrita do próprio usuário. Técnicas, da mais barata à mais cara:

1. Após gravar, o escritor **atualiza ou apaga sincronicamente** a entrada antes de responder; assim o próprio escritor (e quem compartilha aquele cache) já lê o novo valor.
2. **Versão mínima por sessão:** a resposta da escrita devolve a versão confirmada; a sessão a guarda e, ao ler, só aceita entradas com versão maior ou igual; se a entrada for mais antiga, lê da fonte líder.
3. **Roteamento estável:** manter a sessão no mesmo conjunto de caches; trocar de conjunto no meio (failover) pode ler antes de a invalidação chegar.
4. **Leitura crítica:** marcar certas leituras (concessão de acesso de alto risco, saldo que decide um débito) para ignorar o cache e ir à fonte líder.
5. **Janela fixa:** nas leituras de uma sessão logo após uma escrita, por N segundos, ignorar o cache.
A teoria das garantias de sessão fica em [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/); aqui só interessa o efeito no cache.

**Obsolescência limitada e orçamento.** O cache é aceitável quando a obsolescência máxima é um número declarado por tipo de dado, derivado de uma consequência de negócio ("preço exibido pode atrasar 60 s; permissão revogada deve cessar em 5 s; saldo não se cacheia"). A garantia efetiva é `max(atraso de propagação da invalidação, TTL)` só se toda entrada tiver TTL; sem TTL, uma invalidação perdida não tem limite. A obsolescência também precisa ser **medida**: um observador independente compara entradas do cache com a fonte após um atraso, e relata "fração de escritas consistentes em M minutos", separando atraso transitório (re-checar depois) de inconsistência presa.

**Escolha do TTL.** O TTL é um parâmetro de risco, não de desempenho: curto demais derruba a taxa de acerto e aumenta carga na fonte; longo demais aumenta a janela de dado preso. Dois papéis distintos: (a) **mecanismo principal** (sem invalidação por evento): TTL = obsolescência máxima aceita; (b) **rede de segurança** (com invalidação por evento): TTL = tempo máximo que se tolera de dado preso após uma falha de invalidação, normalmente muito maior que o atraso normal. Aplique variação aleatória (jitter) para que entradas carregadas juntas não expirem juntas ([18](./18-stampede-e-modos-de-falha-de-cache.md)).

## Regras

1. **DEVE** declarar a obsolescência máxima aceita por tipo de dado antes de escolher o mecanismo. Porque: sem um número, não há como escolher TTL, mecanismo nem testar o cache.
2. **DEVE** tratar a fonte como a única verdade e o cache como cópia descartável. Porque: então apagar ou perder uma entrada nunca viola correção, só custo.
3. **DEVE** gravar na fonte primeiro e invalidar depois. Porque: invalidar antes permite que um leitor repreencha a chave com o valor antigo sem nova invalidação por vir.
4. **DEVE** definir TTL em toda entrada, mesmo quando há invalidação por evento. Porque: a invalidação pode falhar, atrasar ou ser perdida, e o TTL é o único limite de dado preso nesse caso.
5. **DEVE** impedir que um preenchimento antigo sobrescreva um estado novo, usando concessão com ficha, versão comparada, marcador de preenchimento ou, no mínimo, retenção da chave apagada. A condição é verificada pelo cache na mesma operação da gravação; se o preenchimento pode ler réplica atrasada, a ficha sozinha não basta: some versão com marcador (regra 15). Porque: é a causa mais comum de dado antigo preso.
6. **DEVE** usar versão gerada pela própria fonte (contador ou carimbo de commit atribuído por ela), nunca relógio do cliente. Porque: relógios de clientes divergem, e um carimbo no futuro bloqueia preenchimentos legítimos.
7. **DEVE** incrementar a versão em **toda** mutação que altera o valor lido, inclusive tabelas auxiliares e metadados. Porque: duas versões iguais com conteúdos diferentes tornam a comparação cega e mantêm o dado errado.
8. **DEVE** tornar a invalidação idempotente e tolerante a reordenação e duplicação (apagar, ou marcar com versão mínima). Porque: entrega de eventos é, na prática, "pelo menos uma vez" e fora de ordem entre chaves.
9. **DEVE** preservar o conhecimento da versão mais nova mesmo se a entrada for evictada (marcador de invalidação com versão, tombstone), por prazo maior que o atraso da réplica somado à duração do preenchimento. O marcador aceita versão igual ou maior. Porque: se a entrada nova some, um preenchimento antigo atrasado volta a ser aceito.
10. **DEVE** garantir que falha de invalidação não derrube a escrita, mas seja registrada, repetida e coberta por um segundo mecanismo (captura de mudanças ou TTL). Porque: a escrita na fonte já foi confirmada; reverter é pior que tolerar uma janela.
11. **DEVE** ter um caminho de invalidação em massa (por faixa de chaves, partição ou geração) para quando invalidações forem perdidas permanentemente. Porque: sem ele, a única recuperação é esperar todo o TTL ou esvaziar o cache inteiro.
12. **DEVE** descartar o cache local e reverter para o TTL quando o canal de invalidação for perdido (conexão caída, heartbeat sem resposta). Porque: sem canal, o cache local não sabe que está obsoleto.
13. **DEVE**, em cache local de processo com notificações, impor um TTL máximo e um limite de memória. Porque: protege contra bugs e perdas de notificação e contra crescimento sem limite.
14. **DEVE** invalidar da camada mais próxima da fonte para a mais distante. Porque: invalidar a externa primeiro deixa-a repreencher a partir da interna ainda obsoleta.
15. **DEVE**, com réplicas atrasadas, impedir que o preenchimento use a réplica enquanto a escrita não tiver sido aplicada nela (marcador remoto, leitura na primária, entrega da invalidação pelo fluxo da réplica). Porque: a invalidação correta seguida de preenchimento da réplica atrasada recria o dado velho.
16. **DEVE** definir, para cada fluxo de "o usuário vê o que acabou de gravar", uma técnica explícita de leitura das próprias escritas. Porque: o comportamento padrão do cache-aside não a garante.
17. **DEVE** medir a consistência do cache com um observador independente (fração de entradas divergentes da fonte após M minutos) e alertar sobre inconsistência presa. Porque: dado preso é silencioso e só aparece em reclamação de usuário.
18. **DEVERIA** preferir apagar a atualizar a entrada. Porque: apagar é idempotente e seguro sob reordenação; atualizar exige ordenação e conhecimento do formato derivado.
19. **DEVERIA** combinar três camadas de invalidação em dados importantes: invalidação síncrona no caminho da escrita, captura de mudanças como rede para escritas que a aplicação não vê, e TTL como último limite. Porque: cada uma falha por motivos diferentes.
20. **DEVERIA** usar chaves versionadas para valores imutáveis por versão (conteúdo derivado, resultados de cálculo, fragmentos renderizados) e para esquemas de serialização, calculando o conteúdo a partir da **mesma leitura** que forneceu a versão. Porque: elimina a corrida de preenchimento nessa chave e evita invalidação de massa na troca de formato.
21. **DEVERIA** usar versão por geração (contador de espaço de nomes) para invalidar conjuntos grandes ou listas, com valor que nunca se repita. Porque: uma única escrita invalida milhões de entradas sem enumerá-las, e um contador que volta a um número já usado ressuscita listas antigas.
22. **DEVERIA** aplicar cache negativo com TTL curto e invalidação na criação em consultas por chave inexistente frequentes. Porque: protege a fonte de repetição sem prender a ausência por muito tempo.
23. **DEVERIA** servir valor marcado como obsoleto por breve janela depois de uma invalidação quando a aplicação tolera, em vez de fazer todos aguardarem o recarregamento. Porque: reduz latência e carga em chaves quentes.
24. **DEVERIA** usar TTL suave e duro: renovar após o suave, e continuar servindo o valor existente se a fonte falhar até o duro. Porque: mantém o serviço disponível durante falha da dependência.
25. **DEVERIA** registrar no orçamento de obsolescência quem decidiu o número, a consequência de o dado estar velho e como se mede. Porque: negócio e engenharia precisam enxergar o mesmo contrato.
26. **EVITAR** atualizar a entrada de cache a partir de duas rotas concorrentes (aplicação e evento) sem versão. Porque: a ordem de chegada no cache pode diferir da ordem na fonte.
27. **EVITAR** esvaziar o cache inteiro como forma de invalidar. Porque: provoca partida a frio, avalanche na fonte e perda de dados quentes sem necessidade.
28. **EVITAR** TTL longo como substituto de invalidação para dado cujo erro tem custo de negócio. Porque: o TTL só limita a duração do erro, não evita que ele aconteça.
29. **EVITAR** guardar em cache dado cuja leitura obsoleta tem consequência de segurança ou financeira (permissão, saldo para decisão de débito, credencial) sem (a) prazo máximo de revogação declarado e curto, imposto pelo TTL, (b) invalidação por evento de mudança e (c) leitura na fonte líder para a operação que move dinheiro ou concede acesso de alto risco. Onde o prazo aceitável é zero, não cachear. Porque: durante a janela, o acesso revogado ou o saldo gasto continua valendo. Ver [fundamentos de autorização](../identidade-e-acesso/16-fundamentos-de-autorizacao.md).
30. **EVITAR** usar a mesma estrutura do cache como estado de consistência (marcadores, contadores de versão) sem exceção de evicção. Porque: o descarte "seguro" de entradas passa a quebrar correção.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dado muda raramente e a obsolescência tolerada é de minutos ou mais | Expiração por tempo, TTL = obsolescência aceita, com jitter | Invalidação explícita na escrita |
| Escritas passam por um único ponto de código que sabe as chaves afetadas | Apagar a entrada logo após gravar na fonte, com TTL como rede | Captura de mudanças para cobrir escritas que a aplicação não vê |
| Escritas vêm de várias origens (outros serviços, scripts, escritas condicionais em várias linhas) | Invalidação orientada a eventos por captura de mudanças, mais TTL | Invalidação na escrita apenas se todas as origens forem controladas |
| O valor é função pura de uma versão (conteúdo, artefato renderizado, resultado de cálculo) | Chave versionada: versão na chave, entradas antigas morrem por evicção | Chave estável com invalidação explícita |
| Muitos objetos dependem de um mesmo dado (ex.: tudo de um tenant, listas, fragmentos aninhados) | Etiqueta ou contador de geração para invalidar em bloco | Enumerar as chaves, se forem poucas e conhecidas |
| Há risco de preenchimento antigo sobrescrever o novo | Concessão com ficha ou versão comparada no cache | Marcador de preenchimento (cache local) ou retenção da chave apagada, aceitando risco residual |
| O cache aceita gravação condicional por versão | Gravar só se a versão não for menor que a do marcador nem que a presente; manter marcador de invalidação com versão | Concessão com ficha, ou apagar duas vezes com atraso como reforço |
| Preenchimento ocorre a partir de réplica atrasada | Ler da primária (ou réplica atualizada) quando houver marcador de escrita recente | Entregar a invalidação pelo fluxo de replicação da réplica |
| Várias camadas (local, compartilhada, borda) | Invalidar da fonte para fora; TTLs externos ≤ orçamento | Aceitar obsolescência = soma dos TTLs das camadas e documentá-la |
| O usuário deve ver a própria escrita imediatamente | Invalidar/atualizar sincronamente antes de responder e carregar versão mínima por sessão | Ignorar o cache nas leituras da sessão por uma janela curta |
| Consistência tem custo de negócio (permissões, saldo) | Ler da fonte líder (leitura crítica) na operação que move dinheiro ou concede acesso de alto risco; onde o prazo aceitável é zero, não cachear | Cache com TTL igual ao prazo de revogação declarado (segundos) e invalidação por evento, aceitando a janela |
| Muitas consultas por chaves que não existem | Cache negativo com TTL curto + invalidação na criação | Filtro probabilístico de existência na frente do cache |
| Chave quente apagada e carga alta na fonte | Marcar como obsoleto por breve janela e permitir uma única renovação | Atualizar a entrada em vez de apagar, se a ordenação for garantida |
| O número aceitável de dado obsoleto é zero | Não usar cache nesse caminho | Reduzir o escopo do cache ao que tolera atraso |

> Nota (posição minoritária): parte dos sistemas prefere **atualizar** a entrada na escrita (escrita síncrona no cache ou "write-through") em vez de apagar, para dar leitura imediata do novo valor e evitar o miss logo depois de uma escrita em chave quente. A posição dominante em cache de leitura é apagar, por causa da idempotência e da insensibilidade a reordenação; atualizar só é seguro quando há ordem total por chave (versão comparada ou um único escritor por chave) e quando o formato derivado é calculável no ponto de escrita. Padrões de escrita em [16](./16-padroes-de-leitura-e-escrita-em-cache.md).

> Nota (posição minoritária): alguns desenhos substituem o apagar por um **marcador de invalidação** (uma entrada que guarda a versão) em vez de remover a chave. Isso preserva o conhecimento da versão contra preenchimentos antigos e dispensa a janela de retenção, ao custo de memória e de um passo extra na leitura.

> Nota (posição minoritária): chaves versionadas são frequentemente descritas como "invalidação sem invalidar". Não eliminam obsolescência: a leitura ainda precisa descobrir a versão corrente, e se esse passo vem de outro cache, o problema apenas muda de lugar. Funcionam melhor quando a versão vem de um campo da própria linha lida na fonte ou de um objeto pai já carregado.

## Checklist

**Ao planejar**

- [ ] Existe um número de obsolescência máxima por tipo de dado, com a consequência de negócio escrita.
- [ ] Cada dado tem um mecanismo principal de invalidação e um segundo como rede (evento ou TTL).
- [ ] Toda entrada tem TTL, com jitter, e o TTL está justificado pelo orçamento.
- [ ] A ordem "gravar na fonte, depois invalidar" está desenhada e testada.
- [ ] A corrida de preenchimento antigo tem defesa nomeada (ficha, versão, marcador, retenção).
- [ ] A versão vem da fonte e sobe em toda mutação relevante.
- [ ] Lista de origens de escrita está completa (aplicação, outros serviços, ferramentas, migrações) e cada uma invalida o cache.
- [ ] Camadas de cache mapeadas, com ordem de invalidação e orçamento por camada.
- [ ] Réplicas atrasadas e múltiplas regiões tratadas (marcador, leitura na primária, invalidação pelo fluxo da réplica).
- [ ] Fluxos de "ver a própria escrita" têm técnica escolhida.
- [ ] Existe invalidação em massa e plano de recuperação para perda de invalidações.
- [ ] Dados cujo erro é inaceitável estão fora do cache.

**Ao revisar**

- [ ] Nenhuma invalidação ocorre antes da escrita na fonte.
- [ ] O caminho de preenchimento não aceita valor sem verificar ficha ou versão, e o valor corrente volta ao cache depois de uma invalidação.
- [ ] Falha de invalidação é registrada, repetida e não derruba a escrita.
- [ ] Cache local descarta tudo ao perder o canal de notificação e tem TTL máximo e limite de memória.
- [ ] Marcadores de estado (versão, leitura recente) não podem ser evictados como entradas comuns.
- [ ] Cache negativo tem TTL curto e é limpo na criação.
- [ ] Há métrica de consistência medida de fora (fração divergente após M minutos) e alerta sobre dado preso.
- [ ] Há teste com escritas e leituras concorrentes que provoca a corrida canônica.
- [ ] Os TTLs reais conferem com o orçamento de obsolescência documentado.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Usuários relatam que o valor antigo reaparece depois de atualizado e só some após o TTL | Corrida de preenchimento antigo: adicionar ficha, versão comparada ou marcador; verificar réplica atrasada |
| A aplicação apaga a chave e depois grava no banco | Inverter: gravar primeiro, invalidar depois |
| Invalidação por evento é a única proteção e uma falha deixa o dado errado por dias | Adicionar TTL em toda entrada e invalidação em massa por faixa |
| Versão do valor é o relógio do servidor da aplicação | Usar contador ou carimbo de commit da fonte |
| Duas rotas (escrita da aplicação e evento) atualizam a mesma entrada | Passar a apagar, ou ordenar por versão; uma única rota escreve |
| Duas versões iguais com conteúdos diferentes no cache e na fonte | Garantir que toda mutação (inclusive tabelas auxiliares) incrementa a versão |
| Pico de leituras na fonte logo após cada implantação ou troca de formato | Versão no formato na chave e migração gradual, nunca esvaziar tudo |
| Entradas de uma camada externa continuam antigas depois de invalidar a interna | Inverter a ordem de invalidação; reduzir TTL externo |
| Réplica na outra região devolve dado antigo e o cache o grava de novo | Marcador remoto ou leitura da primária enquanto a escrita não for aplicada na réplica |
| "Criei e não aparece" | Cache negativo sem invalidação na criação; reduzir TTL negativo e limpar na criação |
| Cache local de processo servindo dado que o compartilhado já não tem | Notificações de invalidação, TTL máximo, descarte ao perder o canal |
| Cache usado para permissão ou saldo com TTL de minutos | Prazo de revogação declarado em segundos com invalidação por evento, ou leitura crítica na fonte líder |
| Ninguém sabe qual é a obsolescência máxima de cada dado | Criar o orçamento de obsolescência por tipo de dado e publicar |
| Contagem de "acertos" alta e queixas de dado errado | Medir consistência (comparação com a fonte), não só taxa de acerto |
| Marcadores de consistência guardados com as entradas descartáveis e sumindo por evicção | Isolá-los em área sem evicção ou aceitar a perda explicitamente |

## Exemplo agnóstico

Pseudocódigo de um cache-aside com ficha, versão comparada, invalidação em três camadas e leitura das próprias escritas. A API do cache é hipotética e neutra.

```
// ---- API assumida do cache (cada operação é atômica no cache) ---------
// obter(k) -> HIT(valor, versao) | MISS(ficha, versao_min) | ESPERE | FALHA
//             | OBSOLETO(valor, versao, obsoleto_ha, versao_min, ficha ou nulo)
//    versao_min vem do marcador de invalidação (0 se não houver); a ficha tem prazo curto
// gravar(k, v, versao, ficha) -> OK | REJEITADO | FALHA
//    rejeita se a ficha foi anulada ou venceu, se versao < versao_min do marcador
//    ou se versao < versao do valor presente; versão IGUAL é aceita (mesmo conteúdo, só renova o prazo)
// invalidar(k, v) -> anula as fichas de k; marcador = max(marcador, v);
//    remove, ou marca como obsoleto, o valor com versao < v; idempotente e indiferente à ordem

CONSTANTES
  TTL_ENTRADA      = 10 min  + jitter(0..20%)   // teto quando a invalidação se perde
  TTL_NEGATIVO     = 30 s
  TTL_MARCADOR     > maior atraso de réplica + prazo da leitura na fonte   // antes disso não pode sumir
  ATRASO_ACEITO[pedido] = 5 s                   // por quanto tempo servir o valor já marcado obsoleto

// ---- leitura ---------------------------------------------------------
função ler(id, sessao):
  k   = chave("pedido", id)
  min = sessao.versao_minima[k] ou 0            // leitura das próprias escritas: vale em TODOS os ramos
  r   = cache.obter(k)
  se r é ESPERE: aguardar alguns ms; r = cache.obter(k)       // uma vez; se seguir ESPERE, vai à fonte

  se r é HIT:
     se r.versao >= min: devolver conteudo(r.valor)           // conteudo(AUSENTE) = nulo
     cache.invalidar(k, min)                    // a invalidação da própria escrita se perdeu: repetir
  se r é OBSOLETO e r.ficha == nulo e r.versao >= min e r.obsoleto_ha <= ATRASO_ACEITO[pedido]:
     devolver conteudo(r.valor)                 // outro leitor tem a ficha e está renovando

  // vai à fonte, sob limite de concorrência (ver 18)
  exigida = max(min, r.versao_min ou 0)
  linha   = fonte.ler(id)                       // pode ser réplica; inclui linha.versao
  se (linha == nulo e exigida > 0) ou (linha != nulo e linha.versao < exigida):
     linha = fonte_lider.ler(id)                // a réplica ainda não aplicou a escrita

  se r tem ficha:                               // sem ficha (ESPERE, FALHA) não grava
     se linha == nulo: cache.gravar(k, AUSENTE, exigida, r.ficha, ttl = TTL_NEGATIVO)
     senão:            cache.gravar(k, linha, linha.versao, r.ficha, ttl = TTL_ENTRADA)
     // REJEITADO ou FALHA: seguir; a resposta já está em mãos
  devolver linha

// ---- escrita ---------------------------------------------------------
função escrever(id, mudanca, sessao):
  k = chave("pedido", id)
  (v, dono) = fonte.transacao:         // 1. grava na fonte primeiro
        aplicar(mudanca)               //    exclusão também gera versão; recriar continua a contagem
        versao += 1                    //    versão sobe em TODA mutação relevante
        devolver (versao, dono)        //    (inclusive tabelas auxiliares)
  sessao.versao_minima[k] = v          // 2. guardar por prazo >= TTL_ENTRADA, não "até a próxima leitura"
  tentar:
     cache.invalidar(k, v)             // 3. depois invalida; síncrono, antes de responder
     invalidar_listas(dono)            //    dependentes (ver geração, abaixo)
  falha: registrar e enfileirar nova tentativa   // a escrita NÃO falha por isso
  devolver OK
  // queda do processo entre 1 e 3: quem invalida é a captura de mudanças; sem ela, só o TTL

// ---- captura de mudanças (rede para escritas que a aplicação não vê) ----
para cada mudanca_confirmada em fluxo_de_mudancas(fonte):     // ordem por chave
  cache.invalidar(chave(mudanca.tabela, mudanca.id), mudanca.versao)   // idempotente
  invalidar_listas(mudanca.dono)
  confirmar posição no fluxo só depois das duas; em falha, repetir
  se atraso(fluxo) > limite: alertar                          // consistência medida

// ---- invalidação em massa por geração (listas, locatário) -------------
função chave_lista(dono):              // calcular ANTES de ler a fonte; ler a lista na líder ou aceitar o
                                       // atraso da réplica até o TTL (lista não tem versão mínima por sessão)
  g = cache.obter_ou_criar("geracao:" + dono, id_unico())   // atômico; fora da evicção
  devolver "lista:" + dono + ":g" + g
função invalidar_listas(dono):  cache.gravar("geracao:" + dono, id_unico())   // 1 operação
// Geração é valor que nunca se repete, não contador iniciado em 0: perdê-la vira miss do conjunto.
// Failover para réplica atrasada do cache pode restaurar a geração anterior e, com ela, listas velhas:
// o TTL da lista é o teto; para encurtar, trocar um prefixo global de época na promoção.

// ---- chave versionada (valor imutável por versão) ----------------------
função ler_renderizado(id):
  linha = fonte.ler(id)                         // versão E conteúdo na mesma leitura
  k = "render:" + id + ":v" + linha.versao      // mudou a versão, mudou a chave
  devolver cache.obter_ou_calcular(k, () => calcular_render(linha))   // recebe a linha, não o id
```

O que o exemplo garante e o que não garante:

| Situação | Resultado |
|---|---|
| Preenchimento lento que termina depois da escrita | Rejeitado: a invalidação anulou a ficha |
| Réplica atrasada lida depois da invalidação | O marcador manda ler a líder; nada antigo é gravado enquanto o marcador existir |
| Invalidação perdida ou cache fora na hora da escrita | A sessão que escreveu vê o valor novo; as **demais** podem ver o antigo até a nova tentativa, a captura de mudanças ou, no pior caso, o TTL |
| Cache fora do ar na leitura | Vai à fonte sem gravar; o limite de concorrência protege a fonte |
| Cache perde marcadores (reinício, failover para réplica atrasada) | Volta a valer só o TTL como teto |
| Entre a confirmação na fonte e a invalidação | Outras sessões leem o valor antigo: o cache não é linearizável |

Orçamento de obsolescência, formato recomendado para ser publicado:

```
dado:            perfil_do_usuario
fonte:           banco primário, tabela "perfil"
obsolescencia_normal: 5 s       // com a invalidação entregue; medida. Decidido por: PO de contas
obsolescencia_max: 12 min       // invalidação perdida: TTL de rede com jitter; consequência: nome antigo na tela
minha_escrita:   obrigatória     // versão mínima por sessão
mecanismo:       invalidação síncrona + captura de mudanças + TTL de rede (10 min + até 20%)
medicao:         fração de entradas divergentes após 1, 5 e 10 min; alerta > 1 em 100 mil
fora_deste_orcamento: permissões de acesso (têm prazo de revogação próprio, ver regra 29)
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 5 (réplicas e garantias de leitura das próprias escritas), cap. 11 (manter sistemas derivados sincronizados, captura de mudanças, escrita dupla) e cap. 12 (derivação de dados) (não aberto: citado por conhecimento consolidado; confirmado pela fonte aberta do próprio autor listada a seguir e por Nishtala et al.) — embasa: cache como dado derivado, perigo da escrita dupla, leitura das próprias escritas com réplicas assíncronas.
- Material do mesmo autor que sintetiza o capítulo 11: Martin Kleppmann, "Using logs to build a solid data infrastructure (or: why dual writes are a bad idea)" — https://martin.kleppmann.com/2015/05/27/logs-for-data-infrastructure.html — embasa: corrida de escrita dupla que diverge em silêncio, derivar caches de um log ordenado, perda de leitura das próprias escritas em derivados assíncronos.

**Artigos/papers**

- Rajesh Nishtala et al., "Scaling Memcache at Facebook", NSDI 2013 — https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf (texto extraído do PDF) — embasa: apagar em vez de atualizar por idempotência; concessões contra escrita antiga e efeito manada; valor obsoleto marcado após apagar; retenção da chave apagada ao aquecer um cache frio; marcador remoto e invalidação a partir do log de transações em várias regiões; reenvio de invalidações em falha.
- Nathan Bronson et al., "TAO: Facebook's Distributed Data Store for the Social Graph", USENIX ATC 2013 — https://files.usenix.org/s3fs-public/cdn/atc13-bronson.pdf (texto extraído do PDF) — embasa: versão comparada contra reordenação de atualizações, volta no tempo por evicção, leitura das próprias escritas por atualização síncrona no escritor, leitura crítica na primária, invalidação em massa por fragmento, violação de leitura das próprias escritas em failover de camada.
- Cary G. Gray e David R. Cheriton, "Leases: An Efficient Fault-Tolerant Mechanism for Distributed File Cache Consistency", SOSP 1989 — lido apenas por resenha técnica: https://blog.acolyer.org/2014/10/31/leases-an-efficient-fault-tolerant-mechanism-for-distributed-file-cache-consistency/ — embasa: concessão com prazo, escolha do prazo (custo de renovação × falso compartilhamento), consistência tolerante a falha e dependência de relógios.

**Blogs**

- Engineering at Meta, "Cache made consistent" — https://engineering.fb.com/2022/06/08/core-infra/cache-made-consistent/ — embasa: corrida entre preenchimento e invalidação; versão por valor e a lacuna quando a versão nova é evictada; observador independente e métrica "N noves em M minutos"; caso em que versões iguais escondiam conteúdo divergente.
- Engenharia da Uber, "How Uber Serves over 150 Million Reads per Second from Integrated Cache with Stronger Consistency Guarantees" — https://www.uber.com/us/en/blog/how-uber-serves-over-150-million-reads/ — embasa: TTL + captura de mudanças insuficientes; invalidação síncrona no caminho da escrita com carimbos de commit; marcadores de invalidação em vez de apagar; falha de invalidação não derruba a escrita; staleness medida com atraso induzido; TTL maior com consistência medida; cache negativo e leitura das próprias escritas.
- AWS Builders' Library, "Caching challenges and strategies" — https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies — embasa: TTL escolhido pela tolerância e métricas; TTL suave e duro; cache negativo com TTL próprio; cuidado com invalidação em massa; coerência de cache local × externo.
- David Heinemeier Hansson, "How key-based cache expiration works" — https://signalvnoise.com/posts/3113-how-key-based-cache-expiration-works — embasa: chaves versionadas por carimbo, entradas antigas deixadas para evicção, aninhamento com propagação da versão ao pai, prefixo de versão para mudança de formato e limites do método.
- OneUptime, "How to Implement Negative Caching in Redis" — https://oneuptime.com/blog/post/2026-03-31-redis-negative-caching/view — embasa: sentinela para ausência, TTL negativo menor, limpeza na criação (somente conceitos gerais de cache negativo).

**Sites/guias de referência**

- Microsoft Azure Architecture Center, "Caching guidance" — https://learn.microsoft.com/en-us/azure/architecture/best-practices/caching — embasa: expiração, invalidar na escrita × write-through, concorrência otimista e pessimista, cache local com compartilhado, obsolescência e consistência eventual.
- Microsoft Azure Architecture Center, "Cache-Aside pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/cache-aside — embasa: ordem "atualizar a fonte antes de remover do cache", preenchimento a partir de réplica atrasada, cache local.
- Documentação do Redis, "Client-side caching reference" — https://redis.io/docs/latest/develop/reference/client-side-caching/ — embasa: invalidação com rastreamento de chaves lidas, corrida entre resposta e invalidação e marcador de preenchimento, descarte do cache ao perder o canal, TTL máximo e limite de memória.
- Documentação do Redis, "Client-side caching introduction" — https://redis.io/docs/latest/develop/clients/client-side-caching/ — embasa: descarte do cache local ao perder a conexão, uso de conexão sem cache para dados que mudam muito.
- Documentação do Symfony, "Cache invalidation" (tags) — https://symfony.com/doc/7.2/components/cache/cache_invalidation.html — embasa: invalidação por etiquetas com números de versão de etiqueta guardados em armazenamento separado.
- Martin Fowler, "TwoHardThings" — https://martinfowler.com/bliki/TwoHardThings.html — embasa: apenas a citação de Phil Karlton sobre invalidação de cache ser difícil.
