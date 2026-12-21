import { BURNED_LEVELS } from '../data/burned-levels.data';
import type { AttemptSubmission, BackendExercise } from '../services/game-api.service';

/** Envío correcto para un ejercicio de los niveles "quemados", construido con sus claves de corrección. */
export function correctSubmission(level: number, exercise: BackendExercise): AttemptSubmission {
  const keys = BURNED_LEVELS[level].claves[exercise.ejercicio_id] ?? {};
  const base: AttemptSubmission = { ejercicio: exercise.ejercicio_id };

  switch (exercise.tipo) {
    case 'SELECCION': {
      const right = Object.entries(keys.opciones ?? {}).find(([, v]) => v.es_correcta);
      return { ...base, opcion_seleccionada: right?.[0] };
    }
    case 'SOPA_DE_LETRAS':
      return {
        ...base,
        matriz: exercise.sopa_letras?.matriz,
        palabras_encontradas: Object.entries(keys.palabras ?? {}).map(([palabra_id, [fi, ci, ff, cf]]) => ({
          palabra_id, fila_inicio: fi, columna_inicio: ci, fila_fin: ff, columna_fin: cf,
        })),
      };
    case 'UNIR_CON_LINEAS':
      return {
        ...base,
        respuestas_union: Object.entries(keys.enunciados ?? {}).map(([enunciado_union_id, s]) => ({
          enunciado_union_id, personaje: s.personaje, pais: s.pais, ocupacion: s.ocupacion, lugar: s.lugar,
        })),
      };
    case 'BUSCAR_OBJETOS':
      return {
        ...base,
        objetos_encontrados: Object.entries(keys.objetos ?? {}).map(([objeto_id, r]) => ({
          objeto_id, x: r.x + r.ancho / 2, y: r.y + r.alto / 2,
        })),
      };
    default:
      return base;
  }
}

/** Id de una opción incorrecta de un ejercicio de SELECCION. */
export function wrongOptionId(level: number, exercise: BackendExercise): string {
  const keys = BURNED_LEVELS[level].claves[exercise.ejercicio_id]?.opciones ?? {};
  const wrong = exercise.opciones.find((o) => !keys[o.opcion_id]?.es_correcta);
  return wrong!.opcion_id;
}