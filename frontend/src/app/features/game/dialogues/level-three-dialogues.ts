import { HubDialogueBlock, LevelHubScript, hubLine as L } from './level-hub-flow';

/**
 * Nivel 3 - "Un día de tour". Diálogos tomados del guion (en inglés, tal cual).
 * Etapas de escena: bedroom -> living_room -> transport_stop -> viewpoint.
 */
const block = (stage: string, lines: ReturnType<typeof L>[], finishLabel?: string): HubDialogueBlock => ({
  stage,
  lines,
  finishLabel,
});

export const levelThreeScript: LevelHubScript = {
  level: 3,
  order: ['search', 'matching', 'word_search', 'speaking'],
  completeLabel: 'Finalizar Nivel 3 ✔',
  searchWrongTitle: '¡Esa no es su cámara!',
  searchWrongTip: 'Busca una cámara pequeña y negra, en la habitación de invitados, sobre la mesita de noche.',
  incorrectResponses: [
    'Hmm, that\'s not my camera. Mine is black.',
    'That\'s not the right room. My camera is on the second floor…',
    'No, that\'s not it. It\'s in the guest bedroom, on the nightstand…',
  ],
  activities: {
    search: {
      intro: [
        block('bedroom', [
          L('Turista', 'Good morning! Today is our first tour. How cool!'),
          L('Turista', 'I want to take a lot of photos today.'),
          L('Turista', 'Oh no… I can\'t find my camera! Where is it?'),
          L('Turista', 'Could you help me find it? It\'s a small, black camera. It\'s in the guest bedroom, on the second floor, on the nightstand.'),
        ], 'Buscar la cámara ▶'),
      ],
      completed: [
        block('bedroom', [
          L('Turista', 'Yes! That\'s my camera! It\'s on the nightstand, in the guest bedroom. Thank you so much!'),
          L('Turista', 'Now it\'s quarter past nine. Let\'s go to the living room and look at the schedule for today!'),
        ]),
      ],
      success: {
        title: '¡BIEN HECHO! • Cámara encontrada',
        message: '¡Encontraste la cámara negra del turista en la habitación de invitados!',
        englishPhrase: 'Yes! That\'s my camera!',
        tip: 'Ahora ve a la sala del hotel para revisar el horario del día.',
      },
    },
    matching: {
      intro: [
        block('living_room', [
          L('Turista', 'Look at the schedule! There are a lot of activities today.'),
          L('Recepcionista', 'Good morning, welcome! There is a tour at ten o\'clock for everybody.'),
          L('Turista', 'I don\'t know the times of the activities. Can you help me?'),
        ], 'Escuchar el horario ▶'),
        block('living_room', [
          L('Recepcionista', 'Of course! Let me show you. The tour starts at ten o\'clock.'),
          L('Recepcionista', 'We go for a walk at half past eleven.'),
          L('Recepcionista', 'We go to the viewpoint at quarter past four.'),
          L('Recepcionista', 'We see the sunset at quarter to six.'),
          L('Recepcionista', 'Finally, the ceremony starts at five to seven.'),
        ], 'Unir horas y actividades ▶'),
      ],
      completed: [
        block('living_room', [
          L('Turista', 'Now I know the schedule! Excuse me, what time is it now?'),
          L('Recepcionista', 'It\'s quarter past nine.'),
          L('Turista', 'Will there be time to have a break?'),
          L('Recepcionista', 'Yes, there will be time to have a break after lunch.'),
          L('Turista', 'Perfect! Thank you! Now, let\'s go to the viewpoint!'),
        ]),
      ],
      success: {
        title: '¡EXCELENTE TRABAJO! • Horario del día',
        message: '¡Uniste correctamente cada hora con su actividad!',
        englishPhrase: 'The tour starts at ten o\'clock.',
        tip: 'Ahora ve a la parada de transporte para descubrir cómo llegar al mirador.',
      },
    },
    word_search: {
      intro: [
        block('transport_stop', [
          L('Turista', 'How can we get to the viewpoint? Is it a long distance?'),
          L('Leo', 'It\'s a short distance! It\'s about twenty minutes from the hotel.'),
        ], 'Escuchar al grupo ▶'),
        block('transport_stop', [
          L('Emma', 'From the hotel to the viewpoint, you can take a bus or a tuk tuk.'),
          L('Daniel', 'From the viewpoint to the lake, you can take a boat or ride a horse.'),
          L('Sophie', 'For a long distance, you can take a train or an aeroplane. In the mountains, you can ride a mule or take a lorry!'),
        ], 'Ir a la sopa de letras ▶'),
      ],
      completed: [
        block('transport_stop', [
          L('Turista', 'Bus, tuk tuk, boat, train… There are so many kinds of transport!'),
        ]),
      ],
      success: {
        title: '¡BIEN HECHO! • Sopa de letras completada',
        message: '¡Encontraste todos los medios de transporte en la sopa de letras!',
        englishPhrase: 'There are so many kinds of transport!',
        tip: 'Ahora conversa con el grupo en el mirador usando Speaking.',
      },
    },
    speaking: {
      intro: [
        block('viewpoint', [
          L('Turista', 'Look at the sunset! The viewpoint is so quiet. Let\'s have a break and chat!'),
          L('Turista', 'Let\'s ask our guide about free time and celebrations in Peru!'),
        ], 'Comenzar turnos ▶'),
      ],
      completed: [
        block('viewpoint', [
          L('Leo', 'Perfect! You are a great tour guide!'),
          L('Turista', 'What a day! Let\'s see the ceremony. Tomorrow we have a guided tour of the city!'),
        ]),
      ],
      success: {
        title: '¡MUY BIEN! • Speaking completado',
        message: '¡Respondiste a todas las preguntas del grupo!',
        tip: 'Has completado el Nivel 3.',
      },
    },
  },
};
