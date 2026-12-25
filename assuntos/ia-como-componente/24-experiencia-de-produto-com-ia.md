---
assunto: ia-como-componente
topico: experiencia-de-produto-com-ia
resumo: "Decisões de interface e de produto que tornam utilizável um componente falível: comunicar limites, expor confiança e fontes, facilitar correção e desfazer, escolher entre sugerir e agir, tratar espera e recusa, calibrar a confiança e coletar feedback dentro do fluxo."
quando_ler: "ao desenhar a interface ou o fluxo de qualquer funcionalidade cuja saída vem de um modelo e pode estar errada, antes de decidir se o sistema sugere ou age"
relacionados: [ia-como-componente/02-nao-determinismo-e-modos-de-falha-de-modelos, ia-como-componente/04-saidas-estruturadas-e-validacao-de-respostas, ia-como-componente/10-avaliacao-online-e-feedback-em-producao, ia-como-componente/12-geracao-aumentada-por-recuperacao, ia-como-componente/17-supervisao-humana-e-controle-de-autonomia, ia-como-componente/19-guardrails-de-entrada-e-saida, ia-como-componente/22-latencia-e-vazao-de-inferencia, ia-como-componente/30-ia-responsavel, ia-como-componente/31-antipadroes-e-criterios-de-decisao-em-ia, produto-ux-e-processo, arquitetura-de-clientes]
---
# Experiência de produto com IA e projeto sob incerteza

## Conceitos

**Premissa.** Um componente baseado em modelo erra de forma irredutível (ver [Não determinismo e modos de falha](./02-nao-determinismo-e-modos-de-falha-de-modelos.md)). Mesmo bem avaliado, ele mantém uma taxa de saídas plausíveis e erradas. A experiência de produto é a camada que decide quanto custa esse erro para o usuário. O objetivo do projeto não é esconder o erro nem eliminá-lo, e sim fazer com que o custo esperado de errar (custo de detectar, corrigir, desfazer) seja menor que o ganho de acertar.

**Modelo mental central: utilidade esperada da intervenção.** Toda interação com saída incerta é uma decisão entre três ações: agir sozinho, perguntar, ou não fazer nada. A formulação clássica de interfaces de iniciativa mista compara quatro resultados: agir quando o usuário queria (ganho), agir quando não queria (custo da ação indevida), não agir quando queria (custo da omissão) e não agir quando não queria (neutro). Existe uma probabilidade limiar acima da qual agir vale mais que não agir. Com a opção de diálogo surgem dois limiares: abaixo do primeiro, nada; entre os dois, perguntar; acima do segundo, agir. Os limiares se deslocam com o contexto: quanto maior o custo de uma ação indevida (irreversível, visível, cara de desfazer), mais alto o limiar para agir. Quanto mais ocupado o usuário, mais cara a interrupção.

**Confiança calibrada.** O alvo não é "máxima confiança", é confiança proporcional à confiabilidade real. Confiança acima da confiabilidade produz uso indevido (aceitar saída errada sem verificar). Confiança abaixo produz desuso (rejeitar um componente útil). Os dois erros são falhas de produto. Três fatores sustentam a confiança: capacidade (entrega valor), confiabilidade (cumpre de forma consistente o padrão prometido) e benevolência (age no interesse do usuário). A calibração se constrói ao longo da vida da relação: antes do primeiro uso, no começo, na maturidade e depois de erros.

**Modelo mental do usuário.** Usuários chegam com um modelo mental formado por soluções anteriores do problema. Funcionalidades com IA que se adaptam, usam sinais inesperados ou falam em primeira pessoa violam esse modelo. Apresentação humanizada (primeira pessoa, tom coloquial) sugere compreensão quase perfeita da linguagem e infla a expectativa.

**Padrões de interface (vocabulário).**

| Padrão | Função |
|---|---|
| Limitação | Declara o que a funcionalidade não faz ou faz mal, antes e durante o uso |
| Atribuição | Mostra a base ou a fonte do resultado, sem explicar o modelo inteiro |
| Confiança | Traduz a certeza do modelo em algo acionável |
| Múltiplas opções | Apresenta alternativas quando a incerteza é alta |
| Correção | Permite ao usuário consertar a saída (guiada ou livre) |
| Desfazer e refazer | Reverte ou repete uma ação do componente |
| Feedback explícito | Pedido específico ao usuário (avaliação, motivo) |
| Feedback implícito | Sinal inferido do comportamento (aceitou, editou, ignorou, regenerou) |
| Recusa e escopo reduzido | Falha controlada com próximo passo |
| Progresso e fluxo | Torna a espera da geração tolerável |

**Sugerir versus agir.** Sugerir deixa a decisão com o usuário e mantém o custo do erro no custo de leitura. Agir entrega o ganho máximo, mas o erro vira dano. Funcionalidades proativas (o usuário não pediu) têm tolerância muito menor a erro que as reativas, porque o usuário não investiu na solicitação e se sente com menos controle. Aprovação formal de ações de agentes é assunto de [Supervisão humana e controle de autonomia](./17-supervisao-humana-e-controle-de-autonomia.md).

**Automatizar versus aumentar.** Automatiza-se o que o usuário não sabe fazer ou acha tedioso, repetitivo, desagradável ou perigoso, e em que quem faz a tarefa hoje concorda sobre o resultado correto. Aumenta-se (o sistema propõe, o usuário decide) quando o usuário gosta da tarefa, é pessoalmente responsável, o risco é alto ou as preferências são difíceis de expressar.

**Fora de escopo.** Descoberta de produto e pesquisa com usuários: [produto-ux-e-processo](../produto-ux-e-processo/). Componentização, estado e acessibilidade no cliente: [arquitetura-de-clientes](../arquitetura-de-clientes/). Aprovação de ações de agentes: [17](./17-supervisao-humana-e-controle-de-autonomia.md). Análise dos sinais coletados: [10](./10-avaliacao-online-e-feedback-em-producao.md). Aqui trata-se apenas de como a interface e o fluxo produzem e consomem esses sinais.

## Regras

1. **DEVE** decidir, por funcionalidade, a quadra papel x risco antes de desenhar: complementar ou crítica, dados sensíveis ou não, proativa ou reativa, visível ou invisível. Porque: cada eixo muda a tolerância a erro e portanto o padrão de interface exigido.
2. **DEVE** tratar a primeira pergunta como "este problema precisa de modelo?". Quando previsibilidade, explicação completa ou custo de erro dominam, uma regra determinística vence. Porque: regra é mais fácil de construir, explicar, depurar e manter.
3. **DEVE** identificar ao usuário onde há IA e nunca fazer saída de modelo passar por autoria humana. Porque: expectativa correta e escolha informada; há também exigência regulatória em várias jurisdições.
4. **DEVE** declarar capacidades e limitações antes e durante o primeiro uso, em linguagem de benefício (o que faz), não de tecnologia. Porque: o usuário assume que a funcionalidade faz tudo que ele imagina até ser mostrado o contrário.
5. **DEVE** tornar toda saída de modelo editável, descartável e reversível no próprio ponto em que aparece. Porque: é isso que converte um erro caro em um erro barato.
6. **DEVE** exigir confirmação explícita antes de ações irreversíveis, destrutivas ou com efeito externo, e nunca automatizá-las por padrão. Porque: o limiar de utilidade esperada para agir sobe com o custo da ação indevida.
7. **DEVE** oferecer um caminho sem IA (manual ou regra) para concluir a tarefa quando o componente falhar, estiver indisponível ou o usuário optar por não usá-lo. Porque: falha precoce do modelo não pode bloquear o objetivo do usuário.
8. **DEVE** prever, para cada tipo de falha, o que o usuário vê e o próximo passo: saída errada, recusa, vazio por falta de dados, indisponibilidade, resposta parcial. Porque: falha sem próximo passo vira abandono.
9. **DEVE** validar que o valor de confiança do modelo está de fato correlacionado com a qualidade antes de exibi-lo ou de usá-lo para ramificar a interface. Porque: confiança mal calibrada, exibida, ensina o usuário a confiar no que não deve.
10. **DEVE** exibir fontes ou atribuições verificáveis quando o conteúdo é factual, e só se a atribuição for gerada de forma confiável (ver [RAG](./12-geracao-aumentada-por-recuperacao.md)). Porque: uma atribuição errada amplifica o erro original.
11. **DEVE** tornar o feedback voluntário, mínimo e descartável, e aplicar imediatamente o que o usuário informou. Porque: feedback ignorado ensina o usuário a não fornecê-lo.
12. **DEVE** descrever cada opção de feedback pela consequência ("mostrar menos X"), não por rótulo vago ("não gostei"). Porque: o usuário precisa saber o que está influenciando, e o modelo mental dele pode diferir do que o sistema aprende.
13. **DEVE** divulgar na interface e nos termos o que é registrado como sinal implícito, e permitir recusar o registro, editar ou apagar o feedback e redefinir a personalização. Porque: sinais coletados sem ciência corroem confiança e violam privacidade (ver [Privacidade e governança de dados em IA](./25-privacidade-e-governanca-de-dados-em-ia.md)).
14. **DEVE** mostrar, durante a geração demorada, progresso específico do que está ocorrendo, e permitir cancelar. Porque: mensagem concreta reduz incerteza e a espera parece útil.
15. **DEVE** definir recusas e respostas fora de escopo como estados de produto com texto, causa e sugestão de reformulação. Porque: a recusa é um estado frequente, não um erro raro.
16. **DEVERIA** preferir correção guiada (alternativas prontas) a correção livre quando o espaço de erro é conhecido. Porque: reduz esforço do usuário e gera rótulo estruturado.
17. **DEVERIA** apresentar poucas alternativas distintas, a mais provável primeiro e pré-selecionada, quando a incerteza for alta. Porque: alternativas ensinam a natureza probabilística do sistema e dão controle, mas cada opção custa atenção.
18. **DEVERIA** escalar a profundidade da explicação ao risco: explicações parciais e acionáveis para o dia a dia, explicação completa para decisões de alto risco ou que exijam prestação de contas. Porque: explicar tudo sempre distrai; explicar pouco em decisões graves induz a erro.
19. **DEVERIA** ligar cada pedido de feedback a um benefício visível ao usuário e informar quando e como o efeito aparece. Porque: um "obrigado" vazio não dá motivo para voltar.
20. **DEVERIA** reduzir a precisão do serviço sob incerteza (fazer menos, mas certo) em vez de arriscar a ação completa. Porque: um avanço parcial correto custa menos desfazer.
21. **DEVERIA** avisar o usuário quando uma limitação for removida ou o comportamento mudar de forma relevante. Porque: usuários evitam as interações que antes falhavam e mantêm um modelo mental obsoleto.
22. **EVITAR** apresentar chat aberto como interface padrão quando a tarefa é conhecida. Porque: entrada livre exige mais esforço, eleva expectativas e dificulta calibrar; prefira padrões familiares, com o chat como opção secundária. (Ver nota minoritária.)
23. **EVITAR** linguagem de "mágica" e personificação além da capacidade real (primeira pessoa, emoção). Porque: infla a expectativa e quebra a confiança no primeiro erro.
24. **EVITAR** depender de correção do usuário para compensar saída de baixa qualidade. Porque: se for mais fácil fazer a tarefa à mão, o usuário abandona a funcionalidade.
25. **EVITAR** exibir confiança numérica crua (por exemplo, "97%") sem tradução para uma ação ou categoria. Porque: números granulares confundem e confiança alta de aparência estimula aceitação cega.
26. **EVITAR** ranquear ou personalizar apenas por sinal implícito. Porque: reforça o comportamento passado, reduz exploração e sofre viés de confirmação; combine vários sinais e priorize os recentes.
27. **EVITAR** explicações extensas de falhas de segurança ou de vulnerabilidades do modelo. Porque: falha deve ser "chata"; detalhar ajuda quem quer explorar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O erro é caro, irreversível ou tem efeito externo | Sugerir e exigir confirmação; mostrar pré-visualização | Agir com desfazer visível |
| O usuário gosta da tarefa, é responsável ou preferências são difíceis de expressar | Aumentar: o sistema propõe, o usuário decide | Automatizar a tarefa tediosa ou perigosa |
| A funcionalidade é proativa (o usuário não pediu) | Limiar alto de confiança; ocultar abaixo dele; fácil dispensar | Reativa: mostrar mesmo com confiança média, com atribuição |
| Confiança correlacionada com qualidade comprovada | Variar a apresentação por faixa: alta, resultado direto; baixa, pedir confirmação ou ocultar | Não exibir confiança; usar ordenação e fontes |
| Confiança baixa e usuário capaz de julgar | Mostrar N alternativas ordenadas | Resultado único com ação clara de corrigir |
| Conteúdo factual | Mostrar fontes verificáveis e marcar ausência de fonte | Informar que o conteúdo pode conter erros e escopo de uso |
| Erro frequente e previsível | Correção guiada com alternativas prontas | Correção livre com os mesmos controles que o sistema usou |
| Geração curta (segundos) | Indicador específico do que ocorre | Resposta em fluxo, com parar e regenerar |
| Geração longa | Segundo plano com notificação e retomada | Fluxo parcial editável durante a espera |
| Pedido recusado ou fora de escopo | Dizer o que não pôde ser feito, por quê e como reformular | Exemplos de pedidos válidos |
| Feedback de alto valor (erro grave, baixa confiança) | Pedir no ponto da falha, com opções por consequência | Usar apenas sinais implícitos |
| Há risco de dependência excessiva | Exigir verificação ativa (conferir fonte, confirmar valor-chave) em decisões graves | Aviso passivo leve; evitar fricção em tarefas de baixo risco |
| Há risco de rejeição (desconfiança) | Mostrar desempenho real, onboarding gradual e ações reversíveis de baixo risco | Manter o caminho manual visível |
| Modelo muda (nova versão) | Notificar mudanças relevantes e reapresentar a funcionalidade | Atualizar em silêncio apenas se o comportamento for indistinguível |

> Nota (posição minoritária): parte dos guias de produto trata a interface conversacional como a forma natural de qualquer funcionalidade com modelo de linguagem e a defende como padrão. A posição dominante aqui (e nos guias de interação humano-IA) é usar a conversa onde a tarefa é aberta e preferir controles familiares onde a tarefa é conhecida, porque a entrada livre eleva esforço e expectativa.

> Nota (posição minoritária): alguns autores recomendam esconder a incerteza para não "assustar" o usuário. A posição dominante é a oposta: mostrar o necessário para calibrar, em forma acionável, porque a ocultação produz dependência excessiva e a quebra de confiança no primeiro erro visível.

## Checklist

**Ao planejar**

- [ ] A funcionalidade foi classificada em complementar/crítica, sensível/não, proativa/reativa, visível/invisível.
- [ ] Existe justificativa de que o modelo supera uma regra determinística para este problema.
- [ ] Está decidido, por ação, se o sistema sugere, pergunta ou age, com o custo do erro de cada uma.
- [ ] Capacidades e limitações estão redigidas em linguagem de benefício, antes do primeiro uso.
- [ ] Há caminho sem IA para concluir a tarefa.
- [ ] Estão definidos os estados: sucesso, baixa confiança, vazio, recusa, erro, indisponível, parcial.
- [ ] Está decidido se a confiança será exibida, e há dados mostrando que ela corresponde à qualidade.
- [ ] O fluxo de feedback explícito e o registro implícito estão definidos, com divulgação e opção de recusa.
- [ ] A estratégia de espera (indicador específico, fluxo, segundo plano) corresponde à latência esperada (ver [Latência e vazão](./22-latencia-e-vazao-de-inferencia.md)).
- [ ] O plano de onboarding em etapas e de reavisos após mudanças existe.

**Ao revisar**

- [ ] Toda saída do modelo pode ser editada, descartada, refeita e desfeita no ponto onde aparece.
- [ ] Ações irreversíveis exigem confirmação; nada destrutivo é automático por padrão.
- [ ] O usuário sabe onde há IA e o que ela não faz; não há linguagem de mágica.
- [ ] Atribuições e fontes são verificáveis e não são geradas pelo próprio modelo sem checagem.
- [ ] Correções são persistidas e refletidas na hora; corrigir a correção é possível.
- [ ] O feedback é voluntário, mínimo, com consequência descrita e efeito visível.
- [ ] Recusas e falhas têm texto, causa e próximo passo; mensagens de espera dizem o que está acontecendo.
- [ ] Existe teste com usuários diversos de que a exibição de confiança aumenta a confiança apropriada, e não a cega.
- [ ] Os sinais de aceitação, edição e rejeição são registrados e enviados ao fluxo de avaliação online.
- [ ] A mudança de interface não distorce a leitura dos sinais implícitos (mudou de lugar, mudou a taxa).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Saída do modelo é aplicada direto e só há "tentar de novo" | Mostrar como proposta editável, com desfazer e correção no lugar |
| Respostas de tom firme com fatos sem fonte | Atribuição verificável, marcação de ausência de fonte e aviso de escopo |
| Barra de confiança ou percentual sem decisão associada | Traduzir em ação ("confirme", "revise") ou remover |
| Chat aberto para tarefa de passos conhecidos | Controles familiares com a conversa como opção secundária |
| "Processando…" indefinido em geração longa | Progresso específico, fluxo parcial, cancelar e segundo plano |
| Recusa com mensagem genérica ou culpando o usuário | Texto neutro, causa, exemplo de pedido aceitável |
| Pedido de feedback a cada resposta, obrigatório ou bloqueante | Pedido esporádico, no ponto de falha, descartável |
| Botão "não gostei" sem consequência declarada | Opções por consequência, aplicadas de imediato |
| Usuários aceitam tudo sem olhar (dependência excessiva) | Verificação ativa em decisões graves, fontes visíveis, exemplos de erro no onboarding |
| Usuários desligam a funcionalidade após um erro (rejeição) | Mostrar desempenho real, correção barata, reavisar após melhorias |
| Ação proativa errada, sem como dispensar ou desfazer | Limiar alto, dispensa em um gesto, desfazer, ocultar sob baixa confiança |
| Personalização só por cliques, sem controle | Combinar sinais, priorizar recentes, permitir editar, apagar e redefinir |
| Persona humana ("eu entendo você") | Declarar que é um sistema automatizado; tom neutro |
| A correção depende de reescrever tudo | Correção guiada e granular por trecho |
| Mudança de comportamento do modelo sem aviso | Notificar mudanças relevantes e permitir reverter para o modo anterior quando possível |

## Exemplo agnóstico

Política de decisão entre agir, perguntar e silenciar, com limiares derivados de custos, e ciclo de correção que alimenta a coleta.

```
# custos por resultado (maiores = pior), definidos por ação, não globais
custo_acao_indevida   = custo de desfazer + custo de dano externo
custo_omissao         = valor perdido por não ajudar
custo_pergunta        = custo de interrupção
reversivel            = acao.reversivel e acao.sem_efeito_externo

# custo esperado com probabilidade p de o usuário querer a ação:
#   calar = p × custo_omissao    agir = (1 − p) × custo_acao_indevida    perguntar = custo_pergunta
# age só quem vence as duas alternativas; pergunta quem vence calar
p_agir_min      = max(custo_acao_indevida / (custo_acao_indevida + custo_omissao),
                      1 - custo_pergunta / custo_acao_indevida)
p_perguntar_min = custo_pergunta / custo_omissao
# ex.: indevida 10, omissão 10, pergunta 1 -> pergunta acima de 0,1 e age acima de 0,9
#      (sem a opção de perguntar, agiria já acima de 0,5)

funcao decidir(proposta):
    p = confianca_calibrada(proposta)       # só se validada contra qualidade
    se nao reversivel ou acao.destrutiva:
        retornar PEDIR_CONFIRMACAO(proposta, previa=True)
    se p >= p_agir_min e contexto.reativo:
        retornar APLICAR_COM_DESFAZER(proposta)
    se p >= p_perguntar_min:
        retornar SUGERIR(proposta, alternativas=top_n(proposta, 3), editavel=True)
    se contexto.proativo:
        retornar SILENCIAR()                 # proativo: abaixo do limiar, nada aparece
    retornar ESCOPO_REDUZIDO(proposta)       # fazer menos, mas certo

# interface da sugestão
funcao exibir(sugestao):
    mostrar(sugestao.conteudo, atribuicao=sugestao.fontes)   # fontes verificáveis
    controles = [ACEITAR, EDITAR, DESCARTAR, REFAZER]
    se sugestao.tem_alternativas: controles += [ESCOLHER_OUTRA]
    se estado == GERANDO:
        mostrar(progresso_especifico(etapa_atual), CANCELAR)
        transmitir_em_fluxo(sugestao.parcial)

# sinais coletados no próprio fluxo
aceitar          -> sinal(forte_positivo)
editar_e_aceitar -> sinal(positivo) + par(proposta, versao_final)   # rótulo corretivo
descartar        -> sinal(negativo)
refazer          -> sinal(negativo_fraco)
feedback_motivo  -> sinal(explicito, motivo_por_consequencia)
# tudo vai ao pipeline de avaliação online, com versão de prompt e modelo anexada

# recusa como estado de produto
estado RECUSA:
    texto = "Não foi possível <o que>. Motivo: <causa em linguagem simples>."
    proximo_passo = exemplos_de_pedidos_validos + caminho_manual
```

## Referências

**Livros**

- Chip Huyen, *AI Engineering*, cap. 10 (arquitetura e feedback do usuário) — https://alexstrick.com/posts/2025-02-09-ai-eg-chapter-10.html (resumo do capítulo por terceiros, aberto; o texto do livro não foi aberto: citado por conhecimento consolidado, capítulo 10) — embasa: tipos de feedback direto e implícito, onde coletar, viés de quem reporta e laços de feedback. Confirmado por Eugene Yan e pelo guia applied-llms (abaixo).
- Emmanuel Ameisen, *Building Machine Learning Powered Applications* (não aberto: citado por conhecimento consolidado, partes sobre projeto de produto sob incerteza) — embasa: o princípio de projetar para o erro do modelo; confirmado pelos guias abaixo.

**Artigos/papers**

- Eric Horvitz, *Principles of Mixed-Initiative User Interfaces* — https://erichorvitz.com/chi99horvitz.pdf — embasa: 12 princípios, utilidade esperada, limiares de agir, perguntar ou silenciar, escopo reduzido sob incerteza.
- Amershi et al., *Guidelines for Human-AI Interaction* — https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/ — embasa: 18 diretrizes validadas com 49 profissionais em 20 produtos.
- Lee, See, *Trust in Automation: Designing for Appropriate Reliance* — não aberto (as páginas do editor e do repositório recusaram acesso); a ideia de calibração, uso indevido e desuso está confirmada em https://pair.withgoogle.com/chapter/explainability-trust/ — embasa: confiança calibrada.

**Blogs**

- Eugene Yan, *Patterns for Building LLM-based Systems & Products* (UX e guardrails) — https://eugeneyan.com/writing/llm-patterns/ — embasa: UX defensiva (expectativas, dispensa eficiente, atribuição, familiaridade).
- Yan, Bischof, Frye, Husain, Liu, Shankar, *What We Learned from a Year of Building with LLMs* — https://applied-llms.org/ — embasa: sugerir, validar e coletar; humano no circuito; taxa-base de inconsistência factual; expectativas.

**Sites/guias de referência**

- Google PAIR, *People + AI Guidebook*: https://pair.withgoogle.com/chapter/explainability-trust/ (calibração de confiança, formatos de confiança), https://pair.withgoogle.com/chapter/errors-failing/ (tipos de erro, recuperação), https://pair.withgoogle.com/chapter/feedback-controls/ (feedback e controle), https://pair.withgoogle.com/chapter/mental-models/ (expectativas e onboarding), https://pair.withgoogle.com/chapter/user-needs/ (automação versus aumento).
- Microsoft, *HAX Toolkit*, biblioteca das 18 diretrizes — https://www.microsoft.com/en-us/haxtoolkit/library/ — embasa: lista das diretrizes por fase.
- Apple, *Human Interface Guidelines: Machine learning* — https://developer.apple.com/design/human-interface-guidelines/machine-learning.md — embasa: erros, correções, confiança, atribuição, limitações, múltiplas opções e feedback.
- Apple, *Human Interface Guidelines: Generative AI* — https://developer.apple.com/design/human-interface-guidelines/generative-ai.md — embasa: transparência, controle, refazer e desfazer, espera, recusa, feedback.
