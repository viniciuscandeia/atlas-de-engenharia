---
assunto: ciclo-de-vida-dos-dados
topico: anonimizacao
resumo: "Como tornar dado pessoal irreversivelmente não atribuível: técnicas, modelos formais (k-anonimato, privacidade diferencial), ataques de ligação, avaliação de risco e quando anonimizar substitui a exclusão."
quando_ler: "ao decidir o que fazer com dado pessoal ao fim da retenção, ao publicar ou compartilhar base derivada de dado pessoal, ou ao alegar que um conjunto é 'anônimo'"
relacionados: [ciclo-de-vida-dos-dados/03-politica-de-retencao, ciclo-de-vida-dos-dados/05-soft-delete-e-hard-delete, ciclo-de-vida-dos-dados/07-propagacao-da-exclusao-e-eliminacao-definitiva, ciclo-de-vida-dos-dados/13-pseudonimizacao-tokenizacao-e-mascaramento, ciclo-de-vida-dos-dados/14-dados-de-producao-fora-de-producao, ciclo-de-vida-dos-dados/15-direitos-do-titular, ciclo-de-vida-dos-dados/02-inventario-e-classificacao-de-dados]
---
# Anonimização e risco de reidentificação

## Conceitos

**Anonimização** é o processo que remove, de forma que não possa ser revertida por meios razoáveis, a associação entre os dados e a pessoa a quem se referem. O resultado é um conjunto cujo risco residual de reidentificação é pequeno o bastante, dado o contexto de uso e de divulgação, para que ele deixe de ser tratado como dado pessoal. Anonimizar é uma propriedade do **conjunto, do contexto e do adversário**, não de uma transformação isolada: o mesmo arquivo pode ser anônimo para um público e reidentificável para outro que detenha dados auxiliares.

**Vocabulário mínimo**

- **Identificador direto**: atributo que identifica sozinho (nome, documento civil, e-mail, telefone, identificador de conta, endereço completo, imagem facial, identificador de dispositivo).
- **Quase-identificador (QI)**: atributo que não identifica sozinho mas, combinado com outros, torna o registro único e pode ser ligado a fontes externas (data de nascimento, código postal, sexo, cargo, datas de eventos, geolocalização aproximada, rotas, padrões de compra). A combinação "código postal + data de nascimento + sexo" já individualizou grande parte de uma população em estudos clássicos.
- **Atributo sensível**: o dado que se quer proteger e que o atacante deseja descobrir (diagnóstico, renda, saldo, resultado de teste).
- **Classe de equivalência**: conjunto de registros com os mesmos valores nos QIs.
- **Dado auxiliar**: informação que o atacante já possui ou obtém (cadastros públicos, vazamentos, redes sociais, outra base da mesma organização).
- **Reidentificação**: atribuir um registro a uma pessoa específica.

**Anonimizado × pseudonimizado.** Pseudonimização troca identificadores por códigos e **mantém** um caminho de volta (tabela de correspondência, chave, regra determinística) ou a possibilidade de ligar registros da mesma pessoa. Reduz risco, mas o dado continua pessoal e continua sujeito a todos os deveres de retenção, exclusão e direitos do titular. Anonimização exige que o caminho de volta não exista nem possa ser reconstruído por meios razoáveis. Remover o nome e manter os demais campos é, no máximo, pseudonimização (ou nem isso). Detalhes de pseudonimização, tokenização e mascaramento: [13-pseudonimizacao-tokenizacao-e-mascaramento](./13-pseudonimizacao-tokenizacao-e-mascaramento.md). Hash sem segredo de identificador de domínio pequeno (documento, telefone, e-mail) é reversível por busca exaustiva e não anonimiza.

**Três riscos a testar** (critério europeu dominante, parecer do grupo de trabalho do Artigo 29 de 2014):

1. **Individualização (singling out)**: isolar um registro que corresponda a uma pessoa.
2. **Ligabilidade (linkability)**: ligar dois registros da mesma pessoa, na mesma base ou entre bases.
3. **Inferência**: deduzir, com probabilidade significativa, o valor de um atributo a partir de outros.
Uma técnica que cobre só um dos riscos não anonimiza; o parecer conclui que nenhuma técnica comum cobre os três sozinha, então combinam-se técnicas e controles de contexto.

**Famílias de técnica**

| Família | Operação | Exemplo | Efeito principal |
|---|---|---|---|
| Supressão | remover atributo, registro ou valor | apagar coluna de identificador; omitir célula rara | elimina o atributo; perde cobertura |
| Generalização | reduzir a granularidade | data → ano; CEP → 3 primeiros dígitos; idade → faixa | reduz unicidade; perde precisão |
| Agregação | publicar estatísticas, não registros | contagens por região e faixa | remove o nível do indivíduo; sujeita a ataque por diferença |
| Codificação por extremos | truncar valores acima/abaixo de um limite | "90 anos ou mais" | protege outliers |
| Perturbação (ruído) | somar ruído a valores | deslocar valores, ruído calibrado | preserva tendência; degrada o valor exato |
| Permutação / troca | embaralhar valores entre registros | trocar atributos entre registros próximos | preserva distribuição marginal; quebra correlação |
| Amostragem | publicar só um subconjunto | amostra aleatória | reduz probabilidade de a pessoa estar presente |
| Dados sintéticos | gerar registros a partir de modelo ajustado aos reais | tabela fictícia com mesma distribuição | sem correspondência 1:1; risco depende do modelo |

**Modelos formais**

- **k-anonimato**: todo registro é indistinguível de pelo menos k−1 outros nos QIs (classes de equivalência de tamanho ≥ k). Protege contra individualização por QIs. **Não** protege contra inferência: se todos os registros da classe têm o mesmo valor sensível, o atributo é revelado. Depende de ter listado **todos** os QIs; não é composável (duas publicações k-anônimas da mesma base podem, juntas, individualizar).
- **l-diversidade**: cada classe de equivalência tem pelo menos l valores sensíveis "bem representados". Corrige o caso homogêneo; ainda falha com distribuição enviesada (atributo sensível com 95% de um valor) e com ataque de conhecimento prévio.
- **t-proximidade**: a distribuição do atributo sensível em cada classe fica a distância no máximo t da distribuição global. Limita o ganho de informação por pertencer à classe; custo de utilidade maior.
- **Privacidade diferencial (ε, δ)**: propriedade do **algoritmo**, não do conjunto. Para bases vizinhas (diferem em uma pessoa), a probabilidade de qualquer saída muda por no máximo o fator e^ε (mais δ). A saída é quase igual com ou sem qualquer indivíduo. Propriedades: resistente a pós-processamento (qualquer transformação da saída não degrada a garantia), **composicional** (ε somam: duas liberações de ε1 e ε2 custam ε1+ε2, ou menos com composição avançada) e independente de dados auxiliares do atacante. Mecanismo típico: ruído (distribuição de Laplace ou gaussiano) proporcional à **sensibilidade** da consulta (quanto uma pessoa pode alterar o resultado) dividida por ε. Quanto menor ε, mais privacidade e mais ruído. Não distingue QI de sensível: assume que tudo é potencialmente sensível. O orçamento total de ε é um recurso finito que precisa ser contabilizado ao longo de todas as consultas e liberações.

**Por que existe.** Remover identificadores diretos não basta, porque os QIs, ligados a fontes externas, reidentificam. Registros grandes, esparsos e de alta dimensionalidade (histórico de compras, avaliações, trajetórias, cliques) são quase únicos: poucos atributos aproximados bastam para isolar uma pessoa, mesmo com ruído. Estatísticas agregadas também vazam: a diferença entre duas consultas pode isolar um indivíduo, e muitas consultas aproximadas permitem reconstruir quase todos os bits individuais (ataques de reconstrução).

**Anonimização no ciclo de vida.** Ao fim do prazo de retenção, o dado pessoal deve ser eliminado ([07-propagacao-da-exclusao-e-eliminacao-definitiva](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)). Anonimizar é a alternativa legítima quando a organização ainda precisa do valor estatístico ou analítico, **desde que** o resultado seja de fato anônimo. Se não for, é retenção disfarçada e viola a política ([03-politica-de-retencao](./03-politica-de-retencao.md)).

**Terminologia e divergência.** Parte da literatura técnica (guia do instituto de padrões americano) evita a palavra "anonimização" e usa "desidentificação", porque não se pode garantir que não exista base auxiliar que reverta a transformação. Neste tópico, "anonimizado" significa: risco residual avaliado e aceito como remoto, com premissas registradas e revalidáveis; não significa "risco zero".

## Regras

1. **DEVE** tratar anonimização como decisão por conjunto, finalidade e destinatário, com modelo de adversário explícito (quem recebe, que dados auxiliares possui, que recursos tem). Porque: o mesmo conjunto é anônimo para um público e reidentificável para outro.
2. **DEVE** classificar cada atributo como identificador direto, quase-identificador, sensível ou neutro antes de transformar ([02-inventario-e-classificacao-de-dados](./02-inventario-e-classificacao-de-dados.md)). Porque: a técnica certa depende do papel do atributo; erro de classificação é a falha mais comum.
3. **DEVE** remover ou transformar todos os identificadores diretos, inclusive os escondidos em texto livre, anexos, metadados de arquivo, nomes de arquivo, logs e imagens. Porque: um identificador residual anula todo o resto.
4. **DEVE** considerar todos os QIs plausíveis ao medir k; nunca reduzir a lista de QIs para "alcançar" um k maior. Contar **pessoas distintas** por classe, não linhas, medindo antes de remover o identificador. Porque: reduzir QIs é o erro apontado pelo parecer europeu, e dez linhas da mesma pessoa formam uma classe de tamanho dez que não esconde ninguém.
5. **DEVE** tratar pseudonimização como dado pessoal: não declarar anonimizado conjunto que preserva chave, tabela de correspondência, identificador estável por pessoa ou hash sem segredo. Porque: mantém ligabilidade e caminho de volta.
6. **DEVE** testar os três riscos (individualização, ligabilidade, inferência) e registrar o resultado de cada um. Porque: k-anonimato isolado não cobre inferência nem ligabilidade entre liberações.
7. **DEVE** avaliar o risco com ataque simulado: ligar o conjunto a bases auxiliares realistas que o destinatário poderia obter, e medir a taxa de registros únicos e de acerto. Porque: o risco depende de dados externos que o publicador não controla.
8. **DEVE** definir limite de risco aceitável por escrito, por contexto de divulgação (público, restrito a parceiro sob contrato, ambiente controlado). Porque: sem critério prévio a aprovação vira opinião.
9. **DEVE** separar quem anonimiza de quem aprova a liberação, com registro de decisão (comitê de revisão ou papel equivalente). Porque: o publicador tende a subestimar o risco e a superestimar a utilidade.
10. **DEVE** destruir o original identificado, ou mantê-lo sob a política de retenção própria, quando o conjunto anonimizado substituir a exclusão. Porque: se o original continua acessível junto com o derivado, o derivado é ligável a ele e o dado nunca saiu do escopo de dado pessoal.
11. **DEVE** quando usar privacidade diferencial: definir a unidade de privacidade (registro, pessoa, grupo de eventos de uma pessoa), limitar a contribuição de cada pessoa (corte de contribuição) e contabilizar o orçamento de ε acumulado por conjunto de origem. Porque: sem limitar a contribuição e sem contar as liberações, a garantia declarada não vale.
12. **DEVE** documentar parâmetros e premissas (k, l, t, ε, δ, QIs considerados, bases auxiliares testadas, data, responsável). Porque: a avaliação precisa ser auditável e refeita quando o contexto mudar.
13. **DEVERIA** usar modelo formal (k-anonimato com l-diversidade ou t-proximidade; ou privacidade diferencial) para microdados liberados fora do ambiente controlado e para estatísticas publicadas repetidamente. Porque: heurísticas ad hoc não têm limite de risco demonstrável.
14. **DEVERIA** preferir privacidade diferencial para consultas agregadas repetidas, painéis e liberações periódicas; k-anonimato e derivados para liberação única de microdados de baixa dimensionalidade. Porque: k-anonimato não compõe; privacidade diferencial contabiliza liberações sucessivas.
15. **DEVERIA** preferir liberar menos: agregados, amostras, ambiente controlado de acesso, em vez de microdados. Porque: reduz a superfície de ataque antes de qualquer técnica.
16. **DEVERIA** reavaliar o risco periodicamente e a cada nova base auxiliar disponível (vazamentos, novos cadastros públicos, novas técnicas). Porque: o risco real cresce com o tempo.
17. **DEVERIA** medir a utilidade perdida (erro em estatísticas-alvo, perda de precisão, registros suprimidos) e comparar com o necessário para o caso de uso. Porque: anonimização que destrói a utilidade é desperdício; que preserva demais é risco.
18. **EVITAR** hash, criptografia ou truncamento de identificador como se fossem anonimização. Porque: domínio pequeno é enumerável; quem tem a chave desfaz tudo.
19. **EVITAR** publicar o mesmo conjunto base em várias versões com generalizações diferentes. Porque: a interseção das versões individualiza (ataque de composição).
20. **EVITAR** dados sintéticos tratados como automaticamente anônimos. Porque: gerador sobreajustado memoriza e reproduz registros reais; só há garantia se o gerador for treinado com privacidade formal ou se o risco for medido (registros quase idênticos a reais, inferência de pertencimento).
21. **EVITAR** transformar apenas o ambiente de produção e esquecer cópias derivadas: backups, extratos analíticos, índices de busca, caches, logs, arquivos exportados. Porque: o dado identificável sobrevive nelas; ver [07-propagacao-da-exclusao-e-eliminacao-definitiva](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Fim da retenção e o dado não tem mais finalidade nem uso estatístico | Excluir ([07](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md)) | Avaliar anonimização |
| Fim da retenção e há valor analítico em estatísticas, não em indivíduos | Agregar; ou anonimizar com modelo formal e teste de ataque; eliminar o original | Excluir |
| O caso de uso precisa seguir a mesma pessoa no tempo (coorte, funil por usuário) | Não é anonimização: usar pseudonimização com controles ([13](./13-pseudonimizacao-tokenizacao-e-mascaramento.md)) e tratar como dado pessoal | Seguir a decisão de agregar ou anonimizar |
| Resultado será liberado ao público ou a destinatário sem controle | Exigir modelo formal, teste de ataque e comitê de revisão | Menor rigor possível apenas com controles de acesso, contrato e ambiente restrito, e o dado continua sob governança |
| Estatísticas agregadas liberadas de forma recorrente ou interativa | Privacidade diferencial com orçamento de ε contabilizado | Supressão de células pequenas e arredondamento, aceitando risco de diferença e reconstrução |
| Microdados tabulares de baixa dimensionalidade, liberação única | k-anonimato + l-diversidade/t-proximidade, QIs completos | Agregar |
| Alta dimensionalidade, esparso ou longitudinal (trajetórias, histórico de compras, texto livre, imagens) | Não liberar microdados; agregar, usar privacidade diferencial, ambiente controlado | Generalização agressiva só se testada por ataque de ligação |
| Precisa de ambiente de teste ou desenvolvimento com formato realista | Dados sintéticos com risco medido, ou mascaramento ([14](./14-dados-de-producao-fora-de-producao.md)) | Gerar dados fictícios sem vínculo com a base real |
| Valor sensível homogêneo em uma classe de equivalência | Aplicar l-diversidade/t-proximidade ou suprimir/fundir classes | Aceitar apenas se a revelação for inócua |
| Classe de equivalência menor que k | Generalizar mais ou suprimir o registro | Não liberar |
| Titular pede exclusão e o dado já foi anonimizado de verdade | Informar que o dado deixou de ser pessoal; manter evidência da avaliação | Excluir o pseudonimizado e todas as cópias ([15](./15-direitos-do-titular.md)) |
| Retenção legal ou suspensão de descarte ativa | Não anonimizar nem destruir o original durante o bloqueio ([04](./04-retencao-legal-e-suspensao-de-descarte.md)) | Prosseguir conforme a política |
| Há consulta repetida de um mesmo atacante potencial | Limitar taxa de consultas e auditar; contabilizar ε | Aceitar o risco de ataque por diferença |

> Nota (posição minoritária): parte da literatura, incluindo guia de instituto americano de padrões, desaconselha o termo "anonimização" e prefere "desidentificação" com risco quantificado, argumentando que não se prova a inexistência de base auxiliar. A posição dominante em regulação (europeia e brasileira) é binária no efeito jurídico (dado anonimizado deixa de ser pessoal) mas exige avaliação contextual de "meios razoáveis"; adote o binário no efeito e o gradual na avaliação.

> Nota (posição minoritária): há quem sustente que calcular probabilidade de reidentificação é exercício sem sentido, porque depende de premissas não verificáveis sobre dados auxiliares, e que só garantias formais independentes do atacante (privacidade diferencial) são defensáveis. Na prática, combine ambos: garantia formal quando possível; modelo de ataque e premissas registradas quando não.

> Nota (posição minoritária): crítica acadêmica ao teste dos três riscos europeu defende que a inferência é o critério central e que individualização é caso particular dela. O efeito prático é o mesmo: testar os três.

## Checklist

**Ao planejar**

- [ ] Finalidade da liberação, destinatário, ambiente e dados auxiliares plausíveis definidos (modelo de adversário).
- [ ] Alternativa mais simples avaliada primeiro: excluir, agregar, ambiente controlado, dado fictício.
- [ ] Todos os atributos classificados: identificador direto, QI, sensível, neutro; texto livre, imagens e metadados incluídos.
- [ ] Unidade de privacidade definida (registro, pessoa, grupo) e granularidade de tempo e espaço decididas.
- [ ] Limite de risco e de perda de utilidade aprovados antes de transformar.
- [ ] Técnica e modelo formal escolhidos conforme o tipo de dado (tabular, longitudinal, agregado, texto) e a frequência de liberação.
- [ ] Se for diferencial: orçamento total de ε, δ, sensibilidade e limite de contribuição por pessoa definidos.
- [ ] Destino do original identificado definido (excluir ou reter sob política própria), incluindo cópias derivadas e backups.
- [ ] Checagem de retenção legal e suspensão de descarte feita antes de tocar o original.
- [ ] Responsável pela aprovação independente de quem executa.

**Ao revisar**

- [ ] Nenhum identificador direto sobrevive (inclusive em texto livre, nomes de arquivo, metadados, logs).
- [ ] k e l medidos em pessoas distintas, com a lista completa de QIs; menor classe de equivalência reportada; registros únicos contados.
- [ ] Diversidade do atributo sensível por classe verificada; classes homogêneas tratadas.
- [ ] Ataque de ligação simulado contra bases auxiliares realistas; taxa de reidentificação registrada.
- [ ] Os três riscos (individualização, ligabilidade, inferência) avaliados e registrados.
- [ ] Nenhuma chave, tabela de correspondência ou identificador estável por pessoa permanece junto ao conjunto.
- [ ] Liberações anteriores e futuras do mesmo conjunto consideradas (composição, ataque por interseção).
- [ ] Perda de utilidade medida e aceita.
- [ ] Parâmetros, premissas, data, responsável e data de reavaliação documentados.
- [ ] Original eliminado ou segregado conforme decisão, com evidência.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Coluna de nome e documento removida, o resto intacto, e a base chamada de "anônima" | Tratar como pseudonimizada; avaliar QIs; aplicar técnica real ou excluir |
| Identificador substituído por hash simples do documento, e-mail ou telefone | Hash sem segredo é enumerável; usar token com segredo (pseudonimização) ou remover o atributo |
| Chave de pseudonimização guardada no mesmo ambiente ou equipe que acessa o conjunto "anônimo" | Separar custódia; ou aceitar que é dado pessoal |
| k escolhido reduzindo a lista de QIs para o número "bater" | Medir k com todos os QIs plausíveis |
| k calculado sobre linhas em tabela com várias linhas por pessoa | Contar titulares distintos por classe; uma linha por pessoa ou agregar |
| k-anonimato com classes em que todos têm o mesmo valor sensível | Adicionar l-diversidade ou t-proximidade; fundir ou suprimir classes |
| Várias versões da mesma base com generalizações distintas publicadas | Fixar uma única liberação ou modelar composição; preferir privacidade diferencial |
| Série temporal, trajetória ou histórico por usuário liberado "só com ID aleatório" | O padrão é o identificador; agregar ou aplicar privacidade diferencial por pessoa |
| Texto livre, observações ou anexos copiados sem varredura | Detecção e remoção de identificadores; ou excluir o campo |
| Ruído somado a cada resposta de uma consulta interativa sem contabilizar consultas | Mecanismo diferencialmente privado com orçamento acumulado e limite de consultas |
| Ruído com sementes fixas ou repetidas: a mesma consulta devolve o mesmo valor ou o ruído é recuperável | Ruído novo por liberação, orçamento controlado; ou resposta em cache estável contabilizada uma vez |
| Células pequenas suprimidas, mas totais marginais publicados | Suprimir complementarmente ou perturbar; o ataque por diferença recupera a célula |
| Dados sintéticos gerados e liberados sem teste de similaridade com os reais | Medir registros quase idênticos e inferência de pertencimento; usar treino com garantia formal |
| Original mantido "por precaução" ao lado do derivado anonimizado | Eliminar o original ou assumir que o derivado é pessoal |
| Anonimização feita só na base transacional; backups, extratos e índices intactos | Inventariar cópias; propagar conforme [07](./07-propagacao-da-exclusao-e-eliminacao-definitiva.md) |
| Risco avaliado uma única vez e nunca reavaliado | Revalidar com calendário e a cada novo dado auxiliar |
| Aprovação feita por quem construiu o pipeline | Revisão independente com registro |
| Anonimização usada para driblar pedido de exclusão sem avaliação de risco | Exclusão ou anonimização comprovada; registrar a evidência ([15](./15-direitos-do-titular.md)) |
| Perda de utilidade ignorada: base anonimizada que ninguém consegue usar | Redefinir finalidade; agregar no ponto certo; escolher outra técnica |

## Exemplo agnóstico

Cenário: tabela `consulta(id_paciente, nome, data_nascimento, cep, sexo, data_atendimento, diagnostico)` a ser liberada para pesquisa ao fim da retenção. Pseudocódigo neutro.

```
# 1. Classificação
direto      = [id_paciente, nome]
quase_ident = [data_nascimento, cep, sexo, data_atendimento]
sensivel    = [diagnostico]

# 2. Transformação (liberação única, microdados de baixa dimensionalidade)
# uma linha por paciente: escolher um atendimento ou agregar; histórico por paciente é longitudinal e não sai assim
base = uma_linha_por(id_paciente, consulta)
para cada linha de base:
    remover(nome)                                  # id_paciente fica até o passo 4, só para medir
    data_nascimento  -> faixa_etaria(5 anos); acima de 90 -> "90+"
    cep              -> primeiros 3 dígitos
    data_atendimento -> trimestre (ano-trimestre)

# 3. Medição
classes = agrupar_por(quase_ident)
k_real  = min(contar_distintos(c.id_paciente) para c em classes)
l_real  = min(contar_distintos(c.diagnostico) para c em classes)   # com uma linha por pessoa

# 4. Correção até atingir o limite aprovado (k >= 10, l >= 3)
enquanto k_real < K_MIN ou l_real < L_MIN:
    generalizar_mais_um_nivel(atributo_de_maior_cardinalidade)
    ou suprimir(classes_que_violam)
    recalcular(k_real, l_real)
liberado = remover(base, id_paciente)

# 5. Teste de ataque
base_auxiliar = cadastro_publico_plausivel
unicos        = ligar(liberado, base_auxiliar)   # registros com match único
registrar(taxa_reid = |unicos| / |liberado|)
se taxa_reid > LIMITE: voltar ao passo 2 com mais generalização, ou não liberar

# 6. Decisão e destino
registrar(parametros, premissas, responsavel, data, revalidar_em)
aprovacao_independente()
eliminar(original_identificado)   # ou reter sob política própria; derivado é de fato anônimo
```

Variante para estatística recorrente (privacidade diferencial):

```
orcamento_total = epsilon_total             # definido por política, por conjunto de origem
para cada consulta q (contagem por categoria):
    debitar atomicamente epsilon_q do orçamento se restante >= epsilon_q; senão recusar q
                                                # antes de responder: consultas simultâneas não estouram o total
    limitar_contribuicao(cada_pessoa, max=C)    # corte por pessoa, antes de contar
    sens = C                                    # sensibilidade da contagem
    resposta = q(dados) + ruido(escala = sens / epsilon_q)
    liberar(resposta)                           # pós-processamento não custa ε
```

## Referências

**Livros**

- Cynthia Dwork e Aaron Roth, *The Algorithmic Foundations of Differential Privacy*, cap. 1 (resumo de ataques de reconstrução e por diferença), cap. 2 (Definição 2.4, pós-processamento), cap. 3 (mecanismo de Laplace, composição básica e avançada) — https://www.cis.upenn.edu/~aaroth/Papers/privacybook.pdf — embasa: definição de (ε, δ)-privacidade diferencial, resistência a pós-processamento, composição de ε, ruído proporcional à sensibilidade, falha de estatísticas agregadas sem ruído.
- Khaled El Emam e Luk Arbuckle, *Anonymizing Health Data* (cap. sobre medição de risco de reidentificação, QIs e k-anonimato) — https://www.google.com/books/feeds/volumes?q=isbn:9781449363079 (aberto apenas a ficha bibliográfica; texto não aberto: citado por conhecimento consolidado) — embasa: avaliação de risco por modelo de adversário e de ataque a QIs; regra confirmada também pelo guia NIST e pelo parecer europeu listados abaixo.

**Artigos/papers**

- Pierangela Samarati e Latanya Sweeney, *Protecting Privacy when Disclosing Information: k-Anonymity and Its Enforcement through Generalization and Suppression* — https://dataprivacylab.org/dataprivacy/projects/kanonymity/paper3.pdf — embasa: definição de quase-identificador, requisito de k-anonimato, generalização e supressão, dependência da lista completa de QIs.
- Article 29 Data Protection Working Party, *Opinion 05/2014 on Anonymisation Techniques* (WP216) — https://ec.europa.eu/justice/article-29/documentation/opinion-recommendation/files/2014/wp216_en.pdf — embasa: individualização, ligabilidade e inferência; pseudonimização não é anonimização; limites de generalização e k-anonimato, definido como agrupar com ao menos k outros indivíduos (3.2.1); erros comuns (reduzir QIs, k pequeno).
- NIST, *SP 800-188: De-Identifying Government Datasets* (2023) — https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-188.pdf — embasa: definições de anonimização × pseudonimização, probabilidades de reidentificação, comitê de revisão de divulgação, k-anonimato, l-diversidade, t-proximidade, privacidade diferencial, dados sintéticos, risco de hash e criptografia de identificadores diretos, aumento do risco ao longo do tempo.

**Blogs**

- Damien Desfontaines, *A friendly, non-technical introduction to differential privacy* — https://desfontain.es/blog/friendly-intro-to-differential-privacy.html — embasa: intuição de privacidade diferencial, papel do ruído quantificável.
- Damien Desfontaines, *Differential privacy in (a bit) more detail* — https://desfontain.es/blog/differential-privacy-in-more-detail.html — embasa: definição com fator e^ε, efeito de ε sobre a suspeita do atacante, composição de ε.

**Sites/guias de referência**

- Não abertos neste levantamento (acesso negado ou indisponível): guia de anonimização do regulador britânico, orientação de desidentificação do regulador de saúde americano e estudo técnico da autoridade brasileira. Afirmações jurídicas deste tópico (dado anonimizado deixa de ser pessoal se não reversível por meios razoáveis; a reversão com meios próprios mantém o caráter pessoal) seguem o consenso regulatório e vêm confirmadas, no aspecto técnico, pelo parecer europeu e pelo guia NIST acima.
