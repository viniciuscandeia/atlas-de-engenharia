---
assunto: infraestrutura-e-runtime
topico: gateway-de-api
resumo: "Gateway de API como ponto único de entrada: o que roteia, agrega e descarrega, o que nunca deve conter, quantos gateways ter, quem é dono da configuração e como evitar gargalo e ponto único de falha."
quando_ler: "ao expor vários serviços a clientes externos, ao decidir entre gateway único, por domínio ou por tipo de cliente, ou ao revisar um gateway que acumulou regras de negócio ou virou fila de mudanças"
relacionados: [infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/23-descoberta-de-servicos, infraestrutura-e-runtime/25-malha-de-servicos, infraestrutura-e-runtime/20-tls-e-gestao-de-certificados, infraestrutura-e-runtime/15-infraestrutura-como-codigo, apis-e-contratos, identidade-e-acesso, arquitetura-de-clientes, resiliencia-e-tolerancia-a-falhas]
---
# Gateway de API

## Conceitos

**Gateway de API** é um componente de rede na camada de aplicação (L7), posicionado entre consumidores externos e os serviços de uma aplicação, que expõe um único ponto de entrada. Ele recebe cada requisição, aplica funções transversais e a encaminha ao serviço correto (ou a vários, agregando as respostas). Existe para resolver quatro problemas de clientes que falam diretamente com serviços:

- O cliente precisa conhecer cada endpoint e a decomposição interna, então toda refatoração de serviços quebra clientes.
- Uma tela exige várias chamadas, e em redes de alta latência isso degrada a experiência e aumenta falhas.
- Cada serviço público repete autenticação, TLS, limites e registro, e cada repetição é uma superfície de ataque e de erro.
- Os serviços ficam presos a protocolos amigáveis à web, mesmo quando outro protocolo serviria melhor internamente.

### Responsabilidades

| Função | O que faz | Tipo |
|---|---|---|
| Roteamento | Escolhe o destino por host, caminho, cabeçalho, método ou peso; abstrai localização, instâncias e versões | núcleo |
| Terminação de TLS | Encerra a conexão do cliente e reabre outra, criptografada, até o serviço | descarregamento |
| Verificação de credenciais | Valida o token ou certificado do chamador e repassa identidade confiável | descarregamento |
| Limites e cotas | Aplica limite por chave, cliente ou rota (algoritmos em [resiliência](../resiliencia-e-tolerancia-a-falhas/); contrato em [APIs e contratos](../apis-e-contratos/)) | descarregamento |
| Transformação | Traduz protocolo, reescreve cabeçalhos e URLs, comprime, converte formato de forma mecânica | descarregamento |
| Agregação | Dispara várias chamadas internas e compõe uma resposta | composição |
| Observação | Gera identificador de correlação, métricas e registro de borda | descarregamento |
| Cache de resposta e conteúdo estático | Evita chamadas repetidas a serviços | descarregamento |

### Três padrões de uso

- **Roteamento no gateway:** o cliente conhece um endpoint; adicionar, dividir, substituir serviços, instâncias ou versões muda só a tabela de rotas. Serve também para liberação gradual por peso e reversão por configuração.
- **Agregação no gateway:** uma requisição do cliente vira N chamadas internas, e o gateway devolve uma resposta única. Reduz conversas pela rede do cliente. Só compensa quando o cliente está em rede lenta ou a tela exige muitos serviços.
- **Descarregamento no gateway:** funções transversais saem dos serviços e vão para um ponto operado por equipe especializada. Reduz duplicação e erro de implantação, e dá observação básica mesmo a serviços mal instrumentados.

### Gateway por tipo de cliente (BFF)

Variação em que há um gateway por experiência (web, móvel, terceiros) em vez de um genérico. Cada um expõe a API sob medida para seu cliente e é idealmente de propriedade da equipe que constrói a interface. A decisão de arquitetura de clientes em si está em [arquitetura de clientes](../arquitetura-de-clientes/); aqui interessa apenas o efeito sobre a topologia do gateway.

### Topologias

- **Único:** um gateway para todo o tráfego externo. Simples; vira gargalo organizacional e domínio de falha compartilhado quando cresce.
- **Por domínio:** um gateway por área de negócio, cada um de propriedade da equipe do domínio. Isola falha e fluxo de mudança; multiplica operação.
- **Por tipo de cliente:** um gateway por experiência (BFF).
- **Em camadas:** uma borda fina e genérica (TLS, proteção contra abuso, roteamento grosso) na frente de gateways de domínio ou de cliente que fazem composição. Separa o que muda raramente do que muda a cada entrega.

### Distinções necessárias

| Componente | Foco | Diferença para o gateway de API |
|---|---|---|
| Proxy reverso | Encaminhar e balancear tráfego, terminar TLS, cache | Não conhece o consumidor da API (chave, plano, cota por cliente) nem compõe respostas. O gateway é, em geral, um proxy reverso mais políticas orientadas a API. Ver [proxies](./21-proxies-e-proxy-reverso.md) |
| Controlador de entrada | Aplicar regras de entrada declaradas na plataforma de orquestração | É um mecanismo de admissão de tráfego no cluster; pode ser a base de um gateway, mas por si só cobre pouco de política de API. Ver [entrada de tráfego e borda](./22-entrada-de-trafego-e-borda.md) |
| Malha de serviços | Conectividade entre serviços (identidade de carga, mTLS, roteamento, telemetria) por proxies ao lado de cada instância | Descentralizada e voltada a chamadas internas; não empacota APIs como produto. Ver [malha de serviços](./25-malha-de-servicos.md) |
| Balanceador de carga | Distribuir conexões entre instâncias | Sem política de API; costuma ficar na frente do gateway |

A divisão simplista "gateway para tráfego norte-sul, malha para leste-oeste" é imprecisa: ambos tratam conectividade entre serviços e se sobrepõem. A distinção útil é de propósito e de fronteira de confiança: o gateway expõe e governa APIs para consumidores, a malha protege e observa a comunicação entre cargas. A maioria das organizações maduras usa os dois.

## Regras

1. **DEVE** tratar o gateway como mecanismo de entrada e política transversal, nunca como lugar de regra de negócio. Porque: lógica de domínio no gateway acopla cada mudança de serviço a uma entrega do gateway e o transforma em monólito de borda.
2. **DEVE** descarregar no gateway só funções genéricas, independentes de domínio e compartilhadas por várias rotas (terminação de TLS, verificação de credencial, limites, correlação, registro, compressão). Porque: é o que reduz duplicação sem criar acoplamento.
3. **DEVE** restringir o acesso aos serviços de modo que só o caminho do gateway os alcance (rede privada, identidade da carga do gateway). Porque: sem isso o cliente contorna autenticação, limites e registro.
4. **DEVE** reabrir TLS entre o gateway e o serviço e autenticar o gateway perante o serviço. Porque: tráfego interno em claro e cabeçalhos de identidade não verificados anulam o ganho de segurança.
5. **DEVE** definir, por serviço, se ele autoriza o chamador original, a identidade do gateway ou ambos, e propagar identidade somente por token ou afirmação assinada. Porque: cabeçalho encaminhado sem verificação não prova identidade. Protocolos e modelos de autorização estão em [identidade e acesso](../identidade-e-acesso/).
6. **DEVE** repassar ao serviço o endereço do cliente, o protocolo e o host original por cabeçalhos de encaminhamento confiáveis. Porque: ao reabrir a conexão o gateway apaga essas informações.
7. **DEVE** executar o gateway em várias instâncias, em mais de um domínio de falha, com desligamento gracioso e drenagem de conexões. Porque: ele é ponto único de falha por construção. Ver [desligamento gracioso](./11-desligamento-gracioso.md).
8. **DEVE** dimensionar o gateway para o pico, com teste de carga que inclua falha de dependências. Porque: subdimensioná-lo degrada todos os serviços atrás dele, e ele pode propagar falha em cascata.
9. **DEVE** aplicar tempo limite, disjuntor, isolamento por rota e tentativas controladas em cada chamada que o gateway faz a serviços. Porque: sem isso um serviço lento esgota as conexões do gateway e derruba rotas saudáveis. Mecanismos em [resiliência](../resiliencia-e-tolerancia-a-falhas/).
10. **DEVE** decidir explicitamente, por operação agregada, se uma falha parcial devolve resposta parcial ou falha total, e documentar isso no contrato. Porque: o cliente precisa saber renderizar o que recebe.
11. **DEVE** versionar a configuração do gateway como código, revisá-la por mudança pequena e aplicá-la por automação, com reversão rápida. Porque: configuração manual de um ponto compartilhado é a causa típica de incidente amplo. Ver [infraestrutura como código](./15-infraestrutura-como-codigo.md).
12. **DEVE** dar ao gateway um dono nominal e separar quem opera a plataforma do gateway de quem declara rotas de serviços (ver Decisões). Porque: dono único para todas as rotas gera fila; ausência de dono gera deriva.
13. **DEVERIA** manter agregação simples (compor, filtrar campos, reduzir chamadas) no gateway e mover composição com lógica de domínio, transformação complexa ou orquestração longa para um serviço de composição atrás do gateway. Porque: agregação tem perfil de recurso diferente do roteamento e pode degradá-lo.
14. **DEVERIA** gerar ou propagar um identificador de correlação na entrada e registrar métricas por rota (latência, taxa de erro, tamanho de resposta). Porque: uma operação agregada depende de várias chamadas e o diagnóstico exige rastreio ponta a ponta.
15. **DEVERIA** usar o mecanismo de gateway ou de entrada nativo da plataforma quando ele atende, e adotar um gateway próprio só se faltar capacidade. Porque: reduz operação e acelera a atualização. Um gateway próprio exige processo de ciclo de vida.
16. **DEVERIA** separar a configuração de infraestrutura do gateway (listeners, certificados, classe do gateway) das rotas de aplicação, com permissão distinta e aceitação explícita de rotas por escopo. Porque: modelo orientado a papéis evita que o desenvolvedor de aplicação altere o que é da plataforma.
17. **DEVERIA** operar o gateway por domínio ou por cliente quando o gateway único passar a atrasar entregas ou a concentrar impacto de falha. Porque: topologia deve seguir fronteiras de equipe.
18. **EVITAR** gateway para aplicação com um ou dois serviços e cliente próximo, sem necessidade de política compartilhada. Porque: adiciona salto de rede, peça a operar e latência sem retorno.
19. **EVITAR** um gateway genérico para todos os tipos de cliente quando as necessidades de dados divergem muito. Porque: a API vira o mínimo comum ou um acúmulo de parâmetros.
20. **EVITAR** compartilhar biblioteca de regras entre gateways por cliente para eliminar duplicação. Porque: biblioteca compartilhada é fonte de acoplamento; prefira um serviço modelado pelo domínio ou empurrar a agregação para serviços a jusante.
21. **EVITAR** usar o gateway para tráfego entre serviços internos. Porque: cria salto extra e dependência central sem ganho; isso é papel de chamada direta ou de malha.
22. **EVITAR** que o gateway guarde estado de negócio ou de sessão que não possa ser recriado. Porque: impede escalar horizontalmente e trocar instâncias livremente.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há múltiplos serviços públicos e clientes externos | Gateway de API como entrada única | Exponha o serviço diretamente atrás de proxy reverso e balanceador |
| Poucos serviços, tráfego previsível, sem consumidores externos distintos | Proxy reverso ou controlador de entrada basta | Gateway com políticas de API |
| Um único time e pouca divergência de clientes | Gateway único | Gateway por domínio ou por cliente |
| Clientes com necessidades muito diferentes (móvel, web, terceiros) e equipes de interface distintas | Um gateway por experiência, de propriedade da equipe da interface | Gateway único com rotas por cliente |
| Interfaces muito parecidas e mesma equipe dona dos clientes e do gateway | Gateway compartilhado entre as interfaces | Separe quando as experiências divergirem |
| Gateway único atrasa entregas de outros times | Divida por domínio ou separe a borda (genérica) da composição (por domínio) | Mantenha único e delegue rotas por escopo |
| Há política comum de borda e composição específica | Camadas: borda fina na frente, gateways de domínio atrás | Um só nível |
| Clientes em rede lenta e telas que chamam muitos serviços | Agregação no gateway ou no serviço de composição | Chamadas diretas; considere operação em lote no serviço |
| A agregação exige regra de domínio ou orquestração longa | Serviço de composição atrás do gateway | Agregação simples no gateway |
| Operação que o cliente repete contra um único serviço | Operação em lote no próprio serviço | Agregação no gateway |
| Já existe malha | Use o gateway de entrada da malha se cobrir as políticas de API; combine com gateway dedicado para produto de API, firewall de aplicação e transformação | Gateway dedicado, e adote malha somente se houver necessidade interna (ver [malha](./25-malha-de-servicos.md)) |
| Exposição precisa de empacotar API como produto (chaves, planos, onboarding) | Gateway de gestão de API | Gateway de roteamento simples (portal e experiência do desenvolvedor em [APIs e contratos](../apis-e-contratos/)) |
| Plataforma já oferece gateway ou entrada nativos suficientes | Use-os | Gateway próprio com ciclo de vida versionado |
| Alta escala de conexões simultâneas | Implementação orientada a eventos, com E/S assíncrona | Modelo bloqueante só para baixa concorrência |
| Preciso decidir quem edita rotas | Plataforma é dona do gateway e de políticas globais; equipe de serviço declara suas rotas por contrato de configuração | Equipe central edita tudo (aceite a fila e meça) |
| Equipe de plataforma e de serviço têm ritmos diferentes de entrega | Delegar rotas a quem entrega o serviço, com validação automática | Revisão central apenas para mudanças globais |

> Nota (posição minoritária): parte dos autores prefere deixar autenticação, autorização e registro dentro do BFF por cliente, evitando uma camada a mais, e acrescenta uma camada superior genérica só quando necessária. A posição dominante, adotada aqui, é descarregar as funções genéricas em uma borda compartilhada e manter o BFF só para composição por cliente; a minoritária faz sentido quando há um único BFF e latência é crítica.

> Nota (posição minoritária): há quem defenda dispensar o gateway de API e deixar clientes falarem com serviços via composição de interface no cliente. Vale para aplicações só web com pouca agregação; deixa de valer com clientes móveis e terceiros.

## Checklist

**Ao planejar**

- [ ] Listei os consumidores externos, seus tipos de cliente e as redes que usam.
- [ ] Separei funções de borda genéricas (candidatas ao gateway) de lógica de domínio (que fica nos serviços).
- [ ] Escolhi a topologia (único, por domínio, por cliente, em camadas) e justifiquei pela estrutura de equipes.
- [ ] Defini dono do gateway, dono de cada rota e o fluxo de mudança com prazo-alvo.
- [ ] Defini política de falha parcial por operação agregada.
- [ ] Planejei instâncias múltiplas, domínios de falha distintos, dimensionamento para o pico e teste de carga.
- [ ] Planejei isolar os serviços para que só o gateway os alcance e reabrir TLS até eles.
- [ ] Defini a propagação de identidade e a autenticação do gateway perante o serviço.
- [ ] Verifiquei a relação com a malha, o proxy reverso e o controlador de entrada para não sobrepor funções.

**Ao revisar**

- [ ] Nenhuma regra de negócio, decisão de domínio ou estado de negócio vive no gateway.
- [ ] Toda chamada do gateway tem tempo limite, disjuntor e política de repetição.
- [ ] A configuração está em repositório, é aplicada por automação e tem reversão testada.
- [ ] Serviços rejeitam tráfego que não vem do gateway.
- [ ] Há correlação, métricas e alertas por rota e por dependência.
- [ ] O tempo entre pedir uma rota nova e ela estar no ar é medido e aceitável.
- [ ] Agregações complexas foram movidas para serviço de composição.
- [ ] Não há duplicação de política entre gateway, proxy, controlador e malha.
- [ ] Certificados do gateway e dos serviços têm emissão, rotação e revogação automatizadas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Regras de preço, elegibilidade ou fluxo de negócio em scripts do gateway | Mover para o serviço dono do domínio; deixar no gateway só política genérica |
| Toda mudança de serviço pede alteração e implantação do gateway | Reduzir acoplamento; roteamento por prefixo estável; delegar rotas à equipe do serviço |
| Fila de pedidos para a equipe central editar rotas | Modelo orientado a papéis, rotas declaradas pelas equipes e validação automática |
| Uma única instância ou uma única zona hospeda o gateway | Várias instâncias em domínios de falha distintos e drenagem no desligamento |
| Um serviço lento esgota conexões e rotas saudáveis caem | Tempo limite, disjuntor e isolamento por rota; limitar concorrência por destino |
| Agregação executa regras de domínio e cresce sem fim | Extrair serviço de composição atrás do gateway |
| Clientes chamam serviços diretamente, contornando o gateway | Rede privada e identidade de carga; rejeitar tráfego fora do caminho do gateway |
| Serviços confiam em cabeçalho de identidade vindo do gateway sem validar | Token ou afirmação assinada e autenticação do gateway perante o serviço |
| Gateway genérico com dezenas de parâmetros por cliente | Gateway por experiência com propriedade da equipe da interface |
| Muitos BFFs com a mesma lógica copiada | Extrair serviço de domínio compartilhado ou empurrar a agregação a jusante; evitar biblioteca comum |
| Gateway no caminho de chamadas entre serviços internos | Chamada direta ou malha |
| Políticas de limite, autenticação e TLS duplicadas em gateway, controlador e malha | Atribuir cada função a uma camada e remover as demais |
| Gateway exposto a quedas por certificado vencido | Gestão automatizada de certificados ([TLS](./20-tls-e-gestao-de-certificados.md)) |
| Gateway sem teste de carga e dimensionado pela média | Testar com picos e falha de dependência; dimensionar para pico |
| Gateway contém estado de sessão não replicável | Estado fora do gateway ou recriável |

## Exemplo agnóstico

Declaração de rotas em pseudocódigo neutro, com papéis separados: a plataforma define o gateway, cada equipe define as rotas do seu domínio.

```
# Definido pela equipe de plataforma
gateway "entrada-publica":
  listeners:
    - protocolo: https
      porta: 443
      host: "api.exemplo.com"
      certificado: ref("cert-api")             # emitido e rotacionado por automação
      rotas_aceitas: de_dominios_aprovados     # aceitação explícita de quem pode anexar rotas
  politicas_globais:
    - correlacao: gerar_se_ausente
    - verificar_credencial: emissor_confiavel
    - limite_por_chave: ref("politica-padrao")
    - registro_de_borda: ligado
  reabrir_tls_para_servicos: obrigatorio
  instancias: minimo 3, zonas 3

# Definido pela equipe do domínio "pedidos"
rota "pedidos":
  gateway: "entrada-publica"
  casar: prefixo "/pedidos"
  destino: servico "pedidos" porta 8080
  tempo_limite: 2s
  tentativas: 1 apenas para leitura idempotente
  disjuntor: abrir_apos 50% de erros em 10s com no minimo 20 chamadas na janela

# Composição simples no gateway (sem regra de domínio)
rota "resumo-do-pedido":
  casar: GET "/pedidos/{id}/resumo"
  agregar:
    pedido:   GET servico "pedidos"   "/{id}"
    entrega:  GET servico "entregas"  "/por-pedido/{id}"
    cliente:  GET servico "clientes"  "/{pedido.clienteId}"
  tempo_limite_total: 800ms
  se_falhar:
    entrega: omitir campo e marcar "parcial"
    pedido:  falhar tudo
    cliente: omitir campo e marcar "parcial"
```

Fluxo de uma requisição: o cliente envia HTTPS ao gateway; ele termina TLS, gera correlação, verifica a credencial, aplica o limite; casa a rota e chama o serviço por TLS novo, com identidade do gateway e afirmação do chamador; aplica tempo limite e disjuntor; compõe a resposta e a devolve.

## Referências

**Livros**

- Chris Richardson, *Microservices Patterns*, cap. 8 (External API patterns: padrão API Gateway, projeto do gateway, Backends for Frontends) — https://livebook.manning.com/book/microservices-patterns/chapter-8 — embasa: existência e escopo do capítulo, os temas de arquitetura em camadas, propriedade e gargalo de desenvolvimento, desempenho, falha parcial e BFF. Só o índice e a introdução foram abertos; o detalhamento dessas regras foi confirmado pelas fontes abertas abaixo (não aberto: citado por conhecimento consolidado).

**Artigos/papers**

- Marco Palladino (CNCF, republicado do blog da Kong), "The difference between API gateways and service mesh" — https://www.cncf.io/blog/2020/03/06/the-difference-between-api-gateways-and-service-mesh/ — embasa: gateway centralizado versus malha descentralizada, falácia norte-sul/leste-oeste, uso conjunto.

**Blogs**

- Sam Newman, "Pattern: Backends For Frontends" — https://samnewman.io/patterns/architectural/bff/ — embasa: um BFF por experiência, propriedade pela equipe da interface, riscos de inchaço, duplicação e biblioteca compartilhada, falha parcial.

**Sites/guias de referência**

- microservices.io, "Pattern: API Gateway / Backends for Frontends" — https://microservices.io/patterns/apigateway.html — embasa: contexto, forças, vantagens e desvantagens, variação BFF.
- Azure Architecture Center, "Gateway Routing pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-routing — embasa: roteamento por L7 de serviços, instâncias e versões; ponto único de falha, gargalo, teste de carga, limitar acesso público aos serviços.
- Azure Architecture Center, "Gateway Aggregation pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-aggregation — embasa: agregação, tempo limite, resposta parcial, serviço de agregação atrás do gateway, quando não usar.
- Azure Architecture Center, "Gateway Offloading pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/gateway-offloading — embasa: funções descarregáveis, "nunca descarregue lógica de negócio", prevenção de contorno, propagação de identidade, reabertura de TLS, cabeçalhos de encaminhamento, gargalo de mudança.
- Azure Architecture Center, "API gateways" (microsserviços) — https://learn.microsoft.com/en-us/azure/architecture/microservices/design/gateway — embasa: opções (proxy reverso, gateway de entrada da malha, gateway gerenciado), preferir oferta nativa, gestão de mudança por código.
- Kubernetes, "Gateway API" — https://kubernetes.io/docs/concepts/services-networking/gateway — embasa: modelo orientado a papéis, separação entre classe, gateway e rotas, aceitação de rotas por escopo.
