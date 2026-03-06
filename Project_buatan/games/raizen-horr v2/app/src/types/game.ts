export type GameState = 'menu' | 'difficulty' | 'map' | 'mapselect' | 'about' | 'playing' | 'gameover' | 'victory';
export type Difficulty = 'easy' | 'normal' | 'hard';
export type MapType = 'school' | 'hospital';
export type ItemType = 'key' | 'medkit' | 'battery' | 'note' | 'doll';

export interface Room {
  id: string;
  name: string;
  image: string;
  description: string;
  hasKey: boolean;
  hasGhost: boolean;
  isExit?: boolean;
  items?: Item[];
}

export interface Item {
  id: string;
  type: ItemType;
  name: string;
  image: string;
  description: string;
  effect: 'heal' | 'battery' | 'key' | 'sanity' | 'none';
  value: number;
  position: { x: number; y: number };
  collected: boolean;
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
  medkits: number;
  batteries: number;
  notes: string[];
}

export interface JumpScare {
  active: boolean;
  type: 'ghost' | 'doll' | 'shadow';
  intensity: number;
}
