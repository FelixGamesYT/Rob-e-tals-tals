extends Node

signal language_changed(locale: String)

var current_locale: String = "pt_BR"
var _table: Dictionary = {}

func _ready() -> void:
	_load_csv()
	set_language(current_locale)

func _load_csv() -> void:
	var f := FileAccess.open("res://localization/translations.csv", FileAccess.READ)
	if f == null:
		return
	var header := f.get_csv_line()
	if header.size() < 3:
		return
	while not f.eof_reached():
		var row := f.get_csv_line()
		if row.size() >= 3 and not row[0].is_empty():
			_table[row[0]] = {
				"pt_BR": row[1],
				"en": row[2],
			}

func set_language(locale: String) -> void:
	if locale != "pt_BR" and locale != "en":
		locale = "pt_BR"
	current_locale = locale
	TranslationServer.set_locale(locale)
	language_changed.emit(current_locale)

func t(key: String) -> String:
	if _table.has(key):
		var entry: Dictionary = _table[key]
		if entry.has(current_locale):
			return str(entry[current_locale])
	return key
