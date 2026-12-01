extends CanvasLayer

@onready var move_pad: Control = $Root/MovePad
@onready var look_zone: Control = $Root/LookZone
@onready var btn_interact: Button = $Root/Buttons/BtnInteract
@onready var btn_sprint: Button = $Root/Buttons/BtnSprint
@onready var btn_pause: Button = $Root/BtnPause

var _player: Node = null
var _move_touch_idx: int = -1
var _look_touch_idx: int = -1
var _move_origin: Vector2 = Vector2.ZERO
var _sprint_on: bool = false

func _ready() -> void:
	_update_visibility()
	SettingsManager.settings_applied.connect(_update_visibility)
	btn_interact.pressed.connect(func():
		if _player and _player.has_method("trigger_interact"):
			_player.trigger_interact()
	)
	btn_sprint.pressed.connect(func():
		_sprint_on = not _sprint_on
		if _player and _player.has_method("set_touch_sprint"):
			_player.set_touch_sprint(_sprint_on)
	)
	btn_pause.pressed.connect(func():
		GameManager.set_paused(not GameManager.is_paused)
	)

func bind_player(p: Node) -> void:
	_player = p

func _update_visibility() -> void:
	visible = SettingsManager.should_show_touch_controls()

func _input(event: InputEvent) -> void:
	if not visible or _player == null or GameManager.is_paused:
		return
	if event is InputEventScreenTouch:
		if event.pressed:
			if move_pad.get_global_rect().has_point(event.position) and _move_touch_idx == -1:
				_move_touch_idx = event.index
				_move_origin = event.position
			elif look_zone.get_global_rect().has_point(event.position) and _look_touch_idx == -1:
				_look_touch_idx = event.index
		else:
			if event.index == _move_touch_idx:
				_move_touch_idx = -1
				_player.set_touch_move(Vector2.ZERO)
			elif event.index == _look_touch_idx:
				_look_touch_idx = -1
	elif event is InputEventScreenDrag:
		if event.index == _move_touch_idx:
			var delta_v := (event.position - _move_origin) / 64.0
			_player.set_touch_move(delta_v.limit_length(1.0))
		elif event.index == _look_touch_idx:
			_player.add_touch_look(event.relative)
