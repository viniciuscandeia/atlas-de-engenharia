---
assunto: componentes-comuns-de-produto
topico: eventos-de-analytics-de-produto
resumo: "Como instrumentar o uso do produto: plano de rastreamento, taxonomia, identidade anônima e identificada, coleta no cliente e no servidor, deduplicação, tempo, validação, consentimento e filtragem de tráfego não humano."
quando_ler: "ao projetar a instrumentação de um produto, definir nomes de eventos, unir visitante anônimo a usuário logado, decidir o que rastrear no servidor ou investigar números de analytics que não fecham"
relacionados: [componentes-comuns-de-produto/01-fundamentos-de-componentes-de-produto, componentes-comuns-de-produto/11-preferencias-e-consentimento-de-notificacoes, componentes-comuns-de-produto/16-relatorios]
---
# Eventos de analytics de produto

## Conceitos

**Evento de analytics de produto** é um registro imutável e datado de que algo aconteceu no uso do produto: um ator, uma ação, um objeto e um contexto. Serve para responder perguntas sobre comportamento (funil, retenção, adoção de recurso). Não é log de depuração nem fonte de verdade do negócio: a verdade do negócio vive no banco transacional; o evento é uma observação dela.

**Modelo mental: log imutável e visões derivadas.** O evento bruto é apendado e nunca editado. Tabelas, funis e métricas são visões derivadas, reconstruíveis a partir do histórico. Consequência: o que se perde na coleta não se recupera depois, e o que se coleta mal só se corrige com reprocessamento, não com UPDATE.

**Peças do componente**

| Peça | Função |
|---|---|
| Plano de rastreamento | Documento versionado e verificável por máquina: lista de eventos, propriedades, tipos, quando disparam, quem é dono |
| Taxonomia e convenção de nomes | Regras que tornam nomes previsíveis e evitam duplicatas semânticas |
| Modelo de identidade | Como o ator é identificado: id anônimo de dispositivo, id de usuário, id de grupo/conta, e a regra de fusão |
| Coletores | SDK no cliente, emissor no servidor, fontes externas (webhooks) |
| Envelope do evento | Campos comuns: id do evento, nome, propriedades, ids de identidade, tempos, contexto |
| Validação | Conferência do evento contra o plano antes de aceitá-lo no destino |
| Destino | Armazenamento bruto imutável, mais cargas para ferramentas de análise (fora do escopo: ver ligações abaixo) |

**Contrato do evento vs. plano de rastreamento.** O schema do evento como contrato versionado é assunto de [apis-e-contratos](../apis-e-contratos/). Aqui o plano é a camada de produto sobre ele: *qual* evento existe, *quando* dispara, *por que* existe e *quem* responde por ele.

**Evento de produto vs. telemetria operacional.** Evento de produto descreve intenção e comportamento de pessoa; telemetria descreve saúde do sistema (ver [observabilidade-e-operacao](../observabilidade-e-operacao/)). Os dois têm ciclos de vida, retenção e riscos de privacidade diferentes. Não misture os pipelines.

**Identidades**

- *Id anônimo*: gerado no primeiro contato, guardado no dispositivo/navegador. Identifica um dispositivo, não uma pessoa.
- *Id de usuário*: estável, opaco, vindo do sistema de cadastro. Identifica uma pessoa.
- *Id de grupo*: conta, organização ou workspace a que o usuário pertence (relação N:N no tempo).
- *Fusão (resolução de identidade)*: ligar ids anônimos ao id de usuário para atribuir a atividade pré-login à pessoa.

**Tempos de um evento.** Quatro instantes diferentes: (1) *ocorrência* no cliente, (2) *envio* pelo cliente, (3) *recebimento* no coletor, (4) *tempo derivado*, estimativa corrigida do relógio do dispositivo. O relógio do cliente é pouco confiável (fuso, ajuste manual, aparelho offline por horas).

## Regras

### Plano de rastreamento e governança

1. **DEVE** manter um plano de rastreamento versionado, legível por máquina, como fonte única da lista de eventos e propriedades. Porque: planilhas e wikis divergem do código em semanas e o plano deixa de ser verdade.
2. **DEVE** derivar as perguntas de negócio antes dos eventos: objetivo, métrica-chave, caminho crítico do usuário, só então os eventos que alimentam a métrica. Porque: instrumentar "tudo" gera ruído caro e não responde pergunta alguma.
3. **DEVE** atribuir dono (pessoa ou time de produto) a cada evento, com motivo de existir e métrica que ele alimenta. Porque: evento sem dono não é mantido nem aposentado.
4. **DEVE** tratar mudança no plano como mudança de contrato: proposta com caso de uso, revisão de nomenclatura e de duplicidade, versão nova, registro de depreciação. Porque: renomear ou mudar o significado de um evento quebra séries históricas silenciosamente.
5. **DEVE** separar ambientes (desenvolvimento, homologação, produção) com destinos distintos. Porque: eventos de teste contaminam métricas de produção.
6. **DEVERIA** gerar o código de rastreamento (funções tipadas) a partir do plano. Porque: elimina erro de digitação de nome e propriedade e força o código a seguir o plano.
7. **DEVERIA** aposentar eventos: marcar depreciado, parar de emitir, manter o registro. Porque: planos só crescem e acabam ilegíveis sem poda.
8. **EVITAR** instrumentação automática irrestrita (captura de todo clique) como estratégia única. Porque: gera volume sem semântica; serve para exploração, não para métrica de negócio.

### Taxonomia e nomes

9. **DEVE** adotar uma única convenção de nome de evento e aplicá-la em todo o plano, por exemplo `objeto + ação no passado` ("pedido_concluido"). Porque: variações de caixa ou ordem criam eventos distintos para a mesma ação.
10. **DEVE** escrever o nome do evento da perspectiva do ator e no passado (fato consumado). Porque: ambiguidade de ator e de tempo verbal torna o evento ininterpretável.
11. **DEVE** fixar convenção de caixa e separadores para nomes de evento e de propriedade e proibir espaços e caracteres variáveis. Porque: "Song Played" e "song played" são, para o destino, eventos diferentes.
12. **DEVE** usar uma propriedade para variação da mesma ação (método de pagamento como propriedade de "pedido_concluido"), nunca um evento por variante. Porque: multiplicar eventos quebra funis e obriga a atualizar cada gráfico a cada opção nova.
13. **DEVE** dar nomes específicos às propriedades ("tipo_item", "tipo_pagamento"), não um "tipo" genérico reutilizado. Porque: a mesma chave com significados diferentes é ambígua.
14. **DEVE** incluir em todos os eventos de um funil as propriedades que devem permanecer constantes (id do produto, id do pedido). Porque: sem elas o funil mede "qualquer item", não o mesmo item.
15. **DEVE** distinguir propriedade de evento (descreve aquela ocorrência) de propriedade de usuário/conta (persiste até mudar). Porque: misturar faz o atributo ser lido no valor errado no tempo.
16. **DEVE** tipar e restringir propriedades (tipo, enumeração fechada, unidade, moeda, formato de data). Porque: valores livres geram categorias duplicadas e números sem unidade.
17. **EVITAR** eventos genéricos ("clique_em_botão") sem objeto de negócio. Porque: não sustentam análise de jornada.
18. **EVITAR** colocar valores variáveis no nome do evento (ids, nomes de tela dinâmicos). Porque: explode a cardinalidade de nomes.

### Identidade

19. **DEVE** gerar o id anônimo no primeiro contato, persistir no dispositivo e enviá-lo em todo evento até a identificação. Porque: é a única âncora para a atividade pré-login.
20. **DEVE** usar como id de usuário um identificador opaco, único e imutável do cadastro, nunca e-mail, telefone ou nome. Porque: atributos mudam e geram usuário duplicado; além disso são dados pessoais diretos.
21. **DEVE** disparar a identificação no cadastro, no login e na reabertura do aplicativo já logado, e enviar ao menos um evento depois dela com os dois ids. Porque: a fusão só se materializa quando os dois ids aparecem juntos.
22. **DEVE** zerar a identidade local (novo id anônimo, limpar estado) no logout e no fim de sessão. Porque: em dispositivo compartilhado, sem o reset duas pessoas são fundidas como uma.
23. **DEVE** definir a política de conflito antes de ir ao ar: um dispositivo pertence a um usuário? dois usuários podem ser fundidos? o id de usuário pode mudar? Porque: sistemas diferem e a fusão errada é difícil de desfazer.
24. **DEVE** registrar o evento bruto com ambos os ids no momento em que a ligação ocorre, e resolver a fusão em leitura ou em reprocessamento, não sobrescrevendo o evento. Porque: preserva o histórico e permite corrigir a regra de fusão.
25. **DEVE** modelar grupo/conta como relação entre usuário e grupo com vigência, e propagar o id do grupo no envelope. Porque: análises por conta (B2B) exigem saber a qual conta o usuário pertencia *naquele momento*.
26. **DEVERIA** guardar o id de usuário também como propriedade explícita nos eventos pós-login. Porque: permite depurar falhas de fusão.
27. **EVITAR** criar perfil ou propriedade persistente para visitante anônimo; guardar em cache local até a identificação. Porque: propriedades definidas antes da ligação podem não ser preservadas na fusão.

### Cliente versus servidor

28. **DEVE** coletar no servidor os eventos que decidem receita ou disparam efeitos de negócio (compra, assinatura, cancelamento, reembolso). Porque: o servidor é a fonte da verdade e escapa de bloqueadores e de falhas de rede do cliente.
29. **DEVE** coletar no cliente os eventos de interface e de contexto de navegador (clique, visualização de tela, origem de campanha, referenciador, agente de usuário). Porque: o servidor só enxerga a requisição.
30. **DEVE** capturar contexto de navegador no cliente e transmiti-lo ao servidor (por exemplo, junto da requisição) quando o evento de servidor precisar dele. Porque: o servidor não infere parâmetros de campanha.
31. **DEVE** propagar o id anônimo do cliente ao servidor para que eventos dos dois lados caiam na mesma identidade. Porque: sem ele o mesmo usuário aparece como duas pessoas.
32. **DEVERIA** começar pelos 5 a 10 eventos de maior impacto em receita ou métrica-chave no servidor, com reforço no cliente quando possível. Porque: concentra esforço onde o erro custa mais.
33. **DEVERIA** coletar por um domínio próprio (primeira parte). Porque: reduz perdas por bloqueio, mas não elimina; não prometa captura de 100%.
34. **EVITAR** emitir o mesmo evento de negócio dos dois lados sem regra de dedup e de prioridade. Porque: contagem dobrada.
35. **EVITAR** assumir que o servidor é isento de consentimento. Porque: o consentimento vale para o processamento, não para o lugar onde o código roda.

### Envio, retentativa, deduplicação e tempo

36. **DEVE** gerar o id do evento no ponto de origem (UUID ou equivalente) antes do primeiro envio e mantê-lo em todas as retentativas. Porque: é a chave de deduplicação.
37. **DEVE** enviar em lote com retentativa e recuo exponencial no cliente, persistindo a fila localmente (aplicativos móveis, offline) com limite de tamanho e de idade. Porque: rede móvel falha e descarregar a página interrompe requisições.
38. **DEVE** assumir entrega ao-menos-uma-vez e deduplicar no destino por id do evento. Porque: reenvio sem confirmação gera duplicata legítima; o transporte em si é assunto de [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/).
39. **DEVERIA** deduplicar também por impressão digital do conteúdo, excluindo do cálculo o instante de envio e o id do evento. Porque: reenvios têm instantes de envio diferentes mas são o mesmo evento; duplicatas geradas por bug de código chegam com ids diferentes.
40. **DEVE** registrar no envelope: instante de ocorrência no cliente, instante de envio pelo cliente e instante de recebimento no servidor (definido só pelo servidor). Porque: permite estimar e corrigir o desvio do relógio do cliente.
41. **DEVE** derivar o instante canônico pela correção: `recebimento − (envio − ocorrência)`, e usar esse valor para análise temporal. Porque: preserva a ordem e a distância entre eventos sem confiar no relógio absoluto do cliente.
42. **DEVE** rejeitar ou sinalizar eventos com instantes fora de janela plausível (futuro, muito antigo). Porque: relógios quebrados poluem séries.
43. **DEVE** definir sessão por regra explícita e documentada (inatividade de N minutos, mudança de origem de campanha, reinício do app) e emitir o id de sessão no cliente, ou derivá-lo em modelagem, não nos dois. Porque: duas definições de sessão produzem duas verdades.
44. **EVITAR** ordenar eventos pelo instante de recebimento para análise de comportamento. Porque: lotes e retentativas reordenam.

### Validação, qualidade e detecção de falhas

45. **DEVE** validar cada evento contra o plano antes de aceitá-lo no destino analítico: nome conhecido, propriedades obrigatórias presentes, tipos e enumerações válidos. Porque: evento inválido silencioso corrompe métricas sem alarme.
46. **DEVE** desviar o evento inválido para um fluxo separado de rejeitados, preservado e reprocessável, em vez de descartá-lo. Porque: o erro de instrumentação é corrigível e os dados não se perdem.
47. **DEVE** armazenar o evento bruto imutável antes de qualquer transformação. Porque: permite reprocessar quando o plano, a validação ou a regra de fusão mudarem.
48. **DEVE** monitorar: volume por evento ao longo do tempo, taxa de rejeição por motivo, taxa de duplicatas, atraso entre ocorrência e recebimento, proporção de eventos sem id de usuário, e eventos esperados que pararam de chegar. Porque: ausência de evento é a falha mais difícil de perceber.
49. **DEVE** testar a instrumentação em integração contínua (o plano gera casos que conferem nome e propriedades disparados por fluxos-chave) e em homologação antes de cada release. Porque: refatoração de interface quebra eventos sem erro visível.
50. **DEVERIA** reconciliar periodicamente o evento com a fonte transacional (pedidos no evento versus pedidos no banco) e aceitar divergência pequena e conhecida. Porque: detecta perda e dobra de eventos de negócio.
51. **DEVERIA** versionar a regra de enriquecimento e registrar a versão do plano e do SDK no envelope. Porque: facilita diagnosticar quando um padrão de erro começou.

### Consentimento e minimização

52. **DEVE** decidir, antes de coletar, qual é o comportamento sem consentimento: nada coletado, ou medição mínima anônima. Porque: define a arquitetura de coleta e o que é legalmente aceitável na jurisdição.
53. **DEVE** só iniciar o coletor de rastreamento após a decisão de consentimento quando a política exigir consentimento prévio, e guardar o estado de consentimento no envelope. Porque: coleta antes do aceite é coleta sem base legal.
54. **DEVE** tratar identificadores pseudonimizados (id anônimo, id de usuário opaco) como dados pessoais. Porque: são ligáveis a pessoa; "sem cookie" não equivale a "sem dado pessoal".
55. **DEVE** coletar o mínimo: lista de propriedades permitidas no plano, nenhum dado pessoal direto (nome, e-mail, documento) em propriedades de evento, sanitização de URL (remover query com dados pessoais) e truncamento ou descarte de IP. Porque: o que não é coletado não vaza nem precisa ser apagado.
56. **DEVE** não reutilizar identificadores entre estados de consentimento (consentido versus não consentido) e usar identificadores efêmeros ou rotativos no modo sem consentimento. Porque: reutilizar liga retroativamente o que não deveria ser ligado.
57. **DEVE** suportar retirada de consentimento e exclusão: parar a coleta, limpar o estado local e conseguir localizar e apagar eventos por id de usuário no armazenamento bruto e nos destinos. Porque: o direito de exclusão alcança todas as cópias; o desenho de privacidade em si está em [seguranca-por-design](../seguranca-por-design/).
58. **DEVERIA** definir retenção por classe de dado (bruto, agregado) e controle de acesso. Porque: retenção ilimitada acumula risco.

### Tráfego não humano e interno

59. **DEVE** marcar (e não apenas apagar) tráfego de robôs, rastreadores e checagens de saúde com a razão da classificação, e filtrar na leitura. Porque: classificação por lista é imperfeita e precisa de revisão; apagar impede corrigir.
60. **DEVE** identificar tráfego interno (equipe, QA, testes automatizados) por regra explícita (faixa de rede, id de usuário, cabeçalho de teste) e marcá-lo. Porque: contamina contagem em produtos pequenos de modo relevante.
61. **EVITAR** confiar em uma só lista de agentes de usuário. Porque: listas ficam defasadas e casam por substring; bibliotecas cliente compartilhadas por robôs e apps legítimos geram falsos positivos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O evento decide receita ou aciona efeito de negócio | Emita no servidor, a partir da transação confirmada | Emita no cliente |
| O evento descreve interação de interface ou depende de contexto de navegador | Emita no cliente e propague contexto ao servidor se necessário | Emita no servidor |
| O evento é crítico e também tem versão no cliente | Servidor como fonte; dedup por id do evento; cliente só como reforço | Escolha um lado só |
| A mesma ação tem variantes (método, canal, plano) | Um evento, propriedade para a variante | Eventos separados só se o significado de negócio for diferente |
| Há login no produto | Identificar no login e no cadastro, reset no logout | Usar só id anônimo e documentar que métricas são por dispositivo |
| Produto B2B com contas | Evento por usuário com id de grupo no envelope, relação com vigência | Só id de usuário |
| Um dispositivo pode ter vários usuários | Reset obrigatório no logout, política "um dispositivo, um usuário" na fusão | Tolerar fusão por cluster e aceitar contaminação |
| O id de usuário pode ser alterado no cadastro | Usar chave interna imutável | Nunca use atributo mutável como id |
| Cliente fica offline (aplicativo móvel) | Fila persistente local + id de evento na origem + instantes de ocorrência e envio | Envio direto com retentativa curta |
| Política exige consentimento prévio | Iniciar coletor só após aceite | Medição mínima anônima, se a política permitir |
| Evento falha na validação | Fluxo de rejeitados, alerta, reprocessamento | Nunca aceitar silenciosamente no destino |
| Mudança de significado de um evento | Novo evento ou nova versão, depreciar o antigo | Nunca reaproveitar o nome |
| Equipe pequena, sem ferramenta dedicada | Plano em arquivo versionado no repositório, validado em CI | Planilha só como fase transitória |

> Nota (posição minoritária): parte dos fornecedores defende captura automática de todas as interações e definição posterior de eventos ("retroativa"). A posição dominante em engenharia de dados é plano explícito e validado; a captura automática é aceitável para descoberta, não como base de métricas de negócio.

> Nota (posição minoritária): modelos de identidade variam. Alguns sistemas fundem em cluster qualquer quantidade de ids anônimos a um usuário, mas proíbem fundir dois usuários e proíbem trocar o id de usuário; outros aceitam um comando explícito de "apelido" (alias) não retroativo. O texto adota a regra mais restritiva (um usuário, vários dispositivos, sem fusão de usuários) por ser a mais previsível.

> Nota (convenção de nomes): há duas convenções dominantes ("Objeto Ação" em Title Case e `objeto_acao` em minúsculas com sublinhado). Escolha uma; o que importa é a consistência, não qual.

## Checklist

**Ao planejar**

- [ ] Objetivos de negócio e métricas-chave escritos antes da lista de eventos.
- [ ] Plano de rastreamento em formato versionado e legível por máquina, com dono por evento.
- [ ] Convenção de nomes (caixa, ordem objeto-ação, tempo verbal, separador) definida e com exemplos.
- [ ] Modelo de identidade decidido: ids, momento da identificação, reset, política de conflito, grupos.
- [ ] Lista de eventos do servidor (receita, efeitos de negócio) e do cliente (interface, contexto).
- [ ] Envelope definido: id do evento, nome, propriedades, id anônimo, id de usuário, id de grupo, instantes de ocorrência/envio/recebimento, versão do plano, estado de consentimento.
- [ ] Regra de sessão documentada.
- [ ] Política de consentimento e de minimização por jurisdição; lista de propriedades proibidas.
- [ ] Ambientes separados e destino bruto imutável.
- [ ] Plano de retenção, exclusão por usuário e acesso.
- [ ] Regra de filtragem de robôs e de tráfego interno.

**Ao revisar**

- [ ] Todo evento no código existe no plano e vice-versa.
- [ ] Nomes seguem a convenção; nenhuma propriedade genérica reaproveitada com sentidos diferentes.
- [ ] Nenhum e-mail, documento ou nome em propriedades; URLs sanitizadas.
- [ ] Id de evento gerado na origem e preservado em retentativas.
- [ ] Fila local com limite e política de descarte.
- [ ] Identify no login/cadastro/reabertura; reset no logout; evento posterior à identificação.
- [ ] Eventos de receita saem do servidor após a transação confirmada.
- [ ] Validação ativa com fluxo de rejeitados e alertas de volume, rejeição e ausência.
- [ ] Teste automatizado de fluxos-chave confere disparo de eventos.
- [ ] Reconciliação periódica com a fonte transacional.
- [ ] Coletor só inicia após consentimento quando exigido; retirada de consentimento testada.
- [ ] Robôs e tráfego interno marcados, não apagados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Dois eventos para a mesma ação com caixa diferente | Convenção única, validação que rejeita nomes fora do plano |
| Um evento por variante ("pedido_pago_cartao", "pedido_pago_pix") | Um evento com propriedade de método |
| Eventos "genéricos" cujo nome não diz o objeto | Reescrever com objeto de negócio |
| Plano em planilha desatualizada | Plano versionado, gerado em código, validado em CI |
| Contagem de compras no analytics difere do banco | Mover evento de compra para o servidor, deduplicar, reconciliar |
| Pico de usuários "novos" após lançamento da versão do app | Verificar se o id anônimo é regenerado a cada abertura; persistir |
| Usuários anônimos nunca ligam aos logados | Garantir identify seguido de ao menos um evento com os dois ids |
| Duas pessoas viram uma só | Reset no logout; política de dispositivo compartilhado |
| E-mail usado como id de usuário | Trocar por chave interna opaca imutável |
| Eventos no futuro ou com data de 1970 | Relógio do cliente: derivar tempo pelo recebimento e deslocamento, rejeitar fora de janela |
| Contagem dobrada de um evento | Id gerado na origem + dedup; remover emissão duplicada cliente/servidor |
| Sessões diferentes em dois relatórios | Uma só definição de sessão documentada |
| Evento chegou, mas valores nulos ou tipo errado | Validação com rejeição e alerta; corrigir o emissor |
| Queda súbita de um evento sem alerta | Monitor de ausência e de volume por evento |
| Dados de teste misturados à produção | Destinos e chaves separados por ambiente |
| Coleta ativa antes do aceite do banner | Iniciar coletor após consentimento |
| Picos de tráfego com agente de usuário desconhecido | Marcar como robô com razão, revisar a lista |
| Propriedade "tipo" com cinco significados | Nomes específicos por propriedade |
| Evento renomeado reaproveita o nome antigo com outro sentido | Novo evento; depreciar o antigo |

## Exemplo agnóstico

Envelope comum (pseudocódigo neutro):

```
evento {
  id_evento:        UUID gerado na origem          // chave de dedup
  nome:             "pedido_concluido"             // objeto + passado, minúsculas
  propriedades:     { id_pedido, valor, moeda, metodo_pagamento }
  id_anonimo:       "a-91f..."                     // dispositivo
  id_usuario:       "u-4410"                       // chave interna opaca, null antes do login
  id_grupo:         "g-77"                         // conta atual
  t_ocorrencia:     ts do relógio do cliente
  t_envio:          ts do relógio do cliente ao enviar
  t_recebimento:    ts do servidor (preenchido no coletor)
  consentimento:    { analitico: true, versao_politica: "2026-03" }
  contexto:         { app_versao, plano_versao, plataforma, ip_truncado }
}
```

Instante canônico e dedup no coletor:

```
t_canonico = t_recebimento - (t_envio - t_ocorrencia)
se t_envio < t_ocorrencia: marcar "relogio_suspeito"            // daria instante no futuro
se t_recebimento - t_canonico > IDADE_MAX: marcar "muito_antigo"   // IDADE_MAX = idade máxima da fila local
// intervalo grande dentro de IDADE_MAX é uso offline normal

se existe(evento com mesmo id_evento): descartar como duplicata
senao:
    erros = validar(evento, plano[nome][versao])
    se erros: gravar em rejeitados(evento, erros); alertar se taxa > limite
    senao: gravar em bruto(evento); encaminhar ao destino
```

Identidade (cliente):

```
ao abrir:        id_anonimo = ler_ou_criar_id_local()
ao entrar/cadastrar:
                 definir id_usuario = chave_interna
                 emitir evento "login_concluido"      // leva id_anonimo + id_usuario: gera a ligação
ao sair:         limpar id_usuario; id_anonimo = novo_id(); limpar estado de identidade
                 // a fila fica: cada evento já leva os ids de quando ocorreu
```

Fusão em leitura (SQL padrão, esquema neutro):

```sql
-- ligacoes(id_anonimo UNIQUE, id_usuario, primeiro_visto): uma linha por id_anonimo, senão o JOIN duplica eventos
-- o id do próprio evento vence: evento de servidor pode não ter id_anonimo
SELECT COALESCE(e.id_usuario, l.id_usuario, e.id_anonimo) AS pessoa,
       e.nome, e.t_canonico
FROM eventos e
LEFT JOIN ligacoes l ON l.id_anonimo = e.id_anonimo;
```

Plano de rastreamento (fragmento):

```
evento: pedido_concluido
  versao: 2
  dono: time-checkout
  origem: servidor
  dispara_quando: transação de pagamento confirmada
  propriedades:
    id_pedido:        texto, obrigatória
    valor:            decimal, obrigatória, unidade = moeda
    moeda:            enum [BRL, USD, EUR], obrigatória
    metodo_pagamento: enum [cartao, pix, boleto], obrigatória
  alimenta_metrica: taxa_de_conversao_de_checkout
  status: ativo
```

## Referências

**Livros**

- Ron Kohavi, Diane Tang, Ya Xu, *Trustworthy Online Controlled Experiments*, capítulo de instrumentação — https://experimentguide.com/ — embasa: instrumentação confiável (relógio do cliente, perda de eventos, filtragem de robôs, qualidade de dados). (não aberto: citado por conhecimento consolidado; a página aberta apresenta o livro e o capítulo 1 de amostra, sem o conteúdo do capítulo de instrumentação). As regras 40 a 44 e 59 a 61 são confirmadas pelas fontes abertas abaixo.
- Alistair Croll, Benjamin Yoskovitz, *Lean Analytics* — https://leananalyticsbook.com/ — embasa: partir de métrica-chave e estágio do negócio antes de instrumentar (regra 2). A página aberta apresenta apenas a ideia da métrica que importa; o texto do livro não foi aberto.

**Artigos/papers**

- Jay Kreps, *The Log: What every software engineer should know about real-time data's unifying abstraction* — https://raw.githubusercontent.com/oldratlee/translations/master/log-what-every-software-engineer-should-know-about-real-time-datas-unifying/README.md — embasa: modelo de log imutável e visões derivadas (Conceitos). A URL aberta é uma tradução com o sumário e a abertura do ensaio; o original em engineering.linkedin.com não pôde ser aberto (HTTP 404 na tentativa), então o corpo do ensaio foi usado por conhecimento consolidado.

**Blogs**

- Snowplow, *Server-side vs client-side tracking* — https://snowplow.io/blog/server-side-vs-client-side-tracking — embasa: divisão cliente/servidor, abordagem híbrida, começar por 5 a 10 eventos críticos (regras 28 a 33). As cifras de perda por bloqueio citadas lá são de fornecedor e foram tratadas como direcionais.
- Segment (Twilio), *When to track on the client vs server* — https://www.twilio.com/en-us/resource-center/when-to-track-on-the-client-vs-server — embasa: eventos de receita e críticos no servidor, contexto de navegador no cliente, repasse de contexto ao servidor (regras 28 a 31).

**Sites/guias de referência**

- Amplitude, *Plan your taxonomy* — https://amplitude.com/docs/data/data-planning-playbook — embasa: convenção de nomes, evento versus propriedade, propriedades específicas, constantes em funis (regras 9 a 18).
- Amplitude, *Privacy and consent implementation* — https://amplitude.com/docs/data/privacy-and-consent-implementation — embasa: iniciar coleta após consentimento, decidir identificadores, retirada e exclusão (regras 52 a 58).
- Mixpanel, *Identifying users (simplified ID merge)* — https://docs.mixpanel.com/docs/tracking-methods/id-management/identifying-users-simplified — embasa: fusão anônimo-identificado, evento posterior à identificação, reset no logout, id imutável, um dispositivo por usuário (regras 19 a 27).
- Snowplow, *Canonical event* — https://docs.snowplow.io/docs/fundamentals/canonical-event/ — embasa: tempos de ocorrência, envio, recebimento e derivado; id de evento gerado na origem; identificadores de usuário (regras 36 a 41).
- Snowplow, *Failed events* — https://docs.snowplow.io/docs/fundamentals/failed-events/ — embasa: fluxo de rejeitados reprocessável, validação contra schema (regras 45 a 48).
- Snowplow, *Fundamentals* — https://docs.snowplow.io/docs/fundamentals/ — embasa: armazenamento bruto antes do enriquecimento, histórico imutável.
- Snowplow, *Event Studio / Data Product Studio* — https://docs.snowplow.io/docs/data-product-studio/ — embasa: planos de rastreamento com dono, especificações de evento, desenvolvimento versus produção, geração de código (regras 1 a 6).
- Snowplow, *Event fingerprint enrichment* — https://docs.snowplow.io/docs/pipeline/enrichments/available-enrichments/event-fingerprint-enrichment/ — embasa: deduplicação por impressão digital excluindo instante de envio (regra 39).
- Snowplow, *IAB enrichment* — https://docs.snowplow.io/docs/pipeline/enrichments/available-enrichments/iab-enrichment/ — embasa: marcar (não remover) robôs, limites de listas, falsos positivos (regras 59 a 61).
