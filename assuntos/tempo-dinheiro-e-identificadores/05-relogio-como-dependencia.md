---
assunto: tempo-dinheiro-e-identificadores
topico: relogio-como-dependencia
resumo: "Como o código de aplicação deve obter o tempo corrente: escolha entre relógio de parede e monotônico, tolerância a saltos, relógio injetável, um único 'agora' por operação e testes determinísticos de datas-limite."
quando_ler: "ao escrever código que lê a hora atual, mede duração, calcula expiração ou prazo, valida timestamps vindos de clientes, ou ao testar lógica que depende de tempo"
relacionados: [tempo-dinheiro-e-identificadores/01-modelo-de-tempo-e-tipos-temporais, tempo-dinheiro-e-identificadores/02-fusos-horarios-e-horario-de-verao, tempo-dinheiro-e-identificadores/03-persistencia-e-transporte-de-tempo, tempo-dinheiro-e-identificadores/04-aritmetica-de-calendario-e-recorrencia, sistemas-distribuidos-e-consistencia, resiliencia-e-tolerancia-a-falhas, testes-e-qualidade, concorrencia-e-estado]
---
# O relógio como dependência: parede, monotônico e tempo testável

## Conceitos

**Relógio de parede (time-of-day).** Devolve um instante absoluto, contado a partir de uma época fixa. É ajustado pelo sistema: um protocolo de sincronização o corrige (por aceleração/desaceleração gradual ou por salto), um administrador pode defini-lo, uma máquina virtual restaurada pode reentrar com hora antiga. Logo, **pode saltar para frente ou para trás**, e dois valores lidos em sequência podem ter diferença negativa. Serve para dizer *quando* algo aconteceu em termos civis ou absolutos (ver [modelo de tempo](./01-modelo-de-tempo-e-tipos-temporais.md)).

**Relógio monotônico.** Contador que só avança, com origem arbitrária (por exemplo, a inicialização da máquina). Não sofre saltos de ajuste manual ou de sincronização; apenas a *taxa* pode ser ligeiramente corrigida. Valores absolutos não têm significado e não são comparáveis entre processos reiniciados nem entre máquinas. Serve para dizer *quanto tempo passou* dentro de um mesmo processo. Detalhe de plataforma: muitos relógios monotônicos **não contam o tempo de suspensão** da máquina; existem variantes que contam. A garantia também pode ser violada por defeitos de hardware, virtualização ou sistema operacional, então o código defensivo não assume diferença sempre ≥ 0.

**Duas perguntas distintas.** "Que horas são?" (parede) e "quanto durou?" (monotônico) não são intercambiáveis. Usar parede para duração é o erro mais comum; usar monotônico para registrar quando algo ocorreu é inútil (o valor não significa nada fora do processo).

**Segundo intercalar.** Entre 1972 e 2016, 27 minutos do tempo civil (UTC) tiveram 61 segundos, para acompanhar a rotação da Terra. Não há novos previstos: a CGPM decidiu em 2026 que o UTC passa a ser contínuo em 20 de maio de 2027 ([relógios físicos](../sistemas-distribuidos-e-consistencia/02-relogios-fisicos-e-incerteza-de-tempo.md)). O tema segue relevante para reprocessar instantes desse período e para fontes de tempo ainda configuradas para tratá-lo. A maioria dos relógios de parede de sistemas operacionais não representa o segundo 61, e houve dois tratamentos operacionais:

- **Passo (step):** o relógio repete um segundo na virada (retrocesso de 1 s).
- **Diluição (smear):** o segundo é distribuído linearmente por horas (um padrão de 24 h, centrado no evento); durante a janela o relógio difere do UTC verdadeiro em até cerca de 0,5 s e roda ligeiramente mais devagar. Relógios com diluição e sem diluição **não podem ser misturados** na mesma frota, pois divergem durante a janela, e esquemas de diluição diferentes também divergem entre si.

**Tempo de autoridade.** O relógio de um dispositivo cliente é controlado por quem o usa: pode estar errado, atrasado, adiantado ou deliberadamente adulterado. Qualquer decisão de negócio ou de segurança (expiração, ordem de eventos, prazo, cobrança) deve usar um relógio sob controle da organização, tipicamente o do servidor.

**Relógio como dependência.** Ler "agora" é uma entrada de I/O não determinística, como ler um arquivo ou chamar a rede. Código que chama a função global de hora atual em qualquer lugar é difícil de testar, difícil de reproduzir e propenso a inconsistências. A técnica é tratar o relógio como colaborador injetado, com uma interface mínima, e ter uma implementação de produção e uma controlável para testes.

**Fora do escopo deste tópico** (ver os tópicos próprios): sincronização de relógios, incerteza e erro entre máquinas, e relógios lógicos e ordenação causal ficam em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/); timeouts, prazos propagados e retentativas ficam em [resiliência](../resiliencia-e-tolerancia-a-falhas/); leases e fencing tokens ficam em [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/); técnicas gerais de teste e testes instáveis ficam em [testes e qualidade](../testes-e-qualidade/).

## Regras

1. **DEVE** usar relógio monotônico para medir duração, intervalo, latência, tempo decorrido, timeouts locais e intervalos de repetição dentro de um processo. Porque: o relógio de parede pode saltar para trás ou para frente e produzir durações negativas ou gigantes.
2. **DEVE** usar relógio de parede (instante em representação absoluta) para qualquer valor que será persistido, exibido, comparado com dados externos ou enviado a outro sistema (data de criação, carimbo de evento, vencimento). Porque: o valor monotônico não tem significado fora do processo.
3. **DEVE** tratar uma duração negativa (diferença entre duas leituras do relógio de parede, ou até do monotônico em plataforma defeituosa) como dado inválido: descartar a amostra, saturar em zero ou registrar alerta, e nunca repassá-la adiante como entrada de cálculo. Porque: duração negativa chegou a derrubar um serviço de DNS em produção após um segundo intercalar, ao alimentar um sorteio ponderado que rejeita valores negativos.
4. **DEVE** injetar o relógio (interface com a operação "instante atual") em todo componente que decide algo com base na hora; o código de negócio nunca chama a função global de hora. Porque: sem isso o teste depende da hora real, é irreproduzível e não consegue exercitar datas-limite.
5. **DEVE** fornecer no ambiente de teste um relógio controlável com ao menos: fixar o instante, avançar manualmente e, opcionalmente, avançar por passo a cada leitura. Porque: permite testar expiração, prazo e virada de período em microssegundos e de forma determinística.
6. **DEVE** ler o relógio **uma vez** no início de cada requisição, comando ou transação e propagar esse valor (como parâmetro ou contexto) a todas as camadas que precisam dele. Porque: leituras repetidas produzem "agoras" diferentes dentro da mesma operação e geram inconsistências como registro criado depois de sua própria expiração ou fatura em dois dias distintos.
7. **DEVE** usar o relógio do servidor (ou de outra fonte controlada) como autoridade para expiração, validade, ordenação de eventos, auditoria e cobrança. Porque: o relógio do cliente não é confiável e pode ser alterado pelo usuário.
8. **DEVE** tratar a hora informada pelo cliente como dado informativo (por exemplo, "hora em que o usuário diz ter ocorrido o evento") guardado ao lado do tempo de recepção do servidor, nunca como substituto dele. Porque: preserva a intenção do usuário (offline, fuso) sem comprometer a integridade.
9. **DEVE** validar expiração e início de validade com semântica de intervalo semiaberto explícita (válido enquanto `agora < expira_em`; válido a partir de `agora >= valido_desde`) e com tolerância (folga) pequena e configurável quando emissor e verificador usam relógios diferentes. Porque: diferença entre relógios causa rejeições espúrias; folga grande, por outro lado, estende a validade além do desejado.
10. **DEVE** calcular `expira_em` no momento da emissão, a partir do relógio de autoridade, e armazená-lo como instante absoluto, em vez de recalcular "emitido_em + prazo" na verificação com regras que possam mudar. Porque: mudar o prazo de configuração não deve alterar retroativamente a validade de itens já emitidos, a menos que isso seja intencional.
11. **DEVERIA** conferir se as fontes de tempo da frota não misturam as que ainda diluem o segundo intercalar por configuração com as que não diluem, e tratar o segundo `60` ao reprocessar instantes até 2016. Porque: na janela de diluição as fontes divergiam em até cerca de meio segundo e clientes podiam rejeitar fontes "discordantes"; em sistema novo não há mais o que planejar para eventos futuros.
12. **DEVERIA** representar leituras monotônicas com tipo distinto do tipo de instante (por exemplo, `PontoMonotonico` versus `Instante`) para impedir que o compilador aceite a mistura. Porque: o erro de misturar escalas é silencioso e só aparece em produção.
13. **DEVERIA** gravar instantes de eventos em precisão e fonte uniformes e nunca usar o relógio de parede de duas máquinas para decidir "quem escreveu por último" sem proteção adicional. Porque: o desvio entre relógios descarta escritas legítimas silenciosamente (ver [sistemas distribuídos e consistência](../sistemas-distribuidos-e-consistencia/)).
14. **DEVERIA** auditar o código por leituras diretas do relógio (busca por chamadas da função global de hora) como verificação de revisão ou de análise estática. Porque: toda leitura direta é um ponto não testável e uma fonte potencial de "agoras" divergentes.
15. **DEVERIA** executar, em integração contínua, uma suíte de testes de lógica temporal que salta o relógio para frente e para trás e cruza datas-limite. Porque: os caminhos de tratamento de salto raramente executam em produção (correção brusca de sincronização, restauração de máquina virtual e ajuste manual são raros) e bugs ali ficam latentes.
16. **EVITAR** usar relógio de parede para timeouts, medição de latência, `sleep` até um instante calculado, intervalos de retentativa e verificação de "há quanto tempo". Porque: um salto do relógio dispara ou atrasa tudo de uma vez.
17. **EVITAR** usar monotônico para tempo que atravessa suspensão da máquina, reinicialização do processo ou migração entre máquinas (por exemplo, "faltam 2 h para expirar"). Porque: o valor não persiste e pode não incluir o tempo suspenso; para isso, persista um instante absoluto.
18. **EVITAR** confiar em ordem de timestamps de parede como ordem causal. Porque: relógios saltam e divergem; para ordem real use contadores e relógios lógicos (tópico próprio, fora de escopo aqui).
19. **EVITAR** construir "agora" com fatias separadas (data de uma leitura, hora de outra). Porque: entre as leituras a virada de dia pode ocorrer, produzindo data de ontem com hora de amanhã.
20. **EVITAR** relógios que "mentem" (fixo ou deslocado) fora de ambiente de teste, e EVITAR alterar o relógio do sistema para testar. Porque: afeta outros processos, certificados, agendadores e logs.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa saber quanto tempo passou no mesmo processo (latência, timeout local, taxa) | Relógio monotônico; tratar diferença negativa como amostra inválida | — |
| Precisa de carimbo que será gravado, exibido ou trocado entre sistemas | Relógio de parede, em instante absoluto ([persistência e transporte](./03-persistencia-e-transporte-de-tempo.md)) | — |
| O prazo precisa sobreviver a reinício, falha ou migração | Persistir `expira_em` como instante absoluto e comparar com o relógio de parede de autoridade | Se o prazo for só local e curto, monotônico + ponto de partida em memória |
| O tempo vem do cliente e influencia expiração, preço, ordem ou segurança | Ignorar; usar o tempo do servidor | Se for dado de intenção do usuário, guardar ao lado do tempo do servidor |
| Mesmo fluxo precisa da hora em vários lugares (domínio, repositório, auditoria) | Ler uma vez e passar como parâmetro/contexto | Se não for possível, injetar um relógio por requisição que memorize a primeira leitura |
| A lógica depende de "agora" e precisa de teste | Injetar a interface de relógio; usar relógio fixo/controlável no teste | Se o legado impede injeção, isolar a leitura em um único adaptador e trocá-lo nos testes |
| Alguma fonte de tempo da frota ainda tem diluição de segundo intercalar configurada | Uma política só em todos os nós, ou remover a diluição (ver nota) | Nada a configurar; tratar o segundo `60` só em dado histórico |
| Emissor e verificador de tempo são máquinas diferentes | Aceitar folga pequena (segundos a poucos minutos) | Se exigir precisão maior, ver tópico de sincronização e incerteza (sistemas distribuídos) |
| Precisa de unicidade ou ordem monotônica de eventos | Contador/identificador sequencial ou relógio lógico, não timestamp de parede ([identificadores ordenáveis por tempo](./13-identificadores-ordenaveis-por-tempo.md)) | Se timestamp for usado, aceitar empates e saltos como possíveis |
| Teste de lógica envolvendo dia/mês/ano/fuso | Fixar instante e fuso explicitamente e percorrer as datas-limite ([fusos](./02-fusos-horarios-e-horario-de-verao.md), [calendário](./04-aritmetica-de-calendario-e-recorrencia.md)) | — |

> Nota (posição minoritária): enquanto houve segundos intercalares, a recomendação dominante entre operadores foi diluí-los com um esquema comum (24 h, linear), pois evita repetição de segundo e carimbos duplicados. Há uma diretriz de boas práticas de sincronização de tempo que, ao contrário, diz que quem tem requisito legal ou estrito de UTC não deve diluir e que servidores públicos não devem diluir, e que clientes de fontes diluídas não devem aplicar tratamento de segundo intercalar nem misturar fontes. As duas posições convergem em um ponto: **nunca misturar** fontes com e sem diluição.

> Nota (posição minoritária): alguns defendem um único relógio "híbrido" (parede com garantia de não regressão) para tudo. Isso resolve a monotonicidade local, mas esconde a distinção parede/duração, não resolve saltos para frente e não vale como instante absoluto entre processos; manter os dois relógios separados é a prática mais difundida.

> Nota (posição minoritária): na biblioteca-padrão de ao menos uma linguagem, operações de diferença entre instantes monotônicos saturam em zero em vez de falhar quando a monotonicidade é violada. Isso evita pânico em produção, mas pode esconder inversão acidental de operandos; mantenha um teste que detecte essa inversão.

## Checklist

**Ao planejar**

- [ ] Para cada uso de tempo, classificar: rótulo (parede), duração (monotônico), prazo/expiração (instante absoluto + parede), ordem (relógio lógico/sequência).
- [ ] Definir a interface de relógio (instante atual; opcionalmente ponto monotônico) e quem a injeta.
- [ ] Definir qual é o relógio de autoridade e que o do cliente nunca decide.
- [ ] Definir o escopo do "agora" único (requisição, comando, transação, lote) e como é propagado.
- [ ] Definir a folga de tolerância de validade e seu limite máximo.
- [ ] Definir a política de ajuste do relógio da infraestrutura, igual em todos os nós, e conferir que nenhuma fonte de tempo ainda dilui segundo intercalar isoladamente.
- [ ] Listar datas-limite de domínio (virada de dia/mês/ano, fim de mês, ano bissexto, mudanças de horário de verão) para os testes.

**Ao revisar**

- [ ] Não há chamada direta da função global de hora fora do adaptador do relógio.
- [ ] Não há subtração de dois instantes de parede para obter duração.
- [ ] Toda duração calculada tem tratamento de valor negativo ou inválido.
- [ ] Nenhum valor monotônico é persistido, enviado ou comparado entre processos.
- [ ] O "agora" é lido uma vez por operação e reutilizado.
- [ ] Hora vinda do cliente não participa de decisão de expiração, preço, ordem ou segurança.
- [ ] Comparações de expiração têm borda explícita (`<` versus `<=`) e folga definida.
- [ ] Testes cobrem salto para frente, salto para trás, borda exata da expiração e viradas de período.
- [ ] Testes não alteram o relógio do sistema nem usam `sleep` real para "esperar passar o tempo".

## Antipadrões

| Sinal observável | Correção |
|---|---|
| `fim - inicio` com dois instantes de parede para medir latência | Trocar por leitura monotônica; guardar pontos monotônicos |
| Métrica de latência com valores negativos ou picos de 1 s quando o relógio é ajustado | Usar monotônico e descartar amostras negativas |
| Média móvel ou peso de balanceamento que fica negativo e causa falha no sorteio | Validar entrada (saturar em zero) antes de alimentar o cálculo |
| Timers ou laços que disparam em rajada após ajuste do relógio | Agendar por duração monotônica, não por instante de parede |
| Chamadas à função de hora atual espalhadas pelo domínio | Injetar relógio; ler uma vez e passar |
| Registro com `criado_em` posterior ao `atualizado_em` na mesma transação | "Agora" único por transação |
| Testes que usam `sleep` ou dependem da data real e "quebram em dia 31" ou "só no ano novo" | Relógio controlável; fixar o instante |
| Teste "passa localmente e falha na integração em outro fuso" | Fixar fuso e instante explicitamente na preparação do teste |
| Expiração calculada com a hora do navegador ou do aplicativo móvel | Usar tempo do servidor; opcionalmente guardar o do cliente como dado informativo |
| Tokens ou links rejeitados por segundos de diferença entre máquinas | Folga pequena e documentada; sincronizar relógios; monitorar desvio |
| Folga de validade de dezenas de minutos "para garantir" | Reduzir; folga grande amplia a janela de abuso |
| Frota com alguns nós configurados para diluir segundo intercalar e outros não | Política única nas fontes de tempo |
| Última escrita vence com carimbo de parede de máquinas diferentes | Usar ordem lógica/versionamento; não confiar no relógio de parede |
| Alteração do relógio do sistema operacional para "simular o futuro" em testes de integração | Relógio injetado ou deslocado por configuração, só no processo testado |
| Tempo de expiração calculado como `emitido_em + ttl_atual_de_config` na verificação | Persistir o instante de expiração na emissão |
| Código de tratamento de salto de relógio nunca executado em teste | Teste que salta o relógio de teste e verifica comportamento |

## Exemplo agnóstico

```
// Interface mínima do relógio (injetada)
interface Relogio:
    agora() -> Instante            // parede, absoluto
    ponto() -> PontoMonotonico     // só para duração local
    // duração entre pontos: sempre >= 0 ou "inválida"

// Produção
class RelogioDoSistema implements Relogio:
    agora() = leitura_parede_do_sistema()
    ponto() = leitura_monotonica_do_sistema()

// Teste
class RelogioFalso implements Relogio:
    instante_atual
    ponto_atual
    fixar(i) ; avancar(duracao)    // avançar move agora e ponto juntos
    recuar(duracao)                // simula salto de parede; ponto NÃO recua
    saltar_parede(duracao)         // altera só agora(); ponto intacto

// "Agora" único por operação
funcao tratar_requisicao(req, relogio):
    t = relogio.agora()            // única leitura
    ctx = Contexto(agora = t)
    return processar(req, ctx)     // demais camadas recebem ctx.agora

// Duração com defesa
funcao medir(relogio, trabalho):
    p0 = relogio.ponto()
    trabalho()
    d = diferenca(relogio.ponto(), p0)
    se d < 0: registrar_alerta("duracao negativa"); d = 0   // ou descartar a amostra
    return d

// Emissão e validação de expiração (autoridade = servidor)
funcao emitir(relogio, ttl):
    t = relogio.agora()
    return Token(emitido_em = t, expira_em = t + ttl)

funcao valido(token, relogio, folga):
    t = relogio.agora()
    // válido enquanto agora < expira_em + folga; válido a partir de emitido_em - folga
    return (t >= token.emitido_em - folga) e (t < token.expira_em + folga)

// Testes de datas-limite (determinísticos)
teste "expira exatamente na borda":
    r = RelogioFalso(fixar("2024-12-31T23:59:59Z"))
    tk = emitir(r, duracao("1s"))
    r.avancar(duracao("999ms"))   ; afirmar valido(tk, r, folga = 0)
    r.avancar(duracao("1ms"))     ; afirmar nao valido(tk, r, folga = 0)

teste "salto para trás não gera duração negativa":
    r = RelogioFalso(...)
    d = medir_com(r, () -> r.saltar_parede(-duracao("1s")))
    afirmar d >= 0

teste "virada de ano em fuso local":
    r = RelogioFalso(fixar("2024-12-31T23:30:00-03:00"))   // fuso explícito
    afirmar dia_civil(r.agora(), fuso = "local") == "2024-12-31"
    r.avancar(duracao("31min"))
    afirmar dia_civil(r.agora(), fuso = "local") == "2025-01-01"
```

Casos de datas-limite que toda suíte de domínio com tempo deveria percorrer: fim de dia (23:59:59.999 e 00:00:00), último e primeiro dia do mês, 28/29 de fevereiro, 31 de dezembro para 1º de janeiro, mudança de horário de verão (hora que não existe e hora repetida, ver [fusos e horário de verão](./02-fusos-horarios-e-horario-de-verao.md)), retrocesso de 1 s do relógio e, se o sistema lê dados históricos, entrada com segundo `60` (até 2016-12-31).

## Referências

**Livros**

- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 8 "The Trouble with Distributed Systems", seção "Unreliable Clocks" (relógios de parede versus monotônicos, sincronização e desvio) — https://candost.blog/books/the-trouble-with-distributed-systems — embasa: distinção parede/monotônico, saltos pela sincronização, risco de decidir por timestamp (resumo de leitor; livro não aberto: citado por conhecimento consolidado, confirmado por man page e documentação das bibliotecas abaixo)
- Steve Freeman e Nat Pryce, *Growing Object-Oriented Software, Guided by Tests* (não aberto: citado por conhecimento consolidado; capítulo sobre testar com tempo, "Time" e injeção de dependências como "portas" para fontes não determinísticas) — sem URL aberta — embasa: tratar o relógio como colaborador injetado; a regra de injeção é confirmada pelas fontes abertas abaixo

**Artigos/papers**

- IETF, RFC 8633, *Network Time Protocol Best Current Practices*, seções 3.2, 3.7, 3.7.1 e 5.2 — https://www.rfc-editor.org/rfc/rfc8633 — embasa: segundo intercalar, diluição, não misturar fontes diluídas e não diluídas, risco de saltos de tempo
- IETF, RFC 7519, *JSON Web Token*, seção 4.1.4 — https://www.rfc-editor.org/rfc/rfc7519#section-4.1.4 — embasa: semântica de expiração e início de validade, folga pequena por desvio de relógios
- LWN, análise do problema do segundo intercalar de 2012 no kernel — https://lwn.net/SubscriberLink/504744/074ea424231333a8/ — embasa: bug de timers no segundo intercalar de 2012, caminho raro sem teste regular

**Blogs**

- Cloudflare, *How and why the leap second affected Cloudflare DNS* — https://blog.cloudflare.com/how-and-why-the-leap-second-affected-cloudflare-dns/ — embasa: duração negativa por uso de relógio de parede, correção por descarte e preferência por monotônico
- Martin Fowler, *ClockWrapper* (bliki) — https://martinfowler.com/bliki/ClockWrapper.html — embasa: encapsular a leitura do tempo para permitir substituir o "agora" em testes

**Sites/guias de referência**

- BIPM, Resolução 5 da 28ª CGPM (2026) — https://www.bipm.org/en/cgpm-2026/resolution-5 — embasa: UTC contínuo a partir de 20 de maio de 2027, |UT1−UTC| de até 3 600 s, continuidade por vários séculos.
- IANA, tabela de segundos intercalares da base de fusos — https://data.iana.org/time-zones/data/leapseconds — embasa: 27 segundos intercalares, todos positivos, o último em 31/12/2016; tabela encerrada, sem novos previstos.
- Google Public NTP, *Leap Smear* — https://developers.google.com/time/smear — embasa: diluição linear de 24 h, desvio máximo de cerca de 0,5 s, não misturar com fontes sem diluição
- Linux man-pages, `clock_gettime(2)` — https://man7.org/linux/man-pages/man2/clock_gettime.2.html — embasa: relógio de parede sujeito a saltos, monotônico sem saltos mas sujeito a ajuste de taxa, variante que conta suspensão
- Rust standard library, `std::time::Instant` — https://doc.rust-lang.org/std/time/struct.Instant.html — embasa: monotonicidade "salvo defeitos de plataforma", saturação em zero, suspensão não especificada
- Java SE, `java.time.Clock` — https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/time/Clock.html — embasa: passar o relógio como parâmetro, relógio fixo e deslocado para testes
- Noda Time, *Testing with a fake clock* — https://nodatime.org/3.0.x/userguide/testing — embasa: interface de relógio injetada, relógio falso que fixa, avança e avança por leitura, relógio zonado construído sobre o relógio base
