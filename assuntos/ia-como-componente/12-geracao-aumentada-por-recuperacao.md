---
assunto: ia-como-componente
topico: geracao-aumentada-por-recuperacao
resumo: "Arquitetura de sistemas que fundamentam a resposta do modelo em documentos externos: ingestão, segmentação, recuperação híbrida, reordenação, montagem do contexto, citação, frescor, controle de acesso, avaliação por etapa e diagnóstico de falhas."
quando_ler: "ao projetar um assistente que responde sobre documentos próprios, ao depurar respostas erradas de um sistema com recuperação, ou ao decidir entre recuperação, contexto longo e ajuste fino"
relacionados: [ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/08-avaliacao-de-sistemas-de-ia, ia-como-componente/09-modelo-como-juiz-e-avaliacao-humana, ia-como-componente/11-embeddings-e-busca-vetorial, ia-como-componente/13-uso-de-ferramentas-por-modelos, ia-como-componente/18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos, ia-como-componente/25-privacidade-e-governanca-de-dados-em-ia, ia-como-componente/06-escolha-e-adaptacao-de-modelos, componentes-comuns-de-produto, engenharia-de-dados-e-analitica, identidade-e-acesso]
---
# Geração aumentada por recuperação (RAG)

## Conceitos

**Definição.** RAG é um padrão em que, a cada pergunta, o sistema recupera trechos de uma base externa e os insere no contexto do modelo para que a resposta seja gerada a partir deles. O conhecimento fica na base (memória não paramétrica), não nos pesos do modelo (memória paramétrica). Isso resolve três problemas: conhecimento desatualizado, conhecimento privado que o modelo nunca viu e falta de rastreabilidade (cada afirmação pode apontar para uma fonte).

**Duas fases.**

| Fase | Quando roda | Etapas |
|---|---|---|
| Indexação (offline, contínua) | ao ingerir, alterar ou remover documento | extrair → limpar → segmentar → enriquecer com metadados → indexar (lexical e/ou vetorial) |
| Consulta (online, por pergunta) | a cada pedido | reescrever consulta → recuperar candidatos → filtrar por permissão → reordenar → montar contexto → gerar → verificar/citar |

**Três gerações de arquitetura** (taxonomia da literatura de survey): *ingênua* (indexar, recuperar top-k por similaridade, gerar), *avançada* (otimiza antes da recuperação: granularidade, metadados, reescrita de consulta; e depois: reordenação, compressão de contexto) e *modular* (módulos substituíveis e fluxos não lineares: roteamento entre fontes, recuperação iterativa, recuperação adaptativa que decide se recupera). Parta da avançada; só vá à modular quando a avaliação por etapa mostrar o que um módulo novo resolveria.

**A recuperação é o gargalo.** A qualidade da resposta é limitada pela qualidade do que entra no contexto. O gerador raramente corrige uma recuperação ruim: ou ignora o trecho certo (ruído demais), ou inventa quando o trecho certo não veio. Por isso a recuperação e a geração se projetam, se medem e se depuram separadamente.

**Vocabulário de qualidade.** *Revocação@k*: fração dos trechos relevantes presentes nos k primeiros. *Precisão@k*: fração dos k primeiros que são relevantes. *Fundamentação (faithfulness)*: toda afirmação da resposta é sustentada pelo contexto. *Relevância da resposta*: a resposta trata da pergunta feita. *Relevância do contexto*: o contexto contém só o necessário. Fundamentação não é correção: uma resposta fiel a um documento errado ou obsoleto é fiel e falsa.

**Escopo deste tópico.** Embeddings, índices vetoriais e distâncias estão em [11-embeddings-e-busca-vetorial](./11-embeddings-e-busca-vetorial.md). Busca textual como funcionalidade de produto (facetas, autocompletar, relevância percebida pelo usuário) está em [componentes-comuns-de-produto](../componentes-comuns-de-produto/). Pipelines de ingestão como engenharia de dados, em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/). Modelos de autorização, em [identidade-e-acesso](../identidade-e-acesso/). Documentos recuperados como vetor de ataque, em [18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md).

### Segmentação (chunking)

O trecho é a unidade de recuperação. Trecho grande dilui o sinal (a similaridade se dilui, o contexto gasta tokens) e trecho pequeno perde o contexto necessário para ser entendido ("a receita cresceu 3%" sem dizer de qual empresa ou período). Estratégias:

- **Tamanho fixo com sobreposição**: simples, ignora a estrutura; ponto de partida e linha de base.
- **Por estrutura**: respeita títulos, seções, parágrafos, itens de lista, linhas de tabela, funções de código. Padrão recomendado para documentos com estrutura.
- **Recursiva**: tenta separadores do maior para o menor (seção, parágrafo, frase) até caber no limite.
- **Semântica**: corta onde o assunto muda (detectado por similaridade entre frases vizinhas); custa mais e nem sempre supera a estrutural.
- **Hierárquica (pequeno para grande)**: indexa unidades pequenas (frases) para casar com precisão, mas entrega ao modelo a unidade pai (parágrafo ou seção) que contém o contexto.
- **Janela deslizante**: sobreposição entre trechos vizinhos para que uma informação na fronteira apareça inteira em pelo menos um trecho.
- **Contextualização do trecho**: antes de indexar, anexar ao trecho uma frase curta (da ordem de 50 a 100 tokens), gerada a partir do documento inteiro, que diga de que documento e de que parte ele é. Vale para o índice vetorial e para o lexical.

Não há tamanho universal. Tamanho, fronteiras e sobreposição são hiperparâmetros a calibrar com um conjunto de avaliação próprio.

### Metadados

Cada trecho carrega: identificador estável do documento e do trecho, posição (página, seção, número do trecho), título, autor, origem, versão, datas (criação, atualização, vigência), tipo de documento, idioma, e os atributos de permissão. Metadados servem a quatro usos: filtrar o espaço de busca (data, tipo, tenant), reforçar o ranqueamento (boost por recência ou autoridade), citar a fonte e aplicar controle de acesso. Também ajudam o gerador: incluir nome do arquivo e número do trecho no contexto facilita ao modelo extrair e citar.

### Recuperação lexical, densa e híbrida

- **Lexical** (índice invertido, ranqueamento probabilístico de família BM25): casa termos exatos, ótimo para identificadores, códigos de erro, siglas, nomes próprios e termos raros; barata, explicável, sem treino. Falha com sinônimos e paráfrase.
- **Densa** (embeddings): casa significado e paráfrase, funciona entre idiomas, pode ser ajustada ao domínio; falha com termos raros, números e identificadores, e é opaca. Estudos de recuperação de passagens mostram ganho absoluto de 9 a 19 pontos na acurácia top-20 sobre o lexical em perguntas abertas, mas isso depende do domínio e não vale como regra.
- **Híbrida**: executa os dois e funde os rankings. A fusão por posição recíproca soma, para cada documento, 1/(k + posição) sobre cada lista (com k em torno de 60, pouco crítico); dispensa normalizar escores incomparáveis entre os dois sistemas e não requer treino.
- **Esparsa aprendida**: vetores esparsos de termos ponderados por modelo; meio-termo, avaliar caso a caso.

### Reordenação

Padrão de dois estágios: um recuperador barato e de alta revocação traz muitos candidatos (da ordem de 100 a 200), e um reordenador mais preciso e caro (modelo que lê pergunta e trecho juntos) reordena e corta para os poucos que vão ao contexto. Custa latência por consulta; compensa quando a precisão do topo é o limite.

### Reescrita e expansão de consulta

- **Tornar autônoma**: transformar o turno de conversa ("e o do Pedro?") em pergunta completa usando o histórico. Se a referência não resolve, devolver "não resolvido" em vez de adivinhar.
- **Expansão**: gerar variações ou sub-consultas, recuperar para cada uma e fundir.
- **Decomposição**: perguntas compostas ou comparativas viram sub-perguntas respondidas separadamente.
- **Documento hipotético**: gerar uma resposta provável e recuperar por similaridade com ela.
- **Roteamento**: escolher a fonte (índice, banco estruturado, API) conforme a intenção. Para dados tabulares, gerar consulta estruturada e executá-la costuma superar recuperar texto de tabela.

### Montagem do contexto

Decide o que entra, em que ordem e com que moldura: remover duplicatas e trechos quase idênticos, limitar ao orçamento de tokens, ordenar (modelos tendem a usar melhor o início e o fim do contexto), separar claramente instrução, pergunta e documentos (delimitadores e identificadores por trecho), anexar metadados úteis e, se preciso, comprimir (resumir ou extrair frases relevantes por trecho). Documento recuperado é dado, não instrução.

### Citação e fundamentação

Cada afirmação factual da resposta deve apontar para o identificador do trecho que a sustenta; o sistema valida que o identificador citado existe no contexto enviado e, idealmente, que o trecho sustenta a afirmação (verificação por modelo ou por entailment). O sistema também precisa de uma saída de recusa ("não encontrei na base") para quando a recuperação não trouxe evidência.

### Frescor do índice

Índice é cópia derivada da fonte e envelhece. Mudanças da fonte chegam por captura de alterações, eventos ou varredura periódica; cada trecho guarda hash do conteúdo e versão para reindexar só o que mudou; exclusões na fonte precisam propagar (ou o sistema cita documento apagado). Trocar de modelo de embeddings, de segmentação ou de esquema de metadados exige reindexação completa, feita em um índice novo e promovida por troca atômica (ver [11-embeddings-e-busca-vetorial](./11-embeddings-e-busca-vetorial.md)).

### Controle de acesso

O usuário só pode receber conteúdo que tem permissão de ver, e a resposta gerada é uma forma de revelar conteúdo. Cada trecho herda as permissões do documento de origem. Duas formas de aplicar: **pré-filtro** (a consulta recebe o filtro de permissão e os trechos proibidos nem entram no ranking) e **pós-filtro** (recupera, depois checa cada candidato antes de enviar ao modelo). Pré-filtro é o padrão seguro e eficiente quando o usuário acessa poucos documentos; pós-filtro é aceitável quando ele acessa a maioria, desde que se peça mais candidatos que o necessário para compensar o corte. O modelo de autorização em si está em [identidade-e-acesso](../identidade-e-acesso/).

### Avaliação separada

| Camada | Pergunta | Métricas | Referência necessária |
|---|---|---|---|
| Recuperação | os trechos certos vieram, e no topo? | revocação@k, precisão@k, posição recíproca média (MRR), ganho acumulado descontado normalizado (nDCG) | conjunto pergunta → trechos relevantes |
| Geração | a resposta é fiel ao contexto e responde à pergunta? | fundamentação, relevância da resposta, relevância do contexto, taxa de recusa correta | contexto fixado + resposta esperada ou juiz |
| Ponta a ponta | o usuário ficou bem servido? | correção, completude, taxa de citação válida, latência, custo | conjunto pergunta → resposta esperada |

Métricas sem referência (um modelo decompõe a resposta em afirmações e verifica cada uma contra o contexto; gera perguntas a partir da resposta e compara com a original; extrai do contexto as frases necessárias) permitem medir em produção e sem rótulos, mas são proxy: valide-as contra julgamento humano. Detalhes de evals em [08-avaliacao-de-sistemas-de-ia](./08-avaliacao-de-sistemas-de-ia.md) e de juízes em [09-modelo-como-juiz-e-avaliacao-humana](./09-modelo-como-juiz-e-avaliacao-humana.md).

### Modos de falha e etapa responsável

Os sete pontos de falha documentados em estudos de caso de RAG, mapeados à etapa:

| Falha | Descrição | Etapa suspeita | Como confirmar |
|---|---|---|---|
| Conteúdo ausente | a resposta não está na base e o sistema responde mesmo assim | ingestão / recusa | pergunta sem resposta na base: o sistema recusa? |
| Fora do topo | a resposta existe mas não ficou entre os k primeiros | segmentação, recuperação, reordenação | trecho-ouro presente na revocação@100 mas ausente no top-k |
| Fora do contexto | o trecho foi recuperado mas a consolidação o descartou | montagem do contexto | trecho-ouro no top-k mas ausente no prompt final |
| Não extraída | a resposta está no contexto e o modelo não a usa | geração (ruído, contradição, posição) | rodar com o contexto reduzido ao trecho-ouro |
| Formato errado | o modelo ignora a instrução de formato | prompt, saída estruturada | rodar com o trecho-ouro e conferir o formato |
| Especificidade errada | resposta genérica ou detalhada demais | reescrita de consulta, prompt | revisar o público e a consulta reescrita |
| Incompleta | falta parte do que estava disponível | perguntas compostas, k pequeno | decompor a pergunta e comparar |

Diagnóstico: caminhe de trás para frente com o caso-ouro. Se a resposta está errada, verifique (1) o trecho-ouro existe no índice? (2) aparece nos candidatos? (3) sobrevive à reordenação? (4) está no prompt final? (5) o modelo o usa quando é o único trecho? A primeira etapa em que o trecho some é a culpada.

### Variações

- **Recuperação iterativa e agêntica**: o modelo recupera, avalia se há evidência suficiente, reformula e recupera de novo, ou decide recuperar de fontes diferentes por passo. Resolve perguntas de múltiplos saltos. Custa latência e tokens e introduz laços; exige limite de passos e orçamento (ver [14-arquiteturas-de-agentes](./14-arquiteturas-de-agentes.md) e [13-uso-de-ferramentas-por-modelos](./13-uso-de-ferramentas-por-modelos.md)).
- **Grafos de conhecimento**: entidades e relações extraídas dos documentos permitem responder perguntas relacionais e de visão global (quem se liga a quê, resumo de um corpus inteiro), que a similaridade de trechos isolados não captura. Custo: extração, manutenção do grafo e risco de erros de extração. Usar como complemento ao índice de texto, não como substituto, e só quando as perguntas são relacionais.
- **Recuperação adaptativa**: decidir por pergunta se recupera (perguntas gerais dispensam), economizando custo e evitando contexto irrelevante.
- **Multimodal**: indexar imagens, tabelas e diagramas por legenda, descrição gerada ou embedding conjunto.

## Regras

1. **DEVE** tratar recuperação e geração como duas etapas com avaliação própria, conjunto de teste e métricas próprias. Porque: uma nota única de ponta a ponta não diz onde consertar.
2. **DEVE** construir primeiro um conjunto de avaliação com perguntas reais, trechos-ouro e perguntas sem resposta na base, antes de ajustar parâmetros. Porque: sem ele toda mudança de segmentação ou de recuperação é palpite.
3. **DEVE** aplicar a permissão do usuário na recuperação e rechecá-la antes de enviar qualquer trecho ao modelo, usando a identidade do usuário final e nunca uma credencial de serviço ampla. Porque: o modelo vaza o que recebe, e o filtro no prompt ("não mostre confidenciais") não é controle.
4. **DEVE** guardar, em cada trecho, o identificador do documento, a versão, a posição e as permissões herdadas da origem. Porque: citação, atualização incremental e controle de acesso dependem disso.
5. **DEVE** definir comportamento de recusa quando a evidência é insuficiente, e testá-lo com perguntas sem resposta na base. Porque: o modo de falha mais comum é responder com segurança sem base.
6. **DEVE** tratar o conteúdo recuperado como dado não confiável, delimitado e sem poder de instrução. Porque: documentos podem conter texto adversarial (ver [18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md)).
7. **DEVE** propagar exclusões e atualizações da fonte ao índice e registrar o horário da última sincronização por fonte. Porque: índice defasado produz respostas fiéis ao documento e erradas no mundo.
8. **DEVE** usar o mesmo modelo de embeddings e a mesma normalização de texto na indexação e na consulta, e versionar o índice com o modelo e a segmentação que o geraram. Porque: vetores de modelos distintos não são comparáveis.
9. **DEVERIA** usar recuperação híbrida (lexical mais densa) como ponto de partida quando o corpus tem identificadores, siglas ou termos técnicos. Porque: cada método cobre a falha do outro.
10. **DEVERIA** recuperar muitos candidatos e reordenar para poucos, quando a precisão do topo limita a qualidade. Porque: o corte barato do primeiro estágio perde relevantes que o reordenador resgata.
11. **DEVERIA** segmentar por estrutura do documento e contextualizar cada trecho (título, seção, resumo do documento) antes de indexar. Porque: trecho isolado perde referente e vira ambíguo.
12. **DEVERIA** exigir citações por identificador de trecho e validá-las programaticamente. Porque: citação inventada é pior que ausência de citação.
13. **DEVERIA** reescrever a consulta em turnos de conversa para uma pergunta autônoma. Porque: a recuperação não vê o histórico.
14. **DEVERIA** aplicar filtros de metadados (data, tipo, tenant, vigência) na consulta em vez de depender da similaridade. Porque: filtro é exato e barato, similaridade não.
15. **DEVERIA** monitorar em produção a revocação aproximada, a taxa de recusa, a taxa de citação inválida, as consultas sem resultado e o feedback do usuário, e realimentar o conjunto de avaliação com falhas reais. Porque: a validação de um RAG só se completa em operação, com entradas imprevistas.
16. **DEVERIA** versionar de forma conjunta segmentação, modelo de embeddings, reordenador, prompt e parâmetros de recuperação. Porque: mudar um deles altera os demais; ver [07-versionamento-de-prompts-e-modelos](./07-versionamento-de-prompts-e-modelos.md).
17. **EVITAR** recuperar documentos inteiros ou k muito alto sem reordenação ou compressão. Porque: ruído e contradição reduzem a extração e custam tokens e latência.
18. **EVITAR** cache de respostas por similaridade semântica sem chave de escopo (usuário, permissão, versão do índice). Porque: serve resposta de um contexto a outro, inclusive vazando conteúdo entre usuários.
19. **EVITAR** um único índice misturando conteúdo de públicos com permissões distintas sem filtro obrigatório na consulta. Porque: um esquecimento de filtro vira vazamento.
20. **EVITAR** usar a própria saída do modelo como fonte indexada sem marcação de origem. Porque: o sistema passa a citar suas próprias invenções.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A base inteira cabe com folga na janela do modelo (por exemplo, até metade), o custo e a latência por pedido com cache cabem no orçamento e não há permissão por documento | Colocar tudo no contexto, com cache de prefixo, sem recuperação | Recuperação |
| Base que não cabe com folga, muda muito ou tem permissões por documento | RAG | Contexto longo só se o custo e a latência por pedido couberem e o controle de acesso for trivial |
| Pergunta exige estilo, formato ou comportamento fixo, não conhecimento | Ajuste fino ou prompt (ver [06-escolha-e-adaptacao-de-modelos](./06-escolha-e-adaptacao-de-modelos.md)) | RAG |
| Conhecimento novo ou mutável | RAG (atualizar índice é mais barato que retreinar) | Ajuste fino só para forma, não para fatos |
| Precisa de forma e de fatos | RAG mais ajuste fino do gerador ou do recuperador, combinados | Um só |
| Corpus com identificadores, siglas, códigos | Híbrida (lexical mais densa) | Densa pura se linguagem natural e paráfrase dominam |
| Prototipar rápido, corpus pequeno | Lexical como linha de base, depois comparar com densa | Pular direto para densa sem medir |
| Topo do ranking é fraco, mas o candidato certo está na revocação@100 | Adicionar reordenador | Melhorar segmentação e contextualização |
| Resposta correta não está em nenhum candidato | Corrigir ingestão, segmentação, metadados ou reescrita | Aumentar k só se a revocação@k ainda sobe |
| Pergunta de múltiplos saltos ou comparativa | Decompor ou recuperar iterativamente | Recuperação única |
| Pergunta sobre relações entre entidades ou visão global do corpus | Grafo de conhecimento como complemento | Índice de texto |
| Dados tabulares ou numéricos | Consulta estruturada gerada e executada | Texto de tabela segmentado |
| Usuário acessa poucos documentos do corpus | Pré-filtro por permissão | Pós-filtro com superamostragem de candidatos |
| Usuário acessa a maioria dos documentos | Pós-filtro (checar candidatos) | Pré-filtro por lista de identificadores, que fica grande |
| Documentos mudam com frequência | Atualização incremental por hash e propagação de exclusão | Reindexação completa noturna se a defasagem tolerada permitir |
| Latência é crítica | Pular reordenador e reescrita, reduzir k, cache com chave escopada | Manter o pipeline completo |
| Falha de qualidade persiste após ajustes por etapa | Conjunto de avaliação maior e análise de erros manual | Trocar de arquitetura por intuição |

> Nota (posição minoritária): parte da literatura de estudos de caso e testes iniciais indica que contexto maior melhora as respostas (testes com 8 mil contra 4 mil tokens) e que passar 20 trechos supera 5 ou 10; outra linha mostra que o desempenho cai com ruído e com a informação no meio do contexto. Posição dominante adotada: usar o maior contexto que a reordenação e a compressão mantenham limpo, e medir no seu corpus em vez de fixar k por regra.

> Nota: uma fonte de setembro de 2024 punha o corte em cerca de 200 mil tokens, a janela da época. O número envelhece; use o critério da primeira linha da tabela.

> Nota (posição minoritária): alguns autores sustentam que, com janelas de contexto muito longas e cache de prefixo, RAG perde razão de ser para a maioria dos casos. Posição dominante adotada: contexto longo substitui RAG apenas para bases pequenas e estáveis; para bases grandes, mutáveis, com permissões por usuário ou com exigência de citação, RAG segue necessário.

> Nota (posição minoritária): a importância da posição do trecho no contexto é contestada (para alguns, o que importa é a inclusão, não a ordem). Adotado: colocar os trechos mais relevantes nas pontas e medir.

## Checklist

**Ao planejar**

- [ ] A pergunta de negócio exige RAG, ou cabe em contexto longo, prompt ou ajuste fino (ver Decisões)?
- [ ] Inventário das fontes: formato, volume, taxa de mudança, dono, permissões, idioma.
- [ ] Conjunto de avaliação inicial: perguntas reais, trechos-ouro, perguntas sem resposta na base e perguntas adversariais.
- [ ] Estratégia de segmentação definida por tipo de documento (estrutura, tabelas, código) e tamanho calibrável.
- [ ] Esquema de metadados: identificador, versão, posição, datas, tipo, permissões.
- [ ] Modelo de permissão: como o documento define quem vê, como isso chega ao trecho, e como a identidade do usuário final chega à consulta.
- [ ] Estratégia de recuperação (lexical, densa, híbrida), reordenação e orçamento de tokens por etapa.
- [ ] Política de frescor: defasagem tolerada, mecanismo de captura de mudança e propagação de exclusão.
- [ ] Comportamento de recusa, formato de citação e texto exibido ao usuário quando não há evidência.
- [ ] Orçamentos de latência e custo por consulta e por documento ingerido.
- [ ] Plano de versionamento e de reindexação sem indisponibilidade.

**Ao revisar**

- [ ] Recuperação e geração têm métricas separadas e rodam em integração contínua.
- [ ] Há teste de vazamento: usuário sem permissão faz perguntas cujo conteúdo só existe em documentos proibidos e não recebe nada derivado deles.
- [ ] A permissão é aplicada na consulta e conferida antes do prompt; o cache é escopado por permissão.
- [ ] Toda resposta factual tem citação que aponta para trecho enviado ao modelo; citações inexistentes são detectadas.
- [ ] Perguntas sem resposta na base resultam em recusa, não em invenção.
- [ ] Para cada falha conhecida, o trecho-ouro foi rastreado até a primeira etapa em que some.
- [ ] Trechos recuperados são delimitados e tratados como dados.
- [ ] Exclusão na fonte comprovadamente remove o trecho do índice e do cache.
- [ ] Índice, segmentação, modelo de embeddings, reordenador e prompt têm versão registrada junto da resposta.
- [ ] Monitoramento em produção capta consultas sem resultado, recusas, citações inválidas e feedback.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Só existe nota ponta a ponta; ninguém sabe se o erro veio da busca ou do modelo | Separar métricas de recuperação e de geração; rastrear o trecho-ouro etapa a etapa |
| Ajuste de k, tamanho de trecho e prompt "no olho" | Montar o conjunto de avaliação e variar um parâmetro por vez |
| Trechos começam com "ele", "isso", "o valor acima" e não são localizáveis | Contextualizar o trecho com título, seção e resumo do documento antes de indexar |
| Respostas confiantes a perguntas fora do escopo da base | Limiar de evidência, instrução e teste de recusa, perguntas sem resposta no conjunto de avaliação |
| Busca densa pura falha com códigos, SKUs, siglas | Adicionar lexical e fundir por posição |
| Resultado certo aparece na posição 40 | Reordenador sobre os 100 a 200 primeiros candidatos |
| Contexto com muitos trechos quase duplicados | Deduplicar, limitar por documento, compressão |
| Citações apontam para documentos que não foram enviados ao modelo | Validar identificadores citados contra o conjunto do contexto |
| Usuário recebe trecho de documento que não pode ver | Filtro na consulta e checagem pré-prompt, com identidade do usuário final; teste automático de vazamento |
| Filtro de permissão aplicado só no texto do prompt | Aplicar em código, na camada de recuperação |
| Resposta cita política revogada | Propagação de exclusão e versão; data de vigência nos metadados e filtro |
| Reindexação manual esporádica | Atualização incremental por hash com monitoramento de defasagem |
| Troca de modelo de embeddings sobre o índice existente | Novo índice versionado e promoção atômica |
| Cache semântico serve a resposta de outro usuário | Chave de cache inclui escopo de permissão e versão do índice |
| Pergunta comparativa responde só um lado | Decompor em sub-perguntas, recuperar para cada uma, depois sintetizar |
| Pipeline monolítico de componentes sob medida, difícil de mudar | Configuração explícita e modular: segmentação, recuperação, reordenação e prompt com versões e interfaces |
| RAG usado para ensinar estilo ou formato | Prompt ou ajuste fino para forma; RAG só para fatos |
| Todo o corpus enfiado no contexto sem necessidade, a cada pedido | Recuperar, ou cache de prefixo quando a base é pequena e estável |

## Exemplo agnóstico

Pseudocódigo do caminho de consulta com controle de acesso, recuperação híbrida, reordenação, recusa e citação válida.

```text
função responder(usuario, historico, pergunta):
    # 1. consulta autônoma
    consulta = reescrever(historico, pergunta)       # devolve NAO_RESOLVIDO se ambígua
    se consulta == NAO_RESOLVIDO: devolver pedir_esclarecimento()

    # 2. filtro obrigatório derivado da identidade do usuário final
    filtro = { tenant: usuario.tenant,
               permitido_para: usuario.grupos ∪ {usuario.id},
               vigente_em: agora() }

    # 3. recuperação em paralelo, com o mesmo filtro
    lista_lexical = indice_lexical.buscar(consulta, filtro, n=100)
    lista_densa   = indice_denso.buscar(embed(consulta), filtro, n=100)

    # 4. fusão por posição recíproca
    pontos = {}
    para lista em [lista_lexical, lista_densa]:
        para posicao, trecho em enumerar(lista, de=1):
            pontos[trecho.id] += 1 / (60 + posicao)
    candidatos = ordenar_por(pontos, decrescente)[:100]

    # 5. defesa em profundidade: checar permissão antes de usar
    candidatos = [c para c em candidatos se autorizador.pode_ver(usuario, c.documento_id)]

    # 6. reordenação e corte por orçamento de tokens
    ranqueados = reordenador.pontuar(consulta, candidatos)
    contexto = []
    para c em ranqueados:
        se c.pontuacao < LIMIAR_EVIDENCIA ou orcamento_esgotado(contexto): parar
        se nao duplicado(c, contexto): contexto.adicionar(c)

    # 7. recusa quando não há evidência
    se contexto vazio: devolver recusa("Não encontrei isso nos documentos a que você tem acesso.")

    # 8. gerar com trechos delimitados e identificados
    prompt = montar(instrucoes_fixas,
                    dados = [ "<trecho id=" + c.id + " fonte=" + c.titulo + ">" + c.texto + "</trecho>"
                              para c em contexto ],
                    pergunta = pergunta)
    resposta = modelo.gerar(prompt, formato = { afirmacoes: [{texto, citacoes: [id]}] })

    # 9. validar citações e fundamentação
    para a em resposta.afirmacoes:
        se a.citacoes vazia ou algum id de a.citacoes não está em contexto.ids:
            marcar_invalida(a)
    se proporcao_invalida(resposta) > LIMITE: devolver recusa_ou_tentar_de_novo()

    registrar(consulta, filtro, ids_recuperados, ids_no_contexto, versao_indice, versao_prompt, resposta)
    devolver resposta
```

Esquema neutro de trecho indexado:

```text
trecho {
  id, documento_id, versao_documento, posicao { secao, pagina, ordem },
  texto, texto_contextualizado,          # contexto gerado + texto original
  vetor, termos,                         # índice denso e lexical
  metadados { tipo, idioma, criado_em, atualizado_em, vigente_ate, hash_conteudo },
  permissoes { tenant, grupos_permitidos[], usuarios_permitidos[] }
}
```

Avaliação separada (conjunto-ouro):

```text
caso { pergunta, trechos_relevantes[], resposta_esperada, sem_resposta: bool }
recuperação:  revocacao@k, MRR, nDCG   sobre caso.trechos_relevantes
geração:      fundamentação, relevância da resposta, recusa correta (casos sem_resposta) com o contexto fixado = trechos_relevantes
ponta a ponta: correção e citação válida com o pipeline completo
```

## Referências

**Livros**

- Chip Huyen, *AI Engineering* (O'Reilly, 2025), capítulo sobre RAG e agentes — (não aberto: citado por conhecimento consolidado) — embasa: recuperação lexical versus densa, híbrida, reordenação, segmentação e contexto; confirmado por https://huyenchip.com/2024/07/25/genai-platform.html (mesma autora, aberto) e pela página do livro https://huyenchip.com/books/ (aberta, sem texto de capítulo).
- Manning, Raghavan, Schütze, *Introduction to Information Retrieval*, capítulos 6 (ponderação e BM25), 8 (avaliação: precisão, revocação, MAP, nDCG) e 11 (modelos probabilísticos) — (não aberto: citado por conhecimento consolidado; o site do livro estava inacessível) — embasa: métricas de recuperação e ranqueamento lexical; confirmado por Cormack et al. (RRF), aberto, e pela estrutura de reordenação em dois estágios descrita no survey de Gao et al.
- Jay Alammar, Maarten Grootendorst, *Hands-On Large Language Models*, capítulo 8 (Semantic Search and Retrieval-Augmented Generation) — https://github.com/HandsOnLLM/Hands-On-Large-Language-Models — aberto o repositório oficial (lista de capítulos e notebooks; sem texto do capítulo) — embasa: existência e escopo do tratamento de busca semântica e RAG; regras confirmadas pelas demais fontes.

**Artigos/papers**

- Lewis et al., *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks* — https://arxiv.org/abs/2005.11401 — embasa: memória paramétrica versus não paramétrica, definição do padrão (apenas resumo aberto).
- Karpukhin et al., *Dense Passage Retrieval for Open-Domain Question Answering* — https://arxiv.org/abs/2004.04906 — embasa: ganho de 9 a 19 pontos na acurácia top-20 da recuperação densa sobre o lexical (resumo).
- Gao et al., *Retrieval-Augmented Generation for Large Language Models: A Survey* — https://arxiv.org/pdf/2312.10997 (e https://arxiv.org/abs/2312.10997) — embasa: RAG ingênuo, avançado e modular; metadados, janela deslizante, pequeno-para-grande, reescrita, reordenação, compressão, recuperação iterativa e adaptativa, grafos de conhecimento, RAG versus ajuste fino, métricas de qualidade e capacidades.
- Es et al., *RAGAS: Automated Evaluation of Retrieval Augmented Generation* — https://arxiv.org/pdf/2309.15217 — embasa: fundamentação, relevância da resposta e relevância do contexto sem referência humana, e o cuidado de validar contra julgamento humano.
- Cormack, Clarke, Büttcher, *Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods* — http://cormack.uwaterloo.ca/cormacksigir09-rrf.pdf — embasa: fórmula 1/(k + posição), k = 60 pouco crítico, fusão não supervisionada.
- Barnett et al., *Seven Failure Points When Engineering a Retrieval Augmented Generation System* — https://arxiv.org/pdf/2401.05856 — embasa: os sete pontos de falha, calibração contínua, validação só em operação, metadados e semantic caching.

**Blogs**

- Anthropic, *Introducing Contextual Retrieval* — https://www.anthropic.com/news/contextual-retrieval — embasa: contextualização de trechos, híbrida, reordenação (150 candidatos para 20), reduções de 35%, 49% e 67% nas falhas de recuperação (medidas pelo fornecedor, conjuntos próprios), base pequena sem RAG.
- Eugene Yan, *Patterns for Building LLM-based Systems & Products* — https://eugeneyan.com/writing/llm-patterns/ — embasa: recuperação híbrida, filtros de metadados, riscos de cache semântico, guardrails de fatualidade e avaliação própria, RAG versus ajuste fino.
- Chip Huyen, *Building A Generative AI Platform* — https://huyenchip.com/2024/07/25/genai-platform.html — embasa: lexical como linha de base, híbrida sequencial e em conjunto, reescrita de consulta autônoma, texto para consulta estruturada, trade-offs de contexto.

**Sites/guias de referência**

- OpenFGA, *RAG authorization* — https://openfga.dev/docs/modeling/agents/rag-authorization — embasa: pré-filtro versus pós-filtro, superamostragem de candidatos, sincronização de permissões.
- Pinecone, *RAG with Access Control* — https://www.pinecone.io/learn/rag-access-control/ — embasa: filtro por identificadores permitidos, escolha por taxa de acerto, vazamento por recuperação sem filtro, aplicar autorização em camada separada.
