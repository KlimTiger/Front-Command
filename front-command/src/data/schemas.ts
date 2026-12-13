import { z } from 'zod';

export const CommanderSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  competence: z.number().min(1).max(10),
  trait: z.enum(['Осторожный', 'Агрессивный', 'Инициативный']),
});

export const PendingMoveOrderSchema = z.object({
  targetNodeId: z.string().min(1),
  remainingTicks: z.number().int().min(0),
});

export const MapNodeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  x: z.number(),
  y: z.number(),
  neighbors: z.array(z.string()),
  isSupplyDepot: z.boolean().optional(),
});

export const DivisionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  faction: z.enum(['soviet', 'german']),
  commander: CommanderSchema,
  strength: z.number().min(0),
  supplies: z.number().min(0).max(100),
  hasSupplyLine: z.boolean(),
  operationalStatus: z.enum(['На передовой', 'В резерве', 'В движении']),
  nodeId: z.string().min(1),
  targetNodeId: z.string().nullable(),
  progress: z.number().min(0).max(1),
  pendingOrder: PendingMoveOrderSchema.nullable(),
});

export const OperationSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  targetNodeId: z.string().min(1),
  divisionIds: z.array(z.string()),
  status: z.enum(['Готовится', 'Активна', 'Завершена']),
});

export const ScenarioDataSchema = z.object({
  nodes: z.array(MapNodeSchema),
  divisions: z.array(DivisionSchema),
  operations: z.array(OperationSchema),
});

export type ScenarioData = z.infer<typeof ScenarioDataSchema>;