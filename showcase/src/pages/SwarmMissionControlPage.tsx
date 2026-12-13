import { useState, useMemo, useEffect, useRef } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Layout,
  LayoutContent,
  LayoutFooter,
} from '@astryxdesign/core/Layout';
import { ChatToolCalls } from '@astryxdesign/core/Chat';
import { CodeBlock } from '@astryxdesign/core/CodeBlock';
import {
  MetadataList,
  MetadataListItem,
} from '@astryxdesign/core/MetadataList';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Divider } from '@astryxdesign/core/Divider';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { useToast } from '@astryxdesign/core/Toast';
import {
  Cpu,
  Play,
  Pause,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Zap,
} from 'lucide-react';

const SWARM_COLORS = {
  tokens: 'var(--color-data-categorical-blue)',
  cost: 'var(--color-data-categorical-purple)',
  grid: 'var(--color-border)',
  axis: 'var(--color-text-secondary)',
} as const;

type KanbanStage = 'queued' | 'running' | 'hitl' | 'done';

interface AgentTask {
  id: string;
  agentName: string;
  role: string;
  title: string;
  stage: KanbanStage;
  progress: number;
  tokensUsed: number;
  costUsd: number;
  requiresApproval: boolean;
  riskAction?: string;
  patchPreview?: string;
  toolCalls: Array<{
    key: string;
    name: string;
    target: string;
    status: 'complete' | 'running' | 'pending' | 'error';
    duration?: string;
    additions?: number;
    deletions?: number;
  }>;
}

interface TelemetryPoint {
  tick: string;
  tokensK: number;
  costCents: number;
}

const INITIAL_TASKS: AgentTask[] = [
  {
    id: 'SW-01',
    agentName: 'spc-sentinel-1',
    role: 'FDC 감시',
    title: 'M16 EUV-07 Gate CD 드리프트 근본원인 3중 교차검증',
    stage: 'hitl',
    progress: 78,
    tokensUsed: 18420,
    costUsd: 0.14,
    requiresApproval: true,
    riskAction: 'MES 레시피 APC Dose Offset -0.32nm 운영 반영',
    patchPreview: `--- recipe/DDR5-1B-GATE-L1.yaml (prod)
+++ recipe/DDR5-1B-GATE-L1.yaml (proposed)
@@ -14,3 +14,3 @@
 apc_control:
-  dose_offset_nm: 0.00
+  dose_offset_nm: -0.32
   ewma_lambda: 0.40`,
    toolCalls: [
      { key: 't1', name: 'query_fdc_stream', target: 'EUV-SCAN-07 CH-A', status: 'complete', duration: '210ms' },
      { key: 't2', name: 'propose_recipe_patch', target: 'DDR5-1B-GATE-L1.yaml', status: 'complete', duration: '340ms', additions: 1, deletions: 1 },
      { key: 't3', name: 'deploy_mes_recipe', target: 'awaiting human approval', status: 'pending' },
    ],
  },
  {
    id: 'SW-02',
    agentName: 'sql-optimizer-2',
    role: 'DB 튜닝',
    title: 'BigQuery 수율 마트 파티션 재설계 및 쿼리 비용 42% 절감',
    stage: 'hitl',
    progress: 85,
    tokensUsed: 24100,
    costUsd: 0.19,
    requiresApproval: true,
    riskAction: 'PROD_MART 테이블 클러스터링 DDL 실행',
    patchPreview: `ALTER TABLE mes_prod_mart.wafer_yield_daily
SET OPTIONS (
  require_partition_filter = true
);
-- 예상 월간 스캔 비용 절감: $1,840 -> $1,060 (-42.4%)`,
    toolCalls: [
      { key: 's1', name: 'analyze_query_plan', target: 'mes_prod_mart.wafer_yield_daily', status: 'complete', duration: '490ms' },
      { key: 's2', name: 'dry_run_ddl', target: '0 errors, 42% byte reduction', status: 'complete', duration: '180ms' },
      { key: 's3', name: 'execute_prod_ddl', target: 'HITL gate locked', status: 'pending' },
    ],
  },
  {
    id: 'SW-03',
    agentName: 'yield-crawler-3',
    role: '데이터 수집',
    title: 'HBM3E 12H 웨이퍼 맵 빈(Bin) 패턴 클러스터링 자동 분류',
    stage: 'running',
    progress: 62,
    tokensUsed: 12900,
    costUsd: 0.09,
    requiresApproval: false,
    toolCalls: [
      { key: 'y1', name: 'fetch_wafer_bins', target: 'lot_range=26120..26145', status: 'complete', duration: '320ms' },
      { key: 'y2', name: 'run_edge_ring_classifier', target: '600 wafers', status: 'running' },
    ],
  },
  {
    id: 'SW-04',
    agentName: 'eco-auditor-4',
    role: '규정 감사',
    title: 'ECO-2026-0412 신뢰성 평가 보고서 누락 항목 자동 점검',
    stage: 'running',
    progress: 45,
    tokensUsed: 9400,
    costUsd: 0.07,
    requiresApproval: false,
    toolCalls: [
      { key: 'e1', name: 'parse_qual_report', target: 'ECO-2026-0412.pdf', status: 'complete', duration: '280ms' },
      { key: 'e2', name: 'verify_sop_checklist', target: 'SOP-QA-018 (14 rules)', status: 'running' },
    ],
  },
  {
    id: 'SW-05',
    agentName: 'pm-scheduler-5',
    role: '설비 보전',
    title: 'ALD 챔버 PM 주기 최적화 및 가동률 시뮬레이션',
    stage: 'queued',
    progress: 0,
    tokensUsed: 1200,
    costUsd: 0.01,
    requiresApproval: false,
    toolCalls: [
      { key: 'p1', name: 'queue_worker', target: 'waiting for slot', status: 'pending' },
    ],
  },
  {
    id: 'SW-06',
    agentName: 'doc-reporter-6',
    role: '보고서 생성',
    title: '주간 임원 보고용 Fab 수율·가동률 요약 리포트 초안 작성',
    stage: 'queued',
    progress: 0,
    tokensUsed: 800,
    costUsd: 0.01,
    requiresApproval: false,
    toolCalls: [
      { key: 'd1', name: 'queue_worker', target: 'waiting for SW-03', status: 'pending' },
    ],
  },
  {
    id: 'SW-07',
    agentName: 'alert-triager-7',
    role: '알람 분류',
    title: '중복 FDC 노이즈 알람 142건 자동 병합 및 우선순위 재산정',
    stage: 'done',
    progress: 100,
    tokensUsed: 15200,
    costUsd: 0.11,
    requiresApproval: false,
    toolCalls: [
      { key: 'a1', name: 'dedupe_alerts', target: '142 -> 4 incidents', status: 'complete', duration: '160ms' },
      { key: 'a2', name: 'sync_oncall_board', target: 'M16-Fab-Ops', status: 'complete', duration: '95ms' },
    ],
  },
  {
    id: 'SW-08',
    agentName: 'test-verifier-8',
    role: '품질 검증',
    title: 'Astryx UI 순수도 검증 및 회귀 테스트 48건 통과 확인',
    stage: 'done',
    progress: 100,
    tokensUsed: 11300,
    costUsd: 0.08,
    requiresApproval: false,
    toolCalls: [
      { key: 'v1', name: 'run_purity_validator', target: 'ERROR: 0, WARNING: 0', status: 'complete', duration: '110ms' },
    ],
  },
];

const INITIAL_TELEMETRY: TelemetryPoint[] = [
  { tick: 'T-5', tokensK: 42, costCents: 31 },
  { tick: 'T-4', tokensK: 54, costCents: 40 },
  { tick: 'T-3', tokensK: 67, costCents: 49 },
  { tick: 'T-2', tokensK: 79, costCents: 58 },
  { tick: 'T-1', tokensK: 88, costCents: 65 },
  { tick: '현재', tokensK: 93, costCents: 70 },
];

const KANBAN_COLUMNS: Array<{
  id: KanbanStage;
  title: string;
  badgeVariant: 'neutral' | 'blue' | 'orange' | 'green';
}> = [
  { id: 'queued', title: '1. 대기 (Queued)', badgeVariant: 'neutral' },
  { id: 'running', title: '2. 자율 실행중 (Running)', badgeVariant: 'blue' },
  { id: 'hitl', title: '3. 사람 승인 대기 (HITL)', badgeVariant: 'orange' },
  { id: 'done', title: '4. 완료 (Done)', badgeVariant: 'green' },
];

interface SwarmTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ name: string; value: number }>;
}

function SwarmChartTooltip({ active, label, payload }: SwarmTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <Card padding={3} elevation="med">
      <VStack gap={1}>
        <Text type="supporting" weight="semibold">
          {label}
        </Text>
        {payload.map((entry) => (
          <HStack key={entry.name} gap={2} hAlign="between">
            <Text type="supporting" color="secondary">
              {entry.name}
            </Text>
            <Text type="supporting" weight="semibold">
              {entry.value}
            </Text>
          </HStack>
        ))}
      </VStack>
    </Card>
  );
}

const AUTO_SPAWN_TEMPLATES = [
  { agentName: 'drift-watcher', role: 'FDC 감시', title: 'M15X ALD 챔버 압력 미세 진동 스펙트럼 분석' },
  { agentName: 'yield-forecaster', role: '수율 예측', title: 'HBM3E 12H 후속 로트 최종 수율 회귀 추론' },
  { agentName: 'recipe-checker', role: '레시피 검증', title: 'EUV-SCAN-08 신규 마스크 오버레이 오프셋 시뮬레이션' },
  { agentName: 'cost-guardian', role: '비용 최적화', title: 'BigQuery 시간대별 슬롯 점유율 이상 쿼리 탐지' },
];

export function SwarmMissionControlPage() {
  const toast = useToast();
  const [tasks, setTasks] = useState<AgentTask[]>(INITIAL_TASKS);
  const [selectedTaskId, setSelectedTaskId] = useState<string>(INITIAL_TASKS[0].id);
  const [isAutoSim, setIsAutoSim] = useState<boolean>(true);
  const [telemetry, setTelemetry] = useState<TelemetryPoint[]>(INITIAL_TELEMETRY);
  const tickRef = useRef<number>(1);

  // HITL Diff 검토 Dialog + 최종 위험 승인 AlertDialog
  const [reviewTaskId, setReviewTaskId] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'approve' | 'reject' | null>(
    null
  );

  // 자율 에이전트 비동기 진행 시뮬레이터 (2.2초마다 진행률·토큰·칸반 이동 + 신규 태스크 자동 투입)
  useEffect(() => {
    if (!isAutoSim) return;
    const interval = window.setInterval(() => {
      const currentTick = tickRef.current;
      tickRef.current += 1;

      setTasks((prev) => {
        let promotedOne = false;
        const updated = prev.map((task) => {
          if (task.stage === 'running') {
            const nextProg = Math.min(100, task.progress + 18);
            const nextTokens = task.tokensUsed + 1250;
            const nextCost = Number((task.costUsd + 0.01).toFixed(2));
            if (nextProg >= 100) {
              return {
                ...task,
                stage: 'done' as KanbanStage,
                progress: 100,
                tokensUsed: nextTokens,
                costUsd: nextCost,
                toolCalls: task.toolCalls.map((tc) => ({
                  ...tc,
                  status: 'complete' as const,
                  duration: tc.duration ?? '240ms',
                })),
              };
            }
            return {
              ...task,
              progress: nextProg,
              tokensUsed: nextTokens,
              costUsd: nextCost,
            };
          }
          if (task.stage === 'queued' && !promotedOne) {
            promotedOne = true;
            return {
              ...task,
              stage: 'running' as KanbanStage,
              progress: 22,
              tokensUsed: task.tokensUsed + 950,
              toolCalls: task.toolCalls.map((tc) => ({
                ...tc,
                status: 'running' as const,
              })),
            };
          }
          return task;
        });

        // 대기열이 비면 새 자율 에이전트 작업을 자동 투입하여 지속적인 전이 유지 (완료 목록은 최근 5건 유지)
        const queuedCount = updated.filter((t) => t.stage === 'queued').length;
        let nextList = updated;
        if (queuedCount === 0) {
          const tpl =
            AUTO_SPAWN_TEMPLATES[currentTick % AUTO_SPAWN_TEMPLATES.length];
          const newTask: AgentTask = {
            id: `SW-${String(10 + currentTick)}`,
            agentName: `${tpl.agentName}-${(currentTick % 9) + 1}`,
            role: tpl.role,
            title: tpl.title,
            stage: 'queued',
            progress: 0,
            tokensUsed: 650,
            costUsd: 0.01,
            requiresApproval: false,
            toolCalls: [
              {
                key: `auto-${currentTick}`,
                name: 'dispatch_agent_worker',
                target: tpl.agentName,
                status: 'pending',
              },
            ],
          };
          nextList = [newTask, ...updated];
        }

        const doneItems = nextList.filter((t) => t.stage === 'done');
        if (doneItems.length > 5) {
          const dropId = doneItems[doneItems.length - 1].id;
          nextList = nextList.filter((t) => t.id !== dropId);
        }

        return nextList;
      });

      setTelemetry((prev) => {
        const last = prev[prev.length - 1];
        const nextPoint: TelemetryPoint = {
          tick: `+${currentTick * 2}s`,
          tokensK: last.tokensK + 4,
          costCents: last.costCents + 3,
        };
        return [...prev.slice(-7), nextPoint];
      });
    }, 2200);

    return () => window.clearInterval(interval);
  }, [isAutoSim]);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? tasks[0],
    [tasks, selectedTaskId]
  );

  const hitlTasks = useMemo(
    () => tasks.filter((t) => t.stage === 'hitl'),
    [tasks]
  );

  const reviewTask = useMemo(
    () => tasks.find((t) => t.id === reviewTaskId) ?? hitlTasks[0] ?? null,
    [tasks, reviewTaskId, hitlTasks]
  );

  const totalTokens = useMemo(
    () => tasks.reduce((sum, t) => sum + t.tokensUsed, 0),
    [tasks]
  );
  const totalCost = useMemo(
    () => tasks.reduce((sum, t) => sum + t.costUsd, 0),
    [tasks]
  );

  const handleFinalizeHitl = () => {
    if (!reviewTask || !confirmAction) return;
    if (confirmAction === 'approve') {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === reviewTask.id
            ? {
                ...t,
                stage: 'done',
                progress: 100,
                requiresApproval: false,
                toolCalls: t.toolCalls.map((tc) => ({
                  ...tc,
                  status: 'complete',
                  duration: tc.duration ?? '185ms',
                })),
              }
            : t
        )
      );
      toast({
        body: `[${reviewTask.agentName}] 위험 작업이 승인되어 프로덕션 반영이 완료되었습니다.`,
      });
    } else {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === reviewTask.id
            ? {
                ...t,
                stage: 'queued',
                progress: 0,
                toolCalls: t.toolCalls.map((tc) =>
                  tc.status === 'pending'
                    ? { ...tc, status: 'error', duration: 'rejected' }
                    : tc
                ),
              }
            : t
        )
      );
      toast({
        body: `[${reviewTask.agentName}] 작업 승인이 거절되어 대기열로 반환되었습니다.`,
      });
    }
    setConfirmAction(null);
    setReviewTaskId(null);
  };

  return (
    <>
      <Layout
        height="fill"
        content={
          <LayoutContent isScrollable={false} padding={4}>
            <ScrollableArea label="Swarm 멀티 에이전트 관제 타워" height="100%">
              <VStack gap={4}>
                {/* 상단 관제 헤더 & 자율 실행 토글 */}
                <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                  <HStack gap={2} vAlign="center">
                    <Cpu size={20} />
                    <Heading level={2}>
                      Swarm Mission Control — 자율 멀티 에이전트 관제 타워
                    </Heading>
                    <StatusDot
                      variant={isAutoSim ? 'success' : 'neutral'}
                      label={isAutoSim ? '자율 실행중' : '일시정지'}
                      isPulsing={isAutoSim}
                    />
                  </HStack>

                  <HStack gap={2} vAlign="center">
                    <ToggleButton
                      size="sm"
                      label={isAutoSim ? '자율 시뮬레이션 정지' : '자율 시뮬레이션 재개'}
                      icon={isAutoSim ? <Pause size={14} /> : <Play size={14} />}
                      isPressed={isAutoSim}
                      onPressedChange={setIsAutoSim}
                    >
                      {isAutoSim ? '자율 실행 ON' : '자율 실행 OFF'}
                    </ToggleButton>
                  </HStack>
                </HStack>

                {/* 긴급 HITL 승인 대기 인터럽트 배너 */}
                {hitlTasks.length > 0 && (
                  <Banner
                    status="warning"
                    collapsible={false}
                    title={`위험 작업 승인 대기 (HITL Gate) — ${hitlTasks.length}건의 에이전트가 사람 승인을 기다리고 있습니다`}
                    description={`최우선 대기: [${hitlTasks[0].agentName}] ${hitlTasks[0].riskAction}`}
                    endContent={
                      <Button
                        size="sm"
                        variant="primary"
                        label="Diff 검토 및 승인"
                        icon={<ShieldAlert size={14} />}
                        onClick={() => setReviewTaskId(hitlTasks[0].id)}
                      />
                    }
                  />
                )}

                {/* 상단 4 KPI 카드 */}
                <Grid columns={{ minWidth: 190, max: 4, repeat: 'fit' }} gap={3}>
                  <Card padding={3}>
                    <VStack gap={0.5}>
                      <Text type="supporting" color="secondary">
                        활성 실행 에이전트
                      </Text>
                      <HStack gap={1.5} vAlign="center">
                        <Heading level={2}>
                          {tasks.filter((t) => t.stage === 'running').length} / {tasks.length}
                        </Heading>
                        <Badge variant="blue" label="병렬 가동" />
                      </HStack>
                    </VStack>
                  </Card>

                  <Card padding={3}>
                    <VStack gap={0.5}>
                      <Text type="supporting" color="secondary">
                        HITL 승인 대기 큐
                      </Text>
                      <HStack gap={1.5} vAlign="center">
                        <Heading level={2}>{hitlTasks.length}건</Heading>
                        <Badge
                          variant={hitlTasks.length > 0 ? 'orange' : 'green'}
                          label={hitlTasks.length > 0 ? '검토 필요' : '모두 처리됨'}
                        />
                      </HStack>
                    </VStack>
                  </Card>

                  <Card padding={3}>
                    <VStack gap={0.5}>
                      <Text type="supporting" color="secondary">
                        누적 소비 토큰
                      </Text>
                      <Heading level={2}>
                        {(totalTokens / 1000).toFixed(1)}k
                      </Heading>
                    </VStack>
                  </Card>

                  <Card padding={3}>
                    <VStack gap={0.5}>
                      <Text type="supporting" color="secondary">
                        실시간 추정 비용
                      </Text>
                      <HStack gap={1.5} vAlign="center">
                        <Heading level={2}>${totalCost.toFixed(2)}</Heading>
                        <Badge variant="purple" label="예산 $5.00 이내" />
                      </HStack>
                    </VStack>
                  </Card>
                </Grid>

                {/* 4열 라이브 칸반 보드 */}
                <Grid columns={{ minWidth: 240, max: 4, repeat: 'fit' }} gap={3}>
                  {KANBAN_COLUMNS.map((col) => {
                    const colTasks = tasks.filter((t) => t.stage === col.id);
                    return (
                      <Card key={col.id} variant="muted" padding={3}>
                        <VStack gap={2}>
                          <HStack hAlign="between" vAlign="center">
                            <Heading level={4}>{col.title}</Heading>
                            <Badge
                              variant={col.badgeVariant}
                              label={`${colTasks.length}`}
                            />
                          </HStack>

                          <VStack gap={2}>
                            {colTasks.map((task) => {
                              const dotVariant =
                                task.stage === 'done'
                                  ? 'success'
                                  : task.stage === 'hitl'
                                    ? 'warning'
                                    : task.stage === 'running'
                                      ? 'accent'
                                      : 'neutral';
                              return (
                                <ClickableCard
                                  key={task.id}
                                  label={`${task.agentName} ${task.title}`}
                                  padding={3}
                                  elevation={
                                    task.id === selectedTask.id ? 'med' : 'low'
                                  }
                                  onClick={() => setSelectedTaskId(task.id)}
                                >
                                  <VStack gap={1.5}>
                                    <HStack hAlign="between" vAlign="center">
                                      <HStack gap={1} vAlign="center">
                                        <StatusDot
                                          variant={dotVariant}
                                          label={task.stage}
                                          isPulsing={
                                            task.stage === 'running' ||
                                            task.stage === 'hitl'
                                          }
                                        />
                                        <Text type="supporting" weight="semibold">
                                          {task.agentName}
                                        </Text>
                                      </HStack>
                                      <Badge variant="neutral" label={task.role} />
                                    </HStack>

                                    <Text type="supporting">{task.title}</Text>

                                    <ProgressBar
                                      label={`${task.agentName} 진행률`}
                                      value={task.progress}
                                      max={100}
                                      variant={
                                        task.stage === 'hitl'
                                          ? 'warning'
                                          : task.stage === 'done'
                                            ? 'success'
                                            : 'accent'
                                      }
                                      isLabelHidden
                                    />

                                    <HStack hAlign="between" vAlign="center">
                                      <Text type="supporting" color="secondary">
                                        {(task.tokensUsed / 1000).toFixed(1)}k tok · ${task.costUsd.toFixed(2)}
                                      </Text>
                                      {task.stage === 'hitl' && (
                                        <Badge variant="orange" label="승인 대기" />
                                      )}
                                    </HStack>
                                  </VStack>
                                </ClickableCard>
                              );
                            })}
                          </VStack>
                        </VStack>
                      </Card>
                    );
                  })}
                </Grid>

                <Divider />

                {/* 하단: 실시간 토큰/비용 AreaChart + 선택 에이전트 라이브 툴 스트림 */}
                <Grid columns={{ minWidth: 360, max: 2, repeat: 'fit' }} gap={4}>
                  <Card padding={4}>
                    <VStack gap={3}>
                      <HStack hAlign="between" vAlign="center">
                        <HStack gap={1.5} vAlign="center">
                          <Zap size={16} />
                          <Heading level={4}>실시간 토큰(k) · 비용(¢) 누적 텔레메트리</Heading>
                        </HStack>
                        <HStack gap={1.5}>
                          <Badge variant="blue" label="누적 토큰(k)" />
                          <Badge variant="purple" label="비용(¢)" />
                        </HStack>
                      </HStack>
                      <ResponsiveContainer width="100%" height={220}>
                        <AreaChart data={telemetry}>
                          <CartesianGrid
                            horizontal
                            vertical={false}
                            stroke={SWARM_COLORS.grid}
                          />
                          <XAxis
                            dataKey="tick"
                            tick={{ fill: SWARM_COLORS.axis, fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fill: SWARM_COLORS.axis, fontSize: 11 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip content={<SwarmChartTooltip />} />
                          <Area
                            type="monotone"
                            dataKey="tokensK"
                            name="누적 토큰(k)"
                            stroke={SWARM_COLORS.tokens}
                            fill={SWARM_COLORS.tokens}
                            fillOpacity={0.18}
                            strokeWidth={2}
                          />
                          <Area
                            type="monotone"
                            dataKey="costCents"
                            name="추정 비용(¢)"
                            stroke={SWARM_COLORS.cost}
                            fill={SWARM_COLORS.cost}
                            fillOpacity={0.15}
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </VStack>
                  </Card>

                  <Card padding={4}>
                    <VStack gap={3}>
                      <HStack hAlign="between" vAlign="center">
                        <HStack gap={2} vAlign="center">
                          <Heading level={4}>
                            에이전트 라이브 툴 스트림: {selectedTask.agentName}
                          </Heading>
                          <Badge variant="purple" label={selectedTask.role} />
                        </HStack>
                        {selectedTask.stage === 'hitl' && (
                          <Button
                            size="sm"
                            variant="primary"
                            label="Diff 검토/승인"
                            icon={<ShieldAlert size={14} />}
                            onClick={() => setReviewTaskId(selectedTask.id)}
                          />
                        )}
                      </HStack>

                      <MetadataList orientation="horizontal">
                        <MetadataListItem label="태스크 ID">
                          {selectedTask.id}
                        </MetadataListItem>
                        <MetadataListItem label="진행률">
                          {selectedTask.progress}%
                        </MetadataListItem>
                        <MetadataListItem label="소비 토큰">
                          {selectedTask.tokensUsed.toLocaleString()}
                        </MetadataListItem>
                        <MetadataListItem label="추정 비용">
                          ${selectedTask.costUsd.toFixed(2)}
                        </MetadataListItem>
                      </MetadataList>

                      <ChatToolCalls
                        defaultIsExpanded
                        calls={selectedTask.toolCalls}
                      />

                      {selectedTask.patchPreview && (
                        <CodeBlock
                          title="제안된 변경 패치 미리보기"
                          language="yaml"
                          code={selectedTask.patchPreview}
                        />
                      )}
                    </VStack>
                  </Card>
                </Grid>
              </VStack>
            </ScrollableArea>
          </LayoutContent>
        }
      />

      {/* HITL 위험 작업 Diff 검토 Dialog */}
      <Dialog
        isOpen={reviewTaskId !== null && reviewTask !== null}
        onOpenChange={(open) => {
          if (!open) setReviewTaskId(null);
        }}
        width={680}
        purpose="info"
      >
        <Layout
          defaultHasDividers
          header={
            <DialogHeader
              title={
                reviewTask
                  ? `[HITL 승인 요청] ${reviewTask.agentName}`
                  : 'HITL 승인 요청'
              }
              subtitle={reviewTask?.riskAction}
              onOpenChange={(open) => {
                if (!open) setReviewTaskId(null);
              }}
            />
          }
          content={
            <LayoutContent padding={4}>
              {reviewTask && (
                <VStack gap={3}>
                  <Banner
                    status="warning"
                    collapsible={false}
                    title="프로덕션 반영 전 사람 검토가 필수인 작업입니다"
                    description={reviewTask.title}
                  />
                  {reviewTask.patchPreview && (
                    <CodeBlock
                      title="실행 예정 패치 / DDL Diff"
                      language="yaml"
                      hasLineNumbers
                      code={reviewTask.patchPreview}
                    />
                  )}
                </VStack>
              )}
            </LayoutContent>
          }
          footer={
            <LayoutFooter>
              <HStack hAlign="between" vAlign="center">
                <Button
                  label="작업 거절 및 반환"
                  variant="destructive"
                  icon={<XCircle size={14} />}
                  onClick={() => setConfirmAction('reject')}
                />
                <HStack gap={2}>
                  <Button
                    label="닫기"
                    variant="secondary"
                    onClick={() => setReviewTaskId(null)}
                  />
                  <Button
                    label="승인 및 프로덕션 실행"
                    variant="primary"
                    icon={<CheckCircle2 size={14} />}
                    onClick={() => setConfirmAction('approve')}
                  />
                </HStack>
              </HStack>
            </LayoutFooter>
          }
        />
      </Dialog>

      {/* 최종 승인/거절 확인 AlertDialog */}
      <AlertDialog
        isOpen={confirmAction !== null && reviewTask !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={
          confirmAction === 'approve'
            ? `[${reviewTask?.agentName}] 프로덕션 실행 최종 승인`
            : `[${reviewTask?.agentName}] 위험 작업 거절`
        }
        description={
          confirmAction === 'approve'
            ? `${reviewTask?.riskAction} 작업을 즉시 실행합니다. 계속하시겠습니까?`
            : '승인을 거절하면 해당 에이전트 태스크가 중단되고 대기열로 반환됩니다.'
        }
        cancelLabel="취소"
        actionLabel={confirmAction === 'approve' ? '최종 승인 실행' : '거절 확정'}
        actionVariant={confirmAction === 'approve' ? 'primary' : 'destructive'}
        onAction={handleFinalizeHitl}
      />
    </>
  );
}
