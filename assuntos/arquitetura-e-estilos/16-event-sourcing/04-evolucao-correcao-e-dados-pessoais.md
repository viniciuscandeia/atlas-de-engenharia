---
assunto: "arquitetura-e-estilos"
topico: "16-event-sourcing/04-evolucao-correcao-e-dados-pessoais"
resumo: "O que fazer quando o registro imutável precisa mudar: evolução do esquema de eventos gravados, correção de erros por eventos compensatórios e exclusão de dados pessoais por separação e fragmentação criptográfica."
quando_ler: "ao alterar o formato ou o significado de um evento já em produção, ao corrigir dado ou decisão errada sem reescrever a história, ou ao atender pedido de exclusão de dados pessoais em armazém de eventos"
relacionados: [arquitetura-e-estilos/16-event-sourcing/01-eventos-fluxos-e-reidratacao, arquitetura-e-estilos/16-event-sourcing/02-concorrencia-snapshots-e-fluxos-longos, arquitetura-e-estilos/16-event-sourcing/03-projecoes-e-modelos-de-leitura, arquitetura-e-estilos/16-event-sourcing/05-quando-usar-limites-e-armadilhas, apis-e-contratos, ciclo-de-vida-dos-dados, seguranca-por-design, banco-de-dados/15-migrations-de-schema]
---
# Evolução de eventos, correção e dados pessoais

Os três temas respondem à mesma pergunta: o armazém é um registro imutável, então como mudar o que ele contém? A resposta geral é nunca reescrever a história por padrão: converter na leitura, compensar com novos eventos e separar ou cifrar o que pode precisar sumir. O esquema e a compatibilidade de eventos como contrato entre sistemas são do assunto [apis-e-contratos](../../apis-e-contratos/); aqui entram só os eventos internos do armazém.

## Conceitos

### Evolução de eventos gravados

**Por que não "só atualizar".** Eventos gravados são o registro permanente; consumidores, auditoria e a capacidade de reconstruir dependem de que o passado não mude. Ao mesmo tempo, o código muda e o formato dos eventos evolui. Por isso é preciso suportar vários formatos do mesmo evento por muito tempo. Pesquisa com engenheiros mostra que evolução de esquema é a maior dor de sistemas com event sourcing em produção.

**Tipos de mudança.**

- *Compatível*: acrescentar campo opcional (valor ausente nos eventos antigos), dar valor padrão a campo novo, ignorar campo removido na leitura, renomear campo mantendo o nome gravado e mapeando na leitura.
- *Estrutural*: aninhar campos, dividir ou fundir eventos, mudar o tipo de um campo.
- *Semântica*: o significado do evento muda. Isso é um **tipo novo de evento**, não uma versão do antigo.
- *De fronteira*: o limite dos fluxos estava errado (um fluxo que deveria ser dois).

**Estratégias, da menos para a mais invasiva** (ordem de preferência):

| Estratégia | O que faz | Custo |
|---|---|---|
| Mudança compatível com desserialização tolerante | Campos novos opcionais ou com padrão; campos extras ignorados | Quase nenhum; limite é o que cabe sem mudar sentido |
| Eventos versionados (tipo novo ou número de versão) | Novos eventos usam novo tipo; antigos permanecem; o domínio trata as duas versões | O modelo de domínio acumula lógica de várias versões |
| Conversão na leitura (upcasting) | Transformações registradas por tipo e versão convertem o evento antigo para o formato atual entre a desserialização e a lógica; podem ser encadeadas; o armazém não muda | Cadeias longas deixam a carga lenta e dificultam análise |
| Cópia e transformação (copy-transform) | Lê o armazém antigo, escreve um armazém ou fluxos novos já convertidos, troca o destino quando o novo alcança | Demorado em armazéns grandes; exige operação de migração |
| Transformação no lugar | Reescreve os eventos no próprio armazém | Quebra a imutabilidade e a auditoria, risco de perda, obriga reconstruir projeções |

**Conversão N para M.** Quando um conjunto de eventos antigos corresponde a um conjunto diferente de novos (fundir vários eventos em um), a transformação precisa agrupá-los por um vínculo confiável (identificador de correlação nos metadados). Faça na cópia e transformação, não na leitura.

**Conversão para consumidores antigos (downcasting).** O inverso do upcasting: converter evento novo para o formato antigo para um consumidor que ainda não evoluiu. Útil durante a transição.

**Registro explícito de tipos.** O mapeamento entre o nome gravado do tipo (com versão) e o tipo no código deve ser declarado, nunca derivado de nomes de classe, para que uma refatoração não altere o gravado.

**Efeito sobre snapshots, projeções e processos.** Snapshots ficam obsoletos quando o estado ou `evolve` mudam e devem ser invalidados e regerados. Projeções que dependem do formato precisam ser reconstruídas ([03](./03-projecoes-e-modelos-de-leitura.md)). Máquinas de processo que guardam estado também precisam de versionamento.

**Implantação em duas fases.** Primeiro implanta-se código que lê os dois formatos; depois, quando nenhum evento antigo precisa mais do formato velho (porque o fluxo terminou ou foi migrado), remove-se o código antigo. Fluxos curtos ([02](./02-concorrencia-snapshots-e-fluxos-longos.md)) facilitam essa aposentadoria.

**Eventos obsoletos.** Um tipo que o sistema não emite mais continua existindo no armazém; os agregados precisam continuar tratando-o na reidratação. Uma saída é mover eventos obsoletos a armazenamento frio ou deixá-los sem leitura, para que não precisem acompanhar o esquema atual.

### Correção por eventos compensatórios

**Princípio.** Um erro no registro não se apaga; corrige-se com um novo evento. Como na contabilidade, onde o lançamento errado permanece e um lançamento de estorno ou ajuste o corrige. O histórico mostra o erro e a correção, o que é um benefício de auditoria que um sistema de estado atual não oferece.

**Tipos de evento de correção.**

- *Reversão*: desfaz o efeito de um evento específico (`ReservaCancelada` reverte `AssentosReservados`). Fica simples quando o evento original é descrito por diferença.
- *Correção*: substitui um dado errado por um certo (`EnderecoCorrigido`), distinto de uma mudança real (`EnderecoAlterado`).
- *Ajuste*: registra a diferença que reconcilia o resultado.

**Quando o erro vem do código.** Se um defeito produziu eventos errados, corrigir o código não corrige o histórico. Opções: eventos compensatórios para cada fluxo afetado; um conversor na leitura que trata os eventos ruins; ou, quando só o estado derivado está errado e não houve efeito externo, corrigir o código e reprocessar (reidratar e reconstruir projeções). Efeitos externos já disparados pelo defeito exigem tratamento à parte: compensação no sistema externo.

**Encontrar o que corrigir.** Uma varredura dos eventos (ou uma projeção construída para isso) localiza os fluxos afetados. Registrar as correções com causa e referência ao evento original.

**Retroativos.** Eventos retroativos (inserir ou substituir eventos no passado) existem na literatura, mas dependem de event sourcing desde o início e são difíceis de acrescentar depois. Preferir correção prospectiva com data efetiva no evento.

**Regras que dependem de data.** Regras do negócio que mudam por data (nova tabela de preços a partir de um dia) pertencem ao modelo de domínio, selecionadas pela data do evento, não espalhadas em condicionais. Reprocessar eventos antigos com regras antigas e regras novas ao mesmo tempo é bitemporal e confuso; evite.

### Exclusão de dados pessoais em registro imutável

**Conflito.** Leis de proteção de dados exigem apagar ou anonimizar dados pessoais mediante pedido (direito ao esquecimento). O armazém é de somente anexação; apagar eventos quebra a integridade do fluxo e a reidratação. Deve-se projetar isso desde o início, não depois do primeiro pedido. A política (quando apagar, quais dados, prazos, retenção obrigatória que se sobrepõe) é do assunto [ciclo-de-vida-dos-dados](../../ciclo-de-vida-dos-dados/); aqui estão os mecanismos técnicos.

**Mecanismos, em ordem de preferência.**

1. *Não gravar dado pessoal no evento*: manter os dados pessoais em armazenamento mutável separado e gravar no evento apenas um identificador (ou URN) que o referencia. A exclusão acontece no armazenamento separado, sem tocar o fluxo. Riscos: corridas, cópias em cache nos leitores, perda de controle sobre cópias, e leitores que ficam sem o dado (devem tratar ausência como valor válido).
2. *Fragmentação criptográfica (crypto-shredding)*: quando não é possível separar, cifrar os campos pessoais com uma chave por titular; destruir **todas as cópias** da chave torna os dados irrecuperáveis, inclusive nos backups do armazém, e mantém a estrutura dos eventos. Condições: réplicas e backups do serviço de chaves expiram dentro do prazo de atendimento; restaurar esse serviço não ressuscita chave destruída (a lista de destruídas é reaplicada); o identificador do titular no evento é opaco, e o mapeamento dele para a pessoa é apagado junto, porque sem isso o que sobra ainda é dado ligado à pessoa. Confirme com o responsável por privacidade se o regime aplicável aceita a técnica como eliminação. Ver [gestão de chaves](../../seguranca-por-design/09-gestao-de-chaves-criptograficas.md) e [propagação da exclusão](../../ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva.md). Custos: cifra e decifra em toda escrita e leitura, gestão robusta de chaves (serviço de gestão de chaves, rotação), risco de longo prazo para algoritmos. Chave ausente na leitura: tratar como dado indisponível ou devolver valor anonimizado.
3. *Evento de remoção ou anonimização (marcador de lápide)*: registrar a remoção com identificador e data, ou um evento-resumo sem dados pessoais (ou com dados anonimizados) para manter as decisões do negócio.
4. *Fluxos curtos e arquivamento*: com fluxos de ciclo de vida limitado, dados sensíveis mudam de quente para frio e a exclusão por prazo acompanha o ciclo.
5. *Reescrita ou cópia do armazém sem os dados*: último recurso, e exige reescrever eventos; faça uma cópia nova e deixe o original intacto até confirmar, porque a recuperabilidade custa armazenamento e a janela de retenção do original precisa terminar.

**Onde mais o dado pessoal vive.** Projeções, snapshots, cópias em consumidores, backups, logs e metadados. A exclusão precisa alcançar todos. Nunca coloque dado pessoal em identificador de fluxo, nome de tópico ou chave: eles sobrevivem à exclusão do conteúdo.

**Separação por categoria.** Eventos com dados pessoais devem ficar segregados dos demais (por categoria, fluxo ou grupo), o que facilita aplicar regras de privacidade.

## Regras

1. **DEVE** tratar eventos gravados como imutáveis por padrão e escolher a menor mudança viável na ordem: compatível, tipo novo, conversão na leitura, cópia e transformação, e só por último reescrita no lugar. Porque: cada degrau abaixo custa mais e arrisca a auditoria.
2. **DEVE** tratar mudança de significado como tipo novo de evento e não como nova versão do mesmo. Porque: versões com semântica diferente tornam a leitura ambígua para todos os consumidores.
3. **DEVE** aplicar a mesma conversão de versões em todo ponto onde o evento antigo possa entrar (reidratação, projeções, outros contextos, durante atualização). Porque: um ponto sem conversão lê o formato errado.
4. **DEVE** declarar explicitamente o mapeamento entre nome gravado do tipo, versão e tipo em código, e testar leitura de amostras antigas. Porque: renomear uma classe não pode alterar o histórico.
5. **DEVE** incluir versão do esquema no envelope de cada evento. Porque: a conversão na leitura precisa saber qual cadeia de transformações aplicar.
6. **DEVE** invalidar e regerar snapshots e reconstruir projeções afetadas quando o formato do estado ou do evento muda. Porque: derivados do formato antigo geram resultados errados em silêncio.
7. **DEVE** corrigir erro de negócio com evento compensatório que referencia o original, preservando causa e autoria. Porque: a história do erro e da correção é parte do valor de auditoria.
8. **DEVE** projetar desde o início a exclusão de dados pessoais, com mecanismo escolhido e testado. Porque: um armazém com dado pessoal embutido sem separação ou chave por titular não tem como cumprir um pedido sem reescrever eventos.
9. **DEVE** manter dados pessoais fora de identificadores de fluxo, nomes de tópico e chaves de roteamento. Porque: esses identificadores permanecem após a exclusão do conteúdo.
10. **DEVE** garantir que a exclusão alcança projeções, snapshots, cópias de consumidores e backups, ou documentar a exceção. Porque: apagar só no armazém principal deixa o dado vivo nos derivados.
11. **DEVERIA** preferir mudanças compatíveis (campo opcional, padrão para obrigatório novo) e implantar em duas fases (ler os dois formatos; depois remover o antigo). Porque: evita migração do armazém.
12. **DEVERIA** antes de versionar perguntar se a mudança revela um problema de modelagem ou de comunicação com o negócio e corrigi-lo na origem. Porque: versionar cura o sintoma e preserva o erro de modelo.
13. **DEVERIA** manter cadeias de conversão curtas, usando fluxos curtos e migração periódica para formatos atuais. Porque: cadeias longas lentificam a carga e dificultam a análise.
14. **DEVERIA** separar dado pessoal em armazenamento mutável com referência por identificador sempre que o domínio permitir, e usar fragmentação criptográfica apenas para o que não puder sair do evento. Porque: a separação não adiciona custo criptográfico a toda leitura.
15. **EVITAR** reescrever eventos no lugar. Porque: destrói a imutabilidade e a auditoria, pode perder dado e obriga reconstruir tudo; use só quando auditoria e imutabilidade não são requisitos.
16. **EVITAR** alterar o histórico para "consertar" um bug que já produziu efeitos. Porque: o histórico precisa refletir o que aconteceu e os efeitos externos já ocorreram.
17. **EVITAR** eventos retroativos e regras bitemporais, salvo exigência explícita. Porque: são difíceis de operar e quase impossíveis de acrescentar depois.
18. **EVITAR** colocar o dado pessoal nos eventos "por conveniência" de projeção. Porque: vira exclusão difícil e risco constante.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Campo novo opcional ou com padrão | Mudança compatível, sem transformação | Conversão na leitura, se o novo campo derivar de outro |
| Campo renomeado ou estrutura aninhada | Conversão na leitura (ou mapeamento do nome gravado) | Cópia e transformação, se as cadeias ficarem longas |
| Significado do evento mudou | Novo tipo de evento; antigo fica | Se os dois significam o mesmo para o negócio, é versão do mesmo evento |
| Vários eventos antigos viram um novo (N para M) | Cópia e transformação com correlação | Conversão na leitura só se o agrupamento for confiável ali |
| Fronteira de fluxo errada | Cópia e transformação para novos fluxos, com sistema vivo planejado | Manter e corrigir nos próximos ciclos de vida |
| Cadeia de conversores longa ou lenta | Migrar o armazém para o formato atual (cópia e transformação) | Mover obsoletos a armazenamento frio |
| Erro de negócio em evento | Evento compensatório com referência ao original | Reidratar e reconstruir derivados, se o erro for só no derivado |
| Defeito de código gerou eventos errados | Corrigir código, compensar os fluxos afetados e tratar efeitos externos | Conversor na leitura, se a interpretação certa for inferível |
| Dado pessoal pode ficar fora do evento | Armazenamento separado, evento com identificador | Fragmentação criptográfica por titular |
| Dado pessoal precisa ficar no evento | Fragmentação criptográfica por titular, chave em serviço de gestão de chaves | Evento de anonimização e cópia reescrita (último recurso) |
| Reter por obrigação legal | Reter o necessário; aplicar a política de [ciclo-de-vida-dos-dados](../../ciclo-de-vida-dos-dados/) | Excluir apenas o que a política permite |

> Nota (posição minoritária): parte da literatura aceita a reescrita no lugar quando a auditoria não é requisito do domínio (e a pesquisa com engenheiros relata sistemas que anonimizam ou removem dados reescrevendo eventos). A posição dominante, adotada aqui, a trata como último recurso. A estratégia de cópia e transformação tem defensores como "falência do versionamento": quando o acúmulo de versões ficou impraticável, gera-se um armazém limpo e descarta-se o histórico de formatos.

## Checklist

**Ao planejar**

- [ ] Cada evento tem versão do esquema e tipo registrado por nome explícito.
- [ ] Estratégia de evolução escolhida (compatível, upcasting, cópia e transformação) e documentada.
- [ ] Teste que lê amostras de eventos de cada versão antiga em CI.
- [ ] Política de correção: tipos de evento compensatório definidos e quem pode emiti-los.
- [ ] Mapeamento de onde há dado pessoal (eventos, projeções, snapshots, backups, logs, consumidores).
- [ ] Mecanismo de exclusão escolhido (separação, chave por titular ou anonimização) antes de gravar o primeiro evento com dado pessoal.
- [ ] Gestão de chaves definida: onde ficam, rotação, quem apaga, comportamento com chave ausente.
- [ ] Restaurar backup do serviço de chaves não traz de volta chave destruída; retenção desses backups menor que o prazo de atendimento.
- [ ] Identificador do titular nos eventos é opaco, com mapeamento apagável.

**Ao revisar**

- [ ] Nenhum evento gravado foi alterado no lugar sem decisão explícita registrada.
- [ ] Toda mudança semântica criou tipo novo.
- [ ] A conversão é aplicada em todos os caminhos de leitura.
- [ ] Snapshots e projeções afetados foram invalidados e reconstruídos.
- [ ] Nenhum identificador de fluxo ou tópico contém dado pessoal.
- [ ] Teste de exclusão: após apagar a chave ou a referência, nenhum derivado devolve o dado e nenhum leitor falha.
- [ ] Efeitos externos de um defeito foram compensados, não só corrigidos no armazém.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Migração que reescreve todos os eventos no lugar a cada mudança | Conversão na leitura ou cópia e transformação; reescrita só como último recurso |
| Evento com mesmo tipo mas significado diferente entre versões | Criar tipo novo; deixar o antigo como histórico |
| Renomear a classe quebra a leitura do histórico | Registro explícito de nomes gravados e teste de leitura de amostras |
| Cadeia de 8 conversores deixando a carga lenta | Migrar o armazém para o formato atual; fluxos curtos |
| Defeito "corrigido" só no código, histórico continua errado | Compensar os fluxos afetados e tratar efeitos externos |
| E-mail e CPF de cliente gravados em claro em todo evento | Separar dados pessoais ou cifrar por titular |
| Identificador de fluxo é o e-mail do usuário | Usar identificador opaco; mapear em armazenamento mutável |
| Exclusão atende o armazém e ignora projeções e backups | Inventário de derivados e plano de exclusão para cada um |
| Chave única de cifra para todos os titulares | Chave por titular, para permitir apagar um sem afetar os demais |
| Leitor falha por campo pessoal ausente | Tratar ausência e anonimização como valores válidos |

## Exemplo agnóstico

```
// Evolução: PedidoCriado v1 {cliente_id, total}  ->  v2 {cliente_id, itens[], moeda, total}
// Mudança estrutural: v1 não tem itens nem moeda; conversão na leitura.

registro_de_tipos:
  "PedidoCriado" versao 1 -> conversor_v1_para_v2
  "PedidoCriado" versao 2 -> tipo atual

conversor_v1_para_v2(evento_v1, metadados):
  devolver PedidoCriado_v2{
    cliente_id: evento_v1.cliente_id,
    itens: [],                                 // desconhecido no passado; ausência é válida
    moeda: metadados.moeda_padrao_da_epoca,    // regra explícita, versionada
    total: evento_v1.total
  }

ler_fluxo(fluxo_id):
  para cada bruto em armazem.ler(fluxo_id):
    evento = desserializar(bruto)
    enquanto existe conversor(evento.tipo, evento.versao): evento = converter(evento)
    emitir evento                               // o domínio só conhece a versão atual

// Correção por compensação (o erro permanece visível)
decide(CorrigirEndereco{pedido_id, endereco_correto, motivo: "erro de digitação"}, estado):
  devolver [EnderecoCorrigido{pedido_id, de = estado.endereco, para = endereco_correto, motivo}]

// Dado pessoal: chave por titular
gravar_evento(evento com campo pessoal):
  // titular_id é opaco; o vínculo com a pessoa fica em armazenamento mutável
  chave = servico_de_chaves.obter_ou_criar(evento.titular_id)
  se chave está DESTRUIDA: recusar                          // não recria chave de titular excluído
  evento.campo_pessoal = cifrar(evento.campo_pessoal, chave)

ler_evento(bruto):
  chave = servico_de_chaves.obter(bruto.titular_id)
  se chave ausente ou DESTRUIDA: bruto.campo_pessoal = INDISPONIVEL      // anonimizado; o evento continua legível
  senão: bruto.campo_pessoal = decifrar(bruto.campo_pessoal, chave)

atender_exclusao(titular_id):
  // cada passo é repetível; o pedido só é encerrado quando todos confirmarem
  servico_de_chaves.destruir(titular_id)                     // deixa a marca DESTRUIDA, reaplicada após restauração
  invalidar_caches_de_chave(titular_id)
  apagar(mapeamento titular_id -> pessoa)
  invalidar(projecoes_e_snapshots_com_dado_do_titular)
  reconstruir_derivados_afetados()
  aguardar_expiracao(backups do serviço de chaves e do mapeamento)
```

## Referências

**Livros**

- Betts et al. (Microsoft patterns & practices), *Exploring CQRS and Event Sourcing*, Reference 4 "A CQRS and ES Deep Dive", seção sobre mudanças e versionamento de eventos — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591577(v=pandp.10) — embasa: eventos redundantes continuam tratáveis, novo tipo sem impacto, mudança de definição, mudança semântica vira novo tipo, converter versões na leitura versus suportar várias versões no domínio, mesma tradução em todo ponto de entrada.
- Betts et al., *Exploring CQRS and Event Sourcing*, Reference 3 "Introducing Event Sourcing" — https://learn.microsoft.com/en-us/previous-versions/msp-n-p/jj591559(v=pandp.10) — embasa: lançamentos corretivos ou de reversão em vez de alteração (contabilidade), versionamento como preocupação, correção de defeito por reprocessamento do histórico.
- Greg Young, *Versioning in an Event Sourced System*, Leanpub — https://leanpub.com/esversioning/read — embasa: apenas a estrutura de capítulos (por que versionar, por que não atualizar um evento, esquema fraco, correção por ações compensatórias, cópia e substituição, modelos internos versus externos). (não aberto: apenas o sumário carregou; citado por conhecimento consolidado, capítulos "Why can't I update an event?", "Copy and Replace", "Internal vs External Models"; as regras acima estão confirmadas pelas demais fontes abertas.)

**Artigos/papers**

- Michiel Overeem, Marten Spoor, Slinger Jansen, Sjaak Brinkkemper, *An Empirical Characterization of Event Sourced Systems and Their Schema Evolution — Lessons from Industry* — https://ar5iv.labs.arxiv.org/html/2104.01146 — embasa: eventos versionados, esquema fraco, upcasting, transformação no lugar, cópia e transformação e seus custos; ordem prática (versionados e esquema fraco, depois upcasting, depois cópia, no lugar só sem auditoria); privacidade de dados com separação, anonimização e reescrita; mover eventos obsoletos a armazenamento frio. (O artigo de 2017 do mesmo grupo, "The Dark Side of Event Sourcing: Managing Data Conversion", não foi aberto.)

**Blogs**

- Oskar Dudycz, *Simple patterns for events schema versioning* — https://event-driven.io/en/simple_events_versioning_patterns/ — embasa: campo opcional e obrigatório com padrão, renomeação por mapeamento do nome gravado, upcasting, downcasting, registro de transformações, transformação de fluxo N para M com correlação, migração por cópia, preferir mudança não quebrante e implantação em duas fases.
- Oskar Dudycz, *GDPR in event-driven architecture* — https://event-driven.io/en/gdpr_in_event_driven_architecture/ — embasa: fragmentação criptográfica com chave por titular, separação de dados pessoais, dado pessoal fora de identificadores de fluxo, eventos de anonimização, fluxos curtos e arquivamento, retenção obrigatória que se sobrepõe, custo da cifra.
- Martin Fowler, *Event Sourcing* — https://martinfowler.com/eaaDev/EventSourcing.html — embasa: eventos de reversão e de diferença, correção de defeito por reprocessamento, regras por data no modelo de domínio, bitemporal como complicação, eventos retroativos.

**Sites/guias de referência**

- Microsoft Azure Architecture Center, *Event Sourcing pattern* — https://learn.microsoft.com/en-us/azure/architecture/patterns/event-sourcing — embasa: evento compensatório, desserialização tolerante, versão no envelope, upcasting encadeável, migração no lugar como último recurso, dados pessoais fora do armazém ou com chave por titular.
