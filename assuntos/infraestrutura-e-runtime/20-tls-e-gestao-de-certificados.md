---
assunto: infraestrutura-e-runtime
topico: tls-e-gestao-de-certificados
resumo: "TLS visto por quem opera: onde terminar, como emitir, renovar, rotacionar e monitorar certificados sem expiração em produção, e quando usar CA privada e autenticação mútua."
quando_ler: "ao decidir onde terminar TLS, ao desenhar emissão e renovação de certificados, ao introduzir CA privada ou autenticação mútua, ou após um incidente de certificado expirado"
relacionados: [infraestrutura-e-runtime/18-fundamentos-de-rede-para-aplicacoes, infraestrutura-e-runtime/19-dns, infraestrutura-e-runtime/21-proxies-e-proxy-reverso, infraestrutura-e-runtime/22-entrada-de-trafego-e-borda, infraestrutura-e-runtime/25-malha-de-servicos, infraestrutura-e-runtime/13-configuracao-em-runtime, infraestrutura-e-runtime/11-desligamento-gracioso, seguranca-por-design, identidade-e-acesso, observabilidade-e-operacao]
---
# TLS e gestão de certificados em operação

## Conceitos

**O que o TLS garante.** Uma conexão TLS bem estabelecida entrega três propriedades entre os dois pontos finais: autenticação do servidor (sempre) e do cliente (opcional), confidencialidade e integridade do tráfego. Ela não garante que o servidor autenticado seja confiável em seu comportamento, apenas que ele detém a chave privada correspondente a um certificado emitido para aquele nome por um emissor em quem o cliente confia. A versão atual do protocolo faz o aperto de mãos em uma ida e volta, criptografa tudo depois da primeira resposta do servidor, só aceita troca de chaves com sigilo futuro e autentica as mensagens de negociação, o que impede rebaixamento de parâmetros por um atacante ativo.

**Certificado e cadeia de confiança.** Um certificado liga um nome (ou outro identificador) a uma chave pública, assinado por um emissor. O cliente valida um caminho: certificado final (folha), certificados intermediários e uma âncora de confiança (raiz) que ele já possui. Para cada elo verifica assinatura, validade, uso permitido da chave e revogação. O servidor deve enviar folha mais intermediários, nunca a raiz. A identidade moderna vive no campo de nomes alternativos (SAN: nome DNS, endereço IP, URI, e-mail); o nome comum legado não deve ser a base.

**CA pública e CA privada.**

- *CA pública*: emite para nomes publicamente resolvíveis, comprovando controle do domínio; sua raiz já está nos repositórios de confiança de navegadores e sistemas. Serve a tudo que o público ou clientes de terceiros acessam. Não emite para endereços internos nem nomes sem DNS público, e o operador não controla validade nem tipo de chave.
- *CA privada*: raiz que a própria organização opera e distribui aos seus clientes. Serve a serviços internos, dispositivos e autenticação mútua. Dá controle total de validade, extensões e automação, mas obriga a distribuir e rotacionar a confiança, e a operar a CA com disciplina.
- Hierarquia usual: a raiz fica offline e assina poucos intermediários; os intermediários ficam online e emitem folhas, o que permite automatizar. Em PKI interna, a regra da raiz offline pode ser relaxada se a rotação automática do repositório de confiança for confiável.

**Onde terminar a criptografia.** "Terminar" é o ponto onde o canal criptografado acaba e o tráfego segue de outra forma. Há três posturas, combináveis ao longo do caminho:

| Postura | O que acontece | Efeito |
|---|---|---|
| Terminação na borda | O intermediário (balanceador, proxy reverso, CDN) decifra; o trecho seguinte vai em claro | Um só lugar para certificados e inspeção; o trecho interno fica exposto |
| Passagem direta (passthrough) | O intermediário encaminha bytes cifrados sem decifrar, roteando só por nome indicado no início do aperto de mãos | O certificado fica no destino; sem inspeção de camada de aplicação na borda |
| Recriptografia | O intermediário decifra, inspeciona e abre nova conexão TLS até o destino | Inspeção na borda e criptografia de ponta a ponta de trechos; dois pares de certificados a operar |

Terminar próximo do cliente também reduz latência: o aperto de mãos de TCP e TLS paga ida e volta curta até a borda, e a borda mantém conexões quentes reutilizadas até a origem. Detalhes do papel dos intermediários: [Proxies](./21-proxies-e-proxy-reverso.md) e [Entrada de tráfego e borda](./22-entrada-de-trafego-e-borda.md).

**Autenticação mútua (mTLS).** O servidor pede certificado ao cliente e o valida contra uma CA em que confia. Como mecanismo de transporte, prova que quem conectou detém uma chave emitida por aquela CA. O que isso significa para autorização é assunto de [identidade e acesso](../identidade-e-acesso/). Aplicação da autenticação mútua por malha de serviços: [Malha de serviços](./25-malha-de-servicos.md).

**Ciclo de vida.** Inventariar, emitir, implantar, recarregar, verificar e monitorar. A automação típica usa um protocolo padrão de emissão: o cliente de automação cria conta (par de chaves próprio), abre um pedido com identificadores, prova controle de cada identificador por um desafio, envia um pedido de assinatura (CSR) gerado localmente e baixa o certificado. A chave privada da folha nunca sai de onde foi gerada.

Desafios de validação:

- *Arquivo em endereço conhecido via HTTP (porta 80)*: simples; não emite curinga; exige alcançabilidade pública e o arquivo em todos os servidores.
- *Registro TXT no DNS*: emite curinga e funciona sem servidor público; exige credencial de escrita no DNS (risco), que pode ser delegada a uma zona dedicada ao desafio.
- *Desafio na própria camada TLS (porta 443)*: útil quando a porta 80 é indisponível; pouco suportado.

**Por que a validade encurta.** A expiração limita o dano de uma chave comprometida, já que a revogação é pouco confiável: clientes frequentemente não consultam o status, e as consultas falham aberto. Por isso a prática dominante é revogação passiva: certificados de vida curta, renovados automaticamente, e simplesmente não renovar o que deve sair de uso. O teto de validade de certificados públicos está em redução escalonada e emissores públicos já anunciam 45 dias, com perfis opcionais de poucos dias; em CA privada pode-se emitir folhas de 24 horas ou menos.

**Revogação.** Duas mecânicas: lista de revogação (CRL, assinada e datada, por número de série) e consulta de status online (OCSP). A consulta online vaza ao emissor quais sites o cliente visita, adiciona latência e é frequentemente abandonada por emissores; o grampeamento (o servidor busca a resposta assinada e a anexa ao aperto de mãos) resolve privacidade e latência, mas só existe enquanto o emissor mantiver o serviço. Revogar continua obrigatório quando a chave privada é exposta ou quando alguém controlou o servidor ou o DNS.

**Indicação de nome (SNI).** O cliente informa o nome desejado no início do aperto de mãos, e o servidor escolhe o certificado correspondente. Isso permite muitos domínios por endereço IP. Clientes muito antigos sem SNI exigem endereço dedicado.

**Sessões e retomada.** Retomar uma sessão evita a criptografia de chave pública completa. Em TLS 1.2 há retomada por identificador (estado no servidor) e por bilhete (estado cifrado no cliente, chave de bilhete compartilhada entre réplicas e rotacionada). Em TLS 1.3 ambas viram chaves pré-compartilhadas emitidas após o aperto de mãos. Dados enviados na retomada de volta zero (0-RTT) não têm proteção contra repetição entre conexões e não têm sigilo futuro.

## Regras

1. **DEVE** automatizar emissão, implantação, recarga e verificação de todo certificado de produção, sem passo manual no caminho feliz. Porque: expiração é causa recorrente de incidente e a validade só encolhe.
2. **DEVE** verificar, depois de cada renovação, o certificado efetivamente apresentado pelo ponto de acesso vivo (validade, cadeia, nome), e não apenas o arquivo em disco ou o código de saída do renovador. Porque: renovação com sucesso pode não ser carregada pelo processo ou ir para um caminho que ninguém lê.
3. **DEVE** monitorar a data de expiração de cada certificado servido, de fora, pelo caminho que o usuário usa, com alerta proporcional à validade e posterior ao início da renovação (por exemplo, renovar com um terço restante, alertar com menos de um sexto, escalar com menos de um doze avos) e dono explícito com reserva. Porque: a automação falha em silêncio e o alerta é a segunda barreira; limiar fixo em dias fica aceso o tempo todo em certificado curto.
4. **DEVE** garantir que o monitor valide TLS de verdade (não ignore erro de certificado) e testar que o alerta dispara com um certificado expirado em ambiente de teste. Porque: monitor com validação desligada devolve "tudo certo" com certificado vencido.
5. **DEVE** monitorar também intermediários e a raiz de cada cadeia servida, e a cadeia completa enviada pelo servidor. Porque: folha válida com intermediário expirado ou ausente falha em parte dos clientes.
6. **DEVE** gerar a chave privada no local de uso e enviar apenas o CSR. Porque: a chave nunca atravessa a rede nem passa por terceiros. Armazenamento e proteção da chave: [Segurança por design](../seguranca-por-design/).
7. **DEVE** aceitar só TLS 1.3 e, quando houver clientes legados comprovados, TLS 1.2 com suítes de criptografia autenticada e troca de chaves efêmera; desabilitar versões anteriores. Porque: versões antigas e suítes sem sigilo futuro ou em modo de blocos encadeados têm ataques conhecidos. Escolha de algoritmos em si: [Segurança por design](../seguranca-por-design/).
8. **DEVE** usar CA privada, com confiança distribuída por você, para serviços internos e autenticação mútua; **NÃO DEVE** adicionar uma CA pública como âncora de confiança de autenticação de clientes. Porque: qualquer pessoa com certificado dessa CA pública passaria a ser autenticada.
9. **DEVE** distribuir âncoras de confiança por canal próprio e separado do segredo da folha, e rotacionar CA com sobreposição: confiar em antiga e nova, trocar as folhas, só então remover a antiga. Porque: trocar a âncora de uma vez derruba quem ainda não a recebeu.
10. **DEVE** terminar TLS no menor número de pontos que atenda às necessidades de inspeção, e cifrar os trechos que atravessam rede não confiável ou de outro domínio de confiança. Porque: cada ponto de terminação é um local com chave privada e texto claro.
11. **DEVE** servir a cadeia completa de intermediários, sem a raiz, e manter a cadeia curta. Porque: a cadeia vai no aperto de mãos; se exceder a janela inicial de congestionamento do TCP, custa uma ida e volta a mais.
12. **DEVE** sincronizar relógios (NTP ou equivalente) em todos os nós que emitem ou validam certificados. Porque: relógio errado rejeita certificado válido ou aceita vencido, o que é especialmente grave com validades de horas.
13. **DEVE** recarregar certificados sem reiniciar o processo, ou reiniciar de forma gradual, drenando conexões. Porque: a rotação não pode derrubar clientes; veja [Desligamento gracioso](./11-desligamento-gracioso.md).
14. **DEVERIA** renovar quando passar cerca de dois terços da vida do certificado, ou por orientação de renovação publicada pelo emissor, e tentar novamente com recuo. Porque: deixa várias janelas de tentativa antes da expiração; intervalo fixo calibrado para validades antigas deixa de bastar quando a validade cai.
15. **DEVERIA** usar o desafio por DNS com credencial restrita (ou zona de desafio delegada) quando precisar de curinga ou de nomes sem servidor público, e o desafio por HTTP caso contrário. Porque: credencial de DNS ampla num servidor web amplia o dano de uma invasão.
16. **DEVERIA** usar o ambiente de testes do emissor e respeitar limites de taxa ao desenvolver automação. Porque: limites de taxa bloqueiam emissão real se o laço de testes consumir a cota.
17. **DEVERIA** restringir quem pode emitir para seus domínios por registro de autorização de CA no DNS e acompanhar os logs públicos de transparência de certificados. Porque: detecta emissão indevida por terceiros.
18. **DEVERIA** preferir certificados por serviço ou por limite de confiança em vez de um curinga compartilhado entre sistemas de níveis de confiança diferentes. Porque: a chave de um curinga comprometido vale para todos os nomes cobertos.
19. **DEVERIA** habilitar retomada de sessão, com chave de bilhete compartilhada e rotacionada entre réplicas, e acompanhar a taxa de acertos. Porque: reduz custo de CPU e latência de reconexão.
20. **DEVERIA** ativar política de transporte estrito no navegador (HSTS) só depois de validar que TLS funciona em todos os subdomínios cobertos. Porque: após armazenada pelo navegador, uma falha de TLS passa a ser bloqueio duro. Cabeçalhos de segurança: [Segurança por design](../seguranca-por-design/).
21. **DEVERIA** usar mTLS entre serviços apenas quando houver requisito de identidade forte de transporte e uma CA privada automatizada; do contrário, preferir outro mecanismo de autenticação de chamada. Porque: sem automação, o custo operacional de rotacionar certificados de cliente supera o ganho.
22. **EVITAR** emitir certificados de longa duração para "não ter que renovar". Porque: isso aumenta a janela de dano e esconde a ausência de automação até o dia em que a validade máxima encurta.
23. **EVITAR** depender de revogação para conter incidentes. Porque: clientes não a consultam de forma confiável; contenha por validade curta e por troca da chave e dos certificados.
24. **EVITAR** desligar a validação de certificado no cliente (aceitar qualquer certificado) para "fazer funcionar". Porque: sem autenticação, o canal cifrado protege pouco.
25. **EVITAR** colocar nomes internos ou endereços IP em certificados de borda pública. Porque: expõe topologia e não é suportado por todas as CAs públicas.
26. **EVITAR** depender de 0-RTT para requisições não idempotentes. Porque: a mensagem pode ser repetida por um atacante.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Tráfego vem de clientes públicos e precisa de WAF, cache, roteamento por caminho | Terminar na borda e recriptografar até o destino | Se nada precisa ser inspecionado, passagem direta com roteamento por nome indicado |
| O trecho borda–destino cruza rede compartilhada, outra conta, ou há requisito regulatório | Recriptografar até o destino (certificado interno de CA privada) | Se a rede é segmentada e controlada, terminar na borda e documentar o risco aceito |
| O destino precisa ver o certificado do cliente (mTLS fim a fim) | Passagem direta, ou terminação com repasse verificado da identidade em cabeçalho assinado | Terminar mTLS no intermediário e confiar nele para repassar identidade |
| Endpoint público com nome DNS público | CA pública com emissão automatizada | CA privada se o nome é interno |
| Serviço interno, dispositivo, mTLS | CA privada com emissão automatizada e folhas de vida curta | Se não há capacidade de operar CA, serviço gerenciado de CA privada |
| Precisa de certificado curinga | Desafio por DNS com credencial restrita ou zona delegada | Preferir certificados por nome com desafio por HTTP |
| Porta 80 indisponível e sem DNS automatizável | Desafio na camada TLS (porta 443) | Delegar o desafio a um intermediário que o suporte |
| Muitos domínios no mesmo endereço IP | Seleção de certificado por SNI | Se há clientes sem SNI comprovados, endereço dedicado para eles |
| Vários servidores atrás do mesmo nome | Um ponto central de emissão e distribuição segura, ou desafio por DNS | Desafio por HTTP exige o arquivo em todos os servidores |
| Há clientes antigos que exigem TLS 1.2 | Suportar 1.2 com suítes efêmeras e de criptografia autenticada, medir uso | Se não há uso medido, só TLS 1.3 |
| Chave privada exposta | Revogar, reemitir com nova chave, auditar quem tinha acesso | Se só expirou, reemitir e investigar a falha da automação |
| Raiz ou intermediário privado precisa mudar | Publicar nova âncora, aguardar propagação, trocar folhas, remover a antiga | Nunca remover a antiga primeiro |
| Autenticação mútua entre serviços em larga escala | Delegar à camada de rede/malha com rotação automática | Se são poucos serviços, mTLS direto com biblioteca padrão e automação de emissão |

> Nota (posição minoritária): parte da literatura prática ainda recomenda grampeamento de status obrigatório (must-staple) como forma de revogação rígida. A posição dominante atual é validade curta e revogação passiva, porque emissores públicos descontinuaram a consulta online e o grampeamento só funciona enquanto o emissor a mantém. Outra divergência: alguns defendem terminação apenas na borda com rede interna "confiável"; a orientação de confiança zero é cifrar também o trecho interno, e esta base adota essa posição para trechos que cruzam fronteiras de confiança.

## Checklist

**Ao planejar**

- [ ] Mapeei cada trecho do caminho (cliente, borda, balanceador, serviço, banco) e decidi onde o TLS termina, onde é recriptografado e onde há passagem direta.
- [ ] Defini quem emite (CA pública ou privada) para cada tipo de nome e como a confiança chega a cada cliente.
- [ ] Escolhi o tipo de desafio por cenário e restringi as credenciais necessárias.
- [ ] A emissão e a renovação são automatizadas, com tentativa repetida e recuo, e a validade assumida é a mais curta que o ecossistema pratica.
- [ ] Há inventário de certificados com dono, dono reserva, ponto de uso e data de expiração.
- [ ] Defini política de versões e suítes e como medir o uso de clientes legados.
- [ ] Planejei a recarga sem interrupção e a rotação de chave de bilhete de sessão.
- [ ] Para mTLS: defini a CA de clientes, a validade das folhas, a rotação e o que acontece quando o cliente tem certificado vencido.
- [ ] Planejei a rotação de CA com sobreposição e o procedimento de resposta a chave exposta.
- [ ] Relógios sincronizados em todos os nós envolvidos.

**Ao revisar**

- [ ] Existe sonda externa por nome público que valida cadeia e conta dias para expirar, e já vi o alerta disparar em teste.
- [ ] A verificação pós-renovação compara o certificado servido ao esperado.
- [ ] Intermediários e raízes das cadeias estão monitorados.
- [ ] O servidor envia a cadeia completa sem a raiz, e o tamanho está dentro da janela inicial do TCP.
- [ ] Nenhum cliente ou integração usa "aceitar qualquer certificado".
- [ ] Nenhuma chave privada trafega por canal inseguro nem é copiada para ambientes de menor confiança.
- [ ] Versões antigas do protocolo estão desabilitadas; suítes fracas, removidas.
- [ ] HSTS só em domínios validados; redirecionamento de HTTP para HTTPS em endpoints públicos; endpoints só de API falham em vez de redirecionar.
- [ ] Os registros de autorização de CA e a monitoração de transparência estão configurados para domínios públicos.
- [ ] A raiz privada está fora dos repositórios de confiança do sistema, sendo distribuída só aos clientes que precisam dela.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Certificado renovado por pessoa, com lembrete em calendário | Automatizar emissão e implantação; manter o alerta como segunda barreira |
| Incidente com certificado expirado em horário fora do expediente | Alertas escalonados com dono e reserva; sonda externa; renovação a dois terços da vida |
| Renovador reporta sucesso, mas o serviço serve o certificado antigo | Etapa obrigatória de recarga e verificação do certificado vivo |
| Monitor de disponibilidade verde com certificado vencido | Ativar validação de TLS no monitor e checar data de expiração explicitamente |
| Curinga único, copiado em todos os serviços e ambientes | Certificados por serviço ou por limite de confiança; terminar em um ponto |
| Credencial ampla de DNS guardada em servidor web | Credencial restrita à zona de desafio, ou delegação do registro de desafio |
| Validação desligada no cliente "para homologação" | CA privada de teste com a âncora instalada; nunca desativar a validação |
| Raiz privada instalada no repositório de confiança do sistema inteiro | Repositório de confiança separado, por aplicação ou por carga |
| Troca de CA derruba parte dos clientes | Sobreposição: confiar em ambas, trocar folhas, remover a antiga |
| Folha de vida longa em CA privada "porque é interna" | Folhas curtas com renovação automática (horas a dias) |
| Cadeia incompleta: funciona no navegador, falha em clientes de API | Enviar todos os intermediários e testar com clientes de biblioteca |
| Relógio de nó desajustado causa falhas intermitentes | Sincronização de tempo e alerta de deriva |
| Chave de bilhete de sessão fixa e compartilhada por anos | Rotacionar chave de bilhete, de forma coordenada entre réplicas |
| Todo o tráfego interno em claro após terminar na borda, por rede cruzar contas ou segmentos | Recriptografar até o destino ou usar malha com mTLS |
| mTLS adotado sem automação de emissão | Automatizar CA e rotação ou usar outro mecanismo de autenticação |
| Reinício bruto do balanceador para trocar certificado | Recarga a quente ou rotação gradual com drenagem |

## Exemplo agnóstico

Ciclo de vida de um certificado de borda com emissão automatizada e verificação, em pseudocódigo:

```
// entrada: nomes[], dono, janela_renovacao = 2/3 da validade, ponto_acesso
loop a cada 1h:
  for cert in inventario.filtrar(dono=este_servico):
    if cert.dias_restantes <= cert.validade_total * (1 - 2/3) :
      tentar_renovar(cert)

func tentar_renovar(cert):
  chave   = gerar_par_de_chaves_local()
  csr     = criar_csr(chave, nomes=cert.nomes)
  pedido  = emissor.novo_pedido(cert.nomes)
  for authz in pedido.autorizacoes:
      provar_controle(authz, desafio=cert.tipo_desafio)   // http, dns ou tls
  novo = emissor.finalizar(pedido, csr)                    // baixa folha + intermediarios
  implantar(novo, chave, destino=cert.caminho)             // escrita atômica
  recarregar_sem_interrupcao(cert.servico)
  visto = abrir_conexao_tls(cert.ponto_acesso, sni=cert.nomes[0], validar=true)
  if visto.numero_de_serie != novo.numero_de_serie
     or visto.cadeia_invalida:
        reverter(cert); alertar(cert.dono, "renovacao nao refletida"); return
  inventario.registrar(cert, novo.validade)

// sonda externa independente do renovador
every 15min for nome in nomes_publicos:
    c = abrir_conexao_tls(nome, validar=true, limite=10s)
    if c.falhou: alertar(nome, c.motivo); continue           // vencido, cadeia inválida ou sem resposta
    fracao = (c.fim_validade - agora) / (c.fim_validade - c.inicio_validade)
    metrica("fracao_da_validade_restante", nome, fracao)
    if fracao < 1/12: escalar(nome)
    elif fracao < 1/6: alertar(nome)                         // a renovação começou em 1/3 e não terminou

// rotacao de CA privada (sobreposicao)
1. publicar bundle = [ca_antiga, ca_nova] a todos os clientes
2. aguardar confirmação de propagação (todos os clientes confiam em ambas)
3. emitir folhas pela ca_nova; recarregar serviços
4. depois de expirar a última folha da ca_antiga, remover ca_antiga do bundle
```

Aperto de mãos com autenticação mútua, em visão de operação:

```
cliente -> servidor : hello(sni="api.interna", versoes=[1.3], key_share)
servidor -> cliente : hello, certificado(folha+intermediarios), pede_certificado_cliente
cliente -> servidor : certificado_cliente, prova_posse_da_chave, finalizado
servidor : valida cadeia do cliente contra bundle_de_clientes (CA privada)
servidor : extrai identidade (SAN) -> entrega à camada de autorização
```

## Referências

**Livros**

- Ilya Grigorik, *High Performance Browser Networking*, capítulo "Transport Layer Security (TLS)" — https://hpbn.co/transport-layer-security-tls/ — embasa: custo de ida e volta do aperto de mãos, retomada de sessão (identificador e bilhete), grampeamento de status, tamanho da cadeia e janela de congestionamento, SNI, terminação próxima ao cliente, HSTS e lista de verificação de desempenho.
- Ivan Ristić, *Bulletproof TLS and PKI*, 2ª ed. (sumário e descrição oficiais: Cap. 4 PKI, Cap. 9 Performance, Cap. 10 HSTS/CSP/pinning, Cap. 11 Guia de configuração, Cap. 12 CA privada) — https://www.feistyduck.com/books/bulletproof-tls-and-pki/ — embasa: escopo de PKI, configuração e CA privada (texto do livro não aberto: citado por conhecimento consolidado, conferido com as demais fontes abaixo).
- Evan Gilman, Doug Barth, *Zero Trust Networks* (não aberto: citado por conhecimento consolidado, cap. sobre confiança e PKI) — embasa: cifrar também o trecho interno e uso de certificados como identidade de transporte; confirmado pelas demais fontes.

**Artigos/papers**

- IETF, RFC 8446, *The Transport Layer Security (TLS) Protocol Version 1.3* — https://www.rfc-editor.org/rfc/rfc8446 — embasa: aperto de mãos de uma ida e volta, garantias, sigilo futuro, resistência a rebaixamento, retomada por chave pré-compartilhada, riscos do 0-RTT, pedido de certificado de cliente, funcionalidades removidas.
- IETF, RFC 8555, *Automatic Certificate Management Environment (ACME)* — https://www.rfc-editor.org/rfc/rfc8555 — embasa: papéis, conta, fluxo de pedido e finalização por CSR, desafios, erros de limite de taxa, revogação, vinculação de conta externa.
- IETF, RFC 5280, *Internet X.509 PKI Certificate and CRL Profile* — https://www.rfc-editor.org/rfc/rfc5280 — embasa: caminho de certificação, período de validade, SAN, uso de chave, CRL e granularidade de revogação.

**Blogs**

- Smallstep, *Everything you should know about certificates and PKI but are too afraid to ask* — https://smallstep.com/blog/everything-pki/ — embasa: raiz offline e intermediários online, CA privada, validade curta e revogação passiva, CSR local, repositório de confiança separado, relógios sincronizados.
- Hackernoon, *Your certificate monitoring can work perfectly and you can still have an outage* — https://hackernoon.com/your-certificate-monitoring-can-work-perfectly-and-you-can-still-have-an-outage — embasa: ciclo inventário, monitorar, renovar, implantar, recarregar, verificar; verificação do certificado vivo.

**Sites/guias de referência**

- Let's Encrypt, *Challenge Types* — https://letsencrypt.org/docs/challenge-types/ — embasa: HTTP-01, DNS-01, TLS-ALPN-01, suporte a curinga, riscos de credencial de DNS.
- Let's Encrypt, *Revoking Certificates* — https://letsencrypt.org/docs/revoking/ — embasa: motivos e códigos de revogação, revogação por chave comprometida.
- Let's Encrypt, *Decreasing Certificate Lifetimes to 45 Days* — https://letsencrypt.org/2025/12/02/from-90-to-45 — embasa: cronograma de redução de validade, renovação por informação do emissor, intervalo fixo insuficiente, monitoração.
- Let's Encrypt, *Ending OCSP Support in 2025* — https://letsencrypt.org/2025/08/06/ocsp-service-has-reached-end-of-life — embasa: fim da consulta de status online por motivo de privacidade e adoção de CRL.
- Let's Encrypt, *Documentation* — https://letsencrypt.org/docs/ — embasa: ambiente de testes, limites de taxa, registro de autorização de CA, logs de transparência.
- OWASP, *Transport Layer Security Cheat Sheet* — https://cheatsheetseries.owasp.org/cheatsheets/Transport_Layer_Security_Cheat_Sheet.html — embasa: versões e suítes, tamanho de chave, SAN, uso de curinga, HSTS, redirecionamento, mTLS, pinning.
- cert-manager, *Trusting certificates* — https://cert-manager.io/docs/trust/ — embasa: distribuição de confiança de CA privada separada do segredo da folha, pacote de confiança, rotação de CA com sobreposição, não confiar em CA pública como âncora.
- Mozilla / TLSRef, *Server Side TLS* — https://docs.tlsref.org/ — consultado como ponto de partida de recomendações de configuração; a página aberta é apenas índice, sem valores citados neste tópico.
