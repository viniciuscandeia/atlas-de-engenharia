---
assunto: ia-como-componente
topico: embeddings-e-busca-vetorial
resumo: "Embeddings como bloco de construção: o que capturam, métricas de similaridade, escolha de modelo e dimensão, índices de vizinhos aproximados, quantização, filtragem por metadados, atualização e migração de modelo, e usos além de recuperação."
quando_ler: "ao projetar busca semântica, deduplicação, agrupamento ou classificação por similaridade, ao escolher índice vetorial ou banco vetorial, ou ao trocar o modelo de embedding de um índice em produção"
relacionados: [ia-como-componente/12-geracao-aumentada-por-recuperacao, ia-como-componente/06-escolha-e-adaptacao-de-modelos, ia-como-componente/07-versionamento-de-prompts-e-modelos, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/21-custo-por-token-e-economia-de-inferencia, ia-como-componente/25-privacidade-e-governanca-de-dados-em-ia, banco-de-dados/INDICE, componentes-comuns-de-produto, multi-tenancy, engenharia-de-dados-e-analitica]
---
# Embeddings e busca vetorial

## Conceitos

**Embedding**: vetor denso de números reais (tipicamente de algumas centenas a poucos milhares de dimensões) produzido por um modelo treinado, de modo que entradas semanticamente próximas (textos, imagens, itens, consultas) fiquem próximas no espaço. A "semântica" é definida pelo objetivo de treino do modelo, não é propriedade da entrada. Um embedding não é neutro: carrega o viés, o vocabulário e o domínio dos dados de treino. **Também não é anonimização**: não há decodificação exata garantida, mas ataques publicados de inversão reconstroem boa parte do texto a partir do vetor (92% das entradas de 32 tokens recuperadas literalmente em um estudo, inclusive nomes em notas clínicas).

**Dois usos distintos**:

- **Simétrico**: comparar itens do mesmo tipo (texto com texto: deduplicação, agrupamento, itens parecidos).
- **Assimétrico**: consulta curta contra documentos longos (busca, perguntas e respostas). Muitos modelos exigem prefixos ou modos diferentes para consulta e documento. Usar o modo errado degrada a qualidade sem gerar erro.

**Codificador duplo (bi-encoder)**: cada texto é codificado de forma independente, o que permite pré-calcular os vetores dos documentos e comparar por produto vetorial. É o que torna a busca escalável. Um **recodificador (cross-encoder)** lê consulta e documento juntos, é mais preciso e muito mais caro (uma inferência por par: linear nos candidatos de cada consulta, quadrático nos itens quando se compara todos contra todos); serve para reordenar poucas dezenas de candidatos, não para varrer o corpus. O padrão de arquitetura é em dois estágios: recuperação barata e ampla por vetores, depois reordenação cara e estreita.

**Medidas de similaridade**:

- **Produto interno**: soma dos produtos componente a componente. Sensível à norma.
- **Cosseno**: produto interno de vetores normalizados; mede só o ângulo. Padrão para texto.
- **Distância euclidiana**: equivale, em vetores de norma 1, ao cosseno em ordenação (mesmo ranking).
- **Hamming**: contagem de bits diferentes, usada com vetores binarizados.
A métrica correta é a com que o modelo foi treinado; a documentação do modelo define. Com vetores normalizados, produto interno, cosseno e euclidiana produzem o mesmo ranking, e o produto interno é o mais barato de calcular.

**Busca exata (força bruta)**: compara a consulta com todos os N vetores. Custo O(N·d) por consulta. Aceitável até algumas centenas de milhares de vetores ou quando poucas consultas são feitas; é a referência de verdade para medir revocação.

**Busca aproximada de vizinhos mais próximos (ANN)**: troca exatidão por velocidade. Mede-se **revocação@k** (fração dos k vizinhos verdadeiros que o índice devolve), latência e memória. Não existe índice que maximize os três; todo parâmetro desloca o ponto de operação entre eles.

**Famílias de índice**:

- **Plano (flat)**: sem estrutura; exato. Sem custo de construção.
- **Grafo de proximidade hierárquico (HNSW e similares)**: grafo em camadas; a busca entra por uma camada esparsa no topo e desce, refinando a vizinhança por busca gulosa com uma lista de candidatos. Complexidade empírica logarítmica. Melhor trade-off revocação/latência para dados que cabem em memória; consome mais memória (vetores mais as arestas) e tem construção lenta. Parâmetros que regem: **conexões por nó** (mais arestas: mais revocação e mais memória), **largura de busca na construção** (maior: grafo melhor e construção mais lenta) e **largura de busca na consulta** (maior: mais revocação e mais latência). Este último é o botão de ajuste em tempo de consulta.
- **Arquivo invertido por partição (IVF)**: agrupa os vetores por k-means em células; a consulta visita apenas as células mais próximas. Parâmetros: **número de células** (regra empírica: da ordem de 4 a 16 vezes a raiz de N) e **número de células visitadas por consulta** (mais células: mais revocação, menos velocidade; visitar todas equivale a busca exata). Exige fase de treino com amostra representativa; construção rápida e memória menor que grafo.
- **Quantização de produto (PQ)**: divide o vetor em m subvetores e substitui cada um pelo identificador do centróide mais próximo num dicionário aprendido. Um vetor de 128 floats de 32 bits (512 bytes) vira, por exemplo, 8 bytes. Distâncias são estimadas por tabelas. Compressão de dezenas de vezes com perda de revocação; muito alta revocação não é atingível só com PQ, exige reordenação com vetores completos. Combina com IVF.
- **Grafo em disco**: variantes de grafo que mantêm vetores comprimidos em memória e completos em armazenamento rápido, para escala acima da RAM.

**Quantização de embeddings**:

- **Escalar (int8)**: 4 vezes menos memória; retenção típica de qualidade acima de 99% com reordenação.
- **Meia precisão**: 2 vezes menos memória, perda quase nula.
- **Binária (1 bit por dimensão)**: 32 vezes menos memória, distância de Hamming muito rápida; retém em torno de 92% a 96% do desempenho com reordenação, mas varia muito por modelo (alguns modelos colapsam).
- **Redução de dimensão aprendida (representação em bonecas russas)**: o modelo é treinado para que os primeiros n componentes já formem um bom embedding; permite truncar o vetor sem retreinar. Combina com quantização.
- Padrão de uso: índice sobre vetores comprimidos para recuperar `fator × k` candidatos, depois **reordenação com os vetores completos** (guardados em armazenamento barato, lidos só para os candidatos).

**Filtragem por metadados**: três estratégias.

- **Pré-filtro**: aplica o predicado e busca (por força bruta ou índice auxiliar) só nos que passam. Exato, caro se muitos passam.
- **Pós-filtro**: busca os k melhores no índice e descarta os que falham o predicado. Barato, mas com filtro seletivo devolve menos que k resultados (com 10% de aprovação e k efetivo de 40, sobram cerca de 4).
- **Filtro durante a travessia**: o índice ignora nós que não casam durante a busca. Bom para filtros pouco seletivos; com filtros muito seletivos ou combinados o grafo perde conectividade entre os nós elegíveis e a revocação cai. Mitigações: varredura iterativa (continuar a busca até juntar k resultados), arestas extras por valor de atributo, examinar vizinhos de vizinhos, ou planejador que estima a cardinalidade do filtro e escolhe a estratégia por consulta.
Para o isolamento de inquilinos o filtro não é controle de segurança suficiente: veja [multi-tenancy](../multi-tenancy/).

**Atualização do índice**: grafos aceitam inserção incremental, mas deleções deixam "buracos" que degradam a conectividade e a revocação até uma reconstrução; IVF aceita inserções, mas os centróides envelhecem se a distribuição muda. Padrão: escrita em segmentos pequenos e mesclagem em segundo plano, com reconstrução periódica.

**Troca de modelo**: vetores de modelos diferentes não são comparáveis, mesmo com a mesma dimensão e o mesmo tipo numérico. Misturá-los num índice devolve vizinhos errados sem sinalizar erro. Toda troca de modelo (inclusive nova versão do mesmo modelo, mudança de prefixo, de pré-processamento ou de truncamento) exige **reembedding completo do corpus** e novo índice. Adaptadores de consulta ou reordenação sobre o índice antigo apenas adiam o custo.

**Usos além da recuperação**:

- **Deduplicação e quase-duplicatas**: pares com similaridade acima de limiar calibrado; em escala, usar ANN para gerar candidatos e comparar só vizinhos.
- **Agrupamento**: tópicos, segmentação de feedback; clusterizar no espaço (opcionalmente reduzido de dimensão) e rotular os grupos por amostras ou por modelo de linguagem.
- **Classificação**: classificador simples (regressão logística, vizinhos mais próximos) sobre embeddings congelados; poucos rótulos bastam e o custo é de uma chamada de embedding por item.
- **Detecção de anomalias**: distância ao centróide ou ao k-ésimo vizinho de uma população normal; sinal de entrada fora da distribuição.
- **Recomendação por itens parecidos**: embeddings de itens ou de consulta e item treinados em conjunto.

## Regras

1. **DEVE** avaliar o modelo de embedding no seu domínio com um conjunto rotulado de pares consulta e documento relevante (revocação@k, MRR, nDCG), não por ranking público geral. Porque: o desempenho varia muito por tarefa, idioma e domínio, e o ranking geral pode não refletir o melhor modelo para o caso.
2. **DEVE** usar a métrica e o pré-processamento (normalização, prefixos de consulta e de documento, limite de tokens) definidos para o modelo, de forma idêntica na indexação e na consulta. Porque: divergência produz ranking ruim sem erro visível.
3. **DEVE** registrar, em cada vetor ou no índice, o identificador exato do modelo, sua versão, a dimensão e a versão do pré-processamento. Porque: sem isso é impossível detectar mistura de espaços nem planejar migração.
4. **DEVE** manter o texto fonte (ou referência a ele) ao lado do vetor. Porque: o reembedding exige o dado original, e reconstruir o texto pelo vetor não é confiável.
5. **DEVE** medir revocação do índice aproximado contra busca exata sobre uma amostra de consultas reais antes de definir parâmetros, e repetir quando o corpus cresce muito. Porque: a revocação depende da distribuição dos dados e muda com a escala.
6. **DEVE** tratar a troca de modelo como migração: novo índice em paralelo, reembedding do corpus em lotes, escrita dupla das novas ingestões, validação com conjunto rotulado, corte por apontador (alias) e retorno possível. Porque: não há conversão entre espaços e o corte direto derruba a qualidade ou a disponibilidade.
7. **DEVE** tratar exclusões e atualizações como parte da migração: a exclusão grava uma lápide no índice novo mesmo que o item ainda não esteja lá, e a carga retroativa respeita a lápide. Porque: a carga lê o item antes da exclusão e o insere depois; a escrita dupla simples não vê a corrida, e o dado removido volta a ser encontrável.
8. **DEVE** aplicar controle de acesso e isolamento de inquilino na camada de dados ou em partições do índice, não só como filtro opcional da consulta. Porque: o índice vetorial pode vazar o conteúdo de outro inquilino por similaridade.
9. **DEVERIA** começar com busca exata e adotar índice aproximado só quando a latência ou o volume exigirem (acima de centenas de milhares de vetores, ou orçamento de latência de dezenas de milissegundos). Porque: exatidão é grátis até certa escala e simplifica avaliação.
10. **DEVERIA** usar recuperação em dois estágios (candidatos por vetor, depois reordenação com modelo mais forte) quando a precisão do topo importa. Porque: o bi-encoder é bom em revocação e inferior em precisão fina.
11. **DEVERIA** combinar busca vetorial com busca lexical (híbrida) quando há identificadores, siglas, nomes próprios ou termos raros. Porque: embeddings tratam mal correspondência exata de tokens raros. Detalhes em [componentes-comuns-de-produto](../componentes-comuns-de-produto/) e [geração aumentada por recuperação](./12-geracao-aumentada-por-recuperacao.md).
12. **DEVERIA** indexar os atributos de filtro antes da carga e dimensionar a estratégia de filtro pela seletividade esperada. Porque: criar o suporte a filtro depois exige reconstruir o índice.
13. **DEVERIA** aplicar quantização (meia precisão ou int8 primeiro) e reordenação com vetores completos quando a memória for o gargalo, validando por modelo. Porque: o ganho de memória é grande e a perda é pequena, mas há modelos em que a quantização agressiva falha.
14. **DEVERIA** escolher a dimensão pelo menor valor que atinge a qualidade-alvo na sua avaliação, preferindo modelos que suportam truncamento. Porque: memória, custo de índice e latência crescem linearmente com a dimensão.
15. **DEVERIA** limitar o tamanho dos trechos embutidos ao que o modelo suporta e ao que mantém um único assunto por vetor. Porque: trechos longos diluem o significado e o excesso é truncado em silêncio.
16. **EVITAR** misturar, no mesmo índice, vetores de modelos, versões ou pré-processamentos diferentes. Porque: os espaços são incompatíveis.
17. **EVITAR** limiares de similaridade fixos copiados de outro modelo ou domínio. Porque: a escala das similaridades varia por modelo; calibrar com pares positivos e negativos do domínio.
18. **EVITAR** banco vetorial dedicado por reflexo. Porque: ele acrescenta um sistema a operar, sincronizar e proteger (ver Decisões).
19. **EVITAR** reconstruir o índice sem plano de corte e de retorno. Porque: o índice é o caminho crítico da consulta.
20. **DEVE** classificar o vetor com a mesma sensibilidade do texto de origem: mesmo controle de acesso, cifra, regra de envio a terceiros, retenção e exclusão. Porque: o vetor permite recuperar parte do texto; apagar o texto e manter o vetor não apaga o dado. Ver [privacidade e governança](./25-privacidade-e-governanca-de-dados-em-ia.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Corpus até algumas centenas de milhares de vetores, ou poucas consultas | Busca exata em memória ou no banco existente | Índice aproximado |
| Dados cabem em memória, latência baixa e revocação alta são prioridade | Índice de grafo hierárquico | Se a memória restringe: IVF com quantização de produto e reordenação |
| Corpus muito maior que a RAM (centenas de milhões a bilhões) | IVF com compressão, grafo em disco ou particionamento (shards) com fusão de resultados | Aumentar memória e manter o grafo em RAM |
| Carga de dados muda pouco e a construção pode ser demorada | Grafo com alta largura de construção | Construção barata e menos parâmetros: IVF |
| Dados chegam continuamente, com deleções | Segmentos pequenos com mesclagem em segundo plano e reconstrução periódica | Reconstrução completa em janela, se a defasagem é aceitável |
| Filtro pouco seletivo (a maioria passa) | Filtro durante a travessia | — |
| Filtro muito seletivo (poucos passam, abaixo de poucos por cento) | Pré-filtro com busca exata nos que passam, ou índice por partição | Varredura iterativa com limite de tentativas |
| Filtros combinados de atributos independentes | Planejador por estimativa de cardinalidade, ou particionar pelo atributo dominante | Aumentar largura de busca e medir revocação |
| Um atributo de alta cardinalidade e isolamento (inquilino) | Partição, índice ou coleção por inquilino | Filtro obrigatório na camada de acesso aos dados, nunca só na aplicação |
| Memória é o gargalo | Meia precisão, depois int8, depois binária, sempre com reordenação | Reduzir a dimensão por truncamento (modelo apropriado) |
| Precisão do topo é crítica | Candidatos por vetor, reordenação por recodificador | Aceitar o ranking do bi-encoder |
| Consultas com termos exatos (códigos, siglas, nomes) | Busca híbrida (lexical + vetorial) com fusão de ranking | Somente vetorial |
| O volume vetorial é moderado e o banco existente já guarda os metadados e exige transações junto | Extensão vetorial do banco existente | Banco vetorial dedicado |
| O volume é grande, a carga de consulta vetorial é dominante e isolada, ou faltam recursos no banco existente (filtro avançado, escala horizontal, índices de grafo em disco, ajuste fino) | Banco vetorial dedicado ou serviço gerenciado | Manter no banco existente e escalar com réplicas de leitura |
| Troca de modelo planejada | Migração azul-verde com escrita dupla e corte por alias | Se o modelo for aposentado pelo provedor, antecipar a janela de migração |
| Há poucos rótulos e a tarefa é classificar | Embeddings congelados e classificador simples | Ajuste fino do modelo se o ganho justificar |
| Deduplicação em escala | ANN para candidatos e limiar calibrado; confirmar pares com regra ou modelo | Comparação por assinaturas lexicais, se duplicatas são quase literais |

**Banco vetorial dedicado ou extensão do banco existente.** Critérios para ficar no banco existente: volume de até dezenas de milhões de vetores de dimensão moderada, junção direta com dados relacionais, consistência transacional entre vetor e linha de origem, equipe que já opera esse banco, filtros que o banco já indexa. Critérios para dedicado: centenas de milhões de vetores ou mais, necessidade de escalar leitura vetorial independentemente do transacional, filtros de alta seletividade com exigência de revocação, recursos de quantização e de grafo em disco nativos, latência de consulta com orçamento muito baixo. Cuidado ao escolher dedicado: a consistência entre a fonte de verdade e o índice vira problema seu (ver [banco-de-dados](../banco-de-dados/INDICE.md) e [sistemas distribuídos](../sistemas-distribuidos-e-consistencia/)). Limites de extensões costumam existir em dimensão máxima indexável, memória de construção e filtro aplicado após a varredura do índice; verifique-os antes de decidir.

> Nota (posição minoritária): parte dos autores afirma que o ganho de índices de grafo sobre IVF com compressão desaparece quando a memória é o limite principal e que IVF com PQ é a escolha padrão em escala de bilhões. A posição dominante para dados que cabem em RAM é o grafo hierárquico. Outra minoria sustenta que a troca de modelo pode ser evitada com adaptadores de consulta; os estudos indicam que isso adia, não elimina, o reembedding.

## Checklist

**Ao planejar**

- [ ] Definido se o uso é simétrico ou assimétrico, e o modelo suporta o modo escolhido.
- [ ] Conjunto rotulado de consultas e documentos relevantes do domínio, com idioma e vocabulário reais.
- [ ] Candidatos de modelo comparados por qualidade, dimensão, limite de entrada, latência, custo e licença; dependência de provedor externo avaliada (aposentadoria de modelo, dados enviados a terceiros).
- [ ] Métrica, normalização, prefixos e limite de tokens fixados e documentados.
- [ ] Metadados do vetor: modelo, versão, dimensão, versão do pré-processamento, id e versão da fonte.
- [ ] Vetor classificado com a sensibilidade do texto de origem: acesso, cifra, cópias, retenção e exclusão iguais.
- [ ] Texto fonte preservado para reembedding; política de retenção e exclusão definida (inclui direito de exclusão).
- [ ] Estimativa de memória: N × dimensão × bytes por componente, mais sobrecarga do índice, mais réplicas.
- [ ] Meta de revocação@k, latência p95 e orçamento de memória escritos antes de escolher o índice.
- [ ] Filtros listados, com seletividade esperada e atributos a indexar.
- [ ] Estratégia de isolamento de inquilinos e de controle de acesso definida.
- [ ] Plano de atualização: incremental, em lote, tratamento de deleções, frequência de reconstrução.
- [ ] Plano de migração de modelo (azul-verde, escrita dupla, alias, retorno) escrito desde o início.
- [ ] Decidido se a busca é híbrida e se há reordenação.

**Ao revisar**

- [ ] Revocação medida contra busca exata em consultas reais, não só em consultas sintéticas.
- [ ] Latência medida sob carga concorrente e com filtros, não só em consulta isolada sem filtro.
- [ ] Consultas com filtro muito seletivo devolvem k resultados e revocação aceitável.
- [ ] Indexação e consulta usam o mesmo modelo, versão e pré-processamento.
- [ ] Nenhum vetor de modelo diferente no mesmo índice; verificação automática por metadados.
- [ ] Limiares de similaridade calibrados por domínio.
- [ ] Quantização validada por modelo com reordenação; perda medida.
- [ ] Deleções e atualizações da fonte propagam ao índice, com atraso medido.
- [ ] Controle de acesso verificado por teste que tenta recuperar dado de outro inquilino.
- [ ] Monitoramento de revocação, distribuição de similaridades e proporção de consultas sem resultado relevante.
- [ ] Procedimento de migração ensaiado com cópia do corpus.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Modelo escolhido pela posição num ranking geral, sem teste no domínio | Montar conjunto rotulado e comparar candidatos |
| Resultados "estranhos" após atualizar a biblioteca ou o serviço de embedding | Versão do modelo e do pré-processamento fixadas e registradas; reembedding completo |
| Vetores novos e antigos de modelos diferentes no mesmo índice | Índice por versão de modelo; migração azul-verde |
| Consulta e documento embutidos sem os prefixos exigidos pelo modelo | Aplicar o modo assimétrico correto em cada lado |
| Similaridade por produto interno com vetores não normalizados quando o modelo espera cosseno | Normalizar ou usar a métrica correta |
| Índice aproximado com parâmetros padrão, sem medir revocação | Medir contra busca exata e ajustar a largura de busca |
| Filtro seletivo devolve poucos ou zero resultados | Pré-filtro, varredura iterativa, partição ou planejador por cardinalidade |
| Filtro por inquilino aplicado só no código da aplicação | Isolamento por partição ou na camada de dados; teste de vazamento |
| Corte de modelo sem validação, com apagamento do índice antigo | Manter o antigo até validar; alias reversível |
| Reembedding de todo o corpus sem limitar taxa e sem tratar escritas ao vivo | Lotes com controle de taxa, escrita dupla, backfill sem sobrescrever dados novos |
| Vetor armazenado sem o texto fonte | Guardar a fonte; sem ela, migração é impossível |
| Trechos enormes embutidos, truncados em silêncio | Segmentar por assunto dentro do limite do modelo |
| Banco vetorial dedicado para dezenas de milhares de vetores | Busca exata ou extensão do banco existente |
| Limite de dimensão da extensão ignorado e vetores truncados na ingestão | Verificar limites antes; usar meia precisão, truncamento treinado ou outro modelo |
| Memória estourada porque o grafo foi dimensionado só pelos vetores | Incluir arestas e sobrecarga; quantizar ou particionar |
| Busca somente vetorial falha em códigos, siglas e nomes | Busca híbrida |
| Limiar de duplicata fixo (por exemplo 0,9) reutilizado entre modelos | Calibrar com pares rotulados |
| Deleções acumulam no grafo e a revocação cai ao longo das semanas | Reconstrução periódica, mesclagem de segmentos, monitorar revocação |
| Binarização aplicada sem teste a um modelo que colapsa | Testar por modelo; usar int8 ou meia precisão |

## Exemplo agnóstico

Esquema neutro para um índice com migração de modelo, em pseudocódigo.

```
tabela chunks                                  -- fonte de verdade (banco transacional)
  chunk_id, doc_id, tenant_id, texto, atributos, atualizado_em, excluido_em

tabela embeddings                              -- um conjunto por versão de modelo
  chunk_id, modelo_id, modelo_versao, preproc_versao, dimensao, vetor, texto_hash

indice_ativo  = alias("busca_chunks")  -> aponta para "idx_modelo_A_v1"
```

Consulta (híbrida com filtro, dois estágios):

```
funcao buscar(consulta, tenant, filtros, k):
    cfg = config_do_indice(indice_ativo)           // modelo, preproc, métrica, prefixos
    q   = embutir(consulta, modo="consulta", cfg)   // mesmo modelo/pré-processamento do índice
    q   = normalizar(q) se cfg.metrica == "cosseno"

    pred = filtros E tenant_id == tenant E excluido_em == nulo
    se estimar_cardinalidade(pred) < LIMIAR_PEQUENO:
        cand_vet = busca_exata(indice_ativo, q, pred, n=50)       // pré-filtro
    senao:
        cand_vet = busca_aproximada(indice_ativo, q, pred, n=50,
                                    largura=cfg.largura_consulta,
                                    iterativa=verdadeiro)          // filtro na travessia

    cand_lex = busca_lexical(consulta, pred, n=50)
    cand     = fusao_por_ranking(cand_vet, cand_lex)               // fusão de ranks, sem somar escores
    retornar reordenar(consulta, cand)[0:k]                        // recodificador sobre ~50 itens
```

Migração de modelo (azul-verde):

```
1. criar idx_modelo_B_v1 com dimensão, métrica e pré-processamento do modelo B
2. ligar escrita dupla: toda ingestão/atualização -> A e B; toda exclusão -> A e lápide em B,
   mesmo que o trecho ainda não exista em B (marcar_excluido(B, chunk_id, versão))
3. backfill: para lote em varrer(chunks, ordem estável, tamanho=N, taxa<=LIMITE):
       vetores = embutir(lote.texto, modo="documento", modelo B)
       inserir_se_ausente(idx_modelo_B_v1, vetores)   // não sobrescreve escrita dupla mais recente
                                                      // nem ressuscita: a lápide conta como presente
4. validar:
       ids_vivos(B) − ids(chunks onde excluido_em == nulo) == vazio   // nada excluído voltou
       ids(chunks onde excluido_em == nulo) − ids_vivos(B) == vazio   // nada faltou
       texto_hash de B == texto_hash da fonte, por amostra            // nada ficou velho
       para q em conjunto_rotulado: comparar revocação@10, MRR, nDCG@10 (A vs B), listar piores consultas
       sem rótulos: sobreposição do top-10 A vs B + revisão manual das menos sobrepostas
       medir latência p95 e memória de B
5. sombra: enviar tráfego real também a B, sem devolver ao usuário, e comparar
6. corte: apontar o alias "busca_chunks" para B e trocar o modelo de consulta na mesma operação
7. observar por uma janela; retorno = apontar o alias de volta para A e o modelo de consulta de volta
8. encerrar: desligar escrita dupla e remover A e as lápides depois do prazo; cópia de A guardada
   segue o mesmo prazo de exclusão da fonte, porque deixa de receber as exclusões
```

Dimensionamento de memória (ordem de grandeza):

```
bytes_vetores = N × d × bytes_por_componente      // float32=4, meia precisão=2, int8=1, binário=d/8
exemplo: 50 milhões × 1024 × 4 ≈ 205 GB; int8 ≈ 51 GB; binário ≈ 6,4 GB (mais sobrecarga do índice)
grafo: soma adicional de N × (conexões_por_nó × 2 × 4 bytes) aproximadamente
```

## Referências

**Livros**

- Manning, Raghavan, Schütze, *Introduction to Information Retrieval* (Cambridge University Press, 2008), caps. 6 (modelo de espaço vetorial, cosseno e ponderação), 14 (classificação por vetores), 16 e 17 (agrupamento) — https://www.cambridge.org/core/books/introduction-to-information-retrieval/669D108D20F556C5C30957D63B5AB65C — embasa: descrição do livro e dos temas de classificação e agrupamento (página da editora aberta; texto dos capítulos não aberto: citado por conhecimento consolidado, caps. 6, 14, 16 e 17, confirmado por SBERT e pela documentação de índices abaixo para cosseno e agrupamento em espaço vetorial).
- Alammar, Grootendorst, *Hands-On Large Language Models* (O'Reilly, 2024), caps. sobre embeddings, busca semântica, classificação e agrupamento de texto — (não aberto: citado por conhecimento consolidado; página da editora bloqueada, HTTP 403) — embasa: uso de embeddings para classificação, agrupamento e busca semântica; regra confirmada por Reimers e Gurevych (SBERT) e MTEB abaixo.

**Artigos/papers**

- Malkov, Yashunin, *Efficient and Robust Approximate Nearest Neighbor Search Using Hierarchical Navigable Small World Graphs* — https://arxiv.org/abs/1603.09320 — embasa: grafo multicamadas, complexidade logarítmica, heurística de seleção de vizinhos (só o resumo foi lido; parâmetros confirmados pelo guia do Faiss e pela documentação do pgvector abaixo).
- Johnson, Douze, Jégou, *Billion-scale similarity search with GPUs* — https://arxiv.org/abs/1702.08734 — embasa: busca exata, aproximada e por quantização de produto em escala de bilhões (resumo).
- Reimers, Gurevych, *Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks* — https://arxiv.org/abs/1908.10084 — embasa: bi-encoder, comparação por cosseno, redução do custo de pares de horas para segundos, uso em agrupamento.
- Kusupati et al., *Matryoshka Representation Learning* — https://arxiv.org/abs/2205.13147 — embasa: embeddings truncáveis, até 14 vezes menores sem perda equivalente de acurácia.
- Morris, Kuleshov, Shmatikov, Rush, *Text Embeddings Reveal (Almost) As Much As Text* — https://arxiv.org/abs/2310.06816 — embasa: inversão de embeddings, recuperação literal de 92% das entradas de 32 tokens e de nomes completos em notas clínicas (resumo lido em 25 de dezembro de 2026).

**Blogs**

- Eugene Yan, *System Design for Recommendations and Search* — https://eugeneyan.com/writing/system-design-for-discovery/ — embasa: arquitetura offline/online, geração de embeddings em lote e carga do índice, recuperação em dois estágios, versões simultâneas de modelo e índice, filtros booleanos com ANN.
- Hugging Face, *Binary and Scalar Embedding Quantization for Significantly Faster & Cheaper Retrieval* — https://huggingface.co/blog/embedding-quantization — embasa: reduções de 4x (int8) e 32x (binária), reordenação, retenção de 99% e 96%, falha da quantização em certos modelos.
- Hugging Face, *MTEB: Massive Text Embedding Benchmark* — https://huggingface.co/blog/mteb — embasa: avaliação por tarefa, escolha entre velocidade, equilíbrio e desempenho, custo de armazenamento de modelos maiores.
- Pinecone, *Product Quantization* — https://www.pinecone.io/learn/series/faiss/product-quantization/ — embasa: subvetores, dicionários, compressão de 64x, perda de revocação, combinação com IVF.
- Qdrant, *A Complete Guide to Filtering in Vector Search* — https://qdrant.tech/articles/vector-search-filtering/ — embasa: pré-filtro, pós-filtro, filtro na travessia, perda de conectividade do grafo, planejamento por cardinalidade.

**Sites/guias de referência**

- ANN-Benchmarks — https://ann-benchmarks.com/ — embasa: avaliação por revocação contra consultas por segundo, tamanho do índice e tempo de construção, referência exata.
- Faiss wiki, *Guidelines to choose an index* — https://github.com/facebookresearch/faiss/wiki/Guidelines-to-choose-an-index — embasa: escolha por tamanho do conjunto e memória, regras de número de células, custo por vetor do grafo, compressão.
- pgvector (README) — https://github.com/pgvector/pgvector — embasa: grafo versus IVF, pós-filtro com varredura iterativa, índices parciais, meia precisão e binária com reordenação, limites de dimensão, criação do índice após a carga.
- Qdrant, *Migrate to a New Embedding Model with Zero Downtime* — https://qdrant.tech/documentation/tutorials-operations/embedding-model-migration/ — embasa: migração azul-verde, escrita dupla, backfill, validação, corte por alias, retorno, limitação com exclusões.
