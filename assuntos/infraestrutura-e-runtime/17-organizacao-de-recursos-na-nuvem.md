---
assunto: infraestrutura-e-runtime
topico: organizacao-de-recursos-na-nuvem
resumo: "Como dividir a nuvem em contas ou projetos, hierarquia com herança de política, convenções de nomes e rótulos, cotas, regiões, barreiras de proteção e a base mínima (zona de aterrissagem) entregue antes da primeira carga."
quando_ler: "ao desenhar a estrutura de contas e ambientes de um sistema novo, ao definir convenções de nomes e rótulos, ao planejar cotas e regiões, ou antes de provisionar a primeira carga em um provedor de nuvem"
relacionados: [infraestrutura-e-runtime/14-ambientes-e-paridade, infraestrutura-e-runtime/15-infraestrutura-como-codigo, infraestrutura-e-runtime/16-infraestrutura-imutavel, infraestrutura-e-runtime/26-segmentacao-de-rede, infraestrutura-e-runtime/27-conectividade-privada-e-trafego-de-saida, infraestrutura-e-runtime/28-manutencao-e-atualizacao-da-plataforma-de-execucao]
---
# Organização de recursos na nuvem: contas, hierarquia e convenções

## Conceitos

**Contêiner de isolamento.** Todo provedor de nuvem agrupa recursos em uma unidade administrativa (aqui chamada de *conta*; em alguns provedores é *projeto* ou *assinatura*). A conta é, ao mesmo tempo: (1) fronteira de identidade e acesso (por padrão nada cruza a fronteira sem permissão explícita), (2) unidade de cobrança e de relatório de custo, (3) escopo de cotas e de limites de taxa de API, (4) raio de impacto de erro de configuração, credencial vazada ou ação maliciosa. Dividir a nuvem em várias contas é a ferramenta primária de isolamento; segmentos dentro de uma única conta são isolamento mais fraco e dependem de disciplina contínua.

**Carga (workload).** Conjunto de componentes que juntos entregam valor de negócio (um site, um backend, uma plataforma analítica). É a unidade natural de propriedade e a que costuma receber um conjunto próprio de contas, uma por ambiente.

**Hierarquia de recursos.** Árvore com raiz única (organização), nós intermediários de agrupamento (unidades organizacionais, pastas ou grupos de gerenciamento) e folhas (contas). Políticas e permissões atribuídas a um nó são herdadas por todos os descendentes. A política efetiva de uma conta é a soma do que é aplicado nela com o que herda dos ancestrais. O ganho é governar centenas de contas editando poucos nós.

**Barreira de proteção (guardrail).** Regra aplicada acima do recurso, no nível da organização ou de um nó da hierarquia. *Preventiva*: impede a ação (nega criar recurso em região não aprovada). *Detectiva*: observa o estado e sinaliza desvio (alerta recurso sem rótulo obrigatório). Barreira não concede acesso; apenas limita o teto do que qualquer identidade na subárvore pode fazer. A concessão de acesso é tema de identidade e acesso (ver `../identidade-e-acesso/` e `../seguranca-por-design/`).

**Zona de aterrissagem (landing zone, base de nuvem).** Ambiente pré-configurado, multiconta, com hierarquia, barreiras, identidade, registro de auditoria, conectividade e monitoramento já instalados, para onde as cargas "pousam". Divide-se em dois papéis: a **plataforma** (fundação central mantida por uma equipe de plataforma) e as **zonas de carga** (contas entregues às equipes de produto, que operam dentro das barreiras da plataforma). A zona de aterrissagem é construída antes da primeira carga corporativa e evolui de forma incremental; a primeira versão raramente é a final.

**Cota e limite.** Teto numérico imposto pelo provedor por conta e por região (número de instâncias de um tipo, de redes, de balanceadores) e teto de taxa de chamadas à API. Distinguem-se *cota ajustável* (aumenta por solicitação, com prazo de atendimento), *limite fixo* (não aumenta; exige desenho) e *restrição de recurso* (limite intrínseco do tipo do recurso, como tamanho máximo de volume ou vazão). Cota é restrição de projeto, não detalhe operacional.

**Nome e rótulo.** Nome identifica o recurso e, na maioria dos provedores, é imutável após a criação; por isso só deve conter informação permanente. Rótulo (tag, label) é metadado chave-valor mutável, usado para filtrar, alocar custo, automatizar e responsabilizar. O nome responde "o que é"; o rótulo responde "de quem é, para quê, em que estado de ciclo de vida".

## Regras

1. **DEVE** usar mais de uma conta desde a primeira carga de produção; no mínimo separar produção de não produção, e a fundação (auditoria, rede compartilhada) das cargas. Porque: migrar de conta única para multiconta depois, com recursos já interligados, é caro e arriscado.
2. **DEVE** tratar a conta como unidade de isolamento de produção: uma carga em produção, uma conta de produção própria (ou um pequeno conjunto de cargas fortemente relacionadas com mesma propriedade e mesmo perfil de risco). Porque: limita raio de impacto, cota e custo à carga.
3. **DEVE** isolar dados sensíveis ou regulados em contas dedicadas, com poucas identidades com acesso. Porque: restringir no nível da conta é mais simples e mais difícil de contornar que restringir recurso a recurso numa conta grande.
4. **DEVE** manter uma hierarquia rasa e orientada a **política**, não a organograma: agrupar contas por requisito comum de governança (fundação, cargas de produção, cargas de não produção, experimentação, suspensas), pois cada nível existe para receber uma política distinta. Porque: hierarquias que espelham a estrutura da empresa quebram a cada reorganização; hierarquias profundas tornam a herança ilegível.
5. **DEVE** aplicar barreiras no nível da organização ou de nó da hierarquia, em vez de recurso a recurso. Porque: é a única forma de garantir que contas novas já nasçam protegidas.
6. **DEVE** testar toda barreira nova ou alterada em um nó de homologação de política antes de aplicá-la a cargas reais. Porque: uma negação ampla mal escrita interrompe provisionamento e operação de dezenas de contas de uma vez.
7. **DEVE** manter contas de fundação separadas das cargas: auditoria/registro de logs imutável, segurança, rede compartilhada, identidade, gestão. Porque: quem opera uma carga não pode apagar a própria trilha de auditoria.
8. **DEVE** centralizar o registro de auditoria da organização em conta própria, com escrita só por serviço e retenção protegida, habilitado em todas as contas e regiões. Porque: sem trilha central não há investigação nem conformidade.
9. **DEVE** definir convenção de nomes e dicionário de rótulos antes de criar o primeiro recurso e aplicar ambos por código e por barreira. Porque: renomear é impossível ou destrutivo, e rótulo faltante inviabiliza custo, propriedade e automação.
10. **DEVE** codificar no nome apenas atributos permanentes (tipo do recurso, carga, ambiente, região quando aplicável, sequencial) e mover o que muda (dono, centro de custo, versão, classificação) para rótulos. Porque: nomes não mudam, donos e centros de custo mudam.
11. **DEVE** respeitar o escopo de unicidade do nome por tipo de recurso: nomes globais (que viram parte de endereço público) precisam de componente que garanta unicidade e não podem vazar informação sensível. Porque: colisão global só aparece na hora de criar.
12. **DEVE** definir um conjunto mínimo obrigatório de rótulos (proprietário/equipe, carga ou aplicação, ambiente, centro de custo ou código de alocação, classificação de dados) com chaves e valores permitidos padronizados (mesma capitalização, mesmo separador, lista fechada de valores). Porque: `env`, `Env` e `environment` viram três dimensões diferentes e quebram qualquer relatório.
13. **DEVE** impor rótulos obrigatórios com controle preventivo (negar criação sem eles) onde o provedor suportar, e com varredura detectiva onde não suportar. Porque: rotulagem manual e voluntária degrada em semanas.
14. **EVITAR** (proibido na prática) colocar dados pessoais, segredos ou informação confidencial em nomes ou valores de rótulo. Porque: esses campos aparecem em faturas, logs e consoles e não recebem o tratamento de dado de cliente.
15. **DEVE** levantar as cotas e restrições dos serviços usados antes de implantar, em cada conta e região de destino, e registrar o resultado no repositório da carga. Porque: o provedor aplica o padrão de cada região, que difere entre regiões e pode não comportar o pico planejado.
16. **DEVE** monitorar uso versus cota com alerta em limiar (por exemplo 70–80%) e manter folga entre uso e cota que comporte falha de zona ou região (o tráfego redirecionado soma-se ao uso). Porque: o evento que exige mais capacidade (escala, failover) é o mesmo que estoura a cota.
17. **DEVE** conhecer o processo e o prazo de pedido de aumento de cota e iniciá-lo antes do lançamento, nunca durante o incidente; quando o limite for fixo, resolver por desenho (dividir a carga em mais contas ou regiões). Porque: nem toda cota aumenta, e aumento pode levar dias.
18. **DEVERIA** automatizar a criação de contas (fábrica de contas, ou *vending*) a partir de um pedido padronizado, aplicando a base mínima, rótulos, barreiras, conectividade e orçamento automaticamente. Porque: criação manual gera contas desiguais e freia as equipes.
19. **DEVERIA** declarar toda a estrutura (hierarquia, políticas, contas, rótulos, cotas pedidas) como código versionado, com revisão e pipeline (ver [15-infraestrutura-como-codigo](./15-infraestrutura-como-codigo.md)). Porque: a fundação é a parte da infraestrutura que mais precisa de histórico de mudança e de revisão.
20. **DEVERIA** ter um nó de experimentação (sandbox) com contas desconectadas de serviços e dados corporativos, com orçamento e limpeza automática. Porque: dá liberdade sem expor produção.
21. **DEVERIA** reservar um nó para contas em quarentena/suspensas e outro para contas em migração, com política restritiva ou específica. Porque: contas comprometidas ou em transição não podem herdar a política de produção nem ficar sem governança.
22. **DEVERIA** restringir regiões e zonas utilizáveis por barreira preventiva, listando só as aprovadas. Porque: reduz superfície de ataque, de custo e de cota monitorada.
23. **EVITAR** conta única compartilhada por todas as cargas e ambientes. Porque: raio de impacto total, cota compartilhada e permissões coarse.
24. **EVITAR** uma conta por recurso ou por microsserviço sem automação madura. Porque: o custo operacional (rede, identidade, observabilidade) cresce mais rápido que o ganho; a quantidade de contas deve acompanhar a capacidade de automatizar sua gestão.
25. **EVITAR** hierarquia por equipe ou por cargo. Porque: equipes mudam; o requisito de política persiste.
26. **EVITAR** convenções diferentes por equipe sem catálogo central. Porque: impede busca, custo e inventário transversal.
27. **EVITAR** depender de console para criar contas, aplicar rótulos ou pedir cotas. Porque: sem registro, a base não é reproduzível.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Ambientes de uma carga com controles diferentes (acesso a dados, quem implanta, cota, custo) | Uma conta por ambiente por carga (desenvolvimento, teste, produção) | Se ambientes têm o mesmo perfil de risco e a mesma propriedade e a carga é pequena, agrupar não produção em uma conta, mantendo produção separada |
| Primeira carga de um projeto novo | Pelo menos: conta de fundação (auditoria), conta de não produção, conta de produção | Conta única só para estudo descartável sem dado real |
| Carga com dado regulado ou muito sensível | Conta dedicada com poucos acessos e barreiras mais restritivas, em nó próprio | Conta de produção comum com controles de dado no recurso (isolamento mais fraco) |
| Várias cargas relacionadas, mesma equipe, mesmo risco | Podem compartilhar uma conta por ambiente | Se equipes ou perfis de risco diferem, uma conta por carga |
| Limite de cota fixo ou taxa de API é gargalo | Dividir a carga entre contas (ou regiões) para multiplicar o teto | Cota ajustável: pedir aumento com antecedência e monitorar |
| Número de contas passa de poucas dezenas | Fábrica de contas e hierarquia por política | Poucas contas: processo manual documentado, mas já em código |
| Organização pequena, sem equipe de plataforma | Base mínima enxuta (item abaixo) e modelo de referência pronto do provedor ou do mercado como ponto de partida | Equipe de plataforma própria: construir zona de aterrissagem sob medida |
| Precisa de rede compartilhada entre contas | Conta de rede/conectividade central e redes por ambiente conectadas a ela (ver [26-segmentacao-de-rede](./26-segmentacao-de-rede.md) e [27-conectividade-privada-e-trafego-de-saida](./27-conectividade-privada-e-trafego-de-saida.md)) | Carga isolada sem dependência de rede corporativa: rede própria na conta |
| Nome do recurso precisa de unicidade global | Incluir componente de unicidade (carga, ambiente, sufixo curto) e verificar disponibilidade em código | Escopo da conta ou do grupo de recursos: nome simples e sequencial |
| Atributo muda ao longo do tempo (dono, centro de custo, versão) | Rótulo | Atributo permanente (tipo, carga, ambiente): nome |
| Provedor não permite rótulo em certo tipo de recurso | Agrupar o recurso em contêiner rotulável (grupo, conta) e registrar o inventário | Se nem isso for possível, codificar o mínimo no nome |
| Restringir regiões | Barreira preventiva com lista de regiões aprovadas, com exceções de serviços globais | Região por padrão é a mais próxima do usuário/dado; não aprovar regiões que a equipe não consegue operar |
| Região e zona para provisionar | Escolher por: requisito legal de localização de dado, latência, disponibilidade do serviço necessário, cota disponível, preço; implantar em ao menos duas zonas para produção | Para multirregião e domínios de falha ver `../resiliencia-e-tolerancia-a-falhas/` |

> Nota (posição minoritária): parte dos autores aceita agrupar várias cargas pequenas, mesmo de equipes distintas, em poucas contas compartilhadas por ambiente enquanto a operação multiconta é imatura, abrindo contas dedicadas só quando o risco ou a cota exigem. A orientação dominante dos provedores é separar por carga desde o início, desde que a criação de contas seja automatizada. Este tópico adota a posição dominante, com a exceção acima como atalho consciente.

> Nota (convenção de hierarquia): há divergência de nomenclatura entre provedores (unidade organizacional, pasta, grupo de gerenciamento; conta, projeto, assinatura), e a profundidade máxima da árvore e o suporte a rótulos variam. Os princípios deste tópico valem para todos; confirmar limites específicos na documentação do provedor antes de fixar o desenho.

### Base mínima antes da primeira carga

| Elemento | Conteúdo mínimo |
|---|---|
| Organização e hierarquia | Raiz única, nós: fundação (segurança, infraestrutura/rede), cargas (produção e não produção), experimentação, suspensas |
| Contas de fundação | Auditoria/registro central, segurança, conectividade ou rede compartilhada, gestão |
| Identidade | Federação com o diretório corporativo, acesso por papéis temporários, sem usuários locais de longa duração; conta de administração raiz protegida e fora do uso diário (detalhe em `../identidade-e-acesso/`) |
| Barreiras preventivas | Regiões permitidas, proibição de desativar auditoria e de remover a conta da organização, proibição de exposição pública de armazenamento, rótulos obrigatórios onde suportado |
| Barreiras detectivas | Verificação contínua de configuração (rótulos, exposição, criptografia, desvio) com alerta para a equipe dona |
| Registro e monitoramento | Trilha de auditoria organizacional, retenção protegida, alerta de atividade da conta raiz e de mudança de política |
| Custo | Orçamento e alerta por conta; rótulos de alocação ativados (modelagem em `../custo-e-eficiencia/`) |
| Cotas | Inventário de cotas por serviço e região, alertas e pedidos antecipados |
| Rede base | Faixas de endereço planejadas sem sobreposição entre contas, conectividade central, DNS e saída controlada (ver [26-segmentacao-de-rede](./26-segmentacao-de-rede.md)) |
| Entrega | Pipeline de infraestrutura com identidade própria e acesso mínimo, repositório da fundação, fábrica de contas |
| Dono | Equipe de plataforma nomeada, com processo de exceção às barreiras |

## Checklist

**Ao planejar**

- [ ] Cargas listadas, com dono, ambientes e classificação de dados.
- [ ] Decidido: uma conta por carga e ambiente, e quais cargas compartilham.
- [ ] Hierarquia desenhada por requisito de política (fundação, produção, não produção, experimentação, suspensas), não por organograma.
- [ ] Contas de fundação definidas: auditoria, segurança, rede, gestão.
- [ ] Barreiras preventivas e detectivas listadas e um nó de homologação de política previsto.
- [ ] Convenção de nomes documentada: componentes, ordem, delimitador, abreviações, limites de tamanho, escopo de unicidade.
- [ ] Dicionário de rótulos: chaves obrigatórias, valores permitidos, capitalização, quem define novos.
- [ ] Cotas e restrições levantadas por serviço, conta e região de destino; pedidos de aumento planejados com prazo.
- [ ] Regiões e zonas escolhidas e justificadas (legal, latência, serviço, cota, preço).
- [ ] Faixas de endereço de rede alocadas sem sobreposição entre contas e com o ambiente corporativo.
- [ ] Processo de criação, mudança e encerramento de conta definido e automatizado.
- [ ] Equipe dona da fundação e caminho de exceção definidos.

**Ao revisar**

- [ ] Nenhuma carga de produção compartilha conta com experimento ou desenvolvimento.
- [ ] Contas e hierarquia estão em código versionado, sem alteração manual pendente.
- [ ] Toda conta nova nasce com auditoria, barreiras, rótulos, orçamento e rede base.
- [ ] Rótulos obrigatórios impostos (preventivo ou detectivo) e relatório de conformidade abaixo do limite acordado de recursos sem rótulo.
- [ ] Alertas de uso de cota ativos; nenhuma cota acima de 80% sem plano.
- [ ] Nomes só com atributos permanentes; nenhum dado sensível em nome ou rótulo.
- [ ] Conta de administração raiz sem uso rotineiro, com acesso emergencial testado.
- [ ] Nenhuma região fora da lista aprovada em uso, ou exceção registrada.
- [ ] Barreira nova passou por homologação antes de ir à produção.
- [ ] Contas sem dono, sem uso ou sem rótulo foram investigadas e movidas para suspensas ou encerradas.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Uma conta contém desenvolvimento, teste e produção | Separar por ambiente; migrar produção primeiro, com recriação por código |
| Estouro de cota em escala ou failover | Inventariar cotas, alertar por limiar, manter folga, pedir aumento antes; dividir por contas se limite fixo |
| "Cota infinita": assumir que o provedor escala sem limite | Tratar cota como requisito de projeto e testar em pico |
| Cota aumentada em uma região e esquecida na região de recuperação | Comparar cotas entre regiões por automação |
| Hierarquia espelha o organograma e é refeita a cada reorganização | Reagrupar por política e perfil de risco |
| Hierarquia com muitos níveis e política ilegível | Reduzir a poucos níveis; política em poucos nós |
| Barreira aplicada em produção sem teste e interrompe implantações | Homologar em nó dedicado; mudança gradual |
| Administrador da carga consegue desativar o registro de auditoria | Barreira preventiva e conta de auditoria separada |
| Rótulos `env`, `Env`, `environment` convivendo | Dicionário único, política de rótulo, correção em lote |
| Relatório de custo com grande parcela sem dono | Rótulo obrigatório com imposição preventiva e varredura detectiva |
| Nome com dono, versão ou centro de custo; recurso precisa ser recriado para renomear | Mover para rótulos; manter nome permanente |
| Nome global colide ou revela cliente | Padrão com componente de unicidade e sem dado sensível |
| Rótulos não propagam para volumes, cópias e interfaces criados por outro recurso | Propagação por código e checagem detectiva |
| Contas criadas à mão, cada uma diferente | Fábrica de contas a partir de modelo versionado |
| Dezenas de contas sem automação e sem observabilidade centralizada | Automatizar antes de multiplicar contas |
| Faixas de rede sobrepostas entre contas, impossibilitando conectar | Plano de endereçamento central desde o início |
| Sandbox ligada a dados e redes corporativas | Desconectar, limitar orçamento e política, limpar periodicamente |
| Usuário administrador raiz usado no dia a dia | Proteger com fator forte, guardar, uso só emergencial |
| Todas as regiões habilitadas "por via das dúvidas" | Lista de regiões aprovadas por barreira |
| Contas órfãs, sem dono nem uso | Inventário periódico; mover para suspensas e encerrar |

## Exemplo agnóstico

Pseudocódigo da definição declarativa da fundação e do pedido de uma nova carga.

```text
organizacao:
  raiz:
    nos:
      fundacao:
        contas: [auditoria, seguranca, rede-compartilhada, gestao]
      cargas:
        producao:     { politica: [regioes-aprovadas, auditoria-obrigatoria, sem-exposicao-publica, rotulos-obrigatorios] }
        nao-producao: { politica: [regioes-aprovadas, auditoria-obrigatoria, sem-exposicao-publica, rotulos-obrigatorios] }
      experimentacao:
        politica: [orcamento-baixo, sem-conexao-corporativa, limpeza-automatica]
      homologacao-de-politica: {}      # onde barreiras novas são testadas
      suspensas:
        politica: [negar-tudo-exceto-leitura-e-auditoria]

convencao-de-nomes:
  formato: "<tipo>-<carga>-<ambiente>[-<regiao>]-<sequencial>"
  exemplos: ["rede-faturamento-prod-r1-001", "banco-faturamento-teste-001"]
  regra: "somente atributos permanentes; nada de dono, versão ou centro de custo"

rotulos-obrigatorios:
  proprietario:  { formato: "equipe-<nome>" }
  carga:         { valores: catalogo-de-cargas }
  ambiente:      { valores: [dev, teste, prod] }
  centro-custo:  { formato: "cc-<numero>" }
  classificacao: { valores: [publico, interno, confidencial, regulado] }
  imposicao:
    preventiva:  "negar criação de recurso sem proprietario, carga e ambiente"
    detectiva:   "alertar recurso sem centro-custo ou classificacao em até 24h"

pedido-de-nova-carga:
  carga: faturamento
  equipe: equipe-pagamentos
  classificacao: confidencial
  ambientes: [dev, teste, prod]
  regioes: [r1, r2]
  cotas-esperadas:
    instancias-tipo-A: { r1: 400, r2: 400 }   # ativo-ativo: 200 próprias + 200 da outra região em falha
    balanceadores:     { r1: 10,  r2: 10 }
  orcamento-mensal: { dev: 500, teste: 1500, prod: 20000 }

fabrica-de-contas(pedido):
  para cada ambiente em pedido.ambientes:
    conta = criar-ou-obter-conta(nome="faturamento-" + ambiente, no=cargas.<producao|nao-producao>)
    aplicar(conta, base-minima)           # auditoria, rede base, rotulos, orçamento, alertas
    registrar-cotas(conta, pedido.cotas-esperadas)
    solicitar-aumento-de-cota-se(necessario, antecedencia = prazo-do-provedor)
    agendar-alerta-de-uso-de-cota(conta, limiar = 0.8)
    confirmar-conformidade(conta, regras = [rotulos, regioes, auditoria])
```

## Referências

**Livros**

- Kief Morris, *Infrastructure as Code* (2ª edição), partes sobre ambientes, stacks e organização da infraestrutura — https://www.thoughtworks.com/insights/books/infrastructure-as-code-2nd-edition — embasa: separação de ambientes consistentes, divisão da infraestrutura em partes de baixo acoplamento e declaração como código (abri a página oficial, que traz só a descrição e um capítulo de amostra; o conteúdo dos capítulos específicos: não aberto, citado por conhecimento consolidado, nos capítulos sobre ambientes e sobre padrões de stacks; as regras de multiconta e de convenções foram confirmadas pelas fontes abertas abaixo).

**Artigos/papers**

- AWS Well-Architected Framework, Reliability Pillar, "REL01-BP01 Aware of service quotas and constraints" — https://docs.aws.amazon.com/wellarchitected/latest/reliability-pillar/rel_manage_service_limits_aware_quotas_and_constraints.html — embasa: cota versus restrição de recurso, cotas diferem por região, monitorar e alertar, antipadrões ("cota infinita", não conhecer o prazo de aumento). (Nota: a página tem aviso de que é referência histórica, migrada para o Framework.)

**Blogs**

- Nenhum blog aberto.

**Sites/guias de referência**

- AWS Whitepaper, "Organizing Your AWS Environment Using Multiple Accounts" — https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/organizing-your-aws-environment.html — embasa: conta como fronteira de isolamento, multiconta desde o início, carga como unidade, adoção em etapas.
- AWS Whitepaper, "Benefits of using multiple AWS accounts" — https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/benefits-of-using-multiple-aws-accounts.html — embasa: benefícios (propriedade, controles por ambiente, perímetro de dados, raio de impacto, custo, distribuição de cotas e limites de taxa de API, modelos operacionais).
- AWS Whitepaper, "Recommended OUs and accounts" — https://docs.aws.amazon.com/whitepapers/latest/organizing-your-aws-environment/recommended-ous-and-accounts.html — embasa: nós de fundação, cargas, experimentação, procedurais (exceções, transição, suspensas, homologação de política).
- AWS Whitepaper, "Best Practices for Tagging AWS Resources" — https://docs.aws.amazon.com/whitepapers/latest/tagging-best-practices/tagging-best-practices.html — embasa: rótulo como metadado complementar ao nome, usos (custo, incidente, correção, backup, acesso), limite do nome como portador de informação. (Detalhes de enforcement e dicionário: prática geral consolidada, não extraída desta página.)
- Microsoft Cloud Adoption Framework, "What is an Azure landing zone?" — https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/landing-zone/ — embasa: plataforma versus zonas de carga, hierarquia de grupos de gerenciamento, herança de política, distribuição automatizada de zonas (vending), uma zona por carga com todos os ambientes.
- Microsoft Cloud Adoption Framework, "Define your naming convention" — https://learn.microsoft.com/en-us/azure/cloud-adoption-framework/ready/azure-best-practices/resource-naming — embasa: permanência de nome, escopo de unicidade, componentes e ordem, delimitador, abreviações, nada sensível em nome ou rótulo.
- Google Cloud, "Landing zones" — https://docs.cloud.google.com/architecture/landing-zones — embasa: construir a base antes da primeira carga, evolução incremental, áreas de decisão (identidade, hierarquia, rede, segurança), possibilidade de mais de uma zona.
- Google Cloud, "Resource hierarchy" — https://docs.cloud.google.com/resource-manager/docs/cloud-platform-resource-hierarchy — embasa: organização, pastas e projetos, herança de política, recursos pertencem à organização e não a pessoas.
