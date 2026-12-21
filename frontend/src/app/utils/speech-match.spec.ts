import { ORAL_PASSING_SCORE, normalizeSpeechText, speechMatchScore, wordErrorRate } from './speech-match';

describe('speech-match (misma lógica que apps/speech/services/speech_evaluator.py)', () => {
  it('normaliza mayúsculas, signos y apóstrofes tipográficos', () => {
    expect(normalizeSpeechText('  Welcome, to Peru! I’d like… ')).toEqual(['welcome', 'to', 'peru', "i'd", 'like']);
  });

  it('frase idéntica = 100 y vacía = 0', () => {
    expect(speechMatchScore('Welcome to Peru!', 'welcome to peru')).toBe(100);
    expect(speechMatchScore('Welcome to Peru', '')).toBe(0);
  });

  it('calcula la tasa de error por palabras (sustitución, omisión e inserción)', () => {
    expect(wordErrorRate('a b c d', 'a b x d')).toBeCloseTo(0.25);
    expect(wordErrorRate('a b c d', 'a b d')).toBeCloseTo(0.25);
    expect(wordErrorRate('a b', 'a b c c')).toBeCloseTo(1);
    expect(speechMatchScore('a b c d', 'a b x d')).toBe(75);
  });

  it('el mínimo para aprobar es 50 como en el backend', () => {
    expect(ORAL_PASSING_SCORE).toBe(50);
    expect(speechMatchScore('one two three four', 'one two')).toBeGreaterThanOrEqual(ORAL_PASSING_SCORE);
    expect(speechMatchScore('one two three four', 'one')).toBeLessThan(ORAL_PASSING_SCORE);
  });
});
