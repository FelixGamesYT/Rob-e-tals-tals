extends CanvasLayer

@onready var sl_master: HSlider = $Panel/VBox/Grid/SliderMaster
@onready var sl_music: HSlider = $Panel/VBox/Grid/SliderMusic
@onready var sl_sfx: HSlider = $Panel/VBox/Grid/SliderSFX
@onready var sl_voice: HSlider = $Panel/VBox/Grid/SliderVoice
@onready var opt_quality: OptionButton = $Panel/VBox/Grid/OptQuality
@onready var sl_sens: HSlider = $Panel/VBox/Grid/SliderSens
@onready var chk_invert: CheckBox = $Panel/VBox/Grid/ChkInvert
@onready var chk_motion: CheckBox = $Panel/VBox/Grid/ChkReduceMotion
@onready var chk_subtitles: CheckBox = $Panel/VBox/Grid/ChkSubtitles
@onready var chk_fullscreen: CheckBox = $Panel/VBox/Grid/ChkFullscreen
@onready var opt_lang: OptionButton = $Panel/VBox/Grid/OptLang
@onready var btn_back: Button = $Panel/VBox/BtnBack

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_sync_from_manager()

	sl_master.value_changed.connect(func(v): SettingsManager.master_volume = v; SettingsManager.apply_audio(); SettingsManager.save_settings())
	sl_music.value_changed.connect(func(v): SettingsManager.music_volume = v; SettingsManager.apply_audio(); SettingsManager.save_settings())
	sl_sfx.value_changed.connect(func(v): SettingsManager.sfx_volume = v; SettingsManager.apply_audio(); SettingsManager.save_settings())
	sl_voice.value_changed.connect(func(v): SettingsManager.voice_volume = v; SettingsManager.apply_audio(); SettingsManager.save_settings())
	opt_quality.item_selected.connect(func(idx): SettingsManager.apply_quality_preset(idx); SettingsManager.save_settings())
	sl_sens.value_changed.connect(func(v): SettingsManager.mouse_sensitivity = v; SettingsManager.save_settings())
	chk_invert.toggled.connect(func(b): SettingsManager.invert_y = b; SettingsManager.save_settings())
	chk_motion.toggled.connect(func(b): SettingsManager.reduce_motion = b; SettingsManager.save_settings())
	chk_subtitles.toggled.connect(func(b): SettingsManager.subtitles_enabled = b; SettingsManager.save_settings())
	chk_fullscreen.toggled.connect(func(b):
		SettingsManager.fullscreen_enabled = b
		SettingsManager.apply_fullscreen()
		SettingsManager.save_settings()
	)
	opt_lang.item_selected.connect(func(idx):
		SettingsManager.language = "pt_BR" if idx == 0 else "en"
		SettingsManager.apply_all()
		SettingsManager.save_settings()
	)
	btn_back.pressed.connect(func(): visible = false)

func _sync_from_manager() -> void:
	sl_master.value = SettingsManager.master_volume
	sl_music.value = SettingsManager.music_volume
	sl_sfx.value = SettingsManager.sfx_volume
	sl_voice.value = SettingsManager.voice_volume
	opt_quality.clear()
	opt_quality.add_item("Baixo / Low (Moto G06)", 0)
	opt_quality.add_item("Médio / Medium", 1)
	opt_quality.add_item("Alto / High", 2)
	opt_quality.selected = SettingsManager.quality_profile
	sl_sens.value = SettingsManager.mouse_sensitivity
	chk_invert.button_pressed = SettingsManager.invert_y
	chk_motion.button_pressed = SettingsManager.reduce_motion
	chk_subtitles.button_pressed = SettingsManager.subtitles_enabled
	chk_fullscreen.button_pressed = SettingsManager.fullscreen_enabled
	opt_lang.clear()
	opt_lang.add_item("Português (BR)", 0)
	opt_lang.add_item("English", 1)
	opt_lang.selected = 0 if SettingsManager.language == "pt_BR" else 1
