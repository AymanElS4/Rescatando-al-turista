import { BURNED_LEVELS } from '../data/burned-levels.data';
import { generateWordSearchPuzzle } from '../data/activities.data';
import { evaluateBurnedSubmission } from './burned-levels.engine';
import type { BackendExercise } from './game-api.service';

function wordSearchOf(level: number): BackendExercise {
  return BURNED_LEVELS[level].nivel.ejercicios.find((e) => e.tipo === 'SOPA_DE_LETRAS')!;
}

/** Simula lo que hace HubWordSearchBase: sopa aleatoria + línea marcada por palabra, enviada con su matriz. */
function randomSubmission(exercise: BackendExercise) {
  const words = exercise.sopa_letras!.palabras;
  const { filas, columnas, matriz } = exercise.sopa_letras!;
  const puzzle = generateWordSearchPuzzle(words.map((w) => ({ word: w.palabra })), filas, columnas, matriz);
  const palabras_encontradas = words.map((w) => {
    const coords = puzzle.coordinates[w.palabra.toUpperCase()];
    const [fi, ci] = coords[0];
    const [ff, cf] = coords[coords.length - 1];
    return { palabra_id: w.palabra_id, fila_inicio: fi, columna_inicio: ci, fila_fin: ff, columna_fin: cf };
  });
  return { ejercicio: exercise.ejercicio_id, matriz: puzzle.grid, palabras_encontradas };
}

describe('evaluateBurnedSubmission · sopa de letras aleatoria', () => {
  it('acepta sopas aleatorias completas en los niveles 3 a 6 (la matriz enviada manda, no las coordenadas fijas)', () => {
    for (const level of [3, 4, 5, 6]) {
      const ex = wordSearchOf(level);
      for (let i = 0; i < 10; i++) {
        const result = evaluateBurnedSubmission(ex, BURNED_LEVELS[level].claves[ex.ejercicio_id], randomSubmission(ex));
        expect(result.completado, `nivel ${level}`).toBe(true);
      }
    }
  });

  it('rechaza una línea que no deletrea la palabra', () => {
    const ex = wordSearchOf(3);
    const sub = randomSubmission(ex);
    sub.palabras_encontradas[0] = { ...sub.palabras_encontradas[0], fila_fin: sub.palabras_encontradas[0].fila_inicio, columna_fin: sub.palabras_encontradas[0].columna_inicio };
    const result = evaluateBurnedSubmission(ex, BURNED_LEVELS[3].claves[ex.ejercicio_id], sub);
    expect(result.completado).toBe(false);
  });

  it('rechaza una matriz inválida', () => {
    const ex = wordSearchOf(3);
    const sub = { ...randomSubmission(ex), matriz: [['A']] };
    expect(evaluateBurnedSubmission(ex, BURNED_LEVELS[3].claves[ex.ejercicio_id], sub).completado).toBe(false);
  });
});
