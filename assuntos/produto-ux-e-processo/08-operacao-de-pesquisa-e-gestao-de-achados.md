---
assunto: produto-ux-e-processo
topico: operacao-de-pesquisa-e-gestao-de-achados
resumo: "Infraestrutura que torna a pesquisa com usuários repetível: recrutamento e triagem, painel, incentivos, consentimento, plano de pesquisa, repositório de achados rastreável até a evidência, comunicação, escolha de método e democratização com rigor."
quando_ler: "ao montar ou revisar como um time recruta participantes, registra e reutiliza achados, escolhe método de pesquisa ou deixa não especialistas conduzirem estudos"
relacionados: [produto-ux-e-processo/01-fundamentos-de-produto-e-processo, produto-ux-e-processo/02-descoberta-continua-e-mapeamento-de-oportunidades, produto-ux-e-processo/04-pesquisa-qualitativa-com-usuarios, produto-ux-e-processo/05-pesquisa-quantitativa-e-questionarios, produto-ux-e-processo/06-testes-de-usabilidade-e-avaliacao-de-interface, produto-ux-e-processo/07-prototipacao-e-validacao-de-hipoteses, produto-ux-e-processo/09-feedback-continuo-de-usuarios-em-producao, produto-ux-e-processo/19-programa-de-experimentacao-governanca-e-etica, ciclo-de-vida-dos-dados, sociotecnico, decisoes-e-documentacao]
---
# Operação de pesquisa e gestão de achados

## Conceitos

**Operação de pesquisa (ResearchOps)**: o conjunto de pessoas, mecanismos e estratégias que colocam a pesquisa com usuários em andamento e permitem que outras pessoas a consumam e ajam sobre ela. O princípio central: a pesquisa em si não escala, os sistemas em volta dela escalam. Sem operação, cada estudo reinventa recrutamento, formulário de consentimento, local de armazenamento e formato de relatório, e o conhecimento morre na pasta do estudo.

**Áreas de trabalho** (interdependentes: mexer em uma arrasta as outras):

| Área | Pergunta que responde |
|---|---|
| Recrutamento | Quem participa, de onde vem, como é triado e compensado? |
| Gestão do conhecimento | Onde os achados ficam, como são encontrados e reutilizados? |
| Onboarding e suporte | Como novas pessoas aprendem a fazer ou pedir pesquisa? |
| Ferramentas e fornecedores | O que se usa, quem paga, quem tem acesso? |
| Ética e privacidade | O que se promete ao participante e como se cumpre? |
| Dinheiro e métricas | Quanto custa e que valor entrega? |
| Gestão de programa | Quem prioriza e agenda os estudos? |
| Pessoas e habilidades | Quem sabe o quê e o que precisa aprender? |

**Plano de pesquisa**: documento curto, escrito antes do estudo, que fixa: decisão que a pesquisa vai informar, perguntas de pesquisa, método e justificativa, perfil de participantes e critérios de triagem, número de sessões, cronograma, responsáveis, plano de consentimento e dados, e como os resultados serão comunicados. É o contrato entre quem pede e quem faz.

**Triagem (screener)**: questionário curto que decide quem entra no estudo, com critérios de inclusão (atributos comportamentais e de contexto que a pergunta de pesquisa exige) e de exclusão (atributos que introduzem viés ou ruído, como trabalhar na própria área do produto).

**Painel de usuários**: base de pessoas que concordaram em ser convidadas para estudos. Reduz o custo de recrutar, mas tem viés próprio: são pessoas já ligadas ao produto, mais engajadas e mais benevolentes.

**Consentimento informado**: troca de informação em duas vias. O pesquisador explica o que a participação envolve e suas consequências; o participante entende e decide de forma voluntária. O formulário é o registro dessa troca, não a troca em si.

**Achado atômico (nugget)**: unidade mínima e imutável de conhecimento de pesquisa: uma observação, a evidência que a sustenta e etiquetas para busca. Na cadeia de Pidcock: experimento (estudo) → fato → insight → recomendação. Fatos não contêm interpretação; insights agregam fatos; recomendações são ações possíveis. A confiança em um insight cresce com o número de fatos independentes que o sustentam, e um fato novo pode refutá-lo.

**Repositório de pesquisa**: sistema que guarda estudos, dados brutos, achados e relatórios, com taxonomia comum, controle de acesso e vínculo entre achado e evidência. Não substitui o relatório: o relatório guarda contexto (tipo de estudo, limitações, vieses) que o achado isolado não carrega.

**Democratização**: tornar possível que quem não é pesquisador de formação (designer, engenheiro, gerente de produto) conduza pesquisa. Diferencie o pesquisador profissional da pessoa que faz pesquisa como parte de outro papel. O que se democratiza deve ser calibrado por risco e complexidade, não aberto indistintamente.

**Escolha de método** usa três dimensões:

- atitudinal (o que as pessoas dizem) × comportamental (o que fazem);
- qualitativo (por quê, como corrigir) × quantitativo (quantos, quanto);
- contexto de uso: uso natural, uso roteirizado, uso parcial do produto (protótipo, ordenação de cartões) ou sem uso do produto.

E pelo estágio: estratégia (generativo: descobrir direção), design (formativo: melhorar usabilidade), lançamento e avaliação (somativo: medir desempenho).

## Regras

1. **DEVE** escrever o plano de pesquisa antes de recrutar, começando pela decisão que o estudo informa. Porque: pesquisa sem decisão associada produz relatório que ninguém usa e define mal quem recrutar.
2. **DEVE** derivar o perfil de recrutamento da pergunta de pesquisa, com critérios de inclusão e exclusão explícitos e revisados pelo time. Porque: amostra errada invalida o estudo, por mais rigoroso que o método seja.
3. **DEVE** triar por comportamento passado e contexto real, não por intenção futura. Porque: pessoas são notoriamente ruins em prever o próprio comportamento.
4. **DEVE** esconder a intenção da triagem: sem perguntas de sim/não óbvias, com opções plausíveis em múltipla escolha, do geral para o específico, e ao menos uma pergunta aberta como sinal de engajamento. Porque: candidato motivado por incentivo adivinha a resposta que o qualifica.
5. **DEVE** testar o screener antes de publicá-lo (erro de texto, lógica de salto, ambiguidade). Porque: erro descoberto depois das sessões custa o estudo inteiro.
6. **DEVERIA** combinar canais de recrutamento (painel próprio, agência ou plataforma, parceiros, abordagem no contexto de uso) e registrar o canal de cada participante. Porque: todo canal exclui alguém e o viés só pode ser ponderado se for conhecido.
7. **DEVERIA** incluir deliberadamente pessoas com deficiência, baixa familiaridade tecnológica e não usuários que poderiam usar o produto. Porque: painéis voluntários concentram pessoas muito habituadas à tecnologia.
8. **DEVE** limitar a frequência de convite e a reutilização de participantes, salvo em estudos longitudinais. Porque: participantes recorrentes ficam treinados no processo e distorcem resultados; público pequeno é esgotado por excesso de pesquisa.
9. **DEVE** pagar incentivo proporcional ao tempo e ao perfil, deixar claro que não depende do desempenho e entregá-lo no início da sessão ou independentemente da conclusão. Porque: incentivo condicionado a resultado enviesa respostas e viola a voluntariedade.
10. **DEVE** obter consentimento informado antes de qualquer coleta e guardá-lo associado aos dados a que se refere (por data, rodada e identificador do participante). Porque: sem prova ligada ao dado, não se sabe o que se pode fazer com ele.
11. **DEVE** informar no consentimento: quem pesquisa e para quê (sem revelar hipóteses), atividades e duração, voluntariedade e direito de desistir a qualquer momento, quais dados são coletados, gravação, quem observa, quem os processa (inclusive terceiros como transcrição), onde ficam, por quanto tempo, com quem são compartilhados e como pedir exclusão. Porque: o consentimento só é informado se cobre todos os aspectos relevantes.
12. **DEVE** separar o consentimento de gravação (áudio, vídeo) do consentimento de participação. Porque: o participante pode aceitar participar e recusar ser gravado.
13. **EVITAR** consentimento "guarda-chuva" para estudos futuros indefinidos. Porque: perde especificidade e não é informado.
14. **DEVE** tratar menores e pessoas sem capacidade plena exigindo consentimento do responsável além do assentimento do participante. Porque: não podem consentir sozinhos.
15. **DEVE** parar a sessão e descartar os dados, inclusive cópias derivadas e as entregues a terceiros, se o participante retirar o consentimento, e repetir o lembrete de desistência no início e no fim. Porque: a retirada só é real se for fácil e respeitada.
16. **DEVERIA** coletar o mínimo de dados pessoais necessário para gerenciar a participação, separar a identidade do participante do conteúdo dos achados e compartilhar apenas com quem precisa. Porque: o achado raramente precisa do nome; reduzir identificação reduz risco. Retenção e direitos do titular seguem a política geral em [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/).
17. **DEVE** registrar cada achado como unidade com observação, evidência (trecho de vídeo, áudio, captura ou texto) e etiquetas, com link para o estudo de origem. Porque: achado sem evidência não pode ser verificado nem reavaliado.
18. **DEVE** manter fato separado de interpretação: fatos são observações sem opinião; interpretação vive no insight, que referencia os fatos. Porque: misturar impede refutar um insight com dado novo.
19. **DEVE** definir a taxonomia de etiquetas antes de popular o repositório e revisá-la periodicamente. Porque: etiqueta livre gera sinônimos e busca inútil; taxonomia rígida demais envelhece.
20. **DEVE** manter o relatório do estudo junto dos achados, com método, amostra, limitações e vieses. Porque: achado isolado pode ser mal interpretado e usado fora do contexto em que vale.
21. **DEVERIA** versionar achados em vez de apagá-los e marcar insights refutados ou superados. Porque: conhecimento obsoleto citado como atual causa decisão errada.
22. **DEVE** comunicar resultados por mais de um canal e em formato curto orientado à decisão (o que mudar, evidência, confiança), com acesso aos dados brutos para quem quiser verificar. Porque: pesquisa que não influencia decisão não paga o custo.
23. **DEVE** escolher o método pela pergunta e pelo estágio, não por preferência da equipe. Porque: método errado responde com confiança a outra pergunta.
24. **DEVE** definir, ao democratizar, o que não especialistas podem conduzir, o treinamento exigido, os modelos obrigatórios, o ponto de revisão e quem apoia. Porque: pesquisa mal feita leva a design ruim e erode a confiança na pesquisa.
25. **DEVERIA** reservar pesquisadores experientes para escolha de método, definição de perguntas e estudos quantitativos ou complexos, e delegar estudos táticos e de baixo risco. Porque: concentra a expertise onde o erro custa mais.
26. **EVITAR** começar a operação por ferramenta. Porque: sem estratégia e processo, a ferramenta automatiza o caos. Comece por projetos pequenos e focados, ligados a objetivos de negócio.
27. **DEVE** registrar o destino de cada cópia de evidência que sai do repositório (relatório, apresentação, clipe, ferramenta de terceiro). Porque: a retirada de consentimento só alcança as cópias conhecidas; a propagação segue [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa descobrir direção, necessidades, contexto (estágio de estratégia) | Métodos generativos: entrevistas, estudos de campo, diários, investigação contextual (ver [pesquisa qualitativa](./04-pesquisa-qualitativa-com-usuarios.md)) | Se já há direção, vá para formativos |
| Precisa melhorar usabilidade de algo existente ou protótipo | Teste de usabilidade moderado ou não moderado, ordenação de cartões, teste de árvore (ver [usabilidade](./06-testes-de-usabilidade-e-avaliacao-de-interface.md)) | Se a dúvida é de valor e não de uso, teste de conceito ([protótipos](./07-prototipacao-e-validacao-de-hipoteses.md)) |
| Pergunta é "por quê" ou "como corrigir" | Método qualitativo e comportamental | Se é "quantos" ou "quanto", quantitativo ([quantitativa](./05-pesquisa-quantitativa-e-questionarios.md)) |
| Precisa medir evolução ou comparar com concorrente | Benchmark de usabilidade, métricas de uso, teste A/B ([experimentação](./14-fundamentos-de-experimentacao-e-testes-a-b.md)) | Sem instrumentação prévia, comece instrumentando |
| Público é geral e o prazo é curto | Plataforma automatizada ou agência | Público especializado: parceiros, comunidades, agência especializada |
| Há painel próprio com consentimento para contato | Use para estudos de usuários existentes, com rodízio e limite de convites | Para novos usuários ou não usuários, recrute fora do painel |
| Estudo de pesquisador e participante tem relação pessoal ou comercial | Use moderador sem vínculo ou reforce que críticas são bem-vindas | Aceite o viés e registre-o no relatório |
| Participante é menor ou vulnerável | Consentimento do responsável mais assentimento | Se não houver como obter, não recrute |
| Estudo exige dado sensível ou gravação de vídeo com rosto | Consentimento específico, acesso restrito, prazo curto de retenção | Se dispensável, não grave |
| Teste A/B ou análise de uso rotineiro sem contato direto | Aviso na política de uso; o consentimento *de pesquisa* (ético) geralmente é dispensável. A base legal do tratamento continua obrigatória: registrar qual hipótese se aplica, respeitar a recusa de rastreamento na atribuição e na coleta, e conferir a regra do mercado atendido para identificadores no aparelho. Ver [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados.md) e [segurança por design](../seguranca-por-design/) | Se há contato direto ou dado adicional, consentimento |
| Repositório tem poucos estudos isolados | Pasta padronizada com índice, plano e relatório por estudo | Muitos estudos, times e canais: repositório com achados atômicos e taxonomia |
| Pergunta é tática e de baixo risco | Não especialista conduz, com modelo e revisão | Pergunta estratégica, de método ou quantitativa: pesquisador conduz ou orienta de perto |
| Time sem pesquisador | Treino, modelos, regras de uso do acesso a participantes e apoio externo pontual | Com pesquisadores: horário de atendimento e revisão |

> Nota (posição minoritária): atomic research é criticado por simplificar demais e perder contexto, por exigir esforço de etiquetagem que desacelera o time, por não acomodar bem dados quantitativos e por só compensar em organizações com muitos estudos. Adote a posição dominante (achado atômico ligado a estudo e evidência), mas mantenha os relatórios e escale a granularidade com o volume de pesquisa.

> Nota (posição minoritária): parte da comunidade defende que pesquisa é "esporte de equipe" sem dono, e que a pergunta "quem é dono da pesquisa" deve ser abandonada. A posição dominante em operação mantém profissionais treinados responsáveis por método e qualidade, com participação ampla.

> Nota (divergência sobre tamanho de amostra): a orientação de 4 a 8 participantes por rodada vale para estudos qualitativos de usabilidade e entrevistas; o número muda com o método e com a variabilidade do público. Para estudos quantitativos, calcule a amostra pela precisão desejada.

## Checklist

**Ao planejar**

- [ ] Existe uma decisão concreta que o estudo vai informar, e quem a toma.
- [ ] Método escolhido pelas três dimensões e pelo estágio, com justificativa curta.
- [ ] Perfil de participantes com critérios de inclusão e exclusão, derivados da pergunta.
- [ ] Screener sem intenção óbvia, com comportamento passado, funil geral → específico, pergunta aberta e piloto feito.
- [ ] Canais de recrutamento escolhidos e viés de cada um anotado.
- [ ] Inclusão de perfis sub-representados considerada, com prazo para acessibilidade.
- [ ] Incentivo definido, desvinculado do desempenho, com forma de entrega segura.
- [ ] Prazos de recrutamento realistas e plano para faltas.
- [ ] Folha de informação enviada junto do convite, em linguagem simples.
- [ ] Formulário de consentimento com gravação separada, retenção, acesso, terceiros e direito de desistir.
- [ ] Caso de menor ou vulnerável tratado.
- [ ] Local de guarda dos dados brutos e dos achados definido, com controle de acesso.
- [ ] Plano de comunicação: público, formato, canal, data.
- [ ] Se conduzido por não especialista: treinamento concluído, modelo usado, revisor definido.

**Ao revisar**

- [ ] A amostra realizada corresponde ao perfil planejado, e desvios estão registrados.
- [ ] Todo participante tem prova de consentimento ligada aos seus dados.
- [ ] Dados de quem retirou o consentimento foram descartados, com cópias derivadas removidas e confirmação de cada terceiro.
- [ ] Cada achado tem evidência e estudo de origem.
- [ ] Fatos não carregam interpretação; insights citam os fatos.
- [ ] Etiquetas seguem a taxonomia; duplicatas e sinônimos tratados.
- [ ] Relatório inclui método, amostra, limitações e vieses.
- [ ] Insights contraditos por dados novos foram marcados.
- [ ] Resultados chegaram a quem decide, por mais de um canal.
- [ ] Decisões posteriores citam achados do repositório.
- [ ] Indicadores da operação acompanhados: tempo para recrutar, taxa de falta, estudos que influenciaram decisão, reutilização de achados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Estudo começa pelo recrutamento, sem pergunta nem decisão | Exigir plano de pesquisa com a decisão antes de aprovar |
| Screener de perguntas sim/não sobre o próprio produto | Reescrever com múltipla escolha plausível e comportamento passado |
| Mesmos poucos participantes em todo estudo | Limite de frequência e rodízio; recrutar fora do painel |
| Só se recruta no painel de clientes engajados | Misturar canais e incluir não usuários |
| Participantes "profissionais" respondem depressa e agradam | Revisar respostas abertas, rejeitar padrão suspeito, evitar critérios supérfluos |
| Incentivo pago só a quem "foi bem" | Pagar a participação, independentemente do desempenho |
| Consentimento genérico para qualquer uso futuro | Consentimento por estudo, com finalidade e retenção específicas |
| Consentimento em arquivo solto, sem vínculo ao dado | Guardar junto do dado e com identificador de rodada |
| Gravações e planilhas com nomes em pasta aberta | Separar identidade do conteúdo; restringir acesso; definir prazo de exclusão |
| Relatório em apresentação que ninguém acha seis meses depois | Repositório com índice, etiquetas e busca |
| Achado sem link para a evidência | Exigir trecho, captura ou texto de suporte |
| Insight com opinião disfarçada de fato | Separar camadas: fato → insight → recomendação |
| Etiquetas livres: "login", "Login", "entrar" | Taxonomia controlada com revisão periódica |
| Repositório vira cemitério de dados antigos | Responsável por curadoria; marcar obsoleto; revisar |
| Mesmo método para toda pergunta (sempre entrevista ou sempre pesquisa) | Escolher pelas dimensões e pelo estágio |
| Focus group usado para avaliar usabilidade | Observar tarefas individuais |
| Todos podem pesquisar com qualquer participante, sem registro | Ponto de controle de pedidos, treino, modelos e revisão |
| Pesquisador experiente gasta tempo em estudos triviais enquanto estratégicos ficam sem cobertura | Delegar táticos; reservar profissional para o complexo |
| Ferramenta comprada antes de existir processo | Mapear áreas, começar por projeto pequeno, depois escolher ferramenta |
| Resultado enviado só por e-mail longo | Resumo curto, múltiplos canais, link para detalhe |

## Exemplo agnóstico

Esquema neutro de repositório e de pedido de estudo.

```text
Estudo
  id, titulo, decisao_que_informa, perguntas[], metodo, estagio
  periodo, responsavel, revisor
  plano_ref, relatorio_ref, limitacoes[], vieses_conhecidos[]
  canais_recrutamento[]            # onde cada participante foi recrutado

Participante                        # acesso restrito, separado do conteudo
  id_participante, contato, canal, perfil_triagem
  incentivo_pago(bool), ultima_participacao

Consentimento
  id, id_participante, estudo_id, data
  aceitou_participar, aceitou_audio, aceitou_video
  prazo_retencao, terceiros_processadores[], forma_prova   # assinatura, e-mail, verbal gravado
  retirado_em (nulo se ativo)

Evidencia
  id, estudo_id, tipo (video|audio|captura|texto), trecho_inicio, trecho_fim, uri
  id_participante_pseudonimo                                   # sem nome
  copias[] (destino, responsavel, data)                        # relatorio, clipe, ferramenta de terceiro

Fato                                 # imutavel; sem interpretacao
  id, estudo_id, evidencia_id, observacao, etiquetas[]

Insight                              # interpretacao; cita fatos
  id, enunciado, fatos[], confianca, status (ativo|refutado|superado)

Recomendacao
  id, insight_ids[], acao_proposta, decisao_ligada, status

Etiqueta
  id, nome, categoria (procedural|demografica|experiencia|negocio|jornada), sinonimos[]

# Rotina de pedido de pesquisa (ponto de controle, nao bloqueio)
funcao aprovarPedido(pedido):
    exige pedido.decisao e pedido.perguntas
    se pedido.conduzido_por_nao_especialista:
        exige treinamento_concluido(pedido.solicitante) e usa_modelo(pedido.plano)
        exige revisor
    se pedido.metodo nao compativel com (pergunta, estagio): devolve com sugestao
    se participantes_convidados_recentemente(pedido.perfil) > limite: sugere outro canal
    exige consentimento_modelo(pedido) com audio e video separados
    retorna aprovado com agendamento

# Rotina de retirada de consentimento
funcao retirarConsentimento(id_participante, estudo_id):
    marcar consentimento.retirado_em = agora
    abrir pedido de eliminacao com uma sub-tarefa por copia        # ver ciclo-de-vida-dos-dados/07
    para cada terceiro em consentimento.terceiros_processadores:
        pedir eliminacao; registrar a confirmacao
    para cada copia em evidencias do participante no estudo:
        remover, ou trocar por versao sem o participante
    para cada fato apoiado nessas evidencias:
        se a observacao tem citacao literal ou detalhe que identifica: reescrever sem isso ou eliminar
        se nao restou outra evidencia: marcar "sem evidencia"
    descartar dados brutos, evidencias e anotacoes ligadas ao participante no estudo
    backups: deixar expirar e reaplicar a eliminacao apos restore
    concluir so quando todas as sub-tarefas confirmarem; registrar a retirada sem guardar o conteudo
```

## Referências

**Livros**

- Erika Hall, *Just Enough Research*, 2ª ed., A Book Apart, 2019 — https://abookapart.com/products/just-enough-research — embasa: escopo do livro (planejamento do processo de pesquisa, entrevistas com stakeholders e usuários, testes rápidos, evitar focus groups, viés). A página oficial foi aberta, mas o texto dos capítulos não; (não aberto: citado por conhecimento consolidado) o capítulo de planejamento e a ênfase em decisão antes do método, confirmados por NN/g e pelos demais guias abaixo.
- Kate Towsey, *Research That Scales: The Research Operations Handbook*, Rosenfeld Media, 2024 — https://www.nngroup.com/articles/researchops-kate-towsey/ — embasa: definição de ResearchOps, as oito áreas, "pesquisa não escala, sistemas escalam" e começar por projetos pequenos. (não aberto: citado por conhecimento consolidado) o texto do livro; a página da editora devolveu acesso negado e as informações vêm da entrevista da autora publicada pela NN/g.
- Elizabeth Goodman, Mike Kuniavsky e Andrea Moed, *Observing the User Experience*, 2ª ed. (não aberto: citado por conhecimento consolidado) — capítulos sobre plano de pesquisa, recrutamento e ética; sem URL aberta — embasa: estrutura do plano de pesquisa; confirmada por NN/g e GOV.UK.

**Artigos/papers**

- Christian Rohrer, "When to Use Which User-Experience Research Methods", Nielsen Norman Group — https://www.nngroup.com/articles/which-ux-research-methods/ — embasa: as três dimensões e os métodos por estágio (estratégia, design, lançamento e avaliação).
- Nielsen Norman Group, "Informed Consent in UX Research" — https://nngroup.com/articles/informed-consent — embasa: conteúdo do formulário, gravação separada, dados pessoais, desistência, menores, exceção para testes A/B, consentimento guarda-chuva.
- Nielsen Norman Group, "Screening Participants" — https://www.nngroup.com/articles/screening-participants/ — embasa: triagem por comportamento passado, evitar sim/não, funil, critérios de inclusão e exclusão, participantes profissionais, piloto do screener.
- Nielsen Norman Group, "Recruiting and Screening Research Candidates" — https://www.nngroup.com/articles/recruiting-screening-research-candidates — embasa: fontes de recrutamento e seus vieses, painel interno e viés de confirmação, incentivos.
- Nielsen Norman Group, "Democratize User Research" — https://www.nngroup.com/articles/democratize-user-research/ — embasa: benefícios, riscos e papéis na democratização; treinamento e revisão. Observação: o artigo não é de Tomer Sharon; o texto "Democratizing UX" sugerido não foi encontrado na URL tentada (404).

**Blogs**

- User Interviews, "Atomic Research Nuggets", UX Research Field Guide — https://www.userinterviews.com/ux-research-field-guide-chapter/atomic-research-nuggets — embasa: nugget (observação, evidência, tags), cadeia experimento → fato → insight → recomendação, taxonomia, armadilhas.
- dscout, transcrição do painel sobre democratização da pesquisa — https://dscout.com/people-nerds/democratize-research-panel — embasa: ponto de controle de pedidos, treino por etapas, horário de atendimento, modelos padronizados, delimitação de escopo.

**Sites/guias de referência**

- GOV.UK Service Manual, "Getting users' consent for research" — https://www.gov.uk/service-manual/user-research/getting-users-consent-for-research — embasa: folha de informação, prova de consentimento ligada ao dado, retirada, quem processa os dados.
- GOV.UK Service Manual, "Find user research participants" — https://www.gov.uk/service-manual/user-research/find-user-research-participants — embasa: fontes de participantes, incentivos, inclusão, viés, 4 a 8 participantes por rodada, minimização de dados.
- Lei 13.709/2018 (LGPD), arts. 7º, 10, 18 (§ 6º) e 37 — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm — embasa: todo tratamento exige uma hipótese legal, com registro das operações, e a eliminação é comunicada a quem recebeu os dados.
- ResearchOps Community — https://researchops.community — embasa: definição de ResearchOps como pessoas, mecanismos e estratégias, e recursos da comunidade (repositórios, toolkit).
