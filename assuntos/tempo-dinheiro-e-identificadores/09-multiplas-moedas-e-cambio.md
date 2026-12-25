---
assunto: tempo-dinheiro-e-identificadores
topico: multiplas-moedas-e-cambio
resumo: "Como modelar taxa de câmbio, converter, arredondar, agregar e relatar valores em várias moedas sem perder auditabilidade nem distorcer o histórico."
quando_ler: "ao projetar qualquer fluxo que cobra, liquida, soma ou reporta valores em mais de uma moeda, ou ao modelar tabela de taxas de câmbio"
relacionados: [tempo-dinheiro-e-identificadores/06-representacao-numerica-e-precisao-decimal, tempo-dinheiro-e-identificadores/07-arredondamento, tempo-dinheiro-e-identificadores/08-modelagem-de-dinheiro, tempo-dinheiro-e-identificadores/01-modelo-de-tempo-e-tipos-temporais, tempo-dinheiro-e-identificadores/02-fusos-horarios-e-horario-de-verao, tempo-dinheiro-e-identificadores/18-formatacao-e-interpretacao-por-locale, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, dominios-especializados, integracao-e-legado]
---
# Múltiplas moedas e conversão cambial

## Conceitos

**Escopo.** Este tópico começa onde [08-modelagem-de-dinheiro](./08-modelagem-de-dinheiro.md) termina: quantia e moeda já são um par inseparável. Aqui trata-se do que acontece quando há mais de uma moeda no sistema. Não cobre o razão contábil nem o reconhecimento de ganho ou perda cambial (ver [dominios-especializados](../dominios-especializados/)) nem a integração com provedores de pagamento e de cotação (ver [integracao-e-legado](../integracao-e-legado/)).

**Papéis de moeda.** Uma mesma operação pode envolver até quatro moedas, e cada uma responde a uma pergunta diferente:

| Papel | Pergunta que responde |
|---|---|
| Moeda da transação (de origem) | Em que moeda o fato econômico foi acordado ou cobrado? |
| Moeda de apresentação | Em que moeda o cliente vê o preço e o valor cobrado? |
| Moeda de liquidação | Em que moeda o dinheiro efetivamente entra ou sai da conta? |
| Moeda de relatório (funcional ou base) | Em que moeda a organização consolida resultados? |

Elas podem coincidir (caso simples) ou ser todas distintas. O erro estrutural mais comum é ter um único campo "moeda" para tudo.

**Taxa de câmbio é um dado, não uma constante.** Uma cotação é um fato observado ou decretado, com origem, vigência e precisão. Sem esses atributos ela não é auditável. Atributos mínimos:

- **par ordenado**: moeda base e moeda cotada (ex.: base A, cotada B);
- **direção e convenção**: "1 unidade da base vale `taxa` unidades da cotada". Uma taxa sem convenção explícita é ambígua, pois multiplicar e dividir dão resultados opostos;
- **instante ou data de vigência**: com o modelo de tempo de [01-modelo-de-tempo-e-tipos-temporais](./01-modelo-de-tempo-e-tipos-temporais.md); instantes em UTC, e datas civis apenas quando a fonte publica por dia (e então com o fuso da fonte registrado, ver [02-fusos-horarios-e-horario-de-verao](./02-fusos-horarios-e-horario-de-verao.md));
- **fonte** e, quando existir, **tipo** (referência oficial, compra, venda, média, fechamento, taxa contratada);
- **precisão**: quantidade de dígitos significativos publicada, mantida em decimal exato (ver [06-representacao-numerica-e-precisao-decimal](./06-representacao-numerica-e-precisao-decimal.md));
- **identificador próprio** da cotação, para que transações possam referenciá-la.

**Taxa de referência não é taxa transacionável.** Publicações de bancos centrais servem como referência informativa; o preço efetivo de uma conversão inclui margem, spread e tempo de execução. O sistema precisa saber qual das duas está registrando.

**Conversão cruzada.** Quando não há cotação direta entre duas moedas, usa-se uma moeda pivô (triangulação): A para pivô, pivô para B. A taxa cruzada implícita é o produto das duas taxas; ela herda os erros de precisão e os instantes de vigência de ambas.

**Taxa inversa.** Para uma taxa base→cotada, a inversa matemática (1/taxa) quase nunca é representável com a mesma precisão. Arredondar a inversa e usá-la produz resultado diferente de dividir pela taxa original. Por isso a regra legal de introdução do euro proíbe usar taxas inversas derivadas: as mesmas seis cifras significativas servem nos dois sentidos, multiplicando em um e dividindo no outro.

**Não reversibilidade.** Converter A→B→A raramente devolve a quantia inicial. Há dois motivos independentes: (1) cada conversão arredonda para a menor unidade da moeda de destino; (2) a taxa de volta é outra cotação (spread, outro instante) ou uma inversa arredondada. Isso não é bug: é propriedade da operação. O sistema deve projetar-se para nunca depender de ida e volta fechar.

**Valor original é o fato; valor convertido é derivado e congelado.** O que foi cobrado, pago ou contratado na moeda da transação é o dado primário. O valor convertido é um resultado numérico de (valor original, taxa aplicada, regra de arredondamento). Depois de calculado e usado em uma decisão, cobrança, extrato ou relatório fechado, ele deixa de ser função pura e passa a ser registro histórico.

**Três momentos do câmbio.** Uma operação tem, no mínimo, os momentos de cotação (preço mostrado), de autorização/captura (compromisso) e de liquidação (dinheiro movido). A taxa pode ser a mesma nos três (taxa travada), ou diferente em cada um. A diferença entre a taxa de um momento e a do seguinte é uma diferença de câmbio, cujo tratamento contábil está fora de escopo; o que este tópico exige é que o sistema registre as taxas e valores de cada momento relevante para que a diferença possa ser calculada e explicada depois.

**Moedas mudam.** Códigos alfabéticos de três letras e códigos numéricos identificam moedas em um padrão internacional mantido por uma agência com emendas numeradas. Moedas são criadas, retiradas e redenominadas; um país que adota outra moeda faz a antiga virar histórica. Existem também códigos que não são de moeda nacional: metais preciosos (prefixo X), unidades de conta supranacionais, o código de teste e o código "sem moeda". A quantidade de casas decimais (unidade menor) é atributo da moeda, varia (0, 2, 3 e até 4) e pode mudar ao longo do tempo.

## Regras

### Modelo de moeda e taxa

1. **DEVE** distinguir moeda de transação, apresentação, liquidação e relatório como campos separados quando houver qualquer chance de divergirem. Porque: reunir papéis em um só campo torna impossível explicar diferenças de valor e quebra quando a primeira venda internacional chega.
2. **DEVE** modelar taxa de câmbio como entidade com par ordenado, convenção de direção, vigência, fonte, tipo, precisão e identificador. Porque: sem esses atributos a taxa não é reproduzível nem auditável.
3. **DEVE** armazenar a taxa como decimal exato (ou inteiro escalado) com a precisão da fonte, nunca como ponto flutuante binário. Porque: erro de representação contamina todo valor convertido (ver [06-representacao-numerica-e-precisao-decimal](./06-representacao-numerica-e-precisao-decimal.md)).
4. **DEVE** registrar explicitamente a convenção "1 base = taxa cotada" e nomear o campo de modo a tornar a direção evidente (ex.: `unidades_cotada_por_base`). Porque: multiplicar onde se deveria dividir é o erro cambial mais frequente e não gera exceção.
5. **DEVE** tratar taxa como dado imutável e com histórico: correção de cotação cria nova versão com vigência, nunca sobrescreve a anterior. Porque: transações antigas referenciam a taxa que usaram.
6. **DEVE** validar a moeda contra o catálogo de códigos conhecido na entrada (e rejeitar códigos desconhecidos ou inativos para a data da operação). Porque: texto livre de moeda gera "usd", "US$" e "840" como moedas diferentes.
7. **DEVERIA** guardar o código alfabético como identificador de domínio e o numérico apenas para integração, e manter a unidade menor (casas decimais) numa tabela de moedas com vigência. Porque: a unidade menor de uma moeda pode mudar, e valores históricos precisam do valor vigente na época.

### Conversão

8. **DEVE** converter com a taxa integral, sem arredondar nem truncar a taxa, e arredondar apenas o resultado final para a unidade menor da moeda de destino, uma única vez. Porque: arredondar taxa e resultado acumula erro, e é a regra aplicada na conversão legal do euro.
9. **DEVE** declarar a regra de arredondamento da conversão (modo e escala) como parte da política cambial do sistema, e aplicá-la em um único ponto do código (ver [07-arredondamento](./07-arredondamento.md)). Porque: regras espalhadas produzem totais divergentes entre telas e relatórios.
10. **DEVE** usar a taxa original nos dois sentidos (multiplicar em um, dividir no outro) quando precisar converter de volta. **EVITAR** derivar e arredondar uma taxa inversa para reutilizar. Porque: a inversa arredondada introduz erro sistemático que cresce com o valor.
11. **DEVE** converter entre duas moedas sem cotação direta por pivô documentado, aplicando a política de arredondamento do pivô de forma consistente (ver "Decisões"). Porque: o resultado depende de arredondar ou não o valor intermediário.
12. **DEVE** falhar de forma explícita (erro tipado) quando faltar taxa para o par e a data pedidos, em vez de usar zero, um, a última taxa conhecida ou ignorar o item. Porque: usar silenciosamente outro valor distorce totais sem alarme. Se houver política de "última taxa disponível", ela deve ser explícita, com limite de idade, e registrada no resultado.
13. **EVITAR** somar, subtrair ou comparar quantias de moedas diferentes sem conversão explícita. Porque: a operação não tem significado numérico; a API deve recusá-la por tipo (ver [08-modelagem-de-dinheiro](./08-modelagem-de-dinheiro.md)).
14. **EVITAR** confiar em ida e volta (A→B→A) como teste de correção, como desfazer de operação ou como reconciliação. Porque: não fecha por construção.

### Registro e reprodutibilidade

15. **DEVE** persistir, em cada registro que envolva conversão: valor original, moeda original, identificador e valor da taxa aplicada, momento de vigência, moeda de destino, valor convertido e regra de arredondamento usada. Porque: recalcular depois com tabela atual produz número diferente do que o cliente viu, pagou ou recebeu.
16. **DEVE** tratar o valor convertido já usado em cobrança, documento fiscal, extrato ou relatório fechado como imutável. Reprocessamento gera novo registro de ajuste vinculado, nunca altera o original. Porque: o histórico precisa permanecer idêntico ao que foi comunicado.
17. **DEVE** guardar a taxa efetivamente aplicada na liquidação separadamente da taxa cotada ou autorizada, e o valor liquidado na moeda de liquidação como dado reportado pelo liquidante, não recalculado. Porque: a taxa de liquidação é fato externo, e a diferença para a cotada é o dado que explica a conciliação.
18. **DEVERIA** travar a taxa (rate lock) por validade explícita quando a experiência prometer preço fixo, registrando quando ela expira e o que acontece depois (recotar, rejeitar, absorver). Porque: sem política de expiração o sistema ora absorve, ora repassa a diferença de forma imprevisível.
19. **DEVERIA** registrar a diferença entre taxa cotada, autorizada e liquidada em colunas próprias ou em evento derivado, para que o módulo contábil consuma. Porque: separa responsabilidades sem perder o dado.
20. **DEVE** em estorno ou reembolso decidir e documentar a política: reembolsar o valor original na moeda original (cliente recebe o que pagou, a diferença cambial fica com quem a política determinar) ou reconverter com taxa atual. **DEVERIA** adotar a primeira por padrão. Porque: reconverter faz o cliente receber valor diferente do pago por razões fora do seu controle.

### Agregação e relatórios

21. **DEVE** agregar conforme a base do relatório. "Como ocorreu": somar os valores convertidos já gravados nas transações, na moeda de relatório. Saldo ou reavaliado: somar por moeda original (exato, sem câmbio) e converter cada subtotal com a taxa da política. Fluxo sem convertido gravado: agrupar por (data da taxa, moeda) e converter cada subtotal. Porque: converter o subtotal de um fluxo inteiro com uma taxa só diverge do que já foi cobrado e comunicado.
22. **DEVE** escolher e documentar a política de taxa de relatório por tipo de métrica: taxa da data da transação (histórica) para fluxos, taxa de fim de período para saldos e posições, taxa média do período apenas para indicadores que a exigem. **DEVE** nunca misturar políticas na mesma métrica. Porque: cada política responde a uma pergunta diferente e mistura gera números irreconciliáveis.
23. **DEVE** distinguir relatório "como ocorreu" (usa as taxas gravadas nas transações) de relatório "reavaliado" (reconverte tudo com uma taxa única de data X). Ambos são legítimos; rotular qual foi usado. Porque: o mesmo conjunto de dados rende totais diferentes e o consumidor precisa saber a base.
24. **DEVE** casar a granularidade do dado e a da tabela de taxas (diária com diária, mensal com mensal) e declarar o que acontece em dias sem cotação (fim de semana, feriado, dia sem publicação). Porque: transação sem taxa na data exata é o caso comum, não a exceção.
25. **DEVERIA** reportar o resíduo de arredondamento quando a soma dos itens convertidos diferir do total convertido, e escolher uma das duas formas de forma explícita (soma dos itens convertidos, ou total convertido com alocação do resíduo). Porque: itens e total diferentes por centavos geram contestação.
26. **DEVE** manter uma série histórica de taxas imutável e versionada para permitir reexecutar relatórios antigos com o mesmo resultado. Porque: relatório não reprodutível é relatório não auditável.

### Moedas que mudam, somem ou não são nacionais

27. **DEVE** modelar moeda com vigência: código, nome, unidade menor, início e fim de validade, e sucessora (quando houver). Porque: um valor de 1998 em moeda extinta continua válido e legível.
28. **DEVE** preservar o código original em registros históricos e criar o vínculo de redenominação com fator e data (ex.: 1 nova = N antigas), em vez de reescrever registros antigos com o código novo. Porque: reescrever perde o fato original e quebra reconciliações com documentos externos.
29. **DEVE** tratar mudança de unidade menor (casas decimais) por vigência: o valor armazenado em unidades menores só tem significado junto com a escala vigente na data. **DEVERIA** guardar a escala usada junto do valor se o armazenamento for em inteiros. Porque: o mesmo inteiro significa quantias diferentes antes e depois da mudança.
30. **DEVE** decidir explicitamente quais códigos não nacionais são aceitos (metais, unidades de conta, "sem moeda", teste) e rejeitar o resto. **EVITAR** aceitar o código de teste ou "sem moeda" em ambiente produtivo. Porque: eles passam em validação de formato e entram em totais.
31. **DEVERIA** tratar metais preciosos e unidades de conta como "commodities" com unidade própria (ex.: onça), nunca com a escala de moeda corrente. Porque: não seguem a convenção de centavos.
32. **DEVE** tratar moeda cuja cotação foi suspensa pela fonte como estado do dado: nenhuma taxa nova, última data conhecida preservada, conversão falha ou segue política explícita. Porque: usar a última taxa indefinidamente apresenta número que parece vigente e não é.
33. **DEVERIA** carregar o catálogo de moedas e suas escalas de uma fonte de dados mantida (dado, não código), com rotina de atualização versionada. Porque: emendas ao padrão ocorrem sem aviso de código e metas de deploy não as acompanham.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Cobra e liquida na mesma moeda e só reporta nela | Uma moeda, sem tabela de taxas; guarde só o código da moeda no valor | Modele os quatro papéis de moeda |
| Cliente vê moeda diferente da que a conta recebe | Registre moeda de apresentação e de liquidação; converta uma vez, na captura, e registre a taxa | Um par moeda/valor basta |
| Preço é prometido ao cliente por tempo limitado | Taxa travada com validade e política de expiração registradas | Taxa do momento da captura |
| Liquidante informa valor e taxa efetivos | Grave o informado como fato; guarde a cotada ao lado e calcule a diferença | Calcule localmente e marque como estimado |
| Precisa converter A para B sem par direto | Triangule por pivô fixo do domínio, registrando as duas taxas | Pivô configurável por par, apenas com regra explícita e versionada |
| Triangulação: arredondar o valor no pivô? | Sim, quando a regra do mercado ou da norma o exigir (escala mínima documentada no pivô). A norma de introdução do euro admite arredondar o intermediário para não menos de três casas decimais, e outro método só se der o mesmo resultado | Não arredondar o intermediário e arredondar só no final, se o contrato permitir |
| Precisa do valor no sentido inverso | Use a taxa original (dividir) ou a cotação inversa publicada, registrada como dado | Nunca use 1/taxa arredondada |
| Estorno de transação convertida | Reembolsar na moeda original com o valor original | Reconverter com taxa atual só se contrato ou regulação mandar, registrando as taxas |
| Relatório de fluxo (receita, despesa) | Taxa da data da transação gravada na transação | Taxa média do período, só se declarada |
| Relatório de saldo ou posição | Taxa de fim do período de relatório | Taxa da data corrente, rotulada como "reavaliado" |
| Há muitas transações por dia e moeda, sem convertido gravado | Agregue por (data, moeda) e converta o subtotal com uma taxa | Converta item a item e some (se a política exigir valores por item) |
| Dia sem cotação | Política explícita: última disponível com limite de idade, ou falha | Nunca zero nem 1 |
| Moeda foi redenominada | Novo código, vínculo com fator e data; registros antigos preservados | Se o código foi mantido, trate como mudança de escala com vigência |
| Moeda deixou de existir | Mantenha no catálogo como histórica; bloqueie novas transações | Remover do catálogo nunca |
| Código não nacional (metal, unidade de conta) | Aceite só em fluxos que o declaram, com unidade própria | Rejeitar |

> Nota (posição minoritária): parte dos sistemas armazena só o valor convertido na moeda base e calcula o original sob demanda, para simplificar relatórios. A posição dominante, e adotada aqui, é o oposto: o original é o fato. A abordagem minoritária só é segura quando o sistema nunca precisa reembolsar, conciliar com liquidante nem mostrar o valor na moeda do cliente. Outra divergência: alguns usam taxa inversa publicada como se fosse a mesma cotação; a norma de introdução do euro a proíbe, e plataformas de dados que trabalham com tabela de taxas costumam dividir ou multiplicar conforme a convenção da tabela. Em ambos os casos o ponto comum é registrar a convenção. Uma terceira divergência: convertido item a item versus convertido o agregado (por data e moeda); a segunda é mais barata e a primeira é a única que bate com documentos emitidos por item.

## Checklist

**Ao planejar**

- [ ] Listei os papéis de moeda do produto (transação, apresentação, liquidação, relatório) e decidi quais coincidem.
- [ ] Decidi a moeda de relatório e a política de taxa por tipo de métrica (histórica, fim de período, média).
- [ ] Defini a fonte de cotações, seu tipo (referência ou transacionável), horário de publicação e dias sem cotação.
- [ ] Defini a convenção de direção da taxa e o nome dos campos.
- [ ] Defini a regra de arredondamento da conversão (modo, escala, momento) e a de triangulação.
- [ ] Defini o que fazer quando faltar taxa (erro, última disponível com limite de idade).
- [ ] Decidi se há taxa travada, sua validade e o que ocorre depois.
- [ ] Defini a política de estorno e reembolso em moeda diferente da original.
- [ ] Decidi como registrar cotada, autorizada e liquidada.
- [ ] Listei moedas aceitas, escalas, códigos não nacionais permitidos e como o catálogo é atualizado.
- [ ] Tenho plano para moeda redenominada ou extinta (vigência, sucessora, fator).
- [ ] Conferi o que fica fora (razão contábil, integrações) e para onde o dado será entregue.

**Ao revisar**

- [ ] Nenhum campo único de "moeda" serve a mais de um papel quando eles podem divergir.
- [ ] Toda conversão persiste original, taxa aplicada (com identificador e vigência), convertido e regra de arredondamento.
- [ ] Nenhum valor convertido já usado é recalculado com taxa atual.
- [ ] Taxa não aparece como ponto flutuante binário nem sem convenção de direção.
- [ ] Taxa inversa derivada e arredondada não é usada em lugar nenhum.
- [ ] Arredondamento ocorre uma vez, no resultado, em um único ponto do código.
- [ ] Não existe soma ou comparação direta entre moedas diferentes; a API recusa.
- [ ] Taxa ausente falha com erro explícito (sem zero, sem 1, sem omissão silenciosa).
- [ ] Testes cobrem ida e volta que não fecha, taxa ausente, dia sem cotação, moeda sem decimais e com três decimais.
- [ ] Relatório "como ocorreu" soma os convertidos gravados; saldo e reavaliado somam por moeda original antes de converter; todos declaram a política de taxa.
- [ ] Catálogo de moedas tem vigência; registros históricos mantêm o código original.
- [ ] Códigos de teste e "sem moeda" são rejeitados em produção.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Tabela de transações só com `valor` convertido para a moeda base | Persistir original, moeda, taxa, vigência e convertido |
| Relatório antigo muda de total quando a tabela de taxas é atualizada | Congelar taxa por transação; versionar a série de taxas |
| Campo `taxa` sem direção, ou código que ora multiplica ora divide | Convenção única, campo nomeado, teste de direção |
| Taxa em ponto flutuante binário ou com menos dígitos que a fonte | Decimal exato com a precisão da fonte |
| Taxa inversa calculada (1/taxa), arredondada e gravada | Usar a taxa original e dividir; ou guardar a cotação inversa como dado |
| Teste "converte A→B→A e compara com o valor inicial" falhando às vezes | Aceitar não reversibilidade; testar contra valores esperados fixos |
| Estorno reconverte com taxa do dia e cliente recebe valor diferente | Reembolsar o valor original na moeda original (ou política documentada) |
| `SUM` direto sobre coluna de valores de moedas misturadas | Somar os convertidos gravados na moeda do relatório, ou agregar por moeda original e converter subtotais (regra 21) |
| Taxa ausente vira 0, 1 ou é ignorada na soma | Erro explícito; política de última taxa disponível com limite de idade |
| Última taxa conhecida usada por meses para moeda sem cotação | Limite de idade; alerta; bloquear conversão |
| Taxa de referência de banco central usada como preço executável | Separar tipo de taxa; aplicar margem e fonte transacionável |
| Taxa cotada tratada como se fosse a liquidada | Guardar liquidada como fato do liquidante e calcular a diferença |
| Escala fixa de 2 casas para toda moeda | Escala por moeda com vigência (0, 2, 3, 4 casas) |
| Moeda redenominada com o código reescrito em todo o histórico | Preservar código antigo; vínculo com fator e data |
| Moeda extinta removida do catálogo e registros antigos quebram | Manter como histórica, bloqueando novas transações |
| Código de teste ou "sem moeda" presente em dados de produção | Lista de aceitos por fluxo; rejeitar o restante |
| Soma dos itens convertidos difere do total convertido sem explicação | Escolher e documentar a forma; alocar o resíduo |
| Conversão usa data de hoje em vez da data da transação | Receber a data de vigência como parâmetro; sem relógio implícito (ver [05-relogio-como-dependencia](./05-relogio-como-dependencia.md)) |

Visão geral de outros antipadrões do assunto: [19-antipadroes-e-criterios-de-escolha](./19-antipadroes-e-criterios-de-escolha.md).

## Exemplo agnóstico

Esquema neutro (tipos lógicos; `dec` = decimal exato):

```
currency(code, numeric_code, minor_unit_digits, valid_from, valid_to, successor_code,
         kind)                      -- kind: NATIONAL | SUPRANATIONAL | METAL | TEST | NONE
currency_redenomination(old_code, new_code, factor, effective_on)

fx_rate(
  rate_id,                          -- identificador referenciável
  base_code, quote_code,            -- 1 base = rate quote
  rate           dec(24, 12),       -- exato; precisão da fonte preservada
  rate_kind,                        -- REFERENCE | BUY | SELL | MID | CONTRACTED | SETTLEMENT
  source,
  effective_at   instant_utc,       -- ou effective_on date + source_tz
  published_at   instant_utc,
  supersedes_rate_id                -- correção = nova linha
)

money_conversion(
  conversion_id,
  original_amount, original_code,   -- o fato
  rate_id, rate_snapshot,           -- referência e cópia do valor aplicado
  rounding_mode, target_scale,
  converted_amount, converted_code, -- derivado e congelado
  stage                             -- QUOTE | AUTHORIZATION | SETTLEMENT
)
```

Conversão (pseudocódigo):

```
convert(original, target_code, rate, rounding):
    if original.code == target_code: return original
    if rate.base == original.code and rate.quote == target_code:
        raw = original.amount * rate.rate           -- taxa integral, sem arredondar
    elif rate.base == target_code and rate.quote == original.code:
        raw = original.amount / rate.rate           -- usa a mesma taxa, nunca 1/taxa
    else:
        raise RateMismatch(original.code, target_code, rate.id)
    scaled = round(raw, scale_of(target_code, at = rate.effective_at), rounding)  -- arredonda 1 vez
    return Money(scaled, target_code), Conversion(original, rate.id, rate.rate, rounding, scaled)

convert_via_pivot(original, target_code, pivot, r1, r2, rounding, pivot_scale):
    mid = original.amount * r1.rate       -- original -> pivô (convenção de r1: pivô por unidade de original)
    mid = round(mid, pivot_scale, rounding)   -- só se a política do mercado exigir
    ...                                   -- pivô -> destino, arredonda o resultado final
```

Registro de liquidação diferente da cotação:

```
quote:        100.00 A -> 108.40 B    taxa 1.0840   (stage=QUOTE,  rate_kind=BUY)
settlement:   100.00 A -> 107.90 B    taxa 1.0790   (stage=SETTLEMENT, rate_kind=SETTLEMENT, informado pelo liquidante)
difference:   settlement.converted - quote.converted = -0.50 B
              -> gravada como dado derivado, entregue ao módulo contábil
```

Relatório consolidado:

```
-- 1. "como ocorreu": soma o que foi gravado; não chama taxa nenhuma
as_occurred = SUM(converted_amount) das conversões com converted_code = report_currency e stage = :stage   -- um estágio só
            + SUM(original_amount)  das transações que já nasceram em report_currency

-- 2. saldo ou reavaliado: uma taxa por moeda (fim de período, ou data X)
subtotals = SELECT currency, SUM(original_amount) FROM tx GROUP BY currency      -- exato por moeda
-- 3. fluxo sem convertido gravado: uma taxa por data e moeda
subtotals = SELECT rate_date, currency, SUM(original_amount) FROM tx GROUP BY rate_date, currency

report    = for each subtotal:                                                    -- casos 2 e 3
               rate = rate_for(currency, report_currency, policy_for(metric), rate_date ou as_of)
               convert(subtotal, report_currency, rate, rounding)
            then sum                                                              -- na moeda de relatório
-- rotular o relatório com a política usada
```

Testes essenciais:

```
convert(convert(x, A->B), B->A) != x           -- esperado e documentado
convert sem taxa para (par, data)  -> erro tipado
convert moeda 0 casas e moeda 3 casas          -- escala por moeda, não fixa
total dos itens convertidos vs total convertido -- resíduo documentado
```

## Referências

**Livros**

- Martin Fowler, *Patterns of Enterprise Application Architecture*, cap. 18 (padrão Money: moeda junto da quantia, conversão, alocação) — https://martinfowler.com/eaaCatalog/money.html — embasa: moeda inseparável da quantia, arredondamento centralizado, risco de misturar moedas (a página abre só o resumo do padrão; o texto do capítulo 18 não foi aberto: citado por conhecimento consolidado, e as regras aqui vêm confirmadas pelas demais fontes)
- Martin Fowler, *Analysis Patterns*, cap. sobre quantidade e conversão de unidades (conversion ratio) (não aberto: citado por conhecimento consolidado) — embasa: a ideia de razão de conversão como objeto com vigência; busca na web não confirmou o capítulo, então nenhuma regra depende só dele

**Artigos/papers**

- Council Regulation (EC) No 1103/97, art. 4 (texto consolidado, espelho do EUR-Lex) — https://lawplayer.com/eu/act/31997R1103 — embasa: taxa com seis cifras significativas, conversão sem arredondar nem truncar a taxa, proibição de taxas inversas derivadas, conversão entre moedas via euro com intermediário arredondado a não menos de três decimais, arredondamento do resultado ao centavo mais próximo
- Artigo de padrão multimoeda apresentado no PLoP 2015 (autoria não identificada na leitura) — https://Hillside.net/plop/2015/papers/proceedings/papers/rubis-1.pdf — embasa: a proposta de acrescentar moeda base, taxa de câmbio e data da moeda ao padrão Money (o PDF não pôde ser decodificado; o conteúdo vem do resumo de resultado de busca, sem regra que dependa só dele)

**Blogs**

- Guia de padrões DAX "Currency conversion" (SQLBI) — https://www.daxpatterns.com/currency-conversion/ — embasa: tabela de taxas por granularidade única (diária ou mensal), conversão por agrupamento (data, moeda) em vez de item a item, moeda de relatório escolhida pelo usuário, falha explícita quando falta taxa, cuidado com a convenção de direção

**Sites/guias de referência**

- European Central Bank, Euro foreign exchange reference rates — https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html — embasa: taxa publicada diariamente, base fixa, quantidade de moeda cotada por unidade da base, publicada "para fins informativos" com uso transacional desencorajado, e cotação suspensa para uma moeda (rublo) com última data preservada, precisão variando por moeda
- SIX, Secretariat of the ISO 4217 Maintenance Agency — https://www.six-group.com/en/products-services/financial-information/data-standards.html — embasa: listas de moedas correntes, de fundos e históricas, códigos alfabético e numérico, unidade menor, emendas numeradas (ex.: euro substituindo a moeda de um país e esta passando à lista histórica)
- Wikipedia, ISO 4217 — https://en.wikipedia.org/wiki/ISO_4217 — embasa: códigos com prefixo X (metais, unidade de conta, teste, "sem moeda"), unidade menor 0, 2, 3 e 4, alterações de código por revalorização (leitura parcial da página)
- Unicode CLDR, currency names and symbols — https://cldr.unicode.org/translation/currency-names-and-symbols — embasa: código novo quando um país substitui a moeda, moeda corrente versus obsoleta com intervalo de datas, a moeda ser identificada por seu código
- JSR 354, Money and Currency API — https://jcp.org/en/jsr/detail?id=354 — embasa: aritmética entre moedas diferentes e câmbio como funcionalidade explícita, classes imutáveis, informação regional fora do escopo
- Documentação de moedas e conversões de um provedor de pagamentos (Stripe) — https://docs.stripe.com/currencies/conversions — embasa: distinção entre moeda do meio de pagamento, de cobrança (apresentação) e de liquidação, conversão na liquidação, moedas que mudaram de escala (ISK, UGX) e tratamento de casos especiais
