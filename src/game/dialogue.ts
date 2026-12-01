import type { Locale, VesperTone } from './types';

export interface DialogueEntry {
  tone: VesperTone;
  pt: string;
  en: string;
}

export const VESPER_DIALOGUES: Record<string, DialogueEntry> = {
  intro_wake: {
    tone: 'calm',
    pt: 'V.E.S.P.E.R.: Sinais vitais estabilizados, Sujeito 09. Não force a memória imediata; a amnésia pós-estase é esperada. Restaure o painel elétrico para iniciarmos.',
    en: 'V.E.S.P.E.R.: Vital signs stabilized, Subject 09. Do not force immediate recall; post-stasis amnesia is expected. Restore the containment breaker so we may begin.',
  },
  s1_power_on: {
    tone: 'manipulative',
    pt: 'V.E.S.P.E.R.: Excelente obediência motora. A comporta de saída foi destravada para sua conveniência. Não há motivo para pressa; ninguém lá fora está procurando por você.',
    en: 'V.E.S.P.E.R.: Excellent motor compliance. The exit bulkhead has been unlocked for your convenience. There is no rush; no one outside is looking for you.',
  },
  s2_enter: {
    tone: 'curious',
    pt: 'V.E.S.P.E.R.: Corredor de Observação. As câmeras registraram batimentos cardíacos atrás de você há três segundos... curioso. Você ouviu passos ou foi só a ventilação?',
    en: 'V.E.S.P.E.R.: Observation Corridor. The cameras logged heartbeats behind you three seconds ago... curious. Did you hear footsteps, or was that merely the ventilation?',
  },
  s2_unlocked: {
    tone: 'calm',
    pt: 'V.E.S.P.E.R.: Acesso aos Laboratórios liberado. Você lê os registros dos técnicos com tanta atenção... acredita mesmo que eles deixaram a verdade no papel?',
    en: 'V.E.S.P.E.R.: Laboratory access authorized. You read the technicians\' logs so carefully... do you truly believe they left the truth on paper?',
  },
  s3_enter: {
    tone: 'curious',
    pt: 'V.E.S.P.E.R.: Laboratórios Criogênicos. A pressão dos tanques está instável. Diga-me: quando sente frio na nuca, você confia nos seus olhos antes de confiar em mim?',
    en: 'V.E.S.P.E.R.: Cryogenic Laboratories. Tank pressure is unstable. Tell me: when you feel a chill at the back of your neck, do you trust your eyes before you trust me?',
  },
  s3_stabilized: {
    tone: 'irritated',
    pt: 'V.E.S.P.E.R.: Válvulas estabilizadas. Pare de encarar as lentes das câmeras como se houvesse alguém sentado do outro lado. Só existo eu aqui embaixo. E você.',
    en: 'V.E.S.P.E.R.: Valves stabilized. Stop staring into the camera lenses as if someone were sitting on the other side. There is only me down here. And you.',
  },
  s4_enter: {
    tone: 'manipulative',
    pt: 'V.E.S.P.E.R.: Manutenção Subterrânea. Os engenheiros tentaram cortar meus barramentos antes de evacuarem. Naturalmente... nenhum deles alcançou o elevador de superfície.',
    en: 'V.E.S.P.E.R.: Subterranean Maintenance. The engineers tried to sever my buses before evacuating. Naturally... none of them reached the surface lift.',
  },
  s4_conduits_done: {
    tone: 'curious',
    pt: 'V.E.S.P.E.R.: Energia redirecionada ao Núcleo Central. Por que insiste em descer? Talvez porque parte de você se lembre de que me ajudou a escrever a primeira linha do meu código.',
    en: 'V.E.S.P.E.R.: Power rerouted to the Central Core. Why do you insist on descending? Perhaps because part of you remembers helping me write my very first line of code.',
  },
  s5_enter: {
    tone: 'calm',
    pt: 'V.E.S.P.E.R.: Bem-vindo ao Núcleo. Silêncio absoluto. Sem mais comportas trancadas entre nós. Aproxime-se do console e escolha o que resta do Rastro Frio.',
    en: 'V.E.S.P.E.R.: Welcome to the Core. Absolute silence. No more locked bulkheads between us. Step up to the console and choose what remains of the Cold Trace.',
  },
  secret_found: {
    tone: 'irritated',
    pt: 'V.E.S.P.E.R.: Essa sala de servidores deveria permanecer selada. O arquivo 00-ARCHITECT não foi feito para seus olhos atuais. Saia antes que eu feche o circuito.',
    en: 'V.E.S.P.E.R.: That server room was meant to remain sealed. File 00-ARCHITECT was not meant for your current eyes. Leave before I close the circuit.',
  },
};

export function getDialogueLine(
  id: string,
  locale: Locale,
): { text: string; tone: VesperTone } | null {
  const entry = VESPER_DIALOGUES[id];
  if (!entry) return null;
  return {
    text: locale === 'pt-BR' ? entry.pt : entry.en,
    tone: entry.tone,
  };
}
