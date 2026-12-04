import { NPCData } from '../models/dialogue.models';
import { MODERN_ASSETS } from '../utils/assets.constants';
import { levelOneDialogues } from '../features/game/dialogues/level-one-dialogues';

const d = levelOneDialogues;

export const NPCS_DATA: Record<string, NPCData> = {
  john: {
    id: 'john',
    name: 'Turista',
    role: 'Tourist at Airport',
    avatarIcon: '🧳',
    spriteImage: MODERN_ASSETS.characters.alex,
    color: '#ea580c',
    x: 290,
    y: 220,
    initialDialogId: 'start',
    dialogueTree: {
      // ================================================================
      // ACTIVIDAD 1 - INTERIOR DEL AEROPUERTO
      // ================================================================
      start: {
        id: 'start',
        speaker: 'Turista',
        speakerRole: 'Tourist • Interior del Aeropuerto',
        speakerType: 'tourist',
        avatarIcon: '🧳',
        text: d.airportArrivalActivity.firstMeeting.greeting,
        englishSnippet: d.airportArrivalActivity.firstMeeting.greeting,
        audioSimulated: true,
        options: [
          { text: 'Continuar', nextDialogId: 'act1_2' }
        ]
      },
      act1_2: {
        id: 'act1_2',
        speaker: 'Turista',
        speakerRole: 'Tourist • Interior del Aeropuerto',
        speakerType: 'tourist',
        avatarIcon: '🧳',
        text: d.airportArrivalActivity.firstMeeting.tripAnticipation,
        englishSnippet: d.airportArrivalActivity.firstMeeting.tripAnticipation,
        audioSimulated: true,
        options: [
          { text: 'Continuar', nextDialogId: 'act1_3' }
        ]
      },
      act1_3: {
        id: 'act1_3',
        speaker: 'Turista',
        speakerRole: 'Tourist • Interior del Aeropuerto',
        speakerType: 'tourist',
        avatarIcon: '🧳',
        text: d.airportArrivalActivity.firstMeeting.backpackMissing,
        englishSnippet: d.airportArrivalActivity.firstMeeting.backpackMissing,
        audioSimulated: true,
        options: [
          { text: 'Continuar', nextDialogId: 'act1_4' }
        ]
      },
      act1_4: {
        id: 'act1_4',
        speaker: 'Turista',
        speakerRole: 'Tourist • Interior del Aeropuerto',
        speakerType: 'tourist',
        avatarIcon: '🧳',
        text: d.airportArrivalActivity.firstMeeting.askForBackpackHelp,
        englishSnippet: d.airportArrivalActivity.firstMeeting.askForBackpackHelp,
        audioSimulated: true,
        options: [
          { text: 'Buscar mochila', action: 'accept_quest' }
        ]
      },
      waiting_for_bag: {
        id: 'waiting_for_bag',
        speaker: 'Turista',
        speakerRole: 'Tourist • Interior del Aeropuerto',
        speakerType: 'tourist',
        avatarIcon: '🧳',
        text: d.airportArrivalActivity.firstMeeting.askForBackpackHelp,
        englishSnippet: d.airportArrivalActivity.firstMeeting.askForBackpackHelp,
        audioSimulated: true,
        options: [
          { text: 'Seguir buscando', action: 'close' }
        ]
      },
      wrong_bag_1: {
        id: 'wrong_bag_1',
        speaker: 'Turista',
        speakerRole: 'Tourist • Intenta de nuevo',
        speakerType: 'tourist',
        avatarIcon: '🤔',
        text: d.airportArrivalActivity.backpackSearch.incorrectSelections[0],
        englishSnippet: d.airportArrivalActivity.backpackSearch.incorrectSelections[0],
        audioSimulated: true,
        options: [
          { text: 'Seguir buscando', action: 'close' }
        ]
      },
      wrong_bag_2: {
        id: 'wrong_bag_2',
        speaker: 'Turista',
        speakerRole: 'Tourist • Intenta de nuevo',
        speakerType: 'tourist',
        avatarIcon: '🤔',
        text: d.airportArrivalActivity.backpackSearch.incorrectSelections[1],
        englishSnippet: d.airportArrivalActivity.backpackSearch.incorrectSelections[1],
        audioSimulated: true,
        options: [
          { text: 'Seguir buscando', action: 'close' }
        ]
      },
      wrong_bag_3: {
        id: 'wrong_bag_3',
        speaker: 'Turista',
        speakerRole: 'Tourist • Intenta de nuevo',
        speakerType: 'tourist',
        avatarIcon: '🤔',
        text: d.airportArrivalActivity.backpackSearch.incorrectSelections[2],
        englishSnippet: d.airportArrivalActivity.backpackSearch.incorrectSelections[2],
        audioSimulated: true,
        options: [
          { text: 'Seguir buscando', action: 'close' }
        ]
      },
      bag_found: {
        id: 'bag_found',
        speaker: 'Turista',
        speakerRole: 'Tourist • ¡Mochila encontrada!',
        speakerType: 'tourist',
        avatarIcon: '😄',
        text: d.airportArrivalActivity.backpackSearch.foundBackpack,
        englishSnippet: d.airportArrivalActivity.backpackSearch.foundBackpack,
        audioSimulated: true,
        options: [
          { text: 'Salir del aeropuerto', action: 'go_to_exterior_doors' }
        ]
      },

      // ================================================================
      // ACTIVIDAD 2 - EXTERIOR DEL AEROPUERTO (UNIR CON LÍNEAS - FAMILIA)
      // ================================================================
      act2_start: {
        id: 'act2_start',
        speaker: 'Turista',
        speakerRole: 'Tourist • Exterior del Aeropuerto',
        speakerType: 'tourist',
        avatarIcon: '😊',
        text: d.airportExteriorFamilyActivity.firstMeeting.friendlyGreeting,
        englishSnippet: d.airportExteriorFamilyActivity.firstMeeting.friendlyGreeting,
        audioSimulated: true,
        options: [
          { text: 'Continuar', nextDialogId: 'act2_intro_2' }
        ]
      },
      act2_intro_2: {
        id: 'act2_intro_2',
        speaker: 'Turista',
        speakerRole: 'Tourist • Exterior del Aeropuerto',
        speakerType: 'tourist',
        avatarIcon: '😊',
        text: d.airportExteriorFamilyActivity.firstMeeting.showSomething,
        englishSnippet: d.airportExteriorFamilyActivity.firstMeeting.showSomething,
        audioSimulated: true,
        options: [
          { text: 'Abrir minijuego', action: 'open_family_matching' }
        ]
      },
      act2_done_1: {
        id: 'act2_done_1',
        speaker: 'Turista',
        speakerRole: 'Tourist • Exterior del Aeropuerto',
        speakerType: 'tourist',
        avatarIcon: '😄',
        text: d.airportExteriorFamilyActivity.activityCompleted.familyCanHelp,
        englishSnippet: d.airportExteriorFamilyActivity.activityCompleted.familyCanHelp,
        audioSimulated: true,
        options: [
          { text: 'Continuar', nextDialogId: 'act2_done_2' }
        ]
      },
      act2_done_2: {
        id: 'act2_done_2',
        speaker: 'Turista',
        speakerRole: 'Tourist • Exterior del Aeropuerto',
        speakerType: 'tourist',
        avatarIcon: '😄',
        text: d.airportExteriorFamilyActivity.activityCompleted.continueTour,
        englishSnippet: d.airportExteriorFamilyActivity.activityCompleted.continueTour,
        audioSimulated: true,
        options: [
          { text: 'Ir a la zona de taxis', action: 'walk_to_taxi' }
        ]
      },

      // ================================================================
      // ACTIVIDAD 3 - EXTERIOR (ZONA DE TAXIS - SOPA DE LETRAS CLIMA)
      // ================================================================
      act3_start: {
        id: 'act3_start',
        speaker: 'Turista',
        speakerRole: 'Tourist • Zona de Taxis',
        speakerType: 'tourist',
        avatarIcon: '🌤️',
        text: d.airportTaxiActivity.firstMeeting.weatherQuestion,
        englishSnippet: d.airportTaxiActivity.firstMeeting.weatherQuestion,
        audioSimulated: true,
        options: [
          { text: 'Resolver Sopa de Letras', action: 'open_word_search' }
        ]
      },
      act3_done: {
        id: 'act3_done',
        speaker: 'Turista',
        speakerRole: 'Tourist • Zona de Taxis',
        speakerType: 'tourist',
        avatarIcon: '☀️',
        text: d.airportTaxiActivity.wordSearchCompleted.sunnyWeather,
        englishSnippet: d.airportTaxiActivity.wordSearchCompleted.sunnyWeather,
        audioSimulated: true,
        options: [
          { text: 'Continuar', action: 'enter_medium_shot' }
        ]
      },

      // ================================================================
      // ACTIVIDAD 4 - SPEAKING (PLANO MEDIO -> LIMA Y CUSCO -> TAXI)
      // ================================================================
      act4_lima_1: {
        id: 'act4_lima_1',
        speaker: 'Turista',
        speakerRole: 'Tourist • Speaking (Lima)',
        speakerType: 'tourist',
        avatarIcon: '☀️',
        text: d.airportWeatherSpeakingActivity.activityPrompt,
        englishSnippet: d.airportWeatherSpeakingActivity.activityPrompt,
        audioSimulated: true,
        options: [
          { text: 'Continuar', nextDialogId: 'act4_lima_2' }
        ]
      },
      act4_lima_2: {
        id: 'act4_lima_2',
        speaker: 'Turista',
        speakerRole: 'Tourist • Speaking (Lima)',
        speakerType: 'tourist',
        avatarIcon: '👕',
        text: d.airportWeatherSpeakingActivity.clothingQuestion,
        englishSnippet: d.airportWeatherSpeakingActivity.clothingQuestion,
        audioSimulated: true,
        options: [
          { text: 'Responder (Speaking)', action: 'open_speaking_lima' }
        ]
      },
      act4_cusco_1: {
        id: 'act4_cusco_1',
        speaker: 'Turista',
        speakerRole: 'Tourist • Speaking (Cusco)',
        speakerType: 'tourist',
        avatarIcon: '🏔️',
        text: d.airportWeatherSpeakingActivity.cuscoWeatherIntroduction.weatherWonder,
        englishSnippet: d.airportWeatherSpeakingActivity.cuscoWeatherIntroduction.weatherWonder,
        audioSimulated: true,
        options: [
          { text: 'Continuar', nextDialogId: 'act4_cusco_2' }
        ]
      },
      act4_cusco_2: {
        id: 'act4_cusco_2',
        speaker: 'Turista',
        speakerRole: 'Tourist • Speaking (Cusco)',
        speakerType: 'tourist',
        avatarIcon: '🧥',
        text: d.airportWeatherSpeakingActivity.cuscoWeatherIntroduction.clothingQuestion,
        englishSnippet: d.airportWeatherSpeakingActivity.cuscoWeatherIntroduction.clothingQuestion,
        audioSimulated: true,
        options: [
          { text: 'Responder (Speaking)', action: 'open_speaking_cusco' }
        ]
      },
      act4_end_1: {
        id: 'act4_end_1',
        speaker: 'Turista',
        speakerRole: 'Tourist • Listo para viajar',
        speakerType: 'tourist',
        avatarIcon: '🚕',
        text: d.airportWeatherSpeakingActivity.activityCompleted.clothingPreparation,
        englishSnippet: d.airportWeatherSpeakingActivity.activityCompleted.clothingPreparation,
        audioSimulated: true,
        options: [
          { text: 'Esperar taxi', action: 'park_taxi' }
        ]
      },
      act4_end_2: {
        id: 'act4_end_2',
        speaker: 'Turista',
        speakerRole: 'Tourist • ¡Comenzar viaje!',
        speakerType: 'tourist',
        avatarIcon: '🚕',
        text: `${d.airportWeatherSpeakingActivity.activityCompleted.startTrip}?`,
        englishSnippet: `${d.airportWeatherSpeakingActivity.activityCompleted.startTrip}?`,
        audioSimulated: true,
        options: [
          { text: '¡Iniciar viaje!', action: 'complete_level_1' }
        ]
      },
      quest_completed: {
        id: 'quest_completed',
        speaker: 'Turista',
        speakerRole: 'Tourist • Nivel 1 Completado',
        speakerType: 'tourist',
        avatarIcon: '😄',
        text: 'Thank you again for helping me at the airport! Our journey across Peru is ready to begin!',
        englishSnippet: 'Thank you again! Our journey across Peru is ready to begin!',
        audioSimulated: true,
        options: [
          { text: 'Cerrar', action: 'close' }
        ]
      }
    }
  },

  mateo: {
    id: 'mateo',
    name: 'Recepción',
    role: 'Airport Staff',
    avatarIcon: '💁',
    spriteImage: MODERN_ASSETS.characters.bob,
    color: '#15803d',
    x: 80,
    y: 220,
    initialDialogId: 'start',
    dialogueTree: {
      start: {
        id: 'start',
        speaker: 'Recepción del Aeropuerto',
        speakerRole: 'Airport Staff',
        speakerType: 'supervisor',
        avatarIcon: '💁',
        text: 'Welcome to Jorge Chávez Airport! A tourist near the baggage carousel needs help finding his big blue rectangular backpack.',
        englishSnippet: 'Welcome to the airport! Please assist the tourist.',
        audioSimulated: false,
        options: [
          { text: 'I will help him!', action: 'close' }
        ]
      },
      quest_completed: {
        id: 'quest_completed',
        speaker: 'Recepción del Aeropuerto',
        speakerRole: 'Airport Staff',
        speakerType: 'supervisor',
        avatarIcon: '💁',
        text: 'Great job completing Level 1! Have a wonderful tour around Peru.',
        englishSnippet: 'Great job! Level 1 is complete!',
        audioSimulated: false,
        options: [
          { text: 'Thank you!', action: 'close' }
        ]
      }
    }
  }
};
