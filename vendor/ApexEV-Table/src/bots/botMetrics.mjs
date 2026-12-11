/** Contadores opcionais para treino/diagnóstico (processo único). */
let cfrDecisions = 0;
let personaDecisions = 0;

export function resetBotMetrics() {
  cfrDecisions = 0;
  personaDecisions = 0;
}

export function noteCfrDecision() {
  cfrDecisions++;
}

export function notePersonaDecision() {
  personaDecisions++;
}

export function getBotMetrics() {
  return { cfrDecisions, personaDecisions };
}