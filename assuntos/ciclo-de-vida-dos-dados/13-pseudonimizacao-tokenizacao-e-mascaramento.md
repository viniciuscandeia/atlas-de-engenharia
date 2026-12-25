---
assunto: ciclo-de-vida-dos-dados
topico: pseudonimizacao-tokenizacao-e-mascaramento
resumo: "Técnicas reversíveis ou parcialmente reversíveis para reduzir a exposição de identificadores: pseudônimo derivado com chave, token com cofre, preservação de formato, guarda da informação adicional, consistência entre sistemas, rotação, mascaramento estático e limites frente à reidentificação."
quando_ler: "ao decidir como armazenar, compartilhar ou analisar identificadores pessoais ou sensíveis sem expor o valor original, ao reduzir o escopo de exclusão e retenção, ou ao projetar um serviço de tokenização"
relacionados: [ciclo-de-vida-dos-dados/01-fundamentos-do-ciclo-de-vida-dos-dados, ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados, ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/12-anonimizacao, ciclo-de-vida-dos-dados/14-dados-de-producao-fora-de-producao, ciclo-de-vida-dos-dados/15-direitos-do-titular, seguranca-por-design, engenharia-de-dados-e-analitica]
---
# Pseudonimização, tokenização e mascaramento

## Conceitos

**Pseudonimização** é a transformação do dado de modo que ele não possa mais ser atribuído a uma pessoa específica sem o uso de **informação adicional**, desde que essa informação seja mantida separada e protegida por medidas técnicas e organizacionais. Duas partes importam: (1) a transformação do dado e (2) a separação e o controle da informação adicional. Sem a segunda, só há substituição de campos.

**Pseudônimo**: identificador novo que substitui um identificador original e só se liga à pessoa por meio da informação adicional.

**Informação adicional** (também chamada de segredo de pseudonimização): tudo que permite atribuir o dado à pessoa. Inclui chaves, tabelas de correspondência entre pseudônimo e valor original, o dado original se ele ainda for retido, e parâmetros secretos da função. É ela que deve ser isolada.

**Domínio de pseudonimização**: o contexto (pessoas, sistemas, redes, organizações) do qual se quer impedir a atribuição. Pode ser uma equipe, um destinatário externo, todos os destinatários previstos ou qualquer terceiro não autorizado. A escolha define quais meios de reidentificação precisam ser considerados e quanto do dado ainda precisa ser alterado (quase-identificadores).

**Tokenização**: substituição de um valor sensível por um substituto (token) sem valor para um atacante; a operação inversa é a destokenização. É uma forma de pseudonimização em que a reversão fica concentrada em um serviço dedicado. Dois desenhos:

- **Com cofre**: o token é gerado sem relação matemática com o original (sequência ou aleatório) e o par é guardado em um repositório protegido. A reversão é uma consulta.
- **Sem cofre**: o token é derivado do original por função criptográfica com chave (cifra reversível ou função de mão única com chave). Não há tabela, mas a chave passa a ser o segredo crítico.

**Famílias de transformação** (as fontes convergem nesta divisão):

| Técnica | Reversível? | Natureza | Observação |
|---|---|---|---|
| Contador | só com tabela | tabela | simples; a ordem vaza informação; escala mal |
| Número aleatório | só com tabela | tabela | proteção forte; exige tabela e tratamento de colisão |
| Hash criptográfico sem chave | não | função | fraco: vulnerável a força bruta e dicionário quando o espaço de entrada é pequeno |
| Código de autenticação com chave (MAC) | não (mão única) | função + segredo | robusto; se o original não for guardado, não há reversão |
| Cifra simétrica | sim, com a chave | função + segredo | a mesma chave pseudonimiza e reverte; o operador sempre pode reverter |
| Cifra que preserva formato | sim, com a chave | função + segredo | saída com o mesmo tamanho e alfabeto da entrada; domínios pequenos pedem cuidado |

**Políticas de pseudonimização** (independem da técnica):

- **Determinística**: o mesmo identificador gera sempre o mesmo pseudônimo, em todas as bases. Permite junção; permite ligar registros.
- **Randomizada por documento**: cada ocorrência recebe um pseudônimo diferente, mas o mapeamento do identificador para o conjunto de pseudônimos é conhecido pelo operador. Utilidade intermediária.
- **Totalmente randomizada**: cada ocorrência recebe pseudônimo novo e independente. Máxima proteção; impede comparação entre bases.

**Escopos de consistência** (quanto o pseudônimo é reutilizado):

- **Pseudônimo de pessoa**: um por indivíduo, em todos os dados e por tempo longo. Maior risco de atribuição.
- **Pseudônimo de relacionamento**: um por pessoa e por papel ou finalidade (cliente, funcionário); a chave ou tabela vive enquanto a relação durar.
- **Pseudônimo de transação**: novo a cada evento. Melhor para minimização; impede ligação entre eventos.

**Mascaramento estático**: geração de uma cópia do conjunto de dados em que valores sensíveis são substituídos, embaralhados, generalizados ou ruidosos, de forma permanente na cópia. Serve para ambientes secundários (desenvolvimento, teste, treinamento, análise). A cópia mascarada pode ou não ser reversível, conforme a técnica. Mascaramento dinâmico (aplicado na leitura, por controle de acesso) fica em [segurança por design](../seguranca-por-design/).

**Por que a técnica existe no ciclo de vida**: dado pseudonimizado continua sendo dado pessoal, porque a informação adicional permite atribuí-lo. O ganho não é sair do alcance das obrigações, e sim reduzir risco e superfície: menos sistemas e pessoas veem o identificador real, um vazamento do conjunto pseudonimizado causa menos dano, usos incompatíveis com a finalidade ficam mais difíceis e o identificador real passa a existir em poucos lugares. Para o ciclo de vida isso se traduz em um ponto de concentração: apagar ou revogar o vínculo em um lugar corta a ligação em todos os que guardam só o pseudônimo, desde que o pseudônimo não possa ser reconstruído (ver Regras 8 a 10 e [propagação da exclusão](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)).

**Fronteira com anonimização**: se a informação adicional for destruída, o dado só vira anônimo quando as condições de anonimato forem atendidas de fato, o que inclui quase-identificadores e combinações de atributos. Pseudonimizar e depois apagar a chave não equivale, por si só, a anonimizar. Ver [anonimização e risco de reidentificação](./12-anonimizacao.md).

**Limites**: (a) o pseudônimo não esconde atributos que sozinhos ou combinados identificam (idade, localização, profissão, trajetória); (b) quem conhece atributos de uma pessoa pode reencontrá-la sem tocar na chave; (c) a junção de registros por um pseudônimo estável aumenta a quantidade de atributos disponíveis e, com ela, o risco de reidentificação; (d) os próprios segredos de pseudonimização podem ser dado pessoal.

## Regras

1. **DEVE** tratar pseudonimização como transformação mais separação da informação adicional. Porque: sem a separação e o controle de acesso ao segredo, o dado pode ser atribuído por quem o recebe e a técnica não reduz risco algum.
2. **DEVE** tratar dado pseudonimizado como dado pessoal em inventário, retenção, direitos do titular e incidentes. Porque: ele continua atribuível a alguém com a informação adicional, e a regulação o trata assim.
3. **DEVE** usar segredo para derivar pseudônimo a partir de identificador (chave, parâmetro secreto) ou então gerar pseudônimo aleatório e guardar a tabela. Porque: quem conhece a função e o identificador de uma pessoa não pode conseguir calcular o pseudônimo e localizar os dados dela.
4. **EVITAR** hash sem chave sobre identificador de espaço pequeno ou previsível (documento nacional, e-mail, telefone, nome, data de nascimento). Porque: o atacante aplica a mesma função a todos os valores possíveis ou a uma lista conhecida e compara com o conjunto; é ataque de dicionário e de força bruta, trivial nesses espaços. Acrescentar sal comum ou aplicar o hash duas vezes não resolve; o que resolve é um segredo de alta entropia.
5. **DEVE** gerar chaves e parâmetros secretos com entropia suficiente e nunca derivá-los de valores adivinháveis (data da execução, nome do projeto). Porque: segredo previsível equivale a ausência de segredo.
6. **DEVE** gerar pseudônimos de tabela com fonte aleatória criptograficamente segura quando a previsão de um pseudônimo a partir de outros permitir atribuição. Porque: sequências e geradores fracos deixam inferir os demais valores.
7. **DEVE** manter a informação adicional separada do dado pseudonimizado, em outro domínio de acesso, outra rede, outro conjunto de credenciais e, quando o risco pedir, outra organização ou custódia dividida. Porque: se a mesma pessoa, conta ou sistema alcança os dois, a atribuição está um passo adiante.
8. **DEVE** concentrar a reversão em um único serviço com autenticação forte, autorização por finalidade, limite de taxa, registro de cada operação e alerta de padrão anômalo. Porque: a operação inversa é o ponto de maior risco e o principal alvo; o cofre e as chaves não podem ser alcançados fora dele.
9. **DEVE** escolher o escopo de consistência mais estreito que atenda à finalidade, na ordem de preferência transação, relacionamento, pessoa. Porque: cada ampliação aumenta a possibilidade de ligar registros e de reidentificar por combinação de atributos.
10. **DEVE** separar domínios pelo menos por finalidade e por organização quando não houver necessidade de ligar dados, usando segredos distintos por domínio. Porque: o mesmo pseudônimo em dois lugares transforma ambos em um só conjunto atribuível.
11. **DEVE** tratar quase-identificadores além do identificador direto (remover, generalizar, aplicar ruído ou reduzir quem os vê). Porque: quem conhece atributos de uma pessoa pode atribuir o registro sem tocar na chave.
12. **DEVE** definir o domínio de pseudonimização antes de escolher a técnica: quem se quer impedir de atribuir e com que meios. Porque: proteger contra uma equipe interna e contra um invasor externo exige níveis diferentes de alteração do dado.
13. **DEVE** ter plano de rotação e de troca de algoritmo, incluindo como recalcular os pseudônimos já emitidos sem reconstituir o dado original (aplicar uma segunda função com chave sobre o pseudônimo antigo, ou tabela de transição). Porque: algoritmos e parâmetros envelhecem e chaves vazam; sem plano a troca é migração em massa com o dado em claro.
14. **DEVERIA** preferir função de mão única com chave quando a reversão não for necessária, e cifra reversível ou token com cofre só quando houver necessidade de recuperar o original. Porque: o que não pode ser revertido não pode ser exigido nem vazado por quem tem acesso à chave; a necessidade de reverter deve ser justificada.
15. **DEVERIA** gerar pseudônimo no ponto de coleta ou em um proxy dedicado, antes de o dado chegar a quem não precisa do original. Porque: reduz o número de sistemas que viram parte do escopo do dado original.
16. **DEVE** garantir que tokens sejam distinguíveis de valores reais por um mecanismo conhecido dos consumidores e verificável por ferramenta, mesmo quando preservam o formato. Porque: sem isso, valores reais passam por token e ficam sem proteção, e a auditoria de escopo erra.
17. **DEVE** proibir a tokenização (ou qualquer armazenamento) de dados que a regulação setorial proíbe de reter, como códigos de verificação de cartão. Porque: tokenizar não torna lícito reter o que não pode ser retido.
18. **DEVE** testar a ausência do valor original em todo componente que deveria ter só o token (bancos, logs, filas, cópias, exportações, caches, telemetria). Porque: o ganho de escopo só existe se o original não puder ser recuperado fora do serviço de tokenização.
19. **DEVE** excluir ou invalidar a informação adicional conforme a política de retenção e a exclusão do titular, registrando o efeito. Porque: é ela que mantém o dado atribuível; apagar só o dado pseudonimizado deixa o vínculo.
20. **DEVE** gerar cópias mascaradas para ambientes secundários por processo repetível e com verificação de que não restou valor sensível ou combinação reidentificável. Porque: máscara manual ou parcial vaza; ver [dados de produção fora de produção](./14-dados-de-producao-fora-de-producao.md).
21. **EVITAR** compartilhar o mesmo segredo de pseudonimização entre várias organizações para permitir junção. Porque: multiplica os locais de custódia, permite que cada uma atribua os registros das outras e dificulta a renovação; prefira serviço de confiança, segredo dividido ou cálculo de interseção que não revele identificadores.
22. **EVITAR** declarar o dado anônimo porque a chave foi destruída ou porque se usou pseudônimo. Porque: anonimato exige avaliar o conjunto restante contra reidentificação (ver [anonimização](./12-anonimizacao.md)).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Não precisa reverter, mas precisa juntar registros entre sistemas ou ao longo do tempo | Pseudônimo determinístico por função de mão única com chave, com escopo de consistência estreito | Se não precisa juntar, use pseudônimo de transação (novo a cada evento) |
| Precisa reverter para o valor original, em operações autorizadas e pontuais | Token com cofre, ou cifra reversível com a chave isolada, atrás de serviço de reversão | Se não precisa mais, descarte o original e ficam só funções de mão única |
| Muitos sistemas legados validam formato (tamanho, alfabeto, dígito verificador) e não podem mudar | Token que preserva formato (aleatório com cofre ou cifra que preserva formato), com distinguibilidade garantida | Se os sistemas aceitam valor opaco, use token opaco de comprimento fixo; é mais simples e mais seguro |
| Domínio de valores pequeno (poucos milhões de possibilidades ou menos) | Segredo forte e política totalmente randomizada ou tabela com aleatórios; evite cifra que preserva formato e qualquer função direta | Domínio grande e entropia alta tornam determinístico com chave aceitável |
| Escala muito grande, latência baixa, vários consumidores | Token sem cofre (derivado) ou cache controlado do serviço; custódia forte da chave | Escala moderada e risco alto: token aleatório com cofre, sem relação matemática com o original |
| Risco principal é vazamento do conjunto de dados | Pseudônimos aleatórios (cofre) ou chave inalcançável por quem opera o banco; trate quase-identificadores | Risco principal é uso indevido interno: segregação de funções e domínio pequeno bastam |
| Dados vão para outra organização | Pseudonimizar na origem com segredo que não sai; contrato mais controle técnico | Se a outra parte precisar do original, não é caso de pseudonimização para ela |
| Cada organização tem o seu pseudônimo e é preciso ligá-los | Serviço de confiança que mapeia, segredo dividido, ou interseção privada de conjuntos | Compartilhar o mesmo segredo só com baixo risco e rotação definida |
| Ambiente de teste ou análise precisa de dados realistas | Mascaramento estático repetível, com consistência referencial por regra | Dados sintéticos quando a distribuição real não for necessária |
| Pedido de exclusão do titular | Se há token com cofre ou tabela, remover o vínculo e seguir a política de retenção do que restar | Se o pseudônimo é derivado de chave global e o original ainda existe em outro lugar, o vínculo não se rompe só apagando uma linha; trate por escopo de chave ou por recálculo |

> Nota (posição minoritária): parte da prática de mercado em pagamentos trata o token como fora de escopo de controles de dados sensíveis desde que o original não seja recuperável pelo ambiente. Na regulação de proteção de dados pessoais, a posição dominante é que o pseudônimo continua sendo dado pessoal enquanto houver meios razoáveis de atribuição, mesmo que o ambiente que o guarda não tenha acesso ao cofre. Adote a segunda para obrigações de titular e a primeira apenas para reduzir escopo de controles técnicos setoriais.

> Nota (jurisprudência europeia, situação em dezembro de 2026): em 4 de setembro de 2025 o Tribunal de Justiça da União Europeia decidiu que o dado pseudonimizado não é pessoal em todo caso e para toda pessoa. Para quem guarda a informação adicional, continua pessoal; para um destinatário que não pode desfazer a medida nem identificar por outros meios, pode não ser. O dever de informar sobre o destinatário é avaliado na coleta e do ponto de vista do controlador. Regra do projeto: quem pseudonimiza trata sempre como pessoal, e só trata como não pessoal na mão do destinatário com avaliação jurídica registrada.

> Nota (posição minoritária): alguns materiais aceitam, em casos isolados, hash simples de identificador com sal; a posição dominante e adotada aqui é que o sal não impede o ataque quando o espaço de entradas é pequeno ou previsível, e que o que protege é um segredo de alta entropia.

> Nota (posição minoritária): compartilhar o segredo entre controladores é descrito como o caminho mais simples para junção, mas é desaconselhado em geral por aumentar locais de custódia e por permitir que cada parte reverta dados das outras.

## Checklist

**Ao planejar**

- [ ] Objetivo declarado (minimizar exposição interna, proteger contra vazamento, compartilhar com terceiro, reduzir escopo de controles, simplificar exclusão)?
- [ ] Domínio de pseudonimização definido (quem não pode atribuir) e meios considerados (atributos conhecidos, fontes públicas)?
- [ ] Necessidade de reversão justificada e limitada a papéis e finalidades nomeados?
- [ ] Necessidade de junção entre sistemas ou no tempo decidida, com o escopo de consistência mais estreito possível?
- [ ] Técnica e política escolhidas conforme a tabela de decisões (mão única com chave, token com cofre, cifra, preservação de formato)?
- [ ] Informação adicional inventariada (chaves, tabelas, original retido) e isolada em domínio próprio?
- [ ] Quase-identificadores listados e tratados?
- [ ] Plano de rotação de chave, troca de algoritmo e migração de pseudônimos existentes?
- [ ] Efeito sobre retenção, exclusão e atendimento ao titular descrito (quem guarda o vínculo e quando ele morre)?
- [ ] Onde o pseudônimo é gerado (origem, proxy, serviço central) e quem nunca vê o original?

**Ao revisar**

- [ ] Não há hash sem chave sobre identificador previsível?
- [ ] Segredo com entropia adequada, guardado fora do alcance de quem opera os dados pseudonimizados?
- [ ] Reversão só por serviço dedicado, com autenticação, autorização por finalidade, limite de taxa, log e alerta?
- [ ] Varredura confirma que o original não aparece em logs, filas, cópias, exportações, caches e telemetria?
- [ ] Token distinguível de valor real por mecanismo documentado?
- [ ] Domínios distintos usam segredos distintos?
- [ ] Cópias mascaradas verificadas contra valores sensíveis e combinações reidentificáveis?
- [ ] Teste de exclusão: após remover o vínculo de um titular, nenhum sistema consegue reatribuir o registro?
- [ ] Dado pseudonimizado consta no inventário como dado pessoal e entra nos fluxos de direitos do titular?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Coluna "id_anonimo" que é o hash do documento ou do e-mail | Trocar por função com chave (segredo de alta entropia) ou token aleatório com cofre; recalcular os existentes |
| Chave de derivação no mesmo repositório, banco ou conta que os dados pseudonimizados | Mover a chave para custódia separada com acesso distinto e registro de uso |
| Todos os times e ambientes usam o mesmo pseudônimo para a mesma pessoa | Segredos por domínio e por finalidade; pseudônimo de relacionamento ou de transação |
| Cofre de tokens acessível por consulta direta ao banco ou por qualquer aplicação | Reversão só por serviço dedicado, com autorização por finalidade e limite de taxa |
| Token que preserva formato e ninguém sabe se um dado é token ou valor real | Marca, faixa reservada ou verificação por serviço para distinguir; varrer por valores reais |
| Tabela de correspondência guardada junto da base analítica "para facilitar" | Separar; a tabela é a informação adicional |
| Pseudônimo sequencial exposto em URL ou relatório | Substituir por aleatório; a ordem vaza informação e permite enumeração |
| Dado "anonimizado" por troca de nome e CPF, com data de nascimento, CEP e profissão mantidos | Tratar quase-identificadores (generalizar, remover, ruído) ou considerar o dado pseudonimizado, não anônimo |
| Cifra que preserva formato em campo de poucos valores possíveis | Usar tabela com aleatórios ou aumentar o domínio; domínios pequenos são enumeráveis |
| Chave de pseudonimização nunca rotacionada e sem plano de rotação | Definir ciclo de rotação e mecanismo de migração sem reconstituir o original |
| Cópia mascarada para desenvolvimento gerada à mão e reaproveitada por anos | Pipeline repetível de mascaramento, com verificação automática e prazo de validade da cópia |
| Pedido de exclusão atendido apagando só a linha no sistema de origem, enquanto o pseudônimo continua em bases derivadas | Remover o vínculo no ponto de concentração e propagar conforme [propagação da exclusão](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md) |
| Dado pseudonimizado fora do inventário e das políticas de retenção "porque não é pessoal" | Inventariar como pessoal; aplicar retenção e direitos do titular |
| Dois parceiros trocam o mesmo segredo para ligar bases | Serviço de confiança, segredo dividido ou interseção privada |

## Exemplo agnóstico

Esquema neutro de um serviço de pseudonimização com duas modalidades. A reversão é restrita e registrada; a derivação usa segredo por domínio.

```text
# ----- Esquema -----
tabela cofre_token (
  token          texto PRIMARY KEY,   -- aleatório, sem relação com o original
  dominio        texto NOT NULL,      -- finalidade ou organização
  valor_cifrado  bytes NULL,          -- original cifrado com chave do domínio; nulo após romper o vínculo
  impressao      bytes NULL,          -- impressão com chave, para reutilizar o token; nula após romper o vínculo
  criado_em      timestamp NOT NULL,
  revogado_em    timestamp NULL       -- quando o vínculo é rompido (exclusão ou fim de retenção)
)
índice único (dominio, impressao) onde revogado_em é nulo
restrição: revogado_em é nulo, ou valor_cifrado e impressao são nulos

# ----- Modalidade A: pseudônimo derivado, sem reversão -----
função pseudonimo_derivado(dominio, identificador):
    chave = cofre_de_chaves.obter("pseudo", dominio)       # segredo distinto por domínio, alta entropia
    id_normalizado = normalizar(identificador)              # mesma regra em todos os produtores
    return codificar(mac_com_chave(chave, id_normalizado))  # mão única; nada a reverter

# ----- Modalidade B: token com cofre, reversível -----
função tokenizar(solicitante, dominio, valor):
    autorizar(solicitante, "tokenizar", dominio) ou falhar_e_registrar()
    chave_dominio = cofre_de_chaves.obter("cofre", dominio)
    imp = impressao_cega(cofre_de_chaves.obter("impressao", dominio), normalizar(valor))
    existente = cofre_token.buscar(dominio, imp)
    se existente e não revogado: return existente.token       # política determinística no domínio
    token = gerar_aleatorio_seguro(tamanho_fixo, alfabeto_ou_formato_exigido)
    enquanto cofre_token.existe(token): token = gerar_aleatorio_seguro(...)  # colisão
    gravar(token, dominio, cifrar(chave_dominio, valor), imp)
    se violou o índice de (dominio, impressao): return cofre_token.buscar(dominio, imp).token   # outro chegou antes
    registrar_auditoria("tokenizar", solicitante, dominio, token)  # sem o valor
    return token

função destokenizar(solicitante, dominio, token, finalidade):
    autorizar(solicitante, "destokenizar", dominio, finalidade) ou falhar_e_registrar()
    limitar_taxa(solicitante)                                 # impede varredura em massa
    reg = cofre_token.buscar(token, dominio)
    se reg é nulo ou reg.revogado_em não é nulo: falhar_e_registrar()
    registrar_auditoria("destokenizar", solicitante, dominio, token, finalidade)
    return decifrar(cofre_de_chaves.obter("cofre", dominio), reg.valor_cifrado)

# ----- Exclusão de titular -----
função romper_vinculo(solicitante, ordem_id, valor):          # repetível; ordem_id vem do pedido (tópico 07)
    autorizar(solicitante, "romper_vinculo") ou falhar_e_registrar()
    registro_de_eliminacoes.garantir_ordem(ordem_id)           # tópico 11: reaplicada se o cofre for restaurado
    regs = para cada domínio: cofre_token.buscar(dominio, impressao_cega(chave de impressão do domínio, normalizar(valor)))
    lic = autorizar_descarte("cofre_token", ordem_id, regs, "pedido_titular")     # tópico 04
    transacao: para cada reg em lic.permitidos:
        reg.valor_cifrado = nulo ; reg.impressao = nula ; reg.revogado_em = agora()
        registrar_auditoria("romper_vinculo", reg.dominio, reg.token)
    encerrar_licenca(lic, executada)
    se nada ficou bloqueado: registro_de_eliminacoes.concluir(ordem_id, "cofre_token", agora())
    # o vínculo só está rompido quando nem o valor nem qualquer derivado dele permanece no cofre: com a impressão
    # guardada, quem tem o identificador e a chave reencontra o token. Os atributos que restam nos outros sistemas
    # ainda podem identificar (regras 11 e 22).
    # Modalidade A não tem linha a apagar: enquanto a chave do domínio existir, o pseudônimo é recalculável;
    # eliminar pelos registros que o carregam ou usar chave por titular.

# ----- Mascaramento estático para ambiente secundário -----
para cada tabela em conjunto_mascarado:
    para cada coluna sensível:
        regra = catalogo.regra(coluna)    # token do domínio "teste", generalizar, embaralhar, ruído, nulo
        aplicar(regra) mantendo a consistência referencial pelo mesmo token em todas as tabelas
verificar(conjunto_mascarado):
    garantir que nenhum valor original aparece (busca por impressões)
    medir combinações únicas de quase-identificadores (alerta acima do limite definido)
```

Pontos do exemplo: segredos por domínio, reversão só por serviço autenticado com finalidade, taxa limitada e registro sem o valor, vínculo rompido por revogação e verificação final do conjunto mascarado.

## Referências

**Livros**

- Nishant Bhajaria, *Data Privacy: A Runbook for Engineers* (Manning) — https://www.manning.com/books/data-privacy — embasa: escopo do livro sobre arquitetura técnica de privacidade, exclusão de dados, controles técnicos para compartilhamento e medição de risco de reidentificação (página oficial da editora; texto dos capítulos não aberto: citado por conhecimento consolidado, capítulos sobre classificação, exclusão e compartilhamento de dados). As regras deste tópico estão confirmadas pelas fontes abertas abaixo.

**Artigos/papers**

- EDPB, *Guidelines 01/2025 on Pseudonymisation* (versão para consulta pública) — https://www.edpb.europa.eu/system/files/2025-01/edpb_guidelines_202501_pseudonymisation_en.pdf — embasa: definição, informação adicional, domínio de pseudonimização, dado pseudonimizado como pessoal, segredos (função de mão única ou tabela), hash sem chave como inadequado, plano de substituição de algoritmo, pseudônimos de pessoa, relacionamento e transação, junção entre controladores, medidas sobre o domínio. Página do documento: https://www.edpb.europa.eu/our-work-tools/documents/public-consultations/2025/guidelines-012025-pseudonymisation_en
- ENISA, *Data Pseudonymisation: Advanced Techniques and Use Cases* (2021) — https://www.enisa.europa.eu/sites/default/files/publications/ENISA%20Report%20-%20Data%20Pseudonymisation%20-%20Advanced%20Techniques%20and%20Use%20Cases.pdf — embasa: contador, gerador aleatório, hash, MAC, cifra simétrica, políticas determinística, randomizada por documento e totalmente randomizada, escolha por risco e utilidade.
- PCI Security Standards Council, *Information Supplement: PCI DSS Tokenization Guidelines* (agosto de 2011) — https://listings.pcisecuritystandards.org/documents/Tokenization_Guidelines_Info_Supplement.pdf — embasa: token de uso único e múltiplo, geração (cifra reversível, função de mão única, índice ou aleatório), mapeamento, cofre como alvo principal, gestão de chaves, serviço de tokenização, distinguibilidade entre token e valor real, vedação de tokenizar certos dados, redução de escopo e verificação de que o original não é recuperável fora do sistema.
- NIST, SP 800-38G, *Methods for Format-Preserving Encryption* (março de 2016) — https://csrc.nist.gov/pubs/sp/800/38/g/final — embasa: existência de métodos padronizados de cifra que preserva formato baseados em cifra de bloco; consulte a revisão em andamento antes de adotar.
- NIST, SP 800-38G Rev. 1, segundo rascunho público (3 de fevereiro de 2025) — https://csrc.nist.gov/pubs/sp/800/38/g/r1/2pd — embasa: a revisão deixa de especificar o método FF3.
- Tribunal de Justiça da União Europeia, acórdão de 4 de setembro de 2025, processo C-413/23 P (texto em alemão) — https://www.uni-bamberg.de/fileadmin/datenschutz/Gerichtsentscheidungen/EuGH-Urteil_vom_04.09.2025_-_Rechtssache_C-413-23_P.pdf — embasa: caráter pessoal relativo ao detentor dos meios de identificação (76, 77 e 86) e dever de informar avaliado na coleta e do ponto de vista do controlador (111).

**Blogs**

- (nenhum aberto)

**Sites/guias de referência**

- ENISA, página da publicação *Pseudonymisation Techniques and Best Practices* (2019) — https://www.enisa.europa.eu/publications/pseudonymisation-techniques-and-best-practices — embasa: escopo do relatório (técnicas, políticas, modelos de adversário, ataques por força bruta, dicionário e adivinhação). O PDF não foi aberto; as técnicas foram confirmadas pelo relatório de 2021 acima.
- ENISA, página da publicação *Data Pseudonymisation: Advanced Techniques and Use Cases* — https://www.enisa.europa.eu/publications/data-pseudonymisation-advanced-techniques-and-use-cases — embasa: técnicas avançadas (cifra assimétrica, pseudônimos de grupo, encadeamento, múltiplos identificadores, computação multipartida).
- Não abertos (403): ICO, orientação sobre pseudonimização; Google Books para o livro de Bhajaria.
