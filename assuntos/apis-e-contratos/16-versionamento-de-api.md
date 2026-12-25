---
assunto: apis-e-contratos
topico: versionamento-de-api
resumo: "Estratégias para conviver com mudanças incompatíveis em API remota: onde declarar a versão, granularidade, versões datadas fixadas por conta, camadas de transformação, evolução sem versões, quantas versões manter e versão padrão."
quando_ler: "ao definir como a API identifica versões, ao decidir se uma mudança exige nova versão, ao projetar o roteamento entre implementações de versões ou a política para clientes sem versão declarada"
relacionados: [apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/17-deprecacao-e-sunset, apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/15-schema-de-eventos-como-contrato, apis-e-contratos/24-governanca-e-ciclo-de-vida-de-apis, apis-e-contratos/21-design-de-sdk, entrega-continua, ia-como-componente]
---
# Versionamento de API

## Conceitos

**Versão de API** é um identificador que nomeia um conjunto fechado de comportamentos observáveis do contrato (recursos, campos, semântica, erros, valores padrão). Existe porque servidor e clientes evoluem em ritmos diferentes e o servidor não controla quando o cliente atualiza. Numa biblioteca, quem atualiza escolhe o momento. Numa API remota, a mudança chega a todos ao mesmo tempo, a menos que haja um mecanismo de escolha. Versionar é esse mecanismo: permite introduzir uma mudança incompatível sem quebrar quem não migrou.

Escopo deste tópico: o **mecanismo** de versionamento. As regras que definem se uma mudança é compatível estão em [14 Compatibilidade retroativa e evolução de schema](./14-compatibilidade-e-evolucao-de-schema.md). Retirada de versões antigas está em [17 Deprecação e sunset](./17-deprecacao-e-sunset.md). Flags de funcionalidade e estratégias de release estão em [entrega-continua](../entrega-continua/). Versionamento de prompts e modelos está em [ia-como-componente](../ia-como-componente/).

### Os quatro eixos de decisão

1. **Esquema de identificação**: inteiro de maior versão (`v1`, `v2`), semântico (`x.y.z`), data (`2024-05-01`) ou sem identificador (evolução contínua).
2. **Local de declaração**: caminho, hospedeiro, parâmetro de consulta, cabeçalho próprio, tipo de mídia negociado, corpo da mensagem.
3. **Granularidade**: a API inteira, um grupo de recursos ou cada recurso/operação.
4. **Vinculação**: quem escolhe a versão de cada requisição: o próprio pedido, a conta do cliente (fixada na primeira chamada), a aplicação autorizada, ou um padrão do provedor.

### Onde declarar a versão: compromissos

| Local | Vantagens | Custos |
|---|---|---|
| Segmento de caminho (`/v2/clientes/1`) | Visível, testável por link, fácil de rotear em balanceador e de registrar em métrica; funciona em cache sem configuração | Endereço do recurso muda quando a versão muda; granularidade grossa; clientes tendem a tratar a versão como parte do identificador do recurso |
| Hospedeiro (`v2.api.exemplo`) | Permite rotear para implantações separadas, inclusive isolamento de infraestrutura | Gestão de certificado e DNS por versão; clientes constroem endereços diferentes |
| Parâmetro de consulta obrigatório | Visível, testável por link; granularidade fina (por operação); não altera o caminho | Precisa entrar em todo link gerado (paginação, monitor de operação assíncrona); cache precisa incluí-lo na chave |
| Cabeçalho próprio | Endereço estável; granularidade fina | Menos descobrível; difícil de testar por navegador ou link; precisa constar na variação de cache |
| Tipo de mídia negociado (parâmetro ou tipo específico do fornecedor) | Semanticamente alinhado à negociação de conteúdo: a versão descreve a **representação** | Mais difícil de testar e de documentar; ferramentas e proxies tratam mal; exige cache variar por cabeçalho de aceitação |
| Corpo da mensagem (campo `version`) | Funciona fora de HTTP e em eventos | Exige parsear o corpo antes de rotear; inadequado para roteamento de borda |

Nenhum local é correto em absoluto. O que importa é **declarar a escolha no contrato**, aplicá-la de modo uniforme em toda a API e fazer o mecanismo de roteamento enxergar a versão antes de decodificar o corpo.

### Esquemas de identificação

- **Maior versão inteira** (`v1`): rótulo da API inteira. Só mudanças incompatíveis geram novo valor. Compatíveis entram no lugar, dentro da mesma maior versão. É o padrão mais comum em API pública de longa vida.
- **Semântico (`x.y.z`)**: maior para quebra, menor para adição compatível, correção para bug. Exige que a API declare o que é sua superfície pública. Em API remota, o cliente raramente precisa ver menor e correção: expor esses números cria matriz de combinações que o servidor teria de honrar. Útil como número de **release da especificação e do SDK**, não como chave de roteamento.
- **Datado** (`AAAA-MM-DD`): cada versão é a data em que foi publicada. Cada versão carrega poucas mudanças incompatíveis, o que torna cada salto pequeno e barato. Combina com fixação por conta e com cabeçalho ou parâmetro. Versões de pré-visualização recebem sufixo (`-preview`) e data posterior à estável que as originou.
- **Canais de estabilidade**: `v1alpha`, `v1beta`, `v1`. Cada canal recebe atualizações no lugar. Funcionalidade beta inclui toda a estável; alfa inclui toda a beta. Funcionalidade deprecada nunca avança de canal.

### Estratégias globais de convivência com mudança

1. **Estabilidade perpétua**: nunca quebrar. Qualquer mudança que não passe por critério muito alto de compatibilidade vira versão nova, e a primeira versão permanece intacta por anos. Protege clientes lentos ou com recursos limitados. Cliente que quer novidade paga o custo de migrar.
2. **Instabilidade ágil**: duas versões vivas (estável e prévia). A cada alguns meses a prévia vira estável e a anterior é deprecada e removida. Mantém o custo de manutenção baixo e permite evoluir rápido, mas exige integradores ativos. Ruim para dispositivos difíceis de atualizar.
3. **Semântica (maior/menor/correção) com várias versões vivas**: máxima escolha para o cliente (fixar versão exata ou fixar a maior e aceitar compatíveis), ao custo de manter muitas versões e de ter política firme de retirada.
4. **Evolução contínua sem versões**: só mudanças compatíveis, extensibilidade desenhada desde o início, remoção feita por recurso (a remoção de um recurso só quebra quem o usa), novas capacidades expostas como novos recursos, argumentos ou formatos. A maior versão, se existir, é rara e dura anos.
5. **Versão datada fixada por conta com camadas de transformação**: o provedor mantém **uma** implementação (a atual) e converte entrada e saída para a versão fixada de cada conta. Custo fixo por versão, não proporcional à base de código.

### Fixação por conta e camadas de transformação

Modelo de comportamento:

- Na primeira requisição autenticada de uma conta, o provedor **fixa** a conta na versão mais recente existente naquele momento. A partir daí, requisições sem declaração explícita usam a versão fixada.
- A versão de uma requisição individual pode ser sobrescrita por cabeçalho ou parâmetro. Ordem de precedência: declaração explícita na requisição, depois versão da aplicação autorizada (quando uma aplicação age em nome de outra conta), depois versão fixada da conta.
- A conta pode alterar a versão fixada por ferramenta administrativa, de preferência com possibilidade de testar a nova versão por requisição antes de promover, e de reverter por janela limitada.
- **Módulo de mudança de versão**: cada mudança incompatível é encapsulada em uma unidade com descrição, recurso afetado, tipo antigo e novo do campo e uma função de transformação. Existe uma lista mestra associando cada versão aos módulos que ela introduziu.
- A resposta é construída **na versão atual** e então percorre, **em ordem decrescente**, os módulos até chegar à versão alvo. Cada módulo pressupõe que recebe os dados exatamente no formato que tinham quando foi escrito, por isso a ordem é obrigatória.
- Mudanças que **não podem** ser expressadas como transformação de resposta (efeito colateral, regra de negócio, validação) são marcadas como tal; a transformação vira operação nula e o código consulta se o módulo está ativo para a versão da requisição. São caras: evitá-las.
- Mudanças cuja transformação **perde informação** (a versão antiga não tem onde colocar a moeda, a unidade ou a precisão nova) são uma terceira classe: a conversão funciona, mas entrega um dado enganoso.
- Mudanças só de entrada (requisição) seguem o caminho inverso: da versão do cliente para a atual, em ordem crescente.
- O registro de mudanças da API e os avisos da documentação por conta podem ser **gerados** da mesma lista mestra.

### Padrões de ciclo de vida de versões

- **Duas em produção**: operar duas versões de um endpoint em sobreposição rolante, introduzindo e aposentando uma de cada vez. Variante: três.
- **Obsolescência agressiva**: data de desligamento anunciada cedo; partes obsoletas continuam disponíveis, marcadas como não recomendadas.
- **Garantia de vida limitada**: cada versão promete não quebrar por período fixo e tem data de expiração.
- **Garantia de vida eterna**: nunca quebrar nem descontinuar uma versão publicada. Só se justifica quando o provedor pode pagar o custo indefinidamente.
- **Prévia experimental**: acesso de melhor esforço, sem compromisso de estabilidade, declarado como imaturo. Duração limitada e saída obrigatória para estável ou remoção.

## Regras

1. **DEVE** declarar a política de versionamento no contrato antes da primeira versão publicada: esquema de identificação, local, granularidade, o que conta como incompatível (por referência a [14](./14-compatibilidade-e-evolucao-de-schema.md)), número de versões simultâneas e comportamento sem versão declarada. Porque: política adicionada depois da adoção é mudança incompatível em si.
2. **DEVE** usar **um único local** de declaração de versão em toda a API e documentá-lo na descrição formal ([06](./06-descricao-formal-de-contratos.md)). Porque: locais mistos geram precedência ambígua e clientes inconsistentes.
3. **DEVE** tornar a versão legível pela borda (balanceador, gateway, métricas) sem decodificar o corpo. Porque: roteamento por versão e medição de uso por versão dependem disso.
4. **DEVE** registrar a versão efetiva de **cada requisição** em log e métrica, com a conta e o cliente. Porque: decisão de retirar uma versão exige saber quem ainda a usa.
5. **DEVE** definir explicitamente a versão aplicada quando o cliente não declara nenhuma, e essa regra **não pode mudar** depois de publicada. Porque: mudar o padrão quebra silenciosamente quem confiava nele.
6. **DEVE** tratar versão ausente, malformada e não suportada como erros distintos e acionáveis, listando no erro as versões suportadas. Porque: o cliente precisa corrigir sem adivinhar. Formato do erro em [10](./10-formato-de-erro.md).
7. **DEVE** propagar a versão em todo endereço que o servidor devolve ao cliente (próxima página, monitor de operação de longa duração, links de recurso) quando a versão for declarada em parâmetro. Porque: sem isso a sequência de chamadas troca de versão no meio do fluxo. Ver [09](./09-paginacao.md) e [13](./13-operacoes-de-longa-duracao.md).
8. **DEVE** preferir mudança compatível a nova versão sempre que ela for possível sem alterar significado de campo existente. Porque: cada versão nova custa ao provedor e a todos os clientes.
9. **DEVE** criar versão nova quando uma mudança alterar o **significado** de campo existente, remover ou renomear campo ou operação, tornar obrigatório o que era opcional, mudar valor padrão com efeito observável ou alterar o conjunto de erros que o cliente já trata. Porque: esses são os casos em que o cliente antigo continua parseando e passa a interpretar errado.
10. **DEVE** manter, em uma versão já publicada, apenas mudanças compatíveis e correções de segurança ou de lei. Porque: congelar a versão é o que dá ao cliente algo estável para fixar.
11. **DEVE** fazer versões diferentes da mesma API funcionarem **simultaneamente dentro de uma mesma aplicação cliente** durante a transição. Porque: migração gradual por recurso é o único caminho viável em clientes grandes.
12. **DEVE** impedir que uma versão nova dependa de implementação ou tipos de uma versão anterior no contrato. Porque: acoplamento entre versões impede aposentar a antiga.
13. **DEVERIA** versionar o conjunto coerente de recursos (interface inteira) e não cada campo; subir a granularidade para o recurso ou a operação só quando partes da API evoluem em ritmos muito distintos. Porque: granularidade fina cresce a matriz de combinações; grossa força todos a migrar por mudança de um recurso.
14. **DEVERIA** limitar a **duas** (no máximo três) versões incompatíveis em produção por API, com datas de término publicadas. Porque: o custo de manutenção, de teste e de segurança cresce com cada versão viva.
15. **DEVERIA**, em API pública com muitos clientes, adotar versionamento datado com fixação por conta e camadas de transformação em vez de ramificar a implementação por versão. Porque: o custo por versão passa a ser o módulo de transformação, não uma cópia do sistema.
16. **DEVERIA** acompanhar toda versão nova de guia de migração derivado automaticamente da lista de mudanças, e de ferramenta para testar a nova versão por requisição antes de promover a conta. Porque: reduz o custo e o risco da migração para o cliente.
17. **DEVERIA** oferecer canal de pré-visualização (alfa/beta/preview) com prazo máximo e sem uso obrigatório em produção. Porque: coleta feedback sem congelar um desenho imaturo.
18. **DEVERIA** gerar SDKs fixados na versão da API para a qual foram gerados e declarar essa versão no SDK. Porque: evita que atualizar a biblioteca altere comportamento da API sem o cliente perceber. Ver [21](./21-design-de-sdk.md).
19. **EVITAR** expor menor e correção como chave de roteamento. Porque: transforma o contrato em tabela de combinações que o servidor teria de honrar; descobrimento de capacidade (anúncio de recursos suportados) é mais robusto.
20. **EVITAR** colocar rótulos transitórios (`beta`, `novo`, `experimental`) em nomes que se tornarão permanentes, como identificadores de recurso ou tipos de mídia. Porque: o nome sobrevive ao estado.
21. **EVITAR** mudanças de efeito colateral sem transformação possível quando houver camada de versões. Porque: cada uma vira ramificação permanente no código.
22. **EVITAR** responder com a **última** versão para quem não declarou. Porque: cada versão nova quebra, sem aviso, todos os clientes que dependiam do padrão.
23. **DEVE** classificar cada módulo de transformação como sem perda ou com perda. Na transformação com perda, o valor que não cabe na versão antiga **DEVE** ser recusado com erro próprio ou, em listagem, omitido com aviso no corpo; **NÃO DEVE** ser rebaixado em silêncio. Em escrita, a checagem vem antes do efeito. Porque: o cliente antigo leria 100 numa moeda como 100 em outra, sem erro algum.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A mudança só adiciona campo opcional, recurso, operação ou valor de enumeração que o cliente já deve tolerar (conforme [14](./14-compatibilidade-e-evolucao-de-schema.md)) | Publique na versão atual, sem nova versão | Avalie as linhas seguintes |
| A mudança altera o significado de campo existente | Nova versão; ou, se possível, novo campo com nome novo e mantenha o antigo | Mudança compatível no lugar |
| A mudança remove um recurso que poucos usam | Remova só o recurso (resposta de recurso removido), após deprecação ([17](./17-deprecacao-e-sunset.md)) | Se muitos usam, nova versão |
| API pública com milhares de clientes de ritmos muito diferentes | Versão datada fixada por conta, camada de transformação, duas a três versões vivas por transformação | Versão maior inteira no caminho |
| API de parceiros com número conhecido de integradores e contratos | Maior versão inteira com garantia de vida limitada em contrato; migração acompanhada; no máximo duas versões vivas | Versão datada se houver muitos parceiros |
| API interna entre serviços do mesmo produto | Evolução contínua e compatível; migração coordenada com o consumidor; versão nova só se não houver como coordenar | Duas versões em sobreposição curta |
| Clientes difíceis de atualizar (dispositivos, aplicativos móveis antigos) | Estabilidade perpétua para o subconjunto que eles usam; critério alto de compatibilidade | Instabilidade ágil |
| Clientes são integradores ativos com ciclo de release frequente | Instabilidade ágil: estável + prévia, troca periódica | Estabilidade perpétua |
| Precisa de endereço estável do recurso (links compartilhados, cache simples) | Versão fora do caminho (cabeçalho, parâmetro ou mídia) | Versão no caminho |
| Precisa de teste por link, depuração fácil e roteamento de borda simples | Versão no caminho ou em parâmetro obrigatório | Cabeçalho |
| Partes da API evoluem em ritmos muito diferentes | Versão por recurso ou grupo de recursos, com representação interna única e adaptadores por versão | Versão global |
| Cliente não declara versão | Aplicar a versão fixada da conta (se houver fixação); se não houver conta, aplicar a **primeira** versão publicada (ou a padrão do produtor, congelada) | Rejeitar com erro de versão ausente, quando a API pode exigir declaração |
| Várias versões vivas e custo crescente | Camada de transformação sobre implementação única | Ramificar implementação só se a divergência for de arquitetura, não de contrato |
| Mudança não expressável como transformação de resposta | Evitar; se inevitável, marcar como mudança com efeito colateral e ativar condicionalmente por versão | Recusar a mudança |

### Política de versão padrão para quem não declara

Opções, da mais segura à mais arriscada para o cliente:

1. **Exigir declaração** (erro de versão ausente). Mais explícito. Custo: atrito no primeiro uso e em testes manuais.
2. **Fixar na primeira chamada autenticada** da conta. O cliente não precisa declarar e continua estável. Exige identidade de conta e ferramenta de troca.
3. **Padrão congelado**: a versão mais antiga (ou outra versão fixa, definida e documentada). Estável, mas atrai clientes novos para versão velha.
4. **Sempre a última**: o menos seguro para o cliente. Só aceitável em API experimental.

Em todos os casos, o comportamento **deve** constar no contrato e não pode mudar depois.

### Versão por tipo de API

| Característica | API pública | API de parceiros | API interna |
|---|---|---|---|
| Quem controla o ciclo do cliente | Ninguém | Contrato bilateral | A mesma organização |
| Estabilidade esperada | Alta; versões vivem anos | Alta, prazo contratual | Média; mudança coordenada |
| Mecanismo preferido | Versão datada fixada por conta, ou maior inteira com estabilidade quase perpétua | Maior inteira com vida limitada | Evolução compatível; versão só como exceção |
| Versões simultâneas | Duas a três (mais, se o custo de transformação for baixo) | Duas | Uma, ou duas em sobreposição curta |
| Prazo de retirada | Longo, anunciado com antecedência | Definido em contrato | Curto, acordado com consumidores |
| Pré-visualização | Canal público com prazo máximo | Acesso restrito a quem pediu | Ramo ou ambiente interno |
| Telemetria por versão | Obrigatória | Obrigatória, por parceiro | Recomendada |

> Nota (posição minoritária): parte dos autores defende evolução **sem** versões visíveis (apenas compatibilidade e novas capacidades por recurso, com no máximo uma maior versão muito rara) e considera qualquer número de versão no contrato um acoplamento de granularidade grossa. A posição dominante em guias de grandes fornecedores é a de ter identificador de versão, com compatibilidade rigorosa dentro dele. Adote evolução sem versões quando você controla ou conhece os clientes e consegue manter compatibilidade por longo prazo; caso contrário, tenha um identificador.

> Nota (posição minoritária): sobre o local da versão há divergência de preferência. Defensores de tipo de mídia argumentam que a versão pertence à representação, não ao recurso. Defensores do caminho argumentam testabilidade e roteamento. Um autor chegou a servir os três locais com o mesmo tratador para clientes diferentes. A posição dominante em grande escala é versão visível e simples de rotear (caminho ou parâmetro), com compatibilidade tratada separadamente.

> Nota (posição minoritária): um guia de grande fornecedor de nuvem exige **parâmetro obrigatório com data** e proíbe segmento de versão no caminho, enquanto outro guia exige maior versão no caminho. Ambos concordam no ponto essencial: versão explícita, documentada e uniforme.

## Checklist

**Ao planejar**

- [ ] Defini o público (pública, parceiros, interna) e o grau de controle sobre o ciclo dos clientes.
- [ ] Escolhi esquema de identificação (maior inteira, datada, semântica, canais) e justifiquei.
- [ ] Escolhi **um** local de declaração e confirmei que gateway, cache e métricas o enxergam.
- [ ] Defini granularidade (global, por grupo, por recurso) e a razão.
- [ ] Defini o comportamento sem versão declarada, e ele está no contrato.
- [ ] Defini o número máximo de versões simultâneas e a regra de promoção e retirada.
- [ ] Decidi se haverá fixação por conta e, se sim, como a conta troca e reverte a versão.
- [ ] Decidi como a implementação serve versões: transformação sobre implementação única, adaptadores por versão ou ramificação.
- [ ] Mapeei o que **não** é transformável (efeitos colaterais, validação) e minimizei.
- [ ] Defini canal de pré-visualização, prazo máximo e proibição de uso em produção.
- [ ] Defini telemetria por versão, conta e cliente.
- [ ] Defini a ligação com [14](./14-compatibilidade-e-evolucao-de-schema.md) (critério de quebra) e [17](./17-deprecacao-e-sunset.md) (retirada).

**Ao revisar**

- [ ] Toda mudança incompatível do diff está associada a uma versão nova ou foi reformulada como compatível.
- [ ] Nenhuma mudança incompatível entrou em versão já publicada.
- [ ] A versão declarada é propagada em links de paginação, monitores de operação e redirecionamentos.
- [ ] Erros de versão ausente, inválida e não suportada são distintos e listam as suportadas.
- [ ] Cada transformação tem teste que parte do formato atual e confere o formato da versão alvo, e a ordem de aplicação está testada.
- [ ] Testes de contrato cobrem **todas** as versões vivas, não só a atual.
- [ ] O padrão para quem não declara não mudou.
- [ ] A documentação por versão e o registro de mudanças estão gerados da fonte de verdade.
- [ ] Nenhuma versão está viva sem data de término publicada (exceto garantia eterna deliberada).
- [ ] Métricas mostram clientes ainda em versões a retirar.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Nova versão maior a cada mudança de campo | Voltar à compatibilidade; reservar versão para quebra de significado |
| Cinco ou mais versões vivas sem datas de término | Reduzir a duas ou três; publicar prazos; migrar com a telemetria |
| Cada versão tem sua cópia da base de código | Implementação única com camada de transformação |
| Padrão para quem não declara é "a última" | Fixar por conta, congelar um padrão ou exigir declaração |
| Versão em dois locais com precedência indefinida | Escolher um; documentar precedência quando houver sobrescrita explícita |
| Versão só visível após decodificar o corpo | Mover para local legível na borda |
| Link de próxima página sem a versão declarada | Propagar a versão em todo endereço devolvido |
| Versão menor e correção em endereço ou cabeçalho de roteamento | Expor só a maior (ou data); menores no registro de mudanças |
| Rótulo `beta` virou parte permanente do endereço | Usar canais com saída planejada; não promover com rótulo |
| Módulos de transformação aplicados fora de ordem ou sobre dado já alterado | Ordenar pela lista mestra; cada módulo assume o formato da sua época |
| Muitas mudanças com efeito colateral dependentes de versão | Reformular como mudança compatível ou concentrar numa única versão nova |
| Versão pré-visualização usada em produção sem prazo | Prazo máximo; data de promoção ou remoção; proibir no contrato |
| Retirada sem saber quem usa | Telemetria por versão e por conta antes de anunciar prazo |
| Cliente interno exige versão paralela para cada release | Coordenar migração com o consumidor e manter compatibilidade; versão só se não houver coordenação |
| SDK atualizado altera comportamento da API sem aviso | SDK fixado na versão da API; mudança de versão é mudança explícita de SDK |

## Exemplo agnóstico

Contrato (descrição, pseudo-notação):

```
api:
  versionamento:
    esquema: data              # AAAA-MM-DD; sufixo -preview para prévias
    local: cabecalho "versao-api" ; sobrescreve a versao fixada da conta
    padrao_sem_declaracao: versao_fixada_da_conta
    versoes_vivas_max: 3
    erro_ausente: 400 / VERSAO_AUSENTE
    erro_malformada: 400 / VERSAO_MALFORMADA (mostra o formato)
    erro_nao_suportada: 400 / VERSAO_NAO_SUPORTADA (lista as suportadas)
    erro_sem_representacao: 409 / NAO_REPRESENTAVEL_NESTA_VERSAO (indica a versão mínima)
```

Lista mestra (da mais nova para a mais antiga) e módulos de mudança:

```
VERSOES = [
  "2025-06-01": [ mod_status_em_vez_de_booleano ],
  "2025-01-15": [ mod_moeda_explicita_no_preco ],
  "2024-05-01": []                      # base
]

modulo mod_moeda_explicita_no_preco:
  descricao: "preco deixa de ser inteiro em moeda padrão; passa a objeto {valor, moeda}"
  recurso: Pedido
  de_resposta(dado_novo) -> dado_antigo:
    se dado_novo.preco.moeda != MOEDA_PADRAO_LEGADA:
      erro NAO_REPRESENTAVEL_NESTA_VERSAO(minima = "2025-01-15")   # nunca devolver só o número
    dado_antigo.preco = dado_novo.preco.valor
  de_requisicao(dado_antigo) -> dado_novo:
    dado_novo.preco = { valor: dado_antigo.preco, moeda: MOEDA_PADRAO_LEGADA }
  efeito_colateral: nao
  perda: sim (moeda)
```

Resolução da versão de uma requisição:

```
funcao resolver_versao(req):
  v = req.cabecalho["versao-api"]
  se v existe:
    se v nao tem o formato AAAA-MM-DD[-preview]: erro 400 VERSAO_MALFORMADA
    se v nao em VERSOES: erro 400 VERSAO_NAO_SUPORTADA(lista = VERSOES)
    retorne v
  se req.aplicacao_autorizada e req.aplicacao.versao:   # age em nome de outra conta
    retorne req.aplicacao.versao
  conta = req.conta
  se conta.versao_fixada e vazia:
    # primeira chamada: fixa na mais recente; a condição evita que duas simultâneas,
    # durante uma publicação, fixem versões diferentes
    atualizar conta com versao_fixada = VERSOES[0] onde id = conta.id e versao_fixada e vazia
    conta = reler(conta.id)
  retorne conta.versao_fixada
```

Pipeline:

```
funcao tratar(req):
  alvo = resolver_versao(req)
  registrar_metrica(versao = alvo, conta = req.conta, operacao = req.operacao)

  dado = req.corpo
  # entrada: da versao alvo ate a atual, em ordem crescente
  para v em VERSOES ordenado do mais velho ao mais novo:
    se v <= alvo: continue                                      # mudancas ja refletidas na versao do cliente
    para m em modulos[v]: dado = m.de_requisicao(dado)

  resposta = implementacao_unica(dado)                           # sempre na versao atual

  para v em VERSOES ordenado do mais novo ao mais velho:
    se v == alvo: parar
    para m em reverso(modulos[v]): resposta = m.de_resposta(resposta)   # ordem decrescente
  retorne resposta com links que carregam a versao efetiva
```

Teste obrigatório por módulo:

```
teste mod_moeda_explicita_no_preco:
  entrada_atual = { preco: {valor: 100, moeda: MOEDA_PADRAO_LEGADA} }
  esperado_antigo = { preco: 100 }
  afirme mod.de_resposta(entrada_atual) == esperado_antigo
  afirme mod.de_requisicao(esperado_antigo).preco.moeda == MOEDA_PADRAO_LEGADA
  afirme mod.de_resposta({ preco: {valor: 100, moeda: OUTRA_MOEDA} })
         falha com NAO_REPRESENTAVEL_NESTA_VERSAO
```

## Referências

**Livros**

- JJ Geewax, *API Design Patterns*, cap. 24 (Versioning and compatibility), sumário e abertura do capítulo — https://livebook.manning.com/book/api-design-patterns/chapter-24 — embasa: três estratégias (estabilidade perpétua, instabilidade ágil, versionamento semântico) e três trade-offs (granularidade versus simplicidade, estabilidade versus novas funcionalidades, felicidade versus ubiquidade). Só títulos de seção e introdução foram abertos; o texto das seções está em artigo do próprio autor, abaixo.
- Olaf Zimmermann et al., *Patterns for API Design*, cap. 8 (padrões de evolução), via catálogo oficial dos autores — https://microservice-api-patterns.org/patterns/evolution/ — embasa: Version Identifier, Semantic Versioning, Two in Production, Aggressive Obsolescence, Limited Lifetime Guarantee, Eternal Lifetime Guarantee, Experimental Preview. O texto do livro não foi aberto (cap. 8 do editor retornou acesso negado); usado o catálogo público dos autores (e) com as páginas dos padrões abaixo.
- Phil Sturgeon, *Build APIs You Won't Hate* (não aberto: citado por conhecimento consolidado), cap. sobre evolução de API — embasa: preferência por evolução compatível e por versão explícita quando necessário; regra confirmada também por Nottingham e pelos guias abertos abaixo.

**Artigos/papers**

- JJ Geewax, "On web API versioning", Increment — https://increment.com/apis/web-api-versioning/ — embasa: compatibilidade depende do contexto dos usuários; estratégias perpétua, ágil e semântica com custos; escolha conforme o público.
- Tom Preston-Werner, *Semantic Versioning 2.0.0* — https://semver.org/ — embasa: definição de maior, menor e correção; declaração obrigatória da API pública; `0.y.z` instável; deprecação com ao menos uma menor antes da remoção.
- Olaf Zimmermann et al., padrão Version Identifier — https://microservice-api-patterns.org/patterns/evolution/VersionIdentifier — embasa: locais possíveis do identificador (negociação de tipo de mídia, caminho, nome de host, namespace, corpo) e o risco de reinterpretação silenciosa sem identificador.
- Olaf Zimmermann et al., padrão Two in Production — https://microservice-api-patterns.org/patterns/evolution/TwoInProduction — embasa: duas versões em sobreposição rolante e as forças de custo de manutenção versus ciclos de vida distintos.
- Olaf Zimmermann et al., padrão Aggressive Obsolescence — https://microservice-api-patterns.org/patterns/evolution/AggressiveObsolescence — embasa: data de desligamento antecipada, forças de manutenção, mudança forçada ao cliente e metas comerciais.

**Blogs**

- Brandur Leach, Stripe Engineering, "APIs as infrastructure: future-proofing Stripe with versioning" — https://stripe.com/blog/api-versioning — embasa: versões datadas, fixação por conta na primeira requisição, sobrescrita por cabeçalho, precedência (requisição, aplicação autorizada, conta), módulos de mudança de versão, transformação retroativa em ordem, mudanças com efeito colateral, changelog e documentação gerados, política de compatibilidade e revisão de mudanças.
- Mark Nottingham, "API Evolution" (post do blog mnot, tema do "Web API Versioning Smackdown") — https://www.mnot.net/blog/2012/12/04/api-evolution — embasa: só a maior versão em identificadores, versão de granularidade da interface inteira, evitar novas maiores, remoção compatível por recurso, extensibilidade e cliente tolerante, descoberta de capacidades em vez de tabelas de versão.
- Troy Hunt, "Your API versioning is wrong" — https://www.troyhunt.com/your-api-versioning-is-wrong-which-is/ — embasa: três locais (caminho, cabeçalho próprio, tipo de mídia), compromissos de testabilidade e semântica, versão 1 como padrão para quem não declara, por rejeitar a última como padrão.

**Sites/guias de referência**

- Google, AIP-185 (API versioning) — https://google.aip.dev/185 — embasa: apenas maior versão no caminho; canais alfa/beta/estável; versionamento por interface com versão datada em cabeçalho ou parâmetro, padrão configurável ou rejeição; versões convivendo na mesma aplicação; nova maior sem dependência da anterior; prazo de 180 dias para beta.
- Microsoft, Azure REST API Guidelines (seção de versionamento) — https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md#api-versioning — embasa: parâmetro de versão obrigatório com data em todas as chamadas, sem segmento de versão no caminho; erros distintos para versão ausente e não suportada com lista de suportadas; versão propagada em endereços de operação de longa duração; ciclo de vida de prévias (90 dias, no máximo um ano, data de GA posterior).
