import { ScenarioDataSchema, type ScenarioData } from './schemas';
import type { Division, MapNode, Operation } from '../shared/types/forces';

const RAW_SCENARIO = {
  nodes: [
    {
      id: 'brest',
      name: 'Брест',
      x: 110,
      y: 190,
      neighbors: ['kobrin', 'baranovichi'],
    },
    {
      id: 'kobrin',
      name: 'Кобрин',
      x: 230,
      y: 230,
      neighbors: ['brest', 'baranovichi'],
    },
    {
      id: 'baranovichi',
      name: 'Барановичи',
      x: 380,
      y: 170,
      neighbors: ['brest', 'kobrin', 'minsk'],
    },
    {
      id: 'minsk',
      name: 'Минск',
      x: 560,
      y: 120,
      neighbors: ['baranovichi'],
      isSupplyDepot: true,
    },
  ],
  divisions: [
    {
      id: 'div-42-sd',
      name: '42-я стрелковая див.',
      faction: 'soviet',
      commander: {
        id: 'cmd-lazarev',
        name: 'И. С. Лазарев',
        competence: 6,
        trait: 'Агрессивный',
      },
      strength: 10500,
      supplies: 90,
      hasSupplyLine: true,
      operationalStatus: 'На передовой',
      nodeId: 'brest',
      targetNodeId: null,
      progress: 0,
      pendingOrder: null,
    },
    {
      id: 'div-28-sd',
      name: '28-я стрелковая див.',
      faction: 'soviet',
      commander: {
        id: 'cmd-popov',
        name: 'В. А. Попов',
        competence: 7,
        trait: 'Осторожный',
      },
      strength: 11000,
      supplies: 95,
      hasSupplyLine: true,
      operationalStatus: 'В резерве',
      nodeId: 'baranovichi',
      targetNodeId: null,
      progress: 0,
      pendingOrder: null,
    },
    {
      id: 'div-31-inf',
      name: '31-я пехотная див. (вермахт)',
      faction: 'german',
      commander: {
        id: 'cmd-kael',
        name: 'К. Каль',
        competence: 7,
        trait: 'Инициативный',
      },
      strength: 12000,
      supplies: 100,
      hasSupplyLine: false,
      operationalStatus: 'На передовой',
      nodeId: 'kobrin',
      targetNodeId: null,
      progress: 0,
      pendingOrder: null,
    },
  ],
  operations: [
    {
      id: 'op-kobrin-counter',
      name: 'Удар на Кобрин',
      targetNodeId: 'kobrin',
      divisionIds: ['div-42-sd'],
      status: 'Готовится',
    },
  ],
};

const parsed: ScenarioData = ScenarioDataSchema.parse(RAW_SCENARIO);

export const INITIAL_NODES: MapNode[] = parsed.nodes;
export const INITIAL_DIVISIONS: Division[] = parsed.divisions;
export const INITIAL_OPERATIONS: Operation[] = parsed.operations;