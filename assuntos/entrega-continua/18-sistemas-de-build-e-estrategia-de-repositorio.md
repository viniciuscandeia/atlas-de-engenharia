---
assunto: entrega-continua
topico: sistemas-de-build-e-estrategia-de-repositorio
resumo: "Como o código vira artefato de forma rápida, hermética e reprodutível e como organizar repositórios (monorepo, polirrepo, híbrido), com cache, alvos afetados, propriedade de diretórios e escala do controle de versão."
quando_ler: "ao decidir como dividir o código em repositórios, ao projetar ou migrar o sistema de build, ao montar cache de build ou seleção de testes no CI, ou quando o build ficar lento, instável ou não reprodutível"
relacionados: [entrega-continua/01-fundamentos-de-entrega-continua, entrega-continua/02-integracao-continua, entrega-continua/03-trunk-based-development-e-estrategias-de-ramificacao, entrega-continua/04-pipeline-de-implantacao, entrega-continua/05-versionamento-e-gestao-de-artefatos, entrega-continua/14-governanca-de-mudancas, seguranca-por-design, design-de-codigo, testes-e-qualidade]
---
# Sistemas de build e estratégia de repositório

## Conceitos

**Sistema de build.** Programa que transforma fontes e ferramentas em artefatos executáveis. Tem duas propriedades-alvo que se tentam trocar uma pela outra: **velocidade** (build incremental em segundos) e **corretude** (mesmas entradas produzem a mesma saída em qualquer máquina). Um bom sistema de build não obriga a escolher.

**Duas famílias.**
- **Baseada em tarefas.** A unidade é uma tarefa, um script com lógica arbitrária, encadeada por dependências entre tarefas. O sistema não sabe o que cada tarefa lê ou escreve. Consequências: paralelismo inseguro (duas tarefas podem tocar o mesmo recurso), incremental não confiável (não há como provar que a saída está atualizada, então se recorre a "limpar tudo") e scripts frágeis (dependências ocultas, caminhos de máquina, não determinismo, corridas de escrita).
- **Baseada em artefatos.** O engenheiro declara o quê (alvos, fontes, dependências, visibilidade) em manifestos declarativos; o sistema decide o como. O build é uma função pura de fontes e ferramentas para artefatos. Como cada saída depende só das entradas declaradas, o sistema paraleliza e reaproveita resultados com segurança. A menor unidade agendável e cacheável é a **ação**: comando com entradas e saídas declaradas.

**Grafo de dependências.** Grafo acíclico de alvos (módulos buildáveis) construído a partir dos manifestos. Serve a quatro usos: ordem de build, paralelismo, invalidação incremental e cálculo de alvos afetados por uma mudança. A qualidade do grafo (granularidade, explicitude das arestas) limita todos os quatro.

**Hermeticidade.** Um build é hermético quando se isola do host: usa versões fixas de ferramentas e dependências, não lê nada fora das entradas declaradas e não depende de serviços externos durante a execução. Ferramentas (compilador, geradores) são tratadas como entradas, identificadas por hash. Fontes de não hermeticidade: ler caminhos absolutos ou binários do sistema, variáveis de ambiente não declaradas, rede, escrita na árvore de fontes, relógio, aleatoriedade, ordem de listagem de arquivos.

**Reprodutibilidade.** Propriedade mais forte: com mesmas fontes, ambiente de build e instruções, qualquer pessoa recria artefatos **idênticos bit a bit**; verifica-se comparando hashes criptográficos. Hermeticidade é condição para reprodutibilidade, não o mesmo que ela: um build hermético ainda pode embutir timestamp.

**Por que isso importa para cache.** Cache de build é correto só se "mesmas entradas, mesma saída". A chave de cache de uma ação é o hash de suas entradas (arquivos, comando, ambiente declarado, ferramentas). Se há entrada oculta, o cache entrega resultado errado (falso acerto); se há saída não determinística, o cache funciona mas artefatos divergem entre máquinas; se a chave inclui ruído (caminho absoluto, usuário), o cache quase nunca acerta (falso erro).

**Cache local e remoto.** O cache tem duas partes: um **mapa de ação para resultado** (chave: hash da ação) e um **armazém endereçado por conteúdo** das saídas. O cliente tenta reuso local, depois cache remoto compartilhado, e só executa ações sem resultado, enviando o que construiu. O cache remoto é a versão em escala de organização: um desenvolvedor ou o CI constrói uma vez, todos reaproveitam.

**Execução distribuída.** Em vez de só compartilhar resultados, o cliente envia ações a um pool de trabalhadores que as executa, lendo entradas e gravando saídas no cache. Exige ambientes autodescritos (o trabalhador sobe sem preparo humano), passos autocontidos (qualquer passo roda em qualquer máquina) e saídas determinísticas (trabalhadores confiam nos resultados uns dos outros). Cache remoto é pré-requisito mais barato; execução distribuída é o passo seguinte quando CPU local é o gargalo.

**Escalonador e reconstrutor (modelo de referência).** Um sistema de build decompõe-se em duas escolhas: o **escalonador** (ordem de execução: topológico para grafo estático; reiniciante e suspensivo para dependências descobertas durante a execução) e o **reconstrutor** (como decidir que uma chave está suja). Reconstrutores, do mais simples ao mais forte: bit de sujo (data de modificação ou marca persistente), **rastros de verificação** (guardam hashes das dependências usadas; permitem *early cutoff*), **rastros construtivos** (guardam também o valor produzido e podem ser compartilhados, o que é a base do cache remoto) e rastros construtivos profundos (olham só as entradas terminais, verificação independe da profundidade do grafo). **Early cutoff**: se uma etapa reconstruída produz saída idêntica à anterior, os dependentes não reconstroem (ex.: mudar um comentário não invalida o binário).

**Estratégias de repositório.**
- **Monorepo**: um repositório com múltiplos projetos distintos e relações bem definidas. Não é monólito: projetos continuam independentes em módulos e propriedade; só o armazenamento e o grafo são unificados.
- **Polirrepo**: um repositório por projeto ou time. Autonomia máxima; custo de integração e de coordenação entre repositórios.
- **Híbrido**: poucos repositórios agrupados por domínio, ou **monorepo virtual** (repositórios finos federados por ferramenta de build e de dependências que se comportam como um só, com dependências entre repositórios "no topo", não fixadas).

**Regra da versão única.** Desenvolvedores nunca devem escolher "de qual versão deste componente dependo". Em estado estacionário, existe uma só versão de cada componente (interno e de terceiros) no código. Justificativa: duas versões na mesma aplicação quebram o link ou geram bugs sutis (tipos compartilhados não se reconciliam) e criam dependências em diamante. Essa regra importa mais do que o número de repositórios.

**Fonte da verdade.** Um repositório e um ramo são a autoridade final. Em sistema distribuído de controle de versão, centralidade é política, então ela deve ser declarada.

## Regras

### Estratégia de repositório

1. **DEVE** escolher a estratégia de repositório pelos critérios de acoplamento, requisitos de acesso, ferramentas e custo de escala (seção Decisões), não por moda. Porque: o mesmo critério muda de peso por organização, e migrar depois custa caro.
2. **DEVE** garantir a regra da versão única para código interno e de terceiros, qualquer que seja o número de repositórios. Porque: sem ela surgem diamantes, reuniões de estratégia de integração e trabalho perdido.
3. **DEVE** declarar uma fonte da verdade (um repositório, um ramo) e tratá-la como base para releases e novos integrantes. Porque: sem isso a contabilidade de releases recria uma centralização informal.
4. **DEVERIA** preferir problemas de controle de versão a problemas de gestão de dependências: manter código que muda junto no mesmo repositório (ou monorepo virtual). Porque: mudança atômica e visibilidade são mais baratas do que coordenar versões publicadas entre repositórios.
5. **DEVE** separar em repositório próprio o código com requisitos legais, de privacidade, segredo ou licença distintos, quando o controle de acesso por diretório do monorepo não bastar. Porque: costurar permissões diferentes dentro de um único repositório gera custo contínuo de customização e risco de vazamento.
6. **EVITAR** ramos de desenvolvimento longos (ver [03](./03-trunk-based-development-e-estrategias-de-ramificacao.md)). Porque: o merge cresce com a idade, regressões se misturam, e mudanças amplas automatizadas precisam encontrar e atualizar ramos escondidos.
7. **EVITAR** bifurcar (fork) interno de um componente sem renomear ou reempacotar. Porque: viola a versão única; ambas as versões precisam coexistir com segurança ou não coexistir.
8. **DEVE**, quando um upgrade não puder ser atômico, adicionar a versão nova, bloquear novos usuários da antiga e migrar de forma incremental com prazo. Porque: é a única exceção segura à versão única.

### Build hermético e incremental

9. **DEVE** declarar todas as entradas de cada ação (fontes, ferramentas, variáveis de ambiente relevantes) e executar com isolamento que oculte o resto. Porque: entrada não declarada produz cache errado e builds que "funcionam na minha máquina".
10. **DEVE** tratar ferramentas (compilador, geradores, interpretador) como dependências versionadas, obtidas por hash, nunca do host. Porque: troca de ferramenta deve invalidar o cache; ferramenta do host varia por máquina.
11. **DEVE** proibir acesso à rede durante a execução de ações e escrita na árvore de fontes. Porque: rede e escrita no repositório tornam o resultado dependente de estado externo e quebram builds de outros alvos.
12. **DEVE** usar sistema de build baseado em artefatos (manifestos declarativos) para repositório que ultrapasse poucas dezenas de módulos ou mais de uma linguagem. Porque: só ele dá paralelismo, incremental e cache corretos.
13. **DEVERIA** usar módulos de granularidade fina (por pacote ou conjunto coeso de arquivos). Porque: granularidade grossa impede paralelismo e cache; granularidade por arquivo multiplica manutenção. Use ferramenta para gerar e atualizar manifestos para não onerar quem desenvolve.
14. **DEVE** exigir dependências explícitas e diretas: um alvo só pode usar símbolos de dependências que declarou. Porque: dependências transitivas implícitas viram contrato público oculto, impedem remover dependências e atrasam o build.
15. **DEVE** restringir visibilidade ao mínimo: privado por padrão, lista explícita para coordenação entre times, público só para bibliotecas amplamente usadas. Porque: visibilidade é o inverso da dependência e é o principal mecanismo de modularidade em escala.
16. **DEVERIA** verificar hermeticidade rotineiramente: um segundo build sem mudanças não reconstrói nada; dois builds em máquinas diferentes produzem hashes iguais; build em contêiner mínimo só com fontes e ferramentas declaradas. Porque: não hermeticidade aparece como cache ruim ou resultado divergente, longe da causa.

### Cache e execução distribuída

17. **DEVE** só habilitar cache remoto depois de o build ser hermético e determinístico, e medir se baixar é mais rápido que construir. Porque: sem isso o cache é fonte de falso acerto, e latência de rede pode anular o ganho.
18. **DEVE** restringir a escrita do cache confiável às execuções de CI de **ramo protegido** (código revisado e integrado) e deixar os clientes de desenvolvedores só-leitura. Execução de PR lê o cache confiável e grava em espaço separado, que nenhum build de linha principal ou de release lê. O build do artefato de produção **DEVE** ignorar cache escrito por execução de menor confiança (ver [cadeia de suprimentos](../seguranca-por-design/13-seguranca-da-cadeia-de-suprimentos.md), regra 44). Porque: o cache guarda binários que serão executados; quem grava nele define o que os outros recebem, e um PR executa código ainda não revisado com a identidade do CI (envenenamento de cache).
19. **DEVE** proteger o cache com autenticação e transporte cifrado, e ter procedimento para recriar o cache limpo. Porque: cache envenenado se corrige apagando conteúdo; credenciais em texto claro são interceptáveis.
20. **DEVERIA** excluir do cache compartilhado alvos sensíveis (contêm segredos, saídas com dados de produção). Porque: saídas cacheadas ficam legíveis por quem puder ler o cache.
21. **DEVERIA** impedir que entradas mudem durante o build (ou detectar a mudança concorrente). Porque: resultado calculado sobre entrada alterada no meio e gravado no cache é inválido e contamina todos.
22. **DEVERIA** normalizar o ambiente que entra na chave de cache (declarar apenas variáveis necessárias; caminhos relativos; sem usuário ou máquina). Porque: diferenças de `PATH` e de configuração local derrubam a taxa de acerto.
23. **EVITAR** publicar artefatos internos em repositório de artefatos apenas para acelerar builds locais. Porque: cache remoto dá o mesmo ganho sem o custo de versionar, publicar e manter clientes atualizados.

### Builds reprodutíveis

24. **DEVE** eliminar fontes de variância dos artefatos publicados: timestamps (usar a data-fonte padronizada derivada do commit), fusos e locale fixos, caminhos de build fixos ou removidos dos binários, ordenação estável de arquivos e entradas de arquivo compactado, metadados de arquivos normalizados, aleatoriedade com semente fixa, versão embutida derivada do commit. Porque: cada item dessa lista faz hashes diferirem sem mudança de código.
25. **DEVE** registrar o ambiente de build de forma recriável (ferramentas por hash, instruções versionadas). Porque: reprodutibilidade exige que terceiros recriem o ambiente, não só as fontes.
26. **DEVERIA** verificar reprodutibilidade por reconstrução independente e comparação de hash, no mínimo para artefatos que vão a produção. Porque: é a única verificação confiável e sustenta confiança na cadeia de build (ver [seguranca-por-design](../seguranca-por-design/)).
27. **EVITAR** versões flutuantes ("a mais recente aceitável") no que se constrói e implanta: use versão exata e arquivo de bloqueio versionado. Biblioteca publicada para terceiros é o caso à parte: declara intervalo com piso (ver [ciclo de vida de dependências](../decisoes-e-documentacao/15-ciclo-de-vida-e-atualizacao-de-dependencias.md), regra 9). Porque: mudanças incompatíveis chegam sem aviso e o build deixa de ser reprodutível; já a versão exata numa biblioteca impõe a escolha a todos os consumidores.

### Alvos afetados e seleção de testes

28. **DEVE** calcular os alvos afetados a partir do grafo: arquivos alterados mapeiam para alvos que os têm como entrada; dependentes transitivos entram no conjunto. Porque: o CI deve executar só o necessário, mas nunca menos que o necessário.
29. **DEVE** tratar arquivos globais (configuração do build, definição de ferramentas, arquivo de bloqueio de dependências, configuração de CI) como entradas de todos os alvos, ou de um subconjunto declarado. Porque: ignorá-los esconde regressões; arquivo de bloqueio é a fonte clássica de "tudo afetado" ou de "nada afetado" por engano.
30. **DEVE** definir a base de comparação em CI como o último commit verde do ramo principal (ou a base de merge), com histórico suficiente no checkout. Porque: base errada (ex.: só o commit anterior) pula mudanças de execuções falhas; checkout raso pode não conter a base.
31. **DEVE** declarar entradas e saídas de toda tarefa, mesmo as não cacheadas. Porque: entrada não declarada é a causa nº 1 de alvo afetado omitido.
32. **DEVERIA** rodar o conjunto completo em cadência (ex.: periodicamente no ramo principal) como rede de segurança. Porque: alvos afetados dependem da fidelidade do grafo; o conjunto completo detecta grafos incorretos.
33. **DEVERIA** combinar alvos afetados com cache remoto. Porque: cada push no mesmo PR recalcula contra a mesma base; o cache evita refazer o que já passou.

### Versionamento interno e propriedade

34. **DEVE**, em monorepo, tratar dependências internas como fonte no mesmo commit (sem versão própria) e construir alvo e dependências na mesma revisão. Porque: elimina publicar, versionar e atualizar clientes a cada mudança interna.
35. **DEVE**, em polirrepo, publicar módulos internos como artefatos versionados (ver [05](./05-versionamento-e-gestao-de-artefatos.md)) e adotar política explícita de compatibilidade e de adoção da versão mais recente por consumidores. Porque: sem política, os consumidores ficam fixos em versões antigas e surgem diamantes.
36. **DEVERIA** impor que todo build em produção seja refeito e reimplantado dentro de um horizonte máximo definido (ex.: poucos meses). Porque: limita a defasagem de versão entre componentes.
37. **DEVE** manter um arquivo de propriedade por diretório, versionado, que nomeia quem pode aprovar mudanças naquela subárvore, com herança dos níveis superiores. Porque: propriedade não depende de fronteiras físicas de repositório e se atualiza em reorganizações.
38. **DEVE** impor a aprovação do dono no repositório (regra de proteção de ramo ou verificação no commit), não apenas pedir revisão. Porque: sugestão sem imposição é ignorada sob pressão.
39. **DEVE** proteger o próprio arquivo de propriedade com dono (um dono para ele e para o diretório de configuração de revisão). Porque: quem edita o arquivo livremente remove a imposição.
40. **DEVERIA** usar equipes (grupos) como donos, não pessoas, e garantir que cada dono tenha permissão de escrita. Porque: pessoa sai; dono sem permissão é ignorado silenciosamente.
41. **DEVERIA** incluir validação do arquivo de propriedade no CI. Porque: linhas inválidas são descartadas pelo sistema sem alarde, e arquivos grandes demais podem não carregar.

### Dependências de terceiros dentro do repositório

42. **DEVE** manter um único manifesto global das dependências externas com versão explícita e hash criptográfico de cada uma, alterado só por mudança revisada. Porque: reproduz o build de um commit antigo e bloqueia adulteração.
43. **DEVE** espelhar dependências externas em servidor sob controle da organização e bloquear acesso direto a registros públicos no build. Porque: o hash protege contra adulteração, o espelho protege contra indisponibilidade.
44. **DEVE** registrar toda dependência externa transitiva, com versão e hash, em arquivo versionado e revisado: manifesto escrito à mão ou arquivo de bloqueio gerado pelo resolvedor. O build nunca resolve versões na hora. Porque: resolução durante o build traz versões conflitantes, quebra a versão única e muda o resultado sem mudança no código.
45. **DEVE** avaliar cada importação como custo recorrente: tem testes passando? quem mantém? que compatibilidade promete? com que frequência quebra? quem fará o upgrade? Porque: reuso é barato ao programar e caro ao manter (segurança, dependência de comportamento observável).
46. **DEVERIA** nomear um dono para cada pacote de terceiros no repositório. Porque: pacote órfão vira urgência impossível quando um upgrade de segurança é exigido.
47. **DEVERIA** preferir evidência de testes e CI à confiança em números de versão semântica. Porque: versionamento semântico é estimativa humana; superconstringe (bloqueia upgrades compatíveis) e superpromete (patch que quebra quem dependia de comportamento observável).
48. **EVITAR** exportar (publicar para externos) código sem plano e mandato de suporte. Porque: usuários externos custam mais que internos, e suporte negligenciado gera bifurcações e dano de reputação.

### Escala do controle de versão

49. **DEVE** medir antes de agir: tempo de clone, de status, de checkout e de busca de histórico, por faixa de usuários. Porque: o gargalo (histórico, número de arquivos, binários grandes) define a técnica.
50. **DEVERIA** usar clone parcial (omitir conteúdo de arquivos até serem necessários) combinado com checkout esparso por diretórios (modo "cone") em repositórios grandes. Porque: evita baixar histórico e arquivos fora da área de trabalho.
51. **DEVERIA** usar monitor de sistema de arquivos para acelerar o status, e estruturas de índice e de grafo de commits que escalem com o tamanho. Porque: o status que varre todos os arquivos cresce linear com o repositório.
52. **DEVE** manter binários grandes e não mesclaveis fora do histórico principal (armazenamento de objetos grandes com ponteiros) ou cobertos por filtro de tamanho no clone. Porque: histórico de binários infla clones e não beneficia de delta.
53. **EVITAR** padrões de checkout esparso por regras arbitrárias (não "cone"). Porque: custo O(padrões × arquivos), semântica confusa e sem suporte ao índice esparso.
54. **EVITAR** confiar em clone parcial sem rede estável ou sem servidor de objetos próximo. Porque: cada objeto ausente exige busca e travar a rede trava comandos.
55. **DEVERIA** avaliar sistema de controle de versão centralizado ou com busca sob demanda quando o repositório superar o que a ferramenta distribuída aguenta. Porque: transferir todo o código e histórico para quem toca fração dos arquivos é desperdício em escala.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Código muda junto (mesmas equipes, contratos internos frequentes, refatorações amplas) | Monorepo, ou monorepo virtual se houver restrição de acesso | Polirrepo por fronteira de contrato estável |
| Projetos têm requisitos distintos de acesso, segredo, licença ou conformidade | Repositórios separados por requisito; monorepo virtual para unificar grafo e ferramentas | Monorepo único com propriedade por diretório |
| Poucas equipes, poucas dezenas de módulos, uma linguagem | Repositório único simples com ferramentas nativas da linguagem | Sistema de build baseado em artefatos |
| Mais de uma linguagem, centenas de módulos, CI lento | Sistema de build baseado em artefatos, módulos finos, cache remoto | Mantenha tarefas, mas declare entradas e use cache de camada |
| Build não hermético ou não determinístico | Corrigir antes de ligar cache remoto | Ligar cache remoto com escrita só do CI de ramo protegido |
| CPU local ou do CI é gargalo mesmo com cache | Execução distribuída | Cache remoto apenas |
| Pipeline roda tudo a cada mudança | Alvos afetados + cache remoto, com execução completa periódica | Particionar testes por tempo se não houver grafo confiável |
| Repositório com clone lento | Clone parcial + checkout esparso em cone | Monitor de arquivos e índice esparso; depois avaliar sistema de controle de versão com busca sob demanda |
| Módulos internos usados por poucos consumidores no mesmo repositório | Dependência por fonte, sem versão | Se há consumidores fora do repositório, publicar com versão |
| Biblioteca de terceiros nova | Importar com manifesto global, hash, dono e espelho | Rejeitar ou encapsular se não houver mantenedor |
| Upgrade de terceiros incompatível | Migrar incrementalmente com versão nova coexistindo e bloqueio de novos usuários da antiga | Atômico se todas as dependências compilarem |
| Time de plataforma pequeno sem capacidade de operar infraestrutura de build | Cache remoto gerenciado, polirrepo com plataforma de CI comum | Time dedicado de infraestrutura de build |

> Nota (posição minoritária): defende-se "viver no topo" (Live at Head): depender sempre da versão atual de tudo, com provedores rodando testes dos consumidores antes de cada mudança, no lugar de versões fixadas. É teoricamente sólida mas pouco provada em escala; o texto adota a posição dominante (versão única no repositório, versões explícitas para externos). Também há a seleção de versão mínima (escolher a mais antiga que satisfaz as restrições) como alternativa à mais nova; seus benefícios em escala não estão comprovados. Em outra direção, a literatura de polirrepo valoriza autonomia e menor blast radius de permissões; monorepo e polirrepo bem ferramentados convergem no que importa: versão única, grafo unificado e ferramentas compartilhadas.

## Checklist

**Ao planejar**
- [ ] Os critérios de decisão (acoplamento, acesso, ferramentas, times, escala) foram anotados e a decisão registrada (ver [decisoes-e-documentacao](../decisoes-e-documentacao/)).
- [ ] Existe fonte da verdade declarada e política de ramos alinhada ao desenvolvimento no tronco.
- [ ] A regra da versão única vale para internos e externos, com exceção de migração documentada.
- [ ] O sistema de build é baseado em artefatos, com módulos finos, dependências diretas explícitas e visibilidade mínima.
- [ ] Ferramentas do build vêm do repositório, por hash; rede e escrita na árvore de fontes são proibidas nas ações.
- [ ] Plano para cache local, depois cache remoto com escrita restrita ao CI de ramo protegido; só depois execução distribuída.
- [ ] Alvos afetados definidos: base de comparação, arquivos globais, histórico suficiente no checkout, execução completa periódica.
- [ ] Propriedade de diretórios definida com equipes como donos e imposição na proteção de ramo.
- [ ] Manifesto global de externos com hash, espelho interno e dono por pacote.
- [ ] Medições de escala do controle de versão (clone, status, checkout) e plano de clone parcial e checkout esparso.
- [ ] Política de versionamento de módulos internos para consumidores fora do repositório (ver [05](./05-versionamento-e-gestao-de-artefatos.md)).

**Ao revisar**
- [ ] Segundo build sem mudanças não reconstrói nada; builds em máquinas distintas dão o mesmo hash.
- [ ] Taxa de acerto do cache remoto monitorada; quedas investigadas por diferença de ambiente.
- [ ] Clientes de desenvolvedores e execuções de PR não escrevem no cache que a linha principal e a release leem.
- [ ] Mudança em arquivo global ou de bloqueio de dependências afeta o conjunto esperado.
- [ ] Nenhuma dependência com versão flutuante no que é construído e implantado, e transitivas registradas com hash; nenhuma segunda versão de componente sem plano de migração.
- [ ] Arquivo de propriedade válido, sem linhas ignoradas, protegido por dono, e sem equipe sem permissão.
- [ ] Artefatos de produção reconstruíveis e com hash conferido; sem timestamp, caminho de build ou ordem de arquivos variável.
- [ ] Nenhum pacote de terceiros órfão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Equipe sempre "limpa tudo" antes de buildar | Declarar entradas e saídas; migrar para build baseado em artefatos |
| Mesmo commit gera artefatos com hashes diferentes | Remover timestamp, caminho absoluto, ordem não estável e aleatoriedade |
| Cache remoto com taxa de acerto baixa | Comparar ambiente entre clientes; normalizar variáveis e caminhos; ferramentas por hash |
| Resultado errado vindo do cache | Achar a entrada não declarada (ferramenta do host, variável de ambiente) e declarar; recriar o cache limpo |
| Qualquer desenvolvedor, ou qualquer PR pelo CI, escreve no cache compartilhado | Escrita só do CI de ramo protegido; PR em espaço separado; clientes somente leitura |
| CI executa tudo em cada PR | Alvos afetados com base correta e execução completa periódica |
| Alvos afetados "perdeu um teste" depois de mudar arquivo de configuração | Tratar arquivos globais como entradas; testar o cálculo com mudanças sintéticas |
| Duas versões da mesma biblioteca no produto | Regra da versão única; migração incremental com bloqueio de novos usuários da antiga |
| Dependências transitivas usadas no código sem declarar | Exigir dependências diretas explícitas; migrar em lote com ferramenta |
| Todo alvo público | Privado por padrão; listas de visibilidade por time |
| Módulo gigante por projeto | Quebrar em módulos finos por pacote |
| Polirrepo onde cada mudança exige três PRs sincronizados | Unir em monorepo ou monorepo virtual; ou estabilizar contratos e versionar módulos |
| Monorepo sem propriedade nem visibilidade | Arquivo de propriedade por diretório, imposição na proteção de ramo, visibilidade no build |
| Versão do artefato de terceiros "a mais recente" | Versão explícita com hash no manifesto global |
| Pacote de terceiros sem dono, em uso indireto por muitos times | Atribuir dono; avaliar substituição ou absorção |
| Clone com horas de duração | Clone parcial, checkout esparso, binários grandes fora do histórico |
| Arquivo de propriedade com times sem permissão | Validar no CI; dar permissão de escrita ou trocar o dono |
| Ramos de longa duração com "versões" próprias | Tronco único com funcionalidades desligadas em runtime (ver [07](./07-feature-flags.md)) |

## Exemplo agnóstico

Manifesto declarativo de alvos (pseudocódigo neutro):

```
target "pagamentos-core" {
  tipo        = biblioteca
  fontes      = ["src/**"]
  deps        = ["//comum/dinheiro", "//comum/log"]      # só diretas
  visibilidade = ["//pagamentos/**"]                     # privado ao domínio
  dono        = "equipe-pagamentos"
}

target "pagamentos-api" {
  tipo        = binario
  fontes      = ["api/**"]
  deps        = ["//pagamentos/pagamentos-core"]
  visibilidade = ["//implantacao/**"]
}

externo "biblioteca-json" {
  versao = "4.2.1"
  hash   = "sha256:<hash do pacote>"
  fonte  = espelho-interno
  dono   = "equipe-plataforma"
}
```

Chave de cache de uma ação:

```
chave_acao = hash(
  comando,
  hashes_das_entradas_declaradas,
  hash_da_ferramenta,
  variaveis_de_ambiente_declaradas   # nenhuma outra entra
)

executar(acao):
  se local.tem(chave_acao):         usar local
  senão se remoto.confiavel.tem(chave_acao):               baixar dele
  senão se é build de PR e remoto.do_pr.tem(chave_acao):   baixar dele
  senão:
    saida = executar_isolado(acao)  # sem rede, sem escrita fora das saídas declaradas
    local.grava(chave_acao, saida)
    se identidade == CI e ramo é protegido:  remoto.confiavel.grava(chave_acao, saida)
    senão se identidade == CI:               remoto.do_pr.grava(chave_acao, saida)   # só este PR lê
```

Cálculo de alvos afetados no CI:

```
base     = ultimo_commit_verde(ramo_principal)       # não "commit anterior"
mudados  = arquivos_diferentes(base, HEAD)
raizes   = alvos_cujas_entradas_contem(mudados)
se mudados contem arquivo_global ou arquivo_de_bloqueio:
    raizes = raizes ∪ alvos_declarados_como_dependentes_de_global
afetados = raizes ∪ dependentes_transitivos(grafo, raizes)
executar(testes_de(afetados))          # o cache remoto absorve repetições
agendado(diario): executar(todos_os_testes)   # rede de segurança contra grafo incorreto
```

Propriedade de diretórios (sempre a última regra que casar vence; um dono por equipe):

```
/                       equipe-plataforma
/pagamentos/            equipe-pagamentos
/pagamentos/ledger/     equipe-ledger equipe-pagamentos
/configuracao-de-donos  equipe-plataforma     # o próprio arquivo é protegido
```

Verificação de reprodutibilidade:

```
a = build(commit, ambiente_declarado, maquina_A)
b = build(commit, ambiente_declarado, maquina_B)
exigir hash(a.artefatos) == hash(b.artefatos)
# se diferir: timestamp, caminho, ordem de arquivo, locale, semente aleatória
```

## Referências

**Livros**
- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 16 (Version Control and Branch Management) — https://abseil.io/resources/swe-book/html/ch16.html — embasa: monorepo × polirrepo, regra da versão única, fonte da verdade, política de ramos, propriedade por arquivos de donos, limites de escala.
- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 18 (Build Systems and Build Philosophy) — https://abseil.io/resources/swe-book/html/ch18.html — embasa: sistemas baseados em tarefas × artefatos, hermeticidade, cache e execução remotos, módulos finos, visibilidade, dependências internas e externas, manifesto com hash.
- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 21 (Dependency Management) — https://abseil.io/resources/swe-book/html/ch21.html — embasa: dependência em diamante, limites de versionamento semântico, seleção de versão mínima, "viver no topo", custo de importar dependências.
- Jez Humble, David Farley, *Continuous Delivery* (não aberto: citado por conhecimento consolidado), cap. 13 (Managing Components and Dependencies) e cap. 14 (Advanced Version Control) — embasa: preferir integrar componentes por fonte e manter o tronco como base; confirmado pelo capítulo 16 do livro do Google acima.

**Artigos/papers**
- Andrey Mokhov, Neil Mitchell, Simon Peyton Jones, *Build Systems à la Carte*, ICFP 2018 — https://www.microsoft.com/en-us/research/wp-content/uploads/2018/03/build-systems.pdf (texto lido via extração local) e página https://www.microsoft.com/en-us/research/publication/build-systems-la-carte/ — embasa: escalonador × reconstrutor, bit de sujo, rastros de verificação e construtivos, rastros construtivos profundos, early cutoff, cache em nuvem.

**Blogs**
- Engenharia do Facebook, *Scaling Mercurial at Facebook* — https://engineering.fb.com/2014/01/07/core-infra/scaling-mercurial-at-facebook/ — embasa: repositório único em escala, monitor de sistema de arquivos para status, busca sob demanda de conteúdo de arquivos para clones rápidos.
- monorepo.tools — https://monorepo.tools/ — embasa: definição de monorepo (projetos distintos com relações bem definidas, não monólito), alvos afetados, cache local e remoto, execução distribuída, restrições automatizadas, monorepo sintético, comparação com polirrepo.
- Nx, *Run only tasks affected by a PR* — https://nx.dev/ci/features/affected — embasa: cálculo de afetados por diff e entradas declaradas, impacto de arquivo de bloqueio, escolha de base em CI, entradas não declaradas, combinação com cache remoto.

**Sites/guias de referência**
- Reproducible Builds, *Definition* — https://reproducible-builds.org/docs/definition/ — embasa: definição (artefatos idênticos bit a bit) e verificação por hash.
- Reproducible Builds, *SOURCE_DATE_EPOCH* — https://reproducible-builds.org/docs/source-date-epoch/ — embasa: variável padronizada de data-fonte, uso no lugar do relógio, formatação em UTC.
- Reproducible Builds, *Documentation* — https://reproducible-builds.org/docs/ — embasa: lista de fontes de variância (timestamps, fusos, locale, caminhos, aleatoriedade, ordenação, metadados de arquivos).
- Bazel, *Remote caching* — https://bazel.build/remote/caching — embasa: mapa de ações e armazém endereçado por conteúdo, escrita restrita ao CI, clientes só-leitura, exclusão de alvos sensíveis, causas de acerto ruim (variáveis de ambiente, ferramentas fora do espaço de trabalho, mudança concorrente de entradas).
- Bazel, *Hermeticity* — https://bazel.build/basics/hermeticity — embasa: definição de build hermético, fontes de não hermeticidade, verificação por build nulo e contêiner mínimo.
- Bazel, *Remote execution* — https://bazel.build/remote/rbe — embasa: execução distribuída de ações, benefícios e restrições impostas ao build.
- Git, *Partial clone* — https://git-scm.com/docs/partial-clone — embasa: filtros, objetos prometidos, busca sob demanda, custos de latência e dependência de rede.
- Git, *sparse-checkout* — https://git-scm.com/docs/git-sparse-checkout — embasa: modo cone × não cone, índice esparso, custos do modo não cone.
- GitHub, *About code owners* — https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-code-owners — embasa: arquivo de donos por padrão de caminho, última regra vence, imposição por proteção de ramo, proteção do próprio arquivo, falhas silenciosas, limite de tamanho.
