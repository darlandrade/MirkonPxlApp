# Update.: 0.8.3

## ======================

##### ARQUIVOS MODIFICADOS
12
1
7
4
style
index
9
### PRÓXIMO

### Ideias
* 0.x. - A different time for each frame in animations.
* 0.x.0 - Touch and phone: one finger draws, two fingers move and zoom. The buttons also move around to fit a small screen.



### Bugs




### Feito
* 0.9.4 Question, how is the shading color chosen? Sometimes I feel like the shade color wont match the image. It seems to me a mask with a purpleish color is being applied.
* 0.9.3 Lightbuld only update the preview when applied, why? Cant it be live/when is on?
* 0.9.2 Pencil has a "phanton" to show where the drawing is going to be and follow mouse cursor. Circle, Rectangle and line dont have that. Add it.
* 0.9.1 For Circle, Rectangle and Line, when pincel is set to more than one pixel, the preview when mouse button is pressed and moving, show the one pixel drawing. It draws the 2/3/4... pixels when mouse is released.
* 0.9.0 - Beta: Adicionado uma lâmpada para adicionar sombra e luz automático.
* 0.8.6 - Adicionado dois botões para limpar todo o desenho.
    1. Um botão está juntos outrs botões de camadas e apaga todas as layers da camada
    1.1 Se mais de um frame for selecionado, apaga todos.
    2. Um botão está no setor ajustes e limpa a Camada ativa. 
    3. Atalho: Delete remove o desenho da Camada. Shift+Delete remove tudo do frame (sem apagar o frame)
* 0.8.5 - Trocar o nome da camada que é criada ao ter imagem importada.
* 0.8.4 - The onion skin is appearing inside the preview box, that shouldnt happen
* 0.8.3 - Grade não está sendo salva nas configurações. Coloco 32x32 e ao iniciar novo projeto vem 1x1
* 0.8.2 - Adicionar um menu para dar resize em imagens que já estão na área de desenho com nearest neighbor.
* 0.8.1 - Corrigido "rastro" que aparecia ao apagar com botão direito usando o lápis.
* 0.8.0 - Adicionado um menu para adicionar paletas ao app. 
    1. Hover: Visualiza as cores da paleta
    2. Clique e Shift: Click adiciona a paleta as cores já existente e Shift+Clique substitui as cores atuais.
    3. Algumas paletas padrão.
    4. Salva a paleta que estamos usando.
    5. Permite renomear paletas inseridas. Paletas padrão não podem ser removidas e nem renomeadas.
* 0.7.12 - Adicionar atalho para escurer/clarear cor "Sugiro Alt+- para escurecer e Alt++ para clarear", o que acha?
* 0.7.11 - Ao abrir nova imagem / sprite sheet, adicionar uma box perguntando se quer adicionar em nova camada ou na atual (é o padrão). Hoje estamos adicionando todos na mesma camada dos frames.
* 0.7.10 - Setor de cores refeito.
* 0.7.9 - Refeito o Color picker
* 0.7.8 - Agora podemos abrir imagens 1024x1024 mas com restrições
    1. Frames: Acima de 512x512 só temos um frame. Novo frame, duplicar, importar imagem, sprite sheet e outros estão todos bloqueado por questão de memória.
    2. Aumento do canvas: Se o projeto tiver mais de um frame, não é permitido redimensionar para mais.
    3. Layers: Limite de 8.
    4. Undo: Mantém 5 (o normal é 50)
    5. Auto-save: Não existe para proteger uso de memória do navegador.
* 0.7.7 - Agora o botão de centralizar/virar/girar 90º funcionam assim: Ctrl: todas as camadas · Shift: todos os quadros · Clique normal centraliza a camada ativa.
* 0.7.6 - Permitir selecionar layers para centralizar e transformar arte como um só desenho. (Temporariamente juntar o desenho para ser um só antes das modificações).
* 0.7.5 - Adicionar um lápis na layer para trocar o nome direto nela, sem popup que aparece hoje.
* 0.7.4 - Remover a área do tip-card
* 0.7.3 - Adiconar uma barra de rolagem na div das layers para não criar aquela barra grande que desloca o setor Ajustes.
* 0.7.2 - Adicionar uma forma de retirar da seleção, por exemplo botão esquerdo seleciona e botão direto remove da seleção. Adicionar essa função na parte de atalhos.
* 0.7.1 - Ferramenta Seleção agora tem Lasso.
* 0.7.0 - Sistema de RIG completo para ajudar na animação. Menu só fecha ao clicar no botão do esquele ou no X. Para funcionar é preciso conectar uma camada ao ponto do esqueleto.
* 0.6.31 - Atualizado lista de atalhos que existem mas não estavam listados e criados novos atalhos.
* 0.6.30 - Quando animação está rolando, se eu clicar em um frame, a imagem daquele frame aparece na animação, ele não pode aparecer.
* 0.6.29 - Salvar opacidade da máscara do tilemode no localstorage, salvar configurações da grade larguraxaltura e cor, opacidade das camadas inativas
* 0.6.28 - Adicionar barra de rolagem na paleta
* 0.6.27 - Ao exportar SpriteSheet, abrir uma janela com duas opções. 1. Exportar todos os frames. 2. Exportar De: Até:
* 0.6.26 - Criar um redimensionador de imagem com nearest-neighbor para diminuir imagens com a menor perda de qualidade possivel.
* 0.6.25 - Redesenhado o menu para trocar cores.
* 0.6.24 - Adicionar opção para selecionar frames que serão animados, animações com muitos frames é bom poder selecionar alguns ao invés de rodar todos.
* 0.6.23 - Mais uma opção para Redo Ctrl+Shift+Z
* 0.6.22 - Tamanho do PNG pode ser salvo em tamanho maior (1x, 4x ou 8x). Escolha em Configurações > Outros
* 0.6.21 - Auto-Save: marque para fazer uma cópia automática, se navegador quebrar, trabalho fica salvo.
* 0.6.20 - Imagens muito grandes (acima de 512x512) são recusadas. Ainda podem ser importadas se escolher cortá-las.
* 0.6.19 - Delete não apaga mais conteúdo "Travado" das camadas
* 0.6.18 - Ctrl+Z ao digitar em campos de texto não mais apagam o desenho.
* 0.6.17 - Fechar uma aba mostra um aviso se o trabalho não tiver sido salvo.
* 0.6.16 - Projeto salvo em arquivo se lembra do esqueleto.
* 0.6.15 - GIF perguntam antes de abrir.
* 0.6.14 - Agora conseguimos digitar a cor (HEX), antes só era possível selecionar.
* 0.6.13 - Formas não apagavam com botão direito, agora apagam.
* 0.6.12 - Antes era preciso colocar opcidade das layers em 100% para salvar imagens, agora ao salvar elas já salvam com todas as layers 100%.
* 0.6.11 - Gifs tinham um problema que quebravam ele, corrigido.
* 0.6.10 - Botão direito agora também apaga usando as formas linhas, círculo e retângulo.
* 0.6.9 - Quando a checkbox estiver ativa, adicionar qualquer cor nova adicionada ao desenho, também na paleta, se essa cor sair do desenho, também remover da paleta.
* 0.6.8 - Agora podemos escolher se queremos adicionar automaticamente à paleta as cores da imagem.
* 0.6.7 - Usar wheel do mouse move os frames na horizontal.
* 0.6.6 - Quando Editar Pose estiver ativo, o botão do esqueleto fica em vermelho.
* 0.6.5 - Adicionado aba "Outros" nas configurações com controle para máximo de frames configurável. Salva em LocalStorage.
* 0.6.4 - Pontos (juntas) do esqueleto agora podem ser removida com Shift + B. Direito.
* 0.6.3 - Adicionado posicição da ferramenta esquelo para junto das ferramentas, agora abre como menu.
* 0.6.2 - Ao soltar uma imagem no app ele pergunta se é Imagem / Sprite Sheet e abre o menu correspondente.
* 0.6.1 - Adicionado tamanhos pré-definidos de canvas (32x32, 64x64) para importação de spritesheets.
* 0.6.0 - Criado esqueleto guia.
* 0.5.6 - Alterado opção de formas preenchidas e outline, agora tem dois botões Toggle que alternam.
* 0.5.5 - Adicionado uma verificação F5 para não perder trabalho.
* 0.5.4 - Ao abrir SpriteSheet, frames podem ser adicionados aos frames atuais.
* 0.5.3 - Agora o controle de camadas das configurções controla a opacidade das layers Inativas.
* 0.5.2 - Adicionado um botão para mostrar/esconder todas as layers respeitando estado da layer ativa.
* 0.4.1 - Adicionado opção para alterar cores em todas as layers.
* 0.4.0 - Criado botão para alterar cores parecidas na layer.
* 0.3.4 - Adicionado uma máscara na ferramenta Seleção.
* 0.3.3 - Adicionado uma máscara para melhor visualização da área selecionada.
* 0.3.2 - Corrigido a seleção da varinha mágica.
* 0.3.1 - Corrigido erro que fazia as layers substituírem outras layers nos frames.
* 0.3.0 - Adicionado um botão para clonar layers para os outros frames.
* 0.2.0 - Adicionado um botão para centralizar a imagem com opção para todas camadas e todos os quadro e camadas.
* 0.1.22 - Dialogs close on Escape and backdrop clicks. Closing or interrupting an interaction clears drag, pan, space, and erase state; pointer cancellation and capture loss also reset it.
* 0.1.21 - Carregar projetos, imagens, spritesheet agora mostra uma mensagem para salvar alterações antes de abrir para evitar perder trabalhos.
* 0.1.20 - Durante animação, toda layer visível renderiza com opacidade 100%, incluindo o primeiro frame. Quando animação para, as layers voltam ao padrão 50% para layers não ativas.
* 0.1.19 - Removi as variáveis de foco obsoletas calculadas fora do evento; o tratamento do teclado consulta o foco atual durante cada tecla.
* 0.1.18 - O clique na camada agora chama apenas selectLayer(i), que já faz as atualizações necessárias.
* 0.1.17 - Os botões de onion skin agora chamam toggleOnionSkin() e setOnionDirection(), evitando lógica duplicada.
* 0.1.16 - Correção de informação de atalhos.
* 0.1.15 - Adicionado botões com tamanhos fixos (pré-definidos) para alteração mais ágil de tamanho de layout.
* 0.1.14 - Agora Abrir projeto e Salvar projeto estão na mesma janela de salvar projeto que salva direto no navegador. É possível baixar um arquivo local caso queira e também carregar o mesmo.
* 0.1.13 - Segurar Shift faz formas perfeitas e linhas retas/diagonais
* 0.1.12 - Ao clicar em Mover e clicar na imagem, ela some, só reaparece ao mover ela.
* 0.1.11 - Criado botão para visualizar os atalhos da aplicação
* 0.1.10 - Sempre que eu clico em um camada, os atalhos param de funcionar, preciso clicar em outro lugar para eles voltarem a selecionar uma ferramenta
* 0.1.9 - Fazer o zoom focar no ponto do mouse
* 0.1.8 - Ao abrir imagem / spritesheet, e escolher Novo, ele abre com duas camadas, é pra abrir com só 1.
* 0.1.7 - Criado um novo seletor de cores
* 0.1.6 - Corrigir opacidade, a layer selecionada fica com 100% e as outras com 50%
* 0.1.5 - Fazer mesclagem de camadas
* 0.1.4 - Adicionar um botão para limpar a paleta entre +cor e importar
* 0.1.3 - Fazer Ctrl+Z trazer frames e camadas de volta
* 0.1.2 - Alterar as cores para trocarem entre si, estão empurrando as outras.
* 0.1.1 - Colocar as 10 primeiras cores da paleta para serem selecionadas com os números 0 à 9 e arrumar um jeito de permitir reordenar as cores arrastando elas.

## ======================

### Para pensar

Clear / Fill / Crop Canvas Actions

Clear (Limpar camada): Clears only activeLayer on activeFrame (pushing pushUndo() first so Ctrl+Z works), rather than wiping all layers or the whole frame.

Crop (Cortar transparência / Trim): Finds the bounding box of non-transparent pixels across frames/layers and resizes the canvas to fit just the artwork, which saves a lot of manual math when sprites end up off-center.

Project format compatibility (version: 2): Whenever you add new fields to .dukonpixl or localStorage projects (like per-frame duration or shared layer settings), keep sensible defaults when loading older saves so existing files never break.

Pointer \& modal edge cases: Make sure any modal or popover you add closes cleanly on Escape and backdrop click, and doesn't leave spaceDown, panning, or strokeErase stuck if focus shifts mid-drag.

# ============
