---
assunto: decisoes-e-documentacao
topico: antipadroes-e-criterios-de-escolha-em-decisoes-e-documentacao
resumo: "Síntese transversal: antipadrões de decisão, documentação, dependência e débito; escolha entre RFC, ADR, documento e diagrama; calibragem do rigor por contexto; checklist consolidado de revisão de decisão."
quando_ler: "ao revisar uma decisão técnica, ao definir quanto processo e documentação um time deve adotar, ou ao perceber que o processo de decisão está pesado ou leve demais"
relacionados: [decisoes-e-documentacao/01-fundamentos-de-decisoes-arquiteturais, decisoes-e-documentacao/02-processo-de-decisao-e-governanca-de-arquitetura, decisoes-e-documentacao/03-registros-de-decisao-de-arquitetura, decisoes-e-documentacao/04-fundamentos-de-documentacao-de-arquitetura, decisoes-e-documentacao/05-modelo-c-quatro-de-diagramas, decisoes-e-documentacao/07-documentacao-viva-e-docs-como-codigo, decisoes-e-documentacao/11-debito-tecnico-conceito-e-taxonomia, decisoes-e-documentacao/12-gestao-de-debito-tecnico, decisoes-e-documentacao/13-avaliacao-e-selecao-de-tecnologia, decisoes-e-documentacao/14-criterios-de-escolha-de-dependencias, decisoes-e-documentacao/16-licencas-de-codigo-aberto, decisoes-e-documentacao/17-construir-comprar-ou-adotar, decisoes-e-documentacao/18-dependencia-de-fornecedor-e-estrategia-de-saida]
---
# Antipadrões e critérios de escolha em decisões e documentação

Este tópico consolida o assunto. Não repete o detalhe de cada prática: aponta para o tópico que a explica. Serve para dois usos: (1) reconhecer cedo os erros recorrentes; (2) calibrar quanto processo, registro, diagrama e verificação automática adotar em cada contexto.

## Conceitos

**Antipadrão** é uma solução recorrente que parece razoável no momento e produz consequências ruins. Todo antipadrão tem um **sinal observável** (o que se vê cedo) e uma **correção** (o que fazer). Os antipadrões deste tópico caem em quatro famílias: decisão, documentação, dependência/fornecedor e débito.

**Arquitetura como o que importa.** Decisões arquiteturais são as difíceis de mudar depois ou as que o time gostaria de acertar cedo (ver [01](./01-fundamentos-de-decisoes-arquiteturais.md)). Isso define onde gastar rigor: o esforço de decidir, registrar e verificar deve ser proporcional ao **custo de reverter** e ao **alcance** da decisão, não à sua novidade ou ao seu interesse técnico.

**Processo proporcional.** Todo mecanismo de decisão e documentação tem custo contínuo (tempo de escrita, revisão, manutenção, atraso). Só se justifica se reduzir um risco maior que esse custo. Processo pesado demais e leve demais são falhas simétricas: o primeiro atrasa e é contornado; o segundo produz decisões sem memória, sem alternativas e sem dono.

**Orçamento de novidade.** Um time tem capacidade limitada para assumir risco, dificuldade e criatividade. Cada tecnologia nova consome parte desse orçamento e traz custo de manutenção indefinido, com problemas desconhecidos maiores que os de tecnologias maduras. Gaste o orçamento onde a novidade gera vantagem competitiva e use tecnologia comprovada no resto.

**Mínimo suficiente.** A documentação deve cobrir o que o código e a infraestrutura não mostram: contexto, restrições, decisões e razões, operação. O que se obtém do código não deve ser duplicado em prosa.

**Os três erros recorrentes de decisão** (sequência observada em equipes): o arquiteto adia ou evita decidir por medo de errar; ao decidir, não registra a razão, e a mesma discussão volta repetidamente; ao registrar de forma informal, a decisão se perde em canais efêmeros e ninguém a executa. Os três se curam com decisão dentro de prazo, registro durável com razão técnica e de negócio, e comunicação a quem implementa.

## Regras

### Decisão

1. **DEVE** registrar pelo menos duas alternativas reais, com critérios e trade-offs, para toda decisão significativa. Porque: decisão sem alternativa é preferência pessoal ou moda, e não pode ser revista por quem chega depois.
2. **DEVE** decidir no último momento responsável: cedo o bastante para não bloquear o trabalho, tarde o bastante para ter informação. Porque: decisão irreversível tomada cedo demais trava o time em premissas ainda não validadas; adiar sem prazo gera paralisia.
3. **DEVE** classificar cada decisão por reversibilidade e alcance antes de escolher o rigor. Porque: decisão barata de reverter deve ser tomada rápido e por quem está perto do problema; só as caras de reverter justificam análise ampla.
4. **DEVE** dar prazo e dono a cada decisão pendente, com critério explícito de "bom o suficiente". Porque: sem prazo, a análise se estende indefinidamente.
5. **DEVE** registrar o motivo de cada decisão (técnico e de negócio) em local durável e versionado. Porque: sem razão registrada a mesma discussão reaparece a cada mudança de pessoa.
6. **DEVE** comunicar a decisão a quem a implementa e a quem é afetado, e verificar que foi entendida. Porque: decisão perdida em mensagens individuais não é executada.
7. **DEVE** envolver quem implementa na decisão e manter quem decide em contato com o código. Porque: decisões tomadas por quem não programa há anos ignoram restrições reais e não são adotadas.
8. **DEVE** definir condição de reabertura (fato novo que invalida uma premissa) e tratar decisão aceita como válida até lá. Porque: reabertura sem critério consome o time; ausência de reabertura mantém decisões obsoletas.
9. **DEVERIA** tomar menos decisões centralizadas e mais critérios e restrições que o time aplica sozinho. Porque: o arquiteto tem mais efeito definindo o espaço de escolha do que decidindo cada caso, e a complexidade excessiva costuma refletir a incapacidade da organização de decidir.
10. **EVITAR** justificar escolha por currículo, popularidade ou o que "empresas grandes usam". Porque: o critério correto é o problema, a restrição e a capacidade do time de operar a solução.

### Documentação

11. **DEVE** documentar o que o código não mostra: contexto do sistema, fronteiras, decisões e razões, requisitos de qualidade, operação. Porque: documentar o óbvio gera custo de manutenção sem informação nova.
12. **DEVE** manter a documentação junto ao código, versionada, com dono e revisão no mesmo fluxo da mudança. Porque: documento fora do fluxo de mudança apodrece (ver [07](./07-documentacao-viva-e-docs-como-codigo.md)).
13. **DEVE** definir público e pergunta que cada documento ou diagrama responde. Porque: artefato sem público nem pergunta vira inventário.
14. **DEVE** dar a todo diagrama título, tipo (contexto, contêiner, sequência, implantação), legenda de notação, rótulo em cada elemento e relação com verbo e tecnologia ou protocolo, quando relevante. Porque: caixas com só um nome e setas sem rótulo são lidas de formas diferentes por cada pessoa (ver [05](./05-modelo-c-quatro-de-diagramas.md)).
15. **DEVE** garantir que ao menos duas pessoas consigam explicar cada decisão e cada componente crítico, e que o conhecimento esteja escrito. Porque: conhecimento só na cabeça de uma pessoa é risco de continuidade.
16. **DEVERIA** automatizar o que pode ser verificado (links, geração de diagrama a partir de modelo, regras de dependência) e deixar a prosa só para o que exige julgamento. Porque: verificação manual de consistência não se sustenta.
17. **DEVERIA** podar documentação: arquivar o obsoleto, marcar o que está em dúvida e remover o duplicado. Porque: documento errado é pior que documento ausente, pois engana leitores humanos e agentes de IA.
18. **EVITAR** documento extenso escrito uma vez e nunca atualizado, e EVITAR diagramas com detalhe de implementação que mudam toda semana. Porque: o custo de manutenção supera o valor e a confiança do leitor se perde.

### Dependência e fornecedor

19. **DEVE** aplicar critérios explícitos (necessidade, maturidade, manutenção, licença, segurança, custo de saída) antes de adotar dependência relevante (ver [14](./14-criterios-de-escolha-de-dependencias.md)). Porque: adoção sem critério acumula risco que só aparece em incidente ou auditoria.
20. **DEVE** verificar a licença antes de incorporar a dependência, não na auditoria (ver [16](./16-licencas-de-codigo-aberto.md)). Porque: descobrir incompatibilidade depois da integração custa substituição ou reescrita.
21. **DEVE** manter todo serviço remoto de terceiro atrás da fronteira do fornecedor, criar interface substituível só com segundo provedor concreto ou probabilidade de troca registrada, e registrar a estratégia de saída das dependências críticas (ver [18](./18-dependencia-de-fornecedor-e-estrategia-de-saida.md)). Porque: o custo de sair deve ser conhecido antes de ficar caro.
22. **EVITAR** abstrair tudo "para não ter lock-in". Porque: toda abstração tem custo e esconde recursos úteis; dependência de baixo risco, de baixo custo de troca ou de grande valor deve ter seus recursos usados por inteiro, atrás da fronteira do fornecedor quando for serviço remoto. O lock-in é aceitável quando o custo de sair, ponderado pela probabilidade de sair, é menor que o ganho.

### Débito

23. **DEVE** distinguir débito deliberado e prudente (escolha consciente com retorno e plano de pagamento) de bagunça (ver [11](./11-debito-tecnico-conceito-e-taxonomia.md)). Porque: chamar tudo de débito dilui o termo e impede priorizar.
24. **DEVE** tornar o débito visível: listar item, causa, custo contínuo (juros) e gatilho de pagamento, em backlog único (ver [12](./12-gestao-de-debito-tecnico.md)). Porque: débito invisível não entra em planejamento nem em conversa com o negócio.
25. **DEVE** pagar o débito de forma incremental, junto de mudanças de valor, e manter o sistema funcionando durante a evolução. Porque: reescrita total descarta conhecimento embutido (correções de casos reais), atrasa entregas e frequentemente repete os erros antigos.
26. **EVITAR** reescrita total como resposta a código "feio". Porque: ler código é mais difícil que escrever, o que cria a ilusão de que refazer é mais fácil. Reescrita só quando a base for irrecuperável e houver estratégia de substituição gradual por fachada.

### Calibragem

27. **DEVE** definir o conjunto mínimo de práticas pelo contexto (time, estágio, criticidade, regulação) e revisá-lo quando o contexto mudar. Porque: o mesmo processo é excesso para um protótipo e insuficiente para um sistema regulado.
28. **DEVE** medir sinais de processo pesado e leve (ver Decisões) pelo menos a cada trimestre ou a cada mudança grande de time. Porque: o desvio é gradual e raramente percebido de dentro.

## Decisões

### Qual instrumento usar

| Se a necessidade é | Faça | Senão |
|---|---|---|
| Registrar uma decisão tomada, com contexto, alternativas e consequências | Registro de decisão (ADR), curto, imutável, versionado com o código (ver [03](./03-registros-de-decisao-de-arquitetura.md)) | Se foi trivial e reversível em horas, basta a mensagem de mudança ou a descrição do pedido de revisão |
| Colher opinião de várias pessoas antes de decidir uma mudança ampla (várias equipes, contrato público, difícil de reverter) | Proposta com comentários (RFC) com prazo, dono e critério de encerramento; ao final, um ADR registra o resultado | Se só uma equipe é afetada, discussão curta e ADR direto |
| Dar visão geral e permanente do sistema a quem chega (contexto, restrições, qualidade, operação) | Documento de arquitetura curto, mantido junto ao código | Se o sistema é pequeno, um arquivo de leitura inicial com contexto e decisões principais |
| Explicar estrutura (quem fala com quem, fronteiras) | Diagrama de contexto e de contêineres (ver [05](./05-modelo-c-quatro-de-diagramas.md)) | Se for fluxo temporal, diagrama de sequência; se for infraestrutura, de implantação (ver [06](./06-diagramas-complementares-e-diagramas-como-codigo.md)) |
| Explicar detalhe de código | O próprio código, nomes e testes | Diagrama de código só se gerado automaticamente |
| Garantir que a decisão continue válida | Verificação automática (regra de dependência, teste de arquitetura) (ver [09](./09-fitness-functions.md)) | Se a regra não é automatizável, item de checklist de revisão |
| Registrar um débito assumido | Item em backlog de débito com juros e gatilho (ver [12](./12-gestao-de-debito-tecnico.md)) | Se a decisão é estrutural, ADR com consequência negativa explícita e referência ao item |
| Escolher dependência ou fornecedor relevante | Avaliação por critérios + ADR com alternativas, licença e estratégia de saída | Se baixo impacto e fácil de trocar, escolha da equipe sem ritual |

### Calibragem por contexto

| Dimensão | Time pequeno / produto novo | Time médio / produto estabelecido | Alta criticidade ou regulado |
|---|---|---|---|
| Decisão | Quem implementa decide; conversa curta; ADR só para o difícil de reverter | Critérios e restrições compartilhados; RFC para mudanças que cruzam equipes | Aprovação registrada, revisão independente, rastreabilidade de requisito a decisão |
| Registro | ADRs de 1 página, um por decisão significativa, no repositório | ADRs com índice, status e substituição entre registros; revisão no mesmo fluxo do código | ADRs obrigatórios para temas de segurança, dados e conformidade; retenção e trilha de auditoria |
| Diagramas | Contexto + contêineres; quadro ou texto versionado | Acrescentar implantação e sequências dos fluxos críticos; diagramas como código | Conjunto completo e verificado contra o sistema real; revisão periódica |
| Documento de arquitetura | Um arquivo curto | Documento por seções, com dono por seção | Documento formal aprovado por perfil, com versões datadas |
| Verificação automática | Lint, testes, verificação de licença e de vulnerabilidade na integração contínua | Acrescentar regras de dependência entre módulos e checagem de links e diagramas | Acrescentar rastreabilidade, política como código, evidência arquivada |
| Débito | Lista curta, revisada a cada ciclo | Backlog com juros, orçamento fixo de capacidade | Débito com risco regulatório tratado como defeito |
| Dependências | Preferir tecnologia comprovada, poucas peças | Catálogo de tecnologias aprovadas, ciclo de atualização | Inventário de componentes, avaliação formal de fornecedor, plano de saída |

> Nota (posição minoritária): parte da prática ágil defende documentação mínima e quase nenhum registro formal, confiando no código e em conversas. A posição dominante nas fontes consultadas é que o código é a verdade, mas não toda a verdade: contexto, razões e restrições não estão no código, e um conjunto mínimo (contexto, contêineres, implantação, registros de decisão) vale o custo.

> Nota (posição minoritária): há quem defenda adiar toda abstração contra lock-in até o dia da troca. A posição dominante é ponderar: criar interface substituível para o que é caro de trocar e tem alta probabilidade de troca; nos demais casos basta a fronteira do fornecedor.

### Perguntas de revisão por situação

| Se | Faça | Senão |
|---|---|---|
| A decisão é reversível em dias e afeta uma equipe | Aprovar sem reunião; registrar em uma linha | Subir para ADR |
| É difícil de reverter ou afeta contrato externo | RFC + ADR + plano de reversão ou estratégia de saída | Decisão pequena, só ADR |
| Há prazo para decidir e falta informação | Definir experimento limitado (protótipo, prova de conceito) com critério de sucesso e data | Decidir com o que há e registrar a premissa a validar |
| A discussão passou do prazo | O dono decide pelos critérios acordados; registrar divergência | Estender só se um fato novo e específico for esperado |
| Surge questionamento de decisão aceita | Verificar se houve fato novo contra uma premissa; se sim, novo ADR que substitui o antigo | Se não, remeter ao registro existente |

### Sinais de processo pesado ou leve demais

| Processo pesado demais | Processo leve demais |
|---|---|
| Decisões simples esperam reunião ou aprovação semanal | Ninguém sabe por que o sistema foi feito assim |
| Pessoas decidem e depois escrevem o registro para cumprir o rito | A mesma discussão reaparece a cada novo integrante |
| Documentos com seções vazias ou copiadas | Decisões em mensagens individuais e reuniões sem ata |
| Registro maior que a decisão; ninguém lê | Tecnologia nova entra por preferência individual |
| Contorno do processo (decisões em "bastidores") | Dependências e licenças descobertas em incidente ou auditoria |
| Lead time de decisão cresce a cada trimestre | Mudanças quebram premissas que ninguém conhecia |

Ação: no pesado, cortar etapas até restar o que reduz risco real, delegar decisões reversíveis e reduzir o modelo do registro; no leve, introduzir um mecanismo por vez (primeiro registro de decisões, depois critérios de dependência, depois verificação automática).

## Checklist

**Ao planejar**

- [ ] Defini o conjunto mínimo de práticas conforme tamanho do time, estágio, criticidade e regulação.
- [ ] Cada decisão pendente tem dono, prazo e critério de "bom o suficiente".
- [ ] Classifiquei cada decisão por reversibilidade e alcance e escolhi o instrumento (ADR, RFC, só conversa).
- [ ] Defini onde fica cada documento (junto ao código) e quem o mantém.
- [ ] Defini público e pergunta de cada diagrama e documento.
- [ ] Reservei orçamento de capacidade recorrente para pagar débito.
- [ ] Listei as peças de tecnologia nova e justifiquei por que cada uma vale o custo de operar.

**Ao revisar uma decisão (perguntas obrigatórias)**

- [ ] Qual problema e quais requisitos de qualidade motivam a decisão? Estão medidos?
- [ ] Quais alternativas reais foram avaliadas, incluindo "não fazer nada" e "usar o que já existe"?
- [ ] Quais critérios foram usados e qual o peso de cada um? Foram definidos antes de olhar as opções?
- [ ] Qual o custo de reverter, quanto tempo leva e quem arca?
- [ ] Qual o alcance (equipes, contratos, dados afetados)?
- [ ] Que premissas sustentam a decisão e como detectamos que deixaram de valer?
- [ ] O que acontece se a escolha estiver errada? Existe experimento, plano de reversão ou estratégia de saída?
- [ ] Quem opera isso? O time tem competência e capacidade? Qual o custo de operação e de manutenção ao longo do tempo?
- [ ] Qual o impacto em segurança, privacidade, desempenho, custo, observabilidade e conformidade?
- [ ] Licenças, termos e riscos jurídicos foram verificados?
- [ ] A decisão consome orçamento de novidade? Resolve-se com algo já adotado?
- [ ] Quem implementa participou? Quem é afetado foi informado?
- [ ] Que débito a decisão cria, com qual juros e gatilho de pagamento?
- [ ] Onde ficará registrada (ADR com contexto, alternativas, consequências) e qual decisão anterior ela substitui?
- [ ] Como será verificada ao longo do tempo (regra automática, revisão)?
- [ ] Qual a condição que reabre a decisão?
- [ ] A motivação é o problema, e não currículo, moda ou preferência pessoal?

**Ao revisar documentação**

- [ ] Cada documento e diagrama tem público, pergunta, dono e data da última verificação.
- [ ] Diagramas têm título, tipo, legenda e relações rotuladas; um leitor novo os interpreta sem explicação oral.
- [ ] Nada duplica o que o código já diz; nada contradiz o código.
- [ ] Existe pelo menos um caminho de leitura inicial que leva do contexto às decisões.
- [ ] Conhecimento crítico não depende de uma só pessoa.
- [ ] Documentos obsoletos foram arquivados ou marcados.

**Ao revisar dependências e débito**

- [ ] Toda dependência relevante tem critério de adoção, licença verificada e custo de saída conhecido.
- [ ] A abstração contra lock-in é proporcional ao risco, não universal.
- [ ] Todo débito deliberado está visível, com juros e gatilho; nenhum débito foi aceito por omissão.
- [ ] Não há proposta de reescrita total sem estratégia de substituição gradual.

## Antipadrões

### Decisão

| Sinal observável | Correção |
|---|---|
| Escolha justificada por "todo mundo usa", palestra recente ou interesse de aprendizado individual (arquitetura guiada por moda ou currículo) | Exigir problema, requisitos e critérios antes da solução; perguntar o que se faria com tecnologia já dominada; gastar orçamento de novidade só onde há vantagem |
| Registro só com a opção escolhida, sem alternativas e sem consequências negativas | Exigir mínimo de duas alternativas reais e consequências explícitas, inclusive as ruins |
| Decisão adiada por medo de errar; reuniões sucessivas sem conclusão (paralisia por análise) | Prazo, dono, critério de "bom o suficiente"; decidir com experimento limitado; separar reversível de irreversível |
| Decisões tomadas por quem não programa nem acompanha o código; diagramas e padrões que o time ignora (arquiteto em torre de marfim) | Arquiteto integrado ao time, com participação em código e revisão; foco em critérios e restrições, não em ditar cada escolha |
| Escolha de tecnologia, esquema ou contrato fixada antes de haver requisito ou uso real (irreversível cedo demais) | Adiar até o último momento responsável; começar pela opção mais barata de reverter; isolar a escolha |
| A mesma discussão reaparece sempre que a equipe muda (sem memória) | Registro durável da razão; consultar o registro antes de reabrir |
| Decisão aceita é questionada em todo ciclo sem fato novo (reabertura infinita) | Definir condição de reabertura; novo registro só com premissa invalidada |
| Decisão circula em mensagens e nunca vira ação | Registro único comunicado e verificado; responsável pela implementação |
| Decisão por comitê, sem dono, com concessões que agradam a todos e não resolvem | Um dono decisor, com consulta formal; divergências registradas |
| Decisão por hierarquia ou voz mais alta | Critérios explícitos aplicados a todas as opções |

### Documentação

| Sinal observável | Correção |
|---|---|
| Documento extenso escrito no início e nunca mais tocado (escrito uma vez e abandonado) | Documentação junto ao código, no fluxo de revisão; dono; verificação de data; poda periódica |
| Diagrama com caixas de nome só e setas sem rótulo; cada pessoa lê diferente (ambiguidade) | Título, tipo, legenda, descrição curta por elemento, relações com verbo e protocolo |
| Um único diagrama com tudo: componentes, classes, rede, dados | Separar por nível de abstração e por público; um diagrama, uma pergunta |
| Diagramas e texto ao nível de classe e campo (excesso de detalhe), obsoletos em uma semana | Documentar o que não está no código; gerar automaticamente o que é detalhe |
| Ausência total de documentação sob o argumento de "o código basta" | Conjunto mínimo: contexto, contêineres, implantação, decisões e razões, operação |
| Só uma pessoa sabe como o sistema funciona; ninguém consegue assumir | Escrita obrigatória do conhecimento crítico, rodízio, revisão cruzada |
| Documentos antigos e contraditórios competem com os atuais e confundem humanos e agentes | Marcar obsoleto, arquivar, manter fonte única de verdade por assunto |
| Templates longos preenchidos por obrigação, com seções vazias | Modelo curto; excluir seção sem conteúdo; avaliar uso real |
| Documentação separada em ferramenta fora do fluxo de mudança | Mover para o repositório; verificar na integração contínua |

### Dependência e fornecedor

| Sinal observável | Correção |
|---|---|
| Biblioteca ou serviço adicionado por conveniência, sem avaliação de manutenção, segurança ou saída (adoção sem critério) | Critérios mínimos e registro curto; revisão de dependências novas |
| Camadas de abstração "para trocar fornecedor um dia" sobre tudo, com recursos úteis desperdiçados (medo exagerado de lock-in) | Ponderar probabilidade e custo de saída; interface substituível só para o caro e provável, fronteira do fornecedor no resto; documentar saída |
| Dependência crítica sem plano de saída, sem alternativa conhecida e com preço ou termos mutáveis | Estratégia de saída registrada; exportação de dados testada |
| Licença só verificada em auditoria ou em due diligence (ignorar licenças) | Verificação na integração contínua e na entrada de dependência; política de licenças |
| Muitas tecnologias equivalentes (vários bancos, várias linguagens, várias filas) sem dono | Catálogo reduzido; retirada planejada da tecnologia substituída |
| Dependências nunca atualizadas até a versão sem suporte | Ciclo regular de atualização, automação (ver [15](./15-ciclo-de-vida-e-atualizacao-de-dependencias.md)) |
| Construir internamente o que é comum e fornecido por solução madura | Aplicar análise construir × comprar × adotar (ver [17](./17-construir-comprar-ou-adotar.md)) |

### Débito

| Sinal observável | Correção |
|---|---|
| Todo item "desagradável" é chamado de débito; backlog gigante e sem prioridade (tudo vira débito) | Exigir custo contínuo e gatilho; separar bug, preferência e débito |
| Débito conhecido só pelo time, sem registro, sem valor estimado (débito invisível) | Registro central com juros e dono; apresentar ao negócio em termos de risco e velocidade |
| Débito assumido deliberadamente sem plano nem data de revisão | Registrar como consequência da decisão, com gatilho de pagamento |
| Proposta de parar tudo e refazer o sistema do zero (grande reescrita) | Evolução incremental; fachada em torno da parte ruim, substituição gradual; manter o sistema em uso; reescrever só módulos delimitados |
| Pagamento de débito só quando há "tempo sobrando" | Orçamento recorrente de capacidade, vinculado à área que está mudando |
| Sistema que cresce por remendos e ninguém consegue descrever a estrutura (bola de lama) | Isolar o código descartável, refatorar continuamente, contenção por fachada e reabilitação gradual |

## Exemplo agnóstico

Revisão de uma decisão proposta, aplicando o checklist e escolhendo o instrumento.

```text
PROPOSTA: adotar novo armazenamento de documentos para o módulo de pedidos

1. Classificar
   reversibilidade = difícil (migração de dados, dois anos de histórico)
   alcance        = 3 equipes, 1 contrato de integração
   => instrumento: RFC com prazo de 5 dias úteis + ADR no fim

2. Revisão (perguntas obrigatórias)
   problema/requisito : p95 de consulta de pedido < 200 ms, hoje 900 ms (medido)
   alternativas       : (a) índice + particionamento no armazenamento atual
                        (b) cache de leitura
                        (c) novo armazenamento
                        (d) não fazer nada
   critérios (pesos antes de olhar opções): resolve o requisito 40, custo de
        operação 25, competência do time 20, custo de saída 15
   orçamento de novidade: (c) é a 2ª peça nova do ano => exige justificativa
   resultado da análise: (a)+(b) atendem o requisito, custo de operação ~0
   premissa a validar: volume < 5x em 12 meses (gatilho de reabertura:
        p95 > 400 ms após (a)+(b), ou volume > 5x)

3. Decisão
   dono: líder técnica do módulo; prazo: sexta
   escolha: (a)+(b); (c) rejeitada, registrada com razão
   consequência negativa: complexidade de invalidação de cache (débito
        deliberado, item D-17, gatilho: 3 incidentes de dado defasado)
   verificação automática: teste de carga no pipeline com limite de p95

4. Registro (ADR, 1 página)
   título, status=aceito, contexto, alternativas e por que rejeitadas,
   decisão, consequências (+ e -), condição de reabertura, substitui: nenhum

5. Comunicação
   publicar o ADR; avisar as 3 equipes; abrir tarefas de implementação
```

Documentação mínima correspondente (time médio): diagrama de contexto e de contêineres atualizados no mesmo pedido de mudança; ADR no repositório; item D-17 no backlog de débito.

## Referências

**Livros**

- Mark Richards e Neal Ford, *Fundamentals of Software Architecture*, capítulo sobre decisões de arquitetura (antipadrões Covering Your Assets, Groundhog Day, Email-Driven Architecture) (não aberto: citado por conhecimento consolidado) — embasa: a sequência de antipadrões de decisão (evitar decidir, decisão sem razão registrada, decisão perdida em canais informais); confirmado também por outras fontes abertas (registro de decisões em https://adr.github.io e razão registrada em Fowler).
- Philippe Kruchten, Robert Nord e Ipek Ozkaya, *Managing Technical Debt: Reducing Friction in Software Development* — https://www.sei.cmu.edu/library/managing-technical-debt-reducing-friction-in-software-development/ — embasa: tornar o débito visível, listar itens e custos, estratégias eliminar/reduzir/mitigar, gestão como prática contínua.
- William Brown, Raphael Malveau, Hays McCormick e Thomas Mowbray, *AntiPatterns: Refactoring Software, Architectures, and Projects in Crisis* (não aberto: citado por conhecimento consolidado) — embasa: o formato sinal-correção dos antipadrões e a família de antipadrões de gerência e arquitetura (paralisia por análise, projeto por comitê); a regra de evitar decisão por comitê e a paralisia é sustentada também por Hohpe e Fowler (abertos).

**Artigos/papers**

- Brian Foote e Joseph Yoder, *Big Ball of Mud* — http://www.laputan.org/mud/ — embasa: causas de arquitetura desordenada (prazo, visibilidade, mudança, incentivos), contenção por fachada, código descartável, crescimento por partes e reconstrução.
- Martin Fowler, *Who Needs an Architect?* — https://martinfowler.com/ieeeSoftware/whoNeedsArchitect.pdf (aberto, conteúdo não extraível do PDF; ideias confirmadas na página https://martinfowler.com/architecture/) — embasa: arquiteto integrado à programação e à equipe contra o isolamento.
- Martin Fowler, *Technical Debt Quadrant* — https://martinfowler.com/bliki/TechnicalDebtQuadrant.html — embasa: débito prudente versus imprudente, deliberado versus inadvertido; bagunça como débito imprudente.

**Blogs**

- Dan McKinley, *Choose Boring Technology* — https://boringtechnology.club/ — embasa: orçamento de novidade, custo de manutenção de tecnologia nova, preferência por conjunto pequeno de ferramentas maduras, plano de desativação da peça substituída.
- Joel Spolsky, *Things You Should Never Do, Part I* — https://www.joelonsoftware.com/2000/04/06/things-you-should-never-do-part-i/ — embasa: riscos da grande reescrita, valor do código acumulado, alternativa incremental.
- Gregor Hohpe, *The Architect Elevator* — https://architectelevator.com/ — embasa: arquiteto entre estratégia e implementação, menos decisões com mais impacto, complexidade como sintoma de incapacidade de decidir.
- Simon Brown, *A minimal approach to software architecture documentation* — https://dev.to/simonbrown/a-minimal-approach-to-software-architecture-documentation-4k6k — embasa: conjunto mínimo de documentação (contexto, contêineres, implantação, texto leve, ADRs), documentação junto ao código, documentar o que o código não mostra.

**Sites/guias de referência**

- Architectural Decision Records — https://adr.github.io — embasa: ADR como registro de uma decisão com justificativa, trade-offs e consequências; log de decisões; aplicação a decisões arquiteturalmente significativas.
- Martin Fowler, *Architecture* — https://martinfowler.com/architecture/ — embasa: arquitetura como o que é importante e difícil de mudar; arquiteto que programa.
- C4 model, *Diagrams* — https://c4model.com/diagrams — embasa: diagramas em níveis para públicos distintos; contexto e contêineres bastam para a maioria dos times.
