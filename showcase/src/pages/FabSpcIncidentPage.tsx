import { useState, useMemo, useCallback } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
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
  type TablePlugin,
  type TableSortState,
} from '@astryxdesign/core/Table';
import { SelectableCard } from '@astryxdesign/core/SelectableCard';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Breadcrumbs, BreadcrumbItem } from '@astryxdesign/core/Breadcrumbs';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Divider } from '@astryxdesign/core/Divider';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { TextInput } from '@astryxdesign/core/TextInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Switch } from '@astryxdesign/core/Switch';
import { TextArea } from '@astryxdesign/core/TextArea';
import { FormLayout } from '@astryxdesign/core/FormLayout';
import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { Stepper, Step } from '@astryxdesign/core/Stepper';
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea';
import { Grid, GridSpan } from '@astryxdesign/core/Grid';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useToast } from '@astryxdesign/core/Toast';
import {
  AlertTriangle,
  ShieldAlert,
  Wrench,
  Activity,
  Lock,
} from 'lucide-react';

const CHART_TOKENS = {
  measured: 'var(--color-data-categorical-blue)',
  movingAvg: 'var(--color-data-categorical-purple)',
  limit: 'var(--color-data-categorical-red)',
  target: 'var(--color-data-categorical-teal)',
  grid: 'var(--color-border)',
  axis: 'var(--color-text-secondary)',
} as const;

type Severity = 'CRITICAL' | 'WARNING' | 'RESOLVED';

interface SpcPoint {
  seq: string;
  measured: number;
  ewma: number;
}

interface SpcIncident {
  id: string;
  line: string;
  bay: string;
  equipment: string;
  chamber: string;
  parameter: string;
  unit: string;
  severity: Severity;
  lsl: number;
  target: number;
  usl: number;
  currentVal: number;
  cpk: number;
  interlocked: boolean;
  detectedAt: string;
  series: SpcPoint[];
}

interface WaferLotRow extends Record<string, unknown> {
  id: string;
  incidentId: string;
  lotId: string;
  waferNo: string;
  product: string;
  measuredVal: number;
  deltaFromTarget: number;
  disposition: string;
  chamberLock: boolean;
  engineerNote: string;
}

const INITIAL_INCIDENTS: SpcIncident[] = [
  {
    id: 'INC-2612-01',
    line: 'M16 Fab',
    bay: 'LITHO-EUV-04',
    equipment: 'EUV-SCAN-07',
    chamber: 'CH-A',
    parameter: 'Gate CD (1b DDR5)',
    unit: 'nm',
    severity: 'CRITICAL',
    lsl: 13.2,
    target: 14.0,
    usl: 14.8,
    currentVal: 15.12,
    cpk: 0.74,
    interlocked: false,
    detectedAt: '14:48:12',
    series: Array.from({ length: 28 }, (_, i) => {
      const drift = i > 18 ? (i - 18) * 0.11 : 0;
      const wave = Math.sin(i * 0.7) * 0.18;
      const measured = Number((14.02 + wave + drift).toFixed(2));
      const ewma = Number((14.0 + wave * 0.45 + drift * 0.8).toFixed(2));
      return { seq: `W${String(i + 1).padStart(2, '0')}`, measured, ewma };
    }),
  },
  {
    id: 'INC-2612-02',
    line: 'M16 Fab',
    bay: 'ETCH-HARC-02',
    equipment: 'RIE-ETCH-19',
    chamber: 'CH-C',
    parameter: 'TSV Etch Depth (HBM3E)',
    unit: 'um',
    severity: 'WARNING',
    lsl: 48.5,
    target: 50.0,
    usl: 51.5,
    currentVal: 51.34,
    cpk: 1.06,
    interlocked: false,
    detectedAt: '14:35:40',
    series: Array.from({ length: 28 }, (_, i) => {
      const drift = i > 14 ? (i - 14) * 0.08 : 0;
      const wave = Math.cos(i * 0.6) * 0.25;
      const measured = Number((50.05 + wave + drift).toFixed(2));
      const ewma = Number((50.02 + wave * 0.4 + drift * 0.75).toFixed(2));
      return { seq: `W${String(i + 1).padStart(2, '0')}`, measured, ewma };
    }),
  },
  {
    id: 'INC-2612-03',
    line: 'M15X Fab',
    bay: 'THINFILM-ALD-09',
    equipment: 'ALD-HKMG-03',
    chamber: 'CH-B',
    parameter: 'HfO2 Dielectric Thickness',
    unit: 'A',
    severity: 'CRITICAL',
    lsl: 17.0,
    target: 18.0,
    usl: 19.0,
    currentVal: 16.78,
    cpk: 0.68,
    interlocked: false,
    detectedAt: '14:21:05',
    series: Array.from({ length: 28 }, (_, i) => {
      const drift = i > 16 ? (i - 16) * -0.1 : 0;
      const wave = Math.sin(i * 0.8) * 0.16;
      const measured = Number((17.98 + wave + drift).toFixed(2));
      const ewma = Number((18.0 + wave * 0.5 + drift * 0.78).toFixed(2));
      return { seq: `W${String(i + 1).padStart(2, '0')}`, measured, ewma };
    }),
  },
  {
    id: 'INC-2612-04',
    line: 'M16 Fab',
    bay: 'CMP-CU-01',
    equipment: 'CMP-POL-11',
    chamber: 'PL-2',
    parameter: 'Post-CMP Dish Profile',
    unit: 'nm',
    severity: 'RESOLVED',
    lsl: 1.5,
    target: 3.0,
    usl: 4.5,
    currentVal: 3.08,
    cpk: 1.62,
    interlocked: false,
    detectedAt: '13:10:29',
    series: Array.from({ length: 28 }, (_, i) => {
      const wave = Math.sin(i * 0.5) * 0.22;
      const measured = Number((3.02 + wave).toFixed(2));
      const ewma = Number((3.01 + wave * 0.5).toFixed(2));
      return { seq: `W${String(i + 1).padStart(2, '0')}`, measured, ewma };
    }),
  },
];

function generateWaferHistoryRows(): WaferLotRow[] {
  const products = ['HBM3E-12H', 'DDR5-6400', 'LPDDR5X-8533', 'GDDR7-32G'];
  const dispositions = ['HOLD', 'MONITOR', 'RELEASE', 'REWORK'];
  const rows: WaferLotRow[] = [];

  for (let i = 0; i < 2400; i++) {
    const inc = INITIAL_INCIDENTS[i % INITIAL_INCIDENTS.length];
    const jitter = (((i * 17) % 41) - 20) * 0.03;
    const measuredVal = Number((inc.target + jitter + (i % 9 === 0 ? 0.85 : 0)).toFixed(2));
    const delta = Number((measuredVal - inc.target).toFixed(2));
    rows.push({
      id: `WF-${String(i + 1).padStart(4, '0')}`,
      incidentId: inc.id,
      lotId: `LOT-${26120 + Math.floor(i / 25)}`,
      waferNo: `S${String((i % 25) + 1).padStart(2, '0')}`,
      product: products[i % products.length],
      measuredVal,
      deltaFromTarget: delta,
      disposition: Math.abs(delta) > 0.7 ? 'HOLD' : dispositions[i % dispositions.length],
      chamberLock: false,
      engineerNote: Math.abs(delta) > 0.7 ? 'USL 근접/이탈 자동 홀드' : '정상 범위 계측',
    });
  }
  return rows;
}

interface SpcTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{ name: string; value: number }>;
}

function SpcChartTooltip({ active, label, payload }: SpcTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <Card padding={3} elevation="med">
      <VStack gap={1}>
        <Text type="supporting" weight="semibold">
          Wafer Slot: {label}
        </Text>
        {payload.map((entry) => (
          <HStack key={entry.name} gap={2} hAlign="between" vAlign="center">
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

export function FabSpcIncidentPage() {
  const toast = useToast();
  const [incidents, setIncidents] = useState<SpcIncident[]>(INITIAL_INCIDENTS);
  const [selectedIncidentId, setSelectedIncidentId] = useState<string>(
    INITIAL_INCIDENTS[0].id
  );
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [queueSearch, setQueueSearch] = useState('');

  // 2,400건 대용량 웨이퍼 이력 상태
  const [waferRows, setWaferRows] = useState<WaferLotRow[]>(() =>
    generateWaferHistoryRows()
  );
  const [lotSearch, setLotSearch] = useState('');
  const [dispositionFilter, setDispositionFilter] = useState('ALL');
  const [onlyCurrentIncident, setOnlyCurrentIncident] = useState(true);
  const [sortState, setSortState] = useState<TableSortState<string>>([]);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());

  // Slide-over Drawer (웨이퍼 상세 & 처분 편집)
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<WaferLotRow | null>(null);

  // 3단계 조치 승인 Stepper Wizard Dialog
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [rootCause, setRootCause] = useState('APC_DRIFT');
  const [apcOffset, setApcOffset] = useState<number>(-0.32);
  const [approver, setApprover] = useState('김우주 수석 (PE)');
  const [mitigationMemo, setMitigationMemo] = useState(
    '챔버 RF 매칭 튜닝 및 APC 피드백 오프셋 보정 적용'
  );

  // 긴급 설비 인터락 AlertDialog
  const [isInterlockAlertOpen, setIsInterlockAlertOpen] = useState(false);

  const queueResizable = useResizable({
    defaultSize: 330,
    minSize: 270,
    maxSize: 450,
    collapsible: true,
    autoSaveId: 'picasso-bench-spc-queue',
  });

  const rowsVirtualization = useTableRowsVirtualization({
    rowHeight: 40,
    initialViewportHeight: 320,
  });

  const currentIncident = useMemo(
    () => incidents.find((i) => i.id === selectedIncidentId) ?? incidents[0],
    [incidents, selectedIncidentId]
  );

  const filteredIncidents = useMemo(() => {
    const q = queueSearch.trim().toLowerCase();
    return incidents.filter((inc) => {
      if (severityFilter !== 'ALL' && inc.severity !== severityFilter) {
        return false;
      }
      if (q) {
        return (
          inc.equipment.toLowerCase().includes(q) ||
          inc.parameter.toLowerCase().includes(q) ||
          inc.id.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [incidents, severityFilter, queueSearch]);

  const visibleWaferRows = useMemo(() => {
    const q = lotSearch.trim().toLowerCase();
    const filtered = waferRows.filter((row) => {
      if (onlyCurrentIncident && row.incidentId !== currentIncident.id) {
        return false;
      }
      if (dispositionFilter !== 'ALL' && row.disposition !== dispositionFilter) {
        return false;
      }
      if (q) {
        return (
          row.lotId.toLowerCase().includes(q) ||
          row.id.toLowerCase().includes(q) ||
          row.product.toLowerCase().includes(q)
        );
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
  }, [
    waferRows,
    onlyCurrentIncident,
    currentIncident.id,
    dispositionFilter,
    lotSearch,
    sortState,
  ]);

  // 가상화 성능 유지를 위해 renderCell 없이 순수 데이터 컬럼만 정의
  const waferColumns = useMemo<TableColumn<WaferLotRow>[]>(
    () => [
      { key: 'id', header: 'Wafer ID', width: pixel(110), sortable: true },
      { key: 'lotId', header: 'Lot ID', width: pixel(130), sortable: true },
      { key: 'waferNo', header: 'Slot', width: pixel(80), sortable: true },
      { key: 'product', header: '제품군', width: pixel(140), sortable: true },
      {
        key: 'measuredVal',
        header: '계측값',
        width: pixel(110),
        align: 'end',
        sortable: true,
      },
      {
        key: 'deltaFromTarget',
        header: 'Target 편차',
        width: pixel(110),
        align: 'end',
        sortable: true,
      },
      { key: 'disposition', header: '처분 상태', width: pixel(110), sortable: true },
      { key: 'engineerNote', header: '엔지니어 비고', width: proportional(1.4) },
    ],
    []
  );

  const openRowDrawer = useCallback((row: WaferLotRow) => {
    setEditingRow({ ...row });
    setIsDrawerOpen(true);
  }, []);

  const rowClickPlugin = useMemo<TablePlugin<WaferLotRow>>(
    () => ({
      rowModel: 'flat' as const,
      transformBodyRow: (props, item) => ({
        ...props,
        htmlProps: {
          ...props.htmlProps,
          onClick: (e: React.MouseEvent<HTMLTableRowElement>) => {
            props.htmlProps?.onClick?.(e);
            const target = e.target as HTMLElement;
            if (
              target.closest('input[type="checkbox"]') ||
              target.closest('[role="checkbox"]')
            ) {
              return;
            }
            openRowDrawer(item);
          },
        },
      }),
    }),
    [openRowDrawer]
  );

  const isAllSelected =
    visibleWaferRows.length > 0 &&
    visibleWaferRows.every((r) => selectedRowIds.has(r.id));

  const selectionPlugin = useTableSelection<WaferLotRow>({
    getIsItemSelected: (item) => selectedRowIds.has(item.id),
    onSelectItem: ({ item, isSelected }) => {
      setSelectedRowIds((prev) => {
        const next = new Set(prev);
        if (isSelected) next.add(item.id);
        else next.delete(item.id);
        return next;
      });
    },
    onSelectAll: ({ isAllSelected: checked }) => {
      setSelectedRowIds(
        checked ? new Set(visibleWaferRows.map((r) => r.id)) : new Set()
      );
    },
    getIsAllSelected: () => isAllSelected,
    getIsIndeterminate: () => selectedRowIds.size > 0 && !isAllSelected,
    getRowLabel: (item) => item.id,
  });

  const sortablePlugin = useTableSortable<WaferLotRow>({
    sort: sortState,
    onSortChange: setSortState,
    allowUnsortedState: true,
  });

  const handleBulkHold = (nextDisposition: string) => {
    const count = selectedRowIds.size;
    if (count === 0) return;
    setWaferRows((prev) =>
      prev.map((row) =>
        selectedRowIds.has(row.id)
          ? { ...row, disposition: nextDisposition }
          : row
      )
    );
    setSelectedRowIds(new Set());
    toast({
      body: `선택한 웨이퍼 ${count}건을 [${nextDisposition}] 상태로 일괄 변경했습니다.`,
    });
  };

  const handleSaveDrawer = () => {
    if (!editingRow) return;
    setWaferRows((prev) =>
      prev.map((r) => (r.id === editingRow.id ? editingRow : r))
    );
    setIsDrawerOpen(false);
    toast({
      body: `[${editingRow.id}] 웨이퍼 처분 및 비고가 저장되었습니다.`,
    });
  };

  const handleCompleteWizard = () => {
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === currentIncident.id
          ? {
              ...inc,
              severity: 'RESOLVED',
              currentVal: inc.target,
              cpk: 1.54,
            }
          : inc
      )
    );
    setIsWizardOpen(false);
    setWizardStep(0);
    toast({
      body: `[${currentIncident.id}] APC 오프셋(${apcOffset}${currentIncident.unit}) 보정 및 조치 승인이 완료되었습니다.`,
    });
  };

  const handleConfirmInterlock = () => {
    setIncidents((prev) =>
      prev.map((inc) =>
        inc.id === currentIncident.id ? { ...inc, interlocked: true } : inc
      )
    );
    setIsInterlockAlertOpen(false);
    toast({
      body: `설비 [${currentIncident.equipment} / ${currentIncident.chamber}] 긴급 인터락(HOLD)이 체결되었습니다.`,
    });
  };

  // ProgressBar(marks)용 허용 오차 스케일 변환 (LSL 기준 -25% ~ USL 기준 +25% 확장 트랙)
  const span = Math.max(0.1, currentIncident.usl - currentIncident.lsl);
  const trackMin = Number((currentIncident.lsl - span * 0.3).toFixed(2));
  const trackMax = Number((currentIncident.usl + span * 0.3).toFixed(2));
  const toTrackPct = (val: number) =>
    Math.min(100, Math.max(0, Number((((val - trackMin) / (trackMax - trackMin)) * 100).toFixed(1))));

  const lslPct = toTrackPct(currentIncident.lsl);
  const targetPct = toTrackPct(currentIncident.target);
  const uslPct = toTrackPct(currentIncident.usl);
  const currentPct = toTrackPct(currentIncident.currentVal);
  const isOutOfSpec =
    currentIncident.currentVal > currentIncident.usl ||
    currentIncident.currentVal < currentIncident.lsl;

  return (
    <>
      <Layout
        height="fill"
        defaultHasDividers
        start={
          <>
            <LayoutPanel
              resizable={queueResizable}
              isScrollable={false}
              padding={3}
              label="실시간 SPC 알람 큐"
            >
              <VStack gap={3} height="100%" minHeight={0}>
              <HStack hAlign="between" vAlign="center">
                <HStack gap={1.5} vAlign="center">
                  <AlertTriangle size={16} />
                  <Heading level={4}>실시간 SPC 알람 큐</Heading>
                </HStack>
                <Badge variant="red" label={`${incidents.filter((i) => i.severity !== 'RESOLVED').length} 활성`} />
              </HStack>

              <SegmentedControl
                label="심각도 필터"
                size="sm"
                value={severityFilter}
                onChange={setSeverityFilter}
              >
                <SegmentedControlItem value="ALL" label="전체" />
                <SegmentedControlItem value="CRITICAL" label="긴급" />
                <SegmentedControlItem value="WARNING" label="경고" />
                <SegmentedControlItem value="RESOLVED" label="해결" />
              </SegmentedControl>

              <TextInput
                type="search"
                label="알람 검색"
                isLabelHidden
                size="sm"
                placeholder="설비명, 파라미터, ID 검색..."
                value={queueSearch}
                onChange={setQueueSearch}
                width="100%"
              />

              <StackItem size="fill">
                <ScrollableArea label="SPC 이상 알람 목록" height="100%">
                  <VStack gap={2}>
                    {filteredIncidents.map((inc) => {
                      const statusVariant =
                        inc.severity === 'CRITICAL'
                          ? 'error'
                          : inc.severity === 'WARNING'
                            ? 'warning'
                            : 'success';
                      const badgeVariant =
                        inc.severity === 'CRITICAL'
                          ? 'red'
                          : inc.severity === 'WARNING'
                            ? 'orange'
                            : 'green';

                      return (
                        <SelectableCard
                          key={inc.id}
                          label={`${inc.id} ${inc.equipment}`}
                          padding={3}
                          isSelected={inc.id === currentIncident.id}
                          onChange={() => {
                            setSelectedIncidentId(inc.id);
                            setSelectedRowIds(new Set());
                          }}
                        >
                          <VStack gap={1.5}>
                            <HStack hAlign="between" vAlign="center">
                              <HStack gap={1.5} vAlign="center">
                                <StatusDot
                                  variant={statusVariant}
                                  label={inc.severity}
                                  isPulsing={inc.severity === 'CRITICAL'}
                                />
                                <Text type="supporting" weight="semibold">
                                  {inc.equipment} · {inc.chamber}
                                </Text>
                              </HStack>
                              <Badge variant={badgeVariant} label={inc.severity} />
                            </HStack>

                            <Text weight="semibold">{inc.parameter}</Text>

                            <HStack hAlign="between" vAlign="center">
                              <Text type="supporting" color="secondary">
                                현재 {inc.currentVal} {inc.unit} (Cpk {inc.cpk})
                              </Text>
                              <Text type="supporting" color="secondary">
                                {inc.detectedAt}
                              </Text>
                            </HStack>
                          </VStack>
                        </SelectableCard>
                      );
                    })}
                  </VStack>
                </ScrollableArea>
              </StackItem>
            </VStack>
            </LayoutPanel>
            <ResizeHandle
              resizable={queueResizable}
              direction="horizontal"
              hasDivider
              label="SPC 알람 큐 너비 조절"
            />
          </>
        }
        content={
          <LayoutContent isScrollable={false} padding={4}>
            <VStack gap={3} height="100%" minHeight={0}>
              {/* 상단 브레드크럼 + 액션 바 */}
              <HStack hAlign="between" vAlign="center">
                <VStack gap={1}>
                  <Breadcrumbs>
                    <BreadcrumbItem>{currentIncident.line}</BreadcrumbItem>
                    <BreadcrumbItem>{currentIncident.bay}</BreadcrumbItem>
                    <BreadcrumbItem>{`${currentIncident.equipment} (${currentIncident.chamber})`}</BreadcrumbItem>
                  </Breadcrumbs>
                  <HStack gap={2} vAlign="center">
                    <Activity size={18} />
                    <Heading level={2}>{currentIncident.parameter}</Heading>
                    <Badge variant="neutral" label={currentIncident.id} />
                    {currentIncident.interlocked && (
                      <Badge variant="red" label="INTERLOCK 체결됨" />
                    )}
                  </HStack>
                </VStack>

                <HStack gap={2} vAlign="center">
                  <Button
                    size="sm"
                    variant="destructive"
                    label={currentIncident.interlocked ? '인터락 체결 완료' : '긴급 설비 인터락'}
                    icon={<Lock size={14} />}
                    isDisabled={currentIncident.interlocked}
                    onClick={() => setIsInterlockAlertOpen(true)}
                  />
                  <Button
                    size="sm"
                    variant="primary"
                    label="3단계 APC 조치 위자드"
                    icon={<Wrench size={14} />}
                    onClick={() => {
                      setWizardStep(0);
                      setIsWizardOpen(true);
                    }}
                  />
                </HStack>
              </HStack>

              {currentIncident.interlocked && (
                <Banner
                  status="warning"
                  collapsible={false}
                  title={`설비 [${currentIncident.equipment} / ${currentIncident.chamber}] 신규 로트 투입이 차단되었습니다`}
                  description="APC 보정 위자드를 완료하면 엔지니어 승인 후 인터락을 해제할 수 있습니다."
                />
              )}

              {/* 상단 KPI + ProgressBar(marks) 스펙 게이지 */}
              <Grid columns={{ minWidth: 200, max: 4, repeat: 'fit' }} gap={3}>
                <Card padding={3}>
                  <VStack gap={1}>
                    <Text type="supporting" color="secondary">
                      현재 계측치 (USL {currentIncident.usl})
                    </Text>
                    <HStack hAlign="between" vAlign="center">
                      <Heading level={3}>
                        {currentIncident.currentVal} {currentIncident.unit}
                      </Heading>
                      <Badge
                        variant={isOutOfSpec ? 'red' : 'green'}
                        label={isOutOfSpec ? 'SPEC OUT' : 'IN SPEC'}
                      />
                    </HStack>
                  </VStack>
                </Card>

                <Card padding={3}>
                  <VStack gap={1}>
                    <Text type="supporting" color="secondary">
                      공정 능력 지수 (Cpk)
                    </Text>
                    <HStack hAlign="between" vAlign="center">
                      <Heading level={3}>{currentIncident.cpk.toFixed(2)}</Heading>
                      <Badge
                        variant={currentIncident.cpk < 1.0 ? 'orange' : 'teal'}
                        label={currentIncident.cpk < 1.0 ? '기준 미달 (<1.33)' : '안정'}
                      />
                    </HStack>
                  </VStack>
                </Card>

                <Card padding={3}>
                  <VStack gap={1}>
                    <Text type="supporting" color="secondary">
                      규격 밴드 (LSL / Target / USL)
                    </Text>
                    <Heading level={4}>
                      {currentIncident.lsl} / {currentIncident.target} / {currentIncident.usl}{' '}
                      {currentIncident.unit}
                    </Heading>
                  </VStack>
                </Card>

                <Card padding={3}>
                  <VStack gap={1.5}>
                    <Text type="supporting" color="secondary">
                      실시간 허용 오차 위치 게이지
                    </Text>
                    <ProgressBar
                      label="허용 오차 게이지"
                      isLabelHidden
                      value={currentPct}
                      max={100}
                      variant={isOutOfSpec ? 'error' : 'success'}
                      marks={[
                        { value: lslPct, label: `LSL ${currentIncident.lsl}` },
                        { value: targetPct, label: `Target ${currentIncident.target}` },
                        { value: uslPct, label: `USL ${currentIncident.usl}` },
                      ]}
                    />
                  </VStack>
                </Card>
              </Grid>

              {/* 중앙 Recharts SPC 관리도 차트 */}
              <Card padding={3}>
                <VStack gap={2}>
                  <HStack hAlign="between" vAlign="center">
                    <Heading level={4}>
                      실시간 Wafer-to-Wafer SPC 관리도 (USL / Target / LSL 기준선)
                    </Heading>
                    <HStack gap={2} vAlign="center">
                      <Badge variant="blue" label="단일 계측치" />
                      <Badge variant="purple" label="EWMA 이동평균" />
                      <Badge variant="red" label="USL / LSL 한계선" />
                    </HStack>
                  </HStack>
                  <ResponsiveContainer width="100%" height={195}>
                    <LineChart data={currentIncident.series}>
                      <CartesianGrid
                        horizontal
                        vertical={false}
                        stroke={CHART_TOKENS.grid}
                      />
                      <XAxis
                        dataKey="seq"
                        tick={{ fill: CHART_TOKENS.axis, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        domain={[trackMin, trackMax]}
                        tickFormatter={(v: number) => Number(v).toFixed(1)}
                        tick={{ fill: CHART_TOKENS.axis, fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip content={<SpcChartTooltip />} />
                      <ReferenceLine
                        y={currentIncident.usl}
                        stroke={CHART_TOKENS.limit}
                        strokeDasharray="4 4"
                      />
                      <ReferenceLine
                        y={currentIncident.target}
                        stroke={CHART_TOKENS.target}
                        strokeDasharray="3 3"
                      />
                      <ReferenceLine
                        y={currentIncident.lsl}
                        stroke={CHART_TOKENS.limit}
                        strokeDasharray="4 4"
                      />
                      <Line
                        type="monotone"
                        dataKey="measured"
                        name={`계측값 (${currentIncident.unit})`}
                        stroke={CHART_TOKENS.measured}
                        strokeWidth={2}
                        dot={{ r: 2.5 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="ewma"
                        name={`EWMA (${currentIncident.unit})`}
                        stroke={CHART_TOKENS.movingAvg}
                        strokeWidth={2}
                        dot={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </VStack>
              </Card>

              {/* 하단: 2,400건 가상화 로트/웨이퍼 테이블 */}
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <HStack gap={2} vAlign="center">
                  <Heading level={4}>연관 웨이퍼 계측 이력</Heading>
                  <Badge
                    variant="blue"
                    label={`${visibleWaferRows.length.toLocaleString()}건`}
                  />
                </HStack>

                <HStack gap={2} vAlign="center" wrap="wrap">
                  <TextInput
                    type="search"
                    label="웨이퍼 검색"
                    isLabelHidden
                    size="sm"
                    width={180}
                    placeholder="Lot, Wafer, 제품..."
                    value={lotSearch}
                    onChange={setLotSearch}
                  />
                  <SegmentedControl
                    label="처분 상태 필터"
                    size="sm"
                    value={dispositionFilter}
                    onChange={setDispositionFilter}
                  >
                    <SegmentedControlItem value="ALL" label="전체" />
                    <SegmentedControlItem value="HOLD" label="HOLD" />
                    <SegmentedControlItem value="MONITOR" label="MONITOR" />
                    <SegmentedControlItem value="RELEASE" label="RELEASE" />
                  </SegmentedControl>
                  <Switch
                    label="현재 알람만"
                    value={onlyCurrentIncident}
                    onChange={setOnlyCurrentIncident}
                  />
                </HStack>
              </HStack>

              <StackItem size="fill">
                {visibleWaferRows.length === 0 ? (
                  <Card padding={4}>
                    <EmptyState
                      isCompact
                      title="조건에 일치하는 웨이퍼 이력이 없습니다"
                      description="필터 조건을 해제하거나 전체 알람 보기로 전환하세요."
                    />
                  </Card>
                ) : (
                  <Card padding={0} height="100%">
                    <Table
                      data={visibleWaferRows}
                      columns={waferColumns}
                      idKey="id"
                      density="compact"
                      hasHover
                      virtualization={rowsVirtualization}
                      plugins={{
                        selection: selectionPlugin,
                        sortable: sortablePlugin,
                        rowClick: rowClickPlugin,
                      }}
                    />
                  </Card>
                )}
              </StackItem>

              {selectedRowIds.size > 0 && (
                <TableSelectionToolbar
                  selection={{
                    selectedKeys: selectedRowIds,
                    selectedCount: selectedRowIds.size,
                    hasSelection: selectedRowIds.size > 0,
                    clearSelection: () => setSelectedRowIds(new Set()),
                  }}
                  startContent={
                    <HStack gap={2}>
                      <Button
                        size="sm"
                        variant="destructive"
                        label="일괄 HOLD 격리"
                        icon={<ShieldAlert size={14} />}
                        onClick={() => handleBulkHold('HOLD')}
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        label="일괄 RELEASE 해제"
                        onClick={() => handleBulkHold('RELEASE')}
                      />
                    </HStack>
                  }
                />
              )}
            </VStack>
          </LayoutContent>
        }
      />

      {/* 행 클릭 시 열리는 Slide-over Drawer */}
      <Drawer
        isOpen={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        label="웨이퍼 계측 상세 및 처분 편집"
        width={520}
        purpose="form"
      >
        <Layout
          defaultHasDividers
          header={
            <DrawerHeader
              title={editingRow ? `${editingRow.id} (${editingRow.lotId})` : '웨이퍼 상세'}
              subtitle={`${currentIncident.equipment} · ${currentIncident.parameter}`}
              onOpenChange={setIsDrawerOpen}
              endContent={
                editingRow ? (
                  <Badge variant="purple" label={editingRow.disposition} />
                ) : undefined
              }
            />
          }
          content={
            <LayoutContent padding={4}>
              {editingRow && (
                <FormLayout>
                  <VStack gap={4}>
                    <Card padding={3} variant="muted">
                      <Grid columns={3} gap={3}>
                        <GridSpan columns={1}>
                          <VStack gap={0.5}>
                            <Text type="supporting" color="secondary">
                              제품군
                            </Text>
                            <Text weight="semibold">{editingRow.product}</Text>
                          </VStack>
                        </GridSpan>
                        <GridSpan columns={1}>
                          <VStack gap={0.5}>
                            <Text type="supporting" color="secondary">
                              Slot 번호
                            </Text>
                            <Text weight="semibold">{editingRow.waferNo}</Text>
                          </VStack>
                        </GridSpan>
                        <GridSpan columns={1}>
                          <VStack gap={0.5}>
                            <Text type="supporting" color="secondary">
                              Target 편차
                            </Text>
                            <Text weight="semibold">{editingRow.deltaFromTarget}</Text>
                          </VStack>
                        </GridSpan>
                      </Grid>
                    </Card>

                    <Card padding={4}>
                      <VStack gap={3}>
                        <Heading level={4}>품질 엔지니어 처분 입력</Heading>
                        <Divider />
                        <Selector
                          label="웨이퍼 처분 상태 (Disposition)"
                          options={[
                            { label: 'HOLD (격리 보류)', value: 'HOLD' },
                            { label: 'MONITOR (추적 관찰)', value: 'MONITOR' },
                            { label: 'REWORK (재작업 지시)', value: 'REWORK' },
                            { label: 'RELEASE (양품 진행)', value: 'RELEASE' },
                          ]}
                          value={editingRow.disposition}
                          onChange={(val) =>
                            setEditingRow({ ...editingRow, disposition: val })
                          }
                          width="100%"
                        />
                        <NumberInput
                          label={`재계측 보정값 (${currentIncident.unit})`}
                          value={editingRow.measuredVal}
                          onChange={(val) =>
                            setEditingRow({
                              ...editingRow,
                              measuredVal: val ?? editingRow.measuredVal,
                            })
                          }
                          width="100%"
                        />
                        <Switch
                          label="후속 로트 챔버 투입 잠금 요청"
                          value={editingRow.chamberLock}
                          onChange={(checked) =>
                            setEditingRow({ ...editingRow, chamberLock: checked })
                          }
                          labelPosition="start"
                          labelSpacing="spread"
                          width="100%"
                        />
                        <TextArea
                          label="엔지니어 조치 코멘트"
                          rows={3}
                          value={editingRow.engineerNote}
                          onChange={(val) =>
                            setEditingRow({ ...editingRow, engineerNote: val })
                          }
                          width="100%"
                        />
                      </VStack>
                    </Card>
                  </VStack>
                </FormLayout>
              )}
            </LayoutContent>
          }
          footer={
            <LayoutFooter>
              <HStack gap={2} hAlign="end">
                <Button
                  label="취소"
                  variant="secondary"
                  onClick={() => setIsDrawerOpen(false)}
                />
                <Button
                  label="처분 저장"
                  variant="primary"
                  onClick={handleSaveDrawer}
                />
              </HStack>
            </LayoutFooter>
          }
        />
      </Drawer>

      {/* 3단계 Stepper 조치 승인 위자드 Dialog */}
      <Dialog
        isOpen={isWizardOpen}
        onOpenChange={setIsWizardOpen}
        width={680}
        purpose="form"
      >
        <Layout
          defaultHasDividers
          header={
            <DialogHeader
              title={`[${currentIncident.id}] 3단계 APC 보정 & 조치 위자드`}
              subtitle={`${currentIncident.equipment} · ${currentIncident.parameter}`}
              onOpenChange={setIsWizardOpen}
            />
          }
          content={
            <LayoutContent padding={4}>
              <VStack gap={4}>
                <Stepper
                  activeStep={wizardStep}
                  onStepClick={setWizardStep}
                  indicatorPosition="on-track"
                >
                  <Step step={0} label="원인 진단" description="FDC 센서 상관분석" />
                  <Step step={1} label="APC 보정값" description="레시피 오프셋 지정" />
                  <Step step={2} label="승인 및 해제" description="PE 책임자 확정" />
                </Stepper>

                <Divider />

                {wizardStep === 0 && (
                  <Card padding={4}>
                    <VStack gap={3}>
                      <Heading level={4}>1단계: 이상 원인 분류 선택</Heading>
                      <Selector
                        label="FDC 주요 이상 원인"
                        options={[
                          { label: 'APC 피드백 드리프트 (Dose / RF Offset)', value: 'APC_DRIFT' },
                          { label: '챔버 PM 후 시즈닝 부족', value: 'CHAMBER_SEASONING' },
                          { label: '가스 유량계(MFC) 헌팅', value: 'MFC_HUNTING' },
                        ]}
                        value={rootCause}
                        onChange={setRootCause}
                        width="100%"
                      />
                      <Banner
                        status="info"
                        collapsible={false}
                        title="AI FDC 자동 상관분석 결과"
                        description="최근 9매 웨이퍼에서 RF Reflected Power +4.2% 상승과 CD 드리프트 간 상관계수 r=0.91이 감지되었습니다."
                      />
                    </VStack>
                  </Card>
                )}

                {wizardStep === 1 && (
                  <Card padding={4}>
                    <VStack gap={3}>
                      <Heading level={4}>2단계: APC 레시피 보정 파라미터 입력</Heading>
                      <NumberInput
                        label={`적용할 Target 보정 오프셋 (${currentIncident.unit})`}
                        value={apcOffset}
                        onChange={(v) => setApcOffset(v ?? 0)}
                        width="100%"
                      />
                      <TextArea
                        label="보정 근거 및 시뮬레이션 메모"
                        rows={3}
                        value={mitigationMemo}
                        onChange={setMitigationMemo}
                        width="100%"
                      />
                    </VStack>
                  </Card>
                )}

                {wizardStep === 2 && (
                  <Card padding={4}>
                    <VStack gap={3}>
                      <Heading level={4}>3단계: 최종 조치 요약 및 승인</Heading>
                      <TextInput
                        label="승인 책임 엔지니어"
                        value={approver}
                        onChange={setApprover}
                        width="100%"
                      />
                      <Card variant="muted" padding={3}>
                        <VStack gap={1}>
                          <Text type="supporting">
                            • 원인 코드: {rootCause}
                          </Text>
                          <Text type="supporting">
                            • 적용 APC 오프셋: {apcOffset} {currentIncident.unit}
                          </Text>
                          <Text type="supporting">
                            • 승인자: {approver}
                          </Text>
                        </VStack>
                      </Card>
                    </VStack>
                  </Card>
                )}
              </VStack>
            </LayoutContent>
          }
          footer={
            <LayoutFooter>
              <HStack hAlign="between" vAlign="center">
                <Button
                  label="이전 단계"
                  variant="secondary"
                  isDisabled={wizardStep === 0}
                  onClick={() => setWizardStep((s) => Math.max(0, s - 1))}
                />
                <HStack gap={2}>
                  <Button
                    label="닫기"
                    variant="secondary"
                    onClick={() => setIsWizardOpen(false)}
                  />
                  {wizardStep < 2 ? (
                    <Button
                      label="다음 단계"
                      variant="primary"
                      onClick={() => setWizardStep((s) => s + 1)}
                    />
                  ) : (
                    <Button
                      label="조치 승인 완료"
                      variant="primary"
                      onClick={handleCompleteWizard}
                    />
                  )}
                </HStack>
              </HStack>
            </LayoutFooter>
          }
        />
      </Dialog>

      {/* 위험 설비 인터락 확인 AlertDialog */}
      <AlertDialog
        isOpen={isInterlockAlertOpen}
        onOpenChange={setIsInterlockAlertOpen}
        title={`${currentIncident.equipment} (${currentIncident.chamber}) 긴급 인터락 체결`}
        description="인터락을 체결하면 MES에서 해당 챔버로의 신규 로트 투입이 즉시 차단됩니다. 계속 진행하시겠습니까?"
        cancelLabel="취소"
        actionLabel="긴급 인터락 체결"
        actionVariant="destructive"
        onAction={handleConfirmInterlock}
      />
    </>
  );
}
