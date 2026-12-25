---
assunto: sociotecnico
topico: ciclos-de-feedback-rapido
resumo: "Ciclos de feedback do desenvolvedor (interno e externos): orçamentos de tempo, técnicas para encurtar o ciclo interno, custo de espera e de troca de contexto, e como medir onde o tempo se perde."
quando_ler: "ao projetar a estrutura de um repositório, de um build ou de uma suíte de testes, ao definir o que roda localmente versus no servidor, ou ao diagnosticar lentidão e frustração no desenvolvimento."
relacionados: [sociotecnico/04-carga-cognitiva-de-times, sociotecnico/08-plataforma-interna-como-produto, sociotecnico/13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor, sociotecnico/15-ambiente-de-desenvolvimento-local, sociotecnico/16-onboarding-de-desenvolvedores, sociotecnico/12-trabalho-distribuido-e-comunicacao-assincrona, entrega-continua, testes-e-qualidade]
---
# Ciclos de feedback rápido no desenvolvimento

## Conceitos

**Ciclo de feedback**: intervalo entre uma ação do desenvolvedor (editar, executar, publicar, perguntar) e a informação que diz se a ação foi correta. Todo ciclo tem três propriedades: **duração** (quanto se espera), **frequência** (quantas vezes por dia ocorre) e **qualidade** (o resultado é confiável, claro e acionável?). O custo total de um ciclo é duração média × frequência × número de pessoas que o executam.

**Ciclo interno (inner loop)**: sequência executada dezenas a centenas de vezes por dia na máquina do desenvolvedor: editar, compilar ou interpretar, executar, testar, depurar, observar o resultado. É o ciclo de maior frequência e, por isso, o de maior alavancagem.

**Ciclos externos (outer loops)**: ciclos que dependem de outras pessoas ou sistemas: integração contínua, revisão por pares, validação de integração com outros componentes, validação de requisitos não funcionais, implantação, resposta a dúvida técnica, validação de valor para o usuário. Aqui a perspectiva é de quem espera, não de quem projeta o pipeline.

**Por que existe a técnica**: feedback tardio custa mais por três motivos. (1) O erro foi cometido há tempo e o contexto mental se perdeu; (2) mais código se acumulou sobre o erro, ampliando a busca pela causa; (3) esperar induz troca de tarefa, e a troca tem custo próprio. O oposto também vale: feedback rápido, claro e confiável faz o desenvolvedor executar o ciclo com mais frequência, o que reduz o tamanho de cada passo e, com ele, o risco.

**Fluxo e troca de contexto**: estudos de campo com trabalhadores do conhecimento (inclusive desenvolvedores) mediram que, após uma interrupção, o retorno à tarefa original leva em média cerca de 23 minutos e geralmente passa por outras tarefas intermediárias; cerca de 44% das interrupções são autoinduzidas. O número mede o tempo até retomar, não "recuperação total", e não mede perda de produtividade; use-o como ordem de grandeza, não como constante. Uma espera longa pelo resultado de um ciclo convida a autointerrupção (abrir outra tarefa, ler mensagens), e é aí que o custo se materializa.

**Três dimensões de fricção** (modelo de experiência do desenvolvedor): ciclos de feedback, carga cognitiva e estado de fluxo. Ciclos lentos prejudicam as outras duas: forçam trocar de tarefa (fluxo) e carregar estado mental por mais tempo (carga). Medição de experiência em geral está em [13](./13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md); carga cognitiva de times em [04](./04-carga-cognitiva-de-times.md).

**Fora do escopo** (apontar, não explicar):

- Projeto do pipeline de integração e implantação: [entrega-continua](../entrega-continua/).
- Estratégia de testes e dimensionamento da suíte: [testes-e-qualidade](../testes-e-qualidade/).
- Espera por revisão de código como prática de equipe: [testes-e-qualidade](../testes-e-qualidade/) e [12](./12-trabalho-distribuido-e-comunicacao-assincrona.md) para o lado assíncrono.
- Montagem do ambiente local e onboarding: [15](./15-ambiente-de-desenvolvimento-local.md) e [16](./16-onboarding-de-desenvolvedores.md).

### Orçamentos de tempo por tipo de feedback

Faixas observadas em organizações de alta efetividade versus baixa (metas de referência de um praticante, não padrões universais; calibre pelo contexto):

| Ciclo | Baixa efetividade | Alta efetividade |
|---|---|---|
| Validar que uma mudança local funciona | ~2 min | 5 a 15 s |
| Encontrar a causa raiz de um defeito | 4 a 7 dias | ~1 dia |
| Validar integração de um componente com os demais | 3 dias a 2 semanas | ~2 h |
| Validar requisitos não funcionais de uma mudança | ~3 meses | 1 dia a 1 semana |
| Tornar-se produtivo em um time novo | ~2 meses | ~4 semanas |
| Obter resposta a uma dúvida técnica interna | 1 a 2 semanas | ~30 min |
| Colocar um novo serviço em produção | 2 a 4 meses | ~3 dias |
| Validar que a mudança foi útil ao cliente | 6 meses ou nunca | 1 a 4 semanas |

Orçamento operacional derivado para decisão de projeto (regra prática, ajustar por medição):

| Ciclo | Alvo | Limite de tolerância |
|---|---|---|
| Verificação estática no editor (tipos, sintaxe, estilo) | sob 1 s | 3 s |
| Teste unitário focado na mudança | sob 5 s | 15 s |
| Recarga da aplicação local após edição | sob 5 s | 15 s |
| Teste de componente/integração local seletivo | sob 1 min | 3 min |
| Verificação local pré-envio (rápida) | sob 5 min | 10 min |
| Resultado da integração contínua para a mudança | sob 10 min | 15 min |
| Ambiente de pré-visualização disponível | sob 10 min | 30 min |

Princípio por trás das faixas: abaixo de poucos segundos o desenvolvedor permanece na tarefa; entre dezenas de segundos e poucos minutos ele tende a trocar de atividade; acima de ~10 minutos ele inicia outra tarefa e paga o custo de retorno.

## Regras

1. **DEVE** tratar o ciclo interno como a primeira prioridade de otimização. Porque: sua frequência multiplica qualquer ganho; reduzir um passo de 2 minutos para 15 segundos, devolve cerca de uma hora e meia por dia a quem o repete 50 vezes, e protege o foco.
2. **DEVE** definir um orçamento de tempo explícito para cada ciclo (alvo e limite) e tratar violação como defeito de engenharia. Porque: sem número, a degradação é gradual e ninguém a percebe até o ciclo virar um bloqueio.
3. **DEVE** medir a duração real de cada ciclo (percentis, não só média) antes de otimizar. Porque: a dor percebida muitas vezes não é o gargalo real; o cauda (p90, p95) é o que causa troca de tarefa.
4. **DEVE** tornar a execução seletiva: rodar apenas build e testes afetados pela mudança, com cache de resultados e construção incremental. Porque: o custo de cada ciclo deve crescer com o tamanho da mudança, não com o tamanho do sistema.
5. **DEVE** garantir que o ciclo local e o ciclo do servidor executem as mesmas verificações com o mesmo resultado (mesmas versões de ferramenta, mesmos critérios). Porque: divergência gera "passa local, falha no servidor", que destrói a confiança e adiciona um ciclo externo caro.
6. **DEVE** manter os testes rápidos determinísticos: sem espera por tempo fixo, sem dependência de rede externa, relógio injetável, esperas por sondagem de estado com limite de tempo. Porque: a espera fixa é custo puro e a não determinação gera falhas intermitentes.
7. **DEVE** tratar teste intermitente como defeito de prioridade alta: isolar, corrigir ou remover rapidamente. Porque: com taxa de falsos alarmes da ordem de 1% a confiança na suíte erode e desenvolvedores passam a ignorar vermelhos; mesmo 0,1% sobre dezenas de milhares de execuções diárias gera dezenas de investigações.
8. **DEVE** reportar falhas de forma que apontem a causa (mensagem clara, local exato, passo para reproduzir). Porque: feedback rápido mas ilegível não encurta o ciclo; o tempo se desloca da espera para a interpretação.
9. **DEVE** executar localmente tudo que for barato e determinístico (formatação, análise estática, tipos, testes unitários e de componente, validação de contratos). Porque: o erro encontrado em segundos, no próprio editor, custa uma fração do mesmo erro encontrado minutos depois no servidor.
10. **DEVERIA** reservar para o servidor o que é caro, lento, que exige ambiente compartilhado ou que depende de estado de terceiros (testes de ponta a ponta amplos, desempenho, segurança aprofundada, matriz de plataformas, verificações que exigem credenciais). Porque: forçar isso na máquina local aumenta o ciclo interno sem ganho de confiança proporcional.
11. **DEVERIA** trabalhar em passos pequenos, integrando com frequência à linha principal. Porque: lotes pequenos geram feedback mais cedo, falham de forma mais localizada e tornam a causa óbvia.
12. **DEVERIA** oferecer ambiente de pré-visualização por mudança para validar aparência, integração e comportamento sem esperar por ambiente compartilhado. Porque: encurta o ciclo de validação com revisores e produto, que de outra forma leva dias.
13. **DEVERIA** usar recarga a quente ou reinício parcial em vez de reconstrução e reinício completos, preservando o estado da sessão de desenvolvimento quando possível. Porque: manter o estado evita refazer manualmente o caminho até o ponto em teste.
14. **DEVERIA** estruturar o código em componentes que possam ser construídos e testados de forma independente. Porque: sistemas monolíticos no build tornam impossível a execução seletiva; fronteiras de módulo são o que permite o ciclo curto.
15. **DEVERIA** proteger blocos contínuos de foco (janelas sem reuniões, notificações assíncronas, interrupções de baixa prioridade enfileiradas). Porque: o custo de retomar a tarefa é pago a cada interrupção, e a mesma tarefa fragmentada leva mais tempo.
16. **DEVERIA** tornar visíveis, em painel compartilhado, a duração e a taxa de falha dos ciclos principais. Porque: o que não aparece não é priorizado, e a visibilidade permite agir quando um limite é ultrapassado.
17. **DEVERIA** associar uma responsabilidade clara (time de plataforma ou dono da ferramenta) a cada ciclo compartilhado. Porque: melhorias em ciclos usados por muitos times justificam investimento que nenhum time isolado faria; ver [08](./08-plataforma-interna-como-produto.md).
18. **EVITAR** corrigir lentidão com mais hardware ou paralelismo como primeira resposta. Porque: paralelizar uma suíte com muitos testes lentos mascara o problema e não escala; reduzir trabalho (seletividade, cache, testes mais baixos na pirâmide) tem retorno composto.
19. **EVITAR** reexecução automática de testes como solução para falhas intermitentes sem registrar e tratar a causa. Porque: a repetição economiza tempo imediato mas adia a descoberta do defeito.
20. **EVITAR** processos de aprovação síncronos no caminho do desenvolvedor para o que pode ser garantido por regras automatizadas (limites, verificações de arquitetura, políticas como código). Porque: a espera por aprovação é um ciclo de dias; um guarda-corpo automatizado responde em segundos.
21. **EVITAR** medir produtividade por volume de código ou contagem de funcionalidades e usar medidas de ciclo para ranquear pessoas. Porque: incentiva comportamento ruim e esconde o problema, que é sistêmico (ferramenta, arquitetura, processo), não individual.
22. **EVITAR** esconder o ciclo lento atrás de "executar em segundo plano e avisar depois" sem tempo-alvo. Porque: o aviso tardio chega em outro contexto e o custo de retomada permanece.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O ciclo de validar uma mudança local passa de ~15 s | Diagnosticar o passo dominante (compilação, inicialização, carga de dados, teste) e atacar por ele | Manter e vigiar a medição |
| A compilação completa domina | Construção incremental + cache de artefatos + divisão em módulos independentes | Reduzir o volume de testes por execução |
| A inicialização da aplicação domina | Recarga a quente, carregamento tardio de dependências, dados de teste mínimos | Manter processo vivo entre execuções |
| Os testes dominam | Execução seletiva pelas dependências afetadas; mover verificações para níveis mais baixos | Paralelizar e fragmentar (só após reduzir trabalho) |
| Teste depende de recurso externo lento | Substituto controlado (duplo) no ciclo interno; teste real somente no servidor | Contratos verificados de forma independente |
| A falha do servidor não é reproduzível localmente | Alinhar versões e configuração; tornar o ambiente do servidor reproduzível localmente em um comando | Registrar a diferença como defeito de paridade |
| A verificação demora mais de ~10 min localmente | Enviar ao servidor, mas manter a seleção local rápida (subconjunto afetado) como porta de envio | Rodar na máquina local em segundo plano com notificação |
| A verificação exige ambiente compartilhado, credenciais ou dados sensíveis | Rodar apenas no servidor | Rodar localmente |
| Mudança de aparência ou integração precisa de revisão humana | Ambiente de pré-visualização efêmero por mudança | Ambiente compartilhado com reserva |
| Dúvida técnica fica sem resposta por dias | Documentação pesquisável, portal de serviços e canal de dúvidas com dono | Tornar a dúvida uma tarefa explícita do time dono |
| Tempo de espera percebido é alto mas médias parecem boas | Analisar percentis, fila de espera e horários de pico | Pesquisa com desenvolvedores para localizar o ponto |
| Time grande compartilha a ferramenta lenta | Investir em equipe de plataforma e medir ganho agregado | Resolver localmente com o time dono |
| Surgem muitas interrupções externas | Janelas de foco, canais assíncronos, rotação de plantão para interrupções | Aceitar interrupção apenas para urgência declarada |

> Nota (posição minoritária): parte dos praticantes defende que o ciclo mais importante a encurtar é o de validação com o cliente (valor), e não o ciclo de código, porque acelerar a edição de código que ninguém usa não gera valor. A posição dominante nas fontes consultadas é que ambos são necessários e se reforçam: o ciclo interno rápido viabiliza passos pequenos e entregas frequentes, que por sua vez viabilizam o ciclo de valor curto.

> Nota (posição minoritária): o número de 23 minutos para retomar uma tarefa é popularizado como "tempo de recuperação completo", mas a fonte original mede o tempo médio até a retomada do trabalho interrompido no mesmo dia. Use a ordem de grandeza (minutos, não segundos) e não o valor exato.

## Checklist

**Ao planejar**

- [ ] Os ciclos relevantes foram listados (interno, integração, revisão, implantação, dúvida, valor ao usuário) com dono e meta de duração.
- [ ] Existe uma linha de base medida para cada ciclo, com percentis.
- [ ] O build admite execução incremental e seletiva (módulos com fronteiras e dependências explícitas).
- [ ] A divisão entre verificações locais e de servidor está decidida e escrita, com critério (custo, determinismo, ambiente).
- [ ] O servidor executa as mesmas verificações rápidas que o ambiente local, com as mesmas versões de ferramenta.
- [ ] Os testes rápidos usam relógio injetável e não dependem de rede externa nem de espera fixa.
- [ ] Existe caminho para recarga rápida da aplicação em desenvolvimento, preservando estado quando útil.
- [ ] O mecanismo de ambiente de pré-visualização está definido, com tempo de criação e descarte automático.
- [ ] Há política para testes intermitentes (limite tolerado, quarentena com prazo, dono).
- [ ] Está definida a proteção do foco (janelas sem interrupção, canais assíncronos).

**Ao revisar**

- [ ] A duração dos ciclos principais está dentro do orçamento; violações têm item de trabalho com dono.
- [ ] Uma mudança pequena resulta em trabalho proporcionalmente pequeno (build e testes seletivos funcionam).
- [ ] Falhas locais e de servidor concordam (sem "passa aqui, falha lá" recorrente).
- [ ] Taxa de testes intermitentes está abaixo do limite acordado e não cresce.
- [ ] Mensagens de falha dizem o que quebrou, onde e como reproduzir.
- [ ] Nenhuma verificação lenta foi adicionada ao ciclo local sem decisão registrada.
- [ ] A pesquisa de percepção dos desenvolvedores confirma (ou contradiz) as medições de duração.
- [ ] Nenhuma medida de ciclo é usada para avaliar indivíduos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Desenvolvedores iniciam a compilação e abrem outra atividade enquanto aguardam | Medir e atacar o passo dominante; meta de poucos segundos para o ciclo interno |
| "Só descobrimos no servidor" frequente | Paridade de ferramentas e configuração; trazer verificações baratas para o local |
| Suíte inteira executa a cada mudança pequena | Execução seletiva baseada em dependências e cache |
| Falha intermitente tratada com "rode de novo" | Registrar, isolar, corrigir ou remover; limite de taxa tolerada |
| Suíte noturna quase sempre vermelha | Mover verificações críticas para antes da integração; dividir por dono; restabelecer o verde como regra |
| Ambiente compartilhado de teste disputado em fila | Ambientes efêmeros por mudança |
| Reunião no meio do dia fragmenta a agenda dos desenvolvedores | Agrupar reuniões, definir blocos de foco, usar canais assíncronos |
| Aprovações de arquitetura ou governança por reunião | Guarda-corpos automatizados, critérios claros, revisão assíncrona |
| Dúvida técnica sem resposta por dias; informação espalhada por vários sistemas | Portal de descoberta, documentação próxima ao código, dono de canal |
| Time otimiza o código mas ignora o ciclo de valor | Medir o tempo até o primeiro uso real e fechar o ciclo com o produto |
| Medição baseada em médias | Acompanhar percentis e distribuição por horário |
| Reconstrução total para qualquer alteração | Construção incremental, módulos independentes, cache compartilhado |
| Painéis de duração sem ação associada | Associar limite a alerta e a item de trabalho com dono |
| Pesquisa de satisfação sem dados de duração (ou o inverso) | Combinar percepção (pesquisa) com medição de fluxo de trabalho |

## Exemplo agnóstico

Diagnóstico de onde o tempo é perdido, em pseudocódigo, e porta de envio com seleção local.

```text
# 1. Instrumentar o ciclo interno (medir, não presumir)
para cada execucao do ciclo local:
    registrar {passo, duracao_ms, resultado, mudanca_tamanho, hora}
    passos = [verificacao_estatica, compilacao, inicializacao, teste_afetado, recarga]

# 2. Relatório semanal (por time, não por pessoa)
para cada passo:
    calcular p50, p90, p95 e frequencia_por_dia
    custo_diario = soma(duracao) por pessoa
    se p90 > limite_tolerancia[passo]: abrir item "ciclo acima do orçamento"
ordenar passos por custo_diario descendente    # atacar o primeiro

# 3. Seleção do que rodar na porta de envio local
afetados = grafo_de_dependencias.alcance_reverso(arquivos_alterados)
verificacoes_locais = [formato, tipos, analise_estatica(afetados),
                       testes_unitarios(afetados), validacao_de_contratos(afetados)]
se tempo_estimado(verificacoes_locais) > 5min: avisar e reduzir ao subconjunto minimo
executar em paralelo; falhar rapido na primeira falha, com causa e local

# 4. O servidor repete o mesmo conjunto (paridade) e acrescenta o que só ele pode fazer
verificacoes_servidor = verificacoes_locais
                      + testes_de_ponta_a_ponta_criticos
                      + desempenho + seguranca_aprofundada + matriz_de_plataformas
criar ambiente_pre_visualizacao(mudanca)  se mudanca.tem_interface_ou_integracao
```

Decisão de exemplo: se a média da inicialização = 40 s e frequência = 60 por dia por pessoa, custo = 40 min por pessoa por dia. Reduzir para 5 s devolve ~35 min por pessoa por dia, mais que a maioria das melhorias de teste, e protege o foco. Use a média (ou a soma das durações) para o custo e o percentil alto só para o orçamento: multiplicar o p95 pela frequência infla o ganho.

## Referências

**Livros**

- Titus Winters, Tom Manshreck e Hyrum Wright, *Software Engineering at Google*, cap. 11 (Testing Overview) — https://abseil.io/resources/swe-book/html/ch11.html — embasa: testes rápidos e determinísticos, custo da espera, corrosão de confiança por testes intermitentes (taxa de ~1% como limite de erosão), grandes testes fora do fluxo do desenvolvedor.
- David Farley, *Modern Software Engineering*, cap. 4 e 5 (livro não aberto: citado por conhecimento consolidado; resumo por capítulo aberto em https://dev.to/markadel/modern-software-engineering-chapter-4-8-summary-41fp) — embasa: feedback como base de aprendizagem, ciclos curtos por testes e integração frequente, trabalhar em passos pequenos.
- Nicole Forsgren, Jez Humble e Gene Kim, *Accelerate* (não aberto: citado por conhecimento consolidado; confirmado pelas capacidades listadas em https://dora.dev/capabilities/) — embasa: integração contínua, automação de testes, lotes pequenos e arquitetura de acoplamento fraco como capacidades associadas a desempenho de entrega.

**Artigos/papers**

- Gloria Mark (entrevista) em Gallup Business Journal, "Too Many Interruptions at Work?" — https://news.gallup.com/businessjournal/23146/Too-Many-Interruptions-Work.aspx — embasa: tempo médio de retomada após interrupção (~23 min), ~44% de autointerrupção, trabalho fragmentado em esferas, ressalva de que o estudo não mediu a perda de produtividade.
- Abi Noda, Margaret-Anne Storey, Nicole Forsgren e Michaela Greiler, "DevEx: What Actually Drives Productivity", ACM Queue, 2023 (não aberto: acesso negado, 403; citado por conhecimento consolidado) — embasa: três dimensões da experiência do desenvolvedor (ciclos de feedback, carga cognitiva, estado de fluxo).

**Blogs**

- Tim Cochran, "Maximizing Developer Effectiveness", martinfowler.com — https://martinfowler.com/articles/developer-effectiveness.html — embasa: tabela de ciclos e metas de tempo, micro-ciclos, medição por indicadores de ciclo mais pesquisa, tratar experiência do desenvolvedor como produto, evitar métricas de volume.

**Sites/guias de referência**

- DORA, Capabilities — https://dora.dev/capabilities/ — embasa: integração contínua, automação de testes, lotes pequenos, desenvolvimento baseado no tronco, limites de trabalho em andamento e monitoramento como capacidades de feedback.
