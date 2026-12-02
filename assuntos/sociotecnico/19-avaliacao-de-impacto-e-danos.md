---
assunto: sociotecnico
topico: avaliacao-de-impacto-e-danos
resumo: "Técnicas para antecipar, classificar, mitigar e monitorar danos e consequências não intencionais de um sistema sobre partes interessadas diretas e indiretas, incluindo mau uso, populações vulneráveis e efeitos em escala."
quando_ler: "ao definir ou priorizar uma funcionalidade nova, antes do lançamento de algo que afeta terceiros, ao decidir sobre uso de dados pessoais ou automação de decisões, ou após um incidente com impacto em pessoas"
relacionados: [sociotecnico/18-etica-e-responsabilidade-profissional, sociotecnico/20-vies-e-discriminacao-em-sistemas-de-software, sociotecnico/21-padroes-enganosos-e-design-manipulativo, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos, seguranca-por-design, ia-como-componente, planejamento-e-requisitos]
---
# Avaliação de impacto, danos e consequências não intencionais

## Conceitos

**Dano**: efeito negativo sobre o bem-estar, os direitos ou as oportunidades de uma pessoa, grupo ou sociedade, causado ou facilitado pelo sistema. Dano não é o mesmo que defeito: um sistema que funciona exatamente como especificado pode causar dano.

**Consequência não intencional**: efeito que ninguém na equipe pretendia, positivo ou negativo. A avaliação de impacto busca as negativas antes que ocorram e as positivas para ampliá-las.

**Parte interessada direta**: quem interage com o sistema (usuários, operadores, administradores). **Parte interessada indireta**: quem é afetado sem usar o sistema (pessoas retratadas em dados, vizinhos, familiares, trabalhadores deslocados, comunidades, o ambiente, gerações futuras). Danos graves costumam recair sobre indiretos, porque ninguém os consultou nem lhes deu um canal de reclamação.

**Design sensível a valores**: abordagem que incorpora valores humanos (privacidade, autonomia, equidade, dignidade, segurança, bem-estar) ao projeto por três investigações iterativas:

- **Conceitual**: quem são as partes, quais valores estão em jogo, onde há tensão entre eles.
- **Empírica**: como as pessoas realmente valorizam e usam; pesquisa qualitativa e quantitativa com os afetados.
- **Técnica**: como a tecnologia existente favorece ou impede o valor, e como o projeto o sustenta.

**Tensão de valores**: dois valores legítimos que o projeto não satisfaz juntos (ex.: segurança de menores versus privacidade). Resolve-se explicitando, não escondendo.

**Artefatos têm política**: a arquitetura ou o arranjo técnico pode fixar relações de poder e distribuir benefícios e prejuízos de modo desigual, independentemente de intenção. Escolhas "neutras" de projeto (campos obrigatórios, pontuação, padrões de uso, quem tem acesso) são decisões sociais.

**Mau uso e abuso**: uso de uma função legítima por pessoa mal-intencionada, ou uso descuidado por pessoa bem-intencionada, que causa dano a terceiros. Difere de ameaça de segurança: o atacante pode ser um usuário legítimo usando a função como projetada (ex.: assédio por meio de recurso de mensagens, rastreamento de pessoa por recurso de compartilhamento de localização). A modelagem de ameaças trata de comprometer o sistema; aqui o foco é o dano às pessoas ([seguranca-por-design](../seguranca-por-design/)).

**Efeito em escala**: uma taxa de erro ou viés tolerável em um caso vira milhares de pessoas prejudicadas quando o sistema decide automaticamente para toda a população. Sistemas opacos, escaláveis e difíceis de contestar são os de maior risco: o afetado não vê o critério, o erro se replica e não há remédio.

**Laço de retroalimentação**: o resultado do sistema altera os dados futuros que o alimentam (ex.: previsão de risco direciona fiscalização, que gera mais registros na mesma região, que confirma a previsão). Dano pode se autoperpetuar.

**Taxonomia de danos** (útil como lista de verificação para gerar hipóteses, não exaustiva):

| Categoria | Subtipos |
|---|---|
| Lesão | física (excesso de confiança em automação, falta de proteção contra falha); emocional ou psicológica (dependência, manipulação da percepção da realidade, perda de reputação, vício e sequestro de atenção, roubo de identidade, atribuição errada) |
| Negação de serviço relevante | perda de oportunidade (emprego, moradia, seguro, educação, exclusão digital, bolha de filtro); perda econômica (crédito, preço diferenciado, exploração de trabalho, desvalorização de expertise) |
| Violação de direitos | perda de dignidade (desumanização, exposição pública); perda de liberdade (policiamento preditivo, controle social, falta de remédio efetivo); perda de privacidade (inferência sobre vida privada, associação forçada, dados nunca esquecidos, perda de anonimato); impacto ambiental |
| Erosão de estruturas sociais | manipulação (desinformação, exploração comportamental); detrimento social (ampliação de desigualdade de poder, reforço de estereótipo, perda de individualidade ou de representação, degradação de habilidades) |

**Quatro cenários de geração de hipóteses** para cada função:

1. **Uso pretendido**: se a função é usada como previsto, quem pode ser prejudicado?
2. **Uso não pretendido**: se alguém a usa para outro fim, quem é prejudicado?
3. **Erro do sistema**: se falhar ou errar, quem é prejudicado e quem percebe?
4. **Mau uso**: um agente mal-intencionado pode causar qual dano a quem?

**Quatro fatores de avaliação** de cada dano: gravidade, escala, probabilidade, frequência. Gravidade e irreversibilidade pesam mais que probabilidade: dano raro mas irreparável a pessoa vulnerável domina a priorização.

## Regras

1. **DEVE** executar a avaliação de impacto cedo (concepção e priorização de roadmap) e repetir ao projetar cada funcionalidade relevante. Porque: depois do código pronto, o custo de mudar o desenho é alto e a avaliação vira formalidade.
2. **DEVE** listar partes interessadas diretas e indiretas, incluindo quem não é cliente, antes de listar danos. Porque: o dano grave costuma recair em quem não está na sala.
3. **DEVE** perguntar, por função, os quatro cenários (uso pretendido, não pretendido, erro, mau uso) usando a taxonomia como lista de estímulo. Porque: sem estrutura a equipe só imagina o caso feliz e o ataque técnico.
4. **DEVE** registrar cada consequência identificada com decisão (aceitar, mitigar, evitar, adiar), responsável nomeado e prazo, e inseri-la no backlog existente. Porque: lista sem dono não vira mudança.
5. **DEVE** priorizar por gravidade, escala, probabilidade e frequência, tratando danos irreversíveis ou contra populações vulneráveis como de prioridade máxima. Porque: média ponderada esconde a cauda grave.
6. **DEVE** tratar mau uso como requisito: para cada função que alcança terceiros (mensagem, localização, imagem, busca de pessoa, convite, compartilhamento), escrever ao menos um caso de abuso e a mitigação (limite, fricção, bloqueio, denúncia, trilha). Porque: assédio, perseguição e golpe usam funções legítimas.
7. **DEVE** prever, em decisões automatizadas que afetam pessoas, explicação do critério, canal de contestação e revisão humana com poder de reverter. Porque: sem remédio efetivo o erro vira dano permanente.
8. **DEVE** definir, antes do lançamento, sinais de dano a monitorar, limiares de reação, canal de denúncia acessível a terceiros e responsável por agir (incluindo desligar ou reduzir a função). Porque: danos só aparecem em uso real.
9. **DEVERIA** envolver pessoas dos grupos afetados e de disciplinas diversas (design, pesquisa, jurídico, operação de suporte), não só engenharia. Porque: grupos homogêneos compartilham pontos cegos.
10. **DEVERIA** explicitar tensões de valores em registro de decisão, com a opção escolhida, a rejeitada e quem é prejudicado pela escolha. Porque: torna a troca auditável e revisitável. Ver [decisoes-e-documentacao](../decisoes-e-documentacao/).
11. **DEVERIA** liberar funções de alto risco gradualmente (população pequena, observação, expansão) e com chave de desligamento. Porque: limita o raio de dano enquanto se aprende.
12. **DEVERIA** examinar padrões de uso, valores padrão e incentivos, não só funções: o que o sistema recompensa, mede e torna fácil. Porque: arranjos técnicos distribuem benefício e prejuízo sem que ninguém o decida.
13. **DEVERIA** rodar um pré-mortem: imaginar que o sistema causou um escândalo público e reconstruir a cadeia de pequenas falhas que levou a isso. Porque: expõe combinações de lapsos pequenos que a análise por componente não vê.
14. **EVITAR** tratar a avaliação como evento único ou documento de conformidade arquivado. Porque: o sistema, os dados e o contexto mudam.
15. **EVITAR** justificar um dano com "o usuário aceitou" ou "é o que os dados mostram". Porque: consentimento sob assimetria e dados históricos replicam desigualdade (ver [viés e discriminação](./20-vies-e-discriminacao-em-sistemas-de-software.md)).
16. **EVITAR** assumir que "a tecnologia é neutra". Porque: escolhas de projeto têm consequências sociais atribuíveis à equipe (ver [ética e responsabilidade](./18-etica-e-responsabilidade-profissional.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Funcionalidade nova que afeta terceiros, decide sobre pessoas, trata dados sensíveis ou alcança menores e pessoas vulneráveis | Avaliação completa: partes, taxonomia, quatro cenários, abuso, mitigação, monitoramento, aprovação de responsável | Varredura leve (3 perguntas de consequência na refinação do item) |
| Dano potencial grave e irreversível, mitigação insuficiente | Não construir, reduzir o escopo ou exigir humano na decisão final | Aceitar com mitigação e monitoramento |
| Mau uso plausível de função legítima | Fricção proporcional (limite de taxa, confirmação, atraso, verificação, bloqueio e denúncia) | Aceitar o risco documentado se o dano é leve e reversível |
| Decisão automatizada com efeito em oportunidade, dinheiro ou liberdade | Explicação, contestação, revisão humana, registro de decisão | Informar e permitir correção de dados |
| Tensão entre dois valores | Registrar, escolher com a parte mais vulnerável em mente, revisar com dados reais | Resolver por conveniência de negócio sem registro: não é aceitável |
| Incerteza alta sobre o efeito real | Liberação gradual, experimento controlado, chave de desligamento | Liberar para toda a base apenas se o dano potencial é baixo e reversível |
| Dano observado após lançamento | Conter (reduzir ou desligar), comunicar, remediar quem foi afetado, corrigir a causa, atualizar a avaliação | Registrar e acompanhar a tendência se abaixo do limiar |
| Dano em tema coberto por outro tópico | Seguir o tópico específico | — |

Fronteira com outros tópicos: ameaças de segurança e proteção de dados em [seguranca-por-design](../seguranca-por-design/) e [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/); risco de modelos de IA em [ia-como-componente](../ia-como-componente/); riscos e premissas de projeto em [planejamento-e-requisitos](../planejamento-e-requisitos/); padrões manipulativos em [21](./21-padroes-enganosos-e-design-manipulativo.md).

> Nota (posição minoritária): parte da literatura de design de justiça defende que não basta consultar os afetados; eles devem co-projetar e ter poder de decisão, e que a avaliação feita só por equipe interna reproduz a estrutura que gera o dano. A posição dominante em guias práticos é a consulta estruturada e o registro de responsáveis; adote co-projeto quando o sistema afeta grupo historicamente excluído.

> Nota (posição minoritária): análises de política da tecnologia afirmam que alguns artefatos são incompatíveis com certos arranjos sociais por natureza (ex.: vigilância em massa), de modo que mitigação não basta. Trate "não construir" como resultado legítimo da avaliação.

## Checklist

**Ao planejar**

- [ ] Partes interessadas diretas e indiretas listadas, com o que valorizam e como podem ser beneficiadas ou prejudicadas.
- [ ] Populações vulneráveis ou de acesso desigual identificadas (menores, idosos, pessoas com deficiência, em situação de dependência, sem acesso digital pleno, em risco de violência).
- [ ] Hipóteses de dano geradas pelos quatro cenários e pela taxonomia.
- [ ] Caso de mau uso escrito para cada função que alcança terceiros.
- [ ] Efeito em escala estimado: quantas pessoas, com que frequência, com que taxa de erro.
- [ ] Possíveis laços de retroalimentação identificados.
- [ ] Tensões de valores registradas com a escolha feita.
- [ ] Danos priorizados (gravidade, escala, probabilidade, frequência), com decisão, responsável e prazo.
- [ ] Mitigações no backlog; critério de "não lançar" definido.
- [ ] Sinais de monitoramento, limiares, canal de denúncia e plano de desligamento definidos.
- [ ] Pré-mortem executado para mudanças de alto risco.

**Ao revisar**

- [ ] A avaliação foi atualizada depois de mudanças de escopo, dados ou público.
- [ ] Alguém fora do time de engenharia revisou.
- [ ] Decisões automatizadas têm explicação, contestação e revisão humana funcionais (testadas, não só previstas).
- [ ] Valores padrão e incentivos foram examinados.
- [ ] As mitigações prometidas estão implementadas e tiveram teste de abuso.
- [ ] Terceiros conseguem denunciar sem ser usuários.
- [ ] Os sinais de dano são coletados, revistos em cadência definida e têm responsável.
- [ ] Incidentes passados alimentaram a avaliação (revisão sem culpa que inclui o dano às pessoas).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| A análise só lista usuários e clientes | Acrescentar indiretos e não clientes; perguntar "quem é afetado sem usar?" |
| Avaliação feita uma vez, ao final, para liberar o lançamento | Distribuir em concepção, refinação e pré-lançamento, com poder de bloquear |
| Lista de riscos sem dono nem prazo | Cada item com decisão, responsável e entrada no backlog |
| Só se pensa em ataque técnico; o mau uso por usuário legítimo é ignorado | Casos de abuso por função e mitigação por fricção |
| Equipe homogênea imagina o usuário "médio" | Consultar grupos afetados e buscar casos de borda e vulneráveis |
| Dano grave aceito por ser "raro" | Priorizar por gravidade e irreversibilidade; calcular o absoluto em escala |
| Decisão automatizada sem explicação nem recurso | Exigir explicação, contestação e revisão humana com poder de reverter |
| Métrica de engajamento ou receita é o único critério | Acrescentar métricas de dano e bem-estar; definir limites que a métrica não pode ultrapassar |
| Monitoramento só de disponibilidade e erros técnicos | Monitorar sinais de dano: denúncias, reversões, disparidades por grupo, abandono forçado |
| "Os dados mostram" usado para justificar resultado discriminatório | Auditar a origem dos dados e o laço de retroalimentação |
| Terceiros sem canal de denúncia | Canal público acessível, com triagem e tempo de resposta |
| Incidente tratado só como falha técnica | Incluir remediação das pessoas afetadas e atualização da avaliação |
| Mitigação virou texto em política, sem mecanismo no produto | Implementar controle verificável e testá-lo como requisito |

## Exemplo agnóstico

Funcionalidade: "compartilhar localização em tempo real com contatos".

```
Registro de avaliação de impacto
funcao: compartilhamento de localização em tempo real
data: <data>  responsavel: <nome>  revisao_em: <data>

partes_diretas:   usuário que compartilha; contato que recebe
partes_indiretas: terceiros presentes no mesmo local; familiares; vítimas potenciais
vulneraveis:      menores; pessoas em relação abusiva; pessoas com dependência de cuidador

hipoteses:
  H1 uso_pretendido:    usuário esquece o compartilhamento ativo -> exposição prolongada
                        (privacidade, severidade média, frequência alta)
  H2 uso_nao_pretendido: empregador exige compartilhamento -> associação forçada
                        (liberdade, severidade média, escala média)
  H3 erro_do_sistema:   localização atrasada indica lugar errado -> pessoa procurada no lugar errado
                        (lesão, severidade alta se emergência, probabilidade baixa)
  H4 mau_uso:           ex-parceiro com acesso ao aparelho ativa compartilhamento oculto
                        (lesão física e psicológica, severidade ALTA, irreversível)

mitigacoes:
  H1 lembrete periódico + fim automático por prazo padrão            dono: produto   sprint 12
  H2 sem mitigação técnica; registrar como risco aceito              dono: produto   -
  H3 exibir idade do dado e precisão                                  dono: eng       sprint 12
  H4 notificação persistente visível ao dono; revisão de
     compartilhamentos ativos; atraso e confirmação ao ativar;
     caminho de saída rápido; denúncia por terceiros                dono: eng+design sprint 11  (BLOQUEIA lançamento)

tensao_de_valores: conveniência (compartilhar rápido) x segurança do vulnerável
                   escolha: fricção na ativação; custo aceito: um toque a mais

monitoramento:
  sinais:   taxa de compartilhamentos > N dias; denúncias por abuso; desativações
            logo após conflito; disparidade de uso por perfil
  limiar:   denúncias de abuso > X por 10 mil ativos -> revisão em 48 h
  reacao:   desligar a função para o cohort; revisar desenho; contatar afetados
liberacao: 1% -> 10% -> 100%, com chave de desligamento
```

Fluxo ao longo do ciclo:

```
concepção      : 3 perguntas de consequência + mapa de partes
refinação      : taxonomia + quatro cenários + caso de abuso por função
pré-lançamento : revisão por pares externos ao time; teste de abuso; plano de monitoramento
pós-lançamento : revisão periódica de sinais; incidente -> conter, remediar, atualizar avaliação
```

## Referências

**Livros**

- Batya Friedman e David Hendry, *Value Sensitive Design: Shaping Technology with Moral Imagination* (MIT Press, 2019), caps. de métodos — https://en.wikipedia.org/wiki/Value_sensitive_design (resumo secundário aberto: não aberto o texto do livro) — embasa: investigações conceitual, empírica e técnica, partes diretas e indiretas, tensões de valores, métodos (cenários de valor, análise de partes, cartas de visão).
- Cathy O'Neil, *Weapons of Math Destruction* (2016) — https://en.wikipedia.org/wiki/Weapons_of_Math_Destruction (resumo secundário aberto) — embasa: critérios de opacidade, escala e dificuldade de contestação; laços de retroalimentação e danos que se autoperpetuam.
- Sasha Costanza-Chock, *Design Justice* (MIT Press, 2020) (não aberto: citado por conhecimento consolidado), caps. 1 e 3 — a página oficial https://mitpress.mit.edu/9780262043458/design-justice/ retornou 403 — embasa: centrar quem é historicamente excluído do processo de design; confirmado em parte pela definição de justiça de design em https://en.wikipedia.org/wiki/Design_justice (aberta).
- Virginia Eubanks, *Automating Inequality* (2018) (não aberto: citado por conhecimento consolidado), caps. 1 a 3 — embasa: sistemas automatizados de decisão pública sobre pessoas pobres, falta de contestação e vigilância; regra 7 e antipadrão de decisão sem recurso.

**Artigos/papers**

- Langdon Winner, "Do Artifacts Have Politics?", *Daedalus*, 1980 — https://en.wikipedia.org/wiki/Do_Artifacts_Have_Politics%3F (resumo aberto) — embasa: arranjos técnicos como forma de ordenar a vida social e distribuir benefícios e prejuízos, além das categorias "intencional" e "não intencional".

**Blogs**

- Ada Lovelace Institute, página de recurso sobre o método de varredura de consequências (originário de organização de política tecnológica) — https://www.adalovelaceinstitute.org/resource/doteveryone-consequence-scanning/ — embasa: três perguntas de foco, momentos de aplicação (concepção, roadmap, criação de funcionalidade), registro com responsável.

**Sites/guias de referência**

- Microsoft Learn, "Foundations of Assessing Harm" (Azure Architecture Center) — https://learn.microsoft.com/en-us/azure/architecture/guide/responsible-innovation/harms-modeling/ — embasa: taxonomia de danos, partes clientes e não clientes, quatro cenários, quatro fatores de avaliação.
- Markkula Center for Applied Ethics, Ethics in Technology Practice, Ethical Toolkit — https://www.scu.edu/ethics-in-technology-practice/ethical-toolkit/ e https://www.scu.edu/ethics-in-technology-practice/ — embasa: varredura de riscos éticos, pré-mortem e pós-mortem, ampliar o círculo ético, "pense nas pessoas terríveis" (mau uso), fechar o ciclo com feedback e responsável.
