---
assunto: testes-e-qualidade
topico: isolamento-hermeticidade-e-dependencias-externas
resumo: "Como tornar a execução de testes independente do mundo exterior: testes e ambientes herméticos, efêmeros, simuladores com fidelidade verificada, sandboxes de terceiros e a divisão do que roda em cada ambiente."
quando_ler: "ao decidir como testar código que depende de serviços de terceiros ou de outras equipes, ao desenhar ambientes de teste/homologação, ou ao combater testes instáveis causados por dependências externas"
relacionados: [testes-e-qualidade/02-niveis-e-escopos-de-teste, testes-e-qualidade/07-dubles-de-teste, testes-e-qualidade/09-testes-de-integracao, testes-e-qualidade/10-testes-de-contrato, testes-e-qualidade/11-testes-ponta-a-ponta-e-de-aceitacao, testes-e-qualidade/13-dados-de-teste, testes-e-qualidade/19-testes-flaky, testes-e-qualidade/20-suite-de-testes-em-escala, testes-e-qualidade/22-testes-em-producao, testes-e-qualidade/26-antipadroes-e-criterios-de-escolha-em-testes]
---
# Isolamento, hermeticidade e dependências externas nos testes

## Conceitos

**Teste hermético**: teste cujo resultado depende somente do código sob teste e de entradas declaradas por ele mesmo. Não depende de rede externa, de serviços compartilhados, de relógio, de estado deixado por outros testes, nem de dados que outra pessoa possa alterar. Mesma entrada, mesmo resultado, em qualquer máquina e a qualquer hora.

**Sistema sob teste (SUT) hermético**: conjunto de componentes (o serviço, seus bancos, filas e dependências próprias ou simuladas) que o teste sobe sozinho, isolado de outros usuários, e derruba ao fim. Cada componente recebe as conexões para seus pares por injeção em tempo de execução, o que permite apontá-las para instâncias locais. Se todos os componentes são herméticos, o SUT inteiro cabe em uma máquina, sem rede externa.

**Ambiente efêmero**: ambiente criado para uma execução (um teste, uma suíte, um pull request) e destruído depois. O contrário é o ambiente de vida longa e compartilhado (homologação), que acumula estado, configuração não rastreada e disputa entre equipes.

**Virtualização/simulação de serviço**: componente que responde no lugar de um serviço externo. Espectro de fidelidade crescente:

- **Stub**: respostas fixas configuradas por teste.
- **Gravação e reprodução (record/replay)**: grava tráfego real uma vez e o reproduz depois. Variante: **fake autoinicializável**, que, na primeira chamada, repassa ao serviço real e guarda a resposta; nas seguintes, responde do que guardou. É um cache sem invalidação.
- **Fake com comportamento**: implementação leve e funcional (por exemplo, repositório em memória) mantida preferencialmente por quem é dono do serviço real.
- **Sandbox do terceiro**: ambiente de teste operado pelo próprio fornecedor.

Tipos de dublê no nível do código (mock, spy, fake, stub) são tratados em [Dublês de teste](./07-dubles-de-teste.md). Este tópico trata do isolamento do ambiente e das fronteiras de rede/processo.

**Fidelidade**: quão próximo o teste está do comportamento real. Hermeticidade e fidelidade puxam em direções opostas: quanto mais isolado, menos real. O risco se compõe: dois dublês pouco fiéis, combinados, podem produzir probabilidade alta de defeito não detectado mesmo com cada teste passando. O custo de erro de fidelidade é um falso verde.

**Por que existe**: dependência externa traz lentidão (rede), indisponibilidade, não determinismo, custo por chamada, efeitos colaterais reais (cobranças, e-mails), limites de taxa e dados sujos. Tudo isso aparece como teste instável ([Testes flaky](./19-testes-flaky.md)) e como ciclo de feedback lento ([Suíte de testes em escala](./20-suite-de-testes-em-escala.md)).

**Produção não é hermética**. Rollouts graduais, versões mistas de binário e configuração e tráfego imprevisível fazem produção diferir de qualquer versão do repositório. Um sistema que passa hermeticamente ainda pode falhar operacionalmente por diferença de configuração. Hermeticidade dá confiança sobre a lógica, não sobre a integração real; por isso há camadas de ambientes (seção Decisões).

## Regras

1. **DEVE** tornar herméticos todos os testes da fase de pré-integração (rodados a cada mudança): sem rede externa, sem serviço compartilhado, sem dependência de ordem, relógio ou dados preexistentes. Porque: é a única forma de resultado confiável e rápido, e de falha atribuível ao código alterado.
2. **DEVE** fazer o código receber suas dependências externas por injeção (endereço, cliente, relógio), nunca por construção interna ou valor fixo. Porque: sem isso não há como apontar o SUT para instâncias locais ou simuladas ([Testabilidade](./06-testabilidade.md)).
3. **DEVE** usar simulador, gravação ou sandbox no lugar de serviço de terceiro em testes automatizados de rotina. Porque: o terceiro raramente garante disponibilidade, não deve ser sobrecarregado por testes, pode cobrar por chamada e pode ter efeitos reais.
4. **DEVE** dividir testes na fronteira do terceiro: um lado verifica seu código contra o simulador; outro lado verifica, em frequência menor, que o simulador ainda se comporta como o serviço real. Porque: sem a segunda metade, o simulador envelhece em silêncio.
5. **DEVE** versionar e datar toda gravação ou simulador, com forma automatizada de regravar e de comparar com o serviço real (verificação de fidelidade). Se a operação tem efeito, a verificação usa chave de idempotência nova a cada rodada, contra o sandbox. Porque: gravação sem processo de renovação vira especificação obsoleta tratada como verdade.
6. **DEVE** normalizar, na chave de correspondência da gravação, os campos não determinísticos que não afetam o resultado (carimbos de tempo, identificadores gerados, ordem de parâmetros). Porque: sem isso a mesma requisição lógica não encontra sua resposta gravada.
7. **DEVE** manter a gravação sob controle de quem escreve o teste: regravar precisa ser fácil, estável e documentado. Porque: se regravar é doloroso, a equipe adia e a gravação apodrece.
8. **DEVE** isolar o estado por execução: banco, filas, armazenamento e identificadores próprios de cada teste ou execução, descartados ao final. Porque: estado compartilhado causa escritas concorrentes nos mesmos dados e resultados não determinísticos ([Dados de teste](./13-dados-de-teste.md)).
9. **DEVERIA** preferir fake mantido pela equipe dona do serviço real (publicado como dependência de build) a mocks escritos por quem consome. Porque: quem escreve o teste normalmente não escreveu o componente real, e o dublê fica infiel e defasado.
10. **DEVERIA** criar ambientes efêmeros por execução ou por pull request para testes de integração e ponta a ponta, com prazo de vida máximo e limpeza automática. Porque: elimina fila, deriva de configuração e dados sujos.
11. **DEVERIA** substituir dependências lentas por fakes quando o SUT completo for caro de subir; manter poucos testes com a dependência real. Porque: o tempo de subida de SUTs complexos pode chegar a dezenas de minutos e consome recursos.
12. **DEVERIA** manter a verificação contra o serviço real (ou contra o sandbox do terceiro) como estágio final e mais lento do pipeline, ou periódico, com falha que alerta sem bloquear a integração de código não relacionado. Porque: é onde o desvio do simulador é detectado, mas sua instabilidade não deve parar o fluxo diário.
13. **DEVERIA** deixar mensagem de falha que distinga defeito do produto de problema de infraestrutura/dependência (timeouts configuráveis, espera por evento ou polling no lugar de pausas fixas). Porque: falha ambígua é ignorada e vira ruído.
14. **EVITAR** ambiente de homologação único e compartilhado como porta obrigatória de todo teste automatizado. Porque: serializa equipes, acumula estado e deriva, e torna falhas ambíguas.
15. **EVITAR** apontar testes automatizados para produção do terceiro, ou para o sandbox dele, na suíte executada a cada mudança. Porque: acopla a velocidade e a estabilidade da suíte à disponibilidade alheia; ver [Testes em produção](./22-testes-em-producao.md) para testes controlados em produção.
16. **EVITAR** uma suíte hermética composta de dublês de fidelidade baixa e desconhecida, sem nenhum teste contra o real. Porque: o verde passa a medir só a consistência do dublê consigo mesmo.
17. **EVITAR** um único teste enorme que sobe tudo; preferir poucos testes grandes e encadeamento de testes menores par a par, cada um cobrindo uma fronteira. Porque: são mais rápidos de diagnosticar e menos frágeis.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O teste verifica lógica própria e a dependência é só um colaborador | Dublê no nível de código, processo único, sem rede ([Dublês de teste](./07-dubles-de-teste.md)) | Suba o componente real em ambiente local/efêmero |
| A dependência é serviço de terceiro sem ambiente de teste confiável, ou cobra por chamada, ou tem efeito real | Simulador/gravação na rotina + verificação de fidelidade periódica | Se existe sandbox estável, use-o só no estágio de verificação, não na rotina |
| O terceiro oferece sandbox | Use-o para verificação periódica e para fluxos que só ele valida (autenticação real, formatos exatos); conheça os limites: cobertura incompleta de casos de erro, dados e limites diferentes de produção, indisponibilidade, latência, estado compartilhado | Construa simulador próprio a partir da especificação e de gravações |
| O contrato do terceiro é estável e bem documentado, com pouco volume de casos | Fake com comportamento escrito do contrato, mais testes de contrato ([Testes de contrato](./10-testes-de-contrato.md)) | Gravação/reprodução, que captura casos reais difíceis de imaginar |
| A resposta depende de estado do serviço real que muda sempre | Fake com comportamento (com estado) | Gravação com chave normalizada, se a consistência importa mais que a atualidade |
| Dados da dependência mudam raramente, mas formato muda de vez em quando | Gravação + suíte que repete cada chamada no real e compara com o gravado | Regravar em cadência fixa e a cada falha de verificação |
| O componente é de outra equipe da mesma organização | Peça a essa equipe um fake oficial ou um componente de SUT empacotado | Dublê local, com teste de contrato publicado |
| SUT completo leva muito tempo para subir | Substitua dependências pesadas por fakes; use pool de SUTs pré-aquecidos se o custo se justificar | Reduza o escopo do teste; divida por fronteira |
| Várias mudanças em paralelo precisam de teste integrado | Ambiente efêmero por pull request/execução, com limpeza por prazo | Se o custo ou restrição regulatória impedir, ambiente compartilhado com reset de estado a cada implantação (ver nota) |
| Pergunta é "isto funciona com configuração e versões reais?" | Teste em ambiente integrado ou sondagens de produção ([Testes em produção](./22-testes-em-producao.md)) | Não use ambiente hermético para essa pergunta |

**Onde roda o quê** (cada nível responde a uma pergunta diferente; ver também [Níveis e escopos de teste](./02-niveis-e-escopos-de-teste.md) e [Estratégia de testes](./03-estrategia-de-testes-piramide-e-trofeu.md)):

| Ambiente | Roda | Dependências | Cadência | Pergunta que responde |
|---|---|---|---|---|
| Local (máquina da pessoa/CI rápido) | Unitários, componente, integração com dependências próprias locais, contrato do consumidor contra simulador | Dublês, banco/fila locais descartáveis, simuladores gravados | A cada mudança | A lógica e o uso do contrato estão corretos? |
| Efêmero por execução/PR | Integração entre componentes próprios, fluxos ponta a ponta críticos ([Ponta a ponta](./11-testes-ponta-a-ponta-e-de-aceitacao.md)), carga em escala reduzida, migração de dados | Componentes próprios reais, dependências de terceiros simuladas ou em sandbox | Por PR, antes de integrar | Os componentes funcionam juntos nesta versão? |
| Integrado de vida longa (se existir) | Verificação de fidelidade dos simuladores, poucos fluxos contra serviços reais ou sandboxes, testes de configuração | Serviços reais de pares e sandboxes de terceiros | Agendada ou pré-liberação | O mundo real ainda bate com o que simulamos? |
| Produção | Sondagens sintéticas, canários, monitoramento | Tudo real | Contínua | Funciona com tráfego, configuração e versões reais? |

> Nota (posição minoritária): parte da literatura de prática trata a homologação compartilhada como inevitável e propõe torná-la "sem estado" (reset e recarga de dados a cada implantação) em vez de substituí-la, quando ambientes por execução são inviáveis por custo, dados legados ou regulação. É aceitável como transição; a posição dominante é migrar para ambientes efêmeros. Também há quem prefira isolamento por roteamento de requisições em cluster compartilhado (só o componente alterado é duplicado) como meio-termo.

> Nota (posição minoritária): alguns defendem nunca usar gravação, só fakes com comportamento, pela dificuldade de manter gravações. A posição dominante aceita ambas, desde que haja regravação fácil e verificação periódica de fidelidade.

## Checklist

**Ao planejar**

- [ ] Listei toda dependência externa do componente (rede, relógio, aleatoriedade, sistema de arquivos, terceiros, serviços de outras equipes) e para cada uma decidi: dublê, simulador, componente real efêmero ou sandbox.
- [ ] As conexões e o relógio entram por injeção, não por valor fixo.
- [ ] Defini quais testes são pré-integração (herméticos, rápidos) e quais são de verificação (contra o real, lentos).
- [ ] Para cada simulador/gravação: dono, forma de regravar, forma de verificar contra o real, cadência e o que acontece quando a verificação falha.
- [ ] Defini, para ambientes efêmeros: gatilho de criação, prazo máximo de vida, limpeza automática, origem dos dados, orçamento de custo.
- [ ] Defini a tabela "o que roda onde" e quem é dono de cada ambiente.
- [ ] Verifiquei termos de uso do terceiro para sandbox (limites de taxa, dados, custo).

**Ao revisar**

- [ ] O teste passa sem rede e com a máquina isolada?
- [ ] Rodar o teste duas vezes seguidas, em paralelo e em ordem aleatória, dá o mesmo resultado?
- [ ] O teste cria seus dados e os descarta, sem depender de registro preexistente?
- [ ] Nenhuma pausa fixa é usada para esperar dependência; esperas são por evento ou polling com limite.
- [ ] Cada gravação tem chave própria: a mesma requisição normalizada não aparece com duas respostas.
- [ ] Gravações têm data, origem e chave normalizada; não contêm segredos nem dados pessoais reais.
- [ ] Existe pelo menos um teste (ou suíte agendada) que compara simulador com o real; a última execução passou.
- [ ] Falhas de teste identificam se a causa foi produto, dependência ou infraestrutura.
- [ ] Nenhum teste de rotina aponta para ambiente compartilhado ou para terceiro real.
- [ ] Ambientes efêmeros têm limpeza automatizada e etiqueta de dono/data.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Teste falha "às vezes" e passa ao reexecutar; causa é timeout de serviço externo | Tornar hermético: simulador no lugar do serviço; reservar o real para estágio de verificação |
| Suíte inteira para porque o sandbox do terceiro está fora do ar | Remover sandbox da rotina; usar simulador; sandbox só em verificação agendada |
| Gravação com meses ou anos, ninguém sabe regravar | Automatizar regravação; suíte que compara com o real; data e dono na gravação |
| Simulador "responde sempre 200" e nunca erros, limites ou casos de recusa | Incluir casos de erro, lentidão, resposta parcial e duplicidade, a partir de gravações reais e da especificação |
| Testes passam no simulador e falham em produção por mudança de formato do terceiro | Verificação periódica de fidelidade; teste de contrato; alerta em divergência |
| Fila para usar a homologação; "quem está usando agora?" | Ambientes efêmeros por PR; se não for possível, reservas e reset de estado como medida transitória |
| Ninguém sabe qual versão está na homologação nem que configuração foi alterada à mão | Ambiente criado a partir de definição versionada e recriável; proibir alteração manual |
| Dados de testes antigos reprovam validações novas, causando falhas aleatórias | Dados criados por teste e descartados; ambiente recriado; reset com recarga |
| Testes ponta a ponta contra o real que cobram, enviam e-mails ou disparam efeitos reais | Simulador ou sandbox; nunca efeito real em teste automatizado |
| Ambientes efêmeros esquecidos, custo sobe | Prazo de vida, etiqueta de criação/PR, varredura agendada, destruição ao fechar o PR |
| Todo o SUT sobe para cada teste e leva dezenas de minutos | Trocar dependências pesadas por fakes; testes menores por fronteira; pool pré-aquecido só se compensar |
| Dois simuladores imprecisos combinados dão confiança falsa | Medir/verificar cada um contra o real; manter alguns testes com componentes reais |
| Mesma requisição gravada com duas respostas (aprovada em um arquivo, recusada em outro) | Fazer a entrada determinar o resultado, como dados de teste que o sandbox recusa; um só conjunto de gravações |
| Verificação de fidelidade volta "duplicada" na segunda rodada | Chave de idempotência nova por verificação, ignorada na comparação |
| Chave de gravação inclui carimbo de tempo e nunca encontra resposta | Normalizar campos voláteis na chave |
| Teste com banco compartilhado entre execuções paralelas colide | Instância ou esquema por execução; identificadores únicos |

## Exemplo agnóstico

Cliente de um serviço de pagamentos de terceiro, com gravação autoinicializável e verificação de fidelidade.

```
// Código de produção: o endereço do serviço externo é injetado.
class ServicoCobranca(clientePagamento):          // interface: cobrar(req) -> resposta
    cobrar(pedido):
        resp = clientePagamento.cobrar(montarRequisicao(pedido))
        return interpretar(resp)                   // inclui erros, recusa, duplicidade

// Simulador com autoinicialização (modo gravar/reproduzir).
class FakeAutoInicializavel(clienteReal, arquivo, modo):
    cobrar(req):
        chave = normalizar(req)                    // remove chave_idempotencia, id_gerado, carimbo_tempo, ordem de campos
        se arquivo.contem(chave):
            return arquivo.ler(chave)              // reproduz
        se modo == "reproduzir":
            falhar("sem gravação para chave; regrave em modo gravar")
        resp = clienteReal.cobrar(req)             // só no modo gravar
        arquivo.escrever(chave, resp, data=hoje())
        return resp

// Teste de rotina: hermético, sem rede.
teste "cobrança aprovada gera recibo":
    fake = FakeAutoInicializavel(null, "gravacoes/pagamento.dados", "reproduzir")
    resultado = ServicoCobranca(fake).cobrar(pedidoComCartaoDeAprovacao())
    afirmar resultado.status == APROVADO
    afirmar resultado.recibo.autorizacao == "A-77"    // valor que está na gravação

teste "cobrança recusada não gera recibo":          // caso de erro vindo de gravação real
    fake = FakeAutoInicializavel(null, "gravacoes/pagamento.dados", "reproduzir")
    resultado = ServicoCobranca(fake).cobrar(pedidoComCartaoDeRecusa())   // a entrada determina o resultado:
    afirmar resultado.status == RECUSADO                                  // chaves distintas, um só arquivo
    afirmar resultado.recibo == nulo

// Verificação de fidelidade: agendada, contra sandbox do terceiro.
teste_de_verificacao "gravações ainda batem com o serviço real":
    real = ClienteSandboxTerceiro(credenciais_de_teste)
    para cada (chave, gravada) em ler("gravacoes/pagamento.dados").todas():
        // cobrar tem efeito: chave de idempotência nova, ou a segunda rodada volta como "duplicada"
        atual = real.cobrar(reconstruir(chave, chave_idempotencia = novo_id()))
        afirmar equivalente(atual, gravada, so_formato=[autorizacao, id_gerado, carimbo_tempo])
    // falha => alerta; regravar em modo gravar e revisar o diff
    // não bloqueia a integração de mudanças alheias a este componente

// Ambiente efêmero por pull request.
ao_abrir_pr(pr):
    amb = criar_ambiente(definicao_versionada, rotulos={pr: pr.id, criado: agora()})
    implantar(amb, versao=pr.commit)
    semear(amb, dados_minimos)
    configurar(amb.servico_pagamento = SimuladorPagamento)   // terceiro simulado
    rodar(fluxos_criticos, amb)
ao_fechar_pr(pr): destruir(amb de pr)
agendado a cada hora: destruir(todo ambiente com criado < agora()-48h)
```

## Referências

**Livros**

- Titus Winters, Tom Manshreck, Hyrum Wright, *Software Engineering at Google*, cap. 14 (Larger Testing) — https://abseil.io/resources/swe-book/html/ch14.html — embasa: hermeticidade versus fidelidade, SUT hermético, fakes mantidos pelo dono do serviço, gravação e reprodução, riscos de terceiros sem ambiente de teste, tamanho de testes e fontes de instabilidade por dependência externa.

**Artigos/papers**

- Carlos Arguelles, "How we use Hermetic, Ephemeral Test Environments at Google to reduce Test Flakiness" (ICST 2023, CCIW) — https://conf.researchr.org/details/icst-2023/cciw-2023-papers/3/How-we-use-Hermetic-Ephemeral-Test-Environments-at-Google-to-reduce-Test-Flakiness — embasa: problemas de SUTs de vida longa, SUT efêmero por teste, custo de subida e mitigações (fakes, pool pré-aquecido), gravação e reprodução, semeadura de dados.

**Blogs**

- Martin Fowler, "SelfInitializingFake" — https://martinfowler.com/bliki/SelfInitializingFake.html — embasa: fake que se preenche chamando o serviço real, normalização da chave, suíte de verificação contra o real, camadas de pipeline (fake nos estágios iniciais, real no final).
- "Your shared staging environment is a lie" (HackerNoon) — https://hackernoon.com/your-shared-staging-environment-is-a-lie — embasa: problemas de homologação compartilhada (fila, colisão entre equipes, deriva de configuração, dados antigos, falhas ambíguas), ambientes efêmeros por PR com prazo e varredura de limpeza, homologação sem estado como alternativa. Relato de experiência de um autor, com números não verificados de forma independente.

**Sites/guias de referência**

- Google, *Site Reliability Engineering* (SRE Book), cap. 17 "Testing for Reliability" — https://sre.google/sre-book/testing-reliability/ — embasa: produção não é hermética, limites de testes herméticos, fake mantido pela equipe par como dependência de build, sondagens de produção, testes de configuração e combinações de versões.
- Google Testing Blog, "Hermetic Servers" (2012) — https://testing.googleblog.com/2012/10/hermetic-servers.html — a página aberta trouxe apenas comentários, sem o corpo do artigo; o conceito (SUT inteiro em uma máquina com conexões injetadas) foi confirmado por resultado de busca e pelos itens acima. Não usado como fonte única de nenhuma regra.
