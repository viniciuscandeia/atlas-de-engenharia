---
assunto: tempo-dinheiro-e-identificadores
topico: propriedades-e-criterios-de-identificadores
resumo: "Propriedades que um identificador de entidade pode ter (unicidade, origem, opacidade, ordem, tamanho, estabilidade, exposição), conflitos entre elas e critérios para escolher e migrar a estratégia."
quando_ler: "ao definir como uma entidade nova será identificada, ao escolher entre ID sequencial, aleatório ou ordenável, ao expor IDs em API ou URL, ou ao planejar a troca do esquema de ID de um sistema em produção"
relacionados: [tempo-dinheiro-e-identificadores/11-identificadores-sequenciais, tempo-dinheiro-e-identificadores/12-identificadores-aleatorios, tempo-dinheiro-e-identificadores/13-identificadores-ordenaveis-por-tempo, tempo-dinheiro-e-identificadores/14-identificadores-expostos-e-legiveis, tempo-dinheiro-e-identificadores/19-antipadroes-e-criterios-de-escolha, banco-de-dados/04-chaves-e-integridade-referencial]
---
# Identificadores: propriedades e critérios de escolha

## Conceitos

**Identificador** é um símbolo que distingue uma entidade de todas as outras do seu escopo, durante toda a vida dela, mesmo que seus atributos mudem. Uma entidade é definida pela continuidade da identidade, não pelos atributos; confundir identidades corrompe dados (Evans). O modelo precisa declarar o que significa "ser a mesma coisa", e o identificador deve corresponder a essa distinção. Ele pode vir de fora (natural) ou ser um símbolo arbitrário criado pelo sistema (atribuído).

Este tópico trata do **espaço de decisão** sobre propriedades de um ID. Mecanismos concretos ficam nos irmãos: [sequenciais](./11-identificadores-sequenciais.md), [aleatórios](./12-identificadores-aleatorios.md), [ordenáveis por tempo](./13-identificadores-ordenaveis-por-tempo.md), [expostos e legíveis](./14-identificadores-expostos-e-legiveis.md). Chave primária e integridade referencial estão em [banco-de-dados/04](../banco-de-dados/04-chaves-e-integridade-referencial.md).

### Eixos de decisão

| Eixo | Opções | Pergunta que o eixo responde |
|---|---|---|
| Escopo de unicidade | tabela, tenant, sistema, global (entre sistemas) | Em que universo dois IDs iguais significam a mesma entidade? |
| Quem gera | banco, aplicação (servidor), cliente, serviço dedicado de IDs | Quem precisa conhecer o ID, e quando? |
| Quando gera | na construção do objeto (cedo) ou na persistência (tarde) | O ID é necessário antes de gravar? |
| Opacidade | opaco, ou com significado embutido (tipo, data, região, dígito verificador) | Alguém vai interpretar o ID? |
| Previsibilidade | adivinhável (sequencial) ou não (entropia suficiente) | Um terceiro pode derivar IDs válidos? |
| Ordenabilidade | sem ordem, ordem de criação aproximada, ordem estrita | A ordem do ID deve refletir a ordem de criação? |
| Tamanho | 32, 64, 128 bits, texto de tamanho variável | Quanto custa por linha, por índice e por referência? |
| Estabilidade | imutável por toda a vida, ou reatribuível | O ID pode mudar? Pode ser reaproveitado? |
| Exposição | só interno, só público, ambos | Quem vê o ID? |
| Multiplicidade | um ID por entidade ou vários (interno, público, externo de terceiros) | Quantos nomes a entidade tem? |

### Conflitos estruturais entre propriedades

- **Ordem de criação × ocultação de informação.** ID que ordena por criação revela ordem, ritmo e, se for derivado de relógio, o momento de criação. ID sem ordem esconde isso mas espalha as inserções no índice.
- **Geração sem coordenação × sequência densa.** Gerar em vários pontos sem comunicação elimina o ponto único, mas impede numeração contígua ou ordem estrita global.
- **Tamanho pequeno × unicidade global sem coordenação.** Espaço pequeno exige coordenação ou partição do espaço (faixas, prefixo de nó); espaço grande dispensa coordenação ao custo de bytes por linha e por índice.
- **Significado embutido × estabilidade.** Qualquer fato embutido no ID pode mudar no mundo real; o ID não muda. O resultado é um ID que mente.
- **Legibilidade humana × entropia.** Menos símbolos e alfabeto restrito reduzem o espaço; é preciso comprimento maior ou validação por dígito verificador.
- **Previsibilidade × facilidade operacional.** Sequenciais são fáceis de ler, comparar e depurar, e exatamente por isso são enumeráveis.
- **Uma só identidade × integração.** Um ID único por entidade simplifica; sistemas externos e clientes costumam impor o seu, e o sistema acaba com vários.

### Informação que um ID vaza

| Propriedade do ID | O que um observador infere |
|---|---|
| Sequencial por contador global | volume total, taxa de crescimento (dois IDs em dois instantes), existência de IDs vizinhos (enumeração) |
| Contém instante de criação | quando a entidade nasceu, e de qual gerador (se há id de nó) |
| Contém tipo, região, unidade | estrutura organizacional e geográfica |
| Derivado de dado pessoal (hash ou concatenação) | pode ser invertido por força bruta em espaço pequeno |
| Aleatório com entropia suficiente | nada além de existência, se confirmado por resposta da API |

Vazamento é problema quando o volume é dado competitivo (pedidos, clientes), quando o ritmo revela comportamento, quando a enumeração permite raspagem em massa, ou quando o instante de criação é sensível. Não é problema em IDs usados só dentro de um limite de confiança e nunca expostos. Enumerabilidade **não** substitui autorização: a defesa de acesso por objeto está em [seguranca-por-design](../seguranca-por-design/) e [identidade-e-acesso](../identidade-e-acesso/); aqui o ponto é apenas que ID imprevisível reduz descoberta, não concede nem nega acesso.

### Geração: quem, onde, quando

- **Pelo banco, na persistência (tarde).** Simples e sequencial por natureza; o objeto não tem ID até ser gravado. Obriga o código de domínio a lidar com "entidade sem identidade" (comparação, coleções, eventos montados antes de gravar) e acopla o ID à ida ao banco.
- **Pela aplicação, na construção (cedo).** O objeto nasce completo; o construtor recebe o ID. Permite montar vários objetos relacionados, montar eventos que referenciam o ID e gravar em lote sem ida ao banco para obter chaves. Montar não é publicar: o evento sai por tabela de saída gravada na mesma transação do estado ([escrita dupla e outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md)).
- **Pelo cliente.** Permite criação offline e repetição segura da operação (o mesmo ID reenviado identifica a mesma entidade). Custo: o servidor não pode confiar no valor (formato, colisão, escolha maliciosa), então deve validar e tratar conflito.
- **Por serviço dedicado de IDs ou outro contexto.** Útil para sequência global em dados particionados (um único ponto emite blocos ou números), com custo de disponibilidade e latência; a maior complexidade dos quatro modos (Vernon).
- **Fornecido pelo usuário ou por sistema externo.** Aparentemente simples, mas o ID passa a depender de um fato fora do controle do sistema (ver natural × atribuído).

### Natural × atribuído, sob a ótica da aplicação

Identificador natural vem do domínio (documento fiscal, e-mail, código de produto de um fornecedor). Parece estável, mas as regras do domínio podem mudar: valores são corrigidos, reemitidos, reaproveitados, ou nunca foram únicos como se supunha. O identificador atribuído é arbitrário e sob controle do sistema. Padrão dominante: **a identidade interna é atribuída; o identificador natural é atributo com restrição de unicidade quando o domínio a garante**, nunca a identidade. Um identificador natural continua útil como forma de busca e de deduplicação de cadastro, mas separado.

### Interno × público, e vários IDs por entidade

- **ID interno:** usado em tabelas, junções, filas e logs dentro do sistema dono; otimizado para armazenamento e índice.
- **ID público:** aparece em API, evento consumido por outros sistemas, URL, tela, e-mail, suporte; otimizado para opacidade, estabilidade de contrato e, quando preciso, legibilidade.
- **IDs externos:** os que terceiros atribuem à mesma entidade; guardados como atributos mapeados, com o par (sistema de origem, valor) como chave de busca.

Separar custa: coluna e índice extras, um passo de tradução em cada borda, risco de vazar o ID interno por descuido (logs, mensagens de erro, exportações), e dois contratos de unicidade a manter. Compra: liberdade para trocar o ID interno sem quebrar clientes, ocultação de volume e ordem, e formato público próprio (prefixo de tipo, codificação legível). Detalhes de formato público em [14](./14-identificadores-expostos-e-legiveis.md).

### Estabilidade, imutabilidade e reuso

Um ID estável referencia a entidade em logs, eventos, backups, links salvos e sistemas de terceiros. Mudá-lo quebra todas essas referências sem aviso. Reutilizar um ID liberado faz referências antigas apontarem silenciosamente para outra entidade: pior que quebrar. Exclusão da entidade não libera o ID.

### Nomes hierárquicos como identificador

Um identificador pode ser um caminho (`pai/ID-filho`) em vez de um valor solto. Vantagem: o nome carrega o contexto, serve a logs, autorização e operações longas, e o escopo de unicidade do filho é o pai. Custo: mover o recurso muda o nome (ver Regras). Convenção de formato: caracteres restritos e estáveis (ASCII minúsculo, sem necessidade de escape), tamanho máximo documentado, normalização consistente se houver Unicode.

## Regras

1. **DEVE** declarar, para cada entidade, o escopo de unicidade do ID (tabela, tenant, sistema, global). Porque: ID único só dentro de uma tabela colide ao juntar dados de várias fontes, mover entre partições ou integrar.
2. **DEVE** tornar o ID imutável após a criação e proibir setter público do ID. Porque: toda referência externa ao ID quebra se ele mudar.
3. **DEVE** tratar o ID como opaco para quem o consome: sem extrair tipo, instante ou ordem dele. Porque: o formato pode mudar e quem parseia fica preso a ele.
4. **DEVE** usar identidade atribuída (arbitrária) como identidade da entidade quando o domínio não garante unicidade e imutabilidade de um valor natural. Porque: valores naturais são corrigidos, reemitidos e reaproveitados.
5. **DEVE** guardar o identificador natural como atributo com restrição de unicidade (quando o domínio a garante), não como a identidade. Porque: preserva busca e deduplicação sem acoplar a identidade a ele.
6. **DEVE** validar qualquer ID recebido do cliente (formato, tamanho, alfabeto) e tratar conflito de ID já existente de forma definida. Porque: o cliente não é confiável nem coordenado.
7. **DEVE** tornar o formato, o alfabeto e o tamanho máximo do ID documentados no contrato de API. Porque: consumidores dimensionam colunas e validadores a partir disso.
8. **DEVE** nunca reaproveitar um ID depois da exclusão ou do arquivamento da entidade. Porque: referências antigas passariam a apontar para outra entidade sem erro.
9. **DEVE** gerar o ID com fonte de entropia criptograficamente segura quando a imprevisibilidade for requisito. Porque: geradores comuns são previsíveis a partir de poucas amostras.
10. **DEVERIA** gerar o ID na aplicação (ou no cliente) quando a entidade é criada junto de outras, monta eventos que referenciam o ID, é criada offline ou precisa de repetição segura. Porque: elimina ida ao banco para obter a chave e dá identidade desde a construção. A publicação do evento ocorre depois do commit, por tabela de saída ([outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md)).
11. **DEVERIA** separar ID interno de ID público quando o ID for exposto fora do limite de confiança e o ID interno tiver ordem, volume ou instante legíveis. Porque: contém o vazamento e permite trocar o interno sem quebrar clientes.
12. **DEVERIA** usar tipo de armazenamento binário de tamanho fixo para IDs de 128 bits, e a menor largura suficiente para IDs numéricos. Porque: texto dobra o espaço e piora a comparação em índices e chaves estrangeiras.
13. **DEVERIA** incluir um marcador de tipo no ID público (prefixo) quando houver vários tipos de recurso. Porque: erros de colagem em suporte e ferramentas internas aparecem de imediato. Na tabela do sistema dono, guarde o valor binário: a tabela já diz o tipo, e uma função única acrescenta e valida o prefixo na borda. Fora dela, o ID circula inteiro, com prefixo ([14](./14-identificadores-expostos-e-legiveis.md), regra 11).
14. **DEVERIA** dimensionar o espaço de IDs com margem de várias ordens de grandeza sobre o crescimento previsto, inclusive o gasto por falhas e descartes. Porque: estourar a largura de um ID já em uso é migração forçada.
15. **DEVERIA** versionar o esquema de ID (um discriminador de formato) quando houver chance real de convivência de dois formatos. Porque: permite migrar sem ambiguidade nem heurística de reconhecimento.
16. **EVITAR** embutir em IDs fatos mutáveis do mundo real (região, unidade, tipo de cliente, ano fiscal, dono). Porque: o fato muda, o ID não, e o ID passa a mentir; ou a mudança força reidentificação.
17. **EVITAR** usar o ID como credencial ou capacidade (segredo de acesso). Porque: IDs são logados, copiados e compartilhados; imprevisibilidade não substitui autorização.
18. **EVITAR** usar chave composta de atributos de negócio como identidade distribuída por várias tabelas e sistemas. Porque: propaga dados mutáveis por todas as referências.
19. **EVITAR** gerar IDs a partir de dado pessoal (hash direto de documento, e-mail, telefone). Porque: o espaço é pequeno e o resultado é reversível por enumeração, além de criar ligação entre sistemas.
20. **EVITAR** inventar formato próprio de ID quando um padrão adequado existe. Porque: formatos próprios costumam perder compatibilidade de armazenamento, consulta e ferramentas.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Um único banco, ID nunca sai do limite de confiança, volume não é sensível | ID interno sequencial numérico ([11](./11-identificadores-sequenciais.md)) | Considerar ID não sequencial ou separar interno de público |
| ID exposto em API, URL ou tela | ID público opaco, separado do interno ou aleatório com entropia suficiente ([14](./14-identificadores-expostos-e-legiveis.md)) | Se for só interno, manter um ID só |
| Criação offline, em lote, sem ida ao banco, ou com repetição segura | Gerar na aplicação ou no cliente, com ID único sem coordenação | Gerar no banco |
| Muitos geradores sem coordenação, escopo global | ID de 128 bits, aleatório ou ordenável por tempo ([12](./12-identificadores-aleatorios.md), [13](./13-identificadores-ordenaveis-por-tempo.md)) | Faixas por nó ou serviço de IDs com espaço menor |
| Tabela grande com inserção intensa e índice que precisa caber em memória | Preferir IDs com localidade de inserção (sequenciais ou ordenáveis por tempo) | Aleatório puro é aceitável se o conjunto de trabalho do índice cabe em memória |
| Precisa de ordem de criação no ID | Ordenável por tempo, aceitando vazar o instante | Coluna de criação separada e ID sem ordem |
| Numeração contígua exigida por regra de negócio (documento fiscal) | Contador dedicado, separado da identidade ([11](./11-identificadores-sequenciais.md)) | ID atribuído normal; número de documento como atributo |
| Valor natural disponível | Guardar como atributo único; identidade atribuída | Só usar como identidade se o domínio garantir unicidade, imutabilidade e nunca reuso, e mesmo assim preferir atribuída |
| Várias origens com IDs próprios para a mesma entidade | Tabela de mapeamento (sistema de origem, ID externo) para o ID interno | Um único ID global se todas as origens aceitarem o seu |
| Precisa legibilidade humana (ditado, digitação) | ID legível separado do ID de identidade, com dígito verificador | Não misturar na mesma coluna |
| Dados particionados por tenant e IDs precisam ser únicos só dentro do tenant | Unicidade no escopo (tenant, ID); ID de tenant faz parte do endereço | Unicidade global se houver junção entre tenants ([multi-tenancy](../multi-tenancy/)) |
| Trocar estratégia de ID em produção | Migração em fases (ver Exemplo) | Se o sistema não tem dependentes externos, troca direta com janela |

> Nota (posição minoritária): parte dos autores defende ID aleatório de 128 bits como padrão universal por simplicidade e compatibilidade com geração distribuída; outros defendem sequencial interno com ID público separado como padrão. A posição dominante em sistemas com índice grande é que inserção aleatória tem custo mensurável e que o padrão deve respeitar o perfil de escrita; aleatório puro continua razoável quando o volume é baixo ou o índice cabe em memória.

> Nota (posição minoritária): alguns defendem identificadores naturais como identidade quando o domínio os controla (por exemplo, o domínio é o emissor do código). Mesmo nesse caso, a posição dominante mantém uma identidade atribuída por trás, pois emissor e regras podem mudar.

## Checklist

**Ao planejar**

- [ ] Escopo de unicidade declarado por entidade (tabela, tenant, sistema, global).
- [ ] Definido quem gera o ID e em que momento (construção ou persistência).
- [ ] Definido se a entidade precisa de ID antes de gravar (eventos, lote, offline, repetição segura).
- [ ] Respondido o que o ID vaza (volume, ordem, instante) e se isso importa.
- [ ] Decidido se há ID interno e ID público e onde ocorre a tradução.
- [ ] Decidida a largura do ID com margem de crescimento e custo por índice e chave estrangeira.
- [ ] Listados os identificadores naturais e externos como atributos únicos ou mapeamentos.
- [ ] Nenhum fato mutável embutido no ID.
- [ ] Formato, alfabeto e tamanho máximo documentados no contrato.
- [ ] Definida regra de nunca reaproveitar ID.
- [ ] Previsto como o esquema de ID poderá ser trocado (discriminador de formato, tradução na borda).

**Ao revisar**

- [ ] Nenhum código interpreta o conteúdo do ID (tipo, data, região).
- [ ] ID não é alterável após a criação (sem setter, sem UPDATE da coluna).
- [ ] IDs recebidos do cliente são validados e conflito tem resposta definida.
- [ ] ID interno não aparece em API, URL, mensagem de erro nem exportação pública.
- [ ] Geradores usam fonte segura onde imprevisibilidade é requisito.
- [ ] Armazenamento usa tipo compacto, sem texto onde um binário serviria.
- [ ] Todas as referências (tabelas, eventos, filas, caches) usam o mesmo tipo e largura.
- [ ] Autorização por objeto não depende de o ID ser difícil de adivinhar.
- [ ] Logs não misturam ID interno e público sem rótulo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Código faz `substring` ou `split` no ID para descobrir tipo, região ou data | Mover o fato para atributo; ID opaco; discriminador de formato se precisar convivência |
| Documento de negócio usado como identidade e reemitido ou corrigido; cascata de UPDATE em chaves estrangeiras | Identidade atribuída; documento como atributo único com histórico |
| API expõe contador global (`/pedidos/1042`) e concorrente estima volume pela diferença | ID público opaco separado do interno |
| Colunas de ID de larguras diferentes entre tabelas, com conversões implícitas | Padronizar o tipo por entidade; revisar junções |
| Largura de ID esgotada ou próxima do limite em tabela grande | Migração em fases para largura maior (ver Exemplo) |
| ID reaproveitado após exclusão; link antigo abre outro registro | Nunca reusar; reservar números liberados |
| Servidor aceita o ID do cliente sem validação; um cliente sobrescreve ou colide com outro | Validar, escopar por tenant, tratar conflito, ou gerar no servidor |
| Hash de dado pessoal como ID, descoberto por enumeração | ID atribuído aleatório; dado pessoal como atributo |
| ID tratado como segredo de convite ou acesso | Token de acesso separado, com expiração e revogação |
| Dois IDs "para a mesma coisa" sem mapeamento definido; duplicados entre sistemas | Tabela de mapeamento (origem, ID externo) e regra de resolução |
| Tabela do sistema dono guarda o ID de 128 bits como texto prefixado e compara texto | Guardar o valor binário; formatar e analisar o prefixo em função única na borda ([14](./14-identificadores-expostos-e-legiveis.md), regra 11) |
| Escolha de ID guiada por moda sem considerar perfil de escrita e tamanho de índice | Medir inserção e tamanho do índice com o volume previsto; escolher por propriedade necessária |

## Exemplo agnóstico

### Esquema neutro: identidade interna, pública e externa

```sql
-- entidade: PEDIDO
-- id_interno: gerado na aplicação (construção do objeto), 128 bits, binário
-- id_publico: opaco; prefixo de tipo acrescentado e validado na borda
-- numero_documento: natural, único quando emitido; NÃO é a identidade

CREATE TABLE pedido (
  id_interno       BINARIO(16)  PRIMARY KEY,
  id_publico       BINARIO(16)  NOT NULL UNIQUE,   -- aleatório, imutável
  tenant_id        BINARIO(16)  NOT NULL,
  numero_documento TEXTO        NULL,               -- natural, atributo
  criado_em        INSTANTE     NOT NULL,           -- fato de criação fora do ID
  UNIQUE (tenant_id, numero_documento)
);

CREATE TABLE pedido_id_externo (
  sistema_origem   TEXTO       NOT NULL,
  id_externo       TEXTO       NOT NULL,
  id_interno       BINARIO(16) NOT NULL REFERENCES pedido(id_interno),
  PRIMARY KEY (sistema_origem, id_externo)
);
```

### Geração na aplicação, com ID cedo

```
função criar_pedido(tenant, itens):
    id_interno = gerar_id_128_bits()          # sem ida ao banco
    id_publico = gerar_aleatorio_seguro(16)
    pedido     = Pedido(id_interno, id_publico, tenant, itens)   # construtor exige o ID
    pedido.registrar_evento(PedidoCriado(pedido.id_publico))     # só monta; nada é publicado aqui
    repositório.gravar(pedido)    # uma transação: estado do pedido + linha na tabela de saída
    # um retransmissor publica a linha depois do commit; se gravar falhar, não há evento
```

O ID nasce no servidor, então repetir a chamada depois de uma resposta perdida cria outro pedido. Se o chamador repete, use o ID do cliente (abaixo) ou uma [chave de idempotência](../apis-e-contratos/12-idempotency-keys.md).

### ID recebido do cliente

```
função criar_com_id_do_cliente(tenant, id_cliente, dados):
    se não formato_valido(id_cliente):  rejeitar(400)
    resumo = hash(forma_canonica(dados))
    # único(tenant, id_cliente): o ID de outro tenant não colide nem revela que existe
    se inserir_se_ausente(tenant, id_cliente, dados, resumo_criacao = resumo):
        devolver(201)
    existente = repositório.buscar(tenant, id_cliente)
    se existente.resumo_criacao == resumo: devolver(existente)    # repetição segura
    senão:                                 rejeitar(409)          # mesmo ID, conteúdo diferente
```

Inserir primeiro e decidir pelo resultado: com buscar antes de gravar, duas repetições simultâneas passam ambas pela busca vazia ([condições de corrida](../concorrencia-e-estado/02-condicoes-de-corrida.md)). O resumo é o da criação: comparar com os dados atuais recusaria a repetição de um registro já editado.

### Troca de esquema de ID em produção (expandir, migrar, contrair)

```
Fase 0  Decidir o novo ID e a largura. Descobrir TODOS os consumidores do ID antigo
        (tabelas, índices, filas, caches, eventos, logs, relatórios, clientes, parceiros).
Fase 1  EXPANDIR  Adicionar coluna novo_id (anulável, único quando preenchida).
        Escrever os dois IDs em todo caminho de criação (dupla escrita).
Fase 2  PREENCHER Backfill em lotes pequenos, retomável, com monitoramento de lag.
        Tabela de tradução (id_antigo, novo_id) mantida durante a migração.
Fase 3  PROPAGAR  Adicionar colunas novo_id nas tabelas filhas e preencher.
        Mudar leituras para aceitar os dois IDs na borda (API aceita antigo e novo;
        resposta passa a devolver o novo, mantendo o antigo como alias).
Fase 4  TROCAR    Mudar chaves, índices e restrições para o novo ID.
        Verificar cobertura: nenhuma linha sem novo_id; nenhuma referência órfã.
Fase 5  CONTRAIR  Parar de escrever o antigo. Manter alias de tradução na borda enquanto
        houver cliente usando o ID antigo (links salvos, parceiros). Só então remover.
Critério de reversão em cada fase: o antigo continua sendo escrito até a Fase 5.
```

## Referências

**Livros**

- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, parte "Model-Driven Design", padrão Entities (via resumo oficial do autor, "Domain-Driven Design Reference") — https://domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: entidade definida por identidade e não por atributos, identidade pode vir de fora ou ser arbitrária e atribuída, "mistaken identity can lead to data corruption", o modelo define o que é ser a mesma coisa.
- Vaughn Vernon, *Implementing Domain-Driven Design*, cap. 5 (Entities), "Unique Identity" (não aberto: citado por conhecimento consolidado; as quatro estratégias de geração, a identidade cedo ou tarde, a identidade substituta e a estabilidade confirmadas por resumos secundários e pela busca; a página da editora recusou acesso) — embasa: geração por usuário, aplicação, persistência ou outro contexto; identidade cedo (construtor) versus tarde (persistência); identidade estável; confirmado por outra fonte aberta (Evans, acima).
- Martin Kleppmann, *Designing Data-Intensive Applications* (não aberto: citado por conhecimento consolidado; caps. 5 e 6 sobre geração distribuída de chaves e particionamento) — embasa apenas o contexto geral de unicidade sem coordenação; sem regra específica deste tópico dependente dele.

**Artigos/papers**

- P. Davis, K. Peabody, B. Leach, "RFC 9562: Universally Unique IDentifiers (UUIDs)", IETF, 2024 — https://www.rfc-editor.org/rfc/rfc9562.html — embasa: identificador de 128 bits sem registro central; versões por tempo, nome e aleatória; recomendação de preferir a ordenável por tempo às versões antigas por tempo; armazenar como binário de 128 bits; localidade de índice; privacidade; tratar como opaco; não usar como capacidade de segurança. (Lidos os primeiros ~100 mil caracteres.)

**Blogs**

- Brandur Leach, "Identity Crisis: Sequence v. UUID as Primary Key" — https://brandur.org/nanoglyphs/026-ids — embasa: tamanho 64 versus 128 bits, localidade de inserção em índice, vazamento de volume e enumeração com sequência, geração distribuída e idempotência com ID aleatório, prefixos de tipo na apresentação, desaconselhar formatos próprios.
- Flickr Engineering, "Ticket Servers: Distributed Unique Primary Keys on the Cheap" — https://code.flickr.net/2010/02/08/ticket-servers-distributed-unique-primary-keys-on-the-cheap/ — embasa: requisitos de unicidade global em dados particionados, IDs pequenos, serviço dedicado de IDs, sequências separadas por tipo de entidade, limitações (ponto central) e alta disponibilidade por pares e ímpares.

**Sites/guias de referência**

- Google, "AIP-122: Resource names" — https://google.aip.dev/122 — embasa: nomes hierárquicos como identificador, unicidade no escopo da API, caracteres e tamanho documentados, evitar caracteres que exijam escape, campo de nome somente de saída, alias com resposta sempre canônica, nome completo persistente entre versões.
