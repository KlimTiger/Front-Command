export type GameSpeed = 1 | 2 | 4 | 8 | 16;

export interface TimeState {
  timestampMs: number;
  isPaused: boolean;
  speed: GameSpeed;
  combatTicks: number;
  simTicks: number;
}