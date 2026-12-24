---
assunto: arquitetura-e-estilos
topico: arquitetura-hexagonal
resumo: Estilo de portas e adaptadores que isola o núcleo da aplicação de UI, banco e sistemas externos, com portas definidas pela intenção do núcleo e adaptadores que traduzem tecnologia.
quando_ler: ao decidir como separar regra de negócio de infraestrutura, desenhar portas e adaptadores de um serviço, ou migrar um sistema em camadas para esse estilo
relacionados: [arquitetura-e-estilos/01-fundamentos-de-estilos-arquiteturais, arquitetura-e-estilos/02-arquitetura-em-camadas, arquitetura-e-estilos/04-arquiteturas-clean-e-onion, arquitetura-e-estilos/05-fatias-verticais, arquitetura-e-estilos/06-padroes-de-apresentacao, arquitetura-e-estilos/07-monolito-modular, arquitetura-e-estilos/15-cqrs, arquitetura-e-estilos/21-selecao-combinacao-e-evolucao-de-estilos]
---
# Arquitetura hexagonal (portas e adaptadores)

## Conceitos

**Problema que resolve.** Em sistemas com camadas convencionais, a regra de negócio vaza para a interface (condições de tela, formatos de entrada) e para o acesso a dados (consultas com regra embutida). O efeito é duplo: os testes automatizados dependem de detalhes voláteis de UI e de um banco disponível, e a troca de tecnologia de entrada ou saída exige reescrever lógica. A causa raiz é o entrelaçamento entre regra de negócio e interação externa. Camadas adicionais não detectam nem impedem o vazamento; ele reaparece com o tempo ([02 — camadas](./02-arquitetura-em-camadas.md)).

**Assimetria central: dentro versus fora.** O estilo não trata a aplicação como uma pilha de cima para baixo. Há um interior (a aplicação, que contém a regra de negócio) e um exterior (tudo que conversa com ela). A regra única: código do interior não conhece nada do exterior; o exterior conhece o interior. O hexágono é só um recurso de desenho que dá espaço para várias portas; o número seis não tem significado.

**Definições.**

- **Aplicação (núcleo):** regra de negócio, casos de uso e modelo de domínio. Não sabe quem a chama nem o que há atrás das suas saídas.
- **Porta:** uma conversa com propósito entre a aplicação e o mundo externo. É um contrato (interface, às vezes com tipos de dados associados) definido pelo propósito da conversa, nunca pela API de uma tecnologia. Pertence ao núcleo.
- **Adaptador:** componente externo que traduz entre o contrato de uma porta e os sinais de uma tecnologia específica, nos dois sentidos. Uma porta pode ter vários adaptadores (por exemplo, protocolo de requisição e resposta e também fila de mensagens; banco real, banco em memória, arquivo).

**Lado dirigente e lado dirigido.** A distinção que determina como cada peça é construída:

| Aspecto | Lado dirigente (primário, de entrada) | Lado dirigido (secundário, de saída) |
|---|---|---|
| Quem toma a iniciativa | O ator externo (usuário, outro programa, script de teste, agendador) | A aplicação, quando precisa de uma resposta ou quer notificar |
| Porta | Porta de entrada: exposta pelo núcleo; descreve o que a aplicação sabe fazer | Porta de saída: exigida pelo núcleo; descreve o que a aplicação precisa do mundo |
| Quem implementa a porta | O próprio núcleo (caso de uso) | O adaptador |
| Quem chama a porta | O adaptador | O núcleo |
| Papel do adaptador | Converte uma entrada externa em chamada à porta e o resultado em saída externa | Converte a chamada da porta em operação na tecnologia e o resultado em tipos do núcleo |
| Substituto em teste | Um script ou chamada direta que dirige a aplicação | Um dublê (fake em memória, registrador de eventos) que responde ou grava |

**Dependência invertida.** O núcleo declara as portas de que precisa; adaptadores dependem delas, não o contrário. Todas as dependências de código atravessam a fronteira apontando para dentro. A aplicação do princípio de inversão de dependência em escala arquitetural é o mecanismo que torna o isolamento real.

**Onde ficam os casos de uso.** Dentro do núcleo, em uma camada de aplicação que orquestra: carrega estado por portas de saída, delega regra ao modelo de domínio, persiste o resultado por portas de saída e registra, na mesma transação, os eventos e avisos a enviar depois do commit. O caso de uso contém as regras que não pertencem a nenhuma entidade específica; a regra que pertence ao modelo permanece no modelo. A fronteira da aplicação descreve funções e eventos independentes de tecnologia, o que torna os casos de uso mais curtos e estáveis que scripts de interface.

**Efeito sobre testabilidade.** Qualquer função fica acessível por chamada programática, sem UI nem banco. O núcleo é testado em isolamento com dublês nas portas de saída. Adaptadores recebem testes próprios contra a tecnologia real. O que o estilo não elimina: testes que provem a montagem completa e o comportamento real dos adaptadores (ver [testes-e-qualidade](../testes-e-qualidade/)).

**Custo.** Mais interfaces, mapeamento entre modelos, mais arquivos por funcionalidade e uma camada extra de navegação. O estilo se paga quando há regra de negócio rica, vários atores de entrada, ou tecnologias de entrada e saída que mudam ao longo do tempo.

**Fora de escopo.** Mecanismo de injeção de dependência e organização em pacotes: [design-de-codigo](../design-de-codigo/). Padrão Repository como contrato de persistência: [design-de-codigo](../design-de-codigo/) e [banco-de-dados/11-acesso-a-dados-pela-aplicacao.md](../banco-de-dados/11-acesso-a-dados-pela-aplicacao.md). Camada anticorrupção: [integracao-e-legado](../integracao-e-legado/). Técnicas de teste, dublês e testes de contrato: [testes-e-qualidade](../testes-e-qualidade/). Comparação detalhada com clean e onion: [04 — clean e onion](./04-arquiteturas-clean-e-onion.md).

### Granularidade e nomeação de portas

- Uma porta nasce de um **propósito**, identificado pelo ator ou pela necessidade: "o assinante recebe notificações", "o núcleo consulta e grava contas", "o administrador gerencia cadastros". Pergunta de partida: com quem ou com que a aplicação conversa, e para quê?
- O nome expressa a intenção em linguagem do domínio (`ConsultarSaldo`, `RegistrarTransferencia`, `NotificarAssinantes`), nunca a tecnologia (`ContaSql`, `FilaDeEventos`, `ClienteHttpBanco`). Nome com tecnologia é sinal de que a porta espelha a API externa.
- A forma da porta é ditada pela necessidade do caso de uso. O adaptador se curva à porta; a porta nunca se curva à tecnologia.
- **Quantidade.** A posição do autor do estilo é preferir poucas portas (duas a quatro por aplicação ou por componente): uma porta por caso de uso gera centenas, e fundir tudo em duas perde estrutura. Errar a contagem tem custo baixo; é julgamento.
- Portas de entrada tendem a agrupar-se por ator ou capacidade coesa; portas de saída tendem a ser estreitas, uma necessidade por interface, porque assim cada caso de uso depende só do que usa e os dublês ficam pequenos.

> Nota (posição minoritária): parte da literatura de implementação (livros práticos orientados a casos de uso) recomenda uma porta de entrada por caso de uso, ou "portas estreitas", para permitir escolher a estratégia de mapeamento por caso de uso e evitar dependências desnecessárias. A posição dominante na definição original é poucas portas por propósito. Adote portas de saída estreitas e portas de entrada agrupadas por ator; passe a uma porta de entrada por caso de uso quando casos de uso do mesmo grupo precisarem de modelos de entrada ou saída diferentes, ou quando equipes distintas os evoluírem de forma independente.

### Fluxo de uma requisição

1. O mecanismo de entrega (servidor, console, consumidor de fila, agendador, teste) recebe o sinal externo.
2. O **adaptador primário** valida o que é formato e protocolo (sintaxe, autenticação do canal), traduz para um comando ou consulta e chama a porta de entrada.
3. O **caso de uso** (implementação da porta de entrada) abre a transação, carrega estado por portas de saída, aciona o modelo de domínio, persiste por portas de saída e registra os eventos de aplicação na mesma transação; um despachante os envia depois do commit ([outbox](../sistemas-distribuidos-e-consistencia/14-escrita-dupla-e-outbox.md)).
4. **Adaptadores secundários** traduzem cada chamada de porta para a tecnologia e devolvem tipos do núcleo.
5. O caso de uso devolve um resultado (valor, erro esperado explícito).
6. O adaptador primário traduz o resultado para a resposta externa, incluindo mapeamento de erros do núcleo para códigos do protocolo.

Quando o sistema usa barramento de comandos e consultas, o adaptador monta o comando e o entrega ao barramento; a configuração associa cada comando ao seu tratador, que é a implementação da porta de entrada ([15 — CQRS](./15-cqrs.md)).

### Onde fica cada responsabilidade

| Responsabilidade | Lugar | Motivo |
|---|---|---|
| Regra que pertence a uma entidade ou valor | Modelo de domínio | Reuso e independência do processo que chama |
| Regra que cruza entidades e não pertence a nenhuma | Serviço de domínio (sem acesso a portas de saída) | Não duplicar regra na camada de aplicação |
| Orquestração de passos, autorização de negócio, regra de processo | Caso de uso | É o que o ator quer realizar |
| Fronteira transacional | Caso de uso (a operação de negócio inteira) | A transação delimita a unidade de trabalho, não um detalhe de adaptador |
| Validação de formato e protocolo | Adaptador primário | Detalhe da forma de entrada |
| Validação de entrada semântica do comando | Construtor ou fábrica do comando (fora do caso de uso) | Mantém o caso de uso focado na regra e evita comando inválido circulando |
| Invariantes do negócio | Modelo de domínio | Objeto sempre válido |
| Tradução entre modelo externo, modelo do núcleo e modelo de armazenamento | Adaptadores, nos dois lados | O núcleo não conhece formatos externos |
| Montagem e configuração | Borda da aplicação (raiz de composição) | Apenas ali se conhecem núcleo e adaptadores juntos |

### Mapeamento entre modelos

Fluxo de dados atravessa três vocabulários: o de entrega (formato de requisição), o do núcleo e o de armazenamento. Estratégias, da menos para a mais isolada:

| Estratégia | O que é | Custo | Quando |
|---|---|---|---|
| Sem mapeamento | O mesmo tipo atravessa todas as camadas | Nenhum | Operações triviais de leitura e gravação sem regra; acoplamento aceito conscientemente |
| Unidirecional | Cada camada tem tipos próprios que implementam uma interface comum de leitura do estado do domínio; o núcleo converte entre elas ao receber | Médio | Fronteiras já estáveis em que dados fluem sobretudo em um sentido |
| Bidirecional | Cada adaptador tem modelo próprio e mapeia em ambos os sentidos entre ele e o domínio | Alto (código de mapeamento por adaptador) | Padrão para o núcleo com regra rica e adaptadores que evoluem independentemente |
| Completo | Modelos separados de entrada e saída por caso de uso, mapeados em cada fronteira | Mais alto | Casos de uso com requisitos de dados muito diferentes; fronteiras de equipe |

Regra de partida: comece pela estratégia mais simples que não deixe tipo de infraestrutura entrar no núcleo e migre para a mais isolada só quando o acoplamento doer. Não existe estratégia global única; a escolha é por fronteira ou por caso de uso.

### Montagem na borda

A **raiz de composição** (ponto de entrada da aplicação) é o único lugar que conhece núcleo e adaptadores concretos. Ela:

- instancia adaptadores secundários, injeta-os nos casos de uso por construtor, e injeta os casos de uso (por sua porta de entrada) nos adaptadores primários;
- lê configuração e decide qual adaptador vai a cada porta (banco real, memória, arquivo);
- é o ponto que testes de sistema trocam para usar dublês.

Montagem por código explícito é a mais legível e dá erro de compilação quando falta peça; montagem por varredura automática ou por configuração declarativa reduz código mas move erros para a execução e esconde o grafo. O mecanismo é assunto de [design-de-codigo](../design-de-codigo/).

## Regras

1. **DEVE** garantir que nenhum tipo do núcleo importe tipo de adaptador, de driver de banco, de cliente de protocolo ou de framework de entrega. Porque: a regra de dependência para dentro é o que dá o isolamento; uma violação reabre o acoplamento.
2. **DEVE** definir cada porta com o vocabulário e as necessidades do núcleo. Porque: portas que espelham a API da tecnologia trocam o acoplamento por uma cópia dele.
3. **DEVE** nomear portas pela intenção ("registrar transferência", "notificar assinantes"), não pela tecnologia. Porque: o nome é a primeira defesa contra vazamento e permite trocar a tecnologia sem renomear.
4. **DEVE** manter o adaptador sem regra de negócio: só tradução de protocolo, de formato e de erro. Porque: regra em adaptador é invisível aos testes do núcleo e se duplica a cada novo adaptador.
5. **DEVE** montar núcleo e adaptadores em um único ponto da borda e em nenhum outro. Porque: se o núcleo instancia adaptadores, o isolamento acaba e o teste exige a infraestrutura.
6. **DEVE** colocar a fronteira transacional no caso de uso. Porque: a transação delimita uma operação de negócio, não uma chamada ao banco.
7. **DEVE** traduzir erros de infraestrutura para erros do vocabulário do núcleo no adaptador secundário. Porque: exceções de driver no núcleo são vazamento de tipo e criam dependência tácita.
8. **DEVE** testar o núcleo por suas portas de entrada com dublês nas portas de saída, e testar cada adaptador contra a tecnologia real. Porque: é o ganho de testabilidade do estilo; sem os testes de adaptador, a tradução fica sem verificação.
9. **DEVERIA** começar com poucas portas por propósito e dividir só diante de dor real (modelos de dados distintos, equipes distintas). Porque: portas em excesso geram indireção sem benefício.
10. **DEVERIA** manter portas de saída estreitas (uma necessidade por contrato). Porque: dublês simples e dependência mínima por caso de uso.
11. **DEVERIA** modelar erros esperados do caso de uso como resultado explícito de domínio, mapeado para o protocolo no adaptador primário. Porque: a assinatura revela o que pode falhar e o núcleo não conhece códigos de protocolo.
12. **DEVERIA** impor a regra de dependência com teste de arquitetura automatizado no pipeline. Porque: sem verificação mecânica, o vazamento retorna em semanas.
13. **DEVERIA** agrupar o código por capacidade de negócio e, dentro dela, por núcleo e adaptadores. Porque: facilita enxergar o propósito do sistema e evoluir componentes ([05 — fatias verticais](./05-fatias-verticais.md), [07 — monolito modular](./07-monolito-modular.md)).
14. **EVITAR** portas por classe, por tabela ou por método de tecnologia. Porque: gera centenas de contratos sem propósito de negócio.
15. **EVITAR** devolver ou receber entidades de armazenamento, objetos de requisição ou tipos de protocolo no núcleo. Porque: é o vazamento mais comum e acopla o domínio a formatos voláteis.
16. **EVITAR** aplicar o estilo completo em módulo de cadastro simples sem regra. Porque: indireção sem retorno; use atalho consciente e documentado.
17. **EVITAR** interface para classe que jamais terá segunda implementação e nunca será dublada, quando não for fronteira com o exterior. Porque: porta é para fronteira; dentro do núcleo, injetar classes concretas basta.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Há regra de negócio rica e estado com comportamento | Estilo hexagonal completo, domínio no centro | Camadas simples ou atalho consciente |
| Aplicação é CRUD que só grava e lê dados | Não adotar o estilo; camadas simples bastam | Adotar apenas nos módulos com regra |
| Mais de um ator de entrada (usuário, programa, fila, teste, lote) | Uma porta de entrada, vários adaptadores primários | Um adaptador e uma porta, sem cerimônia extra |
| A tecnologia de saída pode mudar ou há ambiente de teste sem ela | Porta de saída com adaptador real e adaptador em memória | Usar a tecnologia direto no caso de uso, aceitando acoplamento |
| Entidade de armazenamento e domínio têm a mesma forma e regra simples | Mapeamento unidirecional ou ausente, com decisão registrada | Mapeamento bidirecional por adaptador |
| Modelo do banco diverge do domínio (chaves, relacionamento, desnormalização) | Mapeamento bidirecional no adaptador de persistência | Reusar tipo de domínio como tipo de armazenamento |
| Casos de uso do mesmo ator têm entrada e saída muito diferentes | Portas de entrada separadas por caso de uso | Porta de entrada agrupada por ator |
| Precisa chamar outro componente do mesmo sistema | Tratar como ator externo: porta de saída e adaptador, ou evento de aplicação | Dependência direta apenas se for o mesmo componente |
| Integração com legado ou terceiro cujo modelo difere do seu | Adaptador secundário fino mais camada anticorrupção ([integracao-e-legado](../integracao-e-legado/)) | Adaptador simples de tradução |
| Há latência crítica por chamada | Medir antes; a indireção é de custo desprezível em quase todo caso, exceto em laços de altíssima frequência | Manter a indireção; otimizar em adaptador |
| Sistema legado em camadas | Migração gradual por caso de uso (seção Exemplo e Checklist) | Reescrita total só com verificação paralela |
| Escolha entre hexagonal, clean ou onion | Os três compartilham a regra de dependência; compare em [04](./04-arquiteturas-clean-e-onion.md) | Hexagonal já cobre o essencial do isolamento |

> Nota (posição minoritária): parte dos autores trata a camada de aplicação como parte do hexágono e põe casos de uso nas portas de entrada (o caso de uso é o próprio contrato exposto). A definição original deixa o interior sem estrutura prescrita. Ambas são compatíveis: o que não muda é a regra de dependência.

> Nota (posição minoritária): a definição original põe o lado dirigente "à esquerda" e o dirigido "à direita" por convenção de desenho. A simetria que importa é dentro versus fora, não esquerda versus direita; evite que o desenho vire regra.

## Checklist

**Ao planejar**

- [ ] Listar atores que dirigem a aplicação (pessoas, programas, agendador, testes) e sistemas que ela dirige (banco, mensageria, serviços externos).
- [ ] Agrupar por propósito e definir as portas, poucas, com nomes de domínio.
- [ ] Decidir onde ficam transação, validação de comando e tradução de erros.
- [ ] Escolher a estratégia de mapeamento por fronteira e registrá-la.
- [ ] Definir a raiz de composição e como testes trocam adaptadores.
- [ ] Decidir se o domínio justifica o estilo completo; documentar os módulos que ficam com atalho.
- [ ] Prever o teste de arquitetura automatizado que protege a regra de dependência.
- [ ] Para sistema existente: definir primeiro caso de uso a migrar e a verificação de equivalência.

**Ao revisar**

- [ ] O núcleo não importa nada de adaptador, driver, protocolo ou framework de entrega.
- [ ] Nenhuma porta tem nome ou assinatura de tecnologia (tabela, tópico, verbo de protocolo).
- [ ] Nenhuma regra de negócio em adaptador; nenhuma consulta com regra embutida.
- [ ] Transação aberta e fechada no caso de uso, não em adaptador nem em controlador.
- [ ] Exceções de infraestrutura não atravessam a porta de saída.
- [ ] Tipos de requisição e entidades de armazenamento não aparecem em assinaturas do núcleo.
- [ ] Casos de uso testados sem infraestrutura; adaptadores com teste contra tecnologia real.
- [ ] Nenhum teste do núcleo precisa de banco, rede ou relógio real.
- [ ] Número de portas proporcional aos propósitos; nenhuma porta com um único método usado em um só lugar sem motivo.
- [ ] Montagem apenas na raiz de composição; trocar adaptador não toca o núcleo.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Porta chamada `ProvedorSql`, `ClienteHttpX` ou com métodos que reproduzem a API de uma tecnologia | Redefinir pela necessidade do caso de uso; mover detalhes para o adaptador |
| Núcleo importa tipo de driver, de mapeador objeto-relacional, de framework de entrega ou de cliente de protocolo | Introduzir tipo próprio e mapeamento no adaptador; reforçar teste de arquitetura |
| Entidade de armazenamento anotada e usada como modelo de domínio e como resposta | Separar modelos e mapear nas bordas; ou assumir acoplamento por decisão registrada |
| Exceção de banco ou protocolo percorrendo o caso de uso até a UI | Traduzir no adaptador secundário para erro do núcleo; traduzir no primário para código de protocolo |
| Adaptador com `if` de regra de negócio | Mover para o domínio ou caso de uso; adaptador só traduz |
| Controlador instancia o adaptador de banco ou o caso de uso diretamente | Receber a porta por construtor; montar na raiz de composição |
| Uma porta por classe de domínio ou por tabela | Reagrupar por propósito; reduzir |
| Interface única de "serviço" com dezenas de métodos de assuntos misturados | Separar por ator ou capacidade coesa |
| Casos de uso que apenas repassam chamadas (`return repositorio.buscar(x)`) em módulo com regra | Se não há regra, tratar como leitura direta documentada; se há, trazer a regra para o caso de uso |
| Mapeadores idênticos campo a campo em todas as fronteiras em sistema simples | Reduzir para mapeamento unidirecional ou ausente, com decisão registrada |
| Núcleo contém `agora()`, geração de identificador ou leitura de ambiente direto | Expor como porta de saída (relógio, gerador) |
| Testes do núcleo exigem banco ou rede | Substituir por dublês nas portas de saída; mover o teste de tecnologia para o adaptador |
| Teste de adaptador só com dublê da própria tecnologia | Adicionar teste contra a tecnologia real ou contrato verificado |
| Regra de dependência violada sem alarme | Adicionar teste de arquitetura no pipeline |
| Todo código segue o estilo, inclusive telas de cadastro simples | Adotar atalho consciente nesses módulos |
| Hexágono dentro de hexágono sem propósito (camadas de adaptadores de adaptadores) | Achatar; um adaptador por tecnologia por porta |

## Exemplo agnóstico

Caso de uso "transferir valor entre contas" em pseudocódigo. Dependências apontam para o núcleo.

```
// NÚCLEO ---------------------------------------------------------

// Porta de entrada: exposta pelo núcleo, chamada por adaptadores primários
interface TransferirValor
    executar(comando: ComandoTransferir) -> ResultadoTransferencia

record ComandoTransferir(idComando: Id, contaOrigem: IdConta, contaDestino: IdConta, valor: Dinheiro)
    // construtor valida: valor > 0, contas diferentes

// Portas de saída: estreitas, nomeadas pela necessidade
interface CarregarConta        obter(id: IdConta) -> Conta
interface SalvarConta          salvar(conta: Conta)      // só grava se a versão ainda é a lida;
                                                         // senão, ErroDeConcorrencia
interface RegistrarComando     abrir(cmd) -> Novo | JaTratado(resultado)   // chave única: idComando
                               concluir(idComando, resultado)
interface RegistrarAviso       registrar(titular: IdPessoa, mensagem: Mensagem)  // pendência durável
interface FronteiraTransacional executarAtomicamente(trabalho: () -> T) -> T
    // em ErroDeConcorrencia reverte tudo e refaz o trabalho, com limite de tentativas

// Caso de uso: implementa a porta de entrada, usa portas de saída
class TransferirValorUseCase implements TransferirValor
    construtor(carregar: CarregarConta, salvar: SalvarConta, comandos: RegistrarComando,
               avisos: RegistrarAviso, transacao: FronteiraTransacional)

    executar(cmd):
        return transacao.executarAtomicamente(() ->
            anterior = comandos.abrir(cmd)                         // primeira escrita da transação
            se anterior é JaTratado: retornar anterior.resultado   // reentrega não transfere de novo
            origem  = carregar.obter(cmd.contaOrigem)
            destino = carregar.obter(cmd.contaDestino)
            resultado = origem.transferirPara(destino, cmd.valor)  // regra no domínio
            se resultado.falhou:
                saida = ResultadoTransferencia.recusada(resultado.motivo)
            senao:
                para cada conta em ordenarPorId(origem, destino): salvar.salvar(conta)
                avisos.registrar(origem.titular, "Transferência realizada")
                saida = ResultadoTransferencia.ok()
            comandos.concluir(cmd.idComando, saida)
            retornar saida)
// duas contas na mesma transação: exceção registrada, porque o negócio exige que o débito e o
// crédito valham juntos (ver design-de-codigo/13-agregados, regra 16, caso a)

// ADAPTADORES PRIMÁRIOS (fora do núcleo) ---------------------------

class AdaptadorRequisicao                          // protocolo de requisição e resposta
    construtor(porta: TransferirValor)
    tratar(requisicao):
        cmd = ComandoTransferir(Id(requisicao.chaveDeIdempotencia), Id(requisicao.corpo.origem), Id(requisicao.corpo.destino),
                                Dinheiro(requisicao.corpo.valor))
        r = porta.executar(cmd)
        retornar mapearParaResposta(r)             // recusada -> 422, ok -> 200,
                                                   // ErroDeConcorrencia após o limite -> 409

class AdaptadorMensagem                            // mesmo caso de uso, outro canal
    construtor(porta: TransferirValor)
    aoReceber(mensagem):                           // o canal pode entregar a mesma mensagem de novo
        porta.executar(converter(mensagem))        // idComando = identificador da mensagem
        mensagem.confirmar()                       // só depois do commit

// ADAPTADORES SECUNDÁRIOS ------------------------------------------

class ContaNoBancoRelacional implements CarregarConta, SalvarConta
    obter(id):  linha = consultar("select ... where id = ?", id); retornar paraDominio(linha)
    salvar(c):  n = executar("update ... set versao = versao + 1 where id = ? and versao = ?", ...)
                se n == 0: lançar ErroDeConcorrencia       // erro de driver -> ErroDeArmazenamento

class ContaEmMemoria implements CarregarConta, SalvarConta  // para testes e demonstração
class ComandosNoBancoRelacional implements RegistrarComando   // mesma conexão das contas
class AvisosNoBancoRelacional implements RegistrarAviso       // mesma conexão das contas
class DespachanteDeAvisos                                     // processo à parte
    executar(): para cada aviso pendente: enviarEmail(aviso, idEnvio = aviso.id); marcar enviado
    // queda entre enviar e marcar repete o e-mail: ao menos uma vez

// RAIZ DE COMPOSIÇÃO (única que conhece tudo) -----------------------

principal():
    contas   = new ContaNoBancoRelacional(configuracao.banco)
    caso     = new TransferirValorUseCase(contas, contas,
                                          new ComandosNoBancoRelacional(configuracao.banco),
                                          new AvisosNoBancoRelacional(configuracao.banco),
                                          new TransacaoRelacional(configuracao.banco))
    agendador.repetir(new DespachanteDeAvisos(configuracao.banco, configuracao.email))
    servidor.rota("POST /transferencias", new AdaptadorRequisicao(caso))
    consumidor.assinar("transferencias", new AdaptadorMensagem(caso))

// TESTE DO NÚCLEO (sem infraestrutura) ------------------------------

teste "recusa transferência com saldo insuficiente":
    contas = new ContaEmMemoria(conta("A", saldo=10), conta("B", saldo=0))
    avisos = new AvisosEmMemoria()
    caso   = new TransferirValorUseCase(contas, contas, new ComandosEmMemoria(), avisos, new TransacaoNula())
    r = caso.executar(ComandoTransferir("c1", "A", "B", 50))
    afirmar r.recusada e contas.obter("A").saldo == 10 e avisos.vazio()

teste "repetir o mesmo comando transfere uma vez só":
    contas = new ContaEmMemoria(conta("A", saldo=10), conta("B", saldo=0))
    caso   = new TransferirValorUseCase(contas, contas, new ComandosEmMemoria(), new AvisosEmMemoria(), new TransacaoNula())
    caso.executar(ComandoTransferir("c1", "A", "B", 4)); caso.executar(ComandoTransferir("c1", "A", "B", 4))
    afirmar contas.obter("A").saldo == 6
```

**Migração gradual a partir de um sistema em camadas** (um caso de uso por vez; a versão antiga permanece disponível até a nova ser verificada):

1. **Extrair:** localizar a regra espalhada em controlador, serviço e consulta; testes de caracterização do comportamento atual.
2. **Definir:** declarar a porta de entrada do caso de uso e as portas de saída de que ele precisa, pelo vocabulário de negócio.
3. **Embrulhar:** o código antigo vira o primeiro adaptador das portas de saída; o controlador passa a chamar a porta de entrada.
4. **Refatorar:** mover regra para o domínio e o caso de uso; substituir adaptadores improvisados por adaptadores finos; introduzir mapeamento onde o tipo de infraestrutura ainda vaza.
5. **Substituir e verificar:** comparar saídas do caminho antigo e novo; desligar o antigo; ativar o teste de arquitetura para o módulo.

Priorize módulos com regra rica e mudança frequente. Em módulos de cadastro, deixe em camadas.

## Referências

**Livros**

- Tom Hombergs, *Get Your Hands Dirty on Clean Architecture*, caps. 3 a 11 (inversão de dependências, caso de uso, adaptadores web e de persistência, testes, mapeamento entre fronteiras, montagem, atalhos conscientes) — https://leanpub.com/get-your-hands-dirty-on-clean-architecture — embasa: estrutura de portas de entrada e saída, onde a transação e o mapeamento ficam, testes por elemento arquitetural, atalhos conscientes. O sumário e a descrição foram abertos; o texto dos capítulos de mapeamento e de atalhos não foi aberto: citado por conhecimento consolidado (cap. 9, quatro estratégias de mapeamento; cap. 11, atalhos), confirmado pela página do livro de Manning abaixo e pelo artigo do mesmo autor.
- Alistair Cockburn, Juan Manuel Garrido de Paz, *Hexagonal Architecture Explained* — não aberto: citado por conhecimento consolidado, caps. 1 e 2 (definição do estilo), cap. 6 (configurador); a definição do estilo foi confirmada no artigo original aberto abaixo — embasa: porta, adaptador, configurador, assimetria dentro versus fora.
- Vaughn Vernon, *Implementing Domain-Driven Design*, cap. Architecture — não aberto: citado por conhecimento consolidado — embasa: posição do núcleo de domínio em relação à arquitetura hexagonal; a mesma relação é confirmada nas fontes abertas de Graça e do guia de padrões em nuvem.
- Steve Freeman, Nat Pryce, *Growing Object-Oriented Software, Guided by Tests* — não aberto: citado por conhecimento consolidado, capítulo sobre portas e adaptadores — embasa: portas de saída como pontos de dublê e teste orientado ao núcleo.
- Livro sobre aplicações limpas com arquitetura hexagonal (Manning, capítulo 2 da prévia) — https://www.manning.com/preview/clean-applications-with-hexagonal-architecture/chapter-2 — embasa: portas de entrada e saída em termos do núcleo, adaptadores primários e secundários, quatro estratégias de mapeamento, teste de arquitetura automatizado, raiz de composição, migração em cinco fases, erros mais comuns (regra em adaptador e portas desenhadas pela infraestrutura).

**Artigos/papers**

- Alistair Cockburn, *Hexagonal architecture (Ports and Adapters)*, artigo original — https://alistair.cockburn.us/hexagonal-architecture/ — embasa: intenção, problema de vazamento, definição de porta e adaptador, lados primário e secundário, número de portas (poucas), nomeação por propósito, injeção por construtor e fábrica, testes com dublês.

**Blogs**

- Herberto Graça, *Explicit Architecture #01: DDD, Hexagonal, Onion, Clean, CQRS, How I Put It All Together* — https://herbertograca.com/2017/11/16/explicit-architecture-01-ddd-hexagonal-onion-clean-cqrs-how-i-put-it-all-together/ — embasa: adaptadores primários envolvem a porta e chamam o núcleo, secundários implementam a porta, portas feitas para as necessidades do núcleo, camada de aplicação com casos de uso, serviços de domínio, eventos de aplicação, organização por componente, barramentos de comando e consulta.
- Tom Hombergs, *Hexagonal Architecture with Java and Spring* (artigo do blog do autor) — https://reflectoring.io/spring-hexagonal/ — embasa: caso de uso como unidade de aplicação, comando com validação própria, portas de saída moldadas pelo caso de uso, transação no serviço do caso de uso, mapeamento entre modelo de domínio e de armazenamento, custos e quando não compensa (CRUD).

**Sites/guias de referência**

- AWS Prescriptive Guidance, *Hexagonal architecture pattern* — https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/hexagonal-architecture.html — embasa: intenção, aplicabilidade, custo de manutenção e latência da camada extra, relação com DDD, fábrica que monta portas e adaptadores.
