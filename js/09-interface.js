

const shortcutGroups = [
  {
    title: 'Ferramentas',
    items: [
      { keys: ['P'], label: 'Lápis' },
      { keys: ['E'], label: 'Borracha' },
      { keys: ['B'], label: 'Preencher (Balde)' },
      { keys: ['Shift', 'B'], label: 'Preenchimento inteligente' },
      { keys: ['L'], label: 'Linha' },
      { keys: ['R'], label: 'Retângulo' },
      { keys: ['C'], label: 'Círculo' },
      { keys: ['G'], label: 'Conta-gotas' },
      { keys: ['S'], label: 'Seleção' },
      { keys: ['M'], label: 'Mover' },
      { keys: ['W'], label: 'Varinha mágica' },
      { keys: ['Shift'], label: 'Faz formas perfeitas (quadrado, círculo, linha reta)' },
      { keys: ['Tab'], label: 'Alterna entre ferramentas de desenho' },
      { keys: ['['], label: 'Diminuir tamanho do pincel' },
      { keys: [']'], label: 'Aumentar tamanho do pincel' },
      { keys: ['Botão direito'], label: 'Apagar enquanto desenha' },
      { keys: ['Alt', '-'], label: 'Escurecer a cor principal' },
      { keys: ['Alt', '+'], label: 'Clarear a cor principal' },
      { keys: ['Clique na cor'], label: 'Paleta / Recentes: definir cor principal' },
      { keys: ['Botão direito na cor'], label: 'Paleta / Recentes: definir cor secundária' },
      { keys: ['Shift', 'Clique na cor'], label: 'Paleta: remover cor' },
      { keys: ['Shift', 'H'], label: 'Virar horizontalmente' },
      { keys: ['Shift', 'V'], label: 'Virar verticalmente' },
    ],
  },
  {
    title: 'Navegação, Quadros e Camadas',
    items: [
      { keys: ['←', '→'], label: 'Quadros anterior / seguinte' },
      { keys: ['Home'], label: 'Ir para o primeiro quadro' },
      { keys: ['End'], label: 'Ir para o último quadro' },
      { keys: ['N'], label: 'Novo quadro' },
      { keys: ['Shift', 'D'], label: 'Duplicar quadro' },
      { keys: ['Ctrl', 'Clique'], label: 'Escolher vários quadros' },
      { keys: ['Shift', 'Clique'], label: 'Escolher um intervalo de quadros' },
      { keys: ['↑', '↓'], label: 'Camada anterior / seguinte' },
      { keys: ['O'], label: 'Ativar / desativar Onion Skin' },
      { keys: [','], label: 'Onion Skin: quadro anterior' },
      { keys: ['.'], label: 'Onion Skin: quadro seguinte' },
      { keys: ['Ctrl', 'Enter'], label: 'Reproduzir / Pausar animação' },
      { keys: ['Space', '+', 'Arrastar'], label: 'Mover visualização (Pan)' },
      { keys: ['Botão do meio', 'Arrastar'], label: 'Mover visualização (Pan)' },
      { keys: ['Scroll'], label: 'Aumentar / diminuir zoom' },
      { keys: ['Shift', 'G'], label: 'Mostrar / ocultar grade' },
    ],
  },
  {
    title: 'Edição e Projeto',
    items: [
      { keys: ['Ctrl', 'Z'], label: 'Desfazer' },
      { keys: ['Ctrl', 'Y'], label: 'Refazer' },
      { keys: ['Ctrl', 'Shift', 'Z'], label: 'Refazer' },
      { keys: ['Ctrl', 'C'], label: 'Copiar seleção' },
      { keys: ['Ctrl', 'X'], label: 'Recortar seleção' },
      { keys: ['Ctrl', 'V'], label: 'Colar seleção' },
      { keys: ['Ctrl', 'A'], label: 'Selecionar tudo' },
      { keys: ['Botão direito'], label: 'Seleção / Laço / Varinha: remover da seleção' },
      { keys: ['Shift', 'Arrastar'], label: 'Laço / Varinha: somar à seleção' },
      { keys: ['Ctrl', 'Clique na camada'], label: 'Escolher várias camadas (um só desenho)' },
      { keys: ['Shift', 'Clique na camada'], label: 'Escolher intervalo de camadas' },
      { keys: ['Duplo clique', 'na camada'], label: 'Renomear camada' },
      { keys: ['Ctrl', 'S'], label: 'Salvar projeto' },
      { keys: ['Delete'], label: 'Apagar área selecionada · sem seleção: limpar a camada' },
      { keys: ['Shift', 'Delete'], label: 'Limpar o quadro (todas as camadas)' },
      { keys: ['Esc'], label: 'Cancelar seleção / quadros escolhidos / Conta-gotas de Trocar cor' },
      { keys: ['?'], label: 'Abrir este menu de atalhos' },
    ],
  },
  {
    title: 'Cores e Paleta',
    items: [
      { keys: ['X'], label: 'Trocar cor primária e secundária' },
      { keys: ['+'], label: 'Clarear cor principal' },
      { keys: ['-'], label: 'Escurecer cor principal' },
      { keys: ['1', '–', '9'], label: 'Selecionar cor da paleta' },
    ],
  },
];

function renderShortcutsMenu() {
const host = document.querySelector('#shortcutsList');
if (!host) return;
host.innerHTML = shortcutGroups
  .map(
    (group) => `
    <div class="shortcuts-group">
      <div class="shortcuts-group-title">${group.title}</div>
      ${group.items
        .map(
          (item) => `
        <div class="shortcut-row">
          <span>${item.label}</span>
          <span class="shortcut-keys">${item.keys.map((k) => `<span class="kbd">${k}</span>`).join('')}</span>
        </div>
      `
        )
        .join('')}
    </div>
  `
  )
  .join('');
}

const shortcutsDialog = document.querySelector('#shortcutsDialog');
document.querySelector('#shortcutsBtn')?.addEventListener('click', () => {
  renderShortcutsMenu();
  shortcutsDialog?.showModal();
});
document.querySelector('#closeShortcutsBtn')?.addEventListener('click', () => shortcutsDialog?.close());
shortcutsDialog?.addEventListener('click', (e) => {
  if (e.target === shortcutsDialog) shortcutsDialog.close();
});

function syncResizeState() {
  const canvas = document.querySelector('#canvas');
  const widthInput = document.querySelector('#widthInput');
  const heightInput = document.querySelector('#heightInput');
  const width = Number(widthInput.value);
  const height = Number(heightInput.value);
  const valid = Number.isInteger(width) && Number.isInteger(height) && width >= 1 && height >= 1 && width <= 1024 && height <= 1024;
  document.querySelector('#resizeBtn').disabled = !valid || (width === canvas.width && height === canvas.height);
}

document.querySelector('#widthInput').addEventListener('input', syncResizeState);
document.querySelector('#heightInput').addEventListener('input', syncResizeState);

document.querySelectorAll('.size-presets button[data-size]').forEach(btn => {
  btn.addEventListener('click', () => {
    const [width, height] = btn.dataset.size.split(',').map(Number);
    document.querySelector('#widthInput').value = width;
    document.querySelector('#heightInput').value = height;
    syncResizeState();
  });
});

document.querySelectorAll('.anchor-option').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.anchor-option').forEach(option => {
      const active = option === button;
      option.classList.toggle('active', active);
      option.setAttribute('aria-pressed', String(active));
    });
});
});
