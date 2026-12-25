---
assunto: infraestrutura-e-runtime
topico: aplicacao-de-doze-fatores
resumo: "Os doze fatores como contrato entre aplicação e plataforma: o que cada um exige, o que envelheceu, o que foi acrescentado, como auditar e onde não aplicar ao pé da letra."
quando_ler: "ao projetar uma aplicação para rodar em plataforma automatizada, ao auditar uma aplicação existente antes de migrá-la, ou ao decidir se uma carga com estado deve seguir a metodologia"
relacionados: [infraestrutura-e-runtime/01-fundamentos-de-infraestrutura-e-runtime, infraestrutura-e-runtime/03-modelos-de-computacao-e-criterios-de-escolha, infraestrutura-e-runtime/05-imagens-de-conteiner, infraestrutura-e-runtime/09-inicializacao-do-processo-e-sinais, infraestrutura-e-runtime/11-desligamento-gracioso, infraestrutura-e-runtime/12-armazenamento-no-runtime, infraestrutura-e-runtime/13-configuracao-em-runtime, infraestrutura-e-runtime/14-ambientes-e-paridade, infraestrutura-e-runtime/16-infraestrutura-imutavel]
---
# Aplicação de doze fatores e o contrato entre aplicação e plataforma

## Conceitos

**O que é.** Os doze fatores são uma lista de doze exigências sobre a aplicação, formuladas para software entregue como serviço. Funcionam como um contrato em dois sentidos: a aplicação promete comportar-se de certa maneira (declarar o que precisa, não guardar estado local, ler a configuração do ambiente, escrever eventos em um fluxo, aceitar ser parada a qualquer momento) e a plataforma promete fornecer o resto (provisionar recursos, injetar configuração, rotear tráfego, coletar saídas, reiniciar processos, escalar). Quem cumpre o contrato ganha portabilidade entre ambientes, implantação automatizada e escala horizontal sem reescrita.

**Objetivos declarados da metodologia.** Formatos declarativos para automatizar a configuração; contrato limpo com o sistema operacional (portabilidade); adequação a plataformas de nuvem sem administração de servidores; redução da distância entre desenvolvimento e produção (entrega contínua); escala sem mudança de ferramentas, arquitetura ou práticas. Vale para qualquer linguagem e qualquer serviço de apoio.

**Modelo mental.** A aplicação é um conjunto de processos de vida curta, idênticos entre si, sem memória própria, que se ligam a recursos externos por endereços injetados no ambiente. Tudo que for durável (dados, sessões, arquivos, filas) vive fora do processo. Tudo que varia entre ambientes (endereços, credenciais) vive fora do código. Tudo que é imutável (código e dependências empacotados) é produzido uma vez e promovido entre ambientes.

### Os doze fatores: exigência e problema evitado

| # | Fator | O que exige da aplicação | Problema operacional que evita |
|---|---|---|---|
| 1 | Base de código | Uma base versionada por aplicação, muitas implantações dela. Código compartilhado entre aplicações vira biblioteca com versão própria. | Implantações divergentes sem rastreio; dependência cruzada por cópia de código; "qual versão está em produção?" sem resposta. |
| 2 | Dependências | Declarar todas explicitamente em manifesto e isolá-las do sistema hospedeiro. Nunca presumir ferramenta instalada no hospedeiro: se precisa, empacota. | "Funciona na minha máquina"; falha por versão de biblioteca ou utilitário do sistema; onboarding lento. |
| 3 | Configuração | Tudo que varia entre implantações (endereços, credenciais, nomes de host) sai do código e entra no ambiente, valor a valor. Teste: o código poderia ser aberto agora sem vazar credencial? | Segredo no repositório; recompilar para trocar um endereço; explosão de arquivos por "ambiente nomeado". |
| 4 | Serviços de apoio | Todo serviço consumido pela rede (banco, fila, cache, e-mail, outra aplicação) é um recurso anexado, identificado por um endereço na configuração. Local ou de terceiros não muda o código. | Código acoplado a uma instância; troca ou restauração de recurso exige alteração e nova liberação. |
| 5 | Construção, liberação, execução | Três etapas estritas: construir (código vira pacote), liberar (pacote + configuração = liberação com identificador único e imutável), executar (processos a partir de uma liberação). Sem edição de código em execução. | Correção manual em produção que ninguém reproduz; rollback impossível; deriva entre servidores. |
| 6 | Processos | Um ou mais processos sem estado local e sem compartilhamento entre si. Memória e disco servem só como cache de uma transação; o que precisa durar vai a um serviço de apoio. Afinidade de sessão é proibida. | Perda de dados em reinício; impossibilidade de escalar ou realocar; sessão presa a um processo. |
| 7 | Exposição por porta | A aplicação é autocontida: embute o servidor de protocolo como biblioteca e escuta em uma porta. Uma camada de roteamento externa liga o nome público à porta. | Dependência de servidor de aplicações pré-instalado; acoplamento entre implantação e hospedeiro. |
| 8 | Concorrência | Escalar por mais processos, divididos por tipo de carga (atendimento de requisições, tarefas em segundo plano). Não se daemoniza nem grava arquivo de PID: o gerenciador de processos da plataforma cuida de reinício e saídas. | Escala só vertical; processo que se autogerencia e esconde falhas da plataforma. |
| 9 | Descartabilidade | Iniciar em segundos e encerrar de forma controlada ao receber o sinal de término. Tarefas devolvidas à fila ao encerrar; tarefas reentrantes (idempotentes ou transacionais). Tolerar morte súbita. | Implantação lenta; requisições cortadas; tarefas perdidas ou duplicadas; realocação arriscada. |
| 10 | Paridade entre ambientes | Reduzir três distâncias: de tempo (horas, não meses até produção), de pessoal (quem escreve também implanta e observa) e de ferramentas (mesmos tipos e versões de serviço de apoio em todos os ambientes). | Defeito que só aparece em produção; medo de implantar; implantação rara e grande. |
| 11 | Logs | Tratar logs como fluxo de eventos ordenado no tempo. Cada processo escreve sem buffer na saída padrão; coleta, roteamento e arquivamento são da plataforma. | Disco cheio de arquivos de log; perda de logs com o processo; configuração de destino dentro da aplicação. |
| 12 | Processos administrativos | Migrações, consoles e scripts pontuais rodam como processos de vida curta no mesmo ambiente, na mesma liberação, com as mesmas dependências e configuração da aplicação. Código administrativo viaja com o código da aplicação. | Script que roda contra versão errada; ferramenta administrativa dessincronizada do modelo de dados. |

> Nota de leitura: este tópico trata cada fator como contrato. A técnica em profundidade de serviços sem estado fica em escalabilidade e performance (../escalabilidade-e-performance/), a de logs estruturados e telemetria em observabilidade e operação (../observabilidade-e-operacao/), a do pipeline de construção e liberação em entrega contínua (../entrega-continua/). Configuração em execução e paridade têm tópicos próprios: [13-configuracao-em-runtime](./13-configuracao-em-runtime.md) e [14-ambientes-e-paridade](./14-ambientes-e-paridade.md).

### Relação com descartabilidade, escala horizontal e implantação automatizada

- **Escala horizontal** depende dos fatores 6 (sem estado), 7 (cada processo é autocontido e endereçável), 8 (modelo de processos por tipo) e 4 (estado fora). Sem o fator 6, adicionar réplicas não adiciona capacidade: adiciona inconsistência.
- **Descartabilidade** (fator 9) é a propriedade que torna os demais úteis na prática. Plataforma só pode reagendar, reiniciar, escalar para baixo e atualizar de forma rolante processos que toleram ser parados. Fatores 3, 4 e 6 são pré-requisito: não se descarta processo que carrega estado ou configuração que não pode ser reconstruída.
- **Implantação automatizada** depende dos fatores 1, 2 e 5: um commit identifica o código, o manifesto reproduz o pacote, a liberação imutável permite promover e reverter sem julgamento humano. Ver [16-infraestrutura-imutavel](./16-infraestrutura-imutavel.md) e [05-imagens-de-conteiner](./05-imagens-de-conteiner.md).
- Os sinais e o ciclo de parada que sustentam o fator 9 são detalhados em [09-inicializacao-do-processo-e-sinais](./09-inicializacao-do-processo-e-sinais.md) e [11-desligamento-gracioso](./11-desligamento-gracioso.md).

### Leitura crítica: o que continua válido, o que mudou, o que foi acrescentado

**Continuam válidos sem reinterpretação:** 1 (uma base, muitas implantações), 2 (declaração e isolamento; contêineres e computação sem servidor consolidaram o isolamento), 4 (recursos anexados), 5 (separação das etapas, hoje reforçada por entrega declarativa a partir de repositório), 6 (processos sem estado), 8 (escala por processos, hoje quase embutida nas plataformas) e 9 (descartabilidade, que segue difícil na prática: parada controlada ainda não é padrão em todo runtime, e coordenar transações distribuídas continua complexo).

**Precisam de reinterpretação:**

- **3, configuração.** O princípio (configuração fora do código, por implantação) permanece. A prescrição "variáveis de ambiente para tudo" envelheceu: variáveis de ambiente são estado global (atrapalham testes paralelos), podem vazar em registros de falha, despejos de memória e processos filhos, e não oferecem rotação nem controle de acesso. Valores simples podem continuar no ambiente ou em arquivos montados; segredos devem vir de um gerenciador de segredos acessado pela identidade do processo, com rotação. A origem muda; a regra "nada específico de implantação no código" não.
- **7, exposição por porta.** Continua padrão, mas a aplicação hoje costuma ficar atrás de proxies e camadas de entrada; o fator passa a valer no nível do serviço, com contrato de API explícito (ver [21-proxies-e-proxy-reverso](./21-proxies-e-proxy-reverso.md)).
- **10, paridade.** O ganho de ferramentas locais que reproduzem a plataforma reduziu a distância, mas surgem novas divergências (descrição de execução local diferente da de produção). A regra "mesmos tipos e versões de serviço de apoio" segue correta.
- **11, logs.** A regra de operação (escrever no fluxo de saída, sem gerenciar arquivos) permanece. O fator é considerado superficial: a prática atual exige métricas, rastreamentos distribuídos e trilha de auditoria, além de logs. Ver ../observabilidade-e-operacao/.
- **12, processos administrativos.** Princípio válido (mesma liberação, mesmo ambiente). Em linguagens compiladas, reaproveitar o modelo de dados em scripts exige modularização; em plataformas sem acesso remoto a processos, a tarefa vira carga pontual agendada pela plataforma.

**Acrescentados depois (revisão com quinze fatores):** a revisão mais citada reorganiza os doze e adiciona três: **API primeiro** (contrato da interface definido antes da implementação, para permitir trabalho paralelo de equipes), **telemetria** (dados coletados da aplicação em produção, distinta de log de diagnóstico) e **autenticação e autorização** (controle de acesso em cada ponto de entrada, desde o desenho). Ela também reformula a construção como "desenho, construção, liberação e execução", incluindo o desenho no ciclo. Lacunas apontadas por críticos independentes: segurança deveria permear todos os fatores, e testes automatizados são pré-requisito não declarado.

> Nota (posição minoritária): parte dos críticos defende que o conteúdo de configuração é detalhe de implementação e que variáveis de ambiente ou arquivos de configuração são equivalentes desde que o princípio de separação seja seguido. Outra parte considera os doze fatores desnecessários hoje, porque as plataformas os impõem por construção. A posição dominante: o contrato continua útil como lista de verificação de portabilidade, com ajustes em configuração, logs, segurança e testes.

## Regras

1. **DEVE** manter uma única base de código versionada por aplicação, com todas as implantações derivadas dela. Porque: sem isso não há como afirmar que duas implantações rodam o mesmo software.
2. **DEVE** extrair código compartilhado entre aplicações para uma biblioteca versionada e consumi-la como dependência. Porque: copiar código entre bases cria sistemas distribuídos acidentais sem versionamento.
3. **DEVE** declarar todas as dependências em manifesto e isolá-las do hospedeiro, com versões travadas e instalação reprodutível. Porque: declaração sem isolamento deixa dependência implícita passar; isolamento sem declaração não é reproduzível.
4. **DEVE** empacotar toda ferramenta externa que a aplicação invoca, em vez de presumi-la no hospedeiro. Porque: o hospedeiro é substituível e muda sem aviso.
5. **DEVE** retirar do código tudo o que varia por implantação (endereços, credenciais, nomes, limites ajustáveis por ambiente). Porque: o código deve ser o mesmo artefato em todos os ambientes.
6. **DEVE** tratar segredos com mecanismo próprio (gerenciador de segredos, acesso por identidade, rotação) e nunca com arquivo versionado. Porque: configuração no ambiente não resolve confidencialidade nem rotação.
7. **DEVERIA** controlar cada valor de configuração de forma independente por implantação, sem agrupá-los em ambientes nomeados dentro da aplicação. Porque: nomes de ambiente (`dev`, `qa`, `staging`, pessoal) não escalam e escondem condicionais no código.
8. **DEVE** acessar todo serviço de apoio por um único identificador de recurso (endereço mais credenciais) vindo da configuração. Porque: trocar, restaurar ou separar o recurso passa a ser operação de configuração.
9. **DEVE** tratar um serviço de apoio como substituível: perda e reanexação de recurso não pode exigir mudança de código. Porque: é a propriedade que permite recuperação a partir de cópia de segurança e migração entre provedores.
10. **DEVE** separar construção, liberação e execução, gerar cada liberação com identificador único e imutável, e promover o mesmo artefato entre ambientes. Porque: viabiliza rollback e elimina correção manual não rastreada.
11. **DEVE** manter a etapa de execução simples e sem tarefas de construção (compilar, baixar dependências, gerar recursos estáticos). Porque: a execução ocorre sozinha, em reinícios e realocações, sem humano observando.
12. **DEVE** projetar processos sem estado local e sem compartilhamento entre si; todo estado durável vai para serviço de apoio. Porque: o processo será reiniciado, realocado ou duplicado.
13. **EVITAR** afinidade de sessão (a próxima requisição cair no mesmo processo) e sessão em memória do processo. Porque: impede balanceamento livre, escala para baixo e substituição; use armazenamento compartilhado com expiração.
14. **PODE** usar memória e disco local como cache de uma única transação (baixar, processar, gravar o resultado fora), nunca presumindo que o conteúdo existirá na próxima requisição. Porque: outro processo atenderá a seguinte.
15. **DEVE** embutir o servidor de protocolo na aplicação e expor o serviço por porta configurável. Porque: a aplicação fica autocontida e o roteamento passa a ser da plataforma.
16. **DEVE** escalar por réplicas de processos divididos por tipo de carga (atendimento síncrono, tarefas em segundo plano, agendadas), não por processo único maior. Porque: um hospedeiro tem teto; processos independentes escalam e falham isoladamente.
17. **EVITAR** que a aplicação se daemonize, grave arquivo de PID ou gerencie o próprio reinício. Porque: esconde falhas do gerenciador de processos da plataforma.
18. **DEVE** iniciar pronto para servir em poucos segundos e tratar o sinal de término nesta ordem: parar de buscar tarefas, continuar atendendo requisições enquanto a retirada do roteamento se propaga, parar de aceitar, concluir o em andamento e sair (ver [desligamento gracioso](./11-desligamento-gracioso.md)). Porque: sustenta implantação rolante, escala elástica e realocação.
19. **DEVE** devolver tarefa em andamento à fila ao encerrar e escrever tarefas de forma reentrante (idempotentes ou transacionais). Porque: morte súbita ocorre sem sinal e a fila precisa reentregar.
20. **DEVE** projetar para término não controlado (falha de hardware, remoção forçada). Porque: o desligamento gracioso é melhor esforço, não garantia.
21. **DEVERIA** usar os mesmos tipos e versões de serviço de apoio em todos os ambientes, inclusive no desenvolvimento local. Porque: adaptadores escondem diferenças pequenas que só quebram em produção.
22. **DEVERIA** encurtar a distância de tempo (implantar em horas) e de pessoal (quem escreve participa de implantar e observar). Porque: reduz lotes, risco e tempo de diagnóstico.
23. **DEVE** escrever cada evento de log, sem buffer, no fluxo de saída padrão e deixar coleta, roteamento e retenção à plataforma. Porque: a aplicação não deve conhecer destino nem gerenciar arquivos.
24. **DEVE** executar migrações, consoles e scripts pontuais como processos de vida curta na mesma liberação, com as mesmas dependências e configuração. Porque: código administrativo dessincronizado do código da aplicação corrompe dados.
25. **DEVERIA** acrescentar aos doze: contrato de API definido antes da implementação, telemetria de produção e autorização em cada ponto de entrada. Porque: são lacunas reconhecidas da metodologia original.
26. **EVITAR** aplicar o fator de processos sem estado a componentes cuja função é guardar estado (bancos, filas, caches duráveis). Porque: eles são os serviços de apoio, não os consumidores; ver a seção Decisões.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A aplicação lê arquivo de configuração por nome de ambiente dentro do repositório | Mover valores por implantação para o ambiente de execução, um a um | Se são apenas rotas ou parâmetros internos iguais em todo lugar, deixe no código |
| O valor é segredo (credencial, chave) | Gerenciador de segredos com acesso pela identidade do processo e rotação; injetar como arquivo montado ou consulta em tempo de execução | Se a plataforma só oferece variável de ambiente, aceitar com ciência dos vazamentos possíveis e restringir leitura |
| Há configuração complexa e estruturada (listas, regras, árvores) | Arquivo estruturado entregue pela plataforma como volume ou recurso de configuração, com valor por implantação | Variáveis de ambiente planas para valores escalares |
| Estado de sessão no processo | Externalizar para armazenamento compartilhado com expiração, ou token de sessão assinado no cliente | Se a latência for crítica e a perda de sessão tolerável, cache local apenas como otimização, nunca como fonte |
| Componente é banco, fila durável ou outro serviço com estado | Tratar como serviço de apoio; operar com volume persistente, replicação e identidade estável (ver [12-armazenamento-no-runtime](./12-armazenamento-no-runtime.md) e [06-orquestracao-de-conteineres](./06-orquestracao-de-conteineres.md)) | Se for gerenciado externamente, apenas anexar por endereço |
| Carga com estado em memória que não pode ser reconstruída rapidamente (treino longo, sessões de jogo, conexões persistentes) | Checkpoints em armazenamento externo, particionamento do estado por dono e reivindicação de partições por processo | Se não há como reivindicar partições, tratar como carga com estado dedicada, não como processo descartável |
| Tarefa administrativa pontual (migração, correção de dados) | Executar como carga de vida curta da mesma liberação, com registro e idempotência | Se a plataforma não permite, empacotar a tarefa como etapa do pipeline de implantação |
| Plataforma sem acesso interativo a processos | Console administrativo como carga pontual com auditoria, ou ferramenta administrativa autenticada exposta pela própria aplicação | Se acesso interativo existe, restringir por identidade e registrar a sessão |
| Requisições longas, conexões persistentes ou transmissão contínua | Prazo de drenagem maior que a requisição mais longa; clientes com reconexão automática | Encurtar requisições; mover trabalho longo para fila e tarefa em segundo plano |
| Execução sem servidor (função por invocação) | Honrar o espírito: sem estado, configuração externa, logs no fluxo; deixar porta e concorrência à plataforma | Se a latência de partida a frio ou o estado em memória inviabiliza o modelo, voltar a processo de longa duração |
| Serviço de apoio diferente por ambiente por custo ou licença | Mesmo tipo e versão em desenvolvimento via instância local ou contêiner; diferença só em escala | Se for inevitável, testes de contrato contra o serviço real em integração antes de produção |
| Auditar aplicação existente | Pontuar os doze fatores (ver Checklist), priorizar por impacto: 3, 6 e 9 primeiro | Evitar reescrita total se três lacunas críticas resolvem o objetivo |
| Várias aplicações compartilham código por cópia | Extrair biblioteca versionada | Se o acoplamento é intencional, tratar como uma só aplicação com um único ciclo de liberação |

**Onde seguir o fator à risca piora o sistema**

- **Fator 6 em cargas com estado.** Forçar "sem estado" em um banco, motor de busca ou sistema de arquivos distribuído é erro de categoria: esses são serviços de apoio. Reagendar uma réplica descartando seu volume é perda de dados.
- **Fator 3 em configuração complexa.** Serializar estruturas em dezenas de variáveis planas cria nomes frágeis, perde tipos e dificulta validação. Preferir configuração estruturada validada na inicialização.
- **Fator 3 em segredos.** Variáveis de ambiente vazam por listagem de processos, registros de falha e herança por processos filhos.
- **Fator 11 em processamento de eventos pesado.** Se o volume de logs é auditável ou de alta vazão, escrever na saída padrão pode virar gargalo ou perder eventos sob pressão; usar coletor local ou escrita assíncrona com buffer limitado.
- **Fator 12 em ambientes endurecidos.** Em produção sem acesso interativo, exigir console remoto fere o isolamento; a tarefa administrativa deve ser uma carga agendada, versionada e auditada.
- **Fator 10 em dados de produção.** Paridade não significa copiar dados reais para desenvolvimento; use dados sintéticos ou anonimizados.
- **Fator 7 atrás de camada de entrada.** A aplicação que embute o servidor não deve fingir ser a borda: terminação de transporte, limites e roteamento são da plataforma.
- **Fator 9 sem tolerância a duplicidade.** Descartabilidade com tarefas não idempotentes gera efeitos duplicados em cada reentrega; o ganho de elasticidade se transforma em defeito.

> Nota (posição minoritária): alguns autores consideram "uma base de código por aplicação" restritiva para repositórios únicos com várias aplicações (monorepos); a leitura prática aceita um repositório com várias aplicações desde que cada uma tenha versionamento e implantação independentes.

## Checklist

**Ao planejar**

- [ ] A aplicação foi decomposta em processos por tipo de carga (síncrono, assíncrono, agendado, administrativo)?
- [ ] Todo dado durável (sessão, arquivo enviado, resultado) tem destino definido em serviço de apoio, não no disco do processo?
- [ ] Todo serviço consumido pela rede é tratado como recurso anexado com um endereço em configuração?
- [ ] Segredos têm mecanismo próprio (acesso, rotação, auditoria) e não dependem do repositório?
- [ ] O contrato de API (porta, protocolo, rotas de saúde, formato de erro) foi definido antes de implementar?
- [ ] O tempo de inicialização alvo e o prazo de drenagem estão definidos?
- [ ] Tarefas assíncronas são idempotentes ou transacionais?
- [ ] Componentes com estado foram identificados e tratados como serviços de apoio, não como processos da aplicação?
- [ ] Telemetria e autorização por ponto de entrada fazem parte do desenho, não do acabamento?

**Ao revisar (auditoria contra os doze fatores)**

- [ ] 1: existe uma base por aplicação, e todo ambiente roda commits dela?
- [ ] 1: código compartilhado está em biblioteca versionada?
- [ ] 2: o manifesto trava versões e um ambiente limpo constrói com um comando?
- [ ] 2: nenhuma ferramenta do hospedeiro é presumida?
- [ ] 3: abrir o código agora vazaria credencial? Há condicionais por nome de ambiente?
- [ ] 4: trocar o endereço do banco ou da fila exige apenas mudar configuração?
- [ ] 5: a mesma construção é promovida a todos os ambientes? Cada liberação tem identificador imutável e há rollback ensaiado?
- [ ] 6: reiniciar qualquer processo a qualquer momento não perde dado? Existe afinidade de sessão?
- [ ] 7: a aplicação embute o servidor e escuta em porta configurável?
- [ ] 8: adicionar réplicas aumenta a capacidade? Há processo que se daemoniza?
- [ ] 9: o tempo de inicialização cabe em segundos? O sinal de término drena e devolve tarefas à fila? Matar o processo sem aviso é seguro?
- [ ] 10: os serviços de apoio têm os mesmos tipos e versões em todos os ambientes? O tempo do commit à produção é horas?
- [ ] 11: a aplicação escreve só na saída padrão, sem arquivo próprio nem destino configurado?
- [ ] 12: migrações e scripts rodam na mesma liberação e ambiente da aplicação?
- [ ] Priorização das lacunas: resolver primeiro 3 (config e segredos), 6 (estado) e 9 (descartabilidade), pois habilitam escala e implantação automatizada; depois 5, 10 e 11.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Arquivo de configuração por ambiente versionado, com senhas | Configuração por implantação no ambiente; segredos em gerenciador; rotacionar os expostos |
| Condicional no código do tipo "se ambiente == produção" | Parametrizar o comportamento por valor de configuração individual |
| Sessão ou carrinho em memória do processo com balanceador de afinidade | Armazenamento compartilhado com expiração ou token assinado |
| Arquivos enviados gravados no disco local do processo | Armazenamento de objetos ou volume compartilhado como serviço de apoio |
| Compilação de recursos estáticos ou instalação de dependências na inicialização | Mover para a etapa de construção; execução só inicia processos |
| Edição de arquivo em servidor de produção para corrigir defeito | Corrigir no código, construir, liberar nova versão; bloquear escrita no hospedeiro |
| Servidor de aplicações pré-instalado onde a aplicação "faz deploy" | Embutir o servidor de protocolo e escutar em porta |
| Processo que se daemoniza, grava arquivo de PID ou reinicia sozinho em laço | Deixar o gerenciador de processos da plataforma supervisionar |
| Tarefa em segundo plano perdida ou duplicada a cada implantação | Devolver à fila no término; tornar a tarefa idempotente; fila com redelivery |
| Início de minutos por aquecimento ou migração na inicialização | Carregar de forma preguiçosa; mover migração para tarefa administrativa pontual |
| Banco local em desenvolvimento e outro tipo em produção | Mesmo tipo e versão do serviço em todos os ambientes |
| Logs gravados em arquivos rotacionados pela aplicação | Saída padrão sem buffer; coleta pela plataforma |
| Script administrativo em repositório à parte, rodado da máquina de alguém | Versionar com a aplicação e rodar como processo pontual na mesma liberação |
| Pontuação "12/12" usada como meta | Usar a lista como diagnóstico de lacunas, medir por resultado (tempo de implantação, taxa de falha, tempo de recuperação) |
| Tratar banco ou fila durável como processo sem estado e reagendar sem volume | Tratar como serviço de apoio com armazenamento persistente e identidade estável |

## Exemplo agnóstico

Descrição de uma aplicação em conformidade, em pseudocódigo neutro. O contrato é o que a aplicação declara que precisa; a plataforma preenche.

```text
# Contrato declarado pela aplicação (manifesto)
aplicacao: faturamento
base_de_codigo: repo://faturamento           # fator 1
dependencias: manifesto.lock                 # fator 2, instalação reprodutível
config_exigida:                              # fator 3 e 4
  - BANCO_URL            (recurso anexado)
  - FILA_URL             (recurso anexado)
  - SEGREDO_EMISSOR      (origem: gerenciador de segredos)
  - PORTA                (padrão: 8080)
processos:                                   # fatores 6, 7, 8
  web:      comando: "faturamento servir"   escala: N   porta: $PORTA
  worker:   comando: "faturamento consumir" escala: M
  agendado: comando: "faturamento fechar-mes" cron: "0 2 1 * *"
administrativo:                              # fator 12
  migrar:   comando: "faturamento migrar"   mesma_liberacao: verdadeiro
saude: { pronto: GET /pronto, vivo: GET /vivo }
logs: saida_padrao                           # fator 11

# Ciclo de entrega (fatores 5 e 10)
construir(commit)  -> pacote        # uma vez, sem configuração
liberar(pacote, config_do_ambiente) -> liberacao#431   # imutável
executar(liberacao#431) -> processos
reverter() -> executar(liberacao#430)

# Comportamento do processo (fatores 6 e 9)
ao_iniciar():
  ler_config_do_ambiente(); validar_ou_falhar()   # falha rápido se faltar valor
  abrir_conexoes(BANCO_URL, FILA_URL)
  escutar(PORTA); sinalizar_pronto()

ao_receber_sinal_de_termino():          # soma dos prazos < prazo de carência da plataforma
  parar_de_buscar_tarefas()             # worker: na hora
  marcar_nao_pronto(); aguardar_propagacao(PROPAGACAO)   # web: segue atendendo
  parar_de_aceitar(); aguardar_em_andamento(prazo = DRENAGEM)
  devolver_a_fila(tarefas_nao_concluidas); sair(0)       # as concluídas já foram confirmadas

processar_tarefa(t):            # reentrante
  em transacao {
    se inserir_unico(processadas, t.id):   # a restrição de unicidade decide a corrida
      aplicar(t)                        # no mesmo banco; se falhar, a marca é desfeita junto
  }
  confirmar_a_fila(t)                   # depois do commit, inclusive na repetição (senão ela volta sempre)

# Regra de auditoria: pontuar cada fator como ok / parcial / ausente
# e priorizar por impacto: 3, 6, 9 -> 5 -> 10 -> 11 -> demais
```

Duas entregas simultâneas da mesma tarefa: a segunda inserção espera a primeira transação e depois sai sem repetir o efeito (ou o aplica, se a primeira foi desfeita). Ver [consumidores idempotentes](../mensageria-e-processamento-assincrono/06-consumidores-idempotentes-e-deduplicacao.md) e [concorrência e estado](../concorrencia-e-estado/).

## Referências

**Livros**

- Kevin Hoffman, *Beyond the Twelve-Factor App* (O'Reilly, 2016), visão geral dos 15 fatores — página da editora não aberta (acesso negado); conteúdo confirmado indiretamente pelo artigo abaixo — https://developer.ibm.com/articles/15-factor-applications/ — embasa: lista dos quinze fatores e os três acrescentados (API primeiro, telemetria, autenticação e autorização). (não aberto: citado por conhecimento consolidado) capítulos sobre desenho, construção, liberação e execução, e sobre descartabilidade.
- Cornelia Davis, *Cloud Native Patterns* (Manning, 2019), capítulos sobre aplicações sem estado e configuração em ambiente — (não aberto: citado por conhecimento consolidado) — embasa: relação dos fatores com descartabilidade e escala horizontal; regra confirmada pelas fontes abertas abaixo.
- Michael T. Nygard, *Release It!* (2ª edição, Pragmatic Bookshelf, 2018), capítulos de estabilidade e implantação — (não aberto: citado por conhecimento consolidado) — embasa: tolerância a término não controlado e desenho para falha; regra confirmada pelo fator de descartabilidade aberto abaixo.

**Artigos/papers**

- IBM Developer, "15 factor applications" — https://developer.ibm.com/articles/15-factor-applications/ — embasa: lista dos quinze fatores, os três acrescentados e a reorganização dos originais.

**Blogs**

- Anders Qvist (Xenit), "Twelve-Factor App Anno 2022", publicado no blog da CNCF — https://www.cncf.io/blog/2022/04/28/twelve-factor-app-anno-2022/ — embasa: leitura crítica fator a fator (configuração e segredos, logs, paridade, lacunas de segurança e testes).

**Sites/guias de referência**

- Adam Wiggins, *The Twelve-Factor App* — https://12factor.net/ — embasa: introdução, objetivos e lista dos doze fatores.
- https://12factor.net/disposability — embasa: início rápido, parada controlada, devolução de tarefas à fila, morte súbita.
- https://12factor.net/processes — embasa: processos sem estado, proibição de afinidade de sessão, cache de transação única, recursos estáticos na construção.
- https://12factor.net/backing-services — embasa: recursos anexados e troca por identificador na configuração.
- https://12factor.net/config — embasa: teste de código aberto, crítica a ambientes nomeados, variáveis de ambiente.
- https://12factor.net/build-release-run — embasa: três etapas, liberações imutáveis e rollback.
- https://12factor.net/dev-prod-parity — embasa: três lacunas e crítica a adaptadores diferentes.
- https://12factor.net/logs — embasa: logs como fluxo de eventos e roteamento pelo ambiente.
- https://12factor.net/admin-processes — embasa: processos pontuais na mesma liberação.
- https://12factor.net/port-binding — embasa: servidor embutido e exposição por porta.
- https://12factor.net/concurrency — embasa: modelo de processos e gerenciador de processos.
- https://12factor.net/dependencies — embasa: declaração mais isolamento e não presumir ferramentas do hospedeiro.
- https://12factor.net/codebase — embasa: uma base, várias implantações, código compartilhado como biblioteca.
