import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Layout,
  LayoutPanel,
  LayoutContent,
  LayoutFooter,
} from '@astryxdesign/core/Layout';
import { useResizable, ResizeHandle } from '@astryxdesign/core/Resizable';
import { TreeList, type TreeListItemData } from '@astryxdesign/core/TreeList';
import {
  Table,
  pixel,
  proportional,
  type TableColumn,
} from '@astryxdesign/core/Table';
import { TabList, Tab } from '@astryxdesign/core/TabList';
import { CodeBlock } from '@astryxdesign/core/CodeBlock';
import { SelectableCard } from '@astryxdesign/core/SelectableCard';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Spinner } from '@astryxdesign/core/Spinner';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { TextInput } from '@astryxdesign/core/TextInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Switch } from '@astryxdesign/core/Switch';
import { FormLayout } from '@astryxdesign/core/FormLayout';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Divider } from '@astryxdesign/core/Divider';
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { useToast } from '@astryxdesign/core/Toast';
import {
  Workflow,
  Play,
  Square,
  Undo2,
  Redo2,
  ArrowUp,
  ArrowDown,
  Trash2,
  GitCompare,
  RotateCcw,
  Terminal,
} from 'lucide-react';

type NodeKind = 'source' | 'transform' | 'action';
type RunStatus = 'idle' | 'running' | 'complete' | 'error' | 'paused';

interface PipelineNode {
  id: string;
  kind: NodeKind;
  name: string;
  operator: string;
  threshold: number;
  targetChannel: string;
  breakpoint: boolean;
  status: RunStatus;
  latencyMs: number;
  rowsIn: number;
  rowsOut: number;
}

interface PacketLogRow extends Record<string, unknown> {
  id: string;
  stepNo: number;
  nodeName: string;
  status: string;
  rowsIn: number;
  rowsOut: number;
  dropped: number;
  latencyMs: number;
}

const PALETTE_CATALOG: Array<{
  id: string;
  kind: NodeKind;
  name: string;
  operator: string;
  defaultThreshold: number;
  defaultChannel: string;
}> = [
  {
    id: 'pal-fdc',
    kind: 'source',
    name: 'FDC 센서 스트림 수집',
    operator: 'kafka.fdc.ingest',
    defaultThreshold: 1000,
    defaultChannel: 'topic://m16-fdc-raw',
  },
  {
    id: 'pal-mes',
    kind: 'source',
    name: 'MES 로트 마스터 조인',
    operator: 'bq.mes.lot_join',
    defaultThreshold: 500,
    defaultChannel: 'TB_MES_LOT_HIST',
  },
  {
    id: 'pal-sigma',
    kind: 'transform',
    name: '3-Sigma 이상치 필터',
    operator: 'spc.sigma_clip',
    defaultThreshold: 3.0,
    defaultChannel: 'gate_cd_nm',
  },
  {
    id: 'pal-ewma',
    kind: 'transform',
    name: 'EWMA 지수이동평균',
    operator: 'spc.ewma_smooth',
    defaultThreshold: 0.35,
    defaultChannel: 'lambda_weight',
  },
  {
    id: 'pal-apc',
    kind: 'action',
    name: 'APC 오프셋 자동 산출',
    operator: 'apc.compute_offset',
    defaultThreshold: 0.5,
    defaultChannel: 'max_offset_nm',
  },
  {
    id: 'pal-interlock',
    kind: 'action',
    name: '설비 인터락 & Slack 경보',
    operator: 'mes.interlock_notify',
    defaultThreshold: 1.0,
    defaultChannel: 'slack://fab-m16-spc-alert',
  },
];

const INITIAL_PIPELINE: PipelineNode[] = [
  {
    id: 'node-1',
    kind: 'source',
    name: 'FDC 센서 스트림 수집',
    operator: 'kafka.fdc.ingest',
    threshold: 2400,
    targetChannel: 'topic://m16-fdc-raw',
    breakpoint: false,
    status: 'idle',
    latencyMs: 0,
    rowsIn: 0,
    rowsOut: 0,
  },
  {
    id: 'node-2',
    kind: 'transform',
    name: '3-Sigma 이상치 필터',
    operator: 'spc.sigma_clip',
    threshold: 3.0,
    targetChannel: 'gate_cd_nm',
    breakpoint: false,
    status: 'idle',
    latencyMs: 0,
    rowsIn: 0,
    rowsOut: 0,
  },
  {
    id: 'node-3',
    kind: 'transform',
    name: 'EWMA 지수이동평균',
    operator: 'spc.ewma_smooth',
    threshold: 0.35,
    targetChannel: 'lambda_weight',
    breakpoint: false,
    status: 'idle',
    latencyMs: 0,
    rowsIn: 0,
    rowsOut: 0,
  },
  {
    id: 'node-4',
    kind: 'action',
    name: 'APC 오프셋 자동 산출',
    operator: 'apc.compute_offset',
    threshold: 0.5,
    targetChannel: 'max_offset_nm',
    breakpoint: false,
    status: 'idle',
    latencyMs: 0,
    rowsIn: 0,
    rowsOut: 0,
  },
  {
    id: 'node-5',
    kind: 'action',
    name: '설비 인터락 & Slack 경보',
    operator: 'mes.interlock_notify',
    threshold: 1.0,
    targetChannel: 'slack://fab-m16-spc-alert',
    breakpoint: false,
    status: 'idle',
    latencyMs: 0,
    rowsIn: 0,
    rowsOut: 0,
  },
];

export function PipelineDagIdePage() {
  const toast = useToast();

  const leftResizable = useResizable({
    defaultSize: 260,
    minSize: 220,
    maxSize: 360,
    collapsible: true,
    autoSaveId: 'picasso-dag-left',
  });
  const rightResizable = useResizable({
    defaultSize: 360,
    minSize: 300,
    maxSize: 480,
    collapsible: true,
    autoSaveId: 'picasso-dag-right',
  });

  // Undo / Redo 히스토리 스택
  const [nodes, setNodes] = useState<PipelineNode[]>(INITIAL_PIPELINE);
  const [past, setPast] = useState<PipelineNode[][]>([]);
  const [future, setFuture] = useState<PipelineNode[][]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    INITIAL_PIPELINE[0].id
  );

  // 우측 인스펙터 / 하단 콘솔 탭
  const [inspectorTab, setInspectorTab] = useState<string>('form');
  const [consoleTab, setConsoleTab] = useState<string>('logs');
  const [injectFault, setInjectFault] = useState<boolean>(false);
  const [isDiffOpen, setIsDiffOpen] = useState<boolean>(false);

  // 라이브 Dry-Run 디버거 상태
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [runCursor, setRunCursor] = useState<number>(-1);
  const [consoleLogs, setConsoleLogs] = useState<string[]>([
    '[15:30:00] Pipeline DAG IDE ready. 5 nodes loaded (v1.4-draft).',
  ]);
  const timerRef = useRef<number | null>(null);
  const nodesRef = useRef<PipelineNode[]>(nodes);
  nodesRef.current = nodes;

  const commitChange = (nextNodes: PipelineNode[]) => {
    setPast((prev) => [...prev.slice(-19), nodes]);
    setFuture([]);
    setNodes(nextNodes);
  };

  const handleUndo = () => {
    if (past.length === 0) return;
    const prevSnapshot = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [nodes, ...f]);
    setNodes(prevSnapshot);
    toast({ body: '이전 파이프라인 상태로 되돌렸습니다 (Undo).' });
  };

  const handleRedo = () => {
    if (future.length === 0) return;
    const nextSnapshot = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p, nodes]);
    setNodes(nextSnapshot);
    toast({ body: '취소한 변경을 다시 적용했습니다 (Redo).' });
  };

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? nodes[0] ?? null,
    [nodes, selectedNodeId]
  );

  const handleAppendFromPalette = (palId: string) => {
    const def = PALETTE_CATALOG.find((p) => p.id === palId);
    if (!def) return;
    const newNode: PipelineNode = {
      id: `node-${Date.now()}`,
      kind: def.kind,
      name: def.name,
      operator: def.operator,
      threshold: def.defaultThreshold,
      targetChannel: def.defaultChannel,
      breakpoint: false,
      status: 'idle',
      latencyMs: 0,
      rowsIn: 0,
      rowsOut: 0,
    };
    commitChange([...nodes, newNode]);
    setSelectedNodeId(newNode.id);
    toast({ body: `파이프라인 끝에 [${def.name}] 노드를 추가했습니다.` });
  };

  const handleMoveNode = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= nodes.length) return;
    const copy = [...nodes];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    commitChange(copy);
  };

  const handleDeleteNode = (nodeId: string) => {
    if (nodes.length <= 1) {
      toast({ body: '최소 1개 이상의 노드가 필요합니다.' });
      return;
    }
    const next = nodes.filter((n) => n.id !== nodeId);
    commitChange(next);
    if (selectedNodeId === nodeId) setSelectedNodeId(next[0].id);
  };

  const updateSelectedNode = (patch: Partial<PipelineNode>) => {
    if (!selectedNode) return;
    commitChange(
      nodes.map((n) => (n.id === selectedNode.id ? { ...n, ...patch } : n))
    );
  };

  // 라이브 Dry-Run 스텝 실행 엔진
  const startDryRun = (fromIndex = 0) => {
    if (nodes.length === 0) return;
    const now = new Date().toTimeString().slice(0, 8);
    setNodes((prev) =>
      prev.map((n, idx) =>
        idx >= fromIndex
          ? { ...n, status: 'idle', latencyMs: 0, rowsIn: 0, rowsOut: 0 }
          : n
      )
    );
    setConsoleLogs((prev) => [
      ...prev,
      `[${now}] Dry-Run 시작 (Step #${fromIndex + 1}부터 실행, 에러주입=${injectFault ? 'ON' : 'OFF'})`,
    ]);
    setRunCursor(fromIndex);
    setIsRunning(true);
  };

  const stopDryRun = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setIsRunning(false);
    setRunCursor(-1);
  };

  useEffect(() => {
    if (!isRunning || runCursor < 0) return;
    const snapshot = nodesRef.current;
    if (runCursor >= snapshot.length) {
      setIsRunning(false);
      setRunCursor(-1);
      toast({ body: '파이프라인 전체 Dry-Run 검증이 완료되었습니다.' });
      return;
    }

    const current = snapshot[runCursor];
    setNodes((prev) =>
      prev.map((n, idx) => (idx === runCursor ? { ...n, status: 'running' } : n))
    );

    timerRef.current = window.setTimeout(() => {
      const latest = nodesRef.current;
      const now = new Date().toTimeString().slice(0, 8);
      const prevOut =
        runCursor === 0
          ? 2400
          : Math.max(120, latest[runCursor - 1]?.rowsOut || 2200);
      const latency = 85 + ((runCursor * 47) % 190);

      if (current.breakpoint) {
        setNodes((prev) =>
          prev.map((n, idx) =>
            idx === runCursor
              ? {
                  ...n,
                  status: 'paused',
                  rowsIn: prevOut,
                  rowsOut: prevOut,
                  latencyMs: latency,
                }
              : n
          )
        );
        setConsoleLogs((prev) => [
          ...prev,
          `[${now}] ⏸ BREAKPOINT HIT at Step #${runCursor + 1} (${current.name}) — 인스펙터 확인 후 재개하세요.`,
        ]);
        setIsRunning(false);
        return;
      }

      if (injectFault && runCursor === 3) {
        setNodes((prev) =>
          prev.map((n, idx) =>
            idx === runCursor
              ? {
                  ...n,
                  status: 'error',
                  rowsIn: prevOut,
                  rowsOut: 0,
                  latencyMs: latency,
                }
              : n
          )
        );
        setConsoleLogs((prev) => [
          ...prev,
          `[${now}] ❌ ERROR at Step #${runCursor + 1} (${current.name}): APC Offset 상한(${current.threshold}nm) 초과로 자동 중단됨.`,
        ]);
        setIsRunning(false);
        return;
      }

      const nextOut =
        current.kind === 'transform' ? Math.round(prevOut * 0.94) : prevOut;

      setNodes((prev) =>
        prev.map((n, idx) =>
          idx === runCursor
            ? {
                ...n,
                status: 'complete',
                rowsIn: prevOut,
                rowsOut: nextOut,
                latencyMs: latency,
              }
            : n
        )
      );
      setConsoleLogs((prev) => [
        ...prev,
        `[${now}] ✓ Step #${runCursor + 1} ${current.name} 완료 (${prevOut} → ${nextOut} rows, ${latency}ms)`,
      ]);
      setRunCursor((c) => c + 1);
    }, 600);

    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [isRunning, runCursor, injectFault, toast]);

  const paletteTree = useMemo<TreeListItemData[]>(() => {
    const groups: Array<{ id: string; label: string; kind: NodeKind }> = [
      { id: 'grp-src', label: '1. 데이터 소스 (Source)', kind: 'source' },
      { id: 'grp-tr', label: '2. 연산·필터 (Transform)', kind: 'transform' },
      { id: 'grp-act', label: '3. 제어·알람 (Action)', kind: 'action' },
    ];
    return groups.map((g) => ({
      id: g.id,
      label: g.label,
      isExpanded: true,
      children: PALETTE_CATALOG.filter((p) => p.kind === g.kind).map((p) => ({
        id: p.id,
        label: p.name,
        endContent: <Badge variant="neutral" label="+추가" />,
        onClick: () => handleAppendFromPalette(p.id),
      })),
    }));
  }, [nodes]);

  const completedCount = nodes.filter((n) => n.status === 'complete').length;
  const errorNode = nodes.find((n) => n.status === 'error');
  const pausedIndex = nodes.findIndex((n) => n.status === 'paused');

  const packetRows = useMemo<PacketLogRow[]>(
    () =>
      nodes.map((n, idx) => ({
        id: n.id,
        stepNo: idx + 1,
        nodeName: n.name,
        status: n.status.toUpperCase(),
        rowsIn: n.rowsIn,
        rowsOut: n.rowsOut,
        dropped: Math.max(0, n.rowsIn - n.rowsOut),
        latencyMs: n.latencyMs,
      })),
    [nodes]
  );

  const packetColumns = useMemo<TableColumn<PacketLogRow>[]>(
    () => [
      { key: 'stepNo', header: '#', width: pixel(50) },
      { key: 'nodeName', header: '노드명', width: proportional(1.5) },
      { key: 'status', header: '상태', width: pixel(100) },
      { key: 'rowsIn', header: '입력 Row', width: pixel(95), align: 'end' },
      { key: 'rowsOut', header: '출력 Row', width: pixel(95), align: 'end' },
      { key: 'dropped', header: '필터링(Drop)', width: pixel(105), align: 'end' },
      { key: 'latencyMs', header: '지연(ms)', width: pixel(90), align: 'end' },
    ],
    []
  );

  const liveJsonManifest = useMemo(
    () =>
      JSON.stringify(
        {
          pipelineId: 'm16-spc-apc-dag',
          version: '1.4-draft',
          stepCount: nodes.length,
          steps: nodes.map((n, idx) => ({
            order: idx + 1,
            id: n.id,
            kind: n.kind,
            operator: n.operator,
            threshold: n.threshold,
            target: n.targetChannel,
            breakpoint: n.breakpoint,
          })),
        },
        null,
        2
      ),
    [nodes]
  );

  const baselineJsonManifest = useMemo(
    () =>
      JSON.stringify(
        {
          pipelineId: 'm16-spc-apc-dag',
          version: '1.3-prod',
          stepCount: INITIAL_PIPELINE.length,
          steps: INITIAL_PIPELINE.map((n, idx) => ({
            order: idx + 1,
            id: n.id,
            kind: n.kind,
            operator: n.operator,
            threshold: n.threshold,
            target: n.targetChannel,
          })),
        },
        null,
        2
      ),
    []
  );

  return (
    <>
      <Layout
        height="fill"
        defaultHasDividers
        start={
          <>
            <LayoutPanel
              resizable={leftResizable}
              isScrollable={false}
              padding={3}
              label="노드 팔레트"
            >
              <VStack gap={3} height="100%" minHeight={0}>
                <HStack hAlign="between" vAlign="center">
                  <HStack gap={1.5} vAlign="center">
                    <Workflow size={16} />
                    <Heading level={4}>노드 팔레트 (클릭 추가)</Heading>
                  </HStack>
                  <Badge variant="purple" label={`${PALETTE_CATALOG.length}종`} />
                </HStack>

                <StackItem size="fill" isScrollable>
                  <ScrollableArea label="파이프라인 노드 팔레트" height="100%">
                    <TreeList
                      items={paletteTree}
                      density="compact"
                      variant="lineGuides"
                      aria-label="노드 팔레트 트리"
                    />
                  </ScrollableArea>
                </StackItem>
              </VStack>
            </LayoutPanel>
            <ResizeHandle
              resizable={leftResizable}
              direction="horizontal"
              hasDivider
              label="노드 팔레트 너비 조절"
            />
          </>
        }
        end={
          <>
            <ResizeHandle
              resizable={rightResizable}
              direction="horizontal"
              hasDivider
              label="속성 인스펙터 너비 조절"
            />
            <LayoutPanel
              resizable={rightResizable}
              isScrollable={false}
              padding={3}
              label="양방향 노드 인스펙터"
            >
              <VStack gap={3} height="100%" minHeight={0}>
                <HStack hAlign="between" vAlign="center">
                  <Heading level={4}>양방향 인스펙터 ↔ JSON</Heading>
                  {selectedNode && (
                    <Badge variant="blue" label={selectedNode.kind.toUpperCase()} />
                  )}
                </HStack>

                <TabList
                  value={inspectorTab}
                  onChange={setInspectorTab}
                  size="sm"
                  layout="fill"
                >
                  <Tab value="form" label="속성 폼 편집" />
                  <Tab value="json" label="실시간 JSON 동기화" />
                </TabList>

                <StackItem size="fill" isScrollable>
                  <ScrollableArea label="인스펙터 본문" height="100%">
                    {inspectorTab === 'form' && selectedNode && (
                      <FormLayout>
                        <VStack gap={3}>
                          <TextInput
                            label="노드 이름"
                            value={selectedNode.name}
                            onChange={(v) => updateSelectedNode({ name: v })}
                            width="100%"
                          />
                          <Selector
                            label="노드 유형 (Kind)"
                            options={[
                              { label: 'Source (데이터 수집)', value: 'source' },
                              { label: 'Transform (연산/필터)', value: 'transform' },
                              { label: 'Action (제어/알람)', value: 'action' },
                            ]}
                            value={selectedNode.kind}
                            onChange={(v) =>
                              updateSelectedNode({ kind: v as NodeKind })
                            }
                            width="100%"
                          />
                          <TextInput
                            label="연산자 / 오퍼레이터 ID"
                            value={selectedNode.operator}
                            onChange={(v) => updateSelectedNode({ operator: v })}
                            width="100%"
                          />
                          <NumberInput
                            label={
                              selectedNode.kind === 'source'
                                ? '배치 수집 건수 (Batch Size)'
                                : selectedNode.kind === 'transform'
                                  ? '임계값 / 가중치 (Threshold)'
                                  : '안전 상한값 (Max Limit)'
                            }
                            value={selectedNode.threshold}
                            onChange={(v) =>
                              updateSelectedNode({ threshold: v ?? 0 })
                            }
                            width="100%"
                          />
                          <TextInput
                            label="대상 채널 / 컬럼 / 토픽"
                            value={selectedNode.targetChannel}
                            onChange={(v) =>
                              updateSelectedNode({ targetChannel: v })
                            }
                            width="100%"
                          />
                          <Divider />
                          <Switch
                            label="디버거 Breakpoint 설정 (실행 시 일시정지)"
                            value={selectedNode.breakpoint}
                            onChange={(checked) =>
                              updateSelectedNode({ breakpoint: checked })
                            }
                            labelPosition="start"
                            labelSpacing="spread"
                            width="100%"
                          />
                        </VStack>
                      </FormLayout>
                    )}

                    {inspectorTab === 'json' && (
                      <CodeBlock
                        title="m16-spc-apc-dag.json (실시간 반영)"
                        language="json"
                        hasLineNumbers
                        code={liveJsonManifest}
                      />
                    )}
                  </ScrollableArea>
                </StackItem>
              </VStack>
            </LayoutPanel>
          </>
        }
        content={
          <LayoutContent isScrollable={false} padding={4}>
            <VStack gap={3} height="100%" minHeight={0}>
              {/* 상단 IDE 툴바 */}
              <Card padding={3}>
                <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                  <HStack gap={2} vAlign="center">
                    <Heading level={3}>공정 레시피 DAG 파이프라인 IDE</Heading>
                    <Badge variant="neutral" label={`${nodes.length} 스텝`} />
                  </HStack>

                  <HStack gap={2} vAlign="center" wrap="wrap">
                    <Switch
                      label="에러 주입(Step 4)"
                      value={injectFault}
                      onChange={setInjectFault}
                    />
                    <IconButton
                      size="sm"
                      label="실행 취소 (Undo)"
                      tooltip={`Undo (${past.length})`}
                      icon={<Undo2 size={14} />}
                      isDisabled={past.length === 0}
                      onClick={handleUndo}
                    />
                    <IconButton
                      size="sm"
                      label="다시 실행 (Redo)"
                      tooltip={`Redo (${future.length})`}
                      icon={<Redo2 size={14} />}
                      isDisabled={future.length === 0}
                      onClick={handleRedo}
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      label="버전 Diff"
                      icon={<GitCompare size={14} />}
                      onClick={() => setIsDiffOpen(true)}
                    />
                    {isRunning ? (
                      <Button
                        size="sm"
                        variant="destructive"
                        label="실행 중지"
                        icon={<Square size={14} />}
                        onClick={stopDryRun}
                      />
                    ) : (
                      <Button
                        size="sm"
                        variant="primary"
                        label="Dry-Run 실행"
                        icon={<Play size={14} />}
                        onClick={() => startDryRun(0)}
                      />
                    )}
                  </HStack>
                </HStack>
              </Card>

              {/* 실행 진행률 + 에러/Breakpoint 배너 */}
              <ProgressBar
                label={`파이프라인 실행 진행률 (${completedCount} / ${nodes.length} 완료)`}
                value={nodes.length === 0 ? 0 : (completedCount / nodes.length) * 100}
                max={100}
                variant={errorNode ? 'error' : 'accent'}
                hasValueLabel
              />

              {errorNode && (
                <Banner
                  status="error"
                  collapsible={false}
                  title={`[${errorNode.name}] 노드에서 실행이 중단되었습니다`}
                  description="에러 주입 스위치를 끄거나 우측 인스펙터에서 임계값을 조정한 뒤 재시도하세요."
                  endContent={
                    <Button
                      size="sm"
                      variant="secondary"
                      label="실패 지점부터 재시도"
                      icon={<RotateCcw size={14} />}
                      onClick={() => {
                        setInjectFault(false);
                        startDryRun(nodes.findIndex((n) => n.id === errorNode.id));
                      }}
                    />
                  }
                />
              )}

              {pausedIndex >= 0 && !isRunning && (
                <Banner
                  status="info"
                  collapsible={false}
                  title={`Step #${pausedIndex + 1} Breakpoint에서 일시정지됨`}
                  description="현재 노드의 입출력 패킷을 확인한 뒤 다음 스텝을 계속 실행할 수 있습니다."
                  endContent={
                    <Button
                      size="sm"
                      variant="primary"
                      label="다음 스텝 계속 실행"
                      onClick={() => startDryRun(pausedIndex + 1)}
                    />
                  }
                />
              )}

              {/* 중앙 DAG 스테이지 캔버스 */}
              <StackItem size="fill" isScrollable>
                <ScrollableArea label="파이프라인 DAG 스테이지 목록" height="100%">
                  <VStack gap={2}>
                    {nodes.map((node, idx) => {
                      const kindBadge =
                        node.kind === 'source'
                          ? 'blue'
                          : node.kind === 'transform'
                            ? 'purple'
                            : 'teal';
                      return (
                        <SelectableCard
                          key={node.id}
                          label={`Step ${idx + 1} ${node.name}`}
                          padding={3}
                          isSelected={node.id === selectedNodeId}
                          onChange={() => setSelectedNodeId(node.id)}
                        >
                          <VStack gap={1.5}>
                            <HStack hAlign="between" vAlign="center" gap={2}>
                              <HStack gap={1.5} vAlign="center">
                                <Badge variant="neutral" label={`#${idx + 1}`} />
                                <Badge variant={kindBadge} label={node.kind.toUpperCase()} />
                                {node.breakpoint && (
                                  <Badge variant="orange" label="BREAKPOINT" />
                                )}
                              </HStack>

                              <HStack gap={1} vAlign="center">
                                {node.status === 'running' && <Spinner size="sm" />}
                                {node.status === 'complete' && (
                                  <HStack gap={1} vAlign="center">
                                    <StatusDot variant="success" label="완료" />
                                    <Badge variant="green" label={`${node.latencyMs}ms`} />
                                  </HStack>
                                )}
                                {node.status === 'error' && (
                                  <HStack gap={1} vAlign="center">
                                    <StatusDot variant="error" label="오류" />
                                    <Badge variant="red" label="FAILED" />
                                  </HStack>
                                )}
                                {node.status === 'paused' && (
                                  <Badge variant="orange" label="PAUSED" />
                                )}

                                <IconButton
                                  size="sm"
                                  variant="ghost"
                                  label="위로 이동"
                                  icon={<ArrowUp size={13} />}
                                  isDisabled={idx === 0}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveNode(idx, -1);
                                  }}
                                />
                                <IconButton
                                  size="sm"
                                  variant="ghost"
                                  label="아래로 이동"
                                  icon={<ArrowDown size={13} />}
                                  isDisabled={idx === nodes.length - 1}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveNode(idx, 1);
                                  }}
                                />
                                <IconButton
                                  size="sm"
                                  variant="ghost"
                                  label="노드 삭제"
                                  icon={<Trash2 size={13} />}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteNode(node.id);
                                  }}
                                />
                              </HStack>
                            </HStack>

                            <VStack gap={0.5}>
                              <Text weight="semibold">{node.name}</Text>
                              <Text type="supporting" color="secondary">
                                {node.operator} · {node.targetChannel} (기준 {node.threshold})
                              </Text>
                            </VStack>
                          </VStack>
                        </SelectableCard>
                      );
                    })}
                  </VStack>
                </ScrollableArea>
              </StackItem>

              {/* 하단 라이브 디버거 콘솔 & 패킷 뷰어 */}
              <Card padding={3}>
                <VStack gap={2}>
                  <HStack hAlign="between" vAlign="center">
                    <HStack gap={1.5} vAlign="center">
                      <Terminal size={15} />
                      <Heading level={4}>라이브 실행 디버거 콘솔</Heading>
                    </HStack>
                    <TabList
                      value={consoleTab}
                      onChange={setConsoleTab}
                      size="sm"
                    >
                      <Tab value="logs" label={`실행 로그 (${consoleLogs.length})`} />
                      <Tab value="packets" label="스텝별 데이터 패킷 표" />
                    </TabList>
                  </HStack>

                  {consoleTab === 'logs' ? (
                    <ScrollableArea label="실행 로그 출력" height={120}>
                      <CodeBlock
                        language="plaintext"
                        code={consoleLogs.join('\n')}
                      />
                    </ScrollableArea>
                  ) : (
                    <ScrollableArea label="패킷 추적 테이블" height={150}>
                      <Table
                        data={packetRows}
                        columns={packetColumns}
                        idKey="id"
                        density="compact"
                      />
                    </ScrollableArea>
                  )}
                </VStack>
              </Card>
            </VStack>
          </LayoutContent>
        }
      />

      {/* 버전 Diff 비교 Dialog */}
      <Dialog
        isOpen={isDiffOpen}
        onOpenChange={setIsDiffOpen}
        width={820}
        purpose="info"
      >
        <Layout
          defaultHasDividers
          header={
            <DialogHeader
              title="파이프라인 버전 JSON 비교 (v1.3-prod vs 현재 v1.4-draft)"
              subtitle="우측 인스펙터와 노드 순서 변경 사항이 실시간 반영됩니다"
              onOpenChange={setIsDiffOpen}
            />
          }
          content={
            <LayoutContent padding={4}>
              <HStack gap={3} vAlign="stretch">
                <StackItem size="fill">
                  <CodeBlock
                    title="v1.3-prod (기존 운영)"
                    language="json"
                    hasLineNumbers
                    code={baselineJsonManifest}
                  />
                </StackItem>
                <StackItem size="fill">
                  <CodeBlock
                    title="v1.4-draft (현재 편집본)"
                    language="json"
                    hasLineNumbers
                    code={liveJsonManifest}
                  />
                </StackItem>
              </HStack>
            </LayoutContent>
          }
          footer={
            <LayoutFooter>
              <HStack hAlign="end">
                <Button
                  label="닫기"
                  variant="secondary"
                  onClick={() => setIsDiffOpen(false)}
                />
              </HStack>
            </LayoutFooter>
          }
        />
      </Dialog>
    </>
  );
}
