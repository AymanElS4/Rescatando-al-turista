import { LEVEL_TWO_ASSETS } from '../../../utils/assets.constants';

export interface LevelTwoDialogueLine {
  speaker: string;
  initials: string;
  text: string;
  portraitUrl?: string;
}

export const levelTwoDialogues = {
  receptionPassportActivity: {
    intro: [
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'Well here we are! This hotel seems really cozy, such a great place to rest for today.',
      },
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'We’ll just have to wait until the receptionist finishes helping us book a room.',
      },
      {
        speaker: 'Recepcionista',
        initials: 'R',
        text: 'Alright so, a twin room with a window.',
      },
      {
        speaker: 'Recepcionista',
        initials: 'R',
        text: 'Before giving you the keys I need to see your passport first.',
      },
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'Oh, it’s the [color] one! I think I dropped it somewhere around the reception.',
      },
    ] as readonly LevelTwoDialogueLine[],
    incorrectResponses: [
      'No, that\'s not my passport.',
      'That passport isn’t mine.',
    ] as readonly string[],
    completed: [
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'Yes, that’s the one!',
      },
      {
        speaker: 'Recepcionista',
        initials: 'R',
        text: 'Thank you, Give me a few seconds and I’ll lend you the keys to your room.',
      },
    ] as readonly LevelTwoDialogueLine[],
  },

  receptionTravelersActivity: {
    introReception: [
      {
        speaker: 'Recepcionista',
        initials: 'R',
        text: 'Your keys sir, I hope you have an excellent time here',
      },
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'Thank you!',
      },
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'Hey before heading to our rooms…I think I saw some other tourists on my way to the reception. They’re part of your tour group as well, right?',
      },
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'I’d like to meet them! Come help me introduce myself to them!',
      },
    ] as readonly LevelTwoDialogueLine[],
    introGroup: [
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'Well hello there! You guys are tourists too? I noticed you all from the counter and I figured it would be great to make new friends!',
      },
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'My name is Tom, I’m from Canada',
      },
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'What about you guys? Where are you visiting from?',
      },
      {
        speaker: 'Leo',
        initials: 'L',
        text: 'Hi, my name is Leo and I am from Brazil.',
        portraitUrl: LEVEL_TWO_ASSETS.tourists.leo,
      },
      {
        speaker: 'Ema',
        initials: 'E',
        text: 'Hello! I’m Ema. I’m Japanese.',
        portraitUrl: LEVEL_TWO_ASSETS.tourists.emma,
      },
      {
        speaker: 'Daniel',
        initials: 'D',
        text: 'Hey there! I’m Daniel. I’m Peruvian.',
        portraitUrl: LEVEL_TWO_ASSETS.tourists.daniel,
      },
      {
        speaker: 'Sophie',
        initials: 'S',
        text: 'Hello Tom, my name is Sophie and I’m visiting from Germany.',
        portraitUrl: LEVEL_TWO_ASSETS.tourists.sophie,
      },
      {
        speaker: 'Mateo',
        initials: 'M',
        text: 'Nice to meet you, I’m Mateo. I’m Mexican.',
        portraitUrl: LEVEL_TWO_ASSETS.tourists.mateo,
      },
    ] as readonly LevelTwoDialogueLine[],
    incorrectMessages: [
      'I think they’re not from that country…',
      'Are you sure they come from that country?',
    ] as readonly string[],
    completed: {
      speaker: 'Turista',
      initials: 'T',
      text: 'It’s really nice to meet all of you!',
    } as LevelTwoDialogueLine,
  },

  hobbiesWordSearchActivity: {
    beforeActivity: [
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'Since we’re getting to know each other, I wonder what you all like to do in your free time',
      },
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'Any hobbies perhaps? I really like bird-watching.',
      },
    ] as readonly LevelTwoDialogueLine[],
    onStart: [
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'Since we’re getting to know each other, I wonder what you all like to do in your free time. I really enjoy birdwatching, what about you?',
      },
      {
        speaker: 'Leo',
        initials: 'L',
        text: 'I like listening to music and playing football. I also like seeing farm animals.',
        portraitUrl: LEVEL_TWO_ASSETS.tourists.leo,
      },
      {
        speaker: 'Emma',
        initials: 'E',
        text: 'I love reading and taking photos. I like beautiful landscapes and nature.',
        portraitUrl: LEVEL_TWO_ASSETS.tourists.emma,
      },
      {
        speaker: 'Daniel',
        initials: 'D',
        text: 'I like playing sports and seeing farm animals. I love taking photos of nature.',
        portraitUrl: LEVEL_TWO_ASSETS.tourists.daniel,
      },
      {
        speaker: 'Sophie',
        initials: 'S',
        text: 'I love dancing and listening to music. I also enjoy beautiful landscapes.',
        portraitUrl: LEVEL_TWO_ASSETS.tourists.sophie,
      },
      {
        speaker: 'Mateo',
        initials: 'M',
        text: 'I like reading and seeing farm animals. I too enjoy taking photos of beautiful places.',
        portraitUrl: LEVEL_TWO_ASSETS.tourists.mateo,
      },
    ] as readonly LevelTwoDialogueLine[],
    completed: {
      speaker: 'Turista',
      initials: 'T',
      text: 'We seem to have a lot in common with each other!',
    } as LevelTwoDialogueLine,
  },

  itinerarySpeakingActivity: {
    beforeStart: [
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'I think you could make the best out of knowing our hobbies, you know?',
      },
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'It could help you create our itinerary for this trip!',
      },
    ] as readonly LevelTwoDialogueLine[],
    travelerPrompts: [
      {
        traveler: 'Leo',
        initials: 'L',
        preference: 'I’d like to see farm animals, like cows or horses',
      },
      {
        traveler: 'Emma',
        initials: 'E',
        preference: 'I’d like to see the fruits and flowers of Peru',
      },
      {
        traveler: 'Daniel',
        initials: 'D',
        preference: 'I’d like to play soccer or basketball',
      },
      {
        traveler: 'Sophie',
        initials: 'S',
        preference: 'I want to dance and listen to the cultural music in Peru.',
      },
      {
        traveler: 'Mateo',
        initials: 'M',
        preference: 'I’d like to take photos of beautiful landscapes!',
      },
    ] as ReadonlyArray<{
      traveler: string;
      initials: string;
      preference: string;
    }>,
    completed: [
      {
        speaker: 'Leo',
        initials: 'L',
        text: 'Well? What are we waiting for? Let’s start the trip right now!',
        portraitUrl: LEVEL_TWO_ASSETS.tourists.leo,
      },
      {
        speaker: 'Turista',
        initials: 'T',
        text: 'I’ll just leave my backpack in my room and I’ll be with you all in no time!',
      },
    ] as readonly LevelTwoDialogueLine[],
  },
} as const;
