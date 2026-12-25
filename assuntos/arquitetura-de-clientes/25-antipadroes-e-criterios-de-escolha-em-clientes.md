---
assunto: arquitetura-de-clientes
topico: antipadroes-e-criterios-de-escolha-em-clientes
resumo: "Síntese para decisão: antipadrões recorrentes de arquitetura de cliente (web e móvel), sinais de excesso de complexidade, matrizes que ligam tipo de produto, tamanho de time e restrições às escolhas de renderização, estado, plataforma e distribuição, e roteiro de revisão pré-produção."
quando_ler: "ao escolher a arquitetura de um cliente novo, ao revisar uma proposta de cliente antes de ir a produção, ou ao suspeitar que a complexidade do cliente passou do ponto"
relacionados: [arquitetura-de-clientes/01-fundamentos-de-arquitetura-de-clientes, arquitetura-de-clientes/05-composicao-de-front-ends-independentes, arquitetura-de-clientes/06-gerencia-de-estado-no-cliente, arquitetura-de-clientes/07-estado-de-servidor-e-busca-de-dados-no-cliente, arquitetura-de-clientes/10-estrategias-de-renderizacao, arquitetura-de-clientes/11-hidratacao-e-interatividade-progressiva, arquitetura-de-clientes/12-fronteira-entre-cliente-e-back-end, arquitetura-de-clientes/17-performance-web, arquitetura-de-clientes/18-performance-mobile, arquitetura-de-clientes/19-acessibilidade, arquitetura-de-clientes/20-internacionalizacao-de-texto, arquitetura-de-clientes/21-arquiteturas-de-clientes-moveis, arquitetura-de-clientes/22-distribuicao-de-clientes-moveis, arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo, arquitetura-de-clientes/24-observabilidade-no-cliente]
---
# Antipadrões e critérios de escolha em arquitetura de clientes

## Conceitos

**Cliente é o único componente que o time não controla.** No servidor, capacidade, versão e rede são escolhas do time. No cliente, o dispositivo, a velocidade do processador, a qualidade da rede, a versão instalada, as capacidades da plataforma e as preferências do usuário (idioma, tamanho de fonte, tecnologia assistiva) são dados do mundo. Toda decisão de cliente é, no fundo, uma decisão sobre quanto trabalho se move para um ambiente que não se controla e que tem variância enorme entre usuários. A média engana: o que decide sucesso ou fracasso é a cauda (aparelhos fracos, redes ruins, versões antigas).

**Custo de cada byte de código executável.** Código que roda no cliente custa transferência, análise, compilação, execução e memória, e o custo de execução cresce de forma desproporcional em aparelhos de baixo desempenho. Marcação declarativa e estilos degradam melhor, comprimem melhor e não bloqueiam a thread principal da mesma forma. Por isso a pergunta inicial de qualquer arquitetura de cliente é "quanto código precisa rodar aqui?", e não "qual ferramenta uso?".

**Camadas que degradam.** Conteúdo e estrutura semântica formam a base estável; apresentação vem em cima; comportamento programado vem por último. Cada camada melhora a anterior conforme a capacidade do ambiente, e a falha de uma camada superior não derruba a inferior. Esse modelo (melhoria progressiva) é o critério de resiliência para clientes web; o equivalente em clientes móveis é a degradação controlada por versão e capacidade de plataforma.

**Antipadrão de cliente.** Prática recorrente que parece razoável no início, entrega valor aparente no curto prazo e acumula custo caro de reverter. Os mais caros são os que estão na estrutura (modelo de renderização, fronteira de regras de negócio, estratégia de estado, partição organizacional do front-end), porque tocar neles significa reescrever, não refatorar.

**Reversibilidade como critério.** Decisões de cliente se ordenam por custo de reversão: (1) fáceis de trocar: biblioteca de formatação, estilo visual, utilitários; (2) médias: biblioteca de estado, biblioteca de busca de dados, roteador; (3) caras: modelo de renderização, onde mora a regra de negócio, partição em front-ends independentes, plataforma (nativo, híbrido, web instalável), contrato com versões antigas já distribuídas. Gaste o esforço de análise nas decisões do grupo 3.

**Decisão em conjunto.** Renderização, estado, plataforma e distribuição não são escolhas independentes: o modelo de renderização define quanto estado vive no cliente; a plataforma define o ciclo de distribuição; a distribuição define por quanto tempo versões antigas convivem. Escolher uma dimensão isoladamente produz combinações incoerentes (por exemplo, aplicação de página única com estado global gigante para um site de conteúdo).

**Complexidade essencial e acidental.** A complexidade essencial vem do produto (edição colaborativa, funcionamento offline, interação contínua sobre dados que mudam). A acidental vem das escolhas (camadas de abstração, múltiplas fontes de verdade, ferramentas de build). Revisão de arquitetura de cliente serve para separar as duas e cortar a segunda.

## Regras

1. **DEVE** começar a decisão pelo perfil do produto (tipo de conteúdo, duração típica de sessão, frequência de atualização dos mesmos dados, necessidade offline, perfil de dispositivo e rede dos usuários), antes de escolher qualquer ferramenta. Porque: a ferramenta certa depende do perfil; escolher ferramenta primeiro leva a arquitetura de moda.
2. **DEVE** adotar como padrão inicial a solução mais simples que cumpre os requisitos: páginas renderizadas no servidor (ou geradas no build), HTML semântico e interatividade pontual. Subir de complexidade só com requisito concreto que a solução simples não atende. Porque: cada degrau de complexidade é custo permanente de manutenção, de bytes e de risco.
3. **DEVE** justificar por escrito qualquer escolha de aplicação de página única, estado global amplo, front-ends independentes ou plataforma híbrida, apontando o requisito que a exige. Porque: sem requisito nomeado, a escolha é preferência, e preferência não sustenta o custo.
4. **DEVE** manter no servidor toda regra de negócio que protege integridade, dinheiro, permissão ou conformidade; o cliente pode duplicar validação apenas para experiência de uso. Porque: o cliente é controlado pelo usuário e, em móvel, versões antigas ficam em campo por anos; regra só no cliente não é regra. Ver [12-fronteira-entre-cliente-e-back-end](./12-fronteira-entre-cliente-e-back-end.md).
5. **DEVE** tratar dados do servidor como cache com política de expiração, invalidação e estados de carga e erro, e não como estado próprio copiado à mão. Porque: cópias mantidas manualmente divergem do original e geram bugs de consistência. Ver [07-estado-de-servidor-e-busca-de-dados-no-cliente](./07-estado-de-servidor-e-busca-de-dados-no-cliente.md).
6. **DEVE** colocar acessibilidade e internacionalização (plural, gênero, direção de escrita, formatos) nos requisitos e no desenho de componentes desde o primeiro componente, com verificação automatizada na integração contínua. Porque: o custo de retrofit é muito maior que o de nascer correto, porque afeta estrutura de marcação, de textos e de componentes compartilhados. Ver [19-acessibilidade](./19-acessibilidade.md) e [20-internacionalizacao-de-texto](./20-internacionalizacao-de-texto.md).
7. **DEVE** definir orçamentos de desempenho (bytes de código executável, tempo de carga e de resposta a interações) medidos em dados de campo de usuários reais, e verificá-los a cada mudança. Porque: sem orçamento, o peso cresce sem que ninguém decida; sem dados de campo, otimiza-se para o aparelho do desenvolvedor. Ver [17-performance-web](./17-performance-web.md) e [24-observabilidade-no-cliente](./24-observabilidade-no-cliente.md).
8. **DEVE** definir a política de versões mínimas suportadas e o mecanismo de convivência com versões antigas antes do primeiro lançamento de cliente distribuído em binário (contratos versionados, tolerância a campos desconhecidos, métricas de uso por versão, mecanismo de atualização forçada). Porque: o binário em campo não pode ser corrigido; só o back-end pode compensar. Ver [23-convivencia-com-versoes-antigas-em-campo](./23-convivencia-com-versoes-antigas-em-campo.md).
9. **DEVE** medir antes de otimizar e ao decidir entre estratégias de renderização: identificar o gargalo real (rede, servidor, execução no cliente, imagens, terceiros) e atacá-lo. Porque: otimização sem medição de campo costuma atacar o problema errado e adicionar complexidade sem ganho.
10. **DEVE** versionar e testar o contrato entre cliente e back-end (esquema gerado, testes de contrato), tratando mudanças como compatíveis ou incompatíveis. Porque: contratos implícitos quebram versões antigas em silêncio.
11. **DEVERIA** usar renderização por rota ou por página (estática, no servidor, no cliente) em vez de um único modelo para o produto inteiro. Porque: páginas de conteúdo, páginas transacionais e áreas de trabalho têm perfis diferentes. Ver [10-estrategias-de-renderizacao](./10-estrategias-de-renderizacao.md).
12. **DEVERIA** hidratar ou tornar interativo apenas o que de fato é interativo (ilhas, hidratação parcial ou progressiva), mantendo o restante como marcação inerte. Porque: hidratar a página inteira duplica dados serializados e atrasa a responsividade. Ver [11-hidratacao-e-interatividade-progressiva](./11-hidratacao-e-interatividade-progressiva.md).
13. **DEVERIA** manter estado no escopo mais local possível (componente, rota, formulário, URL) e promover a escopo global apenas o que é realmente compartilhado e de longa duração. Porque: estado global para tudo cria acoplamento invisível e renderizações em cascata. Ver [06-gerencia-de-estado-no-cliente](./06-gerencia-de-estado-no-cliente.md).
14. **DEVERIA** criar abstrações de componente só após a terceira ocorrência real do mesmo padrão e ancorar a API do componente em uso concreto. Porque: abstração prematura fixa a API errada e vira custo de adaptação em cada uso. Ver [02-componentizacao-e-composicao-de-interface](./02-componentizacao-e-composicao-de-interface.md) e [03-sistemas-de-design-e-bibliotecas-de-componentes](./03-sistemas-de-design-e-bibliotecas-de-componentes.md).
15. **DEVERIA** adotar front-ends independentes apenas quando a partição organizacional exige (várias equipes verticais que se bloqueiam mutuamente) e a maturidade de automação, governança e contratos existe. Porque: o custo (duplicação, integração, governança) só se paga com o ganho de autonomia de equipes. Ver [05-composicao-de-front-ends-independentes](./05-composicao-de-front-ends-independentes.md).
16. **DEVERIA** carregar dados em paralelo, a partir do roteamento, ou agregá-los no servidor, em vez de deixar cada componente descobrir sua necessidade só após renderizar. Porque: requisições em cascata somam latências de rede em série.
17. **DEVERIA** tratar scripts e dependências de terceiros como orçamento e risco: inventário, dono, justificativa e carregamento adiado. Porque: terceiros costumam pesar mais que o código próprio e fogem do controle do time.
18. **EVITAR** aplicação de página única para conteúdo majoritariamente estático ou de leitura. Porque: o custo de carga inicial e de execução recai sobre o usuário sem contrapartida de interação.
19. **EVITAR** escolher plataforma (nativa, híbrida, web instalável) por familiaridade do time sem comparar com requisitos de capacidades do dispositivo, desempenho, ciclo de distribuição e custo de equipe. Porque: a troca de plataforma é uma das reversões mais caras.
20. **EVITAR** gastar tempo de otimização sem dado de campo, com benchmarks sintéticos de máquina de desenvolvimento. Porque: otimiza o que não dói e ignora a cauda.

## Decisões

### Renderização por tipo de produto

| Se o produto é | Faça | Senão / observação |
|---|---|---|
| Conteúdo informativo (documentação, blog, página institucional), URLs conhecidas, muda pouco | Geração estática no build, melhoria progressiva, mínimo de código executável | Se há muitas URLs ou conteúdo muda por minuto, renderização no servidor com cache |
| Catálogo ou comércio, SEO e carga inicial críticos, personalização moderada | Renderização no servidor por página; ilhas interativas para carrinho, filtros e galerias | Se a personalização é pesada, renderizar casca no servidor e preencher por bloco |
| Mídia e conteúdo com reprodução contínua | Páginas no servidor + ilhas; um componente persistente (player) apenas se exigido | Aplicação de página única só se a persistência de sessão de reprodução justifica |
| Rede social, feed, comunidade (leitura longa, interações curtas) | Híbrido: HTML do servidor com trocas parciais de fragmentos; navegação progressiva | Se há tempo real intenso, ilhas com canal próprio |
| Ferramenta de produtividade (editor, planilha, painel de trabalho), sessões longas, muita atualização dos mesmos dados | Aplicação de página única ou cliente rico com orçamento rigoroso, divisão de código e estado local robusto | Se sessões são curtas, voltar às páginas no servidor |
| Painel interno / administrativo (poucos usuários, dispositivos controlados) | Pode usar cliente rico, mas ainda priorizar simplicidade; foco em acessibilidade e consistência | Evitar sobreengenharia por "ser interno" |
| Formulários e fluxos longos (cadastro, checkout, onboarding) | Renderização no servidor, validação em ambos os lados, estado de fluxo na URL ou no servidor | Rascunho local só se o fluxo for interrompível |
| Produto que precisa funcionar sem rede | Cliente com persistência local e sincronização; casca instalável | Se offline é desejável mas não crítico, melhoria progressiva com cache de leitura |

Regra prática de partida para aplicação de página única: ela só se paga com sessões longas (ordem de dezenas de minutos) e muitas atualizações sobre os mesmos dados primários. Sessões curtas pagam o custo de carga inicial sem diluí-lo em interações.

> Nota (posição minoritária): parte das fontes defende que o padrão para praticamente todo produto novo deve ser HTML do servidor com melhoria progressiva, e que cliente rico é exceção que exige prova. Outra posição, mais comum em times de produto de aplicação, é que cliente rico é aceitável por padrão se houver orçamento de desempenho e renderização no servidor para a primeira carga. Esta base adota o meio-termo: simples por padrão, cliente rico quando o requisito de interação contínua está demonstrado e há orçamento medido.

### Estado

| Se | Faça | Senão |
|---|---|---|
| O dado vem do servidor e é lido em várias telas | Camada de cache de dados de servidor com expiração e invalidação | Se só uma tela usa, buscar na rota e descartar ao sair |
| O dado é de interface (aba aberta, filtro, rascunho) | Estado local do componente, da rota ou da URL (permite compartilhar e restaurar) | Promover a global só se vários módulos independentes precisam |
| Há vários módulos que editam o mesmo estado de cliente com regras de transição complexas | Armazém central com transições explícitas e testáveis | Se não há esse cenário, não introduzir |
| Há edição simultânea por vários dispositivos ou usuários | Definir modelo de conflito (última escrita, mesclagem, CRDT) e fonte de verdade no servidor | Se não há, não implementar sincronização complexa |
| O usuário precisa de resposta imediata a gestos | Atualização otimista com reversão em falha | Se erro é raro e custo de reverter é alto, esperar confirmação |

### Plataforma e distribuição

| Se | Faça | Senão |
|---|---|---|
| Requisitos cabem em navegador (sem sensores especiais, sem processamento em segundo plano exigente, instalação opcional) | Web, com casca instalável se houver ganho de retenção | Nativo, se capacidades de plataforma são necessárias |
| Precisa de capacidades profundas do dispositivo, desempenho gráfico, integração com o sistema, presença na loja | Nativo por plataforma (ou núcleo compartilhado com interface nativa) | Híbrido se capacidades são poucas e o time é web |
| Um time pequeno precisa cobrir duas plataformas móveis com interface majoritariamente padrão | Camada de interface compartilhada, aceitando o custo de ponte e dependência de ferramenta | Duas bases nativas se o produto é a experiência |
| Time grande, produto móvel crítico, ciclos de lançamento frequentes | Nativo modularizado, esteira de lançamento, flags de funcionalidade, lançamento gradual | Híbrido com mesma esteira, se o ganho de compartilhamento compensa |
| Cliente instalado em campo por longos períodos (binário em loja, dispositivo corporativo) | Contratos versionados, política de versão mínima, atualização forçada em último caso | Web: atualização imediata reduz a necessidade |
| Requisito regulatório ou de conformidade de acessibilidade | Componentes nativos ou semântica correta desde o início, verificação automática e manual | Nunca postergar |

### Tamanho de time e partição

| Se | Faça | Senão |
|---|---|---|
| Um time, um produto | Aplicação única, modular por pastas e fronteiras claras (monólito modular) | Não dividir por antecipação |
| Poucos times, produto único, build compartilhado funcionando | Monólito modular com donos por módulo e regras de dependência verificadas por ferramenta | Se builds e releases se bloqueiam, avaliar divisão |
| Muitos times verticais bloqueados por acoplamento de release e base de código única, com automação madura | Front-ends independentes com contrato explícito (rotas, eventos), integração em tempo de execução ou de borda, dependências compartilhadas mínimas | Manter monólito modular e investir em ferramenta de build |
| Modernização gradual de um legado grande | Front-ends independentes como estrangulamento incremental | Reescrita total só com garantia de paridade e prazo curto |

### Sinais de que a arquitetura passou do ponto

| Se observar | Conclua | Faça |
|---|---|---|
| Tarefa simples exige mexer em muitas camadas de arquivos | Abstração excessiva | Colapsar camadas; remover indireções sem uso |
| O volume de código executável cresce mais rápido que as funcionalidades | Dependências e polifills sem dono | Orçamento, auditoria de dependências |
| Ninguém sabe qual é a fonte de verdade de um dado | Estado duplicado | Eleger uma fonte; derivar o resto |
| Atualizar uma biblioteca exige mexer em todo o produto | Acoplamento a ferramenta | Isolar atrás de interface própria |
| Equipes precisam combinar a data de cada release | Partição errada (ou integração em build) | Contratos explícitos, implantação independente |
| Bugs "só em produção" ou "só em aparelho X" recorrentes | Falta de dados de campo | Telemetria por versão e dispositivo |
| Tempo de build e de testes cresce sem controle | Ferramenta pesada demais para o produto | Medir, cortar, particionar |
| Reescrever parece mais barato que evoluir | Dívida estrutural | Avaliar estrangulamento incremental antes de reescrever |

## Checklist

**Ao planejar**

- [ ] O tipo de produto, a duração de sessão, a frequência de atualização de dados e a necessidade offline estão escritos.
- [ ] O perfil de dispositivos e rede dos usuários vem de dados de campo ou de mercado, incluindo a cauda.
- [ ] Existe um orçamento de desempenho (bytes de código, carga, resposta a interações) com dono.
- [ ] A estratégia de renderização foi escolhida por rota, com justificativa, e a solução simples foi avaliada primeiro.
- [ ] Regras de negócio protegidas estão no servidor; o cliente só duplica validação de conveniência.
- [ ] A política de estado define o que é local, de rota, global e de servidor.
- [ ] Acessibilidade e internacionalização estão nos critérios de aceite e na biblioteca de componentes desde o início.
- [ ] A política de versões mínimas, de contrato versionado e de atualização forçada está definida (cliente distribuído em binário).
- [ ] A partição organizacional foi comparada ao monólito modular; se dividir, o contrato entre partes está desenhado.
- [ ] Decisões caras de reverter (renderização, plataforma, partição, fronteira de regras) estão registradas ([decisões e documentação](../decisoes-e-documentacao/)).

**Ao revisar**

- [ ] Cada dependência e cada camada tem requisito que a justifica; o que não tem foi removido.
- [ ] Nenhuma página de conteúdo exige execução de código no cliente para exibir o conteúdo principal.
- [ ] A página funciona (conteúdo e navegação básica) com código de interação falhando ou atrasado.
- [ ] Hidratação ou interatividade cobre só o que é interativo.
- [ ] Dados são buscados em paralelo e não em cascata; não há requisições em série evitáveis.
- [ ] Não há cópia manual de dado do servidor em armazém global sem expiração.
- [ ] Estados de carga, vazio, erro, offline e sessão expirada existem para cada fluxo.
- [ ] Contrato com o back-end é gerado ou testado; mudanças incompatíveis têm plano de convivência.
- [ ] Há telemetria de campo por versão, dispositivo, rede e locale; os orçamentos são verificados na integração contínua.
- [ ] Teste com leitor de tela, navegação por teclado, fonte ampliada, texto longo e direção de escrita invertida foi feito.
- [ ] Scripts e SDKs de terceiros estão inventariados, com dono e carregamento adiado.
- [ ] Plano de reversão e de lançamento gradual existem (flags, percentuais, desligamento remoto).
- [ ] O time sabe dizer, para cada escolha estrutural, o requisito que a exige e como se sai dela.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| **Aplicação de página única para conteúdo estático.** Página em branco até o código carregar; sessões curtas; conteúdo que não muda. | Gerar HTML no build ou no servidor; deixar o código de interação para ilhas pontuais; manter navegação por links comuns. |
| **Estado global para tudo.** Armazém central com filtros, abas, dados de servidor e rascunhos; qualquer mudança renderiza muito. | Reclassificar o estado (local, rota/URL, servidor, global); mover dados de servidor para camada de cache; manter global só o realmente compartilhado. |
| **Cópia do servidor mantida à mão.** Funções que buscam, guardam, atualizam e invalidam dados manualmente; telas mostrando valores diferentes para o mesmo dado. | Camada de dados de servidor com chaves, expiração, invalidação e estados padronizados; derivar em vez de copiar. |
| **Regra de negócio só no cliente.** Preço, permissão ou limite calculado apenas na tela; versões antigas divergem; cliente adulterado passa. | Mover a regra para o servidor; cliente apenas apresenta e pré-valida; contrato devolve o resultado calculado. |
| **Hidratar a página inteira sem necessidade.** Dados serializados duplicados; página parece pronta mas não responde; alto tempo de bloqueio. | Hidratação parcial ou progressiva; marcação inerte para o que não interage; adiar o que está fora da tela. |
| **Cascata de requisições.** Componente pai renderiza, depois filho pede dados, depois neto pede; telas com sucessão de indicadores de carga. | Buscar na rota, em paralelo; agregar no servidor; pré-carregar o que se sabe que será necessário. |
| **Abstração prematura de componentes.** Componente com dezenas de opções e configurações usado em um lugar; composição substituída por flags. | Duplicar até a terceira ocorrência; extrair a partir de uso real; preferir composição a opções; apagar o que não é usado. |
| **Front-ends independentes sem necessidade organizacional.** Um time, vários repositórios de interface; dependências duplicadas; estilos em conflito. | Voltar a monólito modular; só dividir quando partição de equipes e automação existirem; contratos explícitos. |
| **Integração de front-ends em build.** Todos releasam juntos; o ganho de autonomia desaparece. | Integrar em tempo de execução ou borda; contratos versionados; testes de contrato. |
| **Acessibilidade e idiomas deixados para o fim.** Textos concatenados, plural por if, ícones sem nome, ordem de foco quebrada. | Requisitos e componentes acessíveis desde o início; mensagens parametrizadas com regras de plural e gênero; verificação automática e manual. |
| **Ignorar a cauda de versões e de dispositivos.** Campo novo obrigatório quebra versões antigas; testes só em aparelhos de ponta. | Política de versão mínima; contrato tolerante a campos desconhecidos; telemetria por versão; bancada de dispositivos representativos. |
| **Otimizar sem dados de campo.** Ganhos em laboratório que não mexem no que o usuário real sente; microotimizações em código frio. | Coletar métricas de campo, segmentar por dispositivo e rede, priorizar o gargalo mais amplo, verificar o resultado em campo. |
| **Dependência de terceiros sem controle.** Scripts de marketing pesam mais que o produto; falha de terceiro derruba a página. | Inventário, orçamento, carregamento adiado, isolamento e fallback. |
| **Escolha de plataforma por familiaridade.** Híbrido adotado e depois a equipe escreve módulos nativos para tudo que importa; ou nativo duplicado para um produto simples. | Comparar requisitos de capacidade, desempenho, distribuição e custo de equipe antes; prototipar a jornada crítica. |
| **Reescrita total como solução.** Projeto longo sem entrega, paridade nunca alcançada. | Estrangulamento incremental por rota ou funcionalidade, com métricas de paridade. |
| **Decisão por moda ou por argumento de autoridade.** "Grande empresa usa" como justificativa. | Exigir requisito e dado; testar a jornada crítica em comparação (bake-off) antes de decidir; registrar o critério. |

## Exemplo agnóstico

Roteiro de decisão em pseudocódigo para uma rota ou módulo de cliente. Não é algoritmo universal: é uma ordem de perguntas que força o requisito a justificar cada degrau de complexidade.

```
funcao escolher_arquitetura_de_rota(perfil):
    # 1. Degrau mais simples
    se perfil.conteudo_muda_pouco E perfil.urls_conhecidas_no_build:
        retornar { renderizacao: "estatica", interatividade: "ilhas pontuais" }

    # 2. Uso sem rede: nenhuma opção que dependa do servidor a cada tela serve
    se perfil.precisa_funcionar_sem_rede:
        retornar { renderizacao: "casca instalavel no cliente",
                   dados: "persistencia local + sincronizacao",
                   conflito: exigir politica definida }

    # 3. Dados vivos, pouca interação
    se perfil.interacao == "baixa" OU perfil.sessao_media_minutos < 10:
        retornar { renderizacao: "servidor por requisicao",
                   interatividade: "melhoria progressiva",
                   trocas_parciais: perfil.precisa_atualizar_fragmentos }

    # 4. Interação contínua sobre os mesmos dados
    se perfil.sessao_media_minutos >= 10 E perfil.atualizacoes_mesmos_dados >= 10:
        exigir orcamento_de_desempenho_em_dados_de_campo
        retornar { renderizacao: "servidor na primeira carga + cliente rico",
                   estado: classificar(perfil.estado),   # local | rota | servidor | global
                   divisao_de_codigo: "por rota" }

    retornar { renderizacao: "servidor por requisicao" }  # padrão

funcao classificar(estado):
    mapa = {}
    para cada item em estado:
        se item.origem == "servidor":        destino = "cache de dados de servidor"
        senao se item.escopo == "um componente": destino = "local"
        senao se item.deve_ser_compartilhavel_por_link: destino = "url/rota"
        senao se item.compartilhado_entre_modulos_independentes: destino = "global"
        senao: destino = "local"
        mapa[item] = destino
    retornar mapa

funcao revisar_antes_de_producao(proposta):
    perguntas = [
        "Qual requisito exige cada camada e cada dependencia?",
        "O conteudo principal aparece sem executar codigo de interacao?",
        "Qual a fonte de verdade de cada dado e como expira?",
        "Qual regra protegida roda so no cliente?",
        "O que acontece com a versao mais antiga em campo?",
        "Qual o orcamento e onde esta medido em campo?",
        "Funciona com leitor de tela, fonte ampliada, texto longo, outro idioma?",
        "Como se desliga ou se reverte um lancamento ruim?",
        "A particao de front-end corresponde a uma particao de equipes?"
    ]
    para cada p em perguntas: exigir resposta registrada e evidência
```

Esquema neutro de política de versões para clientes distribuídos em binário:

```
politica_de_cliente:
  versao_minima_suportada: N-3        # derivada de uso medido por versao
  versao_minima_com_aviso: N-2
  atualizacao_forcada: apenas por falha de seguranca ou contrato incompativel
  contrato:
    campos_novos: opcionais enquanto houver versao suportada que nao os envia
    campos_desconhecidos: ignorados pelo cliente
    remocao: somente quando uso da versao antiga < limite acordado
  telemetria: versao, plataforma, rede, locale, tipo de falha
```

## Referências

**Livros**

- Jeremy Wagner, *Responsible JavaScript* (A Book Apart, 2021), visão geral e temas: escolhas de framework, carga de código, terceiros, service workers — https://abookapart.com/products/responsible-javascript — embasa: custo do JavaScript para o usuário, uso moderado e progressivo, antipadrão de dependência de código no cliente e de terceiros sem controle.
- Jeremy Keith, *Resilient Web Design*, capítulo "Layers" (leitura aberta online pelo autor) — https://resilientwebdesign.com/chapter5/ — embasa: conteúdo, estilo e comportamento em camadas, melhoria progressiva e resiliência a falhas de código; sumário em https://resilientwebdesign.com/.
- Gergely Orosz, *Building Mobile Apps at Scale* (não aberto: citado por conhecimento consolidado; capítulos sobre estado de aplicação, localização, arquitetura modular, acessibilidade e fragmentação), regra confirmada por fonte aberta abaixo (artigo do mesmo autor) — embasa: cauda de versões, acessibilidade e idiomas como custo crescente no atraso, fragmentação de dispositivos, lançamentos irreversíveis.

**Artigos/papers**

- Jason Miller e Addy Osmani, "Rendering on the Web", web.dev — https://web.dev/articles/rendering-on-the-web — embasa: trade-offs entre renderização no servidor, no cliente, estática, hidratação e streaming; recomendação de abordagem por página e de medir gargalos antes de escolher.
- Cam Jackson, "Micro Frontends", martinfowler.com — https://martinfowler.com/articles/micro-frontends.html — embasa: quando front-ends independentes se justificam (times verticais, maturidade), custos de duplicação e governança, e armadilha de integração em build.

**Blogs**

- Alex Russell, "If Not React, Then What?", infrequently.org — https://infrequently.org/2024/11/if-not-react-then-what/ — embasa: regra de partida para aplicação de página única (sessões longas e muitas atualizações), escolha por tipo de aplicação, decisão por dados de campo, reversibilidade (posição opinativa e polêmica; usada aqui como critério, não como dogma).
- Gergely Orosz, "10 Engineering Challenges Due to the Nature of Mobile Applications", The Pragmatic Engineer — https://blog.pragmaticengineer.com/10-engineering-challenges-due-to-the-nature-of-mobile-applications/ — embasa: estado, erros difíceis de reverter, cauda longa de versões, acessibilidade barata no início e cara no fim, fragmentação de dispositivos, esteira de lançamento.

**Sites/guias de referência**

- HTTP Archive, "Web Almanac 2024: JavaScript" — https://almanac.httparchive.org/en/2024/javascript — embasa: dados de campo sobre peso mediano de JavaScript, proporção de código não utilizado, peso de terceiros e diferença acentuada de execução entre móvel e desktop.
