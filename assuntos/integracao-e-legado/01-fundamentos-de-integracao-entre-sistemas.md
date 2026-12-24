---
assunto: integracao-e-legado
topico: fundamentos-de-integracao-entre-sistemas
resumo: "Estilos básicos de integração (arquivo, banco compartilhado, chamada remota, mensageria), tipos de acoplamento, dono do contrato e critérios de escolha."
quando_ler: "ao decidir como dois sistemas vão trocar dados ou comportamento, antes de escolher o mecanismo de uma integração nova."
relacionados: [integracao-e-legado/02-padroes-de-integracao-empresarial, integracao-e-legado/04-camada-anticorrupcao, integracao-e-legado/05-integracao-via-banco-compartilhado, integracao-e-legado/06-consumo-de-apis-de-terceiros, integracao-e-legado/12-integracao-por-arquivo, integracao-e-legado/13-integracao-em-lote, integracao-e-legado/18-operacao-e-observabilidade-de-integracoes, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao]
---
# Fundamentos de integração entre sistemas

## Conceitos

**Integração** é fazer sistemas desenvolvidos separadamente trocarem dados ou invocarem comportamento um do outro. Cada sistema nasce com seu próprio modelo, ciclo de release, plataforma e dono. Integrar é criar uma dependência entre eles; o trabalho de projeto consiste em escolher que dependência criar e quão estreita.

### Por que integrar é difícil

1. **A rede é pouco confiável.** Entre emissor e receptor há vários elos; cada um pode atrasar, perder ou duplicar dados.
2. **A rede é lenta.** Uma chamada remota custa ordens de grandeza mais que uma chamada local. Um desenho que funciona dentro de um processo pode ficar inviável quando as partes viram sistemas separados.
3. **Os sistemas são diferentes.** Linguagem, plataforma, formato de dados e, sobretudo, significado dos termos divergem. "Cliente" em um sistema não é "cliente" em outro.
4. **Tudo muda.** Uma alteração em um lado quebra o outro. Quanto mais suposições um sistema faz sobre o parceiro, mais frágil é a relação.
5. **Os lados têm donos e calendários diferentes.** Você raramente consegue alterar os dois ao mesmo tempo.

### Os quatro estilos básicos

| Estilo | Como funciona | Natureza |
|---|---|---|
| **Transferência de arquivo** | Um sistema produz um arquivo com dados; outro o consome depois. | Assíncrono, em lote, só dados. |
| **Banco compartilhado** | Vários sistemas leem e escrevem nas mesmas tabelas. | Dados em comum, acesso direto, sem camada intermediária. |
| **Chamada remota** | Um sistema expõe operações; outro as invoca e espera o resultado. | Síncrono por padrão; dados e comportamento. |
| **Mensageria** | Sistemas trocam pequenos pacotes de dados por um intermediário que guarda e entrega. | Assíncrono; dados e comando/evento. |

Os estilos são listados em ordem crescente de sofisticação: cada um tenta corrigir deficiências do anterior (arquivo é pouco oportuno; banco compartilhado acopla esquema; chamada remota é frágil à indisponibilidade; mensageria é a menos intuitiva e exige aprendizado). Um mesmo sistema usa estilos diferentes com parceiros diferentes e até com o mesmo parceiro em fluxos diferentes.

### Os critérios que diferenciam os estilos

- **Acoplamento:** quantas suposições um lado faz sobre o outro.
- **Simplicidade:** quanto código de integração e quanta alteração nos sistemas existentes.
- **Tecnologia exigida:** custo, dependência de fornecedor e habilidades necessárias.
- **Formato de dados:** se há acordo, se há tradutor, como o formato evolui.
- **Oportunidade dos dados:** quão rápido o dado chega a quem precisa. Trocas pequenas e frequentes envelhecem menos que lotes grandes.
- **Dados ou funcionalidade:** se só se compartilham dados ou se também se invoca comportamento.
- **Assincronia:** se o chamador pode seguir sem esperar, o que importa quando o outro lado está fora do ar.

### Formas de acoplamento

| Acoplamento | O que significa | Sintoma de que é forte |
|---|---|---|
| **Temporal** | Os dois lados precisam estar no ar ao mesmo tempo. | Chamada síncrona falha quando o parceiro está parado. |
| **De disponibilidade** | A disponibilidade do meu sistema depende da do parceiro. Consequência do temporal, somada ao volume de chamadas na cadeia. | Queda do parceiro derruba minhas operações principais. |
| **De formato** | Os dois lados dependem da mesma estrutura física dos dados (campos, tipos, ordem, codificação). | Adicionar um campo exige deploy coordenado. |
| **De semântica** | Os dois lados compartilham o mesmo significado de entidades, estados e regras. | Mudar o que "pedido cancelado" significa quebra o consumidor sem erro de formato. |
| **De implementação** | O consumidor conhece detalhes internos do produtor (tabelas, classes, ordem de passos). | Refatoração interna do produtor quebra consumidores. |
| **De domínio** | Um sistema precisa do outro para realizar sua própria função de negócio. | Irredutível: é a dependência real do negócio. |

Acoplamento de domínio é o mínimo que existe porque os sistemas colaboram; os demais tipos são o excesso que o desenho pode reduzir. Acoplamento de semântica é o mais difícil de ver e de reduzir: nenhum esquema de dados o expressa por completo.

### Dono do contrato

O **contrato** é tudo que o consumidor pode assumir sobre o produtor: operações, formatos, significados, garantias de tempo e de ordem, regras de mudança. Cada estilo distribui a propriedade de forma diferente:

- **Arquivo:** o produtor define o layout; o consumidor adapta. O contrato é o layout mais a agenda de entrega.
- **Banco compartilhado:** o esquema serve a todos, então ninguém o possui de fato; mudanças são negociadas entre todos os times (ou por um grupo de dados central). É o estilo em que o contrato é menos claro.
- **Chamada remota:** o provedor da operação publica e evolui a interface; o consumidor deve tolerar mudanças compatíveis.
- **Mensageria:** o emissor define o formato e o significado da mensagem; o receptor se adapta, ou ambos concordam em um formato intermediário e o intermediário traduz.

Regra geral: o dono de um dado ou capacidade é quem publica o contrato; o consumidor se adapta ao publicado, não o contrário. A exceção é quando o consumidor tem poder de negociação (sistema próprio) e pode pedir garantias específicas, por exemplo registrando como testes o que usa do contrato.

### Sistema próprio versus sistema fora do seu controle

| Aspecto | Sistema próprio | Terceiro ou legado |
|---|---|---|
| Contrato | Negociável; evolui em conjunto. | Dado; você se adapta. Mudanças chegam sem aviso ou com aviso curto. |
| Ambiente de teste | Controlável. | Limitado, incompleto ou inexistente. |
| Disponibilidade | Você conhece e influencia. | Opaca; sem garantia que você controle. |
| Semântica | Documentável e corrigível. | Frequentemente implícita, com comportamento real divergente do documentado. |
| Estratégia | Reduzir acoplamento pelo desenho conjunto. | Isolar: tradutor na borda, tolerância a mudanças, validação do que chega, reconciliação. |

Quando o outro lado não é seu, o sistema de integração assume a responsabilidade de **proteger o seu modelo**: converte o que chega para seu vocabulário e falha de forma contida. Ver [camada anticorrupção](./04-camada-anticorrupcao.md), [consumo de APIs de terceiros](./06-consumo-de-apis-de-terceiros.md) e [entendimento e encapsulamento de sistemas legados](./14-encapsulamento-de-sistemas-legados.md).

### Propriedades de toda integração de produção

1. **Rastreabilidade:** dá para seguir um dado ou operação de ponta a ponta com um identificador de correlação.
2. **Repetibilidade (idempotência):** reenviar ou reprocessar a mesma troca não produz efeito duplicado.
3. **Tolerância a falha parcial:** a queda, lentidão ou resposta inválida do parceiro não derruba o sistema nem corrompe dados.
4. **Observabilidade:** taxa de sucesso, latência, atraso e pendências são visíveis.
5. **Recuperabilidade:** o que falhou pode ser reprocessado ou reconciliado depois.
6. **Evolução controlada:** mudanças de formato e semântica não exigem sincronização de releases.

Detalhes de operação em [operação e observabilidade de integrações](./18-operacao-e-observabilidade-de-integracoes.md).

### Fronteiras do tópico

- Estilos arquiteturais do próprio sistema: ver [arquitetura-e-estilos](../arquitetura-e-estilos/).
- Design de APIs: ver [apis-e-contratos](../apis-e-contratos/).
- Transporte, entrega e semânticas de mensagens: ver [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).
- Modos de falha de sistemas distribuídos: ver [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/) e [sistemas-distribuidos-e-consistencia](../sistemas-distribuidos-e-consistencia/).
- Catálogo de padrões de mensageria: ver [padrões de integração empresarial](./02-padroes-de-integracao-empresarial.md).

## Regras

1. **DEVE** decidir o estilo de integração por fluxo, não por sistema, avaliando acoplamento, oportunidade do dado, necessidade de invocar comportamento e disponibilidade esperada. Porque: sistemas diferentes e fluxos diferentes do mesmo par têm requisitos diferentes, e um estilo único para tudo força concessões.
2. **DEVE** identificar quem é o dono do contrato antes de projetar a integração e registrar isso. Porque: sem dono, mudanças quebram o parceiro sem ninguém responsável pela compatibilidade.
3. **DEVE** tratar um sistema fora do seu controle como fronteira hostil: validar o que chega, converter para o modelo interno na borda e não deixar o modelo do parceiro vazar para dentro. Porque: você não controla quando nem como ele muda.
4. **DEVE** tornar toda operação de integração repetível com segura reexecução (chave de idempotência ou efeito naturalmente idempotente). Porque: redes falham, retentativas e reprocessamentos são inevitáveis e duplicação silenciosa corrompe dados.
5. **DEVE** propagar um identificador de correlação em toda troca e registrá-lo nos dois lados. Porque: sem ele, um incidente de integração não pode ser reconstruído.
6. **DEVE** definir, para cada integração síncrona, tempo limite, comportamento em falha e o que o usuário vê quando o parceiro está fora. Porque: chamada remota sem limite transforma lentidão do parceiro em indisponibilidade própria.
7. **DEVERIA** preferir trocas assíncronas quando o resultado não é necessário para responder ao usuário na mesma interação. Porque: elimina acoplamento temporal e de disponibilidade.
8. **DEVERIA** publicar só o necessário e esconder detalhes internos (tabelas, estados intermediários, nomes de classes). Porque: o que é exposto vira contrato e trava a evolução interna.
9. **DEVERIA** tolerar campos desconhecidos e ignorar o que não usa (leitor tolerante), validando só o que consome. Porque: reduz acoplamento de formato e permite que o produtor evolua de forma compatível.
10. **DEVERIA** versionar o significado de mudanças incompatíveis e conviver com duas versões durante a migração, em vez de substituir de uma vez. Porque: consumidores migram em tempos diferentes.
11. **DEVERIA** prever reconciliação periódica para integrações com parceiros que não garantem entrega ou que você não controla. Porque: perdas silenciosas só são detectáveis por comparação.
12. **EVITAR** banco compartilhado entre sistemas com donos diferentes. Porque: o esquema vira contrato implícito e geral, mudar exige negociação com todos, e o acoplamento é profundo. Ver [integração via banco compartilhado](./05-integracao-via-banco-compartilhado.md).
13. **EVITAR** tratar chamada remota como chamada local (granularidade fina, loops de chamadas, sem limite de tempo). Porque: latência, falhas parciais e semântica de retentativa não existem localmente.
14. **EVITAR** que o consumidor leia diretamente os dados internos do produtor. Porque: isso é acoplamento de implementação; compartilhe por interface publicada ou por cópia somente leitura gerada para esse fim.
15. **EVITAR** colocar regra de negócio no mecanismo de transporte ou no intermediário. Porque: a lógica fica escondida, difícil de testar e de versionar; os sistemas nas pontas devem conter a inteligência, o meio deve ser simples.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O chamador precisa do resultado para continuar a mesma interação (consulta, validação, cálculo) | Chamada remota síncrona com tempo limite, fallback e idempotência para escritas | Use assíncrono |
| O parceiro pode estar fora do ar e o trabalho pode esperar | Mensageria (fila com persistência) ou arquivo com agenda | Chamada síncrona com disjuntor e degradação |
| O dado deve chegar rápido ao consumidor, em pequenas unidades | Mensageria ou notificação de evento | Lote periódico |
| O volume é grande, o parceiro só sabe produzir ou consumir arquivos, ou o processo é de fechamento periódico | Transferência de arquivo/lote ([arquivo](./12-integracao-por-arquivo.md), [lote](./13-integracao-em-lote.md)) | Fluxo contínuo |
| O consumidor precisa de uma cópia dos dados do produtor para consulta | Réplica somente leitura alimentada por eventos ou extração, com dono único | Chamada remota a cada consulta, se latência e disponibilidade permitirem |
| Vários consumidores precisam saber do mesmo fato | Publicar evento (mensageria com múltiplos assinantes) | Chamada ponto a ponto, aceitando multiplicação de acoplamentos |
| O parceiro só oferece consulta, sem avisar mudanças | Consulta periódica incremental ([polling](./10-polling-e-sincronizacao-incremental.md)) | Se oferece notificação, [consumir webhook](./09-consumo-de-webhooks-de-terceiros.md) com reconciliação |
| O parceiro envia notificações | Aceitar, validar, persistir e processar depois; reconciliar ([reconciliação](./11-reconciliacao-com-sistemas-externos.md)) | Polling |
| Os dois sistemas são seus e estão sendo separados | Cada um com seu banco; troca por interface ou mensageria | Banco compartilhado só como etapa transitória, com prazo e dono |
| O sistema é legado, sem interface utilizável | Encapsular na borda com tradutor ([legado](./14-encapsulamento-de-sistemas-legados.md)); em último caso, extração de arquivo ou leitura do banco por réplica somente leitura | Reescrever, se o custo for justificado |
| O contrato do parceiro é instável ou tem semântica própria divergente | Camada anticorrupção e modelo interno desacoplado ([camada anticorrupção](./04-camada-anticorrupcao.md)) | Uso direto do modelo do parceiro, só para integrações descartáveis |
| Há vários provedores possíveis para a mesma capacidade | Interface interna única com adaptadores por provedor ([fornecedores](./17-dependencia-de-fornecedores-e-multiplos-provedores.md)) | Acoplar a um provedor e aceitar a saída cara |

> Nota (posição minoritária): parte da literatura de microservices prefere chamada síncrona de requisição-resposta como padrão por ser mais simples de entender e depurar, deixando mensageria para fluxos de eventos. A posição dominante em integração empresarial, adotada aqui, é preferir assíncrono quando o fluxo permite, por reduzir acoplamento temporal. As duas concordam em evitar banco compartilhado entre donos diferentes.

> Nota (posição minoritária): o banco compartilhado é defensável em um nicho: sistemas de um mesmo time, ciclo de release único, esquema pequeno e estável, e necessidade de visibilidade imediata de mudanças. Fora disso, a recomendação é evitá-lo.

## Checklist

**Ao planejar**

- [ ] Listei o par de sistemas, o fluxo, o sentido do dado e quem é o dono de cada informação trocada.
- [ ] Identifiquei se o outro lado é próprio, de terceiro ou legado e o que posso exigir dele.
- [ ] Defini se o resultado é necessário na mesma interação (síncrono) ou pode esperar (assíncrono).
- [ ] Defini oportunidade requerida do dado (tempo real, minutos, diário) e volume.
- [ ] Defini o contrato: formato, significado, garantias, regras de mudança, canal de aviso de mudança.
- [ ] Defini o que acontece quando o parceiro está fora: espera, degrada ou falha para o usuário.
- [ ] Defini chave de idempotência e identificador de correlação.
- [ ] Defini como detectar e corrigir divergência (reconciliação) e quem atua nela.
- [ ] Defini ambiente de teste e como simular o parceiro.
- [ ] Avaliei os seis tipos de acoplamento e registrei os que aceito conscientemente.

**Ao revisar**

- [ ] Nenhum sistema lê ou escreve diretamente nos dados internos de outro dono.
- [ ] Toda chamada síncrona tem tempo limite e tratamento de falha definidos.
- [ ] Reenvio da mesma mensagem, arquivo ou chamada não duplica efeito.
- [ ] O modelo do parceiro não aparece dentro do domínio interno; a conversão está na borda.
- [ ] Campos desconhecidos e valores inesperados do parceiro não derrubam o processamento.
- [ ] Dá para seguir uma operação de ponta a ponta com um identificador comum nos registros dos dois lados.
- [ ] Atraso, pendências e taxa de erro da integração são visíveis e têm alerta.
- [ ] Existe plano para mudança incompatível de formato ou significado.
- [ ] A regra de negócio mora nos sistemas, não no meio de transporte.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Dois sistemas de donos diferentes escrevem nas mesmas tabelas | Dar a cada dado um único dono; expor por interface ou réplica somente leitura ([banco compartilhado](./05-integracao-via-banco-compartilhado.md)) |
| Mudar uma coluna exige deploy coordenado de vários sistemas | Introduzir interface publicada e compatibilidade retroativa |
| Chamadas remotas em cascata onde a falha do último derruba o primeiro | Tempo limite, disjuntor, assincronia onde possível |
| Chamada remota feita dentro de laço, uma por item | Operação em lote ou consulta com múltiplos itens; cópia local |
| Timeout ausente ou muito alto na chamada ao parceiro | Limite explícito baseado no orçamento de latência do fluxo |
| Sistema grava localmente e notifica o parceiro em passos separados, sem garantia | Registrar a intenção de envio na mesma transação da gravação e enviar a partir dela |
| Modelo e nomes do parceiro espalhados por todo o código | Tradutor único na borda; modelo interno próprio |
| Integração só funciona "se o outro lado estiver no ar" e sem plano de reprocessamento | Fila ou lote persistente, reprocessamento idempotente |
| Arquivo recebido não é validado nem registrado; falha só aparece no relatório do mês seguinte | Validar na chegada, registrar, rejeitar com motivo, medir atraso |
| Meio de integração contém regras de negócio dispersas | Mover regra para os sistemas; meio só transporta e roteia |
| Todo fluxo entre sistemas usa o mesmo estilo por padrão do time | Escolher por fluxo conforme a tabela de decisões |
| Integração sem identificador comum nos dois lados | Gerar e propagar identificador de correlação |
| Só funciona a integração "feliz"; divergências são descobertas por reclamação do usuário | Reconciliação periódica e métricas de divergência |

Mais antipadrões e critérios em [antipadrões e critérios de escolha](./19-antipadroes-e-criterios-de-escolha-em-integracao.md).

## Exemplo agnóstico

Cenário: o sistema de pedidos (próprio) precisa de confirmação de pagamento do sistema de cobrança (terceiro) e deve informar o sistema de estoque (próprio).

```
# 1. Pagamento: o usuário espera o resultado -> chamada síncrona na borda, protegida.
function autorizarPagamento(pedido):
    # A tentativa só avança, por atualização condicional, depois de a anterior ser recusada.
    chave = pedido.id + ":" + pedido.tentativa
    requisicao = traduzirParaContratoDoTerceiro(pedido)      # tradutor na borda
    requisicao.chaveIdempotencia = chave                      # repetível; outro meio de pagamento, outra tentativa
    requisicao.correlacao = pedido.idCorrelacao               # rastreável
    criou = inserirSeAusente(pagamento, chave, requisicao, estado = "PAGAMENTO_SOLICITADO")  # confirmado antes de chamar
    se nao criou: return estadoAtual(chave)                   # pedido repetido não chama de novo
    try:
        resposta = chamarRemoto(cobranca, requisicao, tempoLimite = 3s)
    catch (TempoEsgotado | ParceiroIndisponivel | ErroInternoDoParceiro):
        registrar(chave, estado = "PAGAMENTO_INDETERMINADO")
        return Pendente
    resultado = traduzirParaModeloInterno(resposta)           # valida e converte: pago ou recusado
    registrar(chave, resultado)
    return resultado
# Rotina periódica: SOLICITADO além do tempo limite (o processo caiu) ou INDETERMINADO
# é resolvido por consulta de status ou repetição com a mesma chave (tópico 06).

# 2. Estoque: fluxo interno, o pedido não precisa esperar -> evento assíncrono.
transacao:
    gravar(pedido, estado = "PAGO")
    gravar(caixaDeSaida, evento = {tipo: "PedidoPago", pedidoId, correlacao, versao: 1})
# Processo separado lê a caixaDeSaida e publica; o estoque consome com
# deduplicação por pedidoId (repetível) e ignora campos desconhecidos.

# 3. Reconciliação diária com a cobrança (terceiro):
externas = listarCobrancas(cobranca, dia)                     # os dois sentidos: o que há aqui e o que há lá
para cada chave em uniao(chaves dos pagamentos do dia, chaves de externas):
    se divergente(pagamento[chave], externas[chave]): abrirDivergencia(chave)
    # inclui "cobrado lá e ausente ou recusado aqui"; corte e classes de diferença no tópico 11
```

Acoplamentos resultantes, aceitos conscientemente: de domínio (pedido precisa de pagamento); temporal só no passo 1, com degradação definida; de formato isolado no tradutor; de semântica coberta pela reconciliação; estoque desacoplado no tempo e na disponibilidade.

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, cap. 1 (Solving Integration Problems Using Patterns) e cap. 2 (Integration Styles) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/IntegrationStylesIntro.html — embasa: os quatro estilos, critérios de comparação (acoplamento, simplicidade, formato, oportunidade, dados versus funcionalidade, assincronia) e a possibilidade de combinar estilos.
- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, cap. 1 (Introduction, Messaging) — https://www.enterpriseintegrationpatterns.com/patterns/messaging/Introduction.html e https://www.enterpriseintegrationpatterns.com/patterns/messaging/Messaging.html — embasa: por que integrar é difícil (rede não confiável, lenta, sistemas diferentes, mudança) e forças e benefícios da mensageria.
- Sam Newman, *Building Microservices*, cap. 4 (Integration) — (não aberto: citado por conhecimento consolidado; confirmado por Fowler abaixo) — embasa: recomendação de evitar banco compartilhado, comparação entre colaboração síncrona e assíncrona e tipos de acoplamento (domínio, temporal, de implementação).
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 4 (Encoding and Evolution) — (não aberto: citado por conhecimento consolidado) — embasa: compatibilidade retroativa e futura de formatos e fluxo de dados entre processos (banco, chamada remota, mensagens).

**Artigos/papers**

- Martin Fowler e James Lewis, *Microservices* — https://martinfowler.com/articles/microservices.html — embasa: dados descentralizados por serviço, endpoints inteligentes e canais simples, contratos dirigidos pelo consumidor, leitor tolerante e responsabilidade do time pelo contrato.

**Blogs**

- Martin Fowler, *IntegrationDatabase* — https://martinfowler.com/bliki/IntegrationDatabase.html — embasa: esquema compartilhado obriga a servir todos, propriedade do esquema negociada, acoplamento profundo.
- Martin Fowler, *ApplicationDatabase* — https://martinfowler.com/bliki/ApplicationDatabase.html — embasa: banco de um só dono, dados compartilhados por serviços ou base somente leitura, evolução mais fácil do esquema.

**Sites/guias de referência**

- Enterprise Integration Patterns, *Integration Styles* — https://www.enterpriseintegrationpatterns.com/patterns/messaging/IntegrationStylesIntro.html — embasa: definição dos quatro estilos e critérios de escolha.
