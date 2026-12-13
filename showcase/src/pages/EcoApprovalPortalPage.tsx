import { useState, useMemo } from 'react';
import {
  Layout,
  LayoutPanel,
  LayoutContent,
} from '@astryxdesign/core/Layout';
import { useResizable, ResizeHandle } from '@astryxdesign/core/Resizable';
import {
  Table,
  useTableRowExpansion,
  pixel,
  proportional,
  type TableColumn,
} from '@astryxdesign/core/Table';
import { Stepper, Step } from '@astryxdesign/core/Stepper';
import {
  CollapsibleGroup,
  Collapsible,
} from '@astryxdesign/core/Collapsible';
import {
  MetadataList,
  MetadataListItem,
} from '@astryxdesign/core/MetadataList';
import {
  CheckboxList,
  CheckboxListItem,
} from '@astryxdesign/core/CheckboxList';
import { SelectableCard } from '@astryxdesign/core/SelectableCard';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { TextInput } from '@astryxdesign/core/TextInput';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { Divider } from '@astryxdesign/core/Divider';
import { AlertDialog } from '@astryxdesign/core/AlertDialog';
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { useToast } from '@astryxdesign/core/Toast';
import {
  GitPullRequest,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

interface SpecDiffRow extends Record<string, unknown> {
  id: string;
  paramName: string;
  beforeVal: string;
  afterVal: string;
  deltaSummary: string;
  qualificationResult: string;
  rollbackRule: string;
}

interface ImpactTarget {
  id: string;
  code: string;
  name: string;
  category: string;
}

interface EcoAgenda {
  id: string;
  title: string;
  proposer: string;
  department: string;
  productLine: string;
  riskScore: number;
  stageIndex: number;
  rejected: boolean;
  effectiveDate: string;
  diffs: SpecDiffRow[];
  initialAssignedIds: string[];
}

const APPROVAL_STAGES = [
  { label: '1. 기안 접수', desc: 'PE 변경사유서' },
  { label: '2. 기술 검토', desc: '설비/공정 영향' },
  { label: '3. 신뢰성 검증', desc: 'Qual Wafer 통과' },
  { label: '4. 양산 매핑', desc: '대상 설비 확정' },
  { label: '5. 최종 승인', desc: 'MES 자동 배포' },
];

const IMPACT_POOL: ImpactTarget[] = [
  { id: 'EQ-01', code: 'RIE-ETCH-19', name: 'M16 TSV Main Etcher #19', category: 'HBM3E' },
  { id: 'EQ-02', code: 'RIE-ETCH-20', name: 'M16 TSV Main Etcher #20', category: 'HBM3E' },
  { id: 'EQ-03', code: 'RIE-ETCH-24', name: 'M16 TSV Redundancy Etcher #24', category: 'HBM3E' },
  { id: 'EQ-04', code: 'EUV-SCAN-07', name: 'M16 EUV Litho Scanner #07', category: 'DDR5-1b' },
  { id: 'EQ-05', code: 'EUV-SCAN-08', name: 'M16 EUV Litho Scanner #08', category: 'DDR5-1b' },
  { id: 'EQ-06', code: 'ALD-HKMG-03', name: 'M15X High-K ALD Chamber #03', category: 'LPDDR5X' },
  { id: 'EQ-07', code: 'ALD-HKMG-04', name: 'M15X High-K ALD Chamber #04', category: 'LPDDR5X' },
  { id: 'EQ-08', code: 'CMP-POL-11', name: 'M16 Cu Barrier CMP #11', category: 'HBM3E' },
  { id: 'EQ-09', code: 'CVD-PE-15', name: 'M16 Hardmask PECVD #15', category: 'DDR5-1b' },
  { id: 'EQ-10', code: 'MET-CDSEM-02', name: 'M16 In-line CD-SEM #02', category: '공통 계측' },
];

const INITIAL_ECOS: EcoAgenda[] = [
  {
    id: 'ECO-2026-0412',
    title: 'HBM3E 12단 TSV Bosch Etch SF6/C4F8 가스비 및 압력 변경',
    proposer: '김우주 수석',
    department: '메모리 Etch 공정기술팀',
    productLine: 'HBM3E-12H (36GB)',
    riskScore: 38,
    stageIndex: 2,
    rejected: false,
    effectiveDate: '2026-12-18',
    initialAssignedIds: ['EQ-01', 'EQ-02', 'EQ-10'],
    diffs: [
      {
        id: 'diff-1',
        paramName: 'Main Etch SF6 유량',
        beforeVal: '240 sccm',
        afterVal: '225 sccm',
        deltaSummary: '-6.25% 감량',
        qualificationResult: 'Split Lot 75매 평가 시 Sidewall Scallop 거칠기 18% 개선 및 Bottom CD 산포 Cpk 1.21 → 1.49 향상',
        rollbackRule: 'TSV Depth 48.8um 미만 연속 2매 발생 시 이전 레시피(Rev.14)로 즉시 자동 롤백',
      },
      {
        id: 'diff-2',
        paramName: 'Passivation C4F8 시간',
        beforeVal: '1.80 sec',
        afterVal: '1.95 sec',
        deltaSummary: '+0.15 sec 연장',
        qualificationResult: 'Bowing 프로파일 마진 +2.4nm 확보, 후속 Cu Seed 단선 불량 0건 검증 완료',
        rollbackRule: 'Polymer 잔류 파티클 > 12ea/wafer 검출 시 O2 Plasma 세정 주기 단축 또는 원복',
      },
      {
        id: 'diff-3',
        paramName: 'Chamber Bias RF Power',
        beforeVal: '450 W',
        afterVal: '435 W',
        deltaSummary: '-15 W 하향',
        qualificationResult: '하부 산화막 선택비(Selectivity) 14:1 → 16.5:1 개선 확인',
        rollbackRule: 'Etch Rate 3.2um/min 이하 저하 시 엔지니어 알림 발송',
      },
    ],
  },
  {
    id: 'ECO-2026-0415',
    title: '1b DDR5 Gate EUV Dose APC 피드백 가중치(Lambda) 상향',
    proposer: '한승민 책임',
    department: 'Photo APC 제어팀',
    productLine: 'DDR5-6400 1bnm',
    riskScore: 62,
    stageIndex: 1,
    rejected: false,
    effectiveDate: '2026-12-21',
    initialAssignedIds: ['EQ-04', 'EQ-05'],
    diffs: [
      {
        id: 'diff-4',
        paramName: 'EWMA 가중치 (Lambda)',
        beforeVal: '0.30',
        afterVal: '0.45',
        deltaSummary: '+0.15 민감도 상향',
        qualificationResult: 'PM 직후 초기 10매 드리프트 수렴 속도 42% 단축 시뮬레이션 검증',
        rollbackRule: 'Lot 간 Dose 변동폭 ±1.2 mJ/cm2 초과 시 Lambda 0.30 즉시 복귀',
      },
      {
        id: 'diff-5',
        paramName: 'Max Step Offset 상한',
        beforeVal: '0.40 nm',
        afterVal: '0.50 nm',
        deltaSummary: '+0.10 nm 확장',
        qualificationResult: '급격한 열팽창 구간에서 USL 이탈 빈도 78% 감소',
        rollbackRule: 'CD-SEM 계측 신뢰도 지수 < 0.90 시 보정 보류',
      },
    ],
  },
  {
    id: 'ECO-2026-0419',
    title: 'LPDDR5X High-K ALD 전구체 퍼지(Purge) 사이클 최적화',
    proposer: '최윤아 선임',
    department: '박막(Thin Film) 개발팀',
    productLine: 'LPDDR5X-8533',
    riskScore: 22,
    stageIndex: 4,
    rejected: false,
    effectiveDate: '2026-12-15',
    initialAssignedIds: ['EQ-06', 'EQ-07'],
    diffs: [
      {
        id: 'diff-6',
        paramName: 'N2 Purge Duration',
        beforeVal: '2.40 sec',
        afterVal: '2.10 sec',
        deltaSummary: '-0.30 sec (Tact 7% 단축)',
        qualificationResult: '웨이퍼 내 두께 균일도(WIWNU) 0.82% 유지 및 누설전류 동등 수준 확인',
        rollbackRule: '유전율(k-value) 편차 ±1.5% 초과 시 원복',
      },
    ],
  },
];

export function EcoApprovalPortalPage() {
  const toast = useToast();
  const [ecos, setEcos] = useState<EcoAgenda[]>(INITIAL_ECOS);
  const [selectedEcoId, setSelectedEcoId] = useState<string>(INITIAL_ECOS[0].id);
  const [expandedDiffIds, setExpandedDiffIds] = useState<Set<string>>(
    new Set(['diff-1'])
  );
  const [openSections, setOpenSections] = useState<string[]>([
    'spec-diff',
    'shuttle-map',
  ]);

  // 설비 매핑 셔틀 상태
  const [assignedMap, setAssignedMap] = useState<Record<string, Set<string>>>(() =>
    Object.fromEntries(
      INITIAL_ECOS.map((e) => [e.id, new Set(e.initialAssignedIds)])
    )
  );
  const [unassignedQuery, setUnassignedQuery] = useState('');
  const [assignedQuery, setAssignedQuery] = useState('');
  const [pickedUnassigned, setPickedUnassigned] = useState<string[]>([]);
  const [pickedAssigned, setPickedAssigned] = useState<string[]>([]);

  // 승인 / 반려 확인 AlertDialog
  const [decisionMode, setDecisionMode] = useState<'approve' | 'reject' | null>(
    null
  );

  const listResizable = useResizable({
    defaultSize: 320,
    minSize: 260,
    maxSize: 430,
    collapsible: true,
    autoSaveId: 'picasso-bench-eco-list',
  });

  const currentEco = useMemo(
    () => ecos.find((e) => e.id === selectedEcoId) ?? ecos[0],
    [ecos, selectedEcoId]
  );

  const currentAssignedSet = assignedMap[currentEco.id] ?? new Set<string>();

  const unassignedTargets = useMemo(() => {
    const q = unassignedQuery.trim().toLowerCase();
    return IMPACT_POOL.filter(
      (t) =>
        !currentAssignedSet.has(t.id) &&
        (!q ||
          t.code.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q))
    );
  }, [currentAssignedSet, unassignedQuery]);

  const assignedTargets = useMemo(() => {
    const q = assignedQuery.trim().toLowerCase();
    return IMPACT_POOL.filter(
      (t) =>
        currentAssignedSet.has(t.id) &&
        (!q ||
          t.code.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q))
    );
  }, [currentAssignedSet, assignedQuery]);

  const diffColumns = useMemo<TableColumn<SpecDiffRow>[]>(
    () => [
      { key: 'paramName', header: '레시피 파라미터', width: proportional(1.4) },
      { key: 'beforeVal', header: '변경 전 (As-Is)', width: pixel(140) },
      { key: 'afterVal', header: '변경 후 (To-Be)', width: pixel(140) },
      {
        key: 'deltaSummary',
        header: '변동 요약',
        width: pixel(160),
        renderCell: (row) => <Badge variant="blue" label={row.deltaSummary} />,
      },
    ],
    []
  );

  const expansion = useTableRowExpansion<SpecDiffRow>({
    expandedKeys: expandedDiffIds,
    onToggle: (key) =>
      setExpandedDiffIds((prev) => {
        const next = new Set(prev);
        const k = String(key);
        if (next.has(k)) next.delete(k);
        else next.add(k);
        return next;
      }),
    getRowKey: (row) => row.id,
    renderExpanded: (row) => (
      <Card variant="muted" padding={3}>
        <VStack gap={1.5}>
          <HStack gap={2} vAlign="center">
            <Badge variant="teal" label="신뢰성 평가 근거" />
            <Text type="supporting">{row.qualificationResult}</Text>
          </HStack>
          <HStack gap={2} vAlign="center">
            <Badge variant="orange" label="자동 롤백 조건" />
            <Text type="supporting" color="secondary">
              {row.rollbackRule}
            </Text>
          </HStack>
        </VStack>
      </Card>
    ),
  });

  const handleAssign = () => {
    if (pickedUnassigned.length === 0) return;
    setAssignedMap((prev) => {
      const next = new Set(prev[currentEco.id] ?? []);
      pickedUnassigned.forEach((id) => next.add(id));
      return { ...prev, [currentEco.id]: next };
    });
    toast({
      body: `[${currentEco.id}] 적용 대상 설비 ${pickedUnassigned.length}대를 추가 매핑했습니다.`,
    });
    setPickedUnassigned([]);
  };

  const handleUnassign = () => {
    if (pickedAssigned.length === 0) return;
    setAssignedMap((prev) => {
      const next = new Set(prev[currentEco.id] ?? []);
      pickedAssigned.forEach((id) => next.delete(id));
      return { ...prev, [currentEco.id]: next };
    });
    toast({
      body: `[${currentEco.id}] 설비 ${pickedAssigned.length}대 매핑을 해제했습니다.`,
    });
    setPickedAssigned([]);
  };

  const handleConfirmDecision = () => {
    if (!decisionMode) return;
    if (decisionMode === 'approve') {
      const nextStage = Math.min(APPROVAL_STAGES.length - 1, currentEco.stageIndex + 1);
      setEcos((prev) =>
        prev.map((e) =>
          e.id === currentEco.id
            ? { ...e, stageIndex: nextStage, rejected: false }
            : e
        )
      );
      toast({
        body: `[${currentEco.id}] 결재 단계가 [${APPROVAL_STAGES[nextStage].label}]로 전진 승인되었습니다.`,
      });
    } else {
      setEcos((prev) =>
        prev.map((e) =>
          e.id === currentEco.id ? { ...e, rejected: true } : e
        )
      );
      toast({
        body: `[${currentEco.id}] 안건이 반려 처리되어 기안자에게 재검토 요청이 발송되었습니다.`,
      });
    }
    setDecisionMode(null);
  };

  return (
    <>
      <Layout
        height="fill"
        defaultHasDividers
        start={
          <>
            <LayoutPanel
              resizable={listResizable}
              isScrollable={false}
              padding={3}
              label="ECO 설계변경 상신함"
            >
              <VStack gap={3} height="100%" minHeight={0}>
              <HStack hAlign="between" vAlign="center">
                <HStack gap={1.5} vAlign="center">
                  <GitPullRequest size={16} />
                  <Heading level={4}>ECO 설계변경 상신함</Heading>
                </HStack>
                <Badge variant="neutral" label={`${ecos.length}건`} />
              </HStack>

              <StackItem size="fill" isScrollable>
                <ScrollableArea label="ECO 변경 안건 목록" height="100%">
                  <VStack gap={2}>
                    {ecos.map((eco) => {
                      const isFinal = eco.stageIndex === APPROVAL_STAGES.length - 1;
                      const mappedCount = assignedMap[eco.id]?.size ?? 0;
                      return (
                        <SelectableCard
                          key={eco.id}
                          label={`${eco.id} ${eco.title}`}
                          padding={3}
                          isSelected={eco.id === currentEco.id}
                          onChange={() => {
                            setSelectedEcoId(eco.id);
                            setPickedUnassigned([]);
                            setPickedAssigned([]);
                          }}
                        >
                          <VStack gap={1.5}>
                            <HStack hAlign="between" vAlign="center">
                              <Badge variant="neutral" label={eco.id} />
                              <Badge
                                variant={
                                  eco.rejected
                                    ? 'red'
                                    : isFinal
                                      ? 'green'
                                      : 'blue'
                                }
                                label={
                                  eco.rejected
                                    ? '반려됨'
                                    : APPROVAL_STAGES[eco.stageIndex].label
                                }
                              />
                            </HStack>
                            <Text weight="semibold">{eco.title}</Text>
                            <HStack hAlign="between" vAlign="center">
                              <Text type="supporting" color="secondary">
                                {eco.proposer} · 설비 {mappedCount}대
                              </Text>
                              <Text type="supporting" color="secondary">
                                위험도 {eco.riskScore}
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
              resizable={listResizable}
              direction="horizontal"
              hasDivider
              label="ECO 상신함 너비 조절"
            />
          </>
        }
        content={
          <LayoutContent isScrollable={false} padding={4}>
            <ScrollableArea label="ECO 결재 및 영향도 매핑 본문" height="100%">
              <VStack gap={4}>
                {/* 상단 타이틀 및 결재 승인/반려 버튼 */}
                <HStack hAlign="between" vAlign="center">
                  <VStack gap={1}>
                    <HStack gap={2} vAlign="center">
                      <Badge variant="purple" label={currentEco.id} />
                      <Badge variant="teal" label={currentEco.productLine} />
                      {currentEco.rejected && (
                        <Badge variant="red" label="반려 상태" />
                      )}
                    </HStack>
                    <Heading level={2}>{currentEco.title}</Heading>
                  </VStack>

                  <HStack gap={2}>
                    <Button
                      size="sm"
                      variant="destructive"
                      label="안건 반려"
                      icon={<XCircle size={14} />}
                      isDisabled={currentEco.rejected}
                      onClick={() => setDecisionMode('reject')}
                    />
                    <Button
                      size="sm"
                      variant="primary"
                      label={
                        currentEco.stageIndex >= APPROVAL_STAGES.length - 1
                          ? '최종 승인 완료됨'
                          : '현재 단계 결재 승인'
                      }
                      icon={<CheckCircle2 size={14} />}
                      isDisabled={
                        currentEco.stageIndex >= APPROVAL_STAGES.length - 1
                      }
                      onClick={() => setDecisionMode('approve')}
                    />
                  </HStack>
                </HStack>

                {currentEco.rejected && (
                  <Banner
                    status="error"
                    collapsible={false}
                    title="이 설계 변경 안건은 반려 상태입니다"
                    description="영향 설비 매핑 또는 롤백 기준을 보완한 뒤 결재 승인을 다시 진행할 수 있습니다."
                  />
                )}

                {/* 5단계 결재 진행 Stepper */}
                <Card padding={4}>
                  <VStack gap={3}>
                    <Stepper
                      activeStep={currentEco.stageIndex}
                      indicatorPosition="on-track"
                      onStepClick={(idx) =>
                        setEcos((prev) =>
                          prev.map((e) =>
                            e.id === currentEco.id
                              ? { ...e, stageIndex: idx, rejected: false }
                              : e
                          )
                        )
                      }
                    >
                      {APPROVAL_STAGES.map((st, idx) => (
                        <Step
                          key={st.label}
                          step={idx}
                          label={st.label}
                          description={st.desc}
                        />
                      ))}
                    </Stepper>

                    <Divider />

                    <HStack hAlign="between" vAlign="center" gap={4}>
                      <MetadataList orientation="horizontal">
                        <MetadataListItem label="기안 책임자">
                          {currentEco.proposer}
                        </MetadataListItem>
                        <MetadataListItem label="주관 부서">
                          {currentEco.department}
                        </MetadataListItem>
                        <MetadataListItem label="양산 적용 예정일">
                          {currentEco.effectiveDate}
                        </MetadataListItem>
                        <MetadataListItem label="매핑 완료 설비">
                          {assignedTargets.length}대
                        </MetadataListItem>
                      </MetadataList>

                      <VStack gap={1} width={220}>
                        <ProgressBar
                          label="변경 위험도 지수"
                          value={currentEco.riskScore}
                          max={100}
                          hasValueLabel
                          variant={
                            currentEco.riskScore >= 60 ? 'warning' : 'success'
                          }
                        />
                      </VStack>
                    </HStack>
                  </VStack>
                </Card>

                {/* CollapsibleGroup: 1) useTableRowExpansion 스펙 비교표, 2) 영향 설비 셔틀 */}
                <Card padding={4}>
                  <CollapsibleGroup
                    type="multiple"
                    hasDividers
                    value={openSections}
                    onChange={(val) =>
                      setOpenSections(Array.isArray(val) ? val : [val])
                    }
                  >
                    <Collapsible
                      value="spec-diff"
                      trigger={
                        <HStack gap={2} vAlign="center">
                          <Heading level={4}>
                            1. 변경 전/후 레시피 스펙 비교 및 검증 근거 (행 좌측 화살표 클릭 시 확장)
                          </Heading>
                          <Badge
                            variant="blue"
                            label={`${currentEco.diffs.length}개 파라미터`}
                          />
                        </HStack>
                      }
                    >
                      <VStack gap={2} paddingBlockStart={2}>
                        <Card padding={0}>
                          <Table
                            data={currentEco.diffs}
                            columns={diffColumns}
                            idKey="id"
                            hasHover
                            plugins={{ expansion }}
                          />
                        </Card>
                      </VStack>
                    </Collapsible>

                    <Collapsible
                      value="shuttle-map"
                      trigger={
                        <HStack gap={2} vAlign="center">
                          <Heading level={4}>
                            2. 양산 영향 설비 · 제품군 N:M 배포 대상 매핑 셔틀
                          </Heading>
                          <Badge
                            variant="teal"
                            label={`적용 ${assignedTargets.length}대 / 미적용 ${unassignedTargets.length}대`}
                          />
                        </HStack>
                      }
                    >
                      <HStack gap={3} vAlign="stretch" paddingBlockStart={2}>
                        <StackItem size="fill">
                          <Card padding={3}>
                            <VStack gap={2}>
                              <HStack hAlign="between" vAlign="center">
                                <Heading level={4}>전체 후보 설비 풀</Heading>
                                <Badge
                                  variant="neutral"
                                  label={`${unassignedTargets.length}대`}
                                />
                              </HStack>
                              <TextInput
                                type="search"
                                label="미할당 설비 검색"
                                isLabelHidden
                                size="sm"
                                placeholder="설비코드, 공정군 필터..."
                                value={unassignedQuery}
                                onChange={setUnassignedQuery}
                                width="100%"
                              />
                              <ScrollableArea
                                label="미적용 설비 목록"
                                height={220}
                              >
                                <CheckboxList
                                  label="미적용 설비 선택"
                                  isLabelHidden
                                  value={pickedUnassigned}
                                  onChange={setPickedUnassigned}
                                >
                                  {unassignedTargets.map((t) => (
                                    <CheckboxListItem
                                      key={t.id}
                                      value={t.id}
                                      label={t.code}
                                      description={t.name}
                                      endContent={
                                        <Badge
                                          variant="neutral"
                                          label={t.category}
                                        />
                                      }
                                    />
                                  ))}
                                </CheckboxList>
                              </ScrollableArea>
                            </VStack>
                          </Card>
                        </StackItem>

                        <VStack gap={2} vAlign="center" hAlign="center">
                          <IconButton
                            label="선택 설비 배포 대상에 추가"
                            variant="primary"
                            icon={<ArrowRight size={16} />}
                            isDisabled={pickedUnassigned.length === 0}
                            onClick={handleAssign}
                          />
                          <IconButton
                            label="선택 설비 배포 대상에서 제외"
                            variant="secondary"
                            icon={<ArrowLeft size={16} />}
                            isDisabled={pickedAssigned.length === 0}
                            onClick={handleUnassign}
                          />
                        </VStack>

                        <StackItem size="fill">
                          <Card padding={3}>
                            <VStack gap={2}>
                              <HStack hAlign="between" vAlign="center">
                                <Heading level={4}>ECO 배포 확정 설비</Heading>
                                <Badge
                                  variant="teal"
                                  label={`${assignedTargets.length}대`}
                                />
                              </HStack>
                              <TextInput
                                type="search"
                                label="확정 설비 검색"
                                isLabelHidden
                                size="sm"
                                placeholder="설비코드, 공정군 필터..."
                                value={assignedQuery}
                                onChange={setAssignedQuery}
                                width="100%"
                              />
                              <ScrollableArea
                                label="배포 확정 설비 목록"
                                height={220}
                              >
                                <CheckboxList
                                  label="배포 확정 설비 선택"
                                  isLabelHidden
                                  value={pickedAssigned}
                                  onChange={setPickedAssigned}
                                >
                                  {assignedTargets.map((t) => (
                                    <CheckboxListItem
                                      key={t.id}
                                      value={t.id}
                                      label={t.code}
                                      description={t.name}
                                      endContent={
                                        <Badge
                                          variant="teal"
                                          label={t.category}
                                        />
                                      }
                                    />
                                  ))}
                                </CheckboxList>
                              </ScrollableArea>
                            </VStack>
                          </Card>
                        </StackItem>
                      </HStack>
                    </Collapsible>
                  </CollapsibleGroup>
                </Card>
              </VStack>
            </ScrollableArea>
          </LayoutContent>
        }
      />

      <AlertDialog
        isOpen={decisionMode !== null}
        onOpenChange={(open) => {
          if (!open) setDecisionMode(null);
        }}
        title={
          decisionMode === 'approve'
            ? `[${currentEco.id}] 결재 단계 승인 확정`
            : `[${currentEco.id}] 설계 변경 안건 반려`
        }
        description={
          decisionMode === 'approve'
            ? `현재 매핑된 설비 ${assignedTargets.length}대 기준으로 다음 결재 단계로 승인 전진합니다.`
            : '안건을 반려하면 현재 단계에서 보류되며 기안자에게 보완 요청 알림이 전송됩니다.'
        }
        cancelLabel="취소"
        actionLabel={decisionMode === 'approve' ? '결재 승인' : '반려 확정'}
        actionVariant={decisionMode === 'approve' ? 'primary' : 'destructive'}
        onAction={handleConfirmDecision}
      />
    </>
  );
}
