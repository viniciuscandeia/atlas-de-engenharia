---
assunto: testes-e-qualidade
topico: testes-flaky
resumo: "Como classificar, detectar, medir, isolar, diagnosticar, corrigir e prevenir testes que passam e falham sem mudança de código, preservando a confiança na suíte e o fluxo de entrega."
quando_ler: "ao ver uma falha de CI que some na reexecução, ao definir política de reexecução ou quarentena, ao escrever teste com espera, relógio, aleatoriedade, concorrência ou estado compartilhado, ou ao medir a saúde da suíte"
relacionados: [testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/06-testabilidade, testes-e-qualidade/07-dubles-de-teste, testes-e-qualidade/11-testes-ponta-a-ponta-e-de-aceitacao, testes-e-qualidade/13-dados-de-teste, testes-e-qualidade/14-isolamento-hermeticidade-e-dependencias-externas, testes-e-qualidade/18-testes-de-sistemas-concorrentes-e-distribuidos, testes-e-qualidade/20-suite-de-testes-em-escala, concorrencia-e-estado, entrega-continua]
---
# Testes flaky: não determinismo e intermitência

## Conceitos

**Teste flaky** é um teste que, sobre o mesmo código sob teste, a mesma configuração e os mesmos dados, produz resultados diferentes (passa e falha) em execuções diferentes. A definição operacional é observacional: se foi visto passar e falhar na mesma versão, é flaky. Uma definição mais estreita (só tempo e concorrência) existe na literatura, mas a dominante é a observacional.

**Por que importa.** Um teste serve como sinal: vermelho significa "algo quebrou". Um sinal que falha sem defeito perde informação, e a equipe aprende a ignorar vermelho. Efeitos medidos ou relatados:

- Falso alarme: tempo de depuração gasto em falha que não vem da mudança recente.
- Defeito real mascarado: quem ignora falhas "conhecidas" deixa passar regressões. Em um estudo sobre um navegador de grande porte, builds com falha intermitente tolerada estiveram associados a uma mediana de centenas de relatos de queda em produção, contra dois para builds totalmente verdes. Isso é associação, não prova de causa.
- Custo de escala: com taxa de 0,1% por teste e 10 000 testes por dia, são cerca de 10 investigações diárias. A mesma fonte relata que os testes começam a perder valor perto de 1% de intermitência, sem dizer sobre que total. Aqui, taxa de intermitência é a fração das execuções de teste (um teste, uma vez) que falham sem defeito. Uma grande organização relata taxa em torno de 0,15% e ainda assim milhares de falhas intermitentes por dia, e cerca de 4,5% das falhas diárias de testes atribuídas a flakiness em um levantamento citado na literatura.
- Fluxo de entrega: merges bloqueados, reexecuções de pipeline, relatos de defeito duplicados, fila de integração parada.

**Modelo mental.** Todo resultado de teste é função de: código sob teste, código do teste, dados, ordem e concorrência de execução, tempo, aleatoriedade, rede e serviços externos, estado do ambiente (arquivos, portas, memória, conexões) e capacidade da infraestrutura. Teste determinístico fixa ou controla todas essas entradas. Flakiness é uma entrada não controlada que varia entre execuções. Diagnosticar é achar qual.

**Intermitência não é binária.** Um teste tem uma taxa de falha em uma versão. Um teste que falha 1 vez em 1 000 é flaky tanto quanto o que falha 50%, mas o custo e o método de reprodução diferem.

**Quantas execuções provam alguma coisa.** Com taxa de falha p e execuções independentes, a chance de n verdes seguidos sem correção alguma é (1 − p)^n. Para detectar com confiança 1 − α, n ≥ ln(α) / ln(1 − p): cerca de **3/p** para 95% e 4,6/p para 99%.

| Taxa p | 100 verdes seguidos por acaso | Execuções para 95% |
|---|---|---|
| 10% | menos de 0,01% | 30 |
| 1% | 37% | 300 |
| 0,1% | 90% | 3000 |

Cem execuções só detectam com 95% de confiança taxas a partir de cerca de 3%.

**Efeito no estágio.** Com N testes independentes de taxa p, o estágio fica vermelho sem defeito em 1 − (1 − p)^N das execuções. Com 500 testes, 1% por teste deixa só 0,7% das execuções verdes, e 0,1% por teste deixa 61%. Por isso o orçamento se fixa no estágio, e o limite por teste é aproximadamente orçamento ÷ N: para 1% de falso vermelho com 500 testes, 0,002% por teste. Uma taxa assim não se mede teste a teste (seriam cerca de 150 mil execuções); na prática, mede-se o agregado e o teste sai do gate na primeira divergência confirmada para o mesmo código.

**Taxonomia de causas** (a ordem reflete frequência relatada em estudo empírico de correções: espera assíncrona 45%, concorrência 20%, dependência de ordem 12%, o restante dividido entre as demais):

| Causa | Mecanismo | Sinal típico |
|---|---|---|
| Espera assíncrona | O teste dispara trabalho assíncrono e assume que terminou após atraso fixo, ou verifica antes da conclusão | Falha mais em máquina lenta ou sob carga; passa ao aumentar o atraso |
| Concorrência | Corrida, bloqueio ou ordem de threads ou processos, no teste ou no código de produção | Falha depende de escalonamento; costuma envolver dois fluxos acessando memória compartilhada |
| Ordem e estado compartilhado | Um teste "poluidor" altera estado (memória global, arquivo, tabela, usuário logado) que o "vítima" lê; ou o teste depende de outro ter criado o estado | Passa isolado, falha na suíte; falha ao embaralhar a ordem |
| Tempo e fuso | Leitura do relógio real, virada de dia, mês ou ano, fuso, horário de verão, precisão do relógio | Falha em horário específico, ou em fuso diferente do desenvolvedor |
| Aleatoriedade | Gerador sem semente fixa, ou lógica que não trata todos os valores possíveis (zero, colisão) | Falha rara e sem padrão; colisões de nomes gerados |
| Rede e serviços externos | Chamada a serviço remoto, instabilidade, latência, porta ocupada, soquete mal gerenciado | Falha em lote, por horário, ou por indisponibilidade de terceiros |
| Vazamento de recursos | Conexão, arquivo, memória ou porta não liberados; o limite estoura em algum teste distante do culpado | Falha em testes aleatórios, quase sempre perto do fim da suíte |
| E/S e arquivos | Arquivo aberto e não fechado, diretório temporário compartilhado, dependência do sistema de arquivos | Falha depende de coleta de lixo, de limpeza prévia ou de execução paralela |
| Ponto flutuante e ordem de iteração | Comparação exata de flutuantes, iteração sobre coleção sem ordem definida, serialização com ordem instável | Falha entre plataformas, versões da linguagem ou execuções |
| Infraestrutura | CPU, memória ou disco saturados, nós heterogêneos, imagem de ambiente divergente, limites de tempo agressivos | Falha concentrada em certos nós ou horários; sem relação com o conteúdo do teste |
| Interface gráfica | Renderização, animação, carregamento de recursos, foco | Mais comum nos testes de interface; ver [ponta a ponta](./11-testes-ponta-a-ponta-e-de-aceitacao.md) |

**Fatos empíricos úteis para priorizar:**

- A maioria dos testes flaky (cerca de 78% em um estudo de histórico de correções) já nasce flaky. Verificar na criação é a intervenção mais eficaz.
- Cerca de 96% independem de plataforma: reproduzem em qualquer sistema operacional ou hardware, embora dependam do ambiente (arquivos, tempo, ordem de eventos).
- Flakiness cresce com o tamanho do teste e com o escopo de dependências: testes maiores (binário maior, mais componentes) são mais intermitentes. Testes pequenos de um só processo são os menos afetados.
- Cerca de 24% das correções de testes flaky alteram o código sob teste, e em 94% desses casos corrigem um defeito real nele. Parte da intermitência é defeito de produção.
- Em ordem de dependência, os "vítimas" são a imensa maioria; os "frágeis" (precisam de outro teste antes) são minoria. Cerca de 47% das dependências de ordem envolvem recurso externo (arquivo, banco).

**Fora do escopo deste tópico:** corridas no código de produção (ver [concorrencia-e-estado](../concorrencia-e-estado/)), confiabilidade da infraestrutura de integração contínua (ver [entrega-continua](../entrega-continua/)) e hermeticidade em profundidade (ver [14 isolamento, hermeticidade e dependências externas](./14-isolamento-hermeticidade-e-dependencias-externas.md)). Aqui entram apenas os sintomas e as correções do lado do teste.

## Regras

1. **DEVE** tratar toda falha intermitente como defeito a classificar, não como ruído. Porque: ou é defeito do teste (corrigir) ou defeito do produto (urgente); ignorar por padrão acaba ignorando um defeito real.
2. **DEVE** substituir esperas de duração fixa por espera condicional: aguardar o evento de conclusão (retorno de chamada, sinal, promessa) ou sondar a condição com intervalo curto e limite alto, lançando erro específico de tempo esgotado. Porque: espera longa desperdiça tempo, curta falha em ambiente lento.
3. **DEVE** isolar o estado entre testes: cada teste cria o estado de que precisa e deve passar em qualquer ordem e isolado. Porque: dependência de ordem impede paralelizar, selecionar subconjuntos e diagnosticar.
4. **DEVE** injetar o relógio e a fonte de aleatoriedade em vez de acessá-los diretamente. Porque: o teste passa a controlar a entrada que varia.
5. **DEVE** registrar a semente de toda aleatoriedade usada no teste e imprimi-la quando o teste falhar. Porque: sem semente a falha rara não é reproduzível; com semente, é.
6. **DEVE** garantir que teardown falhe de forma visível. Porque: teardown silencioso deixa estado sujo que quebra outro teste distante.
7. **DEVE** substituir serviços remotos, rede e dependências não controladas por dublês ou fakes nos testes que gateiam o merge, e validar o dublê contra o real por teste de contrato separado e periódico. Porque: remoto varia e a variação não é falha do código ([dublês](./07-dubles-de-teste.md), [hermeticidade](./14-isolamento-hermeticidade-e-dependencias-externas.md)).
8. **DEVE** medir flakiness com dado: taxa de intermitência por teste, por versão, e fração de execuções do estágio vermelhas sem defeito. Porque: sem número não há prioridade, meta nem prova de melhora.
9. **DEVE** dar dono e prazo a todo teste em quarentena e limitar o tamanho da quarentena. Porque: quarentena sem dono vira cemitério e o risco coberto desaparece.
10. **DEVE** registrar toda reexecução automática (teste, tentativa, resultado) e tratar "passou na segunda tentativa" como evento contabilizado. Porque: reexecução silenciosa esconde a taxa real e defeitos de produção intermitentes.
11. **DEVERIA** exigir que teste novo passe repetidamente (centenas de execuções, em ordens variadas e sob carga) antes de entrar no gate de merge, declarando a taxa que esse número detecta (3/n com 95% de confiança). Porque: a maioria nasce flaky, e a detecção na criação é a mais barata; taxas menores passam pelo portão e ficam para a medição contínua.
12. **DEVERIA** embaralhar a ordem de execução dos testes, ao menos em execução periódica fora do gate. Porque: é a forma mais direta de expor dependência de ordem.
13. **DEVERIA** rodar testes novos e suspeitos sob estresse (CPU limitada, paralelismo alto, atrasos injetados). Porque: a maioria das intermitências de espera e de concorrência aparece quando a margem de tempo some.
14. **DEVERIA** limitar a reexecução automática a um número pequeno (uma a três tentativas), restrita a testes cuja causa conhecida é externa ou a falhas de infraestrutura classificadas, e nunca ao conjunto inteiro por padrão. Porque: reexecução cobre custo de engenharia com custo de máquina e mascara defeitos reais.
15. **DEVERIA** preferir testes pequenos (um processo, sem E/S, sem espera) como base da suíte e manter poucos testes grandes. Porque: o escopo menor reduz as fontes de não determinismo ([estratégia de portfólio](./03-estrategia-de-testes-piramide-e-trofeu.md)).
16. **DEVERIA** separar na análise a falha por configuração (sinalizadores, plataforma, nó de execução). Porque: um teste pode ser flaky só em uma configuração.
17. **DEVERIA** automatizar as proibições simples: falhar a análise estática quando o teste lê o relógio real, usa espera fixa ou gerador não semeado. Porque: é mais barato que depurar depois.
18. **EVITAR** remover ou desabilitar teste flaky sem investigar. Porque: ele pode estar cobrindo defeito real, e a correção revela produção quebrada em um quarto dos casos.
19. **EVITAR** aumentar o tempo limite como correção única. Porque: reduz a taxa, não elimina a causa, e alonga a suíte.
20. **EVITAR** depender de ordem de execução, de testes "preparadores" e de dados deixados por outros testes. Porque: ordem não é garantida e muda com a versão do executor.
21. **EVITAR** derivar identificadores ou comportamento do relógio (por exemplo, id por carimbo de tempo). Porque: máquinas mais rápidas geram colisões no mesmo instante.
22. **EVITAR** comparar flutuantes por igualdade exata e confiar em ordem de iteração de coleções não ordenadas. Porque: resultados variam por plataforma e execução; usar tolerância e ordenação explícita.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Teste falhou uma vez e passou na reexecução, causa desconhecida | Registrar a falha como evento de flakiness, abrir item com dono e executar o procedimento de diagnóstico | Se a causa já é conhecida e externa (rede de terceiros), isolar com dublê |
| Teste flaky bloqueia o merge e a correção leva mais que o prazo da quarentena | Mover para quarentena com dono, data-limite e issue, fora do gate | Corrigir na hora se a correção cabe em horas |
| Falha ocorre só na suíte, nunca isolada | Hipótese de ordem ou estado compartilhado: bisseção de ordem e embaralhamento | Se ocorre também isolada, hipótese de tempo, concorrência ou aleatoriedade |
| Falha cresce em máquina lenta ou sob carga | Hipótese de espera fixa ou tempo limite: trocar por espera condicional | Se independe de carga, investigar aleatoriedade e dados |
| Falha em hora, dia ou fuso específicos | Injetar relógio; testar bordas (meia-noite, fim de mês, ano bissexto, mudança de fuso) | Se não correlaciona com tempo, descartar a hipótese |
| Falha aleatória em testes diferentes, perto do fim da execução | Hipótese de vazamento de recurso: reduzir o tamanho do pool de recursos a 1 em teste | Se localizada em um teste, corrigir o teste |
| Falha concentrada em um nó, imagem ou horário de CI | Classificar como infraestrutura; tratar fora do teste ([confiabilidade de CI](../entrega-continua/)) | Se distribuída em todos os nós, voltar às causas do teste |
| Taxa de falha do teste é baixa (<1%) e a causa é desconhecida | Repetir em massa (cerca de 3/p execuções: 300 para 1%, 3000 para 0,1%) com semente registrada, registro detalhado e estresse | Se alta (>10%), 30 repetições bastam |
| Falha parece vir do produto (corrida real, vazamento real) | Tratar como defeito de produção com severidade própria; manter o teste ativo | Se é só defeito de teste, corrigir o teste |
| Reexecução automática está ativa | Contabilizar tentativas, limitar a 1 a 3, relatar "passou com reexecução" | Sem contabilidade, desativar |
| Teste novo | Rodar em laço longo antes de entrar no gate de merge, sabendo que 100 execuções só pegam taxas de cerca de 3% para cima | Se não há infraestrutura, ao menos executar em ordem aleatória e sob estresse em CI noturno |
| Teste em quarentena foi corrigido | Devolver ao gate após 3/p execuções consecutivas verdes, com p medido na entrada e sob o estresse que reproduzia a falha | Se p é desconhecida, medi-la antes; sem isso, verde não prova correção |
| Teste grande (ponta a ponta) é flaky de forma crônica | Reduzir escopo: reescrever como teste menor ou de contrato; manter só caminhos críticos | Se o caminho é crítico, investir em ferramentas de espera e isolamento |

> Nota (posição minoritária): a literatura prefere correção de causa sobre reexecução, e a prática de grandes empresas combina as duas: reexecução limitada para dar vazão ao desenvolvimento enquanto a causa é tratada. Algumas fontes aceitam flakiness residual (na casa de 0,1% a 0,15%) como custo de escala; outras defendem tolerância zero para o que bloqueia o merge. A posição adotada aqui: reexecução só com contabilidade e prazo, e orçamento explícito de falso vermelho por estágio. Há ainda opinião, vinda de comentários de praticantes, de que suítes com taxa muito baixa acham menos defeitos, o que não está estabelecido por dados e não deve guiar a tolerância.

> Nota (posição minoritária): uma fonte classifica "espera assíncrona" como categoria separada de "concorrência" por ser, em geral, violação de ordem entre teste e código sob teste, e não corrida entre threads. Outras agrupam as duas. Este texto mantém separadas porque as correções diferem.

## Checklist

**Ao planejar**

- [ ] Cada estágio que bloqueia merge tem orçamento de falso vermelho (fração das execuções do estágio), com dono, e o limite por teste foi derivado dele.
- [ ] Relógio, aleatoriedade, identificadores e acesso à rede passam por interfaces substituíveis.
- [ ] Existe utilitário padrão de espera condicional (retorno de chamada ou sondagem com limite) e proibição de espera fixa.
- [ ] A estratégia de isolamento de estado está definida (reconstruir por teste, transação revertida, cópia de base pronta) e documentada.
- [ ] Testes novos têm um portão de entrada: repetição longa, ordem aleatória, estresse, e a taxa mínima que ele detecta está escrita.
- [ ] A política de reexecução e a de quarentena (dono, prazo, teto) estão escritas antes da primeira necessidade.
- [ ] Há painel de flakiness e relatório por teste e por configuração.
- [ ] A infraestrutura de execução expõe nó, imagem e carga junto ao resultado, para separar causa do teste de causa do ambiente.

**Ao revisar**

- [ ] Nenhum teste dorme por tempo fixo para esperar resultado.
- [ ] Nenhum teste lê o relógio real nem usa gerador sem semente registrada.
- [ ] O teste passa isolado, em ordem inversa e em ordem aleatória.
- [ ] O teste cria e desfaz todo o estado de que depende, e o teardown falha de forma visível.
- [ ] Nenhuma dependência de rede, serviço externo ou porta fixa no gate de merge.
- [ ] Recursos abertos (arquivos, conexões, portas) são fechados.
- [ ] Comparações de flutuante usam tolerância; coleções sem ordem são ordenadas antes de comparar.
- [ ] Toda correção de flakiness tem causa-raiz registrada no item e, quando couber, tarefa para o produto.
- [ ] Correção de flaky foi confirmada com cerca de 3/p execuções verdes, não com um número fixo.
- [ ] Teste em quarentena tem dono, data-limite e link para a investigação.
- [ ] Reexecução não esconde falha: o relatório mostra tentativas e quais testes só passaram na repetição.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A equipe clica em "reexecutar" por reflexo e o merge segue | Contabilizar reexecuções; classificar a falha; abrir item para todo teste que passou só na segunda tentativa |
| Reexecução automática ligada para toda a suíte, sem registro | Restringir a testes marcados e a falhas de infraestrutura classificadas; relatar a taxa real |
| Pausa fixa de N segundos após iniciar operação assíncrona | Espera condicional com limite alto e erro específico |
| Tempo limite aumentado a cada vez que o teste falha | Trocar a espera por condição; manter limite apenas como rede de segurança |
| Teste só passa se o teste anterior rodou | Eliminar dependência: construir o estado no próprio teste |
| Fixture compartilhada mutável alterada por vários testes | Reconstruir por teste, ou fixture imutável com reversão rígida em teardown |
| Testes que gravam em diretório temporário ou porta com nome fixo | Gerar nome e porta únicos por teste e limpar ao final |
| Quarentena com centenas de testes e sem datas | Teto de tamanho, prazo máximo, dono, revisão semanal; vencido: corrigir ou apagar com justificativa |
| Teste sai da quarentena após 100 verdes e volta a falhar semanas depois | Dimensionar pela taxa original (3/p) e repetir sob o mesmo estresse |
| Limite de "1% por teste" em estágio com centenas de testes | Orçar no estágio e dividir por N |
| Teste desabilitado "temporariamente" há meses | Mesmo tratamento da quarentena; remover ou corrigir |
| Verificação de desempenho em teste funcional com limite de tempo absoluto | Mover para teste de desempenho em ambiente dedicado ([carga](./21-testes-de-carga.md)) |
| Teste de ponta a ponta que atravessa serviços de terceiros | Substituir por dublê com teste de contrato periódico; manter poucos testes reais |
| Dados de teste com datas absolutas que "envelhecem" | Datas relativas a um relógio injetado, ou mover dados e semente do relógio no mesmo commit |
| Geração de aleatoriedade sem semente impressa | Registrar a semente na saída da falha e aceitá-la como parâmetro |
| Falha só em "máquina lenta" tratada como problema de ambiente | Recriar sob estresse local; é quase sempre espera fixa ou corrida de teste |
| Taxa de intermitência não medida | Instrumentar resultados por versão, configuração e nó; calcular taxa e entropia por teste |
| "Já sabemos que esse teste é assim" nas revisões | Registrar o item, dono, prazo; ou excluir do gate |

## Exemplo agnóstico

**1. Espera condicional em vez de pausa fixa.**

```
# ruim
dispararOperacaoAssincrona()
dormir(2s)
afirmar(estado == CONCLUIDO)

# bom
dispararOperacaoAssincrona()
aguardarCondicao(
    condicao = () -> estado == CONCLUIDO,
    intervalo = 20ms,
    limite = 30s,                # alto: só protege contra travamento
    aoEsgotar = lancar ErroDeTempoEsgotado("estado nunca chegou a CONCLUIDO")
)
afirmar(estado == CONCLUIDO)
```

**2. Relógio injetado, com os dois lados da fronteira.**

```
# regra: válida enquanto agora < início do mês seguinte, em UTC (intervalo semiaberto)
teste "assinatura expira ao fim do mês em UTC":
    relogio = RelogioFixo("2024-02-10T12:00:00Z")       # criada no meio do mês, longe da fronteira
    servico = criarServico(relogio)
    assinatura = servico.criarAssinatura(planoMensal)

    relogio.definir("2024-02-29T23:59:59Z")
    afirmar(servico.estaAtiva(assinatura) == verdadeiro)  # pega "já nasce expirada" e fevereiro de 28 dias
    relogio.avancar(1s)
    afirmar(servico.estaAtiva(assinatura) == falso)       # pega "<=", 30 dias corridos e fuso errado
```

Se a regra do negócio for o fuso da conta, a fronteira é o início do mês naquele fuso convertido para instante; diga o fuso no nome do teste. Semântica de validade em [relógio como dependência](../tempo-dinheiro-e-identificadores/05-relogio-como-dependencia.md). Aleatoriedade com semente registrada está no exemplo de [dados de teste](./13-dados-de-teste.md).

**3. Isolamento: cada teste cria seu estado.**

```
antesDeCadaTeste:
    base = criarBaseVaziaOuCopiarBasePronta()
    usuario = criarUsuarioUnico(sufixo = identificadorDoTeste)

depoisDeCadaTeste:
    resultado = limparEstado(base)
    se resultado.falhou: falhar o teste com mensagem explícita   # teardown visível
```

**4. Detecção sistemática em CI (pseudocódigo).**

```
# a) portão de entrada para testes novos
para cada teste novo:
    executar N vezes (ex.: 100) em ordens aleatórias, com CPU limitada
    se qualquer falha: bloquear entrada no gate e abrir item
    # N = 100 detecta com 95% de confiança só taxas >= 3%; as menores ficam para (b) e (c)

# b) execução periódica da suíte em ordem aleatória
para i em 1..K:
    ordem = embaralhar(testes, semente = i)
    resultados[i] = executar(ordem)
para cada teste:
    taxa = falhas / execuções
    se 0 < taxa < 1:
        marcar como intermitente
        # classificar: se passa na ordem original e falha na modificada -> dependente de ordem
        #              senão -> não dependente de ordem (tempo, concorrência, aleatoriedade, rede...)

# c) pontuação por versão (mesmo código, mesma configuração)
p = passou / execuções
entropia = -p*log2(p) - (1-p)*log2(1-p)         # 0 sempre igual; 1 metade e metade
taxaDeAlternancia = transicoes / (execuções - 1)
pontuacao = media_movel_exponencial(entropia, versoes_recentes)
```

**5. Reprodução de falha rara (uma em mil).**

```
1. Reunir evidência da falha original: log, semente, nó, carga, hora, ordem, versão.
2. Repetir o teste isolado em laço com a semente original e registro detalhado.
   Se não falhar, repetir a suíte inteira (alguns testes só falham no contexto).
3. Subir a probabilidade da falha:
   - limitar CPU e memória; aumentar paralelismo; injetar atrasos aleatórios em pontos de sincronização;
   - rodar em máquina mais lenta; variar relógio e fuso; varrer sementes.
4. Escalonar o rigor da repetição: mesmo processo -> processos separados -> ambiente limpo e reiniciado.
5. Bisseção de ordem: reduzir a lista de testes anteriores ao que faz a vítima falhar (acha o poluidor).
6. Hipótese -> mudança mínima -> repetir em massa. Uma correção só vale se a falha não aparecer em cerca de
   3/p repetições sob o mesmo estresse (p = 1/1000 -> 3000), com p medido nessas condições antes da correção.
7. Registrar causa-raiz no item e, se for defeito de produção, abrir tarefa separada.
```

**6. Quarentena com dono e prazo.**

```
registro_quarentena:
    teste, dono, data_entrada, prazo (ex.: 7 dias), issue_de_investigacao, hipótese_de_causa,
    taxa_medida (p) e condições de estresse da medição

politica:
    - quarentena fora do gate de merge, mas com execução contínua e resultado visível
    - teto: no máximo X testes ou Y% da suíte
    - no vencimento: corrigir, ou apagar com justificativa de que o risco está coberto por outro teste
    - saída: 3/p execuções consecutivas verdes (95% de confiança), com p medido na entrada da quarentena
      e sob o mesmo estresse que reproduzia a falha; 100 verdes deixariam voltar 9 em 10 testes de taxa 1/1000 sem correção
    - relatório semanal: entradas, saídas, vencidos, tempo médio de permanência
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 11 "Testing Overview" (seção sobre testes flaky; livro publicado abertamente online pelos autores) — https://abseil.io/resources/swe-book/html/ch11.html — embasa: definição, fontes de não determinismo, taxa de 0,1% e 1%, taxa de cerca de 0,15% na empresa, reexecução como troca de máquina por engenharia, testes pequenos e hermeticidade.
- Gerard Meszaros, *xUnit Test Patterns: Refactoring Test Code* (capítulos sobre Erratic Test e Shared Fixture, "Fresh Fixture") (não aberto: citado por conhecimento consolidado). Embasa: a classificação de testes erráticos por falta de isolamento, fixtures compartilhadas, dependência de ordem e vazamento de recursos, confirmada de forma independente pelo artigo de Fowler e pelo artigo de Luo et al.

**Artigos/papers**

- Qingzhou Luo, Farah Hariri, Lamyaa Eloussi, Darko Marinov, "An Empirical Analysis of Flaky Tests" (FSE 2014) — https://mir.cs.illinois.edu/lamyaa/publications/fse14.pdf — embasa: taxonomia e proporções de causas (espera assíncrona 45%, concorrência 20%, dependência de ordem 12%), 78% já nascem flaky, 96% independem de plataforma, 24% das correções alteram o código sob teste (94% delas corrigem defeito), correções típicas por categoria, vazamento de recursos, rede, tempo, E/S, aleatoriedade e ponto flutuante.
- Owain Parry, Gregory M. Kapfhammer, Michael Hilton, Phil McMinn, "A Survey of Flaky Tests" (ACM TOSEM 31(1), 2021) — https://o-parry.github.io/papers/2021a.pdf — embasa: definição observacional, custos e consequências (falso alarme, defeitos mascarados, associação com quedas em produção), detecção por repetição (cinco tentativas no mesmo processo, em processos separados e em ambiente reiniciado; reexecuções de grandes empresas), tamanho de rajada de falhas (88% revelam em até cinco falhas consecutivas), entropia e taxa de alternância por versão, vítimas e frágeis, detecção por ordem embaralhada.
- Wing Lam et al., "iDFlakies: A Framework for Detecting and Partially Classifying Flaky Tests" (ICST 2019) — consultado apenas por meio da descrição no survey de Parry et al. (URL acima), sem abrir a página própria. Embasa: classificação de dependente de ordem versus não dependente de ordem por reexecução em ordem modificada e original.

**Blogs**

- Martin Fowler, "Eradicating Non-Determinism in Tests" — https://martinfowler.com/articles/nonDeterminism.html — embasa: quarentena com teto e prazo, falta de isolamento e formas de isolar (reconstruir, transações, cópia de base), espera assíncrona por retorno de chamada ou sondagem com limite, dublês e testes de contrato para serviços remotos, injeção de relógio, vazamento de recursos e redução do pool a 1.
- Google Testing Blog, "Where do our flaky tests come from?" (2017) — https://testing.googleblog.com/2017/04/where-do-our-flaky-tests-come-from.html — embasa: correlação entre tamanho do teste e intermitência, causas por temporização relativa e absoluta e aleatoriedade, defeito real em cerca de um em seis casos. Observação: só o bloco de comentários da página (respostas do autor) foi recuperado, não o corpo do artigo; os pontos citados vêm dessas respostas.
- Google Testing Blog, "Flaky Tests at Google and How We Mitigate Them" (2016) — https://testing.googleblog.com/2016/05/flaky-tests-at-google-and-how-we.html — embasa apenas: política de reexecução somente para testes marcados como flaky ou por solicitação, e a ausência de contagem de defeitos mascarados. Observação: só os comentários foram recuperados, não o corpo do artigo.

**Sites/guias de referência**

- Martin Fowler, página de artigos sobre não determinismo — https://martinfowler.com/articles/nonDeterminism.html (a mesma página citada acima).
