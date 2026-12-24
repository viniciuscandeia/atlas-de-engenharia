---
assunto: arquitetura-e-estilos
topico: monolito-modular
resumo: Uma única unidade de implantação organizada em módulos de negócio com interface pública, dados isolados e dependências sem ciclos, imposta por verificação automática.
quando_ler: ao escolher a estrutura de um sistema novo ou em crescimento, ao decidir entre monolito e serviços, ou ao ver módulos de um monolito se misturarem.
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/02-arquitetura-em-camadas, arquitetura-e-estilos/03-arquitetura-hexagonal, arquitetura-e-estilos/05-fatias-verticais, arquitetura-e-estilos/08-arquitetura-baseada-em-servicos-e-soa, arquitetura-e-estilos/09-microsservicos, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos, arquitetura-e-estilos/13-decomposicao-de-monolito-em-servicos, arquitetura-e-estilos/14-arquitetura-orientada-a-eventos, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, banco-de-dados/04-chaves-e-integridade-referencial, banco-de-dados/12-transacoes-e-niveis-de-isolamento]
---
# Monolito modular

## Conceitos

**Monolito** descreve a unidade de implantação, não a qualidade do projeto: o sistema inteiro é construído, testado e implantado como um único artefato executável. Um monolito pode ser bem ou mal estruturado; "monolito" não é sinônimo de "legado" nem de "bola de lama".

**Monolito modular** é um monolito cujo código é dividido em **módulos com fronteiras fortes**, de modo que cada módulo:

1. **Corresponde a uma área de negócio** (um contexto delimitado ou subdomínio), não a uma camada técnica. Cada módulo é uma fatia vertical que contém tudo de que precisa: regras, casos de uso, persistência. Uma mudança de negócio deveria tocar um módulo só. A identificação dos contextos é assunto de [planejamento e requisitos](../planejamento-e-requisitos/).
2. **Expõe uma interface pública pequena e estável** e esconde todo o resto. O que é exposto vira contrato; o que não é exposto pode mudar sem coordenação.
3. **É dono exclusivo dos seus dados.** Nenhum outro módulo lê ou escreve nas suas estruturas de armazenamento; só se chega a eles pela interface pública.
4. **Declara suas dependências** e participa de um grafo de dependências **sem ciclos**.
5. **É, em princípio, substituível ou extraível**: poderia virar um serviço sem reescrever os módulos vizinhos, porque eles só conhecem o contrato.

**Fundamento (ocultação de informação).** O critério clássico de decomposição é esconder em cada módulo uma decisão de projeto difícil ou provável de mudar. O módulo é caracterizado pelo conhecimento que possui e esconde dos demais, e sua interface é escolhida para revelar o mínimo possível sobre o interior. Decompor por etapas de processamento (fluxograma) é quase sempre o critério errado, porque as decisões de projeto atravessam o tempo de execução e uma mudança de formato acaba tocando todos os módulos. Os benefícios esperados são três: prazo (equipes trabalham em módulos diferentes com pouca comunicação), flexibilidade (mudanças drásticas ficam confinadas a um módulo) e compreensibilidade (estuda-se um módulo por vez).

**Diferença para o monolito em camadas.** Em camadas ([02-arquitetura-em-camadas](./02-arquitetura-em-camadas.md)) o código se organiza por papel técnico (apresentação, domínio, persistência). Um subdomínio fica espalhado por todas as camadas, e uma funcionalidade nova atravessa todas elas. Isso desalinha o código dos subdomínios e dos times, e qualquer classe pode chamar qualquer outra. No monolito modular o eixo primário de divisão é o negócio e cada módulo pode ter suas próprias camadas internas. Camadas e módulos são ortogonais; o que muda é qual deles é o eixo principal. A estrutura interna do módulo é livre (camadas, hexagonal em [03-arquitetura-hexagonal](./03-arquitetura-hexagonal.md), ou outra); a relação com [fatias verticais](./05-fatias-verticais.md) é de parentesco: o módulo é uma fatia grande e com fronteira imposta.

**Por que o estilo existe.** Resolve dois problemas ao mesmo tempo:

- Um monolito sem fronteiras degrada: mudanças simples quebram testes sem relação aparente, o tempo de teste cresce, um recém-chegado precisa entender o sistema todo para mexer em uma parte.
- Serviços distribuídos cobram um custo operacional alto desde o primeiro dia (rede, falhas parciais, consistência eventual, observabilidade) e exigem fronteiras corretas desde o início, quando o domínio ainda é mal compreendido. Fronteiras de serviço erradas são caras de corrigir; fronteiras de módulo erradas são refatoração local.

O monolito modular entrega a maior parte do benefício estrutural dos serviços (autonomia de times sobre partes distintas, baixo acoplamento, possibilidade futura de extração) sem pagar a distribuição.

**Três níveis de isolamento de dados** (do mais fraco ao mais forte, todos dentro do mesmo sistema):

1. Tabelas no mesmo esquema, separadas só por convenção de nome. Degrada com o crescimento.
2. **Esquema (espaço de nomes) por módulo** no mesmo banco, com um papel de acesso por módulo quando o banco permite trocar de papel dentro da transação (ver "Papel por módulo e transação única"). É o ponto de partida recomendado.
3. **Banco separado por módulo**, ainda dentro de um único monolito. Isolamento rígido; custo operacional maior; é o passo que prepara a extração de fato.

**Papel por módulo e transação única.** Uma transação vive em uma conexão, e a conexão entra no banco com uma credencial. Se a credencial de cada módulo só enxerga o próprio esquema, não existe transação que grave em dois módulos. Há três saídas, e só as duas primeiras mantêm a transação única:

1. **Troca de papel na transação**, se o banco oferecer: a aplicação conecta com um papel sem acesso direto a nenhuma tabela, autorizado a assumir o papel de cada módulo. A fachada do módulo assume o papel dele ao entrar e restaura o anterior ao sair, com efeito limitado à transação. Isso pega o acesso acidental a esquema alheio; não é isolamento contra código hostil, porque qualquer código na conexão pode trocar de papel.
2. **Uma credencial da aplicação** com acesso a todos os esquemas, e isolamento garantido por teste de dependência e de consultas no pipeline. Mantém a transação única.
3. **Credencial e conexão por módulo**, com transações por módulo e passos repetíveis. Isolamento real, sem transação única; é o desenho de quem vai extrair o módulo.

A mecânica de esquemas e permissões no banco é tratada em [banco-de-dados](../banco-de-dados/INDICE.md) e a propriedade de dados entre serviços em [11-dados-em-arquiteturas-de-servicos](./11-dados-em-arquiteturas-de-servicos.md).

**Acoplamento em tempo de projeto e em tempo de build.** O primeiro é a probabilidade de uma mudança em A forçar mudança coordenada em B. O segundo é a probabilidade de uma mudança em A forçar recompilação e reteste de B. Ambos importam: o primeiro decide a autonomia dos times; o segundo decide o tempo do pipeline.

## Regras

**Fronteiras e interface**

1. **DEVE** alinhar módulos a subdomínios/contextos de negócio, e não a camadas técnicas. Porque: mudança de negócio deve tocar um módulo, e camadas técnicas espalham um subdomínio por todo o código.
2. **DEVE** começar com nada público e expor apenas o que outros módulos realmente precisam. Porque: tudo que é exposto vira API e prende o módulo a esse contrato.
3. **DEVE** modelar a interface pública em torno de casos de uso do consumidor, com objetos de transferência próprios para cada necessidade (por exemplo "dados do pedido para entrega"), e manter entidades de domínio e repositórios internos. Porque: operações genéricas de leitura/escrita e entidades expostas reproduzem acoplamento por dados e impedem trocar a implementação.
4. **DEVE** manter a interface pública de granularidade grossa (fachada de módulo) e testável com dublês. Porque: uma API fina, feita de entidades e repositórios, faz um módulo depender da estrutura interna do outro e impede testá-lo isoladamente.
5. **DEVERIA** segregar a interface por consumidor quando clientes diferentes usam partes diferentes (por exemplo, interface de criação separada da de consulta de crédito). Porque: cada consumidor só é afetado por mudanças na parte que usa.
6. **EVITAR** o módulo "compartilhado/comum" que acumula regra de negócio. Porque: vira o ponto de acoplamento de todos. Só código técnico genérico, estável e sem conhecimento de domínio pertence a um núcleo compartilhado.

**Dependências**

7. **DEVE** manter o grafo de dependências entre módulos acíclico e com direção declarada. Porque: ciclos impedem tratar módulos como unidades independentes (todos os módulos do ciclo ficam, na prática, fundidos) e impedem a extração.
8. **DEVE** tratar associações entre entidades de módulos diferentes como violação, inclusive as bidirecionais e as carregadas sob demanda pela camada de persistência. Porque: ligam os módulos pelo modelo interno e criam ciclos escondidos.
9. **DEVERIA** orientar dependências para módulos mais estáveis, e inverter a direção (observador/evento) quando a dependência não pertence à responsabilidade central do módulo (por exemplo, notificar um cliente depois de um cadastro). Porque: o módulo central fica com menos motivos para mudar e aberto a extensão.
10. **DEVERIA** fundir dois módulos que mudam sempre juntos e se acoplam fortemente. Porque: fronteira que precisa ser atravessada em toda mudança é fronteira errada.

**Dados**

11. **DEVE** dar a cada módulo propriedade exclusiva dos seus dados: nenhum outro módulo lê ou escreve nas suas estruturas, mesmo estando no mesmo banco. Porque: é o acoplamento mais difícil de desfazer e a parte mais difícil de uma extração futura.
12. **DEVE** proibir chaves estrangeiras e junções entre estruturas de módulos diferentes. Dentro de um módulo, ambas são permitidas. Porque: uma chave estrangeira cruzada impede separar os dados, e uma junção cruzada acopla consultas à estrutura interna do outro módulo.
13. **DEVE** obter dados de outro módulo pela interface pública, ou por um modelo de leitura próprio mantido por eventos, nunca pela consulta direta. Porque: preserva o encapsulamento do esquema.
14. **DEVERIA** usar um esquema por módulo como padrão inicial e, para impor o acesso, um papel por módulo assumido dentro da transação, se o banco permitir; se não, uma credencial da aplicação com teste automático de consultas. **EVITAR** credencial e conexão separadas por módulo enquanto valer a transação única da regra 21. Porque: o esquema deixa evidente a que módulo cada estrutura pertence, e conexões separadas não compartilham transação.
15. **DEVERIA** guardar, no módulo consumidor, o identificador do registro do outro módulo como valor simples (sem restrição referencial), validando existência pela interface pública quando necessário. Porque: mantém a referência sem acoplar a estrutura.

**Comunicação**

16. **DEVE** fazer toda comunicação entre módulos por um de dois contratos explícitos: chamada à interface pública (síncrona) ou evento publicado (reação desacoplada). Porque: ambos são contratos versionáveis; acesso a internos não é.
17. **DEVERIA** usar chamada direta quando o chamador precisa da resposta, o fluxo é central à sua responsabilidade e ambos os módulos pertencem ao mesmo fluxo de negócio. **DEVERIA** usar evento quando a ação é secundária, quando vários interessados podem reagir, ou quando se quer o módulo emissor sem dependência de quem reage. Porque: chamada direta é simples e dá resposta imediata; evento inverte a dependência e permite extensão sem modificar o emissor.
18. **DEVE** definir o evento como contrato público do emissor, com os dados que um consumidor típico precisa (ou só o identificador, quando o consumidor consulta o resto pela interface pública). Porque: evento com payload de modelo interno vaza o interior e congela-o.
19. **EVITAR** eventos assíncronos e consistência eventual entre módulos sem necessidade concreta. Porque: dentro de um processo só, a complexidade (entrega garantida, idempotência, ordenação, compensação) não traz o benefício de implantação independente que a justificaria em serviços.

**Transações**

20. **DEVE** decidir explicitamente, para cada operação que altera dois ou mais módulos, entre uma única transação local e uma sequência de transações com compensação (ver tabela em Decisões). Porque: sem decisão, cada equipe improvisa uma variante diferente.
21. **DEVERIA** preferir uma única transação do banco por operação de negócio, mesmo atravessando módulos, enquanto o banco for um só e a extração não for iminente. Esta é a exceção (b) da regra 16 de [agregados](../design-de-codigo/13-agregados.md) à regra de um agregado por transação: um registro vale para o sistema inteiro, cada agregado mantém suas invariantes e sua versão conferida na gravação, os agregados são gravados em ordem fixa de identificador, nenhuma chamada remota roda dentro da transação, e a exceção acaba quando um dos módulos vira candidato a serviço. Porque: dá atomicidade e isolamento entre módulos sem compensação nem mensageria; o acoplamento fica na demarcação da transação, não nos dados. Uma transação que cobre esquemas de módulos diferentes não viola a proibição de junções e chaves cruzadas, pois nada nos dados é compartilhado.
22. **DEVE**, quando observadores em processo reagem a um evento dentro da mesma operação, executá-los dentro da transação dessa operação; se a reação tem efeito externo, o observador grava ali só o pedido durável, e o envio ocorre depois do commit. Porque: preserva a atomicidade; observadores fora da transação criam consistência eventual sem mecanismo de entrega que a sustente.
23. **DEVERIA**, ao optar por transações separadas, estruturar a operação com um primeiro passo que concentra as regras de negócio que podem falhar e passos seguintes que nunca falham por regra (só por infraestrutura) e podem ser repetidos. Porque: elimina a necessidade de compensações.

**Manutenção das fronteiras ao longo do tempo**

24. **DEVE** verificar as regras de dependência e de acesso automaticamente no pipeline e rejeitar a integração que as viole. Porque: sem pressão automática, a modularidade degrada sob prazo; revisão humana sozinha não pega violações indiretas.
25. **DEVE** usar, onde a linguagem permitir, visibilidade restrita ao módulo para tudo que não é interface pública, e unidades de build separadas para a interface e para a implementação. Porque: a barreira em tempo de compilação é a mais barata e a mais difícil de contornar sem perceber. A mecânica fica em [design de código](../design-de-codigo/); a automação por fitness functions em [decisões e documentação](../decisoes-e-documentacao/).
26. **DEVERIA** medir violações por módulo ao longo do tempo (contagem de chamadas a internos, associações cruzadas, ciclos) e tratá-las como dívida com meta de queda. Porque: permite isolar módulo a módulo em vez de exigir um grande esforço único.
27. **DEVERIA** dividir o código de cada módulo em um módulo de build de API e um de implementação quando o tempo de build e de teste pesar. Porque: mudanças na implementação deixam de recompilar e retestar os consumidores.
28. **DEVE** registrar, por módulo, o time responsável e a interface pública como contrato. Porque: dá a quem muda a interface um alvo claro para coordenar (a definição de fronteiras de time está em [sociotecnico](../sociotecnico/)).

**Evolução**

29. **DEVERIA** começar como monolito, e modularizar cedo, quando o domínio ainda é pouco compreendido ou o time é pequeno. Porque: descobrir as fronteiras certas é mais barato dentro de um processo; serviços congelam fronteiras antes de se conhecê-las.
30. **DEVERIA** deixar para decidir a separação física dos dados (banco por módulo) até haver razão concreta. Porque: o esquema por módulo já entrega o isolamento lógico e a extração posterior fica viável.
31. **DEVE** extrair um módulo para serviço só diante de um problema real que a modularidade não resolve (ver limites abaixo). Porque: serviços sem esse motivo geram o monolito distribuído ([10-granularidade-de-servicos-e-monolito-distribuido](./10-granularidade-de-servicos-e-monolito-distribuido.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Domínio pouco claro, time pequeno, produto ainda em validação | Monolito modular desde o início, com fronteiras provisórias e refatoráveis | — |
| Domínio complexo, volume limitado (uso interno, sistemas corporativos) | Monolito modular como destino, não apenas como etapa | — |
| Domínio simples, bem compreendido, escala de internet desde o início | Considerar serviços desde o início, com fronteiras definidas antes | Monolito modular e migrar quando o volume justificar |
| Domínio complexo e volume alto | Monolito modular primeiro; extrair módulos específicos quando a carga ou a necessidade de implantação independente aparecer | Híbrido: núcleo modular e poucos serviços grossos nas bordas |
| Módulo precisa do resultado de outro para continuar | Chamada à interface pública | — |
| Módulo emite um fato e outros reagem; reação é secundária ou há vários interessados | Evento em processo; observadores dentro da transação por padrão | Chamada direta se houver um único interessado central |
| Reação precisa sobreviver a falha ou rodar fora da operação do usuário | Evento assíncrono com registro durável e consumidor idempotente | Observador síncrono, na transação |
| Operação altera dois módulos, mesmo banco, sem extração iminente | **Uma transação do banco** cobrindo a operação, sob a exceção registrada da regra 21 | Passo com regras que falham + passos repetíveis, via evento durável |
| Módulo é candidato próximo a serviço, ou terá armazenamento separado | Dividir em transações por módulo, com o desenho "primeiro passo que pode falhar, passos seguintes repetíveis", antes da extração | Uma transação enquanto não houver separação |
| Módulo novo, equipe pequena | Esquema por módulo | Mesmo esquema com prefixo, só em sistema minúsculo e com teste de acesso |
| Transação única que cruza módulos e o banco troca de papel na transação | Papel por módulo, assumido pela fachada e restaurado na saída | Credencial única da aplicação e teste de consultas no pipeline |
| Credencial e conexão separadas por módulo são exigidas (auditoria, extração próxima) | Transações por módulo com passos repetíveis | Papel assumido na transação ou credencial única |
| Requisitos de isolamento rígido, cargas distintas ou extração planejada | Banco separado para o módulo | Esquema separado |
| Consulta de tela precisa de dados de vários módulos | Modelo de leitura dedicado (módulo próprio ou em um dos módulos) alimentado por eventos | Compor pela interface pública no consumidor, se volume for pequeno |
| Dois módulos mudam sempre juntos | Fundir | Reabrir a fronteira |
| Tempo de build/teste excede o tolerável (referência: pipeline até a implantação em cerca de 15 minutos) | Separar API e implementação em unidades de build; testes só do módulo afetado | Avaliar extração se persistir |
| Uma parte precisa escalar muito mais que o resto, ou usar pilha diferente, ou ciclo de release próprio | Extrair o módulo ([13-decomposicao-de-monolito-em-servicos](./13-decomposicao-de-monolito-em-servicos.md)) | Escalar o monolito inteiro enquanto o custo for aceitável |

> Nota (posição minoritária 1, comunicação): existe a defesa de comunicar módulos **somente** por eventos assíncronos, proibindo chamadas diretas, com barramento em memória e registro durável de saída e entrada. Isso torna a extração mais barata (os módulos já falam por mensagens) ao custo de consistência eventual, idempotência e ordenação desde o início. A posição dominante nas fontes é mista: fachada síncrona para o caso comum e eventos para reações desacopladas.

> Nota (posição minoritária 2, transações): a mesma corrente afirma que não é possível nem desejável uma transação que cruze módulos. A posição dominante (e a deste tópico) é preferir uma transação única enquanto os dados estiverem no mesmo banco, tratada como exceção registrada à regra de um agregado por transação ([agregados](../design-de-codigo/13-agregados.md), regra 16, caso b), e só passar a transações por módulo quando um módulo vira candidato a serviço, porque a transação por módulo "adiciona complexidade" sem o benefício de implantação independente.

> Nota (posição minoritária 3, integridade): uma fonte lista a integridade referencial entre módulos (impedir apagar o que outro módulo usa, sem lógica de compensação) como vantagem do monolito. É verdadeira como capacidade do banco, mas contradiz a regra de proibir chaves estrangeiras cruzadas. Adote a proibição se houver chance de extração; valide a existência pela interface pública e trate a remoção por evento ou verificação.

> Nota (posição minoritária 4, estrutura): uma corrente defende o monolito integrado, sem abstração de módulos, argumentando que o conhecimento do sistema inteiro deve ficar com todos e que serviços só valem para organizações com milhares de desenvolvedores. Vale como alerta contra a cerimônia excessiva, não contra as fronteiras: ela não nega que o código precise de estrutura interna.

### Limites do estilo

O monolito modular não resolve estes problemas; quando eles forem o motivo real, avaliar extração:

| Limite | Efeito | Sinal de que serviços ajudam |
|---|---|---|
| **Unidade de escala única** | Escala-se o processo inteiro, mesmo quando só um módulo está sobrecarregado; consumo de memória cresce; suposições de instância única precisam ser removidas | Um módulo precisa de recursos muito diferentes dos outros |
| **Unidade de implantação única** | Qualquer mudança implanta tudo; releases coordenados entre times; janela única | Times precisam de cadência de release independente |
| **Tempo de build e de teste** | Monolitos muito grandes levam minutos para reiniciar e testar | Separação de unidades de build não basta |
| **Raio de impacto de falhas** | Defeito num módulo (esgotamento de memória, laço, travamento) derruba o processo inteiro; um módulo crítico obriga todo o código a rodar na pilha mais cara | Exige isolamento de falha por módulo |
| **Plataforma única** | Todos os módulos na mesma linguagem e runtime | Um módulo exige tecnologia incompatível |
| **Banco único (se compartilhado)** | Contenção de bloqueios piora ao escalar instâncias; falha do banco afeta todos | Banco por módulo ainda não resolve gargalo de recurso |
| **Disciplina sob pressão** | Sem verificação automática, as fronteiras erodem | Isso é remediável sem serviços; não é motivo para dividir |

Nem todo problema de produtividade é de arquitetura: o monolito modular também **não** corrige processo de liberação ruim nem fronteiras mal escolhidas, e um sistema com muitas dependências cruzadas pode não ser decomponível depois.

## Checklist

**Ao planejar**

- [ ] Os módulos foram derivados de contextos/subdomínios de negócio, e não de camadas?
- [ ] Cada módulo tem uma frase dizendo qual decisão de projeto ou área de negócio ele esconde?
- [ ] O grafo de dependências entre módulos foi desenhado, com direção, e é acíclico?
- [ ] Cada módulo tem interface pública definida por casos de uso, com objetos de transferência próprios?
- [ ] Ficou decidido o nível de isolamento de dados (esquema por módulo como mínimo) e a forma de acesso (papel na transação, credencial única com teste, ou conexão por módulo), compatível com a escolha de transação?
- [ ] Há uma regra escrita para chamada direta × evento, e para transação única × sequência de transações?
- [ ] Os testes automáticos de fronteira (dependências, acesso a internos, acesso a dados) entram no pipeline antes do primeiro módulo?
- [ ] Os critérios que indicariam extração de um módulo (escala, ciclo de release, falha, tecnologia) estão registrados?
- [ ] Os módulos têm responsável (time) definido?

**Ao revisar**

- [ ] Algum módulo importa tipo, repositório ou entidade de outro que não esteja na interface pública?
- [ ] Existe chave estrangeira, junção ou consulta direta entre estruturas de módulos diferentes?
- [ ] Existe ciclo de dependência entre módulos (inclusive por entidades ou por associação bidirecional)?
- [ ] Os eventos publicados expõem modelo interno ou só dados de contrato?
- [ ] Observadores síncronos rodam dentro da transação da operação?
- [ ] Operações que cruzam módulos têm decisão registrada de transação (exceção da regra 21 ou sequência de passos)?
- [ ] Dentro da transação única não há chamada remota, e cada agregado confere a própria versão?
- [ ] O pipeline falha quando uma regra de fronteira é violada, ou só avisa?
- [ ] O módulo "comum" cresceu? Contém regra de negócio?
- [ ] Mudanças recentes em um módulo dispararam testes de módulos não relacionados?
- [ ] Alguma interface pública ficou grande ou genérica demais (CRUD de entidade)?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Pastas por camada técnica na raiz; uma funcionalidade nova altera todas | Reorganizar por módulo de negócio, com camadas dentro de cada módulo |
| Um módulo importa o repositório ou a entidade de outro | Criar interface pública de casos de uso e objetos de transferência próprios; esconder o resto |
| Associação entre entidades de módulos distintos (incluindo bidirecional) | Substituir por identificador simples e consulta pela interface, ou por modelo de leitura |
| Chave estrangeira ou junção entre estruturas de módulos | Remover a chave; guardar o identificador; compor por interface ou modelo de leitura |
| Todos os módulos usam as mesmas credenciais de banco e o mesmo esquema | Esquema por módulo; papel por módulo assumido na transação ou, sem esse recurso, teste automático que recusa consulta a esquema alheio |
| Módulo `comum`/`utilidades` com regras de negócio | Devolver a regra ao módulo dono; manter só código técnico e estável |
| Ciclo de dependência entre dois módulos | Inverter com evento/observador, extrair o conceito comum para um terceiro módulo ou fundir os dois |
| Interface pública que é um CRUD genérico de entidade | Redesenhar em torno de casos de uso do consumidor |
| Tudo público por padrão | Padrão restrito; expor caso a caso; verificação de visibilidade no build |
| Eventos assíncronos entre todos os módulos "para preparar os serviços", sem necessidade atual | Usar chamada direta e observadores na transação; migrar o que realmente for extrair |
| Várias transações por módulo com compensações, dentro de um banco só, sem plano de extração | Voltar a uma transação por operação |
| Eventos carregando o modelo interno inteiro | Publicar contrato mínimo estável; consumidor busca o restante pela interface |
| Fronteiras só documentadas, sem verificação | Teste automático de arquitetura no pipeline; falha bloqueia integração |
| Mudança em um módulo aciona todos os testes do sistema | Separar API e implementação em unidades de build; executar só o afetado |
| Módulos que mudam sempre juntos | Fundir |
| Serviços criados cedo, com implantação conjunta e dados compartilhados | Voltar ao monolito modular ou refazer fronteiras ([10-granularidade-de-servicos-e-monolito-distribuido](./10-granularidade-de-servicos-e-monolito-distribuido.md)) |
| Reescrita total para "modularizar" | Mover por etapas, com ferramenta de medição de violações e scripts de mudança automática |

## Exemplo agnóstico

Estrutura (módulos de negócio, não camadas):

```
sistema/
  anfitriao/                 # ponto de entrada: monta módulos, expõe a borda externa
  modulos/
    clientes/
      api/                   # PÚBLICO: interface + objetos de transferência + eventos
        GestaoDeCredito       # reservarCredito(clienteId, valor) -> Resultado
        InfoCliente           # {id, nome, limiteDisponivel}
        EventoClienteCriado   # {clienteId}
      impl/                  # PRIVADO: entidades, repositórios, regras
    pedidos/
      api/
        EventoPedidoCriado    # {pedidoId, clienteId, total}
      impl/
    notificacoes/
      api/
      impl/
  verificacoes/              # testes de arquitetura (rodam no pipeline)
```

Regras verificadas automaticamente:

```
regra 1: impl/ de X só é referenciado por X
regra 2: X.api só depende de tipos primitivos, de objetos de transferência e de outras api/
regra 3: grafo de dependências entre módulos é acíclico
regra 4: só a fachada de X assume o papel de X; nenhum módulo abre conexão própria
regra 5: nenhuma consulta em pedidos/impl menciona objetos do esquema "clientes"
```

Esquema de dados (SQL padrão, um banco, um esquema por módulo, sem chave cruzada):

```sql
CREATE SCHEMA clientes;
CREATE SCHEMA pedidos;

CREATE TABLE clientes.cliente (
  id UUID PRIMARY KEY,
  nome VARCHAR(200) NOT NULL,
  limite_total NUMERIC(14,2) NOT NULL,
  limite_reservado NUMERIC(14,2) NOT NULL DEFAULT 0,
  versao INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE pedidos.pedido (
  id UUID PRIMARY KEY,
  cliente_id UUID NOT NULL,          -- valor simples; sem REFERENCES para clientes.*
  total NUMERIC(14,2) NOT NULL,
  situacao VARCHAR(20) NOT NULL,
  versao INTEGER NOT NULL DEFAULT 1
);
```

Permissões (a sintaxe varia por banco; permissão sobre o esquema e permissão sobre as tabelas dele costumam ser concedidas à parte):

```
papel_clientes : ler e gravar só nas tabelas de clientes.*
papel_pedidos  : ler e gravar só nas tabelas de pedidos.*
papel_aplicacao: abre a conexão; nenhum acesso direto a tabela;
                 pode assumir papel_clientes e papel_pedidos, sem herdar os direitos deles

fachada do módulo M, em cada operação:
    anterior = papel atual
    assumir papel_M, com efeito só nesta transação
    executar a operação
    assumir anterior                 # falha no meio: a transação inteira é revertida
```

Caso padrão, uma transação por operação, atravessando módulos pela interface:

```
operação criarPedido(idComando, clienteId, total):
  iniciar transação                                  # uma só, no limite da operação
    pedidos.impl.registrarComando(idComando)         # chave única; se já existe, reverter e
                                                     # devolver o resultado gravado
    resultado = clientes.api.reservarCredito(clienteId, total)   # chamada local à fachada
    se resultado.falhou: reverter com "crédito insuficiente"
    pedido = pedidos.impl.criar(clienteId, total)
    publicar EventoPedidoCriado(pedido.id, clienteId, total)     # observadores rodam aqui dentro
    pedidos.impl.concluirComando(idComando, pedido.id)
  confirmar transação                                # atomicidade garantida pelo banco
# exceção registrada (regra 21): agregados Cliente e Pedido na mesma transação,
# gravados sempre nesta ordem em toda operação que toca os dois

clientes.impl.reservarCredito(clienteId, valor):
  cliente = carregar(clienteId)
  se cliente.limite_total - cliente.limite_reservado < valor: devolver Falhou
  gravar limite_reservado + valor e versao + 1, só se versao == cliente.versao
  se nenhuma linha mudou: conflito -> reverter e refazer a operação inteira, com limite
```

`notificacoes` registra-se como observador de `EventoPedidoCriado`: `pedidos` não depende de `notificacoes` (a dependência foi invertida), e a reação dentro da transação só grava o pedido de envio. Um processo à parte lê esse registro depois do commit e repete até conseguir, porque chamar o provedor de mensagens dentro da transação avisaria um pedido que ainda pode ser revertido.

Quando o módulo `clientes` virar candidato à extração, a exceção termina e a operação vira uma sequência, ainda antes de separar os processos:

1. `pedidos` grava, em uma transação local, o pedido `PENDENTE` e a mensagem `ReservarCredito(pedidoId, valor)` no registro de saída.
2. `clientes` recebe, reserva em transação local (idempotente por `pedidoId`) e grava a resposta `CreditoReservado` ou `CreditoRecusado` na própria saída. É o único passo remoto que pode falhar por regra, e por isso vem antes de qualquer outro efeito.
3. `pedidos` confirma ou cancela, só se o pedido ainda está `PENDENTE`. Vencido o prazo sem resposta, cancela e envia `LiberarCredito(pedidoId)`, que vale mesmo se chegar antes da reserva; reserva que responde depois do cancelamento recebe a mesma liberação.
4. Notificar e as demais reações partem da confirmação, em consumidores idempotentes.

## Referências

**Livros**

- Sam Newman, *Monolith to Microservices*, capítulos 1 a 4 localizados por seção (Monoliths; Planning a Migration, "The Good Choice" e "The Bad Choice"; Refactoring the Monolith > Modular Monolith; Decomposing the Database, no cap. 4 segundo o sumário) — https://eddmann.com/posts/notes-monolith-to-microservices-by-sam-newman/ (resumo por seção, de terceiro) e sumário oficial em https://samnewman.io/books/monolith-to-microservices/ — embasa: definição de monolito modular como processo único com módulos implantados juntos, passo intermediário antes de serviços, estado compartilhado/banco como principal desafio, alternativas mais simples a serviços para cada motivação (incluindo robustez e escala), fronteira por contexto, transações ACID restritas a um serviço depois da divisão.
- Sam Newman, *Monolith to Microservices*, resenha técnica com relato de equipes que pararam no monolito modular e do banco por contexto — https://www.bennadel.com/blog/3733-monolith-to-microservices-evolutionary-patterns-to-transform-your-monolith-by-sam-newman.htm — embasa: o monolito modular costuma resolver a maior parte dos problemas; banco por contexto como preparação opcional.
- Neal Ford, Mark Richards, Pramod Sadalage, Zhamak Dehghani, *Software Architecture: The Hard Parts* (não aberto: citado por conhecimento consolidado; capítulo sobre modularidade e granularidade) — embasa apenas o contexto geral de modularidade versus implantação; nenhuma regra deste tópico depende só dele.

**Artigos/papers**

- David L. Parnas, "On the Criteria To Be Used in Decomposing Systems into Modules", *Communications of the ACM*, 15(12), 1972 — https://wstomv.win.tue.nl/edu/2ip30/references/criteria_for_modularization.pdf (cópia digitalizada, lida nas páginas 1053 a 1058) — embasa: ocultação de informação como critério de decomposição, módulo como atribuição de responsabilidade, interface que revela o mínimo, comparação entre decompor por fluxograma e por decisões prováveis de mudar, benefícios (prazo, flexibilidade, compreensibilidade), estrutura hierárquica independente da boa decomposição.

**Blogs**

- Martin Fowler, "MonolithFirst" — https://martinfowler.com/bliki/MonolithFirst.html — embasa: começar como monolito, custo de entrada de serviços, fronteiras erradas caras de corrigir, modularidade de APIs e de armazenamento no monolito, disciplina necessária, nem todo sistema é decomponível depois.
- Chris Richardson, série "How modular can your monolith go?", partes 1, 2, 4, 5, 6 e 7 — https://microservices.io/post/architecture/2023/07/31/how-modular-can-your-monolith-go-part-1.html ; https://microservices.io/post/architecture/2023/08/20/how-modular-can-your-monolith-go-part-2.html ; https://microservices.io/post/architecture/2023/09/12/how-modular-can-your-monolith-go-part-4-physical-design.html ; https://microservices.io/post/architecture/2023/10/30/how-modular-can-your-monolith-go-part-5-domain-observers.html ; https://microservices.io/post/architecture/2023/11/13/how-modular-can-your-monolith-go-part-6-transactional-commands.html ; https://microservices.io/post/architecture/2024/05/13/how-modular-can-your-monolith-go-part-7-no-such-thing-as-a-modular-monolith.html — embasa: organização por domínio em vez de camadas, API grossa e acoplamento por entidades/repositórios, ciclos, acoplamento em tempo de build e módulos de API, observador como inversão de dependência, três estratégias de transação entre domínios, desalinhamento de camadas com subdomínios e times.
- Chris Richardson, "Architectural patterns for modular monoliths that enable fast flow" — https://microservices.io/post/architecture/2024/09/09/modular-monolith-patterns-for-fast-flow.html — embasa: módulo de domínio com API estilo fachada que esconde o esquema, módulo de build da API.
- Shopify Engineering, "Deconstructing the Monolith" — https://shopify.engineering/deconstructing-monolith-designing-software-maximizes-developer-productivity — embasa: componentização por conceitos de negócio, associações entre componentes como violação, API pública como fronteira, medição contínua de violações, motivos para não adotar serviços, refatorar quando a velocidade cai.
- David Heinemeier Hansson, "The Majestic Monolith" — https://signalvnoise.com/the-majestic-monolith/ — embasa: posição minoritária em favor do monolito integrado e custo da distribuição precoce.
- Kamil Grzybek, "Modular Monolith: A Primer" — https://www.kamilgrzybek.com/blog/posts/modular-monolith-primer — embasa: definição de monolito (uma unidade de implantação), requisitos do módulo (independente, completo, interface bem definida), interface pública como contrato (fachada ou evento).
- Milan Jovanovic, "Modular Monolith Data Isolation" e "Internal vs Public APIs in Modular Monoliths" — https://dev.to/milanjovanovictech/modular-monolith-data-isolation-13jp ; https://dev.to/milanjovanovictech/internal-vs-public-apis-in-modular-monoliths-3b58 — embasa: níveis de isolamento de dados, regras sobre junções e chaves entre módulos, API por casos de uso, credencial por módulo, modelo de leitura para consultas transversais.
- InfoQ, resumo da palestra de Sam Newman sobre decomposição de monolitos — https://www.infoq.com/news/2020/05/monolith-decomposition-newman/ — embasa: monolito como unidade de implantação, múltiplos bancos em um monolito modular, ocultação de informação, microsserviços não como padrão.
- InfoQ, artigo em defesa do monolito (parte 1) — https://www.infoq.com/articles/monolith-defense-part-1 — embasa: vantagens (transação do banco, integridade referencial, custo operacional), limites (escala, cesta única, build lento, erosão), regras de dependência verificadas no pipeline, quando considerar serviços.

**Sites/guias de referência**

- Kamil Grzybek, repositório "Modular Monolith with DDD" (README) — https://github.com/kgrzybek/modular-monolith-with-ddd — embasa: posição minoritária (comunicação só por eventos em memória, esquema por módulo, sem transação entre módulos, registro de saída e entrada), testes de arquitetura no pipeline, visibilidade restrita por módulo.
- PostgreSQL, documentação oficial, *GRANT*, *SET ROLE* e *SET* — https://www.postgresql.org/docs/current/sql-grant.html , https://www.postgresql.org/docs/current/sql-set-role.html , https://www.postgresql.org/docs/current/sql-set.html — embasa: permissão de esquema separada da permissão de tabelas; papel que pode ser assumido sem herdar direitos; após assumir, a verificação de permissão usa o papel assumido; efeito limitado à transação com `SET LOCAL`; qualquer usuário pode voltar ao papel original, logo não é isolamento contra código hostil (um banco como exemplo; outros podem não ter o recurso).
