---
assunto: apis-e-contratos
topico: design-de-sdk
resumo: "Como projetar a biblioteca cliente de uma API: geração versus escrita manual, idiomaticidade, superfície mínima, comportamentos embutidos (retentativas, paginação, operações longas, idempotência, webhooks), erros tipados, extensibilidade, testabilidade, telemetria e versionamento do SDK."
quando_ler: "ao decidir se e como oferecer uma biblioteca cliente para uma API, ao definir o que o cliente embute por padrão, ou ao versionar e dar suporte a um SDK"
relacionados: [apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/09-paginacao, apis-e-contratos/10-formato-de-erro, apis-e-contratos/12-idempotency-keys, apis-e-contratos/13-operacoes-de-longa-duracao, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/17-deprecacao-e-sunset, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/19-webhooks-de-saida, apis-e-contratos/22-design-de-cli, apis-e-contratos/23-documentacao-e-experiencia-do-desenvolvedor]
---
# Design de SDK e bibliotecas cliente

## Conceitos

**SDK (biblioteca cliente)** é o código distribuído ao consumidor que encapsula o transporte, a autenticação, a serialização e as convenções de uma API, expondo-a como chamadas nativas da linguagem. Para o consumidor, o SDK **é** a API: bugs, nomes ruins e comportamentos ocultos do SDK são percebidos como defeitos da API.

**Por que existe.** A especificação do contrato ([06](./06-descricao-formal-de-contratos.md)) diz o que o servidor aceita e devolve. Ela não diz como tratar falha transitória, iterar páginas, esperar uma operação longa, reutilizar uma chave de idempotência ou validar a assinatura de um webhook. Sem SDK, cada consumidor reimplementa esses comportamentos, e erra de formas diferentes. O SDK concentra a correção em um lugar mantido por quem conhece o servidor.

**Três camadas.** Modele o SDK em camadas com fronteiras explícitas:

1. **Transporte e pipeline**: conexão, prazos, retentativas, autenticação, telemetria, registro de logs. Compartilhada entre todos os clientes do pacote. É onde interceptadores se encaixam.
2. **Superfície gerada ou escrita**: um método por operação, modelos de dados, enumerações, erros. Mecânica e fiel ao contrato.
3. **Ajudantes de alto nível**: iterador de páginas, poller de operação longa, verificador de assinatura de webhook, construtores de fluxos comuns. Escritos à mão, estáveis, idiomáticos.

**Princípios de qualidade de SDK** (consenso entre guias de grandes fornecedores): *idiomático* (parece nativo da linguagem), *consistente* (mesmos conceitos com os mesmos nomes), *acessível* (primeira chamada com poucas linhas e padrões seguros), *diagnosticável* (o desenvolvedor vê o que o SDK faz, inclusive quando faz rede) e *dependável* (evita quebrar quem já usa). Quebra de compatibilidade num SDK é, em geral, mais danosa ao consumidor que qualquer funcionalidade nova é benéfica.

**Consistência tem três níveis, com prioridades diferentes.** Consistência *dentro* de uma linguagem é a mais alta (o SDK deve se parecer com as demais bibliotecas daquele ecossistema). Consistência *entre linguagens* é a mais baixa para sintaxe e a mais alta para **conceitos e semântica** (retentativas, erros, paginação, nomes de verbos de operação). Paridade de funcionalidades entre linguagens vale mais que paridade com o servidor campo a campo.

**Lei de Hyrum aplicada ao SDK.** Com usuários suficientes, todo comportamento observável será usado por alguém: ordem de campos, mensagens de erro, tempo de espera padrão, tipos exatos de exceção. A superfície pública do SDK é tudo o que é observável, não só o que está documentado. Por isso a superfície deve ser pequena e deliberada.

Este tópico não cobre: técnica de retentativa, backoff e prazo em si (ver `../resiliencia-e-tolerancia-a-falhas/`), critérios de escolha de dependências e licenças (ver `../design-de-codigo/`), supply chain e publicação segura de pacotes (ver `../seguranca-por-design/`), autenticação (ver `../identidade-e-acesso/`) e design de interfaces de módulos em geral (ver `../design-de-codigo/`). Aqui entra apenas o que é específico de um cliente de API.

## Regras

### Estratégia de produção

1. **DEVE** tratar a especificação formal do contrato como fonte única da verdade da superfície do SDK ([06](./06-descricao-formal-de-contratos.md)). Porque: SDK desalinhado do contrato é a principal fonte de divergência entre o que a documentação promete e o que o código faz.
2. **DEVERIA** gerar a camada de modelos e operações a partir da especificação e escrever à mão o transporte, os ajudantes e a camada de ergonomia (abordagem híbrida). Porque: geração garante tipos fiéis e cobertura total de operações; escrita manual dá o acabamento idiomático onde ele importa.
3. **DEVE** escolher geração quando: a API tem especificação completa e mantida, há vários idiomas-alvo e a equipe não tem especialistas em todos. **DEVE** escolher escrita manual quando: o produto é lógica de negócio sem especificação (motor, biblioteca de mídia, toolkit), ou há especialistas dedicados em cada linguagem e poucos idiomas-alvo. Porque: o custo de manter N clientes manuais cresce linearmente com cada mudança de API.
4. **DEVE** regenerar o SDK em pipeline automatizado a cada mudança da especificação, com revisão do diff gerado e testes de contrato rodando contra o resultado. Porque: geração manual esporádica reintroduz o desalinhamento que a geração deveria eliminar.
5. **DEVE** isolar código escrito à mão do código gerado por um mecanismo suportado pelo gerador (arquivos protegidos da sobrescrita, pontos de extensão, camada por cima). **EVITAR** editar arquivos gerados diretamente. Porque: edição direta é apagada na próxima regeneração ou força um fork do gerador.
6. **DEVERIA** personalizar o gerador por configuração, mapeamentos de nome e modelos de código antes de criar ou bifurcar um gerador. Porque: um gerador próprio é um produto a manter; só se justifica quando nenhum gerador existente produz saída idiomática aceitável.
7. **DEVE** avaliar um gerador pela legibilidade e idiomaticidade da saída, pelo suporte completo à especificação (esquemas complexos, validação, paginação, erros) e pela existência de pontos de extensão. Porque: gerador genérico costuma produzir código com idioma de outra linguagem, e o consumidor sente.
8. **DEVE** exigir que a especificação carregue as anotações que o gerador precisa (qual operação é paginada, qual é longa, quais erros são retentáveis, qual operação aceita chave de idempotência) em vez de inferir por heurística. Porque: inferência por forma do payload quebra silenciosamente quando o contrato evolui.

### Superfície pública

9. **DEVE** manter poucos clientes de serviço; criar outro apenas para casos de uso distintos, conjuntos de permissão diferentes ou um núcleo de cenários principais. Clientes mais usados ficam na raiz do pacote; especializados, em subespaços de nome. Porque: o desenvolvedor descobre o ponto de entrada sem ler a referência inteira.
10. **DEVE** permitir construir o cliente com o mínimo para conectar e autenticar (endpoint, credencial); todo o resto é opção com padrão seguro. Porque: a primeira chamada deve caber em poucas linhas.
11. **DEVE** tornar o cliente efetivamente imutável após a construção e seguro para uso concorrente, com um único cliente compartilhado pelo processo. Porque: clientes caros de criar (pool de conexões) são reutilizados; mutação pós-construção cria condição de corrida.
12. **DEVE** declarar explicitamente o que é público (por módulo, visibilidade ou convenção de nome) e tratar o resto como interno, sem garantia. **EVITAR** expor tipos do transporte, do serializador ou de dependências na assinatura pública. Porque: tipo de terceiros vazado na API pública congela a escolha de dependência e transmite mudanças dela ao consumidor.
13. **DEVE** usar verbos padronizados e iguais entre linguagens: `create` falha se existe; `get` falha se não existe; `list` devolve coleção possivelmente vazia; `update` é parcial e falha se não existe; `replace` é substituição total; `delete` tem sucesso mesmo se ausente. Verificação de existência que não consegue determinar o resultado **DEVE** falhar, não devolver "não existe". Porque: nomes previsíveis reduzem consulta à documentação e erros de semântica.
14. **DEVE** cobrir 100% das operações do contrato publicado; ergonomia adicional vai nos ajudantes, nunca no lugar de operações. Porque: operação faltante obriga o consumidor a sair do SDK e perder pipeline, erros e telemetria. Caso seja preciso, ofereça uma via de escape (requisição bruta pelo mesmo pipeline).
15. **DEVE** oferecer ao consumidor acesso à resposta completa (status, cabeçalhos, corpo bruto) além do valor lógico, mantendo o valor lógico como retorno padrão. Porque: o retorno otimizado cobre mais de 99% dos casos, mas diagnóstico exige cabeçalhos como identificador de requisição.
16. **DEVERIA** aceitar opções de operação em estrutura nomeada (`<operação>Opções`) quando a linguagem não tem parâmetros nomeados opcionais, e usar parâmetros nomeados quando a linguagem os tem. Porque: idiomaticidade vence uniformidade sintática.
17. **EVITAR** campos de modelo com nomes genéricos reservados (`value`, `object`, `type` sem contexto) e tipos de resposta diferentes para listagem e leitura da mesma entidade. Porque: colidem com palavras da linguagem e obrigam conversões.

### Configuração e padrões seguros

18. **DEVE** definir padrões que sejam seguros e adequados à produção: TLS verificado, prazo total e prazo de conexão finitos, retentativas ligadas apenas para operações seguras (ver regra 24), tamanho máximo de resposta e redirecionamentos limitados. **EVITAR** padrão "sem prazo". Porque: o padrão é a configuração que 90% dos consumidores usarão.
19. **DEVE** resolver a configuração em ordem fixa e documentada: padrões do SDK, ambiente do sistema, variáveis de ambiente, arquivo de configuração, parâmetros de construção (o último vence), com forma de desligar a leitura implícita de ambiente. Registrar em log quando uma configuração externa foi aplicada. Porque: configuração implícita não diagnosticável é causa recorrente de comportamento "misterioso" em produção.
20. **DEVE** receber credenciais por abstração substituível (provedor de credencial) em vez de string fixa, e **NÃO DEVE** persistir nem cachear tokens além do que o provedor define. Detalhes de autenticação em `../identidade-e-acesso/`. Porque: rotação de segredo sem reiniciar processo depende de o SDK pedir a credencial atual a cada uso.
21. **NÃO DEVE** registrar em log, em mensagens de erro ou em telemetria segredos, tokens, corpos com dados pessoais ou cabeçalhos de autorização. Corpos e cabeçalhos completos só em nível de depuração e com redação de campos sensíveis. Porque: logs de SDK acabam em sistemas de terceiros.
22. **DEVE** aceitar um transporte injetável (cliente HTTP do consumidor) e configuração de proxy. Porque: ambientes corporativos exigem proxy, certificados próprios e pool compartilhado, e testes exigem transporte falso.

### Comportamentos embutidos

23. **DEVE** embutir o que é correto em quase todos os usos e **DEVE** tornar configurável ou desligável tudo que tem custo, efeito colateral ou política de negócio. A tabela em Decisões classifica cada comportamento. Porque: embutir demais esconde custo (cobrança por tentativa); embutir de menos devolve o trabalho ao consumidor.
24. **DEVE** retentar por padrão apenas falhas transitórias (falha de rede, esgotamento de tempo, 5xx de classes retentáveis, limitação de taxa, operação com a mesma chave ainda em andamento) e apenas operações seguras: leituras, operações idempotentes por natureza, e escritas que levam chave de idempotência. **NÃO DEVE** retentar 4xx de validação ou autorização. Técnica de backoff: `../resiliencia-e-tolerancia-a-falhas/`. Porque: retentar escrita não idempotente duplica efeitos.
25. **DEVE** respeitar a orientação de espera do servidor (cabeçalho de tempo de espera sugerido, ver [18](./18-contrato-de-rate-limiting-e-quotas.md)) acima do cálculo local de backoff, e **DEVE** aplicar jitter ao backoff local. Se a espera sugerida passa do teto configurado ou do prazo restante, **NÃO DEVE** retentar antes da hora: devolve o erro com a espera sugerida. Porque: o servidor sabe quando estará disponível; retentar antes agrava a sobrecarga.
26. **DEVE** limitar retentativas por número máximo e por prazo total, honrar cancelamento do chamador antes de cada tentativa, reposicionar corpos em fluxo (stream) no início antes de reenviar e atualizar qualquer cabeçalho que informe o prazo restante ao servidor. **DEVE** permitir desligar retentativas por completo. Porque: algumas APIs cobram por tentativa e alguns chamadores já têm sua própria política.
27. **DEVE** gerar a chave de idempotência uma vez por operação lógica, no início, para toda operação de escrita que o contrato declare aceitá-la, e reenviar **a mesma chave** em cada retentativa (ver [12](./12-idempotency-keys.md)). **DEVE** aceitar a chave do consumidor e documentar o limite da gerada: ela cobre só as tentativas daquela chamada. Repetir pelo chamador, por outro processo ou após reinício exige chave do consumidor, guardada junto da intenção de negócio. Porque: sem a mesma chave, a retentativa vira nova operação.
28. **DEVE** manter o identificador de requisição do cliente estável entre retentativas e devolvê-lo em erros e logs. Porque: correlaciona tentativas nos logs do servidor com a chamada lógica.
29. **DEVE** expor listagens paginadas como iterador idiomático (assíncrono quando a linguagem o tem) que busca a próxima página sob demanda, sem exigir manipulação manual de cursor no caso comum ([09](./09-paginacao.md)). **DEVE** permitir também iterar por página (para acessar metadados) e retomar de um cursor opaco, inclusive em outra máquina. **NÃO DEVERIA** oferecer método que carrega todas as páginas em memória nem iterador que faz uma requisição por item. Porque: carregar tudo estoura memória em coleções grandes; uma requisição por item multiplica a latência.
30. **DEVE** modelar operação longa como objeto de acompanhamento (poller) com: estado atual (consulta síncrona não vai à rede), espera até a conclusão, cancelamento da operação se o servidor suportar, interrupção do acompanhamento sem cancelar a operação, sondagem manual, progresso se existir e serialização do estado para retomar depois ([13](./13-operacoes-de-longa-duracao.md)). Nomear métodos que o iniciam com prefixo que sinalize operação longa (`begin`/`start`). Porque: o consumidor precisa distinguir "iniciar" de "concluir".
31. **DEVE** usar o intervalo de sondagem sugerido pelo servidor quando existir, com intervalo local configurável como padrão apenas na ausência dele, e **DEVE** diferenciar cancelar a espera do cliente (token de cancelamento) de cancelar a operação no servidor. Porque: confundir os dois deixa operações órfãs rodando ou cancela trabalho que o chamador só queria parar de esperar.
32. **DEVE** fornecer, quando a API emite webhooks, utilitário de verificação de assinatura que recebe o corpo bruto, os cabeçalhos e o segredo, compara em tempo constante, valida a tolerância de relógio contra repetição e devolve o evento tipado ([19](./19-webhooks-de-saida.md)). Porque: verificação feita à mão sobre corpo já reserializado é a falha mais comum de integração com webhooks.
33. **DEVE** respeitar a versão da API em URIs devolvidas pelo servidor (links de próxima página, localização de operação): reescrever ou reutilizar a versão configurada no cliente. Porque: o cliente não deve migrar de versão sem o consumidor perceber.

### Erros

34. **DEVE** mapear o formato de erro do contrato ([10](./10-formato-de-erro.md)) para uma hierarquia de erros tipados pequena e estável: erro base do SDK; erro de resposta do servidor com status, código de erro estável, mensagem, identificador de requisição e corpo; subtipos para classes que o chamador trata de forma diferente (não autenticado, proibido, não encontrado, conflito/pré-condição falhou, validação, limitação de taxa, indisponível); erro de rede e esgotamento de tempo distintos de erro do servidor. Porque: o consumidor decide ação por tipo, não por análise de texto.
35. **DEVE** distinguir esgotamento de tempo sem resposta (resultado da operação desconhecido) de falha definitiva, devolver nesse erro (e no de rede) a chave de idempotência e o identificador de requisição usados, e documentar que, para escritas, o caso exige consultar o estado ou repetir com essa mesma chave. Porque: tratar "desconhecido" como "falhou" leva a duplicação, e quem não recebe a chave gerada pelo SDK só consegue repetir com outra.
36. **DEVE** lançar erro distinto para conflito e pré-condição falhou, e **NÃO DEVERIA** tratar "não modificado" em leitura condicional como erro. Porque: são resultados esperados do protocolo de concorrência ([11](./11-contrato-de-escrita-e-concorrencia.md)).
37. **DEVE** incluir em mensagens de erro dados acionáveis (o que falhou, identificador de requisição, sugestão de configuração quando for o caso) sem vazar segredos. **EVITAR** criar tipo de erro novo quando o chamador não tem ação programática distinta. Porque: cada tipo novo é compromisso de compatibilidade.
38. **DEVE** tratar campos desconhecidos em respostas como tolerados e valores desconhecidos de enumeração como valor "desconhecido" preservando o texto original, em vez de falhar na desserialização. Porque: o servidor pode evoluir de forma compatível ([14](./14-compatibilidade-e-evolucao-de-schema.md)) sem quebrar clientes já instalados.

### Extensibilidade, testabilidade e telemetria

39. **DEVE** estruturar o pipeline de requisição como cadeia de interceptadores (políticas) ordenados, com os padrões (telemetria, identificador de requisição, retentativa, autenticação, rastreamento, log) já instalados e pontos para o consumidor inserir os seus antes e depois da retentativa. Porque: cada consumidor tem necessidade própria de cabeçalhos, métricas e auditoria, e isso não deve exigir bifurcar o SDK.
40. **DEVE** tornar o cliente substituível em testes do consumidor: classes de cliente que possam ser sobrescritas ou imitadas (mock), ou interface publicada pequena, e transporte injetável. **DEVERIA** publicar um modo de teste, cliente falso em memória ou servidor simulado, que reproduza erros, paginação e operações longas. Porque: o consumidor não deve precisar de rede nem de conta real para testar seu código.
41. **DEVE** oferecer log estruturado do SDK, desligado ou em nível baixo por padrão, e suporte a rastreamento distribuído: aceitar contexto do chamador, criar um intervalo (span) por chamada lógica e por tentativa HTTP, propagar o contexto no formato padrão. Porque: "diagnosticável" exige que o consumidor veja cada tentativa.
42. **DEVE** enviar em cada requisição identificação do SDK: nome do pacote, versão do SDK, linguagem, versão do runtime e sistema operacional, mais um identificador de aplicação opcional definido pelo consumidor com tamanho máximo. **DEVE** permitir desligar qualquer telemetria adicional além disso e **NÃO DEVE** enviar dados pessoais. Porque: o servidor precisa saber quais versões ainda estão em uso para planejar deprecação ([17](./17-deprecacao-e-sunset.md)).
43. **DEVE** documentar cada padrão embutido (valores de prazo, número de retentativas, o que é retentável) em um só lugar e expô-los na configuração. Porque: padrão não descoberto é padrão não confiável.

### Versionamento e suporte

44. **DEVE** versionar o SDK com versionamento semântico próprio, independente da versão da API: correção compatível incrementa patch; funcionalidade nova ou depreciação incrementa minor; mudança incompatível na superfície pública do SDK incrementa major. **NÃO DEVE** subir major só porque existe nova versão da API. Porque: SDK e API evoluem em ritmos distintos ([16](./16-versionamento-de-api.md)).
45. **DEVE** tornar a versão da API selecionável na construção, com padrão fixado em cada release do SDK e documentado (estável mais recente na data do release; nunca uma versão prévia em release estável), expor as versões suportadas em enumeração e **DEVE** incrementar pelo menos minor quando o padrão mudar. Porque: mudar o padrão altera comportamento observável; o consumidor precisa fixar a versão para reprodutibilidade.
46. **DEVE** registrar em tabela pública qual versão do SDK suporta quais versões da API. Porque: o consumidor precisa saber o que o SDK fala sem abrir o código.
47. **DEVE** declarar a política de suporte: versões de linguagem e de runtime suportadas (as ainda mantidas pelos seus mantenedores), dependências mínimas, janela de suporte por major (por exemplo, manutenção e correções críticas por período declarado após a major seguinte) e prazo e forma de aviso antes de remover suporte. Remover suporte de runtime em fim de vida pode ocorrer em minor, desde que declarado antecipadamente. Porque: sem política escrita, cada remoção é uma quebra surpresa.
48. **DEVERIA** manter poucas dependências, com faixas compatíveis (nunca versões exatas fixadas), e isolar as inevitáveis atrás de fronteira interna. Escolha de dependências: `../design-de-codigo/`. Porque: dependência do SDK vira dependência do consumidor e causa conflito do tipo diamante.
49. **DEVE** tratar mudança de comportamento observável (valor de prazo padrão, ordem de campos, texto de erro, o que é retentado) como mudança de compatibilidade, não como detalhe. Porque: versionamento semântico é estimativa do mantenedor; a Lei de Hyrum torna qualquer comportamento observável uma dependência.
50. **DEVE** marcar funcionalidade preliminar de forma explícita (pré-release, namespace experimental, aviso em runtime) e sem promessa de compatibilidade. Porque: permite iterar sem prender o consumidor.
51. **DEVE** publicar notas de versão por release, com seção de quebras, depreciações, mudança de padrões e versões de API afetadas. **DEVE** emitir aviso de depreciação em tempo de execução e na documentação, e remover só em major posterior a pelo menos um minor com o aviso. Porque: é o único canal que o consumidor lê ao atualizar.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há especificação formal completa, vários idiomas-alvo e equipe sem especialista em todos | Gere modelos e operações; escreva à mão transporte e ajudantes (híbrido) | Se há 1 ou 2 idiomas e especialistas dedicados, escreva à mão com a especificação validando contrato |
| O gerador disponível produz código não idiomático | Personalize por configuração e modelos; se ainda insuficiente, camada manual por cima ocultando o gerado | Considere gerador próprio só se o custo de manutenção for aceito explicitamente |
| Há especificação mas ela é incompleta ou desatualizada | Corrija o contrato antes de gerar ([06](./06-descricao-formal-de-contratos.md)) | Não gere sobre contrato falso: o SDK herdará o erro em N linguagens |
| Convenção da linguagem conflita com a uniformidade entre SDKs | Siga a linguagem na sintaxe; mantenha igual a semântica e os nomes de conceito | Se o conceito não tem equivalente idiomático, documente a exceção |
| Operação é leitura ou idempotente por natureza | Retentar por padrão, com teto | Se não for, só retentar com chave de idempotência |
| Escrita não suporta chave de idempotência | Não retentar por padrão; permitir ao consumidor optar | Se o consumidor optar, documentar o risco de duplicação |
| Servidor envia orientação de espera | Usar o valor, limitado pelo teto configurável | Backoff exponencial com jitter local |
| Operação retorna recurso temporário de acompanhamento | Poller com estado serializável | Se for sempre rápida, método síncrono simples |
| Listagem pode ter muitos itens | Iterador preguiçoso com retomada por cursor | Se o contrato garante coleção pequena, ainda assim devolver o mesmo tipo de iterador, para não quebrar ao crescer |
| A API emite webhooks | Verificador de assinatura no SDK | Se não emite, nada a fazer; não oferecer utilitário vazio |
| Consumidor precisa de comportamento próprio em toda requisição | Interceptador no pipeline | Se o comportamento é só de uma chamada, opção por operação |
| Servidor muda a versão padrão da API | Novo padrão do SDK em release minor, com nota de versão | Consumidor com versão fixada não é afetado |
| Mudança do SDK quebra a superfície pública | Major, com guia de migração e janela de suporte da anterior | Se for evitável, manter ambos com depreciação |
| Runtime do consumidor chegou ao fim de vida | Remover suporte conforme política declarada | Se a base instalada ainda é grande (medida pela telemetria de versão), adiar e anunciar |
| Funcionalidade da API ainda é preliminar | Expor como experimental, fora da garantia semântica | Se estável, incluir na superfície normal |

> Nota (posição minoritária): algumas diretrizes defendem opções de cliente em objeto único; o guia de uma das linguagens contraria isso e exige parâmetros nomeados opcionais, sem objeto de opções. A regra 16 segue a posição dominante: o que for idiomático na linguagem-alvo.

> Nota (posição minoritária): um dos guias consultados prescreve retentativa ligada por padrão com 3 tentativas e espera exponencial com jitter, enquanto a especificação de geradores de outra fonte recomenda que o gerador não crie configuração padrão de retentativa se o autor da API não a fornecer. A posição adotada é retentar por padrão somente o que é seguro (regra 24), com configuração explícita na especificação ou no SDK escrito à mão.

> Nota (posição minoritária): versionamento semântico é contestado em escala (a versão é estimativa, e mudança de comportamento pode quebrar em patch). Para SDKs, que têm consumidores externos e não podem ser testados contra todos eles, continue usando-o, mas trate comportamento observável como parte da compatibilidade (regra 49).

## Checklist

**Ao planejar**

- [ ] A especificação do contrato está completa e anotada com paginação, operações longas, erros retentáveis e escritas com idempotência?
- [ ] Estratégia escolhida e justificada: gerado, manual ou híbrido; fronteira entre gerado e escrito definida?
- [ ] Idiomas-alvo priorizados pelo uso real dos consumidores, não por simetria?
- [ ] Lista de conceitos semânticos comuns entre idiomas (retentativas, erros, paginação, nomes de verbos) registrada em um guia de design único?
- [ ] Superfície pública declarada; tipos de dependências fora das assinaturas públicas?
- [ ] Padrões embutidos definidos e documentados: prazos, retentativas, tamanho máximo de resposta, TLS?
- [ ] Hierarquia de erros mapeada a partir do formato de erro do contrato?
- [ ] Política de versionamento do SDK, tabela SDK x versão da API e política de suporte escritas antes do primeiro release?
- [ ] Mecanismo de identificação do SDK (versão, runtime, aplicação) em cada requisição definido?
- [ ] Estratégia de testes: contrato contra servidor simulado, testes de comportamento embutido, modo de teste para consumidores?

**Ao revisar**

- [ ] O primeiro uso funciona com endpoint e credencial apenas?
- [ ] Toda operação do contrato tem método; há via de escape pelo mesmo pipeline?
- [ ] Retentativas só em operações seguras; mesma chave de idempotência e mesmo identificador de requisição entre tentativas?
- [ ] Orientação de espera do servidor respeitada com teto; jitter aplicado; cancelamento honrado?
- [ ] Iterador de páginas é preguiçoso, retomável por cursor e sem método "carregar tudo"?
- [ ] Poller separa cancelar espera de cancelar operação; estado serializável?
- [ ] Verificador de assinatura usa corpo bruto, comparação em tempo constante e tolerância de relógio?
- [ ] Erros tipados incluem status, código estável, identificador de requisição; timeout distinto de falha?
- [ ] Campos e valores de enumeração desconhecidos não derrubam a desserialização?
- [ ] Segredos ausentes de logs, mensagens e telemetria?
- [ ] Cliente substituível em testes, transporte injetável, cliente seguro para concorrência?
- [ ] Notas de versão listam quebras, depreciações e mudança de padrões; versão semântica coerente com o diff?
- [ ] Dependências sem versão exata fixada; suporte a runtimes conforme política?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Arquivos gerados editados à mão e perdidos na regeneração | Mover personalização para camada separada ou mecanismo de extensão do gerador |
| SDK em linguagem X parece tradução literal de outra (nomes, exceções, estrutura) | Revisão idiomática por especialista; camada manual por cima ou modelos do gerador ajustados |
| SDK em N linguagens com comportamento de retentativa diferente | Guia de design único de semântica; testes de comportamento compartilhados entre linguagens |
| Retentativa de POST sem chave de idempotência causando duplicados | Gerar chave por operação lógica ou desligar retentativa para a operação |
| Cada tentativa gera nova chave de idempotência ou novo identificador de requisição | Gerar uma vez antes do laço de tentativas |
| Retentativa ignora a espera sugerida pelo servidor e agrava a sobrecarga | Dar precedência à orientação do servidor, com teto |
| Padrão de prazo infinito | Prazo de conexão e total finitos por padrão, configuráveis |
| Método que devolve todos os itens de uma listagem em lista única | Iterador preguiçoso; documentar como coletar de forma explícita se necessário |
| Iterador que faz uma requisição por item | Iterar páginas; itens vêm dentro da página |
| Consumidor precisa tratar cursores manualmente no caso comum | Iterador automático com acesso opcional por página |
| Espera por operação longa bloqueia sem cancelamento nem estado | Poller com cancelamento da espera, estado e retomada |
| Cancelar token de espera cancela operação no servidor sem querer | Separar interrupção de acompanhamento e cancelamento de operação |
| Verificação de webhook sobre corpo reserializado | Verificar sobre bytes brutos recebidos |
| Erro genérico com texto para o consumidor analisar | Hierarquia tipada, código estável, identificador de requisição |
| Desserialização falha ao ver campo ou enum novo | Tolerar desconhecidos, preservar valor original |
| Tipos do cliente HTTP ou do serializador nas assinaturas públicas | Esconder atrás de tipos próprios do SDK |
| Cliente não pode ser imitado nem recebe transporte injetado | Classes substituíveis, transporte injetável, cliente falso para teste |
| Estado global mutável ou configuração por singleton | Cliente imutável construído com configuração explícita |
| Segredos em logs de depuração do SDK | Redação de campos sensíveis; corpo bruto só em nível de depuração explícito |
| Major subido a cada versão da API | Versão do SDK independente; versão da API como opção |
| Padrão da versão da API muda em patch | Mudar apenas em minor com nota de versão |
| Dependência fixada em versão exata | Faixa compatível; isolar dependências |
| Suporte de runtime removido sem aviso | Política escrita, aviso antecipado, telemetria de versão para decidir |
| Nenhuma forma de saber quais versões de SDK estão em uso | Identificação do SDK em cada requisição |
| Um SDK por operação ou dezenas de clientes de serviço | Poucos clientes por caso de uso, núcleo na raiz |
| Funcionalidade preliminar sem marcação, depois congelada | Marcar como experimental e declarar sem garantia |

## Exemplo agnóstico

Pseudocódigo da camada de transporte e dos ajudantes. Nenhum nome é de produto.

```text
// 1. Construção: mínimo para conectar; resto são opções com padrão seguro
cliente = ClienteDeServico(
    endpoint = "https://api.exemplo.test",
    credencial = ProvedorDeCredencial(...),          // substituível
    opcoes = {
        versao_da_api       = PADRAO_DESTE_RELEASE,   // fixável
        prazo_total         = 30s,
        prazo_conexao       = 5s,
        max_tentativas      = 3,                       // total de envios; 1 desliga a retentativa
        teto_de_espera      = 60s,
        id_de_aplicacao     = "meu-app",              // opcional, vai na identificação
        transporte          = null,                    // injetável
        interceptadores     = [],                      // inseridos antes/depois da retentativa
    })

// 2. Pipeline: ordem fixa dos padrões, interceptadores do usuário encaixados
pipeline = [ identificacao_do_sdk, id_da_requisicao,
             *interceptadores_antes_da_retentativa,
             politica_de_retentativa,
             *interceptadores_depois_da_retentativa,
             autenticacao, rastreamento, log_redigido, transporte ]

// 3. Operação de escrita com chave de idempotência (gerada uma vez)
funcao criar_pedido(corpo, opcoes):
    se contrato.aceita_idempotencia("criar_pedido"):
        chave = opcoes.chave_de_idempotencia ou novo_uuid()
        cabecalhos["chave-de-idempotencia"] = chave   // mesma em toda tentativa desta chamada
    id_req = novo_uuid()                               // idem: estável entre tentativas
    return pipeline.enviar(requisicao(corpo, cabecalhos, id_req))

// 4. Política de retentativa
funcao enviar_com_retentativa(req):
    para tentativa em 1..max_tentativas:
        resp = proximo(req)                            // resposta ou falha de rede/tempo
        se nao retentavel(resp, req) ou tentativa == max_tentativas ou cancelado():
            retornar resultado(resp, req)
        sugerida = resp.espera_sugerida se resp veio do servidor, senao nula
        espera = sugerida ou minimo(backoff_exponencial(tentativa) com jitter, teto_de_espera)
        se espera > teto_de_espera ou espera >= prazo_restante(req):
            retornar resultado(resp, req)              // LimitacaoDeTaxa leva a espera sugerida
        dormir(espera)
        req = reposicionar_corpo(req); atualizar_prazo_restante(req)

// falha de rede ou tempo vira erro que carrega req.chave_de_idempotencia e req.id_requisicao

retentavel(resp, req) =
    (falha_de_rede ou resp.status em CLASSES_RETENTAVEIS ou resp.limitacao_de_taxa
     ou resp.code == OPERACAO_EM_ANDAMENTO)         // a tentativa anterior ainda executa; mesma chave
    e (req.e_leitura ou req.idempotente_por_natureza ou req.tem_chave_de_idempotencia)

// 5. Erros tipados
ErroDoSdk
 ├─ ErroDeRede, ErroDeTempoEsgotado(chave_de_idempotencia, id_requisicao)
 │                                          // resultado desconhecido em escritas: repetir com esta chave
 └─ ErroDeResposta(status, code, detail, id_requisicao, corpo)
     ├─ NaoAutenticado, Proibido, NaoEncontrado
     ├─ Conflito, PreCondicaoFalhou
     ├─ ValidacaoInvalida(campos[])
     ├─ LimitacaoDeTaxa(espera_sugerida)
     └─ ServicoIndisponivel

// 6. Paginação transparente, preguiçosa e retomável
paginas = cliente.listar_pedidos(filtro, tamanho_pagina = 100)
para pedido em paginas.itens():       // busca a próxima página só quando preciso
    ...
cursor = paginas.cursor_atual()       // opaco; retoma em outro processo
para pagina em cliente.listar_pedidos(filtro, a_partir_de = cursor).paginas():
    ...

// 7. Operação longa
acomp = cliente.iniciar_exportacao(parametros)   // prefixo sinaliza operação longa
estado = acomp.estado()                           // sem rede
salvo = acomp.serializar()                        // retomável
acomp2 = cliente.retomar_exportacao(salvo)
resultado = acomp2.esperar(cancelamento = token)  // token cancela a espera
acomp2.cancelar_operacao()                        // cancela no servidor, se suportado

// 8. Webhook
evento = verificar_webhook(
    corpo_bruto, cabecalhos, segredo, tolerancia_de_relogio = 5min)  // lança ErroDeAssinatura

// 9. Teste do consumidor
cliente_falso = ClienteFalso()
cliente_falso.programar("criar_pedido", resposta_ok(...))
cliente_falso.programar("listar_pedidos", paginas([...]), depois_erro(LimitacaoDeTaxa))
```

Tabela de comportamentos do SDK, para registrar no guia de design:

| Comportamento | Embutido por padrão | Configurável | Desligável |
|---|---|---|---|
| Retentativa de leitura e de escrita com chave | sim | total de envios, teto, classes | sim |
| Retentativa de escrita sem chave | não | opt-in | n/a |
| Respeito à espera sugerida | sim | teto | via desligar retentativa |
| Geração da chave de idempotência | sim, em operações que a aceitam | chave própria | sim |
| Prazos | sim, finitos | valores | não deve ser infinito por padrão |
| Paginação automática | sim, preguiçosa | tamanho de página | acesso por página |
| Sondagem de operação longa | só ao chamar `esperar` | intervalo | sondagem manual |
| Verificação de webhook | utilitário, chamado pelo consumidor | tolerância | n/a |
| Identificação do SDK | sim | id de aplicação | telemetria adicional desligável |
| Log do SDK | desligado ou baixo | nível, destino | sim |

## Referências

**Livros**

- Titus Winters, Tom Manshreck e Hyrum Wright, *Software Engineering at Google*, cap. 21 (Dependency Management) — https://abseil.io/resources/swe-book/html/ch21.html — embasa: limites do versionamento semântico, Lei de Hyrum, obrigações de quem publica uma biblioteca a terceiros (aberto: texto publicado gratuitamente pelos autores)
- Jaroslav Tulach, *Practical API Design: Confessions of a Java Framework Architect*, caps. sobre compatibilidade e evolução de API (não aberto: citado por conhecimento consolidado; o catálogo da prévia confirma apenas título e autor) — embasa: superfície pública mínima e compatibilidade como restrição de projeto, confirmada pelas regras 12, 44 e 49 e pelas fontes abertas acima

**Artigos/papers**

- Tom Preston-Werner, *Semantic Versioning 2.0.0* — https://semver.org/ — embasa: declaração da API pública, regras de major, minor e patch, depreciação antes da remoção, 0.y.z como fase instável

**Blogs**

- Stainless, *Should you hand-write your SDK or use a generator?* — https://www.stainless.com/blog/build-vs-buy-sdks — embasa: critérios de geração versus escrita manual, fluxo híbrido, o que um SDK precisa embutir (retentativa com backoff, prazos, erros consistentes, tipos)
- Stripe, *Designing robust and predictable APIs with idempotency* — https://stripe.com/blog/idempotency — embasa: cliente que retenta com a mesma chave de idempotência, backoff exponencial e jitter

**Sites/guias de referência**

- Azure SDK Design Guidelines, *Introduction* — https://azure.github.io/azure-sdk/general_introduction.html — embasa: princípios idiomático, consistente, acessível, diagnosticável, dependável e a hierarquia de consistência
- Azure SDK Design Guidelines, *Azure Core* — https://azure.github.io/azure-sdk/general_azurecore.html — embasa: retentativa (padrões, cancelamento, reposicionamento de fluxo, identificador de requisição estável), pipeline de políticas, rastreamento, log, ordem de configuração, identificação do SDK e telemetria
- Azure SDK Design Guidelines, *API Design* — https://azure.github.io/azure-sdk/general_design.html — embasa: verbos padronizados, clientes de serviço, versão de API selecionável, paginação, operações longas, condicionais, requisições repetíveis e acesso à resposta completa
- Azure SDK Design Guidelines, *Python Design* — https://azure.github.io/azure-sdk/python_design.html — embasa: construtor mínimo, imutabilidade do cliente, transporte injetável, versionamento do SDK independente da versão da API, política de dependências (nota minoritária sobre objeto de opções)
- Azure SDK, *Support Policy* — https://azure.github.io/azure-sdk/policies_support.html — embasa: política de suporte de linguagens e runtimes, ciclo de vida de pacotes, janelas de suporte
- Google AIP-4210, *Client library generators* — https://google.aip.dev/client-libraries/4210 — embasa: contrato do gerador, uma classe por serviço, tratamento idiomático de operação longa
- Google AIP-4221, *Client-side retry* — https://google.aip.dev/client-libraries/4221 — embasa: retentativa transparente e desligável, configuração do usuário prevalece (nota minoritária sobre padrão)
- Google AIP-4233, *Automatic pagination* — https://google.aip.dev/client-libraries/4233 — embasa: paginação automática por cursor, busca sob demanda, inferência a partir de campos do contrato
- OpenAPI Generator, *Customization* — https://openapi-generator.tech/docs/customization/ — embasa: personalização por modelos, configuração e arquivo de exclusão de regeneração antes de criar gerador próprio
