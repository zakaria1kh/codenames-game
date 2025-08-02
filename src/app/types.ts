// نموذج الكلمة
export type WordType = 'red' | 'blue' | 'neutral' | 'assassin';

export type Word = {
  text: string;
  type: WordType;
  revealed: boolean;
};

// نموذج الفريق
export type Team = {
  name: 'red' | 'blue';
  players: string[];
  spymaster: string;
};

// حالة اللعبة
export type GameState = {
  board: Word[]; // 25 كلمة
  currentTeam: 'red' | 'blue';
  redWordsLeft: number;
  blueWordsLeft: number;
  clue: { word: string; count: number } | null;
  winner: 'red' | 'blue' | null;
};