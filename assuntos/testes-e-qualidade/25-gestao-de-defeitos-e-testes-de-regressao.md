---
assunto: testes-e-qualidade
topico: gestao-de-defeitos-e-testes-de-regressao
resumo: "Ciclo de vida de um defeito do relato à prevenção: relato reproduzível, triagem, redução, localização por bissecção, teste que falha antes da correção, análise de escape e política de defeitos conhecidos."
quando_ler: "ao receber ou triar um relato de defeito, ao corrigir um bug, ao decidir se um defeito conhecido será corrigido, agendado ou aceito, e ao revisar por que um defeito escapou da estratégia de testes"
relacionados: [testes-e-qualidade/08-tdd, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/17-cobertura-e-metricas-de-eficacia-de-testes, testes-e-qualidade/03-estrategia-de-testes-piramide-e-trofeu, testes-e-qualidade/02-niveis-e-escopos-de-teste, testes-e-qualidade/12-testes-de-aprovacao-snapshot-e-caracterizacao]
---
# Gestão de defeitos e testes de regressão

## Conceitos

**Defeito, falha, infecção.** Distinguir três coisas: o *defeito* é o trecho de código (ou configuração, ou dado) errado; a *infecção* é o estado interno incorreto que ele produz; a *falha* é o efeito observável externamente. Um relato descreve falhas; a correção age sobre o defeito. Entre os dois existe uma cadeia causa-efeito que precisa ser percorrida de trás para frente, e só se considera o defeito encontrado quando corrigi-lo faz a falha desaparecer e restaurá-lo a faz voltar.

**Ciclo do defeito.** Relato → reprodução → triagem (severidade e prioridade) → redução do caso → localização (onde, em que mudança) → teste que reproduz a falha (vermelho) → correção da causa → teste verde + suíte → análise de escape → ajuste da estratégia. Cada etapa produz um artefato rastreável (relato, caso mínimo, teste, commit, classificação do escape).

**Relato acionável.** Permite ao responsável ver a falha acontecer sem perguntar nada: passos exatos e ordenados, entradas, observado versus esperado, mensagens de erro literais (inclusive números), versões e ambiente, frequência se intermitente, e separação explícita entre fato e hipótese.

**Redução (minimização) do caso.** Transformar uma entrada ou sequência de ações que falha em outra menor que ainda falha. O critério prático de parada é a *minimalidade local*: remover qualquer elemento restante faz a falha sumir. A redução pode ser manual ou automática, desde que exista um teste automatizado que responda "a falha ainda está presente?".

**Bissecção do histórico.** Quando o sistema funcionava numa versão anterior, a mudança que introduziu a falha é encontrada por busca binária sobre as versões ordenadas: cada teste elimina metade dos candidatos, então n versões custam cerca de log2(n) testes. Exige um teste automático de pass/fail por versão e uma noção de "intestável" para versões que não compilam ou não sobem.

**Teste de regressão.** Teste que fixa um comportamento corrigido ou preservado para que ele não volte a quebrar. Dois sentidos: (a) o teste específico escrito para um defeito corrigido; (b) a suíte inteira reexecutada para detectar que uma mudança quebrou o que funcionava. Este tópico trata do sentido (a) e do uso disciplinado de (b); seleção e velocidade da suíte estão em [Suíte de testes em escala](./20-suite-de-testes-em-escala.md).

**Severidade e prioridade.** *Severidade* mede o impacto técnico e de negócio se o defeito ocorrer (perda de dados, indisponibilidade, resultado errado, cosmético). *Prioridade* mede a urgência de tratar, que combina severidade com frequência, número de afetados, existência de contorno, custo da correção e risco da correção. São eixos independentes: defeito de severidade alta e probabilidade ínfima pode ter prioridade baixa; erro cosmético na tela de entrada de um produto em lançamento pode ter prioridade alta.

**Escape (defeito escapado).** Defeito que passou pelas verificações previstas e foi descoberto depois, por usuário, operação ou etapa posterior. A análise de escape pergunta qual é a *camada mais cedo* que deveria tê-lo pego e por que não pegou. O "deveria" se aplica à camada do sistema de verificação, não a uma pessoa.

**Corrigir sintoma versus causa.** Sintoma é o ponto onde a falha aparece; causa é o primeiro ponto da cadeia que está errado. Corrigir o sintoma (tratar o valor ruim no ponto de uso, engolir a exceção, repetir a operação) esconde a falha sem remover o defeito, que reaparece em outro caminho. Corrigir a causa pode exigir ainda uma correção de processo: o que permitiu o defeito entrar.

Escopo: este tópico não cobre postmortem e gestão de incidentes nem depuração em produção ([Observabilidade e operação](../observabilidade-e-operacao/)), débito técnico ([Design de código](../design-de-codigo/)), taxonomia e tratamento de erros no código ([Erros e validação](../erros-e-validacao/)) nem gestão de vulnerabilidades ([Segurança por design](../seguranca-por-design/)).

## Regras

### Relato e reprodução

1. **DEVE** exigir de todo relato: passos reproduzíveis, entrada concreta, resultado observado, resultado esperado, versão e ambiente. Porque: quem corrige precisa ver a falha acontecer; "não funciona" não dá ponto de partida.
2. **DEVE** registrar mensagens de erro e números literalmente, sem parafrasear. Porque: o detalhe literal costuma conter a pista decisiva e a paráfrase a destrói.
3. **DEVE** rotular hipóteses como hipóteses e sempre incluir também os sintomas. Porque: uma teoria errada enviada no lugar dos fatos desvia a investigação.
4. **DEVE** reproduzir a falha antes de tentar corrigir, preferindo um comando ou teste automatizado. Porque: sem reprodução confiável não há como saber se a correção funcionou; o defeito não "some sozinho".
5. **DEVERIA** tratar o defeito intermitente como defeito com condições desconhecidas: registrar taxa de ocorrência, buscar o que varia entre execuções que falham e que passam (dados, ordem, relógio, carga, máquina) e forçar essas variáveis. Porque: intermitência tem causa; aumentar a taxa de ocorrência torna-a investigável. Ver [Testes flaky](./19-testes-flaky.md).
6. **EVITAR** reinstalar, reiniciar, repetir ações ou "mexer em tudo" antes de registrar o estado da falha. Porque: destrói evidências e pode agravar o problema.

### Triagem

7. **DEVE** classificar cada defeito em severidade e prioridade separadamente, com critérios escritos e escala pequena (3 a 4 níveis). Porque: mistura dos dois eixos gera disputa e fila incoerente.
8. **DEVE** confirmar se o relato é realmente um defeito (violação de comportamento especificado ou razoavelmente esperado) e não mudança de requisito, dúvida de uso ou duplicata. Porque: tratar pedido de mudança como defeito distorce métricas e prioridades.
9. **DEVE** deduplicar contra defeitos abertos e conhecidos antes de abrir novo registro, vinculando relatos ao mesmo defeito. Porque: contagem de ocorrências é insumo de prioridade.
10. **DEVERIA** definir prazo máximo de resposta por prioridade e dono único para cada defeito. Porque: defeito sem dono nem prazo apodrece na fila.

### Redução e localização

11. **DEVE** reduzir o caso a um exemplo mínimo e autocontido antes de investigar a causa quando a entrada for grande ou a sequência de ações longa. Porque: o caso mínimo exclui o irrelevante, acelera cada experimento e vira o teste de regressão quase pronto.
12. **DEVERIA** automatizar a redução quando houver teste automático de pass/fail: remover pedaços da entrada, rodar o teste, manter a remoção se a falha persistir, e repetir até que nenhuma remoção individual preserve a falha. Porque: a busca sistemática encontra casos menores do que a intuição e dispensa trabalho manual repetitivo.
13. **DEVE** fixar o critério de "falha" do mecanismo automático de redução de forma específica (mesma mensagem, mesmo tipo de falha). Porque: critério frouxo faz a redução convergir para outro defeito, que também falha mas não é o investigado.
14. **DEVE** usar bissecção sobre o histórico quando existir versão sabidamente boa e versão ruim, com teste automático por versão e marcação de versões intestáveis. Porque: reduz a busca de centenas de mudanças a algumas dezenas de execuções, e o resultado é uma mudança específica, não uma região vaga.
15. **DEVERIA** versionar o teste de reprodução fora da árvore bissectada, ou aplicá-lo sobre cada versão candidata. Porque: se o teste viver só na versão nova, versões antigas não o possuem e o resultado da bissecção é inválido.
16. **DEVE** alterar um fator por vez ao experimentar e manter um registro cronológico do que foi tentado e observado. Porque: com duas mudanças simultâneas não se sabe qual produziu o efeito, e sem registro as mesmas hipóteses são repetidas.
17. **DEVERIA** observar antes de supor: instrumentar, inspecionar estados intermediários, comparar execução que passa com execução que falha. Porque: correções baseadas em palpite tratam sintomas e deixam a causa.
18. **DEVERIA** pedir uma segunda visão (explicar o problema a outra pessoa ou agente, reportando sintomas e não teorias) após esforço sem progresso. Porque: a explicação em voz alta e o olhar sem viés expõem premissas não verificadas.
19. **DEVE** questionar premissas básicas e a própria ferramenta de teste (ambiente, configuração, versão realmente em execução, dado realmente usado) quando os resultados não fecham. Porque: boa parte das investigações longas termina em uma premissa falsa trivial.

### Teste antes da correção

20. **DEVE** escrever, antes de corrigir, um teste que reproduza o defeito e **DEVE** vê-lo falhar pelo motivo certo (a mesma falha do relato). Porque: teste que nunca falhou não prova nada; um vermelho pelo motivo errado dá falsa confiança.
21. **DEVE** escrever o teste de regressão no nível mais baixo e mais barato em que a falha ainda se manifeste, e subir de nível só se o defeito depender da integração entre partes. Porque: testes baixos são rápidos, determinísticos e localizam a causa; ver [Níveis e escopos de teste](./02-niveis-e-escopos-de-teste.md) e [Estratégia de testes](./03-estrategia-de-testes-piramide-e-trofeu.md).
22. **DEVE** testar o comportamento observável que o relato descreve, não a linha alterada. Porque: teste acoplado à implementação quebra em refatorações sem proteger o comportamento.
23. **DEVERIA** generalizar o caso do relato para a classe de entradas que ele representa (fronteiras, variações, outros valores do mesmo tipo) e cobrir a classe, não só a instância. Porque: o mesmo defeito costuma ter irmãos no mesmo código.
24. **DEVE** tornar verde com a menor correção que ataca a causa, rodar a suíte completa relevante e confirmar que o teste volta a falhar se a correção for revertida. Porque: demonstra que a correção, e não outra coisa, fez a falha desaparecer.
25. **DEVE** manter o teste de regressão na suíte permanente, com nome que identifique o comportamento (e o identificador do defeito em comentário ou metadado). Porque: o valor do teste está em impedir o retorno; teste removido ou ignorado reabre o defeito.
26. **EVITAR** corrigir sem teste "porque é trivial" ou "porque é difícil de testar". Porque: a dificuldade de testar é informação sobre testabilidade (ver [Testabilidade](./06-testabilidade.md)), e defeitos triviais voltam como regressões.
27. **EVITAR** declarar defeito corrigido porque não reproduziu mais. Porque: sem causa identificada e demonstrada, a falha apenas ficou latente.

### Causa versus sintoma

28. **DEVE** traçar a cadeia causa-efeito da falha até o primeiro estado incorreto e corrigir ali. Porque: corrigir mais adiante deixa o estado inválido circulando e a falha reaparece por outro caminho.
29. **DEVERIA** perguntar após cada correção: "que outro lugar tem o mesmo erro?" e "que regra ou checagem teria impedido este erro de nascer?". Porque: transforma uma correção pontual em eliminação de uma classe de defeitos.
30. **EVITAR** remendos de sintoma (valor padrão que mascara dado inválido, captura genérica de erro, repetição automática de operação, ajuste de teste para aceitar o resultado errado). Porque: escondem o defeito e corrompem o sinal que outros testes e monitores dependem.

### Análise de escape e feedback

31. **DEVE** analisar todo defeito escapado de severidade alta, e uma amostra ou agregado dos demais, respondendo: que camada de verificação deveria ter pegado primeiro, e por que não pegou. Porque: o escape é a medida direta da lacuna da estratégia.
32. **DEVE** classificar o escape por camada mais cedo, uma só (a mais cedo vence), em três causas: lacuna de teste (um teste comum, no nível mais barato e com as ferramentas existentes, poderia tê-lo pego e não existia); lacuna de processo (o teste existia mas não participava do bloqueio de entrega: ignorado, em quarentena, em etapa não bloqueante, resultado desconsiderado); lacuna de ferramenta (nenhum teste que a equipe consiga escrever hoje o pegaria: concorrência, vazamento lento, formato de dado só de produção, configuração). Porque: cada causa pede uma ação diferente; atribuir várias camadas gera ações vagas.
33. **DEVE** terminar toda análise com um ativo de prevenção concreto e verificável (teste nomeado, regra de etapa, métrica com limiar) e **DEVE** conferir que ele teria falhado na mudança que introduziu o defeito. Porque: sem ativo, a análise é opinião; sem a conferência, o ativo pode não proteger.
34. **DEVE** redigir a análise descrevendo sistemas, não pessoas ("o nível de integração não cobria X"). Porque: análise com culpado leva a ocultar escapes e ensina menos.
35. **DEVERIA** agrupar defeitos por componente, tipo de causa, nível em que deveriam ter sido pegos e origem (requisito, projeto, codificação, configuração, integração), e revisar o agregado periodicamente. Porque: agrupamentos mostram onde concentrar testes, revisão e refatoração; defeitos tendem a se concentrar em poucas áreas.
36. **DEVERIA** usar as métricas de escape (proporção de defeitos achados depois do nível em que deveriam ter sido achados, tempo de detecção, reincidência) como sinal de tendência, não como meta individual ou de equipe. Porque: metas sobre contagem de defeitos induzem a não registrar, reclassificar ou dividir defeitos. Ver [Cobertura e métricas de eficácia de testes](./17-cobertura-e-metricas-de-eficacia-de-testes.md).
37. **DEVERIA** tratar defeito reincidente (mesmo componente ou mesma causa) como evidência de correção de sintoma ou de lacuna sistêmica e subir a análise de nível. Porque: reincidência é o sinal mais claro de que o ciclo não fechou.

### Políticas de defeitos conhecidos

38. **DEVE** decidir explicitamente, por defeito, entre corrigir agora, agendar ou aceitar, e registrar a decisão, o motivo, o responsável, o contorno e a condição de revisão. Porque: defeito aceito sem registro vira surpresa; defeito ignorado sem dono nunca é revisitado.
39. **DEVE** corrigir imediatamente (ou bloquear a entrega) defeitos que causam perda ou corrupção de dados, violam segurança, afetam fluxo central sem contorno, ou cuja falha seja irreversível para o usuário. Porque: o custo do impacto supera qualquer custo de atraso.
40. **DEVERIA** limitar o estoque de defeitos conhecidos abertos e tratar crescimento contínuo como alerta de capacidade, não de fila. Porque: lista longa vira ruído, perde confiança e esconde os importantes.
41. **DEVERIA** definir validade para defeitos aceitos (revisão por data ou por evento, como mudança no componente). Porque: o contexto que justificou a aceitação muda.
42. **DEVE** manter a evidência do defeito conhecido executável quando possível (teste marcado como falha esperada, com referência ao registro), e **DEVE** garantir que ele falhe de forma ruidosa quando passar a funcionar. Porque: teste de falha esperada que silenciosamente passa ou é desligado perde o vínculo com o registro.
43. **EVITAR** desligar, pular ou relaxar teste de regressão para liberar a entrega sem registro de defeito e dono. Porque: apaga a proteção e a memória do problema.
44. **EVITAR** fechar defeito por "não reproduzível" sem tentar reduzir variáveis e sem registrar o que foi tentado. Porque: o defeito retorna e o histórico de tentativas é perdido.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Relato sem passos, ambiente ou esperado | Devolver ao relator com lista do que falta; não triar | Triar |
| Relato descreve comportamento não especificado ou desejo novo | Registrar como mudança de requisito, fora do fluxo de defeitos | Tratar como defeito |
| Existe versão sabidamente boa e a falha é reproduzível por teste automático | Bissectar o histórico | Reduzir o caso e investigar a cadeia causa-efeito |
| Entrada ou sequência de ações da falha é grande | Reduzir ao mínimo (automático se houver teste pass/fail) | Seguir para localização direta |
| Falha intermitente | Medir taxa, variar condições, aumentar frequência, instrumentar | Reproduzir normalmente |
| Defeito exige apenas uma unidade para se manifestar | Teste de regressão no nível de unidade | Subir ao menor nível de integração que reproduz |
| Defeito só ocorre na integração entre partes ou em dados reais | Teste de integração ou contrato ([Testes de integração](./09-testes-de-integracao.md), [Testes de contrato](./10-testes-de-contrato.md)) | Manter em unidade |
| Comportamento legado errado sem especificação clara | Fixar com teste de caracterização antes de mexer ([Testes de aprovação, snapshot e caracterização](./12-testes-de-aprovacao-snapshot-e-caracterizacao.md)) | Escrever teste do comportamento esperado |
| Severidade alta e sem contorno | Corrigir agora, com teste e revisão | Avaliar frequência e contorno |
| Severidade baixa, contorno simples e correção arriscada | Aceitar com registro e prazo de revisão | Agendar com prioridade proporcional |
| Escape: teste comum teria pego e não existia | Lacuna de teste: adicionar teste no nível mais barato | Verificar se existia teste fora do bloqueio |
| Escape: teste existia mas não bloqueava a entrega | Lacuna de processo: colocar no caminho de bloqueio ou consertar | Lacuna de ferramenta |
| Escape: nada que a equipe escreva hoje pegaria | Lacuna de ferramenta: novo tipo de teste, ambiente, monitoramento ou verificação em tempo de execução | Reclassificar |
| O mesmo defeito reaparece | Refazer a análise de causa; revisar se a correção foi de sintoma | Registrar normalmente |
| Há pressão para liberar com teste de regressão falhando | Abrir defeito com dono e decisão registrada, marcar falha esperada, liberar só se severidade permitir | Corrigir antes de liberar |

> Nota (posição minoritária): parte da prática ágil dispensa classificação formal de severidade e prioridade e trabalha com "corrigir ao achar" ou fila única ordenada pelo dono do produto. Funciona quando o estoque é pequeno e a equipe pequena; adote a classificação escrita quando houver várias equipes, volume de relatos externos ou obrigações contratuais. Outra divergência: alguns defendem sempre escrever o teste de regressão em nível alto (ponta a ponta), por reproduzir o relato fielmente; a posição dominante é descer ao nível mais baixo que reproduz a causa e manter, quando necessário, um único teste alto para o fluxo.

## Checklist

**Ao planejar**

- [ ] Existe modelo de relato com campos obrigatórios (passos, entrada, observado, esperado, versão, ambiente, frequência).
- [ ] Escalas de severidade e prioridade têm critérios escritos e exemplos.
- [ ] Há dono e prazo de resposta por prioridade.
- [ ] A política de defeitos conhecidos define quem decide, o que é registrado e quando revisar.
- [ ] O histórico de versões pode ser executado em qualquer ponto de forma automática (build reprodutível, teste executável por versão).
- [ ] Existe mecanismo para marcar teste como falha esperada vinculada a registro, com falha ruidosa se passar.
- [ ] Defeitos são classificados por componente, causa, origem e nível em que deveriam ter sido pegos.

**Ao revisar**

- [ ] O relato permite reproduzir sem perguntas adicionais.
- [ ] A falha foi reproduzida e reduzida a caso mínimo antes da investigação longa.
- [ ] Há teste novo que falhou antes da correção, pelo motivo do relato, e passa depois.
- [ ] O teste está no menor nível que reproduz a causa e verifica comportamento, não implementação.
- [ ] O teste volta a falhar ao reverter a correção.
- [ ] A correção atua na causa; não há remendo de sintoma (valor padrão, captura genérica, repetição).
- [ ] Foram procurados outros pontos com o mesmo erro.
- [ ] Para escapes: camada mais cedo identificada, categoria registrada, ativo de prevenção definido e conferido contra a mudança que introduziu o defeito.
- [ ] Defeitos aceitos têm decisão, dono, contorno e condição de revisão.
- [ ] Nenhum teste de regressão foi desligado ou relaxado sem registro.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Relatos do tipo "não funciona" ou "tela quebrada" sem passos | Modelo obrigatório; devolver o que falta antes de triar |
| Corrigido sem teste novo na mesma mudança | Exigir teste vermelho→verde como critério de aceitação da correção |
| Teste de regressão que passa antes da correção | Corrigir o teste: ele não reproduz o defeito |
| Correção que trata o valor ruim no ponto de uso | Rastrear de onde o valor ruim nasce e corrigir ali |
| Captura genérica de erro "para evitar a falha" | Remover; tratar o caso específico ou propagar o erro |
| Defeito fechado como "não reproduzível" na primeira tentativa | Registrar tentativas, variar condições, aumentar taxa, reabrir se reincidir |
| Defeito reincidente sem análise nova | Refazer a causa; verificar se a correção anterior foi de sintoma |
| Fila com centenas de defeitos antigos sem decisão | Triagem em lote com decisão explícita (corrigir, agendar, aceitar com validade, fechar) |
| Severidade e prioridade na mesma coluna | Separar os eixos |
| Metas de "menos defeitos abertos" por pessoa | Medir tendência de escape e tempo de correção, nunca meta individual de contagem |
| Teste de regressão marcado como ignorado para destravar entrega | Abrir defeito com dono, usar falha esperada vinculada, prazo de revisão |
| Análise de escape que termina em "cuidado na próxima vez" | Exigir ativo de prevenção concreto e verificável |
| Análise de escape culpando uma pessoa | Reescrever descrevendo a camada do sistema |
| Bissecção com teste que só existe na versão nova | Aplicar o teste a cada versão candidata |
| Reduzir caso com critério de falha frouxo | Fixar a assinatura exata da falha investigada |
| Teste de regressão apenas em nível ponta a ponta, lento e instável | Descer ao nível mais baixo que reproduz a causa |

## Exemplo agnóstico

Relato → caso mínimo → localização → teste vermelho → correção → análise de escape.

```
# 1. Relato acionável (campos mínimos)
id:           D-1042
resumo:       total do pedido incorreto com desconto e item de quantidade zero
passos:       1) criar pedido com itens [A: 2 x 1.80, B: 0 x 9.90, C: 5 x 0.70, D: 1 x 3.90];
              2) aplicar cupom "10%"; 3) calcular total
observado:    total = -2.60   (erro literal: nenhum; valor negativo)
esperado:     total >= 0
ambiente:     versão 2.14.0, banco relacional, fuso horário UTC
frequência:   100% com esse pedido
hipótese:     (rotulada) arredondamento do cupom

# 2. Redução automática do caso
funcao falha(itens):  return calcular_total(itens, cupom="10%") < 0
itens = [A: 2 x 1.80, B: 0 x 9.90, C: 5 x 0.70, D: 1 x 3.90]   # o pedido do relato, falha
                                             # linhas: 0.20, -3.40, 0.10, 0.50 -> total -2.60
reduzir(itens, falha)  # remove elementos; mantém remoção se falha continua
resultado minimo: [B: 0 x 9.90] -> -3.40      # nenhum elemento restante pode ser removido (lista vazia dá 0)

# 3. Localização no histórico
bom = versao "2.10.0" ; ruim = "2.14.0"      # n candidatas ~ 120 -> ~7 execuções
para cada versao candidata no ponto médio:
    aplicar teste de reprodução (fora da versão)  # regra 15
    se não compila ou sobe -> marcar intestável
    se falha -> ruim = ponto; senão bom = ponto
primeira versão ruim: mudança "desconto mínimo de 3.40 por linha com cupom"
    desconto = max(10% da linha, 3.40)        # linha de valor 0 recebe 3.40 de desconto -> -3.40

# 4. Teste que falha antes da correção (nível de unidade)
teste "total_com_cupom_nao_e_negativo_para_item_de_quantidade_zero":
    itens = [B: 0 x 9.90]
    total = calcular_total(itens, cupom="10%")
    afirmar total == 0                         # hoje: -3.40 -> VERMELHO pelo motivo certo
    # generalização (regra 23): q=0 com e sem cupom, linha entre 0 e 3.40, q=1, quantidades negativas rejeitadas

# 5. Correção na causa (não no ponto de uso)
em calcular_desconto: desconto = min(max(10% da linha, 3.40), valor da linha)
                                             # caso mínimo -> 0; pedido do relato -> 0.80
# NÃO FAZER: em exibir_total: se total < 0 então total = 0   (sintoma)
rodar teste -> VERDE; rodar suíte; reverter a correção -> teste volta a VERMELHO

# 6. Análise de escape (sem culpado, sistema como sujeito)
camada mais cedo que deveria pegar: testes de unidade do cálculo de desconto
decisão: um teste comum, no nível de unidade, poderia ter pego; não existia -> LACUNA DE TESTE
ativo de prevenção: teste de propriedade "0 <= total <= subtotal para quaisquer itens e cupom"
conferência: ativo falha na mudança que introduziu o defeito: sim
agrupamento: componente=preço; origem=codificação; nível devido=unidade
```

## Referências

**Livros**

- Andreas Zeller, *Why Programs Fail: A Guide to Systematic Debugging*, visão geral e conteúdo (rastrear, reproduzir, automatizar, localizar origens, isolar, corrigir) — https://www.whyprogramsfail.com/ — embasa: abordagem sistemática de depuração, automação de reprodução e redução; página oficial aberta, texto do livro não aberto (citado por conhecimento consolidado, capítulos sobre reprodução, simplificação e isolamento de causa), confirmado pela página do método e pelo guia de relato abaixo.
- David Agans, *Debugging: The 9 Indispensable Rules*, resenha técnica detalhada — https://dwheeler.com/essays/debugging-agans.html — embasa: regras "Make it fail", "Quit thinking and look", "Divide and conquer", "Change one thing at a time", "Keep an audit trail", "Check the plug", "Get a fresh view", "If you didn't fix it, it ain't fixed". Texto do livro não aberto; regras confirmadas por resenha.
- Cem Kaner, James Bach, Bret Pettichord, *Lessons Learned in Software Testing*, cap. 4 "Bug Advocacy" (não aberto: citado por conhecimento consolidado; as páginas da editora retornaram acesso negado, e uma resenha aberta, http://accu.org/bookreviews/2003/hills_1731/, apenas confirma o título do capítulo) — embasa: relato como persuasão e defesa do conserto; regra sobre argumentos de adiamento confirmada pelas outras fontes.
- Steve McConnell, *Code Complete*, capítulo de depuração (não aberto: citado por conhecimento consolidado) — embasa: depuração como método científico (reproduzir, estabilizar, hipótese, testar), corrigir a causa e procurar defeitos similares; confirmado pelas regras de Agans acima.

**Artigos/papers**

- Andreas Zeller, Ralf Hildebrandt, *Simplifying and Isolating Failure-Inducing Input*, IEEE TSE, 2002 — https://www.st.cs.uni-saarland.de/papers/tse2002/ — embasa: simplificação automática do caso que falha até um caso mínimo, resultados (95 ações reduzidas a 3; 896 linhas de entrada reduzidas a uma; 139 execuções) e a recomendação de integrar a simplificação automática ao teste automatizado. Página do artigo aberta; o PDF completo não foi aberto, por isso a definição formal de minimalidade local vem do conhecimento consolidado.

**Blogs**

- Simon Tatham, *How to Report Bugs Effectively* — https://www.chiark.greenend.org.uk/~sgtatham/bugs.html — embasa: estrutura do relato (passos, observado versus esperado, mensagem literal, ambiente, fato versus especulação), erros comuns e tratamento de defeito intermitente.

**Sites/guias de referência**

- Página do método Delta Debugging (Universidade do Sarre) — https://www.st.cs.uni-saarland.de/dd/ — embasa: simplificação e isolamento de diferenças entre execução que passa e que falha; exigência de apenas um teste automatizado; aplicações a entrada, mudanças de código e agendamento de threads.
- Documentação de bissecção de histórico de um sistema de controle de versão — https://git-scm.com/docs/git-bisect — embasa: busca binária sobre versões entre uma boa e uma ruim, teste automático por versão, marcação de versão intestável, custo logarítmico.
- Guia de taxonomia de defeitos escapados (registro comunitário) — https://tessl.io/registry/skills/github/testland/qa/defect-escape-taxonomy — embasa: classificação por camada mais cedo, lacunas de teste, processo e ferramenta, teste de decisão, ativo de prevenção e redação sem culpados. Convenção de prática, não padrão.
