extends Node3D

@onready var player: CharacterBody3D = $Player
@onready var hud: CanvasLayer = $HUD
@onready var pause_menu: CanvasLayer = $PauseMenu
@onready var mobile_controls: CanvasLayer = $MobileControls
@onready var horror_events: HorrorEvents = $HorrorEvents

var _doors: Dictionary = {}
var _mat_concrete: StandardMaterial3D
var _mat_metal: StandardMaterial3D
var _mat_floor: StandardMaterial3D
var _mat_green: StandardMaterial3D
var _mat_cyan: StandardMaterial3D
var _mat_red: StandardMaterial3D

func _ready() -> void:
	_mat_concrete = ProceduralMaterials.create_concrete_mat()
	_mat_metal = ProceduralMaterials.create_metal_mat()
	_mat_floor = ProceduralMaterials.create_floor_mat()
	_mat_green = ProceduralMaterials.create_industrial_green_mat()
	_mat_cyan = ProceduralMaterials.create_emissive_mat(Color(0.32, 0.72, 0.82), 1.8)
	_mat_red = ProceduralMaterials.create_emissive_mat(Color(0.84, 0.16, 0.16), 2.0)

	_setup_environment()
	_build_facility_geometry()
	_connect_player_and_ui()
	_restore_or_start()

func _setup_environment() -> void:
	var env := WorldEnvironment.new()
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color(0.025, 0.036, 0.048)
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color(0.11, 0.15, 0.19)
	e.ambient_light_energy = 0.55
	e.fog_enabled = true
	e.fog_light_color = Color(0.04, 0.06, 0.08)
	e.fog_density = 0.042
	env.environment = e
	add_child(env)

func _add_box(pos: Vector3, size: Vector3, mat: Material, with_collision: bool = true) -> MeshInstance3D:
	var mi := MeshInstance3D.new()
	var box := BoxMesh.new()
	box.size = size
	mi.mesh = box
	mi.material_override = mat
	mi.position = pos
	add_child(mi)
	if with_collision:
		var sb := StaticBody3D.new()
		sb.position = pos
		var cs := CollisionShape3D.new()
		var shape := BoxShape3D.new()
		shape.size = size
		cs.shape = shape
		sb.add_child(cs)
		add_child(sb)
	return mi

func _add_room(center: Vector3, size: Vector3, open_north: bool, open_south: bool, open_east: bool = false, open_west: bool = false) -> void:
	var hx := size.x * 0.5
	var hy := size.y * 0.5
	var hz := size.z * 0.5
	# Floor & ceiling
	_add_box(center + Vector3(0, -0.1, 0), Vector3(size.x, 0.2, size.z), _mat_floor)
	_add_box(center + Vector3(0, size.y + 0.1, 0), Vector3(size.x, 0.2, size.z), _mat_concrete)
	# Overhead pipes
	_add_box(center + Vector3(-hx + 0.6, size.y - 0.25, 0), Vector3(0.18, 0.18, size.z - 0.4), _mat_metal, false)
	_add_box(center + Vector3(hx - 0.6, size.y - 0.25, 0), Vector3(0.18, 0.18, size.z - 0.4), _mat_metal, false)

	if not open_north:
		_add_box(center + Vector3(0, hy, -hz), Vector3(size.x, size.y, 0.3), _mat_concrete)
	else:
		_add_wall_with_doorway(center + Vector3(0, hy, -hz), size.x, size.y, true)
	if not open_south:
		_add_box(center + Vector3(0, hy, hz), Vector3(size.x, size.y, 0.3), _mat_concrete)
	else:
		_add_wall_with_doorway(center + Vector3(0, hy, hz), size.x, size.y, true)
	if not open_west:
		_add_box(center + Vector3(-hx, hy, 0), Vector3(0.3, size.y, size.z), _mat_concrete)
	else:
		_add_wall_with_doorway(center + Vector3(-hx, hy, 0), size.z, size.y, false)
	if not open_east:
		_add_box(center + Vector3(hx, hy, 0), Vector3(0.3, size.y, size.z), _mat_concrete)
	else:
		_add_wall_with_doorway(center + Vector3(hx, hy, 0), size.z, size.y, false)

func _add_wall_with_doorway(center: Vector3, span: float, h: float, along_x: bool) -> void:
	var door_w := 2.4
	var side_w := (span - door_w) * 0.5
	if side_w <= 0.1:
		return
	if along_x:
		_add_box(center + Vector3(-(door_w * 0.5 + side_w * 0.5), 0, 0), Vector3(side_w, h, 0.3), _mat_concrete)
		_add_box(center + Vector3((door_w * 0.5 + side_w * 0.5), 0, 0), Vector3(side_w, h, 0.3), _mat_concrete)
		_add_box(center + Vector3(0, h * 0.5 - 0.5, 0), Vector3(door_w, 1.0, 0.3), _mat_concrete)
	else:
		_add_box(center + Vector3(0, 0, -(door_w * 0.5 + side_w * 0.5)), Vector3(0.3, h, side_w), _mat_concrete)
		_add_box(center + Vector3(0, 0, (door_w * 0.5 + side_w * 0.5)), Vector3(0.3, h, side_w), _mat_concrete)
		_add_box(center + Vector3(0, h * 0.5 - 0.5, 0), Vector3(0.3, 1.0, door_w), _mat_concrete)

func _add_door(id: String, pos: Vector3, along_x: bool = true) -> void:
	var dc := DoorController.new()
	dc.door_id = id
	dc.position = pos
	add_child(dc)

	var panel := StaticBody3D.new()
	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = Vector3(2.3, 2.8, 0.2) if along_x else Vector3(0.2, 2.8, 2.3)
	mi.mesh = bm
	mi.material_override = _mat_metal
	panel.add_child(mi)

	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = bm.size
	cs.shape = bs
	panel.add_child(cs)
	panel.position = Vector3(0, 1.4, 0)
	dc.add_child(panel)

	var strip := MeshInstance3D.new()
	var sm := BoxMesh.new()
	sm.size = Vector3(0.6, 0.14, 0.24) if along_x else Vector3(0.24, 0.14, 0.6)
	strip.mesh = sm
	var status_mat := ProceduralMaterials.create_emissive_mat(Color(0.8, 0.18, 0.18), 2.0)
	strip.material_override = status_mat
	strip.position = Vector3(0, 2.88, 0)
	dc.add_child(strip)

	dc.setup(panel, status_mat)
	_doors[id] = dc

func _add_light(pos: Vector3, col: Color, energy: float = 1.6, rng: float = 12.0) -> void:
	var l := OmniLight3D.new()
	l.position = pos
	l.light_color = col
	l.light_energy = energy
	l.omni_range = rng
	l.shadow_enabled = false
	add_child(l)
	horror_events.register_light(l)

func _add_interactable(pos: Vector3, size: Vector3, kind: String, id: String, l_pt: String, l_en: String, mat: Material) -> Interactable:
	var it := Interactable.new()
	it.position = pos
	it.interaction_kind = kind
	it.target_id = id
	it.label_pt = l_pt
	it.label_en = l_en

	var mi := MeshInstance3D.new()
	var bm := BoxMesh.new()
	bm.size = size
	mi.mesh = bm
	mi.material_override = mat
	it.add_child(mi)

	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = size
	cs.shape = bs
	it.add_child(cs)

	it.interacted.connect(_on_interacted)
	add_child(it)
	return it

func _add_sector_trigger(pos: Vector3, size: Vector3, sector_id: int, dialogue_id: String) -> void:
	var area := Area3D.new()
	area.position = pos
	var cs := CollisionShape3D.new()
	var bs := BoxShape3D.new()
	bs.size = size
	cs.shape = bs
	area.add_child(cs)
	area.body_entered.connect(func(body: Node3D):
		if body == player:
			GameManager.set_sector(sector_id)
			if not dialogue_id.is_empty():
				DialogueManager.trigger(dialogue_id)
			GameManager.save_current_progress(player.global_position, player.rotation.y)
	)
	add_child(area)

func _build_facility_geometry() -> void:
	# Sector 1: Containment (z = 0 to -8)
	_add_room(Vector3(0, 0, -4), Vector3(8, 3.6, 8), true, false)
	_add_light(Vector3(0, 3.1, -4), Color(0.68, 0.82, 0.92), 1.4, 11.0)
	_add_box(Vector3(-2.6, 0.45, -4.5), Vector3(1.2, 0.9, 2.2), _mat_metal) # Stasis bed
	_add_interactable(Vector3(3.65, 1.3, -4.5), Vector3(0.25, 0.9, 0.7), "puzzle", "breaker_s1", "[E] Painel Elétrico", "[E] Breaker Panel", _mat_green)
	_add_interactable(Vector3(-2.6, 0.98, -4.0), Vector3(0.42, 0.08, 0.55), "document", "doc_01", "[E] Ler Memorando #01", "[E] Read Memo #01", _mat_cyan)
	_add_door("door_s1", Vector3(0, 0, -8), true)

	# Sector 2: Observation Corridor + Secret Server Alcove East (z = -8 to -22)
	_add_room(Vector3(0, 0, -15), Vector3(7, 3.6, 14), true, true, true, false)
	_add_light(Vector3(0, 3.1, -13), Color(0.58, 0.74, 0.80), 1.3, 12.0)
	_add_light(Vector3(0, 3.1, -19), Color(0.80, 0.25, 0.25), 0.9, 9.0)
	_add_sector_trigger(Vector3(0, 1.5, -11), Vector3(6, 3, 2), 2, "s2_enter")
	_add_interactable(Vector3(-2.9, 1.0, -15), Vector3(0.9, 1.1, 1.6), "document", "doc_02", "[E] Ler Registro de Turno", "[E] Read Shift Log", _mat_cyan)
	_add_interactable(Vector3(1.8, 1.35, -21.7), Vector3(0.35, 0.45, 0.18), "puzzle", "keypad_s2", "[E] Teclado de Segurança", "[E] Security Keypad", _mat_red)
	_add_door("door_s2", Vector3(0, 0, -22), true)

	# Secret Server Room (East of Sector 2: x = 3.5 to 10.5, z = -15)
	_add_room(Vector3(7, 0, -15), Vector3(7, 3.6, 6), false, false, false, true)
	_add_light(Vector3(7, 3.0, -15), Color(0.28, 0.68, 0.66), 1.2, 10.0)
	_add_box(Vector3(9.4, 1.2, -16.8), Vector3(0.8, 2.4, 1.2), _mat_metal)
	_add_box(Vector3(9.4, 1.2, -13.2), Vector3(0.8, 2.4, 1.2), _mat_metal)
	_add_interactable(Vector3(7.2, 0.95, -15), Vector3(0.7, 0.8, 0.7), "document", "doc_05", "[E] Acessar Arquivo 00-ARCHITECT", "[E] Access File 00-ARCHITECT", _mat_cyan)
	_add_sector_trigger(Vector3(6.2, 1.5, -15), Vector3(2, 3, 4), 2, "secret_found")

	# Sector 3: Laboratories (z = -22 to -36)
	_add_room(Vector3(0, 0, -29), Vector3(11, 3.8, 14), true, true)
	_add_light(Vector3(0, 3.3, -29), Color(0.52, 0.78, 0.76), 1.5, 14.0)
	_add_sector_trigger(Vector3(0, 1.5, -24.5), Vector3(8, 3, 2), 3, "s3_enter")
	_add_interactable(Vector3(-4.2, 1.2, -27), Vector3(0.7, 1.4, 0.7), "valve", "valve_1", "[E] Estabilizar Válvula Criogênica A", "[E] Stabilize Cryo Valve A", _mat_green)
	_add_interactable(Vector3(4.2, 1.2, -29), Vector3(0.7, 1.4, 0.7), "valve", "valve_2", "[E] Estabilizar Válvula Criogênica B", "[E] Stabilize Cryo Valve B", _mat_green)
	_add_interactable(Vector3(-4.2, 1.2, -32), Vector3(0.7, 1.4, 0.7), "valve", "valve_3", "[E] Estabilizar Válvula Criogênica C", "[E] Stabilize Cryo Valve C", _mat_green)
	_add_interactable(Vector3(0.0, 0.95, -29), Vector3(1.4, 0.9, 1.0), "document", "doc_03", "[E] Ler Relatório Criogênico", "[E] Read Cryogenic Report", _mat_cyan)
	_add_door("door_s3", Vector3(0, 0, -36), true)

	# Sector 4: Maintenance (z = -36 to -50)
	_add_room(Vector3(0, 0, -43), Vector3(9, 4.0, 14), true, true)
	_add_light(Vector3(0, 3.4, -43), Color(0.84, 0.56, 0.34), 1.2, 13.0)
	_add_sector_trigger(Vector3(0, 1.5, -38.5), Vector3(7, 3, 2), 4, "s4_enter")
	_add_interactable(Vector3(-3.6, 1.1, -43), Vector3(0.7, 1.1, 0.7), "document", "doc_04", "[E] Ler Ordem de Evacuação", "[E] Read Evacuation Order", _mat_cyan)
	_add_interactable(Vector3(3.6, 1.3, -43), Vector3(0.4, 1.2, 1.2), "puzzle", "conduits_s4", "[E] Painel de Barramentos (B-A-C)", "[E] Conduit Bus Panel (B-A-C)", _mat_green)
	_add_door("door_s4", Vector3(0, 0, -50), true)

	# Sector 5: Central Core (z = -50 to -64)
	_add_room(Vector3(0, 0, -57), Vector3(12, 4.8, 14), false, true)
	_add_light(Vector3(0, 4.0, -57), Color(0.32, 0.74, 0.86), 2.0, 18.0)
	_add_sector_trigger(Vector3(0, 1.5, -52.5), Vector3(9, 3, 2), 5, "s5_enter")
	_add_box(Vector3(0, 2.4, -59), Vector3(1.8, 4.6, 1.8), _mat_cyan, true) # V.E.S.P.E.R. Core Pillar
	_add_interactable(Vector3(0, 1.1, -56.5), Vector3(1.3, 1.1, 0.8), "puzzle", "core_s5", "[E] Terminal do Núcleo Central", "[E] Central Core Terminal", _mat_metal)

func _connect_player_and_ui() -> void:
	var ray: RayCast3D = player.get_node("Head/Camera3D/InteractRay")
	if ray and hud.has_method("set_interact_prompt"):
		ray.target_changed.connect(func(_node, prompt): hud.set_interact_prompt(prompt))
	if mobile_controls.has_method("bind_player"):
		mobile_controls.bind_player(player)

func _restore_or_start() -> void:
	var data := GameManager.pending_load_data
	if not data.is_empty() and data.has("player_pos"):
		var p: Array = data["player_pos"]
		player.global_position = Vector3(float(p[0]), float(p[1]), float(p[2]))
		player.rotation.y = float(data.get("player_yaw", 0.0))
		if GameManager.is_puzzle_solved("breaker_s1") and _doors.has("door_s1"):
			_doors["door_s1"].unlock_and_open()
		if GameManager.is_puzzle_solved("keypad_s2") and _doors.has("door_s2"):
			_doors["door_s2"].unlock_and_open()
		if GameManager.is_puzzle_solved("valves_s3") and _doors.has("door_s3"):
			_doors["door_s3"].unlock_and_open()
		if GameManager.is_puzzle_solved("conduits_s4") and _doors.has("door_s4"):
			_doors["door_s4"].unlock_and_open()
		GameManager.pending_load_data = {}
	else:
		player.global_position = Vector3(0, 0.2, -2.2)
		player.rotation.y = 0.0
		DialogueManager.trigger("intro_wake")
	AudioManager.set_sector_ambience(GameManager.current_sector)

func _on_interacted(kind: String, id: String) -> void:
	match kind:
		"document":
			GameManager.collect_document(id)
			hud.open_document(id, player)
			GameManager.save_current_progress(player.global_position, player.rotation.y)
		"valve":
			GameManager.cryovalves_done[id] = true
			AudioManager.play_door_open()
			if GameManager.cryovalves_done.size() >= 3:
				GameManager.mark_puzzle_solved("valves_s3")
				if _doors.has("door_s3"):
					_doors["door_s3"].unlock_and_open()
				DialogueManager.trigger("s3_stabilized")
				GameManager.save_current_progress(player.global_position, player.rotation.y)
		"puzzle":
			hud.open_puzzle(id, player, func(solved_id: String):
				_handle_puzzle_solved(solved_id)
			)

func _handle_puzzle_solved(puzzle_id: String) -> void:
	GameManager.mark_puzzle_solved(puzzle_id)
	match puzzle_id:
		"breaker_s1":
			if _doors.has("door_s1"):
				_doors["door_s1"].unlock_and_open()
			DialogueManager.trigger("s1_power_on")
		"keypad_s2":
			if _doors.has("door_s2"):
				_doors["door_s2"].unlock_and_open()
			DialogueManager.trigger("s2_unlocked")
		"conduits_s4":
			if _doors.has("door_s4"):
				_doors["door_s4"].unlock_and_open()
			DialogueManager.trigger("s4_conduits_done")
		"core_purge", "core_merge":
			GameManager.trigger_ending(puzzle_id)
	GameManager.save_current_progress(player.global_position, player.rotation.y)
