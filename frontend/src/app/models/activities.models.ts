export interface WordSearchTarget {
  id: string;
  word: string;
  translation: string;
  icon: string;
  description: string;
  found: boolean;
}

export interface SentencePair {
  id: string;
  familyEn: string;
  familyEs: string;
  professionEn: string;
  professionEs: string;
  placeEn: string;
  placeEs: string;
}

export interface SpeakingPhrase {
  id: string;
  en: string;
  es: string;
  phonetic: string;
  context: string;
}
