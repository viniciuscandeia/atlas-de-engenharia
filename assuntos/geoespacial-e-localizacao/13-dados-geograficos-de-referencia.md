---
assunto: geoespacial-e-localizacao
topico: dados-geograficos-de-referencia
resumo: "Como escolher, licenciar, ingerir, versionar e identificar de forma estável as bases de referência (limites, malha viária, pontos de interesse, nomes de lugares) sobre as quais as funções espaciais operam."
quando_ler: "ao escolher a fonte de limites administrativos, malha viária, pontos de interesse ou gazetteer, ao planejar a atualização periódica dessas bases ou ao exibir fronteiras e nomes para usuários de países diferentes"
relacionados: [geoespacial-e-localizacao/02-modelos-de-dados-geograficos, geoespacial-e-localizacao/09-cercas-geograficas, geoespacial-e-localizacao/10-juncoes-espaciais-e-particionamento-espacial, geoespacial-e-localizacao/11-modelagem-e-normalizacao-de-enderecos, geoespacial-e-localizacao/12-geocodificacao-direta-e-reversa, geoespacial-e-localizacao/14-grafos-viarios-e-calculo-de-rotas, geoespacial-e-localizacao/21-tiles-de-mapa-vetoriais-e-raster, geoespacial-e-localizacao/24-privacidade-de-dados-de-localizacao]
---
# Dados geográficos de referência

## Conceitos

**Dado de referência** é a base geográfica que o sistema consulta mas não produz: limites administrativos, malhas de código postal, malha viária, pontos de interesse (POI), nomes de lugares e edificações. Predicados, junções, geocodificação, cercas e roteamento ([05](./05-predicados-e-operacoes-espaciais.md), [10](./10-juncoes-espaciais-e-particionamento-espacial.md), [12](./12-geocodificacao-direta-e-reversa.md), [14](./14-grafos-viarios-e-calculo-de-rotas.md)) dão respostas tão corretas quanto a base sob elas. Trocar a base muda respostas sem mudar uma linha de código.

**Famílias de dado e seus traços**

| Família | Natureza | Mudança típica | Risco principal |
|---|---|---|---|
| Limites administrativos | Polígonos hierárquicos (país, região, município, bairro) | Lenta, mas com eventos discretos (desmembramento, fusão, redesenho) | Geometria antiga associada a código novo; fronteira disputada |
| Malha de código postal | Polígonos ou pontos aproximados, muitas vezes derivados de rotas de entrega | Contínua, controlada pelo operador postal | Código postal não é polígono oficial na maioria dos países; licença restritiva |
| Malha viária | Linhas com atributos (classe, sentido, restrição) | Contínua (ruas novas, mudanças de sentido) | Cobertura desigual; atributos incompletos |
| POI | Pontos com categoria e metadados | Rápida (abre, fecha, muda de nome) | Obsolescência e duplicidade entre fontes |
| Gazetteer | Lista de lugares com identificador, nomes, hierarquia, ponto ou polígono | Média | Identificador instável; nomes em vários idiomas |
| Edificações e endereços | Polígonos e pontos de endereço | Contínua | Cobertura e licença variam por país |

**Tipos de fonte**

- **Colaborativa aberta:** mantida por voluntários, sob licença com compartilhamento pela mesma licença (share-alike) e atribuição. Cobertura excelente onde a comunidade é ativa, irregular fora delas. Estudo comparativo clássico com a base cartográfica oficial britânica encontrou posição em média a cerca de 6 m da referência oficial e cerca de 80% de coincidência em rodovias, mas também cobertura parcial e muitas linhas sem atributos completos nos primeiros anos. A qualidade varia com a densidade de contribuidores.
- **Oficial (governamental):** autoridade legal sobre o limite (órgão de estatística, cadastro, serviço cartográfico nacional). É a verdade jurídica para limites e códigos territoriais do país, com licença frequentemente permissiva (atribuição) e atualização em ciclos próprios, às vezes lentos.
- **Comercial:** cobertura homogênea, atributos ricos (velocidade, restrições, tráfego), SLA e suporte, em troca de custo e restrições de uso (cache, armazenamento, exibição, redistribuição).
- **Agregada aberta (consolidada):** conjuntos que combinam várias fontes abertas e contribuições corporativas, com esquema único e liberações periódicas. Cada tema herda as licenças de suas fontes, portanto a licença não é uma só.
- **Gazetteer aberto:** lista de lugares com identificadores próprios e nomes alternativos, usada como camada de ligação entre nomes e geometrias.

**Identificador estável de lugar.** Um lugar é uma entidade do mundo real, não uma geometria nem um nome. Os dois mudam. O identificador deve sobreviver a mudança de nome e de geometria e ter política explícita para fusão, divisão e extinção. Fontes diferentes dão garantias diferentes:
- Identificadores de elementos de mapa colaborativo são números por tipo de elemento (ponto, linha, relação), com versão incrementada a cada edição. Um elemento excluído some dos dados correntes. O mesmo lugar pode ser redesenhado como outro elemento, e o identificador de origem não promete continuidade semântica.
- Gazetteers abertos atribuem identificador numérico próprio, estável, e registram substituições e lugares extintos.
- Bases agregadas podem manter um registro de identificadores com compromisso de estabilidade para certos tipos de feição (divisões, lugares, segmentos viários, edificações) e excluir outros. Por exemplo, em edificações o casamento entre liberações usa só sobreposição geométrica, então um deslocamento pequeno de edificação pequena gera novo identificador. Em divisão ou fusão, no máximo uma das partes mantém o identificador original, e o mapeamento entre antigo e novo pode não ser publicado.

**Visão por país (worldview).** Limites e nomes de territórios disputados não têm resposta única. A prática dominante: registrar uma fronteira padrão de fato (controle efetivo) e manter as reivindicações alternativas como dado adicional, selecionável por perspectiva política.

## Regras

1. **DEVE** classificar cada fonte por tipo (colaborativa, oficial, comercial, agregada), licença, obrigação de atribuição, cobertura e frequência de atualização antes de adotá-la, e registrar isso em um catálogo de fontes versionado. Porque: licença e cobertura decidem o que pode ser armazenado, exibido e redistribuído, e descobrir isso depois custa reengenharia.
2. **DEVE** tratar licença de dado como requisito, não como detalhe jurídico posterior. Verificar, por fonte: uso comercial, redistribuição, derivação, cache e armazenamento, exibição obrigatória de crédito. Porque: a violação costuma aparecer só quando o produto é público.
3. **DEVE** entender o efeito de compartilhamento pela mesma licença antes de misturar bases. Uma base derivada pública de dados com essa cláusula deve ser oferecida sob a mesma licença. Porque: unir uma base com compartilhamento obrigatório a dados proprietários no mesmo repositório pode obrigar a abrir o conjunto combinado.
4. **DEVE** separar três coisas em colaborativas com compartilhamento pela mesma licença: (a) a base de dados e suas versões adaptadas, (b) obras produzidas a partir dela (mapas renderizados, imagens) e (c) resultados individuais de consulta. A atribuição vale para as três. O compartilhamento obrigatório recai sobre (a) quando pública e, em geral, não sobre (b). Resultados individuais de geocodificação ou roteamento, que não reconstroem parte substancial da base, normalmente não carregam a obrigação. Porque: a classificação errada leva a abrir dados que não precisavam ser abertos ou a esconder os que precisavam.
5. **DEVE** exibir atribuição visível sem exigir interação do usuário, perto do conteúdo, legível e com acesso à licença (link ou menu de informação). Em mapa interativo, pode recolher após interação, mantendo a licença acessível. Em impressão, o endereço da licença deve estar impresso. Porque: é a condição de uso mais frequentemente descumprida e a mais barata de cumprir.
6. **DEVE** em bases agregadas, creditar também cada fonte individual com licença de atribuição, não só a agregadora. Porque: a licença do tema é a mais restritiva, mas as fontes mantêm suas próprias obrigações.
7. **DEVE** guardar a versão (data de liberação ou identificador de snapshot) de toda base de referência usada, e registrar, em cada dado resolvido contra ela (ponto-em-polígono, endereço geocodificado, rota), a versão e o identificador estável usados. Porque: sem isso é impossível saber o que ficou obsoleto quando a base muda.
8. **DEVE** ingerir atualização em área de preparação (staging), validar e só então promover a versão ativa por troca atômica, mantendo a anterior para reversão. Porque: carga direta na tabela ativa deixa o sistema com base meio nova, meio velha.
9. **DEVE** calcular o delta entre a versão corrente e a nova (adicionados, removidos, geometria alterada, atributos alterados, identificador substituído) antes de promover e usar o delta para limitar o reprocessamento. Porque: reprocessar tudo é caro, e ignorar o delta invalida resultados em silêncio.
10. **DEVE** manter chave de negócio estável separada da chave da fonte: `lugar_id` interno mapeado para zero ou mais identificadores externos, com período de validade e fonte. Porque: identificadores externos podem ser substituídos, e o sistema precisa trocá-los sem reescrever tudo que os referencia.
11. **DEVE** persistir resultados derivados com o identificador estável do lugar, não só com nome ou geometria. Nomes e geometrias mudam. Porque: sem identificador estável, a invalidação precisa de nova busca geométrica, que pode dar resposta diferente.
12. **DEVE** tratar identificador substituído, fundido, dividido ou extinto como evento explícito com regra de migração (um-para-um, um-para-muitos, muitos-para-um, nenhum), não como falha de join. Porque: perda silenciosa de vínculo gera registros órfãos.
13. **DEVE** usar a fonte oficial como autoridade de limites e códigos territoriais do país onde há obrigação legal ou fiscal de usá-los, e a fonte aberta global como complemento ou contingência. Porque: o limite oficial é a única resposta juridicamente defensável.
14. **DEVE** versionar e guardar vigência (válido de, válido até) dos limites administrativos quando o sistema precisa responder com a data do evento (ex.: município de um fato de 2015). Porque: o mesmo ponto pode pertencer a municípios diferentes antes e depois do desmembramento.
15. **DEVE** tratar cobertura e qualidade como atributo do dado por região: calcular indicadores (densidade de elementos, completude de atributos, idade da última edição, fontes presentes) e expô-los à lógica de decisão. Porque: média global esconde regiões em que a base é praticamente vazia.
16. **DEVE** definir comportamento degradado explícito quando a base não cobre a região: retornar resultado com nível de confiança, marcar precisão baixa ou recusar. Porque: resposta com aparência de precisão sobre base vazia induz decisão errada.
17. **DEVE** modelar fronteira de país com uma geometria padrão (controle de fato) e um conjunto de perspectivas políticas, e escolher a perspectiva por contexto do usuário (país de acesso, configuração, exigência legal local). Porque: exibir a fronteira errada em certos países tem consequência legal e comercial.
18. **DEVE** guardar nomes como conjunto de nomes por idioma e tipo (preferido, oficial, alternativo, abreviado) com código de idioma padronizado, e escolher na exibição por preferência do usuário com fallback definido. Porque: um único campo "nome" força perda de informação e ordem arbitrária.
19. **DEVERIA** consolidar fontes divergentes por conflação (casamento de entidades por proximidade, nome, categoria e tipo), com regra de precedência por atributo e registro de proveniência por atributo. Porque: precedência global por fonte descarta bons dados da fonte secundária.
20. **DEVERIA** preferir inserir dados em uma única base de referência canônica interna, derivada das fontes por pipeline reprodutível, a deixar cada serviço consultar uma fonte diferente. Porque: serviços divergentes dão respostas divergentes para a mesma pergunta.
21. **DEVERIA** monitorar a base por regressão: após cada atualização, verificar contagens por nível, área total, polígonos inválidos, sobreposições e lacunas entre vizinhos do mesmo nível. Porque: erros de geometria em limites passam despercebidos até um cliente reclamar.
22. **DEVERIA** acompanhar a taxa de substituição de identificadores entre versões (proporção de removidos que exigem novo casamento) e usá-la para decidir o ritmo de adoção das atualizações. Porque: é o indicador direto do custo de manutenção dos vínculos.
23. **DEVERIA** contribuir de volta e relatar erros às fontes abertas quando a licença e o processo da comunidade permitem, em vez de manter correções só locais. Porque: correções só locais se perdem a cada nova versão e precisam ser reaplicadas.
24. **EVITAR** carregar dados de fonte de origem incerta ou licença desconhecida, mesmo quando "estão na internet". Porque: a licença declarada precisa ser verificável e compatível com o uso.
25. **EVITAR** copiar dados de uma fonte com restrição para dentro de outra com licença aberta (ou o inverso) sem confirmar compatibilidade. Porque: a contaminação de licença é irreversível uma vez publicada.
26. **EVITAR** usar nome de lugar como chave de junção entre bases. Porque: nomes colidem (homônimos), mudam, variam de grafia e de idioma.
27. **EVITAR** usar código postal como polígono sem confirmar que a fonte o fornece como tal. Porque: em muitos países o código é uma rota de entrega ou um conjunto de pontos, e aproximar por casco convexo ou Voronoi gera sobreposições e lacunas.
28. **EVITAR** assumir que identificador de fonte é perene sem ler a política de estabilidade da fonte. Porque: identificadores de elemento de mapa e de edificação podem mudar em reedição e em redesenho.
29. **EVITAR** corrigir à mão a base importada diretamente na tabela ativa. Porque: a próxima atualização apaga a correção; use camada de sobreposição (override) versionada, aplicada após a carga.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há obrigação legal de usar o limite oficial (fiscal, regulatório, estatístico) | Use a malha da autoridade nacional como fonte primária, com vigência por data de referência | Use fonte aberta agregada com atribuição |
| O produto exibe mapa ao público | Planeje atribuição visível desde o primeiro desenho de tela | Atribuição em documentação interna basta só para uso interno |
| O produto mistura dado com compartilhamento obrigatório e dados proprietários | Mantenha as bases em repositórios separados, junte só em consulta e analise com jurídico o que é "base derivada" | Se nenhuma base tem compartilhamento obrigatório, junte livremente respeitando a atribuição |
| Cobertura de ruas é fraca na região | Compare fontes, considere comercial para a região, ou degrade explicitamente | Fonte aberta basta onde a densidade e a completude de atributos são altas |
| POI é central ao produto (descoberta, busca) | Combine várias fontes por conflação, com política de frescor e remoção | POI acessório: uma única fonte com data de atualização exibida |
| Precisa de identificador estável de lugar | Use um registro de identificadores da fonte com política de estabilidade conhecida, mais chave interna própria | Se a fonte não garante estabilidade, mantenha tabela de equivalência e casamento próprio a cada versão |
| Atualização traz muitos identificadores substituídos | Rode casamento por geometria, nome e categoria e revise os de baixa confiança | Poucos substituídos: migração automática com amostra de revisão |
| Resultado derivado depende da base (região do cliente, zona de entrega) | Guarde versão e identificador da base; reprocesse só os registros cujo lugar mudou no delta | Resultado efêmero: recalcule na consulta |
| Evento histórico precisa do limite da época | Mantenha limites com vigência temporal | Só estado atual importa: mantenha snapshot único |
| Usuários em países com visões conflitantes sobre fronteira | Armazene fronteira padrão e perspectivas, selecione por contexto | Produto interno de um só país: perspectiva única documentada |
| Nomes em vários idiomas | Conjunto de nomes por idioma e tipo, preferência do usuário, fallback para nome local | Produto monolíngue: nome local mais um alternativo bastam |
| Duas fontes discordam em atributo | Aplique precedência por atributo e registre a proveniência | Divergência em geometria grande: marque para revisão humana |
| Mudança de versão da base quebra um contrato com cliente | Mantenha duas versões ativas por período de transição e comunique | Cliente interno: promova e comunique |

> Nota (posição minoritária): parte dos praticantes defende ingerir sempre a versão mais recente e recalcular tudo (derivar tudo da base, sem guardar resultados ligados a versões), por simplicidade. Para bases pequenas e cálculos baratos funciona. Para resultados caros, auditáveis ou com consequência legal, a posição dominante é guardar versão e reprocessar só o delta.

> Nota (posição minoritária): sobre fronteiras disputadas, alguns projetos adotam uma única visão de fato sem perspectivas, para manter o modelo simples, e outros adotam sempre a visão do país do usuário, inclusive onde isso não é exigido. A prática dominante é uma visão padrão mais perspectivas selecionáveis quando há exigência legal ou de mercado.

> Nota (posição minoritária): na comunidade de mapa colaborativo há controvérsia sobre quanto uma extração substancial em resultado de consulta ou em treinamento de modelo equivale a "base derivada". As diretrizes da fundação indicam que conjuntos de treinamento que são extração substancial são bases derivadas, e que previsões do modelo normalmente não são, salvo se o modelo recriar partes substanciais dos dados. Em caso de dúvida, consulte o texto da licença.

## Checklist

**Ao planejar**
- [ ] Listar tipos de dado de referência necessários (limites, vias, POI, gazetteer, endereços, códigos postais) e a fonte candidata para cada um.
- [ ] Para cada fonte: licença, uso comercial, redistribuição, derivação, cache, texto de atribuição, frequência de atualização, cobertura por região-alvo.
- [ ] Definir autoridade por tipo e país (oficial, aberta, comercial) e o comportamento quando faltar cobertura.
- [ ] Definir o modelo de identificadores: chave interna, identificadores externos com vigência, política para substituição, fusão e divisão.
- [ ] Definir o ciclo de atualização: periodicidade, staging, validação, promoção atômica, reversão.
- [ ] Definir quais resultados derivados dependem da base e como serão invalidados e reprocessados pelo delta.
- [ ] Definir necessidade de vigência temporal dos limites.
- [ ] Definir perspectivas políticas suportadas e como o contexto do usuário as seleciona.
- [ ] Definir idiomas de exibição, ordem de preferência e fallback.
- [ ] Definir métricas de cobertura e qualidade por região e o limiar que dispara degradação.
- [ ] Obter avaliação jurídica sobre compartilhamento pela mesma licença e sobre armazenamento de dados comerciais.

**Ao revisar**
- [ ] Toda tela e relatório com dado de origem aberta exibe a atribuição exigida, visível e com acesso à licença.
- [ ] Cada dado resolvido guarda a versão da base e o identificador estável do lugar.
- [ ] A promoção de versão é atômica e reversível, com delta calculado e revisado.
- [ ] Nenhum join usa nome de lugar como chave.
- [ ] Identificadores substituídos têm migração explícita e contagem de órfãos igual a zero (ou justificada).
- [ ] Testes de regressão pós-carga cobrem contagens, validade geométrica, sobreposição e lacunas entre limites.
- [ ] Correções locais estão em camada de sobreposição versionada, não na tabela carregada.
- [ ] Regiões de baixa cobertura têm tratamento degradado testado.
- [ ] Fronteiras disputadas seguem a perspectiva configurada, com teste por perspectiva.
- [ ] Nomes saem do conjunto por idioma, com fallback testado.
- [ ] Catálogo de fontes atualizado com licença, versão e data de carga.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Carga da base reescreve a tabela ativa; há minutos de consultas incoerentes | Staging, validação e troca atômica |
| Zonas de entrega ou atribuições a municípios mudam sozinhas após atualização | Guardar versão e identificador; reprocessar pelo delta e revisar o que mudou |
| Registros com identificador externo que "sumiu" e viram órfãos | Tabela de equivalência com vigência, regra de migração por tipo de evento |
| Junção entre bases por nome de cidade ou bairro | Junção por identificador estável ou por geometria com validação |
| Mapa público sem crédito, ou crédito escondido atrás de interação | Atribuição visível, perto do mapa, com licença acessível |
| Base aberta com compartilhamento obrigatório misturada em banco proprietário e publicada como derivado | Separar repositórios, análise jurídica, publicar a base adaptada sob a licença quando exigido |
| Mesma base comercial copiada para vários serviços além do permitido | Respeitar limites de cache e armazenamento do contrato; serviço único de referência |
| Código postal tratado como polígono preciso | Usar fonte que o forneça como tal ou aceitar aproximação declarada |
| Cobertura "boa na capital" assumida para o país todo | Métricas por região, comportamento degradado e fonte alternativa |
| Uma só fonte para POI, com lojas fechadas ainda aparecendo | Conflação de várias fontes, data de verificação, regra de expiração |
| Um campo "nome" com mistura de idiomas | Conjunto de nomes por idioma e tipo |
| Fronteira exibida igual para todo usuário e recebendo reclamação ou bloqueio em certos países | Perspectivas políticas selecionadas por contexto |
| Correção manual na tabela carregada some na atualização | Camada de sobreposição versionada, aplicada depois da carga |
| Limite municipal atual usado para fato histórico | Vigência temporal e consulta por data de referência |
| Identificador de edificação tratado como perene e quebrando em edificações pequenas deslocadas | Casamento próprio por geometria, nome e categoria entre versões |
| Retorno de geocodificação sem informação de qualidade da região | Expor nível de confiança e fonte, ver [12](./12-geocodificacao-direta-e-reversa.md) |

## Exemplo agnóstico

Esquema neutro para limites versionados, identificadores externos com vigência e resultados ligados à versão.

```
-- Catálogo de fontes
fonte(fonte_id, nome, tipo, licenca, exige_atribuicao, texto_atribuicao,
      permite_cache, permite_redistribuir, compartilhamento_obrigatorio)

-- Versões carregadas de cada fonte
versao_base(versao_id, fonte_id, rotulo_versao, data_publicacao, data_carga,
            status)            -- status: staging | ativa | anterior | descartada

-- Lugar canônico interno (chave de negócio estável)
lugar(lugar_id, tipo_lugar, criado_em, extinto_em)

-- Identificadores externos com vigência
lugar_id_externo(lugar_id, fonte_id, id_externo, valido_de, valido_ate, motivo_fim)

-- Estado do lugar por versão da base (nomes, geometria, hierarquia)
lugar_versao(lugar_id, versao_id, geometria, ponto_representativo,
             pai_lugar_id, qualidade_cobertura)

-- Nomes por idioma e tipo
lugar_nome(lugar_id, versao_id, idioma, tipo_nome, texto)
           -- tipo_nome: preferido | oficial | alternativo | abreviado

-- Fronteira por perspectiva
lugar_perspectiva(lugar_id, versao_id, perspectiva, geometria, status)
           -- perspectiva 'padrao' = controle de fato; demais por pais ou politica

-- Resultado derivado ligado à versão
resolucao(entidade_id, lugar_id, nivel, versao_id, resolvido_em)
```

Atualização com reprocessamento limitado ao delta:

```
funcao atualizar_base(fonte, arquivo_novo):
    v_nova = registrar_versao(fonte, arquivo_novo, status = 'staging')
    carregar(arquivo_novo, destino = staging(v_nova))
    validar(v_nova):                       -- falha interrompe antes de promover
        contagem_por_nivel, geometrias_validas,
        sem_sobreposicao_entre_irmaos, sem_lacunas_no_pai,
        proporcao_nulos_em_atributos_chave
    v_atual = versao_ativa(fonte)
    delta = comparar(v_atual, v_nova)      -- adicionado, removido, geometria_mudou,
                                           -- atributo_mudou, id_substituido
    casar_substituidos(delta.removidos, delta.adicionados)  -- por geometria, nome, categoria
    para cada par (antigo, novo) com confianca >= limiar:
        lugar_id_externo: gravar com versao_id = v_nova: encerrar(antigo, motivo = 'substituido'); abrir(novo)
                                           -- invisível até a promoção: a leitura filtra pela versão ativa
    para cada remocao sem par ou com par de confianca < limiar:
        marcar_para_revisao(lugar)         -- extinto, fundido ou dividido
    gravar(delta, v_nova)
    promover_atomicamente(v_nova)          -- uma transação: versão ativa, status da anterior e vínculos externos
    registrar_metricas(delta)              -- taxa de substituicao, volume por tipo

tarefa periodica reprocessar():            -- consulta repetível: queda depois da promoção não perde nada
    para cada r em resolucao onde r.versao_id < versao_ativa(r.fonte):
        se r.lugar_id em deltas entre r.versao_id e a ativa: recalcular(r)      -- idempotente
        r.versao_id = versao usada
```

Seleção de fronteira e nome na exibição:

```
funcao fronteira_para(lugar_id, contexto):
    p = perspectiva_do_contexto(contexto)             -- por país, configuração ou lei local
    f = buscar(lugar_perspectiva, lugar_id, versao_ativa, p)
    retornar f ou buscar(lugar_perspectiva, lugar_id, versao_ativa, 'padrao')

funcao nome_para(lugar_id, idiomas_preferidos):
    para idioma em idiomas_preferidos + ['local']:
        n = buscar(lugar_nome, lugar_id, idioma, 'preferido') ou ... 'oficial'
        se n: retornar n
    retornar qualquer nome do lugar
```

Atribuição como dado, não como texto solto na tela:

```
funcao atribuicoes_para(mapa):
    fontes = fontes_usadas_na_visualizacao(mapa)
    retornar unico(fonte.texto_atribuicao para fonte em fontes se fonte.exige_atribuicao)
```

## Referências

**Livros**
- Frederik Ramm, Jochen Topf, Steve Chilton, *OpenStreetMap: Using and Enhancing the Free Map of the World*, UIT Cambridge, 2010, apêndice de particularidades por país e capítulos de arquitetura dos dados — https://oobrien.com/2011/02/review-openstreetmap-using-and-enhancing-the-free-map-of-the-world/ (resenha técnica aberta; o livro em si não foi aberto: citado por conhecimento consolidado) — embasa: diferenças de fontes, convenções de marcação e estrutura comunitária por país; licenciamento tratado no livro, confirmado pelas fontes abertas de licença abaixo.
- Paul Longley, Michael Goodchild, David Maguire, David Rhind, *Geographic Information Systems and Science*, capítulo sobre incerteza e qualidade de dados geográficos (não aberto: citado por conhecimento consolidado) — embasa: qualidade e incerteza como propriedades da base, a ser confirmada pelo estudo aberto de Haklay abaixo.

**Artigos/papers**
- Mordechai Haklay, *How good is volunteered geographical information? A comparative study of OpenStreetMap and Ordnance Survey datasets*, Environment and Planning B, 2010 — https://ideas.repec.org/a/sae/envirb/v37y2010i4p682-703.html (resumo aberto) — embasa: posição média cerca de 6 m da referência oficial, cerca de 80% de coincidência em rodovias, 29% da área da Inglaterra cobertos em quatro anos e cerca de 24% desses sem atributos completos; qualidade e cobertura desiguais.

**Blogs**
- Oliver O'Brien, resenha do livro de Ramm, Topf e Chilton — https://oobrien.com/2011/02/review-openstreetmap-using-and-enhancing-the-free-map-of-the-world/ — embasa: variação de fontes e convenções entre países, uso de imagens de terceiros como fonte de detalhe.

**Sites/guias de referência**
- OpenStreetMap Wiki, Open Database License — https://wiki.openstreetmap.org/wiki/Open_Database_License — embasa: licença com compartilhamento pela mesma licença, mudança de licença em 2012 e perda de cerca de 1% dos dados.
- OpenStreetMap Foundation, Attribution Guidelines — https://osmfoundation.org/wiki/Licence/Attribution_Guidelines — embasa: atribuição visível, texto e posição por tipo de uso, geocodificação e roteamento, treinamento de modelos e bases derivadas.
- Open Data Commons, ODbL 1.0 summary — https://opendatacommons.org/licenses/odbl/summary/ — embasa: atribuição, compartilhamento pela mesma licença, manter aberto, obras produzidas.
- OpenStreetMap Wiki, Elements — https://wiki.openstreetmap.org/wiki/Elements — embasa: identificadores por tipo de elemento, versão por edição, exclusão preservada no histórico.
- OpenStreetMap Wiki, Disputed territories — https://wiki.openstreetmap.org/wiki/Disputed_territories — embasa: regra de controle de fato, marcação informal de reivindicações, casos por território.
- OpenStreetMap Wiki, Import/Guidelines — https://wiki.openstreetmap.org/wiki/Import/Guidelines — embasa: compatibilidade de licença, conflação, plano documentado, aprovação local e reversão.
- Overture Maps Foundation, documentação do esquema — https://docs.overturemaps.org/schema/ — embasa: temas do esquema (endereços, base, edificações, divisões, lugares, transporte) e versionamento do esquema.
- Overture Maps Foundation, GERS — https://docs.overturemaps.org/gers/ — embasa: identificador universal único e opaco, registro de estabilidade, changelog, arquivos de ponte, manutenção por liberação mensal.
- Overture Maps Foundation, estabilidade de GERS — https://docs.overturemaps.org/gers/stability/ — embasa: quando o identificador muda (edificação por geometria, divisão e fusão), ausência de mapeamento antigo para novo, medição de rotatividade.
- Overture Maps Foundation, atribuição e licenças — https://docs.overturemaps.org/attribution/ — embasa: licença por tema e obrigações de atribuição por fonte.
- Overture Maps Foundation, divisões — https://docs.overturemaps.org/guides/divisions/ — embasa: hierarquia de subtipos de país a microbairro e sinalizadores de terra e de território.
- Who's On First, documentação — https://whosonfirst.org/docs/ — embasa: gazetteer com identificador numérico estável de 64 bits e fonte canônica em texto aberto.
- Who's On First, placetypes e hierarquia — https://whosonfirst.org/docs/placetypes/ — embasa: tipos de lugar e hierarquia como lista de hierarquias completas, com repetição quando há vários pais.
- Natural Earth, política de fronteiras disputadas — https://www.naturalearthdata.com/about/disputed-boundaries-policy/ — embasa: fronteira de fato por padrão, linhas de reivindicação auxiliares, pontos de vista por país (31).
- GeoNames, sobre — https://www.geonames.org/about.html — embasa: licença de atribuição, volume de nomes alternativos, fontes oficiais mais edição colaborativa.
- GeoNames, exportação — https://www.geonames.org/export/ — embasa: extração diária, arquivos por país, feed de mudanças recentes.
