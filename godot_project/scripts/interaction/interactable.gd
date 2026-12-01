extends StaticBody3D
class_name Interactable

signal interacted(kind: String, id: String)

@export var interaction_kind: String = "object"
@export var target_id: String = ""
@export var label_pt: String = "[E] Interagir"
@export var label_en: String = "[E] Interact"

func get_prompt() -> String:
	return label_pt if LocalizationManager.current_locale == "pt_BR" else label_en

func interact() -> void:
	interacted.emit(interaction_kind, target_id)
