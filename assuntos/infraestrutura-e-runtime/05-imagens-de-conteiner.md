---
assunto: infraestrutura-e-runtime
topico: imagens-de-conteiner
resumo: "Como desenhar e construir imagens de contêiner imutáveis, pequenas, reprodutíveis e seguras: camadas, múltiplos estágios, cache, usuário sem privilégio, o que não entra na imagem e referência por resumo."
quando_ler: "ao escrever ou revisar o arquivo de construção de uma imagem, escolher imagem base, decidir onde vai configuração ou segredo, ou definir como o ambiente referencia a imagem a executar"
relacionados: [infraestrutura-e-runtime/02-aplicacao-de-doze-fatores, infraestrutura-e-runtime/04-isolamento-e-virtualizacao, infraestrutura-e-runtime/06-orquestracao-de-conteineres, infraestrutura-e-runtime/09-inicializacao-do-processo-e-sinais, infraestrutura-e-runtime/12-armazenamento-no-runtime, infraestrutura-e-runtime/13-configuracao-em-runtime, infraestrutura-e-runtime/16-infraestrutura-imutavel, entrega-continua, seguranca-por-design]
---
# Imagens de contêiner: construção e desenho

## Conceitos

**Imagem** é um artefato imutável que empacota o sistema de arquivos e os metadados de execução (comando de partida, variáveis padrão, usuário, portas) de um processo. O contêiner é uma instância em execução da imagem; a imagem nunca muda durante a execução. Isso materializa a infraestrutura imutável (ver [16-infraestrutura-imutavel](./16-infraestrutura-imutavel.md)): corrigir significa construir outra imagem e substituir, nunca alterar a que roda.

**Estrutura (padrão aberto de formato de imagem):**

- **Camadas**: conjuntos de mudanças no sistema de arquivos, empilhados em ordem. Cada camada é um arquivo comprimido identificado pelo hash do conteúdo. Camada apagada em etapa posterior continua ocupando espaço e continua recuperável, porque a anterior permanece na pilha.
- **Configuração**: documento com usuário, comando, variáveis, diretório de trabalho, histórico das camadas.
- **Manifesto**: lista de referências (resumo, tamanho, tipo) à configuração e às camadas. O **resumo do manifesto** é o hash do próprio manifesto e identifica a imagem de forma única.
- **Índice de imagens**: documento acima do manifesto que aponta para um manifesto por plataforma (arquitetura de processador e sistema operacional). O rótulo de uma imagem multiplataforma normalmente aponta para o índice; o cliente escolhe o manifesto da própria plataforma.
- **Endereçamento por conteúdo**: se o conteúdo muda, o resumo muda. Camadas idênticas são compartilhadas entre imagens, baixadas uma só vez por nó e armazenadas uma só vez.

**Rótulo (tag)** é um ponteiro mutável nomeado dentro de um repositório de imagens: pode ser reapontado para outro resumo a qualquer momento por quem tem permissão de escrita. **Resumo (digest)** é o endereço imutável. Rótulo comunica intenção (série de versão); resumo garante identidade.

**Por que o desenho da imagem importa:**

- **Partida e escala**: o nó precisa baixar e descompactar camadas ausentes antes de iniciar. Imagem grande aumenta o tempo entre "agendado" e "pronto", e piora escala sob pico e recuperação de falha (ver [06-orquestracao-de-conteineres](./06-orquestracao-de-conteineres.md)).
- **Superfície de ataque**: cada binário, biblioteca e shell presente é possibilidade de vulnerabilidade e ferramenta para um invasor. O que não está na imagem não pode ser explorado nem precisa de correção.
- **Velocidade de construção**: a ordem das camadas define quanto do cache é reaproveitado, logo o tempo do ciclo de feedback.
- **Reprodutibilidade**: a mesma entrada deve gerar a mesma imagem, ou pelo menos o mesmo comportamento, para que rollback, auditoria e investigação sejam confiáveis.

**Isolamento** do contêiner é assunto de [04-isolamento-e-virtualizacao](./04-isolamento-e-virtualizacao.md). Este tópico trata do conteúdo e da forma da imagem, não de como o núcleo isola o processo.

## Regras

1. **DEVE** tratar a imagem como imutável e idêntica em todos os ambientes; só configuração externa muda entre ambientes. Porque: promover o mesmo artefato do teste à produção elimina a classe "funciona no teste, falha na produção" por diferença de conteúdo (ver [14-ambientes-e-paridade](./14-ambientes-e-paridade.md)).
2. **DEVE** usar construção em múltiplos estágios: um estágio com compilador, gerenciador de pacotes e ferramentas de teste, e um estágio final que recebe apenas o artefato executável e as dependências de execução. Porque: ferramentas de construção não executam em produção e só aumentam tamanho e superfície.
3. **DEVE** executar o processo como usuário sem privilégio, com identificadores numéricos de usuário e grupo explícitos e fixos no arquivo de construção. Porque: comprometer o processo não deve render privilégio administrativo dentro do contêiner; identificadores automáticos podem variar entre construções e quebrar permissões de volume.
4. **DEVE** garantir que a aplicação funcione com sistema de arquivos raiz somente leitura, direcionando gravações para diretórios temporários em memória ou volumes declarados. Porque: impede que invasor grave binários ou altere a aplicação e força a separação entre código e dados (ver [12-armazenamento-no-runtime](./12-armazenamento-no-runtime.md)).
5. **DEVE** manter fora da imagem: segredos, credenciais, chaves privadas, configuração específica de ambiente, endereços de dependências e dados de negócio. Porque: camadas são legíveis por qualquer um com acesso à imagem, ficam em cache e réplicas, e apagar numa camada posterior não remove da anterior.
6. **DEVE** fornecer configuração e segredos em execução (variáveis de ambiente, arquivos montados, serviço de segredos) conforme [13-configuracao-em-runtime](./13-configuracao-em-runtime.md). Porque: é o que permite uma só imagem para todos os ambientes e rotação de segredo sem reconstrução.
7. **DEVE** passar segredos necessários durante a construção (por exemplo, token de repositório privado de pacotes) por mecanismo de montagem temporária de segredo do construtor, nunca por argumento de construção, variável de ambiente ou cópia de arquivo seguida de remoção. Porque: argumentos e variáveis ficam registrados no histórico da imagem; cópia seguida de remoção deixa o arquivo na camada.
8. **DEVE** implantar referenciando a imagem por resumo imutável (rótulo apenas como informação humana ao lado, ou resolvido para resumo na promoção). Porque: o rótulo pode ser reapontado; dois nós podem executar conteúdos diferentes sob o mesmo rótulo, e rollback por rótulo não garante o mesmo artefato.
9. **DEVE** fixar a imagem base por resumo no arquivo de construção e atualizar esse resumo por processo automatizado e revisável (pedido de mudança gerado por ferramenta, com teste). Porque: base flutuante torna a construção não reprodutível; base congelada sem atualização acumula vulnerabilidades.
10. **DEVE** reconstruir e reimplantar imagens periodicamente, mesmo sem mudança de código, para incorporar correções da base e das dependências do sistema operacional. Porque: a imagem é um instantâneo; vulnerabilidades surgem depois da construção.
11. **DEVE** ordenar instruções da menos para a mais volátil: base, pacotes do sistema, manifesto de dependências da aplicação, instalação de dependências, e por último o código-fonte. Porque: o cache invalida a partir da primeira instrução alterada; mudar código não deve reinstalar dependências.
12. **DEVE** manter arquivo de exclusão do contexto de construção (equivalente a lista de ignorados) cobrindo controle de versão, dependências locais, artefatos de construção, segredos locais e dados. Porque: reduz o contexto enviado, evita invalidação espúria de cache e impede vazamento de arquivos locais para dentro de camadas.
13. **DEVE** executar o processo da aplicação como processo principal do contêiner, em forma de vetor de argumentos (sem shell intermediário), tratando sinais conforme [09-inicializacao-do-processo-e-sinais](./09-inicializacao-do-processo-e-sinais.md). Porque: o shell intermediário não repassa sinais de parada e impede desligamento gracioso.
14. **DEVE** combinar atualização do índice de pacotes e instalação no mesmo comando e remover caches do gerenciador de pacotes na mesma camada, e **DEVE** instalar só o necessário, sem pacotes recomendados opcionais. Porque: índice em camada separada fica em cache e instala versão obsoleta; limpeza em camada posterior não reduz o tamanho.
15. **DEVE** habilitar falha da construção quando qualquer etapa de uma sequência encadeada falhar (falha em qualquer ponto de um pipeline de comandos). Porque: sem isso, uma etapa intermediária quebrada gera imagem incompleta com construção "bem-sucedida".
16. **DEVERIA** escolher imagem final mínima: sem gerenciador de pacotes, sem shell, só o artefato e suas bibliotecas de execução; para binários estáticos, base vazia ou quase vazia. Porque: reduz tamanho, tempo de partida, quantidade de componentes a corrigir e ferramentas disponíveis a um invasor.
17. **DEVERIA** oferecer variante de depuração separada (com shell e ferramentas), nunca usada em produção, ou depurar por contêiner efêmero anexado ao processo em vez de embutir ferramentas. Porque: preserva a imagem de produção mínima sem perder a capacidade de investigação.
18. **DEVERIA** usar uma única preocupação por contêiner (um processo principal), com camadas de base compartilhadas entre serviços da mesma plataforma. Porque: simplifica ciclo de vida, escala independente e reaproveitamento de camadas no nó.
19. **DEVERIA** tornar a construção reprodutível: fixar versões de base, de pacotes do sistema e de dependências da aplicação (com arquivo de travamento e verificação de hash), fixar timestamps de arquivos a partir de uma época derivada do commit, e evitar embutir data/hora de construção ou valores aleatórios. Porque: reprodutibilidade permite verificar que um artefato corresponde ao código-fonte e produz resumos estáveis.
20. **DEVERIA** publicar imagens multiplataforma por índice quando houver nós de mais de uma arquitetura de processador, construindo e testando cada variante, não só emulando. Porque: imagem de uma arquitetura não executa em outra; o índice deixa o cliente escolher o manifesto correto sem mudar a referência.
21. **DEVERIA** declarar metadados (origem do código, revisão, licença, responsável) como rótulos de imagem. Porque: permite rastrear de que código e de quem veio a imagem em execução.
22. **DEVERIA** executar com todas as capacidades privilegiadas do núcleo removidas e bloqueio de elevação de privilégio, adicionando apenas o estritamente necessário; essa configuração é da plataforma, mas a imagem deve ser compatível com ela (porta acima de 1024, sem binários setuid). Porque: reduz o que um processo comprometido consegue fazer.
23. **EVITAR** rótulo flutuante (por exemplo, "mais recente") como referência de implantação ou de base. Porque: muda sem aviso e torna incidentes não reproduzíveis.
24. **EVITAR** servidor de acesso remoto, agente de gerenciamento ou ferramenta de administração dentro do contêiner da aplicação. Porque: a imagem é substituída, não administrada; esses componentes ampliam a superfície e incentivam alteração manual em execução.
25. **EVITAR** baixar e executar código remoto durante a construção sem verificação de hash. Porque: o conteúdo pode mudar entre construções e comprometer a imagem silenciosamente.
26. **EVITAR** dados persistentes dentro da camada gravável do contêiner. Porque: somem na substituição do contêiner; use volume ou serviço externo.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Linguagem compila para binário estático | Estágio final com base vazia ou mínima, copiando só o binário, certificados de CA e dados de fuso se necessário | Use base mínima com o runtime da linguagem |
| Linguagem interpretada ou com máquina virtual | Estágio de construção instala dependências em diretório isolado; estágio final copia só esse diretório sobre base com apenas o runtime | Nunca copie compilador nem gerenciador de pacotes para o final |
| Dependência exige biblioteca C nativa e biblioteca de sistema | Use base com a biblioteca C padrão mais comum da distribuição (compatibilidade ampla) | Base ultraleve com biblioteca C alternativa só se testar a compatibilidade; para linguagens com binários pré-compilados, pode obrigar compilação e ficar mais lento e maior |
| Precisa de shell e utilitários só para depuração | Variante de depuração separada ou contêiner efêmero de depuração | Não inclua shell na imagem de produção |
| Imagem base atualizada com correção de segurança | Automação abre mudança alterando o resumo fixado; pipeline testa e reconstrói | Reconstrução agendada que puxa a base mais recente, com teste |
| Ambiente precisa de reversão exata | Implante por resumo; rollback = reapontar para o resumo anterior | Se o rótulo for obrigatório pela plataforma, torne o repositório imutável para rótulos de versão |
| Aplicação precisa gravar arquivos temporários | Sistema de arquivos somente leitura + diretório temporário em memória | Volume dedicado; nunca abra a raiz inteira para escrita |
| Segredo necessário na construção | Montagem temporária de segredo do construtor | Reestruture para não precisar (baixe dependências por proxy interno autenticado fora da imagem) |
| Segredo necessário na execução | Injeção em execução (arquivo montado ou serviço de segredos) | Variável de ambiente injetada pela plataforma, ciente de que pode vazar em dumps de diagnóstico |
| Há nós de mais de uma arquitetura | Índice multiplataforma com construção nativa ou cruzada testada por arquitetura | Restrinja o agendamento a uma arquitetura e documente |
| Muitos serviços compartilham pilha | Estágio-base comum e camadas de base padronizadas na organização | Bases por serviço apenas se runtimes forem diferentes |
| Imagem de terceiros precisa ser usada | Publicar cópia interna fixada por resumo, de origem confiável | Não executar imagem de origem desconhecida |
| Tempo de partida é crítico | Reduza tamanho, número de camadas grandes e dependências; pré-aqueça imagens nos nós | Avalie modelo de computação alternativo (ver [03-modelos-de-computacao-e-criterios-de-escolha](./03-modelos-de-computacao-e-criterios-de-escolha.md)) |
| Configuração varia por ambiente | Externalize (ver [13-configuracao-em-runtime](./13-configuracao-em-runtime.md)) | Nunca gere uma imagem por ambiente |

> Nota (posição minoritária): bases ultraleves com biblioteca C alternativa são recomendadas em guias oficiais como padrão para reduzir tamanho, mas há análises práticas mostrando que, para linguagens com pacotes binários pré-compilados, elas podem gerar construções muito mais lentas, imagens às vezes maiores e problemas de compatibilidade. A posição adotada aqui é: base mínima de biblioteca C comum ou imagem sem distribuição, e ultraleve só após teste.

> Nota (posição minoritária): alguns autores defendem imagens "sem distribuição" como padrão universal e proíbem qualquer shell. Na prática a posição dominante é a mesma para produção, com variante de depuração ou contêiner efêmero como válvula de operação.

> Nota (limite da reprodutibilidade): reprodutibilidade bit a bit é difícil (ordem de arquivos, timestamps, metadados de camadas). A posição dominante exige pelo menos reprodutibilidade de comportamento e dependências fixadas; bit a bit é objetivo para cadeias críticas.

## Checklist

**Ao planejar**

- [ ] A mesma imagem será promovida a todos os ambientes, sem variantes por ambiente.
- [ ] Definido o que é configuração e segredo externos, e como chegam em execução.
- [ ] Escolhida a imagem base final (mínima) e a de construção, com política de atualização e dono.
- [ ] Definidas as arquiteturas de processador dos nós e se é preciso índice multiplataforma.
- [ ] Orçamento de tamanho e de tempo de download compatível com a meta de partida e escala.
- [ ] Previstos diretórios graváveis (temporários e volumes) para operar com raiz somente leitura.
- [ ] Previsto como depurar sem shell na imagem de produção.
- [ ] Definido quem reconstrói periodicamente e com que cadência.

**Ao revisar**

- [ ] Construção em múltiplos estágios; estágio final sem compilador, gerenciador de pacotes ou ferramentas de teste.
- [ ] Usuário sem privilégio com identificadores numéricos explícitos; nenhuma necessidade de privilégio de administrador.
- [ ] Aplicação roda com raiz somente leitura e sem capacidades extras.
- [ ] Nenhum segredo, credencial ou configuração de ambiente nas camadas, no histórico, em argumentos ou variáveis de construção.
- [ ] Dependências instaladas antes do código-fonte; cache reaproveitado ao mudar só código.
- [ ] Arquivo de exclusão do contexto presente e completo.
- [ ] Base e dependências fixadas; base por resumo com atualização automatizada.
- [ ] Referência de implantação por resumo; nenhuma referência a rótulo flutuante.
- [ ] Comando de partida em forma de vetor e processo da aplicação como principal.
- [ ] Índice de pacotes e instalação no mesmo comando, caches removidos na mesma camada.
- [ ] Imagem testada em cada arquitetura publicada.
- [ ] Metadados de origem e revisão presentes.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Imagem de centenas de megabytes ou gigabytes com compilador e ferramentas dentro | Múltiplos estágios e base final mínima |
| Cada mudança de uma linha reinstala todas as dependências | Copiar primeiro o manifesto de dependências, instalar, depois copiar o código |
| Segredo apagado numa camada posterior ("copiar e remover") | Montagem temporária de segredo; revogar e rotacionar o segredo já exposto |
| Token em argumento ou variável de construção | Montagem temporária de segredo; invalidar o token |
| Processo roda como administrador | Usuário numérico sem privilégio; ajustar propriedade dos arquivos |
| Raiz gravável e aplicação grava em qualquer lugar | Declarar diretórios graváveis; ativar raiz somente leitura |
| Rótulo "mais recente" na implantação ou na base | Resumo fixado e atualização automatizada |
| Dois nós executam conteúdos diferentes sob o mesmo rótulo | Implantar por resumo; tornar rótulos de versão imutáveis no repositório |
| Uma imagem por ambiente, com configuração embutida | Uma imagem, configuração externa |
| Banco de dados, dados de teste ou arquivos de usuário na imagem | Volume ou serviço externo; fora da imagem |
| Servidor de acesso remoto dentro do contêiner | Remover; depurar por contêiner efêmero e substituir em vez de administrar |
| Imagem não reconstruída por meses | Reconstrução periódica e atualização automática de base |
| Comando de partida em forma de texto de shell e sinais ignorados | Forma de vetor; ver [09-inicializacao-do-processo-e-sinais](./09-inicializacao-do-processo-e-sinais.md) |
| Imagem falha em nós de outra arquitetura ("formato de executável inválido") | Índice multiplataforma e teste por arquitetura |
| Atualização do índice de pacotes em instrução separada da instalação | Um só comando com limpeza na mesma camada |
| Construção "passa" mas imagem está incompleta por falha em meio de sequência | Habilitar falha em pipeline de comandos |
| Imagem de origem desconhecida executada diretamente | Cópia interna de origem confiável, fixada por resumo |
| Tamanho cresce a cada versão sem medição | Orçamento de tamanho no pipeline com falha acima do limite |

## Exemplo agnóstico

Arquivo de construção em pseudocódigo neutro (as palavras-chave são ilustrativas):

```
# Estágio 1: construção (base completa, fixada por resumo)
ESTAGIO construcao A PARTIR DE base_completa@resumo:aaaa...
  COPIAR manifesto_de_dependencias, arquivo_de_travamento  PARA /src/
  EXECUTAR instalar_dependencias --somente-travadas --verificar-hash   # camada cacheável
  COPIAR codigo_fonte PARA /src/
  EXECUTAR compilar_e_empacotar --saida /out/app
  EXECUTAR testes_unitarios                                            # só neste estágio

# Estágio 2: final (base mínima, fixada por resumo)
ESTAGIO final A PARTIR DE base_minima@resumo:bbbb...
  COPIAR DE construcao /out/app PARA /app/app
  CRIAR USUARIO uid=10001 gid=10001 sem_shell sem_home_gravavel
  DECLARAR diretorio_gravavel /tmp (em memória) ; volume_opcional /var/dados
  USUARIO 10001:10001
  ROTULOS origem=<url>, revisao=<id_do_commit>
  PORTA 8080                         # acima de 1024, sem privilégio
  PARTIDA ["/app/app"]               # vetor, sem shell; processo principal

# Segredo de construção (se inevitável), nunca em ARG/ENV/COPY:
#   EXECUTAR com_montagem_temporaria_de_segredo(token) -> instalar_pacote_privado
```

Implantação e promoção:

```
imagem_candidata = construir(commit)            # resumo R1 gerado
testar(R1) em ambiente de teste
promover: ambiente.producao.imagem = "repo/app@R1"   # mesmo resumo do teste
config  = montada_em_execucao(ambiente)         # URL do banco, flags
segredo = injetado_em_execucao(cofre)           # nunca na imagem
rollback: ambiente.producao.imagem = "repo/app@R0"   # resumo anterior exato
```

Atualização de base: um processo automático compara o resumo da base fixada com o atual do rótulo da série; se diferir, abre uma mudança alterando o resumo, roda construção e testes e só então reconstrói e reimplanta.

## Referências

**Livros**

- Liz Rice, *Container Security* (O'Reilly, 2020), capítulo sobre imagens de contêiner (construção, segredos, camadas, resumos e rótulos) — não aberto: citado por conhecimento consolidado; a página da editora respondeu 403 — embasa: segredos em camadas permanecem recuperáveis, imagem é imutável e identificada por resumo, redução de superfície por imagens mínimas (regras 5, 7, 8, 16; confirmado por OWASP Docker Security Cheat Sheet e pelo guia de boas práticas de construção abaixo).
- Bilgin Ibryam e Roland Huß, *Kubernetes Patterns* (2ª ed., O'Reilly, 2023), padrões Predictable Demands e Declarative Deployment — não aberto: citado por conhecimento consolidado; a página da editora respondeu 403 — embasa: imagem como unidade imutável de implantação, tamanho e demandas previsíveis afetando agendamento e partida (confirmado pela especificação de formato de imagem e pela documentação de construção em múltiplos estágios).
- Nigel Poulton, *Docker Deep Dive*, capítulos sobre imagens e construção — não aberto: citado por conhecimento consolidado; a prévia do livro foi barrada por verificação anti-robô e não foi contornada — embasa: camadas, resumos, cache de camadas, multiplataforma (confirmado pela especificação de formato de imagem e pelo guia de boas práticas).

**Artigos/papers**

- NIST, *Application Container Security Guide* (SP 800-190) — https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-190.pdf — não aberto: citado por conhecimento consolidado; o PDF foi baixado, mas o texto não pôde ser extraído — embasa: riscos de imagem (vulnerabilidades desatualizadas, segredos embutidos, imagem não confiável, defeitos de configuração) e contramedidas (regras 5, 10, 24); confirmado pelo guia OWASP.

**Blogs**

- Itamar Turner-Trauring, índice de artigos sobre contêineres e empacotamento — https://pythonspeed.com/docker/ — embasa: ordem das camadas para cache (dependências antes do código), múltiplos estágios, ressalva sobre bases ultraleves lentas e maiores para linguagens com pacotes binários, necessidade de reconstruir para evitar cache com dependências inseguras (regras 10, 11, nota minoritária). Apenas o índice foi lido, com resumos das páginas.

**Sites/guias de referência**

- Open Container Initiative, *Image Format Specification* — https://raw.githubusercontent.com/opencontainers/image-spec/main/spec.md — embasa: modelo de manifesto, configuração, camadas como conjuntos de mudanças, identidade por conteúdo e índice multiplataforma (Conceitos). A página da especificação no repositório respondeu 503; o conteúdo foi lido pela versão bruta.
- Docker Docs, *Building best practices* — https://docs.docker.com/build/building/best-practices/ — embasa: múltiplos estágios, bases confiáveis e mínimas, fixação por resumo e atualização automatizada, reconstrução periódica, ordem de cache, limpeza de índice de pacotes na mesma camada, arquivo de exclusão, usuário sem privilégio com identificadores explícitos, falha em pipeline, comando em forma de vetor e processo principal (regras 2, 3, 9–15).
- Docker Docs, *Multi-stage builds* — https://docs.docker.com/build/building/multi-stage/ — embasa: mecânica de estágios nomeados, cópia entre estágios, parada em estágio-alvo para separar depuração de produção (regras 2, 17).
- OWASP, *Docker Security Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Docker_Security_Cheat_Sheet.html — embasa: usuário sem privilégio, raiz somente leitura com diretório temporário em memória, remoção de capacidades, bloqueio de elevação de privilégio, segredos fora da imagem e montagem temporária de segredo na construção (regras 3, 4, 7, 22).
- Reproducible Builds, *SOURCE_DATE_EPOCH* — https://reproducible-builds.org/docs/source-date-epoch/ — embasa: época fixa derivada do código-fonte no lugar do relógio, UTC, e a ressalva de que a propagação para timestamps de camadas exige opção explícita (regra 19, nota de reprodutibilidade).
- GoogleContainerTools, *distroless* (README) — https://github.com/GoogleContainerTools/distroless/blob/main/README.md — embasa: imagens sem gerenciador de pacotes nem shell, ordens de grandeza de tamanho, variantes sem privilégio e de depuração, índice por arquitetura (regras 16, 17, 20).
