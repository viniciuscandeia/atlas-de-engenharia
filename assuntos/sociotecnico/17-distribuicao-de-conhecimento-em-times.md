---
assunto: sociotecnico
topico: distribuicao-de-conhecimento-em-times
resumo: "Conhecimento sobre o sistema é ativo que se concentra em poucas pessoas; este tópico define como medir a concentração (fator ônibus), quais práticas a reduzem e como preservar a teoria do sistema quando pessoas saem."
quando_ler: "ao definir ownership e escala de um time, ao planejar a saída ou rotação de uma pessoa-chave, ao escolher práticas de disseminação (pareamento, grupo, rotação, leitura de código) ou ao diagnosticar partes do sistema que ninguém ousa tocar"
relacionados: [sociotecnico/06-ownership-de-codigo-e-servicos, sociotecnico/16-onboarding-de-desenvolvedores, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/11-cultura-de-engenharia-e-seguranca-psicologica, sociotecnico/09-evolucao-da-estrutura-de-times, decisoes-e-documentacao, testes-e-qualidade, observabilidade-e-operacao]
---
# Distribuição de conhecimento e fator ônibus

## Conceitos

**Conhecimento como ativo do sistema.** Código, testes e documentos são a parte escrita do sistema. A outra parte vive nas pessoas: por que o desenho é assim, que alternativas foram descartadas, onde estão as armadilhas, como o sistema responde a uma mudança nova. Perder essa parte degrada o sistema mesmo que o código continue intacto. O conhecimento só é ativo da organização se mais de uma pessoa o possui.

**Teoria do sistema (Naur).** Programar é construir uma teoria: a capacidade de (1) explicar a que parte do mundo cada parte do código corresponde, (2) justificar por que cada parte é como é e (3) responder a um pedido novo reconhecendo a semelhança com o que o sistema já faz e projetando a mudança coerente. A teoria é um saber-fazer que se reconhece por analogia, não um conjunto de regras. Consequências diretas:

- Código e documentação transportam a teoria de forma incompleta. Quem altera sem a teoria tende a produzir remendos que quebram a estrutura.
- Um sistema "morre" quando a equipe que detém a teoria se dissolve: continua rodando, mas as mudanças deixam de ser respondidas com inteligência.
- Reviver a teoria só a partir dos textos é, segundo Naur, praticamente impossível; a teoria passa de pessoa para pessoa trabalhando junto.

> Nota (posição minoritária): a tese de Naur é radical ("só com a equipe original"). A prática dominante em engenharia aceita que boa documentação, testes como especificação e registro de decisões recuperam parte considerável da teoria, e usa pareamento e rotação como complemento, não como único meio. Este tópico adota a posição dominante: texto reduz o custo de reconstruir a teoria, convivência o reduz mais.

**Tácito versus explícito.** Conhecimento explícito pode ser escrito e recuperado (contratos, procedimentos, decisões registradas). Conhecimento tácito é intuição, julgamento e hábito (onde o sistema costuma quebrar, que sinal indica problema real, como negociar com um domínio vizinho). O modelo de conversão de Nonaka e Takeuchi descreve quatro movimentos, que também orientam a escolha de prática:

| Movimento | De → para | Prática de engenharia típica |
|---|---|---|
| Socialização | tácito → tácito | pareamento, programação em grupo, acompanhar plantão, mentoria |
| Externalização | tácito → explícito | registro de decisões, explicar em revisão, diagramas, apresentações internas |
| Combinação | explícito → explícito | consolidar documentos, índices, guias de domínio |
| Internalização | explícito → tácito | exercícios práticos, primeiras mudanças guiadas, leitura de código com tarefa |

> Nota (posição minoritária): a literatura crítica aponta que o modelo tem base empírica limitada, supõe um ciclo linear e não explica como surgem ideias novas. Use-o como vocabulário para escolher práticas, não como processo obrigatório.

**Fator ônibus (bus factor, truck factor).** Número mínimo de pessoas que precisariam sair do projeto para que ele fique inviável (parado ou sem quem o compreenda). Fator 1 significa ponto único de falha humano. É proxy da concentração de conhecimento, não medida direta dela.

**Ilha de conhecimento (silo).** Parte do sistema ou do processo cujo conhecimento está retido em uma pessoa ou subgrupo. Sintomas típicos: tudo-ou-nada (ou se sabe tudo ou nada), "cemitério assombrado" (código que ninguém ousa alterar), cópia sem entendimento (parroting) e filas para a mesma pessoa responder.

**Por que concentração acontece.** Quem já sabe faz mais rápido, então recebe o próximo trabalho do mesmo tipo e acumula mais conhecimento (ciclo de reforço). Trabalhar sozinho é eficiente no curto prazo e caro no longo. Fluxo de trabalho sem incentivo explícito à troca converge para ilhas.

**Perda por rotatividade.** Saída, licença, mudança de área e reorganização retiram conhecimento sem aviso. O risco é maior para pessoas que detêm sozinhas uma área, para quem tem mais tempo no sistema e em contextos de crescimento rápido em que a equipe original vira minoria.

## Regras

1. **DEVE** tratar conhecimento concentrado como risco de sistema, registrado e com dono, como se trata um ponto único de falha técnico. Porque: a saída de uma pessoa vira incidente de continuidade sem aviso.
2. **DEVE** medir a concentração periodicamente com pelo menos um indicador objetivo (autoria por área do código) e um subjetivo (levantamento com o time sobre quem consegue mudar e operar cada área). Porque: histórico de alterações mostra quem escreveu, não quem entende; só os dois juntos aproximam a realidade.
3. **DEVE** definir para cada área do sistema um responsável principal e ao menos um secundário com capacidade real de mudar e operar. Porque: redundância declarada é a forma mais barata de elevar o fator mínimo. Ver [Ownership de código, serviços e dados](./06-ownership-de-codigo-e-servicos.md).
4. **DEVE** mirar fator mínimo igual a 2 por área crítica como piso, e acompanhar áreas com fator 1 como dívida com prazo. Porque: dobrar de 1 para 2 é o ganho de maior retorno; além disso o custo marginal sobe.
5. **DEVE** compartilhar trabalho cedo (esboço, desenho, rascunho de mudança antes de pronto). Porque: mais pessoas contextualizam o problema enquanto ele ainda é barato de corrigir.
6. **DEVE** distribuir tarefas de áreas conhecidas por poucos de modo que a pessoa menos experiente conduza com a mais experiente apoiando, e não o contrário. Porque: quem sabe faz mais rápido e reforça a concentração; só inverter o papel transfere conhecimento.
7. **DEVE** planejar transferência antes de qualquer saída conhecida (aviso, licença, mudança de time) com período de convivência, não apenas entrega de documentos. Porque: a teoria passa por trabalho conjunto, e documento isolado transmite pouco.
8. **DEVE** registrar o que é externalizável: decisões e suas razões, restrições não óbvias, mapa do domínio, procedimentos de operação. Detalhes em [Decisões e documentação](../decisoes-e-documentacao/). Porque: reduz o custo de reconstruir a teoria e serve de apoio à convivência.
9. **DEVERIA** usar pareamento como prática padrão para trabalho em áreas de fator baixo, com rotação de pares planejada. Porque: é a forma de socialização de maior largura de banda por pessoa envolvida.
10. **DEVERIA** usar programação em grupo (todo o time em uma mesma tarefa) para decisões de desenho estruturantes, para onboarding intensivo de uma área e para incidentes de aprendizado. Porque: concentra decisão e explicação com todos presentes, ao custo de ocupar várias pessoas em uma tarefa.
11. **DEVERIA** rotacionar pessoas entre áreas em ciclos previsíveis, mantendo uma âncora que dê continuidade. Porque: rotação sem âncora perde contexto; âncora sem rotação recria o silo.
12. **DEVERIA** usar revisão de código também como canal de difusão (revisor de fora da área, perguntas de entendimento, comentários que explicam o porquê). Porque: cada revisão é uma pequena sessão de aprendizado para autor e revisor. A revisão como controle de qualidade é tratada em [Testes e qualidade](../testes-e-qualidade/).
13. **DEVERIA** reservar tempo recorrente e curto para leitura coletiva de código e apresentações internas de áreas. Porque: prática barata, escalável e que obriga a externalizar.
14. **DEVERIA** distribuir a participação em plantão e resolução de incidentes para além do dono, com acompanhamento. Porque: incidente é a situação em que o conhecimento tácito mais é usado e mais é exposto. Procedimentos de operação são tema de [Observabilidade e operação](../observabilidade-e-operacao/).
15. **DEVERIA** garantir segurança psicológica para admitir que não se sabe algo. Porque: sem isso as perguntas deixam de ser feitas e as lacunas ficam escondidas. Ver [Cultura de engenharia, segurança psicológica e incentivos](./11-cultura-de-engenharia-e-seguranca-psicologica.md).
16. **DEVERIA** manter o time estável e próximo do código que mantém; alterar a composição devagar e por vez. Porque: a teoria é mantida pela continuidade, e trocas em bloco equivalem a dissolvê-la. Ver [Evolução da estrutura de times](./09-evolucao-da-estrutura-de-times.md).
17. **EVITAR** valorizar ou recompensar o "herói" que resolve tudo sozinho. Porque: o incentivo produz o silo e o risco que ele concentra.
18. **EVITAR** usar o fator ônibus como meta numérica isolada ou como ranking de pessoas. Porque: a métrica é proxy e vira alvo manipulável; usada para avaliar pessoas, leva a ocultar autoria.
19. **EVITAR** tentar resolver concentração apenas com mais documentação. Porque: documentação transmite a parte explícita; sem convivência a teoria não passa, e o texto envelhece sem dono.
20. **EVITAR** expandir o escopo de áreas por pessoa além da capacidade cognitiva. Porque: espalhar conhecimento sobre tudo para todos estoura a carga do time. Ver [Carga cognitiva de times](./04-carga-cognitiva-de-times.md).
21. **EVITAR** substituir pessoas que detêm a teoria sem período de convivência com quem assume. Porque: o sistema "morre" no sentido de Naur, e as próximas mudanças deixam de seguir o desenho.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Área crítica com fator 1 e a pessoa continua disponível | Parear em toda mudança significativa por um ciclo, com o secundário conduzindo | Se a pessoa já está de saída, programação em grupo intensiva na área + registro de decisões |
| Há saída ou licença prevista | Janela de convivência, secundário conduz mudanças reais, revisão do que foi externalizado | Se sem aviso, reconstruir via histórico, testes, operadores e quem mais tocou; marcar a área como de alto risco |
| Decisão de desenho estruturante com várias pessoas afetadas | Sessão em grupo ou desenho conjunto, com registro da decisão | Se baixo impacto, pareamento ou rascunho enviado cedo para revisão |
| Equipe grande com muitas áreas e pouca rotatividade planejada | Rotação planejada com âncora; primeiro nas áreas de fator 1 | Se equipe pequena, pareamento padrão e secundário explícito basta |
| Conhecimento estável, repetitivo e com demanda regular de novatos | Material escrito + exercício prático guiado | Se muda rápido ou depende de julgamento, convivência e revisão conjunta |
| Perguntas repetidas sobre a mesma área | Externalizar (guia, resposta registrada e achável) e corrigir a fonte | Se pergunta é de julgamento, horário aberto de dúvidas com o responsável |
| Dúvida urgente que bloqueia trabalho | Perguntar ao par ou ao canal do time | Se ambígua ou especializada, horário aberto de dúvidas |
| Time remoto ou distribuído | Pareamento e grupo com compartilhamento de tela, áudio bom e janelas coordenadas; mais registro assíncrono | Se fuso incompatível, revisão com comentários explicativos e gravação de sessões de desenho |
| Indicador de autoria sugere fator baixo | Confirmar com levantamento do time antes de agir | Se o levantamento discorda, investigar (autoria por geração automática, formatação, migração em massa) |
| Pessoa nova que deve assumir uma área | Trabalho conjunto na própria máquina da pessoa nova, contexto prévio e mudanças reais pequenas | Ver [Onboarding de desenvolvedores](./16-onboarding-de-desenvolvedores.md) |
| Código que ninguém ousa alterar | Reconstruir a teoria (leitura coletiva, testes de caracterização, perguntar a quem tocou), só então alterar | Se ninguém restou, tratar como sistema morto: decidir entre reescrever o problema e isolá-lo |

> Nota (posição minoritária): parte da prática defende que revisão de código, por ser assíncrona e superficial, não substitui o pareamento como difusão; outra parte vê pareamento obrigatório o tempo todo como custoso e fatigante. A posição adotada: pareamento como padrão sensato com exceções negociadas, limitado em duração diária, mais revisão como complemento.

> Nota (posição minoritária): defensores de programação em grupo em tempo integral relatam ganhos de aprendizado contínuo e de qualidade. Medição controlada de custo-benefício é escassa; a evidência é majoritariamente de relatos de experiência. Trate como experimento do time, não como regra geral.

## Checklist

**Ao planejar**

- [ ] Mapeei as áreas do sistema e, para cada uma, quem altera e quem opera hoje.
- [ ] Cada área crítica tem responsável principal e secundário nomeados, com capacidade real.
- [ ] Defini o indicador objetivo (autoria por área) e o subjetivo (levantamento) e a frequência de medição.
- [ ] Listei as áreas com fator 1 e dei a cada uma um plano e um prazo.
- [ ] Reservei capacidade (tempo) para pareamento, rotação e leitura coletiva no planejamento do ciclo; não está "por fora".
- [ ] A distribuição de tarefas coloca a pessoa menos experiente na condução em áreas de fator baixo.
- [ ] Para saídas ou licenças previstas, existe janela de convivência e plano de transferência.
- [ ] O desenho estruturante tem registro de decisão com razões e alternativas descartadas.
- [ ] Verifiquei a carga cognitiva: ninguém é responsável por áreas demais.
- [ ] Os incentivos não premiam o herói individual.

**Ao revisar**

- [ ] O fator estimado por área mudou desde a última medição e por quê.
- [ ] Os secundários realmente fizeram mudanças e operaram a área no último ciclo.
- [ ] Revisões foram feitas por pessoas de fora da área em parte significativa das mudanças.
- [ ] Houve incidentes em que só uma pessoa conseguiu agir; abri ação de transferência.
- [ ] Perguntas repetidas viraram registro achável.
- [ ] As áreas mais mexidas não dependem de uma única pessoa.
- [ ] Novas pessoas conseguiram assumir mudanças reais em prazo aceitável (indicador de transferência).
- [ ] O indicador objetivo foi lido junto do levantamento; discrepâncias foram investigadas.
- [ ] A rotação mantém âncora e não gerou perda de contexto relevante.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma pessoa autora de grande parte do histórico de uma área, e todas as dúvidas vão a ela | Secundário conduz mudanças com apoio; mover perguntas para canal do time |
| Tarefas da área sempre vão para quem "faz mais rápido" | Distribuir deliberadamente à pessoa menos experiente com apoio |
| Código que ninguém ousa mexer ("cemitério assombrado") | Testes de caracterização, leitura coletiva, registro das razões, depois mudança em pequenos passos |
| Entrega de conhecimento resumida a "documentei tudo" no último dia | Convivência prévia com mudanças reais conduzidas pelo sucessor |
| Pessoa indispensável que nunca tira folga ou férias | Tratar como incidente de risco; forçar ausência planejada com cobertura |
| Pareamento só entre os mesmos dois | Rotação planejada de pares com âncora |
| Pareamento obrigatório 8 horas por dia | Limitar duração, alternar com tempo individual e pausas |
| Pareamento em que o sênior digita e o júnior observa | Alternar teclado; deixar o menos experiente conduzir; esperar antes de corrigir |
| Revisões que aprovam sem perguntas e sempre pelos mesmos revisores | Incluir revisor de fora da área e exigir explicação do porquê nas partes não óbvias |
| Fator ônibus tratado como meta de painel | Usar como alerta e conversa; combinar com levantamento; não ranquear pessoas |
| Documentação extensa, desatualizada e sem dono | Reduzir ao que tem dono e é revisado; mover o resto para convivência |
| Reorganização que troca a maior parte do time de uma área de uma vez | Trocar em partes, com sobreposição e âncora |
| Pessoas que não admitem não saber | Trabalhar segurança psicológica; liderança modela admitir lacunas |
| Rotatividade alta e conhecimento recomeçado a cada ciclo | Reduzir causas de saída; manter núcleo estável; registrar teoria essencial |
| Todos sabem um pouco de tudo e ninguém domina nada | Reavaliar escopo por time; definir profundidade por área (principal, secundário, consulta) |

## Exemplo agnóstico

Cálculo simples de fator ônibus por área a partir do histórico de alterações, seguido de decisão de ação. O indicador de autoria combina quem criou, quanto contribuiu e quanto outros alteraram depois (peso decrescente por alteração alheia). Os coeficientes são os do artigo de origem (Avelino et al.); calibre com o levantamento do time.

```
# Entrada: para cada arquivo, lista de (pessoa, nº de alterações, criou?, nº de alterações de outros)
# Saída: fator ônibus por área e plano de ação

função autoria(pessoa, arquivo):
    primeira = 1 se pessoa criou o arquivo senão 0
    próprias = alterações da pessoa no arquivo
    alheias  = alterações de outras pessoas no arquivo
    retorna  BASE + 1.098*primeira + 0.164*próprias - 0.321*ln(1 + alheias)   # BASE = 3.293

função autores_do_arquivo(arquivo):
    pontos = { p: autoria(p, arquivo) para p em pessoas_ativas }
    se pontos é vazio: retorna {}               # ninguém ativo: arquivo órfão
    máx = máximo(pontos)
    # dois cortes: forte em relação ao maior E em termos absolutos.
    # sem o segundo, quem fez uma alteração marginal vira "autor" de arquivo que ninguém domina
    retorna { p | pontos[p] > 0.75 * máx e pontos[p] >= BASE }

função fator_onibus(área):
    arquivos = arquivos_da(área)
    se arquivos é vazio: retorna sem_dado
    autores = { f: autores_do_arquivo(f) para f em arquivos }
    removidos = {}
    laço:
        órfãos = contar(f em arquivos onde autores[f] - removidos é vazio)
        se órfãos / tamanho(arquivos) > 0.5: retorna tamanho(removidos)   # 0 = área já sem autores
        # remove quem mais é autor de arquivos ainda cobertos
        removidos += pessoa_com_mais_arquivos_cobertos(autores, removidos)

# Combinação com levantamento subjetivo
para cada área:
    f_obj  = fator_onibus(área)
    f_subj = quantas pessoas dizem conseguir mudar e operar a área sozinhas
    f = mínimo(dos valores com dado)        # postura conservadora; sem nenhum dado, tratar como 0
    se f <= 1:
        ação = "plano de transferência: secundário conduz, par fixo por um ciclo, registrar decisões"
    senão se f == 2 e área é crítica:
        ação = "rotação planejada, revisão por pessoa de fora da área"
    senão:
        ação = "monitorar"
    registrar(área, f_obj, f_subj, ação, prazo, dono)

# Ressalvas de leitura
# - Excluir de "autoria" geração automática, reformatação em massa e importações.
# - Histórico de alterações mede quem escreveu, não quem entende.
# - Levantamento subjetivo captura o conhecimento de operação e de domínio que o histórico não vê.
```

Plano de transferência para uma saída prevista (esquema neutro):

```
semana 0  : levantar o que a pessoa sabe e ninguém mais sabe (lista de assuntos)
semana 1-2: pessoa-sucessora conduz mudanças reais, a pessoa que sai apoia (inverte os papéis)
semana 2-3: sucessor atende dúvidas de operação em um incidente simulado ou plantão acompanhado
semana 3-4: registro das decisões e restrições externalizáveis, revisadas pelo sucessor
semana 4  : verificação: sucessor altera e libera uma mudança sem ajuda; se não, estender
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 3 "Knowledge Sharing" — https://abseil.io/resources/swe-book/html/ch03.html — embasa: conhecimento humano versus escrito, ilhas de informação, ponto único de falha, código como conhecimento transcrito, revisão como difusão, segurança psicológica, mentoria e acompanhamento de novatos.
- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 2 "How to Work Well on Teams" — https://abseil.io/resources/swe-book/html/ch02.html — embasa: definição de fator ônibus, responsável principal e secundário, compartilhar o trabalho cedo, risco do trabalho solitário.
- Ikujiro Nonaka, Hirotaka Takeuchi, *The Knowledge-Creating Company*, cap. 3 (conversão do conhecimento) — https://en.wikipedia.org/wiki/SECI_model_of_knowledge_dimensions (resumo do modelo; o livro não foi aberto: citado por conhecimento consolidado) — embasa: tácito versus explícito, quatro modos de conversão, crítica ao modelo.
- Woody Zuill, Kevin Meadows, *Software Teaming: A Mob Programming, Whole-Team Approach* (não aberto: citado por conhecimento consolidado, caps. sobre rotação do navegador e aprendizado contínuo) — https://www.jamesshore.com/v2/books/aoad2/mob_programming (apenas a introdução da prática de programação em grupo foi aberta) — embasa: origem da programação em grupo a partir de dojos e uso pelo time inteiro em uma só tarefa.

**Artigos/papers**

- Peter Naur, "Programming as Theory Building", 1985 (transcrição) — https://gist.github.com/onlurking/fc5c81d18cfce9ff81bc968a7f342fb1 — embasa: definição de teoria, três componentes, insuficiência de documentação, morte e revival do programa, implicações para a equipe.
- Guilherme Avelino, Leonardo Passos, André Hora, Marco Tulio Valente, "A Novel Approach for Estimating Truck Factors", 2016 — https://arxiv.org/abs/1604.06766 — embasa: definição de fator ônibus como proxy de concentração de conhecimento, estimativa automatizada a partir do histórico, 65% de 133 sistemas com fator menor ou igual a 2, validação com desenvolvedores. Fórmula do grau de autoria, cortes de 0,75 (relativo) e 3,293 (absoluto) e laço de remoção conferidos no texto (seção III): https://arxiv.org/pdf/1604.06766.
- Jabrayilzade et al., "Bus Factor In Practice", ICSE SEIP 2022 — https://arxiv.org/abs/2202.01523 — embasa: levantamento com 269 engenheiros mostrando relevância do problema, estimativa combinando histórico com revisões e reuniões, necessidade de validar o indicador com a opinião das pessoas.

**Blogs**

- Birgitta Böckeler, Nina Siessegger, "On Pair Programming" — https://martinfowler.com/articles/on-pair-programming.html — embasa: estilos de pareamento, rotação de pares com âncora, armadilhas (duração diária, dominar o teclado, desequilíbrio de poder), pareamento como difusão e onboarding, limite de trabalho em andamento.

**Sites/guias de referência**

- Wikipedia, "SECI model of knowledge dimensions" — https://en.wikipedia.org/wiki/SECI_model_of_knowledge_dimensions — embasa: definição dos quatro modos, conceito de ba e críticas ao modelo.
- James Shore, *The Art of Agile Development, 2ª ed.*, prática de programação em grupo — https://www.jamesshore.com/v2/books/aoad2/mob_programming — embasa: origem e nomenclatura (ensemble, mob) da programação em grupo.
