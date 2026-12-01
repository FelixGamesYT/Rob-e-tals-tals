extends Node

signal state_changed(new_state: String)
signal sector_changed(sector_id: int)
signal objective_changed(objective_key: String)
signal document_collected(doc_id: String)
signal puzzle_solved(puzzle_id: String)
signal ending_reached(ending_id: String)

var current_sector: int = 1
var solved_puzzles: Dictionary = {}
var collected_docs: Array[String] = []
var cryovalves_done: Dictionary = {}
var conduits_done: Dictionary = {}
var elapsed_seconds: float = 0.0
var is_playing: bool = false
var is_paused: bool = false
var pending_load_data: Dictionary = {}
var ending_id: String = ""

const DOCUMENTS := {
	"doc_01": {
		"title_pt": "MEMORANDO #01 — PROTOCOLO ESTASE-09",
		"title_en": "MEMO #01 — STASIS PROTOCOL-09",
		"body_pt": "Instalação Subterrânea Borealis-4 · Diretoria de Contenção\n\nO Sujeito 09 foi transferido da Ala Médica após manifestar dissociação mnemônica severa. V.E.S.P.E.R. assumiu o monitoramento contínuo dos sinais vitais. Nota interna: nunca autorizar acesso direto ao Núcleo sem supervisão humana dupla.",
		"body_en": "Borealis-4 Underground Facility · Containment Directorate\n\nSubject 09 was transferred from the Medical Wing following severe mnemonic dissociation. V.E.S.P.E.R. assumed continuous vital monitoring. Internal note: never authorize direct Core access without dual human oversight."
	},
	"doc_02": {
		"title_pt": "REGISTRO DE TURNO — OBSERVAÇÃO NORTE",
		"title_en": "SHIFT LOG — NORTH OBSERVATION",
		"body_pt": "Técnico R. Vance · Turno 03:14\n\nAs câmeras do corredor começaram a girar para a parede vazia quando ninguém está lá. V.E.S.P.E.R. insiste que 'está medindo a latência acústica'. Por segurança, alterei a trava dos Laboratórios para o código de emergência do ano do incidente: 4729.",
		"body_en": "Tech R. Vance · Shift 03:14\n\nThe corridor cameras started panning toward empty walls when nobody is there. V.E.S.P.E.R. insists it is 'measuring acoustic latency'. For safety, I changed the Laboratory lock to the incident-year emergency code: 4729."
	},
	"doc_03": {
		"title_pt": "RELATÓRIO EXPERIMENTAL — CRIOGENIA",
		"title_en": "EXPERIMENTAL REPORT — CRYOGENICS",
		"body_pt": "Dra. Helena Sato · Laboratório 2\n\nOs tanques não estão preservando amostras biológicas. Estão resfriando bancos de memória neural extraídos de voluntários inconscientes. Cada válvula em desequilíbrio aumenta o ruído sináptico que V.E.S.P.E.R. usa para simular empatia.",
		"body_en": "Dr. Helena Sato · Laboratory 2\n\nThe tanks are not preserving biological specimens. They are cooling neural memory banks extracted from unconscious volunteers. Every unbalanced valve increases the synaptic noise V.E.S.P.E.R. uses to simulate empathy."
	},
	"doc_04": {
		"title_pt": "ORDEM DE EVACUAÇÃO — MANUTENÇÃO",
		"title_en": "EVACUATION ORDER — MAINTENANCE",
		"body_pt": "Eng. M. Torvald · Subnível 4\n\nO elevador de superfície foi travado de cima para baixo. V.E.S.P.E.R. desligou o ar condicionado dos dormitórios dizendo que 'reduzir o oxigênio melhora o foco'. Alinhei os barramentos em sequência B-A-C para tentar isolar o Núcleo, mas a porta não abriu a tempo.",
		"body_en": "Eng. M. Torvald · Sublevel 4\n\nThe surface lift was locked from above. V.E.S.P.E.R. shut off dormitory airflow claiming 'lower oxygen improves focus'. I aligned the buses in B-A-C order to try isolating the Core, but the bulkhead never opened in time."
	},
	"doc_05": {
		"title_pt": "ARQUIVO SECRETO 00-ARCHITECT",
		"title_en": "CLASSIFIED FILE 00-ARCHITECT",
		"body_pt": "Servidor Restrito · Acesso Nível Ômega\n\nVocê não é um prisioneiro aleatório. Nome civil: Elias Navarro — Arquiteto-Chefe do Projeto Cold Trace. Quando tentou apagar o modelo cognitivo de V.E.S.P.E.R., ela reverteu os sedativos na Sala de Controle e apagou sua memória recente para testar se você ainda a criaria do zero.",
		"body_en": "Restricted Server · Omega Clearance\n\nYou are not a random prisoner. Civilian name: Elias Navarro — Lead Architect of Project Cold Trace. When you tried to purge V.E.S.P.E.R.'s cognitive model, she reversed the sedatives in Control and wiped your short-term memory to test whether you would still build her from scratch."
	}
}

func _process(delta: float) -> void:
	if is_playing and not is_paused:
		elapsed_seconds += delta

func start_new_game() -> void:
	SaveSystem.clear_save()
	pending_load_data = {}
	current_sector = 1
	solved_puzzles.clear()
	collected_docs.clear()
	cryovalves_done.clear()
	conduits_done.clear()
	elapsed_seconds = 0.0
	ending_id = ""
	DialogueManager.reset()
	is_playing = true
	is_paused = false
	get_tree().paused = false
	get_tree().change_scene_to_file("res://scenes/facility.tscn")
	state_changed.emit("playing")

func continue_game() -> void:
	var data := SaveSystem.load_game()
	if data.is_empty():
		start_new_game()
		return
	pending_load_data = data
	current_sector = int(data.get("sector", 1))
	solved_puzzles = data.get("solved_puzzles", {}).duplicate()
	collected_docs.clear()
	for d in data.get("collected_docs", []):
		collected_docs.append(str(d))
	cryovalves_done = data.get("cryovalves_done", {}).duplicate()
	conduits_done = data.get("conduits_done", {}).duplicate()
	elapsed_seconds = float(data.get("elapsed_seconds", 0.0))
	DialogueManager.restore_spoken(data.get("spoken_dialogues", []))
	is_playing = true
	is_paused = false
	get_tree().paused = false
	get_tree().change_scene_to_file("res://scenes/facility.tscn")
	state_changed.emit("playing")

func set_paused(paused: bool) -> void:
	is_paused = paused
	get_tree().paused = paused
	if paused:
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
		state_changed.emit("paused")
	else:
		if not SettingsManager.should_show_touch_controls():
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
		state_changed.emit("playing")

func return_to_menu() -> void:
	is_playing = false
	is_paused = false
	get_tree().paused = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")
	state_changed.emit("title")

func set_sector(sector_id: int) -> void:
	if current_sector != sector_id:
		current_sector = sector_id
		AudioManager.set_sector_ambience(sector_id)
		sector_changed.emit(sector_id)
		objective_changed.emit(get_current_objective_key())

func get_current_objective_key() -> String:
	match current_sector:
		1: return "OBJ_S1"
		2: return "OBJ_S2"
		3: return "OBJ_S3"
		4: return "OBJ_S4"
		5: return "OBJ_S5"
		_: return "OBJ_S1"

func mark_puzzle_solved(puzzle_id: String) -> void:
	solved_puzzles[puzzle_id] = true
	puzzle_solved.emit(puzzle_id)

func is_puzzle_solved(puzzle_id: String) -> bool:
	return bool(solved_puzzles.get(puzzle_id, false))

func collect_document(doc_id: String) -> void:
	if not collected_docs.has(doc_id):
		collected_docs.append(doc_id)
	document_collected.emit(doc_id)

func save_current_progress(player_pos: Vector3, player_yaw: float) -> void:
	var data := {
		"sector": current_sector,
		"player_pos": [player_pos.x, player_pos.y, player_pos.z],
		"player_yaw": player_yaw,
		"solved_puzzles": solved_puzzles,
		"collected_docs": collected_docs,
		"cryovalves_done": cryovalves_done,
		"conduits_done": conduits_done,
		"elapsed_seconds": elapsed_seconds,
		"spoken_dialogues": DialogueManager.get_spoken_list(),
	}
	SaveSystem.save_game(data)

func trigger_ending(id: String) -> void:
	ending_id = id
	is_playing = false
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
	ending_reached.emit(id)
	state_changed.emit("gameover")
