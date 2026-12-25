---
assunto: seguranca-por-design
topico: ssrf-e-controle-de-saida
resumo: "Como impedir que o servidor seja usado como ponte para redes internas e serviços de metadados: destino fixo, resolução e conexão ao mesmo endereço validado, proxy de saída dedicado e tráfego de saída negado por padrão."
quando_ler: "ao projetar qualquer funcionalidade em que o servidor busca uma URL ou host informado pelo usuário (pré-visualização de links, importação por URL, chamadas de retorno, imagens remotas, feeds), ao desenhar a política de saída de rede, ou ao revisar um cliente HTTP do servidor"
relacionados: [seguranca-por-design/01-principios-de-design-seguro, seguranca-por-design/02-modelagem-de-ameacas, seguranca-por-design/03-owasp-top-ten-e-catalogos-de-riscos, seguranca-por-design/04-validacao-como-defesa-e-injecao, seguranca-por-design/05-seguranca-no-navegador, seguranca-por-design/07-seguranca-de-uploads, seguranca-por-design/11-menor-privilegio-e-isolamento, seguranca-por-design/16-trilha-de-auditoria-e-deteccao, apis-e-contratos, infraestrutura-e-runtime, integracao-e-legado]
---
# Requisições forjadas pelo servidor e controle de tráfego de saída

## Conceitos

**Requisição forjada pelo servidor (SSRF)**: o atacante fornece (direta ou indiretamente) um destino e o servidor, com a rede e as credenciais dele, faz a requisição. O servidor vira um proxy confiável dentro do perímetro. O alvo não precisa ser acessível ao atacante, apenas ao servidor.

**O que ela alcança**

- O próprio host (loopback): painéis administrativos e portas de gestão que confiam em "origem local".
- Serviços internos em endereços privados: consoles, bancos, caches, filas, APIs internas sem autenticação por assumirem rede confiável.
- Serviço de metadados do ambiente de execução, em endereço link-local fixo: devolve credenciais temporárias da identidade da máquina, que escalam um SSRF para comprometimento da conta de nuvem.
- Arquivos locais e outros protocolos, se o cliente aceitar esquemas além de HTTP(S): `file`, protocolos de texto de caches, filas e correio permitem enviar bytes arbitrários a serviços não HTTP (contrabando de protocolo).
- Varredura de portas e hosts internos, inferida por resposta ou por tempo de conexão.

**Variantes**

- **Direta (com leitura)**: o corpo da resposta volta ao atacante.
- **Cega**: a resposta não volta. Ainda permite varredura, acionamento de endpoints internos que mudam estado (GET com efeito colateral), e exploração de falhas do próprio cliente HTTP ou de serviços internos vulneráveis. Detecta-se por canal externo (o alvo é um servidor do atacante que registra a conexão). Uma consulta DNS sem a conexão HTTP seguinte costuma indicar que um filtro de saída bloqueou a conexão.
- **Superfície escondida**: URLs parciais (o servidor monta a URL a partir de host ou caminho), URLs dentro de formatos de dados (referências externas em XML, SVG, PDF, planilhas, HTML renderizado), cabeçalhos refletidos (analytics que visita o `Referer`), importadores de feeds e calendários.

**Por que validar a URL antes de conectar não basta**

1. **Divergência entre quem valida e quem conecta.** O validador interpreta a string com uma biblioteca, o cliente HTTP com outra. Credenciais embutidas (`@`), fragmento (`#`), barra invertida, caracteres Unicode normalizados, codificação percentual dupla, formas alternativas de IP (decimal, octal, hexadecimal, abreviadas) fazem os dois discordarem sobre qual é o host. A string aprovada aponta para um host, a conexão vai para outro.
2. **Intervalo entre checagem e uso (TOCTOU) na resolução de nomes.** O validador resolve o nome e vê um IP público. O cliente resolve de novo e recebe um IP interno. A religação de DNS (rebinding) explora isto: resposta com TTL mínimo, primeira consulta pública, segunda interna. Também há respostas com vários endereços, um seguro e um interno.
3. **Redirecionamentos.** O destino validado responde com redirecionamento para um endereço interno, ou um domínio permitido tem um redirecionador aberto. O cliente segue e a validação nunca vê o destino final.
4. **Esquemas e portas inesperados.** Validar só o host deixa passar `file`, protocolos de texto e portas de serviços internos.
5. **Listas de bloqueio incompletas.** Endereços IPv4 mapeados em IPv6 e prefixos de tradução NAT64 reapresentam um IPv4 proibido sob outra forma. Um nome de domínio controlado pelo atacante pode resolver para loopback.
6. **Injeção no alvo da requisição.** Clientes que não rejeitam CR/LF no alvo permitem injetar comandos em protocolos de texto.

Conclusão de modelo mental: a única decisão confiável é tomada sobre o **endereço IP efetivamente usado na conexão**, no momento da conexão, em cada salto, e reforçada por uma camada de rede que não depende do código da aplicação.

**Controle de saída (egress)**: política de rede que define para onde cada carga de trabalho pode iniciar conexões. Negado por padrão, liberando só o necessário. Mesmo uma aplicação com falha de SSRF não alcança o que a rede não roteia. É a defesa em profundidade que sobrevive a bugs de validação.

**Proxy de saída dedicado**: componente único, em rede isolada, por onde passa todo tráfego de saída para destinos externos. Aplica lista de permissão por identidade do chamador, resolve DNS, recusa endereços não públicos, registra e limita. Centraliza a política em um ponto verificável em vez de espalhá-la em cada cliente HTTP.

## Regras

1. **DEVE** tratar toda URL, host, porta ou nome de recurso vindo do usuário (inclusive indiretamente, via dados importados, configuração de tenant e cabeçalhos) como destino não confiável. Porque: o ponto de entrada do SSRF raramente é um campo chamado "url".
2. **DEVE** preferir não aceitar URL completa. Se só o host (ou um identificador) for necessário, receba só isso e monte a requisição com esquema, porta e caminho fixos pelo servidor. Porque: remove a superfície de parsing e o controle do esquema.
3. **DEVE** usar lista de permissão de destinos (host e porta, ou identificador que mapeia para destino cadastrado) sempre que o conjunto de destinos for conhecido. Porque: lista de bloqueio é contornável por codificação, DNS e redirecionamento.
4. **DEVE** restringir esquemas a HTTP e HTTPS (ou ao mínimo necessário) e portas a um conjunto explícito (tipicamente 80 e 443). Porque: esquemas e portas alternativos permitem contrabando de protocolo e acesso a serviços internos.
5. **DEVE** desabilitar o seguimento automático de redirecionamentos no cliente HTTP do servidor. Se o produto exigir, seguir manualmente, com limite pequeno de saltos, aplicando a política completa (esquema, porta, resolução, IP) a cada salto. Porque: redirecionamento ignora a validação feita sobre a URL inicial.
6. **DEVE** resolver o nome uma única vez, validar **todos** os endereços retornados, e conectar apenas a endereço validado (fixar o endereço), mantendo o nome original para o cabeçalho de host, indicação de nome no TLS e verificação do certificado. Rejeitar a requisição se qualquer resposta for proibida. Porque: elimina a religação de DNS e a janela entre checagem e uso.
7. **DEVE** aplicar a checagem de IP no momento da conexão (gancho do conector/dialer após a resolução, ou proxy que resolve), não em uma pré-checagem separada. Aplicar a mesma política a novas tentativas, endereços de reserva e conexões subsequentes. Porque: pré-checagem separada reintroduz o TOCTOU.
8. **DEVE** conectar, na checagem de IP, só a endereço de unicast global e recusar o resto. A ordem importa: (i) extrair o IPv4 embutido em endereço mapeado ou de tradução NAT64 e checar esse IPv4; (ii) recusar o que o registro oficial de endereços de uso especial não marcar como globalmente alcançável: loopback, não especificado, privadas, link-local, ULA, espaço compartilhado `100.64.0.0/10`, documentação, testes, reservadas e túneis de transição; (iii) recusar multicast, que fica fora desse registro. Comparar o valor **analisado**, nunca a string de entrada, e conferir o endereço de metadados do provedor em uso, que nem sempre é link-local. Porque: formas embutidas representam o mesmo endereço proibido (o prefixo público de tradução consta como alcançável no registro), e lista de faixas escrita de memória esquece alguma.
9. **DEVE** usar um único analisador de URL na aplicação: analisar uma vez, extrair componentes e passar adiante os componentes, não a string. Rejeitar a URL se componentes divergirem entre analisadores em uso. Porque: a divergência entre analisador e cliente é a raiz dos desvios por sintaxe.
10. **DEVE** rejeitar CR, LF e caracteres de controle em qualquer parte que componha a requisição. Porque: impede injeção de protocolo e de cabeçalhos.
11. **DEVE** operar saída de rede **negada por padrão** para cargas que processam entrada do usuário, liberando explicitamente destinos e portas. Porque: bloqueia a exploração mesmo com bug na aplicação.
12. **DEVE** isolar funcionalidades que buscam URLs arbitrárias (pré-visualização, importação, renderização remota) em um componente próprio, em rede segregada sem rota para redes internas, sem credenciais de plataforma e sem acesso a segredos. Porque: limita o raio de impacto quando a defesa de aplicação falhar.
13. **DEVE** proteger o serviço de metadados do ambiente: exigir o modo com sessão e token (desativando o modo sem sessão), limitar saltos de rede da resposta ao mínimo, negar acesso ao endereço de metadados para cargas que não precisam dele, e dar à identidade da máquina o mínimo de permissões. Porque: o modo com sessão exige uma requisição de criação e um cabeçalho que a maioria dos SSRF simples não consegue produzir. Reduz, mas não elimina o risco.
14. **DEVE** não devolver respostas cruas do destino ao usuário. Devolver apenas campos extraídos e tipados, com limite de tamanho, tempo e tipo de conteúdo. Porque: elimina a variante com leitura e reduz a utilidade da cega.
15. **DEVE** impor limites de tempo de conexão e total, de tamanho de corpo, de descompressão e de concorrência por usuário em toda busca de URL. Porque: sem limites, a funcionalidade vira também vetor de negação de serviço e de varredura.
16. **DEVERIA** padronizar todo tráfego de saída para destinos externos por um proxy de saída dedicado, com lista de permissão por identidade do chamador (autenticação mútua), recusa de endereços não públicos como padrão e registro de cada decisão. Porque: um ponto de política verificável vale mais que N clientes configurados individualmente.
17. **DEVERIA**, quando o cliente usa proxy que resolve o nome, tratar a política do proxy como a única fronteira real: verificar que ele recusa IPs internos, pois a fixação feita no cliente deixa de ter efeito. Porque: o cliente nem vê o IP final.
18. **DEVERIA** registrar e alertar: destinos negados, resolução de domínio permitido para faixa interna, volume incomum de buscas por usuário, falhas de conexão em sequência (sinal de varredura). Porque: SSRF cego é visível sobretudo por padrão de uso.
19. **DEVERIA** exigir prova de legitimidade do destino quando o usuário cadastra um endereço de retorno (por exemplo, desafio com token que o destino deve devolver, ou verificação de propriedade do domínio) antes do primeiro envio real. Porque: confirma que o endereço aceita o tráfego e não é um serviço interno cuja resposta é irrelevante ao atacante.
20. **EVITAR** regex complexa para validar URL ou IP. Porque: é difícil de manter e fácil de contornar. Use bibliotecas de análise e compare valores normalizados.
21. **EVITAR** lista de bloqueio como única defesa. Quando o destino for arbitrário e a lista de permissão impossível (ex.: chamadas de retorno de clientes), usar lista de bloqueio de faixas **como camada** sobre resolução fixada, proxy de saída, segmentação e saída negada por padrão. Porque: é a opção mais fraca e só se justifica combinada.
22. **EVITAR** validar nome de domínio apenas pelo texto (sufixo, prefixo, "contém"). Porque: `dominio-permitido.exemplo.atacante.tld` e variantes com `@` passam em checagens por texto.
23. **EVITAR** resolver DNS durante a validação em um componente e novamente no cliente. Porque: duas resoluções são duas respostas possíveis.
24. **EVITAR** hospedar serviços sensíveis ligados a loopback ou a rede plana no mesmo host que processa entrada externa. Porque: "confiança por origem local" é exatamente o que o SSRF herda.
25. **EVITAR** serviços internos sem autenticação própria justificados por "só a rede interna acessa". Porque: o SSRF faz a requisição de dentro da rede.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| O conjunto de destinos é conhecido (integrações fixas) | Lista de permissão por identificador de destino cadastrado; usuário escolhe o identificador, nunca a URL | Ver linhas seguintes |
| Só o host ou um identificador é necessário | Receber só isso e montar esquema, porta e caminho no servidor | Aceitar URL completa com o pipeline completo de controles |
| O destino é arbitrário e externo (pré-visualização, importação, retorno do cliente) | Componente isolado + proxy de saída + resolução fixada + bloqueio de faixas não públicas + saída negada por padrão | Nunca expor em componente com acesso à rede interna |
| O cliente HTTP segue redirecionamentos por padrão | Desligar; se necessário, seguir manualmente reaplicando política a cada salto | — |
| Existe proxy de saída que resolve o nome | Política de IP e de hostname no proxy; verificar com testes que ele recusa internos | Fixar o IP no próprio cliente (resolução, validação, conexão ao IP validado) |
| O resultado da busca precisa ser exibido | Extrair e devolver campos tipados, limitar tipo, tamanho e tempo | Não devolver nada além de status (reduz a variante com leitura) |
| Há serviço de metadados no ambiente | Modo com sessão obrigatório, saltos mínimos, bloqueio por rede para cargas sem necessidade, identidade mínima | Aceitar o risco só com isolamento de rede total e identidade sem permissões |
| O usuário cadastra endereço de retorno | Verificar propriedade antes do primeiro uso, política de saída e proxy dedicados, e entregar por componente isolado (contrato em [APIs e contratos](../apis-e-contratos/)) | Não aceitar o cadastro |
| Preciso de destino interno por funcionalidade legítima | Destino cadastrado por operador (não pelo usuário), rota explícita e estreita, identidade e autenticação por serviço | Reprojetar para não buscar em nome do usuário |
| O formato de entrada pode referenciar recursos externos (XML, SVG, HTML, documentos) | Desabilitar resolução de entidades e referências externas no analisador; renderizar em componente isolado | Tratar a referência como URL do usuário e passar pelo mesmo pipeline |

> Nota (posição minoritária): parte da prática aceita lista de bloqueio de faixas internas com verificação por prova de legitimidade como mitigação principal quando a lista de permissão é impossível. A posição dominante em catálogos de riscos é preferir lista de permissão e não depender de lista de bloqueio ou regex. Adote lista de bloqueio apenas como camada adicional.

> Nota (posição minoritária): parte das fontes recomenda não resolver DNS na validação, e parte recomenda resolver uma vez e fixar. Ambas visam o mesmo fim (uma só resolução, usada na conexão). O padrão aqui é resolver uma vez e conectar ao IP validado, porque é o que funciona com nomes arbitrários.

## Checklist

**Ao planejar**

- [ ] Inventariar toda funcionalidade que faz o servidor buscar algo: pré-visualização de links, importação por URL, imagens e avatares remotos, chamadas de retorno, feeds e calendários, renderização remota de documentos, conversão de HTML ou PDF, verificação de domínio, integrações configuráveis por tenant.
- [ ] Marcar cada uma na modelagem de ameaças ([Modelagem de ameaças](./02-modelagem-de-ameacas.md)) com a pergunta "quem controla o destino?".
- [ ] Decidir para cada uma: destino fixo cadastrado, host com resto fixo, ou URL arbitrária (e então componente isolado).
- [ ] Definir a política de saída por carga de trabalho: destinos, portas e esquemas permitidos, com negado por padrão.
- [ ] Definir se existe proxy de saída dedicado e quais identidades podem usá-lo.
- [ ] Decidir limites: tempo, tamanho, redirecionamentos, concorrência, taxa por usuário e por tenant.
- [ ] Listar o que a identidade da máquina e do contêiner permite e o que o serviço de metadados expõe.
- [ ] Definir o que é registrado (tentativas negadas, destino final resolvido) e quem recebe alertas.

**Ao revisar**

- [ ] O cliente HTTP do servidor segue redirecionamentos? Se sim, cada salto passa pela política completa?
- [ ] A validação e a conexão usam o mesmo analisador de URL e o mesmo endereço resolvido?
- [ ] A checagem de IP roda no momento da conexão e cobre todos os endereços retornados (IPv4 e IPv6)?
- [ ] Endereços IPv4 mapeados em IPv6, NAT64, formas numéricas alternativas, `localhost` e faixas de uso especial, inclusive `100.64.0.0/10`, estão cobertos por testes?
- [ ] Esquemas e portas estão em lista de permissão?
- [ ] O componente que busca URLs arbitrárias tem rota para redes internas, para o serviço de metadados ou credenciais de plataforma? Deve responder "não".
- [ ] A saída de rede do componente é negada por padrão? Existe teste automatizado que tenta alcançar um destino interno e um destino fora da lista e falha?
- [ ] O serviço de metadados exige sessão e token, com saltos mínimos?
- [ ] A resposta do destino é devolvida crua ao usuário? Há limite de tamanho, tempo e tipo?
- [ ] Analisadores de XML, SVG, HTML e documentos têm resolução de referências externas desligada?
- [ ] Os serviços internos autenticam chamadores, ou confiam na origem de rede?
- [ ] Há alerta para destino negado e para domínio permitido que passou a resolver para endereço interno?

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Função `validarUrl` com regex e lista de nomes proibidos (`localhost`, `127.0.0.1`) | Lista de permissão; analisar com biblioteca; validar o IP resolvido; negar por rede |
| Valida o host resolvendo o nome e depois chama o cliente HTTP com a URL original | Conectar ao IP validado (fixação) ou checar no conector após a resolução |
| Cliente HTTP com redirecionamento automático, ligado a entrada do usuário | Desligar; seguir manualmente reaplicando a política |
| Bloqueia só `127.0.0.1` e a faixa privada mais comum | Aceitar só unicast global, pelo registro de endereços de uso especial, depois de extrair o IPv4 embutido (regra 8) |
| Compara a string de entrada com a lista de bloqueio | Comparar o IP analisado e normalizado |
| Permite qualquer esquema aceito pela biblioteca | Lista de permissão com HTTP e HTTPS |
| Domínio permitido por `termina com` ou `contém` | Comparar host analisado por igualdade exata (ou sufixo com ponto, e só em listas controladas) |
| Pré-visualização de links roda no mesmo processo e rede da API principal | Componente separado, sem credenciais e sem rota interna, atrás de proxy de saída |
| Devolve ao usuário o corpo bruto da página buscada | Extrair campos (título, imagem), limitar tamanho e tipo |
| Importação por URL de arquivos aceita qualquer destino e qualquer tamanho | Pipeline completo, limites, e componente isolado ([Segurança de uploads](./07-seguranca-de-uploads.md)) |
| Chamada de retorno configurável envia para qualquer endereço sem verificação | Verificar propriedade, política de saída, proxy dedicado; contrato de entrega fica fora deste tópico |
| Serviço de metadados acessível em modo sem sessão a todo contêiner | Modo com sessão obrigatório, saltos mínimos, bloqueio de rede por carga |
| Saída de rede liberada para qualquer destino em todos os serviços | Negado por padrão, com liberação explícita por serviço |
| Serviço interno sem autenticação "porque está na rede interna" | Autenticação por serviço; não confiar na origem de rede |
| Proxy de saída configurado, mas o cliente ainda resolve e conecta direto a alguns destinos | Rota de saída só via proxy (nenhuma outra rota); testar o bloqueio direto |
| Logs só registram a URL de entrada | Registrar também o destino resolvido, o resultado da política e a identidade do chamador |
| Tratar a mitigação do serviço de metadados como correção completa do SSRF | Manter o restante das camadas; a mitigação é defesa em profundidade |

## Exemplo agnóstico

Cliente de saída seguro (pseudocódigo). O mesmo desenho vale para um proxy de saída: a lógica de `conectarSeguro` fica no proxy, e o cliente só fala com ele.

```
CONSTANTES
  ESQUEMAS_PERMITIDOS = {"https"}          // "http" só se justificado
  PORTAS_PERMITIDAS   = {443}
  MAX_SALTOS          = 3
  TEMPO_TOTAL         = 5s
  MAX_CORPO           = 1 MiB

REGISTRO_USO_ESPECIAL = copia versionada do registro oficial (IPv4 e IPv6), atualizada por tarefa
METADADOS             = enderecos de metadados do provedor em uso

funcao destino_publico(ip):                                // erro ou forma desconhecida => falso
  se ip e' IPv4 mapeado ou esta em prefixo NAT64 (o publico ou o da propria rede):
    ip = ipv4_embutido(ip)                                 // antes do registro: o prefixo publico consta como alcancavel
  se ip em METADADOS ou ip e' multicast: retornar falso
  bloco = bloco mais especifico de REGISTRO_USO_ESPECIAL que contem ip
  se bloco existe: retornar bloco.globalmente_alcancavel == "sim"   // "nao" e "nao se aplica" recusam
  retornar ip e' unicast global

funcao buscar(entrada_usuario, politica_destinos):
  partes = analisar_url_uma_vez(entrada_usuario)          // um único analisador
  se partes invalida ou contem CR/LF/controle: rejeitar
  se partes.esquema nao em ESQUEMAS_PERMITIDOS: rejeitar
  se partes.porta nao em PORTAS_PERMITIDAS: rejeitar
  se partes.credenciais_embutidas: rejeitar
  se partes.host nao em politica_destinos (igualdade exata): rejeitar

  para salto de 0 ate MAX_SALTOS:
    enderecos = resolver(partes.host)                      // uma resolução por salto
    se enderecos vazio: rejeitar
    para cada ip em enderecos:
      se nao destino_publico(ip): rejeitar toda a requisição

    conexao = conectar(ip = enderecos[0], porta = partes.porta,
                       nome_para_tls_e_host = partes.host) // conecta ao IP validado
    resp = enviar(conexao, GET, partes.caminho, limite_corpo = MAX_CORPO)

    se resp.status e' redirecionamento:
      partes = analisar_url_uma_vez(resp.cabecalho_local, base = partes)
      repetir todas as checagens feitas antes do laço
      continuar
    retornar extrair_campos_tipados(resp)                  // nunca o corpo cru

  rejeitar("saltos excedidos")
```

Política de saída por carga (esquema neutro):

```
carga: servico-previa-de-links
  rede: segmento-isolado-saida      // sem rota para segmentos internos
  credenciais_de_plataforma: nenhuma
  saida:
    padrao: negar
    permitir:
      - via: proxy-de-saida:porta   // único caminho para fora
  metadados_do_ambiente: bloqueado

proxy-de-saida:
  autentica chamador (autenticação mútua)
  por identidade de chamador:
    modo: aplicar          // alternativas: relatar, aberto (só durante migração)
    hosts_permitidos: [...]  // ou "qualquer público" para pré-visualização
  recusar sempre: faixas não públicas, o próprio host, metadados
  registrar: chamador, host pedido, IP resolvido, decisão
  limites: taxa, concorrência, tempo, tamanho
```

Teste de regressão (esperado: todos falham com recusa):

```
para alvo em [loopback, privado, link_local_metadados, espaco_compartilhado_100_64, metadados_do_provedor,
              multicast, ipv4_mapeado_de_privado, nat64_de_privado,
              dominio_do_atacante_que_resolve_para_interno,
              redirecionamento_para_interno, esquema_nao_http, porta_nao_permitida]:
  resultado = buscar(alvo)
  afirmar resultado == recusado
  afirmar nenhuma conexao foi aberta ao destino interno   // verificar na camada de rede
```

## Referências

**Livros**

- Dafydd Stuttard e Marcus Pinto, *The Web Application Hacker's Handbook*, 2ª ed., cap. 10 (Attacking Back-End Components; sobre requisições do servidor a componentes de retaguarda, confiança entre componentes e referências externas em XML) — (não aberto: citado por conhecimento consolidado). A página do capítulo no catálogo da editora respondeu acesso negado e a prévia do Google Books exigiu verificação. Os pontos usados do livro (o servidor como camada de confiança para recursos internos; efeitos de requisições forjadas e de referências externas) estão confirmados nas fontes abertas abaixo (PortSwigger e OWASP) — embasa: modelo mental de confiança no servidor como ponte para a retaguarda.

**Artigos/papers**

- Orange Tsai, *A New Era of SSRF: Exploiting URL Parser in Trending Programming Languages*, Black Hat USA 2017 (slides) — https://www.slideshare.net/codeblue_jp/a-new-era-of-ssrf-exploiting-url-parser-in-trending-programming-languages-by-orange-tsai — embasa: divergência entre analisador e cliente, TOCTOU de resolução, normalização Unicode/IDNA, contrabando de protocolo, injeção de CR/LF, validar apenas IP/host resolvido e backstop de rede. O PDF original do evento respondeu 403 e a cópia em PDF binário não pôde ser lida; o conteúdo vem desta cópia dos slides.

**Blogs**

- Daniel Stenberg, *Don't mix URL parsers* — https://daniel.haxx.se/blog/2022/01/10/dont-mix-url-parsers/ — embasa: usar um só analisador e passar componentes, não a string.
- PortSwigger Research, *URL validation bypass cheat sheet* — https://portswigger.net/web-security/ssrf/url-validation-bypass-cheat-sheet — embasa: validação de URL como ponto fraco recorrente em SSRF, CORS e redirecionamento aberto (a página aberta traz só a descrição geral; o detalhe das técnicas vem das demais fontes).

**Sites/guias de referência**

- IANA, registros de endereços de uso especial — https://www.iana.org/assignments/iana-ipv4-special-registry/iana-ipv4-special-registry.xhtml e https://www.iana.org/assignments/iana-ipv6-special-registry/iana-ipv6-special-registry.xhtml — embasa: coluna "Globally Reachable", `100.64.0.0/10` como não alcançável, prefixo `64:ff9b::/96` como alcançável (regra 8).
- Alibaba Cloud, *View instance metadata* — https://www.alibabacloud.com/help/en/ecs/user-guide/view-instance-metadata — embasa: serviço de metadados em `100.100.100.200`, dentro do espaço compartilhado e fora do link-local (regra 8).
- OWASP, *Server-Side Request Forgery Prevention Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html — embasa: dois casos (lista de permissão possível ou não), camadas de aplicação e rede, IPs normalizados (mapeado, NAT64), fixação de DNS, redirecionamentos, esquemas, metadados em nuvem, faixas a bloquear.
- OWASP Top 10:2021, A10 Server-Side Request Forgery — https://top10.owasp.org/2021/A10_2021-Server-Side_Request_Forgery_%28SSRF%29 — embasa: prevenção em rede (isolar a busca, negado por padrão, registrar), em aplicação (lista de permissão, desabilitar redirecionamento, consistência de resolução) e cenários de ataque.
- PortSwigger Web Security Academy, *Server-side request forgery (SSRF)* — https://portswigger.net/web-security/ssrf — embasa: ataques ao próprio servidor e a retaguarda, contornos de lista de bloqueio e de permissão, redirecionamento aberto, superfície escondida.
- PortSwigger Web Security Academy, *Blind SSRF vulnerabilities* — https://portswigger.net/web-security/ssrf/blind — embasa: detecção por canal externo, exploração por varredura interna e respostas maliciosas.
- Stripe, *Smokescreen* (proxy de saída) — https://github.com/stripe/smokescreen — embasa: proxy de saída com autenticação mútua, lista de permissão por identidade, modos de aplicação, recusa padrão de IPs não públicos, avaliação por resposta de DNS, limites de taxa e concorrência, e a observação de que lista de nomes não vê o IP resolvido.
- Amazon Web Services, *Instance Metadata Service Version 2* (guia do usuário do EC2) — https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-metadata-v2-how-it-works.html — embasa: metadados com sessão e token, rejeição de PUT com cabeçalho de encaminhamento, limite de saltos da resposta e opção de aceitar só o modo com sessão.
