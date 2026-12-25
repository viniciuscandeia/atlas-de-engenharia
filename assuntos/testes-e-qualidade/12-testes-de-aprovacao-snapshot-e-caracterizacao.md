---
assunto: testes-e-qualidade
topico: testes-de-aprovacao-snapshot-e-caracterizacao
resumo: "Testes cujo oráculo é uma saída previamente aprovada (aprovação, golden master, snapshot, caracterização): quando usar, como normalizar o não determinístico, como revisar diferenças e como comparar duas versões de um sistema."
quando_ler: "ao precisar alterar código sem testes, ao validar uma reescrita ou migração comparando saídas, ao escolher entre snapshot e asserções explícitas, ou ao revisar um diff de saída aprovada"
relacionados: [testes-e-qualidade/01-fundamentos-de-testes-e-qualidade, testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/06-testabilidade, testes-e-qualidade/13-dados-de-teste, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/25-gestao-de-defeitos-e-testes-de-regressao, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes]
---
# Testes de aprovação, snapshot e caracterização

## Conceitos

**Oráculo aprovado.** Em teste comum, o autor escreve o valor esperado à mão. Nos testes desta família, o valor esperado é uma saída que o próprio sistema produziu numa execução anterior e que um humano examinou e aprovou. Execuções seguintes comparam a saída atual com a aprovada e falham em qualquer diferença. O trabalho do projetista de testes muda de "escolher o que afirmar" para "escolher o que ignorar e o que revisar".

**Nomes e diferenças.** Os termos se sobrepõem e as fontes os tratam quase como sinônimos.

| Termo | Ênfase | Quando aparece |
|---|---|---|
| Teste de aprovação (approval) | A saída é aprovada por humano e guardada como arquivo de referência versionado; há fluxo explícito de recebido × aprovado | Saídas complexas, textuais ou serializáveis |
| Golden master | A referência (o "mestre dourado") é capturada do sistema atual para servir de padrão de comparação | Legado e reescritas; muitas vezes com milhares de entradas geradas |
| Snapshot | Aprovação automatizada pelo ferramental do framework, com atualização por comando; tende a guardar estruturas internas ou renderizações | Interfaces, serializações, estruturas de dados |
| Teste de caracterização | Fixa o comportamento **atual**, certo ou errado, de código sem testes, para poder mudá-lo com rede de segurança | Código legado antes de qualquer alteração |

**Caracterização não verifica correção.** Um teste de caracterização documenta o que o código faz hoje. O comportamento observado pode ser um defeito. A promessa é só: "se esta saída mudar, alguém será avisado". Por isso a propriedade protegida é a **preservação** de comportamento, não a conformidade com a especificação.

**Duas formas de construir o oráculo de caracterização.**

1. *Por asserção manual (receita clássica):* colocar o trecho em um arnês de teste, escrever uma asserção que sabidamente falha, deixar a falha revelar o valor real, ajustar o teste para esperar esse valor, repetir. Granular, bom para pontos específicos.
2. *Por captura em massa (golden master):* executar o código com muitas entradas, gravar tudo e tratar a gravação como referência. Barato por comportamento coberto, bom para áreas grandes e opacas.

**Quando o oráculo aprovado é melhor que asserções explícitas.**

- A saída é grande ou estruturada, e uma asserção por campo seria extensa e frágil de manter.
- A saída tem formato que especialistas de domínio reconhecem (relatório, documento, fatura, tela renderizada em texto), o que permite validação visual por quem entende do assunto.
- Não se sabe ainda o que afirmar (legado opaco): captura primeiro, entendimento depois.
- O valor está em detectar mudanças imprevistas: a comparação do conteúdo inteiro pega defeitos que o projetista não antecipou.

**Quando é pior.**

- A regra é simples e cabe em uma asserção legível: a asserção explícita documenta a intenção, o snapshot só documenta o valor.
- A saída é enorme e ninguém a lê: a aprovação vira ritual.
- A saída muda por motivos irrelevantes com frequência (formatação, ordem, campos novos): o custo de revisão supera o ganho.
- O que importa é uma propriedade (por exemplo, "o total é a soma dos itens"): ver [testes de propriedade](./15-testes-de-propriedade.md).
- O teste precisa explicar **por que** o valor é aquele: o oráculo aprovado não carrega o motivo.

**Risco central.** O oráculo aprovado só é tão bom quanto a leitura humana que o aprovou. Sem leitura, é um detector de mudança sem opinião sobre correção. Todo o resto do tópico (normalização, revisão, limites de tamanho) existe para manter essa leitura viva.

## Regras

1. **DEVE** tratar a referência aprovada como código: versioná-la junto ao teste, revisá-la em code review e rejeitar mudanças de referência sem justificativa. Porque: uma referência alterada sem leitura apaga a única proteção que o teste dava.
2. **DEVE** tornar a saída determinística antes de compará-la, normalizando ou controlando datas, identificadores, ordenação, caminhos e valores aleatórios. Porque: uma saída que varia a cada execução gera falha permanente e leva a equipe a ignorar o teste (ver [testes flaky](./19-testes-flaky.md)).
3. **DEVE** preferir controlar a fonte do não determinismo (relógio, gerador de números, gerador de identificadores injetados) a mascarar o resultado, e usar mascaramento quando o controle for inviável. Porque: o controle preserva a informação; o mascaramento a descarta.
4. **DEVE** escolher nomes de cenário que descrevam o resultado esperado. Porque: o revisor precisa perceber que uma referência está errada só pelo nome.
5. **DEVE** garantir que o teste falha quando a saída muda: fazer uma verificação de sabotagem (alterar o código de propósito e ver o teste quebrar) ao criar um teste de caracterização. Porque: uma asserção ou referência tautológica passa sem proteger nada.
6. **DEVE** investigar qualquer resultado surpreendente ao caracterizar, em vez de aprová-lo por inércia; registrar a decisão (defeito conhecido, comportamento legítimo, dúvida aberta). Porque: pode ser um defeito, e fixá-lo sem registro o transforma em "requisito" silencioso.
7. **DEVE** fazer a aprovação ser um ato deliberado e localizado: aprovar por cenário ou arquivo, nunca "aprovar tudo" em lote como reação a uma falha. Porque: aprovar em massa é o caminho mais curto para gravar um defeito novo como referência.
8. **DEVE** ter uma falha clara quando a referência aprovada não existe: o teste falha, não cria e passa sozinho. Porque: referência criada em silêncio no ambiente de integração contínua torna o teste incapaz de falhar.
9. **DEVERIA** manter cada referência pequena, focada e legível por humanos; dividir em vários cenários em vez de um arquivo gigante. Porque: o que não cabe em uma revisão não é revisado.
10. **DEVERIA** usar formato textual estável, diferenciável linha a linha e com ordem canônica (chaves e coleções ordenadas). Porque: o diff é a interface de revisão; sem formato estável, o diff é ruído.
11. **DEVERIA** limitar o escopo da saída capturada ao comportamento que importa (projeção sobre campos relevantes), não ao objeto interno inteiro. Porque: capturar detalhes de implementação acopla o teste à estrutura interna e gera falhas em refatorações legítimas.
12. **DEVERIA** gerar combinações de entradas sistematicamente (produto cartesiano de listas de valores relevantes) para cobrir ramos do legado, em vez de escolher exemplos ad hoc. Porque: a cobertura de ramos de código opaco raramente é adivinhada à mão.
13. **DEVERIA** medir se as entradas exercitam o código (cobertura de linhas e ramos durante a captura) e complementar com sabotagem ou mutação (ver [testes de mutação](./16-testes-de-mutacao.md)). Porque: captura em massa sem cobertura dá falsa segurança.
14. **DEVERIA** descartar ou promover para asserção explícita um teste de caracterização quando a regra for entendida e confirmada. Porque: a caracterização é andaime temporário; o conhecimento confirmado merece teste que explique a intenção.
15. **EVITAR** aprovar por reflexo a diferença que "parece pequena". Porque: o hábito de aprovar sem ler é o modo de falha dominante da técnica.
16. **EVITAR** guardar como referência saída com dados pessoais ou segredos reais. Dado derivado de produção, mesmo pseudonimizado, também não entra em referência versionada. Porque: a referência fica no repositório, é amplamente copiada e escapa de pedido de exclusão; use dados sintéticos (ver [dados de teste](./13-dados-de-teste.md)).
17. **EVITAR** usar snapshot como único teste de uma regra de negócio importante. Porque: o teste prova "não mudou", não "está certo"; combine com asserções explícitas nos casos críticos.
18. **EVITAR** comparar saída que depende de detalhes irrelevantes (espaços, ordem de campos de serialização, versões de bibliotecas, localidade, fuso). Porque: cada detalhe vira uma fonte de falso positivo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A regra cabe em poucas asserções legíveis | Asserções explícitas | Considere oráculo aprovado |
| A saída é grande, estruturada e conhecida por especialistas | Teste de aprovação com formato legível e revisão por quem conhece o domínio | Asserções sobre os campos que importam |
| O código é legado sem testes e vai mudar | Caracterização: captura em massa para cobrir amplo, asserção de caracterização para pontos finos | Teste normal, se já existe especificação confiável |
| Não se conhece o resultado correto | Caracterizar o comportamento atual e registrar dúvidas | Escrever o teste a partir da especificação (ver [TDD](./08-tdd.md)) |
| A saída tem data, identificador ou valor aleatório | Injetar relógio e geradores determinísticos | Mascarar com substituição por marcador estável (`<DATA>`, `<ID-1>`, `<ID-2>`) |
| Identificadores se repetem na saída e a relação entre eles importa | Substituir por marcadores numerados na ordem de aparição, preservando a correspondência | Marcador único, se a relação for irrelevante |
| A ordem da coleção não é garantida | Ordenar por chave canônica antes de gravar | Comparar como conjunto/multiconjunto, se a ordem não é contrato |
| Valores de ponto flutuante variam em última casa | Arredondar na normalização a precisão do contrato | Comparação com tolerância em asserção explícita |
| Uma falha de teste aparece | Ler o diff, classificar (defeito novo, mudança intencional, ruído) e só então aprovar ou corrigir | Nunca atualizar a referência para "ficar verde" antes de classificar |
| A referência cresce além do que cabe em uma revisão | Dividir por cenário ou projetar menos campos | Trocar por asserções sobre propriedades |
| A saída é binária ou visual (imagem, documento paginado) | Converter para representação textual (estrutura extraída, texto) ou usar comparação visual com limiar e revisão humana | Asserção sobre os atributos relevantes |
| Há reescrita ou migração com sistema antigo em operação | Executar versão antiga e nova sobre as mesmas entradas e comparar saídas (ver adiante) | Golden master gravado do antigo, se ele não puder rodar em paralelo |
| A regra foi compreendida e confirmada | Promover para asserção explícita e remover a caracterização | Manter, mas marcar como provisória |

> Nota (posição minoritária): parte da prática trata snapshot e aprovação como a mesma coisa; outra parte separa, dizendo que snapshot de estruturas internas (árvores de componentes, objetos serializados) é pior que aprovação de uma saída legível para o domínio, por acoplar a testes a detalhes internos e estimular a atualização automática. Este tópico adota a posição dominante de que o mecanismo é o mesmo e a diferença está na disciplina: legibilidade, tamanho e revisão.

> Nota (posição minoritária): o autor de uma das fontes de caracterização desconfia do passo "alterar o teste para esperar o valor observado", porque uma asserção correta pode ser trocada por uma tautologia sem ninguém notar. A recomendação dele é escrever a asserção que se acredita correta, confirmar que passa e então sabotar o código para provar que ela falha. A regra 5 incorpora essa salvaguarda.

## Checklist

**Ao planejar**

- [ ] Confirmar que o oráculo aprovado é adequado: saída grande ou estruturada, ou comportamento desconhecido; caso contrário, preferir asserção explícita.
- [ ] Definir quem aprova e como (autor, revisor, especialista de domínio) e onde a referência fica versionada.
- [ ] Listar as fontes de não determinismo (tempo, identificadores, aleatoriedade, ordem, localidade, caminhos, ponto flutuante) e escolher controle ou mascaramento para cada uma.
- [ ] Definir o formato canônico e legível da saída e o limite de tamanho por referência.
- [ ] Para legado: escolher o ponto de entrada de teste (menor fronteira que ainda exercite o código) e como extrair a saída; se faltar ponto de observação, registrar a necessidade de ajuste mínimo (ver [testabilidade](./06-testabilidade.md) e [integração e legado](../integracao-e-legado/)).
- [ ] Planejar a geração de entradas: valores relevantes por parâmetro, combinações, casos de borda e, se forem indispensáveis, entradas históricas sanitizadas, usadas em área controlada e fora do repositório.
- [ ] Definir como medir se as entradas exercitam o código (cobertura) e quando parar de capturar.
- [ ] Definir o critério de descarte ou promoção da caracterização.

**Ao revisar**

- [ ] A diferença de referência foi lida linha a linha e classificada, ou foi "aprovar tudo"?
- [ ] Cada linha alterada na referência tem justificativa ligada à mudança de código do mesmo commit?
- [ ] O teste falha de fato quando o código é sabotado (verificação feita pelo menos uma vez)?
- [ ] A saída está determinística em execuções repetidas e em máquinas e fusos diferentes?
- [ ] A normalização não descarta informação que importa (por exemplo, mascarar um campo que deveria ser testado)?
- [ ] A referência é pequena o bastante para ser lida e nomeada de modo informativo?
- [ ] Defeitos conhecidos fixados na referência estão registrados como tais, com identificação do defeito?
- [ ] A referência ausente faz o teste falhar em vez de se criar sozinha?
- [ ] A referência está livre de dados pessoais (inclusive pseudonimizados) e de segredos?
- [ ] Regras críticas têm também asserção explícita?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Commits que só alteram arquivos de referência, sem mudança de código correspondente, ou com dezenas de arquivos regenerados de uma vez | Exigir justificativa por mudança e commits separados para código e referência; reprovar regeneração em lote sem classificação |
| Falha de teste resolvida rodando o comando de atualização antes de ler o diff | Classificar primeiro; atualizar só o que for mudança intencional |
| Referência com milhares de linhas que ninguém abre | Dividir por cenário, projetar menos campos ou trocar por asserções |
| Referência cheia de detalhes internos (ids de objetos, ordem de serialização, estado privado) | Projetar a saída que importa ao contrato observável |
| Teste que falha de vez em quando por data, ordem ou id | Injetar relógio e geradores; ordenar; marcadores numerados |
| Máscara tão ampla que o teste nunca falha (por exemplo, substitui o corpo inteiro) | Reduzir a máscara ao campo volátil; verificar com sabotagem |
| Defeito gravado como esperado e esquecido | Anotar no nome do cenário ou em registro de defeitos; corrigir e atualizar a referência em mudança própria |
| Referência criada automaticamente na primeira execução no ambiente compartilhado, e o teste passa | Falhar quando não existe referência aprovada |
| Teste de caracterização mantido por anos como se fosse especificação | Promover regras confirmadas a asserções explícitas; remover o resto |
| Snapshot como única proteção de uma regra de negócio crítica | Acrescentar asserção explícita e teste de propriedade |
| Entradas escolhidas à mão, poucas, e o legado "coberto" | Gerar combinações e medir cobertura de ramos |
| Referência com dados reais de clientes | Substituir por dados sintéticos; trocar nomes e identificadores não basta, porque o dado pseudonimizado continua pessoal |
| Comparação executada só uma vez antes da reescrita | Reexecutar a cada alteração relevante e antes do corte |
| Snapshot que só mostra o resultado e o nome do teste é vago | Nomear pelo resultado esperado; um cenário por referência |

## Exemplo agnóstico

### 1. Fluxo de aprovação (pseudocódigo)

```
teste "fatura de cliente com desconto e impostos":
    entrada  = montar_pedido_fixo()            // dados sintéticos, sem aleatoriedade
    relogio  = relogio_fixo("2000-01-01T00:00:00Z")
    gerador  = gerador_de_ids_sequencial()
    saida    = gerar_fatura(entrada, relogio, gerador)
    texto    = serializar_canonico(saida)       // chaves ordenadas, coleções ordenadas, quebra de linha fixa
    texto    = normalizar(texto, [mascara_data, marcadores_numerados_para_ids])
    verificar_aprovado(nome_do_cenario, texto)

verificar_aprovado(nome, recebido):
    caminho_aprovado = "referencias/" + nome + ".aprovado.txt"
    caminho_recebido = "referencias/" + nome + ".recebido.txt"
    se nao existe(caminho_aprovado):
        gravar(caminho_recebido, recebido)
        FALHAR("sem referência aprovada para " + nome)
    aprovado = ler(caminho_aprovado)
    se recebido == aprovado:
        apagar_se_existe(caminho_recebido)
        PASSAR
    senao:
        gravar(caminho_recebido, recebido)
        FALHAR(diferenca_linha_a_linha(aprovado, recebido))
        // aprovar = ação humana, por cenário: mover recebido para aprovado e commitar
```

### 2. Normalização que preserva relações

```
normalizar_ids(texto):
    mapa = {}
    para cada ocorrencia de padrao_de_id em texto, na ordem de aparição:
        se ocorrencia nao esta em mapa:
            mapa[ocorrencia] = "<ID-" + (tamanho(mapa) + 1) + ">"
        substituir ocorrencia por mapa[ocorrencia]
    retornar texto
```
Dois campos que referenciam o mesmo identificador continuam referenciando o mesmo marcador, de modo que um erro de vínculo ainda aparece no diff.

### 3. Caracterização de legado por captura em massa

```
teste "caracterização do cálculo de preço legado":
    valores_por_parametro = {
        categoria:  [A, B, C, vazio, desconhecida],
        quantidade: [0, 1, 2, 10, 11, 1000, -1],
        cliente:    [novo, recorrente, vip],
        data:       [dia_comum, fim_de_mes, feriado]
    }
    linhas = []
    para cada combinacao em produto_cartesiano(valores_por_parametro):
        resultado = capturar(() => calcular_preco_legado(combinacao))  // inclui exceções como resultado
        linhas.adicionar(formatar(combinacao) + " -> " + formatar(resultado))
    verificar_aprovado("preco-legado", juntar(linhas, "\n"))
```
Capturar também erros lançados como parte da saída: o comportamento atual inclui as falhas. Medir cobertura de ramos da rotina durante a captura; onde ramos ficarem sem cobertura, acrescentar valores.

### 4. Rede de segurança para reescrita: comparação entre versões

```
// Modo paralelo (as duas versões executáveis ao mesmo tempo)
para cada entrada em corpus_de_entradas:           // gerado, casos de borda e histórico sanitizado (este só em área controlada)
    a = executar(versao_antiga, entrada)
    b = executar(versao_nova, entrada)
    a, b = normalizar(a), normalizar(b)
    se a != b: registrar_divergencia(entrada, a, b)   // no mesmo local controlado do corpus
relatorio = agrupar_divergencias_por_causa(divergencias)

para cada grupo em relatorio:
    classificar(grupo) como { defeito_novo | defeito_antigo_corrigido_de_proposito | ruido_de_normalizacao }
    // só "defeito_antigo_corrigido_de_proposito" entra em lista aprovada de divergências aceitas
criterio_de_corte: zero divergências fora da lista aceita sobre corpus que cobre os ramos e os casos reais
```

### Aprofundamento (detalhes de apoio ao exemplo)

### Normalização de saídas não determinísticas

Ordem de preferência: (1) **eliminar a fonte** injetando relógio, gerador de identificadores e semente de aleatoriedade fixos; (2) **projetar** apenas os campos estáveis; (3) **mascarar** o volátil com marcador estável; (4) **ordenar** coleções sem ordem contratual; (5) **arredondar** valores numéricos à precisão do contrato.

| Fonte de variação | Técnica | Cuidado |
|---|---|---|
| Datas e horas | Relógio injetado e fixo; ou máscara por padrão | Fuso e formato; máscara por padrão esconde erro de cálculo de data |
| Identificadores gerados | Gerador sequencial injetado; ou marcadores numerados por ordem de aparição | Marcador único apaga a relação entre registros |
| Aleatoriedade | Semente fixa | A semente muda a sequência se o código mudar a ordem de consumo |
| Ordenação instável | Ordenar por chave canônica antes de serializar | Se a ordem for contrato, não normalize: teste-a |
| Caminhos e nomes de máquina | Substituir pelo prefixo relativo | Separadores e caixa por sistema operacional |
| Quebras de linha, espaços finais | Normalizar para um padrão | Não colapsar espaços se o espaço for significativo |
| Ponto flutuante | Arredondar | Decidir a precisão pelo contrato, não pela conveniência |
| Versões, nomes de host, contadores de execução | Mascarar | Evitar mascarar campos que fazem parte do contrato |
| Concorrência e ordem de chegada | Sincronizar determinísticamente ou ordenar | Ver [sistemas concorrentes e distribuídos](./18-testes-de-sistemas-concorrentes-e-distribuidos.md) |

Teste de sanidade da normalização: executar o cenário duas ou mais vezes, em ambientes diferentes, e confirmar saída idêntica; depois sabotar o campo mascarado e confirmar que o teste **ainda** passa de propósito (campo mascarado é ignorado), e sabotar um campo não mascarado e confirmar que falha. Assim se sabe exatamente o que está protegido.

### Revisão das diferenças como parte do fluxo

A revisão de diferença é o mecanismo de controle de qualidade da técnica. Para que não vire gesto automático:

1. **A diferença precisa ser legível.** Formato textual, uma informação por linha, ordem canônica. Se o diff exige decifrar, será aprovado sem leitura.
2. **A referência muda no mesmo commit que o código que a causou**, e o revisor lê código e diff de referência juntos, perguntando: "esta mudança de saída é exatamente a que o código novo deveria causar?".
3. **Tamanho do diff como sinal.** Diff de referência desproporcional ao código alterado indica regressão, escopo excessivo ou normalização frágil.
4. **Sem aprovação em lote por padrão.** O ferramental deve incentivar a aprovação por cenário. Aprovação total, quando existir, exige revisão extra.
5. **Classificação obrigatória:** cada diferença é (a) mudança intencional, (b) defeito novo, (c) ruído a normalizar. Só (a) vira aprovação; (b) vira correção; (c) vira ajuste da normalização, não aprovação.
6. **Aprovador com conhecimento do domínio**, não só quem escreveu o código; quando a saída é um documento de negócio, quem o usa deve olhar.
7. **CI nunca aprova.** A integração contínua só compara e falha; aprovação é ação de pessoa, em máquina de desenvolvimento, com commit revisável.
8. **Referências ausentes ou obsoletas** (referência sem teste correspondente) são reportadas e limpas, para que o conjunto não acumule lixo.

### Caracterização de legado: passo a passo

(A escavação de costuras e a quebra de dependências estão em outro tópico; aqui só o uso do oráculo aprovado.)

1. **Delimitar** a área que vai mudar. Não caracterizar o sistema inteiro: caracterizar o que será tocado e o que depende dele.
2. **Achar o ponto de observação** mais alto que ainda seja executável em teste (função, serviço, comando) e que exponha o resultado observável (valor retornado, texto gerado, registros persistidos, chamadas externas capturadas). Se o código só escreve em console, arquivo ou rede, capturar nesses pontos. Se for preciso abrir uma costura mínima, fazê-lo com a menor alteração possível e conhecida como segura, antes de caracterizar.
3. **Gerar entradas:** valores de fronteira, combinações por produto cartesiano, e entradas inválidas. Se só o histórico real revelar os casos, sanitize-o e rode a comparação em área controlada, com prazo: entrada, saída e referência derivadas dele continuam dado pessoal pseudonimizado e não vão para o repositório ([dados de produção fora de produção](../ciclo-de-vida-dos-dados/14-dados-de-producao-fora-de-producao.md)). Para o que será versionado, fabrique uma entrada sintética com a mesma forma do caso encontrado.
4. **Capturar saída** (incluindo exceções) e **normalizar** o não determinismo.
5. **Ler a referência.** Marcar o que parece defeito. Registrar, mas não corrigir ainda: o objetivo desta fase é preservar.
6. **Medir cobertura** durante a captura e acrescentar entradas até cobrir os ramos da área a ser alterada.
7. **Validar a rede** com sabotagem: alterar o código de propósito em alguns pontos e confirmar que os testes quebram.
8. **Alterar o código** (refatoração ou mudança) mantendo a referência verde. Qualquer diferença é investigada.
9. **Promover:** converter regras confirmadas em testes explícitos; descartar a captura quando já não for necessária.

Separar sempre **mudança estrutural** (referência não muda) de **mudança de comportamento** (referência muda, de forma intencional e revisada), em commits distintos. Ver [refatoração](../design-de-codigo/) e [integração e legado](../integracao-e-legado/).

### Comparação de comportamento entre duas versões

Aplicação: reescrita, migração de plataforma, troca de biblioteca, mudança de algoritmo "equivalente". Detalhes de estratégia de migração incremental estão em [integração e legado](../integracao-e-legado/).

| Modo | Como | Quando | Riscos |
|---|---|---|---|
| Golden master gravado | Grava saídas do sistema antigo sobre o corpus; compara a nova versão com a gravação | Sistema antigo não pode rodar junto, ou só em momento específico | Gravação datada: muda se o ambiente mudar; efeitos colaterais da gravação |
| Execução em paralelo offline | Roda antigo e novo sobre as mesmas entradas e compara no momento | Ambas as versões executáveis em ambiente de teste | Estado compartilhado, efeitos externos duplicados |
| Sombra (shadow) em produção | Cópia de tráfego real para a versão nova sem efeito para o usuário; comparar respostas | Tráfego real revela entradas que o corpus não previu | Efeitos colaterais, dados sensíveis, custo, escritas duplicadas (ver [testes em produção](./22-testes-em-producao.md)) |

Regras específicas:

- **Isolar efeitos colaterais** (escritas, envios, cobranças) em ambos os lados: a comparação não deve duplicar efeitos reais.
- **Definir equivalência** com antecedência: igualdade exata, igualdade após normalização ou equivalência semântica (por exemplo, ordem de itens irrelevante).
- **Mapear divergências a causas** e agrupá-las; milhares de diferenças costumam vir de poucas causas.
- **Divergência aceita é decisão explícita** (lista versionada com justificativa), nunca silêncio.
- **Cobertura do corpus** importa mais que volume: o corpus precisa cobrir ramos, formatos, bordas e casos raros vistos em produção.
- **Equivalência não é correção:** se o antigo está errado, o novo "idêntico" também estará. Decida, caso a caso, se o objetivo é preservar ou corrigir, e registre.
- Manter a comparação como rede de segurança até o corte e, se possível, depois dele durante um período de observação.

### Snapshot de interface e de estruturas

Para saídas de interface (árvores de elementos, marcação renderizada), a aprovação tem retorno maior em componentes estáveis e pequenos. Riscos: snapshots gigantes cobrindo a tela inteira; acoplamento a detalhes de estilo e estrutura; atualização por reflexo; testes sem nome informativo. Mitigações: snapshot por componente, projeção do que importa (texto, atributos de contrato), asserções explícitas para comportamento (clique, estado) e revisão obrigatória do diff.

## Referências

**Livros**

- Michael Feathers, *Working Effectively with Legacy Code*, cap. 13 (I Need to Make a Change, but I Don't Know What Tests to Write) e cap. 11 (I Need to Make a Change. What Methods Should I Test?) — (não aberto: citado por conhecimento consolidado; a página do capítulo na editora retornou 403) — embasa: definição de teste de caracterização, a receita de cinco passos (arnês, asserção que falha, deixar a falha revelar, ajustar, repetir) e o princípio de preservar comportamento. A receita foi confirmada por outra fonte aberta (https://blog.ploeh.dk/2025/11/03/empirical-characterization-testing/, abaixo).
- Gerard Meszaros, *xUnit Test Patterns: Refactoring Test Code* — (não aberto: citado por conhecimento consolidado; o site do livro estava inacessível) — embasa apenas o princípio geral de que testes que dependem de detalhes irrelevantes da saída são frágeis. Nenhuma regra deste tópico depende exclusivamente dele.

**Artigos/papers**

- InfoQ, "Approval Testing with TextTest" (entrevista com Emily Bache) — https://www.infoq.com/news/2017/02/approval-testing-texttest — embasa: definição de teste de aprovação (comparar com versão aprovada anterior), uso em legado, benefício de formatos reconhecidos por especialistas, mudança de papel do projetista, necessidade de filtrar datas, identificadores e aleatoriedade.

**Blogs**

- Mark Seemann, "Empirical characterization testing" — https://blog.ploeh.dk/2025/11/03/empirical-characterization-testing/ — embasa: receita de Feathers, risco de fixar comportamento indesejado, risco de asserção tautológica e a verificação por sabotagem.
- Martin Fowler, "SelfTestingCode" — https://martinfowler.com/bliki/SelfTestingCode.html — embasa: testes como detector de defeitos e base de confiança para mudar código, e a prática de escrever primeiro um teste que expõe o defeito antes de corrigi-lo.

**Sites/guias de referência**

- ApprovalTests (página inicial) — https://approvaltests.com/ — embasa: ideia de capturar o resultado inteiro de um objeto complexo em vez de uma asserção por campo, e o ciclo criar cenário, aprovar, mudar o requisito, reaprovar.
- Documentação de testes de snapshot de um framework de testes de JavaScript — https://jestjs.io/docs/snapshot-testing — embasa: tratar snapshots como código e revisá-los, não regenerar por reflexo, manter snapshots pequenos, nomes descritivos, valores gerados (datas, identificadores) controlados por mocks ou substituição e o risco de gravar comportamento defeituoso ao atualizar.
