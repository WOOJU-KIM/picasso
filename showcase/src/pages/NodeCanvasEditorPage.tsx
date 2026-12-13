import { useState, useMemo, useRef, useEffect } from 'react';
import { useTheme } from '@astryxdesign/core/theme';
import {
  Layout,
  LayoutPanel,
  LayoutContent,
} from '@astryxdesign/core/Layout';
import { useResizable, ResizeHandle } from '@astryxdesign/core/Resizable';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import {
  MetadataList,
  MetadataListItem,
} from '@astryxdesign/core/MetadataList';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { FormLayout } from '@astryxdesign/core/FormLayout';
import { Divider } from '@astryxdesign/core/Divider';
import { Banner } from '@astryxdesign/core/Banner';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { useToast } from '@astryxdesign/core/Toast';
import {
  Network,
  Disc,
  Plus,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Trash2,
} from 'lucide-react';

interface GraphNode {
  id: string;
  label: string;
  category: 'source' | 'compute' | 'sink';
  x: number;
  y: number;
  metric: string;
}

interface GraphEdge {
  id: string;
  from: string;
  to: string;
}

interface WaferDie {
  gx: number;
  gy: number;
  bin: 'GOOD' | 'EDGE' | 'SCRATCH' | 'CENTER';
  yieldScore: number;
}

const NODE_W = 190;
const NODE_H = 74;

const INITIAL_NODES: GraphNode[] = [
  { id: 'n1', label: 'EUV-07 FDC Stream', category: 'source', x: 30, y: 80, metric: '2.4k msg/s' },
  { id: 'n2', label: 'MES Lot Context', category: 'source', x: 30, y: 250, metric: 'BigQuery Sync' },
  { id: 'n3', label: '3-Sigma Outlier Clip', category: 'compute', x: 265, y: 100, metric: 'Latency 18ms' },
  { id: 'n4', label: 'EWMA Drift Model', category: 'compute', x: 265, y: 270, metric: 'Lambda 0.40' },
  { id: 'n5', label: 'APC Offset Solver', category: 'compute', x: 500, y: 185, metric: 'MILP Optimal' },
  { id: 'n6', label: 'MES Interlock Gate', category: 'sink', x: 725, y: 185, metric: 'Armed (Auto)' },
];

const INITIAL_EDGES: GraphEdge[] = [
  { id: 'e1', from: 'n1', to: 'n3' },
  { id: 'e2', from: 'n2', to: 'n4' },
  { id: 'e3', from: 'n3', to: 'n5' },
  { id: 'e4', from: 'n4', to: 'n5' },
  { id: 'e5', from: 'n5', to: 'n6' },
];

function generateWaferDies(): WaferDie[] {
  const dies: WaferDie[] = [];
  const radius = 26;
  for (let gx = -radius; gx <= radius; gx++) {
    for (let gy = -radius; gy <= radius; gy++) {
      const dist = Math.hypot(gx, gy);
      if (dist > radius - 0.4) continue;
      let bin: WaferDie['bin'] = 'GOOD';
      if (dist > radius - 2.3 && (gx + gy) % 3 === 0) {
        bin = 'EDGE';
      } else if (Math.abs(gx - gy * 0.7 - 4) < 1.1 && gx > -8 && gx < 14) {
        bin = 'SCRATCH';
      } else if (dist < 3.6 && (gx * gy) % 2 === 0) {
        bin = 'CENTER';
      }
      dies.push({
        gx,
        gy,
        bin,
        yieldScore:
          bin === 'GOOD'
            ? Number((97.5 + ((Math.abs(gx * 7 + gy * 13) % 24) * 0.1)).toFixed(1))
            : Number((42 + ((Math.abs(gx * 5 + gy * 3) % 30))).toFixed(1)),
      });
    }
  }
  return dies;
}

export function NodeCanvasEditorPage() {
  const toast = useToast();
  const { mode, token } = useTheme();

  const rightResizable = useResizable({
    defaultSize: 320,
    minSize: 260,
    maxSize: 420,
    collapsible: true,
    autoSaveId: 'picasso-canvas-inspector',
  });

  const [canvasMode, setCanvasMode] = useState<'node-graph' | 'wafer-map'>('node-graph');

  // === Mode A: Infinite Node-Wire Graph State ===
  const [nodes, setNodes] = useState<GraphNode[]>(INITIAL_NODES);
  const [edges, setEdges] = useState<GraphEdge[]>(INITIAL_EDGES);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('n5');
  const [connectingFromId, setConnectingFromId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 20, y: 20 });
  const dragStateRef = useRef<
    | { kind: 'node'; nodeId: string; startX: number; startY: number; origX: number; origY: number }
    | { kind: 'pan'; startX: number; startY: number; origPanX: number; origPanY: number }
    | null
  >(null);

  // === Mode B: High-Density 300mm Wafer Map Canvas State ===
  const waferDies = useMemo(() => generateWaferDies(), []);
  const waferCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [waferZoom, setWaferZoom] = useState<number>(1);
  const [selectedDie, setSelectedDie] = useState<WaferDie | null>(null);

  const waferStats = useMemo(() => {
    const good = waferDies.filter((d) => d.bin === 'GOOD').length;
    const edge = waferDies.filter((d) => d.bin === 'EDGE').length;
    const scratch = waferDies.filter((d) => d.bin === 'SCRATCH').length;
    const center = waferDies.filter((d) => d.bin === 'CENTER').length;
    return {
      total: waferDies.length,
      good,
      edge,
      scratch,
      center,
      yieldPct: ((good / waferDies.length) * 100).toFixed(2),
    };
  }, [waferDies]);

  // Astryx 시맨틱 테마 토큰을 런타임 JS 값으로 해석 (Light/Dark 자동 동기화)
  const palette = useMemo(
    () => ({
      bg: token('--color-background-surface'),
      elevated: token('--color-background-body'),
      border: token('--color-border'),
      textPrimary: token('--color-text-primary'),
      textSecondary: token('--color-text-secondary'),
      accent: token('--color-data-categorical-blue'),
      teal: token('--color-data-categorical-teal'),
      purple: token('--color-data-categorical-purple'),
      orange: token('--color-data-categorical-orange'),
      red: token('--color-data-categorical-red'),
      green: token('--color-data-categorical-green'),
    }),
    [token, mode]
  );

  // Wafer Map 60fps Canvas 렌더링
  useEffect(() => {
    if (canvasMode !== 'wafer-map') return;
    const canvas = waferCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2;
    const waferRadiusPx = 235 * waferZoom;

    // 300mm 웨이퍼 외곽 원 + Notch
    ctx.beginPath();
    ctx.arc(cx, cy, waferRadiusPx + 8, 0, Math.PI * 2);
    ctx.fillStyle = palette.elevated;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.border;
    ctx.stroke();

    const cellSize = (waferRadiusPx * 2) / 54;
    for (const die of waferDies) {
      const px = cx + die.gx * cellSize - cellSize / 2;
      const py = cy + die.gy * cellSize - cellSize / 2;
      ctx.fillStyle =
        die.bin === 'GOOD'
          ? palette.teal
          : die.bin === 'EDGE'
            ? palette.orange
            : die.bin === 'SCRATCH'
              ? palette.red
              : palette.purple;
      ctx.fillRect(px + 0.6, py + 0.6, Math.max(2, cellSize - 1.2), Math.max(2, cellSize - 1.2));

      if (selectedDie && selectedDie.gx === die.gx && selectedDie.gy === die.gy) {
        ctx.strokeStyle = palette.textPrimary;
        ctx.lineWidth = 2;
        ctx.strokeRect(px, py, cellSize, cellSize);
      }
    }
  }, [canvasMode, waferDies, waferZoom, palette, selectedDie]);

  const handleWaferCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = waferCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const cellSize = (235 * waferZoom * 2) / 54;
    const gx = Math.round((x - cx) / cellSize);
    const gy = Math.round((y - cy) / cellSize);
    const found = waferDies.find((d) => d.gx === gx && d.gy === gy) ?? null;
    setSelectedDie(found);
  };

  // === Node Graph Pointer Handlers ===
  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.target === e.currentTarget) {
      dragStateRef.current = {
        kind: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      };
      setConnectingFromId(null);
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    if (drag.kind === 'pan') {
      setPan({
        x: drag.origPanX + (e.clientX - drag.startX),
        y: drag.origPanY + (e.clientY - drag.startY),
      });
    } else {
      const dx = (e.clientX - drag.startX) / zoom;
      const dy = (e.clientY - drag.startY) / zoom;
      setNodes((prev) =>
        prev.map((n) =>
          n.id === drag.nodeId
            ? { ...n, x: Math.round(drag.origX + dx), y: Math.round(drag.origY + dy) }
            : n
        )
      );
    }
  };

  const handleSvgPointerUp = () => {
    dragStateRef.current = null;
  };

  const handleAddNode = () => {
    const id = `n-${Date.now()}`;
    const nextNode: GraphNode = {
      id,
      label: `신규 연산 노드 #${nodes.length + 1}`,
      category: 'compute',
      x: 260 + (nodes.length % 4) * 55,
      y: 160 + (nodes.length % 3) * 50,
      metric: 'Custom Operator',
    };
    setNodes((prev) => [...prev, nextNode]);
    setSelectedNodeId(id);
    toast({ body: `캔버스에 [${nextNode.label}] 노드를 추가했습니다.` });
  };

  const handleConnectPort = (targetId: string) => {
    if (!connectingFromId || connectingFromId === targetId) {
      setConnectingFromId(null);
      return;
    }
    if (!edges.some((ed) => ed.from === connectingFromId && ed.to === targetId)) {
      setEdges((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, from: connectingFromId, to: targetId },
      ]);
      toast({ body: '베지어 와이어 연결을 생성했습니다.' });
    }
    setConnectingFromId(null);
  };

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? nodes[0] ?? null,
    [nodes, selectedNodeId]
  );

  const nodeColor = (cat: GraphNode['category']) =>
    cat === 'source' ? palette.accent : cat === 'compute' ? palette.purple : palette.teal;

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
            label="캔버스 인스펙터 너비 조절"
          />
          <LayoutPanel
            resizable={rightResizable}
            isScrollable={false}
            padding={3}
            label="캔버스 요소 인스펙터"
          >
            <VStack gap={3} height="100%" minHeight={0}>
              <Heading level={4}>
                {canvasMode === 'node-graph'
                  ? '선택 노드 속성 인스펙터'
                  : '300mm 웨이퍼 다이(Die) 인스펙터'}
              </Heading>

              {canvasMode === 'node-graph' && selectedNode && (
                <FormLayout>
                  <VStack gap={3}>
                    <TextInput
                      label="노드 명칭"
                      value={selectedNode.label}
                      onChange={(v) =>
                        setNodes((prev) =>
                          prev.map((n) =>
                            n.id === selectedNode.id ? { ...n, label: v } : n
                          )
                        )
                      }
                      width="100%"
                    />
                    <Selector
                      label="노드 카테고리"
                      options={[
                        { label: 'Source (수집)', value: 'source' },
                        { label: 'Compute (연산)', value: 'compute' },
                        { label: 'Sink (출력/제어)', value: 'sink' },
                      ]}
                      value={selectedNode.category}
                      onChange={(v) =>
                        setNodes((prev) =>
                          prev.map((n) =>
                            n.id === selectedNode.id
                              ? { ...n, category: v as GraphNode['category'] }
                              : n
                          )
                        )
                      }
                      width="100%"
                    />
                    <TextInput
                      label="메트릭 / 상태 라벨"
                      value={selectedNode.metric}
                      onChange={(v) =>
                        setNodes((prev) =>
                          prev.map((n) =>
                            n.id === selectedNode.id ? { ...n, metric: v } : n
                          )
                        )
                      }
                      width="100%"
                    />
                    <MetadataList columns={2}>
                      <MetadataListItem label="좌표 X">{selectedNode.x}px</MetadataListItem>
                      <MetadataListItem label="좌표 Y">{selectedNode.y}px</MetadataListItem>
                      <MetadataListItem label="전체 노드">{nodes.length}개</MetadataListItem>
                      <MetadataListItem label="와이어 연결">{edges.length}개</MetadataListItem>
                    </MetadataList>
                    <Divider />
                    <Button
                      size="sm"
                      variant="destructive"
                      label="선택 노드 삭제"
                      icon={<Trash2 size={14} />}
                      isDisabled={nodes.length <= 1}
                      onClick={() => {
                        setNodes((prev) => prev.filter((n) => n.id !== selectedNode.id));
                        setEdges((prev) =>
                          prev.filter(
                            (e) => e.from !== selectedNode.id && e.to !== selectedNode.id
                          )
                        );
                      }}
                    />
                  </VStack>
                </FormLayout>
              )}

              {canvasMode === 'wafer-map' && (
                <VStack gap={3}>
                  <MetadataList columns={2}>
                    <MetadataListItem label="총 유효 Die">
                      {waferStats.total.toLocaleString()} ea
                    </MetadataListItem>
                    <MetadataListItem label="종합 수율">
                      {waferStats.yieldPct}%
                    </MetadataListItem>
                    <MetadataListItem label="양품 (Good)">
                      {waferStats.good.toLocaleString()}
                    </MetadataListItem>
                    <MetadataListItem label="Edge Ring">
                      {waferStats.edge}
                    </MetadataListItem>
                    <MetadataListItem label="Scratch 군집">
                      {waferStats.scratch}
                    </MetadataListItem>
                    <MetadataListItem label="Center Kill">
                      {waferStats.center}
                    </MetadataListItem>
                  </MetadataList>
                  <Divider />
                  <Card variant="muted" padding={3}>
                    {selectedDie ? (
                      <VStack gap={1.5}>
                        <HStack hAlign="between" vAlign="center">
                          <Heading level={4}>
                            Die ({selectedDie.gx}, {selectedDie.gy})
                          </Heading>
                          <Badge
                            variant={selectedDie.bin === 'GOOD' ? 'teal' : 'red'}
                            label={selectedDie.bin}
                          />
                        </HStack>
                        <Text type="supporting" color="secondary">
                          EDS 계측 점수: {selectedDie.yieldScore} pt
                        </Text>
                      </VStack>
                    ) : (
                      <Text type="supporting" color="secondary">
                        캔버스에서 개별 Die를 클릭하면 X/Y 좌표와 Bin 분류 상세가 표시됩니다.
                      </Text>
                    )}
                  </Card>
                </VStack>
              )}
            </VStack>
          </LayoutPanel>
        </>
      }
      content={
        <LayoutContent isScrollable={false} padding={4}>
          <VStack gap={3} height="100%" minHeight={0}>
            {/* 상단 모드 전환 & 줌 툴바 */}
            <Card padding={3}>
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <HStack gap={2} vAlign="center">
                  <Heading level={3}>
                    {canvasMode === 'node-graph'
                      ? '2D 무한 캔버스 노드·베지어 와이어 에디터'
                      : `300mm 웨이퍼 맵 (${waferStats.total.toLocaleString()} Dies · 60fps Canvas)`}
                  </Heading>
                  <Badge variant="purple" label="useTheme() 토큰 연동" />
                </HStack>

                <HStack gap={2} vAlign="center" wrap="wrap">
                  <SegmentedControl
                    label="캔버스 모드"
                    size="sm"
                    value={canvasMode}
                    onChange={(v) => setCanvasMode(v as 'node-graph' | 'wafer-map')}
                  >
                    <SegmentedControlItem
                      value="node-graph"
                      label="노드 와이어 캔버스"
                      icon={<Network size={13} />}
                    />
                    <SegmentedControlItem
                      value="wafer-map"
                      label="300mm 웨이퍼 맵"
                      icon={<Disc size={13} />}
                    />
                  </SegmentedControl>

                  {canvasMode === 'node-graph' ? (
                    <>
                      <Button
                        size="sm"
                        variant="primary"
                        label="노드 추가"
                        icon={<Plus size={14} />}
                        onClick={handleAddNode}
                      />
                      <IconButton
                        size="sm"
                        label="축소"
                        icon={<ZoomOut size={14} />}
                        onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
                      />
                      <Badge variant="neutral" label={`${Math.round(zoom * 100)}%`} />
                      <IconButton
                        size="sm"
                        label="확대"
                        icon={<ZoomIn size={14} />}
                        onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
                      />
                      <IconButton
                        size="sm"
                        label="화면 맞춤"
                        icon={<Maximize2 size={14} />}
                        onClick={() => {
                          setZoom(1);
                          setPan({ x: 20, y: 20 });
                        }}
                      />
                    </>
                  ) : (
                    <>
                      <IconButton
                        size="sm"
                        label="웨이퍼 축소"
                        icon={<ZoomOut size={14} />}
                        onClick={() => setWaferZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
                      />
                      <Badge variant="neutral" label={`${Math.round(waferZoom * 100)}%`} />
                      <IconButton
                        size="sm"
                        label="웨이퍼 확대"
                        icon={<ZoomIn size={14} />}
                        onClick={() => setWaferZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
                      />
                    </>
                  )}
                </HStack>
              </HStack>
            </Card>

            {connectingFromId && canvasMode === 'node-graph' && (
              <Banner
                status="info"
                collapsible={false}
                title="와이어 연결 모드 활성"
                description="연결할 대상 노드의 좌측 입력 포트(원)를 클릭하면 베지어 와이어가 연결됩니다."
              />
            )}

            {/* 메인 인터랙티브 2D 캔버스 뷰포트 */}
            <StackItem size="fill">
              <Card padding={0} height="100%">
                {canvasMode === 'node-graph' ? (
                  <svg
                    width="100%"
                    height="100%"
                    role="img"
                    aria-label="인터랙티브 노드 와이어 그래프 캔버스"
                    onPointerDown={handleSvgPointerDown}
                    onPointerMove={handleSvgPointerMove}
                    onPointerUp={handleSvgPointerUp}
                    onPointerLeave={handleSvgPointerUp}
                  >
                    <defs>
                      <pattern
                        id="picasso-dot-grid"
                        width={24 * zoom}
                        height={24 * zoom}
                        patternUnits="userSpaceOnUse"
                      >
                        <circle cx={2} cy={2} r={1.2} fill={palette.border} />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#picasso-dot-grid)" />

                    <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                      {/* Cubic Bezier 와이어 */}
                      {edges.map((edge) => {
                        const src = nodes.find((n) => n.id === edge.from);
                        const dst = nodes.find((n) => n.id === edge.to);
                        if (!src || !dst) return null;
                        const x1 = src.x + NODE_W;
                        const y1 = src.y + NODE_H / 2;
                        const x2 = dst.x;
                        const y2 = dst.y + NODE_H / 2;
                        const ctrl = Math.max(60, Math.abs(x2 - x1) * 0.45);
                        const d = `M ${x1} ${y1} C ${x1 + ctrl} ${y1}, ${x2 - ctrl} ${y2}, ${x2} ${y2}`;
                        return (
                          <path
                            key={edge.id}
                            d={d}
                            fill="none"
                            stroke={palette.accent}
                            strokeWidth={2.2}
                            strokeOpacity={0.85}
                          />
                        );
                      })}

                      {/* 드래그 가능한 노드 카드 */}
                      {nodes.map((node) => {
                        const isSel = node.id === selectedNodeId;
                        const accentColor = nodeColor(node.category);
                        return (
                          <g
                            key={node.id}
                            transform={`translate(${node.x}, ${node.y})`}
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              setSelectedNodeId(node.id);
                              dragStateRef.current = {
                                kind: 'node',
                                nodeId: node.id,
                                startX: e.clientX,
                                startY: e.clientY,
                                origX: node.x,
                                origY: node.y,
                              };
                            }}
                          >
                            <rect
                              width={NODE_W}
                              height={NODE_H}
                              rx={10}
                              fill={palette.bg}
                              stroke={isSel ? accentColor : palette.border}
                              strokeWidth={isSel ? 2.5 : 1.2}
                            />
                            <rect
                              width={6}
                              height={NODE_H}
                              rx={3}
                              fill={accentColor}
                            />
                            <text
                              x={18}
                              y={28}
                              fill={palette.textPrimary}
                              fontSize={13}
                              fontWeight={600}
                            >
                              {node.label}
                            </text>
                            <text
                              x={18}
                              y={50}
                              fill={palette.textSecondary}
                              fontSize={11}
                            >
                              {node.category.toUpperCase()} · {node.metric}
                            </text>

                            {/* 좌측 입력 포트 */}
                            <circle
                              cx={0}
                              cy={NODE_H / 2}
                              r={6}
                              fill={
                                connectingFromId && connectingFromId !== node.id
                                  ? palette.green
                                  : palette.elevated
                              }
                              stroke={accentColor}
                              strokeWidth={2}
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                handleConnectPort(node.id);
                              }}
                            />

                            {/* 우측 출력 포트 */}
                            <circle
                              cx={NODE_W}
                              cy={NODE_H / 2}
                              r={6}
                              fill={
                                connectingFromId === node.id
                                  ? palette.orange
                                  : accentColor
                              }
                              stroke={palette.bg}
                              strokeWidth={2}
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                setConnectingFromId(node.id);
                              }}
                            />
                          </g>
                        );
                      })}
                    </g>
                  </svg>
                ) : (
                  <VStack hAlign="center" vAlign="center" height="100%" padding={3}>
                    <canvas
                      ref={waferCanvasRef}
                      width={560}
                      height={520}
                      onClick={handleWaferCanvasClick}
                    />
                  </VStack>
                )}
              </Card>
            </StackItem>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
