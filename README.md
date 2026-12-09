<div align="center">

<h1>🧭 Atlas de Engenharia</h1>

**Aprenda a planejar a arquitetura de um sistema decidindo de verdade, com a consequência na tela antes da explicação.**

<a href="https://viniciuscandeia.com.br/atlas-de-engenharia/"><img src="docs/readme/caso.png" alt="Encurtador de URL no passo 10 de 12: trilha de módulos à esquerda, painel de métricas no topo, diagrama isométrico com usuário, App em três módulos, banco relacional, site de destino e estacionamento de decisões, e o texto do passo à direita" width="800"></a>

**[Abrir o site →](https://viniciuscandeia.com.br/atlas-de-engenharia/)**

</div>

## 👋 O que é

Duas coisas no mesmo repositório:

- **O site**: uma trilha de 28 módulos, do iniciante ao avançado, mais dois extras. Cada módulo tem lições curtas e fecha com um estudo de caso guiado: você recebe um pedido real ("faz um encurtador de links"), toma as decisões de arquitetura e vê o efeito de cada escolha num diagrama vivo e num painel de métricas. Só depois vem a explicação.
- **O atlas**: uma base de conhecimento em markdown com 31 assuntos de engenharia de sistemas, de requisitos a custo, independente de tecnologia. Foi escrita para agentes de IA que projetam e revisam sistemas, e também serve para pessoas que querem um guia direto e com fontes.

O site foi feito para quem **não sabe nada de arquitetura ainda**: todo termo técnico é explicado no passo em que aparece pela primeira vez. Sem conta e sem rastreamento.

## 🗺️ A trilha

| # | Módulo | Nível |
|--:|--------|-------|
| 1 | Fundamentos | iniciante |
| 2 | Contas e permissões | iniciante |
| 3 | Dados que não se corrompem | iniciante |
| 4 | Arquivos e segundo plano | iniciante |
| 5 | Ver o sistema | intermediário |
| 6 | Mudar sem derrubar | intermediário |
| 7 | Dinheiro e parceiros | intermediário |
| 8 | Abrir a API para outros | intermediário |
| 9 | Do lado do usuário | intermediário |
| 10 | Serviços e mensagens | intermediário |
| 11 | Aguentar falhas | intermediário |
| 12 | Copiar para ler mais | intermediário |
| 13 | Quando um banco não basta | intermediário |
| 14 | Buscar e ranquear | intermediário |
| 15 | Custo | intermediário |
| 16 | Tempo real | avançado |
| 17 | Editar junto | avançado |
| 18 | Mapas e localização | avançado |
| 19 | Vídeo e arquivos grandes | avançado |
| 20 | Muitos clientes | avançado |
| 21 | Vender como serviço | avançado |
| 22 | Dados para decidir | avançado |
| 23 | IA como peça | avançado |
| 24 | Agentes | avançado |
| 25 | Evoluir a arquitetura | avançado |
| 26 | Escala global e desastres | avançado |
| 27 | Extra: design de código | intermediário |
| 28 | Extra: produto e times | intermediário |

Publicado até agora: o módulo 1 (cinco lições e dois casos), o módulo 2 (oito lições e um caso), o módulo 3 (nove lições e um caso), o módulo 4 (dez lições e dois casos: o álbum de fotos e a segunda parte do encurtador), o módulo 5 (seis lições e um caso), o módulo 6 (sete lições e um caso), o módulo 7 (oito lições e um caso), o módulo 8 (nove lições e um caso), o módulo 9 (sete lições e um caso), o módulo 10 (dez lições e um caso), o módulo 11 (nove lições e um caso), o módulo 12 (sete lições e um caso), o módulo 13 (cinco lições e um caso), o módulo 14 (seis lições e um caso), o módulo 15 (oito lições e um caso), que fecha a base, o módulo 16 (seis lições e um caso), o módulo 17 (seis lições e um caso), o módulo 18 (sete lições e um caso), o módulo 19 (cinco lições e um caso), o módulo 20 (oito lições e um caso), o módulo 21 (oito lições e um caso), o módulo 22 (nove lições e um caso), e os extras 27, Design de código (oito lições e um caso), e 28, Produto e times (oito lições e um caso). São 210 lições e 29 casos planejados, que entram um por vez; o roteiro está em [`docs/planejamento/trilha.md`](docs/planejamento/trilha.md).

## 🧭 O encurtador, em duas partes

**Encurtador de URL** (módulo 1): 12 passos, 7 decisões (2 de revisão e prática), cerca de 15 minutos. Do pedido vago ao sistema no ar.

| # | Passo | Tipo |
|--:|-------|------|
| 1 | Faz um encurtador igual àquele famoso | ▲ problema |
| 2 | Lembra do mural? | ◆ revisão |
| 3 | O que precisa ser bom? | ◆ decisão |
| 4 | Conta de guardanapo | ● solução |
| 5 | Decidir agora ou adiar com gatilho | ◐ trade-off |
| 6 | Por onde começar a estrutura? | ◆ decisão |
| 7 | Onde guardar os links? | ◆ decisão |
| 8 | Como gerar o código curto? | ◆ decisão |
| 9 | Redirecionamento permanente ou temporário? | ◆ decisão |
| 10 | Esqueleto ambulante no ar | ● solução |
| 11 | O número do pedido | ◆ prática |
| 12 | No ar, medido e com o estacionamento cheio | ■ resumo |

**Encurtador de URL: o crescimento** (módulo 4): 10 passos, 5 decisões (2 de revisão e prática), cerca de 15 minutos. Seis meses depois: golpistas, cliques para contar e um link viral.

| # | Passo | Tipo |
|--:|-------|------|
| 1 | O encurtador no ar | ● solução |
| 2 | Lembra do primeiro caso? | ◆ revisão |
| 3 | Semana 3: o domínio entrou numa lista de bloqueio | ▲ problema |
| 4 | Como conter o abuso? | ◆ decisão |
| 5 | O produto quer contar cliques | ◆ decisão |
| 6 | Mês 6: as metas estouraram | ▲ problema |
| 7 | O que fazer agora? | ◆ decisão |
| 8 | O que ganhamos e o que pagamos | ◐ trade-off |
| 9 | Os ingressos do show | ◆ prática |
| 10 | Decisões registradas | ■ resumo |

## ⌨️ Como estudar

1. Abra o [site](https://viniciuscandeia.com.br/atlas-de-engenharia/) e comece pela primeira lição, que explica a tela.
2. Leia o passo à direita. Termos novos aparecem no bloco **Conceitos novos**; nas decisões, ele vem junto com a resposta, para não entregá-la antes.
3. Nos passos ◆, escolha uma opção e **confirme**. O diagrama e o painel mostram o que a escolha causa. As opções mudam de ordem a cada visita.
4. Errou? Você vê só a consequência da sua escolha: **experimente outra** ou peça **a recomendada e o porquê**.
5. Termos já ensinados aparecem sublinhados no texto e levam à página de conceitos.
6. Esqueceu uma palavra? O **Glossário** no topo reúne tudo o que já apareceu, e a página **Conceitos** junta os termos da trilha inteira.
7. Quer ir mais fundo? Cada passo aponta para os tópicos do atlas.

## ✨ Recursos

| | |
|---|---|
| 🧊 **Diagrama isométrico vivo** | cresce a cada passo; o que entrou, mudou ou saiu ganha marca |
| ✉️ **Caminho da requisição** | um cartão percorre as ligações na ordem, com pausa e câmera lenta |
| 📊 **Painel de métricas** | pico de acessos, latência p99, disponibilidade, custo, comparados com as metas |
| 📚 **Conceitos antes do uso** | cada termo explicado no passo em que aparece, mais um glossário |
| 🔀 **Todas as consequências** | as opções que você não escolheu também são explicadas |
| 🔎 **Busca** | em lições, casos, atlas e conceitos, com filtro por seção |
| 📖 **Atlas no site** | os 31 assuntos inteiros, com links entre os textos |
| 🧾 **Página de conceitos** | todo termo, onde é ensinado e onde reaparece |
| ☰ **Trilha do curso** | módulos, itens e progresso; fixa à esquerda em tela larga, em gaveta nas outras |
| 🌐 **Interface em inglês** | em `/en/`; o conteúdo segue em português |
| 🌗 **Tema claro e escuro** | troca com revelação circular |
| 💾 **Progresso local** | fica só no seu navegador |
| 🐢 **Movimento reduzido** | respeita a preferência do sistema e tem botão próprio |

## ✅ Fidelidade

O atlas não é texto de memória:

- cada tópico tem **pelo menos 4 fontes, de 3 tipos, com 1 livro**, e todas foram de fato consultadas;
- o registro de todas as fontes abertas fica em `_pesquisa/fontes/`;
- nomes de produto só aparecem nas referências: as regras valem para qualquer stack;
- quando as fontes divergem, o tópico adota a posição dominante e registra a minoritária;
- `python3 _pesquisa/verificar.py <assunto>` confere seções, frontmatter, mínimo de fontes, nomes de produto e links internos.

No site, as contas de carga e espaço (por exemplo, 100 mil acessos por dia, ou 1,16 por segundo) são calculadas; latência, disponibilidade e custo são **valores ilustrativos**, plausíveis, para comparar opções.

## 📖 O atlas para agentes

1. Abra o [`INDICE.md`](INDICE.md): os 31 assuntos, quando ler cada um, uma sequência sugerida para planejar um sistema novo, um mapa de problemas clássicos (encurtador, feed, chat, rate limiter e outros) com os tópicos a ler para cada um, e um índice das leis e princípios nomeados (Conway, Little, Gall, Tesler e outros) apontando onde cada um é explicado.
2. Entre no `INDICE.md` do assunto: regras-núcleo, mapa de tópicos e ordem de leitura por cenário.
3. Leia só os tópicos de que precisa.

Para usar com um agente, aponte para o `INDICE.md` da raiz (por exemplo, no `CLAUDE.md` ou num prompt de sistema) e deixe que ele navegue pelos links.

Todo tópico segue o [modelo](_pesquisa/modelo-topico.md): **Conceitos**, **Regras** (DEVE, DEVERIA, EVITAR, cada uma com o porquê), **Decisões** (se, faça, senão), **Checklist**, **Antipadrões**, **Exemplo agnóstico** e **Referências**. Um tópico com mais de cerca de 500 linhas vira subpasta com seu próprio `INDICE.md`.

## 🚀 Rodar o site localmente

Você precisa de **Node 22.23.4 ou mais novo**.

```sh
git clone https://github.com/viniciuscandeia/atlas-de-engenharia.git
cd atlas-de-engenharia/site
npm install
npm run dev        # http://localhost:4321/atlas-de-engenharia/
```

A busca só funciona sobre o build (`npm run build && npm run preview`). Deploy, domínio e armadilhas estão no [README do site](site/README.md).

## ♿ Acessibilidade

- Navegação por teclado, inclusive as setas ← → entre os passos;
- o diagrama tem equivalente em texto: **Componentes e ligações** e o caminho da requisição;
- animações respeitam `prefers-reduced-motion` e podem ser desligadas no botão **Reduzir animações** da barra do passo;
- contraste conferido por script nos dois temas (`npm run check:contrast`), e links internos por outro (`npm run check:links`);
- layout que se adapta ao celular.

## 🔒 Privacidade

Nada sai do seu navegador. Sem contas, sem rastreadores, sem cookies. Tema, preferência de movimento e progresso ficam no `localStorage`, com o prefixo `pd:v1:`.

## 🛠️ Desenvolvimento

```
INDICE.md              porta de entrada do atlas: assuntos, status e ordem de planejamento
assuntos/<assunto>/    INDICE.md do assunto e um arquivo (ou subpasta) por tópico
entrevistas/           85 perguntas de entrevista técnica com resposta modelo + 60 casos reais de empresas
_pesquisa/             escopo e fronteiras dos assuntos, tópicos planejados, fontes e verificador
site/                  o site (Astro + React); casos em site/src/cases/
docs/                  decisões, planejamento visual e a imagem deste README
```

Para o atlas: um agente define os tópicos de cada assunto a partir de [`_pesquisa/assuntos.json`](_pesquisa/assuntos.json); um agente por tópico pesquisa e escreve seguindo o modelo; o verificador confere o resultado.

Para o site: veja o [README do site](site/README.md) (rodar, checar, publicar, adicionar um caso) e o [DESIGN.md](site/DESIGN.md).

A imagem deste README é uma captura do site:

```sh
cd site && npm run build && npm run preview &
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --window-size=1440,900 --virtual-time-budget=4000 --screenshot=../docs/readme/caso.png \
  "http://localhost:4321/atlas-de-engenharia/casos/encurtador-de-url/"
```

## 📜 Licença

Duas licenças ([LICENSE](LICENSE)): o código (`site/` e scripts) é [MIT](LICENSE); o conteúdo (`assuntos/`, `INDICE.md`, `docs/` e os textos dos estudos de caso) é [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br).
