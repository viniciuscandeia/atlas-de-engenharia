---
assunto: sociotecnico
topico: plataforma-interna-como-produto
resumo: "Como tratar a plataforma interna como produto com clientes internos: escopo mínimo viável, caminho pavimentado opcional, autosserviço, adoção, financiamento, medição e falhas típicas."
quando_ler: "ao decidir criar, escopar, reorganizar ou medir um time ou uma plataforma interna que atende outros times de engenharia"
relacionados: [sociotecnico/04-carga-cognitiva-de-times, sociotecnico/05-topologias-de-times, sociotecnico/07-coordenacao-e-dependencias-entre-times, sociotecnico/13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor, sociotecnico/22-antipadroes-e-criterios-de-escolha-sociotecnicos]
---
# Plataforma interna como produto

## Conceitos

**Plataforma interna.** Conjunto integrado de capacidades (provisionar, construir, implantar, observar, proteger, obter identidade e segredos) apresentado aos times de produto por interfaces consistentes: portal, API, linha de comando, modelos de projeto, documentação. Os clientes são apenas internos. A plataforma pode oferecer uma capacidade sem implementá-la: um fornecedor gerenciado ou outro time pode operar o serviço por trás da interface.

**Plataforma não é só software.** Inclui documentação, consultoria, suporte, treinamento, divulgação, modelos e diretrizes. A parte humana é metade do produto.

**Plataforma como produto.** Os desenvolvedores são clientes. O time de plataforma pesquisa necessidades, mantém roadmap, prioriza por demanda comum a muitos times, mede satisfação e uso, divulga e dá suporte. Um time de infraestrutura tradicional entrega projetos, atende por fila de chamados e mede a si mesmo por disponibilidade e volume atendido; o time de produto de plataforma entrega capacidades de autosserviço e mede o resultado nos clientes (tempo até a primeira mudança em produção, adoção, satisfação).

**Autosserviço.** Característica definidora. Existe para eliminar acoplamento por backlog: uma tarefa que espera na fila de outro time leva muito mais tempo decorrido. Um relato de caso, em uma empresa de telecomunicações, mediu 10 a 12 vezes; trate como ilustração e meça a sua fila. Autosserviço cobre provisionamento, configuração e operação. Um formulário que cria um recurso a partir de modelo fixo, mas exige chamado para qualquer alteração, é fachada de autosserviço.

**Caminho pavimentado (golden path).** Fluxo de ponta a ponta já montado e mantido pela plataforma para o caso mais comum (por exemplo: criar serviço, construir, testar, escanear, implantar, observar). É o padrão cômodo, não uma obrigação. Quem sai do caminho assume o custo de manter a alternativa. Variante: capacidades composáveis ("tijolos") em vez de um trilho único, para evitar a gaiola de ouro.

**Plataforma mínima viável (thinnest viable platform).** A camada mais fina que acelera os times de produto sem criar dependências novas. No extremo, uma página de documentação com procedimentos padrão já é plataforma. Cresce por necessidade comprovada, em cima de implementações gerenciadas existentes.

**Relação com topologias de times.** O time de plataforma existe para reduzir a carga cognitiva dos times alinhados ao fluxo de valor (ver [04](./04-carga-cognitiva-de-times.md)). O modo de interação dominante é "como serviço" (baixa interação, fronteira clara); colaboração intensa é temporária, para descobrir e co-criar capacidades novas; facilitação por times habilitadores apoia a adoção (ver [05](./05-topologias-de-times.md)).

**Fora de escopo.** Mecânica de infraestrutura como código, ambientes e modelos de computação: ver [infraestrutura-e-runtime](../infraestrutura-e-runtime/). Pipeline de implantação: ver [entrega-continua](../entrega-continua/). Decisão construir × comprar de componentes da plataforma: ver [custo-e-eficiencia](../custo-e-eficiencia/) e [decisoes-e-documentacao](../decisoes-e-documentacao/).

## Regras

1. **DEVE** definir o problema que a plataforma resolve antes de construir (reduzir tempo até produção, conformidade por padrão, custo, onboarding), com meta ligada a resultado de negócio ou organizacional. Porque: "reduzir carga cognitiva" costuma ser sintoma, e problemas diferentes pedem serviços diferentes.
2. **DEVE** identificar os usuários reais e os que influenciam a escolha (gerentes, parceiros terceirizados, desenvolvedores não profissionais), não só o desenvolvedor típico. Porque: persona ignorada bloqueia a adoção mesmo com boa tecnologia.
3. **DEVE** priorizar por jornadas do usuário (criar serviço, implantar, depurar incidente, onboarding), ordenadas por número de times na jornada e por quanto a plataforma ajuda. Porque: evita construir capacidade que só um time usa.
4. **DEVE** começar pela menor plataforma útil: o caminho pavimentado do fluxo mais frequente, claramente melhor que a alternativa manual. Porque: plataforma grande lançada de uma vez chega obsoleta e sem validação.
5. **DEVE** começar com um ou poucos times de produto engajados, desenvolver junto com eles e usá-los como defensores para os demais. Porque: feedback detalhado cedo e prova social valem mais que anúncio.
6. **DEVE** oferecer autosserviço real nos casos majoritários: provisionar, configurar, operar e diagnosticar sem abrir chamado. Porque: sem isso o time de plataforma vira fila e o acoplamento por backlog se mantém.
7. **DEVE** tornar a plataforma atraente o bastante para que usá-la seja mais fácil que construir a própria: onboarding rápido e barato, exemplos, documentação, seguro e conforme por padrão, atualizado. Porque: plataforma não se sustenta apenas por mandato.
8. **DEVE** manter um time de produto estável e de longa duração, com responsabilidade de construir e operar a plataforma, financiado de forma contínua e não por projeto. Porque: plataforma sem dono permanente degrada e perde o cliente.
9. **DEVE** manter os times de produto responsáveis por operar o que implantam na plataforma; o time de plataforma responde pela disponibilidade dos serviços da plataforma. Porque: suporte centralizado de aplicações reproduz o gargalo que a plataforma devia remover.
10. **DEVE** declarar a fronteira de responsabilidade do time de plataforma e o tratamento de pedidos fora dela (quem atende, onde está a documentação, a quem recorrer). Porque: sem fronteira, o time vira depósito de todo problema.
11. **DEVE** reservar capacidade explícita para divulgação e capacitação (a literatura relata cerca de um terço em casos de adoção ampla) e planejar etapas: conhecimento, interesse, experimentação, adoção. Porque: qualidade técnica não gera adoção sozinha.
12. **DEVE** medir adoção, satisfação, tempo de entrega e confiabilidade de forma combinada, começando com métodos simples (pesquisa curta, contagem de uso). Porque: uma métrica isolada permite ganhar produtividade perdendo estabilidade, ou o inverso.
13. **DEVERIA** tornar o caminho pavimentado opcional, com custo visível para quem sai dele; reservar obrigatoriedade a requisitos de segurança e conformidade, e implementá-la como padrão embutido, não como burocracia. Porque: mandato remove a pressão por qualidade e gera uso em sombra.
14. **DEVERIA** projetar capacidades composáveis, usáveis de forma independente, com APIs e modelo de contribuição para que outros times acrescentem componentes. Porque: reduz o gargalo central e evita a gaiola de ouro.
15. **DEVERIA** dar feedback claro de resultado (erros acionáveis, registros, diagnóstico) em cada capacidade. Porque: é o fator mais associado a boa experiência do usuário da plataforma.
16. **DEVERIA** incluir gestão de produto desde o início e composição multidisciplinar (infraestrutura, desenvolvimento de aplicações, design, capacitação). Porque: sem quem represente o usuário, o roadmap segue a preferência técnica do time.
17. **DEVERIA** colher soluções que já funcionam em times de produto e transformá-las em capacidade de plataforma, em vez de inventar do zero. Porque: reduz risco de construir o que ninguém precisa.
18. **EVITAR** renomear a área de infraestrutura ou operações como "plataforma" sem mudar forma de trabalho, fila e dono. Porque: o resultado é o mesmo modelo de chamados com outro nome.
19. **EVITAR** camadas de times de plataforma que preservam silos tecnológicos sob o rótulo de plataforma. Porque: cada camada acrescenta dependência e latência.
20. **EVITAR** criar um time "DevOps" separado como intermediário entre desenvolvimento e operação. Porque: recria a barreira que a plataforma deveria remover.
21. **EVITAR** padronizar à força a implementação interna dos times. Porque: o ganho é uniformidade, o custo é a autonomia; a troca deve ser consciente (aceitar menos uniformidade é pré-requisito).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Poucos times (ordem de dezenas de engenheiros) e a dor é pontual | Não crie time de plataforma; documente o caminho comum e deixe um time habilitador ou um responsável de meio período | Avalie time de plataforma quando a mesma dor se repetir em vários times |
| Vários times reinventam a mesma capacidade (pipeline, banco, observabilidade) e perdem tempo nisso | Crie plataforma mínima para a capacidade mais repetida e frequente | Mantenha só documentação e exemplos |
| Capacidade já existe como serviço gerenciado | Ofereça camada fina de acesso, padrões e documentação | Construa só se não houver fornecedor nem time interno que a ofereça |
| Time de produto precisa de algo que a plataforma não cobre | Permita sair do caminho e assumir o custo; avalie harvest da solução para a plataforma se outros precisarem | Se for requisito de segurança ou conformidade, incorpore ao padrão da plataforma |
| Capacidade nova ainda é incerta | Modo de colaboração temporário com um time parceiro, depois empacote como serviço | Se já é estável e conhecida, entregue direto como autosserviço |
| Adoção baixa com tecnologia boa | Investigue personas, jornadas e divulgação antes de mexer na tecnologia | Se a causa for qualidade ou ajuste ao fluxo, corrija o produto |
| Pressão por mandato de uso | Use mandato apenas para requisito de conformidade, por padrão embutido; mantenha o restante opcional | Se o único motivo for métrica de adoção, melhore a proposta de valor |
| Time de plataforma sobrecarregado por pedidos | Defina fronteira, rota de autoatendimento e rota para pedidos fora do escopo | Se o volume for legítimo, transforme os pedidos recorrentes em capacidade de autosserviço |
| Financiamento por projeto | Migre para equipe estável de longa duração com roadmap | Se impossível, trate a plataforma como risco de abandono e reduza o escopo |

> Nota (posição minoritária): parte da literatura de mercado trata o caminho pavimentado como trilho único com mandato forte, em organizações grandes com conformidade pesada. A posição dominante (modelo de caminho pavimentado opcional, livros e guias de times) é opcional e atrativo, com obrigatoriedade restrita a segurança e conformidade embutidas.

> Nota (posição minoritária): critérios numéricos de quando começar variam. Um dos autores de livro sobre o tema aponta a faixa de aproximadamente 50 a 80 engenheiros como ponto em que colaboração direta deixa de bastar (citado por conhecimento consolidado; não aberto). O guia de referência de nuvem nativa não dá limiar e exige apoio de liderança e valor mensurável.

## Checklist

**Ao planejar**

- [ ] Problema e meta escritos, ligados a resultado organizacional.
- [ ] Usuários e influenciadores identificados, com jornadas priorizadas por volume e impacto.
- [ ] Escopo inicial: um caminho pavimentado para o fluxo mais frequente.
- [ ] Time estável, com gestão de produto e financiamento contínuo.
- [ ] Fronteira de responsabilidade e rota para pedidos fora do escopo definidas.
- [ ] Um a poucos times parceiros iniciais escolhidos.
- [ ] Plano de adoção com etapas e capacidade reservada para divulgação e capacitação.
- [ ] Métricas combinadas escolhidas antes do lançamento (adoção, satisfação, tempo de entrega, estabilidade).
- [ ] Decisão explícita sobre o que é opcional e o que é obrigatório (e por quê).
- [ ] Times de produto assumem a operação do que implantam.

**Ao revisar**

- [ ] A maior parte dos casos comuns se resolve sem chamado.
- [ ] Usar a plataforma é mais fácil que a alternativa própria.
- [ ] Sair do caminho é possível e o custo é claro.
- [ ] Capacidades são composáveis e há modelo de contribuição.
- [ ] Erros e diagnósticos são acionáveis.
- [ ] Adoção e retenção, satisfação, tempo para novo serviço e primeira mudança de novo integrante estão sendo coletados.
- [ ] Capacidade do time de plataforma é compatível com o número e a diversidade dos usuários.
- [ ] Padrões estão atualizados e capacidades obsoletas têm plano de retirada.
- [ ] Nenhum sinal de plataforma imposta ou de fila de chamados (ver antipadrões).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Time de plataforma é fila de chamados; tempo de espera domina o lead time dos times | Substituir pedidos recorrentes por autosserviço; medir tempo de fila |
| Plataforma lançada sem pesquisa com usuários ("construa e eles virão") | Entrevistas, jornadas, time parceiro, entregas pequenas |
| Padrões impostos de cima, times criam alternativas por fora (uso em sombra) | Tornar opcional, resolver a dor que gerou o desvio, restringir obrigatoriedade ao essencial |
| Plataforma única e rígida que ignora perfis diferentes (dados, mobile, legado) | Capacidades composáveis, restrições habilitadoras, caminhos por perfil |
| Plataforma gigante lançada de uma vez, sem uso real | Plataforma mínima viável e crescimento por necessidade comprovada |
| Time de plataforma é depósito de todo problema | Fronteira explícita, rota para fora do escopo, portal que informa a quem recorrer |
| Mudança de nome da área de infraestrutura para "plataforma" | Mudar dono, forma de trabalho, interface e métricas |
| Camadas de times de plataforma replicando silos | Reduzir camadas; interfaces claras como serviço |
| Adoção tratada como automática | Reservar capacidade de divulgação, capacitação e acompanhamento |
| Medição só de entrega, ou só de satisfação | Painel combinado: adoção, satisfação, tempo de entrega, estabilidade |
| Plataforma sem dono permanente, financiada por projeto | Equipe estável e orçamento contínuo |
| Métricas de adoção usadas para justificar mandato | Tratar adoção baixa como sinal de produto, não de desobediência |
| Time de produto transfere a operação de suas aplicações à plataforma | Reafirmar responsabilidade de operar o que se implanta |

## Exemplo agnóstico

Roteiro de produto de uma plataforma mínima, em pseudocódigo neutro.

```
problema:     "novo serviço leva semanas até a primeira implantação em produção"
meta:         tempo_ate_primeira_implantacao: de 20 dias para 2 dias, em 2 trimestres
usuarios:     [equipes de produto, gerentes de entrega, parceiros externos]
jornadas:
  - criar_servico    (times_envolvidos=12, ajuda_da_plataforma=alta)  prioridade 1
  - depurar_producao (times_envolvidos=12, ajuda_da_plataforma=media) prioridade 2
  - onboarding       (times_envolvidos= 6, ajuda_da_plataforma=media) prioridade 3

fase_1 (parceiros: 2 times):
  caminho_pavimentado "servico_padrao":
    modelo_de_projeto -> build -> testes -> varredura_de_seguranca -> implantacao -> observabilidade
  interface: portal + linha_de_comando; documentacao + exemplo funcionando
  autosserviço: criar, configurar, reverter, ver logs sem chamado
  opcional: sim; sair do caminho => time assume manutenção da alternativa
  obrigatorio: apenas politicas de seguranca, embutidas como padrao do caminho

fronteira:
  plataforma responde por: disponibilidade dos servicos da plataforma, interface, documentacao
  times de produto respondem por: operar suas aplicacoes
  fora do escopo: indicar documento/time responsavel; registrar para analise de demanda

metricas (revisao mensal, lidas em conjunto):
  adocao:       times_ativos / times_alvo ; retencao_trimestral
  satisfacao:   pesquisa_curta (nota + comentario) a cada 90 dias
  eficiencia:   tempo_de_pedido_ate_entrega ; dias_ate_primeira_mudanca_de_novo_integrante
  entrega:      # ver entrega-continua/15
    vazao:         tempo_de_espera_de_mudanca ; frequencia_de_implantacao ; tempo_de_recuperacao_de_implantacao_com_falha
    instabilidade: taxa_de_falha_de_mudanca ; taxa_de_retrabalho_de_implantacao
  sinais_ruins: chamados_recorrentes_por_tema ; uso_fora_do_caminho_sem_motivo_declarado

capacidade_do_time: ~1/3 dedicado a divulgacao, capacitacao e suporte a adocao
```

## Referências

**Livros**

- Matthew Skelton e Manuel Pais, *Team Topologies*, capítulos sobre times de plataforma e modos de interação (não aberto: citado por conhecimento consolidado) — confirmado pela página oficial https://teamtopologies.com/key-concepts — embasa: plataforma como serviço para times alinhados ao fluxo, plataforma mínima viável, carga cognitiva.
- Camille Fournier e Ian Nowland, *Platform Engineering: A Guide for Technical, Product, and People Leaders*, O'Reilly, 2024, partes sobre produto e adoção (não aberto: citado por conhecimento consolidado; a página da editora retornou acesso negado) — confirmado por https://dora.dev/capabilities/platform-engineering/ e https://www.thoughtworks.com/radar/techniques/platform-engineering-product-teams — embasa: tratar usuários internos como clientes, gestão de produto da plataforma, adoção.

**Artigos/papers**

- CNCF TAG App Delivery, *CNCF Platforms White Paper* — https://tag-app-delivery.cncf.io/whitepapers/platforms/ — embasa: definição, atributos (produto, autosserviço, opcional, composável, seguro por padrão), plataforma mínima viável, adoção gradual, métricas, desafios.

**Blogs**

- Evan Bottcher, "What I Talk About When I Talk About Platforms", martinfowler.com — https://martinfowler.com/articles/talk-about-platforms.html — embasa: autosserviço contra acoplamento por backlog, relato de espera de 10 a 12 vezes, plataforma atraente e opcional, time de produto de longa duração, pré-requisitos de financiamento e responsabilidade de operar.
- Red Hat, "Why platform engineering fails to scale: product and adoption design practice" — https://www.redhat.com/es/blog/why-platform-engineering-fails-scale-product-and-adoption-design-practice — embasa: problema, usuários reais, jornadas, fronteira de responsabilidade, capacidade para divulgação e adoção.
- Thoughtworks Technology Radar, "Platform engineering product teams" — https://www.thoughtworks.com/radar/techniques/platform-engineering-product-teams — embasa: antipadrões de rotular times, camadas de plataforma, modelo de chamados, "DevOps" como time separado.

**Sites/guias de referência**

- DORA, "Platform engineering" — https://dora.dev/capabilities/platform-engineering/ — embasa: como começar (mínimo viável, gestão de produto), armadilhas (ticket-ops, torre de marfim, grande lançamento, gaiola de ouro) e medição combinada.
- Team Topologies, "Key concepts" — https://teamtopologies.com/key-concepts — embasa: definição de time de plataforma, plataforma mínima viável, modo como serviço, carga cognitiva.
