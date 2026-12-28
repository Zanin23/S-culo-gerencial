# MANAGEMENT CENTURY — Estratégia empresarial

Jogo de **negócios em tempo real** para navegador. Você dirige o **Grupo Concórdia**, começa pequeno com um carrinho de comida ou café, lucra todo dia, melhora o negócio e abre em novas cidades e países até virar o maior grupo. Três grupos rivais fazem o mesmo ao mesmo tempo.

O tabuleiro é o **mapa-múndi real**: qualquer país pode ser selecionado para ver dono, mercado e caminho de entrada; países neutros podem ser licenciados, vizinhos mais barato/rápido e distantes direto por preço maior. São 231 países, 4.502 províncias e **5.759 cidades** a partir de dados geográficos do Natural Earth. As 1.203 principais viajam no pacote; as outras 4.556 chegam sob demanda quando você aproxima o mapa, sem pesar no carregamento.

Antes de começar, você **funda a sede**: busca qualquer cidade do mundo, vê a maquete 3D e marca o lote. O país escolhido vira seu país inicial e um vizinho vira o segundo mercado. Depois, a sede pode mudar apenas para cidades de países onde você já tem licença.

> MVP funcional e jogável. Todos os números da interface vêm do mesmo motor determinístico que move as companhias rivais. Não há telas simuladas nem jogadores fictícios.
>
> O globo exige WebGL. Sem ele — ou a pedido — o mesmo estado é exibido na **carta plana 2D**, com a mesma seleção de países, províncias e cidades.

---

## Como executar

```bash
npm install
npm run dev          # http://localhost:5173
```

Build de produção e testes:

```bash
npm run build        # typecheck (tsc -b) + Vite
npm test             # motor + smoke tests de interface (jsdom)
npm run preview      # serve o build em http://localhost:4173
```

Requisitos: Node 20+ e um navegador moderno (Chromium, Firefox ou Safari atuais). Não é necessário backend, conta ou chave de API.

---

## Como jogar

1. **Fundar o grupo** no menu (ou retomar uma campanha salva).
   - Busque qualquer cidade do mundo para a sede e clique num lote dourado.
   - Confirme em **Fundar a sede**. Você cai direto em **Meus negócios**, com o tempo já correndo.
2. Siga a barra de próximo passo: **abrir negócio → lucrar todo mês → melhorar → abrir em novas cidades e países → virar o maior grupo**.
3. O tempo é contínuo: 1 dia por segundo na velocidade normal, mês em 30 segundos. Pause, acelere ou use `Espaço`. O caixa recebe 1/30 do resultado mensal todo dia; obras, licenças, rivais, mercado e eventos fecham no fim do mês.
4. Clique em qualquer país do mapa para ver dono, mercado e o que dá para fazer ali. Em **Meus lugares**, clique na sede ou num negócio para abrir a cidade dele em 3D.
5. Vença alcançando **360 pontos de tamanho do grupo** antes de um rival. Seis meses seguidos no vermelho com caixa zerado encerram o grupo.

### Controles

| Ação | Como |
| --- | --- |
| Escolher cidade-sede | Menu → Fundar o grupo → buscar cidade ou país |
| Escolher lote | Clique num lote dourado na maquete |
| Orbitar/zoom da cidade | Arrastar / roda do mouse; botão direito ou Shift para panorâmica |
| Pisos do corte da sede | Botões **1–4** no canto superior esquerdo da maquete |
| Câmera da cidade | Arrastar para orbitar, roda para zoom, **+ / − / recentrar** à direita da maquete |
| Entrar no prédio | Aba Cidade → Interior (ou duplo clique na fachada) |
| Percorrer o atlas | Arrastar |
| Girar o globo | Arrastar (modo Globo) |
| Aproximar/afastar | Roda do mouse, pinça ou botões `+` / `−` |
| Selecionar país | Clique no país; duplo clique foca e carrega províncias |
| Selecionar província/estado | Clique na divisão interna do país focado |
| Selecionar cidade | Clique no marcador de cidade (camada “Mostrar cidades”) |
| Trocar atlas / globo / carta | Botões **Atlas · Globo · Carta** no canto superior direito |
| Localizar país, província ou cidade | Seletores no canto superior esquerdo (também acessíveis por teclado) |
| Painel da companhia | Clique no fundo do mapa / botão “Painel da companhia” |
| Trocar de tela | Barra lateral; teclas `1`–`9` (telas principais), `U` (construção) e `0` (relatório) |
| Pausar/continuar o tempo | Botões ⏸ ▶ ▶▶ ▶▶▶ no topo ou `Espaço` |
| Voltar ao mapa | `Esc` |
| Manual | `H` ou botão “Ajuda” |

Navegação principal: Mundo, Meus lugares, Negócios, Melhorias, Finanças e Metas. O menu **Mais** guarda Melhorias do país, Países novos, P&D, Acordos, Relatório e Ajustes.

---

## O que está implementado

### Cidade 3D e fundação da sede
- **Cidade 3D em escala de quarteirão** sobre um recorte de 6,8 × 6,8 km em torno do centro real: a câmera mora perto (vista padrão de ~1 km, afastamento máximo de 1,6 km), com chão urbano bege, asfalto escuro com faixa central e faixa de pedestre, calçada clara contornando cada quadra, verde só em parque e quintal, carros e postes nas vias, fachadas com vidro escuro legível, placa e toldo no comércio e telhados coloridos. São **3 a 7 mil volumes** grandes e alinhados à frente da quadra — nada de gramado infinito com farelo.
- **Zonas com identidade**: centro financeiro de torres agrupadas sobre embasamento, bairros de casas geminadas em fita contínua com quintal no miolo, distrito industrial de naves longas e baixas e periferia rarefeita que se dissolve em terreno livre — a hierarquia se lê sem nenhuma camada de informação. Cada quadra é ocupada por frentes contínuas para a rua, nunca por pontos soltos.
- **Catálogo enxuto de modelos**: 18 tipologias reutilizáveis (torres em três silhuetas, escritórios, prédios, sobrados, casas, galpões, fábrica e marco), com fachada de janela, pele de vidro ou habitação em escala métrica real, cobertura própria (laje, duas águas, quatro águas, shed ou coroa) e coroamento. A variação vem de escala, cor e combinação — não de sorteio caótico.
- **Terreno real**: a linha de costa, os rios e os lagos vêm do recorte do Natural Earth 10m (Lisboa mostra o Tejo; Sevilha e Córdoba, o Guadalquivir; Funchal e Las Palmas, a orla).
- **Ruas e quarteirões gerados** a partir dessa base: avenidas radiais a partir do centro, anéis viários, malha ortogonal por distrito e centros de bairro — sempre recortados pela água.
- **Escolha do lote**: 16 lotes livres por cidade, marcados com anel dourado, pino e etiqueta numerada flutuante; o distrito (Centro / Expansão / Periferia) define o bônus permanente da capital (+10% comércio, +8% indústria/extração ou +14% defesa). Depois da fundação, os lotes não escolhidos ganham prédios comuns e a sede se destaca com etiqueta “SEDE · CONCÓRDIA”, anel e feixe de luz.
- **Corte da sede no estilo casa de bonecas**: a torre da sede vira uma maquete de quatro pisos empilhados, com planta mobiliada (átrio, escritório aberto, salas de reunião, direção), paredes envidraçadas e **paredes que somem quando ficam entre a câmera e o interior** — só o rodapé de corte continua, como em The Sims. Os botões de piso mostram do térreo até a direção, com a câmera reenquadrando o piso em foco; a luz e o mapa de sombras se aproximam junto.
- **Câmera**: órbita, zoom, panorâmica com botão direito/Shift e controles `+` / `−` / recentrar; modos **Cidade**, **Sede** (corte) e **Interior** (sala de comando com vista real para os prédios vizinhos pelas janelas).
- **Sede que cresce na cidade**: o prédio nasce como escritório de presença marcante na quadra e ganha embasamento, torres escalonadas, anel dourado, heliponto, jardins, postes e bandeiras conforme as expansões compradas. A altura, o volume e os detalhes vêm do estágio salvo na campanha.
- **Luz e desempenho**: céu azul claro, sol alto e suave com sombra coerente (o mapa de sombra acompanha o zoom) e exposição única. A cidade é dividida em blocos de ~425 m com **LOD**: longe, massa instanciada; perto da câmera, modelos detalhados mesclados por bloco (fachada, telhado, placa e coroamento), montados sob demanda e nunca por quadro. Carros, postes e árvores também são instanciados.
- **Minimapa** e planta 2D determinística como fallback sem WebGL — com parques, copas de árvore, orla e o mesmo traçado da maquete; o jogo continua jogável.

### Direção de arte — mundo low-poly e HUD flutuante
- **Identidade**: MANAGEMENT CENTURY é jogado sobre um **mundo 3D low-poly limpo e colorido** (estilo Capital Rift): cidade vista de cima em ângulo, cores vivas e claras, prédios simples com telhados coloridos, verde/água/estradas legíveis. Sobre o mundo flutua um **HUD minimalista** de vidro fosco escuro — pílulas e cards translúcidos com blur e cantos bem arredondados.
- **Tipografia**: **Inter Variable** em tudo, com algarismos tabulares nos números do HUD; poucos números grandes e legíveis em vez de chips apertados.
- **Paleta**: HUD em ardósia escura translúcida (`rgba(13,22,40,.78)` com blur), acento verde-dinheiro/esmeralda `#10b981`/`#34d399` e âmbar `#f59e0b` para alertas; mundo com oceano azul `#4db8e8`, terra em verdes/tons naturais saturados e cores de companhia vivas (esmeralda, âmbar, violeta, vermelho).
- **Glifos desenhados no projeto** (`src/ui/art/Glyph.tsx`): um conjunto único de 32×32 para terrenos, estruturas e linhas de negócio — sem emojis nem bibliotecas misturadas.
- **Presença legível**: cada companhia pinta o território com a sua cor viva e contorno próprio; países neutros licenciáveis ganham destaque âmbar e a seleção é destacada em branco/âmbar.
- **Superfícies**: cards e pílulas de vidro fosco com cantos bem arredondados, sombras suaves e estados explícitos (`state-tag--ready/locked/busy/done/event`). O tema vive em `src/ui/theme/modern.css`, carregado depois de `index.css`.
- **Movimento discreto**: fumaça nas capitais, bandeiras, navios em rotas marítimas, anel de seleção e transições de 180 ms — tudo respeitando `prefers-reduced-motion`.

### Atlas-múndi, globo e carta
- **Leitura principal**: atlas em SVG (equirretangular, 360×180 unidades) com oceano azul, terra em tons naturais saturados por terreno, fronteiras claras discretas e graticula leve. Pan por arrasto, zoom por roda (1×–11×), foco automático no país e seleção de país, província e cidade.
- **Detalhe sob demanda**: com um país em foco, as províncias reais são desenhadas e clicáveis; as cidades viram conjuntos urbanos ilustrados a partir de 1,35× e viram pinos discretos no mundo inteiro.
- **Globo WebGL** (three.js) com países extrudados, atmosfera e estrelas, e **carta plana 2D** como alternativa acessível — os três modos compartilham o mesmo estado, a mesma seleção e o mesmo painel contextual.
- **Arrasto e zoom sem re-render**: a câmera é escrita direto no `viewBox` (um write por quadro) e a terra é "assada" em ~20 caminhos (um por terreno, um por companhia) em vez de ~1.200. Durante o gesto o CSS troca os padrões de terreno por lavagem lisa e esconde rótulos; o React só re-renderiza 240 ms depois que o gesto assenta.
- **Tela limpa**: no mundo inteiro só aparecem as maiores capitais nomeadas, sem rótulos de cidade, sem linhas de rumo e com graduação de 30° em 30°. Aproximando, os detalhes entram em camadas.
- **231 países** selecionáveis; **4.502 províncias/estados** e **5.759 cidades** como camadas selecionáveis. As 1.203 principais viajam no pacote; as demais chegam em `public/atlas/cities-detail.json` quando o mapa aproxima ou a lista de cidades é aberta. A geometria do país é carregada sob demanda (`public/atlas/geo/{ISO}.json`).
- Localizador com três seletores (país → província → cidade) resolve o problema de clicar em países minúsculos e serve de caminho acessível por teclado.
- Tooltip com terreno ilustrado, dono, população, terreno e valor estratégico.
- Cada país possui terreno, vantagem natural, população, insatisfação, valor estratégico, espaços e melhorias do país (níveis 0–3).
- Painel do país com resumo, melhorias e ações: dono, mercado, licença, negócios do país e caminho quando ainda não dá para entrar.

### Economia e tempo real
- **Relógio contínuo**: normal = 1 dia/segundo (mês em 30s), rápido = 3 dias/segundo, muito rápido = 10 dias/segundo. `Espaço` pausa/continua. O motor continua determinístico por tick de 1 dia; o fechamento mensal roda obras, licenças, IA rival, mercado, eventos e insolvência.
- **Caixa inicial**: R$ 4 milhões. Sem negócio, o resultado inicial fica positivo mas pequeno; abrir e melhorar negócios é o que faz o caixa subir de verdade.
- Cada decisão mostra custo, lucro por mês e payback em meses calculado pelo motor. Eventos não travam o relógio; nas configurações dá para pausar quando surgir decisão importante.

### Negócios e melhorias
- **15 tipos de negócio**, do pequeno ao gigante: carrinho de comida, café, loja de bairro, restaurante, farmácia, academia, mercado, fazenda, escritório de serviços, hotel, banco e seguros, fábrica, shopping center, porto e fábrica de automóveis.
- Desbloqueio progressivo por negócios abertos e pontos de tamanho do grupo. Setores antigos continuam válidos em saves antigos.
- Cada negócio pode ampliar tamanho, prédio maior, novidades, **equipe**, **marketing** e **qualidade** (níveis 0–3), sempre com custo, ganho mensal e payback.
- A sede sobe por quatro estágios e aparece etiquetada na cidade 3D. Negócios em outras cidades também aparecem etiquetados na cidade deles e na lista **Meus lugares**; no atlas/carta, marcadores clicáveis levam à cidade. No globo, os chips de lugares cumprem esse papel.
- Melhorias do país explicam o efeito em uma frase: por exemplo, Logística dá +4% de receita aos negócios do país por nível; Escritório Central libera mais países; Segurança reduz perdas/insatisfação.

### Países novos e rivais
- Clique em qualquer país: a ficha mostra dono, mercado, custo/prazo da licença ou o motivo de não poder entrar.
- País neutro vizinho: licença em 1 mês. País neutro distante: entrada direta em 2 meses, pagando prêmio. País de rival não pode ser licenciado; o caminho é negociar acordos.
- Três grupos rivais usam o mesmo catálogo, desbloqueios, melhorias e licenças, agindo no fechamento de cada mês.
- Seis meses seguidos no vermelho com caixa zerado encerram o grupo.

### Interface e persistência
- Barra de próximo passo sempre visível, com botão direto para a ação. Primeiros passos guiados ensinam jogando, sem modal de tutorial bloqueando.
- HUD com data, controles de velocidade, caixa, lucro/mês, negócios, países e pontos.
- Save automático no `localStorage`, exportação/importação JSON versionada. A chave atual é `management-century.save.v7`; saves v2–v6 e `tessera.save.v2` são migrados, ganhando dia do mês e melhorias zeradas sem perder negócios antigos.

---

## Arquitetura

```
src/
  game/            motor puro, sem React
    constants.ts   dados de terreno, nós, edifícios, tecnologias, objetivos, mercado
    types.ts       contratos do estado, comandos, relatórios e log
    rng.ts         RNG determinístico (mulberry32 + fluxo LCG do mundo)
    atlas.ts       carregador do atlas (países, províncias, cidades, adjacência, detalhe lazy)
    atlas/         world.json (231 países), outline.json e geo/{ISO}.json gerados por scripts/build-atlas.py
    city/geo.json  recorte geográfico real de cada cidade-sede (costa, rios, lagos) — build-city-geo.py
    cityPlan.ts    gerador urbano determinístico: relevo, ruas, quadras, parques, lotes e prédios
    hq.ts          efeito do distrito da sede sobre comércio, produção e defesa
    map.ts         tabuleiro-múndi: assentos iniciais, terreno, população de jogo, vizinhos e reivindicáveis
    state.ts       criação do mundo, save/load versionado, validação, log
    economy.ts     produção, consumo, manutenção, capacidade, população e desordem
    market.ts      preços, tendências, impacto de volume e atualização
    diplomacy.ts   relações, acordos e exigências
    commands.ts    comandos validados (construir, pesquisar, expandir, recrutar, guerrear, negociar)
    cycle.ts       tick diário, fechamento mensal, projetos, vitória/derrota
    operations.ts  mercado das cidades, participação, receita e custo das filiais
    ai.ts          turnos das companhias rivais, ofertas e doutrinas
    events.ts      catálogo de eventos, escolhas e efeitos
    progress.ts    pontos, objetivos, ranking e condições de fim
  store/
    gameStore.ts   Zustand: estado da sessão, comandos, toasts, saves, tutorial
  ui/              componentes React de apresentação
    globe/globe.ts globo three.js imperativo (geometria esférica, raycast, câmera, rótulos)
    FlatAtlas.tsx  carta plana 2D com a mesma seleção e dados
    MapView.tsx    orquestra globo/carta, detalhe por país, tooltip, controles e drill-down
    SeatScreen.tsx escolha da cidade-sede, do lote e fundação
    CityView.tsx   gestão da cidade + modos de câmera
    city3d/        CityScene.ts (three.js: maquete e interior) e CityStage.tsx (palco + 2D)
  App.tsx          shell, roteamento de telas, modais, toasts e atalhos
```

### Princípios

- **Uma fonte de verdade.** Toda mutação passa por `commands.ts` ou `cycle.ts`; a interface apenas lê o estado e despacha comandos.
- **Validação no ponto de mutação.** `withState` clona o estado, revalida propriedade, recursos, vagas, capacidade e pré-requisitos, e só então aplica. Um botão habilitado nunca é a única barreira.
- **Determinismo.** Toda aleatoriedade usa a semente do mundo. O mesmo estado + mesmos comandos produzem o mesmo resultado — base para testes e para replicação em servidor.
- **Log auditável.** Cada ação relevante gera uma entrada de crônica com mês, tipo e facção. O log é a base do que um servidor transmitiria aos clientes.
- **Sem números decorativos.** Preços, custos de obra, manutenção, produção e pontuação são calculados pelo mesmo motor usado pela IA.

### Pronto para multijogador (arquitetura, não interface)

O modo online **não** está exposto nesta versão e nenhuma tela simula jogadores fictícios. A base já separa o que um servidor autoritativo precisaria:

- comandos puros e serializáveis, aplicáveis fora do React;
- save JSON versionado com validação de schema;
- RNG determinístico por partida;
- log de eventos ordenado por mês;
- estado completo do mundo independente da UI.

O próximo passo natural é mover `commands.ts`/`cycle.ts` para uma API autoritativa, persistir o estado no servidor e transmitir o log/estado aos clientes. Autenticação, criação de partida e reconexão não são implementadas neste MVP.

---

## Testes

```bash
npm test
```

- `src/game/engine.test.ts` — criação coerente do mundo, economia inicial sã, simulação de 60 meses com jogador conduzido pela IA, validação de comandos inválidos, eventos e integridade de estoques/população.
- `src/ui/globe/globe.test.ts` — valida o atlas (referências de país/província/cidade e adjacência), o tabuleiro completo, a tesselação de todos os contornos em triângulos na esfera, o caso do antimeridiano (Fiji, Nova Zelândia, Rússia) e as cores de soberania.
- `src/game/expansions.test.ts` — trilhas de construção e de ramo (receita, manutenção, presença e teto), custo crescente por nível e população, bônus da sede restrito à própria cidade e vagas administrativas.
- `src/game/save.test.ts` — migração de campanhas v2–v5 para v6, incluindo o estágio inicial das expansões, a conversão monetária para reais e o limite de valores corrompidos.
- `src/game/cityPlan.test.ts` — determinismo do gerador urbano, aderência à geografia real (água/orla/terra), ruas fora da água, lotes livres, relevo coerente em todas as cidades-sede e a hierarquia das zonas (centro alto, bairros de frentes contínuas, indústria baixa e borda rarefeita).
- `src/ui/FlatAtlas.test.tsx` — desenha a carta plana com todos os países, divisões internas e cidades, encaminha cliques de país/província/cidade, duplo clique e os controles de zoom/recentragem.
- `src/ui/city3d/dollhouse.test.ts` — monta o corte da sede: quatro pisos mobiliados, piso em foco e paredes voltadas para a câmera reduzidas ao rodapé.
- `src/ui/city3d/models.test.ts` — confere o catálogo da maquete: 18 modelos com medidas reais, cobertura cobrindo a pegada e escala dos lotes sem deformar a silhueta.
- `src/ui/smoke.test.tsx` — renderiza o app em jsdom (sem WebGL, exercitando a carta plana), inicia campanha, percorre todas as telas, seleciona país/província/cidade, avança dias/meses, executa obra, pesquisa, comércio, presente, expansão e resolve um evento pelo modal.

O typecheck é parte do build (`tsc -b`). O pacote do globo (three.js) é carregado sob demanda num chunk separado (~500 kB); o pacote inicial fica em ~1,0 MB (358 kB gzip), incluindo o atlas mundial embutido. Dados geográficos: Natural Earth (domínio público), simplificados por `scripts/build-atlas.py`.

---

## Limites conhecidos e próximos passos

- Uma única companhia jogável (Concórdia); a seleção de companhia e cenários alternativos são expansões naturais.
- Sem áudio, sem animações de combate e sem campanha narrativa roteirizada.
- Sem servidor, contas ou partidas assíncronas — apenas a arquitetura preparada descrita acima.
- **Ruas e edifícios são sintetizados**, não copiados do OpenStreetMap: o ambiente de build não tem acesso à API do Overpass. A costa, os rios e o centro de cada cidade são reais; o tecido urbano é gerado de forma determinística a partir deles (padrão radial/ortogonal, densidade e gabarito). A **variedade de prédios** segue um catálogo de tipologias com pesos por zona, não dados reais de lote.
- Microestados e ilhas muito pequenas recebem um contorno mínimo gerado no build para continuarem visíveis e clicáveis; não há modelagem de relevo ou elevação real.
- A malha provincial é carregada por país sob demanda; em conexões lentas o primeiro foco pode exibir o aviso de carregamento.
- As 4.556 cidades de detalhe ficam em `/atlas/cities-detail.json` (229 kB) e só são baixadas ao aproximar ou focar um país. O arquivo é indexado uma vez (~16 ms) numa grade de 6°; cada consulta de viewport leva ~1,5 µs. Nenhum byte desse lote entra no pacote JS inicial.
- 13 das 4.502 províncias (ilhas e enclaves minúsculos na Espanha, Reino Unido e Irlanda) não têm polígono após a simplificação: continuam listadas no localizador e selecionáveis, mas não são desenhadas no globo.
- Balanceamento calibrado por simulação, não por playtest humano extenso. Ajustes ficam concentrados em `constants.ts`, `commands.ts` e `progress.ts`.
