import { HubDialogueBlock, LevelHubScript, hubLine as L } from './level-hub-flow';

/**
 * Nivel 5 - "Inti Raymi en Cusco". Diálogos tomados del guion (en inglés, tal cual).
 * Etapas de escena: main_square -> tourism_office -> exhibition -> main_square.
 */
const block = (stage: string, lines: ReturnType<typeof L>[], finishLabel?: string): HubDialogueBlock => ({
  stage,
  lines,
  finishLabel,
});

export const levelFiveScript: LevelHubScript = {
  level: 5,
  order: ['search', 'matching', 'word_search', 'speaking'],
  completeLabel: 'Finalizar Nivel 5 ✔',
  searchWrongTitle: '¡Ese no es su folleto!',
  searchWrongTip: 'Busca un folleto sobre el Inti Raymi, con trajes coloridos en la portada y un dibujo del sol.',
  incorrectResponses: [
    'That\'s not my brochure. Mine is about Inti Raymi.',
    'This brochure doesn\'t have colourful costumes on the cover. Mine does.',
    'No, this isn\'t it. My brochure has a picture of the sun, let\'s keep looking…',
  ],
  activities: {
    search: {
      intro: [
        block('main_square', [
          L('Turista', 'We\'re finally in Cusco! There\'s a parade in the main square. It\'s Inti Raymi, a well-known event!'),
          L('Turista', 'Oh no… I can\'t find my brochure!'),
          L('Turista', 'Could you help me find it? It\'s about Inti Raymi, it has colourful costumes on the cover and a picture of the sun.'),
        ], 'Buscar el folleto ▶'),
      ],
      completed: [
        block('main_square', [
          L('Turista', 'Yes! This is my brochure: Inti Raymi, colourful costumes and the sun! Thank you!'),
          L('Turista', 'Now I can read about the festival. Let\'s ask a tourism consultant what we can do in Cusco!'),
        ]),
      ],
      success: {
        title: '¡BIEN HECHO! • Folleto encontrado',
        message: '¡Encontraste el folleto del Inti Raymi en la plaza principal de Cusco!',
        englishPhrase: 'Yes! This is my brochure!',
        tip: 'Ahora ve a la oficina de turismo para elegir actividades en Cusco.',
      },
    },
    matching: {
      intro: [
        block('tourism_office', [
          L('Consultora', 'Welcome! I\'m a tourism consultant. Would you like to know about the city first?'),
          L('Turista', 'Let\'s help them choose the right activity.'),
        ], 'Escuchar a los viajeros ▶'),
        block('tourism_office', [
          L('Leo', 'I want to travel down a river in an inflatable boat.'),
          L('Emma', 'I like long walks in the mountains.'),
          L('Daniel', 'I want to see a performance with music and colourful costumes.'),
          L('Sophie', 'I love animals. I\'d like to travel on horseback.'),
          L('Mateo', 'I\'m adventurous! I want to travel along a suspended cable!'),
        ], 'Unir viajeros y actividades ▶'),
      ],
      completed: [
        block('tourism_office', [L('Turista', 'Perfect! Now everybody has a great activity in Cusco.')]),
      ],
      success: {
        title: '¡EXCELENTE TRABAJO! • Actividades en Cusco',
        message: '¡Relacionaste a cada viajero con la actividad que le gusta!',
        englishPhrase: 'Go rafting, go hiking, attend a show, go on a horse ride, do a zip line.',
        tip: 'Ahora visita la exposición de animales típicos del Perú.',
      },
    },
    word_search: {
      intro: [
        block('exhibition', [
          L('Turista', 'Look! There\'s an exhibition about typical animals of Peru!'),
          L('Turista', 'I love animals! Tell me about the animals you can see.'),
        ], 'Escuchar a los viajeros ▶'),
        block('exhibition', [
          L('Leo', 'Look! The llama and the alpaca have got a lot of wool.'),
          L('Emma', 'The vicuña lives in the Andes. It\'s a wild animal.'),
          L('Daniel', 'Pelicans catch fish with their large beaks, and sea lions can be seen near the coast.'),
          L('Sophie', 'The toucan is a bird from tropical regions. It has got a very colourful beak!'),
          L('Mateo', 'The guinea pig doesn\'t have a tail. In Peru, it\'s also known as cuy!'),
        ], 'Ir a la sopa de letras ▶'),
      ],
      completed: [
        block('exhibition', [
          L('Turista', 'Peru has so many typical animals! They live on the coast, in the highlands and in the jungle.'),
        ]),
      ],
      success: {
        title: '¡BIEN HECHO! • Sopa de letras completada',
        message: '¡Encontraste todos los animales típicos del Perú!',
        englishPhrase: 'Llama, alpaca, vicuña, pelican, sea lion, toucan, guinea pig.',
        tip: 'Ahora cuéntale al grupo sobre tu país en Speaking.',
      },
    },
    speaking: {
      intro: [
        block('main_square', [
          L('Turista', 'Everybody here is from a different country, and they want to know about Peru!'),
          L('Turista', 'Could you tell them about your country?'),
        ], 'Comenzar turnos ▶'),
      ],
      completed: [
        block('main_square', [
          L('Turista', 'Thanks to you, we know so much about Peru!'),
          L('Leo', 'Let\'s take part in the parade now!'),
          L('Turista', 'Tomorrow morning, Machu Picchu is waiting for us!'),
        ]),
      ],
      success: {
        title: '¡MUY BIEN! • Speaking completado',
        message: '¡Respondiste a todas las preguntas sobre tu país!',
        tip: 'Has completado el Nivel 5.',
      },
    },
  },
};
