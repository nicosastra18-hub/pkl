export type GameState = 'menu' | 'difficulty' | 'map' | 'mapselect' | 'about' | 'playing' | 'gameover' | 'victory';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type MapType = 'school' | 'hospital';

export interface Room {
  id: string;
  name: string;
  image: string;
  description: string;
  hasKey: boolean;
  hasGhost: boolean;
  isExit?: boolean;
}

export interface GameStats {
  health: number;
  sanity: number;
  timeRemaining: number;
  keysFound: number;
  roomsExplored: number;
}

export interface GhostState {
  isVisible: boolean;
  position: { x: number; y: number };
  aggression: number;
}

export interface Inventory {
  keys: number;
  items: string[];
}
