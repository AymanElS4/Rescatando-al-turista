import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { vi } from 'vitest';

import { BURNED_LEVELS } from '../data/burned-levels.data';
import { correctSubmission, wrongOptionId } from '../testing/burned-solutions';
import { evaluateBurnedSubmission } from './burned-levels.engine';
import { BackendExercise, BackendLevelDetail, GameApiService } from './game-api.service';
import { BurnedSyncRunner, PendingSyncItem, SyncStore, mapSubmissionToBackend, newAttemptId } from './burned-levels.sync';

const API = 'http://api.test';

/** Copia del nivel como si viniera del backend: mismos datos, otros UUID. */
function remoteCopy(level: number): BackendLevelDetail {
  const prefix = `r${level}-`;
  const text = JSON.stringify(BURNED_LEVELS[level].nivel).replace(
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g,
    (id) => prefix + id.split("").reverse().join(""),
  );
  return JSON.parse(text) as BackendLevelDetail;
}

function exercisesOf(level: number): BackendExercise[] {
  return BURNED_LEVELS[level].nivel.ejercicios.filter((e) => e.obligatorio).sort((a, b) => a.orden - b.orden);
}

describe('burned-levels.engine: SELECCION', () => {
  const exercise = exercisesOf(3).find((e) => e.tipo === 'SELECCION')!;
  const keys = BURNED_LEVELS[3].claves[exercise.ejercicio_id];

  it('acepta la opción correcta', () => {
    const result = evaluateBurnedSubmission(exercise, keys, correctSubmission(3, exercise));
    expect(result).toMatchObject({ es_correcto: true, completado: true, puntuacion: 100, retroalimentacion: null });
  });

  it('rechaza una opción incorrecta con retroalimentación en español', () => {
    const result = evaluateBurnedSubmission(exercise, keys, { ejercicio: exercise.ejercicio_id, opcion_seleccionada: wrongOptionId(3, exercise) });
    expect(result.es_correcto).toBe(false);
    expect(result.completado).toBe(false);
    expect(result.retroalimentacion).toBeTruthy();
  });

  it('rechaza una opción inexistente o ausente', () => {
    expect(evaluateBurnedSubmission(exercise, keys, { ejercicio: exercise.ejercicio_id, opcion_seleccionada: 'x' }).completado).toBe(false);
    expect(evaluateBurnedSubmission(exercise, keys, { ejercicio: exercise.ejercicio_id }).completado).toBe(false);
  });

  it('las soluciones generadas para todos los ejercicios de los niveles 3-6 son correctas', () => {
    for (const level of [3, 4, 5, 6]) {
      for (const ex of exercisesOf(level)) {
        const result = evaluateBurnedSubmission(ex, BURNED_LEVELS[level].claves[ex.ejercicio_id], correctSubmission(level, ex));
        expect(result.completado, `nivel ${level} ${ex.tipo} orden ${ex.orden}`).toBe(true);
      }
    }
  });
});

describe('mapSubmissionToBackend', () => {
  for (const level of [3, 4, 5, 6]) {
    it(`traduce los IDs incrustados a los del backend (nivel ${level})`, () => {
      const remote = remoteCopy(level);
      for (const local of exercisesOf(level)) {
        const target = remote.ejercicios.find((e) => e.tipo === local.tipo && e.orden === local.orden)!;
        expect(target.ejercicio_id).not.toBe(local.ejercicio_id);
        const mapped = mapSubmissionToBackend(local, target, correctSubmission(level, local));
        expect(mapped.ejercicio).toBe(target.ejercicio_id);
        // el envío traducido es correcto contra las claves del contenido remoto
        const remoteKeys = remoteKeysFor(level, local, target);
        expect(evaluateBurnedSubmission(target, remoteKeys, mapped).completado, `${local.tipo} orden ${local.orden}`).toBe(true);
      }
    });
  }

  it('lanza error si la opción no existe en el backend', () => {
    const local = exercisesOf(3).find((e) => e.tipo === 'SELECCION')!;
    const remote = remoteCopy(3).ejercicios.find((e) => e.tipo === 'SELECCION' && e.orden === local.orden)!;
    remote.opciones = remote.opciones.map((o) => ({ ...o, texto: o.texto + ' (otro)' }));
    expect(() => mapSubmissionToBackend(local, remote, correctSubmission(3, local))).toThrow();
  });

  it('genera UUID v4 válidos para intento_id', () => {
    const id = newAttemptId();
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newAttemptId()).not.toBe(id);
  });
});

/** Claves de corrección del contenido local reexpresadas con los IDs remotos (equivalencia por orden). */
function remoteKeysFor(level: number, local: BackendExercise, remote: BackendExercise) {
  const keys = BURNED_LEVELS[level].claves[local.ejercicio_id];
  const out: NonNullable<(typeof BURNED_LEVELS)[number]['claves'][string]> = {};
  if (keys.opciones) {
    out.opciones = {};
    for (const o of local.opciones) {
      const r = remote.opciones.find((x) => x.texto.trim().toLowerCase() === o.texto.trim().toLowerCase())!;
      out.opciones[r.opcion_id] = keys.opciones[o.opcion_id];
    }
  }
  if (keys.palabras) {
    out.palabras = {};
    for (const w of local.sopa_letras!.palabras) {
      const r = remote.sopa_letras!.palabras.find((x) => x.palabra.toLowerCase() === w.palabra.toLowerCase())!;
      out.palabras[r.palabra_id] = keys.palabras[w.palabra_id];
    }
  }
  if (keys.enunciados) {
    out.enunciados = {};
    for (const s of local.unir_lineas!.enunciados) {
      const r = remote.unir_lineas!.enunciados.find((x) => x.orden === s.orden)!;
      const sol = keys.enunciados[s.enunciado_union_id];
      const elementOf = (id: string | null) => {
        if (!id) return id;
        const src = local.unir_lineas!.elementos.find((e) => e.elemento_id === id)!;
        return remote.unir_lineas!.elementos.find((e) => e.categoria === src.categoria && e.orden === src.orden)!.elemento_id;
      };
      out.enunciados[r.enunciado_union_id] = { ...sol, personaje: elementOf(sol.personaje) as string, pais: elementOf(sol.pais), ocupacion: elementOf(sol.ocupacion), lugar: elementOf(sol.lugar) };
    }
  }
  if (keys.objetos) {
    out.objetos = {};
    for (const o of local.busqueda_objetos!.objetos) {
      const r = remote.busqueda_objetos!.objetos.find((x) => x.orden === o.orden)!;
      out.objetos[r.objeto_id] = keys.objetos[o.objeto_id];
    }
  }
  return out;
}

describe('Cola de sincronización (GameApiService)', () => {
  let http: HttpTestingController;
  let api: GameApiService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    api = TestBed.inject(GameApiService);
  });
  afterEach(() => localStorage.clear());

  it('guarda cada intento en la cola persistente con un intento_id UUID y funciona sin respuesta del servidor', async () => {
    const [first] = exercisesOf(3);
    const attempt = await firstValueFrom(api.submitAttempt(correctSubmission(3, first)));
    expect(attempt.completado).toBe(true);
    expect(attempt.estado_sincronizacion).toBe('LOCAL');
    expect(api.pendingSync()).toBe(1);

    const saved = JSON.parse(localStorage.getItem('rat_burned_levels_state_v2')!) as { pending: PendingSyncItem[]; soles: number };
    expect(saved.pending).toHaveLength(1);
    expect(saved.pending[0]).toMatchObject({ kind: 'attempt', level: 3, ejercicio: first.ejercicio_id, status: 'PENDIENTE' });
    expect(saved.pending[0].intento_id).toBe(attempt.intento_id);
    expect(saved.soles).toBe(first.recompensa_soles);

    // al enviar, lo primero que pide es la lista de niveles; sin red la cola se conserva
    const req = http.expectOne(`${environmentApi()}/content/levels/`);
    req.error(new ProgressEvent('error'), { status: 0 });
    await new Promise((resolve) => setTimeout(resolve));
    expect(api.pendingSync()).toBe(1);
  });

  it('un intento incorrecto también se encola (el backend lo registra como intento fallido)', async () => {
    const sel = exercisesOf(3).find((e) => e.tipo === 'SELECCION')!;
    for (const prev of exercisesOf(3).filter((e) => e.orden < sel.orden)) {
      await firstValueFrom(api.submitAttempt(correctSubmission(3, prev)));
    }
    const before = api.pendingSync();
    const attempt = await firstValueFrom(api.submitAttempt({ ejercicio: sel.ejercicio_id, opcion_seleccionada: wrongOptionId(3, sel) }));
    expect(attempt.completado).toBe(false);
    expect(api.pendingSync()).toBe(before + 1);
    http.match(() => true).forEach((r) => r.error(new ProgressEvent('error'), { status: 0 }));
  });

  function environmentApi(): string {
    return (api as unknown as { apiUrl: string }).apiUrl;
  }
});

describe('BurnedSyncRunner', () => {
  let http: HttpTestingController;
  let client: HttpClient;
  let store: SyncStore;
  let onProgress: ReturnType<typeof vi.fn<() => void>>;
  let runner: BurnedSyncRunner;
  const remote3 = remoteCopy(3);
  const remote3Id = 'remote-level-3';
  remote3.nivel_id = remote3Id;

  function queueFirst(n: number, finalize = false): PendingSyncItem[] {
    const items: PendingSyncItem[] = exercisesOf(3).slice(0, n).map((exercise, i) => ({
      kind: 'attempt',
      level: 3,
      intento_id: newAttemptId(),
      ejercicio: exercise.ejercicio_id,
      submission: correctSubmission(3, exercise),
      fecha_hora: new Date(2026, 0, 1, 10, i).toISOString(),
      soles: 10,
      status: 'PENDIENTE',
    }));
    if (finalize) {
      items.push({ kind: 'finalize', level: 3, fecha_hora: new Date().toISOString(), soles: 100, status: 'PENDIENTE' });
    }
    store.state.pending = items;
    store.state.soles = items.reduce((sum, item) => sum + item.soles, 0);
    store.state.attempts = items.filter((i) => i.kind === 'attempt').map((i) => ({ intento_id: i.intento_id!, estado_sincronizacion: 'LOCAL' }));
    return items;
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    onProgress = vi.fn<() => void>();
    store = {
      state: { pending: [], soles: 0, attempts: [] },
      detail: (level: number) => BURNED_LEVELS[level]?.nivel ?? null,
      save: vi.fn(),
    };
    runner = new BurnedSyncRunner(client, API, store, onProgress);
  });

  const tick = () => new Promise((resolve) => setTimeout(resolve));

  it('no hace nada si la cola está vacía', async () => {
    const report = await runner.flush();
    expect(report.sent).toBe(0);
    http.verify();
  });

  it('envía start -> attempts -> finalize en orden, con intento_id e IDs remapeados, y descuenta soles', async () => {
    const items = queueFirst(3, true);
    const done = runner.flush();

    http.expectOne(`${API}/content/levels/`).flush([{ nivel_id: remote3Id, numero: 3, titulo: 'x', descripcion: '' }]);
    await tick();
    http.expectOne(`${API}/content/levels/${remote3Id}/`).flush(remote3);
    await tick();
    http.expectOne(`${API}/progress/levels/${remote3Id}/start/`).flush({});

    const sentBodies: Array<Record<string, unknown>> = [];
    for (let i = 0; i < 3; i++) {
      await tick();
      const req = http.expectOne(`${API}/progress/attempts/submit/`);
      expect(req.request.method).toBe('POST');
      sentBodies.push(req.request.body as Record<string, unknown>);
      req.flush({});
    }
    await tick();
    http.expectOne(`${API}/progress/levels/${remote3Id}/finalize/`).flush({});

    const report = await done;
    expect(report).toMatchObject({ sent: 4, rejected: 0, pending: 0, offline: false });
    expect(store.state.pending).toHaveLength(0);
    expect(store.state.soles).toBe(0);
    expect(onProgress).toHaveBeenCalledTimes(1);
    expect(store.state.attempts.every((a) => a.estado_sincronizacion === 'SINCRONIZADO')).toBe(true);

    sentBodies.forEach((body, i) => {
      expect(body['intento_id']).toBe(items[i].intento_id);
      const expected = remote3.ejercicios.find((e) => e.tipo === exercisesOf(3)[i].tipo && e.orden === exercisesOf(3)[i].orden)!;
      expect(body['ejercicio']).toBe(expected.ejercicio_id);
    });
    http.verify();
  });

  it('con un corte de red (status 0) conserva toda la cola y avisa offline', async () => {
    queueFirst(2);
    const done = runner.flush();
    http.expectOne(`${API}/content/levels/`).error(new ProgressEvent('error'), { status: 0 });
    const report = await done;
    expect(report.offline).toBe(true);
    expect(report.pending).toBe(2);
    expect(store.state.pending).toHaveLength(2);
    expect(store.state.soles).toBe(20);
    http.verify();
  });

  it('si se corta la red a mitad conserva los elementos no enviados', async () => {
    queueFirst(3);
    const done = runner.flush();
    http.expectOne(`${API}/content/levels/`).flush([{ nivel_id: remote3Id, numero: 3, titulo: 'x', descripcion: '' }]);
    await tick();
    http.expectOne(`${API}/content/levels/${remote3Id}/`).flush(remote3);
    await tick();
    http.expectOne(`${API}/progress/levels/${remote3Id}/start/`).flush({});
    await tick();
    http.expectOne(`${API}/progress/attempts/submit/`).flush({});
    await tick();
    http.expectOne(`${API}/progress/attempts/submit/`).error(new ProgressEvent('error'), { status: 0 });
    const report = await done;
    expect(report).toMatchObject({ sent: 1, offline: true, pending: 2 });
    expect(store.state.pending).toHaveLength(2);
    expect(store.state.soles).toBe(20);
  });

  it('un 400 marca el elemento RECHAZADO y detiene ese nivel', async () => {
    queueFirst(2);
    const done = runner.flush();
    http.expectOne(`${API}/content/levels/`).flush([{ nivel_id: remote3Id, numero: 3, titulo: 'x', descripcion: '' }]);
    await tick();
    http.expectOne(`${API}/content/levels/${remote3Id}/`).flush(remote3);
    await tick();
    http.expectOne(`${API}/progress/levels/${remote3Id}/start/`).flush({});
    await tick();
    http.expectOne(`${API}/progress/attempts/submit/`).flush({ detail: 'Ejercicio inválido' }, { status: 400, statusText: 'Bad Request' });
    const report = await done;
    expect(report).toMatchObject({ sent: 0, rejected: 1, pending: 2 });
    expect(store.state.pending[0]).toMatchObject({ status: 'RECHAZADO', error: 'Ejercicio inválido' });
    http.verify();
  });

  it('si el backend no tiene importado el nivel, deja la cola y explica el motivo', async () => {
    queueFirst(1);
    const done = runner.flush();
    http.expectOne(`${API}/content/levels/`).flush({ results: [{ nivel_id: 'l1', numero: 1, titulo: 'a', descripcion: '' }] });
    const report = await done;
    expect(report.pending).toBe(1);
    expect(report.message).toContain('nivel 3');
    http.verify();
  });

  it('dos llamadas simultáneas a flush comparten la misma ejecución', async () => {
    queueFirst(1);
    const a = runner.flush();
    const b = runner.flush();
    expect(a).toBe(b);
    http.expectOne(`${API}/content/levels/`).error(new ProgressEvent('error'), { status: 0 });
    await a;
  });
});
