export type PlayerGender = 'Мужчина' | 'Женщина';
export type PlayerBuild = 'Худое' | 'Среднее' | 'Крепкое' | 'Атлетическое' | 'Ожирение – слабое';
export type ProfessionLevel = 'Новичок' | 'Любитель' | 'Стажер' | 'Опытный' | 'Эксперт';
export type HealthLevel = 'Идеально здоров' | 'Стресс (Средняя степень)' | 'Амблиопия (Средняя степень)' | 'Хронические боли' | 'Перелом конечности';

export interface PlayerCharacteristics {
  gender: string;
  age: number;
  build: string;
  humanTrait: string;
  profession: string;
  professionLevel: ProfessionLevel;
  health: string;
  hobby: string;
  phobia: string;
  largeInventory: string;
  backpack: string;
  additionalInfo: string;
  revealed: boolean;
}

export interface Player {
  id: string;
  name: string;
  avatar?: string;
  isHost: boolean;
  isKicked: boolean;
  isConnected: boolean;
  characteristics?: PlayerCharacteristics;
  vote?: string;
}

export interface GameRoom {
  id: string;
  lobbyId: string;
  hostId: string;
  players: Player[];
  status: 'waiting' | 'playing' | 'voting' | 'finished';
  phase: 'lobby' | 'scenario' | 'game' | 'voting' | 'results';
  scenario?: Scenario;
  prisonData?: PrisonData;
  currentVote?: VoteSession;
  maxPlayers: number;
  timer?: number;
}

export interface Scenario {
  id: number;
  title: string;
  image: string;
  description: string;
  year: string;
  category: string;
}

export interface PrisonData {
  totalSpots: number;
  occupiedSpots: number;
  food: string;
  water: string;
  beds: string;
  cellmates: string;
  security: string;
}

export interface VoteSession {
  id: string;
  targetPlayerId: string;
  votes: { [voterId: string]: string };
  isActive: boolean;
  startTime: number;
}

export interface VoteResult {
  playerId: string;
  playerName: string;
  votes: number;
  percentage: number;
  voterNames: string[];
}

export type GameScreen = 
  | 'auth' 
  | 'home' 
  | 'lobby' 
  | 'game';
