---
name: picasso
description: Meta Astryx(@astryxdesign/core) 디자인 시스템을 기반으로 모든 UI 요소를 100% Astryx 컴포넌트와 시맨틱 토큰으로만 구현하는 엔터프라이즈 웹 UI 생성·검증 스킬입니다. 기준정보 CRUD 화면(트리+Drawer, 단일 DB 테이블, 워크벤치+셔틀, 대량 편집 시트), 대시보드(Recharts+Astryx 데이터 토큰), 설정, 상세, 위자드, 칸반, AI 챗 등 신규 웹 페이지 제작·리팩토링·UI 표준화 요청 시 사용합니다.
---

# Meta Astryx 100% Pure UI 생성 스킬 (`picasso`)

## 목적
`base_crud_template`에서 검증된 엔터프라이즈 UX 아키텍처와 Meta의 **Astryx (`@astryxdesign/core`)** 디자인 시스템을 결합해, **모든 화면 요소를 100% Astryx 컴포넌트와 시맨틱 토큰으로만 구성**하는 일관되고 테마 독립적인 React + TypeScript 웹 UI를 생성·검증한다.

- **적용 범위:** 기준정보 CRUD 4종(주력) + 대시보드·분석·설정·상세·위자드·칸반·탐색기·AI 챗 등 모든 엔터프라이즈 웹 화면
- **핵심 원칙:** Raw HTML UI 태그(`<div>`, `<button>`, `<input>`, `<select>`, `<table>`, `<a>` 등), `style={{}}`, 하드코딩 색상(`#hex`, `rgb()`)을 금지하고 Astryx 컴포넌트 props·StyleX `xstyle`·시맨틱 CSS 변수만 사용한다.

---

## 3단계 화면 설계·탐색 엔진 (예시에 없는 페이지 대응)

사용자 요청이 들어오면 아래 우선순위로 화면 뼈대를 결정한다. **절대 빈 화면에서 `<div>`로 레이아웃을 임의 설계하지 않는다.**

| 우선순위 | 조건 | 참조/실행 방법 |
| :--- | :--- | :--- |
| **1순위 (사내 CRUD 4종)** | 기준정보, 마스터 데이터, 목록/상세, 규격 매핑, 대량 편집 | `references/crud-archetypes.md` + `templates/patterns/*.tsx` |
| **2순위 (공식 58종 페이지 + 726종 블록)** | 대시보드, 모니터링, 칸반, 인시던트, 설정, 위자드, 상세, 문서, AI 챗, 로그인 등 | `npx astryx build "<요청 설명>"` → `npx astryx template <id> --skeleton` (CLI 불가 시 `references/astryx-catalog.md`의 58종 매핑 참조) |
| **3순위 (신규 커스텀 화면)** | 위 패턴에 없는 완전히 새로운 화면 | **Outside-In 조립 문법** (`Theme` → `AppShell` → `Layout` → `Grid`/`VStack`/`HStack` → Astryx 174종 컴포넌트) 적용 |

---

## 실행 파이프라인 (순서 엄수)

### Step 1. 요구사항 진단 & 패턴 선정 (Intake)
1. 사용자의 요청에서 **도메인, 핵심 작업(조회/생성/수정/매핑/대량편집/모니터링), 데이터 계층 여부(N단 트리 vs 평면 테이블), 차트/시각화 포함 여부**를 파악한다.
2. 정보가 현저히 부족하면 구현 전에 최대 3~4개의 짧은 질문만 던진다(예: 데이터 계층 유무, 주요 컬럼/입력 필드, 필요한 필터·액션).
3. 위 **3단계 탐색 엔진**에 따라 적용할 프레임과 패턴을 확정한다.

### Step 2. 설계 블루프린트 선승인 게이트 (Design Gate)
코드를 작성하기 전에 아래 내용을 간결한 마크다운으로 먼저 제시하고 사용자 확인을 받는다. (단, 사용자가 "확인 없이 바로 만들어줘"라고 명시한 경우 생략 가능)
1. **선정 패턴 & AppShell 프레임:** `TopNav` / `SideNav` / `LayoutPanel` / `Drawer` / `Dialog` 구성
2. **영역별 Astryx 컴포넌트 매핑:** 어떤 Astryx 컴포넌트를 어느 슬롯에 배치할지 명시
3. **데이터 스키마 / 컬럼 / 폼 필드 / 차트 구성(해당 시)**

### Step 3. 프로젝트 부트스트랩 & Astryx 스펙 검증 (Prop 환각 방지)
1. **신규 프로젝트인 경우:** `templates/starter/`를 참조해 `package.json`, `astryx-themes.ts`, `src/index.css`, `src/App.tsx`를 구성한다.
   - 필수 패키지: `@astryxdesign/core`, `@astryxdesign/theme-neutral`, `@stylexjs/stylex`, `lucide-react`, `react` (19+), `react-dom` (19+)
   - 차트가 필요한 경우: `recharts` 추가
   - 개발 도구: `@astryxdesign/cli`, `vite`, `@vitejs/plugin-react`, `typescript`
2. **Prop 환각 방지 규칙 (필수):**
   - 작업 프로젝트에 `@astryxdesign/cli`가 설치되어 있으면, 익숙하지 않거나 처음 쓰는 컴포넌트는 작성 전에 반드시 실제 props를 조회한다.
     ```bash
     npx astryx component <Name1> <Name2> --dense
     ```
   - CLI가 없는 환경이면 반드시 `references/astryx-catalog.md`와 `templates/patterns/`의 검증된 import 경로와 props만 사용한다. **추측으로 없는 prop을 만들지 않는다.**

### Step 4. 100% Pure Astryx 구현
코드를 작성하기 전에 `references/astryx-strict-rules.md`와 `references/astryx-gotchas.md`를 읽고 아래 절대 규칙을 준수한다.

1. **루트 필수 래핑:** 앱 최상위를 `<Theme theme={themes[defaultThemeSlug]} mode={themeMode}>`로 감싸고, `src/index.css` 최상단에 `@import '@astryxdesign/core/reset.css';`와 `@import '@astryxdesign/core/astryx.css';`를 import한다.
2. **모든 UI 요소 Astryx 사용:**
   - 레이아웃: `AppShell`, `TopNav`, `SideNav`, `Layout`, `LayoutHeader`, `LayoutPanel`, `LayoutContent`, `LayoutFooter`, `VStack`, `HStack`, `Stack`, `StackItem`, `Grid`, `GridSpan`, `Center`, `ScrollableArea`, `Section`, `Divider`
   - 데이터/목록: `Table`, `TreeList`, `List`/`ListItem`, `MetadataList`/`MetadataListItem`, `Card`/`ClickableCard`/`SelectableCard`, `Pagination`, `PowerSearch`, `Toolbar`, `EmptyState`, `Skeleton`
   - 폼/입력: `FormLayout`, `Field`, `TextInput`, `NumberInput`, `TextArea`, `Selector`, `MultiSelector`, `ComplexSelector`, `Typeahead`, `Switch`, `CheckboxInput`, `CheckboxList`, `RadioList`, `DateInput`, `DateRangeInput`, `TimeInput`, `FileInput`, `Slider`, `SegmentedControl`
   - 액션/피드백: `Button`, `IconButton`, `ButtonGroup`, `ToggleButton`, `DropdownMenu`, `MoreMenu`, `ContextMenu`, `CommandPalette`, `Drawer`, `Dialog`, `AlertDialog`, `Popover`, `Tooltip`, `HoverCard`, `Banner`, `Badge`, `StatusDot`, `Token`, `ProgressBar`, `Spinner`, `useToast`
   - 타이포/미디어: `Heading`, `Text`, `Link`, `Code`, `CodeBlock`, `Markdown`, `Avatar`, `Thumbnail`, `Timestamp`, `Kbd`, `Breadcrumbs`, `TabList`/`Tab`, `Stepper`/`Step`, `Collapsible`
3. **아이콘 정책 (1-A):**
   - Astryx `<Icon />` 및 컴포넌트 내장 아이콘 슬롯을 우선 활용하고, 도메인별 보조 아이콘이 필요할 때 `lucide-react` 아이콘을 Astryx 컴포넌트(`Button icon={...}`, `SideNavItem icon={...}`, `TopNavHeading logo={...}`)의 슬롯으로 전달한다.
4. **차트·데이터 시각화 표준 (Meta Astryx 공식 패턴):**
   - 차트는 **`recharts`** (`ResponsiveContainer`, `LineChart`, `BarChart`, `AreaChart`, `ComposedChart`, `PieChart`, `ScatterChart`)를 사용한다.
   - 색상은 하드코딩 금지, 반드시 **Astryx 데이터 시각화 토큰**(`var(--color-data-categorical-blue/orange/green/purple/teal/pink/cyan/red/brown/indigo)`, `var(--color-data-neutral)`, 순차 램프 `--color-data-*-1..5`)을 사용한다.
   - 차트의 **툴팁과 범례는 Astryx 컴포넌트**(`<Card>`, `<VStack>`, `<HStack>`, `<Text>`, `<StatusDot>`/`<Icon>`)로 커스텀 렌더링한다.
   - `<canvas>`나 특수 시각화(Wafer Map 등)가 불가피하면 `useTheme()`(`@astryxdesign/core/theme`)으로 런타임 토큰 값을 읽어 주입하고 해당 요소에만 `// @astryx-allow: <사유>` 주석을 남긴다.
5. **Astryx Table 가상화 규칙 (치명적 함정 방지):**
   - `useTableRowsVirtualization`을 사용하는 대용량 `Table`의 `columns`에는 **커스텀 `renderCell`을 넣지 않는다** (넣으면 가상화가 해제되어 성능 저하).
   - 행 클릭 상세 열기는 `Table` 플러그인(`rowModel: 'flat'`)으로 처리한다.
6. **예외 주석 규칙:**
   - 브라우저 API 상 불가피한 비-Astryx 요소(`<canvas>`, 파일 input 트리거, 써드파티 차트 래퍼 등)만 바로 윗줄에 `// @astryx-allow: <구체적 사유>`를 명시한다. 일반 레이아웃/버튼/폼에는 절대 예외 주석을 쓰지 않는다.

### Step 5. 자동 검증 하네스 & 자가 수정 루프 (Harness)
코드 생성을 마치면 반드시 아래 검증을 순서대로 실행한다.

1. **Astryx 순수도 정적 검증 (필수):**
   ```bash
   node <skill-dir>/scripts/validate_astryx.mjs <target-src-dir>
   ```
   - `ERROR`가 1건이라도 나오면 지적된 파일·라인을 Astryx 컴포넌트/토큰으로 수정한 뒤 재검증한다 (최대 3회 반복).
2. **타입 및 프로덕션 빌드 검증 (프로젝트 환경인 경우):**
   ```bash
   npx tsc --noEmit
   npm run build
   ```
3. **Astryx 공식 진단 (CLI 설치 시):**
   ```bash
   npx astryx doctor
   ```
4. 최종 응답 시 검증 통과 결과, 사용된 주요 Astryx 컴포넌트 목록, 남아 있는 `WARNING` 또는 `@astryx-allow` 예외 항목(있다면)을 간결하게 보고한다.
