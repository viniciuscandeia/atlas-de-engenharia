---
assunto: ciclo-de-vida-dos-dados
topico: dados-de-producao-fora-de-producao
resumo: "Como tratar cópias de dado de produção em homologação, desenvolvimento, suporte, analítica e máquinas pessoais: quando copiar, como sanitizar e fazer subconjuntos íntegros, quando usar dados sintéticos, como controlar extrações avulsas e como fazer inventário, prazo de vida e exclusões alcançarem essas cópias."
quando_ler: "ao criar ou atualizar uma base de homologação ou desenvolvimento a partir de produção, ao conceder acesso a dados reais para depuração ou suporte, ao decidir entre cópia sanitizada e dado sintético, ao tratar planilhas e despejos locais, ou ao fechar o fluxo de exclusão de dados pessoais"
relacionados: [ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados, ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados, ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/04-retencao-legal-e-suspensao-de-descarte, ciclo-de-vida-dos-dados/06-expurgo-e-expiracao-em-escala, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/09-auditoria-de-dados, ciclo-de-vida-dos-dados/10-estrategia-de-backup, ciclo-de-vida-dos-dados/12-anonimizacao, ciclo-de-vida-dos-dados/13-pseudonimizacao-tokenizacao-e-mascaramento, ciclo-de-vida-dos-dados/15-direitos-do-titular, banco-de-dados/04-chaves-e-integridade-referencial, testes-e-qualidade, infraestrutura-e-runtime, seguranca-por-design, componentes-comuns-de-produto, engenharia-de-dados-e-analitica]
---
# Dados de produção fora de produção

## Conceitos

**O problema.** Produção costuma ter controle de acesso, monitoramento, criptografia, retenção e rotina de exclusão. A cópia que sai dela perde tudo isso por padrão: ambientes de homologação, desenvolvimento, treino de modelos, planilhas, despejos em máquinas pessoais e anexos de chamados não têm dono, prazo nem inventário. A cópia vira um sistema de registro clandestino: contém dado real, não recebe as exclusões de produção e sobrevive por anos. Ambientes "temporários" raramente são temporários. A cópia é a principal fonte de vazamento evitável do ciclo de vida, porque a exposição é decisão de engenharia, não acidente.

**Cópia é tratamento.** Copiar dado pessoal para teste é um novo tratamento, com finalidade própria (testar) que precisa ser compatível com a finalidade original, base legal, minimização, prazo e registro. Reguladores e guias de órgãos públicos tratam o uso de dado real em teste como prática a evitar; quando inevitável, exige justificativa registrada e controles. Se o dado de teste for tratado com menos cuidado que o de produção, o risco de vazamento cresce sem ganho proporcional.

**Espectro de opções**, do mais ao menos arriscado:

| Opção | Contém dado real? | Fidelidade | Custo de produzir | Risco residual |
|---|---|---|---|---|
| Dado fabricado à mão ou por gerador de regras | Não | Baixa a média | Médio (projetar cenários) | Mínimo |
| Dado sintético derivado de estatísticas ou de modelo treinado em produção | Não diretamente | Média a alta | Alto | Vazamento de registros raros se o gerador memoriza |
| Cópia sanitizada (campos sensíveis anonimizados ou substituídos) | Resíduo possível | Alta | Médio a alto | Reidentificação por quase-identificadores e por texto livre |
| Subconjunto sanitizado | Resíduo possível, menos titulares | Alta se bem escolhido | Alto | Idem, com menor impacto |
| Cópia integral de produção | Sim | Total | Baixo | Igual ao de produção, sem os controles |

**Sanitização** é a transformação da cópia para que deixe de ser dado pessoal ou sensível (ou passe a ser tratada com o mesmo nível de produção, se não for possível). Os mecanismos (supressão, substituição, embaralhamento, generalização, tokenização, mascaramento) estão em [Pseudonimização, tokenização e mascaramento](./13-pseudonimizacao-tokenizacao-e-mascaramento.md) e [Anonimização e risco de reidentificação](./12-anonimizacao.md). Aqui interessa o processo: onde a sanitização ocorre no fluxo, o que a mantém útil e o que acontece com a cópia depois.

**Subconjunto (subsetting)** é extrair uma fração dos registros preservando integridade referencial: parte-se de linhas-raiz escolhidas por filtro e percorre-se o grafo de chaves estrangeiras, coletando as linhas referenciadas, até o fechamento (toda referência da extração resolve dentro da extração). Tabelas de domínio pequenas (países, moedas, estados) são copiadas inteiras. O subconjunto reduz volume, custo e o número de titulares expostos, mas não elimina o risco de usar dado real.

**Dado sintético** é dado gerado artificialmente que imita o esquema e, conforme a técnica, a distribuição do dado real. Gerado por regras e esquema, não contém dado real e serve a testes funcionais. Gerado por modelo treinado em dado real, herda o risco do treino: registros raros (os mais interessantes para teste de borda) são os que mais vazam, e métricas simples de distância ao registro mais próximo não detectam o vazamento.

**Extração avulsa** é qualquer saída pontual e manual: consulta exportada para planilha, despejo de tabela para depurar, captura de tela com dados, anexo em chamado, arquivo em diretório compartilhado. É o canal mais difícil de inventariar porque nasce de uma pessoa resolvendo um problema rápido, não de um pipeline.

**Cópia como nó do grafo de propagação.** Para o ciclo de vida, cada cópia é um destino a mais que exclusões, retenção e pedidos de titulares precisam alcançar (ver [Propagação da exclusão](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)). Se a cópia não está no inventário, não há como cumprir a exclusão nela.

## Regras

1. **DEVE** adotar como padrão "não usar dado pessoal real fora de produção" e exigir exceção registrada (finalidade, dados mínimos, dono, prazo, controles) para cada cópia que o contenha. Porque: a minimização é o controle mais barato; o que não sai de produção não vaza de lá.
2. **DEVE** tratar toda cópia de produção que contenha dado pessoal ou sensível, sem sanitização comprovada, com o mesmo nível de proteção de produção (acesso, criptografia, auditoria, retenção). Porque: o dado não fica menos sensível por estar em ambiente de teste.
3. **DEVE** sanitizar antes de a cópia sair do perímetro de produção, em área intermediária controlada, e nunca copiar o dado bruto para o destino para "limpar lá". Porque: entre a cópia e a limpeza o dado bruto já existe fora do controle.
4. **DEVE** basear a sanitização em um inventário de colunas e campos classificados, com cobertura de texto livre, anexos, logs, campos JSON e metadados; e falhar a geração da cópia quando surgir coluna nova sem classificação. Porque: coluna nova não classificada vaza silenciosamente na próxima cópia.
5. **DEVE** preservar nas transformações as propriedades de que o teste depende: unicidade, formato, determinismo entre tabelas (o mesmo valor original vira o mesmo valor substituto em todos os lugares), distribuição, relações entre campos. Porque: sanitização que quebra chaves e relações torna a cópia inútil e leva as pessoas a pedir a cópia bruta.
6. **DEVE** garantir que valores usados como chave natural ou de junção sejam substituídos de forma consistente em todas as tabelas, serviços e sistemas da cadeia que serão testados juntos. Porque: teste integrado entre sistemas exige a mesma substituição em todos eles.
7. **DEVE** gerar subconjuntos por fechamento sobre o grafo de referências, incluindo relações declaradas apenas na aplicação (sem restrição no banco), e validar o resultado com verificação automática de integridade. Porque: referência pendente faz o ambiente falhar de forma enganosa; relação não declarada é a causa mais comum.
8. **DEVE** tornar a fonte do subconjunto e da sanitização reprodutível (script ou configuração versionada junto do esquema) e executada por pipeline, não manualmente. Porque: processo manual varia por pessoa e não deixa evidência.
9. **DEVE** atribuir a toda cópia de produção: dono nominal, finalidade, data de criação, data-limite de vida, classificação e local; e registrá-la no inventário ([Inventário e classificação](./02-inventario-e-classificacao-de-dados.md)). Porque: cópia sem dono e sem prazo nunca é descartada.
10. **DEVE** dar prazo de vida máximo a cópias (preferencialmente efêmeras, recriadas sob demanda e destruídas ao fim do uso) e descartar com a mesma garantia de eliminação exigida em produção para a classificação do dado. Porque: a exposição cresce com o tempo de existência.
11. **DEVE** incluir ambientes não produtivos e extrações registradas no escopo das exclusões e dos pedidos de titulares: ou a cópia passou no teste de reidentificação de [Anonimização](./12-anonimizacao.md) e deixou de conter dado pessoal, ou é recriada a partir de produção dentro do prazo do pedido, ou recebe a exclusão reaplicada. Trocar identificadores de forma consistente é pseudonimizar: a cópia continua no escopo. Porque: o titular pode exigir eliminação em todas as cópias.
12. **DEVE** restringir o acesso a cópias com dado real a quem executa o teste ou a análise, com autenticação própria do ambiente (credenciais distintas das de produção) e trilha de auditoria. Porque: quanto maior o número de pessoas, maior a chance de vazamento, e ambientes de teste costumam ter acesso amplo.
13. **DEVE** neutralizar efeitos externos em ambientes com dado real ou sanitizado: bloquear envio de e-mail, SMS, notificação e integrações reais com terceiros, ou redirecioná-los para destinos de captura. Porque: dados reais de contato em ambiente de teste disparam mensagens reais a titulares.
14. **DEVE** impedir por política e por controle técnico que dado real de produção seja levado a ferramentas pessoais (máquinas não gerenciadas, serviços de terceiros, assistentes e plataformas de treino de modelos) sem exceção registrada. Porque: são destinos fora do inventário e geralmente sem possibilidade de exclusão.
15. **DEVERIA** preferir acesso supervisionado e registrado a produção (consulta auditada, console com mascaramento, sessão com prazo) a cópias locais para depurar incidentes. Porque: reduz o número de cópias a controlar e deixa evidência de quem viu o quê.
16. **DEVERIA** preferir dado fabricado por regras para testes funcionais, de contrato e de regressão, e reservar cópia sanitizada para testes de volume, desempenho, qualidade de consulta, migração e reconciliação, em que a distribuição real importa. Porque: cada um tem finalidade distinta e o sintético não tem risco de titular.
17. **DEVERIA** versionar e reutilizar conjuntos de dados de teste aprovados (curados, sintéticos ou sanitizados, com validade) em vez de gerar uma cópia por pessoa. Porque: um único artefato revisado é mais fácil de controlar que dezenas de cópias.
18. **DEVERIA** dimensionar o subconjunto pela finalidade (número de titulares e janela de tempo mínimos que cobrem os cenários) e preservar casos de borda deliberadamente escolhidos. Porque: subconjunto aleatório perde borda; subconjunto grande demais perde o benefício.
19. **DEVERIA** tratar dado de teste que veio de modelo gerador treinado em produção como derivado de dado pessoal até auditoria de vazamento por ataque de inferência de pertencimento, não por distância ao registro mais próximo. Porque: dado sintético "parecido" com real pode permitir reidentificação de registros raros.
20. **DEVERIA** executar varredura automática de dado pessoal e sensível em ambientes não produtivos e em armazenamentos compartilhados, com alerta e remoção do que não estiver registrado. Porque: o controle preventivo falha; é preciso detectar a cópia que escapou.
21. **EVITAR** sanitização apenas por hash simples ou truncamento de valores de espaço pequeno (documentos, telefones, datas de nascimento): são reversíveis por enumeração. Porque: o resultado continua sendo dado pessoal pseudonimizado.
22. **EVITAR** copiar backups inteiros de produção como fonte de ambientes de teste, exceto quando a restauração faz parte do teste e o ambiente segue regras de produção. Porque: o backup carrega todos os dados, inclusive os que a exclusão já eliminou do sistema vivo (ver [Estratégia de backup](./10-estrategia-de-backup.md)).
23. **EVITAR** reutilizar a mesma credencial, chave de criptografia ou segredo de integração de produção em ambientes não produtivos que recebem cópia. Porque: o vazamento do ambiente fraco comprometeria produção.
24. **EVITAR** deixar dados reais em artefatos de teste versionados (fixtures, dumps, capturas gravadas, logs de CI). Porque: o repositório é distribuído e eterno; remover depois é praticamente impossível.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O teste é funcional, de contrato ou de regressão de regra de negócio | Dado fabricado por regras, com cenários projetados | Avalie sanitizada |
| O teste exige distribuição real (volume, desempenho, plano de consulta, qualidade de dados) | Cópia sanitizada em subconjunto ou integral, em ambiente com controles de produção | Gere sintético com distribuições exportadas de estatísticas, não de registros |
| É preciso depurar um defeito que só reproduz com dado real | Acesso auditado e supervisionado a produção; se imprescindível, cópia efêmera de poucos registros, com dono e prazo de horas ou dias | Reproduza em dado sintético que replique a forma do registro, sem seus valores |
| Quer replicar produção inteira em homologação | Sanitize em área intermediária e dê prazo de vida; avalie recriar do zero a cada ciclo | Se a sanitização completa for inviável, trate o ambiente como produção em todos os controles |
| O esquema tem relações só na aplicação | Declare-as na configuração do subconjunto (ou crie a restrição no banco) | O subconjunto terá referências quebradas; não o libere |
| Há ciclos nas referências | Defina regras explícitas de corte (ex.: anular referência opcional na borda, carregar em duas fases) | Não use subconjunto automático sem validação de integridade |
| O dado sensível é chave natural em várias tabelas ou sistemas | Substitua por mapa consistente e determinístico controlado e protegido, gerado na área intermediária | Troque por chave substituta antes de copiar, se o esquema permitir |
| Há texto livre, anexos, imagens ou áudio | Trate como não sanitizável de forma confiável; exclua do conjunto ou trate com controles de produção | Aplique detecção de entidades com revisão amostral e aceite risco residual documentado |
| Dado biométrico ou categoria especial | Não copie para fora de produção; use sintético | Exceção só com avaliação formal de impacto e aprovação do responsável |
| Pedido de exclusão chega e existem cópias não produtivas | Se a cópia passou no teste de reidentificação, com resultado registrado, já não é dado pessoal; se não passou, reaplique a exclusão ou recrie a cópia | Se a cópia não está no inventário, trate como incidente de governança e inventarie |
| Cópia ultrapassou a data-limite | Descarte automaticamente; exija renovação justificada com novo dono | Registre a exceção com data e quem aprovou |
| Equipe pede extração avulsa | Exija registro (quem, o quê, para quê, até quando), local controlado e descarte confirmado | Bloqueie exportação em massa nos canais de produção e ofereça consulta auditada |
| O gerador sintético é treinado em dado real | Audite vazamento por inferência de pertencimento e proteja os registros raros (privacidade diferencial ou exclusão de outliers do treino) | Use geração por regras |

> Nota (posição minoritária): alguns guias institucionais consideram o ambiente de aceitação parte do ambiente produtivo e admitem dado real nele, sem exigir anonimização, desde que registrado e informado ao titular. Outros tratam análise de incidente de produção como fora do escopo da regra de "sem dado real em teste". A posição dominante em guias de privacidade e de segurança é "sem dado real fora de produção por padrão", com exceção registrada e controles equivalentes. Adote a dominante; permita a minoritária só como exceção declarada.

> Nota (posição minoritária): parte da literatura considera dado sintético gerado por modelo "não pessoal" por definição. Pesquisa recente sobre inferência de pertencimento em dados sintéticos tabulares aponta que isso não é seguro sem auditoria adversarial (achado não confirmado em fonte aberta por este tópico; tratar como cautela). Trate como pessoal até prova em contrário. A regra 19 e a linha de sintético por modelo na tabela de Conceitos refletem essa cautela; a NIST SP 800-122 confirma apenas que sintético derivado de anonimização só deixa de ser PII se a anonimização for válida.

## Checklist

**Ao planejar**

- [ ] A necessidade de dado real foi justificada; a alternativa fabricada foi avaliada e a razão de descartá-la está registrada.
- [ ] Cada cópia planejada tem dono, finalidade, base legal ou justificativa, classificação, local, data-limite e método de descarte.
- [ ] O inventário de colunas, campos de texto livre, anexos e logs que entram na cópia está classificado, e há regra de sanitização por classe.
- [ ] A sanitização roda em área intermediária controlada dentro do perímetro de produção.
- [ ] Chaves e identificadores compartilhados entre sistemas recebem substituição consistente.
- [ ] O grafo de referências foi levantado, incluindo relações só da aplicação e ciclos, e há regra de fechamento do subconjunto.
- [ ] Efeitos externos (e-mail, SMS, notificações, integrações, cobranças) estão neutralizados no destino.
- [ ] Credenciais, chaves e segredos do destino são distintos dos de produção.
- [ ] O acesso ao destino é por lista nominal, com auditoria.
- [ ] Há caminho definido para exclusões e pedidos de titulares alcançarem a cópia (ou prova de que ela já não é dado pessoal).
- [ ] O prazo de vida e o descarte automático estão configurados e testados.
- [ ] Extrações avulsas têm canal, registro e prazo definidos.

**Ao revisar**

- [ ] Varredura de dado pessoal no ambiente de teste não encontra valores reais fora do escopo registrado.
- [ ] Uma amostra da cópia sanitizada foi inspecionada manualmente, inclusive texto livre e colunas novas.
- [ ] Nenhum identificador de produção (inclusive chave interna e o que foi derivado dela) aparece na cópia, e o instantâneo da área intermediária foi destruído, também após falha.
- [ ] Teste de reidentificação (junção de quase-identificadores, busca por valores conhecidos de produção) foi feito.
- [ ] A verificação de integridade referencial do subconjunto passou, sem linhas órfãs.
- [ ] A cópia mais antiga do ambiente respeita o prazo ou tem exceção vigente.
- [ ] Todos os ambientes e armazenamentos compartilhados aparecem no inventário; nenhuma cópia "órfã" sem dono.
- [ ] Logs, anexos de chamados, repositórios, planilhas e diretórios compartilhados foram verificados.
- [ ] Backups dos ambientes não produtivos seguem o mesmo prazo e a mesma exclusão.
- [ ] A última exclusão de titular foi rastreada até as cópias não produtivas com evidência.
- [ ] Contas e acessos de pessoas que saíram ou mudaram de função foram revogados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Homologação restaurada de backup de produção "porque é mais rápido" | Pipeline de sanitização em área intermediária ou geração sintética; tratar o ambiente como produção enquanto isso não existir |
| Dump de produção na pasta pessoal de quem depurou, sem data nem dono | Política de extração avulsa, canal auditado, descarte com confirmação e varredura periódica |
| Planilha de consulta de clientes anexada a chamado ou e-mail | Anexos sem dado real; consulta mascarada; limpeza de anexos antigos |
| Ambiente de teste com a mesma senha, chave ou integração de produção | Segredos distintos por ambiente; revogação imediata dos compartilhados |
| Ambiente "temporário" com 3 anos e dado real | Data-limite obrigatória, descarte automático e renovação justificada |
| Sanitização feita por e-mail aleatório, mas CPF, endereço e datas reais | Classificar todas as colunas; falhar a cópia em coluna não classificada |
| Nome e documento trocados, mas o id da conta igual ao de produção | Derivar também as chaves com o segredo da área intermediária |
| Substituição diferente a cada execução ou em cada tabela | Substituição determinística e consistente entre tabelas e sistemas |
| Subconjunto com chaves estrangeiras quebradas ou tabelas vazias | Fechamento sobre o grafo, inclusive relações da aplicação; validação de integridade |
| Texto livre (observações, descrições, conversas) copiado sem tratamento | Excluir do conjunto ou tratar com detecção de entidades e revisão; senão, controles de produção |
| Notificações reais disparadas a clientes durante teste | Captura de saída; lista de destinos permitidos; modo de teste obrigatório |
| Cópia de teste nunca recebeu exclusões; titular excluído ainda aparece | Incluir ambientes e extrações no fluxo de propagação ou recriar a cópia a cada ciclo |
| Backup de homologação mantido por anos | Aplicar retenção dos dados também aos backups do ambiente |
| Dados reais em fixture, captura gravada ou log de integração contínua | Revisão de varredura de segredos e dados pessoais no repositório; purgar histórico se houver |
| Equipe de dados usa dados de produção em plataforma externa de treino de modelos sem contrato | Bloqueio técnico, exceção registrada, contrato de tratamento e possibilidade de exclusão |
| Gerador sintético "validado" só por similaridade estatística | Auditoria adversarial de vazamento; privacidade diferencial no treino quando houver registros raros |
| Todo desenvolvedor com acesso de leitura a homologação com dado real | Lista nominal; acesso por tempo; revisão trimestral |

## Exemplo agnóstico

Fluxo para criar uma base de homologação a partir de produção, com prazo de vida e propagação de exclusões. Esquema neutro: `cliente(id, nome, documento, email, nascimento, observacoes)`, `pedido(id, cliente_id, valor, criado_em)`, `item(id, pedido_id, produto_id)`, `produto(id, descricao)`, `pais(codigo)`.

```text
# Registro da cópia (inventário)
copia = {
  id: "cp-2026-12-homolog-01",
  origem: "producao.vendas",
  destino: "homologacao.vendas",
  finalidade: "teste de migração de esquema e de desempenho de consulta",
  dono: "equipe-vendas",
  classificacao: "pessoal pseudonimizado",   # sai do escopo só com o teste de reidentificacao do topico 12
  situacao: criando,                         # criando -> ativa -> destruida
  criada_em: 2026-12-02, expira_em: 2026-12-16,   # vida menor que o prazo do pedido de titular, ou exclusao reaplicada
  metodo_descarte: "destruir volume e chaves do ambiente",
  versao_regras_sanitizacao: "v14"
}

registrar(copia)                                     # antes de qualquer carga: falha no meio também expira
tentar:                                              # passos 1 a 6; o bloco "finalmente" está no fim

# 1. Área intermediária dentro do perímetro de produção
snapshot = restaurar_snapshot_para_area_intermediaria(origem)
reaplicar_eliminacoes(snapshot, ponto = snapshot.instante, registrar = falso)   # tópico 11

# 2. Checagem de cobertura: coluna sem classe falha a geração
para coluna em esquema(snapshot):
  se coluna não está em inventario_classificado:
    abortar("coluna sem classificação: " + coluna)

# 3. Subconjunto por fechamento
raizes   = select id from cliente where id em amostra_estratificada(por_regiao, por_porte, 5%)
              união clientes_de_cenarios_de_borda   # lista curada de casos difíceis
alvo     = fecho(raizes, arestas = fks_declaradas + relacoes_da_aplicacao)
copiar_inteiras(["produto", "pais"])                 # tabelas de domínio
tratar_ciclos(regra = "anular referência opcional na borda")

# 4. Sanitização (consistente, determinística)
d(campo, valor) = mac(segredo_sanitizacao, campo + valor)   # segredo só na área intermediária, rotacionado,
                                                     # o mesmo para os sistemas testados juntos; é informação adicional (13)
novo_id             = d("cliente", cliente.id)       # aplicado em cliente.id e em pedido.cliente_id
pedido.id, item.pedido_id = d("pedido", pedido.id) ; item.id = d("item", item.id)
cliente.nome        = gerar_nome_ficticio(semente = d("nome", cliente.id))
cliente.documento   = documento_ficticio_valido(semente = d("documento", cliente.documento))   # colisão falha no passo 5
cliente.email       = "u" + novo_id + "@exemplo.invalido"
cliente.nascimento  = generalizar_para_mes(cliente.nascimento) + deslocar(±15 dias, semente = d("nascimento", cliente.id))
cliente.observacoes = NULL                           # texto livre removido

# 5. Verificações de saída (bloqueiam a publicação)
assert integridade_referencial(alvo) == 0 órfãos
assert varredura_dado_pessoal(alvo) == 0 ocorrências          # inclusive ids e valores conhecidos de produção
assert unicidade(documento) e formato(documento) válidos
assert distribuicao(valor_pedido) dentro de tolerância da produção

# 6. Publicação e neutralização
carregar(alvo, destino, credenciais = só_deste_ambiente)
desativar_integracoes_externas(destino); capturar_saidas(destino)
copia.situacao = ativa

finalmente:
  destruir(snapshot e área intermediária)            # sucesso ou falha
  se copia.situacao != ativa: destruir(destino); copia.situacao = destruida

# 7. Ciclo de vida
a cada dia: para cada copia em inventario onde situacao != destruida e hoje > expira_em:
  destruir(copia); copia.situacao = destruida; registrar_evidencia(copia.id)
# Exclusão de titular em produção: a sub-tarefa "nao produtivo" do pedido (tópico 07) recalcula novo_id na área
# intermediária, elimina o registro em cada cópia viva e só então conclui; ou destrói e recria a cópia no prazo do pedido.
```

Extração avulsa, mesmo esquema:

```text
pedido_extracao = { quem, o_que (colunas/filtro), para_que, onde (local controlado), prazo }
aprovar(pedido_extracao) -> resultado mascarado por padrão; colunas completas só com justificativa
gravar em local com dono e expiração; registrar no inventário
ao vencer: apagar, pedir confirmação do dono, registrar evidência
```

Teste de dado sintético por regras (sem dado real):

```text
cenarios = [cliente_sem_pedido, cliente_com_1000_pedidos, pedido_sem_item,
            nome_com_acentos, documento_limite, data_bissexta, valores_nos_limites]
base = construir(cenarios)    # fábricas versionadas com o esquema
```

## Referências

**Livros**

- Nishant Bhajaria, *Data Privacy: A Runbook for Engineers*, capítulos sobre inventário e classificação de dados, deleção técnica e redução de superfície de dados — https://www.manning.com/books/data-privacy — embasa: inventariar e classificar antes de proteger; exclusão como arquitetura técnica (a página da editora lista classificação por risco, catálogo e descoberta de dados e arquitetura de exclusão; capítulos não abertos) (não aberto: citado por conhecimento consolidado, capítulos de inventário/tagging e de deleção; regra confirmada pelas fontes abertas abaixo)
- Luk Arbuckle e Khaled El Emam, *Building an Anonymization Pipeline*, capítulos sobre dados anonimizados, o pipeline e dados sintéticos — https://oreilly.com/library/view/building-an-anonymization/9781492053422 — embasa: pipeline que parte de dado identificado até dado anonimizado e o uso de sintéticos como uso secundário (conteúdo do livro não aberto: a página retornou acesso negado; os capítulos foram vistos só por listagem de resultados de busca) (não aberto: citado por conhecimento consolidado; regras confirmadas por NIST SP 800-122 e pelas demais fontes abertas)

**Artigos/papers**

- NIST, *SP 800-122: Guide to Protecting the Confidentiality of Personally Identifiable Information*, seções 4.2.1 (minimizar uso, coleta e retenção), 4.2.3 (desidentificação, uso em teste) — https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-122.pdf (página do catálogo: https://csrc.nist.gov/pubs/sp/800/122/final) — embasa: dado de PII em teste exige a mesma proteção de produção; gerar dado aleatório costuma ser ineficaz porque propriedades estatísticas precisam ser mantidas; dado anonimizado serve a teste e reduz custo; nem todo dado é anonimizável (ex.: biometria); revisão periódica e descarte
- Universidade de Twente, *Guideline: testing with personal data under the GDPR* (v3.0, 2023), seções 2, 3 e 4 — https://www.utwente.nl/en/cyber-safety/cybersafety/legislation/guideline-testing-with-personal-data.pdf — embasa: teste com dado pessoal é tratamento (finalidade compatível, minimização, registro); medidas de apply-or-explain: sem dado real em desenvolvimento e teste, ambiente sob demanda, subconjunto, limitar autorizações; limites da anonimização (chaves técnicas, cadeias de sistemas, dado não estruturado); registrar escolhas
- Red Gate Simple Talk, *Database Subsetting and Data Extraction* — https://www.red-gate.com/simple-talk/databases/theory-and-design/database-subsetting-and-data-extraction/ — embasa: percurso do grafo de chaves estrangeiras, tabelas de domínio copiadas inteiras, ciclos, chaves não declaradas, grafos desconexos, distribuição do subconjunto, PII fora do ambiente produtivo (conteúdo parcial: página resumida por ferramenta de leitura)

**Blogs**

- Kolide, *How to Use Production Data Securely in Software Development* — https://www.kolide.com/blog/how-to-use-production-data-securely-in-software-development — embasa: cópias para laptops como processo paralelo, política de duplicação e retenção, preferência por sintético quando suficiente, subconjunto mais mascaramento, acesso supervisionado a produção em vez de cópia local, detecção contínua de PII em dispositivos
- IAPP, *AI strategy blind spot: the non-production data problem no one is talking about* — https://iapp.org/resources/article/ai-strategy-blind-spot-the-non-production-data-problem-no-one-is-talking-about — embasa: ambientes de desenvolvimento, teste, homologação e treino acumulam dado real por anos e escapam da governança de produção (leitura parcial: restante do artigo atrás de assinatura)

**Sites/guias de referência**

- OWASP, *Application Security Verification Standard* v5.0.0, capítulo V14 (Data Protection), requisitos 14.1.1, 14.1.2, 14.2.4, 14.2.7 — https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x23-V14-Data-Protection.md (projeto: https://owasp.org/ASVS/) — embasa: classificar dado em níveis de proteção, documentar salvaguardas por nível (inclusive retenção) e implementá-las; classificar por retenção e apagar dado desnecessário de forma automática (o ASVS não trata especificamente dado de produção em teste; a regra aqui é derivada do requisito de aplicar controles do nível de proteção do dado onde ele existir)
