/**
 * [패턴 2] 단일 DB 테이블 다중 필터 · 페이징/가상스크롤 전환 CRUD (100% Pure Astryx)
 * - 트리 없이 전체 폭(Full-width) 활용
 * - 상단 Grid KPI + 다중 컬럼 Selector 필터 + SegmentedControl 상태/보기모드 전환
 * - Pagination ↔ useTableRowsVirtualization 즉시 전환
 */
import { useState, useMemo } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import {
  Table,
  TableSelectionToolbar,
  useTableRowsVirtualization,
  useTableSelection,
  useTableSortable,
  type TableColumn,
  type TableSortState,
} from '@astryxdesign/core/Table';
import { Pagination } from '@astryxdesign/core/Pagination';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { Grid } from '@astryxdesign/core/Grid';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useToast } from '@astryxdesign/core/Toast';
import { Database, Plus, RotateCcw, Trash2 } from 'lucide-react';

const styles = stylex.create({
  fillColumn: {
    height: '100%',
    minHeight: 0,
  },
  growTable: {
    flex: 1,
    minHeight: 0,
  },
});

export interface FlatRecordItem extends Record<string, unknown> {
  id: string;
}

export interface FlatSelectFilter<TItem extends FlatRecordItem> {
  fieldKey: keyof TItem & string;
  label: string;
  options: Array<{ label: string; value: string }>;
}

export interface FlatKpiMetric<TItem extends FlatRecordItem> {
  label: string;
  compute: (all: TItem[], filtered: TItem[]) => string;
  caption?: string;
}

export interface FlatTableCrudProps<TItem extends FlatRecordItem> {
  title: string;
  dbTableName?: string;
  initialItems: TItem[];
  columns: TableColumn<TItem>[];
  searchKeys: Array<keyof TItem & string>;
  selectFilters?: FlatSelectFilter<TItem>[];
  kpiMetrics?: FlatKpiMetric<TItem>[];
  onCreateClick?: () => void;
}

export function FlatTableCrudPattern<TItem extends FlatRecordItem>({
  title,
  dbTableName,
  initialItems,
  columns,
  searchKeys,
  selectFilters = [],
  kpiMetrics = [],
  onCreateClick,
}: FlatTableCrudProps<TItem>) {
  const toast = useToast();
  const [items, setItems] = useState<TItem[]>(initialItems);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMap, setFilterMap] = useState<Record<string, string>>(() =>
    Object.fromEntries(selectFilters.map((f) => [f.fieldKey, 'ALL']))
  );
  const [sortState, setSortState] = useState<TableSortState<string>>([]);
  const [viewMode, setViewMode] = useState<'pagination' | 'virtual'>('pagination');
  const [page, setPage] = useState(1);
  const pageSize = 25;
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());

  const rowsVirtualization = useTableRowsVirtualization({
    rowHeight: 40,
    initialViewportHeight: 580,
  });

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = items.filter((item) => {
      for (const f of selectFilters) {
        const selected = filterMap[f.fieldKey];
        if (selected && selected !== 'ALL' && String(item[f.fieldKey]) !== selected) {
          return false;
        }
      }
      if (q) {
        return searchKeys.some((k) =>
          String(item[k] ?? '')
            .toLowerCase()
            .includes(q)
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
  }, [items, searchQuery, selectFilters, filterMap, searchKeys, sortState]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const displayedItems = useMemo(() => {
    if (viewMode === 'virtual') return filteredItems;
    const start = (page - 1) * pageSize;
    return filteredItems.slice(start, start + pageSize);
  }, [viewMode, filteredItems, page]);

  const isAllSelected =
    displayedItems.length > 0 &&
    displayedItems.every((i) => selectedRowIds.has(i.id));

  const selectionPlugin = useTableSelection<TItem>({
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
        checked ? new Set(displayedItems.map((i) => i.id)) : new Set()
      );
    },
    getIsAllSelected: () => isAllSelected,
    getIsIndeterminate: () => selectedRowIds.size > 0 && !isAllSelected,
    getRowLabel: (item) => item.id,
  });

  const sortablePlugin = useTableSortable<TItem>({
    sort: sortState,
    onSortChange: setSortState,
    allowUnsortedState: true,
  });

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterMap(Object.fromEntries(selectFilters.map((f) => [f.fieldKey, 'ALL'])));
    setPage(1);
  };

  const handleBulkDelete = () => {
    const count = selectedRowIds.size;
    setItems((prev) => prev.filter((item) => !selectedRowIds.has(item.id)));
    setSelectedRowIds(new Set());
    toast({ body: `${count}건의 레코드를 삭제했습니다.` });
  };

  return (
    <Layout
      height="fill"
      content={
        <LayoutContent isScrollable={false} padding={4}>
          <VStack gap={3} xstyle={styles.fillColumn}>
            <HStack gap={3} vAlign="center" hAlign="between">
              <HStack gap={2} vAlign="center">
                <Database size={18} />
                <Heading level={2}>{title}</Heading>
                {dbTableName && <Badge variant="neutral" label={dbTableName} />}
              </HStack>

              <HStack gap={2} vAlign="center">
                <SegmentedControl
                  label="표시 모드"
                  size="sm"
                  value={viewMode}
                  onChange={(v) => setViewMode(v as 'pagination' | 'virtual')}
                >
                  <SegmentedControlItem value="pagination" label="페이지네이션" />
                  <SegmentedControlItem value="virtual" label="가상 스크롤" />
                </SegmentedControl>
                <Button
                  label="신규 등록"
                  variant="primary"
                  icon={<Plus size={16} />}
                  onClick={onCreateClick}
                />
              </HStack>
            </HStack>

            {kpiMetrics.length > 0 && (
              <Grid columns={{ minWidth: 180, max: 4, repeat: 'fit' }} gap={3}>
                {kpiMetrics.map((m) => (
                  <Card key={m.label} padding={3}>
                    <VStack gap={1}>
                      <Text type="supporting" color="secondary">
                        {m.label}
                      </Text>
                      <Heading level={3}>
                        {m.compute(items, filteredItems)}
                      </Heading>
                      {m.caption && (
                        <Text type="supporting" color="secondary">
                          {m.caption}
                        </Text>
                      )}
                    </VStack>
                  </Card>
                ))}
              </Grid>
            )}

            <Card variant="muted" padding={3}>
              <HStack gap={2} vAlign="center" hAlign="between">
                <HStack gap={2} vAlign="center">
                  <TextInput
                    type="search"
                    label="키워드 검색"
                    isLabelHidden
                    size="sm"
                    width={260}
                    placeholder="코드, 명칭, 담당자 검색..."
                    value={searchQuery}
                    onChange={(v) => {
                      setSearchQuery(v);
                      setPage(1);
                    }}
                  />
                  {selectFilters.map((sf) => (
                    <Selector
                      key={sf.fieldKey}
                      label={sf.label}
                      isLabelHidden
                      size="sm"
                      width={170}
                      options={[
                        { label: `${sf.label}: 전체`, value: 'ALL' },
                        ...sf.options,
                      ]}
                      value={filterMap[sf.fieldKey] ?? 'ALL'}
                      onChange={(val) => {
                        setFilterMap((prev) => ({ ...prev, [sf.fieldKey]: val }));
                        setPage(1);
                      }}
                    />
                  ))}
                </HStack>

                <Button
                  size="sm"
                  variant="secondary"
                  label="필터 초기화"
                  icon={<RotateCcw size={14} />}
                  onClick={handleResetFilters}
                />
              </HStack>
            </Card>

            <StackItem size="fill" xstyle={styles.growTable}>
              {displayedItems.length === 0 ? (
                <Card padding={6}>
                  <EmptyState
                    title="조회된 데이터가 없습니다"
                    description="검색어 또는 필터 조건을 변경해 보세요."
                    actions={
                      <Button
                        label="필터 초기화"
                        variant="secondary"
                        onClick={handleResetFilters}
                      />
                    }
                  />
                </Card>
              ) : (
                <Card padding={0} height="100%">
                  <Table
                    data={displayedItems}
                    columns={columns}
                    idKey="id"
                    virtualization={
                      viewMode === 'virtual' ? rowsVirtualization : undefined
                    }
                    plugins={{
                      selection: selectionPlugin,
                      sortable: sortablePlugin,
                    }}
                  />
                </Card>
              )}
            </StackItem>

            {viewMode === 'pagination' && totalPages > 1 && (
              <HStack hAlign="between" vAlign="center">
                <Text type="supporting" color="secondary">
                  총 {filteredItems.length.toLocaleString()}건 중 {page} / {totalPages} 페이지
                </Text>
                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onChange={setPage}
                />
              </HStack>
            )}

            {selectedRowIds.size > 0 && (
              <TableSelectionToolbar
                selection={{
                  selectedKeys: selectedRowIds,
                  selectedCount: selectedRowIds.size,
                  hasSelection: selectedRowIds.size > 0,
                  clearSelection: () => setSelectedRowIds(new Set()),
                }}
                startContent={
                  <Button
                    size="sm"
                    variant="destructive"
                    label="선택 삭제"
                    icon={<Trash2 size={14} />}
                    onClick={handleBulkDelete}
                  />
                }
              />
            )}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
