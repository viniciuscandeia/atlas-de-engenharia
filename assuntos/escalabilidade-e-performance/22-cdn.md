---
assunto: "escalabilidade-e-performance"
topico: "cdn"
resumo: "Como usar uma rede de entrega pela borda como camada de escala e latência: o que colocar atrás dela, chave de cache e normalização, hierarquia e escudo de origem, purga, conteúdo dinâmico, computação na borda, dimensionamento da origem e comportamento em falha."
quando_ler: "ao decidir o que servir pela borda, desenhar a chave de cache da CDN, escolher a estratégia de invalidação, dimensionar a origem atrás de uma CDN, adicionar lógica na borda ou planejar o que acontece se a CDN ou a origem falharem."
relacionados: [escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/07-orcamento-de-latencia, escalabilidade-e-performance/09-desempenho-de-rede-e-comunicacao, escalabilidade-e-performance/10-reducao-de-trabalho-no-caminho-da-requisicao, escalabilidade-e-performance/13-balanceamento-de-carga, escalabilidade-e-performance/14-hash-consistente-e-distribuicao-de-chaves, escalabilidade-e-performance/15-fundamentos-e-camadas-de-cache, escalabilidade-e-performance/17-invalidacao-e-consistencia-de-cache, escalabilidade-e-performance/18-stampede-e-modos-de-falha-de-cache, escalabilidade-e-performance/21-cache-http, escalabilidade-e-performance/23-elasticidade-e-autoscaling, escalabilidade-e-performance/24-capacity-planning]
---
# CDN e entrega pela borda

## Conceitos

**CDN (rede de distribuição de conteúdo)** é uma frota de servidores de cache e de proxy reverso espalhada em muitos **pontos de presença (PoPs)** próximos dos usuários, operada como serviço único na frente da **origem** (a fonte autoritativa do conteúdo). Resolve dois problemas distintos:

1. **Latência**: o usuário termina a conexão (transporte e criptografia) no PoP mais próximo, pagando poucos milissegundos de ida e volta em vez de dezenas ou centenas até a origem. Um acerto de cache é servido dali.
2. **Escala e proteção da origem**: a maior parte das requisições nunca chega à origem. A capacidade que a origem precisa ter passa a depender da **taxa de erro de cache** (miss) e não do tráfego total.

**Mapeamento do usuário ao PoP.** A CDN direciona cada usuário a um PoP saudável e próximo, em geral por resolução de nomes dependente da localização do resolvedor ou por roteamento anycast. O mapeamento usa medições contínuas de latência, carga e falhas. O PoP escolhido não é sempre o mais próximo geograficamente: carga, política de interconexão e falhas redirecionam parte do tráfego para PoPs remotos, o que fragmenta o cache e reduz a taxa de acerto de cada PoP.

**Fluxo de uma requisição cacheável.**
```
usuário -> PoP de borda (nível inferior) -> [PoP escudo / nível superior] -> origem
   hit na borda: responde aqui
   miss na borda: pergunta ao nível superior; só um miss no nível superior vai à origem
   resposta volta pelo mesmo caminho e é guardada em cada nível
```

**Classes de conteúdo.**

| Classe | Exemplo | Tratamento |
|---|---|---|
| Estático versionado | arquivos com hash do conteúdo no nome | TTL muito longo, imutável, nunca purgar |
| Estático não versionado | imagens, documentos publicados | TTL longo + purga explícita ou revalidação |
| Dinâmico público e compartilhado | página de catálogo, resposta de API pública, feed | TTL curto (segundos), purga por etiqueta, servir obsoleto enquanto revalida |
| Parcialmente cacheável | página com esqueleto comum e bloco personalizado | cachear o esqueleto e buscar o bloco personalizado à parte |
| Personalizado ou privado | dados de conta, carrinho, resposta autenticada | não cachear na borda; no máximo acelerar o trajeto até a origem |
| Mídia em segmentos e arquivos grandes | vídeo sob demanda, instaladores | segmentos pequenos, cache por faixa de bytes, pré-posicionamento |

**Taxa de acerto.** Distinguir *request hit ratio* (acertos ÷ requisições) de *byte hit ratio* (bytes servidos da borda ÷ bytes totais) e **offload da origem** (fração do tráfego que não chegou à origem). Meta usual para sites com conteúdo majoritariamente público: cerca de 90% de acerto na borda. Em cadeias de cache o acerto de cada camada é multiplicativo na redução de carga: um miss na borda seguido de miss no escudo conta como dois misses, mas só uma requisição chega à origem.

Estudo de uma pilha real de entrega de fotos mostrou a divisão do tráfego por camada: 65,5% resolvido no navegador, 20,0% na borda, 4,6% no cache de origem e 9,9% no armazenamento. Os acertos concentram-se em poucos objetos muito populares (o 0,03% mais popular tinha acerto próximo de 100%), a popularidade segue distribuição tipo Zipf, e o expoente cai em camadas mais profundas porque as camadas superiores absorvem a cabeça da distribuição. Consequência: a cauda longa (objetos pouco populares) é onde a CDN erra, e é onde a hierarquia de cache e o tamanho do cache ajudam.

**Hierarquia e escudo de origem.** Sem hierarquia, cada PoP em miss pergunta à origem; para um objeto novo popular, centenas de PoPs fazem a mesma busca. Com **hierarquia de cache** (níveis inferiores perto do usuário, níveis superiores bem conectados) ou com um **escudo de origem** (um PoP designado, próximo da origem, único autorizado a buscar nela), só os níveis superiores falam com a origem. Efeitos: menos requisições e menos banda na origem, acerto maior (conteúdo concentrado em poucos caches), e a origem gerencia algumas dezenas de conexões persistentes em vez de milhares. Há custo: um acerto no escudo é mais lento para o usuário do que um acerto na borda, porque há um salto a mais; e a escolha do nível superior distante do usuário aumenta a latência de cauda em miss (variantes regionais colocam um nível intermediário para mitigar isso).

**Distribuição de chaves entre servidores de um PoP.** Dentro de um PoP, e entre níveis, a CDN decide qual servidor guarda cada objeto por hash consistente da chave de cache. Assim cada objeto vive em poucos servidores, o espaço agregado de cache é somado em vez de replicado, e adicionar ou remover servidores remapeia pouco conteúdo. Ver [Hash consistente e distribuição de chaves](./14-hash-consistente-e-distribuicao-de-chaves.md). A origem técnica da ideia é a árvore de caches com mapeamento por hash para evitar pontos quentes de conteúdo popular.

**Aceleração de conteúdo dinâmico.** Mesmo quando não cacheável, a resposta tende a chegar mais rápido por uma CDN porque: (a) a conexão com o usuário termina perto dele; (b) o trecho entre PoP e origem usa **conexões persistentes pré-aquecidas** (sem handshake de transporte e criptografia por requisição) e janelas de transporte já ajustadas; (c) a CDN pode escolher rotas alternativas melhores que o roteamento padrão entre redes; (d) a compressão e a pré-busca de recursos embutidos reduzem viagens. Relatos de operadoras indicam ganhos de 30% a 50% para transações pequenas via sobreposição de rotas. O ganho é maior quanto mais distante o usuário da origem e menor o corpo da resposta.

**Computação na borda.** Código executado no PoP, em ambiente isolado e leve, no caminho da requisição: reescrita de URL, roteamento, testes A/B, verificação de token, normalização de chave, montagem de página a partir de fragmentos, respostas sintéticas. Tempo de CPU e número de subrequisições são limites **de plano**, que mudam: em uma plataforma de referência, em dezembro de 2026, 10 ms de CPU por requisição no nível gratuito e até 5 minutos no pago; confira o limite vigente. Os limites **estruturais** são outros: memória por isolado na casa de 128 MB, ausência de estado local confiável entre requisições e distância até os dados. Faz sentido para lógica **curta, sem estado e sem dependência de dado quente centralizado**.

## Regras

1. **DEVE** colocar o maior volume possível de tráfego público atrás da CDN, preferindo servir o domínio inteiro por ela (com regras por caminho) em vez de apenas um subdomínio de estáticos. Porque: a borda só ajuda o que passa por ela, e um domínio único evita conexões e handshakes adicionais no cliente.
2. **DEVE** nomear recursos estáticos com identificador derivado do conteúdo (hash) e servi-los com TTL de meses a 1 ano e diretiva de imutabilidade. Porque: elimina a necessidade de purga e de revalidação; atualizar é publicar uma URL nova e mudar a referência.
3. **DEVE** definir **explicitamente** a chave de cache por classe de conteúdo, listando o que entra (caminho, parâmetros relevantes, poucas variantes) e o que não entra. Porque: a chave padrão costuma incluir tudo da URL e fragmenta o cache; uma chave excessivamente larga serve conteúdo errado.
4. **DEVE** remover da chave parâmetros que não alteram a resposta (rastreamento, sessão, tempo de cliente) e ordenar os restantes. Porque: `?a=1&b=2` e `?b=2&a=1` não podem ocupar entradas diferentes.
5. **DEVE** normalizar os cabeçalhos que participam da variação (codificação aceita, idioma, tipo de dispositivo) para um conjunto pequeno e fechado de valores antes de entrarem na chave. Porque: o valor bruto de `Accept-Language` ou `User-Agent` tem cardinalidade enorme e destrói o acerto.
6. **DEVE** garantir que **toda entrada que altera a resposta esteja na chave** (ou que a resposta não seja cacheável). Porque: entrada que muda a resposta mas não está na chave permite servir a variante errada a outro usuário e abre envenenamento de cache.
7. **NUNCA** cachear na borda resposta personalizada ou autenticada sem que a identidade (ou a classe de acesso) faça parte da chave de forma controlada; o padrão seguro é marcar essas respostas como privadas e não armazenáveis em cache compartilhado. Porque: é a falha mais grave da camada (vazamento entre usuários).
8. **DEVE** impedir que respostas públicas emitam cookies de sessão ou de rastreamento. Porque: a maioria das CDNs não armazena resposta com cookie de definição, ou a armazena e a serve com o cookie de outro usuário.
9. **DEVE** separar a política de cache da CDN da política do navegador, usando o mecanismo de controle direcionado a CDN (cabeçalho específico de cache de CDN) ou regras da própria CDN quando os TTLs devem diferir. Porque: o navegador não pode ser purgado, então TTL de navegador deve ser curto ou imutável; a CDN pode ter TTL longo porque pode ser purgada. Ver [Cache HTTP](./21-cache-http.md).
10. **DEVE** habilitar servir resposta obsoleta durante revalidação e em caso de erro da origem, com janelas limitadas. Porque: esconde a latência da revalidação, e mantém o serviço no ar quando a origem falha ou está lenta.
11. **DEVE** habilitar **colapso de requisições** (uma única busca na origem para N requisições simultâneas ao mesmo objeto em miss) na borda e no escudo. Porque: sem ele, um objeto novo ou recém-purgado gera N buscas idênticas à origem. Ver [Stampede e modos de falha de cache](./18-stampede-e-modos-de-falha-de-cache.md).
12. **DEVE** usar hierarquia de cache ou escudo de origem quando a origem for cara, o catálogo for grande ou o tráfego vier de muitas regiões. Porque: reduz carga e conexões na origem e eleva o acerto agregado.
13. **DEVERIA** escolher o PoP de escudo (ou o nível superior) próximo da origem e com boa capacidade; se a origem estiver em mais de uma região, usar escudo por origem. Porque: o trecho escudo-origem é o que não pode ser lento nem instável.
14. **DEVE** preferir **purga por etiqueta** (chave substituta atribuída pela aplicação a cada resposta) para conteúdo dinâmico e **versionamento de URL** para estático. Porque: a aplicação sabe quais respostas dependem de quais entidades; purga por caminho não cobre dependências.
15. **DEVE** tratar a purga como operação **assíncrona e eventual**: medir o tempo de propagação real, nunca assumir efeito instantâneo para requisitos de conformidade, e nunca depender da purga para corrigir vazamento sem também invalidar a origem do vazamento. Porque: há atraso entre o pedido e a remoção em todos os PoPs; navegadores e proxies intermediários não são alcançados.
16. **DEVERIA** preferir **purga suave** (marcar como obsoleto e revalidar em segundo plano) a purga dura, exceto quando o conteúdo precisa sumir imediatamente (erro legal, dado vazado). Porque: purga dura de conteúdo popular provoca estouro de miss na origem.
17. **EVITAR** purga total do cache (todos os objetos) em horário de pico. Porque: zera o acerto e joga todo o tráfego na origem; se inevitável, escalonar por prefixo e confirmar a capacidade da origem antes.
18. **DEVE** dimensionar a origem para o **pior caso de miss** (partida a frio, purga ampla, falha de um nível, objeto novo viral), não só para o tráfego médio com cache aquecido. Porque: a origem desprotegida é o ponto único de falha quando a borda erra. Ver [Capacity planning](./24-capacity-planning.md).
19. **DEVE** limitar conexões e taxa por PoP de origem (limitador na origem ou na CDN para o trecho de volta) e aceitar apenas tráfego vindo da CDN (lista de endereços da CDN, autenticação do trecho, ou túnel privado). Porque: sem isso, quem descobrir o endereço da origem a contorna, anulando proteção e cache.
20. **DEVE** servir arquivos grandes e mídia em **segmentos** (blocos de poucos segundos ou poucos MB) com suporte a requisição por faixa de bytes e cache por faixa ou por bloco. Porque: objetos inteiros de GB não cabem bem no cache, e um miss no começo bloquearia todo o download; segmentos aquecem e distribuem a carga.
21. **DEVERIA** pré-posicionar (pré-aquecer) conteúdo previsível (lançamento, evento, catálogo popular) nos níveis superiores ou nas bordas, em horário de baixo tráfego. Porque: converte o miss de partida a frio em acerto antes da demanda.
22. **DEVE** limitar a lógica na borda ao que é curto, sem estado forte e idempotente, com orçamento de CPU e de subrequisições medido, e com caminho de contingência (ignorar o código e passar à origem, ou fechar com erro explícito, conforme a criticidade). Porque: a borda é um ambiente restrito; falha de código lá afeta todos os PoPs de uma vez.
23. **DEVERIA** manter a lógica de negócio na origem e na borda apenas o que reduz viagens (normalizar chave, rotear, validar token sem consulta, montar fragmentos). Porque: dado e regra distribuídos pelos PoPs dificultam consistência, teste e depuração.
24. **DEVE** definir o comportamento de falha da CDN e da origem antes de ir a produção e **testá-lo** (injeção de falha): origem fora, PoP fora, CDN fora, purga travada. Porque: cache que esconde falha da origem vira dependência crítica e só aparece em incidente. Ver [Resiliência e tolerância a falhas](../resiliencia-e-tolerancia-a-falhas/).
25. **DEVERIA** observar, por classe de conteúdo: taxa de acerto de requisições e de bytes, offload da origem, latência p50/p95/p99 por região, proporção de resposta obsoleta, tempo de propagação de purga, taxa de erro 5xx da borda e da origem, e razão de miss no escudo. Porque: a média global esconde classes inteiras com acerto zero. Ver [Observabilidade e operação](../observabilidade-e-operacao/).
26. **EVITAR** que a CDN seja o único lugar em que uma regra de negócio ou de segurança é aplicada. Porque: o caminho direto à origem, o cache antigo e o PoP em falha ignoram a regra.
27. **DEVERIA** considerar múltiplos provedores de CDN apenas quando a disponibilidade exigida superar a de um provedor, a demanda de capacidade exigir, ou houver restrição regional; senão manter um e investir em contingência de origem. Porque: múltiplos provedores multiplicam configuração, purga, semântica divergente e custo.
28. **DEVE**, quando a atualidade depende de purga por evento, (a) escolher o TTL de borda como a maior defasagem tolerada se a purga se perder, e não como "longo"; (b) registrar o pedido de purga na mesma transação da escrita (tabela de saída) e reenviar até confirmar; (c) purgar depois que a escrita estiver visível para a leitura que a origem usa ao revalidar, ou repetir a purga após o atraso de replicação; (d) purgar todos os níveis. Porque: queda entre gravar e purgar, réplica atrasada ou um nível esquecido repõem a cópia antiga como fresca pelo TTL inteiro. Ver [invalidação](./17-invalidacao-e-consistencia-de-cache.md), regras 5 e 10.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Recurso estático que muda com o release | Hash no nome, TTL de ano, imutável, sem purga | Se a URL não pode mudar, TTL moderado + purga por etiqueta |
| Conteúdo público dinâmico e popular | TTL curto (1 a 30 s) + servir obsoleto enquanto revalida + colapso | Se frescor é crítico, TTL maior com purga por etiqueta disparada pela escrita |
| Conteúdo muda por evento da aplicação | "Guardar até avisarem": purga por etiqueta registrada na transação da escrita, com TTL igual à maior defasagem tolerada se a purga se perder (regra 28) | Se a CDN não garante purga rápida, TTL curto |
| Resposta depende do usuário | Não cachear na borda; usar a CDN só como proxy acelerado | Se só uma classe de acesso (ex.: país, plano) varia, incluir essa classe normalizada na chave |
| Página com esqueleto comum e bloco por usuário | Cachear o esqueleto e carregar o bloco por requisição separada (cliente ou borda) | Se o bloco é pequeno e barato, montar na borda a partir de fragmentos |
| Resposta varia por idioma, dispositivo ou codificação | Normalizar para poucos valores e incluí-los na chave | Se a variação não muda o corpo, não variar |
| Origem fraca ou catálogo grande | Escudo de origem ou hierarquia + colapso | Se a origem é robusta e o catálogo pequeno, só borda |
| Origem em várias regiões | Escudo por origem, perto de cada uma | Para uma origem só, um escudo único |
| Conteúdo quente previsível | Pré-aquecer níveis superiores antes do evento | Se imprevisível, confiar em colapso + obsoleto-enquanto-revalida |
| Entrega de vídeo ou arquivo grande | Segmentos, faixa de bytes, manifestos curtos e segmentos longos | Para arquivos pequenos, objeto inteiro |
| Falha total da CDN | Segundo provedor ou camada de contingência própria, autorizados na origem pelo mecanismo da regra 19 | Sem segundo caminho autorizado, é indisponibilidade aceita e documentada |
| Lógica na borda | Só se for curta, sem estado e com contingência | Senão, na origem ou em serviço regional |
| Disponibilidade exigida > a de um provedor | Dois provedores com DNS ponderado e configuração gerada de fonte única | Um provedor + origem capaz de absorver parte do tráfego |
| Purga precisa ter efeito garantido em prazo | Medir propagação, usar versionamento de URL e mecanismo de bloqueio na origem | Aceitar atraso e documentá-lo |
| Dado precisa sumir já (vazamento, legal) | Purga dura por etiqueta + bloquear na origem + invalidar caches de cliente se possível | Purga suave |

> Nota (posição minoritária): parte dos guias recomenda **TTLs curtos e uniformes** (segundos a minutos) para todo conteúdo não versionado, evitando depender de purga, em vez do modelo "TTL longo + purga por etiqueta". A posição dominante em operação de CDN é usar versionamento para estáticos e purga por etiqueta para dinâmico quando a CDN garante propagação rápida; TTL curto uniforme é preferível quando a purga do provedor é lenta ou pouco confiável, ou quando o custo de errar é baixo e a simplicidade vale mais que o acerto.

> Nota (posição minoritária): alguns relatos defendem **múltiplas CDNs por padrão** para resiliência. A prática dominante é um provedor principal com plano de contingência testado, porque a segunda CDN raramente tem o cache aquecido nem a configuração equivalente quando é necessária.

## Checklist

**Ao planejar**

- [ ] Classificar o conteúdo nas classes (estático versionado, não versionado, dinâmico público, parcial, personalizado, mídia grande) e decidir o que vai atrás da CDN.
- [ ] Definir a chave de cache por classe: o que entra, o que sai, que cabeçalhos variam e seus valores normalizados.
- [ ] Definir TTL de borda e TTL de navegador separadamente, e a política de servir obsoleto (revalidação e erro).
- [ ] Definir a estratégia de invalidação por classe (versão de URL, etiqueta, caminho) e o tempo de propagação aceitável.
- [ ] Decidir hierarquia ou escudo de origem e onde ficam; garantir colapso de requisições.
- [ ] Estimar offload esperado por camada e a carga residual na origem; dimensionar a origem para o pior caso (partida a frio, purga ampla).
- [ ] Decidir como a origem aceita só tráfego da CDN e como limita conexões e taxa por PoP.
- [ ] Listar o que pode rodar na borda, com orçamento de CPU, memória e subrequisições, e o comportamento de contingência.
- [ ] Definir o comportamento se a origem, um PoP ou a CDN ficarem indisponíveis, e como será testado.
- [ ] Decidir se haverá segundo provedor e como a configuração e a purga serão mantidas em sincronia.
- [ ] Definir métricas e alertas por classe de conteúdo.

**Ao revisar**

- [ ] Nenhuma resposta personalizada ou autenticada é armazenável em cache compartilhado; verificar com amostras de contas diferentes.
- [ ] Nenhuma resposta pública emite cookie de sessão ou de rastreamento.
- [ ] Toda entrada que altera o corpo está na chave ou a resposta é privada.
- [ ] Parâmetros irrelevantes ignorados; ordem dos parâmetros normalizada; cabeçalhos variantes com poucos valores.
- [ ] Estáticos têm hash no nome, TTL longo e diretiva de imutabilidade.
- [ ] Respostas de erro (404, 5xx) têm TTL curto e explícito na borda, `no-store` no navegador para 5xx, e não substituem respostas boas em cache.
- [ ] Colapso de requisições e servir obsoleto estão ativos e testados.
- [ ] A purga por etiqueta funciona ponta a ponta, sobrevive à queda do processo que escreveu, e o tempo de propagação foi medido.
- [ ] A origem rejeita tráfego que não venha da CDN.
- [ ] Simulação de falha da origem mostra resposta obsoleta dentro da janela e erro explícito fora dela.
- [ ] Simulação de partida a frio (cache vazio) não derruba a origem.
- [ ] Lógica na borda está dentro dos limites do ambiente, com teste de carga e com contingência.
- [ ] Painéis mostram taxa de acerto por classe e por região, não só global.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Taxa de acerto de poucos dígitos em páginas "cacheáveis" | Auditar cabeçalhos de cache, cookies de resposta, `Vary`, parâmetros na chave; normalizar |
| Cache com milhões de entradas para poucas páginas distintas | Chave com parâmetro de rastreamento ou valor bruto de cabeçalho; remover e normalizar |
| Usuário vê dado de outro usuário | Resposta personalizada cacheada; marcar como privada, purgar, revisar regras por caminho e extensão (também verificar caminhos que terminam em extensão estática) |
| Resposta errada para um idioma ou dispositivo | Entrada que muda a resposta fora da chave; incluir valor normalizado ou desligar a variação |
| Conteúdo novo não aparece após deploy | HTML com TTL longo sem purga, ou estático sem hash no nome; versionar URL e purgar por etiqueta |
| Conteúdo antigo reaparece depois da purga | Purga em um nível só (borda sem escudo), navegador com TTL longo ou proxy intermediário; purgar todos os níveis, reduzir TTL de navegador. Se a origem revalidou por réplica atrasada, purgar de novo após o atraso |
| Picos de carga na origem logo após purga ou deploy | Purga dura em conteúdo popular; usar purga suave, colapso, escudo, escalonamento |
| Origem cai quando a borda é reiniciada ou o cache esfria | Origem dimensionada só para acerto alto; dimensionar para partida a frio e ativar escudo |
| Origem acessível diretamente pela internet | Restringir a origem à CDN; trocar credenciais ou endereço se já exposto |
| Centenas de PoPs conectando à origem | Falta de hierarquia ou escudo; ativar e escolher o nível perto da origem |
| Fragmentos de uma página cacheados com chaves diferentes dão página inconsistente | Etiquetas por entidade, TTL coerente, ou montar a página em um ponto só |
| Tempo de CPU na borda estoura ou o código falha em um PoP e afeta todos | Reduzir lógica, medir orçamento, adicionar contingência e rollout gradual de código de borda |
| Código de borda com consultas a banco central por requisição | Voltar essa lógica para a origem ou usar dado replicado e com TTL |
| Vídeo ou download travando no início por miss de um objeto inteiro | Segmentar, faixa de bytes, pré-aquecimento |
| Dois provedores com regras divergentes e incidentes por diferença de semântica | Gerar configuração de fonte única, testes de conformidade entre provedores, ou voltar a um provedor |
| "A CDN cuida disso" sem plano de falha | Documentar e testar o que acontece sem a CDN e sem a origem |
| Cache global com métrica global | Medir por classe e região; alerta por queda de acerto |

## Exemplo agnóstico

**1. Política por classe (esquema neutro).**
```
classe "estatico_versionado"   (caminho /assets/*-<hash>.<ext>)
  chave:  caminho                       # sem query, sem cabeçalhos variantes
  borda:  ttl = 1 ano, imutavel
  navegador: ttl = 1 ano, imutavel
  purga:  nunca (nova versao = nova URL)

classe "catalogo_publico"      (caminho /catalogo/*, /api/publica/*)
  chave:  caminho + query_permitida{pagina, ordem, filtro}
          + variantes{idioma in [pt,en,es], codificacao in [br,gzip,identidade]}
  borda:  ttl = 30 s, obsoleto_enquanto_revalida = 60 s, obsoleto_em_erro = 600 s
  navegador: ttl = 0 (revalida), ou 5 s
  etiquetas: ["catalogo", "produto:<id>", "categoria:<id>"]   # definidas pela aplicação
  colapsar_requisicoes = verdadeiro

classe "personalizado"         (caminho /conta/*, /carrinho/*)
  armazenavel_em_cache_compartilhado = falso
  # CDN atua só como proxy: conexao persistente e rota otimizada
```

**2. Normalização da chave (antes de consultar o cache).**
```
funcao construir_chave(req, classe):
    caminho = normalizar_caminho(req.caminho)          # minúsculas conforme política, sem "//", sem "/./"
    query   = filtrar(req.query, classe.query_permitida)
    query   = ordenar_por_nome(query)
    idioma  = escolher(req.accept_language, classe.idiomas, padrao="pt")
    codif   = escolher(req.accept_encoding, classe.codificacoes, padrao="identidade")
    retorne hash(caminho, query, idioma, codif)

# regra de ouro: tudo que altera o corpo da resposta está na chave;
# valores de variação vêm de conjunto fechado (cardinalidade pequena).
```

**3. Invalidação por etiqueta quando uma entidade muda.**
```
funcao ao_atualizar_produto(id):
    na mesma transacao:                      # ou os dois, ou nenhum: a purga não se perde na queda do processo
        gravar_no_banco(id)
        saida.inserir(purga(etiquetas=["produto:" + id]))
    # a escrita não espera pela purga

publicador (em laço):
    para cada p em saida.pendentes():
        purgar_suave(p.etiquetas, niveis=[escudo, borda])       # escudo primeiro; falha: tentar de novo, alertar pela idade
        se a revalidacao pode ler replica: agendar a mesma purga para agora + atraso_maximo_da_replica
        saida.concluir(p)                    # só depois de confirmada; repetir purga é inofensivo
    # garante purga pedida ao menos uma vez; não garante instante. Busca iniciada antes da escrita e concluída
    # depois da purga ainda regrava o antigo: a segunda purga reduz o risco, o TTL de borda é o teto
    # se o produto aparece na listagem da categoria, ela também leva a etiqueta "produto:<id>"
    # na resposta de origem, então não é preciso listar caminhos
```

**4. Dimensionamento da origem com hierarquia.**
```
requisicoes_totais        = R
acerto_borda              = 0.90
acerto_escudo_sobre_miss  = 0.70            # acerto do nível superior só sobre o que a borda errou
requisicoes_na_origem     = R * (1 - 0.90) * (1 - 0.70) = 0.03 * R   # 97% de offload
pior_caso_partida_a_frio  = R_catalogo_ativo_por_segundo_com_colapso  # 1 busca por objeto distinto por escudo
capacidade_origem >= max(0.03 * R_pico, pior_caso_partida_a_frio) * margem
```

**5. Comportamento em falha.**
```
miss na borda:
    resposta = nivel_superior.buscar(chave)            # colapso: uma busca por objeto
    se resposta.erro_5xx ou timeout:
        se existe copia_obsoleta e idade <= obsoleto_em_erro: servir(copia_obsoleta)
        senão: servir(pagina_de_erro_com_ttl_curto)    # TTL curto: não guardar erro por muito tempo
se PoP ou CDN indisponível:
    DNS/roteamento do cliente desvia para: outro PoP -> segundo provedor ou contingência própria
    # contingência própria = proxy com cache, limitador e página estática de degradação, autorizada na origem
    # pelo mesmo mecanismo da regra 19. O endereço da origem nunca entra em DNS público.
    # o cache dela começa vazio: o limitador segura a origem, dimensionada para 0.03 * R, e o excedente degrada
    # sem segundo caminho autorizado: indisponibilidade aceita e documentada
```

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking*, caps. 1 (latência e largura de banda), 2 (TCP), 4 (TLS), 12 (HTTP/2) e 13 (otimização da entrega) — https://hpbn.co/ — embasa: por que terminar a conexão perto do usuário e reutilizar conexões com a origem reduz latência (aberto o sumário e a indicação de texto completo online; as regras sobre handshakes e conexões persistentes foram confirmadas pelo artigo de Nygren e outros e pelo guia web.dev; nota: o sumário não cita CDN, a aplicação a CDN é inferência).
- Alex Xu, *System Design Interview: An Insider's Guide* (volume 1), capítulo "Scale From Zero to Millions of Users", seção de CDN — (não aberto: citado por conhecimento consolidado) — embasa: CDN como camada para estáticos, TTL e invalidação por URL versionada; confirmado também por https://web.dev/articles/content-delivery-networks.

**Artigos/papers**

- Erik Nygren, Ramesh K. Sitaraman, Jennifer Sun, *The Akamai Network: A Platform for High-Performance Internet Applications*, ACM SIGOPS OSR, 2010 — https://groups.cs.umass.edu/wp-content/uploads/sites/3/2019/12/The-akamai-network-a-platform-for-high-performance-internet-applications.pdf — embasa: mapeamento do usuário ao servidor, distribuição em camadas (offload na casa de 90% altos, origem gerencia dezenas de conexões de pais em vez de milhares), conexões persistentes e sobreposição de rotas (30% a 50% de ganho em transações pequenas), pré-busca de recursos embutidos, filosofia de que falhas são normais.
- Qi Huang et al., *An Analysis of Facebook Photo Caching*, SOSP 2013 — https://www.cs.cornell.edu/~qhuang/papers/sosp_fbanalysis.pdf — embasa: divisão do tráfego por camada (65,5% / 20,0% / 4,6% / 9,9%), acertos por camada (58,0% na borda, 31,8% na origem), popularidade Zipf e acerto quase total no topo, redirecionamento para PoPs remotos reduzindo acerto, ganho potencial de coordenar bordas e de políticas de evicção melhores.
- David Karger et al., *Consistent Hashing and Random Trees: Distributed Caching Protocols for Relieving Hot Spots on the World Wide Web*, STOC 1997 — https://cs.brown.edu/courses/csci2950-u/f09/papers/chash97stoc.pdf — embasa: pontos quentes de conteúdo, árvore de caches que coalesce requisições, hash consistente para distribuir objetos entre caches com visões divergentes e remapeamento mínimo.
- M. Nottingham, J. Reschke (RFC 9213), *Targeted HTTP Cache Control*, 2022 — https://www.rfc-editor.org/rfc/rfc9213.html — embasa: política de cache específica para caches de CDN separada da do navegador, ordem de precedência, risco de políticas divergentes.
- M. Nottingham (RFC 5861), *HTTP Cache-Control Extensions for Stale Content* — https://www.rfc-editor.org/rfc/rfc5861.html — embasa: servir obsoleto durante revalidação e em caso de erro, com janelas limitadas.

**Blogs**

- Blog da Cloudflare, *Introducing Regional Tiered Cache* — https://blog.cloudflare.com/introducing-regional-tiered-cache/ — embasa: trade-off entre poucos níveis superiores (menos conexões na origem, maior acerto) e muitos (menor latência de cauda), nível regional intermediário (melhora de 50 a 100 ms na cauda de acertos).
- Netflix, *How Netflix works with ISPs around the globe to deliver a great viewing experience* — https://about.netflix.com/en/news/how-netflix-works-with-isps-around-the-globe-to-deliver-a-great-viewing-experience — embasa: servidores de cache dentro das redes de acesso, preenchimento fora do pico, pré-posicionamento orientado por modelos de popularidade, tráfego servido perto do usuário.
- Mark Nottingham, *Caching Tutorial for Web Authors and Webmasters* — https://www.mnot.net/cache_docs/ — embasa: URLs consistentes, mudança de URL como forma mais eficaz de invalidar, cookies dificultando cache, validadores.

**Sites/guias de referência**

- web.dev, *Content delivery networks (CDNs)* — https://web.dev/articles/content-delivery-networks — embasa: como a CDN reduz RTT e carga, meta de ~90% de acerto, fatores que fragmentam a chave (parâmetros, ordem, `Vary`, cookies), TTLs por tipo, purga por etiqueta, "hold-till-told", otimizações de conexão e compressão.
- Documentação da Cloudflare, *Cache keys* — https://developers.cloudflare.com/cache/how-to/cache-keys/ — embasa: componentes da chave padrão, fragmentar × consolidar, normalização de URL alinhada à origem, risco de envenenamento e de queda do acerto com chave customizada.
- Documentação da Cloudflare, *Tiered Cache* — https://developers.cloudflare.com/cache/how-to/tiered-cache/ — embasa: níveis inferior e superior, apenas o superior busca na origem, topologias e seus efeitos em acerto e latência.
- Documentação da Fastly, *Working with surrogate keys* — https://www.fastly.com/documentation/guides/full-site-delivery/purging/working-with-surrogate-keys/ — embasa: etiquetas atribuídas pela aplicação, relação muitos-para-muitos entre objeto e etiqueta, limites de tamanho.
- Documentação da Fastly, *Shielding* — https://www.fastly.com/documentation/guides/concepts/shielding/ — embasa: escudo de origem, escolha do PoP perto da origem, acerto no escudo mais lento que na borda, dois misses contados, tráfego entre PoPs e custo.
- Documentação da Cloudflare, *Workers platform limits* — https://developers.cloudflare.com/workers/platform/limits/ — embasa: limites de CPU, memória, subrequisições e tempo de partida na computação de borda; implicações de projeto (streaming, escopo leve, idempotência, modo de falha aberto ou fechado).
