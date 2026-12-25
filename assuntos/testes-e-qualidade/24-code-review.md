---
assunto: testes-e-qualidade
topico: code-review
resumo: "Revisão de código por pares como prática de saúde do código e de disseminação de conhecimento: o que a evidência mostra, o que revisar, tamanho e tempo de resposta, comentários, alternativas (par, grupo, inspeção) e revisão de código gerado por máquina."
quando_ler: "ao definir ou ajustar o processo de revisão de um time, ao preparar uma mudança para revisão, ao revisar uma mudança alheia, ao decidir entre revisão assíncrona e programação em par, ou ao revisar código gerado por assistente de IA"
relacionados: [testes-e-qualidade/01-fundamentos-de-testes-e-qualidade, testes-e-qualidade/05-anatomia-de-testes-e-test-smells, testes-e-qualidade/08-tdd, testes-e-qualidade/17-cobertura-e-metricas-de-eficacia-de-testes, testes-e-qualidade/20-suite-de-testes-em-escala, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes, entrega-continua, design-de-codigo, seguranca-por-design, decisoes-e-documentacao, sociotecnico, ia-como-componente]
---
# Code review

## Conceitos

**Code review** (revisão de código por pares) é o exame de uma mudança de código por pessoa diferente do autor antes de ela entrar na linha principal. Na forma dominante hoje (revisão moderna, leve, assíncrona e apoiada por ferramenta), o autor publica um diff com descrição, revisores comentam em linhas específicas, o autor responde e ajusta, e um revisor aprova. Difere da inspeção formal (reunião presencial, papéis fixos, etapas rígidas, métricas de taxa de inspeção) e da programação em par (revisão contínua e síncrona durante a escrita).

**Objetivo real.** A evidência empírica é consistente em um ponto: achar defeitos é a motivação declarada mais citada, mas não é o resultado dominante. Em estudo com desenvolvedores e gerentes de grande empresa, achar defeitos foi o primeiro motivo para cerca de 44% dos respondentes, porém comentários sobre defeitos eram parcela pequena do total; os outros resultados observados foram melhoria do código, alternativas de solução, transferência de conhecimento e consciência de equipe. Em outra empresa, a razão original para instituir a prática foi legibilidade e manutenibilidade do código, e a educação foi o benefício mais valorizado. Modele a revisão como instrumento de **saúde do código a longo prazo** e **propriedade compartilhada**, com detecção de defeitos como benefício importante, mas parcial.

**Benefícios sustentados por evidência**

- Qualidade: componentes com baixa cobertura de revisão (fração de mudanças revisadas) e baixa participação (engajamento real dos revisores) tiveram mais defeitos pós-lançamento em sistemas de código aberto estudados, e cobertura sozinha não garantiu poucos defeitos. Revisão sem participação real não entrega o benefício.
- Conhecimento: revisão ampliou em 66% a 150% (conforme o projeto) o número de arquivos distintos que um desenvolvedor conhece.
- Compreensão: o estudo de expectativas conclui que entender o código e a mudança é a atividade central da revisão, e que as ferramentas atendem mal essa necessidade. Descrição e contexto do autor existem para isso.
- Consistência, testes adequados e rastro histórico (por que a mudança foi feita) são benefícios secundários.
- Controle de acidentes: impede que um único desenvolvedor introduza código arbitrário sem supervisão.

**Revisão moderna converge.** Estudo comparando projetos de vários fabricantes e de código aberto achou práticas convergentes: revisão leve, antes da integração, rápida, frequente, em mudanças pequenas, com cerca de dois revisores como número ótimo de achados. Em grande empresa que estudou o próprio processo, mais de 75% das mudanças tinham no máximo um revisor (mediana 1), mais de 80% passavam por no máximo uma rodada de resolução de comentários, a mediana de tamanho era de dezenas de linhas, e a latência mediana total ficava abaixo de 4 horas, contra 15 a 24 horas relatadas em outros lugares.

**Padrão do revisor.** O critério de aprovação é **melhoria líquida da saúde do código**, não perfeição: aprovar quando a mudança melhora claramente o sistema, mesmo que imperfeita, exceto se piora a saúde do código (única exceção legítima: emergência). Código não é "perfeito", é "melhor". Dois riscos opostos se equilibram: o autor precisa progredir (mudanças que nunca entram desmotivam e travam melhoria), e o revisor precisa evitar degradação por pequenas concessões acumuladas.

**Fatos em vez de preferências.** Dados e princípios de engenharia superam opinião. O guia de estilo da equipe é autoridade final sobre estilo; o que ele não cobre é preferência pessoal, e vale consistência com o código existente. Em design, se o autor mostra que várias abordagens são equivalentes, aceita-se a do autor.

## Regras

### Objetivos e processo

1. **DEVE** todo código de produção ser revisado por ao menos uma pessoa diferente do autor antes de entrar na linha principal, com exceção explícita e rara para emergência (revisão posterior obrigatória). Porque: cobertura de revisão baixa se associa a mais defeitos pós-lançamento e remove o controle contra mudança sem supervisão.
2. **DEVE** a aprovação exigir engajamento real (leitura e compreensão), não carimbo. Porque: participação baixa se associou a mais defeitos do que cobertura baixa; revisão sem leitura só produz falsa garantia.
3. **DEVE** a regra de aprovação ser "a mudança melhora a saúde do código e não a piora", e não "a mudança é como eu escreveria". Porque: exigir perfeição atrasa fluxo e desmotiva; aprovar piora acumula dívida.
4. **DEVERIA** o número padrão de revisores ser um, escalando a dois ou mais por risco (área sensível, design novo, falta de domínio do revisor principal). Porque: o primeiro revisor traz a maior parte do valor, e revisores extras aumentam latência sem ganho proporcional.
5. **DEVERIA** o revisor ou o processo garantir que alguém com competência na área (segurança, privacidade, concorrência, banco de dados) revise o que o revisor principal não domina. Porque: revisor que não entende o trecho não detecta nele defeito.
6. **DEVE** quem aprova ter lido e entendido cada linha escrita por humano atribuída a ele; dados e código gerado por ferramenta determinística podem ser examinados por amostra. Se revisou só parte, deve dizer qual parte. Porque: aprovação implícita de trecho não lido transfere risco sem o autor saber.

### Preparo do autor

7. **DEVE** a mudança ser **uma alteração autocontida**: faz uma coisa, inclui seus testes, deixa o sistema funcionando após integrada e é compreensível pela descrição mais o código existente. Porque: mudanças focadas são revisadas mais rápido, mais a fundo e com menos defeitos.
8. **DEVERIA** o tamanho típico ficar em torno de 100 linhas alteradas e quase nunca passar de 400; acima de cerca de 1000 linhas considera-se grande demais. O critério real é compreensão: poucas linhas espalhadas em dezenas de arquivos pesam mais que muitas linhas em um arquivo. Porque: a eficácia de achar defeitos cai acentuadamente além de 200 a 400 linhas por sessão, e a revisão real fica superficial quando o diff é enorme.
9. **DEVE** refatoração e formatação em massa viajarem em mudança separada da mudança funcional (limpeza minúscula, como renomear variável local, pode acompanhar). Porque: misturar esconde a alteração de comportamento no ruído.
10. **DEVE** uma mudança que introduz interface nova mostrar ao menos um uso dela, e uma mudança de lógica incluir teste novo ou atualizado no mesmo envio. Porque: sem uso e sem teste, o revisor não avalia se o design e o comportamento fazem sentido.
11. **DEVE** a descrição ter primeira linha que resume o que muda (modo imperativo, informativa para quem busca no histórico), e corpo que explica o problema, a abordagem, as limitações e as alternativas rejeitadas. Porque: descrição é parte do rastro histórico e da compreensão do revisor.
12. **DEVERIA** o autor revisar o próprio diff antes de pedir revisão e, quando útil, anotar o diff para guiar o revisor pela mudança. Porque: auto-revisão e anotação acham defeitos antes do revisor e reduzem a carga dele.
13. **DEVERIA** o autor dividir mudança grande em sequência de mudanças pequenas (empilhadas, por camada, por arquivo que exige revisor diferente ou por fatia vertical de funcionalidade), cada uma deixando o sistema íntegro. Porque: permite continuar produzindo enquanto as anteriores são revisadas e reduz conflito.
14. **DEVE** mudança que não pode ser dividida ser combinada com revisor antes, com revisão de design primeiro e testes extras. Porque: aumenta a chance de achar defeito e evita rejeição tardia de trabalho grande.
15. **DEVE** o autor tratar comentário como informação, esclarecer pedindo reformulação do código em vez de só explicar no ambiente de revisão, e resolver o que o revisor sinalizou ou discordar com razões. Porque: explicação perdida na ferramenta não ajuda o próximo leitor; o código deve se explicar.

### O que revisar, em ordem

16. **DEVE** o revisor começar pela visão geral (descrição, por que a mudança existe, se a abordagem é sensata) antes de ler linha a linha. Porque: criticar detalhe de abordagem errada desperdiça a rodada; se a abordagem é inadequada, diga isso logo e não comente pormenores.
17. **DEVE** o revisor avaliar, nesta ordem de prioridade: (a) **design** (interações entre componentes, lugar certo da mudança, se é o momento certo), (b) **funcionalidade e correção** (faz o que o autor pretendia, casos de borda, concorrência, falhas), (c) **complexidade** (mais complexa do que precisa; generalidade que o sistema ainda não precisa), (d) **testes** (existem, são corretos, falhariam se o código quebrasse, são tão simples quanto o código de produção), (e) **nomes**, (f) **comentários** (explicam o porquê, não o quê; sem comentário obsoleto), (g) **consistência e estilo**, (h) **documentação** afetada. Porque: erros de design custam mais para corrigir depois do que nomes; ordenar evita gastar energia no fim da lista.
18. **DEVE** o revisor olhar além do diff (arquivo inteiro, chamadores, sistema) e perguntar se a mudança melhora ou degrada a saúde geral. Porque: um diff pode parecer correto isolado e piorar a estrutura.
19. **DEVE** o revisor registrar também o que está bom, com o porquê. Porque: reforça práticas boas e mantém o tom construtivo.
20. **DEVERIA** o revisor usar lista de verificação curta para erros recorrentes e fáceis de esquecer (omissões, tratamento de erro, migração de dados, compatibilidade), mantida pela equipe e podada quando um item é automatizado. Porque: omissões são difíceis de achar sem lembrete.

### Automação e delegação

21. **DEVE** formatação, estilo mecânico, verificação de tipos, análise estática, testes, cobertura mínima, varredura de segredos e dependências serem verificados por automação antes de a revisão humana começar, com resultado visível na ferramenta de revisão. Porque: humano gasta atenção cara em o que máquina faz de graça, e discussão de estilo é o desperdício mais comum de revisão. Ver [./17-cobertura-e-metricas-de-eficacia-de-testes.md](./17-cobertura-e-metricas-de-eficacia-de-testes.md) e [../design-de-codigo/](../design-de-codigo/) sobre análise estática e métricas.
22. **DEVE** regra de estilo ser decidida uma vez e codificada em ferramenta ou guia, e o revisor nunca bloquear por preferência pessoal fora do guia. Porque: preferência não é fato e gera disputa e atraso.
23. **DEVE** o revisor concentrar a atenção humana no que automação não vê: adequação do design, regras de negócio, legibilidade, casos de borda não testados, qualidade dos testes, impacto em outros sistemas e riscos de segurança fora do padrão (revisão de segurança dedicada: [../seguranca-por-design/](../seguranca-por-design/)). Porque: é onde revisão humana agrega valor.
24. **DEVERIA** uma mudança gerada por ferramenta determinística de refatoração em larga escala receber revisão leve, limitada ao que é específico da área do revisor. Porque: o ganho de revisar cada linha mecânica é baixo.

### Velocidade e fluxo

25. **DEVE** o tempo de resposta ao pedido de revisão ser **no máximo um dia útil**, de preferência algumas horas, sem interromper trabalho profundo (revise em pausa natural). Porque: o gargalo do time é a latência de revisão, e mudança parada gera troca de contexto, conflito e trabalho empilhado.
26. **DEVE** a equipe otimizar a **velocidade de entrega do time** e não a conclusão do revisor individual: resposta rápida importa mais que revisão encerrada rápido; rodadas rápidas de ida e volta valem mais que revisão única longa. Porque: o que bloqueia o autor é esperar a primeira resposta.
27. **DEVERIA** o revisor aprovar com comentários pendentes quando confia que o autor os tratará, quando são opcionais ou menores. Porque: evita mais uma rodada de latência sem custo de qualidade.
28. **DEVERIA** o revisor ocupado responder logo com prazo estimado, indicar outro revisor ou dar comentários gerais de alto nível. Porque: silêncio é pior do que atraso explicado.
29. **DEVERIA** a equipe tratar sessão de revisão intensa com limite: por volta de 60 a 90 minutos e menos de cerca de 500 linhas por hora (acima de ~1000 linhas por hora a revisão é provavelmente superficial). Porque: a detecção de defeitos cai com ritmo alto e fadiga.
30. **EVITAR** reduzir o padrão de qualidade para ganhar velocidade; em vez disso, melhore a qualidade do que chega (mudanças menores, boas descrições). Porque: o ganho de velocidade vem do preparo do autor, e aprovação que não significa nada anula o processo.
31. **DEVERIA** a equipe definir como tratar revisão entre fusos horários: responder enquanto o autor ainda trabalha ou antes do início do próximo dia dele. Porque: um dia de atraso por rodada multiplica o prazo.

### Comentários

32. **DEVE** todo comentário trazer **rótulo de severidade** explícito: bloqueante (deve ser resolvido para aprovar), sugestão (melhoria que o autor pode recusar com razão), pergunta (busca esclarecimento), preferência ou "nit" (trivial e opcional), nota informativa (sem ação). Porque: sem rótulo, o autor trata tudo como obrigatório ou tudo como opcional, e desencontros custam rodadas.
33. **DEVERIA** a equipe adotar um formato curto e consistente para rótulos (rótulo, decoração opcional como "não bloqueante", dois pontos, assunto, depois detalhe), e definir o padrão da equipe (comentário bloqueia por padrão ou não) em um lugar só. Porque: formato previsível reduz interpretação de tom e permite busca e agregação.
34. **DEVE** o comentário ser sobre o código, não sobre a pessoa, e explicar o porquê (princípio, risco ou ganho de saúde do código). Evite "por que você fez...?" e prefira descrever o efeito. Porque: tom defensivo derruba a qualidade da resposta, e a falta de justificativa impede aprendizado.
35. **DEVERIA** o revisor apontar o problema e deixar o autor propor a solução, e dar sugestão concreta ou código quando isso for mais útil (mecânico, ou quando o autor está bloqueado). Porque: o autor é responsável pela mudança, mas o revisor deve ser útil.
36. **DEVE** pergunta de esclarecimento sobre código confuso resultar em código ou comentário mais claro, e não só em resposta na ferramenta. Porque: o próximo leitor terá a mesma dúvida.
37. **DEVE** o revisor marcar claramente comentário educativo que não é necessário à aprovação como opcional. Porque: ensino não deve virar bloqueio.
38. **EVITAR** comentários que exijam mudança que o revisor apenas prefere. Porque: confunde padrão com gosto e esgota boa vontade.

### Conflito e fricção

39. **DEVE** a equipe seguir esta escalada em discordância: (1) tentar consenso com base em princípios e dados, (2) conversa síncrona curta, registrando o resultado como comentário, (3) escalar a líder técnico ou mantenedor, e nunca deixar a mudança parada por impasse. Porque: impasse silencioso é o pior resultado para o fluxo.
40. **DEVE** métricas de revisão (achados, comentários, taxa de rejeição) nunca entrarem em avaliação de desempenho individual. Porque: transforma defeito em ameaça e leva a esconder problemas ou a aprovar para não "perder".
41. **DEVERIA** a equipe tratar poder e tom como riscos explícitos: arrastar revisão, reter aprovação, ou tom negativo são formas de uso de poder e desmotivam. Porque: estudo em empresa grande identificou tom e poder como fontes recorrentes de frustração.
42. **DEVERIA** a escolha de revisor combinar proximidade do código e rodízio, e não concentrar em poucas pessoas. Porque: concentrar cria gargalo e silos; distribuir difunde conhecimento (ver [../sociotecnico/](../sociotecnico/) sobre propriedade de código).

### Alternativas

43. **DEVERIA** o time, ao praticar integração contínua e mudanças pequenas e frequentes, considerar programação em par ou em grupo como padrão para trabalho crítico e complexo, e reservar a revisão assíncrona para o restante. Porque: o par revisa em tempo real, difunde conhecimento e evita a espera, mas custa tempo de duas pessoas e não escala a todo trabalho. Ver [./08-tdd.md](./08-tdd.md) para o par em estilo "ping-pong".
44. **DEVE** quem usa par saber que a revisão posterior pode ser mais leve, mas ainda deve existir quando a política exige segundo olhar independente (quem escreveu em par tem visão compartilhada que pode repetir o mesmo ponto cego). Porque: duas pessoas que construíram juntas não são revisores independentes. Ver nota minoritária.
45. **EVITAR** inspeção formal (reunião presencial, moderador, papéis, etapas, métricas de taxa) como padrão, e reservar para artefatos de alto risco (segurança crítica, requisitos regulados, interfaces estáveis difíceis de mudar). Porque: revisão leve achou aproximadamente tantos defeitos em uma fração do tempo (menos de 20% do tempo de inspeção formal em um estudo industrial), e rigidez reduz adoção.
46. **DEVERIA** revisão de decisão de arquitetura ocorrer antes do código, como discussão de design registrada ([../decisoes-e-documentacao/](../decisoes-e-documentacao/)), e não como surpresa na revisão do diff. Porque: reprovar a abordagem em um diff de mil linhas desperdiça trabalho.

### Código gerado por máquina

47. **DEVE** o autor humano de mudança gerada por assistente tratá-la como se fosse de terceiro desconhecido e assumir a responsabilidade integral: ler o diff completo, entender, executar e testar antes de pedir revisão. Porque: o revisor humano não pode ser o primeiro a ler código que ninguém leu.
48. **DEVE** a descrição declarar que o código foi gerado por IA, qual parte, e o que foi verificado (testes, execução, leitura). Porque: o revisor ajusta a atenção e o risco com essa informação.
49. **DEVE** o revisor aplicar o mesmo padrão e o mesmo rigor que a código humano, com atenção extra a: lógica plausível mas errada, casos de borda e tratamento de erro omitidos, dependências ou interfaces inexistentes, duplicação de código existente, testes que apenas repetem a implementação, complexidade desnecessária e generalidade especulativa, e mudanças fora do escopo pedido. Porque: o código gerado costuma ser fluente e aparentar correção sem entendimento do contexto.
50. **DEVE** testes automáticos significativos e verificação independente (por exemplo, testes escritos ou revisados por humano a partir da intenção, e não derivados do código gerado) acompanharem o código gerado. Porque: teste gerado do mesmo modelo repete o mesmo erro.
51. **DEVERIA** o volume maior de código gerado ser tratado com mudanças ainda menores e decomposição pelo autor, e não com mais pressão sobre os revisores. Porque: geração barata move o gargalo para a revisão; mudanças grandes geradas tornam a revisão superficial.
52. **DEVERIA** revisor automatizado por IA ser tratado como camada consultiva (achados para o autor e para o revisor humano), nunca como substituto da aprovação humana nem como indicador de supervisão humana. Porque: estudo em repositórios abertos achou que a maioria dos PRs gerados por agentes não recebia revisão, e as revisões eram dominadas por agentes e comandos de direcionamento, o que torna métricas de revisão enganosas como prova de supervisão.
53. **DEVERIA** a equipe medir o efeito do uso de IA em latência e em defeitos escapados, sem confiar só em tempo de merge. Porque: um estudo associou assistência de modelo a tempo mediano de merge menor (cerca de 9 contra 23 horas), mas não mediu qualidade, e o próprio estudo registra o risco de dependência excessiva.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Mudança funcional pequena e de baixo risco | Revisão assíncrona com um revisor, resposta em horas | Se risco médio, dois revisores ou revisor especialista |
| Mudança com mais de ~400 linhas ou muitos arquivos | Pedir divisão em mudanças autocontidas e empilhadas; se indivisível, acordar revisão de design primeiro | Se for refatoração mecânica por ferramenta, revisão leve e amostral |
| Código novo, complexo ou crítico, ou conhecimento a difundir | Programação em par ou em grupo, com revisão posterior leve | Revisão assíncrona se a equipe é distribuída e o tamanho é pequeno |
| Código de risco alto (segurança, finanças, interfaces públicas, regulado) | Revisor com competência na área e, se a regra exigir, inspeção formal ou checklist específico | Revisão leve padrão com checklist |
| Discordância entre autor e revisor | Fatos e princípios; conversa curta; registro; escalar a líder técnico | Aceitar a escolha do autor se as opções são equivalentes |
| Ponto é preferência ou "nit" | Rotular como opcional e não bloquear | Se está no guia de estilo ou é verificável por ferramenta, automatizar e remover da revisão |
| Revisor não domina a área | Adicionar revisor competente e declarar o que foi revisado | Não aprovar parte que não entendeu |
| Mudança de emergência | Integrar com a revisão posterior obrigatória, em até um dia útil | Revisão normal |
| Código majoritariamente gerado | Autor lê tudo, declara na descrição, divide em mudanças pequenas, testes independentes | Rejeitar mudança gerada grande que o autor não consegue explicar |
| Revisão demora mais de um dia útil | Investigar: mudança grande, falta de revisor, carga concentrada; redistribuir | Revisor responde com prazo e indica substituto |
| Time pequeno, integração contínua madura, confiança alta | Par como padrão e revisão para exceções | Revisão assíncrona obrigatória para tudo |

> Nota (posição minoritária): defensores da programação em par argumentam que revisão assíncrona é substituto insuficiente (superficial, tardia, cria gargalo, e "custo irrecuperável" dificulta refazer), e que o par deveria ser o padrão. A posição dominante na literatura empírica de revisão é manter revisão leve assíncrona como base de controle, e usar par como complemento por tipo de trabalho. Conciliação: o par vale como revisão no momento da escrita, mas não dispensa o segundo olhar independente quando a política exige.

> Nota (posição minoritária): alguns autores preferem inspeção formal com reunião, taxa de inspeção controlada e métricas, defendendo-a pela alta taxa de detecção de defeitos. A evidência industrial recente indica que a revisão leve, em mudanças pequenas e de resposta rápida, acha quantidade comparável de defeitos com muito menos tempo. A inspeção formal fica como exceção justificável por risco.

> Nota (divergência de números): a quantidade ótima de revisores varia: estudo multi-projeto achou duas pessoas como ponto de retornos decrescentes; uma grande empresa opera com uma pessoa na maioria das mudanças, e usa apenas um aprovador por padrão. Adote um como padrão e dois para risco.

> Nota (divergência de números): a "regra de ouro" de 200 a 400 linhas por revisão e 500 linhas por hora vem de estudo patrocinado por fornecedor de ferramenta; trate como ordem de grandeza e não como limite exato.

## Checklist

**Ao planejar**

- [ ] O processo de revisão está escrito: quem revisa, quantos aprovam, prazo de resposta (no máximo um dia útil), o que bloqueia.
- [ ] O padrão de aprovação é "melhora a saúde do código", e está escrito.
- [ ] Verificações automáticas rodam antes da revisão humana (formatação, análise estática, testes, segredos) e o resultado aparece na ferramenta.
- [ ] Há guia de estilo codificado, com ferramenta quando possível.
- [ ] O vocabulário de severidade de comentário está definido (bloqueante, sugestão, pergunta, preferência, nota).
- [ ] Há política para emergência, para mudanças sem revisor e para revisão posterior.
- [ ] Há política para código gerado por IA (declaração na descrição, revisão humana obrigatória).
- [ ] Métricas de revisão (latência, tamanho, participação) são coletadas só para melhorar o processo, nunca para avaliar pessoas.

**Ao preparar uma mudança (autor)**

- [ ] A mudança faz uma coisa e deixa o sistema íntegro.
- [ ] Tem tamanho que um revisor consegue entender numa sessão (cerca de 100 linhas é típico; acima de 400 é exceção).
- [ ] Refatoração e formatação estão em mudança separada da funcional.
- [ ] Testes novos ou atualizados estão na mesma mudança.
- [ ] A descrição tem resumo na primeira linha, problema, abordagem, limitações e alternativas descartadas.
- [ ] Li meu próprio diff inteiro e nada ficou de depuração, código morto ou fora de escopo.
- [ ] Se há código gerado, li e entendi cada linha, executei, e declarei isso.

**Ao revisar**

- [ ] Li a descrição e entendi por que a mudança existe antes de ler o código.
- [ ] Avaliei design, depois funcionalidade, complexidade, testes, nomes, comentários, consistência e documentação, nessa ordem.
- [ ] Olhei além do diff (contexto, chamadores).
- [ ] Entendi cada linha que aprovei; o que não entendi, perguntei ou deleguei a alguém competente.
- [ ] Cada comentário tem rótulo de severidade e justificativa.
- [ ] Não bloqueei por preferência pessoal.
- [ ] Registrei ao menos um ponto positivo real.
- [ ] Respondi dentro de um dia útil (ou avisei o prazo).
- [ ] Aprovei se a mudança melhora a saúde do código, mesmo imperfeita.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Aprovação em minutos de mudança grande, sem comentários (aprovação automática, carimbo) | Exigir engajamento real; limitar tamanho; avaliar participação e não só cobertura; fazer o revisor declarar o que leu |
| Revisor como guarda de portão que impõe seu gosto, rejeita por preferência, exige perfeição | Padrão "melhora a saúde do código"; rotular nits; fatos e guia de estilo acima de gosto |
| Discussões longas de formatação e estilo | Automatizar formatação e estilo; decidir regra uma vez e proibir bloqueio por preferência |
| Mudanças de milhares de linhas, misturando refatoração, formatação e funcionalidade | Dividir em mudanças pequenas e autocontidas; revisor pode rejeitar por tamanho; refatoração separada |
| Mudanças paradas por dias esperando revisor | Limite de um dia útil; rodízio de revisores; revisor responde com prazo; investigar gargalo |
| Todo comentário sem rótulo, tratado como obrigatório | Rótulos de severidade e padrão de bloqueio explícito |
| Comentários dirigidos à pessoa ("por que você fez isso") | Falar do código e do efeito; explicar o porquê; tom neutro e específico |
| Sempre os mesmos dois revisores sobrecarregados | Distribuir por rodízio e proximidade; treinar mais revisores; difundir conhecimento |
| Número de comentários ou defeitos usado para avaliar desempenho | Remover da avaliação individual; usar só para melhorar processo |
| Revisão apenas de estilo, sem avaliação de design ou testes | Ordem de revisão: design, correção, complexidade, testes; automatizar estilo |
| Muitos revisores por mudança, difusão de responsabilidade ("alguém já viu") | Um revisor responsável por padrão; dois para risco; quem aprova assume a leitura |
| Autor responde a dúvida só na ferramenta, e o código segue obscuro | Reescrever ou comentar o código para ser compreensível por si |
| Autor submete código gerado por IA sem ler e espera que o revisor ache os problemas | Autor assume responsabilidade total; declarar uso; mudanças pequenas; testes independentes |
| Revisor automatizado por IA usado como prova de que "foi revisado" | Tratar como consultivo; aprovação humana obrigatória; não usar como indicador de supervisão |
| Revisão formal presencial para todo trabalho trivial | Revisão leve como padrão; inspeção formal só para risco alto |
| Reunião de revisão síncrona longa sem preparo | Preparo prévio, sessões de até 60 a 90 minutos, pauta com mudança pequena |
| Desentendimento arrastado sem decisão | Escalada: consenso, conversa curta, registro, líder técnico; nunca deixar parado |

## Exemplo agnóstico

Política de revisão em pseudocódigo, com portões automáticos, regras de tamanho e vocabulário de comentário.

```
// Política da equipe (declarativa)
politica_revisao = {
  revisores_padrao: 1,
  revisores_risco_alto: 2,                  // segurança, finanças, interface pública
  prazo_primeira_resposta: "1 dia útil",
  aprovar_quando: "mudança melhora a saúde do código e não a piora",
  tamanho_alvo_linhas: 100,
  tamanho_maximo_sem_acordo: 400,
  rotulos_comentario: {
    bloqueante: "deve ser resolvido para aprovar",
    sugestao:   "melhoria; autor pode recusar com razão",
    pergunta:   "pedido de esclarecimento",
    nit:        "preferência trivial; nunca bloqueia",
    nota:       "informativo; nenhuma ação"
  }
}

// Portão automático antes da revisão humana
funcao preparar_para_revisao(mudanca):
  verificar(formatacao, analise_estatica, testes, segredos, cobertura_minima)
  se algum falha: devolver ao autor              // humano não gasta atenção nisso
  se mudanca.linhas > politica_revisao.tamanho_maximo_sem_acordo
     e nao mudanca.acordo_previo:
       devolver "dividir em mudanças autocontidas"
  se mudanca.gerada_por_ia e nao mudanca.descricao.declara_uso_ia:
       devolver "declarar uso de IA e o que foi verificado"
  atribuir_revisor(mudanca, por: [proximidade_do_codigo, rodizio, competencia_na_area])

// Ordem de revisão (humano)
funcao revisar(mudanca):
  entender(mudanca.descricao)                       // por que existe
  avaliar_design(mudanca)                           // se a abordagem é inadequada, parar e dizer
  avaliar_funcionalidade(mudanca)                   // bordas, concorrência, falhas
  avaliar_complexidade(mudanca)
  avaliar_testes(mudanca)                           // falhariam se o código quebrasse?
  avaliar_nomes_comentarios_consistencia_docs(mudanca)
  para cada comentario:
     exigir rotulo e justificativa; comentar o código, não a pessoa
  decisao = aprovar se melhora_saude e sem_bloqueante_pendente
  se confia que o autor tratará o restante: aprovar_com_comentarios

// Monitoramento do processo (nunca de pessoas)
metricas = [latencia_primeira_resposta, tamanho_mediano, participacao_por_mudanca,
            defeitos_escapados_por_area]
alerta se latencia_mediana > 1 dia útil ou tamanho_mediano crescendo
```

Exemplo de comentários rotulados:

```
bloqueante: o limite de tentativas nunca é reiniciado após sucesso, então o terceiro
  uso na sessão falha mesmo com o serviço saudável. Veja o caminho do segundo teste.
sugestao (nao bloqueante): extrair a validação para função própria deixaria o teste mais direto.
nit: "dados" é genérico; "pedidos_pendentes" comunicaria melhor.
pergunta: este caso é coberto por teste? Não encontrei um que falhe se a condição for invertida.
elogio: a descrição das alternativas rejeitadas poupou uma rodada de discussão.
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 9 (Code Review) — https://abseil.io/resources/swe-book/html/ch09.html — embasa: benefícios (correção, compreensão, consistência, propriedade, conhecimento, histórico), um revisor por padrão, resposta em até 24 horas úteis, mudanças pequenas (cerca de 200 linhas), automação de verificações, tipos de revisão.
- Karl Wiegers, *Peer Reviews in Software: A Practical Guide*, sumário e descrição (editora; capítulos 3, 4, 12) — https://www.informit.com/store/peer-reviews-in-software-a-practical-guide-9780201734850 — embasa: espectro de formalidade (inspeção, revisão em equipe, walkthrough, programação em par, deskcheck, passaround, ad hoc), etapas e papéis da inspeção, revisão assíncrona e distribuída, código gerado. Conteúdo do livro não aberto além do sumário: o texto dos capítulos é citado por conhecimento consolidado; as regras sobre inspeção formal se apoiam também nas fontes abertas abaixo.

**Artigos/papers**

- Caitlin Sadowski et al., *Modern Code Review: A Case Study at Google*, ICSE-SEIP 2018 — https://sback.it/publications/icse2018seip.pdf — embasa: educação, normas, controle de acesso e prevenção de acidentes como expectativas; tamanho mediano de mudança; latência mediana abaixo de 4 horas; menos de 25% das mudanças com mais de um revisor e mais de 80% com no máximo uma rodada de comentários; tom e poder como fontes de atrito; difusão de conhecimento.
- Alberto Bacchelli, Christian Bird, *Expectations, Outcomes, and Challenges of Modern Code Review*, ICSE 2013 — https://web.eecs.umich.edu/~weimerw/2018-481/readings/codereview.pdf — embasa: achar defeitos como motivação principal mas resultado parcial; transferência de conhecimento, melhoria de código e alternativas; compreensão como atividade central.
- Peter Rigby, Christian Bird, *Convergent Contemporary Software Peer Review Practices*, ESEC/FSE 2013 — https://users.ece.utexas.edu/~miryung/teaching/EE379K-Spring2014/Papers/Paper%204.pdf — embasa: práticas convergentes (revisão leve, antes da integração, rápida, frequente, mudanças pequenas, dois revisores), ampliação de 66% a 150% do conhecimento de arquivos.
- Shane McIntosh, Yasutaka Kamei, Bram Adams, Ahmed Hassan, *The Impact of Code Review Coverage and Code Review Participation on Software Quality*, MSR 2014 — https://rebels.cs.uwaterloo.ca/papers/msr2014_mcintosh.pdf — embasa: baixa cobertura e baixa participação associadas a mais defeitos pós-lançamento; cobertura isolada não basta.
- Duma et al., *These Aren't the Reviews You're Looking For: How Humans Review AI-Generated Pull Requests*, EASE 2026 — https://arxiv.org/pdf/2605.02273 — embasa: maioria dos PRs gerados por agentes sem revisão, revisão dominada por agentes e direcionamento, métricas de revisão como indicador enganoso de supervisão.
- *The Impact of Large Language Models (LLMs) on Code Review Process*, arXiv 2508.11034 — https://arxiv.org/html/2508.11034v1 — embasa: tempo mediano de merge menor em PRs assistidos por modelo, ausência de medição de qualidade, risco de dependência excessiva, uso recomendado em cenários definidos.

**Blogs**

- SmartBear, *Best Practices for Code Review* (estudo com equipe de grande fabricante de rede) — https://smartbear.com/learn/code-review/best-practices-for-peer-code-review/ — embasa: 200 a 400 linhas por revisão, menos de 500 linhas por hora, sessões de até 60 a 90 minutos, anotação pelo autor, checklist, métricas fora da avaliação individual, revisão leve com menos de 20% do tempo da formal. Fonte patrocinada por fornecedor de ferramenta.
- Birgitta Böckeler, Nina Siessegger, *On Pair Programming* — https://martinfowler.com/articles/on-pair-programming.html — embasa: estilos de par, benefícios, limites de exaustão, por que revisão não substitui o par e o híbrido par por padrão com PR para exceções.

**Sites/guias de referência**

- Google Engineering Practices, *Code Review Developer Guide* (reviewer: padrão, o que olhar, velocidade, comentários) — https://google.github.io/eng-practices/review/reviewer/standard.html, https://google.github.io/eng-practices/review/reviewer/looking-for.html, https://google.github.io/eng-practices/review/reviewer/speed.html, https://google.github.io/eng-practices/review/reviewer/comments.html — embasa: padrão de melhoria da saúde do código, ordem do que revisar, resposta em um dia útil, rótulo de severidade, escalada de conflito.
- Google Engineering Practices, *Small CLs* — https://google.github.io/eng-practices/review/developer/small-cls.html — embasa: tamanho, estratégias de divisão, separação de refatoração, testes junto com o código.
- Conventional Comments — https://conventionalcomments.org/ — embasa: formato de comentário com rótulo, decoração (bloqueante, não bloqueante) e assunto.
