---
assunto: seguranca-por-design
topico: seguranca-da-cadeia-de-suprimentos
resumo: "Controles sobre tudo o que entra no software (dependências, ferramentas, imagens base) e sobre o caminho do commit ao artefato implantado: fixação e verificação, inventário, priorização de vulnerabilidades, proveniência, construção hermética e proteção da esteira."
quando_ler: "ao adicionar ou atualizar dependências, ao desenhar a construção e a publicação de artefatos, ao definir a política de implantação, ao receber alertas de vulnerabilidade em componentes de terceiros ou ao endurecer a esteira de construção"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/10-gestao-de-segredos, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/14-ciclo-de-desenvolvimento-seguro, seguranca-por-design/15-testes-de-seguranca, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/17-gestao-de-vulnerabilidades-e-resposta-a-incidentes, entrega-continua]
---
# Segurança da cadeia de suprimentos de software

## Conceitos

**Cadeia de suprimentos de software** é o conjunto de tudo o que contribui para o artefato que roda em produção: código próprio, dependências diretas e transitivas, compiladores e ferramentas de construção, imagens base, configuração, o sistema de construção e a esteira, os repositórios de código e de pacotes, e as pessoas e contas com acesso a cada etapa. O código só tem efeito depois de construído e implantado; um atacante que controla qualquer elo antes disso controla o que roda, ainda que o código-fonte revisado esteja limpo.

**Modelo mental: cada elo é uma fronteira de confiança.** Adotar uma dependência é delegar execução de código a alguém que você normalmente não conhece, sem o suporte contratual que existia no software comercial clássico; a garantia restante é reputação. Risco = probabilidade × dano, e o dano depende do contexto: o mesmo pacote é aceitável num protótipo e inaceitável num serviço que processa dinheiro ou dados pessoais.

**Vetores de ataque, da dependência ao artefato implantado** (organizados pela posição na cadeia):

| Posição | Vetor | Exemplo |
|---|---|---|
| Fonte | Alteração não autorizada pelo canal oficial; comprometimento do repositório ou de conta de mantenedor | Contribuição maliciosa aprovada sem revisão real; conta de mantenedor tomada |
| Fonte | Construção a partir de código que não é o oficial | Artefato construído de uma cópia adulterada em vez do repositório canônico |
| Dependência | Pacote malicioso publicado de propósito | Pacote novo cujo gatilho de instalação exfiltra credenciais |
| Dependência | Nome parecido (typosquatting) | Pacote com nome a um caractere de distância de um popular |
| Dependência | Confusão de dependências | Nome interno resolvido no registro público, que serve uma versão maior |
| Dependência | Comprometimento de pacote legítimo | Mantenedor perde a conta ou entrega o projeto a quem o envenena; versão publicada sem passar pelo repositório de código |
| Dependência | Remoção ou substituição de versão | Pacote retirado do registro quebra construções; versão republicada com conteúdo diferente |
| Construção | Comprometimento da esteira ou do executor | Passo de construção rouba chaves de assinatura ou injeta código no artefato |
| Construção | Execução envenenada da esteira | Alteração do arquivo que define a esteira, ou de entrada controlada por terceiro, faz a esteira executar comandos do atacante |
| Construção | Ferramenta com porta dos fundos | Compilador ou gerador comprometido insere código em todo artefato |
| Publicação | Pacote modificado enviado ao registro sem passar pela construção oficial; registro comprometido | Artefato adulterado publicado com a proveniência original |
| Consumo | Artefato trocado em trânsito ou após o registro; imagem base de terceiros comprometida | Camada base com código adicional puxada por etiqueta mutável |
| Implantação | Implantação direta que contorna toda a esteira | Credencial de produção permite subir binário qualquer |

O estudo empírico de ataques reais (centenas de pacotes maliciosos em registros públicos) mostra duas árvores: como o código malicioso entra na árvore de dependências do consumidor (injeção) e em que momento ele executa (instalação, importação, execução). Isso implica que defesa só no momento da execução, ou só na revisão de código próprio, deixa a maior parte da superfície aberta.

**Princípios estruturais** (convergem entre as fontes):

1. **Controles cedo, rejeição no fim.** Controles sobre fonte, construção e testes valem pouco se um atacante pode implantar direto em produção. O ambiente de implantação deve rejeitar o que não veio da cadeia legítima.
2. **Verificar artefatos, não só pessoas.** Quem iniciou a implantação pode errar ou estar comprometido. O ambiente exige prova de que cada etapa automatizada ocorreu.
3. **Autorização multipartes.** Nenhum indivíduo deve conseguir sozinho levar uma mudança à produção; a revisão obrigatória é o mecanismo.
4. **Tudo que entra tem identidade inequívoca.** Versão fixa, ou melhor, resumo criptográfico (hash) do conteúdo. Referência flutuante (etiqueta, "mais recente", faixa de versões) é entrada não verificada.
5. **Insiders benignos, maliciosos e contas de insiders comprometidas entram no modelo** com a mesma seriedade; ver [modelagem de ameaças](./02-modelagem-de-ameacas.md).

**Proveniência** é um registro verificável de como um artefato foi construído: identificadores das saídas (hash), entradas (commit de origem, dependências, ferramentas), comando e parâmetros de construção, ambiente e entidade que executou. Só tem valor se for **autêntica** (assinada por identidade conhecida), **vinculada ao artefato** (o hash confere) e **verificada contra expectativas** (origem canônica, esteira oficial, parâmetros esperados). Proveniência não assinada ou nunca verificada é só documentação.

**Níveis de garantia.** O modelo de referência tem duas trilhas independentes. A de construção tem quatro níveis:

| Nível | Exigência | Protege contra |
|---|---|---|
| L0 | Nada | Nada; só para desenvolvimento e teste |
| L1 | Proveniência existe e descreve a construção | Erros e falta de documentação; não protege contra adulteração |
| L2 | Proveniência assinada, gerada por plataforma de construção hospedada, separada da estação de uma pessoa | Adulteração depois da construção |
| L3 | Plataforma endurecida: execuções isoladas entre si, material de assinatura inacessível aos passos definidos pelo projeto | Adulteração durante a construção, inclusive por insiders, credenciais comprometidas ou outros inquilinos |

O nível do artefato é determinado pela identidade da plataforma de construção que o produziu, e não por declaração do próprio artefato.

A trilha de fonte mede como cada revisão do código foi produzida: código versionado (L1), histórico protegido e com proveniência (L2), controles técnicos contínuos nos ramos protegidos (L3) e revisão por duas pessoas (L4). As regras 49 a 52 são os controles dessa trilha.

**Construção hermética, reprodutível e verificável** são propriedades distintas:

- **Hermética**: todas as entradas (código, compiladores, ferramentas, bibliotecas) são declaradas antes da construção, com referências inequívocas, e a construção não busca nada fora delas. Uma construção que baixa a "versão mais recente" no meio do caminho pode até repetir resultado por coincidência, mas não é hermética.
- **Reprodutível**: mesmas entradas e mesmas instruções produzem saídas idênticas bit a bit, verificáveis por comparação de hash. Quase sempre exige hermeticidade, mais a remoção de fontes de não determinismo (datas e horas, fuso, idioma e locale, aleatoriedade, caminho de construção, ordem de entradas e saídas, metadados de arquivos compactados, informações de versão embutidas).
- **Verificável**: a proveniência é confiável. Não exige reprodutibilidade, mas é desejável.

**Arquiteturas de verificação de construção:** (a) serviço de construção confiável que assina a proveniência com chave só dele (não exige reprodutibilidade); (b) reconstrução própria pelo verificador (confiável, porém lenta demais para decisão de implantação em milissegundos); (c) serviço de reconstrução independente, em que um quórum reproduz a construção e atesta o resultado.

**Inventário de componentes (SBOM)** é uma lista aninhada dos componentes que compõem um software: nome, versão, identificador estável do pacote, fornecedor, relação de dependência, hash e licença. Sozinho é inventário, não segurança; seu valor aparece ao cruzar com informação de vulnerabilidade e ao responder "estamos expostos?" em minutos. A **declaração de explorabilidade (VEX)** é um atestado, complementar ao inventário, de que o produto é ou não afetado por uma vulnerabilidade conhecida, com justificativa (por exemplo, código vulnerável não é alcançável).

**Esteira de construção como alvo.** A esteira tem acesso a código-fonte, segredos, registros de artefatos e produção; comprometê-la dá ao atacante tudo isso e a capacidade de adulterar o que sai. Os riscos recorrentes: controle de fluxo insuficiente (mudança chega à produção sem revisão), gestão de identidade e acesso fraca, abuso da cadeia de dependências, execução envenenada, permissões excessivas por esteira, higiene de credenciais, configuração insegura, serviços de terceiros sem governança, validação de integridade de artefatos ausente, e logs insuficientes.

**Fora do escopo deste tópico:** o desenho e os estágios da esteira de entrega (assunto [entrega contínua](../entrega-continua/)); o armazenamento e a rotação de segredos usados na esteira ([gestão de segredos](./10-gestao-de-segredos.md)); a cadeia de suprimentos de modelos e dados de IA (assunto [IA como componente](../ia-como-componente/)); e a análise de composição como técnica de teste ([testes de segurança](./15-testes-de-seguranca.md)). Aqui entra o que cada um deles exige da cadeia; o resto está nos links.

## Regras

### Entrada: dependências e componentes de terceiros

1. **DEVE** tratar toda dependência como código de terceiros executado com os privilégios do seu sistema, e decidir adotá-la conscientemente. Porque: adicionar uma linha ao manifesto delega confiança a autores desconhecidos e a toda a sua própria árvore.
2. **DEVE** avaliar antes de adotar: manutenção ativa e histórico de commits, quantidade e perfil de mantenedores, histórico de vulnerabilidades, qualidade e testes, licença, número e qualidade das dependências transitivas, necessidade real (quanto da biblioteca você usa). Porque: a maior parte do risco é decidida na escolha, e remover depois custa mais.
3. **DEVERIA** preferir não adicionar dependência quando só uma parte pequena e estável é necessária (copiar o trecho com a atribuição legal, ou escrever), principalmente para funções triviais. Porque: cada dependência amplia a superfície e a carga de atualização; micro-pacotes multiplicam o número de autores confiados.
4. **DEVERIA** isolar a dependência atrás de uma interface própria e fina que exponha só o necessário. Porque: facilita trocar, revisar ou remover quando ela se tornar um problema.
5. **DEVE** fixar a versão exata de toda dependência direta e transitiva (arquivo de travamento versionado) e registrar o hash do conteúdo de cada uma, verificando-o em toda instalação. Porque: sem isso, a mesma entrada pode produzir artefato diferente, e um pacote substituído passa despercebido.
6. **DEVE** instalar a partir do arquivo de travamento de forma estrita: falhar se ele divergir do manifesto, nunca resolver de novo em construção de release. Porque: resolução livre reintroduz a flutuação que o travamento eliminou.
7. **DEVE** consumir dependências por um repositório de pacotes interno controlado (proxy ou espelho), com regras explícitas por origem: nomes internos só resolvem no repositório interno, e o repositório interno nunca recorre ao público para nomes que reivindica. Porque: previne confusão de dependências, em que um nome interno é satisfeito por um pacote público de versão maior.
8. **DEVE** reservar, nos registros públicos, os nomes dos pacotes internos que poderiam colidir, ou usar espaço de nomes controlado pela organização. Porque: remove o espaço para o atacante registrar o nome primeiro.
9. **DEVE** conferir nomes de pacotes novos (grafia exata, publicador, idade, uso) antes de adicioná-los e verificar o diff do arquivo de travamento em todo pedido de mudança. A verificação pode ser automática, sem revisão humana, só quando a mudança cumpre todas as condições de aceitação automática da regra 10 de [ciclo de vida e atualização de dependências](../decisoes-e-documentacao/15-ciclo-de-vida-e-atualizacao-de-dependencias.md): entre elas, o diff traz apenas a versão proposta, sem transitiva nova ou alterada nem troca de origem, a quarentena foi cumprida e os testes que cobrem o uso passaram. Fora disso, ou se a verificação falhar, a revisão é humana. Porque: nomes parecidos e dependências transitivas novas são o vetor mais barato do atacante, e o que muda na trava (nome, versão, origem, hash) uma máquina confere melhor que uma pessoa.
10. **DEVERIA** desabilitar a execução automática de scripts de instalação de dependências, ou executá-la só em ambiente sem credenciais e sem rede de saída além do repositório interno. Porque: o gatilho de instalação é um ponto de execução por onde passa boa parte dos pacotes maliciosos conhecidos.
11. **DEVERIA** impor uma quarentena de idade mínima para versões novas de dependências, diretas e transitivas, com prazo definido na política do repositório e dispensa só para correção de segurança com aviso publicado. Imponha-a na resolução (gerenciador de pacotes ou repositório interno), não só na ferramenta que propõe a atualização. Porque: a espera dá tempo de a versão comprometida ser detectada e retirada; a instalação manual contorna um controle que só existe no robô, e "é correção de segurança" sem aviso é alegação do próprio pacote. Nenhuma das normas consultadas fixa o prazo; as Referências trazem valores padrão de ferramentas, só como comparação.
12. **DEVE** atualizar dependências por um processo contínuo e automatizado (pedidos de mudança gerados por ferramenta), com verificação da trava (regra 9), execução da suíte de testes, revisão do código que mudou entre versões nas dependências de maior risco (regra 14) e correção de segurança sem adiamento. Porque: atualização esquecida é a falha mais cara e comum (vulnerabilidade conhecida e não corrigida); atualização cega é o vetor do comprometimento de mantenedor.
13. **DEVERIA** monitorar continuamente: novas dependências transitivas, dependências sem uso, projetos abandonados e mudança de mantenedor, e reavaliar periodicamente se o pacote ainda se justifica. Porque: o risco muda depois da adoção.
14. **DEVE** tratar código de terceiros de alta criticidade conforme a confiança no fornecedor: com confiança total, como código próprio; com menos confiança ou sem revisão no projeto de origem, manter cópia interna e revisar patches do upstream. Porque: o nível de revisão deve ser proporcional à confiança.
15. **DEVERIA** executar com isolamento (processo separado, sandbox, privilégios mínimos) a dependência que faz trabalho arriscado, como interpretar formatos complexos ou entrada não confiável. Porque: contém o efeito de uma falha ou comprometimento; ver [menor privilégio e isolamento](./11-menor-privilegio-e-isolamento.md).
16. **EVITAR** referências flutuantes: faixas abertas de versão, "mais recente", etiquetas mutáveis de imagem ou de ação de esteira. Porque: o conteúdo atrás do nome pode mudar sem que nada no seu repositório mude.

### Imagens base e artefatos de terceiros

17. **DEVE** referenciar imagens base, ferramentas e componentes binários de terceiros por hash do conteúdo, e não por etiqueta. Porque: etiquetas são mutáveis; o hash identifica um conteúdo.
18. **DEVERIA** usar imagens base mínimas, de fornecedor com política de atualização e de proveniência conhecida, ou construí-las você mesmo a partir de fonte declarada; espelhá-las em registro interno. Porque: cada pacote na imagem é superfície e dependência herdada.
19. **DEVE** reconstruir e reimplantar periodicamente as imagens (cadência definida e sob demanda por vulnerabilidade), sem corrigir contêiner em execução. Porque: componente que não se renova acumula vulnerabilidades conhecidas.
20. **DEVE** obter binários e ferramentas baixados (compiladores, utilitários) de origem autenticada, com verificação de hash ou de assinatura contra valor obtido por canal independente. Porque: baixar e executar sem verificação é confiança sem lastro.
21. **EVITAR** versionar binários gerados no repositório de código. Porque: não são revisáveis e escondem código executável.

### Inventário de componentes

22. **DEVE** gerar o inventário de componentes (SBOM) automaticamente, em cada construção de release, a partir da construção real (o que de fato entrou), em formato padronizado e legível por máquina, e anexá-lo ao artefato. Porque: inventário escrito à mão ou gerado do manifesto diverge do artefato.
23. **DEVE** incluir em cada componente identificador estável e inequívoco do pacote (que permita cruzar com bases de vulnerabilidade), versão, hash e relação de dependência (direta ou transitiva). Porque: sem identificador estável o cruzamento gera falsos positivos e falsos negativos.
24. **DEVE** armazenar os inventários indexados por artefato implantado e mantê-los consultáveis. Porque: a pergunta de incidente é "quais artefatos em produção contêm o componente X na versão Y?".
25. **DEVERIA** assinar o inventário e vinculá-lo ao artefato (atestação), e publicar declarações de explorabilidade quando um componente vulnerável não é alcançável. Porque: o consumidor decide pela evidência, e o inventário adulterado dá falsa segurança.
26. **DEVERIA** exigir inventário e declaração de práticas de segurança de fornecedores de componentes de terceiros críticos. Porque: transparência permite avaliar risco sem confiar apenas em reputação.

### Gestão de vulnerabilidades em dependências

27. **DEVE** cruzar continuamente o inventário (não só na construção) com fontes de vulnerabilidade, porque vulnerabilidades são divulgadas depois da implantação. Porque: o artefato que estava limpo ontem pode estar vulnerável hoje sem nenhuma mudança.
28. **DEVE** priorizar por **explorabilidade e contexto**, não só por pontuação de severidade. Ordem sugerida: (i) vulnerabilidade presente em catálogo de exploração ativa observada; (ii) alta probabilidade de exploração prevista; (iii) componente alcançável e exposto à entrada externa; (iv) severidade técnica; (v) existência de correção e esforço. Porque: a severidade isolada gera volume ingerenciável; uma fração pequena das vulnerabilidades publicadas é de fato explorada.
29. **DEVE** definir prazos de correção por classe de prioridade (por exemplo, em catálogo de exploração ativa e exposto: horas ou dias; demais críticos: dias; restante: ciclo normal) e medir o cumprimento. Porque: sem prazo e medida o alerta vira ruído.
30. **DEVERIA** reduzir o ruído com análise de alcance (a função vulnerável é chamada?), com declarações de explorabilidade justificadas e com expirar exceções (aceitação de risco com dono, motivo e data de revisão). Porque: alertas irrelevantes ensinam a equipe a ignorar os relevantes.
31. **DEVE** preferir corrigir pela atualização; quando não houver correção, mitigar (desabilitar o recurso afetado, regra de borda, isolamento), substituir o componente ou remover a dependência. Porque: aceitar sem mitigação deixa a janela aberta.
32. **EVITAR** bloquear toda construção por qualquer alerta. Bloquear por regra clara de alta prioridade (exploração ativa, sem exceção válida, com alcance desconhecido contado como alcançável) e monitorar o resto. Porque: bloqueio indiscriminado leva a desativar o controle.

Fluxo de resposta a incidente de componente comprometido: [gestão de vulnerabilidades e resposta a incidentes](./17-gestao-de-vulnerabilidades-e-resposta-a-incidentes.md).

### Proveniência, assinatura e verificação

33. **DEVE** gerar proveniência para todo artefato de release, pela própria plataforma de construção (e não pelo passo definido pelo projeto), contendo: hash das saídas, repositório e commit de origem, identidade da plataforma, parâmetros externos de entrada e dependências resolvidas com hash. Porque: o produtor da construção não pode ser a fonte confiável da própria proveniência.
34. **DEVE** assinar a proveniência (e preferencialmente o artefato) com identidade que o passo de construção definido pelo projeto não consegue ler ou usar, e garantir que a obtenção de uma assinatura seja tratada como uma implantação. Porque: chave acessível ao script de construção anula a assinatura.
35. **DEVE** manter uma lista explícita de assinantes e plataformas aceitos, cada um com um nível máximo de garantia. Porque: assinatura só tem valor com lista de signatários aceitos e chaves protegidas.
36. **DEVE** verificar, antes de consumir ou implantar: (i) a assinatura é de assinante e plataforma esperados; (ii) o hash do artefato confere com o registrado; (iii) a origem, o ramo ou etiqueta, o tipo de construção e os parâmetros externos conferem com as expectativas; (iv) parâmetros externos desconhecidos são rejeitados. Porque: assinatura válida de proveniência com parâmetros inesperados prova só que algo foi construído, não que foi o certo.
37. **DEVERIA** definir as expectativas a partir de fonte autenticada: o nome do pacote vinculado ao repositório de origem canônico, ou declaradas pelo produtor por canal protegido; confiança no primeiro uso apenas como último recurso, com alerta em mudança. Porque: expectativa deve pertencer ao nome do pacote, e a proveniência ao artefato específico.
38. **DEVERIA** verificar também dependências críticas, recursivamente e em melhor esforço, registrando o resultado de verificações já feitas em atestados de resumo. Porque: dependências sem proveniência são o elo mais fraco; recursão total ainda não é viável na maioria dos ecossistemas.
39. **DEVERIA** incluir versão e data na proveniência e rejeitar proveniência antiga demais. Porque: impede ataque de retrocesso a artefato antigo vulnerável.
40. **DEVE** verificar em pelo menos um ponto: na publicação (no registro), no consumo (na instalação) ou em monitor contínuo que age sobre falhas. Porque: verificação sem alguém que reaja não protege.

### Construção: hermética, reprodutível, isolada

41. **DEVE** executar construções de release em plataforma dedicada e gerenciada, não em estação de pessoa, e a partir de código obtido do repositório canônico pelo orquestrador da plataforma, nunca de cópia local. Porque: estação comprometida não pode comprometer artefato nem proveniência.
42. **DEVE** declarar toda entrada da construção (código, compilador, ferramentas, bibliotecas, imagem de execução) fora do processo, por versão fixa e hash, e proibir acesso à rede durante a fase de compilação, exceto à obtenção declarada e verificada de entradas. Porque: é isso que torna a construção hermética e o artefato explicável.
43. **DEVE** separar privilégios dentro da construção: um orquestrador confiável prepara o estado, obtém as entradas e gera a proveniência assinada; os comandos definidos pelo projeto rodam sem acesso à chave de assinatura nem a credenciais de produção. Porque: comando de construção definido por usuário equivale a execução remota de código por projeto.
44. **DEVE** isolar execuções de construção entre si (sem estado, caches ou credenciais compartilhados entre execuções ou projetos de confiança diferente), usando ambientes efêmeros descartados a cada execução. Porque: um build comprometido não deve contaminar o seguinte.
45. **DEVERIA** buscar construções reprodutíveis, removendo as fontes de não determinismo (data/hora, fuso, locale, aleatoriedade, caminho de construção, ordem de arquivos e de entradas, metadados de compactação) e fixando a cadeia de ferramentas e o sistema operacional de construção. Porque: permite a terceiros e a reconstrutores independentes verificar o artefato, expõe falta de hermeticidade e melhora cache.
46. **DEVERIA** reconstruir de forma independente, em ambiente separado, os artefatos de maior criticidade e comparar os hashes. Porque: é a única defesa forte contra ferramenta ou plataforma comprometida, incluindo o compilador com porta dos fundos.
47. **DEVE** preservar por período definido as fontes, entradas e logs de cada release, em armazenamento à prova de adulteração. Porque: investigações forenses precisam deles.
48. **EVITAR** que flags, variáveis ou parâmetros fornecidos pelo usuário da construção alterem arbitrariamente o comportamento do binário sem estarem registrados e verificados na proveniência. Porque: um único parâmetro de compilação pode mudar tudo.

### Fonte e revisão

49. **DEVE** exigir revisão por pelo menos uma pessoa que não seja a autora para toda mudança em código, em configuração e na definição da esteira, aceitando mudanças no ramo de release só pelo sistema de revisão (sem envio direto). Única exceção: atualização de dependência gerada por automação que cumpra a regra 9; aí a política de aceitação automática, ela própria revisada por outra pessoa, faz o papel do segundo par de olhos. Porque: sem revisão obrigatória, o atacante também escolhe não ter revisão.
50. **DEVE** garantir que o revisor entenda a mudança; mudanças grandes ou opacas (binários, código gerado, arquivos de travamento) exigem verificação específica, que no arquivo de travamento pode ser automática (regra 9). Porque: revisão que degenera em aprovação automática dá falsa sensação de controle.
51. **DEVE** proteger o ramo principal e os de release: bloquear reescrita de histórico e exclusão, exigir verificações de estado, impedir que o autor aprove a própria mudança e que administradores contornem sem registro. Porque: o repositório é o primeiro elo e a fonte da proveniência.
52. **DEVERIA** exigir commits assinados por identidade verificada e autenticação resistente a phishing, com segundo fator forte, para contas com poder de escrita e para mantenedores de pacotes publicados. Porque: conta de mantenedor tomada é o vetor de comprometimento mais produtivo.
53. **DEVERIA** limitar quem pode publicar pacotes e exigir mais de uma pessoa ou publicação automatizada pela esteira, com credenciais de curta duração. Porque: uma credencial de publicação de longa duração é um ponto único de falha.
54. **DEVE** tratar configuração e infraestrutura como código sujeito à mesma revisão e ao mesmo caminho de implantação, com mecanismo de emergência registrado. Porque: configuração prejudicial vale tanto quanto código prejudicial.
55. **DEVERIA** monitorar a saúde de segurança dos repositórios (proteção de ramo, revisão, fixação de dependências, permissões de token, assinatura de release) com verificação automatizada recorrente e tratar regressões como defeitos. Porque: controle que ninguém mede se degrada.

### Endurecimento da esteira

56. **DEVE** conceder a cada etapa e a cada tarefa da esteira somente as permissões de que precisa; o padrão é somente leitura, e quem precisa de escrita ou de publicação a eleva explicitamente. Porque: esteira com permissão ampla transforma qualquer comprometimento em controle total.
57. **DEVE** substituir credenciais estáticas de longa duração por identidade federada de curta duração, emitida por execução e limitada por repositório, ramo e ambiente. Porque: reduz o valor do que um atacante consegue roubar da esteira; armazenamento e rotação em [gestão de segredos](./10-gestao-de-segredos.md).
58. **DEVE** tratar como não confiável toda entrada controlável por terceiros (título e descrição de pedido de mudança, nome de ramo, mensagem de commit, conteúdo de contribuição de fora) e nunca interpolá-la em comando de shell ou em script. Passar por variável de ambiente intermediária ou como argumento. Porque: injeção em passo de esteira é execução de comando com os privilégios da esteira.
59. **DEVE** executar código de contribuições externas (forks, pedidos de mudança de não membros) em contexto sem segredos e sem permissão de escrita; nunca executar código não revisado com credenciais. Porque: é a forma clássica de execução envenenada.
60. **DEVE** fixar por hash do conteúdo todo componente reutilizável de esteira (ações, módulos, plugins, imagens de execução) e auditar o que fazem com segredos e com o conteúdo do repositório; verificar que o hash pertence ao repositório oficial e não a uma cópia. Porque: etiquetas movem-se; componente comprometido herda todos os segredos da esteira.
61. **DEVE** proteger a definição da esteira: mudança nela exige revisão, e a esteira que roda é a do ramo protegido, não a da proposta de mudança de quem a executa, quando a esteira tem acesso a segredos. Porque: quem altera a definição altera o que roda com os privilégios dela.
62. **DEVE** usar executores efêmeros, de uso único, sem estado persistente e sem credenciais permanentes; evitar executores de longa duração compartilhados, principalmente para código de repositórios públicos ou aceito de terceiros. Porque: um executor persistente carrega o comprometimento de uma execução para a seguinte.
63. **DEVE** limitar a saída de rede do ambiente de construção às origens necessárias (ver [controle de tráfego de saída](./06-ssrf-e-controle-de-saida.md)). Porque: impede exfiltração de segredos e baixar cargas adicionais.
64. **DEVE** manter na esteira registro de auditoria completo e à prova de adulteração (quem iniciou, qual código, quais permissões, quais artefatos, quais segredos acessados) e alertar sobre uso de mecanismos de emergência; ver [trilha de auditoria e detecção](./16-trilha-de-auditoria-e-deteccao.md). Porque: sem visibilidade, o comprometimento é detectado tarde ou nunca.
65. **DEVERIA** governar serviços de terceiros integrados à esteira (lista permitida, revisão de escopos concedidos, remoção periódica de integrações sem uso). Porque: cada integração é uma identidade com acesso.
66. **DEVE** impedir que humanos, incluindo administradores, alterem o comportamento da etapa de construção fora do fluxo revisado (editar a esteira diretamente, acesso remoto ao executor); cada caminho de acesso precisa de mitigação. Porque: humanos podem iniciar uma construção, mas não influenciar significativamente o que ela faz.

### Implantação: rejeitar o que não veio da cadeia

67. **DEVE** fazer o ambiente de implantação aplicar política explícita sobre a proveniência do artefato, em um ponto de passagem obrigatório (controlador de admissão ou proxy à frente, com acesso direto bloqueado). Porque: decisão tomada em ponto contornável não é decisão.
68. **DEVE** ter a política verificando três coisas: a proveniência é autêntica (assinatura de chave específica); aplica-se a este artefato (hash confere); atende às regras (origem aprovada, revisão por pares, esteira oficial, testes aprovados, artefato permitido para aquele ambiente, versão recente o bastante, varredura de vulnerabilidades recente). Porque: cada checagem fecha um vetor diferente.
69. **DEVERIA** transportar a proveniência junto com o artefato (como anotação ou anexo no repositório de artefatos) em vez de consultá-la de forma assíncrona em outra base. Porque: base externa falha em silêncio e adiciona latência.
70. **DEVERIA** ter uma política por destino de implantação, com regras simples e não ambíguas e mensagens de recusa acionáveis ("faltou X; reconstrua da origem Y ou ajuste a política"). Porque: política genérica ("não atende") leva as pessoas a contorná-la.
71. **DEVE** prever mecanismo de emergência (que contorne a política em incidente) com alarme imediato, justificativa obrigatória e auditoria rápida, e manter o uso raro. Porque: adversários exploram o mecanismo, e uso frequente impede separar o legítimo do malicioso.
72. **DEVE** registrar de modo confiável todas as decisões e o estado necessário para reavaliá-las, e testar novas políticas em modo observação antes de aplicar. Porque: políticas mudam, o serviço de decisão pode ter falhado aberto, e a investigação precisa dos dados.
73. **DEVERIA** adotar em etapas, um aspecto da cadeia por vez, começando por observar e relatar antes de bloquear. Porque: erros nesses controles derrubam produtividade e disponibilidade; adoção abrupta gera resistência e exceções.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Vai adicionar uma dependência | Avaliar (manutenção, mantenedores, histórico, transitivas, licença), fixar versão e hash, abstrair atrás de interface | Se a necessidade é pequena e estável, copiar o trecho ou escrever |
| Dependência tem nome interno possível de colidir com o público | Roteamento por origem no repositório interno e reserva do nome | Não consumir direto do registro público |
| Dependência com versão nova fora de correção de segurança | Esperar a quarentena e verificar a trava; aceitar sem humano só com todas as condições da regra 9 | Antecipar só se for correção de segurança com aviso publicado |
| Alerta de vulnerabilidade em componente | Priorizar por exploração ativa, probabilidade, alcance e exposição | Se baixo e não alcançável, registrar com declaração de explorabilidade e revisar na cadência normal |
| Vulnerabilidade sem correção disponível | Mitigar (desabilitar recurso, isolamento, regra de borda) com prazo de revisão | Substituir ou remover o componente |
| Vulnerabilidade presente em catálogo de exploração ativa e componente exposto | Corrigir ou mitigar em horas ou dias, com exceção só com justificativa | — |
| Artefato de release | Proveniência assinada por plataforma gerenciada, com política de verificação no destino | Se não for possível, ao menos nível de garantia 1 com plano para 2 |
| Plataforma de construção hospedada disponível | Nível 2 como base, nível 3 quando o modelo de ameaça inclui insiders ou múltiplos inquilinos | Construir em executor isolado e efêmero próprio, com separação de privilégios |
| Necessário confiar no processo de construção | Serviço de construção confiável com chave inacessível aos passos do projeto | Reconstrução independente para artefatos críticos |
| Artefato crítico que precisa de verificação independente | Construção reprodutível e reconstrução por parte separada | Serviço confiável com proveniência e auditoria reforçadas |
| Construção precisa de conteúdo externo | Baixar na fase declarada, por hash fixo, de espelho interno | Vendorizar a dependência no repositório com revisão |
| Contribuição de fora aciona a esteira | Executar sem segredos e sem escrita, com aprovação manual para elevar | Não executar a esteira completa |
| Componente reutilizável de esteira de terceiro | Fixar por hash, auditar o código, restringir permissões da tarefa | Copiar para o repositório interno ou escrever |
| Imagem base de terceiros | Fixar por hash, espelhar, reconstruir em cadência | Construir a partir de fonte declarada |
| Vai exigir assinatura de artefato | Lista explícita de assinantes por produto, chaves em armazenamento protegido acessível só à plataforma | Não aceitar artefato sem assinatura verificável |
| Fornecedor não entrega inventário nem proveniência | Mitigar com isolamento, monitoramento e cláusula contratual | Substituir quando o componente for crítico |
| Emergência exige contornar a política | Mecanismo de emergência com alarme e revisão posterior | Nunca desativar a política |

> Nota (posição minoritária): parte da comunidade argumenta que a construção reprodutível deve ser exigência geral, porque só ela permite que qualquer pessoa verifique o resultado sem confiar em quem construiu. A posição dominante em organizações de produto é tratá-la como objetivo desejável e exigir, como base, construção hermética com proveniência assinada por plataforma endurecida; a reprodutibilidade completa é reservada a artefatos de maior criticidade, por custo e por limites do ecossistema de ferramentas.

> Nota (posição minoritária): alguns defendem fixar versões sem automatizar atualizações, para evitar mudanças inesperadas. A posição dominante é fixar e atualizar de modo contínuo e revisado: fixar sem atualizar apenas congela vulnerabilidades conhecidas.

> Nota (limite do modelo): a especificação de referência cobre construção e fonte. A trilha de fonte só mitiga ameaças de fonte quando o consumidor verifica a origem contra expectativas, e não cobre a exploração da própria plataforma de código. Nomes parecidos e ameaças de dependência ficam fora do modelo: pedem os controles das regras 1 a 16 e a verificação da regra 38, e subir de nível não os resolve.

## Checklist

**Ao planejar**

- [ ] Modelei os vetores de ataque da cadeia (fonte, dependência, construção, publicação, consumo, implantação) e mapeei cada um a uma mitigação existente, anotando limitações ([modelagem de ameaças](./02-modelagem-de-ameacas.md)).
- [ ] Defini o nível de garantia de construção alvo por classe de artefato e o caminho para alcançá-lo.
- [ ] Defini critérios de adoção de dependência e quem aprova.
- [ ] Defini repositório interno de pacotes, regras por origem e reserva de nomes internos.
- [ ] Defini política de fixação, hash, atualização automatizada e quarentena de versões novas.
- [ ] Defini onde o inventário é gerado, armazenado e consultado, e quem consulta em incidente.
- [ ] Defini critérios e prazos de priorização de vulnerabilidades por classe, com regra de exceção expirável.
- [ ] Defini quais identidades assinam, onde ficam as chaves e como a plataforma impede que passos do projeto as usem.
- [ ] Defini a política de implantação por destino e o ponto de passagem obrigatório onde é aplicada.
- [ ] Defini mecanismo de emergência com alarme e auditoria.
- [ ] Defini permissões mínimas, identidade de curta duração e isolamento de execuções para cada etapa da esteira.
- [ ] Planejei a adoção em etapas, começando em modo observação.

**Ao revisar**

- [ ] Toda dependência (direta e transitiva) está fixada, com hash verificado, e a instalação falha se o arquivo de travamento divergir do manifesto.
- [ ] Nenhuma referência flutuante (faixa aberta, "mais recente", etiqueta mutável) em dependência, imagem, ferramenta ou componente de esteira.
- [ ] Diff do arquivo de travamento foi verificado, por automação que cumpre a regra 9 ou por pessoa; transitivas e nomes novos passaram por pessoa.
- [ ] Nomes internos não resolvem no registro público.
- [ ] Scripts de instalação de dependências não rodam com credenciais.
- [ ] O inventário é gerado da construção real, por artefato, com identificador estável, e está consultável.
- [ ] Alertas são priorizados por exploração e alcance, têm dono e prazo, e exceções expiram.
- [ ] Proveniência é gerada pela plataforma, assinada, e verificada (assinante, hash, origem, parâmetros) antes de consumir ou implantar.
- [ ] Chave de assinatura é inacessível aos passos definidos pelo projeto.
- [ ] Construção parte do repositório canônico, em ambiente efêmero e isolado, com entradas declaradas e sem rede fora das obtenções verificadas.
- [ ] Ramos protegidos, revisão obrigatória independente do autor, commits e contas com autenticação forte.
- [ ] Esteira com permissões mínimas por tarefa, sem segredos para código externo, entradas não confiáveis nunca interpoladas em comandos, componentes reutilizáveis fixados por hash.
- [ ] Ambiente de implantação rejeita artefato sem proveniência válida e não há caminho que o contorne.
- [ ] Uso do mecanismo de emergência gera alarme e é revisado.
- [ ] Logs da esteira e das decisões de implantação são completos e à prova de adulteração.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Manifesto com faixas abertas e sem arquivo de travamento versionado | Fixar versão e hash; instalação estrita pelo arquivo |
| Construção de release resolve dependências "do zero" | Instalar apenas pelo arquivo de travamento, de espelho interno |
| Nome de pacote interno não está reservado nem roteado por origem | Reservar o nome e rotear por origem no repositório interno |
| Dependência adicionada sem exame (copiada de tutorial) | Critérios de adoção, revisão no pedido de mudança, preferir copiar trecho pequeno |
| Atualização automática que mescla sem teste nem verificação da trava | Atualização por pedido de mudança com testes, trava verificada (regra 9) e quarentena; revisão humana quando faltar uma condição |
| Dependências nunca atualizadas "para não quebrar" | Atualização contínua e pequena; correção de segurança com prazo |
| Instalação com scripts rodando com segredos disponíveis | Instalar sem credenciais, ou desabilitar scripts de instalação |
| Imagem base referenciada por etiqueta mutável | Fixar por hash, espelhar e reconstruir em cadência |
| Binário baixado e executado sem verificação | Verificar hash ou assinatura contra valor de canal independente |
| Inventário feito à mão ou só do manifesto | Gerar da construção real, por artefato |
| Inventário gerado e guardado sem ninguém consultar | Indexar por artefato implantado e ensaiar a consulta de incidente |
| Alertas ordenados só por severidade, milhares abertos | Priorizar por exploração ativa, alcance e exposição; prazos por classe; exceções expiráveis |
| Bloqueio de toda construção por qualquer alerta | Bloquear só por regra clara de alta prioridade |
| Proveniência gerada pelo próprio script do projeto | Gerar pela plataforma, assinada |
| Chave de assinatura disponível como variável da esteira | Chave inacessível aos passos do projeto; identidade da plataforma |
| Assinatura aceita sem verificar quem assinou nem os parâmetros | Lista de assinantes e expectativas verificadas |
| Estação de pessoa publica release | Publicar só pela plataforma dedicada |
| Executor persistente compartilhado entre projetos | Executor efêmero de uso único, por execução |
| Esteira interpola título ou nome de ramo em comando de shell | Passar por variável de ambiente ou argumento, sem interpolação |
| Código de contribuição externa roda com segredos | Contexto sem segredos e sem escrita; aprovação para elevar |
| Componente de esteira referenciado por etiqueta | Fixar por hash do repositório oficial e auditar |
| Credencial de nuvem estática guardada na esteira | Identidade federada de curta duração, com escopo por ramo e ambiente |
| Revisão que se aprova sozinha ou em segundos | Revisão independente obrigatória, política que a exige no repositório |
| Administradores editam a esteira ou acessam o executor sem revisão | Bloquear caminhos fora do fluxo revisado; alarme para exceção |
| Produção aceita qualquer artefato com credencial válida | Controlador de admissão com política de proveniência; remover caminho direto |
| Mecanismo de emergência usado toda semana | Corrigir a causa; manter raro e alarmado |
| Política de implantação nova entra bloqueando de imediato | Modo observação, depois bloqueio gradual |
| Logs só no executor, apagáveis | Logs confiáveis, à prova de adulteração, fora da esteira |

## Exemplo agnóstico

Política de implantação baseada em proveniência (pseudocódigo). O controlador de admissão é o único caminho para o ambiente.

```
POLITICA producao:
  assinantes_aceitos      = { "plataforma-construcao-oficial" }
  repositorio_canonico    = "git.exemplo.interno/pagamentos/servico"
  nivel_minimo_construcao = 3
  idade_maxima_proveniencia = 90 dias
  varredura_maxima        = 7 dias

# Chamado a cada criacao de instancia: versao nova, reinicio, escalonamento, troca de no.
funcao admitir(artefato, p):                         # p = proveniencia anexa
  h = hash(artefato); resultado = "admitido"
  tentar:
    anterior = decisoes.vigente(h, "producao")       # admitido, revogado, ou emergencia ainda nao vencida
    se anterior e revogacao:
      motivo = "versao revogada"
    senao se anterior existe:
      motivo = nenhum                                # versao ja admitida: idade nao se reaplica
      resultado = reinicio_de(anterior)              # nao renova nem promove: emergencia continua com o prazo dela
    senao:
      motivo = recusa_de_versao_nova(artefato, h, p)
  em erro:                                           # base ilegivel, varredor fora, campo ausente
    motivo = "avaliacao falhou"; alertar(operacao, h)
  concluir(h, p, motivo, resultado)
  se permitido: vigiar_em_operacao(artefato)         # falha aqui so alerta, nao recusa

funcao recusa_de_versao_nova(artefato, h, p):        # devolve o motivo da recusa, ou nenhum
  # 1. autenticidade; 2. aplica-se a este artefato
  se nao autentica_e_deste_artefato(h, p):
    retornar "proveniencia sem assinante aceito ou hash fora das saidas registradas"
  # 3. regras
  se nivel_de(p.plataforma.id) < nivel_minimo_construcao:
    retornar "plataforma abaixo do nivel exigido"
  se p.origem.repositorio != repositorio_canonico:
    retornar "origem nao canonica: " + p.origem.repositorio
  se p.origem.ramo nao em ramos_de_release:
    retornar "construido de ramo nao permitido"
  se existe campo em p.parametros_externos fora de parametros_esperados:
    retornar "parametro externo inesperado: " + campo
  se nao (p.revisao_por_pares ou p.aceitacao_automatica_conforme_regra_9):
    retornar "commit sem revisao independente"
  se agora - p.data_construcao > idade_maxima_proveniencia:
    retornar "proveniencia antiga demais; reconstrua"
  v = varredor.ultima_varredura(h)                   # a varredura e do artefato, nao da proveniencia
  se agora - v.quando > varredura_maxima:
    retornar "varredura de vulnerabilidades desatualizada"
  se existe vuln em v com exploracao_ativa e alcance != "nao_alcancavel" e sem excecao_valida:
    retornar "componente vulneravel em exploracao ativa: " + vuln.id
  retornar nenhum

funcao autentica_e_deste_artefato(h, p):
  retornar assinatura_valida(p, assinantes_aceitos) e h em { s.hash para cada s em p.saidas }

funcao concluir(h, p, motivo, resultado):            # registra tambem as recusas, antes de responder
  gravou = registrar_decisao(h, p, motivo ou resultado)      # log a prova de adulteracao
  se motivo existe: negar(motivo)
  se nao gravou: negar("decisao nao registrada")
  permitir(h)                                        # o ambiente implanta por hash, nao por etiqueta

# Reinicio nao e recusado por varredura vencida ou vulnerabilidade nova: isso vira alerta com dono
# e prazo (regra 29). Para barrar uma versao ja admitida, registre a revogacao dela.
funcao vigiar_em_operacao(artefato):
  enfileirar(verificar_varredura_e_exploracao, artefato)     # assincrono; falha da verificacao tambem alerta

# Caminho de emergencia: dispensa as regras do passo 3, nunca a assinatura e o hash.
funcao admitir_emergencia(artefato, p, justificativa, solicitante, aprovador):
  h = hash(artefato)
  tentar:
    motivo = nenhum
    se nao autentica_e_deste_artefato(h, p):              motivo = "artefato sem procedencia"
    se nao (autenticado(solicitante) e autenticado(aprovador) e pode_aprovar_emergencia(aprovador)
            e aprovador != solicitante):                  motivo = "falta aprovador distinto e autorizado"
    se vazia(justificativa):                              motivo = "falta justificativa"
  em erro: motivo = "avaliacao falhou"
  alarmar("uso de emergencia", h, justificativa, solicitante, aprovador, motivo)
  concluir(h, p, motivo, emergencia(expira = agora + prazo_curto, justificativa, solicitante, aprovador))
```

Priorização de vulnerabilidades (pseudocódigo):

```
funcao prioridade(vuln, componente, artefato):
  se vuln.em_catalogo_exploracao_ativa:         classe = "A"  # prazo: horas/dias
  senao se vuln.prob_exploracao >= limiar_alto: classe = "B"
  senao se vuln.severidade >= critica:          classe = "C"
  senao:                                        classe = "D"

  alcance = analisar_alcance(vuln.funcao, artefato)   # alcancavel | nao_alcancavel | desconhecido (inclui erro)
  se alcance = "nao_alcancavel" e classe em {"C","D"}:
    registrar_declaracao_de_explorabilidade(vuln, justificativa)
    classe = "D"           # A e B nao descem por analise de alcance: so por excecao registrada, com dono e expiracao
  senao se exposto_a_entrada_externa(componente):
    classe = uma_acima(classe)                        # teto em A
  retorna classe, prazo_por_classe[classe], dono(componente)
```

## Referências

**Livros**

- Heather Adkins, Betsy Beyer, Paul Blankinship, Piotr Lewandowski, Ana Oprea, Adam Stubblefield, *Building Secure and Reliable Systems* (Google/O'Reilly), cap. 14 "Deploying Code" e cap. 13 "Testing Code" — https://google.github.io/building-secure-and-reliable-systems/raw/ch14.html e https://google.github.io/building-secure-and-reliable-systems/raw/ch13.html (livro publicado abertamente online pela editora/autores) — embasa: integridade da cadeia, revisão obrigatória, proveniência, políticas de implantação, construções herméticas, reprodutíveis e verificáveis, separação de privilégios na construção, gestão de código de terceiros, mecanismo de emergência. O cap. 13 foi aberto, mas não trata de cadeia de suprimentos.
- Página oficial do livro: https://sre.google/books/building-secure-reliable-systems/ — embasa: existência e escopo do livro.

**Artigos/papers**

- Marc Ohm, Henrik Plate, Arnold Sykosch, Michael Meier, *Backstabber's Knife Collection: A Review of Open Source Software Supply Chain Attacks* (2020) — https://arxiv.org/abs/2005.09535 — embasa: taxonomia de injeção e execução, conjunto de 174 pacotes maliciosos reais em três registros públicos (aberto apenas o resumo).
- Santiago Torres-Arias et al., *in-toto: Providing farm-to-table guarantees for bits and bytes* (USENIX Security 2019) — https://www.usenix.org/conference/usenixsecurity19/presentation/torres-arias — embasa: verificação ponta a ponta da cadeia, do início do projeto à implantação (aberta apenas a página de apresentação, sem o texto do artigo).
- NIST, *SP 800-218: Secure Software Development Framework (SSDF)* — https://csrc.nist.gov/pubs/sp/800/218/final — embasa: conjunto central de práticas de desenvolvimento seguro e vocabulário comum para aquisição (aberto apenas o resumo da publicação).

**Blogs**

- Russ Cox, *Our Software Dependency Problem* — https://research.swtch.com/deps — embasa: risco de dependências como confiança sem lastro, exemplos de dependências transitivas, critérios de avaliação, abstração, isolamento, cópia no lugar de dependência, atualização com critério.

**Sites/guias de referência**

- SLSA, especificação v1.2 — https://slsa.dev/spec/v1.2/ — embasa: versão aprovada, com as trilhas de construção e de fonte.
- SLSA v1.2, trilha de construção — https://slsa.dev/spec/v1.2/build-track-basics — embasa: níveis L0 a L3, requisitos do produtor e da plataforma.
- SLSA v1.2, requisitos da trilha de fonte — https://slsa.dev/spec/v1.2/source-requirements — embasa: níveis L1 a L4 da fonte; seção "Trusted Robot Contributions", em que a organização dispensa da revisão por pessoas as contribuições de robô confiável (regras 9 e 49).
- SLSA v1.2, ameaças — https://slsa.dev/spec/v1.2/threats — embasa: ameaças da fonte ao uso; nomes parecidos e ameaças de dependência declarados fora do modelo.
- SLSA v1.2, formato de proveniência — https://slsa.dev/spec/v1.2/build-provenance — embasa: campos de proveniência, parâmetros externos × dependências resolvidas, identidade da plataforma como determinante do nível.
- pnpm, *minimumReleaseAge* — https://pnpm.io/settings/dependency-resolution — embasa: quarentena imposta pelo gerenciador, inclusive para transitivas; padrão da ferramenta de 1440 minutos; a documentação afirma que a maioria das versões maliciosas sai do registro em até uma hora (regra 11).
- Renovate, *Minimum Release Age* — https://docs.renovatebot.com/key-concepts/minimum-release-age/ — embasa: quarentena na ferramenta de atualização, com 7 e 14 dias como valores de exemplo, não como recomendação; atualizações de segurança dispensam a espera; orientação de configurar também o gerenciador (regra 11).
- SLSA v1.2, verificação de artefatos — https://slsa.dev/spec/v1.2/verifying-artifacts — embasa: passos de verificação, expectativas por nome de pacote, pontos de verificação, atestados de resumo.
- Reproducible Builds, definição — https://reproducible-builds.org/docs/definition/ — embasa: definição de construção reprodutível e comparação por hash.
- Reproducible Builds, documentação — https://reproducible-builds.org/docs/ — embasa: lista de fontes de não determinismo (datas, fuso, locale, aleatoriedade, caminho, ordem, metadados de compactação).
- OWASP, Top 10 CI/CD Security Risks — https://owasp.org/www-project-top-10-ci-cd-security-risks/ — embasa: riscos CICD-SEC-1 a 10 (apenas títulos abertos).
- OpenSSF Scorecard, lista de verificações — https://github.com/ossf/scorecard/blob/main/docs/checks.md — embasa: verificações automatizadas de saúde de repositório (proteção de ramo, revisão, fixação, permissões de token, fluxos perigosos, assinatura de release, inventário).
- CISA, Known Exploited Vulnerabilities Catalog — https://www.cisa.gov/known-exploited-vulnerabilities-catalog — embasa: catálogo de vulnerabilidades exploradas ativamente como insumo de priorização, sem substituir o processo.
- FIRST, Exploit Prediction Scoring System — https://www.first.org/epss/ — embasa: probabilidade estimada de exploração nos 30 dias seguintes, como insumo de priorização.
- CISA, SBOM — https://www.cisa.gov/sbom — embasa: definição de inventário como lista aninhada de componentes, transparência, VEX como atestado de explorabilidade.
- Documentação de endurecimento de esteira (GitHub Actions) — https://docs.github.com/en/actions/security-for-github-actions/security-guides/security-hardening-for-github-actions — embasa: injeção de script por entradas não confiáveis, fixação de componentes por hash, permissões mínimas de token, executores efêmeros, identidade federada de curta duração.
