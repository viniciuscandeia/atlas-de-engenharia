---
assunto: sistemas-distribuidos-e-consistencia
topico: metodos-formais-para-protocolos-distribuidos
resumo: Como especificar e verificar o desenho de protocolos concorrentes/distribuídos com modelos de estados e verificação exaustiva limitada, e como simulação determinística e checagem de históricos cobrem a lacuna até o código.
quando_ler: ao desenhar ou alterar replicação, eleição, consenso, commit, associação ao grupo, protocolo de reconfiguração ou qualquer algoritmo com intercalação de falhas; ao decidir se um desenho justifica especificação formal; ao planejar como verificar que uma implementação respeita um modelo de consistência.
relacionados: [sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos, sistemas-distribuidos-e-consistencia/06-modelos-de-consistencia, sistemas-distribuidos-e-consistencia/09-quoruns, sistemas-distribuidos-e-consistencia/12-consenso-e-maquina-de-estados-replicada, sistemas-distribuidos-e-consistencia/13-commit-atomico-e-transacoes-distribuidas, sistemas-distribuidos-e-consistencia/23-escolha-de-garantias-e-antipadroes, testes-e-qualidade, resiliencia-e-tolerancia-a-falhas]
---
# Métodos formais para protocolos distribuídos

## Conceitos

**Problema.** Defeitos sutis de protocolos distribuídos são defeitos de *desenho*: o código implementa fielmente um desenho que não trata uma combinação rara de eventos (falha, reinício, mensagem atrasada, duplicada ou reordenada, intercalada com outro processamento). Testes de código não alcançam essas combinações porque o número de estados alcançáveis é astronômico e a intuição humana subestima a probabilidade de combinações "raras" em escala de milhões de requisições. Revisão de desenho em prosa não ajuda: é ambígua, omite falha parcial e a granularidade da atomicidade.

**Especificação formal como "pseudocódigo exaustivamente testável".** Uma especificação descreve o conjunto de todos os *comportamentos* (sequências de estados) legais de um sistema abstrato. Ela tem quatro partes:

1. **Estado**: variáveis que descrevem o que importa (mensagens em trânsito, log de cada réplica, quem é líder, termo/época).
2. **Estado inicial**: predicado sobre as variáveis.
3. **Ações (transições)**: relações entre estado atual e próximo, cada uma com uma pré-condição (habilitação) e um efeito. Concorrência é a escolha não determinística de qual ação habilitada ocorre. A ação define o que é atômico.
4. **Propriedades**: o que deve valer em todo comportamento.

A mesma linguagem descreve o desenho (o "como") e a propriedade desejada (o "o quê"); propriedades ocupam níveis altos de abstração, algoritmos níveis médios, código e hardware níveis baixos. Exemplo de notação com essa filosofia: TLA+ (ver Referências); a variante em estilo de pseudocódigo imperativo (traduzida automaticamente para a notação de transições) costuma ser a porta de entrada.

**Ambiente também é modelado.** Falhas são ações do ambiente: perda, duplicação e reordenação de mensagem, queda e reinício de processo (com ou sem perda de estado volátil), partição, falha de disco, ação de operador. Premissas de que o sistema depende ("se o canal não falhou, a mensagem é entregue") são escritas explicitamente. Isso inverte o raciocínio: em vez de "o que pode dar errado?" (intuição, para na combinação que ninguém imaginou), pergunta-se "o que precisa dar certo?" e deixa-se o verificador explorar toda intercalação.

**Segurança e progresso.**

- **Segurança (safety)**: "nada de ruim acontece". Violável por um prefixo finito do comportamento. Ex.: nenhum dado confirmado é perdido; dois líderes nunca existem no mesmo termo; dois nós nunca decidem valores diferentes.
- **Invariante**: propriedade de estado que vale em *todo* estado alcançável. É a forma mais comum de segurança e a mais barata de verificar. Toda propriedade de estado "sempre P" é invariante; nem toda segurança é invariante (ex.: "sempre existe algum servidor online" exige olhar sequências).
- **Progresso (liveness)**: "algo bom eventualmente acontece". Só é violável por um comportamento infinito. Ex.: toda requisição recebida é eventualmente respondida ("p leva a q"); o sistema eventualmente estabiliza com um líder ("eventualmente, para sempre, existe líder").
- **Equidade (fairness)**: como a notação admite passos que não mudam nada (*stuttering*), todo comportamento pode "travar para sempre" e invalidar qualquer propriedade de progresso. Progresso só é verificável sob premissa de equidade: *fraca* (ação continuamente habilitada acaba ocorrendo) ou *forte* (ação habilitada intermitentemente acaba ocorrendo). A premissa de equidade é a versão formal da premissa de sincronia parcial/detecção de falha (ver [Modelos de sistema](./01-modelos-de-sistema-e-limites-teoricos.md)).

**Verificação de modelos (model checking).** Um verificador enumera os estados alcançáveis de uma instância *finita* da especificação (ex.: 3 réplicas, 2 valores, no máximo 4 mensagens em trânsito) e checa invariantes em cada estado e propriedades temporais em cada ciclo. Se encontra violação, devolve um **contraexemplo**: a sequência de estados do inicial até o estado ruim. Não é prova para todos os tamanhos; é verificação exaustiva dentro de limites. O argumento de confiança é a hipótese do "escopo pequeno": a maioria dos defeitos de desenho aparece com poucas réplicas, poucos valores e poucas falhas. Provas mecanizadas para parâmetros ilimitados existem, mas ficam fora deste tópico.

**Técnicas complementares de verificação da implementação.** O modelo verifica o desenho, não o código. Duas técnicas específicas de consistência reduzem a lacuna:

- **Simulação determinística**: o código real roda sob um ambiente simulado (tempo, rede, disco, aleatoriedade) em um único fio de execução controlado por uma semente. Falhas são injetadas segundo a semente; qualquer execução com defeito é reproduzida exatamente com a mesma semente.
- **Checagem de históricos**: registra-se o histórico de operações dos clientes (invocação, resposta, falha, tempo esgotado) e verifica-se se existe uma ordem legal que respeite um modelo de consistência. Operação com tempo esgotado tem efeito desconhecido: fica aberta e concorrente com todas as posteriores até o fim do histórico. Contá-la como falha acusa violação que não houve; descartá-la esconde a causa de uma leitura. Para linearizabilidade, o problema geral é NP-completo e explode com concorrência e registradores; para isolamento transacional, pode-se inferir um grafo de dependências entre transações e procurar ciclos em tempo linear se as operações do teste forem escolhidas de modo a revelar a ordem de versões.

## Regras

1. **DEVE** especificar formalmente um protocolo quando um defeito de desenho puder causar perda ou corrupção de dados confirmados, violação de contrato de consistência, ou for irreversível/caro de corrigir em produção, e a lógica envolver concorrência com falhas (replicação, eleição, reconfiguração, commit, associação ao grupo, protocolos de bloqueio sem trava). Porque: é a classe de defeito que teste e revisão não encontram e que o verificador encontra em segundos.
2. **DEVE** escrever as propriedades antes (ou junto) do desenho: invariantes de segurança primeiro, progresso depois. Porque: sem propriedade, o verificador só detecta travamento; o valor está em declarar "o que precisa dar certo".
3. **DEVE** modelar o ambiente adversário (perda, duplicação, reordenação, reinício, partição) como ações explícitas e registrar cada premissa de ambiente. Porque: protocolo "correto" no caminho feliz é a regra; defeitos vivem na intercalação de falhas.
4. **DEVE** declarar a atomicidade de cada ação de forma deliberada (o que acontece "de uma vez"). Porque: a ambiguidade sobre granularidade de concorrência é uma das principais fontes de defeito em prosa; errar para mais atomicidade esconde defeito, errar para menos explode o espaço de estados.
5. **DEVE** verificar progresso explicitamente (se importa) e declarar a equidade assumida. Porque: invariante verificado não detecta bloqueio nem livelock; um caso real deixou escapar um defeito de progresso justamente por não checá-lo.
6. **DEVE** tratar cada contraexemplo como dado: reproduzir à mão, nomear a causa, corrigir o desenho (ou a propriedade, se estava errada) e reexecutar. Porque: correções propostas com frequência falham por outro caminho de execução; só a reverificação confirma.
7. **DEVE** deixar explícito, no próprio documento da especificação, o que foi abstraído e o que *não* foi verificado (tamanhos testados, propriedades não checadas, premissas de ambiente). Porque: todo modelo é errado; o leitor precisa saber onde a confiança acaba.
8. **DEVERIA** começar pela prosa de desenho e refinar incrementalmente as partes difíceis para a notação formal, sem exigir especificação completa. Porque: muitas vezes o ganho vem só de escrever a parte difícil com precisão, antes de rodar qualquer verificador.
9. **DEVERIA** abstrair o máximo possível: reduzir subsistemas irrelevantes a escolhas não determinísticas (ex.: "mensagem boa ou ruim"), usar poucos valores e poucas réplicas, e especificar partes separadamente em vez de compor tudo. Porque: o custo é dominado pelo espaço de estados e há retorno decrescente entre 95% e 99% de cobertura de realismo.
10. **DEVERIA** manter mais de um nível de abstração só quando houver pergunta específica (concorrência mais fina, comportamento detalhado do meio de comunicação) e verificar que o nível baixo respeita o alto. Porque: cada nível extra custa manutenção; sem pergunta própria, não paga.
11. **DEVERIA** usar restrições de estado e simetria no verificador (limitar tamanho de filas, número de reinícios, conjuntos intercambiáveis) e reduzir as constantes ao depurar um contraexemplo. Porque: contraexemplos de instâncias menores são mais curtos e legíveis.
12. **DEVERIA** versionar a especificação junto do desenho/código, validar toda mudança de protocolo primeiro no modelo e executar a verificação com instância pequena em integração contínua quando o custo permitir. Porque: o valor recorrente é responder "essa mudança é segura?" sem risco; especificação desatualizada vira documentação enganosa.
13. **DEVERIA** converter invariantes do modelo em asserções no código e em verificações de tempo de execução. Porque: asserção verifica uma parte local do invariante global; a especificação ajuda a achar invariantes fortes o bastante para provar a segurança.
14. **DEVERIA** executar o código real sob simulação determinística com injeção de falhas guiada por semente, registrando a semente de cada execução. Porque: reproduz defeitos de implementação (que o modelo não vê) com depuração exata.
15. **DEVERIA** checar históricos de execuções reais ou simuladas contra o modelo de consistência prometido (linearizável, serializável, snapshot etc.), usando valores únicos nas escritas e estruturas que revelem a ordem de versões (ex.: listas só com acréscimo), e mantendo aberta até o fim a operação com tempo esgotado. Porque: é o oráculo de consistência independente da implementação e produz anomalias nomeadas e explicáveis.
16. **EVITAR** especificar quando o custo de erro é baixo e reversível, quando a lógica essencial está em detalhes de código (transformação de dados, aritmética) ou quando as propriedades ainda são ambíguas. Porque: nesses casos prototipação, teste e revisão têm melhor retorno.
17. **EVITAR** tratar a especificação como prova de que o código está correto, ou gerar a falsa confiança "modelo passou, logo está pronto". Porque: sem mecanismo de refinamento verificado, erros de implementação passam por baixo de um modelo de alto nível.
18. **EVITAR** usar o modelo para prever degradação de desempenho emergente (tempestade de retentativas, lentidão sustentada, realimentação). Porque: não há propriedade de tempo real realista nem lógica de deadlock; use teste de carga, simulação de desempenho e controle de admissão (ver [resiliência](../resiliencia-e-tolerancia-a-falhas/)).
19. **EVITAR** comemorar "zero violações" sem checar se as propriedades podem falhar (modelo vazio ou restrição forte demais). Porque: espaço de estados limitado por restrição agressiva ou premissa errada produz verificação vácua.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Protocolo novo de replicação, eleição, reconfiguração, commit ou associação ao grupo | Especificar o núcleo (poucas centenas de linhas) e verificar invariantes antes de implementar | Prosa mais revisão por pares |
| Variante de algoritmo conhecido (consenso) com otimização própria | Modelar *a diferença* (otimização, nova ação) sobre uma especificação de referência existente | Adotar a implementação padrão sem modificar |
| Proposta de otimização arriscada (reduzir trava, afrouxar ordem de mensagens) | Verificar a mudança no modelo antes de aceitar | Medir primeiro; só otimizar com modelo se a falha implicar dados |
| Já existe defeito de desenho conhecido ou incidente | Modelar o defeito para reproduzi-lo, testar a correção proposta no modelo | Corrigir pontualmente e anotar a hipótese |
| Propriedade ainda vaga | Protótipo executável ou trechos de especificação só para clarificar | Congelar propriedades por escrito |
| Espaço de estados explode | Reduzir réplicas/valores, abstrair subsistemas como escolhas não determinísticas, dividir em especificações menores, limitar eventos | Verificação por simulação aleatória sobre o modelo (amostragem, sem exaustividade) |
| Contraexemplo longo e ilegível | Reexecutar com constantes menores; adicionar nomes às ações; imprimir variáveis auxiliares | Raciocinar passo a passo sobre o rastro e anotar cada passo |
| Quer garantir que o código segue o modelo | Asserções derivadas dos invariantes, simulação determinística, checagem de históricos, mapeamento ação → função de código revisado | Aceitar a lacuna e documentá-la como risco residual |
| O sistema promete linearizabilidade (ou serializabilidade estrita) | Verificador de linearizabilidade sobre históricos curtos e com poucos objetos; muitas execuções curtas em vez de poucas longas | Verificador por grafo de dependências, se o modelo é de isolamento transacional |
| Quer testar isolamento transacional com histórico longo | Cargas com valores únicos e listas só de acréscimo para inferir dependências e achar ciclos em tempo linear | Padrões fixos de transações com invariante provado à mão (cobre só aquele padrão) |
| Base de código sem controle de tempo/rede/disco | Introduzir interfaces para relógio, rede e disco antes da simulação, ou usar ambiente que torne a execução determinística de fora | Testes de falha com injeção na rede real (não reproduzíveis por semente) |
| Equipe sem experiência | Começar por um sistema já conhecido, um defeito já corrigido, ou a mudança de um protocolo pequeno | Treinamento amplo antes de aplicar: não precisa, as primeiras semanas já dão resultado |

> Nota (posição minoritária): parte da literatura defende provas mecanizadas e código verificado como único caminho confiável, e vê a verificação limitada de modelos como "apenas teste". Posição dominante na indústria: verificação de modelos sobre especificação de desenho, com instâncias pequenas, é o melhor retorno por esforço; provas ficam para núcleos críticos e pequenos. Tema de verificação formal de código não é coberto aqui.

> Nota (posição minoritária): alguns autores preferem linguagens com análise por restrições e relações (limitadas em estruturas de dados ricas) por serem leves; relatos industriais registram que modelos com sequências de registros aninhados ficam inviáveis nelas, e adotaram notação de transições mais expressiva.

## Checklist

**Ao planejar**

- [ ] O desenho tem concorrência com falhas e consequência grave (dado, contrato) ou irreversível? Se não, justificar por que não especificar.
- [ ] Propriedades de segurança escritas em linguagem comum antes do modelo.
- [ ] Propriedades de progresso necessárias identificadas, com a premissa de equidade declarada.
- [ ] Lista de falhas do ambiente que o modelo deve injetar (perda, duplicação, reordenação, reinício com/sem estado, partição).
- [ ] Nível de abstração decidido: o que fica fora (rede real, relógio, serialização) e o que é escolha não determinística.
- [ ] Instância inicial pequena definida (réplicas, valores, falhas máximas) com meta de tempo de verificação.
- [ ] Orçamento de tempo (ordem de semanas para primeira especificação útil) e dono nomeado.
- [ ] Plano para a lacuna: quais asserções, simulação e checagem de histórico acompanham o modelo.

**Ao revisar**

- [ ] O modelo falha quando se introduz um defeito conhecido (mutação deliberada)? Senão, as propriedades ou o espaço de estados são vácuo.
- [ ] Cada ação tem pré-condição e efeito claros e a atomicidade é justificável.
- [ ] Premissas de ambiente registradas; nenhuma premissa mágica (ex.: entrega perfeita) escondida.
- [ ] Invariantes são fortes o bastante: capturam *por que* o sistema funciona, não só a propriedade final.
- [ ] Progresso verificado onde exigido, com equidade explícita.
- [ ] Contraexemplos anteriores viraram teste de regressão do modelo.
- [ ] Documento declara tamanhos verificados, propriedades não verificadas e itens abstraídos.
- [ ] Mudanças de protocolo no código foram refletidas no modelo (ou o oposto).
- [ ] Execuções do código sob simulação registram a semente; históricos são checados contra o modelo de consistência prometido.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Especificação que reproduz o código linha a linha | Subir a abstração; manter só o que afeta as propriedades |
| Verificação "passou" sem nenhum invariante interessante, apenas ausência de travamento | Escrever invariantes de segurança fortes; mutar o desenho para ver se falham |
| Modelo com tamanho minúsculo que nunca exercita reinício ou reordenação | Acrescentar as ações de falha e subir um pouco as constantes |
| Só segurança, nenhum progresso, em protocolo cuja utilidade depende de terminar | Adicionar propriedade de progresso com equidade declarada |
| Equidade forte assumida em tudo "para passar" | Declarar a menor equidade que o ambiente realmente garante |
| Especificação desatualizada em relação ao protocolo implementado | Tratar a especificação como artefato do repositório com dono e passo de revisão |
| Especificação feita por quem não implementa o sistema e ninguém valida | Revisar com quem conhece o domínio; divergências apontam falta de entendimento |
| "O modelo prova que o código está certo" | Registrar a lacuna e cobri-la com asserções, simulação e checagem de histórico |
| Tentar modelar desempenho, latência de cauda ou tempestade de retentativas | Usar teste de carga e controles de resiliência |
| Simulação com tempo, rede ou aleatoriedade reais vazando no código (leitura do relógio do sistema, coleções sem ordem, fios do sistema operacional) | Isolar atrás de interfaces simuladas; verificar a regra por análise automática no build |
| Simulação sem registrar semente nem rastro | Registrar semente e linha do tempo de falhas para reproduzir |
| Checagem de linearizabilidade sobre históricos enormes com muitos objetos | Muitas execuções curtas, poucos objetos; ou verificação por grafo de dependências quando o modelo permitir |
| Escritas do teste com valores repetidos (dificulta identificar quem escreveu o quê) | Valores únicos por escrita; estruturas só de acréscimo para inferir ordem de versões |
| Contraexemplo descartado como "improvável demais" | A improbabilidade não é defesa: combinações equivalentes ocorrem em escala |
| Primeira especificação grande e ambiciosa | Começar pequena (um defeito conhecido, uma mudança) e crescer |

## Exemplo agnóstico

Modelo mínimo de replicação com líder por época, em pseudocódigo neutro. Objetivo: encontrar o defeito "dois líderes confirmam valores diferentes na mesma posição".

```
CONSTANTES  Nos = {n1, n2, n3}   MaxEpoca = 4   Valores = {a, b}

ESTADO
  epoca[n]     : inteiro por nó, inicial 0
  papel[n]     : seguidor | candidato | lider, inicial seguidor
  log[n]       : sequência de (epoca, valor), inicial vazia
  confirmado   : conjunto de (posicao, valor), inicial vazio
  eleitos      : conjunto de (epoca, nó), inicial vazio      // só para checar a propriedade
  rede         : conjunto de mensagens já enviadas, inicial vazio

AÇÕES (cada uma é atômica; o verificador escolhe qualquer habilitada)
  Eleger(n):            habilita se papel[n] != lider e epoca[n] < MaxEpoca
                        efeito: epoca[n] += 1; papel[n] = candidato; o voto de n é dele mesmo
                                envia PEDIDO_VOTO(n, epoca[n], ultima(log[n]))
  Votar(m, msg):        habilita se msg = PEDIDO_VOTO(n, e, u) e e > epoca[m]
                                e u >= ultima(log[m])                              // (R1)
                        efeito: epoca[m] = e; papel[m] = seguidor; envia VOTO(m, n, e)
  Virar_Lider(n):       habilita se papel[n] = candidato e maioria votou em n na epoca[n]
                        efeito: papel[n] = lider; eleitos += (epoca[n], n)
  Propor(n, v):         habilita se papel[n] = lider; efeito: acrescenta (epoca[n], v) ao log[n]
  Replicar(n):          habilita se papel[n] = lider; efeito: envia APPEND(n, epoca[n], log[n])
  Aceitar(m, msg):      habilita se msg = APPEND(n, e, L) e e >= epoca[m]
                        efeito: epoca[m] = e; papel[m] = seguidor
                                se L não é prefixo de log[m]: log[m] = L
  Confirmar(n, pos):    habilita se papel[n] = lider, a maioria tem a entrada log[n][pos]
                                e log[n][pos].epoca = epoca[n]                     // (R2)
                        efeito: confirmado += (i, log[n][i].valor) para todo i <= pos

  ultima(log) = (época da última entrada, tamanho), comparada nessa ordem

AMBIENTE (ações do ambiente, iguais em status às do protocolo)
  mensagem nunca sai de rede: perder = nunca receber; duplicar e atrasar = receber de novo, depois
  Reiniciar(n): papel[n] = seguidor; epoca[n] e log[n] sobrevivem                  // (R3)

PROPRIEDADES
  Segurança (invariante):
    para todo pos, existe no máximo um valor v com (pos, v) em confirmado
    para toda época e, existe no máximo um nó n com (e, n) em eleitos
  Progresso (sob equidade fraca nas ações do protocolo, e supondo que, após um instante T,
             não há perda nem reinício e ninguém se candidata enquanto há líder):
    "eventualmente, para sempre, existe líder"
    "todo valor proposto pelo líder estável leva a ser confirmado"

VERIFICAÇÃO: retirar uma regra por vez precisa produzir contraexemplo
  Sem R1 (voto que não compara logs):
    Eleger(n1) Votar(n2) Virar_Lider(n1) Propor(n1,a) Replicar(n1) Aceitar(n2) Confirmar(n1,1)
    Eleger(n3) Eleger(n3) Votar(n2) Virar_Lider(n3)          // n3 vence na época 2 com log vazio
    Propor(n3,b) Replicar(n3) Aceitar(n2) Confirmar(n3,1)    -> (1,a) e (1,b) confirmados
  Sem R3 (época não persistida: Reiniciar zera epoca[n]):
    Eleger(n1) Votar(n2) Virar_Lider(n1)                     // n1 líder na época 1
    Reiniciar(n2) Eleger(n3) Votar(n2) Virar_Lider(n3)       -> dois líderes na época 1
  Sem R2 (confirmar por contagem uma entrada de época antiga):
    n1 grava a na época 1, sem replicar; n3 grava b na época 2, sem replicar
    n1 volta como líder na época 3, replica a em n2 e confirma (1,a)
    n3 vence na época 4 (sua última entrada é de época maior), sobrescreve n2 e confirma (1,b)
```

O último caso precisa de 4 épocas (o traço acima usa dois reinícios). Com `MaxEpoca = 3`, um único valor proposto por líder e até dois reinícios, a busca exaustiva termina sem violação e o defeito passa despercebido: registre os limites da instância junto do resultado (regra 7) e confira que o modelo ainda falha quando a regra é retirada (regra 19).

O modelo omite mudança de membros, compactação e confirmação por mensagens (`Confirmar` olha os logs diretamente); passar aqui não autoriza essas partes. As regras R1 a R3 são as do [log replicado com líder](./12-consenso-e-maquina-de-estados-replicada.md).

Ligação com a implementação (fora do modelo):

```
Simulação determinística:
  semente = S
  ambiente simulado: relógio(ticks), rede(atrasos/perdas/partições por semente), disco(escritas
  não sincronizadas se perdem na queda), aleatoriedade(semente)
  laço: a cada tick, gera requisições de clientes e falhas conforme S; avança cada nó
  registra histórico: invocação(op), resposta(op, resultado) | falha | tempo esgotado
  ao final: cura a rede, roda N ticks e confere convergência e que novas operações têm sucesso
  oráculo de segurança: checar_historico(historico, modelo = linearizavel)
  defeito encontrado => repetir com a mesma S para depurar

Checagem de históricos (isolamento transacional):
  cada transação faz leituras de listas e acréscimos de valores únicos
  a leitura de uma lista revela a ordem de versões => infere dependências
  escrita-escrita, escrita-leitura, leitura-escrita; ciclo no grafo => anomalia nomeada
  (somente escritas => G0; com leitura => ciclos mais fortes) com a lista mínima de transações do ciclo
```

## Referências

**Livros**

- Leslie Lamport, *Specifying Systems*, capítulos 1–7 (núcleo), 8 (progresso e equidade), 14 (verificador de modelos) — https://lamport.azurewebsites.net/tla/book.html — embasa: estrutura de especificações, segurança vs. progresso, equidade, uso do verificador de modelos; página oficial do livro, aberta (estrutura e acesso); o texto dos capítulos não foi lido, as regras sobre equidade e invariantes foram confirmadas pelas fontes abertas abaixo.
- Hillel Wayne, *Practical TLA+* — (não aberto: citado por conhecimento consolidado) — embasa: abordagem prática da notação de transições e da linguagem de algoritmos em estilo imperativo, capítulos introdutórios; as regras de uso pragmático estão confirmadas pelo guia online e pelo texto de Wayne abaixo.
- Daniel Jackson, *Software Abstractions: Logic, Language, and Analysis* — (não aberto: citado por conhecimento consolidado) — embasa: a alternativa de modelagem leve por relações com análise limitada; a posição minoritária sobre sua expressividade vem do artigo da Amazon.

**Artigos/papers**

- Newcombe et al., *Use of Formal Methods at Amazon Web Services* (2014) — https://lamport.azurewebsites.net/tla/formal-methods-amazon.pdf — embasa: valor em sistemas reais, contraexemplo de 35 passos, "o que precisa dar certo", segurança/progresso, abstração em níveis, limites (sem verificação do código, sem desempenho emergente), "exaustivamente testável", especificação como documentação e ferramenta de "e se", experiência de 2 a 3 semanas, defeito de progresso não detectado por não checar.
- Kingsbury, Alvaro, *Elle: Inferring Isolation Anomalies from Experimental Observations*, PVLDB 14(3), 2021 — https://www.vldb.org/pvldb/vol14/p268-alvaro.pdf — embasa: checagem de históricos contra modelos de isolamento, grafo de dependências, ciclos em tempo linear, valores únicos e listas só de acréscimo (rastreabilidade e recuperabilidade), limites NP-completos de verificadores de linearizabilidade e serializabilidade.
- Diego Ongaro, John Ousterhout, *In Search of an Understandable Consensus Algorithm* — https://raft.github.io/raft.pdf — embasa: as três regras do exemplo: voto só para log ao menos tão atualizado (seção 5.4.1), confirmação por contagem só na época corrente (5.4.2) e estado persistido antes de responder (Figura 2).

**Blogs**

- Hillel Wayne, *Using formal methods at work* — https://www.hillelwayne.com/post/using-formal-methods/ — embasa: quando compensa (erro caro, automação com invariantes) e quando não (custo baixo, lógica no código, propriedades ambíguas), abstração e retornos decrescentes, ausência de refinamento até o código, começar por defeito já corrigido; nota do autor: oferece consultoria no tema.
- Martin Fowler (site), *Deterministic Simulation Testing* — https://martinfowler.com/articles/deterministic-simulation-testing.html — embasa: regras de determinismo, semente, injeção de falhas, oráculo de linearizabilidade sobre histórico, verificação de progresso após cura da rede, limites (nível de mensagem, exige arquitetura desde o início).

**Sites/guias de referência**

- learntla.com, *Propriedades temporais* — https://www.learntla.com/core/temporal-logic.html — embasa: segurança vs. progresso, invariantes, *stuttering*, equidade fraca/forte, contraexemplos e uso de constantes menores. Página inicial (https://www.learntla.com/) também aberta: guia complementa a engenharia e não a substitui.
- Página da notação de Leslie Lamport — https://lamport.azurewebsites.net/tla/tla.html — embasa: ferramentas (verificador de modelos, sistema de provas), ambiente de desenvolvimento, curso em vídeo, uso industrial.
- Jepsen, *Consistency Models* — https://jepsen.io/consistency/models — embasa: operação que nunca completa é tratada como concorrente com todas as posteriores à sua invocação.
- Jepsen, *Consistency Models* — https://jepsen.io/consistency — embasa: modelos de consistência como conjuntos de históricos legais; fenômenos e dependências formando grafo cujos ciclos definem modelos.
