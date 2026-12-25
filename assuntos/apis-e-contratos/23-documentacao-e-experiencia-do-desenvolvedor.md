---
assunto: apis-e-contratos
topico: documentacao-e-experiencia-do-desenvolvedor
resumo: "Tipos de documentação de API e a pergunta de cada um, sincronia com o contrato, tempo até a primeira chamada, ambiente de testes para consumidores, changelog, estado do serviço, depuração e métricas de experiência do desenvolvedor."
quando_ler: "ao publicar uma API para consumidores externos ou internos, ao desenhar portal de desenvolvedores, ambiente de testes, changelog ou métricas de adoção"
relacionados: [apis-e-contratos/06-descricao-formal-de-contratos, apis-e-contratos/10-formato-de-erro, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/16-versionamento-de-api, apis-e-contratos/17-deprecacao-e-sunset, apis-e-contratos/18-contrato-de-rate-limiting-e-quotas, apis-e-contratos/19-webhooks-de-saida, apis-e-contratos/21-design-de-sdk, apis-e-contratos/22-design-de-cli, apis-e-contratos/24-governanca-e-ciclo-de-vida-de-apis]
---
# Documentação de API e experiência do desenvolvedor

## Conceitos

**Experiência do desenvolvedor (DX)** é o conjunto de tudo que o consumidor encontra entre descobrir a API e tê-la em produção: documentação, credenciais, ambiente de testes, mensagens de erro, bibliotecas, mudanças, suporte. O contrato técnico (ver [06](./06-descricao-formal-de-contratos.md)) é necessário, mas não suficiente: uma API correta e indocumentada não é adotada, ou é adotada com muito suporte.

**Quatro necessidades, quatro formas de documentação** (modelo dominante, com base no estado do leitor: estudando ou trabalhando):

| Tipo | Estado do leitor | Pergunta que responde | Forma |
|---|---|---|---|
| Tutorial / início rápido | Estudando, sem competência ainda | "Como eu começo e vejo funcionar?" | Caminho único, sem escolhas, ambiente controlado, resultado visível no fim |
| Guia de tarefa (how-to) | Trabalhando, já competente | "Como faço X?" | Passos com ramificações ("se isto, então aquilo"), assume contexto |
| Referência | Trabalhando, consultando | "Qual o formato exato de Y?" | Seca, completa, exata, estruturada igual ao contrato |
| Explicação / guia conceitual | Estudando, refletindo | "Por que é assim? Como o modelo funciona?" | Prosa de contexto: autenticação, modelo de recursos, consistência, limites |

Nota de aplicação a APIs: além dos quatro, o consumidor precisa de **exemplos executáveis** (código que roda contra o ambiente de testes), **changelog**, **página de estado** e **canais de suporte**. Eles não são um quinto tipo, mas peças do mesmo sistema.

**Tempo até a primeira chamada bem-sucedida (TTFC)**: intervalo entre o primeiro contato (ou a geração de credenciais, conforme a definição adotada) e a primeira resposta de sucesso. É o indicador mais usado de qualidade do onboarding. Segmentar em etapas (navegar até cadastrar; cadastrar até primeira chamada) localiza o atrito.

**Documentação gerada versus escrita**: a referência é derivável do contrato formal (campos, tipos, restrições, códigos de erro); o resto (tutorial, guia, explicação, descrições com intenção) é escrito por humanos. A fronteira correta é: gerar tudo que é fato do contrato, escrever tudo que é intenção, motivo e contexto.

**Ambiente de testes (sandbox)**: instância isolada da API, com credenciais e dados separados de produção, na qual o consumidor integra sem efeitos reais (dinheiro, e-mails, dados de clientes).

## Regras

1. **DEVE** separar a documentação por tipo (tutorial, guia de tarefa, referência, explicação) e não misturar no mesmo documento. Porque: quem está estudando e quem está trabalhando precisam de coisas opostas; o texto misto serve mal aos dois.
2. **DEVE** gerar a referência a partir da descrição formal do contrato, nunca manter à mão uma cópia dos campos. Porque: cópia manual diverge do comportamento real e vira a fonte de bugs de integração.
3. **DEVE** versionar a documentação junto ao contrato e exigir atualização de descrições no mesmo pedido de mudança que altera a API. Porque: documentação em ciclo separado envelhece no primeiro mês.
4. **DEVE** ter um início rápido que leve de zero a uma chamada bem-sucedida em poucos minutos, com um único caminho, credencial de teste disponível e resposta esperada mostrada. Porque: é o ponto onde mais consumidores desistem.
5. **DEVE** garantir que todo exemplo de código seja executado automaticamente contra o ambiente de testes em integração contínua. Porque: exemplo quebrado destrói confiança mais que ausência de exemplo.
6. **DEVE** documentar, na referência de cada operação: descrição, parâmetros (tipo, obrigatoriedade, restrições, padrão), exemplo de requisição, exemplo de resposta de sucesso e de cada erro relevante, permissões exigidas e limites aplicáveis. Porque: são as perguntas que o consumidor faz ao consultar uma operação.
7. **DEVE** documentar autenticação, formato de erro (ver [10](./10-formato-de-erro.md)), paginação, idempotência (ver [12](./12-idempotency-keys.md)), limites (ver [18](./18-contrato-de-rate-limiting-e-quotas.md)) e versionamento (ver [16](./16-versionamento-de-api.md)) em guias conceituais únicos, referenciados pelas operações. Porque: são transversais, e repetir em cada operação gera inconsistência.
8. **DEVE** oferecer ambiente de testes isolado de produção em dados, credenciais e efeitos externos, com credenciais distinguíveis das de produção (prefixo ou formato diferente) e erro claro ao misturá-las. Porque: evita efeito real acidental e confusão sobre qual ambiente respondeu.
9. **DEVE** manter o ambiente de testes com o mesmo contrato e o mesmo formato de erro que produção, inclusive no limite de taxa: mesmos códigos, cabeçalhos e forma de sinalizar a espera. Os valores do limite podem ser menores, desde que publicados. Porque: o consumidor valida o tratamento de limites e falhas antes de ir ao ar; ambiente que mente gera surpresa em produção, e ambiente dimensionado como produção raramente se justifica.
10. **DEVE** oferecer no ambiente de testes um conjunto fixo de dados e entradas mágicas que provoquem cada resultado relevante (sucesso, recusa, falha de validação, timeout, evento assíncrono tardio). Porque: o consumidor precisa exercitar caminhos de erro e ele não consegue forçá-los em um sistema real.
11. **DEVE** publicar changelog datado e ordenado do mais novo para o mais antigo, com tipos de mudança (adicionado, alterado, depreciado, removido, corrigido, segurança), destacando mudanças incompatíveis. Porque: o consumidor decide se e quando agir lendo uma lista, não o histórico de commits.
12. **DEVE** retornar em toda resposta, inclusive de erro, um identificador de requisição, e mostrá-lo na mensagem de erro e nos registros disponíveis ao consumidor. Porque: é a chave para o suporte localizar a requisição exata sem trocar dados sensíveis.
13. **DEVE** publicar uma página de estado do serviço, separada da infraestrutura da própria API, com incidentes, manutenções e histórico. Porque: quando a API cai, o consumidor precisa distinguir falha própria de falha do provedor e a página não pode cair junto.
14. **DEVERIA** disponibilizar um explorador interativo (executar chamadas pela documentação, com credencial de teste do próprio usuário). Porque: reduz o TTFC; o consumidor aprende vendo requisição e resposta reais.
15. **DEVERIA** oferecer uma coleção de requisições importável e bibliotecas cliente (ver [21](./21-design-de-sdk.md)) e ferramenta de linha de comando (ver [22](./22-design-de-cli.md)) como atalhos para o início rápido. Porque: consumidores querem começar na ferramenta que já usam.
16. **DEVERIA** oferecer ao consumidor um registro de requisições recentes (método, caminho, status, erro, identificador, carga com dados sensíveis mascarados) e de entregas de webhook (ver [19](./19-webhooks-de-saida.md)) com reenvio manual. Porque: reduz tickets de "o que eu enviei?" e "chegou?".
17. **DEVERIA** medir o TTFC por percentis, a taxa de credenciais nunca usadas, a conclusão do início rápido, os tickets por integração e a satisfação com a documentação, e revisá-los em cadência fixa. Porque: sem medição, qualidade de DX vira opinião.
18. **DEVERIA** gerar rascunho de entrada de changelog automaticamente a partir da diferença entre versões do contrato, com revisão humana antes de publicar. Porque: a detecção é mecânica, a explicação do impacto não.
19. **DEVERIA** anunciar mudanças incompatíveis e depreciações por mais de um canal (changelog, e-mail ao contato técnico da conta, aviso nas respostas, painel do consumidor) e segmentar quem realmente usa o item afetado. Porque: o consumidor não lê o changelog ativamente; o aviso direcionado é o que gera ação (ver [17](./17-deprecacao-e-sunset.md)).
20. **DEVERIA** ter um dono nomeado para a documentação e um fluxo de feedback em cada página (útil/não útil, comentário, link para reportar erro). Porque: documentação sem dono apodrece e sem feedback ninguém sabe onde.
21. **EVITAR** esconder armadilhas (pré-requisitos, limites, comportamento assíncrono) para encurtar o início rápido. Porque: o atrito só muda de lugar, para a implementação, onde custa mais.
22. **EVITAR** que a referência vire explicação; quando um exemplo cresce em "por quê" e "e se", mover para guia conceitual e linkar. Porque: a referência incha, e a explicação nunca se desenvolve direito.
23. **EVITAR** exigir contato com vendas, aprovação manual ou cartão para obter credencial de teste, salvo restrição regulatória. Porque: dias de espera zeram o TTFC como indicador e matam o interesse.
24. **EVITAR** dados de exemplo realistas derivados de dados reais. Porque: vazamento e risco de privacidade; use dados sintéticos reconhecíveis como falsos.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Existe descrição formal do contrato | Gerar a referência dela e validar no pedido de mudança que descrições e exemplos estão preenchidos | Escrever a descrição formal primeiro (ver [06](./06-descricao-formal-de-contratos.md)); não documentar à mão em paralelo |
| A pergunta do leitor é "como começo" | Tutorial com caminho único e resultado visível | Se é "como faço X" com contexto, guia de tarefa com ramificações |
| A informação é dado exato (campo, código, limite) | Referência | Se é motivo ou modelo mental, explicação |
| Consumidores externos, públicos ou parceiros | Ambiente de testes completo com cadastro autoatendido, entradas mágicas e dados de exemplo | Internos: ambiente compartilhado de homologação com dados sintéticos e documentação mínima, mas ainda com início rápido |
| API tem efeito irreversível ou financeiro | Ambiente de testes obrigatório, com credenciais incompatíveis com produção | Com efeito reversível, sandbox opcional, mas simular falhas ainda vale |
| Comportamento assíncrono (eventos, webhooks, operações longas) | Ambiente de testes que simule a passagem do tempo e dispare eventos sob demanda | Documentar explicitamente que o ambiente é síncrono e o que difere |
| Mudança é aditiva e compatível | Entrada no changelog; sem aviso ativo | Se incompatível ou depreciação: aviso ativo direcionado, guia de migração e prazo (ver [17](./17-deprecacao-e-sunset.md)) |
| Muitos tickets repetidos sobre o mesmo tema | Corrigir a documentação ou a mensagem de erro na origem | Não escalar suporte antes de corrigir a causa |
| API pequena e interna | Reunir tudo em uma página navegável por busca | API grande: portal com navegação por tipo, busca e filtros por produto |
| Exemplos em várias linguagens | Gerar trechos a partir do contrato e testá-los | Se não for possível gerar, limitar a poucas linguagens e testar em CI |

> Nota (posição minoritária): parte dos autores trata o tutorial e o guia de tarefa como um só ("guia"), e há defensores de documentação de API só por exemplos ("code-first"). A posição dominante, adotada aqui, é manter as formas separadas, porque misturar estado de estudo e de trabalho prejudica ambos. Para APIs muito pequenas, uma página única com início rápido e referência é aceitável.

> Nota (posição minoritária): TTFC é definido de formas diferentes (do primeiro contato, da geração de credenciais, ou "tempo até 200"). Escolha uma definição, registre-a e mantenha-a constante; compare tendências, não números absolutos entre empresas. Benchmarks genéricos ("menos de 15 minutos") circulam sem fonte confiável.

## Checklist

**Ao planejar**

- [ ] Os leitores-alvo (iniciante, integrador experiente, gerente técnico, suporte) estão identificados e cada um tem seu ponto de entrada.
- [ ] A estrutura prevê os quatro tipos separados, mais changelog, estado e suporte.
- [ ] A referência será gerada do contrato formal; está definido o que fica de fora da geração (conceitos, guias).
- [ ] A cobrança de descrição e exemplo nos campos do contrato está no fluxo de revisão.
- [ ] Credencial de teste é autoatendida; o caminho da página inicial à primeira chamada tem número de passos conhecido.
- [ ] O ambiente de testes tem escopo definido: isolamento, dados fixos, entradas mágicas, simulação de tempo e eventos, limites com o mesmo contrato de produção e valores publicados.
- [ ] Há política de limpeza e de redefinição dos dados de teste e de retenção dos registros.
- [ ] Canais de comunicação de mudanças e de suporte estão definidos, com dono e tempo de resposta esperado.
- [ ] As métricas de DX e a cadência de revisão estão escolhidas antes do lançamento.

**Ao revisar**

- [ ] Todo exemplo de código é executado em CI contra o ambiente de testes e falha o build se quebrar.
- [ ] Toda operação tem descrição, parâmetros, exemplos de sucesso e de erro, permissões e limites.
- [ ] O pedido de mudança que altera o contrato traz documentação e entrada de changelog.
- [ ] Mudanças incompatíveis têm guia de migração, data e comunicação direcionada.
- [ ] Toda resposta traz identificador de requisição e a documentação ensina a informá-lo ao suporte.
- [ ] Credenciais de teste e de produção são visualmente e tecnicamente distintas.
- [ ] A página de estado é hospedada fora da infraestrutura da API.
- [ ] Um desenvolvedor que nunca viu a API conseguiu completar o início rápido sem ajuda (teste de usabilidade com tempo cronometrado).
- [ ] Datas no changelog estão em formato internacional inequívoco; versões têm entrada, inclusive as retiradas.
- [ ] A documentação não cita comportamento que o contrato ou a implementação não têm mais.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Só existe referência gerada, sem tutorial nem guias | Escrever início rápido, guias de tarefa e conceitos; a referência sozinha deixa o consumidor sem ponto de partida |
| Tutorial cheio de opções, ramificações e explicações teóricas | Reduzir a caminho único; mover alternativas para guias de tarefa e teoria para explicação |
| Referência com parágrafos longos de motivação | Mover para guia conceitual e linkar |
| Documentação escrita à mão com campos que divergem da API | Gerar do contrato; teste de contrato que falha quando a documentação diverge |
| Exemplos que não rodam, com credencial fictícia ou campos antigos | Executar exemplos em CI; manter coleção de exemplos junto do código |
| Ambiente de testes sem limites, sem erros e sempre com sucesso | Igualar limites e erros de produção; oferecer entradas mágicas para falhas |
| Ambiente de testes com dados reais ou sem isolamento | Dados sintéticos, credenciais separadas, efeitos externos desligados |
| Ambiente de testes que reinicia sem aviso e apaga trabalho do consumidor | Política publicada de limpeza; permitir exportar ou recriar configuração |
| Changelog é o log de commits ou nunca é atualizado | Entradas curadas por humanos a partir da diferença gerada entre versões |
| Mudança incompatível anunciada só no changelog | Aviso ativo por e-mail, cabeçalhos e painel; segmentar por uso real |
| Erro sem identificador, impossível para o suporte localizar | Identificador em toda resposta e nos registros do consumidor |
| Página de estado hospedada na mesma infraestrutura da API | Hospedar em provedor independente |
| Suporte responde as mesmas perguntas toda semana | Tornar cada resposta repetida uma correção de documentação, mensagem de erro ou contrato |
| Credencial só após reunião ou aprovação manual | Cadastro autoatendido para teste; aprovação só para produção |
| Nenhuma medida de TTFC, credenciais não usadas ou satisfação | Instrumentar o funil e revisar mensalmente |
| Documentação sem dono, sem data de última revisão | Nomear dono; mostrar data de atualização; ciclo de revisão |
| Dados de exemplo parecem reais e contêm informação pessoal | Dados sintéticos óbvios (marcados como fictícios) |
| Portal que exige conta para ler a referência de uma API pública | Referência pública; exigir conta só para credenciais |

## Exemplo agnóstico

Fluxo de propagação de uma mudança de contrato para os artefatos do consumidor, e esqueleto do início rápido.

```text
# 1. Pedido de mudança (pré-integração)
verificar_contrato(novo_contrato):
    exigir descricao em todo campo e operação
    exigir exemplo de sucesso e de cada erro documentado
    comparar(contrato_atual, novo_contrato) -> lista_de_mudancas
    se existe mudanca_incompativel e nao existe aprovacao_de_governanca: falhar
    gerar rascunho_de_changelog(lista_de_mudancas)  # revisado por humano

# 2. Liberação
ao_liberar(versao):
    publicar contrato_da_versao em local_estavel
    regenerar referencia, trechos_de_codigo, colecao_de_requisicoes
    executar exemplos contra ambiente_de_testes   # falha bloqueia a publicação
    publicar changelog revisado
    para cada consumidor que usa item_afetado(lista_de_mudancas):
        enviar aviso_direcionado(consumidor, mudancas, guia_de_migracao, prazo)

# 3. Esqueleto do início rápido (caminho único, ~5 minutos)
1. Crie uma conta de teste               # autoatendido, sem aprovação
2. Copie a credencial de teste           # formato distinto da de produção
3. Execute esta chamada:                 # bloco copiável, variável já preenchida
     POST {base_de_teste}/pedidos
     Authorization: Bearer {credencial_de_teste}
     cabeçalho_de_idempotência: {valor_unico}
     corpo: { "item": "exemplo", "quantidade": 1 }
4. Resposta esperada:                    # idêntica ao que a chamada retorna
     201 { "id": "ped_teste_123", "estado": "criado" }
5. Provoque um erro de propósito:        # ensina o formato de erro
     quantidade: 0 -> 422 { "type": "https://api.exemplo/erros/validacao-falhou", "code": "VALIDACAO_FALHOU",
                                  "status": 422, "title": "Dados inválidos", "instance": "req_abc",
                                  "errors": [ { "pointer": "/quantidade", "code": "FORA_DO_INTERVALO" } ] }
6. Próximos passos: guia de autenticação, guia de paginação, referência

# 4. Entradas mágicas do ambiente de testes (tabela fixa, publicada)
item = "recusa"        -> 402 com motivo de recusa
item = "timeout"       -> resposta atrasada além do limite do cliente
item = "evento_tardio" -> estado final chega por webhook após 30 s simulados
credencial_de_producao no ambiente de testes -> 401 com mensagem "credencial de produção usada no ambiente de testes"

# 5. Funil medido
cadastros -> credenciais_geradas -> primeira_chamada_2xx -> primeira_chamada_em_producao
TTFC = mediana, p95 e p99 de (primeira_chamada_2xx - credencial_gerada)
taxa_de_abandono = credenciais sem nenhuma chamada 2xx / credenciais geradas
```

## Referências

**Livros**

- Jared Bhatti, Sarah Corleissen, Jen Lambourne, David Nunez, Heidi Waterhouse, *Docs for Developers*, cap. 7 (publicação) e cap. 9 (medição da qualidade da documentação) — (não aberto: citado por conhecimento consolidado; a listagem da editora retornou acesso negado ao conteúdo; confirmado pelas fontes abertas Diátaxis, Write the Docs e Tom Johnson abaixo) — embasa: documentação como parte do ciclo de desenvolvimento, medição por análise e feedback.
- Tom Johnson, *Documenting APIs* (curso online aberto) — https://idratherbewriting.com/learnapidoc/ — embasa: cinco seções de referência por recurso, início rápido, código em etapas, portal com exploração interativa, documentação como código, teste de documentação contra a API real, especificação primeiro.

**Artigos/papers**

- Postman, "The Most Important API Metric Is Time to First Call" — https://blog.postman.com/the-most-important-api-metric-is-time-to-first-call/ — embasa: definição e medição do TTFC, medir por etapas, não esconder armadilhas, onboarding interativo.
- Postman, "How to craft a great, measurable developer experience for your APIs" — https://blog.postman.com/how-to-craft-a-great-measurable-developer-experience-for-your-apis/ — embasa: taxa de credenciais não usadas, percentis do TTFC, tempo até valor, documentação executável, experiência inicial separada da contínua.
- Redocly, "Key metrics for docs" — https://redocly.com/blog/key-metrics-for-docs — embasa: métricas de aquisição, adoção e redução de suporte.

**Blogs**

- Stripe, "How API changes flow into Stripe's developer products" — https://stripe.dev/blog/how-api-changes-flow-into-stripes-developer-products — embasa: geração de referência, bibliotecas, CLI e exploração a partir da descrição do contrato; verificações pré-integração; rascunho de changelog revisado por humanos.

**Sites/guias de referência**

- Diátaxis — https://diataxis.fr/ ; https://diataxis.fr/tutorials-how-to/ ; https://diataxis.fr/reference-explanation/ — embasa: quatro formas de documentação, estado do leitor (estudo × trabalho), regras de cada uma.
- Keep a Changelog — https://keepachangelog.com/en/1.1.0/ — embasa: princípios e tipos de mudança do changelog, ordem, datas, versões retiradas.
- Write the Docs, guia — https://www.writethedocs.org/guide/ — embasa: princípios (navegável, exemplar, consistente, atual, descobrível) e documentação como código.
- Documentação de ambiente de testes de um provedor de pagamentos — https://docs.stripe.com/test-mode — embasa: isolamento por ambiente, dados e cartões de teste, simulação de falhas e do tempo, e-mails desligados, limpeza de dados.
- Limites de taxa do mesmo provedor — https://docs.stripe.com/rate-limits — embasa: valores menores na área de testes (25 requisições por segundo) que em produção (100).
- Documentação de atualização de versão de um provedor de pagamentos — https://docs.stripe.com/upgrades — embasa: fixar versão no cliente, changelog por versão, migração de destinos de eventos com dois endpoints em paralelo, teste da nova versão no ambiente de testes.
