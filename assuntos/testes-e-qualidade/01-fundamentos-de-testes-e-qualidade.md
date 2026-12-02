---
assunto: testes-e-qualidade
topico: fundamentos-de-testes-e-qualidade
resumo: "Para que servem testes, vocabulário de defeito/erro/falha, verificação e validação, problema do oráculo, limites do teste, custo do feedback e propriedades que tornam um teste valioso."
quando_ler: "ao definir o que um teste deve provar, antes de escolher estratégia de testes, ao decidir se um teste vale a pena manter, ou ao precisar do vocabulário comum de qualidade"
relacionados: [testes-e-qualidade/02-niveis-e-escopos-de-teste, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/04-tecnicas-de-projeto-de-casos-de-teste, testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/06-testabilidade, testes-e-qualidade/08-tdd, testes-e-qualidade/17-cobertura-e-metricas-de-eficacia-de-testes, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes]
---
# Fundamentos de testes e qualidade

## Conceitos

### Para que serve um teste

Um teste automatizado é um programa que exercita o sistema (ou parte dele) com uma entrada conhecida e compara o resultado observado com um resultado esperado. A comparação é feita por um mecanismo que decide se o comportamento está correto: o **oráculo**. Os quatro objetivos legítimos de um teste:

| Objetivo | O que entrega | Propriedade do teste que mais o serve |
|---|---|---|
| **Confiança para mudar** | Quem altera o código sabe em segundos ou minutos se quebrou algo. Sem isso o time evita refatorar, a dívida técnica cresce e a mudança fica mais cara. | Rápido, determinístico, insensível a estrutura |
| **Detecção de regressão** | Falha quando um comportamento que funcionava deixa de funcionar. É o uso dominante da suíte depois que o código existe. | Sensível a comportamento, determinístico, automatizado |
| **Documentação executável** | Cada teste descreve um comportamento esperado por exemplo e, diferente de texto, falha quando deixa de ser verdade. | Legível, específico, um comportamento por teste |
| **Feedback de design** | Código difícil de testar costuma ter acoplamento alto, dependências ocultas ou API confusa. Escrever o teste expõe isso cedo. | Fácil de escrever (custo baixo diante do código testado) |

Um quinto objetivo, **descoberta de defeitos novos** (procurar ativamente o que ninguém previu), é função de testes exploratórios e de técnicas de projeto de casos, não da suíte de regressão. Ver [04-tecnicas-de-projeto-de-casos-de-teste](./04-tecnicas-de-projeto-de-casos-de-teste.md) e [23-testes-exploratorios-e-qualidade-manual](./23-testes-exploratorios-e-qualidade-manual.md).

**Conflitos entre objetivos.** Os objetivos puxam o mesmo teste em direções opostas:

- Confiança de que o sistema funciona em produção pede teste amplo e realista (muitos componentes reais); feedback rápido e diagnóstico preciso pedem teste estreito e barato. Realismo custa velocidade.
- Documentação legível pede dados e passos explícitos no próprio teste; reduzir custo de manutenção pede reaproveitar montagem de cenário em auxiliares compartilhados, o que esconde o contexto.
- Regressão sensível a todo desvio de comportamento (por exemplo, comparar saída inteira) falha com mudanças irrelevantes e desencoraja refatoração.
- Feedback de design pede testes escritos antes ou junto do código; detecção de regressão em legado pede testes escritos depois, presos ao comportamento atual.

Não existe teste que maximize todos os objetivos. A tarefa de engenharia é decidir qual objetivo cada teste serve e aceitar o custo nos outros.

### Defeito, erro e falha

Vocabulário padrão (cada termo é um ponto distinto da cadeia causal):

- **Erro (mistake):** ação humana que produz algo incorreto (entendeu mal um requisito, escreveu uma condição errada).
- **Defeito (defect, fault, bug):** imperfeição no artefato (código, requisito, configuração, projeto) resultante de um erro. Existe estaticamente, mesmo que nunca seja executado.
- **Infecção (estado interno errado):** execução que alcança o defeito e corrompe o estado do programa.
- **Falha (failure):** comportamento externo observável que diverge do esperado. Só ocorre se o defeito for alcançado, infectar o estado e a infecção se propagar até a saída.

Consequências práticas:

1. Um defeito pode existir por anos sem produzir falha. "Nenhuma falha observada" não é "nenhum defeito".
2. Um teste detecta **falhas**, não defeitos. Para falhar, o teste precisa (a) alcançar o trecho defeituoso, (b) provocar estado errado e (c) fazer o erro chegar a algo que a asserção observa. Asserção fraca ou observação do lugar errado deixa defeitos passarem mesmo com execução do código defeituoso. Cobertura de linha mede só o passo (a). Ver [17-cobertura-e-metricas-de-eficacia-de-testes](./17-cobertura-e-metricas-de-eficacia-de-testes.md) e [16-testes-de-mutacao](./16-testes-de-mutacao.md).
3. Depurar é o caminho inverso: da falha observada ao defeito e ao erro que o causou. Teste específico (falha com causa óbvia) encurta esse caminho.

### Verificação e validação

- **Verificação:** o sistema foi construído corretamente em relação à sua especificação? ("Estamos construindo certo o produto?") Compara artefato com artefato: código contra requisito, implementação contra contrato.
- **Validação:** a especificação descreve o que o usuário realmente precisa? ("Estamos construindo o produto certo?") Compara o sistema com a necessidade real.

Teste automatizado é principalmente **verificação**: só confere o que alguém escreveu como esperado. Um sistema pode passar em todos os testes e falhar na validação (falácia da ausência de erros: corrigir muitos defeitos não torna o sistema útil). Validação exige contato com usuários, protótipos, dados de uso e testes de aceitação ligados a necessidades reais. Ver [11-testes-ponta-a-ponta-e-de-aceitacao](./11-testes-ponta-a-ponta-e-de-aceitacao.md) e [22-testes-em-producao](./22-testes-em-producao.md). Para requisitos e critérios de aceitação em si: [planejamento-e-requisitos](../planejamento-e-requisitos/).

### O problema do oráculo

Todo teste precisa responder "o resultado observado está correto?". O **oráculo de teste** é o procedimento que distingue comportamento correto de incorreto. O **problema do oráculo** é que, para muitos sistemas, esse procedimento não existe, é caro ou é incompleto. Gerar entradas é a parte automatizável; decidir se a saída está certa é o gargalo da automação de testes.

Quatro famílias de oráculo:

| Família | Fonte da resposta correta | Exemplo genérico | Limite |
|---|---|---|---|
| **Especificado** | Especificação formal, contratos (pré e pós-condições, invariantes), modelo | Invariante "saldo nunca negativo" verificada após cada operação | Exige especificação executável, que raramente existe completa |
| **Derivado** | Outra versão ou relação derivada do sistema | Comparar com implementação alternativa independente (pseudo-oráculo); relações metamórficas | Concordância não prova correção (ambas podem errar igual) |
| **Implícito** | Propriedades que todo programa deve ter | Não travar, não lançar exceção não tratada, não vazar recurso, não corromper memória | Detecta só falhas grosseiras, não erros de regra de negócio |
| **Humano** | Pessoa julga a saída | Revisar relatório gerado, avaliar interface | Caro, lento, inconsistente, não escala |

**Teste metamórfico:** quando não se sabe a saída correta para uma entrada, mas se sabe uma relação entre saídas de entradas relacionadas. Exemplo: buscar "x" e depois "x" com filtro adicional deve devolver subconjunto; somar uma lista em qualquer ordem dá o mesmo total. A relação funciona como oráculo parcial.

Oráculo prático em engenharia de aplicações:

- **Exemplo concreto escolhido por humano** (entrada X, saída Y): oráculo mais comum e mais barato; o humano calcula Y independentemente do código.
- **Propriedade** (para toda entrada de uma classe, vale P): oráculo geral e parcial. Ver [15-testes-de-propriedade](./15-testes-de-propriedade.md).
- **Resultado gravado do comportamento atual** (golden master, snapshot): não verifica correção, só **estabilidade**. É oráculo de regressão, não de correção. Ver [12-testes-de-aprovacao-snapshot-e-caracterizacao](./12-testes-de-aprovacao-snapshot-e-caracterizacao.md).

**Armadilha central:** usar a própria implementação (ou a mesma fórmula) para calcular o esperado produz oráculo circular. O teste passa sempre e prova nada.

### Limites do teste

- **Teste mostra a presença de defeitos, nunca a ausência.** Suíte verde reduz a probabilidade de defeitos remanescentes, não é prova de correção.
- **Teste exaustivo é impossível** fora de casos triviais: o espaço de entradas, estados, interleavings e ambientes é astronomicamente grande. Por isso o teste é amostragem, e a qualidade do teste depende de **como a amostra é escolhida** (risco, partições, limites).
- **Defeitos se agrupam:** poucos módulos concentram a maioria dos defeitos. Direcione esforço por risco e histórico de defeitos.
- **Paradoxo do pesticida:** repetir sempre os mesmos testes deixa de encontrar defeitos novos. A suíte de regressão protege o passado, não descobre o futuro; precisa ser renovada e complementada por outras técnicas.
- **Dependência de contexto:** software de controle crítico à segurança e aplicativo de consumo exigem rigor diferente.
- **O oráculo limita o que se testa:** o que não se sabe julgar automaticamente não é testado automaticamente.
- **Teste checa só o que a asserção observa.** Comportamento não observado (efeito colateral esquecido) passa despercebido.
- **Quando parar** é decisão de risco e custo, não de completude.

### Custo do feedback e momento da detecção

Heurística amplamente aceita: **quanto mais tarde um defeito é encontrado, mais caro é corrigi-lo**. Motivos estruturais (não só numéricos):

- Contexto se perde: o autor já esqueceu a decisão que causou o erro.
- Cresce o raio de impacto: outros artefatos passaram a depender do comportamento errado.
- Aumenta o custo de diagnóstico: mais mudanças entre o último estado bom e a falha.
- Em produção somam-se dano a usuários, reversão, comunicação e dados corrompidos que precisam ser reparados.

Daí a prática de **deslocar a detecção para a esquerda**: revisar requisitos, análise estática e testes rápidos o mais cedo possível. Implicações para estratégia:

1. Coloque verificação barata e rápida no começo do ciclo (editor, antes do commit), e verificação lenta e ampla depois (pipeline), de modo que a maioria dos defeitos apareça no estágio mais barato.
2. Cada defeito que escapa para um estágio tardio é sinal de que uma checagem anterior faltou ou é fraca: trate como informação para melhorar o estágio barato.
3. Tempo de feedback é uma propriedade de projeto da suíte. Teste de segundos é executado a cada mudança; teste de horas é executado raramente e perde o efeito de feedback.

> Nota (posição minoritária): a curva de custo exponencial por fase é folclore parcialmente contestado; estudos empíricos mostram variação grande e há contextos (entrega contínua com reversão barata) em que o custo de corrigir em produção é baixo. A direção (cedo é mais barato quando contexto e raio de impacto importam) é consenso; os multiplicadores numéricos específicos não devem ser tratados como fato. Neste material não se usa nenhum multiplicador.

### Qualidade interna e externa

- **Qualidade externa:** o que usuário e operador percebem: correção funcional, desempenho, disponibilidade, segurança, usabilidade.
- **Qualidade interna:** o que desenvolvedores percebem: legibilidade, modularidade, baixo acoplamento, facilidade de testar e de mudar.

Elas se relacionam no tempo: qualidade interna ruim não aparece de imediato para o usuário, mas reduz a velocidade e aumenta o risco das mudanças futuras (dívida técnica). Testes automatizados são o mecanismo que permite manter qualidade interna sem perder qualidade externa: sem eles, refatorar é arriscado e a qualidade interna decai. Atributos de qualidade e cenários mensuráveis são tratados em [arquitetura-e-estilos](../arquitetura-e-estilos/); metas de confiabilidade em produção, em [observabilidade-e-operacao](../observabilidade-e-operacao/).

### Qualidade embutida no processo

Qualidade **inspecionada no fim** (fase de testes após a codificação, equipe separada de QA que "aprova") é cara e tardia: encontra defeitos distantes de sua causa. Qualidade **embutida** significa que quem produz o código também produz a verificação, continuamente:

- **Código autotestável:** existe suíte automatizada abrangente, executável por um único comando, e o trabalho só é considerado pronto quando ela existe e passa. Independe de os testes terem sido escritos antes (TDD) ou depois.
- Integração contínua só é integração contínua se o código integrado é verificado automaticamente a cada mudança.
- Revisão por pares, análise estática e verificação automática no pipeline complementam o teste. Ver [24-code-review](./24-code-review.md) e [entrega-continua](../entrega-continua/).
- Testes manuais e exploratórios continuam necessários para o que a automação não julga (usabilidade, plausibilidade), mas deixam de ser a barreira principal contra regressão.

### Propriedades de um teste valioso

Doze propriedades desejáveis; nenhuma é obrigatória sempre, e algumas conflitam. Agrupadas por função:

| Propriedade | Significado | Por que importa |
|---|---|---|
| **Automatizado** | Roda sem intervenção humana | Pré-requisito de execução frequente |
| **Rápido** | Executa em tempo curto | Feedback frequente; teste lento é pouco executado |
| **Determinístico** | Mesmo código, mesmo resultado | Resultado intermitente destrói a confiança. Ver [19-testes-flaky](./19-testes-flaky.md) |
| **Isolado** | Resultado não depende de ordem nem de outros testes | Permite paralelizar e depurar um teste sozinho |
| **Específico** | Quando falha, a causa é óbvia | Reduz custo de diagnóstico |
| **Comportamental (sensível a comportamento)** | Muda de resultado quando o comportamento muda | Sem isso não detecta regressão |
| **Insensível a estrutura** | Não muda de resultado quando só a estrutura interna muda | Permite refatorar sem reescrever testes |
| **Legível** | Leitor entende o que e por que se testa | Documentação executável |
| **Fácil de escrever** | Custo baixo diante do código coberto | Sem isso não se escreve |
| **Composável** | Dimensões de variação testadas separadamente e combinadas | Cobre muitas combinações com poucos testes |
| **Preditivo** | Suíte verde implica que o código está apto para produção | É o objetivo final da suíte |
| **Inspirador** | Teste verde dá confiança | Efeito humano de ousar mudar |

Relações:

- **Preditivo vs. rápido:** quanto mais o teste se parece com produção (componentes reais, rede, dados reais), mais lento e mais sujeito a não determinismo. É o conflito central e fundamenta a existência de vários níveis de teste. Ver [02-niveis-e-escopos-de-teste](./02-niveis-e-escopos-de-teste.md) e [03-estrategia-de-testes-piramide-e-trofeu](./03-estrategia-de-testes-piramide-e-trofeu.md).
- **Sensível a comportamento vs. insensível a estrutura:** são o par que define um bom teste: falha quando o que o usuário do código observa muda, e só então. Teste acoplado a detalhes internos (chamadas intermediárias, ordem de operações privadas, estrutura de dados interna) falha em refatoração sem bug (falso positivo) e é a causa mais comum de testes frágeis.
- **Automatizado sustenta rápido** e **isolado sustenta determinístico.**
- **Composabilidade resolve conflitos aparentes:** testar cada eixo de variação separado costuma ser mais rápido e mais preditivo que testar o produto cartesiano.

> Nota (posição minoritária): parte da escola de testes que prioriza usar objetos reais ao máximo aceita testes um pouco mais amplos e lentos em troca de menos acoplamento a estrutura; a escola que prioriza interações isoladas aceita mais dublês e mais acoplamento. A posição dominante em guias de engenharia é: teste o comportamento observável pela interface pública, use dublês só para o que é lento, não determinístico ou externo. Ver [07-dubles-de-teste](./07-dubles-de-teste.md).

### Vocabulário comum usado pelos demais tópicos

| Termo | Definição usada neste material |
|---|---|
| **Sistema sob teste (SUT)** | O trecho de código exercitado por um teste |
| **Caso de teste** | Entrada(s) + condições + resultado esperado (oráculo) |
| **Suíte** | Conjunto de testes executados juntos |
| **Asserção** | Verificação automática do resultado esperado |
| **Regressão** | Comportamento que funcionava e deixou de funcionar |
| **Falso positivo (teste)** | Teste falha sem defeito real (frágil, intermitente) |
| **Falso negativo (teste)** | Teste passa apesar de defeito real (asserção fraca, caso não coberto) |
| **Tamanho de teste** | Recursos que o teste precisa (processo único, vários processos, várias máquinas) |
| **Escopo de teste** | Quanto código o teste valida (unitário, integração, ponta a ponta) |
| **Hermético** | Teste que monta e desmonta seu próprio ambiente, sem depender de estado externo |
| **Frágil** | Teste que falha por mudanças que não alteram comportamento |

Tamanho e escopo são dimensões independentes: um teste de escopo amplo pode ser pequeno se usar dublês nas bordas.

## Regras

1. **DEVE** declarar, para cada teste (ou grupo), qual objetivo serve: regressão, documentação, feedback de design ou descoberta. Porque: objetivos conflitam, e um teste sem propósito explícito acumula custo sem valor claro.
2. **DEVE** definir o oráculo antes de escrever a asserção: de onde vem o resultado esperado e por que ele é independente da implementação. Porque: oráculo circular faz o teste passar sempre e não provar nada.
3. **DEVE** calcular o resultado esperado por caminho independente do código sob teste (exemplo calculado à mão, propriedade, relação metamórfica, versão alternativa). Porque: repetir a lógica da implementação no teste copia o mesmo defeito.
4. **DEVE** tratar suíte verde como "nenhum defeito encontrado pelas amostras escolhidas", nunca como prova de correção. Porque: teste mostra presença de defeitos, não ausência.
5. **DEVE** verificar comportamento observável pela interface pública do SUT, não estrutura interna. Porque: refatoração que preserva comportamento não deve exigir mudar testes.
6. **DEVE** manter testes determinísticos e isolados (sem dependência de ordem, relógio, rede ou estado compartilhado não controlado). Porque: intermitência destrói a confiança e faz a equipe ignorar falhas reais.
7. **DEVE** fazer o teste falhar quando o comportamento que ele protege é quebrado (verificar com uma quebra deliberada ou mutação do código). Porque: teste que nunca falha oferece falsa confiança.
8. **DEVE** tornar a falha do teste diagnosticável: nome que descreve o comportamento, uma razão de falha por teste, mensagem que mostra esperado e obtido. Porque: o custo de depurar domina o custo de manter.
9. **DEVE** considerar o trabalho pronto só quando os testes que o verificam existem e passam (código autotestável). Porque: qualidade embutida no processo evita a inspeção tardia.
10. **DEVE** distinguir verificação de validação no planejamento: ter caminho explícito para checar se o que se constrói atende à necessidade real, além de conferir contra a especificação. Porque: testes verdes não detectam requisito errado.
11. **DEVERIA** preferir o menor teste (em tamanho e escopo) que dê a confiança necessária. Porque: tamanho menor significa mais velocidade e mais determinismo.
12. **DEVERIA** colocar verificações rápidas no início do ciclo de mudança e lentas depois. Porque: concentra a detecção no estágio de menor custo.
13. **DEVERIA** tratar cada defeito escapado como falha de processo: escrever o teste que o reproduz (vermelho), corrigir, manter o teste e perguntar qual checagem anterior deveria tê-lo pego. Porque: transforma o incidente em proteção permanente e em melhoria do estágio barato.
14. **DEVERIA** renovar a suíte e complementá-la com técnicas diferentes (exploratório, propriedades, mutação), não só repetir os mesmos casos. Porque: paradoxo do pesticida.
15. **DEVERIA** direcionar esforço de teste por risco e por histórico de defeitos. Porque: defeitos se agrupam e teste exaustivo é impossível.
16. **DEVERIA** usar código difícil de testar como sinal de problema de design (acoplamento, dependências ocultas) e corrigir o design, não só contornar o teste. Porque: feedback de design é um dos objetivos do teste. Ver [06-testabilidade](./06-testabilidade.md).
17. **EVITAR** usar resultado gravado do comportamento atual (snapshot) como se fosse prova de correção. Porque: só garante estabilidade; se o comportamento atual estiver errado, o teste congela o erro.
18. **EVITAR** medir qualidade de teste por cobertura de linhas. Porque: cobertura mede se o código foi executado, não se a asserção detectaria um defeito.
19. **EVITAR** testes que repetem a mesma verificação em vários níveis sem ganho de confiança. Porque: todo teste custa escrever, manter e executar.
20. **EVITAR** testar código trivial sem comportamento (acessores simples) apenas para elevar número. Porque: custo sem informação.
21. **EVITAR** tratar um número de multiplicador de custo por fase como fato. Porque: a direção é consenso, os valores são contestados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Não existe forma automática de saber a saída correta | Use propriedade, relação metamórfica, versão alternativa independente ou exemplos escolhidos por humano | Se nada disso cabe, é teste exploratório/humano; não finja automação |
| Saída correta pode ser calculada à mão para casos representativos | Teste por exemplo (entrada X, saída Y) | Use propriedade para cobrir classe de entradas |
| Código legado sem testes e sem especificação confiável | Escreva testes de caracterização para travar o comportamento atual antes de mudar, sabendo que são oráculo de estabilidade | Se há especificação, derive os testes dela |
| Teste quebra em refatoração sem mudança de comportamento | Reescreva para observar comportamento pela interface pública; remova acoplamento a estrutura | Se o comportamento mudou de fato, atualize o teste conscientemente |
| Duas propriedades conflitam (realismo vs. velocidade) | Escolha pelo objetivo do teste e use nível diferente para cada necessidade | Não force um único teste a servir ambos |
| Defeito escapou para produção | Escreva o teste de regressão primeiro, corrija, analise qual estágio barato falhou | Se o defeito é de requisito (validação), corrija o processo de descoberta de requisitos, não só o teste |
| Teste lento ou intermitente é útil para confiança | Mova para estágio posterior e isole; trabalhe para torná-lo determinístico | Se não agrega confiança, apague |
| Escassez de tempo de teste | Priorize por risco (impacto × probabilidade) e histórico de defeitos | Sem risco conhecido, comece pelos fluxos de maior impacto |
| Quer saber se a suíte é boa | Verifique se ela falha quando o código é quebrado (mutação, quebra deliberada) | Cobertura serve só para achar código nunca executado |
| Requisito pode estar errado | Planeje validação com usuário (protótipo, aceitação, dados de uso) | Se o requisito é estável e verificável, verificação basta |

> Nota (posição minoritária): alguns autores consideram "defeito" e "erro" intercambiáveis e usam "bug" para tudo; a terminologia de padrões de teste separa erro (ação humana), defeito (artefato) e falha (comportamento). Este material usa a separação.

## Checklist
**Ao planejar**

- [ ] Cada conjunto de testes tem um objetivo declarado (regressão, documentação, design, descoberta).
- [ ] Para cada comportamento a verificar, existe oráculo identificado e independente da implementação.
- [ ] Há plano de validação (necessidade real), além da verificação contra especificação.
- [ ] Esforço de teste está direcionado por risco e histórico de defeitos.
- [ ] Verificações rápidas estão no começo do ciclo e as lentas depois.
- [ ] Definição de pronto exige que testes existam e passem.
- [ ] Ficou claro o que a suíte não garante (limites do teste).

**Ao revisar**

- [ ] O teste falha de fato se o comportamento for quebrado (foi provado, não só suposto).
- [ ] O resultado esperado não é calculado pela mesma lógica do código.
- [ ] O teste verifica comportamento público, não detalhes internos.
- [ ] O teste é determinístico e não depende de ordem, relógio ou estado compartilhado.
- [ ] O nome descreve o comportamento; uma razão de falha por teste.
- [ ] A mensagem de falha mostra esperado e obtido.
- [ ] Não há duplicação de verificação em outro nível sem ganho de confiança.
- [ ] Defeito corrigido tem teste de regressão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Teste passa sempre, mesmo ao quebrar o código | Adicionar asserção real ou observar o efeito correto; validar com mutação |
| Esperado calculado com a mesma fórmula do código | Usar valor calculado à mão, propriedade ou implementação alternativa independente |
| "Suíte verde, então está correto" | Reconhecer o limite; complementar com exploratório, propriedades, revisão |
| Refatoração sem mudança de comportamento quebra dezenas de testes | Reescrever testes para a interface pública; reduzir uso de dublês que fixam chamadas internas |
| Metas de cobertura de linha como critério de qualidade | Medir eficácia (mutação, defeitos escapados); usar cobertura só para achar código não executado |
| Fase de testes só no fim, por equipe separada | Incorporar testes ao fluxo de desenvolvimento; definição de pronto inclui testes |
| Testes intermitentes ignorados ("roda de novo") | Isolar, corrigir causa ou apagar; ver [19-testes-flaky](./19-testes-flaky.md) |
| Snapshot de saída inteira aprovado sem leitura | Revisar a diferença como mudança de comportamento; reduzir a parte observada ao que importa |
| Todos os testes no nível mais amplo | Distribuir por níveis conforme custo e confiança; ver [03-estrategia-de-testes-piramide-e-trofeu](./03-estrategia-de-testes-piramide-e-trofeu.md) |
| Testes repetem o mesmo cenário em vários níveis | Manter no nível mais baixo que dá a confiança; apagar o resto |
| Teste lento nunca rodado localmente | Reduzir tamanho/escopo ou mover para estágio posterior, mantendo o rápido no ciclo |
| Defeito de requisito tratado como bug de código | Tratar como falha de validação; revisar descoberta de requisitos |
| Teste que só confirma código trivial para subir métrica | Remover; testar comportamento com decisão ou risco |
| Código difícil de testar contornado com truques | Corrigir o design (dependências explícitas, separar lógica de efeito colateral); ver [06-testabilidade](./06-testabilidade.md) |
| Multiplicador de custo por fase citado como fato | Citar só a direção; medir o custo real do próprio contexto |

## Exemplo agnóstico

Funcionalidade: cálculo de desconto progressivo por quantidade. Mostra oráculo independente, comportamento observável e falha provocada deliberadamente.

```text
// Regra (especificação): quantidade 1..9 -> 0%; 10..49 -> 5%; 50+ -> 10%.

// Oráculo CIRCULAR (ruim): repete a lógica do código.
teste "desconto de 10 itens":
    esperado = se qtd >= 10 entao 0.05 senao 0      // mesma regra copiada
    afirmar(calcularDesconto(10) == esperado)

// Oráculo INDEPENDENTE (bom): exemplos escolhidos a partir da regra escrita,
// nos limites das partições.
tabela de exemplos (qtd -> desconto esperado):
    1 -> 0.00
    9 -> 0.00      // limite superior da primeira faixa
    10 -> 0.05     // limite inferior da segunda faixa
    49 -> 0.05
    50 -> 0.10
    500 -> 0.10

para cada (qtd, esperado) na tabela:
    teste nome = "desconto para " + qtd + " itens é " + esperado
        afirmar(calcularDesconto(qtd) == esperado)

// Propriedade (oráculo parcial, vale para qualquer entrada):
teste "desconto nunca diminui quando a quantidade aumenta":
    para qtd em 1..1000:
        afirmar(calcularDesconto(qtd + 1) >= calcularDesconto(qtd))

// Verificação de sensibilidade: quebrar de propósito e conferir que falha.
//   troca ">= 10" por "> 10" no código  -> o exemplo "10 -> 0.05" DEVE falhar.
//   Se nenhum teste falhar, a suíte não detecta essa regressão.

// Comportamento, não estrutura: o teste chama só calcularDesconto(qtd)
// e olha o valor devolvido. Não verifica quais funções internas foram chamadas,
// então renomear ou reorganizar o código por dentro não o quebra.
```

Leitura do exemplo: os valores de limite (9, 10, 49, 50) são o caso em que um defeito de comparação (`>` no lugar de `>=`) vira falha observável; o teste de propriedade cobre uma classe inteira de entradas sem calcular a saída exata; a quebra deliberada confirma que o teste é sensível a comportamento. Técnicas de escolha de casos: [04-tecnicas-de-projeto-de-casos-de-teste](./04-tecnicas-de-projeto-de-casos-de-teste.md).

## Referências
**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 11 (Testing Overview) — https://abseil.io/resources/swe-book/html/ch11.html — embasa: objetivos do teste (segurança para mudar, feedback de design), tamanho vs. escopo, testes frágeis, hermeticidade, custo crescente de defeitos tardios.
- Paul Ammann, Jeff Offutt, *Introduction to Software Testing*, cap. 1 (Why do we test software?) — https://www.cambridge.org/highereducation/books/introduction-to-software-testing/95E57CCADEA697EC8594F03729F47311/why-do-we-test-software/9A63D3675D09ED1366C3CB0CFD5EAB95 — embasa: papel central do teste na indústria e a visão de que o trabalho do testador é projetar casos de teste (somente a página introdutória foi lida; a cadeia alcance-infecção-propagação e as definições de falta/erro/falha vêm de conhecimento consolidado da obra, cap. 1, não aberto: citado por conhecimento consolidado, e confirmadas na prática por ASTQB abaixo apenas quanto ao princípio de presença de defeitos).
- Maurício Aniche, *Effective Software Testing: A Developer's Guide*, cap. 1 (Effective and systematic software testing) — https://livebook.manning.com/book/effective-software-testing/chapter-1/v-2 — embasa: estrutura do capítulo (papel da automação, custo do teste, princípios e dificuldade do teste, verificação vs. validação); apenas os títulos de seção foram abertos (não aberto: conteúdo do texto, citado por conhecimento consolidado, confirmado pelos princípios do ASTQB abaixo).

**Artigos/papers**

- Earl T. Barr, Mark Harman, Phil McMinn, Muzammil Shahbaz, Shin Yoo, *The Oracle Problem in Software Testing: A Survey*, IEEE TSE 41(5), 2015 — https://discovery-pp.ucl.ac.uk/id/eprint/1471263/1/06963470.pdf — embasa: definição de oráculo, problema do oráculo como gargalo da automação, custo do oráculo humano, quatro famílias (especificado, derivado, implícito, humano), pseudo-oráculo e teste metamórfico.

**Blogs**

- Kent Beck, *Test Desiderata* — https://testdesiderata.com/ — embasa: as 12 propriedades desejáveis de um teste, conflito preditivo vs. rápido e composabilidade como resolução.
- Martin Fowler, *SelfTestingCode* — https://martinfowler.com/bliki/SelfTestingCode.html — embasa: código autotestável, confiança para mudar, relação com integração contínua e com TDD.
- Martin Fowler, *The Practical Test Pyramid* — https://martinfowler.com/articles/practical-test-pyramid.html — embasa: feedback rápido, custo de cada teste, testar comportamento observável e não detalhes de implementação.

**Sites/guias de referência**

- ASTQB, *ISTQB Foundation Level: Seven Testing Principles* — https://astqb.org/istqb-foundation-level-seven-testing-principles/ — embasa: teste revela defeitos mas não prova ausência, teste exaustivo impossível, teste cedo, agrupamento de defeitos, paradoxo do pesticida, dependência de contexto, falácia da ausência de erros.
- Martin Fowler, índice *Testing* — https://martinfowler.com/testing/ — embasa: panorama dos objetivos do teste (regressão, design, documentação por exemplo), cobertura como indicador de código não testado e não de qualidade, testes exploratórios e em produção como complemento.
