---
assunto: seguranca-por-design
topico: menor-privilegio-e-isolamento
resumo: "Como limitar o que cada componente, conta de máquina e operador humano pode fazer, e como conter o dano de um comprometimento com confiança zero, compartimentos, sandboxes e endurecimento."
quando_ler: "ao desenhar identidades de serviço, acesso humano a produção, comunicação entre serviços, execução de código não confiável ou ao definir padrões de configuração"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/06-ssrf-e-controle-de-saida, seguranca-por-design/10-gestao-de-segredos, seguranca-por-design/12-seguranca-da-camada-de-dados, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/17-gestao-de-vulnerabilidades-e-resposta-a-incidentes]
---
# Menor privilégio, isolamento e contenção

## Conceitos

**Menor privilégio.** Cada programa, serviço, conta de máquina e pessoa opera com o conjunto mínimo de permissões necessário para a tarefa corrente. O princípio tem origem no trabalho clássico de Saltzer e Schroeder e limita o dano de erros e de comprometimentos, além de reduzir o código que precisa ser auditado. Ele é mais amplo que "poucas permissões": vale para o quê (ações e recursos), o quanto (leitura versus escrita, escopo de dados), o quando (prazo) e o de onde (origem da requisição).

**Princípios vizinhos do mesmo catálogo clássico** (detalhados em [Princípios de design seguro](./01-principios-de-design-seguro.md)):

- *Padrões à prova de falha*: a ausência de permissão explícita significa negar; um erro de projeto tende a recusar acesso (percebido rápido) e não a conceder (silencioso).
- *Separação de privilégio*: exigir duas ou mais condições independentes antes de uma ação sensível, de modo que um único erro, engano ou quebra de confiança não baste.
- *Menor mecanismo comum*: cada mecanismo compartilhado entre componentes é um caminho potencial entre eles.
- *Mediação completa*: toda tentativa de acesso é verificada, inclusive em inicialização, recuperação e manutenção; decisões em cache precisam ser invalidadas quando a permissão muda.

**Autoridade ambiente.** Permissão que um componente carrega consigo e que se aplica a qualquer ação que ele faça, sem que a ação diga em nome de quem ou com qual intenção. É a raiz do problema do representante confuso e a razão de preferir credenciais com escopo, curtas e específicas à tarefa.

**Representante confuso (confused deputy).** Um componente com mais autoridade que seu chamador é induzido por este a praticar uma ação que o chamador não poderia fazer. O caso original: um compilador com permissão de escrita em um diretório do sistema (para registrar estatísticas) recebe do usuário o nome do arquivo de saída de depuração; o usuário informa o arquivo de faturamento, e o compilador o sobrescreve com a autoridade própria. O compilador não consegue distinguir qual das duas autoridades (a sua ou a do chamador) deveria valer para cada operação. A correção estrutural é *capacidade*: uma referência que ao mesmo tempo designa o recurso e autoriza o acesso, passada pelo chamador, de modo que o representante só usa a autoridade que lhe foi entregue para aquele recurso. Variante moderna: serviço que acessa recursos de clientes via um papel delegado; se o identificador do papel não é segredo, outro cliente pode pedir ao serviço que aja sobre os recursos da vítima. A correção é amarrar a delegação a um valor que o chamador não controla.

**Confiança zero (zero trust).** Modelo em que a localização na rede não concede confiança. Cada acesso a um recurso é decidido por sessão, com base na identidade do solicitante (usuário e/ou serviço), no estado do ativo que solicita (dispositivo ou carga de trabalho) e em atributos de contexto, sob política dinâmica. Autenticar e autorizar para um recurso não dá acesso a outro. Componentes lógicos do modelo de referência: *motor de política* (decide conceder, negar ou revogar, usando um algoritmo de confiança), *administrador de política* (estabelece e derruba o caminho de comunicação, emite credenciais de sessão) e *ponto de aplicação de política* (habilita, monitora e encerra a conexão entre sujeito e recurso). Decisão e controle trafegam em um plano de controle separado do plano de dados. O algoritmo de confiança pode ser por critérios (todas as condições precisam valer) ou por pontuação (pesos somados a um limiar, que permite menos políticas para o mesmo acesso, ao custo de opacidade).

**Compartimentalização e raio de impacto.** Particionar o sistema de modo que a falha, o erro ou o comprometimento de uma parte não se propague às demais. Eixos clássicos: separação por *papel* (identidades distintas por classe de dado), por *localização* (segredos e chaves escopados ao local), por *tempo* (credenciais com expiração e rotação, que obrigam o atacante a manter presença e a se arriscar a ser detectado) e por *domínio de falha* (cópias equivalentes e independentes, que assumem carga umas das outras).

**Base computacional confiável (TCB) e fronteira de segurança.** TCB é o conjunto de componentes cuja falha pode violar uma política de segurança; ele deve impor a política mesmo que tudo fora dele se comporte mal. A fronteira de segurança é a interface entre a TCB e o resto, e tudo que a cruza é tratado como suspeito. Quanto menor a TCB, mais fácil raciocinar e auditar. A encapsulação de módulos dentro de um mesmo processo não é fronteira de segurança contra código malicioso no mesmo processo.

**Separação de privilégios em processos.** Partir um programa em uma parte pequena e privilegiada (monitor) e uma parte grande e sem privilégio que lida com entrada não confiável; falhas na parte grande não rendem os privilégios da pequena. Isso reduz a quantidade de código executado com privilégio especial e neutraliza classes inteiras de vulnerabilidades, inclusive desconhecidas na época da separação. É complementar a capacidades e a confinamento: serve especialmente para serviços que autenticam usuários e depois executam operações privilegiadas com base em estado interno que um confinamento externo não enxerga.

**Confinamento (sandbox).** Execução de código não confiável em um ambiente cuja fronteira é aplicada por um mecanismo externo ao código. Há uma escala de força: filtro de chamadas de sistema e visões isoladas do SO com limites de recursos (compartilham o kernel do hospedeiro e, portanto, sua superfície de ataque), kernel em espaço de usuário que intercepta chamadas (kernel próprio por sandbox, com custo de desempenho e compatibilidade parcial) e uma máquina virtual por carga (kernel próprio e hipervisor, maior custo fixo). Quanto menos confiável o código, mais forte deve ser a fronteira, e o componente mais próximo do código hostil deve ter o menor privilégio.

**Endurecimento e padrões seguros.** Reduzir superfície (remover funcionalidades, serviços, contas, portas e dependências desnecessárias), fixar configurações em valores seguros e fazer com que o estado inicial seja o seguro, de modo que o desvio inseguro exija ação explícita. Referenciais de configuração por consenso (benchmarks de endurecimento por tecnologia) servem de linha de base verificável.

## Regras

### Identidades de máquina e serviços

1. **DEVE** dar a cada serviço, tarefa agendada e pipeline uma identidade própria e distinta; nunca compartilhar credencial entre cargas de trabalho. Porque: a identidade compartilhada funde os raios de impacto e destrói a atribuição na auditoria.
2. **DEVE** usar credenciais temporárias emitidas por quem hospeda a carga (ou por federação de identidade da carga) em vez de credenciais estáticas de longa duração. Porque: credencial efêmera expira sozinha e reduz a janela de uso após vazamento (ver [Gestão de segredos](./10-gestao-de-segredos.md)).
3. **DEVE** definir permissões por ação, por recurso e por condição, e não por categoria ampla ("administrador", "tudo em um serviço"). Porque: permissão por curinga é a forma mais comum de excesso de privilégio.
4. **DEVE** tratar leitura com a mesma seriedade que escrita. Porque: leitura ampla demais causa vazamento em massa, e o impacto é irreversível.
5. **DEVE** partir de um conjunto amplo apenas na exploração e convergir para o mínimo medido: gerar a política a partir da atividade registrada, testar e substituir a ampla. Porque: o mínimo correto é descoberto pelo uso real, não por suposição.
6. **DEVE** medir excesso de permissão continuamente: comparar permissões concedidas com permissões usadas em uma janela (por exemplo 90 dias), listar identidades, papéis e credenciais sem uso e removê-los. Porque: permissão concedida e nunca usada é risco sem benefício.
7. **DEVE** impor um teto de permissões em nível de organização (guarda-corpos que negam, independentemente do que as políticas locais concedam) e usar limites de permissão ao delegar a criação de papéis a equipes. Porque: sem teto, quem pode criar papéis pode escalar privilégio.
8. **DEVERIA** separar identidade de *implantação* (altera infraestrutura, pode ser poderosa, existe só durante o pipeline) de identidade de *execução* (faz o trabalho de negócio, com permissão mínima). Porque: comprometer o runtime não deve permitir alterar a infraestrutura.
9. **DEVERIA** escopar a identidade ao ambiente, ao local e à classe de dado (papel por classe de dado, mesmo dentro da mesma equipe). Porque: o atacante que assume um papel herda tudo o que o papel alcança.
10. **EVITAR** contas de máquina com acesso interativo, e identidades de máquina usadas por pessoas. Porque: apagam a distinção entre ação automatizada e ação humana.

### Acesso humano a produção

11. **DEVE** tornar o acesso humano permanente a produção a exceção: o caminho normal é indireto, por automação, interfaces pequenas e seguras e aprovação de múltiplas partes ("toque zero"). Porque: cada ação feita à mão é uma ação que pode errar ou ser abusada sem revisão.
12. **DEVE** conceder acesso privilegiado sob demanda, com prazo curto, com justificativa estruturada (identificador de chamado, incidente ou caso, verificável por máquina) e com expiração automática. Porque: reduz a autoridade ambiente e cria pontos claros de auditoria.
13. **DEVE** exigir aprovação de uma segunda pessoa para ações de alto impacto, com contexto suficiente para o aprovador entender o que aprova e com possibilidade real de recusar. Porque: aprovação sem contexto vira carimbo.
14. **DEVE** separar funções incompatíveis: quem escreve a mudança não é quem a aprova para produção; quem administra a trilha de auditoria não é quem opera os sistemas auditados; quem solicita acesso não o aprova. Porque: a separação de funções impede que uma só pessoa (ou conta comprometida) complete uma fraude ou um ataque.
15. **DEVE** prover acesso de emergência ("quebra-vidro") que contorna o sistema de autorização apenas quando ele próprio falha, restrito a um grupo pequeno, a partir de locais controlados, com monitoramento de todo uso, revisão posterior e testes periódicos de que funciona. Porque: sem ele, uma falha do sistema de autorização vira indisponibilidade total; com ele sem controle, vira porta dos fundos.
16. **DEVERIA** tratar cada uso de quebra-vidro como sinal de que falta uma interface mais estreita e criar essa interface. Porque: o uso recorrente indica um processo normal ausente.
17. **DEVERIA** exigir que ações sensíveis sejam autorizadas em um segundo dispositivo endurecido (aprovação por requisição, distinta de autenticação mais forte) e só aceitar origem de estações gerenciadas. Porque: uma estação comprometida não deve conseguir aprovar as próprias ações.
18. **DEVERIA** passar o acesso por um proxy de administração (bastião) monitorado quando não há controle fino no próprio sistema, com limites de máquinas alcançáveis, sem acesso à internet e com registro reforçado. Porque: a sessão interativa de uso geral é difícil de restringir e de auditar.
19. **EVITAR** interfaces administrativas abertas de uso geral (interpretadores de comandos remotos com acesso total ao SO) para tarefas que cabem em operações pequenas e específicas. Porque: a gravação de sessão é fácil de burlar e as permissões não se decompõem.
20. **DEVE** fornecer ambientes de teste, credenciais e dados anonimizados para testar mudanças de permissão e de operação. Porque: sem eles, as pessoas testam em produção e contornam os controles.

### Confiança zero entre serviços

21. **DEVE** autenticar cada chamada entre serviços, nos dois sentidos (TLS mútuo ou equivalente com identidade de carga), e autorizá-la por política, mesmo dentro da rede "interna". Porque: a rede interna deve ser presumida comprometida.
22. **DEVE** decidir autorização em um mecanismo compartilhado, com política fornecida externamente ao binário e versionada, e não em verificações espalhadas pelo código. Porque: um ponto único é auditável e a política, sendo sensível, não deve acompanhar o código sem revisão.
23. **DEVE** negar por padrão a comunicação entre serviços e liberar apenas os caminhos esperados, declarados por identidade de origem e destino. Porque: a lista de permitidos torna o movimento lateral visível e recusável.
24. **DEVE** falhar fechado quando o carregamento da política ou das listas de controle falha (negar tudo, não permitir tudo), e manter a última configuração válida localmente para sobreviver à perda do serviço de configuração. Porque: abrir em caso de falha permite que um ataque de negação de serviço degrade a segurança.
25. **DEVERIA** adotar confiança zero gradualmente (ver Decisões): inventariar ativos, identidades e fluxos; começar por um fluxo de risco baixo e consumidores bem definidos; operar em modo "somente registro" antes de impor; só então impor, e depois estender. Porque: sem inventário, o motor de política nega por falta de informação e quebra processos de negócio.
26. **DEVERIA** devolver a quem chama apenas uma negação genérica quando o chamador tem pouco privilégio, e detalhes de correção apenas a chamadores mais privilegiados. Porque: mensagens de negação detalhadas ajudam a sondar a política.
27. **DEVERIA** reavaliar a confiança durante a sessão (tempo, novo recurso solicitado, anomalia) e permitir revogação imediata. Porque: confiança concedida uma vez não reflete o estado atual.
28. **EVITAR** substituir a política por segmentação de rede como única barreira. Porque: segmentar reduz o alcance, mas não autentica nem autoriza.

### Representante confuso

29. **DEVE** propagar a identidade e a intenção do chamador original ao longo da cadeia de chamadas (credencial delegada, token com escopo e audiência, ou capacidade) e autorizar a operação contra o chamador original e contra o representante. Porque: o representante age com a interseção das autoridades, não com a maior delas.
30. **DEVE** exigir, quando um serviço atua em nome de um cliente em recursos que lhe pertencem, um valor de vínculo que o serviço gera por cliente e que o cliente não escolhe (identificador externo único), e validar a origem declarada (conta, organização ou recurso de origem) nas políticas de recursos que concedem acesso a um principal de serviço. Porque: sem o vínculo, o nome do recurso, que não é segredo, basta para induzir o serviço.
31. **DEVE** tratar como entrada hostil qualquer nome de recurso, caminho, URL ou identificador que o chamador forneça a um componente privilegiado, e verificar se o chamador tem direito sobre aquele recurso antes de agir. Porque: é exatamente o vetor do caso original (ver também [SSRF e controle de saída](./06-ssrf-e-controle-de-saida.md)).
32. **DEVERIA** preferir capacidades (objeto que designa e autoriza) a nomes mais verificação separada, quando a plataforma permite. Porque: elimina a possibilidade de usar a autoridade errada para o recurso certo.
33. **EVITAR** componentes que somam múltiplas autoridades sem distingui-las em cada operação. Porque: essa ambiguidade é a causa do problema.

### Compartimentalização, isolamento e confinamento

34. **DEVE** definir fronteiras de segurança explícitas e a TCB de cada propriedade crítica (por exemplo, "somente o serviço de pagamentos lê dados de cartão"), manter a TCB pequena e fazer a TCB tratar tudo que a cruza como não confiável. Porque: sem TCB definida, não há como argumentar sobre contenção.
35. **DEVE** separar funcionalidades sensíveis em unidades próprias, com armazenamento, credenciais e, no caso de web, origem próprios. Porque: a falha em uma área não deve alcançar a outra.
36. **DEVE** executar código não confiável (de usuários, de terceiros, gerado por modelo, de plugins) em sandbox com fronteira aplicada fora do código, sem acesso a segredos do hospedeiro, com rede, sistema de arquivos, tempo e memória limitados e identidade própria sem privilégio. Porque: o código hostil assume o controle do processo onde roda.
37. **DEVE** escolher a força da fronteira pelo grau de desconfiança (ver Decisões) e tratar contêiner que compartilha o kernel do hospedeiro como isolamento fraco para código hostil. Porque: uma vulnerabilidade do kernel alcançável de dentro compromete o hospedeiro e os vizinhos.
38. **DEVERIA** aplicar separação de privilégios em processos a componentes que processam entrada complexa e não confiável (parsers, decodificadores de mídia, protocolos): um processo sem privilégio faz o parsing, um monitor pequeno mantém as operações privilegiadas. Porque: reduz o código com privilégio e contém falhas de memória e de lógica.
39. **DEVERIA** partir os recursos em *domínios de falha* equivalentes e independentes, com mudanças de configuração e de política aplicadas a um domínio por vez, validadas antes de aceitas e com limites de taxa para mudanças globais. Porque: um erro ou ataque não atinge todas as cópias ao mesmo tempo; uma ACL vazia ou "permitir tudo" é tratada como mudança de risco.
40. **DEVERIA** escopar credenciais e chaves por local ou por grupo de servidores (não um certificado ou chave raiz para todos) e embutir metadados de local nas identidades. Porque: um local comprometido pode ser drenado e ter só suas credenciais revogadas.
41. **DEVERIA** impor expiração e rotação de credenciais ("separação no tempo"), evitando expiração por relógio que não tenha caminho de renovação seguro. Porque: a rotação limita a janela do atacante, mas uma renovação que falha causa indisponibilidade.
42. **DEVE** testar que operações proibidas entre compartimentos realmente falham e alertar sobre sucessos inesperados em logs. Porque: fronteira não testada é fronteira presumida.
43. **DEVE** manter o ambiente de produção separado dos ambientes de desenvolvimento, teste e homologação: contas, redes, credenciais e dados distintos; dados reais de produção não vão para ambientes inferiores sem anonimização. Porque: ambientes inferiores têm controles mais fracos e são caminho para produção.
44. **DEVERIA** granularizar compartimentos pelo equilíbrio: pouca separação enfraquece a contenção e demasiada gera custo de gestão; compartimentos por operação escalam linearmente, por parâmetro a complexidade explode. Porque: compartimento que ninguém consegue manter vira exceção permanente.
45. **EVITAR** assumir que a separação lógica dentro de um processo protege contra código malicioso no mesmo processo. Porque: a proteção vem de revisão de código e controle de acesso ao repositório, não da encapsulação.

### Endurecimento e padrões seguros

46. **DEVE** entregar componentes com padrões seguros: autenticação ligada, portas e interfaces de depuração fechadas, credenciais padrão inexistentes, criptografia ligada, permissões mínimas; tornar a opção insegura explícita e ruidosa. Porque: a maioria não altera padrões.
47. **DEVE** remover o que não é necessário: serviços, contas, pacotes, rotas, funcionalidades e dependências ociosas. Porque: cada item removido elimina uma superfície inteira.
48. **DEVE** definir a configuração-alvo como código versionado, aplicada por automação e verificada continuamente contra uma linha de base de consenso, tratando o desvio como defeito. Porque: configuração à mão diverge e não é auditável.
49. **DEVE** exigir que mudanças de configuração e de política de segurança passem por validação, revisão e rollout gradual, com assinatura independente da automação que as distribui. Porque: um distribuidor comprometido não deve conseguir injetar configuração maliciosa.
50. **DEVERIA** separar a camada de política de segurança do binário da aplicação e mantê-la sob revisão própria. Porque: a política é sensível e muda em ritmo diferente do código.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço precisa de acesso novo a recurso | Conceder a ação específica no recurso específico, com condição de origem | Nunca conceder curinga "para destravar"; abrir exceção com prazo e dono |
| Não se sabe o mínimo necessário | Conceder faixa ampla por prazo curto, registrar uso, gerar política a partir do uso e substituir | Se não há registro de atividade, habilitar o registro antes de qualquer revisão |
| Acesso humano a produção é frequente | Criar operação estreita automatizada com aprovação | Acesso sob demanda com prazo, justificativa estruturada e aprovação |
| Acesso humano é raro e de alto impacto | Aprovação de múltiplas partes, com contexto e dispositivo de aprovação separado | Em fluxo de baixo risco, justificativa estruturada e auditoria posterior bastam |
| Sistema de autorização pode falhar | Quebra-vidro testado, restrito e auditado | Sem ele, aceitar a indisponibilidade e documentar explicitamente |
| Rede interna existente com muitos serviços | Confiança zero incremental: inventariar, modo de registro, impor por fluxo, começar pelos de menor risco | Greenfield: projetar com identidade e política por serviço desde o início |
| Política única para todos os fluxos é inviável | Algoritmo por critérios para recursos críticos | Pontuação de confiança para volumes grandes de recursos de risco moderado, aceitando menos explicabilidade |
| Serviço age em nome de terceiros | Valor de vínculo gerado pelo serviço por cliente e validação da origem declarada | Se a plataforma oferece capacidades, entregá-las em vez de nomes |
| Código vem de usuários, terceiros, plugins ou é gerado por modelo | Sandbox forte: kernel em espaço de usuário ou VM por carga | Código interno revisado: contêiner com perfil de chamadas de sistema restrito e usuário sem privilégio |
| Código não confiável é de baixo valor e vida curta, mas hospedeiro tem segredos | Remover segredos do hospedeiro e ainda assim usar sandbox | Nunca deixar segredo acessível ao sandbox |
| Componente processa formato complexo | Separação de privilégios em processos | Se o custo for inviável, ao menos confinar o processo inteiro |
| Mais de um ambiente | Contas, redes e credenciais separadas por ambiente | Nunca reutilizar credencial de produção em ambientes inferiores |
| Granularidade de compartimento | Por operação ou por classe de dado | Por parâmetro só se o risco justificar; por servidor inteiro só como primeira etapa |
| Controles com custo alto para ativos de baixo risco | Relaxar (por exemplo, leitura de código-fonte ampla) | Manter rigor em dados e ações sensíveis |

> Nota (posição minoritária): parte dos praticantes defende que uma pontuação única de confiança substitui políticas explícitas e reduz o número de regras. A posição dominante (e a do modelo de referência) admite as duas variantes, mas recomenda critérios explícitos para recursos de alto valor, porque a pontuação é opaca e difícil de auditar. Há também quem trate segmentação de rede e micro-perímetros como o próprio núcleo da confiança zero; a posição dominante os trata como mecanismo auxiliar, sendo a decisão por política e identidade o núcleo.

> Nota (posição minoritária): o rigor total de múltiplas partes e de dispositivo separado em todo acesso é criticado por gerar fricção e fazer as pessoas criarem atalhos. A posição dominante é graduá-lo por risco e oferecer caminho legítimo e rápido.

## Checklist

**Ao planejar**

- [ ] Cada carga de trabalho tem identidade própria, sem credencial compartilhada, e as credenciais são temporárias.
- [ ] A política de cada identidade lista ações e recursos concretos, com condições, e há um teto organizacional de permissões.
- [ ] Existe um processo para medir permissões concedidas versus usadas e removê-las, com dono e periodicidade.
- [ ] O acesso humano a produção está desenhado: caminho normal indireto, acesso sob demanda com prazo, aprovação e auditoria, e quebra-vidro testado.
- [ ] As funções incompatíveis estão mapeadas (autor, aprovador, operador, auditor) e separadas.
- [ ] A TCB e as fronteiras de segurança das propriedades críticas estão desenhadas e a TCB é pequena.
- [ ] Os fluxos entre serviços estão inventariados, com política de negar por padrão e autenticação mútua.
- [ ] Os pontos onde um componente age em nome de outro estão identificados, com o mecanismo anti-representante-confuso definido.
- [ ] O código não confiável tem sandbox com a força correspondente ao nível de desconfiança, e nenhum segredo do hospedeiro é acessível.
- [ ] Os ambientes estão separados em contas, redes, credenciais e dados.
- [ ] A linha de base de configuração e o processo de verificação de desvio estão definidos.

**Ao revisar**

- [ ] Nenhuma política contém curinga em ação ou recurso sem justificativa registrada.
- [ ] Nenhuma credencial estática de longa duração permanece onde uma temporária seria possível.
- [ ] A lista de identidades, papéis e credenciais sem uso na janela está vazia ou tem justificativa e prazo.
- [ ] O uso de quebra-vidro e de acesso sob demanda no período foi revisado e todos têm justificativa estruturada válida.
- [ ] Mudança de produção exige aprovador diferente do autor.
- [ ] Teste de negação entre compartimentos falha como esperado (a chamada proibida é de fato recusada).
- [ ] A falha do serviço de política ou de configuração leva a negar, e a última configuração válida existe localmente.
- [ ] Toda política de recurso que concede acesso a um principal de serviço restringe a origem declarada.
- [ ] Todo nome de recurso fornecido por chamador a um componente privilegiado é verificado contra o direito do chamador.
- [ ] O sandbox não monta, não herda e não alcança segredos nem a rede interna além do estritamente necessário.
- [ ] Padrões de configuração são seguros sem ação do operador e desvios aparecem em alerta.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Papel de "administrador" ou curinga atribuído a serviço "para funcionar" | Gerar política a partir do uso observado e substituir; nenhuma exceção sem prazo |
| Uma credencial de serviço usada por várias cargas de trabalho | Identidade por carga; rotacionar e revogar a compartilhada |
| Credenciais estáticas em variáveis de ambiente de pipelines com poder sobre produção | Credenciais efêmeras emitidas por federação, escopadas ao pipeline e ao ambiente |
| Pessoas com acesso permanente de administração a produção | Acesso sob demanda com prazo, justificativa e aprovação; automatizar as tarefas rotineiras |
| Justificativas genéricas ("equipe X precisou") em acessos | Exigir identificador de chamado verificável por máquina e alertar sobre texto livre |
| Quebra-vidro usado no dia a dia | Criar a interface estreita ausente; revisar semanalmente |
| Aprovador que sempre aprova, sem ver o que aprova | Mostrar contexto da ação; medir taxa de recusa; revisão independente |
| Rede interna "confiável": serviços sem autenticação entre si | Autenticação mútua e política por identidade; modo de registro antes de impor |
| Segmentação de rede como única defesa | Adicionar identidade e autorização por chamada |
| Política de autorização espalhada em condicionais no código | Mecanismo compartilhado com política externa e versionada |
| Falha ao carregar a política resulta em "permitir tudo" | Falhar fechado e manter a última configuração válida |
| Serviço lê arquivo, URL ou recurso indicado pelo chamador com a própria autoridade | Verificar o direito do chamador, ou receber uma capacidade em vez do nome |
| Política de recurso confia em um principal de serviço sem restringir a origem | Condicionar à conta, organização ou recurso de origem esperados |
| Cliente escolhe o identificador de vínculo de uma delegação | O serviço gera o valor por cliente; o cliente apenas o configura |
| Código de usuário executado no mesmo processo ou contêiner de kernel compartilhado com segredos | Sandbox com kernel próprio ou em espaço de usuário; sem segredos do hospedeiro |
| Parser de entrada hostil com privilégios totais do serviço | Separação de privilégios: processo sem privilégio e monitor mínimo |
| Credenciais de produção usadas em ambiente de teste, ou dados reais em homologação | Contas e credenciais separadas; anonimização |
| Imagem ou configuração padrão com interfaces de depuração, contas padrão ou portas abertas | Linha de base endurecida como código; verificar desvio |
| Um único certificado ou chave raiz para todos os locais | Credenciais por local; revogação restrita ao local comprometido |
| Expiração fixa de credencial sem caminho testado de renovação | Testar a renovação; alertar antes de expirar; escalonar vencimentos |
| Controle "temporário" de permissão que nunca é removido | Todo acesso excepcional nasce com data de término e dono |

## Exemplo agnóstico

Pseudocódigo de acesso sob demanda com prazo, aprovação e justificativa estruturada, mais uma política de serviço mínima com vínculo anti-representante-confuso.

```
# 1. Política de identidade de serviço (declarativa, versionada)
policy "servico-relatorios":
  identity: workload("relatorios", env="prod")
  allow:
    - action: ler
      resource: dataset("vendas/agregado/*")
      when: origin.env == "prod"
    - action: escrever
      resource: bucket("relatorios-saida/{request.tenant_id}/*")
      when: caller.tenant_id == request.tenant_id      # evita representante confuso
  deny_by_default: true
  review: every 90d against usage_log        # remover o que não foi usado

# 2. Delegação a terceiro: vínculo gerado pelo serviço, não pelo cliente
on customer.onboard(c):
  c.binding_id = random_uuid()               # único, controlado pelo serviço
  show(c.binding_id)                         # cliente configura no papel delegado

role "acesso-do-fornecedor":
  trust: principal(fornecedor)
  condition: assume_request.binding_id == customer.binding_id

# 3. Política de recurso para principal de serviço: restringir a origem
resource_policy dataset("logs-centrais"):
  allow principal=service("coletor"):
    when: request.on_behalf_of.account == "conta-esperada"

# 4. Acesso humano a produção: sob demanda, com prazo, aprovação e auditoria
function request_access(user, system, role, ticket, duration):
  require ticket.valid_and_assigned_to(user)           # justificativa verificável
  require duration <= max_duration(role)               # por exemplo, 2h
  approver = pick_approver(role, exclude=[user, ticket.author])
  approval = ask(approver, context={who: user, what: role, why: ticket, how_long: duration})
  require approval.granted
  require audit.log(who=user, role=role, ticket=ticket.id, approver=approver, ttl=duration)   # antes de emitir
  grant = issue_credential(user, role, ttl=duration, bound_to=user.device)
  schedule(revoke(grant), at=now()+duration)
  return grant

# 5. Quebra-vidro: contorna a autorização, mas é restrito, ruidoso e revisado
function break_glass(user, reason):
  require user in emergency_group
  require request.origin in controlled_locations
  require reason not empty
  entry = {level: "critical", who: user, why: reason, when: now()}
  # gravação confirmada antes de emitir; a trilha local é à prova de adulteração e reenvia à central depois
  recorded = try audit.log(entry) or try local_trail.append(entry)
  if not recorded: deny("sem registro possível")
  alert_queue.push(security_team, entry)               # fila durável local: alerta não se perde se o canal cair
  schedule(review, within="7d")
  return short_lived_credential(emergency_role, ttl="1h")

# 6. Falha fechada ao carregar política
function load_policy():
  good = try local_last_known_good()                   # qualquer erro vale como ausente
  p    = try fetch_policy()
  if p and valid(p) and (no good or p.version >= good.version):   # valid: assinatura, esquema, não vazia
    try save_last_known_good(p, confirmed_at=now())    # troca atômica; falha ao gravar só alerta
    return p                                           # reverter é publicar versão nova com o conteúdo antigo
  alert("política remota ausente, inválida ou mais antiga")
  if good and valid(good) and now() - good.confirmed_at <= MAX_AGE:   # limite: revogação não fica congelada
    return good
  return DENY_ALL

# 7. Execução de código não confiável
function run_untrusted(code, input):
  box = create_sandbox(
         kernel="proprio_ou_espaco_de_usuario",
         identity="sem_privilegio",
         network="nenhuma",
         filesystem="somente_leitura + tmp_efemero",
         limits={cpu, memoria, tempo, processos},
         secrets=none)
  try:
    return sanitize(box.run(code, input, timeout=T))
  finally:
    box.destroy()                                      # também em erro e tempo esgotado; varredura remove órfãs
```

## Referências

**Livros**

- Heather Adkins, Betsy Beyer, Paul Blankinship, Piotr Lewandowski, Ana Oprea, Adam Stubblefield, *Building Secure and Reliable Systems*, caps. 5 (Design for Least Privilege), 6 (Design for Understandability) e 8 (Design for Resilience), publicados abertamente pelos autores — https://google.github.io/building-secure-and-reliable-systems/raw/ch05.html — embasa: classificação de ações, interfaces pequenas, toque zero, quebra-vidro, auditoria com justificativa estruturada, autorização de múltiplas partes, acesso temporário, proxies, testes de menor privilégio, falha graciosa.
- Mesma obra, cap. 6 — https://google.github.io/building-secure-and-reliable-systems/raw/ch06.html — embasa: TCB, fronteira de segurança, compartimentalização por serviços e origens, centralização de invariantes.
- Mesma obra, cap. 8 — https://google.github.io/building-secure-and-reliable-systems/raw/ch08.html — embasa: controle de raio de impacto, separação por papel, local e tempo, domínios de falha, falhar fechado.
- Mesma obra, página da editora/autores — https://sre.google/books/building-secure-reliable-systems/ — embasa: disponibilidade de leitura aberta do livro.
- Evan Gilman e Doug Barth, *Zero Trust Networks*, caps. 1 (fundamentos) e 4 (decisões de autorização) (não aberto: citado por conhecimento consolidado); plano de controle e plano de dados, motor de confiança e pontuação. A regra aqui confirmada por fonte aberta: NIST SP 800-207 (plano de controle versus de dados, algoritmo de confiança). Contexto adicional aberto: https://se-radio.net/2019/10/episode-385-evan-gilman-and-doug-barth-on-zero-trust-networks/ — embasa: temas do livro (rede interna presumida comprometida, plano de controle e de dados, pontuação de confiança).

**Artigos/papers**

- Jerome Saltzer e Michael Schroeder, *The Protection of Information in Computer Systems* (1975), texto hospedado em https://www.cs.virginia.edu/~evans/cs551/saltzer/ — embasa: os oito princípios (menor privilégio, separação de privilégio, menor mecanismo comum, padrões à prova de falha, mediação completa etc.).
- Norm Hardy, *The Confused Deputy* (1988), cópia de leitura de curso em https://css.csail.mit.edu/6.858/2014/readings/confused-deputy.html — embasa: definição do representante confuso, autoridade ambiente, solução por capacidades.
- Niels Provos, Markus Friedl, Peter Honeyman, *Preventing Privilege Escalation* (USENIX Security 2003), página do evento em https://www.usenix.org/conference/12th-usenix-security-symposium/preventing-privilege-escalation — embasa: separação de privilégios, redução do código privilegiado, complementaridade com capacidades e confinamento.
- Rory Ward e Betsy Beyer, *BeyondCorp: A New Approach to Enterprise Security* (2014), resumo em https://research.google/pubs/beyondcorp-a-new-approach-to-enterprise-security/ — embasa: abandono do perímetro privilegiado de rede como fonte de confiança (somente o resumo foi aberto).

**Blogs**

- Blog do projeto gVisor, *gVisor Security Basics, Part 1* — https://gvisor.dev/blog/2019/11/18/gvisor-security-basics-part-1/ — embasa: defesa em profundidade, menor privilégio mais próximo do código não confiável, redução de superfície, padrões seguros, separação de componentes de um sandbox.
- Blog Google Cloud, *Open-sourcing gVisor, a sandboxed container runtime* — https://cloud.google.com/blog/products/identity-security/open-sourcing-gvisor-a-sandboxed-container-runtime — embasa: contêineres compartilham o kernel; filtro de chamadas de sistema, VM por contêiner e kernel em espaço de usuário e seus custos.

**Sites/guias de referência**

- NIST, SP 800-207 *Zero Trust Architecture* — https://csrc.nist.gov/pubs/sp/800/207/final (PDF lido em https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-207.pdf) — embasa: sete tenets, motor, administrador e ponto de aplicação de política, algoritmo de confiança, plano de controle, migração incremental e modo híbrido.
- NIST CSRC, glossário *least privilege* — https://csrc.nist.gov/glossary/term/least_privilege — embasa: definição formal de menor privilégio.
- Documentação de IAM da AWS, *Security best practices in IAM* — https://docs.aws.amazon.com/IAM/latest/UserGuide/best-practices.html — embasa: credenciais temporárias para pessoas e cargas, política gerada a partir da atividade, remoção de itens sem uso, condições, tetos organizacionais e limites de permissão.
- Documentação de IAM da AWS, *The confused deputy problem* — https://docs.aws.amazon.com/IAM/latest/UserGuide/confused-deputy.html — embasa: identificador externo gerado pelo serviço e condições de origem (conta, organização, recurso) em políticas de recurso.
- Center for Internet Security, *CIS Benchmarks* — https://www.cisecurity.org/cis-benchmarks — embasa: linhas de base de configuração por consenso, verificação de conformidade com referencial de endurecimento.
