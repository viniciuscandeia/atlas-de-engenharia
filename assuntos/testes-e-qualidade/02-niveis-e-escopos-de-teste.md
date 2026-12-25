---
assunto: testes-e-qualidade
topico: niveis-e-escopos-de-teste
resumo: "Taxonomia de testes por escopo (unidade a aceitação) e por tamanho (recursos usados), com definição de unidade, testes solitários e sociáveis e fronteira de teste."
quando_ler: "ao decidir o que um teste novo deve exercitar, onde traçar a fronteira dele, ou ao classificar e organizar uma suíte existente"
relacionados: [testes-e-qualidade/01-fundamentos-de-testes-e-qualidade, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/07-dubles-de-teste, testes-e-qualidade/09-testes-de-integracao, testes-e-qualidade/10-testes-de-contrato, testes-e-qualidade/11-testes-ponta-a-ponta-e-de-aceitacao, testes-e-qualidade/14-isolamento-hermeticidade-e-dependencias-externas, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/20-suite-de-testes-em-escala]
---
# Níveis e escopos de teste

## Conceitos

**Dois eixos independentes.** Todo teste tem um **escopo** (qual código ele verifica) e um **tamanho** (quais recursos ele consome: processos, threads, rede, disco, relógio, máquinas). Os nomes tradicionais (unidade, integração, sistema) descrevem escopo, e de forma imprecisa. Tamanho descreve custo, velocidade e determinismo, e é objetivo: dá para verificar mecanicamente. Escopo e tamanho se correlacionam (teste estreito costuma ser pequeno), mas não coincidem: um teste amplo de um ponto de entrada de serviço pode ser pequeno se todas as dependências fora do processo forem substituídas; um teste estreito de um componente de interface pode ser médio se exigir um navegador real.

**Executar não é verificar.** Escopo é o que o teste *valida* (o que as asserções cobrem), não tudo o que *executa*. Um teste de uma classe executa as dependências reais que ela chama, e continua sendo um teste do escopo da classe.

**Taxonomia por escopo** (do mais estreito ao mais amplo):

| Nível | Escopo | Dependências externas ao processo | Pergunta que responde |
|---|---|---|---|
| Unidade | Uma unidade de comportamento (ver abaixo) | Nenhuma | A lógica desta unidade está correta? |
| Integração estreita | Só o código que fala com um recurso externo (adaptador, repositório, cliente) | Recurso real (integração) ou dublê (integração estreita com dublê) | Este módulo consegue conversar com o recurso externo? |
| Componente | Um serviço ou módulo implantável inteiro, acionado por suas interfaces | Substituídas por dublês | O serviço, como caixa-preta, se comporta corretamente, inclusive nos caminhos infelizes? |
| Contrato | A fronteira de um provedor, contra as expectativas de cada consumidor | Nenhuma no lado do provedor | O provedor ainda cumpre o que os consumidores esperam? |
| Integração ampla / sistema / ponta a ponta | O sistema inteiro por suas interfaces públicas | Pouca ou nenhuma | Os serviços, a configuração e a infraestrutura funcionam juntos e entregam o fluxo de negócio? |
| Aceitação | O sistema (ou parte) contra critérios de negócio acordados | Depende do nível em que for automatizado | O comportamento atende ao que o negócio pediu? |

Aceitação é um **propósito** (critério de quem demanda), não um escopo técnico: pode ser automatizado em qualquer nível, e na prática costuma ser expresso no nível de componente ou de sistema. Detalhes em [11-testes-ponta-a-ponta-e-de-aceitacao](./11-testes-ponta-a-ponta-e-de-aceitacao.md).

**O que é uma unidade.** O termo é deliberadamente frouxo e é decisão situacional da equipe. Candidatos:

1. **Classe ou função isolada**: a escolha mais comum, no estilo orientado a objetos ou funcional.
2. **Grupo de classes intimamente relacionadas** que juntas expressam uma regra: o que muitos praticantes experientes adotam.
3. **Unidade de comportamento**: o que um consumidor da unidade observa (uma regra de negócio, um caso de uso), independente de quantas classes participam. É a definição da escola clássica, e a mais estável diante de refatorações.

A definição escolhida determina o resto da suíte: com "classe", quase toda classe ganha seu arquivo de teste e as colaborações precisam ser substituídas; com "comportamento", os testes se acoplam à interface pública do comportamento e sobrevivem a trocas de estrutura interna. O que todas as definições compartilham: o teste é automatizado, foca uma parte pequena do sistema e é muito mais rápido que os demais.

**Solitário e sociável.**

- **Solitário**: colaboradores da unidade são substituídos por dublês; a falha de um colaborador não derruba o teste de outra unidade. Verifica tipicamente **interações** (quem foi chamado, com quê).
- **Sociável**: colaboradores reais; verifica **estado** observável, tratando a unidade como caixa-preta.

Os termos descrevem um espectro, e o mesmo código pode ter testes dos dois tipos. A discussão sobre "isolamento" é a raiz da divergência entre as escolas: na escola de mocks (londrina), isolar é separar a unidade de *todas* as colaborações; na clássica, isolar é garantir que *testes* não interfiram entre si (por exemplo, não compartilham estado mutável e podem rodar em paralelo), e os colaboradores podem ser reais. Daí a consequência semântica: para a escola de mocks, qualquer teste com colaborador real já seria "de integração"; para a clássica, é um teste de unidade sociável. Evite disputar rótulo; registre o escopo e o tamanho.

**Fronteira do teste.** É a linha que separa o que é real do que é substituído. Define-se por três perguntas: (a) o que está sob verificação; (b) o que é real porque pertence ao escopo ou é barato e determinístico; (c) o que é substituído por ser lento, não determinístico, externo à equipe ou difícil de levar a estados de erro. Heurística de substituição: substitua o que cruza o processo (rede, disco, relógio, aleatoriedade, serviço de terceiros) e mantenha real o que é código próprio, em memória e determinístico. Dublês em detalhe: [07-dubles-de-teste](./07-dubles-de-teste.md).

**Tamanho por recursos** (classificação mecânica):

| Tamanho | Roda em | Permitido | Proibido |
|---|---|---|---|
| Pequeno | Um processo, idealmente uma thread | Código em processo; sistema de arquivos apenas em implementação hermética em memória | Dormir/esperar tempo real, E/S de rede ou disco, chamadas bloqueantes, programas de terceiros (banco, broker) |
| Médio | Uma máquina, vários processos e threads | Chamadas bloqueantes, rede para a própria máquina (loopback), recursos locais reais | Rede para outras máquinas |
| Grande | Qualquer número de máquinas | Sistemas e clusters remotos | Nada: é o menos controlado |

Restrições de tamanho existem para manter velocidade e determinismo, qualquer que seja o escopo. As restrições do teste pequeno funcionam como uma caixa de areia: fica difícil torná-lo lento ou intermitente por acidente. Nomes como "integração" não dizem nada sobre isso: um "teste de integração" pode ser pequeno (banco em memória hermético) ou grande (ambiente compartilhado).

**Variantes de teste de componente.**

- **Em processo**: o serviço roda no mesmo processo do teste, com armazenamentos em memória e dublês, sem rede. Rápido e simples de construir; exige modo de inicialização para teste (em geral via injeção de dependências) e não verifica configuração de rede nem o artefato real. Tende a ser pequeno.
- **Fora de processo**: o artefato implantável real roda como processo separado, recebe chamadas de rede reais, e as dependências externas são substituídas por servidores simulados controlados por um arcabouço de teste. Exercita inicialização, empacotamento e rede reais, sem código específico de teste no artefato; é mais lento e complexo. Tende a ser médio.

**Que defeito cada nível encontra, e qual não encontra.**

| Nível | Encontra | Não encontra |
|---|---|---|
| Unidade (sociável) | Erros de lógica de domínio, regras de cálculo, bordas | Erros de fiação, de mapeamento com o mundo real, de configuração |
| Unidade (solitária) | Mapeamento incorreto de requisição/resposta, tratamento de erros forçados, coordenação entre colaboradores | Que os colaboradores reais cumprem o contrato assumido pelo dublê |
| Integração (com recurso real) | Problemas de protocolo, esquema e mapeamento de persistência, ausência de tratamento de timeout e erro de rede | Comportamento de negócio do serviço; falhas atribuíveis ao recurso externo se confundem com falhas do código |
| Componente | Comportamento do serviço como um todo, contrato visto pelo consumidor, caminhos infelizes (dependência lenta, offline, resposta malformada) | Que o serviço funciona com as dependências reais; configuração de ambiente |
| Contrato | Campo removido ou renomeado, mudança de tipo ou de formato, código de status diferente do esperado | Comportamento profundo do provedor; latência e vazão, que são de [carga](./21-testes-de-carga.md) |
| Ponta a ponta | Lacunas entre serviços, incompatibilidade de mensagens, configuração de infraestrutura (firewall, proxy, balanceador), fluxos quebrados após refatoração arquitetural | Bordas de lógica (custo proibitivo de combinar); diagnóstico preciso da causa |

**Troca fundamental.** Subir de nível ganha **fidelidade** (confiança de que o conjunto real funciona) e perde **velocidade**, **estabilidade** e **precisão de diagnóstico** (a falha aponta para uma região maior). Descer ganha o inverso e perde a verificação das junções. Nenhum nível substitui outro. A proporção entre níveis é tratada em [03-estrategia-de-testes-piramide-e-trofeu](./03-estrategia-de-testes-piramide-e-trofeu.md).

**Rótulos legados.** "Teste de integração" historicamente misturou duas coisas: verificar que módulos desenvolvidos separadamente se conectam, e verificar que o sistema de módulos se comporta como esperado. Por isso é preferível qualificar: **integração estreita** (só o código que fala com o recurso externo; com dublê do outro lado ou com o recurso real) e **integração ampla** (o mesmo que sistema ou ponta a ponta). Aprofundamento em [09-testes-de-integracao](./09-testes-de-integracao.md) e [10-testes-de-contrato](./10-testes-de-contrato.md).

## Regras

1. **DEVE** classificar cada teste por escopo **e** por tamanho, e registrar os dois (por exemplo, metadado ou convenção de diretório). Porque: só o tamanho é verificável mecanicamente e prevê velocidade e determinismo; só o escopo diz o que o teste prova.
2. **DEVE** definir explicitamente, por projeto, o que é "unidade" (classe, grupo coeso ou unidade de comportamento) antes de escrever a suíte. Porque: a definição determina onde passam as fronteiras, quantos dublês existem e quanto os testes quebram em refatorações.
3. **DEVE** restringir o teste pequeno a um processo, sem espera em tempo real, sem rede e sem disco real, e **DEVE** impor isso por ferramenta (falha ou aviso automático ao violar), não por disciplina. Porque: sem imposição, um teste lento ou intermitente entra sem ninguém notar.
4. **DEVE** tornar cada teste determinístico dentro do seu tamanho: relógio, aleatoriedade e ordem de execução controlados. Porque: determinismo é o que torna o resultado utilizável como sinal ([19-testes-flaky](./19-testes-flaky.md)).
5. **DEVE** desenhar a fronteira de cada teste de componente por escrito: o que é real (código do serviço, armazenamento em memória ou real do próprio serviço) e o que é substituído (tudo que cruza o processo e pertence a outra equipe). Porque: fronteira ambígua gera dublês em excesso ou ambientes compartilhados frágeis.
6. **DEVE** garantir que os dublês de dependências externas sejam validados contra a realidade (teste de contrato, ou teste de integração com o recurso real). Porque: dublê não verificado codifica uma suposição, e o teste passa mesmo quando a suposição está errada ([10-testes-de-contrato](./10-testes-de-contrato.md)).
7. **DEVERIA** preferir testes sociáveis, verificando estado observável, para lógica de domínio. Porque: acoplam-se ao comportamento e não à estrutura interna, e sobrevivem a refatorações.
8. **DEVERIA** reservar testes solitários, verificando interações, para código de coordenação e fiação (montar requisições, mapear respostas, forçar condições de erro). Porque: nesse código a interação *é* o comportamento.
9. **DEVERIA** preferir dependências reais a dublês quando o recurso for rápido, determinístico e interno ao processo. Porque: dublê é custo de manutenção e fonte de divergência; só se paga quando remove lentidão ou não determinismo.
10. **DEVERIA** escolher o menor nível capaz de detectar o defeito visado. Porque: cada subida de nível custa velocidade, estabilidade e precisão de diagnóstico.
11. **DEVERIA** manter pequenos o teste de integração com recurso real e o teste de ponta a ponta, concentrando-os em caminhos de sucesso, erros básicos e jornadas críticas. Porque: são os mais lentos, os mais intermitentes e os mais caros de manter.
12. **DEVERIA** usar dados de teste independentes de estado preexistente em testes médios e grandes. Porque: dependência de dados residuais produz falhas que não reproduzem ([13-dados-de-teste](./13-dados-de-teste.md)).
13. **EVITAR** debater o rótulo ("isto é unidade ou integração?"). Porque: o rótulo é ambíguo entre autores; escopo, tamanho e fronteira são precisos.
14. **EVITAR** um dublê por colaborador por padrão (uma classe de teste por classe de produção com tudo simulado). Porque: o teste passa a espelhar a implementação, quebra a cada refatoração e não prova que as peças funcionam juntas.
15. **EVITAR** que um teste de nível alto repita as bordas de lógica já cobertas em nível baixo. Porque: a combinatória cresce em custo e o ganho de confiança é marginal.
16. **EVITAR** tratar a inicialização exclusiva de teste do componente em processo como garantia sobre o artefato real. Porque: ela não verifica empacotamento, configuração de rede nem inicialização de produção.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O defeito visado é lógica de domínio (regras, cálculos, bordas) | Teste de unidade sociável, estado como asserção | Suba de nível apenas se a lógica depender de recurso externo |
| O código é de coordenação (mapeia, encaminha, trata erro de colaborador) | Teste solitário, interações como asserção | Se o colaborador for em processo e determinístico, deixe-o real |
| O colaborador é lento, remoto, não determinístico ou de terceiros | Substitua por dublê na fronteira | Mantenha real |
| O colaborador é um armazenamento ou sistema de arquivos | Use implementação em memória hermética se a semântica for equivalente nos pontos testados; confirme a equivalência em teste de integração real | Se a semântica relevante só existe no recurso real (transação, índice, concorrência), teste contra o recurso real |
| Quer verificar que o adaptador fala corretamente com um recurso real | Integração estreita com o recurso real, poucos casos | Se não houver ambiente estável, integração estreita com dublê somada a teste de contrato |
| Quer verificar o serviço como caixa-preta, inclusive falhas de dependências | Teste de componente com dependências substituídas | Se há poucos colaboradores e o custo é baixo, o ponta a ponta pode bastar |
| Componente: precisa verificar rede, empacotamento e inicialização | Componente fora de processo | Componente em processo (mais rápido) |
| Duas equipes evoluem provedor e consumidor independentemente | Teste de contrato (consumidor define, provedor executa) | Se mesma equipe e mesmo ciclo de entrega, integração estreita costuma bastar |
| Quer confiança de que a configuração, a rede e a combinação de serviços funcionam | Poucos testes ponta a ponta de jornadas críticas | Prefira monitoramento e testes em produção quando o ambiente de teste não representa produção ([22-testes-em-producao](./22-testes-em-producao.md)) |
| Teste exige rede para outra máquina | Classificar como grande, isolar da etapa rápida | Se possível, reduza o escopo até caber em médio ou pequeno |
| A suíte da etapa de feedback rápido ultrapassa o orçamento de tempo | Mova testes grandes e médios para etapas posteriores do pipeline | Reduza o escopo ou o tamanho dos que ficaram |

> Nota (posição minoritária): a escola de mocks (londrina) defende que unidade é uma classe e que todos os colaboradores devem ser substituídos, com testes que dirigem o projeto de fora para dentro e localizam a falha exatamente na classe culpada. A posição dominante na bibliografia consultada é a clássica: unidade de comportamento, colaboradores reais salvo os que cruzam o processo, porque a falha localizada na classe é pouco valiosa quando o custo é fragilidade a refatorações.

> Nota (terminologia): alguns autores reservam "teste de integração" para qualquer teste com colaborador real, e "unidade" apenas para o isolamento total; outros usam "integração" apenas para recurso externo. Esta base usa: unidade (solitária ou sociável), integração estreita, componente, contrato, ponta a ponta/sistema.

> Nota (limites numéricos): orçamentos de tempo variam muito entre autores (da casa de centenas de milissegundos a alguns segundos para o ciclo de edição; até cerca de dez minutos para o conjunto que antecede o compartilhamento do código). Não há valor universal; o critério é a frequência com que o desenvolvedor aceita rodar o conjunto.

## Checklist

**Ao planejar**

- [ ] A definição de "unidade" do projeto está escrita (classe, grupo coeso ou comportamento).
- [ ] Os tamanhos (pequeno, médio, grande) estão definidos por recursos permitidos e proibidos, e a ferramenta os impõe.
- [ ] Cada tamanho está associado a uma etapa do pipeline e a um orçamento de tempo.
- [ ] Para cada serviço, a fronteira do teste de componente está desenhada: reais e substituídos.
- [ ] A variante do componente (em processo ou fora de processo) foi escolhida e justificada.
- [ ] Cada dublê de dependência externa tem teste de contrato ou de integração que o valida.
- [ ] Para cada defeito de risco listado, existe um nível apontado como o menor que o detecta.
- [ ] Os defeitos que nenhum nível previsto detecta estão identificados, com outro mecanismo (monitoramento, revisão, teste exploratório).

**Ao revisar**

- [ ] O teste declara escopo e tamanho e respeita as restrições do tamanho.
- [ ] As asserções verificam o comportamento observável da unidade, não a sequência interna de chamadas (exceto em código de coordenação).
- [ ] Os dublês substituem apenas o que cruza o processo ou é não determinístico.
- [ ] Não há espera em tempo real, dependência de ordem de execução ou de dados residuais.
- [ ] A lógica já coberta em nível inferior não foi reproduzida em nível superior.
- [ ] Teste de componente não importa classes internas do serviço além do ponto de entrada e do ponto de montagem de teste.
- [ ] O teste falha por um motivo único e diagnosticável.
- [ ] O tempo total do conjunto de cada tamanho está dentro do orçamento.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Teste "de unidade" que abre conexão, lê disco ou dorme | Reclassificar como médio ou reduzir escopo; substituir o recurso por dublê hermético |
| Um arquivo de teste por classe, com todos os colaboradores simulados | Redefinir unidade como comportamento; testar via interface pública com colaboradores reais |
| Testes quebram a cada refatoração sem mudança de comportamento | Trocar asserções de interação por asserções de estado; reduzir dublês |
| Dublês divergem do serviço real e o defeito só aparece em produção | Adicionar teste de contrato ou de integração real que valide o dublê |
| Falha de teste exige investigar vários serviços para achar a causa | Descer o nível; cobrir a lógica em testes estreitos e deixar o amplo só para a junção |
| Suíte dominada por testes ponta a ponta lentos e intermitentes ("cone de sorvete") | Migrar verificações para componente e unidade; manter só jornadas críticas |
| Muitos testes de unidade e ponta a ponta, quase nenhum de integração/componente ("ampulheta") | Reduzir acoplamento que impede isolar dependências; criar testes de componente e de integração estreita |
| Teste de componente em processo passa, mas o artefato implantado falha ao iniciar | Complementar com um teste fora de processo mínimo sobre o artefato real |
| Rótulo "integração" usado para tudo que é lento | Reclassificar por tamanho e escopo; renomear |
| Mesma regra de negócio verificada em unidade, componente e ponta a ponta | Manter no nível mais baixo que a detecta; nos demais, testar só a junção |
| Teste grande exigido para toda mudança pequena | Mover para etapa posterior do pipeline; garantir cobertura estreita rápida |
| Sistema de arquivos ou banco em memória usado como substituto sem verificar equivalência | Confirmar a semântica relevante em teste contra o recurso real |

## Exemplo agnóstico

Domínio: cálculo do preço de um pedido, com consulta de cotação em serviço externo e gravação em armazenamento.

```
# --- Unidade sociável (pequeno, escopo estreito) ---
# Unidade = comportamento "preço do pedido". Participam Pedido, Item, RegraDesconto (reais).
teste "desconto de 10% acima de 1000":
    pedido = Pedido(itens=[Item(preco=600), Item(preco=600)], cliente=Cliente(nivel="ouro"))
    assert pedido.precoFinal() == 1080          # asserção de estado

# --- Unidade solitária (pequeno, escopo estreito) ---
# Código de coordenação: ClienteCotacao monta a requisição e mapeia a resposta.
teste "mapeia resposta de cotação":
    transporte = DubleTransporte(responde={"valor": "5.20", "moeda": "BRL"})
    cotacao = ClienteCotacao(transporte).obter("USD", "BRL")
    assert cotacao == Cotacao(5.20, "BRL")
    assert transporte.ultimaRequisicao.caminho == "/cotacao?de=USD&para=BRL"   # interação é o comportamento

# --- Integração estreita (médio, escopo estreito) ---
# Só o adaptador de persistência, contra armazenamento real em loopback.
teste "grava e relê pedido":
    repo = RepositorioPedidos(armazenamentoReal(local))
    repo.salvar(pedido)
    assert repo.buscar(pedido.id) == pedido

# --- Componente em processo (pequeno, escopo amplo) ---
# Fronteira: serviço real, armazenamento em memória hermético, cotação substituída.
teste "POST /pedidos com cotação indisponível retorna 503":
    servico = montarServicoParaTeste(armazenamento=emMemoria(), cotacao=DubleCotacao(falha="timeout"))
    resp = servico.chamar("POST", "/pedidos", corpo=pedidoValido)
    assert resp.status == 503 and resp.corpo.codigo == "COTACAO_INDISPONIVEL"

# --- Contrato (executado no build do provedor) ---
# Consumidor declara: GET /cotacao retorna {valor: decimal-string, moeda: string}.
teste "provedor cumpre expectativa do consumidor Pedidos":
    provedor = subirProvedorReal(dadosFixos)
    assert verificar(expectativa="pedidos.cotacao.v1", contra=provedor)

# --- Ponta a ponta (grande, escopo amplo): poucos, jornadas críticas ---
teste "cliente cria pedido e vê confirmação":
    ambiente = ambienteIsolado(todosOsServicos)
    id = ambiente.api.criarPedido(dadosNovos())      # dados próprios, sem depender de estado prévio
    assert ambiente.tela.confirmacaoDe(id).visivel
```

Classificação resultante: os dois primeiros são pequenos e rodam a cada salvamento; o componente em processo também é pequeno, apesar do escopo amplo; a integração estreita e o contrato são médios; o ponta a ponta é grande e roda em etapa posterior do pipeline.

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 11 "Testing Overview" — https://abseil.io/resources/swe-book/html/ch11.html — embasa: tamanho (pequeno, médio, grande) versus escopo (estreito, médio, amplo), restrições de recursos por tamanho, determinismo e custo de testes intermitentes, execução versus verificação.
- Vladimir Khorikov, *Unit Testing: Principles, Practices, and Patterns*, cap. 2 "What is a unit test?" — https://livebook.manning.com/book/unit-testing/chapter-2 (abri o excerto do capítulo; corpo da comparação entre escolas vazio nesse excerto) e resumo detalhado em https://notesbylex.com/unit-tests — embasa: definição de teste de unidade (automatizado, pequeno, rápido, isolado), divergência entre escola clássica e londrina sobre o que é isolamento, unidade de comportamento. (Detalhes além do resumo: não aberto, citado por conhecimento consolidado, cap. 2; a regra confirma-se nas demais fontes abertas.)

**Artigos/papers**

- Toby Clemson, "Testing Strategies in a Microservice Architecture" (2014), seções de testes de unidade, integração, componente, contrato e ponta a ponta — https://martinfowler.com/articles/microservice-testing/fallback.html — embasa: níveis, o que cada um encontra, fronteira e variantes em processo e fora de processo do teste de componente, solitário versus sociável aplicados ao tipo de código.

**Blogs**

- Martin Fowler, "UnitTest" — https://martinfowler.com/bliki/UnitTest.html — embasa: unidade como decisão situacional, testes solitários e sociáveis, posição clássica versus mockista, dublês para dependências incômodas, importância da velocidade e orçamentos de tempo divergentes.
- Martin Fowler, "IntegrationTest" — https://martinfowler.com/bliki/IntegrationTest.html — embasa: integração estreita versus ampla, ambiguidade histórica do termo, preferência por "sistema" ou "ponta a ponta" para a integração ampla.

**Sites/guias de referência**

- martinfowler.com/bliki (índice de verbetes, abri os dois verbetes acima) — https://martinfowler.com/bliki/UnitTest.html — embasa: vocabulário compartilhado de níveis de teste.
