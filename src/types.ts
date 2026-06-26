// src/types.ts
export interface Player {
  id: string;
  name: string;
  songs: string[];        // ссылки на Яндекс.Музыку
  isHost: boolean;
  hasVoted: boolean;      // проголосовал ли в текущем раунде
  votesReceived: number;  // сколько раз его угадали
  votesGiven: number;     // сколько правильных угадок
}

export interface Song {
  id: string;
  title: string;          // название песни (парсим из ссылки)
  yandexUrl: string;
  description: string;    // описание от ведущего
  senderId: string;       // кто отправил (анонимно)
  order: number;          // порядок воспроизведения
}

export interface Vote {
  songId: string;
  voterId: string;        // кто голосовал
  suspectId: string;      // за кого проголосовал
}

export interface GameState {
  status: 'registration' | 'voting' | 'finished';
  nextGameDate: string;
  players: Player[];
  songs: Song[];
  votes: Vote[];
  currentSongIndex: number;
}