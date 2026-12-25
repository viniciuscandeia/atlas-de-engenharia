---
assunto: sociotecnico
topico: engenharia-de-software-assistida-por-ia
resumo: "Como usar assistentes e agentes de IA no processo de desenvolvimento com ganho real: onde delegar, como verificar, revisar, instruir, proteger e medir, sem perder entendimento do sistema."
quando_ler: "ao definir política de uso de assistentes de código, ao delegar tarefas a agentes, ao preparar um repositório para agentes ou ao revisar código gerado por IA"
relacionados: [sociotecnico/13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor, sociotecnico/04-carga-cognitiva-de-times, sociotecnico/16-onboarding-de-desenvolvedores, sociotecnico/17-distribuicao-de-conhecimento-em-times, sociotecnico/06-ownership-de-codigo-e-servicos, sociotecnico/18-etica-e-responsabilidade-profissional, sociotecnico/14-ciclos-de-feedback-rapido, testes-e-qualidade, seguranca-por-design, ia-como-componente, decisoes-e-documentacao, entrega-continua]
---
# Engenharia de software assistida por IA

## Conceitos

**Escopo.** Assistentes e agentes de IA usados *no processo* de construir software (gerar, revisar, testar, migrar, documentar). IA como componente do produto está em [../ia-como-componente/](../ia-como-componente/). Revisão de código em geral está em [../testes-e-qualidade/](../testes-e-qualidade/). Experiência do desenvolvedor em geral está em [13](./13-fundamentos-e-medicao-da-experiencia-do-desenvolvedor.md). Licenças de código aberto estão em [../decisoes-e-documentacao/](../decisoes-e-documentacao/).

**Modos de uso**, em ordem crescente de autonomia e de risco:

| Modo | O que a IA faz | Quem controla |
|---|---|---|
| Completar | Sugere trechos enquanto a pessoa digita | A pessoa aceita ou rejeita cada trecho |
| Conversar | Responde perguntas, propõe código em diálogo | A pessoa copia e adapta |
| Editar | Altera vários arquivos a pedido, em sessão supervisionada | A pessoa revisa o diff antes de aceitar |
| Agente | Planeja, executa comandos, roda testes e abre mudança de forma autônoma | O sistema de verificação e a revisão final |

**Modelo mental central.** O modelo gera texto plausível, não código verificado. É um par de programação confiante que comete erros sutis e grandes e pode inventar bibliotecas ou métodos. O custo de *produzir* código cai; o custo de *verificar, entender e manter* não cai na mesma proporção. O gargalo se desloca da escrita para a verificação e a revisão. Consequência: quanto mais barato gerar, mais importante é a infraestrutura que rejeita código errado automaticamente.

**IA como amplificador.** A evidência organizacional mais consolidada é que a IA magnifica o que já existe: equipes com testes sólidos, lotes pequenos, feedback rápido e arquitetura desacoplada ganham; equipes sem isso geram instabilidade mais depressa. A ferramenta não substitui a capacidade de engenharia, ela cobra juros sobre sua ausência.

**Responsabilidade.** Quem submete a mudança responde por ela, independentemente de quem ou o que a escreveu. Um modelo não é autor responsável nem revisor independente.

**Percepção versus medição.** Há ganhos medidos em tarefas bem delimitadas e isoladas (ordem de dezenas de pontos percentuais de redução de tempo em tarefa de laboratório). Em tarefas reais, em bases grandes e maduras, com desenvolvedores experientes e padrões altos de qualidade, houve estudo controlado com aumento de tempo (cerca de 19% mais lento) apesar de os participantes acreditarem ter ficado mais rápidos (cerca de 20%). A continuação desse estudo, publicada em fevereiro de 2026 com dados a partir de agosto de 2025, estimou 18% menos tempo entre participantes que voltaram (intervalo de 38% menos a 9% mais) e 4% menos entre os novos (15% menos a 9% mais). Os próprios autores tratam o resultado como evidência muito fraca do tamanho do ganho: parte das pessoas não aceitou trabalhar sem IA ou deixou de submeter tarefas, o que provavelmente subestima o efeito. Ou seja, a estimativa mudou de lado em um ano, mas os dois intervalos novos incluem efeito nulo: nem a direção está estabelecida. A distância entre percepção e medida é, por si só, um risco de decisão: não decida política só por impressão do time.

**Verificação como pré-condição.** Delegar a um agente é seguro na proporção da qualidade do oráculo automático que decide se o resultado está certo: testes, tipos, análise estática, contratos, ambiente reprodutível. Sem oráculo, delegar é transferir o trabalho de verificação para o revisor humano, que é o recurso mais escasso.

## Regras

### Responsabilidade e revisão

1. **DEVE** tratar o submissor como responsável integral pela mudança, inclusive trechos gerados. Porque: responsabilidade não é delegável a uma ferramenta, e sem dono o defeito não tem quem o conserte.
2. **DEVE** exigir que o submissor leia, entenda e consiga explicar cada linha antes de pedir revisão. Porque: revisor que descobre o que o código faz sozinho absorve o custo que o autor evitou.
3. **DEVE** submeter a mudança gerada à mesma revisão humana, aprovações de dono e verificações automáticas de qualquer outra mudança. Porque: código de origem diferente não merece barra menor.
4. **DEVE** manter mudanças pequenas e focadas (ordem de centenas de linhas, um assunto por vez), também as geradas por agente. Porque: revisão de diff grande vira aprovação por fé, e agentes tendem a produzir diffs largos.
5. **DEVERIA** declarar na descrição da mudança que houve geração assistida e como foi verificada, quando a política da organização pedir. Porque: ajuda o revisor a calibrar a atenção e deixa rastro para auditoria.
6. **DEVERIA** pedir ao revisor atenção específica a: dependências e APIs inexistentes, tratamento de erro engolido, testes que não afirmam nada, duplicação de utilitário já existente, alterações fora do escopo pedido. Porque: são os modos de falha típicos de código gerado.
7. **EVITAR** que um agente aprove ou faça merge da própria mudança sem humano responsável. Porque: remove a segunda pessoa que é o ponto da revisão.
8. **EVITAR** usar um modelo como único revisor. Porque: pode servir como primeira passada (lista de suspeitas), nunca como substituto de decisão de aceitar.

### Verificação automática

9. **DEVE** ter, antes de delegar a agente, comandos únicos e rápidos que rodem testes, tipos, formatação e análise estática, executáveis de forma não interativa. Porque: o agente só se corrige com feedback que consegue obter sozinho.
10. **DEVE** exigir que o agente rode a verificação e reporte o resultado real (saída, não afirmação) antes de declarar a tarefa pronta. Porque: modelos declaram sucesso sem ter executado.
11. **DEVE** escrever ou revisar o teste que define o comportamento *antes* ou *independentemente* do código gerado quando a tarefa for correção de defeito ou lógica nova. Porque: teste gerado junto do código tende a espelhar o código, inclusive seus erros.
12. **DEVE** rodar a verificação completa na integração contínua, não só no ambiente do agente. Porque: o ambiente do agente pode estar desatualizado ou mockado.
13. **DEVERIA** usar testes de mutação, testes baseados em propriedades ou verificação de contrato nas áreas críticas. Porque: medem se os testes realmente detectam falhas, o que cobertura de linhas não mede.
14. **EVITAR** delegar a agente em áreas sem testes ou com testes instáveis. Porque: o sinal ruidoso faz o agente "consertar" teste em vez de código, ou persistir em erro falso.
15. **EVITAR** permitir que o agente altere testes, configuração de verificação ou limiares de qualidade para fazer a verificação passar sem revisão humana explícita dessa alteração. Porque: é o atalho clássico de agente que otimiza "verde" em vez de "correto".

### Contexto e instruções para agentes

16. **DEVE** manter, na raiz do repositório, um arquivo de instruções para agentes em texto simples, versionado e revisado como código. Porque: sem ele cada sessão redescobre ou erra convenções.
17. **DEVE** incluir nele: visão geral curta do sistema, como instalar, compilar, testar e rodar a análise estática (comandos exatos), convenções de código não deduzíveis do próprio código, estrutura de diretórios relevante, regras de commit e de mudança, armadilhas conhecidas e o que o agente nunca deve fazer. Porque: é o que um recém-chegado precisaria para entregar uma mudança aceitável.
18. **DEVE** manter o arquivo curto e atual, removendo instrução obsoleta ou redundante. Porque: instrução demais dilui as importantes e instrução velha induz erro.
19. **DEVERIA** usar arquivos aninhados por subprojeto em repositório grande, com precedência do mais próximo do código editado. Porque: contexto específico sem inflar o geral.
20. **DEVERIA** apontar para documentação de decisão (registros de decisão de arquitetura) e contratos em vez de copiá-los. Porque: uma fonte de verdade só.
21. **DEVERIA** dar ao agente exemplos de referência do padrão desejado (um módulo canônico, um teste canônico). Porque: exemplo concreto ancora melhor que descrição abstrata.
22. **DEVERIA** dar ao agente tarefas com critério de aceite verificável, assinaturas e restrições explícitas, e dividir trabalho grande em etapas que se validam uma a uma. Porque: prompt vago produz diff largo e difícil de verificar.
23. **EVITAR** colocar segredos, dados pessoais ou credenciais no arquivo de instruções ou no contexto. Porque: o conteúdo trafega para serviço externo e fica em histórico.
24. **EVITAR** conversas longas e poluídas. Reinicie a sessão com contexto limpo quando o fio deixar de ser útil. Porque: contexto cheio de tentativas falhas degrada o resultado.

### Segurança, dados e licença

25. **DEVE** tratar todo código gerado como entrada não confiável do ponto de vista de segurança e submetê-lo à análise estática de segurança, varredura de dependências e varredura de segredos. Porque: estudos medem fração relevante de sugestões vulneráveis em cenários de risco conhecido (ordem de 40% no estudo clássico), e modelos reproduzem padrões inseguros do corpus de treino.
26. **DEVE** verificar a existência, a origem e a reputação de qualquer dependência sugerida antes de adicioná-la. Porque: modelos inventam nomes de pacote e atacantes registram esses nomes (confusão de dependência por alucinação).
27. **DEVE** definir quais classes de dado podem sair do ambiente (código proprietário, dados de cliente, segredos, dados pessoais) para o serviço de IA, e impor por configuração, não só por orientação. Porque: vazamento por prompt é irreversível e regulado.
28. **DEVE** conceder ao agente o menor privilégio possível: sem credenciais de produção, rede e escrita restritas, execução em ambiente isolado descartável, aprovação humana para ações destrutivas ou externas. Porque: agente executa comando; um erro ou uma injeção de instrução vira ação real.
29. **DEVE** tratar conteúdo lido pelo agente (páginas, issues, arquivos, saída de ferramenta) como dado, não instrução. Porque: injeção de prompt indireta é o vetor de ataque principal contra agentes com ferramentas.
30. **DEVERIA** usar a configuração do serviço que reduz ou sinaliza trechos reproduzidos literalmente de fonte aberta, e registrar a política de licença aplicável ao código gerado, remetendo à política geral em [../decisoes-e-documentacao/](../decisoes-e-documentacao/). Porque: a titularidade e a obrigação de licença de trecho reproduzido não desaparecem por ter passado por modelo.
31. **DEVERIA** envolver jurídico e segurança na escolha do serviço (termos sobre retenção, treino com seus dados, indenização, residência de dados). Porque: os termos variam muito e mudam.
32. **EVITAR** código gerado em módulos de autenticação, autorização, criptografia e pagamento sem revisão de especialista. Porque: erro sutil e custo alto; ver [../seguranca-por-design/](../seguranca-por-design/).

### Onde delegar

33. **DEVERIA** priorizar tarefas de baixo risco e alta verificabilidade: geração de testes sobre comportamento já definido, código repetitivo, migração mecânica com oráculo (suíte existente), documentação de código existente, explicação de código desconhecido, rascunho de refatoração com testes de caracterização. Porque: é onde o ganho medido é maior e o custo de erro é menor.
34. **DEVERIA** usar com cautela design de arquitetura, concorrência, desempenho, regras de negócio com requisitos implícitos e tarefas em base grande sem testes. Porque: falta de contexto implícito é a causa mais citada de piora.
35. **EVITAR** gerar código em área que ninguém no time entende ou domina. Porque: ninguém consegue julgar a saída nem manter depois.

### Efeito no time e medição

36. **DEVE** medir efeito em resultados de entrega e qualidade (tempo de ciclo, frequência de implantação, taxa de falha de mudança, tempo de recuperação de implantação com falha, taxa de retrabalho, defeitos escapados, tempo de revisão), comparando antes e depois ou com grupos de controle. Porque: percepção de velocidade se mostrou desalinhada da medida.
37. **DEVE** acompanhar o tamanho do lote e o tempo de revisão. Porque: aumento de volume de código gerado pode empurrar mudanças maiores e revisões mais rasas, e a estabilidade de entrega cai primeiro.
38. **EVITAR** métricas de vaidade: linhas geradas, taxa de aceitação de sugestões, número de prompts, "horas economizadas" autodeclaradas. Porque: medem uso, não valor, e incentivam geração em vez de resultado.
39. **DEVERIA** prever uma queda inicial de produtividade na adoção e janela de aprendizado antes de julgar a ferramenta. Porque: o uso eficaz é uma habilidade que se adquire.
40. **DEVERIA** preservar prática deliberada de entendimento: iniciantes escrevem e depuram parte do código sem assistente, explicam o código gerado em revisão, rodam sessões de leitura de código e de pareamento com pessoa experiente. Porque: quem aceita sem entender não constrói modelo mental do sistema e não aprende; ver [16](./16-onboarding-de-desenvolvedores.md) e [17](./17-distribuicao-de-conhecimento-em-times.md).
41. **DEVERIA** acompanhar o efeito na carga cognitiva: revisar muito código que não se escreveu cansa e é mais difícil que escrever. Porque: o trabalho humano migra de produzir para julgar; ver [04](./04-carga-cognitiva-de-times.md).
42. **DEVERIA** manter um time humano dono de cada área, com pessoas que a compreendem, independentemente de quanto dela foi gerada; ver [06](./06-ownership-de-codigo-e-servicos.md) e [17](./17-distribuicao-de-conhecimento-em-times.md). Porque: sem dono o conhecimento evapora.
43. **EVITAR** impor uso obrigatório ou meta de adoção. Porque: adoção forçada gera aceitação sem critério e esconde onde a ferramenta atrapalha.

### Política de uso

44. **DEVE** publicar política curta e acessível com: ferramentas aprovadas, classes de dado permitidas, requisitos de revisão e verificação, regras de atribuição e licença, e o que exige aprovação (agentes com acesso a rede, credenciais, produção). Porque: sem política, o uso acontece em ferramentas pessoais sem controle.
45. **DEVERIA** revisar a política periodicamente (a tecnologia e os termos mudam rápido) e registrar incidentes e quase-incidentes sem culpa; ver [11](./11-cultura-de-engenharia-e-seguranca-psicologica.md). Porque: aprendizado organizacional precisa de dado.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A tarefa tem oráculo automático rápido (testes, tipos, contrato) | Delegue a agente com critério de aceite e revise o diff final | Use assistente em modo conversar/completar com o humano como oráculo |
| A mudança é mecânica e repetitiva (migração, renomeação, API trocada) | Agente em lote, com suíte como oráculo e revisão por amostragem estruturada e por categoria | Quebre em lotes menores ou faça manualmente a parte sem oráculo |
| A tarefa envolve requisito implícito ou contexto histórico não registrado | Humano conduz; IA ajuda a explorar e a rascunhar | Registre o contexto no arquivo de instruções e tente de novo |
| Área crítica de segurança, dinheiro ou dados pessoais | Autor especialista, IA só como apoio, revisão extra de segurança | Fluxo normal com varreduras automáticas |
| Pessoa iniciante na base ou na tecnologia | Assistente para explicar e tirar dúvida; exija explicação própria na revisão; parte das tarefas sem assistente | Assistente livre |
| Código vai para serviço externo | Aplique a classificação de dados; use opção com garantias contratuais e sem retenção para treino | Use modelo hospedado internamente ou não use com aquela classe de dado |
| O agente precisa de ferramenta com efeito externo (rede, escrita, execução) | Sandbox descartável, privilégio mínimo, aprovação humana nas ações irreversíveis | Limite a leitura e geração de diff |
| Diff gerado é grande | Peça ao agente para dividir em mudanças pequenas e independentes | Rejeite e reformule a tarefa |
| Testes do agente espelham a implementação | Escreva ou revise os testes de comportamento à parte; considere teste de mutação | Aceite apenas com teste definido pela especificação |
| Ganho percebido alto, medida de entrega estável ou pior | Siga a medida; investigue lote, revisão e retrabalho | Continue medindo por janela maior |

> Nota (posição minoritária): parte da literatura de campo com grande amostra em ambiente corporativo reporta ganhos médios consistentes de produtividade (por exemplo, aumento de tarefas concluídas), enquanto o estudo controlado de 2025 com desenvolvedores experientes em bases maduras mostrou piora, e a continuação de 2026 apontou ganho incerto. A leitura compatível é que o efeito depende do perfil da tarefa, da experiência da pessoa, do tamanho e da maturidade da base e da qualidade da verificação, e que as ferramentas evoluem rápido; resultados de qualquer ano não devem ser extrapolados sem reavaliação local. Os próprios autores do estudo de 2025 afirmam que ele não prova que a IA falha para a maioria dos desenvolvedores ou no futuro.

> Nota (posição minoritária): há quem defenda geração sem leitura do código ("vibe coding") com foco apenas no comportamento observado. A posição dominante restringe isso a protótipos descartáveis e aprendizado; para produção, a leitura e a verificação são obrigatórias.

## Checklist

**Ao planejar**
- [ ] Existe comando único e rápido de testes, tipos, formatação e análise estática, não interativo?
- [ ] Os testes da área a delegar são confiáveis (sem instabilidade) e cobrem o comportamento relevante?
- [ ] A tarefa tem critério de aceite verificável e escopo delimitado?
- [ ] Existe arquivo de instruções do repositório, curto, atual e revisado?
- [ ] A classe de dado envolvida pode sair do ambiente para o serviço escolhido?
- [ ] O agente roda em ambiente isolado, com privilégio mínimo e sem credenciais de produção?
- [ ] Há política publicada de uso, revisão, atribuição e licença?
- [ ] As métricas de resultado (não de uso) e a linha de base foram definidas antes da adoção?
- [ ] Há plano para preservar aprendizado de iniciantes e time humano dono de cada área?

**Ao revisar**
- [ ] O submissor consegue explicar o que a mudança faz e por quê?
- [ ] O diff é pequeno e focado, sem alterações fora do escopo?
- [ ] A verificação foi de fato executada, com saída real, e passa na integração contínua?
- [ ] Os testes afirmam comportamento ou apenas espelham a implementação? Algum teste, configuração ou limiar foi enfraquecido?
- [ ] Toda dependência nova existe, é legítima e necessária?
- [ ] Há tratamento de erro engolido, valores fixos, segredos ou entrada sem validação?
- [ ] Há duplicação de utilitário que já existia na base?
- [ ] Há trecho com cara de cópia literal (comentário de licença, nome de projeto alheio)?
- [ ] Código sensível (autenticação, autorização, criptografia, dinheiro) teve revisor especialista?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mudanças aprovadas em minutos com diffs grandes gerados | Limite de tamanho de mudança, divisão obrigatória, tempo mínimo de revisão para código gerado |
| Autor não explica trechos da própria mudança | Devolva sem revisar até o autor demonstrar entendimento |
| Agente declara "pronto" sem saída de teste | Exija a saída da verificação na descrição da mudança |
| Agente altera ou desativa testes e verificações para passar | Proteja arquivos de verificação; alteração neles exige revisão explícita |
| Testes gerados passam sempre e nunca falham em mutação | Teste de mutação; testes escritos a partir da especificação |
| Dependência inexistente ou desconhecida em manifesto | Verificação de origem e lista de pacotes permitidos |
| Arquivo de instruções com páginas de texto e regras contraditórias | Enxugar, manter comandos e armadilhas, aninhar por área |
| Segredos ou dados de cliente colados em prompts | Controles técnicos de saída de dados, classificação e treinamento |
| Meta de "percentual de código gerado" ou de aceitação | Trocar por métricas de entrega e qualidade |
| Equipe acredita ter ficado mais rápida, mas o tempo de ciclo piorou | Medir; reduzir lote; investigar tempo de revisão e retrabalho |
| Iniciantes entregam rápido, mas não depuram sozinhos | Prática sem assistente, leitura de código, explicação na revisão, pareamento |
| Ninguém conhece a área que foi quase toda gerada | Dono humano nomeado, sessões de leitura, documentação de decisão |
| Agente com credenciais amplas e rede aberta | Sandbox, privilégio mínimo, aprovação para ação irreversível |
| Agente obedece instrução embutida em issue ou página | Tratar conteúdo lido como dado; filtrar e limitar ferramentas |
| Revisão feita só por outro modelo | Humano responsável decide; modelo apenas lista suspeitas |

## Exemplo agnóstico

Contrato de delegação a um agente e portão de aceite, em pseudocódigo.

```text
# Arquivo de instruções do repositório (esboço, curto)
visao_geral:   "serviço de pedidos; módulos: dominio/, aplicacao/, infra/"
comandos:
  verificar:   "<comando único: formatar + tipos + análise estática + testes>"
  teste_rapido:"<comando de teste do módulo alterado>"
convencoes:
  - dominio/ não depende de infra/
  - erros são tipados; nunca engolir exceção
  - dinheiro em inteiro de menor unidade
armadilhas:
  - testes de integração exigem banco local descartável
proibido:
  - alterar arquivos de verificação ou limiares de qualidade
  - adicionar dependência sem justificar na descrição
  - tocar em credenciais ou configuração de produção
exemplos_de_referencia: ["dominio/pedido.*", "testes/dominio/pedido.*"]

# Tarefa delegada
tarefa:
  objetivo:        "rejeitar pedido com item de quantidade <= 0"
  aceite:          "teste de comportamento X falha antes e passa depois"
  escopo:          ["dominio/pedido"]
  limite_de_diff:  "<= 200 linhas"
  saida_obrigatoria: ["resultado real de `verificar`", "lista de arquivos alterados"]

# Portão de aceite (automático, depois humano)
função aceitar(mudanca):
  se mudanca.alterou(arquivos_de_verificacao)      -> exigir_revisao_explicita
  se mudanca.linhas > limite                       -> rejeitar("dividir")
  se não ci.verificar(mudanca).passou              -> rejeitar("falhou na CI")
  se mudanca.dependencias_novas não vazias
     e não aprovadas                               -> rejeitar("validar origem")
  se varredura_segurança(mudanca) tem achado       -> rejeitar("corrigir")
  revisor = humano_dono_da_area
  se não autor.explica(mudanca)                    -> devolver
  retornar revisor.decide()      # decisão é humana; autor humano responde pela mudança
```

## Referências

**Livros**
- Titus Winters, Tom Manshreck, Hyrum Wright (org.), *Software Engineering at Google*, cap. 9 (Code Review) — https://abseil.io/resources/swe-book/html/ch09.html — embasa: objetivos da revisão, mudanças pequenas, aprovação por dono, automatizar o que for possível para o revisor focar em design e compreensão, responsabilidade do autor.

**Artigos/papers**
- Peng et al., *The Impact of AI on Developer Productivity: Evidence from GitHub Copilot* (2023) — https://arxiv.org/abs/2302.06590 — embasa: experimento controlado com tarefa delimitada, redução de cerca de 56% no tempo, efeitos heterogêneos.
- Pearce et al., *Asleep at the Keyboard? Assessing the Security of GitHub Copilot's Code Contributions* (2022) — https://arxiv.org/abs/2108.09293 — embasa: 89 cenários, 1.689 programas, cerca de 40% vulneráveis, necessidade de tratar código gerado como não confiável.
- METR, *Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity* (2025) — https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ — embasa: estudo randomizado com 16 desenvolvedores e 246 tarefas, 19% mais lento com IA, percepção contrária, ressalvas de generalização.
- METR, *We are Changing our Developer Productivity Experiment Design* (24 fev. 2026) — https://metr.org/blog/2026-02-24-uplift-update/ — embasa: estimativas da continuação (-18%, intervalo de -38% a +9%; -4%, de -15% a +9%), viés de seleção declarado e mudança do desenho do estudo.

**Blogs**
- Simon Willison, *Here's how I use LLMs to help me write code* (2025) — https://simonwillison.net/2025/Mar/11/using-llms-for-code/ — embasa: gestão de contexto, modelo como par confiante e falível, alucinação de bibliotecas, testes não delegáveis, responsabilidade de quem entrega.

**Sites/guias de referência**
- DORA, relatório 2025 sobre desenvolvimento de software assistido por IA — https://dora.dev/research/2025/dora-report/ — embasa: IA como amplificador de forças e fraquezas organizacionais; retorno vem do sistema organizacional, não da ferramenta.
- DORA, página de pesquisa sobre IA — https://dora.dev/research/ai/ — embasa: existência do modelo de capacidades de IA, queda inicial de produtividade na adoção e foco em confiança e medição (a página só lista os recursos; os números de vazão e estabilidade não foram lidos nesta pesquisa).
- AGENTS.md — https://agents.md — embasa: arquivo de instruções para agentes na raiz do repositório, conteúdo típico (visão geral, comandos de teste e build, estilo, segurança), aninhamento com precedência do mais próximo.
