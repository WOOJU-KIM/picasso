/**
 * [패턴 3] 상하 분할 워크벤치 & 좌↔우 셔틀 매핑 CRUD (100% Pure Astryx)
 * - 좌측: SelectableCard 카탈로그 리스트 (커스텀 카드 CSS 0줄)
 * - 우측 상단: FormLayout 마스터 규격 편집 + ProgressBar(marks) 기반 LSL/Target/USL 게이지
 * - 우측 하단: Dual-List Shuttle (CheckboxList + ScrollableArea + 할당/해제 액션)
 */
import { useState, useMemo } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Layout,
  LayoutPanel,
  LayoutContent,
} from '@astryxdesign/core/Layout';
import { useResizable, ResizeHandle } from '@astryxdesign/core/Resizable';
import { SelectableCard } from '@astryxdesign/core/SelectableCard';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { IconButton } from '@astryxdesign/core/IconButton';
import { TextInput } from '@astryxdesign/core/TextInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { FormLayout } from '@astryxdesign/core/FormLayout';
import { ProgressBar } from '@astryxdesign/core/ProgressBar';
import { CheckboxList, CheckboxListItem } from '@astryxdesign/core/CheckboxList';
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea';
import { Divider } from '@astryxdesign/core/Divider';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { Grid } from '@astryxdesign/core/Grid';
import { Banner } from '@astryxdesign/core/Banner';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useToast } from '@astryxdesign/core/Toast';
import { Sliders, Save, ArrowRight, ArrowLeft } from 'lucide-react';

const styles = stylex.create({
  fillColumn: {
    height: '100%',
    minHeight: 0,
  },
  growPane: {
    flex: 1,
    minHeight: 0,
  },
});

export interface SpecRuleItem {
  id: string;
  code: string;
  name: string;
  method: string;
  lsl: number;
  target: number;
  usl: number;
  unit: string;
}

export interface PoolTargetItem {
  id: string;
  code: string;
  name: string;
  family: string;
}

export interface WorkbenchShuttleProps {
  domainKey: string;
  title: string;
  initialRules: SpecRuleItem[];
  poolItems: PoolTargetItem[];
  initialRuleItemMap: Record<string, string[]>;
  methodOptions: Array<{ label: string; value: string }>;
}

export function WorkbenchShuttleCrudPattern({
  domainKey,
  title,
  initialRules,
  poolItems,
  initialRuleItemMap,
  methodOptions,
}: WorkbenchShuttleProps) {
  const toast = useToast();
  const [rules, setRules] = useState<SpecRuleItem[]>(initialRules);
  const [selectedRuleId, setSelectedRuleId] = useState<string>(
    initialRules[0]?.id ?? ''
  );
  const [catalogSearch, setCatalogSearch] = useState('');

  const [ruleItemMap, setRuleItemMap] = useState<Record<string, Set<string>>>(() =>
    Object.fromEntries(
      Object.entries(initialRuleItemMap).map(([k, ids]) => [k, new Set(ids)])
    )
  );
  const [unassignedSearch, setUnassignedSearch] = useState('');
  const [assignedSearch, setAssignedSearch] = useState('');
  const [checkedUnassigned, setCheckedUnassigned] = useState<string[]>([]);
  const [checkedAssigned, setCheckedAssigned] = useState<string[]>([]);

  const catalogResizable = useResizable({
    defaultSize: 320,
    minSize: 260,
    maxSize: 440,
    collapsible: true,
    autoSaveId: `picasso-wb-${domainKey}`,
  });

  const currentRule = useMemo(
    () => rules.find((r) => r.id === selectedRuleId) ?? null,
    [rules, selectedRuleId]
  );

  const filteredRules = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return rules;
    return rules.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        r.method.toLowerCase().includes(q)
    );
  }, [rules, catalogSearch]);

  const assignedSet = ruleItemMap[selectedRuleId] ?? new Set<string>();

  const unassignedItems = useMemo(() => {
    const q = unassignedSearch.trim().toLowerCase();
    return poolItems.filter(
      (item) =>
        !assignedSet.has(item.id) &&
        (!q ||
          item.code.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q))
    );
  }, [poolItems, assignedSet, unassignedSearch]);

  const assignedItems = useMemo(() => {
    const q = assignedSearch.trim().toLowerCase();
    return poolItems.filter(
      (item) =>
        assignedSet.has(item.id) &&
        (!q ||
          item.code.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q))
    );
  }, [poolItems, assignedSet, assignedSearch]);

  const updateCurrentRule = (patch: Partial<SpecRuleItem>) => {
    if (!currentRule) return;
    setRules((prev) =>
      prev.map((r) => (r.id === currentRule.id ? { ...r, ...patch } : r))
    );
  };

  const handleAssignSelected = () => {
    if (!currentRule || checkedUnassigned.length === 0) return;
    setRuleItemMap((prev) => {
      const nextSet = new Set(prev[currentRule.id] ?? []);
      checkedUnassigned.forEach((id) => nextSet.add(id));
      return { ...prev, [currentRule.id]: nextSet };
    });
    toast({ body: `${checkedUnassigned.length}개 항목을 규격에 할당했습니다.` });
    setCheckedUnassigned([]);
  };

  const handleUnassignSelected = () => {
    if (!currentRule || checkedAssigned.length === 0) return;
    setRuleItemMap((prev) => {
      const nextSet = new Set(prev[currentRule.id] ?? []);
      checkedAssigned.forEach((id) => nextSet.delete(id));
      return { ...prev, [currentRule.id]: nextSet };
    });
    toast({ body: `${checkedAssigned.length}개 항목을 할당 해제했습니다.` });
    setCheckedAssigned([]);
  };

  const isSpecInvalid =
    currentRule !== null &&
    (currentRule.lsl > currentRule.target || currentRule.target > currentRule.usl);

  const gaugeRange = currentRule
    ? Math.max(1, currentRule.usl - currentRule.lsl)
    : 1;
  const gaugeProgress = currentRule
    ? Math.min(
        100,
        Math.max(0, ((currentRule.target - currentRule.lsl) / gaugeRange) * 100)
      )
    : 50;

  return (
    <Layout
      height="fill"
      defaultHasDividers
      start={
        <>
          <LayoutPanel
            resizable={catalogResizable}
            isScrollable={false}
            padding={3}
            label="규격 카탈로그"
          >
            <VStack gap={3} xstyle={styles.fillColumn}>
            <HStack gap={2} vAlign="center" hAlign="between">
              <HStack gap={1.5} vAlign="center">
                <Sliders size={16} />
                <Heading level={4}>규격 카탈로그</Heading>
              </HStack>
              <Badge variant="neutral" label={`${rules.length}`} />
            </HStack>

            <TextInput
              type="search"
              label="규격 검색"
              isLabelHidden
              size="sm"
              placeholder="규격명, 코드, 기법 검색..."
              value={catalogSearch}
              onChange={setCatalogSearch}
              width="100%"
            />

            <StackItem size="fill" xstyle={styles.growPane}>
              <ScrollableArea label="규격 카탈로그 목록" height="100%">
                <VStack gap={2}>
                  {filteredRules.map((rule) => {
                    const mappedCount = ruleItemMap[rule.id]?.size ?? 0;
                    return (
                      <SelectableCard
                        key={rule.id}
                        label={`${rule.code} ${rule.name}`}
                        padding={3}
                        isSelected={rule.id === selectedRuleId}
                        onChange={() => {
                          setSelectedRuleId(rule.id);
                          setCheckedUnassigned([]);
                          setCheckedAssigned([]);
                        }}
                      >
                        <VStack gap={1}>
                          <HStack hAlign="between" vAlign="center">
                            <Badge variant="neutral" label={rule.code} />
                            <Badge variant="blue" label={`${mappedCount}건`} />
                          </HStack>
                          <Text weight="semibold">{rule.name}</Text>
                          <Text type="supporting" color="secondary">
                            {rule.method} · {rule.lsl} ~ {rule.usl} {rule.unit}
                          </Text>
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
            resizable={catalogResizable}
            direction="horizontal"
            hasDivider
            label="카탈로그 패널 크기 조절"
          />
        </>
      }
      content={
        <LayoutContent isScrollable={false} padding={4}>
          {!currentRule ? (
            <EmptyState
              title="규격을 선택해 주세요"
              description="좌측 카탈로그에서 편집할 규격을 선택하면 상세 정보와 매핑 셔틀이 표시됩니다."
            />
          ) : (
            <VStack gap={4} xstyle={styles.fillColumn}>
              {/* 상단: 마스터 규격 폼 & 네이티브 Astryx ProgressBar(marks) 게이지 */}
              <Card padding={4}>
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center">
                    <HStack gap={2} vAlign="center">
                      <Heading level={3}>{title}</Heading>
                      <Badge variant="purple" label={currentRule.code} />
                    </HStack>
                    <Button
                      size="sm"
                      variant="primary"
                      label="규격 저장"
                      icon={<Save size={14} />}
                      isDisabled={isSpecInvalid}
                      onClick={() =>
                        toast({
                          body: `[${currentRule.code}] 마스터 규격이 저장되었습니다.`,
                        })
                      }
                    />
                  </HStack>

                  {isSpecInvalid && (
                    <Banner
                      status="error"
                      collapsible={false}
                      title="규격 범위 오류"
                      description="LSL ≤ Target ≤ USL 조건을 만족해야 합니다."
                    />
                  )}

                  <FormLayout>
                    <Grid columns={{ minWidth: 160, max: 4, repeat: 'fit' }} gap={3}>
                      <Selector
                        label="분석 기법"
                        options={methodOptions}
                        value={currentRule.method}
                        onChange={(v) => updateCurrentRule({ method: v })}
                        width="100%"
                      />
                      <NumberInput
                        label={`LSL (${currentRule.unit})`}
                        value={currentRule.lsl}
                        onChange={(v) => updateCurrentRule({ lsl: v ?? 0 })}
                        width="100%"
                      />
                      <NumberInput
                        label={`Target (${currentRule.unit})`}
                        value={currentRule.target}
                        onChange={(v) => updateCurrentRule({ target: v ?? 0 })}
                        width="100%"
                      />
                      <NumberInput
                        label={`USL (${currentRule.unit})`}
                        value={currentRule.usl}
                        onChange={(v) => updateCurrentRule({ usl: v ?? 0 })}
                        width="100%"
                      />
                    </Grid>
                  </FormLayout>

                  <ProgressBar
                    label={`허용 오차 밴드 (LSL ${currentRule.lsl} / Target ${currentRule.target} / USL ${currentRule.usl} ${currentRule.unit})`}
                    value={gaugeProgress}
                    max={100}
                    variant={isSpecInvalid ? 'error' : 'success'}
                    marks={[
                      { value: 0, label: `LSL ${currentRule.lsl}` },
                      { value: gaugeProgress, label: `Target ${currentRule.target}` },
                      { value: 100, label: `USL ${currentRule.usl}` },
                    ]}
                  />
                </VStack>
              </Card>

              {/* 하단: Dual-List Shuttle (100% Astryx Card + ScrollableArea + CheckboxList) */}
              <StackItem size="fill" xstyle={styles.growPane}>
                <HStack gap={3} vAlign="stretch" xstyle={styles.fillColumn}>
                  <StackItem size="fill" xstyle={styles.growPane}>
                    <Card padding={3} height="100%">
                      <VStack gap={2} xstyle={styles.fillColumn}>
                        <HStack hAlign="between" vAlign="center">
                          <Heading level={4}>미할당 대상 풀</Heading>
                          <Badge variant="neutral" label={`${unassignedItems.length}건`} />
                        </HStack>
                        <TextInput
                          type="search"
                          label="미할당 검색"
                          isLabelHidden
                          size="sm"
                          placeholder="코드, 명칭 필터..."
                          value={unassignedSearch}
                          onChange={setUnassignedSearch}
                          width="100%"
                        />
                        <Divider />
                        <StackItem size="fill" xstyle={styles.growPane}>
                          <ScrollableArea label="미할당 아이템 목록" height="100%">
                            <CheckboxList
                              label="미할당 아이템 선택"
                              isLabelHidden
                              value={checkedUnassigned}
                              onChange={setCheckedUnassigned}
                            >
                              {unassignedItems.map((item) => (
                                <CheckboxListItem
                                  key={item.id}
                                  value={item.id}
                                  label={item.code}
                                  description={item.name}
                                  endContent={
                                    <Badge variant="neutral" label={item.family} />
                                  }
                                />
                              ))}
                            </CheckboxList>
                          </ScrollableArea>
                        </StackItem>
                      </VStack>
                    </Card>
                  </StackItem>

                  <VStack gap={2} vAlign="center" hAlign="center">
                    <IconButton
                      label="선택 항목 할당"
                      variant="primary"
                      icon={<ArrowRight size={16} />}
                      isDisabled={checkedUnassigned.length === 0}
                      onClick={handleAssignSelected}
                    />
                    <IconButton
                      label="선택 항목 해제"
                      variant="secondary"
                      icon={<ArrowLeft size={16} />}
                      isDisabled={checkedAssigned.length === 0}
                      onClick={handleUnassignSelected}
                    />
                  </VStack>

                  <StackItem size="fill" xstyle={styles.growPane}>
                    <Card padding={3} height="100%">
                      <VStack gap={2} xstyle={styles.fillColumn}>
                        <HStack hAlign="between" vAlign="center">
                          <Heading level={4}>규격 적용 대상</Heading>
                          <Badge variant="teal" label={`${assignedItems.length}건`} />
                        </HStack>
                        <TextInput
                          type="search"
                          label="적용 대상 검색"
                          isLabelHidden
                          size="sm"
                          placeholder="코드, 명칭 필터..."
                          value={assignedSearch}
                          onChange={setAssignedSearch}
                          width="100%"
                        />
                        <Divider />
                        <StackItem size="fill" xstyle={styles.growPane}>
                          <ScrollableArea label="적용 대상 아이템 목록" height="100%">
                            <CheckboxList
                              label="적용 대상 아이템 선택"
                              isLabelHidden
                              value={checkedAssigned}
                              onChange={setCheckedAssigned}
                            >
                              {assignedItems.map((item) => (
                                <CheckboxListItem
                                  key={item.id}
                                  value={item.id}
                                  label={item.code}
                                  description={item.name}
                                  endContent={
                                    <Badge variant="teal" label={item.family} />
                                  }
                                />
                              ))}
                            </CheckboxList>
                          </ScrollableArea>
                        </StackItem>
                      </VStack>
                    </Card>
                  </StackItem>
                </HStack>
              </StackItem>
            </VStack>
          )}
        </LayoutContent>
      }
    />
  );
}
