import { HubDialogueBlock, LevelHubScript, hubLine as L } from './level-hub-flow';

/**
 * Nivel 6 - "Machu Picchu". Diálogos tomados del guion (en inglés, tal cual).
 * Etapas de escena: trail -> restaurant -> citadel.
 * El diálogo de transición entre la parte 1 (itinerario) y la parte 2 (favoritos) del Speaking
 * vive en el propio componente de Speaking (fase "intermission").
 */
const block = (stage: string, lines: ReturnType<typeof L>[], finishLabel?: string): HubDialogueBlock => ({
  stage,
  lines,
  finishLabel,
});

export const levelSixIntermissionLines = [
  L('Turista', 'Thank you, I\'m so excited!'),
  L('Turista', 'This trip is unforgettable. Tell me, what\'s your favourite season in Peru, and why?'),
];

export const levelSixScript: LevelHubScript = {
  level: 6,
  order: ['search', 'word_search', 'matching', 'speaking'],
  completeLabel: 'Finalizar la aventura ✔',
  searchWrongTitle: '¡Ese no es su chullo!',
  searchWrongTip: 'Busca un chullo tradicional de lana de alpaca con un pompón rojo.',
  incorrectResponses: [
    'That\'s not it. My chullo has a red pom-pom on top…',
    'No, this isn\'t mine. It\'s made of cotton, not alpaca wool.',
    'That isn\'t my chullo. It doesn\'t look traditional, let\'s keep searching…',
  ],
  activities: {
    search: {
      intro: [
        block('trail', [
          L('Turista', 'Finally! There you are! I\'m lost, it\'s so foggy and cloudy today!'),
          L('Turista', 'I\'m looking for a souvenir for my family, but I can\'t find it. It\'s very windy here!'),
          L('Turista', 'It\'s a chullo. It\'s made of alpaca wool, it looks traditional and it has a red pom-pom. Could you help me find it?'),
        ], 'Buscar el chullo ▶'),
      ],
      completed: [
        block('trail', [
          L('Turista', 'Yes! That\'s my chullo! It\'s made of alpaca wool and it looks traditional! Thank you!'),
          L('Turista', 'Let\'s go to a restaurant. My friends are waiting for us there.'),
        ]),
      ],
      success: {
        title: '¡BIEN HECHO! • Chullo encontrado',
        message: '¡Encontraste el chullo de lana de alpaca del turista en el sendero de Machu Picchu!',
        englishPhrase: 'Yes! That\'s my chullo!',
        tip: 'Ahora acompaña al turista al restaurante para reunirte con el grupo.',
      },
    },
    word_search: {
      intro: [
        block('restaurant', [
          L('Mesera', 'Welcome to our restaurant! It\'s rainy and cold today, so our typical dishes are very popular.'),
          L('Mesera', 'Can I take your order?'),
        ], 'Escuchar los pedidos ▶'),
        block('restaurant', [
          L('Leo', 'I\'ll have the grilled tuna, please.'),
          L('Emma', 'I\'ll have a spicy soup, please.'),
          L('Daniel', 'I\'ll have the fish. Is it fresh?'),
          L('Sophie', 'I\'ll have a sweet dessert: ice cream, please.'),
          L('Mateo', 'I\'ll have the typical dish. It\'s served with baked potatoes, right?'),
        ], 'Ir a la sopa de letras ▶'),
      ],
      completed: [
        block('restaurant', [L('Mesera', 'Perfect! I\'ll bring your food in a moment.')]),
      ],
      success: {
        title: '¡BIEN HECHO! • Sopa de letras completada',
        message: '¡Encontraste todo el vocabulario de comida del pedido!',
        englishPhrase: 'Grilled, spicy, fresh, sweet, ice cream, baked potatoes.',
        tip: 'Ahora relaciona a cada viajero con el plato correcto.',
      },
    },
    matching: {
      intro: [
        block('restaurant', [
          L('Mesera', 'Let\'s look at the menu together. Everything is fresh today!'),
        ], 'Escuchar a los viajeros ▶'),
        block('restaurant', [
          L('Leo', 'I\'m hungry! I want something grilled.'),
          L('Emma', 'I love hot and spicy food!'),
          L('Daniel', 'I want something fresh from the lake.'),
          L('Sophie', 'I want something sweet and cold.'),
          L('Mateo', 'I want a typical dish with potatoes.'),
        ], 'Unir viajeros y platos ▶'),
      ],
      completed: [
        block('restaurant', [L('Mesera', 'Wonderful! Everyone has the right dish. Enjoy your meal!')]),
      ],
      success: {
        title: '¡EXCELENTE TRABAJO! • Platos del menú',
        message: '¡Relacionaste a cada viajero con el plato correcto!',
        englishPhrase: 'Grilled tuna, spicy soup, fresh fish, ice cream, baked potatoes.',
        tip: 'Ahora sube a la ciudadela para la conversación final con el turista.',
      },
    },
    speaking: {
      intro: [
        block('citadel', [
          L('Turista', 'Thanks to you, we\'re having a great day and the sky is clear now!'),
          L('Turista', 'What are we visiting next? What time are we getting there?'),
        ], 'Comenzar la conversación ▶'),
      ],
      completed: [
        block('citadel', [
          L('Turista', 'You\'re the best guide ever. Thank you for rescuing me!'),
          L('Turista', 'I can\'t wait to tell my family about this adventure. Until next time, my friend!'),
        ]),
      ],
      success: {
        title: '¡MUY BIEN! • Speaking completado',
        message: '¡Completaste la conversación final en Machu Picchu!',
        tip: 'Has completado el último nivel.',
      },
    },
  },
};
