export type Faction = 'soviet' | 'german';

export type CommanderTrait = 'Осторожный' | 'Агрессивный' | 'Инициативный';

export type OperationalStatus = 'На передовой' | 'В резерве' | 'В движении';

export type OperationStatus = 'Готовится' | 'Активна' | 'Завершена';

export interface Commander {
  id: string;
  name: string;
  competence: number; // 1..10
  trait: CommanderTrait;
}

export interface PendingMoveOrder {
  targetNodeId: string;
  remainingTicks: number;
}

export interface MapNode {
  id: string;
  name: string;
  x: number;
  y: number;
  neighbors: string[];
  isSupplyDepot?: boolean;
}

export interface Division {
  id: string;
  name: string;
  faction: Faction;
  commander: Commander;
  strength: number;
  supplies: number; // 0..100
  hasSupplyLine: boolean;
  operationalStatus: OperationalStatus;
  nodeId: string;
  targetNodeId: string | null;
  progress: number; // 0..1
  pendingOrder: PendingMoveOrder | null;
}

export interface Operation {
  id: string;
  name: string;
  targetNodeId: string;
  divisionIds: string[];
  status: OperationStatus;
}

export interface CampaignLogEntry {
  id: string;
  timeLabel: string;
  category: 'ПРИКАЗ' | 'БОЙ' | 'ОПЕРАЦИЯ' | 'РЕЗЕРВ';
  text: string;
}