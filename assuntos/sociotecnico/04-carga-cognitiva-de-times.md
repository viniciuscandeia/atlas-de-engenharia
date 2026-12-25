---
assunto: sociotecnico
topico: 04-carga-cognitiva-de-times
resumo: "Carga cognitiva (intrínseca, extrínseca, pertinente) como restrição de projeto: quanto software e domínio um time sustenta, tamanho de time, sintomas de sobrecarga e alavancas para reduzi-la."
quando_ler: "ao decidir quantos serviços, domínios ou sistemas atribuir a um time, ao dimensionar um time, ao dividir um sistema grande, ou ao diagnosticar um time lento e sobrecarregado"
relacionados: [sociotecnico/01-fundamentos-de-sistemas-sociotecnicos, sociotecnico/03-alinhamento-entre-times-e-arquitetura, sociotecnico/05-topologias-de-times, sociotecnico/06-ownership-de-codigo-e-servicos, sociotecnico/08-plataforma-interna-como-produto, sociotecnico/13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor, sociotecnico/17-distribuicao-de-conhecimento-em-times, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos, design-de-codigo, observabilidade-e-operacao]
---
# Carga cognitiva de times como restrição de projeto

## Conceitos

**Carga cognitiva** é a quantidade de informação que a memória de trabalho precisa manter e processar ao mesmo tempo para executar uma tarefa. A memória de trabalho é pequena (da ordem de poucos itens simultâneos) e a teoria da carga cognitiva, originada em pesquisa sobre resolução de problemas e aprendizagem, descreve como o excesso de carga impede o aprendizado e degrada o desempenho. Aplicada a times, a ideia é: a capacidade mental do time é finita, e o software, o domínio e o ambiente que ele precisa dominar consomem essa capacidade. Ela é uma **restrição de projeto**, no mesmo nível de latência ou de custo: se a arquitetura e a atribuição de responsabilidades exigem mais do que o time consegue manter na cabeça, o sistema se degrada, mesmo que o desenho técnico seja correto.

### Os três tipos de carga

| Tipo | Origem | Em times de software | O que fazer |
|---|---|---|---|
| **Intrínseca** | Dificuldade inerente do material; depende de conhecimento prévio | Habilidades básicas da tarefa: linguagem, paradigmas, algoritmos, conceitos do ofício | **Reduzir** com treinamento, pareamento, programação em grupo e contratação; manter o time dentro do que ele já domina |
| **Extrínseca** (extra, acidental) | Forma como a informação é apresentada e mecanismo de entrega | Atrito de ferramentas e processo: pipeline manual, ambiente frágil, documentação ruim, burocracia de liberação, trocas de contexto, esperar outro time | **Eliminar** ao máximo; é o alvo primário |
| **Pertinente** (germane) | Esforço de construir e automatizar esquemas mentais duráveis | Foco no domínio de negócio: aprender o problema do cliente, o vocabulário e as regras que dão vantagem | **Maximizar**: é a carga que se quer ter; liberar espaço para ela reduzindo as outras duas |

Relação central: a capacidade é fixa. Cada unidade de carga intrínseca ou extrínseca desnecessária tira espaço da pertinente. O objetivo de projeto é **empurrar a carga do time para o domínio** e tirar dela o mecanismo.

> Nota (posição minoritária): a pesquisa educacional mais recente discute se a carga pertinente é um tipo independente ou apenas o uso produtivo da capacidade disponível para a carga intrínseca. A formulação de três tipos é a dominante na literatura de times e é a adotada aqui; a divergência não muda as ações práticas.

### Carga cognitiva no código versus no time

Dois níveis que não se confundem:

- **No código**: custo de entender uma unidade de código. Um dos três sintomas de complexidade descritos por Ousterhout (junto com amplificação de mudança e incógnitas desconhecidas). Tratado em [design de código](../design-de-codigo/).
- **No time**: custo de ser responsável por um conjunto de sistemas, domínios, ferramentas e interações. É o tema deste tópico. Cada serviço ou domínio atribuído soma carga; interfaces rasas, dependências ocultas e informação vazada entre módulos multiplicam essa carga, pois obrigam o time a lembrar o que o código não deixa descobrir.

Os dois se conectam: módulos profundos (interface simples sobre implementação rica) e informação escondida reduzem a carga que o time carrega por unidade de funcionalidade, e portanto aumentam quanto cabe sob um único time.

### Tamanho de time e limites de confiança

- Dunbar: cerca de 5 relações próximas, cerca de 15 de alta confiança e cerca de 150 como limite de relações estáveis. A confiança profunda fica difícil acima de ~15 pessoas e surgem dinâmicas de "nós e eles" em torno de 150.
- Time de trabalho típico: em torno de 8 pessoas (faixa comum 5 a 9; algumas fontes dizem até 10). Acima disso, os caminhos de comunicação crescem em n(n-1)/2: 8 pessoas têm 28; 20 pessoas têm 190.
- Tabela de referência do assunto (os demais tópicos apontam para cá):

| Tamanho do time | Leitura | O que fazer |
|---|---|---|
| Menos de 4 | Frágil: férias, saída e plantão quebram a capacidade | Fundir com time vizinho ou crescer |
| 4 | Mínimo viável, comum logo após uma divisão | Crescer até a faixa de referência |
| 5 a 9 | Faixa de referência; 6 a 8 é o estado estável mais comum | Manter; se há crescimento previsto, planejar a próxima fronteira ([evolução da estrutura](./09-evolucao-da-estrutura-de-times.md)) |
| 10 a 15 | Sinal de investigação, não gatilho de divisão | Procurar sintomas (decisão lenta, frentes que não se tocam, reuniões de alinhamento); dividir só se aparecerem |
| Mais de 15 | Acima do limite de alta confiança | Dividir por área de negócio ou persona |

- Time grande não é só mais caro de coordenar: ele **eleva a carga extrínseca** (mais alinhamento, mais reunião, decisão mais lenta) e dilui a confiança necessária para trabalho de alta interdependência.
- Agrupamentos de times (times de times) aproveitam o limite de ~150 para organizar muitos times pequenos sem perder confiança entre vizinhos.

> Nota (posição minoritária): os números exatos (5, 8, 9, 10, 15) variam entre fontes e são heurísticas, não leis. Use-os como ordem de grandeza e valide com sintomas observados, nunca como corte rígido: a tabela acima diz quando olhar, os sintomas dizem o que fazer.

## Regras

1. **DEVE** tratar a capacidade cognitiva do time como restrição explícita ao atribuir sistemas, serviços e domínios. Porque: ignorar o limite produz times lentos, frágeis e com propriedade apenas nominal.
2. **DEVE** limitar cada serviço, produto ou domínio ao que um único time consegue manter na cabeça e operar de ponta a ponta. Porque: software grande demais para ser entendido por um time trabalha contra a agilidade da organização.
3. **DEVE** atribuir cada domínio a um único time, em vez de repartir um domínio entre vários. Porque: domínio dividido multiplica a carga de coordenação e desfaz a propriedade clara.
4. **DEVE** reduzir primeiro a carga extrínseca, depois a intrínseca, e proteger a pertinente. Porque: a extrínseca não agrega valor e é a mais barata de remover; a pertinente é a que gera vantagem.
5. **DEVE** medir a carga periodicamente (autoavaliação, sinais de fluxo, sintomas) e rebalancear a atribuição quando ela subir. Porque: a carga muda com a evolução do código, do domínio e da equipe.
6. **DEVERIA** manter times pequenos (ordem de 5 a 9 pessoas) e de vida longa. Porque: confiança e esquemas mentais compartilhados levam tempo para se formar e são perdidos quando o time é remontado.
7. **DEVERIA** dar ao time uma única linha principal de trabalho por vez, minimizando troca de contexto. Porque: cada troca enche a memória de trabalho com carga extrínseca.
8. **DEVERIA** absorver a complexidade por abstração: plataforma interna, subsistema com interface estável, automação e padrões. Porque: tira do time o que não é o seu domínio sem pedir que ele o domine.
9. **DEVERIA** preferir reduzir a carga por simplificação do sistema (menos peças, menos dependências, interfaces profundas) antes de contratar mais gente. Porque: pessoas adicionais elevam a comunicação e o tamanho passa o limite de confiança.
10. **EVITAR** atribuir a um time domínios sem relação entre si, mesmo que cada um seja pequeno. Porque: a soma de contextos disjuntos impede a formação de esquemas mentais coerentes.
11. **EVITAR** o modelo de time "full-stack, full-lifecycle" sem apoio quando a pilha técnica é ampla. Porque: o excesso de responsabilidade técnica corrói a carga pertinente.
12. **EVITAR** tratar queda de desempenho de um time sobrecarregado como falha de motivação ou de competência individual. Porque: a causa é estrutural (atribuição acima da capacidade) e a correção também.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Autoavaliação de compreensão do sistema baixa e persistente (ex.: nota 1 a 2 de 5) | Investigar: falta de habilidade (intrínseca) ou sistema grande/opaco (arquitetura); agir na causa | Manter acompanhamento periódico |
| Time tem mais serviços ou domínios do que consegue explicar, operar e evoluir com segurança | Reduzir a carga: transferir domínios, consolidar peças, fundir serviços com ruído | Manter a atribuição |
| Domínio é grande demais para um time pequeno | Dividir o domínio em subdomínios coesos com fronteiras claras e atribuir a times distintos | Manter sob um único time |
| Time com 10 a 15 pessoas | Investigar sintomas; dividir só se decisões estiverem lentas e o trabalho já correr em frentes separadas | Sem sintomas, manter e reavaliar no próximo ciclo |
| Time com mais de 15 pessoas | Dividir por área de negócio ou persona, com mínima interação entre os novos times | Se a fronteira ainda é indivisível, separar o componente antes das pessoas |
| Carga extrínseca alta por infraestrutura e mecanismo de entrega | Criar capacidade de plataforma que ofereça o mecanismo como serviço consumível ([plataforma interna](./08-plataforma-interna-como-produto.md)) | Padronizar e automatizar localmente |
| Existe subsistema que exige especialização rara (ex.: algoritmos, protocolo, matemática) | Isolar sob um time especializado com interface estável, mesmo com um único cliente interno | Manter no time do fluxo principal |
| Time precisa de nova habilidade para uma tarefa pontual | Time facilitador temporário, pareamento ou treinamento; evitar tornar o time dependente | Absorver o aprendizado no ritmo do time |
| Muitas dependências de outros times travam o time | Reduzir acoplamento organizacional ([coordenação](./07-coordenacao-e-dependencias-entre-times.md)); mover a responsabilidade para dentro | Aceitar a dependência com contrato explícito |
| Carga é alta e o domínio é de baixo valor ao negócio | Terceirizar, comprar ou adotar solução pronta | Manter internamente |
| Carga intrínseca alta por tecnologias heterogêneas | Padronizar linguagens e ferramentas de ponta a ponta | Manter pluralidade apenas onde há ganho claro |

> Nota (posição minoritária): parte da literatura de times autônomos defende que equipes maduras e experientes sustentam mais responsabilidade que o padrão. A posição dominante é que o limite continua existindo e que maturidade desloca o ponto, não o elimina. Verifique com os sintomas, não com a suposição.

### Como estimar a carga de um time

Não existe medida única. Combinar sinais independentes e ler em tendência:

1. **Autoavaliação de compreensão**: nota de 1 a 5 sobre o quanto se entende cada sistema, anônima e agregada por sistema, mensal ou trimestral. Média baixa aponta sistema que precisa de simplificação ou de mais gente capaz de mantê-lo, nunca pessoas; o resultado não entra em avaliação de desempenho. Com poucas respostas, não publique a média do recorte ([medição, regra 7](./13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md)).
2. **Inventário de superfície**: contar sistemas operados, domínios, tecnologias distintas, integrações externas e pontos de contato com outros times por time.
3. **Sinais de fluxo**: tempo de entrega, fila de trabalho, retrabalho, esperas por outros times, proporção de tempo em interrupções e em mecanismo contra trabalho de domínio.
4. **Sinais de operação**: tempo para recuperar de incidentes, quantidade de chamadas fora do horário, existência de partes que "ninguém toca".
5. **Sinais de pessoas**: pesquisas de esforço mental, esgotamento, rotatividade, dificuldade de onboarding ([onboarding](./16-onboarding-de-desenvolvedores.md)).

Medição de experiência do desenvolvedor em profundidade: [fundamentos e medição](./13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md). Trabalho operacional repetitivo (toil) é tratado em [observabilidade e operação](../observabilidade-e-operacao/).

## Checklist

**Ao planejar**

- [ ] Listar domínios, serviços e sistemas que o time vai possuir e estimar a superfície (número, tamanho, tecnologias, integrações).
- [ ] Verificar se um único time consegue explicar cada serviço e operá-lo de ponta a ponta.
- [ ] Atribuir cada domínio a exatamente um time; domínios relacionados juntos, domínios sem relação separados.
- [ ] Separar o que é carga intrínseca (habilidade), extrínseca (mecanismo) e pertinente (domínio) e planejar a redução das duas primeiras.
- [ ] Definir o tamanho do time dentro da faixa de confiança (ordem de 5 a 9) e o limite para divisão.
- [ ] Prever como o time recebe o mecanismo de entrega: plataforma, padrões, automação.
- [ ] Escolher fronteiras de serviço pensando na carga que cada fronteira cria, e não apenas em escala técnica.
- [ ] Definir como a carga será medida e com que periodicidade.

**Ao revisar**

- [ ] A autoavaliação de compreensão está estável ou melhorando para cada sistema do time?
- [ ] Existem sistemas que ninguém entende bem ou que só uma pessoa toca?
- [ ] O time passa mais tempo em mecanismo (builds, liberações, esperas) do que em domínio?
- [ ] O time cresceu acima do limite de confiança ou aumentou o número de reuniões de alinhamento?
- [ ] Os incidentes e o retrabalho aumentaram com a adição de sistemas ou domínios?
- [ ] Houve novas atribuições sem remover outras?
- [ ] A rotatividade ou o onboarding sinalizam excesso de superfície?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Time dono de muitos serviços, com trabalho sempre reativo e atrasado | Reduzir a superfície: transferir, consolidar ou aposentar serviços; atribuir ao tamanho do time |
| Serviços "órfãos" que ninguém entende ou ousa alterar | Atribuir dono real, documentar, simplificar ou desligar; não manter propriedade só no papel |
| Time inchado (acima de ~15 pessoas) com reuniões de alinhamento constantes | Dividir por área de negócio ou persona com interação mínima |
| Cada time escolhe tecnologias livremente e o time carrega dezenas de ferramentas | Padronizar o essencial e oferecer caminho pavimentado |
| Time "full-stack, full-lifecycle" sobrecarregado por infraestrutura, segurança e operação | Oferecer plataforma que absorva esse mecanismo; manter o time no domínio |
| Domínio único fatiado entre vários times, que dependem uns dos outros para cada mudança | Reagrupar o domínio sob um time ou redesenhar a fronteira |
| Time dependente de um especialista raro para qualquer mudança em uma área | Isolar a área em time especializado com interface estável |
| Times remontados com frequência para "balancear carga" | Preferir times estáveis e mover trabalho, não pessoas; reorganizar com critério ([evolução da estrutura](./09-evolucao-da-estrutura-de-times.md)) |
| Muitas trocas de contexto por semana entre produtos ou projetos | Limitar o trabalho em progresso e dar ao time uma linha principal por vez |
| Mais gente adicionada para resolver sobrecarga e a lentidão persiste | Reduzir a carga por simplificação ou divisão, não por adição |
| Responder à sobrecarga cobrando mais esforço ou horas | Tratar como problema estrutural e ajustar a atribuição |
| Abstrações que escondem informação essencial e aumentam o "incógnitas desconhecidas" | Prefira interfaces simples que de fato encapsulam; evite abstração falsa que omite detalhes importantes |

## Exemplo agnóstico

Inventário simples de carga por time, usado para decidir reatribuição. Pseudocódigo neutro.

```
estrutura Time:
    nome
    pessoas                 # inteiro
    servicos[]              # cada um com: nome, tamanho_relativo, dominio, tecnologias[]
    notas_compreensao{}     # servico -> lista anônima de notas 1..5
    horas_mecanismo_pct     # % do tempo em mecanismo (esperas, ferramentas, processo)
    dependencias_externas   # número de times de que depende para entregar

função avaliar(time):
    sinais = []

    se time.pessoas > 15:
        sinais.add("tamanho acima do limite")
    senão se time.pessoas > 9:
        sinais.add("tamanho a investigar")
    senão se time.pessoas < 4:
        sinais.add("tamanho abaixo do mínimo")

    dominios = conjunto(s.dominio para s em time.servicos)
    se tamanho(dominios) > LIMITE_DOMINIOS:                 # ex.: 1 a 2, calibrar por time
        sinais.add("domínios demais")

    tecnologias = união(s.tecnologias para s em time.servicos)
    se tamanho(tecnologias) > LIMITE_TECNOLOGIAS:
        sinais.add("carga intrínseca por heterogeneidade")

    para cada servico em time.servicos:
        notas = time.notas_compreensao[servico.nome] ou []
        se tamanho(notas) < MINIMO_RESPOSTAS:               # ex.: 5; protege o anonimato
            sinais.add("compreensão não medida em " + servico.nome)
        senão se média(notas) < LIMITE_COMPREENSAO:         # ex.: 3, calibrar
            sinais.add("baixa compreensão em " + servico.nome)

    se time.horas_mecanismo_pct > LIMITE_MECANISMO_PCT:      # ex.: 30, calibrar
        sinais.add("carga extrínseca alta")
    se time.dependencias_externas > LIMITE_DEPENDENCIAS:
        sinais.add("dependências externas demais")

    retornar sinais

função acao_recomendada(sinais):
    se "carga extrínseca alta" em sinais:       sugerir "capacidade de plataforma, automação, padrões"
    se "domínios demais" em sinais:             sugerir "transferir ou consolidar domínios"
    se "baixa compreensão em X" em sinais:      sugerir "simplificar X, documentar, parear, ou reduzir superfície"
    se "tamanho acima do limite" em sinais:     sugerir "dividir time por área de negócio"
    se "tamanho a investigar" em sinais:        sugerir "procurar sintomas antes de pensar em divisão"
    se "tamanho abaixo do mínimo" em sinais:    sugerir "fundir com time vizinho ou crescer"
    se "carga intrínseca por heterogeneidade" em sinais: sugerir "padronizar tecnologias"
```

Os limites (`LIMITE_*`) são calibrados por organização e revisados em tendência; o pseudocódigo ilustra a lógica, não números universais.

## Referências

**Livros**

- Matthew Skelton e Manuel Pais, *Team Topologies*, capítulos sobre carga cognitiva, limites de serviço e tamanho de time (não aberto: citado por conhecimento consolidado; capítulos "Good Boundaries Minimize Cognitive Load" e "Use Small, Long-Lived Teams as the Standard") — confirmado pelas fontes abertas abaixo — embasa: três tipos de carga aplicados a times, limitar serviço ao que um time consegue manter, tamanho de time e limites de confiança de Dunbar.
- John Ousterhout, *A Philosophy of Software Design*, capítulo 2 (complexidade) — https://lethain.com/notes-philosophy-software-design/ (notas detalhadas do livro) — embasa: complexidade causada por obscuridade e dependências; sintomas amplificação de mudança, carga cognitiva e incógnitas desconhecidas; módulos profundos.
- Felienne Hermans, *The Programmer's Brain*, capítulos 1, 4, 8, 9 e 13 — https://www.manning.com/books/the-programmers-brain — embasa: memória de trabalho limitada, sobrecarga ao ler código complexo, nomes e antipadrões linguísticos como fatores de carga, onboarding.

**Artigos/papers**

- John Sweller, "Cognitive Load During Problem Solving: Effects on Learning", *Cognitive Science*, 12(2), 1988 — https://en.wikipedia.org/wiki/Cognitive_load (resumo secundário aberto; o artigo original não foi aberto) — embasa: origem da teoria da carga cognitiva; definições de carga intrínseca, extrínseca e pertinente; redução de carga extrínseca por exemplos resolvidos.

**Blogs**

- Martin Fowler, "Team Topologies" — https://martinfowler.com/bliki/TeamTopologies.html — embasa: o benefício principal de plataforma é reduzir a carga dos times de fluxo; excesso de carga em times full-stack; subsistema complicado reduz carga mesmo com um só cliente; times pequenos.
- Team Topologies, "When Teams Grow Too Large: Solving Cognitive Load Issues" — https://teamtopologies.com/news-blogs-newsletters/when-teams-grow-too-large-solving-cognitive-load-issues — embasa: números de Dunbar (5 e 15), time de cerca de 8 pessoas, 190 caminhos em 20 pessoas, sintomas de sobrecarga e formas de dividir time grande.

**Sites/guias de referência**

- InfoQ, "DOES London: Team Topologies and Cognitive Load", 2019 — https://www.infoq.com/news/2019/07/team-topologies-cognitive-loa/ (o endereço termina assim mesmo; lido na cópia do Internet Archive de 19/01/2022) — embasa: tipos de carga aplicados a times, autoavaliação de compreensão de 1 a 5, limite de serviço ao que o time mantém, Dunbar e ~150, troca de contexto como carga extrínseca.
- AWS Well-Architected DevOps Guidance, "OA.BCL.8 Determine team sizes based on cognitive capacity" — https://docs.aws.amazon.com/wellarchitected/latest/devops-guidance/oa.bcl.8-determine-team-sizes-based-on-cognitive-capacity.html — embasa: tamanho de time de 7 a 10 pessoas por Dunbar e 7±2; times de times até ~150.
