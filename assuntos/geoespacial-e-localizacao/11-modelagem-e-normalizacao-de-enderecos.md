---
assunto: geoespacial-e-localizacao
topico: modelagem-e-normalizacao-de-enderecos
resumo: "Como modelar, armazenar, analisar sintaticamente, normalizar, comparar e capturar endereços como dado declarado e imperfeito, sem confundi-los com posição."
quando_ler: "ao desenhar o esquema de endereços de clientes, locais ou entregas; ao construir formulário de endereço, deduplicação de cadastros ou a etapa que antecede a geocodificação"
relacionados: [geoespacial-e-localizacao/01-fundamentos-de-dados-geoespaciais, geoespacial-e-localizacao/12-geocodificacao-direta-e-reversa, geoespacial-e-localizacao/13-dados-geograficos-de-referencia, geoespacial-e-localizacao/24-privacidade-de-dados-de-localizacao, geoespacial-e-localizacao/25-antipadroes-e-criterios-de-escolha-em-sistemas-geoespaciais]
---
# Modelagem e normalização de endereços

## Conceitos

**Endereço é texto declarado, não posição.** Um endereço é uma descrição convencional de como encontrar ou entregar a algo, escrita por uma pessoa ou por um órgão, segundo regras locais que mudam no tempo. Uma coordenada é uma medida (ver [fundamentos](./01-fundamentos-de-dados-geoespaciais.md)). Converter um no outro é o assunto de [geocodificação](./12-geocodificacao-direta-e-reversa.md); este tópico cobre tudo o que acontece antes e ao lado dessa conversão: representar, capturar, decompor, padronizar e comparar o texto.

**Componentes.** Um endereço se decompõe em elementos com papéis distintos: destinatário ou nome do local, nome e número da edificação, tipo e nome do logradouro, complemento (unidade, andar, bloco, escada, entrada), bairro ou subdivisão da localidade, município, região administrativa, código postal, país, caixa postal. A lista de elementos é parecida entre países; o que muda é **quais existem, a ordem, o rótulo e a obrigatoriedade**. O padrão internacional de endereçamento postal define um conjunto de elementos e uma linguagem de gabaritos por país exatamente porque não existe ordem universal.

**Quatro operações distintas**, que costumam ser confundidas:

| Operação | Entrada | Saída | Natureza |
|---|---|---|---|
| Análise sintática (parsing) | texto livre | componentes rotulados | classificação de trechos |
| Normalização | componentes ou texto | forma padronizada (caixa, acentos, abreviações expandidas, numerais) | determinística, por dicionário e regras |
| Padronização para um esquema oficial | componentes | componentes conforme o formato do país ou do cadastro oficial | depende de dados de referência |
| Comparação e deduplicação | dois endereços | mesmo lugar, lugar diferente ou incerto | probabilística |

A literatura de geocodificação distingue ainda **normalização** (identificar e separar as partes) de **padronização** (levar as partes a um vocabulário e formato fixos); a mesma separação vale aqui.

**Variação estrutural.** Falsas suposições comuns, todas contraditas por endereços reais: todo endereço tem número de edificação; o número é inteiro (existem "1A", "4-5", frações, zero e negativos); número ou nome, nunca os dois; o número é único na rua; pares e ímpares ficam em lados opostos; nomes de logradouro não têm dígitos e terminam em descritor (tipo); só há um descritor, sempre no fim (em algumas línguas vem antes do nome); todo endereço tem rua, cidade, região administrativa e código postal; endereços mudam pouco; um endereço identifica uma só pessoa; todos usam o mesmo alfabeto e a mesma ordem do mais específico ao menos específico. Também há ordem invertida (Japão, Hungria, países que põem o número depois da rua ou o complemento antes do número) e endereços por distância ao longo de estrada, por quadra, por lote ou por rota rural.

**Endereços sem número, rurais e informais.** No Brasil, o cadastro nacional de endereços para fins estatísticos (CNEFE, Censo 2022) registrou cerca de 24,4 milhões de endereços sem número, 22,8% de 106,8 milhões, e outros 438 mil identificados por quilômetro da via, que têm modificador próprio. Portanto "sem número" é caso comum, não exceção, e precisa ser valor representável no esquema, distinto de "número não informado". Em mapeamento colaborativo, o endereço sem rua usa um campo de "lugar" (povoado, quadra, conjunto) no lugar de rua, e a ausência de número é marcada explicitamente. Interpolação de numeração ao longo de um trecho de via é recurso para estimar posição quando só há faixa de números, com marca de exatidão (real, estimada, potencial).

**Código postal é identificador de área imperfeito.** Ele foi criado para triagem de correspondência, não para localizar. Contraexemplos documentados: pode cobrir um único prédio ou uma cidade inteira de arrondissements; um edifício pode ter vários; um código pode cruzar municípios; pode começar com zero (e ser corrompido ao ser tratado como número); pode não existir no país ou na região; muda com o tempo; cadastros de endereço com código por faixa de numeração ou por logradouro dão precisão diferente de códigos por logradouro inteiro. Garantias úteis: dentro do país, o código restringe fortemente a localidade e é ótima chave de **filtro e desambiguação**. Não garante: posição, município único, existência do endereço, unicidade.

**Cadastro oficial como âncora.** Quando existe base oficial de logradouros e endereços (no Brasil, o CNEFE e as bases de logradouros por código postal), o texto digitado deve ser **reconciliado** com ela, e a chave da base entra no modelo. Dados de referência são tratados em [dados geográficos de referência](./13-dados-geograficos-de-referencia.md).

**Limite do tópico.** Busca textual, tokenização e relevância pertencem a [componentes comuns de produto](../componentes-comuns-de-produto/). Normalização Unicode geral (formas de composição, comparação sem acento, transliteração) pertence a [tempo, dinheiro e identificadores](../tempo-dinheiro-e-identificadores/). Validação de formulário em geral pertence a [erros e validação](../erros-e-validacao/) e a [arquitetura de clientes](../arquitetura-de-clientes/). Aqui só entra o que é específico de endereço.

## Regras

1. **DEVE** guardar o texto original digitado ou recebido, imutável, ao lado da forma estruturada e da forma normalizada. Porque: a normalização e o parser mudam de versão, e sem o original não há reprocessamento, auditoria nem recuperação de erro.
2. **DEVE** separar no esquema três coisas: o endereço declarado (texto e componentes), a forma normalizada para comparação, e a posição derivada (coordenada, precisão, método, data). Porque: endereço e posição têm ciclos de vida e erros diferentes; misturá-los impede refazer um sem perder o outro.
3. **DEVE** tornar todo componente opcional exceto o mínimo que o caso de uso exige, e representar "sem número", "número desconhecido" e "não se aplica" como valores distintos. Porque: formulários que exigem número, estado ou código postal rejeitam endereços reais.
4. **DEVE** armazenar código postal como texto, com normalização de formato por país (espaços, hífens, zeros à esquerda). Porque: tratá-lo como número perde zeros e quebra formatos alfanuméricos.
5. **DEVE** guardar o país como atributo de primeira classe (código de país padronizado) e escolher parser, dicionários e gabarito de formatação por país ou idioma. Porque: ordem, abreviações e rótulos mudam por país; uma regra única falha fora do caso de teste.
6. **DEVE** permitir mais de uma linha de logradouro e um campo de complemento de comprimento generoso, além de linhas livres de formatação para o que o esquema não prevê. Porque: endereços reais excedem limites de 50 a 100 caracteres e de cinco linhas.
7. **DEVE** gravar, junto de cada endereço estruturado, a origem (digitado, parser, escolhido de sugestão, importado), a versão do parser e a confiança. Porque: permite priorizar revisão e medir qualidade.
8. **DEVE** tratar a comparação de endereços como decisão com três saídas (igual, diferente, incerto) e com limiar calibrado em amostra rotulada. Porque: falso positivo funde pessoas ou locais distintos; falso negativo duplica cadastro; o custo é diferente por caso de uso.
9. **DEVERIA** usar, quando existir, a base oficial de logradouros e endereços como referência de reconciliação e guardar o identificador oficial. Porque: dá forma canônica verificável e chave estável de junção.
10. **DEVERIA** aplicar normalização em duas formas: uma conservadora para exibição e entrega (preserva o que o usuário escreveu, corrige só o inequívoco) e uma agressiva só para chave de comparação. Porque: a forma agressiva destrói informação que a entrega precisa ("Bloco A" versus "Bloco Alpha").
11. **DEVERIA** oferecer sugestão assistida durante a digitação e confirmação do usuário, em vez de reescrever o endereço em silêncio depois. Porque: quem digitou conhece o lugar; correção silenciosa introduz erro sem recurso.
12. **DEVERIA** aceitar a posição marcada no mapa ou o ponto de entrega como complemento do endereço quando a estrutura é fraca (rural, informal, sem numeração). Porque: nesses casos o texto não localiza; a posição declarada pelo usuário localiza.
13. **DEVERIA** versionar dicionários de abreviações, sinônimos e tipos de logradouro, com testes de regressão sobre um conjunto-ouro de endereços. Porque: mudança de dicionário altera chaves de comparação em massa.
14. **EVITAR** validar endereço por expressão regular única ou por lista fechada de estados, cidades e tipos. Porque: bloqueia casos legítimos e envelhece.
15. **EVITAR** usar código postal como chave de localização, de município ou de unicidade. Porque: ele é identificador de área com sobreposições, mudanças e exceções.
16. **EVITAR** tratar o endereço como identificador estável de uma pessoa ou de um local. Porque: ruas mudam de nome, numeração é refeita, pessoas têm vários endereços e o mesmo endereço abriga vários inquilinos.
17. **EVITAR** descartar ou truncar silenciosamente partes que o parser não classificou. Porque: o resíduo costuma conter complemento ou ponto de referência que decide a entrega.
18. **DEVE** tratar endereço residencial como dado pessoal quando associado a uma pessoa: restringir acesso e retenção conforme [privacidade de dados de localização](./24-privacidade-de-dados-de-localizacao.md). Porque: o endereço identifica e localiza o titular.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Só um país, com base oficial de endereços aberta | Reconciliar com a base oficial e guardar o identificador oficial | Parser estatístico multilíngue mais regras de país |
| Vários países | Parser e dicionários por país ou idioma; gabarito de formatação por país | Não suponha ordem única; escolha por código de país |
| Entrada de usuário final em formulário | Campos separados com sugestão por digitação e confirmação | Uma caixa de texto livre com parser e tela de revisão dos componentes |
| Entrada em lote de fonte externa (planilha, ERP) | Parser, normalização, reconciliação e relatório de confiança; fila de revisão para baixa confiança | Rejeitar o lote inteiro só por linhas ruins (nunca) |
| Texto livre sem estrutura | Parser estatístico (modelo sequencial treinado) | Regras e dicionários se o domínio é estreito e uniforme |
| Domínio estreito, formato uniforme (um país, endereços de um cadastro) | Parser por regras e gramática; mais simples, auditável | Modelo estatístico se há muitas variantes |
| Comparar para deduplicar cadastros | Gerar chaves normalizadas de busca (blocking), depois comparar candidatos | Comparação todos-contra-todos só se o volume é pequeno |
| Dois endereços com mesma forma normalizada | Considerar igual para o endereço; para o local, exigir também nome ou unidade | Se divergem em unidade ou número, tratar como locais distintos no mesmo prédio |
| Código postal igual, resto diferente | Tratar como diferente | Código só decide quando o resto também concorda |
| Endereço sem número ou rural | Guardar o que há (lugar, quilômetro, referência) e posição marcada | Número "S/N" como valor explícito, nunca como número zero |
| Precisa de entrega e de geocodificação | Guardar componentes estruturados, linhas de exibição e complemento livre | Gerar a linha de exibição a partir dos componentes e do gabarito do país |
| Base oficial discorda do que o usuário confirmou | Preservar o declarado, anexar o oficial como sugestão ou vínculo | Nunca sobrescrever o declarado |

> Nota (posição minoritária): parte dos práticos recomenda guardar só o endereço como linha única de texto mais coordenada, alegando que estruturar é frágil. A posição dominante em geocodificação e em logística é a oposta: texto original mais componentes estruturados mais forma normalizada, justamente porque a linha única impede validar, comparar e geocodificar com qualidade. A linha única é aceitável quando o endereço é só exibido e nunca comparado.

> Nota (posição minoritária): modelos estatísticos de parsing alegam acertos acima de 99% em dados de teste da mesma distribuição de treino; práticos de domínios específicos relatam queda em endereços informais, abreviados de forma local ou incompletos. Trate a acurácia publicada como teto e meça em amostra própria.

## Checklist

**Ao planejar**
- [ ] Defini os países e idiomas atendidos e o formato de endereço de cada um (ordem, rótulos, obrigatórios).
- [ ] O esquema guarda texto original, componentes, forma normalizada e posição separadamente.
- [ ] "Sem número", "desconhecido" e "não se aplica" são valores distintos.
- [ ] Código postal e número de edificação são texto.
- [ ] Existe base oficial de endereços ou logradouros que posso usar como referência de reconciliação.
- [ ] Defini o uso de cada forma: exibição, entrega, comparação, geocodificação.
- [ ] Defini o custo de falso positivo e de falso negativo da deduplicação.
- [ ] Reuni um conjunto-ouro de endereços reais difíceis (rurais, sem número, com complemento, abreviados, de cada país).
- [ ] Planejei revisão humana para baixa confiança.
- [ ] Defini retenção e acesso para endereço como dado pessoal.

**Ao revisar**
- [ ] Nenhum campo é obrigatório além do mínimo do caso de uso.
- [ ] Nenhuma regra supõe um único país, uma ordem ou um alfabeto.
- [ ] O parser devolve confiança e resíduo não classificado; nada é descartado.
- [ ] A normalização agressiva só gera chave de comparação, não substitui o texto exibido.
- [ ] Zeros à esquerda do código postal e do número sobrevivem a importação, exportação e planilha.
- [ ] Comparação usa blocking e limiar calibrado, e há saída "incerto".
- [ ] Mudança em dicionário ou parser reprocessa a partir do texto original e passa pelo conjunto-ouro.
- [ ] Sugestão durante a digitação exige confirmação do usuário.
- [ ] Posição derivada guarda precisão, método e data, e não sobrescreve o endereço.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Formulário rejeita endereço sem número, sem estado ou com código postal fora do padrão | Tornar opcional; aceitar "sem número" explícito; validar formato por país |
| Código postal armazenado como inteiro; "01310" vira "1310" | Coluna de texto e normalização por país |
| Tabela com colunas fixas rua, número, complemento, bairro, cidade, UF, CEP e nada mais | Esquema com componentes por país, linhas livres e original preservado |
| Só se guarda a forma normalizada em caixa alta sem acento | Guardar o original; derivar a normalizada |
| Mesmo cliente cadastrado várias vezes com "R.", "Rua", "Av." e "Avenida" | Normalização por dicionário e deduplicação por chave de bloco |
| Dois clientes de apartamentos distintos fundidos | Unidade e complemento entram na comparação; endereço igual não implica local igual |
| Dois endereços escritos igual, mas em cidades homônimas, tratados como o mesmo | Incluir localidade, região e código postal na chave |
| Cidade ou município derivado do código postal | Derivar de componente declarado ou da base oficial, com código só como indício |
| Parser descarta o que não reconhece | Guardar resíduo e baixa confiança; mandar para revisão |
| Correção automática silenciosa substitui o que o usuário escreveu | Sugerir e pedir confirmação; manter o declarado |
| Regex única para validar endereços do mundo todo | Regras por país com base oficial ou aceitar e sinalizar |
| Lista fechada de tipos de logradouro ou de estados | Dicionário extensível, desconhecido passa como está |
| Tratar endereço como chave de identidade do local | Identificador próprio do local; endereço como atributo mutável |
| Linhas de endereço limitadas a 30 ou 50 caracteres sem tratamento do excesso | Limites generosos; avisar em vez de truncar |
| Normalizar texto livre antes de guardar o original | Original imutável primeiro |
| Posição geocodificada gravada na mesma coluna do endereço, sem precisão | Separar posição, precisão, método e data |

## Exemplo agnóstico

Esquema neutro. Três camadas por endereço, com o texto original sempre preservado.

```
entidade endereco {
  id
  pais                    // código de país padronizado
  texto_original          // imutável, como recebido
  origem                  // digitado | sugestao_confirmada | importado | parser
  versao_parser, confianca

  // componentes declarados ou extraídos (todos opcionais)
  destinatario_ou_local
  numero_edificacao       // texto; valor especial SEM_NUMERO distinto de DESCONHECIDO
  nome_edificacao
  tipo_logradouro, nome_logradouro
  lugar                   // povoado, quadra, conjunto, quando não há logradouro
  complemento             // unidade, andar, bloco, escada, entrada
  subdivisao_localidade   // bairro, distrito
  localidade              // município
  regiao_administrativa
  codigo_postal           // texto, formato por país
  caixa_postal
  ponto_de_referencia
  linhas_exibicao[]       // geradas pelo gabarito do país, editáveis
  residuo_nao_classificado

  // forma de comparação (derivada, descartável, regenerável)
  chave_normalizada       // sem acento, caixa única, abreviações expandidas, numerais padronizados
  chaves_de_bloco[]       // para encontrar candidatos a duplicata

  // vínculo oficial (opcional)
  id_endereco_oficial, id_logradouro_oficial
}

entidade posicao_de_endereco {   // distinta; ver geocodificação
  endereco_id, lat, lon, precisao, metodo, data, fonte
}
```

Captura assistida com validação na entrada.

```
funcao capturar(entrada_do_usuario, pais):
    se campo_digitado_muda:
        sugestoes = consultar_base(prefixo, pais, contexto_ja_digitado)   // limitado, com atraso de digitação
        mostrar(sugestoes)
    quando usuario_escolhe(sugestao):
        componentes = sugestao.componentes
        origem = "sugestao_confirmada"
    senao quando usuario_envia_texto_livre:
        componentes, confianca, residuo = parser_por_pais(texto, pais)
        mostrar_para_revisao(componentes, residuo)    // usuário confirma ou corrige
        origem = "digitado"
    validar_minimo(componentes, regras_do_caso_de_uso)   // só o que a entrega exige
    sinalizar(sem_numero_e_sem_referencia)                // aviso, não bloqueio
    gravar(texto_original, componentes, origem, confianca, residuo)
```

Deduplicação por bloqueio e comparação.

```
funcao normalizar_para_chave(componentes, pais):
    t = juntar(componentes)
    t = remover_acentos_e_caixa_unica(t)
    t = expandir_abreviacoes(t, dicionario[pais])        // "r" -> "rua", "av" -> "avenida"
    t = numerais_por_extenso_para_digitos(t, idioma)
    t = remover_pontuacao_redundante(t)
    retornar t

funcao candidatos(endereco):
    // blocking: nunca comparar todos contra todos
    retornar buscar_por_chaves(
        (codigo_postal, numero_edificacao),
        (localidade, nome_logradouro_normalizado, numero_edificacao),
        (chave_normalizada_prefixo)
    )

funcao comparar(a, b):
    se a.id_endereco_oficial e igual a b.id_endereco_oficial: retornar IGUAL_ENDERECO
    a, b = normalizar(a), normalizar(b)                     // "S. Paulo" e "São Paulo" viram a mesma forma
    // conflito = presente nos DOIS lados e diferente; componente ausente não decide
    se conflito em pais, localidade ou numero_edificacao: retornar DIFERENTE
    escore = similaridade_aproximada_por_componente(a, b)   // logradouro aproximado
    se falta em algum lado localidade ou numero_edificacao: retornar DIFERENTE se escore <= limiar_baixo, senão INCERTO
    se escore <= limiar_baixo: retornar DIFERENTE
    se conflito em complemento: retornar INCERTO            // mesmo edifício; para LOCAL, é DIFERENTE
    se escore >= limiar_alto: retornar IGUAL_ENDERECO
    retornar INCERTO     // vai para revisão humana

// "mesmo endereço" não implica "mesmo local": para locais, exigir também nome/unidade/telefone
```

## Referências

**Livros**
- Daniel W. Goldberg, *A Geocoding Best Practices Guide* (NAACCR, 2008), seções de normalização e padronização de endereços (não aberto: citado por conhecimento consolidado; texto integral do PDF indisponível por 404 nas tentativas; a existência da seção de normalização e da de padronização, e a distinção entre elas, foi confirmada por resultados de busca e por Goldberg, Swift e Wilson, *Address Standardization*) — https://www.naaccr.org/wp-content/uploads/2016/11/Geocoding_Best_Practices.pdf — embasa: distinção entre normalização e padronização, e papel do endereço como entrada da geocodificação.

**Artigos/papers**
- Notícia do IBGE sobre o Censo 2022 e o CNEFE (endereços sem número, modificador por quilômetro) — https://agenciagov.ebc.com.br/noticias/202406/censo-2022-brasil-tem-106-8-milhoes-de-enderecos-e-22-8-deles-nao-tem-numero — embasa: 24,4 milhões de endereços sem número (22,8%), 438 mil por quilômetro, campos do cadastro oficial.

**Blogs**
- Michael Tandy, *Falsehoods programmers believe about addresses* — https://www.mjt.me.uk/posts/falsehoods-programmers-believe-about-addresses/ — embasa: falsas suposições sobre número, nome de rua, região, código postal, comprimento, caracteres e ordem.
- Al Barrentine, *Statistical NLP on OpenStreetMap, Part 2* (blog da Mapzen) — https://mapzen.com/blog/libpostal-1-0/ — embasa: parser sequencial estatístico (campos aleatórios condicionais), treino com mais de um bilhão de exemplos, precisão de parse completo de 99,45% em dados retidos, novos rótulos de subedificação e caixa postal.

**Sites/guias de referência**
- Repositório e documentação do libpostal — https://github.com/openvenues/libpostal — embasa: parser com rótulos de componentes, expansão de abreviações para normalização, uso em deduplicação por chaves normalizadas, limites (não geocodifica, não valida existência).
- Wiki do OpenStreetMap, notas de uso do libpostal — https://wiki.openstreetmap.org/wiki/Libpostal — embasa: papel de pré-processamento antes da busca e limites da ferramenta.
- Wiki do OpenStreetMap, esquema de endereços (`addr:*`) — https://wiki.openstreetmap.org/wiki/Key:addr:* — embasa: endereço sem rua (lugar), marca explícita de ausência de número, interpolação com exatidão, variação por país, endereço completo livre.
- Universal Postal Union, soluções de endereçamento (padrões S42 e S53) — https://www.upu.int/en/Postal-Solutions/Programmes-Services/Addressing-Solutions — embasa: elementos de endereço, gabaritos por país e o código postal como elemento essencial de triagem.
