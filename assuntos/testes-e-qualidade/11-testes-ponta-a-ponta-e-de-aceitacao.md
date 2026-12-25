---
assunto: testes-e-qualidade
topico: testes-ponta-a-ponta-e-de-aceitacao
resumo: "Como escolher poucas jornadas críticas, estruturar a suíte em camadas (casos, linguagem de domínio, drivers), sincronizar por condição e coletar evidências para diagnosticar falhas sem reexecução."
quando_ler: "ao decidir quais fluxos terão teste ponta a ponta, ao montar ou refatorar uma suíte de aceitação, ou quando a suíte de interface quebra a cada mudança de tela"
relacionados: [testes-e-qualidade/02-niveis-e-escopos-de-teste, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/09-testes-de-integracao, testes-e-qualidade/10-testes-de-contrato, testes-e-qualidade/12-testes-de-aprovacao-snapshot-e-caracterizacao, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/22-testes-em-producao, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes]
---
# Testes ponta a ponta e de aceitação automatizados

## Conceitos

**Teste ponta a ponta (de pilha ampla)**: exercita a maior parte do sistema pelas suas interfaces externas (interface gráfica, API pública, fila de entrada), com o mínimo de dublês internos. É diferente do teste de componente, que cobre uma parte bem delimitada; a fronteira é questão de grau. Dá a maior confiança de que as peças funcionam juntas e é o teste mais caro e mais lento de manter. Ver [níveis e escopos](./02-niveis-e-escopos-de-teste.md) e [estratégia de portfólio](./03-estrategia-de-testes-piramide-e-trofeu.md).

**Teste de aceitação automatizado**: especificação executável do comportamento do sistema, escrita na perspectiva do usuário ou do negócio (o quê, não o como). Pode viver em qualquer nível; quanto mais baixo o nível em que funciona, melhor. Ponta a ponta é uma forma de executá-lo, não sinônimo. A redação dos critérios de aceite e o BDD pertencem a [planejamento-e-requisitos](../planejamento-e-requisitos/); aqui entra só a automação.

**Teste de interface de usuário**: verifica que entrada dispara a ação certa, dado aparece certo e estado muda como esperado. Não precisa ser ponta a ponta: o código de interface pode ser testado com o back-end substituído. Uma API pública também é uma interface e se cobre com [testes de integração](./09-testes-de-integracao.md).

**Teste subcutâneo**: roda logo abaixo da interface gráfica, pela camada de serviço ou API. Cobre quase a pilha inteira com bem menos fragilidade que o teste pela tela.

**Teste de fumaça (smoke)**: conjunto mínimo e rápido executado após cada implantação, para confirmar que o sistema está no ar e suas dependências estão acessíveis nos locais configurados. Não verifica regra de negócio. Em produção, ver [testes em produção](./22-testes-em-producao.md).

**Regressão visual**: compara captura de tela com uma referência aprovada e sinaliza diferenças de layout. Detecta o que asserção de texto não vê, mas é sensível a ambiente (fontes, renderização, dados dinâmicos) e exige referência aprovada por humano. Usabilidade e qualidade visual subjetiva continuam sendo domínio de [testes exploratórios](./23-testes-exploratorios-e-qualidade-manual.md).

**Modelo de quatro camadas para aceitação** (Farley):

| Camada | Responsabilidade | Muda quando |
|---|---|---|
| Casos de teste | Descrevem o comportamento em termos do domínio, sem detalhe técnico | A regra de negócio muda |
| Linguagem de domínio do teste (DSL) | Vocabulário compartilhado pelos casos ("fazer pedido", "pagar") | O vocabulário do domínio muda |
| Drivers de protocolo | Traduzem a DSL para o canal real (navegador, HTTP, fila) | A interface ou o protocolo muda |
| Sistema sob teste | O sistema real, implantado como em produção | — |

Complexidade essencial (regras de negócio) fica nos casos e na DSL; complexidade acidental (marcação, rede, protocolo) fica nos drivers. Por isso uma mudança de interface exige alterar um driver, não dezenas de casos.

**Objeto de página (ou de painel)**: encapsula uma página ou fragmento significativo da interface numa API orientada ao usuário, escondendo seletores e mecânica de espera. Modela as partes que fazem sentido para o usuário, não a hierarquia interna da marcação. É a forma mais comum de driver para interface gráfica.

## Regras

1. **DEVE** manter poucos testes ponta a ponta, restritos a jornadas críticas de alto valor (ex.: buscar, adicionar ao carrinho, pagar; ou o caminho que gera receita ou risco legal). Porque: custo de manutenção, tempo de execução e instabilidade crescem com a quantidade, e a confiança da equipe cai com falsos positivos.
2. **DEVE** testar nos níveis inferiores as variações, validações, casos de borda e mensagens de erro, e deixar ao teste amplo só o que os níveis baixos não conseguem verificar (fiação, configuração, roteamento, integração real). Porque: o mesmo comportamento verificado abaixo é mais rápido, mais determinístico e aponta a causa.
3. **DEVE** descer um teste de nível quando ele falha em cima e nenhum teste de baixo falha: escreva o teste de baixo que prende o erro. Porque: falha só no teste amplo indica lacuna na base.
4. **DEVERIA** apagar teste amplo que não adiciona nada além da cobertura inferior. Porque: manter por custo afundado só gera manutenção.
5. **DEVE** escrever o caso de aceitação em linguagem de domínio e isolar toda a mecânica de interface em drivers (estrutura em camadas). Porque: o caso deve sobreviver a trocas de tela, de protocolo e até de tecnologia de interface.
6. **DEVE** fazer o driver ou objeto de página expor operações orientadas ao usuário (preencher campo com texto, marcar opção com booleano, "confirmar pedido") e nunca expor elementos de interface. Porque: se trocar o controle concreto não muda a interface do objeto, o desenho está certo.
7. **DEVE** concentrar seletores e passos de navegação em um único lugar por elemento de interface. Porque: muda a tela, muda um arquivo.
8. **DEVERIA** manter asserções fora dos objetos de página e nos testes (ou em biblioteca de asserções compartilhada); verificações de invariante ("a página esperada está carregada") são aceitáveis no objeto. Porque: separa acesso a dados de julgamento e deixa o objeto reutilizável. (Posição minoritária no fim de Decisões.)
9. **DEVE** localizar elementos por atributos que o usuário percebe (papel, rótulo, texto visível) ou por atributo de teste dedicado e estável, e nunca por posição, índice, classe de estilo ou caminho estrutural da marcação. Porque: seletores estruturais quebram com qualquer refatoração visual sem mudar comportamento.
10. **DEVE** sincronizar por condição observável (elemento visível e habilitado, resposta recebida, estado alcançado) com repetição e limite de tempo. **EVITAR** pausas de duração fixa. Porque: pausa fixa é lenta quando sobra e instável quando falta.
11. **DEVE** esconder a assincronia dentro do driver, de modo que o caso leia de forma síncrona ("quando faço o pedido, então vejo confirmação"). Porque: o caso não deve conhecer mecanismos de espera.
12. **DEVE** usar asserções com espera embutida (repetem até passar ou estourar o limite) em vez de ler o estado uma vez e comparar. Porque: leitura única corre contra a renderização.
13. **DEVE** isolar cada teste: dados próprios, sessão própria, sem depender de ordem nem de resíduo de outro teste. Ver [dados de teste](./13-dados-de-teste.md) e [isolamento](./14-isolamento-hermeticidade-e-dependencias-externas.md). Porque: isolamento permite paralelizar e torna falhas reprodutíveis.
14. **DEVE** preparar o estado inicial por API, carga direta ou fixture, e usar a interface gráfica só para o que o teste verifica (ex.: obter sessão autenticada uma vez e reaproveitá-la). Porque: percorrer a tela para montar pré-condição multiplica o tempo e as chances de falha.
15. **DEVE** substituir por dublês as dependências de terceiros fora do seu controle e validar esses dublês com [testes de contrato](./10-testes-de-contrato.md). Porque: o teste não pode quebrar por indisponibilidade alheia, e o dublê só vale se espelha o real.
16. **DEVE** executar o teste contra o artefato que será implantado (mesma imagem, mesma configuração) em ambiente com dados estáveis. Porque: aceitação contra um sistema montado diferente não prova nada sobre produção.
17. **DEVE** coletar evidências automaticamente em toda falha: rastro de execução com linha do tempo de ações, capturas de tela, registros do navegador e do servidor, requisições de rede, identificador de correlação, versão do sistema e dados usados. Porque: a falha deve ser diagnosticável sem reexecução; reproduzir teste amplo é caro e às vezes impossível.
18. **DEVERIA** gravar rastro em toda execução e reter só o das que falharam, com capturas e vídeo como complemento. Se o custo de gravar sempre for proibitivo, gravar só na repetição e aceitar, por escrito, que a falha intermitente fica sem rastro, compensando com registros do servidor e identificador de correlação. Porque: a falha que some na repetição é a que mais precisa do rastro da execução original.
19. **DEVE** definir dono explícito para a suíte ponta a ponta, que cruza serviços e não pertence naturalmente a nenhum time. Porque: sem dono, falha vira ruído ignorado.
20. **DEVE** tratar teste instável como defeito urgente: corrija a causa ([testes flaky](./19-testes-flaky.md)) ou remova da suíte bloqueante. **EVITAR** repetição automática cega como solução. Porque: confiança na suíte é o ativo real.
21. **DEVERIA** executar um conjunto de fumaça após cada implantação em qualquer ambiente, antes de rodar a aceitação completa. Porque: falha de configuração aparece em segundos, não depois de dezenas de minutos de testes lentos.
22. **DEVERIA** usar regressão visual apenas em telas estáveis e de alto valor, com ambiente de renderização fixo, regiões dinâmicas mascaradas e aprovação humana da nova referência. Porque: caso contrário gera falso positivo contínuo.
23. **DEVERIA** executar o teste em ambiente sem tela física (modo sem cabeça) na integração contínua. Porque: dispensa infraestrutura gráfica e reduz variação.
24. **DEVE** manter a lógica de negócio fora da interface (padrões que movem lógica para fora dos elementos visuais). Porque: reduz a necessidade de testar pela tela e, portanto, de objetos de página.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A jornada é crítica (receita, risco legal, porta de entrada do usuário) e depende da integração real de várias partes | Um teste ponta a ponta amplo e raso (caminho feliz) | Cubra em integração ou componente |
| O comportamento é regra, validação, borda ou permutação | Teste unitário ou de componente | — |
| O sistema expõe API e a interface gráfica só a consome | Teste subcutâneo ou pela API como aceitação; poucos testes pela tela | Teste pela tela, atrás de objetos de página |
| O mesmo critério de aceite deve valer em vários canais (tela, API, domínio) | Caso único + DSL + um driver por canal | Um caso por canal só se os comportamentos forem de fato distintos |
| Teste amplo falhou e nenhum teste baixo falhou | Escrever teste no nível baixo que isola a causa | Se o teste amplo for redundante, apagar |
| Interface muda com frequência | Objetos de página/drivers + atributos de teste estáveis | Seletores diretos nos casos só em protótipo descartável |
| Elemento assíncrono (carregamento, notificação) | Espera por condição com limite | Pausa fixa: não |
| Serviço de terceiro no caminho | Dublê validado por contrato | Ambiente do terceiro só em verificação separada e não bloqueante |
| Não dá para subir todos os serviços localmente | Ambiente compartilhado de teste com dados controlados e dono definido | Dublês para o que estiver fora do escopo da jornada |
| Falha de teste amplo sem evidência suficiente | Ampliar a coleta (rastro, registros, rede) antes de investigar | — |
| Gravar rastro em toda execução estoura o orçamento de tempo | Gravar só nas jornadas críticas ou instáveis, retendo o das falhas | Gravar na repetição, sabendo que a falha intermitente fica sem rastro |
| Layout é risco real e a tela é estável | Regressão visual pontual com referência aprovada | Revisão exploratória manual |
| Lançamento ou implantação | Fumaça mínima após implantar | Aceitação completa nunca substitui fumaça |

**Quantas jornadas?** Não há número universal. Heurística útil: imagine que só pudesse manter dez testes amplos e decida onde ficariam. Referência corrente, nunca regra fixa: proporção de ordem 70/20/10 entre unitário, integração e amplo, sempre com formato de pirâmide e não de cone de sorvete (base fina, topo gordo).

**Critérios para uma jornada merecer teste amplo**: (a) falhar custa caro e o usuário percebe de imediato; (b) só a integração real revela o defeito; (c) nenhum teste mais baixo cobre a fiação; (d) o fluxo é estável o bastante para não exigir reescrita a cada sprint.

> Nota (posição minoritária): há quem inclua asserções dentro dos objetos de página, alegando menos duplicação, melhores mensagens de erro e estilo "diga, não pergunte"; críticos respondem que mistura responsabilidades e incha o objeto. A posição dominante deste material é manter asserções nos testes, com invariantes como exceção.

> Nota (posição minoritária): parte dos praticantes prefere o modelo de "ações e tarefas do ator" (padrão de roteiro) quando a DSL baseada em interface única fica desajeitada com o crescimento do sistema; é uma evolução do mesmo princípio de separação, não oposição a ele.

## Checklist

**Ao planejar**

- [ ] Lista de jornadas críticas definida, curta e justificada (valor, risco, só a integração real revela).
- [ ] Cada critério de aceite tem um nível mais baixo possível de execução; só o que não dá fica amplo.
- [ ] Camadas definidas: casos, DSL, drivers; um driver por canal de comunicação do sistema.
- [ ] Convenção de seletores estáveis acordada com quem desenvolve a interface (atributos de teste ou papéis e rótulos).
- [ ] Estratégia de dados e de pré-condição por API, com isolamento entre testes.
- [ ] Dependências de terceiros identificadas, com dublê e contrato.
- [ ] Ambiente sob teste definido (mesmo artefato de produção), dono da suíte e orçamento de tempo.
- [ ] Política de evidências por falha e de tratamento de teste instável definida.
- [ ] Conjunto de fumaça pós-implantação definido.

**Ao revisar**

- [ ] Nenhum caso menciona seletor, URL, campo de marcação ou detalhe de protocolo.
- [ ] Nenhuma pausa de duração fixa; toda espera é por condição com limite.
- [ ] Nenhuma dependência de ordem entre testes nem de dados residuais.
- [ ] Testes que repetem borda já coberta abaixo foram removidos ou descidos.
- [ ] Falha gera, já na primeira execução, rastro, captura, registros de cliente e servidor e identificador de correlação.
- [ ] Mudança simulada de interface (trocar o controle) alteraria só um driver.
- [ ] Tempo total e taxa de falha espúria da suíte medidos e dentro do orçamento.
- [ ] Regressão visual restrita a telas estáveis, com regiões dinâmicas mascaradas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Suíte em forma de cone de sorvete: maioria dos testes passa pela tela | Descer verificações para unitário, componente e integração; manter só as jornadas |
| Uma mudança de tela quebra dezenas de testes | Introduzir objetos de página/drivers e DSL; centralizar seletores |
| Casos com seletor de posição, classe de estilo ou caminho estrutural | Trocar por papel/rótulo/texto ou atributo de teste dedicado |
| Pausas fixas espalhadas pelo código | Esperas por condição com limite no driver |
| Testes que dependem da ordem ou de dados deixados por outros | Dados próprios por teste; preparar por API |
| Suíte reexecutada até ficar verde | Investigar causa; isolar ou remover o teste instável |
| Teste de aceitação que passa pela tela para montar pré-condição | Montar estado por API ou fixture |
| Teste que quebra quando o serviço de terceiro cai | Dublê validado por contrato |
| Falha só diagnosticada reexecutando e olhando a tela | Coletar rastro, capturas, registros e rede automaticamente |
| Teste instável "não reproduz, sem evidência": rastro só é gravado na repetição | Gravar sempre e reter o das execuções que falharam |
| Suíte sem dono, falhas ignoradas | Atribuir dono, indicador público de saúde e regra de bloqueio |
| Regressão visual com ruído constante | Fixar ambiente de renderização, mascarar dados dinâmicos, restringir escopo |
| Objeto de página que reflete a hierarquia interna da marcação | Remodelar pelo que o usuário vê e faz |
| Aceitação rodada só em um ambiente específico, ligada a configuração local | Drivers configuráveis; mesma especificação em local e em ambiente de homologação |
| Teste amplo usado para cobrir validações de campo | Mover para teste de unidade ou componente |

## Exemplo agnóstico

Estrutura em quatro camadas para a jornada "cliente compra um item". Pseudocódigo.

```
// Camada 1: caso de teste (só domínio)
caso "cliente compra item disponível":
    dado  produto = dsl.cadastrarProdutoEmEstoque(quantidade = 5)
    e     cliente = dsl.cadastrarClienteComSaldoSuficiente()
    quando dsl.comprar(cliente, produto, quantidade = 1)
    então  dsl.pedidoDe(cliente) deve estar "confirmado"
    e      dsl.estoqueDe(produto) deve ser 4

// Camada 2: DSL (vocabulário; delega ao driver configurado)
dsl.comprar(cliente, produto, qtd):
    driver.fazerLogin(cliente)          // pré-condição pode vir por driver de API
    driver.adicionarAoCarrinho(produto, qtd)
    driver.finalizarCompra()

// Camada 3a: driver de interface gráfica (único lugar que conhece a tela)
driverTela.adicionarAoCarrinho(produto, qtd):
    pagina = paginaDeProduto(produto)               // objeto de página
    pagina.informarQuantidade(qtd)                  // acessor orientado ao usuário
    pagina.clicarAdicionar()                        // espera por condição dentro do método

paginaDeProduto.clicarAdicionar():
    botao = localizarPorPapel("botão", nome = "Adicionar ao carrinho")
    esperarAte(botao.visível and botao.habilitado, limite = 10s)
    botao.clicar()
    esperarAte(carrinho.contagem aumentou, limite = 10s)

// Camada 3b: driver de API (mesmo contrato, outro canal)
driverApi.adicionarAoCarrinho(produto, qtd):
    resposta = http.post("/carrinho/itens", {produto, qtd})
    exigir resposta.status == 201

// Evidências em falha (hook global)
ao falhar(teste):
    anexar(rastroDeAções, capturaDeTela, registrosDoCliente,
           requisiçõesDeRede, idDeCorrelação, versãoDoSistema, dadosUsados)
```

O mesmo caso roda com o driver de tela (jornada crítica, poucas vezes), com o driver de API (aceitação ampla, rápida) ou contra o domínio em memória (uso durante o desenvolvimento). Variações (quantidade zero, estoque insuficiente, saldo curto) ficam em testes de componente, não em novos casos pela tela.

## Referências

**Livros**

- Jez Humble, David Farley, *Continuous Delivery*, cap. 8 (Automated Acceptance Testing) e cap. 5 (Anatomy of the Deployment Pipeline) — (não aberto: citado por conhecimento consolidado; a página oficial do livro, aberta em https://continuousdelivery.com/, só confirma título, ano de 2010 e formatos de compra, sem trazer o conteúdo dos capítulos) — embasa: aceitação como especificação executável dentro do pipeline de implantação, camadas de teste de aceitação; confirmado por https://quii.gitbook.io/learn-go-with-tests/testing-fundamentals/scaling-acceptance-tests e https://continuousdelivery.com/implementing/patterns/

**Artigos/papers**

- (nenhum aberto)

**Blogs**

- Martin Fowler, *PageObject* — https://martinfowler.com/bliki/PageObject.html — embasa: definição e regras do objeto de página, modelagem pelo que o usuário vê, navegação, asserções fora do objeto (e posição contrária), assincronia escondida, DSL sobre objetos de página, lógica fora da interface.
- Martin Fowler, *BroadStackTest* — https://martinfowler.com/bliki/BroadStackTest.html — embasa: definição de teste de pilha ampla, uso de dublês para sistemas remotos validados por contrato, custo versus detecção de falhas de interação.
- Ham Vocke, *The Practical Test Pyramid* — https://martinfowler.com/articles/practical-test-pyramid.html — embasa: poucas jornadas de alto valor, empurrar testes para baixo, apagar testes redundantes, teste subcutâneo, instabilidade e perda de confiança, dono da suíte, aceitação em qualquer nível.
- Mike Wacker, *Just Say No to More End-to-End Tests* — https://testing.googleblog.com/2015/04/just-say-no-to-more-end-to-end-tests.html — embasa: custo, lentidão e instabilidade dos testes amplos; proporção em pirâmide; falha ampla sem falha baixa indica lacuna na base. (Observação: o corpo do artigo veio truncado na leitura; os pontos de apoio vieram dos comentários, por isso aparecem apenas como referência de proporção, não como regra isolada.)

**Sites/guias de referência**

- Documentação de práticas recomendadas de uma ferramenta de teste de navegador (Playwright), *Best Practices* — https://playwright.dev/docs/best-practices — embasa: localizadores voltados ao usuário, espera automática e asserções com repetição, isolamento, dublê de terceiros, rastro de execução na repetição da falha.
- Documentação do Playwright, *Test use options* — https://playwright.dev/docs/test-use-options — embasa: modos de rastro; há modo que grava toda execução e retém só as que falharam, e modo que grava só na primeira repetição. A página de boas práticas acima prefere o segundo na integração contínua, por custo de desempenho.
- Quii, *Learn Go with Tests: Scaling acceptance tests* — https://quii.gitbook.io/learn-go-with-tests/testing-fundamentals/scaling-acceptance-tests — embasa: separação especificação, DSL, driver e sistema; drivers configuráveis para vários ambientes; testes de aceitação só para jornadas e comportamentos-chave; armadilhas de acoplamento à marcação.
- continuousdelivery.com, *Patterns* — https://continuousdelivery.com/implementing/patterns/ — embasa: teste de fumaça pós-implantação, estágios do pipeline e implantação consistente entre ambientes.
