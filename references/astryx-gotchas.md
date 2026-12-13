# Astryx 실전 함정 & 주의사항 (`astryx-gotchas`)

`base_crud_template` 구현과 `@astryxdesign/core` 공식 문서에서 검증된 **자주 틀리는 포인트** 목록이다. 코드 작성 전 반드시 확인한다.

---

## 1. `Table` 가상화(`useTableRowsVirtualization`)와 `renderCell` 충돌
- **문제:** `useTableRowsVirtualization({ rowHeight: 40 })`를 연결한 `Table`의 `columns` 정의에 커스텀 `renderCell` 함수를 넣으면, Astryx가 가변 행 높이 안전을 위해 **고정 높이 가상화를 자동 해제**하고 전체 행을 DOM에 렌더링한다 (수천 건에서 심각한 버벅임 발생).
- **해결:**
  - 수천 건 가상화 테이블에서는 `columns`를 순수 데이터 키(`{ key, header, width, align, sortable }`)로 유지한다.
  - 행 클릭 시 상세 Drawer 열기는 별도 버튼 컬럼 대신 `Table` 플러그인(`rowModel: 'flat'` + `rowProps` onClick)으로 처리한다.
  - 반대로 소량(예: 페이지네이션 25~50건, 대시보드 Top 10 테이블)에서는 `renderCell`로 `Badge`·`ProgressBar`·`StatusDot`을 자유롭게 렌더링해도 안전하다.

---

## 2. `LayoutContent` 내부 `Table` 좌우 음수 마진(Bleed) 잘림 방지
- **문제:** `LayoutContent`의 `--container-padding-*` CSS 변수가 내부 `Table`의 full-bleed 스타일로 상속되면서, 카드나 테두리 컨테이너 안의 테이블 상단 헤더·좌측 체크박스가 `-16px` 잘리는 현상이 생길 수 있다.
- **해결:**
  - `Table`을 `Card`나 별도 테두리 박스 안에 넣을 때는 `Card padding={0}`을 사용하거나, StyleX `xstyle`에서 container padding 변수를 초기화한다.
  - 또는 Astryx 공식 권장대로 `LayoutContent padding={0}` + `Table`을 엣지-투-엣지로 배치한다.

---

## 3. `<Theme>` + CSS Import 순서 필수
- `src/index.css` 최상단에 **반드시 이 순서로** 2줄이 있어야 한다:
  ```css
  @import '@astryxdesign/core/reset.css';
  @import '@astryxdesign/core/astryx.css';
  ```
- 앱 최상위(`App.tsx`)는 반드시 `<Theme theme={themes[defaultThemeSlug]} mode={themeMode}>`로 감싼다.
- `astryx-themes.ts`에서 `@astryxdesign/theme-neutral/built`, `theme.css`, `fonts.css`를 import해야 토큰과 폰트가 정상 적용된다.
- `useToast()`는 `<Theme>` 내부 컴포넌트에서만 호출 가능하다 (`App` 루트가 아니라 `<Theme>` 하위에서 호출).

---

## 4. `Grid` 반응형 컬럼 설정 실수
- **잘못된 예:** `<Grid columns={4}>` → 좁은 화면(모바일/분할 패널)에서도 강제 4열을 유지해 카드가 찌그러진다.
- **올바른 예:** `<Grid columns={{ minWidth: 240, max: 4 }} gap={4}>`
  - `minWidth`와 `max`를 항상 함께 지정한다 (`max`를 생략하면 초대형 모니터에서 8~10열로 과도하게 쪼개지고, 좁은 화면에서 overflow가 생길 수 있음).
  - 남은 공간을 카드가 꽉 채우게 하려면 `repeat: 'fit'`을 추가한다.

---

## 5. `SideNav` vs 커스텀 플로팅 메뉴
- `base_crud_template` 초기 버전의 `FloatingNavMenu.tsx`처럼 `<aside>`/`<button>`으로 사이드바를 직접 구현하지 않는다.
- Astryx 공식 `<AppShell sideNav={<SideNav collapsible resizable header={<SideNavHeading ... />} footerIcons={...}>}>`를 사용하면 접기/펼치기, 리사이즈, 모바일 드로어 전환, 포커스 트랩, Skip-to-Content가 모두 자동으로 동작한다.

---

## 6. `TextInput`, `NumberInput`, `Selector`, `Switch` Controlled 규칙
- 모든 폼 입력 컴포넌트는 **Controlled (`value` + `onChange`)**로 사용한다.
- `NumberInput`의 `onChange`는 숫자(`number | undefined`)를 다루므로 빈 값/NaN 방어 처리를 넣는다.
- `Selector` / `SegmentedControl`의 `onChange` 값 타입이 `string`이므로 상태 타입과 일치시킨다.
- `CheckboxList`는 `label` prop이 **필수**(접근성)이며, 숨기고 싶으면 `isLabelHidden`을 함께 전달한다.
- `ScrollableArea`도 `label` prop이 **필수**다.

---

## 7. `AppShell` 중첩 금지 & `height` 선택
- `<AppShell>`은 앱 전체에서 **단 한 번(최상위)**만 사용한다. 하위 페이지 레이아웃에는 `<Layout>`을 사용한다.
- 대시보드·CRUD·테이블처럼 내부 스크롤이 필요한 화면은 `height="fill"`, `contentPadding={0}`을 사용한다.
- 문서·설정·단순 폼처럼 페이지 전체가 세로로 길어지는 화면은 `height="auto"`, `contentPadding={4}`를 사용한다.

---

## 8. Recharts + Astryx 다크모드 연동 주의
- Recharts의 `XAxis`/`YAxis` `tick`, `CartesianGrid` `stroke`, `Line`/`Bar` `stroke`/`fill`에 `#333` 같은 hex를 직접 넣으면 다크모드에서 글자나 선이 안 보인다.
- 반드시 `var(--color-text-secondary)`, `var(--color-border)`, `var(--color-data-categorical-blue)` 등 Astryx CSS 변수를 전달한다.
- `<canvas>` 렌더링(예: Wafer Map)처럼 CSS 변수를 해석할 수 없는 경우에만 `useTheme()`(`@astryxdesign/core/theme`) 훅에서 현재 모드의 토큰을 읽어 사용한다.

---

## 9. [치명적] Plain Vite 환경에서 `stylex.create()` 런타임 흰 화면 크래시
- **문제:** `@astryxdesign/core`는 이미 컴파일된 CSS(`astryx.css`)를 배포하므로 일반 `@vitejs/plugin-react` 프로젝트에서는 별도 StyleX 번들러 플러그인이 없다. 이 상태에서 앱 코드가 `stylex.create(...)`를 호출하면 **`tsc -b && vite build`는 에러 없이 성공하지만, 브라우저 실행 즉시 `Uncaught Error: Unexpected 'stylex.create' call at runtime`이 발생하며 흰 화면(White Screen)으로 멈춘다!**
- **해결:**
  1. **Astryx 네이티브 레이아웃 prop을 우선 사용 (`stylex.create` 불필요):**
     - 전체 높이 컬럼: `<VStack gap={3} height="100%" minHeight={0}>`
     - 남는 영역 확장 및 스크롤: `<StackItem size="fill">` 또는 `<StackItem size="fill" isScrollable>` (`StackItem`이 내부적으로 `flex: 1`과 `min-height: 0` 리셋을 자동 적용함)
  2. 정말 `stylex.create()`가 필요한 프로젝트라면 반드시 `@stylexjs/unplugin`(`stylex.vite()`)을 `vite.config.ts`에 먼저 설정해야 한다. `validate_astryx.mjs`가 `STYLEX_WITHOUT_COMPILER_PLUGIN`으로 이를 자동 검사한다.

---

## 10. [치명적] `<canvas>`/`<svg>`에서 `useTheme().token()` 미존재 배경 토큰 사용 시 검은 화면 버그
- **문제:** `token('--color-background-wash')`처럼 존재하지 않는 토큰명을 호출하면 빈 문자열(`""`)이 반환되며, HTML `<canvas>`의 `ctx.fillStyle = ""`는 기본값 `#000000`(검은색)으로 렌더링되어 라이트 모드 헤더/배경이 까맣게 깨진다.
- **해결 (공식 검증 배경 토큰명만 사용):**
  - 기본 표면: `token('--color-background-surface')` (`#FFFFFF` / `#1F1F22`)
  - 보조/헤더/레인 배경: `token('--color-background-body')` (`#F1F4F7` / `#111112`)
  - 카드 배경: `token('--color-background-card')`
  - 테두리: `token('--color-border')`
  - 텍스트: `token('--color-text-primary')`, `token('--color-text-secondary')`
  - 데이터 시리즈: `token('--color-data-categorical-blue|orange|purple|green|teal|red')`

---

## 11. 자주 틀리는 Core Component Prop 시그니처 요약 (2,088 props 실전 검증)
- **`Layout` 좌/우 리사이즈 패널:** `panel` prop 없음 → 반드시 `start={<><LayoutPanel resizable={...} isScrollable={false} padding={3} label="...">...</LayoutPanel><ResizeHandle resizable={...} direction="horizontal" hasDivider label="..." /></>}` (우측은 `end` 슬롯에 `ResizeHandle` 먼저 배치)
- **`Table`:** `getRowKey` 대신 `idKey="id"`, `rowsVirtualization` 대신 `virtualization={rowsVirtualization}`, `plugins={[...]}` 배열 대신 `plugins={{ selection, sortable, ... }}` 객체 전달
- **`TableSelectionToolbar`:** `selection={{ selectedKeys, selectedCount, hasSelection, clearSelection }}` + `startContent={...}`
- **`SpacingStep` (`gap`, `padding`):** `0 | 0.5 | 1 | 1.5 | 2 | 3 | 4 | 5 | 6 | 8 | 10`만 허용 (`2.5` 불가)
- **`EmptyState`:** `title` + `description` (`heading`/`body` 아님)
- **`Pagination`:** `page`, `totalPages`, `onChange` (`onPageChange` 아님)
- **`BreadcrumbItem`:** `<BreadcrumbItem>텍스트</BreadcrumbItem>` (`label` prop 아님)
- **`Kbd`:** `<Kbd keys="Ctrl+K" />` (`children` 아님)
- **`StatusDot`:** `variant` + `label` 모두 필수
- **`Slider`:** `onChange={(v: number) => ...}` 또는 범위형 `onChange={(v: [number, number]) => ...}` 명시적 타입 지정
