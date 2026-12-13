import type { Division, MapNode } from '../../shared/types/forces';

function getOrderDelayTicks(competence: number): number {
  if (competence >= 8) return 1;
  if (competence >= 5) return 2;
  return 3;
}

export function issueMoveOrder(
  divisions: Division[],
  divisionId: string,
  targetNodeId: string,
  nodes: MapNode[]
): { divisions: Division[]; issued: boolean; divisionName?: string; targetName?: string } {
  let issued = false;
  let divisionName: string | undefined;
  const targetName = nodes.find((n) => n.id === targetNodeId)?.name;

  const nextDivisions = divisions.map((div) => {
    if (div.id !== divisionId) return div;
    if (div.nodeId === targetNodeId) return div;

    const currentNode = nodes.find((n) => n.id === div.nodeId);
    if (!currentNode || !currentNode.neighbors.includes(targetNodeId)) {
      return div;
    }

    if (div.targetNodeId === targetNodeId || div.pendingOrder?.targetNodeId === targetNodeId) {
      return div;
    }

    issued = true;
    divisionName = div.name;

    return {
      ...div,
      targetNodeId: null,
      progress: 0,
      pendingOrder: {
        targetNodeId,
        remainingTicks: getOrderDelayTicks(div.commander.competence),
      },
    };
  });

  return { divisions: nextDivisions, issued, divisionName, targetName };
}

export function toggleReserveStatus(
  divisions: Division[],
  divisionId: string
): Division[] {
  return divisions.map((div) => {
    if (div.id !== divisionId || div.faction !== 'soviet') return div;
    if (div.targetNodeId || div.pendingOrder) return div;

    return {
      ...div,
      operationalStatus: div.operationalStatus === 'В резерве' ? 'На передовой' : 'В резерве',
    };
  });
}

export function stepMovement(
  divisions: Division[],
  timestampMs: number
): Division[] {
  const hour = new Date(timestampMs).getUTCHours();
  const isNight = hour < 4 || hour >= 22;
  const baseStep = isNight ? 0.12 : 0.25;

  return divisions.map((div) => {
    let updated: Division = { ...div };

    if (updated.pendingOrder) {
      const nextRemaining = updated.pendingOrder.remainingTicks - 1;
      if (nextRemaining <= 0) {
        updated = {
          ...updated,
          targetNodeId: updated.pendingOrder.targetNodeId,
          operationalStatus: 'В движении',
          progress: 0,
          pendingOrder: null,
        };
      } else {
        updated = {
          ...updated,
          pendingOrder: {
            ...updated.pendingOrder,
            remainingTicks: nextRemaining,
          },
        };
      }
    }

    if (!updated.targetNodeId) return updated;

    const traitMultiplier =
      updated.commander.trait === 'Агрессивный'
        ? 1.15
        : updated.commander.trait === 'Осторожный'
          ? 0.85
          : 1.0;

    const nextProgress = updated.progress + baseStep * traitMultiplier;
    if (nextProgress >= 1) {
      return {
        ...updated,
        nodeId: updated.targetNodeId,
        targetNodeId: null,
        operationalStatus: 'На передовой',
        progress: 0,
        supplies: Math.max(0, updated.supplies - 2),
      };
    }

    return {
      ...updated,
      progress: nextProgress,
    };
  });
}