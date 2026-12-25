---
assunto: apis-e-contratos
topico: descricao-formal-de-contratos
resumo: "Como descrever a API em um artefato formal legível por máquina que seja a fonte única da verdade, e o que derivar, validar e lintar a partir dele."
quando_ler: "ao decidir como a API será descrita, ao introduzir lint, geração de código ou simulador, ou ao notar divergência entre especificação e implementação"
relacionados: [apis-e-contratos/01-fundamentos-de-design-de-api-e-contrato, apis-e-contratos/03-apis-orientadas-a-recursos, apis-e-contratos/04-apis-rpc-e-linguagens-de-definicao-de-interface, apis-e-contratos/14-compatibilidade-e-evolucao-de-schema, apis-e-contratos/15-schema-de-eventos-como-contrato, apis-e-contratos/23-documentacao-e-experiencia-do-desenvolvedor, apis-e-contratos/24-governanca-e-ciclo-de-vida-de-apis]
---
# Descrição formal de contratos e especificações legíveis por máquina

## Conceitos

**Descrição formal de API**: documento estruturado (YAML ou JSON) que declara, em formato padronizado e interpretável por ferramentas, o que uma API expõe: caminhos ou canais, operações, parâmetros, corpos, respostas, erros, esquemas de segurança e schemas de dados. É o contrato (ver [Fundamentos](./01-fundamentos-de-design-de-api-e-contrato.md)) escrito de modo que máquinas o leiam, não apenas pessoas.

**Quatro coisas distintas**, que não devem ser confundidas:

| Termo | O que é |
|---|---|
| Formato da especificação | A linguagem em que se descreve (a gramática do documento) |
| Descrição/especificação da API | O documento concreto de uma API |
| API | A interface em execução |
| Implementação | O código que a atende |

A descrição pode divergir da API em execução. Todo o tópico trata de impedir essa divergência.

**Família de linguagens de descrição**, por modelo de interação:

- **Requisição e resposta sobre HTTP**: modela recursos/caminhos, métodos, parâmetros, corpos, respostas por status, segurança. Cobre também *webhooks* (requisições que o provedor recebe fora de uma chamada normal) e *callbacks* (requisições que o provedor inicia após uma operação).
- **Assíncrona orientada a mensagens**: modela servidores/brokers, *canais* (tópico, fila, rota), *operações* de envio e recebimento sobre canais, mensagens (cabeçalhos, payload, identificador de correlação) e *bindings* (detalhes específicos do protocolo mantidos fora do núcleo). Não assume topologia: o servidor pode ser broker, servidor web ou outro programa. Operações de envio e recebimento de uma mesma interface não devem ser derivadas mecanicamente uma da outra, porque canais podem diferir e há intermediários.
- **IDL de RPC** (ver [APIs RPC e IDL](./04-apis-rpc-e-linguagens-de-definicao-de-interface.md)) e **SDL de grafo** (ver [APIs de consulta em grafo](./05-apis-de-consulta-em-grafo.md)): são descrições formais próprias, não tratadas aqui.
- **Linguagem de schema de dados**: descreve a forma e as restrições dos dados (tipos, obrigatoriedade, enumerações, composição). As descrições acima a usam por dentro para corpos e payloads. É a camada mais reutilizável: o mesmo schema pode servir ao contrato de API e ao de evento.
- **Descrição de fluxos**: camada acima da descrição de operações; declara sequências ordenadas de chamadas com dependências, passagem de saídas para entradas e critérios de sucesso. Cobre a "história" da API, que a lista de operações não conta.
- **Sobreposição (overlay)**: documento separado com ações ordenadas (alvo por expressão de caminho, atualizar, remover) aplicadas a uma descrição existente sem tocar nos arquivos-fonte.

**Dois níveis de verificação automática do contrato**:

1. *Validar o documento*: ele obedece ao metaschema do formato? (sintaxe e estrutura).
2. *Lintar o documento*: ele obedece às regras de estilo e governança da organização? (nomes, erros padrão, paginação em listas, metadados obrigatórios).

Um terceiro nível, *validar tráfego real contra o contrato*, e os testes de contrato, ficam fora deste tópico: testes de contrato em [Testes e qualidade](../testes-e-qualidade/), validação de forma e semântica em [Erros e validação](../erros-e-validacao/), pipeline de entrega em [Entrega contínua](../entrega-continua/) e documentação voltada ao desenvolvedor em [Documentação e experiência do desenvolvedor](./23-documentacao-e-experiencia-do-desenvolvedor.md).

**Fonte única da verdade (SSOT)**: exatamente um artefato é autoritativo. Tudo o mais (código-esqueleto, documentação renderizada, simulador, SDK, regras de gateway, testes) é derivado dele ou conferido contra ele. Duas cópias editáveis divergem; a questão é quando, não se.

**Abordagens de autoria**, com vocabulário que a literatura separa:

- *Design-first* é um **processo**: entender necessidades e projetar a API antes de codar.
- *Specification-first* é uma **técnica**: escrever o documento independentemente da implementação, normalmente dentro de um processo design-first; dá ao design uma fonte independente de verdade e de revisão.
- *Code-first* gera o documento a partir do código (anotações, reflexão). É o caminho mais fácil, mas o documento recebe menos revisão independente e herda as peculiaridades do framework.

**Limites do formato**: a descrição cobre forma, não comportamento. Não expressa, de modo verificável, regras entre campos, ordem de eventos, efeitos colaterais, estado entre chamadas, garantias de latência, invariantes de negócio, semântica de significado dos campos. Alguns recursos têm modelagem limitada (fluxos contínuos de dados, preâmbulos de corpos multiparte, cabeçalhos com estilos de serialização restritos). Esses limites exigem documentação complementar (ver Regras 40 e 41).

## Regras

### Fonte da verdade e processo

1. **DEVE** existir um único artefato autoritativo por API, versionado no repositório, revisado por pull request como código. Porque: documentos duplicados divergem e ninguém sabe qual vale.
2. **DEVE** tratar a descrição como arquivo-fonte de primeira classe: commit desde o início, presente no pipeline, publicada para os consumidores. Porque: só assim ela alimenta geração, testes e documentação, e permite descoberta em tempo de execução.
3. **DEVERIA** adotar design-first com técnica specification-first: descrever a API antes de implementá-la, simular, obter feedback de consumidores, só então codar. Porque: mudar um contrato no papel custa uma edição; depois da implementação custa migração e quebra de clientes.
4. **DEVERIA** manter o ciclo design-first contínuo, não uma fase única: a descrição segue como fonte da verdade enquanto a API evolui. Porque: tratar design como fase termina em "duas fontes de mentira" (descrição em ferramenta externa mais código).
5. **EVITAR** code-first com descrição commitada à mão em paralelo. Porque: o leitor novo não sabe qual é autoritativa. Se a geração a partir do código for a escolha, o arquivo gerado é o artefato e não se edita à mão; se editar à mão, descarte o gerador. Tolerado: code-first deliberado, para equipes que aceitam o custo, desde que o documento gerado seja revisado em pull request e tenha lint no pipeline.
6. **DEVE** declarar a escolha de processo por API em local visível (README do contrato ou metadado) e aplicá-la. Porque: mistura implícita é a causa mais comum de divergência.

### Anti-divergência

7. **DEVE** verificar no pipeline que implementação e descrição concordam, por pelo menos um destes mecanismos, escolhidos por custo: (a) validar requisições e respostas reais (em ambiente de teste) contra a descrição; (b) testes de contrato derivados dela (ver [Testes e qualidade](../testes-e-qualidade/)); (c) gerar a descrição do código e comparar com a versionada, falhando em diferença. Porque: a descrição como fonte única impede divergência de documentação, mas não garante por si que as respostas reais sigam o schema.
8. **DEVERIA** gerar os esqueletos (interfaces de servidor, tipos de dados, rotas) a partir da descrição e deixar a lógica escrita à mão em arquivos separados do código gerado. Porque: regenerar nunca apaga código humano.
9. **DEVERIA** validar requisições na borda (gateway ou camada de entrada) contra o schema da descrição, como linha de defesa, sem substituir a validação de negócio. Porque: rejeita entrada malformada barato e mantém o contrato executável. Técnica de validação em si: ver [Erros e validação](../erros-e-validacao/).
10. **EVITAR** código gerado versionado e editado à mão. Porque: a próxima regeneração destrói a edição ou obriga a congelar a descrição.

### Derivação de artefatos

11. **DEVE** derivar da descrição, quando fizer sentido: documentação de referência, simulador (mock) para consumidores, esqueleto e tipos de servidor, tipos e clientes de SDK, configuração de gateway, casos de teste de contrato, validação de tráfego. Porque: cada derivação automática é uma cópia a menos que pode divergir.
12. **NÃO DEVE** derivar da descrição: lógica de negócio, regras de autorização por recurso, decisões de arquitetura, mensagens de erro de domínio, comportamento de concorrência. Porque: a descrição não carrega esses dados e geradores que fingem carregar produzem código frágil.
13. **DEVERIA** aplicar o simulador desde o primeiro rascunho do contrato e o manter ao longo da vida da API. Porque: é a forma mais barata de feedback do consumidor antes de existir código.
14. **EVITAR** SDK de qualidade de produção gerado sem revisão e sem camada manual para ergonomia. Porque: geradores produzem clientes funcionais mas não idiomáticos. Ver [Design de SDK](./21-design-de-sdk.md).

### Lint e guia de estilo

15. **DEVE** transformar o guia de estilo em regras executáveis sobre a descrição, rodando no editor (guia) e no pipeline (bloqueio). Porque: regra escrita em prosa depende de revisor lembrar; regra executável é aplicada em todo pull request.
16. **DEVERIA** construir o conjunto de regras em camadas: (1) básicas e sempre aplicáveis (nomes, resposta de sucesso em toda operação, erros padrão com schema de erro único, metadados obrigatórios no cabeçalho do documento); (2) padrões detectáveis (paginação e filtros em operações que retornam lista, padrão de busca por nome de operação); (3) regras de "ponto quente" que não bloqueiam, apenas sinalizam para discussão em revisão. Porque: regras mecânicas liberam o revisor para decisões de design.
17. **DEVE** classificar cada regra do guia por nível de exigência (obrigatória, recomendada, opcional) e refletir isso na severidade do lint (erro, aviso, informação). Porque: guias que só dizem "obrigatória" sem distinção produzem alertas que as equipes aprendem a ignorar.
18. **DEVE** testar cada regra de lint com documentos de exemplo positivos e negativos, inclusive que a regra efetivamente alcança seu alvo. Porque: o erro típico é uma regra que passa silenciosa porque o seletor não acerta nada.
19. **DEVE** reconhecer o limite do lint: ele verifica forma, consistência e presença de padrões, não adequação ao propósito (se o campo é o certo, se a operação deve existir, se a API deve ser construída). Isso permanece em revisão humana. Porque: tratar lint verde como "design aprovado" produz APIs "quase certas" na forma.
20. **DEVERIA** fazer a regra de lint falhar com mensagem acionável (o que está errado, onde, como corrigir, link para a regra do guia). Porque: erro opaco gera exceções e supressão em massa.
21. **DEVE** tratar supressões de regra como dado: explícitas, com justificativa, localizadas no ponto de exceção e revisadas. Porque: supressão global invalida o guia.
22. **DEVERIA** definir regras ligadas a metadados de governança no próprio documento: identificador estável e imutável da API, versão semântica da descrição, contato, descrição, público-alvo (interno, parceiro, público). Porque: viabiliza catálogo, rastreabilidade e exigências diferentes por público.
23. **DEVERIA** fixar formatos padronizados de dados na regra (data e hora, moeda, identificadores) conferíveis por padrões e enumerações. Porque: o formato é verificável pelo lint, mas o texto livre não. Ver [Convenções de representação](./07-convencoes-de-representacao-de-dados.md).
24. **DEVERIA** aplicar a mesma disciplina de lint a descrições assíncronas e de eventos. Porque: o contrato do evento é tão público quanto o da API; ver [Schema de eventos](./15-schema-de-eventos-como-contrato.md).

### Schemas de dados

25. **DEVE** declarar explicitamente o dialeto/versão da linguagem de schema no documento e usar uma versão compatível com a linguagem de descrição escolhida. Porque: dialetos diferem em palavras-chave e semântica, e o validador interpretará um schema sem dialeto declarado de forma imprevisível.
26. **DEVE** distinguir validação de anotação: palavras-chave de formato e de conteúdo são anotações por padrão; só afirmam quando o validador estiver configurado para isso. Porque: um campo com formato "email" pode ser aceito sem checagem. Validação semântica fica na aplicação.
27. **DEVE** decidir, por schema, se propriedades desconhecidas são aceitas. Para respostas e eventos lidos por clientes, **DEVERIA** permitir propriedades adicionais (leitor tolerante); para requisições de comando, **DEVERIA** rejeitar as desconhecidas ([07](./07-convencoes-de-representacao-de-dados.md), regra 67). Porque: fechar o schema de resposta transforma qualquer campo novo em quebra para validadores de cliente. Ver [Compatibilidade e evolução](./14-compatibilidade-e-evolucao-de-schema.md).
28. **DEVE** ter cuidado ao fechar schemas compostos por extensão: a restrição "sem propriedades extras" avalia apenas as propriedades declaradas no mesmo nível, então o schema estendido falha dados válidos. Use a variante que considera propriedades avaliadas por subschemas, ou redeclare as herdadas. Porque: é a causa recorrente de rejeição inexplicada em herança de schema.
29. **DEVERIA** marcar campos somente leitura, somente escrita e obsoletos com as anotações próprias, e distinguir "ausente", "nulo" e "vazio" quando o contrato der significado diferente a cada um. Porque: o gerador de cliente e a documentação dependem disso para produzir tipos corretos.
30. **EVITAR** palavras-chave customizadas que alteram a validação. Porque: validadores que não as reconhecem tornam o schema quase inútil. Prefira metadados (que são ignorados com segurança) ou um vocabulário customizado declarado.
31. **EVITAR** expressões regulares complexas em padrões de string. Porque: não são ancoradas implicitamente, variam entre implementações e permitem negação de serviço por retrocesso catastrófico.

### Organização e modularização

32. **DEVE** mover conteúdo repetido (schemas, parâmetros, respostas, cabeçalhos, esquemas de segurança) para componentes reutilizáveis e referenciá-los. Porque: reduz o tamanho e concentra a manutenção; componentes só têm efeito quando referenciados.
33. **DEVERIA** dividir descrições grandes em vários arquivos, espelhando a hierarquia de URL na estrutura de pastas (um arquivo para a coleção e seus itens, como sub-API), com um documento de entrada. Porque: arquivo único cresce além do que se navega; arquivos demais também pesam. Teste contra as ferramentas usadas: algumas suportam mal arquivos grandes, outras muitos arquivos.
34. **DEVERIA** usar etiquetas (tags) de operação para agrupar em documentação e editores. Porque: dá navegação em APIs grandes sem separar arquivos.
35. **DEVERIA** compartilhar componentes entre APIs por referência a fontes duráveis e imutáveis (repositório interno de modelos, versão fixada), não por URL arbitrária ou mutável. Porque: referência remota mutável quebra a descrição sem alteração no repositório dela.
36. **DEVERIA** gerar um documento único empacotado (resolvendo referências) para publicação e para ferramentas que não resolvem referências externas. Porque: evita que consumidores dependam da estrutura interna de arquivos.
37. **DEVE** manter identificadores de operação únicos em toda a descrição (inclusive entre arquivos) e estáveis ao longo do tempo. Porque: geradores usam o identificador como nome de método; mudá-lo é mudança incompatível no SDK.
38. **DEVERIA** usar sobreposições (overlays) para variantes (versão para parceiros sem endpoints internos, metadados para outra ferramenta, textos), em vez de copiar a descrição. Porque: a variante é derivada e não uma segunda fonte.
39. **DEVERIA** usar descrição de fluxos para jornadas que cruzam várias operações (ex.: autenticar, criar pedido, pagar). Porque: a lista de operações não conta a ordem e a dependência entre elas.

### Limites e complemento

40. **DEVE** documentar fora da descrição formal o que ela não expressa: semântica de campos, regras entre campos, invariantes de negócio, efeitos colaterais, ordem, garantias de entrega, limites de taxa, SLA, casos de uso e guias de integração. Porque: o consumidor precisa deles e o formato não os carrega. Ver [Documentação e experiência do desenvolvedor](./23-documentacao-e-experiencia-do-desenvolvedor.md).
41. **DEVERIA** colocar exemplos reais nos schemas e operações, validados contra o schema. Porque: exemplo é a parte mais lida do contrato e a que mais envelhece mal se não for conferida (a validação de exemplos serializados é limitada, ver Decisões).
42. **DEVE** aplicar mudanças da descrição a partir de revisão que cheque compatibilidade com a versão anterior (diferença entre versões do documento em CI). Porque: o contrato é a interface pública. Regras de compatibilidade: [Compatibilidade e evolução](./14-compatibilidade-e-evolucao-de-schema.md); política de versão: [Versionamento](./16-versionamento-de-api.md).

## Decisões

| Se | Faça | Senão |
|---|---|---|
| API nova, consumidores externos ou várias equipes | Design-first com descrição escrita antes do código, simulador e revisão | Se for protótipo descartável, code-first e regenerar a descrição quando estabilizar |
| Time pequeno, API interna, framework com geração madura de descrição | Code-first aceitável, mas com revisão do documento gerado e lint | Specification-first |
| Descrição e código existem em dois arquivos | Eleger um autoritativo e conferir o outro em CI | Eliminar o duplicado |
| Precisa garantir que respostas reais seguem o schema | Validação de tráfego em ambiente de teste ou testes de contrato | Não basta ter a descrição como fonte única |
| Documento passou de algumas centenas de linhas ou há repetição | Componentes reutilizáveis, divisão por hierarquia de URL | Documento único, se a ferramenta preferir |
| Várias APIs compartilham modelos | Biblioteca versionada e imutável de componentes | Copiar com divergência controlada, só se os modelos forem de fato distintos |
| Variante para audiência diferente | Overlay | Segunda descrição só se as APIs divergirem de fato |
| API assíncrona (mensageria, eventos, tempo real) | Descrição própria para o modelo de canais, com schemas de payload compartilhados | Descrição de requisição e resposta não modela canais |
| Regra do guia é mecânica e determinística | Regra de lint bloqueante | Se exige julgamento, regra de aviso ou item de checklist de revisão |
| Regra do guia depende de intenção de negócio | Revisão humana por checklist | Não tente linter |
| Gerar SDK | Gerar a base, revisar a ergonomia | SDK manual se a API for pequena e a qualidade de DX for prioridade |
| Corpo é fluxo contínuo, binário ou formato fora da linguagem de descrição | Descrever o que for possível e complementar em prosa e exemplos | Não distorcer o contrato para caber no formato |
| Schema precisa de restrição entre campos | Expressar com composição condicional se for essencial; validar também na aplicação | Documentar em prosa |
| Muitas versões de ferramenta ou nova versão da especificação | Usar a versão mais nova suportada por todo o ferramental da cadeia | Versão anterior com planejamento de migração |

> Nota (posição minoritária): parte dos autores prefere code-first por pragmatismo (a descrição fica próxima do código e a manutenção custa menos), e há quem recuse geração de código a partir da descrição, preferindo usá-la apenas para validação e testes com código escrito à mão. A posição dominante na literatura e na especificação recomenda design-first para APIs consumidas por terceiros, mas aceita variantes se o documento for único e verificado.

> Nota (posição minoritária): há guias que exigem um único arquivo autocontido por API (sem referências externas), em contraste com a recomendação de dividir. As duas convivem se o arquivo único for gerado por empacotamento a partir das partes.

## Checklist

**Ao planejar**

- [ ] Definido o artefato autoritativo, onde vive no repositório e quem o revisa.
- [ ] Escolhida a abordagem de autoria (design-first, specification-first, code-first) e registrada.
- [ ] Escolhida a linguagem de descrição por modelo de interação (requisição e resposta, assíncrona) e a linguagem de schema de dados, com versão fixada e declarada.
- [ ] Listados os artefatos a derivar (documentação, simulador, esqueleto, SDK, gateway, testes) e os que não se derivam.
- [ ] Definido o mecanismo anti-divergência (validação de tráfego, teste de contrato ou comparação de documento gerado).
- [ ] Guia de estilo traduzido em regras com nível de exigência e severidade; definido o que fica para revisão humana.
- [ ] Definida a estrutura de arquivos e a política de componentes compartilhados (fonte durável, versão fixa).
- [ ] Definidos os metadados obrigatórios do documento (identificador, versão, contato, público).
- [ ] Listado o que a descrição não cobre e onde será documentado.

**Ao revisar**

- [ ] O documento passa na validação estrutural e no lint sem supressões não justificadas.
- [ ] Toda operação tem resposta de sucesso, erros padrão com schema de erro único e identificador único e estável.
- [ ] Schemas de resposta e evento não estão fechados sem motivo; schemas compostos não falham dados válidos.
- [ ] Formatos (data, moeda, identificador) declarados, e o time sabe que o formato é anotação por padrão.
- [ ] Exemplos validam contra seus schemas.
- [ ] Referências externas apontam para fontes imutáveis.
- [ ] Diferença contra a versão anterior revisada quanto a quebra de compatibilidade.
- [ ] Código gerado não foi editado à mão.
- [ ] Descrição publicada e acessível ao consumidor, e a versão publicada é a do commit revisado.
- [ ] Regras novas de lint têm casos positivo e negativo testados.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Arquivo de descrição e anotações no código ambos editados à mão | Eleger um; gerar ou conferir o outro em CI |
| Descrição guardada só em ferramenta de nuvem, sem cópia no repositório | Fonte no repositório; ferramenta apenas como editor |
| Respostas reais retornam campos que a descrição não declara ou omitem obrigatórios | Validar tráfego em teste; corrigir a fonte da verdade |
| Descrição escrita depois da implementação "para documentar" | Specification-first no próximo contrato; simulador antes do código |
| Guia de estilo em PDF ou wiki sem regra executável | Converter em regras de lint, camadas e severidades |
| Lint com centenas de avisos ignorados | Reduzir a regras de alto sinal; severidade por exigência; corrigir ou remover as demais |
| Regras de lint que nunca disparam | Testar com documentos negativos; conferir o seletor |
| Supressões globais do lint | Supressão local com justificativa |
| Documento monolítico de milhares de linhas, com schemas copiados | Componentes e divisão por hierarquia de URL |
| Dezenas de arquivos minúsculos com referências cruzadas confusas | Consolidar por sub-API; empacotar para publicação |
| Referência remota para URL mutável | Fonte imutável e versionada |
| Código gerado editado à mão e commitado | Separar código gerado de código manual |
| Schema com restrições "sem propriedades extras" em toda parte | Leitor tolerante em respostas; fechar apenas onde necessário |
| Descrição usada como substituta de documentação | Complementar com guias, semântica e exemplos |
| "O lint passou" tratado como aprovação do design | Revisão humana de adequação e escopo |
| Identificadores de operação mudando entre versões | Estáveis; mudar só com versão nova |
| Palavras-chave customizadas que mudam a validação | Metadados ou vocabulário declarado |
| Validar formato esperando que o validador cheque semântica | Validação semântica na aplicação |

## Exemplo agnóstico

Pseudocódigo/esquema neutro. Estrutura de arquivos e esqueleto de descrição:

```text
contrato/
  api.yaml                  # documento de entrada: metadados, servidores, referências
  caminhos/
    pedidos.yaml            # /pedidos e /pedidos/{id} (uma sub-API)
    clientes.yaml
  componentes/
    schemas/pedido.yaml
    schemas/erro.yaml       # schema de erro único
    parametros/paginacao.yaml
    respostas/erros-padrao.yaml
  overlays/
    parceiros.yaml          # remove operações internas e ajusta textos
  regras-lint/
    guia.yaml               # regras executáveis do guia de estilo
    casos-teste/            # documentos positivos e negativos de cada regra
```

Esqueleto do documento de entrada:

```yaml
versao-da-linguagem: <fixada>
dialeto-de-schema: <declarado>
info:
  titulo: Pedidos
  versao: 2.3.0                 # versão semântica do documento
  contato: time-pedidos@exemplo
  id-estavel: <identificador imutável>
  publico: parceiro             # interno | parceiro | publico
caminhos:
  /pedidos:
    $ref: caminhos/pedidos.yaml
componentes:
  schemas:
    Erro: { $ref: componentes/schemas/erro.yaml }
```

Operação (trecho):

```yaml
/pedidos:
  get:
    id-operacao: listarPedidos          # único e estável
    parametros: [ { $ref: componentes/parametros/paginacao.yaml } ]
    respostas:
      "200": { conteudo: { schema: ListaDePedidos }, exemplo: <validado contra o schema> }
      "default": { $ref: componentes/respostas/erros-padrao.yaml }
```

Regras de lint em pseudocódigo (cada uma com severidade e mensagem acionável):

```text
regra "operacao-tem-resposta-de-sucesso"   severidade=erro
  para cada operacao
  exigir pelo menos uma resposta com status 2xx
  mensagem "A operação {id} não declara resposta 2xx. Ver guia, seção Respostas."

regra "lista-tem-paginacao"                severidade=erro
  para cada operacao cujo corpo de sucesso é uma lista
  exigir parametros de paginacao do componente compartilhado

regra "erro-usa-schema-padrao"             severidade=erro
  para cada resposta com status 4xx ou 5xx
  exigir schema == componentes/schemas/Erro

regra "metadado-publico-obrigatorio"       severidade=erro
  exigir info.publico em {interno, parceiro, publico}

regra "campo-camelCase"                    severidade=aviso
  para cada nome de propriedade
  exigir casar com ^[a-z][a-zA-Z0-9]*$

regra "operacao-sem-descricao"             severidade=informacao
```

Pipeline de verificação (sem nomes de ferramenta):

```text
a cada pull request:
  1. validar documento contra o metaschema da linguagem
  2. lint com regras do guia (bloqueia em erro)
  3. empacotar (resolver referências) e publicar como artefato de build
  4. diferença contra a versão publicada: sinalizar mudança incompatível
  5. subir simulador a partir do documento; rodar testes de consumidor contra ele
  6. subir a implementação em ambiente de teste; validar cada requisição e resposta
     contra o documento (falha se resposta não segue o schema)
  7. gerar esqueleto/tipos; compilar (falha se o código manual quebra com o novo contrato)
```

Schema com extensão sem fechar indevidamente:

```text
Schema Base       = objeto { id: texto, criadoEm: data-hora }
Schema Pedido     = compor(Base, objeto { itens: lista<Item> })
                    rejeitar propriedades que nenhum subschema avaliou   # variante "avaliadas"
                    # não usar "sem propriedades extras" em cada parte isoladamente
Schema RespostaDePedido = Pedido, permitir propriedades adicionais        # leitor tolerante
```

## Referências

**Livros**

- Arnaud Lauret, *The Design of Web APIs, Second Edition*, cap. 6 "Describing HTTP operations with OpenAPI" (prévia oficial da editora) — https://www.manning.com/preview/the-design-of-web-apis-second-edition/chapter-6 — embasa: distinção design-first/specification-first/code-first, descrição como artefato único que alimenta lint, documentação, mock, testes e geração, versões e formatos, estrutura mínima e reuso.
- Arnaud Lauret, *The Design of Web APIs*, página oficial da editora — https://www.manning.com/books/the-design-of-web-apis — embasa: escopo da obra (design com consumidor em primeiro lugar, evolução, documentação e revisão do design). A página não detalha o texto sobre descrição; o conteúdo do capítulo vem da prévia acima.

**Artigos/papers**

- OpenAPI Initiative, *OpenAPI Specification v3.2.1* — https://spec.openapis.org/oas/latest.html — embasa: estrutura do documento, componentes, resolução de referências, alinhamento com JSON Schema 2020-12, servidores, segurança, callbacks e webhooks, links, descrição em vários documentos, limites na modelagem de fluxos contínuos, codificação, cabeçalhos e exemplos.
- AsyncAPI Initiative, *AsyncAPI Specification 3.1.0* — https://www.asyncapi.com/docs/reference/specification/latest — embasa: canais, operações de envio e recebimento, mensagens, bindings, traits, componentes, formatos de schema suportados, independência entre emissor e receptor.
- JSON Schema, *Draft 2020-12 Validation* — https://json-schema.org/draft/2020-12/json-schema-validation — embasa: validação versus anotação, "format" como anotação por padrão, readOnly/writeOnly/deprecated, palavras-chave de conteúdo, limites de validação (formatos sintáticos, regex não ancorada, retrocesso catastrófico).
- OpenAPI Initiative, *Arazzo Specification* — https://spec.openapis.org/arazzo/latest.html — embasa: descrição de fluxos entre operações, dependências, critérios de sucesso, relação com descrições de API.
- OpenAPI Initiative, *Overlay Specification* — https://spec.openapis.org/overlay/latest.html — embasa: alterações separadas da fonte via alvo, atualização e remoção.

**Blogs**

- Phil Sturgeon, *API design-first vs code-first* (APIs You Won't Hate) — https://apisyouwonthate.com/blog/api-design-first-vs-code-first/ — embasa: variantes de design-first e code-first, fonte única da verdade, "duas fontes de mentira", drift de respostas, mocks cedo, geração versus validação e testes.
- Arnaud Lauret, *The contributions and limitations of API contract linting in API governance* (API Handyman) — https://apihandyman.io/the-contributions-and-limitations-of-api-contract-linting-in-api-governance/ — embasa: o que o lint verifica e não verifica, regras em camadas, papéis de guardião, guia e facilitador, relação com governança.

**Sites/guias de referência**

- OpenAPI Initiative, *Best Practices* (learn.openapis.org) — https://learn.openapis.org/best-practices.html — embasa: design-first recomendado, fonte única, descrição como código-fonte, uso de componentes, divisão em documentos espelhando a hierarquia de URL, tags, validação em CI contra divergência.
- Zalando, *RESTful API Guidelines* — https://opensource.zalando.com/restful-api-guidelines/ — embasa: API-first, uso de níveis MUST/SHOULD/MAY, metadados obrigatórios do documento (identificador, versão semântica, público), referências remotas apenas para fontes duráveis, regras expressas como padrões verificáveis por lint.
- JSON Schema, *Understanding JSON Schema: schema* — https://json-schema.org/understanding-json-schema/reference/schema — embasa: declaração de dialeto, vocabulários, portabilidade de palavras-chave customizadas.
- JSON Schema, *Understanding JSON Schema: object* — https://json-schema.org/understanding-json-schema/reference/object — embasa: propriedades adicionais e avaliadas, armadilha do schema fechado com composição, implicação para compatibilidade futura.
