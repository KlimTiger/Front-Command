import type { Division, Faction, MapNode } from '../../shared/types/forces';

function hasPathToDepot(
  startNodeId: string,
  faction: Faction,
  nodes: MapNode[],
  divisions: Division[]
): boolean {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const startNode = nodeMap.get(startNodeId);
  if (!startNode) return false;

  // Точки, где стоят живые вражеские части, считаем блокированными для прохода снабжения
  const blockedNodes = new Set<string>();
  for (const div of divisions) {
    if (div.strength > 0 && div.faction !== faction && div.targetNodeId === null) {
      blockedNodes.add(div.nodeId);
    }
  }

  if (blockedNodes.has(startNodeId)) return false;

  const visited = new Set<string>([startNodeId]);
  const queue: string[] = [startNodeId];

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const currentNode = nodeMap.get(currentId);
    if (!currentNode) continue;

    if (currentNode.isSupplyDepot) {
      return true;
    }

    for (const nextId of currentNode.neighbors) {
      if (visited.has(nextId) || blockedNodes.has(nextId)) continue;
      visited.add(nextId);
      queue.push(nextId);
    }
  }

  return false;
}

export function stepLogistics(
  divisions: Division[],
  nodes: MapNode[]
): Division[] {
  return divisions.map((div) => {
    if (div.strength <= 0) {
      return { ...div, hasSupplyLine: false };
    }

    // Для простоты советские части тянут снабжение от базы снабжения; у немцев отдельной базы на карте пока нет
    const connected =
      div.faction === 'soviet'
        ? hasPathToDepot(div.nodeId, div.faction, nodes, divisions)
        : false;

    if (!connected) {
      return { ...div, hasSupplyLine: false };
    }

    const refillAmount = div.targetNodeId ? 1 : 2;
    const nextSupplies = Math.min(100, div.supplies + refillAmount);

    return {
      ...div,
      hasSupplyLine: true,
      supplies: nextSupplies,
    };
  });
}