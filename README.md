# Atlas de Engenharia

Base de conhecimento em markdown sobre **técnicas** de engenharia de sistemas, independente de tecnologia. Ela foi escrita para agentes de IA que projetam, constroem e revisam sistemas, e também serve para pessoas que querem um guia direto e com fontes.

Aqui não há código de produto. O objetivo é reunir o conhecimento necessário para construir um sistema bem feito: modelagem de dados, arquitetura, design de código, escalabilidade, resiliência, segurança, testes, operação, custo e outros assuntos.

## Como usar

1. Abra o [`INDICE.md`](INDICE.md). Ele lista os 30 assuntos, informa quando ler cada um e mostra o status de cada assunto.
2. Entre no `INDICE.md` do assunto. Lá estão as regras-núcleo, o mapa de tópicos e a ordem de leitura por cenário.
3. Leia só os tópicos de que precisa.

Para usar com um agente, aponte o agente para o `INDICE.md` da raiz, por exemplo com uma referência no `CLAUDE.md` ou num prompt de sistema, e deixe que ele navegue pelos links.

## Formato de cada tópico

Todo tópico segue o mesmo modelo ([`_pesquisa/modelo-topico.md`](_pesquisa/modelo-topico.md)):

- **Conceitos**: definições e modelo mental.
- **Regras**: numeradas, no formato DEVE, DEVERIA ou EVITAR, cada uma com o porquê.
- **Decisões**: tabela com as colunas "se", "faça" e "senão".
- **Checklist**: o que conferir ao planejar e ao revisar.
- **Antipadrões**: o sinal observável e a correção.
- **Exemplo agnóstico**: pseudocódigo ou esquema neutro.
- **Referências**: livros, artigos, blogs e guias que foram de fato consultados. Cada tópico tem pelo menos 4 fontes, de pelo menos 3 tipos, com pelo menos 1 livro.

O texto evita nomes de produto: tecnologias específicas aparecem só nas referências. Quando as fontes divergem, o tópico adota a posição dominante e registra a minoritária em uma nota.

Um tópico que passa de cerca de 500 linhas vira uma subpasta, com seu próprio `INDICE.md`.

## Estrutura

```
INDICE.md              porta de entrada: assuntos, status e ordem de planejamento
assuntos/<assunto>/    INDICE.md do assunto e um arquivo (ou subpasta) por tópico
_pesquisa/             bastidores: escopo dos assuntos, tópicos planejados,
                       registro das fontes abertas e verificador
```

## Como o conteúdo é produzido

Para cada assunto, um agente define a lista de tópicos a partir do escopo e das fronteiras registradas em [`_pesquisa/assuntos.json`](_pesquisa/assuntos.json). Em seguida, um agente por tópico pesquisa na web e escreve o arquivo seguindo o modelo. Por fim, o script [`_pesquisa/verificar.py`](_pesquisa/verificar.py) confere:

- as seções e o frontmatter;
- o mínimo de fontes;
- a ausência de nomes de produto fora das referências;
- os links internos.

```bash
python3 _pesquisa/verificar.py <assunto>
```

## Status

Os assuntos são escritos em rodadas. O status de cada um, pronto ou pendente, fica na tabela do [`INDICE.md`](INDICE.md).
