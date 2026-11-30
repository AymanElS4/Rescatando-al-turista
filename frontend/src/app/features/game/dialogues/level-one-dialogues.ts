export const levelOneDialogues = {
  airportArrivalActivity: {
    firstMeeting: {
      greeting: "Hey! There you are!",
      tripAnticipation:
        "It’s good to see you, I can’t wait to start the trip around Peru and all the places that await",
      backpackMissing: "But I need your help first, I cannot find my backpack yet…",
      askForBackpackHelp:
        "Could you help me find it? It’s a big backpack, it is blue and has a rectangular shape.",
    },
    backpackSearch: {
      incorrectSelections: [
        "I think… that’s not my backpack, must be somewhere around here…",
        "That doesn’t seem to be my backpack, it has to be somewhere nearby…",
        "This isn’t my backpack either, let’s keep searching for it…",
      ],
      foundBackpack: "Yeees! This is my backpack! Thank you for helping me find it!",
    },
  },
  airportExteriorFamilyActivity: {
    firstMeeting: {
      friendlyGreeting: "Hey! I was expecting you!",
      showSomething: "Before starting the tour, I’d like to show you something!",
    },
    familyIntroduction: {
      introduction:
        "I remembered I have some family members living here, here I got some pictures to show you",
      daughterBianca:
        "This is my daughter Bianca! She works as a receptionist in a very cozy hotel in the city",
      cousinJason:
        "This is my cousin Jason! He works as a chef in a local restaurant",
      uncleShawn:
        "And this is my uncle Shawn! He is a police officer, usually helping around touristic places to assure everyone’s safety",
    },
    incorrectMatches: {
      responses: [
        {
          touristLine: "Oh don’t worry, let me explain again",
          replayIncorrectCharacterAudio: true,
        },
        {
          touristLine: "Wait, that’s not right, I’ll explain again",
          replayIncorrectCharacterAudio: true,
        },
      ],
    },
    activityCompleted: {
      familyCanHelp: "Now that I think about it… My family can help you around here!",
      continueTour: "Let’s get going!",
    },
  },
  airportTaxiActivity: {
    firstMeeting: {
      weatherQuestion:
        "While we wait for our transportation to arrive, I’d like to know… What’s the weather like today in the city of Lima?",
    },
    wordSearchCompleted: {
      sunnyWeather: "Sunny! It seems I’ll be needing sunscreen for today!",
    },
  },
  airportWeatherSpeakingActivity: {
    activityPrompt:
      "While it is sunny today here in the city of Lima, I’ve heard the weather is quite diverse in different parts of Peru.",
    clothingQuestion: "What kind of clothes should I wear for this kind of weather right now?",
    warmLimaWeatherSpeaking: {
      guideLines: [
        "I recommend you to wear a tanktop.",
        "You should wear sunglasses as well.",
        "Wearing shorts is the best for this kind of weather.",
        "A cap over your head will protect you from the sun.",
      ],
    },
    cuscoWeatherIntroduction: {
      weatherWonder:
        "I’m also wondering about the weather in Cusco, since we’re visiting it eventually…",
      clothingQuestion:
        "I’ve heard it is very cold and somewhat rainy too… What kind of clothing should I wear for that kind of weather?",
    },
    coldRainyCuscoSpeaking: {
      guideLines: [
        "You should wear a warm jumper.",
        "You should wear cotton gloves as well.",
        "Wearing a poncho is the best for this kind of weather.",
        "A pair of fuzzy socks is recommended for cold weather.",
        "A hoodie should keep you protected in case of rain.",
      ],
    },
    activityCompleted: {
      clothingPreparation:
        "I have come well prepared for this trip with different kinds of clothing so I’ll take your advice!",
      startTrip: "Well, time to start the trip! Shall we get going",
    },
  },
} as const;
