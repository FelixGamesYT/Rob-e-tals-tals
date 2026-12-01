# COLD TRACE — Godot Engine 4 & WebGL Adaptation

Jogo 3D de terror psicológico em primeira pessoa ambientado na instalação subterrânea Borealis-4, controlada pela inteligência artificial **V.E.S.P.E.R.**

## Estrutura do Projeto

- `godot_project/` — Projeto completo e modular para **Godot Engine 4.3+** (`GL Compatibility` para PC, Android e Web).
- `ColdTrace_Godot.zip` — Pacote compactado pronto para importação direta na Godot 4.
- `src/` — Adaptação WebGL/HTML5 em Three.js + Web Audio API preservando história, setores, puzzles, diálogos, localização e atmosfera.

## Como Executar na Godot Engine 4

1. Extraia `ColdTrace_Godot.zip` (ou abra a pasta `godot_project/`).
2. Abra a **Godot Engine 4.3+** e clique em **Import** -> selecione `godot_project/project.godot`.
3. Pressione **F5** para executar a cena inicial (`res://scenes/main_menu.tscn`).

## Controles

### PC
- **W / A / S / D** ou **Setas**: Movimentação
- **Mouse**: Câmera (Pointer Lock durante gameplay)
- **Shift**: Corrida (configurável para segurar ou alternar)
- **E**: Interagir com terminais, documentos, portas, válvulas e painéis
- **Esc / P**: Menu de pausa
- **F11**: Alternar Tela Cheia / Janela

### Mobile (Referência: Motorola Moto G06)
- **Lado esquerdo**: Joystick virtual
- **Lado direito**: Área de rotação de câmera simultânea
- **Botões**: Interagir, Correr e Pausa

## Sistemas Implementados

- **5 Setores Interligados + Área Secreta**: Contenção, Observação, Laboratórios, Manutenção, Núcleo Central e Sala de Servidores Restrita.
- **Puzzles Narrativos**: Painel elétrico (1-3-2), Teclado de Segurança (código `4729` obtido nos registros), Estabilização de 3 Válvulas Criogênicas, Barramentos de Manutenção (`B-A-C`) e Decisão Final no Núcleo (`PURGE` / `MERGE`).
- **IA Antagonista (V.E.S.P.E.R.)**: Personalidade tripla (fria/calculista, manipuladora/provocadora e curiosa/imprevisível) com diálogos contextuais sem repetição.
- **Áudio Procedural**: Drone ambiental por setor, passos, portas hidráulicas, alarmes e síntese vocal sem dependências externas.
- **Configurações e Acessibilidade**: Áudio independente, perfis gráficos **Baixo (Moto G06)** / **Médio** / **Alto**, escala de renderização, sensibilidade, inversão Y, redução de movimento de câmera, redução de flashes, legendas e idioma **Português (BR)** / **English**.
- **Fullscreen Real e Persistente**: Alternável no Menu Inicial, Menu de Pausa, Configurações e tecla dedicada, salvo automaticamente.
- **Salvamento**: Persistência automática de setor, posição, puzzles resolvidos, documentos e diálogos (`user://cold_trace_save.json` na Godot; `localStorage` no HTML).

## Portabilidade HTML (Fase 3)

- **Limitações avaliadas na Web**: Exportação Godot 4 Web (`SharedArrayBuffer` / COOP-COEP) exige cabeçalhos HTTP específicos em alguns servidores e possui maior peso de download (~30 MB WASM).
- **Solução adotada na versão HTML**: Adaptação nativa em WebGL (Three.js + Web Audio API) com renderização leve compatível com dispositivos móveis e carregamento instantâneo, mantendo paridade de setores, narrativa, puzzles, controles e interface.
