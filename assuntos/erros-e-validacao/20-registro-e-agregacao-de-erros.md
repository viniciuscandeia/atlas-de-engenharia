---
assunto: erros-e-validacao
topico: registro-e-agregacao-de-erros
resumo: "Como registrar, remover dados sensíveis, agrupar e priorizar erros para diagnóstico: um registro por falha no ponto de tratamento, assinatura estável, alerta só para o inesperado."
quando_ler: "ao definir onde e como o sistema registra erros, ao integrar uma ferramenta de acompanhamento de erros ou ao decidir quais erros disparam alerta"
relacionados: [erros-e-validacao/02-taxonomia-de-erros, erros-e-validacao/07-propagacao-traducao-e-contexto-entre-camadas, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/19-mensagens-de-erro-por-audiencia, erros-e-validacao/22-verificacao-dos-caminhos-de-erro, observabilidade-e-operacao, seguranca-por-design]
---
# Registro, agrupamento e acompanhamento de erros

## Conceitos

- **Registro de erro**: evento persistido para diagnóstico posterior, destinado a engenheiros. Difere da mensagem ao usuário ([19](./19-mensagens-de-erro-por-audiencia.md)) e da trilha de auditoria de segurança (ver [seguranca-por-design](../seguranca-por-design/)).
- **Ponto de tratamento**: lugar onde o erro deixa de ser propagado e recebe uma decisão final (recuperar, degradar, traduzir em resposta, abortar). É o único lugar onde se registra. Ver [08](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md).
- **Anotar e propagar** (camadas intermediárias) é decisão diferente de **tratar**. O contexto vai dentro do erro ([07](./07-propagacao-traducao-e-contexto-entre-camadas.md)); o registro acontece uma vez, no fim, levando o erro já enriquecido.
- **Assinatura (fingerprint)**: chave estável que identifica "o mesmo problema". Ocorrências com a mesma assinatura formam um **problema** (issue) com contagem, primeira e última ocorrência, estado (aberto, resolvido, ignorado) e responsável. O registro é por ocorrência; o acompanhamento é por problema.
- **Erro esperado**: pertence a categorias previstas na taxonomia ([02](./02-taxonomia-de-erros.md)) cuja causa é externa ao sistema ou ao fluxo normal (entrada inválida, conflito de negócio, recurso inexistente). Sistema funcionou corretamente. É contabilizado, não alertado.
- **Erro inesperado**: defeito, violação de invariante, falha de dependência não prevista, falha de configuração. Indica que o sistema não se comportou como projetado. É registrado com severidade alta, agrupado, e roteado a um responsável.
- **Taxa de erro por categoria**: contagem de erros por categoria da taxonomia dividida pelo total de operações; sinal de qualidade e base de alerta (a técnica de métricas e alertas está em [observabilidade-e-operacao](../observabilidade-e-operacao/)).
- Registro de erro é a última linha de defesa de diagnóstico: estudo de falhas catastróficas em sistemas distribuídos mostrou que quase todas (92%) vinham de tratamento incorreto de erros que o software já sinalizava, que em 35% o tratamento era trivialmente errado (erro ignorado, só "TODO", aborto em captura genérica) e que os registros costumam conter os eventos de entrada necessários para reproduzir.

## Regras

1. **DEVE** registrar cada falha exatamente uma vez, no ponto de tratamento. Porque: registrar e também propagar duplica linhas, infla contagens e separa o contexto da decisão tomada.
2. **DEVE** tratar "registrar e relançar" como defeito. Camada intermediária ou anota e propaga, ou trata; nunca os dois. Porque: cada nível adicional produz mais uma linha para a mesma ocorrência.
3. **DEVE** garantir que todo erro que chega à fronteira do processo (requisição, tarefa, mensagem, thread) passe por um tratador global que registra. Porque: erro não capturado sem registro é falha invisível.
4. **DEVE** registrar também erros tratados com recuperação quando a recuperação esconderia degradação (fallback, tentativa repetida que enfim funcionou), em severidade baixa e contabilizados. Porque: ocultar totalmente a falha impede ver dependência degradando antes de cair.
5. **NUNCA** engolir erro (bloco vazio, ignorar valor de retorno de erro). Se a decisão é ignorar, registrar em severidade baixa com a razão. Porque: omissão deliberada precisa ser auditável.
6. **DEVE** mapear a severidade a partir da categoria da taxonomia, não do gosto de quem escreve: erro de entrada do cliente e conflito de negócio = informativo/aviso e contador; defeito, invariante violada, dependência indisponível não prevista = erro; falha que compromete o processo ou a integridade = crítico. Porque: severidade inconsistente torna filtros e alertas inúteis.
7. **DEVE** definir uma escala única e documentada de severidade para todos os componentes. Porque: filtros e painéis dependem de semântica comum.
8. **DEVE** incluir em cada registro, no mínimo: instante; identificador de correlação da interação (requisição, trabalho, mensagem); serviço, versão e ambiente; operação e ponto de entrada; categoria e código de erro estável; cadeia de causas com tipo e mensagem técnica; stack trace (para inesperados); identificador interno do ator e do objeto afetados; resultado da decisão (recuperado, propagado ao cliente, descartado). Porque: sem isso o registro não permite localizar nem reproduzir.
9. **DEVERIA** registrar entradas de reprodução em forma segura: identificadores, formato e tamanho dos campos, valores não sensíveis, estado relevante, parâmetros de configuração, número da tentativa. Porque: reproduzir exige os eventos de entrada, não o dado pessoal.
10. **DEVE** manter o registro estruturado (campos nomeados) e a mensagem constante, com variáveis em campos separados. Porque: mensagem com dados interpolados impede agrupar e consultar.
11. **DEVE** remover dados sensíveis antes que o registro saia do processo (filtro na origem), e manter uma segunda barreira no destino. Porque: depois de enviado ou persistido, o dado já se espalhou por índices, cópias e backups.
12. **NUNCA** registrar segredos (senhas, tokens, chaves, identificadores de sessão, cadeias de conexão), dados de pagamento, identificadores governamentais, dados de saúde, nem corpo completo de requisição por padrão. Porque: registros têm acesso mais amplo e retenção diferente dos dados de origem.
13. **DEVERIA** operar por lista de campos permitidos (permitir só o declarado) para contexto de requisição, em vez de lista de proibidos. Porque: campo novo vaza por omissão numa lista de proibidos.
14. **DEVERIA** substituir identificadores pessoais por identificadores internos opacos ou por hash com chave mantida em cofre; mascarar o restante (caminhos, endereços internos, nomes, e-mails). Porque: preserva correlação sem expor a pessoa.
15. **DEVE** neutralizar caracteres de controle e delimitadores (quebra de linha, separadores) em qualquer dado externo incluído no registro, e limitar o tamanho de cada valor. Porque: injeção de linhas falsifica o registro e valor ilimitado esgota armazenamento.
16. **DEVE** garantir que a falha do próprio registro (disco cheio, destino indisponível, erro no formatador) não derrube nem altere o fluxo principal, nem vaze dados. Porque: o diagnóstico não pode causar a falha.
17. **DEVE** agrupar ocorrências por assinatura estável calculada a partir da categoria/código de erro, do tipo da exceção e da localização lógica (frames do código próprio normalizados), nunca da mensagem com valores variáveis. Porque: IDs, horários e valores na mensagem criam um problema novo a cada ocorrência.
18. **DEVERIA** permitir assinatura explícita definida pelo código no ponto de tratamento (por exemplo: operação + código de erro + dependência) quando a assinatura automática for ruidosa ou excessivamente grossa. Porque: a taxonomia conhece a identidade do problema melhor que a pilha de chamadas.
19. **DEVERIA** ignorar frames de bibliotecas e de camadas de infraestrutura no cálculo da assinatura, e desfazer ofuscação ou minificação antes dela. Porque: pequenas mudanças fora do código próprio fragmentam o problema.
20. **DEVE** ter fluxo de mesclar e desmesclar problemas, e mudar a assinatura apenas para eventos novos. Porque: reescrever histórico quebra estatísticas e vínculos com tarefas.
21. **DEVE** gerar alerta somente para erro inesperado, para novo problema (primeira ocorrência de assinatura), para regressão (problema resolvido que reaparece) e para aumento sustentado de taxa de uma categoria. Porque: alertar por cada ocorrência cria fadiga e leva a ignorar páginas.
22. **DEVE** apenas contabilizar erros esperados (métrica por categoria), alertando só quando a taxa sair da faixa histórica (por exemplo, pico de rejeições de entrada pode indicar defeito no cliente ou ataque). Porque: o volume do esperado é sinal, a ocorrência individual é ruído.
23. **DEVERIA** alertar sobre taxa agregada (razão de erros sobre o total) com duração mínima sustentada, não sobre ocorrência isolada nem máquina isolada. Porque: agregação filtra flutuação e ruído de componente único.
24. **DEVERIA** acionar humano só quando a condição é urgente, acionável, visível ao usuário e exige julgamento; o restante vai para fila de tarefas ou painel. Porque: página com resposta robótica deve virar automação ou correção.
25. **DEVE** expor métricas de erro com a categoria da taxonomia como dimensão (baixa cardinalidade), nunca a mensagem ou o ID. Porque: cardinalidade explosiva derruba o sistema de métricas.
26. **DEVERIA** tratar as taxas por categoria como indicadores de qualidade: erro de entrada alto sugere contrato ou mensagem ruim; dependência alta sugere resiliência insuficiente; inesperado deve tender a zero. Porque: a tendência indica onde investir.
27. **DEVERIA** aplicar amostragem ou limite de taxa a erros repetitivos (mantendo contagem exata) em picos. Porque: tempestade de erros não deve inundar armazenamento nem o orçamento de envio.
28. **DEVERIA** definir retenção, acesso restrito e leitura auditada para registros de erro; stack traces e contexto estendido em armazenamento separado do registro resumido. Porque: o conteúdo é sensível e volumoso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Camada intermediária captura erro | Anotar com contexto e propagar | Se é ponto de tratamento (fronteira, recuperação), registrar aqui |
| Erro tratado com recuperação | Registrar em baixa severidade e contar | Se recuperação é rotina e sem perda, apenas contar |
| Categoria é entrada inválida ou conflito de negócio | Informativo/aviso, contador, sem alerta | Se taxa fora da faixa, alerta de taxa |
| Categoria é defeito ou invariante violada | Erro, stack trace, agrupar, alertar na 1ª ocorrência e regressão | Se afeta integridade de dados, crítico e acionar humano |
| Dependência externa falhou | Erro com dependência na assinatura, alertar por taxa sustentada | Se tem fallback e funcionou, aviso e contador |
| Assinatura automática agrupa demais ou de menos | Definir assinatura explícita (operação + código) | Mesclar manualmente casos pontuais |
| Contexto precisa de dado pessoal para reproduzir | Registrar identificador interno e propriedades do dado, não o valor | Guardar valor só em armazenamento restrito, com retenção curta e consentimento |
| Terceiro receberá os registros (serviço externo) | Filtrar na origem e filtrar de novo no destino | Se não é possível filtrar com segurança, manter o acompanhamento em infraestrutura própria |
| Pico de volume de um mesmo erro | Limitar envio, manter contagem exata | Se for novo tipo, nunca descartar a primeira ocorrência |

> Nota (posição minoritária): parte das fontes aceita registrar em cada camada para "ter rastro". Fonte dominante (guias de engenharia e de operação) rejeita: o rastro deve vir da cadeia de causas e da correlação, não de linhas repetidas.
> Nota (posição minoritária): agrupamento por similaridade semântica de mensagem (aprendizado de máquina) é oferecido por algumas ferramentas; use apenas como complemento, pois pode fundir problemas distintos. O padrão deve ser assinatura determinística.

## Checklist
**Ao planejar**

- [ ] Taxonomia de erros define, por categoria: esperado ou inesperado, severidade, se gera alerta, se é contabilizado.
- [ ] Ponto de tratamento único por fronteira (requisição, tarefa, mensagem, processo) com tratador global.
- [ ] Esquema do registro de erro com campos mínimos e escala de severidade documentados.
- [ ] Identificador de correlação criado na entrada e propagado entre serviços.
- [ ] Política de dados: lista de campos permitidos, mascaramento, retenção e quem acessa.
- [ ] Estratégia de assinatura: automática, explícita por código de erro, ou mista.
- [ ] Regras de alerta por categoria e por taxa; destino por urgência (acionar, fila, painel).
- [ ] Plano para falha do próprio registro e para picos de volume.

**Ao revisar**

- [ ] Nenhum trecho registra e relança ou retorna o mesmo erro.
- [ ] Nenhum bloco de captura vazio ou que ignora o erro sem registro e razão.
- [ ] Mensagens de registro constantes; variáveis em campos.
- [ ] Nenhum segredo, dado pessoal ou corpo de requisição inteiro no registro (revisar também stack locals, cabeçalhos, query strings, breadcrumbs).
- [ ] Dados externos neutralizados e com tamanho limitado antes de entrar no registro.
- [ ] Categoria e código de erro presentes; severidade derivada da categoria.
- [ ] Assinatura não depende de IDs, horários ou texto variável.
- [ ] Alertas só para inesperado, novo, regressão e taxa sustentada; erro esperado só vira métrica.
- [ ] Métricas com dimensão de baixa cardinalidade.
- [ ] Teste verifica que o erro é registrado uma vez e sem dado sensível ([22](./22-verificacao-dos-caminhos-de-erro.md)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Mesma falha aparece em 3+ linhas em camadas diferentes | Remover registro nas camadas intermediárias; registrar no ponto de tratamento |
| Contagem de erros muito acima do número de falhas reais | Eliminar log-e-relança; deduplicar por correlação |
| Bloco de captura vazio ou com comentário "TODO" | Decidir: tratar, anotar e propagar, ou registrar com razão |
| Milhares de problemas, cada um com uma ocorrência | Remover valores variáveis da mensagem e da assinatura |
| Um único problema reúne causas distintas | Assinatura explícita incluindo código de erro e operação |
| Página de plantão a cada erro de validação de entrada | Reclassificar como esperado: contador e alerta de taxa |
| Time ignora canal de alertas | Cortar alertas sem ação; mover para fila ou painel; só inesperado e sustentado acionam |
| Senha, token ou documento pessoal encontrado em registro | Filtro na origem por lista permitida, segunda barreira no destino, rotacionar segredos expostos |
| Registro tem apenas "falha ao processar" | Incluir categoria, código, cadeia de causas, correlação e operação |
| Dados da requisição inteiros gravados "para depuração" | Registrar só campos permitidos; ampliar temporariamente com expiração e controle |
| Cardinalidade de métrica explode | Remover mensagem, ID e usuário das dimensões; usar categoria e código |
| Falha do destino de logs derruba o serviço | Envio assíncrono com buffer limitado e descarte controlado |
| Todas as exceções em severidade "erro" | Derivar severidade da categoria da taxonomia |
| Decisão no código com base no texto da mensagem registrada | Decidir por tipo ou código, nunca por texto |

## Exemplo agnóstico
```
// Camada intermediária: anota e propaga. Não registra.
function carregarPedido(id):
    resultado = repositorio.buscar(id)
    se resultado é erro:
        retornar erro.envolver(resultado, operacao="carregar_pedido", pedido_id=id)
    retornar resultado

// Ponto de tratamento (fronteira da requisição): registra uma vez.
function tratador(requisicao):
    tentar:
        retornar executar(requisicao)
    capturar erro:
        info = classificar(erro)              // categoria, codigo, esperado?
        evento = {
            instante, correlacao: requisicao.correlacao,
            servico, versao, ambiente,
            operacao: requisicao.operacao,
            categoria: info.categoria, codigo: info.codigo,
            severidade: severidade_da(info.categoria),
            causas: erro.cadeia_de_causas(),          // tipo + mensagem técnica
            ator_id: requisicao.ator_id_interno,
            entradas: campos_permitidos(requisicao),  // lista permitida
            decisao: info.decisao,                    // propagado_ao_cliente | recuperado
            assinatura: info.esperado ? nulo
                        : hash(info.codigo, requisicao.operacao, frames_proprios(erro))
        }
        registrar(remover_sensiveis(neutralizar(limitar(evento))))
        contador("erros_total", categoria=info.categoria, codigo=info.codigo).incrementar()
        se não info.esperado: acompanhamento.agrupar(evento.assinatura, evento)
        retornar resposta_generica(info, requisicao.correlacao)

// Regras de alerta (declarativas)
alerta "defeito novo":      assinatura nova OU regressão
alerta "taxa inesperada":   razao(erros inesperados / total) > limite por 5 min seguidos
alerta "taxa de entrada":   taxa(categoria=entrada_invalida) fora da faixa histórica
// erro esperado isolado: só contador
```

## Referências
**Livros**

- Betsy Beyer et al. (orgs.), *Site Reliability Engineering*, cap. 6 "Monitoring Distributed Systems" — https://sre.google/sre-book/monitoring-distributed-systems/ — embasa: alertar só o que exige humano, sintomas sobre causas, erros como sinal dourado, fadiga de alerta, remoção de alertas sem ação.
- Betsy Beyer et al. (orgs.), *Site Reliability Engineering*, cap. 10 "Practical Alerting from Time-Series Data" — https://sre.google/sre-book/practical-alerting/ — embasa: alerta sobre razão agregada de erros, duração mínima sustentada, roteamento por severidade (página, fila, painel).
- Michael Nygard, *Release It!* (cap. sobre observabilidade e padrões de estabilidade) — (não aberto: citado por conhecimento consolidado) — embasa: erros de integração e falha parcial como sinais a monitorar; regra confirmada pelas fontes abertas acima.

**Artigos/papers**

- Ding Yuan et al., *Simple Testing Can Prevent Most Critical Failures* (OSDI 2014) — https://www.eecg.utoronto.ca/~stumm/Papers/Yuan-OSDI-14.pdf — embasa: tratamento de erro como última linha de defesa, registros contêm os eventos de entrada úteis à reprodução, 92% das falhas catastróficas por tratamento incorreto e 35% por erro trivial de tratamento.

**Blogs**

- Dave Cheney, *Don't just check errors, handle them gracefully* — https://dave.cheney.net/2016/04/27/dont-just-check-errors-handle-them-gracefully — embasa: tratar o erro uma única vez, não registrar e retornar, anotar com contexto no ponto da falha, nunca decidir pelo texto do erro.

**Sites/guias de referência**

- OWASP Cheat Sheet Series, *Logging Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html — embasa: campos de contexto (quando, onde, quem, o quê), escala de severidade, dados a excluir ou mascarar, injeção em logs, falha do registro não pode derrubar a aplicação, proteção e retenção dos registros.
- OWASP Cheat Sheet Series, *Error Handling Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html — embasa: tratador global, detalhes só no servidor, 5xx reservado a falhas imprevistas e monitorado, formato estruturado de erro.
- Sentry Docs, *Issue Grouping (Event Grouping)* — https://docs.sentry.io/concepts/data-management/event-grouping/ — embasa: assinatura por pilha de chamadas dos frames próprios, depois tipo e valor da exceção, depois mensagem; regras de assinatura personalizada; mesclar e desmesclar sem alterar histórico; agrupamento semântico como complemento.
- Sentry Docs, *Scrubbing Sensitive Data* — https://docs.sentry.io/platforms/javascript/data-management/sensitive-data/ — embasa: filtro antes do envio e filtro no servidor como duas barreiras, locais onde dado pessoal aparece (variáveis locais, breadcrumbs, query strings), usar identificadores internos em vez de e-mail.
