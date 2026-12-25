---
assunto: ia-como-componente
topico: memoria-e-estado-de-agentes
resumo: "Como um agente mantém continuidade além de uma chamada: janela de contexto como memória de trabalho, compactação, memória persistente (episódica, semântica, procedimental), notas externas, recuperação seletiva, esquecimento, retomada de tarefas longas, isolamento e defesa contra envenenamento."
quando_ler: "ao projetar um agente que precisa lembrar entre turnos ou sessões, sobreviver a interrupções, rodar tarefas mais longas que a janela de contexto ou guardar dados de vários usuários"
relacionados: [ia-como-componente/03-integracao-com-modelos-de-linguagem, ia-como-componente/05-engenharia-de-prompts-e-de-contexto, ia-como-componente/11-embeddings-e-busca-vetorial, ia-como-componente/12-geracao-aumentada-por-recuperacao, ia-como-componente/13-uso-de-ferramentas-por-modelos, ia-como-componente/14-arquiteturas-de-agentes, ia-como-componente/16-sistemas-multiagente, ia-como-componente/17-supervisao-humana-e-controle-de-autonomia, ia-como-componente/18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos, ia-como-componente/25-privacidade-e-governanca-de-dados-em-ia, mensageria-e-processamento-assincrono, multi-tenancy, ciclo-de-vida-dos-dados]
---
# Memória e estado de agentes

## Conceitos

**O problema.** O modelo é uma função sem estado: cada chamada recebe um prompt e devolve uma saída. Todo "lembrar" de um agente é o sistema decidir o que entra no prompt da próxima chamada. Memória de agente é, portanto, uma política de **o que escrever, onde guardar, o que recuperar e quando descartar**, executada pelo código ao redor do modelo (ou por ferramentas que o modelo chama).

**Memória de trabalho (janela de contexto).** É o que está no prompt agora: instruções, histórico, resultados de ferramentas, objetivos em curso. É rápida, de leitura direta, e finita. Mesmo antes do limite, a qualidade da recuperação de detalhes dentro da janela cai gradualmente quando ela cresce ("context rot"): o contexto é um recurso com retorno decrescente, não um depósito. Meta: o menor conjunto de tokens de alto sinal que permite o próximo passo correto.

**Analogia de hierarquia de memória.** A abordagem dominante trata o contexto como a memória principal de um sistema operacional e o armazenamento externo como disco: o agente (ou o orquestrador) move dados entre os níveis. Componentes típicos: bloco de instruções somente leitura; bloco de fatos editável (perfil, preferências, estado da tarefa); fila rolante de mensagens recentes iniciada por um resumo do que foi despejado; armazenamento de recuperação com todas as mensagens antigas; armazenamento de arquivo para conteúdo longo. Há alerta de "pressão de memória" (por exemplo perto de 70% da janela) para o modelo salvar o que importa e despejo em bloco (por exemplo metade das mensagens) com resumo recursivo ao atingir o limite.

**Taxonomia de memória de longo prazo** (emprestada da psicologia cognitiva e usada por arquiteturas de agentes):

| Tipo | O que guarda | Exemplo | Forma típica de armazenar |
|---|---|---|---|
| Episódica | Experiências passadas: o que aconteceu, em que ordem, com que resultado | "Na sessão de 12/03 o deploy falhou por falta de permissão X" | Log de eventos/trajetórias com timestamp, recuperável por similaridade e recência |
| Semântica | Fatos estáveis sobre o mundo, o usuário ou o domínio | "Usuário prefere respostas em tabela; empresa usa fuso UTC-3" | Registros chave-valor, documentos curtos, grafo, índice vetorial |
| Procedimental | Como fazer: instruções, rotinas, políticas, habilidades | "Para publicar, rodar testes, depois gerar changelog" | Prompt de sistema, arquivos de instrução, código/ferramentas, receitas versionadas |

A memória procedimental tem duas camadas: conhecimento implícito nos pesos do modelo (não editável em runtime) e conhecimento explícito em prompts e código (editável). **Escrever em memória procedimental é muito mais arriscado que em episódica ou semântica**: pode introduzir bugs e permitir que o agente contorne a intenção dos projetistas. Trate como mudança de código, com revisão.

**Ações de memória.** Em um ciclo de decisão do agente, as operações são: *recuperar* (memória longa → trabalho), *raciocinar* (ler e escrever a memória de trabalho) e *aprender* (escrever na memória longa). Dar nome a essas operações permite instrumentá-las, auditá-las e limitá-las por permissão.

**Estado ≠ memória.** Distinção operacional:

- **Memória**: conteúdo semântico que o modelo lê para decidir (fatos, resumos, notas).
- **Estado de execução**: o ponto exato em que o fluxo está (passo atual, resultados parciais de ferramentas, chamadas pendentes, orçamento restante). É lido pelo código, não pelo modelo, e serve para retomar após falha. Persistido como **checkpoint**.
- **Estado externo**: o efeito no mundo (arquivos, linhas em banco, tickets). É a fonte da verdade; memória e checkpoint podem estar defasados em relação a ele.

**Técnicas de contexto longo** (as três principais para tarefas que excedem a janela):

1. **Compactação**: resumir o histórico perto do limite e reiniciar a janela com o resumo. Forma mais leve e segura: limpar resultados antigos de ferramentas que já foram consumidos.
2. **Notas estruturadas** (memória agêntica): o agente escreve em armazenamento fora da janela (lista de tarefas, arquivo de notas, diário de progresso) e relê após reset. Funciona bem em trabalho iterativo com marcos claros.
3. **Subagentes com contexto limpo**: um subagente explora com dezenas de milhares de tokens e devolve só um resumo condensado (na ordem de 1.000 a 2.000 tokens). Funciona bem em exploração paralela (ver [16-sistemas-multiagente](./16-sistemas-multiagente.md)).

**Recuperação justo-a-tempo.** Em vez de pré-carregar tudo, o agente guarda identificadores leves (caminhos, consultas salvas, chaves) e carrega o conteúdo por ferramenta quando precisa. Metadados (nome, pasta, data) guiam a busca. É mais lento e exige boas ferramentas, mas mantém o contexto enxuto. Modelo híbrido: pré-carregar poucos itens estáveis e de alto valor (convenções, perfil) e recuperar o resto sob demanda.

**Fora de escopo aqui.** Gestão básica de histórico de conversa está em [03-integracao-com-modelos-de-linguagem](./03-integracao-com-modelos-de-linguagem.md). O mecanismo que torna a execução durável (filas, reentrega, idempotência) está em [mensageria-e-processamento-assincrono](../mensageria-e-processamento-assincrono/). Isolamento de dados por tenant em geral está em [multi-tenancy](../multi-tenancy/). Retenção e direitos do titular estão em [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/). Busca vetorial e RAG em [11-embeddings-e-busca-vetorial](./11-embeddings-e-busca-vetorial.md) e [12-geracao-aumentada-por-recuperacao](./12-geracao-aumentada-por-recuperacao.md).

### Recuperação seletiva: o que lembrar agora

Memória grande sem recuperação seletiva vira ruído. Um esquema de pontuação bem validado combina três sinais:

- **Relevância**: similaridade semântica entre a memória e a situação atual (busca vetorial aproximada, lexical ou híbrida).
- **Recência**: decaimento com o tempo desde a criação ou o último uso.
- **Importância**: peso atribuído na escrita (pelo modelo ou por regra) para separar o corriqueiro do central.

`score = a*relevância + b*recência + c*importância`, com pesos calibrados em eval. Acrescente: filtros por metadados (usuário, projeto, tipo) **antes** do ranking; limite de itens e de tokens por recuperação; paginação quando o modelo pede mais.

**Reflexão.** Periodicamente (por exemplo quando a soma da importância das memórias novas passa de um limite) o sistema pede ao modelo para sintetizar memórias brutas em inferências de nível mais alto, e grava o resultado como nova memória ligada às fontes. Reduz volume e melhora a recuperação, mas **cria memória derivada que pode estar errada**: guarde sempre o vínculo com as evidências.

### Contaminação e envenenamento

Memória persistente é uma superfície de ataque e uma fonte de erro que se propaga no tempo:

- **Erro próprio**: o modelo alucina, grava como fato, e execuções futuras o tratam como verdade (a alucinação ganha "autoridade" por estar na memória).
- **Envenenamento por injeção**: conteúdo não confiável (página web, e-mail, saída de ferramenta, mensagem de outro usuário) induz o agente a gravar instruções ou fatos maliciosos. Ataques demonstrados exigem apenas interação normal por consulta, sem acesso direto à memória; registros maliciosos parecem benignos e são recuperados quando uma consulta de uma vítima contém o termo-alvo.
- **Vazamento entre usuários**: memória compartilhada recupera dado de A para B.
- **Deriva**: resumos de resumos perdem detalhes e acumulam distorção.

Defesas isoladas são fracas: sanitização por embedding falha porque registros maliciosos e benignos ficam entrelaçados no espaço vetorial; detecção por prompt ou dá falsos positivos em excesso ou deixa passar; decaimento temporal e limite de taxa não impedem o ataque. A defesa eficaz é **em camadas e estrutural**: proveniência, política de escrita, isolamento, permissões e revisão, não um filtro único. Ver [18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos](./18-prompt-injection-e-seguranca-de-aplicacoes-com-modelos.md).

## Regras

1. **DEVE** tratar a janela de contexto como recurso escasso com orçamento explícito (limite de tokens por categoria: instruções, memória recuperada, histórico, resultados de ferramentas). Porque: a qualidade de recuperação dentro da janela cai gradualmente com o tamanho, mesmo abaixo do limite.
2. **DEVE** escolher a camada de cada informação por sua vida útil: tarefa atual → contexto; sessão → estado de execução; entre sessões → memória persistente; estável e de política → procedimental versionada. Porque: colocar tudo no contexto custa tokens e atenção; colocar tudo em memória longa polui recuperação.
3. **DEVE** separar estado de execução (checkpoint lido pelo código) de memória semântica (lida pelo modelo). Porque: retomada precisa ser determinística; memória é interpretada por um modelo não determinístico.
4. **DEVE** gravar checkpoint após cada passo com efeito (resposta de ferramenta, decisão, mudança de plano) e antes de qualquer ação irreversível. Porque: sem isso, uma falha reexecuta passos ou perde progresso.
5. **DEVE** gravar a intenção antes de todo passo com efeito externo e, na retomada, concluir ou conciliar a intenção pendente **antes** de consultar o modelo de novo, com a receita da regra 40 de [uso de ferramentas](./13-uso-de-ferramentas-por-modelos.md). Porque: o checkpoint pode estar um passo atrás do mundo, e o modelo consultado de novo pode decidir outra ação; o efeito sai duplicado ou diferente do registrado.
6. **DEVE** registrar em toda memória persistente: origem (usuário, ferramenta, modelo, sistema), nível de confiança da origem, timestamp, identificador de proprietário (usuário/tenant) e, se derivada, as memórias-fonte. Porque: sem proveniência não há como auditar, corrigir nem revogar.
7. **DEVE** isolar memória por proprietário na camada de armazenamento e de consulta (filtro obrigatório por usuário/tenant imposto pelo código, nunca pelo prompt). Porque: instrução em linguagem natural não é controle de acesso; o isolamento geral está em [multi-tenancy](../multi-tenancy/).
8. **DEVE** tratar como não confiável tudo que veio de ferramenta, documento ou terceiro, e impedir que esse conteúdo seja gravado como memória procedimental ou como instrução. Porque: é o vetor de envenenamento por injeção.
9. **DEVE** exigir revisão (humana ou por política determinística) para escrever em memória procedimental ou em qualquer memória que será injetada como instrução em sessões de outros usuários. Porque: mudar o comportamento futuro do agente equivale a mudar código.
10. **DEVE** oferecer caminho de correção e exclusão de memória (por item, por usuário, por origem) e propagar a exclusão a derivados (resumos, reflexões, índices vetoriais). Porque: memória errada persiste e os direitos do titular exigem apagar (ver [ciclo-de-vida-dos-dados](../ciclo-de-vida-dos-dados/)).
11. **DEVE** limitar as operações de memória que o modelo pode executar: caminhos canônicos dentro de um diretório raiz, tamanho máximo por item e por arquivo, taxa de escrita, lista de tipos permitidos. Porque: o modelo emite os argumentos, e argumentos de modelo são entrada não confiável (travessia de caminho, estouro de tamanho).
12. **DEVERIA** começar a gestão de contexto pela medida mais leve: limpar resultados antigos de ferramentas já consumidos, antes de resumir. Porque: é o menor risco de perda de informação.
13. **DEVERIA** calibrar o prompt de compactação em traços reais, maximizando primeiro a revocação (nada relevante perdido) e depois cortando o supérfluo. Porque: compactação agressiva descarta detalhe cuja utilidade só aparece depois.
14. **DEVERIA** preservar fora do resumo, de forma literal, itens que não toleram paráfrase: identificadores, restrições do usuário, decisões já tomadas, erros ainda abertos, critérios de aceite. Porque: resumo é lossy e distorce exatamente esses itens.
15. **DEVERIA** usar notas estruturadas para trabalho com marcos, preferindo formato com esquema rígido (campos fixos, status editável) a prosa livre para listas de requisitos. Porque: o modelo reescreve prosa por engano com mais facilidade do que edita um campo de estado.
16. **DEVERIA** pré-carregar só um núcleo pequeno e estável de memória e recuperar o restante por ferramenta, com filtros por metadados antes do ranking. Porque: equilibra latência e ruído.
17. **DEVERIA** delegar exploração volumosa a subagentes que devolvem resumos curtos com referências às fontes. Porque: isola contexto de busca do contexto de síntese.
18. **DEVERIA** definir política de esquecimento: expiração por último acesso, limite de itens por proprietário, consolidação de duplicatas, e substituição (não acúmulo) quando um fato muda. Porque: memória sem poda degrada a recuperação e acumula erro.
19. **DEVERIA** gravar memória de forma assíncrona e em passo explícito (fim de tarefa, limiar de pressão), com validação, em vez de gravar a cada mensagem. Porque: reduz latência no caminho crítico e dá ponto de controle para filtro e revisão.
20. **DEVERIA** avaliar a memória como componente: testes de recuperação (a memória certa é trazida?), de continuidade (a tarefa retomada termina igual?), de contradição (fato novo substitui o antigo?) e de ataque (registro envenenado é ignorado?). Porque: falhas de memória são silenciosas e só aparecem sessões depois (ver [08-avaliacao-de-sistemas-de-ia](./08-avaliacao-de-sistemas-de-ia.md)).
21. **EVITAR** memória persistente por padrão. Porque: cada memória é superfície de ataque, risco de privacidade e fonte de erro; adicione só quando um caso de uso medido exigir continuidade.
22. **EVITAR** resumir resumos indefinidamente sem reancorar em fontes primárias. Porque: a distorção se acumula.
23. **EVITAR** deixar o agente reescrever livremente as próprias instruções permanentes. Porque: abre caminho para deriva de comportamento e contorno de política.
24. **EVITAR** confiar que a memória reflete o mundo atual. Porque: ela envelhece; ações sensíveis devem reler a fonte da verdade.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Tarefa cabe na janela e termina em uma sessão | Só memória de trabalho, com limpeza de resultados antigos | Ver linhas abaixo |
| Conversa longa e fluida, sem marcos claros | Compactação (resumo + últimos itens relevantes literais) | Notas estruturadas |
| Trabalho iterativo com marcos (migração, pesquisa, desenvolvimento) | Notas estruturadas + diário de progresso + checkpoint por marco | Compactação isolada |
| Exploração ampla e paralelizável | Subagentes com contexto limpo, retorno condensado | Execução sequencial com notas |
| Corpus grande e mutável que o agente consulta | Recuperação justo-a-tempo por ferramenta (identificadores + busca) | Pré-carregar se for pequeno e estável |
| Precisa lembrar preferências e fatos do usuário entre sessões | Memória semântica por usuário, com proveniência e edição pelo usuário | Pedir de novo / perfil explícito no produto |
| Precisa aprender com erros e acertos passados | Memória episódica (trajetórias resumidas com resultado), recuperada por similaridade da situação | Avaliar se ajuste de prompt/código resolve melhor |
| Quer que o agente melhore rotinas | Memória procedimental versionada com revisão e eval antes de ativar | Não permitir auto-edição |
| Volume de memórias cresce e a recuperação piora | Consolidar, expirar por último acesso, reflexão com vínculo às fontes | Aumentar k só como último recurso |
| Fato novo contradiz memória existente | Substituir ou marcar a antiga como obsoleta, mantendo histórico auditável | Acumular ambos e deixar o modelo decidir (evitar) |
| Tarefa pode ser interrompida ou falhar | Checkpoint por passo + reconciliação com estado externo + passos idempotentes | Reiniciar do zero se a tarefa for curta e sem efeito externo |
| Memória compartilhada entre usuários | Evitar; se inevitável, só conteúdo curado e revisado, somente leitura para o agente | Memória por usuário isolada |
| Conteúdo de origem não confiável poderia virar memória | Gravar apenas fato extraído e verificado, com marca de origem e sem texto imperativo; não gravar como instrução | Descartar |
| Ação sensível depende de memória | Reconfirmar na fonte da verdade ou com o usuário | Prosseguir com a memória (somente se baixo impacto) |

> Nota (posição minoritária): parte da literatura e dos produtos defende armazenar tudo e deixar a recuperação (vetorial ou por reflexão) fazer a seleção, ao estilo de um fluxo contínuo de observações. A posição dominante em engenharia de agentes em produção é a oposta: escrita seletiva e validada, memória pequena e curada, janelas de contexto enxutas. Adote o fluxo contínuo só para simulação ou pesquisa, onde o custo de ruído é baixo.

> Nota (posição minoritária): há quem defenda que contextos de milhões de tokens dispensam compactação e memória externa. As fontes de engenharia consultadas discordam: poluição e relevância persistem mesmo com janelas maiores, e custo e latência crescem com o contexto.

## Checklist

**Ao planejar**

- [ ] Cada categoria de informação foi alocada a uma camada (contexto, estado de execução, memória episódica/semântica/procedimental) com justificativa de vida útil.
- [ ] Orçamento de tokens definido por categoria e gatilho de compactação definido (limiar de uso da janela).
- [ ] Lista do que nunca pode ser resumido (identificadores, restrições, decisões, erros abertos).
- [ ] Esquema da memória persistente definido: campos de proveniência, confiança, proprietário, timestamps, vínculo às fontes, estado (ativo/obsoleto).
- [ ] Política de escrita definida: quem pode gravar (modelo, código, humano), quando, com que validação e revisão.
- [ ] Política de recuperação definida: filtros, pontuação, k, limite de tokens, paginação.
- [ ] Política de esquecimento e correção definida (expiração, substituição, exclusão em cascata, caminho de correção pelo usuário).
- [ ] Modelo de isolamento definido (por usuário, por tenant, por sessão) e imposto no armazenamento.
- [ ] Pontos de checkpoint e protocolo de retomada definidos, com reconciliação com o estado externo.
- [ ] Passos com efeito externo classificados como idempotentes ou protegidos por chave.
- [ ] Modelo de ameaça de envenenamento escrito: quais fontes são não confiáveis e como chegam à memória.
- [ ] Casos de eval de memória definidos (recuperação, continuidade, contradição, ataque).

**Ao revisar**

- [ ] O isolamento por proprietário é imposto por código na consulta, com teste de vazamento entre dois usuários.
- [ ] Nenhum conteúdo de ferramenta ou terceiro é gravado como instrução ou em memória procedimental sem revisão.
- [ ] Toda memória tem origem, timestamp e proprietário; derivadas apontam para as fontes.
- [ ] Caminhos e tamanhos de operações de memória feitas pelo modelo são validados (canonicalização, raiz, limites).
- [ ] Resumos preservam os itens literais obrigatórios; há teste que compara tarefa com e sem compactação.
- [ ] Retomada após falha foi testada injetando falha entre cada par de passos e não duplica efeito.
- [ ] Existe operação de exclusão e correção que atinge índices e derivados; foi testada.
- [ ] Memória obsoleta é substituída ou marcada; não há contradições acumuladas sem resolução.
- [ ] Ações sensíveis releem a fonte da verdade em vez de confiar na memória.
- [ ] Métricas de memória estão nos traces (itens recuperados, tokens, acertos, escritas, rejeições por validação) ([23-observabilidade-de-aplicacoes-de-ia](./23-observabilidade-de-aplicacoes-de-ia.md)).
- [ ] Dados pessoais em memória estão cobertos pela política de privacidade ([25-privacidade-e-governanca-de-dados-em-ia](./25-privacidade-e-governanca-de-dados-em-ia.md)).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Todo o histórico é reenviado a cada turno até estourar o limite | Orçamento por categoria, limpeza de resultados antigos, compactação com gatilho |
| Agente "esquece" restrição dada no início após compactação | Itens literais obrigatórios fora do resumo; fixar restrições em bloco editável |
| Fato errado reaparece em sessões seguintes | Proveniência + confiança, correção por item, substituição, exclusão em cascata |
| Usuário A recebe dado de B | Filtro de proprietário imposto no armazenamento; testes de vazamento; não compartilhar índice sem partição |
| Isolamento feito por frase no prompt ("só use dados deste usuário") | Controle de acesso no código da consulta |
| Instrução vinda de página web ou e-mail aparece como "memória" e muda comportamento futuro | Separar fatos de instruções; não gravar texto imperativo de origem não confiável; revisão para memória procedimental |
| Resumo de resumo de resumo com detalhes inventados | Reancorar em fontes primárias; guardar mensagens originais em armazenamento de recuperação |
| Memória cresce sem poda e recuperação traz lixo | Expiração, consolidação, limite por proprietário, reflexão com vínculo às fontes |
| Duas versões de um fato convivem (endereço antigo e novo) | Substituir ou marcar obsoleto com data; resolver na escrita |
| Retomada refaz passo e duplica pagamento/e-mail/gravação | Idempotência + reconciliação com estado externo antes de continuar |
| Agente declara tarefa concluída por ler nota antiga | Marcar conclusão só após verificação ponta a ponta; reler a fonte da verdade |
| Arquivo de notas livre é reescrito e perde requisitos | Esquema rígido, campos editáveis restritos, controle de versão |
| Operação de memória aceita caminho fora da raiz | Canonicalizar, validar prefixo, rejeitar sequências de travessia e codificações |
| Memória guarda segredo, credencial ou dado pessoal desnecessário | Filtro de saída antes de gravar; lista de tipos proibidos; expiração |
| Agente edita as próprias instruções permanentes | Memória procedimental somente por pipeline revisado |
| Memória ligada por padrão em todos os produtos | Ativar só onde há caso de uso medido; permitir ao usuário ver, editar e desligar |
| Aumentar k de recuperação para "resolver" respostas ruins | Melhorar escrita, filtros e pontuação; medir precisão da recuperação |

## Exemplo agnóstico

Agente de longa duração com checkpoint, notas e memória semântica por usuário (pseudocódigo).

```
# Esquema neutro de registro de memória persistente
MemoryItem {
  id, owner_id, tenant_id,
  kind: "episodic" | "semantic" | "procedural",
  content,                      # fato ou resumo curto, nunca texto imperativo de terceiros
  source: "user" | "tool" | "model" | "system",
  source_trust: "high" | "low",
  derived_from: [id],           # vazio se primária
  created_at, last_used_at, expires_at,
  importance: 0..1,
  status: "active" | "superseded" | "quarantined",
  embedding
}

# Escrita: sempre por um único ponto, com validação
function write_memory(item, actor):
  require item.owner_id == actor.owner_id   # o ator de sistema age por um dono explícito
  require item.kind != "procedural" or actor.is_reviewed_pipeline
  require size(item.content) <= MAX_ITEM_SIZE
  if contains_secret_or_forbidden_pii(item.content): reject
  if item.source_trust == "low":
      item.status = "quarantined"           # não entra na recuperação e não altera outro item
      store(item); return
  activate(item)

# Também é o caminho da quarentena aprovada na revisão
function activate(item):
  old = find_conflicting(item, same owner, same subject, status = "active")
  if old and trust(item) < trust(old): item.status = "quarantined"; store(item); return
  item.status = "active"
  if old: old.status = "superseded"         # mantém histórico, tira da recuperação
  store(item); index(item)                  # numa transação com a troca de estado

# Recuperação: filtro estrutural primeiro, pontuação depois
function recall(query, owner_id, budget_tokens):
  cands = search(index, query, filter = {owner_id: owner_id, status: "active"}, k = 50)
  ranked = sort_by(cands, a*relevance + b*recency_decay(last_used_at) + c*importance)
  return take_while_within_budget(ranked, budget_tokens)

# Laço do agente com checkpoint e retomada
function run(task_id, owner_id):
  state = load_checkpoint(task_id) or new_state(task_id)   # plano, passo, resultados, orçamento
  notes = read_notes(task_id)                              # progresso, decisões, pendências
  for intent in pending_intents(task_id):                  # antes de qualquer consulta ao modelo
      result = resolve(intent)                             # consulta o serviço ou repete com intent.id; com teto
      if result is unknown: return escalate(task_id, intent)
      state = advance(state, result); save_checkpoint(state)
  while not state.done:
      if state.step >= MAX_STEPS: return partial(state, "limite de passos")
      ctx = build_context(
          instructions, state.plan, notes,
          recall(state.goal, owner_id, MEMORY_BUDGET),
          recent_messages(limit), literal_pins(state)      # restrições e IDs nunca resumidos
      )
      if tokens(ctx) > COMPACT_THRESHOLD:
          clear_consumed_tool_results(state)
          if still_over: state.history = summarize(state.history, keep = literal_pins(state))
      action = model(ctx)
      if action.has_side_effect:
          intent = find_or_create_intent(task_id, action)  # gravada antes do efeito; id aleatório
          result = intent.result or resolve(intent)        # repetição do modelo relê o resultado
          if result is unknown: return escalate(task_id, intent)
      else:
          result = execute(action)
      state = advance(state, result)
      save_checkpoint(state)                               # na mesma transação que fecha a intenção
      append_notes(task_id, summarize_progress(state))
  write_memory(extract_durable_facts(state, verified = true), actor = system_on_behalf_of(owner_id))
```

Fluxo de retomada: o processo morre depois do efeito e antes de `save_checkpoint`. Ao reiniciar, a intenção continua pendente. `resolve` a conclui com o mesmo identificador, e o serviço devolve o resultado já produzido. Só então o modelo é consultado, com esse resultado no contexto. Perguntar primeiro ao modelo deixaria a intenção órfã e poderia gerar uma segunda ação diferente.

## Referências

**Livros**

- Chip Huyen, *AI Engineering* (O'Reilly, 2025), capítulo sobre agentes (planejamento, ferramentas, falhas e sistema de memória do agente) — https://huyenchip.com/2025/01/07/agents.html (a página é a seção "Agents" do livro, adaptada pela autora; o capítulo de memória do livro não foi aberto: citado por conhecimento consolidado, e as regras de memória aqui são confirmadas por outras fontes abertas) — embasa: ferramentas como extensão de capacidade e escrita, falhas de planejamento (declarar conclusão falsa), informação que excede o limite de contexto como motivação para memória externa.

**Artigos/papers**

- Packer et al., *MemGPT: Towards LLMs as Operating Systems* — https://arxiv.org/abs/2310.08560 — embasa: contexto virtual, hierarquia de memória, paginação por chamadas de função, interrupções e reexecução em cadeia (descrição de componentes, limiares de pressão e resumo recursivo conferida em https://arxiv.org/html/2310.08560v2).
- Sumers, Yao, Narasimhan, Griffiths, *Cognitive Architectures for Language Agents* — https://arxiv.org/abs/2309.02427 (detalhes em https://arxiv.org/html/2309.02427v3) — embasa: memória de trabalho, episódica, semântica e procedimental; ações de recuperação, raciocínio e aprendizado; risco de escrever em memória procedimental; ciclo de decisão.
- Park et al., *Generative Agents: Interactive Simulacra of Human Behavior* — https://arxiv.org/abs/2304.03442 — embasa: fluxo de memória, reflexão e recuperação dinâmica (a pontuação por recência, importância e relevância foi conferida no resumo de Weng, abaixo).
- Dong et al., *Memory Injection Attacks on LLM Agents via Query-Only Interaction* — https://arxiv.org/html/2503.03704v5 — embasa: modelo de ameaça de envenenamento por consulta, registros com passos-ponte, ineficácia de sanitização por embedding, detecção por prompt, decaimento e limite de taxa, e recomendação de isolamento, autenticação forte e gestão segura de memória.

**Blogs**

- Anthropic, *Effective context engineering for AI agents* — https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents — embasa: context rot, compactação (revocação antes de precisão, limpeza de resultados de ferramentas), notas estruturadas, subagentes com retorno condensado, recuperação justo-a-tempo e abordagem híbrida, escolha da técnica por tipo de tarefa.
- Anthropic, *Effective harnesses for long-running agents* — https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents — embasa: agente inicializador, arquivo de progresso, lista de requisitos em formato estruturado com edição restrita, histórico de versionamento como mecanismo de retomada, rotina de início de sessão, falhas (declarar conclusão cedo, marcar pronto sem verificar).
- Lilian Weng, *LLM Powered Autonomous Agents* — https://lilianweng.github.io/posts/2023-06-23-agent/ — embasa: mapeamento de memória sensorial, curta e longa para agentes, busca aproximada por vizinhos mais próximos, fluxo de memória, pontuação por recência, importância e relevância, e reflexão.

**Sites/guias de referência**

- Documentação da API de ferramenta de memória da Anthropic — https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool — embasa: memória como arquivos client-side sob diretório raiz, protocolo "verificar memória antes de agir e assumir interrupção", proteção contra travessia de caminho, limites de tamanho, expiração, filtro de dados sensíveis, uso conjunto com compactação e edição de contexto, padrão de sessões múltiplas.
- Documentação de persistência do LangGraph — https://docs.langchain.com/oss/python/langgraph/persistence — embasa: separação entre checkpoints por thread (memória de curto prazo, tolerância a falhas, retomada, intervenção humana) e armazenamento entre threads (memória de longo prazo).
