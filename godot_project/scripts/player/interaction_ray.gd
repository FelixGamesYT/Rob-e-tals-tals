extends RayCast3D

signal target_changed(interactable: Node, prompt: String)

var _current_target: Node = null

func _process(_delta: float) -> void:
	if not is_colliding():
		if _current_target != null:
			_current_target = null
			target_changed.emit(null, "")
		return

	var col := get_collider()
	var node: Node = col
	while node != null and not node.has_method("interact"):
		node = node.get_parent()

	if node != _current_target:
		_current_target = node
		if _current_target != null and _current_target.has_method("get_prompt"):
			target_changed.emit(_current_target, _current_target.get_prompt())
		elif _current_target != null:
			target_changed.emit(_current_target, LocalizationManager.t("PROMPT_INTERACT"))
		else:
			target_changed.emit(null, "")

func try_interact() -> void:
	if _current_target != null and _current_target.has_method("interact"):
		AudioManager.play_interact()
		_current_target.interact()
