---
assunto: seguranca-por-design
topico: seguranca-da-camada-de-dados
resumo: "Proteção dos dados onde residem: classificação, criptografia em repouso por nível, contas e privilégios no banco, segurança por linha e coluna, mascaramento, tokenização, cópias, ambientes inferiores, busca sobre dados cifrados e auditoria de acesso."
quando_ler: "ao desenhar o armazenamento de dados sensíveis, definir contas e papéis do banco, escolher onde cifrar, copiar produção para teste ou indexar campo cifrado"
relacionados: [seguranca-por-design/08-criptografia-aplicada, seguranca-por-design/09-gestao-de-chaves-criptograficas, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, seguranca-por-design/19-privacidade-por-design, banco-de-dados/17-replicacao-e-replicas-de-leitura]
---
# Segurança da camada de dados

## Conceitos

**Camada de dados** é o conjunto de armazenamentos persistentes e derivados: banco primário, réplicas, cópias de segurança, arquivos de log, caches, índices de busca, exportações e ambientes de teste. A proteção precisa cobrir todos eles, porque o atacante escolhe o elo mais fraco, não o banco primário.

**Classificação de dados** é o ponto de partida. Cada campo recebe um nível de sensibilidade (por exemplo: público, interno, confidencial, restrito) que determina quais controles são obrigatórios. Sem classificação, a equipe cifra tudo por igual (caro e falso conforto) ou nada (risco). O estoque de campos sensíveis (inventário) é entrada para todas as decisões deste tópico. A mais forte das proteções é **não armazenar** o dado: minimização vem antes de qualquer controle.

**Criptografia em repouso tem níveis**, e cada nível responde a um atacante diferente:

| Nível | Onde cifra | Protege contra | Não protege contra |
|---|---|---|---|
| Hardware/disco inteiro | Dispositivo ou volume | Furto físico do disco, descarte de mídia, snapshot de disco levado sem a chave | Qualquer acesso com o sistema montado e ligado: comprometimento remoto, operador, consulta maliciosa |
| Armazenamento transparente do banco | Arquivos de dados e logs, decifrados pelo motor ao ler | Cópia dos arquivos ou do volume fora do motor, cópias de segurança roubadas (se também cifradas) | Qualquer sessão autenticada no banco, injeção, DBA, aplicação comprometida: o motor entrega texto claro |
| Coluna (no banco, chave gerida pelo banco) | Campo, por função do motor | Leitura por quem não tem permissão sobre a chave/coluna, dependendo do desenho | DBA com acesso à chave; memória do motor; logs |
| Aplicação (campo) | Aplicação cifra antes de enviar ao banco; chave nunca chega ao banco | Banco comprometido, DBA malicioso, injeção que lê tabelas, réplicas e cópias roubadas | Aplicação comprometida (ela detém a chave); perde indexação, ordenação e filtro nativos |

Regra mental: **quanto mais perto do dado de negócio se cifra, menos atacantes enxergam texto claro, e mais funcionalidade do banco se perde**. Cifra em disco e armazenamento transparente são "conformidade barata": respondem a furto de mídia, não a quem consegue consultar o banco. Só a cifragem em nível de aplicação separa o dado do operador do banco.

**Privilégios no banco**: o banco é um sistema de autorização próprio. Contas, papéis e concessões definem o que cada identidade lê e altera. O erro típico é a aplicação conectar com conta de dono do esquema, de modo que uma injeção equivale a controle total.

**Segurança por linha** (RLS) é uma política declarada no banco que filtra linhas visíveis ou alteráveis por identidade ou contexto da sessão, além das permissões de tabela. **Segurança por coluna** restringe campos. **Visões** expõem subconjunto de colunas e linhas como fronteira de acesso; podem ser a única porta de entrada, com a tabela base inacessível.

**Mascaramento, tokenização, pseudonimização, cifragem de campo** são transformações distintas:

| Técnica | O que faz | Reversível? | Para que serve |
|---|---|---|---|
| Mascaramento estático | Substitui valores de forma permanente numa cópia (embaralha, gera valores fictícios) | Não | Dados para teste, treino, analítica |
| Mascaramento dinâmico | Oculta parcialmente o valor na resposta, conforme quem consulta; o dado armazenado permanece claro | Não aplicável (dado intacto) | Reduzir exposição a operadores e telas de suporte; **não** é controle de segurança forte |
| Tokenização | Troca o valor por substituto sem relação matemática, com mapa guardado em cofre separado | Sim, só via cofre de tokens | Tirar o dado real de sistemas inteiros (escopo de conformidade menor) |
| Pseudonimização | Troca identificadores diretos por pseudônimos, com chave de reidentificação separada | Sim, com a chave | Reduzir vínculo dado-pessoa em uso analítico |
| Cifragem de campo | Cifra o valor com chave; texto cifrado fica no lugar | Sim, com a chave | Proteger campo mantendo o formato de armazenamento |
| Hash com chave | Função de mão única com segredo | Não (só confirma igualdade) | Verificar igualdade, índice cego |

Tokenização e pseudonimização são, na prática, **controles de acesso ao dado**: o valor real passa a existir em poucos lugares e o acesso a ele é mediado por um serviço auditado.

**Dados cifrados e busca**: cifra probabilística (aleatória por valor) não permite nenhuma operação do motor. Para consultar, só se pode (a) decifrar na aplicação, (b) usar índice cego (hash com chave do valor normalizado, só igualdade), ou (c) usar esquemas que preservam propriedades (determinístico, que preserva ordem, pesquisável), que **vazam por projeto**: igualdade, frequência, ordem. Pesquisa acadêmica mostra que esses vazamentos, somados a rastros em logs, caches e tabelas de diagnóstico do motor, permitem recuperar texto claro, mesmo contra um atacante que só obtém um instantâneo do sistema. Cifrar com esquemas que preservam propriedades não é "banco cifrado seguro".

## Regras

1. **DEVE** classificar os dados por sensibilidade e manter inventário de campos sensíveis, com destino (onde residem, quem lê, onde são copiados). Porque: todo controle abaixo é escolhido pela classificação; sem ela, o esforço vai ao dado errado.
2. **DEVE** aplicar minimização antes de proteger: não armazenar o que não é necessário, truncar ou tokenizar o que só precisa de referência, nunca guardar senhas de forma reversível (usar hash lento com sal). Porque: dado que não existe não vaza.
3. **DEVE** escolher o nível de criptografia em repouso a partir do atacante do modelo de ameaças, e documentar o que cada nível não cobre. Porque: cifra em disco com sistema montado entrega texto claro a quem consulta; tomar um nível por outro cria falsa segurança.
4. **DEVE** ativar cifra em disco ou armazenamento transparente como piso para todo armazenamento persistente, incluindo cópias de segurança e réplicas. Porque: cobre furto de mídia, descarte e cópia dos arquivos, a custo baixo.
5. **DEVERIA** usar cifragem em nível de aplicação para campos restritos (alto impacto se vazar) quando o banco, o operador ou cópias fora do controle da aplicação estão no modelo de ameaças. Porque: é o único nível em que a chave nunca chega ao banco.
6. **DEVE** cifrar campo com cifra autenticada, vinculando o texto cifrado ao registro (identificador da linha e do campo como dado associado) e guardando o identificador da chave junto ao valor. Porque: impede trocar texto cifrado entre linhas e permite rotação.
7. **DEVE** manter chaves de dados separadas do armazenamento que protegem e fora do banco; o ciclo de vida segue [gestão de chaves](./09-gestao-de-chaves-criptograficas.md) e os algoritmos seguem [criptografia aplicada](./08-criptografia-aplicada.md). Porque: chave ao lado do dado anula a cifra.
8. **DEVE** usar contas de banco separadas por função: uma para a aplicação em execução, uma para migrações de esquema, uma para operação humana, uma para leitura analítica, uma para cópia de segurança. Porque: cada função precisa de privilégio diferente e o comprometimento de uma não pode herdar o de outra.
9. **DEVE** conceder à conta da aplicação apenas as operações de dados necessárias nos objetos que usa, sem propriedade do esquema, sem comandos de definição de estrutura, sem privilégio administrativo da instância e sem acesso a arquivos ou execução de comandos do sistema. Porque: uma injeção herda exatamente os privilégios da conta.
10. **DEVE** usar papéis (grupos de privilégio) e atribuir contas a papéis, em vez de conceder diretamente a cada conta. Porque: facilita revisão e revogação; privilégio acumulado é o que se perde de vista.
11. **DEVE** dedicar uma conta a cada aplicação ou serviço, restringir sua origem de conexão, remover contas padrão e amostras e revisar contas periodicamente. Porque: contas compartilhadas impedem atribuição e limitam revogação.
12. **DEVE** exigir conexão cifrada e verificar o certificado do servidor no cliente, e manter o banco em segmento de rede interno, sem porta aberta a internet. Porque: o banco não deve ser alcançável por quem não é a aplicação.
13. **DEVE** guardar credenciais de banco em gestor de segredos, fora do código e do repositório, com rotação ([gestão de segredos](./10-gestao-de-segredos.md)). Porque: credencial em repositório é credencial pública.
14. **DEVERIA** expor dados por visões (ou rotinas armazenadas com permissão controlada) quando a aplicação ou um papel precisa de subconjunto de colunas ou linhas, e negar acesso direto às tabelas base. Porque: a visão é fronteira estreita e revisável.
15. **DEVE** tratar visões e rotinas que executam com privilégio do criador como elevação de privilégio: validar o contexto do chamador, fixar o caminho de resolução de nomes e não repassar parâmetros a comandos dinâmicos. Porque: executam com o poder do dono, não do chamador, e contornam a segurança por linha das tabelas base se o dono a ignora.
16. **DEVE**, ao usar segurança por linha, partir de negação por padrão, forçar a política também sobre o dono das tabelas, impedir que a conta da aplicação tenha atributo de contornar a política e testar com contas reais de cada papel. Porque: dono e administradores ignoram a política por padrão, e a política que ninguém testa quase sempre tem furo.
17. **DEVERIA** escrever políticas de linha que dependam só de valores da própria linha e de contexto da sessão. Porque: subconsultas a outras tabelas custam em toda linha, criam condições de corrida em isolamento fraco e vazam por canais colaterais.
18. **DEVE** propagar a identidade (usuário, papel, locatário) à sessão do banco de forma que a aplicação não possa escolher livremente, e restabelecê-la a cada empréstimo de conexão de um pool. Porque: contexto de sessão que sobra de outra requisição entrega dados ao usuário errado.
19. **NÃO DEVE** tratar mascaramento dinâmico como controle de segurança forte. Porque: o dado armazenado está em claro; consultas com filtros, ordenação ou inferência por comparação revelam o valor oculto.
20. **DEVE** aplicar mascaramento estático (ou geração de dados sintéticos) a qualquer cópia de produção que desça para ambiente inferior, e medir se o resultado ainda reidentifica, em especial por combinação de campos. Porque: ambientes inferiores têm menos controle e mais gente com acesso.
21. **DEVE** tratar cópias de segurança, réplicas, instantâneos, exportações e arquivos de log como armazenamento primário em sensibilidade: cifradas, com acesso restrito, retenção definida, e chaves separadas das cópias. Porque: são a rota de vazamento mais comum e a menos vigiada.
22. **DEVE** restaurar cópias apenas em ambiente com o mesmo nível de controle da produção, e testar a restauração com a chave. Porque: restauração em ambiente solto expõe os dados; cópia cifrada sem chave recuperável é perda de dados.
23. **DEVE** mediar o acesso humano ao banco de produção: contas nominais, acesso temporário com justificativa e aprovação, sessão registrada, e sem acesso rotineiro de leitura a dados restritos. Porque: operador é vetor interno e vetor de credencial roubada.
24. **DEVERIA** usar tokenização quando sistemas inteiros só precisam de referência ao dado (não do valor), concentrando o valor real num cofre pequeno e auditado. Porque: reduz quantos sistemas entram no escopo de proteção e de conformidade.
25. **DEVE**, para busca sobre campo cifrado, preferir índice cego por igualdade, com chave distinta da de cifra, mantida fora do banco, valor normalizado antes do cálculo e um índice por tipo de consulta. Porque: o vazamento é limitado e conhecido (igualdade e duplicidade).
26. **EVITAR** cifra determinística, que preserva ordem ou pesquisável nativa de motor, para dados restritos. Porque: vazam frequência e ordem, sustentando ataques de reconstrução, inclusive a partir de um único instantâneo.
27. **DEVE** registrar o acesso a dados classificados como confidenciais ou restritos (quem, o quê, quando, de onde, quantas linhas), com o registro fora do alcance de quem acessa e sem o valor do dado no registro; o tratamento do registro segue [trilha de auditoria](./16-trilha-de-auditoria-e-deteccao.md). Porque: sem registro não há detecção nem resposta.
28. **DEVE** ocultar o dado sensível de logs de consulta, mensagens de erro, ferramentas de diagnóstico e métricas. Porque: logs e tabelas de diagnóstico guardam parâmetros e histórico de consultas, e viram segunda cópia do dado.
29. **DEVERIA** aplicar defesa em profundidade: a criptografia não substitui controle de acesso, e o controle de acesso não substitui a criptografia. Porque: cada um falha de um jeito.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Ameaça é furto de mídia ou descarte de disco | Cifra em disco ou armazenamento transparente | Suba para nível de aplicação |
| Ameaça inclui banco comprometido, operador malicioso ou injeção que lê tabelas | Cifragem de campo na aplicação, chave fora do banco | Cifra transparente, aceitando que não cobre esse atacante |
| Campo é restrito e precisa de busca por igualdade | Cifra autenticada + índice cego | Se o valor tem pouca entropia (poucos valores possíveis), não indexar ou tokenizar |
| Campo precisa de busca por faixa, ordem ou prefixo | Reavaliar a necessidade; filtrar em campo derivado menos sensível (faixa, categoria); calcular na aplicação sobre conjunto já autorizado | Aceitar o vazamento de esquema que preserva ordem somente se o modelo de ameaças exclui instantâneo e rastros, e registrar o risco |
| Sistema inteiro só precisa de referência ao dado | Tokenização com cofre separado | Cifragem de campo |
| Cópia vai para teste, treino ou analítica | Mascaramento estático ou dados sintéticos | Cópia nunca sai da produção |
| Suporte precisa ver parte do valor | Mascaramento dinâmico + papel restrito + registro | Exibir completo só por fluxo aprovado e auditado |
| Aplicação precisa subconjunto de colunas ou linhas | Visão com permissão só nela | Conceder coluna a coluna |
| Isolamento por usuário em tabela compartilhada | Segurança por linha com política baseada em contexto de sessão e negação por padrão, mais filtro na aplicação | Visões por papel; para locatários, ver [multi-tenancy](../multi-tenancy/) |
| Migração de esquema precisa de privilégios de estrutura | Conta de migração separada, usada só no pipeline, sem acesso a dados | Nunca usar a conta da aplicação |
| Operador precisa entrar em produção | Acesso temporário, nominal, registrado | Sem acesso: operar por automação |
| Dado vai para réplica ou cópia | Mesma classificação, cifra e acesso da origem | Não replicar o campo |

> Nota (posição minoritária): parte da literatura prática trata armazenamento transparente e cifra de disco como suficientes para conformidade e para a maioria dos casos. A posição dominante em modelagem de ameaças, adotada aqui, é que são piso, não resposta a atacante com acesso ao banco. Outra posição minoritária defende bancos cifrados com cifra que preserva propriedades como solução geral para consulta sobre dados cifrados; o trabalho crítico mostra que o vazamento realista é maior que o assumido, então este tópico a desaconselha para dados restritos.

> Nota (posição minoritária): alguns guias recomendam segurança por linha como defesa principal de isolamento. A posição dominante é tratá-la como camada adicional ao filtro na aplicação, porque há contornos legítimos (donos, administradores, canais colaterais de restrições de unicidade e integridade referencial) e custo de desempenho.

## Checklist

**Ao planejar**

- [ ] Campos classificados por sensibilidade, com inventário de onde residem e são copiados
- [ ] Minimização avaliada: o campo precisa existir? Pode ser truncado ou tokenizado?
- [ ] Atacantes do modelo de ameaças listados e mapeados ao nível de criptografia (disco, transparente, coluna, aplicação)
- [ ] Contas definidas: aplicação, migração, operação humana, analítica, cópia de segurança
- [ ] Papéis e privilégios mínimos por conta e por objeto
- [ ] Estratégia de busca para campo cifrado (índice cego, derivado, nenhuma)
- [ ] Política de cópia de produção para ambientes inferiores (mascaramento ou sintético)
- [ ] Cópias de segurança, réplicas e exportações cifradas, com chave separada e restauração testada
- [ ] Acesso humano à produção: nominal, temporário, registrado
- [ ] Auditoria de acesso a campos restritos definida (o que registrar e quem lê)

**Ao revisar**

- [ ] Conta da aplicação não é dona do esquema, não tem privilégio administrativo nem acesso a arquivos ou comandos do sistema
- [ ] Contas padrão, amostras e contas órfãs removidas
- [ ] Conexão exige canal cifrado e o cliente verifica o certificado
- [ ] Chaves de campo e de índice cego fora do banco e do repositório
- [ ] Cifra de campo autenticada, vinculada à linha, com identificador da chave guardado
- [ ] Políticas de linha testadas com cada papel, inclusive o dono e o papel de migração
- [ ] Visões e rotinas com privilégio do criador revisadas: nome resolvido de forma fixa, sem SQL dinâmico
- [ ] Contexto de sessão restabelecido a cada empréstimo do pool
- [ ] Nenhum dado sensível em logs de consulta, mensagens de erro ou ferramentas de diagnóstico
- [ ] Cópias em ambientes inferiores passam por mascaramento antes de sair
- [ ] Registro de acesso a dados restritos existe, é imutável para quem acessa e é monitorado

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Aplicação conecta com conta dona do esquema ou administrador | Conta de execução com operações de dados mínimas; conta separada para migração |
| "Banco cifrado" resolvido só com cifra de disco, e o time acredita que protege de injeção | Documentar o que cada nível cobre; cifra de campo para o que é restrito |
| Chave de cifra na mesma máquina, no mesmo banco ou no mesmo repositório que o dado | Cofre de chaves externo; separar dado e chave |
| Cifra determinística em campo de baixa entropia indexada para busca | Índice cego com chave separada, ou tokenização, ou sem índice |
| Cifra sem autenticação ou sem vínculo ao registro | Cifra autenticada com identificador da linha como dado associado |
| Cópia integral da produção em ambiente de teste, com acesso amplo | Mascaramento estático ou dados sintéticos; verificar reidentificação |
| Cópia de segurança sem cifra, em armazenamento de acesso amplo | Cifrar, restringir, definir retenção, testar restauração |
| Política de linha que o dono do esquema contorna sem aviso | Forçar política sobre o dono; conta de aplicação sem atributo de contorno |
| Política de linha com subconsulta a outras tabelas | Política só sobre a própria linha; denormalizar atributo de autorização na linha |
| Consulta que "volta menos linhas" sem erro, e a rotina de cópia roda com política ativa e sai incompleta | Rotinas de cópia com conta apropriada e verificação de contagem |
| Visão com privilégio do criador sobre tabela com política de linha | Visão que executa como o chamador, ou política que cobre o criador |
| Mesma conta para todos os serviços | Uma conta por serviço, com origem restrita |
| DBA com acesso de leitura permanente a dados restritos | Acesso temporário, nominal, registrado; cifra de campo para o que o DBA não deve ver |
| Dado sensível em logs de consulta, no rastreamento de erros ou nas ferramentas de diagnóstico | Redigir parâmetros; reduzir nível de log; revisar métricas |
| Mascaramento dinâmico vendido como proteção | Tratar como conveniência; controlar acesso e usar cifra para proteger |
| Réplica de leitura em rede ou conta menos protegida | Mesma classificação e acesso da origem; ver [réplicas](../banco-de-dados/17-replicacao-e-replicas-de-leitura.md) |
| Ninguém sabe quem leu um registro restrito | Auditoria de acesso por papel, sem o valor no registro |

## Exemplo agnóstico

Esquema neutro: cadastro de pessoas com campo restrito "documento" e busca por igualdade, três contas e uma visão.

```text
-- Papéis
PAPEL  app_leitura_escrita : operações de dados em pessoa_v (visão), nada em pessoa
PAPEL  app_migracao        : definição de estrutura; sem leitura de dados de negócio
PAPEL  suporte_leitura     : leitura de pessoa_suporte_v (visão mascarada), com registro
PAPEL  operador_temporario : concedido por prazo, nominal, sessão registrada

-- Tabela base (acesso direto negado a todos os papéis acima)
TABELA pessoa(
  id               identificador,
  tenant_id        identificador,
  nome             texto,
  documento_cif    binário,   -- cifra autenticada; dado associado = serializar(tenant_id, id, "documento")
  documento_chave  texto,     -- identificador da chave de dados usada
  documento_idx    binário,   -- hash com chave de índice, do documento normalizado, truncado
  documento_mascara texto,    -- só os últimos dígitos, calculada na gravação
  criado_em        instante
)

-- Visões como fronteira; a política de linha abaixo vale também através delas
VISÃO pessoa_v COMO                                        -- atualizável; usada pela aplicação
  SELECT id, tenant_id, nome, documento_cif, documento_chave, documento_idx, documento_mascara
  FROM pessoa
VISÃO pessoa_suporte_v COMO                                -- sem texto cifrado, chave nem índice
  SELECT id, nome, documento_mascara AS documento_parcial
  FROM pessoa

-- Política de linha, negação por padrão, forçada também sobre o dono
POLÍTICA tenant_isolado EM pessoa
  PARA TODAS AS OPERAÇÕES
  USANDO (tenant_id = contexto_sessao("tenant"))
  COM VERIFICAÇÃO (tenant_id = contexto_sessao("tenant"))

-- Aplicação: gravar
FUNÇÃO gravar_documento(id, documento):
  d     = normalizar(documento)
  chave = cofre.chave_de_dados("pessoa.documento")           -- nunca chega ao banco
  cif   = cifrar_autenticado(chave, d, associado = serializar(contexto_sessao("tenant"), id, "documento"))
  idx   = truncar(hash_com_chave(cofre.chave_de_indice("pessoa.documento"), d), 32 bits)
  n = banco.atualizar(pessoa_v, id, documento_cif = cif, documento_chave = chave.id,
                      documento_idx = idx, documento_mascara = ultimos_digitos(d))   -- os quatro juntos
  SE n <> 1: falhar                                         -- inexistente ou de outro tenant

-- Aplicação: buscar por igualdade
FUNÇÃO buscar_por_documento(documento):
  alvo = normalizar(documento); achado = nada; lidos = 0; resultado = "erro"
  TENTAR:
    idx = truncar(hash_com_chave(cofre.chave_de_indice("pessoa.documento"), alvo), 32 bits)
    PARA c EM banco.consultar("SELECT * FROM pessoa_v WHERE documento_idx = ?", idx):
      lidos = lidos + 1
      chave = cofre.chave_por_id(c.documento_chave)           -- a chave que cifrou esta linha, não a corrente
      valor = decifrar_autenticado(chave, c.documento_cif,
                                   associado = serializar(contexto_sessao("tenant"), c.id, "documento"))
      SE valor = FALHA_DE_AUTENTICAÇÃO:
        evento_de_seguranca("documento adulterado ou trocado de linha", c.id)
        falhar                                                -- não devolver "nada" sobre dado adulterado
      SE valor == alvo: achado = c; interromper               -- os demais são falsos positivos do índice
    resultado = "encontrado" SE achado SENÃO "nao_encontrado"
  AO FINAL, com ou sem erro:
    registrar_auditoria(ator, "busca_documento", resultado, lidos)   -- sem o valor; se falhar, a função falha
  devolver achado

-- Cópia para teste
PROCESSO exportar_para_teste:
  origem = restaurar_cópia_em_ambiente_controlado()
  destino = mascarar_estatico(origem, regras = {nome: sintetico, documento: gerar_valido_fake})
  verificar_reidentificacao(destino)
  entregar(destino)
```

Observações do exemplo: a chave de cifra e a de índice são distintas e vivem fora do banco; o índice truncado gera falsos positivos tratados na aplicação; a visão é a única porta; a política de linha vale até para o dono; a cópia para teste só sai depois de mascarada.

## Referências

**Livros**

- Ross Anderson, *Security Engineering* (3ª ed.), cap. 11 (Inference Control) e cap. 6 (Access Control) — https://www.cl.cam.ac.uk/~rja14/book.html (página do autor com capítulos gratuitos aberta; o PDF do capítulo não pôde ser lido) (não aberto: citado por conhecimento consolidado) — embasa: inferência por consultas agregadas, controle de acesso e riscos de dados em ambientes fora de produção; confirmado pela posição das demais fontes abertas sobre vazamento por consulta e por cópia.
- Martin Kleppmann, *Designing Data-Intensive Applications*, cap. 12 (The Future of Data Systems), seção sobre privacidade e violação de dados (não aberto: citado por conhecimento consolidado) — embasa: o livro não tem capítulo sobre criptografia em repouso e posiciona segurança como requisito não funcional, com privacidade e violações tratadas no capítulo final; usado só como contexto, sem regra derivada dele.

**Artigos/papers**

- Paul Grubbs, Thomas Ristenpart, Vitaly Shmatikov, *Why Your Encrypted Database Is Not Secure*, HotOS 2017 — https://eprint.iacr.org/2017/468 e resumo detalhado em https://blog.acolyer.org/2017/06/16/why-your-encrypted-database-is-not-secure/ — embasa: modelos de atacante (instantâneo, passivo persistente, ativo), vazamento de esquemas que preservam propriedades, rastros em logs, caches e tabelas de diagnóstico, e a recomendação de não tomar melhor proteção por proteção inquebrável.

**Blogs**

- Paragon Initiative Enterprises, *Building Searchable Encrypted Databases with PHP and SQL* — https://paragonie.com/blog/2017/05/building-searchable-encrypted-databases-with-php-and-sql — embasa: índice cego (hash com chave, chave separada da de cifra, truncagem com falsos positivos, só igualdade, vazamento de duplicidade, vínculo do texto cifrado à linha).

**Sites/guias de referência**

- OWASP, *Database Security Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Database_Security_Cheat_Sheet.html — embasa: conta dedicada por aplicação, menor privilégio, não ser dono do esquema, visões como fronteira, segregação de ambientes, rede, canal cifrado, cópias de segurança cifradas, credenciais fora do código.
- OWASP, *Cryptographic Storage Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html — embasa: camadas de criptografia (aplicação, banco, sistema de arquivos, hardware) e que a escolha depende da ameaça, minimização, modos autenticados, separação entre chaves e dados, defesa em profundidade.
- PostgreSQL Global Development Group, *Row Security Policies* (documentação do PostgreSQL) — https://www.postgresql.org/docs/current/ddl-rowsecurity.html — embasa: negação por padrão, USING e WITH CHECK, políticas permissivas e restritivas, contorno por dono e papéis privilegiados, filtro silencioso, canais colaterais de integridade referencial, condições de corrida e custo de políticas com subconsultas.
- NIST, *SP 800-111: Guide to Storage Encryption Technologies for End User Devices* — https://csrc.nist.gov/pubs/sp/800/111/final — embasa: abordagens de cifra de disco, volume e arquivo e que a escolha depende das ameaças tratadas (apenas o resumo da página foi aberto).
- PCI Security Standards Council, FAQ sobre tornar o PAN ilegível quando armazenado — https://www.pcisecuritystandards.org/faqs/1222/ — embasa: somente o dado de conta de cartão precisa ficar ilegível, os demais elementos seguem protegidos pelos outros requisitos; numeração varia por versão do padrão.
