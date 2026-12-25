---
assunto: infraestrutura-e-runtime
topico: entrada-de-trafego-e-borda
resumo: "Como o tráfego externo chega a um serviço interno: camadas da borda, modos de exposição, roteamento por domínio e caminho, terminação de criptografia, proteção da origem, limites na borda e a borda como ponto único de falha e de mudança."
quando_ler: "ao desenhar como um serviço será exposto à internet, ao escolher o modo de exposição em um agrupamento orquestrado, ao configurar domínios, certificados e roteamento, ou ao revisar se a origem pode ser acessada contornando a borda"
relacionados: [infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes, infraestrutura-e-runtime/19-dns, infraestrutura-e-runtime/20-tls-e-gestao-de-certificados, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/23-descoberta-de-servicos, infraestrutura-e-runtime/24-gateway-de-api, infraestrutura-e-runtime/25-malha-de-servicos, infraestrutura-e-runtime/26-segmentacao-de-rede, infraestrutura-e-runtime/27-conectividade-privada-e-trafego-de-saida, infraestrutura-e-runtime/10-verificacoes-de-saude-e-prontidao, infraestrutura-e-runtime/11-desligamento-gracioso]
---
# Entrada de tráfego e borda

## Conceitos

**Borda** é o conjunto de componentes que recebe tráfego vindo de fora do domínio de confiança do sistema e o entrega a um serviço interno. **Tráfego norte-sul** cruza essa fronteira (cliente externo para serviço); **tráfego leste-oeste** circula entre serviços internos. A borda trata norte-sul; leste-oeste é assunto de [descoberta de serviços](./23-descoberta-de-servicos.md), [malha de serviços](./25-malha-de-servicos.md) e [segmentação de rede](./26-segmentacao-de-rede.md).

**Caminho de entrada típico**, do cliente ao processo, em camadas. Cada camada decide uma coisa diferente:

| Camada | Função | Decide por |
|---|---|---|
| Resolução de nome | Traduz o domínio em endereço(s) da borda; direciona o cliente a uma entrada | Nome, localização, saúde (grosso, com latência de cache) |
| Rede de distribuição / proteção volumétrica | Absorve tráfego, termina conexões do cliente próximo a ele, filtra volume | Conexão ou requisição |
| Balanceador de borda (L4 ou L7) | Endereço virtual estável que reparte conexões ou requisições entre réplicas do próximo salto | Conexão (L4) ou requisição (L7) |
| Controlador de entrada / proxy reverso L7 | Aplica regras de domínio e caminho, termina criptografia, aplica limites | Cabeçalhos, host, caminho |
| Serviço (abstração de rede interna) | Endereço estável e distribuição entre as instâncias do processo | Conexão |
| Instância da aplicação | Processa a requisição | — |

Nem toda arquitetura tem todas as camadas. Uma pequena pode ter só balanceador de borda + proxy reverso; uma grande tem todas e repete algumas (balanceador L4 na frente de uma frota de proxies L7). O que é invariável: **um endereço estável e público desacoplado das instâncias**, e **um ponto onde a política de entrada é aplicada de forma centralizada**.

**Endereço virtual.** O balanceador de rede anuncia um endereço compartilhado por várias máquinas, que não pertence a uma interface específica. Isso esconde o número de backends e permite manutenção e escala sem mudar o que o cliente vê. Quando o balanceador L4 escolhe backend por `hash(pacote) mod N`, qualquer mudança em N remapeia quase todas as conexões; com hash consistente (e rastreamento de conexões), a perturbação é mínima. Os algoritmos em si pertencem a [escalabilidade e performance](../escalabilidade-e-performance/).

**Resolução de nome sozinha não basta.** Devolver vários endereços deixa a escolha com o cliente; resolvedores intermediários escondem o cliente real, o cache limita a velocidade de propagação, e alguns ignoram o tempo de vida declarado. Por isso o nome serve para decisão global e grossa, e o endereço virtual com balanceador serve para decisão por conexão. Detalhes em [DNS na prática](./19-dns.md).

**Modos de exposição de um serviço interno** em um agrupamento orquestrado (nomes genéricos):

| Modo | O que faz | Alcance | Limite |
|---|---|---|---|
| Serviço interno (endereço virtual do agrupamento) | Endereço estável só dentro do agrupamento | Interno | Não é exposição externa |
| Porta em cada nó | Abre uma porta fixa de faixa alta em todos os nós | Quem alcança o nó | Faixa de portas restrita; expõe nós; base para os modos seguintes |
| Serviço com balanceador externo | Pede à plataforma um balanceador L4 que aponta para os nós/instâncias | Externo, qualquer protocolo TCP/UDP | Um balanceador (e um endereço) por serviço: custo e proliferação |
| Nome externo (alias DNS) | Só devolve um alias; não há proxy | Interno → externo | Não expõe nada; apenas nomeia |
| Controlador de entrada + regras L7 | Um ponto L7 compartilhado, regras por domínio/caminho apontam para serviços | Externo, só HTTP(S) | Regras portáveis são mínimas; extensões ficam em anotações não portáveis |
| API de roteamento por papéis | Separa classe de implementação, ponto de entrada e rotas; suporta L4 e L7 e correspondência por cabeçalho e peso | Externo | Exige implementação que a suporte |

A API de entrada L7 original ficou congelada: continua estável e sem previsão de remoção, mas não recebe funcionalidades novas; a recomendação do ecossistema é a API de roteamento por papéis. Ela distingue três responsabilidades: **classe** (qual implementação trata o tráfego, de quem opera a plataforma), **ponto de entrada** (portas, protocolos, certificados, de quem opera o agrupamento) e **rotas** (regras de roteamento, da equipe da aplicação). Isso evita que cada time edite um arquivo único de borda.

**Roteamento por domínio e caminho.** O proxy L7 escolhe o destino por host (`api.exemplo.com`) e por caminho (`/pedidos`). Caminho tem tipos de correspondência: exato, prefixo e dependente de implementação (este último não é portável). Regra sem host vale para todo o tráfego que chega pelo endereço.

**Terminação de criptografia na borda.** O proxy da borda apresenta o certificado do domínio, decifra e repassa à origem. O trecho borda→origem pode ser em claro (aceitável só dentro de segmento confiável), recifrado sem validar identidade (protege contra escuta passiva apenas) ou recifrado com validação de identidade (recomendado). Ciclo de vida dos certificados em [TLS e gestão de certificados](./20-tls-e-gestao-de-certificados.md).

**Origem protegida.** Se a origem tem endereço público alcançável, qualquer pessoa pode contornar a borda e, com isso, WAF, limites e termino de criptografia. A origem precisa **provar** que só aceita tráfego vindo da borda. Quatro técnicas, por força crescente:

1. Lista de endereços permitidos: aceitar apenas as faixas de saída da borda. Moderada; exige manter a lista atualizada e não resiste a falsificação de origem em redes que a permitam.
2. Segredo compartilhado em cabeçalho: a borda injeta um valor secreto; a origem rejeita o que não o traz. Moderada; exige TLS (senão há repetição) e rotação.
3. Autenticação mútua do trecho borda→origem: a borda apresenta certificado de cliente; a origem valida. Forte; custo operacional cresce com o número de origens.
4. Conexão de saída a partir da origem: a origem abre túnel para a borda e não tem endereço público roteável. Muito forte: não há porta a atacar.

Complementos: manter proxificados os registros DNS que apontam para a borda; revisar registros que revelam o endereço real (e-mail, verificação de domínio, subdomínios esquecidos); **rotacionar** o endereço da origem depois de colocá-la atrás da borda, pois o histórico antigo permanece público.

**Preservação do endereço de origem do cliente.** Cada salto que refaz a conexão substitui o endereço do cliente pelo seu. Em modos de exposição que reencaminham entre nós, o endereço original se perde; a política "somente instâncias locais ao nó" o preserva ao custo de distribuição desigual e de nós sem instância ficarem sem tráfego (o balanceador os retira por verificação de saúde). Alternativas: protocolo de proxy no L4 ou cabeçalho de encaminhamento no L7, confiado **somente** quando vem de salto conhecido.

**Limites aplicados na borda.** Pertencem à borda os controles que independem de contexto da aplicação e que protegem o próprio caminho de entrada: tamanho máximo de cabeçalho e corpo, tempo máximo de leitura e inatividade, número de conexões por origem, taxa bruta por endereço, métodos e protocolos aceitos, redirecionamento de HTTP para HTTPS. Pertencem à aplicação os que dependem de identidade, plano contratado, recurso ou regra de negócio (cota por cliente, autorização, validação semântica). Filtragem de abuso e negação de serviço como controle de segurança: [segurança por design](../seguranca-por-design/). Gateway de API como produto de política por cliente: [gateway de API](./24-gateway-de-api.md).

**A borda como ponto único de falha e de mudança.** Toda requisição externa passa por ela: uma falha ou configuração ruim derruba tudo. E, como todos os times editam a mesma configuração, ela vira gargalo de mudança. Mitigações: múltiplas réplicas em domínios de falha distintos; configuração versionada, validada antes de aplicar e promovida em estágios; separação de responsabilidades entre plataforma (infraestrutura e pontos de entrada) e times (rotas); capacidade com folga e proteção contra sobrecarga (descarte controlado de carga); desligamento gracioso e verificações de prontidão nas réplicas da borda.

## Regras

1. **DEVE** dar a cada serviço exposto um nome de domínio próprio e estável e um endereço de entrada desacoplado das instâncias. Porque: instâncias mudam de endereço o tempo todo; o cliente não pode depender disso.
2. **DEVE** terminar criptografia na borda com certificado do domínio e **DEVE** cifrar o trecho borda→origem quando ele cruzar rede não totalmente confiável. Porque: texto em claro entre componentes expõe dados e credenciais a qualquer ponto de escuta.
3. **DEVE** impedir acesso direto à origem com ao menos uma técnica de prova de passagem pela borda (lista de endereços, segredo em cabeçalho, autenticação mútua ou conexão de saída). Porque: sem isso, todo controle da borda é opcional para o atacante.
4. **DEVE** rotacionar o endereço da origem ao colocá-la atrás da borda, se ela já foi pública. Porque: registros históricos mantêm o endereço antigo descobrível.
5. **DEVE** definir limites de tamanho de cabeçalho e corpo, tempos limite de leitura e inatividade e conexões simultâneas na borda. Porque: protegem o caminho de entrada de clientes lentos ou malformados antes de chegarem à aplicação.
6. **DEVE** executar a borda com mais de uma réplica, em domínios de falha distintos, com verificação de saúde e desligamento gracioso. Porque: é ponto único de falha por construção.
7. **DEVE** versionar a configuração da borda como código, validá-la antes de aplicar e promovê-la em estágios. Porque: erro de configuração na borda tem raio de impacto total.
8. **DEVE** confiar em cabeçalho de endereço do cliente (encaminhado) apenas quando vier de salto controlado, e sobrescrevê-lo na primeira entrada. Porque: o cliente pode forjá-lo para burlar regras por endereço e auditoria.
9. **DEVERIA** usar um ponto L7 compartilhado por domínio/caminho para HTTP(S) e reservar balanceador L4 dedicado por serviço para protocolos que não sejam HTTP. Porque: um balanceador por serviço multiplica custo, endereços e superfície.
10. **DEVERIA** preferir a API de roteamento por papéis, quando a plataforma a oferecer, à API de entrada congelada com extensões proprietárias. Porque: separa quem opera a borda de quem define rotas e reduz dependência de anotações não portáveis.
11. **DEVERIA** manter na aplicação toda decisão que depende de identidade, plano ou regra de negócio, mesmo que a borda consiga reproduzi-la superficialmente. Porque: política dividida em dois lugares diverge.
12. **DEVERIA** preservar o endereço original do cliente de forma explícita (protocolo de proxy ou cabeçalho confiável) e registrá-lo em log. Porque: sem ele, limites por endereço, auditoria e investigação de incidente ficam cegos.
13. **EVITAR** depender só de resolução de nome para tirar réplicas de rotação. Porque: cache e resolvedores que ignoram o tempo de vida atrasam a propagação.
14. **EVITAR** regras que dependem de correspondência de caminho específica de implementação. Porque: não portam entre controladores e quebram ao trocar de implementação.
15. **EVITAR** colocar lógica de negócio, transformação de payload complexa ou chamadas a outros serviços na borda. Porque: acopla a borda ao domínio e a torna gargalo de mudança.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Serviço HTTP(S) com vários domínios/caminhos | Ponto L7 compartilhado (controlador de entrada ou API de roteamento) com um balanceador de borda na frente | Balanceador L4 dedicado se o protocolo não é HTTP |
| Protocolo TCP/UDP genérico (banco, mensageria, jogo) | Serviço com balanceador externo L4 dedicado, restringindo origens permitidas | Rede privada/VPN se o cliente é conhecido |
| Poucos serviços e equipe única | Entrada simples, configuração única versionada | Separar papéis (plataforma × rotas) quando houver muitos times |
| Várias equipes editando a mesma borda | API de roteamento por papéis, rotas delegadas por equipe | Revisão obrigatória e modelos padronizados se a plataforma só tem a API congelada |
| Origem pode abrir conexões de saída e não precisa de endereço público | Túnel de saída da origem para a borda | Autenticação mútua + lista de endereços |
| Várias origens, muitos certificados a gerir | Segredo em cabeçalho + lista de endereços, com rotação automatizada | Autenticação mútua com autoridade certificadora interna automatizada |
| Precisa do endereço real do cliente na aplicação | Política que mantém tráfego local ao nó, ou protocolo de proxy | Cabeçalho encaminhado de salto confiável |
| Serviço só interno | Endereço virtual interno, sem exposição | Exposição só se houver cliente externo real |
| Limite depende de identidade, plano ou recurso | Aplicação (ou [gateway de API](./24-gateway-de-api.md)) | Borda, se for limite bruto por endereço/conexão |
| Precisa trocar certificado ou regra com frequência | Automatizar emissão e renovação, configuração dinâmica sem reinício | Janela de mudança com validação prévia |
| Tráfego tem rajadas e a borda é gargalo | Escalar réplicas da borda horizontalmente e separar frotas por criticidade | Limites e descarte controlado de carga |

> Nota (posição minoritária): parte da literatura trata o balanceador L7 compartilhado como destino único para todo HTTP. A prática em grande escala separa frotas L4 (sem estado, muito rápidas) na frente de frotas L7 (com estado de roteamento), e algumas equipes preferem uma borda por domínio de negócio para limitar o raio de impacto, ao custo de mais componentes a operar. Adote a separação por criticidade quando um incidente na borda comum for inaceitável.

> Nota (posição minoritária): conexão de saída da origem (sem endereço público) é a mais forte contra contorno da borda, mas cria dependência operacional do agente de túnel e do provedor da borda; muitas equipes aceitam a combinação mais simples de lista de endereços + autenticação mútua.

## Checklist

**Ao planejar**

- [ ] Mapeei o caminho completo cliente → resolução de nome → distribuição → balanceador → controlador → serviço → instância e o dono de cada camada.
- [ ] Defini domínio, certificado e quem renova.
- [ ] Escolhi o modo de exposição por protocolo e número de serviços (L7 compartilhado × L4 dedicado).
- [ ] Defini como a origem prova que só aceita tráfego da borda e como essa prova é rotacionada.
- [ ] Defini limites de tamanho, tempo, conexões e taxa bruta na borda, e o que fica na aplicação.
- [ ] Decidi onde termina a criptografia e como é protegido o trecho seguinte.
- [ ] Planejei réplicas em domínios de falha distintos e capacidade com folga.
- [ ] Planejei o fluxo de mudança da configuração (versionada, validada, em estágios) e quem edita o quê.
- [ ] Decidi como o endereço original do cliente chega à aplicação.

**Ao revisar**

- [ ] Alcançar o endereço da origem diretamente (sem passar pela borda) é recusado.
- [ ] Nenhum registro de nome público revela o endereço real da origem.
- [ ] Todo serviço exposto tem dono, domínio e limites explícitos; nada exposto "por acaso" por porta de nó aberta.
- [ ] Nenhum balanceador por serviço sem justificativa.
- [ ] Verificações de saúde da borda refletem a prontidão das réplicas, sem dependência compartilhada por elas; o desligamento drena conexões.
- [ ] Cabeçalho de endereço do cliente é sobrescrito na primeira entrada.
- [ ] Regras de roteamento não dependem de comportamento específico de implementação.
- [ ] Há teste de falha: perder uma réplica ou domínio de falha da borda não derruba o serviço.
- [ ] A configuração da borda tem histórico, revisão e reversão rápida.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Origem responde em endereço público a quem pula a borda | Aplicar técnica de prova de passagem; fechar entrada pública; rotacionar endereço |
| Uma porta de nó aberta por serviço como "exposição" | Usar ponto L7 compartilhado ou balanceador gerenciado; fechar portas dos nós |
| Um balanceador externo por serviço HTTP | Consolidar em ponto L7 por domínio/caminho |
| Um único arquivo de configuração da borda editado por todos os times | Separar papéis; rotas por equipe; revisão e validação automatizadas |
| Anotações proprietárias espalhadas para comportamento básico | Migrar para API portável de roteamento; documentar o que não porta |
| Certificado do domínio expirando e renovado à mão | Emissão e renovação automáticas, alerta de expiração |
| Trecho borda→origem em texto claro por rede compartilhada | Recifrar com validação de identidade |
| Logs da aplicação só mostram o endereço do balanceador | Preservar endereço original (protocolo de proxy ou cabeçalho confiável) |
| Cabeçalho de endereço do cliente aceito de qualquer origem | Sobrescrever na primeira entrada; confiar só em saltos conhecidos |
| Limites de tamanho e tempo ausentes ("o padrão deve bastar") | Definir explicitamente; testar com clientes lentos e corpos grandes |
| Regras por IP na borda que a aplicação duplica | Escolher um dono para cada limite; documentar |
| Borda com réplicas todas na mesma zona | Distribuir por domínios de falha; testar a perda de um |
| Mudança de rota derruba tráfego em produção | Validar antes, aplicar em estágios, reversão automatizada |
| Lógica de negócio dentro de regras da borda | Mover para a aplicação ou gateway de API |
| Remoção de réplica só por mudança de DNS | Remover do balanceador; DNS só para mudança grossa e planejada |

## Exemplo agnóstico

Pseudoconfiguração declarativa de uma borda HTTP com duas rotas, terminação de criptografia, origem protegida e limites.

```
ponto_de_entrada "publico":
  escuta: porta 443, protocolo HTTPS
  certificado: dominio "*.exemplo.com" (renovação automática)
  limites:
    max_cabecalho: 16 KiB
    max_corpo: 10 MiB
    timeout_leitura: 15 s
    timeout_inatividade: 60 s
    conexoes_por_origem: 100
  redireciona_http_para_https: true
  endereco_cliente: sobrescrever_cabecalho_encaminhado   # primeira entrada

rota "api":
  ponto_de_entrada: "publico"
  host: "api.exemplo.com"
  regras:
    - caminho prefixo "/pedidos"   -> servico "pedidos"  porta 8080
    - caminho prefixo "/clientes"  -> servico "clientes" porta 8080
  trecho_para_origem:
    cifrado: true
    valida_identidade_da_origem: true
    apresenta_certificado_de_cliente: "borda-para-origem"   # autenticação mútua

servico "pedidos" (interno):
  exposicao: so_interno                 # nunca exposto diretamente
  aceita_de: [ ponto_de_entrada "publico" ]   # lista de origens permitidas
  verificacao_prontidao: GET /pronto
  drena_conexoes_ao_desligar: 30 s

borda (réplicas):
  replicas: 3
  dominios_de_falha: [ zona-a, zona-b, zona-c ]
  config: versionada, validada_antes_de_aplicar, promovida_em_estagios
```

Fluxo de uma requisição:

```
cliente -> resolve "api.exemplo.com"  (endereço da borda)
        -> distribuição/proteção volumétrica
        -> balanceador L4 (endereço virtual, hash consistente)
        -> réplica de proxy L7 (termina TLS, aplica limites, escolhe rota)
        -> servico "pedidos" -> instância
origem recusa qualquer conexão que não venha com o certificado da borda
```

## Referências

**Livros**

- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 19 "Load Balancing at the Frontend" — https://sre.google/sre-book/load-balancing-frontend/ — embasa: camadas de entrada (nome + endereço virtual + balanceador de rede), limites do DNS, hash consistente, encapsulamento.
- Betsy Beyer et al. (org.), *Site Reliability Engineering*, cap. 20 "Load Balancing in the Datacenter" — https://sre.google/sre-book/load-balancing-datacenter/ — embasa: relação entre proxy reverso da borda e balanceamento interno, estado de drenagem, subconjuntos de conexão.
- Josh Rosso et al., *Production Kubernetes*; James Strong e Vallery Lancey, *Networking and Kubernetes*; Bilgin Ibryam e Roland Huß, *Kubernetes Patterns* — (não aberto: citado por conhecimento consolidado; capítulos sobre ingress e service routing) — embasa: modos de exposição e papel do controlador de entrada, confirmados na documentação oficial listada abaixo.

**Artigos/papers**

- Eisenbud et al., "Maglev: A Fast and Reliable Software Network Load Balancer" (NSDI 2016) — https://research.google/pubs/maglev-a-fast-and-reliable-software-network-load-balancer/ — embasa: balanceador L4 em software, ECMP nos roteadores, hash consistente e rastreamento de conexões (somente a página do resumo foi aberta).

**Blogs**

- (nenhum aberto: a tentativa de abrir o blog de engenharia de uma empresa de streaming retornou HTTP 403).

**Sites/guias de referência**

- Documentação do Kubernetes, "Ingress" — https://kubernetes.io/docs/concepts/services-networking/ingress/ — embasa: controlador de entrada, regras de host e caminho, limitações, congelamento da API em favor da API de roteamento.
- Documentação do Kubernetes, "Service" — https://kubernetes.io/docs/concepts/services-networking/service/ — embasa: modos de exposição (interno, porta de nó, balanceador, alias) e política de tráfego local para preservar o endereço do cliente (resumo parcial da página; conteúdo além dos primeiros 100 mil caracteres não lido).
- Projeto Gateway API, documentação — https://gateway-api.sigs.k8s.io/docs/ — embasa: modelo por papéis (classe, ponto de entrada, rotas), norte-sul versus leste-oeste.
- Cloudflare, "Protect your origin server" — https://developers.cloudflare.com/fundamentals/security/protect-your-origin-server/ — embasa: técnicas de proteção da origem (lista de endereços, autenticação mútua, túnel de saída, segredo em cabeçalho), registros que vazam a origem, rotação do endereço.
