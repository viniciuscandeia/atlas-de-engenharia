---
assunto: arquitetura-de-clientes
topico: observabilidade-no-cliente
resumo: "Como enxergar desempenho, erros e saúde de versões em dispositivos que o time não controla: dados de campo, simbolização, agrupamento, correlação com o servidor, decisão de liberação e telemetria barata e privada."
quando_ler: "ao projetar a coleta de telemetria de um cliente web ou móvel, ao definir indicadores de saúde por versão para liberar ou parar um rollout, ou ao investigar erros que só aparecem em produção"
relacionados: [arquitetura-de-clientes/17-performance-web, arquitetura-de-clientes/18-performance-mobile, arquitetura-de-clientes/22-distribuicao-de-clientes-moveis, arquitetura-de-clientes/23-convivencia-com-versoes-antigas-em-campo, observabilidade-e-operacao, componentes-comuns-de-produto, seguranca-por-design, ciclo-de-vida-dos-dados]
---
# Observabilidade no cliente

## Conceitos

**Problema.** O código do cliente roda em dispositivos, redes, versões de sistema e contextos de uso que o time não controla e não vê. O servidor tem logs; o cliente, por padrão, falha em silêncio. Sem telemetria própria, o time só descobre problemas por avaliações negativas e chamados.

**Dados de laboratório (sintéticos).** Medição em ambiente controlado: dispositivo, rede e localização fixos, cache vazio, sem interação real, sem personalização. São reprodutíveis e servem para depurar, comparar versões e barrar regressões antes da liberação. Não representam nenhum usuário real.

**Dados de campo (monitoramento de usuários reais, RUM).** Medição feita pelo próprio cliente em uso real. Resultado é uma **distribuição**, não um número. Servem para saber o que os usuários vivem, priorizar e verificar se uma correção funcionou.

**Por que divergem.** O laboratório remove variáveis de propósito; o campo as traz todas:

- dispositivo e tamanho de tela (muda qual elemento é o maior ou o mais relevante);
- rede (latência, largura de banda, perda);
- cache e restauração instantânea de páginas (visitantes recorrentes são mais rápidos; o laboratório quase sempre parte do frio);
- interação real (certas métricas só existem quando alguém toca ou clica; o laboratório usa proxies);
- deslocamentos de layout ao longo de toda a visita, não só durante o carregamento;
- personalização, experimentos e conteúdo de usuário autenticado;
- origem do acesso (link profundo, pré-carregamento por terceiros).
Há também viés de sobrevivência: o campo só vê quem conseguiu carregar o cliente. Quem desistiu por rede ou aparelho fraco não aparece.

**Sinais do cliente.** Quatro famílias:

1. **Desempenho percebido:** carregamento (tempo até o maior conteúdo), responsividade a interações (pior latência de interação na sessão), estabilidade visual, tempo de inicialização a frio e a quente, quadros lentos ou congelados.
2. **Erros:** exceções não tratadas, rejeições de promessas ou tarefas assíncronas sem tratamento, falhas de recurso, falhas de requisição, erros tratados mas relevantes (registrados explicitamente).
3. **Falhas fatais:** encerramento anormal do processo (nativo ou de máquina virtual), encerramento pelo sistema por memória, e **travamento de interface** (thread principal bloqueada além de um limite, "app não responde").
4. **Contexto e trilha:** versão do cliente, dispositivo, sistema, rede, região, estado de primeiro plano, últimas ações do usuário (trilha de eventos), identificador de sessão.

**Percentis e segmentos.** Média esconde a cauda. Leia por percentil (a convenção para desempenho web é o percentil 75 como critério de aprovação; p90/p95/p99 para cauda) e **sempre segmentado**: classe de dispositivo, tipo de rede, versão do cliente, região, plataforma, estado de cache, tipo de navegação. Um agregado "bom" pode esconder um segmento inteiro ruim.

**Falhas fatais e indicadores.** Prefira taxas a contagens, com o denominador explícito:

- **taxa de sessões sem falha** = sessões sem encerramento anormal ÷ sessões;
- **taxa de usuários sem falha** = usuários distintos sem falha ÷ usuários ativos;
- taxa de travamentos de interface (por sessão ou por usuário).
Taxa por sessão e taxa por usuário dão números diferentes para o mesmo evento (um usuário que abre o app três vezes e falha uma vez é 33% por sessão e 100% por usuário). Escolha uma, registre a definição e não compare números de definições diferentes.

**Simbolização.** Código distribuído é transformado: minificado e empacotado no web; ofuscado, reduzido e com símbolos removidos no móvel. A pilha de erro crua traz posições e nomes inúteis. Um **artefato de mapeamento** gerado no build (mapa de código-fonte no web, arquivo de símbolos ou mapa de desofuscação no móvel) traduz de volta para arquivo, função e linha originais. Ele é indexado pela versão exata do build.

**Agrupamento e priorização.** Milhares de ocorrências viram poucos problemas: agrupa-se por **impressão digital** (pilha normalizada, tipo da exceção, mensagem sem partes variáveis). Priorize por usuários afetados e por regressão (problema novo ou piorado na versão atual), não por contagem bruta de eventos (um laço de repetição infla a contagem).

**Trilha de eventos e reprodução de sessão.** Trilha (*breadcrumbs*): lista curta e ordenada das últimas ações, navegações e requisições antes do erro, anexada ao relatório. Reprodução de sessão: reconstrói a interface a partir de mutações do DOM ou capturas; é a técnica de maior risco de privacidade e de custo.

**Correlação com o servidor.** O cliente gera ou recebe um identificador de rastro e o propaga em cada requisição; o servidor o registra. Assim, um erro visto pelo usuário liga-se à requisição, aos logs e ao rastro no servidor. Mecanismo de rastro distribuído em geral: ver [observabilidade-e-operacao](../observabilidade-e-operacao/).

**Saúde por versão.** Compare a versão nova com a anterior nos mesmos indicadores, na mesma janela e nos mesmos segmentos. É o que sustenta avançar, pausar ou reverter uma liberação gradual (ver [distribuição de clientes móveis](./22-distribuicao-de-clientes-moveis.md) e [convivência com versões antigas](./23-convivencia-com-versoes-antigas-em-campo.md)).

**Custo da telemetria.** Coletar é código no cliente: consome CPU, bateria, rede e banda do usuário, e aumenta o tamanho do pacote. A telemetria não pode degradar o que mede.

## Regras

1. **DEVE** tratar dados de campo como fonte de decisão de prioridade e dados de laboratório como ferramenta de diagnóstico e de barreira pré-liberação. Porque: só o campo reflete a distribuição real; só o laboratório é reprodutível.
2. **DEVE** reportar desempenho como distribuição (percentis), nunca só média. Porque: a média esconde a cauda onde estão os usuários com pior experiência.
3. **DEVE** segmentar todo indicador por versão do cliente, classe de dispositivo, tipo de rede, plataforma e região. Porque: regressões costumam afetar um segmento e desaparecer no agregado.
4. **DEVE** anexar versão exata do build, identificador de sessão e identificador de instalação ou usuário pseudonimizado a todo evento. Porque: sem versão não há saúde por versão nem simbolização correta.
5. **DEVE** capturar erros não tratados de forma global (exceções, tarefas assíncronas sem tratamento, falhas de recurso) desde o início da inicialização, antes de qualquer outro código de aplicação. Porque: falhas na inicialização são as mais caras e as mais perdidas.
6. **DEVE** capturar falhas fatais e travamentos de interface no móvel, combinando o registrador próprio e os relatórios que o próprio sistema operacional agrega. Porque: o registrador próprio não vê falhas anteriores à sua inicialização nem mortes pelo sistema; o relatório do sistema vê, mas chega com atraso e sem contexto próprio.
7. **DEVE** gerar os artefatos de mapeamento em todo build de produção, enviá-los ao serviço de simbolização no pipeline de entrega, indexados pela versão, e **nunca** servi-los publicamente se isso expuser código-fonte que não deve ser público. Porque: sem eles a pilha é ilegível; expostos, revelam a lógica do cliente.
8. **DEVE** bloquear a promoção de um build se seus artefatos de mapeamento não foram enviados. Porque: um build sem símbolos gera erros que ninguém consegue ler justamente quando mais se precisa.
9. **DEVE** agrupar erros por impressão digital e priorizar por usuários afetados e por regressão por versão. Porque: contagem bruta é dominada por laços e por poucos aparelhos.
10. **DEVE** definir os indicadores de saúde com denominador explícito (por sessão ou por usuário) e documentar a definição. Porque: números de definições diferentes não são comparáveis.
11. **DEVE** definir, antes da liberação, limiares de avanço e de parada por indicador (por exemplo, taxa de sessões sem falha, taxa de travamento, latência de interação no percentil escolhido) comparando a versão nova com a anterior. Porque: decidir no calor da regressão leva a racionalização.
12. **DEVE** propagar o contexto de rastro padronizado do cliente nas requisições à própria origem e registrar o identificador do rastro nos relatórios de erro. Porque: é o elo entre o que o usuário viu e o que o servidor fez.
13. **DEVE** enviar telemetria em lote, de forma assíncrona e não bloqueante, com envio garantido no momento em que o cliente vai para segundo plano ou é descarregado, e com orçamento de tamanho por envio. Porque: eventos de descarga tradicionais são pouco confiáveis, especialmente no móvel, e envio unitário gasta bateria e rede.
14. **DEVE** respeitar restrições do dispositivo: adiar envio em economia de dados ou bateria baixa quando possível, usar fila persistente local com limite de tamanho e de idade, backoff exponencial com jitter, e descartar o mais antigo ao estourar. Porque: telemetria não pode competir com a função do produto nem encher o armazenamento.
15. **DEVE** aplicar privacidade por padrão: coletar o mínimo, não enviar conteúdo digitado, tokens, documentos pessoais nem corpos de requisição, mascarar campos sensíveis na origem (não no servidor), filtrar URLs e mensagens de erro de dados pessoais, e condicionar a coleta ao consentimento exigido pela jurisdição. Porque: dado pessoal que sai do dispositivo já é incidente potencial. O regime geral está em [segurança por design](../seguranca-por-design/) e [ciclo de vida dos dados](../ciclo-de-vida-dos-dados/).
16. **DEVE** ter um controle remoto de configuração da telemetria (taxa de amostragem, ligar/desligar tipos de evento) com padrão seguro embutido. Porque: permite cortar custo ou volume e parar uma coleta problemática sem nova versão.
17. **DEVERIA** amostrar métricas de desempenho por sessão (decisão tomada uma vez no início e mantida), nunca por evento solto, e manter erros e falhas fatais com taxa bem mais alta, perto de 100%. Porque: amostragem por evento fragmenta a sessão; falhas são raras e valiosas, e cada uma descartada pode ser a única ocorrência.
18. **DEVERIA** registrar a taxa de amostragem em cada evento. Porque: sem ela não se estimam totais reais.
19. **DEVERIA** coletar atribuição junto das métricas de desempenho (qual elemento, qual recurso, qual interação foi a pior). Porque: o número diz que está ruim; a atribuição diz onde agir.
20. **DEVERIA** manter trilha de eventos curta (dezenas de entradas) anexada ao relatório de erro, em vez de reprodução de sessão por padrão. Porque: entrega a maior parte do valor diagnóstico com uma fração do custo e do risco.
21. **DEVERIA** usar um endpoint de coleta próprio ou um proxy na mesma origem, com tamanho e taxa limitados e validação de esquema. Porque: reduz perda por bloqueadores e evita que o cliente fale diretamente com terceiros; a validação protege o servidor de lixo e de abuso.
22. **EVITAR** reprodução de sessão em telas com dados sensíveis (pagamento, saúde, credenciais, identidade). Porque: mascarar depois é frágil; exclua a tela da captura por padrão e inclua só com análise de risco.
23. **EVITAR** capturar tudo (cada requisição, cada clique, cada mudança de estado) com carga completa. Porque: custo no dispositivo, volume no armazenamento e risco de privacidade sem retorno proporcional.
24. **EVITAR** alertar no cliente por evento individual. Porque: ruído; alerte sobre taxas por versão e segmento (a política de alertas e SLO está em [observabilidade e operação](../observabilidade-e-operacao/)).
25. **EVITAR** dependência da telemetria para o funcionamento do produto: toda chamada de coleta deve falhar em silêncio e nunca lançar exceção para o código de aplicação. Porque: o observador não pode ser a causa da falha.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Precisa depurar uma regressão reprodutível ou barrar um build | Medição de laboratório com perfil fixo, executada no pipeline | Use campo para encontrar o segmento afetado e só então reproduza em laboratório com o perfil desse segmento |
| Precisa saber se usuários reais melhoraram | Medição de campo por percentil e segmento, antes e depois | Não conclua a partir de laboratório |
| Campo bom e laboratório ruim | Priorize o campo; investigue o laboratório para achar quem está sendo excluído (rede ou aparelho fraco que nem chega a medir) | Se campo ruim e laboratório bom, falta segmento no laboratório: acrescente perfil de dispositivo e rede mais fracos |
| Cliente móvel | Registrador próprio com contexto e trilha, mais relatórios agregados do sistema operacional e da loja | Só um dos dois deixa lacuna (falhas antes da inicialização do registrador, ou ausência de contexto) |
| Cliente web com código minificado | Mapas de código-fonte enviados ao serviço de simbolização, não públicos | Se os mapas precisarem ser públicos, aceite a exposição de forma consciente |
| Cliente móvel com ofuscação ou símbolos removidos | Enviar mapa de desofuscação ou arquivo de símbolos por build, em etapa do pipeline | Sem isso, a falha fatal vira endereço de memória ilegível |
| Precisa ligar erro do cliente ao servidor | Propagar contexto de rastro padronizado e registrar o identificador no erro | Se a origem do servidor não aceita, gere identificador de correlação próprio por requisição e registre dos dois lados |
| Precisa decidir avançar um rollout | Comparar nova × anterior em taxa de sessões/usuários sem falha, travamentos e latência de interação, com tamanho mínimo de amostra | Com tráfego pequeno, aumente o percentual lentamente e espere amostra mínima; não decida por poucas sessões |
| Taxa por sessão ou por usuário? | Usuário para impacto e comparação com métricas da loja; sessão para sensibilidade a regressão rápida | Registre ambas; nunca misture definições |
| Volume de telemetria alto demais | Reduza amostragem de desempenho, mantenha falhas fatais em 100% ou quase | Se ainda alto, agregue no cliente (histogramas por janela) em vez de enviar eventos brutos |
| Precisa de reprodução de sessão | Só em áreas de baixo risco, com mascaramento por padrão, consentimento e amostra pequena | Prefira trilha de eventos e captura de estado da tela no momento do erro |
| Usuário sem consentimento onde é exigido | Desligue identificação e envie, no máximo, agregados anônimos e sem identificador persistente, se a lei permitir | Não colete |
| Bloqueadores impedem o envio | Endpoint na mesma origem ou proxy; aceite perda residual e registre-a como viés | Não tente burlar bloqueio de usuário que optou por não ser medido |
| Cliente em segundo plano ou fechando | Envio com garantia de entrega na transição para segundo plano; persista fila local | Se o envio falhar, mantenha na fila para a próxima sessão |

> Nota (posição minoritária): parte da prática defende captura ampla de eventos estruturados de alta cardinalidade também no cliente, sem pré-definir indicadores, para investigar perguntas novas. Isso é correto para o servidor; no cliente o custo de dispositivo, de banda e de privacidade empurra para o oposto: indicadores definidos, amostragem e mascaramento por padrão.

> Nota (posição minoritária): alguns times consideram os relatórios agregados do sistema operacional e da loja suficientes. A posição dominante é combiná-los com registrador próprio, porque o primeiro não carrega contexto de negócio nem trilha e tem atraso e limiares de privacidade, enquanto o segundo não vê falhas antes da sua inicialização.

## Checklist

**Ao planejar**

- [ ] Quais decisões a telemetria sustenta (priorizar correção, avançar liberação, estimar impacto)? Cada sinal coletado serve a uma delas.
- [ ] Indicadores definidos com denominador explícito, limiares de avanço e de parada e tamanho mínimo de amostra.
- [ ] Segmentos obrigatórios: versão, plataforma, classe de dispositivo, rede, região.
- [ ] Estratégia de simbolização: onde os mapas são gerados, onde são guardados, quem os recebe e como o pipeline falha se faltarem.
- [ ] Identificador de correlação com o servidor e política de propagação.
- [ ] Orçamento de telemetria: bytes por sessão, frequência de envio, tamanho de fila, impacto de CPU e bateria.
- [ ] Política de privacidade: lista de dados proibidos, mascaramento na origem, consentimento, retenção, controle de acesso aos painéis e às reproduções.
- [ ] Plano de amostragem e controle remoto de configuração.
- [ ] Plano para perda por bloqueadores e por falta de conexão.

**Ao revisar**

- [ ] Captura global de erros ativa antes do restante da aplicação.
- [ ] Falhas fatais e travamentos de interface capturados no móvel, e relatórios do sistema integrados.
- [ ] Todo evento carrega versão do build e identificador de sessão.
- [ ] Teste de que uma pilha real foi simbolizada para o build candidato antes de liberar.
- [ ] Envio em lote, com entrega garantida na transição para segundo plano, fila limitada e backoff.
- [ ] Nenhum dado pessoal em mensagens, URLs, trilhas ou capturas; telas sensíveis excluídas da reprodução.
- [ ] Falha na telemetria não propaga exceção nem bloqueia fluxo de aplicação.
- [ ] Painel de saúde por versão compara nova × anterior com amostra mínima.
- [ ] Erros agrupados por impressão digital e ordenados por usuários afetados.
- [ ] A telemetria, medida em laboratório, não piora os indicadores de desempenho do próprio cliente.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Decide-se otimização só por pontuação de laboratório | Passar a priorizar por campo; laboratório só para diagnosticar |
| Painel mostra só média de tempo de carregamento | Mostrar percentis e segmentos |
| Pilhas de erro com nomes de uma letra e linha 1 coluna 48000 | Gerar e enviar mapas por build; falhar o pipeline se ausentes |
| Mapas de código-fonte servidos publicamente por descuido | Mover para serviço privado de simbolização |
| Contagem de erros dominada por um laço ou por um aparelho | Agrupar por impressão digital e ordenar por usuários afetados; deduplicar por sessão |
| Alerta dispara a cada exceção isolada | Alertar por taxa por versão e segmento |
| Taxa de falha comparada entre períodos com definições diferentes (por sessão × por usuário) | Fixar e documentar a definição |
| Rollout avançado com poucas centenas de sessões | Exigir amostra mínima e janela; avançar em degraus |
| Telemetria de cada requisição enviada individualmente | Lote, fila e envio na transição de estado |
| Biblioteca de telemetria grande carregada no caminho crítico | Inicialização mínima no começo (captura de erro), restante adiado |
| Reprodução de sessão grava campos de senha ou de documento | Mascarar na origem, excluir telas sensíveis, exigir consentimento |
| Número do painel não bate com o do sistema da loja | Entender diferenças de denominador, de população (só usuários que consentiram, só instalações da loja) e de cobertura (falhas antes da inicialização do registrador) |
| Erro do cliente sem como achar a requisição no servidor | Propagar identificador de rastro e registrar nos dois lados |
| Falha na biblioteca de telemetria derruba o app | Envolver toda chamada de coleta em captura de erro e falhar em silêncio |
| Amostragem por evento deixa sessões incompletas | Amostrar por sessão e registrar a taxa |
| Telemetria presente só em produção, nunca testada | Testar em ambiente de homologação com um erro provocado e conferir simbolização, agrupamento e correlação |

## Exemplo agnóstico

Pseudocódigo de coletor mínimo de cliente: captura global, trilha, lote, fila limitada e entrega na transição de estado.

```text
config = carregarConfigRemota() ou PADRAO_SEGURO   // taxa de amostragem, tipos habilitados
sessao = { id: novoId(), versaoBuild, plataforma, classeDispositivo,
           amostrada: sorteio(config.taxaDesempenho) }   // decidido UMA vez por sessão
trilha = FilaCircular(capacidade = 50)
fila   = FilaPersistente(maxBytes = 256KB, maxIdade = 24h)

aoExcecaoNaoTratada(e):
    ev = { id: novoId(), tipo: "erro", pilha: normalizar(e.pilha), versaoBuild: sessao.versaoBuild,
           sessao: sessao.id, trilha: trilha.copia(),
           idRastro: contextoDeRastroAtual(), taxaAmostragem: 1.0 }
    fila.adicionar(redigir(ev))       // redigir remove dados pessoais na origem
    enviarLote()                       // falhas fatais: tentar imediatamente

aoAcao(a): trilha.adicionar({ t: agora(), tipo: a.tipo, alvo: rotulo(a) })  // sem conteúdo digitado

aoMedirDesempenho(m):
    se sessao.amostrada e config.habilita(m.nome):
        fila.adicionar({ id: novoId(), tipo: "desempenho", nome: m.nome, valor: m.valor,
                         atribuicao: m.atribuicao, sessao: sessao.id,
                         versaoBuild: sessao.versaoBuild, rede: tipoDeRede(),
                         taxaAmostragem: config.taxaDesempenho })

aoIrParaSegundoPlano(): enviarLote()   // transição confiável; não depender de evento de descarga
aoIniciar():            enviarLote()   // o que ficou da execução anterior, inclusive após falha fatal

enviarLote():
    lote = fila.lerAte(64KB)           // ler não remove: o processo pode morrer antes da resposta
    se lote vazio: retornar
    r = envioGarantido(ENDPOINT_MESMA_ORIGEM, lote)
    se r confirmado: fila.remover(ids(lote))
    // sem confirmação, ou canal que não devolve resultado: os eventos ficam e vão de novo no próximo envio;
    // o coletor descarta o id repetido, inclusive quando duas abas enviam o mesmo lote

aoRequisitar(req):
    se origem(req.url) em ORIGENS_PROPRIAS:        // nunca a terceiros: vaza o identificador e pode falhar na origem cruzada
        req.cabecalho["contexto-de-rastro"] = novoContexto(idRastro = novoId(), amostrado = sessao.amostrada)
        // o id da sessão vai nos eventos, não no rastro: cada requisição tem o seu

// Todo o código acima roda dentro de capturaEmSilencio(): a telemetria nunca lança exceção para a aplicação.
// Reenvio: backoff exponencial com jitter; fila descarta o mais antigo ao estourar.
```

Regra de decisão de liberação (versão nova N contra anterior N-1, mesma janela, mesmos segmentos):

```text
para cada degrau de liberação (1% -> 5% -> 20% -> 50% -> 100%):
    esperar amostraMinima(sessoes >= X) e janela(>= T horas)
    se taxaSessoesSemFalha(N) < taxaSessoesSemFalha(N-1) - margemA
       ou taxaTravamentoInterface(N) > taxaTravamentoInterface(N-1) + margemB
       ou latenciaInteracaoP75(N) > latenciaInteracaoP75(N-1) * (1 + margemC)
       ou existe grupoDeErroNovoComUsuariosAfetados > limiar:
        PAUSAR e investigar     // reverter ou corrigir à frente
    senao: avançar
```

## Referências

**Livros**

- Charity Majors, Liz Fong-Jones e George Miranda, *Observability Engineering*, caps. sobre eventos estruturados, alta cardinalidade e amostragem — https://www.google.com/books/feeds/volumes?q=intitle:observability+engineering+inauthor:majors (apenas o catálogo do livro foi aberto; o texto não) (não aberto: citado por conhecimento consolidado) — embasa: segmentação por dimensões de alta cardinalidade, amostragem registrando a taxa, e a ideia de investigar perguntas novas (nota minoritária). As regras de segmentação e de amostragem são confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- web.dev, *Why lab and field data can be different (and what to do about it)* — https://web.dev/articles/lab-and-field-data-differences — embasa: divergência laboratório × campo (dispositivo, rede, cache, interação, personalização, origem), viés de sobrevivência, campo para priorizar e laboratório para depurar.
- web.dev, *Web Vitals* — https://web.dev/articles/vitals — embasa: critério de aprovação por percentil 75 separado por dispositivo, necessidade de monitoramento próprio além do agregado público, proxy de laboratório para métrica de interação.
- W3C, *Navigation Timing Level 2* — https://www.w3.org/TR/navigation-timing-2/ — embasa: modelo de marcos de tempo de navegação e uso da entrada de navegação para medir carregamento no cliente.

**Blogs**

- (nenhuma fonte de blog aberta com sucesso)

**Sites/guias de referência**

- Android Developers, *Android vitals* — https://developer.android.com/topic/performance/vitals — embasa: taxas de falha e de travamento percebidas pelo usuário por dia, limiares geral e por modelo de aparelho, janela de 28 dias, lacunas entre relatório do sistema e registrador próprio (falhas antes da inicialização, só usuários que consentiram), diferença de denominador entre por usuário e por sessão.
- MDN Web Docs, *Beacon API* — https://developer.mozilla.org/en-US/docs/Web/API/Beacon_API — embasa: envio assíncrono não bloqueante com entrega garantida na descarga; o gatilho de mudança de visibilidade e o limite aproximado de 64 KB vêm da própria resposta do leitor como conhecimento geral, confirmados pela fonte abaixo.
- GoogleChrome, *web-vitals* (README) — https://github.com/GoogleChrome/web-vitals — embasa: envio em lote esvaziado na transição de visibilidade para oculto, atribuição, identificador de métrica para deduplicar, restauração por cache de histórico como nova visita, cuidado com observadores repetidos.
- MDN Web Docs, *Reporting API* — https://developer.mozilla.org/en-US/docs/Web/API/Reporting_API — embasa: relatórios gerados pelo navegador (travamento, obsolescência, intervenção, violações de política), coleta no cliente menos confiável que no servidor, endpoint nomeado.
- MDN/Chrome for Developers, *Source maps* — https://developer.chrome.com/docs/devtools/javascript/source-maps — embasa: mapeamento de código minificado ou compilado para o original; a observação sobre exposição de código é inferência, não afirmação da fonte.
- OpenTelemetry, *Browser getting started* — https://opentelemetry.io/docs/languages/js/getting-started/browser/ — embasa: instrumentação de navegador marcada como experimental, propagação de contexto de rastro padronizado do servidor para o cliente, processamento de spans em lote.
- Apple Developer, *MetricKit* — https://developer.apple.com/documentation/metrickit — a página aberta retornou só o título; o conteúdo (relatórios agregados de métricas e diagnósticos de falha e de travamento, entrega em torno de 24 h) é conhecimento consolidado, não confirmado nesta leitura.
