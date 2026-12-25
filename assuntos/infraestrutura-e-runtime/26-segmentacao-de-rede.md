---
assunto: infraestrutura-e-runtime
topico: segmentacao-de-rede
resumo: "Como dividir a rede em segmentos, aplicar negação por padrão, escolher entre perímetro e microssegmentação por identidade da carga, planejar endereços sem sobreposição e auditar as regras."
quando_ler: "ao desenhar a topologia de rede de um ambiente novo, ao decidir o que fica em sub-rede pública, ao introduzir política de rede entre cargas ou ao reservar faixas de endereços."
relacionados: [infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/25-malha-de-servicos, infraestrutura-e-runtime/27-conectividade-privada-e-trafego-de-saida, infraestrutura-e-runtime/15-infraestrutura-como-codigo, infraestrutura-e-runtime/17-organizacao-de-recursos-na-nuvem, seguranca-por-design, identidade-e-acesso, multi-tenancy]
---
# Segmentação de rede

## Conceitos

**Segmentação** é limitar quem alcança o quê na rede. O objetivo é reduzir o raio de impacto: se uma carga for comprometida, o invasor só alcança o que as regras permitem a partir dela. Segmentação não substitui autenticação nem autorização; é uma camada que falha de forma independente delas.

**Unidades do modelo**

- **Rede virtual isolada**: domínio de endereçamento e roteamento privado. Nada entra ou sai sem rota e regra explícitas.
- **Sub-rede**: fatia de endereços da rede virtual, associada a uma tabela de rotas. A distinção pública/privada é determinada pela rota: sub-rede **pública** tem rota para o ponto de entrada da internet e cargas com endereço público; sub-rede **privada** não tem rota de entrada a partir da internet.
- **Camada (tier) e zona**: agrupamento lógico por função e sensibilidade (borda, aplicação, dados, gestão). Cada camada costuma ter sua sub-rede e suas regras.
- **Filtro sem estado**: avalia cada pacote isoladamente, exige regra para ida e volta, costuma ficar na fronteira da sub-rede. **Filtro com estado**: lembra a conexão iniciada e aceita a resposta automaticamente, costuma ficar na interface da carga.
- **Negação por padrão (default deny)**: nenhum fluxo existe sem regra de permissão. Regras de permissão são aditivas (a união do que cada uma permite) na maioria das implementações de política de rede por carga.
- **Microssegmentação**: regras por carga ou grupo de cargas, expressas por rótulos e não por endereços, aplicadas junto da carga (leste-oeste), e não só na fronteira (norte-sul).

**Perímetro versus identidade**

- No modelo de **perímetro**, confia-se em quem está dentro da fronteira; o endereço de origem funciona como credencial. Uma vez violado o perímetro, o invasor circula livremente.
- No modelo de **identidade da carga** (rede de confiança zero), a localização na rede não concede confiança. Cada requisição é autenticada e autorizada pela identidade do chamador, e a rede é tratada como hostil. Regras de rede passam a ser defesa em profundidade, não a única barreira.
- Na prática os dois coexistem: segmentos grossos por perímetro (camadas, zonas) mais política fina por carga, e identidade criptográfica entre serviços tratada em [malha de serviços](./25-malha-de-servicos.md) e em [identidade e acesso](../identidade-e-acesso/).

**Planejamento de endereços**: a rede virtual recebe um bloco de endereços privados; sub-redes dividem esse bloco. Blocos de redes que um dia serão interligadas (outras redes virtuais, contas, ambientes locais, parceiros) **não podem se sobrepor**, e um bloco já alocado em geral não pode ser redimensionado. O erro de planejamento é caro e quase irreversível: exige recriar a rede.

**Plano de gestão versus plano de dados**: o tráfego administrativo (acesso de operadores, automação, coleta de telemetria, atualização) trafega por caminho, sub-rede e regras separados do tráfego de produção. Quem alcança o plano de dados não deve alcançar a gestão.

## Regras

1. **DEVE** aplicar negação por padrão em todas as fronteiras de segmento: entrada e saída, nas camadas de sub-rede e de carga. Porque: sem isso, qualquer carga nova nasce alcançável e alcançando tudo.
2. **DEVE** colocar em sub-rede privada tudo que não precisa ser iniciado pela internet: aplicação, dados, filas, cargas de processamento. Porque: remove a rota de entrada e reduz a superfície a pontos controlados.
3. **DEVE** deixar em sub-rede pública apenas os componentes de entrada (balanceador, proxy reverso, borda) e, se estritamente necessário, um ponto de saída compartilhado. Ver [entrada de tráfego e borda](./22-entrada-de-trafego-e-borda.md). Porque: cada recurso com endereço público é um alvo direto.
4. **DEVE** separar no mínimo as camadas: borda, aplicação, dados e gestão, com regras de fluxo unidirecional entre camadas adjacentes (borda → aplicação → dados). Porque: impede salto direto da borda aos dados.
5. **DEVE** expressar regras por referência a grupos de cargas (rótulos, grupos de regras), não por endereços individuais, sempre que a plataforma permitir. Porque: endereços mudam a cada reagendamento; regras por endereço envelhecem e viram permissivas.
6. **DEVE** restringir cada regra de permissão a origem, destino, protocolo e porta específicos. Porque: "qualquer origem, qualquer porta" anula a segmentação.
7. **DEVE** planejar blocos de endereços únicos em toda a organização antes de criar a primeira rede, com um registro central de alocações. Porque: interligação futura exige blocos disjuntos e o bloco original raramente pode ser trocado.
8. **DEVE** reservar espaço para crescimento: blocos maiores que a necessidade atual, sub-redes por zona de disponibilidade, folga para ambientes novos. Porque: esgotar endereços de uma sub-rede trava escalonamento horizontal.
9. **DEVE** isolar o plano de gestão em sub-rede e regras próprias, com acesso por caminho autenticado, e nunca por portas de administração abertas à internet. Porque: gestão exposta é a rota mais comum de comprometimento total.
10. **DEVE** definir as regras como código versionado e aplicá-las por pipeline ([infraestrutura como código](./15-infraestrutura-como-codigo.md)). Porque: regras alteradas à mão divergem da intenção e não deixam trilha.
11. **DEVE** validar continuamente que as regras em vigor correspondem à intenção: testes de alcançabilidade positivos e negativos, detecção de desvio e revisão periódica. Porque: regra que ninguém testa acumula exceções.
12. **DEVERIA** adotar microssegmentação por política de rede entre cargas quando houver dados sensíveis, múltiplas equipes na mesma plataforma ou requisito de contenção de movimento lateral. Porque: segmentação só por sub-rede deixa todas as cargas de uma camada confiando umas nas outras.
13. **DEVERIA** introduzir negação por padrão em modo de observação primeiro (registrar o que seria bloqueado), depois aplicar por segmento. Porque: evita paralisar a entrega por dependências desconhecidas.
14. **DEVERIA** permitir sempre, por regra mínima própria, o tráfego de infraestrutura indispensável (resolução de nomes, verificações de saúde, telemetria) em vez de abrir a saída inteira. Porque: política de saída negada por completo quebra silenciosamente a resolução de nomes.
15. **DEVERIA** registrar (log de fluxo) as conexões negadas e permitidas em fronteiras críticas, com retenção definida. Porque: sem registro não há como derivar regras mínimas nem investigar incidente.
16. **DEVERIA** tratar identidade da carga como controle primário e regras de rede como segunda barreira em arquiteturas de confiança zero. Porque: endereço é credencial fraca; identidade criptográfica sobrevive a reagendamento e a mudança de topologia.
17. **EVITAR** regras com estado ou sem estado misturadas sem critério: usar sem estado só onde há necessidade de controle determinístico por pacote e lembrar de permitir o retorno. Porque: ao esquecer a regra de retorno a conexão falha de forma intermitente e difícil de diagnosticar.
18. **EVITAR** blocos de endereços padrão da plataforma ou faixas comuns em redes domésticas e de parceiros. Porque: colidem na primeira interligação.
19. **EVITAR** sub-redes grandes e planas com todas as camadas misturadas. Porque: regras de camada deixam de ter onde se apoiar.
20. **EVITAR** exceções temporárias sem dono e sem prazo. Porque: viram permanentes e deixam de aparecer em revisão.
21. **EVITAR** tratar a política de rede como controle de aplicação (domínios, métodos, caminhos). Porque: ela opera em endereço, protocolo e porta; filtragem por camada de aplicação pertence a proxy, gateway ou malha.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Componente recebe tráfego iniciado pela internet | Sub-rede pública, atrás de balanceador/proxy, com somente as portas de entrada | Sub-rede privada |
| Carga só inicia conexões de saída para a internet | Sub-rede privada com ponto de saída compartilhado ([tópico 27](./27-conectividade-privada-e-trafego-de-saida.md)) | Sem saída: bloquear |
| Ambiente pequeno, poucas equipes, poucas cargas | Segmentação por camada (sub-rede + regras com estado por grupo) | Adicionar microssegmentação por carga |
| Cargas de equipes ou sensibilidades diferentes dividem a mesma plataforma de orquestração | Política de rede por carga com negação por padrão por espaço de nomes/grupo | Segmentação por camada basta |
| Existe requisito de conter movimento lateral após comprometimento | Microssegmentação + identidade da carga entre serviços | Perímetro + monitoramento |
| Plataforma de orquestração sem implementação de política de rede | Habilitar o componente de rede que a aplica antes de escrever políticas | Não escrever políticas: não têm efeito |
| Fluxo exige filtrar por nome de domínio, método ou caminho | Proxy de saída, gateway ou malha ([tópico 25](./25-malha-de-servicos.md)) | Regra de rede por endereço e porta |
| Rede será interligada a outras (redes virtuais, ambiente local, parceiros) | Alocar blocos únicos no registro central desde o início | Renumerar (recriar a rede) |
| Muitas redes e contas | Dividir um bloco-mãe por conta/ambiente/região com tamanho uniforme | Alocação ad hoc: gera colisão |
| Introduzir negação por padrão em sistema existente | Observar, mapear fluxos, aplicar por segmento, começar por dados e gestão | Aplicar globalmente de uma vez |
| Equipe precisa acessar gestão | Caminho autenticado dedicado (ponto de acesso intermediário com identidade) | Nunca abrir portas de administração à internet |
| Isolamento exigido entre clientes de um produto | Ver [multi-tenancy](../multi-tenancy/) | Esta segmentação trata cargas da mesma organização |

> Nota (posição minoritária): parte da literatura de confiança zero sustenta que a segmentação por sub-rede e perímetro é obsoleta e que a rede interna deve ser tratada como pública, dispensando regras de rede finas em favor de identidade e criptografia. A posição dominante em guias de arquitetura em nuvem, e adotada aqui, é manter ambas: camadas e política de rede como contenção, identidade como controle primário.

> Nota (posição minoritária): o ideal "uma sub-rede por carga" é descrito por alguns como excessivo. Adotar o agrupamento por camada e por zona e deixar a granularidade fina à política por rótulo.

## Checklist

**Ao planejar**

- [ ] Existe registro central de blocos de endereços; o bloco da nova rede é disjunto de todos os outros e dos ambientes que serão interligados.
- [ ] O bloco comporta o crescimento previsto com folga, dividido por zona de disponibilidade e camada.
- [ ] Camadas definidas (borda, aplicação, dados, gestão) com a matriz de fluxos permitidos entre elas.
- [ ] Lista dos únicos componentes em sub-rede pública, com justificativa.
- [ ] Plano de gestão em sub-rede e caminho de acesso próprios.
- [ ] Negação por padrão decidida para entrada e saída; fluxos de infraestrutura indispensáveis mapeados.
- [ ] Decisão registrada: perímetro apenas, ou perímetro + microssegmentação, com o critério usado.
- [ ] Regras definidas como código, com dono e revisão.
- [ ] Estratégia de adoção em modo de observação antes do bloqueio.

**Ao revisar**

- [ ] Nenhuma regra de permissão com origem "qualquer endereço" em camadas internas; nenhuma porta de administração aberta à internet.
- [ ] Nenhuma carga de dados ou de aplicação em sub-rede com rota de entrada da internet.
- [ ] Regras de retorno presentes onde o filtro é sem estado.
- [ ] Testes positivos (fluxo permitido funciona) e negativos (fluxo proibido falha) executam no pipeline.
- [ ] Exceções têm dono e data de expiração; nenhuma sem prazo.
- [ ] Logs de fluxo ativos em fronteiras críticas; regras sem tráfego observado são candidatas a remoção.
- [ ] O componente que aplica política de rede está ativo e a política tem efeito comprovado por teste de bloqueio real.
- [ ] Estado real da rede coincide com o código (detecção de desvio sem diferenças).

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Rede plana: toda carga alcança toda carga | Dividir em camadas, aplicar negação por padrão e liberar fluxos por matriz |
| Banco de dados com endereço público "só para depurar" | Sub-rede privada; acesso por caminho de gestão autenticado e temporário |
| Regras por endereço IP individual de cargas efêmeras | Regras por grupo ou rótulo |
| Regra "permitir tudo" criada para destravar entrega e nunca removida | Exceção com dono e prazo; revisão periódica; teste negativo no pipeline |
| Políticas de rede escritas, mas sem componente que as aplique | Verificar o componente e provar o bloqueio com teste |
| Negação total de saída aplicada sem permitir resolução de nomes | Permitir o mínimo de infraestrutura explicitamente |
| Dois ambientes com o mesmo bloco `10.0.0.0/16`, interligação impossível | Plano de endereçamento único; renumerar o ambiente menos crítico |
| Sub-rede esgotada, escalonamento falha por falta de endereços | Blocos secundários, sub-redes maiores, folga por zona desde o início |
| Plano de gestão e dados na mesma sub-rede e mesmas regras | Separar redes e caminhos de acesso |
| "Está na rede interna, então é confiável" em código de autorização | Autenticar por identidade da carga; rede como segunda barreira |
| Regras alteradas pelo console, sem código | Fonte de verdade em código; detectar e reverter desvio |
| Resposta de conexão bloqueada de forma intermitente | Conferir filtro sem estado sem regra de retorno e ajustar |

## Exemplo agnóstico

Esquema de endereçamento e regras (pseudocódigo neutro).

```
# Registro central de blocos (organização)
10.0.0.0/12   -> produção       (sub-blocos de /16 por região)
10.16.0.0/12  -> não produção
10.32.0.0/12  -> gestão e compartilhado
10.48.0.0/12  -> reserva (ambiente local, parceiros: alocar aqui)

# Rede virtual prod-região-A: 10.0.0.0/16 (reserva de crescimento: 10.1.0.0/16)
sub-rede borda     zona1 10.0.0.0/24   zona2 10.0.1.0/24   rota: entrada da internet
sub-rede aplicação zona1 10.0.8.0/22   zona2 10.0.12.0/22  rota: saída compartilhada
sub-rede dados     zona1 10.0.32.0/24  zona2 10.0.33.0/24  rota: somente local
sub-rede gestão    zona1 10.0.40.0/26  zona2 10.0.40.64/26 rota: somente local

# Regras (negação por padrão em entrada e saída; as demais são permissões)
grupo borda      : entrada  de internet porta 443
                   saída    para grupo aplicação porta 8080
grupo aplicação  : entrada  de grupo borda e de grupo aplicação porta 8080
                   entrada  de grupo gestão portas administrativas
                   saída    para grupo aplicação porta 8080
                   saída    para grupo dados porta 5432
                   saída    para serviço de nomes porta 53 (UDP e TCP)
grupo dados      : entrada  de grupo aplicação porta 5432
                   entrada  de grupo gestão portas administrativas
                   saída    nenhuma
grupo gestão     : entrada  apenas do ponto de acesso autenticado
                   saída    para grupos aplicação e dados portas administrativas

# Política por carga (microssegmentação) dentro do grupo aplicação
política negar-tudo   : seleciona todas as cargas do espaço, sem regras de entrada/saída
política infraestrutura-minima : seleciona todas as cargas do espaço
                        entrada das verificações de saúde da plataforma
                        saída  para serviço de nomes porta 53 (UDP e TCP)
política gateway      : seleciona carga=gateway
                        entrada de grupo borda porta 8080
                        saída  para carga=pedidos porta 8080
política pedidos      : seleciona carga=pedidos
                        entrada de carga=gateway porta 8080
                        saída  para carga=catalogo porta 8080
                        saída  para grupo dados porta 5432
política catalogo     : seleciona carga=catalogo
                        entrada de carga=pedidos porta 8080
                        saída  para grupo dados porta 5432

# Testes de intenção (pipeline)
espera permitido : borda -> aplicação-gateway:8080
espera permitido : aplicação-pedidos -> serviço de nomes:53
espera permitido : aplicação-pedidos -> aplicação-catalogo:8080
espera permitido : aplicação-pedidos -> dados:5432
espera negado    : borda -> dados:5432
espera negado    : aplicação-pedidos -> aplicação-pagamentos:qualquer
espera negado    : internet -> gestão:qualquer
```

## Referências

**Livros**

- Evan Gilman e Doug Barth, *Zero Trust Networks: Building Secure Systems in Untrusted Networks*, caps. 1–3 (modelo de confiança, perímetro versus zero trust, rede como hostil) — https://www.google.com/books/feeds/volumes?q=isbn:9781491962190 (apenas metadados e descrição; texto não visualizável) (não aberto: citado por conhecimento consolidado; as regras sobre perímetro e confiança são confirmadas pelo NIST SP 800-207 e pelo artigo BeyondCorp abaixo) — embasa: perímetro versus identidade, rede tratada como hostil.

**Artigos/papers**

- NIST, *Zero Trust Architecture*, SP 800-207 (resumo oficial) — https://csrc.nist.gov/pubs/sp/800/207/final — embasa: ausência de confiança implícita por localização, autenticação por recurso, proteção centrada em recursos e não em segmentos de rede.
- Rory Ward e Betsy Beyer, *BeyondCorp: A New Approach to Enterprise Security*, ;login:, 2014 (resumo) — https://research.google/pubs/beyondcorp-a-new-approach-to-enterprise-security/ — embasa: crítica ao perímetro (violado o perímetro, o invasor circula na intranet privilegiada).

**Blogs**

- Google Cloud, *BeyondProd* — https://docs.cloud.google.com/docs/security/beyondprod — embasa: confiança entre serviços por identidade e procedência, sem confiança mútua implícita; contenção do alcance de um invasor.

**Sites/guias de referência**

- Kubernetes, *Network Policies* — https://kubernetes.io/docs/concepts/services-networking/network-policies/ — embasa: política de rede por carga, isolamento de entrada e saída, negação por padrão, regras aditivas, exigência de componente que as aplique, escopo em camadas 3 e 4.
- AWS Well-Architected Framework, pilar de segurança, *Protecting networks* — https://docs.aws.amazon.com/wellarchitected/latest/security-pillar/protecting-networks.html — embasa: criação de camadas, controle de fluxo entre camadas, inspeção e automação da proteção de rede; zero trust com componentes discretos.
- AWS, *VPC CIDR blocks* — https://docs.aws.amazon.com/vpc/latest/userguide/vpc-cidr-blocks.html — embasa: blocos privados, impossibilidade de redimensionar bloco existente, exigência de blocos não sobrepostos para interligação, cuidado com faixas padrão.
- CISA, *Zero Trust Maturity Model* — https://www.cisa.gov/zero-trust-maturity-model — embasa: estágios de maturidade por pilar (a página aberta não detalha o pilar de redes; usado apenas como contexto).
