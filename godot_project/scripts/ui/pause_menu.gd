extends CanvasLayer

@onready var root: Control = $Root
@onready var title_lbl: Label = $Root/Panel/VBox/Title
@onready var btn_resume: Button = $Root/Panel/VBox/BtnResume
@onready var btn_settings: Button = $Root/Panel/VBox/BtnSettings
@onready var btn_fullscreen: Button = $Root/Panel/VBox/BtnFullscreen
@onready var btn_restart: Button = $Root/Panel/VBox/BtnRestart
@onready var btn_menu: Button = $Root/Panel/VBox/BtnMenu
@onready var settings_layer: CanvasLayer = $SettingsMenu
@onready var confirm_box: PanelContainer = $Root/ConfirmModal
@onready var confirm_lbl: Label = $Root/ConfirmModal/VBox/ConfirmLabel
@onready var confirm_yes: Button = $Root/ConfirmModal/VBox/HBox/BtnYes
@onready var confirm_no: Button = $Root/ConfirmModal/VBox/HBox/BtnNo

var _pending_action: String = ""

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	root.visible = false
	confirm_box.visible = false
	btn_resume.pressed.connect(func(): GameManager.set_paused(false))
	btn_settings.pressed.connect(func(): settings_layer.visible = true)
	btn_fullscreen.pressed.connect(func():
		SettingsManager.toggle_fullscreen()
		_refresh_texts()
	)
	btn_restart.pressed.connect(func(): _ask_confirm("restart", LocalizationManager.t("CONFIRM_RESTART")))
	btn_menu.pressed.connect(func(): _ask_confirm("menu", LocalizationManager.t("CONFIRM_MENU")))
	confirm_no.pressed.connect(func(): confirm_box.visible = false)
	confirm_yes.pressed.connect(_execute_confirm)
	GameManager.state_changed.connect(_on_state_changed)
	LocalizationManager.language_changed.connect(func(_l): _refresh_texts())
	_refresh_texts()

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("pause") and GameManager.is_playing:
		GameManager.set_paused(not GameManager.is_paused)
		get_viewport().set_input_as_handled()

func _on_state_changed(s: String) -> void:
	root.visible = (s == "paused")
	if s != "paused":
		confirm_box.visible = false
		settings_layer.visible = false
	_refresh_texts()

func _ask_confirm(action: String, msg: String) -> void:
	_pending_action = action
	confirm_lbl.text = msg
	confirm_box.visible = true

func _execute_confirm() -> void:
	confirm_box.visible = false
	if _pending_action == "restart":
		GameManager.start_new_game()
	elif _pending_action == "menu":
		GameManager.return_to_menu()

func _refresh_texts() -> void:
	title_lbl.text = LocalizationManager.t("PAUSE_TITLE")
	btn_resume.text = LocalizationManager.t("PAUSE_RESUME")
	btn_settings.text = LocalizationManager.t("MENU_SETTINGS")
	btn_fullscreen.text = LocalizationManager.t("MENU_FULLSCREEN_ON" if SettingsManager.fullscreen_enabled else "MENU_FULLSCREEN_OFF")
	btn_restart.text = LocalizationManager.t("PAUSE_RESTART")
	btn_menu.text = LocalizationManager.t("PAUSE_MAIN_MENU")
	confirm_yes.text = LocalizationManager.t("CONFIRM_YES")
	confirm_no.text = LocalizationManager.t("CONFIRM_NO")
