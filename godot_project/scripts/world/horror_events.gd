extends Node
class_name HorrorEvents

var _lights: Array[Light3D] = []
var _timer: float = 9.0
var _rng := RandomNumberGenerator.new()

func register_light(light: Light3D) -> void:
	_lights.append(light)

func _process(delta: float) -> void:
	if not GameManager.is_playing or GameManager.is_paused:
		return
	_timer -= delta
	if _timer <= 0.0:
		_timer = _rng.randf_range(11.0, 22.0)
		_trigger_random_event()

func _trigger_random_event() -> void:
	var roll := _rng.randi_range(0, 2)
	match roll:
		0:
			if SettingsManager.reduce_flashing or _lights.is_empty():
				return
			var l := _lights[_rng.randi_range(0, _lights.size() - 1)]
			var base_e := l.light_energy
			var tw := create_tween()
			tw.tween_property(l, "light_energy", base_e * 0.15, 0.08)
			tw.tween_property(l, "light_energy", base_e, 0.12)
			tw.tween_property(l, "light_energy", base_e * 0.2, 0.07)
			tw.tween_property(l, "light_energy", base_e, 0.16)
		1:
			AudioManager.play_tone(_rng.randf_range(58.0, 78.0), 0.35, 0.22)
		2:
			AudioManager.set_silence_cut(true)
			var tw := create_tween()
			tw.tween_interval(1.6)
			tw.tween_callback(func(): AudioManager.set_silence_cut(false))
