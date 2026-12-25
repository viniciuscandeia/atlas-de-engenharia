---
assunto: arquitetura-e-estilos
topico: microsservicos
resumo: Estilo que divide o sistema em serviços pequenos, implantáveis de forma independente, modelados pelo domínio e donos do próprio estado; o que entrega, o que cobra, quando adotar e como não degenerar.
quando_ler: ao decidir se um sistema deve ser dividido em serviços independentes, ao projetar a topologia de uma arquitetura de serviços ou ao revisar uma adoção que não entrega autonomia.
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/08-arquitetura-baseada-em-servicos-e-soa, arquitetura-e-estilos/10-granularidade-de-servicos-e-monolito-distribuido, arquitetura-e-estilos/11-dados-em-arquiteturas-de-servicos, arquitetura-e-estilos/12-interacao-entre-servicos-orquestracao-e-coreografia, arquitetura-e-estilos/13-decomposicao-de-monolito-em-servicos, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos, resiliencia-e-tolerancia-a-falhas, sistemas-distribuidos-e-consistencia, observabilidade-e-operacao, entrega-continua, sociotecnico, infraestrutura-e-runtime]
---
# Microsserviços

## Conceitos

### Definição
Microsserviços são um estilo arquitetural em que o sistema é uma coleção de serviços pequenos, autônomos e fracamente acoplados, cada um executado em seu próprio processo, comunicando-se por interfaces explícitas pela rede. O que define o estilo não é o tamanho nem a tecnologia de transporte, e sim quatro propriedades que, juntas, produzem autonomia de entrega. Uma divisão em processos que não tenha essas propriedades paga o custo da distribuição sem receber o benefício (ver [monolito distribuído](./10-granularidade-de-servicos-e-monolito-distribuido.md)).

### As quatro propriedades definidoras

1. **Implantação independente.** Uma mudança em um serviço pode ser construída, testada, implantada e liberada aos usuários sem implantar nenhum outro serviço e sem coordenar janela com outro time. É a propriedade central: se dois serviços precisam ser liberados juntos, na prática são um só componente.
2. **Modelagem em torno do domínio.** Cada serviço implementa uma capacidade de negócio dentro de um contexto delimitado, com modelo próprio. Fronteiras seguem o padrão de mudança do negócio ("o que muda junto fica junto"), não camadas técnicas (um serviço de "banco", um de "regras", um de "tela").
3. **Dono do próprio estado.** O serviço persiste seus dados em armazenamento privado e os expõe só pela sua interface. Nenhum outro serviço lê ou escreve nas suas tabelas. Detalhes em [dados em arquiteturas de serviços](./11-dados-em-arquiteturas-de-servicos.md).
4. **Ocultação de informação.** O serviço expõe o mínimo necessário e esconde o resto (estrutura de dados, algoritmos, tecnologia interna). É o que torna a implantação independente possível: tudo que está dentro da fronteira pode mudar sem quebrar consumidores. Interface que vaza o modelo interno gera acoplamento de projeto e destrói as propriedades 1 e 3.

Corolários frequentes nas definições clássicas: equipes pequenas e multifuncionais donas do serviço durante todo o ciclo de vida ("você constrói, você opera"), endpoints inteligentes e canais simples (a lógica de negócio fica nos serviços, não no meio de transporte), automação total de infraestrutura, projeto para falha e projeto evolutivo (serviços são substituíveis, não eternos).

### O que o estilo compra

| Ganho | Mecanismo | Condição para realmente ocorrer |
|---|---|---|
| Autonomia de entrega | Implantação independente + dono único | Pipeline automatizado por serviço; contratos estáveis; sem mudanças em lockstep |
| Escala seletiva | Cada serviço escala conforme sua carga | Serviços com perfis de carga realmente distintos; automação de provisionamento |
| Isolamento de falha | Falha de um serviço não derruba os demais | Consumidores projetados para degradar (limites de tempo, fallback); poucas dependências síncronas encadeadas |
| Heterogeneidade tecnológica | Cada serviço escolhe linguagem e armazenamento | Custo de suportar N tecnologias aceito; padrões mínimos comuns definidos |
| Fronteiras fortes entre módulos | A rede impede atalhos que um monolito permitiria | Útil sobretudo com muitos times; monolito modular disciplinado consegue parte disso |
| Fronteira de segurança e conformidade | Dados e permissões segregados por serviço | Controle de acesso por serviço implementado |

### O que o estilo cobra

| Custo | Origem |
|---|---|
| Complexidade operacional | Muitas unidades implantáveis: provisionamento, configuração, monitoramento, rollback, certificados e segredos por serviço |
| Latência e falha parcial | Chamada remota é mais lenta que chamada local e pode falhar a qualquer momento; latência se acumula em cadeias |
| Consistência | Sem transação única entre serviços; consistência eventual e compensação passam a ser requisito de negócio |
| Depuração e testes | Um fluxo atravessa vários processos; comportamento emergente só aparece integrado; refatorar entre serviços exige mudança coordenada de contratos |
| Custo de infraestrutura e de pessoas | Mais instâncias, mais pipelines, mais plataformas, maior exigência de habilidade (sistemas distribuídos) |
| Governança | Autonomia sem padrão mínimo gera proliferação de tecnologias e práticas |

A síntese usada pela literatura é o **prêmio do microsserviço**: um custo fixo de complexidade pago por toda a vida do sistema. Ele só se paga quando a complexidade do domínio e da organização é alta o bastante para que o ganho de autonomia supere a perda de produtividade. Abaixo desse ponto, o estilo reduz a produtividade.

### Tensão de fundo: o que separar e o que manter junto
Cada decisão de dividir ou manter junto equilibra forças opostas. A favor de separar: componentes simples, autonomia de time, pipeline rápido, tecnologias distintas, características distintas (escala, disponibilidade, segurança). A favor de manter junto: interações locais simples, eficiência, transação ACID em vez de consistência eventual, menos acoplamento de execução (disponibilidade e latência) e menos acoplamento de projeto (mudanças em lockstep). Duas formas de acoplamento importam:

- **Acoplamento de execução:** a operação depende de outro serviço estar no ar; reduz disponibilidade e aumenta latência.
- **Acoplamento de projeto:** dois serviços mudam pelo mesmo motivo; exige mudanças em lockstep e coordenação entre times, destruindo a autonomia.

### Topologia típica
```
   clientes (web, móvel, parceiros)
        |
   [borda: ponto de entrada único, autenticação, roteamento, limites de taxa]
        |
   [back-end por tipo de cliente]   (um por experiência; agrega, adapta, degrada)
        |
   +----+-----------+-----------+
   |                |           |
 [serviço A]    [serviço B]  [serviço C]     <- um contexto delimitado cada
   |  ^             |  ^        |
 [dados A]      [dados B]   [dados C]        <- privados, um por serviço
      \________ canal de mensagens (eventos) ________/   <- integração assíncrona
   Plataforma comum: provisionamento, implantação, observabilidade,
   configuração externa, descoberta, identidade de serviço
```
Camadas: borda (entrada e preocupações transversais, sem conhecimento de domínio), back-end por cliente (experiência), serviços de domínio (regra de negócio), dados por serviço (estado privado), canal assíncrono (propagação de eventos) e plataforma (capacidades de entrega e operação compartilhadas como serviço interno). Entrada, descoberta e malha: ver [infraestrutura e runtime](../infraestrutura-e-runtime/).

### Padrões estruturais em nível de estilo

- **Back-end por tipo de cliente (BFF).** Uma camada de servidor por experiência de usuário (web, móvel, parceiro externo), entre o cliente e os serviços. Agrega chamadas, executa as independentes em paralelo, adapta o formato e degrada com elegância (omite o bloco indisponível em vez de falhar a resposta inteira; o cliente precisa aceitar resposta parcial). Pertence ao time que constrói a interface. Regra de decisão: "uma experiência, um back-end". Resolve o gargalo de um back-end único de propósito geral disputado por vários clientes. Contém só lógica específica da experiência; regra de negócio recorrente sobe para um serviço de domínio.
- **Composição de interface.** Quando uma tela exibe dados de vários serviços, cada time entrega o fragmento da sua região, e um time de página os monta: no servidor (fragmentos HTML montados por inclusão) ou no cliente (componentes de interface por serviço montados no navegador). Preserva a propriedade do time sobre a fatia vertical inteira, inclusive a interface. Contraponto: a agregação centralizada no BFF concentra o acoplamento em um ponto. Detalhes de clientes: ver [arquitetura de clientes](../arquitetura-de-clientes/).
- **Carro lateral (sidecar).** Processo ou contêiner implantado junto de cada instância do serviço, com o mesmo ciclo de vida, que cuida de preocupações periféricas (proxy de rede, telemetria, configuração, criptografia de transporte, abstração de dependências) de forma independente da linguagem do serviço. Dá interface uniforme a serviços heterogêneos e dispensa uma biblioteca por linguagem. Custos: latência adicional, recursos por instância, mais um componente para operar. Não serve para comunicação muito frequente entre componente e serviço, aplicação pequena ou componente que precise escalar independentemente (nesse caso vira serviço).
- **Chassi e modelo de serviço.** Fundação de código (lógica de build mais mecanismos de preocupações transversais: configuração externa, logs, métricas, verificação de saúde, disjuntor) e um serviço-exemplo que a usa, para criar serviços novos em horas, não dias. Custo: um chassi por linguagem ou framework, o que acopla o estilo à pilha. Ver a regra sobre código compartilhado.
- **Entrada única (gateway) e malha de serviços.** Citados aqui só como papéis (entrada e tráfego leste-oeste); aprofundados em [infraestrutura e runtime](../infraestrutura-e-runtime/).

### Código comum: compartilhar ou duplicar
Compartilhar código entre serviços cria acoplamento: atualizações de biblioteca em lockstep, conflitos de dependências transitivas, amarração a uma linguagem e a um ciclo de liberação. Princípio "não se repita" trata de conhecimento, não de texto: dentro de um serviço vale integralmente; entre serviços, código parecido em contextos distintos deve poder divergir. Três categorias:

- **Modelo de domínio e esquemas compartilhados:** pior caso; derrota a ocultação de informação. Evitar; cada serviço mantém seu modelo e traduz nas bordas.
- **Abstrações de infraestrutura** (acesso a dados, mensageria, serialização, cliente de interface gerado): aceitáveis se pequenas, com mínimas dependências, de adoção opcional, compatíveis para trás e para frente, e extraídas depois que o padrão se provou em vários serviços (de baixo para cima, não desenhadas por decreto).
- **Preocupações transversais de plataforma:** preferir chassi/modelo, carro lateral ou capacidade da plataforma a uma biblioteca obrigatória.

### Governança descentralizada
Times escolhem ferramentas por serviço; o que se padroniza é o mínimo que torna a operação possível: formato de log e de correlação, métricas e verificação de saúde, identidade e autenticação entre serviços, convenções de versionamento de contrato, forma de implantação, configuração externa e propriedade/ownership registrada. Padronizar por práticas testadas e ferramentas de produção compartilhadas ("caminho pavimentado" opcional) funciona melhor que normas escritas. Liberdade total produz proliferação de linguagens e frameworks que ninguém consegue manter. Estrutura de times: ver [sociotecnico](../sociotecnico/).

### Pré-requisitos antes de adotar
Capacidades mínimas, em ordem de impacto:

1. **Provisionamento rápido:** criar ambiente/servidor novo em horas, com automação crescente.
2. **Monitoramento básico:** falhas em produção são detectadas rápido (erros, disponibilidade, e sinais de negócio como queda súbita de pedidos), com rollback rápido possível.
3. **Implantação rápida e repetível:** pipeline que leva um serviço a teste e produção em horas ou menos; manual no início, automatizado em seguida.
4. **Cultura de desenvolvimento e operação integrados:** o time que constrói participa de operar, de responder a incidentes e de analisar a causa raiz.
5. **Domínio razoavelmente entendido:** fronteiras erradas custam muito mais de corrigir entre serviços que dentro de um monolito.
6. **Fundamentos de engenharia:** qualidade de código, design e automação de testes já dominados.
7. **Organização:** times pequenos e multifuncionais com dono por serviço; processos de decisão compatíveis com autonomia.
Ver [entrega contínua](../entrega-continua/) e [observabilidade e operação](../observabilidade-e-operacao/).

### Retornos ao monolito: o que ensinam
Relatos publicados de times que consolidaram serviços convergem em causas, não em condenação do estilo:

- **Granularidade por unidade de variação errada.** Um serviço por destino/integração, com lógica quase idêntica e biblioteca comum, gerou dezenas de repositórios, versões divergentes, testes lentos e frágeis e escala difícil de afinar; consolidar em um único serviço e repositório, com testes determinísticos, devolveu produtividade. Em contrapartida perdeu-se isolamento de falha (uma falha derruba todos) e eficácia de caches locais, e o monolito só se sustenta com suíte de testes automatizados forte.
- **Fronteira de rede no meio de um fluxo de dados intenso e acoplado.** Uma análise em tempo real dividida em etapas, orquestradas remotamente e trocando dados pesados por armazenamento intermediário, esbarrou em custo por transição de estado e em transferência de dados; mover as etapas para um único processo reduziu custos em ordem de grandeza, mantendo escala horizontal por replicação do processo. Foi tratado como adequação a uma carga específica, não como refutação do estilo. Há dúvida legítima se o resultado é "um monolito" ou "um serviço grande".
- **Padrão comum:** o custo da distribuição superou o benefício de autonomia porque os componentes mudavam juntos, compartilhavam dados e tinham o mesmo dono. Lição: a unidade de divisão deve ser a unidade de mudança e de dono, e a divisão deve responder a um problema observado.

> Nota (posição minoritária): uma corrente mais radical sustenta que monolitos são o destino padrão e que microsserviços resolvem raramente os problemas que se alega; o consenso dominante é mais moderado: monolito modular primeiro e divisão quando houver problema concreto. A posição oposta (começar já distribuído para treinar o time e alinhar times a fronteiras) é defendida em cenários de substituição de sistema com fronteiras já estáveis.

## Regras

1. **DEVE** tratar implantação independente como o critério de aceitação de cada serviço: uma mudança interna deve poder ir a produção sem implantar outro serviço. Porque: sem isso o sistema é um monolito distribuído, com todos os custos do estilo e nenhum ganho.
2. **DEVE** adotar microsserviços como resposta a um problema diagnosticado (gargalo de entrega por muitos times, escala ou isolamento seletivos, necessidade de tecnologias distintas), nunca como objetivo ou padrão de partida. Porque: sem problema concreto, o prêmio de complexidade é puro custo.
3. **DEVE** verificar os pré-requisitos (provisionamento, monitoramento, implantação rápida, cultura integrada, fundamentos de testes) antes de dividir. Porque: a falta de qualquer um transforma cada serviço adicional em passivo operacional.
4. **DEVE** modelar serviços em torno de capacidades de negócio/contextos delimitados e fazer o time dono fatiar verticalmente (interface, lógica, dados). Porque: fronteiras técnicas geram mudanças que atravessam todos os serviços.
5. **DEVE** manter o estado de cada serviço privado e acessível só pela interface do serviço. Porque: banco compartilhado é acoplamento de projeto invisível que impede evoluir o esquema e implantar de forma independente.
6. **DEVE** ocultar detalhes internos na interface: modelar o domínio, não a implementação (nem entidades de banco como contrato). Porque: o que vaza vira contrato e trava a evolução.
7. **DEVE** versionar contratos de forma compatível para trás (tolerância a campos desconhecidos, evolução aditiva) e tratar quebra de contrato como último recurso. Porque: implantação independente exige que produtor e consumidor evoluam em ritmos diferentes.
8. **DEVE** projetar toda chamada entre serviços para falhar: limite de tempo, degradação planejada, e minimização de cadeias síncronas profundas por requisição de usuário. Porque: a disponibilidade de uma cadeia síncrona é o produto das disponibilidades dos elos. Ver [resiliência](../resiliencia-e-tolerancia-a-falhas/).
9. **DEVE** aceitar consistência eventual entre serviços e usar compensação em vez de transação distribuída ampla; discutir com o negócio o que é aceitável. Porque: transação distribuída acopla disponibilidade e consistência de todos os participantes. Ver [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/).
10. **DEVE** garantir observabilidade desde o primeiro serviço: logs com identificador de correlação, métricas e rastreamento entre serviços. Porque: sem isso, depurar um fluxo que cruza processos é impraticável. Ver [observabilidade e operação](../observabilidade-e-operacao/).
11. **DEVE** automatizar construção, teste, implantação e rollback por serviço, com pipeline independente. Porque: sem automação, o custo marginal de cada serviço cresce linearmente.
12. **DEVE** registrar dono por serviço (um time, canal de incidente, contrato, runbook). Porque: serviços órfãos acumulam risco e ninguém responde por incidentes.
13. **DEVE** definir um conjunto mínimo de padrões comuns (log, correlação, métricas, saúde, identidade entre serviços, versionamento, formato de implantação) e deixar o restante livre. Porque: autonomia sem padrão mínimo inviabiliza operação e rodízio de pessoas.
14. **DEVERIA** começar por monolito modular e extrair serviços quando um problema concreto e uma fronteira estável aparecerem ([monolito modular](./07-monolito-modular.md), [decomposição](./13-decomposicao-de-monolito-em-servicos.md)). Porque: refatorar entre serviços é muito mais caro que dentro de um processo e fronteiras iniciais costumam estar erradas.
15. **DEVERIA** manter serviços juntos quando mudam pelo mesmo motivo, e fundir serviços alterados repetidamente em conjunto. Porque: serviços acoplados no projeto são um componente só fingindo ser dois.
16. **DEVERIA** aceitar duplicação de código de baixo valor entre serviços em vez de biblioteca compartilhada de regra de negócio. Porque: a duplicação é local e reversível; o acoplamento por biblioteca é global e exige lockstep.
17. **DEVERIA** limitar bibliotecas compartilhadas a preocupações de infraestrutura pequenas, com mínimas dependências, adoção opcional e compatibilidade nos dois sentidos, extraídas de padrões já provados. Porque: reduz dependência transitiva e preserva ciclos de liberação independentes.
18. **DEVERIA** usar um back-end por tipo de cliente, mantido pelo time da experiência, quando clientes diferentes exigem agregação, formato ou ritmo de evolução distintos. Porque: back-end único de propósito geral vira gargalo de coordenação.
19. **DEVERIA** manter a borda sem conhecimento de domínio (autenticação, roteamento, limites de taxa). Porque: regra de negócio na borda a transforma em dependência de todos os serviços.
20. **DEVERIA** oferecer chassi/modelo de serviço ou capacidades de plataforma (carro lateral) para preocupações transversais. Porque: reduz o custo de criar serviço e uniformiza o mínimo sem impor biblioteca obrigatória.
21. **DEVERIA** medir o resultado (frequência de implantação, tempo de entrega, tempo de recuperação, falhas de mudança, retrabalho, custo) e comparar com a linha de base anterior. Porque: o estilo se justifica por ganho mensurável, não por número de serviços.
22. **EVITAR** compartilhar modelo de domínio, esquemas ou banco entre serviços. Porque: derrota ocultação de informação e implantação independente.
23. **EVITAR** serviços por camada técnica ou por entidade de dados (um serviço por tabela). Porque: geram chamadas em cascata e mudanças em múltiplos serviços para cada funcionalidade.
24. **EVITAR** exposição direta dos serviços internos a consumidores externos. Porque: acopla clientes à topologia interna e amplia a superfície de ataque.
25. **EVITAR** transplantar processo e organização de monolito (fila de tickets entre times, aprovação central de liberação). Porque: a autonomia técnica é anulada pela organização.
26. **EVITAR** automatizar o custo de uma divisão errada com mais infraestrutura (mais plataforma, mais ferramentas). Porque: infraestrutura não corrige decomposição ruim nem falta de disciplina de engenharia.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Sistema simples ou time único e pequeno, domínio ainda em descoberta | Monolito modular com fronteiras explícitas | Avalie dividir apenas o que tem problema concreto |
| Vários times se bloqueiam mutuamente em build, teste ou liberação do mesmo artefato | Dividir por capacidade de negócio, um time por serviço, com pipeline próprio | Primeiro tente modularizar e acelerar o pipeline do monolito |
| Partes com perfis de carga muito distintos (um módulo exige 10x a escala do resto) | Extrair só esse módulo como serviço, mantendo o resto junto | Escale o monolito horizontalmente; é válido e mais simples |
| Parte exige isolamento de falha, de segurança ou de dados regulados | Extrair o módulo com dados privados e controle de acesso próprio | Isolamento em processo/módulo com fronteira rígida |
| Parte precisa de tecnologia específica (linguagem, armazenamento) | Serviço próprio, com limite no número de tecnologias suportadas | Manter a pilha comum |
| Pré-requisitos ausentes (provisionamento, monitoramento, implantação, cultura) | Construí-los antes, ou ficar no monolito | Prossiga com extração incremental |
| Domínio mal entendido ou fronteiras instáveis | Adiar a divisão; começar maior e dividir depois | Dividir pelas fronteiras que já se estabilizaram |
| Dois serviços sempre mudam juntos ou compartilham o mesmo dado | Fundir em um serviço | Manter separados com contrato estável |
| Fluxo intenso de dados entre etapas, com baixo grau de variação independente | Manter as etapas no mesmo processo | Separar quando houver necessidade de escala ou implantação independentes |
| Vários clientes com necessidades diferentes de agregação e formato | Um back-end por tipo de cliente, do time da interface | Chamada direta aos serviços se o cliente for único e simples |
| Região da tela pertence a times de serviços distintos | Composição de interface (servidor ou cliente) | Agregar no back-end do cliente |
| Preocupação transversal em muitas linguagens | Carro lateral ou capacidade de plataforma | Biblioteca pequena, opcional, se a pilha for homogênea |
| Código comum de regra de negócio entre serviços | Duplicar ou reavaliar a fronteira | Se é só infraestrutura: biblioteca pequena e opcional |
| Operação atravessa vários serviços e exige consistência forte | Reavaliar a fronteira (manter no mesmo serviço) | Compensação com consistência eventual aceita pelo negócio |

> Nota (posição minoritária): parte da literatura defende começar já distribuído quando o sistema é uma substituição de outro com fronteiras estáveis ou quando os times precisam se alinhar a serviços desde o início; a posição dominante exige evidência de fronteiras estáveis antes de dividir. Outra divergência: alguns tratam o tamanho em linhas ou "o que um time cabe reescrever" como critério; a posição dominante usa autonomia de entrega, coesão por domínio e dono único, e não tamanho.

## Checklist
**Ao planejar**

- [ ] O problema que justifica o estilo está escrito e mensurável (gargalo de entrega, escala, isolamento, tecnologia, conformidade)?
- [ ] Alternativa mais simples (monolito modular, escala horizontal do monolito) foi considerada e descartada com motivo?
- [ ] Pré-requisitos presentes: provisionamento, monitoramento básico, implantação rápida, cultura integrada, fundamentos de testes?
- [ ] Domínio entendido o bastante para fronteiras estáveis? Fronteiras instáveis ficaram juntas?
- [ ] Cada serviço: capacidade de negócio, dono, estado privado, contrato, pipeline próprio?
- [ ] Topologia definida: borda, back-end por cliente (se houver), serviços, dados privados, canal assíncrono, plataforma?
- [ ] Interações críticas definidas como síncronas ou assíncronas e cadeias síncronas limitadas?
- [ ] Consistência eventual e compensação acordadas com o negócio para fluxos que cruzam serviços?
- [ ] Padrões mínimos comuns definidos (log, correlação, métricas, saúde, identidade, versionamento, implantação)?
- [ ] Política de código compartilhado definida (o que pode ser biblioteca, o que se duplica)?
- [ ] Estrutura de times alinhada aos serviços (um time, vários serviços; nunca um serviço com vários times)?
- [ ] Linha de base de métricas de entrega registrada para comparar depois?

**Ao revisar**

- [ ] Teste de implantação independente: dá para liberar um serviço sem liberar outro? Quando foi a última vez que alguém fez isso?
- [ ] Algum serviço lê ou escreve no armazenamento de outro?
- [ ] Algum par de serviços muda quase sempre junto (histórico de commits e PRs)?
- [ ] Algum fluxo de usuário depende de cadeia síncrona com mais de 2 saltos sem justificativa ([10](./10-granularidade-de-servicos-e-monolito-distribuido.md))?
- [ ] Interface expõe entidades internas ou campos sem consumidor conhecido?
- [ ] Biblioteca compartilhada com regra de negócio ou versão forçada em todos os serviços?
- [ ] Há serviços sem dono, sem runbook, sem alertas ou sem pipeline próprio?
- [ ] O número de tecnologias e versões em produção é compatível com a capacidade de suporte?
- [ ] Rastreamento ponta a ponta de uma requisição funciona e dá para reproduzir uma falha entre serviços?
- [ ] Custo de infraestrutura e de operação por serviço é conhecido e aceito?
- [ ] A adoção gerou melhora nas métricas de entrega, ou só aumento de complexidade?
- [ ] A borda e o back-end por cliente estão livres de regra de negócio?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Monolito distribuído: serviços que precisam ser implantados em conjunto, mudanças em lockstep | Redesenhar fronteiras ou fundir; ver [granularidade e monolito distribuído](./10-granularidade-de-servicos-e-monolito-distribuido.md) |
| Microsserviços como objetivo ("tantos serviços", sucesso medido em contagem de serviços) | Voltar a objetivos de entrega e de negócio; medir autonomia e métricas de entrega |
| Solução mágica: adoção esperando resolver desempenho ou produtividade sem diagnóstico | Diagnosticar causa (banco, algoritmo, processo, organização) antes de decidir |
| Adoção dispersa: times adotam por conta própria, sem plataforma nem padrão mínimo | Plataforma comum e padrões mínimos; adoção coordenada |
| Voar antes de andar: arquitetura avançada sem qualidade de código, projeto e testes automatizados dominados | Fortalecer fundamentos no monolito antes de dividir |
| Foco em tecnologia: investimento em infraestrutura e ferramentas, negligência com decomposição | Priorizar decomposição por domínio e organização |
| Granularidade excessiva ("quanto mais, melhor"): serviço por função, por tabela, por entidade | Agrupar por capacidade de negócio e unidade de mudança; fundir |
| Lei do sinal vermelho: processo, fila de tickets e organização de monolito mantidos | Times autônomos com dono por serviço e liberação própria |
| Banco compartilhado entre serviços | Dados privados por serviço; ver [dados em arquiteturas de serviços](./11-dados-em-arquiteturas-de-servicos.md) |
| Biblioteca compartilhada com modelo de domínio ou obrigatória | Duplicar ou extrair só infraestrutura pequena e opcional |
| Chamadas em cadeia síncrona profunda; cada requisição de usuário toca muitos serviços | Reduzir saltos, agregar no serviço certo, tornar parte da operação assíncrona |
| Exposição direta dos serviços a consumidores externos | Entrada única na borda e back-end por cliente |
| Entidades de banco publicadas como eventos ou contratos | Contratos modelados no domínio, com intenção de negócio explícita |
| Evitar duplicação de dados a todo custo (toda leitura vira chamada remota) | Cópias locais controladas (visões materializadas) para ganhar autonomia |
| Borda ou back-end por cliente com regra de negócio | Mover a regra para o serviço de domínio dono |
| Serviços órfãos, sem dono ou sem observabilidade | Registro de propriedade, alertas e pipeline obrigatórios para entrar em produção |
| Proliferação de linguagens e frameworks sem capacidade de suporte | Lista curta de tecnologias suportadas e caminho pavimentado |
| Back-end único de propósito geral para todos os clientes | Back-end por tipo de cliente, do time da experiência |
| Divisão por camada técnica (serviço de dados, de regras, de tela) | Refatorar para fatias verticais por capacidade |
| Retorno ao monolito feito sem testes automatizados fortes | Primeiro estabelecer suíte confiável e determinística; só então consolidar |

## Exemplo agnóstico
Manifesto mínimo de um serviço (pseudocódigo neutro). É a ficha que o review checa antes de aceitar um serviço novo.

```
servico "pedidos":
  capacidade_de_negocio: "receber e acompanhar pedidos"
  contexto_delimitado: "vendas"
  dono: time "vendas-checkout"            # um time por serviço
  estado:
    armazenamento: privado                # ninguém mais acessa
    expõe_dados_somente_por: [interface "pedidos.v1", eventos "pedido.criado"]
  contrato:
    interface: "pedidos.v1"               # modela o domínio, não tabelas
    compatibilidade: aditiva              # campo novo opcional; nunca remover sem versão nova
    eventos_publicados: ["pedido.criado", "pedido.cancelado"]
  dependencias_sincronas:                 # ponto de partida: até 2 saltos síncronos por requisição de usuário (ver 10)
    - servico: "estoque"   limite_tempo: 300ms   se_falhar: "aceitar pedido, reservar depois"
  implantacao:
    pipeline: próprio
    liberavel_sozinho: sim                # teste de aceitação: liberar sem tocar em outro serviço
    rollback: automatizado
  operação:
    logs: com_id_de_correlacao
    metricas: [latencia, taxa_de_erro, saturação]
    saude: endpoint "verificar_saude"
    runbook: link
```

Agregação em um back-end por tipo de cliente, com degradação:

```
função tela_inicial_movel(usuario):
  em_paralelo:
    perfil    = chamar(servico "perfil",    limite_tempo 200ms)
    pedidos   = chamar(servico "pedidos",   limite_tempo 300ms)
    sugestoes = chamar(servico "catalogo",  limite_tempo 200ms)    # opcional
  resposta = {}
  se perfil falhou:    retornar erro                       # essencial
  resposta.perfil = perfil
  resposta.pedidos = pedidos.resumo_curto() ou ausente    # cliente aceita ausência
  resposta.sugestoes = sugestoes ou lista_vazia
  retornar resposta        # sem regra de negócio aqui; só adaptação ao cliente
```

Teste de implantação independente (executado no pipeline antes de aceitar a divisão):

```
dado serviço S com versão N+1 e todos os demais serviços na versão atual
quando S é implantado sozinho
então testes de contrato dos consumidores passam e nenhum outro serviço precisa ser alterado
senão: S e o consumidor que quebrou compartilham fronteira errada → reavaliar ou fundir
```

## Referências
**Livros**

- Sam Newman, *Building Microservices*, 2ª ed., cap. 1 (O que são microsserviços; implantação independente, modelagem por domínio, estado próprio, tamanho, flexibilidade), cap. 2 (ocultação de informação, acoplamento e coesão), cap. 14 (interfaces de usuário, back-end por cliente) e cap. 15 (estruturas organizacionais) — https://samnewman.io/books/building_microservices_2nd_edition/ (página oficial do autor aberta: sumário e descrição; texto dos capítulos não aberto: citado por conhecimento consolidado, confirmado por Fowler e Richardson abaixo) — embasa: definição por propriedades, ocultação de informação como base da implantação independente, escopo do estilo.
- Sam Newman, *Monolith to Microservices*, cap. 2 (Planejando uma migração: por que escolher e quando pode ser má ideia), cap. 5 (dores de crescimento) — https://samnewman.io/books/monolith-to-microservices/ (página oficial aberta: sumário e escopo; texto não aberto: citado por conhecimento consolidado, confirmado por artigos abertos) — embasa: critérios de adoção, trade-offs, pré-requisitos organizacionais, dores com mais serviços.
- Chris Richardson, *Microservices Patterns*, cap. 1 (Escapando do inferno monolítico) — https://microservices.io/book (página do autor aberta; sumário e texto não abertos: citado por conhecimento consolidado, confirmado pelas páginas de padrões do mesmo autor abaixo) — embasa: estilo como resposta a problema, abordagem balanceada de benefícios e custos.
- Sam Newman, *Building Microservices*, listagem de busca em livros (trecho oficial: "independent deployability is the idea that we can make a change to a microservice, deploy it...") — https://www.google.com/books/feeds/volumes?q="independent+deployability"+microservices+newman (feed de metadados e trecho aberto) — embasa: definição de implantação independente.

**Artigos/papers**

- James Lewis, Martin Fowler, "Microservices: a definition of this new architectural term" — https://martinfowler.com/articles/microservices.html — embasa: nove características, endpoints inteligentes e canais simples, governança descentralizada, dados descentralizados, projeto para falha, projeto evolutivo, ressalvas sobre refatoração e deslocamento de complexidade.
- Martin Fowler, "Microservice Trade-Offs" — https://martinfowler.com/articles/microservice-trade-offs.html — embasa: fronteiras fortes, implantação independente, diversidade tecnológica; custos de distribuição, consistência eventual e operação; quando usar e quando não usar.
- Nicola Dragoni et al., "Microservices: Yesterday, Today, and Tomorrow" (arXiv:1606.04036) — https://arxiv.org/abs/1606.04036 (apenas o resumo aberto) — embasa: situação do estilo como evolução da computação orientada a serviços.
- Chris Richardson, "Microservices adoption anti-patterns" (série) — https://microservices.io/microservices/antipatterns/-/the/series/2019/06/18/microservices-adoption-antipatterns.html — embasa: antipadrões de adoção (solução mágica, microsserviços como objetivo, adoção dispersa, voar antes de andar, foco em tecnologia, quanto mais melhor, lei do sinal vermelho).

**Blogs**

- Martin Fowler, "Microservice Prerequisites" — https://martinfowler.com/bliki/MicroservicePrerequisites.html — embasa: provisionamento rápido, monitoramento básico, implantação rápida, cultura de desenvolvimento e operação.
- Martin Fowler, "Microservice Premium" — https://martinfowler.com/bliki/MicroservicePremium.html — embasa: custo fixo de complexidade, quando se paga, "não use se o sistema é simples".
- Martin Fowler, "Monolith First" — https://martinfowler.com/bliki/MonolithFirst.html — embasa: argumentos para começar por monolito, contra-argumento e posição minoritária.
- Sam Newman, "Pattern: Backends For Frontends" — https://samnewman.io/patterns/architectural/bff/ — embasa: back-end por experiência, propriedade pelo time da interface, variantes, duplicação, risco de inchaço.
- Segment Engineering (hoje hospedado no blog da Twilio), "Goodbye Microservices: From 100s of problem children to 1 superstar" — https://www.twilio.com/en-us/blog/developers/best-practices/goodbye-microservices/ — embasa: causas do retorno ao monolito (biblioteca compartilhada, versões divergentes, testes frágeis, escala), perdas aceitas, necessidade de suíte de testes.
- Kelsey Hightower, "Monoliths are the future" (trecho de entrevista, Changelog) — https://changelog.com/news/e9MA — embasa: posição minoritária (monolito como padrão), monolito distribuído, disciplina não nasce da divisão.
- InfoQ, "Prime Video Switches from Serverless to EC2 and ECS to Save Costs" — https://infoq.com/news/2023/05/prime-ec2-ecs-saves-costs — embasa: caso de consolidação de etapas em um processo, resultados reportados, ressalva sobre o rótulo "monolito". O texto original do autor não foi aberto (redirecionado).
- INNOQ, "The Perils of Shared Code" — https://www.innoq.com/en/blog/2016/11/the-perils-of-shared-code — embasa: riscos de código compartilhado (lockstep, dependências, travamento tecnológico) e recomendações (duplicar, bibliotecas pequenas, adoção opcional, de baixo para cima).
- InfoQ, "Microservices: Sharing Code" — https://www.infoq.com/news/2015/01/microservices-sharing-code — embasa: princípio de não repetir como conhecimento, não texto; não compartilhar bibliotecas, esquemas ou bancos entre fronteiras.

**Sites/guias de referência**

- Chris Richardson, padrão "Microservice Architecture" — https://microservices.io/patterns/microservices.html — embasa: definição, forças de separação e de coesão (energia escura e matéria escura), benefícios e riscos.
- Chris Richardson, padrão "Monolithic Architecture" — https://microservices.io/patterns/monolithic.html — embasa: contraste, benefícios e custos do monolito e mitigações por fatias verticais.
- Chris Richardson, "Loose coupling" (acoplamento de execução e de projeto) — https://microservices.io/post/architecture/2023/03/28/microservice-architecture-essentials-loose-coupling.html — embasa: dois tipos de acoplamento e como reduzi-los.
- Chris Richardson, "The wrong reasons to adopt microservices" — https://microservices.io/post/architecture/2025/02/18/wrong-reasons-to-adopt-microservices.html — embasa: motivos errados de adoção e adoção como resposta a problema.
- Chris Richardson, padrão "Microservice Chassis" — https://microservices.io/patterns/microservice-chassis.html — embasa: chassi e modelo de serviço, custo por linguagem.
- Chris Richardson, padrões de composição de interface (lado do servidor) e (lado do cliente) — https://microservices.io/patterns/ui/server-side-page-fragment-composition.html e https://microservices.io/patterns/ui/client-side-ui-composition.html — embasa: composição de interface por fragmentos de cada time de serviço.
- Chris Richardson, catálogo de padrões — https://microservices.io/patterns/index.html — embasa: mapa de padrões (entrada, UI, dados, observabilidade, implantação).
- Microsoft, Azure Architecture Center, "Microservices architecture style" — https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/microservices — embasa: componentes, benefícios, desafios, boas práticas e antipadrões (compartilhamento de bibliotecas, exposição direta, borda sem domínio).
- Microsoft, Azure Architecture Center, "Sidecar pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/sidecar — embasa: carro lateral, vantagens e quando não usar.
- Microsoft, Azure Architecture Center, "Backends for Frontends pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/backends-for-frontends — embasa: BFF, considerações, quando usar e quando não.
