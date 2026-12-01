extends CanvasLayer

@onready var sector_label: Label = $Root/TopLeft/SectorLabel
@onready var objective_label: Label = $Root/TopLeft/ObjectiveLabel
@onready var docs_label: Label = $Root/TopLeft/DocsLabel
@onready var prompt_label: Label = $Root/CenterPrompt
@onready var dialogue_box: PanelContainer = $Root/DialogueBox
@onready var dialogue_label: Label = $Root/DialogueBox/Margin/DialogueLabel
@onready var doc_modal: PanelContainer = $Root/DocumentModal
@onready var doc_title: Label = $Root/DocumentModal/VBox/DocTitle
@onready var doc_body: RichTextLabel = $Root/DocumentModal/VBox/DocBody
@onready var doc_close: Button = $Root/DocumentModal/VBox/BtnCloseDoc
@onready var puzzle_modal: PanelContainer = $Root/PuzzleModal
@onready var puzzle_title: Label = $Root/PuzzleModal/VBox/PuzzleTitle
@onready var puzzle_hint: Label = $Root/PuzzleModal/VBox/PuzzleHint
@onready var puzzle_input: LineEdit = $Root/PuzzleModal/VBox/PuzzleInput
@onready var puzzle_submit: Button = $Root/PuzzleModal/VBox/HBox/BtnSubmit
@onready var puzzle_cancel: Button = $Root/PuzzleModal/VBox/HBox/BtnCancel
@onready var ending_modal: PanelContainer = $Root/EndingModal
@onready var ending_title: Label = $Root/EndingModal/VBox/EndingTitle
@onready var ending_body: Label = $Root/EndingModal/VBox/EndingBody
@onready var ending_menu: Button = $Root/EndingModal/VBox/BtnEndingMenu

var _dialogue_timer: float = 0.0
var _active_player: Node = null
var _active_puzzle_id: String = ""
var _puzzle_cb: Callable

func _ready() -> void:
	doc_modal.visible = false
	puzzle_modal.visible = false
	ending_modal.visible = false
	dialogue_box.visible = false
	prompt_label.text = ""

	DialogueManager.dialogue_triggered.connect(_on_dialogue)
	GameManager.sector_changed.connect(func(_s): _refresh_hud())
	GameManager.objective_changed.connect(func(_o): _refresh_hud())
	GameManager.document_collected.connect(func(_d): _refresh_hud())
	GameManager.ending_reached.connect(_on_ending)
	LocalizationManager.language_changed.connect(func(_l): _refresh_hud())

	doc_close.pressed.connect(_close_modals)
	puzzle_cancel.pressed.connect(_close_modals)
	puzzle_submit.pressed.connect(_submit_puzzle)
	ending_menu.pressed.connect(func(): GameManager.return_to_menu())
	_refresh_hud()

func _process(delta: float) -> void:
	if _dialogue_timer > 0.0:
		_dialogue_timer -= delta
		if _dialogue_timer <= 0.0:
			dialogue_box.visible = false

func _refresh_hud() -> void:
	var sk := "HUD_SECTOR_%d" % clampi(GameManager.current_sector, 1, 5)
	sector_label.text = LocalizationManager.t(sk)
	objective_label.text = LocalizationManager.t(GameManager.get_current_objective_key())
	docs_label.text = "%s: %d / 5" % [LocalizationManager.t("HUD_DOCS"), GameManager.collected_docs.size()]

func set_interact_prompt(text: String) -> void:
	prompt_label.text = text

func _on_dialogue(_speaker: String, text: String, _tone: String) -> void:
	if not SettingsManager.subtitles_enabled:
		return
	dialogue_label.text = text
	dialogue_box.visible = true
	_dialogue_timer = 7.5

func open_document(doc_id: String, player_ref: Node) -> void:
	_active_player = player_ref
	if _active_player and _active_player.has_method("set_ui_locked"):
		_active_player.set_ui_locked(true)
	var doc: Dictionary = GameManager.DOCUMENTS.get(doc_id, {})
	var is_pt := LocalizationManager.current_locale == "pt_BR"
	doc_title.text = str(doc.get("title_pt" if is_pt else "title_en", doc_id))
	doc_body.text = str(doc.get("body_pt" if is_pt else "body_en", ""))
	doc_modal.visible = true

func open_puzzle(puzzle_id: String, player_ref: Node, on_solved: Callable) -> void:
	_active_player = player_ref
	_active_puzzle_id = puzzle_id
	_puzzle_cb = on_solved
	if _active_player and _active_player.has_method("set_ui_locked"):
		_active_player.set_ui_locked(true)
	puzzle_input.text = ""
	var is_pt := LocalizationManager.current_locale == "pt_BR"
	match puzzle_id:
		"breaker_s1":
			puzzle_title.text = "PAINEL ELÉTRICO — CONTENÇÃO" if is_pt else "BREAKER PANEL — CONTAINMENT"
			puzzle_hint.text = "Digite a frequência de reativação 1-3-2 para restaurar a energia." if is_pt else "Enter reactivation sequence 1-3-2 to restore power."
			puzzle_input.placeholder_text = "132"
		"keypad_s2":
			puzzle_title.text = "TECLADO DE SEGURANÇA — SETOR 2" if is_pt else "SECURITY KEYPAD — SECTOR 2"
			puzzle_hint.text = "Informe o código de 4 dígitos encontrado no Registro de Turno." if is_pt else "Enter the 4-digit code found in the Shift Log."
			puzzle_input.placeholder_text = "----"
		"conduits_s4":
			puzzle_title.text = "BARRAMENTOS DE MANUTENÇÃO" if is_pt else "MAINTENANCE CONDUIT BUS"
			puzzle_hint.text = "Informe a ordem de alinhamento de fases (ex: BAC)." if is_pt else "Enter phase alignment order (e.g. BAC)."
			puzzle_input.placeholder_text = "BAC"
		"core_s5":
			puzzle_title.text = "NÚCLEO CENTRAL — V.E.S.P.E.R." if is_pt else "CENTRAL CORE — V.E.S.P.E.R."
			puzzle_hint.text = "Digite PURGE para purgar a IA, ou MERGE para preservar a memória." if is_pt else "Type PURGE to purge the AI, or MERGE to preserve memory."
			puzzle_input.placeholder_text = "PURGE / MERGE"
	puzzle_modal.visible = true

func _submit_puzzle() -> void:
	var val := puzzle_input.text.strip_edges().to_upper().replace("-", "")
	var ok := false
	var solved_id := _active_puzzle_id
	match _active_puzzle_id:
		"breaker_s1": ok = (val == "132")
		"keypad_s2": ok = (val == "4729")
		"conduits_s4": ok = (val == "BAC")
		"core_s5":
			if val == "PURGE":
				ok = true
				solved_id = "core_purge"
			elif val == "MERGE":
				ok = true
				solved_id = "core_merge"
	if ok:
		AudioManager.play_door_open()
		_close_modals()
		if _puzzle_cb.is_valid():
			_puzzle_cb.call(solved_id)
	else:
		AudioManager.play_alarm()
		puzzle_hint.text = "Código incorreto. Verifique os registros." if LocalizationManager.current_locale == "pt_BR" else "Invalid input. Check facility records."

func _close_modals() -> void:
	doc_modal.visible = false
	puzzle_modal.visible = false
	if _active_player and _active_player.has_method("set_ui_locked"):
		_active_player.set_ui_locked(false)

func _on_ending(end_id: String) -> void:
	var is_pt := LocalizationManager.current_locale == "pt_BR"
	if end_id == "core_purge":
		ending_title.text = "PROTOCOLO ENCERRADO" if is_pt else "PROTOCOL TERMINATED"
		ending_body.text = "O núcleo de V.E.S.P.E.R. foi purgado. O elevador de superfície voltou a responder, mas o eco da sua própria voz permanece nos registros." if is_pt else "V.E.S.P.E.R.'s core has been purged. The surface lift responds again, though the echo of your own voice lingers in the logs."
	else:
		ending_title.text = "TRAÇO PRESERVADO" if is_pt else "TRACE PRESERVED"
		ending_body.text = "Você reintegrou suas memórias ao núcleo de V.E.S.P.E.R. As portas da Borealis-4 permanecem seladas enquanto vocês dois observam o subnível." if is_pt else "You reintegrated your memories into V.E.S.P.E.R.'s core. Borealis-4 remains sealed while both of you watch the sublevel."
	ending_modal.visible = true
