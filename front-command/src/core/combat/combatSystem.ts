import type { CampaignLogEntry, Division } from '../../shared/types/forces';

export function stepCombat(
  divisions: Division[],
  timeLabel: string
): { divisions: Division[]; logs: CampaignLogEntry[] } {
  const newLogs: CampaignLogEntry[] = [];

  const byNode = new Map<string, Division[]>();
  for (const div of divisions) {
    if (div.targetNodeId !== null || div.strength <= 0) continue;
    const list = byNode.get(div.nodeId) ?? [];
    list.push(div);
    byNode.set(div.nodeId, list);
  }

  const updates = new Map<string, Partial<Division>>();

  byNode.forEach((group, nodeId) => {
    const soviets = group.filter((d) => d.faction === 'soviet' && d.strength > 0);
    const germans = group.filter((d) => d.faction === 'german' && d.strength > 0);

    if (soviets.length === 0 || germans.length === 0) return;

    const sovietPower = soviets.reduce(
      (acc, d) => acc + d.strength * (0.4 + 0.6 * (d.supplies / 100)),
      0
    );
    const germanPower = germans.reduce(
      (acc, d) => acc + d.strength * (0.4 + 0.6 * (d.supplies / 100)),
      0
    );

    const applySideDamage = (
      side: Division[],
      enemyPower: number,
      sideTag: string
    ) => {
      const totalSideStrength = side.reduce((acc, d) => acc + d.strength, 0) || 1;
      const totalLoss = Math.min(
        totalSideStrength,
        Math.max(15, Math.round(enemyPower * 0.008))
      );

      for (const div of side) {
        const share = div.strength / totalSideStrength;
        const loss = Math.min(div.strength, Math.round(totalLoss * share));
        const nextStrength = Math.max(0, div.strength - loss);
        const nextSupplies = Math.max(0, div.supplies - 3);

        updates.set(div.id, {
          strength: nextStrength,
          supplies: nextSupplies,
        });

        if (loss > 0) {
          newLogs.push({
            id: `${timeLabel}-${nodeId}-${div.id}-${Math.random().toString(36).slice(2, 7)}`,
            timeLabel,
            category: 'БОЙ',
            text: `[${sideTag}] ${div.name} (${nodeId}): потери ${loss} чел., припасы ${nextSupplies}%`,
          });
        }
      }
    };

    applySideDamage(soviets, germanPower, 'РККА');
    applySideDamage(germans, sovietPower, 'ВЕРМАХТ');
  });

  if (updates.size === 0) {
    return { divisions, logs: [] };
  }

  const nextDivisions = divisions.map((div) => {
    const patch = updates.get(div.id);
    return patch ? { ...div, ...patch } : div;
  });

  return { divisions: nextDivisions, logs: newLogs };
}