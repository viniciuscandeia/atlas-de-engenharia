---
assunto: componentes-comuns-de-produto
topico: fundamentos-de-busca-textual
resumo: "Como a busca de texto completo funciona (índice invertido, segmentos, cadeia de análise), como modelar campos e idiomas e quando a busca embutida no banco basta ou exige mecanismo dedicado."
quando_ler: "ao projetar uma busca por palavras em texto livre, ao escolher entre busca do banco e mecanismo dedicado, ou ao definir analisadores, campos e idiomas de um índice de texto"
relacionados: [componentes-comuns-de-produto/07-relevancia-e-avaliacao-de-busca, componentes-comuns-de-produto/08-sincronizacao-e-reindexacao-do-indice, componentes-comuns-de-produto/09-recursos-de-experiencia-de-busca, componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/28-antipadroes-e-criterios-de-escolha, banco-de-dados/09-indices]
---
# Fundamentos de busca textual: índice invertido e análise de texto

## Conceitos

**Problema.** Varrer todos os documentos a cada consulta não escala, e operadores de padrão (`LIKE`, expressão regular) não têm conhecimento linguístico (não ligam "satisfaz" a "satisfazem"), não ordenam por relevância e, sem índice, leem tudo. A busca textual resolve isso em duas partes: **analisar** o texto para extrair termos normalizados e **indexar** esses termos de forma que "quais documentos contêm este termo" seja uma leitura direta.

**Índice invertido.** Estrutura que mapeia cada termo distinto a uma lista dos documentos em que ele aparece. Duas partes:

- **Dicionário (vocabulário):** conjunto ordenado de termos, cada um com estatísticas (frequência de documentos) e um ponteiro para a lista.
- **Lista de postings:** para cada termo, os identificadores de documento em ordem crescente, opcionalmente com frequência do termo no documento e **posições** das ocorrências (necessárias para frases e proximidade).

Construir o índice é, em essência, transpor a matriz documento × termo: coletar pares (termo, documento), ordenar por termo e depois por documento, agrupar. A matriz é muito esparsa e grande demais para ficar em memória como tabela; por isso se usam ordenação e fusão em disco.

**Resposta a uma consulta.** A consulta passa pela mesma análise dos documentos e vira termos. Para cada termo busca-se a lista no dicionário. `A E B` é a **interseção** das listas, `A OU B` a **união**, `A E NÃO B` a **diferença**; como as listas são ordenadas por identificador, a interseção é uma fusão linear em tempo proporcional à soma dos tamanhos, começando pelos termos mais raros. Frase ("recibo de pagamento" nessa ordem) exige as posições: os documentos candidatos vêm da interseção e depois se verifica que as posições são consecutivas. O que a consulta devolve é um conjunto de candidatos; a ordenação desse conjunto é assunto de [relevância e avaliação](./07-relevancia-e-avaliacao-de-busca.md).

**Compressão e salto.** As listas dominam o tamanho do índice. Armazenam-se **diferenças entre identificadores consecutivos** (d-gaps), que são números pequenos e comprimem bem com códigos de tamanho variável; implementações modernas empacotam em blocos de tamanho fixo (por exemplo 128 valores) com largura de bits por bloco. Metadados de **salto** a cada bloco permitem pular trechos da lista durante a interseção sem decodificá-los. O ganho de salto depende da relação CPU × disco da época; é otimização de mecanismo, não decisão do produto.

**Segmentos e fusão.** Atualizar uma lista no lugar a cada documento novo é proibitivo (a literatura aponta disparidade de ordens de grandeza frente à construção por fusão). A solução dominante: documentos novos entram em um índice pequeno em memória, que é gravado como **segmento imutável**; o índice completo é um conjunto de segmentos, e a consulta lê todos e une os resultados. Consequências diretas:

- **Atualização = remover + inserir.** Um documento alterado vira marca de exclusão no segmento antigo e nova versão em segmento novo.
- **Exclusão é lógica.** Documentos removidos continuam ocupando espaço até o segmento ser fundido.
- **Fusão em segundo plano.** Uma política escolhe segmentos para fundir em outro maior, descartando excluídos. Fundir pouco deixa muitos segmentos (consultas lentas); fundir muito gasta CPU e disco. A **amplificação de escrita** (bytes lidos e gravados na fusão ÷ tamanho final) medida na prática vai de ~6 (inclusões regulares) a ~14 (atualizações frequentes com leitor reaberto constantemente).
- **Visibilidade com atraso.** Documento só aparece na busca depois que o segmento que o contém é aberto (busca quase em tempo real, não imediata).

**Análise de texto.** Processo que transforma texto bruto em termos. É uma cadeia: filtros de caracteres → **tokenizador** → filtros de token. O resultado são os termos que entram no dicionário. Etapas comuns e o que cada uma muda no que é encontrado:

| Etapa | O que faz | Efeito |
|---|---|---|
| Tokenização | divide em palavras/números/e-mails/URLs por regras | define o que é "uma palavra"; erro aqui não se corrige depois |
| Minúsculas | uniformiza caixa | "Pagamento" = "pagamento"; perde distinção de siglas e nomes |
| Remoção de acentos | mapeia "ação" → "acao" | "acao" encontra "ação"; une palavras distintas ("pôr"/"por") |
| Stopwords | descarta palavras muito frequentes ("de", "a") | reduz índice; quebra frases como "to be or not to be" e consultas só de stopwords |
| Stemming | remove sufixos por regras até uma raiz que pode não ser palavra real | sobe revocação; sobreconflação ("general"/"generate") derruba precisão; subconflação perde variantes |
| Lematização | reduz à forma de dicionário usando classe gramatical e contexto | mais exata, mais cara; na prática o ganho sobre stemming costuma ser pequeno |
| Sinônimos | mapeia termos equivalentes a um termo ou conjunto | sobe revocação; custo de manutenção do dicionário e risco de ambiguidade |
| N-gramas | emite subsequências de caracteres (ou prefixos) de cada palavra | permite busca por trecho de palavra, prefixo e línguas sem espaços; multiplica o tamanho do índice |

**Princípio da análise simétrica.** O índice só contém termos produzidos pela análise na indexação; a consulta só acha o que existe lá. Se a consulta for analisada diferente, os termos não coincidem e a busca falha em silêncio ("Quick" ≠ "quick"; "ratos" ≠ "rato"). Logo: mesma cadeia nos dois lados, **exceto** quando a assimetria é deliberada e testada (ver Regras 5 e 6).

**Mapeamento de campos e tipos.** O índice não é uma cópia do banco: cada campo declara **como** é indexado.

- **Campo de texto analisado:** passa pela cadeia; serve a busca por palavras.
- **Campo de valor exato (palavra-chave):** o valor inteiro é um único termo, sem análise; serve a filtros, ordenação, agregação e igualdade (status, código, e-mail).
- **Campos numéricos, de data e booleanos:** estruturas próprias para faixa e ordenação.
- **Valores por documento para ordenar/agregar:** armazenados em separado do índice invertido, porque o invertido responde "quem tem o termo" e não "qual o valor deste documento".
- **Valor armazenado para exibição:** guardado à parte; a busca opera sobre os termos, o texto original só é lido para mostrar o resultado.
- **Multicampo:** o mesmo dado de origem indexado de mais de uma forma (analisado com raiz, analisado sem raiz, exato). Consultar vários e dar mais peso ao exato é o padrão para unir revocação e precisão.
- **Peso por campo:** título deve pesar mais que corpo; o mecanismo permite rotular a origem do trecho.

**Vários idiomas.** Stopwords, stemming, acentos e regras de tokenização são **por idioma**. Aplicar o analisador de português a texto em inglês produz raízes erradas. Três modelagens:

1. **Um índice (ou campo) por idioma**, com o analisador próprio de cada um. Estatísticas de frequência ficam limpas; exige saber o idioma do documento e da consulta.
2. **Um campo por idioma no mesmo documento** (`titulo_pt`, `titulo_en`). Bom quando cada documento tem tradução; consulta busca nos campos dos idiomas ativos.
3. **Campo único com analisador neutro** (tokenização por regra geral de segmentação de palavras, minúsculas, sem raiz). Funciona para qualquer idioma, com revocação menor. É a base para o campo "sem raiz" do multicampo.

Detecção de idioma do documento ocorre na indexação; o idioma da consulta vem do contexto do usuário (preferência, interface), pois consultas curtas são difíceis de detectar. Idiomas sem espaço entre palavras (chinês, japonês, tailandês) pedem segmentação própria ou n-gramas de caracteres.

**Busca embutida no banco × mecanismo dedicado.** Há um espectro:

| Nível | O que é | Onde cabe |
|---|---|---|
| 0. Padrão de texto | `LIKE`/regex, sem índice de texto | volume minúsculo, busca administrativa, correspondência exata de trecho |
| 1. Texto completo do banco | tipos e índices de texto do próprio SGBD: análise por configuração de idioma, consulta com operadores E/OU/NÃO/frase, índice invertido interno, ranqueamento básico, destaque | um idioma ou poucos, dezenas de milhares a milhões de documentos, consistência transacional com o dado |
| 2. Mecanismo de busca dedicado | serviço separado, índice em segmentos, analisadores customizáveis, escala horizontal, recursos de experiência | muitos idiomas, grande volume, relevância sofisticada, facetas, autocompletar, tolerância a erros |
| 3. Serviço de busca gerenciado | o nível 2 operado por terceiro | quando a equipe não quer operar o cluster |

Níveis 1 e 2 compartilham o mesmo modelo (índice invertido). O que muda é: **consistência** (nível 1 enxerga a transação; nível 2 é cópia derivada com atraso e exige [sincronização e reindexação](./08-sincronizacao-e-reindexacao-do-indice.md)), **controle da análise**, **escala** e **recursos** (veja [recursos de experiência de busca](./09-recursos-de-experiencia-de-busca.md)).

**Custos de escrita e armazenamento.** Todo índice de texto cobra:

- **Escrita:** inserir ou alterar um documento atualiza muitos termos (um por palavra distinta). No banco, o índice invertido costuma ter mecanismo de acúmulo e descarga em lote para amortizar isso; em mecanismo dedicado o custo aparece como criação de segmentos e fusão.
- **Armazenamento:** posições e n-gramas inflam o índice (frases exigem posições; autocompletar por n-grama pode multiplicar o tamanho várias vezes). Armazenar o texto original além do índice duplica o dado.
- **Memória e disco na fusão:** durante a fusão coexistem a versão velha e a nova.
- **Latência de visibilidade:** o preço de escrever em lote é o dado novo aparecer depois.
- **Mudar a análise exige reindexar tudo:** o índice guarda termos já transformados; não dá para "reanalisar" sem o texto original.

## Regras

1. **DEVE** usar índice de texto, não padrão de texto, em qualquer busca por palavras sobre mais que alguns milhares de linhas. Porque: padrões sem índice leem tudo e não tratam variação linguística.
2. **DEVE** decidir a cadeia de análise por campo e por idioma antes de indexar, e registrá-la como parte do contrato do índice. Porque: ela define o que é encontrado e não pode ser corrigida sem reindexar tudo.
3. **DEVE** aplicar a mesma cadeia de análise na indexação e na consulta. Porque: termos diferentes não casam e a falha é silenciosa (zero resultados, sem erro).
4. **DEVE** versionar a definição de análise e tratar qualquer mudança (analisador, lista de sinônimos embutida no índice, stopwords) como reindexação completa planejada. Porque: o índice antigo contém termos produzidos pela regra antiga.
5. **DEVERIA** usar análise assimétrica só para casos conhecidos: sinônimos expandidos apenas na consulta; n-gramas de prefixo apenas na indexação (a consulta não é quebrada em n-gramas); stopwords removidas só em consultas não frasais. Porque: nesses casos a simetria estrita gera ruído ou índice enorme; fora deles a assimetria é bug.
6. **DEVERIA** preferir sinônimos aplicados na consulta a sinônimos aplicados na indexação. Porque: a lista muda com frequência e, aplicada na consulta, não exige reindexar.
7. **DEVE** manter o texto original (fonte da verdade) fora do índice e reconstruível; o índice é derivado e descartável. Porque: mudança de análise, correção de bug e migração dependem de reindexar a partir da origem.
8. **DEVE** modelar campos de filtro, ordenação e igualdade (status, identificador, e-mail, tag) como valor exato, nunca como texto analisado. Porque: análise quebra o valor em pedaços e o filtro passa a casar com pedaços.
9. **DEVERIA** indexar campos de busca principais como multicampo: analisado com raiz (revocação), analisado sem raiz (precisão) e, se preciso, exato; consultar todos com pesos diferentes. Porque: raiz sozinha conflaciona demais, texto sem raiz perde variantes.
10. **DEVERIA** aplicar peso por campo (título > resumo > corpo). Porque: uma ocorrência em título é evidência mais forte que no corpo.
11. **DEVE** saber o idioma de cada documento e escolher analisador por ele (campo ou índice por idioma), ou adotar analisador neutro quando o idioma é desconhecido. Porque: raiz e stopwords de outro idioma corrompem os termos.
12. **DEVE** definir o idioma da consulta a partir de preferência do usuário ou contexto, com padrão explícito, e consultar os campos dos idiomas relevantes. Porque: detecção automática falha em consultas de uma ou duas palavras.
13. **DEVERIA** preferir stemming a lematização, salvo exigência de precisão linguística. Porque: o ganho prático da lematização é pequeno frente ao custo e à necessidade de contexto.
14. **DEVERIA** remover acentos por padrão em idiomas com uso informal de acentos (português) e manter um campo que preserva acento se a distinção tiver valor. Porque: usuários digitam sem acento com frequência e a perda de distinção é rara. Normalização Unicode em si é assunto de [tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/).
15. **EVITAR** stopwords agressivas em campos de nomes, títulos curtos e frases. Porque: eliminam termos que fazem parte do sentido e quebram busca por frase; o índice moderno suporta termos frequentes a custo aceitável.
16. **DEVE** construir o campo indexável do banco a partir de colunas com tratamento de nulo (um nulo não pode anular o documento inteiro) e mantê-lo atualizado por coluna gerada, gatilho ou rotina de sincronização, em vez de recomputar na consulta. Porque: recomputar a cada consulta anula o índice.
17. **DEVE** tratar entrada livre do usuário com um interpretador de consulta tolerante, que nunca falha por sintaxe, e escapar o destaque exibido. Porque: operadores crus geram erro para o usuário e trechos destacados podem carregar marcação do conteúdo.
18. **DEVE** medir tamanho do índice e custo de escrita com dados representativos antes de habilitar posições, n-gramas ou campos extras. Porque: esses recursos podem multiplicar o armazenamento.
19. **DEVE** escolher o nível (0 a 3) pelas decisões abaixo e registrá-lo em registro de decisão de arquitetura. Porque: migrar de nível depois exige reindexação, nova sincronização e mudança de contrato de consulta.
20. **EVITAR** usar o índice de texto como fonte da verdade ou como banco principal. Porque: segmentos imutáveis, visibilidade com atraso e ausência de transações multi-documento tornam o índice inadequado para isso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Busca é por igualdade, prefixo simples ou poucas linhas | Nível 0 (padrão de texto) com índice de banco comum ([índices](../banco-de-dados/09-indices.md)) | Use índice de texto |
| Um ou poucos idiomas suportados pelo banco, volume até alguns milhões de documentos, busca precisa ser consistente com a transação | Nível 1: texto completo do banco | Considere nível 2 |
| Muitos idiomas, analisadores customizados, facetas, autocompletar, tolerância a erros, relevância ajustável, volume grande | Nível 2: mecanismo dedicado | Fique no nível 1 |
| Precisa de nível 2 mas a equipe não opera clusters | Nível 3: gerenciado | Nível 2 próprio |
| A busca não pode mostrar dado desatualizado (permissão, remoção legal) | Filtre/verifique na fonte da verdade na hora da leitura, ou fique no nível 1 | Aceite atraso de segundos e planeje a sincronização |
| Mesmo texto em um idioma por documento, idioma conhecido | Campo ou índice por idioma com analisador próprio | — |
| Idioma desconhecido ou misturado no mesmo campo | Analisador neutro + campo sem raiz; avalie n-gramas | — |
| Documento com traduções | Um campo por idioma; consulta nos idiomas do usuário | — |
| Idioma sem espaço entre palavras | Segmentador próprio ou n-gramas de caracteres | Tokenização padrão |
| Busca por trecho no meio da palavra (código, SKU) | N-gramas só na indexação em campo à parte | Prefixo (n-grama de borda) ou nada |
| Busca por prefixo enquanto digita | N-grama de borda na indexação, consulta sem n-grama | Consulta por prefixo (mais cara) |
| Termo importante some por stopword/raiz | Campo sem raiz e sem stopwords em paralelo | Ajuste a lista |
| Mudou analisador, sinônimos no índice, tipo de campo | Reindexar completo para novo índice e trocar por alias, sem editar no lugar | Se só sinônimos de consulta, basta recarregar |
| Corpus muda raramente e sem urgência de visibilidade | Reconstruir o índice por completo periodicamente | Fusão incremental com segmentos |
| Atualizações frequentes em muitos documentos | Segmentos com fusão em segundo plano; dimensione I/O para amplificação de escrita de uma ordem de grandeza | Reconstrução periódica |
| Ranqueamento e qualidade dos resultados | Veja [relevância e avaliação de busca](./07-relevancia-e-avaliacao-de-busca.md) | — |
| Busca semântica por significado | Fora deste tópico: ver [ia como componente](../ia-como-componente/) | — |

> Nota (posição minoritária): parte da literatura recente defende remover stopwords apenas quando houver necessidade medida, ou nunca, argumentando que compressão e saltos tornam seu custo baixo e que a remoção prejudica frases e consultas curtas. A posição dominante nos guias de produto ainda é usar lista de stopwords por idioma nos campos de texto corrido e manter um campo sem remoção quando frases importam; este tópico segue a dominante com a ressalva da Regra 15.

> Nota (posição minoritária): alguns autores preferem lematização a stemming por precisão (distingue sentidos como "vela" objeto e verbo). A posição dominante é stemming por custo e simplicidade; lematização só compensa em domínios jurídicos, médicos ou de língua muito flexionada.

## Checklist

**Ao planejar**

- [ ] Defini o que é um documento e quais campos entram na busca; separei campos de texto de campos exatos.
- [ ] Defini idiomas suportados, onde vem o idioma do documento e o idioma da consulta, e o idioma padrão.
- [ ] Escolhi o nível (0 a 3) com base em volume, idiomas, consistência e recursos; registrei a decisão e o ponto de revisão.
- [ ] Defini a cadeia de análise por campo e idioma (tokenização, minúsculas, acentos, stopwords, raiz, sinônimos, n-gramas) e a justifiquei.
- [ ] Defini onde a assimetria é intencional (prefixo, sinônimos) e como será testada.
- [ ] Estimei tamanho do índice e custo de escrita com amostra real (inclusive posições e n-gramas).
- [ ] Defini a fonte da verdade e como reconstruir o índice a partir dela ([sincronização](./08-sincronizacao-e-reindexacao-do-indice.md)).
- [ ] Defini a atraso máximo aceitável entre gravar e encontrar.
- [ ] Defini como tratar entrada do usuário (sintaxe, vazio, apenas stopwords, tamanho máximo).
- [ ] Defini o processo de mudança de análise: novo índice, reindexação, troca atômica.

**Ao revisar**

- [ ] Indexação e consulta usam a mesma análise (testado com consulta com maiúsculas, acento e plural).
- [ ] Campos de filtro e ordenação não são texto analisado.
- [ ] Há teste automatizado com casos linguísticos: acento, plural, flexão verbal, stopword, sigla, número, e-mail, frase.
- [ ] Campos nulos não zeram o documento indexado.
- [ ] O índice de texto não é a única cópia do dado.
- [ ] Consulta do usuário nunca gera erro de sintaxe e destaque é escapado.
- [ ] Consultas só de stopwords e consultas vazias têm comportamento definido.
- [ ] Documentos de idiomas diferentes não passam pelo mesmo analisador por engano.
- [ ] O tamanho e o tempo de reindexação completa são conhecidos e cabem na janela operacional.
- [ ] A política de fusão e o espaço livre em disco foram dimensionados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Busca com `LIKE '%termo%'` em tabela grande, lenta e sem acento/plural | Índice de texto com análise por idioma |
| "Busquei 'Pagamento' e não achou 'pagamento'" | Minúsculas na cadeia dos dois lados |
| Consulta analisada com configuração diferente da indexação; zero resultados sem erro | Configuração explícita em toda chamada; teste de simetria |
| Um único analisador de inglês para todo o conteúdo | Analisador por idioma ou neutro |
| Filtro por status/identificador que "às vezes" não casa | Campo de valor exato |
| Remoção agressiva de stopwords; busca de frase não funciona | Manter termos frequentes em campo para frases |
| Mudança de analisador em produção, índice misto, resultados inconsistentes | Novo índice, reindexação completa, troca atômica |
| Texto original só existe no índice | Fonte da verdade fora do índice |
| Sinônimos embutidos na indexação e lista que muda toda semana | Mover para a consulta |
| N-gramas em todos os campos, índice 5x maior que o dado | N-gramas só no campo de autocompletar/código |
| Mecanismo dedicado criado para 20 mil linhas de um idioma | Busca embutida do banco |
| Busca no banco forçada a 50 idiomas, facetas e correção ortográfica | Mecanismo dedicado |
| Recomputar a representação do documento a cada consulta | Campo pré-computado e indexado |
| Consulta com sintaxe crua do usuário que retorna erro | Interpretador tolerante para entrada livre |
| Dado removido continua aparecendo na busca por minutos | Verificação na leitura contra a fonte da verdade e fusão/atualização monitorada |
| Escrita lenta após ativar posições e n-gramas | Medir, reduzir a campos necessários, revisar fusão |

## Exemplo agnóstico

Documentos:

```
d1: "Pagamentos recusados pelo banco"
d2: "O pagamento foi aprovado"
d3: "Banco de dados de clientes"
```

Cadeia de análise do campo `texto_pt` (idêntica na indexação e na consulta): tokenizar → minúsculas → remover acentos → stopwords {o, de, do, pelo, foi} → raiz.

```
d1 -> [pagament, recus, banc]
d2 -> [pagament, aprov]
d3 -> [banc, dad, client]
```

Índice invertido (termo -> postings com posição; a contagem começa em 0 e inclui o lugar das stopwords):

```
aprov     -> d2:[3]
banc      -> d1:[3], d3:[0]
client    -> d3:[4]
dad       -> d3:[2]
pagament  -> d1:[0], d2:[1]
recus     -> d1:[1]
```

Consulta "Pagamento do banco":

```
analisar("Pagamento do banco") -> [pagament, banc]      # "do" é stopword
postings(pagament) = {d1, d2}
postings(banc)     = {d1, d3}
E  = interseção = {d1}
OU = união      = {d1, d2, d3}
```

Pseudocódigo da interseção (listas ordenadas por id):

```
funcao intersecta(a, b):
    i = 0; j = 0; r = []
    enquanto i < tamanho(a) e j < tamanho(b):
        se a[i] == b[j]: r.add(a[i]); i++; j++
        senao se a[i] < b[j]: i++
        senao: j++
    retorna r
# começar pelo termo de lista mais curta reduz o trabalho
```

Esquema de campos para um documento com título, corpo e status, com dois idiomas:

```
documento:
  id            : valor_exato
  status        : valor_exato            # filtro
  criado_em     : data                   # ordenação
  titulo_pt     : texto(analisador_pt)   peso 3
  titulo_neutro : texto(analisador_neutro, sem raiz)  peso 1
  corpo_pt      : texto(analisador_pt)   peso 1
  idioma        : valor_exato            # escolhe campos na consulta
```

Consulta do usuário com idioma "pt":

```
buscar(entrada, idioma, filtros):
    termos = interpretador_tolerante(entrada)
    campos = campos_do(idioma) + [titulo_neutro]
    retorna procurar(termos em campos com pesos, filtros = {status = "ativo"})
```

Atualização com segmentos:

```
atualizar(d1):
    marcar_excluido(d1 no segmento antigo)
    adicionar(d1_novo no buffer em memória)
    descarregar buffer como novo segmento imutável        # visível após reabrir leitor
    fusao_em_segundo_plano(segmentos_pequenos -> segmento_maior)  # remove excluídos
```

## Referências

**Livros**

- Gormley, Clinton; Tong, Zachary, *Elasticsearch: The Definitive Guide* (edição 2.x, publicada abertamente online pela editora), capítulos "Inverted Index" (Dealing with Human Language) e "Stemming" — https://www.elastic.co/guide/en/elasticsearch/guide/current/inverted-index.html e https://www.elastic.co/guide/en/elasticsearch/guide/current/stemming.html — embasa: definição de índice invertido, necessidade de análise simétrica, sinônimos, sub e sobreconflação em stemming, lematização × stemming. O guia está desatualizado para a versão corrente do produto; usado só pelos conceitos.
- Manning, Christopher; Raghavan, Prabhakar; Schütze, Hinrich, *Introduction to Information Retrieval*, capítulos 1 (Boolean retrieval), 2 (The term vocabulary and postings lists) e 3 (Dictionaries and tolerant retrieval) (não aberto: citado por conhecimento consolidado; as páginas do texto online não puderam ser acessadas nesta sessão) — embasa: dicionário e postings, interseção de listas ordenadas, normalização de termos, stopwords, stemming e lematização. Regras confirmadas por outras fontes abertas desta lista (Zobel e Moffat; guia do Elasticsearch).

**Artigos/papers**

- Zobel, Justin; Moffat, Alistair, "Inverted Files for Text Search Engines", ACM Computing Surveys 38(2), 2006 — https://people.eng.unimelb.edu.au//jzobel/fulltext/compsurv06.pdf (resumo em https://people.eng.unimelb.edu.au/ammoffat/abstracts/zm06compsurv.html) — embasa: construção por inversão e fusão, d-gaps e compressão, estratégias de manutenção (reconstruir, fusão intermitente, atualização incremental), disparidade de custo da inserção direta, saltos em listas.

**Blogs**

- McCandless, Michael, "Visualizing Lucene's segment merges", Changing Bits — https://blog.mikemccandless.com/2011/02/visualizing-lucenes-segment-merges.html — embasa: fusão em segundo plano, política por camadas, exclusões ocupando espaço até a fusão, amplificação de escrita (~6 a ~14), custo de fundir pouco ou muito.

**Sites/guias de referência**

- Documentação do PostgreSQL, "Full Text Search: Introduction" — https://www.postgresql.org/docs/current/textsearch-intro.html — embasa: limitações de LIKE/regex, pipeline de análise (parser, normalização, armazenamento), documento como unidade, configuração de idioma, dicionários, operadores E/OU/NÃO/frase.
- Documentação do PostgreSQL, "Controlling Text Search" — https://www.postgresql.org/docs/current/textsearch-controls.html — embasa: campo pré-computado, tratamento de nulo, necessidade da mesma configuração na indexação e na consulta, interpretador tolerante para entrada do usuário, pesos por campo, destaque e cuidado com escape.
- Documentação do PostgreSQL, "Preferred Index Types for Text Search" — https://www.postgresql.org/docs/current/textsearch-indexes.html — embasa: tipo de índice invertido preferido versus tipo por assinatura com perdas, relação entre número de termos distintos e falsos positivos.
- Documentação do Apache Lucene, formato de arquivos e formato de postings (9.9) — https://lucene.apache.org/core/9_9_0/core/org/apache/lucene/codecs/lucene99/package-summary.html e https://lucene.apache.org/core/9_9_0/core/org/apache/lucene/codecs/lucene99/Lucene99PostingsFormat.html — embasa: segmentos independentes, exclusão por documentos vivos e fusão, valores armazenados × valores por documento, dicionário, d-gaps em blocos de 128, posições e saltos.
- Documentação do Elasticsearch, "Text analysis overview", "analyzer" e "Multi-fields" — https://www.elastic.co/guide/en/elasticsearch/reference/current/analysis-overview.html , https://www.elastic.co/guide/en/elasticsearch/reference/current/analyzer.html e https://www.elastic.co/guide/en/elasticsearch/reference/current/multi-fields.html — embasa: mesma análise na consulta, analisador de busca distinto, impossibilidade de alterar analisador em campo existente sem reindexar, indexar o mesmo campo de formas diferentes.
- Snowball, página do projeto e stemmer do português — https://snowballstem.org/ e https://snowballstem.org/algorithms/portuguese/stemmer.html — embasa: stemmers por idioma como regras de remoção de sufixo em regiões da palavra, raiz que não é palavra real, preferência por subestemming a sobreestemming, tratamento de vogais nasais e acentos no português.
