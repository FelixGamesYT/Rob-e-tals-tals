extends Node

signal settings_applied

const CONFIG_PATH := "user://settings.cfg"

enum QualityProfile { LOW = 0, MEDIUM = 1, HIGH = 2 }

var master_volume: float = 0.85
var music_volume: float = 0.70
var sfx_volume: float = 0.85
var voice_volume: float = 0.90

var quality_profile: int = QualityProfile.MEDIUM
var render_scale: float = 0.85
var shadows_enabled: bool = true
var effects_enabled: bool = true
var view_distance: float = 48.0

var mouse_sensitivity: float = 0.22
var invert_y: bool = false
var toggle_sprint: bool = false

var reduce_motion: bool = false
var subtitles_enabled: bool = true
var text_scale: float = 1.0
var reduce_flashing: bool = false
var touch_controls_mode: int = 0 # 0=Auto, 1=Always On, 2=Off

var fullscreen_enabled: bool = false
var language: String = "pt_BR"

func _ready() -> void:
	load_settings()
	apply_all()

func is_mobile_device() -> bool:
	return OS.has_feature("mobile") or OS.has_feature("android") or OS.has_feature("ios")

func should_show_touch_controls() -> bool:
	if touch_controls_mode == 1:
		return true
	if touch_controls_mode == 2:
		return false
	return is_mobile_device()

func apply_quality_preset(profile: int) -> void:
	quality_profile = clampi(profile, 0, 2)
	match quality_profile:
		QualityProfile.LOW:
			# Optimized for Motorola Moto G06 entry-level hardware
			render_scale = 0.65
			shadows_enabled = false
			effects_enabled = false
			view_distance = 32.0
		QualityProfile.MEDIUM:
			render_scale = 0.85
			shadows_enabled = true
			effects_enabled = true
			view_distance = 48.0
		QualityProfile.HIGH:
			render_scale = 1.0
			shadows_enabled = true
			effects_enabled = true
			view_distance = 72.0
	apply_graphics()

func apply_all() -> void:
	apply_audio()
	apply_graphics()
	apply_fullscreen()
	LocalizationManager.set_language(language)
	settings_applied.emit()

func apply_audio() -> void:
	if AudioManager:
		AudioManager.set_bus_volumes(master_volume, music_volume, sfx_volume, voice_volume)

func apply_graphics() -> void:
	var vp := get_viewport()
	if vp:
		vp.scaling_3d_scale = clampf(render_scale, 0.5, 1.0)
	var shadow_atlas := 2048 if quality_profile == QualityProfile.HIGH else 1024
	RenderingServer.directional_shadow_atlas_set_size(shadow_atlas, true)

func apply_fullscreen() -> void:
	if OS.has_feature("web"):
		DisplayServer.window_set_mode(
			DisplayServer.WINDOW_MODE_FULLSCREEN if fullscreen_enabled else DisplayServer.WINDOW_MODE_WINDOWED
		)
		return
	if is_mobile_device():
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)
		return
	if fullscreen_enabled:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_FULLSCREEN)
	else:
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED)
		DisplayServer.window_set_flag(DisplayServer.WINDOW_FLAG_BORDERLESS, false)

func toggle_fullscreen() -> bool:
	fullscreen_enabled = not fullscreen_enabled
	apply_fullscreen()
	save_settings()
	settings_applied.emit()
	return fullscreen_enabled

func save_settings() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("audio", "master", master_volume)
	cfg.set_value("audio", "music", music_volume)
	cfg.set_value("audio", "sfx", sfx_volume)
	cfg.set_value("audio", "voice", voice_volume)
	cfg.set_value("graphics", "quality", quality_profile)
	cfg.set_value("graphics", "render_scale", render_scale)
	cfg.set_value("graphics", "shadows", shadows_enabled)
	cfg.set_value("graphics", "effects", effects_enabled)
	cfg.set_value("graphics", "view_distance", view_distance)
	cfg.set_value("controls", "sensitivity", mouse_sensitivity)
	cfg.set_value("controls", "invert_y", invert_y)
	cfg.set_value("controls", "toggle_sprint", toggle_sprint)
	cfg.set_value("accessibility", "reduce_motion", reduce_motion)
	cfg.set_value("accessibility", "subtitles", subtitles_enabled)
	cfg.set_value("accessibility", "text_scale", text_scale)
	cfg.set_value("accessibility", "reduce_flashing", reduce_flashing)
	cfg.set_value("accessibility", "touch_controls", touch_controls_mode)
	cfg.set_value("display", "fullscreen", fullscreen_enabled)
	cfg.set_value("locale", "language", language)
	cfg.save(CONFIG_PATH)

func load_settings() -> void:
	var cfg := ConfigFile.new()
	if cfg.load(CONFIG_PATH) != OK:
		if is_mobile_device():
			apply_quality_preset(QualityProfile.LOW)
		return
	master_volume = cfg.get_value("audio", "master", 0.85)
	music_volume = cfg.get_value("audio", "music", 0.70)
	sfx_volume = cfg.get_value("audio", "sfx", 0.85)
	voice_volume = cfg.get_value("audio", "voice", 0.90)
	quality_profile = cfg.get_value("graphics", "quality", QualityProfile.MEDIUM)
	render_scale = cfg.get_value("graphics", "render_scale", 0.85)
	shadows_enabled = cfg.get_value("graphics", "shadows", true)
	effects_enabled = cfg.get_value("graphics", "effects", true)
	view_distance = cfg.get_value("graphics", "view_distance", 48.0)
	mouse_sensitivity = cfg.get_value("controls", "sensitivity", 0.22)
	invert_y = cfg.get_value("controls", "invert_y", false)
	toggle_sprint = cfg.get_value("controls", "toggle_sprint", false)
	reduce_motion = cfg.get_value("accessibility", "reduce_motion", false)
	subtitles_enabled = cfg.get_value("accessibility", "subtitles", true)
	text_scale = cfg.get_value("accessibility", "text_scale", 1.0)
	reduce_flashing = cfg.get_value("accessibility", "reduce_flashing", false)
	touch_controls_mode = cfg.get_value("accessibility", "touch_controls", 0)
	fullscreen_enabled = cfg.get_value("display", "fullscreen", false)
	language = cfg.get_value("locale", "language", "pt_BR")
