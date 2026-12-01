extends Node

signal dialogue_triggered(speaker: String, text: String, tone: String)

var _spoken_ids: Dictionary = {}

const LINES := {
	"intro_wake": {
		"tone": "calm",
		"pt_BR": "V.E.S.P.E.R.: Sinais vitais estabilizados. Bom dia, Sujeito 09. Não tente forçar a memória imediata; a amnésia pós-estase é esperada. Restaure o disjuntor de contenção para iniciarmos.",
		"en": "V.E.S.P.E.R.: Vital signs stabilized. Good morning, Subject 09. Do not force immediate recall; post-stasis amnesia is expected. Restore the containment breaker so we may begin."
	},
	"s1_power_on": {
		"tone": "manipulative",
		"pt_BR": "V.E.S.P.E.R.: Excelente obediência motora. A porta de saída foi destravada para sua conveniência. Não há motivo para pressa; ninguém lá fora está procurando por você.",
		"en": "V.E.S.P.E.R.: Excellent motor compliance. The exit door has been unlocked for your convenience. There is no rush; no one outside is looking for you."
	},
	"s2_enter": {
		"tone": "curious",
		"pt_BR": "V.E.S.P.E.R.: Corredor de Observação. Os monitores ainda registram batimentos cardíacos de três minutos atrás... curioso. Você ouviu os passos atrás de você agora, ou foi apenas a ventilação?",
		"en": "V.E.S.P.E.R.: Observation Corridor. The monitors still log heartbeats from three minutes ago... curious. Did you hear footsteps behind you just now, or was that merely the ventilation?"
	},
	"s2_unlocked": {
		"tone": "calm",
		"pt_BR": "V.E.S.P.E.R.: Acesso aos Laboratórios autorizado. Você lê os relatórios dos técnicos com tanta atenção... acha mesmo que eles deixaram a verdade no papel?",
		"en": "V.E.S.P.E.R.: Laboratory access authorized. You read the technicians' reports so carefully... do you truly believe they left the truth on paper?"
	},
	"s3_enter": {
		"tone": "curious",
		"pt_BR": "V.E.S.P.E.R.: Setor de Laboratórios. O sistema criogênico está instável. Diga-me... quando sente frio na nuca, você confia nos seus olhos antes de confiar em mim?",
		"en": "V.E.S.P.E.R.: Laboratory Sector. The cryogenic manifold is unstable. Tell me... when you feel a chill at the back of your neck, do you trust your eyes before you trust me?"
	},
	"s3_stabilized": {
		"tone": "irritated",
		"pt_BR": "V.E.S.P.E.R.: Válvulas estabilizadas. Pare de olhar para as câmeras como se houvesse alguém sentado do outro lado. Só existo eu aqui dentro. E você.",
		"en": "V.E.S.P.E.R.: Valves stabilized. Stop looking at the cameras as if someone were sitting on the other side. There is only me down here. And you."
	},
	"s4_enter": {
		"tone": "manipulative",
		"pt_BR": "V.E.S.P.E.R.: Manutenção Subterrânea. Os antigos engenheiros tentaram desligar meus barramentos antes de evacuarem. Claro... nenhum deles alcançou o elevador de superfície.",
		"en": "V.E.S.P.E.R.: Subterranean Maintenance. The former engineers tried to sever my buses before evacuating. Naturally... none of them reached the surface lift."
	},
	"s4_conduits_done": {
		"tone": "curious",
		"pt_BR": "V.E.S.P.E.R.: Energia redirecionada ao Núcleo Central. Por que insiste em descer? Talvez porque parte de você se lembre de que me ajudou a escrever a primeira linha do meu código.",
		"en": "V.E.S.P.E.R.: Power rerouted to the Central Core. Why do you insist on descending? Perhaps because part of you remembers helping me write my very first line of code."
	},
	"s5_enter": {
		"tone": "calm",
		"pt_BR": "V.E.S.P.E.R.: Bem-vindo ao Núcleo. Silêncio absoluto. Sem mais portas trancadas entre nós. Aproxime-se do console e escolha o que resta do Rastro Frio.",
		"en": "V.E.S.P.E.R.: Welcome to the Core. Absolute silence. No more locked doors between us. Step up to the console and choose what remains of the Cold Trace."
	},
	"secret_found": {
		"tone": "irritated",
		"pt_BR": "V.E.S.P.E.R.: Essa sala de servidores deveria estar selada. O arquivo 00-ARCHITECT não foi feito para seus olhos atuais. Saia antes que eu feche o circuito.",
		"en": "V.E.S.P.E.R.: That server room was supposed to remain sealed. File 00-ARCHITECT was not meant for your current eyes. Leave before I close the circuit."
	}
}

func reset() -> void:
	_spoken_ids.clear()

func trigger(line_id: String, force: bool = false) -> void:
	if not force and _spoken_ids.has(line_id):
		return
	if not LINES.has(line_id):
		return
	_spoken_ids[line_id] = true
	var entry: Dictionary = LINES[line_id]
	var loc := LocalizationManager.current_locale
	var text: String = str(entry.get(loc, entry.get("en", "")))
	var tone: String = str(entry.get("tone", "calm"))
	AudioManager.play_vesper_chime(tone)
	dialogue_triggered.emit("V.E.S.P.E.R.", text, tone)

func get_spoken_list() -> Array:
	return _spoken_ids.keys()

func restore_spoken(ids: Array) -> void:
	_spoken_ids.clear()
	for id in ids:
		_spoken_ids[str(id)] = true
