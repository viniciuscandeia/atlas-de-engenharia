---
assunto: integracao-e-legado
topico: camada-anticorrupcao
resumo: "Como isolar o modelo de domínio do modelo de um sistema externo ou legado com uma camada de tradução, e como escolher a relação entre contextos (conformista, cliente-fornecedor, serviço de host aberto, linguagem publicada, núcleo compartilhado, caminhos separados, parceria)."
quando_ler: "ao integrar o domínio próprio com um sistema legado ou de terceiros, ao decidir entre traduzir ou aceitar o modelo do fornecedor, ou ao desenhar o mapa de contextos de uma integração"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/03-modelo-canonico-e-traducao-de-dados, integracao-e-legado/06-consumo-de-apis-de-terceiros, integracao-e-legado/14-encapsulamento-de-sistemas-legados, integracao-e-legado/15-strangler-fig, integracao-e-legado/17-dependencia-de-fornecedores-e-multiplos-provedores, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao, arquitetura-e-estilos, design-de-codigo, sociotecnico]
---
# Camada anticorrupção e relações entre contextos

## Conceitos

**Contexto delimitado.** Fronteira dentro da qual um modelo de domínio é único e consistente, com vocabulário próprio. Modelos grandes resistem à unificação total; cada contexto tem o seu. A fronteira costuma seguir linguagem e organização humana e, às vezes, diferenças técnicas. Quando dois contextos falam do mesmo conceito (cliente, produto) com significados distintos, é preciso um mecanismo explícito de mapeamento entre eles.

**Montante e jusante.** Em uma relação entre contextos, o montante (fornecedor) define o modelo e o contrato; o jusante (consumidor) depende deles. Quase toda integração com sistema externo ou legado coloca o seu sistema a jusante.

**Camada anticorrupção (ACL).** Camada isoladora no lado do consumidor que entrega ao seu domínio a funcionalidade do sistema externo em termos do seu próprio modelo. Fala com o sistema externo pela interface que ele já tem, sem exigir (ou quase) modificação nele, e traduz em uma ou nas duas direções. Problema que resolve: uma interface grande com um sistema montante acaba por sobrepor a intenção do modelo jusante, que passa a imitar o modelo alheio de forma ad hoc. Modelos legados costumam ser fracos, e mesmo os bem desenhados raramente servem às necessidades atuais. A integração, porém, pode ser valiosa ou obrigatória.

**Componentes (estrutura clássica).**

| Componente | Responsabilidade |
|---|---|
| Fachada | Simplifica e restringe a superfície do sistema externo: expõe só as operações de que o domínio precisa, em uma interface mais simples. Não traduz modelo. |
| Adaptador | Fala o protocolo e o formato do sistema externo (transporte, autenticação, serialização) e converte para uma interface que o domínio define. |
| Tradutor | Converte conceitos, identificadores, estados, códigos de erro e regras de forma entre o modelo externo e o modelo do domínio, nas duas direções. É o núcleo semântico da camada. |

A divisão é de responsabilidades, não de classes obrigatórias: camadas pequenas podem fundir os três em um objeto. O que não pode faltar é a tradução explícita e a interface voltada ao domínio, definida pelo domínio.

**Relação com portas e adaptadores.** A porta é a interface que o domínio declara em termos do próprio modelo; o adaptador do lado externo a implementa. A ACL é esse adaptador com compromisso semântico adicional: não apenas troca de protocolo, mas tradução de modelo e blindagem contra o vocabulário, erros e estados do sistema externo. Uma porta com adaptador fino que devolve estruturas do fornecedor não é uma ACL. A organização geral da arquitetura hexagonal está em [arquitetura-e-estilos](../arquitetura-e-estilos/); o padrão de repositório está em [design-de-codigo](../design-de-codigo/). As técnicas de mapeamento de campos e formatos estão em [03-modelo-canonico-e-traducao-de-dados](./03-modelo-canonico-e-traducao-de-dados.md).

**Relações de mapa de contexto relevantes para integração.**

| Relação | Essência | Posição |
|---|---|---|
| Parceria | Os dois times vencem ou fracassam juntos; planejamento e integração coordenados, funcionalidades interdependentes na mesma entrega, suíte de testes de integração como processo. | Cooperação |
| Núcleo compartilhado | Subconjunto explícito e pequeno do modelo (e do código ou do esquema de dados associado) compartilhado; mudança exige consulta ao outro time; integração contínua do núcleo. | Cooperação |
| Cliente-fornecedor | Montante atende jusante; prioridades do jusante entram no planejamento do montante, negociadas e orçadas; testes de aceitação conjuntos rodam no pipeline do montante. | Montante/jusante com poder do jusante |
| Conformista | Jusante adota o modelo do montante sem traduzir; elimina a complexidade da tradução e compartilha a linguagem do montante; custo: o modelo do jusante fica limitado ao do montante. | Montante/jusante sem poder do jusante |
| Camada anticorrupção | Jusante se protege com tradução defensiva. | Jusante, relação adversa ou legado |
| Serviço de host aberto | Montante publica um protocolo único, aberto, para muitos consumidores, em vez de um tradutor por consumidor; casos idiossincráticos recebem tradutor próprio, mantendo o protocolo simples. | Montante |
| Linguagem publicada | Linguagem de intercâmbio bem documentada (padrão do setor ou criada pela organização), independente dos modelos internos dos dois lados; costuma vir junto com o serviço de host aberto. | Intermediário |
| Caminhos separados | Declarar que dois contextos não têm conexão e não integrar; integração é sempre cara e às vezes o benefício é pequeno. | Sem relação |

## Regras

1. **DEVE** expor ao domínio apenas interfaces e tipos definidos pelo domínio; nenhum tipo, enumeração, código de erro ou identificador do sistema externo aparece no núcleo. Porque: qualquer tipo alheio que cruze a fronteira vira acoplamento e faz o modelo imitar o externo.
2. **DEVE** traduzir também erros, estados e exceções, não só dados: falhas do sistema externo viram erros do vocabulário do domínio (indisponível, rejeitado por regra, desconhecido). Porque: códigos e mensagens externos vazam semântica e fazem o domínio ramificar por detalhes alheios.
3. **DEVE** manter na camada apenas tradução, validação de fronteira e proteção; regra de negócio e orquestração ficam no domínio ou na aplicação. Porque: lógica de negócio escondida na ACL é invisível ao domínio e difícil de testar e de remover.
4. **DEVE** validar e sanear dados que entram pela camada como não confiáveis, rejeitando ou marcando o que não traduz. Porque: o sistema externo pode ter nível de confiança diferente e dados legados têm anomalias.
5. **DEVE** tratar desconhecido de forma explícita (valor de enumeração novo, campo ausente, estado não mapeado): falhar de modo observável ou mapear para um estado "desconhecido" tratado pelo domínio, nunca adivinhar. Porque: o montante evolui sem avisar e a tradução silenciosa errada corrompe dados.
6. **DEVE** dar à camada observabilidade própria: identificador de correlação, logs estruturados, métricas de sucesso, de latência e de falha de tradução. Porque: falha de tradução precisa ser distinguida de falha do sistema externo.
7. **DEVE** cobrir a tradução com testes de contrato e testes de exemplos reais do sistema externo (amostras capturadas, anonimizadas). Porque: a camada é o ponto onde a mudança do montante aparece primeiro.
8. **DEVERIA** definir a interface da camada pela necessidade do domínio (casos de uso), não espelhando a API externa operação por operação. Porque: espelhar a API externa recria o modelo alheio com outro nome.
9. **DEVERIA** colocar a camada do lado do consumidor, mantida pelo time do consumidor, como módulo dentro da aplicação; separá-la em serviço independente só quando houver necessidade de escala, linguagem ou implantação distintas, ou quando vários consumidores a compartilharem. Porque: serviço separado soma latência, ponto de falha e custo operacional.
10. **DEVERIA** aplicar resiliência na chamada ao sistema externo dentro da camada (tempo-limite, nova tentativa com recuo, disjuntor), conforme [resiliencia-e-tolerancia-a-falhas](../resiliencia-e-tolerancia-a-falhas/). Porque: a camada é ponto único de falha para a funcionalidade que isola.
11. **DEVERIA** registrar a decisão de adotar a camada (e se é permanente ou transitória) como decisão de arquitetura, conforme [decisoes-e-documentacao](../decisoes-e-documentacao/). Porque: a ACL transitória vira dívida técnica e precisa de condição de remoção.
12. **DEVERIA** declarar a relação de mapa de contexto de cada integração (quem é montante, que poder o jusante tem) antes de escolher entre traduzir e conformar-se. Porque: a relação determina a estratégia mais barata.
13. **EVITAR** compartilhar classes de modelo, bibliotecas-cliente geradas ou esquemas do sistema externo com o núcleo do domínio. Porque: o cliente gerado carrega o modelo alheio para dentro.
14. **EVITAR** uma camada única e gigante para todos os sistemas externos; preferir uma por sistema ou por contexto externo. Porque: uma camada compartilhada junta mudanças independentes e vira gargalo de manutenção.
15. **EVITAR** núcleo compartilhado entre times com pouca coordenação ou entre organizações distintas. Porque: é a relação de acoplamento mais íntimo e quebra com a divergência dos times.
16. **EVITAR** ACL quando os modelos não diferem de forma significativa; nesse caso, conformar-se. Porque: tradução sem diferença semântica é custo puro.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Modelo externo é fraco, instável ou semanticamente distinto do seu e você não controla o montante | Camada anticorrupção | Avalie conformista |
| Modelo externo é bom, estável, próximo do seu, e o contexto é de apoio ou genérico, sem diferencial | Conformista (use o modelo do montante) | Camada anticorrupção |
| O contexto jusante contém o subdomínio núcleo (diferencial competitivo) | Camada anticorrupção, mesmo com custo | Conformista só se o modelo do montante for aceitável como seu |
| Montante é time da mesma organização e aceita negociar | Cliente-fornecedor com testes de aceitação conjuntos | Conformista ou ACL, se o montante não responde |
| Montante tem poder total e nenhum incentivo para atender (fornecedor externo, produto de prateleira) | Conformista ou ACL; nunca contar com promessas de mudança | Cliente-fornecedor só com contrato formal |
| Dois times dependem mutuamente e o fracasso de um derruba o outro | Parceria com planejamento conjunto | Cliente-fornecedor |
| Subconjunto pequeno, estável e verdadeiramente comum, com times próximos e integração contínua | Núcleo compartilhado mínimo | Duplicar o conceito em cada contexto e traduzir |
| Você é o montante com muitos consumidores | Serviço de host aberto com linguagem publicada, versionada | Um tradutor por consumidor, enquanto forem poucos |
| Há padrão de setor para o intercâmbio | Adotar como linguagem publicada | Definir linguagem própria documentada, independente dos modelos internos |
| Integração tem benefício pequeno e custo alto | Caminhos separados | Integrar o mínimo necessário |
| Migração incremental, legado será aposentado | ACL transitória com condição de remoção registrada (ver [15-strangler-fig](./15-strangler-fig.md)) | ACL permanente, se o sistema externo permanece |
| Muitos consumidores e a ACL é igual em todos | Extrair a camada como serviço compartilhado ou virar serviço de host aberto | Módulo por consumidor |
| Latência crítica e traduções simples | Módulo em processo | Serviço separado |

> Nota (posição minoritária): parte da literatura de nuvem trata a camada como adaptador de migração genérico e a coloca no lado do sistema novo, redirecionando chamadas do monólito ao serviço migrado sem alterar os chamadores. A posição dominante em DDD é que a camada pertence ao consumidor (jusante) e protege o seu modelo. As duas coincidem quando o consumidor é o sistema novo; divergem quando a camada serve para poupar o legado de mudanças.

> Nota (posição minoritária): fontes divergem sobre se o serviço de host aberto é padrão de montante (posição de Evans) ou de jusante com poder do consumidor. Adote a leitura de Evans: quem publica o protocolo é o montante.

## Checklist

**Ao planejar**

- [ ] Identifiquei os contextos envolvidos e quem é montante e jusante.
- [ ] Declarei a relação de mapa de contexto (parceria, cliente-fornecedor, conformista, ACL, núcleo compartilhado, caminhos separados).
- [ ] Avaliei se o modelo externo é aceitável como o meu (conformista) antes de pagar a tradução.
- [ ] Defini as operações que o domínio precisa, em linguagem do domínio, antes de olhar a API externa.
- [ ] Listei conceitos, estados, erros e identificadores externos e o mapeamento de cada um.
- [ ] Decidi o posicionamento (módulo no consumidor ou serviço) e justifiquei latência, escala e propriedade.
- [ ] Decidi se a camada é permanente ou transitória e a condição de remoção.
- [ ] Planejei resiliência, observabilidade e testes de contrato da camada.
- [ ] Defini o tratamento de valores desconhecidos e dados inválidos.

**Ao revisar**

- [ ] Nenhum tipo, enumeração, código de erro ou nome do sistema externo aparece fora da camada.
- [ ] Erros e estados externos são traduzidos para o vocabulário do domínio.
- [ ] A camada não contém regra de negócio nem orquestração.
- [ ] A interface da camada reflete casos de uso do domínio, não a API externa.
- [ ] Existe teste de tradução com amostras reais e teste de contrato.
- [ ] Há métrica e log estruturado com correlação para falhas de tradução.
- [ ] A camada tem dono, e a mudança no sistema externo chega primeiro a ela.
- [ ] Núcleo compartilhado, se existir, é mínimo e tem processo de mudança conjunta.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Entidades do domínio herdam ou contêm tipos do sistema externo | Definir modelo próprio e traduzir na fronteira |
| Enumerações ou códigos de status externos em condicionais do domínio | Mapear para estados do domínio na camada; tratar desconhecido |
| Mensagens de erro externas exibidas ou propagadas | Traduzir para erros do domínio com causa registrada em log |
| Interface da camada com uma operação por endpoint externo | Redesenhar por casos de uso do domínio |
| Regra de negócio ou cálculo dentro do tradutor | Mover para o domínio; a camada só traduz |
| Biblioteca-cliente gerada usada diretamente pelo domínio | Encapsular atrás da porta; traduzir o resultado |
| Uma camada compartilhada por todos os sistemas externos | Uma camada por contexto externo |
| Camada que "adapta" sem diferença semântica, só repassa | Remover e conformar-se |
| Camada transitória sem data ou condição de remoção | Registrar como dívida e planejar a retirada |
| Núcleo compartilhado cresce sem controle | Reduzir ao mínimo; mover o resto para cada contexto |
| Falha na tradução silenciosa (campo descartado, valor padrão inventado) | Falhar de forma observável ou quarentena do registro |
| Time jusante espera mudança prometida do montante sem contrato | Tratar como conformista ou construir ACL; acordo formal se for cliente-fornecedor |
| Testes só com dados inventados | Testes com amostras reais anonimizadas e testes de contrato |

## Exemplo agnóstico

Cenário: o domínio de Cobrança precisa consultar a situação de um contrato em um sistema legado cujo modelo usa códigos numéricos de status, datas como texto e erros como códigos opacos.

```
// Porta: definida pelo domínio, em seu vocabulário
interface SituacaoContratual {
    obterSituacao(idContrato: IdContrato): Resultado<Situacao, ErroDeDominio>
}

// Tipos do domínio
enum Situacao { ATIVO, SUSPENSO, ENCERRADO, DESCONHECIDO }
enum ErroDeDominio { INDISPONIVEL, CONTRATO_INEXISTENTE, RESPOSTA_INVALIDA }

// Fachada: restringe a superfície do legado a duas operações usadas
class FachadaLegado {
    consultarContrato(codigoLegado: Texto): RespostaLegado   // devolve o formato do legado
}

// Adaptador: protocolo, autenticação, tempo-limite, nova tentativa, disjuntor
class AdaptadorLegado {
    chamar(operacao, parametros): RespostaBruta
}

// Tradutor: semântica, nas duas direções
class TradutorContrato {
    paraCodigoLegado(id: IdContrato): Texto
    paraSituacao(resposta: RespostaLegado): Resultado<Situacao, ErroDeDominio> {
        se resposta.codigoStatus em {1, 2}  -> ATIVO
        se resposta.codigoStatus == 3       -> SUSPENSO
        se resposta.codigoStatus == 9       -> ENCERRADO
        senão registrar(metrica "status_desconhecido", valor = resposta.codigoStatus)
              retornar DESCONHECIDO         // o domínio decide o que fazer
    }
    paraErro(erroLegado): ErroDeDominio {
        "E404" -> CONTRATO_INEXISTENTE ; falha de transporte -> INDISPONIVEL ; outros -> RESPOSTA_INVALIDA
    }
}

// Implementação da porta: compõe as peças; sem regra de negócio
class SituacaoContratualViaLegado implements SituacaoContratual {
    obterSituacao(id) {
        tentar:
            resposta = fachada.consultarContrato(tradutor.paraCodigoLegado(id))
            retornar tradutor.paraSituacao(resposta)
        capturar erroLegado:
            registrar(correlacao, erroLegado)
            retornar Falha(tradutor.paraErro(erroLegado))
    }
}

// Domínio: depende só da porta
class RegraDeCobranca {
    podeCobrar(id) {
        situacao = situacaoContratual.obterSituacao(id)
        se situacao == Falha(INDISPONIVEL)  -> adiar
        se situacao == Sucesso(DESCONHECIDO) -> encaminhar para análise manual
        retornar situacao == Sucesso(ATIVO)
    }
}
```

Se o legado fosse bem modelado e estável, a alternativa conformista seria o domínio usar o status do legado diretamente, aceitando acoplamento em troca de zero tradução.

## Referências

**Livros**

- Eric Evans, *Domain-Driven Design: Tackling Complexity in the Heart of Software*, cap. 14 (Maintaining Model Integrity), material de referência do próprio autor — https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf — embasa: definições de parceria, núcleo compartilhado, cliente-fornecedor, conformista, camada anticorrupção, serviço de host aberto, linguagem publicada, caminhos separados e grande bola de lama.
- Vaughn Vernon, *Implementing Domain-Driven Design*, cap. 3 (Context Maps) (não aberto: citado por conhecimento consolidado) — embasa: relações de mapa de contexto e ACL com fachada, adaptador e tradutor; confirmado em parte pelas fontes abertas acima.
- Vlad Khononov, *Learning Domain-Driven Design*, cap. 4 (Integrating Bounded Contexts) (não aberto: citado por conhecimento consolidado) — embasa: escolha entre conformista e ACL conforme a natureza do subdomínio; confirmado em parte pelas fontes abertas.

**Artigos/papers**

- Nenhum aberto neste tópico.

**Blogs**

- Martin Fowler, "Bounded Context" (bliki) — https://martinfowler.com/bliki/BoundedContext.html — embasa: contextos delimitados, polissemia de conceitos, mapa de contextos e contexto bolha para legado.

**Sites/guias de referência**

- Microsoft Learn, Azure Architecture Center, "Anti-Corruption Layer pattern" — https://learn.microsoft.com/en-us/azure/architecture/patterns/anti-corruption-layer — embasa: problema, fachada ou adaptador, considerações (latência, serviço extra, escala, permanente ou transitória, validação, observabilidade) e quando não usar.
- AWS Prescriptive Guidance, "Anti-corruption layer pattern" — https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/acl.html — embasa: ACL em migração de monólito, dependência entre times, ponto único de falha, dívida técnica e retirada após migração (posição minoritária de ACL no lado do serviço migrado).
- Khanh Nguyen, "Context Mapping" (notas de DDD) — https://nguyenngockhank.github.io/docs/architect/ddd/context-mapping.html — embasa: resumo das relações de mapa de contexto e dos trade-offs de cada uma.
