---
assunto: identidade-e-acesso
topico: identidade-de-cargas-de-trabalho
resumo: "Como serviços, tarefas e esteiras provam quem são com credenciais de vida curta emitidas pela plataforma após atestação, sem segredo estático distribuído à mão."
quando_ler: "ao projetar autenticação entre serviços, dar a uma esteira de entrega acesso à nuvem, ou eliminar chaves de longa duração embutidas em configuração"
relacionados: [identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/13-autorizacao-delegada, identidade-e-acesso/14-autenticacao-federada-e-logon-unico, identidade-e-acesso/23-propagacao-de-identidade-entre-servicos, identidade-e-acesso/24-chaves-de-api-e-credenciais-de-maquina, identidade-e-acesso/20-arquitetura-de-decisao-de-autorizacao, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais]
---
# Identidade de cargas de trabalho

## Conceitos

**Carga de trabalho** é qualquer software em execução que age sem humano à frente: serviço, réplica de serviço, tarefa agendada, função sob demanda, job de esteira de entrega, agente em um nó. Identidade de carga de trabalho responde "quem é este processo?" para outro processo, e não "quem é o usuário?" (ver [Fundamentos](./01-fundamentos-de-identidade-e-acesso.md)).

**Problema do segredo inicial (segredo zero, "tartaruga de baixo").** Para obter uma credencial, a carga precisa provar algo; o que ela apresenta é, em geral, outra credencial, que precisou ser entregue antes. A cadeia só termina quando a prova deixa de ser um segredo entregue e passa a ser um **fato verificável sobre o ambiente de execução** (qual nó, qual imagem, qual conta de execução, qual job). Esse fato é a **atestação**.

**Atestação em duas camadas.**

- *Atestação do nó*: um agente local prova ao emissor de identidade que roda em um nó legítimo, usando evidência da plataforma (documento de identidade da instância assinado pelo provedor de nuvem, módulo de plataforma confiável, token da conta de serviço do orquestrador, token de adesão de uso único). O emissor devolve ao nó uma identidade própria.
- *Atestação da carga*: o agente do nó, que confia no kernel e no orquestrador locais, identifica o processo que chama a interface local de identidade (via ID de processo, UID, caminho, conta de serviço, namespace, atributos do contêiner) e compara esses **seletores** com **regras de registro** (seletores → nome de identidade). Só se casar, entrega o documento de identidade.

A carga **não apresenta segredo**: ela chama uma interface local e é reconhecida pelo que é. O segredo residual é a confiança na plataforma, e esse é o único elemento que precisa ser protegido por quem opera a infraestrutura.

**Documento de identidade de vida curta.** O resultado é um documento assinado pela autoridade do domínio de confiança, com um único nome de identidade, em duas formas:

- *Certificado* (par de chaves privado ao processo + certificado de curta duração): serve a autenticação mútua no transporte; a posse da chave é provada no handshake, então roubar o certificado não basta.
- *Token assinado*: serve quando há intermediário de camada 7 (balanceador, proxy, gateway) que encerra a conexão, ou quando a identidade precisa viajar na aplicação. É portador (quem o tem o usa), logo sujeito a replay: exige audiência restrita e vida curta.

Preferir certificado onde a conexão for ponta a ponta; token onde não for.

**Nome de identidade estável.** A identidade nomeia o **serviço lógico**, e não host, IP, nome DNS ou réplica. Réplicas, reagendamentos e balanceadores mantêm o mesmo nome. Formato útil: URI hierárquica `<esquema>://<domínio-de-confiança>/<caminho-do-serviço>`. O nome é a chave de autorização; credenciais mudam o tempo todo, o nome não.

**Domínio de confiança.** Fronteira em que um conjunto de chaves-raiz valida identidades. Ambientes com práticas de segurança diferentes (produção × homologação, regiões, empresas) devem ter domínios separados. **Federação** é a troca controlada de pacotes de chaves públicas (pacote de confiança) entre domínios, para que um valide documentos do outro sem compartilhar autoridade de emissão.

**Rotação automática.** Chaves e documentos expiram em minutos a horas; a carga pede os novos antes do vencimento via interface local; o pacote de confiança também é renovado. Rotação deixa de ser evento operacional e vira estado permanente. Revogação passa a depender de expiração curta, não de listas de revogação (ver [Renovação e revogação](./11-renovacao-e-revogacao-de-credenciais.md)).

**Federação para provedores externos (sem chaves de longa duração).** O mesmo princípio aplicado a quem está fora do domínio: o ambiente de execução (esteira, orquestrador, nuvem alheia) emite um token assinado com declarações verificáveis (emissor, audiência, sujeito, repositório, ramo, ambiente). O provedor externo, previamente configurado para confiar nesse emissor sob condições, **troca** o token por uma credencial de acesso de vida curta. Nada de longa duração é guardado no emissor ou na esteira.

**Dois níveis de autenticação entre serviços.**

- *Transporte*: autenticação mútua na conexão; prova que o par é o serviço X; cobre todo tráfego, independe do código da aplicação, mas termina em cada intermediário.
- *Aplicação*: token assinado no cabeçalho; sobrevive a intermediários, pode ser ligado à chave do chamador e à transação, e carrega contexto (usuário original, origem do código). Custo: cada serviço precisa validá-lo.

Contexto do usuário final e delegação entre serviços são tratados em [Propagação de identidade](./23-propagacao-de-identidade-entre-servicos.md); identidade de serviço **não** substitui identidade do usuário, e as duas devem ser verificadas juntas.

**Fora deste tópico.** Mecânica de TLS, emissão e rotação de certificados e malha de serviços: ver [../seguranca-por-design/](../seguranca-por-design/) e [../infraestrutura-e-runtime/](../infraestrutura-e-runtime/). Armazenamento e distribuição de segredos: ver [../seguranca-por-design/](../seguranca-por-design/). Segmentação de rede: ver [../infraestrutura-e-runtime/](../infraestrutura-e-runtime/). Chaves de API para integradores externos: [Chaves de API e credenciais de máquina](./24-chaves-de-api-e-credenciais-de-maquina.md).

## Regras

1. **DEVE** identificar cada serviço por nome lógico estável emitido pela plataforma, nunca por IP, host ou nome DNS. Porque: réplicas e reagendamentos mudam endereço o tempo todo; confiança por localização de rede cai com o primeiro invasor interno.
2. **DEVE** emitir identidade só após atestação do nó e da carga, comparando seletores com regras de registro. Porque: sem atestação, a emissão exige um segredo prévio e o problema do segredo inicial reaparece.
3. **DEVE** usar documentos de identidade de vida curta (minutos a poucas horas) com rotação automática antes do vencimento. Porque: limita o dano de vazamento sem depender de revogação.
4. **DEVE** manter a chave privada da carga apenas em memória do processo ou no dispositivo seguro do nó, gerada localmente e nunca transmitida. Porque: quem não transporta a chave não a perde em trânsito.
5. **DEVE** tratar a interface local de identidade como superfície sensível: acessível só por socket local ou canal restrito, com atestação de quem chama. Porque: quem alcança a interface obtém a identidade.
6. **DEVE** separar domínios de confiança por ambiente com garantias de segurança distintas (produção, homologação, desenvolvimento) e por fronteira organizacional. Porque: comprometer homologação não pode forjar identidade de produção.
7. **DEVE** autorizar por nome de identidade, com política explícita "quem pode chamar quem", sem confiar em autenticação sozinha. Porque: autenticar prova quem é; permitir é decisão separada (ver [Arquitetura de decisão](./20-arquitetura-de-decisao-de-autorizacao.md)).
8. **DEVE** validar em todo token: assinatura contra o pacote de confiança, emissor, audiência exata, expiração e, se aplicável, sujeito. Porque: token aceito com audiência frouxa pode ser reusado contra outro serviço.
9. **DEVE** conceder à esteira de entrega acesso à nuvem por troca de token de curta duração, com condições sobre sujeito (repositório, ramo, ambiente) e audiência, e nunca por chave estática guardada na esteira. Porque: chave estática vaza, não é rotacionada e não distingue qual job a usou.
10. **DEVE** restringir a condição de confiança do provedor externo ao menor conjunto de sujeitos (ambiente de produção protegido, ramo específico), usando identificadores imutáveis quando houver. Porque: condição por padrão amplo permite que qualquer fluxo da organização, ou um repositório renomeado e recriado, assuma o papel.
11. **DEVERIA** autenticar mutuamente no transporte por padrão e acrescentar token de aplicação quando houver intermediário que encerra a conexão, necessidade de contexto de usuário ou de multissalto. Porque: transporte cobre tudo sem código; aplicação cobre o que o transporte não atravessa.
12. **DEVERIA** vincular tokens de aplicação à chave do chamador e restringir audiência a um destinatário. Porque: reduz replay de portador.
13. **DEVERIA** dar identidade própria a cada tarefa agendada, função e job, com permissões mínimas, em vez de reusar a identidade de um serviço maior. Porque: privilégio mínimo e trilha de auditoria por função.
14. **DEVERIA** federar domínios por troca de pacotes de confiança públicos, com atualização automática, e mapear explicitamente quais identidades externas podem ser aceitas. Porque: confiança entre organizações é pontual, e não "tudo do outro lado".
15. **DEVERIA** verificar procedência do código (build assinado, implantação só de artefato verificado) antes de emitir identidade em produção. Porque: identidade correta de código errado ainda é incidente.
16. **EVITAR** segredo estático compartilhado (chave de API interna, senha de serviço, chave de conta de serviço de nuvem) para serviço-a-serviço. Porque: sem dono por instância, sem rotação, sem origem comprovável.
17. **EVITAR** colocar identidade do serviço no lugar da identidade do usuário em chamadas em nome dele. Porque: elevação de privilégio por "deputado confuso".
18. **EVITAR** reutilizar a mesma identidade entre ambientes ou entre funções distintas. Porque: o raio de impacto de uma credencial vazada passa a ser a soma de todos os usos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Conexão ponta a ponta entre serviços sem intermediário que termina a conexão | Autenticação mútua no transporte com certificado de curta duração | Token de aplicação vinculado à chave do chamador |
| Há balanceador, gateway ou proxy que encerra a conexão | Token assinado de aplicação, audiência restrita | Reconectar o intermediário com identidade própria e propagar contexto assinado |
| Chamada em nome de usuário final | Identidade do serviço + contexto do usuário assinado, ambos validados | Só identidade de serviço, apenas se a ação for do próprio serviço |
| Carga roda em nó controlado, com orquestrador ou plataforma que fornece evidência | Atestação de nó e carga com emissor próprio | Federação com a identidade nativa da plataforma |
| Carga roda em plataforma sem emissor local (função gerenciada) | Usar a identidade que a plataforma emite e federar por token | Identidade própria atrás de um agente-ponte, se a plataforma permitir |
| Esteira de entrega precisa implantar na nuvem | Troca do token da esteira por credencial de curta duração, com condição por repositório/ramo/ambiente | Papel de baixa permissão que apenas solicita implantação a um serviço interno |
| Duas organizações ou ambientes precisam se autenticar | Domínios separados + federação por pacote de confiança + política de identidades aceitas | Gateway de borda com credencial de integrador (ver [Chaves de API](./24-chaves-de-api-e-credenciais-de-maquina.md)) |
| Serviço legado não consegue usar a interface de identidade | Sidecar ou proxy que autentica por ele | Cofre com credencial de curta duração injetada em tempo de execução, como transição |
| Ambientes têm requisitos de segurança diferentes | Um domínio de confiança por ambiente | Mesmo domínio só se as garantias forem equivalentes e documentadas |
| Revogar imediatamente uma carga comprometida | Remover regra de registro + deixar documento expirar + bloquear no destino por nome | Lista de negação no destino se a validade restante for longa demais |

> Nota (posição minoritária): a preferência por certificado sobre token reflete a recomendação dominante (replay). Há grupos que privilegiam tokens em todos os saltos pela simplicidade com intermediários L7; nesse caso exija vida curta, audiência estrita e vínculo à chave.

> Nota (posição minoritária): parte da literatura de arquitetura de confiança zero trata a autenticação mútua apenas no transporte como suficiente; a posição dominante e mais recente (padronização em andamento para identidade entre cargas em chamadas HTTP) defende também camada de aplicação para sobreviver a intermediários e carregar contexto.

## Checklist
**Ao planejar**

- [ ] Inventário de cargas: serviços, tarefas, funções, jobs de esteira, agentes de nó.
- [ ] Domínios de confiança definidos por ambiente e fronteira organizacional.
- [ ] Esquema de nome de identidade estável e hierárquico documentado.
- [ ] Fonte de evidência de atestação escolhida para cada plataforma de execução.
- [ ] Tabela de regras de registro (seletores → identidade) mantida como código revisado.
- [ ] Decisão transporte × aplicação × ambos por caminho de chamada, incluindo intermediários.
- [ ] Política "quem chama quem" por nome de identidade.
- [ ] Vida útil e margem de renovação dos documentos definidas.
- [ ] Plano para esteira e para provedores externos por federação, sem chave estática.
- [ ] Plano de migração dos segredos estáticos existentes, com prazo de desligamento.

**Ao revisar**

- [ ] Nenhum segredo compartilhado serviço-a-serviço no repositório, imagem ou configuração.
- [ ] Documentos emitidos duram minutos ou horas e renovam sem intervenção.
- [ ] Chave privada nunca sai do processo ou dispositivo.
- [ ] Interface local de identidade só acessível ao que deve.
- [ ] Todo token validado por assinatura, emissor, audiência exata, expiração.
- [ ] Autorização por nome de identidade negada por padrão.
- [ ] Condições de confiança de federação restritas por sujeito (ambiente, ramo) e audiência.
- [ ] Homologação não confia em produção nem o contrário, salvo federação explícita.
- [ ] Logs registram identidade de origem e destino em cada chamada.
- [ ] Tarefas agendadas e funções com identidade e permissão próprias.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Chave de API ou senha de serviço no repositório, variável de ambiente ou imagem | Emissão por atestação; remover e rotacionar o segredo |
| Regra de firewall por IP é a única "autenticação" entre serviços | Autenticação mútua por identidade + política por nome |
| Esteira guarda chave de longa duração de conta na nuvem | Federação por token da esteira com condição de sujeito |
| Condição de confiança aceita qualquer repositório da organização | Restringir a repositório, ramo, ambiente; identificador imutável |
| Mesmo certificado valendo meses, distribuído por pipeline | Emissão local, minutos de validade, renovação automática |
| Um único papel de nuvem compartilhado por todas as esteiras e ambientes | Um papel por função e ambiente, privilégio mínimo |
| Serviço A repassa o token recebido a B como se fosse seu | Troca de token com nova audiência; ver [Propagação](./23-propagacao-de-identidade-entre-servicos.md) |
| Token sem audiência ou com audiência curinga | Audiência exata do destinatário, rejeição de demais |
| Agente de identidade acessível por rede a qualquer processo do nó | Restringir ao canal local e atestar o chamador |
| Ambientes de teste e produção no mesmo domínio de confiança | Domínios separados; federação só onde necessário |
| Confiança implícita "porque está na rede interna" | Confiança zero: autenticar e autorizar toda chamada |
| Identidade de serviço usada para executar ações de usuário | Contexto do usuário assinado e verificado em conjunto |
| Segredo inicial de bootstrap longo, reutilizado em todos os nós | Atestação de plataforma; se inevitável, token de adesão de uso único |

## Exemplo agnóstico
```
# Domínio: id://prod.exemplo/ ; ambiente separado de id://homolog.exemplo/

# Regras de registro no emissor (código revisado)
entrada:
  identidade: id://prod.exemplo/pagamentos/api
  pai: id://prod.exemplo/nos/<nó-atestado>
  seletores: [orquestrador.namespace=pagamentos, orquestrador.conta=api, imagem.assinada=true]
  validade: 15min

# Atestação de nó (uma vez por nó, renovada)
agente.prova_nó(evidência_da_plataforma) -> emissor.valida() -> identidade_do_nó

# Atestação de carga e emissão (a cada renovação)
carga -> interface_local.pedir_identidade()
agente.identifica_chamador(kernel) -> seletores
se seletores casam com entrada: agente devolve {chave_privada_local, certificado, pacote_de_confiança}
senão: nega

# Autenticação mútua no transporte
cliente.conecta(servidor, cert_cliente)
servidor.valida(cert_cliente, pacote_de_confiança)
nome = cert_cliente.identidade   # id://prod.exemplo/pagamentos/api
se política.permite(nome, "faturamento", "criar_fatura"): prossegue
senão: nega

# Token de aplicação quando há intermediário
token_identidade = {iss, sub: nome, aud: "faturamento", exp: agora+5min, cnf: hash(chave_pública_do_chamador)}
    assinado pelo EMISSOR do domínio            # a carga não assina a própria identidade
prova = {aud: "faturamento", metodo, caminho, hash(token_identidade), exp: agora+30s, id: aleatorio()}
    assinada pela chave privada do CHAMADOR     # uma por requisição
servidor:
   confere token_identidade contra o pacote de confiança (assinatura, algoritmo, iss, aud, exp)
   confere a prova com a chave cujo hash está em cnf, mais aud, metodo, caminho, exp e id ainda não visto
   qualquer falha ou erro: nega

# Esteira sem chave estática
job.pede_token_do_executor(aud="nuvem-x") -> {iss, sub: "repo:org/app:ambiente:prod", id_repositorio, id_dono, aud, exp}
nuvem.trocar(token):
   confere iss e aud
   exige sub == "repo:org/app:ambiente:prod"
   exige id_repositorio == 74 e id_dono == 65     # imutáveis: nome recriado por outro dono não serve
   devolve credencial_de_acesso(15min, papel: implantar-app)
```

## Referências
**Livros**

- Feldman, Fox, Gilman, Haken, Kautz, Khan, Lambrecht, Lum, Martínez Fayó, Nesterov, Vega, Wardrop, *Solving the Bottom Turtle* (livro aberto do projeto SPIFFE/SPIRE), capítulos sobre o problema do segredo zero e atestação — https://spiffe.io/book/ — embasa: motivação do problema do segredo inicial e identidade uniforme entre ambientes heterogêneos (página do livro aberta; texto integral do PDF não pôde ser lido por exceder o limite da ferramenta: citado por conhecimento consolidado quanto aos capítulos, confirmado pelas fontes abertas abaixo)

**Artigos/papers**

- Google, *BeyondProd* — https://docs.cloud.google.com/docs/security/beyondprod — embasa: identidade por serviço e não por host, autenticação mútua, atestação de nó por integridade de host, contexto do usuário final separado da identidade do serviço, autorização por chamada, procedência de código
- NIST SP 800-204A, *Building Secure Microservices-based Applications Using Service-Mesh Architecture* (resumo) — https://csrc.nist.gov/pubs/sp/800/204/a/final — embasa: autenticação e autorização entre serviços como requisito, aplicação uniforme de política (só o resumo foi aberto)

**Blogs**

- (nenhum aberto)

**Sites/guias de referência**

- SPIFFE, *Concepts* — https://spiffe.io/docs/latest/spiffe-about/spiffe-concepts/ — embasa: nome de identidade, domínio de confiança, documentos em certificado ou token, interface local de identidade, pacotes de confiança, rotação, recomendação de certificado por replay
- SPIRE, *Concepts* — https://spiffe.io/docs/latest/spire-about/spire-concepts/ — embasa: atestação de nó e de carga, seletores, regras de registro, token de adesão de uso único, agente e servidor
- IETF WIMSE, *About* — https://datatracker.ietf.org/wg/wimse/about/ — embasa: problema de identidade entre cargas multissalto e assíncronas, token de aplicação ligado ao chamador, troca de token entre formatos
- GitHub Docs, *OpenID Connect* — https://docs.github.com/en/actions/concepts/security/openid-connect — embasa: federação de esteira com a nuvem sem chaves estáticas, declarações iss/aud/sub, condições de confiança, identificador imutável de sujeito (detalhe em https://docs.github.com/en/actions/reference/security/oidc: nome reciclado permitia a outro dono repetir o mesmo sujeito, por isso o formato novo inclui os identificadores do dono e do repositório)
