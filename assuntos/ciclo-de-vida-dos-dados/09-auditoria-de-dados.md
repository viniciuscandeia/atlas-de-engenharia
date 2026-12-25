---
assunto: ciclo-de-vida-dos-dados
topico: 09-auditoria-de-dados
resumo: "Política e desenho do registro de mudanças em dados de negócio: o que auditar, conteúdo mínimo do registro, completude, evidência de adulteração, retenção, dado pessoal no histórico e reconstituição do estado em uma data."
quando_ler: "ao decidir quais entidades precisam de histórico de alterações, ao desenhar a tabela ou o fluxo de registro de auditoria, ou ao responder a disputa, auditoria externa ou pedido de eliminação de dado pessoal que aparece no histórico"
relacionados: [ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados, ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados, ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/08-arquivamento-de-dados, ciclo-de-vida-dos-dados/12-anonimizacao, ciclo-de-vida-dos-dados/13-pseudonimizacao-tokenizacao-e-mascaramento, ciclo-de-vida-dos-dados/15-direitos-do-titular, banco-de-dados/23-cdc-captura-de-mudancas, seguranca-por-design, arquitetura-e-estilos, componentes-comuns-de-produto]
---
# Auditoria de dados

## Conceitos

**Auditoria de dados** é o registro durável, append-only e consultável de mudanças em dados de negócio, feito para responder depois, com valor de prova: quem mudou o quê, quando, de qual valor para qual valor, por quê e por qual caminho. O objetivo é responsabilização e reconstituição, não depuração nem detecção de intrusão.

Fronteiras (apontar, não explicar aqui):

- Trilha de auditoria de **segurança** (login, acesso negado, escalada de privilégio, detecção): [seguranca-por-design](../seguranca-por-design/).
- Mecanismo de **histórico de linhas**, tabelas temporais, gatilhos e **captura de mudanças**: [banco-de-dados/23-cdc-captura-de-mudancas](../banco-de-dados/23-cdc-captura-de-mudancas.md) e [banco-de-dados/INDICE](../banco-de-dados/INDICE.md). Este tópico define a **política** (o que, por quanto tempo, com que garantia); o mecanismo é escolha do outro.
- **Event sourcing** como estilo (o log de eventos é a fonte da verdade): [arquitetura-e-estilos](../arquitetura-e-estilos/). Aqui a trilha é registro **adicional** sobre um estado mutável, ou derivada dele.
- **Impersonação** auditada no backoffice: [componentes-comuns-de-produto](../componentes-comuns-de-produto/).

Modelo mental:

1. **Estado atual** responde "como está". **Histórico de auditoria** responde "como chegou aqui e quem fez". São artefatos diferentes, com ciclos de vida diferentes.
2. **Duas dimensões de tempo.** *Tempo efetivo* (quando o fato vale no mundo real) e *tempo de registro* (quando o sistema soube e gravou). Elas coincidem na maioria dos casos; quando divergem (correção retroativa), a diferença é a informação mais valiosa da disputa. Guardar só uma impede responder "o que o sistema sabia em tal data".
3. **Prova** exige três propriedades: *completude* (nada escapou), *integridade* (o que está lá não foi alterado nem removido sem que se perceba) e *contexto* (dá para entender quem, por quê e a partir de onde).
4. **Tamper-evident, não tamper-proof.** Impedir que um administrador com acesso total altere registros é inviável; o que se garante é que a alteração seja **detectável** por quem audita. Detecção só existe se alguém de fato verifica, periodicamente, contra uma âncora que o adulterador não controla.
5. **O histórico é dado.** Ele herda classificação, retenção e deveres de eliminação do dado que descreve. Valor anterior/novo de um campo pessoal é dado pessoal.

Registro de auditoria × log de aplicação: o log de aplicação é descartável, textual, sem garantia de completude. O registro de auditoria é estruturado, escrito na mesma transação (ou com garantia equivalente) da mudança, e tem política própria de retenção e proteção.

## Regras

### O que auditar

1. **DEVE** definir por entidade, a partir do inventário ([02-inventario-e-classificacao-de-dados](./02-inventario-e-classificacao-de-dados.md)), se exige histórico, em qual granularidade e por quanto tempo. Porque: auditar tudo com máxima granularidade é caro, vira passivo de privacidade e afoga a consulta; não auditar o que importa elimina a prova.
2. **DEVE** exigir histórico para: dados financeiros e saldos, preço e condição comercial acordada, status de ciclo de vida de contrato/pedido/conta, consentimentos e preferências legais, permissões e papéis de acesso a dados, parâmetros de regra de negócio (limites, taxas, listas), dados cadastrais que embasam decisão regulada, e qualquer dado sujeito a norma que exija rastreabilidade. Porque: são os que geram disputa, fraude e inspeção.
3. **DEVERIA** deixar sem histórico detalhado: dados derivados reproduzíveis, caches, contadores de telemetria, rascunhos efêmeros e dados de baixo valor. Porque: o custo e o risco de privacidade superam o ganho; basta registro de criação/exclusão, se for o caso.
4. **DEVE** auditar **todas** as operações que mudam o dado: criação, atualização, exclusão (lógica e física), restauração, mudança de status e operações em lote. Porque: auditar só atualizações deixa criações e remoções sem prova.
5. **DEVE** auditar a **exclusão** registrando que ocorreu e por quem, mesmo quando o conteúdo excluído não pode ser guardado ([05-soft-delete-e-hard-delete](./05-soft-delete-e-hard-delete.md), [07-propagacao-da-exclusao-e-eliminacao-definitiva](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)). Porque: a prova de que a eliminação ocorreu é, ela própria, exigência de conformidade.
6. **DEVERIA** escolher granularidade por campo (valor anterior/novo de cada atributo alterado) para entidades de alto valor e granularidade por registro (instantâneo da entidade) para as demais. Porque: diff por campo responde "o que mudou" diretamente; instantâneo simplifica reconstituição e é mais simples de gravar.
7. **EVITAR** auditar leituras como parte da auditoria de **mudanças**. Porque: acesso a dado sensível é outra trilha, de segurança e privacidade, com volume e política próprios ([seguranca-por-design](../seguranca-por-design/)).

### Conteúdo do registro

8. **DEVE** gravar em cada registro, no mínimo: identificador único e ordem monotônica; tipo e identificador da entidade; operação; **quem** (identificador estável do ator humano ou do sistema, nunca só nome de exibição); **quando** (tempo de registro em UTC, de fonte confiável do servidor, nunca do cliente); **o quê** (campos alterados com valor anterior e novo, ou referência a versões); **origem** (canal: interface, API, job, importação, correção manual, integração; e identificador de requisição/correlação); **motivo** quando houver. Porque: sem esses elementos o registro não sustenta disputa.
9. **DEVE** distinguir ator humano de ator de sistema, e registrar, quando um sistema age em nome de pessoa, **ambos** (quem pediu e quem executou). Porque: "o job fez" não responsabiliza ninguém; "o job fez a pedido de X" sim.
10. **DEVE** registrar **tempo efetivo** separadamente do tempo de registro sempre que o negócio admitir correção retroativa ou vigência futura. Porque: permite responder tanto "qual era o estado real naquela data" quanto "o que o sistema sabia naquela data".
11. **DEVE** capturar **motivo** estruturado (código de motivo + texto livre opcional) em operações de risco: correção manual, estorno, alteração de limite, exclusão, mudança de papel. Porque: o motivo é o que transforma "o valor mudou" em "o valor mudou por decisão X, ticket Y".
12. **DEVE** versionar o **esquema do próprio registro** e registrar a versão do esquema da entidade na época. Porque: anos depois o registro precisa ser lido mesmo após renomear ou remover campos.
13. **DEVERIA** registrar a identidade do ator por referência estável, mais um instantâneo mínimo do papel que ele exercia na hora. Porque: papéis mudam; a autoridade vigente no ato é parte da prova.
14. **EVITAR** gravar segredos (senhas, chaves, tokens, números completos de instrumentos de pagamento) como valor anterior/novo. Registrar apenas que o campo mudou. Porque: a trilha viraria o alvo mais rico do sistema.

### Completude

15. **DEVE** garantir que o registro seja gravado **atomicamente com a mudança** (mesma transação) ou com mecanismo de entrega garantida a partir de um log de mudanças que não perde eventos. Porque: gravar depois, de forma "melhor esforço", perde registros em falha parcial.
16. **DEVE** cobrir **toda via de escrita**, não só o caminho principal da aplicação: administração direta no banco, scripts de correção, cargas e migrações em lote, integrações, jobs, restauração parcial e ferramentas de suporte. Porque: as alterações mais disputadas costumam vir de fora do caminho principal.
17. **DEVERIA** implementar a captura o mais perto possível do armazenamento (camada de dados ou captura de mudanças a partir do log de transações) em vez de apenas na camada de aplicação, e **complementar** com contexto de aplicação (ator, motivo, requisição). Porque: captura só na aplicação é contornável; captura só no armazenamento perde o "quem" e o "por quê". Combinar as duas e reconciliar.
18. **DEVE** tratar correção manual e carga em lote como mudança de primeira classe: exigir motivo, aprovação registrada, identificador da operação (lote) e um registro de auditoria por linha afetada, ou um registro de lote com referência verificável ao conjunto de linhas e a seus antes/depois. Porque: "correção direta sem rastro" é o vetor clássico de fraude e de erro irrastreável.
19. **DEVE** limitar por permissão a capacidade de alterar dados sem passar pelo caminho auditado, e registrar (alertar) quando isso ocorrer. Porque: o que não pode ser impedido tem de ser, no mínimo, evidente.
20. **DEVE** reconciliar periodicamente o estado atual com o histórico: reaplicar o histórico e comparar com o estado, ou comparar contagens e somas de controle por entidade. Divergência indica escrita fora do caminho auditado. Porque: é o único teste empírico de completude.
21. **DEVE** definir o comportamento em falha do registro: para entidades críticas, **falhar a operação** se o registro não puder ser gravado (fail-closed); para as demais, enfileirar com garantia e alarmar. Porque: auditoria que falha em silêncio é auditoria inexistente.

### Integridade, imutabilidade e evidência de adulteração

22. **DEVE** tratar a trilha como **append-only**: sem atualização nem exclusão pela aplicação; correção de um registro errado é um **novo registro** que referencia o anterior. Porque: reescrever o registro destrói a prova.
23. **DEVE** separar privilégios: quem opera a aplicação e quem administra o dado de negócio **não** podem alterar ou apagar a trilha; a eliminação por expiração é feita por processo próprio, controlado e, ele mesmo, registrado. Porque: o adulterador típico é quem tem acesso ao dado.
24. **DEVERIA** tornar a trilha **tamper-evident** por encadeamento criptográfico: cada registro inclui o resumo (função hash criptográfica) do registro anterior; alterar, remover ou reordenar qualquer registro quebra a cadeia dali em diante. Porque: transforma adulteração silenciosa em adulteração detectável.
25. **DEVE**, se encadear, **ancorar periodicamente** o resumo mais recente fora do domínio de controle de quem poderia adulterar (outro sistema, outro responsável, carimbo de tempo de terceiros, armazenamento de escrita única). Porque: sem âncora externa, quem controla a trilha refaz a cadeia inteira após alterar; e o truncamento do final passa despercebido.
26. **DEVERIA** autenticar cada registro (assinatura ou código de autenticação de mensagem) com chave fora do alcance da aplicação, idealmente com chave que evolui por função unidirecional e descarta a anterior, para que um comprometimento futuro não permita forjar o passado (*forward integrity*). Porque: sem isso, quem obtém a chave reescreve a história.
27. **DEVE** verificar a integridade **de fato e com frequência** (verificação automatizada agendada, alerta em falha, e verificação sob demanda antes de usar a trilha como prova). Porque: evidência de adulteração que ninguém confere não detecta nada.
28. **DEVERIA**, em trilhas de grande volume, usar estrutura de árvore de resumos (árvore de Merkle) em vez de cadeia linear, com compromissos assinados periodicamente, provas de pertinência (este evento está na trilha) e provas de consistência incremental (a trilha de hoje é extensão da de ontem). Porque: cadeia linear exige varrer tudo para provar um evento; a árvore dá provas de tamanho logarítmico.
29. **DEVE** tratar sincronização e fonte de tempo como parte da integridade: carimbo de tempo atribuído no servidor, relógios sincronizados e monitorados, e ordem por sequência monotônica além do relógio. Porque: relógios divergentes tornam a ordenação contestável.
30. **EVITAR** vender a trilha como "imutável" sem dizer contra quem. Documentar o modelo de ameaça: quem a garantia detém (usuário comum, administrador de aplicação, administrador de banco, operador de infraestrutura). Porque: "imutável" sem modelo de ameaça é promessa falsa.

### Retenção da própria trilha

31. **DEVE** definir retenção da trilha por entidade, derivada do maior entre: prazo legal ou regulatório de guarda do tipo de registro, prazo de prescrição para disputas relevantes e necessidade de investigação interna. Porque: a trilha tem de sobreviver ao período em que a disputa é possível, e não mais que o necessário.
32. **DEVE** vincular a retenção da trilha à política geral ([03-politica-de-retencao](./03-politica-de-retencao.md)) e respeitar suspensão por retenção legal ([04-retencao-legal-e-suspensao-de-descarte](./04-retencao-legal-e-suspensao-de-descarte.md)). Porque: a trilha de um registro em litígio não pode expirar.
33. **DEVE** expirar a trilha de forma **verificável**: a remoção por expiração mantém a cadeia/âncoras válidas (por meio de remoção de segmentos inteiros com marca de corte assinada, ou de remoção de conteúdo com preservação dos resumos) e é registrada. Porque: a expiração legítima não pode ser indistinguível de adulteração.
34. **DEVERIA** mover trilha antiga para armazenamento frio, de escrita única, preservando verificabilidade ([08-arquivamento-de-dados](./08-arquivamento-de-dados.md)). Porque: a trilha cresce sem parar e a consulta quente é do período recente.
35. **DEVE** incluir a trilha no escopo de backup e de restore testado, com a mesma garantia de integridade ([10-estrategia-de-backup](./10-estrategia-de-backup.md), [11-restore-testado](./11-restore-testado.md)). Porque: backup restaurado que quebra a cadeia, ou que ressuscita dado eliminado, invalida a prova.

### Dado pessoal dentro do histórico

36. **DEVE** classificar cada campo auditado ([02-inventario-e-classificacao-de-dados](./02-inventario-e-classificacao-de-dados.md)) e decidir, por campo, entre: registrar valor, registrar valor protegido, ou registrar só que mudou. Porque: copiar dado pessoal para a trilha multiplica o dado e prende-o a um armazenamento que, por desenho, resiste a eliminação.
37. **DEVERIA** preferir **registrar o fato, não o conteúdo**: identificador interno da entidade, campo alterado, ator, instante, motivo, sem valor anterior/novo para campos pessoais, e usar referência a versão quando o negócio precisar do valor. Porque: é a única forma de conciliar imutabilidade com eliminação sem artifício.
38. **DEVE**, quando o valor pessoal for necessário como prova, separar **o que é imutável** (identificadores, tipo de evento, resumos, ordem, instante) **do que é pessoal** (valores), guardando o segundo em área própria, **cifrado com chave por titular (ou por escopo de eliminação)**. A eliminação destrói a chave; a cadeia permanece válida e prova que o evento existiu, sem revelar o conteúdo (*crypto-shredding*). Porque: elimina o conteúdo sem reescrever a trilha.
39. **DEVE** tratar a chave de criptografia da trilha como ativo sob custódia estrita: armazenamento dedicado de chaves, registro de acesso, destruição comprovada e cuidado com cópias de chave em backup. Porque: a eficácia da eliminação é a eficácia da destruição da chave; cópia esquecida desfaz a promessa.
40. **DEVERIA** usar pseudônimo estável (token) para identificar o titular na trilha, com a tabela de correspondência fora da trilha e eliminável ([13-pseudonimizacao-tokenizacao-e-mascaramento](./13-pseudonimizacao-tokenizacao-e-mascaramento.md)). Porque: remover a correspondência torna o histórico não atribuível. Atenção: pseudonimização isolada **não** equivale a anonimização; só vale como eliminação quando a reidentificação deixa de ser razoavelmente possível ([12-anonimizacao](./12-anonimizacao.md)).
41. **DEVE** definir, com o jurídico, quando a obrigação de guarda (prova, norma fiscal, financeira, trabalhista) **prevalece** sobre o pedido de eliminação, qual parte do histórico permanece, por quanto tempo e com que restrição de uso ([15-direitos-do-titular](./15-direitos-do-titular.md)). Porque: não existe regra técnica que resolva o conflito; existe política decidida e documentada.
42. **DEVE** restringir o acesso à trilha pelo princípio do menor privilégio e **registrar quem consulta** trilha com dado pessoal. Porque: a trilha concentra o histórico completo do titular.
43. **EVITAR** hash simples de dado pessoal de baixa entropia (documento, telefone, data de nascimento) como "anonimização" na trilha. Porque: é reversível por enumeração.

### Consulta e reconstituição

44. **DEVE** permitir consulta por entidade (histórico ordenado), por ator, por intervalo de tempo, por operação e por identificador de correlação/lote. Porque: disputa e investigação partem de pontos de entrada diferentes.
45. **DEVE** permitir **reconstituir o estado de uma entidade em uma data**, em duas variantes: "como era de fato na data D" (tempo efetivo) e "o que o sistema sabia na data D" (tempo de registro). Porque: disputa e auditoria perguntam as duas coisas.
46. **DEVERIA** reconstituir por reaplicação do histórico sobre um instantâneo anterior (instantâneos periódicos limitam o custo), e **validar** a reconstituição contra o estado atual. Porque: reconstituir só de diffs desde a origem fica caro; sem validação, erros se acumulam.
47. **DEVE** gerar saída de evidência: exportação legível, com identificação da fonte, intervalo, parâmetros de consulta, resultado da verificação de integridade e instante da extração. Porque: o consumidor (jurídico, auditor, regulador) precisa citar o que apresenta.
48. **DEVERIA** manter a consulta de trilha **separada** do banco transacional (cópia ou armazenamento próprio) e protegida contra consulta pesada. Porque: investigação não pode degradar a operação.
49. **EVITAR** consulta que aceite edição em linha ("corrigir histórico"). Porque: converte a ferramenta de prova em ferramenta de adulteração; correção é novo registro.

### Uso em disputa e conformidade

50. **DEVE** documentar a **cadeia de custódia** da trilha: onde é gravada, quem a administra, como é protegida, como e quando é verificada, e como é exportada. Porque: o valor probatório depende de demonstrar o processo, não só o conteúdo.
51. **DEVERIA** ensaiar periodicamente um "cenário de disputa": escolher uma entidade, reconstituir o estado em data passada, apontar o ator da última mudança, provar integridade e entregar a evidência, medindo o tempo. Porque: auditoria que nunca foi exercitada falha no primeiro uso real.
52. **DEVE** entregar o histórico a pedido do titular ou do regulador apenas dentro do escopo legal e com filtragem de dados de terceiros e de dados internos de segurança. Porque: a trilha mistura informações de várias pessoas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Entidade com valor financeiro, regulatório ou contratual | Histórico por campo, com ator, motivo e tempo efetivo | Histórico por registro ou só criação/exclusão |
| Dado derivado e reproduzível | Não auditar mudanças | Auditar a fonte, não o derivado |
| Negócio admite correção retroativa ou vigência futura | Guardar tempo efetivo e tempo de registro | Só tempo de registro |
| Dado pessoal precisa aparecer como valor na trilha | Valor cifrado em área separada, chave por titular; cadeia só com resumos | Registrar apenas que o campo mudou |
| Dado pessoal não precisa aparecer | Registrar fato, não conteúdo | — |
| Escrita possível fora da aplicação (administração direta, cargas) | Captura no armazenamento + contexto da aplicação + reconciliação periódica | Captura só na aplicação (aceitar o risco por escrito) |
| Entidade crítica e registro não pôde ser gravado | Falhar a operação | Enfileirar com garantia e alarmar |
| Adulteração por insider é ameaça real | Encadeamento + âncora externa + autenticação com chave fora do alcance + verificação agendada | Encadeamento simples e controle de acesso (aceitar o risco por escrito) |
| Trilha de grande volume e verificação por terceiros | Árvore de resumos com compromissos assinados e provas | Cadeia linear com verificação por segmentos |
| Trilha em litígio ou sob retenção legal | Suspender expiração | Expirar por política |
| Pedido de eliminação de titular com histórico retido por obrigação legal | Reter o mínimo exigido, restringir uso, eliminar o restante, registrar a decisão | Eliminar conteúdo (destruir chave) e manter o esqueleto do evento |
| Muita leitura histórica pesada | Armazenamento de consulta separado, instantâneos periódicos | Consulta no banco transacional com limite |

> Nota (posição minoritária): parte da literatura de arquitetura trata o **log de eventos imutável como fonte da verdade** e deriva o estado dele, de modo que a auditoria vem de graça. Para a maioria dos sistemas de negócio com estado mutável, a posição dominante é manter a trilha como registro dedicado e verificável; adotar o log de eventos como fonte da verdade é uma decisão de estilo ([arquitetura-e-estilos](../arquitetura-e-estilos/)) que não elimina a necessidade de política de retenção, de proteção de dado pessoal e de evidência de adulteração.

> Nota (posição divergente sobre eliminação): fontes divergem sobre se pseudonimização ou crypto-shredding bastam como eliminação. A posição cautelosa, adotada aqui, é que bastam **apenas** quando, após a destruição da chave ou da correspondência, a reidentificação deixa de ser razoavelmente possível; a decisão final é jurídica, não técnica.

## Checklist

**Ao planejar**

- [ ] Cada entidade do inventário tem decisão registrada: audita ou não, granularidade, retenção.
- [ ] Campos pessoais classificados e com decisão: valor, valor protegido ou só o fato.
- [ ] Esquema do registro define ator, ator delegante, tempo de registro, tempo efetivo, origem, correlação, motivo, versão de esquema.
- [ ] Mapa de **todas** as vias de escrita (aplicação, jobs, importações, administração direta, suporte, migrações).
- [ ] Modelo de ameaça escrito: contra quem a trilha é resistente, com âncora externa se a ameaça incluir insider.
- [ ] Comportamento em falha do registro definido por criticidade.
- [ ] Retenção da trilha definida, com suspensão por retenção legal e expiração verificável.
- [ ] Estratégia de eliminação de dado pessoal na trilha decidida e validada com o jurídico.
- [ ] Trilha incluída em backup, restore testado e arquivamento.
- [ ] Papéis separados: quem altera dado de negócio não altera a trilha.

**Ao revisar**

- [ ] Toda mudança, inclusive em lote e correção manual, gera registro com motivo e ator.
- [ ] Registro gravado na mesma transação (ou entrega garantida) da mudança.
- [ ] Reconciliação entre estado atual e histórico roda e alarma divergência.
- [ ] Nenhuma interface ou rotina atualiza ou apaga registro de auditoria fora do processo de expiração.
- [ ] Verificação de integridade agendada, com alerta, e âncora fora do controle de quem poderia adulterar.
- [ ] Nenhum segredo nem dado pessoal desnecessário nos valores registrados.
- [ ] Exclusão de titular testada de ponta a ponta: conteúdo da trilha inacessível, cadeia ainda válida.
- [ ] Reconstituição do estado em data passada testada nas duas variantes (efetivo e conhecido).
- [ ] Acesso à trilha restrito e registrado.
- [ ] Exercício de "cenário de disputa" realizado e medido.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Auditoria só no caminho principal da aplicação; scripts e administração direta sem rastro | Captura no armazenamento mais contexto da aplicação; reconciliação periódica; restringir escrita direta |
| Tabela de auditoria que o administrador do dado de negócio consegue editar ou apagar | Separar privilégios; append-only; encadeamento e âncora externa |
| Registro só com "usuário alterou registro X" | Campos alterados, valores anterior/novo (ou referência), origem, motivo |
| Campo de ator com nome de exibição ou e-mail mutável | Identificador estável; papel exercido; ator delegante |
| Carimbo de tempo vindo do cliente | Tempo atribuído no servidor, relógios sincronizados, sequência monotônica |
| Só uma data (a do registro), impossível responder "qual era o estado em D" | Tempo efetivo e tempo de registro separados |
| Cadeia de resumos sem âncora externa e sem verificação | Ancorar periodicamente e verificar de modo agendado |
| "Imutável" afirmado sem modelo de ameaça | Documentar contra quem vale e o que é apenas detectável |
| Valores de campos pessoais copiados integralmente para a trilha, sem política de eliminação | Registrar o fato, não o conteúdo; ou valor cifrado com chave por titular |
| Pedido de eliminação atendido apagando a linha na tabela principal e ignorando a trilha | Tratar a trilha como parte do escopo de eliminação, com a estratégia definida |
| Hash simples de documento ou telefone na trilha como "anonimização" | Pseudônimo com tabela de correspondência eliminável, ou omitir o valor |
| Trilha expira por rotina de limpeza que se confunde com adulteração | Expirar por segmento com marca de corte assinada e registro da expiração |
| Backup da trilha restaurado ressuscita dado eliminado ou quebra a cadeia | Política de restore que reaplica eliminações; verificação de integridade após restore |
| Falha ao gravar auditoria ignorada (log de erro e segue) | Fail-closed para o crítico; fila com garantia e alarme para o restante |
| Trilha consultada diretamente no banco transacional por investigações pesadas | Armazenamento de consulta separado |
| "Corrigir" registro de auditoria errado editando a linha | Novo registro de correção referenciando o anterior |
| Correção manual aceita sem motivo nem aprovação | Motivo estruturado obrigatório e aprovação registrada |
| Trilha nunca testada como prova | Exercício periódico de cenário de disputa |

## Exemplo agnóstico

Esquema neutro da trilha, com separação entre o que é imutável e o que é pessoal:

```
audit_event                      -- append-only; sem UPDATE/DELETE pela aplicação
  partition_key     text          -- partição da cadeia: pequena, em geral a entidade
  seq               bigint        -- sem lacunas por partição; único (partition_key, seq)
  event_id          uuid
  schema_version    int
  entity_type       text
  entity_id         text          -- id interno; se for de pessoa, é pseudônimo
  operation         text          -- CREATE | UPDATE | DELETE | RESTORE | STATUS_CHANGE
  actor_id          text          -- estável
  actor_role        text          -- papel exercido no ato
  on_behalf_of      text null     -- quem pediu, se o ator for sistema
  origin            text          -- UI | API | JOB | IMPORT | MANUAL_FIX | INTEGRATION
  correlation_id    text          -- requisição ou lote
  reason_code       text null
  reason_text       text null
  effective_at      timestamp null  -- quando vale no mundo real
  recorded_at       timestamp       -- servidor, UTC
  changes_plain     json            -- só campos não pessoais: {campo: {old, new}}
  changes_enc_ref   text null       -- ponteiro para valores pessoais cifrados
  pii_commit        bytes null      -- MAC dos valores pessoais, com chave do titular; entra em this_hash
  prev_hash         bytes           -- resumo do registro anterior
  this_hash         bytes           -- resumo(prev_hash || campos canônicos)
  auth_tag          bytes null      -- assinatura/MAC com chave fora da aplicação

audit_pii_vault                  -- área separada
  changes_enc_ref   text pk
  subject_key_id    text           -- chave por titular
  ciphertext        bytes
  nonce             bytes

audit_chain_head                 -- uma linha por partição; é ela que serializa a cadeia
  partition_key     text pk
  seq               bigint
  hash              bytes

audit_anchor                     -- fora do controle do operador da aplicação
  partition_key     text
  upto_seq          bigint
  root_hash         bytes
  anchored_at       timestamp
  anchored_by       text           -- sistema/responsável independente
```

Escrita (pseudocódigo):

```
function updateEntity(entity, newValues, ctx):
  begin transaction
    old = load(entity)
    save(entity, newValues)
    plain, pii = split(diff(old, newValues), classification)
    ref    = pii.empty ? null : vault.put(encrypt(pii, keyFor(entity.subject)))
    commit_pii = pii.empty ? null : mac(integrityKeyFor(entity.subject), canonical(pii))
    head = select audit_chain_head where partition_key = partition for update   -- trava até o commit
    ev = {partition_key: partition, seq: head.seq + 1, ..., ctx.actor, ctx.reason, ctx.origin, ctx.correlation,
          effective_at: ctx.effectiveAt, recorded_at: serverNow(),
          changes_plain: plain, changes_enc_ref: ref, pii_commit: commit_pii, prev_hash: head.hash}
    ev.this_hash = hash(head.hash || canonical(ev))
    insert audit_event ev; update audit_chain_head set seq = ev.seq, hash = ev.this_hash
  commit            -- falha ao gravar ev aborta a mudança (entidade crítica)
-- custo: escritas da mesma partição ficam em fila. Se a partição for disputada, grave o evento sem
-- resumo na transação e deixe um escritor único encadear depois, na ordem de confirmação;
-- o trecho ainda não encadeado não tem proteção contra adulteração.

job every N minutes:
  for each partition com eventos novos:
    anchorExternally(partition, head.seq, head.hash)   -- outro domínio de controle

job daily:
  verifyChain(partition, from=lastVerified, to=head) -- recalcula this_hash, confere seq sem lacuna e, com chave viva, pii_commit
  verifyAnchors()                              -- compara com audit_anchor externo
  reconcile(currentState, replay(audit_event)) -- detecta escrita fora do caminho
```

Reconstituição em data D:

```
function stateAt(entityId, D, mode):
  -- instantâneo é por instante de registro: não serve à vigência, que pode mudar por evento retroativo
  snapshot = (mode == EFFECTIVE ? empty(seq=0) : latestSnapshot(entityId, before=D))
  events = audit_event where entity_id = entityId
           and (mode == EFFECTIVE ? coalesce(effective_at, recorded_at) <= D : recorded_at <= D)
           and seq > snapshot.seq
           order by (mode == EFFECTIVE ? (coalesce(effective_at, recorded_at), seq) : seq)
  return replay(snapshot, events)    -- campos pessoais exigem chave viva
```

Eliminação de titular:

```
function eraseSubject(subjectId):
  -- sub-tarefa da trilha no pedido do tópico 07: a consulta ao ponto central, a segregação do que está
  -- sob obrigação de reter e a janela de destruição são as de eliminar_por_chave (regras 26 a 29)
  retained = vault rows sob guarda obrigatória ou suspensão
  se retained: recifrar sob chave própria da obrigação; restrict use; log decision
  destroyKey(keyFor(subjectId)); destroyKey(integrityKeyFor(subjectId))   -- o resto do vault fica ilegível
  tombstone vault rows (opcional)
  insert audit_event(op=ERASE_SUBJECT, entity_id=surrogate, reason=request)
  -- cadeia intacta: this_hash cobre pii_commit, que não pode ser testado por força bruta sem a chave
```

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 11 (Stream Processing: imutabilidade, auditabilidade, derivação de estado) e cap. 12 — página oficial da editora tentada (https://oreilly.com/library/view/designing-data-intensive-applications/9781491903063), acesso negado (HTTP 403); (não aberto: citado por conhecimento consolidado, cap. 11) — embasa: trilha append-only como registro mais fiel que sobrescrita, e custo de reconstituição/instantâneos; confirmado por Fowler (Audit Log) e pelo artigo de Crosby e Wallach.
- Richard T. Snodgrass, *Developing Time-Oriented Database Applications in SQL* — (não aberto: citado por conhecimento consolidado, caps. sobre tempo de transação e tempo válido) — embasa: separação entre tempo efetivo e tempo de registro; confirmado por Fowler (Temporal Property).
- Martin Fowler, *Patterns of Enterprise Application Architecture* / material "Analysis Patterns" e eaaDev (páginas abertas abaixo) — embasa: Audit Log e histórico temporal.

**Artigos/papers**

- Scott A. Crosby e Dan S. Wallach, *Efficient Data Structures for Tamper-Evident Logging*, USENIX Security 2009 — https://www.usenix.org/legacy/event/sec09/tech/full_papers/crosby.pdf — embasa: modelo logger não confiável/clientes/auditores, tamper-evidence só existe com auditoria, compromissos assinados, provas de pertinência e de consistência incremental, estrutura em árvore de histórico com provas logarítmicas, exclusão acordada de eventos antigos com prova de que nada indevido foi removido, forward integrity como modelo clássico.
- Bruce Schneier e John Kelsey, *Secure Audit Logs to Support Computer Forensics*, ACM TISSEC 1999 — https://www.schneier.com/academic/archives/1999/05/secure_audit_logs_to.html — embasa: apenas o resumo (abstract) foi lido: entradas anteriores ao comprometimento ilegíveis e não modificáveis ou destruíveis sem detecção, método barato; os detalhes de cadeia de resumos e evolução de chave vêm do texto de Crosby e Wallach e de conhecimento consolidado (o PDF completo não foi legível por ferramenta).

**Blogs**

- Martin Fowler, *Audit Log* — https://martinfowler.com/eaaDev/AuditLog.html — embasa: registro de evento com data de validade e data de registro, valores anterior e novo, implementação em arquivo ou tabela, limitação de leitura e processamento conforme o log cresce.
- Red Gate Simple Talk, *It's 2026. Why are databases still failing GDPR compliance audits?* — https://www.red-gate.com/simple-talk/databases/its-2026-why-are-databases-still-failing-gdpr-compliance-audits/ — embasa: tensão entre log de auditoria e eliminação, registrar o que aconteceu sem o conteúdo alterado, definir antes o conteúdo da entrada, política de retenção como controle técnico, lacuna sobre retenção do próprio log, backups que reintroduzem dado eliminado.
- DEV Community (VeritasChain), *Crypto-shredding: how immutable audit logs and GDPR coexist* — https://dev.to/veritaschain/crypto-shredding-how-immutable-audit-logs-and-gdpr-coexist-2h7g — embasa: separar cadeia (só resumos) de blobs cifrados com chave por usuário, destruição da chave como eliminação, limitações (custódia da chave, metadados, granularidade); fonte secundária, usada apenas para o padrão.

**Sites/guias de referência**

- Martin Fowler, *Temporal Property* (eaaDev) — https://martinfowler.com/eaaDev/TemporalProperty.html — embasa: tempo efetivo × tempo de registro, e consulta "o que valia em D" × "o que o sistema sabia em D" com exemplo de correção retroativa.
