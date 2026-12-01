extends Node

var _ambient_player: AudioStreamPlayer
var _sfx_player: AudioStreamPlayer
var _voice_player: AudioStreamPlayer

var _ambient_gen: AudioStreamGenerator
var _ambient_playback: AudioStreamGeneratorPlayback
var _ambient_phase: float = 0.0
var _sector_freq: float = 54.0
var _ambient_active: bool = true

var _master_gain: float = 0.85
var _music_gain: float = 0.70
var _sfx_gain: float = 0.85
var _voice_gain: float = 0.90

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_ambient_player = AudioStreamPlayer.new()
	_ambient_gen = AudioStreamGenerator.new()
	_ambient_gen.mix_rate = 22050.0
	_ambient_gen.buffer_length = 0.25
	_ambient_player.stream = _ambient_gen
	_ambient_player.volume_db = -14.0
	add_child(_ambient_player)
	_ambient_player.play()
	_ambient_playback = _ambient_player.get_stream_playback()

	_sfx_player = AudioStreamPlayer.new()
	add_child(_sfx_player)

	_voice_player = AudioStreamPlayer.new()
	add_child(_voice_player)

func _process(_delta: float) -> void:
	if not _ambient_active or _ambient_playback == null:
		return
	var frames := _ambient_playback.get_frames_available()
	if frames <= 0:
		return
	var sr := 22050.0
	for i in range(frames):
		_ambient_phase += 1.0 / sr
		var drone := sin(_ambient_phase * TAU * _sector_freq) * 0.24
		var sub := sin(_ambient_phase * TAU * (_sector_freq * 0.5)) * 0.18
		var vent := (randf() * 2.0 - 1.0) * 0.035
		var sample := clampf((drone + sub + vent) * _master_gain * _music_gain, -0.8, 0.8)
		_ambient_playback.push_frame(Vector2(sample, sample))

func set_bus_volumes(master: float, music: float, sfx: float, voice: float) -> void:
	_master_gain = master
	_music_gain = music
	_sfx_gain = sfx
	_voice_gain = voice
	if _ambient_player:
		_ambient_player.volume_db = linear_to_db(maxf(0.001, master * music * 0.55))

func set_sector_ambience(sector_id: int) -> void:
	match sector_id:
		1: _sector_freq = 52.0
		2: _sector_freq = 60.0
		3: _sector_freq = 68.0
		4: _sector_freq = 44.0
		5: _sector_freq = 38.0
		_: _sector_freq = 55.0

func set_silence_cut(muted: bool) -> void:
	_ambient_active = not muted
	_ambient_player.stream_paused = muted

func play_tone(freq: float, duration: float, volume_scale: float = 0.4, is_voice: bool = false) -> void:
	var player := _voice_player if is_voice else _sfx_player
	var gen := AudioStreamGenerator.new()
	gen.mix_rate = 22050.0
	gen.buffer_length = duration + 0.05
	player.stream = gen
	var gain := _master_gain * (_voice_gain if is_voice else _sfx_gain) * volume_scale
	player.volume_db = linear_to_db(maxf(0.001, gain))
	player.play()
	var pb := player.get_stream_playback() as AudioStreamGeneratorPlayback
	if pb == null:
		return
	var total := int(22050.0 * duration)
	for i in range(total):
		var t := float(i) / 22050.0
		var env := sin(PI * clampf(t / duration, 0.0, 1.0))
		var s := sin(t * TAU * freq) * env * 0.5
		pb.push_frame(Vector2(s, s))

func play_footstep(sprinting: bool) -> void:
	var f := randf_range(95.0, 125.0) if not sprinting else randf_range(120.0, 155.0)
	play_tone(f, 0.055, 0.28)

func play_interact() -> void:
	play_tone(540.0, 0.07, 0.35)

func play_door_open() -> void:
	play_tone(130.0, 0.35, 0.45)

func play_alarm() -> void:
	play_tone(780.0, 0.24, 0.48)

func play_vesper_chime(mood: String = "calm") -> void:
	match mood:
		"irritated": play_tone(210.0, 0.22, 0.45, true)
		"curious": play_tone(460.0, 0.18, 0.38, true)
		_: play_tone(330.0, 0.16, 0.35, true)
