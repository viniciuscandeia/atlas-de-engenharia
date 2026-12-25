---
assunto: testes-e-qualidade
topico: dados-de-teste
resumo: "Como criar, isolar e manter os dados que os testes usam: dados por teste, construtores, geração com semente, cópias de produção com salvaguardas, isolamento paralelo e evolução com o schema."
quando_ler: "ao escrever o setup de testes, ao decidir entre fixture compartilhada e dados por teste, ao propor uso de dados de produção em teste, ao paralelizar a suíte ou ao montar dados para carga e ponta a ponta"
relacionados: [testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/07-dubles-de-teste, testes-e-qualidade/09-testes-de-integracao, testes-e-qualidade/11-testes-ponta-a-ponta-e-de-aceitacao, testes-e-qualidade/14-isolamento-hermeticidade-e-dependencias-externas, testes-e-qualidade/15-testes-de-propriedade, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/20-suite-de-testes-em-escala, testes-e-qualidade/21-testes-de-carga, banco-de-dados/15-migrations-de-schema, ciclo-de-vida-dos-dados, seguranca-por-design, engenharia-de-dados-e-analitica]
---
# Dados de teste

## Conceitos

**Dado de teste** é todo estado que um teste precisa existir antes de agir: objetos em memória, linhas em banco, arquivos, mensagens em fila, configuração, contas de usuário. Conjunto desse estado forma a **fixture** (a fase "arrange" do teste, ver [anatomia de testes](./05-anatomia-de-testes-e-test-smells.md)). Montar a fixture costuma ser a parte mais volumosa e frágil do código de teste, porque sistemas reais exigem muitos dados válidos e relacionados para funcionar.

Modelo mental: o dado de teste é uma **interface entre o teste e o schema**. Quanto mais o teste conhece detalhes do schema (campos obrigatórios, ordem de argumentos, valores de domínio), mais ele quebra a cada mudança que não tem relação com o comportamento testado. Toda a técnica do tópico serve a dois fins: (1) cada teste declarar só o que importa para o seu caso e (2) nenhum teste afetar outro por meio de estado comum.

Vocabulário:

| Termo | Significado |
|---|---|
| Fresh fixture (fixture nova) | Cada teste constrói a sua e a descarta. Nenhum estado cruza testes. |
| Shared fixture (fixture compartilhada) | A mesma instância serve a vários testes. Mais barata, risco de acoplamento por estado. |
| Immutable shared fixture | Compartilhada, mas somente leitura: ninguém a modifica. |
| Minimal fixture | O menor conjunto de dados que o teste precisa para ser válido. |
| Creation method / fábrica | Função que cria um objeto válido com defaults, parametrizada pelo que o teste quer variar. |
| Object mother | Fábrica centralizada de objetos prontos e nomeados ("cliente com pedido pendente"), reutilizados por muitos testes. |
| Test data builder | Construtor fluente: defaults sensatos, o teste sobrescreve só os campos relevantes, compõe com outros builders. |
| Seed (de ambiente) | Dados carregados para que um ambiente funcione ou seja útil (domínio, contas de teste, volume). |
| Semente (de aleatoriedade) | Número que inicializa o gerador pseudoaleatório e torna a sequência repetível. |
| Dado sintético | Gerado por código, sem origem em pessoa real. |
| Dado derivado de produção | Cópia, subconjunto ou amostra de dados reais, em geral transformada. |

Problemas que o tópico resolve: testes que dependem uns dos outros pelo estado, dados que ocultam a causa do teste (o leitor não sabe qual campo importa), alteração de schema que obriga editar centenas de testes, vazamento de dados pessoais para ambientes fracos, suítes que falham só em paralelo, e dados de carga que não se parecem com a realidade.

## Regras

### Criação e escopo

1. **DEVE** criar, por padrão, os dados dentro do próprio teste (ou de uma função chamada por ele), e não herdá-los de estado preparado fora. Porque: quem lê o teste vê causa e efeito no mesmo lugar, e nenhum outro teste pode alterar a premissa.
2. **DEVE** usar fresh fixture sempre que o custo de criação for aceitável. Porque: fixture nova elimina a classe inteira de falhas por interação entre testes.
3. **DEVERIA** usar fixture compartilhada só quando criar for comprovadamente caro (carga grande, serviço lento de provisionar) e, nesse caso, torná-la imutável. Porque: o dano da compartilhada vem da mutação, não do compartilhamento em si.
4. **DEVE** tratar fixture compartilhada mutável como dívida: isolar quem a muta, restaurá-la ao fim e registrar o motivo. Porque: é a fonte clássica de testes que passam sozinhos e falham em conjunto, ou que dependem da ordem de execução (ver [testes flaky](./19-testes-flaky.md)).
5. **DEVE** declarar no teste todo valor de que a asserção depende, e só esses. Porque: valor oculto no setup é "número mágico" que o leitor precisa caçar; valor irrelevante declarado é ruído que sugere importância falsa.
6. **DEVE** manter o dado mínimo: apenas as entidades e campos necessários ao caso. Porque: dado em excesso torna o teste lento, difícil de entender e sensível a mudanças alheias ao caso.
7. **EVITAR** setup implícito longo e distante do teste (método de preparação compartilhado com dezenas de linhas). Porque: gera o smell de "mystery guest" e acopla todos os testes da classe ao mesmo conjunto.

### Construtores, mães de objeto e fábricas

8. **DEVE** isolar a criação de objetos de teste em uma única camada (fábrica ou builder), nunca em construtores chamados diretamente em cada teste. Porque: quando um campo obrigatório surge, corrige-se um lugar, não todos os testes.
9. **DEVE** fazer o builder produzir, sem nenhuma configuração, um objeto **válido** segundo as invariantes do domínio. Porque: o teste só sobrescreve o que o interessa; objeto inválido por padrão força todo teste a repetir o conserto.
10. **DEVERIA** preferir builder (ou fábrica parametrizada) a object mother com objetos nomeados e fixos quando houver muitas variações do mesmo tipo. Porque: o object mother acopla muitos testes aos valores exatos de cada "persona", e mudar um default quebra testes distantes.
11. **PODE** usar object mother para poucos cenários canônicos e estáveis do domínio, que a equipe reconhece pelo nome. Porque: personas compartilhadas ajudam a conversa com o negócio e custam menos código que builders.
12. **DEVE** deixar o nome do dado expressar o papel no teste ("cliente_inadimplente", "pedido_expirado"), não o valor ("cliente_1"). Porque: o leitor entende o motivo do dado sem abrir a fábrica.
13. **DEVERIA** compor builders (o builder de fatura usa o de destinatário, que usa o de endereço). Porque: dados aninhados ficam válidos sem que o teste os preencha.
14. **DEVERIA** fazer cada chamada de configuração do builder retornar uma nova instância (ou clonar antes de alterar) quando o mesmo builder base for reutilizado entre testes. Porque: builder mutável compartilhado repete o problema da fixture compartilhada mutável.
15. **DEVE** colocar defaults de teste na camada de teste, nunca no código de produção. Porque: default criado só para facilitar teste mascara a obrigatoriedade real e distorce o modelo de domínio.
16. **EVITAR** que a fábrica ou o builder contenham lógica condicional ou regra de negócio. Porque: a fábrica passa a ser código a testar e pode ocultar defeitos.
17. **EVITAR** gerar dados de teste por meio da própria API pública que está sendo testada quando a criação direta for possível. Porque: defeito na criação derruba todos os testes que dependem dela e impede localizar a causa.

### Geração sintética e aleatória

18. **DEVE** usar gerador com **semente explícita**: sortear a semente a cada execução (ou por teste), registrá-la no log e aceitar uma semente fixada por variável de ambiente para reproduzir. Porque: aleatoriedade sem semente registrada produz falha não reproduzível, e salvar todos os dados gerados em arquivo gera artefato volumoso e inútil quando nada falha.
19. **DEVERIA** usar um gerador por teste, derivado da semente, e não um gerador global compartilhado. Porque: o gerador global é estado compartilhado; a ordem e o número de chamadas de outros testes mudam os valores e criam dependência de ordem.
20. **DEVE** gerar valores que respeitam as regras do domínio (formato de documento com dígito verificador válido, datas coerentes entre si, relações consistentes). Porque: dado sintético implausível exercita validação de entrada, não a lógica de negócio.
21. **DEVE** controlar relógio, fuso e localidade no gerador e no teste. Porque: dado dependente do "agora" ou da localidade faz o resultado variar entre execuções e máquinas.
22. **EVITAR** asserções que repetem o valor exato que uma semente produz. Porque: ligam o teste ao algoritmo e ao conjunto de dados do gerador; afirme sobre o comportamento (o registro foi criado com o valor que o teste passou).
23. **DEVERIA** fixar a versão da biblioteca de geração. Porque: a mesma semente pode produzir sequências diferentes entre versões.
24. **DEVERIA** fixar a semente apenas em testes que verificam reprodutibilidade exata (ou em depuração), e variar nos demais. Porque: semente fixa para sempre reduz a diversidade de dados exercitados e esconde casos de borda.
25. **DEVERIA** usar geração aleatória para ampliar a cobertura de entradas, nunca para decidir o resultado esperado do teste. Porque: o oráculo continua determinístico; geração com propriedades e encolhimento de casos pertence a [testes de propriedade](./15-testes-de-propriedade.md).

### Dados derivados de produção

26. **DEVE** tratar cópia de produção em teste como dado pessoal, com os mesmos controles de acesso, prazo de vida e alcance dos pedidos de titular da origem, mesmo depois de sanitizada. Trocar identificadores de forma consistente é pseudonimizar, e o resultado continua dado pessoal; só sai desse escopo a cópia que passou no teste de reidentificação de [anonimização](../ciclo-de-vida-dos-dados/12-anonimizacao.md). Porque: ambientes de teste costumam ter menos controle que produção, e o rótulo "anônimo" sem teste tira a cópia do inventário.
27. **DEVE** sanitizar os dados (remover, generalizar, mascarar, pseudonimizar ou substituir por fabricados) **antes** de saírem do perímetro de produção, por processo automatizado e auditável. Porque: etapa manual ou posterior deixa janelas de exposição e cópias não rastreadas. O processo está em [dados de produção fora de produção](../ciclo-de-vida-dos-dados/14-dados-de-producao-fora-de-producao.md) e as técnicas em [pseudonimização, tokenização e mascaramento](../ciclo-de-vida-dos-dados/13-pseudonimizacao-tokenizacao-e-mascaramento.md).
28. **DEVE** classificar quais campos são sensíveis antes de copiar e falhar a cópia se houver campo não classificado. Porque: campo novo de produção entra em teste sem revisão se a regra for "lista de exclusão".
29. **DEVE** manter integridade referencial e consistência entre campos transformados (a mesma pessoa vira o mesmo pseudônimo em todas as tabelas, quando o teste precisar). Porque: transformação que quebra relações produz dado inutilizável. A correspondência estável que o teste precisa é a mesma que mantém o dado pseudonimizado (regra 26).
30. **DEVERIA** usar **subconjunto** (amostra com fechamento referencial: copiar o mínimo necessário para cobrir os casos) em vez de cópia completa. Porque: reduz volume, tempo e superfície de exposição, e facilita raciocinar sobre o resultado.
31. **DEVE** registrar origem, data, transformações aplicadas e responsável de cada cópia, e expirar cópias. Porque: sem inventário, cópias se multiplicam fora de governança e dados desatualizados geram falsos resultados.
32. **EVITAR** dado de produção em teste de unidade e de componente. Porque: o caso necessário é pequeno e conhecido; o dado real traria risco sem ganho.
33. **EVITAR** gravação de dados de teste em produção. Porque: altera estado real, pode quebrar premissas de outros usuários e pode ser descoberto por usuários finais; quando for inevitável (ver [testes em produção](./22-testes-em-producao.md)), marque os dados como de teste e isole-os por construção.
34. **DEVERIA** completar o dado de produção com casos escritos à mão para o que produção ainda não contém (erros raros, valores-limite, formatos novos). Porque: dado capturado só cobre o que já aconteceu.
35. **DEVE** bloquear, ou redirecionar para captura, todo envio externo (e-mail, SMS, notificação, integração com terceiro) em ambiente que recebeu cópia de produção, mesmo sanitizada. Porque: um contato que escapou da sanitização vira mensagem real a uma pessoa real; ver [dados de produção fora de produção](../ciclo-de-vida-dos-dados/14-dados-de-producao-fora-de-producao.md).

### Seeds de ambiente

36. **DEVE** separar três coisas: dados de **domínio** (tabelas de referência, necessárias para o sistema iniciar), dados de **ambiente** (contas, parâmetros de teste) e dados **de cenário** (criados por cada teste). Porque: misturá-los impede refazer um ambiente do zero e faz testes dependerem de dados que ninguém sabe a origem.
37. **DEVE** carregar seeds por script versionado, idempotente e executado pelo mesmo caminho de evolução de schema que produção. Porque: seed escrito diretamente no armazenamento contorna validações e gatilhos que o sistema real executaria.
38. **DEVE** fazer o ambiente de teste ser reconstruível por completo com um comando. Porque: ambiente que só existe "porque sempre esteve lá" acumula estado desconhecido e impede reproduzir falhas.
39. **EVITAR** que testes dependam de linhas específicas do seed de ambiente além do mínimo documentado. Porque: ele deixa de ser configuração e vira fixture compartilhada global.

### Isolamento e limpeza

40. **DEVE** garantir que cada teste possa rodar sozinho, em qualquer ordem e em paralelo com outros. Porque: dependência de ordem e de estado residual é a causa mais comum de intermitência.
41. **DEVE** gerar identificadores e nomes únicos por teste (sufixo derivado de execução, trabalhador e teste) para tudo que for visível fora do teste: chaves de negócio, e-mails, nomes de fila, caminhos temporários. Porque: duas execuções simultâneas colidem em chave única quando o valor é fixo.
42. **DEVE** escolher, por camada de armazenamento, uma estratégia de isolamento explícita (tabela em Decisões) e documentá-la. Porque: isolamento "por convenção" falha na primeira execução paralela.
43. **DEVE** limpar no início do teste o que ele precisa (ou criar dados novos), e não confiar na limpeza do teste anterior. Porque: o teste anterior pode ter sido interrompido; a limpeza no fim não é garantida.
44. **DEVERIA** fazer o teste construir seus dados em estado conhecido e consultar apenas o que ele criou (filtrando por identificador único), e não contar totais globais. Porque: asserções sobre totais quebram com dados de outros testes.
45. **EVITAR** desfazer por transação quando o teste cruza conexões, processos, filas ou caches, ou executa mudança de estrutura. Porque: o desfazer só alcança a conexão do teste, e o resto fica sujo.
46. **EVITAR** ambiente compartilhado entre pessoas ou pipelines sem reserva ou namespace. Porque: colisões e sobrescritas viram intermitência e fila de espera que não escala.
47. **DEVE** isolar também estado em memória do processo (singletons, caches, variáveis globais). Porque: isolar o armazenamento não isola o estado do processo.

### Dados para testes de carga e ponta a ponta

48. **DEVE** gerar dados de carga com **volume, distribuição e cardinalidade** semelhantes à produção (concentração em poucos clientes, tamanhos de documento, proporção de ativos e inativos). Porque: dado uniforme e pequeno esconde planos de consulta ruins, pontos quentes e efeitos de cache. Ver [testes de carga](./21-testes-de-carga.md).
49. **DEVE** gerar dados de carga por processo repetível e escalável (parametrizado por volume e semente), não por cópia manual. Porque: precisa-se refazer o ambiente a cada rodada e comparar resultados.
50. **DEVERIA** parametrizar o tráfego de carga com valores variados (identificadores distintos, conteúdo diverso) e evitar repetir o mesmo registro. Porque: repetição produz acertos de cache irreais.
51. **DEVE** em teste ponta a ponta criar dados de cenário pela via mais estável e rápida disponível (interface de preparação ou API interna), e usar a interface do usuário apenas para o fluxo sob teste. Porque: montar tudo pela tela torna o teste lento e frágil. Ver [testes ponta a ponta](./11-testes-ponta-a-ponta-e-de-aceitacao.md).
52. **DEVE** dar a cada execução ponta a ponta suas próprias contas e entidades, descartáveis. Porque: contas fixas compartilhadas acumulam estado e travam execuções paralelas.
53. **DEVERIA** marcar de forma inequívoca dados criados por testes em qualquer ambiente persistente e ter varredura periódica para removê-los. Porque: dados de teste esquecidos poluem relatórios e confundem usuários.

### Evolução com o schema

54. **DEVE** passar toda mudança de schema por construtores e fábricas de teste primeiro; testes que constroem dados à mão são o sinal de que a camada falta. Porque: o custo de evoluir o schema deve ser proporcional ao número de fábricas, não ao de testes.
55. **DEVE** carregar seeds, fixtures em arquivo e dados de referência por meio de migração ou script versionado junto do schema. Porque: arquivo de dados estático envelhece e falha na primeira coluna nova.
56. **DEVERIA** validar a fábrica contra o schema e as invariantes em um teste próprio (objeto padrão é válido e persiste). Porque: detecta divergência entre fábrica e schema em um único ponto.
57. **DEVERIA** registrar a versão do schema de origem de cada subconjunto derivado de produção (o registro no repositório, os dados na área controlada) e reexecutar migrações sobre ele no pipeline. Porque: cópia antiga não reflete o formato atual e falha em silêncio. Ver [migrations de schema](../banco-de-dados/15-migrations-de-schema.md).
58. **EVITAR** compartilhar uma única fábrica entre contextos de domínio distintos. Porque: acopla contextos que deveriam evoluir separados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Criar os dados custa milissegundos | Fresh fixture criada no teste | Considere fixture compartilhada imutável |
| Dados custosos e somente lidos pelos testes | Fixture compartilhada imutável, criada uma vez por suíte ou por trabalhador | Fresh fixture, ou template clonado por teste |
| Teste precisa alterar dado caro | Clone ou cópia sobre a base compartilhada, descartada ao fim | Isolar o teste em trabalhador próprio |
| Poucos objetos canônicos, estáveis, com nome de negócio | Object mother | Builder |
| Muitas variações do mesmo tipo, objetos imutáveis | Builder com defaults válidos | Fábrica com parâmetros nomeados |
| Linguagem tem argumentos nomeados e valores com defaults | Fábrica com defaults e sobrescrita por argumento nomeado | Builder (custa mais código, mas centraliza defaults) |
| Teste só precisa de um campo | Sobrescrever só esse campo | Nunca montar o objeto inteiro à mão |
| Entradas muito variadas, regra geral conhecida | Geração com semente registrada, ou teste de propriedade | Exemplos escolhidos à mão |
| Regra de negócio com valores-limite conhecidos | Dados escolhidos à mão (ver [técnicas de projeto de casos](./04-tecnicas-de-projeto-de-casos-de-teste.md)) | Geração aleatória complementar |
| Falha aleatória não reproduz | Reexecutar com a semente registrada | Adicionar registro de semente antes de investigar |
| Precisa de realismo de volume e distribuição | Gerador sintético calibrado com estatísticas de produção (sem registros) | Subconjunto sanitizado, tratado como dado pessoal (regra 26) |
| Precisa de anomalias reais difíceis de imaginar | Subconjunto sanitizado de produção, com acesso restrito, prazo e envio externo bloqueado | Casos sintéticos escritos a partir de incidentes passados |
| Camada única de banco, testes só nesse banco, sem DDL | Isolamento por transação desfeita, mais um banco ou schema por trabalhador | Banco por trabalhador com limpeza |
| Teste cruza conexões, filas ou caches | Banco ou ambiente por trabalhador, ou por teste | Dados com identificadores únicos e limpeza explícita |
| Preparação do banco é lenta | Banco-modelo clonado por trabalhador ou por teste | Migrar uma vez por trabalhador |
| Versão ou configuração do motor de dados importa | Instância real, efêmera, do mesmo tipo da produção | Substituto em memória só para testes que não dependem do motor |
| Ambiente compartilhado inevitável | Prefixo ou namespace por execução e varredura de resíduos | Reserva de ambiente (não escala) |
| Dado de produção seria usado | Sanitizar na origem, com subconjunto, auditoria, expiração e envio externo bloqueado | Dado sintético |
| Teste em produção real é necessário | Contas e dados marcados como teste, isolados por construção | Ambiente pré-produção |

> Nota (posição minoritária): parte dos praticantes prefere object mother ao builder por ser mais simples, gerar menos código e ser mais fácil de depurar, reservando o builder para cenários complexos; outros usam builder para objetos de valor e mother para entidades. A posição dominante adotada aqui é builder (ou fábrica parametrizada) como padrão e mother só para poucos cenários estáveis.

> Nota (posição minoritária): fornecedores de gestão de dados de teste defendem cópia mascarada de produção como caminho normal, e outros fornecedores defendem geração sintética como único caminho que elimina o risco por completo. O consenso prudente aqui: sintético por padrão, produção sanitizada como complemento controlado, ainda tratada como dado pessoal, nunca crua.

> Nota (posição minoritária): há quem aceite fixture compartilhada mutável com restauração ao final por ganho de velocidade. A posição dominante trata isso como exceção documentada, porque a velocidade perdida com fresh fixture quase sempre se recupera com paralelismo e banco leve.

## Checklist

**Ao planejar**

- [ ] Defini, por camada, a estratégia de dados: fresh por padrão, compartilhada imutável como exceção justificada.
- [ ] Existe uma camada única de fábricas ou builders por entidade do domínio, e o objeto padrão é válido.
- [ ] Decidi como gerar dados aleatórios: gerador por teste, semente registrada, semente reaplicável.
- [ ] Separei seed de domínio, de ambiente e de cenário, e todos são versionados e idempotentes.
- [ ] Decidi a estratégia de isolamento de armazenamento e de estado em memória para execução paralela.
- [ ] Defini como cada teste obtém identificadores únicos.
- [ ] Se houver dados de produção: classifiquei os campos, defini transformação na origem, subconjunto, inventário e expiração, quem aprova, como os pedidos de titular alcançam a cópia e como o envio externo fica bloqueado.
- [ ] Para carga: defini volume, distribuição, cardinalidade e processo repetível de geração.
- [ ] Para ponta a ponta: defini como as contas e entidades são criadas e descartadas por execução.
- [ ] Defini quem mantém as fábricas quando o schema muda e como a mudança de schema as aciona.

**Ao revisar**

- [ ] O teste mostra todos os valores de que a asserção depende, e nenhum que não importa.
- [ ] Nenhum teste constrói entidade completa à mão quando existe fábrica.
- [ ] Nenhum teste lê estado criado por outro teste nem depende de ordem.
- [ ] Nenhuma fixture compartilhada é alterada por testes.
- [ ] Nenhuma asserção repete valor produzido por semente.
- [ ] A semente é registrada nos resultados e pode ser reaplicada.
- [ ] Chaves, e-mails, nomes de fila e caminhos de arquivo são únicos por teste e por trabalhador.
- [ ] Nenhuma asserção usa total global quando deveria filtrar pelo que o teste criou.
- [ ] Nenhum dado pessoal, nem pseudonimizado, aparece em fixtures versionadas, logs ou capturas de teste.
- [ ] Defaults de teste não foram parar no código de produção.
- [ ] Dados de cópia de produção têm origem, data, transformação e prazo registrados, e nenhuma é chamada de anônima sem teste de reidentificação.
- [ ] Ambiente com cópia de produção não consegue enviar nada para fora.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Teste B falha se o teste A não rodou antes | Cada teste cria seus dados; remover a dependência e rodar em ordem aleatória |
| Falha só em execução paralela ou só em CI | Dados com identificador único, isolamento por trabalhador, remover estado global |
| Campo novo obrigatório quebra dezenas de testes | Centralizar criação em builder ou fábrica com default válido |
| Teste usa "cliente_1", "pedido_42" sem dizer por quê | Nomear pelo papel e sobrescrever só o campo relevante no teste |
| Setup de 40 linhas para validar uma regra de uma linha | Dado mínimo, builder com defaults, mover o resto para fábrica |
| Método de preparação em arquivo distante (mystery guest) | Dados criados no teste ou por chamada explícita e nomeada |
| Mudar um valor do object mother quebra testes sem relação | Trocar por builder; manter mother só para cenários canônicos estáveis |
| Builder devolve objeto inválido por padrão | Defaults que satisfazem as invariantes do domínio |
| Builder mutável reutilizado entre testes | Instância nova por teste ou builder imutável |
| Fábrica com `if` e regra de negócio | Remover lógica; criar outra fábrica nomeada para o caso |
| Falha aleatória "não reproduz" | Semente registrada e aceita por configuração |
| Gerador global compartilhado entre testes | Gerador por teste derivado da semente |
| Asserção com valor literal que o gerador devolveu | Asserir contra o valor que o teste passou à criação |
| Semente fixa em todos os testes, para sempre | Semente aleatória e registrada, fixa só para depuração e reprodutibilidade |
| Dump completo de produção em ambiente de teste | Subconjunto sanitizado na origem, com inventário e expiração |
| Campo novo de produção aparece em teste sem revisão | Lista de campos permitidos (inclusão), não de exclusão |
| Cópia sanitizada com relações quebradas | Transformação consistente (mesmo pseudônimo para a mesma pessoa); o resultado é pseudonimizado |
| Cópia com pseudônimos rotulada "anônima" e fora do inventário de dado pessoal | Devolver ao inventário, com acesso, prazo e pedidos de titular, até passar no teste de [anonimização](../ciclo-de-vida-dos-dados/12-anonimizacao.md) |
| Cliente real recebe mensagem disparada pelo ambiente de teste | Bloquear ou capturar toda saída antes de carregar a cópia |
| Cópia de dados com meses, "ninguém sabe de onde veio" | Registro de origem, versão do schema, data e validade |
| Teste de unidade lê arquivo de dados reais | Dados mínimos e sintéticos criados no teste |
| Dados de teste gravados em produção sem marca | Marcar, isolar por construção e varrer; preferir pré-produção |
| Limpeza só no fim do teste | Limpar ou criar no início; a limpeza do fim é bônus |
| Desfazer por transação em teste que usa filas, cache ou várias conexões | Ambiente por trabalhador ou limpeza explícita |
| Substituto em memória esconde diferença do motor real | Instância real efêmera para testes que dependem do motor |
| Carga com dados uniformes e pequenos | Gerar volume e distribuição realistas, parametrizados por semente |
| Todas as requisições de carga usam o mesmo registro | Variar identificadores e conteúdo |
| Contas fixas e compartilhadas em ponta a ponta | Contas e entidades próprias por execução |
| Total global em asserção ("existem 3 pedidos") | Filtrar pelo identificador único criado no teste |
| Arquivo estático de fixture que envelhece | Gerar por fábrica ou carregar via migração versionada |
| Default criado em produção só para facilitar teste | Mover o default para a camada de teste |

## Exemplo agnóstico

Pseudocódigo neutro. Entidade com invariantes; builder com defaults válidos, imutável; gerador com semente registrada; identificadores únicos por teste; isolamento por trabalhador.

```text
// --- Contexto da execução (criado uma vez por trabalhador paralelo) ---
contexto.semente_base = ler_config("SEMENTE_TESTE") ou sortear_inteiro()
registrar_no_relatorio("semente_base", contexto.semente_base)
contexto.execucao     = id_aleatorio()               // muda a cada execução da suíte
contexto.trabalhador  = id_do_trabalhador()          // 0, 1, 2...
contexto.banco        = criar_ou_clonar_banco("teste_" + contexto.trabalhador)

// --- Por teste ---
teste.id       = caminho_da_suite + "/" + nome_do_teste + "/" + indice_do_parametro   // igual rodando só ele ou a suíte
teste.gerador  = novo_gerador(hash_estavel(contexto.semente_base, teste.id))          // não é global; mesmo hash em todo processo
teste.sufixo   = contexto.execucao + "-" + contexto.trabalhador + "-" + contador()   // único; nunca alimenta o gerador

// --- Builder imutável com defaults válidos ---
classe ClienteBuilder:
    campos = { nome: "Cliente Padrão", email: "x@exemplo.test", situacao: ATIVO,
               limite: 1000 }

    metodo com_situacao(s): retornar copia_com(campos, situacao = s)
    metodo com_limite(v):   retornar copia_com(campos, limite = v)
    metodo com_email(e):    retornar copia_com(campos, email = e)
    metodo construir():     retornar Cliente(campos)   // lança erro se violar invariante

funcao um_cliente(teste):
    retornar ClienteBuilder().com_email("c-" + teste.sufixo + "@exemplo.test")
    // base já traz e-mail único; o teste não precisa pensar nisso

// --- Teste: só o relevante aparece ---
teste "recusa pedido acima do limite de cliente inadimplente":
    cliente = persistir(contexto.banco,
                um_cliente(teste).com_situacao(INADIMPLENTE).com_limite(100).construir())
    pedido  = PedidoBuilder().para(cliente).com_total(500).construir()

    resultado = servico.criar_pedido(pedido)

    afirmar resultado.status == RECUSADO
    afirmar resultado.motivo == LIMITE_EXCEDIDO
    // nenhum valor gerado pela semente aparece nas asserções

// --- Teste com dados gerados, reprodutível ---
teste "importa lote de clientes válidos":
    lote = repetir(50, i => gerar_cliente_valido(teste.gerador, sufixo = teste.sufixo + "-" + i))   // respeita invariantes
    resultado = importador.importar(lote)
    afirmar resultado.importados == 50
    afirmar contar(contexto.banco, clientes_com_sufixo(teste.sufixo)) == 50
    // em falha: o relatório traz semente_base e teste.id → mesma sequência, mesmo reexecutando só este teste
    // o sufixo muda entre execuções e só serve para achar os registros deste teste, nunca como valor esperado fixo

// --- Teste de contrato da fábrica (um só lugar vigia o schema) ---
teste "builder padrão produz entidade válida e persistível":
    c = um_cliente(teste).construir()       // defaults mais e-mail único: repetir a execução não colide
    afirmar validar_invariantes(c) == OK
    afirmar persistir(contexto.banco, c) nao_lanca

// --- Subconjunto derivado de produção (processo, não teste) ---
processo preparar_amostra(destino):
    // verificar o esquema de origem: depois da lista de permitidos o campo novo já sumiu, e a falha nunca dispararia
    se existe_campo_nao_classificado(esquema(producao)): abortar
    origem  = subconjunto_em_area_intermediaria(producao, fechamento_referencial = verdadeiro,
                                                volume = 0.5%)      // dentro do perímetro de produção
    tentar:
        limpo = sanitizar(origem, regras = lista_de_campos_permitidos)
        registrar_inventario(origem = "producao", classificacao = "pessoal pseudonimizado",
                             schema = versao_schema, data = hoje, validade = prazo_curto, responsavel = quem)
        bloquear_envio_externo(destino)      // e-mail, SMS, notificação, terceiros: antes de carregar
        publicar(limpo, destino)
    finalmente:
        destruir(origem)                     // o intermediário cru não sobrevive nem a uma falha
```

## Referências

**Livros**

- Gerard Meszaros, *xUnit Test Patterns: Refactoring Test Code*, cap. 8 (Transient Fixture Management), cap. 9 (Persistent Fixture Management), cap. 20 (Fixture Setup Patterns: Fresh Fixture, Shared Fixture, Creation Method, Delegated Setup) e Minimal Fixture — (não aberto: citado por conhecimento consolidado; as definições de fresh e shared fixture e a nota sobre testes erráticos foram confirmadas por resumos de terceiros, listados na busca, e pelo capítulo aberto do livro do Google e pelo blog de Fowler) — embasa: fresh versus shared fixture, minimal fixture, creation method.
- Steve Freeman, Nat Pryce, *Growing Object-Oriented Software, Guided by Tests*, capítulo sobre test data builders — (não aberto: citado por conhecimento consolidado; o padrão foi confirmado nas fontes abertas abaixo) — embasa: builder com defaults e composição.
- Titus Winters, Tom Manshreck, Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 14 (Larger Testing), seção sobre dados de teste — https://abseil.io/resources/swe-book/html/ch14.html — embasa: dados semeados, dados criados à mão, dados de produção, amostragem ("copiar o mínimo necessário"), isolamento e riscos de teste em produção.
- Jez Humble, David Farley, *Continuous Delivery*, cap. 12 (Gerenciando dados) — (não aberto: citado por conhecimento consolidado; a busca não retornou o texto) — embasa: dados versionados com o schema, migrações aplicadas a dados de teste e abordagem de dados de teste por cenário.

**Artigos/papers**

- Nenhum artigo ou paper aberto neste tópico; o tipo "artigo" está coberto pelo capítulo de livro aberto e pelos blogs.

**Blogs**

- Martin Fowler, "Object Mother" — https://martinfowler.com/bliki/ObjectMother.html — embasa: definição de object mother, vantagens (reuso, personas) e problema (acoplamento forte a dados exatos).
- Mark Seemann, "Test data builders in C#" — https://blog.ploeh.dk/2017/08/15/test-data-builders-in-c/ — embasa: builder com defaults, "elimina o irrelevante e amplifica o essencial", composição, custo de código repetitivo, builder imutável e a comparação com object mother (nos comentários).
- Blog "imtesty" (arquivo Microsoft), "Automation Foibles Unveiled: Saving random data" — https://learn.microsoft.com/en-us/archive/blogs/imtesty/automation-foibles-unveiled-saving-random-data — embasa: registrar a semente em vez de salvar os dados aleatórios, semente sorteada e logada.
- Redgate, "The risks and rewards of using production data for testing" — https://www.red-gate.com/blog/database-devops/the-risks-and-rewards-of-using-production-data-for-testing — embasa: riscos de dados de produção em ambientes fracos, necessidade de classificação, mascaramento e cópias auditáveis, conflitos em ambientes compartilhados. (Fonte de fornecedor; usar como indicação de prática, não como norma.)
- Nat Pryce, "Test Data Builders: an alternative to the Object Mother pattern" — (não aberto: o servidor recusou a conexão; o conteúdo foi confirmado por resumo na página do TU Delft e pelos comentários do blog de Seemann).

**Sites/guias de referência**

- TU Delft OCW, "Test Data Builder" — https://ocw.tudelft.nl/course-readings/5-3-4-test-data-builder/ — embasa: criação de fixture como parte mais complexa do teste, builder derivado do padrão Builder, custo de mudança de construtor.
- Catálogo "test-isolation-patterns", "database store isolation" — https://tessl.io/registry/testland/test-isolation-patterns/files/references/database-store-isolation.md — embasa: desfazer por transação (limites com DDL, várias conexões, filas e cache), banco por trabalhador, banco-modelo clonado, instância efêmera e substituto em memória. (Catálogo de prática; secundário.)
- xunitpatterns.com (Fresh Fixture, Shared Fixture, Minimal Fixture) — (não aberto: a conexão foi recusada nas tentativas).
