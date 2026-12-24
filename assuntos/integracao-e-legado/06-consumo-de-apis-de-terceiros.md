---
assunto: integracao-e-legado
topico: consumo-de-apis-de-terceiros
resumo: "Como projetar o lado cliente de uma API que o sistema não controla: gateway próprio, leitura tolerante do contrato, respeito a quotas, resultado desconhecido, ciclo de vida de credenciais, mudanças do fornecedor e registro de chamadas."
quando_ler: "ao integrar o sistema com uma API externa que executa operações com efeito colateral (pagamento, emissão, cadastro, envio), ou ao revisar uma integração existente que falha, duplica operações ou estoura limites do fornecedor"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/04-camada-anticorrupcao, integracao-e-legado/07-sandbox-e-testes-de-integracoes-com-terceiros, integracao-e-legado/08-indisponibilidade-de-terceiros, integracao-e-legado/09-consumo-de-webhooks-de-terceiros, integracao-e-legado/10-polling-e-sincronizacao-incremental, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/17-dependencia-de-fornecedores-e-multiplos-provedores, integracao-e-legado/18-operacao-e-observabilidade-de-integracoes, apis-e-contratos, resiliencia-e-tolerancia-a-falhas, seguranca-por-design, identidade-e-acesso, observabilidade-e-operacao]
---
# Consumo de APIs de terceiros

## Conceitos

**API de terceiro** é uma interface remota cujo contrato, ciclo de releases, capacidade, disponibilidade e comportamento real pertencem a outra organização. O consumidor não pode corrigi-la, não vê seu estado interno e só descobre mudanças quando elas o atingem. Todo ponto de chamada é um *ponto de integração*: qualquer chamada remota pode travar, demorar, falhar de forma parcial, devolver dados inesperados ou mudar de semântica sem aviso. A confiabilidade do sistema que consome nunca excede a das dependências que ele exige para operar (inversão de SLA).

Seis ideias organizam o tópico:

1. **Gateway (adaptador) próprio.** Um objeto ou módulo que encapsula todo o acesso ao sistema externo e expõe ao restante do sistema uma interface na linguagem do domínio local. Mudanças do fornecedor ficam restritas à implementação do gateway. É o ponto único onde vivem autenticação, serialização, mapeamento de erros, quotas e registro. Quando o fornecedor tem modelo conceitual muito diferente do seu, o gateway cresce até virar camada anticorrupção (ver [Camada anticorrupção](./04-camada-anticorrupcao.md)).
2. **Leitor tolerante.** O consumidor extrai somente os campos de que precisa, ignora o restante, faz o mínimo de suposições sobre a estrutura e concentra a leitura do payload em um único ponto. Campo novo, ordem diferente ou enumeração com valor adicional não podem derrubar o cliente.
3. **Resultado em três estados.** Toda operação com efeito colateral termina em *sucesso confirmado*, *falha confirmada* ou *desconhecido* (o pedido pode ter chegado, ter sido executado, ou não). Tempo esgotado, conexão fechada e erro interno do servidor produzem "desconhecido", nunca "falhou". O estado desconhecido só se resolve com informação nova: repetição segura da mesma operação ou consulta de estado.
4. **Orçamento do fornecedor.** Quotas por unidade de tempo, limites de concorrência, tamanho de página, janelas de consulta e cotas mensais de leitura são restrições do contrato. O consumidor as modela como recurso escasso e compartilhado por todo o sistema, não como erro eventual.
5. **Vida útil.** Credenciais expiram, são rotacionadas e revogadas. Versões de API são aposentadas. Campos são descontinuados. O consumidor planeja essas datas como parte da operação.
6. **Evidência.** Cada chamada externa precisa deixar rastro suficiente para diagnóstico, suporte do fornecedor, auditoria e disputa de cobrança ou resultado, sem registrar dados sigilosos em claro.

O que este tópico **não** cobre, e onde está: desenho das próprias APIs, contrato de limitação de taxa e mecanismo de chaves de idempotência em [apis-e-contratos](../apis-e-contratos/); conceito de idempotência, tempos limite, retentativas, disjuntor e algoritmos de limitação em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/); armazenamento de segredos em [seguranca-por-design](../seguranca-por-design/); fluxos de autenticação e autorização em [identidade-e-acesso](../identidade-e-acesso/); sandbox e testes em [Sandbox e testes de integrações com terceiros](./07-sandbox-e-testes-de-integracoes-com-terceiros.md); indisponibilidade em [Indisponibilidade e degradação de terceiros](./08-indisponibilidade-de-terceiros.md).

## Regras

### Isolamento

1. **DEVE** concentrar todo acesso a cada fornecedor em um gateway próprio, com interface expressa em termos do domínio local. Porque: sem esse ponto único, tipos, nomes e erros do fornecedor vazam para o domínio e qualquer mudança externa vira alteração espalhada.
2. **DEVE** impedir que tipos, códigos de erro, enumerações e identificadores do fornecedor cruzem a fronteira do gateway sem tradução. Porque: o que cruza vira dependência permanente do domínio no modelo do fornecedor.
3. **DEVE** definir a interface do gateway pela necessidade do domínio (o que o sistema quer pedir e saber), não pelo espelho dos endpoints do fornecedor. Porque: espelhar endpoints transfere o acoplamento em vez de removê-lo.
4. **DEVERIA** declarar a interface do gateway separada da implementação, para simular o gateway em testes e concentrar a mudança em um ponto. Porque: viabiliza testes sem rede e localiza uma troca futura, sem prometer substituição entre provedores, que exige interface neutra validada com dois (ver [Dependência de fornecedores e múltiplos provedores](./17-dependencia-de-fornecedores-e-multiplos-provedores.md)).
5. **EVITAR** SDK do fornecedor espalhado pelo código de domínio. Porque: o SDK carrega tipos e comportamento de retentativa que o sistema não controla; deve ficar dentro do gateway.
6. **EVITAR** um gateway que acumule regra de negócio. Porque: ele traduz e protege; decisões do domínio ficam fora dele.

### Leitura do contrato e das respostas

7. **DEVE** ler o contrato do fornecedor inteiro antes de integrar: autenticação, limites, paginação, códigos de erro, garantias de ordem, semântica de repetição, política de versão e de descontinuação. Porque: as restrições que mais machucam em produção estão na seção "limites" que ninguém leu.
8. **DEVE** tratar a documentação como hipótese e registrar em testes de contrato do próprio sistema o que ele de fato observa do fornecedor. Porque: documentação diverge do comportamento real e a divergência só aparece em produção.
9. **DEVE** aplicar leitura tolerante: extrair apenas os campos usados, ignorar campos desconhecidos, tolerar ausência de campos opcionais e valores novos de enumeração (mapeando para um valor "desconhecido" explícito). Porque: o fornecedor evolui de forma compatível e o consumidor não pode quebrar com isso.
10. **DEVE** validar na fronteira o que o domínio exige (campos obrigatórios presentes, tipos e faixas plausíveis) e rejeitar com erro classificado quando faltar. Porque: tolerância não é aceitar qualquer coisa; dado inválido que entra no domínio contamina tudo que vem depois.
11. **EVITAR** geração automática de classes rígidas a partir do esquema do fornecedor como modelo do domínio. Porque: um campo adicionado ou um valor fora da enumeração quebra a desserialização.
12. **DEVERIA** classificar toda resposta em uma taxonomia fechada do gateway: sucesso, rejeição de negócio (definitiva), erro de requisição (corrigir antes de repetir), erro de credencial, limite excedido, falha transitória, desconhecido. Porque: o chamador decide por categoria, não por código bruto do fornecedor.
13. **DEVE** tratar rejeição de negócio do fornecedor (recusa, saldo insuficiente, documento inválido) como resultado esperado do domínio e não como exceção técnica. Porque: repetir a chamada não muda o resultado e alertar operação por isso gera ruído.

### Resultado ambíguo e operações com efeito colateral

14. **DEVE** tratar tempo esgotado, conexão interrompida e erro interno do servidor, em operação com efeito colateral, como **resultado desconhecido**. Porque: a operação pode ter sido aplicada; assumir falha gera duplicidade, assumir sucesso gera perda.
15. **DEVE** persistir a intenção da operação (identificador local único, fornecedor escolhido, parâmetros enviados, estado "em andamento") **antes** de chamar o fornecedor. Porque: é a âncora que permite consultar, repetir ou reconciliar depois, inclusive após queda do próprio processo.
16. **DEVE** gerar o identificador de correlação local uma única vez por operação lógica, derivado da operação de negócio e gravado sob chave única antes da primeira chamada, e reutilizá-lo em toda repetição e em toda consulta. Porque: um identificador novo por chamada cria operações distintas no fornecedor, inclusive quando a função é invocada duas vezes para o mesmo pedido.
17. **DEVE**, quando o fornecedor oferece mecanismo de chave de idempotência, repetir com a mesma chave e os mesmos parâmetros dentro da janela de retenção declarada, e parar de repetir quando a janela expira (mecanismo em [apis-e-contratos](../apis-e-contratos/)). Porque: fora da janela a mesma chave pode executar uma operação nova.
18. **DEVE**, quando o fornecedor **não** oferece idempotência, **consultar o estado** pelo identificador local (ou por atributo natural único) antes de qualquer repetição de operação com efeito colateral. Porque: repetir às cegas é a causa clássica de cobrança, envio ou cadastro em duplicidade.
19. **DEVE** enviar o identificador local ao fornecedor como metadado ou referência externa sempre que a API permitir. Porque: é o que permite casar objetos criados durante recuperação de incidente do fornecedor, ou notificados por evento, com os registros locais.
20. **DEVE** manter a operação em estado "desconhecido" até uma fonte confiável resolvê-la (resposta de repetição idempotente, consulta de estado, evento do fornecedor, arquivo de conciliação). Porque: promover desconhecido a falha ou sucesso por conveniência cria divergência silenciosa (ver [Reconciliação com sistemas externos](./11-reconciliacao-com-sistemas-externos.md)).
21. **DEVE** reconciliar antes de iniciar uma operação nova quando o resultado original continuar desconhecido após a janela de repetição segura. Porque: a nova operação pode ser a segunda execução da mesma intenção.
22. **DEVERIA** resolver o desconhecido por mais de um canal (consulta direta e notificação do fornecedor, ver [Consumo de webhooks de terceiros](./09-consumo-de-webhooks-de-terceiros.md)) e tratar o primeiro resultado conclusivo como verdadeiro, ignorando os posteriores idênticos. Porque: cada canal falha em momentos diferentes.
23. **EVITAR** deduzir o estado da operação a partir de campos de "último erro" do objeto remoto. Porque: um valor vazio não prova que nunca houve falha e o campo pode ser limpo em atualizações posteriores.
24. **EVITAR** repetir operação com efeito colateral cuja rejeição foi definitiva (erro de parâmetro, credencial, recusa de negócio). Porque: só conserta o problema corrigir a causa.

### Quotas, limites e paginação

25. **DEVE** modelar cada limite do fornecedor (requisições por segundo, concorrência máxima, cota mensal de leituras, limite por recurso individual, tamanho máximo de página) como um orçamento controlado **no lado do cliente**, compartilhado por todas as instâncias e processos que usam a mesma credencial. Porque: o fornecedor mede por conta ou credencial, não por instância; N instâncias independentes somam consumo.
26. **DEVE** tratar a resposta "limite excedido" como sinal de contrapressão: respeitar a indicação de espera do fornecedor quando existir e repetir apenas depois dela. Porque: insistir antes consome o mesmo orçamento e prolonga o bloqueio (algoritmos de retentativa e limitação em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/)).
27. **DEVE** enfileirar o trabalho que excede o orçamento em vez de descartá-lo, com prioridade explícita (operação interativa de usuário antes de sincronização em segundo plano). Porque: o limite impede o ritmo, não o trabalho; perder trabalho por limite é defeito.
28. **DEVE** serializar ou limitar a concorrência de mutações sobre o mesmo objeto remoto. Porque: fornecedores bloqueiam objetos durante operações e rejeitam concorrência no mesmo recurso.
29. **DEVERIA** distribuir cargas pesadas (migração, carga inicial, análise) ao longo do tempo e executá-las com orçamento próprio e menor que o do tráfego interativo. Porque: carga em massa é a causa mais comum de esgotar quota e degradar o fluxo principal.
30. **DEVERIA** reduzir o número de chamadas antes de pedir aumento de limite: filtros, janelas de tempo, expansão de relacionamentos apenas quando necessária, cache de leituras estáveis, uso de exportação em massa ou de eventos no lugar de consultas repetidas. Porque: leitura é geralmente a maior parcela do consumo e a mais evitável.
31. **DEVERIA** solicitar aumento de limite com antecedência de semanas para picos previstos (campanhas, sazonalidade). Porque: ajuste de limite depende de processo humano do fornecedor.
32. **DEVE** esgotar a paginação respeitando o modelo do fornecedor (cursor opaco ou deslocamento) e **nunca** montar o cursor manualmente. Porque: cursor é contrato opaco e muda sem aviso.
33. **DEVE** tratar a paginação como não atômica: itens podem aparecer duas vezes, ser pulados ou mudar entre páginas se a coleção muda durante a leitura. Porque: o consumidor precisa de deduplicação por chave natural e de uma segunda passagem de verificação quando a completude importa (ver [Polling e sincronização incremental](./10-polling-e-sincronizacao-incremental.md)).
34. **DEVE** assumir que o conjunto de resultados é ilimitado e impor teto local de páginas e de volume por execução. Porque: dados reais excedem o volume de teste e um laço sem teto consome toda a cota ou toda a memória.
35. **DEVE** respeitar as janelas de consulta do fornecedor (intervalo máximo por pedido, retenção histórica, atraso de disponibilidade dos dados) dividindo períodos longos em janelas permitidas com leve sobreposição. Porque: pedir fora da janela devolve vazio ou erro, e o vazio parece "sem dados".
36. **EVITAR** "poll" em laço apertado sobre recurso que muda raramente. Porque: queima quota sem informação nova; prefira evento do fornecedor quando existir ou intervalo adaptativo.

### Credenciais do fornecedor

37. **DEVE** isolar credenciais por fornecedor e por ambiente (teste e produção nunca compartilham credencial), com o menor conjunto de permissões que as chamadas exigem (guarda em [seguranca-por-design](../seguranca-por-design/); fluxos em [identidade-e-acesso](../identidade-e-acesso/)). Porque: vazamento ou uso indevido fica contido e a revogação não derruba tudo.
38. **DEVE** conhecer e registrar o ciclo de vida de cada credencial: validade, janela de rotação, quem renova e quem recebe o alerta. Porque: expiração silenciosa derruba a integração em horário imprevisível.
39. **DEVE** suportar rotação sem indisponibilidade: aceitar duas credenciais válidas simultaneamente durante a troca, ou recarregar credencial sem reiniciar o processo. Porque: troca com corte seco gera janela de falha.
40. **DEVE** tratar erro de credencial (não autorizado, sem permissão) como categoria própria: não repetir em laço, alertar quem renova e suspender o envio de trabalho que dependa dela, preservando-o em fila. Porque: repetir só bloqueia a conta por abuso e esconde a causa.
41. **DEVE** monitorar a data de expiração das credenciais e alertar com antecedência. Porque: a falha por expiração é totalmente previsível.
42. **EVITAR** que a credencial apareça em logs, mensagens de erro, URLs ou payloads registrados. Porque: o registro de chamadas é amplamente lido e retido.

### Mudanças, versões e comportamento não documentado

43. **DEVE** fixar explicitamente a versão da API que o código espera, em vez de aceitar a versão padrão configurada no lado do fornecedor. Porque: a versão padrão pode mudar por ação externa e alterar respostas sem nenhum deploy seu.
44. **DEVE** assinar os canais de comunicação do fornecedor (registro de mudanças, avisos de descontinuação, página de status, lista de e-mails técnica) e atribuir uma pessoa ou time responsável por triá-los. Porque: aviso que ninguém lê equivale a nenhum aviso.
45. **DEVE** manter um calendário de datas-limite do fornecedor (fim de versão, desligamento de endpoint, mudança de política de limite, expiração de certificado) vinculado a tarefas com responsável. Porque: o desligamento acontece na data, tenha o consumidor se preparado ou não.
46. **DEVE** atualizar de versão primeiro em ambiente de teste do fornecedor, revisando as mudanças incompatíveis relevantes para as chamadas que o sistema realmente faz, e promover com liberação gradual e rollback possível. Porque: o impacto depende das chamadas usadas, não do registro de mudanças inteiro.
47. **DEVERIA** executar testes de contrato periódicos (smoke contra o ambiente de teste do fornecedor e comparação com respostas gravadas) para detectar mudança de comportamento antes do usuário. Porque: parte das mudanças não é anunciada.
48. **DEVERIA** compartilhar com o fornecedor, quando houver canal, os campos que o sistema consome e seus testes de contrato. Porque: dá ao fornecedor a chance de detectar quebra antes de publicar (contratos dirigidos pelo consumidor).
49. **DEVE** isolar em um único lugar do gateway os desvios do comportamento documentado (campo que vem como texto às vezes, código de erro inesperado, ordem não garantida), cada um comentado com a observação que o motivou. Porque: quando o fornecedor corrigir, a remoção é pontual.
50. **EVITAR** depender de comportamento não documentado sem registrar a dependência e sem ter plano de saída. Porque: é o tipo de quebra que não consta em nenhum aviso.
51. **EVITAR** atualizar a versão do SDK do fornecedor sem verificar a versão de API que ele passa a usar. Porque: o SDK pode trocar a versão de API implicitamente.

### Registro de requisições e respostas

52. **DEVE** registrar, para cada chamada externa: fornecedor, operação, identificador local de correlação, identificador de requisição do fornecedor (quando devolvido), versão de API, instante de início, duração, resultado classificado, código bruto e tentativa número. Porque: é o conjunto mínimo para diagnosticar e para abrir chamado ao fornecedor.
53. **DEVE** guardar o identificador de requisição devolvido pelo fornecedor, inclusive em erros. Porque: é o dado que o suporte do fornecedor pede primeiro.
54. **DEVE** armazenar corpo de requisição e resposta de operações que movimentam valor, criam obrigação ou podem ser contestadas, por prazo definido pela política de retenção, em armazenamento separado dos logs de aplicação, com controle de acesso. Porque: serve de prova em disputa e de insumo de reconciliação.
55. **DEVE** mascarar ou tokenizar dados sigilosos (credenciais, dados pessoais e financeiros) antes de gravar, e aplicar retenção e descarte conforme a regulação de dados (ver [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/)). Porque: o registro de integrações é alvo frequente de vazamento.
56. **DEVERIA** propagar o identificador de correlação interno ao fornecedor (cabeçalho ou referência externa) e registrar o do fornecedor junto ao interno. Porque: permite seguir uma operação nos dois lados.
57. **DEVERIA** medir por fornecedor e operação: taxa de sucesso, taxa de desconhecido, latência em percentis, consumo de quota, quantidade de repetições (ver [Operação e observabilidade de integrações](./18-operacao-e-observabilidade-de-integracoes.md) e [observabilidade-e-operacao](../observabilidade-e-operacao/)). Porque: degradação de fornecedor aparece nesses números antes de aparecer em reclamação.
58. **EVITAR** registrar apenas a exceção local. Porque: sem o payload e o identificador do fornecedor, nenhum diagnóstico a posteriori é possível.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| A operação não tem efeito colateral (consulta pura) e o tempo esgotou | Repetir, respeitando orçamento e intervalo crescente | Ver linhas seguintes |
| Operação com efeito colateral, fornecedor aceita chave de idempotência, dentro da janela | Repetir com a mesma chave e os mesmos parâmetros | Consultar estado antes de repetir |
| Operação com efeito colateral, sem idempotência, resultado desconhecido | Marcar "desconhecido", consultar estado por identificador local ou atributo natural, só então decidir | Se o fornecedor não permite consulta: reconciliar por evento ou arquivo, escalar para o fornecedor, nunca repetir às cegas |
| Resultado desconhecido persiste após a janela de repetição segura | Reconciliar por canal independente; escalar com o identificador de requisição | Não iniciar operação nova equivalente até a resolução |
| Resposta de rejeição de negócio | Registrar como resultado de domínio e informar o chamador | Não repetir |
| Erro de requisição (parâmetro, estado inválido) | Corrigir a causa, trocar o identificador local só se a operação original for comprovadamente inexistente | Nunca repetir idêntico |
| Erro de credencial | Suspender e preservar o trabalho, alertar o dono da credencial | Não repetir em laço |
| "Limite excedido" | Aguardar o intervalo indicado, reduzir a taxa global, manter trabalho em fila | Se o limite é recorrente: revisar orçamento, reduzir chamadas, pedir aumento |
| Trabalho em massa que concorre com tráfego interativo | Orçamento separado e menor, fila com prioridade | Aceitar degradação do interativo apenas se o negócio decidir |
| Fornecedor oferece evento de mudança | Combinar evento com consulta de verificação periódica | Fazer consulta incremental com janela e sobreposição |
| A coleção é grande e muda durante a leitura | Paginar com cursor, deduplicar por chave natural, rever o fim da janela | Se a completude é crítica: reconciliar por fonte independente |
| O fornecedor tem modelo muito diferente do domínio | Gateway evoluído a camada anticorrupção ([ver tópico](./04-camada-anticorrupcao.md)) | Gateway fino com tradução simples |
| Há mais de um fornecedor para a capacidade | Interface substituível e uma implementação por fornecedor, com o fornecedor gravado na operação antes da chamada ([ver tópico](./17-dependencia-de-fornecedores-e-multiplos-provedores.md)) | Gateway único; a interface separada localiza a troca, mas não a promete |
| O fornecedor anuncia descontinuação | Abrir tarefa com data, responsável e plano de teste; migrar com liberação gradual | Não esperar a data-limite |
| Chamada move valor ou pode ser contestada | Guardar corpo completo e prova por prazo de retenção | Guardar só metadados quando não há risco de disputa |

> Nota (posição minoritária): parte dos autores aceita repetir operações com efeito colateral "otimisticamente" quando o custo da duplicidade é baixo e reversível (notificação, e-mail de baixo risco), preferindo simplicidade à consulta prévia. A posição dominante, adotada aqui, é consultar ou usar idempotência sempre que a duplicidade tiver custo para o usuário ou para o negócio. Outra divergência: tolerância máxima na leitura (aceitar quase tudo) versus validação estrita na fronteira; a posição dominante combina as duas, tolerando o que o domínio não usa e validando o que o domínio exige.

## Checklist

**Ao planejar**

- [ ] Existe um gateway por fornecedor, com interface no vocabulário do domínio e implementação separada?
- [ ] O contrato do fornecedor foi lido e os limites (taxa, concorrência, cota, página, janela, retenção) estão registrados em um documento?
- [ ] Cada operação com efeito colateral tem definidos: identificador local, estado "em andamento" persistido antes da chamada, meio de resolver o desconhecido (idempotência, consulta, evento, arquivo)?
- [ ] O fornecedor devolve identificador de requisição e aceita referência externa local?
- [ ] O orçamento de quota está dividido entre tráfego interativo e processamento em segundo plano, e é compartilhado entre instâncias?
- [ ] Credenciais por ambiente e por fornecedor, com dono, validade, processo de rotação sem indisponibilidade e alerta de expiração?
- [ ] A versão da API está fixada no código, e há um responsável por triar avisos do fornecedor e um calendário de datas-limite?
- [ ] O que será registrado de cada chamada, onde, com qual retenção e com qual mascaramento?
- [ ] Há plano de saída ou de troca do fornecedor, mesmo que simples?

**Ao revisar**

- [ ] Algum tipo, código ou enumeração do fornecedor aparece fora do gateway?
- [ ] Alguma desserialização falha com campo extra, campo ausente opcional ou valor novo de enumeração?
- [ ] Alguma chamada com efeito colateral trata tempo esgotado como falha, ou gera identificador novo a cada tentativa?
- [ ] Há estado "desconhecido" explícito e um processo (consulta, evento ou conciliação) que o resolve?
- [ ] Alguma repetição ocorre sem identificador estável, sem idempotência ou sem consulta prévia?
- [ ] Erro de credencial, erro de requisição e rejeição de negócio são repetidos em laço?
- [ ] Algum laço de paginação ou de polling não tem teto de páginas, de volume ou de taxa?
- [ ] Cargas em massa disputam o mesmo orçamento do tráfego interativo?
- [ ] Cada chamada deixa identificador local, identificador do fornecedor, versão, duração e resultado classificado, sem dado sigiloso em claro?
- [ ] Existe teste de contrato que detectaria mudança de comportamento do fornecedor?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Chamadas ao fornecedor espalhadas pelo código de domínio; tipos do fornecedor em entidades e telas | Extrair gateway; traduzir na fronteira |
| Em caso de tempo esgotado a operação é marcada como "falhou" e o usuário tenta de novo, gerando cobrança, envio ou cadastro duplicado | Estado "desconhecido", mesma chave ou consulta de estado, reconciliação |
| Identificador novo gerado a cada tentativa | Gerar uma vez por operação lógica e reutilizar |
| Repetição imediata em laço após "limite excedido" | Respeitar o intervalo indicado, controlar taxa global no cliente, enfileirar |
| Cada instância controla sua própria taxa e o total ultrapassa a quota da credencial | Orçamento compartilhado e coordenado entre instâncias |
| Sincronização em massa derruba o fluxo interativo por esgotar a quota | Orçamentos separados, prioridade, distribuição ao longo do tempo |
| Desserialização estrita quebra quando o fornecedor adiciona um campo | Leitor tolerante; extrair só o necessário |
| Mapeamento aceita qualquer coisa e dado inválido entra no domínio | Validar na fronteira o que o domínio exige |
| Versão da API definida pela configuração do lado do fornecedor | Fixar a versão no código e promovê-la deliberadamente |
| Atualização de SDK muda a versão de API sem ninguém perceber | Revisar a versão de API a cada atualização do SDK |
| Credencial expira e a integração cai de madrugada | Calendário de expiração, alerta antecipado, rotação com duas credenciais |
| Erro de credencial é repetido milhares de vezes | Categoria própria, suspender e alertar |
| Laço de paginação sem teto, nunca testado com volume real | Teto local, teste com volume realista |
| Cursor de paginação montado manualmente | Usar o cursor devolvido, tratá-lo como opaco |
| Janela de consulta maior que a permitida devolve "vazio" tratado como "sem dados" | Dividir em janelas válidas, com sobreposição, e distinguir vazio de erro |
| Log com apenas "erro ao chamar API" | Registrar identificadores, versão, duração, resultado classificado |
| Log com credenciais e dados pessoais em claro | Mascarar; separar o registro de evidência dos logs de aplicação |
| Aviso de descontinuação descoberto no dia do desligamento | Canal assinado, responsável, calendário de datas-limite |
| Dependência silenciosa de comportamento não documentado | Isolar no gateway, comentar, teste de contrato, plano de saída |
| Gateway com regra de negócio | Mover a regra para o domínio; gateway só traduz e protege |

## Exemplo agnóstico

Operação de criação de cobrança junto a um fornecedor, com resultado em três estados, persistência prévia e resolução do desconhecido.

```text
// Interface do domínio (o domínio só conhece isto)
interface GatewayCobranca:
    criar(op) -> Resultado                 // Confirmado | Rejeitado(motivo) | Desconhecido
                                           // | Adiado(ate): comprovadamente não executado nesta chamada
    consultar(refLocal) -> EstadoRemoto    // Existe(estado) | NaoExiste | Indisponivel

// Esquema neutro da tabela de operações externas
operacao_externa(
    ref_local        TEXT PRIMARY KEY,     // derivada da operação de negócio, não sorteada na chamada
    fornecedor       TEXT,                 // fixado antes da chamada; não muda
    tipo             TEXT,
    parametros       TEXT,                 // o que foi enviado, com dado sigiloso tokenizado
    estado           TEXT,                 // EM_ANDAMENTO | ADIADA | CONFIRMADA | REJEITADA | DESCONHECIDA
    id_remoto        TEXT NULL,
    id_requisicao_fornecedor TEXT NULL,
    tentativas       INT,
    criada_em        TIMESTAMP,
    proxima_tentativa_em    TIMESTAMP,     // também é a reserva de quem está executando
    limite_repeticao_seguro TIMESTAMP      // envio + retenção da chave no fornecedor; sem chave, envio
)                                          // + a maior demora possível até a consulta enxergar a operação

// Caso de uso. RESERVA > espera máxima de orçamento + T + margem
funcao cobrar(pedido):
    // pedido.tentativa só avança, por atualização condicional, com a tentativa anterior REJEITADA
    ref = "cobranca:" + pedido.id + ":" + pedido.tentativa
    criou = inserir_se_ausente operacao_externa(ref, fornecedor, parametros = congelar(pedido),
                estado = EM_ANDAMENTO, tentativas = 0, proxima_tentativa_em = agora + RESERVA, ...)
    // transação curta, confirmada antes de chamar
    se não criou: retorna estado_atual(ref)          // fila repetiu, duplo clique: não chama de novo
    aplicar(ref, gateway.criar(ler(ref)))
    retorna estado_atual(ref)

funcao aplicar(ref, resultado):                      // transação curta, junto com o estado do pedido
    Confirmado:   CONFIRMADA   se estado em (EM_ANDAMENTO, DESCONHECIDA)
    Rejeitado:    REJEITADA    se estado em (EM_ANDAMENTO, DESCONHECIDA)
    Desconhecido: DESCONHECIDA se estado em (EM_ANDAMENTO, DESCONHECIDA)
    Adiado(ate):  proxima_tentativa_em = ate; EM_ANDAMENTO vira ADIADA (nada foi executado);
                  DESCONHECIDA continua DESCONHECIDA (a chamada anterior segue em dúvida)
    // resultado conclusivo igual ao gravado: ignora. Contrário ao gravado (confirmação tardia
    // de operação dada como REJEITADA): não aplica, abre exceção para tratamento e alerta

// Dentro do gateway (único lugar que conhece o fornecedor)
funcao criar(op):
    se não esperar_orcamento(op.fornecedor, prioridade, espera_max):   // token bucket compartilhado
        retorna Adiado(proxima_janela)
    resp = http_post(endpoint, corpo = op.parametros,
                     chave_idempotencia = op.ref_local,
                     versao_api = VERSAO_FIXADA,
                     timeout = T)
    registrar_evidencia(op.ref_local, requisicao_mascarada, resp, duracao)
    se resp.sucesso:              retorna Confirmado(extrair_campos_usados(resp))
    se resp.rejeicao_de_negocio:  retorna Rejeitado(mapear_motivo(resp))
    se resp.limite_excedido:      retorna Adiado(resp.espera)
    se resp.erro_credencial:      pausar_fornecedor(op.fornecedor); alertar_dono_da_credencial()
                                  retorna Adiado(quando a pausa terminar)
    se resp.erro_requisicao:
        se op.estado == EM_ANDAMENTO: retorna Rejeitado(erro_tecnico_classificado)
        alertar(); retorna Desconhecido              // uma chamada anterior pode ter sido executada
    // timeout, conexão interrompida, erro interno do servidor:
    retorna Desconhecido

// Resolução (job periódico): único caminho que repete
para cada op com estado em (EM_ANDAMENTO, ADIADA, DESCONHECIDA), proxima_tentativa_em < agora, fornecedor não pausado:
    // reserva por atualização condicional a proxima_tentativa_em não ter mudado; zero linhas afetadas = pula.
    // proxima_tentativa_em = agora + RESERVA, e:
    //   ADIADA -> EM_ANDAMENTO, com limite_repeticao_seguro recalculado
    //   EM_ANDAMENTO ou DESCONHECIDA -> DESCONHECIDA, tentativas + 1 (alguém pode ter enviado)
    op = reservar(op); se nulo: continuar
    se op.estado == EM_ANDAMENTO:
        aplicar(op.ref_local, gateway.criar(op))     // primeira execução de fato
    senao se fornecedor aceita idempotência e agora + RESERVA < op.limite_repeticao_seguro e op.tentativas < K:
        aplicar(op.ref_local, gateway.criar(op))     // mesma ref, mesmos parâmetros, mesmo fornecedor
    senao:                                           // sem chave, fora da janela, ou a repetição não resolveu
        caso gateway.consultar(op.ref_local):
            Existe(e):    aplicar(op.ref_local, Confirmado, Rejeitado ou Desconhecido, conforme e)
            NaoExiste:    se agora > op.limite_repeticao_seguro e a consulta é confiável:
                              aplicar(op.ref_local, Rejeitado("nunca executada"))   // libera nova tentativa
                          senão: manter o estado e reagendar
            Indisponivel: manter o estado; alertar se idade > limite_de_alerta

// Evento do fornecedor (outro canal) também resolve:
ao receber evento com referencia_externa = ref: aplicar(ref, resultado do evento)
```

Percurso sob falha:

- Queda antes ou depois da chamada: a linha `EM_ANDAMENTO` já existe com os parâmetros. Vencida a reserva, o job repete com a mesma chave ou consulta.
- Duas execuções de `cobrar` para o mesmo pedido: a chave única deixa uma só chamar.
- Credencial vencida: nenhuma cobrança é rejeitada. O trabalho fica gravado e volta ao job quando a pausa termina, mesmo que a retenção da chave já tivesse vencido, porque nada foi enviado.
- Fornecedor que guarda e devolve o próprio erro interno para a mesma chave: depois de K repetições, o job passa a consultar.
- Evento e job concluindo juntos: vale o primeiro resultado conclusivo; o contrário vira exceção.

Pontos a observar: a referência local nasce uma única vez; o estado é gravado antes da chamada; "adiado" não é um quarto desfecho, só diz que aquela chamada não foi executada; nada do fornecedor sai do gateway; a quota é consumida de um orçamento compartilhado; a evidência é gravada sempre, com mascaramento; o desconhecido é resolvido por repetição segura, consulta ou evento, nunca por suposição.

## Referências

**Livros**

- Michael T. Nygard, *Release It! Design and Deploy Production-Ready Software*, cap. 4 "Stability Antipatterns" (Integration Points, Slow Responses, Unbounded Result Sets, SLA Inversion) e cap. 5 "Stability Patterns" — (não aberto: citado por conhecimento consolidado; o conteúdo do capítulo 4 foi confirmado pela síntese aberta em https://sookocheff.com/post/architecture/stability-antipatterns/) — embasa: ponto de integração como principal risco, resposta lenta pior que erro rápido, conjuntos de resultado ilimitados, inversão de SLA.
- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 18 "Gateway" — (não aberto: citado por conhecimento consolidado; a definição do padrão foi confirmada na página do catálogo https://martinfowler.com/eaaCatalog/gateway.html) — embasa: encapsulamento do acesso a sistema externo em um objeto com interface local.

**Artigos/papers**

- (nenhum aberto neste tópico)

**Blogs**

- Martin Fowler, "Gateway" (catálogo de padrões) — https://martinfowler.com/eaaCatalog/gateway.html — embasa: definição e motivação do gateway que isola a complexidade de recurso externo.
- Martin Fowler, "Tolerant Reader" — https://martinfowler.com/bliki/TolerantReader.html — embasa: leitura tolerante, extração mínima de campos, ponto único de leitura do payload, compartilhar testes com o provedor.
- Kevin Sookocheff, "Stability Antipatterns" — https://sookocheff.com/post/architecture/stability-antipatterns/ — embasa: síntese do cap. 4 de Release It! (ponto de integração, resposta lenta, resultado ilimitado, inversão de SLA).

**Sites/guias de referência**

- Guia de tratamento de erros de um provedor de pagamentos — https://docs.stripe.com/error-handling — embasa: resultado de erro de conexão e de servidor como indeterminado, recuperação por consulta de estado, webhooks e idempotência, uso do identificador de requisição para suporte, erro de limitação e de credencial como categorias próprias.
- Guia de tratamento avançado de erros do mesmo provedor — https://docs.stripe.com/error-low-level — embasa: erros de conteúdo, rede e servidor; chave de idempotência com janela de retenção; reconciliar antes de iniciar nova operação; identificador local em metadados; cabeçalho de orientação de retentativa.
- Referência de requisições idempotentes do mesmo provedor — https://docs.stripe.com/api/idempotent_requests — embasa: mesma chave com parâmetros diferentes é erro; chave removida após a retenção (a partir de 24 horas) vira requisição nova; repetição pode devolver o erro interno guardado da primeira execução.
- Guia de limites de taxa do mesmo provedor — https://docs.stripe.com/rate-limits — embasa: limites por endpoint e globais, limite de concorrência, contrapressão com recuo exponencial e aleatoriedade, controle de taxa no cliente, serialização de mutações no mesmo objeto, cotas de leitura, filtros para reduzir paginação, pedido antecipado de aumento de limite.
- Guia de atualização de versão do mesmo provedor — https://docs.stripe.com/upgrades — embasa: fixar a versão da API no código, revisar mudanças incompatíveis relevantes, testar em ambiente de teste, atualização cuidadosa de destinos de eventos.
