---
assunto: produto-ux-e-processo
topico: prototipacao-e-validacao-de-hipoteses
resumo: "Como testar valor, usabilidade e viabilidade com protótipos e simulações baratas antes de construir: hipótese falseável com critério prévio, técnica por tipo de risco, força da evidência e descarte do protótipo."
quando_ler: "ao decidir se uma ideia merece ser construída, ao escolher entre protótipo, porta falsa, concierge ou pré-venda, ou ao escrever o critério de sucesso de um teste pré-construção"
relacionados: [produto-ux-e-processo/02-descoberta-continua-e-mapeamento-de-oportunidades, produto-ux-e-processo/04-pesquisa-qualitativa-com-usuarios, produto-ux-e-processo/06-testes-de-usabilidade-e-avaliacao-de-interface, produto-ux-e-processo/14-fundamentos-de-experimentacao-e-testes-a-b, produto-ux-e-processo/18-alternativas-ao-teste-a-b-classico, produto-ux-e-processo/20-fundamentos-de-agilidade-e-pensamento-lean, planejamento-e-requisitos, entrega-continua]
---
# Prototipação e validação de hipóteses antes de construir

## Conceitos

**Princípio.** A maioria das ideias novas falha no mercado mesmo quando bem executada. Construir software de produção para descobrir isso é a forma mais cara de aprender. Prototipação e validação de hipóteses trocam construção por aprendizagem barata: simula-se só a superfície ou o momento de uso que responde a uma pergunta específica, e mede-se o comportamento de pessoas reais.

**Hipótese de produto.** Afirmação falseável sobre o comportamento de um segmento de pessoas, com métrica, limite numérico e prazo, escrita antes de ver os dados. O limite numérico é o *critério de sucesso*. Sem ele, qualquer resultado pode ser lido como confirmação.

**Quatro riscos de produto.** Cada teste deve atacar um deles:

| Risco | Pergunta | Quem responde |
|---|---|---|
| Valor (desejabilidade) | As pessoas querem e usam isso? Pagam? | Produto, design |
| Usabilidade | Conseguem usar sem ajuda? | Design |
| Viabilidade técnica | Conseguimos construir com o desempenho e a qualidade exigidos? | Engenharia |
| Viabilidade de negócio | Funciona para custos, receita, legal, operação e vendas? | Negócio, produto |

Algumas fontes acrescentam ética como categoria própria; trate como um quinto eixo quando o produto afetar terceiros.

**Protótipo versus pretótipo.** *Protótipo* simula o produto para testar se ele pode ser construído ou usado. *Pretótipo* (pretotyping) simula só a demanda: testa se as pessoas *devem* ser atendidas antes de investir em construí-lo. A ordem sugerida pelo pretotyping é primeiro "construir o produto certo" e depois "construir o produto direito".

**Fidelidade.** Grau de semelhança entre o artefato e o sistema final, em três dimensões independentes: interatividade (clicável e automático versus encenado por uma pessoa), visual (esboço em tons de cinza versus aparência final) e conteúdo (resumos e substitutos versus conteúdo real). Dados reais são uma quarta dimensão prática: dados ao vivo mudam a natureza do teste. Fidelidade se escolhe por dimensão, não como um botão único.

**Tipos de protótipo por risco** (classificação dominante):

| Tipo | Risco reduzido | Feito por | Observação |
|---|---|---|---|
| Viabilidade técnica | Técnico | Engenharia | Código mínimo para responder uma pergunta técnica |
| Usuário, baixa fidelidade | Fluxo, clareza, estrutura de informação | Design | Wireframe interativo ou papel; barato de mudar |
| Usuário, alta fidelidade | Usabilidade, alinhamento de partes interessadas | Design, às vezes código manual | Parece real, sem dados ao vivo; não prova que vai vender |
| Dados ao vivo | Valor e usabilidade com dados e tráfego reais | Engenharia | Só casos críticos; tráfego real, em geral comparado com o produto atual; não é produto final |
| Híbrido | Depende da combinação | Misto | Ex.: dados reais sem expor a usuários |

**Técnicas de pretotipação e simulação de demanda:**

- **Porta falsa (fake door).** Ponto de entrada para algo que não existe: botão, item de menu, anúncio ou página. Mede-se a taxa de clique ou de conversão; quem clica vê explicação honesta ("em breve") e pode deixar contato.
- **Página de apresentação (teste de fumaça).** Página que descreve a proposta de valor e pede uma ação (cadastro, reserva, pagamento). Mede interesse por tráfego adquirido ou por canal existente.
- **Concierge.** O serviço é entregue manualmente a poucos clientes, que sabem que é manual. Aprende-se o processo e o valor antes de automatizar.
- **Mágico de Oz.** A interface parece autônoma, mas uma pessoa oculta produz as respostas. Testa tecnologia complexa (conversacional, recomendação, consulta em tempo real) sem construí-la. Exige debriefing, porque há engano.
- **Fachada (facade).** Como a porta falsa, mas o produto é de fato entregue, por trás dos panos, de modo manual.
- **Turco mecânico (mechanical turk).** Pessoas substituem uma tecnologia cara. Na prática, variante do mágico de Oz focada em demanda.
- **Pinóquio.** Artefato falso (modelo físico, maquete) fazendo o papel do produto real para testar uso e aceitação.
- **Pré-venda e financiamento coletivo.** Cobrança ou compromisso firme antes de existir o produto. É a evidência mais próxima de compra real.
- **Vídeo explicativo.** Demonstra o produto como se existisse e mede cadastros. Barato, mas mede interesse, não uso.
- **Protótipo de viabilidade (spike) técnica.** Atividade de engenharia com prazo curto para responder uma pergunta técnica; o resultado é uma resposta, não código reutilizável.

**Skin in the game.** Evidência vale na proporção do que o participante arrisca: tempo, dados de contato, reputação, dinheiro. Opinião, curtida e resposta de pesquisa custam nada ao respondente.

**Dizer versus fazer.** Declarações revelam intenção; comportamento revela ação. A força da evidência cresce quando o teste se aproxima de uma situação real de compra ou uso.

**Escala de força de evidência** (modelo derivado do consenso das fontes; os níveis são didáticos, não padrão):

| Nível | Tipo | Exemplos | Leitura |
|---|---|---|---|
| 1 Fraco | Opinião declarada | Entrevista, pesquisa, grupo focal, resposta a protótipo em que ninguém arrisca nada | Gera hipóteses e descobre dores. Não valida demanda |
| 2 Moderado | Comportamento de baixo custo | Clique em porta falsa, cadastro em página, protótipo navegável com tarefas observadas | Indica interesse e usabilidade |
| 3 Forte | Compromisso real | Pré-venda, depósito, carta de intenção assinada, uso repetido no concierge, uso real com dados vivos | Valida valor e disposição a pagar |

## Regras

1. **DEVE** escrever cada hipótese no formato "Acreditamos que [ação] para [segmento] produzirá [resultado]. Saberemos que é verdade quando [métrica] atingir [limite] em [prazo/amostra]". Porque: hipótese sem métrica e limite não é falseável.
2. **DEVE** registrar o critério de sucesso e o critério de descarte (o que o faria abandonar ou pivotar) antes de coletar qualquer dado. Porque: critério definido depois permite interpretação conveniente.
3. **DEVE** nomear o tipo de risco que o teste ataca (valor, usabilidade, viabilidade técnica ou de negócio) e escolher a técnica por ele, não por familiaridade. Porque: protótipo de alta fidelidade não responde pergunta de demanda, e porta falsa não responde pergunta de usabilidade.
4. **DEVE** priorizar para teste as suposições mais críticas para a ideia e com menos evidência. Porque: testar o que já se sabe ou o que não importa desperdiça tempo.
5. **DEVE** exigir *skin in the game* para afirmar demanda. Porque: "gostei" e "compraria" são evidência de nível 1.
6. **DEVE** definir, antes do teste, a amostra mínima, o canal de recrutamento e a duração máxima. Porque: sem isso o teste se estende até aparecer um resultado favorável.
7. **DEVE** usar participantes do segmento-alvo, nunca colegas, amigos ou o próprio time, para testes de valor. Porque: o viés de cortesia infla a evidência.
8. **DEVE** tratar um teste como parte de um conjunto: decidir com base em vários testes convergentes, não em um único resultado. Porque: um teste isolado é suscetível a ruído e a viés de amostra.
9. **DEVE** fazer debriefing com participantes quando o teste envolver engano (mágico de Oz, fachada, porta falsa com cobrança) e nunca cobrar de verdade sem entregar ou reembolsar. Porque: engano sem reparação é problema ético e legal.
10. **DEVE** declarar, antes de começar, o destino do protótipo (descartar ou promover) e registrar a decisão em um lugar versionado. Porque: sem decisão explícita, protótipo vira produto por inércia.
11. **DEVE** isolar o código de protótipo de viabilidade em repositório, ramo ou diretório marcado como descartável, sem integração ao pipeline de produção. Porque: a barreira física é a única que resiste à pressa.
12. **DEVERIA** escolher a técnica mais barata e rápida que produza evidência suficiente para a decisão em questão, e escalar para evidência mais forte só quando a decisão seguinte custar mais. Porque: custo de teste deve ser proporcional ao custo de errar.
13. **DEVERIA** começar com fidelidade baixa e subir somente quando a pergunta exigir (fluxo concluído, componente específico, comportamento realista). Porque: baixa fidelidade é mais rápida de alterar durante o teste, reduz apego do time e deixa claro que o trabalho não está pronto.
14. **DEVERIA** testar uma suposição por vez, com testes de horas ou poucos dias. Porque: testes menores permitem decidir mais vezes e isolam a causa do resultado.
15. **DEVERIA** pilotar o teste com uma ou duas pessoas antes da rodada real, especialmente em protótipos encenados por um operador. Porque: erro do operador muda o modelo mental do usuário e invalida a sessão.
16. **DEVERIA** formular testes sobre o que o cliente fará, não sobre o que não fará. Porque: ausência de ação é ambígua (desinteresse, falta de descoberta, falha técnica).
17. **DEVERIA** registrar o resultado, a decisão e o aprendizado de cada teste, inclusive os que refutam a hipótese. Porque: o histórico evita retestar a mesma ideia e sustenta a decisão perante terceiros.
18. **EVITAR** declarar vitória com base em poucos comentários positivos sobre um protótipo. Porque: o valor do protótipo de alta fidelidade está mais em descobrir por que as pessoas rejeitam do que em colher elogios.
19. **EVITAR** perguntar a opinião hipotética ("você usaria?", "quanto pagaria?") como evidência de demanda. Porque: dizer e fazer divergem sistematicamente.
20. **EVITAR** reaproveitar código de protótipo no produto por economia aparente. Porque: protótipo é escrito sem testes, sem tratamento de erro e sem arquitetura; a economia some em retrabalho.
21. **EVITAR** protótipos de viabilidade que respondam "dá para fazer" em condições irreais (poucos dados, carga zero, rede local). Porque: a resposta só vale se a condição de teste aproximar a de produção no que importa para a pergunta.

## Decisões

**Técnica por tipo de risco e pergunta**

| Se a pergunta é | Faça | Senão |
|---|---|---|
| As pessoas têm esse problema e como o tratam hoje? | Entrevistas e observação ([04](./04-pesquisa-qualitativa-com-usuarios.md)). Não é pretotipação: é descoberta | Se já há evidência forte do problema, passe para teste de solução |
| Existe demanda por esta proposta de valor? | Página de apresentação ou porta falsa com ação mensurável | Se o público já é conhecido e pequeno, concierge ou pré-venda direta |
| Pagariam por isso? | Pré-venda, depósito, ou preço real exibido na porta falsa com etapa de pagamento | Se cobrar for impossível por regra de setor, compromisso formal por escrito ou lista de espera com sinal (ex.: reserva) |
| O fluxo é compreensível e a estrutura de informação faz sentido? | Protótipo de baixa fidelidade com tarefas observadas ([06](./06-testes-de-usabilidade-e-avaliacao-de-interface.md)) | Se o fluxo é padrão consolidado, pule para alta fidelidade |
| Detalhes de interação, legibilidade ou componentes específicos funcionam? | Protótipo de alta fidelidade navegável | Se o componente é padrão e já testado, não testar |
| O serviço entrega valor quando operado de ponta a ponta? | Concierge com 5–15 clientes reais | Se a entrega não escala nem manualmente, fachada com um fluxo mínimo |
| Uma tecnologia complexa (ex.: resposta gerada, recomendação) agradaria os usuários? | Mágico de Oz com operador humano | Se já existe tecnologia substituta, usá-la como protótipo |
| O sistema aguenta a carga, o volume ou a latência exigidos? | Protótipo de viabilidade técnica (spike) com dados e carga realistas | Se a incerteza é de integração com terceiro, spike contra o ambiente de testes dele |
| O modelo de custo e receita fecha? | Teste de negócio: precificação, custo manual medido no concierge, simulação de margem | Se faltam dados, concierge para medir o custo real |
| A solução funciona com dados e tráfego reais, e a decisão depende de métrica comparável? | Protótipo de dados ao vivo com tráfego limitado; avaliar [experimentos](./14-fundamentos-de-experimentacao-e-testes-a-b.md) | Se o volume for insuficiente, ver [alternativas](./18-alternativas-ao-teste-a-b-classico.md) |

**Quando escalar para evidência mais forte**

| Se | Faça | Senão |
|---|---|---|
| O resultado atingiu o critério de sucesso com evidência de nível 1 e a próxima decisão custa semanas de engenharia | Escale para nível 2 (comportamento de baixo custo) | Pare se o custo de construir for trivial |
| O nível 2 atingiu o critério e a próxima decisão é construir produto de produção ou investir em equipe | Escale para nível 3 (compromisso real) | Construa só o núcleo e meça com uso real |
| O nível 3 confirmou | Decida construir e planeje o escopo (ver [planejamento-e-requisitos](../planejamento-e-requisitos/)) | Se não confirmou, descarte ou pivote |
| A evidência é contraditória entre técnicas | Investigue a divergência com entrevistas; repita o teste mais forte | Se persistir, trate como não validada |

**Nível de fidelidade por pergunta**

| Se a pergunta é | Fidelidade | Observação |
|---|---|---|
| Estrutura, nomenclatura, ordem de telas | Baixa em todas as dimensões | Papel ou wireframe; mudar durante a sessão |
| Entendimento da proposta de valor | Alta em conteúdo, baixa em interação | O texto real importa, o resto não |
| Conclusão de uma tarefa de ponta a ponta | Alta em interatividade, média em visual | O fluxo precisa responder sozinho para o participante agir naturalmente |
| Legibilidade, hierarquia visual, apelo | Alta em visual | Só depois de a estrutura estar estável |
| Qualidade de recomendação ou busca | Dados reais, interface mínima | Híbrido: observar e discutir resultados com usuários |
| Comportamento sob carga ou com dados reais | Dados ao vivo | Código mínimo, tráfego limitado |

**Destino do protótipo**

| Se | Faça | Senão |
|---|---|---|
| O protótipo respondeu a pergunta | Descartar e arquivar o aprendizado | Reabrir só com nova pergunta |
| O protótipo de viabilidade precisa virar parte do produto | Reescrever com testes, tratamento de erro e revisão, usando o protótipo como especificação executável | Nunca promover direto |
| O protótipo de dados ao vivo mostrou valor | Planejar a construção como projeto; o protótipo permanece como referência de comportamento | Descartar |

> Nota (posição minoritária): parte dos autores aceita promover protótipo de viabilidade ao produto quando foi escrito com disciplina de produção desde o início, tratando-o como "primeiro incremento". A posição dominante, adotada aqui, é descartar e reescrever, porque o objetivo do protótipo (velocidade de aprendizagem) conflita com o objetivo do código de produção (manutenibilidade).

> Nota (posição minoritária): o sprint de cinco dias com cinco entrevistas finais é apresentado por parte da comunidade como suficiente para decidir sozinho. A posição dominante em testes de valor é usar o sprint como gerador de aprendizado e ajustar a decisão com testes comportamentais subsequentes (nível 2 ou 3).

## Checklist

**Ao planejar**

- [ ] A decisão que o teste vai informar está escrita (construir, pivotar, descartar, escolher entre alternativas).
- [ ] A suposição testada é a mais arriscada e com menos evidência, entre as mapeadas.
- [ ] O tipo de risco (valor, usabilidade, viabilidade técnica, negócio) está nomeado.
- [ ] A hipótese está no formato com segmento, ação, métrica, limite e prazo.
- [ ] O critério de sucesso e o critério de descarte foram escritos e datados antes do teste.
- [ ] A técnica é a mais barata que produz evidência no nível exigido pela decisão.
- [ ] A fidelidade está definida por dimensão (interação, visual, conteúdo, dados) e justificada pela pergunta.
- [ ] O que o participante arrisca (tempo, contato, dinheiro) está definido para testes de valor.
- [ ] Amostra, canal de recrutamento, duração máxima e responsável estão fixados.
- [ ] Há plano de debriefing, reembolso ou comunicação honesta se houver engano ou cobrança.
- [ ] O destino do artefato está declarado (descartar por padrão) e o local de armazenamento isolado.
- [ ] Houve piloto com uma ou duas pessoas.

**Ao revisar**

- [ ] O resultado foi comparado ao critério escrito antes, sem redefinição posterior.
- [ ] A conclusão não excede a força da evidência (nível 1 não "valida" demanda).
- [ ] A amostra veio do segmento-alvo e o viés de recrutamento foi registrado.
- [ ] Resultados negativos e inconclusivos foram registrados com o mesmo rigor que os positivos.
- [ ] Houve convergência entre pelo menos duas fontes de evidência antes da decisão de construir.
- [ ] Participantes enganados receberam explicação e opção de retirar dados.
- [ ] O protótipo foi arquivado ou descartado conforme a decisão, e nenhum código dele entrou no produto sem reescrita.
- [ ] O aprendizado está acessível ao time ([08](./08-operacao-de-pesquisa-e-gestao-de-achados.md)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Critério de sucesso escrito depois dos dados, ou ausente | Congelar critério em documento datado antes de iniciar; reprovar o teste se ele não existir |
| "Validamos" baseado em entrevistas e elogios | Reclassificar como nível 1 e planejar teste comportamental |
| Pergunta "você compraria?" usada como previsão de demanda | Trocar por ação com custo (reserva, depósito, pré-venda) |
| Protótipo de alta fidelidade para testar demanda | Usar porta falsa ou concierge; reservar alta fidelidade para usabilidade |
| Meses polindo o protótipo antes de testar | Limitar o tempo de preparação (dias); testar com baixa fidelidade |
| Teste só com colegas e conhecidos | Recrutar do segmento real; excluir quem conhece o time |
| Protótipo de viabilidade "quase pronto" entra na versão de produção | Reescrever com testes e revisão; manter protótipo só como referência |
| Porta falsa que cobra sem entregar ou esconde que o produto não existe | Mensagem honesta pós-clique, reembolso e consentimento |
| Operador do mágico de Oz improvisa respostas que o sistema real não daria | Envolver engenharia no protocolo; limitar o repertório do operador |
| Vários testes, nenhum com decisão associada | Cada teste declara a decisão que informa; cancelar os que não têm |
| Teste infinito até "dar certo" | Duração e amostra máximas fixas; resultado negativo é resultado |
| Tráfego de anúncio qualquer, sem segmento | Direcionar ao segmento; reportar a conversão por canal |
| Uma única técnica para todos os riscos | Mapear risco por técnica (tabela de decisões) e combinar |
| Protótipo como entregável de roteiro ("já temos o protótipo") | Medir pelo aprendizado e pela decisão tomada, não pelo artefato |
| Resultado ambíguo reinterpretado como favorável | Marcar como inconclusivo; repetir com amostra ou técnica mais forte |

## Exemplo agnóstico

Ficha de teste (formato texto, uma por hipótese):

```
TESTE T-014
Decisão informada: construir ou não o módulo de reserva antecipada
Risco atacado: valor (desejabilidade) — suposição crítica, sem evidência hoje
Segmento: operadores de pequenas frotas, 5 a 30 veículos, que hoje agendam manualmente
Hipótese: Acreditamos que oferecer reserva antecipada com taxa de sinal
          fará operadores do segmento reservarem.
          Saberemos que é verdade quando ≥ 8% dos visitantes qualificados
          pagarem o sinal em 14 dias, com ≥ 300 visitantes qualificados.
Critério de sucesso: ≥ 8% pagam sinal
Critério de descarte: < 150 visitantes ao fim do prazo (canal não alcança o segmento),
                      ou < 3% pagam sinal com ≥ 300 visitantes
Entre 150 e 299 visitantes: inconclusivo por amostra → repetir uma vez
Entre 3% e 8%: inconclusivo → entrevistar não compradores, ajustar proposta,
               repetir uma vez
Técnica: página de apresentação com pagamento real do sinal (nível 3),
         produto entregue manualmente aos primeiros pagantes (concierge)
Fidelidade: página com conteúdo real; sem produto; sem dados ao vivo
Skin in the game: dinheiro (sinal reembolsável)
Ética: texto declara "em fase de piloto"; reembolso integral em 7 dias;
       e-mail transparente após o pagamento
Responsável: PO         Início: 2026-03-02       Fim máximo: 2026-03-16
Destino do artefato: página e planilha de operação → arquivadas ao fim;
                     nada entra no repositório de produção

RESULTADO (preenchido após o fim)
Visitantes qualificados: ___   Pagantes: ___   Taxa: ___
Decisão: [construir | pivotar | descartar | repetir]
Aprendizado: ___
```

Pseudocódigo de decisão automática depois do prazo (evita reinterpretação):

```
função decidir(visitantes, pagantes, minimo_alcance, minimo_amostra, limite_sucesso, limite_descarte):
    # T-014: minimo_alcance = 150, minimo_amostra = 300, limites 8% e 3%
    se visitantes < minimo_alcance:
        retornar "descartar: canal não alcança o segmento"
    se visitantes < minimo_amostra:
        retornar "inconclusivo: amostra insuficiente; repetir uma vez"
    taxa = pagantes / visitantes
    se taxa >= limite_sucesso:  retornar "construir"
    se taxa < limite_descarte:  retornar "descartar"
    retornar "inconclusivo: investigar e repetir uma vez"
```

Barreira contra promoção do protótipo de viabilidade (política no pipeline):

```
regra: diretório prototipos/ sem permissão de importação por módulos de produção
regra: ramo prototipo/* não faz merge no ramo principal
regra: cada protótipo tem README com pergunta, resultado e data de descarte
```

## Referências

**Livros**

- David J. Bland e Alexander Osterwalder, *Testing Business Ideas*, partes sobre hipóteses, critérios de sucesso, experimentos de descoberta e validação, e biblioteca de 44 experimentos — https://www.strategyzer.com/library/testing-business-ideas-book-summary — embasa: tipos de hipótese (desejabilidade, viabilidade técnica, viabilidade de negócio), mapeamento de suposições, critério de sucesso prévio, níveis de força de evidência e casos de concierge e pré-venda (resumo oficial do editor do livro; texto integral não aberto).
- Alberto Savoia, *The Right It*, capítulos sobre pretotyping, XYZ hypothesis e skin in the game — (não aberto: citado por conhecimento consolidado) — embasa: distinção entre construir o produto certo e construir direito, hipótese XYZ e "skin in the game"; confirmado nas fontes abertas de pretotyping.org e na biblioteca Strategyzer abaixo.
- Jeff Gothelf e Josh Seiden, *Lean UX*, capítulo sobre declaração de hipótese e MVP — (não aberto: citado por conhecimento consolidado) — embasa: formato "acreditamos que... saberemos que é verdade quando..."; confirmado pelo formato de hipótese com critério prévio descrito nas fontes abertas.
- Jake Knapp, John Zeratsky e Braden Kowitz, *Sprint*, páginas do processo de cinco dias — https://www.gv.com/sprint/ — embasa: protótipo "fake it" (fachada realista em um dia) e teste com clientes reais na sexta-feira.

**Artigos/papers**

- Marty Cagan, *Flavors of Prototypes* (Silicon Valley Product Group) — https://www.svpg.com/flavors-of-prototypes/ — embasa: tipos de protótipo (viabilidade, usuário de baixa e alta fidelidade, dados ao vivo, híbrido) e o risco que cada um reduz; escolha pelo teste mais rápido e barato para o risco.
- Nielsen Norman Group, *Wizard of Oz Method in UX* — https://www.nngroup.com/articles/wizard-of-oz/ — embasa: método do mágico de Oz, respostas fechadas, abertas e híbridas, piloto, riscos, debriefing e ética.
- Nielsen Norman Group, *What Is a Testable Prototype?* — https://nngroup.com/articles/ux-prototype-hi-lo-fidelity — embasa: dimensões de fidelidade (interatividade, visual, conteúdo), quando usar baixa ou alta fidelidade e riscos de cada.

**Blogs**

- Teresa Torres, *Product Talk* — teste de suposições — https://www.producttalk.org/2023/11/assumption-testing/ — embasa: categorias de suposição, critérios de sucesso definidos antes ("linha na areia"), priorização das suposições mais arriscadas, testes pequenos e decisão com base em conjunto de testes.
- Strategyzer, *How strong is your innovation evidence?* — https://www.strategyzer.com/library/how-strong-is-your-innovation-evidence — embasa: dizer versus fazer, evidência mais forte quanto mais próxima de compra real, comparação de entrevistas, página de apresentação, protótipo e venda simulada.

**Sites/guias de referência**

- Pretotyping.org (Alberto Savoia) — https://www.pretotyping.org/ — embasa: definição de pretotyping, lei do fracasso de mercado, "construir o produto certo antes de construí-lo direito" e as sete estratégias (incluindo "confie nos seus próprios dados" e "pretotipar").
- Google Ventures, *The Design Sprint* — https://www.gv.com/sprint/ — embasa: estrutura do sprint de cinco dias.
