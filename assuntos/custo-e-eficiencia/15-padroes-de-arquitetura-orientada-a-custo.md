---
assunto: custo-e-eficiencia
topico: padroes-de-arquitetura-orientada-a-custo
resumo: "Padrões de projeto que reduzem o custo estrutural: custo proporcional ao valor, adiar e agrupar trabalho, densidade e compartilhamento, camadas por criticidade, limitação de demanda, eliminação de trabalho e componentes trocáveis, cada um com seu efeito econômico e seus riscos."
quando_ler: "ao projetar ou revisar a estrutura de um sistema em que o custo de operação precisa crescer com a receita, ou ao decidir entre agrupar, adiar, consolidar, limitar ou simplificar um componente"
relacionados: [custo-e-eficiencia/01-fundamentos-de-custo-como-requisito-de-arquitetura, custo-e-eficiencia/04-economia-unitaria, custo-e-eficiencia/08-dimensionamento-orientado-a-custo, custo-e-eficiencia/09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo, custo-e-eficiencia/10-trade-off-custo-desempenho-e-confiabilidade, custo-e-eficiencia/14-economia-de-modelos-de-execucao-e-servicos-gerenciados, custo-e-eficiencia/16-desperdicio-de-recursos, custo-e-eficiencia/18-antipadroes-e-criterios-de-decisao-em-custo-e-eficiencia]
---
# Padrões de arquitetura orientada a custo

## Conceitos

**Custo estrutural** é o custo que o desenho do sistema impõe antes de qualquer otimização fina: quantas vezes os dados atravessam fronteiras pagas, quanta capacidade fica reservada para o pico, quantos componentes dedicados existem, quantas garantias são entregues a quem não precisa delas. Otimização de código reduz o custo por operação. Padrão de arquitetura orientada a custo muda a **forma** da curva de custo.

**Modelo mental central.** Todo padrão deste tópico age sobre uma de quatro alavancas:

| Alavanca | Pergunta | Padrões |
|---|---|---|
| Alinhar | O custo cresce na mesma dimensão em que a receita cresce? | custo ligado à unidade de negócio, preço por uso, camadas de oferta |
| Moldar a demanda | Esse trabalho precisa acontecer agora, assim, e tantas vezes? | lote, assíncrono, agrupamento, limitação, adiamento, eliminação |
| Adensar a oferta | Cada recurso pago está cheio? | consolidação, compartilhamento, mistura de cargas com picos diferentes |
| Diferenciar | Todo fluxo merece o mesmo nível de garantia? | camadas por criticidade, fluxos separados por perfil de uso |

Uma quinta preocupação atravessa as outras: **reversibilidade**. O perfil de custo muda (preço, volume, tecnologia). Um padrão só é econômico enquanto suas premissas valem, então o desenho deve permitir trocar o componente quando deixarem de valer.

**Custo otimizado não é custo baixo.** O objetivo é a melhor razão entre custo e valor de negócio, não o menor gasto. Frugalidade significa maximizar valor por unidade de gasto; cortar custo que sustenta uma garantia exigida é erro, não economia. Todo padrão abaixo troca custo por outra propriedade (latência, isolamento, redundância, simplicidade de operação). A troca precisa ser explícita e aceita por quem responde pelo requisito afetado.

**Capacidade ociosa é o desperdício dominante.** Cargas reais têm pico de 2 a 10 vezes a média; quem provisiona para o pico paga pelo vale. Parte da solução é elasticidade (ver [09](./09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md)); a outra parte é estrutural: reduzir a razão pico/média da própria demanda (moldar) e preencher o vale com trabalho adiável (agrupar, deslocar no tempo).

**Utilização tem teto.** À medida que a utilização se aproxima de 100%, o tempo de resposta tende ao infinito. A capacidade utilizável sem degradar o serviço costuma ficar entre 60% e 80%. Densidade máxima não é meta: a meta é utilização alta com folga calculada para a latência exigida.

**Associatividade de custo.** Em recursos cobrados por tempo de uso, usar N recursos por uma fração do tempo custa o mesmo que usar poucos por muito tempo. Cargas paralelizáveis e adiáveis podem terminar muito mais cedo sem custar mais, desde que o paralelismo seja real e o gargalo não seja outro.

## Regras

### Alinhar custo a uso e receita

1. **DEVE** identificar a dimensão em que o sistema ganha dinheiro (pedidos, usuários ativos, volume processado) e expressar o custo por essa unidade. Porque: sem a unidade, não se sabe se um aumento de custo é crescimento saudável ou desperdício (ver [04](./04-economia-unitaria.md)).
2. **DEVE** projetar para que o custo unitário caia ou, no mínimo, não suba com o volume. Porque: custo que cresce mais rápido que a receita é inviabilidade com data marcada; crescer a qualquer custo é o modo de falha dominante.
3. **DEVE** tratar custo como requisito não funcional com meta numérica (custo máximo por unidade, teto mensal) desde o desenho (ver [01](./01-fundamentos-de-custo-como-requisito-de-arquitetura.md)). Porque: requisito sem número não decide trade-off.
4. **DEVERIA** vincular limites de uso (cotas, taxas, tamanhos máximos) aos planos comerciais do produto. Porque: o limite técnico vira a mesma fronteira do preço, e o custo marginal de quem excede passa a ser cobrado ou barrado.
5. **EVITAR** custos fixos grandes para atender receita incerta. Porque: custo fixo não acompanha a queda de receita; prefira estruturas que escalam a zero ou perto de zero quando não há uso, desde que o volume esperado não torne o preço por uso maior que o fixo.

### Adiar, agrupar e tornar assíncrono

6. **DEVE** classificar cada operação como síncrona (o usuário espera o resultado) ou adiável (o resultado pode chegar depois) antes de escolher a infraestrutura. Porque: só o trabalho adiável pode ser movido para janelas baratas, agrupado ou processado por capacidade menor.
7. **DEVERIA** processar trabalho adiável em lote, com tamanho de lote e janela definidos por custo fixo por execução versus latência tolerada. Porque: o custo fixo de abrir conexão, iniciar processo ou cruzar fronteira paga-se uma vez por lote.
8. **DEVERIA** usar nivelamento de carga por fila entre produtor e consumidor, com número máximo de consumidores definido por orçamento (mecanismo em [mensageria](../mensageria-e-processamento-assincrono/)). Dimensione o consumo por `capacidade ≥ max(média / ocupação_alvo, trabalho_do_pico / prazo_máximo)`. Porque: não se paga o pico, e o teto de consumidores impede explosão de custo; mas consumo igual à média nunca drena o acúmulo, e a fila cresce sem limite.
9. **DEVERIA** agrupar chamadas pequenas ao mesmo destino em uma só (escrita em lote, consulta por lista de chaves, mensagem com vários itens). Porque: preço e latência por chamada, e não por byte, dominam em muitas fronteiras pagas.
10. **DEVE** definir, para todo lote ou fila, o prazo máximo de espera, a política de falha parcial e idempotência da reexecução. Porque: adiar sem limite vira perda de dados silenciosa ou atraso inaceitável.
11. **DEVERIA** executar cargas adiáveis e tolerantes a interrupção em capacidade interruptível ou ociosa, com ponto de retomada (checkpoint). Porque: a capacidade interrompível custa uma fração da estável, e a perda de uma execução custa só o trecho desde o último ponto salvo.
12. **EVITAR** assincronia quando o usuário precisa do resultado para continuar. Porque: o custo desloca-se para polling, notificação e estados intermediários, e a experiência piora sem ganho econômico.

### Eliminar trabalho e movimento de dados

13. **DEVE** manter dados intermediários e transitórios na memória do mesmo processo quando as etapas de um pipeline cabem em um único nó e não precisam de escala independente. Porque: cada travessia de armazenamento remoto, serialização ou orquestração externa é cobrada por operação e soma-se por item processado.
14. **DEVERIA** processar próximo ao dado (filtrar, agregar e projetar na origem; mover computação em vez de mover volume). Porque: transferência e leitura de volume são custos recorrentes que escalam com o tamanho dos dados (ver [13](./13-custo-de-rede-e-transferencia-de-dados.md)).
15. **DEVERIA** deduplicar e invalidar trabalho: não recalcular o que não mudou, não reenviar o que o destino já tem, não processar o que ninguém consumirá (técnicas de reaproveitamento em [escalabilidade-e-performance](../escalabilidade-e-performance/)). Porque: o trabalho mais barato é o que não é executado.
16. **DEVE** remover funcionalidade, relatório, integração e ambiente sem uso após avaliação de valor com o responsável pelo produto. Porque: recurso sem uso continua gerando custo de infraestrutura, manutenção e risco (ver [16](./16-desperdicio-de-recursos.md)).
17. **DEVERIA** separar dados por perfil de acesso (quente, morno, frio) e por obrigação de retenção, com expiração automática (ver [12](./12-custo-de-armazenamento-e-de-dados.md)). Porque: retenção ilimitada converte todo dado em custo permanente.

### Densidade e compartilhamento

18. **DEVERIA** consolidar componentes de baixo uso e baixa criticidade em recursos compartilhados antes de dar a cada um um recurso dedicado. Porque: a soma de muitas cargas pequenas com picos desencontrados ocupa bem menos capacidade que a soma dos picos.
19. **DEVE** medir, antes de consolidar, a utilização real, a correlação de picos entre as cargas e a dependência entre elas. Porque: consolidar cargas com picos simultâneos não libera capacidade e ainda cria contenção.
20. **DEVE** garantir isolamento mínimo em recurso compartilhado: limites por consumidor (cota de CPU, memória, taxa de requisições, conexões), segmentação lógica e observabilidade por consumidor. Porque: a densidade troca isolamento por custo, e sem limites um consumidor degrada os demais (ruído de vizinho). Modelos de isolamento multi-tenant em [multi-tenancy](../multi-tenancy/).
21. **DEVERIA** usar serviços centralizados da organização (autenticação, gateway, coleta de logs, segurança) em vez de duplicá-los por sistema. Porque: reduz custo de recurso e de responsabilidade operacional, ao preço de menos controle sobre mudanças e de dependência da equipe central.
22. **EVITAR** consolidar fluxos críticos ao negócio, ou que tenham exigências de conformidade, em recurso compartilhado com fluxos sem essas exigências. Porque: redundância e segmentação reduzidas aumentam o raio de impacto de falha e de ataque, e a conformidade vale mais que a economia.
23. **EVITAR** fundir fluxos apenas porque parecem iguais. Porque: aparência semelhante não é função semelhante; a fusão deve se basear em requisitos equivalentes (computação, entrada e saída, latência, segurança, conformidade), não em coincidência.

### Camadas por criticidade

24. **DEVE** inventariar os fluxos do sistema e classificá-los por impacto no negócio, perfil de uso e exigência de disponibilidade e recuperação. Porque: não se gasta mais que um fluxo vale sem saber o valor dele (por exemplo, finalizar compra pesa mais que histórico de compras).
25. **DEVE** definir camadas (por exemplo, essencial, importante, dispensável) com meta de disponibilidade, desempenho e recuperação para cada uma, e alocar cada componente a uma camada. Porque: garantia uniforme alta custa caro em tudo; garantia uniforme baixa quebra o que importa.
26. **DEVERIA** projetar a degradação controlada: componentes de camada baixa podem ser reduzidos, desligados ou servidos de forma simplificada quando o orçamento ou a capacidade aperta. Porque: o sistema ganha um botão de custo que não derruba o essencial.
27. **DEVERIA** separar fluxos com perfis de recurso muito diferentes em recursos distintos e agrupar fluxos semelhantes. Porque: cada fluxo recebe o tamanho e a escala certos, em vez de todos herdarem o requisito do mais exigente.
28. **DEVERIA** oferecer ao cliente camadas de serviço com níveis diferentes de garantia e preço (prazo de processamento, frequência de atualização, retenção, prioridade de atendimento). Porque: transfere o custo da garantia a quem a valoriza.
29. **DEVE** testar a recuperação de cada camada contra a meta dela. Porque: garantia barata não testada é ausência de garantia.
30. **DEVERIA** preferir modelos de recuperação de desastre que não mantenham capacidade ligada (frio, reimplantação a partir de código de infraestrutura) quando o tempo de recuperação exigido permitir. Ativo-ativo não reduz a capacidade paga com dois locais: cada um precisa aguentar o pico sozinho, 2 vezes o pico no total, como no quente-parado. Com três locais são 1,5 vez. Porque: o ganho do ativo-ativo é a capacidade estar provada em uso; a economia só aparece com três ou mais locais ou com degradação na falha, aceita e registrada.

### Limitar e modelar demanda

31. **DEVE** impor limites de taxa e de volume por consumidor nas bordas do sistema, com resposta definida para o excesso (rejeitar com sinal de tentar depois, enfileirar, degradar). Porque: sem limite, o custo de um consumidor ou de um defeito do cliente é ilimitado.
32. **DEVE** impor teto de escala (número máximo de instâncias, concorrência, tamanho de lote) em todo mecanismo de escalonamento automático. Porque: escala sem teto converte falha ou ataque em conta; o preço é aceitar degradação acima do teto, o que deve ser decisão consciente.
33. **DEVERIA** disparar escalonamento por sinal de trabalho pendente (profundidade da fila, taxa de eventos) e por métricas de negócio, não apenas por uso de CPU. Porque: o sinal de trabalho antecipa a necessidade, e métricas de negócio ligam capacidade a valor.
34. **DEVERIA** usar prioridade de atendimento: o tráfego de camada alta passa à frente do de camada baixa quando a capacidade é escassa. Porque: o teto de gasto não deve ser consumido por quem menos vale.
35. **DEVERIA** deslocar cargas flexíveis no tempo (janelas fora de pico, horários de capacidade ociosa, de preço menor ou de energia menos intensiva em carbono; ver [17](./17-sustentabilidade-e-carbono.md)). Porque: o preço e a disponibilidade da capacidade variam no tempo, e a carga adiável aproveita isso.
36. **DEVERIA** usar mensagens leves com referência ao dado pesado (separar corpo e metadados) em vez de trafegar o dado grande pelo mecanismo de mensageria. Porque: o custo de mensageria escala com o volume de cada mensagem.
37. **EVITAR** limites que o cliente legítimo atinge no uso normal sem aviso. Porque: o limite vira incidente de produto; publique-o, exponha o consumo e avise antes do corte.

### Componentes trocáveis e o que não construir

38. **DEVE** encapsular cada componente cujo custo depende de premissa instável (volume, preço, perfil de uso) atrás de uma interface própria do sistema. Porque: permite substituir o componente quando a premissa muda, sem reescrever os clientes.
39. **DEVE** registrar, para cada decisão de custo relevante, a premissa econômica, o gatilho de reavaliação (volume, razão custo/receita, mudança de preço) e o dono (ver [decisões e documentação](../decisoes-e-documentacao/)). Porque: decisão sem gatilho vira dogma, e o sucesso passado gera suposições que ninguém contesta.
40. **DEVERIA** reavaliar periodicamente as escolhas estruturais contra alternativas, inclusive voltar a desenho mais simples ou mais agrupado quando o custo da distribuição não traz benefício. Porque: a granularidade fina (muitos componentes, orquestração externa, estado em armazenamento remoto) tem custo por transição que, em fluxos de alto volume e etapas fortemente acopladas, pode superar o benefício de escala independente.
41. **DEVE** perguntar, para cada garantia e funcionalidade custosa, quem a exige, qual o custo marginal e qual o prejuízo de relaxá-la (consistência forte, latência baixa, replicação multi-região, retenção longa, personalização). Porque: garantias desproporcionais ao valor são a maior fonte de custo estrutural evitável.
42. **DEVERIA** preferir não construir: comprar, reutilizar serviço central ou deixar a funcionalidade fora do escopo quando o custo total (construir, operar, evoluir) supera o valor. Porque: todo componente construído é custo permanente de operação, segurança e manutenção.
43. **EVITAR** otimizar para um crescimento além do planejado. Porque: capacidade e complexidade para volume que talvez nunca chegue têm retorno baixo; o desenho deve permitir crescer, não já estar grande.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O usuário não precisa do resultado imediato | Torne assíncrono, agrupe e dimensione pela média sobre a ocupação-alvo e pelo prazo de drenagem do pico | Mantenha síncrono; reduza custo por outra alavanca (densidade, eliminação de trabalho) |
| O custo fixo por execução ou chamada domina o custo por item | Agrupe em lote com prazo máximo de espera | Processe item a item; lote só adicionaria latência |
| O trabalho é adiável e tolera interrupção | Rode em capacidade interruptível com checkpoint | Use capacidade estável |
| A carga tem pico muito acima da média e é adiável | Nivele com fila e teto de consumidores | Escale elasticamente e imponha teto de escala |
| Várias cargas pequenas, picos desencontrados, criticidade baixa | Consolide em recurso compartilhado com limites por consumidor | Mantenha recursos separados |
| Fluxo crítico, ou com conformidade, ou picos simultâneos | Mantenha isolado | Considere consolidar |
| Etapas de um pipeline são fortemente acopladas, alto volume e o custo por transição domina | Una em um processo com dados em memória e escale o conjunto | Mantenha etapas separadas com escala independente |
| A etapa tem necessidade de escala ou de falha independente | Separe e meça o custo da fronteira | Una |
| Fluxos de valores muito diferentes dividem o mesmo recurso | Separe por camada e dimensione cada um | Mantenha junto se os requisitos forem equivalentes |
| Clientes valorizam garantias diferentes | Ofereça camadas de serviço com preço próprio | Uma camada única, com a garantia mínima exigida |
| O consumo de um consumidor é ilimitado e o custo marginal é maior que a receita | Imponha cota, taxa e política de excesso | Registre a exceção e o dono do custo |
| Dados volumosos são consumidos em outro lugar | Processe junto ao dado e mova só o resultado | Mova o dado se o volume for pequeno e a simplicidade valer mais |
| Funcionalidade tem uso e valor baixos e custo contínuo | Remova, reinvista ou monetize | Mantenha com dono e revisão |
| A premissa econômica de um componente mudou | Troque o componente pela interface prevista | Mantenha, e registre o gatilho de reavaliação |
| Volume incerto ou intermitente | Prefira cobrança por uso, com teto de escala | Para uso alto e estável, compare com capacidade fixa ou comprometida (ver [02](./02-modelos-de-cobranca-e-compromisso-de-capacidade.md)) |

> Nota (posição minoritária): parte da literatura de arquitetura de serviços trata a decomposição fina e a escala independente de cada etapa como padrão por si só desejável, e vê o retorno a processos agrupados como regressão. A posição adotada aqui é a dominante nas orientações de custo: a granularidade é uma escolha com custo por fronteira, e o caso de uma única consolidação bem documentada (uma aplicação de monitoramento de vídeo que reduziu o custo em cerca de 90% ao juntar etapas e manter dados em memória) vale como evidência de que a decisão depende do perfil de volume e de acoplamento, não como regra geral para outros sistemas. O resultado é autorrelatado e não detalha o que se perdeu em isolamento de falha e implantação independente.

> Nota (posição minoritária): parte das orientações de custo sugere reservar capacidade ociosa de reserva (ativo-passivo) como mais simples de operar. Com dois locais, o custo de capacidade é o mesmo do ativo-ativo, e a escolha é entre simplicidade e capacidade provada em uso. Aqui prevalece não manter a capacidade ligada quando o tempo de recuperação exigido, testado, permitir.

## Checklist

**Ao planejar**

- [ ] A unidade de negócio que gera receita está definida e o custo por essa unidade tem meta.
- [ ] Cada operação está classificada como síncrona ou adiável, com prazo tolerado.
- [ ] Os fluxos estão inventariados e classificados em camadas, com meta de disponibilidade, desempenho e recuperação por camada.
- [ ] Todo mecanismo de escalonamento tem teto, e há resposta definida para demanda acima do teto.
- [ ] Todo consumidor externo tem limite de taxa e de volume, e há política de excesso.
- [ ] Os candidatos à consolidação têm utilização medida e picos analisados; os fluxos críticos e regulados estão fora do compartilhamento.
- [ ] Cada garantia custosa (consistência, latência, replicação, retenção) tem solicitante e justificativa.
- [ ] Os componentes com premissa econômica instável estão atrás de interface própria, com gatilho de reavaliação e dono.
- [ ] Foi avaliado não construir, reutilizar serviço central ou cortar escopo.
- [ ] Os custos por fronteira (chamadas, travessias de armazenamento, transferência, transições de orquestração) foram estimados por unidade de negócio.

**Ao revisar**

- [ ] O custo por unidade de negócio está caindo ou estável com o volume.
- [ ] Os lotes e as filas respeitam prazo máximo, são idempotentes e têm tratamento de falha parcial.
- [ ] Recursos compartilhados têm limites por consumidor e observabilidade por consumidor.
- [ ] A degradação controlada da camada baixa foi testada, e a recuperação de cada camada foi testada contra a meta.
- [ ] Dados e funcionalidades sem uso têm dono, prazo de expiração ou plano de remoção.
- [ ] Capacidade de recuperação de desastre ociosa foi reavaliada.
- [ ] As decisões de custo têm premissa registrada, e as premissas ainda valem.
- [ ] Há medição por componente e por camada, para que o custo seja atribuível.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Capacidade dimensionada para o pico o tempo todo; utilização média baixa | Moldar a demanda (fila, lote, adiamento) e escalar por trabalho pendente; ver [09](./09-elasticidade-e-capacidade-ociosa-sob-otica-de-custo.md) |
| Custo por unidade de negócio sobe com o volume | Revisar o desenho na dimensão que escala; remover trabalho redundante; limitar o excesso |
| Garantia máxima uniforme em todo fluxo | Classificar fluxos em camadas e relaxar a garantia nas camadas baixas |
| Pipeline de alto volume com cada etapa isolada, dados em armazenamento remoto entre etapas e conta dominada por transições e leituras | Avaliar unificar etapas acopladas em um processo com dados em memória |
| Um recurso dedicado por componente de baixo uso | Consolidar com limites e observabilidade por consumidor |
| Consolidação de cargas com picos simultâneos, ou de fluxos críticos com não críticos | Separar; consolidar só o que tem picos desencontrados e criticidade baixa |
| Escalonamento automático sem teto | Definir teto e política de degradação acima dele |
| Fila sem prazo máximo nem tratamento de falha | Definir prazo, idempotência e fila de mensagens com falha |
| Lote grande demais, que falha por inteiro e reexecuta tudo | Dividir em lotes menores, com ponto de retomada |
| Funcionalidade que ninguém usa, mas que mantém recurso ligado | Medir uso, e remover, reinvestir ou monetizar |
| Dados retidos sem expiração e sem acesso | Camadas de armazenamento e expiração por política |
| Componente de custo variável acoplado diretamente a todos os clientes | Encapsular atrás de interface e registrar gatilho de troca |
| "Sempre foi assim" como justificativa para uma escolha cara | Reavaliar contra alternativas; registrar a premissa |
| Preço ou plano que não tem limite técnico correspondente | Ligar cota técnica ao plano comercial |
| Redução de custo que removeu garantia exigida e só foi notada no incidente | Rastrear requisito por garantia; testar a degradação antes |
| Otimização para volume muito acima do plano | Dimensionar para o crescimento planejado e manter caminho de evolução |

## Exemplo agnóstico

Um serviço de processamento de documentos com duas camadas de cliente, trabalho adiável agrupado, teto de gasto e componente de extração trocável.

```
// Configuração por camada (essencial / padrão / econômica)
tier["essencial"] = { prazo_max: 1 min,  min_consumidores: 1, max_consumidores: 20 }
tier["padrao"]    = { prazo_max: 15 min, min_consumidores: 0, max_consumidores: 8  }
tier["economica"] = { prazo_max: 6 h,    min_consumidores: 0, max_consumidores: 2  }

// Borda: limite por cliente, ligado ao plano
funcao receber(cliente, documento):
    // decremento condicional num passo só; repetir com a mesma chave não consome nem cobra de novo
    r = consumir_cota(cliente, janela_atual, 1, chave = documento.id)
    se r == ESGOTADA: retornar REJEITAR(tentar_depois = fim_da_janela)
    camada = cliente.plano.camada
    tentar: fila[camada].publicar(referencia(documento), chave = documento.id,
                                  prazo = r.aceito_em + tier[camada].prazo_max)
    se a fila recusou: devolver_cota(chave = documento.id); retornar TENTAR_DE_NOVO
    se o resultado é desconhecido: retornar TENTAR_DE_NOVO   // sem devolver; a repetição usa a mesma chave
    retornar ACEITO

// Consumidor: lote por camada, teto de consumidores, dado em memória
funcao consumir(camada):
    enquanto verdadeiro:
        lote = fila[camada].pegar_ate(
                 itens = 200,
                 espera_max = min(tier[camada].prazo_max * 0.5, 60 s))   // o mais perto do prazo primeiro
        se vazio(lote): continuar
        acumulado = []                                // novo a cada lote
        para cada item em lote:                       // etapas no mesmo processo
            se agora > item.prazo: registrar_violacao_de_prazo(item)     // processa assim mesmo e alerta
            tentar:
                bytes     = ler_origem(item.referencia)   // uma leitura por item
                texto     = extrator.extrair(bytes)       // interface substituível
                acumulado += (item.chave, classificar(texto))   // sem armazenar o intermediário
            se falhar:                                // não derruba o lote
                se item.tentativas >= N: enviar_a_fila_de_falhas(item); confirmar(item)
                senão: devolver_a_fila(item, com espera)
        gravar_em_lote(acumulado)                     // uma escrita por lote, idempotente por chave do item
        confirmar(itens de acumulado)                 // caiu antes daqui: reentrega e regrava igual

// Escala: por trabalho pendente, com piso e teto por camada
funcao escalar():
    para cada camada em tier:
        alvo = ceil(fila[camada].pendentes / itens_por_consumidor_por_prazo)
        consumidores[camada] = limitar(alvo, tier[camada].min_consumidores, teto_vigente(camada))
    // acima do teto: o prazo da camada pode estourar; alerta, sem aumento do teto

funcao teto_vigente(camada):
    se degradacao[camada] existe e agora < degradacao[camada].ate: retornar degradacao[camada].teto
    retornar tier[camada].max_consumidores            // volta sozinho ao configurado

// Orçamento: degradação controlada, com validade
funcao guardar_orcamento():
    se dias_completos_no_mes < 5: usar só o detector de anomalia por uso; retornar   // projeção ainda oscila
    projetado = gasto_mes_projetado(só dias completos)
    se projetado > 0.9 * orcamento_mes:
        suspender_reprocessamentos_opcionais(ate = fim_do_mes)
        degradacao["economica"] = { teto: 1, ate: fim_do_mes }
    se projetado > 1.0 * orcamento_mes:
        alertar_dono_do_custo()                    // nunca reduz a camada essencial

// Gatilho de reavaliação (registro da decisão)
decisao_extrator = {
    premissa: "custo por documento do extrator externo < 0.002 e volume < 5M/mês",
    gatilho:  "custo/documento > 0.5 * receita/documento OU volume > 5M/mês",
    dono:     "time de plataforma",
    saida:    "trocar a implementação de extrator atrás da mesma interface"
}
```

Efeitos econômicos e riscos no exemplo: o custo por documento cai porque a leitura e a escrita se pagam por lote; a camada econômica tolera atraso e usa pouca capacidade; o teto de consumidores limita o gasto ao custo de degradar o prazo da camada baixa; o preço da camada alta cobre a garantia. Os riscos são o prazo estourado em picos acima do teto, a falha de itens ou do lote (mitigada por fila de falhas, tamanho e idempotência) e a dependência do extrator (mitigada pela interface e pelo gatilho).

## Referências

**Livros**

- Gregor Hohpe, *Cloud Strategy: A Decision-based Approach to Successful Cloud Migration*, argumentos sobre decisão, trade-offs e opções — https://architectelevator.com/book/ (página do livro aberta; o texto da obra não foi aberto: citado por conhecimento consolidado, capítulos sobre decisões e opções) — embasa: a ideia de que o custo é uma decisão de trade-off em que se mantêm opções para trocar o componente quando o perfil muda; a regra de reversibilidade está também confirmada pela Azure Well-Architected e pela Frugal Architect abaixo.
- Anne Currie, Sarah Hsu e Sara Bergman, *Building Green Software*, capítulo sobre eficiência operacional (não aberto: citado por conhecimento consolidado; as páginas da editora devolveram acesso negado) — embasa: utilização alta, adequação de tamanho e deslocamento de trabalho no tempo; confirmado pelo artigo de InfoQ listado em Blogs.
- Mark Richards e Neal Ford, *Fundamentals of Software Architecture*, capítulos sobre trade-offs e análise de arquitetura (não aberto: citado por conhecimento consolidado; a página da editora devolveu acesso negado) — embasa: a premissa de que toda decisão de arquitetura é trade-off, confirmada pela Frugal Architect (Lei III) e pela Azure Well-Architected.

**Artigos/papers**

- Michael Armbrust et al., *Above the Clouds: A Berkeley View of Cloud Computing*, 2009, seção 6 (elasticidade e transferência de risco), seção de processamento paralelo em lote — https://www2.eecs.berkeley.edu/Pubs/TechRpts/2009/EECS-2009-28.pdf — embasa: razão pico/média e desperdício por provisionamento para o pico, associatividade de custo, teto de utilização utilizável de 60% a 80% e risco de subprovisionamento.

**Blogs**

- Werner Vogels, *The Frugal Architect* (sete leis, Projetar, Medir e Observar) — https://thefrugalarchitect.com/laws/ — embasa: custo como requisito não funcional, alinhamento do custo à dimensão de receita, trade-offs explícitos, camadas por criticidade em três níveis, otimização incremental e questionamento de suposições. (Foi aberta a página de leis; o blog All Things Distributed devolveu acesso negado.)
- *Scaling up the Prime Video audio/video monitoring service and reducing costs by 90%*, relato por InfoQ (a página original redirecionou para outra e não foi aberta) — https://infoq.com/news/2023/05/prime-ec2-ecs-saves-costs — embasa: custo dominado por leituras e escritas de itens intermediários em armazenamento remoto e por transições de orquestração; consolidação em um processo com dados em memória; resultado autorrelatado de cerca de 90% de redução; ressalvas de contexto e de trade-offs não discutidos.
- *Architect software for a greener future*, InfoQ — https://www.infoq.com/articles/architect-software-for-greener-future/ — embasa: moldagem de demanda, utilização como alavanca central, adequação de tamanho e mistura de cargas com picos distintos.

**Sites/guias de referência**

- AWS Well-Architected Framework, pilar Cost Optimization (página inicial) — https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html — embasa: áreas de gestão financeira, consciência de uso, recursos eficientes e otimização contínua; custo ótimo como melhor razão entre custo e valor.
- Azure Well-Architected Framework, princípios de Cost Optimization — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/principles — embasa: custo otimizado não é custo baixo, escolha por densidade com trade-offs de fronteira de segurança, ativo-ativo sobre ativo-passivo, balizas de custo e ajuste ao crescimento planejado.
- Azure Well-Architected Framework, lista de verificação — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/checklist — embasa: recomendações de otimização de fluxos, escala, componentes, dados e consolidação.
- Azure Well-Architected Framework, estratégias de consolidação — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/consolidation — embasa: densidade de recursos, riscos (ruído de vizinho, segmentação, redundância) e consolidação de responsabilidades em recursos centralizados.
- Azure Well-Architected Framework, estratégias de custo de fluxos — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/optimize-flow-costs — embasa: inventário e priorização de fluxos, separar fluxos dissimilares, combinar similares e o risco de confundir coincidência com projeto.
- Azure Well-Architected Framework, estratégias de custo de escala — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/optimize-scaling-costs — embasa: nivelamento de carga por fila, limitação de taxa, teto de oferta, escalonamento por eventos, consolidação de computação e padrões de redução de demanda.
- Azure Well-Architected Framework, estratégias de custo de componentes — https://learn.microsoft.com/en-us/azure/well-architected/cost-optimization/optimize-component-costs — embasa: remover, reinvestir ou monetizar funcionalidades de baixo valor, recuperação de desastre quente, fria e reimplantação, simplicidade como redutor de custo.
- Google Cloud Well-Architected Framework, pilar Cost optimization — https://docs.cloud.google.com/architecture/framework/cost-optimization — embasa: quatro princípios (alinhar gasto a valor de negócio, cultura de custo, usar só o necessário, otimizar continuamente).
