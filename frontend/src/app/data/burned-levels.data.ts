/**
 * Ejercicios de los niveles 3 a 6 "quemados" (incrustados) en el frontend.
 *
 * Archivo GENERADO a partir de backend/apps/content/content_data/level_{3..6}.json
 * (importados en una BD SQLite local y volcados con la forma exacta de la API pública,
 * más las claves de corrección que la API no expone).
 *
 * Mientras `BURNED_LEVELS_ENABLED` sea `true` (ver burned-levels.config.ts), el juego usa
 * estos datos como contenido de los niveles 3-6 (también sin conexión). Los identificadores
 * son estables. Las actividades de speaking son ejercicios de SELECCIÓN: el turista dice algo
 * y el guía elige la respuesta escrita correcta.
 */
import type { BackendLevelDetail } from '../services/game-api.service';

export interface BurnedLevelKeys {
  /** SOPA: palabra_id -> [fila_inicio, columna_inicio, fila_fin, columna_fin]. */
  palabras?: Record<string, [number, number, number, number]>;
  /** UNIR: enunciado_union_id -> solución. */
  enunciados?: Record<string, {
    personaje: string;
    pais: string | null;
    ocupacion: string | null;
    lugar: string | null;
    explicacion_es: string;
  }>;
  /** BUSCAR: objeto_id -> rectángulo normalizado (0..1) y pista. */
  objetos?: Record<string, { x: number; y: number; ancho: number; alto: number; pista: string }>;
  /** SELECCION: opcion_id -> si es la correcta y su explicación. */
  opciones?: Record<string, { es_correcta: boolean; explicacion_es: string }>;
}

export interface BurnedLevel {
  nivel: BackendLevelDetail;
  /** ejercicio_id -> claves de corrección. */
  claves: Record<string, BurnedLevelKeys>;
}

export const BURNED_LEVELS: Record<number, BurnedLevel> = {
 "3": {
  "nivel": {
   "nivel_id": "7b5abddb-dce5-405c-832c-249dd62021b8",
   "numero": 3,
   "titulo": "Un día de tour",
   "descripcion": "Ayuda al turista a encontrar su cámara, aprende las horas del programa, descubre los medios de transporte y conversa sobre tiempo libre y celebraciones.",
   "ejercicios": [
    {
     "ejercicio_id": "084f31bc-63dd-458f-9a97-5743fd304a67",
     "tipo": "BUSCAR_OBJETOS",
     "orden": 1,
     "enunciado": "Find the tourist's small black camera in the guest bedroom, on the second floor, on the nightstand.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Busca en la habitación la cámara pequeña y negra que está sobre la mesita de noche.",
     "obligatorio": true,
     "contenido": {
      "actividad": "habitacion_camara",
      "escena": {
       "titulo": "Habitación del hotel",
       "fondo_recurso": "level-3/guest-bedroom"
      },
      "senuelos": [
       {
        "nombre": "Cámara blanca",
        "x": 0.15,
        "y": 0.62,
        "ancho": 0.1,
        "alto": 0.1,
        "mensaje_error": "Hmm, that's not my camera. Mine is black.",
        "recurso_visual": ""
       },
       {
        "nombre": "Cámara en el otro cuarto",
        "x": 0.82,
        "y": 0.3,
        "ancho": 0.1,
        "alto": 0.1,
        "mensaje_error": "That's not the right room. My camera is on the second floor, in the guest bedroom.",
        "recurso_visual": ""
       },
       {
        "nombre": "Cámara sobre el escritorio",
        "x": 0.38,
        "y": 0.42,
        "ancho": 0.1,
        "alto": 0.1,
        "mensaje_error": "No, that's not it. It's in the guest bedroom, on the nightstand.",
        "recurso_visual": ""
       }
      ],
      "mensajes_error": [
       "Hmm, that's not my camera. Mine is black.",
       "That's not the right room. My camera is on the second floor, in the guest bedroom.",
       "No, that's not it. It's in the guest bedroom, on the nightstand."
      ],
      "objetivo": {
       "x": 0.62,
       "y": 0.52,
       "ancho": 0.1,
       "alto": 0.1
      }
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Describir ubicaciones (in, on) y rasgos de objetos (small, black).",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": {
      "escena_recurso": "level-3/guest-bedroom",
      "objetos": [
       {
        "objeto_id": "2dbb0a72-1aa5-461a-b2f4-4e4982bc0c6c",
        "nombre": "Cámara negra del turista",
        "pista": "Yes! That's my camera!",
        "recurso_visual": "",
        "orden": 1
       }
      ]
     }
    },
    {
     "ejercicio_id": "dfc5d34b-0a16-4acd-91b5-4200a7157902",
     "tipo": "UNIR_CON_LINEAS",
     "orden": 2,
     "enunciado": "Match each time with the activity of the schedule.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha a la recepcionista y une cada hora con la actividad del programa.",
     "obligatorio": true,
     "contenido": {
      "actividad": "horario_actividades",
      "etiqueta_izquierda": "Hora",
      "etiqueta_derecha": "Actividad",
      "tipo_derecha": "texto_imagen"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Decir y reconocer la hora (o'clock, half past, quarter past/to, five to).",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": {
      "mezclar_elementos": true,
      "enunciados": [
       {
        "enunciado_union_id": "b53f9369-cb41-4f8d-866a-fcd755f970c5",
        "texto": "The tour starts at ten o'clock.",
        "audio": null,
        "orden": 1
       },
       {
        "enunciado_union_id": "095692a1-c4dd-4c77-bfcd-efdb3f9ad933",
        "texto": "We go for a walk at half past eleven.",
        "audio": null,
        "orden": 2
       },
       {
        "enunciado_union_id": "424c51b3-7b3c-4973-84e3-4ce6580d0d27",
        "texto": "We go to the viewpoint at quarter past four.",
        "audio": null,
        "orden": 3
       },
       {
        "enunciado_union_id": "59ba6e7b-8acc-4403-ad99-fd790498a1ef",
        "texto": "We see the sunset at quarter to six.",
        "audio": null,
        "orden": 4
       },
       {
        "enunciado_union_id": "cc3a7f0d-4fc9-4bda-9c40-37331bee01b0",
        "texto": "Finally, the ceremony starts at five to seven.",
        "audio": null,
        "orden": 5
       }
      ],
      "elementos": [
       {
        "elemento_id": "04e1179c-4597-469d-8439-160b46a4f88c",
        "categoria": "PAIS",
        "contenido": "Tour",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "elemento_id": "9f278a76-2b94-4465-b8b2-10ed656b6506",
        "categoria": "PAIS",
        "contenido": "Walk",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "elemento_id": "7417dce1-3fa3-418e-b315-bd546c2483f5",
        "categoria": "PAIS",
        "contenido": "Viewpoint",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "elemento_id": "1269dce0-2e9e-4295-96ca-82675e4b1b8e",
        "categoria": "PAIS",
        "contenido": "Sunset",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "elemento_id": "5c1fd018-b8d6-41a2-ac34-9d0eeb7a6d37",
        "categoria": "PAIS",
        "contenido": "Ceremony",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 5
       },
       {
        "elemento_id": "ab5b0df3-1cea-485d-8c06-75f586c7d36d",
        "categoria": "PERSONAJE",
        "contenido": "Ten o'clock",
        "traduccion": "10:00",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "elemento_id": "621d090a-400f-4488-8744-d092bccb8217",
        "categoria": "PERSONAJE",
        "contenido": "Half past eleven",
        "traduccion": "11:30",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "elemento_id": "352cd00f-5f31-4dc3-811f-50a3ccf0d685",
        "categoria": "PERSONAJE",
        "contenido": "Quarter past four",
        "traduccion": "4:15",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "elemento_id": "6a2e87df-7844-453b-8341-06c19b29e1c5",
        "categoria": "PERSONAJE",
        "contenido": "Quarter to six",
        "traduccion": "5:45",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "elemento_id": "44307a3a-cf06-463a-a26e-b02034bfe0af",
        "categoria": "PERSONAJE",
        "contenido": "Five to seven",
        "traduccion": "6:55",
        "recurso_visual": "",
        "orden": 5
       }
      ]
     },
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "ffe0c326-0bdb-41bb-aa9f-b68b9afb5d80",
     "tipo": "SOPA_DE_LETRAS",
     "orden": 3,
     "enunciado": "Find the means of transport mentioned by the travellers.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Encuentra en la sopa de letras los medios de transporte.",
     "obligatorio": true,
     "contenido": {
      "actividad": "transporte_sopa",
      "etiquetas": {
       "TUKTUK": "tuk tuk"
      }
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Vocabulario de medios de transporte.",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": {
      "filas": 12,
      "columnas": 12,
      "matriz": [
       [
        "F",
        "P",
        "S",
        "E",
        "T",
        "R",
        "A",
        "I",
        "N",
        "A",
        "N",
        "Q"
       ],
       [
        "X",
        "E",
        "R",
        "Y",
        "P",
        "X",
        "A",
        "G",
        "P",
        "P",
        "S",
        "G"
       ],
       [
        "W",
        "V",
        "L",
        "C",
        "P",
        "N",
        "E",
        "O",
        "C",
        "R",
        "E",
        "K"
       ],
       [
        "R",
        "U",
        "Z",
        "L",
        "E",
        "H",
        "R",
        "U",
        "Q",
        "Z",
        "I",
        "G"
       ],
       [
        "T",
        "M",
        "H",
        "P",
        "X",
        "X",
        "O",
        "S",
        "V",
        "R",
        "K",
        "P"
       ],
       [
        "U",
        "X",
        "U",
        "E",
        "N",
        "L",
        "P",
        "R",
        "X",
        "R",
        "O",
        "B"
       ],
       [
        "K",
        "T",
        "B",
        "L",
        "L",
        "O",
        "L",
        "X",
        "S",
        "F",
        "B",
        "N"
       ],
       [
        "T",
        "V",
        "D",
        "B",
        "E",
        "R",
        "A",
        "G",
        "S",
        "E",
        "X",
        "P"
       ],
       [
        "U",
        "Z",
        "E",
        "M",
        "Y",
        "R",
        "N",
        "Z",
        "G",
        "K",
        "K",
        "L"
       ],
       [
        "K",
        "I",
        "D",
        "G",
        "Y",
        "Y",
        "E",
        "I",
        "L",
        "Q",
        "F",
        "B"
       ],
       [
        "N",
        "K",
        "Y",
        "P",
        "A",
        "T",
        "Q",
        "Q",
        "V",
        "J",
        "M",
        "U"
       ],
       [
        "T",
        "A",
        "M",
        "Q",
        "G",
        "B",
        "O",
        "A",
        "T",
        "V",
        "H",
        "S"
       ]
      ],
      "palabras": [
       {
        "palabra_id": "1134f1a1-d2e0-4f1f-8ba9-7d4ba6817eb1",
        "palabra": "BUS",
        "traduccion": "Autobús",
        "pista": "Medio de transporte del hotel al mirador.",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "palabra_id": "84f5e48b-f623-4e36-b6c5-71026663e9f6",
        "palabra": "TUKTUK",
        "traduccion": "Mototaxi",
        "pista": "Pequeño vehículo de tres ruedas.",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "palabra_id": "911c8f99-1b10-470f-b798-eb7454379671",
        "palabra": "BOAT",
        "traduccion": "Bote",
        "pista": "Se usa para ir del mirador al lago.",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "palabra_id": "1fc439ef-b73e-42eb-a18f-fd14c5883fd5",
        "palabra": "HORSE",
        "traduccion": "Caballo",
        "pista": "Se monta para ir del mirador al lago.",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "palabra_id": "85f32a13-8dbf-40e3-a8aa-a5ecbbff374e",
        "palabra": "TRAIN",
        "traduccion": "Tren",
        "pista": "Sirve para distancias largas.",
        "recurso_visual": "",
        "orden": 5
       },
       {
        "palabra_id": "b4b436c4-ed4b-4a84-8fc9-637380796c60",
        "palabra": "AEROPLANE",
        "traduccion": "Avión",
        "pista": "Transporte para distancias largas por aire.",
        "recurso_visual": "",
        "orden": 6
       },
       {
        "palabra_id": "ac6ff3f4-dde1-444d-9fd1-963ed8be0f11",
        "palabra": "MULE",
        "traduccion": "Mula",
        "pista": "Se monta en las montañas.",
        "recurso_visual": "",
        "orden": 7
       },
       {
        "palabra_id": "c039f16a-1fc3-4763-b1b6-5a4e49e4db87",
        "palabra": "LORRY",
        "traduccion": "Camión",
        "pista": "También se usa en las montañas.",
        "recurso_visual": "",
        "orden": 8
       }
      ]
     },
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "28e66c16-3bea-428e-a4e6-f303b97dced2",
     "tipo": "SELECCION",
     "orden": 4,
     "enunciado": "What do you like doing in your free time?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What do you like doing in your free time?",
     "obligatorio": true,
     "contenido": {
      "actividad": "mirador_speaking",
      "viajero": "Leo",
      "pregunta": "What do you like doing in your free time?",
      "indicacion": "Cuéntale a Leo qué te gusta hacer en tu tiempo libre.",
      "pregunta_es": "¿Qué te gusta hacer en tu tiempo libre?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "0cbe131a-2093-48e0-8670-2dbdc940fbd4",
       "texto": "I like going hiking and taking photos.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "dc298fe0-60ed-4fc7-b66b-6eacb277e81d",
       "texto": "I likes go hiking and take photos.",
       "explicacion_es": "Tiene un error gramatical: con I se usa 'like' y después 'going/taking' (like + -ing)."
      },
      {
       "opcion_id": "0b7e1239-411c-4ccb-bbd0-e2237e3019f3",
       "texto": "I usually go to work by bus.",
       "explicacion_es": "No responde a lo que pregunta el turista: el turista pregunta por tu tiempo libre, no por tu trabajo."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "86b7af14-cea1-415f-9cfa-c3a78beeff83",
     "tipo": "SELECCION",
     "orden": 5,
     "enunciado": "Really? Me too! How often do you go hiking?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: Really? Me too! How often do you go hiking?",
     "obligatorio": true,
     "contenido": {
      "actividad": "mirador_speaking",
      "viajero": "Emma",
      "pregunta": "Really? Me too! How often do you go hiking?",
      "indicacion": "Dile a Emma con qué frecuencia haces senderismo.",
      "pregunta_es": "¿Con qué frecuencia haces senderismo?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "71c3ea8e-3b52-4502-9391-38659a84a5bd",
       "texto": "I usually goes hiking at weekends.",
       "explicacion_es": "Tiene un error gramatical: con I se usa 'go', no 'goes'."
      },
      {
       "opcion_id": "d4dd4b60-3972-471b-ae75-f56a28feae4f",
       "texto": "I usually go hiking at weekends.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "fa7fe82f-90a4-4b7e-9d66-28c22e899138",
       "texto": "It's in the north of the city.",
       "explicacion_es": "No responde a lo que pregunta el turista: 'How often' pregunta la frecuencia, no el lugar."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "263af0b5-db71-4f49-9565-841a13376417",
     "tipo": "SELECCION",
     "orden": 6,
     "enunciado": "That's amazing! What do you do on special occasions?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: That's amazing! What do you do on special occasions?",
     "obligatorio": true,
     "contenido": {
      "actividad": "mirador_speaking",
      "viajero": "Daniel",
      "pregunta": "That's amazing! What do you do on special occasions?",
      "indicacion": "Cuéntale a Daniel qué haces en ocasiones especiales.",
      "pregunta_es": "¿Qué haces en ocasiones especiales?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "4b2cabc4-765b-4beb-961f-7dc9a309c281",
       "texto": "On New Year, I seeing fireworks and get together my family.",
       "explicacion_es": "Tiene un error gramatical: debe ser 'I see fireworks' y 'get together with my family'."
      },
      {
       "opcion_id": "c857e967-9f0b-476b-8af9-dc6e67800f80",
       "texto": "I usually go to bed at ten o'clock.",
       "explicacion_es": "No responde a lo que pregunta el turista: pregunta por ocasiones especiales, no por tu rutina de dormir."
      },
      {
       "opcion_id": "338e057d-a5d8-442c-8a48-7d67828e711d",
       "texto": "On New Year, I see fireworks and get together with my family.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "09a80c67-a80c-460e-84d4-d00276f3fc01",
     "tipo": "SELECCION",
     "orden": 7,
     "enunciado": "What do people usually do at Carnival?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What do people usually do at Carnival?",
     "obligatorio": true,
     "contenido": {
      "actividad": "mirador_speaking",
      "viajero": "Sophie",
      "pregunta": "What do people usually do at Carnival?",
      "indicacion": "Explícale a Sophie qué hace la gente en Carnaval.",
      "pregunta_es": "¿Qué hace la gente normalmente en Carnaval?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "41a5bbce-630b-4945-a937-28370cf74924",
       "texto": "People usually wear special clothes and eat special food.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "195fa8c4-baff-4c53-8a52-d78d729f87c6",
       "texto": "People usually wears special clothes and eats special food.",
       "explicacion_es": "Tiene un error gramatical: 'people' es plural: 'wear' y 'eat'."
      },
      {
       "opcion_id": "4bea0d2c-89bc-419b-963f-24d4f181b7bc",
       "texto": "The weather is cold and cloudy today.",
       "explicacion_es": "No responde a lo que pregunta el turista: habla del clima, no de lo que hace la gente en Carnaval."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "c11e9bde-413e-4edf-ab08-0400a303c503",
     "tipo": "SELECCION",
     "orden": 8,
     "enunciado": "How cool! What time does the ceremony start?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: How cool! What time does the ceremony start?",
     "obligatorio": true,
     "contenido": {
      "actividad": "mirador_speaking",
      "viajero": "Mateo",
      "pregunta": "How cool! What time does the ceremony start?",
      "indicacion": "Dile a Mateo a qué hora empieza la ceremonia.",
      "pregunta_es": "¿A qué hora empieza la ceremonia?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "db2340f9-d3f7-468e-a2cf-13a4707f597c",
       "texto": "The ceremony start at seven to five.",
       "explicacion_es": "Tiene un error gramatical: 'ceremony' es singular ('starts') y la hora correcta se dice 'five to seven'."
      },
      {
       "opcion_id": "cc6d874a-7cea-4cb3-938c-ef0b26b8ff20",
       "texto": "The ceremony starts at five to seven.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "352fc9fd-0e4d-4cdd-b1bc-578669192f5c",
       "texto": "The ceremony is in the main square.",
       "explicacion_es": "No responde a lo que pregunta el turista: 'What time' pregunta la hora, no el lugar."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    }
   ]
  },
  "claves": {
   "084f31bc-63dd-458f-9a97-5743fd304a67": {
    "objetos": {
     "2dbb0a72-1aa5-461a-b2f4-4e4982bc0c6c": {
      "x": 0.62,
      "y": 0.52,
      "ancho": 0.1,
      "alto": 0.1,
      "pista": "Yes! That's my camera!"
     }
    }
   },
   "dfc5d34b-0a16-4acd-91b5-4200a7157902": {
    "enunciados": {
     "b53f9369-cb41-4f8d-866a-fcd755f970c5": {
      "personaje": "ab5b0df3-1cea-485d-8c06-75f586c7d36d",
      "pais": "04e1179c-4597-469d-8439-160b46a4f88c",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Oh, not quite! Let me show you again"
     },
     "095692a1-c4dd-4c77-bfcd-efdb3f9ad933": {
      "personaje": "621d090a-400f-4488-8744-d092bccb8217",
      "pais": "9f278a76-2b94-4465-b8b2-10ed656b6506",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Hmm, that's not right, look again"
     },
     "424c51b3-7b3c-4973-84e3-4ce6580d0d27": {
      "personaje": "352cd00f-5f31-4dc3-811f-50a3ccf0d685",
      "pais": "7417dce1-3fa3-418e-b315-bd546c2483f5",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Oh, not quite! Let me show you again"
     },
     "59ba6e7b-8acc-4403-ad99-fd790498a1ef": {
      "personaje": "6a2e87df-7844-453b-8341-06c19b29e1c5",
      "pais": "1269dce0-2e9e-4295-96ca-82675e4b1b8e",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Hmm, that's not right, look again"
     },
     "cc3a7f0d-4fc9-4bda-9c40-37331bee01b0": {
      "personaje": "44307a3a-cf06-463a-a26e-b02034bfe0af",
      "pais": "5c1fd018-b8d6-41a2-ac34-9d0eeb7a6d37",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Oh, not quite! Let me show you again"
     }
    }
   },
   "ffe0c326-0bdb-41bb-aa9f-b68b9afb5d80": {
    "palabras": {
     "1134f1a1-d2e0-4f1f-8ba9-7d4ba6817eb1": [
      9,
      11,
      11,
      11
     ],
     "84f5e48b-f623-4e36-b6c5-71026663e9f6": [
      4,
      0,
      9,
      0
     ],
     "911c8f99-1b10-470f-b798-eb7454379671": [
      11,
      5,
      11,
      8
     ],
     "1fc439ef-b73e-42eb-a18f-fd14c5883fd5": [
      3,
      5,
      7,
      9
     ],
     "85f32a13-8dbf-40e3-a8aa-a5ecbbff374e": [
      0,
      4,
      0,
      8
     ],
     "b4b436c4-ed4b-4a84-8fc9-637380796c60": [
      1,
      6,
      9,
      6
     ],
     "ac6ff3f4-dde1-444d-9fd1-963ed8be0f11": [
      4,
      1,
      7,
      4
     ],
     "c039f16a-1fc3-4763-b1b6-5a4e49e4db87": [
      5,
      5,
      9,
      5
     ]
    }
   },
   "28e66c16-3bea-428e-a4e6-f303b97dced2": {
    "opciones": {
     "0cbe131a-2093-48e0-8670-2dbdc940fbd4": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "dc298fe0-60ed-4fc7-b66b-6eacb277e81d": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: con I se usa 'like' y después 'going/taking' (like + -ing)."
     },
     "0b7e1239-411c-4ccb-bbd0-e2237e3019f3": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: el turista pregunta por tu tiempo libre, no por tu trabajo."
     }
    }
   },
   "86b7af14-cea1-415f-9cfa-c3a78beeff83": {
    "opciones": {
     "71c3ea8e-3b52-4502-9391-38659a84a5bd": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: con I se usa 'go', no 'goes'."
     },
     "d4dd4b60-3972-471b-ae75-f56a28feae4f": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "fa7fe82f-90a4-4b7e-9d66-28c22e899138": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: 'How often' pregunta la frecuencia, no el lugar."
     }
    }
   },
   "263af0b5-db71-4f49-9565-841a13376417": {
    "opciones": {
     "4b2cabc4-765b-4beb-961f-7dc9a309c281": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: debe ser 'I see fireworks' y 'get together with my family'."
     },
     "c857e967-9f0b-476b-8af9-dc6e67800f80": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: pregunta por ocasiones especiales, no por tu rutina de dormir."
     },
     "338e057d-a5d8-442c-8a48-7d67828e711d": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     }
    }
   },
   "09a80c67-a80c-460e-84d4-d00276f3fc01": {
    "opciones": {
     "41a5bbce-630b-4945-a937-28370cf74924": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "195fa8c4-baff-4c53-8a52-d78d729f87c6": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: 'people' es plural: 'wear' y 'eat'."
     },
     "4bea0d2c-89bc-419b-963f-24d4f181b7bc": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: habla del clima, no de lo que hace la gente en Carnaval."
     }
    }
   },
   "c11e9bde-413e-4edf-ab08-0400a303c503": {
    "opciones": {
     "db2340f9-d3f7-468e-a2cf-13a4707f597c": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: 'ceremony' es singular ('starts') y la hora correcta se dice 'five to seven'."
     },
     "cc6d874a-7cea-4cb3-938c-ef0b26b8ff20": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "352fc9fd-0e4d-4cdd-b1bc-578669192f5c": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: 'What time' pregunta la hora, no el lugar."
     }
    }
   }
  }
 },
 "4": {
  "nivel": {
   "nivel_id": "aa02715b-6607-427e-b64a-77d9c5845497",
   "numero": 4,
   "titulo": "Recuerdos del día",
   "descripcion": "En el lounge del hotel, repasa las fotos del día: encuentra la foto favorita del turista, aprende verbos irregulares en pasado y cuenta qué hiciste.",
   "ejercicios": [
    {
     "ejercicio_id": "d260c518-aad7-4ccd-babe-25501a99ac6a",
     "tipo": "BUSCAR_OBJETOS",
     "orden": 1,
     "enunciado": "Find the photo taken at the souvenir shop: two women selling ponchos, a boy carried a bag and a man bought a key ring.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Revisa las fotos y selecciona la que muestra la tienda de souvenirs: dos mujeres vendiendo ponchos, un niño cargando una bolsa y un hombre comprando un llavero.",
     "obligatorio": true,
     "contenido": {
      "actividad": "lounge_foto",
      "escena": {
       "titulo": "Lounge del hotel",
       "fondo_recurso": "level-4/lounge-photos"
      },
      "senuelos": [
       {
        "nombre": "Foto del restaurante",
        "x": 0.08,
        "y": 0.28,
        "ancho": 0.22,
        "alto": 0.25,
        "mensaje_error": "No, that's not the photo I took at the souvenir shop…",
        "recurso_visual": ""
       },
       {
        "nombre": "Foto de la iglesia",
        "x": 0.68,
        "y": 0.3,
        "ancho": 0.22,
        "alto": 0.25,
        "mensaje_error": "Hmm, I didn't take that one today. Let's look again.",
        "recurso_visual": ""
       },
       {
        "nombre": "Foto de otra tienda",
        "x": 0.38,
        "y": 0.62,
        "ancho": 0.22,
        "alto": 0.25,
        "mensaje_error": "In my photo, a man bought a key ring… this one is different.",
        "recurso_visual": ""
       }
      ],
      "mensajes_error": [
       "No, that's not the photo I took at the souvenir shop…",
       "Hmm, I didn't take that one today. Let's look again.",
       "In my photo, a man bought a key ring… this one is different."
      ],
      "objetivo": {
       "x": 0.38,
       "y": 0.3,
       "ancho": 0.22,
       "alto": 0.25
      }
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Comprender descripciones en pasado simple (carried, bought).",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": {
      "escena_recurso": "level-4/lounge-photos",
      "objetos": [
       {
        "objeto_id": "dcc43f5e-46e7-4b30-94d4-00b411a47174",
        "nombre": "Foto de la tienda de souvenirs",
        "pista": "Yes! That's the photo! I took it just before I bought a chullo.",
        "recurso_visual": "",
        "orden": 1
       }
      ]
     }
    },
    {
     "ejercicio_id": "9fa30481-9b36-4abe-8e78-9c119476e7fd",
     "tipo": "SOPA_DE_LETRAS",
     "orden": 2,
     "enunciado": "Find the irregular past tense verbs mentioned by the travellers.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Encuentra en la sopa de letras los verbos irregulares en pasado.",
     "obligatorio": true,
     "contenido": {
      "actividad": "verbos_irregulares_sopa",
      "etiquetas": {}
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Reconocer verbos irregulares en pasado simple.",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": {
      "filas": 10,
      "columnas": 10,
      "matriz": [
       [
        "B",
        "V",
        "B",
        "Q",
        "T",
        "P",
        "P",
        "C",
        "N",
        "A"
       ],
       [
        "Y",
        "T",
        "O",
        "O",
        "K",
        "E",
        "Q",
        "P",
        "B",
        "B"
       ],
       [
        "Q",
        "M",
        "G",
        "U",
        "P",
        "E",
        "M",
        "K",
        "T",
        "U"
       ],
       [
        "Z",
        "E",
        "Z",
        "K",
        "S",
        "P",
        "A",
        "S",
        "A",
        "W"
       ],
       [
        "W",
        "T",
        "N",
        "Z",
        "L",
        "E",
        "T",
        "Q",
        "N",
        "T"
       ],
       [
        "Y",
        "I",
        "W",
        "C",
        "E",
        "G",
        "E",
        "O",
        "T",
        "F"
       ],
       [
        "T",
        "D",
        "W",
        "B",
        "O",
        "U",
        "G",
        "H",
        "T",
        "P"
       ],
       [
        "W",
        "S",
        "O",
        "E",
        "Y",
        "A",
        "Z",
        "K",
        "E",
        "F"
       ],
       [
        "D",
        "K",
        "Z",
        "H",
        "N",
        "V",
        "V",
        "N",
        "U",
        "P"
       ],
       [
        "J",
        "G",
        "C",
        "S",
        "F",
        "T",
        "I",
        "C",
        "Y",
        "K"
       ]
      ],
      "palabras": [
       {
        "palabra_id": "9bb3fa80-ea32-4cf5-be7c-7dcfa3285684",
        "palabra": "WENT",
        "traduccion": "Fue / fueron (pasado de go)",
        "pista": "Leo y Mateo lo usan: I ... to the church.",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "palabra_id": "f3567938-33cb-45c2-833a-3f6edd015f68",
        "palabra": "SAW",
        "traduccion": "Vio / vi (pasado de see)",
        "pista": "Leo ... a beautiful retablo.",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "palabra_id": "9183b24d-fc51-4538-8b17-03cb2b6a63c1",
        "palabra": "BOUGHT",
        "traduccion": "Compró / compré (pasado de buy)",
        "pista": "Emma ... a poncho and a key ring.",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "palabra_id": "1d4f760a-53b2-4293-85f2-0a64f0ee9fff",
        "palabra": "ATE",
        "traduccion": "Comió / comí (pasado de eat)",
        "pista": "Mateo ... a delicious main course.",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "palabra_id": "ec4e7a51-24df-421c-b390-14913940314b",
        "palabra": "TOOK",
        "traduccion": "Tomó / tomé (pasado de take)",
        "pista": "Daniel ... many photos.",
        "recurso_visual": "",
        "orden": 5
       },
       {
        "palabra_id": "a2091794-bef4-416f-b4ec-76acebbfc3cb",
        "palabra": "MET",
        "traduccion": "Conoció / conocí (pasado de meet)",
        "pista": "Sophie ... a friendly taxi driver.",
        "recurso_visual": "",
        "orden": 6
       }
      ]
     },
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "2fd67d0f-1624-4869-84bd-818262ecc009",
     "tipo": "UNIR_CON_LINEAS",
     "orden": 3,
     "enunciado": "Match each traveller with the photo of what they did.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Une a cada viajero con la foto de lo que hizo.",
     "obligatorio": true,
     "contenido": {
      "actividad": "viajeros_fotos",
      "etiqueta_izquierda": "Viajero",
      "etiqueta_derecha": "Foto",
      "tipo_derecha": "imagen"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Relacionar verbos regulares en pasado (visited, walked, climbed, carried, watched) con acciones.",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": {
      "mezclar_elementos": true,
      "enunciados": [
       {
        "enunciado_union_id": "f04d7f33-173e-42b7-9ef4-907c0c402a99",
        "texto": "I visited the cathedral in the city centre.",
        "audio": null,
        "orden": 1
       },
       {
        "enunciado_union_id": "f36fd16e-4723-44ae-8747-01e4eef00fb4",
        "texto": "I walked around the city centre and I looked at the alpaca wool ponchos.",
        "audio": null,
        "orden": 2
       },
       {
        "enunciado_union_id": "139fc7d7-7081-4d44-9606-bfd125ac39a9",
        "texto": "I climbed the steps to the top of the town hall.",
        "audio": null,
        "orden": 3
       },
       {
        "enunciado_union_id": "df741034-c529-4fa3-9e24-c551c3eb6c20",
        "texto": "I carried a big bag of souvenirs for the taxi driver.",
        "audio": null,
        "orden": 4
       },
       {
        "enunciado_union_id": "6a65462a-50ab-4bb8-931c-6e9e41bc3dff",
        "texto": "I watched the sunset from the hotel pool.",
        "audio": null,
        "orden": 5
       }
      ],
      "elementos": [
       {
        "elemento_id": "ec36b180-1298-42ed-8ad0-6084f9ca2036",
        "categoria": "PAIS",
        "contenido": "Cathedral",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "elemento_id": "846624d8-2375-4739-9d12-6d75aad9c28e",
        "categoria": "PAIS",
        "contenido": "Alpaca wool ponchos",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "elemento_id": "9228be90-f2dd-4a24-8cf3-a8de841e6ab6",
        "categoria": "PAIS",
        "contenido": "Town hall steps",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "elemento_id": "dae938e9-bfac-46d6-81be-e81cf7466e5a",
        "categoria": "PAIS",
        "contenido": "Bag of souvenirs",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "elemento_id": "50136f4f-edab-4eef-907f-3665d0818a6d",
        "categoria": "PAIS",
        "contenido": "Sunset from the hotel pool",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 5
       },
       {
        "elemento_id": "7a4f5063-54cf-4c77-b6be-2a7886bd3095",
        "categoria": "PERSONAJE",
        "contenido": "Leo",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "elemento_id": "c07158dc-9f64-4dba-8843-10c8b38828f6",
        "categoria": "PERSONAJE",
        "contenido": "Emma",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "elemento_id": "1a1099b5-ef49-4593-924a-f57234ac72da",
        "categoria": "PERSONAJE",
        "contenido": "Daniel",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "elemento_id": "da46969b-7fcc-41bc-8977-1e3027a0422f",
        "categoria": "PERSONAJE",
        "contenido": "Sophie",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "elemento_id": "76547e05-0177-4270-9d54-19de126653f5",
        "categoria": "PERSONAJE",
        "contenido": "Mateo",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 5
       }
      ]
     },
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "b9184788-533c-4569-9239-8ffec4426649",
     "tipo": "SELECCION",
     "orden": 4,
     "enunciado": "What did you do at the cathedral?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What did you do at the cathedral?",
     "obligatorio": true,
     "contenido": {
      "actividad": "lounge_speaking",
      "viajero": "Leo",
      "pregunta": "What did you do at the cathedral?",
      "indicacion": "Cuéntale a Leo qué hiciste en la catedral.",
      "pregunta_es": "¿Qué hiciste en la catedral?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "665e6aca-0e71-4440-b5b6-51ae10aedc28",
       "texto": "I climb the stairs and I taken photos of the city centre.",
       "explicacion_es": "Tiene un error gramatical: en pasado: 'climbed' y 'took'."
      },
      {
       "opcion_id": "dd157a9a-97e5-4660-bd79-aa0e4829226c",
       "texto": "I bought a ceramic key ring.",
       "explicacion_es": "No responde a lo que pregunta el turista: eso es lo que hiciste en la tienda de souvenirs, no en la catedral."
      },
      {
       "opcion_id": "ee93eff4-df30-4f1b-85df-fb3b4000c719",
       "texto": "I climbed the stairs and I took photos of the city centre.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "c22621e4-9060-4b79-95bd-f8621bbaba81",
     "tipo": "SELECCION",
     "orden": 5,
     "enunciado": "What did you do at the souvenir shop?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What did you do at the souvenir shop?",
     "obligatorio": true,
     "contenido": {
      "actividad": "lounge_speaking",
      "viajero": "Emma",
      "pregunta": "What did you do at the souvenir shop?",
      "indicacion": "Dile a Emma qué hiciste en la tienda de souvenirs.",
      "pregunta_es": "¿Qué hiciste en la tienda de souvenirs?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "43be13db-a94b-487f-9971-96ac58886154",
       "texto": "I bought a ceramic key ring and I talked to the seller.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "dc5f558f-933a-43f9-af98-ae5963fd6c55",
       "texto": "I buyed a ceramic key ring and I talked to the seller.",
       "explicacion_es": "Tiene un error gramatical: 'buy' es irregular: el pasado es 'bought'."
      },
      {
       "opcion_id": "f3e59c36-ca2f-4bc1-95f5-b2a2fa293f1f",
       "texto": "I looked at the menu and I asked for the bill.",
       "explicacion_es": "No responde a lo que pregunta el turista: eso ocurre en un restaurante, no en una tienda de souvenirs."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "0b315d03-db90-4781-a507-0dfcf53250b7",
     "tipo": "SELECCION",
     "orden": 6,
     "enunciado": "And what did you do at the restaurant?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: And what did you do at the restaurant?",
     "obligatorio": true,
     "contenido": {
      "actividad": "lounge_speaking",
      "viajero": "Daniel",
      "pregunta": "And what did you do at the restaurant?",
      "indicacion": "Cuéntale a Daniel qué hiciste en el restaurante.",
      "pregunta_es": "¿Y qué hiciste en el restaurante?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "f59c6842-a055-4dce-ab30-24a05f7f8780",
       "texto": "I looked at the menu and I asking for the bill.",
       "explicacion_es": "Tiene un error gramatical: en pasado se dice 'I asked', no 'I asking'."
      },
      {
       "opcion_id": "fc5f2379-e376-4d82-b1d5-603c6035f3ad",
       "texto": "I looked at the menu and I asked for the bill.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "b516d682-7947-4c80-9b96-3cb0fd75fd6d",
       "texto": "I climbed the stairs and I took photos.",
       "explicacion_es": "No responde a lo que pregunta el turista: eso se hace en la catedral, no en el restaurante."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "9e99544d-69e9-4de1-abc5-c6ab27764197",
     "tipo": "SELECCION",
     "orden": 7,
     "enunciado": "What did you eat today?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What did you eat today?",
     "obligatorio": true,
     "contenido": {
      "actividad": "lounge_speaking",
      "viajero": "Sophie",
      "pregunta": "What did you eat today?",
      "indicacion": "Dile a Sophie qué comiste hoy.",
      "pregunta_es": "¿Qué comiste hoy?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "c49b9de7-d3cb-483b-bbe8-5f9581585eeb",
       "texto": "I eated a starter and a main course and I drinked a fruit juice.",
       "explicacion_es": "Tiene un error gramatical: 'eat' y 'drink' son irregulares: 'ate' y 'drank'."
      },
      {
       "opcion_id": "b4a614c7-7517-41b9-8032-bbf262391acf",
       "texto": "I will eat a pizza tomorrow evening.",
       "explicacion_es": "No responde a lo que pregunta el turista: el turista pregunta por hoy (pasado), no por mañana (futuro)."
      },
      {
       "opcion_id": "80131176-abf9-4d91-9363-e5de7493913b",
       "texto": "I ate a starter and a main course and I drank a fruit juice.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "7fae710c-0901-42b7-88fa-a9cc6a87aa88",
     "tipo": "SELECCION",
     "orden": 8,
     "enunciado": "Did you like the trip?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: Did you like the trip?",
     "obligatorio": true,
     "contenido": {
      "actividad": "lounge_speaking",
      "viajero": "Mateo",
      "pregunta": "Did you like the trip?",
      "indicacion": "Responde a Mateo si te gustó el viaje.",
      "pregunta_es": "¿Te gustó el viaje?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "0cd61bcc-6280-4eff-adb7-c3b4d7366d71",
       "texto": "Yes, I did! I enjoyed every minute.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "0e8072c9-db79-45f9-9f4c-cd0760e682c8",
       "texto": "Yes, I was! I enjoyed every minute.",
       "explicacion_es": "Tiene un error gramatical: a 'Did you...?' se responde 'Yes, I did!'."
      },
      {
       "opcion_id": "a40a414a-6901-48dc-ab00-093a2a7e27c2",
       "texto": "I'm going to the airport at six.",
       "explicacion_es": "No responde a lo que pregunta el turista: no responde si te gustó el viaje."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    }
   ]
  },
  "claves": {
   "d260c518-aad7-4ccd-babe-25501a99ac6a": {
    "objetos": {
     "dcc43f5e-46e7-4b30-94d4-00b411a47174": {
      "x": 0.38,
      "y": 0.3,
      "ancho": 0.22,
      "alto": 0.25,
      "pista": "Yes! That's the photo! I took it just before I bought a chullo."
     }
    }
   },
   "9fa30481-9b36-4abe-8e78-9c119476e7fd": {
    "palabras": {
     "9bb3fa80-ea32-4cf5-be7c-7dcfa3285684": [
      6,
      2,
      9,
      5
     ],
     "f3567938-33cb-45c2-833a-3f6edd015f68": [
      3,
      7,
      3,
      9
     ],
     "9183b24d-fc51-4538-8b17-03cb2b6a63c1": [
      6,
      3,
      6,
      8
     ],
     "1d4f760a-53b2-4293-85f2-0a64f0ee9fff": [
      3,
      6,
      5,
      6
     ],
     "ec4e7a51-24df-421c-b390-14913940314b": [
      1,
      1,
      1,
      4
     ],
     "a2091794-bef4-416f-b4ec-76acebbfc3cb": [
      2,
      1,
      4,
      1
     ]
    }
   },
   "2fd67d0f-1624-4869-84bd-818262ecc009": {
    "enunciados": {
     "f04d7f33-173e-42b7-9ef4-907c0c402a99": {
      "personaje": "7a4f5063-54cf-4c77-b6be-2a7886bd3095",
      "pais": "ec36b180-1298-42ed-8ad0-6084f9ca2036",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Hmm, I don't think that's the photo they're talking about…"
     },
     "f36fd16e-4723-44ae-8747-01e4eef00fb4": {
      "personaje": "c07158dc-9f64-4dba-8843-10c8b38828f6",
      "pais": "846624d8-2375-4739-9d12-6d75aad9c28e",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Are you sure that's the right photo?"
     },
     "139fc7d7-7081-4d44-9606-bfd125ac39a9": {
      "personaje": "1a1099b5-ef49-4593-924a-f57234ac72da",
      "pais": "9228be90-f2dd-4a24-8cf3-a8de841e6ab6",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Hmm, I don't think that's the photo they're talking about…"
     },
     "df741034-c529-4fa3-9e24-c551c3eb6c20": {
      "personaje": "da46969b-7fcc-41bc-8977-1e3027a0422f",
      "pais": "dae938e9-bfac-46d6-81be-e81cf7466e5a",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Are you sure that's the right photo?"
     },
     "6a65462a-50ab-4bb8-931c-6e9e41bc3dff": {
      "personaje": "76547e05-0177-4270-9d54-19de126653f5",
      "pais": "50136f4f-edab-4eef-907f-3665d0818a6d",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Hmm, I don't think that's the photo they're talking about…"
     }
    }
   },
   "b9184788-533c-4569-9239-8ffec4426649": {
    "opciones": {
     "665e6aca-0e71-4440-b5b6-51ae10aedc28": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: en pasado: 'climbed' y 'took'."
     },
     "dd157a9a-97e5-4660-bd79-aa0e4829226c": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: eso es lo que hiciste en la tienda de souvenirs, no en la catedral."
     },
     "ee93eff4-df30-4f1b-85df-fb3b4000c719": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     }
    }
   },
   "c22621e4-9060-4b79-95bd-f8621bbaba81": {
    "opciones": {
     "43be13db-a94b-487f-9971-96ac58886154": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "dc5f558f-933a-43f9-af98-ae5963fd6c55": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: 'buy' es irregular: el pasado es 'bought'."
     },
     "f3e59c36-ca2f-4bc1-95f5-b2a2fa293f1f": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: eso ocurre en un restaurante, no en una tienda de souvenirs."
     }
    }
   },
   "0b315d03-db90-4781-a507-0dfcf53250b7": {
    "opciones": {
     "f59c6842-a055-4dce-ab30-24a05f7f8780": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: en pasado se dice 'I asked', no 'I asking'."
     },
     "fc5f2379-e376-4d82-b1d5-603c6035f3ad": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "b516d682-7947-4c80-9b96-3cb0fd75fd6d": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: eso se hace en la catedral, no en el restaurante."
     }
    }
   },
   "9e99544d-69e9-4de1-abc5-c6ab27764197": {
    "opciones": {
     "c49b9de7-d3cb-483b-bbe8-5f9581585eeb": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: 'eat' y 'drink' son irregulares: 'ate' y 'drank'."
     },
     "b4a614c7-7517-41b9-8032-bbf262391acf": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: el turista pregunta por hoy (pasado), no por mañana (futuro)."
     },
     "80131176-abf9-4d91-9363-e5de7493913b": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     }
    }
   },
   "7fae710c-0901-42b7-88fa-a9cc6a87aa88": {
    "opciones": {
     "0cd61bcc-6280-4eff-adb7-c3b4d7366d71": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "0e8072c9-db79-45f9-9f4c-cd0760e682c8": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: a 'Did you...?' se responde 'Yes, I did!'."
     },
     "a40a414a-6901-48dc-ab00-093a2a7e27c2": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: no responde si te gustó el viaje."
     }
    }
   }
  }
 },
 "5": {
  "nivel": {
   "nivel_id": "052255b1-3cf7-4abe-9a6d-7253ba64ebef",
   "numero": 5,
   "titulo": "Inti Raymi en Cusco",
   "descripcion": "El grupo llega a Cusco durante el Inti Raymi: encuentra el folleto del turista, elige actividades, descubre animales típicos y cuenta sobre tu país.",
   "ejercicios": [
    {
     "ejercicio_id": "2086214e-5d2a-4b6e-9805-9f210fa5d99c",
     "tipo": "BUSCAR_OBJETOS",
     "orden": 1,
     "enunciado": "Find the tourist's brochure: it is about Inti Raymi, it has colourful costumes on the cover and a picture of the sun.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Observa los folletos y selecciona el que trata sobre el Inti Raymi, tiene trajes coloridos en la portada y un dibujo del sol.",
     "obligatorio": true,
     "contenido": {
      "actividad": "plaza_folleto",
      "escena": {
       "titulo": "Plaza principal de Cusco",
       "fondo_recurso": "level-5/main-square"
      },
      "senuelos": [
       {
        "nombre": "Folleto sobre otro festival",
        "x": 0.12,
        "y": 0.55,
        "ancho": 0.12,
        "alto": 0.16,
        "mensaje_error": "That's not my brochure. Mine is about Inti Raymi.",
        "recurso_visual": ""
       },
       {
        "nombre": "Folleto sin trajes coloridos",
        "x": 0.4,
        "y": 0.66,
        "ancho": 0.12,
        "alto": 0.16,
        "mensaje_error": "This brochure doesn't have colourful costumes on the cover. Mine does.",
        "recurso_visual": ""
       },
       {
        "nombre": "Folleto sin dibujo del sol",
        "x": 0.28,
        "y": 0.4,
        "ancho": 0.12,
        "alto": 0.16,
        "mensaje_error": "No, this isn't it. My brochure has a picture of the sun, let's keep looking…",
        "recurso_visual": ""
       }
      ],
      "mensajes_error": [
       "That's not my brochure. Mine is about Inti Raymi.",
       "This brochure doesn't have colourful costumes on the cover. Mine does.",
       "No, this isn't it. My brochure has a picture of the sun, let's keep looking…"
      ],
      "objetivo": {
       "x": 0.7,
       "y": 0.58,
       "ancho": 0.12,
       "alto": 0.16
      }
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Identificar un objeto por nombre, portada y dibujo (Inti Raymi, colourful costumes, the sun).",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": {
      "escena_recurso": "level-5/main-square",
      "objetos": [
       {
        "objeto_id": "bb87deb0-9621-46eb-8c0a-e507b5bee1ef",
        "nombre": "Folleto del Inti Raymi",
        "pista": "Yes! This is my brochure: Inti Raymi, colourful costumes and the sun! Thank you!",
        "recurso_visual": "",
        "orden": 1
       }
      ]
     }
    },
    {
     "ejercicio_id": "d4d42a5c-b509-484a-9c19-efc654e13d98",
     "tipo": "UNIR_CON_LINEAS",
     "orden": 2,
     "enunciado": "Match each traveller with the activity they would like to do in Cusco.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Une a cada viajero con la actividad que le gusta.",
     "obligatorio": true,
     "contenido": {
      "actividad": "viajeros_actividades",
      "etiqueta_izquierda": "Viajero",
      "etiqueta_derecha": "Actividad",
      "tipo_derecha": "imagen"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Proponer y elegir actividades (Would you like to...? How about...?).",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": {
      "mezclar_elementos": true,
      "enunciados": [
       {
        "enunciado_union_id": "8c7d1cb6-1c9d-48e3-81a8-646a620d84bb",
        "texto": "I want to travel down a river in an inflatable boat.",
        "audio": null,
        "orden": 1
       },
       {
        "enunciado_union_id": "d368a781-33f4-4652-a878-9d8b50e71209",
        "texto": "I like long walks in the mountains.",
        "audio": null,
        "orden": 2
       },
       {
        "enunciado_union_id": "863f6f73-8899-4009-b7db-50e268d5c96d",
        "texto": "I want to see a performance with music and colourful costumes.",
        "audio": null,
        "orden": 3
       },
       {
        "enunciado_union_id": "89f7b0be-2123-48cf-800f-0768595fd187",
        "texto": "I love animals. I'd like to travel on horseback.",
        "audio": null,
        "orden": 4
       },
       {
        "enunciado_union_id": "ed7b9b7f-fe33-4e29-8c55-734e71f97beb",
        "texto": "I'm adventurous! I want to travel along a suspended cable!",
        "audio": null,
        "orden": 5
       }
      ],
      "elementos": [
       {
        "elemento_id": "c785751b-37b0-44ac-933b-b0173cb12a7b",
        "categoria": "PAIS",
        "contenido": "Go rafting",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "elemento_id": "02078cc6-f6c7-4475-aa54-60eab5a62e0f",
        "categoria": "PAIS",
        "contenido": "Go hiking",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "elemento_id": "c9a86257-2df2-45b2-8f57-9e8ae561464a",
        "categoria": "PAIS",
        "contenido": "Attend a show",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "elemento_id": "639dbda2-0e42-4667-802a-042fbd1f8ec9",
        "categoria": "PAIS",
        "contenido": "Go on a horse ride",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "elemento_id": "0c887d9d-f8dd-4778-8825-115531367824",
        "categoria": "PAIS",
        "contenido": "Do a zip line",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 5
       },
       {
        "elemento_id": "a134f588-9ab1-4aad-b433-ecfdcc038502",
        "categoria": "PERSONAJE",
        "contenido": "Leo",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "elemento_id": "91703f9d-ccda-428c-b725-3c39fbd3e795",
        "categoria": "PERSONAJE",
        "contenido": "Emma",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "elemento_id": "e789dda4-aa70-4ef0-8458-6fd54faf25cf",
        "categoria": "PERSONAJE",
        "contenido": "Daniel",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "elemento_id": "a67bc5fe-c86d-4e5a-888d-43258acdde56",
        "categoria": "PERSONAJE",
        "contenido": "Sophie",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "elemento_id": "1565844d-9533-42ab-ac88-43842be0029c",
        "categoria": "PERSONAJE",
        "contenido": "Mateo",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 5
       }
      ]
     },
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "65060d03-4df0-4b1b-a058-f1331a8baa7f",
     "tipo": "SOPA_DE_LETRAS",
     "orden": 3,
     "enunciado": "Find the typical animals of Peru mentioned by the travellers.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Encuentra en la sopa de letras los animales típicos del Perú.",
     "obligatorio": true,
     "contenido": {
      "actividad": "animales_sopa",
      "etiquetas": {
       "VICUNA": "vicuña",
       "SEALION": "sea lion",
       "GUINEAPIG": "guinea pig"
      }
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Vocabulario de animales típicos del Perú.",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": {
      "filas": 12,
      "columnas": 12,
      "matriz": [
       [
        "R",
        "N",
        "T",
        "O",
        "U",
        "C",
        "A",
        "N",
        "R",
        "R",
        "L",
        "Q"
       ],
       [
        "F",
        "H",
        "G",
        "U",
        "I",
        "N",
        "E",
        "A",
        "P",
        "I",
        "G",
        "G"
       ],
       [
        "H",
        "V",
        "I",
        "C",
        "U",
        "N",
        "A",
        "S",
        "G",
        "Y",
        "P",
        "D"
       ],
       [
        "P",
        "D",
        "K",
        "D",
        "S",
        "G",
        "A",
        "S",
        "U",
        "V",
        "E",
        "N"
       ],
       [
        "E",
        "E",
        "F",
        "D",
        "W",
        "E",
        "W",
        "R",
        "S",
        "W",
        "U",
        "K"
       ],
       [
        "Z",
        "R",
        "L",
        "Q",
        "Q",
        "U",
        "A",
        "L",
        "L",
        "G",
        "V",
        "I"
       ],
       [
        "Q",
        "J",
        "V",
        "I",
        "H",
        "O",
        "Z",
        "L",
        "O",
        "R",
        "A",
        "Z"
       ],
       [
        "I",
        "Z",
        "Z",
        "B",
        "C",
        "H",
        "L",
        "A",
        "I",
        "S",
        "W",
        "J"
       ],
       [
        "N",
        "O",
        "B",
        "J",
        "M",
        "A",
        "E",
        "M",
        "V",
        "O",
        "P",
        "N"
       ],
       [
        "J",
        "S",
        "Z",
        "D",
        "J",
        "N",
        "N",
        "A",
        "M",
        "T",
        "N",
        "P"
       ],
       [
        "T",
        "G",
        "V",
        "E",
        "B",
        "J",
        "H",
        "M",
        "T",
        "Y",
        "E",
        "C"
       ],
       [
        "O",
        "E",
        "C",
        "L",
        "M",
        "A",
        "L",
        "P",
        "A",
        "C",
        "A",
        "R"
       ]
      ],
      "palabras": [
       {
        "palabra_id": "a812d9d4-e75d-43c2-a8e3-5cab6f0d3c64",
        "palabra": "LLAMA",
        "traduccion": "Llama",
        "pista": "Tiene mucha lana.",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "palabra_id": "47aaeb12-1cb2-487f-80be-f1b7f71ecbbe",
        "palabra": "ALPACA",
        "traduccion": "Alpaca",
        "pista": "Tiene mucha lana, igual que la llama.",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "palabra_id": "34e5cd2b-0e3f-41e7-8549-25f1062dabad",
        "palabra": "VICUNA",
        "traduccion": "Vicuña",
        "pista": "Animal salvaje que vive en los Andes.",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "palabra_id": "03db2a73-d68e-4072-8d08-c0ea81d806a0",
        "palabra": "PELICAN",
        "traduccion": "Pelícano",
        "pista": "Atrapa peces con su gran pico.",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "palabra_id": "d7ec3333-68e9-4d4f-a261-d21f3cb4e1a6",
        "palabra": "SEALION",
        "traduccion": "Lobo marino",
        "pista": "Se ve cerca de la costa.",
        "recurso_visual": "",
        "orden": 5
       },
       {
        "palabra_id": "18df57ea-4aa4-48ef-b201-54baee477769",
        "palabra": "TOUCAN",
        "traduccion": "Tucán",
        "pista": "Ave tropical de pico muy colorido.",
        "recurso_visual": "",
        "orden": 6
       },
       {
        "palabra_id": "3ded77e6-ce94-47a1-863c-9fcb54e0f091",
        "palabra": "GUINEAPIG",
        "traduccion": "Cuy",
        "pista": "No tiene cola; en Perú también se llama cuy.",
        "recurso_visual": "",
        "orden": 7
       }
      ]
     },
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "db51fc5d-3247-4c0c-8508-33d977b9ddcf",
     "tipo": "SELECCION",
     "orden": 4,
     "enunciado": "Excuse me, where is your country?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: Excuse me, where is your country?",
     "obligatorio": true,
     "contenido": {
      "actividad": "plaza_speaking",
      "viajero": "Leo",
      "pregunta": "Excuse me, where is your country?",
      "indicacion": "Dile a Leo dónde queda tu país.",
      "pregunta_es": "Disculpe, ¿dónde queda su país?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "07029809-583f-4cdc-a8cd-a97cd578468c",
       "texto": "It are in South America.",
       "explicacion_es": "Tiene un error gramatical: con 'it' se usa 'is' ('It's')."
      },
      {
       "opcion_id": "6aabc421-3b80-413f-aaed-a09fa81ad436",
       "texto": "It's in South America.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "b25588ee-8b4d-4b5c-b6b8-a05d3eff6828",
       "texto": "It's a big town with a market.",
       "explicacion_es": "No responde a lo que pregunta el turista: el turista pregunta dónde queda tu país, no cómo es un pueblo."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "ab45d9e6-6441-41d8-9ff9-d7a6c056a1a9",
     "tipo": "SELECCION",
     "orden": 5,
     "enunciado": "And what language do you speak?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: And what language do you speak?",
     "obligatorio": true,
     "contenido": {
      "actividad": "plaza_speaking",
      "viajero": "Emma",
      "pregunta": "And what language do you speak?",
      "indicacion": "Cuéntale a Emma qué idiomas se hablan.",
      "pregunta_es": "¿Y qué idioma habla usted?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "6476a69c-3c4a-4c95-a54e-c18e5c4d15b0",
       "texto": "We speaks Spanish, but Quechua are a native language, too.",
       "explicacion_es": "Tiene un error gramatical: 'we speak' y 'Quechua is'."
      },
      {
       "opcion_id": "f8c876f6-df2f-4f16-aa98-82ed7dea97a5",
       "texto": "We eat rice and chicken every Sunday.",
       "explicacion_es": "No responde a lo que pregunta el turista: habla de comida, no de idiomas."
      },
      {
       "opcion_id": "2f95bc3c-4dc7-4fea-8ff6-841426431456",
       "texto": "We speak Spanish, but Quechua is a native language, too.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "3a007c76-95c9-4e30-ba0e-0bd75a7af2b8",
     "tipo": "SELECCION",
     "orden": 6,
     "enunciado": "Are there any natural wonders in your country?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: Are there any natural wonders in your country?",
     "obligatorio": true,
     "contenido": {
      "actividad": "plaza_speaking",
      "viajero": "Daniel",
      "pregunta": "Are there any natural wonders in your country?",
      "indicacion": "Responde a Daniel sobre las maravillas naturales.",
      "pregunta_es": "¿Hay maravillas naturales en su país?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "3386551d-f8bd-4623-971a-3e40b2f1259a",
       "texto": "Yes, there are! Machu Picchu is a world wonder and Colca Canyon is a natural wonder.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "ea122028-e587-44c0-a4c7-882dcc6fd8a3",
       "texto": "Yes, there is! Machu Picchu are a world wonder and Colca Canyon is a natural wonder.",
       "explicacion_es": "Tiene un error gramatical: 'there are' (plural) y 'Machu Picchu is'."
      },
      {
       "opcion_id": "d8ed594e-f317-4d90-9fed-a843e6044171",
       "texto": "Yes, there are! I had breakfast at seven o'clock.",
       "explicacion_es": "No responde a lo que pregunta el turista: no menciona ninguna maravilla natural."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "006cc08e-68c4-4a54-b94a-15cabdac11ed",
     "tipo": "SELECCION",
     "orden": 7,
     "enunciado": "What festival is celebrated in Cusco?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What festival is celebrated in Cusco?",
     "obligatorio": true,
     "contenido": {
      "actividad": "plaza_speaking",
      "viajero": "Sophie",
      "pregunta": "What festival is celebrated in Cusco?",
      "indicacion": "Dile a Sophie qué festival se celebra en Cusco.",
      "pregunta_es": "¿Qué festival se celebra en Cusco?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "577a847f-9f0d-4490-b20c-b517cc1a5e0d",
       "texto": "It calls Inti Raymi. It take place on 24 June.",
       "explicacion_es": "Tiene un error gramatical: debe ser 'It's called' y 'It takes place'."
      },
      {
       "opcion_id": "e7ad9e26-16c0-4afe-98b6-a161a06a24b6",
       "texto": "It's called Inti Raymi. It takes place on 24 June.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "eab8f7bd-9381-41a9-8995-8cadfcbc1a62",
       "texto": "It's called Carnival. It takes place in February.",
       "explicacion_es": "No responde a lo que pregunta el turista: el festival famoso de Cusco en junio es el Inti Raymi."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "05c9a36f-0dd4-49c8-aedc-742e9449476c",
     "tipo": "SELECCION",
     "orden": 8,
     "enunciado": "And what's your job?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: And what's your job?",
     "obligatorio": true,
     "contenido": {
      "actividad": "plaza_speaking",
      "viajero": "Mateo",
      "pregunta": "And what's your job?",
      "indicacion": "Cuéntale a Mateo cuál es tu trabajo.",
      "pregunta_es": "¿Y cuál es su trabajo?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "1c0d888f-b220-49bd-8097-164ca77da557",
       "texto": "I'm tour guide. I guides tourists and gives information about places.",
       "explicacion_es": "Tiene un error gramatical: falta 'a' ('a tour guide') y con I se usa 'guide' y 'give'."
      },
      {
       "opcion_id": "3059a1ed-f923-4b6f-8ab4-c9078bfea0b0",
       "texto": "I'm a student. I study English at school.",
       "explicacion_es": "No responde a lo que pregunta el turista: tú eres el guía turístico, no un estudiante."
      },
      {
       "opcion_id": "b02a13b0-9ccb-47d5-811a-dea020066e8d",
       "texto": "I'm a tour guide. I guide tourists and give information about places.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    }
   ]
  },
  "claves": {
   "2086214e-5d2a-4b6e-9805-9f210fa5d99c": {
    "objetos": {
     "bb87deb0-9621-46eb-8c0a-e507b5bee1ef": {
      "x": 0.7,
      "y": 0.58,
      "ancho": 0.12,
      "alto": 0.16,
      "pista": "Yes! This is my brochure: Inti Raymi, colourful costumes and the sun! Thank you!"
     }
    }
   },
   "d4d42a5c-b509-484a-9c19-efc654e13d98": {
    "enunciados": {
     "8c7d1cb6-1c9d-48e3-81a8-646a620d84bb": {
      "personaje": "a134f588-9ab1-4aad-b433-ecfdcc038502",
      "pais": "c785751b-37b0-44ac-933b-b0173cb12a7b",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Hmm, I don't think they want to do that activity…"
     },
     "d368a781-33f4-4652-a878-9d8b50e71209": {
      "personaje": "91703f9d-ccda-428c-b725-3c39fbd3e795",
      "pais": "02078cc6-f6c7-4475-aa54-60eab5a62e0f",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Are you sure that's the right activity for them?"
     },
     "863f6f73-8899-4009-b7db-50e268d5c96d": {
      "personaje": "e789dda4-aa70-4ef0-8458-6fd54faf25cf",
      "pais": "c9a86257-2df2-45b2-8f57-9e8ae561464a",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Hmm, I don't think they want to do that activity…"
     },
     "89f7b0be-2123-48cf-800f-0768595fd187": {
      "personaje": "a67bc5fe-c86d-4e5a-888d-43258acdde56",
      "pais": "639dbda2-0e42-4667-802a-042fbd1f8ec9",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Are you sure that's the right activity for them?"
     },
     "ed7b9b7f-fe33-4e29-8c55-734e71f97beb": {
      "personaje": "1565844d-9533-42ab-ac88-43842be0029c",
      "pais": "0c887d9d-f8dd-4778-8825-115531367824",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Hmm, I don't think they want to do that activity…"
     }
    }
   },
   "65060d03-4df0-4b1b-a058-f1331a8baa7f": {
    "palabras": {
     "a812d9d4-e75d-43c2-a8e3-5cab6f0d3c64": [
      5,
      7,
      9,
      7
     ],
     "47aaeb12-1cb2-487f-80be-f1b7f71ecbbe": [
      11,
      5,
      11,
      10
     ],
     "34e5cd2b-0e3f-41e7-8549-25f1062dabad": [
      2,
      1,
      2,
      6
     ],
     "03db2a73-d68e-4072-8d08-c0ea81d806a0": [
      3,
      0,
      9,
      6
     ],
     "d7ec3333-68e9-4d4f-a261-d21f3cb4e1a6": [
      3,
      4,
      9,
      10
     ],
     "18df57ea-4aa4-48ef-b201-54baee477769": [
      0,
      2,
      0,
      7
     ],
     "3ded77e6-ce94-47a1-863c-9fcb54e0f091": [
      1,
      2,
      1,
      10
     ]
    }
   },
   "db51fc5d-3247-4c0c-8508-33d977b9ddcf": {
    "opciones": {
     "07029809-583f-4cdc-a8cd-a97cd578468c": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: con 'it' se usa 'is' ('It's')."
     },
     "6aabc421-3b80-413f-aaed-a09fa81ad436": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "b25588ee-8b4d-4b5c-b6b8-a05d3eff6828": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: el turista pregunta dónde queda tu país, no cómo es un pueblo."
     }
    }
   },
   "ab45d9e6-6441-41d8-9ff9-d7a6c056a1a9": {
    "opciones": {
     "6476a69c-3c4a-4c95-a54e-c18e5c4d15b0": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: 'we speak' y 'Quechua is'."
     },
     "f8c876f6-df2f-4f16-aa98-82ed7dea97a5": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: habla de comida, no de idiomas."
     },
     "2f95bc3c-4dc7-4fea-8ff6-841426431456": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     }
    }
   },
   "3a007c76-95c9-4e30-ba0e-0bd75a7af2b8": {
    "opciones": {
     "3386551d-f8bd-4623-971a-3e40b2f1259a": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "ea122028-e587-44c0-a4c7-882dcc6fd8a3": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: 'there are' (plural) y 'Machu Picchu is'."
     },
     "d8ed594e-f317-4d90-9fed-a843e6044171": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: no menciona ninguna maravilla natural."
     }
    }
   },
   "006cc08e-68c4-4a54-b94a-15cabdac11ed": {
    "opciones": {
     "577a847f-9f0d-4490-b20c-b517cc1a5e0d": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: debe ser 'It's called' y 'It takes place'."
     },
     "e7ad9e26-16c0-4afe-98b6-a161a06a24b6": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "eab8f7bd-9381-41a9-8995-8cadfcbc1a62": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: el festival famoso de Cusco en junio es el Inti Raymi."
     }
    }
   },
   "05c9a36f-0dd4-49c8-aedc-742e9449476c": {
    "opciones": {
     "1c0d888f-b220-49bd-8097-164ca77da557": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: falta 'a' ('a tour guide') y con I se usa 'guide' y 'give'."
     },
     "3059a1ed-f923-4b6f-8ab4-c9078bfea0b0": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: tú eres el guía turístico, no un estudiante."
     },
     "b02a13b0-9ccb-47d5-811a-dea020066e8d": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     }
    }
   }
  }
 },
 "6": {
  "nivel": {
   "nivel_id": "123a378c-0328-4e2c-a105-9f115825fb49",
   "numero": 6,
   "titulo": "Machu Picchu",
   "descripcion": "En Machu Picchu, encuentra el chullo del turista, aprende vocabulario de comida en el restaurante y cierra la aventura contando el itinerario y tus favoritos.",
   "ejercicios": [
    {
     "ejercicio_id": "a71fe749-8af1-4d89-8d60-73fb3736fd93",
     "tipo": "BUSCAR_OBJETOS",
     "orden": 1,
     "enunciado": "Find the tourist's chullo: it is made of alpaca wool, it looks traditional and it has a red pom-pom.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Busca en el sendero el chullo de lana de alpaca, de aspecto tradicional y con pompón rojo.",
     "obligatorio": true,
     "contenido": {
      "actividad": "sendero_chullo",
      "escena": {
       "titulo": "Sendero de Machu Picchu",
       "fondo_recurso": "level-6/foggy-trail"
      },
      "senuelos": [
       {
        "nombre": "Chullo sin pompón rojo",
        "x": 0.12,
        "y": 0.58,
        "ancho": 0.1,
        "alto": 0.12,
        "mensaje_error": "That's not it. My chullo has a red pom-pom on top…",
        "recurso_visual": ""
       },
       {
        "nombre": "Chullo de algodón",
        "x": 0.74,
        "y": 0.5,
        "ancho": 0.1,
        "alto": 0.12,
        "mensaje_error": "No, this isn't mine. It's made of cotton, not alpaca wool.",
        "recurso_visual": ""
       },
       {
        "nombre": "Gorro moderno",
        "x": 0.3,
        "y": 0.34,
        "ancho": 0.1,
        "alto": 0.12,
        "mensaje_error": "That isn't my chullo. It doesn't look traditional, let's keep searching…",
        "recurso_visual": ""
       }
      ],
      "mensajes_error": [
       "That's not it. My chullo has a red pom-pom on top…",
       "No, this isn't mine. It's made of cotton, not alpaca wool.",
       "That isn't my chullo. It doesn't look traditional, let's keep searching…"
      ],
      "objetivo": {
       "x": 0.46,
       "y": 0.6,
       "ancho": 0.1,
       "alto": 0.12
      }
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Describir un objeto por material y aspecto (made of alpaca wool, traditional).",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": {
      "escena_recurso": "level-6/foggy-trail",
      "objetos": [
       {
        "objeto_id": "6a5751f4-33de-4149-bebe-13d05ed766d7",
        "nombre": "Chullo del turista",
        "pista": "Yes! That's my chullo! It's made of alpaca wool and it looks traditional! Thank you!",
        "recurso_visual": "",
        "orden": 1
       }
      ]
     }
    },
    {
     "ejercicio_id": "e786b86d-e5c0-4757-9baa-616eb32ad505",
     "tipo": "SOPA_DE_LETRAS",
     "orden": 2,
     "enunciado": "Find the food vocabulary mentioned by the travellers.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Encuentra en la sopa de letras el vocabulario de comida.",
     "obligatorio": true,
     "contenido": {
      "actividad": "comida_sopa",
      "etiquetas": {
       "ICECREAM": "ice cream",
       "BAKEDPOTATOES": "baked potatoes"
      }
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Vocabulario de comida y pedidos en un restaurante.",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": {
      "filas": 14,
      "columnas": 14,
      "matriz": [
       [
        "F",
        "P",
        "Q",
        "J",
        "O",
        "C",
        "O",
        "T",
        "W",
        "N",
        "A",
        "U",
        "S",
        "Q"
       ],
       [
        "Y",
        "W",
        "M",
        "Y",
        "Q",
        "J",
        "F",
        "Q",
        "R",
        "G",
        "D",
        "P",
        "W",
        "B"
       ],
       [
        "R",
        "H",
        "U",
        "A",
        "L",
        "P",
        "R",
        "W",
        "S",
        "R",
        "L",
        "Y",
        "X",
        "A"
       ],
       [
        "K",
        "U",
        "I",
        "Y",
        "E",
        "I",
        "E",
        "S",
        "W",
        "I",
        "T",
        "H",
        "J",
        "K"
       ],
       [
        "T",
        "N",
        "S",
        "C",
        "K",
        "N",
        "S",
        "R",
        "Y",
        "L",
        "X",
        "F",
        "Z",
        "E"
       ],
       [
        "Z",
        "P",
        "H",
        "L",
        "E",
        "I",
        "H",
        "D",
        "C",
        "L",
        "Q",
        "O",
        "J",
        "D"
       ],
       [
        "F",
        "Q",
        "W",
        "C",
        "P",
        "C",
        "Y",
        "E",
        "H",
        "E",
        "W",
        "U",
        "N",
        "P"
       ],
       [
        "B",
        "H",
        "O",
        "B",
        "A",
        "S",
        "R",
        "X",
        "E",
        "D",
        "S",
        "A",
        "I",
        "O"
       ],
       [
        "E",
        "V",
        "E",
        "A",
        "X",
        "P",
        "H",
        "E",
        "V",
        "Z",
        "W",
        "N",
        "K",
        "T"
       ],
       [
        "C",
        "Y",
        "J",
        "T",
        "Y",
        "I",
        "G",
        "O",
        "A",
        "G",
        "U",
        "J",
        "C",
        "A"
       ],
       [
        "E",
        "T",
        "G",
        "D",
        "P",
        "C",
        "M",
        "J",
        "C",
        "M",
        "M",
        "A",
        "U",
        "T"
       ],
       [
        "O",
        "A",
        "B",
        "G",
        "Z",
        "Y",
        "K",
        "S",
        "F",
        "S",
        "Z",
        "U",
        "A",
        "O"
       ],
       [
        "W",
        "H",
        "S",
        "W",
        "E",
        "E",
        "T",
        "T",
        "D",
        "S",
        "A",
        "Q",
        "D",
        "E"
       ],
       [
        "G",
        "D",
        "T",
        "B",
        "C",
        "F",
        "E",
        "P",
        "G",
        "W",
        "B",
        "B",
        "F",
        "S"
       ]
      ],
      "palabras": [
       {
        "palabra_id": "8ba7b974-3ffb-4a5e-a703-1bb730d1d21e",
        "palabra": "GRILLED",
        "traduccion": "A la parrilla",
        "pista": "Leo pide atún ... (grilled tuna).",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "palabra_id": "0716afa8-4723-447b-9c11-89c0d335f8f0",
        "palabra": "SPICY",
        "traduccion": "Picante",
        "pista": "Emma pide una sopa ... .",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "palabra_id": "c0f9a1a9-94f3-4765-92fc-389893722a87",
        "palabra": "FRESH",
        "traduccion": "Fresco",
        "pista": "Daniel pregunta si el pescado es ... .",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "palabra_id": "36ae50f7-1c09-4ba2-8d71-2c893075ea27",
        "palabra": "SWEET",
        "traduccion": "Dulce",
        "pista": "Sophie pide un postre ... .",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "palabra_id": "6c89f382-1fc6-4f51-9208-e2f0a0ab5ea1",
        "palabra": "ICECREAM",
        "traduccion": "Helado",
        "pista": "Postre dulce y frío.",
        "recurso_visual": "",
        "orden": 5
       },
       {
        "palabra_id": "4677329b-b5be-4661-8444-41fee7957283",
        "palabra": "BAKEDPOTATOES",
        "traduccion": "Papas al horno",
        "pista": "Mateo pide el plato típico con ... .",
        "recurso_visual": "",
        "orden": 6
       }
      ]
     },
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "d4294317-ebe1-43f0-aff1-3491ccdc0916",
     "tipo": "UNIR_CON_LINEAS",
     "orden": 3,
     "enunciado": "Match each traveller with the right dish.",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Une a cada viajero con el plato correcto.",
     "obligatorio": true,
     "contenido": {
      "actividad": "viajeros_platos",
      "etiqueta_izquierda": "Viajero",
      "etiqueta_derecha": "Plato",
      "tipo_derecha": "imagen"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "Relacionar descripciones de comida con platos.",
     "introduccion_recurso_visual": "",
     "opciones": [],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": {
      "mezclar_elementos": true,
      "enunciados": [
       {
        "enunciado_union_id": "2e9e19e9-039f-42ae-a990-85ee335cb402",
        "texto": "I'm hungry! I want something grilled.",
        "audio": null,
        "orden": 1
       },
       {
        "enunciado_union_id": "abfdcad4-003c-478a-81cf-f86e1a0841dc",
        "texto": "I love hot and spicy food!",
        "audio": null,
        "orden": 2
       },
       {
        "enunciado_union_id": "af9e1501-7ed7-4da0-8f58-ab6a0ffaf501",
        "texto": "I want something fresh from the lake.",
        "audio": null,
        "orden": 3
       },
       {
        "enunciado_union_id": "5b50f26b-a50b-44da-bfe2-3494d1d15096",
        "texto": "I want something sweet and cold.",
        "audio": null,
        "orden": 4
       },
       {
        "enunciado_union_id": "c05d25b3-1a2b-4ee9-bb8d-9e6538700658",
        "texto": "I want a typical dish with potatoes.",
        "audio": null,
        "orden": 5
       }
      ],
      "elementos": [
       {
        "elemento_id": "fc97e209-3a90-4541-82dd-c23b9e78320f",
        "categoria": "PAIS",
        "contenido": "Grilled tuna",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "elemento_id": "648d568c-aaab-4956-a65f-a4a4e63f71d0",
        "categoria": "PAIS",
        "contenido": "Spicy soup",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "elemento_id": "b66e8440-c091-4b36-a547-488d9a5e9dfd",
        "categoria": "PAIS",
        "contenido": "Fresh fish",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "elemento_id": "81e4e480-1a50-419b-8a9b-1e9d52d1e200",
        "categoria": "PAIS",
        "contenido": "Ice cream",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "elemento_id": "2afbcdc0-0201-47f2-ab03-2851838290f7",
        "categoria": "PAIS",
        "contenido": "Baked potatoes",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 5
       },
       {
        "elemento_id": "5837f2f8-72d6-4869-89f2-94b520fd9d9f",
        "categoria": "PERSONAJE",
        "contenido": "Leo",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 1
       },
       {
        "elemento_id": "7ec4432e-81a5-4ebc-8046-12057dffff4d",
        "categoria": "PERSONAJE",
        "contenido": "Emma",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 2
       },
       {
        "elemento_id": "bb01ee5e-68c9-4e4a-9cd9-ab03bb06e1b3",
        "categoria": "PERSONAJE",
        "contenido": "Daniel",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 3
       },
       {
        "elemento_id": "c9207c93-ae96-439a-a94e-17c23594a182",
        "categoria": "PERSONAJE",
        "contenido": "Sophie",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 4
       },
       {
        "elemento_id": "68585942-989c-4564-bc1f-476507f52148",
        "categoria": "PERSONAJE",
        "contenido": "Mateo",
        "traduccion": "",
        "recurso_visual": "",
        "orden": 5
       }
      ]
     },
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "58d9b5c8-7295-4fc7-8756-052d4dbd29b6",
     "tipo": "SELECCION",
     "orden": 4,
     "enunciado": "What are we visiting first?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What are we visiting first?",
     "obligatorio": true,
     "contenido": {
      "actividad": "ciudadela_speaking",
      "viajero": "Turista",
      "pregunta": "What are we visiting first?",
      "indicacion": "Parte 1 - Itinerario: cuenta cuál es la primera visita.",
      "parte": 1,
      "pregunta_es": "¿Qué vamos a visitar primero?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "22e98866-dc4a-42b3-883a-0f08bd4b2b93",
       "texto": "First, we're visiting the ruins of the old palace.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "e0751b13-6c9a-468d-af51-e8e3d6643676",
       "texto": "First, we visiting the ruins of the old palace.",
       "explicacion_es": "Tiene un error gramatical: falta el verbo 'are': 'we're visiting'."
      },
      {
       "opcion_id": "ec36783d-0031-4b81-b48d-057677dfcdd6",
       "texto": "The van will pick you up at six o'clock.",
       "explicacion_es": "No responde a lo que pregunta el turista: habla de la hora de recogida, no de la primera visita."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "8876cb6e-3727-4bfe-ae7b-5b2f5b3d883e",
     "tipo": "SELECCION",
     "orden": 5,
     "enunciado": "What else does the tour include?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What else does the tour include?",
     "obligatorio": true,
     "contenido": {
      "actividad": "ciudadela_speaking",
      "viajero": "Turista",
      "pregunta": "What else does the tour include?",
      "indicacion": "Parte 1 - Itinerario: explica qué incluye el tour.",
      "parte": 1,
      "pregunta_es": "¿Qué más incluye el tour?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "5d15c66a-2535-4f0c-be28-eb4d0d14fc77",
       "texto": "The tour is include lunch and a visit to the craft market.",
       "explicacion_es": "Tiene un error gramatical: se dice 'The tour includes', sin 'is'."
      },
      {
       "opcion_id": "f06774b2-94b0-4728-b87d-8c583fd6a11d",
       "texto": "The tour includes lunch and a visit to the craft market.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "d08c736c-be09-47e4-9009-afe3b1aa1f7b",
       "texto": "It's very sunny in Machu Picchu today.",
       "explicacion_es": "No responde a lo que pregunta el turista: habla del clima, no de lo que incluye el tour."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "0985f4e7-e765-48fb-a5f8-3075e92e24c4",
     "tipo": "SELECCION",
     "orden": 6,
     "enunciado": "What time will the van pick us up?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What time will the van pick us up?",
     "obligatorio": true,
     "contenido": {
      "actividad": "ciudadela_speaking",
      "viajero": "Turista",
      "pregunta": "What time will the van pick us up?",
      "indicacion": "Parte 1 - Itinerario: di a qué hora los recogerán.",
      "parte": 1,
      "pregunta_es": "¿A qué hora nos recogerá la camioneta?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "57850068-f008-4eba-b3fc-98302ccf8b52",
       "texto": "The van will picks you up at six o'clock.",
       "explicacion_es": "Tiene un error gramatical: después de 'will' el verbo va sin 's': 'will pick'."
      },
      {
       "opcion_id": "6aefb835-4f33-41ed-8a5a-b936b74c51b8",
       "texto": "The van will pick you up in the city centre.",
       "explicacion_es": "No responde a lo que pregunta el turista: 'What time' pregunta la hora, no el lugar."
      },
      {
       "opcion_id": "bbfbd823-8816-4895-b36e-f0d1114ca233",
       "texto": "The van will pick you up at six o'clock.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "2e6bd932-6e5b-46e6-b8b3-16f3dd2d5e98",
     "tipo": "SELECCION",
     "orden": 7,
     "enunciado": "What kind of tour is this?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What kind of tour is this?",
     "obligatorio": true,
     "contenido": {
      "actividad": "ciudadela_speaking",
      "viajero": "Turista",
      "pregunta": "What kind of tour is this?",
      "indicacion": "Parte 1 - Itinerario: describe la duración del tour.",
      "parte": 1,
      "pregunta_es": "¿Qué tipo de tour es este?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "e0c79574-901e-429b-96fd-06e5020d8dad",
       "texto": "It's a full-day sightseeing tour.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "dcb7331d-71b5-4c25-b8a8-53dd3b9a2e7b",
       "texto": "It's a sightseeing full-day tours.",
       "explicacion_es": "Tiene un error gramatical: el orden correcto es 'a full-day sightseeing tour' (singular)."
      },
      {
       "opcion_id": "85928669-25b3-4bce-9522-9e1efa52dc5a",
       "texto": "It's six o'clock in the morning.",
       "explicacion_es": "No responde a lo que pregunta el turista: 'What kind' pregunta el tipo de tour, no la hora."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "9585811f-00bc-41a8-a4da-521cc089daf0",
     "tipo": "SELECCION",
     "orden": 8,
     "enunciado": "Is everything included in the price?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: Is everything included in the price?",
     "obligatorio": true,
     "contenido": {
      "actividad": "ciudadela_speaking",
      "viajero": "Turista",
      "pregunta": "Is everything included in the price?",
      "indicacion": "Parte 1 - Itinerario: aclara qué está incluido y qué no.",
      "parte": 1,
      "pregunta_es": "¿Todo está incluido en el precio?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "343484fa-738a-49e7-ad36-47acc8789a6a",
       "texto": "Breakfast is include, but the tip not included.",
       "explicacion_es": "Tiene un error gramatical: 'is included' y 'the tip is not included'."
      },
      {
       "opcion_id": "6970f3db-7141-49e1-bf04-0e33da1c4f42",
       "texto": "Breakfast is included, but the tip is not included.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "d42af318-6075-488d-adb5-1a44fe8a86b5",
       "texto": "It's a full-day sightseeing tour.",
       "explicacion_es": "No responde a lo que pregunta el turista: describe el tour pero no dice qué está incluido."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "f004b4d6-efdd-48ee-b04a-4f24b81661bf",
     "tipo": "SELECCION",
     "orden": 9,
     "enunciado": "What's your favourite season in Peru, and why?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What's your favourite season in Peru, and why?",
     "obligatorio": true,
     "contenido": {
      "actividad": "ciudadela_speaking",
      "viajero": "Turista",
      "pregunta": "What's your favourite season in Peru, and why?",
      "indicacion": "Parte 2 - Favoritos: cuenta cuál es tu estación favorita y por qué.",
      "parte": 2,
      "pregunta_es": "¿Cuál es tu estación favorita en Perú y por qué?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "fcf052e9-3881-478d-aee0-582db345f1ab",
       "texto": "My favourite season is autumn because it sunny and the sky clear.",
       "explicacion_es": "Tiene un error gramatical: faltan los verbos 'is': 'it's sunny' y 'the sky is clear'."
      },
      {
       "opcion_id": "c1aa8ace-3f92-4062-b4ab-212439b06aa2",
       "texto": "My favourite food is ceviche because it's fresh.",
       "explicacion_es": "No responde a lo que pregunta el turista: habla de comida, no de estaciones."
      },
      {
       "opcion_id": "00195ce7-75ad-4e03-9906-0fd3b2c431cb",
       "texto": "My favourite season is autumn because it's sunny and the sky is clear.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "4363fd36-8d59-4ec7-b5a9-9dfb73c417da",
     "tipo": "SELECCION",
     "orden": 10,
     "enunciado": "What do people usually do on sunny days?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What do people usually do on sunny days?",
     "obligatorio": true,
     "contenido": {
      "actividad": "ciudadela_speaking",
      "viajero": "Turista",
      "pregunta": "What do people usually do on sunny days?",
      "indicacion": "Parte 2 - Favoritos: cuenta qué hace la gente en días soleados.",
      "parte": 2,
      "pregunta_es": "¿Qué suele hacer la gente en días soleados?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "1871dbbb-a426-4081-8c48-c71ab41abf75",
       "texto": "People usually have a picnic by the river on sunny days.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "5716d373-07c6-4ede-9478-c285b395a262",
       "texto": "People usually has a picnic by the river on sunny days.",
       "explicacion_es": "Tiene un error gramatical: 'people' es plural: 'have'."
      },
      {
       "opcion_id": "900a8e03-8970-4502-9d39-353951c4f6ca",
       "texto": "It's sunny and the sky is clear today.",
       "explicacion_es": "No responde a lo que pregunta el turista: describe el clima, no lo que hace la gente."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "10399591-ec0f-4691-a5cc-0c8c2de0b37f",
     "tipo": "SELECCION",
     "orden": 11,
     "enunciado": "What's your favourite place in Peru?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What's your favourite place in Peru?",
     "obligatorio": true,
     "contenido": {
      "actividad": "ciudadela_speaking",
      "viajero": "Turista",
      "pregunta": "What's your favourite place in Peru?",
      "indicacion": "Parte 2 - Favoritos: di cuál es tu lugar favorito.",
      "parte": 2,
      "pregunta_es": "¿Cuál es tu lugar favorito en Perú?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "e4e4f76c-e412-40c8-ab69-626324b30214",
       "texto": "My favourite place are Machu Picchu. It's one of the highest and most peaceful place in Peru.",
       "explicacion_es": "Tiene un error gramatical: 'place is' y 'places' en plural después de 'one of'."
      },
      {
       "opcion_id": "fcb7f303-dabc-4914-a3a2-72962d1c28ba",
       "texto": "My favourite place is Machu Picchu. It's one of the highest and most peaceful places in Peru.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "9f9c76bd-5ba7-4d71-9a97-b6ab22f63ba7",
       "texto": "My favourite season is autumn because it's sunny.",
       "explicacion_es": "No responde a lo que pregunta el turista: habla de estaciones, no de lugares."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "da0424f3-df8b-4d5a-a8bb-f78b26e2f47f",
     "tipo": "SELECCION",
     "orden": 12,
     "enunciado": "What happens on special occasions?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: What happens on special occasions?",
     "obligatorio": true,
     "contenido": {
      "actividad": "ciudadela_speaking",
      "viajero": "Turista",
      "pregunta": "What happens on special occasions?",
      "indicacion": "Parte 2 - Favoritos: cuenta qué pasa en ocasiones especiales.",
      "parte": 2,
      "pregunta_es": "¿Qué pasa en ocasiones especiales?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "3d5ef76f-cec2-4d4a-a7da-75eb0af478a9",
       "texto": "On special occasions, there is fireworks at twelve o'clock.",
       "explicacion_es": "Tiene un error gramatical: 'fireworks' es plural: 'there are fireworks'."
      },
      {
       "opcion_id": "54165950-8a87-466c-8566-6efd608958c3",
       "texto": "I work as a tourist guide in Cusco.",
       "explicacion_es": "No responde a lo que pregunta el turista: habla de tu trabajo, no de las ocasiones especiales."
      },
      {
       "opcion_id": "9e526fc5-52c8-48b8-8fac-0049baab672b",
       "texto": "On special occasions, there are fireworks at twelve o'clock.",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    },
    {
     "ejercicio_id": "f940e7bb-c59a-4d74-9bf0-998939932fa0",
     "tipo": "SELECCION",
     "orden": 13,
     "enunciado": "And what do you do for a living?",
     "frases_objetivo": [],
     "recompensa_soles": 10,
     "instruccion": "Escucha al turista y elige la respuesta correcta como guía: And what do you do for a living?",
     "obligatorio": true,
     "contenido": {
      "actividad": "ciudadela_speaking",
      "viajero": "Turista",
      "pregunta": "And what do you do for a living?",
      "indicacion": "Parte 2 - Favoritos: di a qué te dedicas.",
      "parte": 2,
      "pregunta_es": "¿Y a qué te dedicas?"
     },
     "idioma": "en",
     "introduccion_titulo": "",
     "introduccion_contenido": "",
     "objetivo_aprendizaje": "",
     "introduccion_recurso_visual": "",
     "opciones": [
      {
       "opcion_id": "bb7f0de5-2950-4bf3-b336-f77b56080868",
       "texto": "I work as a tourist guide, and I love my job!",
       "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
      },
      {
       "opcion_id": "1eb9173b-e620-4f97-beab-26a409735abf",
       "texto": "I works as a tourist guide, and I loves my job!",
       "explicacion_es": "Tiene un error gramatical: con I se usa 'work' y 'love'."
      },
      {
       "opcion_id": "33705825-e2d5-4123-b75f-29a8de678374",
       "texto": "My favourite place is Machu Picchu.",
       "explicacion_es": "No responde a lo que pregunta el turista: habla de tu lugar favorito, no de tu trabajo."
      }
     ],
     "audios": [],
     "sopa_letras": null,
     "unir_lineas": null,
     "busqueda_objetos": null
    }
   ]
  },
  "claves": {
   "a71fe749-8af1-4d89-8d60-73fb3736fd93": {
    "objetos": {
     "6a5751f4-33de-4149-bebe-13d05ed766d7": {
      "x": 0.46,
      "y": 0.6,
      "ancho": 0.1,
      "alto": 0.12,
      "pista": "Yes! That's my chullo! It's made of alpaca wool and it looks traditional! Thank you!"
     }
    }
   },
   "e786b86d-e5c0-4757-9baa-616eb32ad505": {
    "palabras": {
     "8ba7b974-3ffb-4a5e-a703-1bb730d1d21e": [
      1,
      9,
      7,
      9
     ],
     "0716afa8-4723-447b-9c11-89c0d335f8f0": [
      7,
      5,
      11,
      5
     ],
     "c0f9a1a9-94f3-4765-92fc-389893722a87": [
      1,
      6,
      5,
      6
     ],
     "36ae50f7-1c09-4ba2-8d71-2c893075ea27": [
      12,
      2,
      12,
      6
     ],
     "6c89f382-1fc6-4f51-9208-e2f0a0ab5ea1": [
      3,
      2,
      10,
      9
     ],
     "4677329b-b5be-4661-8444-41fee7957283": [
      1,
      13,
      13,
      13
     ]
    }
   },
   "d4294317-ebe1-43f0-aff1-3491ccdc0916": {
    "enunciados": {
     "2e9e19e9-039f-42ae-a990-85ee335cb402": {
      "personaje": "5837f2f8-72d6-4869-89f2-94b520fd9d9f",
      "pais": "fc97e209-3a90-4541-82dd-c23b9e78320f",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Hmm, that's not the right dish for them. Let's try again."
     },
     "abfdcad4-003c-478a-81cf-f86e1a0841dc": {
      "personaje": "7ec4432e-81a5-4ebc-8046-12057dffff4d",
      "pais": "648d568c-aaab-4956-a65f-a4a4e63f71d0",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "That doesn't match their order. Think again!"
     },
     "af9e1501-7ed7-4da0-8f58-ab6a0ffaf501": {
      "personaje": "bb01ee5e-68c9-4e4a-9cd9-ab03bb06e1b3",
      "pais": "b66e8440-c091-4b36-a547-488d9a5e9dfd",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Hmm, that's not the right dish for them. Let's try again."
     },
     "5b50f26b-a50b-44da-bfe2-3494d1d15096": {
      "personaje": "c9207c93-ae96-439a-a94e-17c23594a182",
      "pais": "81e4e480-1a50-419b-8a9b-1e9d52d1e200",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "That doesn't match their order. Think again!"
     },
     "c05d25b3-1a2b-4ee9-bb8d-9e6538700658": {
      "personaje": "68585942-989c-4564-bc1f-476507f52148",
      "pais": "2afbcdc0-0201-47f2-ab03-2851838290f7",
      "ocupacion": null,
      "lugar": null,
      "explicacion_es": "Hmm, that's not the right dish for them. Let's try again."
     }
    }
   },
   "58d9b5c8-7295-4fc7-8756-052d4dbd29b6": {
    "opciones": {
     "22e98866-dc4a-42b3-883a-0f08bd4b2b93": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "e0751b13-6c9a-468d-af51-e8e3d6643676": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: falta el verbo 'are': 'we're visiting'."
     },
     "ec36783d-0031-4b81-b48d-057677dfcdd6": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: habla de la hora de recogida, no de la primera visita."
     }
    }
   },
   "8876cb6e-3727-4bfe-ae7b-5b2f5b3d883e": {
    "opciones": {
     "5d15c66a-2535-4f0c-be28-eb4d0d14fc77": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: se dice 'The tour includes', sin 'is'."
     },
     "f06774b2-94b0-4728-b87d-8c583fd6a11d": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "d08c736c-be09-47e4-9009-afe3b1aa1f7b": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: habla del clima, no de lo que incluye el tour."
     }
    }
   },
   "0985f4e7-e765-48fb-a5f8-3075e92e24c4": {
    "opciones": {
     "57850068-f008-4eba-b3fc-98302ccf8b52": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: después de 'will' el verbo va sin 's': 'will pick'."
     },
     "6aefb835-4f33-41ed-8a5a-b936b74c51b8": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: 'What time' pregunta la hora, no el lugar."
     },
     "bbfbd823-8816-4895-b36e-f0d1114ca233": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     }
    }
   },
   "2e6bd932-6e5b-46e6-b8b3-16f3dd2d5e98": {
    "opciones": {
     "e0c79574-901e-429b-96fd-06e5020d8dad": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "dcb7331d-71b5-4c25-b8a8-53dd3b9a2e7b": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: el orden correcto es 'a full-day sightseeing tour' (singular)."
     },
     "85928669-25b3-4bce-9522-9e1efa52dc5a": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: 'What kind' pregunta el tipo de tour, no la hora."
     }
    }
   },
   "9585811f-00bc-41a8-a4da-521cc089daf0": {
    "opciones": {
     "343484fa-738a-49e7-ad36-47acc8789a6a": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: 'is included' y 'the tip is not included'."
     },
     "6970f3db-7141-49e1-bf04-0e33da1c4f42": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "d42af318-6075-488d-adb5-1a44fe8a86b5": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: describe el tour pero no dice qué está incluido."
     }
    }
   },
   "f004b4d6-efdd-48ee-b04a-4f24b81661bf": {
    "opciones": {
     "fcf052e9-3881-478d-aee0-582db345f1ab": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: faltan los verbos 'is': 'it's sunny' y 'the sky is clear'."
     },
     "c1aa8ace-3f92-4062-b4ab-212439b06aa2": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: habla de comida, no de estaciones."
     },
     "00195ce7-75ad-4e03-9906-0fd3b2c431cb": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     }
    }
   },
   "4363fd36-8d59-4ec7-b5a9-9dfb73c417da": {
    "opciones": {
     "1871dbbb-a426-4081-8c48-c71ab41abf75": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "5716d373-07c6-4ede-9478-c285b395a262": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: 'people' es plural: 'have'."
     },
     "900a8e03-8970-4502-9d39-353951c4f6ca": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: describe el clima, no lo que hace la gente."
     }
    }
   },
   "10399591-ec0f-4691-a5cc-0c8c2de0b37f": {
    "opciones": {
     "e4e4f76c-e412-40c8-ab69-626324b30214": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: 'place is' y 'places' en plural después de 'one of'."
     },
     "fcb7f303-dabc-4914-a3a2-72962d1c28ba": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "9f9c76bd-5ba7-4d71-9a97-b6ab22f63ba7": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: habla de estaciones, no de lugares."
     }
    }
   },
   "da0424f3-df8b-4d5a-a8bb-f78b26e2f47f": {
    "opciones": {
     "3d5ef76f-cec2-4d4a-a7da-75eb0af478a9": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: 'fireworks' es plural: 'there are fireworks'."
     },
     "54165950-8a87-466c-8566-6efd608958c3": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: habla de tu trabajo, no de las ocasiones especiales."
     },
     "9e526fc5-52c8-48b8-8fac-0049baab672b": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     }
    }
   },
   "f940e7bb-c59a-4d74-9bf0-998939932fa0": {
    "opciones": {
     "bb7f0de5-2950-4bf3-b336-f77b56080868": {
      "es_correcta": true,
      "explicacion_es": "¡Correcto! Es la respuesta natural y bien formada a la pregunta del turista."
     },
     "1eb9173b-e620-4f97-beab-26a409735abf": {
      "es_correcta": false,
      "explicacion_es": "Tiene un error gramatical: con I se usa 'work' y 'love'."
     },
     "33705825-e2d5-4123-b75f-29a8de678374": {
      "es_correcta": false,
      "explicacion_es": "No responde a lo que pregunta el turista: habla de tu lugar favorito, no de tu trabajo."
     }
    }
   }
  }
 }
};
