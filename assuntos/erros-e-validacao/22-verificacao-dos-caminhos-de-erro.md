---
assunto: erros-e-validacao
topico: verificacao-dos-caminhos-de-erro
resumo: "Como provar que tratamento de erros e validação funcionam: priorizar caminhos de erro, injetar falhas de dependências, cobrir regras de validação por classes e limites, checar consistência de estado e ausência de vazamento, e detectar erros ignorados por revisão e análise estática."
quando_ler: "ao planejar a estratégia de testes de um componente que chama dependências ou valida entrada, ao revisar tratadores de erro, ou ao definir verificações automáticas de CI para erros ignorados"
relacionados: [erros-e-validacao/01-fundamentos-de-erros-e-validacao, erros-e-validacao/03-fail-fast-assercoes-e-programacao-defensiva, erros-e-validacao/04-mecanismos-de-sinalizacao-de-erros, erros-e-validacao/08-pontos-de-tratamento-e-estrategias-de-recuperacao, erros-e-validacao/09-limpeza-de-recursos-e-garantias-de-seguranca-a-excecoes, erros-e-validacao/11-falha-parcial-em-operacoes-em-lote, erros-e-validacao/16-acumulacao-e-relato-de-erros-de-validacao, erros-e-validacao/19-mensagens-de-erro-por-audiencia, erros-e-validacao/20-registro-e-agregacao-de-erros, erros-e-validacao/23-antipadroes-e-criterios-de-escolha-em-erros-e-validacao, testes-e-qualidade, resiliencia-e-tolerancia-a-falhas, seguranca-por-design]
---
# Verificação dos caminhos de erro e da validação

## Conceitos

**Caminho de erro** é todo trecho executado só quando algo dá errado: ramo de tratamento de falha de dependência, limpeza após exceção, retorno de código de erro, rejeição de entrada inválida, compensação. **Caminho feliz** é o fluxo em que tudo funciona. Em suítes comuns, o caminho feliz recebe quase todos os testes e os caminhos de erro quase nenhum.

**Por que os caminhos de erro concentram defeitos.**

- São os menos exercitados: dependem de condições raras (disco cheio, tempo esgotado, resposta malformada) que o ambiente de teste não produz sozinho.
- Quem os escreve imagina a falha em abstrato e não a observa; o tratador nasce sem execução real.
- Têm lógica sutil: limpeza parcial, estado intermediário, repetição, reversão.
- São a "última linha de defesa": quando falham, transformam um erro recuperável em falha do sistema. Um estudo empírico de 198 falhas reais em sistemas distribuídos de dados concluiu que 92% das falhas catastróficas decorreram de tratamento incorreto de erros não fatais que o software já sinalizava explicitamente; cerca de um terço vinha de erros triviais no tratador (ignorar o erro, deixar marcador de pendência, capturar tipo genérico demais e abortar). Parte dessas falhas era detectável apenas exercitando o tratador (cobertura de instruções do código de erro) e 77% eram reproduzíveis por teste unitário, com poucos nós e poucos eventos de entrada. Os números descrevem aquela amostra, não todo software, mas a direção é consistente com outros estudos de defeitos em sistemas distribuídos.

**Três objetos de verificação distintos:**

1. **O tratador executa e faz a coisa certa** (decisão: repetir, degradar, propagar, abortar).
2. **O estado depois do erro é consistente** (sem recurso vazado, sem escrita pela metade, invariantes preservadas).
3. **O que sai para fora é seguro e útil** (mensagem, código e registro corretos, sem dados sensíveis).

**Injeção de falhas** é provocar deliberadamente uma falha para observar a reação. No nível de código, faz-se por dublê configurado para falhar (pelo mecanismo descrito em [11 de testes](../testes-e-qualidade/)), por interposição na fronteira com a dependência ou por camada de falha inserida no adaptador. Difere de chaos engineering ([resiliência](../resiliencia-e-tolerancia-a-falhas/)), que perturba o sistema em execução. Aqui o alvo é o código, de forma determinística e dentro da suíte.

**Falso positivo de injeção:** falhas injetadas podem criar estados que a dependência real nunca produz (por exemplo, falha numa sequência que o contrato garante impossível) e fazer asserções internas dispararem sem defeito real. Injete falhas que o contrato da dependência admite.

## Regras

1. **DEVE** inventariar, por chamada a dependência externa e por operação que altera estado, quais falhas ela pode produzir (ver [taxonomia](./02-taxonomia-de-erros.md)) e ter ao menos um teste por classe de falha tratada de modo distinto. Porque: o que não está listado não é testado, e o tratador não testado costuma estar errado.
2. **DEVE** exercitar cada tratador de erro ao menos uma vez com falha real injetada; cobertura de instruções do código de tratamento é meta mínima, medida separadamente da cobertura geral. Porque: a cobertura global esconde que justamente os tratadores ficam a 0%.
3. **DEVE** priorizar por risco: primeiro caminhos que tocam dados duráveis, dinheiro, autorização, limpeza de recursos e operações não idempotentes; depois degradação e repetição; por último erros de apresentação. Porque: o custo de testar tudo é alto e o dano varia muito por caminho.
4. **DEVE** verificar o estado após o erro, não só que o erro foi sinalizado: asserções sobre armazenamento, recursos liberados, contadores e filas ao final do teste. Porque: um erro corretamente reportado sobre estado corrompido é a falha mais cara de achar depois.
5. **DEVE** cobrir cada regra de validação com classes de equivalência válidas e inválidas e com valores de fronteira dos dois lados do limite (mínimo−1, mínimo, mínimo+1, máximo−1, máximo, máximo+1 quando ordenável). Porque: erros de comparação (`<` no lugar de `<=`) concentram-se nas fronteiras.
6. **DEVE** incluir nos testes de validação entradas ausentes, vazias, só com espaços, nulas, de tipo errado, de tamanho excessivo, com codificação inválida e com caracteres de controle, além das fronteiras numéricas e de data. Porque: são as variações em que parsers e normalizadores divergem.
7. **DEVE** testar a validação pela **interface pública da fronteira** (a entrada real), não só pelo validador isolado. Porque: o defeito comum é a regra existir e não estar ligada ao ponto de entrada (ver [consistência entre camadas](./17-consistencia-de-regras-entre-cliente-servidor-e-armazenamento.md)).
8. **DEVE** testar que entrada inválida é **rejeitada sem efeito colateral**: nenhuma escrita, evento ou chamada a dependência aconteceu. Porque: rejeição tardia, depois de efeitos parciais, é um defeito de ordem de operações.
9. **DEVE** incluir testes de que mensagens, códigos e registros produzidos nos caminhos de erro **não contêm** dados que não devem sair (segredos, dados pessoais, detalhes internos, rastros de pilha para o usuário final). Porque: o vazamento ocorre justamente no caminho que ninguém olha (ver [mensagens por audiência](./19-mensagens-de-erro-por-audiencia.md)).
10. **DEVE** fazer a revisão de código dedicada aos tratadores: cada tratador revisado responde o que faz com o erro, quem fica sabendo, em que estado o sistema fica. Porque: tratadores vazios e marcadores de pendência são os padrões de defeito mais baratos de achar.
11. **DEVE** automatizar em CI a detecção de erros ignorados (resultado de operação falível descartado, tratador vazio, captura genérica seguida de ação drástica, marcador de pendência dentro de tratador) e falhar o build. Porque: padrões sintáticos simples explicam boa parte das falhas e uma ferramenta os acha sem entender o domínio.
12. **DEVERIA** gerar a matriz de falhas por tabela: um conjunto de testes parametrizado que percorre (ponto de chamada × tipo de falha) em vez de um teste manual por combinação. Porque: reduz o custo marginal de cobrir novas combinações.
13. **DEVERIA** injetar a falha em **todos os pontos de falha possíveis de uma operação**, um por vez ("falhar na n-ésima chamada"), e conferir o invariante final em cada execução. Porque: cobre sistematicamente estados intermediários que ninguém pensou em listar.
14. **DEVERIA** testar combinações curtas: a primeira falha seguida de falha na limpeza ou na repetição. Porque: falhas reais em cadeia costumam envolver poucos eventos, e o erro dentro do tratador é típico.
15. **DEVERIA** reproduzir cada falha de produção como teste de regressão antes de corrigi-la, usando o registro dos eventos que a precederam. Porque: a maioria das falhas observadas é reproduzível em teste de unidade, com poucos componentes.
16. **DEVERIA** validar também o caminho de erro do próprio tratamento: erro durante a limpeza, durante o registro e durante a montagem da resposta de erro. Porque: o erro em tratador de erro costuma ser engolido ou mascara o original.
17. **EVITAR** dublês que falham de modo irreal (exceção que a dependência nunca lança, resposta incoerente com o contrato). Porque: gera falsos positivos e testes que travam o código a comportamento inexistente.
18. **EVITAR** testar só o tipo de erro e nunca a reação do consumidor ao erro (repetição, degradação, mensagem). Porque: a falha está no comportamento, não no tipo lançado.
19. **EVITAR** asserções que aceitam "qualquer erro" (`espera-se falha` sem identificar qual). Porque: o teste passa pelo erro errado, inclusive por um defeito do próprio teste.
20. **EVITAR** esperas reais e relógio real nos testes de tempo esgotado e de repetição; use relógio controlável. Porque: testes de erro lentos ou instáveis acabam desligados.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Dependência com contrato explícito de falhas | Um teste por falha do contrato que o código trata de modo distinto | Descubra falhas observadas (registros, incidentes) e derive os testes delas |
| Tratador sem teste e sem tempo para tudo | Priorize por dano: dados duráveis, dinheiro, segurança, vazamento de recurso | Cubra por tabela todos os tratadores com um caso de falha genérica |
| Operação com vários passos que alteram estado | Falhe em cada passo, um por vez, e verifique o invariante final | Um teste de falha no passo do meio e outro no último |
| Regra de validação ordenável (número, data, tamanho) | Seis valores de fronteira: mín−1, mín, mín+1, máx−1, máx, máx+1 | Uma amostra por classe de equivalência, válida e inválida |
| Regra de validação não ordenável (formato, enumeração) | Valor válido típico, cada tipo de violação, ausente, vazio, tipo errado | Use geração por propriedades ([11](../testes-e-qualidade/)) para explorar o espaço |
| Regra com combinação de campos | Tabela de decisão com cada condição variada isoladamente e as combinações que mudam o resultado | Limite a pares de campos de maior risco |
| Quer testar a unidade em isolamento | Dublê da dependência configurado para falhar de modo admitido pelo contrato | Use adaptador de falha na fronteira real, se o dublê esconder o comportamento |
| Defeito só aparece com interação entre componentes | Teste de integração com a dependência real num ambiente descartável e falha provocada na rede ou no processo | Registre como risco residual e cubra por exercício de falha ([resiliência](../resiliencia-e-tolerancia-a-falhas/)) |
| Detecção de erro ignorado | Verificador estático em CI com regras sobre resultado descartado, tratador vazio e captura genérica | Revisão de código com a lista de padrões a cada mudança de tratador |
| Mensagem pode conter dado de entrada ou de estado | Teste que injeta valor-isca sensível e confere que ele não aparece em resposta nem em registro | Revisão manual de cada ponto de formatação de mensagem |
| Falha de produção sem teste | Escreva primeiro o teste que reproduz, veja-o falhar, corrija | Se não reproduz, adicione registro que permita reproduzir na próxima ocorrência |
| Precisa de segurança contra entradas hostis | Aponte para a prática de segurança ([seguranca-por-design](../seguranca-por-design/)) | Mantenha aqui só os casos de validação de regra |

> Nota (posição minoritária): parte da literatura de testes defende que o esforço deve ir sobretudo para testes de sistema com falhas reais (perturbação do ambiente), por considerar que dublês de falha confirmam a imaginação do autor. A posição dominante, adotada aqui, é combinar: teste de unidade com injeção determinística para cobrir muitos caminhos barato, e poucos testes de integração/perturbação para o que dublê não representa.

> Nota (posição minoritária): alguns times tratam meta de cobertura de 100% das instruções de tratadores como custo sem retorno. A evidência empírica citada sugere o contrário para tratadores que protegem dados e recursos; para tratadores triviais (só repassam o erro), basta a verificação estática.

## Checklist

**Ao planejar**

- [ ] Há inventário das falhas possíveis por dependência e por operação que muda estado.
- [ ] Cada falha tem classificação (repetir, degradar, propagar, abortar) e o teste que a exerce.
- [ ] A ordem de teste segue o risco: dados duráveis, dinheiro, autorização, recursos.
- [ ] Cada regra de validação tem lista de classes válidas, inválidas e fronteiras.
- [ ] Defina o invariante de estado que vale após qualquer erro de cada operação.
- [ ] Defina a meta de cobertura dos tratadores, medida à parte.
- [ ] Decida quais verificações estáticas entram em CI e como se justifica uma exceção.
- [ ] Previsto o uso de relógio e fonte de falhas controláveis nos testes.

**Ao revisar**

- [ ] Nenhum tratador vazio, que só registra e segue, ou que deixa marcador de pendência.
- [ ] Nenhuma captura genérica seguida de abortar o processo.
- [ ] Nenhum resultado de operação falível descartado sem justificativa escrita.
- [ ] Cada tratador tem teste que o executa; o teste afirma o estado final e não só o tipo de erro.
- [ ] A falha injetada é admitida pelo contrato da dependência.
- [ ] Há teste para erro dentro da limpeza e dentro do registro do erro.
- [ ] Cada regra de validação tem testes nas fronteiras dos dois lados e passa pela entrada real.
- [ ] Rejeição de entrada não produz efeito colateral (verificado).
- [ ] Teste de vazamento confirma que mensagens e registros não carregam dado sensível.
- [ ] Os testes de tempo esgotado não dormem de verdade.
- [ ] Toda falha de produção corrigida deixou teste de regressão.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Cobertura global alta, cobertura dos ramos de erro próxima de zero | Meça e imponha cobertura do código de tratamento separadamente |
| Tratador vazio, ou só registro e continua | Decida a reação real (repetir, degradar, propagar) e teste-a; se for ignorar de propósito, comente o motivo |
| Marcador de pendência ("implementar depois") dentro de tratador | Trate como defeito aberto: bloqueie no CI e implemente |
| Captura de tipo de erro genérico seguida de encerrar o processo | Capture o tipo específico; trate o resto no ponto de tratamento central ([08](./08-pontos-de-tratamento-e-estrategias-de-recuperacao.md)) |
| Testes de falha que só verificam que "lançou algo" | Verifique o tipo/código específico e o estado final |
| Dublê que falha de forma impossível para a dependência real | Alinhe o dublê ao contrato; derive falhas de incidentes reais |
| Validação testada só no validador isolado | Teste pela fronteira real; um teste de ligação por ponto de entrada |
| Fronteiras testadas de um lado só | Teste os dois lados de cada limite |
| Rejeição de entrada depois de escrita parcial | Valide tudo antes do primeiro efeito; teste que nada mudou na rejeição |
| Teste de erro com espera real que fica lento ou instável | Relógio e agendador controláveis |
| Mensagem de erro de teste mostra valor sensível da entrada | Teste com valor-isca e asserção de ausência nos retornos e registros |
| Erro da limpeza mascara o erro original | Teste explícito: falha na limpeza preserva o erro original e registra o secundário |
| Falha de produção corrigida sem teste | Reproduza antes de corrigir; deixe o teste no repositório |
| Verificador estático sem política, com avisos ignorados | Falhe o build; permita exceção só por marca explícita e revisada |

## Exemplo agnóstico

Matriz de falhas por tabela para uma operação "transferir saldo" com três passos que alteram estado: debitar origem, creditar destino, registrar auditoria. A dependência de armazenamento é um dublê que falha na n-ésima chamada com falha admitida pelo contrato.

```text
função testar_transferir_com_falha_no_passo(n, tipo_falha):
    armazenamento = dublê_armazenamento(estado_inicial)
    armazenamento.falhar_na_chamada(n, tipo_falha)   # tipo admitido pelo contrato
    relógio = relógio_controlável()

    resultado = transferir(origem, destino, 100, armazenamento, relógio)

    # 1. o erro foi sinalizado de forma correta
    afirmar resultado.é_erro
    afirmar resultado.código == código_esperado(tipo_falha)    # específico, não "qualquer erro"

    # 2. estado consistente (invariante: soma dos saldos igual à inicial; auditoria casa com saldos)
    afirmar armazenamento.soma_saldos() == estado_inicial.soma_saldos()
    afirmar armazenamento.auditoria_coerente_com_saldos()

    # 3. nada sensível vaza
    afirmar não_contém(resultado.mensagem_externa, [numero_conta, saldo])
    afirmar não_contém(registro_capturado(), [numero_conta_completo])

para n em 1..3:
    para tipo em [tempo_esgotado, conflito, indisponível, resposta_malformada]:
        testar_transferir_com_falha_no_passo(n, tipo)
```

Regra de validação com fronteiras (valor deve estar entre 1 e 100, inclusive), pela fronteira real e com verificação de ausência de efeito:

```text
tabela casos:
    # entrada,  esperado,       efeito_esperado
    (0,         rejeita,        nenhum)      # mín-1
    (1,         aceita,         criar)       # mín
    (2,         aceita,         criar)       # mín+1
    (99,        aceita,         criar)       # máx-1
    (100,       aceita,         criar)       # máx
    (101,       rejeita,        nenhum)      # máx+1
    (ausente,   rejeita,        nenhum)
    ("abc",     rejeita,        nenhum)      # tipo errado
    ("  ",      rejeita,        nenhum)
    (nulo,      rejeita,        nenhum)

para cada (entrada, esperado, efeito) em casos:
    chamada = requisição_pública(campo=entrada)           # pela fronteira real
    afirmar chamada.resultado == esperado
    se efeito == nenhum: afirmar armazenamento.sem_escritas() e fila.vazia()
```

Verificação estática mínima em CI (regras, não produto): falhar se houver (a) resultado de operação falível descartado sem marca de exceção, (b) tratador cujo corpo é vazio ou só registro, (c) captura de tipo genérico cujo corpo encerra o processo, (d) marcador de pendência dentro de tratador.

## Referências

**Livros**

- Michael Nygard, *Release It!*, 2ª ed., capítulo "Create Stability" (padrões Fail Fast, Timeouts, Circuit Breaker, Test Harnesses; antipadrão Integration Points) — https://pragprog.com/titles/mnee2/release-it-second-edition/ — embasa: o ponto de integração como principal fonte de falha e a necessidade de testar o sistema com dependências que se comportam mal (página da editora, sem texto integral; o detalhe do padrão Test Harnesses é conhecimento consolidado do capítulo, não aberto).
- Steve McConnell, *Code Complete*, 2ª ed., capítulos sobre tratamento de erros e testes de desenvolvedor (particionamento de equivalência, análise de limites) — (não aberto: citado por conhecimento consolidado) — embasa: classes de equivalência, valores de fronteira e testes de entrada inválida; confirmado pela fonte aberta sobre análise de valor limite listada abaixo.

**Artigos/papers**

- Ding Yuan et al., *Simple Testing Can Prevent Most Critical Failures*, OSDI 2014 — https://www.usenix.org/conference/osdi14/technical-sessions/presentation/yuan — embasa: tratamento de erro como última linha de defesa, falhas reproduzíveis com poucos nós, verificador estático dos padrões de tratador (resumo da página oficial; o PDF não pôde ser lido como texto, números detalhados vêm da resenha abaixo).
- Westley Weimer e George Necula, *Exceptional Situations and Program Reliability*, TOPLAS 2008 — https://www.microsoft.com/en-us/research/?p=184193 — embasa: dificuldade de escrever tratadores corretos, análise de fluxo que acompanha obrigações pendentes (limpeza) em caminhos excepcionais, mais de mil defeitos de tratamento de erro em quase 4 milhões de linhas (resumo da página; o PDF integral não pôde ser lido).
- Haryadi Gunawi et al., *What Bugs Live in the Cloud? A Study of 3000+ Issues in Cloud Systems*, SoCC 2014 — https://www.usenix.org/publications/login/aug15/gunawi — embasa: estudo de 3.655 problemas relevantes em seis sistemas distribuídos e base de dados pública; os percentuais por categoria de erro não foram confirmados na página aberta, então a seção Conceitos não os usa.

**Blogs**

- Adrian Colyer, *The Morning Paper* — resenha de "Simple testing can prevent most critical failures" — https://blog.acolyer.org/2016/10/06/simple-testing-can-prevent-most-critical-failures/ — embasa: 92% de falhas catastróficas por tratamento incorreto de erros não fatais, 77% reproduzíveis em teste de unidade, três padrões de tratador defeituoso, 23% detectáveis com cobertura total de instruções de tratamento, recomendações de revisão e de verificação estática.

**Sites/guias de referência**

- Wikipedia, *Boundary-value analysis* — https://en.wikipedia.org/wiki/Boundary-value_analysis — embasa: classes de equivalência válidas e inválidas, valores nas duas bordas de cada partição, incremento mínimo.
- Wikipedia, *Fault injection* — https://en.wikipedia.org/wiki/Fault_injection — embasa: injeção de falhas em tempo de compilação e de execução para alcançar código de tratamento raramente executado; risco de falsos positivos por estados impossíveis.
- Documentação do verificador de erros ignorados `errcheck` — https://github.com/kisielk/errcheck — embasa: verificação automática de que todo erro retornado é tratado ou explicitamente descartado; códigos de saída para uso em CI; limite: não avalia o que se faz com o erro depois de atribuído.
