---
assunto: observabilidade-e-operacao
topico: postmortem-e-aprendizado-com-incidentes
resumo: "Como analisar incidentes sem culpa para aprender de verdade: critérios, estrutura, técnicas de análise, vieses, reunião, ações com dono e prazo, quase incidentes e compartilhamento interno e público."
quando_ler: "ao definir o processo pós-incidente de um sistema, ao escrever ou revisar um postmortem, ao facilitar uma revisão ou quando as mesmas falhas se repetem apesar das ações corretivas"
relacionados: [observabilidade-e-operacao/18-gestao-de-incidentes, observabilidade-e-operacao/17-on-call, observabilidade-e-operacao/12-slo-e-error-budget, observabilidade-e-operacao/13-principios-de-alertas, observabilidade-e-operacao/19-runbooks-e-automacao-operacional, observabilidade-e-operacao/20-debugging-em-producao, observabilidade-e-operacao/22-toil, observabilidade-e-operacao/24-revisao-de-prontidao-para-producao, observabilidade-e-operacao/25-metricas-operacionais-e-antipadroes, resiliencia-e-tolerancia-a-falhas, sociotecnico, decisoes-e-documentacao]
---
# Postmortem e aprendizado com incidentes

## Conceitos

**Postmortem (revisão pós-incidente)**: registro escrito e discussão estruturada de um incidente depois de resolvido. Documenta impacto, linha do tempo, fatores contribuintes, o que funcionou e ações de melhoria. Existe porque incidentes não analisados se repetem, se multiplicam e se encadeiam. Um incidente é um dado caro que a organização já pagou: o postmortem recupera o valor desse pagamento.

**Duas finalidades distintas, que competem por atenção**:

- **Aprender**: construir entendimento rico de como o evento se originou, o que era difícil para quem respondeu, como o sistema realmente funciona e onde é frágil. Serve a quem não estava presente, a quem esqueceu e a quem ainda não entrou na organização.
- **Consertar**: produzir ações que reduzam probabilidade ou impacto de recorrência.
Consertar sem entender produz remendos. Entender bem produz consertos melhores. Tratar a reunião como sessão de conserto encerra a investigação cedo, no primeiro item "acionável".

**Cultura sem culpa (blameless)**: premissa de que as pessoas agiram de boa-fé com a informação, os objetivos e as pressões que tinham naquele momento. A análise foca por que as pessoas tinham informação incompleta ou incorreta, não em quem errou. Não significa ausência de responsabilidade nem de crítica: significa que responsabilidade é exercida olhando o papel de cada um no quadro sistêmico (contar a história completa, melhorar, ensinar) e não por punição. Pessoas não se "consertam"; sistemas, processos e ferramentas se consertam.

**Cultura justa (just culture)**: distingue o comportamento comum de trabalho sob pressão (esperado, tratado como dado sobre o sistema) de condutas realmente maliciosas ou imprudentes de forma consciente (raras, tratadas fora do postmortem, por canal próprio). O postmortem nunca é o instrumento de ação disciplinar; misturar os dois faz as pessoas esconderem informação.

**Visão antiga × visão nova do "erro humano"**:

- Visão antiga ("maçã podre"): o sistema é seguro, exceto por poucas pessoas pouco confiáveis. Remédio: reprimenda, nova regra, exigir cumprimento.
- Visão nova: erro humano é sintoma, não causa; efeito de problemas mais profundos no sistema em que a pessoa trabalha. É ponto de partida da investigação, não conclusão. Organizações gerenciam continuamente conflitos de objetivos (velocidade, custo, segurança) e a linha de frente resolve essas ambiguidades no dia a dia.

**Racionalidade local**: as pessoas fazem o que faz sentido para elas, dado o que viam, sabiam, esperavam e pretendiam alcançar naquele instante. Se a ação parecesse insensata, não teria sido tomada. Reconstruir esse contexto é o núcleo da análise.

**Sistemas complexos falham por múltiplas condições**: catástrofe exige várias falhas pequenas alinhadas; falhas latentes sempre existem; o sistema opera em modo degradado a maior parte do tempo; as pessoas criam segurança continuamente ajustando o trabalho. Daí decorre que não existe causa raiz única: a busca por uma reflete a necessidade social de atribuir culpa mais do que um fato técnico. A "causa" é construída pelo investigador, que escolhe onde começar e onde parar; o ponto de parada costuma ser o mais familiar, acionável ou politicamente aceitável.

**Vieses centrais**:

- **Retrospecto (hindsight)**: saber o desfecho faz os sinais de alerta parecerem óbvios. É o principal obstáculo à investigação, pois torna julgamentos posteriores sobre o desempenho humano pouco confiáveis.
- **Resultado (outcome)**: a mesma decisão é julgada pior quando o desfecho foi ruim. Decisões que deram certo raramente são reconhecidas como apostas sob incerteza.
- **Atribuição fundamental**: explicar a ação alheia por caráter e a própria por circunstância.
- **Confirmação**: ler evidência ambígua de modo a confirmar a hipótese inicial. "O que você procura é o que você encontra."
- **Negatividade**: dar peso excessivo ao que falhou e ignorar o que funcionou.

**Três armadilhas analíticas** (úteis como lista de revisão do texto):

1. **Contrafactual**: descrever o que não aconteceu ("não iniciou o rollback", "deveria ter verificado"). Explica ausências e não ações reais.
2. **Linguagem normativa**: julgar o desempenho contra padrão definido em retrospecto ("mal gerenciou", "negligenciou", "apropriado"). Eleva o analista a juiz.
3. **Raciocínio mecanicista**: tratar o incidente como falha de uma peça defeituosa numa máquina por outro lado confiável, excluindo componentes até sobrar o humano. Falhas emergem de interações entre componentes que funcionavam.

**Quase incidente (near miss)**: evento que poderia ter virado incidente e não virou por circunstância, não por defesa projetada. Contém o mesmo conhecimento a custo menor.

## Regras

1. **DEVE** definir critérios objetivos de gatilho antes de o incidente acontecer. Porque: critério prévio evita decidir sob emoção e evita que incidentes constrangedores sejam "esquecidos". Gatilhos típicos: degradação ou indisponibilidade visível ao usuário acima de limite; qualquer perda de dados; intervenção manual de plantão (rollback, redirecionamento de tráfego); tempo de resolução acima de limite; incidente detectado por acaso e não pelo monitoramento; pedido de qualquer parte interessada; estouro significativo de orçamento de erro.
2. **DEVE** usar linguagem sem culpa em todo o documento e na reunião, referindo-se a funções ("o operador de plantão") ou a "uma pessoa responsável por esta etapa" em vez de nomes como agentes de falha. Porque: nomear indivíduos como causa ensina a esconder informação e reduz a detecção futura.
3. **DEVE** tratar "erro humano" como ponto de partida da investigação e nunca como causa final nem como fator contribuinte encerrado. Porque: o rótulo oculta o que tornou aquele erro possível, provável e difícil de detectar.
4. **DEVE** registrar múltiplos fatores contribuintes e descrever suas interações, sem eleger causa raiz única. Porque: uma causa única dá falsa confiança de que o risco foi eliminado e leva a correções estreitas.
5. **DEVE** reconstruir, para cada decisão relevante, o que a pessoa via, sabia, esperava, quais opções julgava ter e que pressões havia. Porque: sem isso a análise cai em julgamento retrospectivo.
6. **DEVE** construir a linha do tempo para frente a partir de antes do incidente, incluindo decisões e ambiguidades, e não de trás para frente a partir da resolução. Porque: o caminho reverso transforma o desfecho em pano de fundo e fabrica obviedade.
7. **DEVE** quantificar o impacto (duração, percentual de usuários ou transações afetados, perda financeira, dados perdidos, esforço de equipe) com os números disponíveis. Porque: impacto vago impede priorizar ações e comparar incidentes.
8. **DEVE** registrar também o que funcionou, onde houve sorte e o que dificultou o entendimento durante a resposta. Porque: o que funcionou deve ser preservado e a sorte é um risco que a próxima vez pode não repetir.
9. **DEVE** atribuir um único dono ao documento e ao acompanhamento das ações, com os demais como colaboradores. Porque: dono difuso significa documento e ações abandonados.
10. **DEVE** atribuir a cada ação: dono, prioridade, prazo, item rastreável no gerenciador de trabalho da equipe e estado final mensurável. Porque: ação sem dono e sem critério de término não acontece.
11. **DEVE** exigir ao menos uma ação priorizada para todo incidente com impacto ao usuário; exceções são raras e aprovadas explicitamente. Porque: postmortem sem ação de acompanhamento equivale a nenhum postmortem.
12. **DEVE** publicar o documento revisado em local pesquisável e acessível a toda a engenharia. Porque: postmortem não revisado nem compartilhado não existiu para a organização.
13. **DEVE** remover dados que identifiquem usuários finais do documento antes de ampliar a distribuição. Porque: o repositório de aprendizado é amplamente lido e retido.
14. **DEVERIA** publicar o rascunho em poucos dias após o encerramento (referência prática: até uma semana) enquanto a memória e os registros estão frescos. Porque: o detalhe de decisões se perde rápido e o interesse também.
15. **DEVERIA** separar a sessão de aprendizado (entender como o evento se desenrolou) da sessão de ações (decidir o que mudar), em reuniões distintas ou em blocos distintos da mesma. Porque: a pressão por ações cedo encerra a exploração.
16. **DEVERIA** coletar dados antes da reunião (registros de comunicação, métricas, decisões de implantação, linha do tempo automática) e entrevistar os participantes individualmente antes do encontro coletivo. Porque: relatos individuais, colhidos antes da discussão em grupo, são menos contaminados e revelam perspectivas divergentes.
17. **DEVERIA** priorizar ações que removam a possibilidade do erro ou o detectem automaticamente (automação, limites de segurança, validação) acima de ações que dependem de mais cuidado humano (alerta por e-mail, lembrete, "treinar a equipe"). Porque: pedir atenção redobrada não escala e apenas aumenta a carga.
18. **DEVERIA** classificar ações por tipo (prevenir, detectar, mitigar, reparar, investigar) e exigir mistura saudável entre elas. Porque: ações só de mitigação deixam a causa estrutural intacta e ações só de prevenção ignoram que falhas voltarão.
19. **DEVERIA** analisar quase incidentes de alto potencial com o mesmo processo, em formato mais leve. Porque: o aprendizado é equivalente e o custo do evento foi zero.
20. **DEVERIA** medir a saúde do processo: tempo até publicar, fração de postmortems revisados, taxa de fechamento de ações no prazo, recorrência de classes de incidente. Porque: sem medição o processo degenera em formalidade.
21. **EVITAR** perguntas "por quê" dirigidas a pessoas; usar "o que" e "como". Porque: "por quê" convida a justificar-se e implica culpa; "como" convida a narrar e revela condições.
22. **EVITAR** o método das perguntas sucessivas "por quê" (cinco porquês) como análise principal. Porque: produz cadeia linear, descarta complexidade, termina em geral em "falta de atenção, conhecimento ou treinamento" e gera falsa sensação de fechamento.
23. **EVITAR** recomendações do tipo "ter mais cuidado", "treinar", "criar regra nova", "revisar o processo", "melhorar". Porque: são vagas, não verificáveis e deslocam o problema para as pessoas.
24. **EVITAR** punir, recompensar ou comparar equipes pelo número de postmortems. Porque: gera esconder incidentes ou fabricar sua ausência.
25. **EVITAR** que o facilitador seja alguém que atuou no incidente ou que tenha interesse no desfecho. Porque: compromete a neutralidade e a percepção de segurança.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O incidente atende a algum gatilho objetivo (perda de dados, impacto a usuário acima do limite, intervenção manual, detecção casual) | Escrever postmortem completo, com reunião | Registrar em linha curta no registro de incidentes, com tags para análise agregada |
| Incidente de baixa severidade, mas de classe nova ou recorrente | Escrever versão curta e vincular aos anteriores para análise de padrão | Arquivar com tags |
| Incidente de alta severidade, público ou com perda de dados | Investigação completa: entrevistas individuais, documento de calibração antes da reunião, reunião de aprendizado e reunião de ações | Postmortem padrão com dados coletados e uma reunião |
| Quase incidente com potencial alto e defesas que funcionaram por sorte | Analisar como incidente, formato leve, e tratar a "sorte" como fator contribuinte | Registrar e observar tendência |
| Quase incidente em que a defesa projetada funcionou | Registrar como evidência positiva e preservar a defesa | Nada a analisar além do registro |
| Equipe nova ao método, sem confiança | Começar com postmortems de incidentes menos sensíveis, patrocínio explícito de liderança, facilitador externo à equipe | Facilitador interno treinado |
| Ação exige esforço grande e competiria com o roadmap | Decidir explicitamente com liderança na reunião de ações: aceitar, adiar com data de revisão ou recusar com risco registrado | Registrar no gerenciador de trabalho com prioridade |
| Ação já em atraso após o prazo | Escalar na revisão periódica: redefinir dono, dividir ou aceitar o risco formalmente | Fechar no prazo |
| Há suspeita de conduta maliciosa ou imprudência consciente | Tratar por canal separado (recursos humanos, jurídico, segurança) e manter o postmortem sobre o sistema | Não há |
| Incidente de severidade que afetou clientes externos | Escrever o postmortem interno completo e, separadamente, o comunicado público | Apenas comunicação de status durante o incidente |
| Dados de usuário aparecem em registros usados no documento | Anonimizar antes de publicar | Publicar |

> Nota (posição minoritária): parte da prática da indústria ainda usa "análise de causa raiz" com técnicas como cinco porquês ou diagramas de causa e efeito, defendendo que o método não precisa ser literal e que o "cinco" é um atalho para continuar escavando até o processo defeituoso. A posição dominante na literatura de segurança e engenharia de resiliência é que isso reduz uma rede de condições a uma cadeia e deve ser evitado como método único. Adote perguntas "como" e fatores contribuintes; use cadeias de porquês, quando muito, como ferramenta auxiliar para gerar hipóteses, nunca como conclusão.

> Nota (posição minoritária): alguns defendem que o termo "postmortem" carrega conotação negativa e preferem "revisão de aprendizado" ou "revisão pós-incidente". O nome importa menos que a prática; adote o termo que reduza defensividade na sua organização.

## Estrutura do documento

Seções recomendadas, nesta ordem:

1. **Metadados**: dono, colaboradores, estado (rascunho, em revisão, publicado), datas do incidente e de publicação, severidade, método de detecção, tags de classe de falha para análise agregada.
2. **Resumo executivo**: impacto e fatores principais em poucas linhas.
3. **Contexto e glossário**: o que o leitor de fora precisa saber, com links.
4. **Impacto**: usuários, receita, dados, equipe; números e fonte de cada um.
5. **Linha do tempo**: eventos com horário, fonte do dado e, nos pontos de decisão, o que os responsáveis viam, sabiam e consideravam. Inclui o período anterior ao gatilho (mudanças recentes, alertas ignorados, decisões de projeto).
6. **Fatores contribuintes**: lista de condições e suas interações (técnicas, de processo, organizacionais, de pressão e de objetivos conflitantes). Gatilho imediato é uma das condições, não "a causa".
7. **Detecção e resposta**: como foi detectado, quanto tempo levou, o que ajudou e o que atrapalhou (ferramentas, informação, comunicação, acesso).
8. **O que funcionou, o que não funcionou e onde houve sorte**.
9. **Ações**: agrupadas por tema, com tipo, prioridade, dono, prazo, item rastreável e estado final mensurável.
10. **Anexos**: gráficos, trechos de registros, diagramas, com explicação para leitores não especialistas.

Itens que o texto de análise deve evitar: nomes de pessoas como agentes de falha; adjetivos emocionais; verbos normativos ("deveria", "falhou em", "negligenciou"); descrições de coisas que não aconteceram sem explicar o que aconteceu; "erro humano" como fator final.

## Técnicas de análise

**Reconstrução do contexto de decisão.** Para cada ponto crítico, levante:

- Pistas observadas e pistas esperadas que estavam ausentes.
- Conhecimento e experiência prévia acionados; semelhança com incidentes antigos.
- Objetivos ativos e conflitos entre eles (restaurar rápido × não piorar × proteger dados).
- Pressões de tempo e restrições.
- Opções que a pessoa julgava ter e como avaliou cada uma.
- Expectativa sobre o que aconteceria e se o resultado a confirmou.
- Quem foi chamado em ajuda, com que sinal e se foi possível contatar.
- O que o desenho de ferramentas, painéis e alertas fez parecer normal ou urgente.

**Entrevistas.** Individuais e antes da reunião coletiva. Colher a história livre sem mostrar dados que viciem a memória; repetir a história de volta para confirmar; identificar junturas críticas; sondar como a situação parecia em cada juntura. Perguntas abertas, sem implicar julgamento. Explorar o conhecimento tácito de quem tem experiência (o que um novato não notaria).

**Fatores contribuintes.** Em vez de cadeia, monte um mapa de condições: mudanças recentes, acoplamentos, dívida técnica conhecida, ausência de salvaguardas, cobertura de monitoramento, pressão de entrega, treinamento, organização de plantão. Para cada fator pergunte "como isso tornou o evento possível, provável ou difícil de detectar?". Exercício útil: perguntar "por que não tivemos esta falha ontem?"; as muitas condições que a impediram mostram que falha nunca depende de um fator só.

**Perguntas "como" iterativas.** Ao notar uma decisão ou estado, pergunte como ele chegou a ser possível. Em vez de uma cadeia única, ramifique: cada resposta abre várias perguntas. A lista de ramos nunca se esgota ("infinitos comos"); o julgamento do analista decide até onde ir, e esse ponto de parada deve ser declarado no documento.

**Perguntas voltadas ao futuro.** Em vez de "como evitar o erro", pergunte: "o que tornaria muito difícil implantar isso por engano?", "o que aumentaria a confiança do operador nesta etapa?", "que informação ou ferramenta faltou nesse momento?".

**Contrapesos de viés.**

- Retrospecto: montar a linha do tempo para frente; perguntar o que era conhecido naquele momento.
- Confirmação: designar alguém para discordar de forma construtiva ou convidar um observador externo para fazer perguntas.
- Atribuição fundamental: focar condições situacionais.
- Negatividade: registrar o que funcionou.
- Resultado: avaliar a decisão pela informação disponível, não pelo desfecho.

**Dados de apoio.** Registros de comunicação do incidente, histórico de implantações e mudanças de configuração, métricas e alertas, decisões de projeto e incidentes anteriores relacionados. Prefira extração automática para evitar viés de memória.

## Reunião de revisão e facilitação

- **Objetivo principal**: aprofundar o texto e obter compromisso com as ações. Participantes mínimos: comandante do incidente, escriba ou adjunto, responsáveis técnicos dos serviços, gestor de engenharia e de produto dos sistemas afetados; responsável por comunicação com clientes quando houver impacto externo.
- **Preparação**: documento enviado com antecedência (por exemplo 24 horas), mesmo que incompleto; agenda compartilhada; documento exibido em tela.
- **Facilitador**: neutro, sem papel ativo no incidente; incentiva participação, parafraseia, interrompe, redireciona, mantém o tempo; não opina nem decide; domina a prática sem culpa, não necessariamente o sistema.
- **Regras iniciais**: todos falam e ninguém domina; a sessão é sem culpa; qualquer um pode sinalizar quando a culpa aparece; palavra combinada para sinalizar desvio de assunto; cada item da agenda tem limite de tempo visível.
- **Pauta**: (1) causas e linha do tempo, com discussão de fatores estruturais e culturais; (2) ações: confiança de que evitarão recorrência, o que falta, se a liderança se compromete a priorizar; (3) impacto no cliente e comunicação externa.
- **Linguagem na sala**: "o que" e "como"; falar de "um operador" genérico; quando alguém se defender, restaurar propósito comum ("não quero dizer que fez mal o trabalho; quero entender as condições que levariam qualquer pessoa a essa ação").
- **Situações comuns**: desvio de assunto (voltar ou levar para fora); pessoa dominante (reforçar a regra, convidar outros); pessoas quietas (rodada ou "o que mais chamou atenção?"); análise rasa (perguntas abertas, não de sim ou não).
- **Saída da reunião**: ações acordadas com dono e prazo, correções ao texto, lista de perguntas ainda sem resposta.

## Ações corretivas e acompanhamento

- Cada ação: verbo concreto, objeto, estado final verificável. Ruim: "melhorar o alerta". Bom: "alerta dispara quando a taxa de erro da fila excede o limite X por 5 minutos, verificado por teste de injeção de falha".
- Campos: tipo (prevenir, detectar, mitigar, reparar, investigar), prioridade, dono único, prazo, item rastreável, critério de conclusão.
- Prefira controles automáticos e que tornem o erro impossível ou visível em vez de apelos a mais cuidado.
- Acompanhe em local central, fora do documento: revisão periódica (semanal para a equipe, mensal transversal) das ações abertas e atrasadas; relatório de fechamento publicado.
- Priorize contra o trabalho de produto com decisão explícita da liderança. Ação aceita é ação com capacidade reservada.
- Recompense o fechamento das ações, não só a escrita do documento. Incentivos como semanas de correção e painéis de acompanhamento ajudam.
- Sinais de ação que não sai do papel: o mesmo tipo de incidente volta; ações fecham lentamente; velocidade de entrega sempre vence confiabilidade; correções são superficiais.
- Ligue com orçamento de erro: estouro de orçamento reduz capacidade de mudança e deve alimentar a prioridade de ações de confiabilidade (ver [SLO e error budget](./12-slo-e-error-budget.md)).

## Quase incidentes

- Fonte: alertas disparados que um humano resolveu "sem querer", reversões bem-sucedidas, mudanças que quase foram a produção, falhas capturadas por acaso, simulações e exercícios de caos, descobertas em revisão de código ou de configuração.
- Critério para analisar: potencial de impacto alto, defesa que funcionou por sorte, padrão que se repete, falha de uma salvaguarda pretendida.
- Formato: leve, uma página, com a pergunta "o que impediu o incidente e por quanto?"; separe as defesas projetadas das que funcionaram por acaso.
- Torne fácil e seguro reportar: canal simples, sem consequência pessoal, reconhecimento público ao relator.
- Incidentes pequenos e frequentes também são dado: analisar em lote, procurando padrões, e não um a um.

## Compartilhamento e repositório de aprendizados

- Repositório central pesquisável, com metadados e tags de classe de falha (configuração, dependência, capacidade, tempo, dados, mudança manual, detecção) para análise agregada de tendências.
- Distribuição: anúncio em canal interno, revisão entre equipes, clubes de leitura (inclusive de incidentes antigos), destaque periódico de bons postmortems, relatório periódico de interrupções.
- Treinamento: reproduzir incidentes passados com papéis (o comandante original presente), para treinar plantonistas sem risco real.
- Liderança participa e dá o exemplo de linguagem sem culpa; quando um líder usa linguagem de culpa, redirecionar para fatores sistêmicos.
- Pesquisas periódicas com as equipes: a cultura apoia o trabalho? O processo gera trabalho excessivo? Que ferramentas faltam?
- Lacuna comum: o aprendizado fica na equipe afetada. Medida: contagem de leitores fora da equipe, referências em revisões de projeto e em revisões de prontidão ([prontidão para produção](./24-revisao-de-prontidao-para-producao.md)).
- Alimente o processo de [runbooks e automação](./19-runbooks-e-automacao-operacional.md), [alertas](./13-principios-de-alertas.md) e [toil](./22-toil.md) com o que o postmortem revelou.

## Postmortem público

- Propósito diferente do interno: restaurar confiança de clientes, atender obrigações contratuais ou legais, informar. Não é análise para aprender, e não deve ser tratado como tal.
- Costuma ser escrito ou aprovado por comunicação, jurídico e liderança, com apoio de quem respondeu.
- Conteúdo: o que aconteceu em linguagem sem jargão interno, impacto (janela de tempo, o que foi afetado, o que não foi), o que está sendo feito, ações de alto nível, pedido de desculpas e compromisso.
- Não inclua: nomes de pessoas, detalhes que exponham segurança, especulações, dados de outros clientes.
- Seja específico e verificável; evite explicações vagas que soem evasivas. Publique no prazo prometido durante o incidente.
- Não é substituto da análise interna: a versão pública é recorte da interna.
- Leitor crítico deve esperar que o texto público seja mais otimista que o entendimento interno. Quem escreve deve evitar a distância excessiva entre os dois.

## Checklist

**Ao planejar**

- [ ] Critérios objetivos de gatilho documentados e conhecidos de toda a engenharia.
- [ ] Modelo de documento com metadados, impacto quantificado, linha do tempo, fatores contribuintes, o que funcionou e ações.
- [ ] Papéis definidos: dono do documento, facilitador neutro, responsável por comunicação.
- [ ] Prazo-alvo de publicação e de revisão definidos.
- [ ] Repositório central pesquisável com tags de classe de falha.
- [ ] Local único para acompanhamento de ações, com revisão periódica agendada.
- [ ] Canal fácil e seguro para reportar quase incidentes.
- [ ] Separação explícita entre o postmortem e qualquer processo disciplinar.
- [ ] Patrocínio de liderança e regra de linguagem sem culpa comunicadas.
- [ ] Treinamento de facilitadores.

**Ao revisar**

- [ ] O documento nomeia pessoas como agentes de falha? Reescrever em termos de função ou sistema.
- [ ] Há "erro humano", "negligência" ou "falta de atenção" como causa final? Continuar a investigação.
- [ ] Existe causa raiz única apresentada como explicação completa?
- [ ] A linha do tempo cobre o período anterior ao gatilho e as decisões com contexto de cada uma?
- [ ] Verbos normativos e contrafactuais foram removidos ou justificados?
- [ ] O impacto tem números e fonte?
- [ ] Há o que funcionou, a sorte e as dificuldades de entendimento?
- [ ] Cada ação tem dono único, prioridade, prazo, item rastreável e estado final mensurável?
- [ ] As ações incluem controles automáticos e não só "treinar" ou "ter cuidado"?
- [ ] O texto foi revisado por pessoas de fora da equipe afetada?
- [ ] Dados de usuários finais foram removidos?
- [ ] Publicado no repositório e anunciado? Um postmortem público, se aplicável, está alinhado com o interno?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Documento termina com "causa raiz: operador executou o comando errado" | Reabrir: o que tornou o comando errado possível, plausível e não detectado? |
| Ação principal é "treinar a equipe" ou "reforçar o procedimento" | Substituir por controle que torna o erro impossível ou visível (validação, limite de segurança, confirmação automatizada) |
| Reunião gasta tempo decidindo de quem foi a falha | Interromper, lembrar a regra sem culpa, redirecionar para "como" |
| Postmortem escrito semanas depois, sem dados | Coletar dados no encerramento e fixar prazo curto de rascunho |
| Ações sem dono ou com vários donos | Um dono por ação e por documento |
| Todas as ações têm a mesma prioridade, num único item de acompanhamento | Priorizar, separar em itens individuais rastreáveis |
| Muitas ações antigas abertas, mesmos incidentes se repetindo | Revisão periódica com liderança; aceitar ou recusar riscos de modo explícito |
| Documento vira roteiro de acusação em tom emocional | Reescrever com fatos verificáveis e linguagem neutra |
| Equipes evitam abrir postmortem ou subnotificam incidentes | Revisar incentivos; remover qualquer comparação punitiva; reconhecer bons relatos |
| Só aprende a equipe afetada | Anúncio amplo, clubes de leitura, tags e análise agregada |
| Cinco porquês único como método e conclusão no quinto "porquê" | Trocar por mapa de fatores contribuintes e perguntas "como" |
| Linha do tempo só do gatilho à resolução | Estender para trás: mudanças recentes, decisões de projeto, alertas ignorados |
| Texto diz que alguém "deveria ter notado" | Descrever o que estava visível e por que o sinal competia com outros |
| Documento só descreve falhas | Acrescentar o que funcionou e onde houve sorte |
| Postmortem público idêntico ao comunicado de marketing, sem detalhe | Detalhar impacto e ações verificáveis; manter análise interna completa em paralelo |
| Quase incidentes nunca registrados | Canal simples, relatos reconhecidos, critério de análise leve |
| Liderança usa culpa em público | Redirecionar; alinhar liderança; patrocínio explícito |
| Facilitador é o responsável pelo serviço envolvido | Escolher facilitador neutro |

## Exemplo agnóstico

Modelo de registro (pseudoesquema):

```
postmortem {
  id: "PM-0142"
  dono: papel("engenharia-de-plataforma")        // um dono
  estado: "publicado"
  severidade: 2
  deteccao: "reclamacao-de-cliente"              // gatilho: falha de monitoramento
  tags: ["configuracao", "mudanca-global", "deteccao-tardia"]

  impacto {
    duracao_min: 47
    transacoes_falhas_pct: 18
    perda_de_dados: false
    esforco_equipe_horas: 31
  }

  linha_do_tempo [
    { t: "D-3 14:10", evento: "limite de conexoes reduzido por mudanca de configuracao aplicada a todas as instancias de uma vez",
      contexto: "mudanca revisada por par; ambiente de teste sem carga equivalente" },
    { t: "D0 09:02", evento: "fila de pedidos cresce; alerta de latencia nao dispara",
      contexto: "limite do alerta calibrado para trafego medio; pico de segunda-feira nao previsto" },
    { t: "D0 09:20", evento: "cliente reporta lentidao",
      decisao: { ponto: "reverter ou investigar",
                 viam: "latencia alta, sem erro explicito",
                 sabiam: "ultima implantacao de codigo foi ha 2 dias",
                 opcoes: ["reverter codigo", "escalar instancias", "investigar"],
                 objetivos_em_conflito: ["restaurar rapido", "nao piorar"] } }
  ]

  fatores_contribuintes [
    "configuracao aplicada globalmente sem implantacao gradual",
    "ambiente de teste nao reproduz carga de pico",
    "alerta baseado em media, nao em fila acumulada",
    "painel nao mostrava o limite de conexoes junto da latencia",
    "pressao de entrega no trimestre reduziu tempo para testes de carga"
  ]

  o_que_funcionou: ["reversao de configuracao levou 4 minutos depois de identificada", "comunicacao com clientes a cada 15 min"]
  sorte: ["incidente ocorreu em horario com plantonista experiente online"]

  acoes [
    { tipo: "prevenir", prioridade: "alta", dono: papel("plataforma"), prazo: "D+30",
      descricao: "toda mudanca de configuracao passa por implantacao em estagios com verificacao automatica de saude",
      criterio: "mudanca em escala completa bloqueada pela ferramenta sem estagios" },
    { tipo: "detectar", prioridade: "alta", dono: papel("observabilidade"), prazo: "D+14",
      descricao: "alerta dispara por crescimento de fila acima do limite por 5 min",
      criterio: "disparo confirmado por teste de injecao de falha em ambiente de pre-producao" },
    { tipo: "investigar", prioridade: "media", dono: papel("qualidade"), prazo: "D+45",
      descricao: "viabilidade de teste de carga com perfil de pico no ambiente de teste" }
  ]
}

// acompanhamento
para cada acao em acoes onde estado != "concluida":
    se hoje > acao.prazo:
        pauta_revisao_mensal.adicionar(acao, motivo: "atrasada")   // dono, divisao ou aceite formal de risco
```

## Referências

**Livros**

- Beyer, Jones, Petoff, Murphy (orgs.), *Site Reliability Engineering*, cap. 15 "Postmortem Culture: Learning from Failure" — https://sre.google/sre-book/postmortem-culture/ — embasa: princípios sem culpa, gatilhos, conteúdo e revisão do postmortem, práticas de cultura e compartilhamento.
- Beyer, Murphy, Rensin, Kawahara, Thorne (orgs.), *The Site Reliability Workbook*, cap. 10 "Postmortem Culture: Learning from Failure" — https://sre.google/workbook/postmortem-culture/ — embasa: modelo de documento, ações com dono e prioridade, armadilhas de cultura, exemplo de postmortem ruim e bom.
- Sidney Dekker, *The Field Guide to Understanding 'Human Error'* (3ª ed.) — https://www.routledge.com/The-Field-Guide-to-Understanding-Human-Error-3rd-Edition/Dekker/p/book/9781472439055 — embasa: visão antiga e visão nova, viés de retrospecto, erro humano como ponto de partida, conflitos de objetivos. (Aberto apenas a página da editora com descrição e sumário; o texto integral não foi lido, e as regras estão confirmadas pelas demais fontes abertas.)

**Artigos/papers**

- Richard Cook, *How Complex Systems Fail* — https://how.complexsystems.fail/ — embasa: ausência de causa raiz única, viés de retrospecto, limites de correções focadas em "erro humano", sistemas operando em modo degradado.
- John Allspaw, *The Infinite Hows (or the dangers of the Five Whys)* — https://www.kitchensoap.com/2014/11/14/the-infinite-hows-or-the-dangers-of-the-five-whys/ — embasa: crítica aos cinco porquês, perguntas "como", causas construídas, perguntas de reconstrução do contexto de decisão.
- John Allspaw (resumo de Johan Bergström), *Understanding Incidents: Three Analytical Traps* — https://www.adaptivecapacitylabs.com/2021/01/11/understanding-incidents-three-analytical-traps/ — embasa: armadilhas contrafactual, normativa e mecanicista.

**Blogs**

- Adaptive Capacity Labs, *How Learning is Different Than Fixing* — https://www.adaptivecapacitylabs.com/2020/05/06/how-learning-is-different-than-fixing/ — embasa: distinção entre aprender e consertar e o conteúdo de uma análise rica.
- Adaptive Capacity Labs, *What makes public posts about incidents different from analysis write-ups* — https://www.adaptivecapacitylabs.com/2021/08/22/what-makes-public-posts-about-incidents-different-from-analysis-write-ups/ — embasa: diferenças de propósito, público e conteúdo entre postmortem público e interno.
- Adaptive Capacity Labs, índice do blog — https://www.adaptivecapacitylabs.com/blog/ — embasa: panorama de temas (severidade negociada, reuniões de revisão com múltiplos propósitos, atuação em quase incidentes).
- Dan Luu, *Lessons learned from reading postmortems* — https://danluu.com/postmortem-lessons/ — embasa: classes recorrentes de falha (tratamento de erros, configuração, hardware, processo manual, monitoramento) e uso de análise agregada.

**Sites/guias de referência**

- Guia de melhores práticas de postmortem (PagerDuty) — https://docs.pagerduty.com/ops-guides/postmortem-best-practices — embasa: estrutura do guia e itens de template e acompanhamento.
- Mesmo guia, *A reunião de postmortem* — https://docs.pagerduty.com/ops-guides/postmortem-best-practices/postmortem-meeting — embasa: pauta, participantes, papel do facilitador, regras de sala.
- Mesmo guia, *Blameless Culture* — https://docs.pagerduty.com/ops-guides/postmortem-best-practices/blameless-postmortem — embasa: vieses e contramedidas, responsabilidade sem culpa, linguagem.
- Mesmo guia, *Analysis Questions* — https://docs.pagerduty.com/ops-guides/postmortem-best-practices/analysis-questions — embasa: perguntas por categoria (pistas, conhecimento, objetivos, avaliação, ação, ajuda, processo).
- Howie: The Post-Incident Guide — https://docs.pagerduty.com/ops-guides/howie-guide — embasa: estágios de investigação (atribuir, identificar, analisar, entrevistar, calibrar, reunir, relatar, distribuir) e foco em aprendizado.
- Repositório de postmortems públicos (Dan Luu) — https://github.com/danluu/post-mortems — embasa: classes de falha recorrentes e repositório público de aprendizados.
- Fontes sugeridas que não foram abertas (acesso negado, erro ou redirecionamento sem conteúdo): *Blameless PostMortems and a Just Culture* e *Debriefing Facilitation Guide* (Etsy), *Drift into Failure*, *Just Culture*, *Behind Human Error*, STELLA, The VOID, Learning from Incidents (site). Não são citadas como base de regras.
