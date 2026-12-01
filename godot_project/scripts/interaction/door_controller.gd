extends Node3D
class_name DoorController

@export var door_id: String = ""
@export var is_locked: bool = true
@export var slide_offset: Vector3 = Vector3(0.0, 2.75, 0.0)

var is_open: bool = false
var _closed_pos: Vector3
var _panel: Node3D
var _status_mat: StandardMaterial3D

func setup(panel: Node3D, status_mat: StandardMaterial3D) -> void:
	_panel = panel
	_status_mat = status_mat
	_closed_pos = panel.position
	_update_indicator()

func unlock_and_open() -> void:
	is_locked = false
	if not is_open:
		is_open = true
		AudioManager.play_door_open()
		var tw := create_tween()
		tw.tween_property(_panel, "position", _closed_pos + slide_offset, 0.65).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_OUT)
	_update_indicator()

func _update_indicator() -> void:
	if _status_mat:
		_status_mat.emission = Color(0.2, 0.72, 0.56) if not is_locked else Color(0.76, 0.16, 0.16)
