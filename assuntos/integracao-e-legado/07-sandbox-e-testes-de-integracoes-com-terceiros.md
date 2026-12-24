---
assunto: integracao-e-legado
topico: sandbox-e-testes-de-integracoes-com-terceiros
resumo: "Como desenvolver e testar contra sistemas externos: sandbox do fornecedor e suas lacunas, simuladores próprios, gravação e reprodução, detecção de deriva, simulação de falhas, homologação e primeira entrada em produção."
quando_ler: "ao planejar o ambiente de testes de uma integração nova, ao decidir entre sandbox, simulador próprio ou gravação, ou ao preparar a homologação e a primeira virada para produção de uma integração com terceiro"
relacionados: [integracao-e-legado/06-consumo-de-apis-de-terceiros, integracao-e-legado/08-indisponibilidade-de-terceiros, integracao-e-legado/09-consumo-de-webhooks-de-terceiros, integracao-e-legado/18-operacao-e-observabilidade-de-integracoes, testes-e-qualidade, resiliencia-e-tolerancia-a-falhas]
---
# Sandbox e testes de integrações com terceiros

Este tópico trata do que é específico de testar contra um sistema que você não controla. Técnica e ferramentas de testes de contrato, dublês de teste e hermeticidade em geral e testes em produção em geral estão em [testes-e-qualidade](../testes-e-qualidade/). Chaos engineering está em [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/). Aqui entram apenas os pontos em que o terceiro muda o problema: ambiente de teste que ele fornece, deriva que ele causa sem aviso, e homologação que ele exige.

## Conceitos

**Sandbox do fornecedor.** Ambiente de teste operado pelo terceiro, com credenciais e endereços próprios, que imita a produção sem efeitos reais (sem dinheiro movimentado, sem mensagens entregues, sem registros oficiais). É uma aproximação, não uma réplica. Fornecedores costumam declarar isso: "similar à produção, mas não idêntico".

**Lacuna de fidelidade.** Qualquer diferença observável entre o sandbox e a produção. Um teste que passa no sandbox só prova o que o sandbox reproduz. As lacunas recorrentes são:

| Dimensão | Como costuma divergir |
|---|---|
| Dados | Dados sintéticos, volume pequeno, valores mágicos que forçam resultados; poucos casos raros. |
| Cobertura funcional | Rotas, moedas, regiões, métodos de pagamento ou fluxos ausentes ou simulados; efeitos reais (propagação, entrega, certificados) inexistentes. |
| Autenticação e autorização | Métodos mais simples, código de segundo fator fixo, credenciais independentes das de produção. |
| Limites de taxa | Mais altos, mais baixos ou com janela diferente da produção. |
| Latência e desempenho | Geralmente mais lento ou mais rápido, sem relação com a carga real; teste de carga normalmente proibido. |
| Erros | Só os erros previstos na especificação aparecem; a produção adiciona outros (mesmo contrato de erro, causas novas). |
| Eventos assíncronos | Webhooks sintéticos, sem atraso, duplicata ou desordem reais. |
| Versão | Sandbox pode estar em versão diferente da que será usada em produção. |
| Persistência | Dados podem ser apagados sem aviso; ambiente compartilhado com outros clientes. |

**Dublê do terceiro.** Qualquer componente sob seu controle que responde no lugar do terceiro. Três tipos servem a este tópico:

- **Simulador próprio (fake do terceiro):** implementação funcional simplificada do comportamento do terceiro, com estado, mantida por você.
- **Gravação e reprodução:** o dublê encaminha a chamada ao terceiro real na primeira vez, guarda a resposta e a devolve nas chamadas seguintes. Quando faz isso sozinho, sem configuração prévia, é um *fake autoinicializável*. Parece um cache, mas sem invalidação: o dado gravado fica até alguém regravar.
- **Stub explícito:** respostas escritas à mão para um cenário; útil para casos que o terceiro não consegue produzir.

**Deriva do contrato do fornecedor.** O terceiro altera formato, semântica, limites ou ordem de eventos sem que o seu código mude. É a razão central para ter testes contra o terceiro real, por menores que sejam. O dublê é uma cópia do passado; só um teste contra o real diz se a cópia ainda vale.

**Tipos de falha do terceiro.** *Dentro da especificação:* conexão recusada, erro 5xx, mensagem de erro no corpo. *Fora da especificação:* conexão aceita sem enviar dados, resposta a um byte por segundo, corpo aleatório, corpo gigante, fluxo infinito, resposta de protocolo errado. Os primeiros aparecem em testes de integração comuns; os segundos "acontecem o tempo todo" na produção e só aparecem em teste se forem forçados.

**Homologação.** Etapa exigida por parte dos fornecedores (certificação, validação de casos, revisão de segurança) antes de liberar credenciais de produção. É um contrato de entrada: o fornecedor define casos que sua integração deve passar.

**Verificação em produção com tráfego sintético.** Operação controlada de baixo impacto (consulta, transação mínima reversível, ou conta de teste do próprio fornecedor em produção) que confirma que a integração funciona no ambiente real. Cobre as lacunas que nenhum sandbox fecha.

## Regras

1. **DEVE** tratar o sandbox como fonte de verificação do formato e do fluxo feliz, nunca como prova de comportamento em produção. Porque: o sandbox diverge em dados, limites, erros, latência e efeitos reais.
2. **DEVE** levantar, antes de começar, a lista de lacunas do sandbox do fornecedor (o que é simulado, o que não existe, quais limites valem) e registrar cada uma com a compensação escolhida. Porque: lacuna desconhecida vira defeito em produção; lacuna conhecida vira teste ou verificação específica.
3. **DEVE** isolar o terceiro atrás da fronteira do fornecedor (porta estreita com um adaptador, ou camada anticorrupção) para que sandbox, simulador, gravação e produção sejam intercambiáveis por configuração. Porque: sem esse ponto de troca, todo teste fica acoplado ao ambiente do fornecedor. Intercambiar ambientes do mesmo fornecedor não promete trocar de fornecedor. Ver [04-camada-anticorrupcao](./04-camada-anticorrupcao.md) e [17](./17-dependencia-de-fornecedores-e-multiplos-provedores.md), regras 5 e 8.
4. **DEVE** manter credenciais, endereços e identificadores de sandbox e produção separados e impossíveis de misturar (configuração distinta por ambiente, validação na inicialização, falha explícita se o ambiente declarado não bate com o endereço). Porque: o erro caro é rodar teste destrutivo em produção ou enviar dado real ao sandbox.
5. **DEVE** fixar a versão da API do terceiro no teste e em produção, e testar a versão que será entregue. Porque: sandbox e produção podem estar em versões diferentes e a versão padrão pode mudar.
6. **DEVE** ter uma suíte de verificação do dublê contra o terceiro real (ou contra o sandbox) que compara a estrutura das respostas com a gravada ou simulada, executada em agenda própria e fora do caminho de entrega. Porque: sem ela, o dublê envelhece sem aviso. Ver técnica de testes de contrato em [testes-e-qualidade](../testes-e-qualidade/).
7. **DEVE** tratar falha da suíte de deriva como sinal de trabalho (atualizar dublê e código, abrir conversa com o fornecedor), não como bloqueio automático de entrega. Porque: a mudança é do terceiro, não do seu commit; bloquear o pipeline pune a equipe errada, enquanto ignorar a falha deixa a produção quebrar.
8. **DEVE** testar explicitamente, contra um dublê controlável, os cenários que o sandbox não produz: timeout, lentidão, resposta vazia, corpo inválido, erro de limite de taxa, duplicata, desordem, indisponibilidade parcial e resposta de estado intermediário. Porque: o sandbox só devolve o que o fornecedor programou; a robustez só se prova forçando a falha. Ver [08-indisponibilidade-de-terceiros](./08-indisponibilidade-de-terceiros.md).
9. **DEVE** normalizar a chave de busca da gravação, removendo parâmetros que mudam a cada chamada sem alterar o resultado (carimbos de tempo, identificadores de requisição, nonces). Porque: sem isso a reprodução nunca encontra a gravação.
10. **DEVE** remover segredos e dados pessoais das gravações antes de versioná-las. Porque: respostas gravadas do terceiro real frequentemente carregam tokens e dados de pessoas.
11. **DEVE** usar contas, dados e objetos de teste criados por seu próprio código ou script de preparação, com identificadores previsíveis, e permitir recriá-los do zero. Porque: sandbox pode ser apagado e é compartilhado; objetos criados à mão não se reproduzem.
12. **DEVE** respeitar os limites de taxa do sandbox e, se ele for mais frouxo que a produção, construir a integração para o limite de produção. Porque: o teste que passa em 10 vezes o limite real esconde o erro de limite que só aparece em produção.
13. **DEVE** planejar a primeira entrada em produção como evento próprio: verificação sintética mínima, observabilidade ligada antes do tráfego real, plano de recuo e responsável nomeado. Porque: é onde todas as lacunas restantes se revelam ao mesmo tempo.
14. **DEVERIA** construir simulador próprio quando houver pelo menos um destes: estado que o teste precisa manipular, falhas que o sandbox não gera, sandbox lento, instável, pago ou inexistente, muitos testes concorrentes, ou necessidade de desenvolver offline. Porque: o custo de manter o simulador só se paga quando o sandbox não atende.
15. **DEVERIA** manter o simulador mínimo: implementar só os campos, estados e erros que o seu código usa, derivados de respostas reais observadas e não da documentação. Porque: simulador que tenta reproduzir o terceiro inteiro vira um segundo produto e diverge mais rápido.
16. **DEVERIA** preferir gravação e reprodução para cobrir o formato e o fluxo feliz, e stub explícito ou simulador para falhas e casos raros. Porque: gravação captura o comportamento real sem esforço, mas só do que foi exercitado e gravado.
17. **DEVERIA** rodar o pipeline em estágios: os iniciais contra dublê (rápidos, determinísticos), o último e mais lento contra o sandbox real, e a verificação de deriva em agenda separada. Porque: isola a instabilidade do terceiro do ciclo de feedback.
18. **DEVERIA** assinar os avisos de mudança do fornecedor (anúncios de API, calendário de descontinuação) e ligá-los a uma tarefa de revisão do dublê. Porque: aviso do fornecedor é a forma mais barata de detectar deriva.
19. **DEVERIA** pedir a outra pessoa, de preferência não desenvolvedora, que teste a integração com dados incompletos, inválidos e repetidos antes da homologação. Porque: quem escreveu a integração testa o caminho que imaginou.
20. **EVITAR** gravações sem prazo de revisão. Porque: sem invalidação automática, a gravação é um retrato velho; registre a data e regrave periodicamente.
21. **EVITAR** teste de carga ou de desempenho contra o sandbox do fornecedor. Porque: costuma ser proibido, e latência e capacidade do sandbox não representam a produção.
22. **EVITAR** teste destrutivo ou volumoso contra a produção do terceiro sem avisar o fornecedor. Porque: pode disparar bloqueio, cobrança ou alarme de abuso.
23. **EVITAR** depender de objetos de teste do sandbox (planos, produtos, cupons) no código de produção. Porque: não existem em produção; use identificadores estáveis recriados lá com os mesmos valores.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O fornecedor oferece sandbox estável, gratuito e fiel nos fluxos que você usa | Use o sandbox como estágio final do pipeline e a gravação ou o stub nos estágios rápidos | Construa simulador próprio ou use gravação como base |
| O sandbox é lento, instável, pago, compartilhado ou apagado sem aviso | Ponha dublê nos estágios rápidos; use sandbox só na verificação de deriva e na homologação | Pode usar sandbox direto nos testes de integração |
| Não há sandbox | Use gravação feita contra a produção com chamadas de leitura e dados mínimos, simulador para escrita, e verificação sintética cuidadosa na entrada | Siga o caso com sandbox |
| O terceiro é simples, com poucos endpoints e resposta estável | Gravação e reprodução bastam; faça a verificação de deriva diária ou semanal | Avalie simulador com estado |
| O fluxo depende de estado do terceiro (ciclo de vida de pedido, pagamento, cadastro) | Simulador próprio com máquina de estados mínima, validado contra o real | Gravação por cenário |
| Precisa testar erro, lentidão, limite de taxa ou resposta fora da especificação | Dublê controlável com injeção de falha (atraso, corte, corpo inválido, erro intermitente) | Aceite o risco e registre; não finja que o sandbox cobre |
| O fornecedor muda a API com frequência ou sem aviso | Verificação de deriva diária, comparação estrutural, alerta para o responsável | Semanal ou por evento de aviso do fornecedor |
| O fornecedor exige homologação ou certificação | Trate como projeto: obter a lista de casos cedo, automatizar cada um contra o sandbox, guardar a evidência | Faça a validação interna equivalente e a verificação sintética |
| Só a produção expõe o comportamento (efeito real, propagação, volume) | Verificação sintética em produção com operação de baixo impacto, conta de teste do fornecedor ou transação reversível | Aceite a lacuna, com alarme e recuo |
| Gravação contém dado pessoal ou segredo | Sanitizar na gravação (filtro) e revisar antes de versionar | Não versionar a gravação |
| A verificação de deriva falha | Abrir tarefa: atualizar dublê, código de tradução e, se for quebra, falar com o fornecedor | Se falhou por indisponibilidade do sandbox, repetir e distinguir de deriva |

> Nota (posição minoritária): uma corrente defende que sandbox e dublê não merecem esforço e que o correto é testar só em produção com controles (liberação gradual, monitoramento). A posição dominante, adotada aqui, é combinar: dublê para velocidade e determinismo, sandbox para o formato, produção controlada para o que nenhum dos dois reproduz. Outra nota: em algumas práticas, falha de teste de deriva bloqueia a entrega; a posição dominante é tratá-la como alerta, porque a causa é externa.

## Checklist

**Ao planejar**

- [ ] Lista de lacunas do sandbox levantada (dados, cobertura, autenticação, limites, latência, erros, eventos, versão, persistência) com a compensação de cada uma.
- [ ] Interface própria isolando o terceiro; troca entre sandbox, simulador, gravação e produção por configuração.
- [ ] Credenciais e endereços de sandbox e produção separados, com validação na inicialização.
- [ ] Decisão registrada entre simulador próprio, gravação e stub, por tipo de cenário.
- [ ] Versão da API fixada e igual em teste e produção.
- [ ] Plano de dados de teste: criação por script, identificadores previsíveis, recriação após apagamento.
- [ ] Lista de falhas a simular (timeout, lentidão, corpo inválido, limite de taxa, duplicata, desordem, erro parcial) com cenário de teste para cada uma.
- [ ] Suíte de verificação de deriva e sua agenda definidas; responsável nomeado para tratar falhas.
- [ ] Requisitos de homologação do fornecedor obtidos cedo, com prazo e casos de aceite.
- [ ] Plano da primeira entrada em produção: verificação sintética, observabilidade, recuo, responsável.

**Ao revisar**

- [ ] Nenhum teste automatizado depende de sandbox no caminho rápido do pipeline.
- [ ] Gravações sem segredo nem dado pessoal, com data e prazo de revisão.
- [ ] Chave de reprodução normalizada (sem carimbos de tempo ou identificadores voláteis).
- [ ] Simulador só implementa o que o código usa e foi validado contra respostas reais.
- [ ] Suíte de deriva roda em agenda e alerta; falha não é ignorada nem bloqueia indevidamente.
- [ ] Cenários fora da especificação (conexão sem resposta, corpo gigante, fluxo lento) cobertos.
- [ ] Integração construída para o limite de taxa de produção, não o do sandbox.
- [ ] Código de produção não depende de objetos que só existem no sandbox.
- [ ] Evidência da homologação arquivada; webhooks de produção registrados e verificados.
- [ ] Verificação sintética em produção executada e registrada na primeira entrada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todos os testes de integração chamam o sandbox e o pipeline falha quando ele cai | Dublê nos estágios rápidos; sandbox só no estágio final e na verificação de deriva |
| "Passou no sandbox" é usado como critério de pronto | Exigir também lista de lacunas tratadas e verificação sintética em produção |
| Gravação de meses atrás nunca regravada; produção quebra por mudança de formato | Verificação de deriva em agenda, com data e prazo de revisão nas gravações |
| Simulador próprio com centenas de regras copiadas da documentação | Reduzir ao que o código usa, derivar de respostas reais, validar contra o real |
| Simulador e terceiro divergem e ninguém sabe | Suíte de verificação do simulador contra o real e alerta |
| Reprodução nunca acha a gravação | Normalizar parâmetros voláteis na chave |
| Segredos e dados pessoais em gravações versionadas | Filtrar na gravação; revisar antes de versionar; rotacionar o que vazou |
| Só se testa o erro 500 e a conexão recusada | Adicionar falhas fora da especificação: sem resposta, muito lento, corpo aleatório, enorme, infinito |
| Integração funciona no sandbox e estoura limite de taxa em produção | Construir para o limite de produção; simular erro de limite no dublê |
| Teste de carga disparado contra o sandbox do fornecedor | Testar a sua parte contra dublê com latência injetada; combinar com o fornecedor se precisar de carga real |
| Dados de teste criados à mão e apagados pelo fornecedor | Script de preparação reproduzível |
| Objetos de teste (planos, produtos) referenciados por identificador do sandbox no código | Identificadores estáveis recriados em produção com os mesmos valores |
| Chave de sandbox usada em produção ou o contrário; dado real vai para o sandbox | Configuração por ambiente, validação na inicialização, falha explícita |
| Homologação descoberta na semana do lançamento | Obter requisitos e prazo do fornecedor no planejamento |
| Primeira chamada real em produção coincide com o primeiro tráfego de clientes | Verificação sintética antes, observabilidade ligada, liberação gradual e recuo |
| Falha da suíte de deriva sem dono ou silenciada | Nomear responsável; abrir tarefa automática; conversar com o fornecedor |

## Exemplo agnóstico

Estrutura mínima de um dublê do terceiro com gravação autoinicializável, injeção de falha e verificação de deriva. Pseudocódigo.

```
# Interface própria; o resto do sistema só conhece esta porta
interface GatewayPagamento:
    criar_cobranca(pedido) -> Resultado
    consultar(id) -> Resultado

# Seleção por configuração, com validação de ambiente na inicialização
modo = config.modo            # "producao" | "sandbox" | "gravacao" | "simulador"
if modo == "producao" and not endereco.pertence_a("producao"):
    falhar("modo e endereço não conferem")

# Dublê com gravação autoinicializável
class GravadorReprodutor implements GatewayPagamento:
    def chamar(requisicao):
        chave = normalizar(requisicao)   # remove carimbo de tempo, nonce, id de requisição
        if chave in repositorio:
            return repositorio[chave]
        if not modo_gravacao_permitido:
            falhar("sem gravação para " + chave)
        resposta = terceiro_real.chamar(requisicao)
        repositorio[chave] = sanitizar(resposta) + {gravado_em: agora()}
        return repositorio[chave]

# Injeção de falha no dublê (cenários que o sandbox não produz)
class DubleComFalha:
    regras = [
        {quando: "criar_cobranca", acao: atraso(30s)},                 # estourar timeout
        {quando: "consultar", acao: erro(limite_de_taxa, retry_apos=5)},
        {quando: "criar_cobranca", acao: corpo_invalido()},
        {quando: "consultar", acao: responder_um_byte_por_segundo()},
        {quando: "webhook", acao: duplicar_e_inverter_ordem()},
    ]

# Verificação de deriva (agenda própria, fora do pipeline de entrega)
def verificar_deriva():
    for caso in casos_gravados:
        real = terceiro_sandbox.chamar(caso.requisicao)
        if estrutura(real) != estrutura(caso.resposta_gravada):
            abrir_tarefa("deriva", caso, diff_estrutural(real, caso.resposta_gravada))
    # compara estrutura (campos, tipos, enumerações), não os valores

# Primeira entrada em produção
def verificacao_sintetica():
    ligar_observabilidade(integracao)
    r = gateway_producao.consultar(ID_DE_TESTE_DO_FORNECEDOR)   # leitura ou operação reversível
    assert r.estrutura_ok and r.latencia < LIMITE
    registrar_evidencia(r)
    liberar_trafego_gradual(percentual=1)  # recuo pronto
```

## Referências

**Livros**

- Michael Nygard, *Release It!*, capítulos sobre Integration Points e Test Harness (apresentação do próprio autor, "Stability Patterns and Antipatterns") — https://speakerdeck.com/mtnygard/stability-patterns-and-antipatterns — embasa: falhas dentro e fora da especificação, harness que imita o outro lado da interface, uso como suplemento de outros testes. (Livro lido pelo material do autor; o capítulo do editor devolveu 403.)
- Sam Newman, *Building Microservices*, 2ª ed., cap. 9 "Testing" — https://samnewman.io/books/building_microservices_2nd_edition/ — embasa: o capítulo cobre contratos dirigidos pelo consumidor e teste em produção (apenas sumário da página oficial; não aberto: citado por conhecimento consolidado quanto ao conteúdo detalhado do capítulo, sobre dublês de serviço externo e transações sintéticas).

**Artigos/papers**

- Nenhum.

**Blogs**

- Martin Fowler, "Self-Initializing Fake" — https://martinfowler.com/bliki/SelfInitializingFake.html — embasa: gravação na primeira chamada e reprodução nas seguintes, sem invalidação; normalização de parâmetros voláteis; suíte que compara fake e serviço real; pipeline em estágios.
- Martin Fowler, "Contract Test" — https://martinfowler.com/bliki/ContractTest.html — embasa: testes de contrato mantêm dublês fiéis, rodam em agenda própria (ex.: diária), falha pede atualização do dublê e conversa com o fornecedor, testar contra instância de teste, avisar o fornecedor se for produção.
- Martin Fowler, "Test Double" — https://martinfowler.com/bliki/TestDouble.html — embasa: taxonomia (dummy, fake, stub, spy, mock).
- Nordic APIs, "7 best practices for API sandboxes" — https://nordicapis.com/7-best-practices-for-api-sandboxes/ — embasa: lacunas por especificação, autenticação e gateway; limite de taxa no sandbox; mock com comportamento variável.
- Merge, "API sandbox" — https://www.merge.dev/blog/api-sandbox — embasa: dados incompletos, desempenho enganoso, limites e autenticação diferentes, versão da API igual à de produção, dados parecidos com os reais.

**Sites/guias de referência**

- Documentação de ambientes de um provedor de pagamentos internacionais (Wise), "Sandbox & Production Environments" — https://docs.wise.com/guides/developer/environments — embasa: exemplo concreto de lacunas (latência maior, rotas limitadas, código de segundo fator fixo, e-mail e SMS não enviados, webhooks simulados, teste de carga não suportado).
- Documentação do DNSimple, "Sandbox Common Pitfalls" — https://support.dnsimple.com/articles/sandbox-pitfalls/ — embasa: ausência de efeitos reais, limites maiores, dados apagáveis, credenciais separadas, ambiente compartilhado.
- Documentação do WireMock, "Record and Playback" — https://wiremock.org/docs/record-playback/ — embasa: mecânica de gravação, snapshot, cenário para respostas repetidas, persistência, cuidados de captura.
- Documentação da Stripe, "Lista de verificação da transição para produção" — https://docs.stripe.com/get-started/checklist/go-live — embasa: verificação antes de entrar em produção (versão da API, casos extremos, erros, logs, não depender de objetos de teste, webhooks de produção, chaves).
