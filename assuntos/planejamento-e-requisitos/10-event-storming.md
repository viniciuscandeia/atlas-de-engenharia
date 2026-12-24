---
assunto: planejamento-e-requisitos
topico: event-storming
resumo: Oficina colaborativa de descoberta de domínio baseada em eventos de domínio numa linha do tempo, em três formatos (big picture, processo, design de software), que produz linguagem comum, hotspots, candidatos a bounded contexts e insumo de backlog.
quando_ler: ao precisar descobrir ou alinhar um domínio complexo com especialistas e engenharia, ao planejar/facilitar uma oficina de modelagem, ou ao extrair contextos, linguagem e backlog de um mural de eventos
relacionados: [planejamento-e-requisitos/06-linguagem-ubiqua, planejamento-e-requisitos/07-subdominios-e-destilacao-do-dominio, planejamento-e-requisitos/08-bounded-contexts, planejamento-e-requisitos/09-context-mapping, planejamento-e-requisitos/11-domain-storytelling-e-modelagem-colaborativa, planejamento-e-requisitos/13-historias-de-usuario-e-fatiamento, planejamento-e-requisitos/14-criterios-de-aceite-e-bdd, planejamento-e-requisitos/05-riscos-premissas-e-incertezas, arquitetura-e-estilos, mensageria-e-processamento-assincrono, design-de-codigo]
---
# Event storming

## Conceitos

**O que é.** Event storming é uma oficina presencial (ou remota, com ressalvas) em que pessoas com perguntas (engenharia, produto, design) e pessoas com respostas (especialistas de negócio) modelam juntas um processo ou uma linha de negócio como sequência de **eventos de domínio** numa linha do tempo, usando notas adesivas coloridas sobre uma superfície grande. O valor principal é o processo (aprendizado compartilhado, conflitos de entendimento tornados visíveis, vocabulário comum), não o mural em si. O mural é subproduto. A frase-guia: o que vai para produção é o entendimento dos desenvolvedores, não o conhecimento dos especialistas. A oficina existe para fechar essa distância antes de escrever código.

**Por que eventos primeiro.** Evento de domínio é um fato relevante para o especialista, escrito no passado ("Pedido confirmado"). Pessoas não técnicas o entendem sem treino, ele ordena o fluxo no tempo, não depende de estrutura de dados nem de tecnologia e traduz-se bem em comportamento de software. O modelo resultante é comportamental, não um modelo de dados. Teste prático de relevância: o negócio registraria isso à mão no fim do dia? "Oferta exibida" normalmente não passa; "Pedido pago" passa.

**Três níveis (formatos).** O criador do formato hoje fala em "receitas" com base comum e coberturas diferentes; a literatura converge em três níveis:

| Nível | Pergunta que responde | Participantes | Elementos | Saída típica |
|---|---|---|---|---|
| **Big picture** | Como funciona a linha de negócio inteira? Onde estão os conflitos, gargalos e oportunidades? | 10 a 30+ (grupos menores também funcionam; ver Decisões) | eventos, hotspots, oportunidades, atores, sistemas, valor, eventos pivotais, raias (opcional), contextos emergentes | visão compartilhada, lista de hotspots, candidatos a contextos, primeiro glossário |
| **Processo (process modeling)** | Como um processo específico funciona hoje ou deve funcionar? Onde estão gargalos e o que desacoplar? | grupo menor, focado no processo | eventos + comandos/ações, políticas, modelos de leitura/informação, atores, sistemas externos, com cores aplicadas de forma rígida | fluxo detalhado com decisões, informações necessárias e reações automáticas ou manuais |
| **Design de software (software design)** | Como construir um comportamento crítico, dentro de um contexto, com linguagem e modelo comuns? | engenharia + especialistas do contexto | tudo do nível de processo + restrições/regras de consistência (agregados) | modelo orientado a eventos de um contexto, regras de consistência, base para o código |

Há ainda a visão de "estilos" por finalidade: melhorar uma organização, vislumbrar um ecossistema novo, explorar a dinâmica de serviços novos, desenhar software crítico. Mesmo conjunto de ferramentas, objetivo diferente.

**Notação e significado.** As cores não são normativas: existe uma convenção dominante, mas fontes divergem em vários elementos. Regra operacional: **declarar a legenda no início e mantê-la visível**. A convenção dominante:

| Elemento | Cor (convenção dominante) | Significado | Nível |
|---|---|---|---|
| Evento de domínio | laranja | Algo relevante que aconteceu, verbo no passado | todos |
| Hotspot | rosa neon (ou vermelho, conforme a fonte), nota levemente girada | Conflito, inconsistência de linguagem, dúvida, objeção, atrito ou assunto adiado | todos |
| Oportunidade | verde | Contraparte positiva do hotspot; entra depois que a linha do tempo está consistente | big picture |
| Ator/agente | amarelo pequeno | Pessoa, equipe, departamento (ou o tempo) em torno dos eventos | big picture e processo |
| Sistema | rosa largo (ou roxo, conforme a fonte) | Sistema de TI implantável que resolve problema do domínio, de planilha a serviço; também organizações e áreas externas | todos |
| Valor | notas pequenas verde/vermelha | Onde valor é gerado (verde) ou perdido (vermelho), como em mapa de fluxo de valor | big picture |
| Evento pivotal | marca vertical (fita) cruzando a linha do tempo | Poucos eventos de maior significância; mudança de fase ou de contexto | big picture |
| Raia | faixa horizontal | Fluxos paralelos por ator ou departamento; opcional (atrai quem vem de modelagem de processos) | big picture |
| Comando/ação | azul | Decisão, intenção ou ação, iniciada por ator ou automação; imperativo ("Confirmar pedido") | processo e design |
| Política | lilás (ou rosa/roxo, conforme a fonte) | "Sempre que X acontecer, fazemos Y"; reação manual ou automática entre evento e comando; também chamada de reator ou "detector de mentiras", pois costuma esconder mais do que parece | processo e design |
| Modelo de leitura / informação | verde (conflita com oportunidade; ver nota) | Informação de que o ator precisa para decidir antes de emitir o comando; tela, relatório, notificação | processo e design |
| Restrição / agregado | amarelo grande (pálido) | Regra de consistência de negócio exigida para executar um comando; "agregado" é o termo mais antigo e é considerado jargão pelos especialistas | design |
| Definição | branco (em algumas receitas) | Termo e seu significado acordado | todos |

> Nota (convenções conflitantes): verde significa "oportunidade" no big picture e "modelo de leitura" no processo; amarelo significa "ator" no big picture e "agregado" no design; política e sistema externo mudam de cor entre guias. Os níveis raramente se misturam numa sessão, mas a legenda visível evita confusão. Conteúdos que citam "agregado" em amarelo logo após comandos refletem o formato mais antigo (2013: evento, comando, agregado). O formato recente nomeia o mesmo conceito como restrição ou regra de consistência de negócio.

**Os elementos como gramática.** Os padrões básicos de leitura do mural são: `ator -> comando -> evento`, `evento -> política -> comando`, `modelo de leitura -> ator -> comando`, e `sistema externo -> comando` ou `evento -> sistema externo` nas fronteiras. Ao final do nível de processo, todo comando deve ter um disparador: um ator, uma política ou um sistema externo. Comando sem disparador é lacuna de modelo.

**Fases de uma sessão big picture.** Base comum: (1) exploração caótica, (2) imposição da linha do tempo, (3) hotspots, (4) pessoas e sistemas, (5) oportunidades, valor e priorização. Variações adicionam eventos pivotais, narrativa explícita e narrativa reversa. A ordem e a presença de cada passo são opcionais: "base comum, coberturas diferentes".

> Fora de escopo deste tópico: outras oficinas de modelagem colaborativa ([domain storytelling e modelagem colaborativa](./11-domain-storytelling-e-modelagem-colaborativa.md)); arquitetura orientada a eventos e event sourcing ([arquitetura e estilos](../arquitetura-e-estilos/)); projeto detalhado de agregados ([design de código](../design-de-codigo/)); transporte de eventos ([mensageria e processamento assíncrono](../mensageria-e-processamento-assincrono/)).

**O que o mural entrega para o resto do planejamento.**

- Vocabulário: termos disputados e definições registrados (insumo de [linguagem ubíqua](./06-linguagem-ubiqua.md)).
- Candidatos a fronteiras: eventos pivotais, rupturas de vocabulário, raias verticais e grupos de eventos indicam bounded contexts emergentes (insumo de [bounded contexts](./08-bounded-contexts.md), [subdomínios](./07-subdominios-e-destilacao-do-dominio.md) e [context mapping](./09-context-mapping.md)).
- Hotspots: dúvidas, riscos e premissas a validar (insumo de [riscos, premissas e incertezas](./05-riscos-premissas-e-incertezas.md)).
- Pares comando-evento: base de histórias e exemplos ([histórias de usuário e fatiamento](./13-historias-de-usuario-e-fatiamento.md), [critérios de aceite e BDD](./14-criterios-de-aceite-e-bdd.md)).

## Regras

1. **DEVE** definir objetivo, escopo e a pergunta que a saída precisa responder antes de convidar ninguém. Porque: sem escopo a sessão derrapa para detalhe desnecessário, e escopo "a empresa inteira" ou "o pipeline técnico" produz mural inútil. Escopo bom é uma frase que atravessa várias equipes, cabe numa parede e ninguém possui de ponta a ponta.
2. **DEVE** convidar os dois grupos: quem tem as perguntas (engenharia, produto, design) e quem tem as respostas (especialistas de negócio que entendem o problema). Porque: sem especialistas, desenvolvedores preenchem lacunas com suposição; sem engenharia, o modelo não chega ao software. Não confundir especialista de negócio com usuário do sistema.
3. **DEVE** fornecer superfície de modelagem praticamente ilimitada (rolo de papel longo, em torno de 6 a 8 metros no big picture; quadro virtual sem bordas na versão remota), sem cadeiras e sem mesa central. Porque: espaço limitado faz as pessoas segurarem eventos; mesa e cadeiras tiram as pessoas da parede e reduzem a participação.
4. **DEVE** manter uma legenda visível e introduzir cada elemento só quando necessário. Porque: cores variam entre guias; participantes novos precisam de referência e a notação demais no início paralisa.
5. **DEVE** começar pela exploração caótica: escrita individual, simultânea e silenciosa de eventos, um por nota, sem ordenar, sem discutir, sem corrigir. Porque: gera volume e expõe conhecimento disperso sem que o mais sênior imponha a versão dele.
6. **DEVE** escrever eventos no passado, sem o ator no nome ("Item adicionado ao carrinho", não "Cliente adicionou item"). Porque: ator no nome impõe fronteira mental cedo e dificulta que outros reconheçam o evento.
7. **DEVE** usar a imposição da linha do tempo como o momento de conflito produtivo: ordenar da esquerda para a direita, remover duplicatas só depois de confirmar que significam a mesma coisa para todos, mostrar fluxos paralelos de cima para baixo, e transformar cada discordância em hotspot em vez de resolvê-la na hora. Porque: o mesmo termo com sentidos diferentes é o sinal mais valioso do mural (candidato a fronteira de contexto) e debate precoce consome o tempo dos especialistas.
8. **DEVE** tratar hotspot como registro, não como debate: anotar, seguir adiante, e revisitar quando o fluxo estiver consistente. Porque: o facilitador que resolve tudo na hora perde o fluxo; o que fica sem dono some.
9. **DEVE** adicionar atores, sistemas, valor e oportunidades só depois de a linha do tempo estar consistente, e sem obrigar a marcação de todo evento. Porque: atores devem provocar conversa onde o comportamento depende do papel, não virar preenchimento.
10. **DEVE** terminar toda sessão com saída acordada: fotos, lista de hotspots com dono, glossário inicial, próximos passos e responsáveis. Porque: sem dono e sem data o mural vira decoração.
11. **DEVE** fechar o nível de processo com todo comando tendo disparador (ator, política ou sistema externo) e todo ator de decisão com seu modelo de leitura. Porque: é o critério objetivo de que o fluxo está completo o suficiente para desenhar software.
12. **DEVERIA** facilitar com neutralidade: não precisa dominar o domínio, faz perguntas óbvias, comete erros deliberados (colocar um evento fora de lugar) para provocar correção e dá feedback sobre a dinâmica do grupo ("metade da sala está no celular") em vez de impor ação. Porque: perguntas ingênuas liberam quem tem medo de expor ignorância ou de contrariar o chefe na sala.
13. **DEVERIA** identificar eventos pivotais cedo (logo após a primeira ordenação aproximada), antes de brigar pela ordem fina. Porque: poucos eventos de mudança de fase dão estrutura ao mural e sugerem fronteiras.
14. **DEVERIA** fazer percurso narrativo (um narrador conta o fluxo da esquerda para a direita; a plateia interrompe quando algo não bate) e, quando houver lacuna, narrativa reversa (do último evento para trás: o que precisava ser verdade antes?). Porque: lacunas e premissas escondidas só aparecem quando alguém precisa justificar a sequência.
15. **DEVERIA** limitar o grupo por formato: sessões de processo e design com até cerca de 7 a 10 pessoas; big picture maior apenas com mais de um facilitador. Porque: acima disso, parte do grupo para de contribuir.
16. **DEVERIA** acordar regras do jogo na abertura (todo evento é válido, duplicata é aceitável, escrever antes de falar, nota de pergunta em vez de resposta imediata, celular fora). Porque: segurança psicológica explícita aumenta o volume e a honestidade do mural.
17. **DEVERIA** registrar o resultado em até 24 horas (fotos sobrepostas do mural, transcrição de eventos, sistemas e hotspots, resumo aos participantes) e repetir o big picture periodicamente. Porque: o mural envelhece e o que não é transcrito se perde.
18. **DEVERIA** preferir o modelo comportamental (eventos, comandos, regras) ao modelo de dados e adiar decisões de estrutura de persistência. Porque: o formato foi criado para expor comportamento, e estruturas de dados cedo restringem a exploração.
19. **EVITAR** usar a oficina para domínio simples ou óbvio (passos sequenciais, sem regra de negócio relevante). Porque: custo alto de reunir pessoas para pouco aprendizado.
20. **EVITAR** impor estrutura (fita, raias, colunas, ordem) durante a exploração caótica ou cedo demais na linha do tempo. Porque: estrutura prematura esconde divergências e suprime conhecimento que os participantes ainda iriam expor.
21. **EVITAR** perseguir completude. Porque: o modelo de um domínio real fica enorme, intimida e a maior parte do valor está nos pontos de atrito; aceitar incompletude torna a sessão mais curta e mais útil.
22. **EVITAR** que o facilitador "ensine" o domínio ou decida o que é evento. Porque: o grupo precisa depender das próprias conclusões, não da opinião do facilitador.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A pergunta é "como a linha de negócio inteira funciona e onde dói" | Big picture com 8 a 20+ pessoas, dia inteiro ou dois | Se o escopo cabe em um processo, vá direto ao nível de processo |
| O objetivo é entender, redesenhar ou decompor um processo específico | Nível de processo, sessões de 2 a 4 horas com pausas a cada ~90 min, uma por processo | Se o processo é trivial, escreva o fluxo diretamente sem oficina |
| Vai construir comportamento crítico dentro de um contexto | Nível de design, com saída do nível de processo como entrada | Se não há saída de processo, faça antes o nível de processo para o fluxo em questão |
| A equipe não conhece o domínio | Abordagem exploratória: comece por um ou mais eventos centrais e olhe para trás e para frente | Se conhecem partes, abordagem delimitada: fixe evento inicial e final do trecho |
| O grupo passa de ~15 a 20 pessoas | Dois facilitadores (um vigia a parede, outro a sala) | Um facilitador até esse tamanho |
| Fronteiras não emergem da linha do tempo | Introduza uma âncora visual (por exemplo, raias por equipe ou caso de uso) para raciocinar sobre partes do processo | Se já emergiram (rupturas de vocabulário, eventos pivotais), siga para nomear contextos |
| Há desacordo de termos entre áreas | Hotspot + definição registrada; trate como candidato a fronteira de contexto | Se o termo é só sinônimo, unifique na linguagem ubíqua |
| Sessão remota | Dois ou três blocos de ~2 h por dia no máximo; grupo de processo/design até 7; câmeras ligadas; um editor por vez ("mob") em processo e design | Presencial sempre que possível, sobretudo no big picture |
| O objetivo é só alinhar vocabulário entre não desenvolvedores | Formato mínimo: eventos e sistemas, sem comandos e agregados | Software: avance a comandos, políticas, modelos de leitura e restrições |
| Há hierarquia forte na sala (diretoria presente) | Quem está na linha de frente escreve e vota primeiro; voto anônimo; sponsor abre e sai | Sem desequilíbrio, voto aberto simples |
| Muitos hotspots | Agrupar em temas, votar (poucos pontos por pessoa), os 3 a 5 principais viram sessões de processo | Poucos hotspots: resolver todos antes do próximo encontro |

> Nota (posição minoritária 1, remoto): o criador do formato foi cético quanto a sessões remotas, porque colaboração e compartilhamento perdem qualidade sem co-localização; a prática dominante em 2020 em diante adotou o remoto com adaptações (sessões curtas, grupo pequeno, facilitador que lê a energia do grupo). Para big picture remoto não há evidência sólida; trate como risco.

> Nota (posição minoritária 2, tamanho do grupo): o texto original de 2013 sugere 6 a 8 pessoas; o glossário de referência da comunidade fala em 10 a 30+ para big picture; um livro de DDD recomenda não passar de ~10 para que todos contribuam. Regra operacional: o big picture tolera grupos maiores se houver facilitação adicional; processo e design não toleram.

> Nota (posição minoritária 3, raias): raias horizontais por ator ou departamento melhoram a leitura, mas o glossário de referência as descreve como tentação típica de quem vem de modelagem de processos e as marca como opcionais, porque podem substituir a conversa sobre a sequência real por uma divisão organizacional.

### Como executar: preparação

**Antes de convidar**

- Definir objetivo e a pergunta que a saída responde ("onde devem ficar as fronteiras dos times?", "onde está o gargalo do pedido ao pagamento?").
- Definir escopo em uma frase e a abordagem (exploratória ou delimitada por evento inicial/final).
- Escolher o nível. Se o escopo for amplo e a decisão for sobre times, big picture; se for sobre um processo, processo; se for sobre construir, design.
- Definir o papel do sponsor (abre a sessão com o porquê e sai), os dois grupos de convidados e a cobertura de todas as fatias do negócio (duas pessoas por fatia: um especialista profundo e um olhar novo).
- Escolher o narrador do percurso: alguém que sabe muito, mas não tudo, e que não seja a pessoa mais sênior.

**Sala e material**

- Parede longa (6 a 8 m no big picture), papel de rolo fixado com fita, notas em várias cores e formatos, um marcador preto de ponta fina por participante mais reservas, fita crepe, mesa de material fora do centro, legenda visível, sem cadeiras, janelas abertas e comida por perto.
- Para remoto: quadro virtual com legenda, modelos de nota prontos, dois monitores por participante (vídeo e quadro), temporizador visível.
- Praticar a sessão num grupo seguro antes de levar à alta gestão.

**Convite**

- Dizer o objetivo, o que é event storming e que não é reunião de status. Informar horário sem interrupções e que laptops ficam fechados.

### Como executar: facilitação passo a passo (big picture)

1. **Abertura e check-in.** Cada pessoa diz brevemente como chega (não histórias de trabalho); o facilitador fala primeiro e dá o tom. Acordar regras. Explicar o evento de domínio e o teste de relevância. Lembrar que a técnica é ferramenta, não meta.
2. **Exploração caótica.** Escrita individual e silenciosa; o facilitador pode colocar um evento semente no centro. Parar quando o ritmo de novas notas cair. Em sessões de dia inteiro, o volume esperado é de centenas de notas; poucas dezenas indicam problema (timidez, escopo ou participantes errados). Observar onde há discussão espontânea e anotar termos desconhecidos.
3. **Impor a linha do tempo.** Ordenar, deduplicar, expor ramos e fluxos paralelos. Fluxo feliz primeiro; depois alternativas e erros. Hotspots para discordâncias. Evitar fita e colunas cedo.
4. **Eventos pivotais.** Escolher alguns eventos que dividem o fluxo em fases e marcar com linha vertical. Esse passo é frequentemente pulado por iniciantes e é um dos mais produtivos.
5. **Narrativa reversa.** Do último evento para trás: "o que precisou acontecer antes?", "e se isso não acontecesse?", "e se acontecesse 10% ou 150% das vezes?". Espere dezenas de eventos novos nos trechos iniciais.
6. **Percurso explícito.** Um narrador percorre a linha do tempo inteira; a plateia interrompe quando algo não bate. Interrupções viram hotspots, não debates. Trocar o narrador quando cansar.
7. **Pessoas e sistemas.** Atores e sistemas onde há dependência de papel ou ação especial; não marcar todos os eventos.
8. **Hotspots, oportunidades e valor.** Revisar à distância; marcar valor e perda; agrupar hotspots em temas.
9. **Priorização.** Cada pessoa recebe poucos votos (pontos ou setas) para os hotspots mais relevantes. Linha de frente vota primeiro ou voto anônimo.
10. **Encerramento.** Resumir aprendizados, apontar hotspots mais votados, listar termos para o glossário, definir próximos passos com responsável, coletar feedback (por exemplo, retorno sobre o tempo investido), check-out em roda. Fotografar o mural em sobreposição.

**Papel do facilitador.** Chega primeiro e sai por último; mantém neutralidade; equilibra intervenção e silêncio; faz pequenas provocações observacionais ("há discussão forte aqui", "há gente conversando longe da parede") e depois recua; pergunta o óbvio; evita ser o dono do vocabulário.

### Como executar: do big picture ao processo e ao design

**Nível de processo.** Escolha um dos hotspots mais votados ou um processo do mural. Aplique as cores de forma rígida (isso muda a dinâmica do grupo) e percorra:

1. Fluxo de eventos já ordenado (reaproveitar o do big picture quando existir).
2. Para cada evento relevante, o comando/ação que o causa ("o que dispara isso?").
3. Quem emite o comando (ator) ou que política o dispara ("sempre que X, faça Y"; anotar critério de decisão, ex.: só para clientes prioritários).
4. Para cada decisão humana, o modelo de leitura necessário (tela, relatório, notificação).
5. Sistemas externos que emitem comandos ou recebem notificações de eventos.
6. Hotspots remanescentes: gargalos, passos manuais, documentação ausente, conhecimento ausente.
7. Critério de saída: todo comando tem disparador; toda decisão tem a informação que precisa; todo hotspot tem dono ou decisão adiada explícita.

**Nível de design.** Entra quando há decisão de construir (e a saída do processo existe):

1. Agrupar comandos e eventos relacionados em torno da regra de consistência que os governa (restrição/agregado): o componente que recebe um comando, decide se executa e emite evento(s). A descoberta vai de fora para dentro, a partir do fluxo de negócio, não do esquema de dados. Detalhe de projeto de agregados fica em [design de código](../design-de-codigo/).
2. Nomear a regra de consistência em linguagem do negócio ("um pedido não pode ser confirmado sem estoque reservado").
3. Procurar agregados próximos na funcionalidade ou acoplados por políticas: grupos deles são candidatos a bounded contexts.
4. Registrar o modelo de leitura de cada contexto e as integrações (eventos publicados, comandos recebidos). Arquitetura orientada a eventos e event sourcing são tema de [arquitetura e estilos](../arquitetura-e-estilos/); transporte de eventos é tema de [mensageria](../mensageria-e-processamento-assincrono/).
5. Validar o modelo em código pequeno cedo: implementar o fluxo mais crítico e comparar com o mural.

**Sequência de 10 passos em uma sessão única (processo + design, referência de livro).** (1) exploração de eventos; (2) linha do tempo com fluxo feliz e alternativas; (3) pontos de dor; (4) eventos pivotais; (5) comandos e atores óbvios; (6) políticas para comandos sem ator; (7) modelos de leitura; (8) sistemas externos; (9) agregados; (10) bounded contexts. Para uma organização nova na técnica: execute os passos 1 a 4 para o quadro geral e, depois, a sequência completa para cada processo relevante.

### Como executar: derivar bounded contexts, linguagem e backlog do mural

**Bounded contexts.** Sinais no mural, em ordem de confiança:

1. Mesmo termo com significados diferentes em regiões do mural (hotspot de linguagem). É o sinal mais forte: modelos diferentes convivem.
2. Eventos pivotais: pontos em que a fase, o responsável ou o vocabulário muda.
3. Lacunas e rupturas visuais: um grupo denso de eventos, poucos eventos, outro grupo denso.
4. Raias verticais: sequências de eventos em várias raias que operam juntas indicam capacidade de negócio ou contexto.
5. Agregados acoplados por políticas: agregados que reagem uns aos outros o tempo todo tendem a pertencer ao mesmo contexto; os que só trocam eventos esparsos tendem a fronteira.
6. Equipes ou ferramentas diferentes resolvendo o mesmo problema de modos diferentes.

Procedimento: desenhar fronteiras provisórias (fita ou contorno, claramente marcadas como candidatas), nomear cada candidato com substantivo do negócio, listar os termos próprios de cada um e os eventos que cruzam a fronteira (esses cruzamentos são os contratos entre contextos), e levar o resultado a [bounded contexts](./08-bounded-contexts.md) e [context mapping](./09-context-mapping.md). Fronteira de mural é hipótese, não decisão: valide com [análise de subdomínios](./07-subdominios-e-destilacao-do-dominio.md), restrições de equipe e custo.

**Linguagem.** Todo termo disputado, toda definição dada por um especialista e todo sinônimo observado vão para o glossário (em nota branca durante a sessão ou em lista paralela do facilitador). Esse é o primeiro rascunho da [linguagem ubíqua](./06-linguagem-ubiqua.md). Cada termo carrega o contexto onde vale.

**Backlog.** Pares comando-evento viram histórias candidatas ("como ator, emito comando para que evento aconteça") e são a base para [fatiamento](./13-historias-de-usuario-e-fatiamento.md); regras de política e restrição viram exemplos e [critérios de aceite](./14-criterios-de-aceite-e-bdd.md); hotspots viram itens de investigação (spikes) ou riscos em [riscos, premissas e incertezas](./05-riscos-premissas-e-incertezas.md); oportunidades e perdas de valor alimentam priorização.

**Alinhamento de times.** Se a sessão serve à organização (lei de Conway), compare as fronteiras candidatas com a estrutura de equipes atual: o desalinhamento é por si só um achado.

## Checklist

**Ao planejar**

- [ ] Objetivo, escopo (uma frase) e pergunta de saída definidos e escritos.
- [ ] Nível escolhido (big picture, processo ou design) e abordagem (exploratória ou delimitada).
- [ ] Convidados dos dois grupos, cobrindo todas as fatias do escopo; sponsor definido; narrador escolhido.
- [ ] Sala com parede longa e sem cadeiras ou quadro virtual sem bordas; papel, notas, marcadores, fita, legenda.
- [ ] Facilitador (dois, se mais de ~15 a 20 pessoas); papéis de apoio definidos (quem fotografa, quem registra glossário).
- [ ] Duração e pausas realistas (big picture: dia inteiro; processo: 2 a 4 h; remoto: blocos curtos).
- [ ] Regras do jogo e definição de evento prontas para a abertura.
- [ ] Plano de saída: quem transcreve, em quanto tempo, quem decide os próximos passos.

**Ao facilitar**

- [ ] Legenda visível; evento definido e testado ("registraria à mão?").
- [ ] Exploração silenciosa até o ritmo cair.
- [ ] Linha do tempo imposta sem estrutura precoce; discordâncias viraram hotspots.
- [ ] Eventos pivotais marcados cedo.
- [ ] Narrativa reversa ou percurso explícito executados pelo menos uma vez, com interrupções registradas.
- [ ] Atores e sistemas só onde agregam conversa.
- [ ] Hotspots agrupados e votados; linha de frente votou antes da liderança.
- [ ] Todos participaram; quietos foram convidados por perguntas sobre o estado do modelo.

**Ao revisar (pós-sessão)**

- [ ] Fotos, listas de eventos/sistemas/hotspots e glossário entregues em até 24 h.
- [ ] Cada hotspot tem dono, ação ou adiamento explícito.
- [ ] Contextos candidatos listados com termos próprios e eventos de fronteira.
- [ ] Pares comando-evento relevantes levados ao backlog.
- [ ] Próximas sessões (processo/design) agendadas por hotspot prioritário.
- [ ] Data de reexecução do big picture definida (o mural envelhece).
- [ ] Participantes ausentes foram colocados a par do mural (percurso guiado).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Menos de ~100 eventos num big picture de dia inteiro, ou só alguns autores escrevendo | Escopo ou convidados errados; repita a abertura com regra de segurança, peça que a pessoa mais júnior escreva o primeiro evento, pareie pessoas de áreas diferentes |
| Conversa em voz alta durante a exploração | Lembrar a regra de escrever primeiro; anotar o assunto como hotspot |
| Eventos escritos como desejos ("queremos que o cliente..."), como ordens ("Aprovar pedido") ou irrelevantes ("tela aberta") | Reescrever como fato passado e relevante; desejo vira oportunidade ou hotspot |
| Ator no nome do evento | Remover o ator; colocar nota de ator ao lado se necessário |
| Debate de hotspots durante a linha do tempo | Registrar e seguir; reservar bloco explícito para os mais votados |
| Facilitador que corrige cada nota ou decide o vocabulário | Perguntar ao grupo; assumir papel de observador |
| Uma área ou um sênior dominando; verbos só de nível executivo | Linha de frente escreve e vota primeiro; sponsor sai após a abertura; voto anônimo |
| Narrador que dá palestra ou plateia que nunca interrompe | Trocar o narrador; lembrar que interromper é função da plateia; se ninguém interrompe, a sala parou de ouvir |
| Mesa grande no meio da sala, cadeiras, laptops | Remover; regra de laptops fechados |
| Estrutura imposta cedo (colunas, fita, raias antes de ordenar) | Retirar e voltar à ordem simples; estrutura só depois da consistência |
| Políticas "buraco de coelho" na fase de eventos | Anotar a política como hotspot; tratar no nível de processo |
| Escopo "empresa inteira" ou "pipeline técnico" | Reformular como frase de negócio que atravessa 3 a 6 equipes |
| Hotspots demais para agir | Agrupar em temas, votar, tratar os 3 a 5 primeiros; guardar os demais como registro |
| Sessão remota executada como a presencial; só uma pessoa fala; ninguém sabe onde os outros trabalham | Reduzir tamanho e duração, check-in estruturado, temporizador, câmeras ligadas, facilitador que lê a energia, edição em "mob" nos níveis de processo e design |
| Participantes não dominam a ferramenta remota | Treino curto antes da sessão |
| Mural fotografado e esquecido | Entregar fotos e glossário em 24 h; agendar sessões de processo; revisitar em 6 a 12 meses |
| Fronteiras de contexto tratadas como decisão final do mural | Marcar como hipótese e validar com subdomínios, equipes e restrições |
| Modelagem de tabelas durante a sessão | Voltar a comportamento: evento, comando, regra |
| Evento "pivotal" escolhido por prestígio, não por mudança de fase | Perguntar o que muda no domínio (responsável, vocabulário, estado) antes e depois |

## Exemplo agnóstico

Trecho de um mural de nível de processo para um domínio de pedidos (notação textual; `->` indica a gramática de leitura, não uma sintaxe):

```
[ator: Cliente] -> (cmd) Submeter pedido -> {evt} Pedido submetido
{evt} Pedido submetido -> <pol> "Sempre que pedido submetido, validar estoque" -> (cmd) Reservar estoque
(cmd) Reservar estoque -> {evt} Estoque reservado    | {evt} Estoque insuficiente (ramo)
{evt} Estoque insuficiente -> <pol> "Sempre que estoque insuficiente em pedido pré-pago, avisar atendimento"
                              -> (cmd) Notificar atendimento -> {evt} Atendimento notificado
{evt} Estoque reservado -> <pol> "Sempre que estoque reservado, solicitar pagamento" -> (cmd) Solicitar pagamento
                       -> [sistema externo: Cobrança] -> {evt} Pagamento aprovado | {evt} Pagamento recusado
[leitura: Painel de pedidos pendentes] -> [ator: Atendente] -> (cmd) Cancelar pedido -> {evt} Pedido cancelado
|== evento pivotal ==|  {evt} Pagamento aprovado   (antes: venda; depois: atendimento logístico)
!! hotspot: "Cliente" aqui é quem paga ou quem recebe? (Vendas e Logística usam o termo diferente)
!! hotspot: quem decide o que fazer com pedido pago e sem estoque?
```

Leitura do trecho como saída de oficina:

- Pivotal "Pagamento aprovado" separa duas fases com vocabulário diferente.
- O hotspot de "Cliente" é candidato a fronteira: dois contextos (venda e entrega) com significados distintos.
- Políticas mostram reação automática (reserva de estoque) e manual (aviso ao atendimento).
- Todo comando tem disparador: ator, política ou sistema externo.

Registro mínimo de saída em até 24 h (esquema neutro):

```
sessao:
  nivel: big-picture | processo | design
  escopo: "<frase>"
  data: <data>
  eventos: [ {nome, fase, hotspot?} ]
  pivotais: [nome]
  glossario: [ {termo, definicao, contexto-candidato} ]
  contextos-candidatos: [ {nome, termos-proprios, eventos-de-fronteira, evidencia} ]
  hotspots: [ {texto, votos, dono, decisao-ou-adiamento} ]
  backlog-candidato: [ {comando, evento, regra-de-politica} ]
  proximos-passos: [ {acao, responsavel, prazo} ]
```

## Referências

**Livros**

- Alberto Brandolini, *Introducing EventStorming*, sumário completo (preparação, fases do big picture, descoberta de bounded contexts, processo, design, remoto, padrões e antipadrões, de papel a código) — https://leanpub.com/introducing_eventstorming — embasa: estrutura dos três níveis, fases do big picture, existência de capítulo específico para bounded contexts e antipadrões (apenas sumário aberto; texto não aberto: citado por conhecimento consolidado para os capítulos "Running a Big Picture Workshop" e "Discovering Bounded Contexts with EventStorming", confirmado em outras fontes abertas).
- Paul Rayner, *The EventStorming Handbook*, sumário e descrição (ingredientes, receitas, presencial ou virtual) — https://leanpub.com/eventstorming_handbook — embasa: abordagem por ingredientes e receitas, estrutura progressiva, narrativa, política, valor, oportunidade e linguagem; (apenas sumário aberto).
- Vlad Khononov, *Learning Domain-Driven Design*, cap. 12 (EventStorming), via resumo por capítulo — https://juejin.cn/post/7330178014134255626 — embasa: sequência de 10 passos, participantes e materiais, variantes (passos 1 a 4 para o quadro geral, completo por processo), quando usar e quando não usar, dicas de facilitação, limites de grupo remoto (texto do livro não aberto diretamente; página da editora retornou acesso negado).

**Artigos/papers**

- Alberto Brandolini, "Introducing Event Storming" (2013) — https://ziobrando.blogspot.com/2013/11/introducing-event-storming.html — embasa: formato original, eventos primeiro, comandos, agregados de fora para dentro, materiais, grupo pequeno, incompletude aceita, alvos bônus (subdomínios, contextos, testes de aceite).
- Agile Alliance, "The Power of EventStorming" — https://agilealliance.org/the-power-of-eventstorming — embasa: formatos big picture e de arquitetura, fluxo de sessão, priorização por votos, papel do facilitador (nudges), dificuldades iniciais.
- Kenny Baas-Schwegler, "Making the most out of remote EventStorming" — https://xebia.com/blog/making-the-most-out-of-remote-eventstorming/ — embasa: orientações remotas (duração, tamanho, check-in, edição em mob, erros comuns).

**Blogs**

- Allegro Tech, "How to facilitate EventStorming workshops" — https://blog.allegro.tech/2022/07/event-storming-workshops.html — embasa: preparação, convidados (quem tem perguntas e quem tem respostas), fases do big picture, dicas de facilitação, anti-padrões e saídas.
- EventStorming Journal, "Step by Step Guide to run your Big Picture Event Storming" — https://www.eventstormingjournal.com/big%20picture/step-by-step-guide-to-run-your-big-picture-event-storming/ — embasa: roteiro com narrativa e narrativa reversa, ordenação como lugar do conflito, hotspots como "problem", primeiro rascunho de linguagem e encerramento com dono.
- Kenny Baas-Schwegler, "My EventStorming learning: use visual anchors before the discovery of bounded contexts" — https://xebia.com/blog/my-eventstorming-learning-use-visual-anchors-before-the-discover-of-bounded-contexts/ — embasa: âncoras visuais quando fronteiras não emergem; sinais de bounded contexts; risco de estrutura precoce.
- Kenny Baas-Schwegler (Xebia), "EventStorming core concepts glossary and legend" — https://xebia.com/blog/eventstorming-core-concepts-glossary-and-legend/ — embasa: glossário por nível, sobreposição de cores, legenda visível.
- The Barking Iguana, "The Workshop: Event Storming a Domain" — https://barkingiguana.com/writing/the-workshop-event-storming-a-domain/ — embasa (como visão de um praticante, não consenso): escopo bem-formado, volume de eventos, eventos pivotais cedo, votação por quem está na linha de frente, antipadrões de dominância hierárquica e saídas em 24 h.

**Sites/guias de referência**

- DDD Crew, EventStorming Glossary & Cheat Sheet — https://github.com/ddd-crew/eventstorming-glossary-cheat-sheet — embasa: notação por nível, definições de política, comando, informação e restrição/agregado, hotspots, fluxo da sessão e dicas de facilitação.
- EventStorming (site oficial) — https://www.eventstorming.com/ — embasa: estilos (melhorar, vislumbrar, explorar, desenhar) e propósito da oficina.
- Mariusz Gil, Awesome EventStorming — https://github.com/mariuszgil/awesome-eventstorming — embasa: panorama de recursos, extensões de notação, recursos de sessão remota.
- Wikipedia, "Event storming" — https://en.wikipedia.org/wiki/Event_storming — embasa: sequência histórica evento, comando, agregado, e papéis de ator e sistema externo.
- Context Mapper, tutorial "Event Storming" — https://github.com/ContextMapper/contextmapper.github.io/blob/master/_docs/tutorials/event-storming.md — embasa: passagem de comandos, eventos e agregados do mural para contextos delimitados e subdomínios.
