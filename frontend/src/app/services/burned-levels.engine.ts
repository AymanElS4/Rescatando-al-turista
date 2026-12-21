import type { AttemptSubmission, BackendExercise } from './game-api.service';
import type { BurnedLevelKeys } from '../data/burned-levels.data';

export interface BurnedEvaluation {
  puntuacion: number;
  es_correcto: boolean;
  completado: boolean;
  /** Mensaje de retroalimentación cuando el intento no es correcto. */
  retroalimentacion: string | null;
}

function score(correct: number, total: number): number {
  return total ? Math.round((correct / total) * 10000) / 100 : 0;
}

/** Matriz en mayúsculas si tiene las dimensiones esperadas y solo letras A-Z; `null` si no es válida (o no se envió). */
function normalizeMatrix(
  matrix: string[][] | undefined,
  rows: number | undefined,
  cols: number | undefined,
): string[][] | null {
  if (!matrix) return null;
  if (rows !== undefined && matrix.length !== rows) return null;
  const normalized = matrix.map((row) => row.map((cell) => String(cell).trim().toUpperCase()));
  const valid = normalized.every(
    (row) => (cols === undefined || row.length === cols) && row.every((cell) => /^[A-Z]$/.test(cell)),
  );
  return valid ? normalized : null;
}

/** Letras de la línea recta marcada (horizontal, vertical o diagonal); `null` si sale de la matriz o no es recta. */
function lineLetters(
  matrix: string[][],
  line: { fila_inicio: number; columna_inicio: number; fila_fin: number; columna_fin: number },
): string | null {
  const { fila_inicio: r0, columna_inicio: c0, fila_fin: r1, columna_fin: c1 } = line;
  const inside = (r: number, c: number) => Number.isInteger(r) && Number.isInteger(c) && r >= 0 && r < matrix.length && c >= 0 && c < (matrix[r]?.length ?? 0);
  if (!inside(r0, c0) || !inside(r1, c1)) return null;
  const dr = r1 - r0;
  const dc = c1 - c0;
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  const stepR = Math.sign(dr);
  const stepC = Math.sign(dc);
  let formed = '';
  for (let i = 0; i <= steps; i++) {
    formed += matrix[r0 + i * stepR][c0 + i * stepC];
  }
  return formed;
}

/**
 * Corrige en el navegador un envío de SELECCION / SOPA / UNIR / BUSCAR con las mismas reglas que
 * `ProgressService._evaluate_exercise` del backend.
 */
export function evaluateBurnedSubmission(
  exercise: BackendExercise,
  keys: BurnedLevelKeys | undefined,
  submission: AttemptSubmission,
): BurnedEvaluation {
  if (exercise.tipo === 'SELECCION') {
    const options = keys?.opciones ?? {};
    const chosen = submission.opcion_seleccionada ? options[submission.opcion_seleccionada] : undefined;
    const ok = !!chosen?.es_correcta;
    return {
      puntuacion: ok ? 100 : 0,
      es_correcto: ok,
      completado: ok,
      retroalimentacion: ok
        ? null
        : (chosen?.explicacion_es || 'Esa no es la respuesta correcta. Escucha de nuevo al turista e inténtalo otra vez.'),
    };
  }

  if (exercise.tipo === 'SOPA_DE_LETRAS') {
    const words = exercise.sopa_letras?.palabras ?? [];
    const solutions = keys?.palabras ?? {};
    const answers = new Map((submission.palabras_encontradas ?? []).map((item) => [item.palabra_id, item]));

    // La sopa se genera al azar en cada partida (ver `generateWordSearchPuzzle`), así que las coordenadas
    // fijas de `claves` solo valen para la matriz original. Igual que el backend, cuando el envío incluye
    // la matriz mostrada se comprueba que la línea marcada deletree la palabra EN ESA matriz.
    const matrix = normalizeMatrix(submission.matriz, exercise.sopa_letras?.filas, exercise.sopa_letras?.columnas);
    if (submission.matriz && !matrix) {
      return {
        puntuacion: 0,
        es_correcto: false,
        completado: false,
        retroalimentacion: 'La sopa de letras enviada no es válida. Reinicia la actividad e inténtalo de nuevo.',
      };
    }

    let correct = 0;
    const missed: string[] = [];
    for (const word of words) {
      const answer = answers.get(word.palabra_id);
      let found = false;
      if (answer) {
        if (matrix) {
          const formed = lineLetters(matrix, answer);
          const target = word.palabra.toUpperCase();
          found = formed !== null && (formed === target || formed.split('').reverse().join('') === target);
        } else {
          const target = solutions[word.palabra_id];
          found = !!target && (
            (answer.fila_inicio === target[0] && answer.columna_inicio === target[1] &&
              answer.fila_fin === target[2] && answer.columna_fin === target[3]) ||
            (answer.fila_inicio === target[2] && answer.columna_inicio === target[3] &&
              answer.fila_fin === target[0] && answer.columna_fin === target[1])
          );
        }
      }
      if (found) correct++; else if (word.pista) missed.push(word.pista);
    }
    const ok = words.length > 0 && correct === words.length;
    return {
      puntuacion: score(correct, words.length),
      es_correcto: ok,
      completado: ok,
      retroalimentacion: ok ? null : (missed[0] || 'Aún quedan palabras por encontrar. Corrige las selecciones e inténtalo de nuevo.'),
    };
  }

  if (exercise.tipo === 'UNIR_CON_LINEAS') {
    const sentences = exercise.unir_lineas?.enunciados ?? [];
    const solutions = keys?.enunciados ?? {};
    const answers = new Map((submission.respuestas_union ?? []).map((item) => [item.enunciado_union_id, item]));
    let correct = 0;
    const explanations: string[] = [];
    for (const sentence of sentences) {
      const answer = answers.get(sentence.enunciado_union_id);
      const solution = solutions[sentence.enunciado_union_id];
      let matched = false;
      if (answer && solution && answer.personaje === solution.personaje) {
        matched = solution.pais !== null
          ? (answer.pais ?? null) === solution.pais
          : (answer.ocupacion ?? null) === solution.ocupacion && (answer.lugar ?? null) === solution.lugar;
      }
      if (matched) correct++; else if (solution?.explicacion_es) explanations.push(solution.explicacion_es);
    }
    const ok = sentences.length > 0 && correct === sentences.length;
    return {
      puntuacion: score(correct, sentences.length),
      es_correcto: ok,
      completado: ok,
      retroalimentacion: ok ? null : (explanations[0] || 'Algunas relaciones no son correctas. Revísalas e inténtalo de nuevo.'),
    };
  }

  if (exercise.tipo === 'BUSCAR_OBJETOS') {
    const targets = exercise.busqueda_objetos?.objetos ?? [];
    const solutions = keys?.objetos ?? {};
    const answers = new Map((submission.objetos_encontrados ?? []).map((item) => [item.objeto_id, item]));
    let found = 0;
    const missed: string[] = [];
    for (const target of targets) {
      const answer = answers.get(target.objeto_id);
      const rect = solutions[target.objeto_id];
      const hit = !!answer && !!rect &&
        rect.x <= answer.x && answer.x <= rect.x + rect.ancho &&
        rect.y <= answer.y && answer.y <= rect.y + rect.alto;
      if (hit) found++; else if (rect?.pista) missed.push(rect.pista);
    }
    const ok = targets.length > 0 && found === targets.length;
    return {
      puntuacion: score(found, targets.length),
      es_correcto: ok,
      completado: ok,
      retroalimentacion: ok ? null : (missed[0] || 'Aún quedan objetos por encontrar. Sigue buscando e inténtalo de nuevo.'),
    };
  }

  return {
    puntuacion: 0,
    es_correcto: false,
    completado: false,
    retroalimentacion: 'Este tipo de ejercicio no admite este envío.',
  };
}
