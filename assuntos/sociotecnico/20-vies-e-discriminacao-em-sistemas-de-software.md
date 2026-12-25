---
assunto: sociotecnico
topico: vies-e-discriminacao-em-sistemas-de-software
resumo: "Como sistemas baseados em regras, cadastros e fluxos incorporam viés (preexistente, técnico, emergente) e como detectar, corrigir e reduzir o viés de automação de quem opera o sistema."
quando_ler: "ao modelar cadastros e formulários, definir valores padrão, regras de elegibilidade, pontuações e limiares, ou desenhar telas de decisão assistida por sistema"
relacionados: [sociotecnico/18-etica-e-responsabilidade-profissional, sociotecnico/19-avaliacao-de-impacto-e-danos, sociotecnico/21-padroes-enganosos-e-design-manipulativo, sociotecnico/11-cultura-de-engenharia-e-seguranca-psicologica, sociotecnico/01-fundamentos-de-sistemas-sociotecnicos, ia-como-componente, erros-e-validacao, produto-ux-e-processo, ciclo-de-vida-dos-dados]
---
# Viés e discriminação em sistemas de software

Este tópico trata de viés em sistemas que não dependem de aprendizado de máquina: modelos de dados, formulários, valores padrão, regras de negócio, pontuações, critérios de elegibilidade e a interação entre pessoa e sistema. Não cobre equidade e viés de modelos estatísticos (ver [IA como componente](../ia-como-componente/)), acessibilidade como prática de interface (ver [arquitetura de clientes](../arquitetura-de-clientes/) e [produto, UX e processo](../produto-ux-e-processo/)) nem validação de forma e semântica de entradas (ver [erros e validação](../erros-e-validacao/)). A ética profissional geral está em [18](./18-etica-e-responsabilidade-profissional.md); o procedimento de avaliação de danos está em [19](./19-avaliacao-de-impacto-e-danos.md); manipulação deliberada da pessoa usuária está em [21](./21-padroes-enganosos-e-design-manipulativo.md).

## Conceitos

**Sistema enviesado.** Um sistema é enviesado quando discrimina de forma sistemática e injusta indivíduos ou grupos em favor de outros. Os dois termos importam: sistemático (repetível, não acidental) e injusto (sem justificativa legítima que o sustente). Uma regra que trata pessoas de modo diferente por razão legítima não é viés; uma regra que produz o mesmo efeito por acidente de modelagem, sim.

**Taxonomia em três origens.** Classificação clássica de viés em sistemas computacionais:

| Tipo | Origem | Exemplo em sistema de regras |
|---|---|---|
| Preexistente | Instituições, práticas e atitudes sociais anteriores à tecnologia; entra por requisitos, por dados históricos ou pelo próprio projetista, de forma consciente ou não | Critério de elegibilidade copiado de uma norma que já excluía um grupo; regra de aprovação derivada de decisões históricas preconceituosas |
| Técnico | Decisões do projeto técnico: limites de hardware ou software, uso de algoritmo fora do contexto em que foi pensado, transformação de conceito humano em algo computável | Campo de nome com tamanho máximo e alfabeto restrito; ordenação alfabética que privilegia quem aparece primeiro; arredondamento de pontuação que cria degraus |
| Emergente | Surge só no uso real, quando muda a população usuária, o conhecimento da sociedade ou os valores culturais | Sistema pensado para um público urbano e conectado passa a atender população sem endereço formal ou sem dispositivo próprio |

Preexistente e técnico podem ser identificados no projeto; o emergente só aparece com uso real. Consequência: viés é um atributo do sistema em contexto, não de um componente isolado, e exige monitoramento depois da entrega, não apenas revisão antes dela.

**Onde o viés entra em sistemas de regras e cadastros.** Seis pontos de entrada recorrentes:

1. **Modelo de dados.** Cada campo obrigatório, tipo, domínio de valores e cardinalidade é uma afirmação sobre o mundo. Um campo "sexo" com dois valores, um endereço com logradouro e número obrigatórios, um nome dividido em "primeiro" e "último" excluem quem não se encaixa. A pessoa excluída não consegue sequer registrar a própria realidade.
2. **Formulário e valor padrão.** O padrão pré-selecionado é a decisão tomada pela maioria das pessoas que não prestam atenção; ele codifica um "usuário típico". Campos obrigatórios sem opção "outro" ou "não se aplica" forçam informação falsa, que depois é tratada como verdadeira.
3. **Regras de negócio, pontuações e limiares.** Pontuação aditiva com pesos e corte numérico transforma critérios sociais em número com ar de objetividade. Um limiar escolhido em cima de uma população histórica reproduz a distribuição dessa população.
4. **Variáveis substitutas (proxies).** Quando a característica que importa não é medida, usa-se uma variável correlata: código postal, tempo de residência, histórico de contato com serviços públicos, tipo de dispositivo, provedor de e-mail, nome. Se a variável correlaciona com um atributo protegido (raça, gênero, deficiência, origem, renda, idade), a regra passa a discriminar por esse atributo sem nomeá-lo. Em conjuntos de variáveis suficientemente ricos, a participação em um grupo protegido tende a estar codificada de forma redundante em outras colunas, então remover o atributo protegido do modelo não elimina o efeito.
5. **Dados históricos usados como verdade.** Decisões passadas servem de exemplo, de histórico de risco ou de base de comparação. Se tais decisões foram preconceituosas, a regra derivada ou a pontuação calibrada nelas as formaliza e as aplica a todos os casos futuros. Um caso real conhecido: um sistema de triagem de candidatos a uma escola médica, construído a partir de decisões anteriores, reproduziu a desvantagem sistemática de minorias e mulheres com credenciais equivalentes; a análise da época registrou que o programa não introduziu viés novo, apenas refletiu o que já estava no processo.
6. **Cobertura desigual de dados.** Grupos que usam mais serviços públicos aparecem mais nos registros administrativos. Um modelo de risco treinado em registros assim confunde "estar muito registrado" com "ser de maior risco": famílias pobres são superrepresentadas porque deixam mais rastros, e a pobreza é lida como risco.

**Exclusão por nome, endereço, idioma e dispositivo.** Casos específicos e muito comuns de viés técnico:

- *Nome*: suposição de um único nome completo, de duas partes, estável no tempo, em um único alfabeto, de comprimento limitado, único globalmente, sempre com sobrenome de família. Todas são falsas em escala global. O resultado é cadastro recusado, documento emitido com erro ou pessoa duplicada.
- *Endereço*: suposição de logradouro formal, numeração, código postal válido, residência fixa. Exclui população rural, em situação de rua, em ocupações, itinerante ou com endereços de formatos diferentes.
- *Idioma*: mensagens, termos jurídicos e fluxos só em um idioma ou em linguagem de nível de leitura alto excluem quem não domina o idioma ou tem baixa escolaridade; tradução parcial deixa o fluxo crítico (consentimento, recurso) sem cobertura.
- *Dispositivo e conexão*: exigir aplicativo recente, câmera, biometria, número de celular próprio ou conexão estável exclui quem compartilha aparelho, usa aparelho antigo ou não tem plano de dados. Biometria tem taxa de falha diferente por idade, ocupação manual e deficiência.

**Viés de automação.** Tendência de pessoas a favorecer a sugestão de um sistema automatizado e ignorar informação contraditória de outras fontes, mesmo quando correta. Duas formas:

- *Erro de comissão*: a pessoa segue a recomendação errada do sistema sem considerar outras informações.
- *Erro de omissão*: o sistema não sinaliza um problema e a pessoa, que deixou de monitorar, não o percebe.

Fatores que o agravam: carga alta e pressão de tempo, pouca experiência ou baixa confiança própria, poucas fontes alternativas, recomendação exibida de forma destacada, automação muito confiável por muito tempo (a confiança vira descuido), e ausência de responsabilização pessoal pela decisão final. O viés de automação transforma revisão humana nominal em carimbo: o sistema decide de fato, a pessoa assina.

**Por que a revisão humana não corrige sozinha.** Um sistema com "humano no circuito" só é seguro se o humano tem tempo, informação, autoridade e incentivo para discordar. Quando o painel mostra só a recomendação e o custo de discordar é maior que o de concordar, o circuito está aberto na prática.

**Efeito de escala e laços de retroalimentação.** Modelos de decisão com três traços (opacidade, escala e dano) são os mais perigosos: ninguém de fora enxerga a lógica, afetam muita gente e a decisão prejudica de verdade. Quando a decisão do sistema altera os dados que o alimentam (uma pontuação de risco alta leva a negar crédito ou emprego, o que aumenta o risco real), o laço confirma o próprio viés. Sistemas que atingem sobretudo pessoas com menos poder e sem canal de contestação não recebem a correção que o erro merece.

**Quem é invisível no projeto.** Dados e padrões tratam um grupo como norma (o "usuário padrão") e os demais como exceção. Quando a população de teste, a equipe e os requisitos compartilham o mesmo perfil, a lacuna não é percebida: ninguém na sala encontra o caso que exclui. A composição da equipe e dos grupos de teste é, portanto, uma medida de projeto, não um tema de recursos humanos.

## Regras

1. **DEVE** tratar viés como atributo de qualidade verificável, com critério de aceitação, dono e teste, ao lado de confiabilidade, precisão e desempenho. Porque: sem critério explícito, nenhuma revisão o procura.
2. **DEVE** registrar, para cada regra de elegibilidade, limiar, pontuação ou valor padrão, a justificativa de negócio, a fonte, a população para a qual foi calibrado e a data. Porque: regra sem origem não pode ser auditada e é herdada como se fosse fato.
3. **DEVE** modelar nome como texto livre de uma ou mais partes opcionais, em codificação universal de caracteres, sem comprimento máximo artificialmente curto, e separar "nome legal", "nome pelo qual a pessoa é chamada" e "nome para ordenação" quando o domínio exigir. Porque: estruturas fixas de primeiro e último nome rejeitam nomes reais.
4. **DEVE** modelar atributos sociais (gênero, estado civil, parentesco, raça ou cor, deficiência) apenas quando a regra de negócio ou a obrigação legal o exigir, com finalidade declarada, opção de não informar e conjunto de valores definido com representantes do grupo afetado ou fonte normativa. Porque: coletar sem finalidade cria matéria-prima para discriminação; coletar com menu pobre exclui.
5. **DEVE** oferecer caminho alternativo para quem não se encaixa no modelo (campo livre, revisão humana, atendimento por outro canal), com prazo e responsável definidos. Porque: todo modelo de dados tem exceções reais; sem válvula, a exceção vira exclusão.
6. **DEVE** tratar como proxy suspeita toda variável que correlacione com atributo protegido (localização, histórico de contato com serviços, dispositivo, provedor, sobrenome, idioma, horário de acesso) e justificar seu uso por relação causal com o objetivo, não por correlação. Porque: proxies reproduzem a discriminação sem nomeá-la.
7. **DEVE** medir o efeito das regras por grupo antes de ativar (taxa de aprovação, recusa, tempo de decisão, taxa de recurso e de reversão) e comparar entre grupos. Porque: viés de efeito só aparece em agregação por grupo.
8. **DEVE** garantir que toda decisão automatizada com efeito relevante sobre uma pessoa tenha motivo legível, canal de contestação com prazo, revisão por quem tenha autoridade e informação para reverter, e registro do resultado do recurso. Porque: sem contestação não há correção e o erro se repete em escala. Onde a lei de proteção de dados prevê, isso é direito do titular, não opção de produto: no Brasil, ele pode pedir revisão de decisão tomada unicamente por tratamento automatizado e informação sobre critérios e procedimentos (LGPD, art. 20).
9. **DEVE** preservar o dado original informado pela pessoa e o resultado da normalização separados. Porque: normalização com perda (remover acentos, truncar, mapear para um domínio menor) apaga informação e não é reversível.
10. **DEVERIA** usar valores padrão neutros ou ausentes (campo vazio obrigatório de escolha) quando o padrão influenciar o resultado do negócio, e padrão explícito só quando for o caso comprovadamente mais comum e inofensivo. Porque: o padrão é a decisão da maioria desatenta.
11. **DEVERIA** definir os limiares por análise de custo do erro para cada grupo (falso positivo e falso negativo têm custos diferentes para quem decide e para quem sofre), e documentar quem arca com cada erro. Porque: o corte é uma escolha ética, não estatística.
12. **DEVERIA** incluir no time de projeto, teste e revisão pessoas com experiências diferentes das do público central, e fazer teste de campo com grupos reais de diversos perfis. Porque: o caso excluído é percebido primeiro por quem convive com ele.
13. **DEVERIA** projetar telas de decisão assistida para reduzir viés de automação: apresentar os dados antes da recomendação, mostrar a recomendação como apoio e não como veredito, exibir a confiança e os fatores usados, exigir justificativa para concordar em casos de alto risco, introduzir casos de controle com erro conhecido, e medir a taxa de discordância. Porque: recomendação destacada e simples de aceitar é aceita.
14. **DEVERIA** acompanhar viés encontrado e corrigido como se acompanham defeitos: registro, severidade, dono, correção, teste de regressão. Porque: viés emergente aparece depois da entrega e precisa de fluxo para entrar.
15. **EVITAR** campos obrigatórios cujo valor a pessoa só pode fornecer mentindo (sobrenome, número, endereço fixo, sexo binário). Porque: o dado falso entra no cadastro e é tratado como verdadeiro nas regras seguintes.
16. **EVITAR** usar histórico de decisões anteriores, de contato com serviços ou de comportamento passado como medida de mérito ou risco sem testar se o histórico reflete tratamento desigual. Porque: o passado enviesado vira regra futura.
17. **EVITAR** remover o atributo protegido do conjunto de dados e declarar o sistema neutro. Porque: redundância de codificação em outras colunas mantém o efeito; sem a coluna, a medição por grupo fica impossível.
18. **EVITAR** apresentar pontuação numérica com precisão falsa (duas casas decimais) a quem decide. Porque: precisão aparente reforça confiança excessiva.
19. **EVITAR** que o mesmo time construa, opere e audite a regra sem revisão externa ao time. Porque: suposições compartilhadas não são vistas por quem as compartilha.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há campo cujo valor depende de cultura (nome, endereço, gênero, estado civil) | Aceite texto livre ou domínio aberto, valide só o que o negócio exige, ofereça "outro" e "não informar" | Se a obrigação legal exige formato rígido, mapeie o formato para o dado livre em camada separada e mantenha o original |
| A regra usa variável correlata a atributo protegido | Teste a relação causal com o objetivo; meça efeito por grupo; substitua por medida direta se existir | Se não existir medida direta e a regra é indispensável, documente a justificativa, limite o peso e institua revisão humana para os casos limítrofes |
| A pontuação decide elegibilidade | Publique critérios e pesos para a pessoa afetada, permita recurso e revise o corte por grupo a cada ciclo | Se os critérios não podem ser publicados por risco de fraude, publique o motivo e os fatores principais |
| O sistema recomenda e uma pessoa decide | Mostre dados antes da recomendação, exiba fatores, meça discordância, rode casos de controle | Se o volume impede revisão real, aceite que a decisão é automatizada e aplique as regras de decisão automatizada (contestação, motivo) |
| A decisão tem efeito severo ou irreversível (benefício, liberdade, moradia, saúde) | Exija revisão humana qualificada, prazo de recurso e avaliação de impacto prévia ([19](./19-avaliacao-de-impacto-e-danos.md)) | Para efeito leve e reversível, amostragem de revisão e monitoramento por grupo bastam |
| Os dados de base vêm de registros administrativos | Verifique quem está sub e superrepresentado; evite usar presença em registros como medida de risco | Se o registro é a única fonte, restrinja o uso a priorização de apoio, nunca a punição |
| O sistema entra em contexto novo (outro país, outro público, outra faixa de renda) | Revise suposições do modelo de dados, idioma, endereço, documentos e dispositivos antes da abertura | Se a revisão não é viável, lance em escala limitada com monitoramento por grupo |
| A tela precisa de valor padrão que afeta o resultado | Deixe vazio e obrigue escolha ativa | Se o fluxo ficaria inviável, use o padrão mais comum com registro de que foi padrão e meça a taxa de alteração |

> Nota (posição minoritária): parte da literatura jurídica e de políticas defende remover atributos protegidos das entradas ("cegueira ao atributo") por simplicidade e por vedação de tratamento diferenciado. A posição dominante em engenharia de equidade é que a remoção não elimina o efeito e impede a medição; mantém-se o atributo para auditoria, em acesso restrito e separado do caminho da decisão, quando a lei permitir. Onde a lei proíbe coletar, use proxies de auditoria agregados e dados de fonte externa.

> Nota (posição minoritária): alguns autores veem na própria automação de decisões públicas um problema que as correções técnicas não resolvem (a lógica de triagem de quem "merece" ajuda é o viés). A posição dominante em projeto é combinar correção técnica com contestação, transparência e limites de uso, e registrar que certas decisões não devem ser automatizadas.

## Checklist

**Ao planejar**

- [ ] A população atendida está descrita, inclusive quem é minoria, quem não tem documento padrão, endereço formal, dispositivo próprio ou domínio do idioma.
- [ ] Cada campo obrigatório foi justificado por finalidade; os que dependem de cultura aceitam variação.
- [ ] Nome, endereço, gênero e estado civil não estão modelados com suposições fixas.
- [ ] Existe lista de atributos protegidos no contexto legal e lista de proxies prováveis.
- [ ] Toda regra de elegibilidade, limiar e pontuação tem fonte, justificativa, dono e população de calibração.
- [ ] A fonte de dados históricos foi avaliada para tratamento desigual anterior e cobertura desigual.
- [ ] Definido como o efeito por grupo será medido (que dados, que acesso, que frequência) antes da entrega.
- [ ] Existe caminho de contestação e de exceção, com prazo e responsável.
- [ ] O papel da pessoa que decide foi desenhado (tempo, informação, autoridade, incentivo para discordar).
- [ ] O time e o grupo de teste incluem perfis diferentes do público central; há plano de teste de campo.
- [ ] A avaliação de impacto ([19](./19-avaliacao-de-impacto-e-danos.md)) foi feita para decisões de efeito severo.

**Ao revisar**

- [ ] Nomes com um só termo, com mais de duas partes, em outros alfabetos, com apóstrofo, hífen, números, e muito longos são aceitos e exibidos sem corromper.
- [ ] Endereços sem número, sem código postal, rurais, informais e sem residência fixa são aceitos ou têm fluxo alternativo.
- [ ] O fluxo completo funciona sem câmera, sem aplicativo recente, sem telefone próprio e em conexão ruim, ou há canal alternativo equivalente.
- [ ] Valores padrão não decidem resultado por omissão; padrões que existem estão justificados.
- [ ] Nenhum campo obrigatório força declaração falsa.
- [ ] Cada variável de regra foi testada contra atributos protegidos; correlação alta foi justificada ou removida.
- [ ] Taxas de aprovação, recusa, recurso e reversão foram comparadas entre grupos; diferenças grandes têm explicação documentada.
- [ ] Os limiares foram revistos desde a última calibração e a população mudou?
- [ ] A tela de decisão mostra os dados antes da recomendação, os fatores e a incerteza; a taxa de discordância é medida e não é zero.
- [ ] Motivo da decisão é comunicado à pessoa afetada de forma compreensível; recurso funciona de ponta a ponta.
- [ ] Viés encontrado após a entrega tem registro, correção e teste de regressão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Colunas "primeiro_nome" e "sobrenome" obrigatórias, com limite curto e alfabeto restrito | Nome livre com partes opcionais, codificação universal, limite generoso, nome de exibição separado |
| Campo "sexo" binário obrigatório sem justificativa legal | Remover, tornar opcional ou usar domínio definido por norma, com "não informar" |
| Endereço obrigatório com número e código postal para acesso a serviço essencial | Aceitar referência textual, localidade, ponto de apoio ou endereço de terceiros; fluxo alternativo |
| Valor padrão pré-marcado que favorece a opção mais lucrativa para o negócio | Estado vazio com escolha ativa ou padrão mais neutro com medição |
| Regra de risco que usa código postal, provedor de e-mail, modelo de aparelho ou idioma do navegador | Substituir por medida direta do que se quer prever; medir efeito por grupo |
| Pontuação histórica baseada em "já foi atendido", "já foi investigado", "já teve contato com serviço" | Medir o fenômeno real; separar presença em registros de risco; limitar o uso a oferta de apoio |
| Limiar de corte copiado de sistema anterior sem registro de origem | Reexaminar o limiar com dados atuais e por grupo; registrar dono e data |
| Sistema "neutro" porque não armazena raça, gênero ou idade | Medir efeito com atributo em base de auditoria separada; testar proxies |
| Pessoa operadora aprova 99% das recomendações em segundos | Medir discordância e tempo; dados antes da recomendação; casos de controle; revisar carga |
| Revisão humana existe no processo, mas a pessoa não vê os dados nem pode reverter | Dar acesso às fontes, autoridade para reverter e resposta com prazo |
| Pessoa recusada não sabe o motivo nem a quem recorrer | Motivo legível, canal de recurso e prazo; registrar resultado |
| Nenhuma métrica por grupo, apenas média geral | Segmentar por grupo e por faixa de entrada; alertar divergência |
| Teste só com dados sintéticos "limpos" e nomes simples | Conjunto de testes com casos reais anonimizados, diversidade de nomes, endereços, dispositivos |
| Dados em cadastro obrigatório forçam o preenchimento com valor falso, que depois alimenta regra | Opção "não informar" tratada como valor legítimo nas regras |
| Mensagem de erro culpa a pessoa ("nome inválido") | Aceitar o dado ou explicar o que o negócio exige e oferecer saída |
| Revisão de viés só antes do lançamento | Monitorar por grupo em produção, com revisão periódica e gatilho por mudança de população |
| Time homogêneo define casos de teste e critérios | Incluir revisão externa e grupos de teste diversos; consulta aos afetados |

## Exemplo agnóstico

Auditoria de uma regra de elegibilidade por pontuação, em pseudocódigo. A auditoria roda sobre as decisões passadas e a cada ciclo; o atributo protegido vive em base separada, só para auditoria, com acesso restrito. Essa base costuma guardar dado sensível (no Brasil, origem racial ou étnica, religião, saúde e vida sexual, entre outros; LGPD, arts. 5º, II, e 11): exige base legal, finalidade declarada, retenção definida e avaliação de impacto antes de existir. Ver [privacidade por design](../seguranca-por-design/19-privacidade-por-design.md).

```
# Entradas: decisoes(id, pontuacao, resultado, data), perfil(id, variaveis...),
#           grupo_auditoria(id, grupo)   # base separada, acesso restrito

funcao auditar_regra(janela):
    base = juntar(decisoes[janela], grupo_auditoria, por = id)
    registrar("decisões sem grupo informado", contar(decisoes[janela]) - contar(base))
    grupos = valores distintos de base.grupo

    # 1. taxa de resultado por grupo
    para cada g em grupos:
        n = contar(base onde grupo = g)
        se n < N_MINIMO:                         # poucas pessoas: uma decisão a mais cruza o corte
            registrar("amostra insuficiente, ampliar a janela", g, n)
            continuar
        taxa[g] = contar(base onde grupo = g e resultado = "aprovado") / n
    se tamanho(taxa) < 2 ou maximo(taxa) == 0:
        registrar("sem base de comparação entre grupos")   # não é prova de ausência de viés
    senao:
        para cada g em taxa:
            razao[g] = taxa[g] / maximo(taxa)    # razão de seleção
            # 0.80: regra dos quatro quintos, convenção de triagem de seleção de pessoal nos EUA;
            # trocar pelo critério do domínio e da jurisdição
            se razao[g] < 0.80:                  # alerta, não veredito
                registrar_alerta("disparidade de resultado", g, razao[g])

    # 2. proxies: variaveis que preveem o grupo
    para cada variavel v em perfil.variaveis_usadas_na_regra:
        forca[v] = associacao(v, grupo_auditoria.grupo)
        se forca[v] > LIMITE_PROXY:
            registrar_alerta("variavel candidata a proxy", v, forca[v])

    # 3. sensibilidade do limiar
    para cada corte em [corte_atual - 10, corte_atual, corte_atual + 10]:
        recalcular razao por grupo, com as mesmas guardas do passo 1
        registrar(corte, razoes)

    # 4. caminho de contestação
    para cada g em grupos:
        recurso[g]   = taxa de recursos abertos
        se recursos_julgados(g) >= N_MINIMO_RECURSOS:
            reversao[g] = recursos_revertidos(g) / recursos_julgados(g)
            tempo[g]    = mediana de tempo até resposta
        senao:
            registrar("recursos insuficientes para comparar", g)   # pode indicar canal desconhecido do grupo
    se tamanho(reversao) >= 2 e maximo(reversao) - minimo(reversao) > LIMITE_REVERSAO:
        registrar_alerta("erro desigual", grupo_de_maior(reversao), reversao)

    # 5. viés de automação: quando uma pessoa decide
    se houve recomendações revisadas por pessoa na janela:
        discordancia = proporcao de recomendações rejeitadas pela pessoa operadora
        se discordancia < PISO_DISCORDANCIA: registrar_alerta("provável carimbo", discordancia)
        controle = acerto da pessoa nos casos de controle com erro conhecido

    retornar relatorio com alertas, dono de cada regra, próxima revisão
```

Um alerta não prova discriminação: abre uma investigação com três perguntas, nesta ordem. A disparidade tem justificativa de negócio que não depende do atributo? Existe medida alternativa de efeito menor para o mesmo objetivo? O corte pode ser movido ou a regra substituída por revisão humana?

Esquema de dados neutro para nome e endereço sem suposições rígidas:

```
pessoa(id)
nome_registrado(
  pessoa_id, texto_completo,            # como a pessoa informou, sem truncar
  nome_de_tratamento,                   # opcional
  chave_de_ordenacao,                   # derivada; recalculável
  idioma_ou_alfabeto,                   # opcional
  vigencia_inicio, vigencia_fim         # histórico; nome muda
)
endereco_registrado(
  pessoa_id, texto_livre,               # sempre aceito
  referencia, localidade, pais,         # opcionais
  tipo,                                 # residência, contato, apoio, sem endereço fixo
  vigencia_inicio, vigencia_fim
)
atributo_social(
  pessoa_id, tipo, valor, finalidade,   # só com finalidade declarada
  origem,                               # informado pela pessoa, documento, terceiro
  situacao                              # informado, não informado, recusou
)
```

## Referências

**Livros**

- Virginia Eubanks, *Automating Inequality: How High-Tech Tools Profile, Police, and Punish the Poor*, introdução e estudos de caso (Indiana, Los Angeles, Allegheny) — https://hls.harvard.edu/today/algorithms-and-their-unintended-consequences-for-the-poor (entrevista da Harvard Law School, não o livro; livro não aberto, citado por conhecimento consolidado) — embasa: automação de elegibilidade, registros administrativos como medida de risco (pobreza lida como risco), necessidade de contestação e limites de uso.
- Cathy O'Neil, *Weapons of Math Destruction*, caps. 1 a 3 e conclusão — https://www.scientificamerican.com/blog/roots-of-unity/review-weapons-of-math-destruction/ (resenha detalhada; livro não aberto, citado por conhecimento consolidado) — embasa: opacidade, escala e dano; proxies; laços de retroalimentação; ausência de canal de contestação.
- Caroline Criado Perez, *Invisible Women*, introdução "The Default Male" (não aberto: citado por conhecimento consolidado; amostra oficial da editora localizada, mas ilegível na ferramenta) — embasa: "usuário padrão" como lacuna de dados; confirmado em parte pelo princípio de projeto para diversidade em Friedman e Nissenbaum (abaixo).

**Artigos/papers**

- Batya Friedman e Helen Nissenbaum, "Bias in Computer Systems", *ACM Transactions on Information Systems* 14(3), 1996 — https://homepages.cwi.nl/~steven/sigchi/bulletin/1996.1/friedman.html — embasa: definição de sistema enviesado, taxonomia preexistente, técnico, emergente, recomendações de projeto (diversidade, flexibilidade, rastrear viés como defeito, qualidade explícita).
- Solon Barocas e Andrew D. Selbst, "Big Data's Disparate Impact", *California Law Review* 104, 2016 — https://www.cs.yale.edu/homes/jf/BarocasDisparateImpact.pdf — embasa: rótulos e dados históricos enviesados (caso da triagem de candidatos), proxies e redundância de codificação, mascaramento, justificativa por necessidade do negócio. Escrito sobre mineração de dados; os mecanismos de proxy e de dados históricos valem também para regras codificadas à mão.

**Blogs**

- Patrick McKenzie, "Falsehoods Programmers Believe About Names" — https://www.kalzumeus.com/2010/06/17/falsehoods-programmers-believe-about-names/ — embasa: suposições falsas sobre nomes e diretrizes de modelagem (campo flexível, Unicode, sem comprimento máximo, histórico, não usar nome como chave).

**Sites/guias de referência**

- Estados Unidos, 29 CFR 1607.4(D), diretrizes de seleção de pessoal — https://www.law.cornell.edu/cfr/text/29/1607.4 — embasa: regra dos quatro quintos como indício de impacto adverso e a ressalva para números pequenos sem significância estatística.
- Brasil, Lei 13.709/2018 (LGPD) — https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm — embasa: dado pessoal sensível (art. 5º, II), hipóteses de tratamento (art. 11), revisão de decisão automatizada e informação sobre critérios (art. 20).
- Wikipedia, "Automation bias" — https://en.wikipedia.org/wiki/Automation_bias — embasa: definição, erros de comissão e omissão, fatores agravantes, mitigação por projeto, treinamento com erros introduzidos, responsabilização e transparência do raciocínio. Fonte secundária; os trabalhos originais sobre complacência e viés de automação (Parasuraman e Manzey, 2010) foram localizados mas não abertos.
