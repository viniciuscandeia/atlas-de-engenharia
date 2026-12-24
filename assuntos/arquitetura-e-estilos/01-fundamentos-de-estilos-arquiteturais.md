---
assunto: arquitetura-e-estilos
topico: fundamentos-de-estilos-arquiteturais
resumo: Vocabulário e eixos para comparar estilos arquiteturais (restrições, particionamento, topologia de implantação, quantum, acoplamento, conascência) e o custo intrínseco da distribuição.
quando_ler: Antes de escolher, descrever ou comparar qualquer estilo arquitetural, ou ao decidir se um sistema deve ser um único artefato implantável ou vários.
relacionados: [arquitetura-e-estilos/02-arquitetura-em-camadas, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, planejamento-e-requisitos, design-de-codigo, sistemas-distribuidos-e-consistencia, decisoes-e-documentacao]
---
# Fundamentos de estilos arquiteturais

## Conceitos

**Arquitetura, componentes e conectores.** Uma arquitetura é uma configuração de elementos (componentes, conectores e dados) cujas relações são restringidas para produzir propriedades desejadas. Componente é uma unidade abstrata de instruções e estado interno que transforma dados por meio de uma interface; é definido pelos serviços que oferece, não pela implementação. Conector é o mecanismo que media comunicação, coordenação ou cooperação entre componentes (chamada de procedimento, difusão de evento, consulta a repositório de dados, fila, canal de fluxo). Em uma representação abstrata, componentes são nós e conectores são arestas de um grafo.

**Estilo arquitetural.** Um estilo é um conjunto coordenado de restrições sobre os papéis e as características dos elementos e sobre as relações permitidas entre eles. Define o vocabulário de componentes e conectores admitidos e as regras de combinação (por exemplo, "sem ciclos", "toda comunicação passa por canal assíncrono", "cada componente tem um único tipo de interface"). O estilo existe para induzir propriedades: cada restrição compra uma propriedade e custa outra. Para descrever um estilo, responda: qual é o padrão estrutural (componentes, conectores, restrições); qual é o modelo de computação; quais são os invariantes essenciais; quais são os usos típicos; quais são vantagens e desvantagens; quais são as especializações comuns.

**Estilo × padrão arquitetural × padrão de projeto.**

| Noção | Escala | O que descreve | Exemplo genérico |
|---|---|---|---|
| Estilo arquitetural | Sistema inteiro (ou um subsistema) | Família de arquiteturas definida por restrições; nomeia um conjunto de restrições | Camadas, dutos e filtros, orientado a eventos |
| Padrão arquitetural | Sistema ou subsistema | Solução reutilizável e comprovada para um problema recorrente em nível de sistema, dentro de um contexto; trata estrutura global, interação entre componentes e atributos de qualidade | Disjuntor de falhas entre serviços, repositório compartilhado de dados |
| Padrão de projeto | Poucas classes ou módulos | Construção recorrente em nível de projeto, frequentemente com detalhes de implementação (herança, composição) | Fábrica, observador, estratégia |
| Idioma | Uma linguagem de programação | Técnica específica de linguagem | Convenção de gerenciamento de recursos |

A fronteira entre estilo e padrão arquitetural é difusa: vários estilos foram reformulados como padrões, e o que uma pessoa chama de arquitetura outra chama de estilo (há um contínuo, não uma linha divisória). Regra prática: se o conceito se descreve por restrições globais sobre componentes e conectores, trate-o como estilo; se resolve um problema pontual dentro de um estilo, trate-o como padrão; se exige decidir classes e métodos, é padrão de projeto e pertence a [design de código](../design-de-codigo/).

> Nota (posição minoritária): o catálogo clássico de padrões de sistema chama de "padrões arquiteturais" o que a literatura de estilos chama de estilos (camadas, dutos e filtros, microkernel). Outra corrente (Richards e Ford) define estilo como a estrutura geral de organização do código e padrão como uma solução específica dentro de um estilo. Este tópico adota a posição dominante: estilo = família de restrições; padrão = solução recorrente dentro ou entre estilos. O que importa é que o agente declare as restrições, não o rótulo.

**Eixos para comparar estilos.** Três eixos independentes classificam qualquer estilo; cada estilo ocupa uma posição em cada um.

1. **Particionamento do sistema (técnico × domínio).** No particionamento técnico, componentes de nível superior correspondem a capacidades técnicas (apresentação, regras, persistência). Uma funcionalidade de negócio atravessa todas as partições, então uma mudança de negócio toca vários componentes. No particionamento por domínio, os componentes de nível superior correspondem a áreas de negócio ou fluxos de trabalho; cada um contém suas próprias camadas técnicas internas. A mudança de negócio fica concentrada; a duplicação de capacidades técnicas aumenta. Ambos os particionamentos valem tanto para sistemas de um único processo quanto para distribuídos. A organização das equipes tende a espelhar o particionamento (lei de Conway): equipes por capacidade técnica produzem partição técnica.
2. **Topologia de implantação (monolítica × distribuída).** Monolítico: um único artefato implantável (um quantum). Distribuído: vários artefatos implantáveis comunicando-se por rede. É a decisão de maior custo e menor reversibilidade do estilo.
3. **Forma de comunicação.** Chamada em processo, chamada remota síncrona, mensagem assíncrona, dados compartilhados, fluxo contínuo. Determina acoplamento dinâmico, latência, tratamento de falha e consistência.

Um quarto eixo auxiliar é a **propriedade dos dados**: banco compartilhado × dados privados por componente. Ele define quantos quanta existem na prática.

**Custo intrínseco da distribuição.** Distribuir um sistema troca chamadas em processo por comunicação de rede, e a rede viola premissas que o código local assume. As oito falácias da computação distribuída, quando tratadas como verdadeiras, geram defeitos:

1. A rede é confiável.
2. A latência é zero.
3. A largura de banda é infinita.
4. A rede é segura.
5. A topologia não muda.
6. Existe um único administrador.
7. O custo de transporte é zero.
8. A rede é homogênea.

(Uma nona, "a parte com quem se comunica é confiável", é descrita como extensão da quarta.) Consequências diretas para arquitetura: toda chamada remota precisa de limite de tempo, política de repetição e tratamento de falha parcial; contratos precisam ser versionados porque as partes evoluem em tempos diferentes; transações atômicas locais deixam de existir entre componentes; depurar e observar exige rastreamento entre processos; refatorar fronteiras entre componentes distribuídos custa muito mais que refatorar dentro de um processo. Esse conjunto de custos é o "prêmio" da distribuição: só se justifica quando há ganho concreto de implantação independente, escala diferenciada, isolamento de falhas ou autonomia de equipes. A formulação mais antiga desse custo é a primeira lei de Fowler do projeto de objetos distribuídos ("não distribua seus objetos"): chamada remota é muito mais lenta e falha de outras formas que a local, então fronteiras remotas pedem interfaces de grão grosso; a argumentação e a aplicação a microsserviços estão em [modelos de sistema e limites teóricos](../sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos.md). Modelos de consistência e teoremas de sistemas distribuídos ficam em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/).

**Unidade de implantação e quantum arquitetural.** Unidade de implantação é o menor artefato que se implanta sem implantar o resto. Quantum arquitetural é a unidade que delimita o escopo de um conjunto de características arquiteturais: é um artefato implantável de forma independente, com alta coesão funcional, alto acoplamento estático interno e acoplamento dinâmico síncrono. Leitura operacional:

- **Independência de implantação.** O quantum contém tudo o que é necessário para operar, inclusive o armazenamento de dados. Se o sistema não funciona sem aquele banco, o banco pertence ao quantum.
- **Coesão funcional.** O código do quantum serve a um objetivo unificado (tipicamente um fluxo de trabalho ou contexto delimitado do domínio). Coesão pobre impede atribuir características de forma consistente.
- **Acoplamento estático.** É a fiação em tempo de projeto e construção: dependências entre módulos e serviços, bibliotecas compartilhadas, esquemas compartilhados, infraestrutura necessária. Se duas partes dependem do mesmo ponto de acoplamento estático (por exemplo, o mesmo banco ou o mesmo componente compartilhado que não pode ser implantado separadamente), pertencem ao mesmo quantum. É alto dentro do quantum e deve ser baixo entre quanta.
- **Acoplamento dinâmico.** São as forças em tempo de execução quando as partes se comunicam: chamadas síncronas, dependência de tempo, propagação de falha, amplificação de latência. Comunicação síncrona entre duas partes as acopla fortemente em tempo de execução: na prática elas formam um quantum, pois precisam ter características operacionais compatíveis (a parte que chama não pode ser mais escalável ou mais disponível que a chamada). Comunicação assíncrona preserva a independência.

Consequências: (a) um sistema com banco único compartilhado costuma ser um único quantum, mesmo que o código esteja dividido em muitos serviços; (b) serviços com dados privados e comunicação assíncrona formam vários quanta; (c) características como escalabilidade, disponibilidade e desempenho devem ser definidas por quantum, não pelo sistema inteiro; (d) se o sistema inteiro exige o mesmo conjunto de características, um quantum (monólito) basta; se partes exigem características diferentes, é preciso mais de um quantum, logo distribuição.

> Nota (divergência de formulação): a definição aparece em duas redações. Uma enfatiza "alta coesão funcional e conascência síncrona"; outra, "alto acoplamento estático e acoplamento dinâmico síncrono". Resumos secundários descrevem o mesmo critério como "baixo acoplamento estático externo". As leituras se reconciliam: alto dentro do quantum, baixo para fora. O texto original do livro de trade-offs não pôde ser aberto; confirme a redação exata ali se ela for citada literalmente.

**Conascência entre componentes.** Dois elementos são conascentes se a mudança em um exige mudança no outro para manter a correção. É uma taxonomia de acoplamento avaliada em três dimensões: **força** (formas mais fortes são mais difíceis de descobrir e refatorar), **grau** (quantos elementos são afetados) e **localidade** (elementos conascentes devem ficar próximos). Formas estáticas, da mais fraca à mais forte: nome (as partes concordam sobre o nome de uma entidade), tipo (concordam sobre o tipo), significado ou convenção (concordam sobre o significado de valores particulares, como códigos mágicos), posição (concordam sobre a ordem de elementos), algoritmo (concordam sobre um algoritmo, como cálculo de assinatura). Formas dinâmicas: execução (ordem de execução importa), tempo (o instante da execução importa), valor (vários valores devem mudar juntos, como em transações distribuídas) e identidade (várias partes referenciam a mesma entidade). Regras de uso: **regra do grau** (converta conascência forte em fraca) e **regra da localidade** (quanto mais distantes os elementos, mais fraca deve ser a conascência). Em arquitetura, aplica-se a fronteiras entre componentes e serviços: contrato por nome e tipo é aceitável entre serviços distantes; contrato por significado implícito, ordem de chamadas ou tempo não é. Coesão e acoplamento em nível de classe e módulo estão em [design de código](../design-de-codigo/).

**Grande bola de lama.** Sistema com pouca arquitetura discernível: estrutura casual, código espalhado, remendos, estado compartilhado livremente entre partes distantes (muito estado global ou duplicado). É a arquitetura mais implantada na prática. Surge por forças que atuam em conjunto: **tempo** (prazo empurra a arquitetura para depois), **custo** (arquitetura é investimento de longo prazo), **experiência** (entendimento insuficiente do domínio no início e rotatividade), **habilidade** (nem todos projetam bem), **visibilidade** (a estrutura interna é invisível para o usuário), **complexidade** (domínios e organizações já são confusos), **mudança** (requisitos cortam as premissas originais, e o sistema é remendado) e **escala** (o que funciona pequeno não escala). Crescimento incremental sem refatoração contínua e código descartável que sobrevive ao propósito original (protótipos, scripts pontuais) são os mecanismos típicos. Os autores também notam que estrutura casual pode ser razoável nas fases iniciais, enquanto o domínio ainda é aprendido, e que a lama não deve virar estado final. Remédios documentados: crescimento em pequenos passos com refatoração contínua, manter o sistema funcionando a cada mudança, isolar a parte ruim atrás de uma fachada enquanto se limpa devagar, separar partes que mudam em ritmos diferentes (camadas de cisalhamento) e, como último recurso, reconstruir reaproveitando o conhecimento do domínio.

**Catálogo resumido de estilos clássicos.** A tabela é qualitativa: "favorece" e "sacrifica" indicam tendência do estilo em sua forma típica, não garantia. Fielding compara estilos por propriedades induzidas e marca vários efeitos como dependentes do domínio do problema; nenhum estilo é o melhor em tudo, e melhorar uma propriedade costuma piorar outra.

| Estilo | Particionamento típico | Topologia típica | Favorece | Sacrifica | Tópico |
|---|---|---|---|---|---|
| Camadas | Técnico | Monolítico | Simplicidade, baixo custo inicial, familiaridade | Agilidade de mudança de negócio, implantação independente, escala diferenciada | [02](./02-arquitetura-em-camadas.md) |
| Hexagonal, clean, onion | Técnico (em torno do domínio) | Monolítico | Independência do domínio em relação a infraestrutura, testabilidade | Simplicidade inicial (mais indireção) | [03](./03-arquitetura-hexagonal.md), [04](./04-arquiteturas-clean-e-onion.md) |
| Fatias verticais | Domínio (por funcionalidade) | Monolítico | Mudança localizada por funcionalidade | Reuso entre fatias, consistência de convenções | [05](./05-fatias-verticais.md) |
| Monolito modular | Domínio | Monolítico | Modularidade com custo operacional de um só artefato | Escala e implantação independentes por módulo | [07](./07-monolito-modular.md) |
| Baseado em serviços | Domínio (coarse-grained) | Distribuído, poucos serviços | Equilíbrio entre pragmatismo e implantação parcial | Elasticidade fina, isolamento de dados quando há banco compartilhado | [08](./08-arquitetura-baseada-em-servicos-e-soa.md) |
| SOA orquestrada | Técnico (serviços de reuso) | Distribuído | Reuso de capacidades corporativas | Agilidade, simplicidade; tende a gargalo central | [08](./08-arquitetura-baseada-em-servicos-e-soa.md) |
| Microsserviços | Domínio (fine-grained) | Distribuído, dados privados | Implantação independente, escala diferenciada, isolamento de falhas, autonomia de equipe | Simplicidade, custo operacional, desempenho de rede, consistência de dados | [09](./09-microsservicos.md) |
| Orientado a eventos | Variável | Distribuído (ou assíncrono em processo) | Desacoplamento temporal, reatividade, escalabilidade | Previsibilidade do fluxo, testabilidade, consistência imediata | [14](./14-arquitetura-orientada-a-eventos/INDICE.md) |
| Dutos e filtros | Técnico (por etapa) | Geralmente monolítico | Composição, reuso de etapas, simplicidade de fluxo de dados | Interatividade, latência de propagação | [17](./17-estilo-pipeline.md) |
| Microkernel | Técnico (núcleo e extensões) | Geralmente monolítico | Extensibilidade, personalização | Escala e desempenho do núcleo | [18](./18-microkernel-e-plug-ins.md) |
| Sem servidor | Domínio (por função) | Distribuído, gerenciado | Redução de operação de infraestrutura, elasticidade | Controle, latência de partida, dependência do provedor | [19](./19-arquitetura-sem-servidor.md) |
| Baseado em espaço | Técnico (processamento e dados em memória) | Distribuído | Elasticidade e escala sob carga variável | Simplicidade, custo, consistência dos dados | [20](./20-arquitetura-baseada-em-espaco.md) |

A coluna "Particionamento típico" e a coluna de topologia descrevem o caso comum; quase todo estilo admite a outra variante (camadas dentro de cada serviço distribuído, por exemplo). Estilos se combinam: componentes de um estilo podem ter estrutura interna de outro estilo, um componente pode usar conectores de estilos diferentes, e um nível da descrição pode ser elaborado em estilo distinto. Critérios de escolha e combinação estão em [seleção, combinação e evolução de estilos](./21-selecao-combinacao-e-evolucao-de-estilos.md).

**Como ler uma tabela de características sem tratá-la como verdade absoluta.** Tabelas de estrelas ou sinais (+, -, ±) sintetizam tendências para um sistema-protótipo. Leia assim: (1) a nota depende da forma de implementação, não apenas do rótulo do estilo; (2) o efeito muda com o domínio (o que é vantagem para um sistema é irrelevante para outro); (3) as características são avaliadas por quantum, então um estilo distribuído pode ter notas diferentes em cada quantum; (4) soma de estrelas não é critério de decisão, porque características têm pesos diferentes; (5) a tabela não mede custo de equipe, maturidade operacional nem o estado dos dados. Use-a para gerar hipóteses e perguntas, depois valide contra os atributos de qualidade priorizados em [planejamento e requisitos](../planejamento-e-requisitos/).

## Regras

1. **DEVE** descrever qualquer arquitetura como componentes, conectores e restrições antes de nomeá-la por um estilo. Porque: o nome do estilo sem as restrições deixa as propriedades induzidas implícitas e não verificáveis.
2. **DEVE** listar, para cada restrição adotada, a propriedade que ela compra e a que ela sacrifica. Porque: restrição sem propriedade-alvo é custo sem retorno.
3. **DEVE** classificar o sistema nos três eixos (particionamento, topologia de implantação, forma de comunicação) e na propriedade dos dados antes de comparar estilos. Porque: comparar estilos por rótulo mistura eixos independentes.
4. **DEVE** decidir primeiro monolítico × distribuído, depois propriedade dos dados, depois forma de comunicação. Porque: a decisão de topologia é a mais cara de reverter e condiciona as demais.
5. **DEVE** tratar toda chamada entre processos como sujeita às falácias da computação distribuída: limite de tempo, falha parcial, contrato versionado e idempotência onde houver repetição. Porque: o código escrito como se a rede fosse local falha em produção de forma intermitente.
6. **DEVE** contar os quanta do sistema considerando banco compartilhado e comunicação síncrona, não apenas o número de artefatos de código. Porque: serviços separados que compartilham banco ou se chamam sincronamente continuam um único quantum operacional.
7. **DEVE** definir características arquiteturais (escala, disponibilidade, desempenho) por quantum. Porque: um valor único para o sistema esconde partes com necessidades diferentes.
8. **DEVERIA** preferir particionamento por domínio quando as mudanças mais frequentes seguem o negócio e particionamento técnico quando a mudança dominante é troca de tecnologia ou capacidade técnica. Porque: o particionamento deve acompanhar o eixo de mudança mais provável.
9. **DEVERIA** alinhar o particionamento à estrutura de equipes, ou planejar a mudança de equipes junto. Porque: o desenho acaba espelhando a comunicação da organização.
10. **DEVERIA** começar monolítico e modular quando o domínio ainda é incerto, e distribuir quando houver motivo mensurável (implantação independente, escala diferenciada, isolamento de falhas). Porque: fronteiras distribuídas erradas custam muito mais para corrigir que fronteiras internas erradas.
11. **DEVERIA** usar conascência por nome e tipo nas fronteiras entre componentes e eliminar conascência por significado implícito, posição, ordem e tempo entre componentes distantes. Porque: a regra da localidade pede acoplamento mais fraco quanto maior a distância.
12. **DEVERIA** impor as restrições do estilo com verificação automática (regras de dependência, testes de arquitetura). Porque: restrição que depende de disciplina humana se perde sob pressão de prazo.
13. **EVITAR** distribuir por moda ou por tamanho de equipe imaginado. Porque: o custo de operar sistemas distribuídos é pago desde o primeiro dia e o benefício só aparece com escala real.
14. **EVITAR** chamar de "serviços independentes" componentes que compartilham banco ou exigem implantação conjunta. Porque: o sistema paga o custo de distribuição sem obter a independência.
15. **EVITAR** tratar a tabela de características como critério de decisão isolado. Porque: ela descreve tendência do estilo típico, não o seu sistema.
16. **EVITAR** deixar código descartável (protótipo, script pontual) entrar sem fronteira no sistema principal. Porque: é o caminho clássico para a grande bola de lama.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Todo o sistema exige as mesmas características e o domínio é incerto | Um quantum, monolítico e modular (ver [monolito modular](./07-monolito-modular.md)) | Avalie mais de um quantum |
| Partes do sistema exigem escala, disponibilidade ou cadência de implantação muito diferentes | Separe em quanta distintos (distribuído) | Mantenha unidade única |
| Mudanças de negócio tocam várias camadas técnicas a cada entrega | Particione por domínio | Mantenha particionamento técnico |
| A mudança dominante é troca de tecnologia de uma capacidade técnica (apresentação, persistência) | Particionamento técnico com portas bem definidas (ver [hexagonal](./03-arquitetura-hexagonal.md)) | Particione por domínio |
| Dois serviços compartilham banco ou se chamam sincronamente em todo fluxo | Trate-os como um quantum; ou separe dados e torne a comunicação assíncrona | Aceite a unidade e simplifique |
| Uma chamada passa a cruzar a rede | Defina limite de tempo, política de repetição, contrato versionado e comportamento em falha parcial | Mantenha chamada em processo |
| A estrutura existente tem estado global, dependências cíclicas e nenhuma fronteira | Aplique crescimento em pequenos passos: isole atrás de fachada, extraia por fronteira, mantenha testes | Reconstrução, apenas se o conserto incremental não for viável |
| A tabela de características aponta um estilo favorito | Teste a hipótese com cenários dos atributos de qualidade prioritários | Não decida pela tabela |
| Precisa justificar a escolha entre estilos | Siga [seleção, combinação e evolução de estilos](./21-selecao-combinacao-e-evolucao-de-estilos.md) | Registre a decisão (ver [decisões e documentação](../decisoes-e-documentacao/)) |

> Nota (posição minoritária): defensores de começar já distribuído argumentam que isso habitua a equipe a trabalhar em unidades pequenas e independentes e é razoável em substituição de sistema existente, onde as fronteiras são mais previsíveis. A posição dominante nas fontes consultadas é que a distribuição prematura é cara e que as fronteiras certas costumam ser descobertas depois, com o sistema em operação; as próprias fontes tratam essa evidência como limitada.

## Checklist

**Ao planejar**

- [ ] Os atributos de qualidade prioritários estão definidos (ver [planejamento e requisitos](../planejamento-e-requisitos/)).
- [ ] O sistema foi classificado nos eixos: particionamento, topologia, comunicação, propriedade dos dados.
- [ ] Os quanta foram contados considerando banco compartilhado e comunicação síncrona.
- [ ] Cada quantum tem suas características arquiteturais declaradas.
- [ ] Cada restrição adotada tem propriedade-alvo e custo registrados.
- [ ] Toda fronteira distribuída tem tratamento para as oito falácias (tempo limite, falha parcial, versionamento, segurança).
- [ ] O particionamento foi comparado com a estrutura de equipes.
- [ ] Os conectores entre componentes distantes usam conascência de nome e tipo.
- [ ] Existe plano para manter a estrutura sob verificação automática.

**Ao revisar**

- [ ] O que se chama de "serviço independente" é implantável sozinho de fato?
- [ ] Há banco compartilhado ou chamada síncrona em cadeia que funde quanta?
- [ ] Uma mudança de negócio típica toca quantos componentes e quantos artefatos?
- [ ] Há dependências cíclicas, estado global ou componentes sem fronteira declarada?
- [ ] Código descartável está isolado do sistema principal?
- [ ] Camadas ou componentes pass-through concentram a maior parte do tráfego sem lógica?
- [ ] As restrições do estilo são verificadas por teste ou ferramenta, não só por convenção?
- [ ] A decisão cita o eixo e a característica que a motivou, não só o nome do estilo?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Estado global ou duplicado acessado por partes distantes; dependências cíclicas; ninguém sabe onde fica a regra | Tratar como grande bola de lama: isolar atrás de fachada, extrair por fronteira em passos pequenos, manter testes |
| Serviços "independentes" que exigem implantação conjunta ou compartilham o mesmo banco | Reconhecer um único quantum; separar dados e tornar comunicação assíncrona, ou fundir os serviços |
| Distribuição adotada sem característica diferente por parte | Voltar a um monolito modular ou reduzir a granularidade (ver [granularidade e monolito distribuído](./10-granularidade-de-servicos-e-monolito-distribuido.md)) |
| Chamadas remotas escritas como chamadas locais, sem limite de tempo nem tratamento de falha parcial | Aplicar o tratamento das falácias a cada fronteira de rede |
| Toda funcionalidade exige alterar todas as camadas e todas as equipes | Avaliar particionamento por domínio |
| Camadas que só repassam chamadas, sem lógica (a maioria das requisições atravessa sem processamento) | Abrir camadas ou trocar de estilo |
| Escolha de estilo por tabela de estrelas ou por moda | Validar com cenários dos atributos de qualidade prioritários |
| Conectores entre serviços dependem de códigos mágicos, ordem de campos ou tempo de resposta | Trocar por contratos nomeados e tipados; reduzir conascência pela regra do grau |
| Protótipo ou script pontual virou parte permanente do núcleo | Isolar, reescrever ou descartar; não deixar entrar sem fronteira |
| Estilo adotado só no diagrama; o código viola as restrições | Verificação automática das regras de dependência; ajustar o diagrama ou o código |
| Restrições do estilo sem propriedade-alvo declarada | Registrar o que cada restrição compra e custa, ou removê-la |

## Exemplo agnóstico

Descrição de uma arquitetura como componentes, conectores e restrições, com contagem de quanta e verificação de restrições. Pseudocódigo neutro.

```
-- modelo
componentes:
  pedidos      { particao: dominio, armazenamento: dados_pedidos,  quantum_alvo: vendas }
  cobranca     { particao: dominio, armazenamento: dados_cobranca, quantum_alvo: financeiro }
  catalogo     { particao: dominio, armazenamento: dados_catalogo, quantum_alvo: vendas }
  relatorios   { particao: dominio, armazenamento: dados_pedidos,  quantum_alvo: relatorios }   -- compartilha armazenamento com pedidos

conectores:
  pedidos  -> cobranca    { forma: assincrona, contrato: por_nome_e_tipo }
  pedidos  -> catalogo    { forma: sincrona,   contrato: por_nome_e_tipo }
  relatorios -> pedidos   { forma: leitura_direta_de_dados }

restricoes_do_estilo:
  R1: nenhum componente le armazenamento de outro componente exceto por contrato publicado
  R2: conectores entre quanta pretendidos (quantum_alvo) sao assincronos
  R3: sem ciclos de dependencia entre componentes

-- contagem de quanta: une componentes que dependem do mesmo ponto de acoplamento
-- estatico (armazenamento) ou que se chamam de forma sincrona
funcao contar_quanta(componentes, conectores):
  grupos = cada componente em seu proprio grupo
  para cada par (a, b) de componentes:
    se a.armazenamento == b.armazenamento: unir(grupos, a, b)
  para cada conector c:
    se c.forma == sincrona: unir(grupos, c.origem, c.destino)
    se c.forma == leitura_direta_de_dados: unir(grupos, c.origem, c.destino)
  retornar grupos distintos

-- resultado esperado para o modelo acima:
--   {pedidos, catalogo, relatorios}   (catalogo por chamada sincrona; relatorios por armazenamento compartilhado)
--   {cobranca}
--   => 2 quanta, apesar de 4 componentes

-- verificacao de restricoes
funcao verificar(modelo):
  para cada conector c:
    se c.forma == leitura_direta_de_dados: violacao(R1, c)
    -- usa o quantum pretendido, declarado no modelo: contar_quanta ja une quem se chama de forma
    -- sincrona, entao comparar com o resultado dela nunca acusaria violacao
    se c.origem.quantum_alvo != c.destino.quantum_alvo e c.forma == sincrona: violacao(R2, c)
  se existe ciclo no grafo de componentes: violacao(R3)
```

Leitura do resultado: `relatorios` lendo o armazenamento de `pedidos` viola R1 e funde os dois no mesmo quantum; corrigir significa publicar um contrato de leitura (ou réplica de leitura própria) para `relatorios`. A chamada síncrona de `pedidos` para `catalogo` mantém os dois no mesmo quantum e não viola R2, porque o alvo declarado é o mesmo; isso é aceitável se ambos precisam das mesmas características de escala e disponibilidade; se o catálogo precisa escalar de forma diferente, ele ganha outro `quantum_alvo`, R2 passa a acusar a chamada, e ela deve se tornar assíncrona ou o catálogo deve ser consultado por cópia local.

## Referências

**Livros**

- Mark Richards, Neal Ford, *Fundamentals of Software Architecture* (2ª ed., cap. de estilos, partição e quantum; 1ª ed., caps. 7 e 8) — https://danlebrero.com/2021/11/17/fundamentals-of-software-architecture-summary/ — embasa: estilo × padrão (segundo Richards e Ford), catálogo de estilos, partição técnica × domínio, monólito × distribuído, definição de quantum, conascência e suas regras de grau e localidade. Fonte aberta: resumo detalhado por capítulo (o livro em si não foi aberto).
- Mark Richards, Neal Ford, *Fundamentals of Software Architecture*, cap. 7 — https://romerogabriel.github.io/mastering-software-architecture/arch_characteristics/scope — embasa: quantum como escopo de características, independência de implantação, coesão funcional, comunicação síncrona (anotações de leitura, abertas; o texto original não foi aberto).
- Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani, *Software Architecture: The Hard Parts*, cap. 2 (acoplamento estático e dinâmico; definição de quantum) — (não aberto: citado por conhecimento consolidado); redação do quantum e separação estático/dinâmico confirmadas nas fontes abertas https://www.besthub.dev/articles/architecture-quantum-defining-the-scope-of-architectural-characteristics-in-distributed-systems-5f2f090c96f7 e https://the-evise.github.io/fundamentals-of-software-architecture/chapter-7-scope-of-architecture-characteristics.html — embasa: acoplamento estático, acoplamento dinâmico, banco compartilhado fundindo quanta, comunicação síncrona × assíncrona entre quanta.
- Len Bass, Paul Clements, Rick Kazman, *Software Architecture in Practice* (3ª e 4ª ed.) — https://www.sei.cmu.edu/library/software-architecture-in-practice-third-edition/ e https://www.pearson.com/en-us/subject-catalog/p/software-architecture-in-practice/P200000000111/9780137468218 — embasa: arquitetura como estrutura de elementos e interações, padrões e táticas por atributo de qualidade (cap. 3, seção 3.4) e estruturas e visões (cap. 1). Páginas oficiais (descrição e sumário); o texto não foi aberto.
- Frank Buschmann et al., *Pattern-Oriented Software Architecture, Volume 1: A System of Patterns* — https://en.wikipedia.org/wiki/Pattern-Oriented_Software_Architecture — embasa: três níveis de padrões (arquiteturais, de projeto, idiomas). Página de referência sobre o livro; o texto não foi aberto.
- Mary Shaw, David Garlan, *Software Architecture: Perspectives on an Emerging Discipline* — (não aberto: citado por conhecimento consolidado; cap. 2 e 3); o conteúdo equivalente foi confirmado no artigo de Garlan e Shaw listado abaixo.

**Artigos/papers**

- David Garlan, Mary Shaw, *An Introduction to Software Architecture* (CMU-CS-94-166, 1994), seções 3 e 3.8 — https://www.cs.cmu.edu/afs/cs/project/able/ftp/intro_softarch/intro_softarch.pdf — embasa: componentes e conectores como grafo, definição de estilo (vocabulário e restrições), perguntas para descrever um estilo, combinação de estilos (hierarquia, múltiplos conectores, elaboração em outro estilo), comparação de estilos por trade-off.
- Dewayne Perry, Alexander Wolf, *Foundations for the Study of Software Architecture* (1992), seção 3 — https://webhome.csc.uvic.ca/~hausi/480/papers/perry.pdf — embasa: elementos, forma e justificativa; estilo como abstração que restringe elementos e relações; contínuo entre estilo e arquitetura.
- Roy Fielding, *Architectural Styles and the Design of Network-based Software Architectures*, cap. 1 — https://www.ics.uci.edu/~fielding/pubs/dissertation/software_arch.htm — embasa: definições de arquitetura, componente, conector, configuração, estilo, padrão de projeto; estilo como conjunto de restrições que induz propriedades.
- Roy Fielding, *Architectural Styles and the Design of Network-based Software Architectures*, cap. 3 — https://www.ics.uci.edu/~fielding/pubs/dissertation/net_arch_styles.htm — embasa: classificação de estilos por propriedades induzidas e a leitura de tabelas com +, - e ± dependentes do domínio.
- Brian Foote, Joseph Yoder, *Big Ball of Mud* — http://www.laputan.org/mud/ — embasa: definição, forças causais, padrões relacionados e remédios.

**Blogs**

- Martin Fowler, *Monolith First* — https://martinfowler.com/bliki/MonolithFirst.html — embasa: prêmio da distribuição, dificuldade de acertar fronteiras, monólito modular antes da divisão, ressalvas e contra-argumento.
- Martin Fowler, *Software Architecture Guide* — https://martinfowler.com/architecture/ — embasa: arquitetura como "o que é importante", relação entre qualidade interna e velocidade de entrega, custos da distribuição.
- Martin Fowler, *First Law of Distributed Object Design* — https://martinfowler.com/bliki/FirstLaw.html — embasa: apenas o enunciado "não distribua seus objetos"; a justificativa (chamada remota mais lenta, falhas próprias, grão grosso) vem do artigo de Fowler sobre objetos distribuídos e microsserviços, listado em [sistemas-distribuidos-e-consistencia/01](../sistemas-distribuidos-e-consistencia/01-modelos-de-sistema-e-limites-teoricos.md).

**Sites/guias de referência**

- Fallacies of distributed computing — https://en.wikipedia.org/wiki/Fallacies_of_distributed_computing — embasa: lista das oito falácias e a nona.
- Connascence — https://connascence.io/ , https://connascence.io/name.html , https://connascence.io/meaning.html , https://connascence.io/timing.html , https://connascence.io/value.html — embasa: dimensões (força, grau, localidade) e definições das formas de nome, significado, tempo e valor.
- Architectural pattern — https://en.wikipedia.org/wiki/Architectural_pattern — embasa: padrão arquitetural × estilo × padrão de projeto e a nota sobre fronteira difusa.
- developertoarchitect.com (Mark Richards) — https://www.developertoarchitect.com/ — página inicial aberta; não traz conteúdo específico sobre estilos, quantum ou particionamento, usada só para localizar a obra do autor.
