---
assunto: sociotecnico
topico: etica-e-responsabilidade-profissional
resumo: "Deveres de quem constrói software perante público, usuários, cliente e empregador; como objetar, escalar, recusar e denunciar; lições de falhas com dano; como inserir perguntas éticas nos rituais de projeto e revisão."
quando_ler: "ao receber demanda que pode prejudicar usuários ou terceiros; ao desenhar rituais de revisão de projeto, release e incidente; ao decidir se e como escalar, recusar ou denunciar; ao avaliar risco de um sistema de alto impacto"
relacionados: [sociotecnico/01-fundamentos-de-sistemas-sociotecnicos, sociotecnico/10-papeis-de-lideranca-tecnica, sociotecnico/11-cultura-de-engenharia-e-seguranca-psicologica, sociotecnico/19-avaliacao-de-impacto-e-danos, sociotecnico/20-vies-e-discriminacao-em-sistemas-de-software, sociotecnico/21-padroes-enganosos-e-design-manipulativo, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos, seguranca-por-design, decisoes-e-documentacao, ia-como-componente]
---
# Ética de software e responsabilidade profissional

## Conceitos

**Ética profissional de software** é o conjunto de deveres que decorrem do fato de que quem constrói sistemas detém conhecimento e poder que terceiros não têm: usuários e público não conseguem auditar o que o software faz, nem os riscos que ele carrega. O código de ética substitui a verificação que o público não pode fazer por um compromisso de conduta. O princípio central dos códigos de referência é que o **bem público é sempre a consideração primária**; quando deveres entram em conflito, ele desempata.

**Códigos de ética de referência.** Dois documentos dominam: o código de ética e conduta profissional de uma grande associação de computação (revisão de 2018) e o código de ética e prática profissional de engenharia de software, conjunto de associações de computação e engenharia (8 princípios: Público, Cliente e Empregador, Produto, Julgamento, Gestão, Profissão, Colegas, Si mesmo). Ambos tratam o texto como base de julgamento, não como algoritmo: vários princípios podem se aplicar ao mesmo caso, e a decisão exige ponderação. Estrutura do primeiro, útil como mapa:

| Bloco | Conteúdo |
|---|---|
| Princípios gerais (1.x) | contribuir para o bem-estar; evitar dano; ser honesto; ser justo e não discriminar; respeitar o trabalho criativo; respeitar privacidade; honrar confidencialidade |
| Responsabilidades profissionais (2.x) | qualidade; competência; respeitar regras (e contestar as antiéticas); revisão por pares; avaliação completa de sistemas e riscos; trabalhar só na área de competência; transparência pública; acesso só quando autorizado; segurança robusta e usável |
| Liderança (3.x) | bem público como preocupação central; responsabilidade social da organização; políticas coerentes com o código; cuidado ao modificar ou aposentar sistemas; cuidado extra com sistemas que viram infraestrutura |
| Conformidade (4.x) | respeitar o código; agir diante de violações, começando, quando razoável, por expressar a preocupação a quem a viola |

**Definição operacional de dano.** Consequência negativa, especialmente quando significativa e injusta: lesão física ou mental injustificada, destruição ou divulgação indevida de informação, dano a propriedade, reputação ou ambiente. Dano **não intencional** também gera dever: quem o causou deve desfazê-lo ou mitigá-lo. Dano **intencional** como parte do sistema exige justificativa ética explícita. Em ambos os casos, minimizar.

**Responsabilidade individual versus organizacional.** Acidentes graves quase nunca têm causa única individual. A análise de falhas com dano mostra combinação de requisitos defeituosos, processo de engenharia fraco, cultura que desconsidera sinais, resposta defensiva a relatos de usuários e supervisão insuficiente. Daí duas consequências: (1) culpar o último operador ou o autor do último erro é diagnóstico pobre; (2) isso **não dilui** o dever individual: cada profissional responde por avaliar riscos, relatar sinais e recusar o que sabe ser danoso. Quem projeta processos (liderança, formal ou informal) tem responsabilidade elevada.

**Artefatos carregam política.** Decisões de projeto podem ordenar a vida social: favorecer, excluir ou submeter grupos, por escolha deliberada ou por negligência (acessibilidade ausente é exclusão por omissão). A flexibilidade de projeto é maior no começo e endurece com investimento e hábito; por isso a pergunta ética deve entrar cedo. Detalhes de avaliação de impacto em [19](./19-avaliacao-de-impacto-e-danos.md), viés em [20](./20-vies-e-discriminacao-em-sistemas-de-software.md) e manipulação em [21](./21-padroes-enganosos-e-design-manipulativo.md).

**Desvanecimento ético (ethical fading).** Quando a atenção está em prazo, meta técnica, receita ou lealdade ao time, a dimensão ética do problema deixa de ser percebida: o problema passa a ser descrito só em termos técnicos ou de negócio. Incentivos altos e baixa chance de detecção agravam. O remédio é estrutural: nomear a dimensão ética em rituais, não depender de heroísmo.

**Falhas clássicas com dano, lições para o projeto.**

| Caso (genérico) | O que aconteceu | Lição de projeto |
|---|---|---|
| Equipamento médico de radioterapia controlado por software, anos 1980 | Sobredoses fatais e graves. Condição de corrida em entrada de dados; a versão anterior tinha as mesmas falhas de software, mas intertravamentos de hardware limitavam o efeito, e a nova versão os removeu. O fabricante negou a possibilidade de erro e tratou cada relato isoladamente | Segurança é propriedade do sistema todo, não do software; não confiar em software como única barreira; reuso não garante segurança em novo contexto; registrar decisões de projeto; trilha de auditoria desde o início; levar relatos de usuários a sério; falha só reproduzível sob condições raras (edição rápida) ainda é falha |
| Fraude de testes regulatórios por software que detecta o teste e muda o comportamento | Engenheiros implementaram o recurso por anos; muitos sabiam, ninguém denunciou; engenheiro foi condenado criminalmente | Dano intencional é dever de recusa; "ordem do chefe" não exime; desvanecimento ético e pressão de meta; testes que podem ser burlados convidam à burla; cultura sem canal seguro para objeção |

## Regras

1. **DEVE** tratar o bem público como critério de desempate quando deveres conflitam (cliente, empregador, prazo, usuário). Porque: é o princípio primário em ambos os códigos de referência; lealdade ao empregador é limitada por ele.
2. **DEVE** avaliar de forma objetiva e completa o sistema, seus impactos e seus riscos, e reportar às partes apropriadas qualquer questão com potencial de risco maior. Porque: o profissional está em posição de confiança e é o único que enxerga certos riscos; omitir é violação do dever de avaliação.
3. **DEVE** relatar sinais de risco de dano de que tiver conhecimento, e, se os responsáveis não agirem, considerar escalar para fora da cadeia imediata (e, em último caso, para fora da organização). Porque: o dever de relatar é adicional ao de evitar dano; o código admite denúncia quando a liderança não age.
4. **DEVE** avaliar o risco e a justificativa antes de denunciar. Porque: relato caprichoso ou mal fundamentado também causa dano; fatos verificados protegem o denunciante e os afetados.
5. **DEVE** ser honesto sobre capacidades, limitações, problemas conhecidos e competência própria; nunca fabricar, falsificar ou apresentar dado de forma enganosa. Porque: sem honestidade as demais avaliações de risco perdem valor.
6. **DEVE** recusar construir, ou parar de construir, funcionalidade cujo dano é deliberado e injustificável (burlar fiscalização, enganar o usuário em prejuízo dele, vigilância ilegítima). Porque: "seguir ordens" não transfere a responsabilidade; o dano intencional exige justificativa que não existe.
7. **DEVE** declarar a ausência de competência para a tarefa assim que identificada, e deixar o cliente ou empregador decidir entre capacitar, substituir ou abandonar. Porque: trabalho fora da competência é fonte clássica de dano em sistemas críticos.
8. **DEVE** respeitar regras legais e internas, mas contestar por canais existentes as que sejam antiéticas antes de violá-las; quem viola assume as consequências. Porque: legalidade não esgota a ética, e desobediência sem tentativa de canal enfraquece a posição do profissional.
9. **DEVE** analisar efeitos de agregação de dados e propriedades emergentes, e reavaliar risco com frequência em sistemas cujo comportamento futuro não é previsível; sem reavaliação, não implantar. Porque: danos grandes costumam vir da interação e da escala, não do componente isolado.
10. **DEVE** tratar sistemas que viram infraestrutura (saúde, finanças, transporte, governo) com padrão de cuidado elevado e monitorar o nível de integração na sociedade. Porque: a responsabilidade cresce com a dependência.
11. **DEVERIA** registrar por escrito preocupações éticas, a quem foram levadas, a resposta e a decisão final. Porque: protege o profissional, cria memória organizacional e permite auditoria.
12. **DEVERIA** primeiro expressar a preocupação diretamente à pessoa ou equipe responsável, quando razoável e seguro. Porque: muitos casos se resolvem por esclarecimento; é também o passo previsto no dever de conformidade.
13. **DEVERIA** separar fato, inferência e opinião ao levantar objeção, e propor alternativa que atenda ao objetivo legítimo da demanda. Porque: objeção com fatos e alternativa é mais difícil de descartar e preserva a relação.
14. **DEVERIA** colocar perguntas éticas em rituais já existentes (refinamento, revisão de projeto, checklist de release, revisão pós-incidente) em vez de criar comitê paralelo. Porque: ritual existente sobrevive à pressão de prazo; comitê isolado vira burocracia.
15. **DEVERIA** pesar a posição dos menos favorecidos quando interesses de grupos conflitam, e projetar para inclusão e acessibilidade. Porque: o código trata falha de inclusão como possível discriminação.
16. **DEVERIA** quem lidera tornar a objeção segura e recompensada (política clara, canal sem retaliação, respostas rastreáveis). Porque: o silêncio de quem sabia é o padrão de quase toda falha organizacional com dano; ver [11](./11-cultura-de-engenharia-e-seguranca-psicologica.md) e [10](./10-papeis-de-lideranca-tecnica.md).
17. **EVITAR** tratar o último erro individual como causa raiz de um incidente com dano. Porque: leva a corrigir sintomas, repete o acidente e pune quem relata.
18. **EVITAR** tratar conformidade com lei, contrato ou teste como equivalente a segurança ou a ética. Porque: ter cumprido a norma induz excesso de confiança; normas têm lacunas e podem ser burladas.
19. **EVITAR** assumir que software já usado por muito tempo é seguro, ou que reuso transfere segurança. Porque: a ausência de falha anterior pode ter dependido de barreiras que o novo contexto não tem.
20. **EVITAR** esconder relatos de usuários ou reguladores, ou responder de forma defensiva e adversarial. Porque: o ocultamento prolonga o dano e destrói a confiança de longo prazo.
21. **EVITAR** priorizar usabilidade em detrimento de salvaguardas críticas sem análise de risco explícita. Porque: conveniência que remove confirmação ou verificação já causou dano grave.

Escopo vizinho (apenas ponteiro): IA responsável em [ia-como-componente](../ia-como-componente/); privacidade e proteção de dados em [seguranca-por-design](../seguranca-por-design/) e [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/); licenças de código aberto em [planejamento-e-requisitos](../planejamento-e-requisitos/); sustentabilidade e carbono em [custo-e-eficiencia](../custo-e-eficiencia/).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Demanda pode causar dano ao usuário ou público, mas há dúvida de fato | Levantar fatos, quem é afetado e alternativas; pedir à pessoa responsável os dados que faltam; registrar | Se o fato é claro e o dano grave, ir direto ao passo seguinte |
| Dano é claro, reversível e há alternativa que atende ao objetivo legítimo | Objetar por escrito, propor a alternativa, pedir decisão explícita | Se não houver alternativa, escalar |
| Objeção ao responsável direto não resolve | Escalar na cadeia: gestor, liderança técnica, jurídico/conformidade, função de risco ou segurança, ouvidoria interna | Se a cadeia é parte do problema, usar canal independente (conformidade, comitê de auditoria, ouvidoria) |
| Canais internos esgotados ou capturados e dano grave e iminente a terceiros | Considerar denúncia a autoridade ou regulador, com fatos verificados, mínima divulgação necessária e orientação jurídica | Se o risco for moderado, continuar escalando e documentar |
| Pedem para implementar dano deliberado ou enganoso (burla de fiscalização, mentira ao usuário) | Recusar, explicar o porquê por escrito, escalar | Aceitar apenas se houver justificativa ética defensável e transparente, o que raramente existe |
| Falta competência para a tarefa | Declarar; propor capacitação, reforço ou substituição | Se pressionado a prosseguir mesmo assim, tratar como risco a escalar |
| Regra interna ou externa é antiética | Contestar por canais existentes; avaliar consequências | Se violar, assumir a responsabilidade e registrar o motivo |
| Sistema com comportamento futuro imprevisível (aprende, adapta) | Reavaliar risco com frequência definida; critérios de parada | Sem reavaliação possível, não implantar |
| Sistema passa a ser infraestrutura de fato | Elevar padrão de cuidado, monitorar adoção, política de acesso justo, plano de descontinuação cuidadoso | Se o padrão de cuidado não existe, ajudar a criá-lo |
| Há tempo para decidir e o caso é ambíguo | Aplicar roteiro de decisão (seção Exemplo) e a pergunta "explicaria isso ao público ou a alguém que respeito?" | Em urgência, agir pela regra mais conservadora para o público e documentar |

> Nota (posição minoritária): parte da literatura de ética aplicada defende denúncia externa com limiares mais baixos (dever mais forte de expor o dano); outra parte enfatiza lealdade ao empregador e limites estreitos para a denúncia, com canais internos esgotados primeiro. A posição dominante dos códigos de referência é intermediária: dever de relatar, denúncia admissível quando a liderança não age, com avaliação cuidadosa antes. A proteção legal ao denunciante varia por jurisdição e deve ser verificada antes de agir.

> Nota (posição minoritária): alguns autores de segurança de sistemas argumentam que a ênfase no indivíduo é, em si, parte do problema, e que a ação ética mais eficaz é mudar o processo e a estrutura de controle, não apelar à consciência de cada um. Ambas as leituras são compatíveis: este tópico prescreve dever individual mais mecanismos estruturais.

## Checklist

**Ao planejar**

- [ ] Quem são todos os afetados (usuários, não usuários, grupos vulneráveis) e o que pode dar errado para cada um?
- [ ] Há dano deliberado, enganoso ou discriminatório no escopo? Se sim, há justificativa explícita e revisada?
- [ ] O sistema pode virar infraestrutura ou ser usado em contexto de maior risco do que o previsto?
- [ ] Há barreiras de segurança independentes do software nos pontos de risco físico, financeiro ou de dignidade?
- [ ] Há trilha de auditoria, registro de decisões de projeto e capacidade de reproduzir falhas raras?
- [ ] A equipe tem competência para o domínio; lacunas foram declaradas?
- [ ] Existe canal conhecido para levantar objeção sem retaliação, e a liderança já o declarou?
- [ ] A pergunta ética aparece em ritual existente (refinamento, revisão de projeto, release)?
- [ ] Houve consulta a quem será afetado, quando viável?

**Ao revisar**

- [ ] Preocupações levantadas foram respondidas por escrito e as decisões, justificadas?
- [ ] Relatos de usuários, suporte e incidentes recorrentes foram tratados como sinal de sistema, não caso isolado?
- [ ] O dano potencial foi reavaliado após mudanças de escopo, escala ou uso?
- [ ] Alguma funcionalidade se comporta diferente quando detecta teste, auditoria ou fiscalização?
- [ ] Salvaguardas foram removidas ou enfraquecidas por conveniência de uso? Houve análise de risco?
- [ ] Pós-incidente: a revisão buscou causas de processo, cultura e projeto, e não culpado individual?
- [ ] Reuso de componente em contexto novo teve análise de segurança própria?
- [ ] Declarações a clientes, reguladores e usuários sobre capacidades e limites são verdadeiras e completas?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Foi o operador" ou "foi bug de uma linha" como conclusão de incidente com dano | Revisão pós-incidente sem culpa com análise sistêmica: requisitos, processo, barreiras, cultura |
| Equipe sabe de um comportamento enganoso ou perigoso e ninguém fala | Canal seguro, liderança que pergunta ativamente, recompensa a objeção; ver [11](./11-cultura-de-engenharia-e-seguranca-psicologica.md) |
| Tickets de risco sem dono que se arrastam por trimestres | Dono, prazo e critério de parada de release para riscos de dano |
| Software como única barreira de segurança num sistema com risco físico | Intertravamentos independentes, defesa em profundidade |
| Respostas defensivas a relatos de usuários ("impossível ocorrer") | Reproduzir sob condições variadas, envolver o usuário, publicar correção e causa |
| Funcionalidade que burla teste ou fiscalização | Recusa, escalonamento, remoção; revisão de código para detectar lógica sensível a modo de teste |
| "É legal, então está certo" | Avaliação de dano independente da legalidade; ver [19](./19-avaliacao-de-impacto-e-danos.md) |
| Comitê de ética isolado que ninguém consulta | Perguntas embutidas nos rituais; comitê só como instância de escalonamento |
| Prazo ou meta como único critério em decisões de lançamento | Critérios de parada explícitos incluindo risco ao usuário |
| Objeção verbal sem registro, depois contestada | Registrar por escrito o fato, o destinatário e a resposta |
| Denúncia externa sem tentar canais internos, ou sem fatos verificados | Seguir escada de escalonamento; verificar; orientação jurídica |
| Reuso automático de módulo "já provado" em contexto crítico novo | Análise de segurança do reuso; considerar reescrita simples |
| Remoção de confirmação ou verificação "para agilizar" a operação | Análise de risco; se mantida, compensar com outra barreira |
| Decisão de ética delegada só ao jurídico | Ética é do time de engenharia; jurídico cobre obrigação legal, não dano |

## Exemplo agnóstico

**Escada de escalonamento (pseudocódigo de processo).**

```
função levantar_preocupacao(preocupacao):
    fatos = verificar(preocupacao)            # separar fato, inferência, opinião
    se fatos.dano_possivel == falso: encerrar com registro
    registrar(preocupacao, fatos, data)       # por escrito, em local durável

    # Nível 1: responsável direto
    resposta = expor(responsavel_direto, fatos, alternativa_proposta)
    se resposta.resolve: registrar(resposta); encerrar

    # Nível 2: cadeia de decisão
    resposta = escalar(gestor, lideranca_tecnica, fatos)
    se resposta.resolve: registrar(resposta); encerrar

    # Nível 3: função independente (risco, segurança, conformidade, ouvidoria)
    resposta = escalar(canal_independente, fatos)
    se resposta.resolve: registrar(resposta); encerrar

    # Nível 4: fora da organização, apenas se dano grave e iminente
    se fatos.dano_grave e fatos.dano_iminente e canais_internos_esgotados:
        consultar(orientacao_juridica)
        divulgar(autoridade_competente, minimo_necessario(fatos))
    senão:
        continuar_a_registrar_e_reavaliar()

    # Em qualquer nível: se a ação pedida é dano deliberado, recusar a executá-la
```

**Roteiro de decisão ética em 10 passos** (adaptado do roteiro de uma instituição de ética aplicada): (1) há dano ou benefício desigual? (2) vai além de legalidade e eficiência? (3) fatos e incógnitas; (4) interessados e seu peso; (5) opções, incluindo criativas; (6) testar cada opção sob as lentes direitos, justiça, utilitarismo, bem comum, virtude e cuidado; (7) escolher; (8) "explicaria isso a alguém que respeito ou ao público?"; (9) executar com cuidado com todos; (10) refletir sobre o resultado.

**Inserção em rituais existentes.**

```
Refinamento de item:   "Quem pode ser prejudicado? Há dano deliberado ou assimetria de informação?"
Revisão de projeto:    seção obrigatória "Riscos a pessoas" + barreiras independentes do software
Checklist de release:  "Algo se comporta diferente sob teste/fiscalização? Salvaguardas removidas?"
Pós-incidente:         "Que sinais anteriores ignoramos? Quem sabia e por que não falou?"
Revisão trimestral:    nível de adoção e dependência da sociedade mudou? reavaliar risco
```

**Registro mínimo de objeção.**

```
objecao {
  data, autor, destinatario,
  fato_observado, risco_inferido, pessoas_afetadas,
  alternativa_proposta,
  resposta, decisao_final, decisor
}
```

## Referências

**Livros**

- Nancy G. Leveson, *Engineering a Safer World: Systems Thinking Applied to Safety*, MIT Press, caps. 1–2 (causalidade de acidentes, falácia da causa raiz, culpa ao operador) e capítulos sobre cultura de segurança e gestão — https://library.oapen.org/handle/20.500.12657/26043 (tentativa de abertura falhou; página citada apenas via busca) (não aberto: citado por conhecimento consolidado) — embasa: acidentes como falha de controle e de processo, não de componente único; confirmado pelas conclusões do artigo sobre o caso Therac-25 abaixo.
- Michael J. Quinn, *Ethics for the Information Age*, cap. 9 "Professional Ethics" (códigos, denúncia, responsabilidade) — https://pearson.com/en-ca/subject-catalog/p/ethics-for-the-information-age/P200000011623/9780138238759 (apenas listado em resultado de busca; não aberto: citado por conhecimento consolidado) — embasa: estrutura de ética profissional e denúncia; confirmado pelo texto do código da ACM.

**Artigos/papers**

- Nancy G. Leveson e Clark S. Turner, *An Investigation of the Therac-25 Accidents*, IEEE Computer 26(7), 1993, partes II e V — https://web.mit.edu/6.033/2004/wwwdocs/papers/Therac_2.html e https://web.mit.edu/6.033/2004/wwwdocs/papers/Therac_5.html — embasa: caso do acelerador médico, resposta defensiva do fabricante, condição de corrida, ausência de intertravamentos de hardware, lições sobre reuso, trilha de auditoria, QA, usabilidade versus segurança.
- Langdon Winner, *Do Artifacts Have Politics?*, Daedalus 109(1), 1980 — https://www.amacad.org/publication/daedalus/artifacts-politics — embasa: artefatos ordenam vida social por projeto ou arranjo; flexibilidade de projeto maior no início; exclusão por negligência.

**Blogs**

- Ethics Unwrapped (Universidade do Texas), *Volkswagen's Emissions Evasion* — https://ethicsunwrapped.utexas.edu/video/volkswagens-emissions-evasion — embasa: caso de software que burla testes regulatórios, desvanecimento ético, cultura sem canal de objeção, custo de longo prazo.

**Sites/guias de referência**

- ACM, *Code of Ethics and Professional Conduct* (2018) — https://people.cs.umass.edu/~phaas/INFO150/acm-code-of-ethics-and-professional-conduct.pdf (cópia do PDF oficial publicada em página de curso; texto lido) — embasa: princípios 1.1–1.7, 2.1–2.9, 3.1–3.7, 4.1–4.2; dano, dever de relatar, denúncia, recusa, contestação de regras, competência, avaliação de risco, infraestrutura.
- Markkula Center for Applied Ethics, *A Framework for Ethical Decision Making* — http://www.scu.edu/ethics/ethics-resources/a-framework-for-ethical-decision-making/ — embasa: lentes direitos, justiça, utilitarismo, bem comum, virtude e cuidado; roteiro de decisão em etapas.
- ACM/IEEE-CS, *Software Engineering Code of Ethics and Professional Practice* — https://www.acm.org/code-of-ethics/software-engineering-code — (não aberto: acesso retornou 403; citado por conhecimento consolidado: 8 princípios) — embasa: estrutura Público, Cliente e Empregador, Produto, Julgamento, Gestão, Profissão, Colegas, Si mesmo.
