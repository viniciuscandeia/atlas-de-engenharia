---
assunto: integracao-e-legado
topico: dependencia-de-fornecedores-e-multiplos-provedores
resumo: "Como avaliar, limitar e, quando compensa, abstrair a dependência de fornecedores externos: critérios de avaliação, custo de aprisionamento versus custo de evitá-lo, interface própria, roteamento entre provedores, portabilidade e troca em produção."
quando_ler: "ao escolher um fornecedor externo para uma capacidade do sistema, ao decidir se cria uma interface própria sobre provedores equivalentes, ao planejar roteamento entre provedores ou a saída de um fornecedor"
relacionados: [integracao-e-legado/04-camada-anticorrupcao, integracao-e-legado/06-consumo-de-apis-de-terceiros, integracao-e-legado/07-sandbox-e-testes-de-integracoes-com-terceiros, integracao-e-legado/08-indisponibilidade-de-terceiros, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/15-strangler-fig, integracao-e-legado/16-coexistencia-e-migracao-de-dados-do-legado, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao]
---
# Dependência de fornecedores e múltiplos provedores

## Conceitos

**Dependência de fornecedor.** Toda capacidade que o sistema obtém de terceiro (pagamento, envio de mensagens, identidade, armazenamento, serviço gerenciado, API de dados) cria um custo de troca. Esse custo existe desde a primeira integração e não é eliminável; só é possível escolher o quanto pagar para reduzi-lo.

**Aprisionamento (lock-in) não é binário.** Há várias dimensões independentes. Reduzir uma costuma aumentar outra.

| Dimensão | O que prende |
|---|---|
| Fornecedor | Contrato, preço, relação comercial, dificuldade de migrar para concorrente |
| Produto | APIs, configuração e recursos específicos; vale também para software aberto |
| Versão | Custo de atualizar quando a nova versão quebra customizações |
| Arquitetura | Estilo adotado (por exemplo, orientado a eventos do fornecedor) que molda o resto |
| Plataforma | Identidade, segurança, rede e serviços adjacentes do mesmo ambiente |
| Habilidades | Escassez de pessoas que dominem o produto |
| Legal | Conformidade, residência de dados, licenciamento |
| Mental | Hábitos e premissas do time que descartam alternativas sem exame |
| Dados (acréscimo deste tópico) | Formato, identificadores e regras de negócio que só existem no fornecedor |

**Modelo de decisão: exposição esperada.** Custo de aprisionamento = custo de troca × probabilidade de a troca ser necessária. Reduzir o custo de troca é comprar uma opção, e o preço sobe de forma desproporcional perto de zero. O custo de evitar o aprisionamento tem cinco componentes: esforço, despesa, subutilização (recursos diferenciados que não se usa), complexidade (camadas) e novo aprisionamento (a própria abstração ou a ferramenta de portabilidade vira dependência). Existe um ponto ótimo; investir além dele aumenta o custo total.

**Utilidade única × custo de troca.** Quando o fornecedor entrega valor que as alternativas não entregam, aceitar a dependência pode ser a melhor escolha. O quadrante perigoso é alto custo de troca com pouca utilidade única: nele a dependência não é paga por benefício algum.

**Interface própria: dois artefatos com critérios diferentes.**

- **Fronteira do fornecedor.** Porta estreita, no vocabulário do sistema, com um adaptador que traduz modelo, erros, identificadores e semântica (o mesmo mecanismo da [camada anticorrupção](./04-camada-anticorrupcao.md)). Tem uma implementação real e os dublês de teste. Custa pouco, localiza a mudança e **não promete troca**.
- **Interface substituível.** Porta neutra entre provedores, validada com dois deles, com capacidades opcionais e a mesma suíte de contrato para cada adaptador. Custa caro, pode errar a forma e só se paga com troca ou roteamento concretos.

**Mínimo denominador comum.** Uma interface que expõe apenas o que todos os provedores têm descarta justamente os recursos que motivariam escolher um deles. Abstrações também vazam: detalhes do fornecedor reaparecem em erros, limites, consistência e latência. A abstração desloca o aprisionamento (para a própria camada), não o elimina.

**Roteamento entre provedores.** Com dois ou mais provedores ativos, cada requisição escolhe o provedor por política (custo, região, taxa de sucesso, capacidade, contrato, regra regulatória). Exige interface comum, saúde observável por provedor e identificadores que sobrevivam à troca. Não é o mesmo que contingência diante de queda, tratada em [indisponibilidade de terceiros](./08-indisponibilidade-de-terceiros.md); aqui o foco é a decisão estrutural de ter mais de um.

**Plano de saída.** Documento e capacidade técnica que respondem: o que sai, para onde, em quanto tempo, com que custo, que dados são extraídos e como se opera em paralelo durante a troca.

Fora de escopo, com ponteiros: otimização financeira em [custo e eficiência](../custo-e-eficiencia/); decisão construir versus comprar e seu registro em [decisões e documentação](../decisoes-e-documentacao/); roteamento entre modelos de IA em [IA como componente](../ia-como-componente/).

## Regras

1. **DEVE** avaliar tecnicamente o fornecedor antes de integrar, com critérios escritos (ver Decisões e Checklist): contrato de API, versionamento e política de depreciação, limites e quotas, garantias de disponibilidade e consistência, sandbox, observabilidade oferecida, exportação de dados, segurança, residência de dados, saúde do fornecedor. Porque: descobrir uma limitação depois da integração custa mais que o custo da avaliação.
2. **DEVE** estimar custo de troca e probabilidade de troca para cada dependência relevante e registrar o resultado (aceita, mitiga, evita). Porque: sem número, a decisão vira ideologia (aprisionamento a qualquer custo ou abstração a qualquer custo).
3. **DEVE** manter a propriedade dos dados e a capacidade de exportá-los em formato aberto e completo, e verificar isso por teste de exportação, não só por contrato. Porque: dados são a parte mais cara de migrar e a que mais prende.
4. **DEVE** guardar um identificador interno estável para toda entidade que existe também no fornecedor, e o identificador do fornecedor como atributo mapeado, nunca como chave do domínio. Porque: o identificador externo muda na troca; o interno preserva histórico, referências e reconciliação.
5. **DEVE** manter uma **fronteira do fornecedor** para todo serviço remoto de terceiro: porta estreita no vocabulário do sistema e um adaptador que traduz tipos, códigos de erro, estados e nomes de campo. Uma implementação real basta, e a fronteira não promete troca. Para biblioteca em processo, a fronteira vale quando o uso passar de um ponto (ver [critérios de escolha de dependências](../decisoes-e-documentacao/14-criterios-de-escolha-de-dependencias.md)). Porque: vazamento de modelo externo é o principal gerador de custo de troca no código, e sem a porta não há dublê de teste.
6. **DEVE** persistir junto de cada operação com fornecedor o provedor usado, a versão do contrato e a referência externa. Porque: auditoria, reconciliação, estorno e migração dependem de saber quem executou o quê.
7. **DEVE** ter plano de saída escrito, com estimativa de prazo e custo, para dependências críticas (aquelas cuja falha de relacionamento para o negócio). Porque: negociar a saída durante a crise elimina o poder de negociação.
8. **DEVERIA** criar **interface substituível** (neutra entre provedores, validada com dois, com suíte de contrato) apenas quando houver segundo provedor concreto (já contratado, em avaliação formal ou exigido por região, regulação ou custo) ou dependência crítica com probabilidade de troca estimada e registrada (regra 2). Fora disso, basta a fronteira do fornecedor (regra 5). Porque: neutralidade sem segundo uso é generalidade especulativa e quase sempre erra a forma da interface.
9. **DEVERIA** desenhar a interface a partir do caso de uso do domínio, validando-a com pelo menos dois provedores reais (ou um real e um simulado com semântica do segundo) antes de congelá-la. Porque: interface desenhada sobre um só provedor herda a forma dele.
10. **DEVERIA** modelar recursos diferenciados como capacidades opcionais declaradas (o adaptador informa o que suporta) em vez de reduzir tudo ao mínimo comum. Porque: preserva o valor do fornecedor sem quebrar os demais.
11. **DEVERIA** manter contrato de testes de adaptador (a mesma suíte executada contra cada adaptador) e usar o [sandbox do fornecedor](./07-sandbox-e-testes-de-integracoes-com-terceiros.md) ou simulador. Porque: o contrato de testes é o que mantém os adaptadores intercambiáveis de fato.
12. **DEVERIA** exercitar a saída: testar periodicamente a exportação de dados e, onde houver segundo provedor, deslocar uma fração de tráfego real. Porque: plano de saída nunca testado é suposição.
13. **DEVERIA** limitar o número de provedores ativos ao necessário e tratar cada um como componente a operar (credenciais, quotas, monitoramento, contrato, revisão). Porque: cada provedor adicional multiplica a superfície operacional.
14. **DEVERIA** evitar contratos longos e cláusulas de compromisso mínimo desproporcionais à certeza de uso; quando inevitáveis, incluir cláusulas de assistência na saída e de exportação. Porque: contrato longo é custo de troca financeiro.
15. **EVITAR** abstração universal (uma interface "para qualquer fornecedor") e camadas de portabilidade que apenas trocam a dependência do fornecedor pela dependência da camada. Porque: o custo de manter e entender a camada supera o ganho esperado.
16. **EVITAR** roteamento dinâmico entre provedores sem observabilidade por provedor e sem fixar o provedor na operação. O provedor escolhido **DEVE** ser gravado antes da chamada e não muda enquanto o resultado for desconhecido; a repetição vai ao mesmo provedor com a mesma chave. Porque: cada provedor só deduplica as chaves que ele mesmo recebeu, e a mesma chave enviada a dois provedores executa a operação duas vezes.
17. **EVITAR** perseguir custo de troca zero. Porque: a opção custa mais que a exposição esperada; reduza até o ponto ótimo e pare.
18. **EVITAR** depender de comportamento não documentado do fornecedor. Porque: não há contrato; a troca de versão o quebra sem aviso.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há um único provedor viável, a troca é improvável e o custo de troca é tolerável | Aceite o aprisionamento, isole em adaptador fino, registre a decisão e o gatilho de revisão | Avalie mitigação conforme as linhas abaixo |
| O fornecedor entrega valor único forte e a capacidade é diferencial do negócio | Aceite a dependência, aprofunde o uso, mantenha exportação de dados e plano de saída | Use caminho padronizado e troque com baixo esforço |
| Dois ou mais provedores equivalentes já existem (custo, região, regulação, taxa de sucesso) | Interface substituível validada com ambos, política de roteamento explícita | Fronteira do fornecedor com um adaptador; interface substituível quando surgir o segundo |
| Provedor é commodity com contrato de API quase padronizado e custo de troca baixo | Adaptador mínimo, sem camada própria elaborada | Considere se o produto padronizado vale a dependência |
| Alto custo de troca e pouca utilidade única | Reduza a dependência: mude de fornecedor ou padronize o acesso e extraia dados periodicamente | Mantenha, com monitoramento da probabilidade de troca |
| Recursos diferenciados importam para parte dos casos de uso | Capacidades opcionais declaradas; o domínio consulta o que há | Mínimo comum apenas se os recursos extras forem dispensáveis |
| Dados prendem mais que o código | Priorize exportação completa, identificadores internos e cópia do histórico sob seu controle | Concentre esforço no adaptador |
| Troca em produção | Padrão de [substituição incremental](./15-strangler-fig.md): paralelo, sombra, fração de tráfego, reversão | Troca com janela e congelamento apenas se o volume e a criticidade permitirem |
| Dados precisam migrar | Siga [coexistência e migração](./16-coexistencia-e-migracao-de-dados-do-legado.md) e valide por [reconciliação](./11-reconciliacao-com-sistemas-externos.md) | Reimportação a partir da fonte de verdade interna |
| Critério de roteamento é custo | Roteie por política declarativa e meça; aprofunde em [custo e eficiência](../custo-e-eficiencia/) | Roteie por taxa de sucesso e região primeiro |
| Fornecedor cai ou degrada | Aplique [indisponibilidade de terceiros](./08-indisponibilidade-de-terceiros.md); o segundo provedor é um dos mecanismos | Fila, espera e degradação controlada |

**Critérios técnicos de avaliação de um fornecedor.**

| Eixo | Perguntas |
|---|---|
| Contrato de API | Especificação formal? Versionamento? Prazo e processo de depreciação? Compatibilidade retroativa? |
| Limites | Quotas, taxa, tamanho, concorrência, comportamento ao exceder? |
| Garantias | Disponibilidade medida, latência, consistência, idempotência, ordenação, retenção? |
| Operação | Status público, histórico de incidentes, suporte, canal de escalonamento? |
| Teste | Sandbox fiel? Dados de teste? Simulação de falhas? |
| Observabilidade | Logs, identificadores de correlação, métricas, webhooks com assinatura? |
| Dados | Exportação completa, formato aberto, identificadores estáveis, apagamento, retenção? |
| Segurança e legal | Autenticação, segregação, certificações, localização dos dados, subprocessadores? |
| Saúde do fornecedor | Estabilidade financeira, base de clientes, roteiro, dependência de um único cliente grande? |
| Saída | Cláusula de rescisão, prazo, assistência, custos de egresso? |

> Nota (posição minoritária): parte da literatura de governo e de gestão de risco trata o aprisionamento como algo a evitar em geral e recomenda multi-provedor como padrão. A posição dominante entre arquitetos (adotada aqui) é que multi-provedor por prevenção costuma custar mais que a exposição esperada e anular o benefício de serviços gerenciados; o plano de saída e o baixo acoplamento nos pontos certos bastam na maioria dos casos. Multi-provedor se justifica por requisito concreto: regulação, região, poder de negociação comprovado, risco de continuidade do negócio inaceitável com um só.

## Checklist

**Ao planejar**

- [ ] Capacidade a obter de terceiro descrita em termos do domínio, antes de olhar fornecedores.
- [ ] Critérios de avaliação técnica aplicados a cada candidato, com evidência (documentação, sandbox, prova de conceito).
- [ ] Custo de troca estimado por dimensão (dados, código, processo, contrato, habilidades) e probabilidade de troca estimada.
- [ ] Decisão registrada: aceitar, mitigar ou evitar, com gatilhos de revisão (preço, depreciação, incidentes, mudança de controle do fornecedor).
- [ ] Existe um segundo provedor concreto? Se não, fronteira do fornecedor com um adaptador, sem pretensão de neutralidade.
- [ ] Identificador interno estável definido para cada entidade espelhada no fornecedor.
- [ ] Exportação de dados verificada por teste real, em formato aberto e completo.
- [ ] Plano de saída escrito: o que migra, para onde, em quanto tempo, com que custo.
- [ ] Contrato revisado quanto a prazo, compromisso mínimo, rescisão, propriedade e acesso aos dados.
- [ ] Política de roteamento (se houver) declarada: critério, pesos, desempate, o que fazer em falha.

**Ao revisar**

- [ ] Nenhum tipo, erro, estado ou identificador do fornecedor aparece no domínio.
- [ ] Cada registro de operação guarda provedor, versão de contrato e referência externa.
- [ ] A interface substituível, se existe, foi validada com mais de um provedor real ou com simulação fiel.
- [ ] Recursos diferenciados estão expostos como capacidades opcionais, não perdidos nem vazados.
- [ ] Suíte de contrato roda contra todos os adaptadores.
- [ ] Roteamento tem métricas por provedor (sucesso, latência, custo), e o provedor de cada operação é gravado antes da chamada.
- [ ] Credenciais, quotas e vencimentos de contrato de cada provedor têm responsável e alerta.
- [ ] A saída foi exercitada (exportação ou tráfego parcial) dentro do último período definido.
- [ ] Nenhuma camada de portabilidade existe sem segundo uso real ou probabilidade de troca registrada.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Interface "genérica" desenhada com um único provedor, com métodos que espelham a API dele | Redesenhe a partir do caso de uso; valide com segundo provedor ou simulação |
| Interface reduzida ao mínimo comum e equipes contornando-a com chamadas diretas ao fornecedor | Capacidades opcionais declaradas; adaptador expõe o diferencial de forma controlada |
| Tipos e códigos de erro do fornecedor em entidades, filas, eventos e telas | Traduza na borda; mapeie erros para taxonomia própria |
| Identificador externo como chave primária ou em URLs públicas | Identificador interno estável; externo como atributo mapeado |
| Camada de portabilidade enorme sem segundo provedor após meses | Remova ou reduza a adaptador fino; reintroduza quando houver segundo uso |
| Multi-provedor "por segurança" sem requisito, com dois contratos e metade do tráfego em cada | Meça exposição esperada; mantenha segundo provedor só se justificado |
| Roteamento por custo sem observar taxa de sucesso, gerando falhas que custam mais que a economia | Inclua taxa de sucesso e latência na política; limites e fallback |
| Mesma operação enviada a dois provedores em retentativa, gerando duplicidade | Fixar o provedor na operação antes da chamada; repetir no mesmo provedor com a mesma chave; trocar só com o resultado anterior resolvido como rejeitado ou inexistente (ver [indisponibilidade de terceiros](./08-indisponibilidade-de-terceiros.md), regra 19) |
| Dados históricos só consultáveis pela interface do fornecedor | Cópia própria sob seu controle e ciclo de exportação |
| Plano de saída inexistente ou nunca exercitado | Escreva, estime e exercite por teste periódico |
| Contrato longo com compromisso mínimo assinado por conveniência de preço | Renegocie; inclua cláusulas de saída e egresso razoável |
| Dependência de comportamento não documentado | Substitua por contrato documentado; trate como risco registrado |
| Troca "big bang" de provedor com virada única | Paralelo, sombra, fração de tráfego e reversão |
| Escolha de fornecedor por demonstração comercial, sem prova de conceito técnica | Execute a avaliação por eixos, com sandbox e carga representativa |

## Exemplo agnóstico

**Interface substituível com capacidades opcionais e roteamento por política.** Há dois provedores concretos, por isso a interface é neutra.

```text
// Porta do domínio: vocabulário próprio
interface ServicoDeCobranca {
  capacidades(): Conjunto<Capacidade>   // ex.: PARCELAMENTO, ESTORNO_PARCIAL, TOKENIZACAO
  cobrar(pedido: PedidoDeCobranca): ResultadoDeCobranca
  estornar(refInterna: IdCobranca, valor: Dinheiro): ResultadoDeEstorno
}

PedidoDeCobranca {
  idInterno: IdCobranca            // estável, gerado por nós
  tentativa: Inteiro               // só avança, por atualização condicional, com a anterior REJEITADA ou INEXISTENTE
  valor: Dinheiro
  exigencias: Conjunto<Capacidade>
  regiao: Regiao
}

// Adaptador por provedor: traduz modelo, erros e identificadores
class AdaptadorProvedorA implements ServicoDeCobranca {
  cobrar(p):
    reqA = traduzirParaA(p)
    respA = chamarA(reqA, idempotencia = p.idInterno + ":" + p.tentativa)   // só deduplica dentro de A
    return ResultadoDeCobranca(
      status = mapearStatusA(respA.status),        // taxonomia própria
      erro   = mapearErroA(respA.erro),            // nunca expõe o código bruto
      refExterna = respA.id,                       // atributo, não chave
      provedor = "A", versaoContrato = "2024-03")
}

// Uma linha por tentativa: trocar de provedor cria linha nova, não sobrescreve quem foi acionado antes
tentativa_externa(id_interno, n, provedor, estado, parametros, ref_externa, versao_contrato, criada_em)
  // estado: EM_ANDAMENTO | DESCONHECIDA | CONFIRMADA | REJEITADA | INEXISTENTE
PRIMARY KEY (id_interno, n)
UNIQUE (provedor, ref_externa)
UNIQUE (id_interno) ONDE estado em (EM_ANDAMENTO, DESCONHECIDA, CONFIRMADA)   // no máximo uma em aberto ou paga

// Roteamento por política declarativa
politica = [
  { quando: regiao == X,                 usar: "A" },            // regra regulatória
  { quando: exigencias ⊆ caps("A"),     preferir: menorCusto(["A","B"]), 
    com_limite: taxaSucesso(janela=15min) >= 0.97 },
  { senao: "B" }
]

function executar(pedido):
  cand = candidatosQueSuportam(pedido.exigencias)    // capacidades opcionais
  prov = escolher(politica, cand, saude = metricasPorProvedor())
  // confirmado antes da chamada; conflito em qualquer uma das chaves únicas = não criou
  criou = inserirSeAusente tentativa_externa(pedido.idInterno, pedido.tentativa, prov,
                                             estado = EM_ANDAMENTO, parametros = congelar(pedido))
  se não criou: return estadoAtual(pedido.idInterno) // repetição: não escolhe de novo nem chama
  res = prov.cobrar(pedido)                          // tempo esgotado ou erro interno -> DESCONHECIDA
  registrar(pedido.idInterno, pedido.tentativa, res) // só altera linha EM_ANDAMENTO ou DESCONHECIDA
  return res
```

Percurso sob falha:

- Tempo esgotado em A, com a saúde de A piorando: a linha fica `DESCONHECIDA` com `provedor = A`. A repetição do pedido devolve o estado e não chega a B. A rotina de resolução repete ou consulta só em A (ver [consumo de APIs de terceiros](./06-consumo-de-apis-de-terceiros.md)).
- Queda antes ou depois da chamada: a linha `EM_ANDAMENTO` já nomeia o provedor, e a mesma rotina a resolve.
- Duas execuções simultâneas: uma insere e chama; a outra recebe conflito, mesmo que tenha escolhido outro provedor.
- A recusou, ou comprovadamente não recebeu o pedido (conexão recusada, disjuntor aberto): a linha vira `REJEITADA` ou `INEXISTENTE`, e só então a tentativa seguinte pode ir a B.

**Troca em produção (esqueleto).**

```text
1. Contrato de testes passa contra o novo adaptador (sandbox).
2. Sombra: duplica leituras ou envia operações sem efeito; compara resultados.
3. Fração do tráfego (1%, 10%, 50%) com política de roteamento e métricas por provedor.
4. Reconcilia com o fornecedor antigo e o novo (ver reconciliação).
5. Migra dados e referências externas; mantém idInterno inalterado.
6. 100% no novo; antigo em leitura por período de retenção; revoga credenciais ao final.
7. Reversão disponível em cada etapa por configuração, sem deploy.
```

## Referências

**Livros**

- Gregor Hohpe, *Cloud Strategy*, cap. 21 ("Don't Get Locked Up Into Avoiding Lock-In") e cap. 18 ("Multicloud: You've Got Options") — https://leanpub.com/cloudstrategy — embasa: dimensões de aprisionamento, custo de troca como opção, tradeoffs de multi-provedor (página oficial do livro aberta com sumário e descrição; o texto do capítulo não foi aberto: citado por conhecimento consolidado, confirmado pelo artigo de mesma autoria abaixo)

**Artigos/papers**

- Richard Seroter, "Avoiding lock-in and managing switching costs" (InfoQ) — https://www.infoq.com/articles/avoiding-lockin-switching-costs — embasa: dimensões financeira, de consumo, de dados e lógica e de ecossistema; abstração desloca o aprisionamento; quando aceitar e quando pagar o custo de troca

**Blogs**

- Gregor Hohpe, "Don't get locked up into avoiding lock-in" (martinfowler.com) — https://www.martinfowler.com/articles/oss-lockin.html — embasa: custo de troca × probabilidade, custo de evitar (esforço, despesa, subutilização, complexidade, novo aprisionamento), oito dimensões (fornecedor, produto, versão, arquitetura, plataforma, habilidades, legal e mental), quadrantes de utilidade única × custo de troca, cautela com multi-provedor, "não mire custo de troca zero"
- Gregor Hohpe, página de resumo do mesmo tema (architectelevator.com) — https://architectelevator.com/architecture/cloud-oss-lockin — embasa: software aberto não elimina aprisionamento; minimizar custo de troca raramente é a escolha mais econômica

**Sites/guias de referência**

- UK Government, "Managing technical lock-in in the cloud" — https://www.gov.uk/guidance/managing-technical-lock-in-in-the-cloud — embasa: plano de saída com custo e prazo, valor × portabilidade, portabilidade de dados e formatos abertos, componentes desacoplados, testar a prontidão de troca, posição de que o aprisionamento deve em geral ser evitado (posição minoritária registrada na nota)
