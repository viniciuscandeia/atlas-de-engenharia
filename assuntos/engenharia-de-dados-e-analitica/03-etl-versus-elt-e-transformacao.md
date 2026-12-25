---
assunto: engenharia-de-dados-e-analitica
topico: etl-versus-elt-e-transformacao
resumo: "Decide onde transformar (antes ou depois da carga) e como desenhar transformações como código declarativo, versionado, modular, determinístico e com materialização adequada."
quando_ler: "ao desenhar um pipeline que move dados de fontes para o destino analítico, ao escolher entre transformar antes ou depois da carga, ao estruturar modelos de transformação ou ao decidir como materializá-los"
relacionados: [engenharia-de-dados-e-analitica/01-fundamentos-de-engenharia-de-dados, engenharia-de-dados-e-analitica/02-ingestao-de-dados, engenharia-de-dados-e-analitica/04-camadas-de-refinamento-de-dados, engenharia-de-dados-e-analitica/05-pipelines-em-lote, engenharia-de-dados-e-analitica/06-orquestracao-de-pipelines, engenharia-de-dados-e-analitica/07-backfill-e-reprocessamento, engenharia-de-dados-e-analitica/14-unificacao-de-lote-e-stream, engenharia-de-dados-e-analitica/16-qualidade-de-dados, engenharia-de-dados-e-analitica/18-testes-de-pipelines-de-dados, banco-de-dados/22-modelagem-dimensional, ciclo-de-vida-dos-dados]
---
# ETL versus ELT e desenho de transformações

## Conceitos

**ETL (extrair, transformar, carregar).** A transformação roda em um motor intermediário, fora do destino, antes da carga. O destino recebe apenas o dado já moldado. O esquema de destino precisa ser conhecido de antemão e o dado bruto, se não for guardado à parte, deixa de existir para o consumidor.

**ELT (extrair, carregar, transformar).** O dado é carregado quase como veio da fonte e a transformação roda dentro do próprio destino, usando o poder de processamento dele. O dado bruto permanece disponível, e a mesma entrada pode ser transformada várias vezes, com lógicas diferentes, sem nova extração.

**Por que ELT virou o padrão para analítica.** Armazenamento barato e computação elástica no destino tornaram caro manter um motor de transformação separado e barato reprocessar. Carregar primeiro desacopla a ingestão (problema de confiabilidade e cópia) da modelagem (problema de negócio), e permite que a transformação seja escrita na mesma linguagem declarativa de consulta que o analista já usa.

**Padrão híbrido ("ETL leve + ELT pesado").** Na prática, a maioria dos sistemas maduros faz uma etapa mínima antes da carga, apenas para o que não pode ou não deve entrar bruto (remover ou proteger dado sensível, decodificar formato binário, converter protocolo), e todo o resto depois, no destino. A pergunta útil não é "ETL ou ELT", e sim "qual o mínimo que precisa acontecer antes da carga".

**Transformação como código.** A lógica de transformação é expressa de forma declarativa (consulta que descreve o resultado, não os passos), guardada em controle de versão, revisada, testada e implantada como qualquer outro código. Cada modelo é uma consulta que lê outros modelos ou fontes e produz uma relação nomeada. O motor resolve a ordem de execução a partir das dependências declaradas, formando um grafo acíclico dirigido (DAG) de modelos.

**Engenharia de analítica.** Papel e disciplina que aplicam práticas de engenharia de software (versionamento, revisão, testes, modularidade, documentação gerada do código) à camada de transformação dentro do destino analítico.

**Tarefa pura (paradigma funcional aplicado a lote).** Tarefa cujo resultado depende somente de suas entradas e de sua lógica versionada, sem efeito colateral, sem leitura de estado oculto (relógio, aleatoriedade, tabela que muda por fora) e que sobrescreve por inteiro a partição de saída. Reexecutar produz o mesmo resultado (idempotência), o que torna correção de erro, reprocessamento e histórico baratos. Ver [backfill e reprocessamento](./07-backfill-e-reprocessamento.md).

**Materialização.** Estratégia pela qual o resultado de um modelo é persistido ou não:

| Estratégia | O que é | Custo de construção | Custo de consulta | Frescor |
|---|---|---|---|---|
| Visão (lógica) | Consulta salva, executada a cada leitura | Nenhum | Alto se a lógica é pesada ou empilhada | Sempre o mais recente |
| Tabela completa | Resultado recalculado por inteiro a cada execução | Proporcional ao volume total | Baixo | Até a última execução |
| Incremental | Só o dado novo ou alterado é calculado e mesclado à tabela existente | Proporcional ao delta | Baixo | Até a última execução |
| Efêmera | Lógica injetada como subconsulta nos modelos dependentes; nada é persistido | Nenhum | Depende do consumidor | Sempre o mais recente |
| Visão materializada gerenciada | A plataforma mantém o resultado e o atualiza sozinha | Gerenciado pela plataforma | Baixo | Definido pela plataforma |

**Camadas de modelos.** A transformação avança de modelos moldados pela fonte para modelos moldados pelo negócio: menos modelos, mais largos e mais ricos a cada passo. Três papéis aparecem de forma consistente: (1) preparação, um modelo por entidade de origem, com limpeza mecânica; (2) intermediária, que compõe, reagrega e isola lógica complexa; (3) entidades de negócio, prontas para consumo. A relação com as zonas de armazenamento bruto, tratado e curado está em [camadas de refinamento](./04-camadas-de-refinamento-de-dados.md). A modelagem dimensional do destino está em [banco-de-dados/22-modelagem-dimensional](../banco-de-dados/22-modelagem-dimensional.md).

**Fora do escopo deste tópico.** A técnica de anonimização e mascaramento está em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/). A execução agendada e a ordem entre jobs estão em [orquestração de pipelines](./06-orquestracao-de-pipelines.md). A cópia da fonte para a zona de aterrissagem está em [ingestão de dados](./02-ingestao-de-dados.md).

## Regras

### Onde transformar

1. **DEVE** definir o mínimo que precisa ocorrer antes da carga e deixar todo o restante para depois dela. Porque: cada transformação antes da carga é um ponto a mais fora do destino para operar, monitorar e reprocessar.
2. **DEVE** tratar dado sensível que não pode residir no destino (identificadores diretos, dado regulado, segredo) antes da carga, ou garantir que a zona de aterrissagem tenha o mesmo nível de proteção que o dado de origem. Porque: carregar bruto copia o risco para um ambiente com mais leitores; apagar depois não remove cópias, backups e históricos já gerados.
3. **DEVE** preservar o dado bruto, imutável, quando a transformação roda depois da carga, salvo eliminação obrigatória ([camadas](./04-camadas-de-refinamento-de-dados.md), regra 2). Porque: sem o bruto, corrigir uma regra errada exige nova extração da fonte, que pode já ter mudado ou perdido o histórico.
4. **DEVE** guardar também uma cópia reprocessável quando a transformação roda antes da carga e a fonte não retém histórico. Porque: ETL sem bruto guardado perde a capacidade de recalcular com lógica nova.
5. **DEVERIA** preferir ELT quando o destino tem computação elástica, os dados não são sensíveis em estado bruto e a lógica muda com frequência. Porque: iterar sobre a lógica não exige nova extração nem novo motor.
6. **DEVERIA** preferir ETL (ou o ETL leve do padrão híbrido) quando há dado sensível, restrição regulatória, fonte com formato rígido ou legado, destino local sem computação sobrando, ou borda de rede onde reduzir o volume antes do envio é obrigatório. Porque: nesses casos o custo ou o risco de carregar bruto supera a flexibilidade.
7. **EVITAR** colocar regra de negócio na etapa anterior à carga. Porque: regra de negócio muda mais do que o formato da fonte, e mudar fora do destino é mais lento, menos testável e menos visível.
8. **EVITAR** decidir por moda ("ELT é o moderno"). Porque: custo de computação por uso pode crescer sem controle em ELT, e custo de armazenamento do bruto cresce junto; a decisão é por critérios (ver tabela de decisão).

### Transformação como código

9. **DEVE** versionar toda lógica de transformação, esquemas esperados e testes no mesmo repositório, com revisão por pares e implantação automatizada. Porque: sem versão não há reprodutibilidade nem auditoria do que gerou cada número.
10. **DEVE** expressar cada modelo de forma declarativa (o que a saída contém), deixando ao motor a ordem de execução derivada das dependências. Porque: ordem escrita à mão diverge do grafo real e quebra em silêncio.
11. **DEVE** referenciar toda dependência por nome lógico (referência a modelo ou fonte declarada), nunca por nome físico fixo de tabela. Porque: o nome lógico permite construir o grafo, trocar ambiente e renomear sem caçar texto.
12. **DEVE** declarar as fontes em um único lugar e permitir que apenas a camada de preparação as leia. Porque: se várias camadas leem a fonte, uma mudança na fonte quebra muitos modelos em vez de um.
13. **DEVERIA** gerar documentação e linhagem a partir do próprio código e dos metadados dos modelos. Porque: documentação escrita separada envelhece; a derivada do código não diverge. Ver [linhagem de dados](./20-linhagem-de-dados.md).
14. **DEVERIA** ter ambientes isolados (desenvolvimento, homologação, produção) executando o mesmo código com configuração diferente. Porque: transformação como código só tem valor se mudar for seguro antes de chegar à produção.

### Modularização em camadas

15. **DEVE** ter um modelo de preparação por entidade de origem, em relação um-para-um com ela. Porque: concentra em um ponto a limpeza mecânica e isola o resto do sistema de mudanças na fonte.
16. **DEVE** limitar a camada de preparação a: renomear para nomes consistentes, converter tipos, normalizar unidades e fuso, cálculos mecânicos simples e categorização trivial. Porque: é a camada que quase todo modelo posterior usa, então só pode conter o que é certo para todos.
17. **EVITAR** junções e agregações na camada de preparação. Porque: junção duplica computação e propaga relações confusas; agregação muda o grão e destrói detalhe que consumidores posteriores podem precisar. Exceção: junção estritamente necessária para formar um conceito limpo (por exemplo, tabela de exclusões lógicas, ou fontes simétricas a unir).
18. **DEVE** usar a camada intermediária para: reduzir um conjunto de 4 a 6 entidades em uma peça reutilizável, mudar o grão (expandir ou agregar) e isolar lógica difícil em modelo próprio e testável. Porque: modelo final com dezenas de junções não é legível nem depurável.
19. **DEVERIA** manter o grafo em forma de funil: muitas entradas por modelo é esperado; muitas saídas de um mesmo modelo intermediário é sinal de alerta. Porque: alta saída indica lógica que deveria estar mais abaixo no grafo, ou acoplamento a revisar.
20. **DEVE** aplicar cada transformação em um único lugar do grafo. Porque: lógica duplicada diverge, e dois números "iguais" passam a diferir.
21. **DEVERIA** manter modelos intermediários fora do esquema de consumo e fora do alcance de painéis e aplicações. Porque: são detalhe de implementação, e expô-los cria dependência de consumidor em algo instável. Ver [camada semântica e consumo analítico](./22-camada-semantica-e-consumo-analitico.md).
22. **DEVERIA** nomear modelos por papel e por entidade (prefixo de camada, fonte e entidade, verbo no intermediário) e organizar pastas por fonte na preparação e por área de negócio depois. Porque: convenção explícita e uniforme reduz decisão repetida e permite checagem automática.
23. **EVITAR** otimizar a estrutura de pastas antes de haver volume que a justifique. Porque: poucos modelos não precisam de subdivisão; a estrutura deve acompanhar o crescimento.

### Determinismo e ausência de efeito colateral

24. **DEVE** fazer cada transformação ser função apenas de suas entradas e da lógica versionada. Porque: só assim o mesmo dado e a mesma versão produzem o mesmo resultado, condição para reprocessar e auditar.
25. **DEVE** tornar idempotente toda execução: rodar duas vezes sobre a mesma entrada deixa o destino no mesmo estado que rodar uma. Porque: falhas parciais, reexecuções e reprocessamentos são rotina; sem idempotência, cada um duplica ou corrompe dado.
26. **DEVE** passar a data lógica da execução (o período processado) como parâmetro explícito, nunca ler o relógio da máquina dentro do modelo. Porque: ler "agora" torna o resultado dependente de quando rodou; o reprocesso de um dia antigo daria resposta diferente.
27. **EVITAR** geração de identificador aleatório, ordem não determinística, "linha qualquer" entre empatadas e leitura de tabela que muda por fora. Porque: cada um quebra a repetibilidade. Quando houver empate, defina critério total de desempate.
28. **DEVE** deixar a transformação sem efeito fora do próprio destino: sem chamada de serviço externo, sem escrita em outro sistema, sem notificação. Porque: efeito externo não se desfaz nem se repete com segurança em reprocesso. Efeitos pertencem a uma etapa própria depois da transformação.
29. **DEVERIA** preferir sobrescrever a partição inteira de saída (substituição atômica por período) a atualizar, acrescentar ou apagar linhas isoladas. Porque: a partição é a menor unidade que a tarefa altera, e substituí-la por inteiro torna a tarefa naturalmente idempotente.
30. **DEVERIA** evitar dependência do estado anterior da própria saída (cálculo que lê o resultado da execução passada). Quando inevitável, isolar essa dependência e documentá-la. Porque: cada dependência do passado impede reprocessar um período isoladamente e encadeia erros.
31. **DEVERIA** tirar instantâneos periódicos de dimensões que mudam, em vez de reconstruir histórico por inferência, quando armazenamento é barato. Porque: o instantâneo é determinístico e reprodutível; o histórico inferido por regras acumuladas é difícil de reproduzir. Ver nota minoritária abaixo.

### Materialização

32. **DEVE** começar cada modelo como visão e mudar de estratégia só diante de problema medido. Porque: visão não custa armazenamento nem refresh, e a otimização prematura adiciona estado a operar.
33. **DEVE** materializar como tabela completa o modelo consultado por ferramenta de consumo ou que é pesado e reutilizado por muitos modelos posteriores. Porque: paga-se o cálculo uma vez em vez de a cada leitura.
34. **DEVE** passar a incremental apenas quando a reconstrução completa ficar lenta ou cara demais. Porque: o incremental exige chave, regra de recorte, tratamento de atraso e rotina de reconstrução completa, ou seja, mais lógica a errar.
35. **DEVE** em modelo incremental definir: a chave única de linha (sem nulos), a regra de seleção do dado novo, a estratégia de aplicação (acrescentar, mesclar por chave, substituir partições) e como reconstruir tudo. Porque: sem chave, o acréscimo duplica; sem reconstrução completa, correção de lógica não alcança o histórico.
36. **DEVE** recortar o incremental pela coluna de **chegada ou alteração**, com limite superior explícito, e recuar o limite inferior por uma janela de segurança. Recorte por data de criação só serve a fato que nunca muda. Porque: o filtro "maior que o último valor" perde linha atrasada, e o filtro por data de criação perde toda mudança em linha antiga (pedido cancelado dez dias depois). Ver [backfill, reprocessamento e dados atrasados](./07-backfill-e-reprocessamento.md).
37. **DEVE** combinar a janela de recálculo com mesclagem por chave ou substituição de partição, nunca com acréscimo cego. Porque: a janela só é segura se reaplicar sobre as mesmas linhas não duplica.
38. **DEVE** prever o que acontece quando o esquema do modelo muda (coluna nova, removida, tipo alterado): falhar, ignorar ou sincronizar, por decisão explícita. Porque: o padrão "ignorar" omite coluna nova em silêncio e quebra com coluna removida.
39. **DEVERIA** usar modelo efêmero apenas para lógica leve, usada por um ou dois modelos e que ninguém consulta direto. Porque: não pode ser inspecionado isoladamente e o abuso torna a depuração difícil.
40. **DEVERIA** usar visão materializada gerenciada quando um incremental resolveria e a plataforma sabe manter o resultado. Porque: terceiriza a lógica de atualização e reduz código próprio. Cuidado: opções e suporte variam por plataforma.
41. **EVITAR** empilhar visões pesadas sobre visões pesadas. Porque: cada leitura recalcula a cadeia inteira e o tempo de consulta cresce sem aviso.
42. **DEVERIA** planejar uma reconstrução completa periódica de modelos incrementais críticos e comparar com o resultado incremental. Porque: erros acumulados no incremental só aparecem quando se compara com o cálculo total.

### Tipos, nulos, fuso e chaves

43. **DEVE** converter para tipos explícitos e consistentes na camada de preparação, nunca confiar em tipo inferido da carga. Porque: tipo inferido varia entre cargas e quebra junções e comparações a jusante.
44. **DEVE** distinguir ausência de valor (desconhecido), valor vazio e valor "não se aplica", e documentar a regra de cada coluna. Porque: nulo se propaga em cálculos e comparações de forma não intuitiva, e substituir nulo por zero ou texto vazio falsifica agregados.
45. **DEVE** tratar nulo explicitamente em chaves de junção, filtros de negação e agregações. Porque: comparação com nulo nunca é verdadeira, então linhas somem de junções e filtros sem erro.
46. **DEVE** normalizar instantes para um fuso único (UTC) e converter para o fuso de negócio só na apresentação ou em coluna derivada explícita. Porque: misturar fusos produz dias partidos, somas duplicadas ou perdidas na troca de horário. Ver [tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/).
47. **DEVE** guardar valores monetários e quantidades exatas em tipo decimal de precisão fixa, ou em inteiro da menor unidade, nunca em ponto flutuante binário. Porque: o arredondamento de ponto flutuante acumula erro em somas.
48. **DEVERIA** gerar chave substituta de forma determinística, derivada da chave natural (por exemplo, resumo criptográfico da concatenação dos campos com separador e tratamento de nulo), e não de sequência ou aleatório. Usar resumo de 128 bits ou mais e testar a unicidade. Se a chave natural for dado pessoal ou enumerável (documento, telefone, e-mail), derivar do pseudônimo feito com segredo, nunca de resumo sem chave ([pseudonimização](../ciclo-de-vida-dos-dados/13-pseudonimizacao-tokenizacao-e-mascaramento.md)). Em dimensão com histórico, incluir o início de vigência na derivação. Porque: a mesma entrada precisa render a mesma chave em qualquer reexecução, ambiente ou ordem de carga, e resumo sem chave de documento se reverte testando todos os valores possíveis.
49. **DEVE** garantir unicidade e ausência de nulo na chave de cada modelo, e verificá-las por teste. Porque: chave duplicada multiplica linhas em junções e invalida todas as métricas posteriores.
50. **DEVERIA** padronizar texto (espaços, caixa, codificação) e códigos de domínio na preparação. Porque: variações triviais de grafia impedem junção e quebram contagem de distintos.
51. **EVITAR** descartar linha inválida em silêncio. Porque: perda invisível é pior que erro. Direcione para quarentena e registre contagem. Ver [qualidade de dados](./16-qualidade-de-dados.md).

### Dado sensível na transformação

52. **DEVE** decidir e registrar, por conjunto de dados, o ponto da cadeia em que o dado sensível é protegido (antes da carga, na aterrissagem, ou só nas camadas de consumo) e quem pode ler cada zona. Porque: a decisão implícita vira exposição acidental.
53. **DEVE** ter controle de acesso por zona (bruto restrito, tratado e curado mais amplos) quando o dado sensível é carregado bruto. Porque: ELT desloca a proteção para o destino, que precisa então aplicar a mesma política do sistema de origem.
54. **DEVERIA** usar o padrão híbrido para dado sensível: proteger identificadores antes da carga e manter o restante em ELT. A técnica de proteção é tratada em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/). Porque: remove o risco principal sem abrir mão da flexibilidade do restante.
55. **EVITAR** que transformação a jusante recombine dado já protegido com a fonte que o identifica. Porque: reidentificar anula a proteção aplicada antes.

### Testes e contratos na transformação

56. **DEVE** associar a cada modelo testes de unicidade e não nulidade da chave, integridade referencial com os modelos relacionados e valores aceitos para colunas de domínio finito. Porque: são as falhas mais comuns e as mais baratas de detectar. Ver [testes de pipelines de dados](./18-testes-de-pipelines-de-dados.md).
57. **DEVERIA** testar a lógica de modelos complexos com entradas pequenas e saídas esperadas conhecidas. Porque: teste de dado real não prova que a lógica está certa para casos de borda.
58. **DEVERIA** declarar o esquema esperado dos modelos expostos (nomes, tipos, restrições) e falhar a construção quando divergir. Porque: contrato protege o consumidor de mudança acidental. Ver [contratos de dados](./19-contratos-de-dados.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O destino é analítico com computação elástica e a fonte não é sensível em estado bruto | ELT: carregue bruto, transforme no destino | ETL ou híbrido, conforme linhas abaixo |
| Há dado sensível ou regulado que não pode residir bruto no destino | Proteja ou remova o campo antes da carga (ETL leve) e faça o resto em ELT | Carregue bruto em zona restrita com controle de acesso e transforme depois |
| A fonte é legada, formato rígido ou só entrega saída já agregada | ETL na fronteira para adaptar o formato; ELT depois | ELT direto |
| O destino não tem capacidade de computação ou o custo de carregar bruto é proibitivo (borda, enlace estreito, volume enorme de baixo valor) | Filtre, agregue ou converta antes do envio | Carregue bruto |
| A regra de negócio muda com frequência ou é incerta | Carregue bruto e itere a transformação no destino | Fixe a regra num passo anterior só se for estável e simples |
| A fonte não retém histórico e a transformação ocorre antes da carga | Guarde o bruto à parte, imutável, antes de transformar | Basta reextrair da fonte |
| O modelo é leve (renomear, converter tipo) | Visão | Considere tabela |
| O modelo é consultado por ferramenta de consumo ou é pesado e muito reutilizado | Tabela completa | Mantenha visão |
| A reconstrução completa ficou lenta ou cara, e o dado é do tipo evento ou crescimento por acréscimo | Incremental com chave, janela de recálculo e reconstrução completa prevista | Mantenha tabela completa |
| Um incremental resolveria e a plataforma gerencia visão materializada | Visão materializada gerenciada | Incremental próprio |
| A lógica é leve, usada em 1 a 2 modelos, e ninguém a consulta direto | Efêmero | Visão |
| Há dado que chega atrasado | Janela recuada sobre a coluna de chegada ou alteração, com mesclagem por chave ou substituição de partição | Filtro estrito por último valor (aceitável só se o atraso for impossível) |
| A lógica do modelo incremental mudou | Reconstrução completa do modelo e dos dependentes | Nenhuma: incremental não corrige histórico |
| A regra de transformação é repetida em vários modelos | Extrair para um modelo intermediário ou para a preparação | Manter só se o uso for realmente isolado |
| Uma chave natural pode ser nula ou composta | Chave substituta determinística com tratamento explícito de nulo e separador; se for dado pessoal, derivada do pseudônimo (regra 48) | Usar a chave natural se ela é estável, única e não nula |
| A dimensão muda ao longo do tempo e o volume é pequeno | Instantâneo periódico (reprodutível) | Histórico de validade por linha, se o consumo exigir consulta temporal |

> Nota (posição minoritária): parte das fontes de fornecedores trata ETL e ELT como dicotomia e atribui ao ELT menos infraestrutura e custo inicial menor. A posição adotada aqui é a dominante entre as fontes técnicas: o ELT é o padrão para analítica em destino elástico, mas o custo de computação por uso e a exposição de dado bruto exigem controle, e o padrão híbrido é o desfecho comum. A divergência é de ênfase, não de técnica.

> Nota (posição minoritária): a recomendação de instantâneos em vez de histórico por validade (dimensão de variação lenta tipo 2) vem de uma corrente funcional que prioriza reprodutibilidade. A prática dominante em modelagem dimensional mantém o histórico por validade. Use instantâneo quando o volume permite; use histórico por validade quando o consumo exige consulta temporal eficiente e o custo de armazenamento do instantâneo for relevante.

> Nota (posição minoritária): alguns defendem começar já com incremental para dados de evento. A posição dominante é começar simples (visão, depois tabela) e só adotar incremental sob dor medida, pela complexidade extra.

## Checklist

**Ao planejar**

- [ ] Decidi, por conjunto de dados, o que ocorre antes da carga e o que ocorre depois, com a justificativa (custo, governança, dado sensível, flexibilidade).
- [ ] Identifiquei os campos sensíveis e o ponto da cadeia em que são protegidos.
- [ ] O dado bruto é preservado e imutável, ou a fonte comprovadamente retém histórico.
- [ ] A estrutura de camadas está definida: preparação 1 para 1 com a fonte, intermediária, entidades de negócio.
- [ ] Cada modelo tem grão declarado e chave única identificada.
- [ ] A estratégia de materialização inicial de cada modelo é visão, com critério de mudança definido.
- [ ] Todo modelo incremental tem chave, regra de recorte, janela de atraso, estratégia de aplicação e rotina de reconstrução completa.
- [ ] A data lógica da execução entra como parâmetro; nenhuma leitura de relógio dentro dos modelos.
- [ ] Fuso, tipos monetários e política de nulo estão definidos por coluna.
- [ ] A geração de chave substituta é determinística.

**Ao revisar**

- [ ] A camada de preparação só renomeia, converte tipos e faz cálculos mecânicos, sem junção nem agregação.
- [ ] Apenas a camada de preparação lê as fontes declaradas.
- [ ] Nenhuma dependência usa nome físico fixo de tabela.
- [ ] Nenhuma lógica de negócio está duplicada em mais de um modelo.
- [ ] Modelos intermediários não estão expostos ao consumo.
- [ ] Reexecutar qualquer modelo sobre as mesmas entradas dá o mesmo resultado (idempotente, sem duplicata).
- [ ] Não há aleatoriedade, ordem não determinística, "agora" nem efeito externo nas transformações.
- [ ] Os filtros incrementais toleram dado atrasado e não perdem linhas.
- [ ] Junções e filtros tratam nulo explicitamente.
- [ ] Testes de unicidade, não nulidade, integridade referencial e domínio existem para cada modelo exposto.
- [ ] Linhas rejeitadas vão para quarentena com contagem, nunca são descartadas em silêncio.
- [ ] Mudança de lógica em modelo incremental acompanha plano de reconstrução completa.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Transformação pesada com regra de negócio num motor externo, com cópia final já agregada e sem bruto | Carregar o bruto, mover a regra para o destino como modelos versionados, manter fora só o necessário (ETL leve) |
| Dado sensível carregado bruto em zona aberta a todos os analistas | Proteger antes da carga ou restringir a zona; aplicar acesso por camada |
| Nenhuma cópia do bruto; correção de regra exige reextrair da fonte | Preservar bruto imutável e reprocessar a partir dele |
| Modelo final com dezenas de junções e subconsultas aninhadas | Quebrar em modelos intermediários por propósito, cada um testável |
| Preparação com junções e agregações | Mover para intermediária; deixar a preparação 1 para 1 e mecânica |
| Mesma regra copiada em vários modelos, com resultados divergentes | Centralizar em um modelo (preparação ou intermediário) e referenciá-lo |
| Dashboards lendo modelos intermediários | Expor só entidades de negócio e isolar o resto em esquema restrito |
| Cadeia profunda de visões pesadas, consulta lenta | Materializar o ponto caro como tabela ou incremental |
| Tudo começa incremental "por precaução" | Começar visão ou tabela e migrar sob dor medida |
| Incremental com acréscimo sem chave; duplicatas após reexecução | Definir chave única e mesclar ou substituir partição |
| Filtro "maior que o último valor" e linhas atrasadas desaparecem | Recalcular janela recuada, por chegada ou alteração, com mesclagem por chave |
| Incremental filtra pela data de criação; pedido cancelado depois da janela continua "pago" | Filtrar pela partição de carga ou pelo instante de alteração |
| Lógica mudou e o histórico incremental ficou com a regra antiga | Reconstrução completa do modelo e dependentes |
| Modelo lê o relógio do sistema; reprocesso dá resultado diferente | Passar a data lógica como parâmetro |
| Chave substituta por sequência ou aleatória; recarga muda todas as chaves | Chave derivada deterministicamente da chave natural |
| Nulo substituído por zero ou texto vazio sem critério; médias e contagens enviesadas | Preservar nulo, tratar explicitamente por coluna |
| Instantes em fusos mistos; dia partido e somas duplicadas | Normalizar para UTC na preparação |
| Dinheiro em ponto flutuante; centavos divergem | Decimal de precisão fixa ou inteiro da menor unidade |
| Transformação que chama serviço externo ou grava em outro sistema | Isolar efeito em etapa própria, depois da transformação |
| Linhas inválidas filtradas sem registro | Quarentena e contagem de rejeitados |
| Escolha de ETL ou ELT por moda ou por ferramenta já licenciada | Aplicar os critérios da tabela de decisão e registrar a decisão |

## Exemplo agnóstico

Esquema neutro: fonte de pedidos e de itens que mudam depois de criados, carga que pode falhar por até 3 dias, e dado pessoal (documento do cliente) que não pode residir bruto no destino.

**Antes da carga (ETL leve, só o que precisa).**
```text
extrair pedidos(alterados_em = data_logica)     # criados ou modificados; o mesmo para itens
para cada linha:
    documento_protegido = pseudonimo_deterministico(documento_cliente, segredo_do_cofre)
    remover documento_cliente
gravar em zona_bruta/pedidos/particao_carga = data_logica   # substitui a partição inteira
```

**Preparação (1 para 1 com a fonte, visão).**
```sql
-- stg_pedidos : sem junção, sem agregação; a versão mais recente de cada pedido
select
    id                                     as pedido_id,
    cast(cliente_ref as varchar)           as cliente_ref,
    cast(criado_em as timestamp_utc)       as criado_em_utc,
    cast(valor_centavos as bigint)         as valor_centavos,
    coalesce(status, 'desconhecido')       as status,     -- regra documentada
    particao_carga
from bruto.pedidos
manter 1 linha por id, a de maior (modificado_em, particao_carga)
```

**Intermediária (muda o grão, isola lógica, visão ou efêmero).**
```sql
-- int_itens_somados_por_pedido : do grão item para o grão pedido
select pedido_id, sum(quantidade * preco_centavos) as total_itens_centavos
from stg_itens                   -- mesma regra de versão; item removido chega como exclusão lógica
where not excluido
group by pedido_id
```

**Entidade de negócio (tabela incremental, chave, janela de atraso).**
```sql
-- pedidos : grão = 1 linha por pedido
config: materializacao = incremental, chave_unica = pedido_id,
        estrategia = mesclar_por_chave
select
    p.pedido_id,
    p.cliente_ref,
    p.criado_em_utc,
    p.status,
    coalesce(i.total_itens_centavos, 0)    as total_itens_centavos
from stg_pedidos p
left join int_itens_somados_por_pedido i using (pedido_id)
if incremental:
    -- pedidos que chegaram ou mudaram, ou cujos itens mudaram, nas últimas cargas
    where p.pedido_id in (
        select pedido_id from stg_pedidos where particao_carga between data_logica - 3 and data_logica
        union
        select pedido_id from stg_itens   where particao_carga between data_logica - 3 and data_logica)
    -- parada maior que 3 dias: executar cada data_logica perdida
```

**Propriedades verificadas por teste.**
```text
pedidos.pedido_id: unico, nao_nulo
pedidos.cliente_ref: existe em clientes
pedidos.status: dentro de {novo, pago, cancelado, desconhecido}
reexecutar(pedidos, data_logica = D) duas vezes => mesmo estado final
reconstrucao_completa(pedidos) == incremental acumulado (comparação periódica)
```

Observe: nenhuma leitura de relógio; o recorte é pela carga, e não pela criação, então o pedido antigo que mudou de status entra; a janela recua 3 dias e a mesclagem por chave evita duplicata; o modelo sempre grava a versão mais recente, então reexecutar uma data antiga não volta o estado; a mudança de lógica exige reconstrução completa; o único passo anterior à carga é o que protege o dado pessoal.

## Referências

**Livros**

- Joe Reis e Matt Housley, *Fundamentals of Data Engineering*, cap. 8 (Queries, Modeling, and Transformation) — https://oreilly.com/library/view/fundamentals-of-data/9781098108298 (não aberto: citado por conhecimento consolidado; a página da editora respondeu 403 e a prévia do Google Books exigiu verificação) — embasa: transformação como etapa do ciclo de vida, materialização e transformação em lote versus ELT; as regras confirmadas por fontes abertas são a ordem carga-transformação e a materialização.
- Ralph Kimball e Joe Caserta, *The Data Warehouse ETL Toolkit*, caps. de limpeza e conformidade e de entrega (não aberto: citado por conhecimento consolidado; confirmado em parte pela página dos 34 subsistemas, aberta abaixo) — embasa: limpeza, conformação e monitoramento de erros de qualidade como subsistemas de ETL; chaves substitutas e tratamento de erros.
- James Densmore, *Data Pipelines Pocket Reference*, cap. 6 (Transforming Data) — https://www.oreilly.com/library/view/data-pipelines-pocket/9781492087823/ch06.html (não aberto: citado por conhecimento consolidado; a página respondeu 403) — embasa: separação entre transformação não contextual e lógica de negócio, e modelo de recarga completa versus incremental.

**Artigos/papers**

- Nenhum aberto. A fonte técnica mais próxima (Beauchemin) é blog.

**Blogs**

- Maxime Beauchemin, "Functional Data Engineering: a modern paradigm for batch data processing" — https://maximebeauchemin.medium.com/functional-data-engineering-a-modern-paradigm-for-batch-data-processing-2327ec32c42a (o artigo original respondeu 403 e não foi lido). Lido de fato: a página da palestra homônima em https://www.aicouncil.com/blog/functional-data-engineering-a-modern-paradigm-for-batch-data-processing e o resumo em https://matkosoric.github.io/blogs/functional-data-engineering — embasa: tarefa pura sobrescreve a partição inteira de saída, partição como unidade imutável, reprodutibilidade por dado imutável mais lógica versionada, instantâneos em vez de dimensão de variação lenta tipo 2 (posição minoritária). Observação: idempotência e backfill foram inferidos desses resumos, não afirmados explicitamente por eles.
- AtScale, "ETL vs ELT: What's the Difference and How to Choose" — https://www.atscale.com/blog/etl-vs-elt-whats-the-difference-and-how-to-choose/ — embasa: critérios de escolha, governança, dado sensível, custo e abordagem híbrida (fonte de fornecedor).

**Sites/guias de referência**

- Documentação do dbt, "How we structure our dbt projects" (visão geral) — https://docs.getdbt.com/best-practices/how-we-structure/1-guide-overview — embasa: transição de moldado pela fonte para moldado pelo negócio, camadas, modularidade, convenções.
- Documentação do dbt, camada de staging — https://docs.getdbt.com/best-practices/how-we-structure/2-staging — embasa: o que cabe e o que não cabe na camada de preparação, relação 1 para 1 com a fonte, materialização como visão, leitura de fontes só nessa camada.
- Documentação do dbt, camada intermediate — https://docs.getdbt.com/best-practices/how-we-structure/3-intermediate — embasa: simplificação estrutural, mudança de grão, isolamento de lógica, funil do DAG, não expor intermediários.
- Documentação do dbt, Materializations — https://docs.getdbt.com/docs/build/materializations — embasa: visão, tabela, incremental, efêmera e visão materializada; regra de começar por visão.
- Documentação do dbt, Incremental models — https://docs.getdbt.com/docs/build/incremental-models — embasa: filtro de linhas criadas ou modificadas desde a última execução, chave única, estratégias de aplicação, reconstrução completa, mudança de esquema. (A página não trata de dado atrasado; a janela recuada vem de conhecimento consolidado.)
- AWS, "The difference between ETL and ELT" — https://aws.amazon.com/compare/the-difference-between-etl-and-elt — embasa: ordem e local da transformação, dado bruto reutilizável, flexibilidade, conformidade e casos em que ETL ainda se aplica (legado, experimentação, borda).
- Kimball Group, "ETL Architecture: 34 Subsystems" — https://www.kimballgroup.com/data-warehouse-business-intelligence-resources/kimball-techniques/etl-architecture-34-subsystems/ — embasa: agrupamento em extração, limpeza e conformidade, entrega e gerenciamento; monitoramento de erros de qualidade. (A página não detalha chaves substitutas nem auditoria; essas regras vêm do livro citado e de conhecimento consolidado.)
