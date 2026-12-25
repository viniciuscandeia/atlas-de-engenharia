---
assunto: testes-e-qualidade
topico: suite-de-testes-em-escala
resumo: "Como manter a suíte rápida, confiável e barata conforme código e time crescem: orçamento de feedback por estágio, paralelização, seleção por impacto, cache, poda e propriedade dos testes."
quando_ler: "ao definir metas de tempo de feedback, quando a suíte passa de poucos minutos, ao adotar paralelização, seleção de testes ou cache, ao decidir apagar ou mover testes, e ao definir quem responde por teste quebrado em base compartilhada"
relacionados: [testes-e-qualidade/02-niveis-e-escopos-de-teste, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/13-dados-de-teste, testes-e-qualidade/14-isolamento-hermeticidade-e-dependencias-externas, testes-e-qualidade/17-cobertura-e-metricas-de-eficacia-de-testes, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/25-gestao-de-defeitos-e-testes-de-regressao, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes, entrega-continua, custo-e-eficiencia, sociotecnico]
---
# Suíte de testes em escala: velocidade, seleção e manutenção

## Conceitos

**Problema de escala.** O custo de rodar todos os testes a cada mudança é o produto de duas grandezas que crescem juntas: a taxa de mudanças e o tamanho da suíte. Se as duas crescem de forma linear, o custo cresce de forma quadrática. Em uma base de código grande e compartilhada, testar cada mudança isoladamente deixa de ser viável, e o tempo entre a mudança e o resultado aumenta. Toda técnica deste tópico ataca um destes fatores: reduzir o custo por execução (paralelizar, cachear, tornar testes hermético-rápidos), reduzir o número de testes por mudança (seleção, priorização, adiamento) ou reduzir o tamanho da suíte (poda, mudança de nível).

**Orçamento de feedback.** Tempo máximo aceitável entre um evento (edição, commit, integração, liberação) e o veredito de um conjunto de testes. É um requisito não funcional da suíte, com dono e com medição, como qualquer meta de latência. Sem orçamento declarado, a suíte só cresce.

**Três famílias de otimização de regressão** (terminologia da literatura):

- **Seleção**: escolher apenas os testes relevantes à mudança. Uma seleção é *segura* quando garante que nenhum teste capaz de revelar falha causada pela mudança fica de fora; é *heurística* ou *preditiva* quando troca essa garantia por custo menor, com taxa de detecção medida.
- **Minimização (redução)**: eliminar testes que não contribuem para um critério (por exemplo, cobertura adicional). É permanente: o teste sai da suíte.
- **Priorização**: ordenar a execução para que os testes com maior chance de falhar rodem primeiro. Não elimina nada; melhora o tempo até a primeira falha.

**Seleção por dependências.** Constrói-se um grafo de dependências entre código e testes. Dada uma mudança, os *testes afetados* são todos os que dependem, direta ou transitivamente, dos arquivos alterados. É conservadora, segura dentro do grafo e barata de calcular, mas tende a selecionar muito: nos dados de uma grande base, de milhões de testes afetados apenas uma fração mínima chegou a falhar alguma vez, e testes distantes da mudança (muitas arestas de dependência) quase nunca revelam falha.

**Seleção preditiva.** Um modelo estatístico, treinado com o histórico de mudanças e resultados de testes, estima a probabilidade de cada teste falhar para uma mudança e executa os mais prováveis. Em produção relatada por uma grande empresa, rodou cerca de um terço dos testes afetados por dependência, cortou o custo de infraestrutura de teste pela metade e manteve mais de 99,9% das mudanças defeituosas detectadas e mais de 95% das falhas individuais reportadas.

**Lotes (adiamento).** Em vez de testar cada mudança, agrupam-se mudanças consecutivas e roda-se cada teste afetado uma vez por lote, contra o último estado. O custo cai, mas a falha passa a ter vários suspeitos, o que exige localização automática do culpado (busca binária entre as mudanças do lote).

**Pré-integração e pós-integração.** Pré-integração (*presubmit*) é o que precisa passar antes de a mudança entrar na linha principal; pós-integração (*postsubmit*) é o que roda depois. A divisão se faz por velocidade e confiabilidade, não por tipo de teste. Quase tudo que passa na pré-integração passa também na pós (relato: 95% ou mais); a pós-integração é a última linha de detecção e auxilia na localização.

**Tamanho de teste.** Classificação por recursos consumidos, independente do escopo: pequeno (um processo, sem espera, sem I/O bloqueante), médio (vários processos ou threads na mesma máquina, sem rede externa) e grande (várias máquinas). Testes maiores tendem a ser mais intermitentes e mais lentos; o tamanho é a alavanca principal para decidir em que estágio o teste roda. Ver [níveis e escopos](./02-niveis-e-escopos-de-teste.md).

**Saúde da suíte.** Conjunto de indicadores acompanhados ao longo do tempo: tempo de feedback por estágio (mediana e cauda), taxa de falha por causa não relacionada à mudança, tempo para consertar teste quebrado, custo computacional por mudança, proporção de testes que nunca falham, tamanho da fila.

Este tópico não cobre o desenho do pipeline e dos estágios de entrega (ver [entrega contínua](../entrega-continua/)), a experiência do desenvolvedor e o ambiente local (ver [sociotecnico](../sociotecnico/)), a causa e o tratamento da intermitência (ver [testes flaky](./19-testes-flaky.md)) nem o custo de infraestrutura em geral (ver [custo e eficiência](../custo-e-eficiencia/)).

## Regras

1. **DEVE** declarar um orçamento de feedback por estágio, com número e dono. Referência de ponto de partida: edição e verificação local em segundos; estágio de commit (testes pequenos mais análise estática) em poucos minutos, na faixa de até cerca de 10; pré-integração completa na ordem de 10 a 15 minutos; estágios amplos e lentos em minutos a horas, fora do caminho de integração. Porque: o que não tem orçamento é violado em silêncio, e feedback lento muda comportamento (lotes grandes de mudança, integração menos frequente, testes ignorados).
2. **DEVE** medir o tempo de feedback real em percentis (mediana, p90, p99) e incluir o tempo de fila e de infraestrutura, não só o de execução dos testes. Porque: o sofrimento do desenvolvedor está na cauda e a fila domina quando a infraestrutura satura.
3. **DEVE** tratar estouro de orçamento como defeito a corrigir, com ação definida: otimizar, paralelizar, mover estágio ou apagar. Porque: sem gatilho de ação, o limite vira sugestão.
4. **DEVE** manter na pré-integração apenas testes rápidos e confiáveis, em geral pequenos e herméticos; testes lentos, instáveis ou grandes vão para a pós-integração. Porque: um teste lento ou intermitente bloqueia todos os autores, um teste ruim na pós-integração incomoda poucos.
5. **DEVE** exigir isolamento antes de paralelizar: cada teste cria e destrói o próprio estado, não depende de ordem, não compartilha banco, arquivo, porta ou relógio com outro. Porque: paralelismo expõe dependências ocultas como falhas intermitentes que parecem do teste, não da paralelização. Ver [isolamento e hermeticidade](./14-isolamento-hermeticidade-e-dependencias-externas.md) e [dados de teste](./13-dados-de-teste.md).
6. **DEVE** particionar a suíte por tempo medido, não por contagem de testes ou por diretório: distribuir testes pelos trabalhadores de modo que todos terminem juntos, usando duração histórica. Porque: a partição por contagem deixa um trabalhador lento determinar o tempo total.
7. **DEVE** tornar cada unidade de partição pequena o bastante (granularidade de teste, não de pacote inteiro) para balancear carga, e aplicar prazo máximo por teste. Porque: um teste de várias dezenas de minutos define o piso do tempo total, qualquer que seja o paralelismo.
8. **DEVE** substituir esperas por tempo fixo por espera ativa de condição com prazo limite. Porque: espera fixa é a causa mais comum de lentidão evitável e também de intermitência.
9. **DEVE** preservar a rastreabilidade ao agrupar mudanças em lotes ou selecionar testes: a falha precisa apontar a mudança culpada, ou o conjunto pequeno de suspeitas, automaticamente. Porque: sem isso, o ganho de custo se paga em horas de depuração humana.
10. **DEVE** começar a seleção por impacto com a técnica segura (grafo de dependências) antes de qualquer modelo preditivo, e exigir da seleção preditiva medição contínua da taxa de detecção contra a execução completa de referência. Porque: o grafo dá a linha de base correta e barata; o preditivo troca garantia por custo e só é aceitável com a perda medida.
11. **DEVE** continuar a executar a suíte completa (por lote, por tempo ou em ciclo periódico) quando usar seleção que não é segura. Porque: a seleção perde falhas que só a execução completa recupera, e o modelo precisa de dados novos para não degradar.
12. **DEVE** usar a regra "um teste é falha da mudança" apenas depois de excluir intermitência: ao coletar dados de treino ou ao decidir culpado, reexecutar falhas para separar regressão real de ruído. Porque: modelos e localização de culpado treinados em ruído apontam mudanças inocentes. Ver [testes flaky](./19-testes-flaky.md).
13. **DEVE** definir propriedade explícita de cada teste: a equipe dona do código testado é dona do teste. Porque: teste sem dono apodrece, e quem não é dono não tem contexto para consertar.
14. **DEVE** tornar a regra de quebra inequívoca em base compartilhada: a mudança que quebra teste de outra equipe é de responsabilidade do autor da mudança (consertar ou reverter), com a equipe dona do teste dando apoio, e a reversão rápida é o primeiro recurso. Porque: se o dono do teste precisa correr atrás de quem quebrou, o custo recai sobre o inocente.
15. **DEVE** manter a linha principal verde: falha na linha principal é tratada como incidente com responsável de plantão rotativo, reversão automática quando a confiança no culpado for alta e meta de conserto em minutos. Porque: suíte habitualmente vermelha ensina todos a ignorar a cor.
16. **DEVERIA** adotar cache de resultados de teste por entrada: dado o mesmo código, dependências, configuração e ambiente declarados, o resultado anterior é reutilizado em vez de reexecutado. Porque: a maior parte das execuções repete exatamente entradas já testadas.
17. **DEVERIA** permitir cache de resultados somente para testes herméticos e determinísticos, com todas as entradas declaradas (arquivos, variáveis de ambiente, dados, versão do ambiente). Porque: teste que lê entrada não declarada devolve resultado velho e mascara regressão.
18. **DEVERIA** usar priorização para ordenar a execução dentro de um estágio: primeiro testes que falharam recentemente, testes mais próximos da mudança no grafo, testes com histórico de revelar falha, testes baratos antes dos caros. Porque: o tempo até a primeira falha cai sem perder nenhuma verificação.
19. **DEVERIA** usar um critério multiobjetivo ao escolher subconjunto para execução local ou pré-integração: cobertura de dependências da mudança, histórico de falhas revelado e tempo de execução, juntos. Porque: otimizar só cobertura e tempo, sem histórico de falhas, escolhe testes que nunca falham.
20. **DEVERIA** executar testes de longa duração e de maior escopo em cadência periódica (a cada intervalo de horas) e não por mudança, usando busca do culpado ao falhar. Porque: reduz o conjunto de suspeitos por ciclo sem inviabilizar o custo.
21. **DEVERIA** podar a suíte com política regular: testes que nunca falharam em um período longo e cujo comportamento é coberto por testes de nível inferior são candidatos a remoção ou rebaixamento. Porque: cada teste é custo permanente de execução, manutenção e ruído, e testes redundantes dão falsa confiança.
22. **DEVERIA** empurrar cada verificação para o menor nível que a detecte: se um teste amplo acha defeito que nenhum teste menor acha, escrever o teste menor e então avaliar o amplo. Porque: níveis menores são mais rápidos, mais estáveis e localizam melhor a causa. Ver [estratégia de portfólio](./03-estrategia-de-testes-piramide-e-trofeu.md).
23. **DEVERIA** acompanhar a saúde da suíte em painel com tendência e limites de alerta, revisado em cadência fixa pelo grupo responsável. Porque: a degradação é gradual e só aparece em série temporal.
24. **DEVERIA** repassar ao autor, antes da integração, sinais de risco da mudança (arquivo muito modificado por muitas pessoas, área de alto histórico de falha), para que ele rode mais testes, peça revisão mais atenta ou acrescente testes. Porque: arquivos tocados por três ou mais pessoas em curto período quebram claramente mais.
25. **DEVERIA** exibir o resultado de modo acionável: causa provável, link para logs, histórico do teste, indicação de intermitência conhecida. Porque: o custo de entender uma falha é parte do custo da suíte.
26. **DEVERIA** manter lista de testes com falha conhecida suprimidos com defeito associado e limpeza automática da marca quando o defeito for fechado. Porque: suprimir sem rastro vira esquecimento; manter vermelho vira cegueira.
27. **EVITAR** perseguir cobertura como meta numérica fixa para justificar crescimento da suíte. Porque: cobertura mede execução, não verificação, e incentiva testes caros de baixo valor. Ver [cobertura e métricas de eficácia](./17-cobertura-e-metricas-de-eficacia-de-testes.md).
28. **EVITAR** reexecução automática de falhas como solução permanente para intermitência. Porque: esconde o defeito, multiplica custo e adia a correção da causa.
29. **EVITAR** resolver suíte lenta apenas comprando mais máquinas. Porque: o custo cresce de forma proporcional ao crescimento da suíte, o paralelismo tem piso (o teste mais longo) e o problema real (testes grandes demais, esperas, falta de hermeticidade) permanece.
30. **EVITAR** compartilhar banco, serviço ou ambiente persistente entre testes paralelos sem isolamento por teste ou por execução. Porque: causa interferência cruzada e falhas irreproduzíveis.
31. **EVITAR** apagar teste por tempo de execução alto sem antes verificar o que ele protege. Porque: lentidão é razão para mover ou reescrever; apagar é para teste sem valor.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Estágio de commit passou do orçamento | Medir por teste; paralelizar com partição por duração; mover o teste mais lento para estágio posterior; reescrever em nível menor | Manter e continuar medindo |
| Suíte já está dentro do orçamento, mas cresce | Fixar alerta de tendência (por exemplo, 80% do orçamento) e política de poda | Agir só quando estourar (tarde demais) |
| Tempo total é dominado por poucos testes longos | Quebrar o teste, dividir em unidades menores ou rebaixar de nível | Aumentar paralelismo (não ajuda: piso é o teste mais longo) |
| Testes não são isolados e quebram em paralelo | Tornar cada teste dono do próprio estado (banco, porta, diretório, relógio) antes de paralelizar | Rodar em série e aceitar o custo; não paralelizar com estado compartilhado |
| Base grande, dependências de build explícitas e confiáveis | Seleção por impacto via grafo de dependências | Executar suíte completa por lote |
| Seleção por dependência ainda dispara testes demais e há histórico suficiente de resultados | Adicionar seleção preditiva sobre o conjunto afetado, com medição contínua de detecção e execução completa periódica | Manter só o grafo e adotar lotes e cache |
| Não há grafo confiável de dependências | Priorização por histórico e proximidade; cache de resultados; lotes | Suíte completa na pós-integração com poda |
| Taxa de mudanças inviabiliza testar cada uma | Agrupar em lotes por tempo e recursos, com localização automática do culpado | Testar cada mudança, se o custo for tolerável |
| Teste lento ou instável bloqueia a integração | Mover para pós-integração; abrir defeito; definir prazo para voltar ou ser removido | Manter bloqueando (aceitável só se for rápido e estável) |
| Teste nunca falhou em longo período e há cobertura inferior | Rebaixar de nível ou apagar, registrando o motivo | Manter se protege risco crítico sem cobertura equivalente |
| Teste amplo achou defeito que nenhum teste menor achou | Escrever o teste menor que reproduz o defeito | Manter o amplo como está |
| Teste falha com frequência por causa não relacionada à mudança | Reexecutar para classificar; tratar como intermitência ([flaky](./19-testes-flaky.md)); retirar da pré-integração | Manter, se a falha for sempre real |
| Teste quebrado sem dono claro | Atribuir pelo código testado; se não houver dono, propor remoção | Deixar ao plantão da linha principal |
| Mudança de equipe A quebra teste da equipe B | Autor da mudança conserta ou reverte; equipe B colabora | Equipe B conserta se o teste estava errado |
| Resultado de teste é puro (entradas declaradas, hermético) | Cachear por hash das entradas | Não cachear; reexecutar sempre |
| Equipe pequena, suíte rápida | Manter simples: suíte completa por mudança, medir tempo | Não adotar seleção nem cache antes da dor existir |

> Nota (posição minoritária): parte da literatura de teste de regressão defende selecionar por cobertura estática ou dinâmica de código para obter seleção segura em nível de arquivo ou método. Em bases muito grandes, multilíngue e com alta taxa de mudança, relatos industriais apontam essa abordagem como inviável (custo de instrumentação, relatórios que ficam obsoletos, ausência de matriz confiável de falhas por teste) e adotam dependências de build mais sinais empíricos ou aprendizado. Adote cobertura apenas quando houver instrumentação barata e uniforme.

> Nota (posição minoritária): alguns autores defendem não paralelizar nem otimizar, e sim reduzir a suíte aos poucos testes de maior valor. As fontes dominantes combinam as duas: poda e rebaixamento de nível para reduzir o conjunto, paralelização e cache para reduzir o custo do que resta.

> Nota: os números citados (orçamentos de minutos, taxas de intermitência, proporção de testes que nunca falham) vêm de empresas de grande escala e de guias de entrega contínua. Trate-os como ponto de partida e calibre com os dados da própria suíte.

## Checklist

**Ao planejar**

- [ ] Existe orçamento de feedback numérico por estágio (local, commit, pré-integração, pós-integração, liberação) com dono?
- [ ] Os testes estão classificados por tamanho (pequeno, médio, grande) e cada tamanho tem estágio-alvo?
- [ ] A pré-integração contém apenas testes rápidos e confiáveis?
- [ ] Antes de paralelizar, há isolamento: estado por teste, sem ordem, sem recurso compartilhado (portas, diretórios, banco, relógio)?
- [ ] A partição entre trabalhadores usa duração histórica e há prazo máximo por teste?
- [ ] A infraestrutura reporta tempo de fila separado do tempo de execução?
- [ ] Definiu-se a estratégia de seleção (suíte completa, grafo de dependências, preditivo) e a rede de segurança (execução completa periódica)?
- [ ] Em caso de lote ou seleção, a localização automática do culpado existe?
- [ ] O cache de resultados exige entradas declaradas e ambiente versionado?
- [ ] A propriedade de cada teste está registrada (equipe, e como encontrá-la)?
- [ ] A regra de quebra entre equipes está escrita (quem conserta, prazos, reversão)?
- [ ] Há política de poda e de rebaixamento de nível, com critérios e cadência?
- [ ] Os indicadores de saúde da suíte e seus limites de alerta estão definidos?

**Ao revisar**

- [ ] O tempo de feedback de cada estágio está dentro do orçamento nos percentis combinados?
- [ ] O teste novo é pequeno o bastante para o estágio onde será colocado, e é hermético?
- [ ] O teste novo usa espera ativa e não espera fixa?
- [ ] O teste novo cria e limpa seu estado e funciona em ordem aleatória e em paralelo?
- [ ] Se o teste é amplo, existe teste de nível inferior para a mesma regra, ou o amplo é a única proteção?
- [ ] Teste lento ou instável proposto para a pré-integração foi recusado ou justificado com prazo?
- [ ] A seleção por impacto, se usada, foi medida contra a execução completa (falhas perdidas)?
- [ ] Testes suprimidos têm defeito e prazo?
- [ ] Testes que nunca falharam foram revisados na última rodada de poda?
- [ ] A linha principal está verde e o tempo de conserto está dentro da meta?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Suíte forma "sorvete": poucos testes pequenos e muitos amplos; tempo de feedback em dezenas de minutos ou horas | Reequilibrar o portfólio; rebaixar de nível; escrever testes menores a cada falha achada em teste amplo |
| Pré-integração cresce até esgotar o orçamento e ninguém sabe quando passou | Orçamento com alerta de tendência e regra de estouro |
| Desenvolvedores integram menos vezes e em lotes maiores por medo da espera | Reduzir tempo de feedback; separar estágio rápido; priorizar |
| Paralelização produz falhas novas "aleatórias" | Cada teste isolado; descobrir e remover estado compartilhado antes de ampliar o paralelismo |
| Um trabalhador termina muito depois dos outros | Partição por duração; dividir testes grandes; prazo máximo por teste |
| Mais máquinas, mesmo tempo total | Atacar o teste mais longo e a espera fixa; reduzir arranque de sistema inteiro por teste |
| Cada teste sobe sistema completo e espera com pausas fixas | Substituir por dublê rápido ou ambiente hermético; espera ativa com prazo |
| Reexecução automática mascara falha em um grande percentual de execuções | Medir intermitência por teste, tirar da pré-integração e corrigir causa |
| Seleção por impacto deixa passar regressões que a suíte completa pegaria | Medir perda; voltar ao conjunto afetado completo; execução completa periódica; revisar o grafo |
| Cache devolve verde para teste que deveria falhar | Declarar todas as entradas; marcar teste como não cacheável quando lê estado externo |
| Testes que "nunca falham" ocupam grande parte do tempo | Rodar com menor frequência, rebaixar de nível ou remover, após verificar cobertura inferior |
| Teste de alto nível mantido por cima de teste de nível inferior que cobre o mesmo comportamento | Apagar o amplo (viés de custo afundado não justifica mantê-lo) |
| Teste quebrado há dias sem dono | Atribuir pelo código testado; propor remoção com prazo |
| Equipe dona do teste corre atrás de quem quebrou | Autor da mudança responde: consertar ou reverter |
| Linha principal vermelha por horas e ninguém age | Plantão da linha principal; reversão automática ou rápida; meta de conserto em minutos |
| Testes suprimidos sem defeito associado, acumulando | Suprimir só com defeito e limpar a marca quando o defeito fechar |
| Meta de cobertura numérica puxa testes inúteis para cima | Substituir por indicadores de eficácia e de custo ([cobertura](./17-cobertura-e-metricas-de-eficacia-de-testes.md)) |
| Seleção preditiva treinada com resultados de testes intermitentes | Reexecutar falhas ao coletar dados; excluir ruído do treino; retreinar periodicamente |
| Um teste de ponta a ponta substitui toda a cobertura de uma regra | Uma verificação por regra no nível mais baixo; amplo apenas para fluxo crítico ([ponta a ponta](./11-testes-ponta-a-ponta-e-de-aceitacao.md)) |
| Aquisição de ferramenta de teste vira solução de lentidão | Medir, diagnosticar causa, só então investir; ver [antipadrões e critérios](./26-antipadroes-e-criterios-de-escolha-em-testes.md) |

## Exemplo agnóstico

Pseudocódigo de um escalonador de pré-integração com seleção por dependência, priorização, cache e partição por duração. Nomes são ilustrativos.

```
# Entrada: mudança C (lista de arquivos), estado do repositório, orçamento B (segundos)

função planejar_execução(C):
    afetados = testes_que_dependem_transitivamente_de(C.arquivos)     # seleção segura

    # remover testes cujo resultado já é conhecido para as mesmas entradas
    a_executar = []
    para t em afetados:
        chave = hash(t.código, t.dependências_declaradas, t.dados, t.ambiente_versionado)
        se t.cacheável e cache.tem(chave):
            registrar(t, cache.resultado(chave))
        senão:
            a_executar.adicionar(t)

    # pré-integração só aceita testes pequenos e não suspeitos de intermitência
    pre = filtrar(a_executar, t -> t.tamanho == PEQUENO e t.taxa_intermitência < LIMITE)   # LIMITE = orçamento do estágio / nº de testes
    pos = a_executar - pre                                            # vão para pós-integração

    # priorização: mais provável de falhar e mais barato primeiro
    ordenar(pre, chave = (-t.falhou_recentemente,
                           t.distância_no_grafo(C.arquivos),
                           -t.taxa_histórica_de_falha,
                           t.duração_mediana))

    return pre, pos

função executar(pre, trabalhadores):
    lotes = particionar_por_duração(pre, n = trabalhadores)           # balanceia soma das durações
    resultados = executar_em_paralelo(lotes, prazo_por_teste = P)     # cada teste com estado próprio
    para r em resultados com falha:
        r2 = reexecutar(r.teste, vezes = K)                           # separar regressão de ruído
        se r2 inconsistente: marcar_intermitente(r.teste)             # não bloqueia; abre defeito
        senão: bloquear_integração(C, r)
    gravar_cache(resultados_determinísticos)
    medir(tempo_fila, tempo_execução, tempo_total) e comparar com B

# Rede de segurança e saúde (periódico, fora do caminho da integração)
a cada ciclo T:
    executar suíte_completa(estado_atual)
    para cada falha nova sem pré-integração correspondente:
        registrar_perda_de_seleção(teste, mudança)                    # alimenta a taxa de detecção
        localizar_culpado_por_busca_binária(mudanças_desde_último_verde)
    revisar indicadores: tempo p50/p90/p99 por estágio, % ruído, tempo de conserto,
                         custo por mudança, % testes que nunca falham em N meses
    propor_poda(testes sem falha em N meses e com cobertura em nível inferior)
```

Esquema de indicadores de saúde (neutro):

```
indicador                          cadência    alerta
tempo_feedback_commit_p90          por dia     > 80% do orçamento
tempo_feedback_preintegração_p90   por dia     > 80% do orçamento
taxa_intermitência                 por semana  > limite; execuções de teste que falham sem defeito /
                                               execuções de teste (perto de 1% a suíte já perde valor)
falso_vermelho_do_estágio          por semana  > orçamento (ex.: 1% das execuções do estágio);
                                               1 - (1 - taxa)^N com N testes independentes
tempo_médio_para_consertar_verde   por semana  > meta (minutos)
custo_computacional_por_mudança    por semana  tendência de alta
testes_sem_falha_em_N_meses        por mês     > limite -> rodada de poda
testes_sem_dono                    por mês     > 0
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 11 (Testing Overview) — https://abseil.io/resources/swe-book/html/ch11.html — embasa: tamanhos de teste (pequeno, médio, grande), pré-integração só com testes rápidos e confiáveis, lentidão por espera fixa, ordem de grandeza de intermitência e de proporção de portfólio.
- Titus Winters, Tom Manshreck, Hyrum Wright (orgs.), *Software Engineering at Google*, cap. 23 (Continuous Integration) — https://abseil.io/resources/swe-book/html/ch23.html — embasa: divisão pré e pós-integração, lotes e localização de culpado, linha principal verde, plantão de build, testes herméticos para acelerar a pré-integração, suspensão de testes com defeito associado.
- Jez Humble, David Farley, *Continuous Delivery*, estágio de commit e pipeline em estágios (resumo oficial do autor) — https://continuousdelivery.com/implementing/patterns/ — embasa: estágio de commit otimizado para poucos minutos, estágios sucessivos mais amplos, ninguém integra sobre estágio de commit quebrado.

**Artigos/papers**

- Atif Memon et al., *Taming Google-Scale Continuous Testing*, ICSE-SEIP 2017 — https://web.eecs.umich.edu/~xwangsd/courses/w23/readings/googletest.pdf (texto lido por extração local) e https://research.google/pubs/taming-google-scale-continuous-testing/ (resumo) — embasa: custo quadrático de testar cada mudança, lotes por marcos, seleção por reverse dependency, proporção ínfima de testes que falham, distância no grafo, sinais de risco como arquivos modificados por três ou mais pessoas.
- Shin Yoo, Robert Nilsson, Mark Harman, *Faster Fault Finding at Google Using Multi Objective Regression Test Optimisation*, FSE 2011 industry track — https://coinse.github.io/publications/pdfs/Yoo2011kx.pdf — embasa: definições de seleção, minimização e priorização; otimização multiobjetivo (cobertura de dependências, histórico de falhas, tempo); redução de 33% a 82% do tempo de regressão local mantendo detecção. Observação: o survey sugerido (Yoo e Harman, STVR 2012) não pôde ser aberto (acesso negado); as definições vêm deste artigo dos mesmos autores.
- Mateusz Machalica et al., *Predictive Test Selection*, ICSE-SEIP 2019 — https://research.facebook.com/publications/predictive-test-selection/ — embasa: seleção preditiva, custo de infraestrutura reduzido pela metade, mais de 95% das falhas e mais de 99,9% das mudanças defeituosas detectadas (apenas o resumo foi lido; o PDF integral não foi aberto).

**Blogs**

- Engineering at Meta, *Predictive test selection* (2018) — https://engineering.fb.com/2018/11/21/developer-tools/predictive-test-selection/ — embasa: modelo treinado sobre histórico, cerca de um terço dos testes afetados executados, retreino periódico, reexecução agressiva para lidar com intermitência nos dados, limites da análise estática de impacto.
- Martin Fowler, *The Practical Test Pyramid* — https://martinfowler.com/articles/practical-test-pyramid.html — embasa: estágios definidos por velocidade e escopo, empurrar testes para baixo na pirâmide, apagar testes redundantes de nível alto, custo de cada teste.
- Martin Fowler, *Test Pyramid* — https://martinfowler.com/bliki/TestPyramid.html — embasa: testes de alto nível são lentos, frágeis e mais sujeitos a não determinismo.
- Google Testing Blog, *Where do our flaky tests come from?* — https://testing.googleblog.com/2017/04/where-do-our-flaky-tests-come-from.html — embasa: testes maiores tendem a ser mais intermitentes.

**Sites/guias de referência**

- DORA, capacidade *Test automation* — https://dora.dev/capabilities/test-automation/ — embasa: desenvolvedores como autores e mantenedores principais dos testes, feedback em menos de dez minutos, testes instáveis não toleráveis.
- Nicole Forsgren, Jez Humble, Gene Kim, *Accelerate* — não aberto como livro; a pesquisa que o sustenta é resumida na página acima (não aberto: citado por conhecimento consolidado, cap. 4, "Technical Practices", sobre automação de testes confiável e propriedade pelos desenvolvedores; confirmado pela fonte aberta DORA).
