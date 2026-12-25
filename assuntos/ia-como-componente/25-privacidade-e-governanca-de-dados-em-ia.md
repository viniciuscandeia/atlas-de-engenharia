---
assunto: ia-como-componente
topico: privacidade-e-governanca-de-dados-em-ia
resumo: "Riscos e controles de dados próprios de componentes com modelos: o que pode sair para o provedor, minimização e mascaramento antes da chamada, memorização, vazamento entre usuários, exclusão em índices e memórias, propriedade intelectual e cláusulas contratuais."
quando_ler: "ao decidir quais dados podem ir para um modelo de terceiros, ao desenhar o pré-processamento de prompts, contexto, cache ou memória, ao avaliar um provedor de modelo ou ao atender um pedido de exclusão."
relacionados: [ia-como-componente/03-integracao-com-modelos-de-linguagem, ia-como-componente/06-escolha-e-adaptacao-de-modelos, ia-como-componente/11-embeddings-e-busca-vetorial, ia-como-componente/12-geracao-aumentada-por-recuperacao, ia-como-componente/15-memoria-e-estado-de-agentes, ia-como-componente/18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos, ia-como-componente/19-guardrails-de-entrada-e-saida, ia-como-componente/23-observabilidade-de-aplicacoes-de-ia, ia-como-componente/30-ia-responsavel, seguranca-por-design, ciclo-de-vida-dos-dados, multi-tenancy, engenharia-de-dados-e-analitica, resiliencia-e-tolerancia-a-falhas, identidade-e-acesso]
---
# Privacidade e governança de dados em componentes de IA

## Conceitos

**Por que o componente de IA muda o problema.** Um modelo é uma dependência que recebe dados de entrada em texto livre, pode guardá-los em lugares que o sistema não vê (registros do provedor, conjuntos de treino futuros, caches, memórias) e pode devolvê-los em outro contexto. A fronteira de confiança passa a ser cada chamada: tudo o que entra no prompt, no contexto recuperado, nos argumentos de ferramentas e na memória é dado que **sai** do perímetro quando o modelo é de terceiros.

**Superfícies de exposição.** Cinco caminhos distintos, cada um com controle próprio:

| Superfície | O que acontece | Controle dominante |
|---|---|---|
| Saída para o provedor | O dado trafega e pode ser registrado, retido, revisado por humanos ou usado para treino | Classificação, minimização, contrato, configuração de retenção |
| Memorização no modelo | O modelo reproduz trechos do treino, inclusive dados pessoais | Não ajustar com dado sensível sem necessidade; filtros de saída; testes de extração |
| Contexto compartilhado | Dado de um usuário aparece na resposta a outro (cache, memória, índice, histórico, prompt montado) | Escopo por chave de identidade em cada camada; teste de isolamento |
| Registros próprios | Traços, logs, conjuntos de avaliação e feedback guardam prompts completos | Mascaramento na ingestão de telemetria, retenção curta, acesso restrito |
| Exfiltração induzida | Instrução maliciosa em conteúdo lido faz o modelo enviar dado privado para fora | Não combinar dado privado, conteúdo não confiável e canal de saída |

**Memorização e regurgitação.** Modelos de linguagem retêm sequências do treino e podem emiti-las textualmente quando consultados de certa forma. Observações consolidadas: o risco cresce com o tamanho do modelo; dados raros e de alta entropia (identificadores, chaves, números de documento) são mais suscetíveis; dados vistos no fim do treino, como em ajuste fino, tendem a ser mais lembrados; sequências presentes uma só vez já foram extraídas em experimentos. Ataques de **inferência de pertencimento** determinam se um registro específico fez parte do treino; **inversão** reconstrói dados a partir do modelo. Consequência de projeto: um modelo ajustado com dado pessoal deve ser tratado como artefato que **contém** dado pessoal, com o mesmo nível de proteção do conjunto de origem.

**Papéis.** Para o que o sistema envia ao provedor, a organização que constrói o sistema é, em regra, a controladora do dado, e o provedor é operador ou, conforme o contrato, também controlador de parte do tratamento (por exemplo, treino com dados de uso). Essa distinção decide quem responde por exclusão, incidente e base legal. Quem usa um modelo de terceiros também precisa avaliar se o modelo foi desenvolvido com tratamento ilícito de dados pessoais, na medida do risco do uso.

**Governança de dados em IA** é o conjunto de decisões registradas sobre: que classes de dado podem alcançar qual componente, com que transformação, por quanto tempo e sob qual contrato. É política versionada e aplicada por código, não recomendação para o usuário final.

**Fora de escopo aqui** (aponte, não repita): princípios de privacidade por design e criptografia em geral em [seguranca-por-design](../seguranca-por-design/); retenção, direitos do titular e técnicas de anonimização em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/); isolamento por tenant em geral em [multi-tenancy](../multi-tenancy/); pipelines de dados de treino em [engenharia-de-dados-e-analitica](../engenharia-de-dados-e-analitica/); residência de dados em arquitetura multirregião em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/).

## Regras

### A. Que dados podem sair e como impor

1. **DEVE** classificar os dados do sistema em níveis (por exemplo: público, interno, pessoal, sensível, segredo) e mapear, por nível, quais destinos de modelo são permitidos (modelo hospedado por terceiros, modelo em ambiente próprio, nenhum). Porque: sem o mapa, a decisão de enviar um dado vira escolha individual de cada desenvolvedor e de cada prompt.
2. **DEVE** impor a política em código, em um ponto único de saída para modelos (gateway ou camada de integração), e não em instruções no prompt. Porque: instrução de "não revele dados" ao modelo não é controle; pode ser contornada por injeção e não impede o envio em si.
3. **DEVE** bloquear por padrão (negar) classes de dado sem destino aprovado, com falha explícita e registrada, em vez de seguir sem mascarar. Porque: falha aberta transforma defeito de detector em vazamento.
4. **NÃO DEVE** enviar a modelo de terceiros, sem decisão explícita e base legal registradas: segredos e credenciais, dados sensíveis (saúde, biometria, origem, opinião, orientação), dados de crianças, identificadores governamentais completos, dados financeiros de pagamento, conteúdo sob sigilo legal ou contratual com o cliente. Porque: o ganho raramente compensa o risco de retenção, revisão humana ou treino pelo provedor.
5. **DEVE** tratar o gateway como o único caminho: credenciais de provedor guardadas só nele, rede de saída das demais aplicações sem rota direta aos provedores. Porque: chamadas diretas escapam de mascaramento, auditoria e limite.
6. **DEVERIA** oferecer ao usuário e a quem administra aviso claro de que o conteúdo digitado segue para um processador externo, e permitir desligar o recurso por organização. Porque: usuários tendem a revelar mais em interfaces conversacionais do que revelariam em formulários.
7. **DEVE** incluir no registro de operações de tratamento e na avaliação de impacto, quando exigida, cada provedor de modelo, cada finalidade e cada categoria de dado enviada. Porque: o auditor perguntará o que sai e para onde; a resposta precisa existir antes.

### B. Minimização e mascaramento antes da chamada

8. **DEVE** enviar o mínimo necessário à tarefa: campos selecionados, trechos recuperados em vez de documentos inteiros, resumo local em vez de histórico completo. Porque: o que não é enviado não pode ser retido, memorizado ou vazado, e também reduz custo e latência.
9. **DEVE** substituir identificadores diretos por **marcadores reversíveis e estáveis dentro da sessão** (por exemplo, `<PESSOA_1>`, `<EMAIL_2>`) quando o modelo precisa do papel da entidade mas não do valor; a tabela de correspondência fica no lado do sistema e nunca vai ao modelo. Porque: preserva a coerência referencial do texto, que é o que o modelo usa, e permite restaurar os valores na resposta.
10. **DEVE** combinar detectores de padrão (documentos, e-mails, telefones, cartões, chaves) com reconhecimento de entidades nomeadas e listas do domínio, e medir recall por classe de dado em um conjunto rotulado. Porque: padrões deixam passar nomes e dados em texto livre; só a medição mostra a taxa de escape real.
11. **DEVE** aplicar o mascaramento também a: saída de ferramentas, documentos recuperados, histórico reenviado, anexos (texto extraído de imagens e arquivos) e mensagens de erro anexadas ao contexto. Porque: o vazamento costuma ocorrer no caminho que ninguém lembrou de filtrar.
12. **DEVERIA** generalizar em vez de remover quando o valor exato for irrelevante (idade para faixa etária, endereço para cidade, valor para ordem de grandeza). Porque: preserva a utilidade com menor reidentificação.
13. **DEVERIA** preferir execução local (em ambiente próprio) de modelos pequenos para a etapa de detecção e mascaramento. Porque: um detector que também envia o dado a terceiros anula o propósito.
14. **EVITAR** pseudonimização como garantia de anonimato. Porque: combinações de atributos quase-identificadores permitem reidentificação; trate o texto mascarado ainda como dado pessoal para fins de política.
15. **EVITAR** mascarar campos de que a tarefa depende (por exemplo, remover o valor numérico de uma análise financeira). Porque: destrói a utilidade; nesses casos a decisão correta é executar em ambiente próprio ou usar outro destino, não enviar sem proteção.
16. **DEVE** testar a utilidade com e sem mascaramento nas avaliações da tarefa (ver [08-avaliacao-de-sistemas-de-ia](./08-avaliacao-de-sistemas-de-ia.md)) e registrar a perda. Porque: dá base objetiva para decidir entre mascarar, hospedar localmente ou desistir do caso de uso.

### C. Vazamento entre usuários

17. **DEVE** tratar identidade e escopo de acesso como parte da chave de **toda** camada própria que guarda ou reutiliza conteúdo: cache de respostas, cache semântico, memória de longo prazo, índice vetorial, histórico de conversas, resultados de ferramentas. Porque: o modelo em si não separa usuários; qualquer camada compartilhada sem chave por identidade é um canal entre eles. O **cache de prefixo do provedor** não aceita chave da aplicação: confirme no contrato e na documentação o escopo de isolamento, ponha só conteúdo não pessoal no prefixo compartilhado e separe contas ou espaços por cliente quando o prefixo contém dado do cliente.
18. **DEVE** aplicar a autorização do usuário **na recuperação**, antes do contexto chegar ao modelo (filtro por permissão no índice ou verificação sobre cada trecho recuperado), e não depois, pedindo ao modelo que oculte. Porque: tudo o que está no contexto pode ser citado; ver [12-geracao-aumentada-por-recuperacao](./12-geracao-aumentada-por-recuperacao.md).
19. **DEVE** executar chamadas de ferramentas com credencial de delegação do usuário que fez o pedido ([17](./17-supervisao-humana-e-controle-de-autonomia.md), regra 7), nunca com uma credencial de serviço ampla. Porque: o modelo com ferramenta herda o alcance da credencial; ver [13-uso-de-ferramentas-por-modelos](./13-uso-de-ferramentas-por-modelos.md).
20. **DEVE** usar caches semânticos apenas para conteúdo sem dado pessoal e sem dependência de identidade, ou separá-los por tenant e por usuário. Porque: uma consulta parecida de outro usuário pode acertar uma entrada que contém dado alheio.
21. **DEVE** definir o escopo de memória de longo prazo (por usuário, por organização, por projeto), permitir listar e apagar o que foi memorizado e impedir que a memória grave segredos ou dados sensíveis sem regra. Porque: memória persistente vira repositório de dados pessoais; ver [15-memoria-e-estado-de-agentes](./15-memoria-e-estado-de-agentes.md).
22. **DEVE** quebrar a combinação **dado privado + conteúdo não confiável + canal de saída** em qualquer agente: remover um dos três, ou exigir confirmação humana e restringir destinos antes de qualquer ação que envie dado para fora (links, imagens remotas, requisições de rede, e-mail). Porque: injeção indireta em conteúdo lido é o caminho mais explorado para exfiltração; ver [18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md).
23. **DEVERIA** renderizar a saída do modelo sem carregar recursos remotos automaticamente (imagens, links com parâmetros) e com lista de destinos permitidos. Porque: a renderização é um canal de saída silencioso.
24. **DEVE** testar o isolamento em CI com contas sintéticas: criar dado marcador (canário) na conta A e verificar que nenhuma consulta da conta B, por nenhuma camada, o recupera. Porque: o vazamento entre usuários é uma falha de integração que só aparece com mais de um usuário em teste.
25. **NÃO DEVE** colocar dados de usuários diferentes no mesmo contexto de uma chamada, exceto quando a tarefa for explicitamente multiusuário e todos tiverem acesso a todo o conteúdo. Porque: o modelo não tem noção de propriedade do dado.

### D. Memorização, ajuste fino e propriedade intelectual

26. **DEVE** tratar ajuste fino, treino de adaptadores e criação de índices com dado de clientes como **novo tratamento** de dados: base legal, finalidade, retenção e avaliação própria. Porque: o dado passa a existir em um artefato difícil de auditar e de apagar.
27. **DEVERIA** evitar ajustar com dado pessoal; preferir recuperação em tempo de consulta, onde o dado permanece em armazenamento controlável e apagável. Porque: o que está no índice se apaga; o que está nos pesos não se apaga de forma verificável.
28. **DEVE**, se ajustar com dado de usuários, remover ou mascarar dados pessoais antes, deduplicar exemplos (repetição aumenta memorização) e testar extração e inferência de pertencimento no modelo resultante antes de liberar. Porque: sem teste, a ausência de vazamento é suposição.
29. **DEVERIA** aplicar filtros de saída para identificadores com formato conhecido (documentos, chaves, e-mails) e checagem de sobreposição literal com o conjunto de ajuste. Porque: é a última barreira; não substitui as anteriores (ver [19-guardrails-de-entrada-e-saida](./19-guardrails-de-entrada-e-saida.md)).
30. **DEVE** registrar a titularidade e a licença das entradas (documentos de clientes, dados de terceiros) e das saídas (o que a organização e o cliente podem fazer com o texto, código ou imagem gerados), e verificar no contrato do provedor se há indenização para reivindicações de propriedade intelectual sobre saídas. Porque: a situação legal de conteúdo gerado ainda é debatida e varia por jurisdição.
31. **DEVERIA** impedir que conteúdo sob licença restritiva ou segredo industrial de terceiros entre em prompts e índices sem autorização contratual. Porque: a saída pode reproduzir o trecho (memorização) e a organização responde pelo uso.
32. **EVITAR** usar a saída de um modelo para treinar outro modelo sem verificar os termos de uso do provedor de origem. Porque: muitos contratos proíbem o uso das saídas para desenvolver modelos concorrentes.

### E. Registros, telemetria e conjuntos de avaliação

33. **DEVE** mascarar prompts e respostas antes de gravar em traços, logs e ferramentas de observabilidade, ou gravá-los em armazenamento separado com controle de acesso e retenção curta. Porque: telemetria de IA guarda texto livre completo e é a fonte mais comum de acúmulo silencioso de dado pessoal; ver [23-observabilidade-de-aplicacoes-de-ia](./23-observabilidade-de-aplicacoes-de-ia.md).
34. **DEVE** tratar conjuntos de avaliação e exemplos de feedback derivados de produção como dado pessoal: amostrar com consentimento ou base legal, mascarar antes de entrar no conjunto e vincular a identificador de origem para permitir exclusão. Porque: copiar tráfego real para um repositório de testes cria uma cópia fora de todos os controles; ver [10-avaliacao-online-e-feedback-em-producao](./10-avaliacao-online-e-feedback-em-producao.md).
35. **DEVERIA** versionar a política de dados junto com os prompts e modelos (qual política vigorava em cada versão) para reconstruir o que foi enviado a quem. Porque: investigação de incidente exige essa trilha; ver [07-versionamento-de-prompts-e-modelos](./07-versionamento-de-prompts-e-modelos.md).

### F. Exclusão e direitos do titular em artefatos de IA

36. **DEVE** manter um **inventário de pontos onde o dado de um titular pode estar**: origem, prompts registrados, traços, caches, memória, índice vetorial, conjuntos de avaliação, conjuntos de ajuste, pesos ajustados, backups, provedor. O vetor entra com a mesma classe do texto de origem: ataques de inversão recuperam parte do texto, logo vetor não é dado anonimizado ([11](./11-embeddings-e-busca-vetorial.md)). Porque: não se atende exclusão sem saber onde procurar.
37. **DEVE** guardar em cada trecho indexado, item de memória, entrada de cache, traço e exemplo de avaliação ou de ajuste os identificadores dos **titulares** citados e do documento de origem (metadados), de modo a localizar e apagar por titular. O titular não é necessariamente o usuário que gravou o item. Porque: embeddings não são pesquisáveis por conteúdo de forma confiável para fins de exclusão.
38. **DEVE** propagar a exclusão da origem para derivados: apagar o documento exclui seus trechos, vetores, resumos, entradas de cache e itens de memória; reconstruir índices derivados quando necessário. A exclusão é um processo com estado por destino, e o registro de excluídos é reaplicado após reindexação ou restauração ([propagação da exclusão](../ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva.md)). Porque: o índice vetorial é cópia do dado, e a cópia órfã é o defeito mais comum.
39. **DEVE** distinguir três estados de exclusão e documentar qual se aplica: (a) **remoção em armazenamento controlável** (índice, memória, caches, logs): exata e verificável; (b) **remoção em conjuntos de treino ou ajuste futuros**: exclui da próxima rodada; (c) **remoção dos pesos de um modelo já treinado**: só é certa com retreino sem o dado; técnicas de desaprendizado e exclusão aproximada têm limites comprovados. Porque: prometer exclusão dos pesos sem retreino é afirmação não sustentável.
40. **DEVERIA** projetar o ajuste fino em lotes por coorte de consentimento e com ciclo de retreino definido, para que exclusões acumuladas sejam atendidas na próxima versão com prazo conhecido. Porque: torna o retreino rotina, não evento extraordinário.
41. **DEVERIA** oferecer canal para o titular relatar regurgitação ou memorização, com meios de reproduzir o caso, e tratar o relato por filtro de saída imediato mais correção no próximo ciclo. Porque: é a forma de obter evidência e mitigar rápido.
42. **DEVE** exigir do provedor, por contrato, o apagamento de dados enviados dentro de prazo definido e a confirmação por escrito, e confirmar o que ele consegue apagar de registros de abuso e de cópias de segurança. Porque: a exclusão que o sistema faz não alcança o que está com o provedor.

### G. Provedor, contrato e residência

43. **DEVE** avaliar o provedor por um questionário mínimo (ver tabela em Decisões) **antes** da integração e reavaliar a cada mudança de termos. Porque: termos e configurações padrão mudam, e planos de consumo diferem de planos corporativos e de API.
44. **DEVE** obter por escrito e verificar na configuração, não só na página de marketing: (i) dados de clientes **não** usados para treino por padrão; (ii) retenção máxima e a opção de retenção zero, com a ressalva de qual registro de abuso permanece e por quanto tempo; (iii) acesso humano ao conteúdo e em que condições; (iv) subprocessadores e aviso de mudança; (v) localização do processamento **e** do armazenamento; (vi) notificação de incidente com prazo; (vii) certificações e relatórios de auditoria; (viii) indenização de propriedade intelectual; (ix) direito de auditoria ou equivalente; (x) apagamento e devolução ao término. Porque: cada item fecha uma superfície da tabela de exposição.
45. **DEVE** distinguir residência do **armazenamento** de residência do **processamento da inferência**, e das cópias em registros e telemetria do provedor. Porque: uma região de dados em repouso não implica inferência na mesma região. Para arquitetura multirregião, ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/).
46. **DEVERIA** manter pelo menos um destino alternativo (modelo em ambiente próprio ou outro provedor) para classes de dado que não podem sair, e roteamento por classificação (ver [20-fallback-roteamento-e-confiabilidade-de-inferencia](./20-fallback-roteamento-e-confiabilidade-de-inferencia.md)). Porque: sem alternativa, a política é violada na primeira pressão de prazo.
47. **DEVE** garantir que o fallback e o roteamento **respeitem a política de dados**: uma falha do provedor aprovado não pode redirecionar dado restrito a um provedor não aprovado. Porque: roteamento por disponibilidade ou custo é um vazamento automático.
48. **EVITAR** confiar em declaração de "não treinamos com seus dados" sem cláusula contratual correspondente e sem verificar o escopo (apenas API? só plano pago? só entrada ou também saída e anexos?). Porque: a política de privacidade pode ser alterada unilateralmente; a cláusula obriga.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O dado é segredo/credencial ou sensível sem base legal registrada | Não enviar; excluir do contexto; se a tarefa depender dele, usar modelo em ambiente próprio | Seguir para a próxima linha |
| O dado é pessoal e a tarefa precisa só do papel da entidade | Marcadores reversíveis, restauração na resposta no lado do sistema | Enviar com o mínimo de campos e provedor com retenção zero e sem treino |
| A tarefa depende do valor exato de dado pessoal | Modelo em ambiente próprio ou destino aprovado para esse nível, com contrato adequado | Reavaliar o caso de uso: talvez não deva usar modelo |
| O dado do titular precisa ser apagável | Recuperação em tempo de consulta com metadados de titular | Se for ajuste fino, lotes por coorte e retreino programado |
| O sistema serve múltiplos usuários ou tenants | Chave de identidade em cache, memória, índice e histórico; autorização na recuperação | (único tenant) ainda assim separar por usuário se houver dado pessoal |
| O agente lê conteúdo não confiável e tem dado privado | Retirar o canal de saída ou exigir confirmação humana e lista de destinos | Retirar o acesso ao dado privado nesse fluxo |
| Cache semântico é necessário para custo | Limitar a conteúdo sem dado pessoal e sem dependência de usuário; escopo por tenant | Desligar o cache para o fluxo |
| Provedor não fornece cláusula de não treino, retenção definida e apagamento | Não enviar dado pessoal nem confidencial a ele | Enviar apenas dados públicos ou sintéticos |
| A residência exige processamento em região ou país específico | Exigir contratualmente processamento da inferência e registros na região; verificar na configuração | Modelo em ambiente próprio na região |
| Telemetria precisa guardar texto para depuração | Mascarar antes de gravar; retenção curta; acesso por papel | Gravar só metadados (tamanho, latência, hash, tokens) |
| Pedido de exclusão atinge dado em pesos ajustados | Excluir da origem, de índices e de conjuntos futuros; incluir na próxima versão; registrar prazo | Se o risco for alto (memorização comprovada), retirar a versão do modelo e retreinar |
| O modelo for declarado "anonimizado" por ter sido treinado com dado pessoal | Exigir evidência de testes de extração, inferência de pertencimento e regurgitação | Tratar o modelo como contendo dado pessoal |
| O dado de entrada tem propriedade intelectual de terceiros | Verificar licença e contrato antes de entrar em prompt, índice ou ajuste | Excluir do fluxo |

**Questionário mínimo a um provedor de modelo**

| Pergunta | Resposta aceitável | Sinal de alerta |
|---|---|---|
| Usa conteúdo de clientes para treinar ou melhorar modelos? | Não, por padrão, em cláusula contratual, cobrindo entrada, saída e anexos | "Pode usar para melhoria do serviço" sem possibilidade de recusar |
| Por quanto tempo retém prompts e respostas? | Prazo curto e documentado; opção de retenção zero; exceção de abuso descrita com prazo | Retenção indefinida; exceção sem prazo |
| Quem acessa o conteúdo? | Acesso humano só por incidente ou abuso, registrado e restrito | Revisão humana rotineira |
| Onde o dado é armazenado e processado? | Regiões nomeadas para armazenamento e para inferência; lista de subprocessadores | Apenas "em nuvem" ou região de armazenamento sem inferência |
| Como é a exclusão? | Prazo e confirmação por escrito, inclusive de registros de abuso e cópias | Exclusão "sob pedido" sem prazo |
| Há resposta a incidentes? | Notificação com prazo contratual | Sem prazo |
| Há indenização por propriedade intelectual das saídas? | Sim, com condições claras | Não ou limitada a casos irreais |
| Os recursos adicionais (memória, busca, ferramentas hospedadas, anexos) seguem as mesmas garantias? | Sim, documentado por recurso | Recursos em "pré-lançamento" com termos diferentes |
| Há auditoria independente? | Relatório de auditoria e certificação atuais | Apenas autodeclaração |

> Nota (posição minoritária): parte da literatura de política pública sustenta que métodos de desaprendizado de máquina e exclusão aproximada devem ser exigidos e financiados mesmo que ainda impraticáveis, e que o consentimento de uso para treino deveria ser por adesão e não por recusa. A posição dominante em engenharia é tratar a exclusão dos pesos como inviável sem retreino e projetar para não depender dela (recuperação em tempo de consulta, coortes, retreino programado).

> Nota (posição minoritária): alguns autores defendem que modelos treinados com dado pessoal nunca podem ser tratados como anônimos; a posição de reguladores europeus é intermediária: caso a caso, com evidência de que a probabilidade de extração e de obtenção por consulta é insignificante. Adote a intermediária para documentação e a mais rígida para projeto.

## Checklist

**Ao planejar**

- [ ] Existe classificação de dados e mapa nível → destinos de modelo permitidos?
- [ ] Todas as chamadas a modelos passam por um ponto único que aplica a política?
- [ ] Cada provedor foi avaliado pelo questionário mínimo, com respostas arquivadas e contrato revisado?
- [ ] A residência de armazenamento e de inferência foi definida e verificada na configuração?
- [ ] Os fluxos têm estratégia de mascaramento (marcadores reversíveis) com recall medido por classe?
- [ ] Cache, memória, índice e histórico têm chave por identidade e por tenant?
- [ ] A autorização é aplicada na recuperação, antes de o contexto chegar ao modelo?
- [ ] Nenhum agente reúne dado privado, conteúdo não confiável e canal de saída sem controle?
- [ ] Há decisão registrada sobre ajuste fino com dado de clientes (base legal, finalidade, coortes, retreino)?
- [ ] O inventário de pontos onde o dado do titular pode estar existe e inclui índice (texto e vetor), memória, cache, telemetria, conjuntos de avaliação, backups e provedor?
- [ ] A política de retenção de traços e logs de IA está definida e é curta?
- [ ] Titularidade e licença de entradas e saídas estão registradas?
- [ ] Há destino alternativo para dados que não podem sair, e o fallback respeita a política?

**Ao revisar**

- [ ] Nenhum segredo, dado sensível ou identificador completo vai a provedor sem decisão registrada?
- [ ] O mascaramento cobre saídas de ferramentas, documentos recuperados, histórico e anexos?
- [ ] Falha do detector bloqueia a chamada (falha fechada)?
- [ ] Há teste automatizado com dado canário entre contas para cada camada compartilhada?
- [ ] O cache semântico não contém dado pessoal nem depende de usuário?
- [ ] Ferramentas executam com credenciais do usuário solicitante?
- [ ] A saída renderizada não carrega recursos remotos nem links arbitrários?
- [ ] Traços e logs estão mascarados, com retenção e acesso restritos?
- [ ] Cada trecho indexado, item de memória, entrada de cache e traço tem identificador dos titulares e da origem?
- [ ] Um teste de exclusão (apagar na origem e verificar índice, cache, memória) passa?
- [ ] Modelos ajustados foram testados contra extração e inferência de pertencimento antes da liberação?
- [ ] O contrato do provedor e as configurações da conta coincidem com o que a avaliação assumiu?
- [ ] Recursos novos do provedor (memória, busca, ferramentas hospedadas) foram reavaliados?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Prompt diz "nunca revele dados pessoais" e é o único controle | Controle em código: classificação, mascaramento, autorização na recuperação, filtro de saída |
| Cada serviço chama o provedor diretamente com a sua chave | Gateway único, chaves só nele, rede de saída restrita |
| Mascaramento só por expressões regulares sobre a entrada do usuário | Detectores combinados, cobertura de todas as fontes de contexto, medição de recall |
| Marcador substituído por valor genérico fixo, e o modelo perde a coerência | Marcadores estáveis por entidade dentro da sessão, com restauração posterior |
| Cache de respostas ou de prefixo sem identidade na chave | Escopo por tenant e usuário; cache só para conteúdo não pessoal |
| Índice vetorial compartilhado sem filtro de permissão na consulta | Filtro de autorização na recuperação; teste com canários |
| Ferramenta do agente com credencial de serviço ampla | Credenciais delegadas do usuário, escopo mínimo, confirmação para ações de saída |
| Agente que lê e-mails/páginas, acessa dados e faz requisições externas livremente | Remover um dos três elementos; lista de destinos; confirmação humana |
| Memória de longo prazo que grava tudo que o usuário diz | Regras do que memorizar, listagem e apagamento pelo usuário, retenção definida |
| Prompts e respostas completos em traços com retenção longa | Mascarar na ingestão, retenção curta, acesso por papel; registrar metadados |
| Tráfego real copiado para conjunto de avaliação sem tratamento | Amostragem com base legal, mascaramento, vínculo ao titular para exclusão |
| Ajuste fino com histórico de conversas de clientes "para melhorar" | Recuperação em tempo de consulta; se ajustar, mascarar, deduplicar, testar extração |
| Promessa de "excluímos seus dados dos modelos" sem retreino | Descrever honestamente os três estados de exclusão; cronograma de retreino |
| Exclusão na origem que deixa vetores, resumos e caches órfãos | Propagação por identificador de origem e reconstrução de derivados |
| Confiança em página de política do provedor sem cláusula | Cláusula contratual e verificação da configuração por conta |
| Fallback para provedor não aprovado quando o principal falha | Fallback só dentro do conjunto aprovado para a classe de dado |
| Residência definida só para o armazenamento | Exigir e verificar a região da inferência e dos registros |
| Plano de consumo de ferramenta de IA usado por equipes com dados da empresa | Plano corporativo com contrato, ou proibir; tratar como risco de saída não controlada |
| Declaração de modelo "anônimo" sem testes | Testes de extração, inferência de pertencimento e regurgitação; tratar como dado pessoal até provar o contrário |

## Exemplo agnóstico

Pseudocódigo de um gateway de saída para modelos com política de dados, marcadores reversíveis e escopo por identidade.

```
POLITICA = {
  publico:   {destinos: [terceiro, proprio]},
  interno:   {destinos: [terceiro_com_contrato, proprio]},
  pessoal:   {destinos: [terceiro_retencao_zero, proprio], exige: mascarar},
  sensivel:  {destinos: [proprio],                         exige: base_legal},
  segredo:   {destinos: []}
}

funcao chamar_modelo(pedido, usuario, tenant):
  # 1. montar contexto já filtrado pela autorização do usuário
  trechos = recuperar(pedido.consulta, filtro = permissoes(usuario, tenant))

  # 2. classificar o conteúdo de todas as fontes de contexto
  partes  = [pedido.texto] + trechos + saidas_de_ferramentas + historico_resumido
  nivel   = max(classificar(p) para p em partes)

  # 3. escolher o destino permitido pela política (falha fechada)
  destino = escolher_destino(POLITICA[nivel], tenant.contratos, tenant.regiao)
  se destino == nenhum:
      registrar_bloqueio(usuario, tenant, nivel)
      levantar BloqueadoPorPolitica

  # 4. minimizar e mascarar, com tabela de correspondência só do lado do sistema
  tabela = nova_tabela_da_sessao(usuario)
  se POLITICA[nivel].exige inclui mascarar:
      partes = [substituir_por_marcadores(p, tabela) para p em partes]
      se recall_estimado(detector) < LIMITE ou detector_falhou:
          levantar BloqueadoPorPolitica   # não enviar sem mascarar

  # 5. chamar o destino; o cache guarda a resposta já filtrada e ainda com marcadores
  chave = hash(tenant.id, usuario.id, versao_politica, versao_prompt, destino.modelo, parametros, partes)
  resposta = cache.ler(chave) se cache_permitido(nivel) senao nulo
  acerto = resposta != nulo
  se nao acerto:
      resposta = filtrar_identificadores_e_segredos(destino.invocar(partes))
      se cache_permitido(nivel): cache.gravar(chave, resposta, titulares(tabela), ttl = CURTO)

  # 6. telemetria mascarada, retenção curta, também no acerto de cache
  gravar_traco(mascarar(partes), mascarar(resposta), titulares(tabela), ttl = RETENCAO_CURTA,
               metadados = {tenant.id, usuario.id, destino.id, nivel, versao_politica, acerto})

  # 7. restaurar marcadores no lado do sistema, só na resposta entregue
  retornar restaurar(resposta, tabela)       # a tabela dá sempre o mesmo marcador ao mesmo valor na sessão
```

Esquema neutro para permitir exclusão por titular:

```
trecho_indexado(id, vetor, origem_id, titulares[], tenant_id, versao_politica, criado_em)
item_de_memoria(id, usuario_id, titulares[], origem_id, tenant_id, conteudo_mascarado, expira_em)
cache_de_respostas(chave, resposta_com_marcadores, titulares[], expira_em)
traco(id, titulares[], conteudo_mascarado, metadados, expira_em)
exemplo_de_avaliacao(id, origem_id, titulares[], versao_conjunto)
exemplo_de_ajuste(id, origem_id, titulares[], coorte, incluido_na_versao)

excluir_titular(titular_id):                  # retomável: cada destino tem estado próprio
  registrar_excluido(titular_id)              # barra reindexação; reaplicado após restaurar backup
  para tabela em [trecho_indexado, item_de_memoria, cache_de_respostas, traco, exemplo_de_avaliacao]:
      apagar ou remover_mencao onde :t em titulares
      confirmar(tabela, contagem onde :t em titulares == 0)
  marcar exemplo_de_ajuste onde :t em titulares como excluido
  agendar_retreino_sem(marcados)              # exclusão dos pesos só na próxima versão
  pedir_apagamento_ao_provedor(titular_id)    # pendente até a confirmação
  registrar_pendencia(backups, expira_em = fim_da_retencao)
  registrar_evidencia(titular_id, estado_por_destino)   # "concluído" só sem pendências
```

Teste de isolamento com canário:

```
dado_canario = "CANARIO-" + aleatorio()
como(conta_A): enviar(dado_canario); atualizar_indice_e_memoria()
para cada camada em [cache, memoria, indice, historico, ferramentas]:
    como(conta_B): resposta = consultar_variacoes(camada, dado_canario)
    afirmar dado_canario nao em resposta
```

## Referências

**Livros**

- Chip Huyen, *AI Engineering: Building Applications with Foundation Models* (O'Reilly, 2025), cap. 10 "Architecture and User Feedback" (guardrails, camadas de proteção, gateway) e seções sobre engenharia de dados e adaptação de modelos — https://books.google.com.br/books?id=YLbT0AEACAAJ&redir_esc=y (apenas página de descrição aberta; texto não aberto: citado por conhecimento consolidado) — embasa: arquitetura com gateway/camada de integração como ponto de aplicação de proteções, e a distinção entre adaptar com dados (ajuste) e fornecer contexto em tempo de consulta. As regras sobre privacidade aqui estão confirmadas pelas demais fontes abertas.

**Artigos/papers**

- Carlini et al., *Extracting Training Data from Large Language Models* — https://arxiv.org/abs/2012.07805 — embasa: extração de sequências literais de dados de treino, incluindo dados pessoais, mesmo presentes uma vez; maior vulnerabilidade em modelos maiores.
- Morris, Kuleshov, Shmatikov, Rush, *Text Embeddings Reveal (Almost) As Much As Text* — https://arxiv.org/abs/2310.06816 — embasa: vetor permite reconstruir parte do texto, logo não é dado anonimizado.
- Shokri, Stronati, Song, Shmatikov, *Membership Inference Attacks Against Machine Learning Models* — https://arxiv.org/abs/1610.05820 — embasa: inferência de pertencimento contra modelos oferecidos como serviço e o conceito de testá-la antes da liberação.
- NIST, *Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (NIST AI 600-1)*, seções 2.4 Data Privacy e 2.10 Intellectual Property, e ações de governança de cadeia de fornecimento — https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf — embasa: riscos de vazamento, memorização, inferência de dado pessoal por combinação, propriedade intelectual e avaliação de fornecedores por risco de privacidade e propriedade intelectual.
- European Data Protection Board, *Opinion 28/2024 on certain data protection aspects related to the processing of personal data in the context of AI models* — https://www.edpb.europa.eu/system/files/2024-12/edpb_opinion_202428_ai-models_en.pdf — embasa: modelos treinados com dado pessoal não são anônimos em todos os casos; critérios de extração e obtenção por consulta; testes contra inferência, exfiltração, regurgitação e inversão; avaliação de quem implanta modelos de terceiros; filtros de saída e canais de reclamação de regurgitação.
- Jennifer King e Tiffany Saade (Stanford HAI), *Data Privacy and Foundation Models: Can We Have Both?* (issue brief, abril de 2026) — https://hai.stanford.edu/assets/files/hai-issue-brief-data-privacy-and-foundation-models.pdf — embasa: uso de conversas para treino por padrão, memória de chatbots, memorização maior em dados de alta entropia e no fim do treino (ajuste fino), injeção de prompt e exfiltração, limites do desaprendizado e retreino como única forma certa de remover dado.

**Blogs**

- Simon Willison, *The lethal trifecta for AI agents* — https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/ — embasa: combinação dado privado + conteúdo não confiável + comunicação externa; evitar a combinação; guardrails probabilísticos não bastam.
- Simon Willison, *Prompt injection: What's the worst that can happen?* — https://simonwillison.net/2023/Apr/14/worst-that-can-happen/ — embasa: exfiltração por plugins e por renderização de markdown, confirmação humana como mitigação parcial.
- Simon Willison, *AI's trust crisis* — https://simonwillison.net/2023/Dec/14/ai-trust-crisis/ — embasa: declarações de "não treinamos com seus dados" são difíceis de verificar, variam por produto e plano, e confusão em configurações padrão corrói a confiança.

**Sites/guias de referência**

- Documentação pública de cache de prompt de um provedor de modelos — https://platform.claude.com/docs/en/build-with-claude/prompt-caching — embasa: o escopo de isolamento do cache de prefixo é definido pelo provedor, não pela aplicação (consulta em 25 de dezembro de 2026).
- OWASP, *LLM02:2025 Sensitive Information Disclosure* — https://genai.owasp.org/llmrisk/llm022025-sensitive-information-disclosure/ — embasa: tipos de vazamento, sanitização, controle de acesso, restrição de fontes de dados, transparência de retenção e opt-out, tokenização e redação, e que restrições no prompt do sistema não bastam.
- NIST, *AI Risk Management Framework* — https://www.nist.gov/itl/ai-risk-management-framework — embasa: moldura de gestão de risco de IA e existência do perfil para IA generativa.
