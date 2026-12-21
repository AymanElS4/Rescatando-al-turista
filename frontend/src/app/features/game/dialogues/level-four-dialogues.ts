import { HubDialogueBlock, LevelHubScript, hubLine as L } from './level-hub-flow';

/**
 * Nivel 4 - "Recuerdos del día". Diálogos tomados del guion (en inglés, tal cual).
 * Todas las actividades ocurren en el lounge del hotel.
 */
const block = (lines: ReturnType<typeof L>[], finishLabel?: string): HubDialogueBlock => ({
  stage: 'lounge',
  lines,
  finishLabel,
});

export const levelFourScript: LevelHubScript = {
  level: 4,
  order: ['search', 'word_search', 'matching', 'speaking'],
  completeLabel: 'Finalizar Nivel 4 ✔',
  searchWrongTitle: '¡Esa no es la foto!',
  searchWrongTip: 'Busca la foto de la tienda de souvenirs: dos mujeres vendían ponchos, un niño cargaba una bolsa y un hombre compró un llavero.',
  incorrectResponses: [
    'No, that\'s not the photo I took at the souvenir shop…',
    'Hmm, I didn\'t take that one today. Let\'s look again.',
    'In my photo, a man bought a key ring… this one is different.',
  ],
  activities: {
    search: {
      intro: [
        block([
          L('Turista', 'What a day! We visited the church, the souvenir shop and the restaurant.'),
          L('Turista', 'I took more than a hundred photos! Let\'s look at them together.'),
          L('Turista', 'I want to show you my favorite one, but I can\'t find it. I took it at the souvenir shop. There were two women selling ponchos, a boy carried a bag and a man bought a key ring.'),
          L('Turista', 'Could you help me find that photo?'),
        ], 'Buscar la foto ▶'),
      ],
      completed: [
        block([
          L('Turista', 'Yes! That\'s the photo! I took it just before I bought a chullo.'),
          L('Turista', 'Now let\'s see what the others did today!'),
        ]),
      ],
      success: {
        title: '¡BIEN HECHO! • Foto encontrada',
        message: '¡Encontraste la foto favorita del turista, tomada en la tienda de souvenirs!',
        englishPhrase: 'Yes! That\'s the photo!',
        tip: 'Ahora descubre qué hizo cada viajero durante la excursión.',
      },
    },
    word_search: {
      intro: [
        block([
          L('Turista', 'Everybody took different photos, so everybody had a different day!'),
          L('Turista', 'Tell us what you did today!'),
        ], 'Escuchar a los viajeros ▶'),
        block([
          L('Leo', 'I went to the church and I saw a beautiful retablo!'),
          L('Emma', 'I bought a colorful poncho and I bought a key ring at the souvenir shop.'),
          L('Daniel', 'I took many photos of the town hall with my camera.'),
          L('Sophie', 'I met a friendly taxi driver at the bus stop.'),
          L('Mateo', 'I went to the restaurant, too. I ate a delicious main course and a sweet dessert!'),
        ], 'Ir a la sopa de letras ▶'),
      ],
      completed: [
        block([L('Turista', 'Everybody did so many different things today!')]),
      ],
      success: {
        title: '¡BIEN HECHO! • Sopa de letras completada',
        message: '¡Encontraste todos los verbos irregulares en pasado en la sopa de letras!',
        englishPhrase: 'I went, I saw, I bought, I ate, I took, I met.',
        tip: 'Ahora relaciona a cada viajero con la foto de lo que hizo.',
      },
    },
    matching: {
      intro: [
        block([
          L('Turista', 'Look at all these photos! Can you guess who did what?'),
        ], 'Escuchar a los viajeros ▶'),
        block([
          L('Leo', 'I visited the cathedral in the city centre.'),
          L('Emma', 'I walked around the city centre and I looked at the alpaca wool ponchos.'),
          L('Daniel', 'I climbed the steps to the top of the town hall.'),
          L('Sophie', 'I carried a big bag of souvenirs for the taxi driver.'),
          L('Mateo', 'I watched the sunset from the hotel pool.'),
        ], 'Unir viajeros y fotos ▶'),
      ],
      completed: [
        block([L('Turista', 'Wow, we did so many things in just one day!')]),
      ],
      success: {
        title: '¡EXCELENTE TRABAJO! • Viajeros y fotos',
        message: '¡Relacionaste correctamente a cada viajero con la foto de su actividad!',
        englishPhrase: 'I visited, I walked, I climbed, I carried, I watched.',
        tip: 'Ahora te toca a ti: cuéntales a los viajeros qué hiciste como guía.',
      },
    },
    speaking: {
      intro: [
        block([
          L('Turista', 'Now it\'s your turn! You were our guide today, so tell us about your day!'),
        ], 'Comenzar turnos ▶'),
      ],
      completed: [
        block([
          L('Leo', 'Tomorrow we travel to Cusco, so we need to rest!'),
          L('Turista', 'Good night, everyone! See you early tomorrow at the train station!'),
        ]),
      ],
      success: {
        title: '¡MUY BIEN! • Speaking completado',
        message: '¡Contaste tu día en pasado simple a todo el grupo!',
        tip: 'Has completado el Nivel 4.',
      },
    },
  },
};

