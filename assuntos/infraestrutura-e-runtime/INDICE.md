---
assunto: infraestrutura-e-runtime
resumo: "Onde e como o sistema executa: contrato da aplicação com a plataforma, modelos de computação, contêineres, ciclo de vida do processo, ambientes, infraestrutura como código, rede, borda, computação na borda e WebAssembly, malha e manutenção da plataforma."
quando_ler: "ao decidir onde e como executar um sistema, ao desenhar o contrato entre aplicação e plataforma, ao investigar problema de partida, desligamento, recursos, rede ou certificados, e ao decidir se uma lógica roda na borda ou numa região central, e antes de adotar orquestrador, gateway ou malha"
---
# Índice: infraestrutura e runtime

## Regras-núcleo

1. **DEVE** projetar toda instância como substituível, com estado durável fora dela. Instância que não pode morrer impede escala, correção e recuperação. Origem: [01](01-fundamentos-de-infraestrutura-e-runtime.md), [16](16-infraestrutura-imutavel.md).
2. **DEVE** descrever a infraestrutura em definição versionada e declarativa, e aplicar exatamente o plano revisado. Mudança manual em produção cria deriva que ninguém reproduz. Origem: [15](15-infraestrutura-como-codigo.md), [01](01-fundamentos-de-infraestrutura-e-runtime.md).
3. **DEVE** construir o artefato uma vez, promovê-lo imutável entre ambientes e injetar configuração e segredos na execução. Assim o que foi testado é o que roda. Origem: [02](02-aplicacao-de-doze-fatores.md), [05](05-imagens-de-conteiner.md), [13](13-configuracao-em-runtime.md).
4. **DEVE** validar toda a configuração efetiva na partida e falhar cedo, com código de saída próprio, sem esperar o primeiro uso. Erro latente aparece só durante o incidente. Origem: [13](13-configuracao-em-runtime.md), [09](09-inicializacao-do-processo-e-sinais.md).
5. **DEVE** separar vivacidade de prontidão: vivacidade é rasa e local, nunca testa dependência externa; prontidão reflete só o que é próprio da instância e a impede de servir. Sonda que reprova por dependência compartilhada derruba a frota inteira. Origem: [10](10-verificacoes-de-saude-e-prontidao.md).
6. **DEVE** tratar o sinal de término com desligamento gracioso: continuar servindo durante a propagação da retirada, parar de aceitar, concluir o em curso e sair. Retirada do roteamento e sinal correm em paralelo. Origem: [11](11-desligamento-gracioso.md), [09](09-inicializacao-do-processo-e-sinais.md).
7. **DEVE** declarar reserva e limite de recursos; memória com reserva igual ao limite, processador com limite só com razão explícita. Estrangulamento degrada a latência de cauda e falta de memória mata o processo. Origem: [07](07-gestao-de-recursos-do-processo.md).
8. **DEVE** rodar código de terceiros ou de inquilinos que não confiam entre si em máquina virtual leve ou sandbox. Contêiner de núcleo compartilhado não é fronteira forte contra código hostil. Origem: [04](04-isolamento-e-virtualizacao.md).
9. **DEVE** escolher o modelo de computação pelo perfil da carga e pela competência operacional do time, partindo do mais abstrato que atenda. Orquestrador, malha e gateway têm custo operacional próprio. Origem: [03](03-modelos-de-computacao-e-criterios-de-escolha.md), [29](29-antipadroes-e-criterios-de-escolha-em-infraestrutura.md).
10. **DEVE** tornar idempotente todo manipulador que a plataforma pode retentar ou reentregar, e tratar disco local como cache descartável. Origem: [08](08-mecanica-de-execucao-sem-servidor.md), [12](12-armazenamento-no-runtime.md).
11. **DEVE** alinhar temporizadores ociosos do caminho de rede: ocioso do pool do cliente menor que o do intermediário, menor que o do servidor. Desalinhamento gera erro intermitente. Origem: [18](18-fundamentos-de-rede-para-aplicacoes.md), [21](21-proxies-e-proxy-reverso.md).
12. **DEVE** automatizar emissão, implantação, recarga e monitoramento externo de certificados, preferindo validade curta a revogação. Expiração esquecida é causa evitável de indisponibilidade. Origem: [20](20-tls-e-gestao-de-certificados.md).
13. **DEVE** segmentar a rede com negação por padrão e planejar endereçamento disjunto antes de interligar redes. Sobreposição de faixas é cara de corrigir depois. Origem: [26](26-segmentacao-de-rede.md), [27](27-conectividade-privada-e-trafego-de-saida.md), [17](17-organizacao-de-recursos-na-nuvem.md).
14. **DEVE** impedir acesso direto à origem e tratar cabeçalhos de encaminhamento como não confiáveis. Origem: [22](22-entrada-de-trafego-e-borda.md), [21](21-proxies-e-proxy-reverso.md).
15. **EVITAR** lógica de negócio no gateway e malha sem problema mensurável que a justifique. Origem: [24](24-gateway-de-api.md), [25](25-malha-de-servicos.md).
16. **DEVE** manter orçamento de interrupção por carga e substituir nós em lotes pequenos, com a aplicação tolerando rotatividade. Origem: [28](28-manutencao-e-atualizacao-da-plataforma-de-execucao.md).
17. **DEVE** manter na borda só lógica sem estado local e com no máximo uma ida ao banco central; lógica com mais idas sequenciais fica perto do banco, e escrita consistente vai a um único ponto autoritativo. Origem: [30](30-computacao-na-borda-e-webassembly.md).

## Mapa de tópicos

| Nº | Tópico | Resumo | Quando ler |
|---|---|---|---|
| 01 | [Fundamentos](01-fundamentos-de-infraestrutura-e-runtime.md) | Camadas, responsabilidade compartilhada, descartabilidade, modelo declarativo, vocabulário | Antes de qualquer outro tópico do assunto |
| 02 | [Doze fatores](02-aplicacao-de-doze-fatores.md) | Contrato entre aplicação e plataforma, auditoria por fator | Ao projetar ou auditar uma aplicação para nuvem |
| 03 | [Modelos de computação](03-modelos-de-computacao-e-criterios-de-escolha.md) | Sete modelos de execução, eixos de comparação, árvore de decisão | Ao escolher onde a carga executa |
| 04 | [Isolamento e virtualização](04-isolamento-e-virtualizacao.md) | Mecanismos de contêiner, VMs, microVMs, sandbox, nível de isolamento | Com código de terceiros, multi-inquilino ou revisão de segurança de runtime |
| 05 | [Imagens de contêiner](05-imagens-de-conteiner.md) | Camadas, múltiplos estágios, resumo imutável, usuário sem privilégio | Ao escrever ou revisar a construção de imagens |
| 06 | [Orquestração](06-orquestracao-de-conteineres.md) | Reconciliação, agendamento, tipos de carga, prioridade, cotas | Ao usar ou decidir adotar orquestrador |
| 07 | [Recursos do processo](07-gestao-de-recursos-do-processo.md) | Reserva e limite, estrangulamento, falta de memória, QoS | Com latência de cauda, mortes por memória ou dimensionamento |
| 08 | [Execução sem servidor](08-mecanica-de-execucao-sem-servidor.md) | Ciclo de vida, partida a frio, concorrência, retentativas, limites | Ao desenhar ou depurar funções sob demanda |
| 09 | [Inicialização e sinais](09-inicializacao-do-processo-e-sinais.md) | Fail fast, processo raiz, sinais, política de reinício | Com laço de reinícios ou partida lenta |
| 10 | [Saúde e prontidão](10-verificacoes-de-saude-e-prontidao.md) | Partida, vivacidade e prontidão, falha em massa | Ao definir sondas ou depois de retirada em massa |
| 11 | [Desligamento gracioso](11-desligamento-gracioso.md) | Sequência, prazo de carência, drenagem, consumidores | Com erros durante implantação ou escala para baixo |
| 12 | [Armazenamento no runtime](12-armazenamento-no-runtime.md) | Efêmero, volumes, modos de acesso, cargas com estado | Ao dar estado ou disco a uma carga |
| 13 | [Configuração em runtime](13-configuracao-em-runtime.md) | Fontes, precedência, validação, recarga, categorias | Ao desenhar configuração ou feature flags operacionais |
| 14 | [Ambientes e paridade](14-ambientes-e-paridade.md) | Finalidade por ambiente, paridade, efêmeros, deriva | Ao criar ou reorganizar ambientes |
| 15 | [Infraestrutura como código](15-infraestrutura-como-codigo.md) | Declarativo, estado, plano, deriva, pilhas, testes | Ao adotar ou organizar IaC |
| 16 | [Infraestrutura imutável](16-infraestrutura-imutavel.md) | Substituição em vez de alteração, bake vs fry, correções | Ao definir como corrigir e atualizar instâncias |
| 17 | [Organização na nuvem](17-organizacao-de-recursos-na-nuvem.md) | Contas, hierarquia, rótulos, cotas, base mínima | Antes da primeira carga em nuvem ou ao reorganizar contas |
| 18 | [Rede para aplicações](18-fundamentos-de-rede-para-aplicacoes.md) | Camadas, NAT, conexões, portas, MTU, diagnóstico | Com erro intermitente de rede ou timeout |
| 19 | [DNS](19-dns.md) | TTL, caches, cache negativo, failover, zonas privadas | Ao trocar endereço, fazer failover ou depurar resolução |
| 20 | [TLS e certificados](20-tls-e-gestao-de-certificados.md) | Cadeia, ACME, mTLS, validade curta, rotação de CA | Ao operar certificados ou desenhar mTLS |
| 21 | [Proxies](21-proxies-e-proxy-reverso.md) | Direto, reverso, auxiliar, cabeçalhos, tempos de espera | Ao colocar proxy no caminho ou depurar 502 |
| 22 | [Entrada e borda](22-entrada-de-trafego-e-borda.md) | Exposição, roteamento, proteção da origem, borda como SPOF | Ao expor um serviço à internet |
| 23 | [Descoberta de serviços](23-descoberta-de-servicos.md) | Cliente e servidor, registro, defasagem, registro indisponível | Ao decidir como serviços se encontram |
| 24 | [Gateway de API](24-gateway-de-api.md) | Responsabilidades, agregação, BFF, gargalo | Ao decidir adotar ou dividir um gateway |
| 25 | [Malha de serviços](25-malha-de-servicos.md) | Planos, modelos de implantação, quando não usar | Ao avaliar malha ou operá-la |
| 26 | [Segmentação de rede](26-segmentacao-de-rede.md) | Sub-redes, negação por padrão, microssegmentação, CIDR | Ao desenhar a topologia de rede |
| 27 | [Conectividade privada e saída](27-conectividade-privada-e-trafego-de-saida.md) | Interligação, NAT de saída, endereço estável, híbrido | Ao interligar redes ou controlar tráfego de saída |
| 28 | [Manutenção da plataforma](28-manutencao-e-atualizacao-da-plataforma-de-execucao.md) | Orçamento de interrupção, drenagem, ordem de atualização | Ao planejar atualização de nós ou da plataforma |
| 29 | [Antipadrões e critérios](29-antipadroes-e-criterios-de-escolha-em-infraestrutura.md) | Proporcionalidade, ordem de adoção, antipadrões | Antes de adotar peça nova ou para revisar uma arquitetura |
| 30 | [Borda e WebAssembly](30-computacao-na-borda-e-webassembly.md) | Casos de uso e limites da borda, estado e consistência, implantação global, sandbox e plug-ins em Wasm | Ao decidir levar lógica à borda ou permitir extensões de terceiros em sandbox |

## Ordem de leitura sugerida

- **Sistema novo:** 01, 02, 03, 17, 15, 05, 13, 14, 09, 10, 11, 07, 29.
- **Escolher onde executar:** 01, 03, 29, 30, depois 06 ou 08 conforme o modelo escolhido.
- **Instabilidade em implantação (erros, reinícios):** 09, 10, 11, 07, 18.
- **Latência ou erro intermitente:** 07, 18, 21, 19, 20.
- **Expor serviço à internet:** 22, 30, 21, 20, 19, 24, 26.
- **Serviço com estado ou disco:** 12, 16, 28.
- **Segurança e isolamento:** 04, 30, 26, 20, 17, 05.
- **Crescimento de volume ou de times:** 17, 14, 15, 06, 23, 24, 25, 29.
- **Integração com rede local ou parceiros:** 27, 18, 19, 26.
- **Atualização da plataforma:** 28, 11, 16, 06.
- **Revisão de arquitetura existente:** 29, 01, 02, 16.

## Bibliografia essencial

- Beyer et al., *Site Reliability Engineering* (livro aberto), produção, balanceamento, simplicidade: https://sre.google/sre-book/production-environment/ e https://sre.google/sre-book/load-balancing-frontend/
- Beyer et al., *The Site Reliability Workbook*, projeto de configuração: https://sre.google/workbook/configuration-design/
- Wiggins, *The Twelve-Factor App*: https://12factor.net/
- Verma et al., *Large-scale cluster management at Google with Borg*: https://static.googleusercontent.com/media/research.google.com/en//pubs/archive/43438.pdf
- Agache et al., *Firecracker: Lightweight Virtualization for Serverless Applications*: https://files.usenix.org/s3fs-public/cdn/nsdi20-paper-agache.pdf
- Jonas et al., *Cloud Programming Simplified: A Berkeley View on Serverless Computing*: https://arxiv.org/abs/1902.03383
- Hellerstein et al., *Serverless Computing: One Step Forward, Two Steps Back*: https://www.cidrdb.org/cidr2019/papers/p119-hellerstein-cidr19.pdf
- Burns e Oppenheimer, *Design patterns for container-based distributed systems*: https://files.usenix.org/s3fs-public/cdn/hotcloud16_burns.pdf
- Traugott e Brown, *Why Order Matters: Turing Equivalence in Automated Systems Administration*: https://www.usenix.org/legacy/publications/library/proceedings/lisa02/tech/full_papers/traugott/traugott_html/index.html
- Xu et al., *Early Detection of Configuration Errors* (OSDI 2016): https://files.usenix.org/s3fs-public/cdn/osdi16-xu.pdf
- Tang et al., *Holistic Configuration Management at Facebook*: https://sigops.org/s/conferences/sosp/2015/current/2015-Monterey/printable/008-tang.pdf
- Grigorik, *High Performance Browser Networking*: https://hpbn.co/
- Fowler, *Serverless Architectures*: https://martinfowler.com/articles/serverless.html
- Fowler, *Snowflake Server*, *Immutable Server*, *Phoenix Server*: https://martinfowler.com/bliki/SnowflakeServer.html
- Morris, *Infrastructure as Code*: https://infrastructure-as-code.com/book/
- Documentação do Kubernetes (controladores, agendamento, ciclo de vida): https://kubernetes.io/docs/concepts/
- RFC 9293 (TCP), RFC 1034, 2308, 8767 (DNS), RFC 8446 (TLS 1.3), RFC 8555 (ACME), RFC 7239 (Forwarded): https://www.rfc-editor.org/
- Páginas de padrões do Azure Architecture Center e do AWS Well-Architected: https://learn.microsoft.com/en-us/azure/architecture/patterns/ e https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html
- Richardson, padrões de microsserviços (descoberta, gateway): https://microservices.io/patterns/apigateway.html
- Calçado, *Pattern: Service Mesh*: https://philcalcado.com/2017/08/03/pattern_service_mesh.html
- Varghese et al., *Challenges and Opportunities in Edge Computing*: https://arxiv.org/abs/1609.01967
- WebAssembly, modelo de segurança: https://webassembly.org/docs/security/ e WASI: https://wasi.dev/
- Bytecode Alliance, *Component Model*: https://component-model.bytecodealliance.org/introduction.html
- Cloudflare, *Cloud computing without containers*, limites de Workers, Durable Objects e KV (dados de um fornecedor): https://blog.cloudflare.com/cloud-computing-without-containers/ e https://developers.cloudflare.com/workers/platform/limits/
