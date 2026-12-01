---
assunto: escalabilidade-e-performance
topico: metodologias-de-analise-de-desempenho
resumo: Métodos sistemáticos (definição do problema, USE por recurso, RED e sinais dourados por serviço, divisão de tempo, análise de carga, drill-down, ciclo da teoria das restrições) para achar o gargalo sem tentativa e erro e confirmar que a correção funcionou.
quando_ler: ao investigar um sistema lento sem causa conhecida, ao definir o roteiro de diagnóstico de um serviço, ao validar que uma otimização resolveu o gargalo e não apenas o deslocou
relacionados: [escalabilidade-e-performance/01-fundamentos-de-desempenho-e-escalabilidade, escalabilidade-e-performance/02-latencia-percentis-e-cauda, escalabilidade-e-performance/03-leis-de-escalabilidade-e-teoria-de-filas, escalabilidade-e-performance/05-profiling, escalabilidade-e-performance/06-benchmarking-e-medicao-de-desempenho, escalabilidade-e-performance/07-orcamento-de-latencia, escalabilidade-e-performance/24-capacity-planning, escalabilidade-e-performance/26-antipadroes-e-limites-de-escalabilidade, observabilidade-e-operacao, banco-de-dados/10-otimizacao-de-consultas]
---
# Metodologias de análise de desempenho e localização de gargalos

## Conceitos

**Metodologia de desempenho** é um procedimento que diz o que perguntar, em que ordem e quando parar. Existe porque a investigação sem método vira pescaria: o investigador roda as ferramentas que conhece, olha os números que elas mostram e conclui o que o conjunto de ferramentas permite concluir. O método inverte a ordem: primeiro formula perguntas sobre cada componente, depois procura as métricas que respondem a elas. Perguntas sem métrica correspondente viram "incógnitas conhecidas", uma lista explícita do que ainda não se sabe, em vez de pontos cegos invisíveis.

**Gargalo (restrição)** é o recurso ou etapa que limita a vazão ou a latência do sistema como um todo. Todo sistema em carga tem um gargalo dominante; poucos têm mais de dois ou três relevantes ao mesmo tempo. Melhorar qualquer parte que não seja o gargalo não altera o resultado ponta a ponta. Ao ampliar o gargalo, ele deixa de limitar e outro componente assume o papel: o gargalo se desloca. Por isso a análise é um ciclo, não um evento.

**Vocabulário mínimo**

- **Recurso**: componente físico ou lógico que atende trabalho e tem capacidade finita (processador, memória, interface de rede, dispositivo de armazenamento, pool de threads, trava, pool de conexões, descritores de arquivo).
- **Utilização**: fração do tempo em que o recurso esteve ocupado atendendo trabalho (ou fração da capacidade em uso). 100% significa que não aceita mais trabalho.
- **Saturação**: trabalho extra que o recurso não consegue atender, normalmente visível como fila (comprimento da fila ou tempo de espera).
- **Erros**: contagem de eventos de falha do recurso ou do serviço.
- **Taxa (rate)**: requisições por unidade de tempo que um serviço recebe.
- **Duração (duration)**: tempo que as requisições levam, tratado como distribuição, não como média (ver [Latência: distribuições, percentis e cauda](./02-latencia-percentis-e-cauda.md)).

**Duas famílias de métodos, dois pontos de vista**

- **Orientados a recurso** perguntam "esta máquina, disco, rede ou pool está saudável?": método USE (utilização, saturação, erros por recurso).
- **Orientados a serviço/requisição** perguntam "o usuário está sendo bem atendido?": método RED (taxa, erros, duração por serviço) e os quatro sinais dourados (latência, tráfego, erros, saturação). Os sinais dourados equivalem ao RED mais saturação.
- São complementares: o RED reflete a experiência do usuário; o USE reflete a saúde da infraestrutura. Um serviço lento no RED aponta para qual recurso investigar com o USE.

**Os dois eixos de análise**

- **Análise de carga** (de cima para baixo): quem gera a carga, por quê, qual é a carga e como muda no tempo. Pode revelar que o problema é a carga aplicada (cliente com laço de repetição, consulta nova mal formada), não o sistema.
- **Análise de recurso** (de baixo para cima): examina cada recurso e procura limites. Pode revelar que o recurso está subdimensionado ou mal configurado.
- Os dois levam a duas famílias de correção diferentes: reduzir/ajustar a carga, ou aumentar/ajustar o recurso. Sempre decida qual antes de agir.

**Tempo em CPU × fora de CPU.** O tempo decorrido de uma operação em uma thread é a soma do tempo executando em processador (on-CPU) com o tempo fora do processador (off-CPU): bloqueada em I/O, esperando trava, esperando memória, esperando agendamento ou dormindo. Perfilamento por amostragem de processador só enxerga a primeira parcela. Uma operação com 50 s decorridos pode ter 12 s de processador e 38 s esperando armazenamento; otimizar o código executado não tocaria nesses 38 s. A distinção define qual ferramenta usar e para onde olhar (detalhe de ferramentas em [Profiling](./05-profiling/INDICE.md)).

**Análise por estados da thread (TSA).** Divide o tempo de cada thread de interesse em estados exclusivos e investiga o maior primeiro:

- **Executando**: no processador; separa tempo de usuário e de sistema; o caminho quente de código é o alvo.
- **Executável**: pronta, esperando processador; indica saturação de processador, limites impostos por cota ou afinidade.
- **Paginação/troca anônima**: esperando memória residente; indica pressão de memória.
- **Dormindo**: esperando I/O (rede, bloco, leitura de página); investigar chamadas de sistema e o motivo do bloqueio.
- **Trava**: esperando sincronização mantida por outra thread; identificar a trava e por que a aquisição demorou.
- **Ocioso**: esperando trabalho; em geral ignorável, mas indica que a carga aplicada é insuficiente.
Os quatro estados de espera (executável, paginação, dormindo, trava) são os "estados de latência": reduzi-los costuma dar o maior ganho. Atenção: um rótulo como "tempo gasto no componente X" pode esconder tempo executável causado por outro inquilino ou aplicação disputando o mesmo processador.

**Divisão de tempo (análise de latência).** Mede o tempo ponta a ponta de uma operação, divide em componentes síncronos lógicos (cliente, rede, serviço A, serviço B, armazenamento), continua dividindo o componente dominante até localizar a origem e quantifica o ganho esperado se aquele componente fosse corrigido. É a forma operacional do princípio "meça um nível abaixo": para entender o desempenho de um nível, meça também o nível imediatamente inferior, porque o número agregado não explica a si mesmo e bugs de medição só aparecem quando duas camadas são comparadas.

**Teoria das restrições (ciclo de cinco passos).** Origem industrial, aplicável a software: (1) identificar a restrição; (2) explorá-la ao máximo, isto é, garantir que nunca fique ociosa nem desperdice capacidade com trabalho inútil; (3) subordinar o resto do sistema à decisão do passo 2 (as demais etapas não produzem além do que a restrição consome, o que gera filas controladas e proteção em vez de superprodução); (4) elevar a restrição, aumentando sua capacidade; (5) se a restrição foi quebrada, voltar ao passo 1 sem deixar a inércia manter o antigo foco de atenção. O passo 5 é a fonte da regra "o gargalo se desloca".

**Relação com outros tópicos.** Por que a latência explode perto da saturação está em [Leis de escalabilidade e teoria de filas aplicada](./03-leis-de-escalabilidade-e-teoria-de-filas.md). Como medir de forma não enganosa está em [Benchmarking e medição rigorosa de desempenho](./06-benchmarking-e-medicao-de-desempenho.md). Instrumentar métricas, logs e rastros e desenhar painéis é assunto de [observabilidade e operação](../observabilidade-e-operacao/); depurar em produção e gerir incidentes também. Diagnosticar consulta lenta e plano de execução está em [Otimização de consultas](../banco-de-dados/10-otimizacao-de-consultas.md). Este tópico trata de como pensar e em que ordem agir.

## Regras

1. **DEVE** começar por uma declaração do problema, respondendo por escrito: por que se acha que há problema; o sistema já teve bom desempenho; o que mudou (software, hardware, carga, dados, configuração); a degradação pode ser expressa em latência ou tempo de execução; afeta todos ou só um usuário/cliente/região; qual o ambiente (versões, topologia, configuração). Porque: metade dos casos se resolve aqui, e a pergunta "o que mudou" costuma apontar direto para a causa.
2. **DEVE** expressar o problema em latência ou tempo de execução, não só em utilização. Porque: utilização é um indício sobre um recurso; latência é o que o usuário sente e permite quantificar o ganho de uma correção.
3. **DEVE** definir o alvo antes de investigar (percentil, janela, carga de referência, taxa de erros aceitável). Porque: sem alvo não há critério de parada e todo número parece ou bom ou ruim conforme o humor.
4. **DEVE** montar a lista de recursos (processador, memória, rede, armazenamento, controladores, interconexões, e recursos lógicos como pools de threads e de conexões, travas, filas, descritores) e aplicar utilização, saturação e erros a cada um. Porque: a lista evita o ponto cego do "só olho o que a ferramenta mostra".
5. **DEVE** verificar erros primeiro, depois utilização, depois saturação, para cada recurso. Porque: erros são mais rápidos e fáceis de interpretar, e contadores de erro crescendo durante a degradação são pista forte.
6. **DEVE** tratar qualquer saturação não nula como suspeita e utilização perto de 100% como provável gargalo a confirmar com saturação. Porque: saturação (fila) é o que converte demanda em espera.
7. **DEVE** medir utilização em janelas curtas o bastante para revelar rajadas. Porque: média de 5 minutos pode mostrar 60% enquanto o recurso ficou em 100% por segundos seguidos, e é nesses segundos que a latência explode. O mesmo vale para limites de cota impostos por plataforma, que cortam o consumo por janelas de dezenas de milissegundos: média baixa com picos acima da cota gera estrangulamento e latência de cauda.
8. **DEVE** medir cada serviço com taxa, erros e duração (RED), idêntico para todos os serviços, e acrescentar saturação do recurso mais restrito (sinais dourados) nos serviços críticos. Porque: padrão uniforme permite comparar serviços, apontar qual é o sintoma e delegar investigação sem que cada um reinvente métricas.
9. **DEVE** acompanhar latência de requisições bem-sucedidas e falhas separadamente. Porque: falha rápida (conexão recusada) puxa a média para baixo e esconde lentidão real; falha lenta é pior que falha rápida e precisa ser vista.
10. **DEVE** usar distribuição (histograma por faixas, percentis), nunca só média. Porque: média de 100 ms a 1000 req/s é compatível com 1% das requisições levando 5 s; e o percentil 99 de um backend vira a mediana do frontend que o chama em fan-out.
11. **DEVE** separar sintoma de causa: alertar e priorizar pelo sintoma visível ao usuário; usar métricas de causa para diagnosticar. Porque: o que é sintoma para um time é causa para outro (banco lento é sintoma para quem opera o banco e causa para quem opera o frontend).
12. **DEVE** decompor o tempo (em CPU × fora de CPU; ou por estado da thread) antes de escolher a otimização. Porque: otimizar código executado quando 75% do tempo é espera de I/O é esforço sem retorno.
13. **DEVE** caracterizar a carga antes de mexer no sistema: quem (cliente, usuário, tenant, IP, região), por quê (caminho de código que origina), o quê (tipo, tamanho, URL, operação) e como muda no tempo. Porque: frequentemente o problema é a carga, e a correção mais barata é eliminar trabalho desnecessário (ver [Redução de trabalho no caminho da requisição](./10-reducao-de-trabalho-no-caminho-da-requisicao.md)).
14. **DEVE** aplicar drill-down: começar no nível mais alto, detalhar o nível seguinte, escolher a divisão mais interessante, repetir até a causa. Porque: limita o espaço de busca e cada passo é uma pergunta falsificável.
15. **DEVE** formular hipótese, previsão e teste (método científico) e registrar os três. Porque: hipótese sem previsão testável não pode ser refutada e vira opinião.
16. **DEVE** alterar uma variável por vez e medir antes e depois, com a mesma carga e as mesmas condições. Porque: duas mudanças simultâneas tornam a atribuição impossível e permitem que uma anule a outra.
17. **DEVE** estimar o ganho antes de implementar (quanto do tempo total pertence ao componente alvo, speedup máximo = tempo do componente) e só agir se o ganho compensar. Porque: corrigir algo que responde por 3% do tempo entrega no máximo 3%.
18. **DEVE** após cada correção, repetir a medição ponta a ponta e identificar o novo gargalo. Porque: se a vazão ou a latência não melhorou na proporção prevista, o componente corrigido não era o limitante, ou o gargalo se deslocou.
19. **DEVE** parar de otimizar um componente quando ele deixa de ser o limitante, quando o alvo foi atingido ou quando o ganho líquido esperado não paga o custo; retomar só se algo mudar (carga, requisitos, arquitetura). Porque: otimização fora do gargalo é custo de complexidade sem benefício.
20. **DEVE** registrar cada investigação: declaração do problema, hipóteses, testes, resultados, conclusão, estado base. Porque: o registro evita repetir testes, permite revisão por pares e vira baseline para regressões (ver [Prevenção de regressões de desempenho](./25-prevencao-de-regressoes-de-desempenho.md)).
21. **DEVE** medir também o nível abaixo do que se está estudando e confrontar as duas medidas. Porque: o desencontro entre camadas (vazão percebida pelo cliente × vazão interna) revela erro de medição ou comportamento oculto.
22. **DEVERIA** coletar uma linha de base (estado normal) por serviço e recurso. Porque: "está alto" só tem sentido comparado com "como era".
23. **DEVERIA** combinar vários métodos e não insistir em um só quando ele não converge. Porque: cada método ilumina uma classe de problemas; o USE acha gargalos e erros de recurso, mas não acha tudo.
24. **DEVERIA** aplicar USE também a recursos de software (pool de threads: utilização = tempo ocupado, saturação = requisições na fila; trava: utilização = tempo mantida, saturação = threads esperando; pool de conexões e descritores: utilização = em uso, saturação = esperando alocação, erros = falhas de alocação). Porque: em serviços de aplicação, o limitante costuma ser lógico, não físico.
25. **DEVERIA** incluir no resultado do USE o caso negativo (utilização baixa, sem saturação, sem erros). Porque: descartar recursos estreita o espaço de busca.
26. **DEVERIA** limitar o tempo investido em uma hipótese e mudar de método quando ela não renderia. Porque: obstinação em uma pista é desperdício comum.
27. **EVITAR** o antimétodo do poste de luz: escolher ferramentas por familiaridade, rodá-las e olhar por problemas óbvios. Porque: só se vê onde a ferramenta ilumina.
28. **EVITAR** o antimétodo da mudança aleatória: medir base, alterar parâmetro escolhido ao acaso em um sentido, depois no outro, manter o que melhorar, repetir. Porque: demora, pode melhorar por acaso (ruído) e não produz entendimento; deixa ajustes cuja razão ninguém sabe.
29. **EVITAR** o antimétodo de culpar outro: eleger um componente alheio como suspeito e repassar o problema. Porque: sem evidência medida o chamado volta, perde-se tempo de ambos os lados. Antes de escalar, entregue o dado (qual recurso, qual tempo, qual hipótese).
30. **EVITAR** utilizar média ou utilização isolada como prova. Porque: ambas escondem rajadas e cauda.
31. **EVITAR** declarar sucesso por um teste ou execução única, ou pelo melhor resultado entre execuções. Porque: variabilidade e viés de confirmação; reporte o caso comum e a dispersão.
32. **EVITAR** analisar com ferramenta de observação ligada em nível que altera o comportamento (rastreio de todos os eventos de agendamento, por exemplo). Porque: a sobrecarga pode ser maior que o fenômeno; comece com janelas curtas e meça o impacto na vazão e latência.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Não se sabe por onde começar | Declaração do problema, depois USE em todos os recursos e RED nos serviços | Se já há hipótese forte, teste-a pelo método científico |
| Usuários reclamam de lentidão em um serviço | RED do serviço e dos que ele chama; divisão de tempo do caminho crítico | Se só um cliente/tenant, caracterizar a carga daquele cliente |
| Latência sobe sem erros | Verificar saturação (filas, pools, cotas) e percentis altos; estados executável e trava | Se erros sobem junto, olhar recurso com erro crescente primeiro |
| Utilização média baixa mas latência alta | Medir em janela curta; procurar rajadas, estrangulamento por cota, fila em recurso lógico (pool, trava) | Se utilização é alta, confirmar saturação |
| Processador em 100% e fila de executáveis | Análise on-CPU (perfil de caminho quente); reduzir carga ou escalar | Processador ocioso: investigar tempo fora de CPU |
| Muito tempo fora de CPU | Decompor por estado: I/O, trava, memória, executável; seguir o maior | Tempo predominante em execução: perfil de CPU |
| Serviço depende de vários outros | Divisão de tempo ponta a ponta; analisar o filho que domina a cauda | Chamada única: USE no recurso do próprio serviço |
| Correção aplicada, ganho menor que o previsto | Reexecutar medição ponta a ponta e identificar novo limitante (passo 5 do ciclo) | Ganho conforme o previsto: registrar e comparar com o alvo |
| Alvo atingido | Parar, registrar baseline e deixar guarda contra regressão | Alvo não atingido e restrição elevada ainda possível: repetir o ciclo |
| Ganho esperado pequeno frente ao custo | Suspender a otimização | Ganho grande e barato: executar |
| Equipe suspeita de outro time | Coletar evidência (qual recurso, qual métrica, qual intervalo) e entregar com a hipótese | Nunca escalar só com suspeita |
| Precisa avaliar capacidade futura | Passar para [Capacity planning](./24-capacity-planning.md) com a carga caracterizada | Resolver o gargalo atual primeiro |

> Nota (posição minoritária): o método USE foi proposto como atalho para achar gargalos de recurso, e seu autor estima que resolve uma parcela grande dos problemas de servidor com pouco esforço, mas reconhece que não cobre tudo. Abordagens baseadas em latência (método R, divisão de tempo) aproximam-se de achar todos os problemas, mas exigem mais tempo e conhecimento do funcionamento interno do software. O RED é criticado por se concentrar em serviços e deixar a saúde do recurso invisível; por isso a posição dominante é combinar ambos. Outra divergência: a teoria das restrições é descrita como passos sequenciais, e há quem a represente como mapa de decisão com pontos de retorno; o conteúdo dos cinco passos é o mesmo.

> Nota (limite): os sinais dourados e o RED medem o serviço pela fronteira de entrada. Falhas implícitas (resposta 200 com conteúdo errado) só são detectadas por teste ponta a ponta ou protocolo interno.

## Checklist

**Ao planejar**

- [ ] Declaração do problema escrita (sintoma, histórico, mudanças recentes, escopo de afetados, ambiente).
- [ ] Alvo definido em percentil e janela.
- [ ] Lista de recursos físicos e lógicos do caminho crítico montada.
- [ ] Para cada recurso: como medir utilização, saturação e erros; marcar o que não é medível hoje como incógnita conhecida.
- [ ] Para cada serviço: taxa, erros e duração por percentil disponíveis; saturação do recurso mais restrito nos críticos.
- [ ] Janela de medição curta o bastante para rajadas.
- [ ] Linha de base registrada.
- [ ] Decisão explícita: analisar carga, recurso ou ambos.
- [ ] Plano de experimento: uma variável por vez, carga e condições idênticas.
- [ ] Orçamento de sobrecarga da própria observação definido.

**Ao revisar**

- [ ] A investigação seguiu método (não foi poste de luz, mudança aleatória nem culpa externa).
- [ ] Cada hipótese tem previsão e resultado registrados.
- [ ] Tempo foi decomposto em CPU/fora de CPU ou por estado antes de escolher a correção.
- [ ] Cada correção alterou uma variável e teve medição antes/depois, em repetição suficiente para descartar ruído.
- [ ] O ganho observado bate com o ganho estimado; se não, há explicação.
- [ ] O novo gargalo após a correção foi identificado.
- [ ] Critério de parada declarado (alvo atingido ou ganho marginal baixo).
- [ ] Medidas confrontadas com o nível abaixo (cliente × servidor, serviço × recurso).
- [ ] Latência de falhas separada da de sucessos; nenhuma conclusão apoiada em média.
- [ ] Registro final com baseline pronto para guardas de regressão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Painel de utilização média de 5 minutos "verde" e usuários reclamando | Medir em janelas de segundos; olhar saturação e percentis altos |
| Investigação começa pela ferramenta favorita, não pela pergunta | Montar lista de recursos e perguntas (USE) e escolher as métricas depois |
| Parâmetro alterado para cima e para baixo "para ver o que acontece" | Formular hipótese com previsão; testar uma variável por vez |
| "É problema do banco / da rede / do outro time" sem número | Coletar evidência de recurso e tempo; só então encaminhar |
| Várias mudanças aplicadas no mesmo deploy "para garantir" | Separar; medir cada uma; reverter as sem efeito |
| Otimização de código com perfil de processador quando a operação passa a maior parte esperando | Decompor tempo fora de CPU primeiro; seguir o estado dominante |
| Média citada como latência do serviço | Histograma ou percentis; falhas e sucessos separados |
| Melhoria declarada com a melhor execução ("até 3,5 vezes mais rápido") | Reportar mediana, dispersão e caso comum; repetir |
| Gargalo resolvido, mas vazão ponta a ponta quase igual | Reavaliar: o componente não era o limitante ou o limitante mudou; voltar ao passo 1 |
| Seguir otimizando uma etapa já fora do caminho limitante | Aplicar critério de parada; medir contribuição restante |
| Pool, fila ou trava interna sem métricas de utilização e saturação | Instrumentar recursos lógicos como recursos de primeira classe |
| Escalar horizontalmente sem saber o recurso limitante | Identificar recurso saturado antes; escalar muda o gargalo só se for o recurso certo |
| Investigação sem registro; mesma hipótese refeita meses depois | Documentar problema, hipóteses, testes e resultados |
| Alvo definido só ao final ("ficou bom?") | Definir percentil e janela antes de começar |
| Ferramenta de rastreio pesada ligada em produção sem medir o impacto | Janelas curtas, agregação no ponto de coleta, medir a degradação causada |
| Métricas dos serviços diferentes entre si | Padronizar taxa, erros e duração para todos |

## Exemplo agnóstico

Roteiro de investigação, pseudocódigo.

```
procedimento investigar(sintoma):
    # 1. Problema
    ficha = {
        porque_ha_problema, ja_foi_bom, o_que_mudou,
        expresso_em_latencia, quem_e_afetado, ambiente
    }
    alvo = definir(percentil=99, janela="1 min", valor=...)
    base = medir_baseline()

    # 2. Pelo serviço (sintoma): RED
    para cada servico no caminho_critico:
        r = {taxa(servico), erros(servico), duracao_percentis(servico)}
        separar latencia de sucesso e de falha
    suspeito = servico com maior contribuição para a duração total

    # 3. Divisão de tempo
    tempo = dividir(duracao_ponta_a_ponta, [cliente, rede, servicoA, servicoB, armazenamento])
    continuar_dividindo(componente dominante) ate localizar a origem

    # 4. Pelo recurso (causa): USE
    para cada recurso em recursos(suspeito):       # inclui pools, travas, filas, cotas
        se erros(recurso) > 0 e crescendo:         anotar
        se utilizacao(recurso, janela_curta) alta: anotar
        se saturacao(recurso) > 0:                 anotar
        se tudo normal:                            descartar (caso negativo)

    # 5. Tempo gasto processando × esperando
    estados = tempo_por_estado(threads_do_suspeito)
    maior = estado_dominante(estados excluindo ocioso)
    se maior == executando: analisar caminho quente
    se maior em {executavel, paginacao, dormindo, trava}: analisar por que espera

    # 6. Carga
    carga = {quem, por_que, o_que, como_muda}
    se a carga contem trabalho desnecessario: eliminar antes de ampliar recurso

    # 7. Hipótese e experimento
    h = {afirmacao, previsao}
    ganho_estimado = tempo(componente_alvo) / tempo_total
    se ganho_estimado nao compensa: registrar e parar
    aplicar(UMA mudanca)
    depois = medir(mesma carga, mesmas condicoes, repeticoes)
    comparar(depois, base, previsao)

    # 8. Novo ciclo
    se alvo atingido: registrar baseline e parar
    senao: novo_gargalo = repetir passos 2 a 5 (o limitante pode ter mudado)
```

Ciclo de restrições:

```
repetir:
    r = identificar_restricao()           # recurso com saturação / etapa que domina o tempo
    explorar(r)                           # tirar desperdício e ociosidade de r
    subordinar(resto_do_sistema, r)       # nada produz além do que r consome; filas e limites protegem r
    se ainda limita: elevar(r)            # mais capacidade
    ate nao_ser_mais_a_restricao(r)
# se a restrição se rompeu: volte à identificação; o limite agora está em outro lugar
```

## Referências

**Livros**

- Betsy Beyer et al. (org.), *Site Reliability Engineering*, capítulo "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: quatro sinais dourados, latência de sucesso × falha, saturação, sintoma × causa, cauda e histogramas.
- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, 2ª ed., capítulo 2 "Methodology" — https://www.brendangregg.com/systems-performance-2nd-edition-book.html (página de apresentação e lista de capítulos aberta; texto do capítulo não aberto: citado por conhecimento consolidado; o conteúdo equivalente foi confirmado nas páginas do autor listadas abaixo) — embasa: catálogo de metodologias e antimétodos, USE como método de partida.
- Raj Jain, *The Art of Computer Systems Performance Analysis*, capítulo 3 "Common Mistakes and How To Avoid Them" e capítulo 10 "Capacity Planning and Benchmarking" — https://www.cse.wustl.edu/~jain/books/perf_toc.htm (apenas sumário aberto; texto não aberto: citado por conhecimento consolidado) — embasa: abordagem sistemática, erros comuns de avaliação (sem objetivos, metodologia não sistemática, ignorar variabilidade).
- Eliyahu M. Goldratt, *The Goal* (não aberto: citado por conhecimento consolidado; confirmado pela fonte aberta de teoria das restrições abaixo) — embasa: cinco passos de foco e deslocamento da restrição.

**Artigos/papers**

- Nenhum artigo foi aberto diretamente. O artigo de John Ousterhout, "Always Measure One Level Deeper" (Communications of the ACM, 2018), teve o acesso ao texto negado (HTTP 403) e foi usado só pelo resumo secundário listado em Blogs (regra: medir um nível abaixo, confrontar camadas).

**Blogs**

- Tom Wilkie, "The RED Method: how to instrument your services" (Grafana Labs) — https://grafana.com/blog/2018/08/02/the-red-method-how-to-instrument-your-services/ — embasa: definição de RED, complementaridade com USE, relação com os sinais dourados.
- Dan Luu, "The container throttling problem" — https://danluu.com/cgroup-throttling/ — embasa: utilização média baixa escondendo estrangulamento por cota e latência de cauda; histogramas em janela curta; linhas executáveis × cores reservados.
- Henry Zhu, resumo de "Always Measure One Level Deeper" — https://engineered.at/articles/always-measure-one-level-deeper — embasa: medir um nível abaixo, validar medições, desconfiar de médias e do melhor resultado.
- Brendan Gregg, "Off-CPU Analysis" — https://www.brendangregg.com/offcpuanalysis.html — embasa: tempo decorrido = em CPU + fora de CPU, estados bloqueados, limites (tempo ocioso, preempção, cadeias de despertar, sobrecarga).

**Sites/guias de referência**

- Brendan Gregg, "The USE Method" — https://www.brendangregg.com/usemethod.html — embasa: utilização/saturação/erros por recurso, lista de recursos, limiares, caso de média baixa com rajadas, recursos de software, limitações.
- Brendan Gregg, "Performance Methodology" — https://www.brendangregg.com/methodology.html — embasa: antimétodos (poste de luz, mudança aleatória, culpar outro), declaração do problema, método científico, caracterização de carga, drill-down, divisão de tempo, método R, processo de capacity planning.
- Brendan Gregg, "The TSA Method" — https://www.brendangregg.com/tsamethod.html — embasa: seis estados de thread e priorização dos estados de latência.
- Wikipedia, "Theory of constraints" — https://en.wikipedia.org/wiki/Theory_of_constraints — embasa: definição de restrição, passos identificar/explorar/subordinar/elevar e retorno ao passo 1 quando a restrição é quebrada.
