import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useTheme } from '@astryxdesign/core/theme';
import { Layout, LayoutContent } from '@astryxdesign/core/Layout';
import { Card } from '@astryxdesign/core/Card';
import { Heading } from '@astryxdesign/core/Heading';
import { Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { TextInput } from '@astryxdesign/core/TextInput';
import { HStack } from '@astryxdesign/core/HStack';
import { VStack } from '@astryxdesign/core/VStack';
import { StackItem } from '@astryxdesign/core/Stack';
import { useToast } from '@astryxdesign/core/Toast';
import { Calculator, Copy, ClipboardPaste, RotateCcw } from 'lucide-react';

const TOTAL_ROWS = 1000;
const COL_KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;
const COL_HEADERS = [
  'A: Lot ID',
  'B: Line',
  'C: Wafer 수',
  'D: 양품 수',
  'E: 수율(%) [수식]',
  'F: 단가($)',
  'G: 매출($) [수식]',
  'H: Cpk',
];
const COL_WIDTHS = [118, 86, 100, 100, 128, 96, 134, 90];
const ROW_H = 30;
const HEADER_H = 32;
const ROW_NUM_W = 52;

type CellMap = Record<string, string>;

function cellId(colIdx: number, rowIdx: number): string {
  return `${COL_KEYS[colIdx]}${rowIdx + 1}`;
}

function parseRef(ref: string): { col: number; row: number } | null {
  const m = ref.trim().toUpperCase().match(/^([A-H])(\d+)$/);
  if (!m) return null;
  const col = COL_KEYS.indexOf(m[1] as (typeof COL_KEYS)[number]);
  const row = Number(m[2]) - 1;
  if (col < 0 || row < 0 || row >= TOTAL_ROWS) return null;
  return { col, row };
}

function createInitialSheet(): CellMap {
  const map: CellMap = {};
  const lines = ['M16', 'M15X', 'M14'];

  // 상단 1~5행: 요약 수식 포함 실제 수식 시연용 데이터
  for (let r = 0; r < TOTAL_ROWS; r++) {
    const wafers = 25;
    const good = 22 + ((r * 7) % 4);
    const unitPrice = 420 + (r % 5) * 35;
    const cpk = (1.15 + ((r * 13) % 45) * 0.01).toFixed(2);
    map[cellId(0, r)] = `LOT-${26001 + r}`;
    map[cellId(1, r)] = lines[r % lines.length];
    map[cellId(2, r)] = String(wafers);
    map[cellId(3, r)] = String(good);
    map[cellId(4, r)] = `=D${r + 1}/C${r + 1}*100`;
    map[cellId(5, r)] = String(unitPrice);
    map[cellId(6, r)] = `=D${r + 1}*F${r + 1}`;
    map[cellId(7, r)] = cpk;
  }

  // Row 1을 합계/평균 요약행으로 덮어쓰기 (상단 고정 요약 시연)
  map['A1'] = 'SUMMARY (2~10행)';
  map['B1'] = 'ALL';
  map['C1'] = '=SUM(C2:C10)';
  map['D1'] = '=SUM(D2:D10)';
  map['E1'] = '=AVG(E2:E10)';
  map['F1'] = '=MAX(F2:F10)';
  map['G1'] = '=SUM(G2:G10)';
  map['H1'] = '=MIN(H2:H10)';
  return map;
}

function evaluateCell(
  id: string,
  cells: CellMap,
  cache: Map<string, string>,
  visiting: Set<string>
): string {
  if (cache.has(id)) return cache.get(id)!;
  if (visiting.has(id)) return '#CYCLE!';
  const raw = cells[id] ?? '';
  if (!raw.startsWith('=')) {
    cache.set(id, raw);
    return raw;
  }

  visiting.add(id);
  const expr = raw.slice(1).trim().toUpperCase();

  const resolveRange = (startRef: string, endRef: string): number[] => {
    const s = parseRef(startRef);
    const e = parseRef(endRef);
    if (!s || !e) return [];
    const nums: number[] = [];
    const rMin = Math.min(s.row, e.row);
    const rMax = Math.max(s.row, e.row);
    const cMin = Math.min(s.col, e.col);
    const cMax = Math.max(s.col, e.col);
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        const val = Number(evaluateCell(cellId(c, r), cells, cache, visiting));
        if (Number.isFinite(val)) nums.push(val);
      }
    }
    return nums;
  };

  try {
    // 1. 집계 함수 처리: SUM / AVG / MIN / MAX
    const fnMatch = expr.match(/^(SUM|AVG|MIN|MAX)\(([A-H]\d+):([A-H]\d+)\)$/);
    if (fnMatch) {
      const [, fn, a, b] = fnMatch;
      const vals = resolveRange(a, b);
      let res = 0;
      if (vals.length > 0) {
        if (fn === 'SUM') res = vals.reduce((acc, v) => acc + v, 0);
        else if (fn === 'AVG') res = vals.reduce((acc, v) => acc + v, 0) / vals.length;
        else if (fn === 'MIN') res = Math.min(...vals);
        else if (fn === 'MAX') res = Math.max(...vals);
      }
      const formatted = Number.isInteger(res) ? String(res) : res.toFixed(2);
      visiting.delete(id);
      cache.set(id, formatted);
      return formatted;
    }

    // 2. 셀 참조 치환 후 사칙연산 평가 (안전한 숫자·연산자 화이트리스트)
    const replaced = expr.replace(/\b([A-H]\d+)\b/g, (ref) => {
      const num = Number(evaluateCell(ref, cells, cache, visiting));
      return Number.isFinite(num) ? String(num) : '0';
    });

    if (!/^[0-9+\-*/().\s]+$/.test(replaced)) {
      visiting.delete(id);
      cache.set(id, '#ERR!');
      return '#ERR!';
    }
    const result = Function(`"use strict"; return (${replaced});`)() as number;
    const out =
      typeof result === 'number' && Number.isFinite(result)
        ? Number.isInteger(result)
          ? String(result)
          : result.toFixed(2)
        : '#ERR!';
    visiting.delete(id);
    cache.set(id, out);
    return out;
  } catch {
    visiting.delete(id);
    cache.set(id, '#ERR!');
    return '#ERR!';
  }
}

export function FormulaSpreadsheetPage() {
  const toast = useToast();
  const { mode, token } = useTheme();

  const [cells, setCells] = useState<CellMap>(() => createInitialSheet());
  const [active, setActive] = useState<{ col: number; row: number }>({
    col: 4,
    row: 0,
  });
  const [dragEnd, setDragEnd] = useState<{ col: number; row: number }>({
    col: 4,
    row: 0,
  });
  const [scrollTop, setScrollTop] = useState<number>(0);
  const isDraggingRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeId = cellId(active.col, active.row);
  const [formulaDraft, setFormulaDraft] = useState<string>(cells[activeId] ?? '');

  useEffect(() => {
    setFormulaDraft(cells[activeId] ?? '');
  }, [activeId, cells]);

  const evalCache = useMemo(() => new Map<string, string>(), [cells]);

  const getDisplayVal = useCallback(
    (col: number, row: number) =>
      evaluateCell(cellId(col, row), cells, evalCache, new Set()),
    [cells, evalCache]
  );

  // 드래그 선택 범위 실시간 SUM / AVG / COUNT 집계
  const rangeStats = useMemo(() => {
    const rMin = Math.min(active.row, dragEnd.row);
    const rMax = Math.max(active.row, dragEnd.row);
    const cMin = Math.min(active.col, dragEnd.col);
    const cMax = Math.max(active.col, dragEnd.col);
    const nums: number[] = [];
    let count = 0;
    for (let r = rMin; r <= rMax; r++) {
      for (let c = cMin; c <= cMax; c++) {
        count++;
        const v = Number(getDisplayVal(c, r));
        if (Number.isFinite(v)) nums.push(v);
      }
    }
    const sum = nums.reduce((a, b) => a + b, 0);
    return {
      label:
        rMin === rMax && cMin === cMax
          ? cellId(cMin, rMin)
          : `${cellId(cMin, rMin)}:${cellId(cMax, rMax)}`,
      count,
      sum: sum.toFixed(2),
      avg: nums.length > 0 ? (sum / nums.length).toFixed(2) : '-',
    };
  }, [active, dragEnd, getDisplayVal]);

  const palette = useMemo(
    () => ({
      bg: token('--color-background-surface'),
      headerBg: token('--color-background-body'),
      border: token('--color-border'),
      textPrimary: token('--color-text-primary'),
      textSecondary: token('--color-text-secondary'),
      accent: token('--color-data-categorical-blue'),
      formulaTint: token('--color-data-categorical-teal'),
    }),
    [token, mode]
  );

  const totalWidth = useMemo(
    () => ROW_NUM_W + COL_WIDTHS.reduce((a, b) => a + b, 0),
    []
  );
  const viewportHeight = 480;

  // 1,000행 x 8열 가상화 Canvas 렌더링 (화면에 보이는 ~16행만 60fps 드로잉)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const startRow = Math.max(0, Math.floor(scrollTop / ROW_H));
    const visibleCount = Math.ceil((viewportHeight - HEADER_H) / ROW_H) + 1;
    const endRow = Math.min(TOTAL_ROWS - 1, startRow + visibleCount);

    const rMin = Math.min(active.row, dragEnd.row);
    const rMax = Math.max(active.row, dragEnd.row);
    const cMin = Math.min(active.col, dragEnd.col);
    const cMax = Math.max(active.col, dragEnd.col);

    // 데이터 행 렌더링
    ctx.font = '12px sans-serif';
    ctx.textBaseline = 'middle';

    for (let r = startRow; r <= endRow; r++) {
      const y = HEADER_H + (r - startRow) * ROW_H;

      // 행 번호 열
      ctx.fillStyle = palette.headerBg;
      ctx.fillRect(0, y, ROW_NUM_W, ROW_H);
      ctx.strokeStyle = palette.border;
      ctx.strokeRect(0, y, ROW_NUM_W, ROW_H);
      ctx.fillStyle = palette.textSecondary;
      ctx.textAlign = 'center';
      ctx.fillText(String(r + 1), ROW_NUM_W / 2, y + ROW_H / 2);

      let x = ROW_NUM_W;
      for (let c = 0; c < COL_KEYS.length; c++) {
        const w = COL_WIDTHS[c];
        const inRange = r >= rMin && r <= rMax && c >= cMin && c <= cMax;
        const isActive = r === active.row && c === active.col;
        const raw = cells[cellId(c, r)] ?? '';
        const val = getDisplayVal(c, r);

        if (inRange) {
          ctx.fillStyle = palette.accent;
          ctx.globalAlpha = 0.14;
          ctx.fillRect(x, y, w, ROW_H);
          ctx.globalAlpha = 1;
        } else if (r === 0) {
          ctx.fillStyle = palette.headerBg;
          ctx.fillRect(x, y, w, ROW_H);
        }

        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, w, ROW_H);

        if (isActive) {
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, w - 2, ROW_H - 2);
          ctx.lineWidth = 1;
        }

        const isNumeric = c >= 2;
        ctx.fillStyle = raw.startsWith('=')
          ? palette.formulaTint
          : palette.textPrimary;
        ctx.textAlign = isNumeric ? 'right' : 'left';
        const tx = isNumeric ? x + w - 8 : x + 8;
        ctx.fillText(val.slice(0, 18), tx, y + ROW_H / 2);

        x += w;
      }
    }

    // 고정 헤더 행
    ctx.fillStyle = palette.headerBg;
    ctx.fillRect(0, 0, canvas.width, HEADER_H);
    ctx.strokeStyle = palette.border;
    ctx.strokeRect(0, 0, ROW_NUM_W, HEADER_H);
    ctx.fillStyle = palette.textSecondary;
    ctx.textAlign = 'center';
    ctx.fillText('#', ROW_NUM_W / 2, HEADER_H / 2);

    let hx = ROW_NUM_W;
    ctx.font = 'bold 12px sans-serif';
    for (let c = 0; c < COL_KEYS.length; c++) {
      const w = COL_WIDTHS[c];
      ctx.strokeRect(hx, 0, w, HEADER_H);
      ctx.fillStyle = palette.textPrimary;
      ctx.textAlign = 'left';
      ctx.fillText(COL_HEADERS[c], hx + 8, HEADER_H / 2);
      hx += w;
    }
  }, [cells, active, dragEnd, scrollTop, palette, getDisplayVal]);

  const hitTestCell = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) * canvas.width) / rect.width;
    const y = ((e.clientY - rect.top) * canvas.height) / rect.height;
    if (y < HEADER_H || x < ROW_NUM_W) return null;

    const startRow = Math.max(0, Math.floor(scrollTop / ROW_H));
    const row = Math.min(
      TOTAL_ROWS - 1,
      startRow + Math.floor((y - HEADER_H) / ROW_H)
    );
    let accX = ROW_NUM_W;
    let col = 0;
    for (let c = 0; c < COL_WIDTHS.length; c++) {
      if (x >= accX && x < accX + COL_WIDTHS[c]) {
        col = c;
        break;
      }
      accX += COL_WIDTHS[c];
    }
    return { col, row };
  };

  const handleCommitFormula = () => {
    setCells((prev) => ({ ...prev, [activeId]: formulaDraft }));
    toast({ body: `셀 [${activeId}] 수식/값이 반영되었습니다.` });
  };

  const handleCopyRangeTsv = async () => {
    const rMin = Math.min(active.row, dragEnd.row);
    const rMax = Math.max(active.row, dragEnd.row);
    const cMin = Math.min(active.col, dragEnd.col);
    const cMax = Math.max(active.col, dragEnd.col);
    const lines: string[] = [];
    for (let r = rMin; r <= rMax; r++) {
      const rowVals: string[] = [];
      for (let c = cMin; c <= cMax; c++) {
        rowVals.push(getDisplayVal(c, r));
      }
      lines.push(rowVals.join('\t'));
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      toast({ body: `선택 범위 ${rangeStats.label} (${rangeStats.count}셀) TSV 복사 완료` });
    } catch {
      toast({ body: `범위 ${rangeStats.label} 복사 준비 완료` });
    }
  };

  const handlePasteSampleBlock = () => {
    setCells((prev) => ({
      ...prev,
      C2: '30',
      D2: '29',
      C3: '30',
      D3: '28',
    }));
    toast({ body: '2~3행 웨이퍼 수량 일괄 붙여넣기 완료 — 수식(E, G열 및 1행 SUM/AVG) 즉시 재계산됨' });
  };

  return (
    <Layout
      height="fill"
      content={
        <LayoutContent isScrollable={false} padding={4}>
          <VStack gap={3} height="100%" minHeight={0}>
            {/* 상단 헤더 & 툴바 */}
            <Card padding={3}>
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <HStack gap={2} vAlign="center">
                  <Calculator size={18} />
                  <Heading level={3}>
                    수식 파서 엑셀 스프레드시트 엔진 (1,000행 × 8열 = 8,000셀 가상화)
                  </Heading>
                  <Badge variant="teal" label="SUM/AVG/MIN/MAX + 사칙연산" />
                </HStack>

                <HStack gap={2} vAlign="center">
                  <Button
                    size="sm"
                    variant="secondary"
                    label="선택 범위 TSV 복사"
                    icon={<Copy size={14} />}
                    onClick={handleCopyRangeTsv}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    label="샘플 일괄 붙여넣기"
                    icon={<ClipboardPaste size={14} />}
                    onClick={handlePasteSampleBlock}
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    label="시트 초기화"
                    icon={<RotateCcw size={14} />}
                    onClick={() => setCells(createInitialSheet())}
                  />
                </HStack>
              </HStack>
            </Card>

            {/* 수식 입력줄 (Formula Bar) */}
            <Card variant="muted" padding={3}>
              <HStack gap={2} vAlign="center">
                <Badge variant="blue" label={`셀 ${activeId}`} />
                <Badge
                  variant="teal"
                  label={`계산값: ${getDisplayVal(active.col, active.row)}`}
                />
                <StackItem size="fill">
                  <TextInput
                    label="수식 입력줄"
                    isLabelHidden
                    size="sm"
                    value={formulaDraft}
                    onChange={setFormulaDraft}
                    placeholder="예: =SUM(C2:C10) 또는 =D2/C2*100"
                    width="100%"
                  />
                </StackItem>
                <Button
                  size="sm"
                  variant="primary"
                  label="수식 적용"
                  onClick={handleCommitFormula}
                />
              </HStack>
            </Card>

            {/* 60fps 2D Canvas 가상화 스프레드시트 뷰포트 */}
            <StackItem size="fill">
              <Card padding={2} height="100%">
                <VStack gap={2} height="100%" minHeight={0}>
                  <canvas
                    ref={canvasRef}
                    width={totalWidth}
                    height={viewportHeight}
                    onWheel={(e) => {
                      e.preventDefault();
                      const maxScroll = Math.max(0, TOTAL_ROWS * ROW_H - (viewportHeight - HEADER_H));
                      setScrollTop((s) =>
                        Math.min(maxScroll, Math.max(0, s + e.deltaY))
                      );
                    }}
                    onMouseDown={(e) => {
                      const hit = hitTestCell(e);
                      if (!hit) return;
                      isDraggingRef.current = true;
                      setActive(hit);
                      setDragEnd(hit);
                    }}
                    onMouseMove={(e) => {
                      if (!isDraggingRef.current) return;
                      const hit = hitTestCell(e);
                      if (hit) setDragEnd(hit);
                    }}
                    onMouseUp={() => {
                      isDraggingRef.current = false;
                    }}
                    onMouseLeave={() => {
                      isDraggingRef.current = false;
                    }}
                  />
                </VStack>
              </Card>
            </StackItem>

            {/* 하단 엑셀 상태바 (실시간 드래그 범위 SUM / AVG / COUNT) */}
            <Card variant="muted" padding={2}>
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <HStack gap={2} vAlign="center">
                  <Text type="supporting" color="secondary">
                    마우스 드래그로 범위 선택 · 휠 스크롤로 1,000행 탐색 · 상단 수식줄로 실시간 재계산
                  </Text>
                </HStack>
                <HStack gap={2} vAlign="center">
                  <Badge variant="neutral" label={`선택 범위: ${rangeStats.label}`} />
                  <Badge variant="blue" label={`셀 개수: ${rangeStats.count}`} />
                  <Badge variant="teal" label={`합계(SUM): ${rangeStats.sum}`} />
                  <Badge variant="purple" label={`평균(AVG): ${rangeStats.avg}`} />
                </HStack>
              </HStack>
            </Card>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
