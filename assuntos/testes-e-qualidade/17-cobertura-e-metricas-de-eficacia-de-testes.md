---
assunto: testes-e-qualidade
topico: cobertura-e-metricas-de-eficacia-de-testes
resumo: "Como medir se a suíte protege o sistema: critérios de cobertura e seus limites, cobertura do diff, evidência empírica e métricas de resultado, sem metas numéricas que incentivem testes vazios."
quando_ler: "ao definir limiares de cobertura no pipeline, ao interpretar um relatório de cobertura, ao escolher métricas para avaliar a estratégia de testes ou ao ver testes sem asserção surgindo para bater meta"
relacionados: [testes-e-qualidade/04-tecnicas-de-projeto-de-casos-de-teste, testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/16-testes-de-mutacao, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/20-suite-de-testes-em-escala, testes-e-qualidade/24-code-review, testes-e-qualidade/25-gestao-de-defeitos-e-testes-de-regressao, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes]
---
# Cobertura e métricas de eficácia de testes

## Conceitos

**Cobertura** é a fração de elementos estruturais do código (linhas, ramos, condições, caminhos) executados por uma suíte. Mede **execução**, não **verificação**: uma linha coberta foi percorrida, mas nada garante que alguma asserção teria falhado se ela estivesse errada. Cobertura responde "o que a suíte nunca toca?" e não "o que a suíte garante?".

**Eficácia de uma suíte** é a capacidade de detectar defeitos que importam. Não é observável diretamente. Usam-se aproximações em duas famílias:

- **Proxies internos** (medidos na suíte): cobertura estrutural e escore de mutação (ver [16](./16-testes-de-mutacao.md)). Baratos, rápidos, enganáveis.
- **Métricas de resultado** (medidas no processo): defeitos escapados, taxa de falha de mudança, tempo de feedback, taxa de intermitência. Caras de coletar, atrasadas, mas ligadas ao que se quer de fato.

### Critérios de cobertura e o que garantem

Cada critério exige cobrir um tipo de elemento. Critério A **subsume** B quando satisfazer A garante satisfazer B.

| Critério | Exige | Garante | Deixa passar |
|---|---|---|---|
| Função/método | Cada unidade chamada ao menos uma vez | Que nenhuma unidade está totalmente morta para os testes | Qualquer comportamento interno |
| Linha/instrução | Cada instrução executada | Que o código existe em algum caminho exercitado | Ramos vazios (um `if` sem `else` fica 100% de linhas com um só resultado da condição), combinações de condições |
| Ramo/decisão | Cada decisão avaliada como verdadeira e como falsa | Que ambas as saídas de cada ponto de decisão foram tomadas (subsume instrução, salvo código inalcançável) | Qual condição dentro de uma expressão composta causou o resultado |
| Condição | Cada condição atômica avaliada como verdadeira e como falsa | Que cada operando foi variado | Pode não cobrir ambas as saídas da decisão (condição sozinha não subsume ramo) |
| Condição/decisão | Condição e decisão juntas | Os dois acima | Influência independente de cada condição |
| Condição modificada/decisão (MC/DC) | Cada condição mostrada alterando sozinha o resultado da decisão | Que cada condição é relevante para a decisão | Interações entre decisões distintas, estado, ordem |
| Caminho | Cada sequência possível de ramos | Em tese, todas as combinações de fluxo | Inviável: laços tornam o número de caminhos ilimitado; usa-se subconjunto (caminhos simples, pares de uso de dados) |
| Fluxo de dados | Cada definição de variável alcança seus usos | Que valores produzidos são consumidos | Defeitos que não passam por variáveis rastreadas |

Exemplo da lacuna de linha para condição: a expressão `A ou (B e não C)` está numa linha. Um teste com `A` verdadeiro dá 100% de linha e de instrução, e nunca exercita `B` nem `C`.

### O que nenhum critério estrutural vê

- **Código ausente**: requisito não implementado não tem linha para cobrir. Só critérios baseados em entrada e especificação (ver [04](./04-tecnicas-de-projeto-de-casos-de-teste.md)) encontram essa falta.
- **Asserções fracas ou inexistentes**: o teste executa e não verifica.
- **Dados e combinações**: o mesmo código com outra entrada ou outro estado.
- **Interações com dependências**: contratos, concorrência, tempo, I/O real.
- **Qualidade do oráculo**: o valor esperado pode estar errado.

### Evidência empírica

- Um estudo com 31.000 suítes geradas para cinco sistemas Java (até 724 mil linhas), usando mutação como medida de eficácia, encontrou correlação **moderada a alta** entre cobertura e eficácia quando o tamanho da suíte é ignorado, e **baixa a moderada** quando o tamanho é controlado. Boa parte da relação aparente vem de suítes com mais cobertura terem mais testes. Os critérios mais fortes (decisão, condição modificada) não deram informação adicional sobre a eficácia frente à cobertura de instrução. Conclusão dos autores: cobertura serve para achar código subtestado, mas não deve ser alvo de qualidade. Nos dois sistemas com as suítes maiores e mais completas, a correlação foi a mais fraca, o que sugere que o sinal enfraquece conforme a suíte melhora.
- A prática em larga escala numa grande empresa de software indica que cobertura é útil quando aplicada **ao conjunto de mudanças e à revisão** (cobertura incremental), e não como painel global. Também reporta cobertura calculada sobre cerca de um bilhão de linhas em sete linguagens e levantamento com desenvolvedores sobre utilidade.
- Defesa geral de especialistas: cobertura é detector de lacunas. Se a suíte é fraca de um modo que a cobertura detecta, provavelmente é fraca também de modos que ela não detecta.

> Nota (posição minoritária): estudos anteriores, em programas pequenos ou sintéticos e com suítes que satisfaziam o critério por inteiro, relataram correlação mais forte entre cobertura e detecção de defeitos. Dominante: a correlação não resiste ao controle do tamanho da suíte e a programas reais. Tratar cobertura baixa como sinal forte de risco (ausência de teste não detecta nada) continua válido; o contrário (alta implica boa) não.

## Regras

1. **DEVE** usar cobertura como **detector de lacunas**: inspecionar o código não coberto e decidir, caso a caso, se a ausência preocupa. Porque: o valor da métrica está nos "buracos", não no total.
2. **DEVE** medir e exibir cobertura do **código alterado** (diff/changeset) na revisão. Porque: transforma a métrica em pergunta concreta ("esta mudança tem teste?") com custo baixo de ação.
3. **DEVE** exigir que o teste afirme comportamento observável, não apenas execute o código. Porque: cobertura conta execução; teste sem asserção infla o número sem proteger nada (ver [05](./05-anatomia-de-testes-e-test-smells.md)).
4. **DEVE** tratar cobertura como **condição necessária e nunca suficiente**. Porque: suíte que não toca o código não detecta nada, mas suíte que toca pode não verificar nada.
5. **DEVERIA** medir cobertura a partir de testes pequenos e rápidos (unidade e componente), reportando por camada à parte dos testes amplos. Porque: testes amplos tocam muito código incidentalmente e inflam o número sem verificar cada parte.
6. **DEVERIA** usar limiar como **piso de alarme** (alerta ou bloqueio no diff, queda brusca do total), nunca como meta a atingir. Porque: o limiar vira teto, e a equipe para quando o número é alcançado.
7. **DEVERIA** definir limiar por contexto: mais rígido em código crítico (dinheiro, segurança, regras de domínio), frouxo em código gerado, de configuração e de cola. Piso medido à parte para uma classe de alto risco é legítimo; o caso canônico é todo tratador de erro que protege dados ou recursos exercitado ao menos uma vez com falha injetada (ver [verificação dos caminhos de erro](../erros-e-validacao/22-verificacao-dos-caminhos-de-erro.md)). O que se evita é o número global como meta. Porque: um número único ignora risco e custo de teste, e a média esconde tratadores a 0%.
8. **DEVERIA** complementar cobertura com mutação nas áreas críticas (ver [16](./16-testes-de-mutacao.md)). Porque: mutação mede se a suíte **reage** a defeitos, que é o que cobertura não mede.
9. **DEVERIA** acompanhar ao menos duas métricas de resultado (defeitos escapados e taxa de falha de mudança) junto com tempo de feedback e intermitência. Porque: medem se a estratégia funciona, e não só se a suíte tem volume.
10. **DEVERIA** preferir critério simples (instrução ou ramo) como padrão operacional. Porque: critérios mais fortes custam mais para medir e, em estudo empírico, não acrescentaram informação sobre eficácia; reservar condição modificada/decisão para lógica de decisão crítica ou onde norma exigir.
11. **EVITAR** usar cobertura para comparar equipes, avaliar pessoas ou compor metas de desempenho. Porque: lei de Goodhart: a métrica vira alvo e deixa de medir (testes triviais, exclusões de arquivos, asserções vazias).
12. **EVITAR** meta de 100% e meta única global. Porque: perseguir os últimos pontos custa testes de baixo valor (getters, ramos comprovadamente inalcançáveis) e acoplados à implementação; suspeitar de números próximos a 100%.
13. **EVITAR** excluir código do cálculo para "passar" sem registrar o motivo. Porque: exclusão silenciosa esconde exatamente o que a métrica deveria mostrar.
14. **EVITAR** tratar cobertura baixa como dívida única a pagar em massa. Porque: escrever testes de caracterização só para subir número gera suíte frágil; priorizar por risco e frequência de mudança (ver [12](./12-testes-de-aprovacao-snapshot-e-caracterizacao.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Quer saber o que a suíte ignora | Gerar relatório por arquivo, ordenar por risco e frequência de mudança, revisar lacunas manualmente | Não publicar painel global sem ninguém que o interprete |
| Revisando uma mudança | Exigir cobertura do diff visível na revisão, com limiar de alerta no diff | Se a ferramenta não calcula diff, revisar manualmente se cada ramo novo tem teste |
| Equipe pede "meta de cobertura" | Propor piso de alarme no diff e queda máxima permitida do total, mais revisão das lacunas | Se a organização exige um número global, fixar baixo, publicar como piso e acompanhar mutação e defeitos escapados ao lado |
| Cobertura alta e defeitos escapando | Medir escore de mutação nos módulos afetados e auditar asserções; revisar projeto de casos | Se mutação indica suíte forte, procurar causa fora da suíte (requisito ausente, integração, dados) |
| Cobertura baixa em módulo crítico | Priorizar testes por risco (comportamento de domínio primeiro) | Em módulo estável, sem mudança e sem incidente, aceitar e registrar |
| Lógica de decisão complexa (muitas condições) | Cobrir condição e decisão, ou condição modificada/decisão se o risco justificar | Para lógica simples, ramo basta |
| Teste amplo (integração, ponta a ponta) | Excluir da métrica principal; reportar à parte, se precisar | Se só há testes amplos, tratar cobertura como indicativo grosseiro |
| Código gerado, DTO sem lógica, cola | Excluir com lista explícita e justificada | Se há lógica, cobrir normalmente |
| Quer avaliar a estratégia de testes | Combinar defeitos escapados, taxa de falha de mudança, tempo de feedback, intermitência | Se só dá para escolher uma, escolher defeitos escapados classificados por causa |
| Suíte lenta ou intermitente | Tratar como problema de eficácia (ver [19](./19-testes-flaky.md) e [20](./20-suite-de-testes-em-escala.md)) | Suíte rápida e estável: manter acompanhamento passivo |

> Nota (posição minoritária): normas de segurança de sistemas embarcados críticos exigem critérios fortes (decisão, MC/DC) como evidência de verificação. Nesse contexto a exigência é de conformidade e rastreabilidade, não prova de eficácia; aplicar onde a norma impõe, sem generalizar para sistemas comuns.

## Métricas de resultado

Definições operacionais:

| Métrica | Como calcular | O que sinaliza | Cuidado |
|---|---|---|---|
| Defeitos escapados | Defeitos encontrados após a liberação (produção, cliente) por período ou por mudança, classificados por onde deveriam ter sido pegos | Lacunas reais da estratégia | Depende de registro disciplinado; severidade e origem importam mais que contagem |
| Taxa de falha de mudança | Fração de liberações que causam degradação ou exigem correção imediata (reversão, correção emergencial) | Se a suíte e o pipeline protegem as liberações | Definição de "falha" precisa ser estável; detalhes do pipeline em [entrega-continua](../entrega-continua/) |
| Tempo de feedback | Do commit ao resultado dos testes (local e integração contínua), em percentis | Se a suíte é usada de fato; abaixo de poucos minutos locais e cerca de dezenas de minutos na integração, os desenvolvedores esperam | Médias escondem a cauda; medir p50 e p95 |
| Taxa de intermitência | Execuções de teste que falharam sem defeito ÷ total de execuções de teste; à parte, fração das execuções do estágio vermelhas sem defeito | Confiança no sinal de falha; perto de 1% das execuções de teste a suíte perde valor (a fonte dá o número sem dizer sobre que total; esta é a leitura adotada aqui) | Contar reexecuções automáticas como custo, não como solução (ver [19](./19-testes-flaky.md)) |
| Escape por camada | Defeitos escapados agrupados por nível de teste que deveria tê-los pego | Onde investir (unidade, integração, contrato) | Exige análise de causa raiz de cada escape |
| Tempo de correção de teste quebrado | Do vermelho ao verde | Dono e prioridade da suíte | Pode incentivar apagar testes; observar remoções |
| Falsos alarmes | Falhas que não indicam defeito do produto | Qualidade do oráculo e isolamento | Exige classificação manual inicial |
| Escore de mutação (ver [16](./16-testes-de-mutacao.md)) | Mutantes mortos por mutantes gerados | Capacidade de reagir a defeitos injetados | Caro; aplicar em módulos críticos e no diff |

Critérios de suficiência (de especialista): a suíte basta quando **defeitos raramente escapam** e **ninguém hesita em mudar código por medo de quebrar produção**. Excesso de teste aparece quando tarefas simples exigem alterar muitos testes ou quando dá para remover testes sem perder confiança. Métricas de resultado são indicadores de longo prazo e confundem-se com mudanças de produto e de equipe: ler tendências, não valores pontuais.

## Checklist

**Ao planejar**

- [ ] Definir o propósito da cobertura: detectar lacunas e revisar o diff, não ser meta.
- [ ] Escolher o critério operacional (instrução ou ramo) e registrar por quê; reservar critérios fortes para lógica crítica.
- [ ] Decidir de qual nível de teste a métrica vem (preferir testes pequenos) e como os amplos são reportados.
- [ ] Definir exclusões explícitas (código gerado, cola) em lista versionada com justificativa.
- [ ] Definir limiar como piso de alarme no diff e queda máxima do total, não como meta.
- [ ] Medir à parte a cobertura dos tratadores de erro, com piso próprio.
- [ ] Escolher métricas de resultado (defeitos escapados, falha de mudança, feedback, intermitência) e quem as coleta.
- [ ] Definir classificação de defeitos escapados (onde deveria ter sido pego) desde o início.
- [ ] Planejar mutação nos módulos de maior risco (ver [16](./16-testes-de-mutacao.md)).

**Ao revisar**

- [ ] A cobertura do diff está visível e os ramos novos sem teste foram justificados ou testados?
- [ ] Os testes novos têm asserção sobre comportamento observável, e não só executam o código?
- [ ] Houve queda brusca do total sem explicação?
- [ ] Surgiram exclusões novas de cobertura? Têm motivo registrado?
- [ ] Testes novos parecem escritos para o número (nomes genéricos, asserção trivial, mock de tudo)?
- [ ] Os defeitos escapados do período foram classificados e geraram teste de regressão (ver [25](./25-gestao-de-defeitos-e-testes-de-regressao.md))?
- [ ] A taxa de intermitência e o tempo de feedback estão dentro do acordado?
- [ ] Ninguém usa cobertura para comparar pessoas ou equipes?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Meta global de cobertura (ex.: um número fixo) bloqueando a integração | Trocar por piso de alarme no diff e revisão de lacunas |
| Testes sem asserção, ou com asserção trivial (apenas "não lançou exceção") | Exigir asserção sobre resultado, estado ou efeito; usar mutação para auditar |
| Cobertura sobe e defeitos escapados não caem | Auditar qualidade dos oráculos; medir mutação; revisar projeto de casos |
| Cobertura próxima de 100% por testes de getters e de código trivial | Remover testes de baixo valor; excluir código sem lógica com justificativa |
| Cobertura global alta e blocos de tratamento de erro nunca executados | Piso separado para tratadores, exercitados com falha injetada |
| Painel de cobertura global que ninguém lê | Substituir por cobertura do diff na revisão |
| Cobertura inflada por testes amplos | Medir só testes pequenos para a métrica principal |
| Arquivos excluídos do cálculo para atingir o limiar | Lista de exclusão revisada por pares e com justificativa |
| Prêmio ou punição individual ligado a cobertura | Retirar; usar métricas de resultado em nível de equipe |
| Teste escrito depois, linha a linha, até o relatório ficar verde | Escrever teste por comportamento; usar o relatório só para achar o que faltou |
| Cobertura de ramo alta, mas condições dentro de expressões compostas nunca variadas | Cobrir condição e decisão na lógica crítica |
| Reexecução automática de testes intermitentes para manter o pipeline verde | Tratar a causa e acompanhar a taxa de intermitência (ver [19](./19-testes-flaky.md)) |
| Métrica de resultado que ninguém classifica (defeito escapado sem origem) | Classificar cada escape por camada e causa antes de contar |
| Suíte grande e lenta mantida "pela cobertura" | Podar testes redundantes; medir tempo de feedback (ver [20](./20-suite-de-testes-em-escala.md)) |

## Exemplo agnóstico

Política de cobertura como detector, aplicada no diff, com asserção auditada:

```text
// Gate de revisão (pseudocódigo)
para cada mudança M:
    diff       = linhas_adicionadas_ou_alteradas(M) - exclusões_registradas
    cobertas   = interseção(diff, linhas_executadas_por_testes_pequenos)
    taxa_diff  = |cobertas| / |diff|

    se taxa_diff < PISO_DIFF:                # piso de alarme, ex.: valor acordado pela equipe
        publicar_alerta(M, linhas_não_cobertas = diff - cobertas)
        revisor decide: testar, ou justificar (código trivial/cola)
    se queda(total, base) > QUEDA_MAXIMA:
        bloquear até explicar

// Regra de qualidade do teste, independente do número
para cada teste novo T em M:
    exigir: T contém ao menos uma asserção sobre resultado observável
    em módulos críticos: executar mutação no diff; mutantes sobreviventes viram casos

// Tendência (mensal, por equipe)
relatar: defeitos_escapados por camada, taxa_falha_de_mudança,
         tempo_feedback p50/p95, taxa_intermitência
// nunca: ranking de equipes por cobertura
```

Leitura de lacuna (condição composta):

```text
decisão: ativo e (premium ou não bloqueado)
testes existentes: (ativo=V, premium=V)  e  (ativo=F, premium=V)
resultado: 100% de linha e de ramo (V e F da decisão tomados)
lacuna: "bloqueado" nunca variado; "premium" nunca falso com ativo=V
ação: casos adicionais que variam cada condição isoladamente (condição modificada/decisão)
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright (org.), *Software Engineering at Google*, cap. 11 (Testing Overview), seções Code Coverage e métricas de qualidade de testes — https://abseil.io/resources/swe-book/html/ch11.html — embasa: cobertura mostra linha invocada e não verificação; limiar vira teto; medir cobertura só de testes pequenos; taxa de intermitência (cerca de 0,15% observada, perda de valor perto de 1%).
- Paul Ammann, Jeff Offutt, *Introduction to Software Testing*, 2ª ed., caps. 7 (Graph Coverage) e 8 (Logic Coverage) — https://www.albany.edu/faculty/offutt/softwaretest/contents.html — embasa: estrutura dos critérios (estrutural, fluxo de dados, cobertura ativa de cláusula, subsunção, MUMCUT); somente sumário aberto, conteúdo dos capítulos citado por conhecimento consolidado (não aberto: citado por conhecimento consolidado), cap. 7.2.4 e 8.1.2 a 8.1.4; subsunção e MC/DC confirmados também por material de curso e pelo estudo empírico abaixo.
- Nicole Forsgren, Jez Humble, Gene Kim, *Accelerate* — https://dora.dev/capabilities/test-automation/ — embasa: automação de testes confiável e rápida ligada a desempenho de entrega; suíte pequena e confiável vale mais que grande e desconfiada; feedback em menos de dez minutos; taxa de falha de mudança como métrica de resultado (a página aberta é a da pesquisa associada, não o texto do livro; a definição de taxa de falha de mudança vem do livro, não aberto: citado por conhecimento consolidado, caps. 2 e 4).

**Artigos/papers**

- Laura Inozemtseva, Reid Holmes, *Coverage Is Not Strongly Correlated with Test Suite Effectiveness*, ICSE 2014 — https://cs.ubc.ca/~rtholmes/papers/icse_2014_inozemtseva.pdf — embasa: 31.000 suítes, correlação baixa a moderada com tamanho controlado, critérios fortes sem ganho informativo, cobertura útil para achar subtestado e não como alvo.
- Marko Ivanković et al., *Code Coverage at Google*, ESEC/FSE 2019 (resumo) — https://research.google/pubs/code-coverage-at-google/ — embasa: cobertura acionável quando aplicada a conjuntos de mudança e revisão; cobertura diária em cerca de um bilhão de linhas e sete linguagens; levantamento com desenvolvedores. Só o resumo foi aberto.
- Adrian Colyer, resumo do estudo de Inozemtseva e Holmes — https://blog.acolyer.org/2014/10/21/coverage-is-not-strongly-correlated-with-test-suite-effectiveness/ — embasa: segunda leitura das conclusões (cobertura não distingue testes significativos de triviais).

**Blogs**

- Martin Fowler, *TestCoverage* — https://martinfowler.com/bliki/TestCoverage.html — embasa: cobertura como detector de lacunas, risco de metas obrigatórias, faixa típica de testes pensados (alta, mas suspeitar de perto de 100%), critérios de suficiência por defeitos escapados e confiança para mudar.

**Sites/guias de referência**

- DORA, *Test automation* — https://dora.dev/capabilities/test-automation/ — embasa: testes confiáveis, suíte própria dos desenvolvedores, feedback rápido e tolerância zero a testes intermitentes.
