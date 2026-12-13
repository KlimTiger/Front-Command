import type { Division, Operation } from '../../shared/types/forces';

export function startOperation(
  operations: Operation[],
  operationId: string
): Operation[] {
  return operations.map((op) =>
    op.id === operationId && op.status === 'Готовится'
      ? { ...op, status: 'Активна' }
      : op
  );
}

export function completeOperation(
  operations: Operation[],
  operationId: string
): Operation[] {
  return operations.map((op) =>
    op.id === operationId ? { ...op, status: 'Завершена' } : op
  );
}

export function evaluateOperations(
  operations: Operation[],
  divisions: Division[],
  timeLabel: string
): { operations: Operation[]; logs: { id: string; timeLabel: string; category: 'ОПЕРАЦИЯ'; text: string }[] } {
  const logs: { id: string; timeLabel: string; category: 'ОПЕРАЦИЯ'; text: string }[] = [];

  const nextOps = operations.map((op) => {
    if (op.status !== 'Активна') return op;

    const reached = divisions.some(
      (d) =>
        op.divisionIds.includes(d.id) &&
        d.nodeId === op.targetNodeId &&
        d.targetNodeId === null &&
        d.strength > 0
    );

    if (reached) {
      logs.push({
        id: `op-done-${op.id}-${timeLabel}-${Math.random().toString(36).slice(2, 6)}`,
        timeLabel,
        category: 'ОПЕРАЦИЯ',
        text: `Операция "${op.name}": соединения достигли рубежа ${op.targetNodeId}.`,
      });
      return { ...op, status: 'Завершена' as const };
    }

    return op;
  });

  return { operations: nextOps, logs };
}