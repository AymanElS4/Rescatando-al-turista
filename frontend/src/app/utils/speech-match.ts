/**
 * Comparación de la frase dicha con la frase objetivo, en el navegador. Replica la lógica del
 * backend (`apps/speech/services/speech_evaluator.py`): tasa de error de palabras (WER) sobre el
 * texto normalizado; la puntuación es (1 - WER) * 100 acotada a 0..100.
 */

/** Puntaje mínimo para aprobar un ejercicio oral (igual que `ORAL_PASSING_SCORE` del backend). */
export const ORAL_PASSING_SCORE = 50;

export function normalizeSpeechText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .trim()
    .replace(/[^a-z0-9' ]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function wordErrorRate(reference: string, hypothesis: string): number {
  const ref = normalizeSpeechText(reference);
  const hyp = normalizeSpeechText(hypothesis);
  if (!ref.length) {
    return hyp.length ? 1 : 0;
  }
  let previous = Array.from({ length: hyp.length + 1 }, (_, index) => index);
  for (let i = 1; i <= ref.length; i++) {
    const current = [i];
    for (let j = 1; j <= hyp.length; j++) {
      const cost = ref[i - 1] === hyp[j - 1] ? 0 : 1;
      current.push(Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost));
    }
    previous = current;
  }
  return previous[hyp.length] / ref.length;
}

/** Coincidencia 0..100 (dos decimales) entre la frase esperada y la transcripción. */
export function speechMatchScore(expected: string, recognized: string): number {
  const score = Math.max(0, Math.min(100, (1 - wordErrorRate(expected, recognized)) * 100));
  return Math.round(score * 100) / 100;
}
