---
assunto: seguranca-por-design
topico: ciclo-de-desenvolvimento-seguro
resumo: "Como a segurança entra no processo de construção: atividades por fase, requisitos e critérios de aceite, revisões, caminho pavimentado, eliminação de classes de falha, campeões, portões, exceções e métricas."
quando_ler: "ao definir como um time ou plataforma incorpora segurança no processo de desenvolvimento, ao escrever requisitos de segurança, ao desenhar portões automatizados ou política de exceções, ou ao medir um programa de segurança de aplicação"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/03-owasp-top-ten-e-catalogos-de-riscos, seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos, seguranca-por-design/15-testes-de-seguranca, seguranca-por-design/17-gestao-de-vulnerabilidades-e-resposta-a-incidentes, seguranca-por-design/20-frameworks-de-conformidade, entrega-continua, sociotecnico]
---
# Ciclo de desenvolvimento seguro

## Conceitos

**Ciclo de desenvolvimento seguro (SDL/SSDLC)** é o conjunto de atividades de segurança embutidas em cada fase do desenvolvimento (requisitos, design, implementação, verificação, entrega, operação), em vez de uma auditoria no fim. A premissa: corrigir um defeito de segurança custa menos quanto mais cedo ele é evitado ou detectado, e a maior parte dos defeitos nasce de decisões de design e de código, não de configuração tardia.

Modelo mental em três camadas, da mais para a menos eficaz:

1. **Eliminar a classe de falha por construção.** A API, o tipo ou a linguagem tornam o erro impossível de expressar (ex.: consulta parametrizada como única forma de montar consulta; linguagem com segurança de memória).
2. **Pavimentar o caminho seguro.** Bibliotecas, frameworks e plataformas internas fazem o certo por padrão, de modo que seguir a regra é o caminho de menor esforço.
3. **Detectar e conter.** Revisão, análise automatizada, testes, portões e monitoramento pegam o que escapou das duas primeiras. É a camada mais cara por defeito e a mais dependente de atenção humana.

Um SDL maduro investe na ordem 1, 2, 3, e usa a 3 também como sensor para decidir o que merece virar 1 ou 2.

**Outros termos**

- **Requisito de segurança**: afirmação verificável sobre o comportamento protegido do sistema (ex.: "toda leitura de recurso verifica autorização do chamador sobre aquele recurso"). Difere de uma intenção vaga ("o sistema deve ser seguro").
- **Critério de aceite de segurança**: condição objetiva, testável, que decide se um requisito foi atendido.
- **Portão (gate)**: ponto do fluxo em que uma política automatizada ou uma aprovação humana permite ou bloqueia o avanço de uma mudança.
- **Campeão de segurança**: membro da equipe de produto, com tempo reservado, que atua como elo entre a equipe e a área de segurança.
- **Modelo de maturidade**: estrutura que descreve práticas em níveis crescentes para avaliar e planejar a evolução do programa. Pode ser *prescritivo* (diz o que fazer) ou *descritivo* (registra o que organizações reais fazem).
- **Aceite de risco**: decisão formal, registrada e com prazo, de conviver com um risco conhecido por não corrigi-lo agora.
- **Quebra de vidro (breakglass)**: mecanismo excepcional que contorna uma política em emergência, com alarme e auditoria.

**Estruturas de referência.** Existem catálogos de práticas de alto nível (grupos como preparar a organização, proteger o software, produzir software bem protegido e responder a vulnerabilidades), modelos abertos de maturidade organizados por funções de negócio (governança, design, implementação, verificação, operações), modelos descritivos baseados em dados de organizações reais e catálogos de requisitos de verificação por nível de rigor. Use-os como vocabulário e lista de verificação de cobertura, não como processo a copiar integralmente. Conformidade formal está em [Frameworks de conformidade](./20-frameworks-de-conformidade.md).

## Regras

### Atividades por fase

1. **DEVE** tratar segurança como atividade de cada fase, com entregável verificável por fase (ver tabela em Decisões). Porque: uma única checagem no fim chega tarde e é a mais cara de corrigir.
2. **DEVE** definir governança mínima antes das atividades: política curta, responsáveis, métricas e treinamento por função. Porque: sem dono e sem medida, as atividades decaem em formalidade.
3. **DEVE** escalar o rigor pelo risco da mudança e do ativo (dados sensíveis, exposição externa, privilégio), não aplicar o máximo a tudo. Porque: processo uniforme e pesado é contornado; processo proporcional é seguido.
4. **DEVERIA** disparar revisão de design e modelagem de ameaças (ver [Modelagem de ameaças](./02-modelagem-de-ameacas.md)) por gatilhos objetivos: nova fronteira de confiança, novo tipo de dado sensível, nova forma de autenticação, nova dependência externa crítica. Porque: gatilho objetivo evita tanto a omissão quanto a revisão universal.

### Requisitos e critérios de aceite

5. **DEVE** escrever requisitos de segurança como afirmações verificáveis, derivadas de risco, de ameaças modeladas e de um catálogo de requisitos de verificação, e referenciá-los por identificador versionado. Porque: identificadores mudam entre versões do catálogo e requisito sem identificador não é rastreável.
6. **DEVE** anexar a cada história ou mudança relevante critérios de aceite de segurança testáveis, incluindo casos negativos (o que deve ser negado ou rejeitado). Porque: sem caso negativo, o teste só confirma o caminho feliz.
7. **DEVERIA** manter um conjunto-base de requisitos herdados por todo serviço (autenticação, autorização, registro de eventos, tratamento de erros, proteção de dados) e adicionar requisitos específicos só onde o risco pedir. Porque: reduz esforço de escrita e padroniza a barra mínima.
8. **DEVERIA** usar nível de rigor do catálogo conforme a criticidade (básico, intermediário, alto) e registrar o nível escolhido por sistema. Porque: torna a decisão explícita e auditável.
9. **EVITAR** requisitos genéricos ("usar criptografia", "validar entradas") sem condição de aceite. Porque: não são verificáveis nem discutíveis em revisão.

### Revisão de design

10. **DEVE** revisar o design de mudanças que cruzam fronteiras de confiança antes da implementação, com foco em: autenticação, autorização, dados em trânsito e em repouso, superfícies de entrada, segredos, falhas e abuso. Porque: falhas de design não se corrigem com remendo de código.
11. **DEVERIA** fazer a revisão com artefato escrito curto (decisões, riscos, mitigações, itens pendentes) arquivado junto do design. Porque: permite auditar depois e evita rediscutir.
12. **DEVERIA** envolver na revisão alguém fora da equipe autora (campeão de outra equipe ou segurança). Porque: o autor tende a validar as próprias premissas.

### Revisão de código com foco em segurança

13. **DEVE** tornar a revisão por pelo menos uma segunda pessoa obrigatória e não contornável para todo código que chega a produção, inclusive configuração e código de infraestrutura. Única exceção: atualização automática de dependência que cumpra a regra 9 de [cadeia de suprimentos](./13-seguranca-da-cadeia-de-suprimentos.md). Porque: um adversário não será dissuadido se puder simplesmente optar por não ser revisado; a revisão funciona como autorização por mais de uma parte.
14. **DEVE** exigir que o revisor compreenda a mudança e suas implicações, ou peça esclarecimento. Aprovação sem compreensão é aprovação nula. Porque: revisão por carimbo gera falsa confiança.
15. **DEVERIA** orientar a revisão por uma lista curta por tipo de mudança: pontos de entrada de dados externos, decisões de autorização, uso de API marcada como insegura, manuseio de segredo, criptografia, serialização, chamada a recurso externo, tratamento de erro e registro de eventos. Porque: sem roteiro, o revisor olha estilo e lógica de negócio e perde o risco.
16. **DEVERIA** automatizar o que é mecânico (análise estática, detecção de segredo, regras de uso de API insegura) e reservar a atenção humana para lógica, autorização e design. Porque: humano é caro e inconsistente em verificação repetitiva.
17. **DEVERIA** exigir revisão adicional por especialista quando a mudança tocar código de alto risco (autenticação, autorização central, criptografia, parsing de entrada não confiável) via dono de código designado. Porque: concentra a competência onde o dano é maior.
18. **EVITAR** que o autor aprove a própria mudança, que a revisão seja feita por quem tem conflito de interesse na entrega, ou que contas de automação aprovem sem política. Porque: anula a separação de funções.

Técnicas de teste (estático, dinâmico, fuzzing, testes de abuso) estão em [Testes de segurança](./15-testes-de-seguranca.md).

### Caminho seguro como caminho fácil

19. **DEVE** concentrar controles transversais (autenticação, autorização, registro de eventos, limitação de taxa, tratamento de erro, acesso a dados) em bibliotecas e frameworks compartilhados, em vez de reimplementá-los em cada serviço. Porque: uma correção central protege todas as aplicações e o desvio fica visível.
20. **DEVE** fazer o padrão do framework ser o seguro: erros sem detalhes internos em produção, parsers que rejeitam construções perigosas, funcionalidades de depuração atrás de uma única chave desligada por padrão. Porque: configuração segura opcional não é aplicada por todos.
21. **DEVERIA** passar a identidade verificada do chamador por um objeto de contexto da requisição, de modo que o código de negócio use a identidade sem reverificar sua credibilidade. Porque: evita lógica de autenticação duplicada e divergente.
22. **DEVERIA** usar interceptadores com estágios antes e depois da lógica de negócio (ex.: rejeitar requisição não autorizada antes do handler, ainda registrando a negação). Porque: a verificação deixa de depender de cada desenvolvedor lembrar de chamá-la.
23. **DEVE** usar bibliotecas criptográficas maduras e mantidas, nunca primitivas ou protocolos próprios, e mantê-las atualizadas. Porque: erros criptográficos são sutis e a revisão interna raramente os pega (ver [Criptografia aplicada](./08-criptografia-aplicada.md)).
24. **DEVERIA** publicar plataformas e modelos de projeto prontos (template de serviço, imagem base endurecida, módulos de infraestrutura aprovados) com os requisitos-base já satisfeitos. Porque: o time que parte do modelo herda a conformidade.
25. **DEVERIA** medir a adoção do caminho pavimentado (percentual de serviços que usam a biblioteca e a versão corrente) e tratar o desvio como achado. Porque: caminho seguro ignorado não protege.

### Eliminar classes de falha por design

26. **DEVE** priorizar, para as classes de falha mais frequentes e graves, uma medida que as torne inexprimíveis: tipos que separam dado não confiável de código confiável (consulta construída só de literais do desenvolvedor, tipos distintos para HTML, URL e recurso confiável), escape contextual automático e API sem modo de concatenação. Porque: elimina a classe inteira em vez de caçar instâncias (ver [Validação como defesa e injeção](./04-validacao-como-defesa-e-injecao.md)).
27. **DEVERIA** preferir linguagens com segurança de memória em código novo e em componentes expostos a entrada não confiável; onde linguagem insegura for inevitável, rodar detectores de erro de memória e de concorrência como verificação contínua. Porque: erros de memória são uma das principais causas de vulnerabilidade em bases de código inseguras, e a garantia forte só vem de abordagem segura por construção.
28. **DEVERIA** usar tipagem forte para primitivos com semântica de segurança (identificadores de usuário e de grupo, durações, valores monetários), com construtores explícitos e sem conversão implícita. Porque: impede troca silenciosa de argumentos e conversões acidentais.
29. **DEVE** tornar a regra verificável pelo compilador, pelo editor ou por regra de análise com mensagem de correção sugerida, não só por revisão tardia. Porque: feedback rápido muda o comportamento; feedback na revisão custa retrabalho.
30. **DEVERIA** introduzir a restrição de forma gradual: isentar o legado, bloquear novo uso inseguro por gancho de commit ou lista de visibilidade, migrar o restante ao longo do tempo. Porque: bloqueio total imediato gera revolta e exceções em massa.
31. **DEVE** consolidar conversões "não verificado para seguro" em uma função por tipo, de uso raro e revisado por especialista. Porque: o ponto único é fácil de achar e auditar; pedidos repetidos de isenção indicam que falta uma biblioteca mais segura.
32. **EVITAR** corrigir instância a instância uma classe recorrente sem registrar a medida estrutural correspondente. Porque: a classe volta no próximo código.

### Campeões de segurança

33. **DEVERIA** instituir campeões nomeados voluntariamente (não designados à força), com tempo reservado acordado com a gestão (ordem de 10 a 20% do papel como ponto de partida) e alinhados à plataforma técnica em que atuam. Porque: sem tempo formal, o papel vira trabalho invisível e não sobrevive à pressão de prazo.
34. **DEVERIA** começar com prova de conceito de um ou dois campeões e só então escalar; a pessoa de segurança sustenta um número pequeno de campeões (ordem de cinco). Porque: valida o valor antes de consumir capacidade escassa.
35. **DEVE** dar aos campeões base de conhecimento, canal de comunicação direto com a segurança, reuniões periódicas e reconhecimento. Porque: engajamento decai sem retorno visível.
36. **DEVERIA** definir o papel por atividades concretas: promover práticas, participar de modelagem de ameaças, fazer revisão de código com foco em segurança, apoiar uso de ferramentas, triar achados. Porque: papel difuso não é medido nem apoiado.
37. **EVITAR** transferir ao campeão a responsabilidade pela segurança da equipe. Porque: a responsabilidade permanece com a liderança do produto; o campeão amplifica, não substitui.

### Portões e políticas automatizadas

38. **DEVE** expressar portões como política executável sobre evidências (revisão realizada, build oficial, testes aprovados, varredura recente sem achado acima do limite, artefato com origem comprovada), não como lista manual. Porque: política manual não escala nem deixa registro confiável.
39. **DEVE** verificar o que está sendo implantado (proveniência do artefato), não apenas quem iniciou a implantação, e rejeitar implantação fora da cadeia de entrega oficial. Porque: identidade do operador não prova integridade do artefato (ver [Segurança da cadeia de suprimentos](./13-seguranca-da-cadeia-de-suprimentos.md)).
40. **DEVE** tratar configuração como código: versionada, revisada e testada antes de implantar. Porque: configuração insegura chega a produção pelo mesmo caminho que o código.
41. **DEVERIA** aplicar uma única política por ambiente de implantação. Porque: múltiplas políticas concorrentes geram ambiguidade sobre o que foi exigido.
42. **DEVERIA** começar portões em modo informativo, medir falsos positivos, e só então torná-los bloqueantes, com limite por severidade e por risco do serviço. Porque: portão ruidoso vira exceção permanente.
43. **DEVE** garantir que portões não sejam contornáveis por quem os dispara sem outro controle verificando o desvio. Porque: contorno silencioso anula todo o resto. Desenho da esteira em si: [entrega-continua](../entrega-continua/).

### Exceções e aceite de risco

44. **DEVE** exigir, para qualquer exceção a uma regra ou portão: descrição do risco, justificativa, controles compensatórios, dono nomeado, aprovador com autoridade proporcional à severidade, e **prazo de expiração**. Porque: exceção sem prazo vira política paralela.
45. **DEVE** registrar exceções em repositório consultável e revisá-las no vencimento; vencida sem renovação explícita, o portão volta a bloquear. Porque: a expiração automática impede que o aceite seja permanente por esquecimento.
46. **DEVE** separar quem solicita de quem aprova. Quem tem conflito de interesse na entrega não aprova o próprio risco. Porque: aceite de risco por quem se beneficia é viés.
47. **DEVERIA** limitar a autoridade de aceite por severidade (risco alto exige nível executivo) e exigir que o risco aceito seja visível a quem pode ser afetado. Porque: quem aceita deve ser quem responde pelo impacto.
48. **DEVE** oferecer mecanismo de quebra de vidro para emergências com alarme imediato, auditoria rápida e revisão posterior; ele deve ser raro para que o uso malicioso se destaque. Porque: sem saída de emergência, as pessoas contornam por canais sem registro; com registro, o desvio é rastreável.
49. **DEVERIA** tratar volume e repetição de exceções como sinal: muitas isenções para a mesma regra indicam regra mal calibrada ou caminho seguro ausente. Porque: o dado de exceção é insumo para melhorar a plataforma.

### Maturidade e métricas

50. **DEVERIA** avaliar o programa contra um modelo de maturidade para identificar lacunas e priorizar investimento, tratando o resultado como diagnóstico, não como meta de pontuação. Porque: perseguir nível por si leva a atividades de fachada.
51. **DEVE** definir métricas antes de metas e agrupá-las em três categorias: **esforço** (horas de treinamento, tempo de revisão, aplicações varridas), **resultado** (vulnerabilidades abertas por severidade, incidentes originados em falha de aplicação, tempo de correção) e **contexto** (número de aplicações, tamanho do código). Porque: sem contexto, totais crescentes são mal interpretados (podem vir de mais aplicações integradas).
52. **DEVERIA** preferir razões a totais (achados críticos por aplicação, percentual de serviços no caminho pavimentado, percentual de mudanças revisadas) e métricas baratas de coletar, consistentes e com unidade. Porque: métrica cara ou inconsistente deixa de ser coletada.
53. **DEVERIA** promover métricas a indicadores com meta, fonte de dados, interpretação de valor alto e baixo e limiar que exige ação imediata, e compartilhá-los com liderança e equipes. Porque: indicador sem dono e sem limiar não gera decisão.
54. **DEVERIA** rever os indicadores ao menos anualmente e usar os resultados para mudar a estratégia (deslocar esforço para fases mais cedo, automatizar onde esforço e resultado destoam). Porque: o objetivo da medição é ajustar o programa.
55. **EVITAR** métricas de vaidade ou que punam o relato (contagem de achados por equipe usada como ranking de culpa). Porque: incentiva esconder problemas.

## Decisões

**Atividades por fase**

| Fase | Atividade mínima | Evidência verificável |
|---|---|---|
| Requisitos | Selecionar requisitos-base e nível de rigor; classificar dados e exposição | Lista de requisitos com identificadores; classificação registrada |
| Design | Revisão de design e modelagem de ameaças quando houver gatilho | Registro de decisões, riscos e mitigações |
| Implementação | Uso do caminho pavimentado; análise automatizada local; revisão por segunda pessoa | Aprovação de revisão; relatório da análise |
| Verificação | Testes de aceite de segurança com casos negativos; testes automatizados e, por risco, testes profundos | Resultados anexados à mudança |
| Entrega | Política de portão sobre proveniência, revisão e varredura; configuração como código | Decisão da política registrada |
| Operação | Monitoramento, gestão de vulnerabilidades, resposta a incidentes, retroalimentação | Indicadores; análise pós-incidente |

**Escolhas recorrentes**

| Se | Faça | Senão |
|---|---|---|
| A falha é de uma classe recorrente e grave | Elimine a classe por tipo/API/linguagem (nível 1) | Pavimente o caminho (nível 2) e detecte (nível 3) |
| Controle é necessário em muitos serviços | Biblioteca ou plataforma compartilhada com padrão seguro | Padrão documentado com verificação automática de desvio |
| Mudança toca fronteira de confiança nova | Revisão de design com modelagem de ameaças | Revisão de código padrão e requisitos-base |
| Mudança em código de alto risco | Revisão obrigatória por dono especializado | Revisão por segunda pessoa da própria equipe |
| Controle novo tem muitos falsos positivos | Modo informativo, calibrar, depois bloquear | Bloqueie desde o início se a regra é de baixo ruído e alto impacto |
| Legado não atende nova restrição | Isente com prazo e migre gradualmente | Bloqueie novo uso e deixe o legado como dívida registrada |
| Vulnerabilidade não pode ser corrigida agora | Exceção com controles compensatórios, dono e expiração | Corrija antes de liberar |
| Emergência exige contornar o portão | Quebra de vidro com alarme e auditoria posterior | Nunca contorne por canal sem registro |
| Programa começa do zero | Diagnóstico por modelo de maturidade, poucas práticas, prova de conceito | Evolua o que já existe sem recomeçar |
| Precisa comparar-se com o mercado | Modelo descritivo baseado em dados de outras organizações | Modelo prescritivo para guiar o roteiro interno |
| Equipe pequena, sem pessoal de segurança | Plataforma e portões automáticos; campeão por equipe com apoio externo | Time de segurança central consulta por demanda |

> Nota (posição minoritária): parte da literatura de ciclos de desenvolvimento seguro enfatiza treinamento e conscientização como atividade central. A posição dominante em engenharia em escala, adotada aqui, dá prioridade a eliminar classes de falha e pavimentar o caminho, e trata treinamento como complemento por função, não como controle principal. Outra divergência: modelos prescritivos e descritivos competem como guia de roteiro; use o prescritivo para planejar e o descritivo para calibrar frente a pares.

> Nota (posição minoritária): alguns defendem portões sempre bloqueantes desde o primeiro dia. A prática dominante é introduzir em modo informativo para evitar a erosão por exceções; bloqueio imediato só se justifica para regras de baixo ruído e alto impacto.

## Checklist

**Ao planejar**

- [ ] Existem dono, política curta, métricas e plano de treinamento por função para o programa.
- [ ] Há requisitos-base herdados por todo serviço, com identificadores versionados e nível de rigor registrado.
- [ ] Cada requisito relevante tem critério de aceite testável, incluindo caso negativo.
- [ ] Gatilhos objetivos para revisão de design e modelagem de ameaças estão definidos.
- [ ] As classes de falha mais frequentes têm medida estrutural prevista (tipo, API, linguagem, framework).
- [ ] Biblioteca e plataforma compartilhadas cobrem autenticação, autorização, registro de eventos, erros e acesso a dados.
- [ ] Política de portões descrita como regras executáveis sobre evidências; modo informativo antes do bloqueio.
- [ ] Processo de exceção define dono, aprovador distinto do solicitante, controles compensatórios e expiração.
- [ ] Quebra de vidro definida com alarme e revisão posterior.
- [ ] Campeões nomeados com tempo reservado e canal com a segurança (se o porte justificar).
- [ ] Métricas de esforço, resultado e contexto definidas antes das metas.

**Ao revisar**

- [ ] Revisão por segunda pessoa é obrigatória e não contornável, inclusive para configuração e infraestrutura como código.
- [ ] Revisor demonstra compreensão da mudança; não há aprovação em massa sem leitura.
- [ ] Pontos de entrada, decisões de autorização, uso de API insegura, segredos, criptografia e serialização foram examinados.
- [ ] Nenhum controle foi reimplementado onde existe biblioteca compartilhada.
- [ ] Nenhuma nova conversão "não verificado para seguro" foi criada fora do ponto único.
- [ ] Critérios de aceite de segurança têm testes automatizados que falham sem o controle.
- [ ] Exceções vigentes estão dentro do prazo, com dono e aprovador; as vencidas voltaram a bloquear.
- [ ] Portões produzem decisão registrada e rejeitam artefato sem proveniência.
- [ ] Indicadores revistos no ciclo, com ação sobre os que ultrapassaram o limiar.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Segurança só aparece como auditoria ou teste de invasão antes do lançamento | Distribuir atividades por fase; mover verificações para a mudança |
| Requisito "usar criptografia" ou "validar entradas" sem critério | Reescrever como afirmação verificável com caso negativo |
| Revisão de código aprovada em segundos, sem comentários, em mudança grande | Exigir compreensão; reduzir tamanho da mudança; roteiro de segurança |
| Autor aprova a própria mudança ou conta de automação aprova sem política | Separação de funções; aprovação por segunda parte |
| Cada serviço implementa sua própria autenticação ou autorização | Biblioteca compartilhada com interceptadores; remover cópias |
| Mesma vulnerabilidade reaparece em vários serviços | Eliminar a classe por tipo ou API; regra automatizada |
| Muitas isenções para a mesma regra | Tratar como falta de caminho seguro; criar biblioteca ou ajustar a regra |
| Exceções sem prazo ou sem dono acumuladas | Expiração automática, dono nomeado, revisão periódica |
| Quebra de vidro usada rotineiramente | Investigar a causa, corrigir o fluxo normal, auditar cada uso |
| Portão bloqueante com muito ruído, todos pedem exceção | Voltar a modo informativo, calibrar, reintroduzir |
| Campeão designado sem tempo reservado | Tempo formal com a gestão; voluntariado; apoio da segurança |
| Responsabilidade de segurança "do time de segurança" | Dono do produto responde; segurança provê plataforma e consultoria |
| Métricas só de contagem de achados usadas como ranking | Razões, contexto, e uso para decisão, não para punição |
| Perseguir nível de maturidade como meta | Usar como diagnóstico; medir resultado, não artefato |
| Configuração de produção alterada fora de versionamento | Configuração como código e implantação só a partir do repositório revisado |

## Exemplo agnóstico

Política de portão de implantação (pseudocódigo) e registro de exceção.

```
// Política única para o ambiente "producao"
politica producao:
  exigir proveniencia.autentica(artefato)
  exigir proveniencia.referencia(artefato)            // a prova se aplica a ESTE artefato
  exigir proveniencia.origem == "esteira-oficial"
  exigir proveniencia.fonte.revisada_por >= 1 pessoa distinta do autor
                OU atualizacao_automatica_conforme_politica(proveniencia.fonte)   // regra 13
  exigir proveniencia.testes.aprovados == verdadeiro
  exigir proveniencia.varredura.idade_dias <= 7
  exigir para todo achado da varredura com severidade >= alta ou em exploracao conhecida:
                excecao_vigente(servico, achado)
  exigir configuracao.origem == "repositorio-revisado"
  negar artefato com binarios_de_teste

funcao decidir(implantacao):
  tentar: resultado = avaliar(politica[implantacao.ambiente], implantacao)
  em erro: resultado = negado("avaliacao falhou")
  se resultado.negado e implantacao.quebra_de_vidro:
      resultado = quebra_de_vidro(implantacao, resultado)
  gravou = tentar registrar_auditoria(resultado, implantacao, horario)   // confirmado antes de responder
  se nao gravou: retornar negado("decisao nao registrada")
  retornar resultado

funcao quebra_de_vidro(implantacao, negativa):         // qualquer erro aqui devolve a negativa original
  se nao autorizado(autenticado(implantacao.responsavel), "quebra_de_vidro"): retornar negativa
  se vazia(implantacao.justificativa): retornar negativa
  se nao (proveniencia.autentica(implantacao.artefato) e proveniencia.referencia(implantacao.artefato)):
      retornar negativa                                // emergência não dispensa saber o que está sendo implantado
  alarme_imediato(seguranca, implantacao)              // por fila durável; revisão posterior obrigatória
  retornar permitido_por_quebra_de_vidro(implantacao.justificativa, negativa.motivos)

// Registro de exceção
excecao:
  id, regra_ou_achado, servico
  risco: descricao, severidade
  justificativa, controles_compensatorios[]
  solicitante, aprovador            // aprovador != solicitante, autoridade >= severidade
  criada_em, expira_em              // obrigatório; sem renovação, vira inválida
  situacao: vigente | expirada | encerrada

funcao excecao_vigente(servico, achado):
  e = buscar(servico, achado)
  retornar e existe e e.situacao == vigente e agora < e.expira_em

// Tipo seguro que elimina a classe de injeção
tipo ConsultaConfiavel:
  construtor privado(literal)           // só aceita literal escrito pelo desenvolvedor
  funcao de(literal_do_codigo) -> ConsultaConfiavel
  // não existe construtor a partir de texto dinâmico

executar(consulta: ConsultaConfiavel, parametros: Mapa)
  // dado externo só entra por parametros, nunca por concatenação
```

## Referências

**Livros**

- Heather Adkins, Betsy Beyer, Paul Blankinship, Piotr Lewandowski, Ana Oprea, Adam Stubblefield, *Building Secure and Reliable Systems*, cap. 12 (Writing Code) — https://google.github.io/building-secure-and-reliable-systems/raw/ch12.html — embasa: frameworks com segurança por padrão, interceptadores, tipos seguros, API insegura com isenção rara, adoção gradual, linguagens com segurança de memória
- Idem, cap. 14 (Deploying Code) — https://google.github.io/building-secure-and-reliable-systems/raw/ch14.html — embasa: revisão obrigatória como autorização por múltiplas partes, verificação de artefatos, configuração como código, política única por ambiente, quebra de vidro
- Idem, sumário do livro — https://google.github.io/building-secure-and-reliable-systems/raw/toc.html — embasa: estrutura do livro (design, implementação, cultura)

**Artigos/papers**

- Google, *Secure by Design: Google's Perspective on Memory Safety* (2024), página de resumo — https://research.google/pubs/secure-by-design-googles-perspective-on-memory-safety/ — embasa: garantia forte de segurança de memória só por abordagem segura por construção; transição gradual para linguagens seguras; melhoria pragmática do código existente

**Sites/guias de referência**

- NIST, *SP 800-218: Secure Software Development Framework*, página da publicação — https://csrc.nist.gov/pubs/sp/800/218/final — embasa: conjunto de práticas de alto nível integráveis a qualquer ciclo; vocabulário comum entre produtor e consumidor (a página aberta trouxe apenas o resumo; o detalhe por grupo de práticas está no PDF)
- OWASP SAMM, *Model* — https://owaspsamm.org/model/ — embasa: funções de negócio e práticas (governança, design, implementação, verificação, operações)
- OWASP SAMM, *Strategy & Metrics* — https://owaspsamm.org/model/governance/strategy-and-metrics/ — embasa: objetivos por nível de maturidade de estratégia e medição
- OWASP SAMM, *Strategy & Metrics, fluxo B (Measure and Improve)* — https://owaspsamm.org/model/governance/strategy-and-metrics/stream-b/ — embasa: categorias de métrica (esforço, resultado, contexto), traços de boa métrica, indicadores com meta e revisão anual
- OWASP, *Security Culture: Security Champions* — https://owasp.github.io/www-project-security-culture/v10/4-Security_Champions — embasa: criação de programa de campeões (nomeação, tempo reservado, prova de conceito, métricas)
- OWASP ASVS — https://asvs.owasp.org/ — embasa: catálogo de requisitos de verificação, usos como métrica, guia e aquisição; identificador versionado de requisito
- BSIMM (Black Duck) — https://www.blackduck.com/services/security-program/bsimm-maturity-model.html — embasa: modelo descritivo baseado em observações de organizações reais, comparação com pares
- Microsoft, *Security Development Lifecycle: practices* — https://www.microsoft.com/en-us/securityengineering/sdl/practices — embasa: lista das dez práticas do ciclo (governança, frameworks seguros, revisão de design, criptografia, cadeia de suprimentos, ambiente de engenharia, testes, plataforma operacional, monitoramento, treinamento)
