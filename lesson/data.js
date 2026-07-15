/**
 * ESL_DATA holds the lesson content for the Online ESL Lesson Engine.
 * Each vocabulary term features a 'type' representing the grammatical part of speech.
 * Each grammar sentence features a 'formula' describing its structural components,
 * mirroring the official "English for Everyone" layout guides.
 */
const ESL_DATA = [
  {
    id: "unit_1",
    title: "Unit 1: All About Me",
    description: "Learn how to greet people, introduce yourself, and talk about your age.",
    lessons: [
      {
        id: "lesson_1_1",
        title: "Hello & Greetings",
        vocabulary: [
          {
            word: "Hello",
            type: "Phrase",
            phonetic: "/həˈləʊ/",
            definition: "A friendly greeting used when meeting someone.",
            example: "Hello, my name is Ben. What is your name?",
            emoji: "👋"
          },
          {
            word: "Goodbye",
            type: "Phrase",
            phonetic: "/ˌɡʊdˈbaɪ/",
            definition: "A phrase used when parting or leaving someone.",
            example: "Goodbye, see you in the next lesson!",
            emoji: "🏃‍♂️"
          },
          {
            word: "Name",
            type: "Noun",
            phonetic: "/neɪm/",
            definition: "The word or words that a person, place, or thing is known by.",
            example: "My name is Sarah, and I am a teacher.",
            emoji: "📛"
          },
          {
            word: "Friend",
            type: "Noun",
            phonetic: "/frend/",
            definition: "A person whom one knows and has a bond of mutual affection with.",
            example: "We like to play together because he is my best friend.",
            emoji: "🧑‍🤝‍🧑"
          }
        ],
        grammar: [
          {
            sentence: "My name is Thomas.",
            hint: "Introduce yourself to the class.",
            formula: [
              { label: "Subject", text: "My name", color: "sky" },
              { label: "Verb", text: "is", color: "orange" },
              { label: "Name", text: "Thomas.", color: "pink" }
            ]
          },
          {
            sentence: "Nice to meet you.",
            hint: "Say this after meeting a new friend.",
            formula: [
              { label: "Greeting", text: "Nice", color: "purple" },
              { label: "Infinitive", text: "to meet", color: "green" },
              { label: "Object", text: "you.", color: "sky" }
            ]
          },
          {
            sentence: "What is your name?",
            hint: "Ask your student/partner for their name.",
            formula: [
              { label: "Question", text: "What", color: "red" },
              { label: "Verb", text: "is", color: "orange" },
              { label: "Subject", text: "your name?", color: "sky" }
            ]
          }
        ],
        arcade: [
          {
            question: "What do you say when you see someone for the first time in the day?",
            options: ["Goodbye", "Hello", "Thank you", "Goodnight"],
            answer: "Hello"
          },
          {
            question: "How do you ask another person for their name?",
            options: ["How are you?", "Where is your friend?", "What is your name?", "Are you happy?"],
            answer: "What is your name?"
          },
          {
            question: "Complete the sentence: Nice to ________ you.",
            options: ["meet", "talking", "hello", "seeing"],
            answer: "meet"
          },
          {
            question: "Complete the sentence: Leo is my best ________. We play games together.",
            options: ["name", "friend", "goodbye", "teacher"],
            answer: "friend"
          }
        ]
      },
      {
        id: "lesson_1_2",
        title: "Talking About Age",
        vocabulary: [
          {
            word: "Years",
            type: "Noun",
            phonetic: "/jɪəz/",
            definition: "Periods of 365 days, used to measure age.",
            example: "I am seven years old today!",
            emoji: "📅"
          },
          {
            word: "Old",
            type: "Adjective",
            phonetic: "/əʊld/",
            definition: "Having lived or existed for a long time.",
            example: "My grandfather is seventy years old.",
            emoji: "👴"
          },
          {
            word: "Young",
            type: "Adjective",
            phonetic: "/jʌŋ/",
            definition: "Having lived or existed for only a short time; opposite of old.",
            example: "The baby is young and cannot walk yet.",
            emoji: "👶"
          },
          {
            word: "How old",
            type: "Phrase",
            phonetic: "/haʊ əʊld/",
            definition: "A question phrase used to ask about someone's age.",
            example: "How old are you? I am eight.",
            emoji: "❓"
          }
        ],
        grammar: [
          {
            sentence: "I am seven years old.",
            hint: "State your age using a number.",
            formula: [
              { label: "Subject", text: "I", color: "sky" },
              { label: "Verb", text: "am", color: "orange" },
              { label: "Age", text: "seven years old.", color: "green" }
            ]
          },
          {
            sentence: "How old are you?",
            hint: "Ask someone about their age.",
            formula: [
              { label: "Question", text: "How old", color: "red" },
              { label: "Verb", text: "are", color: "orange" },
              { label: "Subject", text: "you?", color: "sky" }
            ]
          },
          {
            sentence: "She is nine years old.",
            hint: "State the age of a girl.",
            formula: [
              { label: "Subject", text: "She", color: "sky" },
              { label: "Verb", text: "is", color: "orange" },
              { label: "Age", text: "nine years old.", color: "green" }
            ]
          }
        ],
        arcade: [
          {
            question: "Complete the question: How ________ are you?",
            options: ["young", "years", "old", "name"],
            answer: "old"
          },
          {
            question: "If you are 8, you say: I am eight ________ old.",
            options: ["years", "days", "months", "times"],
            answer: "years"
          },
          {
            question: "The opposite of 'old' is ________.",
            options: ["tall", "happy", "young", "new"],
            answer: "young"
          },
          {
            question: "Which number is 'seven'?",
            options: ["6", "7", "8", "9"],
            answer: "7"
          }
        ]
      }
    ]
  },
  {
    id: "unit_2",
    title: "Unit 2: My Everyday Life",
    description: "Learn vocabulary for daily habits, routines, and places in your house.",
    lessons: [
      {
        id: "lesson_2_1",
        title: "Daily Routines",
        vocabulary: [
          {
            word: "Wake up",
            type: "Verb",
            phonetic: "/weɪk ʌp/",
            definition: "To stop sleeping and open your eyes.",
            example: "I wake up at seven o'clock every morning.",
            emoji: "⏰"
          },
          {
            word: "Eat",
            type: "Verb",
            phonetic: "/iːt/",
            definition: "To put food in your mouth, chew it, and swallow it.",
            example: "I eat breakfast with my family.",
            emoji: "🍳"
          },
          {
            word: "Play",
            type: "Verb",
            phonetic: "/pleɪ/",
            definition: "To do activities for enjoyment and fun rather than work.",
            example: "Let's play soccer in the park after school!",
            emoji: "⚽"
          },
          {
            word: "Sleep",
            type: "Verb",
            phonetic: "/sliːp/",
            definition: "To rest your body and mind at night.",
            example: "I sleep in my cozy bed at nine o'clock.",
            emoji: "😴"
          }
        ],
        grammar: [
          {
            sentence: "I eat breakfast at eight.",
            hint: "Tell someone when you eat your morning meal.",
            formula: [
              { label: "Subject", text: "I", color: "sky" },
              { label: "Verb", text: "eat", color: "green" },
              { label: "Activity", text: "breakfast", color: "pink" },
              { label: "Time", text: "at eight.", color: "orange" }
            ]
          },
          {
            sentence: "When do you wake up?",
            hint: "Ask someone about their morning wakeup time.",
            formula: [
              { label: "Question", text: "When", color: "red" },
              { label: "Helper", text: "do", color: "purple" },
              { label: "Subject", text: "you", color: "sky" },
              { label: "Verb", text: "wake up?", color: "green" }
            ]
          },
          {
            sentence: "They play soccer after school.",
            hint: "Talk about their after-school activity.",
            formula: [
              { label: "Subject", text: "They", color: "sky" },
              { label: "Verb", text: "play", color: "green" },
              { label: "Sport", text: "soccer", color: "pink" },
              { label: "Time", text: "after school.", color: "orange" }
            ]
          }
        ],
        arcade: [
          {
            question: "What is the first thing you do in the morning when you open your eyes?",
            options: ["Go to sleep", "Wake up", "Eat dinner", "Read a book"],
            answer: "Wake up"
          },
          {
            question: "Complete the sentence: I ________ breakfast at 7:30 AM.",
            options: ["play", "sleep", "eat", "make"],
            answer: "eat"
          },
          {
            question: "What do you do at night in your bed when it is dark?",
            options: ["Sleep", "Play tennis", "Wake up", "Eat soup"],
            answer: "Sleep"
          },
          {
            question: "Complete the sentence: We like to ________ games in the afternoon.",
            options: ["sleep", "eat", "play", "drink"],
            answer: "play"
          }
        ]
      },
      {
        id: "lesson_2_2",
        title: "Around the House",
        vocabulary: [
          {
            word: "Kitchen",
            type: "Noun",
            phonetic: "/ˈkɪtʃ.ən/",
            definition: "A room where food is prepared and cooked.",
            example: "My father is cooking delicious food in the kitchen.",
            emoji: "🥣"
          },
          {
            word: "Bedroom",
            type: "Noun",
            phonetic: "/ˈbed.ruːm/",
            definition: "A room used for sleeping in.",
            example: "My bedroom has a big window and a blue bed.",
            emoji: "🛏️"
          },
          {
            word: "Living room",
            type: "Noun",
            phonetic: "/ˈlɪv.ɪŋ ˌruːm/",
            definition: "A room in a house for general and informal everyday use.",
            example: "We watch movies together in the living room.",
            emoji: "📺"
          },
          {
            word: "Garden",
            type: "Noun",
            phonetic: "/ˈɡɑː.dən/",
            definition: "A piece of ground next to a house, used for growing flowers or vegetables.",
            example: "There are red roses and apple trees in the garden.",
            emoji: "🏡"
          }
        ],
        grammar: [
          {
            sentence: "The book is on the table.",
            hint: "Tell where the book is located.",
            formula: [
              { label: "Subject", text: "The book", color: "sky" },
              { label: "Verb", text: "is", color: "orange" },
              { label: "Location", text: "on the table.", color: "green" }
            ]
          },
          {
            sentence: "Where is the kitchen?",
            hint: "Ask someone for the location of the kitchen.",
            formula: [
              { label: "Question", text: "Where", color: "red" },
              { label: "Verb", text: "is", color: "orange" },
              { label: "Subject", text: "the kitchen?", color: "sky" }
            ]
          },
          {
            sentence: "We relax in the living room.",
            hint: "Explain what you do in the living room.",
            formula: [
              { label: "Subject", text: "We", color: "sky" },
              { label: "Verb", text: "relax", color: "green" },
              { label: "Location", text: "in the living room.", color: "purple" }
            ]
          }
        ],
        arcade: [
          {
            question: "In which room do you sleep in a bed?",
            options: ["Kitchen", "Garden", "Bedroom", "Living room"],
            answer: "Bedroom"
          },
          {
            question: "Where does your family cook dinner?",
            options: ["Bedroom", "Kitchen", "Living room", "Garden"],
            answer: "Kitchen"
          },
          {
            question: "Complete the sentence: The trees and flowers are outside in the ________.",
            options: ["bedroom", "garden", "kitchen", "bathroom"],
            answer: "garden"
          },
          {
            question: "Where do we watch television on the sofa?",
            options: ["Living room", "Kitchen", "Roof", "Closet"],
            answer: "Living room"
          }
        ]
      }
    ]
  }
];
