import { BURNED_LEVELS } from '../data/burned-levels.data';
import type { AttemptSubmission, BackendExercise } from '../services/game-api.service';

/** Solo para pruebas: construye el envío correcto de un ejercicio incrustado a partir de sus claves. */
export function correctSubmission(levelNumber: number, exercise: BackendExercise): AttemptSubmission {
  const keys = BURNED_LEVELS[levelNumber].claves[exercise.ejercicio_id] ?? {};
  const out: AttemptSubmission = { ejercicio: exercise.ejercicio_id };

  if (exercise.tipo === 'SELECCION') {
    const entry = Object.entries(keys.opciones ?? {}).find(([, value]) => value.es_correcta);
    out.opcion_seleccionada = entry?.[0];
  } else if (exercise.tipo === 'SOPA_DE_LETRAS') {
    out.palabras_encontradas = Object.entries(keys.palabras ?? {}).map(([id, c]) => ({
      palabra_id: id,
      fila_inicio: c[0],
      columna_inicio: c[1],
      fila_fin: c[2],
      columna_fin: c[3],
    }));
    out.matriz = exercise.sopa_letras?.matriz;
  } else if (exercise.tipo === 'UNIR_CON_LINEAS') {
    out.respuestas_union = Object.entries(keys.enunciados ?? {}).map(([id, s]) => ({
      enunciado_union_id: id,
      personaje: s.personaje,
      pais: s.pais,
      ocupacion: s.ocupacion,
      lugar: s.lugar,
    }));
  } else if (exercise.tipo === 'BUSCAR_OBJETOS') {
    out.objetos_encontrados = Object.entries(keys.objetos ?? {}).map(([id, r]) => ({
      objeto_id: id,
      x: Number((r.x + r.ancho / 2).toFixed(5)),
      y: Number((r.y + r.alto / 2).toFixed(5)),
    }));
  }
  return out;
}

/** Solo para pruebas: una opción incorrecta de un ejercicio de selección. */
export function wrongOptionId(levelNumber: number, exercise: BackendExercise): string {
  const keys = BURNED_LEVELS[levelNumber].claves[exercise.ejercicio_id];
  const entry = Object.entries(keys.opciones ?? {}).find(([, value]) => !value.es_correcta);
  return entry![0];
}
