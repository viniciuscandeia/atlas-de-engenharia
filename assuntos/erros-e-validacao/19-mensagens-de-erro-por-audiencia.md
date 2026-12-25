---
assunto: erros-e-validacao
topico: mensagens-de-erro-por-audiencia
resumo: "Redigir cada mensagem de erro para sua audiência (usuário final, integrador, operador), manter a mensagem externa sem vazamento e ligá-la ao registro interno completo por um identificador de correlação."
quando_ler: "ao definir o texto e o conteúdo de erros devolvidos por uma fronteira, ao revisar o que um erro revela ao exterior ou ao preparar mensagens para tradução"
relacionados: [erros-e-validacao/06-design-de-tipos-e-codigos-de-erro, erros-e-validacao/07-propagacao-traducao-e-contexto-entre-camadas, erros-e-validacao/16-acumulacao-e-relato-de-erros-de-validacao, erros-e-validacao/20-registro-e-agregacao-de-erros, erros-e-validacao/21-reducao-de-casos-de-erro-por-design, erros-e-validacao/23-antipadroes-e-criterios-de-escolha-em-erros-e-validacao]
---
# Mensagens de erro por audiência e sem vazamento de dados

## Conceitos

**Mensagem de erro** é o texto que um sistema produz para comunicar que uma operação não ocorreu como esperado. Ela tem leitores diferentes, com necessidades e níveis de confiança diferentes. Escrever uma única mensagem para todos produz texto técnico demais para o usuário e revelador demais para o exterior.

**Três audiências**

| Audiência | Quem é | Precisa saber | Não deve receber |
|---|---|---|---|
| Usuário final | Pessoa usando a interface, sem conhecer a implementação | O que aconteceu em termos do seu objetivo, por quê (quando útil e seguro), o que fazer agora | Jargão, códigos como texto principal, termos internos, culpa |
| Desenvolvedor integrador | Quem consome a API ou biblioteca de fora | Qual regra ou contrato foi violado, em qual campo ou parâmetro, como corrigir a chamada, um código estável legível por máquina | Estrutura interna, rastro de pilha, detalhes de infraestrutura |
| Operador / suporte / plantão | Quem mantém o sistema em produção | Causa técnica completa, contexto da requisição, componente que falhou, histórico | Nada é proibido, mas o acesso a esse detalhe é controlado e dados pessoais são mascarados |

**Duas camadas de informação.** Todo erro relevante tem:

- **Detalhe interno completo:** tipo da falha, rastro de pilha, causa encadeada, valores de contexto, componente, versão. Vai para o registro interno (ver [20](./20-registro-e-agregacao-de-erros.md)). Nunca sai da fronteira de confiança.
- **Mensagem externa:** texto curto, escolhido para a audiência, sem dado que ajude um atacante ou viole privacidade.

**Identificador de correlação** é um valor opaco, gerado por ocorrência, que aparece na mensagem externa e no registro interno. Ele é a ponte: o usuário ou integrador informa o identificador ao suporte, e o operador localiza o detalhe completo sem que o detalhe tenha saído do sistema.

**Mensagem acionável** responde, nesta ordem: o que aconteceu, por que (quando útil e seguro) e o que a pessoa pode fazer. Uma mensagem sem ação possível ("ocorreu um erro") obriga a pessoa a adivinhar ou abrir um chamado.

**Mensagem deliberadamente vaga** é uma escolha de projeto, não falha de redação: quando detalhar ajudaria um atacante (por exemplo, revelar qual parte de uma credencial está errada, ou se um recurso existe sem permissão para vê-lo) ou violaria privacidade, a mensagem externa é genérica e o detalhe fica só no registro interno. O controle de segurança em si (enumeração, respostas uniformes) é tratado em [seguranca-por-design](../seguranca-por-design/) e [identidade-e-acesso](../identidade-e-acesso/); aqui interessa o efeito na redação.

**Mensagem preparada para tradução** é separada em uma chave estável, um texto-modelo com parâmetros nomeados e os valores dos parâmetros. O texto final é montado perto da audiência, no idioma dela. A tradução em si (plural, gênero, direção de texto) está fora deste tópico: ver [arquitetura-de-clientes](../arquitetura-de-clientes/) e [produto-ux-e-processo](../produto-ux-e-processo/). O desenho visual do erro na interface também está fora: ver [formulários](../arquitetura-de-clientes/09-formularios-e-entrada-de-dados.md) e [estados de interface](../arquitetura-de-clientes/14-estados-de-interface-e-resiliencia-a-rede.md). Os campos de mensagem e detalhe no contrato da API estão em [apis-e-contratos](../apis-e-contratos/).

**Por que a técnica existe.** Erros são o momento em que o usuário está mais frustrado e o sistema mais exposto. Uma mensagem ruim custa chamados de suporte, abandono e retrabalho; uma mensagem reveladora entrega ao atacante o mapa do sistema (caminhos, consultas, versões, existência de contas). A solução é separar o que se diz de quem lê do que se registra para quem opera.

## Regras

1. **DEVE** escrever cada mensagem para uma audiência declarada e produzir variantes separadas quando houver mais de uma. Porque: o mesmo texto não atende ao usuário (precisa de linguagem simples) e ao integrador (precisa de precisão técnica).
2. **DEVE** incluir em toda mensagem externa acionável: o que aconteceu, por que quando útil e seguro, e o que fazer. Porque: sem o passo seguinte a pessoa não consegue se recuperar sozinha.
3. **DEVE** manter a mensagem externa de falha inesperada genérica e sem detalhe de implementação, registrando o detalhe completo apenas internamente. Porque: detalhes internos facilitam reconhecimento e ataque.
4. **NUNCA** expor na mensagem externa: rastros de pilha, mensagens cruas de exceções, consultas ou erros de banco de dados, caminhos de arquivo, nomes e versões de componentes, nomes de hosts ou serviços internos, segredos, dados pessoais de terceiros. Porque: cada item é entrada para um ataque direcionado ou violação de privacidade.
5. **DEVE** gerar um identificador de correlação por ocorrência, incluí-lo na mensagem externa de falhas que o usuário não consegue resolver sozinho e gravá-lo no registro interno junto ao detalhe completo. Porque: é o único caminho de diagnóstico para o suporte sem expor o detalhe ao cliente.
6. **DEVE** tratar o identificador como opaco: sem carregar dados do usuário, sequência previsível nem informação de estrutura. Porque: um identificador informativo vira novo canal de vazamento.
7. **DEVE** ter um ponto central de tradução de erro interno para erro externo na fronteira do sistema, com resposta genérica por padrão para qualquer falha não mapeada. Porque: tratamento espalhado deixa passar um caso cru em produção. Ver [07](./07-propagacao-traducao-e-contexto-entre-camadas.md).
8. **DEVE** verificar permissão antes de revelar se um recurso existe, e usar a mesma resposta para "não existe" e "sem acesso" quando a existência for sensível. Porque: o texto do erro não pode confirmar o que a permissão nega.
9. **DEVE** separar o código estável legível por máquina (reason, tipo) da mensagem textual, e dar ao integrador um campo de contexto estruturado para valores variáveis (nome do campo, limite). Porque: clientes que fazem parsing de texto quebram quando a redação muda. Ver [06](./06-design-de-tipos-e-codigos-de-erro.md).
10. **DEVE** descrever, para o integrador, o problema da chamada e a correção, sem informação de depuração da implementação. Porque: o detalhe de erro de contrato serve para corrigir o uso, não para inspecionar o servidor.
11. **DEVERIA** nomear o campo ou item afetado e a regra violada em erros de validação, e relatar todas as violações de uma vez. Porque: a pessoa corrige tudo numa rodada. Ver [16](./16-acumulacao-e-relato-de-erros-de-validacao.md).
12. **DEVERIA** usar voz neutra e foco na solução, evitando "inválido", "ilegal", "incorreto" e acusações ao usuário. Porque: a responsabilidade pelo funcionamento é do projeto do sistema, e o tom culpabilizador aumenta o abandono.
13. **DEVERIA** preservar o que o usuário já informou e oferecer a correção mais provável quando houver. Porque: reduz o esforço de recuperação.
14. **DEVERIA** montar mensagens a partir de chave estável, modelo com parâmetros nomeados e valores, nunca por concatenação de frases. Porque: a concatenação impede tradução correta e revisão do texto.
15. **DEVERIA** oferecer um nível adicional de ajuda (link de documentação, passo seguinte) quando o espaço da mensagem não comporta a explicação. Porque: mensagens curtas ficam legíveis e a explicação completa continua acessível.
16. **DEVERIA** mascarar ou omitir dados pessoais e credenciais também no registro interno e restringir o acesso a ele. Porque: o registro é um segundo repositório de dados sensíveis e também sofre vazamentos.
17. **EVITAR** código de erro como único conteúdo da mensagem ao usuário final. Porque: o código não diz o que fazer. Código serve ao diagnóstico, junto do texto.
18. **EVITAR** humor, exclamações e personificação em mensagens de erro. Porque: perdem a graça quando o erro se repete e atrapalham a leitura sob estresse.
19. **EVITAR** mensagens genéricas para erros que o usuário pode corrigir. Porque: "algo deu errado" onde cabia "o arquivo excede 10 MB" é falha de redação, não de segurança.
20. **EVITAR** a mensagem de depuração como texto de interface. Porque: ela pressupõe conhecimento da implementação que o usuário não tem.
21. **DEVERIA** primeiro eliminar a condição de erro por design quando possível. Porque: o melhor erro é o que não ocorre. Ver [21](./21-reducao-de-casos-de-erro-por-design.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O usuário pode corrigir o problema sozinho (campo, formato, limite) | Mensagem específica: o que, qual regra, como corrigir | Mensagem genérica com identificador de correlação |
| Falha inesperada interna (bug, dependência fora) | Texto genérico de "não foi possível concluir agora", orientação de tentar de novo ou contatar o suporte, mais o identificador | Se é transitória e há repetição segura, indicar que pode tentar de novo |
| A mensagem revelaria existência de recurso ou conta sem permissão | Resposta uniforme, idêntica para existe e não existe | Se a existência não é sensível, a mensagem específica é aceitável |
| O leitor é integrador | Código estável, regra violada, campo afetado, contexto estruturado | O texto pode ser mais curto se o código e o contexto bastam |
| O leitor é usuário final | Linguagem do domínio dele, ação concreta | Link para ajuda se a explicação não cabe |
| O leitor é operador | Detalhe completo no registro, acessado pelo identificador | Painel de erros agregados quando o volume é alto ([20](./20-registro-e-agregacao-de-erros.md)) |
| Há dúvida se um dado pode aparecer | Omitir da mensagem externa e deixar no registro interno | Revisar com o responsável por segurança |
| O mesmo erro precisa aparecer em vários idiomas | Chave estável, modelo parametrizado, valores separados | Texto fixo no idioma de origem como último recurso |
| O erro pode ser eliminado alterando a semântica da operação | Redefinir a operação ([21](./21-reducao-de-casos-de-erro-por-design.md)) | Manter o erro e redigir conforme esta tabela |
| Ambiente é desenvolvimento ou teste local | Detalhe mais verboso permitido, por configuração explícita | Em produção o padrão é sempre o mínimo |

> Nota (posição minoritária): a recomendação de idioma do texto voltado ao desenvolvedor mudou ao longo do tempo em uma referência de API: de "inglês" para "idioma nativo do serviço", enquanto a mensagem ao usuário final é localizada. Adote: texto do desenvolvedor em um idioma único e estável; texto do usuário localizado.

> Nota (posição minoritária): em ambientes internos e de baixa exposição, alguns times devolvem o detalhe técnico ao integrador para acelerar o diagnóstico. A posição dominante (e a adotada aqui) é não depender disso: o detalhe vive no registro e o identificador dá acesso a ele.

## Checklist

**Ao planejar**

- [ ] Cada erro tem audiência definida (usuário, integrador, operador) e variante de mensagem para cada.
- [ ] Existe ponto único de tradução de erro interno para erro externo, com resposta genérica por padrão.
- [ ] Existe identificador de correlação por ocorrência, propagado ao registro interno.
- [ ] Está definido o que nunca sai da fronteira (pilha, consultas, caminhos, versões, dados pessoais, existência de recursos).
- [ ] Mensagens são montadas por chave e parâmetros, prontas para tradução.
- [ ] Há política de acesso e de mascaramento para o registro interno.
- [ ] Os casos de erro evitáveis foram eliminados por design antes de redigir mensagens.

**Ao revisar**

- [ ] Nenhuma mensagem externa contém rastro de pilha, texto cru de exceção, consulta, caminho, nome de componente ou versão.
- [ ] Cada mensagem acionável diz o que aconteceu, por quê (quando seguro) e o que fazer.
- [ ] O tom é neutro e sem culpa; sem humor nem exclamação.
- [ ] O identificador está na mensagem externa das falhas não corrigíveis e no registro interno.
- [ ] O identificador é opaco e imprevisível.
- [ ] Erros de recurso inexistente e de acesso negado são indistinguíveis quando a existência é sensível.
- [ ] Clientes não precisam fazer parsing do texto: há código estável e contexto estruturado.
- [ ] Em produção, o modo verboso está desligado e falhas não mapeadas caem na resposta genérica.
- [ ] Dados pessoais e credenciais não aparecem em mensagem nem em registro.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Resposta de erro contendo rastro de pilha ou mensagem da exceção | Capturar na fronteira, registrar internamente, devolver texto genérico e identificador |
| Texto de erro de banco de dados repassado ao cliente | Traduzir para erro de domínio antes de sair; detalhe só no registro |
| "Ocorreu um erro" para falha corrigível | Dizer qual regra foi violada e como corrigir |
| "Erro 4021" como única informação | Texto em linguagem simples; código como complemento |
| Mensagem que acusa ("entrada inválida", "você errou") | Explicar a regra ou limite, em tom neutro |
| Mensagem diferente para "conta não existe" e "senha errada" | Resposta uniforme quando a existência for sensível |
| Cliente que lê o texto da mensagem para decidir o comportamento | Expor código estável e contexto estruturado |
| Frases montadas por concatenação ("O arquivo " + nome + " é grande") | Chave + modelo com parâmetros nomeados |
| Identificador sequencial ou com dados do usuário | Valor aleatório e opaco |
| Suporte pede capturas de tela e adivinha a causa | Pedir o identificador de correlação e localizar o registro |
| Modo de depuração ligado em produção | Configuração por ambiente com padrão mínimo; falhar fechado |
| Mesma mensagem copiada em vários pontos, com variações | Catálogo central de mensagens por código |
| Registro interno com senha, documento ou token em claro | Mascarar na origem; restringir acesso |
| Mensagem de depuração mostrada na interface | Mensagem própria para a audiência; depuração fica no registro |

## Exemplo agnóstico

Falha corrigível (validação) e falha inesperada na mesma fronteira.

```
// Catálogo de mensagens: chave estável + modelo com parâmetros nomeados
CATALOGO = {
  "ARQUIVO_GRANDE": {
    modelo_usuario:     "O arquivo tem {tamanho} e o limite é {limite}. Escolha um arquivo menor.",
    modelo_integrador:  "Campo '{campo}' excede o limite de {limite}.",
    corrigivel: true
  },
  "FALHA_INTERNA": {
    modelo_usuario:     "Não foi possível concluir agora. Tente de novo em instantes. Se persistir, informe o código {correlacao} ao suporte.",
    modelo_integrador:  "Falha interna. Informe a correlação {correlacao}.",
    corrigivel: false
  }
}

// Ponto único de tradução na fronteira
funcao traduzirParaExterno(erroInterno, audiencia, correlacao):
    se erroInterno e do tipo ErroDeDominioMapeado:
        chave = erroInterno.chave
        parametros = erroInterno.contextoSeguro   // só valores permitidos
    senao:
        chave = "FALHA_INTERNA"                   // padrão para qualquer falha não mapeada
        parametros = {}

    registrarInterno(
        correlacao = correlacao,
        tipo = erroInterno.tipo,
        pilha = erroInterno.pilha,
        causa = erroInterno.causa,
        contexto = mascarar(erroInterno.contexto)
    )

    entrada = CATALOGO[chave]
    modelo = (audiencia == INTEGRADOR) ? entrada.modelo_integrador : entrada.modelo_usuario
    parametros["correlacao"] = correlacao

    retornar {
        codigo:      chave,                       // estável, legível por máquina
        mensagem:    preencher(modelo, parametros),
        contexto:    parametros,                  // campo, limite, etc., estruturado
        correlacao:  correlacao                   // opaco, aleatório
    }

// Uso
funcao tratarRequisicao(req):
    correlacao = gerarIdOpaco()
    tentar:
        retornar executar(req)
    capturar erro:
        retornar traduzirParaExterno(erro, audienciaDe(req), correlacao)

// O que NUNCA aparece em traduzirParaExterno: pilha, texto cru da exceção,
// consulta, caminho, versão, nome de componente interno, dado pessoal.

// Suporte: recebe a correlação do cliente e consulta o registro interno
funcao diagnosticar(correlacao):
    retornar buscarRegistro(correlacao)           // detalhe completo, acesso restrito
```

Resultado externo para falha corrigível: `{codigo: "ARQUIVO_GRANDE", mensagem: "O arquivo tem 14 MB e o limite é 10 MB. Escolha um arquivo menor.", contexto: {tamanho: "14 MB", limite: "10 MB"}}`. Para falha inesperada: `{codigo: "FALHA_INTERNA", mensagem: "Não foi possível concluir agora... informe o código 7f3a9c ao suporte.", correlacao: "7f3a9c"}`.

## Referências

**Livros**

- Jakob Nielsen, *Usability Engineering* (1993), cap. 5, seções "Good Error Messages" (inclui mensagens em múltiplos níveis) e "Prevent Errors" — https://www.nngroup.com/books/usability-engineering/ — embasa: existência da seção sobre boas mensagens de erro e mensagens em níveis, e prevenção de erros. Página de catálogo aberta; o texto do capítulo (mensagens precisas, construtivas, corteses, em níveis) não foi aberto: citado por conhecimento consolidado e confirmado pelas fontes abertas abaixo.

**Artigos/papers**

- MITRE, *CWE-209: Generation of Error Message Containing Sensitive Information* — https://cwe.mitre.org/data/definitions/209.html — embasa: mensagem mínima útil à audiência, detalhe em registro protegido, tratamento interno de exceções, remoção de depuração em produção, consistência para não revelar estado interno.
- IETF, *RFC 9457: Problem Details for HTTP APIs* — https://www.rfc-editor.org/rfc/rfc9457.html — embasa: título estável e detalhe voltado a corrigir o problema (não depurar), recomendação de não fazer parsing do detalhe, identificador da ocorrência (`instance`), não expor rastros de pilha.

**Blogs**

- Nielsen Norman Group, *Error-Message Guidelines* — https://www.nngroup.com/articles/error-message-guidelines/ — embasa: visibilidade, tom não culpabilizador, linguagem humana, códigos só para diagnóstico, precisão, ação construtiva, prevenção e preservação da entrada.
- Nielsen Norman Group, *10 Usability Heuristics for User Interface Design* — https://www.nngroup.com/articles/ten-usability-heuristics/ — embasa: heurísticas 9 (reconhecer, diagnosticar e recuperar de erros: linguagem simples, problema preciso, solução construtiva) e 5 (prevenção de erros).

**Sites/guias de referência**

- OWASP, *Error Handling Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Error_Handling_Cheat_Sheet.html — embasa: resposta genérica ao cliente, detalhe só no registro do servidor, tratamento global, lista do que não expor (pilha, versões, caminhos, erros de banco), monitorar falhas de servidor.
- Google, *AIP-193: Errors* — https://google.aip.dev/193 — embasa: separação entre mensagem do desenvolvedor e mensagem localizada ao usuário, código estável legível por máquina com contexto estruturado, mensagens breves e acionáveis sem pressupor conhecimento da implementação, checagem de permissão antes da existência do recurso.
