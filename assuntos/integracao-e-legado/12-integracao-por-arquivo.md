---
assunto: integracao-e-legado
topico: integracao-por-arquivo
resumo: "Troca de arquivos com terceiros como mecanismo de integração: leiaute com controles, entrega atômica, sequência, duplicidade, integridade, retorno, rejeição, quarentena e reprocessamento."
quando_ler: "ao projetar ou consumir uma integração em que o parceiro envia ou recebe arquivos (remessa e retorno, carga periódica, extrato, conciliação)"
relacionados: [integracao-e-legado/01-fundamentos-de-integracao-entre-sistemas, integracao-e-legado/02-padroes-de-integracao-empresarial, integracao-e-legado/03-modelo-canonico-e-traducao-de-dados, integracao-e-legado/11-reconciliacao-com-sistemas-externos, integracao-e-legado/13-integracao-em-lote, integracao-e-legado/18-operacao-e-observabilidade-de-integracoes, integracao-e-legado/19-antipadroes-e-criterios-de-escolha-em-integracao]
---
# Integração por arquivo com terceiros

## Conceitos

**Integração por arquivo** (padrão "transferência de arquivos"): cada lado produz arquivos com os dados que o outro precisa e os entrega por um canal de transferência, em intervalos definidos pelo negócio. Não há chamada síncrona nem contrato de operação: o contrato é o **leiaute** do arquivo, mais as regras de nome, sequência, entrega e retorno. Existe porque o parceiro é legado, regulado ou de grande volume e só oferece esse canal. Preço: latência alta, sem confirmação imediata e todo o controle de correção (completude, unicidade, ordem) fica por conta do consumidor. A rede e o armazenamento não dão nenhuma dessas garantias.

**Formatos**

- **Posicional (largura fixa)**: cada campo ocupa posições fixas; compacto, rígido, comum em bancos e mainframes. Exige definir codificação de caracteres, preenchimento (zeros à esquerda para numéricos, espaços à direita para texto) e representação decimal implícita (sem separador, escala fixa).
- **Delimitado**: campos separados por caractere; exige regra de escape de delimitador, de quebra de linha dentro de campo, e linha de cabeçalho de colunas ou ordem fixa.
- **Hierárquico**: estrutura aninhada (marcação em árvore ou segmentos com envelopes encadeados: intercâmbio, grupo, documento). Os envelopes carregam números de controle próprios em cada nível.

**Estrutura canônica de um arquivo de troca**

- **Cabeçalho (header)**: tipo de registro, identificação do emissor e do destinatário, tipo de arquivo (remessa ou retorno), data e hora de geração, **número sequencial do arquivo**, versão do leiaute.
- **Detalhe**: um registro por fato, com **número de linha** e **identificador de negócio** estável (chave de idempotência do registro).
- **Rodapé (trailer)**: **contagem de registros**, **totais de controle** (soma de valores; soma de um campo "hash" sem significado de negócio, como soma de identificadores) e, às vezes, marca de fim.
- Quando há lotes, repete-se a estrutura (cabeçalho de lote, detalhes, rodapé de lote) dentro do arquivo, e o rodapé do arquivo totaliza lotes e registros.

**Totais de controle** detectam truncamento, registro perdido, duplicado ou alterado. A contagem deve ter definição inequívoca (conta ou não cabeçalho e rodapé). A definição diverge entre parceiros; o leiaute precisa fixá-la.

**Entrega atômica**: o consumidor nunca enxerga um arquivo parcial como se fosse final. Um arquivo é visível ao consumidor só depois de totalmente escrito. A transferência em si pode ser interrompida, e alguns clientes fecham o arquivo mesmo após abortar, então o servidor não consegue distinguir completo de truncado: a completude só se prova com controles dentro do arquivo ou num arquivo de controle separado.

**Arquivo de controle (manifesto)**: arquivo companheiro com nome, tamanho em bytes, contagem de linhas, resumo criptográfico e número de sequência de cada arquivo de dados, e totais do conjunto (quantidade de arquivos). O manifesto pode chegar antes dos dados, então sua chegada não sinaliza fim de transferência.

**Ciclo remessa e retorno**: quem origina envia a **remessa**; o receptor devolve o **retorno** (arquivo de resposta) dizendo, por registro, o que foi aceito, rejeitado ou processado com ressalva. Em troca de documentos comerciais, há ainda um **acuse técnico** (o arquivo chegou e a estrutura é válida) distinto do **retorno de negócio** (o fato foi aceito pelas regras do negócio). Acuse não é confirmação de negócio.

**Rejeição total versus parcial**: total descarta o arquivo inteiro quando há erro de estrutura ou de controle; parcial aceita os registros válidos e rejeita os inválidos, reportando-os no retorno.

**Quarentena**: área onde ficam arquivos recebidos que falharam em verificação ou aguardam decisão humana, sem processamento e sem descarte.

## Regras

1. **DEVE** definir o contrato por escrito antes de construir: leiaute de cada tipo de registro (posição ou ordem, tipo, tamanho, obrigatoriedade, domínio), codificação de caracteres, formato de data, hora e fuso, separador decimal, regra de nulos, versão do leiaute, convenção de nome, sequência, canal, janela de entrega e política de rejeição. Porque: sem contrato explícito cada lado interpreta o arquivo de um jeito e os defeitos só aparecem em produção.
2. **DEVE** incluir cabeçalho com número sequencial do arquivo, emissor, destinatário, data de geração e versão do leiaute, e rodapé com contagem de registros e totais de controle. Porque: são os únicos meios de o receptor provar completude e ordem sem confiar no canal.
3. **DEVE** validar controles antes de aplicar qualquer efeito de negócio: nome, tamanho, resumo criptográfico, cabeçalho, sequência, contagem recomputada contra o rodapé, totais recomputados contra o rodapé. Porque: aplicar parte de um arquivo corrompido gera estado que depois é caro de desfazer.
4. **DEVE** recomputar contagens e totais durante a leitura (nunca confiar só no valor declarado) e comparar com o rodapé ao final. Porque: o rodapé pode estar íntegro e o corpo não.
5. **DEVE** fixar no contrato como a contagem trata cabeçalho, rodapé e linha de colunas, e como totais tratam sinal, escala e arredondamento (inteiros na menor unidade; sem ponto flutuante). Porque: divergência de definição é a causa mais comum de rejeição falsa.
6. **DEVE** garantir entrega atômica no emissor: escrever em nome temporário ou diretório de trabalho e só então tornar o arquivo visível por renomeação na mesma unidade de armazenamento, ou publicar um sinalizador de fim depois dos dados. Porque: o consumidor que varre a pasta lê o arquivo antes do fim da escrita.
7. **DEVE** no receptor ignorar nomes temporários e nunca processar arquivo cujo fim não esteja provado por um sinal explícito (arquivo de controle, rodapé válido, resumo conferido). Espera de tempo ou estabilidade de tamanho é só reforço, nunca prova. Porque: tamanho estável é compatível com transferência pausada ou abortada.
8. **DEVE** atribuir a cada arquivo um número sequencial contínuo por parceiro e tipo, e o receptor mantém o último encerrado (processado ou rejeitado). Esperado = último + 1. Menor ou igual: duplicado ou retrocesso. Maior: lacuna, que bloqueia o arquivo, alerta e solicita reenvio do faltante. A rejeição de um arquivo autêntico consome a sequência, e a correção vem com a seguinte, citando a rejeitada; falha de transferência ou de autenticidade não a consome. Porque: só a sequência distingue faltante, repetido e fora de ordem, e rejeição que não encerra a sequência bloqueia todos os arquivos seguintes.
9. **DEVE** detectar duplicidade por mais de um sinal: sequência (com restrição de unicidade), nome, resumo criptográfico do arquivo e resumo só dos detalhes, todos num registro de arquivos recebidos. O resumo dos detalhes pega o reenvio com sequência nova, que muda o cabeçalho e o resumo do arquivo; compare-o só com arquivos processados e não vazios. Nome igual com conteúdo diferente é incidente, não duplicata. Porque: reenvios com nome novo e conteúdo igual são comuns, e a duplicata não detectada duplica efeitos financeiros.
10. **DEVE** garantir idempotência também por registro: cada registro de detalhe tem identificador de negócio estável e o processamento o usa como chave de idempotência. Porque: reprocessar um arquivo ou receber o mesmo registro em arquivos diferentes não pode repetir o efeito.
11. **DEVE** registrar cada arquivo recebido ou enviado antes de processar (nome, origem, tamanho, resumo, sequência, instante, estado) e manter estados explícitos: recebido, validado, em processamento, processado, rejeitado, em quarentena. Porque: sem registro não há como responder o que aconteceu com um arquivo nem retomar após falha.
12. **DEVE** preservar o arquivo original imutável (arquivamento) pelo prazo de auditoria, com resumo registrado, e nunca editar o original para "corrigi-lo". Porque: o original é a evidência e a fonte de reprocessamento.
13. **DEVE** definir a política de rejeição por categoria de erro no contrato: erros de envelope, estrutura, sequência, controle e autenticidade rejeitam o arquivo inteiro; erros de conteúdo de um registro rejeitam só o registro, salvo lote declarado indivisível. Porque: aceitar parte de um arquivo cujos controles não fecham não é seguro.
14. **DEVE** devolver, para rejeição parcial, retorno com a linha ou identificador de cada registro rejeitado, código de motivo estável e descrição. Porque: o originador precisa corrigir e reenviar só o que falhou.
15. **DEVE** tratar arquivo de retorno como entrada não confiável, com as mesmas verificações de um arquivo de remessa recebido (autenticidade, sequência, duplicidade, controles) e correlacionar cada registro de retorno ao registro de remessa por identificador. Porque: retorno não correlacionável ou repetido corrompe o estado da origem.
16. **DEVE** proteger a transferência: canal cifrado com autenticação mútua ou, no mínimo, verificação prévia da identidade do servidor (chave de servidor conhecida, nunca aceitar na primeira conexão sem conferir), credenciais por parceiro com privilégio mínimo (envio sem leitura de outros parceiros), segredos fora do código. Porque: confidencialidade, integridade do transporte e identidade dos pontos são requisitos de qualquer canal de arquivos.
17. **DEVERIA** acrescentar proteção no próprio arquivo quando o dado atravessa intermediários ou fica em repouso: resumo criptográfico forte publicado por canal independente ou no manifesto, assinatura digital do emissor (autenticidade e não repúdio) e cifragem do conteúdo para o destinatário. Porque: a proteção de transporte acaba quando o arquivo pousa no disco do intermediário.
18. **DEVERIA** usar convenção de nome que carregue tipo, emissor, destinatário, data de referência e sequência, em caracteres seguros e sem espaços, e nunca usar o nome como única fonte de verdade (ele deve coincidir com o cabeçalho). Porque: nomes permitem triagem sem abrir o arquivo, mas não são confiáveis sozinhos.
19. **DEVERIA** enviar arquivo vazio com cabeçalho e rodapé zerados quando não há dados no período, em vez de não enviar. Porque: ausência de arquivo passa a significar falha de entrega, não "nada a enviar".
20. **DEVERIA** versionar o leiaute no cabeçalho e aceitar mudanças só por nova versão negociada, com período de convivência. Porque: campo novo ou reordenado sem aviso quebra o parser do outro lado.
21. **DEVERIA** monitorar a chegada esperada: janela de entrega por parceiro, alerta de atraso, de ausência, de lacuna de sequência e de volume fora do padrão histórico. Porque: o canal por arquivo falha em silêncio.
22. **DEVERIA** processar em fluxo (leitura registro a registro com memória limitada) e aplicar efeitos em transações limitadas com ponto de retomada por linha. Porque: arquivos grandes não cabem em memória e uma falha no meio não pode forçar recomeço do zero com efeito duplo.
23. **EVITAR** quando possível tratar a chegada do arquivo de controle como prova de que os dados terminaram. Porque: o manifesto pode ser entregue antes dos dados em transferências paralelas.
24. **EVITAR** apagar ou sobrescrever arquivos recebidos ou enviados. Porque: impossibilita auditoria, reenvio e reprocessamento.
25. **EVITAR** campos de texto livre com caracteres de controle do leiaute (delimitador, quebra de linha) sem escape ou rejeição definida. Porque: desalinha o registro e produz erros em cascata.
26. **EVITAR** corrigir manualmente o conteúdo de um arquivo do parceiro. Porque: rompe resumo e assinatura; peça novo arquivo com nova sequência ou acordada explicitamente como reenvio.

## Decisões

| Se | Faça | Senão |
|---|---|---|
| Erro no cabeçalho, rodapé, sequência, resumo ou assinatura | Rejeitar o arquivo todo, gerar retorno técnico e alertar | Seguir para validação de registros |
| Erro de conteúdo em registros isolados e o contrato permite | Rejeição parcial: aplicar válidos, devolver rejeitados com motivo | Se o lote é indivisível (ex.: totais devem fechar entre si), rejeitar o lote ou o arquivo |
| Totais de controle não fecham | Rejeitar o arquivo, não aplicar nada e encerrar a sequência; o corrigido vem com a seguinte | Prosseguir |
| Número de sequência > esperado (lacuna) | Reter em quarentena, alertar e pedir o faltante; processar na ordem quando chegar | Se a ordem não importa ao negócio e o contrato permite, processar e registrar a lacuna |
| Número de sequência ≤ último encerrado e resumo igual | Descartar como duplicata, registrar e devolver o mesmo retorno; se o registro ainda não foi encerrado, retomar o processamento | Se conteúdo difere: incidente, quarentena, contato com o parceiro |
| Sequência igual, resumo diferente | Quarentena e incidente | Tratar como reenvio acordado só com identificação explícita no cabeçalho |
| Parceiro só sabe publicar o arquivo direto no destino final | Exigir convenção de nome temporário + renomeação, ou sinalizador final, e rodapé verificável | Se nada disso é possível, usar espera por estabilidade de tamanho apenas como reforço e validar rodapé e resumo antes de processar |
| Parceiro pode publicar manifesto | Usar manifesto com tamanho, linhas, resumo e sequência de cada arquivo e totais do conjunto, e verificar todos antes de processar | Usar rodapé do próprio arquivo |
| Dados sensíveis ou que passam por intermediários | Cifrar o arquivo para o destinatário e assinar, além do canal cifrado | Canal cifrado com autenticação forte e controle de acesso podem bastar, registrando o risco aceito |
| Precisa de confirmação de negócio por registro | Acuse técnico imediato mais arquivo de retorno de negócio correlacionado por identificador | Se só importa o arquivo ter chegado, apenas acuse técnico |
| O processamento falhou no meio | Retomar do ponto registrado, ou reverter a transação do lote e reprocessar o original; idempotência por registro garante o resultado | Se os efeitos não são reversíveis nem idempotentes, parar e escalar |
| Há necessidade de resposta em segundos | Não usar arquivo; ver [consumo de APIs](./06-consumo-de-apis-de-terceiros.md) e [webhooks](./09-consumo-de-webhooks-de-terceiros.md) | Arquivo é adequado para volume alto com latência tolerada |

> Nota (posição minoritária): parte da prática aceita processar "o que for possível" de arquivos com totais divergentes e conciliar depois. A posição dominante em fluxos financeiros é rejeitar o arquivo cujos controles não fecham, porque a divergência indica perda ou corrupção que a conciliação ([reconciliação](./11-reconciliacao-com-sistemas-externos.md)) só descobriria tarde. Adote a minoritária só com contrato explícito e efeitos reversíveis.

> Nota (posição minoritária): existem leiautes em que o número sequencial pode ser substituído pela data de geração. Para detectar lacuna, a sequência contínua é superior; a data só detecta repetição aproximada.

## Checklist

**Ao planejar**

- [ ] Contrato com leiaute por tipo de registro, codificação, formatos de data, valor e decimal, versão e política de nulos.
- [ ] Cabeçalho com sequência, emissor, destinatário, data, versão; rodapé com contagem e totais, e definição de contagem escrita.
- [ ] Convenção de nome e sequência por parceiro e tipo, com quem controla a numeração e como reiniciar.
- [ ] Mecanismo de entrega atômica combinado (nome temporário e renomeação, sinalizador, manifesto) e limite da garantia conhecido.
- [ ] Política de rejeição por categoria de erro (arquivo todo, lote, registro) e formato do retorno com códigos de motivo.
- [ ] Ciclo de retorno: quem devolve o quê, em que prazo, com que correlação por registro.
- [ ] Integridade e autenticidade: resumo, assinatura e cifragem decididos por sensibilidade; gestão de chaves delegada a [segurança por design](../seguranca-por-design/).
- [ ] Canal seguro, credenciais por parceiro, identidade do servidor verificada.
- [ ] Janela de entrega, prazo de retenção do original e procedimento de reenvio e de reinício de sequência.
- [ ] Volume esperado, tamanho máximo, estratégia de leitura em fluxo e de retomada.
- [ ] Ambiente de teste com arquivos de exemplo, inclusive inválidos (ver [sandbox e testes](./07-sandbox-e-testes-de-integracoes-com-terceiros.md)).

**Ao revisar**

- [ ] Nenhum efeito de negócio é aplicado antes de validar nome, resumo, cabeçalho, sequência e totais.
- [ ] Registro de arquivos recebidos tem unicidade e estados; arquivos originais são imutáveis e arquivados.
- [ ] Arquivo não encerrado é retomado, não tratado como duplicata; arquivo rejeitado encerra a sequência.
- [ ] Lacuna de sequência bloqueia e alerta; duplicata é descartada com registro; sequência igual com conteúdo diferente vira incidente.
- [ ] Processamento por registro é idempotente e retomável.
- [ ] Nomes temporários são ignorados e o fim do arquivo é provado por sinal explícito.
- [ ] Registros rejeitados aparecem no retorno com identificador e motivo estável.
- [ ] Retorno recebido passa pelas mesmas verificações e é correlacionado à remessa.
- [ ] Alertas de ausência, atraso, volume anômalo, rejeição e quarentena envelhecida existem.
- [ ] Segredos fora do código, acesso por parceiro isolado, dados pessoais minimizados e mascarados em logs.

## Antipadrões

| Sinal observável | Correção |
|---|---|
| Consumidor varre a pasta e processa qualquer arquivo novo | Ignorar nomes temporários; processar só com sinal de fim provado e controles validados |
| Arquivo processado "porque o tamanho parou de mudar" | Tratar como reforço; exigir rodapé, manifesto ou resumo |
| Chegada do manifesto dispara o processamento | Verificar cada arquivo do manifesto (tamanho, linhas, resumo, quantidade) antes de processar |
| Sem rodapé ou sem totais | Exigir contagem e totais; sem isso, compensar com manifesto externo |
| Aceitar o rodapé sem recomputar | Recomputar e comparar |
| Mesmo arquivo reprocessado gera lançamentos em dobro | Registro de arquivos com unicidade por sequência e resumo, mais idempotência por registro |
| Lacuna na sequência só descoberta na conciliação do fim do mês | Verificar sequência a cada recebimento e alertar |
| Reinício de sequência sem aviso | Regra contratual de reinício registrada no cabeçalho e alerta no receptor |
| Rejeitar o arquivo inteiro por um registro com erro de domínio, sem retorno detalhado | Rejeição parcial com retorno por registro, quando o contrato permite |
| Aceitar parcialmente arquivo cujos totais não fecham | Rejeitar o arquivo todo |
| Arquivo original editado à mão e reprocessado | Preservar o original; pedir novo arquivo ou reenvio formal |
| Arquivo deletado após processamento | Arquivar imutável com resumo pelo prazo de retenção |
| Credencial compartilhada entre parceiros ou chave de servidor aceita sem verificação | Credencial por parceiro, privilégio mínimo, chave de servidor conferida |
| Arquivo com dado sensível em pasta aberta ou em texto claro em repouso | Cifrar no arquivo ou no armazenamento, restringir acesso e aplicar retenção |
| Parser que assume que todo arquivo é válido | Validar estrutura e domínio por registro, com erros localizados por linha |
| Ausência de arquivo tratada como "sem movimento" | Enviar arquivo vazio com controles; alertar na ausência |
| Mudança de leiaute sem versão | Versão no cabeçalho e convivência de versões |
| Retorno nunca correlacionado | Chave de correlação por registro e tratamento de retorno sem remessa correspondente |

## Exemplo agnóstico

Leiaute de remessa (delimitado, uma linha por registro):

```
H|REMESSA|v2|emissor=A001|destino=B777|seq=000124|gerado=2026-12-01T22:00:00Z
D|1|id=PGT-9001|conta=123|valor_centavos=150000|ref=2026-12-01
D|2|id=PGT-9002|conta=456|valor_centavos=2500|ref=2026-12-01
T|qtd_detalhes=2|soma_valor_centavos=152500|hash_ids=<soma dos ids numéricos>
```

Entrega do emissor:

```
escrever em "remessa_A001_B777_000124.dat.tmp"
calcular resumo criptográfico forte do arquivo final
renomear para "remessa_A001_B777_000124.dat"   // na mesma unidade de armazenamento
publicar manifesto: {arquivo, bytes, linhas, resumo, seq}
```

Recepção:

```
funcao receber(arquivo):
    se nome termina com sufixo temporário: ignorar; fim
    // falhas antes do registro não consomem a sequência: o mesmo arquivo pode ser entregue de novo
    se resumo(arquivo) != manifesto.resumo ou bytes != manifesto.bytes: QUARENTENA("transferência"); fim
    se não verificar_assinatura(arquivo): recusar("autenticidade"); alertar; fim

    r = registro_arquivos.buscar(parceiro, tipo, arquivo.seq)
    se r existe:
        se r.resumo != resumo(arquivo): QUARENTENA + incidente; fim
        se r.estado em (PROCESSADO, REJEITADO): registrar duplicata; reenviar o retorno de r; fim
        // RECEBIDO ou EM_PROCESSAMENTO: não é duplicata, é trabalho a concluir
    senão:
        esperado = ultimo_encerrado(parceiro, tipo) + 1
        se arquivo.seq > esperado: RETER("lacuna"); alertar; fim      // reavaliado quando a sequência avança
        se arquivo.seq < esperado: QUARENTENA("retrocesso"); fim
        arquivar_original_imutavel(arquivo)                           // antes do registro que aponta para ele
        registro_arquivos.inserir_se_ausente(arquivo, estado=RECEBIDO, linha_atual=0)  // único (parceiro, tipo, seq)
    processar(parceiro, tipo, arquivo.seq)

funcao processar(parceiro, tipo, seq):
    // atualização condicional: estado em (RECEBIDO, EM_PROCESSAMENTO) e reserva nula ou vencida;
    // grava EM_PROCESSAMENTO, reservado_ate = agora + PRAZO, geracao += 1
    r = reservar(parceiro, tipo, seq)
    se r é nulo: fim                                                  // outro processador tem a posse

    // passada 1: só leitura, sobre o original arquivado; numa retomada, refaz e dá o mesmo resultado
    qtd = 0; soma = 0; erros = []
    para cada linha detalhe em fluxo:
        qtd += 1; soma += valor
        se registro_invalido(linha): erros.adicionar(linha.n, codigo)
    se qtd != T.qtd ou soma != T.soma: encerrar(r, REJEITADO, "controle"); fim
    se qtd > 0 e existe outro arquivo PROCESSADO do parceiro e tipo com o mesmo resumo de detalhes:
        encerrar(r, REJEITADO, "conteúdo repetido"); fim

    // passada 2: aplica a partir do ponto gravado
    para cada lote de N registros com linha.n > r.linha_atual:
        transacao:
            // SE geracao == r.geracao; zero linhas = perdeu a posse: desfaz e termina
            atualizar registro: linha_atual = última linha do lote, reservado_ate = agora + PRAZO
            para cada linha do lote:
                se válida: resultado = aplicar_idempotente(chave = id de negócio)
                gravar resultado_linha(seq, linha.n, ACEITO ou REJEITADO, motivo)
    encerrar(r, PROCESSADO)

funcao encerrar(r, estado, motivo):
    transacao:                                                        // SE geracao == r.geracao
        atualizar registro: estado, motivo
        ultimo_encerrado(parceiro, tipo) = r.seq                      // rejeitado também encerra
        inserir retorno_a_enviar(referencia = r.seq, seq_retorno = próxima)
    // outra rotina monta o retorno a partir de resultado_linha e o envia até confirmar

varredor periódico:
    processar os registros RECEBIDO ou EM_PROCESSAMENTO com reserva nula ou vencida
    receber de novo os arquivos retidos cuja sequência agora é a esperada
```

Retorno:

```
H|RETORNO|v2|emissor=B777|destino=A001|seq=000087|ref_remessa=000124
D|1|id=PGT-9001|status=ACEITO
D|2|id=PGT-9002|status=REJEITADO|motivo=CONTA_INEXISTENTE
T|qtd_detalhes=2|aceitos=1|rejeitados=1
```

Percurso sob falha:

- Queda no meio dos lotes: o varredor, ou a reentrega do arquivo, retoma de `linha_atual`. Efeito e progresso do lote são confirmados juntos.
- Queda depois do último lote: a retomada não acha linhas a aplicar e encerra.
- Queda depois de encerrar: o retorno já está gravado para envio.
- Arquivo 124 rejeitado por controle: a sequência avança, e o 125 corrigido é o esperado.
- Arquivo 126 chega enquanto o 125 está em processamento: fica retido e o varredor o recebe quando o 125 encerra.

Reprocessamento: um operador solicita reprocessar a remessa 000124; o sistema relê o original arquivado, confere o resumo registrado e reaplica com a mesma idempotência por registro, gravando quem pediu, quando e o resultado. Um arquivo corrigido pelo parceiro entra como nova remessa com nova sequência e referência à anterior.

## Referências

**Livros**

- Gregor Hohpe e Bobby Woolf, *Enterprise Integration Patterns*, cap. 2 "Integration Styles", padrão File Transfer — https://ptgmedia.pearsoncmg.com/images/0321200683/samplechapter/hohpech02.pdf (capítulo de amostra da editora aberto, mas o PDF não pôde ser decodificado; texto lido apenas indiretamente, citado por conhecimento consolidado, corroborado pela página do padrão abaixo e pelas demais fontes) — embasa: definição do estilo de transferência de arquivos, a necessidade de processar e transformar arquivos e a comparação com banco compartilhado, chamada remota e mensageria.

**Artigos/papers**

- M. Ylonen e C. Lonvick (IETF), RFC 4251, *The Secure Shell (SSH) Protocol Architecture* — https://www.rfc-editor.org/rfc/rfc4251 — embasa: confidencialidade, integridade, autenticação de servidor e cliente em canal seguro de transferência, e o risco de aceitar chave de servidor sem verificação.

**Blogs**

- Documentação técnica de transferência de arquivos, "partially uploaded files" — https://www.files.com/docs/clients-and-protocols/sftp/partially-uploaded-files — embasa: arquivo parcial por desconexão, cliente que fecha após abortar, nome temporário com renomeação e ressalva de que não prova completude.

**Sites/guias de referência**

- Enterprise Integration Patterns, padrão File Transfer — https://www.enterpriseintegrationpatterns.com/patterns/messaging/FileTransferIntegration.html — embasa: definição do padrão, escolha de formato e padrões relacionados.
- Documentação de arquivo de controle de transferência (campos de nome, sequência, tamanho, linhas, resumo e totais do conjunto; manifesto pode chegar antes dos dados) — https://experienceleague.adobe.com/en/docs/audience-manager/user-guide/implementation-integration-guides/receiving-audience-data/batch-outbound-data-transfers/transfer-control-files — embasa: manifesto, totais e verificação de completude e integridade.
- Documentação de validação de acordos EDI (duplicidade de números de controle de intercâmbio, grupo e documento, com janela em dias) — https://learn.microsoft.com/pt-pt/biztalk/core/agreement-properties-validation — embasa: detecção de duplicidade por número de controle com janela temporal.
- Documentação de problemas conhecidos de acuses EDI (acuse técnico versus resultado de negócio, aceito com ressalvas, rejeição por duplicata ou erro de envelope) — https://learn.microsoft.com/en-us/biztalk/core/known-issues-with-edi-acknowledgments — embasa: distinção entre acuse técnico e retorno de negócio e cuidado com status aceito parcial.
