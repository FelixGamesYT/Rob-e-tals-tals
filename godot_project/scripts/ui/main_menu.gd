extends Control

@onready var btn_new: Button = $Panel/VBox/BtnNew
@onready var btn_continue: Button = $Panel/VBox/BtnContinue
@onready var btn_settings: Button = $Panel/VBox/BtnSettings
@onready var btn_fullscreen: Button = $Panel/VBox/BtnFullscreen
@onready var btn_credits: Button = $Panel/VBox/BtnCredits
@onready var btn_quit: Button = $Panel/VBox/BtnQuit
@onready var settings_layer: CanvasLayer = $SettingsMenu
@onready var credits_panel: PanelContainer = $CreditsPanel
@onready var cam: Camera3D = $SubViewportContainer/SubViewport/MenuScene/Camera3D if has_node("SubViewportContainer/SubViewport/MenuScene/Camera3D") else $MenuWorld/Camera3D

var _time: float = 0.0

func _ready() -> void:
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	btn_new.pressed.connect(func():
		AudioManager.play_interact()
		GameManager.start_new_game()
	)
	btn_continue.pressed.connect(func():
		AudioManager.play_interact()
		GameManager.continue_game()
	)
	btn_settings.pressed.connect(func():
		AudioManager.play_interact()
		settings_layer.visible = true
	)
	btn_fullscreen.pressed.connect(func():
		AudioManager.play_interact()
		SettingsManager.toggle_fullscreen()
		_refresh_texts()
	)
	btn_credits.pressed.connect(func():
		AudioManager.play_interact()
		credits_panel.visible = not credits_panel.visible
	)
	btn_quit.pressed.connect(func():
		get_tree().quit()
	)
	btn_quit.visible = not OS.has_feature("web")
	LocalizationManager.language_changed.connect(func(_l): _refresh_texts())
	SettingsManager.settings_applied.connect(_refresh_texts)
	_refresh_texts()

func _process(delta: float) -> void:
	_time += delta
	if cam:
		cam.position.x = sin(_time * 0.25) * 0.45
		cam.rotation.y = sin(_time * 0.18) * 0.06

func _refresh_texts() -> void:
	btn_new.text = LocalizationManager.t("MENU_NEW_GAME")
	btn_continue.text = LocalizationManager.t("MENU_CONTINUE")
	btn_continue.disabled = not SaveSystem.has_save()
	btn_settings.text = LocalizationManager.t("MENU_SETTINGS")
	btn_fullscreen.text = LocalizationManager.t("MENU_FULLSCREEN_ON" if SettingsManager.fullscreen_enabled else "MENU_FULLSCREEN_OFF")
	btn_credits.text = LocalizationManager.t("MENU_CREDITS")
	btn_quit.text = LocalizationManager.t("MENU_QUIT")
