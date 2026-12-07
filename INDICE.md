---
resumo: Base de conhecimento de técnicas de engenharia de sistemas, agnóstica a tecnologia, para agentes de IA que projetam e constroem sistemas.
quando_ler: antes de planejar, projetar, revisar ou evoluir qualquer sistema; use como porta de entrada para chegar ao assunto e ao tópico certos.
---
# Base de conhecimento: engenharia de sistemas

## Como usar

1. Identifique o assunto na tabela abaixo pela coluna "Leia quando".
2. Abra o `INDICE.md` do assunto: ele traz as regras-núcleo, o mapa de tópicos e a ordem de leitura por cenário.
3. Abra só os tópicos necessários. Cada tópico tem Conceitos, Regras (DEVE/DEVERIA/EVITAR), Decisões, Checklist, Antipadrões, Exemplo agnóstico e Referências.
4. Siga os links `relacionados` quando a decisão cruzar assuntos.

Os nomes de tecnologia aparecem apenas nas Referências. As regras valem para qualquer stack.

## Sequência sugerida para planejar um sistema novo

1. Planejamento e requisitos: atributos de qualidade, domínio e escopo mínimo viável.
2. Arquitetura e estilos, depois decisões e documentação (registre as escolhas em ADRs).
3. Banco de dados, tempo, dinheiro e identificadores, e ciclo de vida dos dados.
4. APIs e contratos, mensageria e sistemas distribuídos, quando houver mais de um processo.
5. Resiliência, escalabilidade, segurança e multi-tenancy.
6. Testes, entrega contínua, infraestrutura, observabilidade e custo.

## Assuntos

Legenda de status: ✅ pronto · ⏳ pendente

| # | Assunto | Leia quando | Status |
|---|---|---|---|
| 1 | [planejamento-e-requisitos](assuntos/planejamento-e-requisitos/INDICE.md) | for definir requisitos, atributos de qualidade, domínio ou MVP | ✅ |
| 2 | [arquitetura-e-estilos](assuntos/arquitetura-e-estilos/INDICE.md) | for escolher camadas, hexagonal, clean, MVC/MVP/MVVM, monolito ou microsserviços | ✅ |
| 3 | [design-de-codigo](assuntos/design-de-codigo/INDICE.md) | for estruturar código: SOLID, patterns, DDD tático, refatoração | ✅ |
| 4 | [banco-de-dados](assuntos/banco-de-dados/INDICE.md) | for modelar, indexar, otimizar, migrar, particionar ou replicar dados | ✅ |
| 5 | [escalabilidade-e-performance](assuntos/escalabilidade-e-performance/INDICE.md) | a carga crescer ou a latência importar | ✅ |
| 6 | [resiliencia-e-tolerancia-a-falhas](assuntos/resiliencia-e-tolerancia-a-falhas/INDICE.md) | o sistema chamar dependências ou precisar sobreviver a falhas | ✅ |
| 7 | [sistemas-distribuidos-e-consistencia](assuntos/sistemas-distribuidos-e-consistencia/INDICE.md) | houver estado em mais de um nó ou serviço | ✅ |
| 8 | [mensageria-e-processamento-assincrono](assuntos/mensageria-e-processamento-assincrono/INDICE.md) | houver filas, eventos, jobs ou pipelines | ✅ |
| 9 | [apis-e-contratos](assuntos/apis-e-contratos/INDICE.md) | expuser ou consumir APIs, webhooks, SDKs | ✅ |
| 10 | [seguranca-por-design](assuntos/seguranca-por-design/INDICE.md) | sempre: threat modeling, segredos, criptografia, OWASP, privacidade | ✅ |
| 11 | [testes-e-qualidade](assuntos/testes-e-qualidade/INDICE.md) | for definir estratégia de testes e revisão | ✅ |
| 12 | [observabilidade-e-operacao](assuntos/observabilidade-e-operacao/INDICE.md) | o sistema for para produção | ✅ |
| 13 | [entrega-continua](assuntos/entrega-continua/INDICE.md) | for configurar pipeline, deploy, rollback | ✅ |
| 14 | [tempo-dinheiro-e-identificadores](assuntos/tempo-dinheiro-e-identificadores/INDICE.md) | lidar com datas, valores monetários ou IDs | ✅ |
| 15 | [concorrencia-e-estado](assuntos/concorrencia-e-estado/INDICE.md) | houver acesso concorrente ou ciclo de vida de entidades | ✅ |
| 16 | [erros-e-validacao](assuntos/erros-e-validacao/INDICE.md) | for tratar erros e validar entradas | ✅ |
| 17 | [ciclo-de-vida-dos-dados](assuntos/ciclo-de-vida-dos-dados/INDICE.md) | houver retenção, auditoria, backup ou dados pessoais | ✅ |
| 18 | [decisoes-e-documentacao](assuntos/decisoes-e-documentacao/INDICE.md) | tomar decisão arquitetural ou gerir débito técnico | ✅ |
| 19 | [arquitetura-de-clientes](assuntos/arquitetura-de-clientes/INDICE.md) | construir front-end web ou mobile | ✅ |
| 20 | [custo-e-eficiencia](assuntos/custo-e-eficiencia/INDICE.md) | custo for restrição ou critério | ✅ |
| 21 | [sociotecnico](assuntos/sociotecnico/INDICE.md) | definir times, ownership, experiência do desenvolvedor | ✅ |
| 22 | [multi-tenancy](assuntos/multi-tenancy/INDICE.md) | atender múltiplos clientes na mesma instalação | ✅ |
| 23 | [componentes-comuns-de-produto](assuntos/componentes-comuns-de-produto/INDICE.md) | precisar de busca, arquivos, notificações, import/export, relatórios | ✅ |
| 24 | [ia-como-componente](assuntos/ia-como-componente/INDICE.md) | usar LLM ou ML dentro do sistema | ✅ |
| 25 | [integracao-e-legado](assuntos/integracao-e-legado/INDICE.md) | integrar com sistemas legados ou terceiros | ✅ |
| 26 | [infraestrutura-e-runtime](assuntos/infraestrutura-e-runtime/INDICE.md) | definir ambientes, configuração, rede, IaC | ✅ |
| 27 | [produto-ux-e-processo](assuntos/produto-ux-e-processo/INDICE.md) | ligar descoberta de produto e processo às decisões técnicas | ✅ |
| 28 | [dominios-especializados](assuntos/dominios-especializados/INDICE.md) | construir sistema de tempo real, embarcado/IoT ou jogo | ✅ |
| 29 | [identidade-e-acesso](assuntos/identidade-e-acesso/INDICE.md) | houver login, sessões, permissões ou identidade entre serviços | ✅ |
| 30 | [engenharia-de-dados-e-analitica](assuntos/engenharia-de-dados-e-analitica/INDICE.md) | houver ETL, pipelines, streams, warehouse ou qualidade de dados | ✅ |
| 31 | [geoespacial-e-localizacao](assuntos/geoespacial-e-localizacao/INDICE.md) | houver coordenadas, mapas, proximidade, geocodificação, rotas ou rastreamento | ✅ |

## Entrevistas

[`entrevistas/INDICE.md`](entrevistas/INDICE.md): 85 perguntas reais de entrevista técnica (30 de system design, 20 de incidentes, 15 de orientação a objetos e 20 conceituais), cada uma com a solução recomendada e links para os tópicos deste atlas, mais 60 casos reais de empresas que resolveram problemas de forma criativa (contador de likes do Instagram, Snowflake do Twitter, outage da Meta em 2021 e outros). Diferente dos tópicos, as respostas citam produtos no corpo do texto.

## Bastidores
`_pesquisa/` guarda a lista de assuntos e fronteiras (`assuntos.json`), o modelo de tópico, os tópicos definidos por assunto e o registro de todas as fontes abertas. O agente consumidor não precisa ler essa pasta.
