# 엔터프라이즈 화면 패턴 선택 가이드 (`crud-archetypes`)

`base_crud_template`의 4종 기준정보 CRUD 패턴과 대시보드/일반 화면 패턴을 **100% Pure Astryx** 기준으로 재정립한 선택 기준표다.

---

## 1. 한눈에 보는 패턴 선택 매트릭스

| 패턴 | 템플릿 파일 | 화면 구성 (100% Astryx) | 언제 선택하나? |
| :--- | :--- | :--- | :--- |
| **패턴 0: App Shell 프레임** | `templates/patterns/app-shell-frame.tsx` | `Theme` + `AppShell` + `TopNav` + `SideNav` + `SegmentedControl`(Light/Dark) + `ErrorBoundary`(`Banner`) | 모든 멀티페이지 앱의 최상위 공통 뼈대 |
| **패턴 1: Tree + Table + Drawer** | `templates/patterns/master-drawer-crud.tsx` | 좌측 `LayoutPanel`(`useResizable` + `TreeList`) + 우측 가상화 `Table` + 우측 `Drawer`(`FormLayout` + `Card` 그룹) | N단 계층 분류가 있고 항목당 속성이 많아 건별 안전하게 상세 조회/편집할 때 |
| **패턴 2: Flat DB Table CRUD** | `templates/patterns/flat-table-crud.tsx` | 트리 없음, 상단 `Grid` KPI + `Toolbar` 다중 `Selector`/`SegmentedControl` + `Table`(`Pagination` ↔ 가상 스크롤 전환) + `Drawer` | 단일 RDB 마스터 테이블(공통코드, 설비 마스터, 기준표)을 다중 WHERE 조건으로 조회/관리할 때 |
| **패턴 3: Workbench & Shuttle** | `templates/patterns/workbench-shuttle-crud.tsx` | 좌측 `SelectableCard` 카탈로그 + 우측 상단 `FormLayout` & `ProgressBar`(marks 게이지) + 우측 하단 `Grid` 좌↔우 `CheckboxList` 셔틀 | 마스터 규격(USL/Target/LSL 등) 1건에 대량 아이템 풀을 N:M으로 할당/해제할 때 |
| **패턴 4: Batch Grid & Excel I/O** | `templates/patterns/batch-grid-crud.tsx` | 좌측 `TreeList` + 우측 `Toolbar` + `Table`(일괄 선택/상태 표시) + `Dialog`(TSV/CSV 붙여넣기 파서 & 일괄 적용) + `Drawer`(단건 편집) | 엑셀에서 수십~수백 건을 복사·붙여넣기(`Ctrl+C/V`)하거나 일괄 수치 변경(Bulk Fill)·CSV 입출력할 때 |
| **패턴 5: Analytics Dashboard** | `templates/patterns/analytics-dashboard.tsx` | 상단 필터 `Toolbar` + `Grid` KPI `Card` + `Recharts`(`--color-data-*` 토큰 + Astryx `Card` 툴팁) + 하단 요약 `Table` | 수율/공정/운영 지표 모니터링, 추이 그래프, 비교 분석 대시보드 |

---

## 2. 패턴별 핵심 Astryx 조립 포인트

### 패턴 1 (`master-drawer-crud.tsx`)
- **좌측 트리 패널:** `Layout panel={<LayoutPanel ...>}` + `useResizable({ autoSaveId })` + `ResizeHandle` + `TreeList`
- **우측 본문:** `Breadcrumbs` + `Heading` + `TextInput`(검색) + `SegmentedControl`(상태 필터) + `Switch`(하위 노드 포함) + `Table` (`useTableRowsVirtualization` + `useTableSelection` + `useTableSortable` + `TableSelectionToolbar`)
- **동적 상세 폼:** `Drawer` + `DrawerHeader` + `Layout(content, footer)` + `FormLayout` + `Card`(섹션/카드 그룹) + `Grid`(`GridSpan`으로 `full`/`half`/`third` 배치)
- **주의:** 가상화 `Table`의 `columns`에는 `renderCell`을 넣지 않는다 (`astryx-gotchas.md` 참고).

### 패턴 2 (`flat-table-crud.tsx`)
- **KPI 헤더:** `Grid columns={{minWidth: 180, max: 4}} gap={3}` 내부에 `Card` + `MetadataList` 또는 `VStack` + `Text`/`Heading`/`Badge`
- **다중 조건 필터 바:** `Card variant="muted" padding={3}` 안에 `HStack` / `Grid`로 `TextInput`(키워드) + `Selector`(컬럼별 드롭다운 필터) + `SegmentedControl`(상태) + `Button`(초기화)
- **보기 모드 전환:** `SegmentedControl`로 `'pagination'` (`<Pagination />` 연동)과 `'virtual'` (`useTableRowsVirtualization`)을 즉시 전환

### 패턴 3 (`workbench-shuttle-crud.tsx`)
- **좌측 카탈로그:** `ScrollableArea` 안에 `VStack` + `SelectableCard` 리스트 (커스텀 `.wb-rule-card` CSS 대신 100% `SelectableCard` 사용)
- **상단 마스터 규격 + 허용 오차 게이지:** `Card` + `FormLayout` + **`ProgressBar`의 `marks` prop**으로 `LSL / Target / USL` 기준점을 네이티브 Astryx 트랙 위에 렌더링
- **하단 좌↔우 셔틀:** `Grid` 또는 `HStack` + `StackItem`으로 [미할당 풀 `Card` + `ScrollableArea` + `CheckboxList`] ↔ [중앙 `VStack` 할당/해제 `Button`/`IconButton`] ↔ [할당 완료 `Card` + `ScrollableArea` + `CheckboxList`] 구성

### 패턴 4 (`batch-grid-crud.tsx`)
- `base_crud_template`의 raw `<table>`/`<input>` 수제 스프레드시트를 **100% Pure Astryx**로 정제한 패턴:
  - 메인 그리드는 Astryx `Table` (`useTableSelection` + `TableSelectionToolbar`) + `Badge`(변경/신규/오류 카운트)
  - 대량 입력은 `Dialog` 내부 `TextArea`로 Excel TSV/CSV 복사·붙여넣기를 파싱·미리보기(`Table`) 후 일괄 반영
  - 선택 행 일괄 채우기(Bulk Fill)는 `Dialog` 내 `Selector`(컬럼 선택) + `TextInput`/`NumberInput`(값)으로 안전하게 일괄 적용
  - 유효성 오류(`LSL > USL` 등)는 `Banner status="error"` + 필터 토글(`Switch`) + `Drawer`로 즉시 수정

### 패턴 5 (`analytics-dashboard.tsx`)
- `Grid columns={{minWidth: 220, max: 4}} gap={4}` KPI 카드 (`Card` + `Heading` + `Badge`/`StatusDot` + `ProgressBar`)
- `Recharts` `ResponsiveContainer` + `LineChart` / `BarChart`를 Astryx `<Card>` 내부에 배치하고, 모든 `stroke`/`fill`을 `var(--color-data-categorical-*)`로 지정
- `Tooltip content={<AstryxChartTooltip />}`: Astryx `<Card padding={3}>` + `<VStack>` + `<HStack>` + `<Text>`로 다크모드 완벽 호환
