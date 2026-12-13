/**
 * [패턴 4] 대량 편집 & 엑셀(TSV/CSV) 일괄 입출력 CRUD (100% Pure Astryx)
 * - Raw <table>/<input> 수제 시트 대신 Astryx Table + Dialog(Excel 붙여넣기 / Bulk Fill) 조합
 * - Dirty 변경 카운트, 유효성 오류 Banner, 일괄 저장/되돌리기 지원
 */
import { useState, useMemo } from 'react';
import * as stylex from '@stylexjs/stylex';
import {
  Layout,
  LayoutContent,
  LayoutFooter,
} from '@astryxdesign/core/Layout';
import {
  Table,
  TableSelectionToolbar,
  useTableSelection,
  type TableColumn,
  pixel,
  proportional,
} from '@astryxdesign/core/Table';
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Banner } from '@astryxdesign/core/Banner';
import { Card } from '@astryxdesign/core/Card';
import { TextArea } from '@astryxdesign/core/TextArea';
import { NumberInput } from '@astryxdesign/core/NumberInput';
import { Selector } from '@astryxdesign/core/Selector';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { useToast } from '@astryxdesign/core/Toast';
import { Upload, Wand2, Save, RotateCcw, FileSpreadsheet } from 'lucide-react';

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

export interface BatchSpecRow extends Record<string, unknown> {
  id: string;
  itemCode: string;
  itemName: string;
  lsl: number;
  target: number;
  usl: number;
}

export interface BatchGridCrudProps {
  title: string;
  initialRows: BatchSpecRow[];
  onCommit?: (rows: BatchSpecRow[]) => void;
}

export function BatchGridCrudPattern({
  title,
  initialRows,
  onCommit,
}: BatchGridCrudProps) {
  const toast = useToast();
  const [savedRows, setSavedRows] = useState<BatchSpecRow[]>(initialRows);
  const [draftRows, setDraftRows] = useState<BatchSpecRow[]>(initialRows);
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(new Set());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [isPasteOpen, setIsPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');

  const [isBulkFillOpen, setIsBulkFillOpen] = useState(false);
  const [bulkField, setBulkField] = useState<'lsl' | 'target' | 'usl'>('usl');
  const [bulkValue, setBulkValue] = useState<number>(0);

  const errorRowIds = useMemo(() => {
    const errs = new Set<string>();
    for (const row of draftRows) {
      if (row.lsl > row.usl) errs.add(row.id);
    }
    return errs;
  }, [draftRows]);

  const columns: TableColumn<BatchSpecRow>[] = useMemo(
    () => [
      { key: 'itemCode', header: '아이템 코드', width: pixel(160) },
      { key: 'itemName', header: '아이템 명칭', width: proportional(1.5) },
      { key: 'lsl', header: 'LSL (하한)', width: pixel(110), align: 'end' },
      { key: 'target', header: 'Target', width: pixel(110), align: 'end' },
      { key: 'usl', header: 'USL (상한)', width: pixel(110), align: 'end' },
    ],
    []
  );

  const isAllSelected =
    draftRows.length > 0 && draftRows.every((r) => selectedIds.has(r.id));

  const selectionPlugin = useTableSelection<BatchSpecRow>({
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
      setSelectedIds(checked ? new Set(draftRows.map((r) => r.id)) : new Set());
    },
    getIsAllSelected: () => isAllSelected,
    getIsIndeterminate: () => selectedIds.size > 0 && !isAllSelected,
    getRowLabel: (item) => item.itemCode,
  });

  // 엑셀 TSV/CSV 붙여넣기 파싱 (형식: itemCode\titemName\tlsl\ttarget\tusl)
  const handleApplyPaste = () => {
    const lines = pasteText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const added: BatchSpecRow[] = lines.map((line, idx) => {
      const cols = line.split(/\t|,/);
      const id = `BATCH-${Date.now()}-${idx}`;
      return {
        id,
        itemCode: (cols[0] ?? `ITEM-${idx + 1}`).trim(),
        itemName: (cols[1] ?? '신규 항목').trim(),
        lsl: Number(cols[2] ?? 0),
        target: Number(cols[3] ?? 0),
        usl: Number(cols[4] ?? 0),
      };
    });

    setDraftRows((prev) => [...added, ...prev]);
    setDirtyIds((prev) => {
      const next = new Set(prev);
      added.forEach((r) => next.add(r.id));
      return next;
    });
    setPasteText('');
    setIsPasteOpen(false);
    toast({ body: `엑셀 데이터 ${added.length}건을 일괄 반영했습니다.` });
  };

  const handleApplyBulkFill = () => {
    setDraftRows((prev) =>
      prev.map((row) =>
        selectedIds.has(row.id) ? { ...row, [bulkField]: bulkValue } : row
      )
    );
    setDirtyIds((prev) => {
      const next = new Set(prev);
      selectedIds.forEach((id) => next.add(id));
      return next;
    });
    setIsBulkFillOpen(false);
    toast({
      body: `선택한 ${selectedIds.size}건의 ${bulkField.toUpperCase()} 값을 ${bulkValue}로 일괄 적용했습니다.`,
    });
  };

  const handleCommit = () => {
    if (errorRowIds.size > 0) return;
    setSavedRows(draftRows);
    setDirtyIds(new Set());
    onCommit?.(draftRows);
    toast({ body: `변경 사항을 모두 저장했습니다. (총 ${draftRows.length}건)` });
  };

  const handleRevert = () => {
    setDraftRows(savedRows);
    setDirtyIds(new Set());
    toast({ body: '미저장 변경 사항을 모두 되돌렸습니다.' });
  };

  return (
    <>
      <Layout
        height="fill"
        content={
          <LayoutContent isScrollable={false} padding={4}>
            <VStack gap={3} xstyle={styles.fillColumn}>
              <HStack hAlign="between" vAlign="center">
                <HStack gap={2} vAlign="center">
                  <FileSpreadsheet size={18} />
                  <Heading level={2}>{title}</Heading>
                  <Badge variant="neutral" label={`총 ${draftRows.length}건`} />
                  {dirtyIds.size > 0 && (
                    <Badge variant="blue" label={`미저장 ${dirtyIds.size}건`} />
                  )}
                  {errorRowIds.size > 0 && (
                    <Badge variant="red" label={`오류 ${errorRowIds.size}건`} />
                  )}
                </HStack>

                <HStack gap={2} vAlign="center">
                  <Button
                    size="sm"
                    variant="secondary"
                    label="엑셀 붙여넣기"
                    icon={<Upload size={14} />}
                    onClick={() => setIsPasteOpen(true)}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    label="되돌리기"
                    icon={<RotateCcw size={14} />}
                    isDisabled={dirtyIds.size === 0}
                    onClick={handleRevert}
                  />
                  <Button
                    size="sm"
                    variant="primary"
                    label="일괄 저장"
                    icon={<Save size={14} />}
                    isDisabled={dirtyIds.size === 0 || errorRowIds.size > 0}
                    onClick={handleCommit}
                  />
                </HStack>
              </HStack>

              {errorRowIds.size > 0 && (
                <Banner
                  status="error"
                  collapsible={false}
                  title={`유효성 오류 ${errorRowIds.size}건이 감지되었습니다`}
                  description="LSL(하한)이 USL(상한)보다 큰 행을 수정한 뒤 저장할 수 있습니다."
                />
              )}

              <StackItem size="fill" xstyle={styles.growTable}>
                <Card padding={0} height="100%">
                  <Table
                    data={draftRows}
                    columns={columns}
                    getRowKey={(row) => row.id}
                    plugins={[selectionPlugin]}
                  />
                </Card>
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
                      label="선택 행 일괄 채우기"
                      icon={<Wand2 size={14} />}
                      onClick={() => setIsBulkFillOpen(true)}
                    />
                  }
                />
              )}
            </VStack>
          </LayoutContent>
        }
      />

      <Dialog
        isOpen={isPasteOpen}
        onOpenChange={setIsPasteOpen}
        width={640}
        purpose="form"
      >
        <Layout
          defaultHasDividers
          header={
            <DialogHeader
              title="엑셀(TSV / CSV) 대량 붙여넣기"
              subtitle="열 순서: 아이템코드, 아이템명칭, LSL, Target, USL (탭 또는 쉼표 구분)"
              onOpenChange={setIsPasteOpen}
            />
          }
          content={
            <LayoutContent padding={4}>
              <VStack gap={3}>
                <Text type="supporting" color="secondary">
                  엑셀에서 영역을 복사(Ctrl+C)한 뒤 아래 입력창에 붙여넣기(Ctrl+V)하세요.
                </Text>
                <TextArea
                  label="붙여넣기 데이터"
                  value={pasteText}
                  onChange={setPasteText}
                  rows={8}
                  placeholder={'ITEM-101\tCD-SEM 게이트 폭\t18.5\t20.0\t21.5'}
                  width="100%"
                />
              </VStack>
            </LayoutContent>
          }
          footer={
            <LayoutFooter>
              <HStack gap={2} hAlign="end">
                <Button
                  label="취소"
                  variant="secondary"
                  onClick={() => setIsPasteOpen(false)}
                />
                <Button
                  label="데이터 반영"
                  variant="primary"
                  onClick={handleApplyPaste}
                />
              </HStack>
            </LayoutFooter>
          }
        />
      </Dialog>

      <Dialog
        isOpen={isBulkFillOpen}
        onOpenChange={setIsBulkFillOpen}
        width={420}
        purpose="form"
      >
        <Layout
          defaultHasDividers
          header={
            <DialogHeader
              title="선택 행 일괄 채우기"
              subtitle={`선택된 ${selectedIds.size}건에 동일 값을 일괄 적용합니다.`}
              onOpenChange={setIsBulkFillOpen}
            />
          }
          content={
            <LayoutContent padding={4}>
              <VStack gap={3}>
                <Selector
                  label="대상 컬럼"
                  options={[
                    { label: 'LSL (하한)', value: 'lsl' },
                    { label: 'Target', value: 'target' },
                    { label: 'USL (상한)', value: 'usl' },
                  ]}
                  value={bulkField}
                  onChange={(v) => setBulkField(v as 'lsl' | 'target' | 'usl')}
                  width="100%"
                />
                <NumberInput
                  label="적용할 값"
                  value={bulkValue}
                  onChange={(v) => setBulkValue(v ?? 0)}
                  width="100%"
                />
              </VStack>
            </LayoutContent>
          }
          footer={
            <LayoutFooter>
              <HStack gap={2} hAlign="end">
                <Button
                  label="취소"
                  variant="secondary"
                  onClick={() => setIsBulkFillOpen(false)}
                />
                <Button
                  label="일괄 적용"
                  variant="primary"
                  onClick={handleApplyBulkFill}
                />
              </HStack>
            </LayoutFooter>
          }
        />
      </Dialog>
    </>
  );
}
