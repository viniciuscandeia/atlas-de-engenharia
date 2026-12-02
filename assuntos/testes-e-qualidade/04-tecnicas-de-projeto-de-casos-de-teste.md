---
assunto: testes-e-qualidade
topico: tecnicas-de-projeto-de-casos-de-teste
resumo: "Como derivar de forma sistemática o menor conjunto de casos que cobre o espaço de entradas: classes de equivalência, valores-limite, tabelas de decisão, estados, combinatório, estrutura e catálogo de bordas."
quando_ler: "ao decidir quais casos de teste escrever para uma função, regra de negócio, máquina de estados ou configuração, e ao decidir quando parar"
relacionados: [testes-e-qualidade/01-fundamentos-de-testes-e-qualidade, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/13-dados-de-teste, testes-e-qualidade/15-testes-de-propriedade, testes-e-qualidade/16-testes-de-mutacao, testes-e-qualidade/17-cobertura-e-metricas-de-eficacia-de-testes, testes-e-qualidade/23-testes-exploratorios-e-qualidade-manual, erros-e-validacao, planejamento-e-requisitos]
---
# Técnicas de projeto de casos de teste

## Conceitos

**Problema.** O espaço de entradas de qualquer unidade não trivial é praticamente infinito. Teste exaustivo é inviável, então escolher casos é uma decisão de engenharia: o objetivo é o menor conjunto que ainda revela o maior número de defeitos prováveis. Escrever "alguns exemplos que vieram à cabeça" não é projeto de casos; é amostragem enviesada pelo caminho feliz.

**Duas famílias.**

- **Baseadas em especificação (caixa-preta):** derivam casos do que o componente *deve* fazer (requisitos, contrato, regras). Não dependem da implementação, portanto sobrevivem a refatorações e detectam omissões (comportamento exigido que não foi codificado).
- **Baseadas em estrutura (caixa-branca):** derivam casos do código existente (instruções, ramos, condições, fluxo de dados). Detectam código não exercitado, mas não detectam o que falta no código.
- **Baseadas em experiência:** adivinhação de erros, listas de verificação de bordas, testes exploratórios. Cobrem o que as técnicas formais não modelam.

As famílias são complementares: a especificação gera os casos, a estrutura audita o que ficou sem cobrir e a experiência acrescenta os casos que nenhum modelo previu.

**Técnicas de especificação.**

| Técnica | Ideia central | Domínio típico |
|---|---|---|
| Classes de equivalência | Dividir entradas em grupos que o sistema trata do mesmo jeito; um representante por grupo | Qualquer entrada com faixas, conjuntos ou condições |
| Valores-limite | Testar nas fronteiras entre classes, onde erros de comparação se concentram | Limiares numéricos, tamanhos, datas, contagens |
| Tabela de decisão | Enumerar combinações de condições e a ação resultante | Regras de negócio com várias condições que interagem |
| Transição de estados | Modelar estados, eventos, guardas e ações; cobrir transições (válidas e inválidas) | Comportamento que depende de histórico (fluxos, ciclo de vida) |
| Combinatório (pares e t-way) | Cobrir todas as combinações de t parâmetros, não todas as de n | Muitos parâmetros independentes (configurações, opções, ambientes) |
| Grafo de causa e efeito | Grafo booleano causas → efeitos, convertido em tabela de decisão | Especificações com lógica booleana densa |
| Adivinhação de erros | Listar erros prováveis por experiência e escrever casos para eles | Complemento final de qualquer conjunto |

**Classe de equivalência.** Conjunto de entradas para as quais, por hipótese, o componente se comporta do mesmo modo: se um valor da classe revela um defeito, os demais também revelariam; se um passa, os demais passariam. A hipótese é um *julgamento*, nem sempre verdadeira; se houver motivo para crer que membros da classe seguem caminhos diferentes, a classe deve ser subdividida.

**Valor-limite.** Programadores erram comparações (`<` no lugar de `<=`, deslocamento de um). Por isso os valores na fronteira e imediatamente ao redor têm retorno maior que valores no meio da classe. Terminologia útil: *ponto on* é o valor exatamente na fronteira; *ponto off* é o valor mais próximo possível que inverte o resultado do ponto on; *ponto in* e *ponto out* são valores bem dentro e bem fora da região. Com um ponto on e um off por fronteira, trata-se cada fronteira de modo independente.

**Interação entre parâmetros.** Evidência empírica (estudos de falhas reais de software) indica que a maioria das falhas é induzida por um fator isolado ou pela interação de dois, com progressivamente menos falhas causadas por três ou mais, até cerca de seis. Daí o teste combinatório: cobrir todas as combinações de t valores entre parâmetros, o que cresce com `v^t` (v valores por parâmetro) em vez de `v^n`.

**Critério de parada.** Parar quando (1) todas as classes, fronteiras, linhas de decisão e transições do modelo foram cobertas, (2) a auditoria estrutural não mostra código relevante sem exercício, (3) a revisão do catálogo de bordas não acrescenta casos novos e (4) o custo de mais casos excede o risco residual. O rigor deve ser proporcional ao risco do componente.

## Regras

1. **DEVE** partir da especificação (requisito, contrato, regra) e só depois olhar o código. Porque: partir do código reproduz as suposições do autor e nunca revela omissões.
2. **DEVE** particionar cada entrada e cada saída em classes válidas e inválidas, numerando as classes. Porque: a numeração torna a cobertura auditável e expõe classes esquecidas.
3. **DEVE** subdividir uma classe quando houver razão para crer que seus membros seguem caminhos diferentes. Porque: a hipótese de equivalência é um julgamento, e classes grossas escondem defeitos.
4. **DEVE** derivar as classes da especificação, não de pontos arbitrários da faixa. Porque: escolher 0, metade e máximo ignora os valores que a regra de negócio torna significativos.
5. **DEVE** cobrir, no mesmo caso de teste, o maior número possível de classes válidas ainda não cobertas, e escrever um caso separado para cada classe inválida. Porque: casos válidos combinados são econômicos; casos com duas entradas inválidas deixam uma verificação mascarar a outra.
6. **DEVE** incluir um único valor inválido por caso negativo e manter as demais entradas válidas. Porque: uma checagem de erro pode suplantar as seguintes, tornando o caso incapaz de provar a segunda validação.
7. **DEVE** aplicar análise de valores-limite a toda fronteira numérica, de tamanho, de contagem e de tempo, tanto de entrada quanto de saída. Porque: erros de comparação e de deslocamento de um concentram-se nas fronteiras.
8. **DEVE**, para cada fronteira, testar no mínimo o ponto on e o ponto off (ou os três valores: abaixo, no limite e acima). Porque: só o par on/off distingue `<` de `<=`.
9. **DEVE** usar tabela de decisão quando três ou mais condições interagem para produzir a ação, verificando completude (todas as combinações presentes) e ausência de contradição. Porque: listas de exemplos omitem combinações sem que ninguém perceba.
10. **DEVE** reduzir a tabela por consolidação de linhas só quando a condição for irrelevante ("tanto faz") para o resultado, e registrar a justificativa. Porque: consolidação indevida remove casos que revelam defeitos.
11. **DEVE** modelar como máquina de estados qualquer componente cujo comportamento dependa do histórico, cobrindo todos os estados, todas as transições válidas e as transições inválidas (evento em estado que não o aceita). Porque: defeitos de ciclo de vida moram nas transições proibidas que o código deixou passar.
12. **DEVE** representar guardas e ações da máquina de estados no modelo, não só os estados. Porque: a mesma transição com guarda verdadeira e falsa são dois casos.
13. **DEVE** definir previamente o resultado esperado de cada caso a partir da especificação (oráculo), nunca a partir da saída observada. Porque: gravar a saída atual como esperada transforma defeitos em "comportamento correto".
14. **DEVE** reduzir os valores de cada parâmetro a representantes (classes e limites) antes de aplicar teste combinatório. Porque: o número de testes cresce com `v^t`; faixas brutas tornam o conjunto intratável.
15. **DEVE** declarar restrições (combinações impossíveis ou proibidas) ao gerar o conjunto combinatório, em vez de apagar testes depois. Porque: apagar casos inválidos remove também combinações válidas que só aquele caso cobria.
16. **DEVERIA** começar combinatório com t=2 (pares), subir t enquanto o nível mais alto ainda encontrar defeitos e tentar t+1 uma vez ao final. Porque: o número de testes cresce com o expoente t; usa-se a menor força que o risco justifica.
17. **DEVERIA** usar t maior (3 a 6) ou teste exaustivo do subconjunto crítico em software de missão crítica ou segurança. Porque: pares podem deixar escapar uma fração relevante dos defeitos (a literatura cita de 10% a 40% ou mais).
18. **DEVERIA** limitar cada parâmetro combinatório a cerca de 8 a 10 valores. Porque: acima disso o conjunto cresce a ponto de perder a vantagem.
19. **DEVERIA** usar grafo de causa e efeito apenas quando a lógica booleana for densa e a tabela de decisão direta ficar difícil de montar. Porque: o grafo é uma notação intermediária para chegar à mesma tabela.
20. **DEVERIA** auditar o conjunto derivado da especificação com uma medida estrutural (instruções, ramos, condições) e tratar código descoberto como pergunta: caso faltante, código morto ou requisito oculto. Porque: a estrutura revela o que a especificação não descreve.
21. **DEVERIA** passar um catálogo de bordas recorrentes (seção Decisões) sobre cada entrada antes de encerrar. Porque: são os defeitos que se repetem em qualquer sistema.
22. **DEVERIA** acrescentar casos por adivinhação de erros ao final, registrando o motivo (defeito já visto, suposição provável do autor). Porque: casos justificados viram conhecimento reutilizável.
23. **DEVERIA** transformar todo defeito escapado em caso de teste e perguntar em que classe, fronteira ou combinação ele vivia. Porque: o modelo de partições estava incompleto e precisa ser corrigido.
24. **EVITAR** gerar casos só pela estrutura (cobrir linha por linha). Porque: cobertura estrutural alta com oráculo fraco não prova correção, e omissões continuam invisíveis.
25. **EVITAR** tomar a cobertura de linhas como critério de parada isolado. Porque: ver [cobertura e métricas de eficácia](./17-cobertura-e-metricas-de-eficacia-de-testes.md) e [testes de mutação](./16-testes-de-mutacao.md).
26. **EVITAR** múltiplos casos da mesma classe sem justificativa. Porque: repetição não aumenta a detecção e encarece a manutenção.
27. **EVITAR** valores aleatórios sem semente como forma de "cobrir mais". Porque: casos não reproduzíveis não são projeto; para geração automática de entradas ver [testes de propriedade](./15-testes-de-propriedade.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Entrada com faixa, conjunto ou condição "deve ser" | Classes de equivalência (faixa: 1 válida + 2 inválidas, abaixo e acima; "deve ser": 1 válida + 1 inválida) e depois limites | Não há partição: tratar como valor único e testar o caso e a ausência |
| Há limiar numérico, tamanho, contagem, intervalo de tempo | Valores-limite: pontos on e off de cada fronteira (ou abaixo/limite/acima) | Se o conjunto explodir, aplicar limites só nas fronteiras de maior risco e classes no restante |
| Três ou mais condições combinadas determinam a ação | Tabela de decisão com verificação de completude e contradição | Duas condições: lista direta de exemplos já é suficiente |
| A tabela de decisão ficou difícil de montar por lógica booleana encadeada | Grafo de causa e efeito convertido em tabela | Montar a tabela direto |
| Comportamento depende de estado anterior ou de sequência de eventos | Transição de estados: todos os estados, todas as transições, transições inválidas, guardas | Sem histórico: classes e limites bastam |
| Há sequências críticas (protocolos, fluxos longos) | Cobrir sequências de t eventos (ex.: todas as de 3 eventos) respeitando restrições de ordem | Cobrir todas as transições simples |
| Muitos parâmetros independentes (opções, ambientes, flags) | Combinatório t=2, subindo t conforme risco, com restrições declaradas | Poucos parâmetros e poucos valores: produto cartesiano completo |
| Software crítico (vida, dinheiro, segurança) | t de 3 a 6 ou exaustivo no núcleo crítico, mais limites e estados completos | Risco baixo: pares e limites principais |
| Conjunto da especificação pronto | Medir cobertura estrutural e investigar o que ficou fora | Sem a medida, aceitar o risco explicitamente |
| Um único caso cobre melhor várias classes válidas | Combinar classes válidas no mesmo caso | Classes inválidas: um caso por classe |
| Defeito escapou para produção | Transformar em caso, corrigir o modelo de partições, procurar classes irmãs | Registrar como risco aceito, com motivo |
| Caso novo exigiria infraestrutura cara para pouca diferença de risco | Cobrir no nível mais barato que ainda reproduza o defeito (ver [níveis e escopos](./02-niveis-e-escopos-de-teste.md)) | Manter no nível onde o defeito pode ocorrer |

**Catálogo de bordas recorrentes** (passar sobre cada entrada):

| Categoria | Casos a incluir |
|---|---|
| Ausência | nulo/ausente, vazio, só espaços, coleção vazia, coleção com 1 elemento, zero |
| Numéricos | zero, 1, -1, mínimo e máximo do tipo, mínimo-1 e máximo+1 (estouro), negativo onde só positivo é esperado, fração, arredondamento, perda de precisão em ponto flutuante, não numérico, infinito e "não é número" |
| Tamanho e contagem | tamanho mínimo, máximo, máximo+1, uma unidade acima/abaixo, comprimento exatamente no limite |
| Texto e codificação | acentos, caracteres compostos × decompostos, emojis e pontos de código fora do plano básico, direção da escrita, maiúsculas/minúsculas, espaços nas pontas, quebras de linha, caracteres de controle, byte nulo, aspas e delimitadores, texto muito longo, texto de outra codificação |
| Datas e horas | fim de mês e de ano, ano bissexto, 29 de fevereiro, mudança de horário de verão (hora inexistente e hora repetida), fusos e deslocamentos, meia-noite, segundo bissexto, data mínima e máxima do tipo, início/fim exclusivo × inclusivo, comparação de data com data-hora |
| Ordem e repetição | já ordenado, inverso, com duplicatas, todos iguais, itens repetidos na entrada, repetição da mesma requisição |
| Concorrência | duas requisições simultâneas ao mesmo recurso, leitura durante escrita, ordem inversa de chegada, reentrega, atualização perdida, tempo esgotado no meio da operação (ver [concorrentes e distribuídos](./18-testes-de-sistemas-concorrentes-e-distribuidos.md)) |
| Recursos e ambiente | falta de espaço, rede indisponível, resposta lenta, dependência devolvendo erro ou vazio, permissão negada |
| Estado e permissão | operação fora de ordem, usuário sem permissão, recurso de outro dono, recurso já removido |
| Formato | campo extra desconhecido, campo ausente, tipo errado, estrutura aninhada profunda (validação em si: ver [erros e validação](../erros-e-validacao/)) |

> Nota (posição minoritária): parte da literatura trata classes e limites como técnicas separadas e exige as duas; outra fonte de ensino prática argumenta que partição e fronteira levam aos mesmos casos e que a ordem em que se descobre cada caso importa pouco, desde que cada fronteira receba seus pontos on/off. Adote o procedimento único: particione, depois examine cada fronteira.

> Nota (posição minoritária): há quem trate o pareamento (t=2) como padrão suficiente. A posição dominante na pesquisa empírica é que pares são um bom custo-benefício para risco médio, mas perdem uma fração relevante de falhas quando existe interação de ordem superior; portanto t deve acompanhar o risco.

> Nota (posição minoritária): a ideia de "um valor por classe" é questionada em sistemas onde o comportamento é contínuo ou emergente. Nesses casos, complementar com geração automática ([testes de propriedade](./15-testes-de-propriedade.md)) e exploração ([testes exploratórios](./23-testes-exploratorios-e-qualidade-manual.md)).

**Como combinar especificação e estrutura (procedimento).**

1. Derive casos da especificação: classes, limites, decisão, estados, combinações.
2. Automatize e execute. Registre resultado esperado antes de ver a saída.
3. Meça cobertura estrutural (instruções, ramos, condições).
4. Para cada trecho descoberto: ou falta um caso na especificação (adicione), ou o código é morto (remova), ou o código implementa regra não documentada (documente e teste).
5. Acrescente casos de experiência (catálogo de bordas, defeitos anteriores).
6. Verifique a força do conjunto com mutação, quando disponível ([testes de mutação](./16-testes-de-mutacao.md)).

**Técnicas baseadas em estrutura (resumo operacional).**

- *Instrução:* cada instrução executada ao menos uma vez. Mínimo; deixa ramos "sem else" sem exame.
- *Ramo (decisão):* cada resultado de cada decisão (verdadeiro e falso) executado. Padrão razoável para código de negócio.
- *Condição:* cada subcondição atômica assume verdadeiro e falso. Não implica ramo.
- *Condição/decisão modificada (MC/DC):* cada condição demonstradamente influencia sozinha o resultado da decisão. Reservada a software crítico por exigir muitos casos.
- *Caminhos de laço:* zero, uma e várias iterações; limite de iterações; saída antecipada.
- *Fluxo de dados:* pares definição-uso de cada variável relevante.
A cobertura estrutural é um instrumento de *auditoria*, não uma meta ([cobertura e métricas](./17-cobertura-e-metricas-de-eficacia-de-testes.md)).

## Checklist

**Ao planejar**

- [ ] Li a especificação (requisito, contrato, regras) e listei entradas, saídas e condições.
- [ ] Particionei cada entrada em classes válidas e inválidas e numerei as classes.
- [ ] Marquei as fronteiras (numéricas, de tamanho, de contagem, de tempo) e escolhi pontos on/off.
- [ ] Identifiquei condições que interagem e montei tabela de decisão (completa e sem contradição).
- [ ] Identifiquei estados, eventos, guardas e ações; listei transições inválidas.
- [ ] Contei os parâmetros independentes e decidi: produto cartesiano, pares ou t maior; declarei restrições.
- [ ] Defini o resultado esperado de cada caso a partir da especificação.
- [ ] Passei o catálogo de bordas sobre cada entrada.
- [ ] Defini o critério de parada proporcional ao risco.

**Ao revisar**

- [ ] Cada classe tem pelo menos um caso; cada classe inválida tem um caso próprio com um único valor inválido.
- [ ] Cada fronteira tem pontos dos dois lados; comparações `<` e `<=` seriam distinguidas.
- [ ] Toda linha da tabela de decisão tem caso (ou justificativa de consolidação).
- [ ] Toda transição (e pelo menos as inválidas críticas) tem caso; guardas testadas nos dois sentidos.
- [ ] Combinações impossíveis foram excluídas por restrição, sem perder cobertura de outras combinações.
- [ ] A cobertura estrutural foi medida e as lacunas foram explicadas (caso faltante, código morto, regra oculta).
- [ ] Nenhum caso depende de valor aleatório sem semente ou da saída observada como oráculo.
- [ ] Casos redundantes da mesma classe foram removidos ou justificados.
- [ ] Defeitos anteriores nesse componente viraram casos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Só há casos do caminho feliz e "um erro qualquer" | Particionar entradas; um caso por classe inválida |
| Teste com duas entradas inválidas que "falha como esperado" | Separar: um valor inválido por caso, demais válidos |
| Valores escolhidos "no meio" da faixa (ex.: metade do máximo) | Derivar classes da regra; testar limites com pontos on/off |
| Testa-se `x == limite` mas nunca `limite+1` ou `limite-1` | Acrescentar os dois lados; confirmar que `<` × `<=` é distinguido |
| Dezenas de testes da mesma classe com números diferentes | Manter um representante por classe e os limites |
| Regra com várias condições coberta por 3 exemplos | Tabela de decisão completa; verificar linhas faltantes |
| Fluxo de ciclo de vida testado só pelo caminho sequencial | Modelar estados; cobrir transições inválidas e guardas |
| Produto cartesiano de configurações que nunca termina | Combinatório com restrições; subir t conforme risco |
| Casos inválidos apagados à mão do conjunto combinatório | Declarar restrições e regenerar |
| Meta única de cobertura de linhas (por exemplo, "80%") sem oráculo | Derivar da especificação; medir cobertura como auditoria; usar mutação |
| Resultado esperado copiado da saída atual | Determinar o oráculo na especificação antes de executar |
| Nenhum caso com vazio, nulo, uma unidade, zero, acentos, fuso, ano bissexto | Aplicar o catálogo de bordas |
| Entrada gerada por sorteio sem semente nem registro | Fixar a semente ou usar teste de propriedade |
| Defeito escapa e só se corrige o código | Adicionar o caso e rever as partições |
| Casos derivados somente do código (cada `if` ganha um teste) | Retornar à especificação; usar a estrutura como auditoria |

## Exemplo agnóstico

Regra (especificação): "Calcular desconto de frete. Pedidos de valor `total` entre 100,00 (inclusive) e 300,00 (exclusive) têm frete com 50% de desconto; a partir de 300,00 o frete é grátis; abaixo de 100,00 não há desconto. Cliente com assinatura ativa tem sempre o frete grátis. Não há desconto para pedido com total zero ou menor."

```
entradas:   total (decimal), assinaturaAtiva (booleano)
saida:      percentualDesconto ∈ {0, 50, 100}  ou  erro de entrada

== 1. Classes de equivalência (numeradas) ==
total:
  V1: 0 < total < 100         → 0%
  V2: 100 <= total < 300      → 50%
  V3: total >= 300            → 100%
  I1: total <= 0              → erro
  I2: total ausente/não numérico → erro
assinaturaAtiva:
  V4: verdadeiro   V5: falso
  I3: ausente      → erro (ou padrão documentado)

== 2. Valores-limite (pontos on/off) ==
fronteira 100:  99.99 (off) | 100.00 (on) | 100.01
fronteira 300:  299.99 (off) | 300.00 (on) | 300.01
fronteira 0:    0.00 (on, inválido) | 0.01 (off, válido)

== 3. Tabela de decisão (condições que interagem) ==
              R1   R2   R3   R4   R5   R6
total>0       S    S    S    S    S    N
total>=100    N    S    S    S    -    -
total>=300    -    N    S    -    -    -
assinatura    N    N    N    S    S    -   (R4: ass. com total válido)
-----------------------------------------------
ação         0%   50%  100% 100% 100% erro

(Linhas R4/R5 "assinatura = S" consolidam as faixas porque o resultado
independe do total quando total>0; R6 cobre total<=0 mesmo com assinatura.)
Pergunta aberta registrada: assinatura ativa com total<=0 → erro ou 100%?
→ ambiguidade da especificação: resolver antes de testar.

== 4. Casos derivados (cada um com 1 valor inválido no máximo) ==
 id  total    ass.   esperado
 T1  50.00    N      0%          (V1,V5)
 T2  99.99    N      0%          (limite off)
 T3  100.00   N      50%         (limite on)
 T4  299.99   N      50%         (limite off)
 T5  300.00   N      100%        (limite on)
 T6  50.00    S      100%        (V4, assinatura vence faixa)
 T7  0.00     N      erro        (I1, limite)
 T8  0.01     N      0%          (limite válido)
 T9  -1.00    N      erro        (I1)
 T10 ausente  N      erro        (I2)
 T11 100.00   ausente erro       (I3, resto válido)

== 5. Catálogo de bordas aplicado ==
 total com muitas casas decimais (100.005); total muito grande;
 arredondamento no limite (99.995); repetição da mesma chamada.

== 6. Auditoria estrutural ==
 medir ramos; se o ramo "assinatura && total <= 0" ficou sem exercício,
 decidir: caso faltante (T12), código morto ou regra oculta.
```

Modelo de estados (ciclo de vida de um pedido), para comparação:

```
estados:  Novo, Pago, Enviado, Entregue, Cancelado
eventos:  pagar, enviar, entregar, cancelar
transições válidas:
  Novo --pagar--> Pago
  Pago --enviar--> Enviado
  Enviado --entregar--> Entregue
  Novo --cancelar--> Cancelado
  Pago --cancelar [antes de enviar]--> Cancelado

tabela estado × evento (cada célula vira caso; vazias = inválidas):
                 pagar    enviar   entregar  cancelar
  Novo           Pago     -        -         Cancelado
  Pago           -        Enviado  -         Cancelado
  Enviado        -        -        Entregue  -
  Entregue       -        -        -         -
  Cancelado      -        -        -         -

casos: 5 transições válidas + as células inválidas relevantes
       (ex.: enviar em Novo, cancelar em Enviado, pagar em Cancelado)
       esperado nas inválidas: rejeição sem alterar o estado.
```

Combinatório (pares) para três parâmetros com restrição:

```
sistema: {A, B, C}   navegador: {P, Q, R}   protocolo: {4, 6}
produto cartesiano = 3 × 3 × 2 = 18 testes
cobertura de pares: todas as 9 + 6 + 6 = 21 pares de valores
conjunto gerado: ≈ 9 testes (cada par de valores aparece ao menos uma vez)
restrição declarada: navegador=R só existe em sistema=A
  → o gerador exclui combinações inválidas e ainda cobre o resto
```

## Referências

**Livros**

- Glenford Myers, Corey Sandler, Tom Badgett, *The Art of Software Testing*, cap. 4 (projeto de casos: classes de equivalência, valores-limite, grafos de causa e efeito, adivinhação de erros, estratégia) — https://www.cs.purdue.edu/homes/bxd/307/MyersChap04.html — embasa: regras de classes válidas/inválidas, um valor inválido por caso, limites de entrada e saída, adivinhação de erros (zero, vazio, um) e combinar métodos (excerto de curso aberto sobre o capítulo).
- Maurício Aniche, *Effective Software Testing: A Developer's Guide*, cap. 2 (teste baseado em especificação) — https://livebook.manning.com/book/effective-software-testing/chapter-2 — embasa: processo em sete passos (entender, explorar, particionar, limites, casos, automatizar, aumentar com experiência), iteratividade e proporcionalidade ao risco; pontos on/off/in/out (conforme material do curso do autor, citado por conhecimento consolidado do cap. 2; o texto do capítulo não foi aberto na íntegra).
- Paul Ammann, Jeff Offutt, *Introduction to Software Testing*; Lee Copeland, *A Practitioner's Guide to Software Test Design*; Boris Beizer, *Software Testing Techniques* (não aberto: citado por conhecimento consolidado) — embasa: critérios estruturais (instrução, ramo, condição, MC/DC, fluxo de dados) e tabelas de decisão/estados; as regras de estrutura foram confirmadas pelas fontes abertas acima e por NIST SP 800-142, que cita esses textos.

**Artigos/papers**

- D. Richard Kuhn, Raghu Kacker, Yu Lei, *Practical Combinatorial Testing* (NIST Special Publication 800-142, 2010) — https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-142.pdf — embasa: regra da interação (falhas por 1 a 6 fatores), limites do teste por pares (10% a 40% ou mais de defeitos podem escapar), crescimento `v^t`, restrições em vez de apagar testes, representantes por classe e limites (3 valores por fronteira), até 8 a 10 valores por parâmetro, estratégia de subir t até não achar defeitos e critério de parada.
- NIST, página da publicação SP 800-142 — https://csrc.nist.gov/pubs/sp/800/142/final — embasa: autoria, escopo e disponibilidade de ferramentas de geração.

**Blogs**

- TechTarget, *How to make use of specification-based test techniques* — https://www.techtarget.com/searchsoftwarequality/tip/How-to-make-use-of-specification-based-test-techniques — embasa: quando usar classes, limites, tabelas de decisão e transição de estados, e o par negativo para cada teste positivo.

**Sites/guias de referência**

- NIST, *Automated Combinatorial Testing for Software* — https://csrc.nist.gov/projects/automated-combinatorial-testing-for-software — embasa: teste combinatório t-way, matrizes de cobertura, ganho de 20x a 700x no tamanho do conjunto reportado em estudos, ferramenta pública de geração e extensão a sequências de eventos.
