import type { GameSpeed, TimeState } from '../../shared/types/time';

// 168 игровых часов = 1 реальный час -> 1 реальная секунда = 168 игровых секунд
const BASE_TIME_MULTIPLIER = 168;
const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const THIRTY_MINUTES_MS = 30 * 60 * 1000;

export function createInitialTimeState(
  startIsoDate = '1941-06-22T04:00:00Z'
): TimeState {
  return {
    timestampMs: Date.parse(startIsoDate),
    isPaused: true, // Старт на паузе, чтобы игрок осмотрелся
    speed: 1,
    combatTicks: 0,
    simTicks: 0,
  };
}

export function advanceTime(state: TimeState, realDeltaMs: number): TimeState {
  if (state.isPaused || realDeltaMs <= 0) {
    return state;
  }

  const gameDeltaMs = realDeltaMs * BASE_TIME_MULTIPLIER * state.speed;
  const nextTimestampMs = state.timestampMs + gameDeltaMs;

  // Считаем, сколько полных 15-минутных и 30-минутных интервалов прошло
  const prevCombatIntervals = Math.floor(state.timestampMs / FIFTEEN_MINUTES_MS);
  const nextCombatIntervals = Math.floor(nextTimestampMs / FIFTEEN_MINUTES_MS);

  const prevSimIntervals = Math.floor(state.timestampMs / THIRTY_MINUTES_MS);
  const nextSimIntervals = Math.floor(nextTimestampMs / THIRTY_MINUTES_MS);

  return {
    ...state,
    timestampMs: nextTimestampMs,
    combatTicks: state.combatTicks + (nextCombatIntervals - prevCombatIntervals),
    simTicks: state.simTicks + (nextSimIntervals - prevSimIntervals),
  };
}

export function setGameSpeed(state: TimeState, speed: GameSpeed): TimeState {
  return { ...state, speed, isPaused: false };
}

export function togglePause(state: TimeState): TimeState {
  return { ...state, isPaused: !state.isPaused };
}

export function formatGameDateTime(timestampMs: number): {
  dateStr: string;
  timeStr: string;
  dayPhase: 'Ночь' | 'Сумерки' | 'День';
} {
  const d = new Date(timestampMs);

  const dateStr = d.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const hours = d.getUTCHours();
  const minutes = d.getUTCMinutes();
  const timeStr = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

  let dayPhase: 'Ночь' | 'Сумерки' | 'День' = 'День';
  if (hours < 4 || hours >= 22) dayPhase = 'Ночь';
  else if ((hours >= 4 && hours < 6) || (hours >= 20 && hours < 22)) dayPhase = 'Сумерки';

  return { dateStr, timeStr, dayPhase };
}