/**
 * [패턴 1] N단 TreeList + 가상화 Table + Slide-over Drawer CRUD (100% Pure Astryx)
 * - 좌측: LayoutPanel + useResizable + ResizeHandle + TreeList
 * - 우측: Breadcrumbs + 필터 Toolbar + 가상화 Table (renderCell 미사용으로 고정높이 가상화 유지)
 * - 상세/등록: Drawer + DrawerHeader + FormLayout + Grid/GridSpan + Card 그룹
 */
import { useState, useMemo, useCallback } from 'react';
import * as stylex from '@stylexjs/stylex';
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
  TableSelectionToolbar,
  useTableRowsVirtualization,
  useTableSelection,
  useTableSortable,
  type TableColumn,
  type TablePlugin,
  type TableSortState,
} from '@astryxdesign/core/Table';
import { Drawer, DrawerHeader } from '@astryxdesign/core/Drawer';
import { Breadcrumbs, BreadcrumbItem } from '@astryxdesign/core/Breadcrumbs';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { TextInput } from '@astryxdesign/core/TextInput';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { Switch } from '@astryxdesign/core/Switch';
import { TextArea } from '@astryxdesign/core/TextArea';
import { FormLayout } from '@astryxdesign/core/FormLayout';
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { Grid, GridSpan } from '@astryxdesign/core/Grid';
import { ScrollableArea } from '@astryxdesign/core/ScrollableArea';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { useToast } from '@astryxdesign/core/Toast';
import { FolderTree, Plus, Trash2, Layers } from 'lucide-react';

const styles = stylex.create({
  fillColumn: {
    height: '100%',
    minHeight: 0,
  },
  growScroll: {
    flex: 1,
    minHeight: 0,
  },
});

export interface HierarchyNode {
  id: string;
  name: string;
  code?: string;
  children?: HierarchyNode[];
}

export interface BaseRecordItem extends Record<string, unknown> {
  id: string;
  nodeId: string;
}

export interface CrudFieldSchema<TItem extends BaseRecordItem> {
  key: keyof TItem & string;
  label: string;
  type: 'text' | 'number' | 'select' | 'switch' | 'textarea';
  section?: string;
  gridSpan?: 'full' | 'half' | 'third';
  required?: boolean;
  readOnlyOnEdit?: boolean;
  placeholder?: string;
  options?: Array<{ label: string; value: string }>;
}

export interface MasterDrawerCrudProps<TItem extends BaseRecordItem> {
  domainKey: string;
  title: string;
  treeTitle: string;
  treeData: HierarchyNode[];
  initialItems: TItem[];
  columns: TableColumn<TItem>[];
  formSchema: CrudFieldSchema<TItem>[];
  searchKeys: Array<keyof TItem & string>;
  statusField?: {
    key: keyof TItem & string;
    options: Array<{ label: string; value: string }>;
  };
  onItemsChange?: (items: TItem[]) => void;
}

function collectSubtreeIds(node: HierarchyNode): string[] {
  return [
    node.id,
    ...(node.children?.flatMap((child) => collectSubtreeIds(child)) ?? []),
  ];
}

function findNodePath(
  nodes: HierarchyNode[],
  targetId: string,
  trail: HierarchyNode[] = []
): HierarchyNode[] | null {
  for (const node of nodes) {
    const nextTrail = [...trail, node];
    if (node.id === targetId) return nextTrail;
    if (node.children) {
      const found = findNodePath(node.children, targetId, nextTrail);
      if (found) return found;
    }
  }
  return null;
}

export function MasterDrawerCrudPattern<TItem extends BaseRecordItem>({
  domainKey,
  title,
  treeTitle,
  treeData,
  initialItems,
  columns,
  formSchema,
  searchKeys,
  statusField,
  onItemsChange,
}: MasterDrawerCrudProps<TItem>) {
  const toast = useToast();
  const [items, setItems] = useState<TItem[]>(initialItems);
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    treeData[0]?.id ?? ''
  );
  const [treeSearch, setTreeSearch] = useState('');
  const [tableSearch, setTableSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [includeSubtree, setIncludeSubtree] = useState(true);
  const [sortState, setSortState] = useState<TableSortState<string>>([]);
  const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(new Set());

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'create' | 'edit'>('edit');
  const [draft, setDraft] = useState<Record<string, unknown>>({});

  const treeResizable = useResizable({
    defaultSize: 300,
    minSize: 240,
    maxSize: 440,
    collapsible: true,
    autoSaveId: `picasso-tree-${domainKey}`,
  });

  const rowsVirtualization = useTableRowsVirtualization({
    rowHeight: 40,
    initialViewportHeight: 600,
  });

  const nodePath = useMemo(
    () => findNodePath(treeData, selectedNodeId) ?? [],
    [treeData, selectedNodeId]
  );
  const selectedNode = nodePath[nodePath.length - 1] ?? null;

  const activeNodeIds = useMemo(() => {
    if (!selectedNode) return new Set<string>();
    return new Set(
      includeSubtree ? collectSubtreeIds(selectedNode) : [selectedNode.id]
    );
  }, [selectedNode, includeSubtree]);

  const toTreeListItems = useCallback(
    (nodes: HierarchyNode[]): TreeListItemData[] => {
      const q = treeSearch.trim().toLowerCase();
      return nodes
        .map((node) => {
          const childItems = node.children ? toTreeListItems(node.children) : [];
          const matches =
            !q ||
            node.name.toLowerCase().includes(q) ||
            (node.code?.toLowerCase().includes(q) ?? false);
          if (!matches && childItems.length === 0) return null;
          return {
            id: node.id,
            label: node.name,
            isSelected: node.id === selectedNodeId,
            isExpanded: true,
            onClick: () => {
              setSelectedNodeId(node.id);
              setSelectedRowIds(new Set());
            },
            endContent: node.code ? (
              <Badge variant="neutral" label={node.code} />
            ) : undefined,
            children: childItems.length > 0 ? childItems : undefined,
          };
        })
        .filter((x): x is TreeListItemData => x !== null);
    },
    [treeSearch, selectedNodeId]
  );

  const treeListItems = useMemo(
    () => toTreeListItems(treeData),
    [toTreeListItems, treeData]
  );

  const visibleItems = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    const filtered = items.filter((item) => {
      if (activeNodeIds.size > 0 && !activeNodeIds.has(item.nodeId)) {
        return false;
      }
      if (statusField && statusFilter !== 'ALL') {
        if (String(item[statusField.key]) !== statusFilter) return false;
      }
      if (q) {
        return searchKeys.some((key) =>
          String(item[key] ?? '')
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
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * dir;
      }
      return String(va ?? '').localeCompare(String(vb ?? ''), 'ko') * dir;
    });
  }, [
    items,
    activeNodeIds,
    tableSearch,
    statusField,
    statusFilter,
    searchKeys,
    sortState,
  ]);

  const openEditDrawer = useCallback((item: TItem) => {
    setDrawerMode('edit');
    setDraft({ ...item });
    setIsDrawerOpen(true);
  }, []);

  const openCreateDrawer = useCallback(() => {
    setDrawerMode('create');
    setDraft({ nodeId: selectedNodeId });
    setIsDrawerOpen(true);
  }, [selectedNodeId]);

  // 가상화 유지를 위해 컬럼에 renderCell을 두지 않고 행 클릭 플러그인으로 Drawer를 연다.
  const rowClickPlugin = useMemo<TablePlugin<TItem>>(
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
            openEditDrawer(item);
          },
        },
      }),
    }),
    [openEditDrawer]
  );

  const isAllSelected =
    visibleItems.length > 0 &&
    visibleItems.every((item) => selectedRowIds.has(item.id));
  const isIndeterminate = selectedRowIds.size > 0 && !isAllSelected;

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
        checked ? new Set(visibleItems.map((i) => i.id)) : new Set()
      );
    },
    getIsAllSelected: () => isAllSelected,
    getIsIndeterminate: () => isIndeterminate,
    getRowLabel: (item) => item.id,
  });

  const sortablePlugin = useTableSortable<TItem>({
    sort: sortState,
    onSortChange: setSortState,
    allowUnsortedState: true,
  });

  const handleSave = () => {
    if (drawerMode === 'create') {
      const id = String(draft.id ?? `REC-${Date.now()}`);
      const next = [{ ...draft, id, nodeId: selectedNodeId } as TItem, ...items];
      setItems(next);
      onItemsChange?.(next);
      toast({ body: `신규 항목 [${id}]이 등록되었습니다.` });
    } else {
      const targetId = String(draft.id);
      const next = items.map((item) =>
        item.id === targetId ? ({ ...item, ...draft } as TItem) : item
      );
      setItems(next);
      onItemsChange?.(next);
      toast({ body: `항목 [${targetId}]이 수정되었습니다.` });
    }
    setIsDrawerOpen(false);
  };

  const handleBulkDelete = () => {
    const count = selectedRowIds.size;
    if (count === 0) return;
    const next = items.filter((i) => !selectedRowIds.has(i.id));
    setItems(next);
    onItemsChange?.(next);
    setSelectedRowIds(new Set());
    toast({ body: `선택한 ${count}개 항목을 삭제했습니다.` });
  };

  const sections = useMemo(() => {
    const grouped = new Map<string, CrudFieldSchema<TItem>[]>();
    for (const field of formSchema) {
      const key = field.section ?? '기본 정보';
      grouped.set(key, [...(grouped.get(key) ?? []), field]);
    }
    return Array.from(grouped.entries());
  }, [formSchema]);

  return (
    <>
      <Layout
        height="fill"
        defaultHasDividers
        start={
          <>
            <LayoutPanel
              resizable={treeResizable}
              isScrollable={false}
              padding={3}
              label={treeTitle}
            >
              <VStack gap={3} xstyle={styles.fillColumn}>
              <HStack gap={2} vAlign="center" hAlign="between">
                <HStack gap={1.5} vAlign="center">
                  <FolderTree size={16} />
                  <Heading level={4}>{treeTitle}</Heading>
                </HStack>
                <Badge variant="neutral" label={`${items.length}`} />
              </HStack>

              <TextInput
                type="search"
                label="트리 검색"
                isLabelHidden
                size="sm"
                placeholder="노드명 또는 코드 검색..."
                value={treeSearch}
                onChange={setTreeSearch}
                width="100%"
              />

              <StackItem size="fill" xstyle={styles.growScroll}>
                <ScrollableArea label="기준정보 계층 트리" height="100%">
                  <TreeList
                    items={treeListItems}
                    density="compact"
                    variant="lineGuides"
                    aria-label={treeTitle}
                  />
                </ScrollableArea>
              </StackItem>
            </VStack>
            </LayoutPanel>
            <ResizeHandle
              resizable={treeResizable}
              direction="horizontal"
              hasDivider
              label="트리 패널 크기 조절"
            />
          </>
        }
        content={
          <LayoutContent isScrollable={false} padding={4}>
            <VStack gap={3} xstyle={styles.fillColumn}>
              <HStack gap={3} vAlign="center" hAlign="between">
                <VStack gap={1}>
                  {nodePath.length > 0 && (
                    <Breadcrumbs>
                      {nodePath.map((node) => (
                        <BreadcrumbItem
                          key={node.id}
                          onClick={() => setSelectedNodeId(node.id)}
                        >
                          {node.name}
                        </BreadcrumbItem>
                      ))}
                    </Breadcrumbs>
                  )}
                  <HStack gap={2} vAlign="center">
                    <Layers size={18} />
                    <Heading level={2}>{title}</Heading>
                    <Badge
                      variant="blue"
                      label={`${visibleItems.length.toLocaleString()}건`}
                    />
                  </HStack>
                </VStack>

                <Button
                  label="신규 등록"
                  variant="primary"
                  icon={<Plus size={16} />}
                  onClick={openCreateDrawer}
                />
              </HStack>

              <Card variant="muted" padding={3}>
                <HStack gap={3} vAlign="center" hAlign="between">
                  <HStack gap={2} vAlign="center">
                    <TextInput
                      type="search"
                      label="항목 검색"
                      isLabelHidden
                      size="sm"
                      width={260}
                      placeholder="코드, 명칭 검색..."
                      value={tableSearch}
                      onChange={setTableSearch}
                    />
                    {statusField && (
                      <SegmentedControl
                        label="상태 필터"
                        size="sm"
                        value={statusFilter}
                        onChange={setStatusFilter}
                      >
                        <SegmentedControlItem value="ALL" label="전체" />
                        {statusField.options.map((opt) => (
                          <SegmentedControlItem
                            key={opt.value}
                            value={opt.value}
                            label={opt.label}
                          />
                        ))}
                      </SegmentedControl>
                    )}
                  </HStack>

                  <Switch
                    label="하위 노드 포함"
                    value={includeSubtree}
                    onChange={setIncludeSubtree}
                  />
                </HStack>
              </Card>

              <StackItem size="fill" xstyle={styles.growScroll}>
                {visibleItems.length === 0 ? (
                  <Card padding={6}>
                    <EmptyState
                      title="표시할 기준정보 항목이 없습니다"
                      description="검색 조건을 초기화하거나 신규 항목을 등록해 주세요."
                      actions={
                        <Button
                          label="신규 등록"
                          variant="primary"
                          onClick={openCreateDrawer}
                        />
                      }
                    />
                  </Card>
                ) : (
                  <Card padding={0} height="100%">
                    <Table
                      data={visibleItems}
                      columns={columns}
                      idKey="id"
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

      <Drawer
        isOpen={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        label={drawerMode === 'create' ? '신규 항목 등록' : '항목 상세 편집'}
        width={620}
        purpose="form"
      >
        <Layout
          defaultHasDividers
          header={
            <DrawerHeader
              title={drawerMode === 'create' ? '신규 기준정보 등록' : '기준정보 상세 편집'}
              subtitle={nodePath.map((n) => n.name).join(' > ')}
              onOpenChange={setIsDrawerOpen}
            />
          }
          content={
            <LayoutContent padding={4}>
              <FormLayout>
                <VStack gap={4}>
                  {sections.map(([sectionTitle, fields]) => (
                    <Card key={sectionTitle} padding={4}>
                      <VStack gap={3}>
                        <Heading level={4}>{sectionTitle}</Heading>
                        <Divider />
                        <Grid columns={6} gap={3}>
                          {fields.map((field) => {
                            const span =
                              field.gridSpan === 'half'
                                ? 3
                                : field.gridSpan === 'third'
                                  ? 2
                                  : 6;
                            const val = draft[field.key];
                            const isReadOnly =
                              drawerMode === 'edit' && Boolean(field.readOnlyOnEdit);

                            return (
                              <GridSpan key={field.key} columns={span}>
                                {field.type === 'text' && (
                                  <TextInput
                                    label={field.label}
                                    value={String(val ?? '')}
                                    onChange={(v) =>
                                      setDraft((prev) => ({ ...prev, [field.key]: v }))
                                    }
                                    placeholder={field.placeholder}
                                    isRequired={field.required}
                                    isReadOnly={isReadOnly}
                                    width="100%"
                                  />
                                )}
                                {field.type === 'number' && (
                                  <NumberInput
                                    label={field.label}
                                    value={
                                      typeof val === 'number' ? val : undefined
                                    }
                                    onChange={(v) =>
                                      setDraft((prev) => ({ ...prev, [field.key]: v }))
                                    }
                                    isRequired={field.required}
                                    isReadOnly={isReadOnly}
                                    width="100%"
                                  />
                                )}
                                {field.type === 'select' && (
                                  <Selector
                                    label={field.label}
                                    options={field.options ?? []}
                                    value={val !== undefined ? String(val) : undefined}
                                    onChange={(v) =>
                                      setDraft((prev) => ({ ...prev, [field.key]: v }))
                                    }
                                    isRequired={field.required}
                                    isReadOnly={isReadOnly}
                                    width="100%"
                                  />
                                )}
                                {field.type === 'switch' && (
                                  <Switch
                                    label={field.label}
                                    value={Boolean(val)}
                                    onChange={(checked) =>
                                      setDraft((prev) => ({
                                        ...prev,
                                        [field.key]: checked,
                                      }))
                                    }
                                    labelPosition="start"
                                    labelSpacing="spread"
                                    width="100%"
                                  />
                                )}
                                {field.type === 'textarea' && (
                                  <TextArea
                                    label={field.label}
                                    value={String(val ?? '')}
                                    onChange={(v) =>
                                      setDraft((prev) => ({ ...prev, [field.key]: v }))
                                    }
                                    rows={3}
                                    isRequired={field.required}
                                    isReadOnly={isReadOnly}
                                    width="100%"
                                  />
                                )}
                              </GridSpan>
                            );
                          })}
                        </Grid>
                      </VStack>
                    </Card>
                  ))}
                </VStack>
              </FormLayout>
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
                  label="저장"
                  variant="primary"
                  onClick={handleSave}
                />
              </HStack>
            </LayoutFooter>
          }
        />
      </Drawer>
    </>
  );
}
