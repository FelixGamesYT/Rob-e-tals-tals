extends CharacterBody3D

@export var walk_speed: float = 3.8
@export var sprint_speed: float = 6.0
@export var accel: float = 12.0
@export var decel: float = 14.0
@export var gravity: float = 14.0

@onready var head: Node3D = $Head
@onready var camera: Camera3D = $Head/Camera3D
@onready var interact_ray: RayCast3D = $Head/Camera3D/InteractRay
@onready var flashlight: SpotLight3D = $Head/Camera3D/Flashlight

var _pitch: float = 0.0
var _bob_time: float = 0.0
var _step_accum: float = 0.0
var _sprint_toggled: bool = false
var _touch_move: Vector2 = Vector2.ZERO
var _touch_sprint: bool = false
var _ui_locked: bool = false

func _ready() -> void:
	if not SettingsManager.should_show_touch_controls():
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
	SettingsManager.settings_applied.connect(_apply_camera_settings)
	_apply_camera_settings()

func _apply_camera_settings() -> void:
	if camera:
		camera.far = SettingsManager.view_distance
	if flashlight:
		flashlight.shadow_enabled = SettingsManager.shadows_enabled

func set_ui_locked(locked: bool) -> void:
	_ui_locked = locked
	if locked:
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	elif not SettingsManager.should_show_touch_controls() and not GameManager.is_paused:
		Input.mouse_mode = Input.MOUSE_MODE_CAPTURED

func set_touch_move(vec: Vector2) -> void:
	_touch_move = vec

func add_touch_look(delta_px: Vector2) -> void:
	if _ui_locked or GameManager.is_paused:
		return
	var sens := SettingsManager.mouse_sensitivity * 0.008
	var inv := -1.0 if SettingsManager.invert_y else 1.0
	rotate_y(-delta_px.x * sens)
	_pitch = clampf(_pitch - delta_px.y * sens * inv, deg_to_rad(-78.0), deg_to_rad(78.0))
	head.rotation.x = _pitch

func set_touch_sprint(active: bool) -> void:
	_touch_sprint = active

func trigger_interact() -> void:
	if _ui_locked or GameManager.is_paused:
		return
	if interact_ray and interact_ray.has_method("try_interact"):
		interact_ray.try_interact()

func _unhandled_input(event: InputEvent) -> void:
	if _ui_locked or GameManager.is_paused:
		return
	if event is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		var sens := SettingsManager.mouse_sensitivity * 0.01
		var inv := -1.0 if SettingsManager.invert_y else 1.0
		rotate_y(-event.relative.x * sens)
		_pitch = clampf(_pitch - event.relative.y * sens * inv, deg_to_rad(-78.0), deg_to_rad(78.0))
		head.rotation.x = _pitch
	elif event.is_action_pressed("sprint") and SettingsManager.toggle_sprint:
		_sprint_toggled = not _sprint_toggled
	elif event.is_action_pressed("interact"):
		trigger_interact()
	elif event.is_action_pressed("toggle_fullscreen"):
		SettingsManager.toggle_fullscreen()

func _physics_process(delta: float) -> void:
	if not is_on_floor():
		velocity.y -= gravity * delta

	if _ui_locked:
		velocity.x = move_toward(velocity.x, 0.0, decel * delta)
		velocity.z = move_toward(velocity.z, 0.0, decel * delta)
		move_and_slide()
		return

	var input_dir := Input.get_vector("move_left", "move_right", "move_forward", "move_back")
	if _touch_move.length() > 0.08:
		input_dir = _touch_move

	var sprinting := _touch_sprint or (_sprint_toggled if SettingsManager.toggle_sprint else Input.is_action_pressed("sprint"))
	var target_speed := sprint_speed if (sprinting and input_dir.length() > 0.1) else walk_speed
	var direction := (transform.basis * Vector3(input_dir.x, 0.0, input_dir.y)).normalized()

	if direction != Vector3.ZERO:
		velocity.x = move_toward(velocity.x, direction.x * target_speed, accel * delta)
		velocity.z = move_toward(velocity.z, direction.z * target_speed, accel * delta)
	else:
		velocity.x = move_toward(velocity.x, 0.0, decel * delta)
		velocity.z = move_toward(velocity.z, 0.0, decel * delta)

	move_and_slide()

	var horiz_speed := Vector2(velocity.x, velocity.z).length()
	if horiz_speed > 0.4 and is_on_floor():
		_step_accum += horiz_speed * delta
		var step_dist := 1.85 if not sprinting else 1.55
		if _step_accum >= step_dist:
			_step_accum = 0.0
			AudioManager.play_footstep(sprinting)
		if not SettingsManager.reduce_motion:
			_bob_time += delta * (11.0 if sprinting else 7.5)
			head.position.y = 1.65 + sin(_bob_time) * (0.045 if sprinting else 0.025)
	else:
		head.position.y = move_toward(head.position.y, 1.65, delta * 3.0)
