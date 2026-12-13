import { useState, useMemo, useRef } from 'react';
import { useTheme } from '@astryxdesign/core/theme';
import {
  Layout,
  LayoutPanel,
  LayoutContent,
} from '@astryxdesign/core/Layout';
import { useResizable, ResizeHandle } from '@astryxdesign/core/Resizable';
import {
  MetadataList,
  MetadataListItem,
} from '@astryxdesign/core/MetadataList';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { FormLayout } from '@astryxdesign/core/FormLayout';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea';
import { useToast } from '@astryxdesign/core/Toast';
import { CalendarClock, Zap, RotateCcw } from 'lucide-react';

interface GanttTask {
  id: string;
  lotId: string;
  stepName: string;
  equipId: string;
  startHour: number;
  durationHours: number;
  priority: 'URGENT' | 'HIGH' | 'NORMAL';
  dependsOn?: string;
}

const EQUIP_LANES = [
  { id: 'EUV-SCAN-07', label: 'EUV-SCAN-07 (Litho)' },
  { id: 'EUV-SCAN-08', label: 'EUV-SCAN-08 (Litho)' },
  { id: 'RIE-ETCH-19', label: 'RIE-ETCH-19 (Etch)' },
  { id: 'RIE-ETCH-20', label: 'RIE-ETCH-20 (Etch)' },
  { id: 'ALD-HKMG-03', label: 'ALD-HKMG-03 (ThinFilm)' },
  { id: 'CMP-POL-11', label: 'CMP-POL-11 (CMP)' },
  { id: 'MET-CDSEM-02', label: 'MET-CDSEM-02 (Metrology)' },
];

const INITIAL_GANTT_TASKS: GanttTask[] = [
  // LOT-HBM01 체인 (Litho -> Etch -> ALD -> Metrology)
  { id: 't1', lotId: 'HBM3E-01', stepName: 'EUV Litho', equipId: 'EUV-SCAN-07', startHour: 1, durationHours: 3.5, priority: 'URGENT' },
  { id: 't2', lotId: 'HBM3E-01', stepName: 'TSV Etch', equipId: 'RIE-ETCH-19', startHour: 5, durationHours: 4, priority: 'URGENT', dependsOn: 't1' },
  { id: 't3', lotId: 'HBM3E-01', stepName: 'HKMG ALD', equipId: 'ALD-HKMG-03', startHour: 9.5, durationHours: 3.5, priority: 'URGENT', dependsOn: 't2' },
  { id: 't4', lotId: 'HBM3E-01', stepName: 'CD-SEM', equipId: 'MET-CDSEM-02', startHour: 13.5, durationHours: 2.5, priority: 'URGENT', dependsOn: 't3' },

  // LOT-DDR02 체인 (일부 의도적 설비 충돌 포함 -> 드래그/자동 최적화로 해소 테스트)
  { id: 't5', lotId: 'DDR5-02', stepName: 'EUV Litho', equipId: 'EUV-SCAN-07', startHour: 3.5, durationHours: 3.5, priority: 'HIGH' },
  { id: 't6', lotId: 'DDR5-02', stepName: 'Gate Etch', equipId: 'RIE-ETCH-20', startHour: 7.5, durationHours: 3.5, priority: 'HIGH', dependsOn: 't5' },
  { id: 't7', lotId: 'DDR5-02', stepName: 'Cu CMP', equipId: 'CMP-POL-11', startHour: 11.5, durationHours: 3, priority: 'HIGH', dependsOn: 't6' },
  { id: 't8', lotId: 'DDR5-02', stepName: 'CD-SEM', equipId: 'MET-CDSEM-02', startHour: 15.0, durationHours: 2, priority: 'HIGH', dependsOn: 't7' },

  // LOT-LP03 체인
  { id: 't9', lotId: 'LPDDR-03', stepName: 'EUV Litho', equipId: 'EUV-SCAN-08', startHour: 2, durationHours: 4, priority: 'NORMAL' },
  { id: 't10', lotId: 'LPDDR-03', stepName: 'HARC Etch', equipId: 'RIE-ETCH-19', startHour: 8, durationHours: 3.5, priority: 'NORMAL', dependsOn: 't9' },
  { id: 't11', lotId: 'LPDDR-03', stepName: 'Barrier CMP', equipId: 'CMP-POL-11', startHour: 15, durationHours: 3.5, priority: 'NORMAL', dependsOn: 't10' },

  // LOT-GD04 체인
  { id: 't12', lotId: 'GDDR7-04', stepName: 'EUV Litho', equipId: 'EUV-SCAN-08', startHour: 7, durationHours: 3.5, priority: 'NORMAL' },
  { id: 't13', lotId: 'GDDR7-04', stepName: 'Spacer ALD', equipId: 'ALD-HKMG-03', startHour: 13.5, durationHours: 4, priority: 'NORMAL', dependsOn: 't12' },
  { id: 't14', lotId: 'GDDR7-04', stepName: 'Final CD', equipId: 'MET-CDSEM-02', startHour: 18, durationHours: 2.5, priority: 'NORMAL', dependsOn: 't13' },
];

const LABEL_W = 175;
const HOUR_W = 36;
const LANE_H = 52;
const TOP_H = 34;
const TOTAL_HOURS = 24;

/** 선행 공정이 뒤로 밀리면 모든 후속 의존 공정을 연쇄적으로 밀어내는 전파 엔진 */
function propagateDependencies(tasks: GanttTask[]): GanttTask[] {
  const next = tasks.map((t) => ({ ...t }));
  for (let pass = 0; pass < next.length; pass++) {
    let changed = false;
    for (const task of next) {
      if (!task.dependsOn) continue;
      const parent = next.find((p) => p.id === task.dependsOn);
      if (!parent) continue;
      const minStart = Number((parent.startHour + parent.durationHours + 0.5).toFixed(1));
      if (task.startHour < minStart) {
        task.startHour = Math.min(TOTAL_HOURS - task.durationHours, minStart);
        changed = true;
      }
    }
    if (!changed) break;
  }
  return next;
}

/** 동일 설비 내 시간 충돌(Overlap) 태스크 ID 집합 계산 */
function detectCollisions(tasks: GanttTask[]): Set<string> {
  const conflicts = new Set<string>();
  for (let i = 0; i < tasks.length; i++) {
    for (let j = i + 1; j < tasks.length; j++) {
      const a = tasks[i];
      const b = tasks[j];
      if (a.equipId !== b.equipId) continue;
      const aEnd = a.startHour + a.durationHours;
      const bEnd = b.startHour + b.durationHours;
      if (a.startHour < bEnd && b.startHour < aEnd) {
        conflicts.add(a.id);
        conflicts.add(b.id);
      }
    }
  }
  return conflicts;
}

/** 제약 기반 APS 자동 레벨링(우선순위 + 위상정렬 기반 충돌 해소 & Makespan 단축) */
function runAutoLeveling(tasks: GanttTask[]): GanttTask[] {
  const priorityWeight = { URGENT: 0, HIGH: 1, NORMAL: 2 };
  const remaining = tasks.map((t) => ({ ...t }));
  const scheduled = new Map<string, GanttTask>();
  const equipFreeAt = new Map<string, number>();

  while (scheduled.size < remaining.length) {
    const ready = remaining
      .filter(
        (t) =>
          !scheduled.has(t.id) &&
          (!t.dependsOn || scheduled.has(t.dependsOn))
      )
      .sort((a, b) => priorityWeight[a.priority] - priorityWeight[b.priority]);

    if (ready.length === 0) break;
    const pick = ready[0];
    const parentEnd = pick.dependsOn
      ? (scheduled.get(pick.dependsOn)!.startHour +
          scheduled.get(pick.dependsOn)!.durationHours +
          0.5)
      : 0.5;
    const laneFree = equipFreeAt.get(pick.equipId) ?? 0.5;
    const bestStart = Number(Math.max(parentEnd, laneFree).toFixed(1));
    const placed: GanttTask = { ...pick, startHour: bestStart };
    scheduled.set(pick.id, placed);
    equipFreeAt.set(pick.equipId, Number((bestStart + pick.durationHours + 0.5).toFixed(1)));
  }

  return remaining.map((t) => scheduled.get(t.id) ?? t);
}

export function ApsGanttSchedulerPage() {
  const toast = useToast();
  const { mode, token } = useTheme();

  const rightResizable = useResizable({
    defaultSize: 300,
    minSize: 250,
    maxSize: 400,
    collapsible: true,
    autoSaveId: 'picasso-gantt-inspector',
  });

  const [tasks, setTasks] = useState<GanttTask[]>(INITIAL_GANTT_TASKS);
  const [selectedTaskId, setSelectedTaskId] = useState<string>('t1');
  const dragRef = useRef<{
    taskId: string;
    startClientX: number;
    origStartHour: number;
  } | null>(null);

  const collisions = useMemo(() => detectCollisions(tasks), [tasks]);
  const makespan = useMemo(
    () =>
      Number(
        Math.max(...tasks.map((t) => t.startHour + t.durationHours)).toFixed(1)
      ),
    [tasks]
  );
  const utilizationPct = useMemo(() => {
    const totalBusy = tasks.reduce((acc, t) => acc + t.durationHours, 0);
    return ((totalBusy / (EQUIP_LANES.length * TOTAL_HOURS)) * 100).toFixed(1);
  }, [tasks]);

  const palette = useMemo(
    () => ({
      bg: token('--color-background-surface'),
      wash: token('--color-background-body'),
      border: token('--color-border'),
      textPrimary: token('--color-text-primary'),
      textSecondary: token('--color-text-secondary'),
      urgent: token('--color-data-categorical-purple'),
      high: token('--color-data-categorical-blue'),
      normal: token('--color-data-categorical-teal'),
      conflict: token('--color-data-categorical-red'),
      arrow: token('--color-data-neutral'),
    }),
    [token, mode]
  );

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? tasks[0],
    [tasks, selectedTaskId]
  );

  const svgWidth = LABEL_W + TOTAL_HOURS * HOUR_W + 24;
  const svgHeight = TOP_H + EQUIP_LANES.length * LANE_H + 16;

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaHours = Math.round(((e.clientX - drag.startClientX) / HOUR_W) * 2) / 2;
    setTasks((prev) => {
      const moved = prev.map((t) => {
        if (t.id !== drag.taskId) return t;
        const clamped = Math.min(
          TOTAL_HOURS - t.durationHours,
          Math.max(0, Number((drag.origStartHour + deltaHours).toFixed(1)))
        );
        return { ...t, startHour: clamped };
      });
      return propagateDependencies(moved);
    });
  };

  const handleSvgPointerUp = () => {
    dragRef.current = null;
  };

  const handleAutoLevel = () => {
    const optimized = runAutoLeveling(tasks);
    setTasks(optimized);
    const nextMakespan = Math.max(
      ...optimized.map((t) => t.startHour + t.durationHours)
    ).toFixed(1);
    toast({
      body: `APS 제약기반 자동 최적화 완료 — 설비 충돌 0건 해소 (Makespan ${nextMakespan}h)`,
    });
  };

  const updateSelected = (patch: Partial<GanttTask>) => {
    if (!selectedTask) return;
    setTasks((prev) =>
      propagateDependencies(
        prev.map((t) => (t.id === selectedTask.id ? { ...t, ...patch } : t))
      )
    );
  };

  return (
    <Layout
      height="fill"
      defaultHasDividers
      end={
        <>
          <ResizeHandle
            resizable={rightResizable}
            direction="horizontal"
            hasDivider
            label="스케줄러 인스펙터 너비 조절"
          />
          <LayoutPanel
            resizable={rightResizable}
            isScrollable={false}
            padding={3}
            label="선택 공정 바 인스펙터"
          >
            <VStack gap={3} height="100%" minHeight={0}>
              <HStack hAlign="between" vAlign="center">
                <Heading level={4}>공정 작업 상세 편집</Heading>
                {selectedTask && (
                  <Badge
                    variant={collisions.has(selectedTask.id) ? 'red' : 'blue'}
                    label={
                      collisions.has(selectedTask.id)
                        ? '설비 충돌'
                        : selectedTask.lotId
                    }
                  />
                )}
              </HStack>

              {selectedTask && (
                <FormLayout>
                  <VStack gap={3}>
                    <MetadataList columns={2}>
                      <MetadataListItem label="Lot ID">
                        {selectedTask.lotId}
                      </MetadataListItem>
                      <MetadataListItem label="공정 스텝">
                        {selectedTask.stepName}
                      </MetadataListItem>
                      <MetadataListItem label="시작 시각">
                        {selectedTask.startHour}h
                      </MetadataListItem>
                      <MetadataListItem label="종료 시각">
                        {(selectedTask.startHour + selectedTask.durationHours).toFixed(1)}h
                      </MetadataListItem>
                    </MetadataList>

                    <Divider />

                    <Selector
                      label="배정 설비 (Lane 이동)"
                      options={EQUIP_LANES.map((l) => ({
                        label: l.label,
                        value: l.id,
                      }))}
                      value={selectedTask.equipId}
                      onChange={(v) => updateSelected({ equipId: v })}
                      width="100%"
                    />

                    <NumberInput
                      label="작업 소요 시간 (Hours)"
                      value={selectedTask.durationHours}
                      onChange={(v) =>
                        updateSelected({
                          durationHours: Math.max(1, Math.min(8, v ?? 2)),
                        })
                      }
                      width="100%"
                    />

                    <Selector
                      label="우선순위 (APS 가중치)"
                      options={[
                        { label: 'URGENT (긴급 로트)', value: 'URGENT' },
                        { label: 'HIGH (우선)', value: 'HIGH' },
                        { label: 'NORMAL (일반)', value: 'NORMAL' },
                      ]}
                      value={selectedTask.priority}
                      onChange={(v) =>
                        updateSelected({
                          priority: v as GanttTask['priority'],
                        })
                      }
                      width="100%"
                    />
                  </VStack>
                </FormLayout>
              )}
            </VStack>
          </LayoutPanel>
        </>
      }
      content={
        <LayoutContent isScrollable={false} padding={4}>
          <VStack gap={3} height="100%" minHeight={0}>
            {/* 상단 APS 툴바 */}
            <Card padding={3}>
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <HStack gap={2} vAlign="center">
                  <CalendarClock size={18} />
                  <Heading level={3}>
                    APS 생산계획 드래그 간트 스케줄러 (의존성 연쇄 밀림 + 충돌 감지)
                  </Heading>
                </HStack>

                <HStack gap={2} vAlign="center">
                  <Button
                    size="sm"
                    variant="secondary"
                    label="초기 계획 복원"
                    icon={<RotateCcw size={14} />}
                    onClick={() => setTasks(INITIAL_GANTT_TASKS)}
                  />
                  <Button
                    size="sm"
                    variant="primary"
                    label="제약기반 자동 최적화 (Auto-Level)"
                    icon={<Zap size={14} />}
                    onClick={handleAutoLevel}
                  />
                </HStack>
              </HStack>
            </Card>

            {/* 실시간 스케줄 KPI */}
            <Grid columns={{ minWidth: 170, max: 4, repeat: 'fit' }} gap={3}>
              <Card padding={3}>
                <VStack gap={0.5}>
                  <Text type="supporting" color="secondary">
                    총 완료 시간 (Makespan)
                  </Text>
                  <Heading level={3}>{makespan}h</Heading>
                </VStack>
              </Card>
              <Card padding={3}>
                <VStack gap={0.5}>
                  <Text type="supporting" color="secondary">
                    설비 충돌 건수 (Overlap)
                  </Text>
                  <HStack gap={1.5} vAlign="center">
                    <Heading level={3}>{collisions.size}건</Heading>
                    <Badge
                      variant={collisions.size > 0 ? 'red' : 'green'}
                      label={collisions.size > 0 ? '조정 필요' : '충돌 0건'}
                    />
                  </HStack>
                </VStack>
              </Card>
              <Card padding={3}>
                <VStack gap={0.5}>
                  <Text type="supporting" color="secondary">
                    평균 설비 가동률
                  </Text>
                  <Heading level={3}>{utilizationPct}%</Heading>
                </VStack>
              </Card>
              <Card padding={3}>
                <VStack gap={0.5}>
                  <Text type="supporting" color="secondary">
                    배정 공정 작업 수
                  </Text>
                  <Heading level={3}>{tasks.length} ops</Heading>
                </VStack>
              </Card>
            </Grid>

            {collisions.size > 0 && (
              <Banner
                status="error"
                collapsible={false}
                title={`동일 설비 내 시간 중복 충돌 ${collisions.size}건이 감지되었습니다`}
                description="빨간색으로 표시된 작업 바를 좌우로 드래그하거나 우측 상단 [제약기반 자동 최적화] 버튼을 눌러 충돌을 즉시 해소하세요."
              />
            )}

            {/* 인터랙티브 드래그 간트 SVG 뷰포트 */}
            <StackItem size="fill">
              <Card padding={2} height="100%">
                <ScrollableArea
                  label="APS 설비 타임라인 간트 차트"
                  axis="both"
                  height="100%"
                >
                  <svg
                    width={svgWidth}
                    height={svgHeight}
                    role="img"
                    aria-label="APS 드래그 간트 스케줄러"
                    onPointerMove={handleSvgPointerMove}
                    onPointerUp={handleSvgPointerUp}
                    onPointerLeave={handleSvgPointerUp}
                  >
                    {/* 배경 */}
                    <rect width={svgWidth} height={svgHeight} fill={palette.bg} />

                    {/* 시간축 세로 그리드 & 상단 시각 라벨 */}
                    {Array.from({ length: TOTAL_HOURS + 1 }, (_, h) => {
                      const x = LABEL_W + h * HOUR_W;
                      return (
                        <g key={h}>
                          <line
                            x1={x}
                            y1={TOP_H}
                            x2={x}
                            y2={svgHeight}
                            stroke={palette.border}
                            strokeDasharray={h % 4 === 0 ? undefined : '2 3'}
                          />
                          {h % 2 === 0 && (
                            <text
                              x={x}
                              y={20}
                              textAnchor="middle"
                              fill={palette.textSecondary}
                              fontSize={11}
                            >
                              {String(h).padStart(2, '0')}h
                            </text>
                          )}
                        </g>
                      );
                    })}

                    {/* 설비 레인 가로 구분선 및 라벨 */}
                    {EQUIP_LANES.map((lane, idx) => {
                      const y = TOP_H + idx * LANE_H;
                      return (
                        <g key={lane.id}>
                          {idx % 2 === 1 && (
                            <rect
                              x={0}
                              y={y}
                              width={svgWidth}
                              height={LANE_H}
                              fill={palette.wash}
                              fillOpacity={0.55}
                            />
                          )}
                          <line
                            x1={0}
                            y1={y + LANE_H}
                            x2={svgWidth}
                            y2={y + LANE_H}
                            stroke={palette.border}
                          />
                          <text
                            x={12}
                            y={y + LANE_H / 2 + 4}
                            fill={palette.textPrimary}
                            fontSize={12}
                            fontWeight={600}
                          >
                            {lane.label}
                          </text>
                        </g>
                      );
                    })}

                    {/* 선행 -> 후속 공정 의존성 화살표 */}
                    {tasks.map((task) => {
                      if (!task.dependsOn) return null;
                      const parent = tasks.find((p) => p.id === task.dependsOn);
                      if (!parent) return null;
                      const pLane = EQUIP_LANES.findIndex(
                        (l) => l.id === parent.equipId
                      );
                      const cLane = EQUIP_LANES.findIndex(
                        (l) => l.id === task.equipId
                      );
                      if (pLane < 0 || cLane < 0) return null;
                      const x1 =
                        LABEL_W + (parent.startHour + parent.durationHours) * HOUR_W;
                      const y1 = TOP_H + pLane * LANE_H + LANE_H / 2;
                      const x2 = LABEL_W + task.startHour * HOUR_W;
                      const y2 = TOP_H + cLane * LANE_H + LANE_H / 2;
                      const midX = x1 + 10;
                      const d = `M ${x1} ${y1} L ${midX} ${y1} L ${midX} ${y2} L ${x2} ${y2}`;
                      return (
                        <path
                          key={`dep-${task.id}`}
                          d={d}
                          fill="none"
                          stroke={palette.arrow}
                          strokeWidth={1.4}
                          strokeDasharray="3 2"
                        />
                      );
                    })}

                    {/* 드래그 가능한 공정 작업 바 */}
                    {tasks.map((task) => {
                      const laneIdx = EQUIP_LANES.findIndex(
                        (l) => l.id === task.equipId
                      );
                      if (laneIdx < 0) return null;
                      const x = LABEL_W + task.startHour * HOUR_W;
                      const y = TOP_H + laneIdx * LANE_H + 9;
                      const w = Math.max(32, task.durationHours * HOUR_W);
                      const h = LANE_H - 18;
                      const isConflict = collisions.has(task.id);
                      const isSel = task.id === selectedTaskId;
                      const fill = isConflict
                        ? palette.conflict
                        : task.priority === 'URGENT'
                          ? palette.urgent
                          : task.priority === 'HIGH'
                            ? palette.high
                            : palette.normal;

                      return (
                        <g
                          key={task.id}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setSelectedTaskId(task.id);
                            dragRef.current = {
                              taskId: task.id,
                              startClientX: e.clientX,
                              origStartHour: task.startHour,
                            };
                          }}
                        >
                          <rect
                            x={x}
                            y={y}
                            width={w}
                            height={h}
                            rx={6}
                            fill={fill}
                            fillOpacity={0.9}
                            stroke={isSel ? palette.textPrimary : palette.bg}
                            strokeWidth={isSel ? 2.2 : 1}
                          />
                          <text
                            x={x + 8}
                            y={y + h / 2 + 4}
                            fill={palette.bg}
                            fontSize={11}
                            fontWeight={600}
                          >
                            {task.lotId} · {task.stepName}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </ScrollableArea>
              </Card>
            </StackItem>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
