import { useState, useMemo, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  Layout,
  LayoutPanel,
  LayoutContent,
  LayoutFooter,
} from '@astryxdesign/core/Layout';
import { useResizable, ResizeHandle } from '@astryxdesign/core/Resizable';
import {
  Table,
  TableSelectionToolbar,
  useTableRowsVirtualization,
  useTableSelection,
  useTableSortable,
  pixel,
  proportional,
  type TableColumn,
  type TableSortState,
} from '@astryxdesign/core/Table';
import {
  ChatLayout,
  ChatMessageList,
  ChatMessage,
  ChatMessageBubble,
  ChatToolCalls,
  ChatComposer,
} from '@astryxdesign/core/Chat';
import { Slider } from '@astryxdesign/core/Slider';
import { Token } from '@astryxdesign/core/Token';
import { ToggleButton } from '@astryxdesign/core/ToggleButton';
import { Selector } from '@astryxdesign/core/Selector';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer';
import {
  MetadataList,
  MetadataListItem,
} from '@astryxdesign/core/MetadataList';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Button } from '@astryxdesign/core/Button';
import { Divider } from '@astryxdesign/core/Divider';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea';
import { Grid } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useToast } from '@astryxdesign/core/Toast';
import {
  Radio,
  Play,
  Pause,
  Sliders,
  Pin,
  Sparkles,
  Filter,
  GitCompare,
} from 'lucide-react';

const CHART_COLORS = {
  yieldActual: 'var(--color-data-categorical-blue)',
  yieldSim: 'var(--color-data-categorical-green)',
  defectBar: 'var(--color-data-categorical-orange)',
  scatterNormal: 'var(--color-data-categorical-teal)',
  scatterOutlier: 'var(--color-data-categorical-red)',
  grid: 'var(--color-border)',
  axis: 'var(--color-text-secondary)',
} as const;

interface QueryChip {
  id: string;
  label: string;
  key: 'line' | 'layer' | 'outlier' | 'equip';
  value: string;
  color: 'blue' | 'purple' | 'red' | 'teal';
}

interface HourlyYieldPoint {
  hour: number;
  label: string;
  actualYield: number;
  defectDensity: number;
  equip: string;
}

interface SensorScatterPoint {
  id: string;
  equip: string;
  tempC: number;
  rfPowerW: number;
  yieldPct: number;
  outlier: boolean;
}

interface WarRoomLotRow extends Record<string, unknown> {
  id: string;
  lotId: string;
  line: string;
  layer: string;
  equip: string;
  hour: number;
  yieldPct: number;
  cpk: number;
  tempC: number;
  rfPowerW: number;
  status: string;
}

interface RcaChatTurn {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  toolName?: string;
  toolTarget?: string;
}

const PRESET_CHIPS: QueryChip[] = [
  { id: 'c-m16', label: 'Line: M16', key: 'line', value: 'M16', color: 'blue' },
  { id: 'c-euv', label: 'Layer: EUV-1b', key: 'layer', value: 'EUV-1b', color: 'purple' },
  { id: 'c-out', label: 'Outlier Only (Cpk < 1.1)', key: 'outlier', value: 'true', color: 'red' },
  { id: 'c-eq7', label: 'Equip: EUV-SCAN-07', key: 'equip', value: 'EUV-SCAN-07', color: 'teal' },
  { id: 'c-eq19', label: 'Equip: RIE-ETCH-19', key: 'equip', value: 'RIE-ETCH-19', color: 'teal' },
];

const INITIAL_HOURLY_SERIES: HourlyYieldPoint[] = Array.from({ length: 25 }, (_, h) => {
  const dip = h >= 14 && h <= 19 ? -2.6 + Math.abs(h - 16.5) * 0.45 : 0;
  const wave = Math.sin(h * 0.55) * 0.45;
  const actualYield = Number((97.8 + wave + dip).toFixed(2));
  const defectDensity = Number((0.18 + Math.max(0, -dip) * 0.14 + (h % 3) * 0.02).toFixed(2));
  const equips = ['EUV-SCAN-07', 'RIE-ETCH-19', 'ALD-HKMG-03'];
  return {
    hour: h,
    label: `${String(h).padStart(2, '0')}:00`,
    actualYield,
    defectDensity,
    equip: equips[h % equips.length],
  };
});

function generate5000Lots(): WarRoomLotRow[] {
  const lines = ['M16', 'M15X'];
  const layers = ['EUV-1b', 'TSV-Etch', 'HKMG-ALD'];
  const equips = ['EUV-SCAN-07', 'RIE-ETCH-19', 'ALD-HKMG-03'];
  const rows: WarRoomLotRow[] = [];

  for (let i = 0; i < 5000; i++) {
    const hour = i % 25;
    const equip = equips[i % equips.length];
    const line = lines[i % lines.length];
    const layer = layers[i % layers.length];
    const isDip = hour >= 14 && hour <= 19 && equip === 'EUV-SCAN-07';
    const baseYield = isDip ? 94.1 : 97.9;
    const jitter = (((i * 19) % 31) - 15) * 0.08;
    const yieldPct = Number(Math.min(99.8, Math.max(88.5, baseYield + jitter)).toFixed(2));
    const cpk = Number((isDip ? 0.84 + (i % 5) * 0.05 : 1.38 + (i % 7) * 0.04).toFixed(2));
    const tempC = Number((64.5 + (isDip ? 2.4 : 0) + (((i * 7) % 15) - 7) * 0.12).toFixed(1));
    const rfPowerW = Number((445 + (isDip ? 18 : 0) + (((i * 13) % 19) - 9) * 1.1).toFixed(1));

    rows.push({
      id: `WR-${String(i + 1).padStart(4, '0')}`,
      lotId: `LOT-${31000 + Math.floor(i / 4)}`,
      line,
      layer,
      equip,
      hour,
      yieldPct,
      cpk,
      tempC,
      rfPowerW,
      status: cpk < 1.1 ? 'OUTLIER' : 'NORMAL',
    });
  }
  return rows;
}

interface WarTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ name: string; value: number }>;
}

function WarRoomChartTooltip({ active, label, payload }: WarTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <Card padding={3} elevation="med">
      <VStack gap={1}>
        {label && (
          <Text type="supporting" weight="semibold">
            {label}
          </Text>
        )}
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

export function YieldRcaWarRoomPage() {
  const toast = useToast();

  // 3-Pane 양측 리사이즈 훅
  const leftResizable = useResizable({
    defaultSize: 270,
    minSize: 220,
    maxSize: 380,
    collapsible: true,
    autoSaveId: 'picasso-warroom-left',
  });
  const rightResizable = useResizable({
    defaultSize: 340,
    minSize: 280,
    maxSize: 460,
    collapsible: true,
    autoSaveId: 'picasso-warroom-right',
  });

  // 타임머신 스크러버 & 라이브 스트리밍 상태
  const [timeWindow, setTimeWindow] = useState<[number, number]>([6, 22]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [hourlySeries, setHourlySeries] = useState<HourlyYieldPoint[]>(
    INITIAL_HOURLY_SERIES
  );
  const [streamTicks, setStreamTicks] = useState(0);

  // 크로스 필터 쿼리 칩 + 설비 선택
  const [activeChips, setActiveChips] = useState<QueryChip[]>([PRESET_CHIPS[0]]);
  const [equipFocus, setEquipFocus] = useState<string>('ALL');

  // What-if 레시피 시뮬레이터 슬라이더 (실시간 예상 수율 오버레이 연동)
  const [doseOffset, setDoseOffset] = useState<number>(-0.25);
  const [tempDelta, setTempDelta] = useState<number>(-1.2);
  const [rfDelta, setRfDelta] = useState<number>(-8);

  // 5,000건 가상화 테이블 + 핀 비교 트레이 상태
  const allLots = useMemo(() => generate5000Lots(), []);
  const [sortState, setSortState] = useState<TableSortState<string>>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [pinnedIds, setPinnedIds] = useState<string[]>(['WR-0015', 'WR-0018']);
  const [isCompareDrawerOpen, setIsCompareDrawerOpen] = useState(false);

  // 우측 AI RCA 코파일럿 대화
  const [rcaTurns, setRcaTurns] = useState<RcaChatTurn[]>([
    {
      id: 'rca-1',
      sender: 'assistant',
      text: '현재 선택된 시간대(14:00~19:00)에서 EUV-SCAN-07의 챔버 온도 +2.4°C 상승과 수율 -3.5%p 하락이 강한 음의 상관관계(r=-0.89)를 보입니다. 우측 What-if 슬라이더로 보정 효과를 즉시 시뮬레이션해 보세요.',
      toolName: 'correlate_fdc_yield',
      toolTarget: 'window=14:00..19:00 equip=EUV-SCAN-07',
    },
  ]);

  // 실시간 스트리밍 타이머 (1.6초마다 최신 시간대 계측 미세 갱신)
  useEffect(() => {
    if (!isStreaming) return;
    const id = window.setInterval(() => {
      setStreamTicks((t) => t + 1);
      setHourlySeries((prev) =>
        prev.map((pt, idx) => {
          if (idx < prev.length - 4) return pt;
          const delta = Number(((Math.random() - 0.48) * 0.25).toFixed(2));
          return {
            ...pt,
            actualYield: Number(
              Math.min(99.6, Math.max(91.0, pt.actualYield + delta)).toFixed(2)
            ),
          };
        })
      );
    }, 1600);
    return () => window.clearInterval(id);
  }, [isStreaming]);

  // What-if 시뮬레이션 예상 수율 이득 계산
  const simulatedGain = useMemo(() => {
    const doseGain = Math.max(0, 1.4 - Math.abs(doseOffset + 0.3) * 2.2);
    const tempGain = Math.max(0, 1.2 - Math.abs(tempDelta + 1.5) * 0.65);
    const rfGain = Math.max(0, 0.9 - Math.abs(rfDelta + 12) * 0.05);
    return Number((doseGain + tempGain + rfGain).toFixed(2));
  }, [doseOffset, tempDelta, rfDelta]);

  const projectedCpk = useMemo(
    () => Number((0.92 + simulatedGain * 0.21).toFixed(2)),
    [simulatedGain]
  );

  // 타임머신 범위 + What-if 오버레이가 결합된 차트 시리즈
  const windowedChartSeries = useMemo(() => {
    return hourlySeries
      .filter((pt) => pt.hour >= timeWindow[0] && pt.hour <= timeWindow[1])
      .map((pt) => {
        const recoverFactor = pt.actualYield < 96.5 ? simulatedGain : simulatedGain * 0.25;
        return {
          ...pt,
          simulatedYield: Number(
            Math.min(99.6, pt.actualYield + recoverFactor).toFixed(2)
          ),
        };
      });
  }, [hourlySeries, timeWindow, simulatedGain]);

  // 모든 필터(타임머신 + 쿼리 칩 + 설비 크로스 필터)가 적용된 5,000건 로트
  const filteredLots = useMemo(() => {
    const filtered = allLots.filter((lot) => {
      if (lot.hour < timeWindow[0] || lot.hour > timeWindow[1]) return false;
      if (equipFocus !== 'ALL' && lot.equip !== equipFocus) return false;
      for (const chip of activeChips) {
        if (chip.key === 'line' && lot.line !== chip.value) return false;
        if (chip.key === 'layer' && lot.layer !== chip.value) return false;
        if (chip.key === 'equip' && lot.equip !== chip.value) return false;
        if (chip.key === 'outlier' && lot.cpk >= 1.1) return false;
      }
      return true;
    });

    if (sortState.length === 0) return filtered;
    const { sortKey, direction } = sortState[0];
    const dir = direction === 'ascending' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
      return String(va ?? '').localeCompare(String(vb ?? ''), 'ko') * dir;
    });
  }, [allLots, timeWindow, equipFocus, activeChips, sortState]);

  // 산점도용 샘플링(상위 90개 포인트)
  const scatterNormal = useMemo<SensorScatterPoint[]>(
    () =>
      filteredLots
        .filter((l) => l.cpk >= 1.1)
        .slice(0, 55)
        .map((l) => ({
          id: l.id,
          equip: l.equip,
          tempC: l.tempC,
          rfPowerW: l.rfPowerW,
          yieldPct: l.yieldPct,
          outlier: false,
        })),
    [filteredLots]
  );

  const scatterOutlier = useMemo<SensorScatterPoint[]>(
    () =>
      filteredLots
        .filter((l) => l.cpk < 1.1)
        .slice(0, 45)
        .map((l) => ({
          id: l.id,
          equip: l.equip,
          tempC: l.tempC,
          rfPowerW: l.rfPowerW,
          yieldPct: l.yieldPct,
          outlier: true,
        })),
    [filteredLots]
  );

  const avgYield = useMemo(() => {
    if (filteredLots.length === 0) return 0;
    const sum = filteredLots.reduce((acc, r) => acc + r.yieldPct, 0);
    return Number((sum / filteredLots.length).toFixed(2));
  }, [filteredLots]);

  const outlierCount = useMemo(
    () => filteredLots.filter((r) => r.cpk < 1.1).length,
    [filteredLots]
  );

  const rowsVirtualization = useTableRowsVirtualization({
    rowHeight: 38,
    initialViewportHeight: 240,
  });

  const lotColumns = useMemo<TableColumn<WarRoomLotRow>[]>(
    () => [
      { key: 'id', header: 'ID', width: pixel(90), sortable: true },
      { key: 'lotId', header: 'Lot ID', width: pixel(115), sortable: true },
      { key: 'line', header: 'Line', width: pixel(75), sortable: true },
      { key: 'equip', header: '설비', width: pixel(125), sortable: true },
      { key: 'yieldPct', header: '수율(%)', width: pixel(90), align: 'end', sortable: true },
      { key: 'cpk', header: 'Cpk', width: pixel(80), align: 'end', sortable: true },
      { key: 'tempC', header: '온도(°C)', width: pixel(90), align: 'end', sortable: true },
      { key: 'rfPowerW', header: 'RF(W)', width: pixel(85), align: 'end', sortable: true },
      { key: 'status', header: '판정', width: proportional(1), sortable: true },
    ],
    []
  );

  const isAllSelected =
    filteredLots.length > 0 &&
    filteredLots.every((l) => selectedIds.has(l.id));

  const selectionPlugin = useTableSelection<WarRoomLotRow>({
    getIsItemSelected: (item) => selectedIds.has(item.id),
    onSelectItem: ({ item, isSelected }) => {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        if (isSelected) next.add(item.id);
        else next.delete(item.id);
        return next;
      });
    },
    onSelectAll: ({ isAllSelected: checked }) => {
      setSelectedIds(
        checked ? new Set(filteredLots.slice(0, 200).map((l) => l.id)) : new Set()
      );
    },
    getIsAllSelected: () => isAllSelected,
    getIsIndeterminate: () => selectedIds.size > 0 && !isAllSelected,
    getRowLabel: (item) => item.id,
  });

  const sortablePlugin = useTableSortable<WarRoomLotRow>({
    sort: sortState,
    onSortChange: setSortState,
    allowUnsortedState: true,
  });

  const handleAddChip = (chipId: string) => {
    const found = PRESET_CHIPS.find((c) => c.id === chipId);
    if (!found) return;
    if (activeChips.some((c) => c.id === found.id)) return;
    setActiveChips((prev) => [...prev, found]);
  };

  const handleRemoveChip = (chipId: string) => {
    setActiveChips((prev) => prev.filter((c) => c.id !== chipId));
  };

  const handlePinSelectedLots = useCallback(() => {
    const picked = Array.from(selectedIds).slice(0, 4);
    if (picked.length === 0) return;
    setPinnedIds(picked);
    setSelectedIds(new Set());
    setIsCompareDrawerOpen(true);
    toast({ body: `${picked.length}개 로트를 핀 고정하여 병렬 비교 창을 열었습니다.` });
  }, [selectedIds, toast]);

  const pinnedLots = useMemo(
    () => allLots.filter((l) => pinnedIds.includes(l.id)),
    [allLots, pinnedIds]
  );

  const handleAskRcaCopilot = (prompt: string) => {
    const q = prompt.trim();
    if (!q) return;
    const reply = `현재 활성 조건(${timeWindow[0]}:00~${timeWindow[1]}:00, 필터 ${activeChips.length}개, ${filteredLots.length.toLocaleString()}건) 기준 평균 수율은 ${avgYield}%이며, 현재 What-if 설정(Dose ${doseOffset}nm, Temp ${tempDelta}°C, RF ${rfDelta}W) 적용 시 예상 수율은 +${simulatedGain}%p 상승(예상 Cpk ${projectedCpk})합니다.`;
    setRcaTurns((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: q },
      {
        id: `a-${Date.now() + 1}`,
        sender: 'assistant',
        text: reply,
        toolName: 'simulate_what_if_yield',
        toolTarget: `lots=${filteredLots.length} dose=${doseOffset} temp=${tempDelta}`,
      },
    ]);
  };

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
              label="쿼리 빌더 및 핀 비교 트레이"
            >
              <VStack gap={3} height="100%" minHeight={0}>
                <HStack hAlign="between" vAlign="center">
                  <HStack gap={1.5} vAlign="center">
                    <Filter size={16} />
                    <Heading level={4}>다차원 쿼리 칩 빌더</Heading>
                  </HStack>
                  <Badge variant="blue" label={`${activeChips.length} 활성`} />
                </HStack>

                <Selector
                  label="조건 칩 추가"
                  size="sm"
                  placeholder="필터 조건 선택..."
                  options={PRESET_CHIPS.map((c) => ({
                    label: c.label,
                    value: c.id,
                  }))}
                  value={undefined}
                  onChange={handleAddChip}
                  width="100%"
                />

                <Card variant="muted" padding={2}>
                  <HStack gap={1.5} wrap="wrap">
                    {activeChips.length === 0 ? (
                      <Text type="supporting" color="secondary">
                        적용된 필터 없음 (전체 5,000건)
                      </Text>
                    ) : (
                      activeChips.map((chip) => (
                        <Token
                          key={chip.id}
                          size="sm"
                          color={chip.color}
                          label={chip.label}
                          onRemove={() => handleRemoveChip(chip.id)}
                        />
                      ))
                    )}
                  </HStack>
                </Card>

                <Divider />

                <VStack gap={2}>
                  <HStack hAlign="between" vAlign="center">
                    <HStack gap={1.5} vAlign="center">
                      <Pin size={15} />
                      <Heading level={4}>로트 병렬 비교 트레이</Heading>
                    </HStack>
                    <Badge variant="purple" label={`${pinnedLots.length} 핀`} />
                  </HStack>

                  <VStack gap={1.5}>
                    {pinnedLots.map((lot) => (
                      <Card key={lot.id} padding={2}>
                        <HStack hAlign="between" vAlign="center">
                          <VStack gap={0.5}>
                            <Text type="supporting" weight="semibold">
                              {lot.id} · {lot.equip}
                            </Text>
                            <Text type="supporting" color="secondary">
                              수율 {lot.yieldPct}% · Cpk {lot.cpk}
                            </Text>
                          </VStack>
                          <Badge
                            variant={lot.cpk < 1.1 ? 'red' : 'green'}
                            label={lot.status}
                          />
                        </HStack>
                      </Card>
                    ))}
                  </VStack>

                  <Button
                    size="sm"
                    variant="secondary"
                    label="핀 고정 로트 병렬 비교"
                    icon={<GitCompare size={14} />}
                    isDisabled={pinnedLots.length === 0}
                    onClick={() => setIsCompareDrawerOpen(true)}
                  />
                </VStack>
              </VStack>
            </LayoutPanel>
            <ResizeHandle
              resizable={leftResizable}
              direction="horizontal"
              hasDivider
              label="좌측 쿼리 패널 너비 조절"
            />
          </>
        }
        end={
          <>
            <ResizeHandle
              resizable={rightResizable}
              direction="horizontal"
              hasDivider
              label="우측 What-if 시뮬레이터 너비 조절"
            />
            <LayoutPanel
              resizable={rightResizable}
              isScrollable={false}
              padding={3}
              label="What-if 시뮬레이터 및 AI RCA 코파일럿"
            >
              <VStack gap={3} height="100%" minHeight={0}>
                <HStack hAlign="between" vAlign="center">
                  <HStack gap={1.5} vAlign="center">
                    <Sliders size={16} />
                    <Heading level={4}>실시간 What-if 시뮬레이터</Heading>
                  </HStack>
                  <Badge variant="green" label={`+${simulatedGain}%p 예측`} />
                </HStack>

                <Card variant="muted" padding={3}>
                  <VStack gap={2}>
                    <Slider
                      label={`EUV Dose Offset (${doseOffset.toFixed(2)} nm)`}
                      value={doseOffset}
                      min={-0.6}
                      max={0.6}
                      step={0.05}
                      onChange={(v: number) => setDoseOffset(v)}
                    />
                    <Slider
                      label={`Chamber Temp Δ (${tempDelta.toFixed(1)} °C)`}
                      value={tempDelta}
                      min={-3.0}
                      max={3.0}
                      step={0.2}
                      onChange={(v: number) => setTempDelta(v)}
                    />
                    <Slider
                      label={`RF Power Offset (${rfDelta} W)`}
                      value={rfDelta}
                      min={-25}
                      max={25}
                      step={1}
                      onChange={(v: number) => setRfDelta(v)}
                    />
                    <ProgressBar
                      label={`예상 공정능력 Cpk ${projectedCpk} (목표 1.33)`}
                      value={Math.min(100, (projectedCpk / 1.8) * 100)}
                      max={100}
                      variant={projectedCpk >= 1.33 ? 'success' : 'warning'}
                      marks={[{ value: 74, label: '목표 Cpk 1.33' }]}
                    />
                  </VStack>
                </Card>

                <Divider />

                <HStack gap={1.5} vAlign="center">
                  <Sparkles size={15} />
                  <Heading level={4}>컨텍스트 연동 AI RCA 코파일럿</Heading>
                </HStack>

                <StackItem size="fill" isScrollable>
                  <Card padding={2} height="100%">
                    <ScrollableArea label="RCA 코파일럿 대화" height="100%">
                      <ChatLayout
                        density="compact"
                        scrollButton={null}
                        composer={<ChatComposer onSubmit={handleAskRcaCopilot} />}
                      >
                        <ChatMessageList density="compact" align="top">
                          {rcaTurns.map((turn) => (
                            <ChatMessage key={turn.id} sender={turn.sender}>
                              {turn.toolName && (
                                <ChatMessageBubble variant="ghost" width="100%">
                                  <ChatToolCalls
                                    calls={[
                                      {
                                        key: turn.id,
                                        name: turn.toolName,
                                        target: turn.toolTarget ?? '',
                                        status: 'complete',
                                        duration: '140ms',
                                      },
                                    ]}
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
              </VStack>
            </LayoutPanel>
          </>
        }
        content={
          <LayoutContent isScrollable={false} padding={4}>
            <VStack gap={3} height="100%" minHeight={0}>
              {/* 상단 타임머신 스크러버 + 라이브 스트리밍 컨트롤 */}
              <Card padding={3}>
                <VStack gap={2}>
                  <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                    <HStack gap={2} vAlign="center">
                      <Radio size={18} />
                      <Heading level={3}>
                        Fab 수율 RCA 타임머신 워룸 ({String(timeWindow[0]).padStart(2, '0')}:00 ~{' '}
                        {String(timeWindow[1]).padStart(2, '0')}:00)
                      </Heading>
                      <StatusDot
                        variant={isStreaming ? 'success' : 'neutral'}
                        label={isStreaming ? '스트리밍 중' : '정지'}
                        isPulsing={isStreaming}
                      />
                      {isStreaming && (
                        <Badge variant="green" label={`LIVE TICK #${streamTicks}`} />
                      )}
                    </HStack>

                    <HStack gap={2} vAlign="center">
                      <SegmentedControl
                        label="설비 크로스 필터"
                        size="sm"
                        value={equipFocus}
                        onChange={setEquipFocus}
                      >
                        <SegmentedControlItem value="ALL" label="전체 설비" />
                        <SegmentedControlItem value="EUV-SCAN-07" label="EUV-07" />
                        <SegmentedControlItem value="RIE-ETCH-19" label="RIE-19" />
                        <SegmentedControlItem value="ALD-HKMG-03" label="ALD-03" />
                      </SegmentedControl>

                      <ToggleButton
                        size="sm"
                        label={isStreaming ? '스트리밍 일시정지' : '실시간 스트리밍'}
                        icon={isStreaming ? <Pause size={14} /> : <Play size={14} />}
                        isPressed={isStreaming}
                        onPressedChange={setIsStreaming}
                      >
                        {isStreaming ? '일시정지' : '라이브 스트림'}
                      </ToggleButton>
                    </HStack>
                  </HStack>

                  <Slider
                    label="타임머신 분석 구간 스크러버 (00시 ~ 24시)"
                    value={timeWindow}
                    min={0}
                    max={24}
                    step={1}
                    minStepsBetweenThumbs={2}
                    onChange={(v: [number, number]) => {
                      setTimeWindow([v[0], v[1]]);
                    }}
                    marks={[
                      { value: 0, label: '00:00' },
                      { value: 6, label: '06:00' },
                      { value: 12, label: '12:00' },
                      { value: 18, label: '18:00' },
                      { value: 24, label: '24:00' },
                    ]}
                  />
                </VStack>
              </Card>

              {/* 실시간 연동 KPI 4종 */}
              <Grid columns={{ minWidth: 120, max: 4, repeat: 'fit' }} gap={2}>
                <Card padding={3}>
                  <VStack gap={0.5}>
                    <Text type="supporting" color="secondary">
                      필터링 로트 수 (전체 5,000)
                    </Text>
                    <Heading level={3}>{filteredLots.length.toLocaleString()}건</Heading>
                  </VStack>
                </Card>
                <Card padding={3}>
                  <VStack gap={0.5}>
                    <Text type="supporting" color="secondary">
                      구간 평균 수율
                    </Text>
                    <Heading level={3}>{avgYield}%</Heading>
                  </VStack>
                </Card>
                <Card padding={3}>
                  <VStack gap={0.5}>
                    <Text type="supporting" color="secondary">
                      What-if 보정 후 예상 수율
                    </Text>
                    <HStack gap={1.5} vAlign="center">
                      <Heading level={3}>
                        {Math.min(99.6, Number((avgYield + simulatedGain).toFixed(2)))}%
                      </Heading>
                      <Badge variant="green" label={`+${simulatedGain}%p`} />
                    </HStack>
                  </VStack>
                </Card>
                <Card padding={3}>
                  <VStack gap={0.5}>
                    <Text type="supporting" color="secondary">
                      Cpk &lt; 1.1 이탈 로트
                    </Text>
                    <HStack gap={1.5} vAlign="center">
                      <Heading level={3}>{outlierCount.toLocaleString()}건</Heading>
                      <Badge
                        variant={outlierCount > 0 ? 'red' : 'green'}
                        label={outlierCount > 0 ? '주의' : '양호'}
                      />
                    </HStack>
                  </VStack>
                </Card>
              </Grid>

              {/* 양방향 연동 멀티 차트 (ComposedChart + ScatterChart) */}
              <Grid columns={{ minWidth: 320, max: 2, repeat: 'fit' }} gap={3}>
                <Card padding={3}>
                  <VStack gap={1.5}>
                    <HStack hAlign="between" vAlign="center">
                      <Heading level={4}>실적 수율 vs What-if 예측 곡선 & 불량 밀도</Heading>
                      <HStack gap={1.5}>
                        <Badge variant="blue" label="실적" />
                        <Badge variant="green" label="What-if 예측" />
                      </HStack>
                    </HStack>
                    <ResponsiveContainer width="100%" height={170}>
                      <ComposedChart data={windowedChartSeries}>
                        <CartesianGrid
                          horizontal
                          vertical={false}
                          stroke={CHART_COLORS.grid}
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          yAxisId="left"
                          domain={[92, 100]}
                          tickFormatter={(v: number) => `${v}%`}
                          tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          domain={[0, 1]}
                          tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<WarRoomChartTooltip />} />
                        <ReferenceLine
                          yAxisId="left"
                          y={97.0}
                          stroke={CHART_COLORS.scatterOutlier}
                          strokeDasharray="3 3"
                        />
                        <Bar
                          yAxisId="right"
                          dataKey="defectDensity"
                          name="불량밀도"
                          fill={CHART_COLORS.defectBar}
                          radius={[3, 3, 0, 0]}
                        />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="actualYield"
                          name="실적 수율(%)"
                          stroke={CHART_COLORS.yieldActual}
                          strokeWidth={2}
                          dot={false}
                        />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="simulatedYield"
                          name="What-if 예측(%)"
                          stroke={CHART_COLORS.yieldSim}
                          strokeWidth={2}
                          strokeDasharray="5 3"
                          dot={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </VStack>
                </Card>

                <Card padding={3}>
                  <VStack gap={1.5}>
                    <HStack hAlign="between" vAlign="center">
                      <Heading level={4}>챔버 온도(°C) vs RF Power(W) 이상 클러스터</Heading>
                      <HStack gap={1.5}>
                        <Badge variant="teal" label="정상군" />
                        <Badge variant="red" label="이탈군" />
                      </HStack>
                    </HStack>
                    <ResponsiveContainer width="100%" height={170}>
                      <ScatterChart>
                        <CartesianGrid stroke={CHART_COLORS.grid} />
                        <XAxis
                          type="number"
                          dataKey="tempC"
                          name="온도"
                          unit="°C"
                          domain={[62, 70]}
                          tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                        />
                        <YAxis
                          type="number"
                          dataKey="rfPowerW"
                          name="RF"
                          unit="W"
                          domain={[425, 480]}
                          tick={{ fill: CHART_COLORS.axis, fontSize: 11 }}
                        />
                        <ZAxis range={[30, 80]} />
                        <Tooltip content={<WarRoomChartTooltip />} />
                        <Scatter
                          name="정상군"
                          data={scatterNormal}
                          fill={CHART_COLORS.scatterNormal}
                        />
                        <Scatter
                          name="Cpk 이탈군"
                          data={scatterOutlier}
                          fill={CHART_COLORS.scatterOutlier}
                        />
                      </ScatterChart>
                    </ResponsiveContainer>
                  </VStack>
                </Card>
              </Grid>

              {/* 하단 5,000건 가상화 테이블 */}
              <StackItem size="fill">
                {filteredLots.length === 0 ? (
                  <Card padding={4}>
                    <EmptyState
                      isCompact
                      title="선택된 타임머신·쿼리 조건에 해당하는 로트가 없습니다"
                      description="좌측 쿼리 칩을 제거하거나 시간대 범위를 넓혀주세요."
                    />
                  </Card>
                ) : (
                  <Card padding={0} height="100%">
                    <Table
                      data={filteredLots}
                      columns={lotColumns}
                      idKey="id"
                      density="compact"
                      hasHover
                      virtualization={rowsVirtualization}
                      plugins={{
                        selection: selectionPlugin,
                        sortable: sortablePlugin,
                      }}
                    />
                  </Card>
                )}
              </StackItem>

              {selectedIds.size > 0 && (
                <TableSelectionToolbar
                  selection={{
                    selectedKeys: selectedIds,
                    selectedCount: selectedIds.size,
                    hasSelection: selectedIds.size > 0,
                    clearSelection: () => setSelectedIds(new Set()),
                  }}
                  startContent={
                    <Button
                      size="sm"
                      variant="primary"
                      label="선택 로트 핀 고정 & 병렬 비교 (최대 4건)"
                      icon={<GitCompare size={14} />}
                      onClick={handlePinSelectedLots}
                    />
                  }
                />
              )}
            </VStack>
          </LayoutContent>
        }
      />

      {/* 다중 로트 병렬 비교 Drawer */}
      <Drawer
        isOpen={isCompareDrawerOpen}
        onOpenChange={setIsCompareDrawerOpen}
        label="핀 고정 로트 병렬 스펙 비교"
        width={680}
        purpose="info"
      >
        <Layout
          defaultHasDividers
          header={
            <DrawerHeader
              title={`핀 고정 로트 병렬 비교 (${pinnedLots.length}건)`}
              subtitle="정상 로트와 이탈 로트의 챔버 온도·RF Power·Cpk 편차를 나란히 대조합니다"
              onOpenChange={setIsCompareDrawerOpen}
            />
          }
          content={
            <LayoutContent padding={4}>
              <Grid columns={{ minWidth: 260, max: 2, repeat: 'fit' }} gap={3}>
                {pinnedLots.map((lot) => (
                  <Card key={lot.id} padding={3}>
                    <VStack gap={2}>
                      <HStack hAlign="between" vAlign="center">
                        <Heading level={4}>{lot.id}</Heading>
                        <Badge
                          variant={lot.cpk < 1.1 ? 'red' : 'green'}
                          label={lot.status}
                        />
                      </HStack>
                      <Divider />
                      <MetadataList columns={2}>
                        <MetadataListItem label="Lot ID">{lot.lotId}</MetadataListItem>
                        <MetadataListItem label="설비">{lot.equip}</MetadataListItem>
                        <MetadataListItem label="수율">{lot.yieldPct}%</MetadataListItem>
                        <MetadataListItem label="Cpk">{lot.cpk}</MetadataListItem>
                        <MetadataListItem label="챔버 온도">{lot.tempC} °C</MetadataListItem>
                        <MetadataListItem label="RF Power">{lot.rfPowerW} W</MetadataListItem>
                      </MetadataList>
                    </VStack>
                  </Card>
                ))}
              </Grid>
            </LayoutContent>
          }
          footer={
            <LayoutFooter>
              <HStack hAlign="end">
                <Button
                  label="닫기"
                  variant="secondary"
                  onClick={() => setIsCompareDrawerOpen(false)}
                />
              </HStack>
            </LayoutFooter>
          }
        />
      </Drawer>
    </>
  );
}
