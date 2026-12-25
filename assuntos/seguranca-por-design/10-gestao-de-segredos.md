---
assunto: seguranca-por-design
topico: gestao-de-segredos
resumo: "Como inventariar, armazenar, entregar, rotacionar, revogar e proteger contra vazamento as credenciais que um sistema usa, preferindo identidade de carga de trabalho e segredos efêmeros a credenciais estáticas."
quando_ler: "ao definir como um serviço obtém senha de banco, chave de API de terceiro ou token de integração; ao desenhar a esteira de entrega; ao responder a um segredo vazado"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/08-criptografia-aplicada, seguranca-por-design/09-gestao-de-chaves-criptograficas, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos, seguranca-por-design/14-ciclo-de-desenvolvimento-seguro, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/17-gestao-de-vulnerabilidades-e-resposta-a-incidentes]
---
# Gestão de segredos

## Conceitos

**Segredo** é qualquer valor cuja posse concede acesso ou capacidade: senha de banco, chave de API de terceiro, token de serviço, chave privada de certificado de transporte, credencial de nuvem, semente de segundo fator, segredo de assinatura de sessão. Quem tem o valor é tratado como o legítimo titular. Por isso o dano de um vazamento é o dano de tudo que a credencial alcança, e não só do sistema vazado.

Esta página trata de **credenciais que sistemas usam para acessar outros sistemas**. Fora do escopo, com link:

- Ciclo de vida de chaves criptográficas (geração, custódia em hardware, versões, destruição): [09-gestao-de-chaves-criptograficas](./09-gestao-de-chaves-criptograficas.md). Aqui só se trata da chave como segredo a entregar e proteger.
- Configuração de execução que não é segredo (URL, limite, flag): [../arquitetura-e-estilos/](../arquitetura-e-estilos/) e [../infraestrutura-e-runtime/](../infraestrutura-e-runtime/).
- Credenciais de usuários finais e chaves de API emitidas a clientes: [../identidade-e-acesso/](../identidade-e-acesso/).
- Mecânica da esteira de entrega: [../entrega-continua/](../entrega-continua/). Aqui só se trata de segredos dentro dela.

### Modelo mental: ciclo de vida de um segredo

```
criar -> armazenar -> entregar -> usar -> rotacionar -> revogar -> destruir
  ^          ^           ^         ^          ^            ^
  |          |           |         |          |            |
 origem   cofre     injeção     não logar  sem parada   rápida e
 forte   central    no runtime  nem cachear  de serviço  verificável
```

Cada etapa é um ponto de vazamento. O objetivo da gestão de segredos é reduzir três grandezas: **quantos segredos existem**, **quanto tempo cada um vale** e **quanto cada um permite**.

### Hierarquia de preferência

1. **Nenhum segredo**: o chamador prova quem é por identidade de plataforma (identidade de carga de trabalho) e o destino confia nessa prova.
2. **Segredo efêmero**: emitido sob demanda, por carga de trabalho, com validade de minutos ou horas e revogação explícita.
3. **Segredo estático em cofre**: valor longo, entregue em tempo de execução, rotacionado por automação.
4. **Segredo estático fora de cofre** (arquivo de configuração, variável gravada em ferramenta de esteira, código): proibido em produção.

### Cofre de segredos

Serviço central que armazena segredos cifrados, autentica o chamador, autoriza por política de caminho (qual identidade lê qual segredo), registra todo acesso em trilha de auditoria e, quando suportado, **gera** credenciais dinâmicas junto ao sistema de destino. Cofre não elimina o problema: ele concentra o risco em um ponto que passa a ser o alvo mais valioso e deve receber o controle mais rígido.

### Segredos dinâmicos e de curta duração

O cofre, ao receber um pedido autenticado, cria no sistema de destino uma credencial nova e exclusiva do solicitante (por exemplo, um usuário de banco com permissões mínimas), devolve-a com um **lease** (prazo) e a remove ao fim do prazo ou por revogação. Benefícios: raio de impacto de um roubo limitado ao prazo e a um único consumidor; atribuição de uso por consumidor; rotação deixa de ser evento. Armadilha: o prazo no cofre só protege se o sistema de destino de fato expira ou o cofre de fato revoga a credencial; reiniciar o cliente não revoga o que foi emitido. A criação de dinâmicos exige uma credencial administrativa de longa duração no destino, que passa a ser o segredo mais sensível do arranjo.

### Identidade de carga de trabalho e federação

Carga de trabalho (processo, contêiner, máquina virtual, job de esteira) recebe da plataforma uma **identidade verificável** e de curta duração, sem que ninguém a tenha configurado como segredo. O sistema de destino (ou o cofre) valida essa identidade com o emissor e devolve acesso ou credenciais efêmeras. Duas formas dominantes:

- **Federação com identidade nativa da plataforma**: o token de identidade do orquestrador, da nuvem ou da esteira é trocado por acesso, sem chave estática.
- **Identidade criptográfica independente de plataforma**: documentos de identidade de curta duração (certificado ou token assinado) emitidos após **atestação** do nó e da carga, com rotação automática; úteis em ambientes heterogêneos e para autenticação mútua entre serviços.

### Problema do segredo inicial ("secret zero")

Para buscar segredos no cofre a carga precisa de uma credencial; para guardar essa credencial seria preciso outro cofre, e assim por diante. Esse primeiro segredo é o segredo inicial. Soluções, da melhor para a pior:

1. **Atestação**: a identidade vem de uma propriedade verificável do ambiente de execução (identidade da plataforma, módulo de plataforma confiável da máquina), não de algo que se possua e possa ser copiado. Muda a base de confiança de "possuir" para "provar".
2. **Introdutor confiável**: um componente da plataforma que já conhece a carga (orquestrador, pipeline de provisionamento) entrega um token de uso único e curtíssimo, válido para uma só troca.
3. **Segredo inicial mínimo e restrito**: credencial que só autentica no cofre, só lê o caminho da própria carga, restrita por origem de rede e prazo. Aceitável como etapa de migração, nunca como destino.

Separe **troca de identidade** de **acesso a segredos**: autenticar no cofre não deve conceder, por si só, leitura de nenhum segredo.

### Rotação

Trocar o valor de um segredo por outro. Duas mecânicas:

- **Credencial dupla**: o destino aceita duas credenciais válidas ao mesmo tempo. Cria-se a nova, consumidores migram, revoga-se a antiga. É a forma sem indisponibilidade.
- **Credencial única**: um orquestrador cria a nova como pendente, testa autenticação, promove, e só então os consumidores recarregam. Há janela de risco; exige teste antes de promover e plano de recuperação.

Rotação **por risco** (privilégio, exposição, política de validade do emissor) e **imediata** em caso de suspeita de comprometimento supera rotação por calendário arbitrário. Senhas de pessoas não devem ter troca periódica forçada; trocam-se quando há suspeita.

### Revogação

Tornar uma credencial inválida **agora**, sem esperar o prazo. Exige mecanismo explícito e exercitado: lista de revogação distribuída e em cache local nos nós (para não falhar aberto se o serviço de consulta cair), e nenhuma conta "especial" que ignore revogação.

### Superfícies de vazamento

Código-fonte e **histórico** do repositório (apagar no último commit não apaga o segredo), arquivos de configuração commitados, imagens e camadas de imagem, artefatos de construção, registros e traços, mensagens de erro, relatórios de falha e dumps de memória, ferramentas de chamado e chat, variáveis de ambiente herdadas por processos filhos, ambientes de desenvolvimento e cópias de produção usadas fora de produção. Estudo empírico de repositórios públicos mostra vazamento disseminado: mais de 100 mil repositórios afetados e milhares de segredos únicos novos por dia. Logo, é premissa de projeto que o vazamento acontece e que a contenção rápida precisa estar pronta.

## Regras

1. **DEVE** manter o código-fonte livre de segredos, a ponto de poder tornar o repositório público sem expor credencial. Porque: é o teste mais simples de separação entre código e configuração, e o histórico do repositório é permanente.
2. **DEVE** armazenar segredos de produção em um cofre central, cifrado em repouso, com política de acesso por caminho e trilha de auditoria. Porque: dispersão em arquivos, variáveis de ferramentas e planilhas impede rotação, auditoria e revogação uniformes.
3. **DEVE** entregar o segredo à carga em tempo de execução, nunca gravá-lo em imagem, artefato ou pacote. Porque: artefatos são copiados, cacheados e distribuídos para quem não deveria ter o segredo.
4. **DEVE** manter inventário de segredos com dono, finalidade, escopo, tipo, datas de criação e de rotação, sistemas dependentes e contato de incidente. Porque: sem inventário não se sabe o que revogar nem quem avisar quando um vazamento ocorre.
5. **DEVE** classificar segredos por impacto (credencial administrativa de destino, credencial de produção, credencial de ambiente de teste) e atribuir controles proporcionais. Porque: a rotação, a custódia e o alerta de um segredo administrativo diferem de um de ambiente descartável.
6. **DEVE** conceder a cada carga de trabalho apenas os segredos de que precisa, com um segredo distinto por consumidor e por ambiente. Porque: segredo compartilhado amplia o raio de impacto e impede atribuir uso. Ver [11-menor-privilegio-e-isolamento](./11-menor-privilegio-e-isolamento.md).
7. **DEVE** restringir o poder do próprio segredo no destino (permissões mínimas, origem, operações) e não só o acesso ao segredo no cofre. Porque: o vazamento anula a barreira do cofre, e o escopo da credencial é a última contenção.
8. **DEVE** separar quem administra o cofre de quem lê segredos, e manter a credencial administrativa/raiz do cofre em custódia independente e testada. Porque: evita ponto único de comprometimento administrativo e dependência circular na recuperação.
9. **DEVE** exigir autenticação mútua ou identidade verificável da carga ao acessar o cofre, e transporte cifrado com validação de certificado. Porque: segredo em trânsito sem identidade validada é capturável ou entregue ao interlocutor errado.
10. **DEVERIA** preferir identidade de carga de trabalho a credencial estática sempre que origem e destino suportarem. Porque: elimina o segredo inicial e o que há para vazar.
11. **DEVERIA** preferir segredos dinâmicos com prazo curto a estáticos longos para bancos, nuvem e serviços internos. Porque: limita janela e raio de um roubo e torna a rotação contínua e sem evento.
12. **DEVE** revogar credenciais dinâmicas explicitamente ao fim do uso e verificar que o destino de fato as invalida. Porque: prazo no cofre sem expiração no destino é falsa segurança.
13. **DEVE** projetar toda credencial estática para rotação sem indisponibilidade: o consumidor aceita recarga sem reinício ou o destino aceita credencial dupla. Porque: segredo impossível de rotacionar não será rotacionado nem durante um incidente.
14. **DEVE** testar a credencial nova antes de promovê-la e ter plano de recuperação caso a promoção falhe. Porque: promover credencial não testada derruba o sistema e a antiga pode já estar inválida.
15. **DEVE** fazer o consumidor recarregar o segredo atualizado (por sinal, observação do arquivo ou nova busca), sem depender de reinício acidental. Porque: atualizar o valor no cofre não atualiza a cópia em memória de processos em execução.
16. **DEVE** exercitar a rotação e a revogação regularmente, inclusive o caminho de emergência. Porque: procedimento nunca executado falha sob pressão.
17. **DEVE** definir a ordem de resposta a um segredo exposto: revogar, rotacionar, investigar uso, remover/limpar preservando evidência e registrar. Porque: remover o texto sem revogar deixa a credencial viva, e limpar antes de investigar apaga o rastro do uso indevido.
18. **DEVE** tratar como comprometido todo segredo que apareceu em repositório, registro, chamado ou artefato, mesmo que por minutos e mesmo em repositório privado. Porque: cópias, clones e raspagem automática tornam a janela de exposição imensurável.
19. **DEVE** bloquear segredos antes do commit (verificação local) e depois do push (varredura no servidor e na esteira), cobrindo também o histórico completo ao ativar a varredura. Porque: a prevenção barata na origem evita a resposta cara; a varredura tardia pega o que a local deixou passar.
20. **DEVE** impedir que segredos entrem em registros: marcar campos sensíveis como tipos opacos que se mascaram ao serializar, filtrar no ponto de saída do log e nunca registrar cabeçalhos de autenticação, corpos de requisição de login ou strings de conexão. Porque: registros são amplamente legíveis, retidos por muito tempo e replicados.
21. **DEVE** garantir que mensagens de erro e relatórios de falha ao cliente e a terceiros não contenham segredos nem strings de conexão. Porque: erro detalhado é canal de exfiltração. Ver [04-validacao-como-defesa-e-injecao](./04-validacao-como-defesa-e-injecao.md).
22. **DEVE** preferir injeção por arquivo temporário em memória ou volume restrito à carga, ou busca em memória por agente/sidecar; usar variável de ambiente só quando as anteriores forem inviáveis. Porque: variáveis vazam por listagem de processo, dump, depuração e herança para processos filhos.
23. **DEVE** manter a esteira de entrega sem segredos estáticos: usar identidade federada do job com credencial efêmera restrita ao estágio, e permitir que a aplicação busque os próprios segredos em runtime. Porque: a esteira é um dos alvos mais frequentes e concentra credenciais de muitos sistemas. Ver [13-seguranca-da-cadeia-de-suprimentos](./13-seguranca-da-cadeia-de-suprimentos.md).
24. **DEVE** isolar segredos de produção de ambientes de desenvolvimento, teste e de máquinas de desenvolvedores; ambientes não produtivos usam credenciais próprias, de menor poder e dados sintéticos. Porque: ambientes de menor rigor são a porta de entrada comum.
25. **DEVE** auditar acesso a segredos (identidade, segredo, papel, origem, resultado, negações, falhas de autenticação, mudanças de política) e alertar sobre anomalias. Porque: o acesso incomum ao cofre é um dos primeiros sinais de intrusão. Ver [16-trilha-de-auditoria-e-deteccao](./16-trilha-de-auditoria-e-deteccao.md).
26. **DEVE** gerar segredos criados por pessoa ou esteira com gerador de números aleatórios criptográfico e comprimento adequado ao uso, nunca com valores previsíveis ou derivados de nomes. Porque: segredo adivinhável nega o ganho de todo o resto.
27. **DEVERIA** usar valores de teste padronizados e reconhecíveis em exemplos e fixtures. Porque: reduz falsos positivos nos detectores e evita colar credencial real em documentação.
28. **DEVERIA** cifrar segredos mantidos em repositório de operações declarativas com chave específica do ambiente de destino, de modo que só ele decifre. Porque: permite fluxo versionado sem expor valor; é exceção, não padrão.
29. **DEVERIA** limitar a vida do segredo em memória: desativar dumps de memória de processos que manuseiam segredos, evitar cópias em disco e descartar buffers após o uso quando a linguagem permitir. Porque: reduz exposição, mas é medida de esforço parcial e não detém quem tem controle total do host.
30. **EVITAR** reutilizar o mesmo segredo entre ambientes, serviços ou clientes. Porque: um vazamento vira acesso em todos.
31. **EVITAR** contas ou credenciais "especiais" que escapem da revogação e da rotação. Porque: viram o alvo preferido de quem ataca. Se emergência exigir acesso, ele deve ser de baixa dependência, restrito, auditado e exercitado.
32. **EVITAR** confiar em ofuscação, codificação ou cifra com chave embutida no mesmo código como "proteção". Porque: o atacante com acesso ao artefato obtém ambos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Origem e destino suportam identidade verificável de plataforma | Use federação de identidade e acesso sem credencial estática | Use segredo dinâmico via cofre |
| O destino permite criação programática de credencial com expiração | Segredo dinâmico por consumidor com lease e revogação | Segredo estático em cofre com rotação automatizada |
| Destino aceita duas credenciais válidas simultâneas | Rotação por credencial dupla, sem janela | Rotação por credencial única com orquestrador, teste e recuperação |
| O consumidor só lê o segredo na inicialização | Reescreva para recarregar sob demanda ou agende reinício gradual coordenado | Aceite reinício controlado como parte do procedimento de rotação |
| Ambiente de execução tem identidade atestável (plataforma, módulo de hardware) | Segredo inicial por atestação | Introdutor confiável com token de uso único; segredo inicial mínimo só como migração |
| Ambiente isolado ou legado sem identidade federável | Segredo inicial restrito por origem e prazo, com plano de migração datado | Proxy/agente de plataforma que traduz identidade em acesso |
| Carga em orquestrador de contêineres | Arquivo montado em memória pelo orquestrador ou agente | Variável de ambiente como último recurso |
| Segredo precisa chegar a uma esteira de entrega | Identidade federada do job + credencial efêmera do estágio | Segredo da ferramenta com escopo mínimo, rotação e restrição de fork |
| Segredo vazou | Revogar e rotacionar antes de qualquer limpeza | (sem alternativa: nunca limpar primeiro) |
| Segredo apareceu em histórico de versão | Tratar como comprometido; só reescrever histórico depois de revogar, ciente dos efeitos colaterais | Manter o histórico e confiar na revogação |
| Credencial do cofre (administrativa) | Custódia independente, uso excepcional, auditoria obrigatória | (sem alternativa) |
| Dois cofres (produção e não produção) são viáveis | Separar produção de desenvolvimento por cofre | Um cofre com espaços de nomes e políticas rigorosamente separados |
| Credencial efêmera pode expirar durante uma indisponibilidade longa | Emissão sob demanda e prazo calibrado para o pior caso de recuperação | Credencial de emergência de baixa dependência, restrita e exercitada |

> Nota (posição minoritária): um guia popular de aplicações em nuvem recomenda variáveis de ambiente como mecanismo de configuração, o que na prática inclui credenciais. A posição dominante em segurança é que variáveis de ambiente são aceitáveis para configuração, mas inferiores a arquivo efêmero ou busca em memória para segredos, por vazarem em listagens, dumps e processos filhos. O valor duradouro daquela fonte é a separação estrita entre código e configuração.

> Nota (posição minoritária): parte da literatura de entrega de segredos trata o cofre com busca na própria aplicação como melhor opção, e a injeção pela esteira como inferior. Adote a busca pela aplicação como preferida, injeção pela plataforma como aceitável, e segredo gravado pela esteira como exceção.

## Checklist

**Ao planejar**

- [ ] Inventário inicial: para cada segredo, dono, finalidade, consumidores, destino, escopo e plano de rotação.
- [ ] Para cada par origem-destino, avaliar se identidade de carga de trabalho elimina o segredo.
- [ ] Definir como cada carga resolve o segredo inicial e qual ambiente de execução atesta.
- [ ] Definir mecanismo de entrega (arquivo em memória, agente, busca direta) e como o consumidor recarrega.
- [ ] Projetar rotação sem indisponibilidade para cada credencial estática (credencial dupla ou orquestrador com teste).
- [ ] Definir revogação e quem pode acioná-la, incluindo credenciais de esteira.
- [ ] Separar ambientes: segredos, cofres ou espaços de nomes e identidades distintos.
- [ ] Definir o fluxo de resposta a vazamento e os contatos por segredo.
- [ ] Definir política de varredura: local, servidor, esteira, histórico.
- [ ] Definir o que nunca entra em registros e como será mascarado.
- [ ] Planejar custódia da credencial administrativa do cofre e do acesso de emergência.

**Ao revisar**

- [ ] O repositório poderia ser público sem expor credencial? O histórico também?
- [ ] Nenhum segredo em imagem, artefato, configuração commitada, mensagem de erro ou registro.
- [ ] Cada carga lê só os próprios segredos; nenhum segredo compartilhado entre ambientes ou serviços.
- [ ] Credencial no destino tem permissões mínimas e, quando possível, restrição de origem.
- [ ] Credenciais dinâmicas expiram de fato no destino; revogação foi testada.
- [ ] A rotação mais recente foi realizada sem indisponibilidade e dentro do prazo.
- [ ] O consumidor recarrega segredo sem reinício, ou o reinício é coordenado.
- [ ] A esteira não guarda segredo estático de produção; usa identidade efêmera por estágio.
- [ ] Logs de auditoria do cofre existem, são enviados a local central e geram alerta.
- [ ] Varredura de segredos ativa em pré-commit, servidor e esteira, com tratamento dos achados.
- [ ] Ambientes de desenvolvimento não têm credenciais de produção.
- [ ] A credencial administrativa do cofre está em custódia independente e testada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Senha de banco em arquivo de configuração versionado | Mover para cofre, revogar a senha exposta, injetar em runtime |
| Segredo "removido" no último commit, ainda no histórico | Tratar como vazado: revogar e rotacionar; reescrever histórico é complemento, não substituto |
| Mesma chave de API usada em desenvolvimento, teste e produção | Uma credencial por ambiente e por consumidor |
| Credencial de nuvem de longa duração salva como variável da esteira | Federação de identidade do job com credencial efêmera por estágio |
| Segredo gravado na imagem de contêiner por instrução de construção | Entregar em runtime; reconstruir imagens e rotacionar o que foi embutido |
| Cofre guardando segredo estático que ninguém rotaciona há anos | Automatizar rotação ou migrar para dinâmico/identidade |
| Rotação adiada porque "derruba o sistema" | Reprojetar para credencial dupla e recarga dinâmica |
| Valor do segredo impresso em log de depuração ou erro | Tipo opaco que mascara na serialização; filtro de saída; rotacionar o valor vazado |
| Token de segredo inicial único compartilhado por todas as cargas | Identidade por carga, atestação ou token de uso único por instância |
| Conta de emergência que ignora revogação e auditoria | Acesso de emergência restrito, auditado, exercitado e sujeito à revogação |
| Credencial administrativa do cofre só no próprio cofre | Custódia independente (cofre secundário ou guarda offline), com teste de recuperação |
| Desenvolvedores com credenciais de produção na máquina | Credenciais de menor poder por ambiente; acesso excepcional temporário e auditado |
| Segredo enviado por chat, chamado ou e-mail | Canal de entrega pelo cofre; tratar como exposto e rotacionar |
| Credencial dinâmica com prazo de dias e nunca revogada | Reduzir prazo, revogar ao fim do uso, verificar expiração no destino |
| Ferramenta de varredura ativa mas achados ignorados | Fila com responsável e prazo; achado ativo sempre implica revogar |
| Segredo codificado (base64) ou "cifrado" com chave no código | Tratar como texto claro; mover para cofre |

## Exemplo agnóstico

### Fluxo de obtenção de segredo sem segredo inicial

```
# Carga de trabalho, ao iniciar
identidade = plataforma.obter_identidade_curta(audiencia = "cofre")   # prova de ambiente, sem segredo configurado
sessao     = cofre.autenticar(identidade)                              # cofre valida com o emissor; devolve token curto, escopo mínimo
cred       = cofre.pedir_credencial_dinamica(sessao, alvo = "banco-pedidos", papel = "leitura-escrita-pedidos")
# cred = { usuario, senha, lease_id, prazo = 30 min }

conexao = banco.abrir(cred.usuario, cred.senha)

agendar(em = prazo * 0.6, acao = renovar_ou_trocar(cred.lease_id))     # renova antes de expirar
ao_encerrar: cofre.revogar(cred.lease_id)                              # revogação explícita, não só prazo
```

### Rotação com credencial dupla, sem indisponibilidade

```
# Orquestrador de rotação. As duas funções rodam sob a mesma trava exclusiva por segredo.
# Todo erro é auditado e alertado; o estado fica no cofre, e a próxima execução retoma dali.
function rotacionar(segredo):
    se cofre.versao(segredo.id, "anterior") existe:
        return concluir_rotacao(segredo)                     # a rotação passada ainda não terminou
    nova = cofre.versao(segredo.id, "pendente")
    se nova não existe:
        nova = gerar_aleatorio_criptografico(tamanho = segredo.tamanho)
        cofre.gravar_versao(segredo.id, nova, estado = "pendente")   # antes do destino: queda não deixa credencial órfã
    destino.garantir_credencial(segredo.id, nova)            # idempotente; o destino passa a aceitar as duas
    se destino recusou autenticar(nova):                     # destino fora do ar é erro, não recusa: retomar depois
        destino.remover_credencial(segredo.id, nova)
        cofre.descartar(segredo.id, "pendente")
        auditar("rotacao_falhou", segredo.id, quem, quando); alertar("rotação falhou: a atual continua válida")
        return
    cofre.promover(segredo.id)                               # atômico: atual -> anterior, pendente -> atual
    auditar("rotacao_promovida", segredo.id, quem, quando)
    notificar_consumidores(segredo.id)                       # recarregam sem reiniciar

function concluir_rotacao(segredo):                          # tarefa periódica
    anterior = cofre.versao(segredo.id, "anterior")
    se anterior não existe: return
    atrasados = consumidores_fora_da_versao_atual(segredo.id)   # quem não respondeu conta como atrasado
    se atrasados não vazio:
        notificar_consumidores(segredo.id)                   # repetir é inócuo; cobre queda logo após a promoção
        se passou o limite desde a promoção: alertar("consumidores atrasados", atrasados)
        return                                               # a anterior continua válida; removê-la à força só em incidente
    destino.remover_credencial(segredo.id, anterior)         # idempotente
    se destino não recusou autenticar(anterior): alertar("credencial anterior ainda aceita"); return
    cofre.descartar(segredo.id, "anterior")
    auditar("rotacao_concluida", segredo.id, quem, quando)
```

### Tipo opaco para evitar vazamento em registro

```
class Segredo:
    private valor
    method revelar() -> valor              # chamada explícita e rara
    method para_texto() -> "***"           # toda serialização/log devolve máscara

config = { usuario: u, senha: Segredo(s) }
log.info("conectando", usuario = u)        # o segredo não é passado ao registro
texto(config)                              # serialização acidental: { usuario: u, senha: *** }
```

### Ordem de resposta a segredo exposto

```
1. conter:      revogar a credencial no destino (verificar que parou de autenticar)
2. substituir:  emitir/rotacionar por automação; atualizar consumidores
3. investigar:  consultar auditoria do destino e do cofre desde o início da exposição
4. limpar:      remover de código, histórico, registros, artefatos, chamados (preservando integridade dos logs)
5. registrar:   linha do tempo, causa, ações; corrigir a prevenção que falhou (detector, política)
```

## Referências

**Livros**

- Adkins, Beyer, Blankinship, Lewandowski, Oprea, Stubblefield, *Building Secure and Reliable Systems*, cap. 9 (Design for Recovery: revogação explícita, rotação gradual, credenciais de curta duração, acesso de emergência) — https://google.github.io/building-secure-and-reliable-systems/raw/ch09.html — embasa: revogação por lista distribuída em cache, rotação com confiança simultânea em chave nova e antiga, riscos de credenciais de curta duração em interrupções longas, acesso de emergência de baixa dependência e exercitado
- Adkins et al., *Building Secure and Reliable Systems*, cap. 6 (Design for Understandability) — https://google.github.io/building-secure-and-reliable-systems/raw/ch06.html — embasa: credenciais efêmeras trocadas por credencial externa, identidade de carga de trabalho fornecida pela infraestrutura, chaves privadas em código-fonte fortemente desencorajadas, política de acesso centralizada e declarativa
- Página de acesso online dos livros da série: https://sre.google/books/building-secure-reliable-systems/ — embasa: autoria e disponibilidade legítima do livro
- Vehent, *Securing DevOps*, página da editora (apenas descrição geral; trecho sobre credenciais não aberto: citado por conhecimento consolidado, cap. de gestão de segredos/ambiente de entrega) — https://www.manning.com/books/securing-devops — embasa: contexto de segurança integrada à entrega contínua; nenhuma regra desta página depende exclusivamente dele

**Artigos/papers**

- Meli, McNiece, Reaves, *How Bad Can It Git? Characterizing Secret Leakage in Public GitHub Repositories*, NDSS 2019 — https://www.ndss-symposium.org/ndss-paper/how-bad-can-it-git-characterizing-secret-leakage-in-public-github-repositories/ — embasa: escala do vazamento (mais de 100 mil repositórios, milhares de segredos únicos por dia), premissa de que o vazamento ocorre e exige detecção e contenção rápidas (só o resumo foi aberto; prazos de persistência e velocidade de exploração não foram verificados)

**Blogs**

- HashiCorp, *Securing modern workloads with HashiCorp Vault and WIF* — https://www.hashicorp.com/blog/securing-modern-workloads-with-hashicorp-vault-and-wif — embasa: definição do segredo inicial, fluxo de federação de identidade nativa para credenciais efêmeras (texto promocional; limitações apontadas pela própria busca: ambientes sem identidade nativa ainda exigem segredo inicial temporário na migração)

**Sites/guias de referência**

- OWASP, *Secrets Management Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html — embasa: centralização, metadados e inventário, menor privilégio, rotação por credencial dupla e única, segredos dinâmicos, identidade federada em esteira, ordem de entrega (arquivo, memória, variável), detecção e resposta (revogar, rotacionar, remover, registrar), auditoria
- The Twelve-Factor App, *III. Config* — https://12factor.net/config — embasa: separação estrita entre configuração e código, teste "poderia ser aberto sem expor credencial", posição minoritária sobre variáveis de ambiente
- SPIFFE, *Overview* — https://spiffe.io/docs/latest/spiffe-about/overview/ — embasa: documentos de identidade de carga de trabalho de curta duração, API de entrega com rotação automática, atestação de nó e carga
