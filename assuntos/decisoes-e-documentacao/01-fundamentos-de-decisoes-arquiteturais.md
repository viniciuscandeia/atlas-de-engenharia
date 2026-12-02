---
assunto: decisoes-e-documentacao
topico: fundamentos-de-decisoes-arquiteturais
resumo: "O que torna uma decisão arquiteturalmente significativa, como classificá-la por reversibilidade e custo de mudança, quando adiar, que vieses a distorcem e o que se perde sem o racional."
quando_ler: "antes de decidir algo que parece estrutural, ao calibrar quanto rigor dar a uma escolha técnica, ou ao herdar um sistema cujas razões ninguém lembra"
relacionados: [decisoes-e-documentacao/02-processo-de-decisao-e-governanca-de-arquitetura, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/04-fundamentos-de-documentacao-de-arquitetura, decisoes-e-documentacao/08-arquitetura-evolutiva, decisoes-e-documentacao/13-avaliacao-e-selecao-de-tecnologia, planejamento-e-requisitos]
---
# Fundamentos de decisões arquiteturais

## Conceitos

**Decisão arquitetural.** Escolha justificada entre alternativas que responde a um requisito, funcional ou de qualidade, que afeta a estrutura do sistema. Os três elementos são inseparáveis: a escolha, as alternativas rejeitadas e o racional (contexto, restrições, trade-offs, consequências). Escolha sem racional é só um fato do código.

**Arquitetura como conjunto de decisões.** Duas visões convergem e são complementares:

- Estrutural: arquitetura é o que existe (componentes, relações, restrições).
- Decisional: arquitetura é o conjunto das decisões que moldaram essa estrutura. A estrutura é o resultado; as decisões são a causa. Quem tem só a estrutura vê o que o sistema é, mas não sabe o que pode mudar sem quebrar a intenção original.

**Decisão arquiteturalmente significativa.** Decisão cuja correção importa muito e cuja reversão custa caro. Definição operacional: "a parte do projeto que você gostaria de acertar cedo", isto é, onde errar produz problemas sérios. Não é "decisão tomada cedo" nem "decisão tomada por arquiteto": a significância vem do impacto, não do momento nem do autor. Um requisito que afeta mensuravelmente a arquitetura é um requisito arquiteturalmente significativo; a decisão que o atende herda a significância.

**Decisão de design local.** Afeta um único componente, é reversível dentro dele e não atravessa fronteiras de equipe, de implantação ou de dados. Nomes de variáveis, estrutura interna de uma classe e algoritmo de uma função isolada são locais. A fronteira é gradual, não binária; por isso a classificação usa critérios (ver Decisões).

**Critérios de significância** (quanto mais marcados, mais significativa):

1. Estrutura: altera divisão em componentes, fronteiras, estilo de comunicação ou posse de dados.
2. Qualidades: determina atributos como disponibilidade, latência, segurança, capacidade de evolução.
3. Alcance: afeta várias equipes, componentes ou ciclos de implantação.
4. Custo de mudança: reverter exige reescrita, migração de dados ou renegociação contratual.
5. Vida útil: o efeito dura anos, não sprints.
6. Dependências externas: cria acoplamento com fornecedor, protocolo, formato ou padrão que o sistema não controla.
7. Restrição sobre decisões futuras: estreita o espaço de escolhas posteriores.
8. Risco: a incerteza é alta e o erro é caro.

**Reversibilidade.** Decisões se dividem em mão dupla (reversíveis: se o resultado for ruim, volta-se ao estado anterior a custo baixo) e mão única (irreversíveis ou quase: voltar custa muito ou é impossível). A maioria das decisões é de mão dupla; o erro típico de organização é tratar todas como de mão única, o que gera lentidão. O erro oposto, tratar decisão de mão única como se fosse de mão dupla, produz danos maiores e menos recuperáveis. Reversibilidade é um espectro medido por **custo de mudança**: tempo, dinheiro, risco, coordenação e perda de dados para desfazer.

**Custo de mudança como "preço de exercício".** Uma boa arquitetura vende opções: mantém baixo o custo de mudar depois. Adiar uma decisão só tem valor se, quando a informação chegar, mudar custar quase o mesmo que custaria hoje. Se a arquitetura permite trocar um mecanismo tardiamente a custo nominal, a incerteza vira valor; se não permite, adiar só acumula dívida. Incerteza alta aumenta o valor das opções, o que justifica investir em isolamento justamente onde há mais dúvida.

**Último momento responsável.** Instante em que não decidir elimina uma alternativa importante. Antes dele, decidir cedo demais gera retrabalho e trava consequências; depois dele, a decisão acontece por omissão (por padrão), em geral mal. É um princípio de adiamento consciente, não de procrastinação: exige trabalho para saber qual é o prazo e que informação falta.

**Adiamento consciente.** Postergar com data, responsável, informação esperada e uma forma de manter a opção aberta (isolamento, abstração mínima, protótipo descartável). Sem esses quatro elementos é procrastinação.

**Evaporação de conhecimento arquitetural.** Quando só o resultado da decisão sobrevive e o racional se perde (na cabeça de quem saiu, em conversa, em e-mail), as decisões deixam de ser visíveis como decisões. Consequências documentadas na literatura: arquitetura cara de mudar, erosão progressiva (violações porque ninguém sabe a intenção), repetição de debates já resolvidos, perda de rastreabilidade do requisito à implementação e medo de mexer ("alguém deve ter tido um motivo"). Tornar decisões entidades de primeira classe reduz a evaporação, mas não a elimina.

## Regras

1. **DEVE** classificar toda decisão relevante em mão única ou mão dupla antes de definir o rigor do processo. Porque: o rigor proporcional ao custo de reversão evita tanto lentidão em decisões baratas quanto leviandade em decisões irreversíveis.
2. **DEVE** tratar como arquiteturalmente significativa qualquer decisão que marque vários critérios de significância, independentemente de quem a toma ou do momento. Porque: significância é função de impacto e custo de reversão, não de cargo.
3. **DEVE** registrar o racional (contexto, alternativas consideradas, trade-offs, consequências) de toda decisão significativa. Porque: o "porquê" é mais valioso que o "como"; estrutura sem justificativa tem pouco uso futuro. Formato em [03-registros-de-decisao-de-arquitetura](./03-registros-de-decisao-de-arquitetura.md).
4. **DEVE** decidir imediatamente, com rapidez, as decisões de mão dupla, usando processo leve e informação parcial. Porque: esperar informação quase completa em decisão reversível custa mais que errar e corrigir.
5. **DEVE** aplicar a decisões de mão única análise deliberada, consulta aos afetados, alternativas explícitas e aprovação registrada. Porque: o erro não pode ser desfeito a baixo custo.
6. **DEVE** definir, para toda decisão adiada, prazo, dono, informação esperada e o que acontece se o prazo vencer. Porque: sem isso o adiamento vira decisão por omissão.
7. **DEVERIA** reduzir o custo de mudança onde houver incerteza alta (isolar a escolha atrás de uma fronteira estável, evitar vazamento do detalhe para o domínio). Porque: converte decisão de mão única em de mão dupla e preserva opcionalidade.
8. **DEVERIA** tentar transformar decisões de mão única em sequências de decisões de mão dupla (migração incremental, teste em pequena escala, versão reversível). Porque: reduz o risco sem exigir certeza antecipada.
9. **DEVERIA** decidir no momento mais responsável, não no último possível: cedo o bastante para que outros não fiquem bloqueados e para que o efeito seja comunicado. Porque: decidir tarde demais deixa colaboradores parados ou o código criando padrões por acidente.
10. **DEVERIA** tornar explícitos os critérios de decisão e as alternativas antes de discutir a favorita. Porque: neutraliza ancoragem e viés de confirmação.
11. **DEVERIA** revisitar decisões significativas quando premissas mudam, com gatilhos de revisão registrados. Porque: decisão correta no contexto antigo pode estar errada no novo.
12. **EVITAR** dar a toda decisão o mesmo processo pesado. Porque: processo uniforme é lento nas decisões baratas e insuficiente nas caras.
13. **EVITAR** tratar decisão de mão única como se fosse de mão dupla por pressa ou otimismo. Porque: é a falha mais cara e a menos recuperável.
14. **EVITAR** deixar o racional apenas em conversa, chat ou e-mail. Porque: é o principal canal de evaporação do conhecimento.
15. **EVITAR** justificar decisão com moda, preferência de currículo ou "todo mundo usa". Porque: não é racional ligado a requisito; é viés ou incentivo pessoal.
16. **EVITAR** manter decisão ruim porque já se investiu muito nela. Porque: custo afundado não é informação sobre o futuro; compare apenas custos e benefícios daqui para frente.
17. **EVITAR** usar "último momento responsável" como desculpa para não decidir nem investigar. Porque: o princípio pressupõe esforço ativo para saber o que falta e quando o prazo vence.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A decisão marca 3 ou mais critérios de significância (estrutura, qualidades, alcance, custo de mudança, vida útil, dependência externa, restrição futura, risco) | Tratar como arquiteturalmente significativa: registrar racional, listar alternativas, definir dono | Tratar como design local: decidir no time, sem registro formal (um comentário ou mensagem de commit basta) |
| Reverter custa pouco (horas ou dias, sem perda de dados, sem coordenação externa) | Mão dupla: decidir rápido com cerca de 70% da informação desejada, medir, corrigir | Passar à linha seguinte |
| Reverter exige migração de dados, mudança de contrato público, renegociação ou reescrita | Mão única: análise deliberada, consulta, alternativas explícitas, prova de conceito, aprovação registrada | Tratar como espectro: estimar custo de reversão e escolher o rigor proporcional |
| Decisão de mão única com incerteza alta e informação disponível em breve | Adiar com prazo, dono e informação esperada; reduzir custo de mudança enquanto isso | Decidir agora e registrar as premissas e o gatilho de revisão |
| Adiar não bloqueia ninguém e o custo da opção aberta (isolamento, abstração) é baixo | Adiar conscientemente | Decidir agora: o adiamento já custa mais que decidir |
| Outras equipes ou o próprio código vão criar padrões dependentes da escolha | Decidir cedo o bastante para evitar padrão acidental; comunicar | Adiar até obter a informação que falta |
| Pode-se testar em pequena escala (spike descartável, caso piloto, flag de ativação) | Converter mão única em sequência de passos reversíveis e decidir com evidência | Decidir com a melhor análise possível e registrar o risco residual |
| A decisão é ruim e há investimento grande já feito | Comparar custo e benefício futuros; mudar se a mudança compensa | Manter, mas por razão futura registrada, não pelo passado |
| A discussão gira em torno de uma alternativa favorita levantada cedo | Listar critérios e alternativas antes; avaliar pelo menos uma alternativa construída por quem não a defende | Prosseguir, mantendo o registro de por que as outras foram descartadas |
| O racional de uma decisão herdada se perdeu | Tratar como hipótese a validar: reconstituir o contexto, testar a premissa, registrar o que foi descoberto antes de mudar ou manter | Manter, marcando a decisão como "sem racional conhecido" e com revisão agendada |

> Nota (posição minoritária): a defesa do "último momento responsável" é criticada porque o momento exato é difícil de identificar e porque a mentalidade de adiar leva a decidir tarde demais, com colaboradores bloqueados ou padrões já criados. Prefere-se falar em "momento mais responsável": aquele em que a decisão entrega valor, após validação e com disposição de revisar. Este tópico adota a posição dominante (adiar com disciplina) e incorpora a crítica como regra 9.

> Nota (posição minoritária): a definição "arquitetura é o que é difícil de mudar" é contestada. A formulação mais citada prefere "as decisões que você gostaria de acertar cedo", porque uma decisão difícil de mudar pode ser irrelevante, e uma decisão fácil de mudar pode ser crítica pelo impacto. Aqui os dois critérios (impacto e custo de mudança) são usados em conjunto.

## Checklist

**Ao planejar**

- [ ] A decisão foi nomeada em uma frase ("decidir X para satisfazer Y")?
- [ ] Os critérios de significância foram avaliados e o resultado registrado (significativa ou local)?
- [ ] A reversibilidade foi classificada (mão dupla, mão única ou espectro) com estimativa do custo de reversão?
- [ ] O rigor do processo corresponde à classificação (leve para reversível, deliberado para irreversível)?
- [ ] Os requisitos arquiteturalmente significativos que motivam a decisão estão identificados?
- [ ] Há pelo menos duas alternativas reais, incluindo "não fazer nada" quando cabível?
- [ ] Os critérios de avaliação foram definidos antes de discutir a alternativa favorita?
- [ ] Se for adiar: há prazo, dono, informação esperada, custo da opção aberta e consequência do vencimento?
- [ ] Existe forma de reduzir o custo de mudança (fronteira de isolamento, passo reversível, piloto)?
- [ ] Quem será afetado foi consultado ou informado, e quanto tempo a comunicação leva?
- [ ] Os vieses prováveis foram nomeados (ancoragem, moda, currículo, custo afundado, otimismo, confirmação) e há um contrapeso previsto?

**Ao revisar**

- [ ] O racional (contexto, alternativas, trade-offs, consequências) está em local durável e encontrável, não só em conversa?
- [ ] A decisão cita os requisitos ou restrições que a causaram?
- [ ] Os gatilhos de revisão e as premissas que a sustentam estão registrados?
- [ ] A decisão de mão única teve aprovação e prova de conceito proporcionais?
- [ ] A decisão de mão dupla foi tomada sem espera excessiva?
- [ ] Alguma decisão foi tomada por omissão (prazo vencido sem decisão)?
- [ ] A justificativa se apoia em requisito e evidência, não em moda, currículo ou "padrão da empresa vizinha"?
- [ ] Alguém argumentou contra a alternativa escolhida e a objeção foi respondida?
- [ ] A continuidade da decisão é justificada por custos e benefícios futuros, não pelo investimento passado?
- [ ] Decisões herdadas sem racional estão marcadas como tal e com revisão agendada?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| "Ninguém sabe por que é assim" e ninguém ousa mudar | Reconstituir o contexto, validar a premissa, registrar o racional; marcar como "sem racional conhecido" até lá |
| O mesmo assunto é rediscutido a cada trimestre (decisão "dia da marmota") | Registrar a decisão com racional e alternativas rejeitadas; só reabrir com gatilho de revisão atingido |
| Escolha justificada por "é o que a empresa X usa" ou "está em alta" | Exigir ligação com requisito e restrição locais; comparar com ao menos duas alternativas |
| Tecnologia escolhida porque alguém quer aprender ou enriquecer o currículo | Separar aprendizado de decisão de produção; permitir o experimento em escopo isolado e reversível |
| Todo o time aceita a primeira solução apresentada | Gerar alternativas antes de avaliar; pedir uma alternativa construída por quem discorda |
| Comitê de aprovação para qualquer mudança, inclusive reversível | Processo leve para mão dupla; reservar o rigor para mão única |
| Decisão irreversível tomada em conversa de corredor | Exigir registro e consulta proporcionais ao custo de reversão |
| "Vamos decidir no último momento" sem prazo, dono ou investigação | Impor prazo, dono, informação esperada e consequência do vencimento (regra 6) |
| Adiamento até que o código e outras equipes criem a decisão por acidente | Decidir cedo o bastante; tornar a decisão explícita e comunicá-la |
| "Já gastamos tanto que não dá para parar" | Avaliar custos e benefícios futuros; descontar o investimento passado |
| Estimativa de reversão sempre "fácil" ("depois a gente troca") | Exigir a descrição concreta do passo de volta: o que migra, quem coordena, quanto tempo |
| Só o diagrama sobrevive; as decisões que o originaram não | Registrar decisões junto às visões da arquitetura; ver [04-fundamentos-de-documentacao-de-arquitetura](./04-fundamentos-de-documentacao-de-arquitetura.md) |
| Racional distribuído em e-mails, chats e atas | Consolidar em um registro único e versionado por decisão |
| Decisão antiga mantida depois que a premissa deixou de valer | Registrar premissas e gatilhos; revisar periodicamente decisões significativas |
| Decisão local tratada como arquitetural (excesso de cerimônia) ou o inverso | Reaplicar os critérios de significância e reclassificar |

## Exemplo agnóstico

Ficha de triagem de uma decisão, em pseudocódigo. Serve para classificar e calibrar o processo antes de investigar a solução.

```text
decisao: "Escolher como o módulo de pedidos persiste dados"
requisito_motivador: "Consistência de saldo; 99,9% de disponibilidade; relatório por período"

criterios_significancia:
  estrutura:            sim   # define posse de dados e fronteira do módulo
  qualidades:           sim   # consistência e disponibilidade
  alcance:              sim   # três equipes leem esses dados
  custo_de_mudanca:     alto  # migrar dados em produção
  vida_util:            anos
  dependencia_externa:  sim   # formato e contrato de consulta
  restringe_futuras:    sim
  risco:                medio
  => marcados: 7 de 8  =>  SIGNIFICATIVA

reversibilidade:
  classe: mao_unica_com_degraus
  custo_de_reversao: "migração de dados + mudança de contrato de leitura, ~2 meses, janela de manutenção"
  reducao_possivel: "isolar acesso a dados atrás de uma interface do módulo; dupla escrita temporária"

processo:
  rigor: deliberado
  alternativas: [A, B, nenhuma_mudanca]
  consultados: [equipe_pedidos, equipe_relatorios, operacao]
  prova_de_conceito: "carga de 10x o volume atual por 1 semana"
  aprovacao: registrada

adiamento:
  adiar: nao
  motivo: "relatório do próximo trimestre depende disso; adiar bloqueia duas equipes"

vieses_previstos:
  ancoragem:        "A foi a primeira proposta -> pedir análise de B por quem prefere A"
  moda:             "opção C está em alta -> exigir ligação com requisito"
  custo_afundado:   "já existe parte do código para A -> comparar só custos futuros"
  otimismo:         "estimativa da migração -> aplicar margem de 2x e revisar no marco 1"

registro:
  racional: "contexto, alternativas, trade-offs, consequências, premissas"
  gatilhos_de_revisao: ["volume > 10x", "requisito de consistência alterado", "contrato de fornecedor vence"]
```

Exemplo de decisão de mão dupla com processo leve:

```text
decisao: "Formato de log das mensagens de erro do módulo"
criterios_marcados: 0 de 8  =>  LOCAL
reversibilidade: mao_dupla  # mudar o formato custa um commit
processo: decidir no time, registrar em uma linha no commit
```

## Referências

**Livros**

- Mark Richards e Neal Ford, *Fundamentals of Software Architecture*, caps. 1 e sobre decisões — https://www.thoughtworks.com/en-au/insights/books/fundamentals-of-software-architecture — embasa: o "porquê" mais importante que o "como", e arquitetura como trade-offs (aberto: página oficial da editora, não o texto completo; o capítulo de decisões não pôde ser aberto).
- Mary e Tom Poppendieck, *Lean Software Development: An Agile Toolkit* (não aberto: citado por conhecimento consolidado), princípio "decidir o mais tarde possível" — embasa: último momento responsável; confirmado nas fontes abertas de blog abaixo.

**Artigos/papers**

- Estudo ICSA 2025 (arXiv 2502.04011) sobre oficina de redução de ancoragem e otimismo na decisão arquitetural — https://arxiv.org/abs/2502.04011 — embasa: ancoragem leva a favorecer a primeira solução; oficina reduz significativamente ancoragem e otimismo; profissionais são mais suscetíveis que estudantes.
- Anton Jansen e Jan Bosch, *Software Architecture as a Set of Architectural Design Decisions*, WICSA 2005 (não aberto: citado por conhecimento consolidado; confirmado por resumos de busca e pelo site de ADRs abaixo) — embasa: arquitetura como conjunto de decisões e evaporação do conhecimento arquitetural.

**Blogs**

- Martin Fowler, "Is Design Dead?" — https://martinfowler.com/articles/designDead.html — embasa: arquitetura como "o que é difícil de mudar", reversibilidade como fonte de redução de complexidade, adiar ou tornar reversível.
- Martin Fowler, Guia de arquitetura de software — https://martinfowler.com/architecture/ — embasa: arquitetura como "as decisões que você gostaria de acertar cedo", entendimento compartilhado e "o que é importante".
- Jeff Bezos, carta aos acionistas (reportagem que a reproduz) — https://fortune.com/2017/05/11/jeff-bezos-shareholder-letter/ — embasa: portas de mão única e de mão dupla, decidir com cerca de 70% da informação, custo de tratar decisão reversível como irreversível (a distinção "Tipo 1 e Tipo 2" e a advertência sobre processo pesado em todas as decisões vêm da carta de 2015, não aberta diretamente: citado por conhecimento consolidado e por resumos de busca).
- Jeff Atwood, "The Last Responsible Moment" — https://blog.codinghorror.com/the-last-responsible-moment/ — embasa: definição do último momento responsável, "decisões por padrão", riscos de decidir cedo e tarde.
- Rebecca Wirfs-Brock, "Agile Architecture Myths 2: Architecture Decisions Should Be Made at the Last Responsible Moment" — https://wirfs-brock.com/rebecca/blog/2011/01/18/agile-architecture-myths-2-architecture-decisions-should-be-made-at-the-last-responsible-moment/ — embasa: crítica ao último momento responsável e proposta do "momento mais responsável".
- Gregor Hohpe, "Architecture: selling options" — https://architectelevator.com/architecture/architecture-options/ — embasa: opções, custo de mudança como preço de exercício, valor da incerteza.

**Sites/guias de referência**

- ADR GitHub organization — https://adr.github.io — embasa: definição de decisão arquitetural, requisito arquiteturalmente significativo, racional como parte da decisão, gestão do conhecimento arquitetural.
