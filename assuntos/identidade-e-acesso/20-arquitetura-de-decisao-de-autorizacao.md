---
assunto: identidade-e-acesso
topico: arquitetura-de-decisao-de-autorizacao
resumo: "Como distribuir autorização entre pontos de administração, decisão, informação e aplicação: onde decidir, o que a borda pode decidir, como distribuir política e dados, cache, falha, auditoria e migração."
quando_ler: "ao decidir onde a autorização é avaliada e aplicada em um sistema com mais de um serviço, ao extrair verificações espalhadas no código para um modelo central, ou ao definir o comportamento quando o componente de decisão falha"
relacionados: [identidade-e-acesso/16-fundamentos-de-autorizacao, identidade-e-acesso/17-controle-de-acesso-baseado-em-papeis, identidade-e-acesso/18-controle-de-acesso-baseado-em-atributos-e-politicas, identidade-e-acesso/19-controle-de-acesso-baseado-em-relacoes, identidade-e-acesso/23-propagacao-de-identidade-entre-servicos, identidade-e-acesso/10-tokens-de-acesso, identidade-e-acesso/11-renovacao-e-revogacao-de-credenciais]
---
# Arquitetura de decisão e aplicação de autorização

## Conceitos

Os modelos de autorização (papéis, atributos, relações) dizem **o que** a política afirma. Este tópico trata de **onde e como** ela é avaliada e imposta. O vocabulário vem da arquitetura funcional de controle de acesso por atributos e vale para qualquer modelo:

- **PEP (ponto de aplicação)**: intercepta a requisição, consulta o PDP e impõe o resultado (executa, nega, filtra, oculta). Não interpreta política.
- **PDP (ponto de decisão)**: recebe uma pergunta (quem, faz o quê, em qual recurso, em qual contexto) e devolve uma decisão, avaliando política e atributos.
- **PIP (ponto de informação)**: fonte dos atributos, relações e dados de que a política precisa (cadastro de pessoas, propriedade do recurso, grupos, estado do pedido).
- **PAP (ponto de administração)**: onde a política é escrita, testada, versionada, revisada e publicada.
- **Manipulador de contexto** (opcional): define a ordem em que política e atributos são buscados, e pode pré-carregar ou manter em cache atributos para evitar a busca no momento do acesso.

PDP e PEP podem estar fisicamente separados ou juntos. A separação lógica é o que importa: aplicação e decisão são responsabilidades distintas, mesmo quando rodam no mesmo processo.

**Três posições para o PDP**

| Posição | O que é | Latência | Frescor da política | Acoplamento |
|---|---|---|---|---|
| Biblioteca embutida | Motor de decisão dentro do processo do serviço | Mais baixa (chamada local) | Depende de redeploy ou de recarga de política | Alto à linguagem e ao ciclo de release do serviço |
| Processo auxiliar ao lado do serviço | Decisor local acessado por chamada local (interface de loopback ou socket), com política e dados recebidos por distribuição | Baixa (sem salto de rede externo) | Atraso de distribuição | Baixo à linguagem; uma unidade operacional a mais por instância |
| Serviço central | Decisor compartilhado, acessado por rede | Um salto de rede por decisão | Mais fresco, política e dados num só lugar | Dependência de disponibilidade e latência do serviço |

**Onde aplicar**

Há níveis de aplicação complementares, e cada caminho de requisição precisa ter a autorização aplicada em pelo menos um nível com informação suficiente:

1. **Borda** (gateway, proxy, malha): decisão grossa por requisição, usando o que é visível sem acessar dados de negócio (identidade, escopos/permissões do token, método, rota, tenant declarado). Barra o que nunca deveria entrar.
2. **Serviço dono do dado, nível de recurso**: decisão fina sobre ator, ação e recurso exatos, no código mais próximo da ação. É o único nível que conhece o estado atual do recurso e as regras de negócio.
3. **Camada de dados, nível de consulta**: para listas, a decisão devolve condições que viram filtros da consulta, em vez de buscar tudo e filtrar depois.
4. **Apresentação**: oculta ou desabilita ações segundo a lista de permissões que o backend informa. É conveniência de experiência, nunca controle de segurança.

**Por que a borda não basta**: a verificação na borda complementa, mas não prova que uma operação a jusante está autorizada. Um serviço alcançável por outro caminho (chamada interna, fila, tarefa agendada) contornaria a borda. Regras que dependem do objeto, do tenant ou do estado de negócio só podem ser decididas onde esses dados existem.

**Autorização fina e o modelo escolhido**: a granularidade fina (por recurso e ação) pode ser expressa por papéis (RBAC, [17](./17-controle-de-acesso-baseado-em-papeis.md)), atributos e política como código (ABAC, [18](./18-controle-de-acesso-baseado-em-atributos-e-politicas.md)) ou relações (ReBAC, [19](./19-controle-de-acesso-baseado-em-relacoes.md)), e o modelo muda o que o PDP precisa receber. Papéis exigem pouco dado (papéis da entidade, cabem em token e decisor local). Atributos exigem PIP e dados do recurso no pedido, com decisor local e política distribuída. Relações exigem o grafo de tuplas, que tende a ser centralizado ou replicado com versão, porque é grande e a remoção de acesso precisa de consistência. Os fundamentos estão em [16](./16-fundamentos-de-autorizacao.md). Mecânica de gateway e de malha de serviços está em [../arquitetura-e-estilos/](../arquitetura-e-estilos/); estratégias gerais de cache em [../escalabilidade-e-performance/](../escalabilidade-e-performance/) e de resiliência em [../resiliencia-e-tolerancia-a-falhas/](../resiliencia-e-tolerancia-a-falhas/); trilha de auditoria e retenção em [../seguranca-por-design/](../seguranca-por-design/) e [../ciclo-de-vida-dos-dados/](../ciclo-de-vida-dos-dados/).

**Consistência da decisão**: toda decisão é tomada sobre uma cópia de política e dados com alguma idade. A **janela de inconsistência** é o tempo entre a mudança na fonte e o efeito em todos os decisores e caches. Ela é inevitável em qualquer arquitetura distribuída e deve ser um parâmetro de projeto explícito e limitado, não um acidente. Em modelos de relações em escala global existe o problema da "nova pessoa inimiga": uma remoção de acesso seguida de uma alteração de conteúdo precisa ser avaliada com uma versão de dados não anterior à remoção. A solução conhecida é um marcador opaco de versão devolvido na escrita e enviado de volta na verificação, que obriga o decisor a avaliar em um instantâneo igual ou mais novo.

**Contrato de decisão**: a interface entre PEP e PDP deve ser pequena e padronizada: entidade que age (tipo, identificador, propriedades), ação (nome, propriedades), recurso (tipo, identificador, propriedades), contexto opcional; resposta com decisão booleana e contexto opcional (motivos, obrigações, dicas de interface, exigência de autenticação adicional). Negar é resposta de sucesso do protocolo com decisão falsa. Erro de protocolo ou de infraestrutura é outra coisa, e o PEP precisa tratá-lo conforme a política de falha (ver Regras). Existem avaliações em lote (com semântica de executar todas, parar na primeira negação ou parar na primeira permissão) e consultas de busca (quais recursos, ações ou entidades são permitidos), necessárias para listas e para construir interfaces.

## Regras

1. **DEVE** separar aplicação de decisão: o PEP só pergunta e impõe; a lógica de política vive no PDP. Porque: política espalhada em ramos condicionais do código não pode ser auditada, testada nem alterada sem redeploy.
2. **DEVE** impor autorização no serviço dono do dado para toda operação protegida, inclusive chamadas internas e assíncronas, mesmo havendo verificação na borda. Porque: a borda não conhece o estado do recurso e pode ser contornada por caminhos internos.
3. **DEVE** definir, por rota e por tipo de PEP, o comportamento quando o PDP não responde, e esse comportamento deve ser **falha fechada** (negar) por padrão para operações de escrita, de dados sensíveis e de privilégio. Porque: falha aberta transforma uma indisponibilidade em escalada de privilégio, e um atacante pode provocá-la.
4. **DEVE** usar o mesmo identificador de decisão (e a versão da política e dos dados usados) em cada decisão registrada, de modo que se possa reconstruir por que um acesso foi permitido ou negado. Porque: sem isso a depuração e a auditoria dependem de reproduzir o estado passado, que já mudou.
5. **DEVE** limitar a janela de inconsistência por escrito (tempo máximo de propagação de política, de dados e de cache) e testar que revogações respeitam esse limite. Porque: a promessa de "remoção imediata" é falsa em qualquer sistema com cópias.
6. **DEVE** tratar mudanças de permissão de alto risco (remoção de acesso, desligamento de pessoa, rebaixamento de papel) com caminho que contorne ou invalide cache e use dado fresco ou versão mínima exigida. Porque: o custo de manter acesso indevido por alguns minutos é assimétrico ao custo de uma consulta extra.
7. **DEVE** autenticar mutuamente PEP e PDP e proteger o canal de distribuição de política (integridade, origem e atualidade verificadas: assinatura e versão monotônica; pacote de versão igual ou menor que a ativa é recusado). Porque: quem adultera o decisor ou a política decide quem acessa tudo, e um pacote antigo, mesmo assinado, devolve permissões já removidas.
8. **DEVE** manter a última política e os últimos dados válidos ao falhar a atualização, nunca zerar nem trocar por conteúdo parcial; a ativação de uma versão nova deve ser atômica e falhar para a versão anterior. Porque: política vazia pode significar "tudo negado" (indisponibilidade total) ou "tudo permitido" (brecha) conforme o motor.
9. **DEVERIA** colocar o PDP como processo auxiliar ao lado do serviço ou como biblioteca quando a latência de decisão importar (rota quente, decisões múltiplas por requisição) e a política puder ser distribuída como artefato versionado. Porque: elimina o salto de rede e o ponto único de falha no caminho crítico.
10. **DEVERIA** usar serviço central quando a decisão depende de grafo grande de relações ou de dados que não cabem em cada instância, ou quando a consistência forte entre serviços for requisito. Porque: replicar esses dados em cada decisor é caro e produz divergência.
11. **DEVERIA** separar a decisão grossa (borda: pode a entidade chamar este tipo de operação?) da fina (serviço: pode agir sobre este recurso?), e não duplicar a fina na borda. Porque: duplicar regra de negócio na borda cria duas fontes de verdade que divergem.
12. **DEVERIA** para listas devolver ao serviço condições de filtro (ou consultar quais recursos são permitidos) em vez de decidir item a item. Porque: decisão por item gera N chamadas e lista incompleta ou paginação errada.
13. **DEVERIA** limitar o cache de decisões por tempo curto, por chave completa (entidade, ação, recurso, versão de política e de dados relevante) e sem ultrapassar a validade da credencial que sustentou a decisão. Porque: chave incompleta serve decisão de outro contexto.
14. **DEVERIA** introduzir qualquer nova regra ou novo decisor em **modo de observação** (decide, registra, compara com o comportamento atual, mas não impõe) antes de aplicar. Porque: é a forma de medir regressão de acesso sem causar incidente.
15. **DEVERIA** versionar política como código com revisão, testes e implantação progressiva, separando quem edita (PAP) de quem executa. Porque: política é código de produção com impacto de segurança.
16. **EVITAR** que o cliente (interface, aplicativo) seja o único lugar de aplicação. Porque: o cliente é controlado por quem ataca.
17. **EVITAR** colocar no token de acesso dados de autorização volumosos ou de mudança rápida (listas de recursos, relações). Porque: o token fica grande e desatualizado até a renovação; reserve-o para identidade e permissões grossas.
18. **EVITAR** decisor que faça consultas síncronas de rede a várias fontes durante cada avaliação sem limite de tempo e sem alternativa definida. Porque: a disponibilidade da decisão passa a ser o produto das disponibilidades das fontes.
19. **EVITAR** responder 403 quando a existência do recurso é sigilosa; use resposta de "não encontrado" nesses casos. Porque: a diferença entre as duas respostas vaza informação.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Um só serviço (ou poucos), política simples, mesma equipe | Biblioteca ou módulo interno com interface PEP/PDP separada | Decisor em processo auxiliar ou central |
| Muitos serviços, várias linguagens, política compartilhada | Decisor em processo auxiliar com política distribuída como artefato versionado | Serviço central se os dados forem grandes demais para replicar |
| Decisão precisa de grafo grande de relações ou de dados de muitos serviços | Serviço central de decisão (dados de relação centralizados), com consistência por marcador de versão | Replicar subconjunto de dados por assinatura de mudanças em cada decisor |
| Rota quente com várias decisões por requisição | Decisão local (biblioteca ou auxiliar) e avaliações em lote | Cache curto de decisões no PEP |
| Atributos pessoais estáveis (papel, tenant, departamento) | Incluir no token, validade curta | Buscar no PIP e manter em cache com expiração |
| Atributos do recurso (dono, estado, classificação) | Serviço dono do dado envia no pedido de decisão | PIP com leitura em tempo de avaliação, com limite de tempo |
| Dados médios, política e dados mudam juntos | Distribuir política e dados no mesmo pacote versionado | Enviar atualizações incrementais de dados por canal separado |
| Dados muito dinâmicos ou grandes demais para memória | Consulta em tempo de avaliação com limite de tempo e cache respeitando cabeçalhos de frescor | Enviar os dados no pedido, pelo serviço dono |
| PDP indisponível em operação de escrita, privilegiada ou de dado sensível | Falha fechada | Nunca falhar aberto sem decisão registrada de risco |
| PDP indisponível em leitura de baixo risco e alta disponibilidade exigida | Usar última decisão em cache ou política local anterior, por tempo limitado, registrando | Falha fechada |
| Revogação precisa valer em segundos | Invalidar cache por evento e exigir versão mínima de dados na decisão | Aceitar a janela e documentá-la |
| Regra nova ou migração de verificação legada | Modo de observação com comparação, depois aplicação por parcela de tráfego | Aplicar direto só se o risco de regressão for desprezível |
| Listagem com permissão por item | Condições de filtro ou consulta de busca ao PDP | Decisão por item em lote, só para conjuntos pequenos |
| Autorização feita só na borda hoje | Manter a borda como grossa e mover a fina para o serviço dono | Borda fina só para serviços que não podem ser alterados, com isolamento de rede |

> Nota (posição minoritária): parte da literatura defende serviço central de decisão para todo o sistema por simplicidade de governança e auditoria; a posição dominante em arquiteturas com muitos serviços é decisor local (biblioteca ou auxiliar) com política centralizada na administração e distribuída, reservando serviço central para dados de relação ou consistência forte. Outra posição minoritária é aceitar falha aberta para leituras públicas ou de baixo risco; é aceitável apenas como exceção explícita e registrada.

## Checklist

**Ao planejar**

- [ ] Existe lista de PEPs (borda, serviços, camada de dados, filas, tarefas agendadas) e, para cada caminho de requisição, o nível em que a autorização é imposta.
- [ ] A fronteira entre decisão grossa (borda) e fina (serviço) está escrita por tipo de operação.
- [ ] A posição do PDP (biblioteca, auxiliar, central) foi escolhida com latência, frescor, volume de dados e autonomia das equipes justificados.
- [ ] Os dados que a política consome têm dono e forma de chegada definidos (token, pedido, pacote, consulta), com frescor e tamanho estimados.
- [ ] Há política de falha por classe de operação (fechada, degradada, aberta registrada) e orçamento de latência da decisão.
- [ ] A janela máxima de inconsistência (política, dados, cache) está definida, e as revogações críticas têm caminho rápido.
- [ ] O contrato PEP-PDP é único, com decisão, contexto de resposta e identificador de decisão.
- [ ] O registro de decisões define o que entra, o que é mascarado, onde fica e como se correlaciona com a requisição (a política de auditoria e retenção é de outros tópicos).
- [ ] Há plano de observação e de implantação progressiva para qualquer decisor ou regra nova.
- [ ] A distribuição de política tem assinatura, atomicidade, persistência da última versão válida e monitoramento de versão por instância.

**Ao revisar**

- [ ] Nenhuma rota depende apenas da borda ou apenas do cliente para impor acesso.
- [ ] Listas e buscas respeitam permissão no nível de consulta, sem filtrar depois do fato.
- [ ] Tempo limite, nova tentativa limitada e comportamento de falha estão testados com PDP derrubado, lento e devolvendo erro.
- [ ] O cache de decisão tem chave completa, expiração curta e invalidação por evento nos casos críticos.
- [ ] Decisões registram identidade, ação, recurso, decisão, versão de política e dados, e identificador de correlação, sem segredos.
- [ ] Atualização de política falha de modo seguro e mantém a versão anterior.
- [ ] A migração tem comparação entre decisão antiga e nova, com divergências classificadas antes de aplicar.
- [ ] Respostas de negação não vazam a existência de recursos sigilosos.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Ramos condicionais de papel e propriedade copiados em dezenas de handlers | Extrair para chamada ao PDP; migrar por modo de observação |
| Regra de negócio replicada na borda e no serviço, divergindo | Borda com regra grossa; fina somente no serviço dono |
| Serviço interno aceita qualquer chamada vinda "de dentro" | Impor autorização em cada serviço; autenticar chamador |
| Falha do serviço de decisão libera ou derruba tudo | Política de falha por classe; decisor local; limites de tempo |
| Decisão central chamada por item em listas | Condições de filtro ou consulta de busca |
| Cache de decisão por usuário e ação, sem recurso nem versão | Chave completa e expiração curta |
| Token com centenas de permissões ou relações | Token só com identidade e permissões grossas; buscar o resto |
| Política atualizada manualmente em cada instância | Pacote versionado, assinado e distribuído, com versão monitorada |
| Pacote de política parcial ativado e decisor passa a negar ou permitir tudo | Ativação atômica, validação prévia e reversão por versão nova com o conteúdo anterior |
| Ninguém sabe por que o acesso foi concedido | Registro de decisão com versão de política e dados e entradas |
| Registro de decisão com tokens, senhas ou dados pessoais completos | Mascarar campos antes de enviar; registrar identificadores |
| Regra nova ligada direto em produção e acessos legítimos quebram | Modo de observação, comparação, ligação gradual |
| Verificação só na interface | Impor no backend; interface só reflete permissões |
| Decisor depende de várias fontes síncronas sem tempo limite | Trazer dados por pacote, pedido ou réplica; limite de tempo e alternativa |
| Réplica local de dados de autorização sem alguns recursos, negando acesso legítimo | Medir divergência da réplica; reconciliar; falso negativo é indicador monitorado |

## Exemplo agnóstico

Fluxo de uma operação com decisor local, borda grossa e serviço fino.

```
# Borda (PEP grosso)
função borda(req):
    id = validar_credencial(req)                      # falha -> 401
    se não id: negar(401)
    d = decidir_local_borda({
          entidade: {tipo: "usuario", id: id.sujeito},
          acao:     {nome: req.metodo + " " + req.rota_modelo},
          contexto: {tenant: req.tenant, escopos: id.escopos}
        }, tempo_limite = 20ms)
    se d.erro:                                        # PDP lento/indisponível
        registrar(decisao="erro", politica_falha="fechada")
        negar(503)                                    # escrita e dado sensível
    se não d.decisao: negar(403)
    encaminhar(req, id)

# Serviço dono do dado (PEP fino)
função aprovar_pedido(id_usuario, id_pedido):
    em transação:                                     # decisão e efeito sobre a mesma versão do recurso
        pedido = repositorio.ler_para_atualizar(id_pedido)     # trava a linha até o fim
        se pedido nulo: responder(404)
        d = pdp.decidir({
              entidade: {tipo: "usuario", id: id_usuario},
              acao:     {nome: "aprovar"},
              recurso:  {tipo: "pedido", id: id_pedido,
                         propriedades: {dono: pedido.dono, valor: pedido.valor,
                                        estado: pedido.estado, tenant: pedido.tenant}},
              contexto: {versao_dados_minima: pedido.versao_permissoes}
            }, tempo_limite = 20ms)                   # curto: há trava aberta
        se d.erro:          desfazer; responder(503)  # não houve decisão: nega agora, repetível, visível na métrica de erro
        se não d.decisao:   desfazer; responder(recurso_sigiloso(pedido) ? 404 : 403)
        executar_aprovacao(pedido)
    # sem trava longa: gravar com condição "versao == pedido.versao"; 0 linhas -> decidir de novo

# Lista: a decisão vira filtro
função listar_pedidos(id_usuario, tenant):
    cond = pdp.condicoes({entidade: id_usuario, acao: "ler", tipo_recurso: "pedido"})
    se cond.erro:              responder(503)         # nunca consultar sem filtro
    se cond.nega_tudo:         retornar []
    filtro = cond.para_filtro_parametrizado()         # valores como parâmetros, nunca texto concatenado
    retornar repositorio.consultar(pedidos, onde = (tenant == :tenant) E filtro)   # tenant fixo, fora da política

# Registro de decisão (no PDP, uma linha por decisão)
{ id_decisao, instante, entidade, acao, recurso, decisao,
  versao_politica, versao_dados, id_correlacao, modo: "imposto" | "observacao" }

# Modo de observação na migração
função migrar_verificacao(entrada):
    legado = verificacao_antiga(entrada)
    novo   = pdp.decidir(entrada)
    registrar_comparacao(legado, novo, entrada.id_correlacao)
    retornar legado                                   # ainda manda o legado
# Passar a retornar 'novo' só quando divergências forem zero ou todas explicadas.

# Distribuição de política
função aplicar_pacote(pacote):
    se não verificar_assinatura(pacote): manter_atual(); alertar(); retornar
    se não validar(pacote):              manter_atual(); alertar(); retornar
    se pacote.versao <= estado_atual.versao: manter_atual(); alertar(); retornar   # reapresentação ou espelho atrasado
    persistir_em_disco(pacote)                        # antes de ativar: após reinício, volta a mesma versão
    trocar_atomicamente(estado_atual, pacote)
    publicar_metrica("versao_politica", pacote.versao)
# Reverter = publicar o conteúdo antigo com versão nova, nunca reapresentar o pacote antigo.
```

## Referências

**Livros**

- Prabath Siriwardena e Nuwan Dias, *Microservices Security in Action*, capítulos sobre controle de acesso na borda e autorização entre microsserviços — https://www.manning.com/books/microservices-security-in-action — embasa: controle de acesso na borda como complemento e comunicação entre microsserviços como tema central (aberta apenas a página da editora; o texto dos capítulos não foi aberto, e as regras vêm confirmadas pelas fontes abertas abaixo).

**Artigos/papers**

- NIST SP 800-162, *Guide to Attribute Based Access Control (ABAC) Definition and Considerations* — https://nvlpubs.nist.gov/nistpubs/specialpublications/nist.sp.800-162.pdf — embasa: definições de PEP, PDP, PIP, PAP e manipulador de contexto; PDP distribuído ou centralizado; externalização do PDP como serviço; cache de atributos e troca entre frescor e segurança; infraestrutura resiliente e autenticação mútua entre componentes.
- Pang et al., *Zanzibar: Google's Consistent, Global Authorization System*, USENIX ATC 2019 — https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/ e https://www.usenix.org/system/files/atc19-pang.pdf — embasa: serviço central de decisão sobre relações, consistência por marcador de versão (problema da nova pessoa inimiga), latência de percentil 95 abaixo de 10 ms, disponibilidade acima de 99,999% e API de observação de mudanças.
- OpenID Foundation, *Authorization API 1.0 (AuthZEN), Access Evaluation API* — https://openid.net/specs/authorization-api-1_0.html — embasa: contrato PEP-PDP (entidade, ação, recurso, contexto, decisão), avaliações em lote com semântica de parada e consultas de busca; negação como resposta de sucesso do protocolo.

**Blogs**

- Oso, *Authorization Academy* — https://www.osohq.com/academy — embasa: capítulos sobre aplicação de autorização, serviços centralizados e autorização em microsserviços.
- Oso, *Authorization in Microservices* — https://www.osohq.com/academy/microservices-authorization — embasa: opções de compartilhar dados de autorização (decisor duplicado, serviço central, chamadas entre serviços, claims em token, réplicas, assinatura de eventos) e critérios de escolha; risco de falso negativo em réplicas.
- Oso, *Authorization Enforcement* — https://www.osohq.com/academy/authorization-enforcement — embasa: níveis de aplicação (requisição, recurso, consulta, apresentação) e uso de 404 quando a existência é sigilosa.

**Sites/guias de referência**

- OWASP, *Microservices Security Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Microservices_Security_Cheat_Sheet.html — embasa: borda complementar e nunca substituta; regras finas no serviço; rejeitar quando a validação exigida não puder ser concluída; cache de introspecção limitado pela expiração.
- Open Policy Agent, documentação — https://www.openpolicyagent.org/docs/latest/ — embasa: motor de política executável como biblioteca ou como serviço local.
- Open Policy Agent, *Decision Logs* — https://www.openpolicyagent.org/docs/management-decision-logs — embasa: registro de decisões com entrada, resultado, metadados de versão e identificador de decisão; mascaramento de campos; limite de taxa.
- Open Policy Agent, *Bundles* — https://www.openpolicyagent.org/docs/management-bundles — embasa: distribuição por sondagem com consistência eventual, assinatura, persistência da última versão, ativação com retorno ao estado anterior em falha.
- Open Policy Agent, *External Data* — https://www.openpolicyagent.org/docs/external-data — embasa: opções de trazer dados à decisão (token, entrada, pacote, envio incremental, consulta na avaliação) e seus trade-offs de frescor e disponibilidade.
