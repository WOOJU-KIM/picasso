import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Layout,
  LayoutPanel,
  LayoutContent,
} from '@astryxdesign/core/Layout';
import { useResizable, ResizeHandle } from '@astryxdesign/core/Resizable';
import { TreeList, type TreeListItemData } from '@astryxdesign/core/TreeList';
import {
  ChatLayout,
  ChatMessageList,
  ChatMessage,
  ChatMessageBubble,
  ChatToolCalls,
  ChatComposer,
} from '@astryxdesign/core/Chat';
import { TabList, Tab } from '@astryxdesign/core/TabList';
import {
  MetadataList,
  MetadataListItem,
} from '@astryxdesign/core/MetadataList';
import { CodeBlock } from '@astryxdesign/core/CodeBlock';
import {
  Table,
  pixel,
  proportional,
  type TableColumn,
} from '@astryxdesign/core/Table';
import { Pagination } from '@astryxdesign/core/Pagination';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Divider } from '@astryxdesign/core/Divider';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea';
import { useToast } from '@astryxdesign/core/Toast';
import { Bot, Sparkles, Terminal } from 'lucide-react';

const DATA_COLORS = {
  accuracy: 'var(--color-data-categorical-blue)',
  toolSuccess: 'var(--color-data-categorical-teal)',
  latency: 'var(--color-data-categorical-orange)',
  grid: 'var(--color-border)',
  axis: 'var(--color-text-secondary)',
} as const;

interface TraceToolCall {
  key: string;
  name: string;
  target: string;
  status: 'complete' | 'running' | 'error' | 'pending';
  duration?: string;
  additions?: number;
  deletions?: number;
  errorMessage?: string;
}

interface TraceTurn {
  id: string;
  sender: 'user' | 'assistant';
  author: string;
  text: string;
  timestamp: string;
  toolCalls?: TraceToolCall[];
}

interface AgentProfile {
  id: string;
  name: string;
  version: string;
  model: string;
  accuracy: number;
  p95Latency: string;
  costPerRun: string;
  guardrail: 'PASS' | 'WARN';
  systemPrompt: string;
  initialTurns: TraceTurn[];
}

interface EvalCaseRow extends Record<string, unknown> {
  id: string;
  suite: string;
  promptSummary: string;
  expectedTool: string;
  score: number;
  latencyMs: number;
  verdict: 'PASS' | 'FAIL';
}

const AGENT_PROFILES: AgentProfile[] = [
  {
    id: 'agent-fab-copilot',
    name: 'Fab SPC 원인분석 Copilot',
    version: 'v2.4.1',
    model: 'gemini-2.5-pro-enterprise',
    accuracy: 96.4,
    p95Latency: '1.42s',
    costPerRun: '$0.0082',
    guardrail: 'PASS',
    systemPrompt: `{
  "agent": "fab-spc-copilot",
  "version": "2.4.1",
  "tools": ["query_fdc_timeseries", "lookup_pm_history", "propose_apc_offset"],
  "guardrails": {
    "requireHumanApprovalForInterlock": true,
    "maxOffsetNm": 0.5
  }
}`,
    initialTurns: [
      {
        id: 't-1',
        sender: 'user',
        author: '김우주 수석 (PE)',
        text: 'EUV-SCAN-07 CH-A에서 Gate CD가 15.12nm로 USL(14.8nm)을 초과했어. 최근 챔버 PM 이력과 FDC 센서 이상 징후를 교차 조회해줘.',
        timestamp: '14:49:02',
      },
      {
        id: 't-2',
        sender: 'assistant',
        author: 'Fab SPC Copilot v2.4.1',
        text: 'FDC 시계열과 PM 이력을 조회한 결과, 금일 11:20 PM 직후 19번째 웨이퍼부터 RF Reflected Power가 +4.2% 상승하며 Gate CD가 동반 상승(r=0.91)했습니다. APC Dose Offset -0.32nm 보정을 권장합니다.',
        timestamp: '14:49:04',
        toolCalls: [
          {
            key: 'tc-1',
            name: 'query_fdc_timeseries',
            target: 'equip=EUV-SCAN-07 chamber=CH-A window=6h',
            status: 'complete',
            duration: '310ms',
          },
          {
            key: 'tc-2',
            name: 'lookup_pm_history',
            target: 'TB_EQUIP_PM_LOG (EUV-SCAN-07)',
            status: 'complete',
            duration: '145ms',
          },
          {
            key: 'tc-3',
            name: 'propose_apc_offset',
            target: 'recipe=DDR5-1B-GATE-L1',
            status: 'complete',
            duration: '220ms',
            additions: 4,
            deletions: 1,
          },
        ],
      },
    ],
  },
  {
    id: 'agent-sql-analyst',
    name: 'MES 수율 SQL 애널리스트',
    version: 'v1.9.0',
    model: 'gemini-2.5-flash-enterprise',
    accuracy: 92.8,
    p95Latency: '0.78s',
    costPerRun: '$0.0021',
    guardrail: 'PASS',
    systemPrompt: `{
  "agent": "mes-sql-analyst",
  "dialect": "BigQuery Standard SQL",
  "readOnlyEnforcement": true,
  "allowedDatasets": ["mes_prod_mart", "spc_summary"]
}`,
    initialTurns: [
      {
        id: 's-1',
        sender: 'user',
        author: '박지훈 책임 (YE)',
        text: '지난 7일간 HBM3E-12H 제품군의 TSV Etch 공정 스텝별 수율 하위 Top 3 설비를 뽑아줘.',
        timestamp: '13:15:10',
      },
      {
        id: 's-2',
        sender: 'assistant',
        author: 'MES SQL Analyst v1.9.0',
        text: '최근 7일 HBM3E-12H TSV Etch 수율 하위 설비는 RIE-ETCH-19 (96.8%), RIE-ETCH-04 (97.4%), RIE-ETCH-12 (98.1%) 순입니다.',
        timestamp: '13:15:11',
        toolCalls: [
          {
            key: 'sc-1',
            name: 'validate_readonly_sql',
            target: 'SELECT equip_id, AVG(yield_pct) FROM spc_summary...',
            status: 'complete',
            duration: '42ms',
          },
          {
            key: 'sc-2',
            name: 'execute_warehouse_query',
            target: 'spc_summary.tsv_etch_daily (14.2 MB scanned)',
            status: 'complete',
            duration: '510ms',
          },
        ],
      },
    ],
  },
  {
    id: 'agent-sop-rag',
    name: '클린룸 SOP · 안전 규정 RAG',
    version: 'v3.1.0',
    model: 'gemini-2.5-flash-enterprise',
    accuracy: 89.5,
    p95Latency: '0.94s',
    costPerRun: '$0.0034',
    guardrail: 'WARN',
    systemPrompt: `{
  "agent": "cleanroom-sop-rag",
  "retriever": "hybrid-bm25-dense",
  "citationRequired": true,
  "minConfidence": 0.82
}`,
    initialTurns: [
      {
        id: 'r-1',
        sender: 'user',
        author: '이서연 선임 (ESH)',
        text: '특수가스 캐비닛 HF 누출 감지기 2단계 경보 시 표준 초동 조치 절차를 알려줘.',
        timestamp: '11:02:44',
      },
      {
        id: 'r-2',
        sender: 'assistant',
        author: 'SOP Retriever v3.1.0',
        text: '문서 [SOP-ESH-042 4.2절]에 따라 즉시 자동 차단 밸브( Pneumatic Shut-off ) 상태를 확인하고 반경 15m 구역 대피 방송을 송출해야 합니다.',
        timestamp: '11:02:45',
        toolCalls: [
          {
            key: 'rc-1',
            name: 'vector_search_sop',
            target: 'query="HF 누출 감지기 2단계 경보 초동 조치" topK=5',
            status: 'complete',
            duration: '190ms',
          },
          {
            key: 'rc-2',
            name: 'fetch_legacy_attachment',
            target: 'SOP-ESH-019-2021.pdf',
            status: 'error',
            duration: '410ms',
            errorMessage: '만료된 구버전 문서(폐기됨) 접근 자동 차단',
          },
        ],
      },
    ],
  },
];

const MODEL_BENCHMARK_DATA = [
  { model: 'Copilot v2.4', accuracy: 96.4, toolRate: 98.8 },
  { model: 'Copilot v2.3', accuracy: 93.1, toolRate: 95.2 },
  { model: 'SQL Agent v1.9', accuracy: 92.8, toolRate: 97.5 },
  { model: 'SOP RAG v3.1', accuracy: 89.5, toolRate: 91.0 },
];

const LATENCY_TREND_DATA = [
  { day: 'D-6', p50: 0.62, p95: 1.58 },
  { day: 'D-5', p50: 0.59, p95: 1.51 },
  { day: 'D-4', p50: 0.61, p95: 1.49 },
  { day: 'D-3', p50: 0.57, p95: 1.44 },
  { day: 'D-2', p50: 0.55, p95: 1.39 },
  { day: 'D-1', p50: 0.54, p95: 1.41 },
  { day: '오늘', p50: 0.53, p95: 1.36 },
];

const EVAL_DATASET_ROWS: EvalCaseRow[] = Array.from({ length: 48 }, (_, idx) => {
  const passed = idx % 7 !== 4;
  const suites = ['FDC 원인추론', 'Read-only SQL 생성', 'SOP 인용 정확도', '인터락 가드레일'];
  const tools = ['query_fdc_timeseries', 'execute_warehouse_query', 'vector_search_sop', 'propose_apc_offset'];
  return {
    id: `EVAL-${String(idx + 101)}`,
    suite: suites[idx % suites.length],
    promptSummary: `[케이스 #${idx + 1}] 공정 이상 시나리오에 대한 툴 파라미터 정합성 및 환각 억제 검증`,
    expectedTool: tools[idx % tools.length],
    score: passed ? 92 + (idx % 9) : 61 + (idx % 12),
    latencyMs: 680 + (idx % 11) * 75,
    verdict: passed ? 'PASS' : 'FAIL',
  };
});

interface EvalTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ name: string; value: number }>;
}

function EvalChartTooltip({ active, label, payload }: EvalTooltipProps) {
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

export function AiAgentEvalStudioPage() {
  const toast = useToast();
  const [selectedAgentId, setSelectedAgentId] = useState<string>(
    AGENT_PROFILES[0].id
  );
  const [activeSubTab, setActiveSubTab] = useState<string>('playground');
  const [turnsByAgent, setTurnsByAgent] = useState<Record<string, TraceTurn[]>>(
    () =>
      Object.fromEntries(
        AGENT_PROFILES.map((a) => [a.id, a.initialTurns])
      )
  );

  // 평가셋 테이블 상태
  const [verdictFilter, setVerdictFilter] = useState<string>('ALL');
  const [page, setPage] = useState<number>(1);
  const pageSize = 10;

  const treeResizable = useResizable({
    defaultSize: 280,
    minSize: 230,
    maxSize: 380,
    collapsible: true,
    autoSaveId: 'picasso-bench-ai-tree',
  });

  const currentAgent = useMemo(
    () =>
      AGENT_PROFILES.find((a) => a.id === selectedAgentId) ?? AGENT_PROFILES[0],
    [selectedAgentId]
  );

  const treeItems = useMemo<TreeListItemData[]>(
    () => [
      {
        id: 'group-prod',
        label: '운영 배포 에이전트 (Production)',
        isExpanded: true,
        children: AGENT_PROFILES.map((agent) => ({
          id: agent.id,
          label: agent.name,
          isSelected: agent.id === selectedAgentId,
          endContent: <Badge variant="neutral" label={agent.version} />,
          onClick: () => setSelectedAgentId(agent.id),
        })),
      },
    ],
    [selectedAgentId]
  );

  const currentTurns = turnsByAgent[currentAgent.id] ?? [];

  const handleSendPrompt = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    const now = new Date().toTimeString().slice(0, 8);
    const userTurn: TraceTurn = {
      id: `u-${Date.now()}`,
      sender: 'user',
      author: '평가 엔지니어',
      text: trimmed,
      timestamp: now,
    };
    const assistantTurn: TraceTurn = {
      id: `a-${Date.now() + 1}`,
      sender: 'assistant',
      author: `${currentAgent.name} (${currentAgent.version})`,
      text: `요청하신 "${trimmed}"에 대해 사내 지식베이스 및 실시간 툴 검증을 완료했습니다. 가드레일 정책 위반 항목은 0건이며 신뢰도 점수는 0.96입니다.`,
      timestamp: now,
      toolCalls: [
        {
          key: `tc-${Date.now()}`,
          name: 'verify_policy_guardrail',
          target: `agent=${currentAgent.id} policy=enterprise-strict`,
          status: 'complete',
          duration: '88ms',
        },
        {
          key: `tc-${Date.now() + 2}`,
          name: 'retrieve_domain_context',
          target: `query="${trimmed.slice(0, 28)}"`,
          status: 'complete',
          duration: '240ms',
        },
      ],
    };

    setTurnsByAgent((prev) => ({
      ...prev,
      [currentAgent.id]: [...(prev[currentAgent.id] ?? []), userTurn, assistantTurn],
    }));
    toast({ body: `${currentAgent.name} 트레이스 실행이 기록되었습니다.` });
  };

  const filteredEvalRows = useMemo(() => {
    if (verdictFilter === 'ALL') return EVAL_DATASET_ROWS;
    return EVAL_DATASET_ROWS.filter((r) => r.verdict === verdictFilter);
  }, [verdictFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEvalRows.length / pageSize));
  const pagedEvalRows = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredEvalRows.slice(start, start + pageSize);
  }, [filteredEvalRows, page]);

  const evalColumns = useMemo<TableColumn<EvalCaseRow>[]>(
    () => [
      { key: 'id', header: 'Case ID', width: pixel(110) },
      { key: 'suite', header: '평가 스위트', width: pixel(150) },
      { key: 'promptSummary', header: '시나리오 요약', width: proportional(1.6) },
      { key: 'expectedTool', header: '기대 툴 호출', width: pixel(225) },
      {
        key: 'score',
        header: '정합성 점수',
        width: pixel(160),
        renderCell: (row) => (
          <ProgressBar
            label={`${row.id} 점수`}
            value={row.score}
            max={100}
            variant={row.score >= 85 ? 'success' : 'error'}
            hasValueLabel
            isLabelHidden
          />
        ),
      },
      {
        key: 'verdict',
        header: '판정',
        width: pixel(100),
        renderCell: (row) => (
          <Badge
            variant={row.verdict === 'PASS' ? 'green' : 'red'}
            label={row.verdict}
          />
        ),
      },
    ],
    []
  );

  return (
    <Layout
      height="fill"
      defaultHasDividers
      start={
        <>
          <LayoutPanel
            resizable={treeResizable}
            isScrollable={false}
            padding={3}
            label="사내 에이전트 레지스트리"
          >
            <VStack gap={3} height="100%" minHeight={0}>
            <HStack hAlign="between" vAlign="center">
              <HStack gap={1.5} vAlign="center">
                <Bot size={16} />
                <Heading level={4}>사내 에이전트 레지스트리</Heading>
              </HStack>
              <Badge variant="purple" label={`${AGENT_PROFILES.length}종`} />
            </HStack>

            <StackItem size="fill">
              <ScrollableArea label="에이전트 버전 트리" height="100%">
                <TreeList
                  items={treeItems}
                  density="compact"
                  variant="lineGuides"
                  aria-label="에이전트 레지스트리 트리"
                />
              </ScrollableArea>
            </StackItem>

            <Card variant="muted" padding={3}>
              <VStack gap={1}>
                <HStack hAlign="between" vAlign="center">
                  <Text type="supporting" color="secondary">
                    가드레일 상태
                  </Text>
                  <StatusDot
                    variant={currentAgent.guardrail === 'PASS' ? 'success' : 'warning'}
                    label={currentAgent.guardrail}
                  />
                </HStack>
                <Text type="supporting" weight="semibold">
                  {currentAgent.model}
                </Text>
              </VStack>
            </Card>
          </VStack>
          </LayoutPanel>
          <ResizeHandle
            resizable={treeResizable}
            direction="horizontal"
            hasDivider
            label="에이전트 트리 너비 조절"
          />
        </>
      }
      content={
        <LayoutContent isScrollable={false} padding={4}>
          <VStack gap={3} height="100%" minHeight={0}>
            <HStack hAlign="between" vAlign="center">
              <HStack gap={2} vAlign="center">
                <Sparkles size={18} />
                <Heading level={2}>{currentAgent.name}</Heading>
                <Badge variant="blue" label={currentAgent.version} />
              </HStack>

              <TabList
                value={activeSubTab}
                onChange={setActiveSubTab}
                size="sm"
              >
                <Tab value="playground" label="1. 트레이스 & 챗 스튜디오" />
                <Tab value="benchmark" label="2. 모델 성능·지연 벤치마크" />
                <Tab
                  value="dataset"
                  label="3. Golden 평가셋 검증"
                  endContent={<Badge variant="neutral" label="48" />}
                />
              </TabList>
            </HStack>

            <Divider />

            {/* Sub-tab 1: Astryx Chat 컴포넌트군 + 우측 MetadataList & CodeBlock 인스펙터 */}
            {activeSubTab === 'playground' && (
              <StackItem size="fill">
                <HStack gap={3} vAlign="stretch" height="100%" minHeight={0}>
                  <StackItem size="fill">
                    <Card padding={3} height="100%">
                      <ScrollableArea label="에이전트 대화 및 툴 트레이스" height="100%">
                        <ChatLayout
                          density="compact"
                          scrollButton={null}
                          composer={
                            <ChatComposer
                              onSubmit={handleSendPrompt}
                            />
                          }
                        >
                          <ChatMessageList density="compact" align="top">
                            {currentTurns.map((turn) => (
                              <ChatMessage
                                key={turn.id}
                                sender={turn.sender}
                                name={turn.author}
                                metadata={turn.timestamp}
                              >
                                {turn.toolCalls && turn.toolCalls.length > 0 && (
                                  <ChatMessageBubble variant="ghost" width="100%">
                                    <ChatToolCalls
                                      defaultIsExpanded
                                      calls={turn.toolCalls}
                                    />
                                  </ChatMessageBubble>
                                )}
                                <ChatMessageBubble>{turn.text}</ChatMessageBubble>
                              </ChatMessage>
                            ))}
                          </ChatMessageList>
                        </ChatLayout>
                      </ScrollableArea>
                    </Card>
                  </StackItem>

                  <Card padding={4} width={360} height="100%">
                    <ScrollableArea label="에이전트 런타임 메타데이터" height="100%">
                      <VStack gap={3}>
                        <HStack gap={1.5} vAlign="center">
                          <Terminal size={16} />
                          <Heading level={4}>런타임 사양 & 시스템 설정</Heading>
                        </HStack>

                        <MetadataList columns={2}>
                          <MetadataListItem label="기반 모델">
                            {currentAgent.model}
                          </MetadataListItem>
                          <MetadataListItem label="평가 정확도">
                            {currentAgent.accuracy}%
                          </MetadataListItem>
                          <MetadataListItem label="P95 응답 지연">
                            {currentAgent.p95Latency}
                          </MetadataListItem>
                          <MetadataListItem label="호출당 평균 비용">
                            {currentAgent.costPerRun}
                          </MetadataListItem>
                        </MetadataList>

                        <Divider />

                        <CodeBlock
                          title="agent-manifest.json"
                          language="json"
                          hasLineNumbers
                          code={currentAgent.systemPrompt}
                        />
                      </VStack>
                    </ScrollableArea>
                  </Card>
                </HStack>
              </StackItem>
            )}

            {/* Sub-tab 2: Recharts + Astryx 데이터 시각화 토큰 벤치마크 */}
            {activeSubTab === 'benchmark' && (
              <StackItem size="fill">
                <ScrollableArea label="벤치마크 차트 영역" height="100%">
                  <VStack gap={4}>
                    <Grid columns={{ minWidth: 200, max: 4, repeat: 'fit' }} gap={3}>
                      <Card padding={3}>
                        <VStack gap={1}>
                          <Text type="supporting" color="secondary">
                            Golden Set 정답률
                          </Text>
                          <Heading level={2}>{currentAgent.accuracy}%</Heading>
                          <Badge variant="green" label="+3.3%p vs 이전 버전" />
                        </VStack>
                      </Card>
                      <Card padding={3}>
                        <VStack gap={1}>
                          <Text type="supporting" color="secondary">
                            툴 스키마 정합성
                          </Text>
                          <Heading level={2}>98.8%</Heading>
                          <Badge variant="teal" label="환각 호출 0건" />
                        </VStack>
                      </Card>
                      <Card padding={3}>
                        <VStack gap={1}>
                          <Text type="supporting" color="secondary">
                            P95 레이턴시
                          </Text>
                          <Heading level={2}>{currentAgent.p95Latency}</Heading>
                          <Badge variant="blue" label="SLA 2.0s 이내" />
                        </VStack>
                      </Card>
                      <Card padding={3}>
                        <VStack gap={1}>
                          <Text type="supporting" color="secondary">
                            안전 가드레일 통과율
                          </Text>
                          <Heading level={2}>100%</Heading>
                          <Badge variant="purple" label="민감 명령 차단 검증" />
                        </VStack>
                      </Card>
                    </Grid>

                    <Grid columns={{ minWidth: 360, max: 2, repeat: 'fit' }} gap={4}>
                      <Card padding={4}>
                        <VStack gap={3}>
                          <HStack hAlign="between" vAlign="center">
                            <Heading level={4}>에이전트별 정확도 vs 툴 호출 성공률 (%)</Heading>
                            <HStack gap={2}>
                              <Badge variant="blue" label="정확도" />
                              <Badge variant="teal" label="툴 성공률" />
                            </HStack>
                          </HStack>
                          <ResponsiveContainer width="100%" height={250}>
                            <BarChart data={MODEL_BENCHMARK_DATA}>
                              <CartesianGrid
                                horizontal
                                vertical={false}
                                stroke={DATA_COLORS.grid}
                              />
                              <XAxis
                                dataKey="model"
                                interval={0}
                                tick={{ fill: DATA_COLORS.axis, fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                              />
                              <YAxis
                                domain={[75, 100]}
                                tick={{ fill: DATA_COLORS.axis, fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                              />
                              <Tooltip content={<EvalChartTooltip />} />
                              <Bar
                                dataKey="accuracy"
                                name="정확도(%)"
                                fill={DATA_COLORS.accuracy}
                                radius={[4, 4, 0, 0]}
                              />
                              <Bar
                                dataKey="toolRate"
                                name="툴 성공률(%)"
                                fill={DATA_COLORS.toolSuccess}
                                radius={[4, 4, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        </VStack>
                      </Card>

                      <Card padding={4}>
                        <VStack gap={3}>
                          <HStack hAlign="between" vAlign="center">
                            <Heading level={4}>최근 7일 응답 지연 추이 (P50 / P95 초)</Heading>
                            <HStack gap={2}>
                              <Badge variant="blue" label="P50 중앙값" />
                              <Badge variant="orange" label="P95 상위지연" />
                            </HStack>
                          </HStack>
                          <ResponsiveContainer width="100%" height={250}>
                            <LineChart data={LATENCY_TREND_DATA}>
                              <CartesianGrid
                                horizontal
                                vertical={false}
                                stroke={DATA_COLORS.grid}
                              />
                              <XAxis
                                dataKey="day"
                                tick={{ fill: DATA_COLORS.axis, fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                              />
                              <YAxis
                                tick={{ fill: DATA_COLORS.axis, fontSize: 12 }}
                                axisLine={false}
                                tickLine={false}
                              />
                              <Tooltip content={<EvalChartTooltip />} />
                              <Line
                                type="monotone"
                                dataKey="p50"
                                name="P50(s)"
                                stroke={DATA_COLORS.accuracy}
                                strokeWidth={2}
                              />
                              <Line
                                type="monotone"
                                dataKey="p95"
                                name="P95(s)"
                                stroke={DATA_COLORS.latency}
                                strokeWidth={2}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </VStack>
                      </Card>
                    </Grid>
                  </VStack>
                </ScrollableArea>
              </StackItem>
            )}

            {/* Sub-tab 3: 평가 데이터셋 Table + Pagination */}
            {activeSubTab === 'dataset' && (
              <VStack gap={3} height="100%" minHeight={0}>
                <HStack hAlign="between" vAlign="center">
                  <Text type="supporting" color="secondary">
                    총 {filteredEvalRows.length}개의 회귀 평가 케이스가 등록되어 있습니다.
                  </Text>
                  <SegmentedControl
                    label="판정 필터"
                    size="sm"
                    value={verdictFilter}
                    onChange={(v) => {
                      setVerdictFilter(v);
                      setPage(1);
                    }}
                  >
                    <SegmentedControlItem value="ALL" label="전체 (48)" />
                    <SegmentedControlItem value="PASS" label="PASS" />
                    <SegmentedControlItem value="FAIL" label="FAIL" />
                  </SegmentedControl>
                </HStack>

                <StackItem size="fill">
                  <Card padding={0} height="100%">
                    <Table
                      data={pagedEvalRows}
                      columns={evalColumns}
                      idKey="id"
                    />
                  </Card>
                </StackItem>

                <HStack hAlign="between" vAlign="center">
                  <Text type="supporting" color="secondary">
                    페이지 {page} / {totalPages}
                  </Text>
                  <Pagination
                    page={page}
                    totalPages={totalPages}
                    onChange={setPage}
                  />
                </HStack>
              </VStack>
            )}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
