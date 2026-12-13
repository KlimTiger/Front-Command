import { useEffect, useState } from 'react';
import {
  advanceTime,
  createInitialTimeState,
  formatGameDateTime,
  setGameSpeed,
  togglePause,
} from './core/time/gameClock';
import {
  issueMoveOrder,
  stepMovement,
  toggleReserveStatus,
} from './core/movement/movementSystem';
import { stepLogistics } from './core/logistics/logisticsSystem';
import { stepCombat } from './core/combat/combatSystem';
import {
  completeOperation,
  evaluateOperations,
  startOperation,
} from './core/operations/operationsSystem';
import {
  INITIAL_DIVISIONS,
  INITIAL_NODES,
  INITIAL_OPERATIONS,
} from './data/mockScenario';
import type { GameSpeed, TimeState } from './shared/types/time';
import type {
  CampaignLogEntry,
  Division,
  Operation,
} from './shared/types/forces';

const SPEEDS: GameSpeed[] = [1, 2, 4, 8, 16];

export function App() {
  const [timeState, setTimeState] = useState<TimeState>(() =>
    createInitialTimeState('1941-06-22T04:00:00Z')
  );
  const [divisions, setDivisions] = useState<Division[]>(INITIAL_DIVISIONS);
  const [operations, setOperations] = useState<Operation[]>(INITIAL_OPERATIONS);
  const [selectedDivId, setSelectedDivId] = useState<string>('div-42-sd');
  const [activeTab, setActiveTab] = useState<'map' | 'ops'>('map');
  const [logs, setLogs] = useState<CampaignLogEntry[]>([]);

  const pushLogs = (entries: CampaignLogEntry[]) => {
    if (entries.length === 0) return;
    setLogs((prev) => [...entries, ...prev].slice(0, 40));
  };

  useEffect(() => {
    if (timeState.isPaused) return;

    let lastRealTime = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const delta = now - lastRealTime;
      lastRealTime = now;

      setTimeState((prevTime) => {
        const nextTime = advanceTime(prevTime, delta);
        const passedSimTicks = nextTime.simTicks - prevTime.simTicks;
        const passedCombatTicks = nextTime.combatTicks - prevTime.combatTicks;

        if (passedSimTicks > 0 || passedCombatTicks > 0) {
          const { dateStr, timeStr } = formatGameDateTime(nextTime.timestampMs);
          const label = `${dateStr}, ${timeStr}`;

          setDivisions((prevDivs) => {
            let updated = prevDivs;

            for (let i = 0; i < passedSimTicks; i++) {
              updated = stepMovement(updated, nextTime.timestampMs);
              updated = stepLogistics(updated, INITIAL_NODES);
            }

            const collectedLogs: CampaignLogEntry[] = [];
            for (let i = 0; i < passedCombatTicks; i++) {
              const combatRes = stepCombat(updated, label);
              updated = combatRes.divisions;
              if (combatRes.logs.length > 0) {
                collectedLogs.push(...combatRes.logs);
              }
            }

            setOperations((prevOps) => {
              const opRes = evaluateOperations(prevOps, updated, label);
              if (opRes.logs.length > 0) {
                pushLogs([...opRes.logs, ...collectedLogs]);
              } else if (collectedLogs.length > 0) {
                pushLogs(collectedLogs);
              }
              return opRes.operations;
            });

            return updated;
          });
        }

        return nextTime;
      });
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [timeState.isPaused, timeState.speed]);

  const { dateStr, timeStr, dayPhase } = formatGameDateTime(timeState.timestampMs);
  const labelNow = `${dateStr}, ${timeStr}`;

  const selectedDiv = divisions.find((d) => d.id === selectedDivId) ?? null;
  const currentNode = selectedDiv
    ? INITIAL_NODES.find((n) => n.id === selectedDiv.nodeId)
    : null;

  const handleNodeClick = (nodeId: string) => {
    if (!selectedDiv || selectedDiv.faction !== 'soviet') return;
    setDivisions((prev) => {
      const res = issueMoveOrder(prev, selectedDiv.id, nodeId, INITIAL_NODES);
      if (res.issued && res.divisionName && res.targetName) {
        pushLogs([
          {
            id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            timeLabel: labelNow,
            category: 'ПРИКАЗ',
            text: `Отдан приказ на марш: ${res.divisionName} → ${res.targetName}`,
          },
        ]);
      }
      return res.divisions;
    });
  };

  const handleToggleReserve = (div: Division) => {
    setDivisions((prev) => toggleReserveStatus(prev, div.id));
    const nextState = div.operationalStatus === 'В резерве' ? 'На передовой' : 'В резерве';
    pushLogs([
      {
        id: `res-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timeLabel: labelNow,
        category: 'РЕЗЕРВ',
        text: `${div.name}: статус изменён на «${nextState}»`,
      },
    ]);
  };

  return (
    <div
      style={{
        fontFamily: 'system-ui, sans-serif',
        padding: '20px',
        background: '#14171a',
        color: '#e6e8ea',
        minHeight: '100vh',
      }}
    >
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #2c3238',
          paddingBottom: '14px',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '20px', letterSpacing: '1px' }}>
              FRONT COMMAND — ШТАБ ФРОНТА
            </h1>
            <span style={{ fontSize: '13px', color: '#8b949e' }}>
              Западный фронт • Оперативный контур
            </span>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              onClick={() => setActiveTab('map')}
              style={{
                padding: '6px 12px',
                cursor: 'pointer',
                borderRadius: '4px',
                border: '1px solid #30363d',
                background: activeTab === 'map' ? '#26303d' : '#161b22',
                color: '#fff',
                fontWeight: activeTab === 'map' ? 600 : 400,
              }}
            >
              Карта и части
            </button>
            <button
              onClick={() => setActiveTab('ops')}
              style={{
                padding: '6px 12px',
                cursor: 'pointer',
                borderRadius: '4px',
                border: '1px solid #30363d',
                background: activeTab === 'ops' ? '#26303d' : '#161b22',
                color: '#fff',
                fontWeight: activeTab === 'ops' ? 600 : 400,
              }}
            >
              Операции ({operations.length})
            </button>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            background: '#1e2328',
            padding: '10px 16px',
            borderRadius: '8px',
            border: '1px solid #30363d',
          }}
        >
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700 }}>
              {dateStr} — {timeStr}
            </div>
            <div style={{ fontSize: '12px', color: '#9da5b4' }}>
              {dayPhase} • Ход: {timeState.simTicks} / Бой: {timeState.combatTicks}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              onClick={() => setTimeState((prev) => togglePause(prev))}
              style={{
                padding: '6px 12px',
                cursor: 'pointer',
                background: timeState.isPaused ? '#b62324' : '#2ea043',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                fontWeight: 600,
              }}
            >
              {timeState.isPaused ? 'ПАУЗА' : 'ИДЁТ'}
            </button>

            {SPEEDS.map((spd) => (
              <button
                key={spd}
                onClick={() => setTimeState((prev) => setGameSpeed(prev, spd))}
                style={{
                  padding: '6px 10px',
                  cursor: 'pointer',
                  background:
                    !timeState.isPaused && timeState.speed === spd
                      ? '#388bfd'
                      : '#21262d',
                  color: '#fff',
                  border: '1px solid #30363d',
                  borderRadius: '4px',
                }}
              >
                ×{spd}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 330px',
          gap: '20px',
          marginTop: '20px',
          alignItems: 'start',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {activeTab === 'map' ? (
            <div
              style={{
                background: '#1e2328',
                border: '1px solid #30363d',
                borderRadius: '8px',
                padding: '12px',
              }}
            >
              <div style={{ fontSize: '13px', color: '#8b949e', marginBottom: '8px' }}>
                Кликни по подсвеченному соседнему городу для отдачи приказа на марш
              </div>

              <svg
                viewBox="0 0 700 320"
                style={{
                  width: '100%',
                  height: 'auto',
                  background: '#101418',
                  borderRadius: '6px',
                  border: '1px solid #262c34',
                }}
              >
                {INITIAL_NODES.map((node) =>
                  node.neighbors.map((neighborId) => {
                    const target = INITIAL_NODES.find((n) => n.id === neighborId);
                    if (!target || node.id > neighborId) return null;
                    return (
                      <line
                        key={`${node.id}-${target.id}`}
                        x1={node.x}
                        y1={node.y}
                        x2={target.x}
                        y2={target.y}
                        stroke="#3b4450"
                        strokeWidth="2.5"
                        strokeDasharray="6 4"
                      />
                    );
                  })
                )}

                {INITIAL_NODES.map((node) => {
                  const isReachable =
                    currentNode?.neighbors.includes(node.id) ?? false;

                  return (
                    <g
                      key={node.id}
                      onClick={() => handleNodeClick(node.id)}
                      style={{ cursor: isReachable ? 'pointer' : 'default' }}
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isReachable ? 13 : 9}
                        fill={
                          node.isSupplyDepot
                            ? '#1b4721'
                            : isReachable
                              ? '#1f6feb'
                              : '#2d333b'
                        }
                        stroke={
                          node.isSupplyDepot
                            ? '#3fb950'
                            : isReachable
                              ? '#79c0ff'
                              : '#8b949e'
                        }
                        strokeWidth="2"
                      />
                      <text
                        x={node.x}
                        y={node.y - 18}
                        textAnchor="middle"
                        fill="#e6e8ea"
                        fontSize="13"
                        fontWeight="600"
                      >
                        {node.name} {node.isSupplyDepot ? '(СНАБЖЕНИЕ)' : ''}
                      </text>
                    </g>
                  );
                })}

                {divisions.map((div, idx) => {
                  const fromNode = INITIAL_NODES.find((n) => n.id === div.nodeId);
                  const toNode = div.targetNodeId
                    ? INITIAL_NODES.find((n) => n.id === div.targetNodeId)
                    : null;

                  if (!fromNode) return null;

                  const x = toNode
                    ? fromNode.x + (toNode.x - fromNode.x) * div.progress
                    : fromNode.x;
                  const y =
                    (toNode
                      ? fromNode.y + (toNode.y - fromNode.y) * div.progress
                      : fromNode.y) +
                    24 +
                    idx * 16;

                  const isSelected = div.id === selectedDivId;
                  const color = div.faction === 'soviet' ? '#f85149' : '#a371f7';

                  return (
                    <g
                      key={div.id}
                      onClick={() => setSelectedDivId(div.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      <rect
                        x={x - 75}
                        y={y - 10}
                        width="150"
                        height="18"
                        rx="3"
                        fill={isSelected ? '#26303d' : '#161b22'}
                        stroke={isSelected ? '#f0f6fc' : color}
                        strokeWidth={isSelected ? '2' : '1.2'}
                      />
                      <circle cx={x - 66} cy={y - 1} r="4" fill={color} />
                      <text x={x - 56} y={y + 3} fill="#e6e8ea" fontSize="10">
                        {div.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            <div
              style={{
                background: '#1e2328',
                border: '1px solid #30363d',
                borderRadius: '8px',
                padding: '14px',
              }}
            >
              <h3 style={{ marginTop: 0, fontSize: '15px' }}>Планирование операций</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {operations.map((op) => {
                  const targetName =
                    INITIAL_NODES.find((n) => n.id === op.targetNodeId)?.name ??
                    op.targetNodeId;
                  const assignedNames = op.divisionIds
                    .map((id) => divisions.find((d) => d.id === id)?.name ?? id)
                    .join(', ');

                  return (
                    <div
                      key={op.id}
                      style={{
                        padding: '12px',
                        background: '#161b22',
                        border: '1px solid #2c3238',
                        borderRadius: '6px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '14px' }}>
                          {op.name} — цель: {targetName}
                        </div>
                        <div style={{ fontSize: '12px', color: '#8b949e', marginTop: '4px' }}>
                          Силы: {assignedNames} • Статус: <strong>{op.status}</strong>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        {op.status === 'Готовится' && (
                          <button
                            onClick={() => {
                              setOperations((prev) => startOperation(prev, op.id));
                              pushLogs([
                                {
                                  id: `op-start-${op.id}-${Date.now()}`,
                                  timeLabel: labelNow,
                                  category: 'ОПЕРАЦИЯ',
                                  text: `Начата операция «${op.name}»`,
                                },
                              ]);
                            }}
                            style={{
                              padding: '6px 10px',
                              cursor: 'pointer',
                              background: '#238636',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '4px',
                              fontSize: '12px',
                            }}
                          >
                            Начать
                          </button>
                        )}
                        {op.status === 'Активна' && (
                          <button
                            onClick={() => {
                              setOperations((prev) => completeOperation(prev, op.id));
                              pushLogs([
                                {
                                  id: `op-stop-${op.id}-${Date.now()}`,
                                  timeLabel: labelNow,
                                  category: 'ОПЕРАЦИЯ',
                                  text: `Операция «${op.name}» завершена приказом штаба`,
                                },
                              ]);
                            }}
                            style={{
                              padding: '6px 10px',
                              cursor: 'pointer',
                              background: '#30363d',
                              color: '#fff',
                              border: 'none',
                              borderRadius: '4px',
                              fontSize: '12px',
                            }}
                          >
                            Завершить
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Журнал кампании */}
          <div
            style={{
              background: '#1e2328',
              border: '1px solid #30363d',
              borderRadius: '8px',
              padding: '12px',
            }}
          >
            <h3 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#8b949e' }}>
              Журнал штаба
            </h3>
            {logs.length === 0 ? (
              <div style={{ fontSize: '12px', color: '#6e7681' }}>
                Событий пока нет.
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: '12px',
                  fontFamily: 'monospace',
                }}
              >
                {logs.map((entry) => (
                  <div key={entry.id} style={{ color: '#e6e8ea' }}>
                    <span style={{ color: '#8b949e' }}>[{entry.timeLabel}]</span>{' '}
                    <span style={{ color: '#79c0ff' }}>[{entry.category}]</span>{' '}
                    {entry.text}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Панель соединений */}
        <div
          style={{
            background: '#1e2328',
            border: '1px solid #30363d',
            borderRadius: '8px',
            padding: '14px',
          }}
        >
          <h3 style={{ marginTop: 0, fontSize: '15px' }}>Соединения</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {divisions.map((div) => {
              const fromName =
                INITIAL_NODES.find((n) => n.id === div.nodeId)?.name ?? div.nodeId;
              const toName = div.targetNodeId
                ? INITIAL_NODES.find((n) => n.id === div.targetNodeId)?.name
                : null;
              const pendingTargetName = div.pendingOrder
                ? INITIAL_NODES.find((n) => n.id === div.pendingOrder?.targetNodeId)
                    ?.name
                : null;

              let statusText = `Позиция: ${fromName} • ${div.operationalStatus}`;
              let statusColor = '#9da5b4';

              if (div.pendingOrder) {
                statusText = `Приказ → ${pendingTargetName} (через ${div.pendingOrder.remainingTicks} ход.)`;
                statusColor = '#d29922';
              } else if (toName) {
                statusText = `Марш: ${fromName} → ${toName} (${Math.round(div.progress * 100)}%)`;
                statusColor = '#79c0ff';
              }

              const canToggleReserve =
                div.faction === 'soviet' && !div.targetNodeId && !div.pendingOrder;

              return (
                <div
                  key={div.id}
                  onClick={() => setSelectedDivId(div.id)}
                  style={{
                    padding: '10px',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    background: div.id === selectedDivId ? '#262f3a' : '#161b22',
                    border:
                      div.id === selectedDivId
                        ? '1px solid #58a6ff'
                        : '1px solid #2c3238',
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: '13px' }}>
                    {div.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#c9d1d9', marginTop: '3px' }}>
                    Ком.: {div.commander.name} • {div.commander.trait} (компетенция {div.commander.competence})
                  </div>
                  <div style={{ fontSize: '12px', color: '#8b949e', marginTop: '3px' }}>
                    Людей: {div.strength} • Припасы: {div.supplies}%
                  </div>
                  <div
                    style={{
                      fontSize: '12px',
                      color: div.hasSupplyLine ? '#3fb950' : '#f85149',
                      marginTop: '2px',
                    }}
                  >
                    Снабжение: {div.hasSupplyLine ? 'подключено к тылу' : 'нет связи с базой'}
                  </div>
                  <div style={{ fontSize: '12px', color: statusColor, marginTop: '3px' }}>
                    {statusText}
                  </div>

                  {canToggleReserve && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleReserve(div);
                      }}
                      style={{
                        marginTop: '8px',
                        padding: '4px 8px',
                        fontSize: '11px',
                        cursor: 'pointer',
                        background: '#21262d',
                        color: '#e6e8ea',
                        border: '1px solid #30363d',
                        borderRadius: '4px',
                      }}
                    >
                      {div.operationalStatus === 'В резерве'
                        ? 'Вывести на передовую'
                        : 'Перевести в резерв'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;